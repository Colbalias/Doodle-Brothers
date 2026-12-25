// =====================================================================
//  DOODLE HOLD'EM (MINIGAMES) - Texas Hold'em at a table with four of the cast.
//   - Everyone (you too) sits down with 20,000. Take ALL of it - every last chip off every one of them - to win the run.
//     Lose all of yours and it's over.
//   - No-limit, the blinds go up every few hands (so a run always ends), side pots, split pots - the real rules.
//   - Each of them plays their own way: some are tight, some bluff, some can't stop shoving.
//   - THE RUN SAVES ITSELF after every action: leave whenever you like and CONTINUE it later (right where you were,
//     same cards) - or start a NEW RUN instead.
// =====================================================================
const PK = { prize: 100000, start: 20000, key: 'db-poker-run', winsKey: 'db-poker-wins', think: 0.8, streetT: 0.55, runT: 1.0, showT: 4.0, soloT: 3.5, sims: 260, faceZ: 0.5,
  blinds: [[100, 200], [200, 400], [300, 600], [500, 1000], [800, 1600], [1000, 2000], [1500, 3000], [2000, 4000], [3000, 6000], [5000, 10000], [8000, 16000], [10000, 20000], [15000, 30000]],
  perLevel: 8 };                                                   // (the blinds go up every 8 hands)
const PK_SEAT = [{ x: 640, y: 522 }, { x: 150, y: 330 }, { x: 395, y: 128 }, { x: 885, y: 128 }, { x: 1130, y: 330 }];
// how each of them plays - tight: folds more, aggr: raises more, bluff: how often they push with nothing
const PK_STYLE = {
  COLBY: { tight: 0.05, aggr: 0.65, bluff: 0.12 }, LANCE: { tight: -0.1, aggr: 0.35, bluff: 0.06 }, AIDEN: { tight: -0.05, aggr: 0.55, bluff: 0.22 },
  COLBALIAS: { tight: 0.25, aggr: 0.55, bluff: 0.1 }, COLTEN: { tight: -0.15, aggr: 0.8, bluff: 0.18 }, SEVON: { tight: 0.1, aggr: 0.45, bluff: 0.08 },
  HUNTER: { tight: 0.0, aggr: 0.7, bluff: 0.2 }, HAILIE: { tight: 0.1, aggr: 0.5, bluff: 0.16 }, FLAMEKING: { tight: -0.1, aggr: 0.75, bluff: 0.12 },
  OLDMAN: { tight: 0.3, aggr: 0.3, bluff: 0.05 }, LANCEJR: { tight: 0.15, aggr: 0.5, bluff: 0.08 } };
const PK_STYLE_DEF = { tight: 0.05, aggr: 0.5, bluff: 0.1 };
const PK_LINES = {
  COLBY: { win: ["That's how it's done.", 'Reaped.'], allin: ['All of it. Right now.'], fold: ['Not this one.'], out: ["...I'll be back for that."] },
  LANCE: { win: ['YEAH! Did you see that?!', 'Ha! Lucky? No way!'], allin: ["Let's GO! All in!"], fold: ['Aw, man...'], out: ["Ugh! I'll train harder!"] },
  AIDEN: { win: ["A pirate's share!", 'Har! Into the hold it goes!'], allin: ['Every last doubloon!'], fold: ['Abandon ship...'], out: ["Sunk... ye've sunk me."] },
  COLBALIAS: { win: ['As calculated.', 'Predictable.'], allin: ['You have already lost.'], fold: ['Patience.'], out: ['...This changes nothing.'] },
  LANCEJR: { win: ['I\'ve seen how this one ends.', 'Better than my timeline.'], allin: ['I didn\'t come back here to fold. All in.'], fold: ['Not worth the risk.'], out: ['So this timeline goes the same way...'] },
  COLTEN: { win: ['FOR THE EMPEROR!', 'Victory is mine!'], allin: ['CHARGE! All in!'], fold: ['A tactical retreat.'], out: ['I... have failed.'] },
  SEVON: { win: ['Clean cut.', 'Read you like a book.'], allin: ["I'm all in."], fold: ['Hm. Pass.'], out: ["Well played. I'm done."] },
  HUNTER: { win: ['Too easy.', "Hah! That's mine."], allin: ['Try and call this.'], fold: ['Tch.'], out: ["Whatever. I wasn't trying."] },
  HAILIE: { win: ['Thank youuu!', 'Yoink!'], allin: ['All in! Scared?'], fold: ['Fine, fine.'], out: ['Hmph! Rigged!'] },
  FLAMEKING: { win: ['BURNING VICTORY!', 'The flame never loses!'], allin: ['ALL OF IT! BURN!'], fold: ['...Grr.'], out: ['My flame... flickers...'] },
  OLDMAN: { win: ['Heh heh heh. Experience.', 'Still got it.'], allin: ['Back in my day, we shoved.'], fold: ['Too rich for these old bones.'], out: ["Time for my nap, I s'pose."] },
};
const PK_HAND_NAMES = ['HIGH CARD', 'PAIR', 'TWO PAIR', 'THREE OF A KIND', 'STRAIGHT', 'FLUSH', 'FULL HOUSE', 'FOUR OF A KIND', 'STRAIGHT FLUSH'];
const PK_RANKS = '23456789TJQKA', PK_SUITS = ['♠', '♥', '♦', '♣'];
const pkMoney = n => Math.round(n).toLocaleString('en-US');

