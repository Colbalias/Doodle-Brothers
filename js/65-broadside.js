// =====================================================================
//  CAPTAIN HEEL'S SIDE ULTIMATE (SIDE + I): BROADSIDE BARRAGE
//  (after Snake's Grenade Launcher in Brawl.) His pirate ship sails in across the FRONT of the screen, he leaps off the
//  stage and out onto her deck, and works a cannon from there: a crosshair over the fight, steered with the stick / the
//  move keys, J or K to fire. Everyone else is still down on the stage, free to run, jump, dodge and block - every ball
//  shows where it's going to land. The last ball is a powder keg: bigger, and it hits a lot harder.
//  While he's aboard nothing can touch him. When he's out of shots (or time) he drops back in where he left from.
//
//  All of the fight's part (the crosshair, the balls) lives in f.action, in WORLD units, so online rollback saves it by itself.
//  Drawing never changes any of it.
// =====================================================================
const BROADSIDE = {
  sail: 0.85, leap: 0.6, aim: 9.4, leave: 0.55,         // the timeline (seconds): she sails in / he leaps aboard / the shooting / back
  shots: 8, reload: [0.54, 0.95], flight: 0.42,                 // reload: between shots. flight: from the muzzle to the target (their time to get out). he loads in time with the song: fast if he's behind, slower if he's ahead, so the last ball is ready right on its line (BROADSIDE_SONG.say)
  speed: 1150, accel: 9000, walk: 0.45,                  // the crosshair (walk: the stick only pushed a little = fine aim)
  r: 120, core: 60, edge: 0.7,                          // the blast; inside `core` = a direct hit (full), further out = `edge` of it
  hit: { dmg: 10, base: 400, growth: 4.6, angle: 68, ultHit: true },
  last: { r: 185, core: 100, hit: { dmg: 20, base: 700, growth: 8.4, angle: 55, ultHit: true, ultFinal: true } },
  drop: 280, safe: 0.7,                                 // coming back: from this high over where he left, and untouchable this long
};
CHARACTERS.AIDEN.sideUlt = { name: 'BROADSIDE BARRAGE', broadside: true };
const BR_AIMT = BROADSIDE.sail + BROADSIDE.leap;        // (when the shooting starts)
const inBroadside = f => !!(f && f.action && f.action.type === 'broadside');
const brAboard = f => inBroadside(f) && f.action.t >= BROADSIDE.sail && f.action.ph !== 'done';   // (off the stage: not drawn there, nothing to walk into)

const BR_P = {
  hail: pose({ lean: -0.18, bob: -2, legA: [0.45, 0.2], legB: [-0.45, 0.1], armA: [3.1, 0.05], armB: [-1.57, 1.57], armC: [1.4, -1.5], armD: [-1.4, 1.5] }),
  leap: pose({ lean: 0.2, bob: 0, legA: [1.1, 1.7], legB: [-0.3, 1.1], armA: [2.8, 0.1], armB: [2.4, 0.2], armC: [1.9, 0.3], armD: [-1.2, 0.4] }),
};
function brAimPose(f, a) {                                // at the gun: never still - he leans the way he's aiming, heaves on it, and gets kicked back by every shot
  const T = a.t, k = clamp(a.kick || 0, 0, 1), s = clamp(a.vx / BROADSIDE.speed, -1, 1), u = clamp(a.vy / BROADSIDE.speed, -1, 1), b = Math.sin(T * 5.2) * 0.05;
  const load = !k && a.cd > 0 ? Math.sin(a.cd * 26) * 0.35 : 0;                                         // (ramming the next ball home)
  return pose({ lean: 0.2 - 0.5 * k + 0.1 * u + b, bob: -7 - 5 * k + Math.sin(T * 5.2) * 1.6, legA: [0.75 - 0.2 * k, 0.6], legB: [-0.6 - 0.25 * k, 0.25],
    armA: [1.45 + 1.3 * k - 0.15 * u + load, 0.15 + b], armB: [1.2 + 0.9 * k + 0.2 * s - load, 0.25], armC: [1.05 + 0.4 * k - 0.2 * s, 0.35 - b], armD: [0.85 - 1.4 * k + load, 0.4] });
}

