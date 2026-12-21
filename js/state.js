        // ================= GLOBAL APPLICATION STATE (AKS LAUROWA) =================
        let AppState = JSON.parse(JSON.stringify(EMPTY_INITIAL_STATE));

        try {
            Object.defineProperty(window, 'AppState', {
                get() { return AppState; },
                set(v) { AppState = v; },
                configurable: true
            });
        } catch (e) {
            window.AppState = AppState;
        }

        let db = null;
        let isOnlineSync = false;
        let firebaseServerTimeOffset = 0;
        let hasServerTimeSync = false;
        let loggedPlayer = '';
        let isAdmin = false;
        try {
            loggedPlayer = localStorage.getItem(ACTIVE_PLAYER_KEY) || '';
            isAdmin = hasAdminPrivileges(loggedPlayer) || (localStorage.getItem(IS_ADMIN_KEY) === 'true');
        } catch (e) {}

        let showPastMatches = false;
        let hasInitiallySelectedMonth = false;
        let hasUserManuallySelectedMonth = false;
        let hasUserManuallySwitchedTab = false;
        let tabHiddenAtMs = null;
        let tabHiddenDateKey = null;
        let hasLoadedRemoteState = false;
        let countdownTimerInterval = null;
        let toastTimeout = null;
        let currentModalSets = [];
        let teamsViewMode = 'list'; // 'list' | 'tactical' | 'court'
        let currentBillingFilter = 'all';
        let billingMode = 'match'; // 'match' | 'month'
        let selectedBillingMatchIndex = null;
        let currentActiveTab = 'matches';
        let isMatchActionPending = false;
        let activePlayerCardName = null;
        const pendingBillingUpdates = new Set();
        let lastSkillUpdateTime = 0;
