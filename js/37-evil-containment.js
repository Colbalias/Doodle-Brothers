// =====================================================================================================================
// THE OLD MAN - DOWN + I (transformed): EVIL CONTAINMENT WAVE
// He crouches and powers up... throws his palms out and a churning GREEN WAVE rolls out along the ground. Whoever it
// catches is spun up in a green whirlwind (he raises his arms over it) - then he swings them down and the whole thing is
// SUCKED INTO A JAR on the floor and the lid slams on. They're STUCK IN THE JAR for 8 seconds: they can only shuffle about
// and hop once, nothing else (no attacks, no shield, no specials). Every hit on the jar does its damage, but its knockback
// (x ECW.jarKb) is STORED - it all stacks up, and when the jar bursts open it's released in one go.
// (startUltimate sends DOWN + I here through C.altUlt; stepUltStart runs ecwStart; updateUlt runs updateEcwUlt.)
// =====================================================================================================================
const ECW = { crouch: 0.36, waveSpeed: 1500, waveLen: 560, waveH: 130, waveTime: 0.45,
              whirl: 1.5, tick: 0.25, tickDmg: 1.4, rise: 150, suck: 0.45, seal: 0.4, sealDmg: 6,
              jarSpeed: 230, jarKb: 1.5, jarTime: 8, jarMax: 3600, bodyR: 80,   // (jarMax: the most knockback the jar can stack up)
              green: ['#3fe07a', '#8cf5b0', '#1fae55', '#d8ffe6'] };
const ECW_POSE = {
  crouch: pose({ lean: 0.35, bob: -30, legA: [1.25, 1.7], legB: [-0.6, 1.3], armA: [0.6, -1.9], armB: [0.3, -1.9] }),        // squatting down into it
  power: pose({ lean: 0.05, bob: -16, legA: [0.95, 0.9], legB: [-0.85, 0.4], armA: [0.5, -1.6], armB: [-0.3, -1.5] }),      // fists balled at his hips, powering up
  push: pose({ lean: 0.3, bob: -16, legA: [1.0, 0.8], legB: [-0.85, 0.3], armA: [1.6, -0.05], armB: [1.45, 0.1] }),         // palms THROWN out
  raise: pose({ lean: -0.2, bob: -12, legA: [0.85, 0.6], legB: [-0.8, 0.3], armA: [2.9, -0.15], armB: [2.75, 0.1] }),       // arms up over the whirlwind
  down: pose({ lean: 0.55, bob: -22, legA: [1.1, 1.3], legB: [-0.6, 0.9], armA: [0.5, -0.1], armB: [0.35, 0.05] }),         // ...and swung DOWN at the jar
};
CHARACTERS.OLDMAN.altUlt = { name: 'EVIL CONTAINMENT WAVE', ecw: true, finalWind: ECW_POSE.crouch, finalStrike: ECW_POSE.push };
// ITS SOUND: a clip of your own, if you drop one in at ECW_CLIP.src - it plays from the moment he crouches (and if it's not
// there, nothing plays: the move's built-in sounds are still there underneath)
const ECW_CLIP = { src: 'sounds/battle/oldman-ecw.mp3', vol: 0.9, from: 0 };
function playEcwClip() {
  if (!soundOn) return;
  let el; try { el = new Audio(ECW_CLIP.src); } catch (e) { return; }
  el.volume = clamp(ECW_CLIP.vol * settings.master * settings.sfx * 1.4, 0, 1);
  const go = () => { try { el.currentTime = ECW_CLIP.from; } catch (e) {} el.play().catch(() => {}); };
  el.addEventListener('error', () => {}, { once: true });
  if (el.readyState >= 1) go(); else { el.addEventListener('loadedmetadata', go, { once: true }); el.load(); }
}
const ecwWaves = [];   // (the green waves out on the floor - drawn till they fade)