function startBroadside(f) {
  const L = stageL() + 60, R = stageR() - 60, onStage = f.ground && f.x > stageL() && f.x < stageR();
  const home = { x: onStage ? f.x : clamp(f.x, L, R), y: onStage ? f.y : STAGE.y };
  const foe = nearestFoe(f);
  Object.assign(f, { flight: null, vx: 0, vy: 0, running: false, crouching: false, shielding: false });
  if (f.shipSong) stopBuffer(f.shipSong, 0.1);
  f.shipSong = playBuffer(broadsideBuf, BROADSIDE_SONG.vol, BROADSIDE_SONG.from);   // "Pirate Metal Drinking Crew" from 3:23 - till the last ball is fired
  f.brSong = true;
  f.action = { type: 'broadside', t: 0, ph: 'sail', songT: 0, load: 0, dir: f.face, home, x0: f.x, y0: f.y, x: foe ? foe.x : home.x, y: foe ? foe.y - 50 : home.y - 60, vx: 0, vy: 0,
               shots: BROADSIDE.shots, cd: 0.15, kick: 0, balls: [], ev: new Set(), pose: BR_P.hail };
}
function endBroadside(f) {                                // back in from above, over where he left the stage
  const a = f.action, h = a.home;
  f.action = null; f.x = clamp(h.x, stageL() + 40, stageR() - 40); f.y = h.y - BROADSIDE.drop; f.vx = 0; f.vy = 120; f.ground = false; f.onPlatform = null;
  f.invuln = Math.max(f.invuln || 0, BROADSIDE.safe); f.disp = null;
  endShipSong(f); burst(f.x, f.y - 50, FIRE, 16, Math.PI / 2, 0.8, 380, { grav: -200 }); sfx.whoosh(true);
}
// how long the next ball takes to load: what's left till the song's line, shared out over the balls he still has
const brReload = a => clamp((BROADSIDE_SONG.say - a.songT) / Math.max(1, a.shots) * uiRealRate(), BROADSIDE.reload[0], BROADSIDE.reload[1]);
function stepBroadside(f, a, dt, inp) {
  const B = BROADSIDE, T = a.t, once = k => !a.ev.has(k) && a.ev.add(k);
  f.vx = f.vy = 0; f.shielding = false; f.running = false; f.crouching = false; f.atkBuf = f.spcBuf = f.grabBuf = f.ultBuf = f.jumpBuf = f.dodgeBuf = 0;
  a.kick = Math.max(0, (a.kick || 0) - dt * 3.2); a.songT += dt / uiRealRate();   // (where the song is, in real seconds - the main loop keeps it going through hit-freezes)
  if (T < B.sail) {                                       // the ship sails in across the front - he hails her, fist up
    f.x = a.x0; f.y = a.y0; a.pose = { ...BR_P.hail, bob: -2 + Math.sin(T * 11) * 2, armA: [3.1 + Math.sin(T * 14) * 0.18, 0.05] };
    if (once('horn')) { sfx.beam(0.4); painTexts.push({ x: f.x, y: f.y - 170, t: 1.0, max: 1.0, text: 'ALL HANDS ON DECK!', big: true }); }
    return;
  }
  f.x = a.home.x; f.y = a.home.y;
  if (T < BR_AIMT) {                                      // ...and LEAPS out of the fight, onto her deck
    a.ph = 'leap'; a.pose = BR_P.leap;
    if (once('leap')) { dust(a.x0, a.y0, 16, 2.2); ring(a.x0, a.y0); sfx.whoosh(true); }
    return;
  }
  if (once('aboard')) { a.ph = 'aim'; shake = Math.max(shake, 10); sfx.slam(); }
  // ---- the crosshair ----
  if (a.ph === 'aim') {
    let dx = inp.dir || 0, dy = (inp.down ? 1 : 0) - (inp.up ? 1 : 0); const m = Math.hypot(dx, dy) || 1, sp = B.speed * (inp.walk && !inp.full ? B.walk : 1);
    a.vx = approach(a.vx, dx / m * sp, B.accel * dt); a.vy = approach(a.vy, dy / m * sp, B.accel * dt);
    a.x = clamp(a.x + a.vx * dt, BLAST.left + 80, BLAST.right - 80); a.y = clamp(a.y + a.vy * dt, BLAST.top + 80, Math.min(BLAST.bottom - 80, STAGE.y + (stageDef.sanctum ? 1200 : 260)));
    // ---- FIRE (tap, or hold it down: he fires as fast as he can load) ----
    a.cd -= dt; a.load += dt;
    if (a.shots === 1 && a.rl) a.cd = Math.max(B.reload[0] - a.load, (BROADSIDE_SONG.say - a.songT) * uiRealRate());   // (THE LAST BALL: kept right on the line, whatever hit-freezes there were)
    if (a.cd <= 0 && a.shots > 0 && (inp.atkTap || inp.atkHeld || inp.spcTap || inp.spcHeld)) {
      a.shots--; a.load = 0; a.cd = a.rl = brReload(a); a.kick = 1;
      a.balls.push({ x: a.x, y: a.y, t: 0, last: a.shots === 0 });
      shake = Math.max(shake, a.shots ? 8 : 14); coltenSwordSfx('artillery', a.shots ? 0.7 : 1, a.shots ? 1.15 : 0.85); sfx.huge();
    }
    if (a.shots <= 0 || T >= BR_AIMT + B.aim) { a.ph = 'hold'; a.vx = a.vy = 0; }
  }
  if (a.ph !== 'aim' && f.shipSong && a.songT >= BROADSIDE_SONG.end) { stopBuffer(f.shipSong, BROADSIDE_SONG.fade); f.shipSong = null; }   // (the last ball's away - or time's up - and the line's been said: the song stops there)
  a.pose = brAimPose(f, a);
  // ---- the balls coming down ----
  for (const b of a.balls) b.t += dt;
  const land = a.balls.filter(b => b.t >= B.flight); a.balls = a.balls.filter(b => b.t < B.flight);
  for (const b of land) brBlast(f, b);
  if (f.action !== a) return;
  if (a.ph === 'hold' && !a.balls.length) { a.ph = 'leave'; a.leaveT = 0; sfx.whoosh(true); }
  if (a.ph === 'leave') { a.leaveT += dt; a.pose = BR_P.leap; if (a.leaveT >= B.leave) endBroadside(f); }
}
function brBlast(f, b) {                                  // a cannonball lands: everyone in the blast (not his side)
  const L = b.last ? BROADSIDE.last : BROADSIDE, big = b.last ? 1.6 : 1;
  burst(b.x, b.y, ['#ffffff', '#fff3a8', '#ffd23f', '#ff8a1a'], 26 * big, 0, Math.PI, 640 * big, { grav: 200 });
  burst(b.x, b.y, ['#5a4a3a', '#3b200e', '#2a2a2e'], 18 * big, -Math.PI / 2, 1.5, 560 * big, { grav: 1100 }); ring(b.x, b.y); if (b.last) { ring(b.x, b.y - 20); ring(b.x, b.y - 50); }
  fkFlames(b.x, b.y, 24 * big, 1.6, 620 * big);
  if (Math.abs(b.y - STAGE.y) < 70 && b.x > STAGE.x && b.x < STAGE.x + STAGE.w) { dust(b.x, STAGE.y, 12 * big, 2.2); cracks.push({ x: b.x, y: STAGE.y, life: 2.5, max: 2.5, seed: Math.random() * 1000, size: 0.8 * big }); }
  shake = Math.max(shake, 10 * big); hitstop = Math.max(hitstop, b.last ? 0.12 : 0.03); sfx.slam(); if (b.last) sfx.huge();
  const was = ultHitCtx; ultHitCtx = true;
  for (const t of fighters.slice()) {
    if (t === f || allies(f, t) || t.respawnTimer > 0 || t.out || t.dead || t.halo > 0 || t.poofT > 0) continue;
    const d = Math.hypot(t.x - b.x, (t.y - hurtH(t) / 2) - b.y); if (d > L.r + t.w / 2) continue;
    const k = d <= L.core ? 1 : BROADSIDE.edge;
    applyHit(t, { ...L.hit, dmg: L.hit.dmg * k, base: L.hit.base * k, growth: L.hit.growth * k }, Math.sign(t.x - b.x) || 1, f.ultPower || 1, t.x, t.y - 50, { by: f });
  }
  ultHitCtx = was;
  if (ultBalls.length) ubSweep(f, b.x, b.y, L.r, L.hit.dmg, 1, b, 'br');
}

