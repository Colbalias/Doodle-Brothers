// =====================================================================
//  TAG TEAM ARCADE (ARCADE > press T / SELECT, or click the MODE button)
//  You and a PARTNER against a bracket of 32 random tag teams, everyone in the ring at once (2v2). Win five in a row for the belt,
//  then the BONUS ROUND: COLBALIAS and BROLY together. The partner's a friend ONLINE, somebody on the couch, or a CPU.
//  - STARS: the same ones as solo arcade. Everybody who played gets the star for THEIR OWN fighter, on their own computer.
//  - ONLINE: the host runs the bracket. It travels with the room's options (opts.tag - see syncFromPlayers in net.js), so the friend's
//    screen just shows the host's. A friend can drop in between matches (they take over the CPU partner), and if they
//    drop out the CPU takes over and that match is played again.
//  The bracket is solo arcade's with the first column left out: rounds go from 1 (ROUND OF 32) to ARCADE_FINAL, then ARCADE_BONUS.
// =====================================================================
const TAG_X = [440, 300, 840, 980];                               // where they start: your team on the left, theirs on the right
const TAG_MODE_RECT = { x: 24, y: 26, w: 214, h: 46 }, TAG_NET_RECT = { x: W - 238, y: 26, w: 214, h: 46 };
const tagCardRect = k => ({ x: k ? W / 2 + 20 : W / 2 - 380, y: 128, w: 360, h: 312 });

// BROLY: Hunter's body and moves, LEGENDARY 3 from the first second to the last - in his own clothes (see hunter() in 46-roster-looks-3d.js)
CHAR_INFO.BROLY = { title: 'THE LEGENDARY', a: '#2f8a2a', b: '#071a08', name: 'BROLY' };
const BROLY_LOOK = altLooks.BROLY = { ...CHARACTERS.HUNTER.look, body: '#cf9468', broly: true, transformAura: '#4dff6a' };   // (in altLooks: never copied by a rollback)
const BROLY_CARD = { ...BROLY_LOOK, longHair: HUNTER_FORMS[3].hair, maneLen: HUNTER_FORMS[3].mane, formShown: 3 };           // (the same, for the menus)

const tagOn = () => !!(arcade && arcade.tag);
const tagHostRoom = () => tagOn() && !arcade.guest && !!(netplay && netplay.inRoom && netplay.role === 'host');
const tagSeat2 = () => tagHostRoom() && netplay.slots[1].kind === 'human' && netplay.slots[1].owner !== 0 ? netplay.slots[1] : null;   // the friend's seat (once somebody's in it)
const tagMsg = str => { selMsg = { text: str, t: 3.5 }; };
const tagNames = t => t.map(charName).join(' + ');
const tagColten = (c, cpu) => c !== 'COLTEN' ? { gun: undefined, melee: undefined } : cpu ? arcadeCpuKit() : { ...arcadeKit };
let tagPlayed = 0, tagPaid = 0;                                   // (online: the run this computer last fought in / was last paid for)

