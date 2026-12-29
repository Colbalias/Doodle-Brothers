'use strict';
// ---------------- HUNTER'S COMEBACK: UNFAZED ----------------
// Knocked out on one of his LAST TWO stocks with a full ULT meter (any form), or in LEGENDARY with the RAGE bar full: he's back on the stage and goes into LEGENDARY 3 (this is the only way he gets
// it), TELEPORTS to whoever knocked him out and folds them over ONE punch to the gut. They hit the floor, get back up and throw A THOUSAND PUNCHES
// at him. He stands there, hands on his hips, and yawns. Then he FLICKS them, once. All of it on the stage they were fighting on.
// It runs as an 'hGrindCut' action with a.quake set, so it shares Glacier Grind's freeze, camera and safety from the blast lines.
// Afterwards he keeps the same last form his comeback always gave him. Nobody there to hit = the old comeback (08-transforms.js).
// Seconds in:
const FAULT = { grow: [0.25, 1.15], vanish: 1.5, appear: 1.64, gut: 2.1, drop: 2.6, floor: 2.9, up: 3.6,
  start: 4.7, yawn: 7.3, stop: 11.3, wind: 13.6, last: 14.5,         // (the punches run from start to stop; no. 1000 lands just after)
  dmg: { gut: 8, floor: 2 },
  final: { dmg: 23, base: 600, growth: 5.0, angle: 48, ultFinal: true } };
{
const HOT = HUNTER_FORMS[3].aura, GOLD = '#ffb03a', ROCK = ['#8a7566', '#5d4d45', '#ffcf7a'];
const quakeF = () => fighters.find(f => f.action && f.action.type === 'hGrindCut' && f.action.quake) || null;
const smooth = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };

// THE SONG: sounds/battle/hunter-comeback.wav (26s of the clip from 0:23.2, just before the first sung word: more than it needs, in case the game runs slow), until the flick. It rides in Glacier Grind's
// slot, so it only ever plays while the scene does, and the battle music ducks under it.
const SONG = { src: 'sounds/battle/hunter-comeback.wav', vol: 0.9 };
const playSong = gateSound('grindSong', function (f) {
  stopGrindSong(f); if (!soundOn) return null;
  let el; try { el = new Audio(SONG.src); } catch (e) { return null; }
  el.preload = 'auto'; el.volume = clamp(SONG.vol * settings.master * settings.music * 1.6, 0, 1); el.play().catch(() => {});
  const h = { el, at: performance.now() }; f.grindSong = h; return h;
}, (h, [f]) => { if (h && f) f.grindSong = h; });
startHunterL3Comeback = function (f) {
  const v = fsFoe(f, f.lastHitBy), w = f.action;
  if (!v) {                                                        // (they went out too: he waits for them to come back - a second or so. The OLD Legendary 3 cutscene never plays any more)
    const since = w && w.type === 'sgWait' && w.since !== undefined ? w.since : time;
    if (time - since < 3) {
      f.x = clamp(f.x, BLAST.left + 160, BLAST.right - 160); f.y = clamp(f.y, BLAST.top + 160, STAGE.y + 260); f.vx = f.vy = 0;
      f.action = { type: 'sgWait', t: 0, hL3: true, since }; return;
    }
    const y = stageDef.ring ? ringTop() : STAGE.y, x0 = stageDef.ring ? (ringL() + ringR()) / 2 : (stageL() + stageR()) / 2;   // (nobody's coming: he just powers up)
    Object.assign(f, { x: x0, y, vx: 0, vy: 0, ground: true, onPlatform: null, respawnTimer: 0, shielding: false, flight: null, grassT: 0, rage: 0, hForm: 3, action: { type: 'land', t: 0, dur: 0.35 } }); delete f.hairGrow;
    f.invuln = Math.max(f.invuln || 0, 1.2); ultBanner = { t: 1.6, title: 'COMEBACK', name: 'UNFAZED', color: HOT, who: f };
    auraWaves.push({ x: x0, y: y - 60, t: 0, dur: 0.5, max: 260, color: HOT }); shake = Math.max(shake, 16); sfx.huge(); return;
  }
  const gy = stageDef.ring ? ringTop() : STAGE.y, l = stageDef.ring ? ringL() : stageL(), r = stageDef.ring ? ringR() : stageR(), x = (l + r) / 2;
  f.rage = 0; f.ultBuf = f.atkBuf = f.spcBuf = f.jumpBuf = f.grabBuf = 0;
  Object.assign(f, { x, y: gy, vx: 0, vy: 0, ground: true, onPlatform: null, respawnTimer: 0, shielding: false, flight: null, grassT: 0 });
  f.invuln = Math.max(f.invuln || 0, 1.2);
  const D = v.x >= x ? 1 : -1; f.face = D;
  v.shielding = false; v.flight = null; v.vx = v.vy = 0; v.drawZ = 0; v.action = { type: 'whipped', t: 0, holder: f, spin: 0 };
  f.action = { type: 'hGrindCut', quake: true, comeback: true, t: 0, songT: 0, victim: v, whipVictim: v, held: v, ev: new Set(), D, gy, l, r, vx0: v.x, vy0: v.y, blowT: -9, arm: 0, fist: [20, -60], cam: { x, y: gy - 80, z: 1.35, speed: 5 } };
  ultBanner = { t: 1.6, title: 'COMEBACK', name: 'UNFAZED', color: HOT, who: f };
  impactFrame = 0.1; impactAt = { x, y: gy - 50, ang: 0, all: true, focus: true, invert: true };
  shake = Math.max(shake, 16); sfx.huge(); playSong(f);
};

