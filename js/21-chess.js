// =====================================================================
//  DOODLE CHESS (MINIGAMES) - chess where every piece is a fighter, and every capture is a FIGHT.
//   - Each side picks a fighter for each kind of piece (KING, QUEEN, ROOK, BISHOP, KNIGHT, PAWN) - that's who's on those
//     squares, drawn on the board.
//   - Normal chess rules (castling, en passant, a pawn on the last rank becomes a queen), and you can never leave your own
//     king in check. CHECKMATE wins; stalemate (or just the two kings left) is a draw.
//   - Go to TAKE a piece and it's a 1v1 for the square: 1 stock, a random stage. The weaker the piece, the more damage
//     it starts the fight on (a pawn starts at 220%, the king at 0%). Whoever STARTED the fight gets an ATTACK BONUS.
//     Win, and you take the square. Lose, and YOUR piece is gone - the defender keeps the square.
//   - An ULT BALL turns up about 50 seconds into a duel.
//   - VS CPU (4 levels of chess - EASY, MEDIUM, HARD, IMPOSSIBLE; the CPU fights at a matching level) or 2 PLAYERS.
// =====================================================================
const CHESS = {
  pct: { 1: 220, 2: 150, 3: 150, 4: 100, 5: 50, 6: 0 },          // the % each kind of piece starts a duel on (P N B R Q K)
  atk: 1.2,                                                       // the ATTACK BONUS: whoever started the fight hits this much harder
  ubAt: 50,                                                       // an ULT BALL ~this many seconds into a duel
  levels: ['EASY', 'MEDIUM', 'HARD', 'IMPOSSIBLE'],
  fightAI: ['AI EASY', 'AI NORMAL', 'AI HARD', 'AI MASTER'],     // (how the CPU FIGHTS at each level)
  sq: 74, key: 'db-chess',
};
UB.freq.chess = { next: [45, 55], dbl: 0 };                       // (in a duel: the next ball, if the first one's gone)
const CH_ROLES = [6, 5, 4, 3, 2, 1];                              // the order the team picker lists them in
const CH_NAME = { 1: 'PAWN', 2: 'KNIGHT', 3: 'BISHOP', 4: 'ROOK', 5: 'QUEEN', 6: 'KING' };
const CH_GLYPH = { 1: '♟', 2: '♞', 3: '♝', 4: '♜', 5: '♛', 6: '♚' };
const chPicks = () => ROSTER.filter(Boolean);
const CH_FACE = {};                                               // (per-fighter nudges for the face in a piece: x / y in piece radii, z = zoom)

// ---------------- THE RULES ----------------
// a position: { b: Int8Array(64) (+ white, - black: 1 pawn 2 knight 3 bishop 4 rook 5 queen 6 king; square 0 = a8, 63 = h1),
//               turn: 1 | -1, castle: bits (1 white short, 2 white long, 4 black short, 8 black long), ep: square | -1 }
const CH_KN = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const CH_KG = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
const CH_DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]], CH_ORTH = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const chOn = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
function chStart() {
  const b = new Int8Array(64), back = [4, 2, 3, 5, 6, 3, 2, 4];
  for (let c = 0; c < 8; c++) { b[c] = -back[c]; b[8 + c] = -1; b[48 + c] = 1; b[56 + c] = back[c]; }
  return { b, turn: 1, castle: 15, ep: -1 };
}
function chAttacked(b, sq, side) {                                // is square sq attacked by `side`?
  const r = sq >> 3, c = sq & 7;
  for (const dc of [-1, 1]) { const rr = r + side, cc = c + dc; if (chOn(rr, cc) && b[rr * 8 + cc] === side) return true; }
  for (const [dr, dc] of CH_KN) { const rr = r + dr, cc = c + dc; if (chOn(rr, cc) && b[rr * 8 + cc] === side * 2) return true; }
  for (const [dr, dc] of CH_KG) { const rr = r + dr, cc = c + dc; if (chOn(rr, cc) && b[rr * 8 + cc] === side * 6) return true; }
  for (const [dr, dc] of CH_DIAG) { let rr = r + dr, cc = c + dc; while (chOn(rr, cc)) { const p = b[rr * 8 + cc]; if (p) { if (p === side * 3 || p === side * 5) return true; break; } rr += dr; cc += dc; } }
  for (const [dr, dc] of CH_ORTH) { let rr = r + dr, cc = c + dc; while (chOn(rr, cc)) { const p = b[rr * 8 + cc]; if (p) { if (p === side * 4 || p === side * 5) return true; break; } rr += dr; cc += dc; } }
  return false;
}
const chKing = (b, s) => { for (let i = 0; i < 64; i++) if (b[i] === 6 * s) return i; return -1; };
const chInCheck = (S, s) => { const k = chKing(S.b, s); return k >= 0 && chAttacked(S.b, k, -s); };
// every move (not yet checked for leaving your own king in check). caps = captures (and promotions) only
function chGen(S, caps = false) {
  const b = S.b, s = S.turn, out = [];
  for (let sq = 0; sq < 64; sq++) {
    const p = b[sq]; if (!p || Math.sign(p) !== s) continue;
    const r = sq >> 3, c = sq & 7, a = Math.abs(p);
    const push = (t, x) => { const q = b[t]; if (q && Math.sign(q) === s) return false; if (caps && !q && !(x && (x.ep || x.pr))) return !q; out.push({ f: sq, t, p, c: q, ...x }); return !q; };
    if (a === 1) {
      const dir = -s, r1 = r + dir, last = r1 === 0 || r1 === 7;
      if (chOn(r1, c) && !b[r1 * 8 + c]) {
        if (!caps || last) out.push({ f: sq, t: r1 * 8 + c, p, c: 0, pr: last ? 5 * s : 0 });
        const home = s > 0 ? 6 : 1, r2 = r + 2 * dir;
        if (!caps && r === home && !b[r2 * 8 + c]) out.push({ f: sq, t: r2 * 8 + c, p, c: 0, dbl: true });
      }
      for (const dc of [-1, 1]) {
        const cc = c + dc; if (!chOn(r1, cc)) continue; const t = r1 * 8 + cc, q = b[t];
        if (q && Math.sign(q) === -s) out.push({ f: sq, t, p, c: q, pr: last ? 5 * s : 0 });
        else if (t === S.ep) out.push({ f: sq, t, p, c: -s, ep: true });
      }
    } else if (a === 2 || a === 6) {
      for (const [dr, dc] of a === 2 ? CH_KN : CH_KG) { const rr = r + dr, cc = c + dc; if (chOn(rr, cc)) push(rr * 8 + cc); }
      if (a === 6 && !caps) {                                    // CASTLING (not out of, through, or into check)
        const e = -s, A = (q) => chAttacked(b, q, e);
        if (s > 0 && sq === 60) {
          if (S.castle & 1 && !b[61] && !b[62] && b[63] === 4 && !A(60) && !A(61) && !A(62)) out.push({ f: 60, t: 62, p, c: 0, cs: true });
          if (S.castle & 2 && !b[59] && !b[58] && !b[57] && b[56] === 4 && !A(60) && !A(59) && !A(58)) out.push({ f: 60, t: 58, p, c: 0, cs: true });
        }
        if (s < 0 && sq === 4) {
          if (S.castle & 4 && !b[5] && !b[6] && b[7] === -4 && !A(4) && !A(5) && !A(6)) out.push({ f: 4, t: 6, p, c: 0, cs: true });
          if (S.castle & 8 && !b[3] && !b[2] && !b[1] && b[0] === -4 && !A(4) && !A(3) && !A(2)) out.push({ f: 4, t: 2, p, c: 0, cs: true });
        }
      }
    } else {
      const dirs = a === 3 ? CH_DIAG : a === 4 ? CH_ORTH : CH_DIAG.concat(CH_ORTH);
      for (const [dr, dc] of dirs) { let rr = r + dr, cc = c + dc; while (chOn(rr, cc)) { if (!push(rr * 8 + cc)) break; rr += dr; cc += dc; } }
    }
  }
  return out;
}
function chMake(S, m) {
  const b = S.b.slice(), s = S.turn;
  b[m.t] = m.pr || m.p; b[m.f] = 0;
  if (m.ep) b[m.t + 8 * s] = 0;
  if (m.cs) { const [rf, rt] = m.t === 62 ? [63, 61] : m.t === 58 ? [56, 59] : m.t === 6 ? [7, 5] : [0, 3]; b[rt] = b[rf]; b[rf] = 0; }
  let castle = S.castle;
  if (m.p === 6) castle &= ~3; if (m.p === -6) castle &= ~12;
  for (const q of [m.f, m.t]) { if (q === 63) castle &= ~1; if (q === 56) castle &= ~2; if (q === 7) castle &= ~4; if (q === 0) castle &= ~8; }
  return { b, turn: -s, castle, ep: m.dbl ? (m.f + m.t) >> 1 : -1 };
}
// the moves you can REALLY make (never leaving your own king in check)
function chLegal(S) {
  return chGen(S).filter(m => { const N = chMake(S, m), k = chKing(N.b, S.turn); return k < 0 || !chAttacked(N.b, k, -S.turn); });
}
// a piece is LOST (it lost the duel it started): off the board, the turn passes
function chLose(S, sq) {
  const b = S.b.slice(), p = b[sq]; b[sq] = 0;
  let castle = S.castle; if (p === 6) castle &= ~3; if (p === -6) castle &= ~12;
  if (sq === 63) castle &= ~1; if (sq === 56) castle &= ~2; if (sq === 7) castle &= ~4; if (sq === 0) castle &= ~8;
  return { b, turn: -S.turn, castle, ep: -1 };
}