// ---------------- THE CAMERA: the whole stage (and whoever's furthest out), held up in the top part of the screen - the ship's along the bottom ----------------
function broadsideCam(alive) {
  const f = alive.find(q => inBroadside(q) && q.action.t >= BROADSIDE.sail * 0.4 && q.action.ph !== 'leave'); if (!f) return null;
  const a = f.action, seen = alive.filter(q => !inBroadside(q)), xs = seen.map(q => clamp(q.x, BLAST.left + 150, BLAST.right - 150)), ys = seen.map(q => clamp(q.y, BLAST.top + 200, STAGE.y + (stageDef.sanctum ? 1100 : 160)));
  const mid = STAGE.x + STAGE.w / 2, c = wideFloor() ? clamp(xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : mid, stageL() + 300, stageR() - 300) : mid, half = Math.min(STAGE.w / 2, 520);
  const x0 = Math.min(c - half, a.x, ...xs) - 90, x1 = Math.max(c + half, a.x, ...xs) + 90, y0 = Math.min(STAGE.y - 330, a.y - 70, ...ys.map(y => y - 150)), y1 = Math.max(STAGE.y + 40, a.y + 40, ...ys);
  const z = clamp(Math.min((W - 60) / (x1 - x0), (H - 270) / (y1 - y0)), 0.36, 0.95);
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2 + (H / 2 - (30 + (H - 270) / 2)) / z, z, speed: 3.6 };
}

// ---------------- THE CPU ----------------
// at the gun: runs the crosshair onto someone (leading them - the better the CPU, the better), and fires once it's on them
const BR_AI = { EASY: { lead: 0, err: 130, wait: 0.45 }, NORMAL: { lead: 0.4, err: 80, wait: 0.2 }, HARD: { lead: 0.6, err: 50, wait: 0.08 }, MASTER: { lead: 0.75, err: 30, wait: 0.03 },
                IMPOSSIBLE: { lead: 1, err: 10, wait: 0 }, BOSS: { lead: 1, err: 6, wait: 0 }, FERAL: { lead: 0.2, err: 100, wait: 0.5 } };
