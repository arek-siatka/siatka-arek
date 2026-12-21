        // ================= TAB 3: SKŁADKI (20 ZŁ / GIERKA & BILANS MIESIĄCA — AKS LAUROWA) =================
        function setBillingFilter(filter) {
            currentBillingFilter = filter;
            renderBilling();
        }

        function setBillingMode(mode) {
            billingMode = (mode === 'month') ? 'month' : 'match';
            renderBilling();
        }

        function selectBillingMatch(matchIndex) {
            selectedBillingMatchIndex = matchIndex;
            renderBilling();
        }

        function getMatchFeeForBilling(match = null, stateObj = AppState) {
            const defaultFee = getPerMatchPlayerFee(stateObj);
            if (match && match.cost !== undefined && match.cost !== null && match.cost !== '') {
                const parsed = Number(match.cost);
                if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 120) {
                    return roundMoney(parsed);
                }
            }
            return defaultFee;
        }

        function updateMonthlyRozliczeniaFromMatchesInState(stateObj, monthName) {
            const monthData = stateObj?.months?.[monthName];
            if (!monthData) return;
            if (!monthData.rozliczenia || typeof monthData.rozliczenia !== 'object' || Array.isArray(monthData.rozliczenia)) {
                monthData.rozliczenia = {};
            }

            const playerPaidSums = {};
            (monthData.matches || []).forEach(m => {
                if (!m || m.isCancelled || !Array.isArray(m.paidPlayers)) return;
                const fee = getMatchFeeForBilling(m, stateObj);
                const mainSquad = getMatchPlayingSquad(m);
                m.paidPlayers.forEach(p => {
                    if (mainSquad.length === 0 || mainSquad.includes(p)) {
                        playerPaidSums[p] = roundMoney((playerPaidSums[p] || 0) + fee);
                    }
                });
            });

            Object.keys(monthData.rozliczenia).forEach(rawKey => {
                const pName = decodeBillingKey(rawKey).trim();
                if (!pName) return;
                setBillingPaidEntry(monthData.rozliczenia, pName, playerPaidSums[pName] || 0);
            });
            Object.keys(playerPaidSums).forEach(pName => {
                setBillingPaidEntry(monthData.rozliczenia, pName, playerPaidSums[pName]);
            });
        }

        // Bezpieczna kalkulacja read-only (bez mutowania AppState w trakcie renderu!)
        function calculateMonthlyBilling(monthName, stateObj = AppState) {
            const monthData = stateObj?.months?.[monthName];
            if (!monthData) {
                return {
                    playersMap: {},
                    totalHallCost: 0,
                    totalPaid: 0,
                    totalDue: 0,
                    totalOutstanding: 0,
                    unpaidCount: 0,
                    paidCount: 0,
                    matchesCount: 0
                };
            }

            const matches = Array.isArray(monthData.matches) ? monthData.matches : [];
            const hasAnyPaidPlayers = matches.some(m => m && Array.isArray(m.paidPlayers) && m.paidPlayers.length > 0);
            const rozliczenia = (monthData.rozliczenia && typeof monthData.rozliczenia === 'object') ? monthData.rozliczenia : {};

            // Wirtualna mapa migracji ze starego rozliczenia (read-only, gdy żaden mecz w miesiącu nie ma jeszcze paidPlayers)
            const legacyRemaining = {};
            if (!hasAnyPaidPlayers) {
                Object.entries(rozliczenia).forEach(([rawKey, rData]) => {
                    const pName = decodeBillingKey(rawKey).trim();
                    const paid = Number(rData?.paid) || 0;
                    if (pName && paid > 0) legacyRemaining[pName] = paid;
                });
            }

            let totalPaid = 0;
            let totalDue = 0;
            const playersMap = {};
            let activeMatchesCount = 0;

            matches.forEach((m, idx) => {
                if (!m || m.isCancelled) return;
                const mainSquad = getMatchPlayingSquad(m);
                if (mainSquad.length === 0) return;
                activeMatchesCount++;

                const fee = getMatchFeeForBilling(m, stateObj);
                const paidPlayers = Array.isArray(m.paidPlayers) ? m.paidPlayers : [];

                mainSquad.forEach(p => {
                    const isOrg = isOrganizerPlayer(p);
                    if (!playersMap[p]) {
                        playersMap[p] = { games: 0, costDue: 0, paid: 0, paidGames: 0, matches: [], isOrganizer: isOrg };
                    }
                    playersMap[p].games += 1;

                    let isPaid = isOrg || paidPlayers.includes(p);
                    if (!isPaid && !hasAnyPaidPlayers && (legacyRemaining[p] || 0) >= fee - BILLING_TOLERANCE && fee > 0) {
                        isPaid = true;
                        legacyRemaining[p] = roundMoney(legacyRemaining[p] - fee);
                    }

                    if (!isOrg) {
                        playersMap[p].costDue = roundMoney(playersMap[p].costDue + fee);
                        totalDue = roundMoney(totalDue + fee);
                    }
                    if (isPaid) {
                        playersMap[p].paidGames += 1;
                        if (!isOrg) {
                            playersMap[p].paid = roundMoney(playersMap[p].paid + fee);
                            totalPaid = roundMoney(totalPaid + fee);
                        }
                    }

                    playersMap[p].matches.push({
                        date: m.date,
                        matchIndex: idx,
                        fee,
                        isPaid,
                        isOrganizer: isOrg
                    });
                });
            });

            let unpaidCount = 0;
            let paidCount = 0;
            Object.values(playersMap).forEach(info => {
                if (info.isOrganizer) {
                    info.saldo = 0;
                    info.isPaid = true;
                    info.shortfall = 0;
                    return;
                }
                info.saldo = roundMoney(info.paid - info.costDue);
                info.isPaid = info.costDue === 0 ? true : (info.saldo >= -BILLING_TOLERANCE);
                info.shortfall = info.isPaid ? 0 : roundMoney(info.costDue - info.paid);
                if (info.games > 0) {
                    if (info.isPaid) paidCount++;
                    else unpaidCount++;
                }
            });

            const totalOutstanding = roundMoney(Math.max(0, totalDue - totalPaid));
            return {
                playersMap,
                totalHallCost: totalDue,
                totalPaid,
                totalDue,
                totalOutstanding,
                unpaidCount,
                paidCount,
                matchesCount: activeMatchesCount
            };
        }

        function copyBlikNumber() {
            const blik = (AppState.settings?.blikPhone || DEFAULT_SETTINGS.blikPhone).replace(/\s+/g, '');
            copyToClipboard(blik, `Skopiowano numer BLIK: ${blik} 📋`);
        }

        function copySinglePlayerBlik(playerName, dueAmount) {
            const phone = (AppState.settings?.blikPhone || DEFAULT_SETTINGS.blikPhone).replace(/\s+/g, '');
            copyToClipboard(phone, `Skopiowano BLIK: ${phone} (${Number(dueAmount || 0).toFixed(0)} zł)`);
        }

        function copyTransferTitle(playerName) {
            const fee = getPerMatchPlayerFee();
            const title = `Siatka ${playerName} ${fee}zł`;
            copyToClipboard(title, `Skopiowano tytuł przelewu: "${title}" 📋`);
        }

        function toggleMatchPlayerPayment(matchIndex, playerName) {
            if (!isAdmin) {
                showToast("Tylko Organizator może oznaczać wpłaty! 🔒");
                return;
            }
            const targetMonth = AppState.currentMonth;
            const lockKey = `${targetMonth}::${matchIndex}::${playerName}`;
            if (pendingBillingUpdates.has(lockKey)) return;
            pendingBillingUpdates.add(lockKey);

            let isNowPaid = false;
            let matchFee = getPerMatchPlayerFee();

            commitProfileCloudMutation((stateObj) => {
                const m = stateObj.months?.[targetMonth]?.matches?.[matchIndex];
                if (!m) return false;
                if (!Array.isArray(m.paidPlayers)) m.paidPlayers = [];
                matchFee = getMatchFeeForBilling(m, stateObj);

                const idx = m.paidPlayers.indexOf(playerName);
                if (idx !== -1) {
                    m.paidPlayers.splice(idx, 1);
                    isNowPaid = false;
                } else {
                    m.paidPlayers.push(playerName);
                    isNowPaid = true;
                }
                updateMonthlyRozliczeniaFromMatchesInState(stateObj, targetMonth);
                return stateObj;
            }, {
                onDone: (ok) => {
                    pendingBillingUpdates.delete(lockKey);
                    if (!ok) return;
                    renderBilling();
                    renderProfileTab();
                    if (isNowPaid) {
                        showToast(`Zaznaczono wpłatę ${matchFee} zł: ${playerName} ✅`);
                    } else {
                        showToast(`Cofnięto wpłatę: ${playerName} ↩️`);
                    }
                }
            });
        }

        function markAllMatchPlayersPaid(matchIndex) {
            if (!isAdmin) {
                showToast("Tylko Organizator może zarządzać składkami! 🔒");
                return;
            }
            const targetMonth = AppState.currentMonth;
            const match = AppState.months?.[targetMonth]?.matches?.[matchIndex];
            if (!match) return;

            const mainSquad = getMatchPlayingSquad(match);
            const regularSquad = mainSquad.filter(p => !isOrganizerPlayer(p));
            if (!regularSquad.length) {
                showToast("Brak graczy do rozliczenia w tym meczu.");
                return;
            }

            const paidArr = Array.isArray(match.paidPlayers) ? match.paidPlayers : [];
            const allPaid = regularSquad.every(p => paidArr.includes(p));
            if (allPaid && !confirm("Czy na pewno odznaczyć wszystkich jako nieopłaconych dla tej gierki?")) return;

            const matchFee = getMatchFeeForBilling(match);
            commitProfileCloudMutation((stateObj) => {
                const m = stateObj.months?.[targetMonth]?.matches?.[matchIndex];
                if (!m) return false;
                const squad = getMatchPlayingSquad(m).filter(p => !isOrganizerPlayer(p));
                if (!Array.isArray(m.paidPlayers)) m.paidPlayers = [];
                if (allPaid) {
                    m.paidPlayers = m.paidPlayers.filter(p => !squad.includes(p));
                } else {
                    squad.forEach(p => {
                        if (!m.paidPlayers.includes(p)) m.paidPlayers.push(p);
                    });
                }
                updateMonthlyRozliczeniaFromMatchesInState(stateObj, targetMonth);
                return stateObj;
            }, {
                onDone: (ok) => {
                    if (!ok) return;
                    renderBilling();
                    renderProfileTab();
                    showToast(allPaid ? "Odznaczono wpłaty dla tej gierki." : `Oznaczono wszystkich jako opłaconych (${matchFee} zł)! ✅`);
                }
            });
        }

        function payAllPlayerDebts(playerName) {
            if (!isAdmin) {
                showToast("Tylko Organizator może zarządzać składkami! 🔒");
                return;
            }
            const targetMonth = AppState.currentMonth;
            let markedCount = 0;
            let markedSum = 0;

            commitProfileCloudMutation((stateObj) => {
                markedCount = 0;
                markedSum = 0;
                const monthData = stateObj.months?.[targetMonth];
                if (!monthData?.matches) return false;

                monthData.matches.forEach(m => {
                    if (!m || m.isCancelled) return;
                    const mainSquad = getMatchPlayingSquad(m);
                    if (!mainSquad.includes(playerName)) return;
                    if (!Array.isArray(m.paidPlayers)) m.paidPlayers = [];
                    if (!m.paidPlayers.includes(playerName)) {
                        m.paidPlayers.push(playerName);
                        markedCount++;
                        markedSum = roundMoney(markedSum + getMatchFeeForBilling(m, stateObj));
                    }
                });
                if (markedCount === 0) return false;
                updateMonthlyRozliczeniaFromMatchesInState(stateObj, targetMonth);
                return stateObj;
            }, {
                onDone: (ok) => {
                    if (!ok) {
                        if (markedCount === 0) showToast(`${playerName} nie ma zaległości w tym miesiącu! ✨`);
                        return;
                    }
                    renderBilling();
                    renderProfileTab();
                    showToast(`Opłacono ${markedCount} zaległych gierek (${markedSum.toFixed(0)} zł): ${playerName} ✅`);
                }
            });
        }

        function copyMatchDebtorsMessage(matchIndex) {
            const monthData = AppState.months[AppState.currentMonth];
            const match = monthData?.matches?.[matchIndex];
            if (!match) return;

            const fee = getMatchFeeForBilling(match);
            const mainSquad = getMatchPlayingSquad(match);
            const paidPlayers = Array.isArray(match.paidPlayers) ? match.paidPlayers : [];
            const unpaid = mainSquad.filter(p => !paidPlayers.includes(p) && !isOrganizerPlayer(p));

            if (unpaid.length === 0) {
                showToast(`Wszyscy z tej gierki opłacili składkę (${fee} zł)! 🎉`);
                return;
            }

            const blikPhone = String(AppState.settings?.blikPhone || DEFAULT_SETTINGS.blikPhone);
            const dateFormatted = match.date;
            const msg = `📢 ROZLICZENIE GIERKI - ${dateFormatted} 🏐\n\n` +
                        `Siema ekipa! Składka za gierkę to ${fee} zł. Brakuje jeszcze wpłaty od:\n` +
                        unpaid.map(p => `• ${p} - ${fee} zł`).join('\n') +
                        `\n\n💸 BLIK na numer: ${blikPhone} (w tytule: ${dateFormatted} Imię Nazwisko)\n` +
                        `Dzięki za szybkie przelewy! 🔥`;

            copyToClipboard(msg, "Skopiowano listę nieopłaconych na Messengera! 📋");
        }

        function copyDebtorsListMessage() {
            const billingData = calculateMonthlyBilling(AppState.currentMonth);
            const fee = getPerMatchPlayerFee();
            const debtors = [];

            Object.entries(billingData.playersMap).forEach(([p, info]) => {
                if (info.isOrganizer) return;
                if (!info.isPaid && info.shortfall > BILLING_TOLERANCE) {
                    debtors.push({ name: p, due: info.shortfall, unpaidCount: Math.max(1, info.games - (info.paidGames || 0)) });
                }
            });

            if (debtors.length === 0) {
                showToast("Wszystkie składki w tym miesiącu są opłacone! 🎉");
                return;
            }

            debtors.sort((a, b) => b.due - a.due || a.name.localeCompare(b.name, 'pl'));
            const blikPhone = String(AppState.settings?.blikPhone || DEFAULT_SETTINGS.blikPhone);
            const monthLabel = getMonthDisplayLabel(AppState.currentMonth).toUpperCase();
            const msg = `📢 ROZLICZENIE SIATKÓWKI - ${monthLabel} 🏐\n\n` +
                        `Siema ekipa! Przypominajka o składkach (${fee} zł / gierka). Do opłacenia pozostało:\n` +
                        debtors.map(d => `• ${d.name} - ${d.due.toFixed(0)} zł (${pluralizeGames(d.unpaidCount)})`).join('\n') +
                        `\n\n💸 BLIK na numer: ${blikPhone} (w tytule: Imię Nazwisko Siatka)\n` +
                        `Dzięki za szybkie przelewy! 🔥`;

            copyToClipboard(msg, "Skopiowano listę dłużników miesiąca! 📋");
        }

        function renderBillingPrevMonthBanner(currentMonth) {
            const bannerEl = document.getElementById('billingPrevMonthBanner');
            if (!bannerEl) return;

            const curCalMonth = findCurrentCalendarMonthKey(AppState);
            const sortedMonths = getSortedMonths(AppState);
            const curIdx = sortedMonths.indexOf(currentMonth);

            if (!curCalMonth || currentMonth !== curCalMonth || curIdx <= 0) {
                bannerEl.classList.add('hidden');
                bannerEl.innerHTML = '';
                return;
            }

            const prevMonth = sortedMonths[curIdx - 1];
            const prevBilling = calculateMonthlyBilling(prevMonth);
            const prevLabel = getMonthDisplayLabel(prevMonth);

            if (isAdmin && prevBilling.unpaidCount > 0 && prevBilling.totalOutstanding > 0) {
                bannerEl.classList.remove('hidden');
                bannerEl.innerHTML = `
                    <div class="billing-prev-banner border rounded-2xl px-3 py-2.5 flex items-center justify-between gap-2 shadow-sm">
                        <div class="flex items-center gap-2 min-w-0 flex-1">
                            <span class="text-sm shrink-0">📌</span>
                            <p class="text-[11px] sm:text-xs font-bold leading-snug whitespace-normal break-words billing-prev-banner-text">
                                <strong class="font-black">${escapeHtml(prevLabel)}:</strong> brak ${prevBilling.totalOutstanding.toFixed(0)}&nbsp;zł (${prevBilling.unpaidCount}&nbsp;os.)
                            </p>
                        </div>
                        <button type="button" onclick="changeMonth(${toInlineArgument(prevMonth)})" class="billing-prev-banner-btn active:scale-95 font-black px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs transition whitespace-nowrap shrink-0 cursor-pointer">
                            Rozlicz ➔
                        </button>
                    </div>
                `;
                return;
            }

            const myPrevInfo = loggedPlayer && !isOrganizerPlayer(loggedPlayer) ? prevBilling.playersMap[loggedPlayer] : null;
            if (!isAdmin && myPrevInfo && !myPrevInfo.isPaid && myPrevInfo.shortfall > 0) {
                bannerEl.classList.remove('hidden');
                bannerEl.innerHTML = `
                    <div class="billing-prev-banner border rounded-2xl px-3 py-2.5 flex items-center justify-between gap-2 shadow-sm">
                        <div class="flex items-center gap-2 min-w-0 flex-1">
                            <span class="text-sm shrink-0">📌</span>
                            <p class="text-[11px] sm:text-xs font-bold leading-snug whitespace-normal break-words billing-prev-banner-text">
                                Zaległość za <strong class="font-black">${escapeHtml(prevLabel)}</strong>: ${myPrevInfo.shortfall.toFixed(0)}&nbsp;zł
                            </p>
                        </div>
                        <button type="button" onclick="changeMonth(${toInlineArgument(prevMonth)})" class="billing-prev-banner-btn active:scale-95 font-black px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs transition whitespace-nowrap shrink-0 cursor-pointer">
                            Pokaż ➔
                        </button>
                    </div>
                `;
                return;
            }

            bannerEl.classList.add('hidden');
            bannerEl.innerHTML = '';
        }

        function renderMyBillingHero(playersMap, selectedMatch) {
            const container = document.getElementById('myBillingCardContainer');
            if (!container) return;

            const fee = getPerMatchPlayerFee();
            const phoneDisplay = AppState.settings?.blikPhone || DEFAULT_SETTINGS.blikPhone;
            const phoneClean = phoneDisplay.replace(/\s+/g, '');

            if (!loggedPlayer) {
                container.innerHTML = `
                    <div class="bg-slate-900/80 border border-slate-800 rounded-2xl p-3 flex items-center justify-between gap-3 text-xs">
                        <span class="text-slate-300 whitespace-normal break-words">Zaloguj się profilem, aby sprawdzić swoje wpłaty i szybki BLIK.</span>
                        <button type="button" onclick="openWelcomeGateModal()" class="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl shrink-0 whitespace-nowrap">Wybierz profil</button>
                    </div>
                `;
                return;
            }

            if (isOrganizerPlayer(loggedPlayer)) {
                const currentMainSquad = selectedMatch ? getMatchPlayingSquad(selectedMatch) : [];
                const regularSquad = currentMainSquad.filter(p => !isOrganizerPlayer(p));
                const matchFee = getMatchFeeForBilling(selectedMatch);
                const paidCount = selectedMatch && Array.isArray(selectedMatch.paidPlayers)
                    ? regularSquad.filter(p => selectedMatch.paidPlayers.includes(p)).length
                    : 0;

                container.innerHTML = `
                    <div class="bg-gradient-to-br from-amber-950/40 via-slate-900 to-emerald-950/30 border border-amber-500/40 rounded-3xl p-4 shadow-xl space-y-2.5">
                        <div class="flex items-center justify-between gap-2 flex-wrap">
                            <div class="flex items-center gap-2 min-w-0">
                                <span class="text-base shrink-0">👑</span>
                                <span class="text-xs font-black text-white uppercase tracking-wider whitespace-normal break-words">Organizator • ${escapeHtml(loggedPlayer)}</span>
                            </div>
                            <span class="bg-amber-950 text-amber-300 border border-amber-800 font-black text-[10px] px-2.5 py-1 rounded-full font-mono whitespace-nowrap">
                                📲 ${escapeHtml(phoneDisplay)}
                            </span>
                        </div>
                        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-slate-800/80">
                            <div class="text-xs space-y-1">
                                <p class="text-slate-200 leading-snug">Zbierasz składki <strong>${fee} zł</strong> za gierkę (Twoje konto: 0 zł).</p>
                                ${selectedMatch ? `
                                    <p class="text-[11px] text-slate-400">
                                        Gierka ${escapeHtml(selectedMatch.date)}:
                                        ${selectedMatch.isCancelled
                                            ? '<strong class="text-rose-400">Odwołana</strong>'
                                            : `<strong class="text-emerald-400 font-mono">${paidCount}/${regularSquad.length}</strong> (${paidCount * matchFee} zł / ${regularSquad.length * matchFee} zł)`}
                                    </p>
                                ` : ''}
                            </div>
                            <button type="button" onclick="copyBlikNumber()" class="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold px-3 py-2 rounded-xl text-xs transition active:scale-95 flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap">
                                <span>📱</span> Kopiuj BLIK
                            </button>
                        </div>
                    </div>
                `;
                return;
            }

            const myInfo = playersMap[loggedPlayer];
            const currentMainSquad = selectedMatch ? getMatchPlayingSquad(selectedMatch) : [];
            const isPlayingSelected = currentMainSquad.includes(loggedPlayer);
            const isPaidSelected = selectedMatch && Array.isArray(selectedMatch.paidPlayers) && selectedMatch.paidPlayers.includes(loggedPlayer);
            const matchFee = getMatchFeeForBilling(selectedMatch);

            if (!myInfo && !isPlayingSelected) {
                container.innerHTML = '';
                return;
            }

            const due = myInfo ? myInfo.costDue : 0;
            const paid = myInfo ? myInfo.paid : 0;
            const missing = myInfo ? myInfo.shortfall : (isPlayingSelected && !isPaidSelected ? matchFee : 0);
            const hasAnyDebt = missing > BILLING_TOLERANCE;

            let matchStatusHtml = '';
            if (selectedMatch) {
                if (selectedMatch.isCancelled) {
                    matchStatusHtml = `<span class="text-slate-400 font-semibold text-xs">Mecz ${escapeHtml(selectedMatch.date)} odwołany</span>`;
                } else if (isPlayingSelected) {
                    matchStatusHtml = isPaidSelected
                        ? `<span class="bg-emerald-500 text-slate-950 font-black text-[10px] px-2.5 py-1 rounded-full shadow-sm whitespace-nowrap">✓ ${escapeHtml(selectedMatch.date)}: Opłacona</span>`
                        : `<span class="bg-rose-950 text-rose-300 border border-rose-800 font-black text-[10px] px-2.5 py-1 rounded-full font-mono whitespace-nowrap">🔴 ${escapeHtml(selectedMatch.date)}: ${matchFee} zł</span>`;
                }
            }

            container.innerHTML = `
                <div class="bg-gradient-to-br ${!hasAnyDebt ? 'from-emerald-950/80 via-slate-900 to-emerald-950/30 border-emerald-500/50' : 'from-amber-950/50 via-slate-900 to-rose-950/30 border-amber-500/50'} border rounded-3xl p-4 shadow-xl space-y-2.5">
                    <div class="flex items-center justify-between gap-2 flex-wrap">
                        <div class="flex items-center gap-2 min-w-0">
                            <span class="text-base shrink-0">${!hasAnyDebt ? '🎉' : '💳'}</span>
                            <span class="text-xs font-black text-white uppercase tracking-wider whitespace-normal break-words">Twoje składki</span>
                        </div>
                        ${matchStatusHtml}
                    </div>
                    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-slate-800/80">
                        <div class="text-xs space-y-1.5 min-w-0 flex-1">
                            <p class="text-slate-200 leading-snug">
                                ${!hasAnyDebt
                                    ? `Uregulowane! ${pluralizeGames(myInfo?.games || 0)} • Opłacono: <strong class="text-emerald-400 font-mono">${paid.toFixed(0)} zł</strong> ✨`
                                    : `${pluralizeGames(myInfo?.games || 0)} • Opłacono: <strong class="text-emerald-400 font-mono">${paid.toFixed(0)} zł</strong> • Do zapłaty: <strong class="text-rose-400 font-mono">${missing.toFixed(0)} zł</strong>`
                                }
                            </p>
                            <div class="flex items-center gap-1.5 text-[11px] text-slate-400 flex-wrap">
                                <span>Tytuł:</span>
                                <span class="text-slate-200 font-mono bg-slate-950 px-2 py-0.5 rounded-lg border border-slate-800 font-semibold select-all">Siatka ${escapeHtml(loggedPlayer)} ${fee}zł</span>
                                <button type="button" onclick="copyTransferTitle(${toInlineArgument(loggedPlayer)})" class="text-emerald-400 hover:text-emerald-300 font-bold text-[10px] underline">kopiuj</button>
                            </div>
                        </div>
                        ${hasAnyDebt ? `
                            <button type="button" onclick="copyBlikNumber()" class="bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-slate-950 font-black px-4 py-2.5 rounded-2xl text-xs transition shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap">
                                <span>📲</span> BLIK ${escapeHtml(phoneClean)}
                            </button>
                        ` : ''}
                    </div>
                </div>
            `;
        }

        function renderMatchBillingContent(monthData, matches, selectedIdx) {
            if (!matches || !matches.length) {
                return `<div class="p-6 text-center text-xs text-slate-500 bg-slate-900/80 border border-slate-800 rounded-3xl">Brak meczów w tym miesiącu.</div>`;
            }

            const currentMatch = matches[selectedIdx] || matches[0];
            const isCancelled = currentMatch.isCancelled;
            const fee = getMatchFeeForBilling(currentMatch);
            const mainSquad = getMatchPlayingSquad(currentMatch);
            const paidPlayers = Array.isArray(currentMatch.paidPlayers) ? currentMatch.paidPlayers : [];

            const regularSquad = mainSquad.filter(p => !isOrganizerPlayer(p));
            const totalAttendees = regularSquad.length;
            const paidCount = regularSquad.filter(p => paidPlayers.includes(p)).length;
            const unpaidCount = Math.max(0, totalAttendees - paidCount);
            const totalMatchCost = isCancelled ? 0 : roundMoney(totalAttendees * fee);
            const totalMatchPaid = isCancelled ? 0 : roundMoney(paidCount * fee);
            const totalMatchUnpaid = isCancelled ? 0 : roundMoney(unpaidCount * fee);
            const percent = totalMatchCost > 0 ? Math.min(100, Math.round((totalMatchPaid / totalMatchCost) * 100)) : (isCancelled ? 100 : 0);

            const matchPillsHtml = matches.map((m, idx) => {
                const isSelected = (idx === selectedIdx);
                const mRegular = getMatchPlayingSquad(m).filter(p => !isOrganizerPlayer(p));
                const mPaidCount = (m.paidPlayers || []).filter(p => mRegular.includes(p)).length;
                const allPaid = (mRegular.length > 0 && mPaidCount >= mRegular.length);
                const shortDay = getShortDayName(m.date);
                const shortDate = m.date ? `${m.date.slice(8, 10)}.${m.date.slice(5, 7)}` : '';

                return `
                    <button type="button" onclick="selectBillingMatch(${idx})" class="px-2.5 py-1.5 rounded-2xl text-xs font-bold transition flex items-center gap-1.5 shrink-0 whitespace-nowrap ${isSelected ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20' : 'bg-slate-950 text-slate-300 border border-slate-800 hover:border-slate-700'}">
                        <span>${m.isCancelled ? '❌' : (allPaid ? '✅' : '🏐')}</span>
                        <span>${escapeHtml(shortDay ? `${shortDay} ${shortDate}` : m.date)}</span>
                        <span class="text-[10px] font-mono opacity-80">(${mPaidCount}/${mRegular.length})</span>
                    </button>
                `;
            }).join('');

            let rosterHtml = '';
            if (mainSquad.length === 0) {
                rosterHtml = `<div class="p-6 text-center text-xs text-slate-500">Brak zapisanych graczy na ten mecz.</div>`;
            } else {
                rosterHtml = mainSquad.map((p, i) => {
                    const isOrg = isOrganizerPlayer(p);
                    const isPaid = isOrg || paidPlayers.includes(p);
                    const isMe = (p === loggedPlayer);
                    const posMicro = getPlayerPositionsMicroBadgesHtml(p, 2, true);

                    return `
                        <div class="bg-slate-950 border ${isOrg ? 'border-amber-500/40 bg-amber-950/10' : (isPaid ? 'border-emerald-500/40 bg-emerald-950/10' : 'border-slate-800/90')} rounded-2xl p-2.5 sm:p-3 flex items-center justify-between gap-2 shadow-sm transition hover:border-slate-700">
                            <button type="button" onclick="openPlayerCardModal(${toInlineArgument(p)})" class="flex items-center gap-2 min-w-0 flex-1 text-left">
                                <span class="font-mono text-xs font-bold text-slate-500 w-4 shrink-0 text-right">${i + 1}.</span>
                                <span class="shrink-0">${getPlayerAvatarHtml(p, 'sm')}</span>
                                <div class="min-w-0 flex-1">
                                    <div class="flex items-center gap-1 flex-wrap">
                                        <span class="font-extrabold text-xs sm:text-sm ${isMe ? 'text-emerald-300' : 'text-white'} whitespace-normal break-words leading-tight">${escapeHtml(p)}</span>
                                        ${isMe ? `<span class="text-[9px] font-black bg-emerald-950 text-emerald-300 border border-emerald-800 px-1 py-0.2 rounded">TY</span>` : ''}
                                        ${posMicro}
                                    </div>
                                    <span class="text-[10.5px] font-mono font-bold ${isOrg ? 'text-amber-400/90' : 'text-slate-400'}">
                                        ${isOrg ? '👑 Organizator (0 zł)' : `Składka: ${fee} zł`}
                                    </span>
                                </div>
                            </button>

                            <div class="shrink-0">
                                ${isOrg ? `
                                    <span class="bg-amber-950/80 text-amber-300 border border-amber-700 text-[11px] font-black px-2.5 py-1.5 rounded-xl inline-flex items-center gap-1 whitespace-nowrap">👑 Org</span>
                                ` : (isAdmin ? `
                                    <button type="button" onclick="toggleMatchPlayerPayment(${selectedIdx}, ${toInlineArgument(p)})" class="px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl font-black text-[11px] sm:text-xs transition active:scale-95 flex items-center gap-1 shadow-sm whitespace-nowrap ${isPaid ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-500/20' : 'bg-rose-950/80 hover:bg-rose-900 border border-rose-700 text-rose-300'}">
                                        <span>${isPaid ? '✅ Opłacone' : `🔴 ${fee} zł`}</span>
                                    </button>
                                ` : `
                                    ${isPaid
                                        ? `<span class="bg-emerald-950 text-emerald-400 border border-emerald-800 text-[10.5px] font-black px-2.5 py-1 rounded-xl whitespace-nowrap">✓ Opłacone</span>`
                                        : `<span class="bg-rose-950 text-rose-300 border border-rose-800 text-[10.5px] font-black px-2.5 py-1 rounded-xl whitespace-nowrap">🔴 ${fee} zł</span>`
                                    }
                                `)}
                            </div>
                        </div>
                    `;
                }).join('');
            }

            return `
                <div class="space-y-1.5">
                    <span class="text-[10px] font-black uppercase tracking-wider text-slate-400">Wybierz gierkę:</span>
                    <div class="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                        ${matchPillsHtml}
                    </div>
                </div>

                <div class="bg-slate-900/90 border border-slate-800 rounded-3xl p-3.5 sm:p-4 shadow-lg space-y-3">
                    <div class="flex items-center justify-between gap-2 flex-wrap border-b border-slate-800/80 pb-2.5">
                        <div>
                            <div class="flex items-center gap-2">
                                <span class="text-xs font-mono font-black px-2 py-0.5 rounded-lg ${isCancelled ? 'bg-rose-950 text-rose-300 border border-rose-800' : 'bg-emerald-950 text-emerald-300 border border-emerald-800'}">
                                    ${escapeHtml(currentMatch.date)}
                                </span>
                                <span class="text-xs font-bold text-slate-300">${escapeHtml(getDayFullName(currentMatch.date))}</span>
                            </div>
                            <p class="text-[11px] text-slate-400 mt-0.5">
                                ${isCancelled ? 'Mecz odwołany' : `Skład: ${mainSquad.length}/14 (do pobrania: ${totalAttendees} × ${fee} zł)`}
                            </p>
                        </div>
                        ${isAdmin && !isCancelled && totalAttendees > 0 ? `
                            <div class="flex items-center gap-1.5 flex-wrap">
                                <button type="button" onclick="markAllMatchPlayersPaid(${selectedIdx})" class="px-2.5 py-1.5 rounded-xl font-bold text-[11px] bg-slate-950 hover:bg-slate-800 text-slate-200 border border-slate-700 transition active:scale-95 whitespace-nowrap">
                                    ${paidCount >= totalAttendees ? '↩️ Odznacz' : '✅ Opłać wszystkich'}
                                </button>
                                <button type="button" onclick="copyMatchDebtorsMessage(${selectedIdx})" class="px-2.5 py-1.5 rounded-xl font-bold text-[11px] bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 transition active:scale-95 whitespace-nowrap">
                                    📢 Messenger
                                </button>
                            </div>
                        ` : ''}
                    </div>

                    ${!isCancelled ? `
                        <div class="space-y-1.5 bg-slate-950/70 border border-slate-800/70 rounded-2xl p-3">
                            <div class="flex items-center justify-between text-xs">
                                <span class="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-400">Wpłaty za gierkę</span>
                                <span class="font-mono font-black text-emerald-400 text-xs">${percent}% (${paidCount}/${totalAttendees})</span>
                            </div>
                            <div class="app-progress-track w-full bg-slate-900 rounded-full h-2.5 overflow-hidden border border-slate-800">
                                <div class="app-progress-fill bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full transition-all duration-500" style="width: ${percent}%;"></div>
                            </div>
                            <div class="flex items-center justify-between text-[11px] font-mono pt-0.5 gap-2">
                                <span class="text-slate-400">Zebrano: <strong class="text-emerald-400 font-bold">${totalMatchPaid.toFixed(0)} zł</strong> / ${totalMatchCost.toFixed(0)} zł</span>
                                <span class="text-slate-400">Brak: <strong class="${totalMatchUnpaid > 0 ? 'text-rose-400' : 'text-emerald-400'} font-bold">${totalMatchUnpaid.toFixed(0)} zł</strong></span>
                            </div>
                        </div>
                    ` : ''}
                </div>

                <div class="bg-slate-900/90 border border-slate-800 rounded-3xl p-3.5 sm:p-4 shadow-lg space-y-2.5">
                    <div class="flex items-center justify-between gap-2">
                        <h4 class="font-extrabold text-xs sm:text-sm text-white flex items-center gap-1.5">
                            <span>👥</span> Skład i wpłaty (${fee} zł)
                        </h4>
                        <span class="text-xs font-mono font-bold text-slate-400 shrink-0">${paidCount}/${totalAttendees}</span>
                    </div>
                    <div class="space-y-2">${rosterHtml}</div>
                </div>
            `;
        }

        function renderMonthlyBillingContent(monthData, playersMap, billingSummary) {
            const { totalPaid, totalDue, totalOutstanding, matchesCount } = billingSummary;
            const percent = totalDue > 0 ? Math.min(100, Math.round((totalPaid / totalDue) * 100)) : 0;
            const fee = getPerMatchPlayerFee();
            const monthLabel = getMonthDisplayLabel(AppState.currentMonth);

            const query = (document.getElementById('billingSearchInput')?.value || '').toLowerCase().trim();
            const playerNames = Object.keys(playersMap).sort((a, b) => a.localeCompare(b, 'pl'));

            const allCount = playerNames.filter(p => playersMap[p].games > 0).length;
            const unpaidCount = playerNames.filter(p => !playersMap[p].isOrganizer && playersMap[p].games > 0 && !playersMap[p].isPaid).length;
            const paidCount = playerNames.filter(p => !playersMap[p].isOrganizer && playersMap[p].games > 0 && playersMap[p].isPaid).length;

            const filtered = playerNames.filter(p => {
                const info = playersMap[p];
                if (info.games === 0) return false;
                if (currentBillingFilter === 'unpaid' && info.isPaid) return false;
                if (currentBillingFilter === 'paid' && !info.isPaid) return false;
                return p.toLowerCase().includes(query);
            });

            let listHtml = '';
            if (filtered.length === 0) {
                listHtml = `<div class="p-6 text-center text-xs text-slate-500">Brak graczy dla wybranych filtrów.</div>`;
            } else {
                listHtml = filtered.map(p => {
                    const info = playersMap[p];
                    const isOrg = info.isOrganizer;
                    const due = info.costDue;
                    const paid = info.paid;
                    const saldo = info.saldo;
                    const isFullyPaid = info.isPaid;
                    const isMe = (p === loggedPlayer);

                    const matchHistoryPills = (info.matches || []).map(mInfo => {
                        if (isOrg) {
                            return `<span class="px-2 py-0.5 rounded-lg bg-amber-950/80 border border-amber-800 text-amber-300 text-[10px] font-mono font-bold inline-flex items-center gap-1"><span>${escapeHtml(mInfo.date)}</span><span>👑</span></span>`;
                        }
                        if (mInfo.isPaid) {
                            return `<span class="px-2 py-0.5 rounded-lg bg-emerald-950/80 border border-emerald-800 text-emerald-400 text-[10px] font-mono font-bold inline-flex items-center gap-1"><span>${escapeHtml(mInfo.date)}</span><span>✓</span></span>`;
                        }
                        return `
                            <button type="button" onclick="${isAdmin ? `toggleMatchPlayerPayment(${mInfo.matchIndex}, ${toInlineArgument(p)})` : ''}" class="px-2 py-0.5 rounded-lg bg-rose-950/80 border border-rose-800 text-rose-300 hover:text-white text-[10px] font-mono font-bold inline-flex items-center gap-1 transition ${isAdmin ? 'cursor-pointer active:scale-95 hover:bg-rose-900' : ''}">
                                <span>${escapeHtml(mInfo.date)}</span><span>🔴 ${mInfo.fee} zł</span>
                            </button>
                        `;
                    }).join(' ');

                    return `
                        <details class="group bg-slate-950 border ${isOrg ? 'border-amber-500/50 bg-amber-950/10' : (isMe ? 'border-emerald-500/70 bg-emerald-950/15' : 'border-slate-800/80')} rounded-2xl overflow-hidden transition shadow-sm">
                            <summary class="p-2.5 sm:p-3 flex items-center justify-between gap-2 cursor-pointer list-none select-none hover:bg-slate-900/60 transition">
                                <div class="flex items-center gap-2 min-w-0">
                                    <span class="shrink-0">${getPlayerAvatarHtml(p, 'sm')}</span>
                                    <div class="min-w-0">
                                        <div class="flex items-center gap-1 flex-wrap">
                                            <span class="font-extrabold text-xs sm:text-sm ${isMe ? 'text-emerald-300 font-black' : 'text-white'} whitespace-normal break-words leading-tight">${escapeHtml(p)}</span>
                                            ${isMe ? `<span class="text-[9px] font-black bg-emerald-950 text-emerald-300 border border-emerald-800 px-1 py-0.2 rounded">TY</span>` : ''}
                                        </div>
                                        <div class="text-[10.5px] text-slate-400 font-mono mt-0.5">${pluralizeGames(info.games)}</div>
                                    </div>
                                </div>
                                <div class="flex items-center gap-1.5 shrink-0">
                                    ${isOrg
                                        ? `<span class="bg-amber-950/80 text-amber-300 border border-amber-800/70 text-[10px] font-extrabold px-2 py-1 rounded-xl whitespace-nowrap">👑 Org</span>`
                                        : (isFullyPaid
                                            ? `<span class="bg-emerald-950/80 text-emerald-400 border border-emerald-800/70 text-[10px] font-extrabold px-2 py-1 rounded-xl whitespace-nowrap font-mono">✓ Opłacone</span>`
                                            : `<span class="bg-rose-950/80 text-rose-400 border border-rose-900/60 text-[10px] font-extrabold px-2 py-1 rounded-xl whitespace-nowrap font-mono">Brak ${info.shortfall.toFixed(0)} zł</span>`
                                        )
                                    }
                                    <span class="text-xs text-slate-500 group-open:rotate-180 transition-transform duration-200">▼</span>
                                </div>
                            </summary>

                            <div class="p-3 pt-0 border-t border-slate-800/60 space-y-2.5 bg-slate-900/30">
                                <div class="grid grid-cols-3 gap-1.5 text-center pt-2 text-xs">
                                    <div class="bg-slate-950/80 border border-slate-800/70 rounded-xl p-2">
                                        <span class="text-[9.5px] text-slate-400 block font-semibold">Należność</span>
                                        <strong class="font-mono text-xs text-slate-200 font-bold">${isOrg ? '0 zł' : `${due.toFixed(0)} zł`}</strong>
                                    </div>
                                    <div class="bg-slate-950/80 border border-slate-800/70 rounded-xl p-2">
                                        <span class="text-[9.5px] text-slate-400 block font-semibold">Wpłacono</span>
                                        <strong class="font-mono text-xs ${paid >= due ? 'text-emerald-400' : 'text-slate-300'} font-bold">${paid.toFixed(0)} zł</strong>
                                    </div>
                                    <div class="bg-slate-950/80 border border-slate-800/70 rounded-xl p-2">
                                        <span class="text-[9.5px] text-slate-400 block font-semibold">Saldo</span>
                                        <strong class="font-mono text-xs ${saldo >= 0 ? 'text-emerald-400' : 'text-rose-400'} font-bold">${isOrg ? '0 zł' : `${saldo.toFixed(0)} zł`}</strong>
                                    </div>
                                </div>
                                <div class="pt-1.5 border-t border-slate-800/60 flex items-center justify-between gap-2 flex-wrap">
                                    <div class="flex items-center gap-1 flex-wrap">${matchHistoryPills}</div>
                                    <div class="flex items-center gap-1.5 ml-auto flex-wrap">
                                        ${!isOrg && isAdmin && !isFullyPaid ? `
                                            <button type="button" onclick="payAllPlayerDebts(${toInlineArgument(p)})" class="px-2.5 py-1 rounded-xl font-bold text-xs bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition active:scale-95 whitespace-nowrap">
                                                ✅ Opłać (${info.shortfall.toFixed(0)} zł)
                                            </button>
                                        ` : ''}
                                        <button type="button" onclick="openPlayerCardModal(${toInlineArgument(p)})" class="bg-slate-900 hover:bg-slate-800 text-slate-300 font-bold px-2.5 py-1 rounded-xl text-xs border border-slate-700/80 transition active:scale-95 whitespace-nowrap">
                                            👤 Profil
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </details>
                    `;
                }).join('');
            }

            return `
                <div class="bg-slate-900/90 border border-slate-800 rounded-3xl p-3.5 sm:p-4 shadow-lg space-y-3">
                    <div class="flex items-center justify-between gap-2 flex-wrap">
                        <div>
                            <h4 class="font-extrabold text-sm text-white">Bilans: ${escapeHtml(monthLabel)}</h4>
                            <p class="text-[11px] text-slate-400">${pluralizeMatches(matchesCount)} • Stawka ${fee} zł / gierka</p>
                        </div>
                        ${isAdmin && totalOutstanding > 0 ? `
                            <button type="button" onclick="copyDebtorsListMessage()" class="px-3 py-1.5 rounded-xl font-bold text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 transition active:scale-95 whitespace-nowrap">
                                📢 Kopiuj dłużników
                            </button>
                        ` : ''}
                    </div>
                    <div class="space-y-1.5 bg-slate-950/70 border border-slate-800/70 rounded-2xl p-3">
                        <div class="flex items-center justify-between text-xs">
                            <span class="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-400">Zbiórka miesiąca</span>
                            <span class="font-mono font-black text-emerald-400 text-xs">${percent}%</span>
                        </div>
                        <div class="app-progress-track w-full bg-slate-900 rounded-full h-2.5 overflow-hidden border border-slate-800">
                            <div class="app-progress-fill bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full transition-all duration-500" style="width: ${percent}%;"></div>
                        </div>
                        <div class="flex items-center justify-between text-[11px] font-mono pt-0.5 gap-2">
                            <span class="text-slate-400">Zebrano: <strong class="text-emerald-400 font-bold">${totalPaid.toFixed(0)} zł</strong> / ${totalDue.toFixed(0)} zł</span>
                            <span class="text-slate-400">Brak: <strong class="${totalOutstanding > 0 ? 'text-rose-400' : 'text-emerald-400'} font-bold">${totalOutstanding.toFixed(0)} zł</strong></span>
                        </div>
                    </div>
                </div>

                <div class="bg-slate-900/90 border border-slate-800 rounded-3xl p-3.5 sm:p-4 shadow-lg space-y-3">
                    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div class="grid grid-cols-3 gap-1.5 text-[11px]">
                            <button type="button" onclick="setBillingFilter('all')" class="px-2 py-1.5 rounded-xl font-bold transition text-[11px] whitespace-nowrap ${currentBillingFilter === 'all' ? 'bg-emerald-500 text-slate-950 shadow-sm' : 'bg-slate-950 text-slate-400 border border-slate-800'}">
                                Wszyscy (${allCount})
                            </button>
                            <button type="button" onclick="setBillingFilter('unpaid')" class="px-2 py-1.5 rounded-xl font-bold transition text-[11px] whitespace-nowrap ${currentBillingFilter === 'unpaid' ? 'bg-rose-500 text-white shadow-sm' : 'bg-slate-950 text-rose-400 border border-rose-900/40'}">
                                Zaległe (${unpaidCount})
                            </button>
                            <button type="button" onclick="setBillingFilter('paid')" class="px-2 py-1.5 rounded-xl font-bold transition text-[11px] whitespace-nowrap ${currentBillingFilter === 'paid' ? 'bg-emerald-500 text-slate-950 shadow-sm' : 'bg-slate-950 text-emerald-400 border border-emerald-900/40'}">
                                Opłacone (${paidCount})
                            </button>
                        </div>
                        <input id="billingSearchInput" oninput="renderBilling()" type="text" value="${escapeHtml(query)}" placeholder="Szukaj gracza..." class="w-full sm:w-44 bg-slate-950 border border-slate-700 text-xs px-2.5 py-1.5 rounded-xl text-white focus:outline-none focus:border-emerald-500">
                    </div>
                    <div class="space-y-2">${listHtml}</div>
                </div>
            `;
        }

        function renderBilling() {
            renderMonthSelector();
            const currentMonth = AppState.currentMonth;
            renderBillingPrevMonthBanner(currentMonth);

            const monthData = AppState.months[currentMonth];
            const matches = monthData?.matches || [];

            if (selectedBillingMatchIndex === null || selectedBillingMatchIndex >= matches.length || selectedBillingMatchIndex < 0) {
                if (AppState.currentMatchIndex !== undefined && AppState.currentMatchIndex < matches.length) {
                    selectedBillingMatchIndex = AppState.currentMatchIndex;
                } else {
                    selectedBillingMatchIndex = Math.max(0, matches.length - 1);
                }
            }

            const billingSummary = calculateMonthlyBilling(currentMonth);
            const selectedMatch = matches[selectedBillingMatchIndex] || null;
            const fee = getPerMatchPlayerFee();

            const blikDisp = document.getElementById('blikPhoneDisplay');
            if (blikDisp) blikDisp.innerText = AppState.settings?.blikPhone || DEFAULT_SETTINGS.blikPhone;

            const headingEl = document.getElementById('billingMonthHeading');
            if (headingEl) headingEl.innerText = `Składki: ${getMonthDisplayLabel(currentMonth)}`;

            const subEl = document.getElementById('billingMonthSubtitle');
            if (subEl) subEl.innerText = `${fee} zł od osoby za każdą gierkę`;

            const matchBtn = document.getElementById('billingModeMatchBtn');
            const monthBtn = document.getElementById('billingModeMonthBtn');
            const activeCls = "py-2 px-2 rounded-xl font-black bg-emerald-500 text-slate-950 transition text-[11px] flex items-center justify-center gap-1.5 shadow-sm whitespace-nowrap";
            const inactiveCls = "py-2 px-2 rounded-xl font-bold text-slate-400 hover:text-white transition text-[11px] flex items-center justify-center gap-1.5 whitespace-nowrap";
            if (matchBtn && monthBtn) {
                matchBtn.className = billingMode === 'match' ? activeCls : inactiveCls;
                monthBtn.className = billingMode === 'month' ? activeCls : inactiveCls;
            }

            renderMyBillingHero(billingSummary.playersMap, selectedMatch);

            const mainContentEl = document.getElementById('billingMainContent');
            if (mainContentEl) {
                mainContentEl.innerHTML = (billingMode === 'match')
                    ? renderMatchBillingContent(monthData, matches, selectedBillingMatchIndex)
                    : renderMonthlyBillingContent(monthData, billingSummary.playersMap, billingSummary);
            }
        }
