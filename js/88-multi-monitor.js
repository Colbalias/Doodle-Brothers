'use strict';
// ---------------- MONITORS (a row on the local GAME RULES): ONE FIGHT ACROSS 2+ MONITORS ----------------
// Every monitor is its OWN stage, and they're joined at the sides: jump (or get launched) off the right of one and you come
// flying in on the left of the next. The only KOs are off the OUTER sides, the top and the bottom.
//
// How it works: each monitor is a whole separate WORLD - its stage, its camera, its shots and sparks, its hit-freeze and its
// ultimate. The game only ever knows about one, so for each step (and each picture) a world's things are put into the game's
// own globals, the normal update / render runs, and they're taken out again. That's why every move, cutscene and 3D stage just
// works on any monitor: as far as they can tell there IS only one.
// Someone who's on another monitor is still in `fighters` (the damage cards, the win check), but as a GHOST: a stand-in that
// reads everything off the real one, and looks like it's waiting to respawn - which the whole game already leaves alone.
// Extra monitors are windows opened by this one, which paints them. (One monitor: SPLIT SCREEN.) Never online.
const MM = { want: false, on: false, n: 2, stages: [0, 1, 2, 3], split: false, wins: [], worlds: [], home: 0, at: new Map(), ghosts: new Map(), row: 0, setup: false, screens: null, note: '', kb: {}, cost: 0, tick: 0 };
{
const DOOR = { out: 300, wide: 60, inset: 70, cd: 0.35, hop: -620, push: 420, shot: 110 };   // out: how far past a stage's edge the way through is   wide: ...on a flat stage, how far inside its limit   shot: how far off the 1280 a shot goes through
const NO_STAGE = d => d.pit || d.chamber;                          // (THE PIT is walled in, and the TIME CHAMBER's sides lead back into itself)
const STAGES = () => STAGE_LIST.map((d, i) => i).filter(i => !NO_STAGE(STAGE_LIST[i]));

// ---- a world: everything that belongs to ONE monitor's fight ----
const LISTS = [projectiles, scythes, ropeFx, particles, ghosts, stains, cracks, pitCracks, painTexts, auraWaves, koFlashes, ultBalls, ecwWaves, omDecoys, iceWalls, fkFire,
               madPups, cShips, cNukes, cTracers, cAxeArcs, madMeteors, omLogs, mzBlasts];
const blank = () => ({ hitstop: 0, xray: null, lastXray: -1e9, ult: null, cage: null, camPunch: 0, ultBanner: null, shake: 0, impactFrame: 0, impactAt: null, critText: null, clashText: null,
                       ringTrip: null, ubTimer, ubArmed: false, ubDoubleT: 0, arcticFlashAt: -1e9, eraserFloods: [] });
const take = () => ({ hitstop, xray, lastXray, ult, cage, camPunch, ultBanner, shake, impactFrame, impactAt, critText, clashText, ringTrip, ubTimer, ubArmed, ubDoubleT, arcticFlashAt, eraserFloods });
const give = v => { ({ hitstop, xray, lastXray, ult, cage, camPunch, ultBanner, shake, impactFrame, impactAt, critText, clashText, ringTrip, ubTimer, ubArmed, ubDoubleT, arcticFlashAt, eraserFloods } = v); };
const fill = (a, b) => { a.length = 0; for (let i = 0; i < b.length; i++) a.push(b[i]); };
let real = [];                                                      // everyone in the match (the players - not clones)
function ghostOf(f) {
  let g = MM.ghosts.get(f); if (!g) MM.ghosts.set(f, g = Object.create(f));
  for (const k of Object.keys(g)) delete g[k];                      // (whatever got written on it last time is forgotten)
  g.mmGhost = f; g.respawnTimer = Infinity; g.action = null; g.x = 640; g.y = -4000; g.vx = g.vy = 0; g.hPortal = null; g.hChain = null;
  return g;
}
function enter(w) {
  give(w.v); stageDef = w.def; Object.assign(STAGE, w.STAGE); Object.assign(BLAST, w.BLAST); Object.assign(cam, w.cam);
  fill(PLATFORMS, w.plats); LISTS.forEach((a, i) => fill(a, w.lists[i])); S3.key = w.s3k; S3.geo = w.s3g;
  fighters.length = 0;
  for (const f of real) fighters.push(MM.at.get(f) === w.i ? f : ghostOf(f));
  for (const c of w.minions) fighters.push(c);
}
function leave(w) {
  w.v = take(); w.def = stageDef; w.STAGE = { ...STAGE }; w.BLAST = { ...BLAST }; w.cam = { ...cam };
  w.plats = PLATFORMS.slice(); LISTS.forEach((a, i) => { w.lists[i] = a.slice(); }); w.s3k = S3.key; w.s3g = S3.geo;
  w.minions = fighters.slice(real.length);
}
// between steps the rest of the game (the pause menu, results...) sees everybody, and no hit-freeze (each world runs its own)
function idle() {
  fighters.length = 0; for (const f of real) fighters.push(f);
  for (const w of MM.worlds) for (const c of w.minions) fighters.push(c);
  hitstop = 0; ult = null; impactFrame = 0; xray = null;
}
const inside = (w, fn) => { enter(w); try { return fn(); } finally { leave(w); } };

// ---- the way through ----
const doorX = d => wideFloor() ? (d > 0 ? stageR() - DOOR.wide : stageL() + DOOR.wide) : d > 0 ? STAGE.x + STAGE.w + DOOR.out : STAGE.x - DOOR.out;
const next = (w, d) => MM.worlds[w.i + d];
const HELD = new Set(['grab', 'holding', 'throw', 'grabbed', 'thrown', 'whipped', 'ultSeq', 'ultVictim', 'ultStart', 'clash', 'beamClash', 'sgWait', 'sunFrozen', 'timeStop', 'broadside', 'shipUlt', 'ultBeam', 'ledge', 'leeVictim', 'rgEcho']);
function canCross(f) {                                              // (not in the middle of a grab, a cutscene, an ultimate, a cage match...)
  const a = f.action;
  if (f.respawnTimer > 0 || f.out || f.jarred || f.buryT > 0 || (f.mmCD || 0) > time || sceneHeld(f) || inMadScene(f)) return false;
  if (ult && (ult.user === f || ult.target === f || (ult.extras || []).some(e => e.t === f))) return false;
  if (cage && cage.members.includes(f)) return false;
  if (a && (HELD.has(a.type) || a.holder || a.victim || a.freeze || typeof a.songT === 'number')) return false;
  return !fighters.some(o => o !== f && o.action && (o.action.victim === f || o.action.whipVictim === f || o.action.target === f && o.action.type !== 'attack'));
}
const trips = [];                                                   // (who's going through this step: done once every world has had its turn)
function findCrossers(w) {
  for (const f of real) {
    if (MM.at.get(f) !== w.i) continue;
    for (const d of [-1, 1]) {
      const to = next(w, d); if (!to || (f.x - doorX(d)) * d <= 0 || !canCross(f)) continue;
      if (scythes.some(q => q.owner === f)) resetWeapons(f);        // (a weapon he'd thrown comes with him)
      const mine = [];
      for (let i = fighters.length - 1; i >= real.length; i--) { const c = fighters[i]; if (c.owner !== f || c.dead) continue; if (c.action && HELD.has(c.action.type)) continue; mine.push(c); fighters.splice(i, 1); }   // (and so do his clones)
      crossFx(f, doorX(d), d, false);
      trips.push({ f, to, d, dy: f.y - STAGE.y, mine }); break;
    }
  }
  for (let i = projectiles.length - 1; i >= 0; i--) {               // SHOTS go through too
    const s = projectiles[i], d = Math.sign(s.vx || 0), to = d && next(w, d);
    if (!to || (s.kind && !['orb', 'bolt', 'missile'].includes(s.kind)) || s.clash || s.scyProxy || s.steer || s.ult || s.victim || s.phase === 'hold' || s.life <= 0 || Math.abs(s.vx) < 100) continue;
    if (d > 0 ? s.x < W + DOOR.shot : s.x > -DOOR.shot) continue;
    projectiles.splice(i, 1); trips.push({ s, to, d, dy: s.y - STAGE.y });
  }
}
function crossFx(f, x, d, inn) {
  const hard = f.action && f.action.type === 'hitstun', y = f.y - 50, ang = inn === (d > 0) ? 0 : Math.PI;
  burst(x, y, ['#ffffff', '#a8ecff', f.color], hard ? 46 : 16, ang, hard ? 1.2 : 0.8, hard ? 900 : 480, { grav: hard ? 700 : 0 });
  ring(x, y);
  if (!hard) { if (inn) sfx.whoosh(false); return; }
  shake = Math.max(shake, 16);                                      // LAUNCHED through it
  if (inn) { sfx.slam(); painTexts.push({ x: x + d * 130, y: y - 70, t: 0.9, max: 0.9, text: 'MONITOR SMASH!', big: true, ult: true }); }
}
function arrive(t) {
  const { to, d } = t;
  inside(to, () => {
    if (t.s) { const s = t.s; s.x = d > 0 ? -DOOR.shot + 5 : W + DOOR.shot - 5; s.y = STAGE.y + t.dy; s.trail = []; if (s.target) s.target = null; projectiles.push(s); return; }
    const f = t.f, x = doorX(-d), hard = f.action && f.action.type === 'hitstun', flat = wideFloor();
    MM.at.set(f, to.i); fighters[real.indexOf(f)] = f;
    Object.assign(f, { x: x + d * DOOR.inset, y: STAGE.y + t.dy, onPlatform: null, ground: false, mmCD: time + DOOR.cd, airJumps: AIR_JUMPS, airDodges: AIR_DODGES, dodgeCount: 0, dodgeRecover: 0, upSpecialUsed: false, ledgeUsed: false,   // (all your jumps back: it's a long way in)
                       hPortal: null, hChain: null, smear: null, odm: null, odmHook: null, flight: null, grassT: 0, face: hard ? f.face : d });
    if (!real.some(o => o !== f && MM.at.get(o) === to.i && o.respawnTimer <= 0)) {   // (nobody was here: the camera's already waiting for him - else it eases over as ever)
      const half = W / 2 / cam.z - 170; cam.x = d > 0 ? Math.min(cam.x, f.x + half) : Math.max(cam.x, f.x - half);
    }
    if (flat && f.y >= STAGE.y - 2) { f.y = STAGE.y; f.ground = true; if (f.vy > 0) f.vy = 0; }
    if (!hard) {
      f.vx = d * Math.max(Math.abs(f.vx || 0), DOOR.push); f.invuln = Math.max(f.invuln || 0, DOOR.cd);
      if (!f.ground && f.vy > DOOR.hop && t.dy < 250) f.vy = DOOR.hop;   // (a hop in - unless he was already falling to his death)
    }
    t.mine.forEach((c, i) => { Object.assign(c, { x: f.x - d * 26 * (i + 1), y: f.y, vx: f.vx, vy: f.vy, ground: f.ground, onPlatform: null }); fighters.push(c); });
    crossFx(f, x, d, true);
  });
}

// ---- one step of the whole thing ----
const update0 = update;
update = function (dt) { if (!MM.on) return update0(dt); step(dt); };
const kbFighter = () => real.find(f => f.controller === 'keyboard');
function step(dt) {
  const t0 = time, r0 = readyT, s0 = simFrame, k = kbFighter(), kw = k ? MM.at.get(k) : MM.home;
  const sp = Math.max(0.01, GAME_SPEED * timeScale * (turbo ? TURBO_SPEED : 1) * (slowmo > 0 ? SLOWMO_HIT_SCALE : 1)), realDt = dt / sp;
  const keysNow = { ...MM.kb, ...pressed }; MM.kb = {};
  if (MM.worlds.some(w => w.v.hitstop > 0)) latchPadTaps();         // (a tap during one monitor's hit-freeze isn't lost)
  let t1 = t0, r1 = r0, s1 = s0;
  for (const w of MM.worlds) {
    time = t0; readyT = r0; simFrame = s0;
    for (const q in pressed) delete pressed[q];
    if (w.i === kw) Object.assign(pressed, keysNow);                // (key presses only go to the monitor the keyboard player's on)
    enter(w);
    try {
      if (hitstop > 0) {
        hitstop -= dt;
        for (const f of fighters) if (f.action && typeof f.action.songT === 'number') f.action.songT += realDt;
        if (w.i === kw) MM.kb = keysNow;                            // (frozen: they're kept for after)
      } else { update0(dt); findCrossers(w); }
    } catch (e) { frameError(e, 'update (monitor ' + (w.i + 1) + ')'); }
    impactFrame = Math.max(0, impactFrame - realDt * Math.max(timeScale, 0.25));
    if (xray) { xray.t -= realDt; if (xray.t <= 0) xray = null; }
    leave(w);
    t1 = Math.max(t1, time); r1 = Math.min(r1, readyT); s1 = Math.max(s1, simFrame);
  }
  time = t1; readyT = r1; simFrame = s1;
  for (const t of trips.splice(0)) arrive(t);
  if (matchOver && matchOver.winner && matchOver.winner.mmGhost) matchOver.winner = matchOver.winner.mmGhost;
  idle();
}
// a ghost does nothing, and presses nothing (it would eat the real one's button presses)
const updateFighter0 = updateFighter; updateFighter = function (f, inp, dt) { if (f.mmGhost) return; return updateFighter0(f, inp, dt); };
const inputFor0 = inputFor; inputFor = function (f) { if (f.mmGhost) return emptyInput(); return MM.on && f.controller === 'dummy' && !f.minion && travel(f) || inputFor0(f); };
const watchdog0 = weaponWatchdog; weaponWatchdog = function (dt) {   // (a weapon on another monitor isn't lost)
  if (!MM.on) return watchdog0(dt);
  for (const f of fighters) if (f.mmGhost) f.minion = true;
  try { watchdog0(dt); } finally { for (const f of fighters) if (f.mmGhost) delete f.minion; }
};
// CPUs: nobody left to fight on this monitor = go and find them
function travel(f) {
  if (!(f.cpuLevel || DUMMY_MODES[dummyMode]).startsWith('AI') || f.respawnTimer > 0) return null;
  const w = MM.at.get(f), foes = real.filter(o => o !== f && !o.out && !allies(o, f));
  if (!foes.length || foes.some(o => MM.at.get(o) === w)) return null;
  const to = foes.map(o => MM.at.get(o)).sort((a, b) => Math.abs(a - w) - Math.abs(b - w))[0], d = Math.sign(to - w), I = emptyInput();
  I.dir = d; I.runHeld = I.full = true;
  const edge = d > 0 ? STAGE.x + STAGE.w : STAGE.x, near = (edge - f.x) * d;
  if (f.action && !['land', 'air'].includes(f.action.type)) { if (f.action.type === 'ledge') I.up = I.jumpTap = true; return I; }
  if (!wideFloor() && f.ground && near < 90) I.jumpTap = I.jumpHeld = true;                    // (off the edge with a jump...)
  else if (!f.ground) { I.jumpHeld = true; if (near < 0 && f.vy > 60 && f.y > STAGE.y - 160) I.jumpTap = true; }   // (...and another on the way down)
  else if (f.ground && f.onPlatform && f.onPlatform.solid !== true && Math.random() < 0.02) I.jumpTap = I.jumpHeld = true;
  return I;
}

// ---- drawing: every world in turn on the game's own canvas, then copied to its monitor ----
const render0 = render;
render = function () {
  if (!MM.on) return render0();
  const T = performance.now(); MM.tick++;
  const split = MM.split, order = split ? MM.worlds : [...MM.worlds.filter(w => w.i !== MM.home), MM.worlds[MM.home]];   // (this window's own one last: it's what's left on the canvas)
  let comp = null, cc = null;
  if (split) {
    comp = MM.comp || (MM.comp = document.createElement('canvas')); if (comp.width !== canvas.width || comp.height !== canvas.height) { comp.width = canvas.width; comp.height = canvas.height; }
    cc = comp.getContext('2d'); cc.fillStyle = '#000'; cc.fillRect(0, 0, comp.width, comp.height);
  }
  for (const w of order) {
    if (!split && w.i !== MM.home && MM.cost > 14 && MM.tick % 2) continue;      // (a slower computer: the other monitors get every second picture)
    enter(w);
    try { render0(); signs(w); } catch (e) { frameError(e, 'render (monitor ' + (w.i + 1) + ')'); } finally { leave(w); }
    if (split) {
      const n = MM.worlds.length, cols = n > 2 ? 2 : n, rows = Math.ceil(n / cols), pw = comp.width / cols, ph = comp.height / rows, c = w.i % cols, r = Math.floor(w.i / cols);
      const k = Math.min((pw - 6) / canvas.width, (ph - 6) / canvas.height), dw = canvas.width * k, dh = canvas.height * k;
      cc.drawImage(canvas, c * pw + (pw - dw) / 2, r * ph + (ph - dh) / 2, dw, dh);
    } else if (w.i !== MM.home) paint(MM.wins.find(q => q.i === w.i), c => canvas);
  }
  if (split) { sctx.setTransform(1, 0, 0, 1, 0, 0); sctx.globalAlpha = 1; sctx.drawImage(comp, 0, 0); }
  screenT(sctx); idle();
  MM.cost += (performance.now() - T - MM.cost) * 0.05;
};
function paint(q, from) {                                           // the picture, as big as fits, on one of the other windows
  if (!q || q.w.closed) return;
  const src = from(), iw = Math.max(1, q.w.innerWidth), ih = Math.max(1, q.w.innerHeight), dpr = q.w.devicePixelRatio || 1;
  const cw = Math.min(Math.round(iw * dpr), Math.max(640, Math.round(src.width * 1.0))), ch = Math.round(cw * ih / iw);
  if (q.cv.width !== cw || q.cv.height !== ch) { q.cv.width = cw; q.cv.height = ch; }
  const k = Math.min(cw / src.width, ch / src.height), c = q.c;
  if (Math.abs(cw - src.width * k) > 1 || Math.abs(ch - src.height * k) > 1) { c.fillStyle = '#000'; c.fillRect(0, 0, cw, ch); }
  c.drawImage(src, (cw - src.width * k) / 2, (ch - src.height * k) / 2, src.width * k, src.height * k);
}
// the way through, marked: a shimmer in the air where it is, and a sign at the side of the screen (what's there, and who)
function signs(w) {
  if (ult || impactFrame > 0 || fighters.some(f => f.action && f.action.freeze)) return;
  for (const d of [-1, 1]) {
    const to = next(w, d); if (!to) continue;
    const S = toScreen(doorX(d), STAGE.y), pulse = 0.5 + 0.5 * Math.sin(time * 4), L = -OX, R = SW - OX;
    if (S.x > L - 60 && S.x < R + 60) {
      const g = sctx.createLinearGradient(S.x - d * 46, 0, S.x + d * 10, 0); g.addColorStop(0, 'rgba(120,220,255,0)'); g.addColorStop(0.85, `rgba(120,220,255,${0.22 + 0.14 * pulse})`); g.addColorStop(1, 'rgba(255,255,255,0.75)');
      sctx.fillStyle = g; sctx.fillRect(Math.min(S.x - d * 46, S.x + d * 10), -OY, 56, SH);
    }
    const x = d > 0 ? R - 14 : L + 14, y = H * 0.4, al = d > 0 ? 'right' : 'left', nm = to.def.name;
    text(d > 0 ? nm + ' >' : '< ' + nm, x, y, 14, pulse > 0.5 ? '#ffffff' : '#a8ecff', al);
    real.filter(f => !f.out && (MM.at.get(f) - w.i) * d > 0).forEach((f, i) => text(f.name, x, y + 32 + i * 26, 12, f.color, al));
  }
}

// ---- the other windows ----
async function findScreens() {
  MM.screens = [];
  try { const D = await window.getScreenDetails(); const cur = D.currentScreen; MM.screens = D.screens.filter(s => s !== cur).map(s => ({ l: s.left, t: s.top, w: s.width, h: s.height, sure: true })); }
  catch (e) { if (window.screen && screen.isExtended) MM.screens = [{ l: screen.availLeft + screen.availWidth, t: screen.availTop, w: screen.availWidth, h: screen.availHeight }]; }   // (not told where: a guess - it can be dragged over)
  if (!MM.touched) MM.split = !MM.screens.length;
}
function openWins() {                                               // one for every monitor but this one
  MM.wins = MM.wins.filter(q => !q.w.closed);
  while (MM.wins.length > MM.n - 1) MM.wins.pop().w.close();
  while (MM.wins.length < MM.n - 1) {
    const j = MM.wins.length, s = (MM.screens || [])[j] || { l: (window.screenX || 0) + 60 * (j + 1), t: (window.screenY || 0) + 60 * (j + 1), w: 960, h: 540 };
    let w = null; try { w = window.open('', '_blank', `popup=yes${s.sure ? ',frame=no' : ''},left=${s.l},top=${s.t},width=${s.w},height=${s.h}`); } catch (e) {}
    if (!w) return false;
    const D = w.document; D.title = 'Doodle Brothers - Monitor ' + (j + 2);
    D.documentElement.style.cssText = D.body.style.cssText = 'margin:0;height:100%;background:#000;overflow:hidden';
    const cv = D.createElement('canvas'); cv.style.cssText = 'display:block;width:100vw;height:100vh'; D.body.appendChild(cv);
    const full = () => { try { const p = D.fullscreenElement ? D.exitFullscreen() : D.documentElement.requestFullscreen(); if (p && p.catch) p.catch(() => {}); } catch (e) {} };
    cv.addEventListener('dblclick', full);
    for (const ty of ['keydown', 'keyup']) w.addEventListener(ty, e => {   // (whichever window you last clicked, the keyboard still plays)
      if (e.code === 'F11') { e.preventDefault(); if (ty === 'keydown') full(); return; }
      e.preventDefault(); window.dispatchEvent(new KeyboardEvent(ty, { code: e.code, key: e.key, repeat: e.repeat, shiftKey: e.shiftKey, ctrlKey: e.ctrlKey, altKey: e.altKey, bubbles: true, cancelable: true }));
    });
    const sc = D.createElement('script'); sc.textContent = 'setInterval(function () { if (!window.opener || window.opener.closed) window.close(); }, 1000);'; D.body.appendChild(sc);   // (the game's gone: so is this)
    MM.wins.push({ w, cv, c: cv.getContext('2d'), i: 0, sure: !!s.sure });
  }
  try { window.focus(); } catch (e) {}
  return true;
}
const closeWins = () => { for (const q of MM.wins.splice(0)) try { q.w.close(); } catch (e) {} };
addEventListener('pagehide', closeWins);
function sortWins() {                                               // left to right, the way they really are on the desk
  if (MM.split) { MM.home = 0; return; }
  const all = [{ x: window.screenX, me: true }, ...MM.wins.map(q => ({ x: q.w.screenX, q }))].sort((a, b) => a.x - b.x);
  all.forEach((o, i) => { if (o.me) MM.home = i; else o.q.i = i; });
}
setInterval(() => {                                                 // between fights: a card on the other windows; back at the menus: they close
  if (MM.want && scene !== 'fight' && (scene === 'home' || (scene === 'rules' && !MM.setup))) { MM.want = MM.on = false; closeWins(); return; }
  if (MM.on && scene !== 'fight' && scene !== 'options' && scene !== 'controls' && scene !== 'movesets') { MM.on = false; MM.worlds = []; }
  if (MM.on && !MM.split && MM.wins.some(q => q.w.closed)) MM.split = true;   // (somebody shut one mid-fight: everything carries on, split on this one)
  if (scene === 'fight' || !MM.wins.length) return;
  sortWins();
  for (const q of MM.wins) { if (q.w.closed) continue;
    const c = q.c, w = q.cv.width = 1280, h = q.cv.height = Math.round(1280 * Math.max(1, q.w.innerHeight) / Math.max(1, q.w.innerWidth));
    c.fillStyle = '#121014'; c.fillRect(0, 0, w, h); c.textAlign = 'center'; c.fillStyle = '#ffd23f'; c.font = `70px ${MARKER_FONT}`; c.fillText('MONITOR ' + (q.i + 1), w / 2, h / 2 - 40);
    c.fillStyle = '#ffffff'; c.font = `40px ${MARKER_FONT}`; c.fillText(STAGE_LIST[MM.stages[q.i]].name, w / 2, h / 2 + 24);
    c.fillStyle = '#a8a0ae'; c.font = `22px ${MARKER_FONT}`; c.fillText(q.sure ? 'F11 or double-click = full screen' : 'Drag this onto your other monitor, then F11 or double-click = full screen', w / 2, h / 2 + 90); }
}, 300);

// ---- starting a fight ----
const startMatch0 = startMatch;
startMatch = function () {
  const go = MM.want && rulesFor && !sandbox && !netActive() && !netRulesNext && !(arcade && arcade.active) && !(hb && hb.active) && !(chess && chess.active);
  MM.on = false; if (go) { sortWins(); gameOptions.stage = STAGE_VOTE; voteStage = MM.stages[MM.home]; }
  startMatch0();
  if (go) begin();
};
function begin() {
  real = fighters.slice(0, REAL_FIGHTERS); MM.at.clear(); MM.ghosts.clear(); MM.worlds = []; MM.kb = {}; trips.length = 0; MM.cost = 0;
  const together = real.length < 4;                                 // (2-3 of you start together, on this window's monitor; more are dealt out across them all)
  real.forEach((f, i) => { f.mmCD = 0; MM.at.set(f, together ? MM.home : i % MM.n); });
  for (let i = 0; i < MM.n; i++) {
    applyStage(MM.stages[i]);
    const w = { i, def: stageDef, v: blank(), STAGE: { ...STAGE }, BLAST: { ...BLAST }, plats: PLATFORMS.slice(), cam: { x: STAGE.x + STAGE.w / 2, y: STAGE.y - 110, z: 0.85 }, lists: LISTS.map(() => []), minions: [], s3k: '', s3g: null };
    MM.worlds.push(w); inside(w, () => { for (const f of real) if (MM.at.get(f) === i) resetFighter(f, false); });
  }
  MM.on = true; idle();
}
const openStageVote0 = openStageVote;                               // (the stages are already picked: straight into it)
openStageVote = function (net) { if (!MM.want || !rulesFor || sandbox || Array.isArray(net)) return openStageVote0(net); if (!MM.split && !openWins()) MM.split = true; startMatch(); };

// ---- the setup screen (GAME RULES with MONITORS on: FIGHT! comes here first, to pick the stages) ----
const rows = () => [...Array.from({ length: MM.n }, (_, i) => 'm' + i), 'show', 'go'];
const rowRect = k => ({ x: W / 2 - 290, y: 392 + k * 40, w: 580, h: 34 });
function change(row, d) {
  if (row === 'show') { MM.touched = true; MM.split = !MM.split; MM.note = ''; }
  else if (row[0] === 'm') { const L = STAGES(), i = +row[1]; MM.stages[i] = L[(L.indexOf(MM.stages[i]) + d + L.length) % L.length]; save(); }
  else return; menuSfx('move');
}
const save = () => { try { localStorage.setItem('doodle-monitors', JSON.stringify(MM.stages)); } catch (e) {} };
try { const s = JSON.parse(localStorage.getItem('doodle-monitors') || 'null'), L = STAGES(); if (Array.isArray(s) && s.length === 4 && s.every(i => L.includes(i))) MM.stages = s; else MM.stages = [0, 1, 3, 4]; } catch (e) { MM.stages = [0, 1, 3, 4]; }
function goSelect() {
  if (!MM.split && !openWins()) { MM.split = true; MM.note = 'COULDN\'T OPEN ANOTHER WINDOW - USING SPLIT SCREEN. PRESS AGAIN TO GO ON'; closeWins(); menuSfx('back'); return; }
  if (MM.split) closeWins();
  MM.want = true; MM.setup = false; rulesGo0();                     // (on to the fighters, with the preset's rules)
}
const rulesGo0 = rulesGo;
rulesGo = function () {
  const n = curRules().monitors || 0; MM.want = false;
  if (!n) return rulesGo0();
  MM.n = clamp(n, 2, 4); MM.setup = true; MM.row = rows().length - 1; MM.note = ''; menuSfx('go'); findScreens();
};
const back = () => { MM.setup = false; closeWins(); menuSfx('back'); };
const rulesUpdate0 = rulesUpdate;
rulesUpdate = function (dt) {
  if (!MM.setup) return rulesUpdate0(dt);
  for (const d of menuDevices(dt)) {
    const R = rows();
    if (d.tap.up) { MM.row = (MM.row + R.length - 1) % R.length; menuSfx('move'); }
    if (d.tap.down) { MM.row = (MM.row + 1) % R.length; menuSfx('move'); }
    if (d.tap.left) change(R[MM.row], -1);
    if (d.tap.right) change(R[MM.row], 1);
    if (d.tap.ok || d.tap.start) { if (R[MM.row] === 'go') { goSelect(); break; } change(R[MM.row], 1); }
    if (d.tap.back || d.tap.esc) { back(); break; }
  }
  if (MM.setup && (mouse.moved || mouse.click)) rows().forEach((r, k) => { const q = rowRect(k); if (!inRect(mouse, q)) return; MM.row = k; if (mouse.click) { if (r === 'go') goSelect(); else change(r, mouse.x < W / 2 ? -1 : 1); } });
  if (MM.setup && mouse.right) back();
  mouse.click = mouse.right = mouse.moved = false; MM.row = Math.min(MM.row, rows().length - 1);
};
const drawRules0 = drawRules;
drawRules = function () {
  if (!MM.setup) return drawRules0();
  sctx.setTransform(1, 0, 0, 1, 0, 0); screenT(sctx); sctx.globalAlpha = 1;
  sctx.fillStyle = '#121014'; sctx.fillRect(-OX, -OY, SW, SH);
  const g = sctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(58,142,232,0.3)'); g.addColorStop(1, 'rgba(0,0,0,0)'); sctx.fillStyle = g; sctx.fillRect(-OX, -OY, SW, SH);
  text(MM.n + ' MONITORS', W / 2, 70, 30, '#ffd23f', 'center');
  text('EVERY MONITOR IS A DIFFERENT STAGE - JUMP OFF THE SIDE OF ONE AND ONTO THE NEXT', W / 2, 106, 9, '#c9bfc4', 'center');
  const n = MM.n, R = rows(), mw = n > 3 ? 240 : 290, mh = mw * 0.5625, gap = 34, x0 = W / 2 - (n * mw + (n - 1) * gap) / 2;
  for (let i = 0; i < n; i++) {                                     // the monitors, side by side on the desk
    const r = { x: x0 + i * (mw + gap), y: 140, w: mw, h: mh }, on = R[MM.row] === 'm' + i, cx = r.x + mw / 2;
    sctx.fillStyle = '#2a2a30'; sctx.fillRect(cx - 12, r.y + mh, 24, 24); sctx.fillRect(cx - 48, r.y + mh + 22, 96, 7);
    sctx.fillStyle = on ? '#ffd23f' : '#3b3b44'; sctx.fillRect(r.x - 7, r.y - 7, mw + 14, mh + 14); sctx.fillStyle = '#000'; sctx.fillRect(r.x - 3, r.y - 3, mw + 6, mh + 6);
    drawStageThumb(MM.stages[i], r);
    if (i < n - 1) text('<>', r.x + mw + gap / 2, r.y + mh / 2 + 6, 13, '#a8ecff', 'center');
  }
  const S = MM.screens, val = r => r === 'show' ? ['SHOW THEM ON', MM.split ? 'THIS SCREEN (SPLIT)' : 'SEPARATE MONITORS'] : r === 'go' ? null : ['STAGE ' + (+r[1] + 1) + (r === 'm0' ? ' (LEFT)' : +r[1] === n - 1 ? ' (RIGHT)' : ''), STAGE_LIST[MM.stages[+r[1]]].name];
  R.forEach((r, k) => {
    const q = rowRect(k), on = k === MM.row, v = val(r);
    sctx.fillStyle = on ? (v ? 'rgba(58,142,232,0.9)' : '#d62a22') : 'rgba(20,16,18,0.88)'; sctx.fillRect(q.x, q.y, q.w, q.h);
    if (v) { text(v[0], q.x + 16, q.y + 23, 10, '#ffffff', 'left', false); text('< ' + v[1] + ' >', q.x + q.w - 16, q.y + 23, 10, on ? '#ffffff' : '#ffd23f', 'right', false); }
    else text('PICK FIGHTERS', W / 2, q.y + 23, 12, '#ffffff', 'center', false);
  });
  const found = !S ? 'LOOKING FOR MONITORS...' : S.length ? (S.length + 1) + ' MONITORS FOUND' : 'ONLY ONE MONITOR FOUND';
  text(MM.note || (!MM.split && S && S.length + 1 < n ? found + ' - THE REST OPEN AS SMALLER WINDOWS' : found), W / 2, H - 38, 9, MM.note ? '#ff8a3c' : '#a8ecff', 'center');
  text('UP / DOWN = PICK   -   LEFT / RIGHT = CHANGE   -   K / ESC = BACK', W / 2, H - 14, 8, '#8f8f98', 'center');
};
MM.step = step; MM.enter = enter; MM.leave = leave; MM.idle = idle;   // (for testing)
}