function aiBroadside(f, level) {
  const inp = emptyInput(), a = f.action, K = BR_AI[level] || BR_AI.NORMAL; if (a.ph !== 'aim') return inp;
  let v = null, bd = 1e9;
  for (const t of fighters) {
    if (t === f || allies(f, t) || t.respawnTimer > 0 || t.out || t.dead || t.halo > 0 || t.poofT > 0 || inBroadside(t)) continue;
    const d = Math.hypot(t.x - a.x, t.y - 50 - a.y) + (t.minion ? 400 : 0); if (d < bd) { bd = d; v = t; }
  }
  if (!v) return inp;
  const ai = a.ai || (a.ai = { n: -1, ex: 0, ey: 0, on: 0 });
  if (ai.n !== a.shots) { ai.n = a.shots; ai.ex = (Math.random() - 0.5) * 2 * K.err; ai.ey = (Math.random() - 0.5) * K.err; ai.on = 0; }   // (a fresh bit of error for every shot)
  const fl = BROADSIDE.flight * K.lead, air = !v.ground && !(v.action && v.action.type === 'ledge');
  const tx = v.x + clamp(v.vx * fl, -320, 320) + ai.ex, fall = v.y + (air ? v.vy * fl + 0.5 * GRAVITY * fl * fl * 0.7 : 0);
  const ty = (v.x > stageL() && v.x < stageR() && v.y <= STAGE.y + 5 ? Math.min(fall, STAGE.y) : fall) - 45 + ai.ey;
  const dx = tx - a.x, dy = ty - a.y;
  if (Math.abs(dx) > 14) inp.dir = Math.sign(dx);
  if (Math.abs(dy) > 14) { if (dy > 0) inp.down = true; else inp.up = true; }
  if (Math.hypot(dx, dy) < 130) inp.walk = true;
  if (Math.hypot(dx, dy) < 75) ai.on += STEP;
  const late = BR_AIMT + BROADSIDE.aim - a.t < a.shots * (BROADSIDE.reload[0] + 0.15);                                   // (running out of time: let them all go)
  if (a.cd <= 0 && (ai.on > K.wait || (late && Math.hypot(dx, dy) < 150))) inp.atkTap = true;
  return inp;
}
// on the stage under it: nobody up there to hit - keep moving, and get out from under a ball that's coming down on you (jump, run, or shield it)
const BR_DODGE = { EASY: 0.25, NORMAL: 0.4, HARD: 0.55, MASTER: 0.68, IMPOSSIBLE: 0.85, BOSS: 0.9, FERAL: 0.3 };
const BR_REACT = { EASY: 0.3, NORMAL: 0.24, HARD: 0.19, MASTER: 0.16, IMPOSSIBLE: 0.1, BOSS: 0.07, FERAL: 0.28 };   // (how long after the shot they see it coming)
function aiUnderBroadside(f, ai, level) {
  if (f.minion || f.respawnTimer > 0) return;
  const h = fighters.find(q => q !== f && !allies(f, q) && brAboard(q)); if (!h) return;
  const L = stageL(), R = stageR(); if (f.x < L - 5 || f.x > R + 5 || f.y > STAGE.y + 20) return;                     // (off the stage: getting home comes first)
  const act = f.action; if (act && ['hitstun', 'dizzy', 'grabbed', 'thrown', 'holding', 'ledge'].includes(act.type)) return;
  const W0 = ai.br && ai.br.of === h.action ? ai.br : (ai.br = { of: h.action, dir: 1, t: 0, seen: new Map() });
  for (const b of [...W0.seen.keys()]) if (!h.action.balls.includes(b)) W0.seen.delete(b);
  let near = null;
  for (const b of h.action.balls) {
    const r = (b.last ? BROADSIDE.last.r : BROADSIDE.r) + 45; if (Math.hypot(f.x - b.x, f.y - 45 - b.y) > r) continue;
    if (!W0.seen.has(b)) W0.seen.set(b, Math.random() < (BR_DODGE[level] ?? 0.45) ? (Math.random() < 0.3 ? 'block' : 'run') : 'none');
    if (!near || b.t > near.b.t) near = { b, plan: W0.seen.get(b) };
  }
  const other = fighters.some(o => o !== f && !allies(f, o) && !brAboard(o) && o.respawnTimer <= 0 && !o.out && Math.abs(o.x - f.x) < 420);
  if (near && near.plan !== 'none' && near.b.t >= (BR_REACT[level] ?? 0.24)) {
    const left = BROADSIDE.flight - near.b.t; ai.tapAtk = ai.tapSpc = ai.tapGrab = ai.tapUlt = false; ai.holdBtn = null; ai.up = ai.down = false;
    if (near.plan === 'block' && f.ground) { ai.dir = 0; ai.tapJump = false; if (left < 0.2) { ai.block = true; ai.tapBlock = !f.shielding; } return; }
    let d = Math.sign(f.x - near.b.x) || W0.dir; if ((d < 0 && f.x < L + 70) || (d > 0 && f.x > R - 70)) d = -d;
    ai.dir = d; ai.run = true; ai.block = false; if (f.ground && left < 0.3 && Math.abs(f.x - near.b.x) < 60) { ai.tapBlock = true; } return;   // (too late to run clear: roll out)
  }
  if (other) return;                                                                                                  // (someone else down here to fight)
  ai.tapAtk = ai.tapSpc = ai.tapGrab = ai.tapUlt = ai.tapBlock = false; ai.holdBtn = null; ai.up = ai.down = false; ai.block = false; ai.flyTap = 0;
  if ((W0.t -= STEP) <= 0) { W0.t = 0.4 + Math.random() * 0.8; W0.dir = Math.random() < 0.25 ? 0 : Math.random() < 0.5 ? -1 : 1; if (f.ground && Math.random() < 0.3) { ai.tapJump = true; ai.jumpHold = 0.2; } }
  if (f.x < L + 110) W0.dir = 1; else if (f.x > R - 110) W0.dir = -1;
  ai.dir = W0.dir; ai.run = false;                                                                                    // (on the move, not flat out - the sprint's for getting clear)
}

