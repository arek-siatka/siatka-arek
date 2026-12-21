        // ================= SYSTEM ODZNAK (SKALOWANY 2027+ DLA 2x/TYG.), HALL OF FAME, REKORDY & KARTA GRACZA =================
        function calculatePlayerCareerOutcomes(playerName, beforeMatch = null, stateObj = AppState) {
            if (!playerName) return { all: [], recent: [], totalWins: 0, totalLosses: 0 };
            const allMatches = [];
            Object.keys(stateObj?.months || {}).forEach(mName => {
                (stateObj.months[mName]?.matches || []).forEach(m => {
                    if (!m || m.isCancelled) return;
                    if (beforeMatch) {
                        if (m === beforeMatch || (beforeMatch.date && m.date && m.date >= beforeMatch.date)) return;
                    }
                    allMatches.push(m);
                });
            });

            allMatches.sort((a, b) => (a.date || '').localeCompare(b.date || ''));
            const outcomes = [];

            allMatches.forEach(m => {
                if (!m.score || !m.teams) return;
                const { dark, light } = getCanonicalMatchSquadTeams(m);
                const isDark = dark.includes(playerName);
                const isLight = light.includes(playerName);
                if (!isDark && !isLight) return;

                const parsed = parseMatchOutcome(m.score);
                if (!parsed || !parsed.winner) return;

                if (isDark) outcomes.push(parsed.winner === 'dark' ? 'W' : 'L');
                else if (isLight) outcomes.push(parsed.winner === 'light' ? 'W' : 'L');
            });

            const totalWins = outcomes.filter(o => o === 'W').length;
            const totalLosses = outcomes.filter(o => o === 'L').length;
            return { all: outcomes, recent: outcomes.slice(-5), totalWins, totalLosses };
        }

        function calculatePlayerForm(playerName) {
            return calculatePlayerCareerOutcomes(playerName).recent;
        }

        // ================= SEZON 2026: KLASYCZNE ODZNAKI (BOISKO, MTV, MTV KOBIET, ROZGRYWACZ, FAIR PLAY) =================
        const ALL_BADGES_DEFINITIONS = [
            { id: "orchestra", category: "court", icon: "🎻", name: "Człowiek Orkiestra", tier: "legendary", tierLabel: "Legenda", desc: "Min. 1x nagroda w co najmniej 4 z 6 kategorii wyróżnień" },
            { id: "mvp_dominator", category: "court", icon: "🌟", name: "Dominator MTV", tier: "legendary", tierLabel: "Legenda", desc: "Min. 4 tytuły MTV meczu w sezonie" },
            { id: "mvp_star", category: "court", icon: "👑", name: "MTV Star", tier: "epic", tierLabel: "Elitarna", desc: "Min. 2 tytuły MTV meczu w sezonie" },
            { id: "women_mvp_queen", category: "court", icon: "🌸", name: "Królowa Parkietu", tier: "epic", tierLabel: "Elitarna", desc: "Min. 2 tytuły MTV Kobiet w sezonie" },
            { id: "voice_of_people", category: "court", icon: "🎯", name: "Głos Ludu", tier: "epic", tierLabel: "Elitarna", desc: "MTV z min. 55% głosów w meczu (min. 4 głosy)" },
            { id: "setter_maestro", category: "court", icon: "🧠", name: "Mózg Drużyny", tier: "rare", tierLabel: "Mistrzowska", desc: "Min. 3x nagroda Rozgrywacza w sezonie" },
            { id: "fair_play_star", category: "court", icon: "🤝", name: "Czysta Gra", tier: "rare", tierLabel: "Mistrzowska", desc: "Min. 2x wyróżnienie Fair Play (głosy + Organizator)" },
            { id: "win_streak", category: "court", icon: "🔥", name: "W Zwycięskim Cugu", tier: "rare", tierLabel: "Mistrzowska", desc: "Seria min. 3 wygranych z rzędu" },
            { id: "tiebreak_king", category: "court", icon: "⚔️", name: "Król 5. Seta", tier: "rare", tierLabel: "Mistrzowska", desc: "Min. 3 wygrane tie-breaki (3:2)" },
            { id: "chameleon", category: "court", icon: "🔀", name: "Kameleon Parkietu", tier: "challenge", tierLabel: "Wyzwanie", desc: "Min. 3 wygrane u Ciemnych i 3 u Jasnych" },
            { id: "iron_streak", category: "court", icon: "🦾", name: "Żelazna Seria", tier: "challenge", tierLabel: "Wyzwanie", desc: "Min. 8 meczów z rzędu bez pauzy" },
            { id: "veteran_20", category: "court", icon: "💎", name: "Klub 20+", tier: "challenge", tierLabel: "Prestiż", desc: "Min. 20 rozegranych spotkań w sezonie" },
            { id: "remontada", category: "court", icon: "🔄", name: "Wielka Remontada", tier: "challenge", tierLabel: "Prestiż", desc: "Wygrana 3:2 po przegrywaniu 0:2 w setach" }
        ];

        // ================= SEZON 2027+: 23 ODZNAKI BOISKOWE (ZWIĘKSZONE PROGI POD GRĘ 2x W TYGODNIU) =================
        const BADGES_2027_DEFINITIONS = [
            { id: "orchestra", category: "court", icon: "🎻", name: "Człowiek Orkiestra", tier: "legendary", tierLabel: "Legenda", desc: "Min. 3x w co najmniej 4 z 6 kategorii wyróżnień" },
            { id: "mvp_dominator", category: "court", icon: "🌟", name: "Dominator MTV", tier: "legendary", tierLabel: "Legenda", desc: "Min. 12 tytułów MTV meczu w sezonie" },
            { id: "women_mvp_empress", category: "court", icon: "💐", name: "Cesarzowa Siatki", tier: "legendary", tierLabel: "Legenda", desc: "Min. 6 tytułów MTV Kobiet w sezonie" },
            { id: "double_crown", category: "court", icon: "🏆", name: "Podwójna Korona", tier: "legendary", tierLabel: "Legenda", desc: "Min. 6x w sezonie: MTV + wyróżnienie specjalne w 1 meczu" },
            { id: "mvp_b2b", category: "court", icon: "🔁", name: "Back-to-Back MTV", tier: "legendary", tierLabel: "Legenda", desc: "Min. 2x MTV z rzędu w swoich kolejnych występach" },
            { id: "mvp_star", category: "court", icon: "👑", name: "MTV Star", tier: "epic", tierLabel: "Elitarna", desc: "Min. 6 tytułów MTV meczu w sezonie" },
            { id: "women_mvp_queen", category: "court", icon: "🌸", name: "Królowa Parkietu", tier: "epic", tierLabel: "Elitarna", desc: "Min. 3 tytuły MTV Kobiet w sezonie" },
            { id: "voice_of_people", category: "court", icon: "🎯", name: "Głos Ludu", tier: "epic", tierLabel: "Elitarna", desc: "MTV z min. 65% głosów w jednym meczu (min. 6 głosów)" },
            { id: "award_specialist", category: "court", icon: "🧱", name: "Specjalista Parkietu", tier: "epic", tierLabel: "Elitarna", desc: "Min. 10x ta sama nagroda specjalna w sezonie (z 6 kategorii)" },
            { id: "setter_maestro", category: "court", icon: "🧠", name: "Mózg Drużyny", tier: "epic", tierLabel: "Elitarna", desc: "Min. 6x nagroda Rozgrywacza w sezonie" },
            { id: "fair_play_legend", category: "court", icon: "🕊️", name: "Wzór Fair Play", tier: "epic", tierLabel: "Elitarna", desc: "Min. 6x wyróżnienie Fair Play w sezonie" },
            { id: "win_streak", category: "court", icon: "🔥", name: "W Zwycięskim Cugu", tier: "rare", tierLabel: "Mistrzowska", desc: "Seria min. 8 wygranych z rzędu" },
            { id: "tiebreak_king", category: "court", icon: "⚔️", name: "Król 5. Seta", tier: "rare", tierLabel: "Mistrzowska", desc: "Min. 10 wygranych tie-breaków (3:2)" },
            { id: "giant_killer", category: "court", icon: "🏹", name: "Pogromca Faworytów", tier: "rare", tierLabel: "Mistrzowska", desc: "Min. 4 wygrane jako underdog (kurs ≥ 2.15)" },
            { id: "sweep_master", category: "court", icon: "🚜", name: "Walec 3:0", tier: "rare", tierLabel: "Mistrzowska", desc: "Min. 6 wygranych do zera (3:0) w sezonie" },
            { id: "fair_play_star", category: "court", icon: "🤝", name: "Czysta Gra", tier: "rare", tierLabel: "Mistrzowska", desc: "Min. 3x wyróżnienie Fair Play w sezonie" },
            { id: "chameleon", category: "court", icon: "🔀", name: "Kameleon Parkietu", tier: "challenge", tierLabel: "Wyzwanie", desc: "Min. 12 wygranych u Ciemnych i 12 u Jasnych" },
            { id: "iron_streak", category: "court", icon: "🦾", name: "Żelazna Seria", tier: "challenge", tierLabel: "Wyzwanie", desc: "Seria min. 24 meczów z rzędu bez pauzy" },
            { id: "perfect_months", category: "court", icon: "📅", name: "Żelazne Miesiące", tier: "challenge", tierLabel: "Wyzwanie", desc: "4 pełne miesiące ze 100% obecnością (min. 6 gierek/msc)" },
            { id: "veteran_60", category: "court", icon: "💎", name: "Klub 60+", tier: "challenge", tierLabel: "Prestiż", desc: "Min. 60 rozegranych meczów w sezonie" },
            { id: "deuce_nerves", category: "court", icon: "🧊", name: "Nerwy ze Stali", tier: "challenge", tierLabel: "Prestiż", desc: "Min. 20 wygranych setów na przewagi (26:24+ / 16:14+)" },
            { id: "golden_duo", category: "court", icon: "🤝", name: "Zgrany Duet", tier: "challenge", tierLabel: "Prestiż", desc: "Min. 14 wspólnych wygranych z tym samym partnerem" },
            { id: "remontada", category: "court", icon: "🔄", name: "Wielka Remontada", tier: "challenge", tierLabel: "Prestiż", desc: "Wygrana 3:2 po przegrywaniu 0:2 w setach" }
        ];

        // ================= KAMIENIE MILOWE KARIERY (ALL-TIME — 6 STAŁYCH ODZNAK) =================
        const CAREER_MILESTONE_BADGES_DEFINITIONS = [
            { id: "career_50", category: "court", icon: "🏛️", name: "Klub 50+", tier: "challenge", tierLabel: "Kariera", desc: "Min. 50 rozegranych meczów w karierze" },
            { id: "career_100", category: "court", icon: "🏟️", name: "Klub 100+", tier: "epic", tierLabel: "Kariera", desc: "Min. 100 rozegranych meczów w karierze" },
            { id: "career_150", category: "court", icon: "⭐", name: "Klub 150+", tier: "legendary", tierLabel: "Legenda", desc: "Min. 150 rozegranych meczów w karierze" },
            { id: "career_mvp_15", category: "court", icon: "👑", name: "Legenda Hali", tier: "legendary", tierLabel: "Legenda", desc: "Min. 15 tytułów MTV meczu w karierze" },
            { id: "career_awards_30", category: "court", icon: "🏅", name: "Kolekcjoner Nagród", tier: "epic", tierLabel: "Kariera", desc: "Min. 30 wyróżnień specjalnych (6 kategorii) w karierze" },
            { id: "career_seasons_2", category: "court", icon: "🗓️", name: "Weteran Sezonów", tier: "challenge", tierLabel: "Kariera", desc: "Rozegrane mecze w min. 2 sezonach ligowych" }
        ];

        const BADGE_TIER_STYLE_MAP = {
            'Legenda': { borderClass: 'badge-tier-legenda border-amber-500/55 hover:border-amber-300', badgePillClass: 'bg-amber-950 text-amber-300 border-amber-600/80' },
            'Elitarna': { borderClass: 'badge-tier-elitarna border-purple-500/50 hover:border-purple-300', badgePillClass: 'bg-purple-950 text-purple-300 border-purple-700/80' },
            'Mistrzowska': { borderClass: 'badge-tier-mistrzowska border-orange-500/50 hover:border-orange-300', badgePillClass: 'bg-orange-950 text-orange-300 border-orange-700/80' },
            'Wyzwanie': { borderClass: 'badge-tier-wyzwanie border-teal-500/45 hover:border-teal-300', badgePillClass: 'bg-teal-950 text-teal-300 border-teal-700/80' },
            'Prestiż': { borderClass: 'badge-tier-prestiz border-cyan-500/45 hover:border-cyan-300', badgePillClass: 'bg-cyan-950 text-cyan-300 border-cyan-700/80' },
            'Kariera': { borderClass: 'badge-tier-kariera border-fuchsia-500/50 hover:border-fuchsia-300', badgePillClass: 'bg-fuchsia-950 text-fuchsia-300 border-fuchsia-700/80' }
        };

        function getStandardBadgeTierStyle(def) {
            const label = String(def?.tierLabel || '').trim();
            return BADGE_TIER_STYLE_MAP[label] || {
                borderClass: 'border-slate-700',
                badgePillClass: 'bg-slate-900 text-slate-300 border-slate-700'
            };
        }

        function isSeason2027BadgeRuleYear(yearKey) {
            if (!yearKey || yearKey === 'all') return false;
            const n = parseInt(String(yearKey), 10);
            return !isNaN(n) && n >= 2027;
        }

        function getBadgeDefinitionsForYear(yearKey) {
            if (isSeason2027BadgeRuleYear(yearKey)) return BADGES_2027_DEFINITIONS;
            if (yearKey === '2026') return ALL_BADGES_DEFINITIONS;
            const merged = [...BADGES_2027_DEFINITIONS];
            const seen = new Set(merged.map(d => d.id));
            ALL_BADGES_DEFINITIONS.forEach(d => {
                if (!seen.has(d.id)) {
                    merged.push(d);
                    seen.add(d.id);
                }
            });
            return merged;
        }

        function getMatchSpecialAwardWinnersSet(match) {
            const winnersSet = new Set();
            if (!match || !isMvpVotingFinished(match)) return winnersSet;
            const aw = (typeof getMatchSpecialAwardWinners === 'function') ? getMatchSpecialAwardWinners(match) : null;
            if (!aw) return winnersSet;
            SPECIAL_AWARD_KEYS.forEach(cat => {
                (aw[cat]?.winners || []).forEach(p => winnersSet.add(p));
            });
            return winnersSet;
        }

        function inferYearKeyFromState(stateObj) {
            if (!stateObj || stateObj === AppState) return 'all';
            const yrs = getAvailableRankingYears(stateObj, false);
            return yrs.length === 1 ? yrs[0] : 'all';
        }

        function calculatePlayerBadgesForSingleSeason(playerName, yearKey, sharedCtx = null) {
            const badges = [];
            if (!playerName) return { badges, totalGames: 0, mvpWins: 0, womenMvpWins: 0, attendedMatches: 0, attendancePercent: 0 };

            const stateObj = sharedCtx?.state || AppState;
            const use2027Rules = isSeason2027BadgeRuleYear(yearKey);
            const baseGames = (stateObj.base_games && stateObj.base_games[playerName]) || 0;
            let attendedMatches = 0;
            let totalAvailableSeasonMatches = 0;
            let mvpWins = 0;
            let womenMvpWins = 0;
            let hasUnanimousMvp = false;
            let doubleCrownCount = 0;
            let perfectMonthsCount = 0;

            const todayStr = getLocalDateKey();
            const allSeasonMatches = [];
            const minMonthMatchesForPerfect = use2027Rules ? 6 : 4;

            Object.keys(stateObj.months || {}).forEach(mName => {
                const matches = stateObj.months[mName]?.matches || [];
                let heldInMonth = 0;
                let attendedInMonth = 0;
                matches.forEach(m => {
                    if (!m || m.isCancelled) return;
                    allSeasonMatches.push(m);
                    if (isMatchHeld(m, todayStr)) {
                        totalAvailableSeasonMatches++;
                        heldInMonth++;
                        if (getMatchPlayingSquad(m).includes(playerName)) {
                            attendedMatches++;
                            attendedInMonth++;
                        }
                    }

                    const mWinners = getMatchMvpWinners(m);
                    if (mWinners.includes(playerName)) {
                        mvpWins++;
                        const votesMap = m.votes || {};
                        const totalVotes = Object.keys(votesMap).length;
                        const playerVotes = Object.values(votesMap).filter(v => v === playerName).length;
                        const minVotesReq = use2027Rules ? 6 : 4;
                        const minPctReq = use2027Rules ? 0.65 : 0.55;
                        if (totalVotes >= minVotesReq && (playerVotes / totalVotes) >= minPctReq) {
                            hasUnanimousMvp = true;
                        }
                        if (use2027Rules) {
                            const specWinners = getMatchSpecialAwardWinnersSet(m);
                            if (specWinners.has(playerName)) doubleCrownCount++;
                        }
                    }

                    if (getMatchWomenMvpWinners(m).includes(playerName)) {
                        womenMvpWins++;
                    }
                });
                if (heldInMonth >= minMonthMatchesForPerfect && attendedInMonth === heldInMonth) {
                    perfectMonthsCount++;
                }
            });

            // Back-to-Back MTV
            let maxMvpStreak = 0;
            if (use2027Rules) {
                allSeasonMatches.sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
                let curMvpStreak = 0;
                allSeasonMatches.forEach(m => {
                    if (!isMvpVotingFinished(m)) return;
                    if (!getMatchPlayingSquad(m).includes(playerName)) return;
                    const mWinners = getMatchMvpWinners(m);
                    if (mWinners.includes(playerName)) {
                        curMvpStreak++;
                        if (curMvpStreak > maxMvpStreak) maxMvpStreak = curMvpStreak;
                    } else if (mWinners.length > 0) {
                        curMvpStreak = 0;
                    }
                });
            }

            const totalGames = baseGames + attendedMatches;
            const attendancePercent = totalAvailableSeasonMatches > 0 ? Math.round((attendedMatches / totalAvailableSeasonMatches) * 100) : 0;

            // Nagrody specjalne (wszystkie 6 kategorii + manualne Fair Play Admina)
            const seasonAwards = sharedCtx?.seasonAwards
                || ((typeof calculateSeasonSpecialAwards === 'function') ? calculateSeasonSpecialAwards(stateObj) : null);
            const pAwards = seasonAwards?.playerStats?.[playerName];
            const orchMin = use2027Rules ? 3 : 1;
            const specMeta = [
                { key: 'block', label: 'Czapa (Blok)' },
                { key: 'spike', label: 'Gwóźdź (Atak)' },
                { key: 'defense', label: 'Obrona (Ryba)' },
                { key: 'serve', label: 'Serwis' },
                { key: 'setter', label: 'Rozgrywacz' },
                { key: 'fairplay', label: 'Fair Play' }
            ];
            let catsMeetingOrch = 0;
            let bestSpecCatLabel = '';
            let bestSpecCatWins = 0;
            if (pAwards) {
                specMeta.forEach(sm => {
                    const w = pAwards[sm.key]?.wins || 0;
                    if (w >= orchMin) catsMeetingOrch++;
                    if (w > bestSpecCatWins) {
                        bestSpecCatWins = w;
                        bestSpecCatLabel = sm.label;
                    }
                });
            }
            const isOrchestra = (catsMeetingOrch >= 4);
            const setterWins = pAwards?.setter?.wins || 0;
            const matchFairPlayWins = pAwards?.fairplay?.wins || 0;
            // Ręczne Fair Play Organizatora wliczane w 2026 oraz All-Time (w 2027+ bazujemy na głosach meczowych + jeśli to bieżący rok)
            const manualFairPlay = (yearKey === '2026' || yearKey === 'all') ? (Number(AppState.fair_play?.[playerName]) || 0) : 0;
            const totalFairPlayCount = matchFairPlayWins + manualFairPlay;

            // Wyniki meczów
            let darkWins = 0, lightWins = 0, tieBreakWins = 0, remontadaWins = 0;
            let sweep30Wins = 0, underdogWins = 0, deuceSetsWon = 0;
            const duoWinCounts = {};

            allSeasonMatches.forEach(m => {
                if (!m || m.isCancelled || !m.score || !m.teams) return;
                const { dark, light } = getCanonicalMatchSquadTeams(m);
                const isDark = dark.includes(playerName);
                const isLight = light.includes(playerName);
                if (!isDark && !isLight) return;

                const parsed = parseMatchOutcome(m.score);
                if (!parsed || !parsed.winner) return;

                const setsDark = parsed.sDark;
                const setsLight = parsed.sLight;
                const darkWon = parsed.winner === 'dark';
                const lightWon = parsed.winner === 'light';
                const playerWon = (isDark && darkWon) || (isLight && lightWon);
                const isTieBreak = (setsDark === 3 && setsLight === 2) || (setsDark === 2 && setsLight === 3);
                const isSweep30 = (setsDark === 3 && setsLight === 0) || (setsDark === 0 && setsLight === 3);

                if (isDark && darkWon) {
                    darkWins++;
                    if (isTieBreak) tieBreakWins++;
                    if (isSweep30) sweep30Wins++;
                } else if (isLight && lightWon) {
                    lightWins++;
                    if (isTieBreak) tieBreakWins++;
                    if (isSweep30) sweep30Wins++;
                }

                if (use2027Rules && playerWon) {
                    const savedOdds = m.odds || null;
                    const myOdds = savedOdds ? Number(isDark ? savedOdds.darkOdds : savedOdds.lightOdds) : 0;
                    if (myOdds >= 2.15) underdogWins++;
                    const teammates = isDark ? dark : light;
                    teammates.forEach(tm => {
                        if (tm && tm !== playerName) duoWinCounts[tm] = (duoWinCounts[tm] || 0) + 1;
                    });
                }

                const scoreStr = typeof m.score === 'string' ? m.score : '';
                const parenMatch = scoreStr.match(/\((.*?)\)/);
                if (parenMatch && parenMatch[1].trim()) {
                    const validSets = [];
                    for (const sStr of parenMatch[1].split(',')) {
                        const parts = sStr.trim().split(':');
                        if (parts.length !== 2) continue;
                        const pDark = parseInt(parts[0], 10);
                        const pLight = parseInt(parts[1], 10);
                        if (isNaN(pDark) || isNaN(pLight) || pDark === pLight) continue;
                        validSets.push({ pDark, pLight, darkWon: pDark > pLight, lightWon: pLight > pDark });
                    }
                    if (use2027Rules) {
                        validSets.forEach((st, idx) => {
                            const hi = Math.max(st.pDark, st.pLight);
                            const lo = Math.min(st.pDark, st.pLight);
                            const isFifth = (idx === 4) || (isTieBreak && idx === validSets.length - 1 && hi <= 22);
                            const isDeuce = isFifth ? (hi >= 16 && lo >= 14) : (hi >= 26 && lo >= 24);
                            if (isDeuce && ((isDark && st.darkWon) || (isLight && st.lightWon))) deuceSetsWon++;
                        });
                    }
                    if (isTieBreak && playerWon && validSets.length >= 5) {
                        if (isDark && darkWon && validSets[0].lightWon && validSets[1].lightWon) remontadaWins++;
                        else if (isLight && lightWon && validSets[0].darkWon && validSets[1].darkWon) remontadaWins++;
                    }
                }
            });

            let bestDuoPartner = '', bestDuoWins = 0;
            Object.entries(duoWinCounts).forEach(([tm, cnt]) => {
                if (cnt > bestDuoWins) { bestDuoWins = cnt; bestDuoPartner = tm; }
            });

            const careerOutcomes = calculatePlayerCareerOutcomes(playerName, null, stateObj);
            let maxWinStreak = 0, curStreak = 0;
            (careerOutcomes.all || []).forEach(res => {
                if (res === 'W') { curStreak++; if (curStreak > maxWinStreak) maxWinStreak = curStreak; }
                else curStreak = 0;
            });

            const pStreaks = sharedCtx?.allStreaks?.[playerName]
                || ((typeof calculatePlayerStreaks === 'function') ? calculatePlayerStreaks(playerName, stateObj) : { current: 0, max: 0 });
            const bestIronStreak = Math.max(pStreaks.max || 0, pStreaks.current || 0);

            if (!use2027Rules) {
                // === SEZON 2026 ===
                if (isOrchestra) badges.push({ id: "orchestra", category: "court", icon: "🎻", name: "Człowiek Orkiestra", tier: "legendary", tierLabel: "Legenda", desc: `Nagrody w ${catsMeetingOrch}/6 kategoriach`, title: `Człowiek Orkiestra: ${catsMeetingOrch}/6 kategorii` });
                if (mvpWins >= 4) badges.push({ id: "mvp_dominator", category: "court", icon: "🌟", name: "Dominator MTV", tier: "legendary", tierLabel: "Legenda", desc: `${mvpWins}x MTV w sezonie`, title: `Dominator MTV: ${mvpWins}x MTV` });
                if (mvpWins >= 2) badges.push({ id: "mvp_star", category: "court", icon: "👑", name: "MTV Star", tier: "epic", tierLabel: "Elitarna", desc: `${mvpWins}x MTV w sezonie`, title: `MTV Star: ${mvpWins}x MTV` });
                if (womenMvpWins >= 2) badges.push({ id: "women_mvp_queen", category: "court", icon: "🌸", name: "Królowa Parkietu", tier: "epic", tierLabel: "Elitarna", desc: `${womenMvpWins}x MTV Kobiet`, title: `Królowa Parkietu: ${womenMvpWins}x MTV Kobiet` });
                if (hasUnanimousMvp) badges.push({ id: "voice_of_people", category: "court", icon: "🎯", name: "Głos Ludu", tier: "epic", tierLabel: "Elitarna", desc: "≥55% głosów na MTV w meczu", title: "Głos Ludu: ≥55% głosów na MTV" });
                if (setterWins >= 3) badges.push({ id: "setter_maestro", category: "court", icon: "🧠", name: "Mózg Drużyny", tier: "rare", tierLabel: "Mistrzowska", desc: `${setterWins}x Rozgrywacz`, title: `Mózg Drużyny: ${setterWins}x Rozgrywacz` });
                if (totalFairPlayCount >= 2) badges.push({ id: "fair_play_star", category: "court", icon: "🤝", name: "Czysta Gra", tier: "rare", tierLabel: "Mistrzowska", desc: `${totalFairPlayCount}x Fair Play`, title: `Czysta Gra: ${totalFairPlayCount}x Fair Play` });
                if (maxWinStreak >= 3) badges.push({ id: "win_streak", category: "court", icon: "🔥", name: "W Zwycięskim Cugu", tier: "rare", tierLabel: "Mistrzowska", desc: `${maxWinStreak} wygranych z rzędu`, title: `W Zwycięskim Cugu: ${maxWinStreak}W z rzędu` });
                if (tieBreakWins >= 3) badges.push({ id: "tiebreak_king", category: "court", icon: "⚔️", name: "Król 5. Seta", tier: "rare", tierLabel: "Mistrzowska", desc: `${tieBreakWins} wygranych tie-breaków`, title: `Król 5. Seta: ${tieBreakWins} TB` });
                if (darkWins >= 3 && lightWins >= 3) badges.push({ id: "chameleon", category: "court", icon: "🔀", name: "Kameleon Parkietu", tier: "challenge", tierLabel: "Wyzwanie", desc: `${darkWins}W Ciemni / ${lightWins}W Jaśni`, title: `Kameleon: ${darkWins}W / ${lightWins}W` });
                if (bestIronStreak >= 8) badges.push({ id: "iron_streak", category: "court", icon: "🦾", name: "Żelazna Seria", tier: "challenge", tierLabel: "Wyzwanie", desc: `${bestIronStreak} meczów z rzędu`, title: `Żelazna Seria: ${bestIronStreak} z rzędu` });
                if (totalGames >= 20) badges.push({ id: "veteran_20", category: "court", icon: "💎", name: "Klub 20+", tier: "challenge", tierLabel: "Prestiż", desc: `${totalGames} rozegranych gier`, title: `Klub 20+: ${totalGames} gier` });
                if (remontadaWins >= 1) badges.push({ id: "remontada", category: "court", icon: "🔄", name: "Wielka Remontada", tier: "challenge", tierLabel: "Prestiż", desc: remontadaWins === 1 ? "Wygrana z 0:2 na 3:2" : `Z 0:2 na 3:2 (${remontadaWins}x)`, title: `Wielka Remontada (${remontadaWins}x)` });
                return { badges, totalGames, mvpWins, womenMvpWins, attendedMatches, attendancePercent };
            }

            // === SEZON 2027+ (ZWIĘKSZONE PROGI POD GRĘ 2x/TYG.) ===
            if (isOrchestra) badges.push({ id: "orchestra", category: "court", icon: "🎻", name: "Człowiek Orkiestra", tier: "legendary", tierLabel: "Legenda", desc: `Min. 3x w ${catsMeetingOrch}/6 kategoriach`, title: `Człowiek Orkiestra: min. 3x w ${catsMeetingOrch}/6 kat.` });
            if (mvpWins >= 12) badges.push({ id: "mvp_dominator", category: "court", icon: "🌟", name: "Dominator MTV", tier: "legendary", tierLabel: "Legenda", desc: `${mvpWins}x MTV w sezonie`, title: `Dominator MTV: ${mvpWins}x MTV` });
            if (womenMvpWins >= 6) badges.push({ id: "women_mvp_empress", category: "court", icon: "💐", name: "Cesarzowa Siatki", tier: "legendary", tierLabel: "Legenda", desc: `${womenMvpWins}x MTV Kobiet`, title: `Cesarzowa Siatki: ${womenMvpWins}x MTV Kobiet` });
            if (doubleCrownCount >= 6) badges.push({ id: "double_crown", category: "court", icon: "🏆", name: "Podwójna Korona", tier: "legendary", tierLabel: "Legenda", desc: `${doubleCrownCount}x MTV + wyróżnienie`, title: `Podwójna Korona: ${doubleCrownCount}x dublet` });
            if (maxMvpStreak >= 2) badges.push({ id: "mvp_b2b", category: "court", icon: "🔁", name: "Back-to-Back MTV", tier: "legendary", tierLabel: "Legenda", desc: `${maxMvpStreak}x MTV z rzędu`, title: `Back-to-Back MTV: ${maxMvpStreak}x z rzędu` });
            if (mvpWins >= 6) badges.push({ id: "mvp_star", category: "court", icon: "👑", name: "MTV Star", tier: "epic", tierLabel: "Elitarna", desc: `${mvpWins}x MTV w sezonie`, title: `MTV Star: ${mvpWins}x MTV` });
            if (womenMvpWins >= 3) badges.push({ id: "women_mvp_queen", category: "court", icon: "🌸", name: "Królowa Parkietu", tier: "epic", tierLabel: "Elitarna", desc: `${womenMvpWins}x MTV Kobiet`, title: `Królowa Parkietu: ${womenMvpWins}x MTV Kobiet` });
            if (hasUnanimousMvp) badges.push({ id: "voice_of_people", category: "court", icon: "🎯", name: "Głos Ludu", tier: "epic", tierLabel: "Elitarna", desc: "≥65% głosów na MTV (min. 6 gł.)", title: "Głos Ludu: ≥65% głosów na MTV" });
            if (bestSpecCatWins >= 10) badges.push({ id: "award_specialist", category: "court", icon: "🧱", name: "Specjalista Parkietu", tier: "epic", tierLabel: "Elitarna", desc: `${bestSpecCatLabel}: ${bestSpecCatWins}x`, title: `Specjalista Parkietu: ${bestSpecCatWins}x ${bestSpecCatLabel}` });
            if (setterWins >= 6) badges.push({ id: "setter_maestro", category: "court", icon: "🧠", name: "Mózg Drużyny", tier: "epic", tierLabel: "Elitarna", desc: `${setterWins}x Rozgrywacz`, title: `Mózg Drużyny: ${setterWins}x Rozgrywacz` });
            if (totalFairPlayCount >= 6) badges.push({ id: "fair_play_legend", category: "court", icon: "🕊️", name: "Wzór Fair Play", tier: "epic", tierLabel: "Elitarna", desc: `${totalFairPlayCount}x Fair Play`, title: `Wzór Fair Play: ${totalFairPlayCount}x` });
            if (maxWinStreak >= 8) badges.push({ id: "win_streak", category: "court", icon: "🔥", name: "W Zwycięskim Cugu", tier: "rare", tierLabel: "Mistrzowska", desc: `${maxWinStreak} wygranych z rzędu`, title: `W Zwycięskim Cugu: ${maxWinStreak}W z rzędu` });
            if (tieBreakWins >= 10) badges.push({ id: "tiebreak_king", category: "court", icon: "⚔️", name: "Król 5. Seta", tier: "rare", tierLabel: "Mistrzowska", desc: `${tieBreakWins} wygranych TB`, title: `Król 5. Seta: ${tieBreakWins} TB` });
            if (underdogWins >= 4) badges.push({ id: "giant_killer", category: "court", icon: "🏹", name: "Pogromca Faworytów", tier: "rare", tierLabel: "Mistrzowska", desc: `${underdogWins}x jako underdog (≥2.15)`, title: `Pogromca Faworytów: ${underdogWins}x` });
            if (sweep30Wins >= 6) badges.push({ id: "sweep_master", category: "court", icon: "🚜", name: "Walec 3:0", tier: "rare", tierLabel: "Mistrzowska", desc: `${sweep30Wins} wygranych 3:0`, title: `Walec 3:0: ${sweep30Wins}x` });
            if (totalFairPlayCount >= 3) badges.push({ id: "fair_play_star", category: "court", icon: "🤝", name: "Czysta Gra", tier: "rare", tierLabel: "Mistrzowska", desc: `${totalFairPlayCount}x Fair Play`, title: `Czysta Gra: ${totalFairPlayCount}x` });
            if (darkWins >= 12 && lightWins >= 12) badges.push({ id: "chameleon", category: "court", icon: "🔀", name: "Kameleon Parkietu", tier: "challenge", tierLabel: "Wyzwanie", desc: `${darkWins}W Ciemni / ${lightWins}W Jaśni`, title: `Kameleon: ${darkWins}W / ${lightWins}W` });
            if (bestIronStreak >= 24) badges.push({ id: "iron_streak", category: "court", icon: "🦾", name: "Żelazna Seria", tier: "challenge", tierLabel: "Wyzwanie", desc: `${bestIronStreak} meczów z rzędu`, title: `Żelazna Seria: ${bestIronStreak} z rzędu` });
            if (perfectMonthsCount >= 4) badges.push({ id: "perfect_months", category: "court", icon: "📅", name: "Żelazne Miesiące", tier: "challenge", tierLabel: "Wyzwanie", desc: `${perfectMonthsCount} pełnych miesięcy`, title: `Żelazne Miesiące: ${perfectMonthsCount}` });
            if (totalGames >= 60) badges.push({ id: "veteran_60", category: "court", icon: "💎", name: "Klub 60+", tier: "challenge", tierLabel: "Prestiż", desc: `${totalGames} meczów w sezonie`, title: `Klub 60+: ${totalGames} gier` });
            if (deuceSetsWon >= 20) badges.push({ id: "deuce_nerves", category: "court", icon: "🧊", name: "Nerwy ze Stali", tier: "challenge", tierLabel: "Prestiż", desc: `${deuceSetsWon} setów na przewagi`, title: `Nerwy ze Stali: ${deuceSetsWon} setów` });
            if (bestDuoWins >= 14) badges.push({ id: "golden_duo", category: "court", icon: "🤝", name: "Zgrany Duet", tier: "challenge", tierLabel: "Prestiż", desc: `${bestDuoWins}W z: ${bestDuoPartner}`, title: `Zgrany Duet: ${bestDuoWins}W z ${bestDuoPartner}` });
            if (remontadaWins >= 1) badges.push({ id: "remontada", category: "court", icon: "🔄", name: "Wielka Remontada", tier: "challenge", tierLabel: "Prestiż", desc: remontadaWins === 1 ? "Wygrana z 0:2 na 3:2" : `Z 0:2 na 3:2 (${remontadaWins}x)`, title: `Wielka Remontada (${remontadaWins}x)` });

            return { badges, totalGames, mvpWins, womenMvpWins, attendedMatches, attendancePercent };
        }

        function calculatePlayerBadges(playerName, sharedCtx = null) {
            if (!playerName) {
                return { badges: [], careerMilestones: [], careerMilestonesProgress: [], seasonalBadges: [], totalGames: 0, mvpWins: 0, womenMvpWins: 0, attendedMatches: 0, attendancePercent: 0 };
            }
            const stateObj = sharedCtx?.state || AppState;
            const yearKey = (sharedCtx && sharedCtx.yearKey) ? String(sharedCtx.yearKey) : inferYearKeyFromState(stateObj);

            if (yearKey !== 'all') {
                const res = calculatePlayerBadgesForSingleSeason(playerName, yearKey, sharedCtx);
                return { ...res, careerMilestones: [], careerMilestonesProgress: [], seasonalBadges: res.badges };
            }

            const todayStr = getLocalDateKey();
            const baseGames = (stateObj.base_games && stateObj.base_games[playerName]) || 0;
            let attendedMatches = 0, totalAvailableMatches = 0, mvpWins = 0, womenMvpWins = 0;
            const activeSeasonsSet = new Set();
            if (baseGames > 0) activeSeasonsSet.add('2026');

            Object.keys(stateObj.months || {}).forEach(mName => {
                (stateObj.months[mName]?.matches || []).forEach(m => {
                    if (!m || m.isCancelled) return;
                    if (isMatchHeld(m, todayStr)) {
                        totalAvailableMatches++;
                        if (getMatchPlayingSquad(m).includes(playerName)) {
                            attendedMatches++;
                            if (typeof m.date === 'string' && /^\d{4}-/.test(m.date)) activeSeasonsSet.add(m.date.slice(0, 4));
                        }
                    }
                    if (getMatchMvpWinners(m).includes(playerName)) mvpWins++;
                    if (getMatchWomenMvpWinners(m).includes(playerName)) womenMvpWins++;
                });
            });

            const totalGames = baseGames + attendedMatches;
            const attendancePercent = totalAvailableMatches > 0 ? Math.round((attendedMatches / totalAvailableMatches) * 100) : 0;
            const seasonsPlayedCount = activeSeasonsSet.size;
            const seasonAwards = sharedCtx?.seasonAwards
                || ((typeof calculateSeasonSpecialAwards === 'function') ? calculateSeasonSpecialAwards(stateObj) : null);
            const totalSpecAwards = (seasonAwards?.playerStats?.[playerName]?.totalWins || 0) + (Number(AppState.fair_play?.[playerName]) || 0);

            const careerMilestonesProgress = [
                { id: "career_50", category: "court", isCareerMilestone: true, icon: "🏛️", name: "Klub 50+", tier: "challenge", tierLabel: "Kariera", unlocked: totalGames >= 50, progressLabel: `${totalGames}/50 gier`, desc: `Min. 50 meczów w karierze (${totalGames}/50)`, title: `Klub 50+: ${totalGames}/50` },
                { id: "career_100", category: "court", isCareerMilestone: true, icon: "🏟️", name: "Klub 100+", tier: "epic", tierLabel: "Kariera", unlocked: totalGames >= 100, progressLabel: `${totalGames}/100 gier`, desc: `Min. 100 meczów w karierze (${totalGames}/100)`, title: `Klub 100+: ${totalGames}/100` },
                { id: "career_150", category: "court", isCareerMilestone: true, icon: "⭐", name: "Klub 150+", tier: "legendary", tierLabel: "Legenda", unlocked: totalGames >= 150, progressLabel: `${totalGames}/150 gier`, desc: `Min. 150 meczów w karierze (${totalGames}/150)`, title: `Klub 150+: ${totalGames}/150` },
                { id: "career_mvp_15", category: "court", isCareerMilestone: true, icon: "👑", name: "Legenda Hali", tier: "legendary", tierLabel: "Legenda", unlocked: mvpWins >= 15, progressLabel: `${mvpWins}/15 MTV`, desc: `Min. 15x MTV w karierze (${mvpWins}/15)`, title: `Legenda Hali: ${mvpWins}/15 MTV` },
                { id: "career_awards_30", category: "court", isCareerMilestone: true, icon: "🏅", name: "Kolekcjoner Nagród", tier: "epic", tierLabel: "Kariera", unlocked: totalSpecAwards >= 30, progressLabel: `${totalSpecAwards}/30 nagr.`, desc: `Min. 30 wyróżnień (${totalSpecAwards}/30)`, title: `Kolekcjoner Nagród: ${totalSpecAwards}/30` },
                { id: "career_seasons_2", category: "court", isCareerMilestone: true, icon: "🗓️", name: "Weteran Sezonów", tier: "challenge", tierLabel: "Kariera", unlocked: seasonsPlayedCount >= 2, progressLabel: `${seasonsPlayedCount}/2 sez.`, desc: `Mecze w min. 2 sezonach (${seasonsPlayedCount}/2)`, title: `Weteran Sezonów: ${seasonsPlayedCount}/2` }
            ];
            const careerMilestones = careerMilestonesProgress.filter(m => m.unlocked);

            const yearsAsc = [...getAvailableRankingYears(stateObj, false)].sort((a, b) => a.localeCompare(b));
            const mergedSeasonalMap = new Map();
            yearsAsc.forEach(yr => {
                const yrState = sharedCtx?.yearStatesMap?.[yr] || buildFilteredStateForYear(yr, stateObj);
                const yrCtx = sharedCtx?.yearCtxMap?.[yr] || { state: yrState, yearKey: yr };
                const yrRes = calculatePlayerBadgesForSingleSeason(playerName, yr, yrCtx);
                yrRes.badges.forEach(b => {
                    if (!mergedSeasonalMap.has(b.id)) {
                        mergedSeasonalMap.set(b.id, { ...b, years: [yr], count: 1 });
                    } else {
                        const ex = mergedSeasonalMap.get(b.id);
                        ex.years.push(yr);
                        ex.count = ex.years.length;
                        ex.desc = b.desc;
                        ex.name = b.name;
                    }
                });
            });

            const seasonalBadges = Array.from(mergedSeasonalMap.values()).map(b => {
                const yrsTxt = b.years.join(', ');
                const multSuffix = b.count > 1 ? ` (×${b.count})` : '';
                return {
                    ...b,
                    seasonTag: b.count > 1 ? `${yrsTxt} · ×${b.count}` : yrsTxt,
                    title: `${b.name} [${yrsTxt}]${multSuffix}: ${b.desc}`
                };
            });

            return {
                badges: [...careerMilestones, ...seasonalBadges],
                careerMilestones,
                careerMilestonesProgress,
                seasonalBadges,
                totalGames,
                mvpWins,
                womenMvpWins,
                attendedMatches,
                attendancePercent
            };
        }

        function getBadgeSortPriority(b) {
            if (!b) return 99;
            if (b.isCareerMilestone) return 0;
            const tierRank = { legendary: 1, epic: 2, rare: 3, challenge: 4 };
            return tierRank[b.tier] || 5;
        }

        function getPlayerBadgesHtml(playerName, maxCount = null, sharedCtx = null) {
            const { badges } = calculatePlayerBadges(playerName, sharedCtx);
            if (!badges.length) return "";
            const sorted = [...badges].sort((a, b) => getBadgeSortPriority(a) - getBadgeSortPriority(b));
            if (maxCount && sorted.length > maxCount) {
                const showLimit = Math.max(1, maxCount - 2);
                const visible = sorted.slice(0, showLimit);
                const remaining = sorted.slice(showLimit);
                return visible.map(b => `<span onclick="event.stopPropagation(); showToast(${toInlineArgument(`${b.icon} ${b.title}`)});" title="${escapeHtml(b.title)}" class="text-xs cursor-pointer select-none inline-flex items-center justify-center hover:scale-125 active:scale-90 transition transform">${b.icon}</span>`).join(' ') +
                    ` <button type="button" onclick="event.stopPropagation(); openPlayerCardModal(${toInlineArgument(playerName)}, undefined, { focusBadges: true });" class="text-[9.5px] font-black text-amber-300 bg-amber-950/70 hover:bg-amber-900/70 px-1.5 py-0.5 rounded-md cursor-pointer border border-amber-700/60 select-none inline-flex items-center gap-0.5 leading-none whitespace-nowrap active:scale-95 transition"><span>🏅</span><span>+${remaining.length}</span></button>`;
            }
            return sorted.map(b => `<span onclick="event.stopPropagation(); showToast(${toInlineArgument(`${b.icon} ${b.title}`)});" title="${escapeHtml(b.title)}" class="text-xs cursor-pointer select-none inline-flex items-center justify-center hover:scale-125 active:scale-90 transition transform">${b.icon}</span>`).join(' ');
        }

        function togglePlayerBadgesExpand(gridId, btnEl, totalCount) {
            const grid = document.getElementById(gridId);
            if (!grid || !btnEl) return;
            const expanded = btnEl.dataset.expanded === '1';
            grid.querySelectorAll('.extra-badge-item').forEach(el => el.classList.toggle('hidden', expanded));
            btnEl.dataset.expanded = expanded ? '0' : '1';
            btnEl.innerText = expanded ? `Pokaż wszystkie (${totalCount}) ▼` : 'Zwiń ▲';
        }

        // ================= POLSKA ODMIANA LICZEBNIKÓW =================
        function pluralizeMatches(count) {
            const n = Math.abs(Number(count) || 0);
            if (n === 1) return `${count} mecz`;
            const m10 = n % 10, m100 = n % 100;
            return (m10 >= 2 && m10 <= 4 && !(m100 >= 12 && m100 <= 14)) ? `${count} mecze` : `${count} meczów`;
        }
        function pluralizeGames(count) {
            const n = Math.abs(Number(count) || 0);
            if (n === 1) return `${count} gra`;
            const m10 = n % 10, m100 = n % 100;
            return (m10 >= 2 && m10 <= 4 && !(m100 >= 12 && m100 <= 14)) ? `${count} gry` : `${count} gier`;
        }
        function pluralizeVotes(count) {
            const n = Math.abs(Number(count) || 0);
            if (n === 1) return `${count} głos`;
            const m10 = n % 10, m100 = n % 100;
            return (m10 >= 2 && m10 <= 4 && !(m100 >= 12 && m100 <= 14)) ? `${count} głosy` : `${count} głosów`;
        }
        function pluralizeSets(count) {
            const n = Math.abs(Number(count) || 0);
            if (n === 1) return `${count} set`;
            const m10 = n % 10, m100 = n % 100;
            return (m10 >= 2 && m10 <= 4 && !(m100 >= 12 && m100 <= 14)) ? `${count} sety` : `${count} setów`;
        }
        function pluralizePlayers(count) {
            const n = Math.abs(Number(count) || 0);
            if (n === 1) return `${count} gracz`;
            const m10 = n % 10, m100 = n % 100;
            return (m10 >= 2 && m10 <= 4 && !(m100 >= 12 && m100 <= 14)) ? `${count} gracze` : `${count} graczy`;
        }
        function pluralizeCrowns(count) {
            const n = Math.abs(Number(count) || 0);
            if (n === 1) return `${count} korona`;
            const m10 = n % 10, m100 = n % 100;
            return (m10 >= 2 && m10 <= 4 && !(m100 >= 12 && m100 <= 14)) ? `${count} korony` : `${count} koron`;
        }
        function pluralizeTieBreaks(count) {
            const n = Math.abs(Number(count) || 0);
            if (n === 1) return `${count} tie-break`;
            const m10 = n % 10, m100 = n % 100;
            return (m10 >= 2 && m10 <= 4 && !(m100 >= 12 && m100 <= 14)) ? `${count} tie-breaki` : `${count} tie-breaków`;
        }
        function pluralizeWonTieBreaks(count) {
            const n = Math.abs(Number(count) || 0);
            if (n === 1) return '1 wygrany tie-break';
            const m10 = n % 10, m100 = n % 100;
            return (m10 >= 2 && m10 <= 4 && !(m100 >= 12 && m100 <= 14)) ? `${count} wygrane tie-breaki` : `${count} wygranych tie-breaków`;
        }
        function pluralizeWins(count) {
            const n = Math.abs(Number(count) || 0);
            if (n === 1) return '1 wygrana';
            const m10 = n % 10, m100 = n % 100;
            return (m10 >= 2 && m10 <= 4 && !(m100 >= 12 && m100 <= 14)) ? `${count} wygrane` : `${count} wygranych`;
        }
        function pluralizeLosses(count) {
            const n = Math.abs(Number(count) || 0);
            if (n === 1) return '1 porażka';
            const m10 = n % 10, m100 = n % 100;
            return (m10 >= 2 && m10 <= 4 && !(m100 >= 12 && m100 <= 14)) ? `${count} porażki` : `${count} porażek`;
        }
        function pluralizeBadges(count) {
            const n = Math.abs(Number(count) || 0);
            if (n === 1) return '1 odznaka';
            const m10 = n % 10, m100 = n % 100;
            return (m10 >= 2 && m10 <= 4 && !(m100 >= 12 && m100 <= 14)) ? `${count} odznaki` : `${count} odznak`;
        }

        // ================= AWATARY HD & LIGHTBOX =================
        function isPhotoAvatarValue(val) {
            return typeof val === 'string' && (
                val.startsWith('data:image') || val.startsWith('http://') || val.startsWith('https://')
            );
        }

        function getPlayerAvatarHtml(playerName, size = 'sm', extraClasses = '') {
            if (!playerName) return '';
            const avatarVal = AppState.player_avatars?.[playerName];
            const isOrganizer = isOrganizerPlayer(playerName);
            const borderClass = isOrganizer ? 'border-amber-400/80 ring-1 ring-amber-400/40' : 'border-slate-700';

            let sizeClass = 'w-6 h-6', textSize = 'text-[10px]', imgRadius = 'rounded-full';
            if (size === 'xs') { sizeClass = 'w-5 h-5'; textSize = 'text-[9px]'; }
            else if (size === 'md') { sizeClass = 'w-9 h-9'; textSize = 'text-sm'; }
            else if (size === 'lg') { sizeClass = 'w-14 h-14'; textSize = 'text-xl'; imgRadius = 'rounded-2xl'; }

            if (isPhotoAvatarValue(avatarVal)) {
                return `<img src="${avatarVal}" alt="${escapeHtml(playerName)}" class="${sizeClass} ${imgRadius} object-cover ${borderClass} shadow-sm shrink-0 select-none ${extraClasses}">`;
            }
            if (avatarVal && typeof avatarVal === 'string') {
                const emojiTextSize = size === 'lg' ? 'text-2xl' : (size === 'md' ? 'text-base' : (size === 'xs' ? 'text-[11px]' : 'text-xs'));
                return `<div class="${sizeClass} ${imgRadius} flex items-center justify-center bg-slate-800 border ${borderClass} select-none shrink-0 shadow-sm leading-none ${extraClasses}"><span class="${emojiTextSize}">${escapeHtml(avatarVal)}</span></div>`;
            }

            const cleanForInitials = String(playerName || '').replace(/\(.*?\)/g, '').trim();
            const words = cleanForInitials.split(/\s+/).filter(Boolean);
            const initials = words.length >= 2
                ? (words[0][0] + words[1][0]).toUpperCase()
                : (words[0] || String(playerName)).slice(0, 2).toUpperCase();
            const bgGradient = isOrganizer ? 'bg-gradient-to-tr from-amber-600 to-rose-600' : 'bg-gradient-to-tr from-slate-800 to-slate-700';
            return `<div class="${sizeClass} ${imgRadius} flex items-center justify-center ${bgGradient} text-white font-black ${textSize} border ${borderClass} select-none shrink-0 shadow-sm leading-none ${extraClasses}"><span>${escapeHtml(initials)}</span></div>`;
        }

        const AVATAR_PRESETS = ['🏐', '👑', '🔥', '⚡', '🦁', '🐺', '🦅', '🦈', '🚀', '🎯', '🥷', '🦾', '🏆', '⭐', '💣', '🥇', '💥', '🛡️'];

        function openAvatarPickerModal() {
            if (!loggedPlayer) { showToast('Zaloguj się najpierw swoim kodem PIN.'); return; }
            const modal = document.getElementById('avatarPickerModal');
            if (!modal) return;
            const previewContainer = document.getElementById('avatarModalPreviewContainer');
            if (previewContainer) {
                const hasPhoto = isPhotoAvatarValue(AppState.player_avatars?.[loggedPlayer]);
                previewContainer.innerHTML = hasPhoto
                    ? `<button type="button" onclick="openAvatarLightbox(${toInlineArgument(loggedPlayer)})" title="Powiększ zdjęcie" class="relative cursor-pointer active:scale-95 transition block">${getPlayerAvatarHtml(loggedPlayer, 'lg')}<span class="absolute -bottom-1 -right-1 w-5 h-5 bg-slate-900 text-sky-300 rounded-full flex items-center justify-center text-[10px] shadow-md border border-slate-700">🔍</span></button>`
                    : getPlayerAvatarHtml(loggedPlayer, 'lg');
            }
            const presetsGrid = document.getElementById('avatarPresetsGrid');
            if (presetsGrid) {
                presetsGrid.innerHTML = AVATAR_PRESETS.map(emoji => `
                    <button type="button" onclick="selectPresetAvatar('${emoji}')" class="p-2 bg-slate-950 hover:bg-slate-800 active:scale-90 rounded-xl border border-slate-800 hover:border-emerald-500/60 text-lg transition flex items-center justify-center">${emoji}</button>
                `).join('');
            }
            modal.classList.remove('hidden');
        }

        function closeAvatarPickerModal() {
            const modal = document.getElementById('avatarPickerModal');
            if (modal) modal.classList.add('hidden');
        }

        function selectPresetAvatar(emoji) {
            if (!loggedPlayer) return;
            const player = loggedPlayer;
            commitProfileCloudMutation((stateObj) => {
                if (!stateObj.player_avatars || typeof stateObj.player_avatars !== 'object') stateObj.player_avatars = {};
                stateObj.player_avatars[player] = emoji;
                return stateObj;
            }, {
                requireCloud: false,
                onDone: (ok) => {
                    if (!ok) return;
                    closeAvatarPickerModal();
                    showToast(`Ustawiono awatar ${emoji} 🎉`);
                }
            });
        }

        function resetPlayerAvatar() {
            if (!loggedPlayer) return;
            const player = loggedPlayer;
            commitProfileCloudMutation((stateObj) => {
                if (stateObj.player_avatars && stateObj.player_avatars[player]) delete stateObj.player_avatars[player];
                return stateObj;
            }, {
                requireCloud: false,
                onDone: (ok) => {
                    if (!ok) return;
                    closeAvatarPickerModal();
                    showToast('Przywrócono domyślne inicjały.');
                }
            });
        }

        function openAvatarLightbox(playerName) {
            if (!playerName) return;
            const avatarVal = AppState.player_avatars?.[playerName];
            if (!isPhotoAvatarValue(avatarVal)) return;
            const modal = document.getElementById('avatarLightboxModal');
            const imgEl = document.getElementById('avatarLightboxImg');
            const titleEl = document.getElementById('avatarLightboxTitle');
            const hintEl = document.getElementById('avatarLightboxHint');
            if (!modal || !imgEl) return;
            if (titleEl) titleEl.innerText = playerName;
            imgEl.src = avatarVal;
            imgEl.alt = playerName;
            if (hintEl) {
                hintEl.innerText = (playerName === loggedPlayer && avatarVal.length < 18000)
                    ? 'Stare zdjęcie w niskiej rozdzielczości — wgraj je ponownie w Profilu, by mieć jakość HD.'
                    : 'Dotknij tło lub ✕, aby zamknąć.';
            }
            modal.classList.remove('hidden');
        }

        function closeAvatarLightbox() {
            const modal = document.getElementById('avatarLightboxModal');
            if (modal) modal.classList.add('hidden');
        }

        function handleAvatarUpload(event) {
            const file = event.target.files?.[0];
            if (!file || !loggedPlayer) return;
            event.target.value = '';
            if (!file.type.startsWith('image/')) { showToast('Wybierz plik graficzny (JPG, PNG lub WebP).'); return; }

            const player = loggedPlayer;
            const reader = new FileReader();
            reader.onload = function(e) {
                const img = new Image();
                img.onload = function() {
                    try {
                        const canvas = document.createElement('canvas');
                        const minDim = Math.min(img.width, img.height);
                        const targetSize = Math.max(120, Math.min(512, minDim));
                        canvas.width = targetSize;
                        canvas.height = targetSize;
                        const ctx = canvas.getContext('2d');
                        ctx.imageSmoothingEnabled = true;
                        ctx.imageSmoothingQuality = 'high';
                        ctx.drawImage(img, (img.width - minDim) / 2, (img.height - minDim) / 2, minDim, minDim, 0, 0, targetSize, targetSize);

                        const encodeCanvas = (q) => {
                            let url = canvas.toDataURL('image/webp', q);
                            if (!url.startsWith('data:image/webp')) url = canvas.toDataURL('image/jpeg', q);
                            return url;
                        };
                        let dataUrl = encodeCanvas(0.86);
                        if (dataUrl.length > 98000) dataUrl = encodeCanvas(0.78);
                        if (dataUrl.length > 98000) dataUrl = encodeCanvas(0.70);

                        commitProfileCloudMutation((stateObj) => {
                            if (!stateObj.player_avatars || typeof stateObj.player_avatars !== 'object') stateObj.player_avatars = {};
                            stateObj.player_avatars[player] = dataUrl;
                            return stateObj;
                        }, {
                            requireCloud: false,
                            onDone: (ok) => {
                                if (!ok) return;
                                closeAvatarPickerModal();
                                showToast('Zaktualizowano zdjęcie HD! 📸');
                            }
                        });
                    } catch (err) {
                        console.error('Błąd zapisu zdjęcia:', err);
                        showToast('Nie udało się przetworzyć zdjęcia.');
                    }
                };
                img.onerror = function() { showToast('Nie udało się wczytać wybranego obrazka.'); };
                img.src = e.target.result;
            };
            reader.readAsDataURL(file);
        }

        // ================= EDYCJA POZYCJI & FAIR PLAY (MODAL KARTY GRACZA) =================
        let posEditTargetPlayer = null;
        let posEditSelectedCodes = [];

        function openPlayerPositionEditModal(playerName) {
            if (!playerName) return;
            if (!isAdmin && playerName !== loggedPlayer) {
                showToast("Możesz edytować tylko własne pozycje (lub jako Organizator). 🔒");
                return;
            }
            const modal = document.getElementById('playerPositionEditModal');
            const nameEl = document.getElementById('posEditPlayerName');
            const gridEl = document.getElementById('posEditGrid');
            if (!modal || !gridEl) return;

            posEditTargetPlayer = playerName;
            posEditSelectedCodes = [...getPlayerPositions(playerName)];
            if (nameEl) nameEl.innerText = playerName;

            renderPositionEditGrid();
            modal.classList.remove('hidden');
        }

        function renderPositionEditGrid() {
            const gridEl = document.getElementById('posEditGrid');
            if (!gridEl) return;
            gridEl.innerHTML = Object.entries(VOLLEYBALL_POSITIONS).map(([code, def]) => {
                const isSelected = posEditSelectedCodes.includes(code);
                return `
                    <button type="button" onclick="toggleModalPositionSelection(${toInlineArgument(code)})"
                            class="p-2.5 rounded-xl border text-left transition active:scale-95 flex items-center justify-between gap-2 cursor-pointer ${isSelected ? 'bg-emerald-950/50 border-emerald-500 ring-1 ring-emerald-500/40' : 'bg-slate-950/80 border-slate-800 hover:border-slate-600'}">
                        <div class="min-w-0">
                            <div class="text-xs font-bold ${isSelected ? 'text-white' : 'text-slate-300'} leading-tight">${escapeHtml(def.name)}</div>
                            <span class="pos-pill pos-pill-micro ${def.cssClass} mt-1">${escapeHtml(def.short)}</span>
                        </div>
                        <span class="text-sm shrink-0">${isSelected ? '✅' : '⬜'}</span>
                    </button>
                `;
            }).join('');
        }

        function toggleModalPositionSelection(code) {
            if (!VOLLEYBALL_POSITIONS[code]) return;
            if (code === 'UNI') {
                posEditSelectedCodes = ['UNI'];
            } else {
                posEditSelectedCodes = posEditSelectedCodes.filter(c => c !== 'UNI');
                const idx = posEditSelectedCodes.indexOf(code);
                if (idx !== -1) posEditSelectedCodes.splice(idx, 1);
                else posEditSelectedCodes.push(code);
                if (posEditSelectedCodes.length === 0) posEditSelectedCodes = ['UNI'];
            }
            renderPositionEditGrid();
        }

        function closePlayerPositionEditModal() {
            const modal = document.getElementById('playerPositionEditModal');
            if (modal) modal.classList.add('hidden');
            posEditTargetPlayer = null;
        }

        function savePlayerPositionsModal() {
            if (!posEditTargetPlayer) return;
            const target = posEditTargetPlayer;
            const nextPositions = posEditSelectedCodes.length ? [...posEditSelectedCodes] : ['UNI'];
            commitProfileCloudMutation((stateObj) => {
                if (!stateObj.player_positions || typeof stateObj.player_positions !== 'object') stateObj.player_positions = {};
                stateObj.player_positions[target] = nextPositions;
                return stateObj;
            }, {
                onDone: (ok) => {
                    if (!ok) return;
                    closePlayerPositionEditModal();
                    if (activePlayerCardName === target) openPlayerCardModal(target);
                    showToast(`Zapisano pozycje dla: ${target} ✅`);
                }
            });
        }

        function incrementFairPlay(playerName) {
            if (!isAdmin || !playerName) return;
            commitProfileCloudMutation((stateObj) => {
                if (!stateObj.fair_play || typeof stateObj.fair_play !== 'object') stateObj.fair_play = {};
                stateObj.fair_play[playerName] = (Number(stateObj.fair_play[playerName]) || 0) + 1;
                return stateObj;
            }, {
                onDone: (ok) => {
                    if (!ok) return;
                    if (activePlayerCardName === playerName) openPlayerCardModal(playerName);
                    showToast(`Przyznano Fair Play dla: ${playerName} 🤝`);
                }
            });
        }

        function decrementFairPlay(playerName) {
            if (!isAdmin || !playerName) return;
            commitProfileCloudMutation((stateObj) => {
                if (!stateObj.fair_play || typeof stateObj.fair_play !== 'object') stateObj.fair_play = {};
                const cur = Number(stateObj.fair_play[playerName]) || 0;
                if (cur <= 0) return false;
                stateObj.fair_play[playerName] = cur - 1;
                return stateObj;
            }, {
                onDone: (ok) => {
                    if (!ok) return;
                    if (activePlayerCardName === playerName) openPlayerCardModal(playerName);
                    showToast(`Zaktualizowano Fair Play dla: ${playerName}`);
                }
            });
        }

        // ================= PAMIĄTKOWE TROFEA ZAKOŃCZONYCH SEZONÓW =================
        function computeCompletedSeasonTrophies(stateObj = AppState) {
            const byPlayer = {};
            const summaries = {};
            const addTrophy = (pName, trophy) => {
                if (!pName) return;
                if (!byPlayer[pName]) byPlayer[pName] = [];
                byPlayer[pName].push(trophy);
            };

            const curYearNum = parseInt(getCurrentSeasonYear(), 10);
            const yearsAsc = [...getAvailableRankingYears(stateObj, false)].sort((a, b) => a.localeCompare(b));
            const todayStr = getLocalDateKey();

            yearsAsc.forEach(yr => {
                const yrNum = parseInt(yr, 10);
                if (isNaN(yrNum) || yrNum >= curYearNum) return;

                const yrState = buildFilteredStateForYear(yr, stateObj);
                let heldCount = 0;
                const mvpCounts = {};
                const womenMvpCounts = {};
                const appCounts = {};
                const allPlayersSet = new Set(yrState.all_players || []);
                Object.keys(yrState.base_games || {}).forEach(p => allPlayersSet.add(p));

                Object.keys(yrState.months || {}).forEach(mName => {
                    (yrState.months[mName]?.matches || []).forEach(m => {
                        if (!m || m.isCancelled) return;
                        if (isMatchHeld(m, todayStr)) {
                            heldCount++;
                            getMatchPlayingSquad(m).forEach(p => {
                                allPlayersSet.add(p);
                                appCounts[p] = (appCounts[p] || 0) + 1;
                            });
                        }
                        getMatchMvpWinners(m).forEach(w => { allPlayersSet.add(w); mvpCounts[w] = (mvpCounts[w] || 0) + 1; });
                        getMatchWomenMvpWinners(m).forEach(w => { allPlayersSet.add(w); womenMvpCounts[w] = (womenMvpCounts[w] || 0) + 1; });
                    });
                });

                const hasBase = Object.values(yrState.base_games || {}).some(v => Number(v) > 0);
                if (heldCount < 3 && !hasBase) return;

                const hofBoard = Array.from(allPlayersSet).map(p => {
                    const base = Number(yrState.base_games?.[p] || 0);
                    const total = base + (appCounts[p] || 0);
                    const out = calculatePlayerCareerOutcomes(p, null, yrState);
                    return { name: p, total, totalWins: out.totalWins };
                }).filter(r => r.total > 0)
                  .sort((a, b) => b.total - a.total || b.totalWins - a.totalWins || a.name.localeCompare(b.name, 'pl'));

                if (hofBoard[0]) addTrophy(hofBoard[0].name, { year: yr, key: `hof1_${yr}`, icon: '🥇', tier: 'gold', label: `Mistrz Hali ${yr}`, desc: `1. miejsce Hall of Fame ${yr} (${pluralizeMatches(hofBoard[0].total)})` });
                if (hofBoard[1]) addTrophy(hofBoard[1].name, { year: yr, key: `hof2_${yr}`, icon: '🥈', tier: 'silver', label: `Wicemistrz ${yr}`, desc: `2. miejsce Hall of Fame ${yr} (${pluralizeMatches(hofBoard[1].total)})` });
                if (hofBoard[2]) addTrophy(hofBoard[2].name, { year: yr, key: `hof3_${yr}`, icon: '🥉', tier: 'bronze', label: `Top 3 ${yr}`, desc: `3. miejsce Hall of Fame ${yr} (${pluralizeMatches(hofBoard[2].total)})` });

                let maxMvp = 0;
                Object.values(mvpCounts).forEach(v => { if (v > maxMvp) maxMvp = v; });
                const mvpKings = maxMvp >= 2 ? Object.keys(mvpCounts).filter(p => mvpCounts[p] === maxMvp).sort((a, b) => a.localeCompare(b, 'pl')) : [];
                mvpKings.forEach(p => {
                    addTrophy(p, { year: yr, key: `mvp_${yr}`, icon: '👑', tier: 'gold', label: `Król MTV ${yr}`, desc: `Najwięcej MTV w sezonie ${yr} (${maxMvp}x)` });
                });

                let maxWomenMvp = 0;
                Object.values(womenMvpCounts).forEach(v => { if (v > maxWomenMvp) maxWomenMvp = v; });
                const womenMvpQueens = maxWomenMvp >= 2 ? Object.keys(womenMvpCounts).filter(p => womenMvpCounts[p] === maxWomenMvp).sort((a, b) => a.localeCompare(b, 'pl')) : [];
                womenMvpQueens.forEach(p => {
                    addTrophy(p, { year: yr, key: `wmvp_${yr}`, icon: '🌸', tier: 'pink', label: `Królowa MTV ${yr}`, desc: `Najwięcej MTV Kobiet w ${yr} (${maxWomenMvp}x)` });
                });

                summaries[yr] = { year: yr, hallChampion: hofBoard[0] || null, mvpKings, maxMvp, womenMvpQueens, maxWomenMvp };
            });

            return { byPlayer, summaries };
        }

        function getPlayerSeasonTrophies(playerName, stateObj = AppState) {
            if (!playerName) return [];
            return computeCompletedSeasonTrophies(stateObj).byPlayer[playerName] || [];
        }

        function renderPlayerSeasonTrophiesBarHtml(playerName, stateObj = AppState) {
            const trophies = getPlayerSeasonTrophies(playerName, stateObj);
            if (!trophies.length) return '';
            const tierCls = {
                gold: 'bg-amber-500/15 text-amber-300 border-amber-500/50',
                silver: 'bg-slate-700/40 text-slate-200 border-slate-500/50',
                bronze: 'bg-orange-950/60 text-amber-400 border-amber-700/60',
                pink: 'bg-pink-950/60 text-pink-300 border-pink-500/50'
            };
            return trophies.map(t => `
                <button type="button" onclick="event.stopPropagation(); showToast(${toInlineArgument(`${t.icon} ${t.label}: ${t.desc}`)});"
                        title="${escapeHtml(t.desc)}"
                        class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[9.5px] font-black transition active:scale-95 whitespace-nowrap cursor-pointer ${tierCls[t.tier] || tierCls.gold}">
                    <span>${t.icon}</span><span>${escapeHtml(t.label)}</span>
                </button>
            `).join('');
        }

        // ================= PRZEŁĄCZNIK SEZONU W PROFILU I KARCIE GRACZA =================
        let currentProfileYearFilter = null;
        let currentPlayerCardYearFilter = null;

        function getProfileActiveYearKey(stateObj = AppState) {
            return resolveEffectiveYearFilter(currentProfileYearFilter, stateObj);
        }
        function setProfileYearFilter(yearKey) {
            currentProfileYearFilter = String(yearKey || 'all');
            renderProfileTab();
        }
        function getPlayerCardActiveYearKey(stateObj = AppState) {
            return resolveEffectiveYearFilter(currentPlayerCardYearFilter, stateObj);
        }
        function setPlayerCardYearFilter(yearKey) {
            currentPlayerCardYearFilter = String(yearKey || 'all');
            if (activePlayerCardName) openPlayerCardModal(activePlayerCardName, currentPlayerCardYearFilter);
        }

        function renderCompactYearSwitcherHtml(activeYearKey, onClickFnName, stateObj = AppState) {
            const years = getAvailableRankingYears(stateObj);
            if (years.length < 2) return '';
            const options = getOrderedYearFilterOptions(stateObj, 'Kariera');
            const gridCols = options.length === 3 ? 'grid grid-cols-3 gap-1' : 'flex flex-wrap items-center gap-1';
            return `
                <div class="bg-slate-950/90 border border-slate-800/90 p-1 rounded-2xl ${gridCols} text-[11px] font-bold shadow-inner">
                    ${options.map(opt => {
                        const active = String(activeYearKey) === String(opt.key);
                        return `
                            <button type="button" onclick="${onClickFnName}(${toInlineArgument(opt.key)})"
                                    class="py-1.5 px-2 rounded-xl transition active:scale-95 whitespace-nowrap cursor-pointer text-center ${active ? 'hof-year-active bg-emerald-500 text-slate-950 font-black shadow-sm' : 'text-slate-400 hover:text-white'}">
                                ${escapeHtml(opt.label)}
                            </button>
                        `;
                    }).join('')}
                </div>
            `;
        }

        function getPlayerUnifiedStatsBundle(playerName, yearKey = null) {
            const effYear = resolveEffectiveYearFilter(yearKey, AppState);
            const yearState = buildFilteredStateForYear(effYear, AppState);
            const advStats = calculateAdvancedMatchStats(yearState);
            const seasonAwards = calculateSeasonSpecialAwards(yearState);
            const pStreak = (typeof calculatePlayerStreaks === 'function') ? calculatePlayerStreaks(playerName, yearState) : { current: 0, max: 0 };
            const sharedCtx = { state: yearState, yearKey: effYear, advStats, seasonAwards, allStreaks: { [playerName]: pStreak } };
            const badgeInfo = calculatePlayerBadges(playerName, sharedCtx);
            const career = calculatePlayerCareerOutcomes(playerName, null, yearState);
            const pAdv = advStats?.playerAdvMap?.[playerName] || null;

            return {
                yearKey: effYear,
                yearState,
                badgeInfo,
                career,
                pAdv,
                bestPartner: pAdv?.bestPartner || null,
                pAwards: seasonAwards?.playerStats?.[playerName] || null,
                pStreak
            };
        }

        function renderPlayerStatsPanelHtml(playerName, options = {}) {
            const { includeKpiBoxes = false, isModal = false, bundle = null, yearKey = null, switchYearFn = null, expandBadges = false } = options;
            const data = bundle || getPlayerUnifiedStatsBundle(playerName, yearKey);
            const { badgeInfo, career, pAdv, bestPartner, pAwards, pStreak } = data;
            const { badges, careerMilestones = [], careerMilestonesProgress = [], seasonalBadges = [], totalGames, mvpWins, womenMvpWins = 0, attendancePercent } = badgeInfo;
            const effYear = data.yearKey || 'all';
            const isCareerView = (effYear === 'all');

            const formOutcomes = career.recent || [];
            const totalScored = career.totalWins + career.totalLosses;
            const winPct = totalScored > 0 ? Math.round((career.totalWins / totalScored) * 100) : 0;
            const streakText = pStreak.current >= 2 ? `🔥 ${pluralizeMatches(pStreak.current)} z rzędu` : '';

            const availYears = getAvailableRankingYears(AppState);
            const showFreshSeasonNotice = Boolean(!isCareerView && totalGames === 0 && Number(effYear) >= 2027);
            const freshSeasonHtml = showFreshSeasonNotice ? `
                <div class="bg-slate-950/80 border border-emerald-700/50 rounded-2xl p-3 flex items-center justify-between gap-2 flex-wrap">
                    <div class="min-w-0 flex-1">
                        <p class="text-xs font-black text-emerald-400 leading-tight">🚀 Sezon ${escapeHtml(effYear)} startuje!</p>
                        <p class="text-[11px] text-slate-400 leading-snug mt-0.5">Licznik czeka na pierwszą gierkę.</p>
                    </div>
                    ${switchYearFn && availYears.includes('2026') ? `
                        <button type="button" onclick="${switchYearFn}('2026')" class="shrink-0 px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-amber-300 font-bold text-[11px] transition active:scale-95 whitespace-nowrap cursor-pointer">
                            🏆 Sezon 2026 ➔
                        </button>
                    ` : ''}
                </div>
            ` : '';

            const kpiBoxesHtml = includeKpiBoxes ? `
                <div class="grid grid-cols-3 gap-2 text-center text-xs">
                    <div class="profile-kpi-box bg-slate-950/90 border border-slate-800/90 rounded-2xl p-2 sm:p-2.5">
                        <span class="text-[10px] font-bold text-slate-400 block leading-tight">Mecze</span>
                        <strong class="text-base font-black text-emerald-400 font-mono block mt-0.5">${totalGames}</strong>
                    </div>
                    <div class="profile-kpi-box bg-slate-950/90 border border-slate-800/90 rounded-2xl p-2 sm:p-2.5">
                        <span class="text-[10px] font-bold text-slate-400 block leading-tight">MTV</span>
                        <strong class="text-base font-black text-amber-300 font-mono block mt-0.5">${mvpWins} 👑${womenMvpWins > 0 ? ` <span class="text-xs text-pink-300">+${womenMvpWins}🌸</span>` : ''}</strong>
                    </div>
                    <div class="profile-kpi-box bg-slate-950/90 border border-slate-800/90 rounded-2xl p-2 sm:p-2.5">
                        <span class="text-[10px] font-bold text-slate-400 block leading-tight">Frekwencja</span>
                        <strong class="text-base font-black text-sky-400 font-mono block mt-0.5">${attendancePercent}%</strong>
                    </div>
                </div>
            ` : '';

            const hasSets = Boolean(pAdv?.setBalance && pAdv.setBalance.total > 0);
            const hasPts = Boolean(pAdv?.pointBalance && pAdv.pointBalance.total > 0);
            const setsBadgeHtml = hasPts ? `
                <span class="font-mono font-black px-1.5 py-0.5 rounded text-[9.5px] border shrink-0 whitespace-nowrap ${pAdv.pointBalance.diff > 0 ? 'text-emerald-400 bg-emerald-950/80 border-emerald-800/60' : pAdv.pointBalance.diff < 0 ? 'text-rose-400 bg-rose-950/80 border-rose-800/60' : 'text-slate-400 bg-slate-900 border-slate-800'}">
                    ${pAdv.pointBalance.diff > 0 ? '+' : ''}${pAdv.pointBalance.diff} pkt
                </span>
            ` : `<span class="text-cyan-400 font-mono font-bold text-[10px] shrink-0 whitespace-nowrap">${hasSets ? `${pAdv.setBalance.diff > 0 ? '+' : ''}${pAdv.setBalance.diff}` : '-'}</span>`;

            // 6 Wyróżnień ligowych (siatka 3x2 — czytelna na 360px)
            let specialAwardsHtml = '';
            const manualFP = Number(AppState.fair_play?.[playerName]) || 0;
            if ((pAwards && (pAwards.totalWins > 0 || (pAwards.titles && pAwards.titles.length > 0))) || manualFP > 0) {
                const totalWins = (pAwards?.totalWins || 0) + manualFP;
                const titles = pAwards?.titles || [];
                const catMeta = [
                    { key: 'block', icon: '🧱', name: 'Czapa', sub: 'Blok' },
                    { key: 'spike', icon: '🔨', name: 'Gwóźdź', sub: 'Atak' },
                    { key: 'defense', icon: '🐟', name: 'Obrona', sub: 'Ryba' },
                    { key: 'serve', icon: '🚀', name: 'Serwis', sub: 'Zagrywka' },
                    { key: 'setter', icon: '🎯', name: 'Rozegr.', sub: 'Rozgrywacz' },
                    { key: 'fairplay', icon: '🤝', name: 'Fair Play', sub: 'Postawa' }
                ];
                specialAwardsHtml = `
                    <div class="space-y-1.5 pt-0.5">
                        <div class="flex items-center justify-between px-0.5">
                            <span class="text-[10px] font-black uppercase text-amber-300 tracking-wider flex items-center gap-1">
                                <span>✨</span> Wyróżnienia ligowe (6)
                            </span>
                            <span class="text-[9.5px] text-slate-400 font-bold font-mono">Suma: ${totalWins}</span>
                        </div>
                        <div class="grid grid-cols-3 gap-1.5 text-center">
                            ${catMeta.map(c => {
                                const rawWins = pAwards?.[c.key]?.wins || 0;
                                const wins = c.key === 'fairplay' ? (rawWins + manualFP) : rawWins;
                                const leaderTitleObj = titles.find(t => t.cat === c.key);
                                const isLeader = Boolean(leaderTitleObj);
                                const leaderTitle = leaderTitleObj ? `${leaderTitleObj.icon} ${leaderTitleObj.title}` : '';
                                const hasWins = wins > 0;
                                const tooltipText = isLeader ? `${leaderTitle} (${wins}x)` : `${c.name} (${c.sub}): ${wins}x`;

                                return `
                                    <div onclick="showToast(${toInlineArgument(tooltipText)})" title="${escapeHtml(tooltipText)}"
                                         class="relative rounded-2xl p-1.5 sm:p-2 flex flex-col items-center justify-between transition cursor-pointer active:scale-95 shadow-sm ${
                                             isLeader ? 'bg-slate-950/90 border border-amber-500/60 ring-1 ring-amber-500/30'
                                             : (hasWins ? 'bg-slate-950/90 border border-slate-800 hover:border-slate-700' : 'bg-slate-950/40 border border-slate-800/50 opacity-45 hover:opacity-75')
                                         }">
                                        ${isLeader ? `<span class="absolute -top-1.5 -right-1 text-xs">👑</span>` : ''}
                                        <span class="text-base shrink-0 leading-none mt-0.5">${c.icon}</span>
                                        <span class="text-sm font-black font-mono my-0.5 ${hasWins ? (isLeader ? 'text-amber-300' : 'text-white') : 'text-slate-500'} leading-none">${wins}</span>
                                        <span class="text-[9.5px] font-bold ${hasWins ? 'text-slate-200' : 'text-slate-500'} block whitespace-normal break-words leading-tight">${c.name}</span>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    </div>
                `;
            }

            const renderBadgeTile = (b, extraHidden = false) => {
                const colonIdx = b.title.indexOf(':');
                const badgeName = b.name || (colonIdx !== -1 ? b.title.slice(0, colonIdx).trim() : b.title);
                const badgeShort = b.desc || (colonIdx !== -1 ? b.title.slice(colonIdx + 1).trim() : '');
                const seasonPill = b.seasonTag
                    ? `<span class="text-[8.5px] font-mono font-black px-1 py-0.5 rounded bg-amber-950/80 text-amber-300 border border-amber-800/60 shrink-0 whitespace-nowrap">${escapeHtml(b.seasonTag)}</span>`
                    : (b.isCareerMilestone ? '<span class="text-[8.5px] font-black px-1 py-0.5 rounded bg-purple-950/80 text-purple-300 border border-purple-700/60 shrink-0 whitespace-nowrap">Kariera</span>' : '');
                return `
                    <div onclick="showToast(${toInlineArgument(`${b.icon} ${b.title || badgeName}`)})" title="${escapeHtml(b.title || badgeName)}"
                         class="${extraHidden ? 'hidden extra-badge-item ' : ''}bg-slate-950/90 hover:bg-slate-800 border border-slate-800 hover:border-emerald-500/50 rounded-xl p-2 flex items-center gap-2 cursor-pointer transition active:scale-95 shadow-sm">
                        <span class="text-lg shrink-0 leading-none">${b.icon}</span>
                        <div class="min-w-0 flex-1">
                            <div class="flex items-center gap-1 flex-wrap">
                                <strong class="text-[11px] font-bold text-white leading-tight whitespace-normal break-words">${escapeHtml(badgeName)}</strong>
                                ${seasonPill}
                            </div>
                            ${!isModal && badgeShort ? `<span class="text-[9px] text-slate-400 block whitespace-normal break-words leading-snug mt-0.5">${escapeHtml(badgeShort)}</span>` : ''}
                        </div>
                    </div>
                `;
            };

            const renderCollapsibleBadgesBlock = (list, gridId, emptyText) => {
                if (!list.length) {
                    return `<div class="bg-slate-950/70 border border-slate-800/80 rounded-2xl p-3 text-center text-xs text-slate-500">${escapeHtml(emptyText)}</div>`;
                }
                const sorted = [...list].sort((a, b) => getBadgeSortPriority(a) - getBadgeSortPriority(b));
                const COLLAPSE_LIMIT = 6;
                const hasMore = !expandBadges && sorted.length > COLLAPSE_LIMIT;
                return `
                    <div id="${gridId}" class="grid grid-cols-2 gap-1.5">
                        ${sorted.map((b, i) => renderBadgeTile(b, hasMore && i >= COLLAPSE_LIMIT)).join('')}
                    </div>
                    ${hasMore ? `
                        <button type="button" data-expanded="0" onclick="togglePlayerBadgesExpand(${toInlineArgument(gridId)}, this, ${sorted.length})" class="w-full py-1.5 px-3 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 text-[11px] font-bold text-slate-300 hover:text-white transition active:scale-95 cursor-pointer">
                            Pokaż wszystkie (${sorted.length}) ▼
                        </button>
                    ` : ''}
                `;
            };

            const renderCareerMilestoneTile = (m) => {
                const isDone = Boolean(m.unlocked);
                return `
                    <div onclick="showToast(${toInlineArgument(`${m.icon} ${m.title}`)})" title="${escapeHtml(m.title)}"
                         class="${isDone ? 'bg-slate-950/90 border-amber-500/50 hover:border-amber-400' : 'bg-slate-950/45 border-slate-800/70 opacity-75 hover:opacity-100'} border rounded-xl p-2 flex items-center gap-2 cursor-pointer transition active:scale-95 shadow-sm">
                        <span class="text-lg shrink-0 leading-none ${isDone ? '' : 'grayscale opacity-70'}">${m.icon}</span>
                        <div class="min-w-0 flex-1">
                            <div class="flex items-center gap-1 flex-wrap">
                                <strong class="text-[11px] font-bold ${isDone ? 'text-white' : 'text-slate-300'} leading-tight whitespace-normal break-words">${escapeHtml(m.name)}</strong>
                                ${isDone ? '<span class="text-[8.5px] font-black px-1 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shrink-0 whitespace-nowrap">✓</span>' : ''}
                            </div>
                            <span class="text-[9.5px] font-mono font-bold block mt-0.5 leading-tight ${isDone ? 'text-amber-300' : 'text-slate-400'}">${escapeHtml(m.progressLabel)}</span>
                        </div>
                    </div>
                `;
            };

            const ctxPrefix = isModal ? 'modal' : 'profile';
            const totalSeasonPool = !isCareerView ? getBadgeDefinitionsForYear(effYear).length : 0;

            const badgesHtml = isCareerView ? `
                <div id="${ctxPrefix}PlayerBadgesSection" class="space-y-3 pt-0.5 scroll-mt-2">
                    <div class="bg-slate-950/55 border border-purple-500/35 rounded-2xl p-2.5 sm:p-3 space-y-2">
                        <div class="flex items-center justify-between gap-2 flex-wrap">
                            <span class="text-xs font-black text-purple-300 uppercase tracking-wider flex items-center gap-1">
                                <span>🏛️</span> Odznaki All-Time (${careerMilestones.length}/${careerMilestonesProgress.length || 6})
                            </span>
                            <span class="text-[9.5px] font-bold text-purple-300/80 bg-purple-950/60 border border-purple-700/50 px-1.5 py-0.5 rounded-md whitespace-nowrap">Stałe · bez resetu</span>
                        </div>
                        <div class="grid grid-cols-2 gap-1.5">${careerMilestonesProgress.map(renderCareerMilestoneTile).join('')}</div>
                    </div>
                    <div class="bg-slate-950/55 border border-amber-500/30 rounded-2xl p-2.5 sm:p-3 space-y-2">
                        <div class="flex items-center justify-between gap-2 flex-wrap">
                            <span class="text-xs font-black text-amber-300 uppercase tracking-wider flex items-center gap-1">
                                <span>🏅</span> Odznaki z Sezonów (${seasonalBadges.length})
                            </span>
                            <span class="text-[9.5px] font-bold text-amber-300/80 bg-amber-950/60 border border-amber-800/50 px-1.5 py-0.5 rounded-md whitespace-nowrap">Historia lat</span>
                        </div>
                        ${renderCollapsibleBadgesBlock(seasonalBadges, `${ctxPrefix}CareerSeasonalBadgesGrid`, 'Brak zdobytych odznak sezonowych.')}
                    </div>
                </div>
            ` : `
                <div id="${ctxPrefix}PlayerBadgesSection" class="space-y-2 pt-0.5 scroll-mt-2">
                    <div class="flex items-center justify-between gap-2 flex-wrap">
                        <span class="text-xs font-black text-amber-300 uppercase tracking-wider flex items-center gap-1">
                            <span>🏅</span> Odznaki ${escapeHtml(effYear)} (${badges.length}/${totalSeasonPool})
                        </span>
                    </div>
                    ${renderCollapsibleBadgesBlock(badges, `${ctxPrefix}SeasonBadgesGrid_${effYear}`, `Brak zdobytych odznak w sezonie ${effYear}.`)}
                </div>
            `;

            const clutchObj = pAdv?.clutch;
            const hasClutch = Boolean(clutchObj && clutchObj.clutchTotal > 0);
            const kryptoObj = pAdv?.kryptonite;

            return `
                ${freshSeasonHtml}
                ${kpiBoxesHtml}

                <div class="bg-slate-950/80 border border-slate-800/80 rounded-2xl p-3 space-y-2 shadow-sm text-xs">
                    <div class="flex items-center justify-between gap-2 flex-wrap">
                        <span class="text-xs font-bold text-slate-300 flex items-center gap-1.5"><span>⚖️</span> Bilans</span>
                        <div class="flex items-center gap-1.5 font-mono text-xs font-bold text-slate-200">
                            ${totalScored > 0 ? `
                                <span class="text-emerald-400 font-extrabold">${career.totalWins}W</span>
                                <span class="text-slate-500">–</span>
                                <span class="text-rose-400 font-extrabold">${career.totalLosses}L</span>
                                <span class="text-amber-300 font-extrabold ml-1 text-[10.5px] bg-amber-950/80 border border-amber-800/60 px-1.5 py-0.5 rounded-md font-mono">${winPct}%</span>
                            ` : '<span class="text-slate-500 font-medium text-[11px]">Brak meczów z wynikiem</span>'}
                        </div>
                    </div>
                    <div class="flex items-center justify-between border-t border-slate-800/60 pt-2 gap-2 flex-wrap">
                        <span class="text-[11px] font-bold text-slate-400">Ostatnie 5:</span>
                        <div class="flex items-center gap-1.5 flex-wrap">
                            <div class="flex items-center gap-1">
                                ${formOutcomes.length ? formOutcomes.map(o => `
                                    <span class="w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-black shadow-sm" style="background-color: ${o === 'W' ? '#10b981' : '#ef4444'} !important; color: ${o === 'W' ? '#022c22' : '#ffffff'} !important;">${o}</span>
                                `).join('') : '<span class="text-slate-500 text-[11px]">-</span>'}
                            </div>
                            ${streakText ? `<span class="text-[10px] font-extrabold text-amber-300 bg-amber-950/50 border border-amber-800/50 px-1.5 py-0.5 rounded whitespace-nowrap">${streakText}</span>` : ''}
                        </div>
                    </div>
                </div>

                <div class="grid grid-cols-2 gap-2 text-xs">
                    <div class="bg-slate-950/70 border border-slate-800/80 rounded-2xl p-2.5 flex flex-col justify-between gap-1.5">
                        <div class="flex items-center justify-between gap-1 text-slate-400 text-[10px] font-bold">
                            <span class="flex items-center gap-1 min-w-0"><span>🤝</span> <span>Duet</span></span>
                            <span class="text-emerald-400 font-mono shrink-0 whitespace-nowrap">${bestPartner ? `${bestPartner.winPct}%` : '-'}</span>
                        </div>
                        <div class="min-w-0">
                            <strong class="text-white text-xs block leading-tight whitespace-normal break-words">${bestPartner ? escapeHtml(bestPartner.name) : 'Brak danych'}</strong>
                            <span class="text-[10px] text-slate-500 mt-0.5 block font-mono leading-tight">${bestPartner ? `${pluralizeWins(bestPartner.wins)} / ${bestPartner.together} m.` : 'Min. 2 mecze razem'}</span>
                        </div>
                    </div>

                    <div class="bg-slate-950/70 border border-slate-800/80 rounded-2xl p-2.5 flex flex-col justify-between gap-1.5">
                        <div class="flex items-center justify-between gap-1 text-slate-400 text-[10px] font-bold">
                            <span class="flex items-center gap-1 min-w-0"><span>🥊</span> <span>Koszmar</span></span>
                            <span class="text-rose-400 font-mono shrink-0 whitespace-nowrap">${kryptoObj ? `${kryptoObj.lossPct}% L` : '-'}</span>
                        </div>
                        <div class="min-w-0">
                            <strong class="text-white text-xs block leading-tight whitespace-normal break-words">${kryptoObj ? escapeHtml(kryptoObj.rival) : 'Brak rywala'}</strong>
                            <span class="text-[10px] text-slate-500 mt-0.5 block font-mono leading-tight">${kryptoObj ? `${pluralizeLosses(kryptoObj.losses)} / ${kryptoObj.against} m.` : 'Min. 3 mecze H2H'}</span>
                        </div>
                    </div>

                    <div class="bg-slate-950/70 border border-slate-800/80 rounded-2xl p-2.5 flex flex-col justify-between gap-1.5">
                        <div class="flex items-center justify-between gap-1 text-slate-400 text-[10px] font-bold">
                            <span class="flex items-center gap-1 min-w-0"><span>⚔️</span> <span>5. sety</span></span>
                            <span class="text-amber-400 font-mono shrink-0 whitespace-nowrap">${hasClutch ? `${clutchObj.clutchPct}%` : '-'}</span>
                        </div>
                        <div class="min-w-0">
                            <strong class="text-white text-xs block leading-tight font-mono">${hasClutch ? `${clutchObj.clutchWon}W – ${clutchObj.clutchTotal - clutchObj.clutchWon}L` : '0W – 0L'}</strong>
                            <span class="text-[10px] text-slate-500 mt-0.5 block leading-tight">${hasClutch ? pluralizeWonTieBreaks(clutchObj.clutchWon) : 'Brak tie-breaków'}</span>
                        </div>
                    </div>

                    <div class="bg-slate-950/70 border border-slate-800/80 rounded-2xl p-2.5 flex flex-col justify-between gap-1.5">
                        <div class="flex items-center justify-between gap-1 text-slate-400 text-[10px] font-bold">
                            <span class="flex items-center gap-1 min-w-0"><span class="text-cyan-400">📈</span> <span>Sety</span></span>
                            ${setsBadgeHtml}
                        </div>
                        <div class="space-y-1 min-w-0">
                            <div class="flex items-baseline justify-between gap-1 flex-wrap">
                                <strong class="text-white text-xs leading-tight font-mono">${hasSets ? `${pAdv.setBalance.won}W–${pAdv.setBalance.lost}L` : '0W–0L'}</strong>
                                <span class="text-[9.5px] text-cyan-300 font-mono font-semibold">${hasSets ? `${pAdv.setBalance.setPct}%` : '-'}</span>
                            </div>
                            <div class="pt-1 border-t border-slate-800/80 flex items-center justify-between gap-1 flex-wrap text-[9.5px] font-mono leading-tight">
                                <span class="text-slate-400">${hasPts ? `${pAdv.pointBalance.won}:${pAdv.pointBalance.lost}` : '0:0 pkt'}</span>
                                <span class="${hasPts ? (pAdv.pointBalance.ratio >= 1.0 ? 'text-emerald-300 font-bold' : 'text-rose-300 font-bold') : 'text-slate-500 font-bold'}">${hasPts ? `r. ${pAdv.pointBalance.ratioFormatted}` : 'r. -'}</span>
                            </div>
                        </div>
                    </div>
                </div>

                ${specialAwardsHtml}
                ${badgesHtml}
            `;
        }

        function openPlayerCardModal(playerName, initialYearKey = undefined, modalOpts = {}) {
            if (!playerName) return;
            const modal = document.getElementById('playerCardModal');
            if (!modal) return;

            const isSwitchingPlayer = (activePlayerCardName !== playerName);
            activePlayerCardName = playerName;
            if (initialYearKey !== undefined) {
                currentPlayerCardYearFilter = initialYearKey ? String(initialYearKey) : null;
            } else if (isSwitchingPlayer) {
                currentPlayerCardYearFilter = (currentActiveTab === 'halloffame') ? getHofActiveYearKey(AppState) : null;
            }

            const activeCardYear = getPlayerCardActiveYearKey(AppState);
            const isOrg = isOrganizerPlayer(playerName);

            const avatarEl = document.getElementById('playerCardAvatarContainer');
            if (avatarEl) {
                const hasPhotoAvatar = isPhotoAvatarValue(AppState.player_avatars?.[playerName]);
                avatarEl.innerHTML = hasPhotoAvatar
                    ? `<button type="button" onclick="openAvatarLightbox(${toInlineArgument(playerName)})" title="Powiększ zdjęcie" class="relative cursor-pointer active:scale-95 transition block">${getPlayerAvatarHtml(playerName, 'lg')}<span class="absolute -bottom-1 -right-1 w-5 h-5 bg-slate-900 text-sky-300 rounded-full flex items-center justify-center text-[10px] shadow-md border border-slate-700">🔍</span></button>`
                    : getPlayerAvatarHtml(playerName, 'lg');
            }

            const nameEl = document.getElementById('playerCardName');
            if (nameEl) nameEl.innerText = playerName;

            const roleBadgeEl = document.getElementById('playerCardRoleBadge');
            if (roleBadgeEl) {
                if (isOrg) {
                    roleBadgeEl.className = "text-[9px] font-extrabold px-2 py-0.5 rounded-full bg-amber-950 text-amber-300 border border-amber-800 whitespace-nowrap";
                    roleBadgeEl.innerText = "👑 Organizator";
                } else {
                    roleBadgeEl.className = "text-[9px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800 whitespace-nowrap";
                    roleBadgeEl.innerText = "🏐 Zawodnik";
                }
            }

            // Schludne pozycje na Karcie Gracza + przycisk edycji dla Admina/właściciela
            const posEl = document.getElementById('playerCardPositions');
            if (posEl) {
                const canEditPos = isAdmin || (loggedPlayer && loggedPlayer === playerName);
                posEl.innerHTML = getPlayerPositionsBadgesHtml(playerName) + (canEditPos
                    ? `<button type="button" onclick="openPlayerPositionEditModal(${toInlineArgument(playerName)})" title="Edytuj pozycje gracza" class="ml-1 px-1.5 py-0.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[9.5px] text-slate-300 hover:text-white font-bold transition active:scale-95 cursor-pointer">✏️ Zmień</button>`
                    : '');
            }

            const subEl = document.getElementById('playerCardSubtext');
            if (subEl) {
                const availYears = getAvailableRankingYears(AppState);
                if (activeCardYear !== 'all') subEl.innerText = `Statystyki • Sezon ${activeCardYear}`;
                else subEl.innerText = availYears.length >= 2 ? `Statystyki kariery • ${availYears[availYears.length - 1]}–${availYears[0]}` : 'Statystyki kariery';
            }

            const trophiesRowEl = document.getElementById('playerCardTrophiesRow');
            if (trophiesRowEl) {
                const trophiesHtml = renderPlayerSeasonTrophiesBarHtml(playerName, AppState);
                trophiesRowEl.innerHTML = trophiesHtml;
                trophiesRowEl.classList.toggle('hidden', !trophiesHtml);
            }

            const bodyEl = document.getElementById('playerCardBodyContainer');
            if (bodyEl) {
                const switcherHtml = renderCompactYearSwitcherHtml(activeCardYear, 'setPlayerCardYearFilter', AppState);
                bodyEl.innerHTML = switcherHtml + renderPlayerStatsPanelHtml(playerName, {
                    includeKpiBoxes: true,
                    isModal: true,
                    yearKey: activeCardYear,
                    switchYearFn: 'setPlayerCardYearFilter',
                    expandBadges: Boolean(modalOpts && modalOpts.focusBadges)
                });
            }

            // Fair Play (Admin)
            const fpAdminBox = document.getElementById('playerCardFairPlayAdmin');
            const fpCountEl = document.getElementById('playerCardFairPlayCount');
            if (fpAdminBox) {
                fpAdminBox.classList.toggle('hidden', !isAdmin);
                if (fpCountEl) fpCountEl.innerText = Number(AppState.fair_play?.[playerName]) || 0;
            }

            modal.classList.remove('hidden');

            if (modalOpts && modalOpts.focusBadges) {
                requestAnimationFrame(() => {
                    const targetEl = document.getElementById('modalPlayerBadgesSection');
                    if (targetEl && typeof targetEl.scrollIntoView === 'function') {
                        targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                });
            }
        }

        function closePlayerCardModal() {
            const modal = document.getElementById('playerCardModal');
            if (modal) modal.classList.add('hidden');
            activePlayerCardName = null;
            currentPlayerCardYearFilter = null;
        }

        // ================= HALL OF FAME, KSIĘGA REKORDÓW & GABLOTA ODZNAK =================
        let currentHofYearFilter = null;
        let currentHofSubtab = 'ranking';

        function getHofActiveYearKey(stateObj = AppState) {
            return resolveEffectiveYearFilter(currentHofYearFilter, stateObj);
        }

        function getHofFilteredState() {
            return buildFilteredStateForYear(getHofActiveYearKey(AppState), AppState);
        }

        function getHofPeriodBadgeText() {
            const years = getAvailableRankingYears(AppState);
            const activeYear = getHofActiveYearKey(AppState);
            if (activeYear !== 'all') return `Sezon ${activeYear}`;
            if (years.length === 1) return `Sezon ${years[0]}`;
            if (years.length >= 2) return `Kariera (${years[years.length - 1]}–${years[0]})`;
            return 'Wszystkie';
        }

        function setHallOfFameYearFilter(yearKey) {
            currentHofYearFilter = String(yearKey || 'all');
            if (typeof currentArchiveMonthFilter !== 'undefined' && currentArchiveMonthFilter !== 'all') {
                const filtered = getHofFilteredState();
                if (!filtered.months || !filtered.months[currentArchiveMonthFilter]) currentArchiveMonthFilter = 'all';
            }
            renderHallOfFame();
        }

        function renderHallOfFameYearFilterBar() {
            const bar = document.getElementById('hofYearFilterBar');
            if (!bar) return;
            const years = getAvailableRankingYears(AppState);
            if (years.length < 2) {
                bar.classList.add('hidden');
                bar.classList.remove('inline-flex');
                bar.innerHTML = '';
                return;
            }
            const activeYear = getHofActiveYearKey(AppState);
            const options = getOrderedYearFilterOptions(AppState, 'Wszystkie');
            bar.innerHTML = options.map(opt => {
                const active = activeYear === opt.key;
                return `
                    <button type="button" onclick="setHallOfFameYearFilter(${toInlineArgument(opt.key)})"
                            class="px-2 py-1 rounded-lg transition active:scale-95 whitespace-nowrap cursor-pointer ${active ? 'hof-year-active bg-emerald-500 text-slate-950 font-black shadow-sm' : 'text-slate-400 hover:text-white font-bold'}">
                        ${escapeHtml(opt.label)}
                    </button>
                `;
            }).join('');
            bar.classList.remove('hidden');
            bar.classList.add('inline-flex');
        }

        function renderTop3PodiumHtml(entries) {
            if (!Array.isArray(entries) || entries.length < 3) return '';
            const [first, second, third] = entries;
            const renderCard = (item, place) => {
                const isFirst = place === 1, isSecond = place === 2;
                const cardCls = isFirst
                    ? 'bg-gradient-to-b from-amber-500/20 via-slate-900/90 to-slate-950 border border-amber-500/60 hover:border-amber-400 p-2 sm:p-3 shadow-xl shadow-amber-500/10 -translate-y-1.5 sm:-translate-y-2'
                    : isSecond
                        ? 'bg-gradient-to-b from-slate-800/40 via-slate-900/80 to-slate-950 border border-slate-700/60 hover:border-slate-500 p-1.5 sm:p-3 shadow-md'
                        : 'bg-gradient-to-b from-amber-900/25 via-slate-900/80 to-slate-950 border border-amber-800/60 hover:border-amber-700 p-1.5 sm:p-3 shadow-md';
                const pillCls = isFirst
                    ? 'bg-amber-500/20 border border-amber-400/70 text-amber-300 px-2 text-[9px] sm:text-[10px] shadow-sm'
                    : isSecond
                        ? 'bg-slate-700/60 border border-slate-500/50 text-slate-200 px-1.5 text-[8.5px] sm:text-[9.5px]'
                        : 'bg-amber-900/40 border border-amber-700/50 text-amber-400 px-1.5 text-[8.5px] sm:text-[9.5px]';
                const pillLabel = isFirst ? '👑 #1' : isSecond ? '🥈 #2' : '🥉 #3';
                const ringCls = isFirst ? 'ring-2 ring-amber-400 shadow-md shadow-amber-400/30' : isSecond ? 'ring-2 ring-slate-400/80' : 'ring-2 ring-amber-700/80';
                const valueCls = isFirst ? 'text-amber-400 text-sm sm:text-base' : isSecond ? 'text-slate-300 text-xs sm:text-sm' : 'text-amber-300 text-xs sm:text-sm';
                const unitCls = isFirst ? 'text-[9.5px] text-slate-300' : 'text-[9px] text-slate-400';

                return `
                    <div onclick="openPlayerCardModal(${toInlineArgument(item.name)})" class="cursor-pointer group rounded-2xl text-center flex flex-col items-center justify-between transition-all duration-200 active:scale-95 min-w-0 ${cardCls}">
                        <span class="inline-flex items-center gap-0.5 py-0.5 rounded-full font-black mb-1 tracking-wider uppercase whitespace-nowrap ${pillCls}">${pillLabel}</span>
                        <div class="relative my-1">
                            <div class="rounded-full p-0.5 bg-slate-950 ${ringCls}">${getPlayerAvatarHtml(item.name, isFirst ? 'md' : 'sm')}</div>
                            ${isFirst ? '<span class="absolute -top-1.5 -right-1.5 text-xs drop-shadow">🥇</span>' : ''}
                        </div>
                        <div class="w-full min-w-0">
                            ${formatPodiumPlayerNameHtml(item.name, isFirst)}
                            <div class="font-black mt-0.5 leading-tight ${valueCls}">${item.count} <span class="font-normal ${unitCls}">${escapeHtml(item.unitWord || '')}</span></div>
                            ${item.secondaryHtml ? `<div class="mt-0.5">${item.secondaryHtml}</div>` : ''}
                        </div>
                    </div>
                `;
            };
            return renderCard(second, 2) + renderCard(first, 1) + renderCard(third, 3);
        }

        function findClosestClashMatch(stateObj = AppState) {
            let best = null;
            const months = stateObj?.months || {};
            Object.keys(months).forEach(mName => {
                (months[mName]?.matches || []).forEach(m => {
                    if (!m || m.isCancelled || !m.score) return;
                    const outcome = parseMatchOutcome(m.score);
                    if (!outcome) return;
                    const sDark = outcome.sDark, sLight = outcome.sLight;
                    const isTieBreak = (sDark === 3 && sLight === 2) || (sDark === 2 && sLight === 3);
                    const totalSets = sDark + sLight;

                    let totalSmallPoints = 0, deuceSetsCount = 0, fifthSetMargin = 99, totalMargin = 0;
                    const validSets = [];
                    const parenMatch = String(m.score).match(/\((.*?)\)/);
                    if (parenMatch && parenMatch[1].trim()) {
                        parenMatch[1].split(',').forEach(sStr => {
                            const parts = sStr.trim().split(':');
                            if (parts.length !== 2) return;
                            const a = parseInt(parts[0], 10), b = parseInt(parts[1], 10);
                            if (isNaN(a) || isNaN(b) || (a === 0 && b === 0)) return;
                            validSets.push({ a, b });
                            totalSmallPoints += (a + b);
                            totalMargin += Math.abs(a - b);
                        });
                    }
                    validSets.forEach((st, idx) => {
                        const hi = Math.max(st.a, st.b);
                        const isFifth = (idx === 4) || (isTieBreak && idx === validSets.length - 1 && hi <= 22);
                        if (isFifth) { fifthSetMargin = Math.abs(st.a - st.b); if (hi >= 16) deuceSetsCount++; }
                        else if (hi >= 26) deuceSetsCount++;
                    });

                    const candidate = { match: m, monthName: mName, sDark, sLight, isTieBreak, totalSets, totalSmallPoints, deuceSetsCount, fifthSetMargin, totalMargin, setsDetail: parenMatch ? parenMatch[1].trim() : '' };
                    if (!best) { best = candidate; return; }
                    const isBetter =
                        (candidate.isTieBreak !== best.isTieBreak) ? candidate.isTieBreak :
                        (candidate.totalSets !== best.totalSets) ? (candidate.totalSets > best.totalSets) :
                        (candidate.totalSmallPoints !== best.totalSmallPoints) ? (candidate.totalSmallPoints > best.totalSmallPoints) :
                        (candidate.deuceSetsCount !== best.deuceSetsCount) ? (candidate.deuceSetsCount > best.deuceSetsCount) :
                        (candidate.fifthSetMargin !== best.fifthSetMargin) ? (candidate.fifthSetMargin < best.fifthSetMargin) :
                        (candidate.totalMargin !== best.totalMargin) ? (candidate.totalMargin < best.totalMargin) :
                        String(candidate.match.date || '') > String(best.match.date || '');
                    if (isBetter) best = candidate;
                });
            });
            return best;
        }

        function renderRecordPlayerChipsHtml(names, accentClass = 'text-white') {
            if (!Array.isArray(names) || names.length === 0) {
                return '<span class="text-xs font-bold text-slate-500">Sezon w toku</span>';
            }
            return `
                <div class="flex flex-wrap items-center gap-1.5 mt-1">
                    ${names.map(pName => `
                        <button type="button" onclick="openPlayerCardModal(${toInlineArgument(pName)})"
                                class="inline-flex items-center gap-1.5 px-2 py-1 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 hover:border-emerald-500/50 text-xs font-bold ${accentClass} transition active:scale-95 max-w-full text-left">
                            <span class="shrink-0">${getPlayerAvatarHtml(pName, 'xs')}</span>
                            <span class="whitespace-normal break-words leading-tight">${escapeHtml(pName)}</span>
                        </button>
                    `).join('')}
                </div>
            `;
        }

        function renderSeasonRecords(stateObj = getHofFilteredState()) {
            const container = document.getElementById('seasonRecordsContainer');
            if (!container) return;

            const periodLabel = getHofPeriodBadgeText();
            const showYearInDates = hasMultipleYearsInState(stateObj);
            const formatShortDate = (dateStr) => {
                if (!dateStr || dateStr.length < 10) return dateStr || '';
                const dd = dateStr.slice(8, 10), mm = dateStr.slice(5, 7), yy = dateStr.slice(2, 4);
                return showYearInDates ? `${dd}.${mm}.${yy}` : `${dd}.${mm}`;
            };

            // 1. Król MTV & Królowa MTV Kobiet
            const mvpTally = {};
            const womenMvpTally = {};
            Object.keys(stateObj.months || {}).forEach(mName => {
                (stateObj.months[mName]?.matches || []).forEach(m => {
                    getMatchMvpWinners(m).forEach(w => { mvpTally[w] = (mvpTally[w] || 0) + 1; });
                    getMatchWomenMvpWinners(m).forEach(w => { womenMvpTally[w] = (womenMvpTally[w] || 0) + 1; });
                });
            });
            let topMvpCount = 0;
            Object.values(mvpTally).forEach(c => { if (c > topMvpCount) topMvpCount = c; });
            const topMvpNominees = Object.entries(mvpTally).filter(([_, c]) => c === topMvpCount && c > 0).map(([n]) => n).sort((a, b) => a.localeCompare(b, 'pl'));

            let topWomenCount = 0;
            Object.values(womenMvpTally).forEach(c => { if (c > topWomenCount) topWomenCount = c; });
            const topWomenNominees = Object.entries(womenMvpTally).filter(([_, c]) => c === topWomenCount && c > 0).map(([n]) => n).sort((a, b) => a.localeCompare(b, 'pl'));

            // 2. Lider Frekwencji
            const todayStr = getLocalDateKey();
            const isPlayed = m => isMatchHeld(m, todayStr);
            const attScores = (stateObj.all_players || []).map(p => {
                const base = (stateObj.base_games && stateObj.base_games[p]) || 0;
                let games = 0;
                Object.keys(stateObj.months || {}).forEach(m => {
                    games += (stateObj.months[m]?.matches || []).filter(x => isPlayed(x) && getMatchPlayingSquad(x).includes(p)).length;
                });
                return { name: p, total: base + games };
            }).sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, 'pl'));
            const topAttendance = attScores.length ? attScores[0].total : 0;
            const topAttLeaders = attScores.filter(s => s.total === topAttendance && s.total > 0).map(s => s.name);

            // 3. Zacięty Mecz
            const clash = findClosestClashMatch(stateObj);

            // 4. Najdłuższa Seria Obecności
            const allStreaks = (typeof getAllPlayersStreaks === 'function') ? getAllPlayersStreaks(stateObj) : {};
            let bestStreakVal = 0;
            Object.values(allStreaks).forEach(st => { if ((st?.max || 0) > bestStreakVal) bestStreakVal = st.max; });
            const bestStreakPlayers = Object.entries(allStreaks).filter(([_, st]) => (st?.max || 0) === bestStreakVal && bestStreakVal > 0).map(([name]) => name).sort((a, b) => a.localeCompare(b, 'pl'));
            const isBestStreakLive = bestStreakPlayers.some(p => (allStreaks[p]?.current || 0) === bestStreakVal);

            // 5. Władcy Parkietu (wszystkie 6 kategorii!)
            const specialAwards = calculateSeasonSpecialAwards(stateObj);
            const specialDefs = [
                { key: 'block', icon: '🧱', fallbackTitle: 'Król Bloków' },
                { key: 'spike', icon: '🔨', fallbackTitle: 'Król Ataku' },
                { key: 'defense', icon: '🐟', fallbackTitle: 'Król Obron' },
                { key: 'serve', icon: '🚀', fallbackTitle: 'Serwis Turbo' },
                { key: 'setter', icon: '🎯', fallbackTitle: 'Rozgrywacz' },
                { key: 'fairplay', icon: '🤝', fallbackTitle: 'Dżentelmen Fair Play' }
            ];

            const specialCardsHtml = specialDefs.map(def => {
                const l = specialAwards?.leaders?.[def.key];
                const title = l?.title || def.fallbackTitle;
                const wins = l?.wins || 0;
                const leaderList = (wins > 0 && Array.isArray(l?.leaderList) && l.leaderList.length)
                    ? l.leaderList
                    : (wins > 0 && l?.leadersStr && l.leadersStr !== '-' ? [l.leadersStr] : []);

                return `
                    <div class="hof-record-card bg-slate-950/80 border border-slate-800/80 p-3 rounded-2xl space-y-1.5 shadow-sm">
                        <div class="flex items-center justify-between gap-2">
                            <div class="flex items-center gap-2 min-w-0">
                                <span class="w-7 h-7 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-sm shrink-0">${def.icon}</span>
                                <span class="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider leading-tight whitespace-normal break-words">${escapeHtml(title)}</span>
                            </div>
                            ${wins > 0 ? `<span class="text-[10px] font-mono font-black text-amber-300 bg-amber-950/60 border border-amber-800/60 px-2 py-0.5 rounded-full shrink-0 whitespace-nowrap">${wins}x</span>` : ''}
                        </div>
                        ${renderRecordPlayerChipsHtml(leaderList, 'text-white')}
                    </div>
                `;
            }).join('');

            container.innerHTML = `
                <div class="bg-gradient-to-br from-slate-900 via-amber-950/15 to-slate-950 border border-amber-800/30 rounded-3xl p-3.5 sm:p-5 shadow-xl space-y-4">
                    <div class="flex items-center justify-between gap-2 border-b border-amber-900/30 pb-2.5">
                        <div class="flex items-center gap-2 min-w-0">
                            <span class="text-xl shrink-0">📖</span>
                            <h3 class="font-black text-xs sm:text-sm text-amber-300 uppercase tracking-wider leading-tight">Księga Rekordów</h3>
                        </div>
                        <span class="text-[10px] text-amber-400/90 font-bold font-mono bg-amber-950/60 border border-amber-800/50 px-2 py-0.5 rounded-full shrink-0 whitespace-nowrap">${escapeHtml(periodLabel)}</span>
                    </div>

                    <div class="space-y-2.5">
                        <div id="recordKingMvpCard" class="bg-gradient-to-r from-amber-950/40 via-slate-950 to-amber-950/20 border border-amber-500/30 rounded-2xl p-3 sm:p-4 shadow-md space-y-2">
                            <div class="flex items-center justify-between gap-2">
                                <div class="flex items-center gap-2 min-w-0">
                                    <div class="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-base shrink-0 shadow-sm">👑</div>
                                    <div class="min-w-0">
                                        <span class="text-[10px] text-amber-300/90 font-black uppercase tracking-wider block leading-tight">${topMvpNominees.length > 1 ? 'Królowie MTV' : 'Król MTV'}</span>
                                        <span class="text-[9.5px] text-slate-400 font-medium block leading-tight">Najwięcej statuetek gracza meczu</span>
                                    </div>
                                </div>
                                <span class="bg-amber-950 border border-amber-700/80 text-amber-300 text-[10.5px] sm:text-xs font-black px-2.5 py-0.5 rounded-full font-mono shadow-sm shrink-0 whitespace-nowrap">${topMvpCount > 0 ? `${topMvpCount}x 👑` : '-'}</span>
                            </div>
                            <div class="pt-1.5 border-t border-amber-950/80">${renderRecordPlayerChipsHtml(topMvpNominees, 'text-amber-200')}</div>
                        </div>

                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div class="hof-record-card bg-slate-950/80 border border-pink-800/40 p-3 rounded-2xl space-y-1.5 shadow-sm">
                                <div class="flex items-center justify-between gap-2">
                                    <div class="flex items-center gap-2 min-w-0">
                                        <span class="w-7 h-7 rounded-xl bg-pink-950/60 border border-pink-800/60 flex items-center justify-center text-sm shrink-0">🌸</span>
                                        <span class="text-[10px] text-pink-300 font-extrabold uppercase tracking-wider leading-tight">Królowa MTV Kobiet</span>
                                    </div>
                                    ${topWomenCount > 0 ? `<span class="text-[10px] font-mono font-black text-pink-300 bg-pink-950/70 border border-pink-800/60 px-2 py-0.5 rounded-full shrink-0 whitespace-nowrap">${topWomenCount}x 🌸</span>` : ''}
                                </div>
                                ${renderRecordPlayerChipsHtml(topWomenNominees, 'text-pink-200')}
                            </div>

                            <div class="hof-record-card bg-slate-950/80 border border-slate-800/90 p-3 rounded-2xl space-y-1.5 shadow-sm">
                                <div class="flex items-center justify-between gap-2">
                                    <div class="flex items-center gap-2 min-w-0">
                                        <span class="w-7 h-7 rounded-xl bg-emerald-950/60 border border-emerald-800/60 flex items-center justify-center text-sm shrink-0">⚡</span>
                                        <span class="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider leading-tight">Lider Frekwencji</span>
                                    </div>
                                    ${topAttendance > 0 ? `<span class="text-[10px] font-mono font-black text-emerald-300 bg-emerald-950/70 border border-emerald-800/60 px-2 py-0.5 rounded-full shrink-0 whitespace-nowrap">${pluralizeMatches(topAttendance)}</span>` : ''}
                                </div>
                                ${renderRecordPlayerChipsHtml(topAttLeaders, 'text-emerald-300')}
                            </div>

                            <div ${clash ? `onclick="openArchivedMatchModal(${toInlineArgument(clash.match.date)}, ${toInlineArgument(clash.monthName)})"` : ''}
                                 class="hof-record-card bg-slate-950/80 border border-slate-800/90 ${clash ? 'hover:border-amber-500/60 cursor-pointer active:scale-[0.99]' : ''} p-3 rounded-2xl space-y-1.5 shadow-sm transition">
                                <div class="flex items-center justify-between gap-2">
                                    <div class="flex items-center gap-2 min-w-0">
                                        <span class="w-7 h-7 rounded-xl bg-amber-950/60 border border-amber-800/60 flex items-center justify-center text-sm shrink-0">⚔️</span>
                                        <span class="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider leading-tight">Najbardziej Zacięty</span>
                                    </div>
                                    ${clash ? `<span class="text-[10px] font-mono font-black text-amber-300 bg-amber-950/70 border border-amber-800/60 px-2 py-0.5 rounded-full shrink-0 whitespace-nowrap">${clash.sDark}:${clash.sLight}</span>` : ''}
                                </div>
                                ${clash ? `
                                    <div class="pt-0.5 space-y-0.5">
                                        <div class="flex items-center justify-between gap-2">
                                            <span class="font-black text-xs sm:text-sm text-amber-200 leading-tight">${escapeHtml(formatShortDate(clash.match.date))}${clash.totalSmallPoints > 0 ? ` • ${clash.totalSmallPoints} pkt` : ''}</span>
                                            <span class="text-[10px] font-bold text-emerald-400 shrink-0 whitespace-nowrap">Raport ›</span>
                                        </div>
                                        ${clash.setsDetail ? `<p class="text-[10px] font-mono text-slate-400 leading-snug whitespace-normal break-words">${escapeHtml(clash.setsDetail)}</p>` : ''}
                                    </div>
                                ` : '<span class="text-xs font-bold text-slate-500 block pt-1">Brak meczów z wynikiem</span>'}
                            </div>

                            <div class="hof-record-card bg-slate-950/80 border border-slate-800/90 p-3 rounded-2xl space-y-1.5 shadow-sm">
                                <div class="flex items-center justify-between gap-2">
                                    <div class="flex items-center gap-2 min-w-0">
                                        <span class="w-7 h-7 rounded-xl bg-orange-950/60 border border-orange-800/60 flex items-center justify-center text-sm shrink-0">🔥</span>
                                        <span class="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider leading-tight">Najdłuższa Seria</span>
                                    </div>
                                    ${bestStreakVal > 0 ? `<span class="text-[10px] font-mono font-black text-orange-300 bg-orange-950/70 border border-orange-800/60 px-2 py-0.5 rounded-full shrink-0 whitespace-nowrap">${pluralizeMatches(bestStreakVal)}${isBestStreakLive ? ' • trwa' : ''}</span>` : ''}
                                </div>
                                ${renderRecordPlayerChipsHtml(bestStreakPlayers, 'text-orange-200')}
                            </div>
                        </div>
                    </div>

                    <div class="pt-3 border-t border-slate-800/80 space-y-2.5">
                        <div class="flex items-center justify-between gap-2">
                            <span class="text-[11px] font-black text-amber-300 uppercase tracking-wider flex items-center gap-1.5 min-w-0">
                                <span>✨</span> <span>Władcy Parkietu (6 kategorii)</span>
                            </span>
                            <span class="text-[9.5px] text-slate-400 font-semibold bg-slate-900 border border-slate-800 px-2 py-0.5 rounded-full whitespace-nowrap shrink-0">🗳️ Głosy hali</span>
                        </div>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">${specialCardsHtml}</div>
                    </div>
                </div>
            `;
        }

        function setHallOfFameSubtab(subtab) {
            const validSubtabs = ['ranking', 'badges', 'records', 'stats', 'archive'];
            currentHofSubtab = validSubtabs.includes(subtab) ? subtab : 'ranking';

            validSubtabs.forEach(t => {
                const btn = document.getElementById(`hofSubtabBtn-${t}`);
                const container = document.getElementById(`hofSubtabContainer-${t}`);
                const isActive = (t === currentHofSubtab);
                if (container) container.classList.toggle('hidden', !isActive);
                if (btn) {
                    btn.className = isActive
                        ? "hof-subtab-active py-1.5 sm:py-2 px-0.5 sm:px-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-black shadow-md flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 transition-all duration-150 active:scale-95 min-w-0"
                        : "py-1.5 sm:py-2 px-0.5 sm:px-1.5 rounded-xl text-slate-400 hover:text-white font-extrabold flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 transition-all duration-150 active:scale-95 min-w-0";
                }
            });

            const filteredState = getHofFilteredState();
            if (currentHofSubtab === 'ranking') renderHallOfFameTable(filteredState);
            else if (currentHofSubtab === 'badges') renderBadgesGallery(filteredState);
            else if (currentHofSubtab === 'records') renderSeasonRecords(filteredState);
            else if (currentHofSubtab === 'stats' && typeof renderAdvancedStatsSection === 'function') renderAdvancedStatsSection(false, filteredState);
            else if (currentHofSubtab === 'archive' && typeof renderArchiveTab === 'function') renderArchiveTab(filteredState);
        }

        function formatPodiumPlayerNameHtml(fullName, isFirst = false) {
            if (!fullName) return '';
            const clean = String(fullName).trim();
            const parenMatch = clean.match(/^(.*?)\s*(\(.*?\))$/);
            let mainName = clean, note = '';
            if (parenMatch) { mainName = parenMatch[1].trim(); note = parenMatch[2].trim(); }
            const parts = mainName.split(/\s+/);
            const firstName = parts[0] || '';
            const lastName = parts.slice(1).join(' ');
            const firstColor = isFirst ? 'text-amber-200' : 'text-white';
            const lastColor = isFirst ? 'text-amber-300/90' : 'text-slate-200';

            if (lastName) {
                return `
                    <div class="min-h-[34px] sm:min-h-[38px] flex flex-col items-center justify-center leading-tight text-center px-0.5 my-1 w-full">
                        <span class="font-black ${firstColor} text-[11px] sm:text-xs leading-none whitespace-normal break-words">${escapeHtml(firstName)}</span>
                        <span class="font-bold ${lastColor} text-[10px] sm:text-[11px] leading-tight whitespace-normal break-words mt-0.5">${escapeHtml(lastName)}</span>
                        ${note ? `<span class="text-[8px] sm:text-[9px] text-slate-400 leading-none whitespace-normal break-words mt-0.5">${escapeHtml(note)}</span>` : ''}
                    </div>
                `;
            }
            return `
                <div class="min-h-[34px] sm:min-h-[38px] flex flex-col items-center justify-center leading-tight text-center px-0.5 my-1 w-full">
                    <span class="font-black ${firstColor} text-[11px] sm:text-xs leading-tight whitespace-normal break-words">${escapeHtml(firstName)}</span>
                    ${note ? `<span class="text-[8px] sm:text-[9px] text-slate-400 leading-none whitespace-normal break-words mt-0.5">${escapeHtml(note)}</span>` : ''}
                </div>
            `;
        }

        let currentCareerBadgesMode = 'alltime';
        function setCareerBadgesMode(mode) {
            currentCareerBadgesMode = (mode === 'seasonal') ? 'seasonal' : 'alltime';
            renderBadgesGallery();
        }

        function buildSharedBadgesContext(stateObj, yearKey) {
            const ctx = {
                state: stateObj,
                yearKey: String(yearKey || 'all'),
                seasonAwards: calculateSeasonSpecialAwards(stateObj),
                allStreaks: (typeof getAllPlayersStreaks === 'function') ? getAllPlayersStreaks(stateObj) : {}
            };
            if (ctx.yearKey === 'all') {
                ctx.yearStatesMap = {};
                ctx.yearCtxMap = {};
                getAvailableRankingYears(stateObj, false).forEach(yr => {
                    const yState = buildFilteredStateForYear(yr, stateObj);
                    ctx.yearStatesMap[yr] = yState;
                    ctx.yearCtxMap[yr] = {
                        state: yState,
                        yearKey: yr,
                        seasonAwards: calculateSeasonSpecialAwards(yState),
                        allStreaks: (typeof getAllPlayersStreaks === 'function') ? getAllPlayersStreaks(yState) : {}
                    };
                });
            }
            return ctx;
        }

        function renderBadgesGallery(stateObj = getHofFilteredState()) {
            const container = document.getElementById('hofSubtabContainer-badges');
            if (!container) return;

            const allPlayers = stateObj.all_players || [];
            const activeYearKey = getHofActiveYearKey(AppState);
            const isCareerMode = (activeYearKey === 'all');
            const is2027Rules = isSeason2027BadgeRuleYear(activeYearKey);
            const periodLabel = getHofPeriodBadgeText();

            const seasonalDefs = getBadgeDefinitionsForYear(activeYearKey);
            const milestoneDefs = isCareerMode ? CAREER_MILESTONE_BADGES_DEFINITIONS : [];
            const allCatalogDefs = [...milestoneDefs, ...seasonalDefs];

            const sharedBadgesCtx = buildSharedBadgesContext(stateObj, activeYearKey);
            const playerBadgesMap = {};
            const badgeHoldersMap = {};
            allCatalogDefs.forEach(def => { badgeHoldersMap[def.id] = []; });

            allPlayers.forEach(p => {
                const res = calculatePlayerBadges(p, sharedBadgesCtx);
                playerBadgesMap[p] = res.badges;
                res.badges.forEach(b => {
                    if (badgeHoldersMap[b.id]) {
                        badgeHoldersMap[b.id].push({ name: p, seasonTag: b.seasonTag || '', count: b.count || 1 });
                    }
                });
            });

            let totalBadgesUnlocked = 0;
            allCatalogDefs.forEach(def => { totalBadgesUnlocked += (badgeHoldersMap[def.id] || []).length; });

            const collectors = allPlayers
                .map(p => ({ name: p, count: playerBadgesMap[p]?.length || 0 }))
                .filter(c => c.count > 0)
                .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'pl'));
            const topCollector = collectors.length > 0 ? collectors[0] : null;

            let rarestBadgeDef = allCatalogDefs[0];
            const badgesWithHolders = allCatalogDefs.filter(d => (badgeHoldersMap[d.id] || []).length > 0);
            if (badgesWithHolders.length > 0) {
                badgesWithHolders.sort((a, b) => badgeHoldersMap[a.id].length - badgeHoldersMap[b.id].length);
                rarestBadgeDef = badgesWithHolders[0];
            }
            const rarestCount = rarestBadgeDef ? (badgeHoldersMap[rarestBadgeDef.id]?.length || 0) : 0;

            let topCollectorsHtml = '';
            if (collectors.length >= 3) {
                const podiumEntries = collectors.slice(0, 3).map(c => ({
                    name: c.name,
                    count: c.count,
                    unitWord: pluralizeBadges(c.count).replace(/^\d+\s*/, ''),
                    secondaryHtml: ''
                }));
                topCollectorsHtml = `
                    <div class="gablota-badge-card border border-slate-800/90 rounded-2xl p-3 sm:p-3.5 space-y-2.5">
                        <div class="flex items-center justify-between gap-2">
                            <span class="text-xs font-black text-amber-300 uppercase tracking-wider flex items-center gap-1.5"><span>👑</span> TOP Kolekcjonerzy</span>
                            <span class="text-[10px] text-slate-500 font-semibold font-mono shrink-0">TOP 3</span>
                        </div>
                        <div id="badgesPodiumContainer" class="grid grid-cols-3 gap-1.5 sm:gap-3 items-end pt-1">${renderTop3PodiumHtml(podiumEntries)}</div>
                    </div>
                `;
            }

            const renderBadgeCard = (def) => {
                const holders = badgeHoldersMap[def.id] || [];
                const holdersCount = holders.length;
                const iHaveIt = Boolean(loggedPlayer && holders.some(h => h.name === loggedPlayer));
                const holdersWord = holdersCount === 1 ? 'osoba' : (holdersCount >= 2 && holdersCount <= 4 ? 'osoby' : 'osób');
                const tierStyle = getStandardBadgeTierStyle(def);

                return `
                    <div class="gablota-badge-card border ${tierStyle.borderClass} rounded-2xl p-3.5 sm:p-4 shadow-lg space-y-2.5 transition-all">
                        <div class="flex items-start justify-between gap-2">
                            <div class="flex items-start gap-2.5 min-w-0 flex-1">
                                <div class="gablota-icon-box w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-slate-950/80 border border-slate-800/80 flex items-center justify-center text-xl sm:text-2xl shrink-0 shadow-inner mt-0.5">${def.icon}</div>
                                <div class="min-w-0 flex-1">
                                    <div class="flex items-center gap-1.5 flex-wrap">
                                        <strong class="text-white text-xs sm:text-sm font-black leading-tight whitespace-normal break-words">${escapeHtml(def.name)}</strong>
                                        <span class="text-[8.5px] uppercase font-black px-1.5 py-0.5 rounded-full border shrink-0 ${tierStyle.badgePillClass}">${escapeHtml(def.tierLabel)}</span>
                                        ${iHaveIt ? '<span class="text-[8.5px] font-black px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shrink-0">✓ Masz</span>' : ''}
                                    </div>
                                    <p class="text-[11px] text-slate-300 font-medium leading-snug mt-1 whitespace-normal break-words">${escapeHtml(def.desc)}</p>
                                </div>
                            </div>
                            <span class="shrink-0 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-slate-950/80 border border-slate-800 whitespace-nowrap ${holdersCount > 0 ? 'text-amber-300 border-amber-900/60' : 'text-slate-500'}">
                                ${holdersCount} ${holdersWord}
                            </span>
                        </div>

                        ${holdersCount > 0 ? `
                            <div class="pt-2 border-t border-slate-800/60">
                                <div class="flex flex-wrap items-center gap-1.5">
                                    ${holders.map(h => {
                                        const isMe = (h.name === loggedPlayer);
                                        return `
                                            <button type="button" onclick="openPlayerCardModal(${toInlineArgument(h.name)}, ${toInlineArgument(activeYearKey)})" class="inline-flex items-center gap-1.5 px-2 py-1 rounded-xl ${isMe ? 'bg-emerald-950/70 border-emerald-600/60 text-emerald-200' : 'bg-slate-950/90 hover:bg-slate-800 border-slate-800/90 hover:border-slate-600 text-white'} border text-xs font-bold transition active:scale-95 shadow-sm group max-w-full text-left cursor-pointer">
                                                <span class="shrink-0">${getPlayerAvatarHtml(h.name, 'xs')}</span>
                                                <span class="whitespace-normal break-words leading-tight group-hover:text-emerald-300">${escapeHtml(h.name)}</span>
                                                ${h.seasonTag ? `<span class="text-[9px] font-mono font-black px-1 py-0.5 rounded bg-amber-950/80 text-amber-300 border border-amber-800/60 shrink-0 whitespace-nowrap">${escapeHtml(h.seasonTag)}</span>` : ''}
                                            </button>
                                        `;
                                    }).join('')}
                                </div>
                            </div>
                        ` : `
                            <div class="flex items-center gap-2 pt-2 border-t border-amber-900/30 text-[11px] text-amber-300/90 font-medium">
                                <span class="text-sm shrink-0">🔒</span>
                                <span class="leading-tight">${is2027Rules ? 'Czeka na pierwszego zdobywcę w nowym sezonie.' : 'Jeszcze nikt nie odblokował tej odznaki.'}</span>
                            </div>
                        `}
                    </div>
                `;
            };

            const showingAllTimeCards = isCareerMode && currentCareerBadgesMode === 'alltime';
            const careerModeSwitchHtml = isCareerMode ? `
                <div class="grid grid-cols-2 gap-1.5 bg-slate-900/90 border border-slate-800/80 p-1 rounded-2xl text-xs font-bold shadow-sm">
                    <button type="button" onclick="setCareerBadgesMode('alltime')" class="py-2 px-2 rounded-xl transition active:scale-95 whitespace-nowrap cursor-pointer ${showingAllTimeCards ? 'hof-adv-tab-active bg-emerald-500 text-slate-950 font-black shadow-sm' : 'text-slate-400 hover:text-white'}">🏛️ All-Time (${milestoneDefs.length})</button>
                    <button type="button" onclick="setCareerBadgesMode('seasonal')" class="py-2 px-2 rounded-xl transition active:scale-95 whitespace-nowrap cursor-pointer ${!showingAllTimeCards ? 'hof-adv-tab-active bg-emerald-500 text-slate-950 font-black shadow-sm' : 'text-slate-400 hover:text-white'}">🏅 Z Sezonów (${seasonalDefs.length})</button>
                </div>
            ` : '';

            const cardsToRenderHtml = showingAllTimeCards
                ? `<p class="text-[11px] text-slate-400 px-1 leading-snug">Stałe kamienie milowe całej kariery — nigdy się nie resetują.</p><div class="grid grid-cols-1 sm:grid-cols-2 gap-3">${milestoneDefs.map(renderBadgeCard).join('')}</div>`
                : `<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">${seasonalDefs.map(renderBadgeCard).join('')}</div>`;

            const subtitleText = isCareerMode
                ? `${milestoneDefs.length} stałych All-Time + historia sezonów`
                : `${seasonalDefs.length} odznak sezonu ${activeYearKey}${is2027Rules ? ' (progi 2×/tydz.)' : ''}`;

            container.innerHTML = `
                <div class="space-y-3.5">
                    <div class="bg-gradient-to-br from-slate-900 via-amber-950/20 to-slate-950 border border-amber-800/40 rounded-3xl p-3.5 sm:p-5 shadow-xl space-y-3.5">
                        <div class="flex items-start justify-between border-b border-amber-900/30 pb-3 gap-2">
                            <div class="flex items-center gap-2.5 min-w-0">
                                <div class="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-lg sm:text-xl shrink-0 shadow-sm">🏅</div>
                                <div class="min-w-0">
                                    <h3 class="font-black text-sm sm:text-base text-white tracking-wide leading-tight">Gablota Odznak</h3>
                                    <p class="text-[10.5px] text-slate-400 leading-snug mt-0.5">${escapeHtml(subtitleText)}</p>
                                </div>
                            </div>
                            <span class="text-[9.5px] sm:text-[10px] text-amber-400/90 font-bold font-mono bg-amber-950/60 border border-amber-800/50 px-2 py-0.5 rounded-full shrink-0 whitespace-nowrap">${escapeHtml(periodLabel)}</span>
                        </div>

                        <div class="grid grid-cols-3 gap-1.5 sm:gap-2 text-center">
                            <div class="bg-slate-950/80 border border-slate-800/90 rounded-2xl p-2 sm:p-2.5 flex flex-col justify-between">
                                <span class="text-[9px] sm:text-[10px] text-slate-400 font-semibold block leading-tight">Zdobyte</span>
                                <span class="text-base sm:text-xl font-black text-amber-400 font-mono my-0.5">${totalBadgesUnlocked}</span>
                                <span class="text-[9px] text-slate-500 block leading-tight">łącznie</span>
                            </div>
                            <div class="bg-slate-950/80 border border-slate-800/90 rounded-2xl p-2 sm:p-2.5 flex flex-col justify-between min-w-0">
                                <span class="text-[9px] sm:text-[10px] text-slate-400 font-semibold block leading-tight">Najrzadsza</span>
                                <span class="text-[9.5px] sm:text-xs font-black text-purple-300 block my-0.5 leading-tight whitespace-normal break-words">${rarestBadgeDef ? `${rarestBadgeDef.icon} ${escapeHtml(rarestBadgeDef.name)}` : '-'}</span>
                                <span class="text-[9px] text-purple-400/80 font-bold block font-mono">${rarestCount} os.</span>
                            </div>
                            <div ${topCollector ? `onclick="openPlayerCardModal(${toInlineArgument(topCollector.name)}, ${toInlineArgument(activeYearKey)})"` : ''} class="bg-slate-950/80 border border-slate-800/90 ${topCollector ? 'cursor-pointer hover:border-emerald-500/50 active:scale-95 transition' : ''} rounded-2xl p-2 sm:p-2.5 flex flex-col justify-between min-w-0">
                                <span class="text-[9px] sm:text-[10px] text-slate-400 font-semibold block leading-tight">Lider</span>
                                <span class="text-[10px] sm:text-xs font-black text-emerald-300 block my-0.5 leading-tight whitespace-normal break-words">${topCollector ? escapeHtml(topCollector.name.split(' ')[0]) : '-'}</span>
                                <span class="text-[9px] text-emerald-400 font-bold block font-mono">${topCollector ? pluralizeBadges(topCollector.count) : '0 odznak'}</span>
                            </div>
                        </div>

                        ${topCollectorsHtml}
                    </div>
                    ${careerModeSwitchHtml}
                    ${cardsToRenderHtml}
                </div>
            `;
        }

        function renderHallOfFameTable(stateObj = getHofFilteredState()) {
            const thead = document.getElementById('hallOfFameTableHead');
            const tbody = document.getElementById('hallOfFameTableBody');
            if (!tbody) return;

            const todayStr = getLocalDateKey();
            const isPlayed = m => isMatchHeld(m, todayStr);
            const sortedMonths = getSortedMonths(stateObj);
            const monthsWithPlayed = sortedMonths.filter(mName => (stateObj.months[mName]?.matches || []).some(isPlayed));
            const activeMonthList = monthsWithPlayed.length > 0 ? monthsWithPlayed : sortedMonths;
            const totalHeldInPeriod = sortedMonths.reduce((acc, mName) => acc + (stateObj.months[mName]?.matches || []).filter(isPlayed).length, 0);

            const hasBaseGames = Object.values(stateObj.base_games || {}).some(v => Number(v) > 0);
            const earlierMonths = activeMonthList.length > 4 ? activeMonthList.slice(0, -4) : [];
            const recentMonths = activeMonthList.slice(-4);

            const titleEl = document.getElementById('hofRankingTitle');
            const metaEl = document.getElementById('hofRankingMeta');
            const periodBadgeEl = document.getElementById('hofRankingPeriodBadge');
            if (titleEl) titleEl.innerText = 'Hall of Fame';
            if (metaEl) metaEl.innerText = totalHeldInPeriod > 0 ? `${pluralizeMatches(totalHeldInPeriod)} • Kliknij gracza po profil` : 'Brak rozegranych meczów w okresie';
            if (periodBadgeEl) periodBadgeEl.innerText = getHofPeriodBadgeText();

            if (thead) {
                thead.innerHTML = `
                    <tr>
                        <th class="py-2.5 px-1.5 text-center w-7 sm:w-8">#</th>
                        <th class="py-2.5 px-2 text-left">Zawodnik</th>
                        <th class="py-2.5 px-1 text-center w-16 sm:w-24">Bilans</th>
                        ${hasBaseGames ? '<th class="hidden sm:table-cell py-2.5 px-1.5 text-center">Baza</th>' : ''}
                        ${earlierMonths.length > 0 ? `<th class="hidden sm:table-cell py-2.5 px-1.5 text-center">Wcześn.</th>` : ''}
                        ${recentMonths.map((mName, idx) => {
                            const isLast = idx === recentMonths.length - 1;
                            return `<th class="hidden sm:table-cell py-2.5 px-1.5 text-center ${isLast ? 'text-cyan-300 font-black' : ''}" title="${escapeHtml(getMonthDisplayLabel(mName, stateObj))}">${escapeHtml(getMonthShortColLabel(mName, stateObj))}</th>`;
                        }).join('')}
                        <th class="py-2.5 px-1.5 text-right font-extrabold text-emerald-400 w-11 sm:w-16">Mecze</th>
                    </tr>
                `;
            }

            const scores = (stateObj.all_players || []).map(p => {
                const base = (stateObj.base_games && stateObj.base_games[p]) || 0;
                const monthCounts = {};
                let periodGames = 0;
                sortedMonths.forEach(mName => {
                    const cnt = (stateObj.months[mName]?.matches || []).filter(m => isPlayed(m) && getMatchPlayingSquad(m).includes(p)).length;
                    monthCounts[mName] = cnt;
                    periodGames += cnt;
                });
                const earlierCount = earlierMonths.reduce((acc, mName) => acc + (monthCounts[mName] || 0), 0);
                const total = base + periodGames;
                const career = calculatePlayerCareerOutcomes(p, null, stateObj);
                return { name: p, base, earlierCount, monthCounts, total, form: career.recent, totalWins: career.totalWins, totalLosses: career.totalLosses };
            });
            scores.sort((a, b) => b.total - a.total || b.totalWins - a.totalWins || a.name.localeCompare(b.name, 'pl'));

            const podiumEl = document.getElementById('hallOfFamePodiumContainer');
            if (podiumEl) {
                const activeScores = scores.filter(s => s.total > 0);
                if (activeScores.length >= 3) {
                    const podiumEntries = activeScores.slice(0, 3).map(s => ({
                        name: s.name,
                        count: s.total,
                        unitWord: pluralizeMatches(s.total).replace(/^\d+\s*/, ''),
                        secondaryHtml: `<span class="text-[8.5px] sm:text-[9.5px] font-mono text-slate-400"><span class="text-emerald-400 font-bold">${s.totalWins}W</span>–<span class="text-rose-400 font-bold">${s.totalLosses}L</span></span>`
                    }));
                    podiumEl.innerHTML = renderTop3PodiumHtml(podiumEntries);
                    podiumEl.classList.remove('hidden');
                } else {
                    podiumEl.innerHTML = '';
                    podiumEl.classList.add('hidden');
                }
            }

            const activeHofYear = getHofActiveYearKey(AppState);
            const hofSharedCtx = buildSharedBadgesContext(stateObj, activeHofYear);
            const allStreaks = hofSharedCtx.allStreaks || {};
            const totalCols = 4 + (hasBaseGames ? 1 : 0) + (earlierMonths.length > 0 ? 1 : 0) + recentMonths.length;

            if (scores.length === 0 || (totalHeldInPeriod === 0 && !hasBaseGames)) {
                const availYears = getAvailableRankingYears(AppState);
                const isNew2027 = isSeason2027BadgeRuleYear(activeHofYear);
                tbody.innerHTML = `
                    <tr>
                        <td colspan="${totalCols}" class="py-6 px-4 text-center text-xs text-slate-400 space-y-2">
                            <span class="text-xl block mb-1">${isNew2027 ? '🎉' : '📅'}</span>
                            <p>${isNew2027
                                ? `Nowy <strong class="text-white">${escapeHtml(getHofPeriodBadgeText())}</strong> czeka na pierwszą gierkę!`
                                : `Brak rozegranych spotkań w okresie <strong class="text-white">${escapeHtml(getHofPeriodBadgeText())}</strong>.`}</p>
                            <div class="flex flex-wrap items-center justify-center gap-2 pt-1">
                                ${isNew2027 ? `
                                    <button type="button" onclick="setHallOfFameSubtab('badges')" class="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 font-bold text-[11px] transition active:scale-95 cursor-pointer">🏅 Zobacz 23 odznaki ${escapeHtml(activeHofYear)}</button>
                                ` : ''}
                                ${activeHofYear !== '2026' && availYears.includes('2026') ? `
                                    <button type="button" onclick="setHallOfFameYearFilter('2026')" class="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-amber-300 font-bold text-[11px] transition active:scale-95 cursor-pointer">🏆 Zobacz ranking 2026 ➔</button>
                                ` : ''}
                            </div>
                        </td>
                    </tr>
                `;
                return;
            }

            tbody.innerHTML = scores.map((s, idx) => {
                let rank = `${idx + 1}`;
                if (s.total > 0) {
                    if (idx === 0) rank = '🥇';
                    else if (idx === 1) rank = '🥈';
                    else if (idx === 2) rank = '🥉';
                }
                const isMe = (s.name === loggedPlayer);
                const formHtml = (s.form.length || s.totalWins > 0 || s.totalLosses > 0) ? `
                    <div class="flex flex-col items-center justify-center">
                        <div class="hidden sm:flex items-center gap-0.5">
                            ${s.form.map(o => `<span class="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full flex items-center justify-center text-[6px] sm:text-[7px] font-black shadow-sm shrink-0" style="background-color: ${o === 'W' ? '#10b981' : '#ef4444'} !important; color: ${o === 'W' ? '#022c22' : '#ffffff'} !important;">${o}</span>`).join('')}
                        </div>
                        <span class="text-[9.5px] sm:text-[10px] font-mono font-bold sm:mt-0.5 whitespace-nowrap bg-slate-950/80 sm:bg-transparent px-1.5 py-0.5 sm:p-0 rounded-md border border-slate-800/80 sm:border-0">
                            <span class="text-emerald-400 font-black">${s.totalWins}W</span><span class="text-slate-600 sm:text-slate-500">–</span><span class="text-rose-400 font-black">${s.totalLosses}L</span>
                        </span>
                    </div>
                ` : `<span class="text-slate-500 font-mono text-[9.5px]">-</span>`;

                const pStreak = (allStreaks[s.name]?.current) || 0;
                const streakBadge = pStreak >= 2 ? `<span class="inline-flex items-center gap-0.5 px-1 py-0.5 rounded text-[8.5px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30 shrink-0">🔥 ${pStreak}</span>` : '';
                const posMicro = getPlayerPositionsMicroBadgesHtml(s.name, 1, true);
                const badgesHtml = getPlayerBadgesHtml(s.name, 6, hofSharedCtx);

                return `
                    <tr onclick="openPlayerCardModal(${toInlineArgument(s.name)}, ${toInlineArgument(activeHofYear)})" class="hover:bg-slate-800/60 cursor-pointer transition ${isMe ? 'bg-emerald-950/25' : ''} ${s.total === 0 ? 'opacity-60' : ''}">
                        <td class="py-2.5 px-1.5 text-center font-bold font-mono text-slate-400 text-xs">${rank}</td>
                        <td class="py-2.5 px-2 font-semibold text-white min-w-0">
                            <div class="flex items-center gap-2 min-w-0">
                                <span class="shrink-0">${getPlayerAvatarHtml(s.name, 'xs')}</span>
                                <div class="min-w-0 flex-1 leading-tight">
                                    <div class="flex flex-wrap items-center gap-x-1 gap-y-0.5 min-w-0">
                                        <span class="${isMe ? 'text-emerald-300 font-bold' : 'text-slate-100 font-semibold'} text-xs whitespace-normal break-words leading-tight">${formatPlayerNameHtml(s.name)}</span>
                                        ${isMe ? '<span class="text-[8.5px] font-black bg-emerald-950 text-emerald-300 border border-emerald-800/80 px-1 py-0.5 rounded shrink-0 leading-none">TY</span>' : ''}
                                        ${posMicro}
                                        ${streakBadge}
                                    </div>
                                    ${badgesHtml ? `<div class="flex flex-wrap items-center gap-1 text-[11px] mt-0.5 opacity-95">${badgesHtml}</div>` : ''}
                                </div>
                            </div>
                        </td>
                        <td class="py-2.5 px-1 text-center shrink-0 w-16 sm:w-24">${formHtml}</td>
                        ${hasBaseGames ? `<td class="hidden sm:table-cell py-2.5 px-1.5 text-center font-mono text-slate-400">${s.base > 0 ? s.base : '<span class="text-slate-600 font-normal">-</span>'}</td>` : ''}
                        ${earlierMonths.length > 0 ? `<td class="hidden sm:table-cell py-2.5 px-1.5 text-center font-mono text-slate-400">${s.earlierCount > 0 ? s.earlierCount : '<span class="text-slate-600 font-normal">-</span>'}</td>` : ''}
                        ${recentMonths.map((mName, mIdx) => {
                            const cnt = s.monthCounts[mName] || 0;
                            const isLast = mIdx === recentMonths.length - 1;
                            return `<td class="hidden sm:table-cell py-2.5 px-1.5 text-center font-mono ${isLast ? 'font-bold text-cyan-300' : 'text-slate-300'}">${cnt > 0 ? cnt : '<span class="text-slate-600 font-normal">-</span>'}</td>`;
                        }).join('')}
                        <td class="py-2.5 px-1.5 text-right font-mono font-extrabold text-emerald-400 text-xs sm:text-sm shrink-0 w-11 sm:w-16">${s.total}</td>
                    </tr>
                `;
            }).join('');
        }

        function renderHallOfFame() {
            renderHallOfFameYearFilterBar();
            setHallOfFameSubtab(currentHofSubtab);
        }

        let currentProfileSubtab = 'stats';
        function setProfileSubtab(subtab) {
            currentProfileSubtab = subtab;
            ['stats', 'chronicle', 'settings', 'admin'].forEach(t => {
                const btn = document.getElementById(`profileSubtabBtn-${t}`);
                const container = document.getElementById(`profileSubtabContainer-${t}`);
                const isActive = (t === subtab);
                if (container) container.classList.toggle('hidden', !isActive);
                if (btn) {
                    btn.className = isActive
                        ? "profile-subtab-active py-2 px-1 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-black shadow-md flex items-center justify-center gap-1 transition-all duration-150 active:scale-95 text-[11px] sm:text-xs whitespace-nowrap min-w-0 shrink-0"
                        : "py-2 px-1 rounded-xl text-slate-400 hover:text-white font-extrabold flex items-center justify-center gap-1 transition-all duration-150 active:scale-95 text-[11px] sm:text-xs whitespace-nowrap min-w-0 shrink-0";
                }
            });
        }

        function renderPersonalSettingsCardsHtml(playerName, activeThemeInfo, isAdminView = false) {
            const title = isAdminView ? 'Moje konto' : 'Ustawienia konta';
            const myPositionsHtml = getPlayerPositionsBadgesHtml(playerName);
            return `
                <div class="bg-slate-900/90 border border-slate-800/80 rounded-3xl p-4 sm:p-5 shadow-xl space-y-3">
                    <div class="flex items-center justify-between border-b border-slate-800/70 pb-2.5 gap-2">
                        <div class="flex items-center gap-2 min-w-0">
                            <span class="text-lg shrink-0">⚙️</span>
                            <h3 class="font-black text-xs sm:text-sm text-white uppercase tracking-wider leading-tight">${title}</h3>
                        </div>
                        <span class="text-[10px] font-bold text-slate-400 whitespace-nowrap shrink-0">Pozycje, motyw, PIN</span>
                    </div>

                    <!-- Moje Pozycje na boisku (schludna karta z edycją) -->
                    <div class="bg-slate-950/80 border border-slate-800/90 rounded-2xl p-3 flex items-center justify-between gap-2 flex-wrap">
                        <div class="min-w-0 space-y-1">
                            <span class="text-[10.5px] font-bold text-slate-400 block">🏐 Moje pozycje na boisku:</span>
                            <div class="flex flex-wrap items-center gap-1">${myPositionsHtml}</div>
                        </div>
                        <button type="button" onclick="openPlayerPositionEditModal(${toInlineArgument(playerName)})" class="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-white transition active:scale-95 shrink-0 whitespace-nowrap cursor-pointer">
                            ✏️ Zmień
                        </button>
                    </div>

                    <div class="grid grid-cols-2 gap-2 text-xs">
                        <button type="button" onclick="openThemePickerModal()" class="profile-setting-tile text-left bg-slate-950/80 hover:bg-slate-900 border border-slate-800/90 hover:border-slate-700 rounded-2xl p-2.5 sm:p-3 flex flex-col justify-between gap-2 cursor-pointer transition active:scale-95 shadow-sm group">
                            <div class="flex items-center justify-between gap-1 text-slate-400 text-[10px] font-bold w-full">
                                <span class="flex items-center gap-1 text-white"><span>🎨</span> Motyw</span>
                                <span class="text-slate-500 group-hover:text-amber-400 transition shrink-0">➔</span>
                            </div>
                            <div class="min-w-0 w-full">
                                <strong class="text-white text-xs leading-tight flex items-center gap-1 min-w-0">
                                    <span class="profile-theme-display-icon shrink-0">${activeThemeInfo.icon}</span>
                                    <span class="profile-theme-display-name whitespace-normal break-words leading-tight">${escapeHtml(activeThemeInfo.name)}</span>
                                </strong>
                                <span class="text-[9.5px] text-slate-500 block mt-0.5 leading-tight">Wygląd apki</span>
                            </div>
                        </button>

                        <button type="button" onclick="openAvatarPickerModal()" class="profile-setting-tile text-left bg-slate-950/80 hover:bg-slate-900 border border-slate-800/90 hover:border-slate-700 rounded-2xl p-2.5 sm:p-3 flex flex-col justify-between gap-2 cursor-pointer transition active:scale-95 shadow-sm group">
                            <div class="flex items-center justify-between gap-1 text-slate-400 text-[10px] font-bold w-full">
                                <span class="flex items-center gap-1 text-white"><span>📷</span> Awatar</span>
                                <span class="text-slate-500 group-hover:text-emerald-400 transition shrink-0">➔</span>
                            </div>
                            <div class="flex items-center gap-2 min-w-0 w-full">
                                <div class="shrink-0">${getPlayerAvatarHtml(playerName, 'xs')}</div>
                                <div class="min-w-0">
                                    <strong class="text-white text-xs block leading-tight">Zmień zdjęcie</strong>
                                    <span class="text-[9.5px] text-slate-500 block leading-tight mt-0.5">Boisko i ranking</span>
                                </div>
                            </div>
                        </button>

                        <button type="button" onclick="changeMyPinPrompt()" class="profile-setting-tile text-left bg-slate-950/80 hover:bg-slate-900 border border-slate-800/90 hover:border-slate-700 rounded-2xl p-2.5 sm:p-3 flex flex-col justify-between gap-2 cursor-pointer transition active:scale-95 shadow-sm group">
                            <div class="flex items-center justify-between gap-1 text-slate-400 text-[10px] font-bold w-full">
                                <span class="flex items-center gap-1 text-white"><span>🔑</span> Kod PIN</span>
                                <span class="text-slate-500 group-hover:text-indigo-300 transition shrink-0">➔</span>
                            </div>
                            <div class="min-w-0 w-full">
                                <strong class="text-white text-xs block leading-tight">Zmień PIN</strong>
                                <span class="text-[9.5px] text-slate-500 block mt-0.5 leading-tight">4–6 cyfr</span>
                            </div>
                        </button>

                        <button type="button" onclick="changeMyPlayerNamePrompt()" class="profile-setting-tile text-left bg-slate-950/80 hover:bg-slate-900 border border-slate-800/90 hover:border-slate-700 rounded-2xl p-2.5 sm:p-3 flex flex-col justify-between gap-2 cursor-pointer transition active:scale-95 shadow-sm group">
                            <div class="flex items-center justify-between gap-1 text-slate-400 text-[10px] font-bold w-full">
                                <span class="flex items-center gap-1 text-white"><span>✏️</span> Imię</span>
                                <span class="text-slate-500 group-hover:text-indigo-300 transition shrink-0">➔</span>
                            </div>
                            <div class="min-w-0 w-full">
                                <strong class="text-white text-xs block whitespace-normal break-words leading-tight">${escapeHtml(playerName)}</strong>
                                <span class="text-[9.5px] text-slate-500 block mt-0.5 leading-tight">Zmień podpis</span>
                            </div>
                        </button>
                    </div>
                </div>
            `;
        }