function tagToggle(A, dev) {
  A.tag = !A.tag; A.dev = dev || 'keyboard'; A.dev2 = null; A.who = 0; A.t = 0;
  if (A.mateSel === undefined) A.mateSel = (A.sel + 1) % arcadePicks().length;
  menuSfx('go');
}
// 32 TEAMS drawn at random. Nobody's teamed with themselves, everyone turns up about as often, and the five teams you'll meet
// share no fighters. Like solo arcade, the background matches are settled at the draw so those five come through to you.
function tagNewBracket(A) {
  const foes = arcadePicks().filter(c => c !== 'COLBALIAS'), rnd = n => Math.floor(realRandom() * n), N = ARCADE_SIZE / 2;
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  let bag = []; const pull = not => { if (bag.length < 2) bag = shuffle(foes.slice()).concat(bag); let k = bag.length - 1; while (k > 0 && bag[k] === not) k--; return bag.splice(k, 1)[0]; };
  const team = () => { const c = pull(null); return { c, c2: pull(c), me: false }; };
  const slot = rnd(N), field = Array.from({ length: N }, (_, i) => i === slot ? { c: A.team[0], c2: A.team[1], me: true } : team());
  const pick = []; for (let r = 1; r < ARCADE_FINAL; r++) pick[r] = Array.from({ length: N >> r }, () => rnd(2));
  const order = shuffle(foes.slice());
  for (let r = 1; r <= ARCADE_FINAL; r++) {                       // round r's opponent comes out of the block of 2^(r-1) slots next to yours
    const b = r - 1, t = (((slot >> b) ^ 1) << b) + rnd(1 << b);
    field[t] = { c: order[(b * 2) % order.length], c2: order[(b * 2 + 1) % order.length], me: false };
    for (let q = 1; q < r; q++) pick[q][t >> q] = (t >> (q - 1)) & 1;
  }
  A.br = { rounds: [null, field], pick };
  A.round = 1; A.run = 1 + rnd(1e9); A.bonusLost = false; A.lostTo = null; A.following = null; A.stars = []; A.payout = 0;
}
function tagFoes(A) {
  if (A.round >= ARCADE_BONUS) return ['COLBALIAS', 'BROLY'];
  const e = A.br.rounds[A.round][arcadeMeIdx(A, A.round) ^ 1]; return [e.c, e.c2];
}
function tagBegin(A, dev) {
  const seat = tagSeat2(), picks = arcadePicks();
  if (seat && !(seat.build && seat.char)) { tagMsg('YOUR FRIEND IS STILL CONNECTING...'); menuSfx('back'); return; }
  A.dev = dev; if (!A.saved) arcadeSave();
  A.team = [picks[A.sel], seat ? seat.char : picks[A.mateSel]]; A.active = true;
  arcadeNewBracket(A); A.phase = 'vs'; A.t = 0; menuSfx('go');
}
function tagToPick(A) { A.phase = 'pick'; A.active = false; A.br = null; A.t = 0; }
// (hosting: seat 1 = you, seat 2 = left open for the friend, everybody else out)
function tagSeats(A) {
  const c = A.active ? A.team[0] : arcadePicks()[A.sel];
  Object.assign(players[0], { off: false, cpu: false, remote: false, dev: A.dev || 'keyboard', char: c, team: 0, ...tagColten(c) });
  for (let i = 1; i < players.length; i++) if (!players[i].remote) players[i].off = true;
  gameOptions.stocks = ARCADE_STOCKS; gameOptions.teams = true; netTurbo = false;
}
function tagStartRound() {
  const A = arcade, seat = tagSeat2(), foes = tagFoes(A), boss = A.round >= ARCADE_BONUS, level = 'AI ' + ARCADE_DIFFS[A.diff];
  if (seat && !seat.build) { tagMsg('YOUR FRIEND IS STILL CONNECTING...'); menuSfx('back'); return; }
  const cpu = (c, team) => ({ off: false, cpu: true, remote: false, dev: null, char: c, level, team, name: 'CPU', alt: 0, ...tagColten(c, true) });
  Object.assign(players[0], A.watch ? cpu(A.team[0], 0) : { off: false, cpu: false, remote: false, dev: A.dev, char: A.team[0], team: 0, name: 'YOU', ...tagColten(A.team[0]) });
  if (seat) Object.assign(players[1], { char: A.team[1], team: 0 });
  else Object.assign(players[1], A.dev2 ? { off: false, cpu: false, remote: false, dev: A.dev2, char: A.team[1], team: 0, name: 'P2', ...tagColten(A.team[1]) } : cpu(A.team[1], 0));
  foes.forEach((c, k) => Object.assign(players[2 + k], cpu(c === 'BROLY' ? 'HUNTER' : c, 1)));
  for (let i = 4; i < players.length; i++) players[i].off = true;
  for (let i = 1; i < 4; i++) {                                   // the same fighter twice: never in the same skin
    const p = players[i], used = players.slice(0, i).filter(q => q.char === p.char).map(q => q.alt || 0);
    if (used.includes(p.alt || 0)) { const free = [...Array(altList(p.char).length + 1).keys()].filter(k => !used.includes(k)); if (free.length) p.alt = free[Math.floor(realRandom() * free.length)]; }
  }
  gameOptions.stage = arcadeStage(A, boss); gameOptions.stocks = ARCADE_STOCKS; gameOptions.teams = true; watchMode = !!A.watch;
  if (seat) { sbNet.startTag(gameOptions.stage); return; }        // (net.js dresses them on both computers: see tagDress)
  startMatch(); tagDress(A);
}
// what a tag match needs on top of a normal 2v2. ONLINE this runs on BOTH computers, from the host's word (s = opts.tag)
function tagDress(s) {
  if (arcade) arcade.active = true;
  tagPlayed = s.run;
  fighters.slice(0, 4).forEach((f, i) => { f.startX = TAG_X[i]; resetFighter(f, false); });
  if (s.round < ARCADE_BONUS) return;
  Object.assign(ARCADE_BOSS, ARCADE_BOSS_DIFF[ARCADE_DIFFS[s.diff]] || ARCADE_BOSS_DIFF.HARD);
  for (const b of fighters.slice(2, 4)) {
    b.arcadeBoss = true; b.name = 'BOSS'; b.cpuLevel = 'AI ' + ARCADE_BOSS.ai; b.stocks += ARCADE_BOSS.stocks;
    b.stats = { ...b.stats, runSpeed: b.stats.runSpeed * ARCADE_BOSS.speed, airSpeed: b.stats.airSpeed * ARCADE_BOSS.speed };
  }
  Object.assign(fighters[3], { broly: true, look: BROLY_LOOK, hForm: 3, rage: HUNTER_RAGE.max, l2Seen: true, color: '#4dc83a' });
}
// the stars and the money - for whoever played on THIS computer
function tagReward(A, chars) {
  const dn = ARCADE_DIFFS[A.diff], won = !A.bonusLost;
  A.stars = [...new Set(chars)].map(c => ({ c, star: earnArcadeStar(dn, c), boss: won && earnBossStar(dn, c) }));
  A.payout = arcadePayout(A.diff, won); walletAdd(A.payout);
}
function tagClean() { removeAllMinions(); matchOver = null; paused = false; for (let i = 1; i < players.length; i++) if (!players[i].remote) players[i].off = true; scene = 'arcade'; arcade.t = 0; }
function tagMatchOver(won) {
  const A = arcade; tagClean();
  if (A.guest) { const N = netplay; netBackToLobby(); if (N) tagApply(N.opts.tag); return; }   // (what happens next is the host's word)
  if (A.round >= ARCADE_BONUS) {
    A.bonusLost = !won; A.phase = 'win'; menuSfx(won ? 'go' : 'back');
    if (!A.watch) tagReward(A, A.dev2 ? A.team : [A.team[0]]);
  } else if (!won && A.watch) {                                   // WATCHING: follow whoever beat them
    const R = A.br.rounds[A.round], i = arcadeMeIdx(A, A.round), w = R[i ^ 1];
    R[i].me = false; w.me = true; A.team = [w.c, w.c2]; A.following = w.c; arcadeAdvance(A); A.round++; menuSfx('go');
  } else if (!won) { A.lostTo = tagFoes(A); A.phase = 'lose'; menuSfx('back'); }
  else { arcadeAdvance(A); A.round++; menuSfx('go'); }
  if (netActive()) netBackToLobby();
}
// ONLINE, the match was stopped (somebody left, or the host pressed ESC twice): back to the VS screen, same round
function tagAborted() { if (!tagOn()) return false; tagClean(); return true; }
// a friend's room is gone (or they left it): back to a tag arcade of their own
function tagLost() {
  if (!tagOn() || !arcade.guest) return false;
  const sel = arcade.sel; removeAllMinions(); matchOver = null; paused = false;
  openArcade(); arcade.sel = sel; tagToggle(arcade); return true;
}
// a controller nobody's using, pressed mid-fight: it takes over the CPU PARTNER (never one of the opponents)
function tagClaim(dev) {
  const f = fighters[1], A = arcade;
  if (netplay || A.watch || A.dev2 || !f || f.controller !== 'dummy') return;
  f.controller = dev; f.cpuLevel = null; f.name = 'P2'; f.binds = profileOf(players[1].profile); A.dev2 = dev; Object.assign(players[1], { cpu: false, dev, name: 'P2' });
  if (padPrev[+dev.slice(3)]) padPrev[+dev.slice(3)].prev = {};
  hudToast = { text: 'P2 JOINED IN AS ' + charName(f.char), t: 2.5 }; menuSfx('pick');
}