// ---------------- DRAWING (screen units, over the fight, under the damage cards) ----------------
const BR_GUN = { x: 0.265, up: 128, len: 118 };           // where the cannon sits: across the screen, up from the bottom, how long the barrel looks
function brGun(f, i, n) {                                 // the cannon's breech, its muzzle and the way it points: always at the crosshair
  const a = f.action, bob = Math.sin(time * 1.7) * 4, gx = W * (BR_GUN.x + (n > 1 ? i * 0.4 : 0)), gy = H + OY - BR_GUN.up + bob, C = toScreen(a.x, a.y);
  const dx = C.x - gx, dy = C.y - gy + 70, d = Math.hypot(dx, dy) || 1, ang = clamp(Math.atan2(dx, -dy), -1.05, 1.05), len = BR_GUN.len * clamp(d / 420, 0.75, 1.1), k = a.kick || 0;
  const ux = Math.sin(ang), uy = -Math.cos(ang), bx = gx - ux * 20 * k, by = gy - uy * 26 * k;
  return { x: bx, y: by, ux, uy, len, mx: bx + ux * len, my: by + uy * len, C };
}
const brPoly = (c, p, fill, ink, w = 4) => { c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.fillStyle = fill; c.fill(); if (ink) { c.strokeStyle = ink; c.lineWidth = w; c.lineJoin = 'round'; c.stroke(); } };
function drawBrDeck(k) {                                  // her deck, close up: planks along the bottom, the rail in front (k: 0..1 = risen into view)
  const L = -OX - 80, R = W + OX + 80, B = H + OY + 60, bob = Math.sin(time * 1.7) * 4, y = H + OY - 92 + bob + (1 - k) * 260, ink = '#1a0e06', c = ctx;
  c.save(); c.translate(W / 2, y); c.rotate(Math.sin(time * 1.1) * 0.006); c.translate(-W / 2, -y);
  // the rail: a fat gilded beam on turned posts, the sea-dark gaps between them
  c.fillStyle = 'rgba(16,9,5,0.55)'; c.fillRect(L, y - 24, R - L, 60);
  for (let x = Math.floor(L / 74) * 74; x < R; x += 74) { brPoly(c, [[x - 9, y - 26], [x + 9, y - 26], [x + 13, y + 4], [x + 8, y + 40], [x - 8, y + 40], [x - 13, y + 4]], '#7a4722', ink, 3); c.fillStyle = 'rgba(255,214,150,0.28)'; c.fillRect(x - 6, y - 20, 4, 54); }
  let g = c.createLinearGradient(0, y - 46, 0, y - 20); g.addColorStop(0, '#b0703a'); g.addColorStop(0.45, '#8a5228'); g.addColorStop(1, '#4e2b14');
  c.fillStyle = g; c.fillRect(L, y - 46, R - L, 26); c.fillStyle = '#e0b040'; c.fillRect(L, y - 48, R - L, 5); c.fillStyle = ink; c.fillRect(L, y - 51, R - L, 3); c.fillRect(L, y - 21, R - L, 4);
  // the deck itself, planks running away toward the rail
  g = c.createLinearGradient(0, y + 36, 0, B); g.addColorStop(0, '#5a3318'); g.addColorStop(1, '#94602f'); c.fillStyle = g; c.fillRect(L, y + 36, R - L, B - y + 300);
  c.strokeStyle = 'rgba(30,15,6,0.75)'; c.lineWidth = 3; for (let i = -14; i <= 14; i++) { c.beginPath(); c.moveTo(W / 2 + i * 62, y + 36); c.lineTo(W / 2 + i * 108, B + 40); c.stroke(); }
  c.fillStyle = ink; c.fillRect(L, y + 34, R - L, 4);
  c.restore();
}
function drawBrCannon(f, G) {
  const c = ctx, a = f.action, { x, y, ux, uy, len } = G, nx = -uy, ny = ux, ink = '#0c0a0c', at = (s, w) => [x + ux * s + nx * w, y + uy * s + ny * w];
  const grad = w => { const p = at(0, -w), q = at(0, w), g = c.createLinearGradient(p[0], p[1], q[0], q[1]); g.addColorStop(0, '#24242c'); g.addColorStop(0.3, '#7d7d8c'); g.addColorStop(0.42, '#a9a9b8'); g.addColorStop(0.62, '#4a4a56'); g.addColorStop(1, '#16161c'); return g; };
  const ang = Math.atan2(ux, -uy), oval = (s, w, h, fill) => { const p = at(s, 0); c.save(); c.translate(p[0], p[1]); c.rotate(ang); c.beginPath(); c.ellipse(0, 0, w, h, 0, 0, Math.PI * 2); c.fillStyle = fill; c.fill(); c.strokeStyle = ink; c.lineWidth = 4; c.stroke(); c.restore(); };
  c.save();
  // the carriage: the far cheeks and the wheels
  for (const s of [-1, 1]) { const wx = x + s * 58; c.beginPath(); c.arc(wx, y + 66, 27, 0, Math.PI * 2); c.fillStyle = '#5a3318'; c.fill(); c.strokeStyle = ink; c.lineWidth = 5; c.stroke(); c.beginPath(); c.arc(wx, y + 66, 9, 0, Math.PI * 2); c.fillStyle = '#e0b040'; c.fill(); c.lineWidth = 3; c.stroke(); }
  // the barrel, away from us: the muzzle is the far, small end
  oval(len, 31, 13, '#3a3a44'); brPoly(c, [at(-6, -45), at(len, -29), at(len, 29), at(-6, 45)], grad(42), ink, 5);
  for (const [s, w] of [[len * 0.92, 33], [len * 0.55, 39], [len * 0.18, 45]]) brPoly(c, [at(s - 5, -w), at(s + 5, -w + 1), at(s + 5, w - 1), at(s - 5, w)], '#c8952f', ink, 3);
  oval(-4, 46, 34, '#3d3d48'); oval(-10, 33, 23, '#565664'); oval(-16, 14, 12, '#c8952f');                                  // the breech and its knob, nearest us
  brPoly(c, [[x - 66, y + 20], [x - 40, y + 8], [x - 34, y + 74], [x - 74, y + 78]], '#7a4722', ink, 4); brPoly(c, [[x + 66, y + 20], [x + 40, y + 8], [x + 34, y + 74], [x + 74, y + 78]], '#6b3d1f', ink, 4);
  // the fuse, and the blast out of the muzzle
  const fz = at(14, 0); c.strokeStyle = '#e9dfc0'; c.lineWidth = 3; c.beginPath(); c.moveTo(fz[0], fz[1] - 20); c.quadraticCurveTo(fz[0] + 8, fz[1] - 34, fz[0] + 2 + Math.sin(time * 9) * 3, fz[1] - 42); c.stroke();
  const k = a.kick || 0;
  if (k > 0.45) { const u = (k - 0.45) / 0.55, m = at(len + 14, 0);
    for (const [r, col] of [[74, 'rgba(255,122,26,0.85)'], [50, '#ffd23f'], [28, '#ffffff']]) { c.fillStyle = col; c.beginPath(); for (let i = 0; i <= 18; i++) { const q = i / 18 * Math.PI * 2 + ang, rr = r * u * (i % 2 ? 0.55 : 1.15); c.lineTo(m[0] + Math.cos(q) * rr, m[1] + Math.sin(q) * rr); } c.fill(); } }
  if (k > 0) for (let i = 0; i < 7; i++) { const u = 1 - k, m = at(len + 20 + u * (40 + i * 16), (i - 3) * (12 + 26 * u)); c.globalAlpha = 0.5 * k; c.fillStyle = i % 2 ? '#d8d2c8' : '#a8a29a'; c.beginPath(); c.arc(m[0], m[1] - u * 26, 14 + 26 * u, 0, Math.PI * 2); c.fill(); }
  c.restore();
}
function drawBrHeel(f, x, y, S, back) {                   // him, big, in front of everything (back: turned away from us, toward the fight)
  const g = figureOf(f), fig = { ...g, x: 0, y: 0, vx: 0, vy: 0, face: back ? 1 : f.action.dir, pose: f.disp || f.action.pose }; if (g.d3 && back) fig.d3 = { ...g.d3, f: 1, th: -1.12, w: 0 };
  ctx.save(); ctx.translate(x, y); ctx.scale(S, S);
  if (!sketch && !pixelMode) drawFigure(fig, { tint: FIG_OUTLINE_COLOR, outline: FIG_OUTLINE });
  drawFigure(fig); ctx.restore();
}
function drawBrBall(b, G) {                               // a ball on its way: out of the muzzle toward us-to-them, shrinking, and the mark where it'll land
  const c = ctx, u = clamp(b.t / BROADSIDE.flight, 0, 1), P = toScreen(b.x, b.y), Z = camZ(), R = (b.last ? BROADSIDE.last.r : BROADSIDE.r) * Z;
  c.save();
  c.globalAlpha = 0.16 + 0.22 * u; c.fillStyle = '#ff3a1a'; c.beginPath(); c.arc(P.x, P.y, R, 0, Math.PI * 2); c.fill();
  c.globalAlpha = 0.9; c.strokeStyle = '#ff3a1a'; c.lineWidth = 3; c.beginPath(); c.arc(P.x, P.y, R, 0, Math.PI * 2); c.stroke(); c.strokeStyle = '#ffd23f'; c.beginPath(); c.arc(P.x, P.y, R * (1 - u) + 4, 0, Math.PI * 2); c.stroke();
  const at = q => { const e = 1 - Math.pow(1 - q, 1.6); return { x: lerp(G.mx, P.x, e), y: lerp(G.my, P.y, e) - Math.sin(q * Math.PI) * 95, r: lerp(b.last ? 40 : 27, (b.last ? 26 : 17) * Z, e) }; };
  for (let i = 9; i > 0; i--) { const q = u - i * 0.035; if (q <= 0) continue; const s = at(q); c.globalAlpha = 0.4 * (1 - i / 10); c.fillStyle = i < 3 ? '#ffb04a' : '#cfc8bd'; c.beginPath(); c.arc(s.x, s.y, s.r * (0.7 + i * 0.05), 0, Math.PI * 2); c.fill(); }
  const s = at(u), g = c.createRadialGradient(s.x - s.r * 0.35, s.y - s.r * 0.4, s.r * 0.1, s.x, s.y, s.r); g.addColorStop(0, b.last ? '#ff9a5a' : '#9a9aaa'); g.addColorStop(0.4, b.last ? '#a3261a' : '#3a3a44'); g.addColorStop(1, '#0c0a0c');
  c.globalAlpha = 1; c.fillStyle = g; c.strokeStyle = '#0c0a0c'; c.lineWidth = 3; c.beginPath(); c.arc(s.x, s.y, s.r, 0, Math.PI * 2); c.fill(); c.stroke();
  c.restore();
}
function drawBrReticle(f, G) {                            // THE CROSSHAIR: a ship's wheel of a sight - it goes red when it's on someone, and the ring round it fills as he reloads
  const c = ctx, a = f.action, P = G.C, Z = camZ(), last = a.shots === 1, R = clamp((last ? BROADSIDE.last.r : BROADSIDE.r) * Z, 40, 130), rd = 1 - clamp(a.cd / (a.rl || BROADSIDE.reload[0]), 0, 1);
  const on = fighters.some(t => t !== f && !allies(f, t) && t.respawnTimer <= 0 && !t.out && !t.dead && !brAboard(t) && Math.hypot(t.x - a.x, t.y - hurtH(t) / 2 - a.y) < (last ? BROADSIDE.last.r : BROADSIDE.r)), col = on ? '#ff2a1a' : '#ffd23f', spin = time * (on ? 1.6 : 0.5), pop = 1 + 0.25 * (a.kick || 0);
  c.save(); c.translate(P.x, P.y); c.scale(pop, pop); c.lineCap = 'round';
  for (const [w, s] of [[9, '#0c0a0c'], [4, col]]) {
    c.strokeStyle = s; c.lineWidth = w; c.beginPath(); c.arc(0, 0, R, 0, Math.PI * 2); c.stroke();
    c.beginPath(); for (let i = 0; i < 4; i++) { const q = i * Math.PI / 2; c.moveTo(Math.cos(q) * R * 0.3, Math.sin(q) * R * 0.3); c.lineTo(Math.cos(q) * R * 1.28, Math.sin(q) * R * 1.28); } c.stroke();
    c.beginPath(); for (let i = 0; i < 8; i++) { const q = spin + i * Math.PI / 4; c.moveTo(Math.cos(q) * R * 0.86, Math.sin(q) * R * 0.86); c.lineTo(Math.cos(q) * R, Math.sin(q) * R); } c.stroke();
  }
  c.strokeStyle = 'rgba(12,10,12,0.8)'; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, R * 0.7, 0, Math.PI * 2); c.stroke();
  c.strokeStyle = rd >= 1 ? '#ffffff' : '#ff8a1a'; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, R * 0.7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * rd); c.stroke();
  c.fillStyle = '#0c0a0c'; c.beginPath(); c.arc(0, 0, 7, 0, Math.PI * 2); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(0, 0, 4, 0, Math.PI * 2); c.fill();
  c.restore();
}
const brShown = () => ult || fighters.some(f => inBroadside(f) && f.uiFrozen) ? [] : fighters.filter(f => inBroadside(f) && f.respawnTimer <= 0);   // (someone else's cutscene is on: that comes first)
function drawBroadside() {
  const S = brShown(); if (!S.length) return;
  const B = BROADSIDE, F = S.reduce((p, q) => q.action.t > p.action.t ? q : p), a = F.action, T = a.t, out = a.ph === 'leave' ? clamp(a.leaveT / B.leave, 0, 1) : 0;
  const deck = a.ph === 'leave' ? 1 - easeOut(out) : easeOut(clamp((T - B.sail - B.leap * 0.35) / (B.leap * 0.55), 0, 1));
  // THE SHIP: across the front from behind him, then she swings in so close that all that's left is her rail and her deck
  const near = clamp((T - B.sail) / (B.leap * 0.75), 0, 1);
  if (near < 1 || out > 0) {
    const d = a.dir, sc = 1.55 + 1.5 * near * near, k = easeOut(clamp(T / B.sail, 0, 1)), x = out ? W / 2 + d * (easeOut(out) * 1700) : lerp(W / 2 - d * 1650, W / 2, k), al = out ? 0.85 * Math.min(1, out * 6) * (1 - out * 0.5) : 0.9 * (1 - near);
    ctx.save(); ctx.translate(x, H + OY - 62 + 210 * near * near + Math.sin(time * 2.1) * 7); ctx.scale(sc, sc); ctx.rotate(Math.sin(time * 1.7) * 0.012);
    drawPirateShip({ px: d * SHIP.L / 2, py: 0, th: 0, alpha: al }, d); ctx.restore();
    ctx.save(); ctx.globalAlpha = al; ctx.fillStyle = '#e8f4ff';                                                               // (the spray she's throwing up)
    for (let i = 0; i < 16; i++) { const q = (time * 1.7 + i * 0.37) % 1; ctx.beginPath(); ctx.arc(x + d * (430 - i * 55) * sc / 1.55 - d * q * 60, H + OY - 8 - Math.sin(q * Math.PI) * (26 + (i % 4) * 12), 13 * (1 - q) + 4, 0, Math.PI * 2); ctx.fill(); } ctx.restore();
  }
  if (deck > 0) drawBrDeck(deck);
  S.forEach((f, i) => {
    const A = f.action, G = brGun(f, i, S.length), hx = G.x - 96, hy = H + OY - 14 + Math.sin(time * 1.7) * 4, big = 2.05;
    if (A.t < B.sail) return;
    for (const b of A.balls) drawBrBall(b, G);
    if (A.ph === 'leap') {                                // HIS LEAP: out of the fight, up over the top and down onto the deck, getting bigger the whole way
      const u = clamp((A.t - B.sail) / B.leap, 0, 1), p = toScreen(A.x0, A.y0), e = u * u * (3 - 2 * u);
      if (deck > 0) { ctx.save(); ctx.translate(0, (1 - deck) * 260); drawBrCannon(f, G); ctx.restore(); }
      drawBrHeel(f, lerp(p.x, hx, e), lerp(p.y, hy, e) - Math.sin(u * Math.PI) * 250, lerp(camZ(), big, e), u > 0.55);
    } else if (A.ph === 'leave') {
      const u = clamp(A.leaveT / B.leave, 0, 1); ctx.save(); ctx.translate(0, easeOut(u) * 260); drawBrCannon(f, G); ctx.restore();
      drawBrHeel(f, hx + u * 120, hy - easeOut(u) * 900, lerp(big, 0.8, u), true);
    } else {
      drawBrCannon(f, G); const k = A.kick || 0; drawBrHeel(f, hx - 16 * k, hy + 6 * k, big, true);
      if (A.ph === 'aim') drawBrReticle(f, G);
    }
  });
}
function drawBroadsideHud() {                             // the shots he has left, the time he has left, and (for a person) what to press
  const S = brShown(); if (S.length) S.forEach((f, i) => {
    const a = f.action; if (a.ph !== 'aim') return;
    const c = sctx, x = W * (0.5 + (S.length > 1 ? (i - 0.5) * 0.4 : 0)), y = 42, n = BROADSIDE.shots, w = 34, k = clamp((BR_AIMT + BROADSIDE.aim - a.t) / BROADSIDE.aim, 0, 1);
    c.save();
    for (let q = 0; q < n; q++) { const px = x + (q - (n - 1) / 2) * w, left = q >= n - a.shots, big = q === n - 1; c.globalAlpha = left ? 1 : 0.25; c.beginPath(); c.arc(px, y, big ? 15 : 11, 0, Math.PI * 2); c.fillStyle = big ? '#a3261a' : '#2a2a32'; c.fill(); c.lineWidth = 3; c.strokeStyle = left ? '#ffd23f' : '#0c0a0c'; c.stroke(); c.fillStyle = 'rgba(255,255,255,0.65)'; c.beginPath(); c.arc(px - 4, y - 4, 3, 0, Math.PI * 2); c.fill(); }
    c.globalAlpha = 1; c.fillStyle = '#0c0a0c'; c.fillRect(x - 139, y + 21, 278, 10); c.fillStyle = k < 0.25 ? '#ff3a1a' : '#ffd23f'; c.fillRect(x - 136, y + 24, 272 * k, 4);
    c.restore();
    if (humanControlled(f) && a.t < BR_AIMT + 2.6) text('MOVE TO AIM  -  ATTACK TO FIRE', x, y + 54, 12, '#ffffff', 'center');
  });
}
