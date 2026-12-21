        // ================= TAB 1: MATCHES, ATTENDANCE & MANUAL SIGNUP LOCK (AKS LAUROWA) =================
        function renderMatchesTab() {
            renderMonthSelector();
            renderNewYearWelcomeBanner();
            renderRecentMvpQuickBanner();
            const monthData = AppState.months[AppState.currentMonth];
            const datesContainer = document.getElementById('matchDatesContainer');
            if (!datesContainer) return;

            if (!monthData) {
                datesContainer.innerHTML = `<span class="text-xs text-slate-500 py-2">Brak meczów. Dodaj miesiąc w Strefie Organizatora.</span>`;
                return;
            }

            const todayStr = getLocalDateKey();
            const globalUpcomingDate = getGlobalUpcomingMatchDate();
            const latestPlayed = getLatestPlayedMatchInfo();
            const allMatches = monthData.matches || [];

            const isEntireMonthPast = allMatches.length > 0 && allMatches.every(m => (m.date || '') < todayStr);
            const isItemVisibleByDefault = (item) => {
                if (isEntireMonthPast) return true;
                if (item.match.date >= todayStr || item.originalIndex === AppState.currentMatchIndex) return true;
                if (getDaysSinceDate(item.match.date) <= 2) return true;
                if (latestPlayed && latestPlayed.monthName === AppState.currentMonth && latestPlayed.matchIndex === item.originalIndex) return true;
                return false;
            };
            const indexedMatches = allMatches.map((m, idx) => ({ match: m, originalIndex: idx }));
            const defaultVisibleCount = indexedMatches.filter(isItemVisibleByDefault).length;
            const hasCollapsiblePastMatches = !isEntireMonthPast && defaultVisibleCount < allMatches.length;

            const togglePastBtn = document.getElementById('togglePastMatchesBtn');
            if (togglePastBtn) {
                if (hasCollapsiblePastMatches || showPastMatches) {
                    togglePastBtn.classList.remove('hidden');
                    togglePastBtn.innerText = showPastMatches ? 'Ukryj minione' : 'Pokaż minione';
                } else {
                    togglePastBtn.classList.add('hidden');
                }
            }

            const visibleMatches = showPastMatches ? indexedMatches : indexedMatches.filter(isItemVisibleByDefault);

            if (visibleMatches.length === 0) {
                datesContainer.innerHTML = `<span class="text-xs text-slate-500 py-2">Brak zaplanowanych meczów w tym miesiącu.</span>`;
            } else {
                datesContainer.innerHTML = visibleMatches.map(item => {
                    const m = item.match;
                    const idx = item.originalIndex;
                    const isSelected = idx === AppState.currentMatchIndex;
                    const pLimit = getMatchPlayingLimit(m);
                    const pSquad = getMatchPlayingSquad(m);
                    const mainCount = pSquad.length;
                    const isFull = mainCount >= pLimit;
                    const dayShort = getShortDayName(m.date);
                    const dayDisplay = (m.date || '').slice(5).split('-').reverse().join('.');
                    const mPhase = getMatchLifecyclePhase(m);
                    const daysAgo = getDaysSinceDate(m.date);
                    const parsedOut = (m.score && typeof parseMatchOutcome === 'function') ? parseMatchOutcome(m.score) : null;

                    let chipIcon = '📅';
                    let badgeText = `${mainCount}/${pLimit}`;
                    if (mPhase === 'cancelled') {
                        chipIcon = '🚫';
                        badgeText = 'Odwołany';
                    } else if (mPhase === 'live') {
                        chipIcon = '🔥';
                        badgeText = 'LIVE';
                    } else if (mPhase === 'post_mvp') {
                        chipIcon = '🏆';
                        badgeText = (daysAgo <= 2) ? 'MTV' : (parsedOut?.setsStr || `${mainCount}/${pLimit}`);
                    } else if (mPhase === 'finished') {
                        chipIcon = '✅';
                        badgeText = parsedOut?.setsStr || `${mainCount}/${pLimit}`;
                    } else if (mPhase === 'locked_manual') {
                        chipIcon = '🔒';
                        badgeText = `${mainCount}/${pLimit}`;
                    } else if (mPhase === 'locked_future') {
                        chipIcon = '🔒';
                        badgeText = `${mainCount}/${pLimit}`;
                    }

                    const btnTone = isSelected
                        ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 border-emerald-400 shadow-md shadow-emerald-500/20 ring-2 ring-emerald-400/40'
                        : mPhase === 'cancelled'
                            ? 'bg-slate-950 text-rose-400 border-rose-900/60 hover:border-rose-700'
                            : (mPhase === 'live' || mPhase === 'post_mvp' || mPhase === 'locked_manual')
                                ? 'bg-slate-950 text-amber-300 border-amber-800/70 hover:border-amber-600'
                                : mPhase === 'locked_future'
                                    ? 'bg-slate-950 text-slate-400 border-slate-800/80 hover:border-slate-700'
                                    : mPhase === 'finished'
                                        ? 'bg-slate-950 text-slate-300 border-slate-800/90 hover:border-emerald-700/70'
                                        : 'bg-slate-950 text-slate-200 border-slate-800 hover:border-slate-700';

                    const badgeTone = isSelected
                        ? 'bg-black/30 text-white font-black shadow-inner'
                        : mPhase === 'cancelled'
                            ? 'bg-rose-950 text-rose-400 border border-rose-900/60 font-bold'
                            : (mPhase === 'live' || mPhase === 'post_mvp' || mPhase === 'locked_manual')
                                ? 'bg-amber-950 text-amber-300 border border-amber-800/80 font-bold'
                                : mPhase === 'finished'
                                    ? 'bg-emerald-950/70 text-emerald-400 border border-emerald-800/60 font-bold'
                                    : mPhase === 'locked_future'
                                        ? 'bg-slate-900 text-slate-500 border border-slate-800'
                                        : isFull
                                            ? 'bg-emerald-950 text-emerald-400 border border-emerald-800/60'
                                            : 'bg-slate-900 text-slate-400 border border-slate-800';

                    return `
                        <button type="button" onclick="selectMatch(${idx})" class="px-3 py-2 rounded-2xl border text-xs font-extrabold transition-all duration-150 shrink-0 flex items-center gap-2 active:scale-95 shadow-sm whitespace-nowrap cursor-pointer ${btnTone}">
                            <span class="whitespace-nowrap shrink-0">${chipIcon} ${dayShort ? dayShort + ' ' : ''}${dayDisplay}</span>
                            <span class="text-[10px] px-1.5 py-0.5 rounded-full font-mono whitespace-nowrap shrink-0 ${mPhase === 'live' && !isSelected ? 'animate-pulse ' : ''}${badgeTone}">${badgeText}</span>
                        </button>
                    `;
                }).join('');
            }

            const currentMatch = monthData.matches[AppState.currentMatchIndex];
            const cancelBtn = document.getElementById('cancelMatchBtn');
            const lockMatchBtn = document.getElementById('lockMatchBtn');
            const quickLockBtn = document.getElementById('quickLockToggleBtn');
            const phaseBadge = document.getElementById('matchPhaseBadge');
            const scoreTextEl = document.getElementById('scoreText');
            const fastJoinSection = document.getElementById('fastJoinSection');
            const postMatchMvpStrip = document.getElementById('postMatchMvpStrip');
            const squadQuickAddBtn = document.getElementById('squadAdminQuickAddBtn');

            if (!currentMatch) {
                document.getElementById('matchDateBadge').innerText = "Brak meczu";
                if (phaseBadge) phaseBadge.classList.add('hidden');
                document.getElementById('matchPlayerCount').innerText = "0/14";
                document.getElementById('mainSquadList').innerHTML = `<div class="p-4 text-center text-xs text-slate-600">Dodaj mecz w zakładce Info lub Profil.</div>`;
                document.getElementById('reserveCardContainer').classList.add('hidden');
                if (scoreTextEl) scoreTextEl.innerText = "-";
                if (fastJoinSection) fastJoinSection.innerHTML = '';
                if (postMatchMvpStrip) { postMatchMvpStrip.classList.add('hidden'); postMatchMvpStrip.innerHTML = ''; }
                if (squadQuickAddBtn) squadQuickAddBtn.classList.add('hidden');
                if (quickLockBtn) quickLockBtn.classList.add('hidden');
                renderMatchDetailsSubtab(null, {});
                updateCountdownDisplay();
                return;
            }

            const phase = getMatchLifecyclePhase(currentMatch);
            const isCancelled = phase === 'cancelled';
            const isPostPhase = phase === 'post_mvp' || phase === 'finished';
            const isPrePhase = phase === 'upcoming' || phase === 'locked_manual' || phase === 'locked_future';
            const isLivePhase = phase === 'live';
            const isManualLocked = Boolean(currentMatch.isManualLocked);

            const attendees = currentMatch.attendees || [];
            const playingLimit = getMatchPlayingLimit(currentMatch);
            const mainPlayers = attendees.slice(0, playingLimit);
            const reservePlayers = attendees.slice(playingLimit);
            const feePerPerson = isCancelled ? 0 : getPerMatchPlayerFee();
            const dayShort = getShortDayName(currentMatch.date);

            document.getElementById('matchDateBadge').innerText = `${dayShort ? dayShort + ' • ' : ''}${currentMatch.date}`;
            document.getElementById('matchPlayerCount').innerText = `${mainPlayers.length}/${playingLimit}`;

            if (phaseBadge) {
                phaseBadge.classList.remove('hidden');
                if (phase === 'cancelled') {
                    phaseBadge.className = "text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full border whitespace-nowrap shrink-0 bg-rose-950/80 text-rose-400 border-rose-800/80";
                    phaseBadge.innerText = "🚫 ODWOŁANY";
                } else if (phase === 'live') {
                    phaseBadge.className = "text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full border whitespace-nowrap shrink-0 bg-amber-950/80 text-amber-300 border-amber-600/80 animate-pulse";
                    phaseBadge.innerText = "🔥 NA ŻYWO";
                } else if (phase === 'post_mvp') {
                    phaseBadge.className = "text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full border whitespace-nowrap shrink-0 bg-amber-950/80 text-amber-300 border-amber-700/80";
                    phaseBadge.innerText = "🏆 GŁOSOWANIE MTV";
                } else if (phase === 'finished') {
                    phaseBadge.className = "text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full border whitespace-nowrap shrink-0 bg-emerald-950/80 text-emerald-400 border-emerald-800/80";
                    phaseBadge.innerText = "✅ ZAKOŃCZONY";
                } else if (phase === 'locked_manual') {
                    phaseBadge.className = "text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full border whitespace-nowrap shrink-0 bg-amber-950/80 text-amber-300 border-amber-600/80";
                    phaseBadge.innerText = "🔒 ZAPISY ZAMKNIĘTE";
                } else if (phase === 'locked_future') {
                    phaseBadge.className = "text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full border whitespace-nowrap shrink-0 bg-slate-900 text-slate-400 border-slate-700/80";
                    phaseBadge.innerText = "🔒 WKRÓTCE";
                } else {
                    phaseBadge.className = "text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full border whitespace-nowrap shrink-0 bg-sky-950/80 text-sky-300 border-sky-800/80";
                    phaseBadge.innerText = (currentMatch.date === globalUpcomingDate) ? "📅 NAJBLIŻSZY" : "📅 ZAPISY";
                }
            }

            document.getElementById('mainSquadBadge').innerText = `${mainPlayers.length}/${playingLimit}`;
            const mainSquadTitle = document.getElementById('mainSquadTitle');
            if (mainSquadTitle) mainSquadTitle.innerText = "Skład Główny";

            if (squadQuickAddBtn) {
                squadQuickAddBtn.classList.toggle('hidden', !(isAdmin && !isCancelled));
            }
            if (quickLockBtn) {
                if (isAdmin && !isCancelled && isPrePhase) {
                    quickLockBtn.classList.remove('hidden');
                    if (isManualLocked) {
                        quickLockBtn.innerText = "Otwórz 🔓";
                        quickLockBtn.className = "text-[10px] font-black px-2 py-0.5 rounded-lg transition active:scale-95 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 whitespace-nowrap cursor-pointer";
                    } else {
                        quickLockBtn.innerText = "Zamknij 🔒";
                        quickLockBtn.className = "text-[10px] font-bold px-2 py-0.5 rounded-lg transition active:scale-95 bg-slate-950 hover:bg-slate-800 text-amber-300 border border-amber-600/40 whitespace-nowrap cursor-pointer";
                    }
                } else {
                    quickLockBtn.classList.add('hidden');
                }
            }

            if (lockMatchBtn) {
                if (isManualLocked) {
                    lockMatchBtn.innerText = "🔓 Otwórz zapisy";
                    lockMatchBtn.className = "bg-emerald-950/70 hover:bg-emerald-900/70 border border-emerald-600/50 text-emerald-300 font-bold px-2.5 py-2 rounded-xl flex items-center justify-center gap-1.5 transition active:scale-95 text-[11px] sm:text-xs whitespace-normal break-words leading-tight cursor-pointer";
                } else {
                    lockMatchBtn.innerText = "🔒 Zamknij zapisy";
                    lockMatchBtn.className = "bg-slate-950/80 hover:bg-slate-900 border border-amber-500/40 text-amber-300 font-bold px-2.5 py-2 rounded-xl flex items-center justify-center gap-1.5 transition active:scale-95 text-[11px] sm:text-xs whitespace-normal break-words leading-tight cursor-pointer";
                }
            }

            const subtabSquadCount = document.getElementById('matchSubtabSquadCount');
            if (subtabSquadCount) subtabSquadCount.innerText = `${mainPlayers.length}/${playingLimit}`;

            const validVotesCount = mainPlayers.filter(p => Boolean(currentMatch.votes && currentMatch.votes[p])).length;
            const isMvpDone = isMvpVotingFinished(currentMatch);
            const subtabMvpLabel = document.getElementById('matchSubtabMvpLabel');
            if (subtabMvpLabel) subtabMvpLabel.innerText = (phase === 'post_mvp') ? 'Głosuj' : 'MTV';

            const subtabMvpBadge = document.getElementById('matchSubtabMvpBadge');
            if (subtabMvpBadge) {
                if (isCancelled || mainPlayers.length === 0) {
                    subtabMvpBadge.classList.add('hidden');
                } else if (isMvpDone) {
                    subtabMvpBadge.classList.remove('hidden');
                    subtabMvpBadge.innerText = "✓";
                } else if (validVotesCount > 0) {
                    subtabMvpBadge.classList.remove('hidden');
                    subtabMvpBadge.innerText = `${validVotesCount}/${mainPlayers.length}`;
                } else {
                    subtabMvpBadge.classList.add('hidden');
                }
            }

            // Hero Match Details
            const warmupTime = AppState.settings?.warmupTime || DEFAULT_SETTINGS.warmupTime;
            const startTime = AppState.settings?.startTime || DEFAULT_SETTINGS.startTime;
            const gameEndTime = AppState.settings?.gameEndTime || DEFAULT_SETTINGS.gameEndTime;
            const hallAddress = AppState.settings?.hallAddress || DEFAULT_SETTINGS.hallAddress;
            const heroDetails = document.getElementById('heroMatchDetails');
            const cancelReason = String(currentMatch.cancelReason || '').trim();

            if (heroDetails) {
                if (isCancelled) {
                    heroDetails.innerHTML = `
                        <span class="inline-flex items-center gap-1 font-semibold text-rose-400 whitespace-normal break-words leading-snug">
                            <span>📅</span>
                            <span>${cancelReason ? `Powód: ${escapeHtml(cancelReason)}` : 'W tym terminie nie gramy.'}</span>
                        </span>
                    `;
                } else {
                    const shortHall = hallAddress.replace(/\s*\(hala\)/i, '');
                    heroDetails.innerHTML = `
                        <span class="inline-flex items-center gap-1 font-medium whitespace-nowrap shrink-0">
                            <span>⏰</span>
                            <span><strong class="text-slate-200 font-mono font-bold">${escapeHtml(warmupTime)}</strong> (${escapeHtml(startTime)}–${escapeHtml(gameEndTime)})</span>
                        </span>
                        <span class="text-slate-600 select-none shrink-0">•</span>
                        <span class="inline-flex items-center gap-1 font-medium whitespace-nowrap shrink-0">
                            <span>📍</span>
                            <span class="text-slate-300" title="${escapeHtml(hallAddress)}">${escapeHtml(shortHall)}</span>
                        </span>
                        <span class="text-slate-600 select-none shrink-0">•</span>
                        <span class="inline-flex items-center gap-1 font-semibold text-emerald-400 whitespace-nowrap shrink-0 font-mono">
                            <span>💸</span>
                            <span>${feePerPerson} zł/os</span>
                        </span>
                    `;
                }
            }

            // Score Card
            const scoreCard = document.getElementById('matchScoreDisplayCard');
            const reportScoreBtn = document.getElementById('matchReportScoreBtn');
            const editScoreBtn = document.getElementById('editMatchScoreBtn');
            const editLabel = document.getElementById('editScoreBtnLabel');
            const adminPanelScoreBtnLabel = document.getElementById('adminPanelScoreBtnLabel');
            if (adminPanelScoreBtnLabel) adminPanelScoreBtnLabel.innerText = currentMatch.score ? 'Edytuj wynik' : 'Wpisz wynik';

            if (scoreCard) {
                if (currentMatch.score) {
                    scoreCard.classList.remove('hidden');
                    if (scoreTextEl) scoreTextEl.innerHTML = formatScoreHtml(currentMatch.score, currentMatch);
                    if (reportScoreBtn) reportScoreBtn.classList.remove('hidden');
                    if (editLabel) editLabel.innerText = "Edytuj";
                    if (editScoreBtn) editScoreBtn.classList.toggle('hidden', !isAdmin);
                } else if (!isCancelled && (isLivePhase || isPostPhase)) {
                    if (isAdmin) {
                        scoreCard.classList.remove('hidden');
                        if (reportScoreBtn) reportScoreBtn.classList.toggle('hidden', !isPostPhase || mainPlayers.length === 0);
                        if (editScoreBtn) editScoreBtn.classList.add('hidden');
                        if (scoreTextEl) {
                            scoreTextEl.innerHTML = `
                                <div class="flex items-center justify-between gap-2 py-0.5 text-xs text-slate-400">
                                    <span>${isLivePhase ? 'Mecz w trakcie — wpisz wynik po grze' : 'Brak wpisanego wyniku'}</span>
                                    <button type="button" onclick="editMatchScorePrompt()" class="bg-amber-500 hover:bg-amber-400 text-slate-950 font-black px-3 py-1.5 rounded-xl text-xs transition active:scale-95 flex items-center gap-1 shadow-sm whitespace-nowrap shrink-0 cursor-pointer">
                                        <span>✏️</span> Wpisz wynik
                                    </button>
                                </div>
                            `;
                        }
                    } else if (isPostPhase && mainPlayers.length > 0) {
                        scoreCard.classList.remove('hidden');
                        if (reportScoreBtn) reportScoreBtn.classList.remove('hidden');
                        if (editScoreBtn) editScoreBtn.classList.add('hidden');
                        if (scoreTextEl) {
                            scoreTextEl.innerHTML = `<div class="text-xs text-slate-400 py-0.5 flex items-center gap-1.5"><span>⏳</span><span>Oczekiwanie na wpisanie wyniku przez Organizatora.</span></div>`;
                        }
                    } else {
                        scoreCard.classList.add('hidden');
                    }
                } else {
                    scoreCard.classList.add('hidden');
                }
            }

            // Post-Match MTV Highlight Strip
            if (postMatchMvpStrip) {
                if (isPostPhase && mainPlayers.length > 0) {
                    const isAttendee = Boolean(loggedPlayer && mainPlayers.includes(loggedPlayer));
                    const hasVoted = Boolean(loggedPlayer && currentMatch.votes && currentMatch.votes[loggedPlayer]);
                    const mvpWinners = isMvpDone ? getMatchMvpWinners(currentMatch) : [];
                    const womenWinners = isMvpDone ? getMatchWomenMvpWinners(currentMatch) : [];

                    if (phase === 'post_mvp') {
                        const needsMyVote = isAttendee && !hasVoted;
                        postMatchMvpStrip.classList.remove('hidden');
                        postMatchMvpStrip.innerHTML = `
                            <div class="bg-slate-950/90 border ${needsMyVote ? 'border-amber-500/70' : 'border-amber-800/50'} rounded-2xl py-2 px-3 flex items-center justify-between gap-2 shadow-sm">
                                <div class="flex items-center gap-2 min-w-0 flex-1">
                                    <span class="text-sm shrink-0">${needsMyVote ? '🗳️' : '🔒'}</span>
                                    <span class="text-[11px] sm:text-xs font-extrabold ${needsMyVote ? 'text-amber-300' : 'text-slate-200'} whitespace-normal break-words block leading-tight">
                                        ${needsMyVote ? 'Grałeś — oddaj głos na MTV!' : `Głosowanie MTV (${validVotesCount}/${mainPlayers.length})`}
                                    </span>
                                </div>
                                <button type="button" onclick="setMatchSubtab('mvp')" class="${needsMyVote ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 font-black' : 'bg-slate-900 hover:bg-slate-800 text-amber-300 border border-amber-700/60 font-bold'} px-2.5 py-1 rounded-xl text-[11px] transition active:scale-95 whitespace-nowrap shrink-0 cursor-pointer">
                                    ${needsMyVote ? 'Głosuj ➔' : 'Stan ➔'}
                                </button>
                            </div>
                        `;
                    } else if (mvpWinners.length > 0 || womenWinners.length > 0) {
                        postMatchMvpStrip.classList.remove('hidden');
                        postMatchMvpStrip.innerHTML = `
                            <div class="bg-slate-950/90 border border-amber-500/35 rounded-2xl py-2 px-3 flex items-center justify-between gap-2 shadow-sm">
                                <div class="flex items-center gap-2 min-w-0 flex-1">
                                    <span class="text-sm shrink-0">👑</span>
                                    <div class="min-w-0 leading-tight space-y-0.5">
                                        ${mvpWinners.length > 0 ? `<span class="text-[11px] sm:text-xs font-bold text-slate-300 whitespace-normal break-words block">MTV: <strong class="font-black text-amber-300">${escapeHtml(mvpWinners.join(' & '))}</strong></span>` : ''}
                                        ${womenWinners.length > 0 ? `<span class="text-[10.5px] font-bold text-pink-300 whitespace-normal break-words block">🌸 MTV Kobiet: <strong class="font-black text-white">${escapeHtml(womenWinners.join(' & '))}</strong></span>` : ''}
                                    </div>
                                </div>
                                <button type="button" onclick="setMatchSubtab('mvp')" class="bg-slate-900 hover:bg-slate-800 text-amber-300 border border-amber-700/50 font-bold px-2.5 py-1 rounded-xl text-[10.5px] transition active:scale-95 whitespace-nowrap shrink-0 cursor-pointer">
                                    Wyniki ➔
                                </button>
                            </div>
                        `;
                    } else {
                        postMatchMvpStrip.classList.add('hidden');
                        postMatchMvpStrip.innerHTML = '';
                    }
                } else {
                    postMatchMvpStrip.classList.add('hidden');
                    postMatchMvpStrip.innerHTML = '';
                }
            }

            if (cancelBtn) cancelBtn.innerText = isCancelled ? "✅ Przywróć" : "🚫 Odwołaj";

            // Render Fast Join / Phase-Aware Action UI (w tym ulepszona blokada ręczna!)
            if (fastJoinSection) {
                const matchLock = isMatchSignupLocked(currentMatch);
                const isUserSigned = loggedPlayer ? attendees.includes(loggedPlayer) : false;
                const isInMain = loggedPlayer && mainPlayers.includes(loggedPlayer);
                const orgFirst = getOrganizerName().split(/\s+/)[0] || 'Organizatora';

                const buildAdminSignupBannerHtml = () => {
                    if (!isAdmin) return '';
                    if (isManualLocked) {
                        return `
                            <div class="bg-amber-950/40 border border-amber-600/60 rounded-2xl p-2.5 flex items-center justify-between gap-2 text-xs shadow-sm">
                                <div class="flex items-center gap-2 min-w-0">
                                    <span class="text-sm shrink-0">🔒</span>
                                    <span class="text-[11px] text-amber-200 font-bold leading-snug whitespace-normal break-words">Zapisy i wypisywanie zamknięte dla graczy (${mainPlayers.length}/${playingLimit}). Jako Admin możesz edytować listę.</span>
                                </div>
                                <button type="button" onclick="toggleLockCurrentMatchWithAuth()" class="px-2.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[10.5px] shrink-0 transition active:scale-95 whitespace-nowrap cursor-pointer">
                                    Otwórz 🔓
                                </button>
                            </div>
                        `;
                    }
                    if (matchLock.locked && matchLock.reason === 'future') {
                        return `
                            <div class="bg-amber-950/30 border border-amber-800/50 rounded-2xl p-2.5 flex items-center justify-between gap-2 text-xs">
                                <span class="text-[11px] text-amber-300 font-semibold leading-snug whitespace-normal break-words">🔒 Dla graczy zapisy ruszą po meczu ${escapeHtml(matchLock.pendingDate)}.</span>
                                <button type="button" onclick="toggleMatchSignupOverride(true)" class="px-2.5 py-1 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[10.5px] shrink-0 transition active:scale-95 whitespace-nowrap cursor-pointer">
                                    Otwórz wcześniej 🔓
                                </button>
                            </div>
                        `;
                    }
                    if (matchLock.isEarlyOverride) {
                        return `
                            <div class="bg-emerald-950/35 border border-emerald-700/50 rounded-2xl p-2.5 flex items-center justify-between gap-2 text-xs">
                                <span class="text-[11px] text-emerald-300 font-bold leading-snug whitespace-normal break-words">🔓 Zapisy na ten przyszły termin są otwarte wcześniej dla wszystkich.</span>
                                <button type="button" onclick="toggleMatchSignupOverride(false)" class="px-2.5 py-1 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 border border-amber-700/60 font-bold text-[10.5px] shrink-0 transition active:scale-95 whitespace-nowrap cursor-pointer">
                                    Cofnij 🔒
                                </button>
                            </div>
                        `;
                    }
                    return '';
                };

                if (isCancelled) {
                    fastJoinSection.classList.remove('hidden');
                    fastJoinSection.innerHTML = `
                        <div class="bg-rose-950/20 border border-rose-900/40 rounded-2xl p-3 flex items-center justify-between gap-2 flex-wrap">
                            <span class="text-xs text-rose-400 font-bold whitespace-normal break-words leading-snug">🚫 Zapisy na ten termin są wyłączone.</span>
                            ${isAdmin ? `
                                <div class="flex items-center gap-1.5 shrink-0">
                                    <button type="button" onclick="editCancelReasonPrompt()" class="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold text-xs transition active:scale-95 whitespace-nowrap cursor-pointer">✏️ Powód</button>
                                    <button type="button" onclick="toggleCancelCurrentMatchWithAuth()" class="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition active:scale-95 whitespace-nowrap cursor-pointer">✅ Przywróć</button>
                                </div>
                            ` : ''}
                        </div>
                    `;
                } else if (isPostPhase) {
                    fastJoinSection.classList.add('hidden');
                    fastJoinSection.innerHTML = '';
                } else if (isLivePhase) {
                    fastJoinSection.classList.remove('hidden');
                    fastJoinSection.innerHTML = `
                        <div class="bg-slate-950/80 border border-amber-700/40 rounded-2xl px-3 py-2.5 flex items-center justify-between gap-2">
                            <div class="flex items-center gap-2 min-w-0">
                                <span class="text-sm shrink-0">🏐</span>
                                <span class="text-xs font-bold text-slate-200 whitespace-normal break-words leading-tight">
                                    ${loggedPlayer ? (isInMain ? 'Grasz w tym meczu — powodzenia!' : (isUserSigned ? 'Jesteś na liście rezerwowej.' : 'Mecz trwa — zapisy zamknięte.')) : 'Mecz właśnie trwa na hali!'}
                                </span>
                            </div>
                            <button type="button" onclick="switchTab('teams')" class="px-2.5 py-1 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold text-[11px] whitespace-nowrap shrink-0 transition active:scale-95 cursor-pointer">
                                Składy ➔
                            </button>
                        </div>
                    `;
                } else if (matchLock.locked && matchLock.reason === 'manual_closed' && !isAdmin) {
                    fastJoinSection.classList.remove('hidden');
                    fastJoinSection.innerHTML = `
                        <div class="space-y-2">
                            ${isUserSigned ? `
                                <div class="bg-slate-950 border border-emerald-800/80 rounded-2xl p-2.5 sm:p-3 flex items-center justify-between gap-2">
                                    <div class="flex items-center gap-2 min-w-0">
                                        ${getPlayerAvatarHtml(loggedPlayer, 'sm')}
                                        <div class="min-w-0">
                                            <p class="text-xs font-extrabold text-white leading-tight">Jesteś na liście!</p>
                                            <p class="text-[11px] ${isInMain ? 'text-emerald-400' : 'text-amber-400'} font-semibold">
                                                ${isInMain ? `🟢 Skład Główny (${playingLimit})` : '⏳ Lista Rezerwowa'}
                                            </p>
                                        </div>
                                    </div>
                                    <span class="text-[10px] font-bold text-amber-300 bg-amber-950/60 border border-amber-700/50 px-2 py-1 rounded-xl whitespace-nowrap shrink-0">🔒 Lista zamknięta</span>
                                </div>
                            ` : ''}
                            <div class="signup-manual-locked-card bg-slate-950/90 border border-amber-500/50 rounded-2xl p-3.5 text-center space-y-1.5 shadow-inner">
                                <h4 class="font-black text-amber-300 text-xs sm:text-sm leading-tight">🔒 Zapisy zamknięte przez Organizatora</h4>
                                <p class="text-[11px] text-slate-300 leading-snug">
                                    Lista została zamknięta (${mainPlayers.length}/${playingLimit}). W sprawach dopisania lub rezygnacji napisz do: <strong class="text-white">${escapeHtml(orgFirst)}</strong>.
                                </p>
                            </div>
                        </div>
                    `;
                } else if (matchLock.locked && matchLock.reason === 'future' && !isAdmin) {
                    fastJoinSection.classList.remove('hidden');
                    const pendingDay = getShortDayName(matchLock.pendingDate);
                    fastJoinSection.innerHTML = `
                        <div class="space-y-2">
                            ${isUserSigned ? `
                                <div class="bg-slate-950 border border-amber-800/80 rounded-2xl p-2.5 sm:p-3 flex items-center justify-between gap-2">
                                    <div class="flex items-center gap-2 min-w-0">
                                        ${getPlayerAvatarHtml(loggedPlayer, 'sm')}
                                        <div class="min-w-0">
                                            <p class="text-xs font-extrabold text-white leading-tight">Jesteś na liście tego meczu</p>
                                            <p class="text-[11px] ${isInMain ? 'text-emerald-400' : 'text-amber-400'} font-semibold">${isInMain ? `🟢 Skład Główny (${playingLimit})` : '⏳ Lista Rezerwowa'}</p>
                                        </div>
                                    </div>
                                    <button type="button" onclick="removePlayerFromCurrentMatch(${toInlineArgument(loggedPlayer)})" class="text-xs font-bold text-rose-400 hover:text-rose-300 bg-slate-900 border border-slate-700 px-2.5 py-1.5 rounded-xl transition shrink-0 whitespace-nowrap cursor-pointer">Wypisz ✕</button>
                                </div>
                            ` : ''}
                            <div class="bg-slate-950/90 border border-slate-800 rounded-2xl p-3.5 text-center space-y-2 shadow-inner">
                                <h4 class="font-black text-slate-200 text-xs sm:text-sm">🔒 Zapisy jeszcze zablokowane</h4>
                                <p class="text-[11px] text-slate-400 leading-snug">
                                    Najpierw gramy <strong class="text-emerald-400 font-bold">${escapeHtml(pendingDay)} ${escapeHtml(matchLock.pendingDate)}</strong> — zapisy ruszą zaraz po meczu.
                                </p>
                                <button type="button" onclick="selectMatchByDate('${escapeHtml(matchLock.pendingDate)}')" class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-800 text-emerald-300 rounded-xl text-xs font-bold transition active:scale-95 shadow-sm cursor-pointer">
                                    <span>📅 Najbliższy mecz (${escapeHtml(matchLock.pendingDate.slice(5))}) ➔</span>
                                </button>
                            </div>
                        </div>
                    `;
                } else if (loggedPlayer) {
                    fastJoinSection.classList.remove('hidden');
                    const adminBannerHtml = buildAdminSignupBannerHtml();
                    fastJoinSection.innerHTML = `
                        <div class="space-y-2">
                            ${adminBannerHtml}
                            ${isUserSigned ? `
                                <div class="bg-slate-950 border border-emerald-800/80 rounded-2xl p-2.5 sm:p-3 flex items-center justify-between gap-2">
                                    <div class="flex items-center gap-2 min-w-0">
                                        ${getPlayerAvatarHtml(loggedPlayer, 'sm')}
                                        <div class="min-w-0">
                                            <p class="text-xs font-extrabold text-white leading-tight">Jesteś na liście!</p>
                                            <p class="text-[11px] ${isInMain ? 'text-emerald-400' : 'text-amber-400'} font-semibold">
                                                ${isInMain ? `🟢 Skład Główny (${playingLimit})` : '⏳ Lista Rezerwowa'}
                                            </p>
                                        </div>
                                    </div>
                                    <button type="button" onclick="removePlayerFromCurrentMatch(${toInlineArgument(loggedPlayer)})" class="text-xs font-bold text-rose-400 hover:text-rose-300 bg-slate-900 border border-slate-700 px-2.5 py-1.5 rounded-xl transition-all duration-150 active:scale-95 shrink-0 whitespace-nowrap cursor-pointer">
                                        Wypisz ✕
                                    </button>
                                </div>
                            ` : `
                                <button type="button" onclick="addSpecificPlayerToMatch(${toInlineArgument(loggedPlayer)})" class="w-full bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-slate-950 font-black px-3 sm:px-4 py-3 rounded-2xl text-xs sm:text-sm transition-all duration-150 shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2 min-w-0 whitespace-nowrap cursor-pointer">
                                    ${getPlayerAvatarHtml(loggedPlayer, 'xs', 'ring-2 ring-slate-950 shrink-0')}
                                    <span>Zapisz mnie na mecz 🏐</span>
                                </button>
                            `}

                            <div class="grid ${isAdmin && !isManualLocked ? 'grid-cols-2' : 'grid-cols-1'} gap-2">
                                <button type="button" onclick="openGuestSignupModal()" class="w-full bg-slate-950 hover:bg-slate-850 border border-slate-800 text-slate-300 font-bold px-3 py-2 rounded-2xl text-xs transition-all duration-150 active:scale-[0.98] flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer">
                                    <span>👥</span><span>+ Dopisz</span>
                                </button>
                                ${isAdmin && !isManualLocked ? `
                                    <button type="button" onclick="toggleLockCurrentMatchWithAuth()" class="w-full bg-slate-950 hover:bg-slate-850 border border-amber-600/40 text-amber-300 font-bold px-3 py-2 rounded-2xl text-xs transition-all duration-150 active:scale-[0.98] flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer">
                                        <span>🔒</span><span>Zamknij zapisy</span>
                                    </button>
                                ` : ''}
                            </div>
                        </div>
                    `;
                } else {
                    fastJoinSection.classList.remove('hidden');
                    const sortedPlayers = [...AppState.all_players].sort((a, b) => a.localeCompare(b, 'pl'));
                    const adminBannerHtml = buildAdminSignupBannerHtml();
                    fastJoinSection.innerHTML = `
                        <div class="space-y-2">
                            ${adminBannerHtml}
                            <div class="flex items-center justify-between">
                                <label for="matchPlayerSelect" class="block text-xs font-extrabold text-slate-300 uppercase tracking-wider">Wybierz gracza:</label>
                                <button type="button" onclick="switchTab('profile')" class="text-xs text-emerald-400 font-bold hover:underline whitespace-nowrap shrink-0 cursor-pointer">🔑 Zaloguj PIN-em</button>
                            </div>
                            <div class="relative">
                                <select id="matchPlayerSelect" aria-label="Wybierz zawodnika z listy" class="w-full min-w-0 bg-slate-950 border-2 border-slate-700 focus:border-emerald-400 rounded-2xl pl-3.5 pr-9 py-2.5 text-[13px] sm:text-sm font-bold text-white focus:outline-none transition cursor-pointer appearance-none">
                                    <option value="">-- Wybierz swoje imię --</option>
                                    ${sortedPlayers.map(p => {
                                        const isAlreadySigned = attendees.includes(p);
                                        return `<option value="${escapeHtml(p)}" ${isAlreadySigned ? 'disabled class="text-slate-600 bg-slate-900"' : 'class="text-white bg-slate-950 font-semibold"'}>${escapeHtml(p)}${isAlreadySigned ? ' (zapisany/a)' : ''}</option>`;
                                    }).join('')}
                                </select>
                                <div class="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3.5 text-emerald-400 font-bold">▼</div>
                            </div>
                            <div class="grid grid-cols-2 gap-2 pt-0.5">
                                <button type="button" onclick="addPlayerToCurrentMatchFromSelect()" class="bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-slate-950 font-black py-2.5 rounded-2xl text-xs transition shadow-md shadow-emerald-500/20 whitespace-nowrap cursor-pointer">Zapisz 🏐</button>
                                <button type="button" onclick="openGuestSignupModal()" class="bg-slate-950 hover:bg-slate-850 border border-slate-800 text-slate-300 font-bold py-2.5 rounded-2xl text-xs transition active:scale-[0.98] whitespace-nowrap cursor-pointer">+ Gość 👥</button>
                            </div>
                        </div>
                    `;
                }
            }

            // Main Squad List (z naszymi eleganckimi mikro-pigułkami pozycji!)
            const mainPulseDot = document.getElementById('mainSquadPulseDot');
            if (mainPulseDot) {
                mainPulseDot.className = isCancelled
                    ? "w-2.5 h-2.5 rounded-full bg-rose-400 shrink-0"
                    : (isManualLocked
                        ? "w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0"
                        : (isPostPhase
                            ? "w-2.5 h-2.5 rounded-full bg-emerald-400 shrink-0"
                            : "w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shrink-0"));
            }

            const mainListEl = document.getElementById('mainSquadList');
            const allStreaks = typeof getAllPlayersStreaks === 'function' ? getAllPlayersStreaks() : {};
            let squadHtml = "";
            if (mainPlayers.length === 0) {
                squadHtml = `
                    <div class="p-4 text-center text-xs ${isCancelled ? 'text-rose-400/90 font-semibold' : 'text-slate-500 italic'} whitespace-normal break-words leading-snug">
                        ${isCancelled
                            ? '🚫 Ten mecz został odwołany — zapisy są wyłączone.'
                            : (isPostPhase ? 'Brak zapisanych graczy na tym meczu.' : 'Skład jest pusty. Zapisz się na mecz powyżej!&nbsp;🏐')}
                    </div>
                `;
            } else {
                if (isCancelled) {
                    squadHtml += `<div class="px-3 py-2 text-center text-[11px] font-bold text-rose-400 bg-rose-950/25">🚫 Mecz odwołany — zapisy są zamrożone.</div>`;
                }
                for (let i = 0; i < mainPlayers.length; i++) {
                    const p = mainPlayers[i];
                    const isGuest = !AppState.all_players.includes(p);
                    const isMe = (p === loggedPlayer);
                    // Po ręcznym zamknięciu listy zwykły gracz nie może sam się wypisać
                    const canRemove = isAdmin || (isMe && isPrePhase && !isManualLocked);
                    const pStreak = (allStreaks[p]?.current) || 0;
                    const posPills = getPlayerPositionsMicroBadgesHtml(p, 2, true);
                    const streakBadge = pStreak >= 2 ? `
                        <span class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[9.5px] font-black font-mono bg-amber-500/15 text-amber-300 border border-amber-500/30 shrink-0 select-none whitespace-nowrap" title="Seria obecności: ${pluralizeMatches(pStreak)} z rzędu">
                            🔥${pStreak}
                        </span>
                    ` : '';
                    squadHtml += `
                        <div class="flex items-center justify-between px-3 py-2 text-xs gap-2 hover:bg-slate-900/40 transition">
                            <div class="flex items-center gap-2 min-w-0 flex-1 cursor-pointer group" onclick="openPlayerCardModal(${toInlineArgument(p)})">
                                <span class="font-mono font-bold text-slate-500 w-4 shrink-0 text-right">${i + 1}.</span>
                                <span class="shrink-0">${getPlayerAvatarHtml(p, 'xs')}</span>
                                <div class="min-w-0 flex-1">
                                    <div class="flex items-center gap-1.5 flex-wrap">
                                        <span class="font-semibold ${isMe ? 'text-emerald-300 font-bold' : 'text-slate-200'} group-hover:text-amber-300 transition whitespace-normal break-words leading-tight" title="${escapeHtml(p)}">${formatPlayerNameHtml(p)}</span>
                                        ${isMe ? '<span class="text-[9px] font-black bg-emerald-950 text-emerald-300 border border-emerald-800/80 px-1.5 py-0.5 rounded-md shrink-0 whitespace-nowrap">TY</span>' : ''}
                                        ${isGuest ? '<span class="text-[9px] font-semibold text-slate-400 bg-slate-900 border border-slate-800 px-1.5 py-0.5 rounded shrink-0 whitespace-nowrap">Gość</span>' : ''}
                                        ${streakBadge}
                                    </div>
                                </div>
                            </div>
                            <div class="flex items-center gap-1.5 shrink-0">
                                ${posPills}
                                ${canRemove ? `
                                    <button type="button" onclick="removePlayerFromCurrentMatch(${toInlineArgument(p)})" title="${isMe ? 'Wypisz się z meczu' : 'Usuń z listy (Organizator)'}" class="text-slate-500 hover:text-rose-400 font-bold min-w-[30px] min-h-[30px] flex items-center justify-center transition active:scale-90 text-sm shrink-0">✕</button>
                                ` : ''}
                            </div>
                        </div>
                    `;
                }
                const freeSlots = playingLimit - mainPlayers.length;
                if (freeSlots > 0 && isPrePhase && !isManualLocked) {
                    squadHtml += `
                        <div class="px-3.5 py-2.5 text-center text-xs text-slate-400 bg-slate-950/40 font-medium flex items-center justify-center gap-1.5 whitespace-nowrap">
                            <span>✨</span>
                            <span>Wolne miejsca: <strong class="text-emerald-400 font-mono font-bold">${freeSlots}</strong></span>
                        </div>
                    `;
                }
            }
            mainListEl.innerHTML = squadHtml;

            // Reserve Squad list
            const reserveCard = document.getElementById('reserveCardContainer');
            const reserveListEl = document.getElementById('reserveSquadList');
            if (reservePlayers.length > 0) {
                reserveCard.classList.remove('hidden');
                document.getElementById('reserveSquadBadge').innerText = `${pluralizePlayers(reservePlayers.length)} w kolejce`;
                reserveListEl.innerHTML = reservePlayers.map((p, idx) => {
                    const isMe = (p === loggedPlayer);
                    const isGuest = !AppState.all_players.includes(p);
                    const canRemove = isAdmin || (isMe && isPrePhase && !isManualLocked);
                    const posPills = getPlayerPositionsMicroBadgesHtml(p, 2, true);
                    return `
                        <div class="flex items-center justify-between px-3 py-2 text-xs gap-2 hover:bg-slate-900/40 transition">
                            <div class="flex items-center gap-2 min-w-0 flex-1 cursor-pointer group" onclick="openPlayerCardModal(${toInlineArgument(p)})">
                                <span class="font-mono font-bold text-amber-500/80 w-5 shrink-0">R${idx + 1}.</span>
                                <span class="shrink-0">${getPlayerAvatarHtml(p, 'xs')}</span>
                                <div class="flex items-center gap-1.5 flex-wrap min-w-0 flex-1">
                                    <span class="font-medium ${isMe ? 'text-amber-300 font-bold' : 'text-slate-300'} group-hover:text-amber-300 transition whitespace-normal break-words leading-tight" title="${escapeHtml(p)}">${formatPlayerNameHtml(p)}</span>
                                    ${isMe ? '<span class="text-[9px] font-black bg-amber-950 text-amber-300 border border-amber-800/80 px-1.5 py-0.5 rounded-md shrink-0 whitespace-nowrap">TY</span>' : ''}
                                    ${isGuest ? '<span class="text-[9px] font-semibold text-slate-400 bg-slate-900 border border-slate-800 px-1.5 py-0.5 rounded shrink-0 whitespace-nowrap">Gość</span>' : ''}
                                </div>
                            </div>
                            <div class="flex items-center gap-1.5 shrink-0">
                                ${posPills}
                                ${canRemove ? `
                                    <button type="button" onclick="removePlayerFromCurrentMatch(${toInlineArgument(p)})" title="${isMe ? 'Wypisz się z rezerwy' : 'Usuń z rezerwy (Organizator)'}" class="text-slate-500 hover:text-rose-400 font-bold min-w-[30px] min-h-[30px] flex items-center justify-center transition active:scale-90 text-sm shrink-0">✕</button>
                                ` : ''}
                            </div>
                        </div>
                    `;
                }).join('');
            } else {
                reserveCard.classList.add('hidden');
            }

            renderMatchDetailsSubtab(currentMatch, {
                phase,
                warmupTime,
                startTime,
                gameEndTime,
                hallAddress,
                feePerPerson,
                mainPlayers,
                playingLimit
            });
            setMatchSubtab(currentMatchSubtab);
            updateCountdownDisplay();
        }

        function selectMatch(idx, targetSubtab = null) {
            AppState.currentMatchIndex = idx;
            if (targetSubtab) {
                currentMatchSubtab = targetSubtab;
            }
            renderMatchesTab();
            renderTeamsTab();
            renderIntegratedMvpCard();
            updateCountdownDisplay();
            setMatchSubtab(currentMatchSubtab);
        }

        function copyQuickMatchLink() {
            const monthData = AppState.months[AppState.currentMonth];
            const currentMatch = monthData?.matches?.[AppState.currentMatchIndex];
            const baseUrl = window.location.href.split('?')[0].split('#')[0];
            const link = currentMatch?.date
                ? `${baseUrl}?match=${encodeURIComponent(currentMatch.date)}`
                : baseUrl;
            const gName = AppState.settings?.groupName || DEFAULT_SETTINGS.groupName;
            const msg = currentMatch?.date
                ? `🏐 ${gName} — zapisy na mecz (${getShortDayName(currentMatch.date)} ${currentMatch.date}):\n${link}`
                : `🏐 ${gName} — zapisy na siatkówkę:\n${link}`;
            copyToClipboard(msg, "Skopiowano link do zapisów na Messengera! 📋");
        }

        function addSpecificPlayerToMatch(name) {
            if (!name) return;
            if (isMatchActionPending) return;
            isMatchActionPending = true;

            const targetMonth = AppState.currentMonth;
            const targetMatchIndex = AppState.currentMatchIndex;
            const currentMatch = AppState.months[targetMonth]?.matches?.[targetMatchIndex];
            if (!currentMatch) {
                isMatchActionPending = false;
                return;
            }

            if (!isAdmin) {
                const lockStatus = isMatchSignupLocked(currentMatch);
                if (lockStatus.locked) {
                    showToast(lockStatus.message);
                    isMatchActionPending = false;
                    return;
                }
            }

            let rejectionReason = null;
            atomicStateTransaction((state) => {
                rejectionReason = null;
                const m = state.months?.[targetMonth]?.matches?.[targetMatchIndex];
                if (!m) {
                    rejectionReason = 'missing_match';
                    return false;
                }
                if (!isAdmin) {
                    const remoteLock = isMatchSignupLocked(m, state);
                    if (remoteLock.locked) {
                        rejectionReason = remoteLock.message || 'Zapisy na ten mecz są zamknięte.';
                        return false;
                    }
                }
                if (!Array.isArray(m.attendees)) m.attendees = [];
                if (m.attendees.includes(name)) {
                    rejectionReason = 'already_signed';
                    return false;
                }

                m.attendees.push(name);
                if (!Array.isArray(state.all_players)) state.all_players = [];
                if (!state.all_players.includes(name)) {
                    state.all_players.push(name);
                    if (!state.player_skills) state.player_skills = {};
                    state.player_skills[name] = 3;
                }
                return state;
            }, (success, err) => {
                isMatchActionPending = false;
                if (success) {
                    renderCurrentView();
                    showToast(`Zapisano: ${name} ✅`);
                } else if (err) {
                    showToast(`Błąd zapisu: ${err.message || 'spróbuj ponownie'}`);
                } else if (rejectionReason === 'already_signed') {
                    showToast(`${name} jest już na liście tego meczu.`);
                } else if (rejectionReason === 'missing_match') {
                    renderCurrentView();
                    showToast('Nie znaleziono wybranego meczu. Odświeżono listę.');
                } else if (rejectionReason) {
                    renderCurrentView();
                    showToast(rejectionReason);
                } else {
                    renderCurrentView();
                    showToast('Nie udało się zapisać — spróbuj ponownie.');
                }
            });
        }

        function addPlayerToCurrentMatchFromSelect() {
            const select = document.getElementById('matchPlayerSelect');
            const name = select ? select.value.trim() : "";
            if (!name) {
                showToast("Wybierz swoje imię z listy rozwijanej!");
                select?.focus();
                return;
            }
            addSpecificPlayerToMatch(name);
        }

        function openGuestSignupModal() {
            const monthData = AppState.months[AppState.currentMonth];
            const currentMatch = monthData?.matches?.[AppState.currentMatchIndex];
            if (!isAdmin && currentMatch) {
                const lockStatus = isMatchSignupLocked(currentMatch);
                if (lockStatus.locked) {
                    showToast(lockStatus.message);
                    return;
                }
            }

            setInlineAuthError('guestSignupError', '');
            const select = document.getElementById('guestSelectFromDir');
            const input = document.getElementById('guestCustomNameInput');
            if (input) input.value = '';

            if (select) {
                const attendees = currentMatch ? (currentMatch.attendees || []) : [];
                const sortedPlayers = [...AppState.all_players].sort((a, b) => a.localeCompare(b, 'pl'));
                select.innerHTML = `<option value="">-- Wybierz gracza z bazy --</option>` +
                    sortedPlayers.map(p => {
                        const isAlready = attendees.includes(p);
                        return `<option value="${escapeHtml(p)}" ${isAlready ? 'disabled' : ''}>${escapeHtml(p)}${isAlready ? ' (już na liście)' : ''}</option>`;
                    }).join('');
            }

            document.getElementById('guestSignupModal')?.classList.remove('hidden');
        }

        function closeGuestSignupModal() {
            setInlineAuthError('guestSignupError', '');
            document.getElementById('guestSignupModal')?.classList.add('hidden');
        }

        function submitGuestSignup() {
            setInlineAuthError('guestSignupError', '');
            const select = document.getElementById('guestSelectFromDir');
            const input = document.getElementById('guestCustomNameInput');

            let name = input ? input.value.trim() : '';
            if (!name && select && select.value) {
                name = select.value.trim();
            }

            name = normalizePlayerName(name);
            if (!name) {
                setInlineAuthError('guestSignupError', 'Wybierz gracza z listy lub wpisz imię gościa.');
                return;
            }

            addSpecificPlayerToMatch(name);
            closeGuestSignupModal();
        }

        function removePlayerFromCurrentMatch(name) {
            if (isMatchActionPending) return;
            const isMe = (name === loggedPlayer);
            const targetMonth = AppState.currentMonth;
            const targetMatchIndex = AppState.currentMatchIndex;
            const currentMatch = AppState.months[targetMonth]?.matches?.[targetMatchIndex];

            if (!isAdmin && !isMe) {
                showToast("Tylko Organizator może wypisywać innych graczy! 🔒");
                return;
            }
            if (!isAdmin && currentMatch?.isManualLocked) {
                const orgFirst = getOrganizerName().split(/\s+/)[0] || 'Organizatora';
                showToast(`Lista jest zamknięta! W sprawach zmian napisz do: ${orgFirst} 🔒`);
                return;
            }
            if (!confirm(`Czy na pewno usunąć z listy gracza: ${name}?`)) return;
            isMatchActionPending = true;

            let wasInMainSquad = false;
            let firstReserve = null;
            let rejectionReason = null;

            atomicStateTransaction((state) => {
                rejectionReason = null;
                const m = state.months?.[targetMonth]?.matches?.[targetMatchIndex];
                if (!m || !Array.isArray(m.attendees)) return false;

                if (!isAdmin && m.isManualLocked) {
                    const orgFirst = getOrganizerName(state).split(/\s+/)[0] || 'Organizatora';
                    rejectionReason = `Lista jest zamknięta! W sprawach zmian napisz do: ${orgFirst} 🔒`;
                    return false;
                }

                const oldAttendees = m.attendees;
                const playingLimit = getMatchPlayingLimit(m);
                wasInMainSquad = oldAttendees.slice(0, playingLimit).includes(name);
                firstReserve = oldAttendees.length > playingLimit ? oldAttendees[playingLimit] : null;

                m.attendees = oldAttendees.filter(p => p !== name);
                if (m.votes && m.votes[name]) delete m.votes[name];
                if (m.votesWomen && m.votesWomen[name]) delete m.votesWomen[name];
                if (m.specialVotes && m.specialVotes[name]) delete m.specialVotes[name];
                if (m.teams) {
                    const wasInTeams = (Array.isArray(m.teams.dark) && m.teams.dark.includes(name)) || (Array.isArray(m.teams.light) && m.teams.light.includes(name));
                    if (Array.isArray(m.teams.dark)) m.teams.dark = m.teams.dark.filter(p => p !== name);
                    if (Array.isArray(m.teams.light)) m.teams.light = m.teams.light.filter(p => p !== name);
                    if (m.teams.darkRoles && m.teams.darkRoles[name]) delete m.teams.darkRoles[name];
                    if (m.teams.lightRoles && m.teams.lightRoles[name]) delete m.teams.lightRoles[name];
                    if (wasInTeams && typeof invalidateMatchPreLockOddsCache === 'function') {
                        invalidateMatchPreLockOddsCache(m);
                    }
                }
                return state;
            }, (success) => {
                isMatchActionPending = false;
                if (success) {
                    renderCurrentView();
                    if (wasInMainSquad && firstReserve && firstReserve !== name) {
                        showToast(`Wypisano ${name}. ${firstReserve} awansował(a) do składu głównego! 🏐`);
                    } else {
                        showToast(`Wypisano: ${name}`);
                    }
                } else if (rejectionReason) {
                    renderCurrentView();
                    showToast(rejectionReason);
                }
            });
        }

        function toggleLockCurrentMatchWithAuth() {
            requireAdminAuth(() => {
                const targetMonth = AppState.currentMonth;
                const targetMatchIndex = AppState.currentMatchIndex;
                const currentMatch = AppState.months[targetMonth]?.matches?.[targetMatchIndex];
                if (!currentMatch) return;

                let nextLocked = false;
                commitProfileCloudMutation((stateObj) => {
                    const m = stateObj.months?.[targetMonth]?.matches?.[targetMatchIndex];
                    if (!m) return false;
                    nextLocked = !Boolean(m.isManualLocked);
                    if (nextLocked) m.isManualLocked = true;
                    else delete m.isManualLocked;
                    return stateObj;
                }, {
                    onDone: (ok) => {
                        if (!ok) return;
                        renderCurrentView();
                        showToast(nextLocked
                            ? "Zapisy i wypisywanie na ten mecz zostały zamknięte 🔒"
                            : "Zapisy na ten mecz zostały ponownie otwarte 🔓");
                    }
                });
            });
        }

        function toggleMatchSignupOverride(enableOverride) {
            requireAdminAuth(() => {
                const targetMonth = AppState.currentMonth;
                const targetMatchIndex = AppState.currentMatchIndex;
                const currentMatch = AppState.months[targetMonth]?.matches?.[targetMatchIndex];
                if (!currentMatch) return;

                const confirmMsg = enableOverride
                    ? `Otworzyć zapisy na przyszły mecz ${currentMatch.date} wcześniej dla wszystkich graczy?`
                    : `Przywrócić domyślną blokadę (mecz po meczu) dla terminu ${currentMatch.date}?`;
                if (!confirm(confirmMsg)) return;

                commitProfileCloudMutation((stateObj) => {
                    const m = stateObj.months?.[targetMonth]?.matches?.[targetMatchIndex];
                    if (!m) return false;
                    if (enableOverride) m.signupOpenOverride = true;
                    else delete m.signupOpenOverride;
                    return stateObj;
                }, {
                    onDone: (ok) => {
                        if (!ok) return;
                        renderCurrentView();
                        showToast(enableOverride ? '🔓 Zapisy na ten termin otwarte wcześniej!' : '🔒 Przywrócono zasadę mecz po meczu.');
                    }
                });
            });
        }

        function clearCurrentMatchSquadWithAuth() {
            requireAdminAuth(() => {
                const targetMonth = AppState.currentMonth;
                const targetMatchIndex = AppState.currentMatchIndex;
                const currentMatch = AppState.months[targetMonth]?.matches?.[targetMatchIndex];
                if (!currentMatch) return;

                if (!confirm(`Czy na pewno wyczyścić cały skład na mecz ${currentMatch.date}? Wszyscy gracze zostaną wypisani.`)) return;

                commitProfileCloudMutation((stateObj) => {
                    const m = stateObj.months?.[targetMonth]?.matches?.[targetMatchIndex];
                    if (!m) return false;
                    m.attendees = [];
                    m.votes = {};
                    if (m.votesWomen) m.votesWomen = {};
                    if (m.specialVotes) m.specialVotes = {};
                    if (m.mvpTieBreak) delete m.mvpTieBreak;
                    m.mvpClosed = false;
                    m.teams = null;
                    if (typeof invalidateMatchPreLockOddsCache === 'function') {
                        invalidateMatchPreLockOddsCache(m);
                    }
                    return stateObj;
                }, {
                    onDone: (ok) => {
                        if (!ok) return;
                        renderCurrentView();
                        showToast("Wyczyszczono listę obecności na ten mecz! 🧹");
                    }
                });
            });
        }

        function toggleCancelCurrentMatchWithAuth() {
            requireAdminAuth(() => {
                const targetMonth = AppState.currentMonth;
                const targetMatchIndex = AppState.currentMatchIndex;
                const currentMatch = AppState.months[targetMonth]?.matches?.[targetMatchIndex];
                if (!currentMatch) return;

                const willCancel = !currentMatch.isCancelled;
                let nextReason = '';
                if (willCancel) {
                    const input = prompt(
                        'Powód odwołania (opcjonalnie, np. święto, hala zajęta — możesz zostawić puste):',
                        currentMatch.cancelReason || ''
                    );
                    if (input === null) return;
                    nextReason = input.trim().slice(0, 80);
                }

                let nextCancelled = false;
                commitProfileCloudMutation((stateObj) => {
                    const m = stateObj.months?.[targetMonth]?.matches?.[targetMatchIndex];
                    if (!m) return false;
                    nextCancelled = !m.isCancelled;
                    m.isCancelled = nextCancelled;
                    m.cancelReason = nextCancelled ? nextReason : '';
                    return stateObj;
                }, {
                    onDone: (ok) => {
                        if (!ok) return;
                        renderCurrentView();
                        showToast(nextCancelled
                            ? (nextReason ? `Mecz odwołany (${nextReason})` : "Mecz został odwołany (0 zł)!")
                            : "Mecz został przywrócony!");
                    }
                });
            });
        }

        function editCancelReasonPrompt() {
            requireAdminAuth(() => {
                const targetMonth = AppState.currentMonth;
                const targetMatchIndex = AppState.currentMatchIndex;
                const currentMatch = AppState.months[targetMonth]?.matches?.[targetMatchIndex];
                if (!currentMatch || !currentMatch.isCancelled) return;

                const input = prompt('Podaj powód odwołania (zostaw puste, aby usunąć):', currentMatch.cancelReason || '');
                if (input === null) return;
                const cleanReason = input.trim().slice(0, 80);

                commitProfileCloudMutation((stateObj) => {
                    const m = stateObj.months?.[targetMonth]?.matches?.[targetMatchIndex];
                    if (!m) return false;
                    m.cancelReason = cleanReason;
                    return stateObj;
                }, {
                    onDone: (ok) => {
                        if (!ok) return;
                        renderCurrentView();
                        showToast(cleanReason ? `Zapisano powód: ${cleanReason}` : 'Usunięto opis powodu odwołania.');
                    }
                });
            });
        }

        function deleteCurrentMatchWithAuth() {
            requireAdminAuth(() => {
                const targetMonth = AppState.currentMonth;
                const targetMatchIndex = AppState.currentMatchIndex;
                const currentMatch = AppState.months[targetMonth]?.matches?.[targetMatchIndex];
                if (!currentMatch) return;

                if (!confirm(`Trwale usunąć mecz ${currentMatch.date}?`)) return;

                commitProfileCloudMutation((stateObj) => {
                    const mObj = stateObj.months?.[targetMonth];
                    if (!mObj || !Array.isArray(mObj.matches) || !mObj.matches[targetMatchIndex]) return false;
                    mObj.matches.splice(targetMatchIndex, 1);
                    return stateObj;
                }, {
                    onDone: (ok) => {
                        if (!ok) return;
                        const remaining = AppState.months?.[targetMonth]?.matches?.length || 0;
                        AppState.currentMatchIndex = Math.max(0, Math.min(AppState.currentMatchIndex, remaining - 1));
                        renderCurrentView(true);
                        showToast("Termin meczu usunięty! 🗑️");
                    }
                });
            });
        }