// I pressed: the crouch, the power-up... then the wave
function ecwStart(f, a, dt, def) {
  const E = ECW;
  f.vx = approach(f.vx, 0, FRICTION * dt); if (!f.ground) f.vy = Math.min(f.vy, 0);
  if (a.t < E.crouch) {
    a.ecwPose = a.t < E.crouch * 0.45 ? ECW_POSE.crouch : ECW_POSE.power;
    if (!a.cue) { a.cue = true; sfx.parry(); playEcwClip(); }
    if (Math.random() < dt * 60) burst(f.x + (Math.random() - 0.5) * 50, f.y - Math.random() * 80, ['#8fe3ff', '#ffffff'], 1, -Math.PI / 2, 0.5, 220, { grav: -300 });
    for (const t of fighters) {                                   // (the WHOLE startup catches: anyone right on top of him is taken)
      if (t === f || allies(f, t) || t.respawnTimer > 0 || t.halo > 0 || isIntangible(t) || t.dead || t.poofT > 0 || t.jarred) continue;
      if (circleHitsFighter(f.x + f.face * 30, f.y - 50, E.bodyR, t)) { if (!dashUltParried(f, t, t.x, t.y - 50)) startUltSequence(f, t, def); return; }
    }
    return;
  }
  a.ecwPose = ECW_POSE.push;
  if (!a.wave) {
    a.wave = { x: f.x + f.face * 24, y: f.y, dir: f.face, len: 0, born: time, endT: 0 };
    ecwWaves.push(a.wave);
    sfx.beam(0.55); sfx.whoosh(true); shake = Math.max(shake, 8);
  }
  const W = a.wave;
  if (W.endT) return;
  W.len = Math.min(E.waveLen, (a.t - E.crouch) * E.waveSpeed);
  for (const t of fighters) {
    if (t === f || allies(f, t) || t.respawnTimer > 0 || t.halo > 0 || isIntangible(t) || t.dead || t.poofT > 0 || t.jarred) continue;
    const dx = (t.x - W.x) * W.dir;
    if (dx < -60 || dx > W.len + 30 || t.y < W.y - E.waveH - 110 || t.y > W.y + 40) continue;
    W.endT = time;
    if (!dashUltParried(f, t, t.x, t.y - 50)) startUltSequence(f, t, def);   // (a perfect block repels it)
    return;
  }
  if (a.t >= E.crouch + E.waveTime) W.endT = time;                  // (nobody in it: it dies away - the meter's gone)
}

