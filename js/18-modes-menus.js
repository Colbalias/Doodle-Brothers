// ---------------- ARCADE MODE: a 64-fighter TOURNAMENT, then a BONUS ROUND against the boss Colbalias ----------------
// Pick your fighter and a difficulty. You're dropped into a random spot in a 64-fighter single-elimination bracket of
// random opponents (a fresh draw every run). Win your match and you go through; every OTHER match in that round is
// fought out in the background, so who you meet next is whoever won theirs. Win the FINAL and you're champion - then
// the BONUS ROUND: the arcade-only BOSS Colbalias on HELLFIRE (one more shadow clone allowed out at once, and an extra
// clone joining every exchange of his Shadow Clone Rush). Lose any tournament match and it all starts over - new draw.
const ARCADE_SIZE = 64;
const ARCADE_ROUND_NAMES = ['ROUND OF 64', 'ROUND OF 32', 'ROUND OF 16', 'QUARTERFINAL', 'SEMIFINAL', 'FINAL', 'BONUS ROUND'];
const ARCADE_COL_NAMES = ['ROUND OF 64', 'ROUND OF 32', 'ROUND OF 16', 'QUARTERS', 'SEMIS', 'FINAL'];   // (over the bracket's columns)
const ARCADE_FINAL = 5, ARCADE_BONUS = 6;                     // (round indexes: the final, then the bonus round)
const ARCADE_DIFFS = ['EASY', 'NORMAL', 'HARD', 'MASTER', 'IMPOSSIBLE'];
const ARCADE_STOCKS = 3;
// WATCH CPU: the whole tournament played out by a CPU (your fighter + difficulty) - no stars, just a show. Each screen moves
// itself on after a moment, and a finished tournament (won or lost) rolls straight into a brand new one. ESC = leave.
const ARCADE_WATCH = { vs: 2.6, lose: 4, win: 7 };
// NO REPEAT OPPONENTS (almost never) - decided at the DRAW, so the bracket never changes once it's made. The field is a
// proper MIX (every character turns up about as often as the others, scattered all over both sides). What's rigged is
// HOW THE BACKGROUND MATCHES GO: they're all settled when the bracket is drawn (br.pick), so that whoever comes through to
// face you each round is someone you haven't fought yet - then they're just revealed round by round.
// (ARCADE_LEAK: the small chance one of your opponents is picked with no care for repeats - so it CAN happen, just rarely.)
const ARCADE_LEAK = 0.005;
// THE TITLE you're chasing: the arcade tournament is THE BIGGEST RICHARD: LEGENDS COLLIDE - win it and the belt is yours
const ARCADE_TITLE = 'THE BIGGEST RICHARD', ARCADE_SUB = 'LEGENDS COLLIDE';
// COLTEN's loadout in ARCADE (and BOSS PRACTICE): picked on its fighter screen, and remembered
const arcadeKit = (() => {
  const ok = (slot, id) => COLTEN_LOADOUT[slot].some(o => o.id === id);
  try { const k = JSON.parse(localStorage.getItem('dbArcadeKit') || 'null'); if (k && ok('gun', k.gun) && ok('melee', k.melee)) return { gun: k.gun, melee: k.melee }; } catch (e) {}
  return { gun: 'bolter', melee: 'chainsword' };
})();
// a CPU COLTEN in arcade: a different melee weapon from the last one he brought (remembered between runs) and any gun
function arcadeCpuKit() {
  let last = null; try { last = localStorage.getItem('dbArcadeCpuMelee'); } catch (e) {}
  const any = list => list[Math.floor(realRandom() * list.length)].id;
  const melee = any(COLTEN_LOADOUT.melee.filter(o => o.id !== last));
  try { localStorage.setItem('dbArcadeCpuMelee', melee); } catch (e) {}
  return { melee, gun: any(COLTEN_LOADOUT.gun) };                    // (the POWER SWORD / FISTS take both slots - the gun's ignored)
}
function cycleArcadeKit(slot) { if (cycleLoadout(arcadeKit, slot)) try { localStorage.setItem('dbArcadeKit', JSON.stringify(arcadeKit)); } catch (e) {} }
const arcadeKitRect = k => ({ x: arcade && arcade.tag ? 60 : W / 2 - 290, y: 338 + k * 52, w: 170, h: 44 });   // 0 = GUN, 1 = MELEE (left of the fighter)
let arcadeRules = (() => { try { return localStorage.getItem('dbArcadeRules') || 'ultball'; } catch (e) { return 'ultball'; } })();   // ARCADE's rules: ULT BALL (default) or ANIME
function toggleArcadeRules() { arcadeRules = arcadeRules === 'ultball' ? 'anime' : 'ultball'; try { localStorage.setItem('dbArcadeRules', arcadeRules); } catch (e) {} menuSfx('move'); }
let arcade = null;   // { phase: 'pick' | 'vs' | 'lose' | 'win', sel, diff, round, t, dev, saved, active, br }
// ARCADE STARS (per fighter, shown in ARCADE only): win the tournament on a difficulty = that fighter's GOLD star for it;
// beat the bonus boss too = it turns RED. Kept on this computer. The win screen tells you when you've earned a new one.
const STARS_KEY = 'db-arcade-stars';
let arcadeStars = (() => { try { const v = JSON.parse(localStorage.getItem(STARS_KEY) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } })();
// ...and EVERY CHARACTER has their own five: { COLBY: ['EASY', 'HARD'], ... } (the home-screen row = beaten with anyone)
const CHAR_STARS_KEY = 'db-arcade-stars-char';
let arcadeCharStars = (() => { try { const v = JSON.parse(localStorage.getItem(CHAR_STARS_KEY) || '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch (e) { return {}; } })();
const charStars = ch => Array.isArray(arcadeCharStars[ch]) ? arcadeCharStars[ch] : [];
function earnArcadeStar(diff, ch) {
  if (!arcadeStars.includes(diff)) {
    arcadeStars.push(diff);
    try { localStorage.setItem(STARS_KEY, JSON.stringify(arcadeStars)); } catch (e) {}
  }
  if (!ch || charStars(ch).includes(diff)) return false;
  arcadeCharStars[ch] = [...charStars(ch), diff];
  try { localStorage.setItem(CHAR_STARS_KEY, JSON.stringify(arcadeCharStars)); } catch (e) {}
  return true;
}
// ...and beating the BONUS BOSS on top of it makes that star a RED STAR: { COLBY: ['HARD'], ... }
const BOSS_STARS_KEY = 'db-arcade-boss-char';
let arcadeBossStars = (() => { try { const v = JSON.parse(localStorage.getItem(BOSS_STARS_KEY) || '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch (e) { return {}; } })();
const bossStars = ch => Array.isArray(arcadeBossStars[ch]) ? arcadeBossStars[ch] : [];
function earnBossStar(diff, ch) {
  if (!ch || bossStars(ch).includes(diff)) return false;
  arcadeBossStars[ch] = [...bossStars(ch), diff];
  try { localStorage.setItem(BOSS_STARS_KEY, JSON.stringify(arcadeBossStars)); } catch (e) {}
  return true;
}
// a fighter's five little stars (gold = won the tournament on that difficulty with them; RED = beat the bonus boss too)
function drawCharStars(ch, cx, cy, r, sk, labels = true) {
  const got = charStars(ch), boss = bossStars(ch), gap = r * 2.8;
  ARCADE_DIFFS.forEach((dn, k) => {
    const x = cx + (k - 2) * gap;
    drawOneStar(x, cy, r, boss.includes(dn) ? 'red' : got.includes(dn) ? 'gold' : null, sk);
    if (labels) {                                               // (which difficulty each one is: E N H M I)
      sctx.font = `${Math.max(7, Math.round(r * 1.3))}px ${MARKER_FONT}`; sctx.textAlign = 'center';
      sctx.fillStyle = sk ? 'rgba(29,27,42,0.6)' : 'rgba(255,255,255,0.55)'; sctx.fillText(dn[0], x, cy + r + Math.max(6, r * 1.2));
    }
  });
}
// one star: 'gold' = won the tournament on that difficulty, 'red' = beat the bonus boss too, null = not yet
function drawOneStar(x, y, r, kind, sk) {
  starPath(sctx, x, y, r);
  if (kind === 'red') { sctx.fillStyle = '#ff2a2a'; sctx.fill(); sctx.lineWidth = Math.max(1.2, r * 0.18); sctx.strokeStyle = sk ? '#1d1b2a' : '#6a0808'; sctx.stroke(); }
  else if (kind === 'gold') { sctx.fillStyle = '#ffd23f'; sctx.fill(); sctx.lineWidth = Math.max(1.2, r * 0.18); sctx.strokeStyle = sk ? '#1d1b2a' : '#8a5a00'; sctx.stroke(); }
  else { sctx.lineWidth = Math.max(1.2, r * 0.15); sctx.strokeStyle = sk ? 'rgba(29,27,42,0.35)' : 'rgba(255,255,255,0.28)'; sctx.stroke(); }
}
// a 5-point star
function starPath(c, x, y, r) {
  c.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  c.closePath();
}
// the row of stars, top-left of the home screen: gold for every difficulty beaten, a faint outline for the rest
function drawArcadeStars(th) {
  withMenuDrawing(() => {
    const sk = th === 'sketch', x0 = sk ? 150 : 34, y0 = sk ? 58 : 40, gap = 46;
    ARCADE_DIFFS.forEach((dn, k) => {
      const x = x0 + k * gap, got = arcadeStars.includes(dn), red = Object.keys(arcadeBossStars).some(c => bossStars(c).includes(dn));
      starPath(sctx, x, y0, 17);
      if (got) {
        sctx.fillStyle = red ? '#ff2a2a' : dn === 'IMPOSSIBLE' ? '#ffe680' : '#ffd23f'; sctx.fill();
        sctx.lineWidth = 2.5; sctx.strokeStyle = sk ? '#1d1b2a' : red ? '#6a0808' : '#8a5a00'; sctx.stroke();
        if (dn === 'IMPOSSIBLE' && !sk) { sctx.save(); sctx.globalAlpha = 0.35 + 0.25 * Math.sin(menuTime * 4); sctx.fillStyle = '#ffffff'; starPath(sctx, x, y0, 9); sctx.fill(); sctx.restore(); }
      } else { sctx.lineWidth = 2; sctx.strokeStyle = sk ? 'rgba(29,27,42,0.35)' : 'rgba(255,255,255,0.25)'; sctx.stroke(); }
      sctx.font = th === 'pixel' ? `7px ${PX_FONT}` : sk ? `13px ${DOODLE_FONT}` : `11px ${CG_FONT}`;
      sctx.textAlign = 'center'; sctx.fillStyle = got ? (sk ? '#1d1b2a' : '#ffd23f') : (sk ? 'rgba(29,27,42,0.4)' : 'rgba(255,255,255,0.3)');
      sctx.fillText(dn === 'IMPOSSIBLE' ? 'IMPOSS.' : dn, x, y0 + 32);
    });
  });
}
const ARCADE_OUT = ['STICKMAN'];   // (not in arcade - to play or to fight: Stickman)   (Flame King, the Old Man and Lance Jr: IN)
const arcadePicks = () => ROSTER.filter(c => c && !ARCADE_OUT.includes(c));
function openArcade(dev, practice = false) {   // (practice = MINIGAMES > BOSS PRACTICE: straight to the boss, no stars)
  arcade = { phase: 'pick', sel: 0, diff: 1, round: 0, t: 0, dev: dev || 'keyboard', active: false, saved: null, br: null, watch: false, practice };
  scene = 'arcade';
}
// A NEW BRACKET: you + 63 fighters, in the 64 slots. br.rounds[r] = who's still in at round r
// (rounds[0] = all 64, rounds[1] = the 32 who won their first match... rounds[6] = the champion).
// br.pick[r][j] = who wins pair j of round r when you're not in it (0 = the top one, 1 = the bottom one).
// Your opponent in round r comes out of the block of 2^r slots next to yours: each block gets its own opponent - six
// different characters - who is in the block somewhere, and the block's matches are settled so they come through it.
function arcadeNewBracket(A) {
  if (A.tag) return tagNewBracket(A);                          // (TAG TEAM: 32 pairs - see 41-tag-arcade.js)
  const pool = arcadePicks(), me = pool[A.sel] || pool[0];
  const foes = pool.filter(c => c !== 'COLBALIAS');            // (Colbalias is saved for the BONUS ROUND - he never turns up in the bracket)
  const rnd = n => Math.floor(realRandom() * n);
  const shuffle = arr => { for (let i = arr.length - 1; i > 0; i--) { const j = rnd(i + 1); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
  // the field: EACH QUARTER of the bracket is dealt from its own fresh decks of the whole roster (a full deck, then part
  // of another - no one twice before everyone's had a spot), so everyone's spread evenly over both sides
  const slot = rnd(ARCADE_SIZE), field = new Array(ARCADE_SIZE), Q = ARCADE_SIZE / 4;
  for (let q = 0; q < 4; q++) {
    const bag = [];
    while (bag.length < Q) bag.push(...shuffle(foes.slice()));
    bag.length = Q; shuffle(bag);
    for (let i = 0; i < Q; i++) { const at = q * Q + i; field[at] = at === slot ? { c: me, me: true } : { c: bag[i], me: false }; }
  }
  // every background match: a coin flip, decided now
  const pick = [];
  for (let r = 0; r < ARCADE_FINAL; r++) pick[r] = Array.from({ length: ARCADE_SIZE >> (r + 1) }, () => rnd(2));
  // your six opponents: all different (a fresh shuffle of the roster), one per block
  const order = shuffle(foes.slice());
  for (let r = 0; r <= ARCADE_FINAL; r++) {
    const want = realRandom() < ARCADE_LEAK ? foes[rnd(foes.length)] : order[r % order.length];
    const n = 1 << r, start = ((slot >> r) ^ 1) << r;
    let at = [];
    for (let i = start; i < start + n; i++) if (field[i].c === want) at.push(i);
    if (!at.length) { const i = start + rnd(n); field[i].c = want; at = [i]; }   // (not drawn in that block? one spot of it goes to them)
    const t = at[rnd(at.length)];
    for (let q = 0; q < r; q++) pick[q][t >> (q + 1)] = (t >> q) & 1;   // (they win every match on their way out of the block)
  }
  A.br = { rounds: [field], pick };
  A.round = 0; A.bonusLost = false; A.lostTo = null; A.following = null;
}
// the fighter the run is following: your pick - or, WATCHING, whoever knocked them out (and on from there)
function arcadeMeChar(A) {
  if (!A.watch || !A.br) return arcadePicks()[A.sel];
  const R = A.br.rounds[Math.min(A.round, ARCADE_FINAL + 1)] || A.br.rounds[A.br.rounds.length - 1], e = R && R.find(q => q.me);
  return e ? e.c : arcadePicks()[A.sel];
}
const arcadeMeIdx = (A, r) => A.br.rounds[r] ? A.br.rounds[r].findIndex(e => e.me) : -1;
function arcadeFoe(A) {
  if (A.round >= ARCADE_BONUS) return 'COLBALIAS';
  const R = A.br.rounds[A.round], i = arcadeMeIdx(A, A.round);
  return R[i ^ 1].c;
}
// you won your match in round r: everyone else's matches that round are fought out (a coin flip each)
function arcadeAdvance(A) {
  const R = A.br.rounds[A.round], next = [];
  for (let i = 0; i < R.length; i += 2) {
    const a = R[i], b = R[i + 1];
    const P = A.br.pick && A.br.pick[A.round], w = P ? P[i >> 1] : undefined;
    next.push(a.me ? a : b.me ? b : w === undefined ? (realRandom() < 0.5 ? a : b) : w ? b : a);   // (settled at the draw - see br.pick)
  }
  A.br.rounds[A.round + 1] = next;
}
// (your normal couch setup is put away while you play arcade, and put back when you leave)
function arcadeSave() {
  arcade.saved = { players: players.map(p => ({ off: p.off, cpu: p.cpu, char: p.char, level: p.level, dev: p.dev, team: p.team, name: p.name, profile: p.profile, gun: p.gun, melee: p.melee })),
                   stage: gameOptions.stage, stocks: gameOptions.stocks, teams: gameOptions.teams, watch: watchMode };
}
function arcadeRestore() {
  const S = arcade && arcade.saved; if (!S) return;
  S.players.forEach((q, i) => Object.assign(players[i], q));
  gameOptions.stage = S.stage; gameOptions.stocks = S.stocks; gameOptions.teams = S.teams; watchMode = S.watch;
  for (const f of fighterPool) f.arcadeBoss = false;
}
function arcadeQuit() {
  if (arcade && arcade.tag && netplay) sbNet.leaveRoom();
  const practice = arcade && arcade.practice;
  arcadeRestore(); arcade = null;
  removeAllMinions(); paused = false; matchOver = null;
  if (practice) { openMinigames(); menuSfx('back'); return; }      // (BOSS PRACTICE: back to the minigames)
  scene = 'home'; home.phase = 'menu'; menuSfx('back');
}
const arcadeLeavePick = A => { arcadeRestore(); arcade = null; if (A.practice) { openMinigames(); menuSfx('back'); } else goHome(); };
function arcadeBegin(A, dev) {                                  // (from the pick screen: a fresh bracket, round of 32)
  A.dev = dev; arcadeSave(); A.active = true; arcadeNewBracket(A); A.phase = 'vs'; A.t = 0; menuSfx('go');
  if (A.practice) { A.br = { rounds: [[{ c: arcadePicks()[A.sel], me: true }]] }; A.round = ARCADE_BONUS; }   // (WATCH CPU works here too: your pick vs the boss, both CPUs)   // (BOSS PRACTICE: straight to the boss)
}
function arcadeStartRound() {
  if (arcade.tag) return tagStartRound();
  const A = arcade, foe = arcadeFoe(A), boss = A.round >= ARCADE_BONUS;
  const me = players[0], cpu = players[1];
  Object.assign(me, A.watch ? { off: false, cpu: true, dev: null, char: arcadeMeChar(A), level: 'AI ' + ARCADE_DIFFS[A.diff], team: 0, name: 'CPU' }   // (WATCH CPU: yours is a CPU too)
                            : { off: false, cpu: false, dev: A.dev, char: arcadePicks()[A.sel], team: 0, name: 'YOU' });
  Object.assign(cpu, { off: false, cpu: true, dev: null, char: foe, level: 'AI ' + ARCADE_DIFFS[A.diff], team: 1, name: 'CPU', gun: undefined, melee: undefined });
  Object.assign(me, me.char !== 'COLTEN' ? { gun: undefined, melee: undefined } : A.watch && A.following ? arcadeCpuKit() : arcadeKit);   // (your COLTEN: the loadout you picked)
  if (cpu.char === 'COLTEN') Object.assign(cpu, arcadeCpuKit());                 // (a CPU COLTEN: a different one every time)
  // (never YOUR OWN SKIN across the stage: the same character, they get a different skin - so it's clear who's who)
  cpu.alt = 0;
  if (cpu.char === me.char) { const n = altList(cpu.char).length + 1, mine = me.alt || 0, opts = [...Array(n).keys()].filter(k => k !== mine); if (opts.length) cpu.alt = opts[Math.floor(realRandom() * opts.length)]; }
  for (let i = 2; i < players.length; i++) players[i].off = true;
  // a RANDOM stage every tournament match (HELLFIRE is kept for the bonus boss fight)
  // (VERY unlikely to get the same stage twice in a row - some stages are rough on some characters - and less likely to
  //  get one it's already had this run, so a run goes round more of them)
  gameOptions.stage = arcadeStage(A, boss);
  gameOptions.stocks = ARCADE_STOCKS; gameOptions.teams = false; watchMode = !!A.watch;   // (watching: no controller jumps in; BACK pauses)
  for (const f of fighterPool) f.arcadeBoss = false;
  startMatch();
  fighters[1].arcadeBoss = boss;                  // (the boss version of Colbalias - see cloneMax / the clone rush)
  if (boss) { Object.assign(ARCADE_BOSS, ARCADE_BOSS_DIFF[ARCADE_DIFFS[A.diff]] || ARCADE_BOSS_DIFF.HARD);   // (scaled to your difficulty)
    const b = fighters[1]; b.cpuLevel = 'AI ' + ARCADE_BOSS.ai; b.stocks += ARCADE_BOSS.stocks; b.stats = { ...b.stats, runSpeed: b.stats.runSpeed * ARCADE_BOSS.speed, airSpeed: b.stats.airSpeed * ARCADE_BOSS.speed }; }   // ...his own AI level (a cut above IMPOSSIBLE, whatever difficulty you're on) + faster
  if (boss) fighters[1].name = 'BONUS BOSS';
}
// the stage for this round (solo and tag team)
function arcadeStage(A, boss) {
  const pool = STAGE_LIST.map((s, i) => i).filter(i => !STAGE_LIST[i].hell);
  const used = A.stagesUsed || (A.stagesUsed = []), last = used[used.length - 1];
  const wt = i => i === last ? 0.03 : used.includes(i) ? 0.35 : 1;
  let pick = pool[0], r = realRandom() * pool.reduce((t, i) => t + wt(i), 0);
  for (const i of pool) { r -= wt(i); if (r <= 0) { pick = i; break; } }
  if (boss) return STAGE_LIST.findIndex(s => s.hell);
  used.push(pick); return pick;
}
// a match just ended (called instead of the results screen while arcade is on)
function arcadeMatchOver(won) {
  const A = arcade;
  removeAllMinions();
  if (A.practice) { A.won = won; A.phase = 'practiceEnd'; A.t = 0; scene = 'arcade'; menuSfx(won ? 'go' : 'back'); return; }   // (BOSS PRACTICE: no stars - rematch or leave)
  if (A.round >= ARCADE_BONUS) {                                // the BONUS ROUND: you're champion either way - the star needs the win
    A.bonusLost = !won;
    A.newStar = !A.watch && earnArcadeStar(ARCADE_DIFFS[A.diff], arcadePicks()[A.sel]);   // (the star: for winning the tournament - never while just WATCHING)
    A.newBoss = !A.watch && won ? earnBossStar(ARCADE_DIFFS[A.diff], arcadePicks()[A.sel]) : false;   // (+ the BOSS STAR for beating Colbalias)
    A.payout = A.watch ? 0 : arcadePayout(A.diff, won); if (A.payout) walletAdd(A.payout);   // DOODLE BUCKS: 500 x2 per difficulty, x2 again for the boss (see 29-wallet-blackjack-shop.js)
    A.phase = 'win'; menuSfx(won ? 'go' : 'back');
  } else if (!won && A.watch) {                                 // WATCHING: your pick's out - the tournament goes on, following whoever beat them
    const R = A.br.rounds[A.round], i = arcadeMeIdx(A, A.round), w = R[i ^ 1];
    if (!A.following) A.pickOut = { c: R[i].c, round: A.round };
    R[i].me = false; w.me = true; A.following = w.c;
    arcadeAdvance(A); A.round++; A.phase = 'vs'; menuSfx('go');
  } else if (!won) { A.lostTo = arcadeFoe(A); A.phase = 'lose'; menuSfx('back'); }
  else { arcadeAdvance(A); A.round++; A.phase = 'vs'; menuSfx('go'); }
  A.t = 0; scene = 'arcade';
}
function arcadeUpdate(dt) {
  const A = arcade; if (!A) { scene = 'home'; return; }
  A.t += dt;
  const devs = menuDevices(dt), picks = arcadePicks();
  if (A.watch && A.phase !== 'pick') {                           // WATCH CPU: it runs itself (ESC / BACK = leave)
    if (devs.some(d => d.tap.esc || d.tap.back)) { arcadeQuit(); return; }
    if (A.phase === 'vs' && A.t > ARCADE_WATCH.vs) { arcadeStartRound(); return; }
    if ((A.phase === 'lose' && A.t > ARCADE_WATCH.lose) || (A.phase === 'win' && A.t > ARCADE_WATCH.win)) { arcadeNewBracket(A); A.phase = 'vs'; A.t = 0; menuSfx('go'); return; }
    mouse.click = mouse.right = mouse.moved = false;
    return;
  }
  if (A.tag) { tagUpdate(A, devs, dt); return; }                 // (TAG TEAM: see 41-tag-arcade.js)
  for (const d of devs) {
    if (A.phase !== 'pick' && A.dev && d.dev !== A.dev) continue;   // ONE PLAYER: once a run starts, only the device that started it counts
    if (A.phase === 'pick') {
      if (d.tap.left) { A.sel = (A.sel + picks.length - 1) % picks.length; menuSfx('move'); }
      if (d.tap.right) { A.sel = (A.sel + 1) % picks.length; menuSfx('move'); }
      if (d.tap.up) { A.diff = Math.max(0, A.diff - 1); menuSfx('move'); }
      if (d.tap.down) { A.diff = Math.min(ARCADE_DIFFS.length - 1, A.diff + 1); menuSfx('move'); }
      if (d.tap.alt) { A.watch = !A.watch; menuSfx('move'); }                   // TAB / Y = WATCH CPU on / off (boss practice too)
      if (picks[A.sel] === 'COLTEN') {                                         // COLTEN's LOADOUT: G / L1 = gun, M / R1 = melee
        if (d.dev === 'keyboard' ? tapped('KeyG') : d.tap.l1) cycleArcadeKit('gun');
        if (d.dev === 'keyboard' ? tapped('KeyM') : d.tap.r1) cycleArcadeKit('melee');
      }
      if (d.dev === 'keyboard' ? tapped('KeyU') : d.tap.turbo) toggleArcadeRules();   // U / controller X = ULT BALL <-> ANIME
      if (!A.practice && (d.dev === 'keyboard' ? tapped('KeyT') : d.tap.leave)) { tagToggle(A, d.dev); return; }   // T / SELECT = TAG TEAM
      if (d.tap.ok || d.tap.start) { arcadeBegin(A, d.dev); return; }
      if (d.tap.back || d.tap.esc) { arcadeLeavePick(A); return; }
    } else if (A.phase === 'vs') {
      if ((d.tap.ok || d.tap.start) && A.t > 0.4) { arcadeStartRound(); return; }
      if (d.tap.esc) { arcadeQuit(); return; }
    } else if (A.phase === 'lose') {
      if ((d.tap.ok || d.tap.start) && A.t > 0.6) { arcadeNewBracket(A); A.phase = 'vs'; A.t = 0; menuSfx('go'); return; }   // a brand new tournament
      if (d.tap.back || d.tap.esc) { arcadeQuit(); return; }
    } else if (A.phase === 'win') {
      if ((d.tap.ok || d.tap.start || d.tap.back || d.tap.esc) && A.t > 1) { arcadeQuit(); return; }
    } else if (A.phase === 'practiceEnd') {                          // BOSS PRACTICE over: go again, or back to the minigames
      if ((d.tap.ok || d.tap.start) && A.t > 0.6) { A.phase = 'vs'; A.t = 0; menuSfx('go'); return; }
      if ((d.tap.back || d.tap.esc) && A.t > 0.3) { arcadeQuit(); return; }
    }
  }
  if (mouse.click && A.phase === 'pick') {
    picks.forEach((c, k) => { if (inRect(mouse, arcadeTileRect(k))) { if (A.sel === k) arcadeBegin(A, 'keyboard'); else { A.sel = k; menuSfx('move'); } } });
    ARCADE_DIFFS.forEach((_, k) => { if (inRect(mouse, arcadeDiffRect(k))) { A.diff = k; menuSfx('move'); } });
    if (!A.practice && inRect(mouse, TAG_MODE_RECT)) { tagToggle(A); mouse.click = false; return; }
    if (inRect(mouse, ARCADE_WATCH_RECT)) { A.watch = !A.watch; menuSfx('move'); }
    if (inRect(mouse, ARCADE_RULES_RECT)) toggleArcadeRules();
    if (picks[A.sel] === 'COLTEN') ['gun', 'melee'].forEach((slot, k) => { if (inRect(mouse, arcadeKitRect(k))) cycleArcadeKit(slot); });
  }
  if (mouse.right && A.phase === 'pick') { arcadeLeavePick(A); }
  mouse.click = mouse.right = mouse.moved = false;
}
// the fighter tiles: one row up to 8 - more than that (up to the 16-fighter roster) = TWO balanced rows of slimmer tiles
const arcadeTileRect = k => {
  const n = arcadePicks().length, rows = n > 8 ? 2 : 1, cols = Math.ceil(n / rows), gap = rows > 1 ? 10 : 12;
  const w = Math.min(128, (W - 60 - (cols - 1) * gap) / cols), h = rows > 1 ? 44 : 64, row = Math.floor(k / cols), inRow = row < rows - 1 ? cols : n - cols * (rows - 1);
  const x0 = W / 2 - (inRow * w + (inRow - 1) * gap) / 2;
  return { x: x0 + (k - row * cols) * (w + gap), y: rows > 1 ? 456 + row * (h + 6) : 470, w, h };
};
const arcadeDiffRect = k => ({ x: W / 2 - 340 + k * 136, y: 580, w: 128, h: 44 });
const ARCADE_WATCH_RECT = { x: W / 2 + 352, y: 580, w: 170, h: 44 };
const ARCADE_RULES_RECT = { x: W / 2 - 522, y: 580, w: 170, h: 44 };   // ULT BALL / ANIME
function drawArcade() {
  const A = arcade; if (!A) return;
  const th = menuTheme(), px = th === 'pixel', sk = th === 'sketch';
  const F = (s, bold) => px ? `${Math.max(8, Math.round(s * 0.5))}px ${PX_FONT}` : sk ? `${s}px ${DOODLE_FONT}` : `${bold ? 'italic ' : ''}${s}px ${CG_FONT}`;
  const ink = sk ? INK : '#ffffff', dim = sk ? '#5a5470' : '#c9bfc4', accent = sk ? MARKERS[0] : '#ffd23f';
  const gold = sk ? MARKERS[3] : '#ffd23f', faint = sk ? 'rgba(29,27,42,0.35)' : 'rgba(255,255,255,0.28)';
  const picks = arcadePicks();
  withMenuDrawing(() => {
    if (sk) drawNotebook(); else if (px) { drawPXBackground(); blitPX(); } else drawCGBackground();
    // THE CHAMPIONSHIP BELT: leather straps, side plates and the big gold centre plate with the title on it
    const belt = (cx, cy, k, lit = true) => {
      const pw = 330 * k, ph = 62 * k, gl = lit ? 0.75 + 0.25 * Math.sin(menuTime * 3) : 0.45;
      sctx.save();
      sctx.fillStyle = sk ? 'rgba(29,27,42,0.85)' : '#1a1012'; sctx.fillRect(cx - pw * 0.95, cy - ph * 0.28, pw * 1.9, ph * 0.56);   // the strap
      sctx.fillStyle = sk ? MARKERS[3] : '#b8892a';
      for (const sd of [-1, 1]) for (const j of [0.62, 0.8]) {     // the side plates
        const x = cx + sd * pw * j; sctx.beginPath(); sctx.arc(x, cy, ph * 0.3, 0, Math.PI * 2); sctx.fill();
        sctx.fillStyle = sk ? INK : '#7a5a14'; sctx.beginPath(); sctx.arc(x, cy, ph * 0.12, 0, Math.PI * 2); sctx.fill(); sctx.fillStyle = sk ? MARKERS[3] : '#b8892a';
      }
      const g = sctx.createLinearGradient(0, cy - ph / 2, 0, cy + ph / 2);   // the centre plate
      g.addColorStop(0, sk ? '#ffe680' : '#fff2a8'); g.addColorStop(0.45, '#ffd23f'); g.addColorStop(1, sk ? '#e0a020' : '#a8740c');
      sctx.globalAlpha = lit ? 1 : 0.6; sctx.fillStyle = g;
      sctx.beginPath();
      sctx.moveTo(cx - pw / 2 + 18 * k, cy - ph / 2); sctx.lineTo(cx + pw / 2 - 18 * k, cy - ph / 2); sctx.lineTo(cx + pw / 2, cy); sctx.lineTo(cx + pw / 2 - 18 * k, cy + ph / 2);
      sctx.lineTo(cx - pw / 2 + 18 * k, cy + ph / 2); sctx.lineTo(cx - pw / 2, cy); sctx.closePath(); sctx.fill();
      sctx.lineWidth = 3 * k; sctx.strokeStyle = sk ? INK : '#6a4a08'; sctx.stroke();
      if (!sk && lit) { sctx.globalAlpha = 0.35 * gl; sctx.fillStyle = '#ffffff'; sctx.fillRect(cx - pw * 0.42, cy - ph * 0.36, pw * 0.84, ph * 0.12); sctx.globalAlpha = 1; }
      sctx.textAlign = 'center'; sctx.fillStyle = sk ? INK : '#3a2402';
      sctx.font = F(Math.round(30 * k), true); sctx.fillText(ARCADE_TITLE, cx, cy + 6 * k);
      sctx.font = F(Math.round(12 * k), true); sctx.fillStyle = sk ? MARKERS[0] : '#8a1010'; sctx.fillText(ARCADE_SUB, cx, cy + 22 * k);
      sctx.restore();
    };
    const title = (str, y, size, col) => { sctx.textAlign = 'center'; sctx.font = F(size, true); sctx.fillStyle = sk ? 'rgba(29,27,42,0.9)' : '#000'; sctx.fillText(str, W / 2 + 4, y + 4); sctx.fillStyle = col || (sk ? MARKERS[0] : '#ffffff'); sctx.fillText(str, W / 2, y); };
    // THE BRACKET: 16 fighters down each side, every round's winners moving in toward the middle, the two finalists
    // meeting in the centre - and the champion's box (+ the bonus round) above them.
    // top = y of the first box, sp = the gap between the first-round boxes
    const bracket = (top, sp) => {
      // (THE ROUND OF 64 is packed in at half the spacing - from the round of 32 on, everything sits where it always did)
      const tag = !!A.tag, r0 = tag ? 1 : 0;                        // (TAG TEAM: two names to a box - wider boxes, no round of 64)
      const br = A.br, bw = tag ? 112 : 90, bh = Math.min(22, sp - 2), colX = tag ? [0, 6, 122, 238, 354, 486] : [6, 104, 202, 300, 398, 496], half = ARCADE_SIZE / 2, u = sp / 2;
      const bhOf = r => r === 0 ? Math.max(6, u - 1.5) : bh;
      const R = r => (br && br.rounds[r]) || null;
      const yOf = (r, i) => { const n = half >> r, k = i % n, span = (1 << r); return top + (k * span + (span - 1) / 2) * u - (r === 0 ? 0 : (bh - bhOf(0)) / 2); };   // (each box sits midway between the two it came from)
      const xOf = (r, i) => { const n = half >> r; return i < n ? colX[r] : W - colX[r] - bw; };
      const cur = A.round, live = A.phase === 'vs' || A.phase === 'pick';
      // the connector lines first
      sctx.lineWidth = 2; sctx.lineCap = 'round';
      for (let r = r0; r < ARCADE_FINAL; r++) {
        const n = ARCADE_SIZE >> r;
        for (let i = 0; i < n; i++) {
          const x = xOf(r, i), y = yOf(r, i) + bhOf(r) / 2, left = i < n / 2, j = i >> 1;
          const nx = xOf(r + 1, j), ny = yOf(r + 1, j) + bh / 2;
          const ex = left ? x + bw : x, tx = left ? nx : nx + bw, mx = (ex + tx) / 2;
          const nxt = R(r + 1), went = nxt && R(r) && nxt[j] === R(r)[i];
          sctx.strokeStyle = went ? (R(r)[i].me ? gold : (sk ? 'rgba(29,27,42,0.7)' : 'rgba(255,255,255,0.6)')) : faint;
          sctx.beginPath(); sctx.moveTo(ex, y); sctx.lineTo(mx, y); sctx.lineTo(mx, ny); sctx.lineTo(tx, ny); sctx.stroke();
        }
      }
      { const ly = yOf(ARCADE_FINAL, 0) + bh / 2, champ = R(ARCADE_FINAL + 1);   // the two finalists, joined in the middle
        sctx.strokeStyle = champ ? gold : faint; sctx.beginPath(); sctx.moveTo(colX[ARCADE_FINAL] + bw, ly); sctx.lineTo(W - colX[ARCADE_FINAL] - bw, ly); sctx.stroke();
        sctx.beginPath(); sctx.moveTo(W / 2, ly); sctx.lineTo(W / 2, ly - sp * 2.2); sctx.stroke(); }
      // the boxes
      const drawBox = (x, y, e, opts = {}) => {
        const bh = opts.bh || bhOf(1);
        const me = e && e.me, out = opts.out, now = opts.now, glow = now ? 0.65 + 0.35 * Math.sin(menuTime * 6) : 1;
        if (!sk) {
          sctx.fillStyle = 'rgba(8,6,8,0.85)'; sctx.fillRect(x, y, bw, bh);
          if (me) { sctx.fillStyle = now ? 'rgba(214,42,34,' + (0.5 + 0.4 * glow) + ')' : out ? 'rgba(90,30,30,0.6)' : 'rgba(60,150,60,0.7)'; sctx.fillRect(x, y, bw, bh); }
          else if (opts.boss) { sctx.fillStyle = 'rgba(122,0,40,0.8)'; sctx.fillRect(x, y, bw, bh); }
          sctx.strokeStyle = now ? '#ffd23f' : opts.boss ? '#ff2a2a' : me ? '#ffffff' : 'rgba(255,255,255,0.35)'; sctx.lineWidth = now ? 2.5 : 1.2; sctx.strokeRect(x, y, bw, bh);
        } else {
          if (me) { sctx.fillStyle = now ? 'rgba(255,224,40,0.7)' : 'rgba(80,190,90,0.35)'; sctx.fillRect(x, y, bw, bh); }
          doodleRect(x, y, bw, bh, Math.floor(x + y), INK, now ? 2.5 : 1.3);
        }
        if (!e) return;
        const name = e.c2 ? charName(e.c) + ' + ' + charName(e.c2) : (me ? (A.watch ? 'CPU - ' : 'YOU - ') : '') + charName(e.c);
        sctx.textAlign = 'left'; if (e.c2) fitFont(sctx, name, bw - 10, 11, s => F(s, true)); else sctx.font = F(bh > 18 ? 12 : bh > 10 ? 10 : 7, true);
        sctx.fillStyle = out ? (sk ? 'rgba(29,27,42,0.35)' : 'rgba(255,255,255,0.3)') : me ? (sk ? INK : '#ffffff') : opts.boss ? (sk ? MARKERS[0] : '#ff8a8a') : (sk ? INK : '#e8e0e4');
        let txt = name; while (sctx.measureText(txt).width > bw - 10 && txt.length > 3) txt = txt.slice(0, -1);
        sctx.fillText(txt, x + 5, y + bh / 2 + 4);
        if (out) { const tw = sctx.measureText(txt).width; sctx.strokeStyle = sctx.fillStyle; sctx.lineWidth = 1.2; sctx.beginPath(); sctx.moveTo(x + 5, y + bh / 2); sctx.lineTo(x + 5 + tw, y + bh / 2); sctx.stroke(); }   // (knocked out)
      };
      for (let r = r0; r <= ARCADE_FINAL; r++) {
        const n = ARCADE_SIZE >> r, ent = R(r), nxt = R(r + 1);
        for (let i = 0; i < n; i++) {
          const e = ent && ent[i], out = !!(e && nxt && nxt[i >> 1] !== e);
          const now = live && br && r === cur && e && (e.me || (ent[i ^ 1] && ent[i ^ 1].me)) && A.phase === 'vs';
          drawBox(xOf(r, i), yOf(r, i), e, { out, now, bh: bhOf(r) });
        }
      }
      // round names over the columns
      sctx.textAlign = 'center'; sctx.font = F(10, true); sctx.fillStyle = dim;
      ARCADE_COL_NAMES.forEach((nm, r) => { if (r < r0) return; sctx.fillText(nm, colX[r] + bw / 2, top - 8); sctx.fillText(nm, W - colX[r] - bw / 2, top - 8); });
      // the CHAMPION's box + the trophy, and the BONUS ROUND beside it
      const cy = yOf(ARCADE_FINAL, 0) - sp * 2.2 - bh, cx = W / 2 - bw / 2, champ = R(ARCADE_FINAL + 1) && R(ARCADE_FINAL + 1)[0];
      drawBox(cx, cy, champ, { now: false });
      sctx.textAlign = 'center'; sctx.font = F(10, true); sctx.fillStyle = champ ? gold : dim; sctx.fillText(ARCADE_TITLE, W / 2, cy - 6);
      { const tx = W / 2, ty = cy - 40;
        sctx.fillStyle = champ ? '#ffd23f' : faint;
        sctx.beginPath(); sctx.moveTo(tx - 12, ty - 12); sctx.lineTo(tx + 12, ty - 12); sctx.quadraticCurveTo(tx + 10, ty + 5, tx, ty + 7); sctx.quadraticCurveTo(tx - 10, ty + 5, tx - 12, ty - 12); sctx.fill();
        sctx.fillRect(tx - 2.5, ty + 7, 5, 7); sctx.fillRect(tx - 8, ty + 14, 16, 4); }
      { const bx = cx + bw + (tag ? 5 : 50), bonusNow = A.round >= ARCADE_BONUS;
        sctx.strokeStyle = bonusNow ? '#ff2a2a' : faint; sctx.lineWidth = 2; sctx.setLineDash([5, 5]);
        sctx.beginPath(); sctx.moveTo(cx + bw, cy + bh / 2); sctx.lineTo(bx, cy + bh / 2); sctx.stroke(); sctx.setLineDash([]);
        drawBox(bx, cy, { c: 'COLBALIAS', c2: tag ? 'BROLY' : undefined, me: false }, { boss: true, now: bonusNow && A.phase === 'vs', out: A.phase === 'win' && !A.bonusLost });
        sctx.textAlign = 'center'; sctx.font = F(10, true); sctx.fillStyle = sk ? MARKERS[0] : '#ff6a6a'; sctx.fillText('BONUS ROUND', bx + bw / 2, cy - 6); }
      sctx.textAlign = 'center';
    };
    if (A.tag) { drawTagArcade({ F, ink, dim, accent, gold, sk, picks, belt, title, bracket }); return; }   // TAG TEAM
    if (A.phase === 'pick' && !A.practice) tagButton({ F, sk }, TAG_MODE_RECT, 71, 'MODE: SOLO', 'T / SELECT = TAG TEAM + ONLINE', '#a8261e');
    if (A.phase === 'pick' && A.practice) {                        // BOSS PRACTICE: the header + the boss waiting
      title('BOSS PRACTICE', 70, 54, '#ff2a2a');
      sctx.font = F(16); sctx.fillStyle = dim; sctx.textAlign = 'center';
      sctx.fillText('Pick your fighter and ANY difficulty - then it is you vs. the arcade FINAL BOSS on Hellfire. No stars, just practice.', W / 2, 108);
      const keepB = sketch; if (sk) sketch = true;
      drawPortrait('COLBALIAS', W / 2 + 380, 400, 1.5, sk ? INK : (CHARACTERS.COLBALIAS.look.body || '#fff'), menuTime, -1);
      sketch = keepB;
      sctx.font = F(20, true); sctx.fillStyle = '#ff6a6a'; sctx.fillText('THE BOSS', W / 2 + 380, 420);
      const bd = ARCADE_BOSS_DIFF[ARCADE_DIFFS[A.diff]];
      sctx.font = F(13); sctx.fillStyle = dim;
      sctx.fillText('AI ' + bd.ai + '  -  TAKES ' + Math.round(bd.taken * 100) + '% DMG  -  DEALS ' + Math.round(bd.dealt * 100) + '%', W / 2 + 380, 440);
    } else if (A.phase === 'pick') {
      belt(W / 2, 52, 1.05);
      sctx.font = F(15); sctx.fillStyle = dim; sctx.textAlign = 'center';
      sctx.fillText('64 legends. ONE belt. Win 6 in a row to be crowned ' + ARCADE_TITLE + ' - then defend it against the BONUS BOSS.', W / 2, 104);
      bracket(146, 16);
    }
    if (A.phase === 'pick') {
      const ch = picks[A.sel];
      const keep = sketch; if (sk) sketch = true;
      drawPortrait(ch, W / 2, 440, 1.8, sk ? INK : (CHARACTERS[ch].look.body || '#fff'), menuTime);
      sketch = keep;
      sctx.font = F(30, true); sctx.fillStyle = ink; sctx.textAlign = 'center'; sctx.fillText(charName(ch), W / 2, 446);
      picks.forEach((c, k) => {
        const r = arcadeTileRect(k), on = k === A.sel;
        if (sk) { if (on) { sctx.fillStyle = 'rgba(255,224,40,0.75)'; sctx.fillRect(r.x, r.y, r.w, r.h); } doodleRect(r.x, r.y, r.w, r.h, k + 20, INK, on ? 3 : 1.5); }
        else slantRect(r.x, r.y, r.w, r.h, 10, on ? '#d62a22' : 'rgba(20,16,18,0.85)');
        const slim = r.h < 60;                                        // (two rows: a slimmer tile - the name, and the stars under it)
        fitFont(sctx, charName(c), r.w - 16, slim ? 13 : 16, s => F(s, true)); sctx.fillStyle = on ? (sk ? INK : '#ffffff') : dim;
        sctx.fillText(charName(c), r.x + r.w / 2, r.y + (slim ? 20 : 34));
        drawCharStars(c, r.x + r.w / 2, r.y + (slim ? 33 : 50), slim ? 4 : 5, sk, !slim);
      });
      sctx.textAlign = 'center';
      sctx.font = F(16, true); sctx.fillStyle = dim; sctx.fillText('DIFFICULTY', W / 2, 568);
      ARCADE_DIFFS.forEach((dn, k) => {
        const r = arcadeDiffRect(k), on = k === A.diff;
        if (sk) { if (on) { sctx.fillStyle = 'rgba(232,67,58,0.35)'; sctx.fillRect(r.x, r.y, r.w, r.h); } doodleRect(r.x, r.y, r.w, r.h, k + 40, INK, on ? 3 : 1.5); }
        else slantRect(r.x, r.y, r.w, r.h, 8, on ? (dn === 'IMPOSSIBLE' ? '#7a00a8' : '#d62a22') : 'rgba(20,16,18,0.85)');
        fitFont(sctx, dn, r.w - 30, 16, s => F(s, true)); sctx.fillStyle = on ? (sk ? INK : '#ffffff') : dim; sctx.fillText(dn, r.x + r.w / 2 - 6, r.y + 29);
        const chs = picks[A.sel];                                   // (this fighter's star for this difficulty)
        drawOneStar(r.x + r.w - 13, r.y + 13, 8, bossStars(chs).includes(dn) ? 'red' : charStars(chs).includes(dn) ? 'gold' : null, sk);
      });
      if (ch === 'COLTEN') ['gun', 'melee'].forEach((slot, k) => {                    // COLTEN's LOADOUT
        const r = arcadeKitRect(k), o = loadoutShown(arcadeKit, slot), hov = inRect(mouse, r);
        if (sk) { sctx.fillStyle = hov ? 'rgba(255,224,40,0.5)' : 'rgba(29,27,42,0.72)'; sctx.fillRect(r.x, r.y, r.w, r.h); doodleRect(r.x, r.y, r.w, r.h, 90 + k, INK, 2); }
        else slantRect(r.x, r.y, r.w, r.h, 8, hov ? '#1f6fd6' : 'rgba(20,16,18,0.92)');
        drawLoadoutIcon(o.id, r.x + 30, r.y + r.h / 2);
        sctx.textAlign = 'left'; sctx.font = F(13, true); sctx.fillStyle = '#ffffff'; sctx.fillText(o.name, r.x + 56, r.y + 21);
        sctx.font = F(10); sctx.fillStyle = '#c9bfc4'; sctx.fillText(slot === 'gun' ? 'GUN  -  G / L1' : 'MELEE  -  M / R1', r.x + 56, r.y + 36);
        sctx.textAlign = 'center';
      });
      { const r = ARCADE_RULES_RECT, ub = arcadeRules === 'ultball';                // the RULES toggle: ULT BALL / ANIME
        if (sk) { if (ub) { sctx.fillStyle = 'rgba(150,80,255,0.35)'; sctx.fillRect(r.x, r.y, r.w, r.h); } doodleRect(r.x, r.y, r.w, r.h, 78, INK, 2); }
        else slantRect(r.x, r.y, r.w, r.h, 8, ub ? '#7a2cc8' : '#a8261e');
        sctx.textAlign = 'center'; sctx.font = F(15, true); sctx.fillStyle = sk ? INK : '#ffffff';
        sctx.fillText(ub ? 'ULT BALL' : 'ANIME', r.x + r.w / 2, r.y + 22);
        sctx.font = F(10); sctx.fillText('RULES  -  U / X', r.x + r.w / 2, r.y + 37); }
      { const r = ARCADE_WATCH_RECT, on = !!A.watch;                                 // the WATCH CPU toggle (boss practice too)
        if (sk) { if (on) { sctx.fillStyle = 'rgba(80,160,255,0.35)'; sctx.fillRect(r.x, r.y, r.w, r.h); } doodleRect(r.x, r.y, r.w, r.h, 77, INK, on ? 3 : 1.5); }
        else slantRect(r.x, r.y, r.w, r.h, 8, on ? '#1f6fd6' : 'rgba(20,16,18,0.85)');
        sctx.textAlign = 'center'; sctx.font = F(15, true); sctx.fillStyle = on ? (sk ? INK : '#ffffff') : dim;
        sctx.fillText('WATCH CPU: ' + (on ? 'ON' : 'OFF'), r.x + r.w / 2, r.y + 22);
        sctx.font = F(10); sctx.fillText(on ? (A.practice ? 'CPU VS THE BOSS - JUST WATCH' : 'NO STARS - JUST WATCH') : 'TAB / Y', r.x + r.w / 2, r.y + 37); }
      sctx.font = F(13); sctx.fillStyle = dim; sctx.textAlign = 'center';
      sctx.fillText(A.practice ? 'PRACTICE: NO STARS ARE EARNED OR LOST HERE' : charName(picks[A.sel]) + "'S STARS:  GOLD = WON " + ARCADE_TITLE + " ON IT   -   RED = BEAT THE BONUS BOSS TOO", W / 2, 642);
      sctx.font = F(15); sctx.fillStyle = dim;
      sctx.fillText(A.practice ? 'LEFT / RIGHT = FIGHTER   -   UP / DOWN = DIFFICULTY   -   TAB / Y = WATCH CPU   -   U = RULES   -   J / ENTER = FIGHT   -   K / ESC = BACK'
                               : 'LEFT / RIGHT = FIGHTER   -   UP / DOWN = DIFFICULTY   -   TAB / Y = WATCH CPU   -   U = RULES   -   J / ENTER = START   -   K / ESC = BACK', W / 2, H - 16);
    } else if (A.phase === 'vs') {
      const foe = arcadeFoe(A), boss = A.round >= ARCADE_BONUS, me = arcadeMeChar(A);
      sctx.textAlign = 'center'; sctx.font = F(19, true); sctx.fillStyle = gold; sctx.fillText(A.practice ? 'MINIGAMES' : ARCADE_TITLE + ': ' + ARCADE_SUB, W / 2, 22);
      title(A.practice ? 'BOSS PRACTICE' : ARCADE_ROUND_NAMES[Math.min(A.round, ARCADE_BONUS)], 62, boss ? 54 : 46, boss ? '#ff2a2a' : null);
      { const left = ARCADE_FINAL + 1 - A.round; sctx.textAlign = 'center'; sctx.font = F(16, true); sctx.fillStyle = boss ? '#ff6a6a' : gold;
        sctx.fillText(A.practice ? 'THE ARCADE FINAL BOSS - PRACTICE, NO STARS' : boss ? 'DEFEND THE BELT - BEAT THE BONUS BOSS FOR A RED STAR' : left === 1 ? 'ONE WIN FROM BEING ' + ARCADE_TITLE : left + ' WINS FROM ' + ARCADE_TITLE, W / 2, 88); }
      if (!A.practice) bracket(124, 15);
      const keep = sketch; if (sk) sketch = true;
      drawPortrait(me, W / 2 - 260, 640, 1.55, sk ? INK : (CHARACTERS[me].look.body || '#fff'), menuTime, 1);
      drawPortrait(foe, W / 2 + 260, 640, 1.55, sk ? INK : (CHARACTERS[foe].look.body || '#fff'), menuTime, -1);
      sketch = keep;
      sctx.textAlign = 'center'; sctx.font = F(24, true); sctx.fillStyle = ink;
      sctx.fillText(charName(me), W / 2 - 260, 668); sctx.fillText(charName(foe), W / 2 + 260, 668);
      sctx.font = F(70, true); sctx.fillStyle = boss ? '#ff2a2a' : accent; sctx.fillText('VS', W / 2, 600);
      sctx.font = F(15); sctx.fillStyle = dim;
      sctx.fillText(ARCADE_DIFFS[A.diff] + '  -  ' + ARCADE_STOCKS + ' STOCKS' + (boss ? '  -  HELLFIRE  -  THE BOSS, ' + ARCADE_DIFFS[A.diff] + ': ' + (ARCADE_BOSS_DIFF[ARCADE_DIFFS[A.diff]].clones ? '+' + ARCADE_BOSS_DIFF[ARCADE_DIFFS[A.diff]].clones + ' CLONES' : 'NO EXTRA CLONES') + (ARCADE_BOSS_DIFF[ARCADE_DIFFS[A.diff]].stocks ? ', +' + ARCADE_BOSS_DIFF[ARCADE_DIFFS[A.diff]].stocks + ' STOCKS' : '') : ''), W / 2, 682);
      if (A.watch) { sctx.font = F(18, true); sctx.fillStyle = '#5aa8ff';
        sctx.fillText(A.following ? charName(A.pickOut.c) + ' IS OUT - NOW FOLLOWING ' + charName(me) + '   -   ESC = LEAVE' : 'WATCH CPU - NO STARS   -   ESC = LEAVE', W / 2, 710); }
      else if (A.t > 0.4) { sctx.font = F(20, true); sctx.fillStyle = Math.sin(menuTime * 5) > 0 ? accent : ink; sctx.fillText('PRESS J / ENTER WHEN YOU ARE READY', W / 2, 710); }   // (it waits for you)
    } else if (A.phase === 'practiceEnd') {                        // BOSS PRACTICE: how it went
      const me = arcadeMeChar(A);
      title(A.won ? 'BOSS DEFEATED!' : 'THE BOSS WINS', 150, 72, A.won ? '#ffd23f' : '#ff2a2a');
      sctx.textAlign = 'center'; sctx.font = F(22); sctx.fillStyle = ink;
      sctx.fillText(charName(me) + (A.won ? ' beat the final boss on ' : ' fell to the final boss on ') + ARCADE_DIFFS[A.diff] + '.  (Practice - no stars.)', W / 2, 200);
      const keepE = sketch; if (sk) sketch = true;
      drawPortrait(me, W / 2 - 220, 560, 1.7, sk ? INK : (CHARACTERS[me].look.body || '#fff'), menuTime, 1);
      drawPortrait('COLBALIAS', W / 2 + 220, 560, 1.7, sk ? INK : (CHARACTERS.COLBALIAS.look.body || '#fff'), menuTime, -1);
      sketch = keepE;
      sctx.font = F(20); sctx.fillStyle = dim;
      if (A.t > 0.6) sctx.fillText('J / ENTER = REMATCH   -   K / ESC = BACK TO MINIGAMES', W / 2, H - 30);
    } else if (A.phase === 'lose') {
      title('KNOCKED OUT', 92, 72, '#ff2a2a');
      sctx.textAlign = 'center'; sctx.font = F(22); sctx.fillStyle = ink;
      sctx.fillText('Out in the ' + ARCADE_ROUND_NAMES[A.round].toLowerCase() + ' to ' + charName(A.lostTo || '') + ' - ' + ARCADE_TITLE + ' slips away. A new tournament starts from the round of 64.', W / 2, 136);
      bracket(176, 16);
      sctx.font = F(20); sctx.fillStyle = dim;
      if (A.watch) sctx.fillText('WATCH CPU - A NEW TOURNAMENT STARTS IN A MOMENT   -   ESC = LEAVE', W / 2, H - 30);
      else if (A.t > 0.6) sctx.fillText('J / ENTER = NEW TOURNAMENT   -   K / ESC = QUIT', W / 2, H - 30);
    } else if (A.phase === 'win') {
      sctx.textAlign = 'center'; sctx.font = F(16, true); sctx.fillStyle = gold; sctx.fillText(ARCADE_SUB + ' - CHAMPION', W / 2, 22);
      title(charName(arcadeMeChar(A)) + ' IS ' + ARCADE_TITLE + '!', 70, 46, '#ffd23f');
      sctx.textAlign = 'center'; sctx.font = F(20); sctx.fillStyle = ink;
      sctx.fillText(A.bonusLost ? 'The belt is yours - but the BONUS BOSS was too much. Beat it to turn your star RED!'
                                : 'The belt is yours AND the BONUS BOSS is beaten on ' + ARCADE_DIFFS[A.diff] + '.', W / 2, 108);
      if (A.payout) { sctx.textAlign = 'center'; sctx.font = F(24, true); sctx.fillStyle = '#9ef08a'; sctx.fillText('+' + bucks(A.payout) + ' DOODLE BUCKS' + (A.bonusLost ? '' : '  (DOUBLED FOR THE BONUS BOSS!)') + '   -   WALLET ' + bucks(wallet), W / 2, 136); }
      belt(W / 2, 440, 1.25);
      bracket(150, 14);
      // THE STAR: earned (new) / already had it - and how many of the five they've got
      if (A.watch) { sctx.textAlign = 'center'; sctx.font = F(20, true); sctx.fillStyle = '#5aa8ff'; sctx.fillText('WATCH CPU - NO STARS EARNED', W / 2 - 200, 570); }
      else {
        const dn = ARCADE_DIFFS[A.diff], pulse = 1 + 0.08 * Math.sin(A.t * 6), sx = W / 2 - 300, sy = 560;
        const red = !A.bonusLost || bossStars(picks[A.sel]).includes(dn);
        starPath(sctx, sx, sy, 30 * (A.newStar || A.newBoss ? pulse : 1)); sctx.fillStyle = red ? '#ff2a2a' : '#ffd23f'; sctx.fill(); sctx.lineWidth = 3; sctx.strokeStyle = sk ? INK : red ? '#6a0808' : '#8a5a00'; sctx.stroke();
        sctx.textAlign = 'left'; sctx.font = F(26, true); sctx.fillStyle = A.newStar ? '#ffd23f' : ink;
        const who = charName(picks[A.sel]);
        const bossTxt = A.bonusLost ? '' : A.newBoss ? '  -  IT TURNS RED!' : '  (already red)';
        sctx.fillText((A.newStar || A.newBoss ? 'NEW ' + who + ' ' + dn + ' ' + (red ? 'RED' : 'GOLD') + ' STAR!' : who + ' already has the ' + dn + ' ' + (red ? 'red' : 'gold') + ' star') + (A.newStar && A.newBoss ? '' : bossTxt), sx + 46, sy + 4);
        sctx.font = F(17); sctx.fillStyle = dim;
        sctx.fillText(charStars(picks[A.sel]).length + ' OF ' + ARCADE_DIFFS.length + ' STARS WITH ' + who + '  -  see them on the arcade fighter pick', sx + 46, sy + 32);
        drawCharStars(picks[A.sel], sx + 46 + 70, sy + 58, 9, sk);
      }
      const keep = sketch; if (sk) sketch = true;
      { const wc = arcadeMeChar(A); drawPortrait(wc, W / 2 + 420, 680, 2.0, sk ? INK : (CHARACTERS[wc].look.body || '#fff'), menuTime); }
      sketch = keep;
      sctx.textAlign = 'center';
      if (A.watch) { sctx.font = F(18); sctx.fillStyle = dim; sctx.fillText('A NEW TOURNAMENT STARTS IN A MOMENT   -   ESC = LEAVE', W / 2, H - 16); }
      else if (A.t > 1) { sctx.font = F(18); sctx.fillStyle = dim; sctx.fillText('PRESS ANY BUTTON', W / 2, H - 16); }
    }
  });
}
// ---------------- MINIGAMES: a menu of side modes (room for lots more - it's a grid that scrolls) ----------------
const MINIGAMES = [
  { id: 'bossPractice', name: 'BOSS PRACTICE', desc: 'Fight the arcade FINAL BOSS - Colbalias on Hellfire - on any difficulty. No stars, just practice.', color: '#ff2a2a',
    open(dev) { openArcade(dev, true); } },
  { id: 'hunterBall', name: 'HUNTER BALL', desc: 'A ki blast that HUNTS you. Perfect block it back, dodge it, lead it into someone. Solo vs Hunter for the top 20, 2-player VERSUS, PARTY for up to 8 (with CPUs) - or WATCH the CPUs play.', color: '#3fae2a',
    open(dev) { openHunterBall(dev); } },
];
// ---------------- HUNTER BALL ----------------
// A ki blast that HUNTS one player at a time (Genji-ball style). It homes in on its target with a fixed turn rate - so the
// faster it gets, the wider it has to swing round:
//   - PERFECT BLOCK it (tap block just as it reaches you): it goes after the OTHER side, a bit faster - and the rally goes up 1
//   - DODGE it (a Z vanish, roll or spot dodge): it flies straight through you and has to turn all the way round - time!
//   - it hits ANYONE it touches, not just its target: lead it into your opponent
//   - HIT it (any attack): it flies OUT like a paddle ball on a string - a bit faster each time - then whips straight back at
//     you. Hit it again to chain it faster and faster, then PERFECT BLOCK it to full-send it at someone (the longer the chain,
//     the harder it goes) - or let it swing out into someone else on its way
//   - anything else - hit, a held (not perfect) block, a KO - and that's it
// SOLO: Hunter hovers off the stage knocking it back at you; your best rallies go on the TOP 20 board.
// VERSUS: two players head to head, no Hunter - the blast just appears in the middle and picks a random target. Getting hit
// loses the round; first to 3 rounds wins. The rally count is shared.
// PARTY: 2 to 8 players - anyone on a controller (or the keyboard) joins, and you can fill the rest with CPUs. Get caught and
// you're OUT for the round; perfect block it and it goes after someone else who's still in. Last one standing wins the round,
// first to 3 rounds wins.
// WATCH: the same, with nothing but CPUs - pick how many (2-8) and how good they are, and watch them go at it.
const HB = { speed0: 650, upMine: 1.05, upHis: 1.03, cap: 2600, parry: 0.12, r: 16, turn: 3.0, firstWait: 1.0, overT: 1.6,
             spotX: 140, spotY: 70, board: 20, key: 'db-hunterball-board', vsKey: 'db-hunterball-vsbest', grace: 0.3, toWin: 3,
             dodges: ['air', 'roll', 'spot'], outPin: 0.6,
             paddleUp: 1.08, stringOut: 0.3, stringPull: 7, sendPer: 0.05 };   // (THE PADDLE: hit it = out on its string, faster, then back at you)
const HB_LEVELS = ['AI EASY', 'AI NORMAL', 'AI HARD', 'AI MASTER', 'AI IMPOSSIBLE'];
const HB_MODES = ['solo', 'vs', 'party', 'watch'];
let hb = null;   // { phase: 'pick' | 'result' | 'vsResult', mode: 'solo' | 'vs', sel, dev, p2, active, score, ball, board, wins, ... }
// THE ONLINE TOP 20 (a Supabase table: hunterball_scores - name, score, char). Fill in url + key (the project's PUBLIC "anon"
// key) to switch it on; left empty, the board is just this computer's. If it can't be reached, it falls back to the local one.
const HB_ONLINE = { url: '', key: '', table: 'hunterball_scores' };
const hbOnline = { state: HB_ONLINE.url && HB_ONLINE.key ? 'loading' : 'off', list: [] };
const hbHeaders = () => ({ apikey: HB_ONLINE.key, Authorization: 'Bearer ' + HB_ONLINE.key, 'Content-Type': 'application/json' });
function hbFetchBoard() {
  if (!HB_ONLINE.url || !HB_ONLINE.key) { hbOnline.state = 'off'; return Promise.resolve(); }
  if (hbOnline.state !== 'ok') hbOnline.state = 'loading';
  return fetch(HB_ONLINE.url.replace(/\/$/, '') + '/rest/v1/' + HB_ONLINE.table + '?select=name,score,char,created_at&order=score.desc,created_at.asc&limit=' + HB.board, { headers: hbHeaders() })
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(rows => { hbOnline.list = (rows || []).map(e => ({ name: String(e.name || '?').slice(0, 12), score: e.score | 0, char: e.char, at: Date.parse(e.created_at) || 0 })); hbOnline.state = 'ok'; })
    .catch(() => { hbOnline.state = 'error'; });
}
function hbSubmit(entry) {
  if (!HB_ONLINE.url || !HB_ONLINE.key || !(entry.score > 0)) return Promise.resolve();
  return fetch(HB_ONLINE.url.replace(/\/$/, '') + '/rest/v1/' + HB_ONLINE.table, { method: 'POST', headers: { ...hbHeaders(), Prefer: 'return=minimal' },
    body: JSON.stringify({ name: entry.name, score: entry.score, char: entry.char || null }) })
    .then(() => hbFetchBoard()).catch(() => { hbOnline.state = 'error'; });
}
function hbLoadBoard() { try { const v = JSON.parse(localStorage.getItem(HB.key) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
function hbSaveBoard(b) { try { localStorage.setItem(HB.key, JSON.stringify(b)); } catch (e) {} }
const hbVsBest = () => { try { return +localStorage.getItem(HB.vsKey) || 0; } catch (e) { return 0; } };
const hbName = () => { try { return (localStorage.getItem('stickman-brawl-name') || 'PLAYER').slice(0, 12); } catch (e) { return 'PLAYER'; } };
function openHunterBall(dev) {
  const picks = arcadePicks();
  hb = { phase: 'pick', mode: hb ? hb.mode : 'solo', sel: hb ? hb.sel : Math.max(0, picks.indexOf('COLBY')), dev: dev || 'keyboard', p2: null, ready: false,
         active: false, score: 0, board: hbLoadBoard(), t: 0, wins: [0, 0],
         party: [], cpus: hb ? hb.cpus : 2, watchN: hb ? hb.watchN : 4, cpuLvl: hb ? hb.cpuLvl : 1 };   // (PARTY: who's joined + how many CPUs; WATCH: how many CPUs, how good)
  scene = 'hunterball';
  hbFetchBoard();                                                 // (the online top 20, if it's switched on)
}
const hbVs = () => !!(hb && hb.mode === 'vs');
const hbParty = () => !!(hb && (hb.mode === 'party' || hb.mode === 'watch'));   // (PARTY and WATCH: everyone for themselves, last one standing)
const hbWatch = () => !!(hb && hb.mode === 'watch');
// the players in it (SOLO: just you; VERSUS: both; PARTY / WATCH: everyone still IN this round)
const hbPlayers = () => hbParty() ? fighters.filter(f => !f.minion && !f.hbOut) : hbVs() ? [fighters[0], fighters[1]].filter(Boolean) : [fighters[0]].filter(Boolean);
function hbStart(fresh = true) {
  const A = hb, picks = arcadePicks();
  if (!A.saved) A.saved = { players: players.map(q => ({ off: q.off, cpu: q.cpu, char: q.char, level: q.level, dev: q.dev, team: q.team, name: q.name, profile: q.profile })),
                            stage: gameOptions.stage, stocks: gameOptions.stocks, teams: gameOptions.teams, watch: watchMode };
  if (hbParty()) { hbStartParty(fresh); return; }
  Object.assign(players[0], { off: false, cpu: false, dev: A.dev, char: picks[A.sel], team: 0, name: hbVs() ? 'P1' : 'YOU' });
  if (hbVs()) Object.assign(players[1], { off: false, cpu: false, dev: A.p2.dev, char: picks[A.p2.sel], team: 1, name: 'P2' });
  else Object.assign(players[1], { off: false, cpu: true, dev: null, char: 'HUNTER', level: 'STAND', team: 1, name: 'HUNTER' });
  for (let i = 2; i < players.length; i++) players[i].off = true;
  gameOptions.stage = 0; gameOptions.stocks = 1; gameOptions.teams = false; watchMode = false;
  if (fresh) A.wins = [0, 0];
  startMatch(); scene = 'fight';
  Object.assign(A, { active: true, score: 0, ball: null, wait: HB.firstWait, over: false, overT: 0, newBest: false, rank: -1, loser: -1 });
  if (!hbVs()) { hbPinHunter(); fighters[0].x = STAGE.x + STAGE.w * 0.4; }
}
function hbStartParty(fresh) {
  const A = hb, picks = arcadePicks();
  const humans = hbWatch() ? [] : [{ dev: A.dev, sel: A.sel }, ...A.party.map(q => ({ dev: q.dev, sel: q.sel }))];
  const nC = hbWatch() ? A.watchN : Math.min(MAX_PLAYERS - humans.length, A.cpus);
  if (fresh || !A.cpuChars || A.cpuChars.length !== nC) {         // (the CPUs: random fighters, kept for the whole match)
    const pool = picks.slice(); A.cpuChars = [];
    for (let k = 0; k < nC; k++) { if (!pool.length) pool.push(...picks); A.cpuChars.push(pool.splice(Math.floor(realRandom() * pool.length), 1)[0]); }
  }
  players.forEach(q => { q.off = true; });
  humans.forEach((h, i) => Object.assign(players[i], { off: false, cpu: false, dev: h.dev, char: picks[h.sel], team: i, name: 'P' + (i + 1) }));
  for (let k = 0; k < nC; k++) Object.assign(players[humans.length + k], { off: false, cpu: true, dev: null, char: A.cpuChars[k], level: HB_LEVELS[A.cpuLvl], team: humans.length + k, name: 'CPU ' + (k + 1) });
  gameOptions.stage = 0; gameOptions.stocks = 0; gameOptions.teams = false; watchMode = hbWatch();   // (no stocks to lose: being OUT is the ball's job)
  if (fresh) A.wins = new Array(humans.length + nC).fill(0);
  startMatch(); scene = 'fight';
  for (const f of fighters) { f.hbOut = false; f.hbOutT = 0; f.hbAi = null; }
  A.names = fighters.map(f => f.name); A.chars = fighters.map(f => f.char);   // (for the result screen - the player slots get put back first)
  Object.assign(A, { active: true, score: 0, ball: null, wait: HB.firstWait, over: false, overT: 0, newBest: false, rank: -1, loser: -1, winner: -1 });
}
// PARTY / WATCH: someone's OUT for the round. Last one standing wins it.
function hbEliminate(p, why) {
  if (!hb || !hb.active || hb.over || p.hbOut) return;
  p.hbOut = true; p.hbOutT = HB.outPin;
  hbPop();
  painTexts.push({ x: p.x, y: p.y - 170, t: 1.0, max: 1.0, text: (p.name || '') + ' IS OUT!', big: true });
  const alive = hbPlayers();
  if (alive.length <= 1) {
    const w = alive[0] || null;
    hb.over = true; hb.overT = 0; hb.why = why; hb.winner = w ? fighters.indexOf(w) : -1;
    if (w) hb.wins[hb.winner]++;
    hb.matchBest = Math.max(hb.matchBest || 0, hb.score);
    sfx.ko ? sfx.ko() : sfx.slam();
  } else { hb.wait = 0.9; sfx.slam(); }
}
const hbLabel = t => !t ? '' : hbParty() ? (t.name || '') : t === fighters[0] ? 'P1' : 'P2';
function hbRestore() {
  const S = hb && hb.saved; if (!S) return;
  S.players.forEach((q, i) => Object.assign(players[i], q));
  gameOptions.stage = S.stage; gameOptions.stocks = S.stocks; gameOptions.teams = S.teams; watchMode = S.watch;
  hb.saved = null;
}
const hbHunter = () => hbVs() || hbParty() ? null : fighters.find(f => f.char === 'HUNTER' && !f.minion && f.controller !== 'keyboard' && !f.controller.startsWith('pad'));
const hbHand = h => ({ x: h.x - 30, y: h.y - 62 });
function hbPinHunter() {                                          // he hovers there, untouchable, facing the stage
  const h = hbHunter(); if (!h) return;
  h.x = STAGE.x + STAGE.w + HB.spotX; h.y = STAGE.y - HB.spotY; h.vx = h.vy = 0; h.ground = true; h.onPlatform = null;
  h.face = -1; h.invuln = 9; h.damage = 0; h.shielding = false;
  if (h.action && h.action.type !== 'land') h.action = null;
}
const hbAim = t => t === 'hunter' ? (hbHunter() ? hbHand(hbHunter()) : null) : t ? { x: t.x, y: t.y - 45 } : null;
function hbFire(from, target, speed) {                            // the blast, from a point, after a target (a fighter / 'hunter')
  const to = hbAim(target) || { x: from.x - 400, y: from.y }, ang = Math.atan2(to.y - from.y, to.x - from.x);
  hb.ball = { x: from.x, y: from.y, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, speed, target, trail: [], grace: null, graceT: 0 };
}
function hbThrow() {                                              // SOLO: HUNTER fires it at you
  const h = hbHunter(), p = fighters[0]; if (!h || !p) return;
  const from = hbHand(h), sp = hb.ball ? Math.min(HB.cap, hb.ball.speed * HB.upHis) : HB.speed0;
  hbFire(from, p, sp);
  h.action = { type: 'land', t: 0, dur: 0.22 };
  burst(from.x, from.y, ['#86e63c', '#e6ff86', '#ffffff'], 16, Math.PI, 0.6, 500, { grav: 0 }); ring(from.x, from.y);
  sfx.blast ? sfx.blast() : sfx.whoosh(true);
}
function hbSpawnCenter() {                                        // VERSUS: it appears in the middle and picks someone
  const ps = hbPlayers(), t = ps[Math.floor(realRandom() * ps.length)], x = STAGE.x + STAGE.w / 2, y = STAGE.y - 250;
  hbFire({ x, y }, t, HB.speed0);
  burst(x, y, ['#86e63c', '#e6ff86', '#ffffff'], 40, 0, Math.PI, 600, { grav: 0 }); ring(x, y); ring(x, y - 20);
  painTexts.push({ x: t.x, y: t.y - 170, t: 0.9, max: 0.9, text: "IT'S AFTER " + hbLabel(t) + '!', big: true });
  sfx.blast ? sfx.blast() : sfx.whoosh(true);
}
function hbGameOver(why) {                                        // SOLO: the rally's over
  if (!hb || !hb.active || hb.over) return;
  hb.over = true; hb.overT = 0; hb.why = why;
  hbPop();
  const board = hbLoadBoard(), prevBest = board.length ? board[0].score : 0, entry = { name: hbName(), score: hb.score, char: arcadePicks()[hb.sel], at: Date.now() };
  if (hb.score > 0) { board.push(entry); board.sort((a, b) => b.score - a.score || a.at - b.at); board.length = Math.min(board.length, HB.board); hbSaveBoard(board); }
  hb.board = board; hb.rank = board.indexOf(entry); hb.newBest = hb.score > 0 && hb.score > prevBest;
  hb.entry = entry; hbSubmit(entry);                              // (and onto the ONLINE board, if it's on)
  sfx.ko ? sfx.ko() : sfx.slam();
}
function hbRoundOver(loser, why) {                                // VERSUS: someone's been caught
  if (!hb || !hb.active || hb.over) return;
  const li = fighters.indexOf(loser), wi = li === 0 ? 1 : 0;
  hb.over = true; hb.overT = 0; hb.why = why; hb.loser = li; hb.wins[wi]++;
  hb.matchBest = Math.max(hb.matchBest || 0, hb.score);
  if (hb.score > hbVsBest()) { try { localStorage.setItem(HB.vsKey, String(hb.score)); } catch (e) {} }
  hbPop();
  sfx.ko ? sfx.ko() : sfx.slam();
}
function hbPaddle(p) {                                            // whack: out it goes on its string (faster), and back it comes
  const B = hb.ball, sp = Math.min(HB.cap, B.speed * HB.paddleUp);
  let ang = Math.atan2(B.y - (p.y - 45), B.x - p.x);
  if (Math.cos(ang) * p.face < 0.3) ang = Math.atan2(Math.sin(ang) * 0.6 - 0.25, p.face);   // (mostly the way they swung)
  const chain = (B.string && B.string.by === p ? (B.chain || 0) : 0) + 1;
  hb.ball = { x: B.x, y: B.y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, speed: sp, target: p, trail: B.trail, grace: p, graceT: 0.22, string: { by: p, t: 0 }, chain };
  burst(B.x, B.y, ['#86e63c', '#ffffff', '#e6ff86'], 14, ang, 0.7, 520, { grav: 0 }); ring(B.x, B.y);
  painTexts.push({ x: B.x, y: B.y - 40, t: 0.5, max: 0.5, text: 'x' + chain, big: chain >= 3 });
  sfx.hit(0.5); shake = Math.max(shake, 4 + chain);
}
function hbPop() { if (hb.ball) { burst(hb.ball.x, hb.ball.y, ['#86e63c', '#e6ff86', '#ffffff'], 30, 0, Math.PI, 700, { grav: 0 }); ring(hb.ball.x, hb.ball.y); hb.ball = null; } }
function hbLeaveFight(phase = 'result') {                         // back out of the fight to the Hunter Ball screen
  hbRestore(); removeAllMinions(); paused = false; matchOver = null;
  for (const f of fighters) { stopKameCharge(f); stopShotCharge(f); }
  for (const f of fighters) { f.hbOut = false; f.hbPinned = false; }
  hb.active = false; hb.phase = phase; hb.t = 0; scene = 'hunterball';
}
function hbQuit() {                                               // (the pause menu: leave it altogether)
  if (hb && hb.active) { hbRestore(); hb.active = false; }
  removeAllMinions(); paused = false; matchOver = null; hb = null;
  openMinigames(); menuSfx('back');
}
const hbDodging = f => isIntangible(f) || !!(f.action && HB.dodges.includes(f.action.type));
// every step of the fight while it's on
function updateHunterBall(dt) {
  if (!hb || !hb.active) return;
  hbPinHunter();
  const ps = hbPlayers();
  for (const p of fighters) { p.ult = 0; p.rage = 0; p.l2Pending = false; }   // (no ULT METER or Hunter's RAGE in here - nobody powers up or transforms)
  if (hbParty()) for (const f of fighters) {                      // PARTY: the ones who are OUT sit the round out (off up above, unseen)
    if (!f.hbOut) continue;
    if (f.hbOutT > 0) { f.hbOutT -= dt; continue; }               // (a moment to see them get hit first)
    f.hbPinned = true; f.x = STAGE.x + STAGE.w / 2; f.y = BLAST.top + 240; f.vx = f.vy = 0; f.action = null; f.invuln = 9; f.ground = false; f.onPlatform = null; f.shielding = false;
  }
  if (hb.over) {
    if ((hb.overT += dt) < HB.overT) return;
    if (hbParty()) {
      if (Math.max(...hb.wins) >= HB.toWin) { hbLeaveFight('partyResult'); return; }
      const mb = hb.matchBest; hbStart(false); hb.matchBest = mb; return;   // (the next round)
    }
    if (!hbVs()) { hbLeaveFight('result'); return; }
    if (Math.max(...hb.wins) >= HB.toWin) { hbLeaveFight('vsResult'); return; }
    const matchBest = hb.matchBest; hbStart(false); hb.matchBest = matchBest; return;   // (the next round)
  }
  for (const p of ps) if (p.respawnTimer > 0 || p.out) { if (hbParty()) hbEliminate(p, 'ko'); else if (hbVs()) hbRoundOver(p, 'ko'); else hbGameOver('ko'); return; }
  if (readyT > 0) return;
  if (!hb.ball) { if ((hb.wait -= dt) <= 0) { if (hbVs() || hbParty()) hbSpawnCenter(); else hbThrow(); } return; }
  const B = hb.ball;
  if (B.target !== 'hunter' && (!B.target || !fighters.includes(B.target) || B.target.hbOut)) B.target = ps[0];
  // HUNTING: it turns toward its target - at a fixed rate, so at speed it swings wide
  const aim = hbAim(B.target);
  if (B.string) {                                                   // ON ITS STRING: straight out... then yanked back to whoever hit it
    B.string.t += dt; const o = B.string.by;
    if (B.string.t >= HB.stringOut && o && fighters.includes(o) && !o.hbOut) {
      const ax = o.x - B.x, ay = (o.y - 45) - B.y, d = Math.hypot(ax, ay) || 1, k = 1 - Math.exp(-HB.stringPull * dt);
      B.vx += (ax / d * B.speed - B.vx) * k; B.vy += (ay / d * B.speed - B.vy) * k;
      const m = Math.hypot(B.vx, B.vy) || 1; B.vx = B.vx / m * B.speed; B.vy = B.vy / m * B.speed;
    }
  } else if (aim) {
    const want = Math.atan2(aim.y - B.y, aim.x - B.x), cur = Math.atan2(B.vy, B.vx);
    let d = want - cur; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
    const na = cur + clamp(d, -HB.turn * dt, HB.turn * dt); B.vx = Math.cos(na) * B.speed; B.vy = Math.sin(na) * B.speed;
  }
  B.x += B.vx * dt; B.y += B.vy * dt;
  B.x = clamp(B.x, BLAST.left + 30, BLAST.right - 30); B.y = clamp(B.y, BLAST.top + 30, BLAST.bottom - 30);   // (never lost off the edge - it just turns back)
  B.trail.push({ x: B.x, y: B.y }); if (B.trail.length > 10) B.trail.shift();
  if (Math.random() < dt * 40) burst(B.x, B.y, ['#86e63c', '#e6ff86'], 1, Math.atan2(-B.vy, -B.vx), 0.5, 120, { grav: 0 });
  if (B.graceT > 0) B.graceT -= dt;
  // SOLO: going back at Hunter - he knocks it right back
  if (B.target === 'hunter') {
    const h = hbHunter(), hand = h ? hbHand(h) : null;
    if (!hand || Math.hypot(B.x - hand.x, B.y - hand.y) < HB.r + 30) {
      if (hand) { burst(hand.x, hand.y, ['#86e63c', '#ffffff'], 20, Math.PI, 0.8, 600, { grav: 0 }); ring(hand.x, hand.y); }
      sfx.parry(); shake = Math.max(shake, 5);
      hbThrow();
      return;
    }
  }
  // THE PADDLE: an attack that touches the ball sends it OUT on its string
  for (const p of ps) {
    const a = p.action;
    if (!a || a.type !== 'attack' || a.phase !== 'active' || a.hbPaddled || !a.move.hitboxes || !a.move.hitboxes.length) continue;
    const SM = p.sizeMul || 1;
    for (const h of a.move.hitboxes) {
      if (h.from !== undefined && (a.t < h.from || a.t > h.to)) continue;
      const hx = p.x + h.x * p.face * SM, hy = p.y + h.y * SM;
      if (Math.hypot(B.x - hx, B.y - hy) > h.r * SM + HB.r + 6) continue;
      a.hbPaddled = true; hbPaddle(p); return;
    }
  }
  // IT HITS WHOEVER IT TOUCHES
  for (const p of ps) {
    if (B.graceT > 0 && B.grace === p) continue;                  // (not the one who just sent it off)
    if (Math.hypot(B.x - p.x, B.y - (p.y - 45)) >= HB.r + 26) continue;
    if (hbDodging(p)) {                                           // DODGED: straight through them - it has to come round again
      if (!B.dodged || B.dodged !== p) { B.dodged = p; painTexts.push({ x: p.x, y: p.y - 150, t: 0.5, max: 0.5, text: 'DODGED!', big: false }); }
      continue;
    }
    if (p.shielding && p.shieldAge <= HB.parry) {                 // PERFECT BLOCK: it goes after the other side - a point
      hb.score++;
      perfectBlockFx(p, B.x, B.y);
      const others = ps.filter(q => q !== p);
      const next = hbParty() ? others[Math.floor(realRandom() * others.length)] || p : hbVs() ? ps.find(q => q !== p) || p : 'hunter';
      const send = 1 + HB.sendPer * (B.chain || 0);                // (a FULL SEND off a paddle chain goes harder)
      hbFire({ x: B.x, y: B.y }, next, Math.min(HB.cap, B.speed * HB.upMine * send));
      if (B.chain >= 2) painTexts.push({ x: p.x, y: p.y - 210, t: 0.7, max: 0.7, text: 'FULL SEND!', big: true });
      hb.ball.grace = p; hb.ball.graceT = HB.grace;
      painTexts.push({ x: p.x, y: p.y - 180, t: 0.6, max: 0.6, text: String(hb.score), big: true });
      return;
    }
    // CAUGHT
    applyHit(p, { dmg: 6, base: 420, growth: 0, angle: 80 }, Math.sign(B.vx) || 1, 1, B.x, B.y, { fighter: hbHunter() || ps.find(q => q !== p) });
    for (const q of fighters) { q.ult = 0; q.rage = 0; }          // (no meter from it)
    const why = p.shielding ? 'held' : B.target === p ? 'hit' : 'led';
    if (hbParty()) hbEliminate(p, why); else if (hbVs()) hbRoundOver(p, why); else hbGameOver(why);
    return;
  }
  if (B.dodged && Math.hypot(B.x - B.dodged.x, B.y - (B.dodged.y - 45)) > 140) B.dodged = null;
}
// (drawing, in the world) the ki blast - and who it's after
function drawHunterBall() {
  if (!hb || !hb.active || !hb.ball) return;
  const B = hb.ball, pulse = 1 + 0.12 * Math.sin(time * 30);
  ctx.save();
  if (B.target && B.target !== 'hunter') {                        // THE TARGET: a green ring at their feet + a marker over them
    const t = B.target, k = 0.6 + 0.4 * Math.sin(time * 10);
    ctx.strokeStyle = sketch ? '#333333' : `rgba(134,230,60,${0.5 + 0.5 * k})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(t.x, t.y, 30 + 6 * k, 9, 0, 0, Math.PI * 2); ctx.stroke();
    const my = t.y - (t.h || 90) - 34 - 4 * k;
    ctx.fillStyle = sketch ? '#333333' : '#86e63c';
    ctx.beginPath(); ctx.moveTo(t.x - 9, my - 12); ctx.lineTo(t.x + 9, my - 12); ctx.lineTo(t.x, my); ctx.closePath(); ctx.fill();
  }
  if (B.string && B.string.by && fighters.includes(B.string.by)) {   // THE STRING back to whoever's paddling it
    const o = B.string.by;
    ctx.strokeStyle = sketch ? '#555555' : 'rgba(200,255,140,0.55)'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.moveTo(o.x + o.face * 16, o.y - 55); ctx.lineTo(B.x, B.y); ctx.stroke(); ctx.setLineDash([]);
  }
  if (!sketch) {
    ctx.globalCompositeOperation = 'lighter';
    B.trail.forEach((q, i) => { ctx.globalAlpha = (i + 1) / B.trail.length * 0.35; ctx.fillStyle = '#86e63c'; ctx.beginPath(); ctx.arc(q.x, q.y, HB.r * (i + 1) / B.trail.length, 0, Math.PI * 2); ctx.fill(); });
    ctx.globalAlpha = 1;
    const g = ctx.createRadialGradient(B.x, B.y, 2, B.x, B.y, HB.r * 2.2 * pulse); g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.35, 'rgba(200,255,120,0.8)'); g.addColorStop(1, 'rgba(60,200,40,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(B.x, B.y, HB.r * 2.2 * pulse, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  ctx.fillStyle = sketch ? '#ffffff' : '#f4ffd8'; ctx.strokeStyle = sketch ? '#333333' : '#3fae2a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(B.x, B.y, HB.r * pulse, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
}
// (the HUD) the rally count - and in VERSUS the round score
function drawHunterBallHUD() {
  if (!hb || !hb.active) return;
  text('RALLY ' + hb.score, W / 2, 70, 26, '#e6ff86', 'center');
  if (hbParty()) {                                                 // PARTY / WATCH: everyone's round wins, and who's out
    const n = hb.wins.length, w = Math.min(150, (W - 80) / n);
    fighters.slice(0, n).forEach((f, i) => {
      const x = W / 2 + (i - (n - 1) / 2) * w, out = f.hbOut;
      text((f.name || '') + ' ' + '*'.repeat(hb.wins[i] || 0), x, 96, 9, out ? '#6a6a72' : i === hb.winner && hb.over ? '#ffd23f' : '#ffffff', 'center');
      if (out) text('OUT', x, 110, 8, '#ff6a6a', 'center');
    });
    text('LAST ONE STANDING  -  FIRST TO ' + HB.toWin, W / 2, 128, 8, '#b4b4bb', 'center');
    if (hb.over) { const wf = fighters[hb.winner]; text(wf ? wf.name + (hb.wins[hb.winner] >= HB.toWin ? ' WINS THE MATCH!' : ' WINS THE ROUND!') : 'NOBODY LEFT!', W / 2, 160, 16, '#ffd23f', 'center'); }
    return;
  }
  if (hbVs()) {
    const [a, b] = [fighters[0], fighters[1]];
    text('P1 ' + charName(a ? a.char : '') + '  ' + hb.wins[0] + ' - ' + hb.wins[1] + '  ' + charName(b ? b.char : '') + ' P2', W / 2, 96, 11, '#ffffff', 'center');
    text('FIRST TO ' + HB.toWin, W / 2, 114, 8, '#b4b4bb', 'center');
    if (hb.over) {
      const w = hb.loser === 0 ? 1 : 0, done = hb.wins[w] >= HB.toWin;
      text((hb.why === 'led' ? 'LED INTO IT! ' : hb.why === 'held' ? 'NOT A PERFECT BLOCK! ' : '') + 'P' + (w + 1) + (done ? ' WINS THE MATCH!' : ' WINS THE ROUND!'), W / 2, 160, 16, '#ffd23f', 'center');
    }
    return;
  }
  const best = hb.board && hb.board.length ? hb.board[0].score : 0;
  text('BEST ' + Math.max(best, hb.score), W / 2, 96, 11, '#ffffff', 'center');
  if (readyT <= 0 && !hb.ball && !hb.over && hb.score === 0) text('PERFECT BLOCK IT BACK - DODGE IT - OR HIT IT OUT ON ITS STRING AND CHAIN IT FASTER', W / 2, 130, 10, '#ffffff', 'center');
  if (hb.over) text(hb.why === 'held' ? 'HELD BLOCK - IT HAS TO BE A PERFECT BLOCK!' : 'RALLY OVER!', W / 2, 160, 16, '#ff6a6a', 'center');
}
// the Hunter Ball screen: pick SOLO / VERSUS + fighters (and see the board), or the result
function hunterBallUpdate(dt) {
  if (!hb) { openMinigames(); return; }
  hb.t += dt;
  const devs = menuDevices(dt), picks = arcadePicks(), n = picks.length;
  for (const d of devs) {
    if (hb.phase === 'pick') {
      const isP1 = d.dev === hb.dev || (d.dev === 'keyboard' && !hb.p2), isP2 = hb.p2 && d.dev === hb.p2.dev;
      if (isP1 && !isP2) {
        if ((d.tap.up || d.tap.down || (d.tap.alt && !hbParty())) && !hb.ready) {
          const k = HB_MODES.indexOf(hb.mode); hb.mode = HB_MODES[(k + (d.tap.up ? HB_MODES.length - 1 : 1)) % HB_MODES.length];
          hb.p2 = null; hb.party = []; menuSfx('move');
        }
        if (hbWatch()) {                                           // WATCH: how many CPUs (left / right), how good (Tab / Y)
          if (d.tap.left) { hb.watchN = Math.max(2, hb.watchN - 1); menuSfx('move'); }
          if (d.tap.right) { hb.watchN = Math.min(MAX_PLAYERS, hb.watchN + 1); menuSfx('move'); }
          if (d.tap.alt) { hb.cpuLvl = (hb.cpuLvl + 1) % HB_LEVELS.length; menuSfx('move'); }
          if (d.tap.ok || d.tap.start) { hb.dev = d.dev; menuSfx('go'); hbStart(); return; }
          if (d.tap.back || d.tap.esc) { hb = null; openMinigames(); menuSfx('back'); return; }
          continue;
        }
        if (hb.mode === 'party' && d.tap.alt && !hb.ready) { hb.cpus = (hb.cpus + 1) % (MAX_PLAYERS - hb.party.length); menuSfx('move'); }   // (PARTY: Tab / Y = how many CPUs)
        if (!hb.ready && d.tap.left) { hb.sel = (hb.sel + n - 1) % n; menuSfx('move'); }
        if (!hb.ready && d.tap.right) { hb.sel = (hb.sel + 1) % n; menuSfx('move'); }
        if (d.tap.ok || d.tap.start) {
          hb.dev = d.dev;
          if (!hbVs() && !hbParty()) { menuSfx('go'); hbStart(); return; }
          hb.ready = true; menuSfx('pick');
        }
        if (d.tap.back || d.tap.esc) { if (hb.ready) { hb.ready = false; menuSfx('back'); } else { hb = null; openMinigames(); menuSfx('back'); return; } }
      } else if (hb.mode === 'party') {                            // PARTY: anyone else joins (up to 8 with the CPUs)
        let q = hb.party.find(e => e.dev === d.dev);
        if (!q) { if ((d.tap.ok || d.tap.start) && 1 + hb.party.length < MAX_PLAYERS) { hb.party.push({ dev: d.dev, sel: (hb.sel + 1 + hb.party.length) % n, ready: false }); hb.cpus = Math.min(hb.cpus, MAX_PLAYERS - 1 - hb.party.length); menuSfx('pick'); } continue; }
        if (!q.ready && d.tap.left) { q.sel = (q.sel + n - 1) % n; menuSfx('move'); }
        if (!q.ready && d.tap.right) { q.sel = (q.sel + 1) % n; menuSfx('move'); }
        if (d.tap.ok || d.tap.start) { q.ready = true; menuSfx('pick'); }
        if (d.tap.back || d.tap.esc) { if (q.ready) q.ready = false; else hb.party.splice(hb.party.indexOf(q), 1); menuSfx('back'); }
      } else if (hbVs()) {                                         // VERSUS: anyone else is P2
        if (!hb.p2) { if (d.tap.ok || d.tap.start) { hb.p2 = { dev: d.dev, sel: (hb.sel + 1) % n, ready: false }; menuSfx('pick'); } continue; }
        if (!isP2) continue;
        if (!hb.p2.ready && d.tap.left) { hb.p2.sel = (hb.p2.sel + n - 1) % n; menuSfx('move'); }
        if (!hb.p2.ready && d.tap.right) { hb.p2.sel = (hb.p2.sel + 1) % n; menuSfx('move'); }
        if (d.tap.ok || d.tap.start) { hb.p2.ready = true; menuSfx('pick'); }
        if (d.tap.back || d.tap.esc) { if (hb.p2.ready) hb.p2.ready = false; else hb.p2 = null; menuSfx('back'); }
      }
      if (hbVs() && hb.ready && hb.p2 && hb.p2.ready) { hb.ready = false; hb.p2.ready = false; menuSfx('go'); hbStart(); return; }
      if (hb.mode === 'party' && hb.ready && hb.party.every(q => q.ready) && 1 + hb.party.length + hb.cpus >= 2) { hb.ready = false; hb.party.forEach(q => { q.ready = false; }); menuSfx('go'); hbStart(); return; }
    } else if (hb.phase === 'result' || hb.phase === 'vsResult' || hb.phase === 'partyResult') {
      if ((d.tap.ok || d.tap.start) && hb.t > 0.5) { menuSfx('go'); hbStart(); return; }
      if ((d.tap.back || d.tap.esc) && hb.t > 0.3) { hb.phase = 'pick'; hb.t = 0; hb.ready = false; if (hb.p2) hb.p2.ready = false; menuSfx('back'); }
    }
  }
  if (mouse.click && hb.phase === 'pick' && !hb.ready && !hbWatch()) picks.forEach((c, k) => { if (inRect(mouse, arcadeTileRect(k))) { if (hb.sel === k && !hbVs() && !hbParty()) { hb.dev = 'keyboard'; hbStart(); } else { hb.sel = k; menuSfx('move'); } } });
  if (mouse.right) { if (hb.phase !== 'pick') hb.phase = 'pick'; else { hb = null; openMinigames(); } }
  mouse.click = mouse.right = mouse.moved = false;
}
function drawHunterBallMenu() {
  if (!hb) return;
  const th = menuTheme(), px = th === 'pixel', sk = th === 'sketch';
  const F = (sz, bold) => px ? `${Math.max(8, Math.round(sz * 0.5))}px ${PX_FONT}` : sk ? `${sz}px ${DOODLE_FONT}` : `${bold ? 'italic ' : ''}${sz}px ${CG_FONT}`;
  const ink = sk ? INK : '#ffffff', dim = sk ? '#5a5470' : '#c9bfc4', green = sk ? '#2f8a3a' : '#86e63c', blue = sk ? '#2a5fb0' : '#5aa8ff', picks = arcadePicks();
  const online = hbOnline.state === 'ok', board = online ? hbOnline.list : (hb.board || []);
  const boardTitle = online ? 'TOP ' + HB.board + ' - ONLINE' : 'TOP ' + HB.board + ' - THIS COMPUTER' + (hbOnline.state === 'loading' ? '  (loading online...)' : hbOnline.state === 'error' ? '  (online board unreachable)' : '');
  const isMine = (e, i) => hb.phase === 'result' && (online ? !!hb.entry && e && e.name === hb.entry.name && e.score === hb.entry.score && board.findIndex(q => q.name === hb.entry.name && q.score === hb.entry.score) === i : i === hb.rank);
  withMenuDrawing(() => {
    if (sk) drawNotebook(); else if (px) { drawPXBackground(); blitPX(); } else drawCGBackground();
    const title = (str, y, size, col) => { sctx.textAlign = 'center'; sctx.font = F(size, true); sctx.fillStyle = sk ? 'rgba(29,27,42,0.9)' : '#000'; sctx.fillText(str, W / 2 + 4, y + 4); sctx.fillStyle = col; sctx.fillText(str, W / 2, y); };
    const drawBoard = (x, y) => {                                 // THE BOARD (solo rallies)
      sctx.textAlign = 'center'; sctx.font = F(18, true); sctx.fillStyle = green; sctx.fillText(boardTitle, x, y);
      for (let i = 0; i < HB.board; i++) {
        const e = board[i], col = i < 10 ? 0 : 1, row = i % 10, ex = x - 290 + col * 330, ey = y + 26 + row * 21, mine = isMine(e, i);
        sctx.textAlign = 'left'; sctx.font = F(14, mine); sctx.fillStyle = mine ? '#ffd23f' : e ? ink : (sk ? 'rgba(29,27,42,0.3)' : 'rgba(255,255,255,0.22)');
        sctx.fillText((i + 1) + '.', ex, ey);
        sctx.fillText(e ? e.name + '  (' + charName(e.char) + ')' : '---', ex + 30, ey);
        sctx.textAlign = 'right'; sctx.fillText(e ? String(e.score) : '', ex + 220, ey);
      }
    };
    const portrait = (ch, x, y, k, dir = 1) => { const keep = sketch; if (sk) sketch = true; drawPortrait(ch, x, y, k, sk ? INK : (CHARACTERS[ch].look.body || '#fff'), menuTime, dir); sketch = keep; };
    if (hb.phase === 'pick') {
      title('HUNTER BALL', 62, 52, green);
      // the mode tabs
      [['solo', 'SOLO vs HUNTER'], ['vs', 'VERSUS (2)'], ['party', 'PARTY (2-8)'], ['watch', 'WATCH CPUs']].forEach(([m, label], k) => {
        const r = { x: W / 2 - 500 + k * 250, y: 82, w: 236, h: 34 }, on = hb.mode === m;
        if (sk) { if (on) { sctx.fillStyle = 'rgba(160,230,120,0.7)'; sctx.fillRect(r.x, r.y, r.w, r.h); } doodleRect(r.x, r.y, r.w, r.h, k + 90, INK, on ? 3 : 1.5); }
        else slantRect(r.x, r.y, r.w, r.h, 8, on ? '#3fae2a' : 'rgba(20,16,18,0.85)');
        sctx.textAlign = 'center'; sctx.font = F(16, true); sctx.fillStyle = on ? (sk ? INK : '#ffffff') : dim; sctx.fillText(label, r.x + r.w / 2, r.y + 23);
      });
      sctx.textAlign = 'center'; sctx.font = F(14); sctx.fillStyle = dim;
      sctx.fillText('It HUNTS its target. PERFECT BLOCK it to send it at the other side (+1 rally) - DODGE it to make it turn round - lead it into your opponent!', W / 2, 140);
      if (hbParty()) {                                             // PARTY / WATCH: the line-up
        const humans = hbWatch() ? [] : [{ sel: hb.sel, ready: hb.ready, label: 'P1' }, ...hb.party.map((q, i) => ({ sel: q.sel, ready: q.ready, label: 'P' + (i + 2) }))];
        const nC = hbWatch() ? hb.watchN : Math.min(MAX_PLAYERS - humans.length, hb.cpus), tot = humans.length + nC, sw = Math.min(150, (W - 80) / Math.max(1, tot));
        sctx.textAlign = 'center'; sctx.font = F(18, true); sctx.fillStyle = green;
        sctx.fillText(hbWatch() ? 'CPUs: ' + hb.watchN + '   -   LEVEL: ' + HB_LEVELS[hb.cpuLvl].slice(3) + '   -   FIRST TO ' + HB.toWin + ' ROUNDS'
                                : tot + ' PLAYERS (' + humans.length + ' + ' + nC + ' CPU)   -   CPU LEVEL: ' + HB_LEVELS[hb.cpuLvl].slice(3) + '   -   FIRST TO ' + HB.toWin, W / 2, 178);
        for (let i = 0; i < tot; i++) {
          const x = W / 2 + (i - (tot - 1) / 2) * sw, h = humans[i];
          sctx.font = F(18, true); sctx.fillStyle = h ? SEL_COLORS[i].main : dim; sctx.fillText(h ? h.label : 'CPU', x, 222);
          if (h) { portrait(picks[h.sel], x, 400, 0.8); sctx.font = F(13, true); sctx.fillStyle = ink; sctx.fillText(charName(picks[h.sel]), x, 420); sctx.font = F(14, true); sctx.fillStyle = h.ready ? '#ffd23f' : dim; sctx.fillText(h.ready ? 'READY!' : 'J / A', x, 244); }
          else { sctx.font = F(40, true); sctx.fillStyle = dim; sctx.fillText('?', x, 360); sctx.font = F(12); sctx.fillText('RANDOM', x, 420); }
        }
        if (hb.mode === 'party' && 1 + hb.party.length < MAX_PLAYERS) { sctx.font = F(15); sctx.fillStyle = dim; sctx.fillText('MORE PLAYERS: press J / A on another controller (or the keyboard) to join', W / 2, 455); }
      } else if (!hbVs()) {
        drawBoard(W / 2, 172);
        portrait(picks[hb.sel], W / 2, 440, 1.25);
      } else {                                                     // VERSUS: P1 and P2, side by side
        sctx.font = F(16, true); sctx.fillStyle = green; sctx.fillText('BEST VERSUS RALLY: ' + hbVsBest() + '     -     FIRST TO ' + HB.toWin + ' ROUNDS', W / 2, 178);
        const slot = (x, label, col, sel, joined, ready) => {
          sctx.textAlign = 'center'; sctx.font = F(26, true); sctx.fillStyle = col; sctx.fillText(label, x, 222);
          if (!joined) { sctx.font = F(16); sctx.fillStyle = dim; sctx.fillText('PRESS J / A ON ANOTHER', x, 330); sctx.fillText('CONTROLLER (OR KEYBOARD) TO JOIN', x, 352); return; }
          portrait(picks[sel], x, 430, 1.15);
          sctx.font = F(22, true); sctx.fillStyle = ink; sctx.fillText(charName(picks[sel]), x, 452);
          sctx.font = F(18, true); sctx.fillStyle = ready ? '#ffd23f' : dim; sctx.fillText(ready ? 'READY!' : 'J / A = READY', x, 248);
        };
        slot(W / 2 - 260, 'P1', green, hb.sel, true, hb.ready);
        slot(W / 2 + 260, 'P2', blue, hb.p2 ? hb.p2.sel : 0, !!hb.p2, hb.p2 && hb.p2.ready);
        sctx.font = F(60, true); sctx.fillStyle = '#ff6a6a'; sctx.textAlign = 'center'; sctx.fillText('VS', W / 2, 360);
      }
      if (!hbWatch()) picks.forEach((c, k) => {
        const r = arcadeTileRect(k), on = k === hb.sel, on2 = hbVs() && hb.p2 && k === hb.p2.sel;
        if (sk) { if (on || on2) { sctx.fillStyle = on ? 'rgba(160,230,120,0.7)' : 'rgba(120,170,255,0.6)'; sctx.fillRect(r.x, r.y, r.w, r.h); } doodleRect(r.x, r.y, r.w, r.h, k + 20, INK, on || on2 ? 3 : 1.5); }
        else { slantRect(r.x, r.y, r.w, r.h, 10, on ? '#3fae2a' : on2 ? '#1f6fd6' : 'rgba(20,16,18,0.85)'); if (on && on2) { sctx.fillStyle = '#1f6fd6'; sctx.fillRect(r.x + r.w / 2, r.y + r.h - 8, r.w / 2 - 6, 6); } }
        sctx.textAlign = 'center'; fitFont(sctx, charName(c), r.w - 16, 16, s => F(s, true)); sctx.fillStyle = on || on2 ? (sk ? INK : '#ffffff') : dim; sctx.fillText(charName(c), r.x + r.w / 2, r.y + 38);
      });
      sctx.textAlign = 'center'; sctx.font = F(15); sctx.fillStyle = dim;
      sctx.fillText(hbWatch() ? 'UP / DOWN = MODE   -   LEFT / RIGHT = HOW MANY CPUs   -   TAB / Y = CPU LEVEL   -   J / ENTER = WATCH   -   K / ESC = BACK'
                    : hb.mode === 'party' ? 'UP / DOWN = MODE   -   LEFT / RIGHT = FIGHTER   -   TAB / Y = ADD CPUs   -   J / ENTER = READY   -   K / ESC = BACK'
                    : 'UP / DOWN = MODE   -   LEFT / RIGHT = FIGHTER   -   J / ENTER = ' + (hbVs() ? 'READY' : 'PLAY') + '   -   K / ESC = BACK', W / 2, H - 16);
    } else if (hb.phase === 'partyResult') {                       // PARTY / WATCH: who won it all
      const w = hb.wins.indexOf(Math.max(...hb.wins)), nm = hb.names || [], wc = (hb.chars || [])[w] || picks[0];
      title((nm[w] || '?') + ' WINS!', 90, 60, green);
      sctx.textAlign = 'center'; sctx.font = F(20, true); sctx.fillStyle = ink;
      sctx.fillText(hb.wins.map((n, i) => (nm[i] || '?') + ' ' + n).join('    '), W / 2, 146);
      sctx.font = F(18); sctx.fillStyle = dim; sctx.fillText('Longest rally this match: ' + (hb.matchBest || 0), W / 2, 180);
      portrait(wc, W / 2, 520, 1.8);
      sctx.font = F(26, true); sctx.fillStyle = ink; sctx.fillText(charName(wc), W / 2, 548);
      sctx.font = F(18); sctx.fillStyle = dim;
      if (hb.t > 0.5) sctx.fillText('J / ENTER = ' + (hbWatch() ? 'WATCH AGAIN' : 'REMATCH') + '   -   K / ESC = BACK', W / 2, H - 24);
    } else if (hb.phase === 'vsResult') {
      const w = hb.wins[0] >= HB.toWin ? 0 : 1, wc = w === 0 ? picks[hb.sel] : picks[hb.p2 ? hb.p2.sel : 0];
      title('P' + (w + 1) + ' WINS!', 90, 66, w === 0 ? green : blue);
      sctx.textAlign = 'center'; sctx.font = F(40, true); sctx.fillStyle = ink; sctx.fillText(hb.wins[0] + ' - ' + hb.wins[1], W / 2, 150);
      sctx.font = F(18); sctx.fillStyle = dim;
      sctx.fillText('Longest rally this match: ' + (hb.matchBest || 0) + '     -     Best ever versus rally: ' + hbVsBest(), W / 2, 186);
      portrait(wc, W / 2, 520, 1.8);
      sctx.font = F(26, true); sctx.fillStyle = ink; sctx.fillText(charName(wc), W / 2, 548);
      sctx.font = F(18); sctx.fillStyle = dim;
      if (hb.t > 0.5) sctx.fillText('J / ENTER = REMATCH   -   K / ESC = PICK FIGHTERS', W / 2, H - 24);
    } else {
      title(hb.newBest ? 'NEW BEST!' : 'RALLY OVER', 80, 60, hb.newBest ? '#ffd23f' : green);
      sctx.textAlign = 'center'; sctx.font = F(40, true); sctx.fillStyle = ink; sctx.fillText(hb.score + (hb.score === 1 ? ' POINT' : ' POINTS'), W / 2, 136);
      sctx.font = F(16); sctx.fillStyle = dim;
      const oRank = online && hb.entry ? board.findIndex(q => q.name === hb.entry.name && q.score === hb.entry.score) : -1;
      sctx.fillText(online && hb.score > 0 ? (oRank >= 0 ? 'That is #' + (oRank + 1) + ' in the WORLD!' : 'Not quite enough for the online top ' + HB.board + '.')
                  : hb.rank >= 0 ? 'That is #' + (hb.rank + 1) + ' on the board.' : hb.score > 0 ? 'Not quite enough for the top ' + HB.board + '.' : 'Tap block right as the ki blast reaches you!', W / 2, 166);
      drawBoard(W / 2, 210);
      sctx.font = F(18); sctx.fillStyle = dim;
      if (hb.t > 0.5) sctx.fillText('J / ENTER = GO AGAIN   -   K / ESC = PICK A FIGHTER', W / 2, H - 24);
    }
  });
}
const MG_GRID = { cols: 3, rows: 3, w: 360, h: 118, gap: 24, top: 168 };
let mini = null;   // { sel, scroll }
function openMinigames(dev) { mini = { sel: mini ? mini.sel : 0, scroll: 0 }; scene = 'minigames'; }
const mgSlots = () => Math.max(MG_GRID.cols * MG_GRID.rows, Math.ceil((MINIGAMES.length + 1) / MG_GRID.cols) * MG_GRID.cols);   // (always at least one empty slot showing)
function mgRect(k) {
  const G = MG_GRID, col = k % G.cols, row = Math.floor(k / G.cols) - (mini ? mini.scroll : 0);
  const x0 = W / 2 - (G.cols * G.w + (G.cols - 1) * G.gap) / 2;
  return { x: x0 + col * (G.w + G.gap), y: G.top + row * (G.h + G.gap), w: G.w, h: G.h, row };
}
function minigamesUpdate(dt) {
  if (!mini) mini = { sel: 0, scroll: 0 };
  const devs = menuDevices(dt), n = MINIGAMES.length, G = MG_GRID;
  for (const d of devs) {
    let s = mini.sel;
    if (d.tap.left) s = Math.max(0, s - 1);
    if (d.tap.right) s = Math.min(n - 1, s + 1);
    if (d.tap.up) s = s - G.cols >= 0 ? s - G.cols : s;
    if (d.tap.down) s = Math.min(n - 1, s + G.cols);
    if (s !== mini.sel) { mini.sel = s; menuSfx('move'); }
    if (d.tap.ok || d.tap.start) { menuSfx('go'); MINIGAMES[mini.sel].open(d.dev); return; }
    if (d.tap.back || d.tap.esc) { mini = null; goHome(); return; }
  }
  const row = Math.floor(mini.sel / G.cols);                       // (keep the picked one on screen)
  if (row < mini.scroll) mini.scroll = row; else if (row >= mini.scroll + G.rows) mini.scroll = row - G.rows + 1;
  if (mouse.moved || mouse.click) MINIGAMES.forEach((m, k) => { const r = mgRect(k); if (r.row >= 0 && r.row < G.rows && inRect(mouse, r)) { if (mini.sel !== k && mouse.moved) menuSfx('move'); mini.sel = k; if (mouse.click) { menuSfx('go'); m.open('keyboard'); } } });
  if (mouse.right) { mini = null; goHome(); }
  mouse.click = mouse.right = mouse.moved = false;
}
function drawMinigames() {
  if (!mini) return;
  const th = menuTheme(), px = th === 'pixel', sk = th === 'sketch';
  const F = (sz, bold) => px ? `${Math.max(8, Math.round(sz * 0.5))}px ${PX_FONT}` : sk ? `${sz}px ${DOODLE_FONT}` : `${bold ? 'italic ' : ''}${sz}px ${CG_FONT}`;
  const ink = sk ? INK : '#ffffff', dim = sk ? '#5a5470' : '#c9bfc4';
  withMenuDrawing(() => {
    if (sk) drawNotebook(); else if (px) { drawPXBackground(); blitPX(); } else drawCGBackground();
    sctx.textAlign = 'center'; sctx.font = F(60, true);
    sctx.fillStyle = sk ? 'rgba(29,27,42,0.9)' : '#000'; sctx.fillText('MINIGAMES', W / 2 + 4, 92 + 4);
    sctx.fillStyle = sk ? MARKERS[0] : '#ffffff'; sctx.fillText('MINIGAMES', W / 2, 92);
    sctx.font = F(16); sctx.fillStyle = dim; sctx.fillText('Side modes - just for fun. Nothing here earns stars.', W / 2, 128);
    const G = MG_GRID, total = mgSlots();
    for (let k = 0; k < total; k++) {
      const r = mgRect(k); if (r.row < 0 || r.row >= G.rows) continue;
      const m = MINIGAMES[k], on = !!m && k === mini.sel;
      if (sk) { if (on) { sctx.fillStyle = 'rgba(255,224,40,0.7)'; sctx.fillRect(r.x, r.y, r.w, r.h); } doodleRect(r.x, r.y, r.w, r.h, k + 60, m ? INK : 'rgba(29,27,42,0.3)', on ? 3 : 1.5); }
      else slantRect(r.x, r.y, r.w, r.h, 12, on ? (m.color || '#d62a22') : m ? 'rgba(20,16,18,0.88)' : 'rgba(20,16,18,0.4)');
      sctx.textAlign = 'left';
      if (m) {
        sctx.font = F(26, true); sctx.fillStyle = on ? (sk ? INK : '#ffffff') : ink; sctx.fillText(m.name, r.x + 22, r.y + 40);
        sctx.font = F(13); sctx.fillStyle = on ? (sk ? INK : '#ffe9e0') : dim;
        const words = m.desc.split(' '); let line = '', ly = r.y + 66;     // (the description, wrapped)
        for (const w of words) { const t = line ? line + ' ' + w : w; if (sctx.measureText(t).width > r.w - 44) { sctx.fillText(line, r.x + 22, ly); ly += 17; line = w; } else line = t; }
        if (line) sctx.fillText(line, r.x + 22, ly);
      } else {
        sctx.font = F(18, true); sctx.fillStyle = sk ? 'rgba(29,27,42,0.35)' : 'rgba(255,255,255,0.25)'; sctx.textAlign = 'center';
        sctx.fillText('COMING SOON', r.x + r.w / 2, r.y + r.h / 2 + 6);
      }
    }
    if (Math.ceil(total / G.cols) > G.rows) {                         // (more below / above: little arrows)
      sctx.textAlign = 'center'; sctx.font = F(18, true); sctx.fillStyle = dim;
      if (mini.scroll > 0) sctx.fillText('^ MORE ^', W / 2, G.top - 12);
      if (mini.scroll + G.rows < Math.ceil(total / G.cols)) sctx.fillText('v MORE v', W / 2, G.top + G.rows * (G.h + G.gap) + 6);
    }
    sctx.textAlign = 'center'; sctx.font = F(15); sctx.fillStyle = dim;
    sctx.fillText('ARROWS = PICK   -   J / ENTER = PLAY   -   K / ESC = BACK', W / 2, H - 16);
  });
}
const homeItems = () => (appUpdate().state === 'ready' ? ['UPDATE NOW'] : []).concat(['PLAY', 'ARCADE', 'MINIGAMES', 'SHOP', 'SANDBOX', 'ONLINE', 'MOVESETS', 'CONTROLS', 'OPTIONS']).concat(window.appInfo ? ['QUIT'] : []);
let homeRect3D = null;   // (the 2.5D home screen keeps its buttons down the left side: see 59)
const homeItemRect = k => { if (homeRect3D && menuTheme() === 'cg') return homeRect3D(k); const n = homeItems().length, step = n > 9 ? 37 : n > 8 ? 41 : n > 7 ? 47 : n > 6 ? 54 : 64; return { x: W / 2 - 170, y: (n > 9 ? 314 : n > 8 ? 322 : 334) + k * step, w: 340, h: step - 8 }; };   // (tighter the more items there are)   // (tighter when there are 7 items)
function goHome() { scene = 'home'; home.phase = 'menu'; menuSfx('back'); }
function homeUpdate(dt) {
  const devs = menuDevices(dt);
  if (typeof introIdleTick === 'function')                        // (left alone on the title for 3 minutes: the INTRO plays again)
    introIdleTick(dt, devs.some(d => Object.values(d.tap).some(Boolean)) || mouse.click || mouse.moved || Object.keys(pressed).length > 0);
  if (scene !== 'home') return;
  if (home.phase === 'title') {                                   // PRESS ANY BUTTON
    if (menuTime > 0.3 && (devs.some(d => d.tap.ok || d.tap.start || d.tap.back || d.tap.alt || d.tap.esc) || mouse.click || Object.keys(pressed).length)) {
      unlockAudio();                                              // (a controller press counts too, where that's allowed)
      home.phase = 'menu'; home.sel = 0; menuSfx('go');
    }
    mouse.click = mouse.right = mouse.moved = false;
    return;
  }
  const items = homeItems();
  if (mouse.click && mouse.y > H - 44 && mouse.x < W * 0.6 && updateStatusText()) { updateKey(); mouse.click = false; }   // (click the update line)
  for (const d of devs) {
    if (d.tap.up) { home.sel = (home.sel + items.length - 1) % items.length; menuSfx('move'); }
    if (d.tap.down) { home.sel = (home.sel + 1) % items.length; menuSfx('move'); }
    if (d.tap.ok || d.tap.start) { homeChoose(items[home.sel], d.dev); mouse.click = false; return; }
    if (d.tap.back || d.tap.esc) { home.phase = 'title'; menuSfx('back'); }
  }
  if (mouse.moved || mouse.click) items.forEach((it, k) => { if (inRect(mouse, homeItemRect(k))) { if (home.sel !== k && mouse.moved) menuSfx('move'); home.sel = k; if (mouse.click) homeChoose(it); } });
  mouse.click = mouse.right = mouse.moved = false;
}
function homeChoose(item, dev = 'keyboard') {
  menuSfx('go');
  rulesFor = item === 'PLAY';                       // (only PLAY goes through the GAME RULES)
  if (item === 'PLAY') { sandbox = false; scene = 'rules'; rulesSel = RULE_ROWS - 1; for (const q of players) if (!CPU_LEVELS.includes(q.level)) q.level = 'AI NORMAL'; }   // (a sandbox STAND dummy doesn't follow you into a real match)
  else if (item === 'SANDBOX') { sandbox = true; scene = 'select'; const lv = sandboxLevel(); for (const q of players) q.level = lv; }   // (the CPU's level you last used in the sandbox - STAND to start with)
  else if (item === 'UPDATE NOW') { if (window.appInfo && window.appInfo.installUpdate) window.appInfo.installUpdate(); }   // installs + restarts
  else if (item === 'ONLINE') { sandbox = false; scene = 'select'; for (const q of players) if (!CPU_LEVELS.includes(q.level)) q.level = 'AI NORMAL'; sbNet.ui.show('menu'); }
  else if (item === 'MOVESETS') openMovesets(dev);
  else if (item === 'ARCADE') { sandbox = false; openArcade(); }
  else if (item === 'MINIGAMES') { sandbox = false; openMinigames(dev); }
  else if (item === 'SHOP') openShop(dev);
  else if (item === 'CONTROLS') openControls('home');
  else if (item === 'OPTIONS') { scene = 'options'; opt.row = 0; }
  else if (item === 'QUIT') window.close();
}
// --- drawing helpers: wobbly hand-drawn lines that "boil" (re-drawn slightly differently ~8 times a second) ---
const boil = () => Math.floor(menuTime * 8);
const wob = (k, amt) => (hash(boil() * 7.3 + k * 13.1) - 0.5) * amt;
function doodleRect(x, y, w, h, k, stroke = INK, lw = 3) {
  sctx.strokeStyle = stroke; sctx.lineWidth = lw; sctx.lineJoin = 'round'; sctx.lineCap = 'round';
  for (let pass = 0; pass < 2; pass++) {                          // two slightly different passes = a sketchy pen line
    const j = n => wob(k * 5 + n + pass * 31, 5);
    sctx.beginPath();
    sctx.moveTo(x + j(1), y + j(2)); sctx.lineTo(x + w + j(3), y + j(4)); sctx.lineTo(x + w + j(5), y + h + j(6));
    sctx.lineTo(x + j(7), y + h + j(8)); sctx.lineTo(x + j(9) + 3, y + j(10) - 2);
    sctx.stroke();
  }
}
function drawNotebook() {
  sctx.fillStyle = PAPER; sctx.fillRect(-OX, -OY, SW, SH);
  sctx.strokeStyle = 'rgba(80,130,210,0.28)'; sctx.lineWidth = 1.5;   // ruled lines
  for (let y = 76; y < H; y += 32) { sctx.beginPath(); sctx.moveTo(0, y); sctx.lineTo(W, y); sctx.stroke(); }
  sctx.strokeStyle = 'rgba(220,60,60,0.45)'; sctx.lineWidth = 2;      // the red margin line
  sctx.beginPath(); sctx.moveTo(118, 0); sctx.lineTo(118, H); sctx.stroke();
  sctx.fillStyle = 'rgba(0,0,0,0.08)';                                // punched holes
  for (const y of [120, 360, 600]) { sctx.beginPath(); sctx.arc(48, y, 14, 0, Math.PI * 2); sctx.fill(); }
}
function drawDoodleTitle(cx, y, size) {
  const word = 'DOODLE BROS';
  sctx.font = `${size}px ${DOODLE_FONT}`; sctx.textAlign = 'left';
  const widths = [...word].map(c => sctx.measureText(c).width * 0.96);
  let x = cx - widths.reduce((s, w) => s + w, 0) / 2;
  [...word].forEach((c, i) => {
    if (c !== ' ') {
      const bob = Math.sin(menuTime * 2.4 + i * 0.7) * 3 + wob(i, 0.8), rot = Math.sin(menuTime * 1.7 + i) * 0.03 + wob(i + 40, 0.012);   // (a gentle bob - no hard shaking)
      sctx.save(); sctx.translate(x + widths[i] / 2, y + bob); sctx.rotate(rot);
      sctx.fillStyle = 'rgba(29,27,42,0.9)'; sctx.fillText(c, -widths[i] / 2 + 7, 7);           // scribbled shadow
      sctx.fillStyle = MARKERS[i % MARKERS.length]; sctx.fillText(c, -widths[i] / 2, 0);         // coloured marker fill
      sctx.lineWidth = 3; sctx.strokeStyle = INK;
      sctx.strokeText(c, -widths[i] / 2 + wob(i + 80, 0.8), wob(i + 90, 0.8));                    // pen outline (boils)
      sctx.strokeStyle = 'rgba(255,255,255,0.55)'; sctx.lineWidth = 2;                            // a little shine stroke
      sctx.beginPath(); sctx.moveTo(-widths[i] * 0.25, -size * 0.55); sctx.lineTo(-widths[i] * 0.05, -size * 0.62); sctx.stroke();
      sctx.restore();
    }
    x += widths[i];
  });
}
// ---------------- THE TITLE SCREEN CAST: the whole roster (bar the plain Stickman), each caught mid-signature move ----------------
// Four down each side of the menu - a big front row on the floor, a smaller back row behind them - all facing in.
// Each one is posed with one of their own moves, plus a touch of what makes them THEM (Lance's ki ball, Hailie's
// Rasengan, Hunter's aura, Colbalias's red lightning and his shadow clones...). Drawn in every art style.
//   key / which = the move whose pose they hold (which: 'strike' or 'wind')     fx = their extra
const TITLE_CAST = [
  // the back row: up in the AIR, leaping in over the front row
  { ch: 'SEVON',     key: 'fair',          which: 'strike', x: 100,  y: 470, s: 1.25, face: 1,  fx: 'flame', air: true },
  { ch: 'HAILIE',    key: 'neutralRanged', which: 'strike', x: 1176, y: 300, s: 1.25, face: -1, fx: 'rasengan', air: true, hand: 'b',   // (the RIGHT side: up in the top corner, facing in)
    pz: { armA: [-0.7, -0.9], armB: [1.45, -0.2] } },   // (Rasengan in her back hand, thrust forward - the kunai in her front one)
  { ch: 'COLBALIAS', key: 'sideGround',    which: 'strike', x: 1180, y: 470, s: 1.3,  face: -1, fx: 'demon', air: true },
  { ch: 'AIDEN',     key: 'fair',          which: 'strike', x: 965,  y: 450, s: 1.15, face: -1, fx: 'fire', air: true },
  { ch: 'FLAMEKING', key: 'fair',          which: 'strike', x: 330,  y: 480, s: 1.25, face: 1,  air: true },   // (his fire comes with him)
  // the top row: up in the corners beside the title, flying in highest of all
  { ch: 'LANCEJR',   key: 'fair', which: 'strike', x: 96, y: 300, s: 1.3, face: 1, fx: 'jrslash', air: true, blade: true,
    pz: pose({ lean: 0.55, bob: -4, legA: [1.75, 2.05], legB: [-1.05, 0.45], armA: [1.2, 0.12], armB: [-1.35, -0.55], sw: 1.0 }) },   // (leaping IN: lead knee driven up, back leg kicked out behind, the blade cut down through in front and the free arm flung back)   // (his SIDE SLASH: the sword out, swung through in front of him mid-leap)
  { ch: 'OLDMAN',    key: 'jab', which: 'strike', x: 760, y: 156, s: 1.3, face: 1, air: true,   // (in the MIDDLE, stood up on top of the title, looking off to the right)
    pz: pose({ lean: -0.04, bob: -2, legA: [0.12, 0.05], legB: [-0.12, 0.05], armA: [-0.45, -1.3], armB: [-0.35, -1.25] }) },   // (the old master, CALM: stood straight, hands clasped behind his back)
  // the front row: on the floor
  { ch: 'COLBY',     key: 'uair', move: () => COLBY_REAPERS_ARC, which: 'strike', x: 150,  y: 706, s: 1.8,  face: 1,  fx: 'reap', pz: { lean: -0.3, bob: 0, legA: [0.3, 0.3], legB: [-0.45, 0.35] } },
  { ch: 'LANCE',     key: 'neutralRanged', which: 'strike', x: 318,  y: 706, s: 1.7,  face: 1,  fx: 'kame',
    pz: pose({ lean: 0.3, bob: -20, legA: [1.05, 1.15], legB: [-0.85, 0.35], armA: [-0.45, -1.05], armB: [-0.5, -1.1] }) },   // (CHARGING it: hand cupped back at his hip)
  { ch: 'HUNTER',    key: 'runAttack',     which: 'strike', x: 950,  y: 706, s: 1.55, face: -1, fx: 'aura' },    // (his HAYMAKER - the fist thrown in toward the middle)
  { ch: 'COLTEN',    key: 'neutralRanged', which: 'strike', x: 1150, y: 706, s: 1.7,  face: -1, fx: 'quake' },  // (braced, the BOLTER out, the chainsword trailing)
];
// where a posed figure's hand is (a = the front arm, b = the back one) - the same skeleton maths as drawFigure
function titleHand(c, pz, look, arm = 'a') {
  const S = c.s * (look.scale || 1), f = c.face;
  const hipY = -(LEG_UP + LEG_LOW - 1) - (pz.bob || 0) * LEG_SCALE;
  const sh = { x: Math.sin(pz.lean || 0) * TORSO * f, y: hipY - Math.cos(pz.lean || 0) * TORSO };
  const [th, bend] = (arm === 'a' ? pz.armA : pz.armB) || [0.3, -0.5];
  const mid = { x: sh.x + Math.sin(th) * 16 * f, y: sh.y + Math.cos(th) * 16 }, a2 = th - bend;
  const end = { x: mid.x + Math.sin(a2) * 15 * f, y: mid.y + Math.cos(a2) * 15 };
  return { x: c.x + end.x * S, y: c.y + end.y * S, chest: { x: c.x + sh.x * S, y: c.y + (sh.y + 14) * S } };
}
function titlePose(c, t) {
  const m = c.move ? c.move() : CHARACTERS[c.ch] && CHARACTERS[c.ch].moves[c.key], look = lookFor(c.ch, 0);
  const base = c.pz ? { ...((m && (m[c.which] || m.strike)) || look.idle || pose({})), ...c.pz } : (m && (m[c.which] || m.strike)) || look.idle || pose({});   // (c.pz: a pose of its own for the title)
  const br = Math.sin(t * 2.4 + c.x * 0.01);
  const pz = { ...base, bob: (base.bob || 0) + br * 1.2, lean: (base.lean || 0) + br * 0.015 };
  if (base.sc) pz.sc = { ...base.sc, pitch: base.sc.pitch + br * 0.03 };
  return { pz, look };
}
// little drawing kit for the extras, per art style (theme: 'sketch' | 'cg' | 'pixel')
function tcGlow(x, y, r, inner, outer, theme, a = 1) {
  if (theme === 'sketch') {
    ctx.globalAlpha = 0.55 * a; ctx.fillStyle = outer; ctx.beginPath(); ctx.arc(x, y, r * 0.8, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = a; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
    ctx.beginPath(); for (let k = 0; k <= 26; k++) { const an = k / 26 * Math.PI * 2.2, rr = r * (0.75 + 0.1 * Math.sin(k * 2.7 + menuTime * 6)); ctx[k ? 'lineTo' : 'moveTo'](x + Math.cos(an) * rr, y + Math.sin(an) * rr); } ctx.stroke();
    ctx.globalAlpha = 1; return;
  }
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.2);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.22, inner); g.addColorStop(0.55, outer + '88'); g.addColorStop(1, outer + '00');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
function tcBolt(x, y, ang, len, color, theme, seed) {
  const n = 6; let px = x, py = y;
  ctx.strokeStyle = theme === 'sketch' ? color : color; ctx.lineWidth = theme === 'sketch' ? 2.5 : 3; ctx.lineCap = 'round';
  if (theme === 'cg') { ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = 14; }
  ctx.beginPath(); ctx.moveTo(px, py);
  for (let k = 1; k <= n; k++) {
    const u = k / n, j = (hash(seed + k * 3.7 + Math.floor(menuTime * 12)) - 0.5) * len * 0.35;
    px = x + Math.cos(ang) * len * u - Math.sin(ang) * j; py = y + Math.sin(ang) * len * u + Math.cos(ang) * j; ctx.lineTo(px, py);
  }
  ctx.stroke(); if (theme === 'cg') ctx.restore();
  if (theme !== 'sketch') { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2; ctx.stroke(); }
}
function tcFlames(cx, baseY, w, h, cols, theme, seed, a = 1) {   // licks of fire / aura rising up
  for (let k = 0; k < 9; k++) {
    const u = (k + 0.5) / 9, x = cx + (u - 0.5) * w, ph = menuTime * 3 + hash(seed + k) * 6.3;
    const hh = h * (0.55 + 0.45 * Math.abs(Math.sin(ph))) * (1 - Math.abs(u - 0.5) * 0.9), ww = w / 7;
    ctx.globalAlpha = (theme === 'sketch' ? 0.6 : 0.75) * a; ctx.fillStyle = cols[k % cols.length];
    ctx.beginPath(); ctx.moveTo(x - ww, baseY); ctx.quadraticCurveTo(x - ww * 0.6, baseY - hh * 0.6, x + Math.sin(ph) * ww * 0.5, baseY - hh);
    ctx.quadraticCurveTo(x + ww * 0.6, baseY - hh * 0.6, x + ww, baseY); ctx.closePath(); ctx.fill();
    if (theme === 'sketch') { ctx.globalAlpha = a; ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke(); }
  }
  ctx.globalAlpha = 1;
}
// the extras drawn BEHIND a fighter (auras, clones, the scythe's arc)
function tcBehind(c, pz, look, theme) {
  const S = c.s * (look.scale || 1), t = menuTime;
  if (c.fx === 'aura') {                                           // HUNTER: Gigantic Aura - green flames roaring up round him
    const cols = theme === 'sketch' ? [MARKERS[3], '#8fdc6a'] : ['#4dff6a', '#b6ff9a', '#1fae3a'];
    if (theme !== 'sketch') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; }
    tcFlames(c.x, c.y + 4, 110 * S, 105 * S, cols, theme, 3, 0.55);
    if (theme !== 'sketch') ctx.restore();
    if (theme !== 'pixel') for (let k = 0; k < 2; k++) tcBolt(c.x + (k ? 30 : -34) * S, c.y - (90 + 30 * k) * S, k ? -0.9 : -2.3, 34 * S, theme === 'sketch' ? MARKERS[3] : '#b6ff9a', theme, 40 + k);
  } else if (c.fx === 'demon') {                                   // COLBALIAS: two shadow clones fanned out behind him
    for (const [dx, dy, a] of [[-46, -10, 0.38], [40, -18, 0.26]]) {
      ctx.save(); ctx.translate(c.x + dx * c.face * -1, c.y + dy); ctx.scale(S * 0.92, S * 0.92);
      drawFigure({ x: 0, y: 0, vx: 0, vy: 0, face: c.face, pose: pz, squash: 0, color: '#2a0a10', ink: theme === 'sketch' ? '#9a8fa8' : '#1b1b1b', look, transformed: false }, { alpha: a, tint: theme === 'sketch' ? '#9a8fa8' : '#3a0610' });
      ctx.restore();
    }
    if (theme !== 'sketch') tcGlow(c.x, c.y - 60 * S, 26 * S, '#ff3a3a', '#a00010', theme, 0.35);
  } else if (c.fx === 'reap') {                                    // COLBY: the white crescent of Reaper's Arc swept round him
    const r = 76 * S, cx = c.x, cy = c.y - 70 * S;
    ctx.lineCap = 'round';
    if (theme === 'sketch') { ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(cx, cy, r, -2.75, -0.45); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, cy, r - 10, -2.5, -0.7); ctx.stroke(); }
    else { ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 6; k++) { ctx.strokeStyle = `rgba(255,255,255,${0.32 - k * 0.05})`; ctx.lineWidth = 12 - k * 1.6; ctx.beginPath(); ctx.arc(cx, cy, r - k * 3, -2.75 + k * 0.08, -0.45); ctx.stroke(); }
      ctx.restore(); }
  } else if (c.fx === 'quake') {                                   // COLTEN: the ground cracking under the big swing that's coming
    ctx.strokeStyle = theme === 'sketch' ? INK : '#ffb04a'; ctx.lineWidth = theme === 'sketch' ? 2.5 : 3;
    if (theme === 'cg') { ctx.save(); ctx.shadowColor = '#ff8a3c'; ctx.shadowBlur = 12; }
    for (let k = 0; k < 4; k++) { const d = (k - 1.5) * 26 * S; ctx.beginPath(); ctx.moveTo(c.x + d * 0.3, c.y); ctx.lineTo(c.x + d, c.y - 4 + (k % 2) * 6); ctx.lineTo(c.x + d * 1.6, c.y + 2); ctx.stroke(); }
    if (theme === 'cg') ctx.restore();
    if (theme !== 'sketch') tcGlow(c.x - c.face * 40 * S, c.y - 150 * S, 30 * S, '#ffd27a', '#ff8a3c', theme, 0.45 + 0.15 * Math.sin(t * 5));
  }
}
// ...and IN FRONT (what's in their hands)
function tcFront(c, pz, look, theme) {
  const S = c.s * (look.scale || 1), t = menuTime, pulse = 1 + 0.08 * Math.sin(t * 9 + c.x);
  if (c.fx === 'kame') {                                           // LANCE: the Kamehameha ball, charged in his hands
    const h = titleHand(c, pz, look, 'a'), r = 15 * S * pulse;
    tcGlow(h.x + c.face * 4 * S, h.y - 2 * S, r, '#9fe0ff', theme === 'sketch' ? MARKERS[1] : '#2f9bff', theme);
    if (theme === 'cg') for (let k = 0; k < 5; k++) tcBolt(h.x + c.face * 4 * S, h.y - 2 * S, k * 1.26 + t * 2, 34 * S, '#bfe8ff', theme, 70 + k);   // (rays crackling out of it)
  } else if (c.fx === 'rasengan') {                                // HAILIE: the Rasengan spinning in her palm
    const h = titleHand(c, pz, look, c.hand || 'a'), r = 13 * S * pulse;
    tcGlow(h.x + c.face * 6 * S, h.y - 4 * S, r, '#d8f2ff', theme === 'sketch' ? MARKERS[1] : '#5ab8ff', theme);
    ctx.strokeStyle = theme === 'sketch' ? INK : 'rgba(255,255,255,0.85)'; ctx.lineWidth = theme === 'sketch' ? 1.8 : 1.6;
    for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(h.x + c.face * 6 * S, h.y - 4 * S, r * (0.45 + 0.2 * k), t * 14 + k * 2, t * 14 + k * 2 + 2.2); ctx.stroke(); }
  } else if (c.fx === 'demon') {                                   // COLBALIAS: the RED CHIDORI crackling off his hand
    const h = titleHand(c, pz, look, 'a');
    if (theme !== 'sketch') tcGlow(h.x, h.y, 12 * S * pulse, '#ffb0b0', '#ff2020', theme);
    for (let k = 0; k < 4; k++) tcBolt(h.x, h.y, (c.face > 0 ? 0 : Math.PI) + (k - 1.5) * 0.7, (26 + 8 * (k % 2)) * S, theme === 'sketch' ? MARKERS[0] : '#ff4a4a', theme, 90 + k * 5);
  } else if (c.fx === 'fire') {                                    // AIDEN: his lariat arm on fire
    const h = titleHand(c, pz, look, 'a');
    if (theme !== 'sketch') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; }
    tcFlames(h.x, h.y + 10 * S, 34 * S, 40 * S, theme === 'sketch' ? [MARKERS[2], MARKERS[0]] : ['#ff8a3c', '#ffd23f', '#ff4a20'], theme, 7, 0.9);
    if (theme !== 'sketch') ctx.restore();
  } else if (c.fx === 'jrslash') {                                 // LANCE JR: the trail his sword leaves, swept down from over his head into the cut
    const h = titleHand(c, pz, look, 'a'), sx = h.chest.x, sy = h.chest.y - 14 * S;
    const sw = pz.sw !== undefined ? pz.sw : 1.57, tx = h.x + Math.sin(sw) * 58 * S * c.face, ty = h.y + Math.cos(sw) * 58 * S;   // (the blade's TIP: the trail ends right on it)
    const end = Math.atan2(ty - sy, (tx - sx) * c.face), r = Math.hypot(tx - sx, ty - sy), start = end - 1.9;
    const A = q => c.face > 0 ? q : Math.PI - q;                    // (mirrored when he faces left)
    ctx.lineCap = 'round'; ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 6; k++) {
      ctx.strokeStyle = `rgba(220,230,255,${0.3 - k * 0.045})`; ctx.lineWidth = (10 - k * 1.4) * S / 1.3;
      ctx.beginPath(); ctx.arc(sx, sy, r - k * 3 * S, A(start + k * 0.1), A(end - 0.04), c.face < 0); ctx.stroke();
    }
    ctx.restore();
  } else if (c.fx === 'flame') {                                   // SEVON: Flame Draw - fire trailing off the blade
    const h = titleHand(c, pz, look, 'a');
    if (theme !== 'sketch') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; }
    for (let k = 0; k < 5; k++) {
      const u = k / 4, x = h.x + c.face * (10 + 60 * u) * S, y = h.y - (6 + 22 * u) * S;
      tcFlames(x, y + 10 * S, 22 * S, (18 + 10 * Math.sin(t * 7 + k)) * S, theme === 'sketch' ? [MARKERS[0], MARKERS[2]] : ['#ff5a20', '#ffd23f', '#ff8a3c'], theme, 20 + k, 0.8);
    }
    if (theme !== 'sketch') ctx.restore();
  }
}
// the whole cast (ctx = wherever it's being drawn; theme picks the look of the extras)
function drawTitleCast(theme) {
  const keep = sketch; sketch = theme === 'sketch';
  for (const c of TITLE_CAST) {
    if (!CHARACTERS[c.ch]) continue;
    const { pz, look } = titlePose(c, menuTime);
    const S = c.s;
    if (theme !== 'sketch' && !c.air) {                             // a soft shadow on the floor
      ctx.fillStyle = theme === 'pixel' ? 'rgba(0,0,0,0.45)' : 'rgba(0,0,0,0.5)';
      ctx.beginPath(); ctx.ellipse(c.x, c.y + 2, 44 * S, 7 * S, 0, 0, Math.PI * 2); ctx.fill();
    }
    tcBehind(c, pz, look, theme);
    ctx.save(); ctx.translate(c.x, c.y); ctx.scale(S, S);
    if (theme === 'cg') { ctx.shadowColor = (CHAR_INFO[c.ch] && CHAR_INFO[c.ch].a) || '#ffffff'; ctx.shadowBlur = 18; }
    drawFigure({ x: 0, y: 0, vx: 0, vy: 0, face: c.face, pose: pz, squash: 0, color: look.body || '#e8e8e8', ink: theme === 'sketch' ? INK : '#1b1b1b', look, transformed: false, jrBlade: !!c.blade });
    ctx.restore();
    tcFront(c, pz, look, theme);
  }
  sketch = keep;
}

function drawDoodleFighters() { drawTitleCast('sketch'); }
function drawHomeSketch() {
  withMenuDrawing(() => {
    titleStill(() => { drawNotebook(); drawDoodleFighters(); drawDoodleTitle(W / 2 + 30, 214, 132); });
    if (home.phase === 'title') {
      if (Math.floor(menuTime * 2) % 2 === 0) { sctx.font = `40px ${DOODLE_FONT}`; sctx.fillStyle = INK; sctx.fillText('PRESS ANY BUTTON', W / 2 + 30, 450); }
    } else {
      homeItems().forEach((it, k) => {
        const r = homeItemRect(k), on = home.sel === k;
        if (on) {                                                  // yellow highlighter scribble behind the picked one
          sctx.fillStyle = 'rgba(255,224,40,0.75)';
          sctx.beginPath(); sctx.moveTo(r.x + wob(k, 6), r.y + 6); sctx.lineTo(r.x + r.w + wob(k + 1, 6), r.y + 2); sctx.lineTo(r.x + r.w - 4, r.y + r.h - 2); sctx.lineTo(r.x + 4 + wob(k + 2, 6), r.y + r.h + 2); sctx.fill();
          sctx.font = `44px ${DOODLE_FONT}`; sctx.textAlign = 'center'; sctx.fillStyle = MARKERS[0];
          sctx.fillText('>', r.x - 34 + Math.sin(menuTime * 8) * 5, r.y + 40);                 // doodled arrow pointing at it
        }
        doodleRect(r.x, r.y, r.w, r.h, k, on ? INK : 'rgba(29,27,42,0.6)', on ? 3.5 : 2.5);
        sctx.font = `34px ${DOODLE_FONT}`; sctx.textAlign = 'center'; sctx.fillStyle = on ? INK : '#3a3650';
        sctx.fillText(it, r.x + r.w / 2 + wob(k + 7, 1.5), r.y + 38);
      });
    }
    sctx.font = `18px ${DOODLE_FONT}`; sctx.textAlign = 'right'; sctx.fillStyle = '#8a84a0';
    sctx.fillText('v' + ((window.appInfo && window.appInfo.version) || 'dev'), W - 20, H - 16);
  });
}

// ---- OPTIONS: master / music / sound effects volume, and the art style (all saved) ----
const opt = { row: 0, drag: null };
const OPT_ROWS = ['master', 'music', 'sfx', 'display', 'quality', 'padType', 'intro', 'back'];   // (ART STYLE: cut along with the sketchbook look)
const OPT_LABEL = { master: 'MASTER VOLUME', music: 'MUSIC', sfx: 'SOUND EFFECTS', art: 'ART STYLE', display: 'DISPLAY', quality: 'QUALITY', padType: 'CONTROLLERS', intro: 'INTRO', back: 'BACK' };
const optRowY = r => 186 + r * 62;
const cycleQuality = d => { setQuality(QUALITIES[(QUALITIES.indexOf(settings.quality) + d + QUALITIES.length) % QUALITIES.length]); menuSfx('pick'); };
// INTRO: RANDOM (a different one every time) or always the one you pick
const introChoices = () => ['RANDOM'].concat(INTROS.map(d => d.id));
const cycleIntro = d => { const L = introChoices(), cur = settings.intro && L.includes(settings.intro) ? settings.intro : 'RANDOM'; settings.intro = L[(L.indexOf(cur) + d + L.length) % L.length]; saveSettings(); menuSfx('pick'); };
const cyclePadType = d => { settings.padType = PAD_TYPES[(PAD_TYPES.indexOf(settings.padType) + d + PAD_TYPES.length) % PAD_TYPES.length]; saveSettings(); menuSfx('pick'); };
// the value shown on a "< VALUE >" options row
const optValue = row => row === 'intro' ? introName(settings.intro) : row === 'art' ? artStyle : row === 'quality' ? settings.quality : row === 'padType' ? settings.padType : displayMode();
const OPT_HINT = { art: '(how the fights look)', quality: '(PERFORMANCE = smoother on slow PCs)', padType: '(AUTO spots GameCube controllers)', intro: '(the one that plays at start)' };
// DISPLAY: the desktop app can be WINDOWED / BORDERLESS / FULLSCREEN (remembered by the app); in a web browser it's
// WINDOWED / FULLSCREEN (the browser's own fullscreen)
const DISPLAY_MODES = () => window.appInfo && window.appInfo.setDisplayMode ? ['WINDOWED', 'BORDERLESS', 'FULLSCREEN'] : ['WINDOWED', 'FULLSCREEN'];
function displayMode() {
  if (window.appInfo && window.appInfo.getDisplayMode) return window.appInfo.getDisplayMode().toUpperCase();
  return document.fullscreenElement ? 'FULLSCREEN' : 'WINDOWED';
}
function cycleDisplay(d) {
  const list = DISPLAY_MODES(), next = list[(list.indexOf(displayMode()) + d + list.length) % list.length];
  if (window.appInfo && window.appInfo.setDisplayMode) window.appInfo.setDisplayMode(next.toLowerCase());
  else if (next === 'FULLSCREEN') { try { document.documentElement.requestFullscreen().catch(() => {}); } catch (e) {} }
  else if (document.fullscreenElement) { try { document.exitFullscreen().catch(() => {}); } catch (e) {} }
  menuSfx('pick');
}
const optSlider = r => ({ x: 560, y: optRowY(r) - 26, w: 440, h: 36 });
function setVolume(key, v) {
  const old = settings[key];
  settings[key] = Math.round(clamp(v, 0, 1) * 100) / 100;
  if (settings[key] !== old) { saveSettings(); if (key !== 'music' && (!opt.lastBlip || menuTime - opt.lastBlip > 0.12)) { opt.lastBlip = menuTime; menuSfx('pick'); } }
}
function optionsUpdate(dt) {
  const devs = menuDevices(dt);
  for (const d of devs) {
    if (d.tap.up) { opt.row = (opt.row + OPT_ROWS.length - 1) % OPT_ROWS.length; menuSfx('move'); }
    if (d.tap.down) { opt.row = (opt.row + 1) % OPT_ROWS.length; menuSfx('move'); }
    const row = OPT_ROWS[opt.row], lr = d.tap.left ? -1 : d.tap.right ? 1 : 0;
    if (lr) {
      if (row === 'display') cycleDisplay(lr);
      else if (row === 'quality') cycleQuality(lr);
      else if (row === 'padType') cyclePadType(lr);
      else if (row === 'intro') cycleIntro(lr);
      else if (row === 'art') { setArtStyle(ART_STYLES[(ART_STYLES.indexOf(artStyle) + lr + ART_STYLES.length) % ART_STYLES.length]); menuSfx('pick'); }
      else if (row !== 'back') setVolume(row, settings[row] + lr * 0.05);
    }
    if (d.tap.ok || d.tap.start) {
      if (row === 'back') { goHome(); return; }
      if (row === 'art') { setArtStyle(ART_STYLES[(ART_STYLES.indexOf(artStyle) + 1) % ART_STYLES.length]); menuSfx('pick'); }
      if (row === 'display') cycleDisplay(1);
      if (row === 'quality') cycleQuality(1);
      if (row === 'padType') cyclePadType(1);
      if (row === 'intro') cycleIntro(1);
    }
    if (d.tap.back || d.tap.esc) { goHome(); return; }
  }
  // mouse: drag the sliders, click the art style / back
  OPT_ROWS.forEach((row, r) => { if ((mouse.moved || mouse.click) && inRect(mouse, { x: 150, y: optRowY(r) - 40, w: 1000, h: 64 })) opt.row = r; });
  if (mouse.click) {
    const row = OPT_ROWS[opt.row];
    if (['master', 'music', 'sfx'].includes(row) && inRect(mouse, { ...optSlider(opt.row), x: optSlider(opt.row).x - 20, w: optSlider(opt.row).w + 40 })) opt.drag = row;
    else if (row === 'display') cycleDisplay(mouse.x < 780 ? -1 : 1);
    else if (row === 'quality') cycleQuality(mouse.x < 780 ? -1 : 1);
    else if (row === 'padType') cyclePadType(mouse.x < 780 ? -1 : 1);
    else if (row === 'intro') cycleIntro(mouse.x < 780 ? -1 : 1);
    else if (row === 'art') { const lr = mouse.x < 780 ? -1 : 1; setArtStyle(ART_STYLES[(ART_STYLES.indexOf(artStyle) + lr + ART_STYLES.length) % ART_STYLES.length]); menuSfx('pick'); }
    else if (row === 'back') { goHome(); mouse.click = false; return; }
  }
  if (opt.drag) {
    if (!mouse.down) opt.drag = null;
    else { const s = optSlider(OPT_ROWS.indexOf(opt.drag)); setVolume(opt.drag, (mouse.x - s.x) / s.w); }
  }
  if (mouse.right) goHome();
  mouse.click = mouse.right = mouse.moved = false;
}
function drawOptionsSketch() {
  withMenuDrawing(() => {
    drawNotebook();
    sctx.font = `78px ${DOODLE_FONT}`; sctx.textAlign = 'left';
    sctx.fillStyle = 'rgba(29,27,42,0.9)'; sctx.fillText('OPTIONS', 166, 118);
    sctx.fillStyle = MARKERS[1]; sctx.fillText('OPTIONS', 160, 112);
    sctx.lineWidth = 2.5; sctx.strokeStyle = INK; sctx.strokeText('OPTIONS', 160 + wob(1, 2), 112 + wob(2, 2));
    OPT_ROWS.forEach((row, r) => {
      const y = optRowY(r), on = opt.row === r;
      if (on) { sctx.fillStyle = 'rgba(255,224,40,0.55)'; sctx.fillRect(150 + wob(r, 4), y - 38, 1000, 58); }
      sctx.font = `34px ${DOODLE_FONT}`; sctx.textAlign = 'left'; sctx.fillStyle = INK;
      sctx.fillText(OPT_LABEL[row], 170, y + 4);
      if (['master', 'music', 'sfx'].includes(row)) {
        const s = optSlider(r), v = settings[row];
        sctx.strokeStyle = INK; sctx.lineWidth = 4; sctx.lineCap = 'round';                       // the track: a pen line
        sctx.beginPath(); sctx.moveTo(s.x, s.y + s.h / 2 + wob(r, 2)); sctx.lineTo(s.x + s.w, s.y + s.h / 2 + wob(r + 1, 2)); sctx.stroke();
        sctx.strokeStyle = MARKERS[r + 2]; sctx.lineWidth = 10;                                    // filled part: marker
        sctx.beginPath(); sctx.moveTo(s.x, s.y + s.h / 2); sctx.lineTo(s.x + s.w * v, s.y + s.h / 2); sctx.stroke();
        sctx.fillStyle = '#ffffff'; sctx.strokeStyle = INK; sctx.lineWidth = 3;                    // the knob
        sctx.beginPath(); sctx.arc(s.x + s.w * v, s.y + s.h / 2, 14 + (on ? 3 : 0), 0, Math.PI * 2); sctx.fill(); sctx.stroke();
        sctx.font = `30px ${DOODLE_FONT}`; sctx.fillStyle = INK; sctx.textAlign = 'left';
        sctx.fillText(Math.round(v * 100) + '%', s.x + s.w + 30, y + 4);
      } else if (row !== 'back') {
        sctx.font = `34px ${DOODLE_FONT}`; sctx.textAlign = 'center'; sctx.fillStyle = INK;
        sctx.fillText('<    ' + optValue(row) + '    >', 780, y + 4);
        if (OPT_HINT[row]) { sctx.font = `20px ${DOODLE_FONT}`; sctx.fillStyle = '#6a6480'; sctx.textAlign = 'left'; sctx.fillText(OPT_HINT[row], 1000, y + 2); }
      }
    });
    sctx.font = `22px ${DOODLE_FONT}`; sctx.textAlign = 'center'; sctx.fillStyle = '#6a6480';
    sctx.fillText('LEFT / RIGHT or drag to change  -  saved automatically  -  B / ESC = back', W / 2 + 30, H - 28);
  });
}

// ---------------- MENU THEMES: the home screen + options look different in each ART STYLE ----------------
//   SKETCHBOOK  = the notebook doodle page (above)
//   COMBAT GODS = dark and cinematic: a red brush slash, drifting embers, glowing fighters, bold italic letters
//   PIXEL       = a retro arcade cabinet: chunky low-res pixels, a starfield over a synthwave grid, scanlines
const CG_FONT = '"Permanent Marker", "Impact", "Arial Black", sans-serif';   // (the logo's marker - every menu, the select screens, the HUD)
const menuTheme = () => artStyle === 'SKETCHBOOK' ? 'sketch' : artStyle === 'PIXEL' ? 'pixel' : 'cg';
function drawHome() {
  const th = menuTheme();
  if (th === 'sketch') drawHomeSketch(); else if (th === 'pixel') drawHomePX(); else drawHomeCG();
  // (arcade stars are shown in ARCADE only - per fighter, on the fighter pick)
  const st = updateStatusText();                                   // the update status, bottom-left
  if (st) withMenuDrawing(() => {
    const ready = appUpdate().state === 'ready', blink = Math.floor(menuTime * 2) % 2 === 0;
    sctx.textAlign = 'left';
    sctx.font = th === 'sketch' ? `20px ${DOODLE_FONT}` : th === 'pixel' ? `9px ${PX_FONT}` : `18px ${CG_FONT}`;
    sctx.fillStyle = ready ? (blink ? '#ffd23f' : (th === 'sketch' ? '#e8433a' : '#ffffff')) : (th === 'sketch' ? '#6a6480' : '#8f8f98');
    sctx.fillText(st, th === 'sketch' ? 140 : 20, H - 16);
  });
}
function drawOptions() { const th = menuTheme(); if (th === 'sketch') drawOptionsSketch(); else drawOptionsThemed(th); }

// ---- COMBAT GODS ----
// THE TITLE SCREEN IS STILL: its scenery, cast and logo are all drawn at this one moment (the prompt + menu cursor still move)
const TITLE_STILL = 1.9;
function titleStill(fn) { const t = menuTime; menuTime = TITLE_STILL; try { fn(); } finally { menuTime = t; } }
function drawCGBackground() {
  sctx.fillStyle = '#0b0708'; sctx.fillRect(-OX, -OY, SW, SH);
  const g = sctx.createRadialGradient(W / 2, 230, 40, W / 2, 230, 720);
  g.addColorStop(0, 'rgba(150,20,20,0.55)'); g.addColorStop(0.5, 'rgba(70,8,8,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  sctx.fillStyle = g; sctx.fillRect(-OX, -OY, SW, SH);
  for (let k = 0; k < 14; k++) {                                   // faint speed lines streaking across
    const y = (hash(k * 3.1) * H + menuTime * (40 + hash(k) * 60)) % H, x = ((menuTime * 900 * (0.6 + hash(k + 2))) + hash(k + 5) * W * 2) % (W * 2) - W / 2;
    sctx.fillStyle = 'rgba(255,255,255,0.05)'; sctx.fillRect(x, y, 260, 2);
  }
  for (let k = 0; k < 46; k++) {                                   // drifting embers
    const sp = 0.4 + hash(k + 11), x = (hash(k) * W + Math.sin(menuTime * sp + k) * 30) % W;
    const y = H - ((menuTime * 70 * sp + hash(k + 3) * H) % (H + 40));
    sctx.fillStyle = k % 3 ? 'rgba(255,120,40,' + (0.4 + 0.5 * hash(k + 7)) + ')' : 'rgba(255,220,120,0.8)';
    sctx.fillRect(x, y, 2 + (k % 3), 2 + (k % 3));
  }
  const v = sctx.createRadialGradient(W / 2, H / 2, 300, W / 2, H / 2, 820);   // vignette
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.75)');
  sctx.fillStyle = v; sctx.fillRect(-OX, -OY, SW, SH);
}
function cgSlash(x, y, w, h, color, k = 0) {                       // a ragged brush stroke
  sctx.fillStyle = color;
  sctx.beginPath(); sctx.moveTo(x, y + h * 0.55);
  for (let i = 0; i <= 12; i++) sctx.lineTo(x + w * i / 12, y + h * (0.1 + 0.12 * hash(i + k)));
  for (let i = 12; i >= 0; i--) sctx.lineTo(x + w * i / 12 - 30, y + h * (0.88 - 0.14 * hash(i + k + 20)));
  sctx.closePath(); sctx.fill();
}
function drawHomeCG() {
  withMenuDrawing(() => {
    titleStill(() => {
      drawCGBackground();
      drawTitleCast('cg');                                          // (the whole cast, mid-signature move - see TITLE_CAST)
      drawCGTitle();                                                // (the logo - its shadow full of fights, see titleWithFootage)
    });
    if (home.phase === 'title') {
      if (Math.floor(menuTime * 2) % 2 === 0) { sctx.font = `40px ${CG_FONT}`; sctx.fillStyle = '#ffffff'; sctx.fillText('PRESS ANY BUTTON', W / 2, 460); }
    } else homeItems().forEach((it, k) => {
      const r = homeItemRect(k), on = home.sel === k;
      slantRect(r.x - 4, r.y - 4, r.w + 8, r.h + 8, 18, '#000000');
      slantRect(r.x + (on ? 10 : 0), r.y, r.w, r.h, 18, on ? '#d62a22' : 'rgba(40,30,34,0.92)');
      if (on) slantRect(r.x + 10, r.y, 10, r.h, 4, '#ffd23f');
      const fs = Math.min(34, Math.round(r.h * 0.92));                // (the text fits the button and sits in its middle, however many buttons there are)
      sctx.save(); sctx.translate(r.x + r.w / 2 + (on ? 10 : 0), r.y + r.h / 2 + fs * 0.36); sctx.transform(1, 0, -0.15, 1, 0, 0);
      sctx.font = `${fs}px ${CG_FONT}`; sctx.textAlign = 'center'; sctx.fillStyle = on ? '#ffffff' : '#c9bfc4'; sctx.fillText(it, 0, 0);
      sctx.restore();
    });
    sctx.font = `18px ${CG_FONT}`; sctx.textAlign = 'right'; sctx.fillStyle = '#6e5f64';
    sctx.fillText('v' + ((window.appInfo && window.appInfo.version) || 'dev'), W - 20, H - 16);
  });
}

// ---- the COMBAT GODS title logo: a small scrawled "Doodle" on top, a huge chunky "BROTHERS" under it ----
// white marker letters, each with its own (stable) tilt / size / bounce plus a little "boil" jitter, a fat black
// outline and a dark-red drop shadow
function titleLetters(c, str, cx, y, size, family, o = {}) {
  c.save();
  const ch = [...str], tilt = o.tilt || 0, sc = ch.map((_, i) => 1 + (hash(i * 3.7 + (o.seed || 0)) - 0.5) * (o.vary || 0));
  c.font = `${size}px ${family}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
  const w = ch.map((k, i) => c.measureText(k).width * sc[i] * (o.squeeze || 0.92));
  let x = cx - w.reduce((s, v) => s + v, 0) / 2;
  const pos = ch.map((k, i) => { const p = { k, x: x + w[i] / 2, s: sc[i], i }; x += w[i]; return p; });
  const each = fn => pos.forEach(p => {
    if (p.k === ' ') return;
    const j = o.boil ? wob(p.i + (o.seed || 0), o.boil) : 0, r = tilt + (hash(p.i * 9.1 + (o.seed || 0)) - 0.5) * (o.rot || 0);
    const dy = (hash(p.i * 5.3 + (o.seed || 0) + 1) - 0.5) * (o.bounce || 0) * size;
    c.save(); c.translate(p.x + j, y + dy + j * 0.6); c.rotate(r); c.scale(p.s, p.s); fn(p.k); c.restore();
  });
  const ol = size * (o.outline || 0.14), sh = size * (o.drop || 0.07), sw = ol * (o.dropW || 1);
  c.noOutline = true;                                               // (the logo draws its own outline)
  if (o.phase !== 'face') {                                         // the drop shadow (or, with phase 'rim', a black rim round it)
    c.fillStyle = c.strokeStyle = o.phase === 'rim' ? '#000' : o.shadow; c.lineWidth = sw + (o.phase === 'rim' ? size * 0.035 : 0);
    each(k => { c.strokeText(k, sh, sh); c.fillText(k, sh, sh); });
  }
  if (o.phase !== 'shadow' && o.phase !== 'rim') {
    c.strokeStyle = '#000'; c.lineWidth = ol; each(k => c.strokeText(k, 0, 0));
    c.fillStyle = '#fff'; each(k => c.fillText(k, 0, 0));
  }
  c.noOutline = false;
  c.restore();
}
// THE TITLE'S SHADOW IS THE GAME: a silent loop of real CPU fights plays inside the logo's (big) drop shadow
const titleFoot = (() => {
  const v = document.createElement('video');
  v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto';
  v.src = 'sounds/battle/title-footage.mp4';
  return { v, seen: 0, cv: document.createElement('canvas') };
})();
setInterval(() => { if (!titleFoot.v.paused && performance.now() - titleFoot.seen > 400) titleFoot.v.pause(); }, 500);   // (off the title: it stops)
const TITLE_DROP = { d: 0.1, w: 1.35 };   // (how far the footage shadow sits out from the letters, and how fat)
const TITLE_FOOT_RECT = { x: W / 2 - 440, y: 34, w: 900, h: 282 };   // (where the footage sits, behind both words)
// draw the logo's words with the footage filling their shadows. words: [[str, cx, y, size, family, o], ...]
function titleWithFootage(words) {
  const TF = titleFoot, v = TF.v; TF.seen = performance.now();
  if (v.paused) { const p = v.play(); if (p && p.catch) p.catch(() => {}); }
  const ok = v.readyState >= 2 && v.videoWidth > 0;
  const big = o => ({ ...o, drop: TITLE_DROP.d, dropW: TITLE_DROP.w });
  if (!ok) { for (const [s, x, y, z, f, o] of words) titleLetters(sctx, s, x, y, z, f, big(o)); return; }   // (still loading: a plain shadow)
  for (const [s, x, y, z, f, o] of words) titleLetters(sctx, s, x, y, z, f, { ...big(o), phase: 'rim' });   // a black rim round the shadow
  const cv = TF.cv; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H);
  for (const [s, x, y, z, f, o] of words) titleLetters(c, s, x, y, z, f, { ...big(o), phase: 'shadow', shadow: '#fff' });   // the shadow's shape...
  c.globalCompositeOperation = 'source-in';                         // ...filled with the fights
  const R = TITLE_FOOT_RECT, k = Math.max(R.w / v.videoWidth, R.h / v.videoHeight), vw = v.videoWidth * k, vh = v.videoHeight * k;
  c.drawImage(v, R.x + (R.w - vw) / 2, R.y + (R.h - vh) / 2, vw, vh);
  c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(60,0,0,0.42)'; c.fillRect(0, 0, W, H);   // (a touch of the title's red, so the letters still pop)
  c.globalCompositeOperation = 'source-over';
  sctx.drawImage(cv, 0, 0, W, H);
  for (const [s, x, y, z, f, o] of words) titleLetters(sctx, s, x, y, z, f, { ...big(o), phase: 'face' });
}
function drawCGTitle() {
  const PM = '"Permanent Marker", cursive';
  titleWithFootage([['Doodle', W / 2 - 230, 120, 70, PM, { tilt: -0.1, rot: 0.18, vary: 0.25, bounce: 0.12, boil: 0.5, shadow: '#5a0a0a', seed: 3, outline: 0.18 }],
                    ['BROTHERS', W / 2 + 10, 262, 158, PM, { tilt: -0.04, rot: 0.14, vary: 0.22, bounce: 0.1, boil: 0.6, shadow: '#5a0a0a', seed: 7, squeeze: 0.86 }]]);
}

// ---- PIXEL (drawn tiny, then blown up with hard edges) ----
const PXW = 320, PXH = 180, pxCv = document.createElement('canvas'); pxCv.width = PXW; pxCv.height = PXH;
const pxc = pxCv.getContext('2d');
const PX_FONT = '"Press Start 2P", monospace';
function drawPXBackground() {
  pxc.imageSmoothingEnabled = false;
  pxc.fillStyle = '#0d0b1a'; pxc.fillRect(0, 0, PXW, PXH);
  for (let k = 0; k < 70; k++) {                                   // starfield drifting left
    const x = Math.floor(((hash(k) * PXW - menuTime * (6 + 14 * hash(k + 3))) % PXW + PXW) % PXW), y = Math.floor(hash(k + 9) * 100);
    pxc.fillStyle = Math.floor(menuTime * 3 + k) % 7 === 0 ? '#ffffff' : k % 4 ? '#5a5a8a' : '#a8a8ff'; pxc.fillRect(x, y, 1, 1);
  }
  pxc.fillStyle = '#ff5ac8'; pxc.fillRect(0, 108, PXW, 1);         // the horizon + a synthwave grid scrolling toward you
  pxc.fillStyle = '#1a0f2e'; pxc.fillRect(0, 109, PXW, PXH - 109);
  pxc.fillStyle = '#7a2fa8';
  for (let i = -10; i <= 10; i++) { pxc.beginPath(); pxc.moveTo(PXW / 2 + i * 6, 109); pxc.lineTo(PXW / 2 + i * 60, PXH); pxc.lineWidth = 1; pxc.strokeStyle = '#5a2088'; pxc.stroke(); }
  for (let k = 0; k < 7; k++) { const u = ((k + (menuTime * 0.8) % 1) / 7), y = Math.floor(109 + (PXH - 109) * u * u); pxc.fillRect(0, y, PXW, 1); }
  pxc.fillStyle = '#ff8a3c'; pxc.beginPath(); pxc.arc(PXW / 2, 108, 26, Math.PI, 0); pxc.fill();   // a pixel sun setting
  pxc.fillStyle = '#1a0f2e'; for (let k = 0; k < 4; k++) pxc.fillRect(PXW / 2 - 27, 92 + k * 4, 54, 1 + (k > 1 ? 1 : 0));
}
function pxText(str, x, y, size, color, align = 'center', shadow = '#2a1040') {
  pxc.font = `${size}px ${PX_FONT}`; pxc.textAlign = align;
  if (shadow) { pxc.fillStyle = shadow; pxc.fillText(str, x + 1, y + 1); }
  pxc.fillStyle = color; pxc.fillText(str, x, y);
}
function blitPX() {
  sctx.save(); sctx.imageSmoothingEnabled = false; sctx.drawImage(pxCv, 0, 0, W, H); sctx.restore();
  sctx.fillStyle = 'rgba(0,0,0,0.22)'; for (let y = 0; y < H; y += 4) sctx.fillRect(0, y, W, 2);   // CRT scanlines
}
function drawHomePX() {
  withMenuDrawing(() => {
    titleStill(() => {                                              // (still: the scenery, logo and cast - see TITLE_STILL)
    drawPXBackground();
    // title: each letter cycling through arcade colours, bobbing a pixel or two
    const word = 'DOODLE BROS', cols = ['#ff3a5a', '#ff8a3c', '#ffd23f', '#5fe07a', '#3ac8ff', '#a87aff'];
    pxc.font = `22px ${PX_FONT}`; pxc.textAlign = 'left';
    let x = Math.floor(PXW / 2 - word.length * 22 / 2);
    [...word].forEach((c, i) => {
      const y = 50 + Math.round(Math.sin(menuTime * 4 + i * 0.6) * 2);
      pxc.fillStyle = '#000000'; pxc.fillText(c, x + 2, y + 2);
      pxc.fillStyle = '#ffffff'; pxc.fillText(c, x - 1, y - 1);
      pxc.fillStyle = cols[(i + Math.floor(menuTime * 3)) % cols.length]; pxc.fillText(c, x, y);
      x += 22;
    });
    // little pixel fighters in the corners (drawn small onto the low-res canvas)
    const keep = ctx; ctx = pxc;
    pxc.save(); pxc.scale(PXW / W, PXH / H); drawTitleCast('pixel'); pxc.restore();   // (the whole cast, shrunk onto the pixel canvas)
    ctx = keep;
    });
    if (home.phase === 'title') { if (Math.floor(menuTime * 2.5) % 2 === 0) pxText('PRESS START', PXW / 2, 120, 8, '#ffffff'); }
    else homeItems().forEach((it, k) => {
      const r = homeItemRect(k), on = home.sel === k, y = Math.round((r.y + 34) / 4);
      if (on) { pxc.fillStyle = '#ff5ac8'; pxc.fillRect(Math.round(r.x / 4) + 4, y - 9, Math.round(r.w / 4) - 8, 12); }
      pxText((on && Math.floor(menuTime * 4) % 2 ? '> ' : '  ') + it, PXW / 2, y, 8, on ? '#ffffff' : '#a8a8ff', 'center', on ? '#5a1048' : '#000000');
    });
    pxText('v' + ((window.appInfo && window.appInfo.version) || 'dev'), PXW - 4, PXH - 4, 5, '#5a5a8a', 'right', null);
    blitPX();
  });
}

// ---- OPTIONS in the Combat Gods / Pixel looks (same rows, same places, so the controls work the same) ----
function drawOptionsThemed(th) {
  withMenuDrawing(() => {
    const px = th === 'pixel';
    if (px) { drawPXBackground(); pxText('OPTIONS', 40, 34, 16, '#ffd23f', 'left'); blitPX(); }
    else {
      drawCGBackground();
      cgSlash(110, 44, 520, 96, 'rgba(200,30,30,0.9)', 2);
      sctx.save(); sctx.translate(170, 118); sctx.transform(1, 0, -0.18, 1, 0, 0);
      sctx.font = `76px ${CG_FONT}`; sctx.textAlign = 'left'; sctx.fillStyle = '#000'; sctx.fillText('OPTIONS', 6, 6); sctx.fillStyle = '#ffffff'; sctx.fillText('OPTIONS', 0, 0);
      sctx.restore();
    }
    const font = px ? (s => `${Math.round(s * 0.45)}px ${PX_FONT}`) : (s => `${s}px ${CG_FONT}`);
    const ink = px ? '#ffffff' : '#ffffff', dim = px ? '#a8a8ff' : '#c9bfc4';
    OPT_ROWS.forEach((row, r) => {
      const y = optRowY(r), on = opt.row === r;
      if (on) { if (px) { sctx.fillStyle = 'rgba(255,90,200,0.35)'; sctx.fillRect(150, y - 38, 1000, 58); } else slantRect(150, y - 38, 1000, 58, 20, 'rgba(214,42,34,0.75)'); }
      sctx.font = font(34); sctx.textAlign = 'left'; sctx.fillStyle = on ? ink : dim;
      sctx.fillText(OPT_LABEL[row], 170, y + 4);
      if (['master', 'music', 'sfx'].includes(row)) {
        const s = optSlider(r), v = settings[row];
        if (px) {                                                   // chunky segmented blocks
          const n = 20, bw = s.w / n;
          for (let i = 0; i < n; i++) { sctx.fillStyle = i < Math.round(v * n) ? ['#5fe07a', '#ffd23f', '#ff5ac8'][r] : '#2a2048'; sctx.fillRect(s.x + i * bw + 2, s.y + 6, bw - 4, s.h - 12); }
        } else {
          slantRect(s.x, s.y + 8, s.w, s.h - 16, 10, 'rgba(0,0,0,0.6)');
          slantRect(s.x, s.y + 8, Math.max(12, s.w * v), s.h - 16, 10, on ? '#ffd23f' : '#d62a22');
          sctx.fillStyle = '#ffffff'; sctx.fillRect(s.x + s.w * v - 3, s.y + 2, 6, s.h - 4);
        }
        sctx.font = font(30); sctx.fillStyle = ink; sctx.textAlign = 'left';
        sctx.fillText(Math.round(v * 100) + '%', s.x + s.w + 30, y + 4);
      } else if (row !== 'back') {
        sctx.font = font(34); sctx.textAlign = 'center'; sctx.fillStyle = ink;
        sctx.fillText('<   ' + optValue(row) + '   >', 780, y + 4);
      }
    });
    sctx.font = font(20); sctx.textAlign = 'center'; sctx.fillStyle = dim;
    sctx.fillText('LEFT / RIGHT OR DRAG TO CHANGE  -  SAVED  -  B / ESC = BACK', W / 2, H - 28);
  });
}

// ---------------- RESULTS (after a stock match) ----------------
// TWO PAGES: the WINNER screen (the winner in the spotlight + everyone's standings, 1st to last - built to fit 8 players),
// then A / ENTER for the KO LOG (one card per player: how many they knocked out and WHO, their falls and self-KOs).
// A / ENTER again (or B / ESC from either page) = back to the character select.
function resultsUpdate(dt) {
  const devs = menuDevices(dt), R = results;
  R.pageT = (R.pageT || 0) + dt;
  const go = devs.some(d => d.tap.ok || d.tap.start) || mouse.click, back = devs.some(d => d.tap.back);
  if (menuTime > 0.6 && R.pageT > 0.25 && (go || back)) {
    if (go && !R.page) { R.page = 1; R.pageT = 0; menuSfx('move'); }
    else { results = null; backToSelect(); menuSfx('pick'); if (netplay) netBackToLobby(); }   // (online: back to the online lobby)
  }
  mouse.click = mouse.right = mouse.moved = false;
}
// everyone, best first: the winner(s), then stocks left, then KOs, then fewest falls
const resultsOrder = R => R.rows.map((r, i) => ({ ...r, idx: i })).sort((a, b) => (b.won - a.won) || (b.stocks - a.stocks) || ((b.kills || 0) - (a.kills || 0)) || (a.falls - b.falls));
const placeName = n => n + (n === 1 ? 'ST' : n === 2 ? 'ND' : n === 3 ? 'RD' : 'TH');
function resultsWho(R, vi) {                                         // (a victim's name: the character - plus the player when two share it)
  const v = R.rows[vi]; if (!v) return '?';
  return (R.rows.some(o => o !== v && o.char === v.char) ? v.name + ' ' : '') + charName(v.char);
}
function drawResults() {
  withMenuDrawing(() => {
    drawMenuBackground();
    const R = results;
    if (R.page) return drawKoLog(R);
    const win = R.winner >= 0 ? R.rows[R.winner] : null, teamWin = R.team !== null && R.team !== undefined;
    slantRect(-20, 30, 720, 70, 26, '#a8261e');
    text(teamWin ? TEAM_COLORS[R.team].name + ' TEAM WINS!' : win ? win.name + ' WINS!' : R.draw ? 'DRAW!' : 'NO CONTEST', 32, 80, 30, '#ffffff');
    if (win) {                                                       // the winner, in the spotlight
      const g = sctx.createRadialGradient(330, 440, 20, 330, 440, 260);
      g.addColorStop(0, 'rgba(255,210,63,0.35)'); g.addColorStop(1, 'rgba(255,210,63,0)');
      sctx.fillStyle = g; sctx.fillRect(60, 160, 540, 520);
      drawPortrait(win.char, 330, 600, 3.0, win.color, menuTime, 1, win.alt || 0);
      text(charName(win.char), 330, 650, 26, '#ffffff', 'center');
      if (CHAR_INFO[win.char]) text(CHAR_INFO[win.char].title, 330, 676, 9, '#ffd23f', 'center', false);
    }
    // STANDINGS: one clean row each, sized so 2 to 8 players all fit
    const rows = resultsOrder(R), n = rows.length, top = 132, bottom = 650;
    const rowH = Math.min(104, (bottom - top) / n), boxH = rowH - 10, big = rowH > 80, x = 680, w = 560;
    text('STANDINGS', x + 4, top - 12, 11, '#ffd23f', 'left', false);
    rows.forEach((r, k) => {
      const y = top + Math.max(0, (bottom - top - n * rowH) * 0.4) + k * rowH, mid = y + boxH / 2;   // (a few players: centred down the page)
      slantRect(x - 3, y - 3, w + 6, boxH + 6, 12, '#0e0c0c');
      slantRect(x, y, w, boxH, 10, r.won ? '#5e4a12' : k % 2 ? '#221d1b' : '#2a2422');
      text(placeName(k + 1), x + 34, mid + (big ? 8 : 6), big ? 20 : 14, r.won ? '#ffd23f' : '#b4b4bb', 'center');
      sctx.fillStyle = r.color; sctx.fillRect(x + 66, y + 8, 8, boxH - 16);
      text(r.name, x + 86, mid - (big ? 6 : 2), big ? 15 : 12, '#ffffff', 'left', false);
      text(charName(r.char), x + 86, mid + (big ? 16 : 12), big ? 10 : 8, '#ffd23f', 'left', false);
      // stocks left: a pip each
      const pips = Math.min(r.stocks, 6), px = x + 300;
      for (let i = 0; i < pips; i++) { sctx.fillStyle = r.color; sctx.beginPath(); sctx.arc(px + i * 13, mid - (big ? 8 : 5), 5, 0, Math.PI * 2); sctx.fill(); }
      if (r.stocks > 6) text('+' + (r.stocks - 6), px + 6 * 13 + 2, mid - (big ? 4 : 2), 9, '#ffffff', 'left', false);
      if (!r.stocks) text('OUT', px - 5, mid - (big ? 3 : 1), 9, '#8a8a92', 'left', false);
      text('STOCKS', px - 5, mid + (big ? 16 : 12), 8, '#8a8a92', 'left', false);
      text(String(r.kills || 0), x + 438, mid + (big ? 2 : 1), big ? 20 : 14, '#ff9a6a', 'center');
      text('KOS', x + 438, mid + (big ? 18 : 13), 8, '#8a8a92', 'center', false);
      text(String(r.falls), x + 512, mid + (big ? 2 : 1), big ? 20 : 14, '#b4b4bb', 'center');
      text('FALLS', x + 512, mid + (big ? 18 : 13), 8, '#8a8a92', 'center', false);
    });
    if (menuTime > 0.6 && Math.floor(menuTime * 2) % 2 === 0) text('A / ENTER: KO LOG      B / ESC: CONTINUE', 960, 684, 10, '#fff3a8', 'center', false);
  });
}
// PAGE 2: the KO LOG - a card for each player (in standings order): their KOs, and who - with how many times - then falls / self-KOs
function drawKoLog(R) {
  slantRect(-20, 30, 520, 70, 26, '#a8261e');
  text('KO LOG', 32, 80, 30, '#ffffff');
  const rows = resultsOrder(R), n = rows.length, cols = n > 4 ? 2 : 1, perCol = Math.ceil(n / cols);
  const top = 128, bottom = 650, gap = 14, cw = cols === 2 ? 590 : 900, x0 = cols === 2 ? 40 : (W - cw) / 2;
  const ch = Math.min(150, (bottom - top - (perCol - 1) * gap) / perCol);
  rows.forEach((r, k) => {
    const c = Math.floor(k / perCol), rr = k % perCol, x = x0 + c * (cw + 20), y = top + Math.max(0, (bottom - top - perCol * (ch + gap)) * 0.4) + rr * (ch + gap);
    slantRect(x - 3, y - 3, cw + 6, ch + 6, 12, '#0e0c0c');
    slantRect(x, y, cw, ch, 10, r.won ? '#4e3e10' : '#26211f');
    sctx.fillStyle = r.color; sctx.fillRect(x + 12, y + 10, 8, ch - 20);
    text(r.name, x + 32, y + 26, 14, '#ffffff', 'left', false);
    text(charName(r.char), x + 32 + Math.min(150, r.name.length * 13 + 14), y + 26, 10, '#ffd23f', 'left', false);
    text('KOS ' + (r.kills || 0), x + cw - 18, y + 26, 14, '#ff9a6a', 'right', false);
    // who they knocked out: little chips, wrapping onto the next line
    const list = Object.entries(r.killsOn || {}).filter(([, m]) => m > 0).sort((a, b) => b[1] - a[1]);
    let cx = x + 32, cy = y + 40;
    const chipH = 20, lineH = 24, maxY = y + ch - 30;
    if (!list.length) text('NO KOS', cx, cy + 14, 9, '#8a8a92', 'left', false);
    for (const [vi, m] of list) {
      const v = R.rows[+vi], label = resultsWho(R, +vi) + (m > 1 ? '  x' + m : ''), cwid = label.length * 8 + 22;
      if (cx + cwid > x + cw - 14) { cx = x + 32; cy += lineH; }
      if (cy > maxY) { text('...', cx, cy + 14, 9, '#ffd0b0', 'left', false); break; }
      sctx.fillStyle = '#3a302c'; sctx.fillRect(cx, cy, cwid, chipH);
      sctx.fillStyle = v ? v.color : '#888'; sctx.fillRect(cx, cy, 5, chipH);
      text(label, cx + 11, cy + 14, 9, '#ffd0b0', 'left', false);
      cx += cwid + 8;
    }
    text('FALLS ' + r.falls + '      SELF-KOS ' + (r.sds || 0), x + 32, y + ch - 10, 9, '#b4b4bb', 'left', false);
  });
  if (menuTime > 0.6 && Math.floor(menuTime * 2) % 2 === 0) text('A / ENTER / B / ESC: CONTINUE', 960, 684, 10, '#fff3a8', 'center', false);
}

// ---------------- PAUSE (ESC / MENU button during a fight) ----------------
const PAUSE_ITEMS = ['RESUME', 'CHARACTER SELECT', 'MAIN MENU', 'CONTROLS', 'CLEAN MODE', 'TURBO'];
const pauseBackHold = {};
function pauseUpdate(devs) {
  for (const d of devs) {
    // HOLD BACK on the pause menu: straight to the home screen
    // BACK acts when it's LET GO: a quick press = resume, HOLD it = straight to the home screen (the press that opened the
    // menu doesn't count - see the pause toggle)
    const hb = pauseBackHold[d.dev] || 0;
    if (d.backHeld) { if (hb >= 0) { pauseBackHold[d.dev] = hb + 1 / 60; if (hb + 1 / 60 >= 0.55) { pauseBackHold[d.dev] = -1; pauseSel = PAUSE_ITEMS.indexOf('MAIN MENU'); pauseChoose(); return; } } }
    else { pauseBackHold[d.dev] = 0; if (hb > 0) { paused = false; return; } }
    if (d.tap.up) { pauseSel = (pauseSel + PAUSE_ITEMS.length - 1) % PAUSE_ITEMS.length; menuSfx('move'); }
    if (d.tap.down) { pauseSel = (pauseSel + 1) % PAUSE_ITEMS.length; menuSfx('move'); }
    if (d.tap.ok || d.tap.start) { pauseChoose(); return; }
  }
  for (let k = 0; k < PAUSE_ITEMS.length; k++) {
    const r = { x: W / 2 - 200, y: 270 + k * 55 - 30, w: 400, h: 44 };
    if ((mouse.moved || mouse.click) && inRect(mouse, r)) pauseSel = k;
  }
  if (mouse.click) pauseChoose();
  mouse.click = mouse.right = mouse.moved = false;
}
function pauseChoose() {
  const item = PAUSE_ITEMS[pauseSel];
  if (item === 'RESUME') paused = false;
  else if (item === 'CHARACTER SELECT') backToSelect();
  else if (item === 'MAIN MENU') { const arc = (arcade && arcade.active) || (hb && hb.active) || (chess && chess.active); backToSelect(); if (!arc) goHome(); }   // (straight back to the home screen)
  else if (item === 'TURBO') { setTurbo(!turbo); return; }
  else if (item === 'CLEAN MODE') { setCleanMode(!gameOptions.cleanHud); menuSfx('pick'); return; }
  else { paused = false; openControls('pause'); }
  menuSfx('pick');
}
function drawPause() {
  withMenuDrawing(() => {
    sctx.fillStyle = 'rgba(10,8,8,0.72)'; sctx.fillRect(-OX, -OY, SW, SH);
    slantRect(W / 2 - 260, 150, 520, 70, 26, '#a8261e');
    text('PAUSED', W / 2, 198, 30, '#ffffff', 'center');
    PAUSE_ITEMS.forEach((it, k) => {
      const y = 270 + k * 55, sel = pauseSel === k;
      slantRect(W / 2 - 200, y - 30, 400, 44, 14, sel ? '#ffd23f' : 'rgba(255,255,255,0.08)');
      const label = it === 'TURBO' ? 'TURBO: ' + (turbo ? 'ON (x' + TURBO_SPEED + ' SPEED)' : 'OFF')
                  : it === 'CLEAN MODE' ? 'CLEAN MODE: ' + (gameOptions.cleanHud ? 'ON' : 'OFF') : it;
      text(label, W / 2, y, 14, sel ? '#0e0c0c' : '#ffffff', 'center', !sel);
    });
    text('ESC / MENU BUTTON = RESUME', W / 2, 560, 8, '#8f8f98', 'center', false);
  });
}