// ---------------- HANDS ----------------
// a card is 0..51: rank = c % 13 (0 = a 2 ... 12 = an ace), suit = c / 13
function pkEval5(c) {                                              // a number - higher beats lower
  const r = c.map(x => x % 13).sort((a, b) => b - a), fl = c.every(x => ((x / 13) | 0) === ((c[0] / 13) | 0));
  const cnt = {}; for (const x of r) cnt[x] = (cnt[x] || 0) + 1;
  const g = Object.keys(cnt).map(Number).sort((a, b) => cnt[b] - cnt[a] || b - a), sh = g.map(x => cnt[x]);
  let st = -1; const u = [...new Set(r)];
  if (u.length === 5) { if (u[0] - u[4] === 4) st = u[0]; else if (u[0] === 12 && u[1] === 3) st = 3; }   // (the wheel: A-2-3-4-5)
  const pack = (cat, ks) => { let v = cat; for (let i = 0; i < 5; i++) v = v * 13 + (ks[i] || 0); return v; };
  if (st >= 0 && fl) return pack(8, [st]);
  if (sh[0] === 4) return pack(7, g);
  if (sh[0] === 3 && sh[1] === 2) return pack(6, g);
  if (fl) return pack(5, r);
  if (st >= 0) return pack(4, [st]);
  if (sh[0] === 3) return pack(3, g);
  if (sh[0] === 2 && sh[1] === 2) return pack(2, g);
  if (sh[0] === 2) return pack(1, g);
  return pack(0, r);
}
function pkBest(cards) {                                           // the best 5 out of 5-7
  const n = cards.length; if (n < 5) return -1; if (n === 5) return pkEval5(cards);
  let best = -1; const pick = [0, 0, 0, 0, 0];
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++) for (let d = c + 1; d < n; d++) for (let e = d + 1; e < n; e++) {
    pick[0] = cards[a]; pick[1] = cards[b]; pick[2] = cards[c]; pick[3] = cards[d]; pick[4] = cards[e];
    const v = pkEval5(pick); if (v > best) best = v;
  }
  return best;
}
const pkCat = v => Math.floor(v / Math.pow(13, 5));
const pkHandName = v => v < 0 ? '' : (pkCat(v) === 8 && v % Math.pow(13, 5) === 12 * Math.pow(13, 4) ? 'ROYAL FLUSH' : PK_HAND_NAMES[pkCat(v)]);
function pkShuffle() { const d = [...Array(52).keys()]; for (let i = 51; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } return d; }
// how often a hand wins, against n random hands, by playing it out a few hundred times
function pkEquity(hole, board, n) {
  if (n <= 0) return 1;
  const used = new Set(hole.concat(board)), pool = [...Array(52).keys()].filter(c => !used.has(c));
  let score = 0;
  for (let s = 0; s < PK.sims; s++) {
    for (let i = pool.length - 1; i > pool.length - 1 - (5 - board.length + 2 * n) && i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    let k = pool.length - 1; const bd = board.slice(); while (bd.length < 5) bd.push(pool[k--]);
    const me = pkBest(hole.concat(bd)); let best = -1, ties = 0;
    for (let o = 0; o < n; o++) { const v = pkBest([pool[k--], pool[k--]].concat(bd)); if (v > best) { best = v; ties = 0; } else if (v === best) ties++; }
    if (me > best) score += 1; else if (me === best) score += 1 / (ties + 2);
  }
  return score / PK.sims;
}

// ---------------- THE TABLE ----------------
let poker = null;                                                  // { phase: 'menu' | 'pick' | 'table' | 'over', run, sel, ... }
const pkLoad = () => { try { const r = JSON.parse(localStorage.getItem(PK.key) || 'null'); return r && r.v === 1 && r.seats ? r : null; } catch (e) { return null; } };
function pkSave() { if (!poker || !poker.run || poker.run.over) return; try { localStorage.setItem(PK.key, JSON.stringify(poker.run)); } catch (e) {} }
function pkClear() { try { localStorage.removeItem(PK.key); } catch (e) {} }
const pkPicks = () => ROSTER.filter(c => c && CHARACTERS[c] && c !== 'STICKMAN');
const pkLive = R => R.seats.map((s, i) => i).filter(i => !R.seats[i].out);
const pkNext = (R, i, ok = s => !s.out) => { for (let k = 1; k <= R.seats.length; k++) { const j = (i + k) % R.seats.length; if (ok(R.seats[j])) return j; } return -1; };
const pkIn = s => !s.out && !s.folded, pkCan = s => !s.out && !s.folded && !s.allIn;
const pkPot = R => R.seats.reduce((t, s) => t + s.total, 0);
const pkBlinds = R => PK.blinds[Math.min(PK.blinds.length - 1, R.level)];
function openPoker(dev) { poker = { phase: 'menu', sel: 0, dev: dev || 'keyboard', saved: pkLoad(), pickSel: 0, confirm: false, quit: false, quitSel: 0, t: 0 }; scene = 'poker'; }
function pkNewRun(me) {
  const foes = pkPicks().filter(c => c !== me).sort(() => Math.random() - 0.5).slice(0, 4);
  const seat = (ch, you) => ({ ch, you, chips: PK.start, cards: [], bet: 0, total: 0, folded: false, allIn: false, acted: false, out: false, last: null, say: null });
  const R = { v: 1, seats: [seat(me, true)].concat(foes.map(c => seat(c, false))), dealer: Math.floor(Math.random() * 5), hand: 0, level: 0,
              deck: [], board: [], street: 0, toAct: -1, curBet: 0, minRaise: 0, stage: 'idle', wait: 0, result: null, over: null, raiseTo: 0, actSel: 1 };
  poker.run = R; poker.phase = 'table'; pkStartHand(R);
}
function pkPost(R, i, amt) { const s = R.seats[i], a = Math.max(0, Math.min(amt, s.chips)); s.chips -= a; s.bet += a; s.total += a; if (s.chips <= 0) s.allIn = true; return a; }
function pkSay(s, kind, chance = 1) { const L = (PK_LINES[s.ch] || {})[kind]; if (L && Math.random() < chance) s.say = { text: L[Math.floor(Math.random() * L.length)], t: 2.6 }; }
function pkStartHand(R) {
  for (const s of R.seats) if (!s.out && s.chips <= 0) { s.out = true; if (!s.you) pkSay(s, 'out'); }
  if (R.seats[0].out) { pkEnd(R, 'lose'); return; }
  if (R.seats.every(s => s.you || s.out)) { pkEnd(R, 'win'); return; }
  R.hand++; R.level = Math.floor((R.hand - 1) / PK.perLevel);
  R.dealer = R.hand === 1 && !R.seats[R.dealer].out ? R.dealer : pkNext(R, R.dealer);
  for (const s of R.seats) Object.assign(s, { cards: [], bet: 0, total: 0, folded: s.out, allIn: false, acted: false, last: null, best: null, won: 0 });
  R.deck = pkShuffle(); R.board = []; R.street = 0; R.result = null;
  const [sb, bb] = pkBlinds(R), live = pkLive(R);
  const sbI = live.length === 2 ? R.dealer : pkNext(R, R.dealer), bbI = pkNext(R, sbI);
  pkPost(R, sbI, sb); R.seats[sbI].last = { text: 'SMALL BLIND', t: 1.5 };
  pkPost(R, bbI, bb); R.seats[bbI].last = { text: 'BIG BLIND', t: 1.5 };
  R.curBet = bb; R.minRaise = bb; R.sbI = sbI; R.bbI = bbI;
  for (let r = 0; r < 2; r++) { let i = R.dealer; for (let k = 0; k < live.length; k++) { i = pkNext(R, i); R.seats[i].cards.push(R.deck.pop()); } }
  R.stage = 'bet'; R.wait = 0; R.toAct = -1;
  R.toAct = pkNextToAct(R, bbI);
  if (R.toAct < 0) pkEndStreet(R);
  R.raiseTo = 0; pkSave();
}
// who's next to act after seat i (-1: the betting's done)
function pkNextToAct(R, i) {
  if (R.seats.filter(pkIn).length <= 1) return -1;
  const can = R.seats.filter(pkCan);
  if (can.length === 0) return -1;
  if (can.length === 1 && can[0].bet >= R.curBet && can[0].acted) return -1;
  if (can.length === 1 && can[0].bet >= R.curBet && R.seats.filter(pkIn).every(s => s === can[0] || s.allIn)) return -1;   // (nobody left to bet against)
  return pkNext(R, i, s => pkCan(s) && (!s.acted || s.bet < R.curBet));
}
// an action: 'fold' | 'check' | 'call' | 'raise' (to = the total bet this street)
function pkAct(R, i, type, to = 0) {
  const s = R.seats[i], toCall = R.curBet - s.bet;
  if (type === 'check' && toCall > 0) type = 'call';
  if (type === 'fold') { s.folded = true; s.last = { text: 'FOLD', t: 1.6 }; if (!s.you) pkSay(s, 'fold', 0.25); }
  else if (type === 'check') { s.last = { text: 'CHECK', t: 1.4 }; menuSfx('move'); }
  else if (type === 'call') { pkPost(R, i, toCall); s.last = { text: s.allIn ? 'ALL IN' : 'CALL ' + pkMoney(toCall), t: 1.6 }; menuSfx('pick'); if (s.allIn && !s.you) pkSay(s, 'allin', 0.7); }
  else if (type === 'raise') {
    const before = R.curBet; pkPost(R, i, Math.max(0, to - s.bet));
    if (s.bet > before) { if (s.bet - before >= R.minRaise) { R.minRaise = s.bet - before; for (const o of R.seats) if (o !== s) o.acted = false; } R.curBet = s.bet; }
    s.last = { text: s.allIn ? 'ALL IN ' + pkMoney(s.bet) : (before > 0 ? 'RAISE TO ' : 'BET ') + pkMoney(s.bet), t: 1.8 }; menuSfx('go');
    if (s.allIn && !s.you) pkSay(s, 'allin', 0.8);
  }
  s.acted = true; R.wait = 0;
  if (R.seats.filter(pkIn).length === 1) { pkWinAlone(R); return; }
  R.toAct = pkNextToAct(R, i);
  if (R.toAct < 0) { R.stage = 'street'; R.wait = 0; }
  pkSave();
}
// the betting round's over: on to the next card (or the showdown)
function pkEndStreet(R) {
  for (const s of R.seats) { s.bet = 0; s.acted = false; }
  R.curBet = 0; R.minRaise = pkBlinds(R)[1];
  if (R.street >= 3) { pkShowdown(R); return; }
  R.street++;
  const n = R.street === 1 ? 3 : 1; R.deck.pop(); for (let k = 0; k < n; k++) R.board.push(R.deck.pop());   // (burn one, turn one)
  menuSfx('move');
  const can = R.seats.filter(pkCan);
  if (can.length <= 1) { R.stage = 'runout'; R.wait = 0; R.toAct = -1; }   // (everyone else is all in: just deal it out)
  else { R.stage = 'bet'; R.wait = 0; R.toAct = pkNext(R, R.dealer, pkCan); }
  pkSave();
}
function pkWinAlone(R) {
  const w = R.seats.find(pkIn), pot = pkPot(R);
  w.chips += pot; w.won = pot;
  R.result = { text: (w.you ? 'YOU WIN ' : charName(w.ch) + ' WINS ') + pkMoney(pot), sub: 'EVERYONE ELSE FOLDED', winners: [R.seats.indexOf(w)], show: false };
  if (!w.you) pkSay(w, 'win', 0.35);
  for (const s of R.seats) s.total = 0;
  R.stage = 'show'; R.wait = PK.showT - PK.soloT; R.toAct = -1; pkSave();
}
function pkShowdown(R) {
  const S = R.seats, rem = S.map(s => s.total), pots = [];
  for (const s of S) if (pkIn(s)) s.best = pkBest(s.cards.concat(R.board));
  for (;;) {
    const live = S.map((s, i) => i).filter(i => pkIn(S[i]) && rem[i] > 0); if (!live.length) break;
    const L = Math.min(...live.map(i => rem[i])); let amt = 0;
    for (let i = 0; i < S.length; i++) { const t = Math.min(rem[i], L); amt += t; rem[i] -= t; }
    pots.push({ amt, elig: live });
  }
  const left = rem.reduce((a, b) => a + b, 0); if (left && pots.length) pots[pots.length - 1].amt += left;
  const won = S.map(() => 0);
  for (const p of pots) {
    const top = Math.max(...p.elig.map(i => S[i].best)), ws = p.elig.filter(i => S[i].best === top);
    const share = Math.floor(p.amt / ws.length); let extra = p.amt - share * ws.length;
    const order = []; let i = R.dealer; for (let k = 0; k < S.length; k++) { i = (i + 1) % S.length; if (ws.includes(i)) order.push(i); }
    for (const w of order) { won[w] += share + (extra > 0 ? 1 : 0); if (extra > 0) extra--; }
  }
  S.forEach((s, i) => { s.chips += won[i]; s.won = won[i]; s.total = 0; });
  const winners = S.map((s, i) => i).filter(i => won[i] > 0).sort((a, b) => won[b] - won[a]), w0 = S[winners[0]];
  const name = s => s.you ? 'YOU' : charName(s.ch);
  R.result = { winners, show: true,
               text: winners.length > 1 && won[winners[0]] === won[winners[1]] ? 'SPLIT POT' : name(w0) + (w0.you ? ' WIN ' : ' WINS ') + pkMoney(won[winners[0]]),
               sub: 'WITH ' + pkHandName(w0.best) };
  if (!w0.you) pkSay(w0, 'win', 0.6);
  R.stage = 'show'; R.wait = 0; R.toAct = -1; menuSfx('go'); pkSave();
}
function pkEnd(R, how) {
  R.over = how; poker.phase = 'over'; poker.t = 0; pkClear();
  if (how === 'win') { try { localStorage.setItem(PK.winsKey, String((+localStorage.getItem(PK.winsKey) || 0) + 1)); } catch (e) {}
    if (typeof walletAdd === 'function') { walletAdd(PK.prize); R.paid = PK.prize; } }   // CLEARING THE TABLE pays 100,000 DOODLE BUCKS into the wallet
  menuSfx(how === 'win' ? 'go' : 'back');
}

// ---------------- THE CPU ----------------
function pkCpu(R, i) {
  const s = R.seats[i], st = PK_STYLE[s.ch] || PK_STYLE_DEF, bb = pkBlinds(R)[1];
  const opp = R.seats.filter(o => o !== s && pkIn(o)).length, toCall = R.curBet - s.bet, pot = pkPot(R);
  const e = pkEquity(s.cards, R.board, opp), rel = e * (opp + 1), odds = toCall / Math.max(1, pot + toCall);
  const stack = s.chips + s.bet, rnd = Math.random();
  const raiseTo = mult => { const want = R.curBet + Math.max(R.minRaise, Math.round(pot * mult / bb) * bb); return want >= stack * 0.8 ? stack : want; };
  if (s.chips <= toCall) return e >= odds * (1 + st.tight) ? ['call'] : ['fold'];   // (calling is all they can do)
  if (stack < bb * 10 && rel > 1.25 - st.aggr * 0.2) return ['raise', stack];         // (short: shove a decent hand)
  if (toCall === 0) {
    if (rel > 1.55 - st.aggr * 0.35 && rnd < 0.55 + st.aggr * 0.4) return ['raise', raiseTo(rel > 2.2 ? 0.9 : 0.55)];
    if (rnd < st.bluff) return ['raise', raiseTo(0.5)];                                // (a bluff)
    return ['check'];
  }
  if (e < odds * (1 + st.tight) - 0.02 + (R.street === 0 ? 0.02 : 0)) return rnd < st.bluff * 0.35 && toCall < s.chips * 0.15 ? ['raise', raiseTo(0.8)] : ['fold'];
  if (rel > 1.9 - st.aggr * 0.45 && rnd < 0.35 + st.aggr * 0.5) return ['raise', raiseTo(rel > 2.5 ? 1.0 : 0.7)];
  return ['call'];
}

// ---------------- UPDATE ----------------
const PK_BTN = { y: 652, w: 170, h: 52 };
const pkBtns = R => {
  const s = R.seats[0], toCall = R.curBet - s.bet, L = [{ id: 'fold', text: 'FOLD' }, { id: 'call', text: toCall > 0 ? (toCall >= s.chips ? 'CALL ALL IN' : 'CALL ' + pkMoney(toCall)) : 'CHECK' }];
  if (s.chips > toCall) { L.push({ id: 'raise', text: (R.curBet > 0 ? 'RAISE TO ' : 'BET ') + pkMoney(R.raiseTo) }); L.push({ id: 'allin', text: 'ALL IN' }); }
  const x0 = W / 2 - (L.length * (PK_BTN.w + 14) - 14) / 2; L.forEach((b, k) => Object.assign(b, { x: x0 + k * (PK_BTN.w + 14), y: PK_BTN.y, w: PK_BTN.w, h: PK_BTN.h }));
  return L;
};
const pkRaiseMin = R => { const s = R.seats[0]; return Math.min(s.chips + s.bet, R.curBet + R.minRaise); };
function pokerUpdate(dt) {
  const P = poker; if (!P) return;
  P.t += dt;
  const devs = menuDevices(dt), tap = k => devs.find(d => d.tap[k]), ok = tap('ok') || tap('start'), back = tap('back') || tap('esc');
  if (P.phase === 'menu') pkMenuUpdate(ok, back, tap);
  else if (P.phase === 'pick') pkPickUpdate(ok, back, tap);
  else if (P.phase === 'table') pkTableUpdate(dt, ok, back, tap);
  else if (P.phase === 'over' && P.t > 1 && (ok || back || mouse.click)) { menuSfx('back'); openPoker(P.dev); }
  mouse.click = mouse.right = mouse.moved = false;
}
const pkMenuItems = () => (poker.saved ? ['CONTINUE RUN'] : []).concat(['NEW RUN', 'BACK']);
const pkMenuRect = i => ({ x: W / 2 - 230, y: 330 + i * 76, w: 460, h: 60 });
function pkMenuUpdate(ok, back, tap) {
  const P = poker, items = pkMenuItems();
  if (P.confirm) { if (ok) { P.confirm = false; pkClear(); P.saved = null; P.phase = 'pick'; menuSfx('go'); } else if (back) { P.confirm = false; menuSfx('back'); } return; }
  if (tap('up')) { P.sel = (P.sel + items.length - 1) % items.length; menuSfx('move'); }
  if (tap('down')) { P.sel = (P.sel + 1) % items.length; menuSfx('move'); }
  items.forEach((it, i) => { if ((mouse.moved || mouse.click) && inRect(mouse, pkMenuRect(i))) { if (P.sel !== i && mouse.moved) menuSfx('move'); P.sel = i; } });
  const click = mouse.click && inRect(mouse, pkMenuRect(P.sel));
  if (ok || click) {
    const it = items[P.sel];
    if (it === 'CONTINUE RUN') { P.run = P.saved; P.phase = 'table'; menuSfx('go'); }
    else if (it === 'NEW RUN') { if (P.saved) { P.confirm = true; menuSfx('move'); } else { P.phase = 'pick'; menuSfx('go'); } }
    else { menuSfx('back'); poker = null; openMinigames(); }
    return;
  }
  if (back) { menuSfx('back'); poker = null; openMinigames(); }
}
const pkPickRect = i => ({ x: 140 + (i % 5) * 206, y: 200 + Math.floor(i / 5) * 230, w: 190, h: 210 });
function pkPickUpdate(ok, back, tap) {
  const P = poker, L = pkPicks(), n = L.length;
  if (tap('left')) { P.pickSel = (P.pickSel + n - 1) % n; menuSfx('move'); }
  if (tap('right')) { P.pickSel = (P.pickSel + 1) % n; menuSfx('move'); }
  if (tap('up') || tap('down')) { P.pickSel = (P.pickSel + 5) % (Math.ceil(n / 5) * 5); if (P.pickSel >= n) P.pickSel = n - 1; menuSfx('move'); }
  L.forEach((c, i) => { if ((mouse.moved || mouse.click) && inRect(mouse, pkPickRect(i))) { if (P.pickSel !== i && mouse.moved) menuSfx('move'); P.pickSel = i; } });
  if (ok || (mouse.click && inRect(mouse, pkPickRect(P.pickSel)))) { menuSfx('go'); pkNewRun(L[P.pickSel]); return; }
  if (back) { P.phase = 'menu'; menuSfx('back'); }
}
function pkTableUpdate(dt, ok, back, tap) {
  const P = poker, R = P.run;
  for (const s of R.seats) { if (s.last && (s.last.t -= dt) <= 0) s.last = null; if (s.say && (s.say.t -= dt) <= 0) s.say = null; }
  if (P.quit) {                                                    // the LEAVE menu
    if (tap('up') || tap('down')) { P.quitSel = 1 - P.quitSel; menuSfx('move'); }
    for (let k = 0; k < 2; k++) if ((mouse.moved || mouse.click) && inRect(mouse, { x: W / 2 - 200, y: 330 + k * 70, w: 400, h: 56 })) { P.quitSel = k; if (mouse.click) ok = true; }
    if (ok) { if (P.quitSel === 1) { pkSave(); menuSfx('back'); openPoker(P.dev); } else { P.quit = false; menuSfx('move'); } }
    else if (back) { P.quit = false; menuSfx('move'); }
    return;
  }
  // the HANDS cheat sheet: Tab / pad Y / click its tab toggles it; BACK closes it first; clicks on the open panel don't reach the table
  P.sheetK = (P.sheetK || 0) + ((P.sheet ? 1 : 0) - (P.sheetK || 0)) * Math.min(1, dt * 12);
  if (tap('alt') || (mouse.click && inRect(mouse, pkSheetTab()))) { P.sheet = !P.sheet; menuSfx('move'); mouse.click = false; }
  if (P.sheet && mouse.click && mouse.x > W - PK_SHEET_W) mouse.click = false;
  if (P.sheet && back) { P.sheet = false; menuSfx('move'); back = false; }
  if (back) { P.quit = true; P.quitSel = 0; menuSfx('move'); return; }
  R.wait += dt;
  if (R.stage === 'street') { if (R.wait > PK.streetT) pkEndStreet(R); return; }
  if (R.stage === 'runout') { if (R.wait > PK.runT) pkEndStreet(R); return; }
  if (R.stage === 'show') { if (R.wait > PK.showT || (ok && R.wait > 0.6) || (mouse.click && R.wait > 0.6)) pkStartHand(R); return; }
  if (R.stage !== 'bet' || R.toAct < 0) return;
  if (R.toAct !== 0) { if (R.wait > PK.think) { const [a, to] = pkCpu(R, R.toAct); pkAct(R, R.toAct, a, to); } return; }
  // YOUR TURN
  const s = R.seats[0], bb = pkBlinds(R)[1], mn = pkRaiseMin(R), mx = s.chips + s.bet;
  if (R.raiseTo < mn || R.raiseTo > mx) R.raiseTo = Math.min(mx, Math.max(mn, R.curBet + Math.max(R.minRaise, bb * 2)));
  const B = pkBtns(R); R.actSel = clamp(R.actSel, 0, B.length - 1);
  if (tap('left')) { R.actSel = Math.max(0, R.actSel - 1); menuSfx('move'); }
  if (tap('right')) { R.actSel = Math.min(B.length - 1, R.actSel + 1); menuSfx('move'); }
  const step = Math.max(bb, Math.round(pkPot(R) * 0.1 / bb) * bb);
  if (B.some(b => b.id === 'raise')) {
    if (tap('up')) { R.raiseTo = Math.min(mx, R.raiseTo + step); R.actSel = B.findIndex(b => b.id === 'raise'); menuSfx('move'); }
    if (tap('down')) { R.raiseTo = Math.max(mn, R.raiseTo - step); R.actSel = B.findIndex(b => b.id === 'raise'); menuSfx('move'); }
  }
  B.forEach((b, k) => { if ((mouse.moved || mouse.click) && inRect(mouse, b)) { if (R.actSel !== k && mouse.moved) menuSfx('move'); R.actSel = k; } });
  const rb = B.find(b => b.id === 'raise');
  if (rb && mouse.click && inRect(mouse, { x: rb.x, y: rb.y - 40, w: rb.w / 2, h: 34 })) { R.raiseTo = Math.max(mn, R.raiseTo - step); menuSfx('move'); return; }
  if (rb && mouse.click && inRect(mouse, { x: rb.x + rb.w / 2, y: rb.y - 40, w: rb.w / 2, h: 34 })) { R.raiseTo = Math.min(mx, R.raiseTo + step); menuSfx('move'); return; }
  const go = ok || (mouse.click && inRect(mouse, B[R.actSel]));
  if (go) {
    const id = B[R.actSel].id;
    if (id === 'fold') pkAct(R, 0, 'fold');
    else if (id === 'call') pkAct(R, 0, R.curBet > s.bet ? 'call' : 'check');
    else if (id === 'raise') pkAct(R, 0, 'raise', R.raiseTo);
    else pkAct(R, 0, 'raise', mx);
    R.actSel = 1;
  }
}

// ---------------- DRAWING ----------------
function pkFace(ch, x, y, r, ring = '#d8b040', t = menuTime) {     // a fighter's face in a disc
  const info = CHAR_INFO[ch] || { a: '#555', b: '#222' };
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(x, y + r * 0.92, r * 0.9, r * 0.26, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = '#111'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = ring; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r - 3, 0, Math.PI * 2); ctx.clip();
  const bg = ctx.createLinearGradient(x, y - r, x, y + r); bg.addColorStop(0, info.a); bg.addColorStop(1, info.b); ctx.fillStyle = bg; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  const look = lookFor(ch, 0), base = look.idle || pose({ armA: [0.35, -0.6], armB: [-0.25, -0.4] });
  const tune = (typeof CH_FACE !== 'undefined' && CH_FACE[ch]) || {}, z = (r * PK.faceZ * (tune.z || 1)) / 12 / (look.scale || 1), hd = iHead(ch, 0, 0, z, 1, base);
  D3M.face = { x: x - r * 0.05, y: y + r * 0.05, r: r * 1.05 };
  drawPortrait(ch, x - hd.x + (tune.x || 0) * r, y - hd.y - r * 0.08 + (tune.y || 0) * r, z, '#e8e8e8', t + x * 0.01);
  ctx.restore();
}
function pkCard(x, y, w, h, c, up, hl = false) {                  // a card (x, y = its centre)
  ctx.save(); ctx.translate(x, y);
  const rr = w * 0.12, path = () => { ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, rr); };
  ctx.shadowColor = hl ? '#ffd23f' : 'rgba(0,0,0,0.5)'; ctx.shadowBlur = hl ? 20 : 6; ctx.shadowOffsetY = hl ? 0 : 3;
  path(); ctx.fillStyle = up ? '#fbf8f0' : '#8e1b22'; ctx.fill(); ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.lineWidth = hl ? 3 : 1.5; ctx.strokeStyle = hl ? '#ffd23f' : '#2a2020'; ctx.stroke();
  if (!up) {
    ctx.strokeStyle = 'rgba(255,220,160,0.55)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.roundRect(-w / 2 + 5, -h / 2 + 5, w - 10, h - 10, rr * 0.6); ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.roundRect(-w / 2 + 5, -h / 2 + 5, w - 10, h - 10, rr * 0.6); ctx.clip();
    ctx.strokeStyle = 'rgba(255,200,140,0.22)'; ctx.lineWidth = 2; for (let k = -h; k < h; k += 9) { ctx.beginPath(); ctx.moveTo(-w, k); ctx.lineTo(w, k + w); ctx.stroke(); }
    ctx.restore();
    ctx.font = `${Math.round(w * 0.28)}px ${CG_FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffd9a0'; ctx.fillText('DB', 0, 0);
  } else {
    const r = PK_RANKS[c % 13], su = (c / 13) | 0, red = su === 1 || su === 2, col = red ? '#c8202c' : '#1a1a22';
    const rt = r === 'T' ? '10' : r;
    ctx.fillStyle = col; ctx.textBaseline = 'middle';
    ctx.font = `bold ${Math.round(w * 0.34)}px Georgia, serif`; ctx.textAlign = 'left'; ctx.fillText(rt, -w / 2 + w * 0.09, -h / 2 + h * 0.15);
    ctx.font = `${Math.round(w * 0.28)}px "Segoe UI Symbol", serif`; ctx.fillText(PK_SUITS[su], -w / 2 + w * 0.1, -h / 2 + h * 0.36);
    ctx.font = `${Math.round(w * 0.62)}px "Segoe UI Symbol", serif`; ctx.textAlign = 'center'; ctx.fillText(PK_SUITS[su], w * 0.08, h * 0.14);
  }
  ctx.textBaseline = 'alphabetic'; ctx.restore();
}
function pkChips(x, y, amt) {                                      // a little stack of chips with the amount
  const n = Math.min(6, 1 + Math.floor(Math.log10(Math.max(1, amt)) - 1));
  for (let k = 0; k < n; k++) { const yy = y - k * 4; ctx.fillStyle = ['#d23a3a', '#2f6fd6', '#2fa64a', '#1a1a1a', '#e2b340', '#8a3fd0'][k % 6];
    ctx.beginPath(); ctx.ellipse(x, yy, 13, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 3]); ctx.stroke(); ctx.setLineDash([]); }
  chText(pkMoney(amt), x + 20, y + 5, 16, '#ffffff');
}
// ---------------- THE HANDS CHEAT SHEET: a tab on the right edge of the table that slides out the rankings, best to worst ----------------
//  (Tab / pad Y / click the tab, any time at the table. The hand you're holding right now lights up.)
const pkC = (r, su) => su * 13 + '23456789TJQKA'.indexOf(r);   // a card from its rank + suit (0 spades, 1 hearts, 2 diamonds, 3 clubs)
const PK_SHEET = [   // [name, example cards, how many of them MATTER (the rest are kickers, dimmed), the rule]
  ['ROYAL FLUSH', [['A', 1], ['K', 1], ['Q', 1], ['J', 1], ['T', 1]], 5, 'A K Q J 10, all one suit'],
  ['STRAIGHT FLUSH', [['9', 0], ['8', 0], ['7', 0], ['6', 0], ['5', 0]], 5, '5 in a row, all one suit'],
  ['FOUR OF A KIND', [['K', 0], ['K', 1], ['K', 2], ['K', 3], ['3', 0]], 4, '4 cards of the same rank'],
  ['FULL HOUSE', [['Q', 0], ['Q', 1], ['Q', 3], ['7', 2], ['7', 0]], 5, '3 of a kind + a pair'],
  ['FLUSH', [['A', 2], ['J', 2], ['8', 2], ['5', 2], ['3', 2]], 5, 'any 5 of one suit'],
  ['STRAIGHT', [['T', 3], ['9', 1], ['8', 0], ['7', 2], ['6', 1]], 5, '5 in a row, any suits'],
  ['THREE OF A KIND', [['7', 0], ['7', 1], ['7', 3], ['K', 2], ['2', 0]], 3, '3 cards of the same rank'],
  ['TWO PAIR', [['J', 1], ['J', 3], ['4', 0], ['4', 2], ['A', 0]], 4, 'two different pairs'],
  ['PAIR', [['T', 0], ['T', 2], ['K', 1], ['6', 3], ['3', 0]], 2, '2 cards of the same rank'],
  ['HIGH CARD', [['A', 3], ['J', 1], ['8', 0], ['5', 2], ['2', 1]], 1, 'nothing - your best card plays'],
].map(([n, cs, k, why]) => ({ n, cards: cs.map(([r, su]) => pkC(r, su)), k, why }));
const PK_SHEET_W = 350;
const pkSheetTab = () => ({ x: W - 40 - (poker.sheetK || 0) * PK_SHEET_W, y: 196, w: 40, h: 150 });
// the name of the hand YOU hold right now (hole cards + whatever's on the board); '' before the deal
function pkMyHand(R) { const s = R.seats[0]; if (!s || !s.cards.length || s.out) return '';
  const all = s.cards.concat(R.board); if (all.length >= 5) return pkHandName(pkBest(all));
  const cnt = {}; for (const c of all) cnt[c % 13] = (cnt[c % 13] || 0) + 1; const v = Object.values(cnt).sort((a, b) => b - a);   // (pre-flop: just pairs/trips/quads)
  return v[0] === 4 ? 'FOUR OF A KIND' : v[0] === 3 ? 'THREE OF A KIND' : v[0] === 2 && v[1] === 2 ? 'TWO PAIR' : v[0] === 2 ? 'PAIR' : 'HIGH CARD'; }
function drawPkSheet(R) {
  const P = poker, k = iEase ? iEase.out(P.sheetK || 0) : (P.sheetK || 0), tab = pkSheetTab(), mine = pkMyHand(R);
  // the TAB (always there, on the edge of the panel)
  ctx.save(); ctx.fillStyle = 'rgba(20,10,14,0.88)'; ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(tab.x, tab.y, tab.w + 12, tab.h, [10, 0, 0, 10]); ctx.fill(); ctx.stroke();
  ctx.translate(tab.x + 26, tab.y + tab.h / 2); ctx.rotate(-Math.PI / 2); chText('HANDS', 0, 0, 20, '#ffd23f', 'center'); ctx.restore();
  chText(P.dev === 'keyboard' ? 'TAB' : 'Y', tab.x + 20, tab.y + tab.h + 18, 12, '#c9bfc4', 'center');
  if (k < 0.01) return;
  const x = W - PK_SHEET_W * k, y0 = 34, rowH = 60;
  ctx.save(); ctx.fillStyle = 'rgba(14,8,12,0.94)'; ctx.fillRect(x, -OY, PK_SHEET_W + OX, SH); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, -OY); ctx.lineTo(x, H + OY); ctx.stroke();
  chText('HAND RANKINGS', x + PK_SHEET_W / 2, y0, 24, '#ffd23f', 'center');
  chText('BEST', x + PK_SHEET_W - 18, y0 + 26, 11, '#7fe08a', 'right'); chText('WORST', x + PK_SHEET_W - 18, y0 + 26 + rowH * 9.6, 11, '#e07f7f', 'right');
  PK_SHEET.forEach((h, i) => { const ry = y0 + 22 + i * rowH, have = h.n === mine;
    if (have) { ctx.fillStyle = 'rgba(255,210,63,0.18)'; ctx.fillRect(x + 6, ry, PK_SHEET_W - 12, rowH - 4); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2; ctx.strokeRect(x + 6, ry, PK_SHEET_W - 12, rowH - 4); }
    h.cards.forEach((c, j) => { ctx.save(); ctx.globalAlpha = j < h.k ? 1 : 0.4; pkCard(x + 26 + j * 27, ry + rowH / 2 - 2, 25, 36, c, true, false); ctx.restore(); });
    chText((10 - i) + '. ' + h.n, x + 165, ry + 24, 15, have ? '#ffd23f' : '#ffffff', 'left');
    chText(h.why, x + 165, ry + 42, 11, '#c9bfc4', 'left');
    if (have) chText('YOU', x + PK_SHEET_W - 18, ry + 24, 12, '#ffd23f', 'right'); });
  chText(mine ? 'YOU HAVE: ' + mine : 'WAITING FOR THE DEAL', x + PK_SHEET_W / 2, y0 + 22 + 10 * rowH + 22, 16, mine ? '#ffd23f' : '#c9bfc4', 'center');
  ctx.restore();
}
function drawPoker() {
  const P = poker; if (!P) return;
  withMenuDrawing(() => {
    drawCGBackground();
    if (P.phase === 'menu') drawPkMenu();
    else if (P.phase === 'pick') drawPkPick();
    else if (P.phase === 'table') drawPkTable();
    else drawPkOver();
  });
}
function pkTitle(y = 110) { chText("DOODLE HOLD'EM", W / 2, y, 70, '#ffd23f', 'center'); chText('TAKE EVERY CHIP OFF THE TABLE', W / 2, y + 40, 22, '#ffffff', 'center'); }
function drawPkMenu() {
  const P = poker, items = pkMenuItems(); pkTitle();
  if (P.saved) {
    const R = P.saved, foes = R.seats.slice(1);
    chText('SAVED RUN: HAND ' + R.hand + '  -  YOU HAVE ' + pkMoney(R.seats[0].chips), W / 2, 220, 22, '#9ef08a', 'center');
    foes.forEach((s, k) => { const x = W / 2 - 165 + k * 110; pkFace(s.ch, x, 268, 30, s.out ? '#555' : '#c0303a'); if (s.out) chText('OUT', x, 276, 18, '#ff6060', 'center'); });
  }
  items.forEach((it, i) => {
    const R = pkMenuRect(i), on = i === P.sel;
    ctx.fillStyle = on ? 'rgba(255,210,63,0.22)' : 'rgba(0,0,0,0.5)'; ctx.fillRect(R.x, R.y, R.w, R.h);
    ctx.strokeStyle = on ? '#ffd23f' : 'rgba(255,255,255,0.25)'; ctx.lineWidth = on ? 3 : 1.5; ctx.strokeRect(R.x, R.y, R.w, R.h);
    chText(it, R.x + R.w / 2, R.y + 41, 32, on ? '#ffd23f' : '#ffffff', 'center');
  });
  let wins = 0; try { wins = +localStorage.getItem(PK.winsKey) || 0; } catch (e) {}
  chText('EVERYONE STARTS WITH ' + pkMoney(PK.start) + '  -  THE BLINDS GO UP EVERY ' + PK.perLevel + ' HANDS  -  YOUR RUN SAVES AS YOU PLAY' + (wins ? '  -  TABLES CLEARED: ' + wins : ''), W / 2, H - 26, 16, '#c9bfc4', 'center');
  if (P.confirm) { ctx.fillStyle = 'rgba(0,0,0,0.8)'; ctx.fillRect(-OX, H / 2 - 80, SW, 160); chText('START A NEW RUN?', W / 2, H / 2 - 12, 42, '#ffd23f', 'center'); chText('YOUR SAVED RUN WILL BE LOST  -  OK = NEW RUN    BACK = CANCEL', W / 2, H / 2 + 34, 20, '#ffffff', 'center'); }
}
function drawPkPick() {
  const P = poker, L = pkPicks();
  chText('WHO ARE YOU PLAYING AS?', W / 2, 110, 52, '#ffd23f', 'center');
  chText('FOUR OTHERS FROM THE CAST TAKE THE OTHER SEATS', W / 2, 150, 20, '#ffffff', 'center');
  L.forEach((c, i) => {
    const R = pkPickRect(i), on = i === P.pickSel;
    ctx.fillStyle = on ? 'rgba(255,210,63,0.2)' : 'rgba(0,0,0,0.45)'; ctx.fillRect(R.x, R.y, R.w, R.h);
    ctx.strokeStyle = on ? '#ffd23f' : 'rgba(255,255,255,0.2)'; ctx.lineWidth = on ? 3 : 1.5; ctx.strokeRect(R.x, R.y, R.w, R.h);
    pkFace(c, R.x + R.w / 2, R.y + 88, on ? 68 : 62);
    const nm = charName(c); chText(nm, R.x + R.w / 2, R.y + 192, nm.length > 10 ? 17 : 21, on ? '#ffd23f' : '#ffffff', 'center');
  });
  chText('OK = SIT DOWN    BACK = BACK', W / 2, H - 22, 18, '#c9bfc4', 'center');
}
function drawPkTable() {
  const P = poker, R = P.run, S = R.seats, cx = W / 2, cy = 330, show = R.stage === 'show' && R.result && R.result.show;
  // the table
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.ellipse(cx, cy + 16, 520, 250, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5a3418'; ctx.beginPath(); ctx.ellipse(cx, cy, 510, 240, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5a2a'; ctx.lineWidth = 6; ctx.stroke();
  const g = ctx.createRadialGradient(cx, cy - 40, 40, cx, cy, 470); g.addColorStop(0, '#2f8f4e'); g.addColorStop(1, '#14552c');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy, 470, 205, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,230,150,0.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(cx, cy, 440, 182, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  // the board and the pot
  for (let k = 0; k < 5; k++) { const x = cx - 168 + k * 84; if (k < R.board.length) pkCard(x, cy - 4, 70, 98, R.board[k], true); else { ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x - 35, cy - 53, 70, 98, 8); ctx.stroke(); } }
  const pot = pkPot(R); if (pot > 0 && R.stage !== 'show') chText('POT ' + pkMoney(pot), cx, cy - 72, 26, '#ffe9a8', 'center');
  // the seats
  S.forEach((s, i) => {
    const p = PK_SEAT[i], turn = R.stage === 'bet' && R.toAct === i, win = R.stage === 'show' && R.result && R.result.winners.includes(i);
    if (s.out) { ctx.globalAlpha = 0.35; pkFace(s.ch, p.x, p.y, 44, '#555'); ctx.globalAlpha = 1; chText('OUT', p.x, p.y + 8, 26, '#ff5050', 'center'); chText(charName(s.ch), p.x, p.y + 70, 16, '#888', 'center'); return; }
    if (turn) { ctx.save(); ctx.shadowColor = '#ffd23f'; ctx.shadowBlur = 26 + 10 * Math.sin(menuTime * 6); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(p.x, p.y, 52, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
    if (win) { ctx.save(); ctx.shadowColor = '#9ef08a'; ctx.shadowBlur = 30; ctx.strokeStyle = '#9ef08a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(p.x, p.y, 54, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
    ctx.globalAlpha = s.folded ? 0.45 : 1;
    pkFace(s.ch, p.x, p.y, 44, s.you ? '#ffd23f' : '#c0303a');
    ctx.globalAlpha = 1;
    // name + chips
    ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.beginPath(); ctx.roundRect(p.x - 74, p.y + 48, 148, 46, 8); ctx.fill();
    const nm = s.you ? 'YOU' : charName(s.ch); chText(nm, p.x, p.y + 66, nm.length > 10 ? 13 : 16, s.you ? '#ffd23f' : '#ffffff', 'center');
    chText(pkMoney(s.chips), p.x, p.y + 88, 18, '#9ef08a', 'center');
    // their cards
    if (s.cards.length && !s.you) {                            // (when the hand ENDS - showdown or everyone folding - every hand is turned face up; folded ones dimmed)
      const reveal = R.stage === 'show' && !!R.result, up = reveal || (show && !s.folded), fx = i === 1 ? p.x + 82 : i === 4 ? p.x - 82 : p.x + (i === 2 ? 84 : -84), fy = p.y - 4;
      if (!s.folded || reveal) { ctx.globalAlpha = s.folded ? 0.5 : 1; for (let k = 0; k < 2; k++) pkCard(fx - 14 + k * 28, fy, up ? 50 : 40, up ? 70 : 56, s.cards[k], up, win && up); ctx.globalAlpha = 1; }
      if (up) { const b = s.best >= 0 ? s.best : pkBest(s.cards.concat(R.board)); chText(s.folded ? 'FOLDED' : b >= 0 ? pkHandName(b) : '', fx, fy + 52, 14, s.folded ? '#ff8a8a' : win ? '#9ef08a' : '#ffffff', 'center'); }
    }
    // what they did
    if (s.last) { const a = Math.min(1, s.last.t * 2); ctx.globalAlpha = a; ctx.fillStyle = s.last.text === 'FOLD' ? 'rgba(90,20,20,0.9)' : 'rgba(20,20,20,0.9)'; const tw = Math.max(90, s.last.text.length * 11); ctx.beginPath(); ctx.roundRect(p.x - tw / 2, p.y - 82, tw, 28, 14); ctx.fill(); chText(s.last.text, p.x, p.y - 62, 16, '#ffd23f', 'center', false); ctx.globalAlpha = 1; }
    // what they said
    if (s.say) { ctx.globalAlpha = Math.min(1, s.say.t * 2); const tw = Math.max(120, s.say.text.length * 10 + 24), bx = clamp(p.x - tw / 2, 10, W - tw - 10), by = p.y - (i === 0 ? 150 : 122);
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(bx, by, tw, 34, 12); ctx.fill(); ctx.beginPath(); ctx.moveTo(p.x - 8, by + 34); ctx.lineTo(p.x, by + 46); ctx.lineTo(p.x + 8, by + 34); ctx.fill();
      ctx.font = `17px ${CG_FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#1b1b1b'; ctx.fillText(s.say.text, bx + tw / 2, by + 23); ctx.globalAlpha = 1; }
    // their bet in front of them
    if (s.bet > 0) { const bx = lerp(p.x, cx, 0.42), by = lerp(p.y, cy, 0.42) + (i === 0 ? -30 : 10); pkChips(bx - 20, by, s.bet); }
    // the dealer button
    if (R.dealer === i) { const dx = lerp(p.x, cx, 0.22) + 50, dy = lerp(p.y, cy, 0.22); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(dx, dy, 14, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#222'; ctx.lineWidth = 2; ctx.stroke(); chText('D', dx, dy + 6, 16, '#111', 'center', false); }
  });
  // YOUR cards
  const me = S[0];
  if (me.cards.length && !me.out) {
    for (let k = 0; k < 2; k++) pkCard(PK_SEAT[0].x + 110 + k * 64, PK_SEAT[0].y - 6, 78, 110, me.cards[k], true, R.stage === 'show' && R.result && R.result.winners.includes(0) && R.result.show);
    const b = pkBest(me.cards.concat(R.board)); if (b >= 0 && !me.folded) chText(pkHandName(b), PK_SEAT[0].x + 142, PK_SEAT[0].y + 70, 17, '#ffe9a8', 'center');
    if (me.folded) chText('FOLDED', PK_SEAT[0].x + 142, PK_SEAT[0].y + 70, 17, '#ff8a8a', 'center');
  }
  drawPkHud(R, cy - 96);
}
// everything round the table: the blinds, the result, your buttons, the HANDS sheet, the LEAVE menu (the 2.5D table uses it too - see 62)
function drawPkHud(R, ry) {                                        // ry = how far down the result goes
  const P = poker, cx = W / 2, [sb, bb] = pkBlinds(R);
  chText('HAND ' + R.hand + '   BLINDS ' + pkMoney(sb) + ' / ' + pkMoney(bb), 20, 34, 20, '#ffffff');
  const nextUp = PK.perLevel - ((R.hand - 1) % PK.perLevel); chText('BLINDS GO UP IN ' + nextUp + (nextUp === 1 ? ' HAND' : ' HANDS'), 20, 58, 15, '#c9bfc4');
  chText('BACK = SAVE & LEAVE', W - 20, 34, 16, '#c9bfc4', 'right');
  // the result
  if (R.stage === 'show' && R.result) {
    const k = iEase.back(Math.min(1, R.wait / 0.3));
    ctx.save(); ctx.translate(cx, ry); ctx.scale(k, k);
    ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.beginPath(); ctx.roundRect(-300, -38, 600, 76, 16); ctx.fill();
    chText(R.result.text, 0, 2, 32, R.result.winners.includes(0) ? '#9ef08a' : '#ffd23f', 'center'); chText(R.result.sub, 0, 28, 16, '#ffffff', 'center');
    ctx.restore();
  }
  // your buttons
  if (R.stage === 'bet' && R.toAct === 0 && !P.quit) {
    const B = pkBtns(R);
    B.forEach((b, k) => {
      const on = k === R.actSel, col = b.id === 'fold' ? '#c0303a' : b.id === 'allin' ? '#d86a1a' : b.id === 'raise' ? '#2f6fd6' : '#2fa64a';
      ctx.fillStyle = on ? col : 'rgba(0,0,0,0.7)'; ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 10); ctx.fill();
      ctx.strokeStyle = on ? '#ffffff' : col; ctx.lineWidth = on ? 3 : 2; ctx.stroke();
      chText(b.text, b.x + b.w / 2, b.y + 33, b.text.length > 14 ? 15 : 19, '#ffffff', 'center');
      if (b.id === 'raise') { chText('-', b.x + b.w * 0.25, b.y - 12, 30, '#ffffff', 'center'); chText('+', b.x + b.w * 0.75, b.y - 12, 30, '#ffffff', 'center'); chText('UP / DOWN', b.x + b.w / 2, b.y - 16, 12, '#c9bfc4', 'center'); }
    });
  } else if (R.stage === 'show') chText('OK = NEXT HAND', W / 2, H - 18, 16, '#c9bfc4', 'center');
  drawPkSheet(R);
  if (P.quit) {
    ctx.fillStyle = 'rgba(0,0,0,0.82)'; ctx.fillRect(-OX, -OY, SW, SH);
    chText('LEAVE THE TABLE?', W / 2, 270, 48, '#ffd23f', 'center');
    ['KEEP PLAYING', 'SAVE & LEAVE'].forEach((t, k) => { const on = P.quitSel === k, r = { x: W / 2 - 200, y: 330 + k * 70, w: 400, h: 56 };
      ctx.fillStyle = on ? 'rgba(255,210,63,0.25)' : 'rgba(0,0,0,0.5)'; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.strokeStyle = on ? '#ffd23f' : 'rgba(255,255,255,0.3)'; ctx.lineWidth = on ? 3 : 1.5; ctx.strokeRect(r.x, r.y, r.w, r.h);
      chText(t, W / 2, r.y + 38, 28, on ? '#ffd23f' : '#ffffff', 'center'); });
    chText('YOUR RUN IS SAVED - CONTINUE IT ANY TIME FROM THE MENU', W / 2, 500, 18, '#c9bfc4', 'center');
  }
}
function drawPkOver() {
  const P = poker, R = P.run, win = R && R.over === 'win', k = iEase.back(Math.min(1, P.t / 0.4));
  ctx.save(); ctx.translate(W / 2, H / 2 - 40); ctx.scale(k, k);
  chText(win ? 'TABLE CLEARED!' : 'BUSTED', 0, 0, 96, win ? '#9ef08a' : '#ff4a4a', 'center');
  chText(win ? 'YOU TOOK EVERY LAST CHIP - ' + pkMoney(R.seats[0].chips) + ' IN ' + R.hand + ' HANDS' : 'YOU LOST IT ALL ON HAND ' + R.hand, 0, 52, 24, '#ffffff', 'center');
  ctx.restore();
  if (R) R.seats.slice(1).forEach((s, i) => { const x = W / 2 - 165 + i * 110; pkFace(s.ch, x, H / 2 + 110, 36, s.out ? '#555' : '#c0303a'); chText(s.out ? 'OUT' : pkMoney(s.chips), x, H / 2 + 166, 16, s.out ? '#ff8a8a' : '#9ef08a', 'center'); });
  if (win && R.paid) { const a = Math.min(1, Math.max(0, (P.t - 0.4) / 0.4)); ctx.save(); ctx.globalAlpha = a;
    chText('+' + bucks(R.paid) + ' DOODLE BUCKS', W / 2, H / 2 + 230, 34, '#ffd23f', 'center'); chText('INTO YOUR WALLET  -  NOW ' + bucks(wallet), W / 2, H / 2 + 260, 16, '#c9bfc4', 'center'); ctx.restore(); }
  if (P.t > 1) chText('PRESS OK', W / 2, H - 40, 20, '#c9bfc4', 'center');
}
MINIGAMES.push({ id: 'poker', name: "DOODLE HOLD'EM", desc: "Texas Hold'em against four of the cast. Everyone starts with 20,000 - take it all and win $100,000 DOODLE BUCKS. Your run saves as you play.", color: '#2fa64a',
  open(dev) { openPoker(dev); } });