// ---------------- THE CPU ----------------
const CH_V = [0, 100, 320, 330, 500, 900, 20000];
const CH_PST = {   // (white's view, square 0 = a8) - where each kind of piece likes to be
  1: [0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10, 5,5,10,25,25,10,5,5, 0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5, 5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0],
  2: [-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40, -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30, -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30, -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
  3: [-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10, -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10, -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20],
  4: [0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0],
  5: [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5, 0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10, -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
  6: [-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10, 20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20],
};
function chEval(S) {                                              // (from the side to move's point of view)
  const b = S.b; let v = 0;
  for (let i = 0; i < 64; i++) { const p = b[i]; if (!p) continue; const a = Math.abs(p);
    v += p > 0 ? CH_V[a] + CH_PST[a][i] : -(CH_V[a] + CH_PST[a][((7 - (i >> 3)) << 3) | (i & 7)]); }
  return v * S.turn;
}
const CH_MATE = 100000;
let chNodes = 0, chDeadline = Infinity, chAbort = false;
function chOrder(ms) { for (const m of ms) m.o = (m.c ? 10 * CH_V[Math.abs(m.c)] - CH_V[Math.abs(m.p)] + 100000 : 0) + (m.pr ? 90000 : 0); return ms.sort((a, b) => b.o - a.o); }
function chQuiesce(S, a, be, qd) {
  if ((++chNodes & 1023) === 0 && performance.now() > chDeadline) chAbort = true;
  if (chAbort) return 0;
  const stand = chEval(S); if (stand >= be) return stand; if (stand > a) a = stand; if (qd > 6) return stand;
  for (const m of chOrder(chGen(S, true))) {
    if (Math.abs(m.c) === 6) return CH_MATE;
    const N = chMake(S, m), k = chKing(N.b, S.turn); if (k >= 0 && chAttacked(N.b, k, -S.turn)) continue;
    const v = -chQuiesce(N, -be, -a, qd + 1); if (v >= be) return v; if (v > a) a = v;
  }
  return a;
}
function chSearch(S, d, a, be, ply) {
  if ((++chNodes & 1023) === 0 && performance.now() > chDeadline) chAbort = true;
  if (chAbort) return 0;
  if (d <= 0) return chQuiesce(S, a, be, 0);
  const ms = chOrder(chGen(S)); let legal = 0, best = -Infinity;
  for (const m of ms) if (Math.abs(m.c) === 6) return CH_MATE - ply;      // (their king's there for the taking)
  for (const m of ms) {
    const N = chMake(S, m), k = chKing(N.b, S.turn); if (k >= 0 && chAttacked(N.b, k, -S.turn)) continue;
    legal++;
    const v = -chSearch(N, d - 1, -be, -a, ply + 1);
    if (v > best) best = v; if (v > a) a = v; if (a >= be) break;
  }
  if (!legal) return chInCheck(S, S.turn) ? -CH_MATE + ply : 0;
  return best;
}
// the CPU's move at a level (0 EASY .. 3 IMPOSSIBLE)
function chCpuMove(S, lvl) {
  const legal = chLegal(S); if (!legal.length) return null;
  const kill = legal.find(m => Math.abs(m.c) === 6); if (kill) return kill;
  if (lvl === 0 && Math.random() < 0.4) return legal[(Math.random() * legal.length) | 0];   // (EASY: often just anything)
  const cfg = [{ d: 1, noise: 160, ms: 300 }, { d: 2, noise: 35, ms: 700 }, { d: 3, noise: 0, ms: 1400 }, { d: 7, noise: 0, ms: 1700, id: true }][lvl];
  chNodes = 0; chAbort = false; chDeadline = performance.now() + cfg.ms;
  let order = chOrder(legal.slice()), best = order[0];
  for (let d = cfg.id ? 1 : cfg.d; d <= cfg.d; d++) {
    const scored = [];
    let a = -Infinity;
    for (const m of order) {
      const N = chMake(S, m);
      const v = -chSearch(N, d - 1, -Infinity, cfg.noise ? Infinity : -a, 1) + (cfg.noise ? (Math.random() - 0.5) * 2 * cfg.noise : 0);
      if (chAbort) break;
      scored.push([v, m]); if (v > a) a = v;
    }
    if (chAbort && d > 1) break;                                 // (out of time: keep the last depth it FINISHED)
    if (scored.length) { scored.sort((x, y) => y[0] - x[0]); best = scored[0][1]; order = scored.map(x => x[1]).concat(order.filter(m => !scored.some(x => x[1] === m))); }
    if (chAbort || Math.abs(a) > CH_MATE - 100) break;
  }
  return best;
}

// ---------------- THE GAME ----------------
let chess = null;
function chLoad() { try { return JSON.parse(localStorage.getItem(CHESS.key) || 'null') || {}; } catch (e) { return {}; } }
function chSave() { if (!chess) return; try { localStorage.setItem(CHESS.key, JSON.stringify({ team: chess.team, diff: chess.diff, mode: chess.mode, human: chess.human })); } catch (e) {} }
function chRandomTeam() { const P = chPicks().slice().sort(() => Math.random() - 0.5), t = {}; CH_ROLES.forEach((r, i) => t[r] = P[i % P.length]); return t; }
function openChess(dev) {
  const L = chLoad(), P = chPicks();
  const def = { 6: 'LANCE', 5: 'COLBALIAS', 4: 'HUNTER', 3: 'SEVON', 2: 'HAILIE', 1: 'COLBY' };
  const fix = t => { const o = {}; for (const r of CH_ROLES) o[r] = t && P.includes(t[r]) ? t[r] : def[r] && P.includes(def[r]) ? def[r] : P[0]; return o; };
  chess = { phase: 'menu', sel: 0, mode: L.mode || 'cpu', diff: L.diff ?? 1, human: L.human || 1, devs: { w: dev || 'keyboard', b: null },
            team: { w: fix(L.team && L.team.w), b: fix(L.team && L.team.b || chRandomTeam()) }, pick: null, S: null, t: 0, active: false };
  scene = 'chess';
}
const chSideName = s => s > 0 ? 'WHITE' : 'BLACK';
const chIsCpu = s => chess.mode === 'cpu' && s !== chess.human;
const chCharAt = (code) => chess.team[code > 0 ? 'w' : 'b'][Math.abs(code)];
function chNewGame() {
  Object.assign(chess, { phase: 'board', S: chStart(), cur: chess.human > 0 || chess.mode !== 'cpu' ? 52 : 12, selSq: -1, targets: [], last: null, anim: null,
                         think: 0, over: null, taken: { w: [], b: [] }, msg: null, confirm: false, t: 0 });
  if (chess.mode === 'cpu') chess.team.b = chess.human > 0 ? chess.team.b : chess.team.b;   // (the CPU's team: whatever's on its side)
  chUpdateStatus();
}
function chUpdateStatus() {
  const S = chess.S, legal = chLegal(S);
  chess.legal = legal;
  const kingsOnly = [...S.b].every(p => !p || Math.abs(p) === 6);
  if (chKing(S.b, S.turn) < 0) chess.over = { win: -S.turn, why: 'KING TAKEN' };
  else if (!legal.length) chess.over = chInCheck(S, S.turn) ? { win: -S.turn, why: 'CHECKMATE' } : { win: 0, why: 'STALEMATE' };
  else if (kingsOnly) chess.over = { win: 0, why: 'ONLY THE KINGS LEFT' };
  if (chess.over) { chess.phase = 'over'; chess.t = 0; menuSfx(chess.over.win ? 'go' : 'back'); }
  chess.check = !chess.over && chInCheck(S, S.turn);
}
// a move's been picked: a plain move happens at once - a CAPTURE starts a fight
function chPlay(m) {
  chess.selSq = -1; chess.targets = [];
  if (m.c) { chess.duel = { m, att: Math.sign(m.p), t: 0 }; chess.phase = 'duel'; chess.t = 0; menuSfx('go'); return; }
  chApply(m);
}
function chApply(m) {
  const S = chess.S;
  if (m.c) chess.taken[m.c > 0 ? 'w' : 'b'].push(m.c);
  chess.anim = { f: m.f, t: m.t, code: m.p, k: 0 };
  chess.S = chMake(S, m); chess.last = { f: m.f, t: m.t };
  menuSfx('pick');
  chUpdateStatus();
}
// ---- THE DUEL ----
function chStartFight() {
  const D = chess.duel, m = D.m, S = chess.S;
  const wSq = m.p > 0 ? m.f : (m.ep ? m.t + 8 * S.turn : m.t), bSq = m.p < 0 ? m.f : (m.ep ? m.t + 8 * S.turn : m.t);
  const wCode = S.b[wSq], bCode = S.b[bSq];
  D.w = { code: wCode, ch: chCharAt(wCode) }; D.b = { code: bCode, ch: chCharAt(bCode) };
  chess.saved = { players: players.map(p => ({ ...p })), stage: gameOptions.stage, stocks: gameOptions.stocks, teams: gameOptions.teams, watch: watchMode };
  const me = players[0], foe = players[1];
  const side = (pl, s, who) => Object.assign(pl, chIsCpu(s) ? { off: false, cpu: true, dev: null, char: who.ch, level: CHESS.fightAI[chess.diff], team: s > 0 ? 0 : 1, name: 'CPU', gun: undefined, melee: undefined }
                                                             : { off: false, cpu: false, dev: chess.devs[s > 0 ? 'w' : 'b'] || 'keyboard', char: who.ch, team: s > 0 ? 0 : 1, name: chess.mode === 'cpu' ? 'YOU' : s > 0 ? 'WHITE' : 'BLACK', gun: undefined, melee: undefined });
  side(me, 1, D.w); side(foe, -1, D.b);
  if (me.char === 'COLTEN' && me.cpu) Object.assign(me, arcadeCpuKit()); if (foe.char === 'COLTEN' && foe.cpu) Object.assign(foe, arcadeCpuKit());
  me.alt = 0; foe.alt = 0;
  if (foe.char === me.char) { const n = altList(foe.char).length + 1; if (n > 1) foe.alt = 1 + Math.floor(realRandom() * (n - 1)); }   // (a mirror match: a different skin)
  for (let i = 2; i < players.length; i++) players[i].off = true;
  const pool = STAGE_LIST.map((s, i) => i).filter(i => !STAGE_LIST[i].hell);
  gameOptions.stage = pool[Math.floor(realRandom() * pool.length)]; gameOptions.stocks = 1; gameOptions.teams = false; watchMode = false;
  for (const f of fighterPool) { f.arcadeBoss = false; f.chessAtk = 1; }
  chess.active = true;
  startMatch();
  fighters[0].damage = CHESS.pct[Math.abs(D.w.code)]; fighters[1].damage = CHESS.pct[Math.abs(D.b.code)];
  fighters[D.att > 0 ? 0 : 1].chessAtk = CHESS.atk;                // the ATTACK BONUS
  ubTimer = CHESS.ubAt; ubArmed = false;                           // (the ULT BALL: ~50s in)
  scene = 'fight';
}
function chRestore() {
  const S = chess.saved;
  if (S) { S.players.forEach((q, i) => Object.assign(players[i], q)); gameOptions.stage = S.stage; gameOptions.stocks = S.stocks; gameOptions.teams = S.teams; watchMode = S.watch; chess.saved = null; }
  for (const f of fighterPool) f.chessAtk = 1;
  removeAllMinions(); paused = false; matchOver = null;
  for (const f of fighters) { stopKameCharge(f); stopShotCharge(f); }
  chess.active = false; scene = 'chess';
}
// the fight's over: winner = the fighter left standing (null = both went out: the defender holds)
function chDuelOver(winner) {
  const D = chess.duel, ws = winner === fighters[0] ? 1 : winner === fighters[1] ? -1 : 0;
  chRestore();
  D.won = ws === D.att;
  chess.phase = 'after'; chess.t = 0;
  menuSfx(D.won ? 'go' : 'back');
}
function chAfterDone() {
  const D = chess.duel, m = D.m; chess.duel = null;
  if (D.won) chApply(m);
  else { chess.taken[m.p > 0 ? 'w' : 'b'].push(m.p); chess.S = chLose(chess.S, m.f); chess.last = { f: m.f, t: m.f }; chUpdateStatus(); }
  if (chess.phase !== 'over') chess.phase = 'board';
}
function chDuelQuit() {                                            // (the pause menu, mid-duel: whoever quit LOSES the duel)
  const D = chess.duel; const quitter = chess.mode === 'cpu' ? chess.human : D.att;
  chRestore(); D.won = quitter !== D.att; chess.phase = 'after'; chess.t = 0; menuSfx('back');
}

// ---------------- UPDATE ----------------
const CH_B = { x: 56, y: 64 };                                     // the board's top-left corner on screen
const chSqXY = sq => ({ x: CH_B.x + (sq & 7) * CHESS.sq, y: CH_B.y + (sq >> 3) * CHESS.sq });
function chessUpdate(dt) {
  const C = chess; if (!C) return;
  C.t += dt;
  const devs = menuDevices(dt), tap = k => devs.find(d => d.tap[k]);
  const ok = tap('ok') || tap('start'), back = tap('back') || tap('esc');
  if (C.phase === 'menu') chMenuUpdate(devs, ok, back, tap);
  else if (C.phase === 'pick') chPickUpdate(devs, ok, back, tap);
  else if (C.phase === 'board') chBoardUpdate(dt, devs, ok, back, tap);
  else if (C.phase === 'duel') { if (C.t > 2.4 || (ok && C.t > 0.4)) chStartFight(); }
  else if (C.phase === 'after') { if (C.t > 1.8 || (ok && C.t > 0.4)) chAfterDone(); }
  else if (C.phase === 'over') { if (C.t > 0.8) { if (ok || mouse.click) { menuSfx('go'); chNewGame(); } else if (back) { menuSfx('back'); chess = null; openMinigames(); } } }
  if (C.anim) { C.anim.k += dt / 0.22; if (C.anim.k >= 1) C.anim = null; }
  mouse.click = mouse.right = mouse.moved = false;
}
const chMenuItems = () => chess.mode === 'cpu' ? ['MODE', 'PLAY AS', 'DIFFICULTY', 'WHITE TEAM', 'BLACK TEAM', 'START', 'BACK'] : ['MODE', 'WHITE TEAM', 'BLACK TEAM', 'START', 'BACK'];
const chMenuRect = i => ({ x: 90, y: 190 + i * 62, w: 420, h: 50 });
function chMenuUpdate(devs, ok, back, tap) {
  const C = chess, items = chMenuItems();
  if (C.mode === '2p') for (const d of devs) if (d.tap.ok && d.dev !== C.devs.w && C.devs.b !== d.dev) { C.devs.b = d.dev; menuSfx('pick'); return; }   // PLAYER 2 joins
  if (tap('up')) { C.sel = (C.sel + items.length - 1) % items.length; menuSfx('move'); }
  if (tap('down')) { C.sel = (C.sel + 1) % items.length; menuSfx('move'); }
  items.forEach((it, i) => { if ((mouse.moved || mouse.click) && inRect(mouse, chMenuRect(i))) { if (C.sel !== i && mouse.moved) menuSfx('move'); C.sel = i; } });
  const it = items[C.sel], lr = tap('left') ? -1 : tap('right') ? 1 : 0, click = mouse.click && inRect(mouse, chMenuRect(C.sel));
  const step = lr || ((ok || click) && ['MODE', 'PLAY AS', 'DIFFICULTY'].includes(it) ? 1 : 0);
  if (step && it === 'MODE') { C.mode = C.mode === 'cpu' ? '2p' : 'cpu'; C.sel = 0; menuSfx('pick'); chSave(); return; }
  if (step && it === 'PLAY AS') { C.human = -C.human; menuSfx('pick'); chSave(); return; }
  if (step && it === 'DIFFICULTY') { C.diff = (C.diff + step + 4) % 4; menuSfx('pick'); chSave(); return; }
  if (ok || click) {
    if (C.mode === 'cpu' && ok) C.devs.w = ok.dev;
    if (it === 'WHITE TEAM' || it === 'BLACK TEAM') { C.pick = { side: it === 'WHITE TEAM' ? 'w' : 'b', row: 0 }; C.phase = 'pick'; menuSfx('go'); }
    else if (it === 'START') {
      if (C.mode === '2p' && !C.devs.b) { menuSfx('back'); C.msg = { text: 'PLAYER 2: PRESS A (OR J / ENTER) ON ANOTHER CONTROLLER TO JOIN', t: 2.5 }; return; }
      if (C.mode === 'cpu') { C.devs[C.human > 0 ? 'w' : 'b'] = ok ? ok.dev : 'keyboard'; }
      chSave(); menuSfx('go'); chNewGame();
    } else if (it === 'BACK') { menuSfx('back'); chess = null; openMinigames(); }
    return;
  }
  if (back) { menuSfx('back'); chess = null; openMinigames(); }
}
const chPickRect = i => ({ x: 200, y: 140 + i * 76, w: 880, h: 66 });
function chPickUpdate(devs, ok, back, tap) {
  const C = chess, P = chPicks(), T = C.team[C.pick.side], rows = CH_ROLES.length + 1;   // (+ RANDOMIZE)
  if (tap('up')) { C.pick.row = (C.pick.row + rows - 1) % rows; menuSfx('move'); }
  if (tap('down')) { C.pick.row = (C.pick.row + 1) % rows; menuSfx('move'); }
  for (let i = 0; i < rows; i++) if ((mouse.moved || mouse.click) && inRect(mouse, chPickRect(i))) { if (C.pick.row !== i && mouse.moved) menuSfx('move'); C.pick.row = i; }
  const row = C.pick.row, R = chPickRect(row);
  let lr = tap('left') ? -1 : tap('right') ? 1 : 0;
  if (mouse.click && inRect(mouse, R) && row < CH_ROLES.length) lr = mouse.x < R.x + R.w / 2 ? -1 : 1;
  if (row < CH_ROLES.length && lr) { const r = CH_ROLES[row]; T[r] = P[(P.indexOf(T[r]) + lr + P.length) % P.length]; menuSfx('pick'); chSave(); }
  if (row === CH_ROLES.length && (ok || (mouse.click && inRect(mouse, R)))) { C.team[C.pick.side] = chRandomTeam(); menuSfx('pick'); chSave(); return; }
  if (back || (ok && row < CH_ROLES.length)) { C.phase = 'menu'; menuSfx('back'); }
}
function chBoardUpdate(dt, devs, ok, back, tap) {
  const C = chess, S = C.S;
  if (C.msg && (C.msg.t -= dt) <= 0) C.msg = null;
  if (C.confirm) { if (ok) { menuSfx('back'); chess = null; openMinigames(); } else if (back) { C.confirm = false; menuSfx('move'); } return; }
  if (back && C.selSq < 0) { C.confirm = true; menuSfx('move'); return; }
  if (C.anim) return;
  if (chIsCpu(S.turn)) {                                           // THE CPU's turn: a beat to "think", then it moves
    C.think += dt;
    if (C.think > 0.55) { C.think = 0; const m = chCpuMove(S, C.diff); if (m) chPlay(m); }
    return;
  }
  // YOU: a cursor (any controller / the keyboard) or the mouse
  let r = C.cur >> 3, c = C.cur & 7;
  if (tap('up')) r = Math.max(0, r - 1); if (tap('down')) r = Math.min(7, r + 1);
  if (tap('left')) c = Math.max(0, c - 1); if (tap('right')) c = Math.min(7, c + 1);
  if (r * 8 + c !== C.cur) { C.cur = r * 8 + c; menuSfx('move'); }
  const ms = (mouse.moved || mouse.click) && mouse.x >= CH_B.x && mouse.x < CH_B.x + 8 * CHESS.sq && mouse.y >= CH_B.y && mouse.y < CH_B.y + 8 * CHESS.sq;
  if (ms) C.cur = Math.floor((mouse.y - CH_B.y) / CHESS.sq) * 8 + Math.floor((mouse.x - CH_B.x) / CHESS.sq);
  if (back) { C.selSq = -1; C.targets = []; menuSfx('back'); return; }
  if (ok || (mouse.click && ms)) {
    if (ok && C.mode === '2p') C.devs[S.turn > 0 ? 'w' : 'b'] = C.devs[S.turn > 0 ? 'w' : 'b'] || ok.dev;
    const mv = C.targets.find(m => m.t === C.cur);
    if (mv) { chPlay(mv); return; }
    const p = S.b[C.cur];
    if (p && Math.sign(p) === S.turn) {
      const T = C.legal.filter(m => m.f === C.cur);
      if (T.length) { C.selSq = C.cur; C.targets = T; menuSfx('pick'); }
      else { C.msg = { text: chInCheck(S, S.turn) ? "YOU'RE IN CHECK - THAT PIECE CAN'T HELP" : "THAT PIECE CAN'T MOVE", t: 1.6 }; menuSfx('back'); }
    } else if (C.selSq >= 0) { C.selSq = -1; C.targets = []; menuSfx('back'); }
  }
}

// ---------------- DRAWING ----------------
function chText(s, x, y, size, col = '#ffffff', align = 'left', stroke = true) {
  ctx.font = `${size}px ${CG_FONT}`; ctx.textAlign = align; ctx.lineJoin = 'round';
  if (stroke) { ctx.lineWidth = Math.max(3, size * 0.16); ctx.strokeStyle = '#000'; ctx.strokeText(s, x, y); }
  ctx.fillStyle = col; ctx.fillText(s, x, y);
}
// a PIECE: the fighter's face in a token, the side's colours round it, what kind of piece it is on a badge
function chToken(code, x, y, r, t = menuTime, glow = null) {
  const side = Math.sign(code), a = Math.abs(code), ch = chCharAt(code), info = CHAR_INFO[ch] || { a: '#555', b: '#222' };
  ctx.save();
  if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = 22; }
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(x, y + r * 0.9, r * 0.9, r * 0.28, 0, 0, Math.PI * 2); ctx.fill();
  const g = ctx.createLinearGradient(x, y - r, x, y + r);
  if (side > 0) { g.addColorStop(0, '#fffaf0'); g.addColorStop(1, '#c9b991'); } else { g.addColorStop(0, '#3a3440'); g.addColorStop(1, '#0c0a10'); }
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 3; ctx.strokeStyle = side > 0 ? '#d8b040' : '#c0303a'; ctx.stroke();
  // the face
  ctx.beginPath(); ctx.arc(x, y, r - 5, 0, Math.PI * 2); ctx.clip();
  const bg = ctx.createLinearGradient(x, y - r, x, y + r); bg.addColorStop(0, info.a); bg.addColorStop(1, info.b);
  ctx.fillStyle = bg; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  const look = lookFor(ch, 0), base = look.idle || pose({ armA: [0.35, -0.6], armB: [-0.25, -0.4] });
  const tune = CH_FACE[ch] || {}, z = (r * 0.3 * (tune.z || 1)) / 12 / (look.scale || 1), hd = iHead(ch, 0, 0, z, 1, base);
  D3M.face = { x: x - r * 0.05, y: y + r * 0.05, r: r * 1.05 };
  drawPortrait(ch, x - hd.x + (tune.x || 0) * r, y - hd.y - r * 0.12 + (tune.y || 0) * r, z, '#e8e8e8', t + a + (x + y) * 0.01);
  ctx.restore();
  // the badge: which piece
  const bx = x + r * 0.68, by = y + r * 0.62, br = Math.max(9, r * 0.36);
  ctx.fillStyle = side > 0 ? '#fffaf0' : '#141018'; ctx.strokeStyle = side > 0 ? '#d8b040' : '#c0303a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.font = `${Math.round(br * 1.45)}px "Segoe UI Symbol", "Noto Sans Symbols 2", "DejaVu Sans", serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = side > 0 ? '#2a2018' : '#f4ead0'; ctx.fillText(CH_GLYPH[a], bx, by + 1); ctx.textBaseline = 'alphabetic';
}
function drawChess() {
  const C = chess; if (!C) return;
  withMenuDrawing(() => {
    drawCGBackground();
    if (C.phase === 'menu') drawChMenu();
    else if (C.phase === 'pick') drawChPick();
    else if (C.phase === 'duel') drawChDuel();
    else { drawChBoard(); if (C.phase === 'after') drawChAfter(); if (C.phase === 'over') drawChOver(); }
  });
}
function chTitle(y = 92) { chText('DOODLE CHESS', W / 2, y, 64, '#ffd23f', 'center'); }
function drawChMenu() {
  const C = chess, items = chMenuItems(); chTitle();
  chText('EVERY CAPTURE IS A FIGHT', W / 2, 128, 22, '#ffffff', 'center');
  items.forEach((it, i) => {
    const R = chMenuRect(i), on = i === C.sel;
    ctx.fillStyle = on ? 'rgba(255,210,63,0.22)' : 'rgba(0,0,0,0.45)'; ctx.fillRect(R.x, R.y, R.w, R.h);
    ctx.strokeStyle = on ? '#ffd23f' : 'rgba(255,255,255,0.25)'; ctx.lineWidth = on ? 3 : 1.5; ctx.strokeRect(R.x, R.y, R.w, R.h);
    const val = it === 'MODE' ? (C.mode === 'cpu' ? 'VS CPU' : '2 PLAYERS') : it === 'PLAY AS' ? chSideName(C.human) : it === 'DIFFICULTY' ? CHESS.levels[C.diff] : it.endsWith('TEAM') ? '>' : '';
    chText(it, R.x + 20, R.y + 34, 28, on ? '#ffd23f' : '#ffffff');
    if (val) chText(['MODE', 'PLAY AS', 'DIFFICULTY'].includes(it) ? '< ' + val + ' >' : val, R.x + R.w - 20, R.y + 34, 26, it === 'DIFFICULTY' ? ['#7dff7a', '#ffd23f', '#ff8a3a', '#ff3a3a'][C.diff] : '#ffffff', 'right');
  });
  // the two teams
  for (const [k, s, y] of [['w', 1, 200], ['b', -1, 420]]) {
    chText(chSideName(s) + (C.mode === 'cpu' ? (s === C.human ? ' - YOU' : ' - CPU') : s > 0 ? ' - PLAYER 1' : ' - PLAYER 2'), 580, y - 14, 26, s > 0 ? '#fff3c8' : '#ff8a8a');
    CH_ROLES.forEach((r, i) => { const x = 620 + i * 106; chToken(r * s, x, y + 50, 38); chText(charName(C.team[k][r]), x, y + 120, 15, '#ffffff', 'center'); chText(CH_NAME[r] + '  ' + CHESS.pct[r] + '%', x, y + 140, 13, '#c9bfc4', 'center'); });
  }
  if (C.mode === '2p') chText(C.devs.b ? 'PLAYER 2 IS IN (' + (C.devs.b === 'keyboard' ? 'KEYBOARD' : 'CONTROLLER ' + (+C.devs.b.slice(3) + 1)) + ')' : 'PLAYER 2: PRESS A ON ANOTHER CONTROLLER TO JOIN', W / 2, H - 58, 20, C.devs.b ? '#7dff7a' : '#ffd23f', 'center');
  chText('A PAWN STARTS A FIGHT ON ' + CHESS.pct[1] + '%, THE KING ON 0%  -  WHOEVER ATTACKS HITS ' + Math.round((CHESS.atk - 1) * 100) + '% HARDER  -  1 STOCK  -  ULT BALL AT 0:' + CHESS.ubAt, W / 2, H - 26, 16, '#c9bfc4', 'center');
  if (C.msg) { if ((C.msg.t -= 1 / 60) <= 0) C.msg = null; else chText(C.msg.text, W / 2, 160, 20, '#ff8a8a', 'center'); }
}
function drawChPick() {
  const C = chess, s = C.pick.side === 'w' ? 1 : -1, T = C.team[C.pick.side];
  chText(chSideName(s) + ' TEAM', W / 2, 92, 54, s > 0 ? '#fff3c8' : '#ff8a8a', 'center');
  chText('PICK WHO PLAYS EACH PIECE  -  LEFT / RIGHT TO CHANGE', W / 2, 126, 18, '#c9bfc4', 'center');
  for (let i = 0; i <= CH_ROLES.length; i++) {
    const R = chPickRect(i), on = i === C.pick.row;
    ctx.fillStyle = on ? 'rgba(255,210,63,0.2)' : 'rgba(0,0,0,0.45)'; ctx.fillRect(R.x, R.y, R.w, R.h);
    ctx.strokeStyle = on ? '#ffd23f' : 'rgba(255,255,255,0.22)'; ctx.lineWidth = on ? 3 : 1.5; ctx.strokeRect(R.x, R.y, R.w, R.h);
    if (i === CH_ROLES.length) { chText('RANDOMIZE', R.x + R.w / 2, R.y + 44, 30, on ? '#ffd23f' : '#ffffff', 'center'); continue; }
    const r = CH_ROLES[i];
    chToken(r * s, R.x + 46, R.y + 34, 28);
    chText(CH_NAME[r], R.x + 90, R.y + 30, 26, on ? '#ffd23f' : '#ffffff');
    chText('STARTS A FIGHT ON ' + CHESS.pct[r] + '%', R.x + 90, R.y + 54, 15, '#c9bfc4');
    chText('<', R.x + 470, R.y + 46, 34, on ? '#ffd23f' : '#888888', 'center');
    chText(charName(T[r]), R.x + 640, R.y + 46, 32, (CHAR_INFO[T[r]] || {}).a || '#ffffff', 'center');
    chText('>', R.x + 810, R.y + 46, 34, on ? '#ffd23f' : '#888888', 'center');
  }
  chText('OK / BACK = DONE', W / 2, H - 24, 18, '#c9bfc4', 'center');
}
function drawChBoard() {
  const C = chess, S = C.S, Q = CHESS.sq, bx = CH_B.x, by = CH_B.y;
  // the board
  ctx.fillStyle = '#2a1a10'; ctx.fillRect(bx - 14, by - 14, Q * 8 + 28, Q * 8 + 28);
  ctx.strokeStyle = '#d8b040'; ctx.lineWidth = 3; ctx.strokeRect(bx - 14, by - 14, Q * 8 + 28, Q * 8 + 28);
  for (let sq = 0; sq < 64; sq++) {
    const { x, y } = chSqXY(sq), light = ((sq >> 3) + (sq & 7)) % 2 === 0;
    ctx.fillStyle = light ? '#ecdcb4' : '#a2724a'; ctx.fillRect(x, y, Q, Q);
    if (C.last && (sq === C.last.f || sq === C.last.t)) { ctx.fillStyle = 'rgba(255,214,60,0.35)'; ctx.fillRect(x, y, Q, Q); }
    if (sq === C.selSq) { ctx.fillStyle = 'rgba(80,200,255,0.45)'; ctx.fillRect(x, y, Q, Q); }
  }
  ctx.font = `13px ${CG_FONT}`; ctx.fillStyle = '#d8c8a0'; ctx.textAlign = 'center';
  for (let i = 0; i < 8; i++) { ctx.fillText('abcdefgh'[i], bx + i * Q + Q / 2, by + 8 * Q + 12); ctx.fillText(String(8 - i), bx - 7, by + i * Q + Q / 2 + 4); }
  // check: the king glows red
  if (C.check) { const k = chKing(S.b, S.turn), p = chSqXY(k); const g = ctx.createRadialGradient(p.x + Q / 2, p.y + Q / 2, 4, p.x + Q / 2, p.y + Q / 2, Q * 0.7); g.addColorStop(0, 'rgba(255,30,30,0.9)'); g.addColorStop(1, 'rgba(255,30,30,0)'); ctx.fillStyle = g; ctx.fillRect(p.x, p.y, Q, Q); }
  // the pieces
  for (let sq = 0; sq < 64; sq++) {
    const p = S.b[sq]; if (!p) continue;
    if (C.anim && C.anim.t === sq) continue;
    if (C.phase === 'after' && C.duel && sq === C.duel.m.f && !C.duel.won && C.t > 0.6) continue;
    const { x, y } = chSqXY(sq);
    chToken(p, x + Q / 2, y + Q / 2 - 2, Q * 0.42);
  }
  if (C.anim) { const a = C.anim, A = chSqXY(a.f), B = chSqXY(a.t), k = iEase.io(Math.min(1, a.k)); chToken(C.S.b[a.t] || a.code, lerp(A.x, B.x, k) + Q / 2, lerp(A.y, B.y, k) + Q / 2 - 2 - Math.sin(k * Math.PI) * 18, Q * 0.46, menuTime, '#ffffff'); }
  // where the picked piece can go (a red ring = a FIGHT)
  for (const m of C.targets) {
    const { x, y } = chSqXY(m.t);
    if (m.c) { ctx.strokeStyle = 'rgba(230,30,30,0.95)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x + Q / 2, y + Q / 2, Q * 0.46, 0, Math.PI * 2); ctx.stroke();
      chText('VS', x + Q - 14, y + 18, 14, '#ff4040', 'center'); }
    else { ctx.fillStyle = 'rgba(30,30,30,0.35)'; ctx.beginPath(); ctx.arc(x + Q / 2, y + Q / 2, Q * 0.14, 0, Math.PI * 2); ctx.fill(); }
  }
  // your cursor
  if (C.phase === 'board' && !chIsCpu(S.turn)) { const { x, y } = chSqXY(C.cur), pul = 0.6 + 0.4 * Math.sin(menuTime * 8); ctx.strokeStyle = `rgba(255,255,255,${pul})`; ctx.lineWidth = 4; ctx.strokeRect(x + 2, y + 2, Q - 4, Q - 4); }
  // THE SIDE PANEL
  const px = 700;
  chText('DOODLE CHESS', px, 70, 40, '#ffd23f');
  const who = s => chess.mode === 'cpu' ? (s === chess.human ? 'YOU' : 'CPU - ' + CHESS.levels[chess.diff]) : s > 0 ? 'PLAYER 1' : 'PLAYER 2';
  if (C.phase !== 'over') {
    chToken(6 * S.turn, px + 30, 130, 28);
    chText(chSideName(S.turn) + ' TO MOVE', px + 72, 124, 30, S.turn > 0 ? '#fff3c8' : '#ff8a8a');
    chText(who(S.turn), px + 72, 150, 18, '#c9bfc4');
    if (C.check) chText('CHECK!', px + 380, 140, 40, '#ff3a3a');
    if (chIsCpu(S.turn) && !C.anim) chText('THINKING' + '...'.slice(0, 1 + Math.floor(menuTime * 3) % 3), px + 72, 178, 18, '#ffd23f');
  }
  // the teams: who plays what, what they start a fight on - and what's been taken
  for (const [k, s, y] of [['b', -1, 220], ['w', 1, 410]]) {
    chText(chSideName(s) + ' (' + who(s) + ')', px, y, 20, s > 0 ? '#fff3c8' : '#ff8a8a');
    CH_ROLES.forEach((r, i) => { const x = px + 28 + i * 88; chToken(r * s, x, y + 40, 24); { const nm = charName(C.team[k][r]); chText(nm, x, y + 84, nm.length > 10 ? 9 : 12, '#ffffff', 'center'); } chText(CHESS.pct[r] + '%', x, y + 100, 12, '#c9bfc4', 'center'); });
    const lost = C.taken[k]; if (lost.length) { chText('LOST:', px, y + 130, 14, '#c9bfc4'); lost.forEach((code, i) => chToken(code, px + 64 + i * 26, y + 124, 11)); }
  }
  chText('ATTACKER +' + Math.round((CHESS.atk - 1) * 100) + '% POWER  -  1 STOCK  -  ULT BALL AT 0:' + CHESS.ubAt, px, 600, 15, '#c9bfc4');
  chText('OK = PICK / MOVE    BACK = UNDO PICK / LEAVE', px, 625, 15, '#c9bfc4');
  if (C.msg) chText(C.msg.text, px, 660, 18, '#ff8a8a');
  if (C.confirm) { ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(-OX, H / 2 - 70, SW, 140); chText('LEAVE THIS GAME?', W / 2, H / 2 - 6, 40, '#ffd23f', 'center'); chText('OK = LEAVE    BACK = KEEP PLAYING', W / 2, H / 2 + 36, 20, '#ffffff', 'center'); }
}
// the VS splash before a fight
function drawChDuel() {
  const C = chess, D = C.duel, m = D.m, S = C.S, t = C.t;
  const wSq = m.p > 0 ? m.f : (m.ep ? m.t + 8 * S.turn : m.t), bSq = m.p < 0 ? m.f : (m.ep ? m.t + 8 * S.turn : m.t);
  const W0 = S.b[wSq], B0 = S.b[bSq], wc = chCharAt(W0), bc = chCharAt(B0);
  const slide = iEase.out(Math.min(1, t / 0.35));
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(-OX, -OY, SW, SH);
  for (const [code, ch, s, x0] of [[W0, wc, 1, W * 0.27], [B0, bc, -1, W * 0.73]]) {
    const x = x0 + (1 - slide) * -s * 600, att = Math.sign(code) === D.att, info = CHAR_INFO[ch] || { a: '#888' };
    iGlow(x, H * 0.55, 260, info.a, 0.5, false);
    if (att) iAura(x, H * 0.82, 2.6, '#ffd23f', menuTime, 0.6, { sparks: 10 });
    iFig(ch, x, H * 0.82, 2.6, s, (lookFor(ch, 0).idle) || IP.ready);
    chText(charName(ch), x, H * 0.18, 48, info.a || '#ffffff', 'center');
    chText((s > 0 ? 'WHITE ' : 'BLACK ') + CH_NAME[Math.abs(code)] + '  -  ' + CHESS.pct[Math.abs(code)] + '%', x, H * 0.18 + 34, 20, '#ffffff', 'center');
    chText(att ? 'ATTACKING  +' + Math.round((CHESS.atk - 1) * 100) + '% POWER' : 'DEFENDING THE SQUARE', x, H * 0.92, 22, att ? '#ffd23f' : '#9ec8ff', 'center');
  }
  const vk = iEase.back(Math.min(1, Math.max(0, (t - 0.25) / 0.3)));
  ctx.save(); ctx.translate(W / 2, H * 0.5); ctx.scale(vk, vk); chText('VS', 0, 30, 110, '#ff3a3a', 'center'); ctx.restore();
  chText('1 STOCK  -  WIN THE FIGHT, WIN THE SQUARE', W / 2, H - 20, 18, '#c9bfc4', 'center');
}
function drawChAfter() {
  const C = chess, D = C.duel; if (!D) return;
  const k = iEase.back(Math.min(1, C.t / 0.3));
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(-OX, H / 2 - 80, SW, 160);
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(k, k);
  chText(D.won ? 'SQUARE TAKEN!' : 'DEFENDED!', 0, 16, 72, D.won ? '#ffd23f' : '#9ec8ff', 'center');
  chText(D.won ? CH_NAME[Math.abs(D.m.c)] + ' CAPTURED' : 'THE ATTACKING ' + CH_NAME[Math.abs(D.m.p)] + ' IS GONE', 0, 56, 22, '#ffffff', 'center');
  ctx.restore();
}
function drawChOver() {
  const C = chess, O = C.over; if (!O) return;
  const k = iEase.back(Math.min(1, C.t / 0.4));
  ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(-OX, H / 2 - 120, SW, 240);
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(k, k);
  chText(O.why, 0, -36, 34, '#ffffff', 'center');
  const title = O.win ? (chess.mode === 'cpu' ? (O.win === chess.human ? 'YOU WIN!' : 'THE CPU WINS') : chSideName(O.win) + ' WINS!') : 'DRAW';
  chText(title, 0, 40, 84, O.win ? '#ffd23f' : '#c9bfc4', 'center');
  ctx.restore();
  if (C.t > 0.8) chText('OK = PLAY AGAIN    BACK = MINIGAMES', W / 2, H / 2 + 100, 20, '#ffffff', 'center');
}
MINIGAMES.push({ id: 'chess', name: 'DOODLE CHESS', desc: 'Chess where every piece is a fighter - and every capture is a 1v1 for the square. VS CPU or 2 players.', color: '#d8b040',
  open(dev) { openChess(dev); } });