// CAUGHT: the whirlwind, the jar, the lid
function updateEcwUlt(U, dt) {
  const E = ECW, u = U.user, v = U.target, once = k => !U.events.has(k) && U.events.add(k);
  u.vx = u.vy = 0; v.vx = v.vy = 0; u.anim += dt; v.anim += dt;
  v.hitFlash = Math.max(0, v.hitFlash - dt);
  if (once('setup')) {
    U.phase = 'whirl'; U.t = 0; U.next = 0.15; U.cx = v.x; U.whoosh = 0;
    U.jarX = u.x + U.dir * Math.min(110, Math.max(60, Math.abs(v.x - u.x) * 0.5));
    U.jarY = u.ground ? u.y : U.baseY;
    U.userPose = ECW_POSE.push;
  }
  const hurt = (d, big) => {
    v.damage += d * U.power; if (!v.transformed) v.ult = Math.min(ULT_MAX, (v.ult || 0) + d * 0.5);
    v.hitFlash = 0.06; burst(v.x, v.y - 50, E.green, big ? 30 : 8, 0, Math.PI, big ? 600 : 320, { grav: 0 });
  };
  if (U.phase === 'whirl') {                                      // spun up in the green whirlwind
    const k = U.t / E.whirl;
    v.x = U.cx + Math.sin(U.t * 9) * 18; v.y = U.baseY - E.rise * Math.min(1, k * 2.2);
    U.victimPose = { ...LV.hurtB, spin: U.t * 16 };
    U.userPose = k < 0.4 ? ECW_POSE.push : ECW_POSE.raise;
    U.next -= dt; if (U.next <= 0) { U.next = E.tick; hurt(E.tickDmg); sfx.hit(0.35); }
    U.whoosh -= dt; if (U.whoosh <= 0) { U.whoosh = 0.3; sfx.whoosh(); }
    shake = Math.max(shake, 3);
    if (U.t >= E.whirl) { U.phase = 'suck'; U.t = 0; U.fromX = v.x; U.fromY = v.y; sfx.whoosh(true); sfx.beam(0.4); }
    return;
  }
  if (U.phase === 'suck') {                                       // he swings it down - and it all pours into the jar
    const k = Math.min(1, U.t / E.suck), e = k * k;
    U.userPose = ECW_POSE.down;
    v.x = lerp(U.fromX, U.jarX, e); v.y = lerp(U.fromY, U.jarY - 20, e) - Math.sin(k * Math.PI) * 40;
    U.victimPose = { ...LV.hurtA, spin: U.t * 30 };
    if (U.t >= E.suck) {
      U.phase = 'seal'; U.t = 0;
      v.jarred = true; v.jarT = 0; v.x = U.jarX; v.y = U.jarY;
      hurt(E.sealDmg, true); ring(U.jarX, U.jarY - 24);
      sfx.slam(); sfx.hit(0.9); shake = Math.max(shake, 16); hitstop = Math.max(hitstop, 0.1);
      impactFrame = Math.max(impactFrame, 0.1); impactAt = { x: U.jarX, y: U.jarY - 24, ang: 0, all: true, focus: true };
    }
    return;
  }
  if (U.phase === 'seal') {                                       // the lid's on: a beat to take it in
    v.x = U.jarX; v.y = U.jarY;
    if (U.t >= E.seal) {
      ult = null;
      v.action = null; v.vx = v.vy = 0; v.ground = false; v.y = U.jarY - 1;
      v.airJumps = 0; v.shielding = false;
      u.action = { type: 'land', t: 0, dur: 0.3 };
    }
  }
}