const V = {                                                        // how the one being hit looks
  stun: T => pose({ lean: -0.12 + 0.03 * Math.sin(T * 9), armA: [0.9, -1.1], armB: [0.5, -1.4], legA: [0.45, 0.3], legB: [-0.4, 0.2] }),
  fold: T => pose({ lean: 1.15, bob: -4, armA: [1.5 + 0.1 * Math.sin(T * 30), 0.2], armB: [1.3, 0.3], legA: [0.9, 0.2], legB: [0.6, 0.3] }),
  flat: (T, k) => pose({ lean: 0.5 * k, armA: [1.7 + 0.7 * k, -0.4], armB: [-1.5 - 0.6 * k, 0.4], legA: [0.4 + 0.9 * k, 0.5], legB: [-0.3 + 0.8 * k, 0.6] }),
};
function stepQuake(f, a, dt) {
  const C = FAULT, v = a.victim; a.songT += dt / uiRealRate();
  const T = a.songT, S = hScale(f), gy = a.gy, D = a.D, ev = k => (a.ev.has(k) ? false : (a.ev.add(k), true));
  if (!v || !fighters.includes(v) || v.respawnTimer > 0 || !v.action || v.action.type !== 'whipped') { stopGrindSong(f); delete f.hairGrow; f.hForm = 3; f.y = gy; f.ground = true; f.action = { type: 'land', t: 0, dur: 0.2 }; return; }
  const pw = powerOf(f), vs = ((v.look && v.look.scale) || 1) * (v.sizeMul || 1), camOn = (x, y, z, sp) => { a.cam = { x, y, z, speed: sp }; };
  const hurt = d => { v.damage += d * pw; v.hitFlash = 0.08; v.lastHitBy = f; v.lastHitAt = time; };
  const lie = (y, k) => { v.action.spin = -D * Math.PI / 2; v.x = a.hx; v.y = y - 6 + 48 * vs; v.face = D; v.action.qPose = V.flat(T, k); };
  const debris = (x, y, n, sp) => burst(x, y, ROCK, n, -Math.PI / 2, 1.3, sp, { grav: 1300 });
  f.vx = f.vy = v.vx = v.vy = 0; f.ground = true; f.y = gy; f.face = D;

  if (T >= C.grow[0]) { f.hForm = 3; f.hairGrow = clamp((T - C.grow[0]) / (C.grow[1] - C.grow[0]), 0, 1); }   // (his own LEGENDARY 3, growing in)
  if (T < C.vanish) {                                              // ---- up off one knee, the last form coming in
    const k = smooth(T / 1.1), sh = 0.03 * Math.sin(T * 55);
    v.x = a.vx0; v.y = a.vy0; v.action.qPose = V.stun(T);
    a.fist = [24 + 6 * k, lerp(-26, -62, k)];
    a.pose = pose({ lean: lerp(0.75, -0.08, k) + sh, bob: lerp(-34, -4, k), legA: [lerp(1.4, 0.5, k), lerp(1.7, 0.3, k)], legB: [lerp(-0.2, -0.5, k), lerp(1.6, 0.2, k)], armB: [-0.5 - 0.3 * k, -0.9], grip: a.fist, oneGrip: true });
    shake = Math.max(shake, 3 + 6 * k); camOn(f.x, gy - 80, 1.35 + 0.25 * k, 5);
    if (Math.random() < dt * 40) particles.push({ x: f.x + (Math.random() - 0.5) * 260, y: gy - 2, vx: 0, vy: -160 - Math.random() * 340, life: 0.7, max: 0.7, size: 2 + Math.random() * 5, color: ROCK[Math.floor(Math.random() * 3)], type: 'bit', grav: 0 });
    if (T > 0.95 && ev('form')) { sfx.huge(); shake = 20; camPunch = 0.7; debris(f.x, gy - 50, 24, 600); auraWaves.push({ x: f.x, y: gy - 60, t: 0, dur: 0.5, max: 260, color: HOT }); }
    return;
  }
  const px = clamp(a.vx0, a.l + 130, a.r - 130), side = px - D * 50 * S;
  if (T < C.gut) {                                                 // ---- gone... and right in front of them, already swinging
    if (ev('gone')) { ghosts.push({ fig: figureOf(f), life: 0.35, max: 0.35, color: HOT }); burst(f.x, gy - 60, [HOT, '#ffffff'], 24, 0, Math.PI, 520, { grav: 0 }); sfx.vanish(); }
    const pull = smooth((T - C.vanish) / 0.25), vy = Math.min(a.vy0, gy); v.x = lerp(a.vx0, px, pull); v.y = vy; v.face = -D; v.action.qPose = V.stun(T);
    f.x = side; f.y = vy; f.ground = vy >= gy - 1; f.drawZ = T < C.appear ? -1 : 0.6; a.hide = T < C.appear;
    if (T >= C.appear && ev('here')) { burst(f.x, vy - 60, [HOT, '#ffffff'], 24, 0, Math.PI, 520, { grav: 0 }); ring(f.x, vy - 50); sfx.vanish(); }
    const u = clamp((T - C.appear) / (C.gut - C.appear), 0, 1), k = u < 0.72 ? -easeOut(u / 0.72) : lerp(-1, 1, (u - 0.72) / 0.28);
    a.fist = [lerp(4, 50, (k + 1) / 2), -48 - 6 * (1 - Math.abs(k))];
    a.pose = pose({ lean: 0.12 + 0.35 * k, bob: -14, legA: [0.8 + 0.2 * k, 0.8], legB: [-0.7 - 0.2 * k, 0.4], armB: [0.2 - 0.9 * k, -1.3], grip: a.fist, oneGrip: true });
    camOn((f.x + v.x) / 2, vy - 60, 1.75, 14); return;
  }
  if (T < C.floor) {                                               // ---- ONE punch to the gut: folded over his fist, then dropped
    const vy = Math.min(a.vy0, gy); f.x = side; f.drawZ = 0.6; a.hide = false;
    if (ev('gut')) {
      hurt(C.dmg.gut); a.blowT = T; hitstop = Math.max(hitstop, 0.16); shake = 30; camPunch = 1; sfx.hit(1); sfx.huge(); v.squash = -0.3;
      impactFrame = 0.12; impactAt = { x: px, y: vy - 48, ang: 0, all: true, focus: true, invert: true };
      for (let i = 0; i < 3; i++) auraWaves.push({ x: px + D * 20, y: vy - 48, t: -i * 0.07, dur: 0.4, max: 130 + 70 * i, color: i % 2 ? HOT : '#ffffff' });
      burst(px + D * 20, vy - 48, ['#ffffff', HOT], 30, D > 0 ? 0 : Math.PI, 0.5, 1000, { grav: 0 }); startXray(v, 'RIBS', px, vy - 48, true);
    }
    const u = T - C.gut, k = clamp((T - C.drop) / (C.floor - C.drop), 0, 1), lift = 12 * Math.sin(clamp(u / 0.5, 0, 1) * Math.PI);
    f.y = lerp(vy, gy, k * k); a.fist = [lerp(52, 34, k), -50 - lift * 0.6]; a.hx = px + D * 24;
    a.pose = pose({ lean: 0.5 - 0.3 * k, bob: -14 + 6 * k, legA: [1.0, 0.7], legB: [-0.9, 0.3], armB: [-0.8, -1.1], grip: a.fist, oneGrip: true });
    v.x = lerp(px + D * 10, a.hx, k); v.y = lerp(vy - lift, gy - 6 + 48 * vs, k * k); v.face = -D; v.action.spin = -D * Math.PI / 2 * k * k; v.action.qPose = V.fold(T);
    camOn(px, lerp(vy, gy, k) - 55, 1.8 - 0.3 * k, 10); return;
  }
  if (T < C.up) {                                                  // ---- flat on the floor. He looks down at them, hands on his hips
    if (ev('floor')) { if (xray && xray.v === v) xray = null; hurt(C.dmg.floor); sfx.slam(); shake = 24; camPunch = 0.8; dust(a.hx, gy, 24, 2.6); ring(a.hx, gy - 8); debris(a.hx, gy - 6, 22, 620); cracks.push({ x: a.hx, y: gy, life: 1.2, max: 1.2, seed: 41, size: 1.4 }); }
    const k = smooth((T - C.floor) / 0.4); f.x = side; f.drawZ = 0.6; hips(a, T, k);
    lie(gy - 14 * Math.max(0, Math.sin((T - C.floor) * 9)) * (1 - k), 0.3 * (1 - k)); camOn(px, gy - 90, 1.3, 6); return;
  }
  f.x = side; f.drawZ = -0.4; const near = f.x + D * (34 * S + 24 * vs), chest = gy - 58 * S;
  v.face = -D; v.action.spin = 0; v.y = gy; v.x = a.hx;
  if (T < C.start) {                                               // they get to one knee, then up, shaking, and go for him
    const k = smooth((T - C.up) / 0.6), r = clamp((T - (C.start - 0.3)) / 0.3, 0, 1); hips(a, T, 1); v.x = lerp(a.hx + D * 50, near, r * r);
    v.action.qPose = pose({ lean: lerp(0.8, 0.15, k) + 0.3 * r, bob: lerp(-26, -4, k), legA: [lerp(1.3, 0.5, k) + 0.5 * r, lerp(1.6, 0.3, k)], legB: [lerp(-0.2, -0.45, k) - 0.4 * r, lerp(1.5, 0.3, k)], armA: [lerp(0.5, -0.5, r), -1.7], armB: [0.7, -1.9 + 0.1 * Math.sin(T * 40)] });
    camOn((f.x + v.x) / 2, gy - 75, 1.45, 5); return;
  }
  const spark = (n, sp) => { const y = chest + (Math.random() - 0.5) * 44 * S; burst(f.x + D * 17 * S, y, ['#ffffff', HOT, '#8a7566'], n, D > 0 ? 0 : Math.PI, 1.1, sp, { grav: 500 }); };
  if (T < C.stop) {                                                // ---- A THOUSAND PUNCHES. He doesn't move
    const u = (T - C.start) / (C.stop - C.start); a.count = Math.min(999, Math.floor(1 + 998 * Math.pow(u, 1.7)));
    if (a.nextHit === undefined) a.nextHit = T;
    while (T >= a.nextHit) {
      a.gapT = lerp(0.2, 0.06, clamp(u * 2, 0, 1)); a.nextHit += a.gapT; a.hits = (a.hits || 0) + 1; a.blowT = T; spark(3 + Math.round(5 * u), 420 + 380 * u); shake = Math.max(shake, 5 + 9 * u);
      if (T - (a.sndT ?? -9) > 0.085) { a.sndT = T; sfx.hit(0.35 + 0.45 * u + 0.15 * Math.random()); }
    }
    for (let i = 0; i < 3; i++) if (u > 0.25 + i * 0.25 && ev('wave' + i)) { debris(f.x - D * 60, gy - 6, 18 + 10 * i, 700); dust(f.x - D * 40, gy, 14 + 6 * i, 2.4); shake = 20; camPunch = 0.6; sfx.slam(); }   // (it goes right through him and tears up the floor behind)
    a.ph = a.hits + clamp((T - a.blowT) / a.gapT, 0, 1); v.x = near + D * 3 * Math.sin(T * 50); v.action.qPose = punches(a.ph, T);
    const y0 = (T - C.yawn) / 1.3; if (y0 > 0 && y0 < 1) yawn(a, T, Math.sin(y0 * Math.PI)); else hips(a, T, 1);
    f.hitFlash = 0; camOn((f.x + v.x) / 2 + D * 6, gy - 78 - 6 * u, 1.55 + 0.4 * u, 5); return;
  }
  if (T < C.wind) {                                                // ---- number ONE THOUSAND, with everything they've got left. Then... quiet
    const u = T - C.stop, w = clamp(u / 0.45, 0, 1), hit = u >= 0.55, q = clamp((u - 0.95) / 0.6, 0, 1); hips(a, T, 1); v.x = near + D * 16 * (hit ? q : w);
    if (hit && ev('thousand')) {
      a.count = 1000; hitstop = Math.max(hitstop, 0.14); shake = 34; camPunch = 1; sfx.hit(1); sfx.huge(); spark(50, 1300); impactFrame = 0.1; impactAt = { x: f.x + D * 17 * S, y: chest, ang: 0, all: true, focus: true, invert: true };
      debris(f.x - D * 70, gy - 6, 50, 1100); dust(f.x - D * 50, gy, 40, 3.4);
    }
    const pant = 0.07 * Math.sin(T * 13) * q;
    v.action.qPose = hit ? pose({ lean: lerp(0.5, 0.85, q) + pant, bob: -10 - 6 * q, legA: [0.9 - 0.3 * q, 0.7], legB: [-0.8 + 0.4 * q, 0.3], armA: [lerp(1.8, 0.7, q), -0.3 * q], armB: [lerp(-0.8, 0.5, q), lerp(-1.4, -0.3, q)] })
                         : pose({ lean: -0.25 * w, bob: -12, legA: [0.9, 0.6], legB: [-0.8, 0.5], armA: [lerp(0.5, -1.5, w), -1.3], armB: [1.1, -1.2] });
    if (u > 1.5) { const b = clamp((u - 1.5) / 0.2, 0, 1), m = Math.sin(T * 26) * 5; a.fist = [lerp(-2, 13, b), lerp(-46, -76, b) + m * b]; a.pose = pose({ lean: -0.04, legA: [0.32, 0.06], legB: [-0.3, 0.06], armB: [-0.5, -0.9], grip: a.fist, oneGrip: true }); if (ev('brush')) { dust(f.x + D * 12 * S, gy - 80 * S, 5, 0.8); sfx.step(); } }   // (dusts his chest off)
    camOn((f.x + v.x) / 2, gy - 78, hit ? 1.45 : 1.75, 5); return;
  }
  if (T < C.last) {                                                // ---- his turn. One finger, curled up in front of their face
    const k = smooth((T - C.wind) / 0.4), d = clamp((T - (C.last - 0.06)) / 0.06, 0, 1), reach = (Math.abs(near - f.x) + 10) / S; v.x = near + D * 16;
    v.action.qPose = pose({ lean: lerp(0.85, 0.1, k), bob: -10, legA: [0.55, 0.5], legB: [-0.45, 0.3], armA: [0.5, -0.5 - 0.6 * k], armB: [0.35, -0.5 - 0.7 * k] });
    a.fist = [lerp(-2, reach * 0.6, k) + 5 * d, lerp(-46, -62 * vs / S * 1.05, k)]; a.pose = pose({ lean: 0.08 + 0.12 * k, legA: [0.4, 0.1], legB: [-0.35, 0.08], armB: [-0.5, -0.9], grip: a.fist, oneGrip: true });
    camOn((f.x + v.x) / 2, gy - 75, 1.9, 4); return;
  }
  // ---- FLICK. And they're gone
  stopGrindSong(f); v.action = null; v.drawZ = 0; v.x = near + D * 16; v.y = gy - 4; f.action = null; f.drawZ = 0; delete f.hairGrow; f.hForm = 3; f.x = clamp(f.x, a.l + 40, a.r - 40); f.y = gy;
  knock(v, C.final, D, pw, v.x, v.y - 56 * vs, { fighter: f }); v.lastHitBy = f; v.lastHitAt = time;
  hitstop = Math.max(hitstop, 0.22); shake = 34; camPunch = 1; impactFrame = 0.14; impactAt = { x: v.x, y: gy - 56 * vs, ang: 0, all: true, focus: true, invert: true };
  burst(v.x, gy - 56 * vs, ['#ffffff', HOT], 60, D > 0 ? 0 : Math.PI, 0.6, 1300, { grav: 0 }); dust(v.x, gy, 26, 3); ring(v.x, gy - 50); painTexts.push({ x: v.x, y: gy - 130, t: 0.8, max: 0.8, text: 'FLICK!', big: true });
  sfx.hit(1); sfx.huge(); sfx.launch();
  f.action = { type: 'land', t: 0, dur: 0.35 }; f.invuln = Math.max(f.invuln || 0, 0.5);
}
function punches(ph, T) {                                          // BOTH arms pumping, one going out while the other comes back. (one of them lands on every whole ph)
  const arm = side => {
    const e = 0.5 + 0.5 * Math.cos((ph + side) * Math.PI), n = Math.round((ph + side) / 2), aim = 1.72 + 0.6 * (hash(n * 5.3 + side * 2.1) - 0.5);   // (e: 1 = all the way out. every punch aims somewhere a little different)
    return [lerp(-1.0, aim, e), lerp(-1.95, -0.02, e)];
  };
  return pose({ lean: 0.3 + 0.09 * Math.cos(ph * Math.PI), bob: -9 + 2 * Math.sin(T * 45), legA: [0.85, 0.65], legB: [-0.8, 0.25], armA: arm(0), armB: arm(1) });
}
function hips(a, T, k) {                                           // hands on his hips, breathing. Not bothered
  const b = Math.sin(T * 2.4); a.fist = [lerp(34, -2, k), lerp(-50, -46 + b, k)];
  a.pose = pose({ lean: lerp(0.2, -0.06, k) + 0.012 * b, bob: -2 + b, legA: [0.34, 0.06], legB: [-0.32, 0.06], armB: [-0.5, -0.95], grip: a.fist, oneGrip: true });
}
function yawn(a, T, k) {                                           // (halfway through it all: a big slow yawn, fist up to his mouth, the other arm stretching)
  a.fist = [lerp(-2, 13, k), lerp(-46, -88, k)];
  a.pose = pose({ lean: -0.06 - 0.16 * k, bob: -2 + 3 * k, legA: [0.34, 0.06], legB: [-0.32, 0.06], armB: [lerp(-0.5, -2.7, k), lerp(-0.95, -0.5, k)], grip: a.fist, oneGrip: true });
}
{ const s0 = stepHunterGrindCut; stepHunterGrindCut = function (f, a, dt) { return a.quake ? stepQuake(f, a, dt) : s0(f, a, dt); }; }
{ const b0 = basePose; basePose = function (p) { const q = p.action && p.action.type === 'whipped' && p.action.qPose; return q ? { ...q, spin: p.action.spin || 0, raw: true } : b0(p); }; }