// ---------------- ONLINE: the host's tournament, packed small, and unpacked on the friend's side ----------------
function tagNetState() {
  if (!tagOn() || arcade.guest) return null;
  const A = arcade, R = A.br && A.br.rounds;
  return { phase: A.phase, round: A.round, diff: A.diff, run: A.run || 0, active: A.active, team: A.team || null, lost: !!A.bonusLost, lostTo: A.lostTo || null, rules: arcadeRules,
           br: R ? { f: R[1].map(e => [e.c, e.c2, e.me ? 1 : 0]), w: R.slice(2).map((L, k) => L.map((e, j) => R[k + 1][j * 2] === e ? 0 : 1)) } : null };
}
function tagApply(s) {
  if (!s || !netplay || netplay.role !== 'guest') return;
  if (!tagOn() || !arcade.guest) {
    if (arcade) arcadeRestore();
    openArcade(); Object.assign(arcade, { tag: true, guest: true, mateSel: 0, who: 0 }); arcade.sel = 1 % arcadePicks().length;
    if (s.active && s.team) tagMsg("YOU'RE IN - YOU TAKE OVER AS " + charName(s.team[1]));
  }
  const A = arcade; if (scene !== 'arcade') scene = 'arcade';
  if (A.phase !== s.phase || A.round !== s.round || A.run !== s.run) { A.t = 0; menuSfx('go'); }
  Object.assign(A, { phase: s.phase, round: s.round, diff: s.diff, run: s.run, active: s.active, team: s.team, bonusLost: s.lost, lostTo: s.lostTo, rules: s.rules, br: null });
  if (s.br) {
    const R = [null, s.br.f.map(([c, c2, me]) => ({ c, c2, me: !!me }))];
    for (const w of s.br.w) { const P = R[R.length - 1]; R.push(w.map((k, j) => P[j * 2 + k])); }
    A.br = { rounds: R };
  }
  if (A.phase === 'win' && tagPaid !== A.run) { tagPaid = A.run; A.stars = []; A.payout = 0; if (tagPlayed === A.run) tagReward(A, [A.team[1]]); }   // (only if they fought in this run)
}
// HOST A ROOM pressed while in tag arcade: the room is this tournament
function tagHost() {
  if (!tagOn() || arcade.guest) return false;
  const A = arcade; if (!A.saved) arcadeSave();
  A.dev2 = null; A.watch = false; A.who = 0; tagSeats(A); sbNet.host(); return true;
}
function tagLeaveMenus() { if (arcade) { arcadeRestore(); arcade = null; scene = 'select'; } }   // (joining a room from here: this arcade's put away)
function tagOnline() { menuSfx('pick'); if (netplay && netplay.inRoom) sbNet.invite(); else sbNet.ui.show('menu'); }

