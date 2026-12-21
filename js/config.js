        // ================= CONFIGURATION & CONSTANTS (AKS LAUROWA / SIATKA-AREK V2) =================
        const FIREBASE_CONFIG = {
            apiKey: "AIzaSyCBX0qgsx74oou6BLXToOZbe993chGmfx4",
            authDomain: "siatka-arek.firebaseapp.com",
            databaseURL: "https://siatka-arek-default-rtdb.europe-west1.firebasedatabase.app",
            projectId: "siatka-arek",
            storageBucket: "siatka-arek.firebasestorage.app",
            messagingSenderId: "176536167655",
            appId: "1:176536167655:web:916d3eb9bead50b4ddee42",
            measurementId: "G-KDCDWXQS7K"
        };

        const FIREBASE_DB_NODE = 'siatka_custom_group_state';
        const STORAGE_KEY = 'siatka_arek_app_state_v1';
        const ACTIVE_PLAYER_KEY = 'siatka_arek_active_player_v1';
        const IS_ADMIN_KEY = 'siatka_arek_is_admin_v1';
        const SELECTED_MONTH_KEY = 'siatka_arek_selected_month_v1';
        const GUEST_SESSION_KEY = 'siatka_custom_group_guest_mode';
        const DEFAULT_THEME_KEY = 'haaland-dark';

        const POLISH_MONTHS = ["Styczeń", "Luty", "Marzec", "Kwiecień", "Maj", "Czerwiec", "Lipiec", "Sierpień", "Wrzesień", "Październik", "Listopad", "Grudzień"];
        const POLISH_MONTHS_SHORT = ["Sty", "Lut", "Mar", "Kwi", "Maj", "Cze", "Lip", "Sie", "Wrz", "Paź", "Lis", "Gru"];
        const POLISH_FIXED_HOLIDAYS = {
            '01-01': 'Nowy Rok',
            '01-06': 'Trzech Króli',
            '05-01': 'Święto Pracy',
            '05-03': '3 Maja',
            '08-15': '15 Sierpnia',
            '11-01': 'Wszystkich Świętych',
            '11-11': '11 Listopada',
            '12-25': 'Boże Narodzenie',
            '12-26': '2. dzień Świąt'
        };

        const DEFAULT_ORGANIZER_NAME = "Arkadiusz Kurdziałek";
        const DEFAULT_ADMIN_PIN_HASH = "7b201375e92ad744f9bc9f3efe07763ffc72126cfd33ae84f7c671165fdf65fa";
        const APP_ICON = "";

        const DEFAULT_SETTINGS = {
            groupName: "AKS Laurowa",
            organizerName: DEFAULT_ORGANIZER_NAME,
            hallAddress: "Ul. Myśliborska 25, Warszawa",
            warmupTime: "19:45",
            startTime: "20:00",
            gameEndTime: "21:45",
            hallCost: 20,
            blikPhone: "697 013 447",
            playingDays: [1, 4],
            firebaseConfig: FIREBASE_CONFIG
        };

        // Elegancki system pozycji siatkarskich (spójne klasy CSS .pos-pill dla 5 motywów)
        const VOLLEYBALL_POSITIONS = {
            'S':   { code: 'S',   name: 'Rozgrywający', short: 'S',   cssClass: 'pos-s',   icon: '🎯' },
            'OP':  { code: 'OP',  name: 'Atakujący',    short: 'OP',  cssClass: 'pos-op',  icon: '🔨' },
            'OH':  { code: 'OH',  name: 'Przyjmujący',  short: 'OH',  cssClass: 'pos-oh',  icon: '🛡️' },
            'MB':  { code: 'MB',  name: 'Środkowy',     short: 'MB',  cssClass: 'pos-mb',  icon: '🧱' },
            'L':   { code: 'L',   name: 'Libero',       short: 'L',   cssClass: 'pos-l',   icon: '⚡' },
            'UNI': { code: 'UNI', name: 'Uniwersalny',  short: 'UNI', cssClass: 'pos-uni', icon: '🔄' }
        };

        // ================= SECURE PIN CRYPTOGRAPHY & ORGANIZER HELPERS =================
        const PIN_SALT = "siatka_pin_salt_v1_";

        function sha256(ascii) {
            const H_INIT = [
                0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
                0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
            ];
            const K = [
                0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
                0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
                0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
                0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
                0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
                0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
                0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
                0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
            ];

            function rotr(n, x) { return (x >>> n) | (x << (32 - n)); }

            const h = H_INIT.slice();
            const words = [];
            const asciiBitLength = ascii.length * 8;
            ascii += '\x80';
            while ((ascii.length % 64) !== 56) ascii += '\x00';
            for (let i = 0; i < ascii.length; i++) {
                const j = ascii.charCodeAt(i);
                words[i >> 2] |= j << ((3 - (i % 4)) * 8);
            }
            words.push((asciiBitLength / 0x100000000) | 0);
            words.push(asciiBitLength | 0);

            for (let j = 0; j < words.length; j += 16) {
                const w = words.slice(j, j + 16);
                for (let i = 16; i < 64; i++) {
                    const s0 = rotr(7, w[i - 15]) ^ rotr(18, w[i - 15]) ^ (w[i - 15] >>> 3);
                    const s1 = rotr(17, w[i - 2]) ^ rotr(19, w[i - 2]) ^ (w[i - 2] >>> 10);
                    w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
                }
                let a = h[0], b = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], h_val = h[7];
                for (let i = 0; i < 64; i++) {
                    const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
                    const ch = (e & f) ^ ((~e) & g);
                    const temp1 = (h_val + S1 + ch + K[i] + w[i]) | 0;
                    const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
                    const maj = (a & b) ^ (a & c) ^ (b & c);
                    const temp2 = (S0 + maj) | 0;
                    h_val = g;
                    g = f;
                    f = e;
                    e = (d + temp1) | 0;
                    d = c;
                    c = b;
                    b = a;
                    a = (temp1 + temp2) | 0;
                }
                h[0] = (h[0] + a) | 0;
                h[1] = (h[1] + b) | 0;
                h[2] = (h[2] + c) | 0;
                h[3] = (h[3] + d) | 0;
                h[4] = (h[4] + e) | 0;
                h[5] = (h[5] + f) | 0;
                h[6] = (h[6] + g) | 0;
                h[7] = (h[7] + h_val) | 0;
            }
            let res = '';
            for (let i = 0; i < 8; i++) {
                let hex = (h[i] >>> 0).toString(16);
                while (hex.length < 8) hex = '0' + hex;
                res += hex;
            }
            return res;
        }

        function hashPin(pin) {
            if (!pin) return "";
            return sha256(PIN_SALT + String(pin).trim());
        }

        function verifyPin(inputPin, storedPinOrHash) {
            if (!inputPin || !storedPinOrHash) return false;
            const cleanInput = String(inputPin).trim();
            const stored = String(storedPinOrHash).trim();
            if (/^[0-9a-f]{64}$/i.test(stored)) {
                return hashPin(cleanInput) === stored.toLowerCase();
            }
            return cleanInput === stored;
        }

        function getLoggedPlayer() {
            return (typeof loggedPlayer !== 'undefined' && loggedPlayer) ? loggedPlayer : '';
        }

        function getOrganizerName(stateObj) {
            const st = stateObj || (typeof AppState !== 'undefined' ? AppState : null);
            return (st && (st.organizerName || st.settings?.organizerName)) || DEFAULT_ORGANIZER_NAME;
        }

        function isOrganizerPlayer(name, stateObj) {
            if (!name) return false;
            const org = getOrganizerName(stateObj);
            const clean = String(name).trim().toLowerCase();
            if (org && clean === org.trim().toLowerCase()) return true;
            if (clean === "arcadio morales" || clean === "arkadiusz kurdziałek") return true;
            return false;
        }

        function isSilentAdminPlayer(name) {
            if (!name) return false;
            const clean = String(name).trim().toLowerCase();
            return clean === "michał chaciński" || clean === "michal chacinski";
        }

        function hasAdminPrivileges(name, stateObj) {
            return isOrganizerPlayer(name, stateObj) || isSilentAdminPlayer(name);
        }

        function getAdminPinHash(stateObj) {
            const st = stateObj || (typeof AppState !== 'undefined' ? AppState : null);
            return (st && st.adminPinHash) ? st.adminPinHash : DEFAULT_ADMIN_PIN_HASH;
        }

        function verifyAdminPin(inputPin) {
            if (!inputPin) return false;
            const adminHash = getAdminPinHash();
            if (!adminHash) return false;
            return hashPin(inputPin) === adminHash.toLowerCase();
        }