// ---------------- THE LOOK ----------------
{ const g0 = figureOf; figureOf = function (p) { const g = g0(p), a = p.action; if (a && a.type === 'whipped' && a.holder && a.holder.action && a.holder.action.quake && a.holder.action.songT >= FAULT.gut) g.noScythe = true; return g; }; }   // (bare fists)
{ const d0 = drawFighter; drawFighter = function (p, ...r) {
  const q = quakeF(); if (p === q && q.action.hide) return;
  const a = q && q.action, T = a && a.songT;
  if (a && p === a.victim && a.ph !== undefined && T < FAULT.stop && p.action && p.action.qPose) {   // the blur: where both his arms JUST were, fainter and fainter (his real arms, sleeves and all)
    const real = p.action.qPose, fig = figureOf(p), u = (T - FAULT.start) / (FAULT.stop - FAULT.start), n = Math.min(4, Math.floor(1 + u * 7));
    for (let i = n; i > 0; i--) { drawFigure({ ...fig, pose: { ...punches(a.ph - i * 0.45 - (i > 2 ? 2 : 0), T), lean: real.lean, bob: real.bob, spin: 0, raw: true } }, { alpha: 0.8 - 0.12 * i }); }
  }
  return d0(p, ...r);
}; }

{ const h0 = drawHGrindCut; drawHGrindCut = function (f) {
  const a = f.action; if (!a.quake) return h0(f); const T = a.songT, C = FAULT; sctx.save();
  const bar = 54 * clamp(T / 0.4, 0, 1); sctx.fillStyle = '#000'; sctx.fillRect(-OX, -OY, SW, bar + OY); sctx.fillRect(-OX, H - bar, SW, bar + OY);
  if (a.count && T < C.last) { const big = a.count >= 1000, hop = clamp(1 - (T - a.blowT) / 0.08, 0, 1); text(a.count + (a.count === 1 ? ' HIT' : ' HITS'), W / 2, 122, (big ? 58 : 40) + 5 * hop, big ? '#fff1b0' : GOLD, 'center'); text('DAMAGE: 0%', W / 2, 152, 20, '#ffffff', 'center'); }
  sctx.restore();
}; }
}
