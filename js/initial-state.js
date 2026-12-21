        // ================= SAFE FALLBACK INITIAL STATE (AKS LAUROWA) =================
        // Czysta, bezpieczna struktura startowa — NIGDY nie nadpisuje ani nie scala się z chmurą!
        const EMPTY_INITIAL_STATE = {
            isConfigured: true,
            organizerName: DEFAULT_ORGANIZER_NAME,
            adminPinHash: DEFAULT_ADMIN_PIN_HASH,
            all_players: [],
            player_pins: {
                "Arkadiusz Kurdziałek": DEFAULT_ADMIN_PIN_HASH,
                "Arcadio Morales": DEFAULT_ADMIN_PIN_HASH
            },
            player_avatars: {},
            player_positions: {},
            player_skills: {},
            player_genders: {},
            fair_play: {},
            base_games: {},
            months: {},
            settings: {
                groupName: DEFAULT_SETTINGS.groupName,
                organizerName: DEFAULT_ORGANIZER_NAME,
                hallAddress: DEFAULT_SETTINGS.hallAddress,
                warmupTime: DEFAULT_SETTINGS.warmupTime,
                startTime: DEFAULT_SETTINGS.startTime,
                gameEndTime: DEFAULT_SETTINGS.gameEndTime,
                hallCost: DEFAULT_SETTINGS.hallCost,
                blikPhone: DEFAULT_SETTINGS.blikPhone,
                playingDays: [...DEFAULT_SETTINGS.playingDays],
                firebaseConfig: { ...FIREBASE_CONFIG }
            },
            currentMonth: `${POLISH_MONTHS[new Date().getMonth()]} ${new Date().getFullYear()}`,
            currentMatchIndex: 0
        };

        const INITIAL_STATE = JSON.parse(JSON.stringify(EMPTY_INITIAL_STATE));