// IN THE JAR: just a shuffle and one hop - no attacks, specials, shield, grabs, dodges, ultimates or taunts
function jarInput(f, inp) {
  return { ...inp, atkTap: false, atkHeld: false, spcTap: false, spcHeld: false, blockTap: false, blockHeld: false,
           grabTap: false, ultTap: false, ultHeld: false, flyTap: 0, taunt: 0, dirTap: false };
}
function jarStep(f, dt) {                                        // (before the fighter moves)
  if (f.respawnTimer > 0 || f.dead || f.out) { f.jarred = false; f.jarKx = f.jarKy = 0; return; }
  f.jarT = (f.jarT || 0) + dt;
  if (f.jarT >= ECW.jarTime) { releaseJar(f); return; }
  f.airJumps = 0;                                                 // (ONE jump: the one off the floor)
  f.shielding = false;
}
function jarAfter(f) {                                           // (after: it can only shuffle)
  if (!f.jarred || (f.action && f.action.type === 'hitstun')) return;
  f.vx = clamp(f.vx, -ECW.jarSpeed, ECW.jarSpeed);
}
// A hit on the jar (knock() calls this): the damage counts, the knockback is STORED (x ECW.jarKb) - piling up till it bursts
function jarHit(t, kx, ky, hx, hy, dmg) {
  t.jarKx = (t.jarKx || 0) + kx * ECW.jarKb; t.jarKy = (t.jarKy || 0) + ky * ECW.jarKb;
  const s = Math.hypot(t.jarKx, t.jarKy);
  if (s > ECW.jarMax) { t.jarKx *= ECW.jarMax / s; t.jarKy *= ECW.jarMax / s; }
  t.hitFlash = 0.1; t.jarShake = 0.2;
  hitstop = Math.max(hitstop, 0.05); shake = Math.max(shake, 5);
  burst(hx, hy, ['#a8865f', '#d8c2a0', '#ffffff'], 8, 0, Math.PI, 360);
  burst(t.x, t.y - 30, ECW.green, 5, -Math.PI / 2, 0.8, 260, { grav: 0 });
  sfx.hit(0.5); sfx.block();
}
// 8 seconds up: the jar BURSTS and everything it stored goes off at once
function releaseJar(t) {
  const kx = t.jarKx || 0, ky = t.jarKy || 0, speed = Math.hypot(kx, ky);
  t.jarKx = t.jarKy = 0;
  breakJar(t);
  if (speed < 40) return;                                         // (nobody touched it: they just climb out)
  t.vx = kx; t.vy = ky; if (t.ground && t.vy > 0) t.vy = -t.vy * 0.5;
  if (t.vy < 0) { t.ground = false; t.y -= 2; }
  if (Math.abs(t.vx) > 1) t.face = -Math.sign(t.vx);
  Object.assign(t, { squat: 0, flip: 0, airDodges: AIR_DODGES, airJumps: AIR_JUMPS, upSpecialUsed: false, halo: 0, slide: 0, comboTimer: 0, flyUsed: false });
  t.action = { type: 'hitstun', t: 0, dur: HITSTUN_BASE + speed * HITSTUN_PER_SPEED };
  hitstop = Math.max(hitstop, 0.2); shake = Math.max(shake, Math.min(30, 6 + speed * 0.008));
  impactFrame = Math.max(impactFrame, 0.1); impactAt = { x: t.x, y: t.y - 30, ang: Math.atan2(ky, kx), all: true, focus: true };
  sfx.launch(clamp(speed / 2400, 0.55, 1)); if (speed > 1600) sfx.huge();
}
function breakJar(t) {
  t.jarred = false;
  burst(t.x, t.y - 22, ['#a8865f', '#7c5f40', '#d8c2a0', '#f3ede0'], 26, -Math.PI / 2, 1.4, 560);
  burst(t.x, t.y - 22, ECW.green, 14, 0, Math.PI, 420, { grav: 0 });
  sfx.block(); sfx.slam(); shake = Math.max(shake, 10);
}

