        // ================= INITIALIZATION & REALTIME SYNC (AKS LAUROWA / SIATKA-AREK) =================
        let isAppBootstrapDone = false;
        let dbListenersStarted = false;

        function resolveActiveFirebaseConfig() {
            const savedCfg = AppState?.settings?.firebaseConfig;
            if (!savedCfg || typeof savedCfg !== 'object' || !savedCfg.databaseURL) {
                return { ...FIREBASE_CONFIG };
            }
            // Dla projektu siatka-arek zawsze wymuszamy poprawny, aktualny config z config.js
            // (naprawia stary ucięty/błędny apiKey zapisany w cache localStorage lub bazie RTDB).
            if (!savedCfg.projectId || savedCfg.projectId === FIREBASE_CONFIG.projectId) {
                return { ...savedCfg, ...FIREBASE_CONFIG };
            }
            return savedCfg;
        }

        function initApp() {
            if (isAppBootstrapDone) return;
            isAppBootstrapDone = true;

            applyAppTheme(localStorage.getItem('siatka_app_theme') || DEFAULT_THEME_KEY);
            document.body.classList.remove('overflow-hidden');
            document.body.style.overflow = '';
            checkUserAuthSession();

            const urlParams = new URLSearchParams(window.location.search);
            if (urlParams.get('recover') === '1' || urlParams.get('restore') === 'local') {
                setTimeout(checkEmergencyLocalStorageBackup, 300);
            }

            loadLocalState();
            autoSelectUpcomingMatchOnLoad();
            handleUrlNavigationParams();
            try {
                renderCurrentView(true);
            } catch (renderErr) {
                console.error("Błąd wstępnego renderowania widoku:", renderErr);
            }

            const activeFbConfig = resolveActiveFirebaseConfig();
            if (activeFbConfig) {
                if (!AppState.settings) AppState.settings = {};
                AppState.settings.firebaseConfig = activeFbConfig;
                setSyncStatus('connecting');
                initFirebaseSync();
            } else {
                setSyncStatus('local');
            }

            // Fallback timeout na wypadek słabego zasięgu / offline
            setTimeout(() => {
                if (!hasLoadedRemoteState) {
                    if (!isOnlineSync) setSyncStatus('local');
                    renderCurrentView(true);
                }
            }, 4500);

            startCountdownTicker();
        }

        function initFirebaseSync() {
            const config = resolveActiveFirebaseConfig();
            if (!config || !config.databaseURL) {
                isOnlineSync = false;
                setSyncStatus('local');
                return;
            }

            try {
                if (!window.firebase?.database) throw new Error('Firebase SDK unavailable');
                if (!firebase.apps.length) {
                    firebase.initializeApp(config);
                }
                db = firebase.database();

                try {
                    if (firebase.analytics) firebase.analytics();
                } catch (err) {
                    console.info("Analytics info:", err);
                }

                function setupDatabaseListeners() {
                    dbListenersStarted = true;

                    db.ref('.info/connected').off('value');
                    db.ref('.info/connected').on('value', snapshot => {
                        isOnlineSync = snapshot.val() === true;
                        setSyncStatus(isOnlineSync ? 'live' : 'local');
                    }, error => {
                        console.warn('.info/connected listener error:', error);
                        isOnlineSync = false;
                        setSyncStatus('local');
                    });

                    db.ref('.info/serverTimeOffset').off('value');
                    db.ref('.info/serverTimeOffset').on('value', snapshot => {
                        const offset = Number(snapshot.val());
                        if (!isNaN(offset)) {
                            const prevOffset = firebaseServerTimeOffset;
                            const wasSynced = hasServerTimeSync;
                            firebaseServerTimeOffset = offset;
                            hasServerTimeSync = true;
                            updateCountdownDisplay();
                            if (hasLoadedRemoteState && (!wasSynced || Math.abs(offset - prevOffset) >= 1500)) {
                                if (currentActiveTab === 'matches') renderMatchesTab();
                            }
                        }
                    }, error => {
                        console.warn('.info/serverTimeOffset listener error:', error);
                    });

                    db.ref(FIREBASE_DB_NODE).off('value');
                    db.ref(FIREBASE_DB_NODE).on('value', (snapshot) => {
                        const val = snapshot.val();
                        if (val) {
                            const activeMonth = AppState.currentMonth;
                            const activeMatchIdx = AppState.currentMatchIndex;
                            const shouldPreserveMonth = Boolean(
                                (hasLoadedRemoteState || hasUserManuallySelectedMonth) &&
                                activeMonth &&
                                val.months &&
                                val.months[activeMonth]
                            );
                            AppState = val;
                            if (shouldPreserveMonth) {
                                AppState.currentMonth = activeMonth;
                                const matchCount = AppState.months[activeMonth]?.matches?.length || 0;
                                if (typeof activeMatchIdx === 'number' && activeMatchIdx >= 0 && activeMatchIdx < matchCount) {
                                    AppState.currentMatchIndex = activeMatchIdx;
                                }
                            }
                            ensureValidState(true);
                            if (AppState.isConfigured && typeof closeSetupWizardModal === 'function') {
                                closeSetupWizardModal();
                            }
                            checkUserAuthSession();
                            if (!hasLoadedRemoteState) {
                                if (!shouldPreserveMonth) {
                                    hasInitiallySelectedMonth = false;
                                    autoSelectUpcomingMatchOnLoad();
                                }
                                handleUrlNavigationParams({ preserveManualSelection: true });
                                hasLoadedRemoteState = true;
                                renderCurrentView(true);
                            } else {
                                renderCurrentView();
                            }
                            try {
                                localStorage.setItem(STORAGE_KEY, JSON.stringify(AppState));
                            } catch (e) {}
                        } else {
                            console.warn(`Węzeł ${FIREBASE_DB_NODE} jest pusty w chmurze.`);
                            hasLoadedRemoteState = true;
                            if (!AppState.isConfigured && typeof openSetupWizardModal === 'function') {
                                openSetupWizardModal();
                            }
                            renderCurrentView(true);
                        }
                    }, error => {
                        console.error("Firebase read error, dostęp zablokowany lub brak sieci:", error);
                        isOnlineSync = false;
                        setSyncStatus('error');
                        // KRYTYCZNE: NIE ustawiamy hasLoadedRemoteState = true przy błędzie odczytu,
                        // aby stary stan z localStorage nigdy nie nadpisał bazy w chmurze!
                    });
                }

                // Anonymous Auth z bezpiecznym, automatycznym fallbackiem do bezpośredniego RTDB
                if (window.firebase?.auth) {
                    let authInitiated = false;
                    firebase.auth().onAuthStateChanged((user) => {
                        if (user) {
                            console.info("Firebase Auth aktywny (UID:", user.uid, ")");
                            setupDatabaseListeners();
                        } else if (!authInitiated) {
                            authInitiated = true;
                            firebase.auth().signInAnonymously().catch(authErr => {
                                console.warn("Anonymous Auth niedostępny w projekcie siatka-arek — łączę bezpośrednio z RTDB:", authErr?.code || authErr);
                                setupDatabaseListeners();
                            });
                        }
                    });
                } else {
                    setupDatabaseListeners();
                }
            } catch (e) {
                console.warn("Firebase offline or local fallback:", e);
                isOnlineSync = false;
                setSyncStatus('local');
            }
        }

        function checkUserAuthSession() {
            try {
                const urlParams = new URLSearchParams(window.location.search);
                const org = getOrganizerName();
                if (urlParams.get('admin') === '1' || urlParams.has('admin')) {
                    loggedPlayer = org;
                    isAdmin = true;
                    localStorage.setItem(ACTIVE_PLAYER_KEY, loggedPlayer);
                    localStorage.setItem(IS_ADMIN_KEY, 'true');
                } else {
                    loggedPlayer = localStorage.getItem(ACTIVE_PLAYER_KEY) || '';
                    isAdmin = hasAdminPrivileges(loggedPlayer) || (localStorage.getItem(IS_ADMIN_KEY) === 'true');
                }
            } catch (e) {
                loggedPlayer = '';
                isAdmin = false;
            }
            updateAdminUI();
            if (AppState && AppState.isConfigured && typeof checkWelcomeGate === 'function') {
                checkWelcomeGate();
            } else if (typeof closeWelcomeGateModal === 'function') {
                closeWelcomeGateModal();
            }
        }

        function loadLocalState() {
            let saved = null;
            try {
                saved = localStorage.getItem(STORAGE_KEY);
            } catch (e) {}
            if (saved) {
                try {
                    AppState = JSON.parse(saved);
                } catch (e) {
                    AppState = JSON.parse(JSON.stringify(EMPTY_INITIAL_STATE));
                }
            } else {
                AppState = JSON.parse(JSON.stringify(EMPTY_INITIAL_STATE));
            }
            ensureValidState(false);
        }

        // Nieinwazyjna walidacja: chroni wszystkie istniejące pola bazy Arka i nigdy nie dopisuje obcych danych!
        function ensureValidState(fromCloud = false) {
            if (!AppState || typeof AppState !== 'object') {
                AppState = JSON.parse(JSON.stringify(EMPTY_INITIAL_STATE));
            }

            if (!AppState.organizerName) {
                AppState.organizerName = AppState.settings?.organizerName || DEFAULT_ORGANIZER_NAME;
            }
            if (!AppState.adminPinHash) {
                AppState.adminPinHash = DEFAULT_ADMIN_PIN_HASH;
            }

            if (!Array.isArray(AppState.all_players)) {
                AppState.all_players = [];
            }
            AppState.all_players = [...new Set(AppState.all_players.map(normalizePlayerName).filter(Boolean))];

            if (!AppState.player_pins || typeof AppState.player_pins !== 'object') {
                AppState.player_pins = {};
            }
            const org = getOrganizerName();
            const adminHash = getAdminPinHash();
            if (org && adminHash && (!AppState.player_pins[org] || !/^[0-9a-f]{64}$/i.test(AppState.player_pins[org]))) {
                AppState.player_pins[org] = adminHash;
            }
            Object.keys(AppState.player_pins).forEach(player => {
                const val = String(AppState.player_pins[player] || '').trim();
                if (val && !/^[0-9a-f]{64}$/i.test(val)) {
                    AppState.player_pins[player] = hashPin(val);
                }
            });

            if (!AppState.base_games || typeof AppState.base_games !== 'object') {
                AppState.base_games = {};
            }
            if (!AppState.player_skills || typeof AppState.player_skills !== 'object') {
                AppState.player_skills = {};
            }
            if (!AppState.player_avatars || typeof AppState.player_avatars !== 'object') {
                AppState.player_avatars = {};
            }
            if (!AppState.player_positions || typeof AppState.player_positions !== 'object') {
                AppState.player_positions = {};
            }
            if (!AppState.fair_play || typeof AppState.fair_play !== 'object') {
                AppState.fair_play = {};
            }
            if (!AppState.player_genders || typeof AppState.player_genders !== 'object') {
                AppState.player_genders = {};
            }

            AppState.all_players.forEach(p => {
                if (AppState.player_skills[p] === undefined) AppState.player_skills[p] = 3;
            });

            if (!AppState.months || typeof AppState.months !== 'object') {
                AppState.months = {};
            }

            Object.keys(AppState.months).forEach(mName => {
                const mObj = AppState.months[mName];
                if (!mObj || typeof mObj !== 'object') return;
                if (!Array.isArray(mObj.matches)) mObj.matches = [];
                mObj.matches.forEach(m => {
                    if (m && !Array.isArray(m.attendees)) m.attendees = [];
                });
                mObj.rozliczenia = sanitizeRozliczeniaObject(mObj.rozliczenia);
            });

            if (!AppState.settings || typeof AppState.settings !== 'object') {
                AppState.settings = { ...DEFAULT_SETTINGS, playingDays: [...DEFAULT_SETTINGS.playingDays], firebaseConfig: { ...FIREBASE_CONFIG } };
            }
            if (!AppState.settings.groupName) AppState.settings.groupName = DEFAULT_SETTINGS.groupName;
            if (!AppState.settings.hallAddress) AppState.settings.hallAddress = DEFAULT_SETTINGS.hallAddress;
            if (!AppState.settings.warmupTime) AppState.settings.warmupTime = DEFAULT_SETTINGS.warmupTime;
            if (!AppState.settings.startTime) AppState.settings.startTime = DEFAULT_SETTINGS.startTime;
            if (!AppState.settings.gameEndTime) AppState.settings.gameEndTime = DEFAULT_SETTINGS.gameEndTime;
            if (AppState.settings.hallCost === undefined || AppState.settings.hallCost === null || AppState.settings.hallCost === '') {
                AppState.settings.hallCost = DEFAULT_SETTINGS.hallCost;
            }
            if (!AppState.settings.blikPhone) AppState.settings.blikPhone = DEFAULT_SETTINGS.blikPhone;
            if (!Array.isArray(AppState.settings.playingDays) || AppState.settings.playingDays.length === 0) {
                AppState.settings.playingDays = [...DEFAULT_SETTINGS.playingDays];
            }
            if (!AppState.settings.firebaseConfig) {
                AppState.settings.firebaseConfig = { ...FIREBASE_CONFIG };
            }

            const sortedMonths = getSortedMonths(AppState);
            if (sortedMonths.length > 0) {
                const curCalMonth = findCurrentCalendarMonthKey(AppState);
                if (!AppState.currentMonth || !AppState.months[AppState.currentMonth]) {
                    AppState.currentMonth = (curCalMonth && AppState.months[curCalMonth]) ? curCalMonth : sortedMonths[sortedMonths.length - 1];
                }
                const matchCount = AppState.months[AppState.currentMonth]?.matches?.length || 0;
                if (typeof AppState.currentMatchIndex !== 'number' || AppState.currentMatchIndex < 0 || AppState.currentMatchIndex >= matchCount) {
                    AppState.currentMatchIndex = Math.max(0, matchCount - 1);
                }
            }
        }

        function syncState() {
            ensureValidState();
            const cleanPayload = stripUndefinedForFirebase(AppState);
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(cleanPayload));
            } catch (e) {
                console.warn('LocalStorage error:', e);
            }
            if (db) {
                if (!hasLoadedRemoteState || !isOnlineSync) {
                    console.warn('Sync pominięty: brak załadowanego stanu zdalnego lub offline. Ochrona bazy w chmurze.');
                    return;
                }
                db.ref(FIREBASE_DB_NODE).set(cleanPayload).catch(error => {
                    console.warn('Firebase write fallback:', error);
                    isOnlineSync = false;
                    setSyncStatus('error');
                    showToast('Zapisano lokalnie — błąd synchronizacji z chmurą.');
                });
            }
        }

        function atomicStateTransaction(mutatorFn, onDone) {
            ensureValidState();
            if (db && isOnlineSync && hasLoadedRemoteState) {
                try {
                    db.ref(FIREBASE_DB_NODE).transaction((remoteData) => {
                        if (!remoteData) return remoteData;
                        const res = mutatorFn(remoteData);
                        if (res === false) return undefined; // Anuluj transakcję
                        return stripUndefinedForFirebase(res || remoteData);
                    }, (error, committed, snapshot) => {
                        if (error) {
                            console.warn('Firebase transaction error:', error);
                            showToast('Błąd zapisu w chmurze: ' + (error.message || 'Spróbuj ponownie'));
                            if (onDone) onDone(false, error);
                        } else if (!committed) {
                            if (onDone) onDone(false, null);
                        } else {
                            if (snapshot && snapshot.val()) {
                                const activeMonth = AppState.currentMonth;
                                const activeMatchIdx = AppState.currentMatchIndex;
                                AppState = snapshot.val();
                                if (activeMonth && AppState.months && AppState.months[activeMonth]) {
                                    AppState.currentMonth = activeMonth;
                                    const matchCount = AppState.months[activeMonth].matches?.length || 0;
                                    if (typeof activeMatchIdx === 'number' && activeMatchIdx >= 0 && activeMatchIdx < matchCount) {
                                        AppState.currentMatchIndex = activeMatchIdx;
                                    }
                                }
                                ensureValidState(true);
                            }
                            try {
                                localStorage.setItem(STORAGE_KEY, JSON.stringify(AppState));
                            } catch (e) {}
                            renderCurrentView();
                            if (onDone) onDone(true, null);
                        }
                    });
                } catch (syncErr) {
                    console.error('Firebase transaction invocation error:', syncErr);
                    showToast('Błąd zapisu w chmurze: ' + (syncErr?.message || 'Nieprawidłowe dane'));
                    if (onDone) onDone(false, syncErr);
                }
            } else {
                console.warn('atomicStateTransaction odrzucone: brak połączenia z bazą.');
                showToast('Chwileczkę, trwa łączenie z chmurą... Spróbuj za sekundę.');
                if (onDone) onDone(false, new Error('Brak połączenia z chmurą'));
            }
        }

        // ================= STRAŻNICY INTERAKCJI (OCHRONA PRZED LIVE-SYNC) =================
        function isProfileUserInteracting() {
            const tabEl = document.getElementById('tab-profile');
            const activeEl = document.activeElement;
            if (!tabEl || !activeEl || !tabEl.contains(activeEl)) return false;
            const tag = activeEl.tagName;
            return tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA';
        }

        function isMvpUserInteracting(scope = 'integrated') {
            const activeEl = document.activeElement;
            if (scope === 'dedicated') {
                const modalEl = document.getElementById('dedicatedMvpModal');
                if (!modalEl || modalEl.classList.contains('hidden')) return false;
                if (activeEl && modalEl.contains(activeEl) && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'SELECT')) {
                    return true;
                }
                const fields = [
                    'dedicatedMvpNomineeSelect', 'dedicatedMvpWomenNomineeSelect',
                    'dedVoteAwardBlock', 'dedVoteAwardSpike', 'dedVoteAwardDefense',
                    'dedVoteAwardServe', 'dedVoteAwardSetter', 'dedVoteAwardFairPlay',
                    'dedicatedMvpPinInput', 'dedRunoffVoterSelect', 'dedRunoffPinInput'
                ];
                return fields.some(id => {
                    const el = document.getElementById(id);
                    return Boolean(el && el.value && String(el.value).trim() !== '');
                });
            }
            const cardEl = document.getElementById('votingFormCard');
            if (!cardEl) return false;
            if (activeEl && cardEl.contains(activeEl) && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'SELECT')) {
                return true;
            }
            const formFields = document.getElementById('votingFormFields');
            const runoffBox = document.getElementById('mvpRunoffContainer');
            if (formFields && !formFields.classList.contains('hidden')) {
                const ids = [
                    'nomineeSelect', 'womenNomineeSelect',
                    'voteAwardBlock', 'voteAwardSpike', 'voteAwardDefense',
                    'voteAwardServe', 'voteAwardSetter', 'voteAwardFairPlay',
                    'mvpVoterPinInput'
                ];
                if (ids.some(id => { const el = document.getElementById(id); return Boolean(el && el.value && String(el.value).trim() !== ''); })) {
                    return true;
                }
            }
            if (runoffBox && !runoffBox.classList.contains('hidden')) {
                const ids = ['runoffVoterSelect', 'mvpRunoffPinInput'];
                if (ids.some(id => { const el = document.getElementById(id); return Boolean(el && el.value && String(el.value).trim() !== ''); })) {
                    return true;
                }
            }
            return false;
        }

        function renderCurrentView(forceAll = false) {
            updateAdminUI();
            renderMonthSelector();
            if (forceAll) {
                renderMatchesTab();
                renderTeamsTab();
                renderIntegratedMvpCard();
                renderBilling();
                renderHallOfFame();
                renderProfileTab();
            } else {
                if (currentActiveTab === 'matches') {
                    renderMatchesTab();
                    if (!isMvpUserInteracting('integrated')) {
                        renderIntegratedMvpCard();
                    }
                } else if (currentActiveTab === 'teams') {
                    renderTeamsTab();
                } else if (currentActiveTab === 'billing') {
                    if (pendingBillingUpdates.size === 0) {
                        renderBilling();
                    }
                } else if (currentActiveTab === 'halloffame') {
                    renderHallOfFame();
                } else if (currentActiveTab === 'profile') {
                    if (Date.now() - lastSkillUpdateTime < 3000 || isProfileUserInteracting()) {
                        // Ochrona przed resetem wpisów i skakaniem widoku przy live-syncu
                    } else {
                        renderProfileTab();
                    }
                }
            }
            updateCountdownDisplay();
            const dedModal = document.getElementById('dedicatedMvpModal');
            if (dedModal && !dedModal.classList.contains('hidden')) {
                const dedInfo = window.dedicatedMvpMatchInfo;
                const dedMatch = (dedInfo && AppState.months?.[dedInfo.monthName]?.matches?.[dedInfo.matchIndex]) || dedInfo?.match;
                const dedFinishedNow = Boolean(dedMatch && isMvpVotingFinished(dedMatch));
                if (forceAll || dedFinishedNow || !isMvpUserInteracting('dedicated')) {
                    renderDedicatedMvpModal();
                }
            }
            const pCardModal = document.getElementById('playerCardModal');
            if (pCardModal && !pCardModal.classList.contains('hidden') && activePlayerCardName && typeof openPlayerCardModal === 'function') {
                openPlayerCardModal(activePlayerCardName);
            }
        }
