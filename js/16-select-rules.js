// ---------------- CHARACTER SELECT ----------------
// Roster grid (Smash-style face tiles): fill the nulls in as new characters are made (null = "coming soon").
// The last tile after these is RANDOM.
// ROOM FOR 16 FIGHTERS: the empty slots (null) show as COMING SOON on the select screen until someone's added there
const ROSTER_SLOTS = 16;
const ROSTER = ['COLBY', 'LANCE', 'AIDEN', 'COLBALIAS', 'COLTEN', 'SEVON', 'HUNTER', 'HAILIE', 'FLAMEKING', 'OLDMAN', 'LANCEJR'];
while (ROSTER.length < ROSTER_SLOTS) ROSTER.push(null);
const RANDOM_TILE = ROSTER.length;                 // tile index of the RANDOM tile
const GRID_TILES = ROSTER.length + 1;
const CHAR_INFO = {
  COLBALIAS: { title: 'THE FINAL BOSS', a: '#5a0000', b: '#0a0000' },
  COLTEN:   { title: 'MASTER OF ALL WEAPONS',  a: '#2f7d36', b: '#0c1a0d' },
  SEVON:    { title: 'THE FLAME HASHIRA', a: '#1f4fa8', b: '#2a0c05' },
  AIDEN:  { title: 'STONE COLD SWASHBUCKLER', a: '#b8410f', b: '#1c0b05', name: 'CAPTAIN HEEL' },
  COLBY:    { title: 'THE REAPER',   a: '#7e1c1c', b: '#1a0b0b' },
  LANCE:    { title: 'LAST STAND',   a: '#1f5fa8', b: '#0b1626' },
  LANCEJR:  { title: 'THE HEIR', a: '#5546bd', b: '#12102a', name: 'LANCE JR' },
  STICKMAN: { title: 'THE ORIGINAL', a: '#52525c', b: '#141418' },
  HUNTER:   { title: 'TRIPLE H', a: '#8a4a12', b: '#1a0c04' },
  HAILIE:   { title: 'THE VOICES', a: '#a8141c', b: '#120405' },
  FLAMEKING: { title: 'THE BURNING HERO', a: '#c2410c', b: '#1a0603', name: 'FLAME KING' },
  OLDMAN:   { title: 'THE TURTLE HERMIT', a: '#d97a1a', b: '#0f1a24', name: 'THE OLD MAN' },
};
// The name a fighter is SHOWN by (their id - AIDEN, COLBY... - never changes, so saves and online play aren't affected)
const charName = c => (c && CHAR_INFO[c] && CHAR_INFO[c].name) || c;
const CPU_LEVELS = ['AI EASY', 'AI NORMAL', 'AI HARD', 'AI MASTER', 'AI IMPOSSIBLE'];
// SANDBOX: the CPU can also just STAND there (a training dummy) - and whichever you pick is remembered for next time
const SANDBOX_LEVELS = [...CPU_LEVELS, 'STAND'];
function sandboxLevel() { try { const v = localStorage.getItem('dbSandboxLevel'); if (SANDBOX_LEVELS.includes(v)) return v; } catch (e) {} return 'STAND'; }
function saveSandboxLevel(v) { try { localStorage.setItem('dbSandboxLevel', v); } catch (e) {} }
// WATCH MODE: CPU vs CPU. Nobody joins as a player - any controller / the keyboard / the mouse just
// drives a HOST cursor that picks both CPUs' fighters and levels. Turned on in GAME OPTIONS.
let watchMode = false;
const host = { name: 'HOST', host: true, cur: { x: 640, y: 250 }, carry: 0, char: null };
function setWatchMode(on) {
  watchMode = on;
  if (on) {
    players.forEach((q, i) => { q.cpu = true; q.dev = null; q.level = 'AI MASTER'; q.carry = i; });
    host.carry = players.findIndex(q => !q.char);
    selMsg = { text: 'WATCH MODE: PICK THE CPU FIGHTERS + LEVELS  -  START ON A CONTROLLER = BACK IN THE GAME', t: 3.5 };
  } else {
    players[0].cpu = false; players[0].dev = 'keyboard'; players[0].carry = 0; kbActed = false;
    selMsg = { text: 'WATCH MODE OFF - P1 IS BACK (PRESS A ON A CONTROLLER TO TAKE IT)', t: 2.5 };
  }
  menuSfx('pick');
}
const SEL_COLORS = [{ main: '#f0a818', dark: '#6b3f06' }, { main: '#45b6e8', dark: '#123e5c' },
                    { main: '#5fd068', dark: '#1d4d22' }, { main: '#e85ad6', dark: '#5a1752' },
                    { main: '#ff6a3d', dark: '#5e2210' }, { main: '#9b7bff', dark: '#2e1f66' },
                    { main: '#2fd4c0', dark: '#0e4a43' }, { main: '#e8e3d8', dark: '#4a463e' }];
