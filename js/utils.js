        // ================= UTILITIES, TIMEZONE, POSITIONS & SCHEDULE (AKS LAUROWA) =================
        function escapeHtml(str) {
            if (str == null) return '';
            return String(str)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');
        }

        function stripUndefinedForFirebase(obj) {
            try {
                return JSON.parse(JSON.stringify(obj));
            } catch (e) {
                return obj;
            }
        }

        function formatPlayerNameHtml(name) {
            if (!name) return '';
            const raw = String(name).trim();
            const match = raw.match(/^(.*?)\s*(\(.*?\))$/);
            if (match) {
                const mainName = escapeHtml(match[1].trim());
                const note = escapeHtml(match[2].trim());
                return `<span class="player-name-main">${mainName}</span> <span class="player-name-note text-[10px] opacity-75 font-medium inline-block whitespace-normal break-words">${note}</span>`;
            }
            return escapeHtml(raw);
        }

        function formatFirstAndLastInitial(firstName, lastName) {
            if (!lastName) return firstName;
            const ln = lastName.trim();
            const lower = ln.toLowerCase();
            const digraphs = ['cz', 'ch', 'sz', 'rz', 'dz'];
            for (const d of digraphs) {
                if (lower.startsWith(d)) {
                    return `${firstName} ${ln.substring(0, 2)}.`;
                }
            }
            return `${firstName} ${ln.charAt(0).toUpperCase()}.`;
        }

        function getCourtPlayerLabel(name) {
            if (!name) return '';
            const clean = String(name).trim();
            const parenMatch = clean.match(/^(.*?)\s*\((.*?)\)$/);
            if (parenMatch) {
                const mainName = parenMatch[1].trim();
                const note = parenMatch[2].trim();
                const parts = mainName.split(/\s+/);
                if (parts.length > 1) {
                    return formatFirstAndLastInitial(parts[0], parts[1]);
                }
                if (note.toLowerCase().startsWith('od ')) {
                    const fromParts = note.substring(3).trim().split(/\s+/);
                    const initial = fromParts[0] ? fromParts[0].charAt(0).toUpperCase() : '';
                    return `${parts[0]} (${initial}.)`;
                }
                return parts[0];
            }
            const parts = clean.split(/\s+/);
            if (parts.length === 1) return parts[0];
            return formatFirstAndLastInitial(parts[0], parts[1]);
        }

        function getShortUniquePlayerLabel(playerName, contextList = []) {
            const clean = String(playerName || '').trim();
            if (!clean) return '';
            const parts = clean.split(/\s+/);
            const first = parts[0];
            const firstLow = first.toLowerCase();
            const hasDup = (contextList || []).some(other => {
                if (!other || other === clean) return false;
                const oFirst = String(other).trim().split(/\s+/)[0] || '';
                return oFirst.toLowerCase() === firstLow;
            });
            if (!hasDup || parts.length < 2) return first;
            const secondClean = parts[1].replace(/[()]/g, '');
            const init1 = secondClean.slice(0, 1).toUpperCase();
            const hasInitDup = (contextList || []).some(other => {
                if (!other || other === clean) return false;
                const op = String(other).trim().split(/\s+/);
                if ((op[0] || '').toLowerCase() !== firstLow) return false;
                const oSec = (op[1] || '').replace(/[()]/g, '');
                return oSec.slice(0, 1).toUpperCase() === init1;
            });
            return hasInitDup ? `${first} ${secondClean.slice(0, 2)}.` : `${first} ${init1}.`;
        }

        function toInlineArgument(value) {
            return escapeHtml(JSON.stringify(String(value ?? '')));
        }

        function normalizePlayerName(value) {
            return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, 80);
        }

        // ================= ELEGANCKIE POZYCJE SIATKARSKIE =================
        function getPlayerPositions(playerName) {
            if (!playerName || !AppState.player_positions) return ['UNI'];
            const val = AppState.player_positions[playerName];
            if (Array.isArray(val) && val.length > 0) {
                const valid = val.map(s => String(s).trim().toUpperCase()).filter(s => VOLLEYBALL_POSITIONS[s]);
                if (valid.length > 0) return valid;
            }
            if (typeof val === 'string' && val.trim()) {
                const parts = val.split(',').map(s => s.trim().toUpperCase()).filter(s => VOLLEYBALL_POSITIONS[s]);
                if (parts.length > 0) return parts;
            }
            return ['UNI'];
        }

        // Kompaktowe, schludne mikro-pigułki na listy (bez zaśmiecania emoji!)
        function getPlayerPositionsMicroBadgesHtml(playerName, maxShow = 2, hideDefaultUni = false) {
            const positions = getPlayerPositions(playerName);
            if (!positions || !positions.length) return '';
            if (hideDefaultUni && positions.length === 1 && positions[0] === 'UNI') return '';

            const visible = positions.slice(0, maxShow);
            const hidden = positions.slice(maxShow);

            let html = visible.map(code => {
                const def = VOLLEYBALL_POSITIONS[code] || VOLLEYBALL_POSITIONS['UNI'];
                return `<span class="pos-pill pos-pill-micro ${def.cssClass}" title="${escapeHtml(def.name)}">${escapeHtml(def.short)}</span>`;
            }).join('');

            if (hidden.length > 0) {
                const hiddenNames = hidden.map(c => VOLLEYBALL_POSITIONS[c]?.name || c).join(', ');
                html += `<span class="pos-pill pos-pill-micro pos-more" title="Pozostałe: ${escapeHtml(hiddenNames)}">+${hidden.length}</span>`;
            }
            return `<span class="pos-pill-group">${html}</span>`;
        }

        // Pełne, czytelne etykiety pozycji (Karta Gracza, Mój Profil)
        function getPlayerPositionsBadgesHtml(playerName) {
            const positions = getPlayerPositions(playerName);
            const pills = positions.map(code => {
                const def = VOLLEYBALL_POSITIONS[code] || VOLLEYBALL_POSITIONS['UNI'];
                return `<span class="pos-pill pos-pill-full ${def.cssClass}" title="${escapeHtml(def.name)} (${escapeHtml(def.short)})"><span>${escapeHtml(def.name)}</span><span class="pos-code">${escapeHtml(def.short)}</span></span>`;
            }).join('');
            return `<span class="pos-pill-group">${pills}</span>`;
        }

        function getSinglePositionBadgeHtml(roleKey, compact = true) {
            const def = VOLLEYBALL_POSITIONS[roleKey] || VOLLEYBALL_POSITIONS['UNI'];
            if (compact) {
                return `<span class="pos-pill pos-pill-micro ${def.cssClass}" title="${escapeHtml(def.name)}">${escapeHtml(def.short)}</span>`;
            }
            return `<span class="pos-pill pos-pill-full ${def.cssClass}" title="${escapeHtml(def.name)}">${escapeHtml(def.name)} <span class="pos-code">${escapeHtml(def.short)}</span></span>`;
        }

        // ================= PARSER WYNIKU I FINANSE =================
        function parseMatchOutcome(score) {
            if (!score) return null;
            let sDark = null;
            let sLight = null;
            if (typeof score === 'object' && score.dark !== undefined && score.light !== undefined) {
                sDark = parseInt(score.dark, 10);
                sLight = parseInt(score.light, 10);
            } else if (typeof score === 'string') {
                const m = score.match(/(\d+)\s*:\s*(\d+)/);
                if (m) {
                    sDark = parseInt(m[1], 10);
                    sLight = parseInt(m[2], 10);
                }
            }
            if (sDark === null || sLight === null || isNaN(sDark) || isNaN(sLight)) return null;
            const winner = sDark > sLight ? 'dark' : (sLight > sDark ? 'light' : null);
            const setsStr = `${sDark}:${sLight}`;
            return { sDark, sLight, winner, setsStr };
        }

        const BILLING_TOLERANCE = 0.05;
        const BILLING_KEY_PREFIX = '__bk__:';
        const RTDB_FORBIDDEN_KEY_RE = /[.#$\[\]\/\x00-\x1f\x7f]/;

        function roundMoney(val) {
            const num = Number(val);
            if (!Number.isFinite(num) || num === 0) return 0;
            const sign = num < 0 ? -1 : 1;
            const rounded = (Math.round(Math.abs(num) * 100 + 1e-8) / 100) * sign;
            return rounded === 0 ? 0 : rounded;
        }

        function getPerMatchPlayerFee(stateObj = AppState) {
            const raw = stateObj?.settings?.hallCost;
            if (raw === '' || raw === null || raw === undefined) return DEFAULT_SETTINGS.hallCost;
            const parsed = Number(raw);
            if (!Number.isFinite(parsed) || parsed < 0) return DEFAULT_SETTINGS.hallCost;
            // Jeśli w ustawieniach jest 20 (stawka od osoby), używamy tej stawki; gdyby wpisano starą kwotę hali > 120, trzymamy domyślne 20 zł
            if (parsed > 120) return DEFAULT_SETTINGS.hallCost;
            return roundMoney(parsed);
        }

        function getDefaultHallCost(stateObj = AppState) {
            return getPerMatchPlayerFee(stateObj);
        }

        function parseMoneyInput(rawValue) {
            if (typeof rawValue === 'number') {
                return (Number.isFinite(rawValue) && rawValue >= 0) ? roundMoney(rawValue) : null;
            }
            const normalized = String(rawValue ?? '').trim().replace(/\s+/g, '').replace(',', '.');
            if (normalized === '') return 0;
            const match = normalized.match(/^(\+?(?:\d+(?:\.\d+)?|\.\d+))(?:zł|zl|pln)?$/i);
            if (!match) return null;
            const num = Number(match[1]);
            if (!Number.isFinite(num) || num < 0) return null;
            return roundMoney(num);
        }

        function encodeBillingKey(playerName) {
            const raw = String(playerName ?? '');
            if (!raw) return '';
            if (!RTDB_FORBIDDEN_KEY_RE.test(raw) && !raw.startsWith(BILLING_KEY_PREFIX)) {
                return raw;
            }
            const encoded = raw.replace(/[%.#$\[\]\/\x00-\x1f\x7f]/g, (ch) =>
                '%' + ch.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')
            );
            return BILLING_KEY_PREFIX + encoded;
        }

        function decodeBillingKey(storageKey) {
            const raw = String(storageKey ?? '');
            if (!raw.startsWith(BILLING_KEY_PREFIX)) return raw;
            const body = raw.slice(BILLING_KEY_PREFIX.length);
            try {
                return decodeURIComponent(body);
            } catch (e) {
                return body.replace(/%([0-9A-Fa-f]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
            }
        }

        function setBillingPaidEntry(rozliczeniaObj, playerName, paidVal) {
            if (!rozliczeniaObj || typeof rozliczeniaObj !== 'object' || Array.isArray(rozliczeniaObj)) return;
            const normalizedName = String(playerName ?? '').trim();
            const encodedKey = encodeBillingKey(normalizedName);
            if (!encodedKey) return;
            Object.keys(rozliczeniaObj).forEach(rawKey => {
                if (rawKey !== encodedKey && decodeBillingKey(rawKey).trim() === normalizedName) {
                    delete rozliczeniaObj[rawKey];
                }
            });
            rozliczeniaObj[encodedKey] = { paid: roundMoney(Math.max(0, Number(paidVal) || 0)) };
        }

        function sanitizeRozliczeniaObject(rozliczeniaObj) {
            if (!rozliczeniaObj || typeof rozliczeniaObj !== 'object' || Array.isArray(rozliczeniaObj)) return {};
            Object.keys(rozliczeniaObj).forEach(rawKey => {
                if (RTDB_FORBIDDEN_KEY_RE.test(rawKey)) {
                    const entry = rozliczeniaObj[rawKey];
                    const normalizedName = decodeBillingKey(rawKey).trim();
                    const canonicalKey = encodeBillingKey(normalizedName);
                    delete rozliczeniaObj[rawKey];
                    if (canonicalKey && !Object.prototype.hasOwnProperty.call(rozliczeniaObj, canonicalKey)) {
                        const paidRaw = Number(entry?.paid);
                        rozliczeniaObj[canonicalKey] = {
                            paid: (Number.isFinite(paidRaw) && paidRaw > 0) ? roundMoney(paidRaw) : 0
                        };
                    }
                }
            });
            return rozliczeniaObj;
        }

        // ================= CZAS SERWEROWY (EUROPE/WARSAW) =================
        const LEAGUE_TIMEZONE = 'Europe/Warsaw';

        function getAuthoritativeNow() {
            return new Date(Date.now() + (Number(firebaseServerTimeOffset) || 0));
        }

        function getLeagueTimeZoneOffsetMs(utcMs) {
            try {
                const fmt = new Intl.DateTimeFormat('en-US', {
                    timeZone: LEAGUE_TIMEZONE,
                    year: 'numeric',
                    month: '2-digit',
                    day: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                    hourCycle: 'h23'
                });
                const parts = {};
                fmt.formatToParts(new Date(utcMs)).forEach(p => {
                    if (p.type !== 'literal') parts[p.type] = parseInt(p.value, 10);
                });
                const h = parts.hour === 24 ? 0 : parts.hour;
                const zonedAsUtc = Date.UTC(parts.year, parts.month - 1, parts.day, h, parts.minute, parts.second);
                if (isNaN(zonedAsUtc)) return null;
                return zonedAsUtc - Math.floor(utcMs / 1000) * 1000;
            } catch (e) {
                return null;
            }
        }

        function getLeagueTimestampMs(year, month, day, hour = 0, minute = 0, second = 0) {
            const targetWallUtc = Date.UTC(year, month - 1, day, hour, minute, second);
            const off1 = getLeagueTimeZoneOffsetMs(targetWallUtc);
            if (off1 === null) {
                return new Date(year, month - 1, day, hour, minute, second, 0).getTime();
            }
            const guess1 = targetWallUtc - off1;
            const off2 = getLeagueTimeZoneOffsetMs(guess1);
            if (off2 !== null && off2 !== off1) {
                return targetWallUtc - off2;
            }
            return guess1;
        }

        function getLocalDateKey(date = getAuthoritativeNow()) {
            try {
                const fmt = new Intl.DateTimeFormat('en-US', {
                    timeZone: LEAGUE_TIMEZONE,
                    year: 'numeric',
                    month: '2-digit',
                    day: '2-digit'
                });
                const parts = {};
                fmt.formatToParts(date).forEach(p => {
                    if (p.type !== 'literal') parts[p.type] = p.value;
                });
                if (parts.year && parts.month && parts.day) {
                    return `${parts.year}-${parts.month}-${parts.day}`;
                }
            } catch (e) {}
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');
            return `${year}-${month}-${day}`;
        }

        function isValidDateKey(value) {
            if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) return false;
            const [year, month, day] = value.split('-').map(Number);
            const parsed = new Date(year, month - 1, day);
            return parsed.getFullYear() === year && parsed.getMonth() === month - 1 && parsed.getDate() === day;
        }

        function getShortDayName(dateStr) {
            if (!isValidDateKey(dateStr)) return '';
            try {
                const [y, m, d] = dateStr.split('-').map(Number);
                const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
                const days = ['Nd', 'Pon', 'Wt', 'Śr', 'Czw', 'Pt', 'Sob'];
                return days[dt.getUTCDay()] || '';
            } catch (e) {
                return '';
            }
        }

        function getDayFullName(dateStr) {
            if (!isValidDateKey(dateStr)) return 'Mecz';
            try {
                const [y, m, d] = dateStr.split('-').map(Number);
                const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
                const days = ['Niedzielny', 'Poniedziałkowy', 'Wtorkowy', 'Środowy', 'Czwartkowy', 'Piątkowy', 'Sobotni'];
                return days[dt.getUTCDay()] || 'Mecz';
            } catch (e) {
                return 'Mecz';
            }
        }

        function isFemalePlayer(playerName) {
            if (!playerName) return false;
            if (AppState.player_genders && AppState.player_genders[playerName]) {
                return AppState.player_genders[playerName] === 'F';
            }
            const clean = String(playerName).trim();
            const firstName = clean.split(/[\s(]/)[0].toLowerCase();
            if (['kuba', 'barnaba', 'kosma', 'jarema', 'bonawentura'].includes(firstName)) return false;
            if (['domi', 'ula', 'kasia', 'asia', 'gosia', 'basia', 'madzia', 'wiki', 'ola', 'ala', 'ania', 'ela', 'iga', 'ada', 'ewa', 'zuzia', 'maja', 'lena'].includes(firstName)) return true;
            return firstName.endsWith('a');
        }

        // ================= WIELOSEZONOWOŚĆ (ZGODNA Z KLUCZAMI "Miesiąc RRRR") =================
        function parseMonthMeta(monthKey, monthObj = null, stateObj = AppState) {
            const keyStr = String(monthKey || '').trim();
            const obj = monthObj || stateObj?.months?.[keyStr] || null;
            const yearInKeyMatch = keyStr.match(/\b(20\d{2})\b/);
            const validDates = (obj?.matches || [])
                .map(m => m?.date)
                .filter(d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d))
                .sort();
            const firstDate = validDates[0] || '';

            let year = 2026;
            if (yearInKeyMatch) {
                year = parseInt(yearInKeyMatch[1], 10);
            } else if (firstDate) {
                year = parseInt(firstDate.slice(0, 4), 10) || 2026;
            }

            const baseName = keyStr.replace(/\s+20\d{2}\b/, '').trim();
            let monthIndex = POLISH_MONTHS.indexOf(baseName);
            if (monthIndex === -1 && firstDate) {
                monthIndex = Math.max(0, Math.min(11, parseInt(firstDate.slice(5, 7), 10) - 1));
            }
            const shortBase = monthIndex >= 0 ? POLISH_MONTHS_SHORT[monthIndex] : baseName.slice(0, 3);
            const shortYear = String(year).slice(-2);

            return {
                key: keyStr,
                baseName: baseName || keyStr,
                year,
                monthIndex,
                firstDate,
                shortBase,
                shortYear,
                sortNum: (year * 100) + (monthIndex >= 0 ? monthIndex : 99)
            };
        }

        function hasMultipleYearsInState(stateObj = AppState) {
            const years = new Set();
            Object.keys(stateObj?.months || {}).forEach(k => {
                years.add(parseMonthMeta(k, stateObj.months[k], stateObj).year);
            });
            return years.size > 1;
        }

        function getMonthDisplayLabel(monthKey, stateObj = AppState) {
            const meta = parseMonthMeta(monthKey, null, stateObj);
            if (hasMultipleYearsInState(stateObj) || meta.year >= 2027) {
                return `${meta.baseName} ${meta.year}`;
            }
            return meta.baseName;
        }

        function getMonthShortColLabel(monthKey, stateObj = AppState) {
            const meta = parseMonthMeta(monthKey, null, stateObj);
            if (hasMultipleYearsInState(stateObj)) {
                return `${meta.shortBase} '${meta.shortYear}`;
            }
            return meta.shortBase;
        }

        // Dla bazy Arka konwencja kluczy to zawsze "Miesiąc RRRR" (np. "Październik 2026", "Styczeń 2027")
        function getMonthKeyForYearMonth(year, monthIndex, stateObj = AppState) {
            const base = POLISH_MONTHS[monthIndex] || 'Styczeń';
            const withYear = `${base} ${year}`;
            if (stateObj?.months?.[withYear]) return withYear;
            if (stateObj?.months?.[base]) {
                const existingMeta = parseMonthMeta(base, stateObj.months[base], stateObj);
                if (existingMeta.year === year) return base;
            }
            return withYear;
        }

        function getSortedMonths(stateObj = AppState) {
            const monthsObj = stateObj?.months || {};
            return Object.keys(monthsObj).sort((a, b) => {
                const metaA = parseMonthMeta(a, monthsObj[a], stateObj);
                const metaB = parseMonthMeta(b, monthsObj[b], stateObj);
                if (metaA.sortNum !== metaB.sortNum) return metaA.sortNum - metaB.sortNum;
                if (metaA.firstDate && metaB.firstDate) return metaA.firstDate.localeCompare(metaB.firstDate);
                return a.localeCompare(b, 'pl');
            });
        }

        function findCurrentCalendarMonthKey(stateObj = AppState) {
            const monthsObj = stateObj?.months || {};
            const now = getAuthoritativeNow();
            const curYear = now.getFullYear();
            const curMonthIdx = now.getMonth();
            const baseName = POLISH_MONTHS[curMonthIdx];
            if (!baseName) return null;

            const withYearKey = `${baseName} ${curYear}`;
            if (monthsObj[withYearKey]) return withYearKey;

            if (monthsObj[baseName]) {
                const meta = parseMonthMeta(baseName, monthsObj[baseName], stateObj);
                if (meta.year === curYear) return baseName;
            }
            return null;
        }

        function getAvailableRankingYears(stateObj = AppState, includeUpcoming = (stateObj === AppState)) {
            const years = new Set();
            const monthsObj = stateObj?.months || {};
            Object.keys(monthsObj).forEach(mName => {
                const meta = parseMonthMeta(mName, monthsObj[mName], stateObj);
                const matches = monthsObj[mName]?.matches || [];
                const hasAnyActive = matches.some(m => m && !m.isCancelled);
                if (hasAnyActive || matches.length > 0) {
                    years.add(String(meta.year));
                }
                matches.forEach(m => {
                    if (m && !m.isCancelled && typeof m.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(m.date)) {
                        years.add(m.date.slice(0, 4));
                    }
                });
            });
            if (includeUpcoming && years.size > 0) {
                const now = getAuthoritativeNow();
                const curYear = now.getFullYear();
                years.add(String(curYear));
                // Zawsze udostępniamy nadchodzący sezon 2027 (a od grudnia każdego kolejnego roku — rok następny),
                // aby ranking i nowe odznaki nowego sezonu były widoczne jeszcze przed wygenerowaniem stycznia.
                if (curYear <= 2026) {
                    years.add('2027');
                } else if (now.getMonth() === 11) {
                    years.add(String(curYear + 1));
                }
            }
            return Array.from(years).sort((a, b) => b.localeCompare(a));
        }

        function buildFilteredStateForYear(yearFilter = 'all', stateObj = AppState) {
            if (!yearFilter || yearFilter === 'all') return stateObj;
            const yearPrefix = `${yearFilter}-`;
            const filteredMonths = {};
            Object.keys(stateObj?.months || {}).forEach(mName => {
                const mObj = stateObj.months[mName];
                if (!mObj) return;
                const matchingMatches = (mObj.matches || []).filter(m =>
                    m && typeof m.date === 'string' && m.date.startsWith(yearPrefix)
                );
                if (matchingMatches.length > 0) {
                    filteredMonths[mName] = { ...mObj, matches: matchingMatches };
                }
            });
            return {
                ...stateObj,
                base_games: yearFilter === '2026' ? (stateObj.base_games || {}) : {},
                months: filteredMonths
            };
        }

        function getCurrentSeasonYear() {
            return String(getAuthoritativeNow().getFullYear());
        }

        function getDefaultSeasonYear(stateObj = AppState) {
            const years = getAvailableRankingYears(stateObj);
            if (!years.length) return 'all';
            const calYear = getCurrentSeasonYear();
            if (years.includes(calYear)) return calYear;
            const pastOrCurrent = years.find(y => Number(y) <= Number(calYear));
            return pastOrCurrent || years[0];
        }

        function resolveEffectiveYearFilter(rawFilter, stateObj = AppState) {
            const years = getAvailableRankingYears(stateObj);
            if (rawFilter === 'all') return 'all';
            if (rawFilter && years.includes(String(rawFilter))) return String(rawFilter);
            return getDefaultSeasonYear(stateObj);
        }

        function getOrderedYearFilterOptions(stateObj = AppState, allLabel = 'Wszystkie') {
            const years = getAvailableRankingYears(stateObj);
            return [
                ...years.map(y => ({ key: y, label: y })),
                { key: 'all', label: allLabel }
            ];
        }

        function generateDatesForMonthByDays(year, monthIndex, selectedDaysOfWeek) {
            const dates = [];
            const daysSet = new Set((selectedDaysOfWeek || [1, 4]).map(Number));
            const date = new Date(year, monthIndex, 1);
            while (date.getMonth() === monthIndex) {
                if (daysSet.has(date.getDay())) {
                    const y = date.getFullYear();
                    const m = String(date.getMonth() + 1).padStart(2, '0');
                    const d = String(date.getDate()).padStart(2, '0');
                    dates.push(`${y}-${m}-${d}`);
                }
                date.setDate(date.getDate() + 1);
            }
            return dates;
        }

        function generateMatchesForMonth(year, monthIndex, selectedDaysOfWeek, cost = 20) {
            const dates = generateDatesForMonthByDays(year, monthIndex, selectedDaysOfWeek);
            const numericCost = Number.isFinite(Number(cost)) ? Number(cost) : DEFAULT_SETTINGS.hallCost;
            return dates.map(dateStr => ({
                date: dateStr,
                cost: numericCost,
                isCancelled: false,
                attendees: [],
                votes: {},
                score: '',
                teams: null,
                mvpClosed: false
            }));
        }

        function getSuggestedNextMonth(stateObj = AppState) {
            const sorted = getSortedMonths(stateObj);
            if (sorted.length > 0) {
                const lastMeta = parseMonthMeta(sorted[sorted.length - 1], null, stateObj);
                let nextMonthIdx = (lastMeta.monthIndex >= 0 ? lastMeta.monthIndex : 11) + 1;
                let nextYear = lastMeta.year;
                if (nextMonthIdx > 11) {
                    nextMonthIdx = 0;
                    nextYear += 1;
                }
                return { year: nextYear, monthIndex: nextMonthIdx };
            }
            const now = getAuthoritativeNow();
            return { year: now.getFullYear(), monthIndex: now.getMonth() };
        }

        // ================= SKŁAD (14 OS.), MTV, MTV KOBIET & BLOKADY =================
        function getMatchPlayingLimit(match) {
            return 14;
        }

        function getMatchPlayingSquad(match) {
            if (!match || !Array.isArray(match.attendees)) return [];
            return match.attendees.slice(0, getMatchPlayingLimit(match));
        }

        function getMatchPlayingReserves(match) {
            if (!match || !Array.isArray(match.attendees)) return [];
            return match.attendees.slice(getMatchPlayingLimit(match));
        }

        function isMatchHeld(match, todayStr = getLocalDateKey()) {
            if (!match || match.isCancelled) return false;
            const hasAttendees = Array.isArray(match.attendees) && match.attendees.length > 0;
            const hasScore = Boolean(match.score);
            const isMvpDone = match.mvpClosed === true;
            if (hasScore || isMvpDone) return true;
            return hasAttendees && Boolean(match.date && match.date < todayStr);
        }

        function isMvpVotingFinished(match) {
            if (!match || match.isCancelled) return false;
            const attendees = getMatchPlayingSquad(match);
            if (attendees.length === 0) return false;
            const hasActiveRunoff = Boolean(match.mvpTieBreak && Array.isArray(match.mvpTieBreak.candidates) && match.mvpTieBreak.candidates.length > 1);
            if (hasActiveRunoff) {
                if (match.mvpTieBreak.closed === true) return true;
                const tbVotes = match.mvpTieBreak.votes || {};
                const tbEligible = attendees.filter(p => !match.mvpTieBreak.candidates.includes(p));
                const validTbCount = tbEligible.filter(p => Boolean(tbVotes[p])).length;
                return validTbCount >= tbEligible.length && tbEligible.length > 0;
            }
            if (match.mvpClosed === true) return true;
            const votesCount = attendees.filter(p => Boolean(match.votes && match.votes[p])).length;
            return votesCount >= attendees.length && attendees.length > 0;
        }

        function getMatchMvpWinners(match) {
            if (!match || match.isCancelled) return [];
            if (!isMvpVotingFinished(match)) return [];

            // 1. Zwycięzca dogrywki (runoff)
            if (match.mvpTieBreak && Array.isArray(match.mvpTieBreak.candidates) && match.mvpTieBreak.candidates.length > 1) {
                if (match.mvpTieBreak.adminDecidedWinner) return [match.mvpTieBreak.adminDecidedWinner];
                const tbVotes = match.mvpTieBreak.votes || {};
                const tbTally = {};
                match.mvpTieBreak.candidates.forEach(c => { tbTally[c] = 0; });
                Object.entries(tbVotes).forEach(([voter, nominee]) => {
                    if (match.mvpTieBreak.candidates.includes(nominee)) {
                        tbTally[nominee] = (tbTally[nominee] || 0) + 1;
                    }
                });
                let maxTb = -1;
                let tbLeaders = [];
                Object.entries(tbTally).forEach(([nom, cnt]) => {
                    if (cnt > maxTb) { maxTb = cnt; tbLeaders = [nom]; }
                    else if (cnt === maxTb) { tbLeaders.push(nom); }
                });
                if (tbLeaders.length === 1 && maxTb > 0) return [tbLeaders[0]];
                return tbLeaders.length ? [tbLeaders[0]] : [];
            }

            // 2. Głosowanie zasadnicze
            const votes = match.votes || {};
            const tally = {};
            Object.values(votes).forEach(nom => { tally[nom] = (tally[nom] || 0) + 1; });
            let maxV = 0;
            let leaders = [];
            Object.entries(tally).forEach(([nom, count]) => {
                if (count > maxV) { maxV = count; leaders = [nom]; }
                else if (count === maxV && maxV > 0) { leaders.push(nom); }
            });
            if (maxV === 0 || leaders.length === 0) return [];

            if (match.date >= '2026-10-17') {
                return leaders.length === 1 ? [leaders[0]] : [];
            }
            return leaders;
        }

        function getMatchMvpWinner(match) {
            const winners = getMatchMvpWinners(match);
            return winners.length > 0 ? winners[0] : null;
        }

        function getMatchWomenMvpWinners(match) {
            if (!match || match.isCancelled) return [];
            if (!isMvpVotingFinished(match)) return [];
            const attendees = getMatchPlayingSquad(match);
            const femaleAttendees = attendees.filter(p => isFemalePlayer(p));
            if (femaleAttendees.length < 2) return [];

            const votesW = match.votesWomen || {};
            const tally = {};
            Object.values(votesW).forEach(nom => {
                if (femaleAttendees.includes(nom)) {
                    tally[nom] = (tally[nom] || 0) + 1;
                }
            });
            let maxV = 0;
            let leaders = [];
            Object.entries(tally).forEach(([nom, count]) => {
                if (count > maxV) { maxV = count; leaders = [nom]; }
                else if (count === maxV && maxV > 0) { leaders.push(nom); }
            });
            return maxV > 0 ? leaders : [];
        }

        function isMatchOddsLocked(match) {
            if (!match || match.isCancelled) return true;
            if (match.score) return true;
            if (!isValidDateKey(match.date)) return true;
            const raw = String(AppState?.settings?.startTime || DEFAULT_SETTINGS.startTime).trim();
            const m = raw.match(/^(\d{1,2}):(\d{2})$/);
            const hour = m ? parseInt(m[1], 10) : 20;
            const minute = m ? parseInt(m[2], 10) : 0;
            const [y, mo, d] = match.date.split('-').map(Number);
            const lockMs = getLeagueTimestampMs(y, mo, d, isNaN(hour) ? 20 : hour, isNaN(minute) ? 0 : minute, 0);
            return getAuthoritativeNow().getTime() >= lockMs;
        }

        function setSyncStatus(mode) {
            const badge = document.getElementById('syncStatusBadge');
            if (!badge) return;
            const variants = {
                live: ['LIVE', 'bg-emerald-950 text-emerald-400 border-emerald-800', 'bg-emerald-400'],
                connecting: ['ŁĄCZENIE', 'bg-sky-950 text-sky-400 border-sky-800', 'bg-sky-400 animate-pulse'],
                local: ['LOKALNIE', 'bg-amber-950 text-amber-300 border-amber-800', 'bg-amber-400'],
                error: ['BŁĄD SYNC', 'bg-rose-950 text-rose-300 border-rose-800', 'bg-rose-400']
            };
            const [label, colors, dotClass] = variants[mode] || variants.local;
            badge.innerHTML = `<span class="w-1.5 h-1.5 rounded-full ${dotClass}"></span> ${label}`;
            badge.className = `text-[9px] font-bold px-1.5 py-0.5 rounded-full border flex items-center gap-1 shrink-0 ${colors}`;
        }

        function showToast(msg) {
            const toast = document.getElementById('toast');
            if (!toast) return;
            if (toastTimeout) clearTimeout(toastTimeout);
            toast.innerText = msg;
            toast.classList.remove('translate-y-20', 'opacity-0');
            toastTimeout = setTimeout(() => {
                toast.classList.add('translate-y-20', 'opacity-0');
            }, 2600);
        }

        async function copyToClipboard(text, successMsg = "Skopiowano do schowka!") {
            try {
                if (navigator.clipboard && window.isSecureContext) {
                    await navigator.clipboard.writeText(text);
                } else {
                    const textArea = document.createElement("textarea");
                    textArea.value = text;
                    textArea.style.position = "fixed";
                    textArea.style.left = "-999999px";
                    document.body.appendChild(textArea);
                    textArea.focus();
                    textArea.select();
                    document.execCommand('copy');
                    textArea.remove();
                }
                showToast(successMsg);
            } catch (err) {
                showToast("Nie udało się skopiować");
            }
        }

        function getDaysSinceDate(dateStr) {
            if (!isValidDateKey(dateStr)) return 999;
            const [y, m, d] = dateStr.split('-').map(Number);
            const matchDate = new Date(y, m - 1, d);
            const now = getAuthoritativeNow();
            const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            return Math.floor((today.getTime() - matchDate.getTime()) / (1000 * 60 * 60 * 24));
        }

        function isMatchFinished(match) {
            if (!match) return false;
            if (match.isCancelled) return false;
            if (Boolean(match.score)) return true;
            if (match.mvpClosed === true) return true;
            if (!isValidDateKey(match.date)) return false;
            const endTimeStr = AppState.settings?.gameEndTime || DEFAULT_SETTINGS.gameEndTime;
            const parts = endTimeStr.split(':').map(Number);
            const endHour = isNaN(parts[0]) ? 21 : parts[0];
            const endMin = isNaN(parts[1]) ? 45 : parts[1];
            const [y, m, d] = match.date.split('-').map(Number);
            const matchEndMs = getLeagueTimestampMs(y, m, d, endHour, endMin, 0);
            return getAuthoritativeNow().getTime() >= matchEndMs;
        }

        function getPendingUpcomingMatch(stateObj = AppState) {
            let pending = null;
            const monthsObj = stateObj?.months || {};
            const sortedMonths = getSortedMonths(stateObj);
            for (const mName of sortedMonths) {
                const matches = monthsObj[mName]?.matches || [];
                for (const m of matches) {
                    if (!m.isCancelled && !isMatchFinished(m)) {
                        if (!pending || m.date < pending.date) {
                            pending = m;
                        }
                    }
                }
            }
            return pending;
        }

        // Zunifikowana logika blokady zapisów dla AKS Laurowa (ręczne zamykanie + mecz po meczu)
        function isMatchSignupLocked(match, stateObj = AppState) {
            if (!match) return { locked: false };
            if (match.isCancelled) {
                return { locked: true, reason: 'cancelled', message: 'Ten mecz został odwołany.' };
            }
            if (isMatchFinished(match)) {
                return { locked: true, reason: 'past', message: 'Ten mecz już się odbył. Zapisy są zamknięte.' };
            }
            if (Boolean(match.isManualLocked)) {
                const orgFirst = getOrganizerName(stateObj).split(/\s+/)[0] || 'Organizator';
                return {
                    locked: true,
                    reason: 'manual_closed',
                    message: `Zapisy na ten mecz zostały zamknięte przez Organizatora. W sprawach zmian skontaktuj się z: ${orgFirst}.`
                };
            }
            const pending = getPendingUpcomingMatch(stateObj);
            if (pending && match.date > pending.date && !match.signupOpenOverride) {
                const pendingDay = getShortDayName(pending.date);
                return {
                    locked: true,
                    reason: 'future',
                    pendingDate: pending.date,
                    message: `Zapisy na ten termin ruszą po najbliższym meczu (${pendingDay} ${pending.date}).`
                };
            }
            return {
                locked: false,
                isEarlyOverride: Boolean(pending && match.date > pending.date && match.signupOpenOverride)
            };
        }

        function selectMatchByDate(dateStr) {
            if (!dateStr) return;
            for (const mName of Object.keys(AppState.months || {})) {
                const matches = AppState.months[mName]?.matches || [];
                const idx = matches.findIndex(m => m.date === dateStr);
                if (idx !== -1) {
                    if (AppState.currentMonth !== mName) {
                        AppState.currentMonth = mName;
                    }
                    hasUserManuallySelectedMonth = true;
                    hasInitiallySelectedMonth = true;
                    selectMatch(idx);
                    break;
                }
            }
        }

        function getLatestPlayedMatchInfo() {
            let latest = null;
            const todayStr = getLocalDateKey();
            Object.keys(AppState.months || {}).forEach(mName => {
                const matches = AppState.months[mName]?.matches || [];
                matches.forEach((m, idx) => {
                    const isPlayed = isMatchHeld(m, todayStr) || isMatchFinished(m) || Boolean(m.score) || (m.votes && Object.keys(m.votes).length > 0);
                    if (!m.isCancelled && isPlayed && (m.attendees || []).length > 0) {
                        if (!latest || m.date > latest.match.date) {
                            latest = {
                                monthName: mName,
                                matchIndex: idx,
                                match: m,
                                daysAgo: getDaysSinceDate(m.date)
                            };
                        }
                    }
                });
            });
            return latest;
        }

        function dismissRecentMvpBanner(matchDate) {
            try { sessionStorage.setItem('dismiss_arek_mtv_banner_' + matchDate, '1'); } catch (e) {}
            const bannerEl = document.getElementById('recentMvpQuickBanner');
            if (bannerEl) {
                bannerEl.classList.add('hidden');
                bannerEl.innerHTML = '';
            }
        }

        function dismissNewYearWelcomeBanner(yearStr) {
            try { localStorage.setItem(`siatka_arek_welcome_season_${yearStr}`, '1'); } catch (e) {}
            const banner = document.getElementById('newYearWelcomeBanner');
            if (banner) {
                banner.classList.add('hidden');
                banner.innerHTML = '';
            }
        }

        function openNewSeasonBadgesFromBanner(yearStr) {
            currentHofYearFilter = String(yearStr || getCurrentSeasonYear());
            currentHofSubtab = 'badges';
            switchTab('halloffame');
            renderHallOfFame();
        }

        function openPrevSeasonSummaryFromBanner(prevYearStr) {
            currentHofYearFilter = String(prevYearStr || '2026');
            currentHofSubtab = 'ranking';
            switchTab('halloffame');
            renderHallOfFame();
        }

        function renderNewYearWelcomeBanner() {
            const banner = document.getElementById('newYearWelcomeBanner');
            if (!banner) return;

            const now = getAuthoritativeNow();
            const curYear = now.getFullYear();
            const curMonth = now.getMonth();
            const yearStr = String(curYear);
            const prevYearStr = String(curYear - 1);

            let isDismissed = false;
            try { isDismissed = localStorage.getItem(`siatka_arek_welcome_season_${yearStr}`) === '1'; } catch (e) {}

            if (curYear < 2027 || curMonth !== 0 || isDismissed) {
                banner.classList.add('hidden');
                banner.innerHTML = '';
                return;
            }

            const prevSummary = (typeof computeCompletedSeasonTrophies === 'function')
                ? computeCompletedSeasonTrophies(AppState).summaries?.[prevYearStr]
                : null;

            const champChips = [];
            if (prevSummary?.hallChampion) {
                champChips.push(`<span class="new-year-welcome-chip inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-slate-950/80 border border-amber-500/35 text-[10.5px] font-bold text-amber-200 whitespace-normal break-words leading-tight">🥇 Mistrz ${escapeHtml(prevYearStr)}: <strong class="text-white">${escapeHtml(prevSummary.hallChampion.name)}</strong></span>`);
            }
            if (prevSummary?.mvpKings?.length) {
                champChips.push(`<span class="new-year-welcome-chip inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-slate-950/80 border border-amber-500/35 text-[10.5px] font-bold text-amber-200 whitespace-normal break-words leading-tight">👑 Król MTV: <strong class="text-white">${escapeHtml(prevSummary.mvpKings.join(', '))}</strong></span>`);
            }

            const badgesCount = (typeof getBadgeDefinitionsForYear === 'function') ? getBadgeDefinitionsForYear(yearStr).length : 22;

            banner.classList.remove('hidden');
            banner.innerHTML = `
                <div class="new-year-welcome-card bg-gradient-to-br from-emerald-950/70 via-slate-900 to-amber-950/40 border border-amber-500/45 rounded-3xl p-3.5 sm:p-4 shadow-xl space-y-2.5">
                    <div class="flex items-start justify-between gap-2">
                        <div class="flex items-center gap-2 min-w-0">
                            <span class="text-2xl shrink-0">🎉</span>
                            <div class="min-w-0">
                                <h3 class="new-year-welcome-title text-sm sm:text-base font-black text-white leading-tight whitespace-normal break-words">Witamy w Sezonie ${escapeHtml(yearStr)}!</h3>
                                <p class="new-year-welcome-sub text-[11px] text-slate-300 leading-snug mt-0.5 whitespace-normal break-words">Czysty start w Rankingu i ${badgesCount} odznak boiskowych. Sezon ${escapeHtml(prevYearStr)} zostaje w archiwum.</p>
                            </div>
                        </div>
                        <button type="button" onclick="dismissNewYearWelcomeBanner(${toInlineArgument(yearStr)})" aria-label="Zamknij baner" class="shrink-0 w-7 h-7 rounded-xl bg-slate-950/70 hover:bg-slate-800 border border-slate-700/80 text-slate-400 hover:text-white flex items-center justify-center text-xs font-black transition active:scale-90 cursor-pointer">✕</button>
                    </div>
                    ${champChips.length ? `<div class="flex flex-wrap items-center gap-1.5">${champChips.join('')}</div>` : ''}
                    <div class="grid grid-cols-2 gap-2 pt-0.5">
                        <button type="button" onclick="openNewSeasonBadgesFromBanner(${toInlineArgument(yearStr)})" class="new-year-welcome-btn-primary bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-slate-950 font-black py-2 px-2.5 rounded-xl text-[11px] sm:text-xs transition shadow-sm text-center whitespace-normal break-words leading-tight cursor-pointer">
                            🏅 Odznaki ${escapeHtml(yearStr)}
                        </button>
                        <button type="button" onclick="openPrevSeasonSummaryFromBanner(${toInlineArgument(prevYearStr)})" class="new-year-welcome-btn-secondary bg-slate-900/90 hover:bg-slate-800 active:scale-95 border border-slate-700 text-amber-300 font-bold py-2 px-2.5 rounded-xl text-[11px] sm:text-xs transition text-center whitespace-normal break-words leading-tight cursor-pointer">
                            🏆 Sezon ${escapeHtml(prevYearStr)}
                        </button>
                    </div>
                </div>
            `;
        }

        function renderRecentMvpQuickBanner() {
            const bannerEl = document.getElementById('recentMvpQuickBanner');
            if (!bannerEl) return;

            const latest = getLatestPlayedMatchInfo();
            if (!latest || latest.daysAgo < 0 || latest.daysAgo > 2) {
                bannerEl.classList.add('hidden');
                bannerEl.innerHTML = '';
                return;
            }

            try {
                if (sessionStorage.getItem('dismiss_arek_mtv_banner_' + latest.match.date) === '1') {
                    bannerEl.classList.add('hidden');
                    bannerEl.innerHTML = '';
                    return;
                }
            } catch (e) {}

            const currentMatch = AppState.months[AppState.currentMonth]?.matches[AppState.currentMatchIndex];
            if (currentMatch && currentMatch.date === latest.match.date) {
                bannerEl.classList.add('hidden');
                bannerEl.innerHTML = '';
                return;
            }

            const isFinished = isMvpVotingFinished(latest.match);
            const attendees = getMatchPlayingSquad(latest.match);
            const votes = latest.match.votes || {};
            const totalVotes = attendees.filter(p => Boolean(votes[p])).length;
            const isAttendee = Boolean(loggedPlayer && attendees.includes(loggedPlayer));
            const hasVoted = Boolean(loggedPlayer && votes[loggedPlayer]);
            const dayTag = getShortDayName(latest.match.date);

            if (latest.daysAgo >= 2 && isFinished) {
                bannerEl.classList.add('hidden');
                bannerEl.innerHTML = '';
                return;
            }
            if (latest.daysAgo >= 2 && (!isAttendee || hasVoted)) {
                bannerEl.classList.add('hidden');
                bannerEl.innerHTML = '';
                return;
            }

            bannerEl.classList.remove('hidden');

            if (!isFinished) {
                if (isAttendee && !hasVoted) {
                    bannerEl.innerHTML = `
                        <div class="mvp-quick-banner-card bg-slate-900 border-2 border-amber-500/60 rounded-2xl p-3 sm:p-3.5 flex items-center justify-between gap-2.5 shadow-lg shadow-amber-500/10">
                            <div class="flex items-center gap-2.5 min-w-0 flex-1">
                                <span class="text-2xl shrink-0">🗳️</span>
                                <div class="min-w-0 flex-1">
                                    <div class="flex items-center gap-1.5 flex-wrap">
                                        <span class="text-[10px] font-black uppercase tracking-wider bg-amber-500 text-slate-950 px-2 py-0.5 rounded-md">TWÓJ GŁOS!</span>
                                        <span class="text-xs font-black text-amber-200 whitespace-normal break-words leading-tight">MTV (${dayTag} ${latest.match.date.slice(5)})</span>
                                    </div>
                                    <p class="text-[11px] text-amber-300/90 mt-1 leading-snug flex items-center gap-1.5 flex-wrap">
                                        <span>Oddaj głos na MTV:</span>
                                        <span class="mvp-votes-pill">${totalVotes} / ${attendees.length}</span>
                                    </p>
                                </div>
                            </div>
                            <div class="flex items-center gap-1.5 shrink-0">
                                <button type="button" onclick="jumpToRecentMvp()" class="bg-amber-500 hover:bg-amber-400 active:scale-95 text-slate-950 font-black px-3 py-2 rounded-xl text-xs transition shadow-md whitespace-nowrap">Głosuj ➔</button>
                                <button type="button" onclick="dismissRecentMvpBanner('${latest.match.date}')" title="Zamknij" class="text-amber-400/70 hover:text-white p-1 rounded-lg text-xs leading-none transition">✕</button>
                            </div>
                        </div>
                    `;
                } else {
                    bannerEl.innerHTML = `
                        <div class="mvp-quick-banner-card bg-slate-900 border border-sky-500/40 rounded-2xl p-3 sm:p-3.5 flex items-center justify-between gap-2.5 shadow-md">
                            <div class="flex items-center gap-2.5 min-w-0 flex-1">
                                <span class="text-2xl shrink-0">🏆</span>
                                <div class="min-w-0 flex-1">
                                    <div class="flex items-center gap-1.5 flex-wrap">
                                        <span class="text-[10px] font-black uppercase tracking-wider bg-slate-950 text-sky-300 border border-sky-500/40 px-2 py-0.5 rounded-md">Głosowanie MTV</span>
                                        <span class="text-xs font-bold text-white whitespace-normal break-words leading-tight">${dayTag} ${latest.match.date.slice(5)}</span>
                                    </div>
                                    <p class="text-[11px] text-slate-300 mt-1 leading-snug flex items-center gap-1.5 flex-wrap">
                                        <span>${hasVoted ? '✅ Głos zapisany.' : 'Zbieranie głosów:'}</span>
                                        <span class="mvp-votes-pill">${totalVotes} / ${attendees.length}</span>
                                    </p>
                                </div>
                            </div>
                            <div class="flex items-center gap-1.5 shrink-0">
                                <button type="button" onclick="jumpToRecentMvp()" class="bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-200 border border-slate-700 font-bold px-3 py-2 rounded-xl text-xs transition whitespace-nowrap">Stan ➔</button>
                                <button type="button" onclick="dismissRecentMvpBanner('${latest.match.date}')" title="Zamknij" class="text-slate-400 hover:text-white p-1 rounded-lg text-xs leading-none transition">✕</button>
                            </div>
                        </div>
                    `;
                }
            } else {
                const winners = getMatchMvpWinners(latest.match);
                const womenWinners = getMatchWomenMvpWinners(latest.match);
                const winnerDisplay = winners.length > 0 ? winners.join(' & ') : 'Zakończone';
                const womenLine = womenWinners.length > 0
                    ? `<div class="text-[10.5px] text-pink-300 font-bold mt-0.5 whitespace-normal break-words">🌸 MTV Kobiet: <strong class="text-white">${escapeHtml(womenWinners.join(' & '))}</strong></div>`
                    : '';
                bannerEl.innerHTML = `
                    <div class="bg-gradient-to-r from-amber-500/15 via-purple-950/20 to-slate-900 border border-amber-500/30 rounded-2xl p-3 sm:p-3.5 flex items-center justify-between gap-2.5 shadow-md">
                        <div class="flex items-center gap-2.5 min-w-0 flex-1">
                            <span class="text-2xl shrink-0">👑</span>
                            <div class="min-w-0 flex-1">
                                <div class="flex items-center gap-1.5 flex-wrap">
                                    <span class="text-[10px] font-black uppercase tracking-wider bg-amber-950 text-amber-300 border border-amber-800 px-2 py-0.5 rounded-md">MTV Meczu</span>
                                    <span class="text-xs font-bold text-white whitespace-nowrap">${dayTag} ${latest.match.date.slice(5)}</span>
                                </div>
                                <div class="text-[11px] text-slate-300 mt-1 whitespace-normal break-words leading-tight">
                                    👑 <strong class="text-amber-300 font-black">${escapeHtml(winnerDisplay)}</strong>
                                </div>
                                ${womenLine}
                            </div>
                        </div>
                        <div class="flex items-center gap-1.5 shrink-0">
                            <button type="button" onclick="jumpToRecentMvp()" class="bg-amber-500 hover:bg-amber-400 active:scale-95 text-slate-950 font-black px-3 py-2 rounded-xl text-xs transition shadow-md whitespace-nowrap cursor-pointer">Wyniki ➔</button>
                            <button type="button" onclick="dismissRecentMvpBanner('${latest.match.date}')" title="Zamknij" class="text-amber-400/70 hover:text-white p-1 rounded-lg text-xs leading-none transition cursor-pointer">✕</button>
                        </div>
                    </div>
                `;
            }
        }

        function jumpToRecentMvp() {
            const latest = getLatestPlayedMatchInfo();
            if (!latest) return;
            if (AppState.currentMonth !== latest.monthName) {
                AppState.currentMonth = latest.monthName;
            }
            hasUserManuallySelectedMonth = true;
            hasInitiallySelectedMonth = true;
            selectMatch(latest.matchIndex, 'mvp');
            renderCurrentView();
            setTimeout(() => {
                const target = document.getElementById('matchMvpSubtabContainer') || document.getElementById('integratedMvpCard');
                if (target) target.scrollIntoView({ behavior: 'smooth' });
            }, 100);
        }

        function handleUrlNavigationParams(options = {}) {
            const preserveManualSelection = Boolean(options && options.preserveManualSelection);
            const urlParams = new URLSearchParams(window.location.search);
            const targetTheme = urlParams.get('theme');
            if (targetTheme && ['haaland-dark', 'haaland-light', 'mercurial-dark', 'mercurial-light', 'classic'].includes(targetTheme)) {
                applyAppTheme(targetTheme);
            }
            const targetTab = urlParams.get('tab');
            const targetSubtab = urlParams.get('subtab');
            const targetMatchDate = urlParams.get('match') || urlParams.get('mtv') || urlParams.get('mvp') || urlParams.get('vote') || urlParams.get('glosuj');
            const isMvpLink = urlParams.has('mtv') || urlParams.has('mvp') || urlParams.has('vote') || urlParams.has('glosuj');

            if (isMvpLink) {
                document.title = "🏆 Głosowanie na MTV Meczu";
                openDedicatedMvpModal(targetMatchDate);
                return;
            }

            if (targetMatchDate && !(preserveManualSelection && hasUserManuallySelectedMonth)) {
                if (targetMatchDate === 'latest') {
                    const latest = getLatestPlayedMatchInfo();
                    if (latest) {
                        AppState.currentMonth = latest.monthName;
                        AppState.currentMatchIndex = latest.matchIndex;
                        hasInitiallySelectedMonth = true;
                    }
                } else {
                    for (const mName of Object.keys(AppState.months || {})) {
                        const matches = AppState.months[mName]?.matches || [];
                        const idx = matches.findIndex(m => m.date === targetMatchDate);
                        if (idx !== -1) {
                            AppState.currentMonth = mName;
                            AppState.currentMatchIndex = idx;
                            hasInitiallySelectedMonth = true;
                            break;
                        }
                    }
                }
            }

            if ((targetSubtab === 'mvp' || targetSubtab === 'mtv') && !(preserveManualSelection && hasUserManuallySwitchedTab)) {
                currentMatchSubtab = 'mvp';
                switchTab('matches', { isUserAction: false });
                setTimeout(() => {
                    setMatchSubtab('mvp');
                    const target = document.getElementById('matchMvpSubtabContainer') || document.getElementById('integratedMvpCard');
                    if (target) target.scrollIntoView({ behavior: 'smooth' });
                }, 120);
            } else if (targetTab && ['matches', 'teams', 'billing', 'halloffame', 'profile'].includes(targetTab) && !(preserveManualSelection && hasUserManuallySwitchedTab)) {
                switchTab(targetTab, { isUserAction: false });
                const viewParam = urlParams.get('view');
                if (targetTab === 'teams' && (viewParam === 'court' || viewParam === 'tactical')) {
                    setTimeout(() => { if (typeof setTeamsViewMode === 'function') setTeamsViewMode(viewParam); }, 150);
                } else if (targetTab === 'halloffame' && targetSubtab) {
                    setTimeout(() => { if (typeof setHallOfFameSubtab === 'function') setHallOfFameSubtab(targetSubtab); }, 150);
                } else if (targetTab === 'profile' && targetSubtab) {
                    setTimeout(() => { if (typeof setProfileSubtab === 'function') setProfileSubtab(targetSubtab); }, 150);
                }
            }

            const targetModal = urlParams.get('modal');
            if (targetModal === 'score') {
                setTimeout(() => { if (typeof openScoreModal === 'function') openScoreModal(); }, 200);
            } else if (targetModal === 'settings') {
                setTimeout(() => { if (typeof openGroupSettingsModal === 'function') openGroupSettingsModal(); }, 200);
            } else if (targetModal === 'guest') {
                setTimeout(() => { if (typeof openGuestSignupModal === 'function') openGuestSignupModal(); }, 200);
            } else if (targetModal === 'welcome') {
                setTimeout(() => { if (typeof openWelcomeGateModal === 'function') openWelcomeGateModal(); }, 200);
            }
        }

        function getGlobalUpcomingMatchDate() {
            const pending = getPendingUpcomingMatch(AppState);
            return pending ? pending.date : null;
        }

        function autoSelectUpcomingMatchOnLoad() {
            if (hasInitiallySelectedMonth) return;

            const urlParams = new URLSearchParams(window.location.search);
            const targetMatchDate = urlParams.get('match') || urlParams.get('mtv') || urlParams.get('mvp') || urlParams.get('vote') || urlParams.get('glosuj');
            const isMvpLink = urlParams.has('mtv') || urlParams.has('mvp') || urlParams.has('vote') || urlParams.has('glosuj') || urlParams.get('subtab') === 'mvp' || urlParams.get('subtab') === 'mtv';

            if (targetMatchDate) {
                if (targetMatchDate === 'latest') {
                    const latest = getLatestPlayedMatchInfo();
                    if (latest) {
                        AppState.currentMonth = latest.monthName;
                        AppState.currentMatchIndex = latest.matchIndex;
                        hasInitiallySelectedMonth = true;
                        if (isMvpLink) currentMatchSubtab = 'mvp';
                        return;
                    }
                }
                for (const mName of getSortedMonths()) {
                    const matches = AppState.months[mName]?.matches || [];
                    const idx = matches.findIndex(m => m.date === targetMatchDate);
                    if (idx !== -1) {
                        AppState.currentMonth = mName;
                        AppState.currentMatchIndex = idx;
                        hasInitiallySelectedMonth = true;
                        if (isMvpLink) currentMatchSubtab = 'mvp';
                        if (getDaysSinceDate(targetMatchDate) > 3) {
                            try {
                                const cleanUrl = new URL(window.location.href);
                                ['match', 'mtv', 'mvp', 'vote', 'glosuj'].forEach(k => cleanUrl.searchParams.delete(k));
                                window.history.replaceState({}, document.title, cleanUrl.toString());
                            } catch (e) {}
                        }
                        return;
                    }
                }
            }

            // Okres pomeczowy (dla gry 2x/tydz.): w ten sam wieczór (daysAgo === 0) lub następnego dnia jeśli gracz jeszcze nie głosował
            const latestPlayed = getLatestPlayedMatchInfo();
            if (latestPlayed && latestPlayed.daysAgo >= 0 && latestPlayed.daysAgo <= 1) {
                const isFinished = isMvpVotingFinished(latestPlayed.match);
                const attendees = getMatchPlayingSquad(latestPlayed.match);
                const isAttendee = Boolean(loggedPlayer && attendees.includes(loggedPlayer));
                const hasVoted = Boolean(loggedPlayer && latestPlayed.match.votes && latestPlayed.match.votes[loggedPlayer]);

                if (latestPlayed.daysAgo === 0 || (!isFinished && isAttendee && !hasVoted)) {
                    AppState.currentMonth = latestPlayed.monthName;
                    AppState.currentMatchIndex = latestPlayed.matchIndex;
                    hasInitiallySelectedMonth = true;
                    if (!isFinished && isAttendee && !hasVoted) {
                        currentMatchSubtab = 'mvp';
                    }
                    return;
                }
            }

            // Najbliższy nierozpoczęty / trwający mecz
            const globalUpcomingDate = getGlobalUpcomingMatchDate();
            const sortedMonths = getSortedMonths();
            if (globalUpcomingDate) {
                for (const mName of sortedMonths) {
                    const matches = AppState.months[mName]?.matches || [];
                    const idx = matches.findIndex(m => m.date === globalUpcomingDate);
                    if (idx !== -1) {
                        AppState.currentMonth = mName;
                        AppState.currentMatchIndex = idx;
                        hasInitiallySelectedMonth = true;
                        return;
                    }
                }
            }

            const curCalMonth = findCurrentCalendarMonthKey(AppState);
            if (curCalMonth && AppState.months && AppState.months[curCalMonth]) {
                AppState.currentMonth = curCalMonth;
                const matches = AppState.months[curCalMonth].matches || [];
                AppState.currentMatchIndex = Math.max(0, matches.length - 1);
                hasInitiallySelectedMonth = true;
                return;
            }

            const targetMonth = sortedMonths[sortedMonths.length - 1] || AppState.currentMonth;
            if (targetMonth && AppState.months[targetMonth]) {
                AppState.currentMonth = targetMonth;
                const matches = AppState.months[targetMonth].matches || [];
                AppState.currentMatchIndex = Math.max(0, matches.length - 1);
            }
            hasInitiallySelectedMonth = true;
        }