// ---------------- THE MENU ----------------
function tagUpdate(A, devs, dt) {
  const picks = arcadePicks(), n = picks.length, room = !!(netplay && netplay.inRoom), done = () => { mouse.click = mouse.right = mouse.moved = false; };
  if (selMsg && (selMsg.t -= dt) <= 0) selMsg = null;
  if (!(A.t >= A.seenT)) A.since = performance.now();            // (a new screen just came up. The real clock: A.t runs slow while the pictures load, and your press got ignored)
  A.seenT = A.t; const shown = (performance.now() - A.since) / 1000;
  if (A.guest && !netplay) { tagLost(); return done(); }
  if (window.sbNetOpen) return done();
  const kit = d => { if (d.dev === 'keyboard' ? tapped('KeyG') : d.tap.l1) cycleArcadeKit('gun'); if (d.dev === 'keyboard' ? tapped('KeyM') : d.tap.r1) cycleArcadeKit('melee'); };
  if (A.guest) {                                                  // THE FRIEND: picks a fighter - the rest is up to the host
    const seat = players[sbNet.mySeats()[0]];
    for (const d of devs) {
      if (seat && Object.values(d.tap).some(Boolean)) { seat.dev = d.dev; seat.off = false; }   // (whatever they're pressing is what they fight with)
      if ((d.tap.esc && shown > 0.4) || (d.tap.back && A.phase === 'pick')) { sbNet.leaveRoom(); tagLost(); tagMsg('YOU LEFT THE ROOM'); return done(); }
      if (A.phase !== 'pick') continue;
      if (d.tap.left) { A.sel = (A.sel + n - 1) % n; menuSfx('move'); }
      if (d.tap.right) { A.sel = (A.sel + 1) % n; menuSfx('move'); }
      if (picks[A.sel] === 'COLTEN') kit(d);
    }
    if (A.phase === 'pick') {
      if (mouse.click) { picks.forEach((c, k) => { if (inRect(mouse, arcadeTileRect(k))) { A.sel = k; menuSfx('move'); } }); if (picks[A.sel] === 'COLTEN') ['gun', 'melee'].forEach((s, k) => { if (inRect(mouse, arcadeKitRect(k))) cycleArcadeKit(s); }); }
      if (seat) Object.assign(seat, { char: picks[A.sel], alt: 0, team: 0, ...tagColten(picks[A.sel]) });
    }
    return done();
  }
  if (room) tagSeats(A);
  const cpuMate = !A.dev2 && !tagSeat2(); if (!cpuMate) A.who = 0;
  const step = k => { if (A.who) A.mateSel = (A.mateSel + n + k) % n; else A.sel = (A.sel + n + k) % n; menuSfx('move'); };
  const leave = () => { if (room) { sbNet.leaveRoom(); if (A.active) tagToPick(A); } else arcadeLeavePick(A); };
  const out = () => { if (room) { tagToPick(A); menuSfx('back'); } else arcadeQuit(); };
  const watch = () => { if (room || A.dev2) return; A.watch = !A.watch; menuSfx('move'); };
  for (const d of devs) {
    const go = d.tap.ok || d.tap.start, no = d.tap.back || d.tap.esc;
    if (A.phase === 'pick') {
      if (d.dev !== A.dev) {                                      // somebody else on the couch
        if (d.dev === A.dev2) { if (d.tap.left || d.tap.right) { A.mateSel = (A.mateSel + n + (d.tap.left ? -1 : 1)) % n; menuSfx('move'); } if (picks[A.mateSel] === 'COLTEN') kit(d); if (no) { A.dev2 = null; menuSfx('back'); } }
        else if (go) { if (room) tagMsg('ONLINE: YOUR PARTNER JOINS WITH THE ROOM CODE'); else if (!A.dev2) { A.dev2 = d.dev; A.watch = false; tagMsg('P2 IS IN - LEFT / RIGHT TO PICK'); } menuSfx('pick'); }
        continue;
      }
      const kb = d.dev === 'keyboard';
      if (d.tap.left) step(-1);
      if (d.tap.right) step(1);
      if (d.tap.up) { A.diff = Math.max(0, A.diff - 1); menuSfx('move'); }
      if (d.tap.down) { A.diff = Math.min(ARCADE_DIFFS.length - 1, A.diff + 1); menuSfx('move'); }
      if (d.tap.alt) watch();
      if (picks[A.sel] === 'COLTEN') kit(d);
      if (kb ? tapped('KeyU') : d.tap.turbo) toggleArcadeRules();
      if (cpuMate && (kb ? tapped('KeyC') : d.tap.l2)) { A.who ^= 1; menuSfx('move'); }
      if (kb ? tapped('KeyO') : d.tap.l3) { tagOnline(); return done(); }
      if ((kb ? tapped('KeyT') : d.tap.leave) && !room) { tagToggle(A, d.dev); return done(); }
      if (go) { tagBegin(A, d.dev); return done(); }
      if (no) { leave(); return done(); }
      continue;
    }
    if (d.dev !== A.dev && d.dev !== A.dev2) continue;
    if (A.phase === 'vs') { if (go && shown > 0.4) { arcadeStartRound(); return done(); } if (d.tap.esc && shown > 0.4) { out(); return done(); } }   // (not the same ESC that just stopped a match)
    else if (A.phase === 'lose') { if (go && shown > 0.6) { arcadeNewBracket(A); A.phase = 'vs'; A.t = 0; menuSfx('go'); return done(); } if (no) { out(); return done(); } }
    else if ((go || no) && shown > 1) { out(); return done(); }
  }
  if (A.phase === 'pick' && mouse.click) {
    if (inRect(mouse, TAG_MODE_RECT) && !room) { tagToggle(A); return done(); }
    if (inRect(mouse, TAG_NET_RECT)) { tagOnline(); return done(); }
    if (cpuMate) for (const k of [0, 1]) if (inRect(mouse, tagCardRect(k))) { A.who = k; menuSfx('move'); }
    for (let k = 0; k < n; k++) if (inRect(mouse, arcadeTileRect(k))) {
      if ((A.who ? A.mateSel : A.sel) === k) { tagBegin(A, A.dev); return done(); }
      if (A.who) A.mateSel = k; else A.sel = k; menuSfx('move');
    }
    ARCADE_DIFFS.forEach((_, k) => { if (inRect(mouse, arcadeDiffRect(k))) { A.diff = k; menuSfx('move'); } });
    if (inRect(mouse, ARCADE_WATCH_RECT)) watch();
    if (inRect(mouse, ARCADE_RULES_RECT)) toggleArcadeRules();
    if (picks[A.sel] === 'COLTEN') ['gun', 'melee'].forEach((s, k) => { if (inRect(mouse, arcadeKitRect(k))) cycleArcadeKit(s); });
  } else if (A.phase === 'pick' && mouse.right) leave();
  done();
}