// ---------------- drawing ----------------
function drawEcwJar(x, y, f, wob) {                              // a plain clay jar, a lid and a paper seal tied round it
  ctx.save(); ctx.translate(x, y); ctx.rotate(wob || 0);
  const ink = sketch ? '#333333' : '#3b2a1c';
  ctx.lineWidth = 2.5; ctx.strokeStyle = ink;
  ctx.fillStyle = sketch ? '#ffffff' : '#b08d64';
  ctx.beginPath();                                                // the belly and neck
  ctx.moveTo(-12, 0); ctx.bezierCurveTo(-30, -4, -30, -38, -14, -46); ctx.lineTo(-11, -52); ctx.lineTo(11, -52); ctx.lineTo(14, -46);
  ctx.bezierCurveTo(30, -38, 30, -4, 12, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  if (!sketch) { ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.ellipse(-12, -28, 4, 11, 0.2, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = sketch ? '#ffffff' : '#6b4f33';                  // the lid
  ctx.beginPath(); ctx.ellipse(0, -53, 14, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -58, 3.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = sketch ? '#ffffff' : '#f3ede0';                  // the paper seal over the lid and down the front
  ctx.fillRect(-4, -58, 8, 34); ctx.strokeRect(-4, -58, 8, 34);
  if (!sketch) { ctx.fillStyle = '#c4271f'; ctx.beginPath(); ctx.arc(0, -36, 2.6, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
  if (f) {                                                        // (whose it is: their colour, a little glow round the base)
    ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = f.color || '#ffffff';
    ctx.beginPath(); ctx.ellipse(x, y + 1, 22, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
}
function drawEcw() {
  const E = ECW;
  for (let i = ecwWaves.length - 1; i >= 0; i--) {                // the wave rolling out along the floor
    const W = ecwWaves[i], fade = W.endT ? 1 - (time - W.endT) / 0.35 : 1;
    if (fade <= 0) { ecwWaves.splice(i, 1); continue; }
    ctx.save(); ctx.globalAlpha = 0.75 * fade;
    for (let k = 0; k < 9; k++) {
      const u = k / 9, x0 = W.x, x1 = W.x + W.dir * W.len, h = E.waveH * (0.45 + 0.55 * Math.abs(Math.sin(time * 7 + k)));
      ctx.strokeStyle = E.green[k % 4]; ctx.lineWidth = 3 + (k % 3) * 2; ctx.lineCap = 'round';
      ctx.beginPath();
      for (let s = 0; s <= 16; s++) {
        const q = s / 16, x = lerp(x0, x1, q), y = W.y - 6 - u * h - Math.sin(q * 14 + time * 18 + k * 1.3) * 10;
        s ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }
  const U = ult;
  if (U && U.def && U.def.ecw && U.phase) {
    const v = U.target, cx = U.phase === 'whirl' ? U.cx : v.x, cy = v.y - 50;
    const k = U.phase === 'suck' ? 1 - Math.min(1, U.t / E.suck) : 1;
    ctx.save(); ctx.globalAlpha = 0.8; ctx.lineCap = 'round';
    if (U.phase !== 'seal') for (let r = 0; r < 14; r++) {          // the whirlwind round them
      const rad = (40 + r * 9) * k, a0 = time * (10 + r) + r;
      ctx.strokeStyle = E.green[r % 4]; ctx.lineWidth = 2 + (r % 3);
      ctx.beginPath(); ctx.ellipse(cx, cy + (r - 7) * 6 * k, rad, rad * 0.45, 0, a0, a0 + 2.2); ctx.stroke();
    }
    if (U.phase === 'suck') {                                      // ...pouring down into the jar
      for (let r = 0; r < 6; r++) {
        ctx.strokeStyle = E.green[r % 4]; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(cx + Math.sin(time * 20 + r) * 30, cy); ctx.quadraticCurveTo(cx, U.jarY - 80, U.jarX, U.jarY - 54); ctx.stroke();
      }
    }
    ctx.restore();
    if (U.phase === 'suck' || U.phase === 'seal') drawEcwJar(U.jarX, U.jarY, null, U.phase === 'seal' ? Math.sin(U.t * 50) * 0.12 * (1 - U.t / E.seal) : 0);
  }
  for (const f of fighters) if (f.jarred) {                       // whoever's stuck in a jar
    f.jarShake = Math.max(0, (f.jarShake || 0) - 1 / 60);
    const wob = clamp((f.vx || 0) / ECW.jarSpeed, -1, 1) * 0.12 + Math.sin(f.jarT * 30) * (Math.abs(f.vx) > 20 || !f.ground ? 0.07 : 0.015) + Math.sin(time * 90) * f.jarShake;
    const stack = clamp(Math.hypot(f.jarKx || 0, f.jarKy || 0) / ECW.jarMax, 0, 1);
    if (stack > 0 && !sketch) {                                    // (the more it's stored, the hotter it glows)
      ctx.save(); ctx.globalAlpha = 0.25 + 0.45 * stack; ctx.fillStyle = stack > 0.66 ? '#ff5a3c' : stack > 0.33 ? '#ffb43c' : '#8cf5b0';
      ctx.beginPath(); ctx.ellipse(f.x, f.y - 28, 32 + 10 * stack, 38 + 10 * stack, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    drawEcwJar(f.x, f.y, f, wob);
    const left = clamp(1 - (f.jarT || 0) / ECW.jarTime, 0, 1);    // (how long they've got left in there)
    ctx.save(); ctx.lineWidth = 3; ctx.strokeStyle = sketch ? '#333333' : '#d8ffe6'; ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.arc(f.x, f.y - 78, 8, -Math.PI / 2, -Math.PI / 2 + left * Math.PI * 2); ctx.stroke(); ctx.restore();
  }
}

// =====================================================================================================================
// THE OLD MAN - AIR J
// =====================================================================================================================
// AIR J: CARTWHEEL - arms and legs flung out wide and he wheels over twice, fast: four quick hits all round him, the last
// one knocks them away
const OM_WHEEL = pose({ lean: 0, bob: -6, legA: [0.75, 0.05], legB: [-0.75, 0.05], armA: [2.35, 0.05], armB: [-2.35, 0.05] });   // a big X
OLDMAN_MOVES.nair = { name: 'Cartwheel', startup: 0.06, active: 0.34, endlag: 0.15, landLag: 0.1,
  hitboxes: [0, 1, 2, 3].map(g => ({ x: 0, y: -50, r: 50, dmg: g < 3 ? 2 : 3.5, base: g < 3 ? 45 : 380, growth: g < 3 ? 0 : 4.2,
                                    angle: g < 3 ? 85 : 50, from: g * 0.085, to: g * 0.085 + 0.07, group: g })),
  wind: OM_WHEEL, strike: OM_WHEEL,
  fire(f) { sfx.whoosh(); f.vy = Math.min(f.vy, 0); },
  floatWhile(f, a) { if (a.phase === 'active') f.vy = Math.min(f.vy, 90); return false; },   // (he slows his fall while it wheels: the hits stay together)
  step(f, a) {
    if (a.phase === 'active') {
      a.poseOverride = { ...OM_WHEEL, spin: f.face * (a.t / this.active) * Math.PI * 4, raw: true };   // (two full turns)
      if (Math.floor(a.t / 0.17) !== a.wh) { a.wh = Math.floor(a.t / 0.17); sfx.whoosh(); }
    } else a.poseOverride = null;
    return false;
  } };
// AIR SIDE J: GIANT KNEE - he drives a huge flying knee the way he's facing
OLDMAN_MOVES.fair = { name: 'Giant Knee', startup: 0.1, active: 0.12, endlag: 0.22, landLag: 0.14,
  hitboxes: [{ x: 40, y: -52, r: 44, dmg: 12, base: 420, growth: 6, angle: 40 }],
  wind: pose({ lean: -0.25, bob: -8, legA: [0.2, 0.4], legB: [-0.6, 1.2], armA: [-0.9, -0.6], armB: [-0.6, -1.0] }),     // drawn back...
  strike: pose({ lean: 0.4, bob: -10, legA: [1.95, 2.5], legB: [-0.5, 0.3], armA: [-1.2, -0.3], armB: [-0.9, -0.5] }),  // ...and the KNEE driven out
  fire(f) {
    f.vx = f.face * 520; f.vy = Math.min(f.vy, -80); sfx.whoosh(true);
    burst(f.x + f.face * 40, f.y - 52, ['#ffffff', '#8fe3ff'], 10, f.face > 0 ? 0 : Math.PI, 0.6, 420, { grav: 0 });
  },
  onHit(f, t) { hitstop = Math.max(hitstop, 0.09); shake = Math.max(shake, 10); ring(t.x, t.y - 52); } };
// AIR UP J: FLIP-KICK SPIKE - he TELEPORTS to whoever's above him (once a jump) and comes out of it in a front flip,
// the heel crashing straight down on them: a SPIKE. Nobody above him: just the flip kick, right where he is.
const OM_FLIP = { rangeX: 320, rangeY: 520 };
OLDMAN_MOVES.uair = { name: 'Flip-Kick Spike', startup: 0.1, active: 0.2, endlag: 0.2, landLag: 0.16, spike: true,
  hitboxes: [{ x: 20, y: -4, r: 42, dmg: 10, base: 400, growth: 5, angle: -80, from: 0.06, to: 0.2, group: 0 },
             { x: 8, y: 28, r: 36, dmg: 10, base: 400, growth: 5, angle: -84, from: 0.06, to: 0.2, group: 0 }],
  wind: pose({ lean: -0.1, bob: -10, legA: [0.9, 1.6], legB: [0.5, 1.3], armA: [0.6, -1.6], armB: [-0.4, -1.5] }),
  strike: pose({ lean: 0.3, bob: -4, legA: [2.8, 0.05], legB: [0.4, 1.2], armA: [-0.6, -0.5], armB: [-1.0, -0.4] }),   // the heel up over his head
  floatWhile(f, a) { return a.phase === 'active'; },                // (he hangs over them while the kick comes down)
  fire(f, mult, c, a) {
    let best = null, bd = 1e9;
    if (!f.omFlipTp) for (const o of fighters) {
      if (o === f || o.dead || o.respawnTimer > 0 || allies(f, o) || isIntangible(o)) continue;
      const dx = o.x - f.x, up = f.y - o.y;
      if (up < 20 || up > OM_FLIP.rangeY || Math.abs(dx) > OM_FLIP.rangeX) continue;
      const d = Math.hypot(dx, up); if (d < bd) { bd = d; best = o; }
    }
    if (best) {                                                     // GONE... and right over them
      f.omFlipTp = true;
      ghosts.push({ fig: figureOf(f), life: 0.3, max: 0.3, color: '#8fe3ff' });
      burst(f.x, f.y - 45, ['#8fe3ff', '#ffffff'], 12, 0, Math.PI, 380, { grav: 0 });
      f.face = Math.sign(best.x - f.x) || f.face;
      f.x = best.x - f.face * 16; f.y = best.y - 118; f.ground = false; f.onPlatform = null;
      burst(f.x, f.y - 45, ['#8fe3ff', '#ffffff'], 12, 0, Math.PI, 380, { grav: 0 });
      sfx.vanish(0.8);
    }
    f.vx = 0; f.vy = 0; sfx.whoosh(true);
  },
  step(f, a) {
    if (f.ground) f.omFlipTp = false;
    if (a.phase === 'active') {
      const k = Math.min(1, a.t / this.active);                    // the FRONT FLIP, heel coming over the top
      a.poseOverride = { ...lerpPose(this.strike, pose({ lean: 0.5, bob: -4, legA: [0.3, 0.05], legB: [0.6, 1.3], armA: [-0.8, -0.4], armB: [-1.2, -0.3] }), k), spin: f.face * k * Math.PI * 2, raw: true };
    } else a.poseOverride = null;
    return false;
  },
  onHit(f, t) { hitstop = Math.max(hitstop, 0.08); shake = Math.max(shake, 10); } };

// =====================================================================================================================
// THE OLD MAN - Z VANISH SMOKE DOUBLE (purely cosmetic): when he Z vanishes (in the air, or rolls), a grey SMOKE copy of
// him is left hanging where he was - it holds for a moment, then drifts up and comes apart in wisps. Anything that hits
// it (a melee hitbox, a shot) just bursts it into a puff of smoke. It has no effect on the fight at all: nothing hits
// it, it blocks nothing, it can't be grabbed - it's only there to look at.
// =====================================================================================================================
const OM_DECOY = { life: 1.0, hold: 0.45, rise: 26, alpha: 0.6, tint: '#d4d4dc' };
const omDecoys = [];
function omDecoy(f) {
  if (!f || f.char !== 'OLDMAN' || f.minion) return;
  const sc = (f.look && f.look.scale) || 1;
  omDecoys.push({ fig: figureOf(f), x: f.x, y: f.y, h: 80 * sc * (f.sizeMul || 1), t: 0, sway: realRandom() * 6, wispT: 0 });
  omSmoke(f.x, f.y - 40 * sc, 5, 18, 10);                         // (the little puff he vanishes in)
}
// THE OLD MAN'S GROUND Z VANISH: instead of rolling, he's just GONE - and back a roll's distance away, the way he was going,
// in a puff of smoke (his smoke double is left standing where he was - see omDecoy). Same invincibility + recovery as a
// roll; he never blinks off the edge of whatever he's standing on.
const OM_BLINK = { dist: 210 };
function omBlink(f, dir) {
  const a = f.action; a.blink = true; a.speed = 0;
  const hw = f.w / 2, P = f.onPlatform;
  let lo = -Infinity, hi = Infinity;
  if (P && !P.ramp) { lo = P.x + hw; hi = P.x + P.w - hw; }
  else if (!wideFloor()) { lo = STAGE.x + hw; hi = STAGE.x + STAGE.w - hw; }
  const x0 = f.x;
  f.x = clamp(f.x + dir * OM_BLINK.dist, Math.min(lo, x0), Math.max(hi, x0));
  f.vx = 0;
  const sc = (f.look && f.look.scale) || 1;
  omSmoke(f.x, f.y - 40 * sc, 6, 22, 10);                        // (the puff he comes back in)
  sfx.vanish(0.7);
}
function omDecoyPop(d, big) {
  omSmoke(d.fig.x, d.fig.y - d.h * 0.55, big ? 14 : 8, big ? 40 : 28, big ? 15 : 11);
}
function updateOmDecoys(dt) {
  for (let i = omDecoys.length - 1; i >= 0; i--) {
    const d = omDecoys[i], O = OM_DECOY;
    d.t += dt;
    if (d.t > O.hold) {                                            // ...then it drifts away like smoke
      const k = d.t - O.hold;
      d.fig.y -= O.rise * (1 + k * 2) * dt;
      d.fig.x += Math.sin(d.sway + d.t * 5) * 14 * dt;
    }
    d.wispT -= dt;                                                 // wisps curling off it - more and more as it comes apart
    if (d.wispT <= 0) {
      d.wispT = d.t > O.hold ? 0.03 : 0.09;
      const life = 0.4 + realRandom() * 0.3;
      particles.push({ type: 'smoke', x: d.fig.x + (realRandom() - 0.5) * 30, y: d.fig.y - realRandom() * d.h, vx: (realRandom() - 0.5) * 40,
                       vy: -20 - realRandom() * 40, r: 4 + realRandom() * 5, life, max: life });
    }
    // HIT: any live melee hitbox or shot that touches it bursts it
    let hit = false;
    const body = { x: d.fig.x, y: d.fig.y, w: 26, h: d.h, crouching: false };
    for (const f of fighters) {
      const a = f.action;
      if (hit || !a || a.type !== 'attack' || a.phase !== 'active' || !a.move || !a.move.hitboxes || f.respawnTimer > 0) continue;
      const SM = f.sizeMul || 1;
      for (const h of (a.hb || a.move.hitboxes)) {
        if (h.from !== undefined && (a.t < h.from || a.t > h.to)) continue;
        if (circleHitsFighter(f.x + h.x * f.face * SM, f.y + h.y * SM, h.r * SM, body)) { hit = true; break; }
      }
    }
    if (!hit) for (const s of projectiles) if (s && Number.isFinite(s.x) && circleHitsFighter(s.x, s.y, s.r || 12, body)) { hit = true; break; }
    if (hit) { omDecoyPop(d, true); omDecoys.splice(i, 1); continue; }
    if (d.t >= O.life) { omDecoyPop(d, false); omDecoys.splice(i, 1); }
  }
}
function drawOmDecoys() {
  for (const d of omDecoys) {
    const O = OM_DECOY, fade = d.t < O.hold ? 1 : clamp(1 - (d.t - O.hold) / (O.life - O.hold), 0, 1);
    drawFigure(d.fig, { alpha: O.alpha * fade * (sketch ? 0.6 : 1), tint: sketch ? '#9a9a9a' : O.tint });
  }
}