// 8 player slots. P3 - P8 start switched OFF (click their ADD strip to add them).
// team: 0 = RED, 1 = BLUE (only used when TEAMS is on)
const players = [
  { name: 'P1', dev: 'keyboard', cpu: false, char: null, level: 'AI NORMAL', cur: { x: 330, y: 260 }, carry: 0, team: 0 },
  { name: 'P2', dev: null,       cpu: true,  char: null, level: 'AI NORMAL', cur: { x: 950, y: 260 }, carry: 1, team: 1 },
  { name: 'P3', dev: null,       cpu: true,  off: true, char: null, level: 'AI NORMAL', cur: { x: 330, y: 300 }, carry: 2, team: 0 },
  { name: 'P4', dev: null,       cpu: true,  off: true, char: null, level: 'AI NORMAL', cur: { x: 950, y: 300 }, carry: 3, team: 1 },
  { name: 'P5', dev: null,       cpu: true,  off: true, char: null, level: 'AI NORMAL', cur: { x: 330, y: 340 }, carry: 4, team: 0 },
  { name: 'P6', dev: null,       cpu: true,  off: true, char: null, level: 'AI NORMAL', cur: { x: 950, y: 340 }, carry: 5, team: 1 },
  { name: 'P7', dev: null,       cpu: true,  off: true, char: null, level: 'AI NORMAL', cur: { x: 330, y: 380 }, carry: 6, team: 0 },
  { name: 'P8', dev: null,       cpu: true,  off: true, char: null, level: 'AI NORMAL', cur: { x: 950, y: 380 }, carry: 7, team: 1 },
];
const activePlayers = () => players.filter(p => !p.off);
// a player sitting at THIS computer (has a cursor here) - online, other people's players are "remote"
const localHuman = p => !p.cpu && !p.off && !p.remote;
let selMsg = null;                    // little popup message ("COMING SOON", "CONTROLLER 1 JOINED")
function rosterRect(i) {
  const cols = 6, w = 200, h = 108, gap = 6, top = 100;           // (6 x 3: the 16 fighter slots + RANDOM)
  const x0 = (W - (cols * w + (cols - 1) * gap)) / 2;
  return { x: x0 + (i % cols) * (w + gap), y: top + Math.floor(i / cols) * (h + gap), w, h };
}
// PLAYER CARDS, right of the GAME OPTIONS panel. The cards of the players switched ON share the width - full size up to
// 4, scaled down to fit with 5 or 6 - and the OFF slots shrink to narrow ADD strips. Each ON card is laid out in its OWN
// 232 x 240 space with its corner at its spot on the screen (cardRect), drawn scaled by k round that corner; points
// (clicks, cursors) are mapped into that space with toCard.
const CARD_W = 232, CARD_H = 240, CARD_Y = 462, CARD_GAP = 10, OFF_W = 58;
// (the GAME OPTIONS panel is only there in an ONLINE ROOM now - offline the STOCKS are on the GAME RULES presets - so offline
//  the cards start right at the left edge)
const goPanelOn = () => netRoom();
const cardX0 = () => goPanelOn() ? 306 : 22;
function cardLayout() {
  const nOn = players.filter(q => !q.off).length, nOff = players.length - nOn;
  const avail = (W - 6 - cardX0()) - nOff * (OFF_W + CARD_GAP) - Math.max(0, nOn - 1) * CARD_GAP;
  const k = Math.min(1, avail / Math.max(1, nOn) / CARD_W);
  let x = cardX0();
  return players.map(q => {
    const r = q.off ? { x, y: CARD_Y, w: OFF_W, h: CARD_H, k: 1, off: true } : { x, y: CARD_Y, w: CARD_W * k, h: CARD_H * k, k };
    x += r.w + CARD_GAP; return r;
  });
}
const cardScreen = i => cardLayout()[i];                                   // (where it is on the screen)
const cardRect = i => { const r = cardScreen(i); return r.off ? r : { x: r.x, y: r.y, w: CARD_W, h: CARD_H }; };   // (in the card's own space)
const toCard = (pt, i) => { const r = cardScreen(i); return { x: r.x + (pt.x - r.x) / r.k, y: r.y + (pt.y - r.y) / r.k }; };
const teamRect = c => ({ x: c.x + 14, y: c.y + 78, w: 112, h: 22 });     // (TEAMS on) click = switch team
const presetRectOn = c => ({ x: c.x + 14, y: c.y + 106, w: 150, h: 20 }); // (humans) click = next controls preset
const toggleRect = c => ({ x: c.x + c.w - 96, y: c.y + 14, w: 84, h: 28 });
const levelRect = c => ({ x: c.x + 14, y: c.y + c.h - 78, w: 150, h: 26 });
const devRect = c => ({ x: c.x + 14, y: c.y + 50, w: 204, h: 22 });
const loadoutRect = (c, k) => ({ x: c.x + 14 + k * 54, y: c.y + c.h - 110, w: 50, h: 26 });   // COLTEN's LOADOUT slots: 0 = GUN, 1 = MELEE
function cycleLoadout(q, slot) {                                        // the next option in a slot of q's loadout (null = the POWER SWORD / FIST is in the way)
  if (slot === 'gun' && coltenBoth(q.melee)) { menuSfx('back'); return null; }
  const opts = COLTEN_LOADOUT[slot], i0 = Math.max(0, opts.findIndex(o => o.id === (q[slot] || opts[0].id)));
  const nx = opts[(i0 + 1) % opts.length]; q[slot] = nx.id; menuSfx('pick'); return nx;
}
const loadoutShown = (q, slot) => COLTEN_LOADOUT[slot === 'gun' && coltenBoth(q.melee) ? 'melee' : slot].find(o => o.id === (slot === 'gun' && coltenBoth(q.melee) ? q.melee : q[slot])) || COLTEN_LOADOUT[slot][0];   // (what a slot shows: the POWER SWORD fills both)
function drawLoadoutIcon(id, cx, cy) {                                  // (a little silhouette of each weapon)
  const c = sctx; c.save(); c.fillStyle = '#e8e8e8'; c.strokeStyle = '#e8e8e8'; c.lineWidth = 2;
  if (id === 'bolter') { c.fillRect(cx - 14, cy - 4, 20, 6); c.fillRect(cx + 6, cy - 3, 8, 4); c.fillRect(cx - 8, cy + 2, 4, 6); c.fillRect(cx - 2, cy + 2, 4, 5); }
  else if (id === 'flamer') { c.fillRect(cx - 14, cy - 4, 14, 6); c.beginPath(); c.moveTo(cx, cy - 5); c.lineTo(cx + 10, cy - 7); c.lineTo(cx + 15, cy - 1); c.lineTo(cx + 10, cy + 5); c.lineTo(cx, cy + 3); c.fill(); c.fillRect(cx - 10, cy + 2, 4, 6); c.beginPath(); c.arc(cx - 2, cy + 7, 3.5, 0, Math.PI * 2); c.fill(); }
  else if (id === 'plasma') { c.fillStyle = '#d65a4e'; c.fillRect(cx - 14, cy - 4, 18, 7); c.fillStyle = '#6ec3ea'; c.fillRect(cx - 8, cy - 7, 12, 3); c.fillStyle = '#c8c8c8'; c.beginPath(); c.ellipse(cx + 8, cy - 0.5, 7, 5, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = '#e8e8e8'; c.fillRect(cx - 10, cy + 3, 4, 6); }
  else if (id === 'fist') { c.fillStyle = '#7fd8ff'; c.globalAlpha = 0.4; c.beginPath(); c.arc(cx + 3, cy, 11, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1; c.fillStyle = '#8f979e'; c.fillRect(cx - 15, cy - 4, 9, 8); c.fillStyle = '#2e9a3e'; c.fillRect(cx - 6, cy - 8, 10, 16); for (let k = 0; k < 4; k++) c.fillRect(cx + 5, cy - 8 + k * 4.1, 8, 3.4); }
  else if (id === 'psword') { c.fillStyle = '#6ec3ea'; c.beginPath(); c.moveTo(cx - 6, cy - 2.5); c.lineTo(cx + 13, cy - 2.5); c.lineTo(cx + 17, cy); c.lineTo(cx + 13, cy + 2.5); c.lineTo(cx - 6, cy + 2.5); c.fill(); c.fillStyle = '#d8b04a'; c.fillRect(cx - 8, cy - 7, 3, 14); c.fillStyle = '#8a2a24'; c.fillRect(cx - 16, cy - 1.5, 8, 3); }
  else if (id === 'axe') { c.fillRect(cx - 16, cy - 1, 22, 3); c.fillStyle = '#c8c8c8'; c.beginPath(); c.moveTo(cx + 6, cy); c.quadraticCurveTo(cx + 2, cy - 7, cx + 1, cy - 10); c.quadraticCurveTo(cx + 9, cy - 13, cx + 16, cy - 10); c.quadraticCurveTo(cx + 12, cy - 5, cx + 12, cy); c.quadraticCurveTo(cx + 12, cy + 5, cx + 16, cy + 10); c.quadraticCurveTo(cx + 9, cy + 13, cx + 1, cy + 10); c.quadraticCurveTo(cx + 2, cy + 7, cx + 6, cy); c.fill(); c.fillStyle = '#d65a4e'; c.beginPath(); c.arc(cx + 9, cy, 2, 0, Math.PI * 2); c.fill(); }
  else if (id === 'chainsword') { c.fillRect(cx - 14, cy - 1, 4, 3); c.fillRect(cx - 10, cy - 4, 2, 9); c.fillRect(cx - 8, cy - 3, 22, 6); for (let x = cx - 6; x < cx + 14; x += 4) { c.beginPath(); c.moveTo(x, cy - 3); c.lineTo(x + 2, cy - 6); c.lineTo(x + 4, cy - 3); c.fill(); } }
  c.restore();
}
const skinRect = (c, q) => {                                              // ALT SKIN switch (once a fighter's picked) - wider with more colours
  const n = 1 + (q && q.char ? altList(q.char).length : 1), w = Math.max(54, 12 + n * 15);
  return { x: c.x + c.w - 10 - w, y: c.y + c.h - (n > 3 ? 110 : 76), w, h: 26 };   // (a long row moves up, clear of the CPU level button)
};   // ALT SKIN switch (once a fighter's picked)   // CONTROL METHOD picker: < KEYBOARD + MOUSE >  /  < CONTROLLER 1 >
const CONTROLS_BTN = { x: W - 262, y: 24, w: 238, h: 40 };
const TURBO_BTN = { x: W - 262 - 200, y: 24, w: 186, h: 40 };
const TEAMS_BTN = { get x() { return netRoom() ? W - 262 - 200 - 190 : W - 262 - 190; }, y: 24, w: 176, h: 40 };   // TEAMS on/off (2v2 etc.)
const READY_RECT = { x: 0, y: 396, w: W, h: 58 };
// GAME OPTIONS panel (bottom-left of the select screen)
const GO_PANEL = { x: 22, y: 466, w: 268, h: 240 };
const GO_LEFT = { x: GO_PANEL.x + 132, y: GO_PANEL.y + 48, w: 34, h: 32 };
const GO_RIGHT = { x: GO_PANEL.x + 222, y: GO_PANEL.y + 48, w: 34, h: 32 };
const GO_CLEAN = { x: GO_PANEL.x + 12, y: GO_PANEL.y + 88, w: 244, h: 30 };
const GO_INVITE = { x: GO_PANEL.x + 12, y: GO_PANEL.y + 123, w: 244, h: 30 };
const GO_WATCH = { x: GO_PANEL.x + 12, get y() { return GO_PANEL.y + (netRoom() ? 158 : 123); }, w: 244, h: 30 };   // (online this row is LEAVE ROOM, under INVITE)
const GO_NET = { x: GO_PANEL.x + 136, y: GO_PANEL.y + 224, w: 120, h: 14 };
const GO_RULES = { x: GO_PANEL.x + 12, y: GO_PANEL.y + 224, w: 120, h: 14 };   // ONLINE ROOM: click = the GAME RULES everyone plays (host)      // ONLINE ROOM: click = ROLLBACK / DELAY netcode (host)
function changeStocks(d) {               // 0 = FREE PLAY, then 1..99 (wraps around)
  gameOptions.stocks = (gameOptions.stocks + d + 100) % 100;
  saveOptions(); menuSfx('move');
}
// ready = at least 2 players in, everyone in has picked a fighter, and (TEAMS) both teams have someone
const allReady = () => {
  const a = activePlayers();
  if (a.length < 2 || !a.every(p => p.char)) return false;
  return !gameOptions.teams || new Set(a.map(p => p.team)).size > 1;
};
const devLabel = p => {
  if (p.remote) {                                    // online: someone at another computer
    const s = netplay && netplay.slots[players.indexOf(p)];
    if (s && s.build && sbNet && s.build !== sbNet.BUILD) return 'ONLINE - OLD VERSION!';
    return 'ONLINE' + (s && s.ping ? '  ' + s.ping + 'MS' : '');
  }
  return p.cpu ? 'COMPUTER' : p.dev === 'keyboard' ? 'KEYBOARD + MOUSE' : padLabel(+p.dev.slice(3));
};
// ONLINE ROOM: the select screen is the room's lobby (net.js keeps the two in step)
const netRoom = () => !!(netplay && netplay.inRoom);
const netGuest = () => netRoom() && netplay.role === 'guest';
// ONLINE TURBO: only the host can switch it on (it's sent to everyone with the match options). Not recommended:
// the faster game is harder to keep in step over the internet.
function toggleNetTurbo() {
  if (netGuest()) { selMsg = { text: 'ONLY THE HOST CAN TURN ON ONLINE TURBO', t: 1.8 }; menuSfx('back'); return; }
  netTurbo = !netTurbo; menuSfx('pick');
  selMsg = { text: netTurbo ? 'ONLINE TURBO ON (x' + TURBO_SPEED + ') - NOT RECOMMENDED: IT CAN LAG MORE' : 'ONLINE TURBO OFF', t: 2.2 };
}
// ---------------- STAGE SELECT ----------------
// Always comes after the character select (offline and online). Everyone who's playing VOTES: move on your own controller /
// keyboard (or the mouse), J / A to lock your vote in (K / B to change it). Once everyone has voted (or the time's up) the
// stage with the most votes wins - a tie is broken at random. RANDOM is a tile like any other: if IT wins, the stage is picked
// at random. Only one player = it's simply a stage picker (no clock). Nobody playing (WATCH CPUs) = any device picks.
const STAGE_VOTE = -1, VOTE_TIME = 15, STAGE_COLS = 6;
const STAGE_RANDOM = () => STAGE_LIST.length;                        // (the RANDOM tile comes after the last stage)
let stageVote = null, voteStage = null, lastStagePick = 0;
const voteRect = k => {
  const n = STAGE_LIST.length + 1, rows = Math.ceil(n / STAGE_COLS), gap = 14, w = (W - 70 - (STAGE_COLS - 1) * gap) / STAGE_COLS, row = Math.floor(k / STAGE_COLS);
  const inRow = row === rows - 1 ? n - row * STAGE_COLS : STAGE_COLS, x0 = W / 2 - (inRow * w + (inRow - 1) * gap) / 2;
  return { x: x0 + (k % STAGE_COLS) * (w + gap), y: 176 + row * (rows > 2 ? 160 : 236), w, h: rows > 2 ? 104 : 150 };
};
const stageName = k => k === STAGE_RANDOM() ? 'RANDOM' : STAGE_LIST[k].name;
// ONLINE: the host opens it for everyone (net.js) - each computer steers only its own players, the host keeps the count
// and calls the result, then starts the match on the winning stage
function openStageVote(netVoters) {
  const net = Array.isArray(netVoters);
  let voters = net ? netVoters.slice() : players.map((p, i) => i).filter(i => !players[i].off && !players[i].cpu);
  const nobody = !net && !voters.length;
  if (nobody) voters = [0];
  stageVote = { t: 0, voters, cur: {}, vote: {}, winner: -1, tie: false, rnd: false, endT: 0, net, nobody, solo: !net && voters.length === 1 };
  voters.forEach((i, k) => { stageVote.cur[i] = stageVote.solo ? lastStagePick : k % STAGE_LIST.length; });
  mouse.click = mouse.right = mouse.moved = false;
  scene = 'stagevote'; menuSfx('go');
  if (!voters.length) stageVoteResolve();
}
function stageVoteResolve() {
  const V = stageVote, counts = Array.from({ length: STAGE_LIST.length + 1 }, () => 0);
  for (const i of V.voters) if (V.vote[i] !== undefined) counts[V.vote[i]]++;
  const top = Math.max(...counts), best = counts.map((c, k) => c === top ? k : -1).filter(k => k >= 0);
  const won = best[Math.floor(realRandom() * best.length)];
  V.rnd = won === STAGE_RANDOM();                                    // (RANDOM won: any stage)
  V.winner = V.rnd ? Math.floor(realRandom() * STAGE_LIST.length) : won;
  V.tie = best.length > 1; V.counts = counts; V.endT = 0;
  if (V.solo) lastStagePick = won;
  menuSfx('go');
  if (V.net && !netGuest() && window.sbNet && sbNet.voteEnd) sbNet.voteEnd(V.winner, V.counts, V.tie, V.rnd);   // (the host tells everyone)
}
const myVoter = i => !stageVote.net || !(window.sbNet && sbNet.mySeats) || sbNet.mySeats().includes(i);   // (online: only this computer's own players)
function voteSync(i) { const V = stageVote; if (V && V.net && window.sbNet && sbNet.voteSend) sbNet.voteSend(i, V.cur[i], V.vote[i]); }
function stageStep(cur, dx, dy) {                                    // (round the grid, wrapping at the edges)
  const n = STAGE_LIST.length + 1, rows = Math.ceil(n / STAGE_COLS);
  if (dx) return (cur + dx + n) % n;
  let row = Math.floor(cur / STAGE_COLS), k = cur;
  do { row = (row + dy + rows) % rows; k = row * STAGE_COLS + cur % STAGE_COLS; } while (k >= n);
  return k;
}
function stageVoteUpdate(dt) {
  const V = stageVote; if (!V) { scene = 'select'; return; }
  V.t += dt;
  if (V.winner >= 0) {                                              // the result's up: on into the fight
    V.endT += dt;
    if (V.endT > (V.solo ? (V.rnd ? 1.3 : 0.6) : 1.8)) {
      if (!V.net) { voteStage = V.winner; stageVote = null; gameOptions.stage = STAGE_VOTE; startMatch(); }
      else if (!netGuest() && !V.started) { V.started = true; sbNet.hostStart(V.winner); }   // ONLINE: the host starts it on the winner (guests wait for it)
    }
    mouse.click = mouse.right = mouse.moved = false;
    return;
  }
  const devs = menuDevices(dt), n = STAGE_LIST.length + 1;
  for (const i of V.voters) {
    if (!myVoter(i)) continue;                                      // (online: someone else's player - their computer steers it)
    for (const d of V.solo ? devs : devs.filter(q => q.dev === players[i].dev)) {   // (on your own: any device will do)
      const locked = V.vote[i] !== undefined, was = V.cur[i] + ':' + V.vote[i];
      if (!locked && (d.tap.left || d.tap.right || d.tap.up || d.tap.down)) {
        V.cur[i] = stageStep(V.cur[i], d.tap.left ? -1 : d.tap.right ? 1 : 0, d.tap.up ? -1 : 1); menuSfx('move');
      }
      if (!locked && (d.tap.ok || d.tap.start)) { V.vote[i] = V.cur[i]; menuSfx('pick'); }
      else if (locked && d.tap.back) { delete V.vote[i]; menuSfx('back'); }
      else if (!V.net && !locked && (d.tap.back || d.tap.esc) && !Object.keys(V.vote).length) { stageVote = null; scene = 'select'; menuSfx('back'); return; }
      if (V.cur[i] + ':' + V.vote[i] !== was) voteSync(i);
    }
  }
  const kb = V.voters.find(i => myVoter(i) && players[i].dev === 'keyboard') ?? V.voters.find(i => myVoter(i));   // (the mouse votes for the keyboard player)
  if (kb !== undefined && V.vote[kb] === undefined) for (let k = 0; k < n; k++) if (inRect(mouse, voteRect(k))) {
    if (mouse.moved && V.cur[kb] !== k) { V.cur[kb] = k; voteSync(kb); }
    if (mouse.click) { V.cur[kb] = k; V.vote[kb] = k; menuSfx('pick'); voteSync(kb); }
  }
  if (!V.net && mouse.right && !Object.keys(V.vote).length) { mouse.right = false; stageVote = null; scene = 'select'; menuSfx('back'); return; }
  mouse.click = mouse.right = mouse.moved = false;
  if (V.net && netGuest()) return;                                  // (online: only the host calls the result)
  if (V.voters.every(i => V.vote[i] !== undefined) || (!V.solo && V.t >= VOTE_TIME)) stageVoteResolve();
}
// a little picture of each stage
function drawStageThumb(k, r) {
  if (k === STAGE_RANDOM()) {                                       // RANDOM: a big question mark over drifting stripes
    const c = sctx; c.save(); c.beginPath(); c.rect(r.x, r.y, r.w, r.h); c.clip();
    c.fillStyle = '#2a1640'; c.fillRect(r.x, r.y, r.w, r.h); c.fillStyle = '#3c2060';
    for (let x = -r.h - 40 + (menuTime * 30) % 40; x < r.w; x += 40) { c.beginPath(); c.moveTo(r.x + x, r.y + r.h); c.lineTo(r.x + x + r.h, r.y); c.lineTo(r.x + x + r.h + 20, r.y); c.lineTo(r.x + x + 20, r.y + r.h); c.fill(); }
    c.restore(); text('?', r.x + r.w / 2, r.y + r.h * 0.6, Math.round(r.h * 0.42), '#ffd23f', 'center'); return;
  }
  const st = STAGE_LIST[k], c = sctx, gy = r.y + r.h * 0.68;
  c.save(); c.beginPath(); c.rect(r.x, r.y, r.w, r.h); c.clip();
  const sky = c.createLinearGradient(0, r.y, 0, gy);
  if (st.chamber) { sky.addColorStop(0, '#eef3fb'); sky.addColorStop(1, '#ffffff'); }
  else if (st.walkoff) { sky.addColorStop(0, '#2f8fe8'); sky.addColorStop(1, '#c9ecff'); }
  else if (st.hell) { sky.addColorStop(0, '#2a0503'); sky.addColorStop(1, '#a3260c'); }
  else if (st.pit) { sky.addColorStop(0, '#0d0d10'); sky.addColorStop(1, '#2a2a30'); }
  else if (st.tower) { sky.addColorStop(0, '#0b1030'); sky.addColorStop(0.6, '#2a2a5e'); sky.addColorStop(1, '#f39a5a'); }
  else if (st.ring) { sky.addColorStop(0, '#07070d'); sky.addColorStop(1, '#1d1a2e'); }
  else if (st.tourney) { sky.addColorStop(0, '#3d8ff0'); sky.addColorStop(1, '#bfe6ff'); }
  else if (st.valley) { sky.addColorStop(0, '#3f8fdc'); sky.addColorStop(1, '#dbeeff'); }
  else if (st.lookout) { sky.addColorStop(0, '#e7b49c'); sky.addColorStop(1, '#dccadf'); }
  else if (st.diner) { sky.addColorStop(0, '#05060b'); sky.addColorStop(1, '#1a1c2a'); }
  else if (st.wasteland) { sky.addColorStop(0, '#1688e8'); sky.addColorStop(0.7, '#8fd0fb'); sky.addColorStop(1, '#e9c6d8'); }
  else if (st.arctic) { sky.addColorStop(0, '#2f6fd1'); sky.addColorStop(1, '#bfe0fa'); }
  else if (st.ship) { sky.addColorStop(0, '#1a0f2e'); sky.addColorStop(0.6, '#6b2a3a'); sky.addColorStop(1, '#f08a3c'); }
  else if (st.castle) { sky.addColorStop(0, '#a99ad0'); sky.addColorStop(1, '#f1dcd9'); }
  else if (st.sanctum) { sky.addColorStop(0, '#5f93e0'); sky.addColorStop(1, '#e4f1fc'); }
  else { sky.addColorStop(0, '#1a1716'); sky.addColorStop(1, '#56493f'); }
  c.fillStyle = sky; c.fillRect(r.x, r.y, r.w, r.h);
  if (st.castle) {                                                  // grey stone rooftops, the keep and its tower, green spires
    const sx = x => r.x + r.w * (0.08 + 0.84 * (x - 50) / 1180), sy = y => gy - (500 - y) * 0.2;
    c.fillStyle = '#8f88a6'; c.beginPath(); c.moveTo(r.x + r.w * 0.5, gy); c.lineTo(r.x + r.w * 0.78, r.y + r.h * 0.2); c.lineTo(r.x + r.w * 1.05, gy); c.fill();
    c.fillStyle = '#a99e98'; c.fillRect(sx(50), gy, sx(1230) - sx(50), r.y + r.h - gy);
    c.fillRect(sx(420), sy(432), sx(860) - sx(420), gy - sy(432)); c.fillRect(sx(582), sy(76), sx(698) - sx(582), sy(432) - sy(76));
    c.fillStyle = '#c9a98f'; c.fillRect(sx(50), gy, sx(1230) - sx(50), 3); for (const p of st.platforms) c.fillRect(sx(p.x), sy(p.y), sx(p.x + p.w) - sx(p.x), 3);
    c.fillStyle = '#a99e98'; for (const p of st.platforms) if (p.tag === 'turret') c.fillRect(sx(p.x) + 3, sy(p.y) + 3, sx(p.x + p.w) - sx(p.x) - 6, gy - sy(p.y) - 3);
    c.fillStyle = '#3f6b4f'; for (const [x, h] of [[150, 46], [1150, 36]]) { c.beginPath(); c.moveTo(sx(x) - 8, gy); c.lineTo(sx(x), gy - h); c.lineTo(sx(x) + 8, gy); c.fill(); }
  } else if (st.sanctum) {                                          // the citadel on its rock, the shaft down to the cave, the fork to the lower island
    const W0 = 1180 * (st.scale || 1), sx = x => r.x + r.w * (0.5 + 0.66 * (x - 640) / W0), sy = y => r.y + r.h * 0.42 + (y - 500) * 0.16, P = t => st.platforms.find(p => p.tag === t);
    const L0 = 640 - W0 / 2, R0 = 640 + W0 / 2, fb = 500 + (st.floorH || 140), HS = st.holes.slice().sort((a, b) => a[0] - b[0]);
    c.fillStyle = '#ffffff'; c.fillRect(r.x, r.y + r.h - 12, r.w, 12);
    const cave = P('cave'), og = P('ramp'), fk = P('fork'), isle = P('isle'), keep = P('keep'), roof = P('roof'), arch = P('arch'), tower = P('tower');
    const cR = cave.x + cave.w;
    c.fillStyle = '#9a8064'; c.beginPath(); c.moveTo(sx(L0), sy(fb)); c.lineTo(sx(R0), sy(fb)); c.lineTo(sx(cR + 60), sy(cave.y + 40)); c.lineTo(sx(cave.x + cave.w * 0.55), sy(cave.y + 300)); c.lineTo(sx(fk.x), sy(fk.ramp[0] + 60)); c.lineTo(sx(fk.x - 90), sy(fk.ramp[0] - 190)); c.fill();
    c.fillStyle = '#3e3742'; c.beginPath(); c.moveTo(sx(og.x), sy(500)); c.lineTo(sx(HS[0][1]), sy(500)); c.lineTo(sx(HS[0][1]), sy(fb)); c.lineTo(sx(cR), sy(fb)); c.lineTo(sx(cR), sy(cave.y));
    c.lineTo(sx(cave.x), sy(cave.y)); c.lineTo(sx(fk.x), sy(fk.ramp[0])); c.lineTo(sx(fk.x), sy(fk.ramp[0] - 160)); c.lineTo(sx(cave.x), sy(fk.ramp[1] - 160)); c.fill();
    c.strokeStyle = '#cbbfb1'; c.lineWidth = 2; c.beginPath(); c.moveTo(sx(og.x), sy(og.ramp[0])); c.lineTo(sx(og.x + og.w), sy(og.ramp[1]));
    c.moveTo(sx(fk.x), sy(fk.ramp[0])); c.lineTo(sx(fk.x + fk.w), sy(fk.ramp[1])); c.lineTo(sx(cR), sy(cave.y)); c.stroke();
    c.fillStyle = '#ff9a3c'; c.fillRect(sx(cave.x + cave.w * 0.4) - 1, sy(cave.y - 120), 3, 3); c.fillRect(sx(cR - 60) - 1, sy(cave.y - 120), 3, 3);
    c.fillStyle = '#bdb5ac'; { let x = L0; for (const h of HS) { c.fillRect(sx(x), sy(500), sx(h[0]) - sx(x), sy(fb) - sy(500)); x = h[1]; } c.fillRect(sx(x), sy(500), sx(R0) - sx(x), sy(fb) - sy(500)); }
    c.fillRect(sx(keep.x), sy(keep.y), sx(keep.x + keep.w) - sx(keep.x), sy(keep.y + keep.h) - sy(keep.y)); c.fillRect(sx(keep.x), sy(keep.y), 3, sy(500) - sy(keep.y)); c.fillRect(sx(keep.x + keep.w) - 3, sy(keep.y), 3, sy(500) - sy(keep.y));
    c.fillRect(sx(roof.x + 10), sy(roof.y), sx(roof.x + roof.w - 10) - sx(roof.x + 10), sy(keep.y) - sy(roof.y));
    c.fillRect(sx(arch.x), sy(arch.y), sx(arch.x + arch.w) - sx(arch.x), sy(500) - sy(arch.y));
    c.fillRect(sx(tower.x + 10), sy(tower.y), sx(tower.x + tower.w - 10) - sx(tower.x + 10), sy(arch.y) - sy(tower.y));
    c.fillStyle = '#b4cdec'; for (let k = 0; k < 4; k++) { const ax = sx(arch.x + (k + 0.5) * arch.w / 4); c.fillRect(ax - 2, sy(arch.y + 45), 4, sy(500) - sy(arch.y + 45)); }
    c.fillStyle = '#9a8064'; c.beginPath(); c.moveTo(sx(isle.x), sy(isle.y)); c.lineTo(sx(isle.x + isle.w), sy(isle.y)); c.lineTo(sx(isle.x + isle.w / 2), sy(isle.y) + 30); c.fill();
    c.fillStyle = '#6fae4a'; c.fillRect(sx(isle.x), sy(isle.y) - 2, sx(isle.x + isle.w) - sx(isle.x), 3);
    { let x = L0; for (const h of HS) { c.fillRect(sx(x), sy(500) - 2, sx(h[0]) - sx(x), 3); x = h[1]; } c.fillRect(sx(x), sy(500) - 2, sx(R0) - sx(x), 3); }
    c.fillStyle = '#3f6b4f'; for (const x of [roof.x + 16, roof.x + roof.w - 16]) { c.beginPath(); c.moveTo(sx(x) - 3, sy(roof.y)); c.lineTo(sx(x), sy(roof.y) - 13); c.lineTo(sx(x) + 3, sy(roof.y)); c.fill(); }
  } else if (st.chamber) {                                                 // the aurora, the white floor, the golden dome + hourglasses
    c.fillStyle = '#f4f7fb'; c.fillRect(r.x, gy, r.w, r.y + r.h - gy);
    const cx = r.x + r.w / 2;
    c.fillStyle = '#eef2f8'; c.fillRect(cx - r.w * 0.28, gy - 12, r.w * 0.56, 12); c.fillStyle = '#f2a9c9'; c.fillRect(cx - r.w * 0.28, gy - 14, r.w * 0.56, 3);
    c.fillStyle = '#e3b23c'; c.beginPath(); c.ellipse(cx, gy - 12, r.w * 0.09, r.w * 0.08, 0, Math.PI, 0); c.fill();
    for (const sd of [-1, 1]) { c.fillStyle = 'rgba(200,225,245,0.9)'; c.fillRect(cx + sd * r.w * 0.36 - 4, gy - 22, 8, 22); c.fillStyle = '#5fd36a'; c.fillRect(cx + sd * r.w * 0.36 - 4, gy - 8, 8, 8);
      c.fillStyle = '#e3b23c'; c.fillRect(cx + sd * r.w * 0.36 - 5, gy - 25, 10, 4); }
  } else if (st.walkoff) {                                                 // hills + the endless checkered ground
    c.fillStyle = '#5bc25a'; c.beginPath(); c.moveTo(r.x, gy);
    for (let x = 0; x <= r.w; x += 8) c.lineTo(r.x + x, gy - 20 - 14 * Math.sin(x / r.w * Math.PI * 2.5)); c.lineTo(r.x + r.w, gy); c.fill();
    for (let x = 0; x < r.w; x += 16) for (let y = 0; y < r.h; y += 16) { c.fillStyle = ((x + y) / 16) % 2 ? '#c17a2e' : '#8f5420'; c.fillRect(r.x + x, gy + 6 + y, 16, 16); }
    c.fillStyle = '#3cc23f'; c.fillRect(r.x, gy, r.w, 7);
    c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.arc(r.x + r.w * 0.3, r.y + 30, 16, 0, 7); c.arc(r.x + r.w * 0.3 + 18, r.y + 26, 20, 0, 7); c.fill();
  } else if (st.tourney) {                                          // the grass, the tiled ring, the hall behind
    c.fillStyle = '#4fae45'; c.fillRect(r.x, gy - 8, r.w, r.y + r.h - gy + 8);
    c.fillStyle = '#8a4b2a'; c.fillRect(r.x + r.w * 0.3, gy - 40, r.w * 0.4, 10); c.fillStyle = '#f1e6c8'; c.fillRect(r.x + r.w * 0.32, gy - 30, r.w * 0.36, 18);
    c.fillStyle = '#2a4fa0'; c.fillRect(r.x + r.w * 0.12, gy, r.w * 0.76, 10); c.fillStyle = '#d7dde3'; c.fillRect(r.x + r.w * 0.12, gy, r.w * 0.76, 5);
  } else if (st.ring) {                                             // the arena floor and the ring (ropes, posts)
    c.fillStyle = '#16161f'; c.fillRect(r.x + r.w * 0.06, gy, r.w * 0.88, r.y + r.h - gy);
    const L = r.x + r.w * 0.22, R = r.x + r.w * 0.78;
    c.fillStyle = '#1b3a8a'; c.fillRect(L, gy, R - L, 16); c.fillStyle = '#d9d6cc'; c.fillRect(L, gy, R - L, 3);
    for (const [col, h] of [['#d8262a', 10], ['#f2f2f2', 18], ['#2a5bd8', 26]]) { c.fillStyle = col; c.fillRect(L, gy - h, R - L, 2); }
    c.fillStyle = '#9aa0ab'; c.fillRect(L - 2, gy - 32, 4, 32); c.fillRect(R - 2, gy - 32, 4, 32);
    c.fillStyle = 'rgba(255,255,255,0.08)'; c.beginPath(); c.moveTo(r.x + r.w / 2 - 8, r.y); c.lineTo(r.x + r.w / 2 + 8, r.y); c.lineTo(R, gy); c.lineTo(L, gy); c.fill();
  } else if (st.tower) {                                            // the tower: storeys of windows, slabs, the antenna
    const fl = [{ x: 50, y: 500, w: 1180 }, ...st.platforms].sort((a, b) => b.y - a.y), sy = y => r.y + r.h - 14 - (500 - y) * (r.h - 40) / 990, sx = x => r.x + r.w * (0.1 + 0.8 * (x - 50) / 1180);
    for (let i = 0; i < fl.length - 1; i++) { const hi = fl[i + 1], lo = fl[i]; c.fillStyle = '#2b3246'; c.fillRect(sx(hi.x), sy(hi.y), sx(hi.x + hi.w) - sx(hi.x), sy(lo.y) - sy(hi.y));
      c.fillStyle = '#7a6890'; for (let x = sx(hi.x) + 6; x < sx(hi.x + hi.w) - 10; x += 16) c.fillRect(x, sy(hi.y) + 4, 10, sy(lo.y) - sy(hi.y) - 8); }
    c.fillStyle = '#9aa0ab'; for (const p of fl) c.fillRect(sx(p.x), sy(p.y), sx(p.x + p.w) - sx(p.x), 3);
    c.fillStyle = '#4a5160'; c.fillRect(sx(50), sy(500), sx(1230) - sx(50), r.y + r.h - sy(500));
    const rf = fl[fl.length - 1], ax = sx(rf.x + rf.w / 2); c.fillStyle = '#5c6372'; c.fillRect(ax - 1, sy(rf.y) - 26, 2, 26); c.fillStyle = '#ff3030'; c.fillRect(ax - 2, sy(rf.y) - 29, 4, 4);
  } else if (st.ship) {                                             // the sea, the hull, the masts and sails
    c.fillStyle = '#18294a'; c.fillRect(r.x, gy + 10, r.w, r.y + r.h - gy);
    c.fillStyle = '#efe4c8'; for (const q of [0.3, 0.66]) { c.fillRect(r.x + r.w * q - 20, r.y + r.h * 0.12, 40, r.h * 0.22); c.fillRect(r.x + r.w * q - 16, r.y + r.h * 0.38, 32, r.h * 0.18); }
    c.fillStyle = '#6b3d1f'; c.beginPath(); c.moveTo(r.x + r.w * 0.1, gy - 4); c.lineTo(r.x + r.w * 0.92, gy - 2); c.lineTo(r.x + r.w * 0.82, gy + 22); c.lineTo(r.x + r.w * 0.16, gy + 22); c.fill();
    c.fillStyle = '#4e2b14'; for (const q of [[0.18, 0.5], [0.66, 0.5], [0.45, 0.3]]) c.fillRect(r.x + r.w * q[0], r.y + r.h * q[1], r.w * 0.16, 3);
  } else if (st.arctic) {                                           // snowy peaks, the sea, the iceberg and its floes
    c.fillStyle = '#cfe2f4'; for (let i = 0; i < 4; i++) { const mx = r.x + r.w * (0.1 + i * 0.27); c.beginPath(); c.moveTo(mx - 40, gy); c.lineTo(mx, gy - 55 - (i % 2) * 15); c.lineTo(mx + 40, gy); c.fill(); }
    c.fillStyle = '#1f4f86'; c.fillRect(r.x, gy + 8, r.w, r.y + r.h - gy);
    c.fillStyle = '#7fc3ee'; c.beginPath(); c.moveTo(r.x + r.w * 0.12, gy); c.lineTo(r.x + r.w * 0.88, gy); c.lineTo(r.x + r.w * 0.7, r.y + r.h); c.lineTo(r.x + r.w * 0.3, r.y + r.h); c.fill();
    c.fillStyle = '#ffffff'; c.fillRect(r.x + r.w * 0.12, gy - 4, r.w * 0.76, 6);
    for (const q of [[0.2, 0.52], [0.62, 0.52], [0.41, 0.38]]) c.fillRect(r.x + r.w * q[0], r.y + r.h * q[1], r.w * 0.17, 4);
  } else if (st.valley) {                                           // the cliffs, the falls, the two statues, the rock in the river
    const m = r.x + r.w / 2, ct = r.y + r.h * 0.34;
    c.fillStyle = '#6f6a5c'; c.fillRect(r.x, ct, r.w * 0.38, gy - ct); c.fillRect(r.x + r.w * 0.62, ct, r.w * 0.38, gy - ct);
    c.fillStyle = '#3e8a35'; c.fillRect(r.x, ct - 6, r.w * 0.38, 8); c.fillRect(r.x + r.w * 0.62, ct - 6, r.w * 0.38, 8);
    c.fillStyle = '#e8f6ff'; c.fillRect(m - r.w * 0.12, ct, r.w * 0.24, gy - ct);
    c.fillStyle = '#8f8b7c';
    for (const sx of [m - r.w * 0.26, m + r.w * 0.26]) { c.fillRect(sx - 5, ct - 46, 10, 34); c.beginPath(); c.arc(sx, ct - 52, 8, 0, 7); c.fill(); c.fillRect(sx - 8, ct - 12, 16, 6); }
    c.fillStyle = '#4f98cf'; c.fillRect(r.x, gy, r.w, r.y + r.h - gy);
    c.fillStyle = '#8c8576'; c.fillRect(r.x + r.w * 0.14, gy - 6, r.w * 0.72, 14);
  } else if (st.lookout) {                                          // the sea of cloud, the mountaintop, the raised courtyard, the temple + gate
    const sx = x => r.x + r.w * (0.06 + 0.88 * (x + 24) / 1328), sy = y => gy - (500 - y) * 0.22;
    c.fillStyle = '#d8c3e2'; c.fillRect(r.x, gy - 14, r.w, r.y + r.h - gy + 14);
    c.fillStyle = '#8a7c6c'; c.beginPath(); c.moveTo(sx(-24), gy); c.lineTo(sx(1304), gy); c.lineTo(sx(1000), r.y + r.h); c.lineTo(sx(280), r.y + r.h); c.fill();
    c.fillStyle = '#86a352'; c.fillRect(sx(-24), gy - 3, sx(1304) - sx(-24), 4);
    c.fillStyle = '#b6aa9b'; c.fillRect(sx(257), sy(412), sx(1022) - sx(257), gy - sy(412));
    c.fillStyle = '#6a4b38'; c.fillRect(sx(240), sy(412) - 16, sx(620) - sx(240), 16);
    c.fillStyle = '#4a5162'; c.fillRect(sx(156), sy(330), sx(660) - sx(156), 5); c.fillRect(sx(1079), sy(322), sx(1248) - sx(1079), 4);
    c.fillStyle = '#6d635e'; c.fillRect(sx(1100), sy(322), 3, gy - sy(322)); c.fillRect(sx(1226), sy(322), 3, gy - sy(322));
  } else if (st.diner) {                                            // the moon, the lot, the lit-up diner and its road sign
    const sx = x => r.x + r.w * (0.08 + 0.84 * (x - 50) / 1180), sy = y => gy - (500 - y) * 0.22;
    c.fillStyle = '#f4efdf'; c.beginPath(); c.arc(r.x + r.w * 0.12, r.y + r.h * 0.28, 6, 0, 7); c.fill();
    c.fillStyle = '#2c2c30'; c.fillRect(r.x, gy, r.w, r.y + r.h - gy);
    c.fillStyle = '#ffe9b8'; c.fillRect(sx(480), sy(380), sx(1000) - sx(480), gy - sy(380));
    c.fillStyle = '#c92f2a'; c.fillRect(sx(470), sy(358), sx(1010) - sx(470), sy(380) - sy(358));
    c.fillStyle = '#f6c937'; c.fillRect(sx(470), sy(318), sx(1010) - sx(470), sy(358) - sy(318));
    c.fillStyle = '#3a3936'; c.fillRect(sx(296), sy(242), 3, gy - sy(242));
    c.fillStyle = '#f6c937'; c.fillRect(sx(215), sy(150), sx(385) - sx(215), sy(242) - sy(150));
    c.fillStyle = '#c4282a'; c.fillRect(sx(1080), sy(468), sx(1230) - sx(1080), gy - sy(468));
  } else if (st.wasteland) {                                        // the far spires, the butte, the two mesas and the balanced rock
    const sx = x => r.x + r.w * (0.06 + 0.88 * (x + 24) / 1328), sy = y => gy - (500 - y) * 0.22;
    c.fillStyle = '#c99aa8';
    for (const [u, h] of [[0.12, 0.42], [0.3, 0.3], [0.68, 0.38], [0.88, 0.28]]) c.fillRect(r.x + r.w * u, gy - r.h * h, r.w * 0.05, r.h * h);
    c.fillStyle = '#e6c08a'; c.fillRect(r.x, gy - 4, r.w, r.y + r.h - gy + 4);
    c.fillStyle = '#c38a55'; c.beginPath(); c.moveTo(sx(-24), gy); c.lineTo(sx(1304), gy); c.lineTo(sx(1060), r.y + r.h); c.lineTo(sx(220), r.y + r.h); c.fill();
    c.fillStyle = '#ecc892'; c.fillRect(sx(-24), gy - 3, sx(1304) - sx(-24), 4);
    c.fillStyle = '#dca86d';
    for (const [a, b, y] of [[117, 342, 385], [938, 1163, 385], [620, 660, 296]]) c.fillRect(sx(a), sy(y), sx(b) - sx(a), gy - sy(y));
    c.fillRect(sx(533), sy(262), sx(747) - sx(533), 6);
    c.fillStyle = '#f1cf9c';
    for (const [a, b, y] of [[117, 342, 385], [938, 1163, 385], [533, 747, 262]]) c.fillRect(sx(a), sy(y), sx(b) - sx(a), 2);
  } else if (st.pit) {                                              // stone walls both sides
    c.fillStyle = '#3d3a36'; c.fillRect(r.x, r.y, 18, r.h); c.fillRect(r.x + r.w - 18, r.y, 18, r.h);
    c.fillStyle = '#5a5248'; c.fillRect(r.x + 18, gy, r.w - 36, r.h);
  } else {                                                          // a floating slab (+ platforms on Ruins)
    if (st.hell) { c.fillStyle = '#ff5a1a'; c.fillRect(r.x, r.y + r.h - 22, r.w, 22); }
    c.fillStyle = st.hell ? '#1c0807' : '#6b5a4a'; c.beginPath(); c.moveTo(r.x + r.w * 0.12, gy); c.lineTo(r.x + r.w * 0.88, gy); c.lineTo(r.x + r.w * 0.8, gy + 34); c.lineTo(r.x + r.w * 0.2, gy + 34); c.fill();
    c.fillStyle = st.hell ? '#5a0d06' : '#8a7a68';
    for (const p of st.platforms) { const px = r.x + r.w * (0.12 + 0.76 * (p.x - 50) / 1180), pw = r.w * 0.76 * p.w / 1180, py = gy - (500 - p.y) * 0.22; c.fillRect(px, py, pw, 5); }
  }
  c.restore();
}
function drawStageVote() {
  const V = stageVote; if (!V) return;
  sctx.fillStyle = '#121014'; sctx.fillRect(-OX, -OY, SW, SH);
  const g = sctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(214,42,34,0.25)'); g.addColorStop(1, 'rgba(0,0,0,0)'); sctx.fillStyle = g; sctx.fillRect(-OX, -OY, SW, SH);
  const done = V.winner >= 0;
  text(done ? (V.rnd ? 'RANDOM: ' : '') + STAGE_LIST[V.winner].name + '!' : V.solo ? 'PICK A STAGE' : 'VOTE FOR A STAGE', W / 2, 84, 30, '#ffd23f', 'center');
  text(done ? (V.solo ? 'GET READY' : V.tie ? 'A TIE - PICKED AT RANDOM' : 'THE MOST VOTES WINS')
            : V.solo ? 'MOVE = CHOOSE   -   J / A = PICK   -   K / B = BACK TO THE FIGHTERS'
                     : 'MOVE = CHOOSE   -   J / A = VOTE   -   K / B = CHANGE YOUR VOTE', W / 2, 120, 9, '#c9bfc4', 'center');
  for (let k = 0; k <= STAGE_LIST.length; k++) {
    const r = voteRect(k), win = done && (V.winner === k || (V.rnd && k === STAGE_RANDOM())), lose = done && !win, name = stageName(k);
    const glow = win ? 0.6 + 0.4 * Math.sin(menuTime * 10) : 0;
    sctx.fillStyle = win ? `rgba(255,210,63,${glow})` : '#000'; sctx.fillRect(r.x - 4, r.y - 4, r.w + 8, r.h + 8);
    drawStageThumb(k, r);
    if (lose) { sctx.fillStyle = 'rgba(0,0,0,0.6)'; sctx.fillRect(r.x, r.y, r.w, r.h); }
    sctx.fillStyle = 'rgba(0,0,0,0.75)'; sctx.fillRect(r.x, r.y + r.h - 28, r.w, 28);
    text(name, r.x + r.w / 2, r.y + r.h - 9, fitFont(sctx, name, r.w - 12, name.length > 13 ? 8 : 10, s => hudFont(s)), win ? '#ffd23f' : '#ffffff', 'center');
    // who's on it: still choosing = an outlined chip along the top (+ a border each); a locked vote = a filled chip underneath
    let vi = 0, ci = 0;
    V.voters.forEach(i => {
      const col = FIGHTER_INIT[i].color, label = V.nobody ? 'PICK' : 'P' + (i + 1), cw = 40;
      if (V.vote[i] === k) {
        const x = r.x + (vi % 4) * (cw + 5), y = r.y + r.h + 9 + Math.floor(vi / 4) * 26; vi++;
        sctx.fillStyle = col; sctx.fillRect(x, y, cw, 22); text(label, x + cw / 2, y + 16, 9, '#ffffff', 'center');
      } else if (V.vote[i] === undefined && V.cur[i] === k && !done) {
        const x = r.x + 5 + (ci % 4) * (cw + 5), y = r.y + 5 + Math.floor(ci / 4) * 26, o = 3 + ci * 3; ci++;
        sctx.fillStyle = 'rgba(0,0,0,0.75)'; sctx.fillRect(x, y, cw, 22);
        sctx.strokeStyle = col; sctx.lineWidth = 3; sctx.strokeRect(x, y, cw, 22); text(label, x + cw / 2, y + 16, 8, col, 'center');
        sctx.strokeRect(r.x - o, r.y - o, r.w + o * 2, r.h + o * 2);
      }
    });
    if (done && !V.solo && V.counts && V.counts[k]) text(V.counts[k] + (V.counts[k] === 1 ? ' VOTE' : ' VOTES'), r.x + r.w - 4, r.y + r.h + 24, 8, win ? '#ffd23f' : '#8a8490', 'right');
  }
  if (!done && !V.solo) text('VOTING ENDS IN ' + Math.max(0, Math.ceil(VOTE_TIME - V.t)) + 's', W / 2, H - 26, 10, '#ffffff', 'center');
}
function tryStart() {
  if (!allReady()) return;
  if (!netRoom()) return openStageVote();                          // (the STAGE SELECT screen is always next)
  if (netGuest()) { selMsg = { text: 'EVERYONE IS READY - WAITING FOR THE HOST TO START', t: 2 }; return; }
  sbNet.hostStart();
}

function joinDevice(dev) {
  if (watchMode && netRoom()) return;
  // A controller takes the keyboard's slot if the keyboard/mouse hasn't actually picked anything yet
  // (so a solo controller player is always P1), otherwise the first CPU slot
  let slot = null;
  if (dev.startsWith('pad')) {
    const kb = players.find(p => !p.cpu && p.dev === 'keyboard');
    if (kb && !kbActed) slot = kb;
  }
  // online guest: a new player at this computer asks the host for a seat
  if (!slot && netGuest()) return sbNet.addLocal(dev);
  slot = slot || players.find(p => p.cpu && !p.off) || players.find(p => p.off);   // a CPU slot, or switch on P3 / P4
  if (!slot) { if (netRoom()) selMsg = { text: 'THE ROOM IS FULL', t: 1.6 }; return; }
  const i = players.indexOf(slot);
  slot.cpu = false; slot.off = false; slot.dev = dev; slot.carry = i;
  slot.cur = { x: cardScreen(i).x + cardScreen(i).w / 2, y: 300 };
  for (const p of players) if (p !== slot && p.carry === i) p.carry = players.indexOf(p);   // nobody else holds this token now
  selMsg = { text: devLabel(slot) + ' JOINED AS ' + slot.name, t: 1.6 };
  menuSfx('pick');
}
function makeCpu(q) {
  const i = players.indexOf(q);
  q.cpu = true; q.dev = null; q.carry = i;
  menuSfx('back');
}
function selectClick(p) {
  const pt = p.cur, me = players.indexOf(p);
  if (inRect(pt, CONTROLS_BTN)) return openControls('select');
  {                                                  // the ONLINE button (a page button over the canvas): a controller cursor can press it too
    const b = document.getElementById('sbNetBtn');
    if (b && b.style.display !== 'none') {
      const r = b.getBoundingClientRect(), c = canvas.getBoundingClientRect();
      const x0 = (r.left - c.left) * SW / c.width - OX, x1 = (r.right - c.left) * SW / c.width - OX, y0 = (r.top - c.top) * SH / c.height - OY, y1 = (r.bottom - c.top) * SH / c.height - OY;
      if (pt.x >= x0 && pt.x <= x1 && pt.y >= y0 && pt.y <= y1) { b.click(); return; }
    }
  }
  if (netRoom()) {                                  // ONLINE ROOM: invite / leave, and only the host changes the match options
    if (inRect(pt, TURBO_BTN) || inRect(pt, GO_INVITE)) return sbNet.invite();
    if (inRect(pt, GO_WATCH)) return sbNet.leaveRoom();
    if (!netGuest() && inRect(pt, GO_RULES)) { nextNetRule(); menuSfx('pick'); selMsg = { text: 'RULES: ' + rulesLabel(curRules()) + ' - EVERYONE PLAYS BY THE HOST RULES', t: 2.2 }; return; }
    if (!netGuest() && inRect(pt, GO_NET)) { gameOptions.netcode = gameOptions.netcode === 'DELAY' ? 'ROLLBACK' : 'DELAY'; saveOptions(); menuSfx('pick');
      selMsg = { text: gameOptions.netcode === 'DELAY' ? 'NETCODE: DELAY - waits for everyone (steadier on a bad connection)' : 'NETCODE: ROLLBACK - no input lag', t: 2.2 }; return; }
    if (netGuest() && (inRect(pt, TEAMS_BTN) || inRect(pt, GO_PANEL))) {
      selMsg = { text: 'THE HOST PICKS THE STOCKS AND TEAMS', t: 1.8 }; menuSfx('back'); return;
    }
  }
  if (inRect(pt, TEAMS_BTN)) { gameOptions.teams = !gameOptions.teams; saveOptions(); menuSfx('pick');
    selMsg = { text: gameOptions.teams ? 'TEAMS ON - CLICK A TEAM BADGE TO CHANGE TEAM (RED / BLUE / GREEN / YELLOW)' : 'TEAMS OFF - FREE FOR ALL', t: 2.4 }; return; }
  // Game options
  if (goPanelOn() && inRect(pt, GO_LEFT)) return changeStocks(-1);
  if (goPanelOn() && inRect(pt, GO_RIGHT)) return changeStocks(1);
  if (goPanelOn() && inRect(pt, GO_PANEL)) return;
  if (allReady() && inRect(pt, READY_RECT)) return tryStart();
  // Player cards: HMN/CPU switch, CPU level, or pick a token back up
  const ptS = pt;
  for (let i = 0; i < players.length; i++) {
    const c = cardRect(i), q = players[i], pt = toCard(ptS, i);   // (the click, in this card's own space)
    const hostOnly = () => { selMsg = { text: 'ONLY THE HOST CAN CHANGE THE CPUs', t: 1.6 }; menuSfx('back'); };
    // a switched OFF / open seat: clicking anywhere on the card adds a CPU there
    if (q.off) {
      if (!inRect(pt, c)) continue;
      if (netGuest()) { selMsg = { text: 'OPEN SEAT - CLICK INVITE TO GET A FRIEND IN HERE', t: 1.8 }; return; }
      q.off = false; q.cpu = true; q.char = null; p.carry = i; menuSfx('pick'); return;
    }
    if (q.remote) {                                       // someone else's player (online): theirs to change
      if (inRect(pt, c)) { selMsg = { text: q.name + ' IS PLAYING FROM ANOTHER COMPUTER', t: 1.4 }; return; }
      continue;
    }
    if (q.char === 'COLTEN') for (const [k, slot] of [[0, 'gun'], [1, 'melee']]) if (inRect(pt, loadoutRect(c, k))) {   // COLTEN's LOADOUT: next option in that slot
      if (q.cpu && netGuest()) { hostOnly(); return; }
      const nx = cycleLoadout(q, slot);
      selMsg = nx ? { text: 'COLTEN ' + slot.toUpperCase() + ': ' + nx.name, t: 1.4 }
                  : { text: 'THAT TAKES BOTH HANDS - NO GUN (CHANGE THE MELEE SLOT TO GET ONE BACK)', t: 1.8 };
      return;
    }
    if (q.char && CHAR_ALTS[q.char] && inRect(pt, skinRect(c, q))) {   // ALT SKIN: flip between the normal look and the alt
      if (q.cpu && netGuest()) { hostOnly(); return; }
      const AL = altList(q.char); q.alt = ((q.alt | 0) + 1) % (AL.length + 1); menuSfx('pick');   // (cycles: classic -> each alt -> classic)
      selMsg = { text: charName(q.char) + ': ' + (q.alt ? AL[q.alt - 1].name : 'CLASSIC'), t: 1.0 };
      return;
    }
    if (gameOptions.teams && inRect(pt, teamRect(c))) {  // next team
      if (q.cpu && netGuest()) return hostOnly();
      q.team = ((q.team || 0) + 1) % TEAM_COLORS.length; menuSfx('move'); return;
    }
    if (!q.cpu && inRect(pt, presetRectOn(c))) {          // this player's CONTROLS PRESET
      const names = profileNames(); q.profile = names[(names.indexOf(q.profile || 'DEFAULT') + 1) % names.length]; rememberDevPreset(q.dev, q.profile);
      selMsg = { text: q.name + ' NOW USES THE ' + q.profile + ' CONTROLS', t: 1.6 }; menuSfx('move'); return;
    }
    if (inRect(pt, toggleRect(c)) && netRoom()) {          // ONLINE ROOM: CPU -> open seat (host), couch player -> steps out
      if (q.cpu) { if (netGuest()) return hostOnly(); q.off = true; q.char = null; for (const o of players) if (o.carry === i) o.carry = players.indexOf(o); menuSfx('back'); return; }
      if (players.filter(localHuman).length < 2) { selMsg = { text: 'THAT\'S YOU! TO QUIT, CLICK LEAVE ROOM IN GAME OPTIONS', t: 2 }; return; }
      q.off = true; q.cpu = true; q.char = null; q.dev = null; for (const o of players) if (o.carry === i) o.carry = players.indexOf(o);
      selMsg = { text: q.name + ' LEFT THE ROOM (PRESS A ON THAT CONTROLLER TO COME BACK)', t: 2 }; menuSfx('back'); return;
    }
    if (inRect(pt, toggleRect(c))) {
      if (watchMode && !(q.cpu && i >= 2)) selMsg = { text: 'WATCH MODE IS ON - PRESS START ON A CONTROLLER TO PLAY', t: 2.2 };
      else if (q.cpu && i >= 2) { q.off = true; q.char = null; for (const o of players) if (o.carry === i) o.carry = players.indexOf(o); menuSfx('back'); }   // CPU -> OFF (P3 / P4) - in WATCH MODE too
      else if (!q.cpu) {
        const dev = q.dev;
        makeCpu(q);
        // A controller player switching their own slot to CPU wants to fight that CPU:
        // hand the controller over to the keyboard player's slot instead of dropping it
        if (p === q && dev.startsWith('pad')) {
          const kb = players.find(o => !o.cpu && o.dev === 'keyboard');
          if (kb) { kb.dev = dev; selMsg = { text: devLabel(kb) + ' NOW CONTROLS ' + kb.name, t: 2.2 }; }
        }
      }
      else selMsg = { text: 'PRESS A ON A CONTROLLER (OR J) TO JOIN AS ' + q.name, t: 2 };
      return;
    }
    if (localHuman(q) && inRect(pt, devRect(c))) {   // CONTROL METHOD: left half = previous, right half = next
      const pads = getPads().map((g, k) => g && g.connected ? 'pad' + k : null).filter(Boolean);
      const options = ['keyboard', ...pads].filter(dv => dv === q.dev || !players.some(o => o !== q && localHuman(o) && o.dev === dv));
      if (options.length < 2) {
        selMsg = { text: pads.length ? 'EVERY CONTROLLER IS ALREADY BEING USED' : 'NO CONTROLLER CONNECTED - PLUG ONE IN TO PLAY WITH IT', t: pads.length ? 2 : 4, steam: !pads.length && !IS_ANDROID }; menuSfx('back');
        return;
      }
      const d = pt.x < devRect(c).x + devRect(c).w / 2 ? -1 : 1;
      q.dev = options[(options.indexOf(q.dev) + d + options.length) % options.length];
      if (q.dev === 'keyboard') kbActed = true;
      selMsg = { text: q.name + ' NOW PLAYS WITH ' + devLabel(q), t: 1.8 }; menuSfx('pick');
      return;
    }
    if (q.cpu && inRect(pt, levelRect(c))) {
      if (netGuest()) return hostOnly();
      const LV = sandbox ? SANDBOX_LEVELS : CPU_LEVELS;
      q.level = LV[(LV.indexOf(q.level) + 1) % LV.length]; if (sandbox) saveSandboxLevel(q.level); menuSfx('move'); return;
    }
    if (inRect(pt, c)) {                     // click your own card or a CPU's card = pick its token back up
      if (q === p || (q.cpu && !netGuest())) { q.char = null; p.carry = i; menuSfx('back'); }
      else if (q.cpu) hostOnly();
      return;
    }
  }
  // Roster: GRAB a token that's sitting on a fighter (yours, or a CPU's - never another player's) to move it somewhere else
  if (!selHolding(p)) {
    const k = rosterTokenAt(pt);
    if (k >= 0) {
      const q = players[k];
      if (k === me || (q.cpu && !q.off && !q.remote && !netGuest())) { q.char = null; p.carry = k; menuSfx('back'); return; }
      if (q.cpu && netGuest()) { selMsg = { text: 'ONLY THE HOST CAN CHANGE THE CPUs', t: 1.6 }; menuSfx('back'); return; }
      if (!q.cpu) { selMsg = { text: q.name + ' PICKED THAT - ONLY THEY CAN CHANGE IT', t: 1.6 }; menuSfx('back'); return; }
    }
  }
  // Roster: drop the token you're holding on a fighter
  for (let i = 0; i < GRID_TILES; i++) {
    if (!inRect(pt, rosterRect(i))) continue;
    if (i !== RANDOM_TILE && !ROSTER[i]) { selMsg = { text: 'COMING SOON', t: 1.2 }; menuSfx('back'); return; }
    let t = players[p.carry];
    if (p.host) {                                // watch mode host only ever places CPU tokens
      if (!t || !t.cpu || t.off) t = players.find(q => q.cpu && !q.off && !q.char);
      if (!t) { selMsg = { text: 'CLICK A CPU CARD TO CHANGE ITS FIGHTER', t: 1.6 }; return; }
    } else if (!t || (t !== p && !t.cpu)) { p.carry = me; t = p; }
    const pool = ROSTER.filter(Boolean);
    t.char = i === RANDOM_TILE ? pool[Math.floor(realRandom() * pool.length)] : ROSTER[i];
    if (i === RANDOM_TILE) selMsg = { text: 'RANDOM: ' + charName(t.char) + '!', t: 1.4 };
    if (typeof playSpack !== 'function' || !playSpack('selectReady')) menuSfx('pick');   // (the READY chime - see 30-sound-pack.js)
    // Next: pick up any CPU's token that still needs a fighter (like grabbing the CPU coin in Smash)
    const needCpu = netGuest() ? -1 : players.findIndex(q => q.cpu && !q.off && !q.char);
    p.carry = needCpu >= 0 ? needCpu : me;
    return;
  }
}
const selBackHold = {}, SEL_HOLD = 0.9;                           // (how long each device has been holding BACK on the select screen / how long it takes to leave)
let selSeenAt = -1e9;
const escHeld = () => held('Escape');
function selHoldHint() { if (!netRoom()) selMsg = { text: 'HOLD BACK (B / K / ESC) TO GO TO THE MAIN MENU', t: 1.6 }; }
function drawSelHold() {                                          // (the bar filling up while someone holds it)
  const k = Math.max(0, ...Object.values(selBackHold)) / SEL_HOLD;
  if (k < 0.15 || netRoom()) return;
  const w = 420, x = W / 2 - w / 2, y = 78;
  sctx.fillStyle = 'rgba(8,6,6,0.92)'; sctx.fillRect(x - 10, y - 8, w + 20, 46);
  text('KEEP HOLDING FOR THE MAIN MENU', W / 2, y + 12, 10, '#ffd23f', 'center', false);
  sctx.fillStyle = '#3d2f2c'; sctx.fillRect(x, y + 20, w, 10);
  sctx.fillStyle = '#d63a2a'; sctx.fillRect(x, y + 20, w * Math.min(1, k), 10);
}
function selectBack(p) {
  if (p.host) { if (p.carry >= 0) { p.carry = -1; menuSfx('back'); } else selHoldHint(); return; }
  const me = players.indexOf(p);
  if (p.carry !== me) { p.carry = me; menuSfx('back'); return; }     // put the CPU token down
  if (p.char) { p.char = null; menuSfx('back'); return; }
  selHoldHint();                                                     // nothing left to undo (leaving = HOLD it)
}
function selectUpdate(dt) {
  if (selMsg) { selMsg.t -= dt; if (selMsg.t <= 0) selMsg = null; }
  const devs = menuDevices(dt);
  if (netRoom() && tapped('KeyT')) toggleNetTurbo();
  const selNow = performance.now(), opened = selNow - selSeenAt > 250; selSeenAt = selNow;   // (just got here: back still held from the last screen doesn't count till it's let go)
  for (const d of devs) {
    // HOLD BACK (B / circle - or K / Backspace / ESC) to go back to the home screen - a tap only undoes what you've picked
    const back = d.backHeld || (d.dev === 'keyboard' && escHeld());
    if (!back || netRoom()) selBackHold[d.dev] = 0;
    else if (opened) selBackHold[d.dev] = -99;
    else { selBackHold[d.dev] = (selBackHold[d.dev] || 0) + dt; if (selBackHold[d.dev] >= SEL_HOLD) { selBackHold[d.dev] = -99; goHome(); return; } }
    if (d.tap.alt) return openControls('select');
    if (d.tap.turbo && netRoom()) toggleNetTurbo();
    if (watchMode && d.tap.start && !netRoom() && (d.dev !== 'keyboard' || !allReady())) {   // WATCH MODE: START = out of it, and that controller's in
      setWatchMode(false); if (d.dev !== 'keyboard') joinDevice(d.dev); return;
    }
    if (d.tap.start && allReady()) return tryStart();
    if (watchMode) {                               // WATCH MODE: every device drives the one HOST cursor
      host.cur.x = clamp(host.cur.x + d.nav.x * 900 * dt, 8, W - 8);
      host.cur.y = clamp(host.cur.y + d.nav.y * 900 * dt, 8, H - 8);
      if (d.tap.ok) selectClick(host);
      if (d.tap.back || d.tap.esc) selectBack(host);
      const arrow = !goPanelOn() ? 0 : inRect(host.cur, GO_LEFT) ? -1 : inRect(host.cur, GO_RIGHT) ? 1 : 0;
      if ((d.okHeld || (d.dev === 'keyboard' && mouse.down)) && arrow) { d.rep = 1; host.repT = (host.repT || 0) + dt; if (host.repT > 0.4) { host.repT -= 0.05; changeStocks(arrow); } }
      continue;
    }
    let p = players.find(q => !q.cpu && q.dev === d.dev);
    if (!p) {
      if (d.tap.ok || d.tap.start) joinDevice(d.dev);
      else if (d.tap.back || d.tap.esc) selHoldHint();
      continue;
    }
    // move this player's cursor (stick / D-pad / WASD)
    p.cur.x = clamp(p.cur.x + d.nav.x * 900 * dt, 8, W - 8);
    p.cur.y = clamp(p.cur.y + d.nav.y * 900 * dt, 8, H - 8);
    if (d.dev === 'keyboard' && (d.tap.ok || d.tap.back)) kbActed = true;
    if (d.tap.ok) selectClick(p);
    // holding select on a stock arrow keeps changing it (fast way to get to 99)
    const held = d.okHeld || (d.dev === 'keyboard' && mouse.down);
    const arrow = !goPanelOn() ? 0 : inRect(p.cur, GO_LEFT) ? -1 : inRect(p.cur, GO_RIGHT) ? 1 : 0;
    if (held && arrow) { p.repT = (p.repT || 0) + dt; if (p.repT > 0.4) { p.repT -= 0.05; changeStocks(arrow); } }
    else p.repT = 0;
    if (d.tap.back || d.tap.esc) selectBack(p);
    if (d.tap.leave) { makeCpu(p); continue; }
  }
  if (watchMode && !devs.some(d => d.rep)) host.repT = 0;
  // Mouse drives the keyboard player's cursor (or P1's) - or the host cursor in watch mode
  const mp = watchMode ? host : players.find(q => localHuman(q) && q.dev === 'keyboard') || (localHuman(players[0]) ? players[0] : null);
  if (mp) {
    if (mouse.moved) { mp.cur.x = mouse.x; mp.cur.y = mouse.y; mouseUsed = true; }
    if (mouse.click) { mp.cur.x = mouse.x; mp.cur.y = mouse.y; if (mp.dev === 'keyboard') kbActed = true; selectClick(mp); }
    if (mouse.right) selectBack(mp);
  } else if (mouse.click) joinDevice('keyboard');
  mouse.moved = mouse.click = mouse.right = false;
  // a token can only be carried by one cursor
  for (const p of players) if (!p.cpu && players[p.carry] && (!players[p.carry].cpu || players[p.carry].off) && p.carry !== players.indexOf(p)) p.carry = players.indexOf(p);
}

// ---------------- GAME OPTIONS (the panel on the character select) ----------------
//   stocks: lives per player, 1-99 (0 = FREE PLAY: unlimited, like before)
//   cleanHud: hide all the demo/debug text (controls list, demo labels) for real matches
const gameOptions = (() => {
  const d = { stocks: 3, cleanHud: false, stage: -1, teams: false, netcode: 'ROLLBACK', voteV1: true };   // (stage: -1 = picked on the STAGE SELECT screen - arcade / minigames set their own for a fight); teams = 2v2 etc.
  try { const s = JSON.parse(localStorage.getItem('stickman-brawl-options') || 'null'); if (s) return { ...d, ...s, stage: -1 }; } catch (e) {}   // (STAGE VOTE is new: everyone gets it switched on once)
  return d;
})();
function saveOptions() { try { localStorage.setItem('stickman-brawl-options', JSON.stringify(gameOptions)); } catch (e) {} }
// CLEAN MODE: no demo/debug text on screen, debug keys disabled, and any debug effect still running is switched off
function setCleanMode(on) {
  gameOptions.cleanHud = on;
  if (on) {
    cannon.on = false; showHitboxes = false; showControls = false;
    if (demo) endDemo();
    if (timeScale < 1) timeScale = 1;
  } else showControls = true;
  saveOptions();
}
const stockLabel = () => gameOptions.stocks > 0 ? gameOptions.stocks + (gameOptions.stocks === 1 ? ' STOCK' : ' STOCKS') : 'FREE PLAY';

// ---------------- STOCK MATCH: who's left, GAME!, results ----------------
let matchOver = null;           // { winner, t } once only one fighter has lives left
let results = null;             // what the results screen shows
function checkMatchEnd() {
  const left = fighters.filter(f => !f.out && !f.minion);
  // free-for-all: one fighter left. TEAMS: only one team left (its last players don't fight each other)
  const over = matchTeams ? new Set(left.map(f => f.team)).size <= 1 : left.length <= 1;
  if (over && !matchOver) {
    matchOver = { winner: left[0] || null, team: matchTeams && left[0] ? left[0].team : null, t: 0 };
    startSlowmo(1.6);
    shake = Math.max(shake, 18);
    menuSfx('go');
  }
}
function showResults() {
  if (hb && hb.active) { matchOver = null; hbGameOver('ko'); hbLeaveFight(); return; }   // (HUNTER BALL: back to its own screen)
  if (chess && chess.active) { const w = matchOver.winner; matchOver = null; chDuelOver(w); return; }   // (DOODLE CHESS: back to the board)
  if (arcade && arcade.active && arcade.tag) {   // TAG TEAM ARCADE: your side's still standing, and both of theirs are out
    const won = !!matchOver.winner && matchOver.team === 0 && fighters.slice(2, 4).every(f => f.out);
    matchOver = null; tagMatchOver(won); return; }
  if (arcade && arcade.active) {   // ARCADE: a WIN only if you're still standing and they're really out of lives (no star otherwise)
    const me = fighters[0], foe = fighters[1];
    const won = !!matchOver.winner && matchOver.winner === me && !me.out && me.stocks > 0 && !!foe && foe.out && !(foe.stocks > 0);
    matchOver = null; arcadeMatchOver(won); return; }   // ARCADE: on to the next fight (or back to fight 1)
  const team = matchOver.team;
  results = {
    draw: !matchOver.winner && fighters.filter(f => !f.minion).every(f => f.out),   // (everyone went out together)
    winner: matchOver.winner ? fighters.indexOf(matchOver.winner) : -1,
    team,                                                                // TEAMS: the winning team (null in free-for-all)
    rows: fighters.slice(0, REAL_FIGHTERS).map((f, i) => ({ name: f.name, char: f.char, alt: f.alt || 0, color: f.color, stocks: Math.max(0, f.stocks), falls: f.kos, i,
                                                            kills: f.kills || 0, killsOn: { ...(f.killsOn || {}) }, sds: f.sds || 0,
                                                            won: team !== null && team !== undefined ? f.team === team : f === matchOver.winner })),
  };
  matchOver = null; scene = 'results'; menuSfx('go');
}

// ---------------- GAME RULES (picked before a fight: PLAY -> GAME RULES -> character select) ----------------
// Three PRESETS, each remembering its own rules (saved as you change them):
//   MODE:  ULT BALL - transforming still comes from the meter (and keeps its buffs), but you CAN'T use an ultimate while
//                     transformed: the ONLY way to an ultimate is breaking the ULT BALL.
//          ANIME    - the classic rules: full meter = transform, transformed = ultimate.
//   TURBO: the whole game 1.2x faster.
//   BALLS: how often ULT BALLS turn up - LOW / MEDIUM / HIGH (and how likely a rare SECOND one is at the same time).
// (ARCADE: ULT BALL unless you switch it to ANIME on its menu. Sandbox and minigames: ANIME. ONLINE: the HOST's current
//  preset, picked on the select screen.)
const RULE_MODES = [
  { id: 'ultball', name: 'ULT BALL', desc: 'A purple ULT BALL flies around the stage - chase it down and break it to get your ultimate. Transforming still works (just the buffs) - and a held ultimate still goes off while transformed. A good combo on whoever has it knocks it loose: it flies off as a fresh ball and everyone has to chase it down again.' },
  { id: 'anime', name: 'ANIME', desc: 'The classic rules: fill your meter to transform, then use your ultimate while you are transformed.' },
];
const RULE_FREQS = [{ id: 'low', name: 'LOW' }, { id: 'med', name: 'MEDIUM' }, { id: 'high', name: 'HIGH' }];
const rules = (() => {
  const d = { cur: 0, presets: [1, 2, 3].map(n => ({ name: 'PRESET ' + n, mode: 'ultball', freq: 'med', stocks: gameOptions.stocks, turbo: savedTurbo(), clean: false, watch: false })) };
  try { const s = JSON.parse(localStorage.getItem('dbRules') || 'null'); if (s && Array.isArray(s.presets) && s.presets.length === 3) { s.presets.forEach(q => { if (!q.freq) q.freq = 'med'; if (q.stocks === undefined) q.stocks = gameOptions.stocks; /* (STOCKS: new on the presets - each starts with what the select screen had) */ if (q.turbo === undefined) q.turbo = savedTurbo(); if (q.clean === undefined) q.clean = !!gameOptions.cleanHud; if (q.watch === undefined) q.watch = false; }); return { ...d, ...s }; } } catch (e) {}
  return d;
})();
function saveRules() { try { localStorage.setItem('dbRules', JSON.stringify(rules)); } catch (e) {} }
const curRules = () => rules.presets[rules.cur] || rules.presets[0];
let rulesFor = false;                     // (true when the fight came from PLAY - the offline way in that uses the rules)
let matchRules = { mode: 'anime', freq: 'med' };   // the rules THIS match is played under
let netRulesNext = null;                  // (ONLINE: the host's rules, handed over with the match start)
let rulesSel = 6;
const ultBallMode = () => matchRules.mode === 'ultball';
const RULE_ROWS = 9;                      // PRESET, MODE, ULT BALLS, STOCKS, TURBO, CLEAN MODE, WATCH CPUs, MONITORS, FIGHT!
const ruleRect = k => ({ x: W / 2 - 300, y: 142 + k * 53, w: 600, h: 46 });
function cycleRule(P, key, k) {
  const L = key === 'mode' ? RULE_MODES : RULE_FREQS, i = L.findIndex(m => m.id === P[key]);
  P[key] = L[(Math.max(0, i) + k + L.length) % L.length].id;
}
function rulesStep(k) {
  if (rulesSel === 0) rules.cur = (rules.cur + k + rules.presets.length) % rules.presets.length;
  else if (rulesSel === 1) cycleRule(curRules(), 'mode', k);
  else if (rulesSel === 2) cycleRule(curRules(), 'freq', k);
  else if (rulesSel === 3) { const P = curRules(); P.stocks = (((P.stocks ?? 3) + k) % 100 + 100) % 100; }   // (0 = FREE PLAY, 1..99, wraps)
  else if (rulesSel === 4) curRules().turbo = !curRules().turbo;
  else if (rulesSel === 5) curRules().clean = !curRules().clean;
  else if (rulesSel === 6) curRules().watch = !curRules().watch;
  else if (rulesSel === 7) { const L = [0, 2, 3, 4], P = curRules(); P.monitors = L[(Math.max(0, L.indexOf(P.monitors || 0)) + k + L.length) % L.length]; }   // (one fight across 2+ monitors: js/88)
  else return;
  saveRules(); menuSfx('move');
}
function rulesGo() {
  scene = 'select'; menuSfx('go'); for (const q of players) if (!CPU_LEVELS.includes(q.level)) q.level = 'AI NORMAL';
  const P = curRules();                                          // (this preset's CLEAN MODE + WATCH CPUs - they used to be switches on the select screen)
  if (!!gameOptions.cleanHud !== !!P.clean) setCleanMode(!!P.clean);
  if (!!watchMode !== !!P.watch) setWatchMode(!!P.watch);
  if (P.stocks !== undefined && gameOptions.stocks !== P.stocks) { gameOptions.stocks = P.stocks; saveOptions(); }   // (this preset's STOCKS)
}
const rulesRep = {};                      // (per device: how long LEFT / RIGHT has been held on STOCKS)
function rulesUpdate(dt) {
  for (const d of menuDevices(dt)) {
    if (d.tap.up) { rulesSel = (rulesSel + RULE_ROWS - 1) % RULE_ROWS; menuSfx('move'); }
    if (d.tap.down) { rulesSel = (rulesSel + 1) % RULE_ROWS; menuSfx('move'); }
    if (d.tap.left) rulesStep(-1);
    if (d.tap.right) rulesStep(1);
    if (rulesSel === 3 && d.nav.x) {                            // STOCKS: hold LEFT / RIGHT to scroll fast (like the old arrows did)
      let r = (rulesRep[d.dev] || 0) + dt; if (r > 0.4) { r -= 0.05; rulesStep(Math.sign(d.nav.x)); }
      rulesRep[d.dev] = r;
    } else rulesRep[d.dev] = 0;
    if (d.tap.start || (d.tap.ok && rulesSel === RULE_ROWS - 1)) { rulesGo(); return; }
    if (d.tap.ok) rulesStep(1);
    if (d.tap.back || d.tap.esc) { goHome(); return; }
  }
  if (mouse.moved || mouse.click) for (let k = 0; k < RULE_ROWS; k++) { const r = ruleRect(k); if (inRect(mouse, r)) {
    if (rulesSel !== k && mouse.moved) menuSfx('move'); rulesSel = k;
    if (mouse.click) { if (k === RULE_ROWS - 1) { mouse.click = false; rulesGo(); return; } rulesStep(mouse.x > r.x + r.w / 2 ? 1 : -1); }
  } }
  if (mouse.right) goHome();
  mouse.click = mouse.right = mouse.moved = false;
}
function drawRules() {
  const th = menuTheme(), px = th === 'pixel', sk = th === 'sketch';
  const F = (sz, bold) => px ? `${Math.max(8, Math.round(sz * 0.5))}px ${PX_FONT}` : sk ? `${sz}px ${DOODLE_FONT}` : `${bold ? 'italic ' : ''}${sz}px ${CG_FONT}`;
  const ink = sk ? INK : '#ffffff', dim = sk ? '#5a5470' : '#c9bfc4';
  withMenuDrawing(() => {
    if (sk) drawNotebook(); else if (px) { drawPXBackground(); blitPX(); } else drawCGBackground();
    sctx.textAlign = 'center'; sctx.font = F(60, true);
    sctx.fillStyle = sk ? 'rgba(29,27,42,0.9)' : '#000'; sctx.fillText('GAME RULES', W / 2 + 4, 92 + 4);
    sctx.fillStyle = sk ? MARKERS[0] : '#ffffff'; sctx.fillText('GAME RULES', W / 2, 92);
    sctx.font = F(16); sctx.fillStyle = dim; sctx.fillText('Pick a preset and set it up - every change is saved to that preset.', W / 2, 128);
    const P = curRules(), M = RULE_MODES.find(m => m.id === P.mode) || RULE_MODES[0], Fq = RULE_FREQS.find(q => q.id === P.freq) || RULE_FREQS[1];
    const ub = P.mode === 'ultball';
    const rows = [['PRESET', P.name], ['MODE', M.name], ['ULT BALLS', ub ? Fq.name : '-'], ['STOCKS', P.stocks > 0 ? String(P.stocks) : 'FREE PLAY'], ['TURBO', P.turbo ? 'ON  x' + TURBO_SPEED : 'OFF'], ['CLEAN MODE', P.clean ? 'ON' : 'OFF'], ['WATCH CPUs', P.watch ? 'ON' : 'OFF'], ['MONITORS', P.monitors ? String(P.monitors) : 'OFF'], [null, 'FIGHT!']];
    rows.forEach(([lab, val], k) => {
      const r = ruleRect(k), on = k === rulesSel, off = k === 2 && !ub;
      if (sk) { if (on) { sctx.fillStyle = 'rgba(255,224,40,0.7)'; sctx.fillRect(r.x, r.y, r.w, r.h); } doodleRect(r.x, r.y, r.w, r.h, k + 80, INK, on ? 3 : 1.5); }
      else slantRect(r.x, r.y, r.w, r.h, 12, on ? (k === RULE_ROWS - 1 ? '#d62a22' : (k === 1 || k === 2) && ub ? '#7a2cc8' : '#2a6ad6') : 'rgba(20,16,18,0.88)');
      if (lab) {
        sctx.textAlign = 'left'; sctx.font = F(18, true); sctx.fillStyle = on ? (sk ? INK : '#ffe9e0') : dim; sctx.fillText(lab, r.x + 26, r.y + 33);
        sctx.textAlign = 'center'; sctx.font = F(28, true); sctx.fillStyle = off ? dim : on ? (sk ? INK : '#ffffff') : ink; sctx.fillText(off ? val : '<  ' + val + '  >', r.x + r.w / 2 + 50, r.y + 36);
      } else { sctx.textAlign = 'center'; sctx.font = F(34, true); sctx.fillStyle = on ? (sk ? INK : '#ffffff') : ink; sctx.fillText(val, r.x + r.w / 2, r.y + 38); }
    });
    sctx.font = F(14); sctx.fillStyle = dim; sctx.textAlign = 'center';             // (what the mode does, wrapped)
    const desc = rulesSel === 3 ? 'STOCKS: how many lives everyone gets (FREE PLAY = no limit). Hold LEFT / RIGHT to scroll fast.' : rulesSel === 5 ? 'CLEAN MODE: no demo / debug text on screen and the debug keys switched off - for real matches.'
               : rulesSel === 6 ? 'WATCH CPUs: every slot is a CPU - pick their fighters and levels, then sit back and watch. START on a controller = back in the game.'
               : rulesSel === 7 ? 'MONITORS: one fight across 2 or more monitors, each a different stage - jump off the side of one and onto the next. You pick the stages after FIGHT!' : M.desc;
    const words = desc.split(' '); let line = '', ly = ruleRect(RULE_ROWS - 1).y + ruleRect(0).h + 24;
    for (const w of words) { const t = line ? line + ' ' + w : w; if (sctx.measureText(t).width > 940) { sctx.fillText(line, W / 2, ly); ly += 19; line = w; } else line = t; }
    if (line) sctx.fillText(line, W / 2, ly);
    sctx.font = F(15); sctx.fillText('UP / DOWN = PICK   -   LEFT / RIGHT = CHANGE   -   J / ENTER = FIGHT   -   K / ESC = BACK', W / 2, H - 16);
  });
}
const rulesLabel = R => R.mode === 'ultball' ? 'ULT BALL ' + ({ low: 'LOW', med: 'MED', high: 'HIGH' }[R.freq] || 'MED') : 'ANIME';
function nextNetRule() {                  // (ONLINE ROOM, the host: ULT BALL LOW -> MED -> HIGH -> ANIME -> ...)
  const P = curRules(), order = [['ultball', 'low'], ['ultball', 'med'], ['ultball', 'high'], ['anime', P.freq || 'med']];
  const i = order.findIndex(([m, q]) => m === P.mode && (m === 'anime' || q === P.freq));
  const [m, q] = order[(i + 1) % order.length]; P.mode = m; P.freq = q; saveRules();
}

// ---------------- THE ULT BALL (ULT BALL mode) ----------------
// A purple ball with a U flies around over the stage - FAST, and it DODGES away from anyone who gets close, so you have
// to chase it down. Every ball picks its own FLIGHT (a figure-8, big swoops, a zig-zag, loops, or wandering) with its
// own size, speed and direction, so it never flies the same way twice. Hit it to crack it: a GOOD hit (UB.good damage
// or more) takes HALF of it, so an even fight needs 2 good hits (it was 4); weaker hits count for less (very light ones, less
// again). Whoever's BEHIND on stocks gets a pity bonus on every hit. Break it and you HOLD YOUR ULTIMATE (a glowing
// purple outline) until you use it. Land a combo on the holder - about 5 good hits in a row (fewer if you're behind on
// stocks) - and you KNOCK IT LOOSE: it flies out of them as a fresh ball (its timer starting over) for everyone to chase. KO'd while holding it = lost. Nobody breaks it in UB.life seconds = it FLIES OFF the screen
// (so keeping your opponent busy long enough can stop them getting it).
// HOW OFTEN they come is a rule (LOW / MEDIUM / HIGH) - and now and then a SECOND one turns up at the same time (more
// likely with more than 2 players, who can also have one out while someone's holding one).
const UB = { r: 30, hp: 20, good: 10, weak: 6, weakMul: 0.6, pity: 0.35, speed: 185, maxV: 490, knock: 0.85,  // (knock: how far a hit sends it. Dec 2026: it dodged a tad too well - maxV 520, push 1100, dart 420 every 1.1s, knock 1)
             flee: { near: 230, push: 975 }, dart: { near: 145, v: 370, cd: 1.3 },
             clone: 0.5, bossClone: 0.2, boss: 0.7,   // (a COLBALIAS CLONE's hit on it counts for this much of a hit - the arcade boss's clones: less; the arcade boss's OWN hits: this much)
             steal: 5, stealGap: 1.8, stealHit: 4.5, life: 45,   // (steal: hits in a row to KNOCK THE BALL LOOSE (4 -> 5) - any hit of stealHit% counts as a whole one)
             freq: { low: { next: [30, 42], dbl: 0.02 }, med: { next: [15, 21], dbl: 0.035 }, high: { next: [5, 9], dbl: 0.06 } }, dblMulti: 2.5 };   // (dbl: the chance each spawn brings a SECOND one - x dblMulti with 3+ players)
// ULTIMATES IN ULT BALL MODE are rarer - so some are BUFFED there (ANIME mode keeps them as they were):
//   LANCE's Final Kamehameha: charges in UB_ULT.kameWind of the time, the beam shoots out faster - and it's a sure KO
//   CAPTAIN HEEL's Dead Man's Deck Match: UB_ULT.heelDeck x power
//   HUNTER's Eraser Cannon: a DIRECT hit with the ball is a sure KO on anyone at 140%+ (under that, or blowing up on the stage: the normal blast)
//   COLBY's Hakai: erases anyone at UB_ULT.hakaiKill% or more (ANIME: HAKAI.kill)
//   EVERYTHING ELSE: UB_ULT.dmg x damage (the ones above - and Colbalias's two unblockable ones - already have their buff)
const UB_ULT = { dmg: 1.5, kameWind: 0.45, kameGrow: 16000, heelDeck: 1.3, hakaiKill: 200 };
const ultBalls = [];
let ubTimer = 0, ubArmed = false, ubDoubleT = 0;
const ubRand = R => R[0] + Math.random() * (R[1] - R[0]);
const ubFreq = () => UB.freq[matchRules.freq] || UB.freq.med;
const ubMulti = () => fighters.filter(f => !f.minion).length > 2;
function resetUltBall() {
  ultBalls.length = 0; ubTimer = ubRand(ubFreq().next) * 0.55; ubArmed = false; ubDoubleT = 0;
  for (const f of fighterPool) { f.ultBall = false; f.ubSteal = null; f.ubD0 = 0; }
}
// where a ball flies: over the stage - on the flat stages (where the floor runs out past the KO lines) over the MIDDLE of it
const ubL = () => wideFloor() ? STAGE_HOME.x - 150 : STAGE.x, ubR = () => wideFloor() ? STAGE_HOME.x + STAGE_HOME.w + 150 : STAGE.x + STAGE.w;
const UB_PATHS = ['eight', 'swoop', 'zigzag', 'loops', 'wander'];
function spawnUltBall(at) {
  const sx = at ? at.x : lerp(ubL(), ubR(), 0.12 + 0.76 * Math.random()), sy = at ? at.y : STAGE.y - 200 - Math.random() * 220;
  const B = { id: Math.random(), x: sx, y: sy, vx: at ? at.vx : (Math.random() - 0.5) * 300, vy: at ? at.vy : (Math.random() - 0.5) * 200, hp: UB.hp, age: 0, flash: 0, hitFx: 0, squash: 0, spin: 0,
              path: UB_PATHS[(Math.random() * UB_PATHS.length) | 0], ph: Math.random() * Math.PI * 2, rate: 0.6 + Math.random() * 0.6,
              ax: 0.3 + Math.random() * 0.2, ay: 90 + Math.random() * 110, cy: STAGE.y - 230 - Math.random() * 110, dir: Math.random() < 0.5 ? -1 : 1,
              ang: Math.random() * Math.PI * 2, wt: 0, dartCD: 0, cracks: [] };
  ultBalls.push(B);
  if (at) return B;                                                  // (knocked loose: the caller says so)
  painTexts.push({ x: B.x, y: B.y - 60, t: 1.2, max: 1.2, text: 'ULT BALL!', big: true });
  sfx.parry(); ring(B.x, B.y);
}
function ubOwner(f) { if (f && f.minion) f = f.owner; return f && fighters.includes(f) && !f.minion ? f : null; }
const ubBehind = (o, vs) => { const S = vs.filter(t => isFinite(t.stocks)); if (!isFinite(o.stocks) || !S.length) return 0; return Math.max(0, Math.max(...S.map(t => t.stocks)) - o.stocks); };
// a hit on a ball: dmg = how hard the hit was. Returns true if it counted (a shot stops there)
function ubHit(B, f, dmg, dir) {
  const o = ubOwner(f);
  if (!B || B.age < 0.5 || !o || o.ultBall || o.respawnTimer > 0) return false;
  let c = Math.min(dmg, UB.good) * (dmg < UB.weak ? UB.weakMul : 1);
  if (f.minion) c *= o.arcadeBoss ? UB.bossClone : UB.clone;          // (his clones chip it - they don't break it for him)
  else if (o.arcadeBoss) c *= UB.boss;                                 // (the boss hits HARD - not that hard on the ball, or you'd never get one)
  c *= 1 + UB.pity * ubBehind(o, fighters.filter(t => t !== o && !t.minion && !allies(o, t)));   // (the PITY bonus: behind on stocks)
  B.hp -= c;
  // THE HIT - make it OBVIOUS: a white flash, a squash, a shockwave ring, an impact star, shards, a crack, a tiny freeze
  const big = Math.min(1, dmg / UB.good);
  B.flash = 0.16; B.hitFx = 0.22; B.squash = 0.35 + 0.35 * big; B.hitDir = dir || 1;
  B.vx += (dir || 1) * (220 + dmg * 30) * UB.knock; B.vy -= (80 + dmg * 8) * UB.knock;
  B.cracks.push({ a: Math.random() * Math.PI * 2, l: 0.5 + Math.random() * 0.5, k: (Math.random() * 3) | 0 });
  ring(B.x, B.y); if (big > 0.7) ring(B.x, B.y);
  burst(B.x, B.y, ['#ffffff', '#e2b8ff', '#b35cff', '#7a2cff'], 10 + Math.round(dmg * 1.6), 0, Math.PI, 420 + dmg * 30, { grav: 300 });
  painTexts.push({ x: B.x + (Math.random() - 0.5) * 20, y: B.y - UB.r - 14, t: 0.45, max: 0.45, text: big > 0.7 ? 'CRACK!' : 'TINK', big: big > 0.7 });
  hitstop = Math.max(hitstop, 0.03 + 0.05 * big); shake = Math.max(shake, 3 + 6 * big);
  sfx.hit(0.4 + 0.6 * big); if (big > 0.7) sfx.clash(false);
  if (B.hp <= 0) captureUltBall(B, o);
  return true;
}
function captureUltBall(B, f) {
  const i = ultBalls.indexOf(B); if (i >= 0) ultBalls.splice(i, 1);
  f.ultBall = true; f.ubSteal = null; f.ubD0 = f.damage;
  for (let k = 0; k < 3; k++) ring(B.x, B.y);
  burst(B.x, B.y, ['#c77dff', '#ffffff', '#7a2cff', '#f3dcff'], 40, 0, Math.PI, 700, { grav: 0 });
  impactFrame = Math.max(impactFrame, 0.08); impactAt = { x: B.x, y: B.y, ang: 0, all: true, focus: false };
  hitstop = Math.max(hitstop, 0.12); shake = Math.max(shake, 12); sfx.parry(); sfx.clash(true);
  painTexts.push({ x: f.x, y: f.y - 160, t: 1.4, max: 1.4, text: 'ULTIMATE READY!', big: true, ult: true });
}
// THE HOLDER getting hit: every hit they take counts for whoever hit them - keep it going (no more than UB.stealGap
// between hits) and UB.steal hits (fewer if you're behind on stocks) KNOCKS THE BALL LOOSE: nobody has it - it pops out of
// them as a fresh ball (full strength, its timer starting over), flying off away from the hitter, and it's a race for it. (Counted from their damage each
// step, so throws, grabs, beams, everything counts.)
function ubTrackHolder(f) {
  const d = f.damage - (f.ubD0 || 0); f.ubD0 = f.damage;
  if (d <= 0) return;
  const by = (time - (f.lastHitAt ?? -9) < 1.5) ? ubOwner(f.lastHitBy) : null;
  if (!by || by === f || allies(by, f) || by.ultBall) return;
  let c = d >= UB.stealHit ? 1 : d >= 2 ? 0.8 : d / 3;              // (it is the HITS that count: a real hit = 1, a light one = 0.8, a chip tick = less)
  c *= 1 + UB.pity * ubBehind(by, [f]);
  const S = f.ubSteal;
  if (S && S.by === by && time - S.at < UB.stealGap) { S.v += c; S.at = time; } else f.ubSteal = { by, v: c, at: time };
  if (f.ubSteal.v >= UB.steal - 1e-6) {
    f.ultBall = false; f.ubSteal = null;
    const away = Math.sign(f.x - by.x) || f.face || 1;
    const bx = clamp(f.x + away * 20, ubL() + 40, ubR() - 40), byy = Math.min(f.y - 90, STAGE.y - 120);
    spawnUltBall({ x: bx, y: byy, vx: away * 520, vy: -420 });       // KNOCKED LOOSE: a fresh ball, flying off - chase it down
    burst(bx, byy, ['#c77dff', '#ffffff', '#7a2cff'], 30, 0, Math.PI, 600, { grav: 0 }); ring(bx, byy); ring(bx, byy); sfx.clash(true);
    hitstop = Math.max(hitstop, 0.06); shake = Math.max(shake, 8);
    painTexts.push({ x: f.x, y: f.y - 160, t: 1.4, max: 1.4, text: 'ULT KNOCKED LOOSE!', big: true, ult: true });
  }
}
// spending it: the ultimate, at full power - and the meter (the TRANSFORMATION bar) is left as it was
function useUltBall(f, inp) {
  const keep = f.ult || 0, floor = f.tfFloor;
  f.ultBall = false; f.ubSteal = null;
  // (the power has to be right BEFORE it starts: some ultimates - the Flame Dragon - lock theirs in on the first frame, and
  //  were going out at whatever the meter said: HALF power on an empty bar)
  f.ubUlting = true; startUltimate(f, !!inp.down, !!inp.up, !!inp.dir); f.ubUlting = false;
  f.ult = keep; if (floor !== undefined) f.tfFloor = floor;
}
// ready for an ultimate right now? (ULT BALL: holding the ball and NOT transformed. ANIME: the meter, as always)
const ultReadyFor = f => ultBallMode() ? !!f.ultBall
  : (f.transformed ? f.ult > ((f.look && f.look.doubleUlt) ? (f.tfFloor || 0) : 0) : f.ult >= ULT_MAX);
// where a ball's FLIGHT wants it right now (its own path, picked when it appeared)
function ubPathTarget(B) {
  const cx = (ubL() + ubR()) / 2, hw = (ubR() - ubL()) * B.ax, t = B.age * B.rate + B.ph, d = B.dir;
  switch (B.path) {
    case 'eight':  return { x: cx + d * Math.sin(t) * hw, y: B.cy + Math.sin(2 * t) * B.ay * 0.6 };
    case 'swoop':  return { x: cx + d * Math.sin(t * 0.7) * hw * 1.3, y: B.cy + Math.cos(t * 1.4) * B.ay };
    case 'zigzag': { const u = ((t / Math.PI) % 2 + 2) % 2, tri = u < 1 ? u : 2 - u; return { x: cx + d * (tri * 2 - 1) * hw * 1.2, y: B.cy + Math.sin(t * 3) * B.ay * 0.7 }; }
    case 'loops':  return { x: cx + d * Math.sin(t * 0.5) * hw + Math.cos(t * 2.2) * 90, y: B.cy + Math.sin(t * 2.2) * 90 };
    default:       return null;
  }
}
function updateUltBall(dt) {
  if (!ultBallMode()) return;
  for (const f of fighters) {
    if (!f.ultBall) continue;
    if (f.out || f.respawnTimer > 0 || f.minion) { f.ultBall = false; f.ubSteal = null; continue; }   // (KO'd with it: it's lost)
    ubTrackHolder(f);
    if (Math.random() < dt * 10) burst(f.x + (Math.random() - 0.5) * 40, f.y - Math.random() * 90, ['#c77dff', '#ffffff'], 1, -Math.PI / 2, 0.4, 120, { grav: -220 });
  }
  // SPAWNING: the timer runs while there's room for another (1v1: one at a time; more players: two)
  const F = ubFreq(), multi = ubMulti(), cap = multi ? 2 : 1;
  const inPlay = ultBalls.length + fighters.filter(f => f.ultBall).length;
  if (inPlay >= cap) { if (!ubArmed) { ubArmed = true; ubTimer = ubRand(F.next); } }
  else { ubArmed = false; if ((ubTimer -= dt) <= 0) { spawnUltBall(); ubTimer = ubRand(F.next); if (Math.random() < F.dbl * (multi ? UB.dblMulti : 1)) ubDoubleT = 1.5 + Math.random() * 3; } }
  if (ubDoubleT > 0 && (ubDoubleT -= dt) <= 0 && ultBalls.length < 2) spawnUltBall();   // (the rare SECOND ball)
  for (let i = ultBalls.length - 1; i >= 0; i--) { const B = ultBalls[i]; if (B.leaving && (B.x < BLAST.left - 200 || B.x > BLAST.right + 200 || B.y < BLAST.top - 200)) ultBalls.splice(i, 1); }   // (gone)
  for (const B of ultBalls) {
    B.age += dt; B.flash = Math.max(0, B.flash - dt); B.hitFx = Math.max(0, B.hitFx - dt); B.squash = Math.max(0, B.squash - dt * 2.5); B.spin += dt * 2.6;
    B.dartCD = Math.max(0, B.dartCD - dt);
    if (B.age > UB.life) {                                            // TIME'S UP: it flies off the screen
      if (!B.leaving) { B.leaving = Math.sign(B.x - (STAGE.x + STAGE.w / 2)) || 1; painTexts.push({ x: B.x, y: B.y - 60, t: 1, max: 1, text: 'IT GOT AWAY!', big: false }); }
      B.vx = approach(B.vx, B.leaving * UB.maxV * 1.4, 900 * dt); B.vy = approach(B.vy, -UB.maxV * 0.7, 700 * dt);
      B.x += B.vx * dt; B.y += B.vy * dt;
      continue;
    }
    let tvx, tvy;
    const T = ubPathTarget(B);
    if (T) { tvx = clamp((T.x - B.x) * 2.2, -UB.speed * 1.6, UB.speed * 1.6); tvy = clamp((T.y - B.y) * 2.2, -UB.speed, UB.speed); }
    else { if ((B.wt -= dt) <= 0) { B.wt = 0.6 + Math.random() * 1.2; B.ang = Math.random() * Math.PI * 2; } tvx = Math.cos(B.ang) * UB.speed; tvy = Math.sin(B.ang) * UB.speed * 0.6; }
    B.vx = approach(B.vx, tvx, 420 * dt); B.vy = approach(B.vy, tvy, 420 * dt);
    for (const f of fighters) {                                       // IT DODGES: pushed away from anyone close - and DARTS off if they get right on it
      if (f.respawnTimer > 0 || f.out || f.ultBall) continue;
      const dx = B.x - f.x, dy = B.y - (f.y - 50), dd = Math.hypot(dx, dy) || 1;
      if (dd < UB.flee.near) { const k = 1 - dd / UB.flee.near; B.vx += dx / dd * UB.flee.push * k * dt; B.vy += dy / dd * UB.flee.push * k * dt * 0.7; }
      if (dd < UB.dart.near && !B.dartCD) { B.dartCD = UB.dart.cd; B.vx += dx / dd * UB.dart.v; B.vy += (dy / dd) * UB.dart.v * 0.6 - 90; }
    }
    const sp = Math.hypot(B.vx, B.vy); if (sp > UB.maxV) { B.vx *= UB.maxV / sp; B.vy *= UB.maxV / sp; }
    B.x += B.vx * dt; B.y += B.vy * dt;
    const L = ubL() + 60, R = ubR() - 60, Tp = STAGE.y - 470, D = STAGE.y - 70;   // (stays over the stage - not right at the edges)
    if (B.x < L) { B.x = L; B.vx = Math.abs(B.vx) * 0.8; B.ang = Math.PI - B.ang; }
    if (B.x > R) { B.x = R; B.vx = -Math.abs(B.vx) * 0.8; B.ang = Math.PI - B.ang; }
    if (B.y < Tp) { B.y = Tp; B.vy = Math.abs(B.vy) * 0.8; B.ang = -B.ang; }
    if (B.y > D) { B.y = D; B.vy = -Math.abs(B.vy) * 0.8; B.ang = -B.ang; }
  }
}
// ---- hits on the balls (melee hitboxes, a move's own hits, shots) ----
// EVERY attack that does its own hit check (instead of using plain hitboxes) calls this too, or it would go straight through
// the ball. bag = whatever remembers what it has already hit (the action, the thrown weapon...), key = which hit of it this
// is, every = seconds before that hit can land again (0 = once).
function ubSweep(o, x, y, r, dmg, dir, bag, key, every = 0) {
  if (!ultBalls.length || !o) return false;
  const seen = bag.ubSeen || (bag.ubSeen = {}); let any = false;
  for (const B of ultBalls.slice()) {
    const k = key + ':' + B.id;
    if (seen[k] !== undefined && (!every || time - seen[k] < every)) continue;
    if (Math.hypot(x - B.x, y - B.y) >= r + UB.r) continue;
    if (ubHit(B, o, dmg, dir)) { seen[k] = time; any = true; }
  }
  return any;
}
function ubMelee(f, a, h, hx, hy, r, blade) {
  if (!ultBalls.length) return;
  const dmg = (h.dmg || 0) * (a.mult || 1) * powerOf(f), key = 'm' + (h.group || 0);
  if (ubSweep(f, hx, hy, r, dmg, f.face, a, key) || !blade) return;
  for (let k = 0; k <= 8; k++) if (ubSweep(f, lerp(blade.a.x, blade.b.x, k / 8), lerp(blade.a.y, blade.b.y, k / 8), blade.r, dmg, f.face, a, key)) return;   // (the drawn blade hits it too, like it hits fighters)
}
function ubFx(f, a, x, y, r, h, dir, grp) { ubSweep(f, x, y, r, (h.dmg || 0) * (a.mult || 1) * powerOf(f), dir, a, 'f' + grp); }
function ubShot(s) {
  if (!ultBalls.length || s.ubDone || !s.owner) return false;
  for (const B of ultBalls) if (Math.hypot(s.x - B.x, s.y - B.y) < (s.r || 8) + UB.r && ubHit(B, s.owner, (s.dmg || 2) * (s.mult || 1), Math.sign(s.vx) || 1)) { s.ubDone = true; return true; }
  return false;
}
function ubSphere(x, y, rx, ry, flash) {
  const R = Math.max(rx, ry);
  const sg = ctx.createRadialGradient(x - rx * 0.35, y - ry * 0.35, R * 0.1, x, y, R);
  sg.addColorStop(0, flash ? '#ffffff' : '#f3dcff'); sg.addColorStop(0.35, flash ? '#ffffff' : '#b35cff'); sg.addColorStop(1, flash ? '#d9a8ff' : '#4a0f86');
  ctx.fillStyle = sg; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#2a0650'; ctx.lineWidth = Math.max(1.5, R * 0.08); ctx.stroke();
  ctx.font = Math.round(ry * 1.3) + 'px ' + MARKER_FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(2, R * 0.14); ctx.strokeStyle = '#2a0650'; ctx.strokeText('U', x, y + ry * 0.06);
  ctx.fillStyle = '#ffffff'; ctx.fillText('U', x, y + ry * 0.06); ctx.textBaseline = 'alphabetic';
}
function drawUltBall() {
  if (!ultBallMode() || !ultBalls.length) return;
  ctx.save();
  for (const B of ultBalls) {
    const s = Math.min(1, B.age / 0.5), R = UB.r * s * (1 + 0.05 * Math.sin(time * 6));
    const q = B.squash, rx = R * (1 + q * 0.5), ry = R * (1 - q * 0.4);
    const g = ctx.createRadialGradient(B.x, B.y, R * 0.3, B.x, B.y, R * 2.3);
    g.addColorStop(0, 'rgba(190,90,255,0.55)'); g.addColorStop(1, 'rgba(120,30,200,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(B.x, B.y, R * 2.3, 0, Math.PI * 2); ctx.fill();
    ubSphere(B.x, B.y, rx, ry, B.flash > 0);
    ctx.strokeStyle = 'rgba(30,0,50,0.75)'; ctx.lineWidth = 1.6;      // (CRACKS - more of them the closer it is to breaking)
    for (const c of B.cracks) {
      const x0 = B.x + Math.cos(c.a) * R * 0.15, y0 = B.y + Math.sin(c.a) * R * 0.15, x1 = B.x + Math.cos(c.a) * R * 0.95 * c.l, y1 = B.y + Math.sin(c.a) * R * 0.95 * c.l;
      const mx = (x0 + x1) / 2 + Math.cos(c.a + 1.6) * 5 * (c.k - 1), my = (y0 + y1) / 2 + Math.sin(c.a + 1.6) * 5 * (c.k - 1);
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(mx, my); ctx.lineTo(x1, y1); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;     // (bands swirling round it)
    for (let k = 0; k < 2; k++) { ctx.beginPath(); ctx.ellipse(B.x, B.y, R * 1.2, R * 0.38, B.spin + k * Math.PI / 2, 0, Math.PI); ctx.stroke(); }
    if (B.hitFx > 0) {                                               // JUST HIT: an impact STAR and a shockwave
      const k = B.hitFx / 0.22, sr = R * (1.3 + (1 - k) * 1.4);
      ctx.globalAlpha = k; ctx.fillStyle = '#ffffff'; ctx.beginPath();
      for (let n = 0; n < 16; n++) { const an = n * Math.PI / 8 + B.spin, rr = n % 2 ? sr * 0.45 : sr; n ? ctx.lineTo(B.x + Math.cos(an) * rr, B.y + Math.sin(an) * rr) : ctx.moveTo(B.x + Math.cos(an) * rr, B.y + Math.sin(an) * rr); }
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#e2b8ff'; ctx.lineWidth = 5 * k + 1; ctx.beginPath(); ctx.arc(B.x, B.y, R * (1 + (1 - k) * 2.6), 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}
// the holder's OUTLINE colour: a bright pulsing purple
const ubOutline = () => { const k = 0.5 + 0.5 * Math.sin(time * 9); return 'rgb(' + Math.round(170 + 60 * k) + ',' + Math.round(70 + 90 * k) + ',255)'; };
// THE CPU and the ULT BALL - every moment or so it weighs up going for it against just FIGHTING:
//   FOR going:  it's nearer than they are, it's nearly broken, they're down / far away / respawning, it can REACH it
//   AGAINST:    they're on top of it (worse: mid-swing), it has them in a combo right now, it's high up out of reach, it's on
//               high damage, it's by the edge - or someone's HOLDING an ult (fight THEM: a combo takes it)
//   If THEY'RE the one about to get it: go at them instead.
// It only jumps at a ball it can actually REACH - and then it uses EVERY jump it needs to get up there (each at the top of the
// one before; by an edge it keeps one to get home), and doesn't swing till it's there. It drops down through floors to one
// underneath, doesn't give up halfway up, and after a few goes without HITTING it - or too long in one spot - it leaves it a
// while and fights.
// COLBALIAS's CLONES go for it only when it's right by them - ONE clone at a time - and their hits count for less; the ARCADE
// FINAL BOSS is a bit keener on it than anyone else (but he weighs it up like everyone) - and never off the stage.
const UB_AI = { jumpCD: [0.35, 0.7], misses: 4, rest: 2.5, reachUp: 110, airGap: 0.16, still: 1.6 };
const airJumpsLeft = f => Math.max(0, f.airJumps + ((f.look && f.look.extraJump) || 0));
const jumpApex = v => (v * JUMP_SCALE) * (v * JUMP_SCALE) / (2 * GRAVITY);
function aiUltBall(f, ai, o, level) {
  const off = () => { ai.ubOn = false; ai.ubDeny = null; };
  if (!ultBallMode()) return off();
  const me = f.minion ? f.owner : f;
  if (!me || me.ultBall || (f.minion && me.char !== 'COLBALIAS')) return off();
  if (!f.ground && (f.x < STAGE.x || f.x > STAGE.x + STAGE.w || f.y > STAGE.y + 5)) return;   // (getting back to the stage comes first)
  const free = !f.action || ['land', 'run'].includes(f.action.type);
  const foes = fighters.filter(t => !t.minion && t !== me && !allies(me, t) && t.respawnTimer <= 0 && !t.out);
  const feral = !!me.arcadeBoss;
  ai.ubJumpT = Math.max(0, (ai.ubJumpT || 0) - STEP); ai.ubRest = Math.max(0, (ai.ubRest || 0) - STEP); ai.ubT = (ai.ubT || 0) - STEP;
  const inReach = B => {                                                   // can it get up there? (its jumps, plus an up attack)
    const up = f.y - B.y - 60; if (up < UB_AI.reachUp) return true;
    const one = jumpApex(f.stats.jumpVel), two = jumpApex(f.stats.doubleJumpVel) * 0.85;
    return up < (f.ground ? one : 0) + airJumpsLeft(f) * two + UB_AI.reachUp - 20;
  };
  const distTo = (q, B) => Math.hypot(B.x - q.x, B.y - (q.y - 50));
  let B = null, bs = 1e9;
  for (const q of ultBalls) { if (q.age < 0.5 || q.leaving) continue; const v = distTo(f, q) + (inReach(q) ? 0 : 600); if (v < bs) { bs = v; B = q; } }
  if (ai.ubT <= 0) {
    const going = !f.ground && ai.ubGo && ai.ubOn && B && inReach(B);      // (already on its way up to it: see it through)
    ai.ubT = 0.3 + Math.random() * 0.3; off();
    const L = AI_LEVELS[level] || {}, holder = foes.find(t => t.ultBall && Math.hypot(t.x - f.x, t.y - f.y) < 520);
    if (going && !holder) ai.ubOn = true;
    else if (holder && !f.minion) ai.ubDeny = holder;                      // someone HAS one: fight them for it
    else if (B) {
      const d = distTo(f, B), can = inReach(B);
      let rival = null, dR = 1e9;
      for (const t of foes) { const v = distTo(t, B); if (v < dR) { dR = v; rival = t; } }
      const oa = o && o.action, near = o ? Math.hypot(o.x - f.x, o.y - f.y) : 1e9;
      const stunned = !!oa && ['hitstun', 'dizzy', 'grabbed', 'thrown'].includes(oa.type);
      let score = 0.1 + clamp((Math.min(dR, 900) - d) / 350, -1.1, 1.1);   // who's nearer
      score += can ? 0.35 : -2;                                            // out of reach: don't stand under it, fight
      score += (1 - B.hp / UB.hp) * 0.8;                                   // nearly broken: worth it
      if (!foes.length) score += 1.5;                                      // nobody about to stop it
      if (near < 190 && !stunned) score -= 0.55;                           // they're on top of it...
      if (near < 220 && oa && oa.type === 'attack' && oa.phase !== 'end') score -= 1.2;   // ...and swinging
      if (stunned && near < 220) score -= 1.1;                             // got them in a combo: keep hitting them
      else if (stunned) score += 0.5;                                      // sent them flying: go and get it
      if (f.damage > 120) score -= 0.25;
      if (Math.min(B.x - stageL(), stageR() - B.x) < 130) score -= 0.3;
      if (ai.ubRest > 0) score -= 1.5;                                     // (missed it a few times: leave it a while)
      score += (Math.random() - 0.5) * (level === 'EASY' ? 1.6 : level === 'NORMAL' ? 1 : level === 'HARD' ? 0.6 : 0.3);
      if (f.minion) ai.ubOn = can && d < (feral ? 260 : 320) && !(ai.ubRest > 0) && Math.random() < (feral ? 0.5 : 0.7)
        && !fighters.some(c => c !== f && c.minion && c.owner === me && c.ai && c.ai.ubOn);   // (only ONE clone after it at a time)
      else if (score > (feral ? 0.15 : 0.3)) ai.ubOn = true;              // (the ARCADE BOSS: a bit keener than anyone else - but he weighs it up too)
      else if (rival && dR < d * 0.75 && dR < 340) ai.ubDeny = rival;      // THEY'RE about to get it: go at them
    }
  }
  if (f.ground) ai.ubGo = false;
  ai.ubB = B; ai.ubAirT = Math.max(0, (ai.ubAirT || 0) - STEP);
  if (B && (ai.ubHitB !== B || B.hp < ai.ubHp)) { ai.ubMiss = 0; ai.ubStill = 0; }   // (a new ball - or it's getting somewhere)
  if (B) { ai.ubHitB = B; ai.ubHp = B.hp; }
  if (!ai.ubOn || !B || Math.abs(f.x - (ai.ubX ?? f.x)) > 70) { ai.ubStill = 0; ai.ubX = f.x; } else ai.ubStill = (ai.ubStill || 0) + STEP;
  if (ai.ubOn && (ai.ubStill > UB_AI.still || ai.ubMiss > UB_AI.misses) && f.ground) { ai.ubStill = 0; ai.ubMiss = 0; ai.ubRest = UB_AI.rest; ai.ubOn = false; }   // (not getting anywhere)
  if (!free) return;
  if (ai.ubDeny && !ai.ubOn) {                                             // KEEP THEM OFF IT / TAKE IT BACK: get right on top of them (the normal fighting does the rest)
    const t = ai.ubDeny; if (!fighters.includes(t) || t.respawnTimer > 0) { ai.ubDeny = null; return; }
    const dx = t.x - f.x; if (f.ground && Math.abs(dx) > 120 && !ai.tapAtk && !ai.tapSpc && !ai.block) { ai.dir = Math.sign(dx); if (Math.abs(dx) > 300) ai.run = true; }
    return;
  }
  if (!ai.ubOn || !B) return;
  // RISKY? (in the air near an edge, or on high damage in the air) - let it go: never worth a stock
  const edge = Math.min(B.x - stageL(), stageR() - B.x), myEdge = Math.min(f.x - stageL(), stageR() - f.x);
  if (!f.ground && (edge < 40 || myEdge < 80)) return;
  const bare = f.char === 'COLBY' && f.noScythe;                           // (bare-handed Colby's J / up J are the Jajanken stance and the Thunder Bolt: both just stop him there)
  const hx = B.x + B.vx * 0.1 - (f.x + f.vx * 0.1), hy = B.y + B.vy * 0.1 - (f.y - 60 + (f.ground ? 0 : f.vy * 0.1));   // (as the hit comes out)
  const up0 = f.y - 60 - B.y, lead = clamp(up0 / 900, 0.08, 0.4);          // (the higher it is, the further ahead it aims)
  const dx = B.x + B.vx * lead - f.x, dy = B.y + B.vy * lead - (f.y - 60), toward = Math.sign(dx) || f.face;
  ai.up = false; ai.down = false; ai.block = false; ai.tapJump = ai.tapAtk = ai.tapSpc = ai.tapGrab = false;
  if (Math.abs(hx) < (bare ? 85 : 105) && hy > (bare ? -60 : f.ground ? -85 : -95) && hy < 85) {   // in reach: HIT IT
    const way = Math.sign(hx) || f.face, byScythe = bare && scythes.some(q => q.state === 'stuck' && Math.hypot(q.x - f.x, q.y - (f.y - 20)) < SCYTHE_THROW.pickup);
    if (f.ground) f.face = way;
    ai.ubMiss = (ai.ubMiss || 0) + 0.5;
    if (bare) { if (f.ground || byScythe) { ai.dir = way; ai.tapAtk = true; } else { ai.dir = 0; ai.tapSpc = true; } }   // (the flying spin kicks / the split kick)
    else { ai.dir = Math.abs(hx) > 45 && hy > -45 ? way : 0; ai.up = hy < -45; ai.tapAtk = true; }
    return;
  }
  ai.dir = Math.abs(dx) > 30 ? toward : 0;
  if (f.ground && Math.abs(dx) > 300) ai.run = true;                   // (sprints after it)
  if (dy > 95 && Math.abs(dx) < 170) {                                     // it's UNDERNEATH: down to it (through the floor, or just falling faster)
    if (f.ground && f.onPlatform && !f.onPlatform.solid) { ai.down = true; ai.tapDown = true; }
    else if (!f.ground && f.vy > 0) ai.down = true;
    return;
  }
  if (dy > -80) return;                                                    // (level with it: just run it down)
  if (!inReach(B)) { if (f.ground) ai.ubOn = false; return; }              // it's climbed out of reach: back to the fight
  if (f.ground) {
    if (ai.ubJumpT > 0 || Math.abs(dx) > 190) return;                      // (near enough under where it's going, and not straight after the last go)
    ai.ubJumpT = UB_AI.jumpCD[0] + Math.random() * (UB_AI.jumpCD[1] - UB_AI.jumpCD[0]);
    ai.tapJump = true; ai.jumpHold = 0.3; ai.ubGo = true; ai.ubAirT = UB_AI.airGap;
    ai.ubMiss = (ai.ubMiss || 0) + 1;
  } else if (ai.ubAirT <= 0 && f.vy > -170 && Math.abs(dx) < 300 && airJumpsLeft(f) > (myEdge < 240 && !stageDef.pit ? 1 : 0)) {   // STILL above: the DOUBLE jump (and the next one...), at the top of the last
    ai.ubAirT = UB_AI.airGap; ai.ubGo = true; ai.tapJump = true; ai.jumpHold = 0.3;
  }
}
function startMatch() {
  if (!netRulesNext) turbo = rulesFor && !sandbox && !(arcade && arcade.active) && !(hb && hb.active) && !(chess && chess.active) ? !!curRules().turbo : savedTurbo();   // (TURBO: this preset's - online sets its own)
  for (const f of fighterPool) { endShipSong(f); stopUiSong(f, 0.3); stopSsj2Song(f, 0.3); stopSs1Song(f); }    // (a pirate-ship song / UI theme still playing from the last match)
  removeAllMinions();
  matchRules = netRulesNext ? { mode: netRulesNext.mode || 'anime', freq: netRulesNext.freq || 'med' }   // (the GAME RULES for this match - ONLINE: the host's)
             : chess && chess.active ? { mode: 'ultball', freq: 'chess' }   // (DOODLE CHESS: an ULT BALL ~50s into a duel)
             : arcade && arcade.active && !netActive() ? { mode: arcadeRules, freq: 'low' }   // (ARCADE: its own RULES switch)
             : rulesFor && !sandbox && !netActive() ? { mode: curRules().mode, freq: curRules().freq || 'med' } : { mode: 'anime', freq: 'med' };
  netRulesNext = null; resetUltBall();
  cage = null;  ringTrip = null;                                  // (a new match: no trip to the ring left over)
  kbTaps.l = kbTaps.r = -9;                       // (no double-tap carried over from the last match - everyone starts STILL)
  for (const ps of padPrev) if (ps) { ps.l = ps.r = -9; }
  for (const f of fighterPool) { f.running = false; f.vx = 0; }
  // (ONLINE: every computer must start the fight IDENTICALLY - nothing left over from the last match on this computer: a
  //  buffered press, double-tap timers, the CPU's memory, ult power / cooldowns... any of it put the two games out of sync)
  for (const f of fighterPool) {
    freshFighter(f);
    Object.assign(f, { ultBuf: 0, atkBuf: 0, spcBuf: 0, jumpBuf: 0, grabBuf: 0, dodgeBuf: 0, dirBuf: 0, tauntBuf: 0, flyBuf: 0,
                       atkTapT: 9, spcTapT: 9, jumpTapT: 9, ultPower: 1, ultNerfT: 0, cFlick: null, lastInp: null, stompCD: 0,
                       comboTimer: 0, comboKey: null, opening: 0, squat: 0, flip: 0, slide: 0,
                       riseTop: 0, circle: null, drawZ: 0, repPaidAt: -9, odmPaid: false, sRounds: undefined, sniperN: 0, wfFlung: false, wfFree: 0, wfX: undefined, asPending: false, odm: null, odmHook: null, odmLedge: null, odmQueued: false, shipSong: null, tfUsedStock: false, bossSwapUsed: false });
    delete f.ai; delete f.odmGas;
  }
  applyStage(gameOptions.stage >= 0 ? gameOptions.stage : (voteStage ?? 0)); voteStage = null;   // (VOTE: the stage that won the vote)
  // the fighters for this match: one per switched-on player slot (2-8)
  fighters.length = 0;
  players.forEach((pl, i) => { if (!pl.off) fighters.push(fighterPool[i]); });
  REAL_FIGHTERS = fighters.length;
  matchTeams = !!gameOptions.teams;
  const cpus = activePlayers().filter(q => q.cpu).length;
  players.forEach((pl, i) => {
    if (pl.off) return;
    const f = fighterPool[i];
    setCharacter(f, pl.char, pl.alt || 0);
    const kit = roomKit(pl);                                                    // (ONLINE: every computer has every player's kit from the room - see beginMatch in net.js)
    f.colMelee = kit.melee; f.colGun = coltenBoth(f.colMelee) ? 'none' : kit.gun; f.flFuel = undefined; f.plEnergy = undefined; if (f.char === 'COLTEN' && f.colMelee === 'axe' && f.moveset === COLTEN_MOVES) f.moveset = coltenAxeMoves();
    f.psStore = 0;
    if (coltenFist(f) && f.moveset === COLTEN_MOVES) { f.moveset = coltenFistMoves(); f.look = coltenFistLook(f.look); }   // (the POWER FIST)
    if (coltenPS(f) && f.moveset === COLTEN_MOVES) { f.moveset = coltenPSMoves(); f.look = coltenPSLook(f.look); }   // (the POWER SWORD: both hands, the old sword set)   // (COLTEN's LOADOUT)
    f.controller = pl.cpu ? 'dummy' : pl.dev;
    f.name = pl.cpu ? (cpus > 1 ? 'CPU ' + (i + 1) : 'CPU') : pl.name;
    f.team = matchTeams ? pl.team : undefined;
    f.color = matchTeams ? TEAM_COLORS[pl.team].main : FIGHTER_INIT[i].color;   // TEAMS: the team's colour
    f.binds = profileOf(pl.profile);                                              // this player's CONTROLS PRESET
    if (!pl.cpu) rememberDevPreset(pl.dev, pl.profile || 'DEFAULT');               // (so the MOVESETS page shows this device's buttons later)
    f.kos = 0; f.kills = 0; f.killsOn = {}; f.sds = 0; f.lastHitBy = null; f.lastHitAt = -99; f.lastGroundAt = 0; f.ult = 0; f.disp = null; f.ss2Seen = false; f.ss1Seen = false; f.sgUsed = false; f.ssg = false; f.lotusUsed = false; f.hcbUsed = false; f.mzUsed = false; f.sunCbUsed = false; f.omCbUsed = false; f.madCbUsed = false; f.fsUsed = false; f.fsBoom = null; stopFsSong(f); f.fury = 0; f.furyT = 0; f.furyDmg0 = 0; f.bolts = undefined; cShips.length = 0; mzBlasts.length = 0; omLogs.length = 0; stopSsgSong(f);   // (Lance: the Super Saiyan / Super Saiyan 2 cutscenes play again in a new match)
    f.stocks = gameOptions.stocks > 0 ? gameOptions.stocks : Infinity;   // lives
    f.cpuLevel = pl.cpu ? pl.level : null;                                // each CPU plays at its own level
    f.timeMeter = 0; f.tsCD = 0;
    f.demon = 0; f.cloneCD = 0; f.cshot = 0;
    f.out = false;
    // where they start: their seat's own spot - but a 1v1 ALWAYS starts at the two far marks, whichever seats they're in
    // (online a friend often gets seat 3, which is right next to seat 1)
    f.startX = fighters.length === 2 ? FIGHTER_INIT[fighters.indexOf(f)].x : FIGHTER_INIT[i].x;
    resetFighter(f, false);
  });
  matchOver = null;
  const cpu = players.find(p => p.cpu);
  if (cpu) dummyMode = DUMMY_MODES.indexOf(cpu.level);
  if (sandbox && netActive()) sandbox = false;
  SHOW_FIGHT_TEXT = sandbox;
  if (sandbox) { showControls = true; for (const f of fighters) f.stocks = Infinity; }
  madMeteors.length = 0; madPups.length = 0; projectiles.length = 0; particles.length = 0; ghosts.length = 0; stains.length = 0; cracks.length = 0; pitCracks.length = 0; painTexts.length = 0; scythes.length = 0; auraWaves.length = 0; ropeFx.length = 0;
  ult = null; demo = null; timeScale = 1; hitstop = 0; impactFrame = 0; critText = null; clashText = null; xray = null; slowmo = 0;
  lastXray = -1e9; camPunch = 0; ultBanner = null; for (const k of Object.keys(weaponLost)) delete weaponLost[k];   // (nothing left over from the last match - online, every computer must start the fight identically)
  paused = false; scene = 'fight';
  readyT = sandbox ? 0 : READY_TIME;                 // 3... 2... 1... FIGHT! (not in the sandbox)
  if (watchMode && !(arcade && arcade.active) && !(hb && hb.active)) hudToast = { text: 'WATCHING CPUs - PRESS START (OR A ON A CONTROLLER) TO JOIN IN', t: 5 };
  for (const p of padPrev) if (p) p.prev = {};
  menuSfx('go');
}
// Mid-fight: give an unused controller a fighter. Takes over the keyboard fighter if nobody has
// pressed a key for a couple of seconds, otherwise turns the CPU into a controller player.
let hudToast = null;
function claimFighter(dev) {
  if (watchMode) return;                             // watching CPUs: controllers don't jump in
  if (tagOn() && arcade.active) { tagClaim(dev); return; }   // (TAG TEAM ARCADE: only ever the CPU partner)
  const idleKb = fighters.find(f => f.controller === 'keyboard' && performance.now() - lastKeyTime > 2000);
  const f = idleKb || fighters.find(f => f.controller === 'dummy');
  if (!f) return;
  const i = f.slot;
  f.controller = dev;
  players[i].cpu = false; players[i].dev = dev;
  f.name = players[i].name;
  const k = +dev.slice(3);
  if (padPrev[k]) padPrev[k].prev = {};
  hudToast = { text: (dev === 'keyboard' ? 'KEYBOARD' : 'CONTROLLER ' + (k + 1)) + ' NOW CONTROLS ' + f.name + ' (' + charName(f.char) + ')', t: 2.5 };
  menuSfx('pick');
}
function backToSelect() {
  if (arcade && arcade.active) { arcadeQuit(); return; }
  if (hb && hb.active) { hbQuit(); return; }
  if (chess && chess.active) { chDuelQuit(); return; }          // (quitting a DOODLE CHESS duel: you lose that fight)                     // (quitting HUNTER BALL: back to the minigames)   // (quitting a fight in ARCADE leaves the gauntlet)
  scene = 'select'; paused = false;
  removeAllMinions();
  for (const f of fighters) { stopKameCharge(f); stopShotCharge(f); }
  players.forEach((p, i) => { p.carry = i; p.cur = { x: cardScreen(i).x + cardScreen(i).w / 2, y: 300 }; });
}

// ---- Drawing helpers for menus ----
function drawPortrait(charName, x, y, scale, slotColor, t = menuTime, face = 1, alt = 0) {
  const look = lookFor(charName, alt);
  const br = Math.sin(t * 2.2);
  const base = look.idle || pose({ armA: [0.35, -0.6], armB: [-0.25, -0.4] });
  const pz = { ...base, bob: (base.bob || 0) + br * 1.5, lean: (base.lean || 0) + br * 0.02 };
  if (base.sc) pz.sc = { ...base.sc, pitch: base.sc.pitch + br * 0.04 };
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  drawFigure({ x: 0, y: 0, vx: 0, vy: 0, face, pose: pz, squash: 0, color: look.body || slotColor, ink: '#1b1b1b', look, transformed: false });
  ctx.restore();
}
// Smash-style roster tile: a zoomed-in look at the fighter's face + shoulders, name plate along the bottom.
// FACE_TUNE nudges the crop per character (x / y in tile pixels, z = zoom) if someone's face sits off-centre.
const FACE_ZOOM = 2.3, FACE_H = 77, FACE_TUNE = { LANCE: { y: -52 }, LANCEJR: { y: -14 }, COLBALIAS: { y: -12 }, AIDEN: { x: -14, y: -6 } };
function drawRosterTile(r, ch, isRandom, i, hoverCol) {
  const grow = hoverCol ? 4 : 0;                                   // hovered tiles pop out a little
  const x = r.x - grow, y = r.y - grow, w = r.w + grow * 2, h = r.h + grow * 2;
  sctx.fillStyle = '#0a0808'; sctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  sctx.save(); sctx.beginPath(); sctx.rect(x, y, w, h); sctx.clip();
  if (ch) {
    const info = CHAR_INFO[ch] || { a: '#333', b: '#111' }, tune = FACE_TUNE[ch] || {};
    const g = sctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, info.a); g.addColorStop(1, info.b);
    sctx.fillStyle = g; sctx.fillRect(x, y, w, h);
    // soft spotlight behind the head + a diagonal light streak
    const rg = sctx.createRadialGradient(x + w / 2, y + 56, 6, x + w / 2, y + 56, 110);
    rg.addColorStop(0, 'rgba(255,255,255,0.28)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
    sctx.fillStyle = rg; sctx.fillRect(x, y, w, h);
    sctx.fillStyle = 'rgba(255,255,255,0.07)';
    sctx.beginPath(); sctx.moveTo(x + 110, y); sctx.lineTo(x + 160, y); sctx.lineTo(x + 80, y + h); sctx.lineTo(x + 30, y + h); sctx.fill();
    const z = FACE_ZOOM * (tune.z || 1) * (hoverCol ? 1.05 : 1);
    D3M.face = { x: x + w / 2 - 14, y: y + 50, r: 130 };             // (3D: his head right in the middle, whoever he is)
    drawPortrait(ch, x + w / 2 + (tune.x || 0), y + 60 + FACE_H * z + (tune.y || 0), z, '#e8e8e8', menuTime * 0.7 + i);
    // name plate
    sctx.fillStyle = 'rgba(8,6,6,0.88)'; sctx.fillRect(x, y + h - 28, w, 28);
    sctx.fillStyle = info.a; sctx.fillRect(x, y + h - 28, w, 3);
    const nm = charName(ch);
    text(nm, x + w - 10, y + h - 8, nm.length > 10 ? 10 : nm.length > 8 ? 11 : 13, '#ffffff', 'right', false);
  } else if (isRandom) {
    const g = sctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, '#3b3640'); g.addColorStop(1, '#141218');
    sctx.fillStyle = g; sctx.fillRect(x, y, w, h);
    const n = ROSTER.filter(Boolean).length, k = ((Math.floor(menuTime * 6) % n) + n) % n;   // flicker through everyone
    sctx.globalAlpha = 0.22;
    D3M.face = { x: x + w / 2, y: y + 50, r: 130 };
    drawPortrait(ROSTER.filter(Boolean)[k], x + w / 2, y + 60 + FACE_H * FACE_ZOOM, FACE_ZOOM, '#e8e8e8', menuTime);
    sctx.globalAlpha = 1;
    text('?', x + w / 2, y + h * 0.62, 50, '#ffd23f', 'center');
    sctx.fillStyle = 'rgba(8,6,6,0.88)'; sctx.fillRect(x, y + h - 28, w, 28);
    sctx.fillStyle = '#ffd23f'; sctx.fillRect(x, y + h - 28, w, 3);
    text('RANDOM', x + w - 10, y + h - 8, 13, '#ffffff', 'right', false);
  } else {
    sctx.fillStyle = '#1b1819'; sctx.fillRect(x, y, w, h);
    sctx.fillStyle = 'rgba(255,255,255,0.03)';
    for (let k = 0; k < 6; k++) sctx.fillRect(x, y + k * 26, w, 12);
    text('?', x + w / 2, y + h * 0.6, 40, '#34313a', 'center', false);
    text('COMING SOON', x + w / 2, y + h - 12, 7, '#56493f', 'center', false);
  }
  sctx.restore();
  // thin white inner frame (Smash look), thick player colour when a cursor is on it
  sctx.strokeStyle = hoverCol || 'rgba(255,255,255,0.18)'; sctx.lineWidth = hoverCol ? 5 : 1.5;
  sctx.strokeRect(x + (hoverCol ? 0 : 1), y + (hoverCol ? 0 : 1), w - (hoverCol ? 0 : 2), h - (hoverCol ? 0 : 2));
}
function slantRect(x, y, w, h, slant, fill) {
  sctx.fillStyle = fill;
  sctx.beginPath(); sctx.moveTo(x + slant, y); sctx.lineTo(x + w, y); sctx.lineTo(x + w - slant, y + h); sctx.lineTo(x, y + h); sctx.closePath(); sctx.fill();
}
// the tokens sitting on the roster (one per player who's picked a fighter): where each one is drawn, and whether it is
const rosterTokenPos = k => { const ch = players[k].char, i = ch ? ROSTER.indexOf(ch) : -1; if (i < 0) return null; const r = rosterRect(i); return { x: r.x + r.w - 26 - k * 46, y: r.y + 28 }; };
const rosterTokenShown = k => { const p = players[k]; return !!p.char && !p.off && players.every(q => q.carry !== k || q === p || q.cpu) && !players.some(q => !q.cpu && q.carry === k && q !== p); };
function rosterTokenAt(pt) {                                         // (the top one, if they overlap)
  for (let k = players.length - 1; k >= 0; k--) {
    if (!rosterTokenShown(k)) continue;
    const c = rosterTokenPos(k); if (c && Math.hypot(pt.x - c.x, pt.y - c.y) <= 25) return k;
  }
  return -1;
}
// is this cursor holding a token that still has to be put down? (the same rule drawCursor uses to draw one on the pointer)
const selHolding = p => { const c = players[p.carry]; return !!c && (c !== p || !p.char); };
function drawToken(x, y, label, color) {
  sctx.fillStyle = '#0e0c0c'; sctx.beginPath(); sctx.arc(x + 3, y + 3, 21, 0, Math.PI * 2); sctx.fill();
  sctx.fillStyle = color; sctx.beginPath(); sctx.arc(x, y, 21, 0, Math.PI * 2); sctx.fill();
  sctx.fillStyle = 'rgba(255,255,255,0.35)'; sctx.beginPath(); sctx.arc(x - 6, y - 7, 8, 0, Math.PI * 2); sctx.fill();
  sctx.strokeStyle = '#ffffff'; sctx.lineWidth = 3; sctx.beginPath(); sctx.arc(x, y, 21, 0, Math.PI * 2); sctx.stroke();
  text(label, x, y + 5, label.length > 2 ? 9 : 11, '#ffffff', 'center');
}
function drawCursor(p, i) {
  const { x, y } = p.cur, col = p.host ? '#ffffff' : SEL_COLORS[i].main;
  // carried token hangs off the pointer (in watch mode the CPU coins are numbered and colored per slot)
  const carried = players[p.carry];
  if (carried && (carried !== p || !p.char)) {
    const label = carried.cpu ? (watchMode ? 'C' + (p.carry + 1) : 'CPU') : 'P' + (p.carry + 1);
    drawToken(x + 20, y + 26, label, carried.cpu && !watchMode ? '#8f8f98' : SEL_COLORS[p.carry].main);
  }
  sctx.save(); sctx.translate(x, y);
  sctx.fillStyle = '#0e0c0c';
  sctx.beginPath(); sctx.moveTo(-2, -3); sctx.lineTo(24, 18); sctx.lineTo(12, 20); sctx.lineTo(18, 34); sctx.lineTo(11, 37); sctx.lineTo(5, 23); sctx.lineTo(-3, 30); sctx.closePath(); sctx.fill();
  sctx.fillStyle = col;
  sctx.beginPath(); sctx.moveTo(0, 0); sctx.lineTo(20, 17); sctx.lineTo(10, 18); sctx.lineTo(16, 31); sctx.lineTo(12, 33); sctx.lineTo(6, 20); sctx.lineTo(0, 26); sctx.closePath(); sctx.fill();
  sctx.restore();
  text(p.name, x - 6, y - 8, 9, col, 'right');
}
function drawMenuBackground(accent) { withCover(sctx, () => drawMenuBackdrop(accent)); }
function drawMenuBackdrop(accent) {
  sctx.fillStyle = '#120d0d'; sctx.fillRect(-OX, -OY, SW, SH);
  // big diagonal stripes drifting slowly (Smash-style)
  sctx.save();
  for (let k = -4; k < 16; k++) {
    const off = ((menuTime * 30) % 160) + k * 160;
    sctx.fillStyle = k % 2 ? 'rgba(168,38,30,0.10)' : 'rgba(240,168,24,0.05)';
    sctx.beginPath(); sctx.moveTo(off, 0); sctx.lineTo(off + 80, 0); sctx.lineTo(off - 220, H); sctx.lineTo(off - 300, H); sctx.closePath(); sctx.fill();
  }
  const g = sctx.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, 800);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.65)');
  sctx.fillStyle = g; sctx.fillRect(-OX, -OY, SW, SH);
  sctx.restore();
}
function withMenuDrawing(fn) {
  const keep = [pixelMode, sketch, ctx];
  pixelMode = false; sketch = false; ctx = sctx;
  screenT(sctx); sctx.globalAlpha = 1;
  try { fn(); } finally { [pixelMode, sketch, ctx] = keep; }
}

function drawSelect() {
  withMenuDrawing(() => {
    drawMenuBackground();
    // Header banner
    slantRect(-20, 20, 640, 56, 26, '#0e0c0c');
    slantRect(-20, 16, 630, 56, 26, '#a8261e');
    text('CHOOSE YOUR FIGHTER', 28, 55, 22, '#ffffff');
    if (netRoom()) { text('ONLINE ROOM', 596, 40, 8, '#7be0ff', 'right', false); text(netplay.code, 596, 62, 13, '#ffffff', 'right'); }

    // GAME OPTIONS panel (ONLINE ROOM only - offline the stocks are picked on the GAME RULES presets)
    if (goPanelOn()) {
      const P = GO_PANEL, hov = r => players.some(p => localHuman(p) && inRect(p.cur, r));
      slantRect(P.x - 5, P.y - 5, P.w + 10, P.h + 10, 14, '#0e0c0c');
      slantRect(P.x, P.y, P.w, P.h, 10, '#26211f');
      slantRect(P.x, P.y, P.w, 34, 10, '#a8261e');
      text('GAME OPTIONS', P.x + 18, P.y + 23, 11, '#ffffff', 'left', false);
      // stocks
      text('STOCKS', P.x + 16, P.y + 70, 10, '#b4b4bb', 'left', false);
      for (const [r, ch] of [[GO_LEFT, '<'], [GO_RIGHT, '>']]) {
        sctx.fillStyle = hov(r) ? '#ffd23f' : '#0e0c0c'; sctx.fillRect(r.x, r.y, r.w, r.h);
        text(ch, r.x + r.w / 2, r.y + 22, 14, hov(r) ? '#0e0c0c' : '#ffffff', 'center', false);
      }
      text(gameOptions.stocks > 0 ? String(gameOptions.stocks) : 'FREE', (GO_LEFT.x + GO_LEFT.w + GO_RIGHT.x) / 2, P.y + 72,
           gameOptions.stocks > 0 ? 16 : 10, '#ffd23f', 'center', false);
      // clean screen + watch toggles
      for (const [r, label, on] of netRoom() ? [[GO_INVITE], [GO_WATCH]] : []) {   // (CLEAN MODE + WATCH CPUs are on the GAME RULES presets now)
        if (netRoom()) {                     // ONLINE ROOM: these two rows become INVITE + LEAVE ROOM
          const inv = r === GO_INVITE;
          sctx.fillStyle = hov(r) ? '#ffffff' : inv ? '#1d5a7a' : '#5a1410'; sctx.fillRect(r.x, r.y, r.w, r.h);
          text(inv ? 'INVITE FRIENDS' : 'LEAVE ROOM', r.x + 10, r.y + 20, 9, hov(r) ? '#0e0c0c' : '#ffffff', 'left', false);
          text(inv ? 'COPY >' : 'X', r.x + r.w - 10, r.y + 20, 10, hov(r) ? '#0e0c0c' : inv ? '#7be0ff' : '#ff7a5c', 'right', false);
          continue;
        }
        sctx.fillStyle = hov(r) ? '#ffffff' : 'rgba(0,0,0,0.45)'; sctx.fillRect(r.x, r.y, r.w, r.h);
        text(label, r.x + 10, r.y + 20, 9, hov(r) ? '#0e0c0c' : '#ffffff', 'left', false);
        text(on ? 'ON' : 'OFF', r.x + r.w - 10, r.y + 20, 10, on ? '#7be08a' : '#d63a2a', 'right', false);
      }
      if (netRoom()) {                                         // ONLINE ROOM: the NETCODE switch (the host's choice)
        const r = GO_NET, on = gameOptions.netcode !== 'DELAY', h2 = !netGuest() && hov(r);
        if (h2) { sctx.fillStyle = '#ffffff'; sctx.fillRect(r.x, r.y - 2, r.w, r.h + 2); }
        text('NET', r.x + 4, r.y + 10, 7, h2 ? '#0e0c0c' : '#b4b4bb', 'left', false);
        text((on ? 'ROLLBACK' : 'DELAY') + (netGuest() ? '' : ' >'), r.x + r.w - 4, r.y + 10, 7, h2 ? '#0e0c0c' : on ? '#7be08a' : '#ffd23f', 'right', false);
        const rr = GO_RULES, h3 = !netGuest() && hov(rr), R = netGuest() ? ((netplay && netplay.opts && netplay.opts.rules) || { mode: 'anime' }) : curRules();
        if (h3) { sctx.fillStyle = '#ffffff'; sctx.fillRect(rr.x, rr.y - 2, rr.w, rr.h + 2); }
        text('RULES', rr.x + 4, rr.y + 10, 7, h3 ? '#0e0c0c' : '#b4b4bb', 'left', false);
        text(rulesLabel(R) + (netGuest() ? '' : ' >'), rr.x + rr.w - 4, rr.y + 10, 7, h3 ? '#0e0c0c' : R.mode === 'ultball' ? '#c77dff' : '#ffd23f', 'right', false);
      } else text('FREE = UNLIMITED LIVES  -  HOLD < > = FAST', P.x + 16, P.y + 182, 6, '#806b5a', 'left', false);
    }
    // Controls button
    const hoverC = players.some(p => localHuman(p) && inRect(p.cur, CONTROLS_BTN));
    slantRect(CONTROLS_BTN.x, CONTROLS_BTN.y, CONTROLS_BTN.w, CONTROLS_BTN.h, 14, hoverC ? '#ffd23f' : '#26211f');
    text('CONTROLS  [TAB / Y]', CONTROLS_BTN.x + CONTROLS_BTN.w / 2, CONTROLS_BTN.y + 26, 10, hoverC ? '#0e0c0c' : '#ffffff', 'center', !hoverC);
    const hoverT = players.some(p => localHuman(p) && inRect(p.cur, TURBO_BTN));
    if (netRoom()) {                                           // ONLINE ROOM: this button = INVITE (copies an invite with the code)
      slantRect(TURBO_BTN.x, TURBO_BTN.y, TURBO_BTN.w, TURBO_BTN.h, 14, hoverT ? '#ffffff' : '#1d7fb0');
      text('INVITE  ' + netplay.code, TURBO_BTN.x + TURBO_BTN.w / 2, TURBO_BTN.y + 26, 10, hoverT ? '#0e0c0c' : '#ffffff', 'center', false);
      text('ONLINE TURBO: ' + (netTurbo ? 'ON' : 'OFF') + (netGuest() ? '  (HOST PICKS)' : '  (T / X)') + '  - NOT RECOMMENDED', TURBO_BTN.x + TURBO_BTN.w / 2, TURBO_BTN.y + 58, 8, netTurbo ? '#ff5a3c' : '#b4b4bb', 'center', false);
    }
    // TEAMS on/off
    const hoverTm = players.some(p => localHuman(p) && inRect(p.cur, TEAMS_BTN));
    slantRect(TEAMS_BTN.x, TEAMS_BTN.y, TEAMS_BTN.w, TEAMS_BTN.h, 14, hoverTm ? '#ffffff' : gameOptions.teams ? '#3a5fd6' : '#26211f');
    text('TEAMS ' + (gameOptions.teams ? 'ON' : 'OFF'), TEAMS_BTN.x + TEAMS_BTN.w / 2, TEAMS_BTN.y + 26, 9,
         hoverTm ? '#0e0c0c' : gameOptions.teams ? '#ffffff' : '#8f8f98', 'center', false);

    // Roster
    for (let i = 0; i < GRID_TILES; i++) {
      const r = rosterRect(i), ch = ROSTER[i], isRandom = i === RANDOM_TILE;
      const hover = players.map((p, k) => (localHuman(p) && inRect(p.cur, r)) ? k : -1).filter(k => k >= 0);
      drawRosterTile(r, ch, isRandom, i, hover.length ? SEL_COLORS[hover[0]].main : null);
      // tokens of players who picked this fighter
      players.forEach((p, k) => { if (p.char === ch && ch && players.every(q => q.carry !== k || q === p || q.cpu)) {
        if (!players.some(q => !q.cpu && q.carry === k && q !== p)) drawToken(r.x + r.w - 26 - k * 46, r.y + 28, p.cpu ? (watchMode ? 'C' + (k + 1) : 'CPU') : 'P' + (k + 1),
                                                                          p.cpu && !watchMode ? '#8f8f98' : SEL_COLORS[k].main);
      } });
    }

    // Player cards
    players.forEach((q, i) => {
      const c = cardRect(i), col = SEL_COLORS[i];
      if (q.off) {                                            // a switched-OFF slot: a narrow ADD strip
        slantRect(c.x - 4, c.y - 4, c.w + 8, c.h + 8, 10, '#0e0c0c');
        const hov = players.some(p => localHuman(p) && inRect(p.cur, c));
        slantRect(c.x, c.y, c.w, c.h, 8, hov ? '#3a3540' : '#1d1b1f');
        text('P' + (i + 1), c.x + c.w / 2, c.y + 30, 14, hov ? col.main : '#56525a', 'center');
        text(netRoom() ? 'OPEN' : '+', c.x + c.w / 2, c.y + 128, netRoom() ? 9 : 34, hov ? '#ffffff' : netRoom() ? '#3d7f9e' : '#56525a', 'center', false);
        text(netRoom() && netGuest() ? 'INVITE' : 'ADD', c.x + c.w / 2, c.y + c.h - 18, 7, hov ? '#ffffff' : '#8f8f98', 'center', false);
        return;
      }
      const cs = cardScreen(i);                               // (drawn in the card's own space, scaled to fit)
      sctx.save(); sctx.translate(cs.x, cs.y); sctx.scale(cs.k, cs.k); sctx.translate(-cs.x, -cs.y);
      const cur = p => toCard(p.cur, i);
      slantRect(c.x - 6, c.y - 6, c.w + 12, c.h + 12, 18, '#0e0c0c');
      const g = sctx.createLinearGradient(c.x, c.y, c.x, c.y + c.h);
      g.addColorStop(0, q.cpu ? '#56525a' : col.main); g.addColorStop(1, q.cpu ? '#1d1b1f' : col.dark);
      slantRect(c.x, c.y, c.w, c.h, 14, g);
      // the fighter on this card: full art once picked; a see-through preview while someone holding this
      // card's token hovers a fighter (so you can see who you're about to pick)
      const holder = players.find(p => localHuman(p) && p.carry === i && (p !== q || !q.char));
      const tileAt = holder ? [...Array(ROSTER.length).keys()].find(k => ROSTER[k] && inRect(holder.cur, rosterRect(k))) : undefined;
      const preview = !q.char && tileAt !== undefined ? ROSTER[tileAt] : null;
      sctx.save(); sctx.beginPath(); sctx.rect(c.x, c.y, c.w, c.h); sctx.clip();
      const shown = q.char || preview;
      if (shown) {
        const info = CHAR_INFO[shown];
        if (info && q.char) {                                 // picked: the fighter's own colours wash over the card
          const cg = sctx.createLinearGradient(c.x, c.y + c.h, c.x + c.w, c.y);
          cg.addColorStop(0, info.a); cg.addColorStop(1, 'rgba(0,0,0,0)');
          sctx.globalAlpha = 0.55; sctx.fillStyle = cg; sctx.fillRect(c.x, c.y, c.w, c.h); sctx.globalAlpha = 1;
        }
        sctx.globalAlpha = q.char ? 1 : 0.4;
        D3M.idle = i;                                         // (picked or previewed: he stands there idling - see 48-menus-3d.js)
        drawPortrait(shown, c.x + c.w / 2 + 40, c.y + c.h - 40, 1.75, col.main, menuTime * 1.1 + i, 1, q.alt || 0);
        sctx.globalAlpha = 1;
      }
      else {                                                  // NOT PICKED YET: a big, clear question mark in your colour (it pulses, waiting for you)
        const k = 1 + 0.06 * Math.sin(menuTime * 4 + i), qx = c.x + c.w / 2 + 6, qy = c.y + c.h * 0.6;
        sctx.save(); sctx.translate(qx, qy - 28); sctx.scale(k, k); sctx.shadowColor = col.main; sctx.shadowBlur = 22;
        text('?', 0, 28, 84, '#ffffff', 'center'); sctx.restore();
      }
      sctx.restore();
      const title = q.cpu ? (watchMode ? 'CPU ' + (i + 1) : 'CPU') : q.name;
      text(title, c.x + 18, c.y + 44, Math.min(28, Math.max(11, Math.floor(118 / title.length))), '#ffffff');
      const dr = devRect(c);
      if (localHuman(q)) {                                    // CONTROL METHOD picker: click a side (or press A on it) to switch
        const hp = players.find(p => localHuman(p) && inRect(cur(p), dr)), side = hp ? (cur(hp).x < dr.x + dr.w / 2 ? -1 : 1) : 0;
        sctx.fillStyle = 'rgba(0,0,0,0.6)'; sctx.fillRect(dr.x, dr.y, dr.w, dr.h);
        if (side) { sctx.fillStyle = 'rgba(255,255,255,0.9)'; sctx.fillRect(side < 0 ? dr.x : dr.x + dr.w - 22, dr.y, 22, dr.h); }
        sctx.strokeStyle = hp ? '#ffffff' : col.main; sctx.lineWidth = 2; sctx.strokeRect(dr.x, dr.y, dr.w, dr.h);
        text('<', dr.x + 11, dr.y + 16, 9, side < 0 ? '#0e0c0c' : '#ffffff', 'center', false);
        text('>', dr.x + dr.w - 11, dr.y + 16, 9, side > 0 ? '#0e0c0c' : '#ffffff', 'center', false);
        text(devLabel(q), dr.x + dr.w / 2, dr.y + 15, 7, '#fff3a8', 'center', false);
      } else text(devLabel(q), c.x + 18, c.y + 64, 7, q.remote ? '#7be0ff' : '#fff3a8', 'left', false);
      // HMN / CPU switch
      const tr = toggleRect(c), hov = players.some(p => localHuman(p) && inRect(cur(p), tr));
      sctx.fillStyle = hov ? '#ffffff' : '#0e0c0c'; sctx.fillRect(tr.x, tr.y, tr.w, tr.h);
      text(q.cpu ? 'CPU' : q.remote ? 'NET' : 'HMN', tr.x + tr.w / 2, tr.y + 19, 11, hov ? '#0e0c0c' : (q.cpu ? '#8f8f98' : col.main), 'center', false);
      if (localHuman(q)) {                                    // CONTROLS PRESET (click to switch)
        const pr = presetRectOn(c), ph = players.some(p => localHuman(p) && inRect(cur(p), pr));
        sctx.fillStyle = ph ? '#ffffff' : 'rgba(0,0,0,0.55)'; sctx.fillRect(pr.x, pr.y, pr.w, pr.h);
        text('CONTROLS: ' + (profiles[q.profile] ? q.profile : 'DEFAULT') + ' >', pr.x + 8, pr.y + 14, 7, ph ? '#0e0c0c' : '#ffffff', 'left', false);
      }
      if (gameOptions.teams) {                                // TEAMS: badge (click for the next team)
        const tr2 = teamRect(c), T = TEAM_COLORS[q.team || 0], th = players.some(p => localHuman(p) && inRect(cur(p), tr2));
        sctx.fillStyle = th ? '#ffffff' : T.main; sctx.fillRect(tr2.x, tr2.y, tr2.w, tr2.h);
        text(T.name + ' TEAM', tr2.x + tr2.w / 2, tr2.y + 15, 8, th ? '#0e0c0c' : '#ffffff', 'center', false);
      }
      if (q.cpu) {
        const lr = levelRect(c), lh = players.some(p => localHuman(p) && inRect(cur(p), lr));
        sctx.fillStyle = lh ? '#ffffff' : 'rgba(0,0,0,0.6)'; sctx.fillRect(lr.x, lr.y, lr.w, lr.h);
        text((q.level.length > 11 ? '' : 'LV: ') + q.level.slice(3) + ' >', lr.x + 10, lr.y + 18, 9, lh ? '#0e0c0c' : '#ffffff', 'left', false);
      }
      if (q.char === 'COLTEN') {                               // COLTEN's LOADOUT: the GUN slot and the MELEE slot
        [['gun', 'GUN'], ['melee', 'MELEE']].forEach(([slot, lab], k) => {
          const r = loadoutRect(c, k), hov = players.some(p => localHuman(p) && inRect(cur(p), r));
          const id = loadoutShown(q, slot).id;   // (the POWER SWORD fills both slots)
          sctx.fillStyle = hov ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.65)'; sctx.fillRect(r.x, r.y, r.w, r.h);
          sctx.strokeStyle = '#ffd23f'; sctx.lineWidth = 1.5; sctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
          drawLoadoutIcon(id, r.x + r.w / 2, r.y + r.h / 2);
          text(lab, r.x + r.w / 2, r.y - 4, 6, '#ffffff', 'center', false);
        });
        const r1 = loadoutRect(c, 1), both = coltenBoth(q.melee);       // ...and what they ARE, by name (online: everyone's, live)
        (both ? [loadoutShown(q, 'melee').name] : [loadoutShown(q, 'gun').name, loadoutShown(q, 'melee').name])
          .forEach((nm, k, all) => text(nm, r1.x + r1.w + 7, r1.y + (all.length > 1 ? 11 + k * 12 : 17), 6, '#ffd23f', 'left', false));
      }
      if (q.char && CHAR_ALTS[q.char]) {                       // ALT SKIN switch: two swatches, the one in use is lit
        const sr = skinRect(c, q), sh = players.some(p => localHuman(p) && inRect(cur(p), sr));
        sctx.fillStyle = sh ? '#ffffff' : 'rgba(0,0,0,0.65)'; sctx.fillRect(sr.x, sr.y, sr.w, sr.h);
        const sw = [CHARACTERS[q.char].look.body || col.main, ...altList(q.char).map(A => A.swatch)], gap = sw.length > 3 ? 15 : sw.length > 2 ? 17 : 24, rr = sw.length > 3 ? 0.68 : sw.length > 2 ? 0.75 : 1;
        sw.forEach((cc, k) => {
          const bx = sr.x + (sw.length > 3 ? 13 : sw.length > 2 ? 10 : 15) + k * gap, by = sr.y + sr.h / 2, on = (q.alt || 0) === k;
          sctx.fillStyle = on ? '#ffd23f' : '#3a3a3a'; sctx.beginPath(); sctx.arc(bx, by, (on ? 10 : 8) * rr, 0, Math.PI * 2); sctx.fill();
          sctx.fillStyle = cc; sctx.beginPath(); sctx.arc(bx, by, (on ? 7.5 : 6) * rr, 0, Math.PI * 2); sctx.fill();
        });
        text('SKIN', sr.x + sr.w / 2, sr.y - 4, 6, '#ffffff', 'center', false);
      }
      sctx.fillStyle = 'rgba(0,0,0,0.7)'; sctx.fillRect(c.x, c.y + c.h - 44, c.w, 44);
      const shownName = q.char ? charName(q.char) : '', longName = shownName.length > 9;
      if (preview) text(charName(preview) + '?', c.x + 16, c.y + c.h - 16, charName(preview).length > 9 ? 13 : 20, 'rgba(255,255,255,0.45)', 'left', false);
      else text(shownName || (q.remote ? 'PICKING...' : q.cpu ? 'WAITING...' : 'CHOOSE A FIGHTER'), c.x + 16, c.y + c.h - (longName ? 10 : 16), q.char ? (longName ? 13 : 20) : 11, '#ffffff', 'left', false);
      if (q.char && CHAR_INFO[q.char]) {                      // the title (above a long name, so they don't overlap)
        const ttl = CHAR_INFO[q.char].title;
        if (longName || ttl.length > 14) text(ttl, c.x + 16, c.y + c.h - 30, 6, '#ffd23f', 'left', false);
        else text(ttl, c.x + c.w - 12, c.y + c.h - 16, 7, '#ffd23f', 'right', false);
      }
      sctx.restore();
    });

    // Hints
    const hint = allReady() ? '' : netRoom()
      ? (netGuest() ? 'ONLINE ROOM: PICK YOUR FIGHTER - THE HOST STARTS THE MATCH' : 'ONLINE ROOM: CLICK INVITE TO SEND THE CODE  -  PRESS START WHEN EVERYONE HAS PICKED') + '  -  MORE PLAYERS HERE? PRESS A'
      : watchMode
      ? 'WATCH MODE: PICK A FIGHTER FOR EACH CPU, CLICK  LV  TO SET THEIR LEVEL  -  START ON A CONTROLLER = JOIN IN'
      : players.some(p => p.cpu)
      ? 'CONTROLLER: PRESS A TO JOIN    KEYBOARD: WASD + J PICK, K BACK, ENTER START, TAB CONTROLS'
      : 'PICK YOUR FIGHTERS    A / J / CLICK = PICK    B / K / RIGHT CLICK = BACK    VIEW / DEL = LEAVE';
    if (hint) text(hint, W / 2, 452, 8, '#b4b4bb', 'center', false);
    // A controller is plugged in but nobody is using it: say so loudly
    const idlePad = getPads().findIndex((g, k) => g && g.connected && !players.some(p => !p.cpu && p.dev === 'pad' + k));
    if (idlePad >= 0 && !watchMode && !selMsg && Math.floor(menuTime * 2) % 2 === 0)
      text(padLabel(idlePad) + ' CONNECTED - PRESS A TO JOIN', W / 2, 92, 10, '#a8ecff', 'center');
    if (selMsg) text(selMsg.text, W / 2, 92, 10, '#ffd23f', 'center');
    if (selMsg && selMsg.steam) {                           // (on a dark strip - it sits over the fighter portraits)
      sctx.fillStyle = 'rgba(8,6,6,0.88)'; sctx.fillRect(W / 2 - 470, 99, 940, 17);
      text(STEAM_PAD_HINT, W / 2, 111, 7, '#cfe2f5', 'center', false);
    }

    // READY TO FIGHT banner
    if (allReady()) {
      const pulse = 0.85 + Math.sin(menuTime * 6) * 0.15;
      sctx.fillStyle = '#0e0c0c'; sctx.fillRect(0, READY_RECT.y - 4, W, READY_RECT.h + 8);
      const g = sctx.createLinearGradient(0, 0, W, 0);
      g.addColorStop(0, '#5e1414'); g.addColorStop(0.5, '#d63a2a'); g.addColorStop(1, '#5e1414');
      sctx.fillStyle = g; sctx.fillRect(0, READY_RECT.y, W, READY_RECT.h);
      sctx.fillStyle = 'rgba(255,210,63,' + (0.25 * pulse) + ')';
      for (let k = 0; k < 30; k++) sctx.fillRect(((k * 90 + menuTime * 200) % (W + 90)) - 90, READY_RECT.y, 30, READY_RECT.h);
      text('READY TO FIGHT!', W / 2, READY_RECT.y + 36, Math.round(26 * pulse + 4), '#ffffff', 'center');
      text(netGuest() ? 'WAITING FOR THE HOST TO START...' : watchMode ? 'CLICK HERE / ENTER = WATCH     CONTROLLER START = JOIN IN' : 'PRESS START / ENTER', W / 2, READY_RECT.y + 54, 8, '#fff3a8', 'center', false);
    }

    // Cursors on top
    players.forEach((p, i) => { if (localHuman(p)) drawCursor(p, i); });
    if (watchMode) drawCursor(host, -1);
    drawSelHold();
  });
}