// ---------------- DRAWING (called from drawArcade, with its brushes: D) ----------------
function tagButton(D, r, k, big, small, col) {
  if (D.sk) { sctx.fillStyle = 'rgba(255,224,40,0.35)'; sctx.fillRect(r.x, r.y, r.w, r.h); doodleRect(r.x, r.y, r.w, r.h, k, INK, 2); } else slantRect(r.x, r.y, r.w, r.h, 10, inRect(mouse, r) ? '#ffffff' : col);
  sctx.textAlign = 'center'; sctx.fillStyle = D.sk || inRect(mouse, r) ? INK : '#ffffff';
  fitFont(sctx, big, r.w - 28, 18, s => D.F(s, true)); sctx.fillText(big, r.x + r.w / 2, r.y + 23);
  sctx.font = D.F(11); sctx.fillText(small, r.x + r.w / 2, r.y + 39);
}
function tagFace(D, c, x, y, s, face) { const keep = sketch; if (D.sk) sketch = true; drawPortrait(c, x, y, s, D.sk ? INK : (lookFor(c, 0).body || '#fff'), menuTime, face); sketch = keep; }
function drawTagArcade(D) {
  const { F, ink, dim, accent, gold, sk, picks } = D, A = arcade, room = !!(netplay && netplay.inRoom), seat = tagSeat2(), blink = Math.sin(menuTime * 5) > 0;
  const line = (str, x, y, size, col, bold, maxW) => { sctx.textAlign = 'center'; if (maxW) fitFont(sctx, str, maxW, size, s => F(s, bold)); else sctx.font = F(size, bold); sctx.fillStyle = col; sctx.fillText(str, x, y); };
  const mine = A.guest ? 1 : 0, friendName = A.guest ? (netplay ? netplay.slots[0].name : '') : seat ? seat.name : '';
  const who = k => k === mine ? 'YOU' : A.guest || seat ? friendName : A.dev2 ? 'P2' : 'CPU PARTNER';
  if (A.phase === 'pick') {
    D.belt(W / 2, 52, 1.05);
    line('TAG TEAM: 32 random teams, 2 vs 2. Win 5 in a row for the belt - then COLBALIAS and BROLY want it, TOGETHER.', W / 2, 108, 15, dim);
    if (!room) tagButton(D, TAG_MODE_RECT, 71, 'MODE: TAG TEAM', 'T / SELECT = SOLO', '#1f6fd6');
    tagButton(D, TAG_NET_RECT, 72, room ? 'ROOM ' + netplay.code : 'PLAY ONLINE', A.guest ? "YOU'RE IN YOUR FRIEND'S ROOM" : room ? 'O / L3 = INVITE A FRIEND' : 'O / L3 = HOST OR JOIN', room ? '#2f8a2a' : '#7a2cc8');
    const theirs = A.guest ? (netplay && netplay.slots[0].char) : seat ? seat.char : picks[A.mateSel], team = A.guest ? [theirs, picks[A.sel]] : [picks[A.sel], theirs];
    for (const k of [0, 1]) {
      const r = tagCardRect(k), x = r.x + r.w / 2, c = team[k], on = !A.guest && !A.dev2 && !seat && A.who === k, tint = k ? '#1f6fd6' : '#d62a22';
      if (sk) doodleRect(r.x, r.y, r.w, r.h, 60 + k, INK, on ? 4 : 2);
      else { sctx.fillStyle = 'rgba(10,8,12,0.72)'; sctx.fillRect(r.x, r.y, r.w, r.h); sctx.fillStyle = tint; sctx.fillRect(r.x, r.y, r.w, 34); sctx.strokeStyle = on ? '#ffd23f' : 'rgba(255,255,255,0.25)'; sctx.lineWidth = on ? 4 : 1.5; sctx.strokeRect(r.x, r.y, r.w, r.h); }
      line(who(k), x, r.y + 25, 20, sk ? INK : '#ffffff', true, r.w - 20);
      if (c) { tagFace(D, c, x, r.y + 252, 1.7, k ? -1 : 1); line(charName(c), x, r.y + 276, 26, ink, true, r.w - 20); if (k === mine || (A.dev2 && k)) drawCharStars(c, x, r.y + 292, 7, sk, false); }
      else line('PICKING...', x, r.y + 160, 22, dim, true);
      if (k && !A.guest && !A.dev2 && !seat) line(room ? 'WAITING FOR A FRIEND  -  CODE ' + netplay.code : on ? 'PICKING FOR THE CPU' : 'C / L2 = CHANGE    -    P2: PRESS A TO JOIN', x, r.y + 303, 13, room && blink ? gold : dim, false, r.w - 20);
    }
    line('+', W / 2, 300, 40, accent, true);
    picks.forEach((c, k) => {
      const r = arcadeTileRect(k), a = team[0] === c, b = team[1] === c, on = a || b, bar = a ? '#d62a22' : '#1f6fd6';
      if (sk) { if (on) { sctx.fillStyle = 'rgba(255,224,40,0.75)'; sctx.fillRect(r.x, r.y, r.w, r.h); } doodleRect(r.x, r.y, r.w, r.h, k + 20, INK, on ? 3 : 1.5); }
      else { slantRect(r.x, r.y, r.w, r.h, 10, on ? bar : 'rgba(20,16,18,0.85)'); if (a && b) slantRect(r.x + r.w / 2, r.y, r.w / 2, r.h, 10, '#1f6fd6'); }
      line(charName(c), r.x + r.w / 2, r.y + 20, 13, on ? (sk ? INK : '#ffffff') : dim, true, r.w - 16); drawCharStars(c, r.x + r.w / 2, r.y + 33, 4, sk, false);
    });
    line('DIFFICULTY', W / 2, 568, 16, dim, true);
    const pc = team[mine] || picks[0];
    ARCADE_DIFFS.forEach((dn, k) => {
      const r = arcadeDiffRect(k), on = k === A.diff;
      if (sk) { if (on) { sctx.fillStyle = 'rgba(232,67,58,0.35)'; sctx.fillRect(r.x, r.y, r.w, r.h); } doodleRect(r.x, r.y, r.w, r.h, k + 40, INK, on ? 3 : 1.5); }
      else slantRect(r.x, r.y, r.w, r.h, 8, on ? (dn === 'IMPOSSIBLE' ? '#7a00a8' : '#d62a22') : 'rgba(20,16,18,0.85)');
      line(dn, r.x + r.w / 2 - 6, r.y + 29, 16, on ? (sk ? INK : '#ffffff') : dim, true, r.w - 30);
      drawOneStar(r.x + r.w - 13, r.y + 13, 8, bossStars(pc).includes(dn) ? 'red' : charStars(pc).includes(dn) ? 'gold' : null, sk);
    });
    if (pc === 'COLTEN') ['gun', 'melee'].forEach((slot, k) => {
      const r = arcadeKitRect(k), o = loadoutShown(arcadeKit, slot); slantRect(r.x, r.y, r.w, r.h, 8, inRect(mouse, r) ? '#1f6fd6' : 'rgba(20,16,18,0.92)'); drawLoadoutIcon(o.id, r.x + 30, r.y + r.h / 2);
      sctx.textAlign = 'left'; sctx.font = F(13, true); sctx.fillStyle = '#ffffff'; sctx.fillText(o.name, r.x + 56, r.y + 21); sctx.font = F(10); sctx.fillStyle = '#c9bfc4'; sctx.fillText(slot === 'gun' ? 'GUN  -  G / L1' : 'MELEE  -  M / R1', r.x + 56, r.y + 36);
    });
    const ub = (A.guest ? A.rules : arcadeRules) === 'ultball'; tagButton(D, ARCADE_RULES_RECT, 78, ub ? 'ULT BALL' : 'ANIME', A.guest ? "HOST'S RULES" : 'RULES  -  U / X', ub ? '#7a2cc8' : '#a8261e');
    if (!room && !A.dev2) tagButton(D, ARCADE_WATCH_RECT, 77, 'WATCH CPU: ' + (A.watch ? 'ON' : 'OFF'), A.watch ? 'NO STARS - JUST WATCH' : 'TAB / Y', A.watch ? '#1f6fd6' : 'rgba(20,16,18,0.85)');
    line('EVERYONE EARNS THE STAR FOR THEIR OWN FIGHTER:  GOLD = WON THE BELT   -   RED = BEAT COLBALIAS + BROLY TOO', W / 2, 646, 13, dim);
    line(A.guest ? 'LEFT / RIGHT = FIGHTER   -   THE HOST STARTS IT   -   K / ESC = LEAVE THE ROOM'
                 : 'LEFT / RIGHT = FIGHTER   -   UP / DOWN = DIFFICULTY   -   J / ENTER = START   -   K / ESC = ' + (room ? 'LEAVE THE ROOM' : 'BACK'), W / 2, H - 16, 15, dim);
  } else if (A.phase === 'vs') {
    const boss = A.round >= ARCADE_BONUS, foes = tagFoes(A), left = ARCADE_BONUS - A.round;
    line('TAG TEAM - ' + ARCADE_TITLE, W / 2, 22, 19, gold, true);
    D.title(ARCADE_ROUND_NAMES[Math.min(A.round, ARCADE_BONUS)], 62, 46, boss ? '#ff2a2a' : null);
    line(boss ? 'DEFEND THE BELT - BEAT COLBALIAS AND BROLY FOR RED STARS' : left === 1 ? 'ONE WIN FROM THE BELT' : left + ' WINS FROM THE BELT', W / 2, 88, 16, boss ? '#ff6a6a' : gold, true);
    D.bracket(124, 15);
    [A.team, foes].forEach((t, s) => t.forEach((c, k) => {
      const x = s ? W / 2 + 200 + k * 220 : W / 2 - 200 - k * 220; tagFace(D, c, x, 628, 1.35, s ? -1 : 1);
      line(charName(c), x, 654, 21, ink, true, 200); line(s ? (boss ? 'BONUS BOSS' : 'CPU') : A.watch ? 'CPU' : who(k), x, 672, 13, s && boss ? '#ff6a6a' : dim, true, 200);
    }));
    line('VS', W / 2, 600, 70, boss ? '#ff2a2a' : accent, true);
    line(ARCADE_DIFFS[A.diff] + '  -  ' + ARCADE_STOCKS + ' STOCKS EACH' + (boss ? '  -  HELLFIRE' : ''), W / 2, 684, 14, dim);
    if (A.watch) line((A.following ? 'NOW FOLLOWING ' + tagNames(A.team) : 'WATCH CPU - NO STARS') + '   -   ESC = LEAVE', W / 2, 710, 18, '#5aa8ff', true);
    else if (A.guest) line('WAITING FOR ' + (friendName || 'THE HOST') + ' TO START THE MATCH', W / 2, 710, 18, blink ? accent : ink, true);
    else if (A.t > 0.4) line('PRESS J / ENTER WHEN YOU ARE READY', W / 2, 710, 20, blink ? accent : ink, true);
  } else if (A.phase === 'lose') {
    D.title('KNOCKED OUT', 92, 72, '#ff2a2a');
    line('Out in the ' + ARCADE_ROUND_NAMES[A.round].toLowerCase() + ' to ' + tagNames(A.lostTo || []) + '. The next tournament is a fresh draw.', W / 2, 136, 22, ink, false, W - 80);
    D.bracket(176, 16);
    if (A.watch) line('A NEW TOURNAMENT STARTS IN A MOMENT   -   ESC = LEAVE', W / 2, H - 30, 20, dim);
    else line(A.guest ? 'WAITING FOR THE HOST...' : 'J / ENTER = NEW TOURNAMENT   -   K / ESC = ' + (room ? 'BACK TO THE FIGHTER PICK' : 'QUIT'), W / 2, H - 30, 20, dim);
  } else {
    line('TAG TEAM CHAMPIONS', W / 2, 22, 16, gold, true);
    D.title(tagNames(A.team), 70, 46, '#ffd23f');
    line(A.bonusLost ? 'The belt is yours - but COLBALIAS and BROLY were too much. Beat them to turn your stars RED!' : 'The belt is yours AND you took down COLBALIAS and BROLY on ' + ARCADE_DIFFS[A.diff] + '!', W / 2, 108, 20, ink);
    if (A.payout) line('+' + bucks(A.payout) + ' DOODLE BUCKS' + (A.bonusLost ? '' : '  (DOUBLED FOR THE BOSSES!)') + '   -   WALLET ' + bucks(wallet), W / 2, 136, 24, '#9ef08a', true);
    D.bracket(166, 13); D.belt(W / 2, 430, 1.15);
    [0, 1].forEach(k => tagFace(D, A.team[k], k ? W - 150 : 150, 660, 1.9, k ? -1 : 1));
    const dn = ARCADE_DIFFS[A.diff], S = A.stars || [];
    if (A.watch) line('WATCH CPU - NO STARS EARNED', W / 2, 560, 20, '#5aa8ff', true);
    S.forEach((q, k) => {
      const y = 540 + k * 80, red = bossStars(q.c).includes(dn), fresh = q.star || q.boss, x = W / 2 - 250;
      ctx.save(); starPath(sctx, x, y, 26 * (fresh ? 1 + 0.08 * Math.sin(A.t * 6) : 1)); sctx.fillStyle = red ? '#ff2a2a' : '#ffd23f'; sctx.fill(); sctx.lineWidth = 3; sctx.strokeStyle = red ? '#6a0808' : '#8a5a00'; sctx.stroke(); ctx.restore();
      line((fresh ? 'NEW ' : '') + charName(q.c) + ' ' + dn + ' ' + (red ? 'RED' : 'GOLD') + ' STAR' + (fresh ? '!' : ' (already earned)'), W / 2 + 30, y + 2, 23, fresh ? gold : ink, true, 470);
      drawCharStars(q.c, W / 2 + 30, y + 22, 8, sk, false);
    });
    if (A.t > 1) line(A.watch ? 'A NEW TOURNAMENT STARTS IN A MOMENT   -   ESC = LEAVE' : A.guest ? 'WAITING FOR THE HOST...   -   ESC = LEAVE THE ROOM' : 'PRESS ANY BUTTON', W / 2, H - 16, 18, dim);
  }
  if (selMsg) { sctx.font = F(20, true); const w = Math.min(W - 40, sctx.measureText(selMsg.text).width + 60); sctx.fillStyle = 'rgba(0,0,0,0.85)'; sctx.fillRect(W / 2 - w / 2, 342, w, 44); line(selMsg.text, W / 2, 371, 20, '#ffd23f', true, w - 20); }
}
