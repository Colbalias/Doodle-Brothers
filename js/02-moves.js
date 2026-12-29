// ---------------- KI CHARGE (Lance: HOLD down K on the ground) ----------------
// The DBZ power-up: he plants his feet and SCREAMS, his aura swelling out round him bit by bit, and it slowly fills his
// ultimate meter (a decent rate, not a fast one) so he can transform. Only while his meter isn't in use (not transformed).
// He's WIDE OPEN while he does it: any hit knocks him out of it. The only ways out are letting go, or BLOCK / Z VANISH.
const KI_CHARGE = { rate: 14, holdFor: 0.22, loopFrom: 2.0, vol: 0.8, airFall: 90 };   // airFall: how fast he sinks charging in the air  // rate = meter per second (full in ~7s; 8.3 -> 14)
const lanceKin = f => !!f && (f.char === 'LANCE' || f.char === 'LANCEJR');   // (Lance, or LANCE JR: his son has his kit)
let kiChargeBuf = null;
function startKiCharge(f) {
  f.action = { type: 'kiCharge', t: 0 };
  f.vx = 0;
  ring(f.x, f.y - 45); burst(f.x, f.y - 45, [kiColorNow(f), '#ffffff'], 18, 0, Math.PI, 500, { grav: 0 });
  shake = Math.max(shake, 4);
  stopKiChargeSound(f);
  startKiChargeSound(f);
}
function startKiChargeSound(f) {
  if (f.kiSnd || !(soundOn && actx && kiChargeBuf)) return;    // the power-up: plays through, then loops its back half
  const t = actx.currentTime, src = actx.createBufferSource(), g = actx.createGain();
  src.buffer = kiChargeBuf; src.loop = true; src.loopStart = KI_CHARGE.loopFrom; src.loopEnd = kiChargeBuf.duration;
  g.gain.value = KI_CHARGE.vol; src.connect(g).connect(audioOut()); src.start(t);
  f.kiSnd = { s: src, g }; regHeld(f.kiSnd, 'kiSnd');
}
function stopKiChargeSound(f) { if (f.kiSnd) { stopBuffer(f.kiSnd, 0.25); f.kiSnd = null; } }
const kiColorNow = f => f.ssg ? '#ff7a6a' : f.lanceForm ? '#ffe066' : kiColor(f);     // (gold once he's Super Saiyan)
function stepKiCharge(f, a, inp, dt) {
  f.vx = approach(f.vx, 0, FRICTION * dt);
  f.atkBuf = f.spcBuf = f.jumpBuf = f.grabBuf = f.ultBuf = 0;   // (nothing else gets him out - no attacks / jumps saved up for after)
  // BLOCK or Z VANISH: out of it straight into the shield / dodge (the only ways out, other than letting go)
  if (inp.blockTap || inp.blockHeld || f.dodgeBuf > 0) { f.action = null; freeControl(f, inp, dt); return; }
  if (!inp.spcHeld || f.transformed) { f.action = null; return; }
  if (!f.ground) { f.vx *= Math.exp(-dt * 4); f.vy = Math.min(f.vy, KI_CHARGE.airFall); }   // IN THE AIR: he hangs there, sinking slowly
  if (!f.transformed) f.ult = Math.min(ULT_MAX, (f.ult || 0) + KI_CHARGE.rate * dt);
  const k = Math.min(1, a.t / 2.5);
  shake = Math.max(shake, 1 + 2 * k);
  if (f.ground && Math.random() < dt * (10 + 20 * k)) dust(f.x + (Math.random() - 0.5) * 70, f.y, 1, 1.2);
  a.waveT = (a.waveT || 0) - dt;
  if (a.waveT <= 0) { a.waveT = 0.7 - 0.35 * k; auraWaves.push({ x: f.x, y: f.y - 50, t: 0, dur: 0.6, max: 110 + 70 * k, color: kiColorNow(f) }); }
}
// (drawing) the aura swelling out round him + ki rising off him
function drawKiCharge(p) {
  const a = p.action, k = Math.min(1, a.t / 2.5), col = kiColorNow(p);
  drawAura(p, col, true, 1.2 + 0.7 * k + Math.sin(performance.now() / 60) * 0.04, 0.75 + 0.25 * k);
  if (realRandom() < 0.7) particles.push({ x: p.x + (realRandom() - 0.5) * (60 + 60 * k), y: p.y - realRandom() * 30, vx: 0, vy: -300 - 300 * k,
                                            life: 0.35, max: 0.35, size: 2, color: realRandom() < 0.4 ? '#ffffff' : col, type: 'bit', grav: 0 });
  if (realRandom() < 0.1 + 0.2 * k) bolt(p.x + (realRandom() - 0.5) * 50, p.y - 20 - realRandom() * 80, realRandom() * Math.PI * 2, 20 + realRandom() * 30, 0.05, '#ffffff');
}

// ---------------- KAIOKEN (Lance, down-K on the ground) ----------------
// A power-up he switches on and off. Stacks with his Super Saiyan transformation.
// While it's on: his hits do 15% more damage and he moves 2% faster, but it strains his body: he takes 1% damage every second.
// Switching it on/off is instant, on the ground or in the air. Red aura. Ends if he's KO'd.
// KAIOKEN x3 / x10: down K again while it's on = the next level up (x10 -> off). Each level hits
// harder, but the strain on his body gets MUCH worse (damage he takes every second). (f.kaioken = 1 / 2 / 3, the LEVEL;
// the name is what it's called. They used to be x1 / x2 / x3 - renamed to match the voice lines, the numbers are the same.)
const KAIOKEN = { taken: 1, color: '#ff2a1f',
                  levels: [{ name: 'KAIOKEN',     dealt: 1.15, speed: 1.02, drain: 1.0 },    // +15% damage, +2% speed, 1% a second
                           { name: 'KAIOKEN x3',  dealt: 1.25, speed: 1.04, drain: 1.6 },    // +25%, +4%, 1.6% a second
                           { name: 'KAIOKEN x10', dealt: 1.4,  speed: 1.06, drain: 2.7 }] }; // +40%, +6%, 2.7% a second
// Lance's Ki Scatter (up J): the arc of small ki blasts
const LANCE_SCATTER = { sweep: 0.32, every: 0.1, from: 0.12, speed: 950, life: 0.5, r: 11, dmg: 3.3, base: 110, angle: 75 };   // (4 separate blasts, well spaced - not a solid stream)
const LANCE_HEADSPIN_DRIFT = 130;   // (the old Headspin's sideways creep - unused now)
// SOLAR FLARE: the flash itself - a small white sphere of light, the screen washing out white for an instant
function solarFlare(f) {
  const cx = f.x, cy = f.y - 52;
  auraWaves.push({ x: cx, y: cy, t: 0, dur: 0.22, max: 82, color: '#ffffff' });
  auraWaves.push({ x: cx, y: cy, t: -0.04, dur: 0.3, max: 60, color: '#fffbe0' });
  burst(cx, cy, ['#ffffff', '#fffbe0', '#ffe066'], 26, 0, Math.PI, 520, { grav: 0 });
  impactFrame = Math.max(impactFrame, 0.09); impactAt = { x: cx, y: cy, ang: 0, all: true, focus: true, invert: true };
  shake = Math.max(shake, 6); sfx.parry(); sfx.beam(0.5);
  painTexts.push({ x: cx, y: f.y - 140, t: 0.6, max: 0.6, text: 'SOLAR FLARE!', big: false });
}
const kaiokenLv = f => KAIOKEN.levels[Math.min(3, f.kaioken | 0) - 1] || null;
function toggleKaioken(f) {
  f.kaioken = (f.kaioken | 0) >= 3 ? 0 : (f.kaioken | 0) + 1;
  if (f.kaioken) kaiokenSfx(f.kaioken);                            // (each level has its own shout)
  if (f.kaioken) {
    if (SHOW_FIGHT_TEXT) ultBanner = { t: 0.9, title: 'POWER UP', name: kaiokenLv(f).name + '!', color: KAIOKEN.color, who: f };
    ring(f.x, f.y - 45); ring(f.x, f.y - 20);
    burst(f.x, f.y - 45, [KAIOKEN.color, '#ff8a3c', '#ffffff'], 46, 0, Math.PI, 760, { grav: 0 });
    for (let k = 0; k < 5; k++) bolt(f.x, f.y - 50, Math.random() * Math.PI * 2, 80, 0.12, KAIOKEN.color);
    shake = Math.max(shake, 14); hitstop = Math.max(hitstop, 0.04);
    impactFrame = 0.06; impactAt = { x: f.x, y: f.y - 50, ang: 0, all: false, focus: true };
    sfx.parry(); sfx.beam(0.5);
  } else {
    burst(f.x, f.y - 45, ['#8f8f98', '#ffffff'], 14, 0, Math.PI, 300, { grav: 0 });
    sfx.block();
  }
}

// ---------------- DESTRUCTO DISC (Lance, side K) ----------------
// hold: forms above his raised hand (lost if he's hit first) -> out: flies straight, then slows ->
// back: turns round and speeds back toward him (cutting everyone again on the return) -> past him: flies off.
const DISC = {
  hold: 0.24, speed: 1150, straight: 0.28, decel: 2900, maxSpeed: 1300, life: 2.6, r: 22,
  color: '#b04dff', glow: '#e2b8ff',                                  // PURPLE
  hit:  { dmg: 8, base: 300, growth: 4.5, angle: 38 },               // each pass (out and back)
  self: { dmg: 3, base: 170, growth: 1.0, angle: 70 },               // caught by his own disc coming back
};
function spawnDisc(f, mult) {
  if (projectiles.some(s => s.kind === 'disc' && s.owner === f)) {   // one at a time: a little fizzle
    burst(f.x + f.face * 6, f.y - 120, [DISC.color, '#ffffff'], 6, 0, Math.PI, 150, { grav: 0 });
    return;
  }
  projectiles.push({ owner: f, kind: 'disc', phase: 'hold', t: 0, x: f.x + f.face * 6, y: f.y - 122, vx: 0, vy: 0,
                     dir: f.face, r: DISC.r, size: 0.25, spin: 0, mult: mult * powerOf(f), color: DISC.color,
                     hit: new Set(), trail: [], life: DISC.life });
  sfx.beam(0.25);
}
function updateDisc(s, dt) {
  const o = s.owner;
  s.t += dt; s.spin += dt * 38;
  if (s.phase === 'hold') {
    const a = o && o.action;
    if (!o || o.respawnTimer > 0 || !a || a.type !== 'attack' || a.move !== o.moveset.sideRanged) {   // hit before he threw it
      burst(s.x, s.y, [DISC.color, '#ffffff'], 10, 0, Math.PI, 260, { grav: 0 });
      return true;
    }
    s.dir = o.face; s.x = o.x + o.face * 6; s.y = o.y - 122;
    s.size = Math.min(1, 0.25 + 0.75 * s.t / DISC.hold);
    if (Math.random() < dt * 40) {                                    // ki spiralling into it
      const ang = Math.random() * Math.PI * 2;
      particles.push({ x: s.x + Math.cos(ang) * 40, y: s.y + Math.sin(ang) * 16, vx: -Math.cos(ang) * 220, vy: -Math.sin(ang) * 90,
                       life: 0.16, max: 0.16, size: 1, color: Math.random() < 0.4 ? '#ffffff' : DISC.color, type: 'bit', grav: 0 });
    }
    if (s.t >= DISC.hold) {                                           // THROW
      s.phase = 'out'; s.t = 0; s.size = 1;
      s.x = o.x + s.dir * 34; s.y = o.y - 82; s.vx = s.dir * DISC.speed; s.vy = 0;
      s.ox = s.x; s.oy = s.y;                                         // where it was thrown from: it comes back HERE
      sfx.whoosh(true);
    }
    return false;
  }
  s.life -= dt;
  if (s.phase === 'out') {
    if (s.t > DISC.straight) s.vx -= s.dir * DISC.decel * dt;         // slows down...
    if (Math.sign(s.vx) === -s.dir) { s.phase = 'back'; s.hit = new Set(); }   // ...and turns round: can cut them again
  } else {
    s.vx = clamp(s.vx - s.dir * DISC.decel * dt, -DISC.maxSpeed, DISC.maxSpeed);   // speeds back the way it came
    if (!s.passed) {
      s.vy = clamp((s.oy - s.y) * 3.2, -650, 650);                    // back along its path, to the spot it was thrown from
      if (Math.sign(s.ox - s.x) === s.dir) s.passed = true;           // gone past that spot: flies on straight
    } else s.vy *= 0.95;
  }
  s.x += s.vx * dt; s.y += s.vy * dt;
  s.trail.push({ x: s.x, y: s.y }); if (s.trail.length > 8) s.trail.shift();
  const dirSign = Math.sign(s.vx) || s.dir;
  ubSweep(o, s.x, s.y, s.r * 0.9, DISC.hit.dmg * s.mult, dirSign, s, 'disc');
  for (const t of fighters) {                                         // cuts straight through people
    if (t === o || (o && allies(o, t)) || s.hit.has(t) || t.respawnTimer > 0 || projPhase(t)) continue;
    if (!circleHitsFighter(s.x, s.y, s.r * 0.9, t)) continue;
    if (applyHit(t, DISC.hit, dirSign, s.mult, s.x, s.y, { by: o })) {
      s.hit.add(t);
      markKi(o, t, s);
      slashLine(s.x, s.y, s.vy * 0.001 + (dirSign > 0 ? 0 : Math.PI), 120, 0.14);
      burst(s.x, s.y, [DISC.color, DISC.glow, '#ffffff'], 12, dirSign > 0 ? 0 : Math.PI, 0.6, 420, { grav: 0 });
    }
  }
  // coming back into Lance himself (if he's still in its way): it nicks him (dodge it, jump it or shield it)
  if (s.phase === 'back' && o && o.respawnTimer <= 0 && circleHitsFighter(s.x, s.y, s.r * 0.8, o)) {
    if (applyHit(o, DISC.self, dirSign, 1, s.x, s.y)) {
      painTexts.push({ x: o.x, y: o.y - 130, t: 0.7, max: 0.7, text: 'OUCH!', big: false });
      burst(s.x, s.y, [DISC.color, '#ffffff'], 16, 0, Math.PI, 380, { grav: 0 });
      return true;
    }
  }
  return s.life <= 0 || s.x < BLAST.left || s.x > BLAST.right || s.y < BLAST.top || s.y > BLAST.bottom;
}
function drawDisc(s) {
  const k = s.size || 1, rx = s.r * 1.35 * k, ry = s.r * 0.42 * k;
  ctx.save();
  // motion trail
  s.trail.forEach((p, i) => {
    const u = (i + 1) / s.trail.length;
    ctx.globalAlpha = u * 0.35; ctx.fillStyle = DISC.color;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, rx * u, ry * u, 0, 0, Math.PI * 2); ctx.fill();
  });
  ctx.globalAlpha = 1;
  ctx.translate(s.x, s.y);
  // glow
  ctx.fillStyle = 'rgba(176,77,255,0.28)';
  ctx.beginPath(); ctx.ellipse(0, 0, rx * 1.5, ry * 2.1, 0, 0, Math.PI * 2); ctx.fill();
  // the disc, seen nearly edge-on, with a sawtooth rim that spins
  ctx.fillStyle = DISC.color;
  ctx.beginPath();
  const teeth = 16;
  for (let i = 0; i <= teeth * 2; i++) {
    const ang = s.spin + (i / (teeth * 2)) * Math.PI * 2;
    const rr = i % 2 ? 1 : 1.16;
    const x = Math.cos(ang) * rx * rr, y = Math.sin(ang) * ry * rr;
    if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
  }
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = DISC.glow;
  ctx.beginPath(); ctx.ellipse(0, 0, rx * 0.62, ry * 0.6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.ellipse(0, 0, rx * 0.28, ry * 0.32, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// ---------------- TAUNTS (everyone) ----------------
// Controller: D-PAD up / left or right / down. Keyboard: Y (up), Y + left/right (side), Y + down (down).
// Only on the ground, and you're wide open while you do it.
const TAUNT = { dur: 0.95 };
const TAUNT_LINES = { 1: 'COME ON!', 2: 'TOO SLOW!', 3: 'BORING...' };
function startTaunt(f, kind) {
  const D = CHARACTERS[f.char].tauntDur;                       // (some characters' taunts are longer little skits)
  f.action = { type: 'taunt', t: 0, dur: (D && D[kind]) || TAUNT.dur, kind, x0: f.x, face0: f.face };
  f.running = false; f.vx *= 0.3;
  heelSay(f, kind === 1 ? 'roar' : 'shout');                // Captain Heel: up taunt ROARS, the others shout
  const lines = CHARACTERS[f.char].taunts || TAUNT_LINES;
  if (f.char === 'COLTEN' && kind === 1) coltenEmperor(f);   // (his line - see coltenEmperor)
  if (lines[kind] !== '') painTexts.push({ x: f.x, y: f.y - 140, t: 0.8, max: 0.8, text: lines[kind] || TAUNT_LINES[kind], big: false });
}
// COLTEN's "FOR THE EMPEROR!" (sounds/battle/colten-for-the-emperor.mp3, skipping its first 0.45s): his up taunt, his
// TRANSFORMATION and setting off his MORALE all shout it. (One at a time - a new shout restarts it.)
let coltenEmperorEl = null;
function coltenEmperor(f) {
  if (f && f.minion) return;
  try {
    if (coltenEmperorEl) coltenEmperorEl.pause();
    const el = coltenEmperorEl = new Audio('sounds/battle/colten-for-the-emperor.mp3');
    el.volume = clamp(settings.master * 1.4, 0, 1); el.currentTime = 0.45; el.play().catch(() => {});
  } catch (e) {}
}
function finishTaunt(f, a) {
  if (f.char === 'COLTEN' && a.kind === 1 && !(f.furyT > 0)) {     // COLTEN: FOR THE EMPEROR! - his MORALE surges
    f.fury = Math.min(COLTEN_FURY.max, (f.fury || 0) + 34); ring(f.x, f.y - 60); sfx.parry();
    painTexts.push({ x: f.x, y: f.y - 160, t: 0.7, max: 0.7, text: f.fury >= COLTEN_FURY.max ? 'MORALE READY' : '+MORALE', big: false });
  }
  // AIDEN'S HYPE: it fills up WHILE he taunts (see stepAction); finishing one gives a big flare-up
  if (f.look && f.look.hype) {
    f.hypePulse = 0.5;
    burst(f.x, f.y - 50, FIRE, 18, Math.PI / 2, 1.2, 420, { grav: -250 });
    if (f.hype >= 100) { ring(f.x, f.y - 50); burst(f.x, f.y - 50, FIRE, 30, 0, Math.PI, 520, { grav: -250 }); }
    painTexts.push({ x: f.x, y: f.y - 150, t: 0.6, max: 0.6, text: f.hype >= 100 ? 'MAX HYPE!' : 'HYPE!', big: f.hype >= 100 });
    sfx.parry();
  }
}
function tauntPose(p, a) {
  const w = Math.sin(p.anim * 9);
  const own = CHARACTERS[p.char] && CHARACTERS[p.char].tauntPoses;   // character-specific taunts (Aiden = King)
  if (own && own[a.kind]) return own[a.kind](p, a, w);
  if (a.kind === 1)            // FLEX: double biceps, arms up
    return pose({ bob: -4 + w * 2, lean: -0.15, legA: [0.6, 0.4], legB: [-0.55, 0.1], armA: [1.57, -1.57], armB: [-1.57, 1.57],
                  armC: [1.2, -1.2], armD: [-1.2, 1.2] });
  if (a.kind === 2)            // BECKON: "come here", hand waving them in, other hand on the hip
    return pose({ bob: -2, lean: -0.2, legA: [0.5, 0.3], legB: [-0.5, 0.1], armA: [1.45, -0.9 - w * 0.5], armB: [-0.45, -1.6],
                  armC: [0.6, -1.4], armD: [-0.5, -1.4] });
  return pose({ bob: -22, lean: 0.05, legA: [1.0, 1.4], legB: [-0.9, 1.0], armA: [1.1, 0.7 + w * 0.15], armB: [-1.1, -0.7 - w * 0.15],   // SHRUG: squatting, palms up
                armC: [0.8, 0.5], armD: [-0.8, -0.5] });
}

// ---------------- HYPE (Aiden's passive) ----------------
// Aiden's base level is WEAKER: at 0 hype his hits do 88% (was 80%) and he's 18% lighter (gets launched further).
// Taunting fills the HYPE meter; it slowly drains. At FULL hype he's back to his old full strength: full
// damage and full weight (hard to launch). In between it scales smoothly.
// He also builds it by FIGHTING: perDmg for every 1% of damage he deals - with anything (hits, specials, throws, ultimates) -
// and perGrab every time he gets hold of someone. (On top of the hit-streak bonus - see hypeStreak.)
const HYPE = { perTaunt: 34, perDmg: 1.2, perGrab: 15, grabGap: 0.6, drain: 3.5, minPower: 0.88, minWeight: 0.82, color: '#ff8a1a' };
function gainHype(f, dt) {                                           // (every frame, for a fighter with a HYPE meter)
  const seen = f.hypeSeen || (f.hypeSeen = {});
  let got = 0;
  fighters.forEach((t, i) => {
    const d0 = seen[i]; seen[i] = t.damage;
    if (t === f || t.minion || allies(f, t) || d0 === undefined || t.lastHitBy !== f || time - (t.lastHitAt ?? -9) > 1.5) return;
    const d = t.damage - d0;
    if (d > 0.2) got += d * HYPE.perDmg;                               // (0.2: not the slow burns - Kaioken, bleeding)
  });
  const v = heldVictim(f);
  f.hypeGrabCD = Math.max(0, (f.hypeGrabCD || 0) - dt);
  if (v && !v.minion && v !== f.hypeHeld && f.hypeGrabCD <= 0) { got += HYPE.perGrab; f.hypePulse = 0.25; f.hypeGrabCD = HYPE.grabGap; }
  f.hypeHeld = v || null;
  if (got > 0) f.hype = Math.min(100, (f.hype || 0) + got);
}
const hypeK = f => clamp((f.hype || 0) / 100, 0, 1);
const hypePower = f => (f.look && f.look.hype ? lerp(HYPE.minPower, 1, hypeK(f)) : 1);
const COLBY_TF_KB = 1.35;                 // COLBY transformed - and his scythe clone - fly 1.35x as far when they're hit
const hypeWeight = f => (f.look && f.look.hype ? lerp(HYPE.minWeight, 1, hypeK(f)) : f.scyClone || (f.char === 'COLBY' && f.transformed && !f.minion) ? 1 / COLBY_TF_KB : 1);

// ---------------- BLEED (Colby's scythe) ----------------
// Every scythe hit (any scythe move, and the thrown scythe) adds a stack of bleed. Each stack does 0.5% every
// 2 seconds and wears off 5 seconds after it was added. Up to 10 stacks (a new hit at 10 refreshes the oldest).
const BLEED = { max: 10, dur: 5, perSec: 0.25, color: '#c0141c' };
// COLTEN'S CHAINSWORD tears them open too - and its bleed stacks TWICE as high (20)
const C_BLEED_MAX = BLEED.max * 2;
const coltenBlade = (f, a) => !!(f && a && f.char === 'COLTEN' && !f.minion && f.weapon === 'sword' && !f.noScythe && f.colMelee !== 'axe' && f.colMelee !== 'psword' && f.colMelee !== 'fist' && a.move && !a.move.bolter &&
  moveUsesScythe(a.move) && !['runAttack', 'jab3', 'downGround', 'neutralRanged'].includes(a.key));
function addBleed(t, max = BLEED.max) {
  if (!t.bleed) t.bleed = [];
  while (t.bleed.length >= max) t.bleed.shift();
  t.bleed.push(BLEED.dur);
}
function updateBleed(f, dt) {
  if (!f.bleed || !f.bleed.length) return;
  f.damage += BLEED.perSec * f.bleed.length * dt;
  for (let i = 0; i < f.bleed.length; i++) f.bleed[i] -= dt;
  f.bleed = f.bleed.filter(s => s > 0);
  if (realRandom() < dt * (2 + f.bleed.length) && gore) {        // dripping
    burst(f.x + (realRandom() - 0.5) * 16, f.y - 30 - realRandom() * 40, BLOOD, 1, -Math.PI / 2, 0.5, 90, { stain: true });
  }
}
// ---------------- BURN STACKS (Flame King's passive - his answer to Colby's bleed, in fire) ----------------
// Every hit of his (any move, any shot of his) leaves a stack of BURN on them - FK_STACK.max at most on any one fighter
// (a new one at the max refreshes the oldest). Each stack burns FK_STACK.perSec % a second and goes out FK_STACK.dur
// seconds after it was put on. His own FLAME BOMBS and FIRE BOLT blasts can catch HIM too: the stacks on him burn
// him like anyone's - but each one also makes HIS hits FK_STACK.selfPow harder while it lasts (risk / reward).
const FK_STACK = { max: 5, dur: 4, perSec: 0.3, gap: 0.2, selfPow: 0.06, selfGap: 0.75, selfDmg: 0.4, color: '#ff7a1a' };   // (selfDmg: on a FLAME KING the burn only does 40% - it's his own fire)
function addFkStack(t) {
  if (!t || t.respawnTimer > 0 || time < (t.fkStkGap ?? -9)) return;   // (a beam / multi-hit can't stack them all in one go)
  t.fkStkGap = time + FK_STACK.gap;
  if (!t.fkStk) t.fkStk = [];
  while (t.fkStk.length >= FK_STACK.max) t.fkStk.shift();
  t.fkStk.push(FK_STACK.dur);
}
function updateFkStacks(f, dt) {
  if (!f.fkStk || !f.fkStk.length) return;
  if (f.respawnTimer > 0) { f.fkStk = null; return; }
  f.damage += FK_STACK.perSec * f.fkStk.length * dt * (f.char === 'FLAMEKING' ? FK_STACK.selfDmg : 1);
  for (let i = 0; i < f.fkStk.length; i++) f.fkStk[i] -= dt;
  f.fkStk = f.fkStk.filter(q => q > 0);
  if (realRandom() < dt * (4 + 4 * f.fkStk.length))                    // (the burn licking up off them)
    fkEmit(f.x + (realRandom() - 0.5) * 26, f.y - 10 - realRandom() * hurtH(f) * 0.8, (realRandom() - 0.5) * 40, -120 - realRandom() * 120, 3 + realRandom() * 3, 0.18 + realRandom() * 0.12);
}
const fkSelfPow = f => f && f.char === 'FLAMEKING' && f.fkStk && f.fkStk.length ? 1 + FK_STACK.selfPow * f.fkStk.length : 1;
// a little flame + stack count beside a burning fighter's head
function drawFkStacks() {
  for (const f of fighters) {
    if (!f.fkStk || !f.fkStk.length || f.respawnTimer > 0 || clashIsLight(f.action)) continue;
    const x = f.x + 24, y = f.y - hurtH(f) + 14;                     // (beside the head - clear of the name tag)
    ctx.save();
    ctx.fillStyle = FK_STACK.color;
    ctx.beginPath(); ctx.moveTo(x, y - 11); ctx.quadraticCurveTo(x + 7, y - 2, x, y + 3); ctx.quadraticCurveTo(x - 7, y - 2, x, y - 11); ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath(); ctx.moveTo(x, y - 5); ctx.quadraticCurveTo(x + 3.5, y, x, y + 2); ctx.quadraticCurveTo(x - 3.5, y, x, y - 5); ctx.fill();
    ctx.font = `15px ${MARKER_FONT}`; ctx.fillStyle = '#ffa040'; ctx.textAlign = 'left';
    ctx.fillText('x' + f.fkStk.length, x + 7, y + 2);
    ctx.restore();
  }
}
// red drop + stack count over a bleeding fighter
function drawBleed() {
  for (const f of fighters) {
    if (!f.bleed || !f.bleed.length || f.respawnTimer > 0 || clashIsLight(f.action)) continue;
    const x = f.x - 18, y = f.y - hurtH(f) - 16;
    ctx.save();
    ctx.fillStyle = BLEED.color;
    ctx.beginPath(); ctx.moveTo(x, y - 9); ctx.quadraticCurveTo(x + 6, y - 1, x, y + 3); ctx.quadraticCurveTo(x - 6, y - 1, x, y - 9); ctx.fill();
    ctx.font = `15px ${MARKER_FONT}`; ctx.fillStyle = '#ff5a5a'; ctx.textAlign = 'left';
    ctx.fillText('x' + f.bleed.length, x + 6, y + 2);
    ctx.restore();
  }
}

// ---------------- KI MARK + INSTANT TRANSMISSION (Lance's passive) ----------------
// Hit someone with his ki (Destructo Disc or Kamehameha) = they're MARKED for a few seconds (purple target
// over them). While they're marked, his next Z vanish (air dodge) teleports him right BEHIND them, wherever
// they are on the map, ready to start a combo. Every teleport spends ONE mark.
// MARKS STACK (up to KI_MARK.max): each separate ki attack that hits the same person adds one (a beam or a disc
// counts once, however many times it ticks), so with 3 marks he can teleport to them 3 times in a row.
// An Instant Transmission Kamehameha spends a mark, and its beam never gives one back.
const KI_MARK = { dur: 6, color: '#b04dff', max: 2 };   // (stacks to 2)
function markKi(by, t, src) {
  if (!by || !by.look || !by.look.kiMark || !t || t === by) return;
  if (t.shielding || t.parryFlash > 0.5) return;                    // (BLOCKED: no mark)
  if (src) {
    if (src.noMark) return;                                         // (the Instant Transmission Kamehameha's beam)
    src.marked = src.marked || new Set();
    if (src.marked.has(t)) { if (by.kiMark && by.kiMark.t === t) by.kiMark.time = KI_MARK.dur; return; }   // (same attack again: just keeps it fresh)
    src.marked.add(t);
  }
  const same = by.kiMark && by.kiMark.t === t && by.kiMark.time > 0;
  const stacks = same ? Math.min(KI_MARK.max, (by.kiMark.stacks || 1) + 1) : 1;
  by.kiMark = { t, time: KI_MARK.dur, stacks };
  painTexts.push({ x: t.x, y: t.y - 150, t: 0.6, max: 0.6, text: stacks > 1 ? 'MARKED x' + stacks : 'MARKED', big: false });
}
function kiMarkTarget(f) {
  const m = f.kiMark;
  if (!m) return null;
  const t = m.t;
  if (m.time <= 0 || !t || t.respawnTimer > 0 || !fighters.includes(t)) { f.kiMark = null; return null; }
  return t;
}
// KAMEHAMEHA Z VANISH (Lance, mid-charge): a blink of KAME_VANISH.dist in the direction held, still charging - or,
// with someone marked, Instant Transmission behind them and the beam fires at once
const KAME_VANISH = { dist: 170 };
function kameVanish(f, a, inp) {
  f.dodgeBuf = 0;
  const t = kiMarkTarget(f);
  if (t) {                                                          // INSTANT TRANSMISSION KAMEHAMEHA
    const keep = f.action;
    kiTeleport(f, t);                                               // (puts him behind them, facing them - and spends a mark)
    f.action = keep; f.vx = 0; f.vy = 0;
    a.forceRelease = true;                                          // ...and lets it go right now
    a.noMark = true;                                                // (this beam can't mark them again)
    painTexts.push({ x: f.x, y: f.y - 170, t: 0.8, max: 0.8, text: 'KAMEHAMEHA!', big: true });
    return;
  }
  // (up to 3 vanishes per charge - they don't need a spare Z-vanish dot, so it still works after you've used them in the air)
  a.vanishes = (a.vanishes || 0) + 1;
  let dx = inp.dir || 0, dy = (inp.down ? 1 : 0) - (inp.up ? 1 : 0);
  const len = Math.hypot(dx, dy);
  ghosts.push({ fig: figureOf(f), life: 0.3, max: 0.3, color: '#ffffff' });
  burst(f.x, f.y - 45, [f.energy, '#ffffff'], 12, 0, Math.PI, 380, { grav: 0 });
  if (len) {
    dx /= len; dy /= len;
    f.x += dx * KAME_VANISH.dist; f.y += dy * KAME_VANISH.dist;
    if (overlapsStage(f)) {                                         // (can't end up inside the stage: pop up onto it / out from under it)
      if (f.y - f.h / 2 < STAGE.y + STAGE.h / 2) { f.y = STAGE.y; f.ground = true; } else f.y = STAGE.y + STAGE.h + f.h;
    } else if (f.y < STAGE.y - 1 || f.x < STAGE.x || f.x > STAGE.x + STAGE.w) f.ground = false;
    if (dx) f.face = Math.sign(dx);
  }
  f.vx = 0; f.vy = 0; f.invuln = Math.max(f.invuln || 0, 0.15);
  burst(f.x, f.y - 45, [f.energy, '#ffffff'], 12, 0, Math.PI, 380, { grav: 0 });
  ring(f.x, f.y - 45);
  sfx.vanish();
}
function kiTeleport(f, t) {
  if (f.kiMark && (f.kiMark.stacks || 1) > 1) f.kiMark.stacks--;    // spends ONE mark (the rest stay for more teleports)
  else f.kiMark = null;
  f.dodgeBuf = 0; f.dirBuf = 0; f.kiTpWait = true;                   // (Z must be let go before the next teleport - holding it used to chain them all)
  const from = { x: f.x, y: f.y - 45 };
  ghosts.push({ fig: figureOf(f), life: 0.35, max: 0.35, color: KI_MARK.color });
  burst(from.x, from.y, [KI_MARK.color, '#ffffff'], 12, 0, Math.PI, 360, { grav: 0 });
  const behind = -(t.face || 1);                                     // appears behind them
  f.x = t.x + behind * 54; f.y = t.y;
  f.ground = t.ground; f.onPlatform = t.ground ? t.onPlatform : null;
  f.vx = t.vx * 0.5; f.vy = t.ground ? 0 : Math.min(-120, t.vy * 0.5);
  f.face = Math.sign(t.x - f.x) || 1;
  f.action = null; f.invuln = Math.max(f.invuln, 0.12);
  if (!t.ground) { f.airDodges = Math.max(0, f.airDodges - 1); f.canCutJump = false; }
  const to = { x: f.x, y: f.y - 45 };
  for (let i = 0; i <= 10; i++) {                                     // streak across the map
    const u = i / 10;
    particles.push({ x: lerp(from.x, to.x, u), y: lerp(from.y, to.y, u), vx: 0, vy: 0, life: 0.1 + u * 0.08, max: 0.18,
                     size: 2, color: i % 2 ? '#ffffff' : KI_MARK.color, type: 'bit', grav: 0 });
  }
  burst(to.x, to.y, [KI_MARK.color, '#ffffff'], 18, 0, Math.PI, 420, { grav: 0 });
  ring(to.x, to.y);
  painTexts.push({ x: t.x, y: t.y - 150, t: 0.7, max: 0.7, text: 'INSTANT TRANSMISSION!', big: false });
  hitstop = Math.max(hitstop, 0.05); shake = Math.max(shake, 6);
  sfx.vanish(1.3);
}
// the purple target over a marked fighter
function drawKiMarks() {
  for (const f of fighters) {
    const t = f.kiMark && f.kiMark.t;
    if (!t || t.respawnTimer > 0 || f.kiMark.time <= 0 || clashIsLight(t.action)) continue;
    const x = t.x, y = t.y - hurtH(t) - 26, fade = Math.min(1, f.kiMark.time / 0.8);
    const blink = f.kiMark.time < 1.5 && Math.floor(f.kiMark.time * 8) % 2;
    ctx.save();
    ctx.globalAlpha = (blink ? 0.35 : 0.9) * fade;
    ctx.strokeStyle = KI_MARK.color; ctx.lineWidth = 3;
    const r = 13, rot = time * 3;
    for (let k = 0; k < 4; k++) {                                     // four spinning brackets
      const a0 = rot + k * Math.PI / 2;
      ctx.beginPath(); ctx.arc(x, y, r, a0, a0 + 0.9); ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
    const n = f.kiMark.stacks || 1;                                   // stacked marks: a purple dot for each one
    if (n > 1) {
      ctx.fillStyle = KI_MARK.color;
      for (let k = 0; k < n; k++) { ctx.beginPath(); ctx.arc(x + (k - (n - 1) / 2) * 10, y - 22, 3.5, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.restore();
  }
}

// ---------------- TENMA KIAI (Lance's perfect-block counter) ----------------
// He yells and his aura explodes outward in an expanding wave that blasts everything away from him.
const auraWaves = [];
function kiaiBlast(f) {
  const col = kiColor(f);
  auraWaves.push({ x: f.x, y: f.y - 48, t: 0, dur: 0.38, max: 175, color: col });
  auraWaves.push({ x: f.x, y: f.y - 48, t: -0.06, dur: 0.38, max: 120, color: '#ffffff' });   // bright inner wave right behind it
  painTexts.push({ x: f.x, y: f.y - 120, t: 0.7, max: 0.7, text: 'HAAAAA!', big: true });
  burst(f.x, f.y - 48, [col, '#ffffff'], 40, 0, Math.PI, 900, { grav: 0 });
  for (let k = 0; k < 6; k++) bolt(f.x, f.y - 50, Math.random() * Math.PI * 2, 90, 0.14, col);
  dust(f.x - 40, f.y, 12, 2.2); dust(f.x + 40, f.y, 12, 2.2);
  shake = Math.max(shake, 16);
  impactFrame = Math.max(impactFrame, 0.07); impactAt = { x: f.x, y: f.y - 48, ang: 0, all: false, focus: true };
  sfx.beam(0.8); sfx.clash(true);
}
function updateAuraWaves(dt) {
  for (let i = auraWaves.length - 1; i >= 0; i--) { auraWaves[i].t += dt; if (auraWaves[i].t >= auraWaves[i].dur) auraWaves.splice(i, 1); }
}
function drawAuraWaves() {
  for (const w of auraWaves) {
    if (w.t < 0) continue;
    const k = w.t / w.dur, r = lerp(24, w.max, easeOut(k));
    ctx.save();
    ctx.globalAlpha = 0.42 * (1 - k);
    ctx.fillStyle = w.color;
    ctx.beginPath();                                      // flame-shaped burst: taller than wide, flickering edge
    for (let j = 0; j <= 24; j++) {
      const ang = j / 24 * Math.PI * 2, wob = 1 + Math.sin(ang * 7 + time * 40) * 0.07;
      const px = w.x + Math.cos(ang) * r * 0.85 * wob, py = w.y + Math.sin(ang) * r * 1.05 * wob - (Math.sin(ang) < 0 ? r * 0.15 : 0);
      if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 0.8 * (1 - k); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  }
}

// ---------------- TIME STOP (Colby, down K while bare-handed) ----------------
// A purple aura bursts out of him. Anyone it touches is FROZEN IN TIME: they can't move, and hits on them
// do their damage right away but the knockback piles up and is released all at once when time resumes.
// How long they stay frozen depends on his TIME meter (filled by landing hits); using it empties the meter.
const TIME_STOP = { base: 0.5, perMeter: 0.012, radius: 172, gain: 15, cooldown: 2.5, color: '#b39dff' };   // (radius 165 -> 172)
const TIME_STOP_SCYTHE = { startup: 0.08, active: 0.18 };   // (with his scythe: comes out faster, the aura snaps out quicker)   // (gain: per hit landed - ~7 hits to fill; a full one freezes them 1.7s - was 2.2s. NO knockback is stored: hits on them do damage only)
function startTimeStopAura(f, a) {
  if ((f.tsCD || 0) > 0) {                                   // still recharging: just a fizzle
    burst(f.x, f.y - 50, ['#6e6e78', TIME_STOP.color], 8, 0, Math.PI, 200, { grav: 0 }); a.tsDur = 0; return;
  }
  a.tsDur = TIME_STOP.base + (f.timeMeter || 0) * TIME_STOP.perMeter;
  a.tsHit = new Set();
  f.timeMeter = 0; f.tsCD = TIME_STOP.cooldown;
  auraWaves.push({ x: f.x, y: f.y - 50, t: 0, dur: 0.32, max: TIME_STOP.radius, color: TIME_STOP.color });
  auraWaves.push({ x: f.x, y: f.y - 50, t: -0.05, dur: 0.32, max: TIME_STOP.radius * 0.7, color: '#ffffff' });
  shake = Math.max(shake, 8); sfx.parry(); sfx.beam(0.4);
}
function freezeInTime(t, dur, label = 'TIME STOP!', hell = false) {
  if (powerUpLocked(t)) return;                                   // (a transformation / comeback plays out - time can't stop it)
  stopKameCharge(t);
  t.action = { type: 'timeStop', t: 0, dur, svx: 0, svy: 0, hits: 0, pose: { ...(t.disp || getPose(t)) }, hell };
  t.vx = 0; t.vy = 0; t.shielding = false;
  painTexts.push({ x: t.x, y: t.y - 130, t: 0.8, max: 0.8, text: label, big: true });
  impactFrame = Math.max(impactFrame, 0.08); impactAt = { x: t.x, y: t.y - 50, ang: 0, all: true, focus: true, invert: true };
  hitstop = Math.max(hitstop, 0.12);
}
function stepTimeStop(f, a, dt) {
  f.vx = 0; f.vy = 0;
  if (a.t >= a.dur) {                                        // time resumes: all the stored knockback hits at once
    const sp = Math.hypot(a.svx, a.svy);
    burst(f.x, f.y - 50, [TIME_STOP.color, '#ffffff'], 16, 0, Math.PI, 500, { grav: 0 });
    if (sp > 1) {
      f.vx = a.svx; f.vy = a.svy;
      if (f.vy < 0) { f.ground = false; f.y -= 2; }
      f.action = { type: 'hitstun', t: 0, dur: HITSTUN_BASE + sp * HITSTUN_PER_SPEED };
      shake = Math.max(shake, Math.min(22, 6 + sp * 0.006)); sfx.hit(1);
      if (a.hits >= 2) painTexts.push({ x: f.x, y: f.y - 120, t: 0.6, max: 0.6, text: a.hits + ' HITS!', big: false });
    } else f.action = null;
  }
}
// The growing aura: freezes anyone it touches while the move is out
function stepTimeStopAura(f, a, m) {
  if (!a.tsDur) return;
  const r = lerp(30, TIME_STOP.radius, clamp(a.t / m.active, 0, 1));
  for (const t of fighters) {
    if (t === f || allies(f, t) || t.respawnTimer > 0 || a.tsHit.has(t) || isIntangible(t)) continue;
    if (circleHitsFighter(f.x, f.y - 50, r, t)) { a.tsHit.add(t); freezeInTime(t, a.tsDur); if (t.action && t.action.type === 'timeStop') t.action.noKb = true; }   // (HIS time stop: no knockback piles up)
  }
}



// ---------------- COLBY BARE-HANDED (after throwing his scythe) ----------------
// Hwoarang style: his K moves become PUNCHES. Neutral K is a 3-hit punch chain, and punches and kicks
// share one chain: after any hit of it you can carry on with EITHER button (J = next kick, K = next punch),
// e.g. jab-kick, cross-punch, rising kick... His scythe J moves (cyclone, guillotine, wheel) become
// punches too. Up K is still a recovery (a rising uppercut).
const KICK_CHAIN = ['jab', 'jab2', 'jab3'], PUNCH_CHAIN = ['punch1', 'punch2', 'punch3'];
const BARE_CHARGE_KB = 0.7;   // charged bare-handed hits: knockback = 70% of the UNCHARGED hit's (charging only adds damage)
const COLBY_PUNCHES = {
  punch1: { name: 'Lead Jab', startup: 0.035, active: 0.05, endlag: 0.12, chain: 1,
    hitboxes: [{ x: 42, y: -70, r: 18, dmg: 2.5, base: 110, growth: 0.4, angle: 50 }],
    wind: pose({ lean: 0, armA: [0.6, -1.8], armB: [0.4, -1.9], legA: [0.45, 0.35], legB: [-0.45, 0.2] }),
    strike: pose({ lean: 0.22, armA: [1.6, 0], armB: [0.4, -1.9], legA: [0.55, 0.4], legB: [-0.5, 0.15] }) },
  punch2: { name: 'Cross', startup: 0.035, active: 0.05, endlag: 0.12, chain: 2,
    hitboxes: [{ x: 44, y: -70, r: 19, dmg: 2.5, base: 120, growth: 0.4, angle: 50 }],
    wind: pose({ lean: 0.05, armA: [0.5, -1.9], armB: [0.2, -1.8], legA: [0.5, 0.4], legB: [-0.5, 0.2] }),
    strike: pose({ lean: 0.32, spin: 0, armA: [0.5, -1.9], armB: [1.65, 0], legA: [0.6, 0.4], legB: [-0.55, 0.1] }) },
  punch3: { name: 'Rising Uppercut', startup: 0.06, active: 0.08, endlag: 0.24, chain: 3,
    hitboxes: [{ x: 32, y: -84, r: 23, dmg: 5, base: 360, growth: 4.5, angle: 72 }],
    wind: pose({ bob: -8, lean: 0.35, armA: [-0.4, -2.0], armB: [0.4, -1.8], legA: [0.7, 1.0], legB: [-0.5, 0.4] }),
    strike: pose({ bob: 2, lean: -0.15, armA: [2.7, 0.3], armB: [-0.8, -1.2], legA: [0.3, 0.2], legB: [-0.4, 0.3] }) },
  sideRanged: { name: 'Lunging Straight', startup: 0.08, active: 0.08, endlag: 0.22, charge: true, lunge: 700, lungeFriction: 0.5,
    hitboxes: [{ x: 46, y: -66, r: 22, dmg: 7, base: 380, growth: 5, angle: 38 }],
    wind: pose({ lean: -0.2, armA: [-1.0, -0.9], armB: [0.5, -1.8], legA: [0.6, 0.6], legB: [-0.6, 0.2] }),
    strike: pose({ lean: 0.5, bob: -6, armA: [1.6, 0], armB: [-0.6, -1.0], legA: [1.0, 0.5], legB: [-0.9, 0.1] }) },
  // Up K (recovery): RISING UPPERCUT - he sinks low, then EXPLODES straight up with his fist driving up over his
  // head (a Shoryuken: no spinning). The first hits drag them up with him, the last one pops them off the top.
  // LUIGI-STYLE SWEETSPOT (like Super Jump Punch): it works from anywhere, but if he starts it ON THE GROUND
  // and catches them ON THE GROUND right next to him in the first instant, it's a CRITICAL hit - one huge
  // punch (ding + slow-mo + x-ray) instead of the multi-hit drag. See groundCrit in the melee hit loop.
  upRanged: { name: 'Rising Uppercut', startup: 0.07, active: 0.32, endlag: 0.3, landLag: 0.16,
    groundCrit: { window: 0.055, range: 75, hit: { dmg: 18, base: 640, growth: 11, angle: 84, xray: 'JAW' } },   // aims to KO around 110-120%
    hitboxes: [{ x: 26, y: -76, r: 40, dmg: 2.5, base: 1150, growth: 0, angle: 86, from: 0, to: 0.1, group: 0 },    // the fist, in front, rising
               { x: 4,  y: -64, r: 34, dmg: 2.5, base: 1150, growth: 0, angle: 86, from: 0, to: 0.1, group: 0 },    // (point blank)
               { x: 18, y: -108, r: 40, dmg: 2.5, base: 950, growth: 0, angle: 86, from: 0.11, to: 0.2, group: 1 },
               { x: 14, y: -132, r: 44, dmg: 5, base: 430, growth: 4.5, angle: 84, from: 0.21, to: 0.32, group: 2 }],   // over his head: pops them off
    wind: pose({ bob: -18, lean: 0.55, armA: [-0.6, -2.2], armB: [0.8, -1.6], legA: [0.95, 1.7], legB: [-0.5, 1.1] }),   // sunk low, fist at the hip
    strike: pose({ bob: 4, lean: -0.2, armA: [3.05, 0.05], armB: [-1.2, -0.6], legA: [0.2, 0.3], legB: [-0.45, 0.9] }),  // fist driven straight up
    fire(f, mult, c, a) {
      a.groundStart = f.ground;                         // (for the grounded critical)
      if (!f.upSpecialUsed) {
        f.upSpecialUsed = true; f.vy = -1450; f.vx = f.face * 120; f.ground = false; f.y -= 2; a.air = true;
        burst(f.x, f.y, ['#ffffff', '#cdb79a'], 14, -Math.PI / 2, 0.6, 480); dust(f.x, f.y, 10, 1.6); sfx.whoosh(true);
      }
    },
    step(f, a, dt) {                                    // a streak trailing under the rising fist
      if (a.phase === 'active' && a.t < 0.24) {
        a.ghostT = (a.ghostT || 0) - dt;
        if (a.ghostT <= 0) { a.ghostT = 0.03; ghosts.push({ fig: figureOf(f), life: 0.14, max: 0.14, color: '#ffffff' }); }
      }
      return false;
    } },
  // Down K: TIME STOP - see TIME STOP below. A purple aura bursts out of him; anyone it touches is frozen
  // in time (longer the more TIME meter he's built up by landing hits).
  downRanged: { name: 'Time Stop', startup: 0.14, active: 0.3, endlag: 0.3, timeStop: true,
    wind: pose({ bob: -10, lean: 0.25, armA: [-0.6, -2.0], armB: [0.6, -2.0], legA: [0.8, 0.9], legB: [-0.7, 0.4] }),
    strike: pose({ bob: -4, lean: -0.2, armA: [2.4, 0.1], armB: [-2.4, 0.1], legA: [0.8, 0.5], legB: [-0.8, 0.2] }),   // arms flung wide
    fire(f, mult, c, a) { startTimeStopAura(f, a); } },
  nairR: { name: 'Spinning Backfist', startup: 0.05, active: 0.12, endlag: 0.14, landLag: 0.08,
    hitboxes: [{ x: 0, y: -60, r: 46, dmg: 6, base: 320, growth: 4, angle: 45 }],
    wind: pose({ armA: [0.5, -2.0], armB: [0.3, -1.8], legA: [1.0, 1.8], legB: [0.6, 1.6] }),
    strike: pose({ armA: [1.6, 0], armB: [-1.6, 0], legA: [0.9, 1.6], legB: [0.4, 1.3], lean: 0.1 }) },
  fairR: { name: 'Air Straight', startup: 0.06, active: 0.08, endlag: 0.16, landLag: 0.1,
    hitboxes: [{ x: 44, y: -64, r: 21, dmg: 7, base: 340, growth: 5.5, angle: 40 }],
    wind: pose({ armA: [0.5, -2.0], armB: [0.3, -1.8], lean: -0.2, legA: [0.8, 1.6], legB: [0.3, 1.2] }),
    strike: pose({ armA: [1.65, 0], armB: [-0.6, -1.2], lean: 0.45, legA: [-0.3, 0.4], legB: [-0.6, 0.3] }) },
  bairR: { name: 'Back Elbow', startup: 0.07, active: 0.07, endlag: 0.18, landLag: 0.1,
    hitboxes: [{ x: -40, y: -64, r: 22, dmg: 8, base: 380, growth: 6, angle: 145 }],
    wind: pose({ armA: [1.2, -1.4], armB: [0.8, -1.6], lean: 0.2, legA: [0.8, 1.7], legB: [0.4, 1.4] }),
    strike: pose({ armA: [-1.5, -1.6], armB: [-1.0, -1.4], lean: 0.35, legA: [0.6, 1.4], legB: [0.2, 1.1] }) },
  dairR: { name: 'Hammer Fist', startup: 0.1, active: 0.12, endlag: 0.2, landLag: 0.14, spike: true,
    hitboxes: [{ x: 12, y: -4, r: 26, dmg: 8, base: 360, growth: 5.5, angle: -82 }],
    wind: pose({ armA: [3.0, 0], armB: [2.8, 0], lean: -0.2, legA: [0.8, 1.7], legB: [0.4, 1.4] }),
    strike: pose({ armA: [0.2, 0], armB: [0.3, 0], lean: 0.45, legA: [0.6, 1.4], legB: [0.2, 1.1] }) },
  dashAttack: { name: 'Superman Punch', startup: 0.07, active: 0.1, endlag: 0.22, landLag: 0.1, lunge: 650, lungeFriction: 0.4, hop: 200,
    hitboxes: [{ x: 46, y: -70, r: 24, dmg: 8, base: 400, growth: 5, angle: 40 }],
    wind: pose({ lean: 0.1, bob: -8, armA: [-1.2, -0.6], armB: [0.4, -1.6], legA: [1.4, 1.8], legB: [-0.5, 0.4] }),
    strike: pose({ lean: 0.65, armA: [1.6, 0], armB: [-1.2, -0.4], legA: [-0.4, 0.3], legB: [-0.9, 0.5] }) },
};
COLBY_PUNCHES.nair = COLBY_PUNCHES.nairR;      // his scythe J airs become punches too
COLBY_PUNCHES.dair = COLBY_PUNCHES.dairR;
// Neutral K in the air (no scythe): SPLIT KICK SPIN - he drops into the full splits mid-air (one leg straight
// out in front, one straight out behind) and spins a full 360 like a propeller, both feet hitting all the
// way around him. 2 hits: the first spin chips, the second spin launches.
COLBY_PUNCHES.nairR = { name: 'Split Kick Spin', startup: 0.06, active: 0.24, endlag: 0.15, landLag: 0.09, mirrorSpin: 0.04,
  hitboxes: [{ x: 50, y: -50, r: 26, dmg: 3, base: 130, growth: 0, angle: 70, from: 0, to: 0.11, group: 0 },
             { x: -50, y: -50, r: 26, dmg: 3, base: 130, growth: 0, angle: 70, from: 0, to: 0.11, group: 0 },
             { x: 50, y: -50, r: 28, dmg: 6, base: 360, growth: 5, angle: 45, from: 0.12, to: 0.24, group: 1 },
             { x: -50, y: -50, r: 28, dmg: 6, base: 360, growth: 5, angle: 135, from: 0.12, to: 0.24, group: 1 }],
  wind: pose({ lean: 0.1, bob: -6, legA: [1.2, 1.9], legB: [0.6, 1.6], armA: [0.8, -1.6], armB: [-0.8, -1.6] }),   // tucked
  strike: pose({ lean: 0, bob: 6, legA: [1.6, 0], legB: [-1.6, 0], armA: [2.3, 0.3], armB: [-2.3, 0.3] }),           // full splits, arms up for balance
  fire(f) { sfx.whoosh(true); } };
// The kick chain is part of the same mixed chain (with the scythe it's still his 3-kick string)
COLBY_MOVES.jab.chain = 1; COLBY_MOVES.jab2.chain = 2; COLBY_MOVES.jab3.chain = 3;

// ---------------- BARE-HANDED 7-HIT STRING (Hwoarang style) ----------------
// Neutral J = a kick, neutral K = a punch. Each press continues ONE shared string, so you can mix them
// any way you like (J K K J K J ...). Hits 1-6 are quick, light and step him forward (and keep them stunned
// a bit longer so the string stays connected). Hit 7 is the FINISHER, depending on the button:
//   K = HUGE SUPERMAN PUNCH   |   J = HEAVEN'S AXE: he vanishes, reappears way above them and comes
//                                   crashing down with an axe kick (like Ike's Aether, but faster)
const CHAIN_LEN = 7;
const KICK_POSES = [COLBY_MOVES.jab, COLBY_MOVES.jab2, COLBY_MOVES.jab3];
const PUNCH_POSES = [COLBY_PUNCHES.punch1, COLBY_PUNCHES.punch2, COLBY_PUNCHES.punch3];
const KICK_NAMES = ['Left High Kick', 'Right High Kick', 'Spinning Hook'], PUNCH_NAMES = ['Jab', 'Cross', 'Hook'];
for (let s = 1; s < CHAIN_LEN; s++) {
  const j = (s - 1) % 3;
  // light push (they barely move) + a bigger step in each hit, so all 6 stay connected before the finisher
  // (two hitboxes: the far one is the reach, the close one makes sure it still connects point-blank)
  const hit = (x, y) => [{ x, y, r: 26, dmg: 2.5, base: 110, growth: 0.2, angle: 55 },
                         { x: 20, y: y + 10, r: 24, dmg: 2.5, base: 110, growth: 0.2, angle: 55 }];
  // ELECTRIC WIND GOD FIST style: lightning fast, super armor (can't be knocked out of it), and once the
  // first hit lands the target is LOCKED in - every following hit is guaranteed. Dodge the first one!
  // (sped up: ~30% faster than before)
  COLBY_PUNCHES['k' + s] = { name: KICK_NAMES[j], startup: 0.02, active: 0.045, endlag: 0.06, chain: s, lunge: 330, lungeFriction: 0.4,
    chainLock: true, armor: true, electric: true, hitboxes: hit(58, -80), wind: KICK_POSES[j].wind, strike: KICK_POSES[j].strike };
  COLBY_PUNCHES['p' + s] = { name: PUNCH_NAMES[j], startup: 0.02, active: 0.045, endlag: 0.06, chain: s, lunge: 330, lungeFriction: 0.4,
    chainLock: true, armor: true, electric: true, hitboxes: hit(56, -70), wind: PUNCH_POSES[j].wind, strike: PUNCH_POSES[j].strike };
}
// THE BLINK STRING (bare-handed, NEUTRAL K over and over - COLBY: only in GOD SPEED; normally it's the same
// punches with no teleporting): the punches TELEPORT him round them - but every hit
// keeps driving them the SAME way the string started:
//   1. the opening punch (from where he stands)
//   2. BLINK BEHIND them - a punch to the back of the head
//   3. BLINK IN FRONT    - a kick in the gut
//   4. BLINK BEHIND      - another to the back of the head
//   5. BLINK IN FRONT    - (back where he started) a kick to the face
//   6. the AIR TELEPORT finisher: Heaven's Axe (he vanishes, reappears above them and crashes down)
// He can GRAB them at ANY point in it (see the grab-cancel in stepAction).
const BLINK = { gap: 46, range: 260 };
Object.assign(COLBY_PUNCHES.p2, { name: 'Blink: Back of the Head', blink: 'behind', hitboxes: [{ x: 50, y: -84, r: 26, dmg: 2.5, base: 110, growth: 0.2, angle: 50 }, { x: 20, y: -78, r: 24, dmg: 2.5, base: 110, growth: 0.2, angle: 50 }] });
Object.assign(COLBY_PUNCHES.p3, { name: 'Blink: Gut Kick', blink: 'front',
  hitboxes: [{ x: 54, y: -56, r: 26, dmg: 2.5, base: 110, growth: 0.2, angle: 45 }, { x: 22, y: -52, r: 24, dmg: 2.5, base: 110, growth: 0.2, angle: 45 }],
  wind: pose({ lean: -0.1, legA: [1.5, 2.1], legB: [-0.2, 0.3], armA: [0.6, -1.7], armB: [-0.4, -1.5] }),          // knee chambered
  strike: pose({ lean: -0.35, legA: [1.6, 0.05], legB: [-0.2, 0.25], armA: [-0.6, -1.2], armB: [0.5, -1.7] }) });   // heel driven into the gut
Object.assign(COLBY_PUNCHES.p4, { name: 'Blink: Skull Knock', blink: 'behind', hitboxes: [{ x: 50, y: -84, r: 26, dmg: 2.5, base: 110, growth: 0.2, angle: 50 }, { x: 20, y: -78, r: 24, dmg: 2.5, base: 110, growth: 0.2, angle: 50 }],
  wind: COLBY_PUNCHES.punch3.wind, strike: pose({ lean: 0.35, armA: [2.4, -0.6], armB: [0.4, -1.8], legA: [0.6, 0.4], legB: [-0.5, 0.15] }) });   // hammering down on the back of the head
Object.assign(COLBY_PUNCHES.p5, { name: 'Blink: Face Kick', blink: 'front',
  hitboxes: [{ x: 56, y: -86, r: 26, dmg: 2.5, base: 110, growth: 0.2, angle: 55 }, { x: 22, y: -80, r: 24, dmg: 2.5, base: 110, growth: 0.2, angle: 55 }],
  wind: KICK_POSES[1].wind, strike: KICK_POSES[1].strike });
// blink: teleport to the other side of whoever he's stringing (the hit's knockback keeps going the ORIGINAL way)
function colbyBlink(f, a) {
  const m = a.move;
  if (/1$/.test(a.key) || !f.blinkDir) f.blinkDir = f.face;         // the string's direction is set by its first hit (kick or punch)
  if (!m.blink) return;
  if (f.char === 'COLBY' && !godSpeed(f)) return;                    // COLBY only blinks in GOD SPEED (otherwise it's a straight punch string)
  const D = f.blinkDir;
  const t = fighters.filter(o => o !== f && !allies(f, o) && o.respawnTimer <= 0 && !o.dead && Math.abs(o.x - f.x) < BLINK.range && Math.abs(o.y - f.y) < 160)
    .sort((p, q) => Math.abs(p.x - f.x) - Math.abs(q.x - f.x))[0];
  if (!t) return;
  ghosts.push({ fig: figureOf(f), life: 0.22, max: 0.22, color: '#7fd8ff' });
  burst(f.x, f.y - 50, ['#7fd8ff', '#ffffff'], 8, 0, Math.PI, 300, { grav: 0 });
  const side = m.blink === 'behind' ? D : -D;                       // behind = beyond them, the way they're being driven
  const s = f.onPlatform || STAGE, onStage = t.x > s.x && t.x < s.x + s.w;
  f.x = t.x + side * BLINK.gap;
  if (onStage && f.ground) f.x = clamp(f.x, s.x + 8, s.x + s.w - 8);
  f.face = Math.sign(t.x - f.x) || -side;
  a.blink = true; a.pushDir = D;
  burst(f.x, f.y - 50, ['#7fd8ff', '#ffffff'], 8, 0, Math.PI, 300, { grav: 0 });
  if (typeof playTeleport === 'function' && teleportBuf && soundOn && actx) playTeleport(0.6); else sfx.vanish(0.6);
}
// K finisher: HUGE SUPERMAN PUNCH
COLBY_PUNCHES.pFinish = { name: 'Superman Punch', startup: 0.055, active: 0.12, endlag: 0.3, chain: CHAIN_LEN, impactOnHit: true, armor: true, electric: true,
  lunge: 950, lungeFriction: 0.4, hop: 260, landLag: 0.12,
  hitboxes: [{ x: 50, y: -72, r: 32, dmg: 10, base: 560, growth: 6.5, angle: 34 }, { x: 22, y: -68, r: 24, dmg: 10, base: 560, growth: 6.5, angle: 34 }],
  wind: pose({ lean: 0.1, bob: -10, armA: [-1.3, -0.6], armB: [0.4, -1.6], legA: [1.4, 1.8], legB: [-0.5, 0.4] }),
  strike: pose({ lean: 0.7, armA: [1.6, 0], armB: [-1.3, -0.3], legA: [-0.5, 0.3], legB: [-1.0, 0.4] }),
  fire(f) { burst(f.x - f.face * 20, f.y - 50, ['#ff8a3c', '#ffd23f', '#ffffff'], 18, f.face > 0 ? Math.PI : 0, 0.5, 600, { grav: 0 }); shake = Math.max(shake, 8); } };
// J finisher: HEAVEN'S AXE - teleport above them, then crash down
COLBY_PUNCHES.kFinish = { name: "Heaven's Axe", startup: 0.055, active: 0.34, endlag: 0.26, chain: CHAIN_LEN, landLag: 0.22,
  impactOnHit: true, heavenAxe: true, slamLand: true, armor: true, electric: true,
  hitboxes: [{ x: 14, y: -6, r: 36, dmg: 11, base: 470, growth: 6, angle: -80 }, { x: 14, y: -44, r: 30, dmg: 11, base: 470, growth: 6, angle: -80 }],
  wind: pose({ bob: -12, lean: 0.3, armA: [0.8, -1.8], armB: [0.5, -1.8], legA: [0.9, 1.4], legB: [-0.4, 0.8] }),
  strike: pose({ lean: -0.25, legA: [3.0, 0.02], legB: [0.4, 1.4], armA: [1.6, -0.4], armB: [1.1, -0.6] }),     // heel raised high...
  strike2: pose({ lean: 0.2, legA: [0.6, 0.02], legB: [1.2, 1.9], armA: [2.5, 0], armB: [-2.5, 0] }), strike2At: 0.05,   // ...driven down
  fire(f, mult, c, a) { heavenAxeTeleport(f, a); } };
// LIGHTNING STRIKE (Colby's 7-hit finisher): a huge bolt comes down out of the sky onto them
function lightningStrike(t) {
  const x = t.x, y = t.y - 40, top = y - 900;
  // the main bolt: short jagged pieces joined end to end, straight down onto them (drawn twice: glow + white core)
  for (const col of ['#7fd8ff', '#ffffff']) {
    let cx = x + (Math.random() - 0.5) * 40, cy = top;
    for (let k = 0; k < 6; k++) {
      const nx = k === 5 ? x : x + (Math.random() - 0.5) * 70, ny = cy + 150;
      bolt(cx, cy, Math.atan2(-(ny - cy), nx - cx), Math.hypot(nx - cx, ny - cy), 0.3, col);
      if (col === '#ffffff' && k > 0 && k < 5) bolt(cx, cy, -Math.PI / 2 + (Math.random() < 0.5 ? -0.9 : 0.9), 60 + Math.random() * 60, 0.22, '#bfeaff');   // branches
      cx = nx; cy = ny;
    }
  }
  for (let k = 0; k < 8; k++) bolt(x, y, Math.random() * Math.PI * 2, 70 + Math.random() * 70, 0.2, k % 2 ? '#ffffff' : '#7fd8ff');   // splash where it hits
  burst(x, y, ['#ffffff', '#7fd8ff', '#3aa0ff'], 36, 0, Math.PI, 800, { grav: 0 });
  particles.push({ x, y, vx: 0, vy: 0, life: 0.18, max: 0.18, r: 46, type: 'impact' });
  ring(x, t.y); dust(x, t.y, 12, 2);
  impactFrame = Math.max(impactFrame, 0.1); impactAt = { x, y, ang: -Math.PI / 2, all: true, focus: true, invert: true };
  shake = Math.max(shake, 22); hitstop = Math.max(hitstop, 0.14);
  sfx.beam(0.7); sfx.clash(true);
}
function heavenAxeTeleport(f, a) {
  const t = fighters.filter(o => o !== f && o.respawnTimer <= 0).sort((p, q) => Math.abs(p.x - f.x) - Math.abs(q.x - f.x))[0];
  ghosts.push({ fig: figureOf(f), life: 0.3, max: 0.3, color: '#ffffff' });                  // after-image where he vanished
  burst(f.x, f.y - 45, ['#ffffff', '#ffd23f'], 14, 0, Math.PI, 420, { grav: 0 });
  if (typeof playTeleport === 'function' && teleportBuf && soundOn && actx) playTeleport(); else sfx.whoosh(true);
  if (t && Math.abs(t.x - f.x) < 520) { f.x = t.x - f.face * 6; f.y = t.y - 240; }        // way above them
  else { f.x += f.face * 160; f.y -= 240; }
  f.ground = false; a.air = true; f.onPlatform = null;
  f.dropTimer = 0.4;                                                                           // crashes straight through platforms
  f.vx = 0; f.vy = 2700;                                                                       // crashing down FAST
  burst(f.x, f.y - 45, ['#ffffff', '#ffd23f'], 14, 0, Math.PI, 420, { grav: 0 });
}

// Colby's FORWARD AIR = the Dash Kick too: in the air he rockets forward in the same flying side kick
// (airDash = the burst of speed; he holds his height a little while it's out). Replaces Hunting Hawk.
COLBY_MOVES.fair = { ...COLBY_MOVES.dashKickMove, name: 'Air Dash Kick', charge: false, lunge: 0, airDash: 900, landLag: 0.1,
  hitboxes: COLBY_MOVES.dashKickMove.hitboxes.map(h => ({ ...h })),
  fire(f) { burst(f.x - f.face * 20, f.y - 50, ['#ffffff', '#cdb79a'], 8, f.face > 0 ? Math.PI : 0, 0.5, 300, { grav: 0 }); } };

// ---------------- COLBY TUNING ----------------
// KICKS (his moves that don't use the scythe): come out faster and reach further.
// SCYTHE STRIKES: come out faster, but do WAY less damage (they're for pressure and reach now, not damage).
// The scythe throw now comes out fast (quick startup) so it's a real surprise option; the counter is left alone.
// Kicks: about Lance's speed (a touch slower - he's the fast one) but with more reach than his.
const COLBY_KICK = { speed: 0.92, reach: 12, grow: 4 };         // startup/recovery x0.92, hitboxes +12px out, +4 radius
const COLBY_SCYTHE = { speed: 0.75, damage: 0.55 };             // startup/recovery x0.75, damage x0.55
for (const k in COLBY_MOVES) {
  const m = COLBY_MOVES[k];
  if (k === 'counter' || m.throwScythe) continue;
  const scythe = !!((m.strike && m.strike.sc) || (m.wind && m.wind.sc) || m.spinScythe);
  if (scythe) {
    m.startup *= COLBY_SCYTHE.speed; m.endlag *= COLBY_SCYTHE.speed;
    for (const h of m.hitboxes || []) h.dmg = Math.round(h.dmg * COLBY_SCYTHE.damage * 10) / 10;
  } else {
    m.startup *= COLBY_KICK.speed; m.endlag *= COLBY_KICK.speed;
    for (const h of m.hitboxes || []) {
      if (Math.abs(h.x) > 15) h.x += Math.sign(h.x) * COLBY_KICK.reach;
      h.r += COLBY_KICK.grow;
    }
  }
}

// The ANNIHILATOR (charged rush punch) belongs to his bare-handed PUNCH moveset on SIDE K (side ranged):
// after throwing the scythe, side K becomes the Annihilator (replacing the Lunging Straight).
// Side J is always his Dash Kick - with or without the scythe.
COLBY_PUNCHES.sideRanged = COLBY_MOVES.sideGround;
// Side J: WITH the scythe = REAPER TORNADO (below). Bare-handed it's still his Dash Kick.
COLBY_PUNCHES.sideGround = COLBY_MOVES.dashKickMove;

// REAPER TORNADO (side J holding the scythe): he whirls round and round with the scythe held out at arm's length.
// THREE spins in all, then he has to stop and start it again - and he can steer it around while he spins, just slower
// than he runs. Every turn of the blade chips anyone it catches (and knocks them out a little, so it can't lock them in
// forever); let go = one last big spin that launches.
const TORNADO = { max: 0, spins: 3, speed: 300, turn: 0.2 };   // (NERFED: 3 spins total - two chip spins, then the launch - no more holding it going for 3.5s)
COLBY_MOVES.sideGround = { name: 'Reaper Tornado', startup: 0.08, active: 0.6, endlag: 0.24, landLag: 0.12,   // (exactly 3 turns)
  spinScythe: true, spinSpeed: Math.PI * 2 / TORNADO.turn, turn: true, footwork: 21,          // (one full turn every TORNADO.turn s)
  hitboxes: [{ x: 0, y: -52, r: 84, dmg: 2, base: 300, growth: 1.4, angle: 62, from: 0, to: 0.1, group: 0 },
             { x: 0, y: -52, r: 84, dmg: 2, base: 300, growth: 1.4, angle: 62, from: 0.2, to: 0.3, group: 1 },
             { x: 0, y: -52, r: 88, dmg: 6, base: 440, growth: 5.6, angle: 40, from: 0.42, to: 0.6, group: 2 }],    // the third spin launches
  wind: pose({ bob: -10, lean: 0.25, legA: [0.85, 1.0], legB: [-0.7, 0.4],
               sc: { gx: 10, gy: 14, pitch: -0.1, yaw: 1.2, n: [0, 1, 0], hands: 2 } }),
  strike: pose({ bob: -8, lean: 0.05, legA: [0.6, 0.6], legB: [-0.6, 0.5],
                 sc: { gx: 26, gy: 8, pitch: -0.06, yaw: 0, n: [0, 1, 0], hands: 1 } }),   // flung out at arm's length
  fire(f) { dust(f.x - 30, f.y, 8, 1.6); dust(f.x + 30, f.y, 8, 1.6); sfx.whoosh(true); },
  step(f, a, dt, inp) {
    if (a.phase !== 'active') return false;
    a.spinT = (a.spinT || 0) + dt;
    const held = inp.atkHeld || (a.fromC && inp.cHeld);
    if (held && a.t >= 0.36 && a.spinT < TORNADO.max) {       // still holding: round again (instead of the last spin)
      a.t -= TORNADO.turn;
      for (const k of [...a.hit]) if (/:[01]$/.test(k)) a.hit.delete(k);
      sfx.slash();
    }
    f.vx = approach(f.vx, (inp.dir || 0) * TORNADO.speed, 2600 * dt);   // steer it around (slower than running)
    if (!f.ground) f.vy = Math.min(f.vy, 260);                          // floats down slowly in the air
    if (Math.random() < dt * 30) dust(f.x + (Math.random() - 0.5) * 120, f.y, 1, 1.2);
    return false;
  } };

// Up J: WITH the scythe = HEAVEN'S HARVEST (below). Bare-handed it's still the Heaven Splitter uppercut.
COLBY_PUNCHES.upGround = COLBY_MOVES.upGround;
// REAPER'S ARC (up J holding the scythe - on the ground AND in the air): a fast overhead swipe of the scythe, from in
// front of him, up over his head and down behind. Built for JUGGLING: quick to come out, quick to end, and it pops them
// straight up just far enough to swipe them again. (Just his AIR up J now - on the ground it's the CORKSCREW KICK.)
// Scythe hits make them BLEED.
const ARC_HITS = (dmg, base, growth) => [
  { x: 64,  y: -92,  r: 40, dmg,           base, growth, angle: 84, from: 0,    to: 0.05 },   // rising in front
  { x: 30,  y: -138, r: 44, dmg: dmg + 1,  base, growth, angle: 88, from: 0.02, to: 0.08 },   // right over his head (sweet)
  { x: -18, y: -146, r: 44, dmg: dmg + 1,  base, growth, angle: 92, from: 0.04, to: 0.1 },
  { x: -60, y: -104, r: 38, dmg,           base, growth, angle: 96, from: 0.07, to: 0.12 },   // coming down behind
  { x: 20,  y: -66,  r: 30, dmg,           base, growth, angle: 86, from: 0,    to: 0.05 }];  // point blank
const ARC_SC_WIND = { gx: 18, gy: 14, pitch: -0.5, yaw: 0.1, n: [0, 0, -1], hands: 2 };     // blade low in front
const ARC_SC_STRIKE = { gx: -4, gy: -22, pitch: 2.8, yaw: 0.1, n: [0, 0, -1], hands: 2 };   // ...swept over his head and back
// UP J (ground) - CORKSCREW KICK: he flips upside down, feet to the sky, and drills STRAIGHT UP - four full turns. Anyone his
// feet catch is carried up on them, hit once a turn - and the fourth turn kicks them off the top. (His old up J, Reaper's
// Arc, is still his AIR up J. It's all kick: no scythe, so no bleed.)
const CORK_KICK = { wind: 0.08, time: 0.6, turns: 4, rise: [820, 480], steer: 150, endlag: 0.22, wide: 1.4,   // (wide: its hitboxes, 40% bigger)
                    hit: { dmg: 2, base: 60, growth: 0, angle: 90, noStop: true },
                    final: { dmg: 4, base: 340, growth: 3.0, angle: 86 } };
COLBY_MOVES.upGround = { name: 'Corkscrew Kick', startup: CORK_KICK.wind, active: CORK_KICK.time, endlag: CORK_KICK.endlag, landLag: 0.14, noClash: true, hitboxes: [],
  wind: pose({ lean: 0.9, bob: -22, legA: [0.7, 1.5], legB: [-0.5, 1.2], armA: [0.5, 0.1], armB: [0.2, 0.1] }),          // (hands going down to the floor)
  strike: pose({ lean: 0, bob: 0, legA: [0.06, 0.02], legB: [0.5, 1.5], armA: [1.15, 0.2], armB: [-1.15, -0.2], spin: Math.PI }),
  floatWhile: (f, a) => a.fx === 'spin',
  step(f, a, dt, inp) {
    const C = CORK_KICK, M = COLBY_CORKSCREW, sc = (f.look && f.look.scale) || 1;
    if (a.fx === undefined) { a.fx = 'wind'; a.phase = 'startup'; a.t = 0; a.carry = []; a.turn = -1;
      if (!f.ground) { a.noRise = !!f.corkAir; f.corkAir = true; } }   // (in the AIR: it only lifts him once a jump - after that he drills in place)
    if (a.fx === 'wind') {
      if (f.ground) f.vx = approach(f.vx, 0, FRICTION * dt);
      if (a.t < C.wind) return true;
      a.fx = 'spin'; a.phase = 'active'; a.t = 0; a.air = true; f.ground = false; f.onPlatform = null; f.y -= 2; f.vx = 0;
      dust(f.x, f.y, 14, 2); ring(f.x, f.y - 10); sfx.whoosh(true);
    }
    const held = t => fighters.includes(t) && t.respawnTimer <= 0 && !t.fkBurn && t.action && t.action.type === 'hitstun' && !t.action.crit && !t.action.impaled;
    if (a.fx === 'spin') {
      const u = clamp(a.t / C.time, 0, 1), ang = u * C.turns * Math.PI * 2, n = Math.min(C.turns - 1, Math.floor(u * C.turns));
      f.vy = a.noRise ? 90 : -lerp(C.rise[0], C.rise[1], u); f.vx = (inp.dir || 0) * C.steer;
      a.poseOverride = { ...M.strike, turnX: Math.cos(ang), raw: true };
      if (n !== a.turn) { a.turn = n; if (n) sfx.whoosh(false); }
      a.spinT = (a.spinT || 0) - dt;
      while (a.spinT <= 0) {                                        // (the wind he's winding up round himself)
        a.spinT += 0.014;
        const g = ang + a.spinT * 40, r = (34 + 16 * Math.abs(Math.sin(a.t * 19))) * sc;
        particles.push({ x: f.x + Math.cos(g) * r, y: f.y - 18 - 84 * sc * ((a.t * 7) % 1), vx: -Math.sin(g) * 260, vy: 160, life: 0.18, max: 0.18, size: 2, color: n % 2 ? '#ffffff' : '#bfe6ff', type: 'bit', grav: 0 });
      }
      a.ghostT = (a.ghostT || 0) - dt;
      if (a.ghostT <= 0) { a.ghostT = 0.05; ghosts.push({ fig: figureOf(f), life: 0.12, max: 0.12, color: '#bfe6ff' }); }
      if (u < 1) {
        for (const [dy, r] of [[-104, 40], [-66, 34]]) {
          fxHit(f, a, f.x, f.y + dy * sc, r * C.wide * sc, C.hit, f.face, 'turn' + n);
          if (f.action !== a) return true;                          // (perfect blocked, countered...)
        }
        for (const t of a.hitG['turn' + n]) if (held(t) && !a.carry.includes(t)) a.carry.push(t);
        a.carry = a.carry.filter(held);
        for (const t of a.carry) {                                  // CARRIED up on his feet
          t.x = lerp(t.x, f.x, Math.min(1, dt * 18)); t.y = lerp(t.y, f.y - 86 * sc, Math.min(1, dt * 24)); t.vx = f.vx; t.vy = f.vy; t.ground = false; t.onPlatform = null;
          t.action.dur = Math.max(t.action.dur, t.action.t + 0.2); t.action.locked = true;
        }
        return true;
      }
      for (const t of a.carry) if (held(t)) { t.action.locked = false; a.kicked = true; }   // THE FOURTH TURN: kicked off the top
      fxHit(f, a, f.x, f.y - 104 * sc, 46 * C.wide * sc, C.final, f.face, 'final');
      if (f.action !== a) return true;
      if (a.hitG.final.size) {
        burst(f.x, f.y - 110 * sc, ['#ffffff', '#bfe6ff'], 20, Math.PI / 2, 0.9, 620, { grav: 0 }); ring(f.x, f.y - 110 * sc);
        shake = Math.max(shake, 10); hitstop = Math.max(hitstop, 0.07);
      }
      a.fx = 'end'; a.phase = 'end'; a.t = 0; f.vy = -220;
    }
    if (a.fx === 'end') {                                           // (rolls back over onto his feet)
      const k = clamp(a.t / (C.endlag * 0.8), 0, 1);
      a.poseOverride = k < 1 ? { ...pose({ lean: 0.2 * (1 - k), bob: -6 * k, legA: [0.5, 1.3], legB: [0.2, 1.2], armA: [0.9, -0.8], armB: [-0.7, -0.6] }), spin: Math.PI * (1 + k), raw: true } : null;
      if (a.t >= C.endlag) f.action = null;
    }
    return true;
  } };
COLBY_MOVES.uair = { name: "Reaper's Arc", startup: 0.05, active: 0.12, endlag: 0.14, landLag: 0.08, sweep: true,
  hitboxes: ARC_HITS(6, 280, 3.2),
  wind: pose({ lean: 0.25, bob: -6, legA: [1.1, 1.8], legB: [0.4, 1.4], sc: ARC_SC_WIND }),
  strike: pose({ lean: -0.35, bob: -4, legA: [0.9, 1.6], legB: [0.2, 1.0], sc: ARC_SC_STRIKE }),
  fire() { sfx.slash(); },
  onHit(f, t) { if (gore) burst(t.x, t.y - 60, BLOOD, 5, -Math.PI / 2, 0.9, 360, { stain: true }); } };
const COLBY_REAPERS_ARC = COLBY_MOVES.uair;   // (kept for the TITLE SCREEN: Colby's pose there is still the Reaper's Arc slash)
// The CORKSCREW KICK is his SCYTHELESS up J now (ground and air - see bareMoves). With the scythe, up J is the REAPER'S
// ARC up slash again, on the ground and in the air.
const COLBY_CORKSCREW = COLBY_MOVES.upGround;
COLBY_MOVES.upGround = COLBY_REAPERS_ARC;

// ---------------- REAPER'S WARP (up K holding the scythe) - his recovery ----------------
// He hurls the scythe (aim it with the stick - no direction = straight up). Press K again while it's out = he
// TELEPORTS to it and catches it. Off the stage it doesn't need aiming: it flies straight for the top corner of the
// stage (just inside the edge), and stops right there if it can reach - warp to it and you're safe.
// It cuts anyone it passes through (bleed). If he never warps, it boomerangs back to his hand.
const WARP = { speed: 1400, range: 540, hover: 1.0, aimIn: 40, aimUp: 50,
               hit: { dmg: 6, base: 330, growth: 3.6, angle: 70 } };
COLBY_MOVES.upRanged = { name: "Reaper's Warp", startup: 0.12, active: 0.06, endlag: 0.16, landLag: 0.1, throwScythe: true,
  wind: pose({ lean: -0.35, bob: -8, legA: [0.8, 1.2], legB: [0.2, 0.8],
               sc: { gx: -6, gy: -18, pitch: 2.5, yaw: 0.2, n: [0, 0, 1], hands: 2 } }),        // reared back
  strike: pose({ lean: 0.15, bob: -4, legA: [0.5, 0.9], legB: [-0.2, 0.6], armA: [2.3, 0], armB: [2.0, -0.2] }),   // hurled
  step(f, a, dt, inp) {
    if (a.phase === 'startup') { a.aim = { x: inp.dir || 0, up: !!inp.up, down: !!inp.down }; if (!f.ground) f.vy = Math.min(f.vy, 100); }
    return false;
  },
  fire(f, mult, c, a) { throwWarpScythe(f, a.aim || {}); f.upSpecialUsed = true; if (!f.ground) f.vy = Math.min(f.vy, -150); } };
const offStage = f => f.x < STAGE.x || f.x > STAGE.x + STAGE.w || f.y > STAGE.y + 4;
function throwWarpScythe(f, aim) {
  const hx = f.x + f.face * 20, hy = f.y - 80;
  let dx, dy, dist = WARP.range;
  if (offStage(f)) {                                   // off the stage: straight for the top corner of the stage
    const ex = f.x < STAGE.x + STAGE.w / 2 ? STAGE.x + WARP.aimIn : STAGE.x + STAGE.w - WARP.aimIn;
    dx = ex - hx; dy = (STAGE.y - WARP.aimUp) - hy;
    dist = Math.min(WARP.range, Math.hypot(dx, dy));   // (stops right at the corner if it can reach it)
  } else {
    dx = aim.x || 0; dy = aim.up ? -1 : aim.down ? 1 : 0;
    if (!dx && !dy) dy = -1;                           // no direction: straight up
  }
  const L = Math.hypot(dx, dy) || 1, w = f.weapon || nativeWeapon(f) || 'scythe';
  equipWeapon(f, null);
  scythes.push({ owner: f, weapon: w, warp: true, x: hx, y: hy, vx: dx / L * WARP.speed, vy: dy / L * WARP.speed,
                 dir: Math.sign(dx) || f.face, ang: 0, state: 'fly', t: 0, flyT: Math.max(0.08, dist / WARP.speed), hit: new Set(), lostT: 0 });
  burst(hx, hy, ['#ffffff', '#cfd8e6', '#a87aff'], 12, Math.atan2(-dy, dx), 0.6, 420, { grav: 0 });
  sfx.whoosh(true);
}
// K again while the warp scythe is out: he vanishes and reappears holding it
function warpToScythe(f) {
  const i = scythes.findIndex(q => q.owner === f && q.warp && (q.state === 'fly' || q.state === 'hover'));
  if (i < 0) return false;
  const s = scythes[i];
  ghosts.push({ fig: figureOf(f), life: 0.3, max: 0.3, color: '#a87aff' });
  burst(f.x, f.y - 45, ['#a87aff', '#ffffff'], 16, 0, Math.PI, 420, { grav: 0 });
  scythes.splice(i, 1);
  f.x = s.x - f.face * 6; f.y = s.y + 44; f.vx = 0; f.vy = -260; f.ground = false; f.onPlatform = null;
  // (if that's inside the stage itself, he comes out standing on top of it)
  if (f.x > STAGE.x - f.w / 2 && f.x < STAGE.x + STAGE.w + f.w / 2 && f.y > STAGE.y && f.y < STAGE.y + STAGE.h + f.h) { f.y = STAGE.y; f.vy = 0; }
  equipWeapon(f, s.weapon || 'scythe');
  f.action = null; f.invuln = Math.max(f.invuln, 0.12); f.upSpecialUsed = true;
  burst(f.x, f.y - 60, ['#a87aff', '#ffffff', '#cfd8e6'], 22, 0, Math.PI, 520, { grav: 0 }); ring(f.x, f.y - 60);
  if (typeof playTeleport === 'function' && teleportBuf && soundOn && actx) playTeleport(); else sfx.whoosh(true);
  return true;
}

// ---------------- CHIDORI IMPALE (neutral J holding the scythe) ----------------
// (It was the Spartan Kick.) A crackling CHIDORI in his free hand, driven straight through them. If it lands clean,
// they're IMPALED on his arm. Pick a way with the stick (forward or back; nothing = forward): still skewered, he swings
// them up OVER HIS HEAD and slams them into the ground that side, then lays into them on the floor with a flurry of
// lightning SUPER KICKS, and backflips off them, landing nearby. (A shield, a dodge or a whiff = just the thrust.)
const SPARTAN = { pick: 0.4, lift: 0.34, R: 44, hop: 0.12, stomps: 6, stompEvery: 0.075, flip: 0.3, flipBack: 95,
                  stompDmg: 1.3, final: { dmg: 4, base: 380, growth: 5.2, angle: 80 } };
COLBY_MOVES.jab = { name: 'Chidori Impale', startup: 0.1, active: 0.09, endlag: 0.26, lunge: 300, lungeFriction: 0.5, chidori: true,
  hitboxes: [{ x: 78, y: -66, r: 30, dmg: 4, base: 320, growth: 2.4, angle: 28 },     // the Chidori, at the end of his arm
             { x: 46, y: -66, r: 30, dmg: 4, base: 320, growth: 2.4, angle: 28 }],
  wind: pose({ lean: -0.25, bob: -10, legA: [0.9, 0.9], legB: [-0.7, 0.4], armA: [-0.9, -0.4], armB: [0.5, -1.6] }),    // hand drawn back, crackling
  strike: pose({ lean: 0.5, bob: -6, legA: [-0.2, 0.6], legB: [-0.9, 0.3], armA: [1.6, 0], armB: [-0.9, -0.6] }),     // driven straight through
  fire(f) {
    sfx.whoosh(true); dust(f.x - f.face * 10, f.y, 6, 1.2);
    const fist = chidoriFist(f);
    burst(fist.x, fist.y, CHIDORI.colors, 14, f.face > 0 ? 0 : Math.PI, 0.6, 520, { grav: 0 });
    for (let k = 0; k < 4; k++) bolt(fist.x, fist.y, Math.random() * Math.PI * 2, 30 + Math.random() * 30, 0.1, CHIDORI.colors[k % 4]);
  },
  floatWhile(f, a) { return spartanOn(a); },
  onHit(f, t, a, h, clean) {
    if (!clean || a.caught || f.minion || !canBeGrabbed(f, t)) return;
    t.shielding = false; t.vx = t.vy = 0; t.face = -f.face;
    t.action = { type: 'whipped', t: 0, holder: f, spin: 0 };       // IMPALED on his arm (he moves them from here on)
    burst(t.x, t.y - 60, gore ? BLOOD : SWEAT, 18, f.face > 0 ? 0 : Math.PI, 0.8, 480, { stain: gore });
    for (let k = 0; k < 6; k++) bolt(t.x, t.y - 58, Math.random() * Math.PI * 2, 40 + Math.random() * 40, 0.14, CHIDORI.colors[k % 4]);
    a.caught = t; a.whipVictim = t; a.sp = { phase: 'pick', t0: a.t, D0: f.face, gy: f.y, surf: f.onPlatform || STAGE };
    hitstop = Math.max(hitstop, 0.1); shake = Math.max(shake, 8); sfx.grab();
    burst(t.x, t.y - 60, ['#ffffff', '#ffd23f'], 12, f.face > 0 ? 0 : Math.PI, 0.8, 360, { grav: 200 });
  },
  step(f, a, dt, inp) { return spartanOn(a) ? stepSpartan(f, a, dt, inp) : false; } };
const spartanOn = a => !!a.sp && a.sp.phase !== 'done';   // (caught someone, and the sequence isn't over)
function endSpartan(f, a) {
  if (a.sp) a.sp.phase = 'done';
  a.caught = null; a.whipVictim = null; a.poseOverride = null;
  a.phase = 'end'; a.t = 0; a.hit.add('spartan');
  f.vx = f.vy = 0;
}
function stepSpartan(f, a, dt, inp) {
  const S = a.sp, v = a.caught, T = a.t - S.t0, D0 = S.D0;
  if (S.phase !== 'flip') {                                      // (they got away / were KO'd: it's over)
    if (!v || !v.action || v.action.type !== 'whipped' || v.action.holder !== f || v.respawnTimer > 0) { endSpartan(f, a); return true; }
    v.vx = v.vy = 0;
  }
  const shY = S.gy - 84;
  // his Chidori arm pointing at angle phi (0 = straight out in front, PI/2 = straight up, PI = straight out behind),
  // with them IMPALED on it: [his pose, where they go]
  const onFoot = phi => {
    const fx = f.x + D0 * Math.cos(phi) * SPARTAN.R, fy = shY - Math.sin(phi) * SPARTAN.R;
    v.x = fx + D0 * Math.cos(phi) * 12; v.y = fy + 58;
    if (Math.random() < 0.5) bolt(fx, fy, Math.random() * Math.PI * 2, 24 + Math.random() * 24, 0.06, CHIDORI.colors[(Math.random() * 4) | 0]);
    return pose({ lean: -0.1 - 0.2 * Math.sin(phi), bob: -6, legA: [0.8, 0.6], legB: [-0.6, 0.2], armA: [Math.PI / 2 + phi, 0], armB: [-0.9, -0.6] });
  };
  if (S.phase === 'pick') {                                      // 1. stuck on his foot: which way?
    f.vx = 0; f.vy = 0; f.face = D0;
    a.poseOverride = onFoot(0); v.action.spin = -D0 * 0.35;      // (folded over his foot)
    if (inp.dir) S.dir = inp.dir;
    if (S.dir || T >= SPARTAN.pick) { S.dir = S.dir || D0; S.phase = 'lift'; S.t0 = a.t; sfx.whoosh(true); }
    return true;
  }
  if (S.phase === 'lift') {                                      // 2. swung up over his head... and SLAMMED down that side
    const k = clamp(T / SPARTAN.lift, 0, 1), back = S.dir !== D0;
    const phi = back ? Math.PI * easeInOut(k)                    // over the top to behind him
                     : Math.PI / 2 * Math.sin(Math.PI * k);      // up overhead and back down in front
    f.vx = 0; f.vy = 0;
    a.poseOverride = onFoot(phi);
    v.action.spin = (back ? D0 : -D0) * lerp(0.35, Math.PI / 2, k);
    if (k >= 1) {
      const s = S.surf, sx = clamp(f.x + S.dir * 72, s.x + 20, s.x + s.w - 20);
      v.x = sx; v.y = S.gy + 38; v.action.spin = S.dir * Math.PI / 2;     // flat on their back
      painfulSlam(v, sx, S.gy, 1, false);
      S.phase = 'stomp'; S.t0 = a.t; S.vx = sx; S.x0 = f.x; S.n = 0;
      f.face = S.dir;
    }
    return true;
  }
  if (S.phase === 'stomp') {                                     // 3. hops onto them and STOMPS away
    v.x = S.vx; v.y = S.gy + 38; v.action.spin = S.dir * Math.PI / 2;
    f.vx = 0; f.vy = 0; f.ground = false;
    if (T < SPARTAN.hop) {
      const k = T / SPARTAN.hop;
      f.x = lerp(S.x0, S.vx - S.dir * 8, k); f.y = S.gy - 16 - Math.sin(Math.PI * k) * 40;
      a.poseOverride = pose({ lean: 0.2, bob: -4, legA: [1.2, 1.6], legB: [0.6, 1.2], armA: [1.0, -1.4], armB: [0.6, -1.4] });
      return true;
    }
    f.x = S.vx - S.dir * 8; f.y = S.gy - 16;                      // standing on them
    const n = Math.floor((T - SPARTAN.hop) / SPARTAN.stompEvery);
    const up = ((T - SPARTAN.hop) / SPARTAN.stompEvery) % 1 < 0.5;   // knee up... STOMP
    const leg = n % 2 ? 'legB' : 'legA';
    a.poseOverride = { ...pose({ lean: 0.35, bob: -6, legA: [0.1, 0.05], legB: [-0.1, 0.05], armA: [1.3, -1.2], armB: [-0.9, -0.9],
                                 [leg]: up ? [1.3, 1.9] : [0.25, 0.05] }), raw: true };
    if (n > S.n - 1 && !up && S.n < SPARTAN.stomps) {
      S.n++;
      v.damage += SPARTAN.stompDmg; if (!v.transformed) v.ult = Math.min(ULT_MAX, (v.ult || 0) + SPARTAN.stompDmg);
      v.hitFlash = 0.06; v.squash = -0.3; shake = Math.max(shake, 6); hitstop = Math.max(hitstop, 0.03);
      dust(v.x + (Math.random() - 0.5) * 30, S.gy, 4, 1.2);
      burst(v.x, S.gy - 12, ['#ffffff', '#cdb79a'], 5, -Math.PI / 2, 1.2, 260, { grav: 600 });
      for (let k = 0; k < 3; k++) bolt(v.x + (Math.random() - 0.5) * 30, S.gy - 20, Math.random() * Math.PI * 2, 30 + Math.random() * 30, 0.1, CHIDORI.colors[k]);   // (lightning super kicks)
      sfx.hit(0.6);
    }
    if (S.n >= SPARTAN.stomps && !up) { S.phase = 'flip'; S.t0 = a.t; S.fx0 = f.x;
      // 4. ...and BACKFLIPS off them (they bounce up off the floor)
      a.caught = null; a.whipVictim = null; v.action = null; v.y = S.gy;
      knock(v, SPARTAN.final, S.dir, powerOf(f), v.x, S.gy - 20);
      if (v.action && v.action.type === 'hitstun' && !v.action.crit) v.action.dur += THROW_HITSTUN_BONUS;
      shake = Math.max(shake, 12); sfx.slam();
    }
    return true;
  }
  // 4. the backflip, landing nearby (back the way he came)
  const k = clamp(T / SPARTAN.flip, 0, 1);
  f.x = lerp(S.fx0, S.fx0 - S.dir * SPARTAN.flipBack, k); f.y = lerp(S.gy - 16, S.gy, k) - Math.sin(Math.PI * k) * 70;
  f.vx = 0; f.vy = 0; f.face = S.dir;
  a.poseOverride = { ...pose({ lean: 0, bob: -4, legA: [1.3, 2.0], legB: [1.0, 1.8], armA: [2.6, 0.2], armB: [2.4, 0.2], spin: -S.dir * Math.PI * 2 * k }), raw: true };
  if (k >= 1) { f.y = S.gy; f.ground = true; dust(f.x, S.gy, 8, 1.2); endSpartan(f, a); }
  return true;
}
const easeInOut = k => k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;

// ---------------- REAPER'S AETHER (up K holding the scythe) - his recovery, after Ike's Aether ----------------
// 1. He hurls the scythe straight UP, spinning - anyone right next to him as it leaves his hands is IMPALED on it and
//    carried up with it.
// 2. He TELEPORTS up to it and grabs it...
// 3. ...and comes SPINNING back down with the scythe whirling in front of him - whoever's impaled rides it down, and
//    anyone it touches on the way (on the ground or in mid-air) gets impaled too.
// 4. He hits the ground: they're SLAMMED into it (and a shockwave hits anyone close). No ground under him? He just
//    keeps going down - taking them off the bottom of the stage with him (a sacrifice KO, if he wants it)...
// ...but at ANY point, a Z VANISH (block in the air) cancels it: they drop off the blade and he blinks away.
// (While coming down he can still catch the ledge - which shakes them off.)
const AETHER = { throwAt: 0.07, riseTime: 0.24, height: 320, hang: 0.1, fall: 1500, drift: 220, catchR: 62, bladeR: 52,
                 grab:  { dmg: 4 },                                                   // impaled at the start
                 snag:  { dmg: 3 },                                                   // caught on the way down
                 slam:  { dmg: 8, base: 430, growth: 5.6, angle: 72 },                // driven into the ground
                 wave:  { dmg: 6, base: 360, growth: 4.6, angle: 60 },                // the landing shockwave
                 waveR: 150, endlag: 0.34, cd: 1.1, mash: 5 };   // (cd was 1.8 - too much; none at all was too spammable)   // (cd: seconds before he can use it again; mash: presses to struggle off the blade)
COLBY_MOVES.upRanged = { name: "Reaper's Aether", startup: 0.06, active: 9, endlag: AETHER.endlag, landLag: 0.2, aether: true, noClash: true, throwScythe: true,
  hitboxes: [],
  wind: pose({ lean: 0.1, bob: -14, legA: [0.9, 1.4], legB: [-0.5, 0.8], sc: { gx: 8, gy: 8, pitch: -0.4, yaw: 0.1, n: [0, 0, -1], hands: 2 } }),
  strike: pose({ lean: -0.2, bob: -4, legA: [0.4, 0.5], legB: [-0.3, 0.4], armA: [3.0, 0], armB: [2.8, 0] }),   // flung straight up
  floatWhile(f, a) { return !!a.ae && a.ae.phase !== 'fall'; },
  step(f, a, dt, inp) { return stepAether(f, a, dt, inp); } };
const aetherImpale = (f, a, t, dmg) => {
  if (a.ae.victims.includes(t) || !canBeGrabbed(f, t)) return;
  if (grabParried(f, t)) return;
  t.shielding = false; t.vx = t.vy = 0;
  t.action = { type: 'impaled', t: 0, holder: f, spin: 0 };
  a.ae.victims.push(t);
  const d0 = t.damage;
  t.damage += dmg * powerOf(f); if (!t.transformed) t.ult = Math.min(ULT_MAX, (t.ult || 0) + dmg);
  t.lastHitBy = f; t.lastHitAt = time; timeMeterHit(f, t, d0);   // (Colby's TIME meter - and it counts toward stealing an ULT)
  if (t.look && f.look && f.look.bleed) addBleed(t);
  t.hitFlash = 0.1; hitstop = Math.max(hitstop, 0.07); shake = Math.max(shake, 8);
  if (gore) burst(t.x, t.y - 55, BLOOD, 14, -Math.PI / 2, 1.1, 420, { stain: true });
  burst(t.x, t.y - 55, ['#ffffff', '#cfd8e6'], 8, 0, Math.PI, 380, { grav: 0 });
  sfx.cut(0.6); sfx.hit(0.6);
};
function aetherRelease(f, a, kick) {                          // they come off the blade (a Z vanish / the ledge)
  for (const v of a.ae.victims) {
    if (!v.action || v.action.type !== 'impaled' || v.action.holder !== f) continue;
    v.action = null;
    if (kick) knock(v, { dmg: 0, base: 260, growth: 0, angle: 80 }, f.face, 1, v.x, v.y - 40);
  }
  a.ae.victims = [];
}
function stepAether(f, a, dt, inp) {
  if (a.ae && a.ae.phase === 'done') return false;
  if (!a.ae) {
    a.ae = { phase: 'throw', victims: [], x0: f.x, y0: f.y, startedGround: f.ground };
    f.aetherCD = AETHER.cd;                                       // (not again straight away - it was far too spammable)
    if (!f.ground && f.upSpecialUsed) { a.ae.phase = 'hang'; a.ae.t0 = a.t; a.air = false; }   // already used this trip in the air: no more height - it just spins down
  }
  const A = a.ae, T = a.t, F = f.face;
  A.victims = A.victims.filter(v => v.action && v.action.type === 'impaled' && v.action.holder === f && v.respawnTimer <= 0);
  // Z VANISH CANCEL - any time once it's started, in the air
  if (A.phase !== 'throw' && !f.ground && inp.blockTap && f.airDodges > 0) {
    aetherRelease(f, a, true);
    if (a.aeScythe) { const i = scythes.indexOf(a.aeScythe); if (i >= 0) scythes.splice(i, 1); equipWeapon(f, a.aeScythe.weapon || 'scythe'); a.aeScythe = null; }
    f.upSpecialUsed = true;
    startDodge(f, inp.dir, inp.down, inp.up);
    return true;
  }
  if (A.phase === 'throw' || A.phase === 'rise') {
    f.vx = approach(f.vx, 0, FRICTION * dt); f.vy = Math.min(f.vy, 0) * 0.5;
    if (A.phase === 'throw' && T >= AETHER.throwAt) {          // 1. the scythe goes UP (spinning) - anyone close is impaled on it
      A.phase = 'rise'; A.t0 = T;
      const w = f.weapon || nativeWeapon(f) || 'scythe';
      equipWeapon(f, null);
      a.aeScythe = { owner: f, weapon: w, x: f.x + F * 10, y: f.y - 90, vx: 0, vy: 0, dir: F, ang: 0, state: 'aether', t: 0, hit: new Set(), lostT: 0 };
      scythes.push(a.aeScythe);
      if (!ubSweep(f, f.x + F * 18, f.y - 70, AETHER.catchR, 10 * powerOf(f), F, a, 'throw')) ubSweep(f, f.x + F * 10, f.y - 150, AETHER.catchR, 10 * powerOf(f), F, a, 'throw');
      for (const t of fighters) if (circleHitsFighter(f.x + F * 18, f.y - 70, AETHER.catchR, t) || circleHitsFighter(f.x + F * 10, f.y - 150, AETHER.catchR, t)) aetherImpale(f, a, t, AETHER.grab.dmg);
      sfx.whoosh(true); dust(f.x, f.y, 10, 1.6);
    }
    a.poseOverride = A.phase === 'throw' ? null : pose({ lean: -0.2, bob: -4, legA: [0.4, 0.5], legB: [-0.3, 0.4], armA: [3.0, 0], armB: [2.8, 0] });
    if (A.phase === 'rise') {
      const k = easeOut(clamp((T - A.t0) / AETHER.riseTime, 0, 1)), s = a.aeScythe;
      s.x = f.x + F * 10; s.y = f.y - 90 - (AETHER.height - 40) * k;
      A.victims.forEach((v, i) => { v.x = s.x + F * (8 + i * 10); v.y = s.y + 70; v.vx = v.vy = 0; v.action.spin = F * 0.5; });   // carried up on it
      ubSweep(f, s.x, s.y, AETHER.bladeR, 10 * powerOf(f), F, a, 'rise');
      for (const t of fighters) if (circleHitsFighter(s.x, s.y, AETHER.bladeR, t)) aetherImpale(f, a, t, AETHER.snag.dmg);   // (caught on the way up too)
      if (k >= 1) {                                             // 2. he TELEPORTS up to it and grabs it
        ghosts.push({ fig: figureOf(f), life: 0.3, max: 0.3, color: '#ffffff' });
        burst(f.x, f.y - 45, ['#ffffff', '#cfd8e6'], 14, 0, Math.PI, 420, { grav: 0 });
        f.x = s.x - F * 10; f.y = s.y + 80; f.vx = f.vy = 0; f.ground = false; f.onPlatform = null;
        const i = scythes.indexOf(s); if (i >= 0) scythes.splice(i, 1);
        equipWeapon(f, s.weapon); a.aeScythe = null;
        if (typeof playTeleport === 'function' && teleportBuf && soundOn && actx) playTeleport(); else sfx.vanish();
        A.phase = 'hang'; A.t0 = T; f.upSpecialUsed = true; a.air = false;
      }
    }
    return true;
  }
  // the scythe whirling in front of him (spinning end over end, in the screen plane)
  const spinPose = () => ({ ...pose({ lean: 0.25, bob: -2, legA: [1.2, 1.9], legB: [0.8, 1.6],
                                      sc: { gx: 14, gy: -4, pitch: -(T - A.t0) * 34, yaw: 0.1, n: [0, 0, 1], hands: 2 } }), raw: true });
  const bladeAt = () => ({ x: f.x + F * 34, y: f.y + 6 });
  const carry = () => A.victims.forEach((v, i) => { v.x = f.x + F * (30 + i * 12); v.y = f.y + 46; v.vx = v.vy = 0; v.action.spin = F * (Math.PI / 2 + (T - A.t0) * 10); });
  // THE WHIRLING SCYTHE is all round him - so it hits all round him, the whole time (it was only one spot in front of his
  // feet, and nothing at all at the top)
  const whirl = () => {
    const b = bladeAt();
    if (!ubSweep(f, b.x, b.y - 30, AETHER.bladeR, 10 * powerOf(f), F, a, 'spin')) ubSweep(f, f.x, f.y - 45, AETHER.bladeR, 10 * powerOf(f), F, a, 'spin');
    for (const t of fighters) if (t !== f && (circleHitsFighter(b.x, b.y - 30, AETHER.bladeR, t) || circleHitsFighter(f.x, f.y - 45, AETHER.bladeR, t))) aetherImpale(f, a, t, AETHER.snag.dmg);
  };
  if (A.phase === 'hang') {                                     // a heartbeat at the top, spinning up
    f.vx = 0; f.vy = 0;
    a.poseOverride = spinPose(); carry(); whirl();
    if (T - A.t0 >= AETHER.hang) { A.phase = 'fall'; A.t0 = T; sfx.whoosh(true); }
    return true;
  }
  // 3. SPINNING DOWN - drifting a little with the stick
  f.vy = AETHER.fall; f.vx = approach(f.vx, (inp.dir || 0) * AETHER.drift, 2000 * dt);
  a.poseOverride = spinPose(); carry();
  a.ghostT = (a.ghostT || 0) - dt;
  if (a.ghostT <= 0) { a.ghostT = 0.03; ghosts.push({ fig: figureOf(f), life: 0.14, max: 0.14, color: '#cfd8e6' }); }
  whirl();                                                      // anyone it touches
  if (f.ground) {                                               // 4. SLAMMED into the ground
    const gy = f.y, cx = f.x + F * 30;
    for (const v of A.victims) {
      v.action = null; v.x = cx; v.y = gy;
      painfulSlam(v, cx, gy, 1, true);
      knock(v, { ...AETHER.slam }, F, powerOf(f), cx, gy - 30);
      if (v.action && v.action.type === 'hitstun' && !v.action.crit) v.action.dur += THROW_HITSTUN_BONUS;
    }
    ubSweep(f, cx, gy - 20, AETHER.waveR, AETHER.wave.dmg * powerOf(f), F, {}, 'w');
    for (const o of fighters) {                                 // the shockwave hits anyone close
      if (A.victims.includes(o) || !canBeGrabbed(f, o) || !circleHitsFighter(cx, gy - 20, AETHER.waveR, o)) continue;
      applyHit(o, { ...AETHER.wave }, Math.sign(o.x - cx) || F, powerOf(f), o.x, o.y - 30, { fighter: f });
    }
    A.victims = [];
    impactFrame = Math.max(impactFrame, 0.1); impactAt = { x: cx, y: gy - 20, ang: Math.PI / 2, all: false, focus: true, invert: true };
    hitstop = Math.max(hitstop, 0.16); shake = Math.max(shake, 22); camPunch = 1;
    dust(cx, gy, 26, 3); ring(cx, gy - 10); ring(cx, gy - 30);
    burst(cx, gy - 6, ['#ffffff', '#cfd8e6', '#cdb79a'], 20, Math.PI / 2, 1.2, 600, { grav: 900 });
    cracks.push({ x: cx, y: gy, life: 3, max: 3, seed: Math.random() * 1000, size: 1.5 });
    sfx.slam(); sfx.cut(0.8);
    a.phase = 'end'; a.t = 0; a.ae.phase = 'done'; f.vx = 0;
    a.poseOverride = pose({ lean: 0.6, bob: -20, legA: [1.0, 1.5], legB: [-0.6, 0.9], sc: { gx: 20, gy: 24, pitch: -1.4, yaw: 0.1, n: [0, 0, 1], hands: 2 } });   // blade buried in the floor
    return false;
  }
  return true;
}

// ---------------- SCYTHE AIRS ----------------
// (the old kicks stay as his bare-handed forward / back airs)
COLBY_PUNCHES.fair = COLBY_MOVES.fair;
COLBY_PUNCHES.bair = COLBY_MOVES.bair;
// Forward air: REAPER SOMERSAULT - a front flip with the scythe locked out in both hands, so the blade carves a
// full circle round him (like his running attack, the Reaper Wheel). 2 hits: a cut, then a launching cut.
COLBY_MOVES.fair = { name: 'Reaper Somersault', startup: 0.07, active: 0.26, endlag: 0.18, landLag: 0.12, flip: true,
  hitboxes: [{ x: 16, y: -52, r: 64, dmg: 4, base: 160, growth: 0, angle: 65, from: 0, to: 0.13, group: 0 },
             { x: 20, y: -52, r: 68, dmg: 7, base: 410, growth: 5.4, angle: 40, from: 0.13, to: 0.26, group: 1 }],
  wind: pose({ lean: 0.5, bob: -6, legA: [1.0, 1.6], legB: [0.4, 1.2], sc: { gx: 12, gy: 8, pitch: 0.35, yaw: 0.1, n: [0, 0, 1], hands: 2 } }),
  strike: pose({ lean: 0.35, bob: -4, legA: [1.5, 2.3], legB: [1.1, 2.1], sc: { gx: 16, gy: 2, pitch: 0.2, yaw: 0.1, n: [0, 0, 1], hands: 2 } }),
  fire() { sfx.slash(); } };
// Back air: REAPER BACKFLIP - the same, flipping BACKWARDS, the blade sweeping round behind him
COLBY_MOVES.bair = { name: 'Reaper Backflip', startup: 0.08, active: 0.26, endlag: 0.2, landLag: 0.12, flip: true, flipDir: -1,
  hitboxes: [{ x: -16, y: -52, r: 64, dmg: 4, base: 160, growth: 0, angle: 115, from: 0, to: 0.13, group: 0 },
             { x: -22, y: -52, r: 68, dmg: 8, base: 430, growth: 5.8, angle: 145, from: 0.13, to: 0.26, group: 1 }],
  wind: pose({ lean: -0.3, bob: -6, legA: [1.0, 1.6], legB: [0.4, 1.2], sc: { gx: 12, gy: 8, pitch: 0.35, yaw: 0.1, n: [0, 0, -1], hands: 2 } }),
  strike: pose({ lean: -0.2, bob: -4, legA: [1.5, 2.3], legB: [1.1, 2.1], sc: { gx: 16, gy: 2, pitch: 0.2, yaw: 0.1, n: [0, 0, -1], hands: 2 } }),
  fire() { sfx.slash(); } };
// Down air: REAPER'S UNDERCUT - he hops up and sweeps the scythe in a big arc right UNDERNEATH himself, from in front,
// down under his feet, round to behind. Right under him it SPIKES; the front and back of the arc knock them away.
COLBY_MOVES.dair = { name: "Reaper's Undercut", startup: 0.08, active: 0.2, endlag: 0.2, landLag: 0.16, sweep: true, spike: true,
  hitboxes: [{ x: 74,  y: -14, r: 42, dmg: 7, base: 380, growth: 5,   angle: 30,  from: 0,    to: 0.07 },                // in front, low
             { x: 14,  y: 32,  r: 48, dmg: 9, base: 420, growth: 5.6, angle: -82, from: 0.05, to: 0.14, sweet: true },   // right under him: SPIKE
             { x: -62, y: -6,  r: 42, dmg: 7, base: 380, growth: 5,   angle: 150, from: 0.12, to: 0.2 }],                // behind, low
  wind: pose({ lean: -0.3, bob: 6, legA: [1.3, 2.2], legB: [1.0, 2.0], sc: { gx: 14, gy: -6, pitch: 0.4, yaw: 0.1, n: [0, 0, 1], hands: 2 } }),
  strike: pose({ lean: 0.1, bob: 8, legA: [1.6, 2.5], legB: [1.3, 2.3], sc: { gx: -10, gy: 20, pitch: -2.8, yaw: 0.1, n: [0, 0, 1], hands: 2 } }),   // legs tucked up out of its way
  fire(f) { if (!f.ground) f.vy = Math.min(f.vy, -480); sfx.slash(); },   // (the hop)
  onHit(f, t, a, h, clean) { if (h.sweet && clean) { shake = Math.max(shake, 12); ring(t.x, t.y - 20); if (gore) burst(t.x, t.y - 40, BLOOD, 12, -Math.PI / 2, 0.9, 480, { stain: true }); } } };

// ---------------- BARE-HANDED AIRS ----------------
// Neutral air (J) = the SPLIT KICK SPIN; the spinning backfist moves to neutral K in the air
{ const sb = COLBY_PUNCHES.nair; COLBY_PUNCHES.nair = COLBY_PUNCHES.nairR; COLBY_PUNCHES.nairR = sb; }
// Up air: DRAGON BICYCLE (Liu Kang) - he kicks upward, legs pedalling like a bicycle, RISING as he goes - and whoever
// he's kicking rises right along with him, held on top of his feet, until the last kick launches them off.
const BICYCLE = { rise: 420, kicks: 6, every: 0.06 };
COLBY_PUNCHES.uair = { name: 'Dragon Bicycle', startup: 0.06, active: BICYCLE.kicks * BICYCLE.every + 0.08, endlag: 0.18, landLag: 0.12,
  hitboxes: [...Array.from({ length: BICYCLE.kicks }, (_, k) => ({ x: 12, y: -110, r: 34, dmg: 1.6, base: 120, growth: 0, angle: 88,
                                                                  from: k * BICYCLE.every, to: k * BICYCLE.every + 0.04, group: k })),
             { x: 10, y: -118, r: 38, dmg: 6, base: 430, growth: 5, angle: 86, from: BICYCLE.kicks * BICYCLE.every, to: BICYCLE.kicks * BICYCLE.every + 0.08, group: BICYCLE.kicks }],
  wind: pose({ lean: -0.2, legA: [1.0, 2.1], legB: [0.5, 1.8], armA: [-0.6, 0], armB: [-1.0, 0] }),
  strike: pose({ lean: -0.55, legA: [2.9, 0.05], legB: [1.3, 2.0], armA: [-1.4, 0.3], armB: [-1.9, 0] }),
  // He flips UPSIDE DOWN (head down, legs up in the air) and pedals his legs straight up overhead, then rolls back
  // upright. (Upside down = spin PI around his hips, so a leg pointing "down" in the pose points UP on screen.)
  step(f, a, dt) {
    const m = a.move, flip = -f.face;                         // a backflip into it
    const legsUp = (A, B) => ({ ...pose({ lean: 0, bob: 14, spin: flip * Math.PI, legA: A, legB: B, armA: [2.3, 0.1], armB: [-2.3, -0.1] }), raw: true });
    if (a.phase === 'startup') {                              // tipping over backwards...
      const k = Math.min(1, a.t / m.startup);
      a.poseOverride = { ...pose({ lean: 0, bob: 8 * k, spin: flip * Math.PI * k, legA: [-0.5, 1.4], legB: [-0.2, 1.0], armA: [2.0, 0.2], armB: [-2.0, -0.2] }), raw: true };
      return false;
    }
    if (a.phase !== 'active') {                               // ...and rolling the rest of the way round, back on his feet
      const k = Math.min(1, a.t / m.endlag);
      a.poseOverride = { ...pose({ lean: 0, bob: 14 * (1 - k), spin: flip * Math.PI * (1 + k), legA: [-0.6, 1.5], legB: [-0.3, 1.1], armA: [2.0, 0.2], armB: [-2.0, -0.2] }), raw: true };
      return false;
    }
    if (a.t < BICYCLE.kicks * BICYCLE.every) {
      f.vy = -BICYCLE.rise;                                   // rising...
      const alt = Math.floor(a.t / (BICYCLE.every / 2)) % 2;  // ...legs pedalling up in the air
      const straight = [-0.12, 0.05], tucked = [-0.95, 1.7];
      a.poseOverride = alt ? legsUp(straight, tucked) : legsUp(tucked, straight);   // (raw: snaps, too fast to blend)
      for (const t of a.drag || []) {                          // ...carrying them up with him, on top of his feet
        if (!t.action || t.action.type !== 'hitstun' || t.respawnTimer > 0) continue;
        t.x = lerp(t.x, f.x + f.face * 8, 0.3); t.y = f.y - 112; t.vx = f.vx; t.vy = f.vy;
      }
      if (Math.random() < dt * 40) burst(f.x + f.face * 8, f.y - 112, ['#ffffff', '#ffd23f'], 1, -Math.PI / 2, 0.8, 200, { grav: 0 });
    } else a.poseOverride = legsUp([-0.05, 0.02], [-0.05, 0.02]);   // the last kick: both legs straight up
    return false;
  },
  onHit(f, t, a, h) { if (h.group < BICYCLE.kicks) (a.drag || (a.drag = new Set())).add(t); } };
// Down air: DOUBLE KNEE DROP - knees tucked and driven straight down, he DROPS like a rock. Catch them right at the
// start = a SPIKE with a crack of lightning; landing on the floor sends out a little shockwave.
// Down air (bare-handed, new): METEOR PUNCH (Mario's forward air, but huge) - he winds a fist way up behind his back,
// swings it over the top and hammers it straight DOWN in front of him. The middle of the swing SPIKES (lightning
// crackles off it); the start and end of the swing just knock them away.
COLBY_PUNCHES.dair = { name: 'Meteor Punch', startup: 0.15, active: 0.13, endlag: 0.24, landLag: 0.2, spike: true, impactOnHit: true, electric: true,
  hitboxes: [{ x: 34, y: -76, r: 28, dmg: 8, base: 330, growth: 5, angle: 60, from: 0, to: 0.03, group: 0 },                        // early: over the top
             { x: 42, y: -36, r: 36, dmg: 14, base: 480, growth: 7.4, angle: -82, from: 0.03, to: 0.09, group: 0, sweet: true },   // SWEET SPOT: the spike
             { x: 30, y: -2, r: 28, dmg: 8, base: 310, growth: 4.6, angle: 45, from: 0.09, to: 0.13, group: 0 }],                  // late
  wind: pose({ lean: -0.3, armA: [-2.5, -0.5], armB: [0.6, -1.6], legA: [0.8, 1.5], legB: [0.3, 1.2] }),          // fist cocked way up behind his back
  strike: pose({ lean: 0.4, armA: [1.6, 0.05], armB: [-0.6, -1.0], legA: [0.75, 1.4], legB: [0.25, 1.1] }),       // swings over the top...
  strike2: pose({ lean: 0.6, armA: [0.3, 0.02], armB: [-0.9, -0.8], legA: [0.7, 1.3], legB: [0.2, 1.0] }), strike2At: 0.04,   // ...and straight DOWN
  fire() { sfx.whoosh(true); },
  onHit(f, t, a, h, clean) {
    if (!h.sweet || !clean) return;                           // METEOR: lightning off the fist, a big freeze
    for (let k = 0; k < 6; k++) bolt(t.x, t.y - 30, Math.random() * Math.PI * 2, 40 + Math.random() * 50, 0.14, k % 2 ? '#ffffff' : '#7fd8ff');
    impactFrame = Math.max(impactFrame, 0.08); impactAt = { x: t.x, y: t.y - 40, ang: -Math.PI / 2, all: false, focus: true };
    hitstop = Math.max(hitstop, 0.16); shake = Math.max(shake, 18); sfx.clash(true);
    painTexts.push({ x: t.x, y: t.y - 130, t: 0.6, max: 0.6, text: 'METEOR!', big: true });
  } };
// (his previous bare-handed down air - DOUBLE KNEE DROP - kept here, not used)
COLBY_PUNCHES.kneeDrop = { name: 'Double Knee Drop', startup: 0.1, active: 0.5, endlag: 0.16, landLag: 0.2, fastFall: true, slamLand: true,
  hitboxes: [{ x: 16, y: 4,  r: 30, dmg: 11, base: 470, growth: 6, angle: -84, from: 0, to: 0.1, sweet: true },   // the knees: SPIKE
             { x: 16, y: -14, r: 28, dmg: 8, base: 360, growth: 5, angle: -60, from: 0.1, to: 0.5 }],
  wind: pose({ lean: 0.1, bob: -6, legA: [1.7, 2.75], legB: [1.55, 2.7], armA: [0.55, -0.15], armB: [0.4, -0.2] }),   // knees pulled up
  strike: pose({ lean: -0.35, bob: -6, spin: 0, legA: [1.4, 2.6], legB: [1.2, 2.5], armA: [0.55, -0.15], armB: [0.4, -0.2] }),
  fire(f) { if (!f.ground) { f.vy = 1500; f.vx *= 0.4; } sfx.whoosh(true); },
  step(f, a, dt) {
    if (a.phase === 'active') {
      a.poseOverride = pose({ lean: -0.35, bob: -6, spin: f.face * 0.9, legA: [1.4, 2.6], legB: [1.2, 2.5], armA: [0.55, -0.15], armB: [0.4, -0.2] });
      if (!f.ground) f.vy = Math.max(f.vy, 1300);              // keeps dropping
      a.ghostT = (a.ghostT || 0) - dt;
      if (a.ghostT <= 0) { a.ghostT = 0.03; ghosts.push({ fig: figureOf(f), life: 0.12, max: 0.12, color: '#7fd8ff' }); }
    } else a.poseOverride = null;
    return false;
  },
  onHit(f, t, a, h, clean) {
    if (!h.sweet || !clean) return;                           // SPIKED: a crack of lightning off the knees
    for (let k = 0; k < 6; k++) bolt(t.x, t.y - 30, Math.random() * Math.PI * 2, 40 + Math.random() * 50, 0.14, k % 2 ? '#ffffff' : '#7fd8ff');
    impactFrame = Math.max(impactFrame, 0.07); impactAt = { x: t.x, y: t.y - 30, ang: -Math.PI / 2, all: false, focus: true };
    hitstop = Math.max(hitstop, 0.14); shake = Math.max(shake, 16); sfx.clash(true);
  } };

// ---------------- THUNDER BOLT (bare-handed side J) - after Ness's PK Thunder ----------------
// Out instantly: a ball of lightning shoots out ahead of him with a crackling tail, and while it's out he STEERS it
// with the stick (any direction - it turns fast) while he stands there concentrating. It hits once and bursts.
// Press attack / block again (or wait) to let it go. Faster and snappier to steer than Ness's, for this game's speed.
const THUNDER_BOLT = { speed: 1300, turn: 17, life: 2.3, r: 16, tail: 18,       // (BUFFED: turns nearly twice as fast, lasts longer - it can chase people down far away)
                       hit: { dmg: 8, base: 380, growth: 4.6, angle: 40 } };
const COLBY_THUNDER_BOLT = COLBY_PUNCHES.sideGround = { name: 'Thunder Bolt', startup: 0.03, active: 9, endlag: 0.22, landLag: 0.1, noClash: true, hitboxes: [],
  wind: pose({ lean: -0.1, bob: -6, legA: [0.7, 0.6], legB: [-0.6, 0.3], armA: [1.2, -0.6], armB: [2.4, -1.5] }),
  strike: pose({ lean: 0.15, bob: -8, legA: [0.8, 0.7], legB: [-0.7, 0.3], armA: [1.6, -0.1], armB: [2.5, -1.7] }),   // hand thrust out, the other at his temple
  fire(f, mult, c, a) {
    const up = !!(a && a.move && a.move.boltUp), ang = up ? -Math.PI / 2 : f.face > 0 ? 0 : Math.PI;   // (UP J: it starts off straight up)
    const s = { owner: f, x: f.x + f.face * (up ? 12 : 40), y: f.y - (up ? 112 : 66), vx: Math.cos(ang) * THUNDER_BOLT.speed, vy: Math.sin(ang) * THUNDER_BOLT.speed, r: THUNDER_BOLT.r, ...THUNDER_BOLT.hit,
                mult: powerOf(f), life: THUNDER_BOLT.life, kind: 'orb', color: '#7fd8ff', hit: new Set(), pierce: false, trail: [], grav: 0,
                steer: true, ang, trailLen: THUNDER_BOLT.tail, electric: true };
    if (up && f.char === 'COLBY') s.selfHit = true;              // (UP J: steer it back into himself = the THUNDER HEADBUTT)
    projectiles.push(s); a.bolt = s;
    burst(s.x, s.y, ['#ffffff', '#7fd8ff'], 12, f.face > 0 ? 0 : Math.PI, 0.6, 420, { grav: 0 });
    sfx.blast(); sfx.vanish(0.5);
  },
  step(f, a, dt, inp) {
    if (a.phase !== 'active') return false;
    if (a.move.boltUp && f.char === 'COLBY') {                  // (UP J: HELD exactly where he fired it while he concentrates)
      if (a.holdX === undefined) { a.holdX = f.x; a.holdY = f.y; }
      f.x = a.holdX; f.y = a.holdY; f.vx = 0; f.vy = 0;
    } else { f.vx = approach(f.vx, 0, FRICTION * dt); if (!f.ground) f.vy = Math.min(f.vy, 120); }
    const alive = a.bolt && projectiles.includes(a.bolt);
    if (!alive || (a.t > 0.12 && (inp.atkTap || inp.blockTap))) {     // it's gone (hit something / ran out) - or he lets it go
      if (alive) { a.bolt.steer = false; a.bolt.life = Math.min(a.bolt.life, 0.25); }
      a.phase = 'end'; a.t = 0;
      return true;
    }
    if (Math.random() < dt * 20) bolt(f.x + f.face * 30, f.y - 70, Math.random() * Math.PI * 2, 24, 0.06, '#7fd8ff');   // crackling round his hand
    return true;
  } };

// INFERNO AXE KICK (bare-handed down J, hold to charge): the same axe kick - but flames gather round his foot while
// he charges (and it charges a good bit faster than other moves), and the heel coming down EXPLODES into a big
// shockwave of fire that hits everyone close by (bigger the longer it charged). Fully charged: LIGHTNING strikes
// everyone caught in it too, for extra damage.
const INFERNO_KICK = { chargeRate: 1.8, r0: 165, rCharge: 90, wave: { dmg: 8, base: 380, growth: 5, angle: 68 }, boltDmg: 7 };
COLBY_PUNCHES.downGround = { ...COLBY_MOVES.downGround, name: 'Inferno Axe Kick', chargeRate: INFERNO_KICK.chargeRate,
  hitboxes: COLBY_MOVES.downGround.hitboxes.map(h => ({ ...h })),
  step(f, a, dt) {
    const foot = { x: f.x + f.face * 14, y: f.y - 118 };          // (his heel, raised high over his head)
    if (a.phase === 'charge') {                                   // flames gathering round his foot, more and more
      const c = clamp(a.charge / MAX_CHARGE, 0, 1);
      if (Math.random() < dt * (40 + 120 * c)) burst(foot.x + (Math.random() - 0.5) * 24, foot.y + (Math.random() - 0.5) * 24, FIRE, 1, Math.PI / 2, 0.6, 90 + 220 * c, { grav: -300 });
      if (Math.random() < dt * (12 + 40 * c)) {                    // ...pulled in toward it
        const ang = Math.random() * Math.PI * 2, d = 40 + 30 * c;
        particles.push({ x: foot.x + Math.cos(ang) * d, y: foot.y + Math.sin(ang) * d, vx: -Math.cos(ang) * d * 6, vy: -Math.sin(ang) * d * 6,
                         life: 0.16, max: 0.16, size: 2, color: FIRE[(Math.random() * FIRE.length) | 0], type: 'bit', grav: 0 });
      }
      if (c >= 1 && !a.infFull) { a.infFull = true; ring(foot.x, foot.y); burst(foot.x, foot.y, FIRE, 26, 0, Math.PI, 420, { grav: -200 }); sfx.parry(); }
    }
    if (a.phase === 'active' && !a.infBoom && a.t >= 0.04) {      // THE HEEL COMES DOWN: a shockwave of fire
      a.infBoom = true;
      const cf = a.cfrac || 0, R = INFERNO_KICK.r0 + INFERNO_KICK.rCharge * cf, cx = f.x + f.face * 22, gy = f.y;   // (centred near him: it reaches behind him too)
      const full = cf >= 0.97;
      ubSweep(f, cx, gy - 30, R, INFERNO_KICK.wave.dmg * a.mult * powerOf(f), f.face, {}, 'w');
      for (const t of fighters) {
        if (t === f || allies(f, t) || t.respawnTimer > 0 || t.dead || t.poofT > 0) continue;
        if (!circleHitsFighter(cx, gy - 30, R, t)) continue;
        if (full) {                                               // FULL CHARGE: lightning strikes them too
          lightningStrike(t);
          if (!t.shielding && !isIntangible(t)) { t.damage += INFERNO_KICK.boltDmg * powerOf(f); if (!t.transformed) t.ult = Math.min(ULT_MAX, (t.ult || 0) + INFERNO_KICK.boltDmg); }
        }
        if (a.hit.has(fighters.indexOf(t) + ':0')) continue;      // (the heel itself already got them)
        if (applyHit(t, { ...INFERNO_KICK.wave }, Math.sign(t.x - cx) || f.face, a.mult * powerOf(f), t.x, t.y - 30, { fighter: f })) a.hit.add(fighters.indexOf(t) + ':0');
      }
      for (let k = -3; k <= 3; k++) burst(cx + k * R * 0.28, gy - 6, FIRE, 8 + Math.round(10 * cf), Math.PI / 2, 0.5, 380 + 380 * cf, { grav: -250 });
      ring(cx, gy - 10); if (cf > 0.4) ring(cx, gy - 34);
      dust(cx, gy, 16 + Math.round(16 * cf), 2 + cf);
      cracks.push({ x: cx, y: gy, life: 3, max: 3, seed: Math.random() * 1000, size: 1 + cf });
      shake = Math.max(shake, 10 + 16 * cf); impactFrame = Math.max(impactFrame, 0.05 + 0.07 * cf);
      impactAt = { x: cx, y: gy - 20, ang: Math.PI / 2, all: full, focus: true, fire: true };
      sfx.slam(); if (full) { sfx.huge(); lightningStrikeAt(cx, gy); }
    }
    return false;
  } };
// a bolt from the sky onto a spot (for show)
function lightningStrikeAt(x, gy) {
  for (const col of ['#7fd8ff', '#ffffff']) {
    let cx = x + (Math.random() - 0.5) * 40, cy = gy - 900;
    for (let k = 0; k < 6; k++) { const nx = k === 5 ? x : x + (Math.random() - 0.5) * 70, ny = cy + 150; bolt(cx, cy, Math.atan2(-(ny - cy), nx - cx), Math.hypot(nx - cx, ny - cy), 0.3, col); cx = nx; cy = ny; }
  }
}

// DASH CHOKESLAM (bare-handed down K, until his TIME meter is full - then it's Time Stop): he RUSHES at them, grabs
// them by the throat, leaps up into the air with them held up high... and comes crashing down, driving them into
// the floor - a big shockwave that hits everyone near the landing too. Misses = wide open.
const CHOKE = { dash: 0.3, speed: 1350, grabR: 54, rise: 0.3, height: 250, hang: 0.08, fall: 2600, aoe: 170,
                held: { dmg: 13, base: 470, growth: 6.4, angle: 76 },   // the one he chokeslams
                near: { dmg: 8,  base: 380, growth: 5,   angle: 60 },   // everyone else in the shockwave
                drop: { dmg: 4,  base: 260, growth: 2,   angle: 80 } }; // never reached the floor (off stage): lets go
COLBY_PUNCHES.dashChoke = { name: 'Dash Chokeslam', startup: 0.1, active: 1.6, endlag: 0.34, landLag: 0.2, noClash: true, hitboxes: [],
  wind: pose({ bob: -14, lean: 0.5, legA: [1.0, 1.2], legB: [-0.7, 0.5], armA: [0.4, -1.8], armB: [0.2, -1.8] }),
  strike: pose({ bob: -10, lean: 0.75, legA: [1.1, 0.6], legB: [-1.1, 0.2], armA: [1.6, 0], armB: [-1.0, -0.6] }),
  floatWhile(f, a) { return !!a.held; },
  step(f, a, dt, inp) { return stepDashChoke(f, a, dt, inp); } };
function stepDashChoke(f, a, dt, inp) {
  if (a.phase !== 'active') return false;
  if (!a.aimed) {                                                // rushes at whoever's closest (or the way you're holding)
    a.aimed = true;
    const foe = nearestFoe(f);
    if (inp && inp.dir) f.face = inp.dir;
    else if (foe && Math.abs(foe.x - f.x) < 700) f.face = Math.sign(foe.x - f.x) || f.face;
  }
  const F = f.face, v = a.held;
  if (v && (!v.action || v.action.type !== 'whipped' || v.action.holder !== f || v.respawnTimer > 0)) { a.held = null; a.whipVictim = null; }
  if (!a.held) {
    if (a.lift) { a.phase = 'end'; a.t = 0; return true; }      // (lost them mid-air)
    if (a.t < CHOKE.dash) {                                      // 1. THE RUSH
      f.vx = F * CHOKE.speed; if (!f.ground) f.vy = Math.min(f.vy, 120);
      const s = Math.sin(a.t * 30);
      a.poseOverride = pose({ lean: 0.8, bob: -8, legA: [s * 1.1, 0.5], legB: [-s * 1.1, 0.5], armA: [1.6, 0], armB: [-1.6, -0.3] });   // hand out for their throat
      a.ghostT = (a.ghostT || 0) - dt;
      if (a.ghostT <= 0) { a.ghostT = 0.03; ghosts.push({ fig: figureOf(f), life: 0.16, max: 0.16, color: '#a87aff' }); }
      const gx = f.x + F * 34, gy = f.y - 74;
      ubSweep(f, gx, gy, CHOKE.grabR, 8 * powerOf(f), F, a, 'grab');
      for (const t of fighters) {
        if (!canBeGrabbed(f, t) || !circleHitsFighter(gx, gy, CHOKE.grabR, t)) continue;
        if (grabParried(f, t, gx, gy)) return true;
        t.shielding = false; t.vx = t.vy = 0; t.face = -F;
        t.action = { type: 'whipped', t: 0, holder: f, spin: 0 };
        a.held = t; a.whipVictim = t;
        f.vx = 0; sfx.grab(); hitstop = Math.max(hitstop, 0.08); shake = Math.max(shake, 8);
        burst(gx, gy, ['#ffffff', '#a87aff'], 12, 0, Math.PI, 340, { grav: 200 });
        break;
      }
      if (!a.held) return true;
    } else {                                                     // grabbed nobody: skids to a stop, wide open
      f.vx *= 0.3; a.phase = 'end'; a.t = 0; a.poseOverride = null;
      return true;
    }
  }
  const t = a.held;
  if (!a.lift) {
    a.lift = { t0: a.t, x: f.x, y0: f.y }; f.ground = false; f.y -= 2; dust(f.x, f.y, 14, 2); ring(f.x, f.y); sfx.whoosh(true);
    a.air = false;                                               // (he handles his own landing - the chokeslam)
  }
  const T = a.t - a.lift.t0;
  const hold = (dx, dy, spin) => { t.vx = t.vy = 0; t.x = f.x + F * dx; t.y = f.y + dy; t.action.spin = spin; t.face = -F; };
  const throat = (dx, dy) => [dx, dy - 82];                      // their throat, in his coordinates (where his hands lock on)
  if (T < CHOKE.rise) {                                          // 2. UP into the air with them, held up by the throat
    const k = easeOut(T / CHOKE.rise), dy = -34 * k;
    f.vx = 0; f.vy = 0; f.y = a.lift.y0 - 2 - CHOKE.height * k;
    hold(28, dy, 0);
    a.poseOverride = pose({ lean: -0.15, bob: -4, legA: [0.9, 1.4], legB: [0.3, 1.0], grip: throat(28, dy) });   // hoisting them up by the neck
    return true;
  }
  if (T < CHOKE.rise + CHOKE.hang) {                             // hangs at the top for a heartbeat, holding them up high
    f.vx = 0; f.vy = 0;
    hold(28, -34, 0);
    a.poseOverride = pose({ lean: -0.25, bob: -2, legA: [0.8, 1.3], legB: [0.2, 0.9], grip: throat(28, -34) });
    return true;
  }
  // 3. CRASHES down, driving them into the floor ahead of him (tipping over onto their back on the way)
  const k = clamp((T - CHOKE.rise - CHOKE.hang) / 0.14, 0, 1);
  f.vx = 0; f.vy = CHOKE.fall;
  hold(lerp(28, 50, k), lerp(-34, 30, k), -F * (Math.PI / 2) * k);
  a.poseOverride = pose({ lean: lerp(-0.25, 0.85, k), bob: lerp(-2, -18, k), legA: [0.9, 1.3], legB: [-0.4, 0.8],
                          grip: [lerp(28, 22, k), lerp(-116, -24, k)] });   // driving them down by the throat
  a.ghostT = (a.ghostT || 0) - dt;
  if (a.ghostT <= 0) { a.ghostT = 0.025; ghosts.push({ fig: figureOf(f), life: 0.14, max: 0.14, color: '#a87aff' }); ghosts.push({ fig: figureOf(t), life: 0.14, max: 0.14, color: '#ffffff' }); }
  if (f.ground) {                                                // 4. CHOKESLAM
    const gy = f.y, cx = f.x + F * 50;
    a.held = null; a.whipVictim = null;
    t.action = null; t.x = cx; t.y = gy;
    painfulSlam(t, cx, gy, 2, true);
    knock(t, CHOKE.held, F, powerOf(f), cx, gy - 30);
    if (t.action && t.action.type === 'hitstun' && !t.action.crit) t.action.dur += THROW_HITSTUN_BONUS;
    ubSweep(f, cx, gy - 20, CHOKE.aoe, CHOKE.near.dmg * powerOf(f), F, {}, 'w');
    for (const o of fighters) {                                  // the shockwave hits everyone else close by
      if (o === t || !canBeGrabbed(f, o) || !circleHitsFighter(cx, gy - 20, CHOKE.aoe, o)) continue;
      applyHit(o, CHOKE.near, Math.sign(o.x - cx) || F, powerOf(f), o.x, o.y - 30, { fighter: f });
    }
    impactFrame = Math.max(impactFrame, 0.14); impactAt = { x: cx, y: gy - 20, ang: Math.PI / 2, all: true, focus: true, invert: true };
    hitstop = Math.max(hitstop, 0.22); shake = Math.max(shake, 28); camPunch = 1;
    dust(cx, gy, 30, 3.2); ring(cx, gy - 10); ring(cx, gy - 30); ring(cx, gy - 50);
    for (const d of [1, -1]) burst(cx + d * 40, gy - 6, ['#a87aff', '#ffffff', '#cdb79a'], 18, Math.PI / 2 - d * 0.8, 0.5, 620, { grav: 300 });
    cracks.push({ x: cx, y: gy, life: 4, max: 4, seed: Math.random() * 1000, size: 2 });
    painTexts.push({ x: cx, y: gy - 160, t: 0.8, max: 0.8, text: 'CHOKESLAM!', big: true });
    sfx.slam(); sfx.slam(); sfx.clash(true);
    a.phase = 'end'; a.t = 0; a.hit.add('slam'); f.vx = 0;
    a.poseOverride = pose({ lean: 0.85, bob: -22, legA: [1.1, 1.5], legB: [-0.6, 0.9], armA: [1.2, 0], armB: [-1.4, -0.4] });
    return true;
  }
  if (T > CHOKE.rise + CHOKE.hang + 0.7) {                       // never found the floor (off stage): lets go
    a.held = null; a.whipVictim = null; t.action = null;
    knock(t, CHOKE.drop, F, powerOf(f), t.x, t.y - 40);
    a.phase = 'end'; a.t = 0;
  }
  return true;
}

// Lance is the speedster: his physical moves come out ~15% quicker than they're written above,
// but every hit does less damage and knockback than Colby's.
const LANCE_SPEED = 0.85, LANCE_POWER = 0.75;   // (base form hits softer: Super Saiyan's +10% brings him back to ~0.82)
// His physical (J) moves reach farther than they're written above (pushed out a bit more again: +16px / +6 radius)
const LANCE_PHYSICAL = ['str1', 'str2', 'str3', 'str4', 'str5', 'str6', 'str7', 'str8', 'str9', 'jab', 'jab2', 'kick1', 'kick2', 'jab3', 'jab4', 'sideGround', 'upGround', 'downGround', 'dashAttack', 'nair', 'fair', 'bair', 'uair', 'dair'];
const _lanceReach = new Set();
for (const k of LANCE_PHYSICAL) {
  for (const h of LANCE_MOVES[k].hitboxes || []) {
    if (_lanceReach.has(h)) continue; _lanceReach.add(h);   // (only once per hitbox)
    if (Math.abs(h.x) > 20) h.x += Math.sign(h.x) * 16;    // pushed further out in front (or behind)
    h.r += 6;
  }
}
for (const k in LANCE_MOVES) {
  if (k === 'counter') continue;                  // shared with the base stickman, leave it alone
  const m = LANCE_MOVES[k];
  if (!m.beam && !m.rapid) { m.startup *= LANCE_SPEED; m.endlag *= LANCE_SPEED; }
  for (const h of m.hitboxes || []) {
    h.dmg = Math.round(h.dmg * LANCE_POWER * 10) / 10;
    h.base *= 0.9; h.growth *= LANCE_POWER;
  }
}

// =====================================================================
//  AIDEN - four-armed (Machamp style), heavily muscled white stickman with a black eyepatch.
//  Built on Incineroar: slow, heavy, hits like a truck, and a GRAPPLER. His extra pair of arms is what
//  starts his combos - the lower arms clamp onto you and drag you in while the upper arms do the damage.
//  J = wrestling strikes (chops, lariats, dropkicks).  K = Incineroar's specials:
//    neutral K = DARKEST LARIAT (spinning lariat, all four arms out)
//    side K    = ALOLAN WHIP (grab, whip them into the ropes, LARIAT them on the rebound - press K
//                again just as they come back for a critical lariat)
//    up K      = CROSS CHOP (leaps straight up, then dives down at an angle, arms crossed)
//    down K    = REVENGE (counter stance: get hit = no damage, he blasts them back and his next hit is stronger)
//  Throws: forward = Four-Arm Toss, back = GIANT SWING, up = Four-Arm Press, down = Body Slam + ELBOW DROP
//  Ultimate = MAX MALICIOUS MOONSAULT (a wrestling ring appears, Irish whip, lariat, top-rope moonsault)
// =====================================================================
const FIRE = ['#ff5a1a', '#ffb02e', '#ffe066'];
const INF_IDLE = pose({ lean: 0.2, bob: -10, legA: [0.78, 0.55], legB: [-0.6, 0.15],
                        armA: [1.35, -1.55], armB: [1.0, -1.7],      // upper pair: high grappling guard, fists up
                        armC: [0.75, -0.7], armD: [0.35, -0.9] });   // lower pair: fists cocked forward at the waist
// ANCHOR SLAM timing (seconds into the active part): the front slam lands at `front`, the one behind him at `back`
const ANCHOR = { front: 0.09, back: 0.32, end: 0.46, reach: 86 };
const ANCHOR_ARC = { time: 0.24 };                                 // the up J's swing over his head
// (the FOUR-ARM RUSH: cinders off each fist as it lands out at full stretch)
function aidenPunchFx(f, y) { burst(f.x + f.face * 60, f.y + y, FIRE, 5, f.face > 0 ? 0 : Math.PI, 0.5, 240, { grav: -150 }); dust(f.x, f.y, 3, 0.9); sfx.whoosh(false); }
// (his J string HOLDS them till the headbutt: touching the floor doesn't end their stun early, so nobody blocks out between punches)
function aidenStringHold(f, t, a, h, clean) { if (clean && !a.powered && !t.action.crit) t.action.locked = true; }
const AIDEN_MOVES = {
  counter: STICKMAN_MOVES.counter,

  // ---------- J on the ground ----------
  // Tap J: BRYAN FURY'S STRING (Tekken 8), fast and reliable - every hit drags them back in front of him and
  // holds them a moment, and every hit has a point-blank hitbox too, so the whole string connects:
  //   1. SNAKE BITE     - a low, coiled lunging strike that snaps out like a snake
  //   2. ROUNDHOUSE     - front leg whips a high roundhouse
  //   3. ROUNDHOUSE     - spins through and the back leg whips a second one
  //   4. MACH BREAKER   - he LEAPS forward fist-first, Superman punch, and blasts them away
  // NEUTRAL J starts with the FOUR-ARM RUSH: one FULL punch per press, a different arm every time (upper left, upper
  // right, lower left, lower right) - the arm that's next is already cocked back while the last one is still out. The 4th
  // runs straight on into the Double Hammers and the Headbutt below (jab > jab2 > jab3). HOLD the first one = the power punch.
  str1: { name: 'Upper Left Straight', startup: 0.045, active: 0.06, endlag: 0.12, combo: 'str2', lunge: 220, lungeFriction: 0.45, pullIn: 56, holdStun: 0.13,
    hitboxes: [{ x: 60, y: -74, r: 26, dmg: 1.5, base: 90, growth: 0.2, angle: 55 }, { x: 28, y: -64, r: 26, dmg: 1.5, base: 90, growth: 0.2, angle: 55 }],
    wind: pose({ lean: -0.1, bob: -10, legA: [0.7, 0.6], legB: [-0.6, 0.2], armA: [-0.9, -1.5], armB: [1.1, -1.8], armC: [0.75, -0.9], armD: [0.45, -1.1] }),
    strike: pose({ lean: 0.42, bob: -13, legA: [1.0, 0.8], legB: [-0.85, 0.15], armA: [1.65, 0], armB: [-0.8, -1.5], armC: [0.6, -1.3], armD: [0.4, -1.2] }),
    onHit: aidenStringHold, fire(f) { aidenPunchFx(f, -76); } },
  str2: { name: 'Upper Right Straight', startup: 0.045, active: 0.06, endlag: 0.12, combo: 'str3', lunge: 200, lungeFriction: 0.45, pullIn: 56, holdStun: 0.13,
    hitboxes: [{ x: 60, y: -74, r: 26, dmg: 1.5, base: 90, growth: 0.2, angle: 55 }, { x: 28, y: -64, r: 26, dmg: 1.5, base: 90, growth: 0.2, angle: 55 }],
    wind: pose({ lean: 0.1, bob: -11, legA: [0.8, 0.7], legB: [-0.7, 0.2], armA: [1.2, -1.5], armB: [-0.95, -1.5], armC: [0.5, -1.3], armD: [0.4, -1.2] }),
    strike: pose({ lean: 0.55, bob: -14, legA: [1.1, 0.85], legB: [-0.95, 0.12], armA: [0.9, -1.9], armB: [1.65, 0], armC: [-0.7, -1.4], armD: [0.4, -1.2] }),
    onHit: aidenStringHold, fire(f) { aidenPunchFx(f, -76); } },
  str3: { name: 'Lower Left Body Blow', startup: 0.045, active: 0.06, endlag: 0.12, combo: 'str4', lunge: 200, lungeFriction: 0.45, pullIn: 56, holdStun: 0.13,
    hitboxes: [{ x: 58, y: -48, r: 26, dmg: 1.5, base: 90, growth: 0.2, angle: 55 }, { x: 28, y: -58, r: 26, dmg: 1.5, base: 90, growth: 0.2, angle: 55 }],
    wind: pose({ lean: 0.15, bob: -15, legA: [0.95, 0.95], legB: [-0.75, 0.3], armA: [0.2, -1.8], armB: [-0.6, -1.5], armC: [-0.9, -1.4], armD: [0.4, -1.2] }),
    strike: pose({ lean: 0.62, bob: -16, legA: [1.15, 0.95], legB: [-1.0, 0.12], armA: [-1.1, -1.2], armB: [-1.0, -1.4], armC: [1.62, 0], armD: [-0.75, -1.4] }),
    onHit: aidenStringHold, fire(f) { aidenPunchFx(f, -48); } },
  str4: { name: 'Lower Right Body Blow', startup: 0.045, active: 0.06, endlag: 0.13, combo: 'jab', lunge: 220, lungeFriction: 0.45, pullIn: 54, holdStun: 0.15,
    hitboxes: [{ x: 58, y: -48, r: 26, dmg: 1.5, base: 90, growth: 0.2, angle: 58 }, { x: 28, y: -58, r: 26, dmg: 1.5, base: 90, growth: 0.2, angle: 58 }],
    wind: pose({ lean: 0.25, bob: -15, legA: [1.0, 0.95], legB: [-0.8, 0.3], armA: [-0.9, -1.4], armB: [-0.8, -1.5], armC: [0.9, -1.3], armD: [-0.95, -1.4] }),
    strike: pose({ lean: 0.38, bob: -12, legA: [1.1, 0.9], legB: [-0.95, 0.12], armA: [-1.2, -1.2], armB: [-1.3, -1.2], armC: [-0.9, -1.3], armD: [1.85, 0] }),   // (the left pair already drawn back for the hammer)
    onHit: aidenStringHold, fire(f) { aidenPunchFx(f, -48); } },
  // ...then THREE HITS, MARCHING FORWARD - both LEFT fists (upper + lower arm) hammer in together, then both
  // RIGHT fists, then he rears his skull back and smashes a GIGANTIC HEADBUTT into them. He steps in on every hit and
  // each one pulls them back in front of him, so the whole thing connects.
  jab: { name: 'Left Double Hammer', startup: 0.05, active: 0.07, endlag: 0.13, combo: 'jab2', lunge: 320, lungeFriction: 0.45, pullIn: 54, holdStun: 0.13,
    hitboxes: [{ x: 58, y: -74, r: 28, dmg: 4, base: 90, growth: 0.2, angle: 55 }, { x: 56, y: -46, r: 26, dmg: 4, base: 90, growth: 0.2, angle: 55 },
               { x: 26, y: -62, r: 26, dmg: 4, base: 90, growth: 0.2, angle: 55 }],
    wind: pose({ lean: -0.1, bob: -10, legA: [0.7, 0.6], legB: [-0.6, 0.2], armA: [-0.7, -1.5], armB: [1.0, -1.8], armC: [-0.5, -1.3], armD: [0.4, -1.0] }),   // left pair drawn back
    strike: pose({ lean: 0.5, bob: -14, legA: [1.0, 0.8], legB: [-0.9, 0.15], armA: [1.6, 0], armB: [1.0, -1.8], armC: [1.4, 0.05], armD: [0.4, -1.0] }),     // ...both left fists slam out
    onHit: aidenStringHold,
    fire(f) { burst(f.x + f.face * 56, f.y - 62, FIRE, 6, f.face > 0 ? 0 : Math.PI, 0.6, 220, { grav: -150 }); dust(f.x, f.y, 4, 1); sfx.whoosh(false); } },
  jab2: { name: 'Right Double Hammer', startup: 0.045, active: 0.07, endlag: 0.13, combo: 'jab3', lunge: 300, lungeFriction: 0.45, pullIn: 54, holdStun: 0.15,
    hitboxes: [{ x: 58, y: -74, r: 28, dmg: 4, base: 90, growth: 0.2, angle: 58 }, { x: 56, y: -46, r: 26, dmg: 4, base: 90, growth: 0.2, angle: 58 },
               { x: 26, y: -62, r: 26, dmg: 4, base: 90, growth: 0.2, angle: 58 }],
    wind: pose({ lean: 0.1, bob: -10, legA: [0.8, 0.7], legB: [-0.65, 0.2], armA: [1.2, -1.5], armB: [-0.8, -1.4], armC: [1.0, -1.2], armD: [-0.6, -1.2] }),  // right pair drawn back
    strike: pose({ lean: 0.55, bob: -14, legA: [1.05, 0.8], legB: [-0.95, 0.15], armA: [0.6, -1.6], armB: [1.65, 0], armC: [0.5, -1.2], armD: [1.45, 0.05] }), // ...both right fists slam out
    onHit: aidenStringHold,
    fire(f) { burst(f.x + f.face * 56, f.y - 62, FIRE, 6, f.face > 0 ? 0 : Math.PI, 0.6, 220, { grav: -150 }); dust(f.x, f.y, 4, 1); sfx.whoosh(false); } },
  jab3: { name: 'Gigantic Headbutt', startup: 0.1, active: 0.1, endlag: 0.32, lunge: 520, lungeFriction: 0.4, impactOnHit: true,
    hitboxes: [{ x: 56, y: -98, r: 40, dmg: 9, base: 470, growth: 6, angle: 40 }, { x: 28, y: -90, r: 32, dmg: 9, base: 470, growth: 6, angle: 40 }],
    wind: pose({ lean: -0.75, bob: -12, legA: [0.85, 0.9], legB: [-0.7, 0.4], armA: [-1.3, -0.4], armB: [-1.6, -0.3], armC: [-1.0, -0.4], armD: [-1.3, -0.3] }),  // skull reared WAY back
    strike: pose({ lean: 1.0, bob: -16, legA: [1.15, 0.9], legB: [-1.0, 0.1], armA: [-1.8, 0.2], armB: [-2.1, 0.2], armC: [-1.5, 0.2], armD: [-1.8, 0.2] }),    // ...and SMASHES it forward
    fire(f) { dust(f.x, f.y, 10, 1.8); burst(f.x + f.face * 50, f.y - 96, FIRE, 14, f.face > 0 ? 0 : Math.PI, 0.6, 420, { grav: -200 }); shake = Math.max(shake, 6); sfx.whoosh(true); },
    onHit(f, t) { painTexts.push({ x: t.x, y: t.y - 140, t: 0.6, max: 0.6, text: 'BONK!!', big: true }); shake = Math.max(shake, 18); ring(t.x, t.y - 90); sfx.huge(); } },
  // (his previous string - Bryan Fury's - kept below, not used: snakeBite / roundhouse / roundhouse2 / jab4)
  snakeBite: { name: 'Snake Bite', startup: 0.04, active: 0.06, endlag: 0.12, combo: 'jab2', lunge: 260, lungeFriction: 0.5, pullIn: 50, holdStun: 0.08,
    hitboxes: [{ x: 58, y: -62, r: 26, dmg: 3, base: 80, growth: 0.2, angle: 60 }, { x: 24, y: -62, r: 24, dmg: 3, base: 80, growth: 0.2, angle: 60 }],
    wind: pose({ lean: 0.35, bob: -16, legA: [0.95, 1.0], legB: [-0.75, 0.3], armA: [-0.5, -1.9], armB: [1.0, -1.7], armC: [0.75, -0.7], armD: [0.35, -0.9] }),   // coiled low, arm drawn back
    strike: pose({ lean: 0.6, bob: -18, legA: [1.1, 0.9], legB: [-0.95, 0.15], armA: [1.6, 0], armB: [1.0, -1.7], armC: [0.75, -0.7], armD: [0.35, -0.9] }),    // ...STRIKES out
    fire(f) { burst(f.x + f.face * 56, f.y - 62, FIRE, 4, f.face > 0 ? 0 : Math.PI, 0.6, 200, { grav: -150 }); sfx.whoosh(false); } },
  roundhouse: { name: 'Roundhouse', startup: 0.045, active: 0.06, endlag: 0.12, combo: 'jab3', lunge: 140, lungeFriction: 0.5, pullIn: 52, holdStun: 0.1,
    hitboxes: [{ x: 56, y: -78, r: 27, dmg: 4, base: 80, growth: 0.2, angle: 62 }, { x: 24, y: -70, r: 24, dmg: 4, base: 80, growth: 0.2, angle: 62 }],
    wind: pose({ bob: 2, lean: -0.2, legA: [1.6, 2.0], legB: [0.05, 0.15], armA: [1.35, -1.55], armB: [1.0, -1.7], armC: [0.75, -0.7], armD: [0.35, -0.9] }),
    strike: pose({ bob: 2, lean: -0.6, legA: [2.15, 0.05], legB: [-0.1, 0.15], armA: [1.1, -1.7], armB: [-0.8, -1.0], armC: [0.75, -0.7], armD: [-0.5, -0.8] }),
    fire(f) { sfx.whoosh(false); } },
  roundhouse2: { name: 'Spinning Roundhouse', startup: 0.045, active: 0.06, endlag: 0.12, combo: 'jab4', lunge: 140, lungeFriction: 0.5, pullIn: 54, holdStun: 0.12,
    hitboxes: [{ x: 56, y: -80, r: 27, dmg: 4, base: 80, growth: 0.2, angle: 64 }, { x: 24, y: -72, r: 24, dmg: 4, base: 80, growth: 0.2, angle: 64 }],
    wind: pose({ bob: 3, lean: -0.15, spin: -0.4, legB: [1.6, 2.0], legA: [0.1, 0.2], armA: [1.6, -0.3], armB: [-1.6, 0.3] }),
    strike: pose({ bob: 2, lean: -0.65, legB: [2.25, 0.05], legA: [-0.15, 0.1], armA: [-1.4, -0.4], armB: [1.2, -0.6], armC: [-0.6, -0.6], armD: [0.6, -0.8] }),
    fire(f) { burst(f.x + f.face * 50, f.y - 80, FIRE, 5, Math.PI / 2, 0.8, 200, { grav: -200 }); sfx.whoosh(true); } },
  jab4: { name: 'Mach Breaker', startup: 0.07, active: 0.12, endlag: 0.3, lunge: 700, lungeFriction: 0.4, hop: 240, landLag: 0.14, impactOnHit: true,
    hitboxes: [{ x: 54, y: -70, r: 30, dmg: 8, base: 460, growth: 5.8, angle: 36 }, { x: 22, y: -66, r: 26, dmg: 8, base: 460, growth: 5.8, angle: 36 }],
    wind: pose({ lean: 0.1, bob: -16, legA: [1.3, 1.7], legB: [-0.5, 0.5], armA: [-1.3, -0.6], armB: [0.4, -1.6], armC: [-0.9, -0.6], armD: [0.3, -1.0] }),   // crouched, fist cocked way back
    strike: pose({ lean: 0.75, legA: [-0.5, 0.3], legB: [-1.0, 0.4], armA: [1.6, 0], armB: [-1.3, -0.3], armC: [1.4, -0.2], armD: [-1.2, -0.4] }),          // flying Superman punch
    fire(f) { burst(f.x - f.face * 20, f.y - 50, FIRE, 18, f.face > 0 ? Math.PI : 0, 0.5, 600, { grav: -100 }); shake = Math.max(shake, 8); sfx.whoosh(true); } },
  // (the old four-arm string, kept for reference)
  oldJab: { name: 'Upper Chop', startup: 0.06, active: 0.06, endlag: 0.15, combo: 'jab2', pullIn: 46, holdStun: 0.06,
    hitboxes: [{ x: 42, y: -70, r: 22, dmg: 4, base: 80, growth: 0.3, angle: 50 }],
    wind: pose({ lean: -0.05, bob: -8, legA: [0.65, 0.5], legB: [-0.5, 0.15], armA: [2.8, 0.55], armB: [1.0, -1.7], armC: [0.75, -0.7], armD: [0.35, -0.9] }),
    strike: pose({ lean: 0.3, bob: -9, legA: [0.75, 0.6], legB: [-0.6, 0.1], armA: [1.35, 0], armB: [1.0, -1.7], armC: [0.75, -0.7], armD: [0.35, -0.9] }),
    fire(f) { burst(f.x + f.face * 44, f.y - 72, FIRE, 4, Math.PI / 2, 0.8, 160, { grav: -200 }); } },
  oldJab2: { name: 'Lower Hook', startup: 0.05, active: 0.06, endlag: 0.15, combo: 'jab3', pullIn: 44, holdStun: 0.08,
    hitboxes: [{ x: 46, y: -46, r: 24, dmg: 3, base: 80, growth: 0.3, angle: 50 }],
    wind: pose({ lean: 0.05, bob: -9, legA: [0.7, 0.6], legB: [-0.55, 0.15], armA: [1.35, -1.55], armB: [1.0, -1.7], armC: [-0.7, -1.3], armD: [0.35, -0.9] }),
    strike: pose({ lean: 0.38, bob: -11, legA: [0.8, 0.6], legB: [-0.65, 0.1], armA: [1.35, -1.55], armB: [1.0, -1.7], armC: [1.65, -0.35], armD: [0.35, -0.9] }),
    fire(f) { burst(f.x + f.face * 44, f.y - 46, FIRE, 4, Math.PI / 2, 0.8, 160, { grav: -200 }); } },
  oldJab3: { name: 'Upper Hammer', startup: 0.06, active: 0.07, endlag: 0.16, combo: 'jab4', pullIn: 46, holdStun: 0.1,
    hitboxes: [{ x: 44, y: -66, r: 25, dmg: 4, base: 80, growth: 0.3, angle: 60 }],
    wind: pose({ lean: -0.15, bob: -8, legA: [0.7, 0.6], legB: [-0.55, 0.15], armA: [1.35, -1.55], armB: [3.0, 0.5], armC: [0.75, -0.7], armD: [0.35, -0.9] }),       // back arm raised high
    strike: pose({ lean: 0.42, bob: -12, legA: [0.85, 0.7], legB: [-0.7, 0.1], armA: [1.1, -1.7], armB: [1.45, 0.1], armC: [0.75, -0.7], armD: [0.35, -0.9] }),        // ...brought over the top
    fire(f) { burst(f.x + f.face * 44, f.y - 66, FIRE, 5, Math.PI / 2, 0.8, 180, { grav: -200 }); } },
  oldJab4: { name: 'Lower Uppercut', startup: 0.08, active: 0.08, endlag: 0.26,
    hitboxes: [{ x: 34, y: -66, r: 26, dmg: 7, base: 340, growth: 4, angle: 82 },
               { x: 26, y: -40, r: 20, dmg: 7, base: 340, growth: 4, angle: 82 }],
    wind: pose({ lean: 0.25, bob: -16, legA: [0.9, 1.2], legB: [-0.7, 0.5], armA: [1.35, -1.55], armB: [1.0, -1.7], armC: [0.75, -0.7], armD: [-0.7, -0.9] }),     // back low fist dropped down by his hip
    strike: pose({ lean: -0.12, bob: -2, legA: [0.45, 0.25], legB: [-0.4, 0.15], armA: [1.35, -1.55], armB: [1.0, -1.7], armC: [0.75, -0.7], armD: [2.75, 0.35] }),  // ...rips straight up
    fire(f) { burst(f.x + f.face * 30, f.y - 70, FIRE, 14, Math.PI / 2, 0.5, 420, { grav: -250 }); dust(f.x, f.y, 6, 1.2); } },

  // Side J (and the side C-stick): MASSIVE DROPKICK (hold to charge) - aim it LEFT or RIGHT while charging, then he
  // launches himself feet-first a long way. The longer he charges, the further and harder it goes.
  sideGround: { name: 'Massive Dropkick', startup: 0.12, active: 0.22, endlag: 0.34, charge: true, lunge: 1000, lungeFriction: 0.3, hop: 320, landLag: 0.2,
    hitboxes: [{ x: 50, y: -44, r: 34, dmg: 16, base: 500, growth: 7.2, angle: 38 }, { x: 16, y: -48, r: 27, dmg: 14, base: 470, growth: 6.8, angle: 40 }],
    wind: pose({ lean: 0.4, bob: -14, legA: [1.0, 1.4], legB: [-0.3, 0.7], armA: [-1.0, -0.5], armB: [-1.3, -0.4], armC: [-0.8, -0.5], armD: [-1.1, -0.4] }),
    strike: pose({ lean: -0.95, bob: 6, legA: [1.62, 0], legB: [1.48, 0.08], armA: [-2.0, 0.2], armB: [-2.3, 0.2], armC: [-1.6, 0.3], armD: [-1.9, 0.3] }),
    step(f, a, dt, inp) {
      // aim it either way with the left stick (a C-stick flick already aimed it: that direction stays)
      if ((a.phase === 'startup' || a.phase === 'charge') && inp.dir && !a.fromC) f.face = inp.dir;
      if (a.phase === 'active') {
        f.vx = f.face * Math.max(Math.abs(f.vx), a.kickSpeed || 0);                          // (keeps flying, no air drag)
        a.ghostT = (a.ghostT || 0) - dt;
        if (a.ghostT <= 0) { a.ghostT = 0.025; ghosts.push({ fig: figureOf(f), life: 0.2, max: 0.2, color: '#ff8a3c' }); }
        if (Math.random() < dt * 60) burst(f.x + f.face * 40, f.y - 44, FIRE, 1, f.face > 0 ? Math.PI : 0, 0.5, 240, { grav: -150 });
      }
      return false;
    },
    fire(f, mult, c, a) {
      a.kickSpeed = Math.abs(f.vx);
      burst(f.x - f.face * 20, f.y - 30, FIRE, 12 + Math.round(20 * (c || 0)), f.face > 0 ? Math.PI : 0, 0.6, 500, { grav: -150 });
      dust(f.x, f.y, 14, 2); shake = Math.max(shake, 6 + 8 * (c || 0)); sfx.whoosh(true);
    } },

  // Up J: MASSIVE HEADBUTT (hold to charge) - rears his head back, slams it forward and drives it up over himself.
  // Big hitbox in front AND above him, sends them straight up: made for juggling.
  // Up J (new): ANCHOR ARC (hold to charge) - he whips the anchor up from in front of him in a huge arc right over his
  // head and down behind him. The WHOLE anchor hits the entire way round and sends them straight up. See stepAnchorArc.
  upGround: { name: 'Anchor Arc', startup: 0.12, active: ANCHOR_ARC.time, endlag: 0.28, charge: true, noClash: true,
    hitboxes: [{ x: 0, y: -150, r: 1, dmg: 13, base: 440, growth: 6, angle: 88, from: 9, to: 9 }],   // (a placeholder: the hits come from the anchor itself)
    wind: pose({ lean: 0.35, bob: -14, legA: [0.9, 1.0], legB: [-0.7, 0.4], grip: [30, -40], lowFree: false }),
    strike: pose({ lean: -0.3, bob: -2, legA: [0.5, 0.3], legB: [-0.5, 0.3], grip: [-10, -120], lowFree: false }),
    step(f, a, dt) { return stepAnchorArc(f, a, dt); } },
  // (his previous up J - MASSIVE HEADBUTT - kept, not used)
  headbuttUp: { name: 'Massive Headbutt', startup: 0.11, active: 0.14, endlag: 0.24, charge: true, hop: 170, landLag: 0.1,
    hitboxes: [{ x: 32, y: -100, r: 38, dmg: 13, base: 390, growth: 5.4, angle: 80, from: 0, to: 0.07, group: 0 },
               { x: 8, y: -134, r: 42, dmg: 13, base: 410, growth: 5.2, angle: 88, from: 0.05, to: 0.14, group: 0 }],
    wind: pose({ lean: -0.55, bob: -12, legA: [0.85, 0.9], legB: [-0.7, 0.4], armA: [-1.2, -0.4], armB: [-1.5, -0.3], armC: [-0.9, -0.4], armD: [-1.2, -0.3] }),   // head reared way back
    strike: pose({ lean: 0.55, bob: 2, legA: [0.4, 0.3], legB: [-0.5, 0.3], armA: [-1.6, 0.2], armB: [-1.9, 0.2], armC: [-1.3, 0.2], armD: [-1.6, 0.2] }),        // SLAMS it forward...
    strike2: pose({ lean: -0.15, bob: 6, legA: [0.2, 0.2], legB: [-0.3, 0.2], armA: [-2.2, 0.3], armB: [-2.5, 0.3], armC: [-1.8, 0.2], armD: [-2.1, 0.2] }), strike2At: 0.06,   // ...and up
    fire(f) { dust(f.x, f.y, 10, 1.6); burst(f.x + f.face * 20, f.y - 110, FIRE, 10, Math.PI / 2, 0.7, 380, { grav: -200 }); sfx.whoosh(true); },
    onHit(f, t) { painTexts.push({ x: t.x, y: t.y - 130, t: 0.5, max: 0.5, text: 'BONK!', big: false }); shake = Math.max(shake, 10); } },

  // Down J: TURNBUCKLE ELBOW DROP (hold to charge) - a ring corner appears behind him and he climbs it. The longer
  // he charges, the HIGHER up the ropes he climbs - then he leaps off and drives his elbow into the mat: a big
  // shockwave that hits everyone near where he lands (bigger + harder from higher up). See stepTurnbuckle.
  // Down J (new): ANCHOR SLAM (hold to charge) - he hauls a huge ship's anchor up over his head, SLAMS it into the floor
  // in front of him, heaves it back up over the top and SLAMS it down behind him too, then puts it away. Each slam is
  // a big crunching hit (it hits like a truck) and pops them up. See stepAnchorSlam.
  downGround: { name: 'Anchor Slam', startup: 0.18, active: ANCHOR.end, endlag: 0.34, charge: true, noClash: true,
    hitboxes: [{ x: 86, y: -26, r: 54, dmg: 14, base: 520, growth: 7, angle: 74, from: ANCHOR.front - 0.02, to: ANCHOR.front + 0.06, group: 0 },
               { x: 44, y: -40, r: 34, dmg: 14, base: 520, growth: 7, angle: 74, from: ANCHOR.front - 0.04, to: ANCHOR.front + 0.04, group: 0 },
               { x: -86, y: -26, r: 54, dmg: 14, base: 520, growth: 7, angle: 106, from: ANCHOR.back - 0.02, to: ANCHOR.back + 0.06, group: 1 },
               { x: -44, y: -40, r: 34, dmg: 14, base: 520, growth: 7, angle: 106, from: ANCHOR.back - 0.04, to: ANCHOR.back + 0.04, group: 1 }],
    wind: pose({ lean: -0.3, bob: -6, legA: [0.75, 0.6], legB: [-0.7, 0.3], grip: [-4, -118], lowFree: false }),
    strike: pose({ lean: 0.5, bob: -16, legA: [1.0, 0.9], legB: [-0.85, 0.3], grip: [34, -56], lowFree: false }),
    step(f, a, dt, inp) { return stepAnchorSlam(f, a, dt); } },
  // (his previous down J, kept: TURNBUCKLE ELBOW DROP - not used any more)
  turnbuckle: { name: 'Turnbuckle Elbow Drop', startup: 0.16, active: 1.2, endlag: 0.3, charge: true, noClash: true, hitboxes: [],
    wind: pose({ lean: 0.3, legA: [1.4, 2.2], legB: [1.0, 2.0], armA: [2.4, -0.5], armB: [2.0, -0.4] }),
    strike: pose({ lean: 1.25, legA: [-0.3, 0.5], legB: [-0.6, 0.4], armA: [0.1, -2.5], armB: [-0.4, -2.2], armC: [0.6, -1.4], armD: [0.3, -1.4] }),
    chargeRate: 0.9,
    floatWhile(f, a) { return !!a.tb && a.phase !== 'end'; },     // (stands on the ropes - no falling)
    step(f, a, dt, inp) { return stepTurnbuckle(f, a, dt, inp); } },

  // RUNNING ATTACK: DROPKICK - leaps feet-first into them
  dashAttack: { name: 'Dropkick', startup: 0.08, active: 0.12, endlag: 0.3, landLag: 0.16, lunge: 620, lungeFriction: 0.35, hop: 280,
    hitboxes: [{ x: 44, y: -44, r: 25, dmg: 10, base: 420, growth: 5, angle: 40 }],
    wind: pose({ lean: 0.4, bob: -10, legA: [1.0, 1.4], legB: [-0.3, 0.7], armA: [-1.0, -0.5], armB: [-1.3, -0.4] }),
    strike: pose({ lean: -0.9, bob: 6, legA: [1.62, 0], legB: [1.5, 0.08], armA: [-2.0, 0.2], armB: [-2.3, 0.2], armC: [-1.6, 0.3], armD: [-1.9, 0.3] }) },

  // ---------- J in the air ----------
  // FLAME SPIN: whirls round with all four arms flung out, fire trailing (2 hits, both sides)
  nair: { name: 'Flame Spin', startup: 0.06, active: 0.22, endlag: 0.16, landLag: 0.1, mirrorSpin: 0.05,
    hitboxes: [{ x: 40, y: -56, r: 30, dmg: 4, base: 140, growth: 0, angle: 60, from: 0, to: 0.1, group: 0 },
               { x: -40, y: -56, r: 30, dmg: 4, base: 140, growth: 0, angle: 120, from: 0, to: 0.1, group: 0 },
               { x: 40, y: -56, r: 32, dmg: 7, base: 350, growth: 5, angle: 45, from: 0.11, to: 0.22, group: 1 },
               { x: -40, y: -56, r: 32, dmg: 7, base: 350, growth: 5, angle: 135, from: 0.11, to: 0.22, group: 1 }],
    wind: pose({ lean: 0.1, legA: [1.0, 1.8], legB: [0.6, 1.6], armA: [0.8, -1.7], armB: [0.5, -1.7], armC: [0.5, -1.5], armD: [0.3, -1.5] }),
    strike: pose({ lean: 0, legA: [0.7, 1.0], legB: [-0.5, 0.6], armA: [1.6, 0], armB: [-1.6, 0], armC: [1.35, 0.15], armD: [-1.35, -0.15] }),
    fire(f) { burst(f.x, f.y - 56, FIRE, 14, 0, Math.PI, 300, { grav: -250 }); } },
  // GIANT FLYING KNEE (forward air) - Captain Falcon style: he drives one huge knee forward. Catch them with it in the
  // VERY FIRST instant (the sweet spot) and it's a monster hit - fire, a freeze, an impact frame. Any later and it's a
  // weak little bump (the sour spot).
  fair: { name: 'Giant Flying Knee', startup: 0.08, active: 0.13, endlag: 0.22, landLag: 0.14,
    hitboxes: [{ x: 38, y: -58, r: 32, dmg: 14, base: 500, growth: 7.4, angle: 38, from: 0, to: 0.03, group: 0, sweet: true },   // SWEET SPOT
               { x: 32, y: -58, r: 28, dmg: 3.5, base: 180, growth: 2, angle: 60, from: 0.03, to: 0.13, group: 0 }],             // sour spot
    wind: pose({ lean: -0.25, legA: [0.6, 1.6], legB: [0.2, 1.2], armA: [0.4, -1.6], armB: [0.2, -1.6], armC: [0.3, -1.3], armD: [0.1, -1.3] }),   // drawing the knee back
    strike: pose({ lean: 0.25, bob: 2, legA: [1.85, 2.55], legB: [-0.5, 0.6], armA: [-1.9, 0.3], armB: [-2.2, 0.3], armC: [-1.6, 0.3], armD: [-1.9, 0.3] }),   // KNEE thrust out, arms flung back
    fire(f) { sfx.whoosh(true); },
    onHit(f, t, a, h, clean) {
      if (!h.sweet || !clean) return;
      burst(t.x, t.y - 58, FIRE, 30, f.face > 0 ? 0 : Math.PI, 0.9, 700, { grav: -200 });
      impactFrame = Math.max(impactFrame, 0.12); impactAt = { x: t.x, y: t.y - 58, ang: 0, all: true, focus: true, invert: true, fire: true };
      hitstop = Math.max(hitstop, 0.24); shake = Math.max(shake, 24); camPunch = 1; sfx.huge(); sfx.clash(true);
      painTexts.push({ x: t.x, y: t.y - 140, t: 0.7, max: 0.7, text: 'KNEE!!', big: true });
    } },
  // (his previous forward air - FLYING DROPKICK - kept, not used)
  dropkickAir: { name: 'Flying Dropkick', startup: 0.09, active: 0.1, endlag: 0.22, landLag: 0.14,
    hitboxes: [{ x: 44, y: -42, r: 24, dmg: 11, base: 410, growth: 6.2, angle: 40 }],
    wind: pose({ lean: 0.3, legA: [1.2, 2.0], legB: [0.9, 1.8], armA: [0.6, -1.6], armB: [0.3, -1.6] }),
    strike: pose({ lean: -0.85, bob: 4, legA: [1.65, 0], legB: [1.5, 0.08], armA: [-2.1, 0.2], armB: [-2.4, 0.2], armC: [-1.7, 0.3], armD: [-2.0, 0.3] }) },
  // BACK KICK: donkey kick straight out behind him - one of his strongest air hits
  // BACK DROPKICK (back air): both knees pulled in, then BOTH feet driven straight out behind him together
  // It sells the hit: a deep coil, then he throws his whole body flat - fire after-images, a recoil shove forward,
  // and a big thud + impact frame when both feet land on someone.
  bair: { name: 'Back Dropkick', startup: 0.12, active: 0.09, endlag: 0.24, landLag: 0.14,
    hitboxes: [{ x: -56, y: -44, r: 25, dmg: 14, base: 450, growth: 7.5, angle: 145 },
               { x: -52, y: -28, r: 23, dmg: 14, base: 450, growth: 7.5, angle: 145 },
               { x: -26, y: -40, r: 18, dmg: 12, base: 430, growth: 7, angle: 145 }],
    wind: pose({ lean: -0.35, bob: 10, legA: [1.5, 2.6], legB: [1.3, 2.5], armA: [-0.6, -1.9], armB: [-0.9, -1.8], armC: [-0.5, -1.5], armD: [-0.8, -1.5] }),   // balled up tight, knees at his chest, leaning back into it
    strike: pose({ lean: 1.4, bob: -4, legA: [-1.62, 0], legB: [-1.42, 0.04], armA: [2.2, -0.2], armB: [1.9, -0.3], armC: [1.6, -0.4], armD: [1.4, -0.5] }),   // body thrown FLAT, both legs locked straight out behind, arms flung forward
    fire(f) {
      sfx.whoosh(true); shake = Math.max(shake, 6);
      burst(f.x - f.face * 40, f.y - 38, FIRE, 12, f.face > 0 ? Math.PI : 0, 0.5, 420, { grav: -120 });
      f.vx += f.face * 160;                                                // the kick shoves him the other way
    },
    step(f, a, dt) {
      if (a.phase === 'active') {
        a.ghostT = (a.ghostT || 0) - dt;
        if (a.ghostT <= 0) { a.ghostT = 0.025; ghosts.push({ fig: figureOf(f), life: 0.18, max: 0.18, color: '#ff8a3c' }); }
      }
      return false;
    },
    onHit(f, t, a, h, clean) {
      if (!clean) return;
      burst(t.x, t.y - 42, FIRE, 22, f.face > 0 ? Math.PI : 0, 0.8, 620, { grav: -180 });
      impactFrame = Math.max(impactFrame, 0.08); impactAt = { x: t.x, y: t.y - 42, ang: f.face > 0 ? Math.PI : 0, all: false, focus: true, fire: true };
      hitstop = Math.max(hitstop, 0.18); shake = Math.max(shake, 18); camPunch = 1; sfx.huge();
      painTexts.push({ x: t.x, y: t.y - 130, t: 0.6, max: 0.6, text: 'THUD!', big: true });
    } },
  // ANCHOR ARC (up air): the anchor whipped up in a fast arc over his head, front to back - the whole anchor hits
  // (the air version of his up J - see stepAnchorArc)
  uair: { name: 'Anchor Arc', startup: 0.07, active: 0.2, endlag: 0.2, landLag: 0.14, noClash: true, arcTime: 0.2,
    hitboxes: [{ x: 0, y: -150, r: 1, dmg: 9, base: 380, growth: 5.2, angle: 88, from: 9, to: 9 }],   // (placeholder: the hits come from the anchor)
    wind: pose({ lean: 0.3, legA: [1.0, 1.7], legB: [0.5, 1.4], grip: [30, -40], lowFree: false }),
    strike: pose({ lean: -0.3, legA: [0.8, 1.5], legB: [0.3, 1.1], grip: [-10, -120], lowFree: false }),
    step(f, a, dt) { return stepAnchorArc(f, a, dt); } },
  // (his previous up air - FLIP KICK - kept, not used)
  flipKickAir: { name: 'Flip Kick', startup: 0.07, active: 0.16, endlag: 0.18, landLag: 0.12, flip: true,
    hitboxes: [{ x: 6, y: -98, r: 30, dmg: 10, base: 360, growth: 5.2, angle: 85 }],
    wind: pose({ legA: [0.9, 2.0], legB: [0.5, 1.7], armA: [0.6, -1.6], armB: [0.3, -1.6] }),
    strike: pose({ lean: -0.4, legA: [2.9, 0], legB: [0.6, 1.5], armA: [-1.2, 0], armB: [-1.6, 0], armC: [-0.9, 0.2], armD: [-1.3, 0.2] }) },
  // STOMP (down air): both feet driven straight down - SPIKES
  // Down air: INFERNO STOMP (Ganondorf's down air) - knees pulled all the way up, then BOTH feet driven
  // straight down. The first instant is the SWEET SPOT: a brutal spike (fire impact frame, a column of
  // flame, the screen rocks). Late = a weaker spike.
  dair: { name: 'Inferno Stomp', startup: 0.15, active: 0.12, endlag: 0.26, landLag: 0.2, spike: true,
    hitboxes: [{ x: 6, y: 8, r: 30, dmg: 13, base: 520, growth: 7.6, angle: -88, from: 0, to: 0.05, group: 0, sweet: true },
               { x: 6, y: -14, r: 26, dmg: 13, base: 520, growth: 7.6, angle: -88, from: 0, to: 0.05, group: 0, sweet: true },
               { x: 6, y: 8, r: 28, dmg: 9, base: 380, growth: 5.4, angle: -80, from: 0.05, to: 0.12, group: 0 }],
    wind: pose({ lean: -0.1, legA: [1.6, 2.6], legB: [1.3, 2.5], armA: [1.8, -0.4], armB: [-1.8, 0.4], armC: [1.4, -0.3], armD: [-1.4, 0.3], bob: 12 }),   // knees right up to his chest
    strike: pose({ lean: 0.05, legA: [0.1, 0], legB: [-0.04, 0], armA: [2.8, 0.3], armB: [-2.8, -0.3], armC: [2.3, 0.3], armD: [-2.3, -0.3], bob: -8 }),  // both feet DRIVEN down, arms flung up
    fire(f) { burst(f.x, f.y + 6, FIRE, 14, -Math.PI / 2, 0.6, 480, { grav: 0 }); sfx.whoosh(true); },
    onHit(f, t, a, h, clean) {
      if (!h.sweet || !clean) return;
      // SWEET SPOT: it should FEEL like a meteor
      painTexts.push({ x: t.x, y: t.y - 120, t: 0.7, max: 0.7, text: 'METEOR!', big: true });
      impactFrame = Math.max(impactFrame, 0.12); impactAt = { x: t.x, y: t.y - 40, ang: -Math.PI / 2, all: false, focus: true, fire: true };
      hitstop = Math.max(hitstop, 0.22); shake = Math.max(shake, 26); camPunch = 1;
      for (let k = 0; k < 6; k++) burst(t.x + (Math.random() - 0.5) * 30, t.y - 20 + k * 22, FIRE, 8, -Math.PI / 2, 0.5, 600 + k * 60, { grav: 0 });   // flame column driven down
      ring(t.x, t.y - 30);
      sfx.clash(true); sfx.slam();
    } },

  // ---------- K: INCINEROAR'S SPECIALS ----------
  // DARKEST LARIAT: spins on the spot with all four arms out like a whirlwind. Steer it left/right.
  // 5 quick hits on both sides, the last one launches. (Holds his height a little in the air.)
  // (losesToPhysical: it's his ANTI-RANGED move - projectiles pass straight through it - but a PHYSICAL attack beats it:
  //  the spinning arms don't hit anyone who's in the middle of a physical (J) attack, so that attack gets through)
  neutralRanged: { name: 'Darkest Lariat', startup: 0.1, active: 0.6, endlag: 0.32, landLag: 0.16, mirrorSpin: 0.06, losesToPhysical: true,
    hitboxes: (() => {
      const hb = [];
      // (each spin knocks them well away: no infinite combos. The arms only connect for a short part of each spin,
      //  and reach a bit less than a straight punch/kick - so a well-timed PHYSICAL attack can get in between spins)
      for (let i = 0; i < 5; i++) for (const s of [1, -1])
        hb.push({ x: 44 * s, y: -64, r: 27, dmg: 2, base: 400, growth: 2.6, angle: s > 0 ? 50 : 130, from: i * 0.1, to: i * 0.1 + 0.04, group: i, pullIn: 0 });
      for (const s of [1, -1]) hb.push({ x: 52 * s, y: -64, r: 36, dmg: 8, base: 560, growth: 8.2, angle: s > 0 ? 40 : 140, from: 0.5, to: 0.6, group: 5 });
      return hb;
    })(),
    wind: pose({ lean: 0.1, bob: -8, legA: [0.7, 0.6], legB: [-0.6, 0.2], armA: [0.9, -1.8], armB: [0.6, -1.8], armC: [0.5, -1.6], armD: [0.3, -1.6] }),
    strike: pose({ lean: 0, bob: -6, legA: [0.45, 0.3], legB: [-0.45, 0.3], armA: [1.6, 0], armB: [-1.6, 0], armC: [1.4, 0.2], armD: [-1.4, -0.2] }),
    fire(f) { sfx.whoosh(true); },
    step(f, a, dt, inp) {
      if (a.phase !== 'active') return false;
      // HOLD K = keep spinning as long as you like (the hits keep coming); let go = the final launching spin
      a.spinT = (a.spinT || 0) + dt;
      if (inp.spcHeld && a.t >= 0.48 && a.spinT < LARIAT_HOLD_MAX) {   // (4 seconds at most, then it finishes)
        a.t -= 0.5;                                                     // back round to the first spin...
        for (const k of [...a.hit]) if (/:[0-4]$/.test(k)) a.hit.delete(k);   // ...and those spins can hit again
        sfx.whoosh(false);
      }
      f.vx = (inp.dir || 0) * 280;                                    // steer it
      if (!f.ground) f.vy = Math.min(f.vy, 220);                      // floats down slowly in the air
      if (Math.random() < dt * 40) burst(f.x + (Math.random() - 0.5) * 100, f.y - 64, FIRE, 1, Math.PI / 2, 0.8, 150, { grav: -200 });
      return false;
    } },

  // ALOLAN WHIP: see stepAlolanWhip below
  // (He DASHES forward about half the stage with all four arms out, grabbing anyone he runs into)
  sideRanged: { name: 'Alolan Whip', startup: 0.1, active: 0.36, endlag: 0.38, landLag: 0.14, noClash: true,
    wind: pose({ lean: -0.1, bob: -8, legA: [0.7, 0.6], legB: [-0.6, 0.2], armA: [0.9, -1.8], armB: [0.6, -1.9], armC: [0.6, -1.5], armD: [0.4, -1.5] }),
    strike: pose({ lean: 0.45, bob: -8, legA: [0.95, 0.7], legB: [-0.8, 0.1], armA: [1.6, 0], armB: [1.5, 0.05], armC: [1.45, 0.1], armD: [1.4, 0.1] }),   // all four arms lunge out to grab
    step(f, a, dt, inp) { return stepAlolanWhip(f, a, dt, inp); },
    floatWhile(f, a) { return !!a.whip; } },

  // CROSS CHOP: see stepCrossChop below
  upRanged: { name: 'Cross Chop', startup: 0.1, active: 1.5, endlag: 0.28, landLag: 0.26, fastFall: true, noClash: true,
    hitboxes: [],      // (no normal hits: he GRABS anyone he touches, and the landing slam does the damage - see stepCrossChop)
    wind: pose({ bob: -16, lean: 0.2, legA: [0.85, 1.4], legB: [-0.6, 0.6], armA: [0.4, -1.6], armB: [0.2, -1.6] }),
    strike: pose({ lean: -0.1, legA: [0.4, 0.6], legB: [-0.2, 0.4], armA: [3.0, 0], armB: [2.8, 0], armC: [2.5, 0.3], armD: [2.3, 0.3] }),
    step(f, a, dt, inp) { return stepCrossChop(f, a, dt, inp); },
    floatWhile(f, a) { return a.phase === 'active' && a.t >= 0.26 && a.t < 0.36; } },

  // REVENGE (down K): counter stance. Any hit (that isn't an ultimate) during it does NO damage: he answers with a
  // small fire blast and goes into BLAZE MODE - on fire, hitting harder for a while (see BLAZE below).
  downRanged: { name: 'Revenge', startup: 0.04, active: 0.5, endlag: 0.34, landLag: 0.1, revengeCounter: true, noClash: true,
    wind: pose({ lean: -0.1, bob: -6, legA: [0.6, 0.5], legB: [-0.5, 0.2], armA: [1.0, -1.8], armB: [0.7, -1.9] }),
    strike: pose({ lean: -0.15, bob: -10, legA: [0.75, 0.7], legB: [-0.65, 0.3], armA: [2.2, -1.8], armB: [1.9, -2.0], armC: [1.1, -1.9], armD: [0.8, -2.0] }),   // flexing, daring them
    step(f, a, dt) {
      if (a.phase === 'active' && Math.random() < dt * 36) burst(f.x + (Math.random() - 0.5) * 40, f.y - 10 - Math.random() * 70, FIRE, 1, Math.PI / 2, 0.4, 100, { grav: -200 });
      return false;
    } },
  // (the old Falcon Kick down special - not used any more)
  falconKick: { name: 'Falcon Kick', startup: 0.12, active: 0.32, endlag: 0.34, landLag: 0.24, lunge: 1250, lungeFriction: 0.22,
    hitboxes: [{ x: 46, y: -24, r: 30, dmg: 10, base: 430, growth: 6.2, angle: 38 },
               { x: 20, y: -32, r: 24, dmg: 9, base: 380, growth: 5.2, angle: 40 }],
    wind: pose({ bob: -10, lean: -0.35, legA: [1.3, 1.6], legB: [-0.4, 0.6], armA: [-1.0, -0.6], armB: [-1.2, -0.4], armC: [-0.8, -0.5], armD: [-1.0, -0.4] }),
    strike: pose({ bob: -26, lean: -0.6, legA: [1.75, 0.02], legB: [0.35, 1.6], armA: [-2.2, 0.2], armB: [-2.4, 0.2], armC: [-1.9, 0.2], armD: [-2.1, 0.2] }),   // leaning back, leg locked out
    fire(f, mult, c, a) {
      if (!f.ground) { f.vx = f.face * 950; f.vy = 1350; }      // in the air: diving kick
      burst(f.x - f.face * 20, f.y - 20, FIRE, 16, f.face > 0 ? Math.PI : 0, 0.5, 420, { grav: -150 });
      sfx.whoosh(true);
    },
    step(f, a, dt) {
      if (a.phase === 'active') {
        if (!f.ground) f.vy = Math.max(f.vy, 1100);              // keeps diving
        if (Math.random() < dt * 70) burst(f.x + f.face * 40, f.y - 22, FIRE, 1, f.face > 0 ? Math.PI : 0, 0.5, 220, { grav: -200 });   // flaming leg
        if (f.ground && Math.random() < dt * 30) dust(f.x, f.y, 2, 1);
      }
      return false;
    } },
  // The counter-blast fired when Revenge catches a hit (not pressed directly)
  revengeBlast: { name: 'Revenge!', startup: 0.02, active: 0.12, endlag: 0.24, noRevenge: true, noClash: true, impactOnHit: true,
    hitboxes: [{ x: 30, y: -56, r: 62, dmg: 3, base: 300, growth: 1.6, angle: 45 }, { x: -30, y: -56, r: 62, dmg: 3, base: 300, growth: 1.6, angle: 135 }],   // (small: the reward is BLAZE MODE)
    wind: pose({ lean: -0.2, bob: -10, legA: [0.7, 0.7], legB: [-0.6, 0.3], armA: [2.0, -1.6], armB: [1.7, -1.8], armC: [1.0, -1.8], armD: [0.7, -1.9] }),
    strike: pose({ lean: 0, bob: -4, legA: [0.5, 0.3], legB: [-0.5, 0.3], armA: [2.4, 0], armB: [-2.4, 0], armC: [1.9, 0], armD: [-1.9, 0] }),
    fire(f) { burst(f.x, f.y - 56, FIRE, 40, 0, Math.PI, 700, { grav: -300 }); ring(f.x, f.y - 56); ring(f.x, f.y - 30); } },
};
// CAPTAIN HEEL'S DROPKICKS reach further (they felt short): every dropkick's hitboxes are bigger and further out
for (const k of ['sideGround', 'dashAttack', 'dropkickAir', 'bair']) for (const h of (AIDEN_MOVES[k] && AIDEN_MOVES[k].hitboxes) || []) {
  h.r = Math.round(h.r * 1.3); if (Math.abs(h.x) > 20) h.x = Math.round(h.x * 1.18);
}

const LARIAT_HOLD_MAX = 4;   // Darkest Lariat: the longest you can keep it spinning by holding K (seconds) (9 -> 4)
// ---------------- REVENGE -> BLAZE MODE ----------------
// Catching a hit with Revenge puts him in BLAZE MODE for `time` seconds: every hit he lands does +25% damage
// (+1.5% per % he absorbed, up to +50%). Countering again while blazing tops the timer back up.
const REVENGE = { perHit: 0.25, perDmg: 0.015, max: 0.5, time: 8 };
function triggerRevenge(f, h, dirSign, dmg, hx, hy) {
  f.revenge = Math.min(REVENGE.max, Math.max(f.revenge || 0, REVENGE.perHit + dmg * REVENGE.perDmg));
  f.revengeT = REVENGE.time;
  f.hitFlash = 0.1;
  f.face = -dirSign || f.face;                          // turn to face whoever hit him
  const m = AIDEN_MOVES.revengeBlast;
  f.action = { type: 'attack', key: 'revengeBlast', move: m, btn: 'spc', phase: 'startup', t: 0, charge: 0, mult: 1,
               hit: new Set(), air: !f.ground, started: time, noClash: true };
  painTexts.push({ x: f.x, y: f.y - 130, t: 0.8, max: 0.8, text: 'BLAZE MODE!', big: true });
  heelSay(f, 'shout');
  impactFrame = Math.max(impactFrame, 0.1); impactAt = { x: f.x, y: f.y - 56, ang: 0, all: true, focus: true, invert: true };
  hitstop = Math.max(hitstop, 0.14); shake = Math.max(shake, 12);
  burst(hx, hy, FIRE, 20, 0, Math.PI, 500, { grav: -300 });
  sfx.parry(); sfx.clash(true);
}
// a BLAZE MODE hit lands: a burst of flame on them (the boost lasts until the timer runs out, it isn't used up)
function consumeRevenge(f, hx, hy) {
  burst(hx, hy, FIRE, 12, 0, Math.PI, 500, { grav: -300 });
  shake = Math.max(shake, 6);
}

// ---------------- ALOLAN WHIP (side K) ----------------
// All four arms lunge out. Catch someone = he whips them across into the ROPES (a ring corner appears),
// they bounce off and come flying back, and he meets them with a LARIAT. Press K again just as they
// come back (the "NOW!" flash) for a CRITICAL lariat - much stronger. Whiff = long recovery.
// dash: the lunge forward while grabbing (speed x the move's active time ~ 580px = about half the stage)
const WHIP = { reach: 62, r: 34, out: 0.3, bounce: 0.1, back: 0.26, dist: 270, window: 0.16, dash: 1440,   // (dash trimmed a little: 1620 -> 1440)
               hit:  { dmg: 10, base: 420, growth: 6.2, angle: 40 },
               crit: { dmg: 16, base: 540, growth: 7.6, angle: 35, xray: 'RIBS' } };
const ropeFx = [];       // ring ropes drawn in the world (whip corners + the ultimate's ring)
function stepAlolanWhip(f, a, dt, inp) {
  if (!a.whip) {
    // whiffed: brakes hard as the dash ends (no sliding off the stage)
    if (a.phase === 'end' && !a.braked) { a.braked = true; f.vx *= 0.25; }
    // grabbing: catch anyone in reach of the four arms during the active part
    if (a.phase !== 'active') return false;
    // THE DASH: charges forward, arms out, the whole active window
    f.vx = f.face * WHIP.dash;
    if (!f.ground) f.vy = Math.min(f.vy, 60);                 // (holds his height in the air)
    if (f.ground && !f.onPlatform) {                          // stops at the ledge instead of running off
      const edge = f.face > 0 ? STAGE.x + STAGE.w - 14 : STAGE.x + 14;
      if ((f.face > 0 && f.x + f.vx * dt > edge) || (f.face < 0 && f.x + f.vx * dt < edge)) { f.x = edge; f.vx = 0; }
    }
    a.ghostT = (a.ghostT || 0) - dt;
    if (a.ghostT <= 0) { a.ghostT = 0.022; ghosts.push({ fig: figureOf(f), life: 0.2, max: 0.2, color: '#ff8a3c' }); }
    if (f.ground && Math.random() < dt * 40) dust(f.x - f.face * 10, f.y, 2, 1);
    if (Math.random() < dt * 40) burst(f.x - f.face * 20, f.y - 50, FIRE, 1, f.face > 0 ? Math.PI : 0, 0.4, 260, { grav: -100 });
    const gx = f.x + f.face * WHIP.reach * 0.7, gy = f.y - 55;
    ubSweep(f, gx, gy, WHIP.r, 8 * powerOf(f), f.face, a, 'grab');
    for (const t of fighters) {
      if (t === f || allies(f, t) || t.respawnTimer > 0 || t.halo > 0 || isIntangible(t) || unstoppable(t) || rockCommitted(t)) continue;
      const ta = t.action;
      if (ta && ['grabbed', 'holding', 'thrown', 'whipped', 'ultVictim', 'ultSeq'].includes(ta.type)) continue;
      if (!circleHitsFighter(gx, gy, WHIP.r, t)) continue;
      if (grabParried(f, t, gx, gy)) return true;
      // CAUGHT (shields don't stop it - it's a grab)
      t.shielding = false; t.vx = t.vy = 0;
      t.action = { type: 'whipped', t: 0, holder: f, spin: 0 };
      let rope = f.x + f.face * WHIP.dist;
      rope = clamp(rope, STAGE.x - 60, STAGE.x + STAGE.w + 60);
      if (Math.abs(rope - f.x) < 140) rope = f.x + f.face * 140;
      a.whip = { t: 0, victim: t, rope, y: f.y, pressed: false, done: false };
      a.whipVictim = t;
      ropeFx.push({ x: rope + f.face * 18, y: f.y, dir: f.face, len: 170, stretch: 0, life: 1.3, max: 1.3 });
      a.whip.fx = ropeFx[ropeFx.length - 1];
      sfx.grab(); hitstop = Math.max(hitstop, 0.06); shake = Math.max(shake, 5);
      burst(gx, gy, ['#ffffff', '#ffd23f'], 8, 0, Math.PI, 300, { grav: 200 });
      return true;
    }
    return false;
  }
  // the whip sequence
  const W = a.whip, v = W.victim;
  W.t += dt;
  f.vx = 0; if (!f.ground) f.vy = 0;
  if (!v.action || v.action.type !== 'whipped' || v.respawnTimer > 0) { endWhip(f, a); return true; }
  const T1 = WHIP.out, T2 = T1 + WHIP.bounce, T3 = T2 + WHIP.back;
  const near = f.x + f.face * 46;
  v.vx = v.vy = 0; v.y = W.y;
  if (W.t < T1) {                                           // hurled across into the ropes
    const k = easeOut(W.t / T1);
    v.x = lerp(near, W.rope, k); v.face = -f.face; v.action.spin = -f.face * 0.5;
    a.poseOverride = pose({ lean: 0.5, bob: -8, legA: [1.0, 0.7], legB: [-0.85, 0.1], armA: [1.7, 0], armB: [1.6, 0.05], armC: [1.5, 0.1], armD: [1.45, 0.1] });
  } else if (W.t < T2) {                                    // the ropes stretch and fling them back
    const k = (W.t - T1) / WHIP.bounce;
    W.fx.stretch = Math.sin(k * Math.PI) * 26;
    v.x = W.rope + f.face * W.fx.stretch; v.action.spin = f.face * 0.4;
    if (!W.boing) { W.boing = true; sfx.whoosh(true); dust(v.x, v.y, 6, 1); }
    a.poseOverride = pose({ lean: -0.15, bob: -12, legA: [0.85, 0.9], legB: [-0.75, 0.3], armA: [-1.6, -0.6], armB: [0.6, -1.9], armC: [0.4, -1.6], armD: [0.2, -1.6] });   // winds the lariat arm back
  } else {                                                  // coming back... LARIAT!
    W.fx.stretch = 0;
    const k = clamp((W.t - T2) / WHIP.back, 0, 1);
    v.x = lerp(W.rope, near + f.face * 6, k * k); v.action.spin = f.face * 0.25; v.face = -f.face;
    const inWindow = W.t >= T3 - WHIP.window;
    if (inWindow && !W.cue) { W.cue = true; painTexts.push({ x: f.x + f.face * 40, y: f.y - 140, t: WHIP.window + 0.05, max: WHIP.window + 0.05, text: 'NOW!', big: false }); }
    if ((inp.spcTap || f.spcBuf > 0) && !W.pressed) {      // timing press
      W.pressed = true; f.spcBuf = 0;
      W.perfect = inWindow;
    }
    a.poseOverride = pose({ lean: -0.2, bob: -12, legA: [0.85, 0.9], legB: [-0.75, 0.3], armA: [-1.7, -0.5], armB: [0.6, -1.9], armC: [-1.2, -0.6], armD: [0.2, -1.6] });
    if (W.t >= T3) {
      // LARIAT
      const crit = !!W.perfect;
      v.action = null;
      knock(v, crit ? WHIP.crit : WHIP.hit, f.face, powerOf(f), v.x, v.y - 60);
      if (f.revenge > 0) consumeRevenge(f, v.x, v.y - 60);
      burst(v.x, v.y - 60, FIRE, crit ? 40 : 18, Math.PI / 2, 1.2, crit ? 700 : 450, { grav: -250 });
      painTexts.push({ x: v.x, y: v.y - 120, t: 0.7, max: 0.7, text: crit ? 'CRITICAL LARIAT!' : 'LARIAT!', big: crit });
      if (crit) {
        impactFrame = Math.max(impactFrame, 0.14); impactAt = { x: v.x, y: v.y - 60, ang: 0, all: true, focus: true, invert: true };
        hitstop = Math.max(hitstop, 0.2); shake = Math.max(shake, 22);
      }
      a.poseOverride = pose({ lean: 0.4, bob: -10, legA: [0.95, 0.7], legB: [-0.8, 0.1], armA: [1.6, 0], armB: [0.3, -1.4], armC: [1.4, 0.1], armD: [0.1, -1.3] });
      a.lariatPose = a.poseOverride;
      endWhip(f, a, true);
    }
  }
  return true;
}
function endWhip(f, a, landed) {
  a.whip = null; a.whipVictim = null;
  a.phase = 'end'; a.t = 0; a.hit.add('whip');              // (counts as a hit: no whiff lag)
  if (!landed) a.poseOverride = null;
}

// ---------------- CROSS CHOP (up K) - his recovery ----------------
// Leaps straight up, hangs for a moment with his arms crossed over his head, then DIVES down at an angle.
// ANYONE he touches at any point (as he starts it, on the way up, at the top, on the way down) gets GRABBED and
// carried along with him. When he hits the floor: a big shockwave - the one he's holding takes the full slam,
// and everyone else near the landing gets hit too. Once per trip in the air.
const CROSS_CHOP = { grabR: 50, aoe: 140, maxDrop: 360,             // maxDrop: the furthest the dive carries him down
                     held: { dmg: 14, base: 460, growth: 6.6, angle: 70 },     // the one he carried down with him
                     near: { dmg: 10, base: 400, growth: 5.6, angle: 60 },     // everyone else in the shockwave
                     drop: { dmg: 4,  base: 260, growth: 2,   angle: 80 } };   // never reached the floor: let go
// COLBY'S JAJANKEN: ROCK - once he's picked it (wind-up, the punch, the hold) no grab can take him: it goes straight through
const rockCommitted = t => !!(t && t.action && t.action.type === 'attack' && t.action.key === 'jjRock' && t.action.phase !== 'end');
const canBeGrabbed = (f, t) => t !== f && !allies(f, t) && !guanyinClone(f) && t.respawnTimer <= 0 && !(t.halo > 0) && !isIntangible(t) && !t.dead && !(t.poofT > 0) && !unstoppable(t) && !rockCommitted(t) &&
  !(t.action && ['grabbed', 'holding', 'thrown', 'whipped', 'impaled', 'ultVictim', 'ultSeq', 'timeStop', 'shipUlt', 'broadside'].includes(t.action.type));
// Only someone STANDING ON THE GROUND gets grabbed. Someone IN THE AIR just gets HIT and dragged along with him.
// (Either way a well-timed Z vanish dodges it - you're intangible, so it can't catch you.)
const CROSS_CHOP_AIR_HIT = 4;                                   // damage for clipping someone in the air
function crossChopGrab(f, a) {
  if (a.held) return;
  const gx = f.x + f.face * 26, gy = f.y - 60;
  for (const t of fighters) {
    if (!canBeGrabbed(f, t) || !circleHitsFighter(gx, gy, CROSS_CHOP.grabR, t)) continue;
    if (a.escaped && a.escaped.has(t)) continue;                // (Z-vanished out of it: not caught again this time)
    if (grabParried(f, t, gx, gy)) return true;
    const air = !t.ground;
    t.shielding = false; t.vx = t.vy = 0;
    t.action = { type: 'whipped', t: 0, holder: f, spin: 0, drag: air };   // (held / dragged: moved by him every frame)
    a.held = t; a.whipVictim = t;
    if (air) {                                                  // a hit, not a grab
      t.damage += CROSS_CHOP_AIR_HIT * powerOf(f); if (!t.transformed) t.ult = Math.min(ULT_MAX, (t.ult || 0) + CROSS_CHOP_AIR_HIT);
      t.hitFlash = 0.08; sfx.hit(0.6); burst(gx, gy, FIRE, 10, 0, Math.PI, 360, { grav: -150 });
      hitstop = Math.max(hitstop, 0.05); shake = Math.max(shake, 6);
    } else {
      painTexts.push({ x: t.x, y: t.y - 130, t: 0.5, max: 0.5, text: 'GOTCHA!', big: false });
      sfx.grab(); hitstop = Math.max(hitstop, 0.06); shake = Math.max(shake, 6);
      burst(gx, gy, ['#ffffff', '#ffd23f'], 10, 0, Math.PI, 320, { grav: 200 });
    }
    return;
  }
}
function carryHeld(f, a, diving) {
  const v = a.held;
  if (!v) return;
  if (!v.action || v.action.type !== 'whipped' || v.action.holder !== f || v.respawnTimer > 0) { a.held = null; a.whipVictim = null; return; }
  v.vx = v.vy = 0; v.face = -f.face;
  v.x = f.x + f.face * (diving ? 40 : 34); v.y = f.y + (diving ? 10 : -8);
  v.action.spin = diving ? f.face * 0.9 : -f.face * 0.3;
}
function stepCrossChop(f, a, dt, inp) {
  if (a.phase === 'startup') { crossChopGrab(f, a); carryHeld(f, a, false); return false; }   // (grabs right as he starts it, too)
  if (a.phase !== 'active') return false;
  if (!a.cc) {
    a.cc = true;
    if (!f.upSpecialUsed) { f.vy = -1450; burst(f.x, f.y, FIRE, 16, Math.PI / 2, 0.9, 500, { grav: -100 }); }
    else f.vy = Math.min(f.vy, -200);                          // already used in the air: no extra height
    f.upSpecialUsed = true; f.ground = false; f.y -= 2;
    a.air = false;                                             // (he handles his own landing - the slam below)
  }
  crossChopGrab(f, a);
  if (a.t < 0.26) {                                            // rising
    f.vx = approach(f.vx, (inp.dir || 0) * 260, 2000 * dt);
    a.poseOverride = a.held ? pose({ lean: -0.1, legA: [0.4, 0.6], legB: [-0.2, 0.4], grip: [36, -60] })
                            : pose({ lean: -0.1, legA: [0.4, 0.6], legB: [-0.2, 0.4], armA: [3.0, 0], armB: [2.8, 0], armC: [2.5, 0.3], armD: [2.3, 0.3] });
    carryHeld(f, a, false);
  } else if (a.t < 0.36) {                                     // hang, arms crossed over his head
    f.vx = 0; f.vy = 0;
    a.poseOverride = a.held ? pose({ lean: 0.1, bob: -4, legA: [0.9, 1.5], legB: [0.4, 1.1], grip: [36, -60] })
                            : pose({ lean: 0.1, bob: -4, legA: [0.9, 1.5], legB: [0.4, 1.1], armA: [3.4, 0.9], armB: [2.4, -0.9], armC: [2.0, -1.2], armD: [1.6, -1.2] });
    carryHeld(f, a, false);
  } else {                                                     // DIVE
    if (!a.dove) { a.dove = true; a.diveY0 = f.y; sfx.whoosh(true); }
    // (like Incineroar's: the dive only goes so far - from way up high it ends partway down instead of carrying him
    //  all the way to the floor or the bottom of the screen)
    if (!f.ground && f.y - a.diveY0 > CROSS_CHOP.maxDrop) {
      if (a.held) { const v = a.held; v.action = null; knock(v, CROSS_CHOP.drop, f.face, powerOf(f), v.x, v.y - 40); a.held = null; a.whipVictim = null; }
      f.vx *= 0.3; f.vy = 200;
      a.phase = 'end'; a.t = 0; a.poseOverride = null;
      return true;
    }
    f.vx = f.face * 640; f.vy = 1500;
    a.ghostT = (a.ghostT || 0) - dt;
    if (a.ghostT <= 0) { a.ghostT = 0.025; ghosts.push({ fig: figureOf(f), life: 0.18, max: 0.18, color: '#ff8a3c' }); }
    if (Math.random() < dt * 60) burst(f.x, f.y - 40, FIRE, 1, Math.PI / 2 + f.face * 0.6, 0.4, 200, { grav: -150 });
    a.poseOverride = a.held ? pose({ lean: 0.85, legA: [-0.4, 0.4], legB: [-0.7, 0.3], grip: [40, -20] })
                            : pose({ lean: 0.85, bob: 0, legA: [-0.4, 0.4], legB: [-0.7, 0.3], armA: [1.9, 0.5], armB: [1.4, -0.5], armC: [1.6, 0.3], armD: [1.2, -0.3] });
    carryHeld(f, a, true);
    if (f.ground && a.t > 0.38) {                             // SLAMS into the floor
      crossChopSlam(f, a);
      a.phase = 'end'; a.t = 0; f.vx *= 0.2; a.hit.add('slam');
      a.poseOverride = pose({ lean: 0.6, bob: -20, legA: [1.0, 1.6], legB: [-0.6, 1.0], armA: [1.6, 0.3], armB: [1.3, 0.3], armC: [1.1, 0.3], armD: [0.9, 0.3] });
      return true;
    }
  }
  if (a.t >= AIDEN_MOVES.upRanged.active) {                  // never reached the floor (off stage): lets go of them
    if (a.held) { const v = a.held; v.action = null; knock(v, CROSS_CHOP.drop, f.face, powerOf(f), v.x, v.y - 40); a.held = null; a.whipVictim = null; }
    a.phase = 'end'; a.t = 0;
  }
  return true;
}
function crossChopSlam(f, a) {
  const gy = f.y, cx = f.x + f.face * 30, v = a.held;
  if (v) {                                                     // the one he carried: driven into the floor
    a.held = null; a.whipVictim = null;
    v.action = null; v.x = f.x + f.face * 40; v.y = gy;
    painfulSlam(v, v.x, gy, 1, true);
    knock(v, CROSS_CHOP.held, f.face, powerOf(f), v.x, gy - 30);
    if (f.revenge > 0) consumeRevenge(f, v.x, gy - 30);
  }
  ubSweep(f, cx, gy - 20, CROSS_CHOP.aoe, CROSS_CHOP.near.dmg * powerOf(f), f.face, {}, 'w');
  for (const t of fighters) {                                  // the shockwave: everyone else close by
    if (t === v || !canBeGrabbed(f, t) || !circleHitsFighter(cx, gy - 20, CROSS_CHOP.aoe, t)) continue;
    applyHit(t, CROSS_CHOP.near, Math.sign(t.x - cx) || f.face, powerOf(f), t.x, t.y - 30, { fighter: f });
  }
  shake = Math.max(shake, 18); dust(f.x, gy, 22, 2.8); ring(cx, gy - 10); ring(cx, gy - 30);
  for (const d of [1, -1]) burst(cx + d * 30, gy - 6, FIRE, 16, Math.PI / 2 - d * 0.7, 0.5, 520, { grav: -100 });
  cracks.push({ x: cx, y: gy, life: 3, max: 3, seed: Math.random() * 1000, size: 1.3 });
  impactFrame = Math.max(impactFrame, 0.08); impactAt = { x: cx, y: gy - 20, ang: Math.PI / 2, all: false, focus: true, fire: true };
  sfx.slam(); sfx.clash(true);
}

// ---------------- TURNBUCKLE ELBOW DROP (down J) ----------------
// A ring corner appears behind him and he climbs onto the ropes. Charging = climbing higher (first rope -> the top
// turnbuckle). Let go = he leaps off and drives his elbow into the mat: a fiery shockwave around where he lands.
// Higher up = a longer leap, a bigger shockwave and more damage.
const TURNBUCKLE = { low: 40, high: 112, dist: 150, distHigh: 230, dive: 0.36, aoe: 110, aoeHigh: 170,
                     hit: { dmg: 13, base: 440, growth: 6.4, angle: 68 } };
// ---------------- ANCHOR SLAM (down J) ----------------
// Where the anchor is: its GRIP (his hands) relative to him, and the angle its shaft points (from the grip to the
// flukes), worked out in "facing" space (phi: 0 = straight ahead, -PI/2 = straight up) and mirrored when he faces left.
function anchorPlace(f, a) {
  const T = a.phase === 'active' ? a.t : -1, F = f.face, lerpG = (p, q, k) => [lerp(p[0], q[0], k), lerp(p[1], q[1], k)];
  const UP = [-4, -118], FRONT = [34, -56], BACK = [-34, -56];
  const phiUp = -Math.PI / 2 - 0.5, phiFront = Math.atan2(56, 52), phiBack = Math.atan2(56, -52) - Math.PI * 2;   // (back: the long way, OVER the top)
  let g, phi, alpha = 1;
  if (a.phase === 'startup' || a.phase === 'charge') { g = UP; phi = phiUp; }
  else if (a.phase === 'active') {
    if (T < ANCHOR.front) { const k = Math.pow(T / ANCHOR.front, 2); g = lerpG(UP, FRONT, k); phi = lerp(phiUp, phiFront, k); }                 // swing down in front
    else if (T < ANCHOR.front + 0.1) { g = FRONT; phi = phiFront; }                                                                          // (stuck in the floor)
    else if (T < ANCHOR.back) {                                                                                                              // heaved up and OVER to the back
      const k = easeInOut((T - ANCHOR.front - 0.1) / (ANCHOR.back - ANCHOR.front - 0.1));
      g = k < 0.5 ? lerpG(FRONT, UP, k * 2) : lerpG(UP, BACK, k * 2 - 1); phi = lerp(phiFront, phiBack, k);
    } else { g = BACK; phi = phiBack; }
  } else {                                                                                                                                   // putting it away
    const k = clamp(a.t / 0.22, 0, 1); g = lerpG(BACK, [-10, -84], k); phi = lerp(phiBack, -Math.PI / 2 - Math.PI * 2 + 0.3, k); alpha = 1 - k;
  }
  const th = F > 0 ? phi : Math.PI - phi;
  return { x: f.x + g[0] * F, y: f.y + g[1], gx: g[0], gy: g[1], th, alpha };
}
// THE WHOLE ANCHOR HITS: every frame it's swinging, its shank, crown and flukes are all hitboxes (not just where it
// lands). h = the hit it does, dir = which way it sends them, group = once per swing (shares the move's hit list).
function anchorBodyHit(f, a, A, h, dir, group) {
  const c = Math.cos(A.th), s = Math.sin(A.th), sc = A.scale || 1;
  const pts = [[14, 18], [40, 20], [64, 24], [74, 32]];           // [distance along it from his hands, radius] - fatter at the flukes
  for (const [d, r] of pts) if (ubSweep(f, A.x + c * d * sc, A.y + s * d * sc, r * sc, h.dmg * a.mult * powerOf(f), dir, a, 'anchor' + group)) break;   // (the ULT BALL)
  for (const t of fighters) {
    const key = fighters.indexOf(t) + ':' + group;
    if (t === f || a.hit.has(key) || allies(f, t) || t.dead || t.poofT > 0 || t.respawnTimer > 0) continue;
    for (const [d, r] of pts) {
      const px = A.x + c * d * sc, py = A.y + s * d * sc;
      if (!circleHitsFighter(px, py, r * sc, t)) continue;
      if (applyHit(t, h, dir, a.mult * powerOf(f), px, py, { fighter: f })) {
        a.hit.add(key);
        burst(px, py, ['#8d8d9a', '#ffffff', '#ffd23f'], 10, 0, Math.PI, 420, { grav: 300 });
        shake = Math.max(shake, 10); sfx.clash(false);
      }
      break;
    }
  }
}
function stepAnchorSlam(f, a, dt) {
  const A = anchorPlace(f, a);
  a.anchor = A;                                                 // (drawn by drawAnchors)
  if (a.phase === 'active') {                                   // the whole anchor hits, the entire swing (front swing, then back)
    const back = a.t >= ANCHOR.front + 0.1, hb = f.moveset.downGround.hitboxes;
    anchorBodyHit(f, a, A, back ? hb[2] : hb[0], back ? -f.face : f.face, back ? 1 : 0);
  }
  const back = a.phase === 'active' && a.t > ANCHOR.front + 0.15, crouch = a.phase === 'active' && (Math.abs(a.t - ANCHOR.front) < 0.06 || a.t > ANCHOR.back - 0.02);
  a.poseOverride = pose({ lean: back ? -0.45 : a.phase === 'active' ? 0.45 : -0.3, bob: crouch ? -18 : -6,
                          legA: [0.85, 0.7], legB: [-0.8, 0.35], grip: [A.gx, A.gy + 4], lowFree: false });
  if (a.phase === 'active') {
    for (const [key, at, side] of [['slamF', ANCHOR.front, 1], ['slamB', ANCHOR.back, -1]]) {
      if (a.t >= at && !a[key]) {                               // THUD - it hits the floor
        a[key] = true;
        const x = f.x + side * f.face * ANCHOR.reach;
        dust(x, f.y, 18, 2.6); ring(x, f.y - 10);
        burst(x, f.y - 8, FIRE, 16, Math.PI / 2, 0.8, 520, { grav: -200 });
        burst(x, f.y - 6, ['#5a5a66', '#8a8a96', '#2a2a30'], 10, Math.PI / 2, 1.0, 420, { grav: 1400 });
        cracks.push({ x, y: f.y, life: 3, max: 3, seed: Math.random() * 1000, size: 1.4 });
        shake = Math.max(shake, 16); camPunch = 0.6; sfx.slam(); sfx.huge();
      }
    }
    if (a.t > ANCHOR.front + 0.1 && a.t < ANCHOR.back && !a.swungOver) { a.swungOver = true; sfx.whoosh(true); }
  }
  return false;
}
// ANCHOR ARC (up J): from low in front, up over his head, down behind - the whole anchor hitting all the way round
function stepAnchorArc(f, a, dt) {
  const F = f.face, lerpG = (p, q, k) => [lerp(p[0], q[0], k), lerp(p[1], q[1], k)];
  const LOW = [34, -44], TOP = [-2, -118], BACK = [-30, -60];
  const phiLow = Math.atan2(30, 60), phiBack = Math.atan2(30, -60) - Math.PI * 2;   // pointing out forward-down... round the top... back-down
  let g, phi, alpha = 1;
  const ARC_T = a.move.arcTime || ANCHOR_ARC.time;                                       // (the up air swings a bit faster)
  if (a.phase !== 'active' && a.phase !== 'end') { g = LOW; phi = phiLow; }              // (wound up low in front while charging)
  else if (a.phase === 'active') {
    const k = easeInOut(clamp(a.t / ARC_T, 0, 1));
    g = k < 0.5 ? lerpG(LOW, TOP, k * 2) : lerpG(TOP, BACK, k * 2 - 1); phi = lerp(phiLow, phiBack, k);
  } else { const k = clamp(a.t / 0.2, 0, 1); g = lerpG(BACK, [-12, -80], k); phi = phiBack; alpha = 1 - k; }   // ...and away
  const A = { x: f.x + g[0] * F, y: f.y + g[1], th: F > 0 ? phi : Math.PI - phi, alpha, scale: 0.92 };
  a.anchor = A;
  const k = a.phase === 'active' ? a.t / ARC_T : a.phase === 'end' ? 1 : 0;
  const legs = f.ground ? { legA: [0.75, 0.6], legB: [-0.65, 0.35] } : { legA: [1.0, 1.6], legB: [0.45, 1.3] };   // (in the air: knees tucked)
  a.poseOverride = pose({ lean: lerp(0.35, -0.35, k), bob: a.phase === 'active' ? -4 : -12, ...legs, grip: [g[0], g[1] + 4], lowFree: false });
  if (a.phase === 'active') {
    const h = a.move.hitboxes[0];                                                         // (this move's hit: up J or up air)
    anchorBodyHit(f, a, A, h, F, 0);
    if (!a.swooshed) { a.swooshed = true; sfx.whoosh(true); }
    if (Math.random() < dt * 50) ghosts.push({ fig: figureOf(f), life: 0.12, max: 0.12, color: '#8d8d9a' });
  }
  return false;
}
// the anchor itself (world space): a big iron ship's anchor - ring at the top, a crossbar (stock), the long shank,
// and the curved arms with spade flukes at the bottom
function drawAnchorAt(x, y, th, alpha = 1, scale = 1) {
  const iron = sketch ? '#1b1b1b' : '#3c3c46', hi = sketch ? '#1b1b1b' : '#8d8d9a';
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.rotate(th); ctx.scale(scale, scale);
  ctx.lineCap = 'round'; ctx.strokeStyle = iron;
  ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(-16, 0, 6, 0, Math.PI * 2); ctx.stroke();            // the ring
  ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(78, 0); ctx.stroke();           // the shank
  ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(4, -15); ctx.lineTo(4, 15); ctx.stroke();           // the stock
  ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(56, -30); ctx.quadraticCurveTo(90, 0, 56, 30); ctx.stroke();   // the arms
  ctx.fillStyle = iron;
  for (const s of [1, -1]) { ctx.beginPath(); ctx.moveTo(56, s * 30); ctx.lineTo(48, s * 40); ctx.lineTo(66, s * 34); ctx.closePath(); ctx.fill(); }   // flukes
  if (!sketch) { ctx.strokeStyle = hi; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-4, -2); ctx.lineTo(70, -2); ctx.stroke(); }   // a glint along it
  ctx.restore();
}
function stepTurnbuckle(f, a, dt, inp) {
  if (!a.tb) {                                                 // the ring corner pops up behind him
    const s = f.onPlatform || STAGE;
    const postX = clamp(f.x - f.face * 30, s.x + 12, s.x + s.w - 12);
    ropeFx.push({ x: postX, y: f.y, dir: -f.face, len: 120, stretch: 0, life: 2, max: 2 });
    a.tb = { gy: f.y, postX, surf: s, fx: ropeFx[ropeFx.length - 1], h: 0 };
    dust(postX, f.y, 10, 1.6); sfx.slam();
  }
  const T = a.tb;
  T.fx.life = Math.max(T.fx.life, 0.6);                        // (stays up while he's using it)
  const onRope = () => { f.x = T.postX + f.face * 8; f.y = T.gy - T.h; f.vx = 0; f.vy = 0; f.ground = false; };
  if (a.phase === 'startup' || a.phase === 'charge') {
    const cf = a.phase === 'charge' ? clamp(a.charge / MAX_CHARGE, 0, 1) : 0;
    const want = a.phase === 'startup' ? TURNBUCKLE.low * clamp(a.t / 0.12, 0, 1) : lerp(TURNBUCKLE.low, TURNBUCKLE.high, cf);
    if (want > T.h + 1 && a.phase === 'charge' && Math.floor(want / 24) !== Math.floor(T.h / 24)) sfx.step();   // climbing rope to rope
    T.h = want;
    onRope();
    const top = cf >= 1;
    a.poseOverride = top ? pose({ lean: -0.1, bob: -4, legA: [0.35, 0.2], legB: [-0.3, 0.15], armA: [2.5, -1.7], armB: [2.2, -1.8], armC: [1.4, -2.0], armD: [1.1, -2.1] })   // FLEX up top
                         : pose({ lean: 0.2, bob: -10 + Math.sin(a.t * 18) * 2, legA: [1.0, 1.5], legB: [-0.3, 1.2], armA: [2.6, 0.6], armB: [2.2, 0.5], armC: [1.6, 0.4], armD: [1.4, 0.4] });   // climbing
    if (top && !a.tbTop) { a.tbTop = true; burst(f.x, f.y - 60, FIRE, 24, Math.PI / 2, 1.0, 400, { grav: -300 }); ring(f.x, f.y - 50); sfx.parry(); }
    return false;                                              // (charging works as usual)
  }
  if (a.phase === 'active') {
    if (!a.leap) {
      const cf = clamp((T.h - TURNBUCKLE.low) / (TURNBUCKLE.high - TURNBUCKLE.low), 0, 1);
      const s = T.surf, dist = lerp(TURNBUCKLE.dist, TURNBUCKLE.distHigh, cf);
      a.leap = { x0: f.x, y0: f.y, x1: clamp(f.x + f.face * dist, s.x + 12, s.x + s.w - 12), cf, arc: 60 + 60 * cf };
      sfx.whoosh(true); dust(f.x, f.y, 6, 1);
    }
    const L = a.leap, k = clamp(a.t / TURNBUCKLE.dive, 0, 1);
    f.x = lerp(L.x0, L.x1, k); f.y = lerp(L.y0, T.gy, k * k) - Math.sin(k * Math.PI) * L.arc; f.vx = 0; f.vy = 0; f.ground = false;
    a.poseOverride = pose({ lean: 1.25, legA: [-0.3, 0.5], legB: [-0.6, 0.4], armA: [0.1, -2.5], armB: [-0.4, -2.2], armC: [0.6, -1.4], armD: [0.3, -1.4] });   // elbow pointed down
    if (Math.random() < dt * 60) ghosts.push({ fig: figureOf(f), life: 0.16, max: 0.16, color: '#ff8a3c' });
    if (k >= 1) {                                              // ELBOW INTO THE MAT
      f.y = T.gy; f.ground = true; f.onPlatform = T.surf === STAGE ? null : T.surf;
      const R = lerp(TURNBUCKLE.aoe, TURNBUCKLE.aoeHigh, L.cf), cx = f.x + f.face * 24;
      const h = { ...TURNBUCKLE.hit, dmg: TURNBUCKLE.hit.dmg * (1 + 0.3 * L.cf) };
      ubSweep(f, cx, T.gy - 20, R, h.dmg * a.mult * powerOf(f), f.face, {}, 'w');
      for (const t of fighters) {
        if (!canBeGrabbed(f, t) || !circleHitsFighter(cx, T.gy - 20, R, t)) continue;
        applyHit(t, h, Math.sign(t.x - cx) || f.face, a.mult * powerOf(f), t.x, t.y - 30, { fighter: f });
        if (f.revenge > 0) consumeRevenge(f, t.x, t.y - 30);
      }
      shake = Math.max(shake, 14 + 10 * L.cf); dust(cx, T.gy, 18 + 14 * L.cf, 2 + L.cf); ring(cx, T.gy - 10);
      if (L.cf > 0.5) ring(cx, T.gy - 30);
      for (let n = -2; n <= 2; n++) burst(cx + n * R * 0.3, T.gy - 6, FIRE, 8, Math.PI / 2, 0.5, 380 + 300 * L.cf, { grav: -250 });
      cracks.push({ x: cx, y: T.gy, life: 3, max: 3, seed: Math.random() * 1000, size: 1 + L.cf });
      impactFrame = Math.max(impactFrame, 0.06 + 0.06 * L.cf); impactAt = { x: cx, y: T.gy - 20, ang: Math.PI / 2, all: L.cf > 0.7, focus: true, fire: true };
      painTexts.push({ x: cx, y: T.gy - 150, t: 0.7, max: 0.7, text: L.cf > 0.95 ? 'TOP ROPE ELBOW!' : 'ELBOW DROP!', big: L.cf > 0.95 });
      sfx.slam(); sfx.clash(true);
      a.phase = 'end'; a.t = 0; a.hit.add('elbow');
      a.poseOverride = pose({ lean: 0.9, bob: -26, legA: [1.2, 2.0], legB: [0.3, 1.6], armA: [0.2, -2.2], armB: [-0.2, -2.0] });
    }
    return true;
  }
  return false;
}

// ---------------- THROWS ----------------
// back = GIANT SWING: grabs their legs and spins round and round with them, then lets go behind him
// down = BODY SLAM + ELBOW DROP: slams them flat on the floor, hops up and drives an elbow into them
// up   = FOUR-ARM PRESS: hoists them overhead with all four arms, then heaves them straight up
// (their timings/power are added to THROW_ANIM / THROWS further down, next to the other throws)
const INF_FTHROW  = { dmg: 10, base: 460, growth: 7, angle: 35 };   // four-arm toss (stronger forward throw)
const GIANT_SWING_TURNS = 2.5;
function giantSwingAngle(k) { return GIANT_SWING_TURNS * Math.PI * 2 * Math.pow(k, 1.5); }
function stepElbowDrop(f, a, dt) {
  const v = a.victim, F = a.face0;
  if (a.released) { f.vx = approach(f.vx, 0, FRICTION * dt); return; }
  v.vx = v.vy = 0;
  if (a.t < 0.22) {                                           // hoist them up...
    const u = easeOut(a.t / 0.22);
    v.x = f.x + F * lerp(40, 14, u); v.y = f.y - lerp(0, 95, u); a.vspin = -F * lerp(0, 2.6, u);
    f.vx = 0;
    a.pose = pose({ lean: -0.3, bob: -6, legA: [0.5, 0.4], legB: [-0.5, 0.3], grip: gripOn(f, v), lowFree: false });
  } else if (a.t < 0.34) {                                    // ...and SLAM them flat on their back
    const u = (a.t - 0.22) / 0.12;
    v.x = f.x + F * lerp(14, 58, u); v.y = f.y - lerp(95, 0, u * u) + 38 * u; a.vspin = -F * lerp(2.6, Math.PI / 2 + Math.PI, u);
    a.pose = pose({ lean: 0.7, bob: -16, legA: [0.95, 1.3], legB: [-0.7, 0.6], grip: gripOn(f, v) });
    a.vx0 = v.x; a.gy0 = f.y;
  } else {
    if (!a.slammed) {
      a.slammed = true;
      v.y = a.gy0 + 38; v.x = a.vx0;
      painfulSlam(v, v.x, a.gy0, 0, false);                   // (+2% and all the crunch)
      v.damage += 2 * AIDEN_POWER.dmg;
    }
    v.x = a.vx0; v.y = a.gy0 + 38; a.vspin = -F * Math.PI / 2;   // lying flat on the floor
    if (a.t < 0.44) { a.pose = pose({ lean: 0.3, bob: -18, legA: [0.9, 1.6], legB: [-0.4, 1.2], armA: [0.6, -1.6], armB: [0.4, -1.6] }); f.vx = 0; }
    else {
      if (!a.hopped) { a.hopped = true; f.vy = -900; f.ground = false; f.y -= 2; f.vx = F * Math.max(0, (a.vx0 - f.x) * F - 10) / 0.45; sfx.whoosh(true); }
      // in the air: body tips forward, elbow pointed down at them
      a.pose = pose({ lean: 1.25, bob: 0, legA: [-0.3, 0.5], legB: [-0.6, 0.4], armA: [0.1, -2.5], armB: [-0.4, -2.2], armC: [0.6, -1.4], armD: [0.3, -1.4] });
      if ((f.ground && a.t > 0.5) || a.t >= a.rel) {
        a.released = true; f.vx = 0;
        v.action = null; v.drawZ = 0; v.y = a.gy0; v.x = a.vx0;
        painfulSlam(v, v.x, a.gy0, 2, true);
        knock(v, THROWS.elbowDrop, F, f.revenge > 0 ? powerOf(f) : hypePower(f), v.x, a.gy0 - 20);
        if (v.action && v.action.type === 'hitstun' && !v.action.crit) v.action.dur += THROW_HITSTUN_BONUS + 0.08;
        burst(v.x, f.y - 10, FIRE, 26, Math.PI / 2, 1.1, 500, { grav: -250 });
        if (f.revenge > 0) consumeRevenge(f, v.x, f.y - 30);
        a.dur = a.t + 0.22;                                   // short recovery after the drop
        a.pose = pose({ lean: 0.9, bob: -26, legA: [1.2, 2.0], legB: [0.3, 1.6], armA: [0.2, -2.2], armB: [-0.2, -2.0] });
      }
    }
  }
}

// ---------------- FLAME KING'S THROWS ----------------
//  UP   - FLAMING CHOKESLAM: fire bursts out of his hand as he grabs them by the throat, LEAPS up with them, and
//         slams them into the floor - which goes up in a FIRE BOLT aura (his side K) that catches them where they land.
//  SIDE - FLAME TOSS: a long throw out to the side - and as they reach the TOP of it he hurls two fireballs after them.
//  DOWN - FLAME PRESS: a quick body slam onto them, then he CHARGES a flaming aura right there - it burns anyone in
//         it, and the one he slammed is held in it, burning, the whole time it's out.
const FK_THROW = {
  choke: { grab: 0.2, leap: 1250, reach: 330, clear: 60, hold: 30, aura: { R: 105, life: 1.5, tick: 1.3 } },
  toss: { wind: 0.26, ball: { speed: 1500, turn: 16, r: 15, dmg: 3, life: 1.0 }, gap: 0.11, maxWait: 0.6 },
  slam: { hop: 0.2, drop: 0.14, charge: 0.42, aura: { R: 150, life: 2.4, tick: 1.0 } },
};
// a fire aura left by a throw: the Fire Bolt's aura (see fkBoltBlast), sized for the throw, holding the one he threw
function fkThrowAura(f, x, y, v, C) {
  if (!fighters.includes(f)) return null;
  const A = { kind: 'fkBurn', fkZone: true, fromThrow: true, owner: f, x, y, r: C.R, R: C.R, tick: C.tick, vx: 0, vy: 0, life: C.life, max: C.life,
              tickT: FK_BOLT.every, mult: powerOf(f), hit: new Set(), trail: [], color: '#ff6a1a' };   // (the burn adds his rage itself)
  projectiles.push(A);
  if (v && v.action && v.action.type === 'hitstun') { v.fkSafe = -9; fkCatch(A, v); }
  fkFlames(x, y, 46, Math.PI, 680); ring(x, y); ring(x, y - 30); dust(x, y + 50, 8, 1.6);
  shake = Math.max(shake, 12); sfx.blast();
  return A;
}
const fkHandFire = (x, y, n) => { for (let i = 0; i < n; i++) fkEmit(x + (Math.random() - 0.5) * 14, y + (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 160, -60 - Math.random() * 200, 5 + Math.random() * 5, 0.16 + Math.random() * 0.12); };
function stepFkChoke(f, a, dt) {
  const v = a.victim, F = a.face0, T = a.t, C = FK_THROW.choke;
  if (a.released) { f.vx = approach(f.vx, 0, FRICTION * dt); return; }
  v.vx = v.vy = 0; v.face = -F;
  const throat = (dx, dy) => [dx, dy - 82];
  const hold = (dx, dy, spin) => { v.x = f.x + F * dx; v.y = f.y + dy; v.action.spin = spin; };
  if (T < C.grab) {                                           // 1. a hand round their throat - and FIRE bursts out of it
    const u = easeOut(T / C.grab), dy = -26 * u;
    hold(lerp(40, C.hold, u), dy, 0); f.vx = 0;
    a.pose = pose({ lean: -0.1, bob: -6, legA: [0.7, 0.6], legB: [-0.5, 0.3], grip: throat(lerp(40, C.hold, u), dy) });
    fkHandFire(v.x - F * 4, v.y - 82, fkRate(260, dt));
    if (!a.lit) { a.lit = true; fkFlames(v.x, v.y - 82, 16, Math.PI, 360); sfx.whoosh(true); }
    return;
  }
  if (!a.jumped) {                                            // 2. UP into the air with them, still by the throat
    // a PLATFORM over him that he could come down on: he leaps high enough to clear it, and slams them onto it
    let leap = C.leap;
    for (const pl of PLATFORMS) {
      const up = f.y - pl.y;
      if (up <= 20 || up > C.reach || f.x < pl.x + 10 || f.x > pl.x + pl.w - 10) continue;
      leap = Math.max(leap, Math.sqrt(2 * GRAVITY * (up + C.clear)));
    }
    a.jumped = true; a.jT = T; f.vy = -leap; f.ground = false; f.onPlatform = null; f.y -= 2; f.vx = 0;
    dust(f.x, f.y, 16, 2.2); ring(f.x, f.y); fkFlames(f.x, f.y, 18, 0.9, 420); sfx.whoosh(true);
  }
  f.vx = 0;
  const up = f.vy < 0, k = up ? 0 : clamp(f.vy / 1400, 0, 1);  // (rising: held up high - falling: driving them down)
  hold(lerp(C.hold, 46, k), lerp(-34, 26, k), -F * (Math.PI / 2) * k);
  a.pose = up ? pose({ lean: -0.22, bob: -2, legA: [0.85, 1.35], legB: [0.25, 0.95], grip: throat(C.hold, -34) })
              : pose({ lean: lerp(-0.22, 0.8, k), bob: lerp(-2, -18, k), legA: [0.9, 1.3], legB: [-0.4, 0.8], grip: [lerp(C.hold, 24, k), lerp(-116, -26, k)] });
  fkHandFire(v.x - F * 4, v.y - (up ? 82 : lerp(82, 20, k)), fkRate(220, dt));
  if (!up) { f.vy += GRAVITY * 0.6 * dt; a.ghostT = (a.ghostT || 0) - dt;
    if (a.ghostT <= 0) { a.ghostT = 0.03; ghosts.push({ fig: figureOf(f), life: 0.14, max: 0.14, color: '#ff6a1a' }); ghosts.push({ fig: figureOf(v), life: 0.14, max: 0.14, color: '#ffb02e' }); } }
  if ((f.ground && T > a.jT + 0.2) || T >= a.rel) {           // 3. CHOKESLAM - and the floor goes up in flames
    a.released = true;
    const gy = f.y, pl = f.onPlatform;
    const cx = pl ? clamp(f.x + F * 46, pl.x + 14, pl.x + pl.w - 14) : f.x + F * 46;   // (on a platform: slammed down ON it, not off the edge)
    v.action = null; v.x = cx; v.y = gy; if (pl) { v.ground = true; v.onPlatform = pl; }
    painfulSlam(v, cx, gy, 2, true);
    knock(v, THROWS.fkChoke, F, powerOf(f), cx, gy - 30);
    if (v.action && v.action.type === 'hitstun' && !v.action.crit) v.action.dur += THROW_HITSTUN_BONUS;
    addFkStack(v);
    if (f.ground) fkThrowAura(f, cx, gy - 50, v, C.aura);
    cracks.push({ x: cx, y: gy, life: 4, max: 4, seed: Math.random() * 1000, size: 1.8 });
    camPunch = 1; sfx.slam(); sfx.slam();
    painTexts.push({ x: cx, y: gy - 160, t: 0.9, max: 0.9, text: 'FLAMING CHOKESLAM!', big: true });
    a.dur = a.t + 0.4;
    a.pose = pose({ lean: 0.8, bob: -22, legA: [1.1, 1.5], legB: [-0.6, 0.9], armA: [1.2, 0], armB: [-1.4, -0.4] });
  }
}
function stepFkToss(f, a, dt) {
  const v = a.victim, F = a.face0, T = a.t, C = FK_THROW.toss;
  f.vx = approach(f.vx, 0, FRICTION * dt);
  if (!a.released) {                                          // 1. swings them back...
    const u = easeInOut(clamp(T / C.wind, 0, 1));
    v.vx = v.vy = 0; v.face = -F;
    v.x = f.x + F * lerp(40, -30, u); v.y = f.y - lerp(0, 40, u); v.action.spin = -F * 0.6 * u;
    a.pose = pose({ lean: lerp(0, -0.35, u), bob: -8, legA: [0.8, 0.5], legB: [-0.7, 0.2], grip: [lerp(40, -30, u), -lerp(40, 80, u)] });
    if (T >= a.rel) {                                         // ...and HURLS them, far
      a.released = true; a.relT = T;
      v.action = null; v.x = f.x + F * 50; v.y = f.y - 30;
      knock(v, THROWS.fkToss, F, f.revenge > 0 ? powerOf(f) : hypePower(f), v.x, v.y - 20);
      if (v.action && v.action.type === 'hitstun' && !v.action.crit) v.action.dur += THROW_HITSTUN_BONUS;
      if (f.revenge > 0) consumeRevenge(f, v.x, v.y - 30);
      fkFlames(v.x, v.y - 40, 12, 0.8, 300); sfx.whoosh(true);
    }
    return;
  }
  // 2. as they reach the TOP of the throw: two fireballs after them
  const gone = !fighters.includes(v) || v.respawnTimer > 0 || v.out;
  const fire = () => {
    const hx = f.x + F * 30, hy = f.y - 70, B = C.ball;
    const ang = Math.atan2((v.y - 50) - hy, v.x - hx);
    projectiles.push({ kind: 'fkToss', fkZone: true, fkBall: true, owner: f, tgt: v, x: hx, y: hy, vx: Math.cos(ang) * B.speed, vy: Math.sin(ang) * B.speed,
                       r: B.r, dmg: B.dmg, mult: powerOf(f), life: B.life, hit: new Set(), trail: [], trailLen: 9, color: '#ff6a1a' });
    fkFlames(hx, hy, 12, 0.9, 340); sfx.whoosh(true);
    a.throwT = T;
  };
  const since = T - a.relT;
  if (!a.fb1 && !gone) {
    const travel = Math.hypot(v.x - f.x, v.y - f.y) / C.ball.speed, toTop = Math.max(0, -v.vy / GRAVITY);
    if (toTop <= travel + 0.03 || since >= C.maxWait) { a.fb1 = true; fire(); }
  } else if (a.fb1 && !a.fb2 && !gone && T - a.throwT >= C.gap) { a.fb2 = true; fire(); }
  if (gone && !a.done) { a.done = true; a.dur = Math.min(a.dur, T + 0.2); }
  if (a.fb2 && !a.done) { a.done = true; a.dur = a.throwT + 0.32; }
  const thr = a.throwT !== undefined && T - a.throwT < 0.14;
  a.pose = thr ? pose({ lean: 0.3, bob: -6, legA: [0.85, 0.5], legB: [-0.7, 0.1], armA: [1.57, -0.1], armB: [-0.8, -0.8] })
               : pose({ lean: 0.15, bob: -8, legA: [0.8, 0.5], legB: [-0.6, 0.2], armA: [0.9, -0.5], armB: [-0.5, -1.0] });
}
// the two fireballs: they chase the one he threw (and only them) - each one a hit of fire that doesn't knock them off their arc
function updateFkToss(s, dt) {
  const t = s.tgt, o = s.owner, B = FK_THROW.toss.ball;
  s.life -= dt;
  if (s.life <= 0 || !o || !fighters.includes(o) || !t || !fighters.includes(t) || t.respawnTimer > 0 || t.out) {
    fkFlames(s.x, s.y, 8, Math.PI, 220); return true;
  }
  const want = Math.atan2((t.y - hurtH(t) * 0.5) - s.y, t.x - s.x), cur = Math.atan2(s.vy, s.vx);
  let d = want - cur; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
  const na = cur + clamp(d, -B.turn * dt, B.turn * dt);
  s.vx = Math.cos(na) * B.speed; s.vy = Math.sin(na) * B.speed;
  s.x += s.vx * dt; s.y += s.vy * dt;
  s.trail.push({ x: s.x, y: s.y }); if (s.trail.length > s.trailLen) s.trail.shift();
  for (let k = fkRate(160, dt); k--;) fkEmit(s.x + (Math.random() - 0.5) * s.r, s.y + (Math.random() - 0.5) * s.r, -s.vx * 0.15 + (Math.random() - 0.5) * 60, -s.vy * 0.15 - 40, Math.max(4, s.r * 0.9), 0.2 + Math.random() * 0.12);
  if (!circleHitsFighter(s.x, s.y, s.r + 8, t)) return false;
  if (isIntangible(t) || t.shielding) { fkFlames(s.x, s.y, 10, Math.PI, 260); return true; }
  const dmg = s.dmg * s.mult * (CHAR_DMG.FLAMEKING || 1) * fkSelfPow(o);
  t.damage += dmg; t.hitFlash = 0.08; t.lastHitBy = o; t.lastHitAt = time;
  if (!t.transformed) t.ult = Math.min(ULT_MAX, (t.ult || 0) + dmg * ULT_GAIN);
  if (t.minion && t.owner && !t.owner.out && t.owner.respawnTimer <= 0) t.owner.damage += dmg * cloneLink(t.owner, t);
  if (t.action && t.action.type === 'hitstun' && !t.action.crit) t.action.dur += 0.06;
  t.vx += Math.sign(s.vx) * 80;                                // (a shove further along - it doesn't stop them)
  t.fkStkGap = 0; addFkStack(t);
  fkFlames(s.x, s.y, 22, Math.PI, 460); burst(s.x, s.y, ['#ffb02e', '#ff6a1a', '#ffffff'], 10, 0, Math.PI, 420, { grav: 0 });
  hitstop = Math.max(hitstop, 0.04); shake = Math.max(shake, 8); sfx.hit(0.45);
  if (o.fkTossN !== time) { o.fkTossN = time; }
  return true;
}
function stepFkSlam(f, a, dt) {
  const v = a.victim, F = a.face0, T = a.t, C = FK_THROW.slam;
  f.vx = 0;
  const flat = () => { v.vx = v.vy = 0; v.face = -F; v.x = f.x + F * 40; v.y = f.y; v.action.spin = -F * Math.PI / 2; };   // (flat on their back in front of him)
  if (T < C.hop) {                                            // 1. throws them down flat, hops up over them...
    const u = easeOut(T / C.hop);
    v.vx = v.vy = 0; v.face = -F; v.x = f.x + F * lerp(40, 44, u); v.y = f.y; v.action.spin = -F * (Math.PI / 2) * u;
    a.slamY0 = a.slamY0 ?? f.y; a.ox = a.ox ?? f.x;
    f.y = a.slamY0 - Math.sin(u * Math.PI / 2) * 70; f.vy = 0; f.ground = false;
    f.x = lerp(a.ox, a.ox + F * 30, u);
    a.pose = pose({ lean: -0.2, bob: -14, legA: [0.9, 1.2], legB: [-0.3, 1.0], armA: [-0.6, -1.4], armB: [-0.9, -1.2] });
    return;
  }
  if (T < C.hop + C.drop) {                                   // 2. ...and BODY SLAMS down onto them
    const u = (T - C.hop) / C.drop;
    flat(); f.vy = 0; f.ground = false;
    f.y = a.slamY0 - 70 * (1 - u * u);
    a.pose = pose({ lean: 1.25, bob: -30, legA: [-0.3, 0.2], legB: [-0.5, 0.3], armA: [1.6, 0.2], armB: [1.4, 0.3] });
    return;
  }
  if (!a.slammed) {
    a.slammed = true; f.y = a.slamY0; f.ground = true; f.vy = 0; flat();
    painfulSlam(v, v.x, f.y, 1, false);
    v.damage += 2 * powerOf(f) * (CHAR_DMG.FLAMEKING || 1); v.lastHitBy = f; v.lastHitAt = time; addFkStack(v);
    dust(v.x, f.y, 20, 2.4); cracks.push({ x: v.x, y: f.y, life: 3, max: 3, seed: Math.random() * 1000, size: 1.2 }); sfx.slam();
    painTexts.push({ x: v.x, y: f.y - 150, t: 0.7, max: 0.7, text: 'BODY SLAM!', big: true });
  }
  flat();
  if (!a.released) {                                          // 3. up on one knee over them, CHARGING the fire...
    const u = clamp((T - C.hop - C.drop) / C.charge, 0, 1);
    a.pose = pose({ lean: 0.25 - 0.3 * u, bob: -26 + 10 * u, legA: [1.3, 1.7], legB: [-0.4, 0.4], armA: [-1.3 - 0.6 * u, -0.6], armB: [-1.7 + 0.5 * u, -0.6] });
    const R = 30 + 110 * u;
    for (let i = fkRate(240 * (0.4 + u), dt); i--;) { const g = Math.random() * Math.PI * 2;
      fkEmit(f.x + Math.cos(g) * R, f.y - 20 - Math.abs(Math.sin(g)) * R * 0.5, -Math.cos(g) * 140, -120 - Math.random() * 160, 5 + Math.random() * 6, 0.18 + Math.random() * 0.12); }
    if (T >= a.rel) {                                         // ...and it ERUPTS round them both
      a.released = true;
      const cx = (f.x + v.x) / 2;
      v.action = null;
      knock(v, THROWS.fkSlam, F, 1, v.x, f.y - 20);
      if (v.action && v.action.type === 'hitstun') { v.action.dur = Math.max(v.action.dur, 0.3); v.vx = 0; v.vy = 0; }
      fkThrowAura(f, cx, f.y - 60, v, C.aura);
      painTexts.push({ x: cx, y: f.y - 190, t: 0.9, max: 0.9, text: 'FLAME PRESS!', big: true });
      hitstop = Math.max(hitstop, 0.08); camPunch = 1;
    }
    return;
  }
  a.pose = pose({ lean: -0.15, bob: -10, legA: [0.75, 0.5], legB: [-0.6, 0.2], armA: [-1.9, -0.4], armB: [-1.2, -0.6] });   // (arms flung wide, the fire going up)
}

// ---------------- SPINNING PILEDRIVER (homage to Zangief, Street Fighter) ----------------
// His up throw AND a COMMAND GRAB (spin the stick a full circle, then grab - see trySPD).
//  1. He hauls them upside down in front of him and locks their HEAD BETWEEN HIS KNEES, arms wrapped
//     round their waist.
//  2. He LEAPS high and CORKSCREWS: the two of them spin round a vertical axis together (turnX), side-on,
//     past each other, round again...
//  3. He comes down SITTING, driving their head into the floor between his legs. Huge crunch.
const SPD = { flip: 0.22, leap: 1350, turns: 2.6, holdY: 4, grabReach: 70, grabR: 40 };
function stepPiledriver(f, a, dt) {
  const v = a.victim, F = a.face0, T = a.t;
  if (a.released) { f.vx = approach(f.vx, 0, FRICTION * dt); return; }
  if (a.gy0 === undefined) a.gy0 = f.y;                       // (the floor it started on - his grab ultimate needs it)
  v.vx = v.vy = 0; v.face = F;                                // (upside down, facing the same way he does)
  const hold = (d) => { v.x = f.x + F * d; v.y = f.y - SPD.holdY; };
  const wrap = (turn) => ({ ...pose({ lean: 0.08, bob: -10, legA: [0.55, 0.8], legB: [-0.45, 0.8],          // knees round their head
                                      grip: [8, -66], lowFree: false }), turnX: turn, raw: true });          // all four arms round their waist
  if (T < SPD.flip) {                                         // 1. haul them up and over, head between his knees
    const u = easeOut(T / SPD.flip);
    v.x = f.x + F * lerp(40, 8, u); v.y = f.y - lerp(0, SPD.holdY, u) - Math.sin(u * Math.PI) * 50;
    a.vspin = F * Math.PI * u; a.turn = 1;
    a.pose = u < 0.6 ? pose({ lean: -0.25, bob: -14, legA: [0.85, 1.0], legB: [-0.6, 0.5], grip: gripOn(f, v) }) : wrap(1);
    f.vx = 0;
    return;
  }
  if (!a.jumped) {                                            // 2. LEAP...
    a.jumped = true; a.jT = T; f.vy = -SPD.leap; f.ground = false; f.y -= 2; f.vx = 0;
    dust(f.x, f.y, 16, 2.2); ring(f.x, f.y); sfx.whoosh(true);
  }
  f.vx = 0;
  // ...and CORKSCREW: both of them turn round a shared vertical axis
  const th = (T - a.jT) * Math.PI * 2 * SPD.turns, c = Math.cos(th);
  a.turn = c; a.vspin = F * Math.PI;
  hold(8 * c);
  v.drawZ = Math.sin(th) >= 0 ? 0.5 : -0.5;                    // passes in front of / behind his body as they turn
  a.pose = wrap(c);
  if (Math.random() < dt * 70) {                              // whirlwind streaks spiralling round them
    const ang = Math.random() * Math.PI * 2;
    particles.push({ x: f.x + Math.cos(ang) * 70, y: f.y - 60 + Math.sin(ang) * 30, vx: -Math.sin(ang) * 650, vy: Math.cos(ang) * 120,
                     life: 0.13, max: 0.13, size: 2, color: Math.random() < 0.6 ? '#ffffff' : '#cdb79a', type: 'bit', grav: 0 });
  }
  if ((f.ground && T > a.jT + 0.2) || T >= a.rel) {           // 3. comes down SITTING - their head driven into the floor
    a.released = true; a.turn = 1;
    v.drawZ = 0; v.x = f.x + F * 8; v.y = f.y;
    painfulSlam(v, v.x, f.y, 2, true);
    v.action = null;
    knock(v, THROWS.piledriver, F, f.revenge > 0 ? powerOf(f) : hypePower(f), v.x, f.y - 20);
    if (v.action && v.action.type === 'hitstun' && !v.action.crit) v.action.dur += THROW_HITSTUN_BONUS;
    burst(v.x, f.y - 10, FIRE, 28, Math.PI / 2, 1.1, 520, { grav: -250 });
    cracks.push({ x: v.x, y: f.y, life: 4, max: 4, seed: Math.random() * 1000, size: 1.6 });
    if (f.revenge > 0) consumeRevenge(f, v.x, f.y - 30);
    painTexts.push({ x: v.x, y: f.y - 160, t: 0.9, max: 0.9, text: 'SPINNING PILEDRIVER!', big: true });
    a.dur = a.t + 0.4;
    a.pose = pose({ lean: 0.15, bob: -40, legA: [1.5, 0.25], legB: [1.3, 0.35],                              // sat down hard, legs out
                    armA: [1.1, -1.2], armB: [0.9, -1.2], armC: [0.8, -0.9], armD: [0.6, -0.9] });
  }
}
// COMMAND GRAB: the stick has gone all the way round (left, right, up and down all touched in the last
// 0.6s) and grab is pressed = straight into a Spinning Piledriver if they're in reach. Beats shields.
function noteStickCircle(f, inp) {
  const h = f.circle || (f.circle = { l: -9, r: -9, u: -9, d: -9 });
  if (inp.dir < 0) h.l = time; if (inp.dir > 0) h.r = time;
  if (inp.up) h.u = time; if (inp.down) h.d = time;
}
function stickCircled(f) {
  const h = f.circle; if (!h) return false;
  return time - Math.min(h.l, h.r, h.u, h.d) <= 0.6;
}
function trySPD(f) {
  const gx = f.x + f.face * SPD.grabReach * 0.7, gy = f.y - 55;
  // the stick motion is spent either way
  f.circle = null;
  for (const t of fighters) {
    if (t === f || allies(f, t) || t.respawnTimer > 0 || t.halo > 0 || isIntangible(t) || unstoppable(t) || rockCommitted(t) || !t.ground) continue;
    const ta = t.action;
    if (ta && ['grabbed', 'holding', 'thrown', 'whipped', 'ultVictim', 'timeStop'].includes(ta.type)) continue;
    if (!circleHitsFighter(gx, gy, SPD.grabR, t)) continue;
    if (grabParried(f, t, gx, gy)) return true;
    t.shielding = false; t.face = -f.face;
    t.action = { type: 'grabbed', t: 0, holder: f, escape: 9 };
    f.action = { type: 'holding', t: 0, victim: t, pummelCD: 0 };
    hitstop = Math.max(hitstop, 0.1); shake = Math.max(shake, 8);
    burst(gx, gy, ['#ffffff', '#ffd23f'], 12, 0, Math.PI, 360, { grav: 200 });
    sfx.grab();
    doThrow(f, t, 'up');                                       // (his up throw IS the piledriver)
    return true;
  }
  // whiffed: a big empty grab, wide open
  f.action = { type: 'grab', t: GRAB.startup + GRAB.active, dur: GRAB.startup + GRAB.active + GRAB.whiffLag + 0.25, started: time };
  return true;
}
// ---------------- FORWARD THROW: the YARRKO (a pirate's RKO - Randy Orton / Bryan Fury) ----------------
// 1. He hauls them up onto his SHOULDERS (lying across them)...
// 2. ...and HEAVES them straight up into the air, spinning.
// 3. He JUMPS up after them and catches them round the NECK at the top ("OUTTA NOWHERE!")...
// 4. ...and falls back to the mat, ripping them down FACE-FIRST into the floor: RKO!
const RKO = { lift: 0.26, toss: 0.3, jumpAt: 0.42, apex: 0.56, catchAt: 0.74, jump: 1250, high: 330 };
const RKO_SOUND_FROM = 0.85;   // the clip's first "WATCH OUT" (the bit before it is skipped, so it starts the instant he throws)
function stepRKO(f, a, dt) {
  const v = a.victim, F = a.face0, T = a.t;
  if (a.released) { f.vx = approach(f.vx, 0, FRICTION * dt); return; }
  v.vx = v.vy = 0;
  if (!a.vx0) { a.vx0 = f.x + F * 42; a.gy0 = f.y; ultTrack(playBuffer(rkoBuf, 0.9, RKO_SOUND_FROM)); }   // "WATCH OUT, WATCH OUT... RKO! OUTTA NOWHERE!"
  const shoulder = { x: f.x - F * 4, y: a.gy0 - 60 };          // where they lie across his shoulders (their hip on his shoulders)
  if (T < RKO.lift) {                                          // 1. UP ONTO HIS SHOULDERS
    const u = easeOut(T / RKO.lift);
    v.x = lerp(a.vx0, shoulder.x, u); v.y = lerp(a.gy0, shoulder.y, u) - Math.sin(u * Math.PI) * 30;
    a.vspin = F * (Math.PI / 2) * u;                           // tipped over sideways
    a.pose = pose({ lean: lerp(0.35, -0.05, u), bob: lerp(-14, -6, u), legA: [0.75, 0.7], legB: [-0.6, 0.3],
                    armA: [lerp(1.2, 2.6, u), 0.5], armB: [lerp(1.0, 2.4, u), 0.4], armC: [lerp(1.0, 2.2, u), 0.6], armD: [lerp(0.8, 2.0, u), 0.5] });
    f.vx = 0;
    return;
  }
  if (T < RKO.jumpAt) {                                        // 2. HEAVED UP into the air (he pushes off with all four arms)
    const u = clamp((T - RKO.lift) / (RKO.apex - RKO.lift), 0, 1);
    v.x = lerp(shoulder.x, f.x + F * 20, u); v.y = lerp(shoulder.y, a.gy0 - RKO.high, easeOut(u));
    a.vspin = F * (Math.PI / 2 + (T - RKO.lift) * 14);         // spinning as they go up
    a.pose = pose({ lean: -0.1, bob: -16 + 20 * clamp((T - RKO.lift) / 0.08, 0, 1), legA: [0.5, 0.4], legB: [-0.45, 0.3],
                    armA: [3.05, 0], armB: [2.9, 0.05], armC: [2.7, 0.1], armD: [2.6, 0.1] });   // arms thrown straight up
    if (!a.tossed) { a.tossed = true; burst(shoulder.x, shoulder.y, FIRE, 12, Math.PI / 2, 0.8, 380, { grav: -200 }); dust(f.x, f.y, 10, 1.6); sfx.whoosh(true); }
    f.vx = 0;
    return;
  }
  if (!a.jumped) { a.jumped = true; f.vy = -RKO.jump; f.vx = F * 60; f.ground = false; f.y -= 2; dust(f.x, f.y, 12, 1.8); sfx.whoosh(true); }   // 3. JUMPS after them
  // THE RKO SHAPE (like the photo): he flies in nearly FLAT, body stretched out, one arm hooked round their head
  // from the side - and they're dragged forward and down FACE-FIRST. Their head sits just past his shoulder;
  // their body pivots round their hip as they're pulled over.
  const rkoTilt = k => 0.4 + 1.55 * k;                         // how far they're bent forward (0 = upright, past PI/2 = head below hips)
  const victimFeetFor = (tilt) => {
    const head = { x: f.x + F * 52, y: f.y - 60 };             // just past his shoulder, a little below it (his body is near-horizontal)
    const hip = { x: head.x - F * 48 * Math.sin(tilt), y: head.y + 48 * Math.cos(tilt) };
    return { x: hip.x, y: hip.y + 44 };
  };
  const neck = victimFeetFor(rkoTilt(0));                      // where their feet hang when he locks on
  if (T < RKO.catchAt) {
    if (T < RKO.apex) {                                        // still going up
      const u = (T - RKO.lift) / (RKO.apex - RKO.lift);
      v.x = lerp(shoulder.x, f.x + F * 20, u); v.y = lerp(shoulder.y, a.gy0 - RKO.high, easeOut(u));
    } else {                                                   // ...falling down into his arms
      const u = (T - RKO.apex) / (RKO.catchAt - RKO.apex);
      v.x = lerp(f.x + F * 20, neck.x, u); v.y = lerp(a.gy0 - RKO.high, neck.y, u * u);
    }
    const st = clamp((T - RKO.apex) / (RKO.catchAt - RKO.apex), 0, 1);
    a.vspin = F * (Math.PI / 2 + (T - RKO.lift) * 14) * (1 - st) + F * rkoTilt(0) * st;   // straightens out, ending bent toward him
    const lay = clamp((T - RKO.jumpAt) / (RKO.catchAt - RKO.jumpAt), 0, 1);      // stretching out flat as he flies in
    a.pose = pose({ lean: lerp(0.2, 1.1, lay), bob: 0, legA: [lerp(0.9, -1.2, lay), lerp(1.2, 0.15, lay)], legB: [lerp(0.5, -1.5, lay), lerp(1.0, 0.2, lay)],
                    armA: [lerp(2.4, 1.9, lay), 0.6], armB: [2.2, 0.4], armC: [1.8, 0.3], armD: [1.6, 0.3] });   // reaching for their head
    return;
  }
  if (!a.caught) {                                             // CAUGHT round the neck
    a.caught = true;
    painTexts.push({ x: v.x, y: v.y - 150, t: 0.7, max: 0.7, text: 'OUTTA NOWHERE!', big: true });
    hitstop = Math.max(hitstop, 0.1); shake = Math.max(shake, 8); sfx.grab();
  }
  // 4. flying FLAT with his arm hooked round their head, he drags them forward and down - face-first
  const k = clamp((T - RKO.catchAt) / 0.32, 0, 1);
  const tilt = rkoTilt(k), vf = victimFeetFor(tilt);
  v.x = vf.x; v.y = vf.y; a.vspin = F * tilt; v.drawZ = 0.5;   // bent FORWARD (face toward the floor), in front of him
  f.vx = F * 220;                                             // still flying forward
  a.pose = pose({ lean: lerp(1.15, 1.45, k), bob: 0,          // body stretched out flat
                  legA: [-1.25, 0.15], legB: [-1.55, 0.2],    // legs trailing out behind him
                  grip: [56, -74],                            // front arms hooked round their head
                  armB: [2.4, 0.3], armD: [1.9, 0.3] });
  if ((f.ground && T > RKO.catchAt + 0.05) || T >= a.rel) {   // FACE-FIRST into the mat
    a.released = true;
    a.gy0 = f.y; a.vx0 = f.x + F * 42;
    v.action = null; v.drawZ = 0; v.x = a.vx0; v.y = a.gy0;
    impactFrame = Math.max(impactFrame, 0.1); impactAt = { x: v.x, y: a.gy0 - 20, ang: Math.PI / 2, all: false, focus: true, fire: true };
    hitstop = Math.max(hitstop, 0.18); shake = Math.max(shake, 20);
    painfulSlam(v, v.x, a.gy0, 1, true);
    knock(v, THROWS.rko, F, f.revenge > 0 ? powerOf(f) : hypePower(f), v.x, a.gy0 - 15);
    if (v.action && v.action.type === 'hitstun' && !v.action.crit) v.action.dur += THROW_HITSTUN_BONUS;
    burst(v.x, a.gy0 - 10, FIRE, 20, Math.PI / 2, 1.0, 460, { grav: -250 });
    if (f.revenge > 0) consumeRevenge(f, v.x, a.gy0 - 30);
    painTexts.push({ x: v.x, y: a.gy0 - 140, t: 0.8, max: 0.8, text: 'YARRKO!', big: true });
    a.dur = a.t + 0.4;
    a.pose = pose({ lean: 1.2, bob: -44, legA: [-1.3, 0.1], legB: [-1.55, 0.15], armA: [1.9, 0.2], armB: [2.3, 0.2], armC: [1.5, 0.2], armD: [1.8, 0.2] });   // flat on the mat beside them
  }
}

// =====================================================================
//  COLBY'S THROWS
//  side (forward or back) = REAPER'S RUN: chokes them up by the NECK, slams them on their back, then sprints with
//         them pinned and scraping along the floor to the end of the stage (or the cage bars) and hurls them out
//         past the edge, low - set up for a spike (his down-air Reaper's Guillotine).
//  up   = REAPER'S HARVEST: an upward scythe slash through the chest CATCHES them on the blade, he swings them round
//         him once on it, then flicks them high into the air off the blade (and they bleed).
//  down = THUNDER KNEE: throws them flat on the floor, leaps up spinning, and comes crashing down KNEES FIRST into
//         their gut, arms locked round his ankles - lightning strikes as he lands, with an impact frame.
// =====================================================================
// (lying down: their HEAD points ahead, the way he's running, and their body trails back toward him - he's holding
//  them by the neck at arm's length and dragging their back along the floor)
const NECK_RUN = { lift: 0.16, slam: 0.3, speed: 1250, maxRun: 1.3, edge: 34, ahead: 34, toss: 0.2, scrape: 0.15 };
// (their power + timings are in THROWS / THROW_ANIM, next to Aiden's, further down)
const thrownSpin = (a, s) => { a.vspin = s; };
const stowed = f => (f.look && f.look.stow) || undefined;
function finishThrow(f, a, v, hit, dir, hx, hy, endlag) {
  a.released = true;
  v.action = null; v.drawZ = 0;
  knock(v, hit, dir, f.revenge > 0 ? powerOf(f) : hypePower(f), hx, hy);
  godSpeedZap(f, v, hit, hx, hy);                               // (GOD SPEED: throws get the lightning too)
  if (v.action && v.action.type === 'hitstun' && !v.action.crit) v.action.dur += THROW_HITSTUN_BONUS;
  a.dur = a.t + endlag;
}

// ---- REAPER'S RUN (side throws) ----
function stepNeckRun(f, a, dt) {
  const v = a.victim, T = a.t;
  if (a.released) { f.vx = approach(f.vx, 0, FRICTION * 2 * dt); return; }
  if (a.D === undefined) {                                     // which way he runs: back throw = turns round first
    a.D = a.kind === 'neckRunBack' ? -a.face0 : a.face0; f.face = a.D; a.gy = f.y;
    const s = f.onPlatform || STAGE;
    let lo = s.x + NECK_RUN.edge, hi = s.x + s.w - NECK_RUN.edge;
    if (cage && cage.members.includes(f)) { lo = Math.max(lo, cage.x0 + 30); hi = Math.min(hi, cage.x1 - 30 - NECK_RUN.ahead); }   // (the cage bars stop him)
    a.stopX = a.D > 0 ? Math.max(f.x, hi) : Math.min(f.x, lo);
  }
  const D = a.D;
  v.vx = v.vy = 0; f.vy = 0;
  const neck = () => [(v.x - f.x) * D, (v.y - f.y) - 80];       // their neck, in his own coordinates
  if (T < NECK_RUN.lift) {                                      // 1. CHOKED UP by the neck, feet off the floor
    const u = easeOut(T / NECK_RUN.lift);
    v.x = f.x + D * 44; v.y = a.gy - 28 * u; v.face = -D; thrownSpin(a, 0);
    f.vx = 0;
    a.pose = pose({ lean: -0.12, bob: -6, legA: [0.65, 0.5], legB: [-0.55, 0.2], grip: neck(), sc: stowed(f) });
    if (!a.choked) { a.choked = true; sfx.grab(); shake = Math.max(shake, 5); }
    return;
  }
  const lyingNeck = () => [NECK_RUN.ahead + 30, -12];           // their neck when they're flat on the floor (head ahead)
  if (T < NECK_RUN.slam) {                                      // 2. SLAMMED down on their back in front of him
    const u = (T - NECK_RUN.lift) / (NECK_RUN.slam - NECK_RUN.lift);
    v.x = f.x + D * lerp(44, NECK_RUN.ahead, u); v.y = lerp(a.gy - 28, a.gy + 38, u * u);
    thrownSpin(a, D * (Math.PI / 2) * u);                       // falls over backwards: head away from him, feet toward him
    f.vx = 0;
    a.pose = pose({ lean: lerp(0, 0.95, u), bob: lerp(-6, -22, u), legA: [0.95, 1.2], legB: [-0.7, 0.5],
                    grip: u < 0.5 ? neck() : lyingNeck(), sc: stowed(f) });
    return;
  }
  if (!a.slammed) {
    a.slammed = true; a.runT = T;
    painfulSlam(v, f.x + D * 40, a.gy, 0, false);
    sfx.whoosh(true);
  }
  // 3. RUNS for the edge with them pinned on their back, scraping along the floor in front of him
  const atEdge = D > 0 ? f.x >= a.stopX - 1 : f.x <= a.stopX + 1;
  if (!atEdge && T - a.runT < NECK_RUN.maxRun) {
    const nx = f.x + D * NECK_RUN.speed * dt;
    f.x = D > 0 ? Math.min(nx, a.stopX) : Math.max(nx, a.stopX); f.vx = 0; f.y = a.gy;
    v.x = f.x + D * NECK_RUN.ahead; v.y = a.gy + 38; thrownSpin(a, D * Math.PI / 2);
    const s = Math.sin(T * 26), c = Math.cos(T * 26);           // legs churning, bent right down over them, arms out to their neck
    a.pose = pose({ lean: 0.95, bob: -22 + Math.abs(s) * 3, legA: [s * 1.1, 0.4 + Math.max(0, c) * 1.4], legB: [-s * 1.1, 0.4 + Math.max(0, -c) * 1.4],
                    grip: lyingNeck(), sc: stowed(f) });
    a.scrapeT = (a.scrapeT || 0) - dt;
    if (a.scrapeT <= 0) {                                       // dragged along the floor: it hurts, sparks and dust fly
      a.scrapeT = NECK_RUN.scrape;
      v.damage += 1; if (!v.transformed) v.ult = Math.min(ULT_MAX, (v.ult || 0) + 1);
      v.hitFlash = 0.05; sfx.hit(0.35);
    }
    if (Math.random() < dt * 60) burst(v.x + D * (Math.random() * 60 - 30), a.gy - 4, ['#ffd23f', '#ffffff', '#cdb79a'], 1, D > 0 ? Math.PI : 0, 0.4, 380, { grav: 600 });
    if (Math.random() < dt * 25) dust(v.x - D * 10, a.gy, 2, 1.2);
    if (Math.random() < dt * 40) ghosts.push({ fig: figureOf(f), life: 0.12, max: 0.12, color: '#ffffff' });
    return;
  }
  if (a.tossT === undefined) { a.tossT = T; f.vx = 0; shake = Math.max(shake, 6); dust(f.x, a.gy, 12, 2); }
  // 4. at the edge: hauls them up by the neck and HURLS them out over it
  const u = clamp((T - a.tossT) / NECK_RUN.toss, 0, 1);
  v.x = f.x + D * lerp(NECK_RUN.ahead, 70, u); v.y = lerp(a.gy + 38, a.gy - 40, easeOut(u));
  thrownSpin(a, D * lerp(Math.PI / 2, 0.6, u));
  a.pose = pose({ lean: lerp(0.7, -0.25, u), bob: lerp(-16, -4, u), legA: [0.95, 0.8], legB: [-0.9, 0.2],
                  armA: [lerp(0.6, 2.3, u), 0], armB: [lerp(0.4, 1.9, u), -0.2], sc: stowed(f) });
  if (u >= 1) {
    finishThrow(f, a, v, THROWS.neckRun, D, v.x, v.y - 40, 0.3);
    burst(v.x, v.y - 40, ['#ffffff', '#ffd23f'], 14, D > 0 ? 0 : Math.PI, 0.6, 520, { grav: 0 });
    shake = Math.max(shake, 12); sfx.whoosh(true); sfx.hit(0.9);
    a.pose = pose({ lean: 0.45, bob: -8, legA: [1.0, 0.7], legB: [-0.9, 0.1], armA: [1.8, 0], armB: [1.5, -0.2], sc: stowed(f) });
  }
}

// ---- REAPER'S HARVEST (up throw) ----
// Where the middle of the scythe blade is (world position) for a pose - worked out the same way drawFigure draws it
function scytheBladeAt(f, ps) {
  const F = f.face, LS = (f.look && f.look.scale) || 1;
  const hipY = -(LEG_UP + LEG_LOW - 1) - ps.bob * LEG_SCALE;
  const sh = { x: Math.sin(ps.lean) * TORSO * F, y: hipY - Math.cos(ps.lean) * TORSO };
  const S = scytheGeom(sh, ps.sc, F), top = S.at(72);
  return { x: f.x + (top.x + S.b[0] * F * 1.3 * 34 - S.d[0] * F * 6) * LS, y: f.y + (top.y + S.b[1] * 1.3 * 34 - S.d[1] * 6) * LS, z: S.depth };
}
const HARVEST = { wind: 0.09, slash: 0.2, swing: 0.72, flick: 0.86, catchK: 0.6 };
function stepHarvest(f, a, dt) {
  const v = a.victim, F = a.face0, T = a.t;
  if (a.released) { f.vx = approach(f.vx, 0, FRICTION * dt); return; }
  v.vx = v.vy = 0; f.vx = 0; f.face = F;
  const onBlade = ps => {                                       // their chest on the blade
    const B = scytheBladeAt(f, ps);
    v.x = B.x; v.y = B.y + 58; v.drawZ = B.z > 0 ? 0.5 : -0.5;
  };
  if (T < HARVEST.wind) {                                       // 1. the scythe drops low behind his front foot...
    const u = easeOut(T / HARVEST.wind);
    v.x = f.x + F * 52; v.y = f.y; v.face = -F; thrownSpin(a, 0);
    a.pose = pose({ lean: lerp(0, -0.25, u), bob: -12, legA: [0.8, 0.8], legB: [-0.6, 0.3],
                    sc: { gx: 4, gy: 16, pitch: lerp(-1.2, -2.3, u), yaw: 0.1, n: [0, 0, -1], hands: 2 } });
    return;
  }
  if (T < HARVEST.slash) {                                      // 2. ...and RIPS UP through their chest
    const u = (T - HARVEST.wind) / (HARVEST.slash - HARVEST.wind);
    const ps = pose({ lean: lerp(-0.25, 0.3, u), bob: lerp(-12, -6, u), legA: [0.9, 0.7], legB: [-0.8, 0.2],
                      sc: { gx: 12, gy: lerp(16, 4, u), pitch: lerp(-2.3, 0.15, easeOut(u)), yaw: 0.1, n: [0, 0, -1], hands: 2 } });
    a.pose = ps;
    if (u >= HARVEST.catchK) {
      if (!a.caught) {                                          // CAUGHT on the blade
        a.caught = true;
        v.damage += 4; if (!v.transformed) v.ult = Math.min(ULT_MAX, (v.ult || 0) + 4);
        if (v.look) addBleed(v);
        v.hitFlash = 0.1; hitstop = Math.max(hitstop, 0.12); shake = Math.max(shake, 12);
        impactFrame = Math.max(impactFrame, 0.06); impactAt = { x: v.x, y: v.y - 58, ang: -Math.PI / 2, all: false, focus: true };
        burst(v.x, v.y - 58, gore ? BLOOD : SWEAT, 22, -Math.PI / 2, 1.2, 520, { stain: gore });
        particles.push({ x: v.x, y: v.y - 58, vx: 0, vy: 0, life: 0.16, max: 0.16, ang: -Math.PI / 2 + 0.5 * F, len: 120, type: 'slash' });
        sfx.slash(); sfx.hit(1);
      }
      onBlade(ps); thrownSpin(a, F * 0.5);                      // folded over the blade
    } else { v.x = f.x + F * 52; v.y = f.y; }
    return;
  }
  if (T < HARVEST.swing) {                                      // 3. swings them ROUND him once on the blade
    const u = (T - HARVEST.slash) / (HARVEST.swing - HARVEST.slash), yaw = Math.PI * 2 * (u * u * (3 - 2 * u));
    const ps = { ...pose({ lean: -0.2, bob: -10, legA: [0.75, 0.6], legB: [-0.7, 0.35],
                           sc: { gx: 10, gy: 2, pitch: 0.12, yaw, n: [0, -1, 0], hands: 2 } }), turn: true };
    a.pose = ps;
    onBlade(ps);
    thrownSpin(a, F * (0.5 + 0.9 * Math.abs(Math.sin(yaw / 2))));   // flung out wide by the swing
    if (Math.floor(yaw / Math.PI) !== (a.half || 0)) { a.half = Math.floor(yaw / Math.PI); sfx.whoosh(true); }
    if (Math.random() < dt * 28) ghosts.push({ fig: figureOf(v), life: 0.1, max: 0.1, color: '#ff4a3a' });
    if (realRandom() < dt * 30 && gore) burst(v.x, v.y - 58, BLOOD, 1, -Math.PI / 2, 0.8, 200, { stain: true });
    return;
  }
  // 4. FLICKS them up off the blade, high into the air
  const u = clamp((T - HARVEST.swing) / (HARVEST.flick - HARVEST.swing), 0, 1);
  const ps = pose({ lean: lerp(-0.2, -0.35, u), bob: lerp(-10, 2, u), legA: [0.4, 0.3], legB: [-0.4, 0.3],
                    sc: { gx: 8, gy: lerp(2, -18, u), pitch: lerp(0.12, 1.55, easeOut(u)), yaw: 0.05, n: [0, 0, -1], hands: 2 } });
  a.pose = ps;
  onBlade(ps); thrownSpin(a, F * lerp(0.5, 0, u));
  if (u >= 1) {
    finishThrow(f, a, v, THROWS.harvest, F, v.x, v.y - 58, 0.28);
    burst(v.x, v.y - 58, gore ? BLOOD : SWEAT, 18, -Math.PI / 2, 0.9, 600, { stain: gore });
    ring(v.x, v.y - 40); sfx.slash(); shake = Math.max(shake, 10);
  }
}

// ---- THUNDER KNEE (down throw) ----
// rise / hang / dive = seconds; back / high = where he flips to (behind them, above them); tilt = how far he's
// tipped forward in the dive (knees leading)
const THUNDER = { lift: 0.14, slam: 0.26, pause: 0.32, rise: 0.34, hang: 0.07, dive: 0.2, back: 160, high: 300, tilt: 0.9 };
function stepThunderKnee(f, a, dt) {
  const v = a.victim, F = a.face0, T = a.t;
  if (a.released) { f.vx = approach(f.vx, 0, FRICTION * dt); return; }
  v.vx = v.vy = 0;
  if (a.gy === undefined) a.gy = f.y;
  if (T < THUNDER.lift) {                                       // 1. lifts them up...
    const u = easeOut(T / THUNDER.lift);
    v.x = f.x + F * lerp(42, 26, u); v.y = a.gy - 70 * u; thrownSpin(a, -F * 2.4 * u);
    f.vx = 0;
    a.pose = pose({ lean: -0.3, bob: -6, legA: [0.5, 0.4], legB: [-0.5, 0.3], grip: gripOn(f, v), sc: stowed(f) });
    return;
  }
  if (T < THUNDER.slam) {                                       // 2. ...and THROWS them flat on their back
    const u = (T - THUNDER.lift) / (THUNDER.slam - THUNDER.lift);
    v.x = f.x + F * lerp(26, 62, u); v.y = lerp(a.gy - 70, a.gy + 38, u * u); thrownSpin(a, -F * lerp(2.4, Math.PI / 2 + Math.PI, u));
    a.pose = pose({ lean: 0.75, bob: -16, legA: [0.95, 1.3], legB: [-0.7, 0.6], grip: gripOn(f, v), sc: stowed(f) });
    a.vx0 = v.x;
    return;
  }
  if (!a.slammed) { a.slammed = true; v.x = a.vx0; painfulSlam(v, v.x, a.gy, 0, false); }
  v.x = a.vx0; v.y = a.gy + 38; thrownSpin(a, -F * Math.PI / 2);   // lying flat on their back
  if (T < THUNDER.pause) {
    f.vx = 0;
    a.pose = pose({ lean: 0.4, bob: -22, legA: [1.2, 2.0], legB: [0.4, 1.6], armA: [0.5, -1.4], armB: [0.3, -1.4], sc: stowed(f) });   // crouched, ready to spring
    return;
  }
  // 3. LEAPS up and back, high above them, flipping over backwards...
  // 4. ...then DIVES down at them on a slant - body tipped forward, knees tucked and leading, arms locked round
  //    his ankles - like a meteor coming down knees-first
  if (!a.jumped) {
    a.jumped = true; a.jT = T; a.x0 = f.x;
    a.apex = { x: a.vx0 - F * THUNDER.back, y: a.gy - THUNDER.high };
    dust(f.x, a.gy, 16, 2.2); ring(f.x, a.gy); sfx.whoosh(true);
  }
  f.vx = 0; f.vy = 0; f.ground = false;                         // (flies a set path - no gravity)
  const t1 = T - a.jT, tuck = { legA: [1.7, 2.75], legB: [1.55, 2.7], armA: [0.55, -0.15], armB: [0.4, -0.2] };   // knees tucked hard, arms round his ankles
  const dive = { lean: -0.35, bob: -6, legA: [1.4, 2.6], legB: [1.2, 2.5], armA: [0.55, -0.15], armB: [0.4, -0.2] };   // upright, knees driven down in front
  const diveTilt = F * THUNDER.tilt;
  let landed = false;
  if (t1 < THUNDER.rise) {                                      // up and back, one backflip
    const k = easeOut(t1 / THUNDER.rise);
    f.x = lerp(a.x0, a.apex.x, k); f.y = lerp(a.gy, a.apex.y, k);
    a.pose = pose({ lean: 0.1, bob: -6, spin: -F * Math.PI * 2 * k, ...tuck, sc: stowed(f) });
  } else if (t1 < THUNDER.rise + THUNDER.hang) {                // a split second at the top, tipping forward into the dive
    const k = (t1 - THUNDER.rise) / THUNDER.hang;
    f.x = a.apex.x; f.y = a.apex.y;
    a.pose = lerpPose(pose({ lean: 0.1, ...tuck }), pose({ ...dive, spin: diveTilt }), easeOut(k));
    a.pose.sc = stowed(f);
  } else {                                                      // THE DIVE
    const k = clamp((t1 - THUNDER.rise - THUNDER.hang) / THUNDER.dive, 0, 1);
    f.x = lerp(a.apex.x, a.vx0 - F * 10, k); f.y = lerp(a.apex.y, a.gy, k * k);
    a.pose = pose({ ...dive, spin: diveTilt, sc: stowed(f) });
    if (!a.dove) { a.dove = true; sfx.whoosh(true); }
    if (Math.random() < dt * 90) bolt(f.x + (Math.random() - 0.5) * 30, f.y - 40, Math.random() * Math.PI * 2, 24 + Math.random() * 30, 0.07, '#bfeaff');   // crackling as he comes down
    landed = k >= 1;
  }
  a.ghostT = (a.ghostT || 0) - dt;
  if (a.ghostT <= 0) { a.ghostT = 0.035; ghosts.push({ fig: figureOf(f), life: 0.12, max: 0.12, color: '#7fd8ff' }); }
  if (landed) {
    // 4. KNEES INTO THE GUT - LIGHTNING STRIKES
    f.y = a.gy; f.ground = true; f.vx = 0; f.vy = 0; f.x = a.vx0 - F * 14;
    lightningStrike(v);
    painfulSlam(v, v.x, a.gy, 2, true);
    impactFrame = Math.max(impactFrame, 0.16); impactAt = { x: v.x, y: a.gy - 20, ang: Math.PI / 2, all: true, focus: true, invert: true };
    hitstop = Math.max(hitstop, 0.24); shake = Math.max(shake, 30); camPunch = 1;
    v.y = a.gy;
    finishThrow(f, a, v, THROWS.thunderKnee, F, v.x, a.gy - 20, 0.42);
    cracks.push({ x: a.vx0, y: a.gy, life: 4, max: 4, seed: Math.random() * 1000, size: 1.8 });
    a.pose = pose({ lean: 0.55, bob: -34, legA: [1.55, 2.6], legB: [1.35, 2.5], armA: [0.5, -0.4], armB: [0.3, -0.4], sc: stowed(f) });   // kneeling on them
  }
}

// ---- STORM CYCLONE (up throw) ----
// 1. he crouches and LEAPS high into the air with them still gripped
// 2. up there he SPINS round and round with them (3-4 turns, getting faster and faster - building momentum)
// 3. ...then HURLS them down at the stage as hard as he can. They hit so hard they BOUNCE back up toward him,
//    stunned - and he's free to act right away (falling toward them), so he can combo off the bounce.
// crouch / rise / spin / hurl = seconds; high = how far up he jumps; r = how far out they swing; ahead = how far
// toward the middle of the stage they're thrown; spinDmg = % per full turn
const SKY_SPIN = { crouch: 0.07, rise: 0.22, spin: 0.8, hurl: 0.11, high: 320, r: 66, ahead: 120, spinDmg: 1 };
function stepSkySpin(f, a, dt) {
  const v = a.victim, F = a.face0, T = a.t;
  if (a.released) return;                                       // (he's free in the air: gravity takes over)
  v.vx = v.vy = 0; f.vx = 0; f.vy = 0;
  f.dropTimer = Math.max(f.dropTimer || 0, 0.1); v.dropTimer = Math.max(v.dropTimer || 0, 0.1);   // (no snagging on platforms up there)
  if (a.gy === undefined) {
    a.gy = f.y;
    const s = f.onPlatform || STAGE;
    a.lo = s.x + 50; a.hi = s.x + s.w - 50;
    // thrown back TOWARD THE STAGE: toward its middle (so never out over the edge)
    a.D = Math.sign((a.lo + a.hi) / 2 - f.x) || F;
    a.spins = a.D === F ? 4 : 3.5;                              // (ends with them out on the side he throws them to)
  }
  const D = a.D, gs = godSpeed(f);
  const sparks = n => { if (gs && Math.random() < dt * n) bolt(v.x, v.y - 40, Math.random() * Math.PI * 2, 30 + Math.random() * 30, 0.06, GOD_SPEED.colors[(Math.random() * 3) | 0]); };
  if (T < SKY_SPIN.crouch) {                                    // 1a. sinks down, gripping them
    const u = T / SKY_SPIN.crouch;
    v.x = f.x + F * 42; v.y = a.gy; v.face = -F; thrownSpin(a, 0);
    a.pose = pose({ lean: 0.1, bob: lerp(-6, -22, u), legA: [0.95, 1.4], legB: [-0.6, 1.0], grip: gripOn(f, v), sc: stowed(f) });
    return;
  }
  const t1 = T - SKY_SPIN.crouch, top = a.gy - SKY_SPIN.high;
  if (t1 < SKY_SPIN.rise) {                                     // 1b. ...and LEAPS up with them
    const u = easeOut(t1 / SKY_SPIN.rise);
    if (!a.leapt) { a.leapt = true; f.ground = false; dust(f.x, a.gy, 16, 2.2); ring(f.x, a.gy); sfx.whoosh(true); }
    f.y = lerp(a.gy, top, u); f.ground = false; f.onPlatform = null;
    v.x = f.x + F * 40; v.y = f.y - 6 * u; v.face = -F; thrownSpin(a, -F * 0.4 * u);
    a.pose = pose({ lean: -0.15, bob: -4, legA: [1.3, 2.2], legB: [0.9, 2.0], grip: gripOn(f, v), sc: stowed(f) });
    if (Math.random() < dt * 40) ghosts.push({ fig: figureOf(f), life: 0.14, max: 0.14, color: gs ? '#7fd8ff' : '#ffffff' });
    sparks(30);
    return;
  }
  const t2 = t1 - SKY_SPIN.rise;
  if (t2 < SKY_SPIN.spin) {                                     // 2. SPINNING with them, faster and faster
    const u = t2 / SKY_SPIN.spin, th = Math.PI * 2 * a.spins * Math.pow(u, 1.6);   // (speeds up all the way)
    f.y = top - 14 * Math.sin(u * Math.PI);                     // (drifts up a touch more as he whirls)
    const c = Math.cos(th);
    v.x = f.x + F * SKY_SPIN.r * c; v.y = f.y - 8 + 8 * Math.sin(th * 2); v.drawZ = Math.sin(th);
    f.face = c >= 0 ? F : -F;
    v.face = Math.sign(f.x - v.x) || -F;
    thrownSpin(a, -Math.sign(c || 1) * F * Math.PI / 2);        // flung out FLAT by the spin
    a.pose = { ...pose({ lean: -0.35, bob: -6, legA: [0.9, 1.6], legB: [0.3, 1.2], grip: gripOn(f, v), sc: stowed(f) }), raw: true };
    const half = Math.floor(th / Math.PI);
    if (half !== (a.half || 0)) {                               // a whoosh every half turn
      a.half = half; sfx.whoosh(true);
      if (half % 2 === 0) { v.damage += SKY_SPIN.spinDmg; if (!v.transformed) v.ult = Math.min(ULT_MAX, (v.ult || 0) + SKY_SPIN.spinDmg); }
    }
    if (Math.random() < dt * (20 + 50 * u)) ghosts.push({ fig: figureOf(v), life: 0.14, max: 0.14, color: gs ? '#7fd8ff' : '#ffffff' });
    if (Math.random() < dt * 30 * u) burst(f.x, f.y - 40, ['#ffffff', '#cdb79a'], 1, Math.random() * Math.PI * 2, 0.3, 300, { grav: 0 });   // wind whipping round
    sparks(40);
    return;
  }
  // 3. HURLED down at the stage as hard as he can
  if (!a.thrownFrom) {
    a.thrownFrom = { x: v.x, y: v.y }; v.drawZ = 0;
    a.impactX = clamp(f.x + D * SKY_SPIN.ahead, a.lo, a.hi);
    f.face = D; sfx.whoosh(true); sfx.whoosh(false); shake = Math.max(shake, 8);
    burst(v.x, v.y - 40, ['#ffffff', '#ffd23f'], 16, Math.atan2(-(a.gy - v.y), (a.impactX - v.x)), 0.5, 620, { grav: 0 });
  }
  const u = clamp((t2 - SKY_SPIN.spin) / SKY_SPIN.hurl, 0, 1);
  v.x = lerp(a.thrownFrom.x, a.impactX, u); v.y = lerp(a.thrownFrom.y, a.gy, u);
  thrownSpin(a, D * Math.PI * 0.8);                             // head first
  v.face = -D;
  a.pose = pose({ lean: 0.55, bob: -6, legA: [0.8, 1.5], legB: [-0.4, 1.0], armA: [0.7, 0], armB: [0.5, -0.3], sc: stowed(f) });   // follow-through, arm flung down at them
  ghosts.push({ fig: figureOf(v), life: 0.16, max: 0.16, color: gs ? '#7fd8ff' : '#ffffff' });
  sparks(60);
  if (u >= 1) {
    // THE IMPACT: so hard they bounce right back up (toward him) - his combo starts here
    v.x = a.impactX; v.y = a.gy;
    painfulSlam(v, v.x, a.gy, 0, true);
    if (gs) lightningStrike(v);
    impactFrame = Math.max(impactFrame, 0.12); impactAt = { x: v.x, y: a.gy - 20, ang: Math.PI / 2, all: true, focus: true, invert: true };
    hitstop = Math.max(hitstop, 0.16); shake = Math.max(shake, 26); camPunch = 1;
    const back = Math.sign(f.x - v.x) || -D;                    // (bounces up leaning back his way)
    finishThrow(f, a, v, THROWS.skySpin, back, v.x, a.gy - 30, 0.04);
    if (v.action && v.action.type === 'hitstun' && !v.action.crit) v.action.dur += SKY_SPIN.bounceStun;
    f.vy = 0; f.vx = 0; f.ground = false;                       // ...and he's free up there, falling toward them
    f.airJumps = Math.max(f.airJumps || 0, 1); f.upSpecialUsed = false;
    a.pose = pose({ lean: 0.3, bob: -4, legA: [0.8, 1.4], legB: [0.3, 1.0], armA: [0.9, -0.4], armB: [0.6, -0.6], sc: stowed(f) });
  }
}
SKY_SPIN.bounceStun = 0.12;   // (extra stun on the bounce, on top of the usual throw bonus - time to get to them)

// ---------------- MAX MALICIOUS MOONSAULT (ultimate) ----------------
// A wrestling ring drops in around them. He IRISH-WHIPS them into the far ropes and bounces off the
// near ropes himself, they meet in the middle - LARIAT! - which flips them onto the mat. He leaps up onto
// the top turnbuckle, flexes all four arms... and comes down with a MOONSAULT (backflip body splash)
// that explodes in fire.
const MOON = { half: 290, post: 112 };
function updateWrestleUlt(U, dt) {
  const u = U.user, v = U.target;
  if (!U.ring) {
    const cx = clamp(U.baseX, STAGE.x + MOON.half + 40, STAGE.x + STAGE.w - MOON.half - 40);
    U.ring = { cx, y: STAGE.y, stretchL: 0, stretchR: 0, life: 1 };
    U.cx = cx;
    u.ground = v.ground = true;
    dust(cx - MOON.half, STAGE.y, 10, 2); dust(cx + MOON.half, STAGE.y, 10, 2);
    shake = Math.max(shake, 10); sfx.slam();
  }
  const R = U.ring, d = U.dir, cx = R.cx, gy = R.y, T = U.t;
  const once = k => !U.events.has(k) && U.events.add(k);
  const far = cx + d * MOON.half, nearRope = cx - d * MOON.half;
  const run = sp => pose({ lean: 0.55, bob: -4 + Math.abs(Math.sin(T * sp)) * 3, legA: [Math.sin(T * sp) * 1.0, 0.4 + Math.max(0, Math.cos(T * sp)) * 1.3],
                           legB: [-Math.sin(T * sp) * 1.0, 0.4 + Math.max(0, -Math.cos(T * sp)) * 1.3], armA: [-1.6, -0.4], armB: [-1.9, -0.3] });
  const limp = s => pose({ lean: -0.5, legA: [0.6, 0.6], legB: [-0.5, 0.4], armA: [-2.4, 0.3], armB: [2.3, -0.3], spin: s });
  u.vx = u.vy = v.vx = v.vy = 0;
  R.stretchL = R.stretchR = 0;
  u.anim += dt; v.anim += dt;
  u.hitFlash = Math.max(0, u.hitFlash - dt); v.hitFlash = Math.max(0, v.hitFlash - dt);
  U.jolt = Math.max(0, U.jolt - dt);
  const stretchAt = (side, amt) => { if (side === d) { if (d > 0) R.stretchR = amt; else R.stretchL = amt; } else { if (d > 0) R.stretchL = amt; else R.stretchR = amt; } };

  if (T < 0.15) {                                                  // grab
    u.x = cx - d * 30; u.y = gy; u.face = d;
    v.x = cx + d * 14; v.y = gy; v.face = -d;
    U.userPose = pose({ lean: 0.2, bob: -6, legA: [0.7, 0.5], legB: [-0.6, 0.2], grip: [44, -58] });
    U.victimPose = limp(0);
  } else if (T < 0.55) {                                           // Irish whip: them into the far ropes, him into the near ones
    const k = clamp((T - 0.15) / 0.3, 0, 1);
    v.x = lerp(cx + d * 14, far, easeOut(k)); v.face = -d; U.victimPose = limp(-d * 0.4);
    if (T >= 0.45) { const s = Math.sin(clamp((T - 0.45) / 0.1, 0, 1) * Math.PI) * 30; v.x = far + d * s; stretchAt(d, s); if (once('boingV')) sfx.whoosh(true); }
    const k2 = clamp((T - 0.2) / 0.28, 0, 1);
    if (T < 0.2) U.userPose = pose({ lean: 0.5, bob: -8, legA: [1.0, 0.7], legB: [-0.85, 0.1], armA: [1.7, 0], armB: [1.6, 0.05], armC: [1.5, 0.1], armD: [1.45, 0.1] });
    else { u.face = -d; u.x = lerp(cx - d * 30, nearRope, easeOut(k2)); U.userPose = run(22); }
    if (T >= 0.48) { const s = Math.sin(clamp((T - 0.48) / 0.07, 0, 1) * Math.PI) * 24; u.x = nearRope - d * s; stretchAt(-d, s); }
  } else if (T < 0.85) {                                           // both come off the ropes...
    const k = (T - 0.55) / 0.3;
    v.x = lerp(far, cx + d * 22, k); v.face = -d; U.victimPose = limp(d * 0.3);
    u.x = lerp(nearRope, cx - d * 22, k); u.face = d;
    U.userPose = k < 0.7 ? run(24) : pose({ lean: 0.2, bob: -8, legA: [0.9, 0.8], legB: [-0.7, 0.2], armA: [-1.7, -0.5], armB: [-1.6, -0.4], armC: [-1.2, -0.6], armD: [-1.1, -0.6] });
  } else if (T < 1.3) {                                            // ...LARIAT! flips them up and onto the mat
    if (once('lariat')) {
      v.damage += 6 * AIDEN_POWER.dmg * U.power; if (!v.transformed) v.ult = Math.min(ULT_MAX, (v.ult || 0) + 6);
      v.hitFlash = 0.1; U.jolt = 0.1;
      impactFrame = 0.12; impactAt = { x: cx + d * 10, y: gy - 64, ang: 0, all: true, focus: true, invert: true };
      hitstop = Math.max(hitstop, 0.16); shake = 20;
      burst(cx + d * 10, gy - 64, FIRE, 36, Math.PI / 2, 1.3, 650, { grav: -250 });
      painTexts.push({ x: cx, y: gy - 150, t: 0.7, max: 0.7, text: 'LARIAT!', big: true });
      sfx.hit(1); sfx.clash(true);
    }
    const k = (T - 0.85) / 0.45;
    v.x = cx + d * lerp(22, 70, k); v.y = gy - Math.sin(k * Math.PI) * 170 + (k > 0.85 ? 38 * (k - 0.85) / 0.15 : 0);
    U.victimPose = limp(-d * (0.4 + k * Math.PI * 1.1));
    U.userPose = pose({ lean: 0.4, bob: -10, legA: [0.95, 0.7], legB: [-0.8, 0.1], armA: [1.6, 0], armB: [0.3, -1.4], armC: [1.4, 0.1], armD: [0.1, -1.3] });
    u.x = cx - d * 22; u.face = d;
  } else if (T < 1.75) {                                           // he climbs the top turnbuckle
    if (once('mat')) { painfulSlam(v, cx + d * 70, gy, 0, false); v.damage += 2 * AIDEN_POWER.dmg * U.power; }
    v.x = cx + d * 70; v.y = gy + 38; U.victimPose = { ...pose({ lean: 0, legA: [0.1, 0.1], legB: [-0.1, 0.1], armA: [-2.6, 0.2], armB: [2.6, -0.2] }), spin: -d * Math.PI / 2 };
    const k = clamp((T - 1.3) / 0.3, 0, 1);
    const postX = far - d * 6;
    u.x = lerp(cx - d * 22, postX, easeOut(k)); u.y = gy - MOON.post * easeOut(k) - Math.sin(k * Math.PI) * 90;
    u.face = k < 1 ? d : -d;
    U.userPose = k < 1 ? pose({ lean: 0.3, legA: [1.4, 2.2], legB: [1.0, 2.0], armA: [2.4, -0.5], armB: [2.0, -0.4] })
                       : pose({ lean: -0.1, bob: -4, legA: [0.35, 0.2], legB: [-0.3, 0.15], armA: [2.5, -1.7], armB: [2.2, -1.8], armC: [1.4, -2.0], armD: [1.1, -2.1] });  // FLEX
    if (k >= 1 && once('flex')) { burst(u.x, u.y - 60, FIRE, 30, Math.PI / 2, 1.0, 400, { grav: -300 }); ring(u.x, u.y - 50); sfx.parry(); }
  } else if (T < 2.25) {                                           // MOONSAULT: backflip off the top rope onto them
    const k = (T - 1.75) / 0.5;
    const x0 = far - d * 6, x1 = cx + d * 70;
    u.face = -d;
    u.x = lerp(x0, x1, k); u.y = lerp(gy - MOON.post, gy + 30, k * k) - Math.sin(k * Math.PI) * 170;
    U.userPose = { ...pose({ lean: -0.3, legA: [1.2, 1.4], legB: [0.9, 1.2], armA: [2.6, 0.2], armB: [2.3, 0.2], armC: [2.0, 0.3], armD: [1.8, 0.3] }),
                   spin: d * Math.PI * 2 * easeOut(k) + (k > 0.85 ? -d * Math.PI / 2 * (k - 0.85) / 0.15 : 0) };
    if (Math.random() < dt * 60) ghosts.push({ fig: figureOf(u), life: 0.2, max: 0.2, color: '#ff8a3c' });
    if (once('flipSfx')) sfx.whoosh(true);
  } else {                                                         // KA-BOOM
    u.x = cx + d * 70; u.y = gy + 30; v.x = cx + d * 70; v.y = gy + 38;
    U.userPose = { ...pose({ lean: 0, bob: 0, legA: [0.1, 0.1], legB: [-0.1, 0.1], armA: [2.4, 0], armB: [-2.4, 0], armC: [1.8, 0], armD: [-1.8, 0] }), spin: d * Math.PI / 2 };
    if (once('splash')) {
      v.damage += 4 * AIDEN_POWER.dmg * U.power; v.hitFlash = 0.12;
      impactFrame = 0.22; impactAt = { x: v.x, y: gy - 20, ang: Math.PI / 2, all: true, focus: true, invert: true };
      hitstop = Math.max(hitstop, 0.3); shake = 28;
      for (let k = 0; k < 5; k++) burst(v.x + (k - 2) * 30, gy - 10, FIRE, 24, Math.PI / 2, 0.7, 700 + k * 60, { grav: -350 });
      cracks.push({ x: v.x, y: gy, life: 5, max: 5, seed: Math.random() * 1000, size: 2 });
      painTexts.push({ x: v.x, y: gy - 150, t: 1.0, max: 1.0, text: 'MAX MALICIOUS MOONSAULT!', big: true });
      dust(v.x, gy, 30, 3); ring(v.x, gy - 10); ring(v.x, gy - 40);
      sfx.slam(); sfx.slam(); sfx.hit(1); sfx.clash(true);
    }
    if (T >= 2.65) {
      R.life = 0;
      U.baseX = v.x; U.baseY = gy;
      u.y = gy;
      U.victimPose = null;
      endUlt(U);
      return;
    }
  }
}
// Ropes in the world: the whip's ring corner, and the ultimate's whole ring
function drawRopes() {
  const ropeCol = sketch ? '#c0392b' : '#d8262b', postCol = sketch ? '#1b1b1b' : '#2c2c34', pad = sketch ? '#1f3a93' : '#2c63d6';
  const post = (x, y) => {
    ctx.fillStyle = postCol; ctx.fillRect(snap(x - 5), snap(y - MOON.post), 10, MOON.post);
    ctx.fillStyle = pad; for (const h of [40, 72, 104]) ctx.fillRect(snap(x - 7), snap(y - h - 6), 14, 10);
  };
  ctx.save(); ctx.lineCap = 'round';
  for (const r of ropeFx) {
    ctx.globalAlpha = clamp(r.life / r.max * 3, 0, 1);
    post(r.x, r.y);
    ctx.strokeStyle = ropeCol; ctx.lineWidth = 3;
    for (const h of [40, 72, 104]) {                           // ropes run from the post back toward the ring
      const x0 = r.x, x1 = r.x - r.dir * r.len, y = r.y - h;
      ctx.beginPath(); ctx.moveTo(x0 + r.dir * r.stretch, y); ctx.quadraticCurveTo(lerp(x0, x1, 0.4) + r.dir * r.stretch * 0.6, y + 2, x1, y); ctx.stroke();
    }
  }
  if (ult && ult.def.wrestle && ult.ring) {
    const R = ult.ring, xL = R.cx - MOON.half, xR = R.cx + MOON.half, y = R.y;
    ctx.globalAlpha = 1;
    ctx.fillStyle = sketch ? 'rgba(31,58,147,0.2)' : '#1d2a5e';      // apron along the mat
    ctx.fillRect(snap(xL - 8), snap(y), xR - xL + 16, 14);
    post(xL, y); post(xR, y);
    ctx.strokeStyle = ropeCol; ctx.lineWidth = 3;
    for (const h of [40, 72, 104]) {
      ctx.beginPath(); ctx.moveTo(xL - R.stretchL, y - h);
      ctx.quadraticCurveTo(R.cx, y - h + 4, xR + R.stretchR, y - h); ctx.stroke();
    }
  }
  ctx.restore();
}
function updateRopes(dt) {
  for (let i = ropeFx.length - 1; i >= 0; i--) {
    const r = ropeFx[i];
    const busy = fighters.some(f => f.action && f.action.whip && f.action.whip.fx === r);
    if (!busy) r.life -= dt;
    if (r.life <= 0) ropeFx.splice(i, 1);
  }
}

// ---------------- STEEL CAGE (Aiden's transformation: CAGE MATCH) ----------------
// Transforming drops a steel cage down over him and EVERYONE in range (`range` px either side of him - friend, foe or
// clone, plus always the nearest opponent): ANARCHY. Nobody inside can leave it (they bounce off the bars and the
// roof). The more people it catches, the wider it is. It stays until he lands his ultimate (or powers down / is KO'd
// / everyone else in it is KO'd).
const CAGE = { w: 480, maxW: 780, h: 340, bounce: 0.55, range: 420, rangeY: 320 };
let cage = null;                     // { owner, members: [everyone inside, owner first], x0, x1, top, y, drop }
function startCage(f) {
  const t = nearestFoe(f);
  if (!t) return;
  if (!stageDef.ring) {                                          // TO THE RING: the whole match is teleported into the arena
    ringTrip = { prev: Math.max(0, STAGE_LIST.indexOf(stageDef)) };
    switchStage(STAGE_LIST.findIndex(q => q.ring));
    painTexts.push({ x: STAGE.x + STAGE.w / 2, y: STAGE.y - 260, t: 1.4, max: 1.4, text: 'TO THE RING!', big: true, ult: true });
  }
  if (stageDef.ring) {                                           // THE RING: the cage fills it - and EVERYONE is inside it
    const members = [f, ...fighters.filter(p => p !== f && p.respawnTimer <= 0 && !p.out && !p.dead && !(p.poofT > 0))];
    const x0 = ringL(), w = RING.w;
    cage = { owner: f, members, x0, x1: x0 + w, y: ringTop(), top: ringTop() - RING.cageH, drop: 0, ring: true };
    for (const p of members) {
      const inside = p.x > x0 + 20 && p.x < x0 + w - 20 && p.y <= ringTop() + 2 && p.y > cage.top + 60;
      if (!inside) {
        ghosts.push({ fig: figureOf(p), life: 0.25, max: 0.25, color: '#ffffff' });
        p.x = clamp(p.x, x0 + 50, x0 + w - 50); p.y = ringTop(); p.vx = p.vy = 0; p.ground = true; p.onPlatform = PLATFORMS.find(q => q.ringBox) || null;
        if (p.action && p.action.type !== 'attack') p.action = null;
      }
    }
    painTexts.push({ x: (cage.x0 + cage.x1) / 2, y: cage.top - 30, t: 1.2, max: 1.2, text: 'CAGE MATCH!', big: true });
    return;
  }
  const s = STAGE;
  const caught = fighters.filter(p => p !== f && p.respawnTimer <= 0 && !p.out && !p.dead && !(p.poofT > 0) &&
                                      Math.abs(p.x - f.x) <= CAGE.range && Math.abs(p.y - f.y) <= CAGE.rangeY);
  if (!caught.includes(t)) caught.push(t);
  const members = [f, ...caught];
  const xs = members.map(p => p.x), lo = Math.min(...xs), hi = Math.max(...xs);
  const w = Math.min(CAGE.maxW, s.w - 12, Math.max(CAGE.w, hi - lo + 160));
  const x0 = clamp((lo + hi) / 2 - w / 2, s.x + 6, s.x + s.w - 6 - w);
  cage = { owner: f, members, x0, x1: x0 + w, y: s.y, top: s.y - CAGE.h, drop: 0 };
  for (const p of members) {                                   // everyone caught ends up inside it
    const inside = p.x > x0 + 20 && p.x < x0 + w - 20 && p.y <= s.y + 2 && p.y > cage.top + 60;
    if (!inside) {
      ghosts.push({ fig: figureOf(p), life: 0.25, max: 0.25, color: '#ffffff' });
      p.x = clamp(p.x, x0 + 50, x0 + w - 50); p.y = s.y; p.vx = p.vy = 0; p.ground = true; p.onPlatform = null;
      if (p.action && p.action.type !== 'attack') p.action = null;
    }
  }
  painTexts.push({ x: (cage.x0 + cage.x1) / 2, y: cage.top - 30, t: 1.2, max: 1.2, text: 'CAGE MATCH!', big: true });
}
function breakCage() {
  const C = cage;
  if (!C) return;
  cage = null;
  if (ringTrip) { const prev = ringTrip.prev; ringTrip = null; switchStage(prev); }   // ...and straight back to the old stage (everyone keeps their momentum)
  for (let k = 0; k < 6; k++) burst(lerp(C.x0, C.x1, k / 5), lerp(C.top, C.y, Math.random()), ['#3a3a44', '#7a7a88', '#ffffff'], 6, Math.PI / 2, Math.PI, 500, { grav: 1400 });
  shake = Math.max(shake, 8); sfx.block();
}
function cageClamp(p, C) {
  const hw = (p.w || 30) / 2, stunned = p.action && p.action.type === 'hitstun';
  const wall = (x, dir) => {
    p.x = x;
    if (Math.sign(p.vx) === dir) {
      const sp = Math.abs(p.vx);
      p.vx = stunned ? -p.vx * CAGE.bounce : 0;                // knocked into the bars: bounces back off them
      if (stunned && sp > 300) { burst(x + dir * hw, p.y - 50, ['#cfcfd8', '#ffffff'], 10, dir > 0 ? Math.PI : 0, 0.8, 380, { grav: 600 }); shake = Math.max(shake, 6); sfx.block(); }
    }
  };
  if (p.x - hw < C.x0) wall(C.x0 + hw, -1);
  if (p.x + hw > C.x1) wall(C.x1 - hw, 1);
  const hgt = hurtH(p);
  if (p.y - hgt < C.top) {                                     // the roof
    p.y = C.top + hgt;
    if (p.vy < 0) { const sp = -p.vy; p.vy = stunned ? sp * CAGE.bounce : 0; if (stunned && sp > 300) { burst(p.x, C.top, ['#cfcfd8', '#ffffff'], 10, -Math.PI / 2, 0.8, 380, { grav: 600 }); sfx.block(); } }
  }
}
function updateCage(dt) {
  const C = cage;
  if (!C) return;
  const o = C.owner;
  const shipping = o.action && o.action.type === 'shipUlt';   // (stays up through his Pirate Ship Slam - shipImpact brings it down)
  if ((!o.transformed && !shipping) || o.respawnTimer > 0 || o.out || !fighters.includes(o)) { breakCage(); return; }
  // anyone KO'd (or a clone that's gone) is out of it; when nobody else is left inside, it comes down
  C.members = C.members.filter(p => p === o || (p.respawnTimer <= 0 && !p.out && !p.dead && !(p.poofT > 0) && fighters.includes(p)));
  if (C.members.length < 2) { breakCage(); return; }
  if (C.drop < 1) { C.drop = Math.min(1, C.drop + dt * 4); if (C.drop >= 1) { shake = Math.max(shake, 14); dust(C.x0, C.y, 12, 2); dust(C.x1, C.y, 12, 2); sfx.slam(); } }
  for (const p of C.members) {
    const a = p.action;
    if (a && ['ultSeq', 'ultVictim', 'shipUlt', 'thrown'].includes(a.type)) continue;
    cageClamp(p, C);
  }
}
function drawCage() {
  const C = cage;
  if (!C) return;
  const yOff = -(1 - easeOut(C.drop)) * 520;                    // drops in from above
  const iron = sketch ? '#1b1b1b' : '#34343d', hi = sketch ? '#1b1b1b' : '#6f6f7c';
  ctx.save(); ctx.translate(0, yOff);
  ctx.strokeStyle = hi; ctx.lineWidth = 2; ctx.globalAlpha = 0.8;  // chains it hangs from
  for (const x of [C.x0 + 30, C.x1 - 30]) { ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.moveTo(x, C.top - 8); ctx.lineTo(x, C.top - 400); ctx.stroke(); }
  ctx.setLineDash([]);
  ctx.globalAlpha = 0.5; ctx.strokeStyle = iron; ctx.lineWidth = 3; // bars (see-through enough to watch the fight)
  for (let x = C.x0 + 34; x < C.x1 - 12; x += 34) { ctx.beginPath(); ctx.moveTo(x, C.top); ctx.lineTo(x, C.y); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(C.x0, lerp(C.top, C.y, 0.5)); ctx.lineTo(C.x1, lerp(C.top, C.y, 0.5)); ctx.stroke();   // cross bar
  for (let x = C.x0 + 34; x < C.x1 - 12; x += 34) { ctx.beginPath(); ctx.moveTo(x - 17, C.top); ctx.lineTo(x, C.top - 14); ctx.lineTo(x + 17, C.top); ctx.stroke(); }   // roof lattice
  ctx.globalAlpha = 1;
  ctx.fillStyle = iron;                                         // corner posts + roof + floor frame
  ctx.fillRect(C.x0 - 7, C.top - 8, 14, C.y - C.top + 8); ctx.fillRect(C.x1 - 7, C.top - 8, 14, C.y - C.top + 8);
  ctx.fillRect(C.x0 - 7, C.top - 10, C.x1 - C.x0 + 14, 10); ctx.fillRect(C.x0 - 7, C.y - 6, C.x1 - C.x0 + 14, 6);
  ctx.fillStyle = hi; ctx.fillRect(C.x0 - 7, C.top - 10, C.x1 - C.x0 + 14, 3);
  for (const x of [C.x0, C.x1]) for (let y = C.top + 20; y < C.y; y += 60) { ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill(); }   // rivets
  ctx.restore();
}

// ---------------- PIRATE SHIP SLAM (Aiden's ultimate) ----------------
// A giant pirate ship sails into view behind him. He leaps up, grabs it by the bow, drags it down out of the sky,
// heaves it straight up over his head... and SLAMS it down flat across the stage in front of him. Anyone standing
// on the ground under it gets crushed - the only way out is to be IN THE AIR when it lands.
// (The game keeps running while he does it, so they can see it coming and jump.)
const SHIP = { L: 600, sky: 360, sailIn: 0.7, jumpEnd: 0.95, pullEnd: 1.25, holdEnd: 1.55, slamEnd: 1.72, end: 2.35, parry: 0.3 };   // (sped up; parry = how early you can shield the slam and still perfect-block it)
function startShipUlt(f) {
  const foe = nearestFoe(f);
  const dir = foe ? (Math.sign(foe.x - f.x) || f.face) : f.face;
  const s = f.onPlatform || STAGE;
  const x = clamp(f.x, s.x + 20, s.x + s.w - 20);
  f.face = dir;
  if (f.shipSong) stopBuffer(f.shipSong, 0.1);
  f.shipSong = playBuffer(shipUltBuf, SHIP_SONG.vol, SHIP_SONG.from);   // RUMAHOY - "Pirateship", from 1:08
  f.action = { type: 'shipUlt', t: 0, dir, x, gy: f.ground ? f.y : s.y, y0: f.y, ship: { px: x - dir * 1500, py: s.y - SHIP.sky, th: 0, alpha: 1 }, events: new Set(),
               // (the starting pose: the game freezes for a beat as the ult starts and draws him before his first step)
               pose: pose({ lean: -0.18, bob: -2, legA: [0.45, 0.2], legB: [-0.45, 0.1], armA: [3.1, 0.05], armB: [-1.57, 1.57], armC: [1.4, -1.5], armD: [-1.4, 1.5] }) };
}
// the ult's song fades out once he's finished (or if the ult ends any other way)
function endShipSong(f) { if (f.shipSong) { stopBuffer(f.shipSong, SHIP_SONG.fade); f.shipSong = null; } }
function stepShipUlt(f, a, dt) {
  const S = a.ship, d = a.dir, T = a.t, gy = a.gy, once = k => !a.events.has(k) && a.events.add(k);
  const skyY = gy - SHIP.sky + Math.sin(T * 3) * 6;
  f.vx = f.vy = 0; f.face = d; f.x = a.x; f.ground = false;
  if (T < SHIP.sailIn) {                                         // the ship sails in from behind him
    const k = easeOut(T / SHIP.sailIn);
    S.px = lerp(a.x - d * 1500, a.x - d * 10, k); S.py = skyY; S.th = 0;
    f.y = lerp(a.y0, gy, clamp(T / 0.3, 0, 1)); f.ground = f.y >= gy;
    a.pose = pose({ lean: -0.18, bob: -2, legA: [0.45, 0.2], legB: [-0.45, 0.1], armA: [3.1, 0.05], armB: [-1.57, 1.57], armC: [1.4, -1.5], armD: [-1.4, 1.5] });   // fist raised to it
    if (once('horn')) { sfx.beam(0.4); painTexts.push({ x: a.x, y: gy - 200, t: 1.0, max: 1.0, text: 'A PIRATE SHIP?!', big: true }); }
    if (Math.random() < dt * 20) burst(S.px - d * Math.random() * SHIP.L, S.py + 50, ['#ffffff', '#cfe8ff'], 2, Math.PI / 2, 0.6, 120, { grav: 300 });   // spray off the hull
  } else if (T < SHIP.jumpEnd) {                                 // he LEAPS up to it and grabs the bow
    const k = (T - SHIP.sailIn) / (SHIP.jumpEnd - SHIP.sailIn);
    S.px = a.x - d * 10; S.py = skyY; S.th = 0;
    f.y = lerp(gy, skyY + 125, easeOut(k));
    a.pose = pose({ lean: -0.1, legA: [0.9, 1.6], legB: [0.4, 1.2], armA: [3.0, 0], armB: [2.8, 0], armC: [2.5, 0.3], armD: [2.3, 0.3] });
    if (once('leap')) { dust(a.x, gy, 16, 2.2); ring(a.x, gy); sfx.whoosh(true); }
    if (k > 0.95 && once('grab')) { sfx.grab(); shake = Math.max(shake, 10); hitstop = Math.max(hitstop, 0.08); }
  } else if (T < SHIP.pullEnd) {                                 // drags it down out of the sky, swinging it up overhead
    const k = (T - SHIP.jumpEnd) / (SHIP.pullEnd - SHIP.jumpEnd);
    f.y = lerp(skyY + 125, gy, k * k);
    S.px = a.x; S.py = f.y - 125; S.th = -Math.PI / 2 * easeOut(k);
    a.pose = pose({ lean: -0.15, legA: [0.6, 0.8], legB: [-0.4, 0.6], armA: [3.05, 0], armB: [2.9, 0.05], armC: [2.7, 0.1], armD: [2.6, 0.1] });
    if (k > 0.97 && once('land')) { dust(a.x, gy, 24, 3); ring(a.x, gy); shake = Math.max(shake, 16); sfx.slam(); }
  } else if (T < SHIP.holdEnd) {                                 // holds it straight up over his head - JUMP!
    f.y = gy; f.ground = true;
    S.px = a.x + (Math.random() - 0.5) * 3; S.py = gy - 125; S.th = -Math.PI / 2 + Math.sin(T * 30) * 0.02;
    a.pose = pose({ lean: -0.1, bob: -8, legA: [0.7, 0.6], legB: [-0.6, 0.4], armA: [3.05, 0], armB: [2.9, 0.05], armC: [2.7, 0.1], armD: [2.6, 0.1] });
    shake = Math.max(shake, 3);
    if (once('warn')) {
      sfx.parry();
      for (const t of fighters) if (!allies(f, t) && t !== f && t.respawnTimer <= 0) painTexts.push({ x: t.x, y: t.y - 150, t: 0.8, max: 0.8, text: 'JUMP!', big: true });
    }
  } else if (T < SHIP.slamEnd) {                                 // SLAM
    const k = (T - SHIP.holdEnd) / (SHIP.slamEnd - SHIP.holdEnd);
    f.y = gy; f.ground = true;
    S.px = a.x + d * 10 * k; S.py = lerp(gy - 125, gy - 70, k * k); S.th = -Math.PI / 2 - Math.PI / 2 * k * k;
    a.pose = pose({ lean: 0.5 * k, bob: -8 - 16 * k, legA: [0.9, 1.0], legB: [-0.7, 0.5], armA: [lerp(3.05, 1.4, k), 0], armB: [lerp(2.9, 1.2, k), 0], armC: [lerp(2.7, 1.1, k), 0.1], armD: [lerp(2.6, 1.0, k), 0.1] });
    if (once('swing')) sfx.whoosh(true);
  } else {
    S.px = a.x + d * 10; S.py = gy - 70; S.th = -Math.PI;
    f.y = gy; f.ground = true;
    if (once('impact')) shipImpact(f, a);
    S.alpha = clamp(1 - (T - SHIP.slamEnd - 0.35) / 0.35, 0, 1);  // breaks up and fades away
    if (Math.random() < dt * 30) burst(a.x + d * Math.random() * SHIP.L, gy - 20, ['#6b3d1f', '#8a5a2e', '#3b200e'], 2, Math.PI / 2, 1.0, 420, { grav: 1400 });
    if (T >= SHIP.end) { f.action = { type: 'land', t: 0, dur: 0.3 }; endShipSong(f); return; }
  }
}
function shipImpact(f, a) {
  const d = a.dir, gy = a.gy, U = CHARACTERS.AIDEN.ult;
  const x0 = Math.min(a.x - d * 40, a.x + d * (SHIP.L + 60)), x1 = Math.max(a.x - d * 40, a.x + d * (SHIP.L + 60));
  // CAGED = a GUARANTEED hit: anyone shut in his steel cage gets crushed wherever they are in it (jumping won't save them)
  const caged = cage && cage.owner === f ? cage.members.filter(t => t !== f) : [];
  for (const t of fighters) {
    if (t === f || allies(f, t) || t.respawnTimer > 0 || t.dead || t.out || t.poofT > 0 || t.halo > 0) continue;
    const inCage = caged.includes(t);
    if (!inCage && (t.x < x0 || t.x > x1)) continue;
    // PERFECT BLOCK: shield thrown up right as the ship comes down (the usual perfect-block timing) = no damage, even
    // shut in the cage. A shield that's just HELD up blocks it too - but no shield can take a whole ship: it's a
    // GUARANTEED SHIELD BREAK (no damage, but they're left dizzy and wide open).
    const aiParryOk = t.controller !== 'dummy' || Math.random() < ({ EASY: 0.1, NORMAL: 0.3, HARD: 0.55, MASTER: 0.7, IMPOSSIBLE: 0.97, BOSS: 1 }[(t.cpuLevel || DUMMY_MODES[dummyMode]).slice(3)] ?? 0.3);
    // (a bit more lenient than a normal hit: a shield thrown up any time from "JUMP!" ending - when the swing starts - counts)
    if (a.comeback && inCage) t.shielding = false;            // (HIS COMEBACK: shut in the cage with him - no shield saves them)
    if (t.shielding && t.shieldAge <= SHIP.parry && aiParryOk) {
      perfectBlock(t, {}, t.x, t.y - 60);                       // (the flash, the sound, a full shield - Heel isn't staggered: he's mid-ult)
      painTexts.push({ x: t.x, y: t.y - 160, t: 0.9, max: 0.9, text: 'PERFECT BLOCK!', big: true });
      continue;
    }
    if (t.shielding) {                                         // BLOCKED... and the shield SHATTERS
      burst(t.x, t.y - 50, ['#a8ecff', '#ffffff', '#6b3d1f'], 30, 0, Math.PI, 650, { grav: 600 });
      t.shieldHP = 0; breakShield(t);
      painTexts.push({ x: t.x, y: t.y - 160, t: 1.0, max: 1.0, text: 'SHIELD BROKEN!', big: true });
      continue;
    }
    if (!t.ground && !inCage) { painTexts.push({ x: t.x, y: t.y - 130, t: 0.7, max: 0.7, text: 'DODGED!', big: false }); continue; }   // in the air = safe (unless caged)
    if (inCage) { t.invuln = 0; if (t.action && ['air', 'roll', 'spot'].includes(t.action.type)) t.action = null; t.y = gy; t.vy = 0; t.ground = true; }
    t.shielding = false; if (t.action && ['grabbed', 'whipped'].includes(t.action.type)) t.action = null;
    const pre = t.damage;                                       // (their % going in: past AIDEN_ULT_KO it's a sure KO)
    painfulSlam(t, t.x, gy, 1, true);
    knock(t, aidenUltKO({ ...U.final, ultFinal: true }, pre), Math.sign(t.x - a.x) || d, f.ultPower || 1, t.x, gy - 40);
    painTexts.push({ x: t.x, y: t.y - 160, t: 1.0, max: 1.0, text: 'CRUSHED!', big: true });
  }
  impactFrame = 0.22; impactAt = { x: a.x + d * SHIP.L / 2, y: gy - 30, ang: Math.PI / 2, all: true, focus: true, invert: true };
  hitstop = Math.max(hitstop, 0.3); shake = 30; camPunch = 1;
  for (let k = 0; k <= 8; k++) {
    const x = a.x + d * SHIP.L * k / 8;
    dust(x, gy, 10, 3);
    burst(x, gy - 30, ['#6b3d1f', '#8a5a2e', '#3b200e', '#e9e2cc'], 10, Math.PI / 2, 1.1, 650, { grav: 1400 });
    if (k % 2 === 0) burst(x, gy - 10, FIRE, 10, Math.PI / 2, 0.6, 500, { grav: -250 });
  }
  cracks.push({ x: a.x + d * SHIP.L / 2, y: gy, life: 5, max: 5, seed: Math.random() * 1000, size: 2.4 });
  painTexts.push({ x: a.x + d * SHIP.L / 2, y: gy - 220, t: 1.1, max: 1.1, text: 'PIRATE SHIP SLAM!', big: true });
  sfx.slam(); sfx.huge(); sfx.clash(true); heelSay(f, 'roar');
  if (cage && cage.owner === f) breakCage();        // the ship smashes the cage to pieces too
}
// BOTH of Aiden's ultimates (the Pirate Ship Slam and Dead Man's Deck Match): anyone already at AIDEN_ULT_KO % or more
// when the finishing blow lands is KNOCKED OUT - a sure KO, straight off the stage (pre = their % before that blow)
const AIDEN_ULT_KO = 150;
const aidenUltKO = (h, pre) => pre >= AIDEN_ULT_KO ? { ...h, koAt: 0.001 } : h;
// ---- AIDEN'S COMEBACK: CAGE MATCH - PIRATE SHIP SLAM ----
// Knocked out on one of his LAST TWO stocks with a FULL meter (once a match): he never goes out. He's back in the middle of
// the stage, the steel cage drops over him and whoever knocked him out (TO THE RING, like his transformation), and he
// goes straight into his PIRATE SHIP SLAM. Shut in the cage, there's no escape: no jumping it, no shielding it - a
// GUARANTEED hit (and at 150%+, a sure KO).
function startHeelComeback(f) {
  f.heelCbUsed = true; f.ult = 0; f.ultPower = 1;
  const foe = comebackFoe(f) || nearestFoe(f);
  const cx = (stageL() + stageR()) / 2, side = foe ? (Math.sign(foe.x - cx) || 1) : 1;
  Object.assign(f, { respawnTimer: 0, shielding: false, vx: 0, vy: 0, x: cx - side * 80, y: STAGE.y, ground: true, onPlatform: null, action: null, face: side });
  if (foe && !unstoppable(foe)) {                                // (they're dragged in with him: right in front of him, on the floor)
    ghosts.push({ fig: figureOf(foe), life: 0.25, max: 0.25, color: '#ffffff' });
    Object.assign(foe, { x: cx + side * 120, y: STAGE.y, vx: 0, vy: 0, ground: true, onPlatform: null, shielding: false });
    if (foe.action && foe.action.type !== 'hitstun') foe.action = null;
  }
  f.invuln = Math.max(f.invuln || 0, SHIP.end + 0.6);           // (untouchable while he does it)
  ultBanner = { t: 1.4, title: 'COMEBACK', name: 'CAGE MATCH: PIRATE SHIP SLAM', color: f.color, who: f };
  burst(f.x, STAGE.y - 60, [f.color, '#ff8a3c', '#ffffff'], 40, 0, Math.PI, 700, { grav: -100 }); shake = Math.max(shake, 16); sfx.slam();
  heelSay(f, 'roar');
  startCage(f);                                                  // (the cage - and the trip to the ring - first...)
  if (cage && cage.owner === f && foe && !cage.members.includes(foe)) cage.members.push(foe);
  startShipUlt(f);                                               // ...then the ship
  f.action.comeback = true;
}
// The ship itself. Built pointing right from its bow (the end he grabs), deck up; turned by th round the bow,
// and mirrored when he's facing right (so it's always behind him first, then over his head, then in front)
function drawPirateShip(S, dir) {
  const L = SHIP.L, wood = sketch ? '#8a5a2e' : '#6b3d1f', dark = sketch ? '#1b1b1b' : '#3b200e', lite = '#94612f', gold = '#e0b040';
  ctx.save();
  ctx.globalAlpha = S.alpha ?? 1;
  ctx.translate(S.px, S.py);
  if (dir > 0) ctx.scale(-1, 1);
  ctx.rotate(S.th);
  const up = Math.cos(S.th);                                    // 1 = deck up, -1 = upside down
  // masts + sails (only while it's still the right way up-ish: they snap off when it's slammed)
  if (up > -0.3) {
    for (const [mx, mh, sw] of [[L * 0.36, 290, 120], [L * 0.66, 240, 100]]) {
      ctx.strokeStyle = dark; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(mx, -36); ctx.lineTo(mx, -36 - mh); ctx.stroke();
      ctx.strokeStyle = wood; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(mx - sw / 2, -36 - mh * 0.85); ctx.lineTo(mx + sw / 2, -36 - mh * 0.85); ctx.stroke();   // yard
      ctx.fillStyle = sketch ? '#f4ecd8' : '#1c1c22';             // black pirate sails...
      ctx.beginPath(); ctx.moveTo(mx - sw / 2, -36 - mh * 0.85); ctx.lineTo(mx + sw / 2, -36 - mh * 0.85);
      ctx.quadraticCurveTo(mx + sw / 2 + 18, -36 - mh * 0.5, mx + sw / 2 - 4, -36 - mh * 0.22); ctx.lineTo(mx - sw / 2 + 4, -36 - mh * 0.22);
      ctx.quadraticCurveTo(mx - sw / 2 + 18, -36 - mh * 0.5, mx - sw / 2, -36 - mh * 0.85); ctx.fill();
      ctx.fillStyle = '#f2efe6';                                  // ...with a white skull & crossbones
      const sy = -36 - mh * 0.55;
      ctx.beginPath(); ctx.arc(mx + 8, sy, 13, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(mx + 1, sy + 6, 14, 9);
      ctx.strokeStyle = '#f2efe6'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(mx - 14, sy + 26); ctx.lineTo(mx + 30, sy + 8); ctx.moveTo(mx - 14, sy + 8); ctx.lineTo(mx + 30, sy + 26); ctx.stroke();
      ctx.fillStyle = '#1c1c22'; ctx.beginPath(); ctx.arc(mx + 3, sy - 1, 3.5, 0, Math.PI * 2); ctx.arc(mx + 13, sy - 1, 3.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.moveTo(L * 0.36, -326); ctx.lineTo(L * 0.36 + 44, -316); ctx.lineTo(L * 0.36, -304); ctx.fill();   // flag
    ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-70, -66); ctx.lineTo(L * 0.36, -320); ctx.lineTo(L * 0.66, -270); ctx.lineTo(L - 10, -70); ctx.stroke();   // rigging
  } else {
    ctx.fillStyle = dark; for (const mx of [L * 0.36, L * 0.66]) ctx.fillRect(mx - 5, -60, 10, 26);   // snapped-off stumps
  }
  // bowsprit
  ctx.strokeStyle = dark; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(10, -30); ctx.lineTo(-70, -66); ctx.stroke();
  // hull
  ctx.fillStyle = wood;
  ctx.beginPath(); ctx.moveTo(0, -36); ctx.quadraticCurveTo(10, 20, 70, 46); ctx.lineTo(L - 70, 46); ctx.quadraticCurveTo(L - 10, 30, L, -40);
  ctx.lineTo(L, -74); ctx.lineTo(L - 130, -74); ctx.lineTo(L - 130, -40); ctx.lineTo(0, -36); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = dark; ctx.lineWidth = 3; ctx.stroke();
  if (!sketch) {
    ctx.strokeStyle = lite; ctx.lineWidth = 2;                    // planks
    for (const y of [-14, 8, 28]) { ctx.beginPath(); ctx.moveTo(18 + (y > 0 ? 20 : 0), y); ctx.lineTo(L - 24 - (y > 0 ? 20 : 0), y); ctx.stroke(); }
    ctx.strokeStyle = gold; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(4, -34); ctx.lineTo(L - 130, -38); ctx.lineTo(L - 130, -72); ctx.lineTo(L, -72); ctx.stroke();   // gold trim
  }
  ctx.fillStyle = '#16100a';                                     // gun ports, cannons poking out
  for (let x = 90; x < L - 150; x += 70) {
    ctx.fillRect(x, -6, 18, 14);
    ctx.fillStyle = '#222'; ctx.fillRect(x + 4, -2, 10, 6); ctx.fillStyle = '#16100a';
  }
  ctx.restore();
}
// (behind everyone while it sails in and is held up; in FRONT of them once it's coming down on them)
function drawShipUlts(front) {
  for (const f of fighters) if (f.action && f.action.type === 'shipUlt' && (f.action.t >= SHIP.holdEnd) === !!front) drawPirateShip(f.action.ship, f.action.dir);
}

// ---------------- DEAD MAN'S DECK MATCH (Aiden's GRAB ultimate) ----------------
// Press ULT while holding someone in ANY grab or throw: a flash, and the two of them are suddenly on the deck of a
// pirate ship out at sea - with a wrestling ring built on it. He runs the ropes (bouncing off them, leaping over
// his dazed opponent), FLYING ARM BAR - SNAP, their arm's broken - climbs the top turnbuckle, flexes... then jumps
// SUPER high, way up past the clouds, and comes down with a NUCLEAR ELBOW DROP (a mushroom cloud over the ship).
// Then another flash and they're back on the stage, the victim blasted away.
const DECK = { half: 300, post: 112, jumpH: 1500 };
const DT_ = {                           // the timeline (seconds)
  warp: 0.35, warpIn: 0.7,              // white-out: off to the ship / fade in on it
  runs: [[0.7, 1.0], [1.08, 1.55], [1.63, 2.1], [2.18, 2.42]],   // the rope runs: back, forward, back, then at them
  leap: 2.62, down: 2.8, snap: 3.3, armEnd: 3.62,
  climb: 4.2, flex: 4.6, rise: 5.3, hang: 5.55, drop: 5.85,
  back: 7.35, end: 7.75,
};
function heldVictim(f) {                // whoever f has hold of right now (grab, throw, whip...)
  return fighters.find(t => t !== f && t.action && t.action.holder === f && ['grabbed', 'whipped', 'thrown'].includes(t.action.type) && t.respawnTimer <= 0);
}
function startDeckUlt(f, v) {
  const def = CHARACTERS[f.char].grabUlt, a0 = f.action;      // (a0: the throw he's in the middle of, if any)
  f.ultPower = 0.5 + 0.5 * clamp((f.ult || 0) / ULT_MAX, 0, 1);
  f.ult = 0; f.ultBuf = 0; f.atkBuf = f.spcBuf = f.grabBuf = 0; f.shielding = false; f.ultNerfT = ULT_NERF.time;   // (half meter gain for a while - see ULT_NERF)
  if (cage && cage.owner === f) breakCage();
  heelSay(f, 'roar');
  ultBanner = { t: 1.1, name: def.name, color: f.color, who: f };
  hitstop = Math.max(hitstop, 0.3);
  shake = Math.max(shake, 10);
  sfx.parry(); sfx.clash(true);
  startUltSequence(f, v, def);
  const U = ult;
  U.phase = 'deck'; U.dir = f.face || 1;
  U.userPose = pose({ lean: 0.2, bob: -6, legA: [0.7, 0.5], legB: [-0.6, 0.2], grip: [44, -58] });   // (drawn before its first update)
  U.victimPose = pose({ lean: -0.5, legA: [0.6, 0.6], legB: [-0.5, 0.4], armA: [-2.4, 0.3], armB: [2.3, -0.3] });
  U.home = { ux: f.x, uy: f.y, vx: v.x, vy: v.y };
  // Straight out of the SPINNING PILEDRIVER or the YARRKO: the throw carries on UP into the sky, and they come
  // down out of it onto the ship - the piledriver / the YARRKO lands on the deck, and the ult goes on from there
  U.entry = a0 && a0.type === 'throw' && a0.kind === 'piledriver' ? 'spd' : a0 && a0.type === 'throw' && a0.kind === 'rko' ? 'rko' : null;
  if (!f.ground) {                                                 // (they come back down on the floor the throw started from)
    const floor = a0 && a0.gy0 !== undefined ? a0.gy0 : STAGE.y;
    U.home.uy = U.home.vy = floor; U.home.vx = f.x + (f.face || 1) * 40;
  }
  if (f.shipSong) stopBuffer(f.shipSong, 0.1);
  f.shipSong = playBuffer(deckUltBuf || shipUltBuf, DECK_SONG.vol, deckUltBuf ? DECK_SONG.from : SHIP_SONG.from);   // "Poop Deck Party" from 1:11
}
function updateDeckUlt(U, dt) {
  const u = U.user, v = U.target, d = U.dir, T = U.t;
  const cx = STAGE.x + STAGE.w / 2, gy = STAGE.y, H_ = DECK.half;
  const once = k => !U.events.has(k) && U.events.add(k);
  u.vx = u.vy = v.vx = v.vy = 0;
  u.anim += dt; v.anim += dt;
  u.hitFlash = Math.max(0, u.hitFlash - dt); v.hitFlash = Math.max(0, v.hitFlash - dt);
  U.jolt = Math.max(0, U.jolt - dt);
  U.cheer = Math.max(1, (U.cheer || 1) - dt * 1.5);                // the crew goes wild on the big moments
  if (U.entry && !U.entryDone) return stepDeckEntry(U, dt);        // (out of the piledriver / YARRKO: they fall onto the ship)
  // white-out flash in and out of the scene
  U.white = T < DT_.warp ? T / DT_.warp : T < DT_.warpIn ? 1 - (T - DT_.warp) / (DT_.warpIn - DT_.warp)
          : T > DT_.back ? Math.min(1, (T - DT_.back) / 0.2) * (T < DT_.back + 0.25 ? 1 : 1 - (T - DT_.back - 0.25) / 0.15) : 0;
  if (T < DT_.warp) {                                              // still on the stage, about to vanish
    U.cam = null;
    U.userPose = pose({ lean: 0.2, bob: -6, legA: [0.7, 0.5], legB: [-0.6, 0.2], grip: [44, -58] });
    U.victimPose = pose({ lean: -0.5, legA: [0.6, 0.6], legB: [-0.5, 0.4], armA: [-2.4, 0.3], armB: [2.3, -0.3] });
    return;
  }
  if (T < DT_.back + 0.2) {
    if (once('arrive')) { U.scene = true; U.ropes = { L: 0, R: 0 }; particles.length = 0; ghosts.length = 0; sfx.huge(); }
  }
  U.ropes.L = U.ropes.R = 0;
  const ropeX = side => cx + side * H_;                          // side: +d = the far ropes, -d = the near ones
  const stretch = (side, amt) => { if (side > 0) U.ropes.R = amt; else U.ropes.L = amt; };
  const run = sp => pose({ lean: 0.55, bob: -4 + Math.abs(Math.sin(T * sp)) * 3, legA: [Math.sin(T * sp) * 1.0, 0.4 + Math.max(0, Math.cos(T * sp)) * 1.3],
                           legB: [-Math.sin(T * sp) * 1.0, 0.4 + Math.max(0, -Math.cos(T * sp)) * 1.3], armA: [-1.6, -0.4], armB: [-1.9, -0.3], armC: [-1.3, -0.5], armD: [-1.5, -0.4] });
  const lying = (armA, armB, extra = {}) => ({ ...pose({ lean: 0, legA: [0.12, 0.1], legB: [-0.12, 0.1], armA, armB, ...extra }), spin: -d * Math.PI / 2 });
  const vx0 = cx + d * 40;                                         // where the victim stands (and later lies)
  const dazed = () => { const w = Math.sin(T * 5); return pose({ lean: -0.15 + w * 0.15, bob: -4, legA: [0.35, 0.3], legB: [-0.35, 0.3], armA: [-0.4 + w * 0.3, 0.3], armB: [0.5 - w * 0.3, 0.3] }); };
  U.caption = null;
  let camX = cx, camY = gy - 150, camZ = 1.0;

  if (T < DT_.leap) {
    // ---- ROPE RUNS: he bounces back and forth off the ropes, hurdling his dazed opponent each time ----
    v.x = vx0; v.y = gy; v.face = Math.sign(u.x - v.x) || -d; U.victimPose = dazed();
    const legs = DT_.runs, from = [cx - d * 60, ropeX(-d), ropeX(d), ropeX(-d)], to = [ropeX(-d), ropeX(d), ropeX(-d), vx0 - d * 120];
    let i = legs.findIndex(([a, b]) => T < b);
    if (i < 0) i = legs.length;
    if (i < legs.length && T >= legs[i][0]) {                      // running a leg
      const [a, b] = legs[i], k = (T - a) / (b - a);
      u.x = lerp(from[i], to[i], i === 0 ? easeOut(k) : k);
      u.face = Math.sign(to[i] - from[i]);
      const near = Math.max(0, 1 - Math.abs(u.x - v.x) / 80);       // hurdles over them
      u.y = gy - Math.sin(near * Math.PI / 2) * 95;
      U.userPose = near > 0.2 ? pose({ lean: 0.4, legA: [1.6, 1.4], legB: [-0.9, 1.6], armA: [2.4, 0.2], armB: [1.6, 0], armC: [2.1, 0.2], armD: [1.4, 0] }) : run(26);
      if (near > 0.5 && once('hop' + i)) sfx.whoosh(false);
      if (Math.floor(T * 9) !== Math.floor((T - dt) * 9) && near < 0.2) sfx.step();
    } else if (i < legs.length) {                                   // bouncing off the ropes between legs
      const side = Math.sign(from[i] - cx), [a] = legs[i], b0 = legs[i - 1] ? legs[i - 1][1] : a;
      const k = clamp((T - b0) / (a - b0), 0, 1), s = Math.sin(k * Math.PI) * 30;
      u.x = ropeX(side) + side * s; u.y = gy; u.face = side; stretch(side, s);
      U.userPose = pose({ lean: -0.35, bob: -6, legA: [0.3, 0.3], legB: [-0.6, 0.5], armA: [-2.4, 0.4], armB: [-2.2, 0.3], armC: [-2.0, 0.4], armD: [-1.9, 0.3] });   // back into the ropes
      if (once('boing' + i)) { sfx.whoosh(true); shake = Math.max(shake, 4); }
    } else {                                                        // the leap: up and onto them
      const k = clamp((T - legs[legs.length - 1][1]) / (DT_.leap - legs[legs.length - 1][1]), 0, 1);
      u.x = lerp(vx0 - d * 120, vx0 - d * 10, k); u.y = gy - Math.sin(k * Math.PI) * 120 - 20 * k; u.face = d;
      U.userPose = pose({ lean: 1.0, legA: [1.7, 1.9], legB: [1.3, 1.7], armA: [1.6, 0], armB: [1.4, 0.1], armC: [1.2, 0], armD: [1.0, 0.1] });
      if (once('leap')) { sfx.whoosh(true); heelSay(u, 'shout'); }
    }
    if (T < 1.0) U.caption = 'WELCOME ABOARD...';
    else U.caption = 'RUNNING THE ROPES!';
    camZ = 1.3; camY = gy - 110;
  } else if (T < DT_.armEnd) {
    // ---- FLYING ARM BAR (standing - like the photo): he lands ON them, legs hooked over their shoulder and round
    //      their neck, their arm pulled straight up across his chest - hanging off it, leaning back, cranking it while
    //      they stagger under him... SNAP. Then they both drop: them flat on the mat, him onto his feet. ----
    const snapped = T >= DT_.snap, crank = clamp((T - DT_.leap) / (DT_.snap - DT_.leap), 0, 1);
    const fall = clamp((T - DT_.snap - 0.08) / 0.2, 0, 1);             // after the snap: down they go
    const sway = Math.sin(T * 9) * (1 - fall);
    v.face = -d; u.face = d;
    if (fall <= 0) {
      v.x = vx0 + d * sway * 6; v.y = gy;
      // standing, knees buckling under his weight, leaning back, their arm straight up - then bent the WRONG way
      U.victimPose = pose({ lean: -0.2 - 0.25 * crank + sway * 0.06, bob: -6 - 12 * crank, legA: [0.55 + 0.2 * crank, 0.8 + 0.5 * crank], legB: [-0.5, 0.6 + 0.4 * crank],
                            armA: snapped ? [2.25, -1.7] : [2.25 + Math.sin(T * 30) * 0.05 * crank, 0], armB: [-0.7 + Math.sin(T * 12) * 0.5, 0.6] });
      // him: hips up at their shoulder, both legs hooked forward over it (one round the neck, one across the chest),
      // body leaning back off them, all four hands on their wrist, cranking it back against his chest
      u.x = v.x - d * 34; u.y = gy - 14 + 6 * crank;
      const tips = figureTips(v), wr = tips ? tips.hA : { x: v.x - d * 24, y: gy - 92 };
      const g = [(wr.x - u.x) * u.face / 1.12, (wr.y - u.y) / 1.12];
      U.userPose = { ...pose({ lean: -0.85 - 0.3 * crank, bob: 0, legA: [1.95, 1.9], legB: [1.35, 1.2], grip: g, lowFree: false }), raw: true };
      if (!snapped && Math.random() < dt * 20) U.jolt = 0.03;
      if (once('latch')) { sfx.grab(); shake = Math.max(shake, 10); hitstop = Math.max(hitstop, 0.08); }
    } else {
      // they topple straight back onto the mat; he drops off and lands on his feet beside them
      v.x = vx0; v.y = lerp(gy, gy + 38, easeOut(fall));
      U.victimPose = { ...pose({ lean: 0, legA: [0.12, 0.1], legB: [-0.12, 0.1], armA: [1.57, -1.4], armB: [2.6, -0.2] }), spin: -d * Math.PI / 2 * easeOut(fall) };
      u.x = lerp(vx0 - d * 34, vx0 - d * 30, fall); u.y = lerp(gy - 14, gy, fall * fall);
      U.userPose = pose({ lean: 0.3, bob: -14 * (1 - fall), legA: [0.9, 1.2], legB: [-0.5, 0.8], armA: [1.2, 0.5], armB: [1.0, 0.5], armC: [0.8, 0.6], armD: [0.6, 0.6] });
      if (fall >= 1 && once('mat')) { painfulSlam(v, vx0, gy, 0, false); shake = Math.max(shake, 12); v.damage += 3 * AIDEN_POWER.dmg * U.power; }
    }
    if (snapped && once('snap')) {
      U.cheer = 2.2;
      v.damage += 9 * AIDEN_POWER.dmg * U.power; if (!v.transformed) v.ult = Math.min(ULT_MAX, (v.ult || 0) + 9);
      v.hitFlash = 0.15; U.jolt = 0.15;
      impactFrame = 0.14; impactAt = { x: vx0, y: gy - 70, ang: 0, all: false, focus: true, invert: true };
      hitstop = Math.max(hitstop, 0.25); shake = 22;
      burst(vx0, gy - 70, ['#ffffff', '#ffd23f'], 20, 0, Math.PI, 500, { grav: 0 });
      sfx.snap(); sfx.hit(1); heelSay(u, 'effort');
    }
    U.caption = snapped ? 'SNAP!!' : 'FLYING ARM BAR!';
    camX = vx0 - d * 12; camY = gy - 70; camZ = 2.0;
  } else if (T < DT_.flex) {
    // ---- up onto the top turnbuckle (the corner past their feet) and FLEX ----
    v.x = vx0; v.y = gy + 38; v.face = -d;
    U.victimPose = { ...pose({ lean: 0, legA: [0.12, 0.1], legB: [-0.12, 0.1], armA: [1.57, -1.4], armB: [2.6, -0.2] }), spin: -d * Math.PI / 2 };
    const postX = ropeX(d) - d * 6;
    const k = clamp((T - DT_.armEnd) / (DT_.climb - DT_.armEnd), 0, 1);
    if (k < 1) {
      u.x = lerp(vx0 - d * 30, postX, easeOut(k)); u.y = gy - DECK.post * easeOut(k) - Math.sin(k * Math.PI) * 80;
      u.face = d;
      U.userPose = pose({ lean: 0.3, legA: [1.4, 2.2], legB: [1.0, 2.0], armA: [2.4, -0.5], armB: [2.0, -0.4], armC: [2.2, -0.3], armD: [1.8, -0.3] });
      if (once('climb')) sfx.whoosh(true);
    } else {
      u.x = postX; u.y = gy - DECK.post; u.face = -d;
      U.userPose = pose({ lean: -0.1, bob: -4, legA: [0.35, 0.2], legB: [-0.3, 0.15], armA: [2.5, -1.7], armB: [2.2, -1.8], armC: [1.4, -2.0], armD: [1.1, -2.1] });   // FLEX
      if (once('flex')) { burst(u.x, u.y - 60, FIRE, 30, Math.PI / 2, 1.0, 400, { grav: -300 }); ring(u.x, u.y - 50); sfx.parry(); heelSay(u, 'roar'); U.cheer = 2.2; }
    }
    U.caption = 'TO THE TOP ROPE!';
    camX = cx + d * 140; camY = gy - 130; camZ = 1.25;
  } else if (T < DT_.drop) {
    // ---- the jump: SUPER high, way up through the clouds... then the NUCLEAR ELBOW comes down ----
    v.x = vx0; v.y = gy + 38; v.face = -d;
    const postX = ropeX(d) - d * 6, topY = gy - DECK.post - DECK.jumpH;
    if (T < DT_.rise) {
      const k = (T - DT_.flex) / (DT_.rise - DT_.flex);
      u.x = lerp(postX, vx0, k); u.y = lerp(gy - DECK.post, topY, easeOut(k)); u.face = -d;
      U.userPose = pose({ lean: -0.1, legA: [0.2, 0.2], legB: [-0.2, 0.2], armA: [3.1, 0], armB: [3.0, 0], armC: [2.8, 0], armD: [2.7, 0] });
      if (once('launch')) { dust(postX, gy - DECK.post, 20, 3); ring(postX, gy - DECK.post); shake = 14; sfx.whoosh(true); sfx.beam(0.5); }
      if (Math.random() < dt * 40) ghosts.push({ fig: figureOf(u), life: 0.25, max: 0.25, color: '#ff8a3c' });
      U.caption = 'HE\'S GOING ALL THE WAY UP!';
    } else if (T < DT_.hang) {                                    // a twinkle at the very top
      u.x = vx0; u.y = topY; u.face = -d;
      const k = (T - DT_.rise) / (DT_.hang - DT_.rise);
      U.userPose = { ...pose({ lean: 0, legA: [0.2, 0.3], legB: [-0.3, 0.3], armA: [0.4, 2.4], armB: [2.6, 0.3], armC: [2.4, 0.2], armD: [2.2, 0.2] }), spin: d * Math.PI / 2 * easeOut(k) };
      if (once('twinkle')) { sfx.parry(); burst(u.x, u.y - 40, ['#ffffff', '#ffd23f'], 14, 0, Math.PI, 300, { grav: 0 }); }
      U.caption = '...';
    } else {                                                        // DOWN he comes - elbow first, on fire
      const k = (T - DT_.hang) / (DT_.drop - DT_.hang);
      u.x = vx0; u.y = lerp(topY, gy + 30, k * k); u.face = -d;
      U.userPose = { ...pose({ lean: 0, legA: [0.2, 0.3], legB: [-0.3, 0.3], armA: [0.4, 2.4], armB: [2.6, 0.3], armC: [2.4, 0.2], armD: [2.2, 0.2] }), spin: d * Math.PI / 2 };
      if (once('fall')) { sfx.whoosh(true); heelSay(u, 'shout'); }
      ghosts.push({ fig: figureOf(u), life: 0.18, max: 0.18, color: '#ff5a1a' });
      burst(u.x, u.y - 30, FIRE, 3, -Math.PI / 2, 0.5, 300, { grav: -400 });
      U.caption = 'NUCLEAR ELBOW!!!';
    }
    camX = vx0; camY = Math.min(gy - 150, u.y + 60); camZ = T < DT_.rise ? lerp(1.25, 0.8, (T - DT_.flex) / (DT_.rise - DT_.flex)) : 0.8;
  } else {
    // ---- KA-BOOM: a mushroom cloud over the ship ----
    if (!U.events.has('home')) { v.x = vx0; v.y = gy + 38; u.x = vx0; u.y = gy + 30; }
    else { u.x = U.home.ux; u.y = U.home.uy; v.x = U.baseX; v.y = U.baseY; }
    U.victimPose = { ...pose({ lean: 0, legA: [0.5, 0.3], legB: [-0.5, 0.3], armA: [2.0, 0.6], armB: [-2.0, 0.4] }), spin: -d * Math.PI / 2 };
    U.userPose = { ...pose({ lean: 0, legA: [0.2, 0.3], legB: [-0.3, 0.3], armA: [0.4, 2.4], armB: [2.6, 0.3], armC: [2.4, 0.2], armD: [2.2, 0.2] }), spin: d * Math.PI / 2 };
    if (once('nuke')) {
      U.nuke = { x: vx0, y: gy, t: 0 }; U.cheer = 2.6;
      v.damage += 14 * AIDEN_POWER.dmg * U.power; if (!v.transformed) v.ult = Math.min(ULT_MAX, (v.ult || 0) + 12);
      v.hitFlash = 0.2;
      impactFrame = 0.25; impactAt = { x: vx0, y: gy - 20, ang: Math.PI / 2, all: false, focus: true, invert: true, fire: true };
      hitstop = Math.max(hitstop, 0.35); shake = 40; camPunch = 1;
      for (let k = 0; k < 7; k++) burst(vx0 + (k - 3) * 40, gy - 10, FIRE, 26, Math.PI / 2, 0.8, 800 + k * 80, { grav: -350 });
      dust(vx0, gy, 40, 4); ring(vx0, gy - 10); ring(vx0, gy - 60); ring(vx0, gy - 120);
      cracks.push({ x: vx0, y: gy, life: 6, max: 6, seed: Math.random() * 1000, size: 2.6 });
      sfx.huge(); sfx.slam(); sfx.slam(); sfx.clash(true); sfx.beam(1); heelSay(u, 'roar');
    }
    if (U.nuke) U.nuke.t += dt;
    if (U.scene && Math.random() < dt * 25) burst(vx0 + (Math.random() - 0.5) * 300, gy - Math.random() * 400, ['#ff7a1a', '#ffd23f', '#6a6a6a'], 2, -Math.PI / 2, 1.2, 200, { grav: -100 });
    U.caption = 'NUCLEAR ELBOW!!!';
    shake = Math.max(shake, 6);
    camX = vx0; camY = gy - 250; camZ = 0.72;
    if (T >= DT_.back + 0.2 && once('home')) {                     // back to the stage
      U.scene = false; U.nuke = null; particles.length = 0; ghosts.length = 0;
      u.x = U.home.ux; u.y = U.home.uy; U.baseX = U.home.vx; U.baseY = U.home.vy;
      v.x = U.baseX; v.y = U.baseY;
    }
    if (T >= DT_.end) {
      u.y = U.home.uy; U.victimPose = null;
      endShipSong(u);
      endUlt(U);
      return;
    }
  }
  if (!U.scene) { camX = v.x; camY = v.y - 70; camZ = 1.1; }
  U.cam = { x: camX, y: camY, z: camZ };
}
// --- out of the SPINNING PILEDRIVER / YARRKO: up into the sky off the stage... and down out of it onto the ship ---
const ENTRY = { up: 0.5, land: 1.0, out: 1.35 };
function stepDeckEntry(U, dt) {
  const u = U.user, v = U.target, d = U.dir, T = U.t, once = k => !U.events.has(k) && U.events.add(k);
  const cx = STAGE.x + STAGE.w / 2, gy = STAGE.y, vx0 = cx + d * 40, spd = U.entry === 'spd';
  U.white = T < 0.25 ? 0 : T < ENTRY.up ? (T - 0.25) / 0.25 : T < ENTRY.up + 0.25 ? 1 - (T - ENTRY.up) / 0.25 : 0;
  U.caption = null;
  const limp = (extra = {}) => pose({ lean: -0.3, legA: [0.4, 0.4], legB: [-0.4, 0.4], armA: [-2.6, 0.2], armB: [2.5, -0.2], ...extra });
  const wrap = turn => ({ ...pose({ lean: 0.08, bob: -10, legA: [0.55, 0.8], legB: [-0.45, 0.8], grip: [8, -66], lowFree: false }), turnX: turn, raw: true });
  const rkoFly = pose({ lean: 1.2, legA: [-1.25, 0.15], legB: [-1.55, 0.2], grip: [56, -74], armB: [2.4, 0.3], armD: [1.9, 0.3] });
  let cam;
  if (T < ENTRY.up) {                                              // 1. UP off the stage, high into the sky
    const k = T / ENTRY.up, rise = k * k;
    u.x = U.home.ux; u.face = d;
    if (spd) {                                                     // still corkscrewing, them upside down between his knees
      const c = Math.cos(T * Math.PI * 2 * 3);
      u.y = U.home.uy - 1100 * rise; v.x = u.x + d * 8 * c; v.y = u.y - 4; v.face = d;
      U.userPose = wrap(c); U.victimPose = { ...limp(), spin: d * Math.PI, turnX: c, raw: true };
    } else {                                                       // the YARRKO: hurled up, and he leaps up after them
      v.x = U.home.ux + d * 30; v.y = U.home.vy - 1250 * Math.pow(k, 1.4); v.face = -d;
      u.y = U.home.uy - 1100 * rise;
      U.victimPose = { ...limp(), spin: d * T * 14 };
      U.userPose = pose({ lean: -0.1, legA: [0.9, 1.6], legB: [0.4, 1.2], armA: [3.0, 0], armB: [2.8, 0], armC: [2.5, 0.3], armD: [2.3, 0.3] });
    }
    if (once('liftoff')) { dust(u.x, U.home.uy, 18, 2.4); ring(u.x, U.home.uy); sfx.whoosh(true); heelSay(u, 'shout'); }
    if (Math.random() < dt * 40) ghosts.push({ fig: figureOf(u), life: 0.2, max: 0.2, color: '#ff8a3c' });
    cam = { x: u.x, y: Math.min(u.y, v.y) - 60, z: 1.0, fast: true };
  } else {
    if (once('arrive')) { U.scene = true; U.ropes = { L: 0, R: 0 }; particles.length = 0; ghosts.length = 0; sfx.huge(); }
    U.ropes.L = U.ropes.R = 0;
    if (T < ENTRY.land) {                                          // 2. DOWN out of the sky onto the ring
      const k = (T - ENTRY.up) / (ENTRY.land - ENTRY.up), y = lerp(gy - 900, gy, k * k);
      if (spd) {
        const c = Math.cos(T * Math.PI * 2 * 3);
        u.x = cx - d * 10; u.y = y; v.x = u.x + d * 8 * c; v.y = y - 4; v.face = d; u.face = d;
        U.userPose = wrap(c); U.victimPose = { ...limp(), spin: d * Math.PI, turnX: c, raw: true };
      } else {                                                     // diving in flat, arm hooked round their head
        v.x = cx + d * 30; v.y = y; v.face = -d; u.face = d;
        u.x = v.x - d * 58; u.y = y - 6;
        U.victimPose = { ...limp({ lean: 0.4 }), spin: d * (0.4 + 1.2 * k) };
        U.userPose = rkoFly;
      }
      ghosts.push({ fig: figureOf(u), life: 0.15, max: 0.15, color: '#ff8a3c' });
      if (once('falling')) sfx.whoosh(true);
      U.caption = spd ? 'SPINNING PILEDRIVER...' : 'YAR...';
      cam = { x: cx, y: Math.min(gy - 120, y - 40), z: 1.1, fast: true };   // (keeps right on them as they fall)
    } else {                                                       // 3. IMPACT on the deck - then up, and on with the show
      if (once('plant')) {
        v.damage += 7 * AIDEN_POWER.dmg * U.power; if (!v.transformed) v.ult = Math.min(ULT_MAX, (v.ult || 0) + 7);
        v.hitFlash = 0.15; U.cheer = 2.4;
        const hx = spd ? cx - d * 2 : cx + d * 40;
        impactFrame = 0.16; impactAt = { x: hx, y: gy - 20, ang: Math.PI / 2, all: false, focus: true, invert: true, fire: true };
        hitstop = Math.max(hitstop, 0.25); shake = 30; camPunch = 1;
        burst(hx, gy - 10, FIRE, 30, Math.PI / 2, 1.1, 560, { grav: -250 });
        dust(hx, gy, 24, 3); ring(hx, gy);
        cracks.push({ x: hx, y: gy, life: 6, max: 6, seed: Math.random() * 1000, size: 1.8 });
        sfx.slam(); sfx.huge(); sfx.hit(1); heelSay(u, 'roar');
      }
      const k = clamp((T - ENTRY.land) / (ENTRY.out - ENTRY.land), 0, 1);
      if (k < 0.45) {                                              // the landing, held a beat
        if (spd) {
          u.x = cx - d * 10; u.y = gy; v.x = cx - d * 2; v.y = gy; v.face = d;
          U.userPose = pose({ lean: 0.15, bob: -40, legA: [1.5, 0.25], legB: [1.3, 0.35], armA: [1.1, -1.2], armB: [0.9, -1.2], armC: [0.8, -0.9], armD: [0.6, -0.9] });
          U.victimPose = { ...limp(), spin: d * Math.PI, raw: true };
        } else {
          v.x = cx + d * 40; v.y = gy + 38; v.face = -d; u.x = cx - d * 10; u.y = gy; u.face = d;
          U.victimPose = { ...pose({ lean: 0, legA: [0.12, 0.1], legB: [-0.12, 0.1], armA: [2.6, 0.2], armB: [2.4, 0.2] }), spin: d * Math.PI / 2 };   // face-first
          U.userPose = pose({ lean: 1.2, bob: -44, legA: [-1.3, 0.1], legB: [-1.55, 0.15], armA: [1.9, 0.2], armB: [2.3, 0.2], armC: [1.5, 0.2], armD: [1.8, 0.2] });
        }
      } else {                                                     // he springs up and backs off; they stagger up, dazed
        const j = (k - 0.45) / 0.55;
        u.x = lerp(cx - d * 10, cx - d * 60, j); u.y = gy; u.face = d;
        U.userPose = pose({ lean: -0.2, bob: -8 * (1 - j), legA: [0.5, 0.4], legB: [-0.5, 0.3], armA: [2.5, -1.7], armB: [2.2, -1.8], armC: [1.4, -2.0], armD: [1.1, -2.1] });
        v.x = lerp(spd ? cx - d * 2 : cx + d * 40, vx0, j); v.y = gy; v.face = -d;
        U.victimPose = pose({ lean: -0.35 + j * 0.2, bob: -14 * (1 - j), legA: [0.6, 0.9], legB: [-0.5, 0.7], armA: [-0.6, 0.4], armB: [0.6, 0.4] });
      }
      U.caption = spd ? 'SPINNING PILEDRIVER!' : 'YARRKO! OUTTA NOWHERE!';
      cam = { x: cx, y: gy - 110, z: 1.3, fast: k < 0.2 };
      if (T >= ENTRY.out) {                                        // hand over to the rope runs
        U.entryDone = true; U.t = DT_.warpIn;
        u.x = cx - d * 60; u.y = gy; v.x = vx0; v.y = gy;
      }
    }
  }
  U.cam = cam;
}
// --- the SKELETON CREW: deckhands all round the ring and up in the rigging, cheering for their captain ---
const CREW_WORDS = ['YARRR!', 'CAPTAIN!!', 'HEEL! HEEL!', 'HOIST HIM!', 'BREAK IT!', 'HAR HAR!', 'AYE!!'];
function drawCrewmate(x, y, s, k, hype, face) {
  const bone = sketch ? '#1b1b1b' : '#e8e2cf', dark = '#1a1511';
  const sp = 5 + hash(k * 1.3) * 4, ph = time * sp + k * 2.1;
  const hop = Math.max(0, Math.sin(ph)) * (5 + 6 * hype) * s;
  const by = y - hop;
  ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = bone; ctx.lineWidth = 3.4 * s;
  const hip = { x, y: by - 28 * s }, sh = { x, y: by - 52 * s };
  const leg = (dx) => { ctx.beginPath(); ctx.moveTo(hip.x, hip.y); ctx.lineTo(x + dx * s, by); ctx.stroke(); };
  leg(-7); leg(7);
  ctx.beginPath(); ctx.moveTo(hip.x, hip.y); ctx.lineTo(sh.x, sh.y); ctx.stroke();               // spine
  ctx.lineWidth = 1.8 * s; for (let r = 0; r < 3; r++) { const ry = sh.y + (5 + r * 5) * s; ctx.beginPath(); ctx.moveTo(x - 6 * s, ry); ctx.lineTo(x + 6 * s, ry); ctx.stroke(); }   // ribs
  ctx.lineWidth = 3 * s;
  const kind = Math.floor(hash(k * 5.9) * 3);                                                       // 0 = both fists up, 1 = waving one arm, 2 = pumping a cutlass / tankard
  const pump = Math.sin(ph * 1.7) * (0.25 + 0.25 * hype);
  const arm = (ang, len = 20) => { const ex = sh.x + Math.sin(ang) * len * s, ey = sh.y - Math.cos(ang) * len * s; ctx.beginPath(); ctx.moveTo(sh.x, sh.y); ctx.lineTo(ex, ey); ctx.stroke(); return { x: ex, y: ey }; };
  let hand;
  if (kind === 0) { arm(-0.45 + pump); hand = arm(0.45 - pump); }
  else if (kind === 1) { arm(2.6); hand = arm(0.2 + Math.sin(ph * 2.4) * 0.6); }
  else { arm(2.5); hand = arm(face * 0.3 + pump); }
  if (kind === 2) {
    if (hash(k * 2.2) < 0.5) { ctx.strokeStyle = '#b8c0c8'; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.moveTo(hand.x, hand.y); ctx.lineTo(hand.x + face * 4 * s, hand.y - 18 * s); ctx.stroke(); }   // cutlass
    else { ctx.fillStyle = '#c99a3a'; ctx.fillRect(hand.x - 4 * s, hand.y - 9 * s, 8 * s, 10 * s); ctx.fillStyle = '#f4ecd8'; ctx.fillRect(hand.x - 4 * s, hand.y - 11 * s, 8 * s, 3 * s); }   // tankard of grog
  }
  const hx = x, hy = sh.y - 11 * s;                                                                 // the skull
  ctx.fillStyle = bone; ctx.beginPath(); ctx.arc(hx, hy, 8 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = dark;
  ctx.beginPath(); ctx.arc(hx + face * 1 * s, hy - 1 * s, 2 * s, 0, Math.PI * 2); ctx.arc(hx + face * 5 * s, hy - 1 * s, 2 * s, 0, Math.PI * 2); ctx.fill();   // eye sockets
  const mo = 2 + 2 * Math.abs(Math.sin(ph * 2));                                                    // jaw flapping (cheering)
  ctx.fillRect(hx + face * 1 * s - (face < 0 ? 5 * s : 0), hy + 3 * s, 5 * s, mo * s);
  const hat = Math.floor(hash(k * 8.3) * 3);
  if (hat === 0) { ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.arc(hx, hy - 1 * s, 8.4 * s, Math.PI, 0); ctx.fill(); ctx.fillRect(hx - face * 10 * s, hy - 3 * s, 4 * s, 3 * s); }   // bandana
  else if (hat === 1) { ctx.fillStyle = '#18161a'; ctx.beginPath(); ctx.moveTo(hx - 13 * s, hy - 6 * s); ctx.quadraticCurveTo(hx, hy - 20 * s, hx + 13 * s, hy - 6 * s); ctx.closePath(); ctx.fill(); }   // little tricorne
  ctx.restore();
  return hy;
}
function drawCrew(U) {
  const cx = STAGE.x + STAGE.w / 2, gy = STAGE.y, hype = (U.cheer || 1) - 1;
  const spots = [];
  for (let k = 0; k < 9; k++) spots.push({ x: cx - DECK.half - 60 - k * 70 - hash(k) * 20, y: gy, s: 1.15 });          // deck, left of the ring
  for (let k = 0; k < 9; k++) spots.push({ x: cx + DECK.half + 60 + k * 70 + hash(k + 20) * 20, y: gy, s: 1.15 });     // deck, right of the ring
  for (const [mx, mh] of [[cx - 520, 760], [cx + 560, 680]]) {                                                     // up in the rigging
    spots.push({ x: mx - 70, y: gy - mh * 0.9, s: 0.9 }, { x: mx + 70, y: gy - mh * 0.9, s: 0.9 }, { x: mx, y: gy - mh - 4, s: 0.9 });
  }
  spots.forEach((p, k) => {
    const face = p.x < cx ? 1 : -1;
    const hy = drawCrewmate(p.x, p.y, p.s, k, hype, face);
    const slot = Math.floor(time * 1.4 + hash(k * 3.7) * 7);                                         // now and then one shouts something
    if (hash(slot * 11.3 + k * 1.9) < 0.12 + 0.15 * hype) {
      ctx.font = `${Math.round(16 * p.s)}px ${MARKER_FONT}`; ctx.textAlign = 'center';
      ctx.fillStyle = sketch ? '#1b1b1b' : '#ffd23f'; ctx.fillText(CREW_WORDS[Math.floor(hash(slot + k) * CREW_WORDS.length)], p.x, hy - 16 * p.s);
    }
  });
  ctx.textAlign = 'left';
}
// --- drawing the ship scene ---
function drawDeckSky(U) {                                          // (screen space, behind everything)
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, sketch ? '#f4ecd8' : '#1a0f2e'); g.addColorStop(0.55, sketch ? '#f4ecd8' : '#6b2a3a'); g.addColorStop(1, sketch ? '#efe2c4' : '#f08a3c');
  ctx.fillStyle = g; ctx.fillRect(-OX - 60, -OY - 60, SW + 120, SH + 120);
  if (!sketch) { ctx.fillStyle = 'rgba(255,230,180,0.85)'; ctx.beginPath(); ctx.arc(W * 0.78, H * 0.22, 46, 0, Math.PI * 2); ctx.fill(); }   // the moon
}
function drawDeckWorld(U) {                                        // (world space)
  const cx = STAGE.x + STAGE.w / 2, gy = STAGE.y, H_ = DECK.half, ink = sketch ? '#1b1b1b' : '#140c06';
  const wood = sketch ? '#c9a77a' : '#6b3d1f', plank = sketch ? '#1b1b1b' : '#4e2b14', gold = '#e0b040';
  // clouds all the way up (so the big jump feels high)
  for (let k = 0; k < 14; k++) {
    const x = cx + (hash(k * 3.3) - 0.5) * 2400, y = gy - 300 - hash(k * 7.1) * 1700, s = 60 + hash(k) * 90;
    ctx.fillStyle = sketch ? 'rgba(30,30,30,0.12)' : 'rgba(255,220,200,0.18)';
    for (let j = 0; j < 4; j++) { ctx.beginPath(); ctx.arc(x + (j - 1.5) * s * 0.6, y + Math.sin(j * 2) * s * 0.15, s * (0.5 + hash(k + j) * 0.3), 0, Math.PI * 2); ctx.fill(); }
  }
  // the sea
  ctx.fillStyle = sketch ? 'rgba(31,58,147,0.25)' : '#0e2340';
  ctx.fillRect(cx - 3000, gy + 170, 6000, 3000);
  ctx.strokeStyle = sketch ? '#1f3a93' : '#2c5a8a'; ctx.lineWidth = 3;
  for (let r = 0; r < 4; r++) {
    ctx.beginPath();
    for (let x = cx - 3000; x <= cx + 3000; x += 40) ctx.lineTo(x, gy + 175 + r * 40 + Math.sin(x * 0.02 + time * 2 + r) * 6);
    ctx.stroke();
  }
  // masts + black sails behind the ring
  for (const [mx, mh] of [[cx - 520, 760], [cx + 560, 680]]) {
    ctx.fillStyle = ink; ctx.fillRect(mx - 9, gy - mh, 18, mh);
    ctx.fillStyle = sketch ? '#f4ecd8' : '#18161c';
    for (const [y0, w] of [[mh * 0.9, 260], [mh * 0.55, 220]]) {
      ctx.beginPath(); ctx.moveTo(mx - w / 2, gy - y0); ctx.lineTo(mx + w / 2, gy - y0);
      ctx.quadraticCurveTo(mx + w / 2 + 30, gy - y0 + 110, mx + w / 2 - 6, gy - y0 + 190); ctx.lineTo(mx - w / 2 + 6, gy - y0 + 190);
      ctx.quadraticCurveTo(mx - w / 2 + 30, gy - y0 + 110, mx - w / 2, gy - y0); ctx.fill();
      if (sketch) { ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.stroke(); }
    }
    const sy = gy - mh * 0.9 + 95;                                 // skull & crossbones on the top sail
    ctx.fillStyle = '#f2efe6'; ctx.beginPath(); ctx.arc(mx, sy, 22, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(mx - 12, sy + 12, 24, 14);
    ctx.strokeStyle = '#f2efe6'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(mx - 40, sy + 50); ctx.lineTo(mx + 40, sy + 20); ctx.moveTo(mx - 40, sy + 20); ctx.lineTo(mx + 40, sy + 50); ctx.stroke();
    ctx.fillStyle = '#18161c'; ctx.beginPath(); ctx.arc(mx - 8, sy - 2, 6, 0, Math.PI * 2); ctx.arc(mx + 8, sy - 2, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.moveTo(mx, gy - mh); ctx.lineTo(mx + 70, gy - mh + 14); ctx.lineTo(mx, gy - mh + 30); ctx.fill();   // flag
  }
  // the hull + deck
  ctx.fillStyle = wood;
  ctx.beginPath(); ctx.moveTo(cx - 1100, gy - 60); ctx.lineTo(cx + 1100, gy - 60); ctx.quadraticCurveTo(cx + 1040, gy + 140, cx + 860, gy + 200);
  ctx.lineTo(cx - 860, gy + 200); ctx.quadraticCurveTo(cx - 1040, gy + 140, cx - 1100, gy - 60); ctx.fill();
  ctx.strokeStyle = plank; ctx.lineWidth = 3;
  for (const y of [gy + 40, gy + 90, gy + 140]) { ctx.beginPath(); ctx.moveTo(cx - 1030, y); ctx.lineTo(cx + 1030, y); ctx.stroke(); }
  if (!sketch) { ctx.strokeStyle = gold; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(cx - 1100, gy - 58); ctx.lineTo(cx + 1100, gy - 58); ctx.stroke(); }
  ctx.fillStyle = '#16100a'; for (let x = cx - 900; x <= cx + 900; x += 120) ctx.fillRect(x, gy + 60, 26, 18);   // gun ports
  ctx.fillStyle = sketch ? '#e8d6b0' : '#8a5a2e'; ctx.fillRect(cx - 1080, gy, 2160, 22);   // the deck boards
  ctx.strokeStyle = plank; ctx.lineWidth = 1.5; for (let x = cx - 1080; x < cx + 1080; x += 54) { ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x, gy + 22); ctx.stroke(); }
  // railing along the back of the deck
  ctx.strokeStyle = ink; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(cx - 1080, gy - 70); ctx.lineTo(cx + 1080, gy - 70); ctx.stroke();
  for (let x = cx - 1060; x <= cx + 1060; x += 70) { ctx.beginPath(); ctx.moveTo(x, gy - 70); ctx.lineTo(x, gy); ctx.stroke(); }
  drawCrew(U);                                                     // the skeleton crew, cheering their captain on
  // THE RING: apron, mat, posts, ropes (stretching when he bounces off them)
  const R = U.ropes || { L: 0, R: 0 }, xL = cx - H_, xR = cx + H_;
  ctx.fillStyle = sketch ? 'rgba(31,58,147,0.25)' : '#1d2a5e'; ctx.fillRect(xL - 10, gy - 4, xR - xL + 20, 18);
  ctx.fillStyle = sketch ? '#ffffff' : '#d9d4c4'; ctx.fillRect(xL - 10, gy - 6, xR - xL + 20, 6);
  const ropeCol = sketch ? '#c0392b' : '#d8262b', postCol = sketch ? '#1b1b1b' : '#2c2c34', pad = sketch ? '#1f3a93' : '#2c63d6';
  for (const x of [xL, xR]) { ctx.fillStyle = postCol; ctx.fillRect(x - 6, gy - DECK.post, 12, DECK.post); ctx.fillStyle = pad; for (const h of [40, 72, 104]) ctx.fillRect(x - 8, gy - h - 6, 16, 10); }
  ctx.strokeStyle = ropeCol; ctx.lineWidth = 3;
  for (const h of [40, 72, 104]) { ctx.beginPath(); ctx.moveTo(xL - R.L, gy - h); ctx.quadraticCurveTo(cx, gy - h + 4, xR + R.R, gy - h); ctx.stroke(); }
}
function drawNuke(N) {                                             // the mushroom cloud (world space, in front of everyone)
  const t = N.t, k = Math.min(1, t / 0.9), x = N.x, gy = N.y;
  const h = 520 * easeOut(k), cap = 60 + 170 * easeOut(Math.min(1, t / 1.1)), fade = clamp(1 - (t - 1.1) / 0.5, 0, 1);
  ctx.save(); ctx.globalAlpha = fade;
  // shockwave rolling out along the deck
  ctx.strokeStyle = 'rgba(255,240,200,0.8)'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.ellipse(x, gy, 80 + t * 1400, 20 + t * 120, 0, 0, Math.PI * 2); ctx.stroke();
  // the stem
  const stem = ctx.createLinearGradient(0, gy, 0, gy - h);
  stem.addColorStop(0, '#ffd23f'); stem.addColorStop(0.5, '#ff6a1a'); stem.addColorStop(1, '#7a3a1a');
  ctx.fillStyle = sketch ? '#1b1b1b' : stem;
  ctx.beginPath(); ctx.moveTo(x - 70, gy); ctx.quadraticCurveTo(x - 30, gy - h * 0.5, x - 50, gy - h); ctx.lineTo(x + 50, gy - h); ctx.quadraticCurveTo(x + 30, gy - h * 0.5, x + 70, gy); ctx.fill();
  // the cap: billowing puffs round a hot core
  for (let j = 0; j < 12; j++) {
    const a = j / 12 * Math.PI * 2, r = cap * (0.55 + hash(j * 5.7) * 0.25);
    ctx.fillStyle = sketch ? (j % 2 ? '#2a2a2a' : '#444') : (j % 3 === 0 ? '#5a4a44' : j % 3 === 1 ? '#c2541a' : '#8a3a1a');
    ctx.beginPath(); ctx.arc(x + Math.cos(a) * cap * 0.8, gy - h + Math.sin(a) * cap * 0.42, r * 0.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = sketch ? '#111' : '#ffb02e'; ctx.beginPath(); ctx.ellipse(x, gy - h, cap * 0.75, cap * 0.38, 0, 0, Math.PI * 2); ctx.fill();
  if (!sketch) { ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.ellipse(x, gy - h + cap * 0.08, cap * 0.38, cap * 0.18, 0, 0, Math.PI * 2); ctx.fill(); }
  // a ring of smoke round the stem
  ctx.strokeStyle = sketch ? '#333' : 'rgba(120,100,90,0.9)'; ctx.lineWidth = 16;
  ctx.beginPath(); ctx.ellipse(x, gy - h * 0.5, 90 + cap * 0.2, 22, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}
function drawDeckScene(U) {                                        // replaces the stage while they're on the ship
  drawDeckSky(U);
  ctx.save(); applyCamera(ctx);
  drawDeckWorld(U);
  drawGhosts();
  drawFighter(U.target); drawFighter(U.user);
  if (U.nuke) drawNuke(U.nuke);
  drawParticles();
  ctx.restore();
}

// =====================================================================
//  COLBALIAS - THE FINAL BOSS. Colby's demon: same build and long hair, but blood-crimson, black hair,
//  curved horns, glowing red eyes, a spade-tipped demon tail, a cigarette, and a dark aura that never
//  goes out. Based on two characters from Terkoiz's "Shock": MR. RED (lightning fast, SHOCK meter,
//  grab with 4 throws, cancelable dash, sweetspot uppercut, freezing shockwave) and THE BOSS (never meant
//  to be fair, summons shadow clones).
//  J = HELL FLURRY jab, and everything else is KAZUYA MISHIMA style (Tekken / Smash Ultimate): DEVIL FIST, ELECTRIC
//      WIND GOD FIST, HELL SWEEP, DEMON SCISSORS, SPINNING DEMON, JUMPING KNUCKLE, LEFT SPLITS KICK, DEMON GOD FIST.
//  K: neutral = HELL GRAB (lunging claw grab -> pick any of 4 throws)
//     side    = SHOCK DASH (blazing dash; press J during it to cancel into any attack)
//     up      = HELL UPPERCUT (rising recovery punch - SWEETSPOT right at the start)
//     down    = SHADOW CLONE (a full DEMON meter: one clone past his limit - see summonShadowClone)
//               otherwise: SHADOW CLONE (a clone of him charges in and kicks)
//  DEMON METER: landing hits lights up D-E-M-O-N. While it's full, his strong (chargeable) attacks hit 25% harder.
//  Ultimate: LEGION OF HELL (his shadow clones join the flurry, then a pillar of hellfire)
// =====================================================================
const HELLFIRE = ['#ff1a1a', '#b30000', '#ff6a1a', '#2a0000'];
const DEMON_METER = { gain: 14, boost: 1.25, letters: 'DEMON', freeze: 1.5, radius: 210, cloneCD: 3, color: '#ff2a2a' };
const CB = COLBY_MOVES, CP = COLBY_PUNCHES;
const cloneHits = hs => hs.map(h => ({ ...h }));
const hellBurst = (x, y, n = 10, sp = 350) => burst(x, y, HELLFIRE, n, Math.PI / 2, 1.2, sp, { grav: -250 });
// Kazuya-style DEVIL LIGHTNING: purple / red / white bolts cracking off his big hits
const DEVIL_LIGHTNING = ['#b86bff', '#ff2a2a', '#ffffff'];
const devilBolts = (x, y, n = 4) => { for (let k = 0; k < n; k++) bolt(x, y, Math.random() * Math.PI * 2, 26 + Math.random() * 40, 0.12, DEVIL_LIGHTNING[k % 3]); };
const COLBALIAS_MOVES = {
  counter: STICKMAN_MOVES.counter,
  // ---------- J on the ground ----------
  // HELL FLURRY: a blur of punches, both arms moving faster than you can see, with LONG reach. 7 quick hits
  // hold them in place in front of him, then a final blow knocks them up and away - easy to combo into, and
  // to follow up from. Not huge damage on its own.
  // (His neutral J is the SHADOW CLONE STRING now - see CLONE_STRING below. The Hell Flurry / Hell Cross / Damned
  //  Hook Kick are what his summoned shadow clones use as their J moves.)
  hellFlurry: { name: 'Hell Flurry', startup: 0.05, active: 0.42, endlag: 0.2, lunge: 140, lungeFriction: 0.5, flurry: true,
    hitboxes: [
      // each blow: a long-reach hitbox AND a point-blank one (same group = still one hit), so it connects up close too
      ...[0, 1, 2, 3, 4, 5, 6].flatMap(k => [82, 34].map(x => ({ x, y: -70, r: x > 50 ? 38 : 34, dmg: 0.9, base: 40, growth: 0, angle: 60,
                                           pullIn: 66, holdStun: 0.04, from: k * 0.05, to: k * 0.05 + 0.03, group: k }))),
      { x: 84, y: -72, r: 42, dmg: 4, base: 330, growth: 3.4, angle: 42, from: 0.36, to: 0.42, group: 7 },   // the last blow launches
      { x: 34, y: -70, r: 36, dmg: 4, base: 330, growth: 3.4, angle: 42, from: 0.36, to: 0.42, group: 7 }],
    wind: CP.punch1.wind, strike: CP.punch1.strike, strike2: CP.punch2.strike,
    fire(f) { hellBurst(f.x + f.face * 60, f.y - 70, 6, 260); sfx.whoosh(true); },
    step(f, a, dt) {
      if (a.phase === 'active' && Math.random() < dt * 80) {     // fists blurring out in front of him
        const y = f.y - 60 - Math.random() * 25, len = 40 + Math.random() * 40;
        particles.push({ x: f.x + f.face * (40 + Math.random() * 50), y, vx: f.face * 60, vy: 0, ang: f.face > 0 ? 0 : Math.PI, len,
                         life: 0.06, max: 0.06, type: 'hitline' });
      }
      return false;
    } },
  hellCross: { name: 'Hell Cross', startup: 0.035, active: 0.05, endlag: 0.11, combo: 'jab3', lunge: 300, lungeFriction: 0.4,
    hitboxes: [{ x: 48, y: -70, r: 21, dmg: 3, base: 120, growth: 0.4, angle: 52 }], wind: CP.punch2.wind, strike: CP.punch2.strike },
  hookKick: { name: 'Damned Hook Kick', startup: 0.05, active: 0.07, endlag: 0.22, lunge: 360, lungeFriction: 0.4,
    hitboxes: [{ x: 46, y: -86, r: 24, dmg: 7, base: 400, growth: 4.6, angle: 42 }], wind: CB.jab3.wind, strike: CB.jab3.strike,
    fire(f) { hellBurst(f.x + f.face * 46, f.y - 86, 8); },
    // the end of the combo can be CANCELLED straight into another Hell Grab (neutral K) once it's landed
    step(f, a, dt, inp) {
      if (f.minion || a.hit.size === 0 || a.phase === 'startup' || !(f.spcBuf > 0) || inp.dir || inp.up || inp.down) return false;
      f.action = null; startAttack(f, inp, 'spc');
      return true;
    } },
  // ===== KAZUYA MISHIMA STYLE (Tekken / Smash Ultimate): heavy karate, devil lightning crackling off the big hits =====
  // Side J: DEVIL FIST (hold to charge) - plants his feet and throws a huge straight punch
  sideGround: { name: 'Devil Fist', startup: 0.13, active: 0.08, endlag: 0.32, charge: true, lunge: 420, lungeFriction: 0.4,
    hitboxes: [{ x: 60, y: -74, r: 28, dmg: 15, base: 480, growth: 7.4, angle: 36 }, { x: 28, y: -72, r: 22, dmg: 13, base: 450, growth: 7, angle: 36 }],
    wind: pose({ lean: -0.35, bob: -10, legA: [0.9, 0.7], legB: [-0.7, 0.3], armA: [-1.3, -1.2], armB: [0.6, -1.6] }),    // fist pulled way back
    strike: pose({ lean: 0.45, bob: -12, legA: [1.0, 0.6], legB: [-0.9, 0.1], armA: [1.6, 0], armB: [-0.6, -1.0] }),     // full straight punch
    fire(f) { devilBolts(f.x + f.face * 62, f.y - 74, 4); dust(f.x - f.face * 10, f.y, 8, 1.4); sfx.whoosh(true); },
    onHit(f, t) { devilBolts(t.x, t.y - 60, 6); } },
  // Up J: ELECTRIC WIND GOD FIST (hold to charge) - a low crouch-dash, then a rising uppercut. Land it RIGHT at the
  // start of the punch and it goes ELECTRIC (huge hit, lightning, slow-mo) - the frame-perfect Mishima special.
  upGround: { name: 'Electric Wind God Fist', startup: 0.1, active: 0.1, endlag: 0.3, charge: true, lunge: 380, lungeFriction: 0.45, hop: 260, landLag: 0.12,
    // ELECTRIC = spacing: only the very TIP of the fist, right as it starts rising (the small outer hitbox)
    hitboxes: [{ x: 24, y: -90, r: 26, dmg: 11, base: 430, growth: 5.6, angle: 82, from: 0, to: 0.1, group: 0 },
               { x: 30, y: -100, r: 26, dmg: 11, base: 430, growth: 5.6, angle: 82, from: 0.035, to: 0.1, group: 0 },
               { x: 56, y: -90, r: 15, dmg: 16, base: 520, growth: 6.8, angle: 80, from: 0, to: 0.035, group: 0, sweet: true }],
    wind: pose({ bob: -26, lean: 0.55, legA: [1.2, 1.4], legB: [-0.6, 1.0], armA: [0.2, -1.6], armB: [0.7, -1.8] }),     // crouch-dash
    strike: pose({ bob: -2, lean: -0.1, legA: [0.5, 0.6], legB: [-0.5, 0.4], armA: [2.9, -0.2], armB: [-1.2, -0.6] }),   // rising fist
    fire(f) { devilBolts(f.x + f.face * 30, f.y - 70, 3); dust(f.x, f.y, 10, 1.6); sfx.whoosh(true); },
    onHit(f, t, a, h, clean) {
      if (h.sweet && clean) {
        painTexts.push({ x: t.x, y: t.y - 120, t: 0.7, max: 0.7, text: 'ELECTRIC!', big: true });
        devilBolts(t.x, t.y - 70, 10); startSlowmo(0.35);
        impactFrame = Math.max(impactFrame, 0.09); impactAt = { x: t.x, y: t.y - 60, ang: Math.PI / 2, all: false, focus: true, invert: true };
      } else devilBolts(t.x, t.y - 70, 3);
    } },
  // Down J: SPINNING DEMON -> HELL SWEEP (hold to charge) - drops low and sweeps the legs out in front, then spins
  // round and sweeps behind him too
  downGround: { name: 'Hell Sweep', startup: 0.08, active: 0.2, endlag: 0.28, charge: true,
    hitboxes: [{ x: 52, y: -12, r: 26, dmg: 11, base: 360, growth: 5.8, angle: 28, from: 0, to: 0.08, group: 0 },
               { x: -52, y: -12, r: 26, dmg: 12, base: 380, growth: 6, angle: 152, from: 0.1, to: 0.2, group: 0 }],
    wind: pose({ bob: -14, lean: 0.25, legA: [0.9, 1.1], legB: [-0.6, 0.9], armA: [0.6, -1.4], armB: [1.0, -1.6] }),
    strike: pose({ bob: -34, lean: 0.35, legA: [1.55, 0.02], legB: [-0.4, 1.9], armA: [-0.4, 0.2], armB: [0.3, 0.2] }),    // front leg sweeps out
    strike2: pose({ bob: -34, lean: -0.3, legB: [-1.55, 0.02], legA: [0.5, 1.8], armA: [0.5, 0.2], armB: [0.9, 0.2] }), strike2At: 0.1,   // ...and round behind
    fire(f) { dust(f.x + f.face * 50, f.y, 10, 1.6); hellBurst(f.x + f.face * 50, f.y - 6, 6, 260); },
    step(f, a) { if (a.phase === 'active' && !a.swept2 && a.t >= 0.1) { a.swept2 = true; dust(f.x - f.face * 50, f.y, 10, 1.6); hellBurst(f.x - f.face * 50, f.y - 6, 6, 260); sfx.whoosh(false); } return false; } },
  // RUNNING ATTACK: DEMON SCISSORS - a flying forward flip that comes down on them legs-first, scissoring
  dashAttack: { name: 'Demon Scissors', startup: 0.08, active: 0.32, endlag: 0.26, landLag: 0.18, lunge: 560, lungeFriction: 0.35, hop: 520,
    flip: true, scissor: 0.05,
    hitboxes: [{ x: 30, y: -60, r: 30, dmg: 5, base: 240, growth: 1.5, angle: 80, from: 0, to: 0.16, group: 0 },
               { x: 26, y: -22, r: 34, dmg: 12, base: 400, growth: 5.5, angle: 55, from: 0.18, to: 0.32, group: 1 }],
    wind: pose({ bob: -16, lean: 0.4, legA: [1.0, 1.3], legB: [-0.5, 0.9], armA: [1.2, -0.6], armB: [0.8, -0.8] }),
    strike: pose({ lean: 0.2, legA: [1.5, 0.1], legB: [-1.3, 0.1], armA: [2.6, 0], armB: [-2.6, 0] }),
    fire(f) { hellBurst(f.x, f.y - 40, 8, 280); sfx.whoosh(true); },
    onHit(f, t) { devilBolts(t.x, t.y - 40, 3); } },

  // ---------- J in the air ----------
  // NAIR: SPINNING DEMON - a kick out front, then he spins and kicks out behind
  nair: { name: 'Spinning Demon', startup: 0.05, active: 0.16, endlag: 0.16, landLag: 0.1,
    hitboxes: [{ x: 44, y: -62, r: 24, dmg: 6, base: 220, growth: 1.2, angle: 60, from: 0, to: 0.07, group: 0 },
               { x: -44, y: -62, r: 25, dmg: 8, base: 380, growth: 5.4, angle: 140, from: 0.08, to: 0.16, group: 1 }],
    wind: pose({ lean: 0.1, legA: [0.9, 1.6], legB: [0.4, 1.2], armA: [0.8, -0.8], armB: [0.4, -1.0] }),
    strike: pose({ lean: -0.3, legA: [1.6, 0.05], legB: [0.4, 1.2], armA: [-1.8, 0.2], armB: [-1.4, 0.4] }),
    strike2: pose({ lean: 0.3, legB: [-1.6, 0.05], legA: [0.6, 1.4], armA: [1.6, 0.3], armB: [1.2, 0.4] }), strike2At: 0.08,
    fire(f) { sfx.whoosh(true); hellBurst(f.x, f.y - 50, 8, 260); } },
  // FAIR: JUMPING KNUCKLE - a big overhand punch hammered forward
  fair: { name: 'Jumping Knuckle', startup: 0.08, active: 0.08, endlag: 0.2, landLag: 0.12,
    hitboxes: [{ x: 46, y: -58, r: 26, dmg: 12, base: 420, growth: 6.4, angle: 30 }, { x: 24, y: -70, r: 20, dmg: 11, base: 400, growth: 6, angle: 30 }],
    wind: pose({ lean: -0.35, legA: [0.9, 1.5], legB: [0.4, 1.2], armA: [-2.6, -0.4], armB: [-1.8, -0.6] }),             // fist raised behind his head
    strike: pose({ lean: 0.45, legA: [0.6, 1.2], legB: [0.2, 0.9], armA: [1.1, 0.05], armB: [0.6, -0.6] }),
    fire(f) { devilBolts(f.x + f.face * 46, f.y - 58, 3); },
    onHit(f, t) { devilBolts(t.x, t.y - 50, 4); } },
  // BAIR: DEVIL BACK KICK - a straight mule kick behind him
  bair: { name: 'Devil Back Kick', startup: 0.08, active: 0.07, endlag: 0.2, landLag: 0.12,
    hitboxes: [{ x: -52, y: -60, r: 24, dmg: 13, base: 440, growth: 7.2, angle: 145 }, { x: -26, y: -58, r: 18, dmg: 12, base: 430, growth: 7, angle: 145 }],
    wind: pose({ lean: 0.2, legB: [0.6, 2.0], legA: [0.4, 1.3], armA: [1.0, -0.4], armB: [0.8, -0.6] }),
    strike: pose({ lean: 0.6, legB: [-1.75, 0.02], legA: [0.5, 1.4], armA: [1.4, 0.4], armB: [1.0, 0.6] }),
    onHit(f, t) { devilBolts(t.x, t.y - 50, 4); } },
  // UAIR: LEFT SPLITS KICK - his heel snaps straight up over his head
  uair: { name: 'Left Splits Kick', startup: 0.06, active: 0.09, endlag: 0.16, landLag: 0.1,
    hitboxes: [{ x: 10, y: -104, r: 28, dmg: 11, base: 380, growth: 5.6, angle: 88 }, { x: 16, y: -76, r: 20, dmg: 9, base: 340, growth: 5, angle: 80 }],
    wind: pose({ lean: 0.1, legA: [0.9, 1.6], legB: [0.3, 1.0], armA: [-0.6, -0.8], armB: [-0.9, -0.6] }),
    strike: pose({ lean: -0.25, legA: [3.0, 0.02], legB: [-0.3, 0.5], armA: [-1.0, -0.4], armB: [-1.4, -0.2] }),
    fire(f) { hellBurst(f.x, f.y - 100, 6, 260); } },
  // DAIR: DEMON GOD FIST - both fists hammered straight down (SPIKE)
  dair: { name: 'Demon God Fist', startup: 0.11, active: 0.09, endlag: 0.22, landLag: 0.16, spike: true,
    hitboxes: [{ x: 16, y: -8, r: 28, dmg: 13, base: 380, growth: 6, angle: -82 }],
    wind: pose({ lean: -0.2, bob: 6, legA: [0.8, 1.4], legB: [0.4, 1.0], armA: [3.0, 0.4], armB: [3.0, -0.4] }),            // both fists up high
    strike: pose({ lean: 0.4, bob: -4, legA: [0.5, 0.9], legB: [0.1, 0.7], armA: [0.65, -0.1], armB: [0.5, -0.1] }),       // slammed down in front of him
    fire(f) { devilBolts(f.x + f.face * 16, f.y, 3); burst(f.x, f.y + 4, HELLFIRE, 8, -Math.PI / 2, 0.6, 380, { grav: 0 }); },
    onHit(f, t) { devilBolts(t.x, t.y - 30, 5); } },

  // ---------- K: specials ----------
  // NEUTRAL K: HELLFIRE CHARGE SHOT (Samus style): see stepChargeShot below
  neutralRanged: { name: 'Hellfire Shot', startup: 0.06, active: 9, endlag: 0.24, landLag: 0.12, noClash: true, chargeShot: true,
    wind: pose({ lean: -0.05, bob: -8, legA: [0.75, 0.6], legB: [-0.6, 0.2], armA: [1.2, -1.2], armB: [0.4, -1.5] }),
    strike: pose({ lean: 0.25, bob: -8, legA: [0.85, 0.6], legB: [-0.7, 0.15], armA: [1.6, 0], armB: [1.4, -0.2] }),    // both palms thrust out
    step(f, a, dt, inp) { return stepChargeShot(f, a, dt, inp); } },
  // SIDE K: HELL MISSILE - a streaking bolt of hellfire energy that flies the ENTIRE length of the stage.
  // Hits = a decent chunk of damage and a moment of STUN (they're frozen in place briefly).
  sideRanged: { name: 'Hell Missile', startup: 0.12, active: 0.05, endlag: 0.3, landLag: 0.12, noClash: true,
    wind: pose({ lean: -0.3, bob: -6, legA: [0.75, 0.6], legB: [-0.6, 0.2], armA: [-1.2, -1.0], armB: [0.4, -1.5] }),    // fist drawn back
    strike: pose({ lean: 0.35, bob: -8, legA: [0.9, 0.6], legB: [-0.75, 0.15], armA: [1.6, 0], armB: [-1.0, -0.6] }),    // thrown out
    fire(f, mult) {
      spawnShot(f, { x: 40, y: -70, vx: 1750, vy: 0, r: 13, dmg: 9, base: 90, growth: 0.6, angle: 20, life: 1.3, kind: 'missile' }, mult);
      projectiles[projectiles.length - 1].stun = HELL_MISSILE.stun;
      projectiles[projectiles.length - 1].color = '#ff2a2a';
      hellBurst(f.x + f.face * 40, f.y - 70, 12, 380); shake = Math.max(shake, 5); sfx.blast();
    } },
  // HELL UPPERCUT: rising punch, his recovery. SWEETSPOT at the very start = huge hit.
  upRanged: { name: 'Hell Uppercut', startup: 0.05, active: 0.26, endlag: 0.3, landLag: 0.2,
    hitboxes: [{ x: 22, y: -88, r: 30, dmg: 13, base: 480, growth: 6.6, angle: 84, from: 0, to: 0.06, group: 0, sweet: true },
               { x: 14, y: -104, r: 24, dmg: 4, base: 230, growth: 1, angle: 84, from: 0.06, to: 0.26, group: 0 }],
    wind: pose({ bob: -14, lean: 0.4, legA: [0.9, 1.5], legB: [-0.5, 0.9], armA: [-0.6, -2.1], armB: [0.6, -1.6] }),
    strike: pose({ bob: 2, lean: -0.15, legA: [0.3, 0.5], legB: [-0.3, 0.9], armA: [3.05, 0], armB: [-1.3, -0.4] }),
    fire(f, mult, c, a) {
      hellBurst(f.x, f.y - 40, 14, 450);
      if (!f.upSpecialUsed) { f.upSpecialUsed = true; f.vy = -1420; f.vx *= 0.4; f.ground = false; f.y -= 2; a.air = true; }
    },
    onHit(f, t, a, h, clean) { if (h.sweet && clean) { painTexts.push({ x: t.x, y: t.y - 120, t: 0.6, max: 0.6, text: 'SWEETSPOT!', big: false }); impactFrame = Math.max(impactFrame, 0.08); impactAt = { x: t.x, y: t.y - 60, ang: Math.PI / 2, all: false, focus: true, invert: true }; } } },
  // DOWN K: HELLWAVE (full meter) or SHADOW CLONE
  downRanged: { name: 'Hellwave', startup: 0.1, active: 0.3, endlag: 0.3, landLag: 0.12, noClash: true,
    wind: pose({ bob: -12, lean: 0.3, legA: [0.85, 1.0], legB: [-0.7, 0.4], armA: [-0.6, -2.0], armB: [0.6, -2.0] }),
    strike: pose({ bob: -4, lean: -0.2, legA: [0.8, 0.5], legB: [-0.8, 0.2], armA: [2.4, 0.1], armB: [-2.4, 0.1] }),
    step(f, a) { return stepHellwave(f, a); } },
};
// Colbalias hits harder than Colby (he's the final boss): +15% damage, +10% launch on everything
// COLBALIAS hits the SOFTEST in the game: every move does about a third of its written damage (knockback is left
// alone, so he can still send people flying) - but he's the FASTEST: every move comes out and recovers 30% quicker.
const COLBALIAS_TUNE = { dmg: 0.8, speed: 0.7 };   // (0.35 -> 0.6 -> 0.8: he dealt the least damage in the game, ~70%/min vs ~105-120 for Lance / Captain Heel)
for (const k in COLBALIAS_MOVES) {
  if (k === 'counter') continue;
  const m = COLBALIAS_MOVES[k];
  for (const h of m.hitboxes || []) { if (h._boss) continue; h._boss = true; h.dmg = Math.round(h.dmg * COLBALIAS_TUNE.dmg * 10) / 10; }
  if (!m._fast && !m.beam && !m.rapid) { m._fast = true; m.startup *= COLBALIAS_TUNE.speed; m.endlag *= COLBALIAS_TUNE.speed; }
}
// (his perfect-block counter is borrowed from the Stickman - give him his own soft copy of it)
COLBALIAS_MOVES.counter = { ...STICKMAN_MOVES.counter, hitboxes: STICKMAN_MOVES.counter.hitboxes.map(h => ({ ...h, dmg: Math.round(h.dmg * COLBALIAS_TUNE.dmg * 10) / 10 })) };

// ---------------- SHADOW CLONE FLOW (Colbalias, neutral J x4) - kid Naruto style, flowing like water ----------------
// Every hit is a hand-off between him and his clones - they throw EACH OTHER around to get the range they need:
//   1. CLONE CATAPULT  - he grabs a clone that pops up beside him and HURLS it at them: a flying kick
//   2. SLINGSHOT SWEEP - a clone appears behind him and SHOVES HIM forward into a long sliding leg sweep
//   3. CLONE VAULT     - he tosses a clone up and over; it comes down on them with a spinning axe kick
//   4. TWIN LAUNCH     - a clone pops up in front of them and kicks them up, while another clone launches HIM
//                        up off its hands into a rising knee - both send them flying up
// String clones only live for their one part, then vanish in a puff of smoke. Like EVERY clone, any damage
// they take goes straight back to Colbalias.
// a THROWN clone keeps the speed it was thrown with (no air drag) until it lands
const keepThrown = (f, a) => { if (a.keepV === undefined) a.keepV = f.vx; if (!f.ground) f.vx = a.keepV; return false; };
// ...and the moment it connects it rebounds off them (so it doesn't carry them along) and is done
const thrownLanded = (f, t, a) => { a.keepV = -f.face * 140; f.vx = a.keepV; f.vy = Math.min(f.vy, -150); a.t = Math.max(a.t, a.move.active - 0.03); };
const CLONE_STRING = {
  // (1) the clone he throws: flies at them with its foot out
  catapultKick: { name: 'Clone Catapult', startup: 0.01, active: 0.3, endlag: 0.05, chainLock: true, floatWhile: (f, a) => a.phase === 'active', step: keepThrown, onHit: thrownLanded,
    hitboxes: [{ x: 40, y: -62, r: 36, dmg: 1.3, base: 120, growth: 0.3, angle: 50, holdStun: 0.3 },
               { x: 10, y: -60, r: 30, dmg: 1.3, base: 120, growth: 0.3, angle: 50, holdStun: 0.3 }],
    wind: pose({ lean: 0.3, legA: [1.4, 0.2], legB: [-0.4, 1.4], armA: [-1.6, -0.3], armB: [-1.3, -0.3] }),
    strike: pose({ lean: 0.35, legA: [1.6, 0.05], legB: [-0.5, 1.5], armA: [-1.8, -0.2], armB: [-1.5, -0.2] }) },
  // (3) the clone he tosses up and over: a spinning axe kick coming down on them
  vaultAxe: { name: 'Clone Vault', startup: 0.01, active: 0.4, endlag: 0.05, chainLock: true, flip: true, flipTurns: 1, step: keepThrown, onHit: thrownLanded,
    hitboxes: [{ x: 26, y: -30, r: 42, dmg: 1.6, base: 300, growth: 0.5, angle: 75, from: 0.1, to: 0.4, holdStun: 0.24 },
               { x: 8, y: -60, r: 34, dmg: 1.6, base: 300, growth: 0.5, angle: 75, from: 0.1, to: 0.4, holdStun: 0.24 }],
    wind: pose({ bob: -6, lean: 0.4, legA: [1.3, 2.2], legB: [1.0, 2.0], armA: [0.6, -0.2], armB: [0.4, -0.2] }),
    strike: pose({ lean: 0.2, legA: [3.0, 0.05], legB: [-0.3, 0.6], armA: [-1.6, 0.2], armB: [-1.3, 0.2] }) },
  // (4) the clone in front of them: kicks them straight up
  upKick: { name: 'Clone Rising Kick', startup: 0.03, active: 0.1, endlag: 0.12,
    hitboxes: [{ x: 38, y: -92, r: 36, dmg: 1.1, base: 640, growth: 4.5, angle: 86 },
               { x: 22, y: -48, r: 32, dmg: 1.1, base: 640, growth: 4.5, angle: 86 }],
    wind: pose({ bob: -12, lean: 0.3, legA: [0.9, 1.4], legB: [-0.5, 0.4], armA: [0.6, -1.4], armB: [0.9, -1.6] }),
    strike: pose({ lean: -0.25, legA: [2.9, 0.05], legB: [-0.3, 0.3], armA: [-1.0, -0.4], armB: [-1.4, -0.2] }),
    fire(f) { hellBurst(f.x + f.face * 30, f.y - 90, 6, 300); } },
  // a clone that's only there to THROW someone (Colbalias or another clone): cupped hands low... heave
  boost: { name: 'Clone Boost', startup: 0.04, active: 0.08, endlag: 0.1, floatWhile: () => true,
    hitboxes: [],
    wind: pose({ bob: -26, lean: 0.5, legA: [1.0, 1.6], legB: [-0.6, 1.2], armA: [0.5, -0.2], armB: [0.6, -0.1] }),
    strike: pose({ bob: -4, lean: -0.2, armA: [2.8, 0], armB: [2.6, 0], legA: [0.5, 0.4], legB: [-0.5, 0.3] }) },
  // the VOLLEYBALL SET (his side throw): arms up, bumping them into the air
  bump: { name: 'Clone Set', startup: 0.02, active: 0.3, endlag: 0.06, floatWhile: () => true, hitboxes: [],
    wind: pose({ bob: -18, lean: 0.1, legA: [0.8, 1.2], legB: [-0.6, 1.0], armA: [1.3, 0.1], armB: [1.2, 0.1] }),
    strike: pose({ bob: 0, lean: -0.15, legA: [0.4, 0.3], legB: [-0.4, 0.3], armA: [2.7, 0.1], armB: [2.6, 0.1] }) },
  // the STOMPERS (his down throw): kicking them while they're down (no hitbox - the throw does the damage)
  stomp: { name: 'Clone Stomp', startup: 0.02, active: 0.85, endlag: 0.05, hitboxes: [],
    wind: pose({ lean: 0.3, bob: -4, legA: [1.3, 1.9], legB: [-0.2, 0.2], armA: [1.2, -1.2], armB: [-0.9, -0.9] }),
    strike: pose({ lean: 0.35, bob: -6, legA: [0.3, 0.05], legB: [-0.2, 0.2], armA: [1.3, -1.2], armB: [-0.9, -0.9] }),
    step(f, a) {                                                   // knee up... STOMP, over and over
      if (a.phase === 'active') {
        const up = (a.t / 0.07) % 1 < 0.5, leg = Math.floor(a.t / 0.07) % 2 ? 'legB' : 'legA';
        a.poseOverride = { ...pose({ lean: 0.35, bob: -6, legA: [0.1, 0.05], legB: [-0.1, 0.05], armA: [1.3, -1.2], armB: [-0.9, -0.9],
                                     [leg]: up ? [1.3, 1.9] : [0.35, 0.05] }), raw: true };
      }
      return false;
    } },
};
// his own part of each hit
const handSign = pose({ lean: 0.05, bob: -8, armA: [0.75, -1.75], armB: [0.7, -1.8], legA: [0.6, 0.45], legB: [-0.5, 0.15] });
const tossWind = pose({ lean: -0.25, bob: -10, armA: [-1.2, -0.6], armB: [-0.9, -0.6], legA: [0.7, 0.6], legB: [-0.6, 0.2] });
const tossStrike = pose({ lean: 0.4, bob: -8, armA: [1.9, 0], armB: [1.6, -0.2], legA: [0.9, 0.6], legB: [-0.8, 0.1] });
// who the string is aimed at: the nearest foe in front of him (within reach)
function cloneStringTarget(f) {
  const F = f.face;
  return fighters.filter(o => !allies(f, o) && o.respawnTimer <= 0 && !o.dead && !(o.poofT > 0) && (o.x - f.x) * F > -10 && Math.abs(o.x - f.x) < 340 && Math.abs(o.y - f.y) < 170)
    .sort((p, q) => Math.abs(p.x - f.x) - Math.abs(q.x - f.x))[0];
}
// (a bit slower than before: every part has a real wind-up and recovery)
COLBALIAS_MOVES.jab = { name: 'Clone Catapult', startup: 0.07, active: 0.08, endlag: 0.15, combo: 'jab2', cloneStrike: 'catapult', hitboxes: [],
  wind: tossWind, strike: tossStrike,
  fire(f) {                                                      // he hurls a clone straight at them
    // (his clones do the whole string too)
    const t = cloneStringTarget(f), F = f.face;
    const dx = t ? Math.abs(t.x - f.x) : 200;
    spawnStrikeClone(f, 'catapultKick', f.x + F * 18, F, { vx: F * clamp(dx / 0.17, 600, 1500), vy: t ? clamp((t.y - f.y) * 4, -500, 300) - 60 : -60, y: f.y - 10 });
    sfx.whoosh(true);
  } };
COLBALIAS_MOVES.jab2 = { name: 'Slingshot Sweep', startup: 0.07, active: 0.16, endlag: 0.15, combo: 'jab3', lunge: 850, lungeFriction: 0.32, chainLock: true,
  onHit(f) { f.vx *= 0.15; },                                    // (the slide stops dead on them - he doesn't sail past)
  hitboxes: [{ x: 54, y: -16, r: 34, dmg: 1.3, base: 220, growth: 0.3, angle: 84, holdStun: 0.26 },
             { x: 22, y: -14, r: 30, dmg: 1.3, base: 220, growth: 0.3, angle: 84, holdStun: 0.26 }],
  wind: handSign, strike: COLBALIAS_MOVES.downGround.strike,
  fire(f) {                                                      // a clone behind him SHOVES him in
    spawnStrikeClone(f, 'boost', f.x - f.face * 30, f.face);
    dust(f.x, f.y, 8, 1.4);
  } };
COLBALIAS_MOVES.jab3 = { name: 'Clone Vault', startup: 0.07, active: 0.08, endlag: 0.16, combo: 'jab4', cloneStrike: 'vault', hitboxes: [],
  wind: pose({ lean: 0.2, bob: -16, armA: [0.5, -0.2], armB: [0.6, -0.1], legA: [0.9, 1.2], legB: [-0.6, 0.6] }),   // hands cupped low...
  strike: pose({ lean: -0.2, bob: -2, armA: [2.8, 0], armB: [2.6, 0], legA: [0.5, 0.3], legB: [-0.5, 0.3] }),      // ...and UP and over it goes
  fire(f) {
    // (his clones do the whole string too)
    const t = cloneStringTarget(f), F = f.face, T = 0.24;
    const dx = t ? t.x - (f.x + F * 10) : F * 160;
    spawnStrikeClone(f, 'vaultAxe', f.x + F * 10, F, { vx: clamp(dx / T, -1300, 1300), vy: -420, y: f.y - 20 });
    sfx.whoosh(true);
  } };
COLBALIAS_MOVES.jab4 = { name: 'Twin Launch', startup: 0.08, active: 0.14, endlag: 0.2, landLag: 0.14, hop: 820, lunge: 300, lungeFriction: 0.5,
  hitboxes: [{ x: 30, y: -72, r: 38, dmg: 1.4, base: 640, growth: 4.5, angle: 84 }, { x: 14, y: -40, r: 30, dmg: 1.4, base: 640, growth: 4.5, angle: 84 }],
  wind: handSign,
  strike: pose({ lean: -0.1, legA: [1.6, 2.4], legB: [-0.3, 0.3], armA: [-1.2, -0.4], armB: [-0.9, -0.5] }),   // rising knee
  fire(f) {
    // (his clones do the whole string too)
    const t = cloneStringTarget(f), F = f.face;
    spawnStrikeClone(f, 'boost', f.x - F * 6, F);                                      // the clone launching HIM
    spawnStrikeClone(f, 'upKick', t ? t.x + F * 44 : f.x + F * 100, t ? -F : F);        // the clone on their far side
  } };
// spawn a one-shot clone that does ONE move. o = { vx, vy, y } to throw it (it's airborne from the start)
function spawnStrikeClone(f, key, x, face, o = {}) {
  const c = makeFighter({ name: 'CLONE', color: '#5a0a0a', energy: '#ff1a1a', x, controller: 'minion', char: 'COLBALIAS' });
  c.minion = true; c.owner = f; c.strikeClone = true;
  c.moveset = CLONE_STRING; c.stats = cloneStats();
  c.look = f.arcadeBoss ? colbVariantLook(colbVariant(f)) : { ...f.look, bossAura: null, smoke: false, demonMeter: false, doubleUlt: false, glassJaw: false };   // (the BONUS BOSS: a clone from another universe)
  c.x = x; c.y = o.y ?? f.y; c.vx = o.vx || 0; c.vy = o.vy !== undefined ? o.vy : (f.ground ? 0 : Math.min(f.vy, 0));
  c.face = face; c.ground = o.vx === undefined && o.vy === undefined ? f.ground : false; c.onPlatform = c.ground ? f.onPlatform : null;
  c.halo = 0; c.invuln = 0;
  c.stocks = Infinity; c.ult = 0; c.life = CLONE.life; c.cpuLevel = null;
  const m = CLONE_STRING[key];
  c.action = { type: 'attack', key, move: m, btn: 'atk', phase: 'startup', t: 0, charge: 0, mult: 1, hit: new Set(),
               air: !c.ground, started: time, startupMul: 1 };
  fighters.push(c);
  burst(x, c.y - 50, ['#6e6e78', '#b4b4bb', '#3a0000'], 12, 0, Math.PI, 260, { grav: -60 });   // POOF - it appears
  if (!playClonePoof()) sfx.whoosh(false);
  return c;
}

// ---------------- CLONE LAUNCH HEADBUTT (Colbalias, up K - his recovery) ----------------
// A clone pops up under him and HURLS him into the air - and he comes up with a GIANT headbutt for anything in
// front of him. (Once per jump, like every recovery; his clones do it without a helper.)
const LAUNCH_HB = { vy: -1500, vx: 220 };
COLBALIAS_MOVES.upRanged = { name: 'Clone Launch Headbutt', startup: 0.1, active: 0.24, endlag: 0.24, landLag: 0.18, impactOnHit: true,
  hitboxes: [{ x: 38, y: -66, r: 46, dmg: 4.5, base: 470, growth: 5.6, angle: 55, from: 0, to: 0.08 },        // (catches them right as he takes off)
             { x: 34, y: -104, r: 48, dmg: 4.5, base: 470, growth: 5.6, angle: 55, from: 0.06, to: 0.24 },
             { x: 10, y: -84, r: 36, dmg: 4.5, base: 470, growth: 5.6, angle: 55, from: 0.06, to: 0.24 }],
  wind: pose({ bob: -22, lean: 0.3, legA: [1.0, 1.6], legB: [-0.5, 1.2], armA: [0.3, -1.6], armB: [0.5, -1.6] }),
  strike: pose({ lean: 0.95, bob: 0, legA: [-0.3, 0.6], legB: [-0.8, 0.5], armA: [-2.0, -0.2], armB: [-1.7, -0.2] }),   // head thrown forward, arms swept back
  fire(f, mult, c, a) {
    if (!f.minion) {                                             // the clone that throws him
      const k = spawnStrikeClone(f, 'boost', f.x - f.face * 8, f.face);
      k.action.t = CLONE_STRING.boost.startup;                   // (already heaving)
    }
    if (!f.upSpecialUsed) {
      f.upSpecialUsed = true; f.vy = LAUNCH_HB.vy; f.vx = f.face * LAUNCH_HB.vx; f.ground = false; f.y -= 2; a.air = true;
    }
    hellBurst(f.x + f.face * 30, f.y - 100, 14, 420); sfx.whoosh(true);
  },
  onHit(f, t) { devilBolts(t.x, t.y - 70, 5); hellBurst(t.x, t.y - 70, 16, 500); shake = Math.max(shake, 12); } };
// COLBALIAS himself: the headbutt is his UP J (ground) and UP AIR J now - up K is the DEMON'S GAZE again (his recovery).
// THE CLONE THROW, played out properly: a clone POOFS in right in front of him and drops into a deep crouch with its
// hands cupped low - he plants his foot in them and sinks down with it... then the clone HEAVES, straightening all
// the way up with its arms flung overhead, and he's launched skyward (shockwave + dust at its feet, a red streak
// trailing him) into the giant headbutt. In the air the clone pops in just under his feet and gives him a smaller
// boost (once per airtime).
CLONE_STRING.heave = { name: 'Clone Heave', startup: 0.18, active: 0.14, endlag: 0.2, floatWhile: () => true, hitboxes: [],
  wind: pose({ bob: -32, lean: 0.45, legA: [1.25, 1.9], legB: [-0.4, 1.5], armA: [1.0, -0.25], armB: [0.85, -0.3] }),   // crouched, hands cupped low
  strike: pose({ bob: 2, lean: -0.3, legA: [0.25, 0.05], legB: [-0.3, 0.1], armA: [3.0, 0.02], armB: [2.85, 0.05] }) }; // HEAVE: all the way up, arms overhead
{
  const HB = COLBALIAS_MOVES.upRanged;
  const footIn = b => pose({ bob: b, lean: 0.15, legA: [1.0, 1.9], legB: [-0.3, 0.5], armA: [-0.6, -0.5], armB: [0.9, -1.6] });   // foot planted in its hands
  const hbStep = air => function (f, a, dt) {
    if (f.minion) return false;
    if (a.phase === 'startup') {
      if (!a.helper) {                                           // the clone poofs in - in front of him (ground) / under him (air)
        a.helper = spawnStrikeClone(f, 'heave', f.x + f.face * 22, -f.face, air ? { y: f.y + 34, vx: 0, vy: 0 } : {});
        a.y0 = f.y;
        a.helper.action.t = CLONE_STRING.heave.startup - (air ? 0.14 : 0.18);   // (it heaves the moment he launches)
      }
      const h = a.helper, k = clamp(a.t / (HB.startup * 1.8), 0, 1);
      f.vx = 0; f.vy = 0;
      if (fighters.includes(h)) { h.x = f.x + f.face * (air ? 6 : 22); h.y = air ? a.y0 + 34 : f.y; h.vx = h.vy = 0; h.face = -f.face; }
      if (!air && f.ground) f.y = a.y0;                          // (sinking into the crouch together)
      a.poseOverride = footIn(-18 - 12 * k);
      return false;
    }
    if (a.phase === 'active') {
      a.poseOverride = null;
      a.ghostT = (a.ghostT || 0) - dt;
      if (a.ghostT <= 0) { a.ghostT = 0.025; ghosts.push({ fig: figureOf(f), life: 0.2, max: 0.2, color: '#ff2a2a' }); }
      const h = a.helper;
      if (h && fighters.includes(h)) { h.vx = h.vy = 0; if (air) h.y = a.y0 + 34; }
    }
    return false;
  };
  const hbFire = air => function (f, mult, c, a) {
    const h = a.helper, hx = h ? h.x : f.x, hy = h ? h.y : f.y;
    if (!f.minion && !h) { const k = spawnStrikeClone(f, 'boost', f.x - f.face * 8, f.face); k.action.t = CLONE_STRING.boost.startup; }
    if (!air) { f.vy = LAUNCH_HB.vy * 0.88; f.vx = f.face * LAUNCH_HB.vx; f.ground = false; f.y -= 2; a.air = true; }
    else if (!f.hbAirUsed) { f.hbAirUsed = true; f.vy = Math.min(f.vy, -820); f.vx = f.face * LAUNCH_HB.vx * 0.6; }
    // the HEAVE: a shockwave from the clone's hands, dust blasting out from its feet
    ring(hx, hy - 60); if (!air) dust(hx, hy, 16, 2.2);
    burst(hx, hy - 70, ['#ffffff', '#ff2a2a', '#3a0000'], 18, -Math.PI / 2, 0.7, 620, { grav: 200 });
    hellBurst(f.x + f.face * 30, f.y - 100, 14, 420);
    shake = Math.max(shake, air ? 6 : 10); hitstop = Math.max(hitstop, 0.04);
    sfx.whoosh(true); sfx.hit(0.5);
  };
  COLBALIAS_MOVES.hbUpJ = { ...HB, startup: 0.18, fire: hbFire(false), step: hbStep(false) };
  COLBALIAS_MOVES.hbUair = { ...HB, startup: 0.14, name: 'Clone Boost Headbutt', fire: hbFire(true), step: hbStep(true), floatWhile: (f, a) => a.phase === 'startup' };
}

// ---------------- RED CHIDORI (Colbalias, side K) ----------------
// Hold K: a crackling sphere of RED lightning gathers round his hand (the longer, the stronger). Let go: a clone pops
// up, grabs his OTHER arm, spins him round and HURLS him the way he was facing - a huge-reach, slightly rising
// lunge. Whoever the Chidori hits is IMPALED on his arm for a moment, then he RIPS it out: a short stun you can combo
// or grab out of. (Shields stop it. His clones do it without a helper.)
// GLASS JAW: when COLBALIAS himself gets hit, his launch is multiplied by mult and then add is added on top
const GLASS_JAW = { mult: 1.12, add: 240, dmgBonus: 1.15 };   // dmgBonus: his own hits do 15% more (he takes the most knockback, so he deals more)
const RED_CHIDORI = { spin: 0.16, fly: 0.3, speed: 1250, perCharge: 900, lift: 360, impale: 0.28, r: 30,
                      stab: { dmg: 2.5, base: 0, growth: 0, angle: 0, noStop: true },
                      rip: { dmg: 3, base: 230, growth: 0.9, angle: 38 }, ripStun: 0.42,
                      throwTime: 0.22, throwHit: { dmg: 4, base: 430, growth: 4.2, angle: 42 },   // the throw at the end
                      block: { dmg: 3, base: 300, growth: 1, angle: 30 },
                      colors: ['#ff2a2a', '#ff8080', '#ffffff', '#b30000'] };
COLBALIAS_MOVES.hellMissile = COLBALIAS_MOVES.sideRanged;          // (the old side K - his clones' ranged attack now)
COLBALIAS_MOVES.sideRanged = { name: 'Red Chidori', startup: 0.08, active: 9, endlag: 0.1, landLag: 0.08, charge: true, chidori: true, chidoriRed: true, noClash: true,
  wind: pose({ lean: -0.2, bob: -12, legA: [0.9, 0.9], legB: [-0.7, 0.4], armA: [-0.9, -0.4], armB: [0.6, -1.6] }),   // arm drawn back, crackling
  strike: pose({ lean: 0.6, bob: -6, legA: [-0.3, 0.6], legB: [-0.9, 0.3], armA: [1.6, 0], armB: [-1.0, -0.6] }),     // arm driven straight out
  fire(f, mult, c, a) {
    a.rc = { phase: 'spin', t0: a.t, D: f.face, c: clamp(c || 0, 0, 1), ground: !!f.ground, plat: f.onPlatform || STAGE, gy: f.y };   // (on the ground: he's thrown ALONG it, never off the edge)
    if (!f.minion) a.rc.helper = spawnStrikeClone(f, 'boost', f.x - f.face * 36, f.face);
    sfx.whoosh(true);
  },
  floatWhile(f, a) { return !!a.rc && a.rc.phase !== 'done'; },
  step(f, a, dt) { return a.phase === 'active' && a.rc ? stepRedChidori(f, a, dt) : false; } };
function endRedChidori(f, a) { a.rc.phase = 'done'; a.poseOverride = null; a.phase = 'end'; a.t = 0; }
function stepRedChidori(f, a, dt) {
  const R = a.rc, D = R.D, T = a.t - R.t0, M = COLBALIAS_MOVES.sideGround;   // (Red Chidori is his side J now)
  const fist = { x: f.x + D * 46, y: f.y - 66 };
  const crackle = n => { if (Math.random() < dt * n) bolt(fist.x, fist.y, Math.random() * Math.PI * 2, 30 + Math.random() * 40, 0.07, RED_CHIDORI.colors[(Math.random() * 4) | 0]); };
  if (R.phase === 'spin') {                                       // 1. the clone grabs his other arm and SPINS him round
    f.vx = 0; f.vy = 0;
    const k = clamp(T / RED_CHIDORI.spin, 0, 1), th = Math.PI * 2 * k;
    a.poseOverride = { ...M.wind, turnX: Math.cos(th), raw: true };
    const h = R.helper;
    if (h && fighters.includes(h)) { h.x = f.x - D * 34 * Math.cos(th); h.drawZ = -Math.sin(th) * 0.5; h.face = Math.sign(f.x - h.x) || D; h.vx = h.vy = 0; }
    crackle(40);
    if (k >= 1) {                                                 // 2. ...and HURLS him
      R.phase = 'fly'; R.t0 = a.t; f.face = D; R.vx = D * (RED_CHIDORI.speed + RED_CHIDORI.perCharge * R.c);
      f.vx = R.vx;
      if (R.ground) { f.vy = 0; f.y = R.gy; f.ground = true; }   // ground: a skimming dash along the floor
      else { R.ground = false; f.vy = -RED_CHIDORI.lift * (0.6 + 0.4 * R.c); f.ground = false; f.y -= 2; }   // air: the big rising throw
      burst(f.x, f.y - 60, RED_CHIDORI.colors, 18, D > 0 ? Math.PI : 0, 0.6, 600, { grav: 0 });
      shake = Math.max(shake, 6); sfx.whoosh(true); sfx.clash(false);
    }
    return true;
  }
  if (R.phase === 'fly') {
    a.poseOverride = M.strike;
    f.vx = R.vx;
    if (R.ground) {                                               // GROUND: skims the floor - and stops dead at the edge
      f.vy = 0; f.y = R.gy; f.ground = true;
      const P = R.plat, lo = P.x + 14, hi = P.x + P.w - 14, nx = f.x + f.vx * dt;
      if ((D > 0 && nx >= hi) || (D < 0 && nx <= lo)) {
        f.x = clamp(f.x, lo, hi); f.vx = 0; dust(f.x, f.y, 8, 1.4); endRedChidori(f, a); return true;
      }
      if (Math.random() < dt * 40) dust(f.x - D * 10, f.y, 1, 0.8);
    } else f.vy += GRAVITY * 0.35 * dt;                           // (air: thrown - holds his speed, on a gentle arc)
    a.ghostT = (a.ghostT || 0) - dt;
    if (a.ghostT <= 0) { a.ghostT = 0.02; ghosts.push({ fig: figureOf(f), life: 0.18, max: 0.18, color: '#ff2a2a' }); }
    crackle(70);
    ubSweep(f, fist.x, fist.y, RED_CHIDORI.r + 8 * R.c, RED_CHIDORI.stab.dmg * (1 + 0.6 * R.c) * powerOf(f), D, a, 'chidori');
    for (const t of fighters) {
      if (t === f || allies(f, t) || t.respawnTimer > 0 || t.dead || t.poofT > 0 || isIntangible(t) || cloneShielded(f, t)) continue;
      if (!circleHitsFighter(fist.x, fist.y, RED_CHIDORI.r + 8 * R.c, t)) continue;
      if (t.shielding) {                                          // blocked: he bounces off
        applyHit(t, RED_CHIDORI.block, D, powerOf(f), fist.x, fist.y, { fighter: f });
        f.vx = -D * 220; f.vy = -260; endRedChidori(f, a); return true;
      }
      if (!applyHit(t, { ...RED_CHIDORI.stab, dmg: RED_CHIDORI.stab.dmg * (1 + 0.6 * R.c) }, D, powerOf(f), fist.x, fist.y, { fighter: f })) continue;
      if (!t.action || t.action.type !== 'hitstun') { endRedChidori(f, a); return true; }   // (perfect-blocked / armored)
      // IMPALED
      R.phase = 'impale'; R.t0 = a.t; R.v = t;
      // they stay EXACTLY where the Chidori caught them (no snapping them onto his arm - that looked like a teleport, and
      // near a ledge it dragged them off the stage); HE stops at them instead
      R.ix = t.x; R.iy = t.y;
      if (t.x > STAGE.x && t.x < STAGE.x + STAGE.w && t.y > STAGE.y) R.iy = STAGE.y;   // (never inside the floor)
      t.action = { type: 'hitstun', t: 0, dur: 9, locked: true, impaled: true, by: f };
      t.vx = t.vy = 0; f.vx = f.vy = 0;
      impactFrame = Math.max(impactFrame, 0.1); impactAt = { x: fist.x, y: fist.y, ang: 0, all: false, focus: true, invert: true };
      hitstop = Math.max(hitstop, 0.12); shake = Math.max(shake, 14);
      burst(fist.x, fist.y, gore ? BLOOD : SWEAT, 22, D > 0 ? 0 : Math.PI, 0.8, 520, { stain: gore });
      for (let k = 0; k < 8; k++) bolt(t.x, t.y - 55, Math.random() * Math.PI * 2, 40 + Math.random() * 50, 0.14, RED_CHIDORI.colors[k % 4]);
      sfx.hit(1); sfx.clash(true);
      return true;
    }
    if (T >= RED_CHIDORI.fly || (!R.ground && f.ground && T > 0.05)) { if (R.ground) f.vx = D * 160; endRedChidori(f, a); }
    return true;
  }
  if (R.phase === 'impale') {                                     // 3. skewered on his arm...
    const v = R.v;
    f.vx = 0; f.vy = 0;
    a.poseOverride = M.strike;
    if (!v || v.respawnTimer > 0 || !v.action || !v.action.impaled) { endRedChidori(f, a); return true; }
    v.x = R.ix; v.y = R.iy; v.vx = v.vy = 0; v.face = -D;        // skewered right where he caught them...
    f.x = v.x - D * 38;                                            // ...with him stood at the end of his arm
    if (R.ground) f.y = R.gy; else f.y = v.y - 8;
    if (realRandom() < dt * 30 && gore) burst(v.x, v.y - 58, BLOOD, 1, Math.PI / 2, 0.6, 160, { stain: true });
    crackle(50);
    if (T >= RED_CHIDORI.impale) { R.phase = 'throw'; R.t0 = a.t; }   // 4. ...then he hauls them up on his arm and THROWS them
    return true;
  }
  if (R.phase === 'throw') {
    const v = R.v, k = clamp(T / RED_CHIDORI.throwTime, 0, 1);
    f.vx = 0; f.vy = 0;
    if (!v || v.respawnTimer > 0 || !v.action || !v.action.impaled) { endRedChidori(f, a); return true; }
    // still skewered: swung up over his shoulder in an arc...
    const ang = Math.PI * 0.15 + k * Math.PI * 0.55, r = 40;
    v.x = f.x + D * Math.cos(ang) * r; v.y = f.y + 8 - Math.sin(ang) * 70; v.vx = v.vy = 0;
    a.poseOverride = pose({ lean: -0.25 * k, bob: -8, legA: [0.8, 0.6], legB: [-0.6, 0.2], armA: [1.6 + k * 1.2, 0.1], armB: [0.4, -1.4] });
    crackle(60);
    if (k >= 1) {                                                  // ...and HURLED off his hand
      v.action = null;
      knock(v, RED_CHIDORI.throwHit, D, powerOf(f), v.x, v.y - 58);
      burst(v.x, v.y - 58, gore ? BLOOD : SWEAT, 26, D > 0 ? 0 : Math.PI, 0.9, 560, { stain: gore });
      hellBurst(v.x, v.y - 58, 12, 420); shake = Math.max(shake, 12); sfx.slam && sfx.slam();
      a.poseOverride = pose({ lean: 0.45, bob: -6, legA: [0.9, 0.6], legB: [-0.7, 0.2], armA: [1.3, 0.05], armB: [0.4, -1.4] });   // arm flung out after it
      R.phase = 'done'; a.phase = 'end'; a.t = 0;
      if (f.look && f.look.demonMeter) gainDemon(f);
    }
    return true;
  }
  return false;
}

// ---------------- COLBALIAS: CLONE-WEAPON MOVES ----------------
//  neutral J #4  = TWIN CRUSH: two clones poof in on BOTH sides of them and slam their fists into their head at the
//                  same instant - trying to cave it in
//  neutral air J = CLONE FLAIL: he summons a clone, grabs it by the ankle and whirls it a full 360 round himself
//                  like a weapon
//  up air J      = CLONE SWIPE: the same, but one big swipe of the clone's body over his head, front to back
//  down air J    = CLONE FALCON DIVE: a clone appears above him and comes in with a diving kick - whoever it
//                  catches is carried down WITH it and spiked (a great edge-guard)
//  down J        = CLONE DETONATION: every one of his summoned clones on the stage EXPLODES (good damage and
//                  knockback round each one). His clones doing it blow up just themselves.
//  side J        = RED CHIDORI (moved off side K) - side K is the HELL MISSILE again, slower than it used to be
const HEAD_CRUSH = { reach: 74, run: 0.11 };
CLONE_STRING.headCrush = { name: 'Head Crush', startup: HEAD_CRUSH.run, active: 0.08, endlag: 0.14, hitboxes: [], floatWhile: () => true,
  step(f, a) {                                                    // rushes in from its side, then plants its feet
    if (a.phase === 'startup' && a.t0x !== undefined) { const k = clamp(a.t / HEAD_CRUSH.run, 0, 1); f.x = lerp(a.t0x, a.t1x, easeOut(k)); f.vx = 0; }
    else if (a.phase !== 'startup') f.vx = 0;
    return false;
  },
  wind: pose({ lean: 0.45, bob: -6, legA: [1.0, 0.6], legB: [-0.9, 0.3], armA: [-1.3, -0.7], armB: [0.6, -1.6] }),   // fist cocked back, running in
  strike: pose({ lean: 0.5, bob: -4, legA: [1.0, 0.6], legB: [-1.0, 0.2], armA: [1.85, 0], armB: [0.8, -1.6] }) };   // fist driven into the side of the head
// the one that carries the hit (the other is its mirror): a crushing blow - they crumple, then pop up
CLONE_STRING.headCrushHit = { ...CLONE_STRING.headCrush, name: 'Head Crush',
  hitboxes: [{ x: 30, y: -84, r: 40, dmg: 2.6, base: 420, growth: 3.4, angle: 90 }, { x: 8, y: -80, r: 34, dmg: 2.6, base: 420, growth: 3.4, angle: 90 }],
  onHit(f, t, a, h, clean) {
    impactFrame = Math.max(impactFrame, 0.1); impactAt = { x: t.x, y: t.y - 84, ang: 0, all: false, focus: true, invert: true };
    hitstop = Math.max(hitstop, 0.14); shake = Math.max(shake, 16);
    hellBurst(t.x, t.y - 84, 18, 520);
    for (let k = 0; k < 6; k++) bolt(t.x, t.y - 84, Math.random() * Math.PI * 2, 40 + Math.random() * 40, 0.12, DEVIL_LIGHTNING[k % 3]);
    if (gore) burst(t.x, t.y - 84, BLOOD, 14, -Math.PI / 2, 1.2, 420, { stain: true });
    painTexts.push({ x: t.x, y: t.y - 150, t: 0.6, max: 0.6, text: 'CRUSH!', big: true });
    sfx.hit(1);
  } };
COLBALIAS_MOVES.jab4 = { name: 'Twin Crush', startup: 0.08, active: 0.16, endlag: 0.22, landLag: 0.14, hitboxes: [],
  wind: handSign, strike: handSign,
  fire(f) {
    const t = cloneStringTarget(f), F = f.face;
    const cx = t ? t.x : f.x + F * 90, cy = t ? t.y : f.y;
    for (const side of [-1, 1]) {                                 // one from each side of them
      const key = side === 1 ? 'headCrushHit' : 'headCrush';      // (the far-side one carries the hit)
      const c = spawnStrikeClone(f, key, cx + side * F * HEAD_CRUSH.reach, -side * F, { y: cy, vx: 0, vy: 0 });
      c.ground = !!(t ? t.ground : f.ground); c.vy = 0;
      c.action.t0x = cx + side * F * HEAD_CRUSH.reach; c.action.t1x = cx + side * F * 32;
    }
    sfx.whoosh(true);
  } };

// ---- the clone used as a WEAPON (neutral air / up air) ----
// he holds a clone by the ankle and swings it on a circle round his shoulder; th = where it is (0 = straight in front,
// PI/2 = straight up, PI = behind him)
const LP_HELD = pose({ lean: 0, legA: [0.1, 0.05], legB: [-0.1, 0.1], armA: [-2.8, 0.1], armB: [2.8, -0.1] });   // stretched out stiff
CLONE_STRING.flailed = { name: 'Flailed Clone', startup: 0.01, active: 2, endlag: 0.05, floatWhile: () => true, hitboxes: [],
  step(f) { const o = f.owner; if (!o || !o.action || o.action.helper !== f) killMinion(f, true); return false; },   // (gone the moment he lets go / gets hit)
  wind: LP_HELD, strike: LP_HELD };
const FLAIL = { R: 58, cy: -58 };
function flailPos(f, th) { return { x: f.x + f.face * Math.cos(th) * FLAIL.R, y: f.y + FLAIL.cy - Math.sin(th) * FLAIL.R }; }
// hitboxes riding along the swing: n of them, th0 -> th1 over the active time (all one hit)
function flailHitboxes(th0, th1, n, dur, hit) {
  return Array.from({ length: n }, (_, k) => {
    const th = th0 + (th1 - th0) * (k + 0.5) / n, u = k / n;   // (plain math: lerp is not defined yet at load time)
    const ang = th < Math.PI / 2 - 0.4 ? hit.front : th > Math.PI / 2 + 0.4 ? hit.back : hit.top;
    return { x: Math.cos(th) * (FLAIL.R + 22), y: FLAIL.cy - Math.sin(th) * (FLAIL.R + 22), r: 38, dmg: hit.dmg, base: hit.base, growth: hit.growth, angle: ang,
             from: u * dur, to: (u + 1.6 / n) * dur, group: 0 };
  });
}
const flailMove = (name, th0, th1, dur, hit, extra) => ({ name, startup: 0.08, active: dur, endlag: 0.2, landLag: 0.14,
  hitboxes: flailHitboxes(th0, th1, 8, dur, hit),
  wind: pose({ lean: -0.1, legA: [0.8, 1.4], legB: [0.3, 1.0], armA: [0.6, -1.6], armB: [0.5, -1.7] }),   // the hand sign
  strike: pose({ lean: 0, legA: [0.8, 1.4], legB: [0.3, 1.0], armA: [1.6, 0], armB: [1.5, 0] }),
  step(f, a, dt) {
    const th = a.phase === 'startup' ? th0 : a.phase === 'active' ? lerp(th0, th1, clamp(a.t / dur, 0, 1)) : th1;
    if (a.phase !== 'startup' && !a.helper) {                     // POOF - a clone appears in his hand
      const p = flailPos(f, th);
      a.helper = spawnStrikeClone(f, 'flailed', p.x, f.face, { y: p.y + 45, vx: 0, vy: 0 });
    }
    const h = a.helper;
    if (h && fighters.includes(h)) {
      const p = flailPos(f, th);
      h.x = p.x; h.y = p.y + 45; h.vx = h.vy = 0; h.face = f.face;
      if (h.action) h.action.poseOverride = { ...LP_HELD, raw: true, spin: f.face * (Math.PI / 2 - th) };   // (stretched out along the swing - unless something's knocked it out of the move)
      if (a.phase === 'active' && Math.random() < dt * 60) ghosts.push({ fig: figureOf(h), life: 0.12, max: 0.12, color: '#ff2a2a' });
      if (a.phase === 'end' && a.t > 0.06) { killMinion(h); a.helper = null; }
    }
    // his arm follows the clone round
    const arm = Math.PI / 2 + th;
    a.poseOverride = pose({ lean: -0.1 + 0.2 * Math.cos(th), legA: [0.8, 1.4], legB: [0.3, 1.0], armA: [arm, 0], armB: [arm - 0.15, 0.1] });
    return false;
  }, ...extra });
COLBALIAS_MOVES.cloneFlail = flailMove('Clone Flail', -0.6, -0.6 + Math.PI * 2, 0.36, { dmg: 9, base: 380, growth: 5, front: 40, top: 80, back: 140 }, {});
COLBALIAS_MOVES.cloneSwipe = flailMove('Clone Swipe', 0.15, Math.PI - 0.15, 0.22, { dmg: 9, base: 400, growth: 5.4, front: 75, top: 88, back: 100 }, {});

// ---- CLONE FALCON DIVE (down air) ----
const FALCON_DIVE = { vx: 520, vy: 1500, carry: 0.5, carryVx: 260, carryVy: 720, spike: { dmg: 7, base: 470, growth: 5.6, angle: -78 } };   // (carrying: slower, so you SEE them dragged down)
CLONE_STRING.falconDive = { name: 'Clone Falcon Dive', startup: 0.14, active: 0.5, endlag: 0.05, floatWhile: () => true,
  hitboxes: [{ x: 22, y: -8, r: 36, dmg: 3, base: 0, growth: 0, angle: -60, noStop: true }],
  wind: pose({ lean: -0.2, legA: [1.3, 2.0], legB: [0.9, 1.8], armA: [2.4, -0.4], armB: [2.2, -0.4] }),   // tucked, rearing back
  strike: pose({ lean: 0.55, legA: [0.75, 0.02], legB: [-0.2, 1.6], armA: [-2.2, -0.2], armB: [-1.9, -0.2] }),   // foot driven down-forward
  step(f, a, dt) {
    if (a.phase === 'startup') { f.vx = 0; f.vy = 0; return false; }
    if (a.phase !== 'active') return false;
    const v0 = a.carry;
    f.vx = f.face * (v0 ? FALCON_DIVE.carryVx : FALCON_DIVE.vx); f.vy = v0 ? FALCON_DIVE.carryVy : FALCON_DIVE.vy;
    if (Math.random() < dt * 80) burst(f.x - f.face * 8, f.y - 40, ['#ff2a2a', '#ff8a3c', '#ffffff'], 2, -Math.PI / 2, 0.6, 200, { grav: -200 });   // a streak of hellfire
    a.ghostT = (a.ghostT || 0) - dt;
    if (a.ghostT <= 0) { a.ghostT = 0.025; ghosts.push({ fig: figureOf(f), life: 0.14, max: 0.14, color: '#ff2a2a' }); }
    const v = a.carry;
    if (v) {                                                      // CARRIED DOWN with it
      if (!fighters.includes(v) || v.respawnTimer > 0 || !v.action || v.action.type !== 'hitstun') { a.carry = null; a.t = a.move.active; return false; }
      a.t = Math.min(a.t, a.move.active - 0.001);                   // (the dive lasts as long as the carry does - never drops them mid-air)
      // where the clone's taking them: level with it, a little in front. The FLOOR is checked under THEM (not the clone) -
      // the clone can be just past the edge while they're over the stage - and they're never pushed into the stage's side
      // (they stay where its foot caught them - under it, driven down - not snapped up level with it)
      a.carryDx = approach(a.carryDx ?? f.face * 18, f.face * 18, 160 * dt);
      const dy = a.carryDy || 0;
      let tx = f.x + a.carryDx;
      const ty = f.y + dy + f.vy * dt;                              // (where THEY'LL be next frame)
      if (v.y > STAGE.y + 2 && v.y < STAGE.y + STAGE.h && tx > STAGE.x && tx < STAGE.x + STAGE.w)
        tx = v.x <= STAGE.x + STAGE.w / 2 ? STAGE.x - 2 : STAGE.x + STAGE.w + 2;   // (below the floor line, beside it: stays outside the wall)
      const floor = [STAGE, ...PLATFORMS].find(s => tx > s.x && tx < s.x + s.w && v.y <= s.y + 1 && ty >= s.y);
      v.x = tx; v.y = floor ? floor.y : f.y + dy; v.vx = f.vx; v.vy = f.vy;
      v.action.locked = true; v.action.dur = Math.max(v.action.dur, v.action.t + 0.2);
      a.carryT = (a.carryT || 0) + dt;
      if (floor) { f.y = floor.y - dy; f.vy = 0; }                  // (about to hit a floor: spike them INTO it now)
      if (floor || a.carryT >= FALCON_DIVE.carry || f.ground || v.ground) {   // ...and SPIKED
        v.action.locked = false;
        applyHit(v, FALCON_DIVE.spike, f.face, powerOf(f), v.x, v.y - 40, { fighter: f });
        impactFrame = Math.max(impactFrame, 0.08); impactAt = { x: v.x, y: v.y - 40, ang: Math.PI / 2, all: false, focus: true };
        hellBurst(v.x, v.y - 40, 20, 560); shake = Math.max(shake, 14); dust(v.x, v.y, 12, 2);
        sfx.hit(1);
        a.carry = null; a.t = a.move.active;                      // (done - poof)
      }
    } else if (f.ground) a.t = a.move.active;                     // hit the floor empty: poof
    // the diving clone FALLS THROUGH the floating platforms (landing on one used to end it mid-dive - dropping whoever
    // it was carrying, as if they'd been teleported down). It only stops on a platform when it spikes someone onto one.
    if (a.t < a.move.active) {
      const nyc = f.y + f.vy * dt;
      for (const p of PLATFORMS) if (f.x > p.x - 20 && f.x < p.x + p.w + 20 && f.y <= p.y + 1 && nyc >= p.y - 1) { f.y = p.y + 3; f.ground = false; f.onPlatform = null; }
    }
    return false;
  },
  onHit(f, t) {
    if (!t.shielding && t.action && t.action.type === 'hitstun') {
      f.action.carry = t; t.vx = t.vy = 0;
      f.action.carryDy = clamp(t.y - f.y, 0, 110); f.action.carryDx = t.x - f.x;   // (where its foot caught them)
      hitstop = Math.max(hitstop, 0.06);                            // (a beat on the catch, so you see it grab them)
      hellBurst(t.x, t.y - 40, 8, 300);
    }
  } };
COLBALIAS_MOVES.cloneDive = { name: 'Clone Falcon Dive', startup: 0.1, active: 0.12, endlag: 0.22, landLag: 0.14, hitboxes: [],
  wind: handSign,
  strike: pose({ lean: 0.1, legA: [0.8, 1.4], legB: [0.3, 1.0], armA: [0.6, -0.3], armB: [-0.3, -0.4] }),   // pointing it down at them
  fire(f) {                                                       // TWO clones: one dives forward, one dives back
    spawnStrikeClone(f, 'falconDive', f.x - f.face * 20, f.face, { y: f.y - 130, vx: 0, vy: 0 });
    spawnStrikeClone(f, 'falconDive', f.x + f.face * 20, -f.face, { y: f.y - 130, vx: 0, vy: 0 });
  } };

// ---- CLONE DETONATION (down J) ----
const DETONATE = { r: 110, hit: { dmg: 11, base: 430, growth: 5.6, angle: 55 }, selfHit: { dmg: 5, base: 300, growth: 3, angle: 60 }, selfR: 72 };
function detonateAt(f, x, y, r, h, mult = 1) {                    // one explosion: hits every foe in range, away from its centre (mult: charged)
  hellBurst(x, y, 30, 760); ring(x, y);
  for (let k = 0; k < 8; k++) bolt(x, y, Math.random() * Math.PI * 2, 60 + Math.random() * 60, 0.16, DEVIL_LIGHTNING[k % 3]);
  burst(x, y, ['#ff2a2a', '#ff8a3c', '#ffd23f', '#3a0000'], 30, 0, Math.PI, 700, { grav: -150 });
  ubSweep(f, x, y, r, h.dmg * powerOf(f) * mult, f.face, {}, 'w');
  for (const t of fighters) {
    if (t === f || allies(f, t) || t.respawnTimer > 0 || t.dead || t.poofT > 0 || isIntangible(t)) continue;
    if (!circleHitsFighter(x, y, r, t)) continue;
    applyHit(t, h, Math.sign(t.x - x) || f.face, powerOf(f) * mult, t.x, t.y - 50, { fighter: f });
  }
}
COLBALIAS_MOVES.detonate = { name: 'Clone Detonation', startup: 0.12, active: 0.06, endlag: 0.26, hitboxes: [],
  wind: handSign,
  strike: pose({ lean: -0.1, bob: -10, legA: [0.8, 0.6], legB: [-0.6, 0.2], armA: [1.1, -2.4], armB: [0.9, -2.4] }),   // KATSU!
  fire(f, mult = 1) {
    if (f.minion) {                                               // a clone doing it: blows ITSELF up
      detonateAt(f.owner || f, f.x, f.y - 50, DETONATE.r, DETONATE.hit, mult); killMinion(f, true);
      shake = Math.max(shake, 12); sfx.blast(); return;
    }
    const mine = fighters.filter(c => c.minion && c.owner === f && !c.strikeClone && !c.dead && !(c.poofT > 0));
    if (!mine.length) {                                           // no clones out: a small burst of hellfire round himself
      detonateAt(f, f.x, f.y - 45, DETONATE.selfR, DETONATE.selfHit, mult); shake = Math.max(shake, 6); sfx.blast(); return;
    }
    for (const c of mine) { detonateAt(f, c.x, c.y - 50, DETONATE.r, DETONATE.hit, mult); killMinion(c, true); }
    painTexts.push({ x: f.x, y: f.y - 150, t: 0.7, max: 0.7, text: 'KATSU!', big: true });
    impactFrame = Math.max(impactFrame, 0.08); impactAt = { x: f.x, y: f.y - 60, ang: 0, all: true, focus: false, fire: true };
    shake = Math.max(shake, 18); hitstop = Math.max(hitstop, 0.06);
    sfx.blast(); sfx.beam(0.4);
  } };

// ---- TWIN AXE (down J): two clones pop in HIGH on either side of him, heels raised over their heads... and come
// crashing straight down with AXE KICKS, one each side of him (facing outward). Each pops what it hits up off the floor.
const TWIN_AXE = { off: 78, high: 150, vy: 1750 };
CLONE_STRING.axeDrop = { name: 'Twin Axe', startup: 0.16, active: 0.45, endlag: 0.05, floatWhile: (f, a) => a.phase === 'startup',
  hitboxes: [{ x: 20, y: -8, r: 40, dmg: 8, base: 430, growth: 5.2, angle: 74 }, { x: 10, y: -50, r: 30, dmg: 8, base: 430, growth: 5.2, angle: 74 }],
  wind: pose({ lean: -0.25, legA: [3.0, 0.1], legB: [0.3, 0.9], armA: [-0.9, -0.4], armB: [0.9, -0.4] }),     // heel raised straight up over its head
  strike: pose({ lean: 0.35, legA: [0.55, 0.05], legB: [-0.4, 0.6], armA: [-1.6, -0.2], armB: [-1.3, -0.2] }),  // ...and brought DOWN
  step(f, a, dt) {
    if (a.phase === 'startup') { f.vx = 0; f.vy = 0; return false; }
    if (a.phase !== 'active') return false;
    f.vx = 0; f.vy = TWIN_AXE.vy;
    a.ghostT = (a.ghostT || 0) - dt;
    if (a.ghostT <= 0) { a.ghostT = 0.03; ghosts.push({ fig: figureOf(f), life: 0.14, max: 0.14, color: '#ff2a2a' }); }
    if (f.ground) {                                              // heel hits the floor: crack, then poof
      if (!a.slam) { a.slam = true; dust(f.x + f.face * 20, f.y, 12, 2); ring(f.x + f.face * 20, f.y - 8); hellBurst(f.x + f.face * 20, f.y - 10, 12, 420); shake = Math.max(shake, 9); sfx.slam(); }
      a.t = a.move.active;
    }
    return false;
  } };
COLBALIAS_MOVES.twinAxe = { name: 'Twin Axe', startup: 0.1, active: 0.06, endlag: 0.3, hitboxes: [],
  wind: handSign,
  strike: pose({ lean: -0.05, bob: -12, legA: [0.8, 0.6], legB: [-0.6, 0.2], armA: [1.6, -0.1], armB: [-1.6, -0.1] }),   // arms flung out to both sides
  fire(f, mult = 1) {
    if (f.minion) return COLBALIAS_MOVES.detonate.fire(f, mult);   // (a clone doing it: still blows itself up)
    for (const side of [1, -1])
      spawnStrikeClone(f, 'axeDrop', f.x + side * TWIN_AXE.off, side, { y: f.y - TWIN_AXE.high, vx: 0, vy: 0 });
    spawnStrikeClone(f, 'axeDrop', f.x, f.face, { y: f.y - TWIN_AXE.high - 70, vx: 0, vy: 0 });   // ...and one straight down the MIDDLE
    sfx.whoosh(true);
  } };
// ---- the new layout ----
COLBALIAS_MOVES.sideGround = COLBALIAS_MOVES.sideRanged;          // side J = RED CHIDORI
COLBALIAS_MOVES.sideRanged = { ...COLBALIAS_MOVES.hellMissile, startup: 0.22, endlag: 0.4,   // side K = HELL MISSILE again - slower (easier to dodge)
  fire(f, mult) {
    spawnShot(f, { x: 40, y: -70, vx: 720, vy: 0, r: 14, dmg: 9, base: 90, growth: 0.6, angle: 20, life: 2.2, kind: 'missile' }, mult);
    projectiles[projectiles.length - 1].stun = HELL_MISSILE.stun;
    projectiles[projectiles.length - 1].color = '#ff2a2a';
    hellBurst(f.x + f.face * 40, f.y - 70, 12, 380); shake = Math.max(shake, 5); sfx.blast();
  } };
COLBALIAS_MOVES.hellMissile = COLBALIAS_MOVES.sideRanged;
// NEUTRAL AIR J - TWIN SPIN: a clone poofs in facing him, they grab each other's hands and SPIN each other round their
// middle with the force of the other - two full turns, both bodies hitting anything they sweep through
const TWIN_SPIN = { R: 40, turns: 2, dur: 0.42 };
const TWIN_POSE = pose({ lean: -0.35, legA: [0.7, 1.0], legB: [0.2, 0.8], armA: [1.55, 0], armB: [1.45, 0.05] });   // leaning back, both hands out to the other
CLONE_STRING.twinPartner = { name: 'Twin Spin', startup: 0.01, active: TWIN_SPIN.dur + 0.06, endlag: 0.04, floatWhile: () => true,
  hitboxes: [{ x: 0, y: -55, r: 44, dmg: 5, base: 380, growth: 5, angle: 45, from: 0.04, to: TWIN_SPIN.dur }],
  step(f) { const o = f.owner; if (!o || !o.action || o.action.helper !== f) killMinion(f, true); return false; },
  wind: TWIN_POSE, strike: TWIN_POSE };
COLBALIAS_MOVES.twinSpin = { name: 'Twin Spin', startup: 0.07, active: TWIN_SPIN.dur, endlag: 0.16, landLag: 0.1, floatWhile: (f, a) => a.phase !== 'end',
  hitboxes: [{ x: 0, y: -55, r: 46, dmg: 3, base: 140, growth: 0, angle: 70, from: 0, to: TWIN_SPIN.dur / 2, group: 0 },
             { x: 0, y: -55, r: 50, dmg: 6, base: 390, growth: 5, angle: 45, from: TWIN_SPIN.dur / 2, to: TWIN_SPIN.dur, group: 1 }],
  wind: handSign, strike: TWIN_POSE,
  step(f, a, dt) {
    if (a.phase === 'startup') return false;
    if (!a.center) {                                              // POOF - the clone appears in front of him, and they lock hands
      a.dir = f.face; a.center = { x: f.x + f.face * TWIN_SPIN.R, y: f.y };
      a.helper = spawnStrikeClone(f, 'twinPartner', f.x + 2 * f.face * TWIN_SPIN.R, -f.face, { y: f.y, vx: 0, vy: 0 });
      sfx.whoosh(true);
    }
    const h = a.helper, c = a.center;
    const k = a.phase === 'active' ? clamp(a.t / TWIN_SPIN.dur, 0, 1) : 1;
    const th = Math.PI * (a.dir > 0 ? 1 : 0) + a.dir * Math.PI * 2 * TWIN_SPIN.turns * k;   // (he starts on his side of the middle)
    if (a.phase === 'active') {
      f.x = c.x + Math.cos(th) * TWIN_SPIN.R; f.y = c.y + Math.sin(th) * TWIN_SPIN.R * 0.3; f.vx = f.vy = 0;
      if (h && fighters.includes(h)) {
        h.x = c.x - Math.cos(th) * TWIN_SPIN.R; h.y = c.y - Math.sin(th) * TWIN_SPIN.R * 0.3; h.vx = h.vy = 0;
        f.face = Math.sign(h.x - f.x) || f.face; h.face = -f.face;
        if (Math.random() < dt * 60) { ghosts.push({ fig: figureOf(f), life: 0.12, max: 0.12, color: '#ff2a2a' }); ghosts.push({ fig: figureOf(h), life: 0.12, max: 0.12, color: '#ff2a2a' }); }
      }
      if (Math.random() < dt * 30) burst(c.x, c.y - 55, ['#ff2a2a', '#ffffff'], 2, 0, Math.PI, 300, { grav: 0 });
    } else if (a.phase === 'end' && !a.flung) {                   // let go: flung off the way the spin was going
      a.flung = true; f.vx = -Math.sin(th) * a.dir * 420; f.vy = -120;
      if (h && fighters.includes(h)) { h.vx = -f.vx; h.vy = -120; }
    }
    return false;
  } };
COLBALIAS_MOVES.nair = COLBALIAS_MOVES.twinSpin;
COLBALIAS_MOVES.uair = COLBALIAS_MOVES.cloneSwipe;
COLBALIAS_MOVES.dair = COLBALIAS_MOVES.cloneDive;
COLBALIAS_MOVES.hellSweep = COLBALIAS_MOVES.downGround;        // (his old down J - his CLONES' down J now: they don't blow themselves up any more)
COLBALIAS_MOVES.downGround = COLBALIAS_MOVES.twinAxe;
// (his clone-string hits were tuned for when he was only a boss - 50% harder now that he's a real fighter)
for (const m of [CLONE_STRING.catapultKick, CLONE_STRING.vaultAxe, CLONE_STRING.upKick, CLONE_STRING.headCrushHit, COLBALIAS_MOVES.jab2])
  for (const h of m.hitboxes || []) h.dmg = Math.round(h.dmg * 1.5 * 10) / 10;

// ---------------- COLBALIAS'S THROWS ----------------
//  down    = GERMAN SUPLEX: arms round their waist, he bridges back and drives them head-first into the floor behind
//            him - then FOUR clones pop up round them and they all (him too) stomp them into the ground
//  forward / back = VOLLEYBALL SPIKE: a one-handed shoulder throw that hurls them half the stage away, a clone pops up
//            under them and SETS them up into the air like a volleyball, and he run-jumps up and SPIKES them down
//  up      = chucks them into the sky - the highest throw in the game (but never out the top)
const SUPLEX = { lift: 0.12, arc: 0.24, rise: 0.14, stomps: 10, every: 0.07, stompDmg: 0.6, slamDmg: 2, kick: 0.16 };
function stepSuplexStomp(f, a, dt) {
  const v = a.victim, F = a.face0, T = a.t;
  if (a.released) { f.vx = approach(f.vx, 0, FRICTION * dt); return; }
  v.vx = v.vy = 0; f.vx = 0;
  if (a.gy === undefined) a.gy = f.y;
  const gy = a.gy;
  if (T < SUPLEX.lift) {                                         // 1. arms round their waist, lifting
    const u = easeOut(T / SUPLEX.lift);
    v.x = f.x + F * lerp(40, 22, u); v.y = gy - 30 * u; thrownSpin(a, 0);
    a.pose = pose({ lean: lerp(0.2, -0.3, u), bob: -10, legA: [0.8, 0.9], legB: [-0.6, 0.5], grip: gripOn(f, v) });
    return;
  }
  const t1 = T - SUPLEX.lift;
  if (t1 < SUPLEX.arc) {                                         // 2. bridging back: OVER HIS HEAD
    const u = t1 / SUPLEX.arc, th = Math.PI * easeInOut(u);
    v.x = f.x + F * Math.cos(th) * 30; v.y = gy - 40 - Math.sin(th) * 70; v.drawZ = 0.5;
    thrownSpin(a, -F * th * 1.15);                               // flipped head-first
    a.pose = pose({ lean: lerp(-0.3, -1.25, u), bob: lerp(-10, -26, u), legA: [0.6, 1.0], legB: [-0.4, 0.9], armA: [2.6, 0.2], armB: [2.4, 0.2] });
    return;
  }
  if (!a.slammed) {                                              // ...head-first into the floor behind him
    a.slammed = true; a.vx0 = f.x - F * 52; v.drawZ = 0;
    v.damage += SUPLEX.slamDmg; if (!v.transformed) v.ult = Math.min(ULT_MAX, (v.ult || 0) + SUPLEX.slamDmg);
    painfulSlam(v, a.vx0, gy, 1, false);
  }
  v.x = a.vx0; v.y = gy + 38; thrownSpin(a, F * Math.PI / 2);   // flat on their back
  const t2 = t1 - SUPLEX.arc;
  if (t2 < SUPLEX.rise) {                                        // 3. he springs up out of the bridge, turning to them
    const u = t2 / SUPLEX.rise;
    f.face = -F;
    a.pose = pose({ lean: lerp(-1.0, 0.2, u), bob: lerp(-24, -6, u), legA: [0.7, 0.8], legB: [-0.5, 0.4], armA: [1.4, -1.0], armB: [1.2, -1.0] });
    return;
  }
  if (!a.cloned) {                                               // 4. FOUR clones pop up round them...
    a.cloned = true; a.n = 0; a.t3 = T;
    for (const [dx, fc] of [[-48, 1], [48, -1], [-82, 1], [82, -1]]) {
      const c = spawnStrikeClone(f, 'stomp', v.x + dx, fc);
      c.action.move = { ...CLONE_STRING.stomp, active: SUPLEX.stomps * SUPLEX.every + 0.1 };
    }
    f.x = v.x + F * 20; f.face = -F;
  }
  const t3 = T - a.t3, n = Math.floor(t3 / SUPLEX.every), up = (t3 / SUPLEX.every) % 1 < 0.5;
  const leg = n % 2 ? 'legB' : 'legA';
  a.pose = { ...pose({ lean: 0.35, bob: -6, legA: [0.1, 0.05], legB: [-0.1, 0.05], armA: [1.3, -1.2], armB: [-0.9, -0.9],
                       [leg]: up ? [1.3, 1.9] : [0.35, 0.05] }), raw: true };
  if (n >= a.n && !up && a.n < SUPLEX.stomps) {                  // ...and they ALL stomp away
    a.n++;
    v.damage += SUPLEX.stompDmg; if (!v.transformed) v.ult = Math.min(ULT_MAX, (v.ult || 0) + SUPLEX.stompDmg);
    v.hitFlash = 0.06; v.squash = -0.3; shake = Math.max(shake, 6); hitstop = Math.max(hitstop, 0.025);
    dust(v.x + (Math.random() - 0.5) * 60, gy, 4, 1.2);
    burst(v.x + (Math.random() - 0.5) * 40, gy - 12, ['#ffffff', '#cdb79a', '#ff1a1a'], 5, -Math.PI / 2, 1.2, 260, { grav: 600 });
    sfx.hit(0.55);
  }
  if (a.n >= SUPLEX.stomps && t3 >= SUPLEX.stomps * SUPLEX.every + SUPLEX.kick) {   // 5. his last kick boots them up and away
    v.y = gy;
    a.pose = pose({ lean: -0.3, bob: -4, legA: [1.8, 0.1], legB: [-0.3, 0.3], armA: [-1.0, -0.5], armB: [-0.8, -0.5] });
    finishThrow(f, a, v, THROWS.suplexStomp, -F, v.x, gy - 30, 0.22);
    hellBurst(v.x, gy - 30, 16, 480); shake = Math.max(shake, 12); sfx.hit(1);
  }
}
const VOLLEY = { over: 0.12, fly: 0.36, dist: 480, peak: 170, set: 0.26, setH: 260, run: 0.16, jump: 0.14, spike: 0.1 };
function stepVolleySpike(f, a, dt) {
  const v = a.victim, D = a.face0, T = a.t;
  if (a.released) return;
  v.vx = v.vy = 0; f.vx = 0; f.vy = 0;
  if (a.gy === undefined) { a.gy = f.y; a.x0 = f.x; a.L = { x: f.x + D * VOLLEY.dist, y: f.y - 40 }; }
  const gy = a.gy, L = a.L;
  if (T < VOLLEY.over) {                                         // 1. ONE-HANDED SHOULDER THROW: up over his shoulder...
    const u = easeOut(T / VOLLEY.over);
    v.x = f.x + D * lerp(40, -6, u); v.y = gy - 110 * u; thrownSpin(a, D * Math.PI * 0.9 * u);
    a.pose = pose({ lean: lerp(0.1, -0.2, u), bob: -10, legA: [0.8, 0.8], legB: [-0.6, 0.3], armA: [lerp(1.6, 2.9, u), 0.3], armB: [0.6, -1.5] });
    return;
  }
  const t1 = T - VOLLEY.over;
  if (t1 < VOLLEY.fly) {                                         // ...and HURLED half the stage away
    const u = t1 / VOLLEY.fly;
    if (!a.flung) { a.flung = true; a.from = { x: v.x, y: v.y }; sfx.whoosh(true); shake = Math.max(shake, 8); }
    v.x = lerp(a.from.x, L.x, u); v.y = lerp(a.from.y, L.y, u) - Math.sin(Math.PI * u) * VOLLEY.peak;
    thrownSpin(a, D * (Math.PI * 0.9 + u * Math.PI * 2));
    a.pose = pose({ lean: 0.6, bob: -10, legA: [0.95, 0.7], legB: [-0.8, 0.1], armA: [1.2, 0], armB: [0.4, -1.4] });
    if (Math.random() < dt * 40) ghosts.push({ fig: figureOf(v), life: 0.12, max: 0.12, color: '#ffffff' });
    return;
  }
  const t2 = t1 - VOLLEY.fly, apexY = L.y - VOLLEY.setH;
  if (!a.setter) {                                               // 2. a clone pops up under them: the SET
    const c = spawnStrikeClone(f, 'bump', L.x, -D);
    c.y = L.y + 40; c.vx = c.vy = 0; c.ground = false; a.setter = c;
    v.damage += 1; if (!v.transformed) v.ult = Math.min(ULT_MAX, (v.ult || 0) + 1);
    burst(L.x, L.y - 30, ['#ffffff', '#ffd23f'], 10, -Math.PI / 2, 0.6, 400, { grav: 0 }); sfx.hit(0.6);
  }
  if (a.setter && fighters.includes(a.setter)) { a.setter.x = L.x; a.setter.y = L.y + 40; a.setter.vx = a.setter.vy = 0; }
  const runEnd = VOLLEY.run, jumpEnd = runEnd + VOLLEY.jump;
  const sx = L.x - D * 34;                                       // where he meets them
  if (t2 < VOLLEY.set) {                                         // they float up off the clone's hands...
    const u = easeOut(t2 / VOLLEY.set);
    v.x = L.x; v.y = lerp(L.y, apexY, u); thrownSpin(a, D * Math.PI * 0.4);
  } else { v.x = L.x; v.y = apexY; }
  // 3. ...while he RUNS and JUMPS up to meet them
  if (t2 < runEnd) {
    const u = t2 / runEnd;
    f.x = lerp(a.x0, lerp(a.x0, sx, 0.6), u); f.y = gy; f.face = D;
    const s = Math.sin(T * 28), c = Math.cos(T * 28);
    a.pose = pose({ lean: 0.55, bob: -4, legA: [s * 1.1, 0.4 + Math.max(0, c) * 1.3], legB: [-s * 1.1, 0.4 + Math.max(0, -c) * 1.3], armA: [-1.4, -0.4], armB: [-1.7, -0.3] });
    if (Math.random() < dt * 30) dust(f.x, gy, 2, 1);
    return;
  }
  if (t2 < jumpEnd) {
    const u = easeOut((t2 - runEnd) / VOLLEY.jump);
    if (!a.jumped) { a.jumped = true; a.jx = f.x; dust(f.x, gy, 12, 2); sfx.whoosh(true); }
    f.x = lerp(a.jx, sx, u); f.y = lerp(gy, apexY + 30, u); f.ground = false; f.onPlatform = null;
    a.pose = pose({ lean: -0.3, bob: 0, legA: [0.6, 1.6], legB: [-0.2, 1.2], armA: [3.0, 0.2], armB: [-1.0, -0.4] });   // arm cocked back over his head
    if (Math.random() < dt * 50) ghosts.push({ fig: figureOf(f), life: 0.12, max: 0.12, color: '#ff1a1a' });
    return;
  }
  // 4. THE SPIKE
  const t4 = t2 - jumpEnd, u = clamp(t4 / VOLLEY.spike, 0, 1);
  f.x = sx; f.y = apexY + 30; f.face = D;
  a.pose = pose({ lean: 0.5, bob: 0, legA: [0.9, 1.4], legB: [-0.4, 1.0], armA: [0.9, 0], armB: [-1.0, -0.4] });       // arm whipped down
  const s = (v.onPlatform || null), overStage = L.x > STAGE.x && L.x < STAGE.x + STAGE.w;
  if (!a.spiked) {
    a.spiked = true;
    impactFrame = Math.max(impactFrame, 0.08); impactAt = { x: v.x, y: v.y - 40, ang: Math.PI / 2, all: false, focus: true, invert: true };
    hitstop = Math.max(hitstop, 0.1); shake = Math.max(shake, 16); sfx.hit(1); sfx.clash(true);
    hellBurst(v.x, v.y - 40, 18, 500);
  }
  if (overStage) {                                               // over the stage: driven straight into the floor...
    v.x = L.x + D * 30 * u; v.y = lerp(apexY, STAGE.y, u); thrownSpin(a, D * Math.PI * 0.75);
    if (u >= 1) {
      v.y = STAGE.y; painfulSlam(v, v.x, STAGE.y, 0, true);
      finishThrow(f, a, v, THROWS.volleySpike, D, v.x, STAGE.y - 30, 0.05);
      afterVolley(f);
    }
  } else {                                                       // ...off the stage: SPIKED down toward the pit
    finishThrow(f, a, v, THROWS.volleySpikeAir, D, v.x, v.y - 40, 0.05);
    afterVolley(f);
  }
}
function afterVolley(f) {                                        // he's free in the air - with everything back to get home
  f.vx = 0; f.vy = -250; f.ground = false;
  f.airJumps = AIR_JUMPS; f.upSpecialUsed = false;
}

// ---------------- SHADOW CLONE RUSH (Colbalias, DOWN + ultimate) ----------------
// A shinobi battle. He makes the hand sign and 25 shadow clones POOF in behind him. Then they come at the opponent
// one exchange at a time - running in, leaping in, dropping out of the sky, sliding in low, poofing in BEHIND them,
// two at once from both sides - and every clone gets a real combo in (2-6 hits)... until the opponent ONE-TAPS it
// with a counter of their own (an uppercut, a roundhouse, catching a fist and throwing it over their shoulder, a
// stomp, a knee, a palm strike, a backfist, a spinning kick, or one of their own moves) and the clone is sent flying
// and bursts into smoke. The next clone is already coming in as the last one goes - it flows. The early exchanges
// take their time; the last ones come faster and faster. When the last clone's gone, he INSTANT TRANSMISSIONS
// behind them and dash-punches the back of their head: a launch that's PURELY HORIZONTAL.
const LEGION = { count: 25, summon: 1.55, eyes: 1.0, adv: 190, perHit: 0.42, smallHit: 0.16, wind: 0.32, back: 330, reach: 46,
                 slow: 0.86, fast: 0.48 };     // time scale of the first and last exchanges (a touch quicker)
// the clones' poses
const LP = {
  run: k => pose({ lean: 0.55, bob: -4, legA: [Math.sin(k) * 1.1, 0.6], legB: [-Math.sin(k) * 1.1, 0.6], armA: [-1.4, -0.4], armB: [-1.7, -0.3] }),
  guard: pose({ lean: 0.15, bob: -8, legA: [0.7, 0.6], legB: [-0.6, 0.2], armA: [1.1, -1.6], armB: [0.9, -1.7] }),
  jabA: pose({ lean: 0.3, bob: -6, legA: [0.75, 0.5], legB: [-0.65, 0.2], armA: [1.57, 0.03], armB: [0.7, -1.8] }),
  jabB: pose({ lean: 0.35, bob: -6, legA: [0.75, 0.5], legB: [-0.65, 0.2], armA: [0.7, -1.8], armB: [1.57, 0.03] }),
  straight: pose({ lean: 0.6, bob: -8, legA: [1.0, 0.6], legB: [-1.0, 0.2], armA: [1.6, 0], armB: [-0.8, -0.5] }),
  flyKick: pose({ lean: -0.25, legA: [1.6, 0.05], legB: [-0.3, 1.7], armA: [-1.3, -0.3], armB: [-1.0, -0.4] }),
  tuck: pose({ lean: 0.3, legA: [1.3, 2.3], legB: [1.0, 2.2], armA: [0.8, -1.4], armB: [0.6, -1.4] }),
  roundhouse: pose({ lean: -0.55, legA: [1.95, 0.05], legB: [-0.2, 0.3], armA: [-0.7, -0.5], armB: [0.9, -1.0] }),
  axeUp: pose({ lean: -0.1, legA: [2.9, 0.05], legB: [-0.3, 0.6], armA: [-1.6, -0.2], armB: [1.6, -0.2] }),
  axe: pose({ lean: 0.35, bob: -6, legA: [1.0, 0.05], legB: [-0.5, 0.4], armA: [-1.2, -0.3], armB: [1.2, -0.3] }),
  slide: pose({ lean: -0.7, bob: -32, legA: [1.5, 0.05], legB: [0.4, 1.6], armA: [-1.2, -0.3], armB: [-0.9, -0.2] }),
  sweep: pose({ lean: 0.6, bob: -30, legA: [1.45, 0.05], legB: [-0.6, 1.9], armA: [0.2, 0], armB: [-0.4, 0] }),
  knee: pose({ lean: 0.25, bob: -4, legA: [1.7, 2.3], legB: [-0.3, 0.2], armA: [1.3, -0.9], armB: [1.2, -0.9] }),
  elbow: pose({ lean: 0.5, bob: -6, legA: [0.9, 0.5], legB: [-0.8, 0.2], armA: [1.4, -2.3], armB: [0.5, -1.6] }),
  hurt: pose({ lean: -0.6, legA: [0.6, 0.4], legB: [-0.5, 0.7], armA: [-2.2, 0.3], armB: [2.4, 0.2] }),
  flat: pose({ lean: 0, legA: [0.15, 0.1], legB: [-0.15, 0.2], armA: [-2.6, 0.2], armB: [2.6, -0.2] }),
  // (more martial arts, so every clone fights its own way)
  hook: pose({ lean: 0.35, bob: -6, legA: [0.8, 0.5], legB: [-0.7, 0.2], armA: [1.2, -1.4], armB: [0.6, -1.8] }),
  upper: pose({ lean: -0.15, bob: -2, legA: [0.4, 0.2], legB: [-0.5, 0.2], armA: [2.9, 0.1], armB: [0.6, -1.6] }),
  sideKick: pose({ lean: -0.6, bob: -2, legA: [1.62, 0.04], legB: [-0.25, 0.25], armA: [-0.9, -0.6], armB: [0.8, -1.3] }),
  spinHeel: pose({ lean: -0.4, legA: [2.1, 0.05], legB: [-0.3, 0.3], armA: [-1.8, 0], armB: [1.6, -0.3], spin: 0.35 }),
  flyKnee: pose({ lean: 0.2, legA: [1.6, 2.4], legB: [-0.4, 1.2], armA: [1.6, -1.2], armB: [1.4, -1.2] }),
  dropkick: pose({ lean: -1.0, legA: [1.7, 0.05], legB: [1.5, 0.05], armA: [-2.0, 0.2], armB: [-1.7, 0.2] }),
  hammer: pose({ lean: 0.45, bob: -8, legA: [0.9, 0.6], legB: [-0.7, 0.2], armA: [0.9, 0.05], armB: [0.85, 0.05] }),
  hammerUp: pose({ lean: -0.2, bob: -2, legA: [0.6, 0.4], legB: [-0.5, 0.2], armA: [3.0, 0.1], armB: [2.9, 0.1] }),
  tackle: pose({ lean: 0.95, bob: -14, legA: [1.0, 0.7], legB: [-1.2, 0.3], armA: [0.8, -0.9], armB: [0.6, -1.0] }),
  crescent: pose({ lean: -0.3, legA: [2.6, 0.05], legB: [-0.2, 0.2], armA: [-1.4, -0.3], armB: [1.4, -0.4] }),
  elbowDrop: pose({ lean: 0.6, legA: [0.8, 1.6], legB: [0.3, 1.3], armA: [0.2, -2.5], armB: [1.0, -1.4] }),
  twinPalm: pose({ lean: 0.55, bob: -10, legA: [1.0, 0.6], legB: [-0.9, 0.2], armA: [1.55, 0.02], armB: [1.6, 0.02] }),
  risingKnee: pose({ lean: -0.2, legA: [2.0, 2.4], legB: [-0.3, 0.6], armA: [2.2, -0.6], armB: [2.0, -0.6] }),
  diveKick: pose({ lean: 0.5, legA: [0.9, 0.05], legB: [0.1, 1.6], armA: [-1.0, -0.3], armB: [-0.8, -0.3] }),
  scissor: pose({ lean: -0.5, legA: [2.2, 0.05], legB: [0.5, 0.1], armA: [-1.3, -0.3], armB: [-1.1, -0.3] }),
  shoulder: pose({ lean: 0.75, bob: -10, legA: [1.0, 0.6], legB: [-1.0, 0.3], armA: [0.2, -1.2], armB: [-0.4, -0.6] }),
  lowKick: pose({ lean: -0.2, bob: -6, legA: [1.15, 0.05], legB: [-0.3, 0.4], armA: [1.0, -1.5], armB: [0.8, -1.6] }),
  chop: pose({ lean: 0.4, bob: -8, legA: [0.8, 0.5], legB: [-0.7, 0.2], armA: [1.1, -0.25], armB: [0.6, -1.7] }),
};
// the opponent's poses: guard, getting hit, and the counters (wind -> strike)
const LV = {
  guard: pose({ lean: 0.05, bob: -6, legA: [0.6, 0.5], legB: [-0.5, 0.2], armA: [1.0, -1.5], armB: [0.9, -1.6] }),
  hurtA: pose({ lean: -0.35, bob: -4, legA: [0.5, 0.3], legB: [-0.6, 0.2], armA: [-0.5, -0.4], armB: [0.4, -0.6] }),
  hurtB: pose({ lean: -0.2, bob: -10, legA: [0.6, 0.6], legB: [-0.5, 0.3], armA: [0.3, -0.9], armB: [-0.4, -0.3] }),
  upWind: pose({ lean: 0.3, bob: -24, legA: [0.9, 1.3], legB: [-0.5, 0.6], armA: [0.2, -1.3], armB: [0.8, -1.6] }),
  uppercut: pose({ lean: -0.2, bob: 0, legA: [0.2, 0.1], legB: [-0.45, 0.2], armA: [3.0, 0.05], armB: [0.5, -1.5] }),
  rhWind: pose({ lean: 0.25, bob: -6, legA: [0.4, 1.1], legB: [-0.3, 0.2], armA: [0.8, -1.4], armB: [1.0, -1.2] }),
  roundhouse: pose({ lean: -0.55, legA: [1.95, 0.05], legB: [-0.2, 0.3], armA: [-0.7, -0.5], armB: [0.9, -1.0] }),
  catch: pose({ lean: 0.15, bob: -6, legA: [0.7, 0.5], legB: [-0.6, 0.2], armA: [1.5, -0.2], armB: [1.3, -0.5] }),
  overThrow: pose({ lean: -0.45, bob: -10, legA: [0.8, 0.7], legB: [-0.7, 0.3], armA: [3.0, -0.5], armB: [2.8, -0.6] }),
  stompWind: pose({ lean: -0.15, bob: 0, legA: [1.6, 1.8], legB: [-0.2, 0.1], armA: [-0.8, -0.6], armB: [1.0, -1.2] }),
  stomp: pose({ lean: 0.4, bob: -14, legA: [0.75, 0.05], legB: [-0.6, 0.6], armA: [-1.2, -0.4], armB: [1.3, -0.8] }),
  kneeWind: pose({ lean: 0.2, bob: -4, legA: [0.5, 0.4], legB: [-0.4, 0.2], armA: [1.5, -0.5], armB: [1.4, -0.5] }),
  knee: pose({ lean: 0.15, bob: -2, legA: [1.6, 2.4], legB: [-0.3, 0.1], armA: [1.2, -1.1], armB: [1.1, -1.1] }),
  palmWind: pose({ lean: -0.25, bob: -10, legA: [0.8, 0.8], legB: [-0.6, 0.3], armA: [-0.7, -0.6], armB: [0.9, -1.5] }),
  palm: pose({ lean: 0.65, bob: -10, legA: [1.0, 0.6], legB: [-1.0, 0.2], armA: [1.6, 0], armB: [-0.9, -0.4] }),
  bfWind: pose({ lean: 0.2, bob: -6, legA: [0.6, 0.5], legB: [-0.5, 0.2], armA: [1.3, -2.4], armB: [0.8, -1.5] }),
  backfist: pose({ lean: 0.05, bob: -6, legA: [0.6, 0.5], legB: [-0.5, 0.2], armA: [1.7, -0.1], armB: [-0.6, -0.5] }),
  hbWind: pose({ lean: -0.55, bob: -4, legA: [0.5, 0.4], legB: [-0.5, 0.3], armA: [1.4, -0.4], armB: [1.3, -0.4] }),
  headbutt: pose({ lean: 0.85, bob: -8, legA: [0.9, 0.6], legB: [-0.9, 0.2], armA: [1.2, -0.6], armB: [1.1, -0.6] }),
  spinWind: pose({ lean: 0.3, bob: -14, legA: [0.8, 1.2], legB: [-0.6, 0.4], armA: [-1.5, -0.3], armB: [1.5, -0.3] }),
  spinKick: pose({ lean: -0.5, bob: -4, legA: [1.6, 0.05], legB: [-0.2, 0.3], armA: [-1.8, 0], armB: [1.8, 0] }),
  liftHigh: pose({ lean: -0.15, bob: -2, legA: [0.5, 0.3], legB: [-0.5, 0.3], armA: [3.0, 0.3], armB: [2.9, 0.3] }),   // hoisted overhead...
  slamDown: pose({ lean: 0.6, bob: -26, legA: [1.0, 1.2], legB: [-0.8, 0.6], armA: [1.0, 0.1], armB: [0.9, 0.1] }),    // ...and DRIVEN into the floor
  bridge: pose({ lean: -1.2, bob: -18, legA: [0.8, 1.0], legB: [-0.3, 1.2], armA: [3.4, 0.2], armB: [3.3, 0.2] }),     // suplex bridge
  quakeWind: pose({ lean: -0.25, bob: -2, legA: [0.9, 1.4], legB: [-0.4, 1.0], armA: [3.0, 0.2], armB: [2.9, 0.2] }),   // up off the floor, both fists overhead...
  quake: pose({ lean: 0.75, bob: -34, legA: [1.2, 1.4], legB: [-0.9, 0.5], armA: [1.2, 0.05], armB: [1.1, 0.05] }),      // ...and SMASHED into the ground
  burstWind: pose({ lean: 0.35, bob: -18, legA: [0.8, 1.0], legB: [-0.6, 0.5], armA: [1.4, -2.6], armB: [1.3, -2.6] }), // arms crossed, power building...
  burst: pose({ lean: -0.35, bob: -4, legA: [0.75, 0.2], legB: [-0.75, 0.2], armA: [2.2, 0.1], armB: [-2.2, 0.1] }),     // ...and it BLOWS OUT of them
  tumble: pose({ lean: -1.1, legA: [0.9, 0.8], legB: [0.3, 1.2], armA: [-2.4, 0.3], armB: [2.6, 0.2] }),                 // juggled in the air
};
// how each clone attacks: its entrance, its hits ([time, pose] - time in seconds at the normal pace), how long it
// takes, and the counters the opponent answers it with
const LEGION_ATTACKS = {
  rush:    { app: 'run',    side: -1, appT: 0.22, hits: [[0, 'jabA'], [0.11, 'jabB'], [0.24, 'straight']], ta: 0.38, ctr: ['catchThrow', 'uppercut', 'knee', 'own', 'palm'] },
  flyKick: { app: 'leap',   side: -1, appT: 0.3,  hits: [[0, 'flyKick'], [0.2, 'roundhouse']], ta: 0.36, ctr: ['roundhouse', 'own', 'headbutt', 'palm'] },
  behind:  { app: 'poof',   side: 1,  appT: 0.14, hits: [[0, 'elbow'], [0.14, 'straight']], ta: 0.3, ctr: ['backfist', 'roundhouse', 'headbutt'] },
  slide:   { app: 'slide',  side: -1, appT: 0.2,  hits: [[0, 'sweep'], [0.17, 'knee']], ta: 0.32, ctr: ['stomp', 'knee'] },
  drop:    { app: 'drop',   side: -1, appT: 0.26, hits: [[0, 'axe'], [0.16, 'jabB']], ta: 0.3, ctr: ['uppercut', 'catchThrow'] },
  flurry:  { app: 'run',    side: -1, appT: 0.2,  hits: [[0, 'jabA'], [0.06, 'jabB'], [0.12, 'jabA'], [0.18, 'jabB'], [0.24, 'jabA'], [0.32, 'straight']], ta: 0.42, small: true, ctr: ['palm', 'catchThrow', 'own'] },
  pincer:  { app: 'pincer', side: -1, appT: 0.22, hits: [[0, 'jabA'], [0.15, 'roundhouse']], ta: 0.34, ctr: ['spinKick'], pair: true },
};
const LEGION_ORDER = ['rush', 'flyKick', 'behind', 'slide', 'drop', 'flurry', 'rush', 'pincer', 'behind', 'flyKick', 'slide', 'drop'];
// THE 25 CLONES - every one comes in its own way and fights its own way (side -1 = from his side, 1 = from BEHIND them).
// app: run / leap / poof / slide / drop / dive (diagonal from high up) / vault (flips over their head, lands behind) /
//      meteor (steep, tumbling, out of the sky) / sky (a huge arc off the horde, over the top, down on them) /
//      rise (erupts out of the ground) / spin (tornados in) / cartwheel
const LEGION_SEQ = [
  { app: 'run',       side: -1, appT: 0.24, hits: [[0, 'jabA'], [0.11, 'jabB'], [0.24, 'straight']], ta: 0.38 },
  { app: 'leap',      side: 1,  appT: 0.3,  hits: [[0, 'flyKick'], [0.2, 'roundhouse']], ta: 0.36, air: [[0, 0], [0.06, 45], [0.2, 10], [0.26, 0]] },
  { app: 'poof',      side: 1,  appT: 0.14, hits: [[0, 'elbow'], [0.14, 'straight']], ta: 0.3 },
  { app: 'slide',     side: -1, appT: 0.2,  hits: [[0, 'sweep'], [0.17, 'knee']], ta: 0.32, air: [[0, 0], [0.06, 55], [0.17, 75], [0.3, 0]] },
  { app: 'pincer',    side: -1, appT: 0.22, hits: [[0, 'jabA'], [0.15, 'roundhouse']], ta: 0.34, pair: true },
  { app: 'meteor',    side: -1, appT: 0.3,  hits: [[0, 'axe'], [0.16, 'jabB']], ta: 0.3 },
  { app: 'vault',     side: 1,  appT: 0.3,  hits: [[0, 'spinHeel'], [0.18, 'hook']], ta: 0.34 },
  // TAG TEAM: one erupts out of the floor and uppercuts them sky-high, the next drops out of the sky and AXE-KICKS them
  // back into the ground - and they come up out of the crater with a GROUND SMASH that blows away them and the two running in
  { app: 'rise', side: -1, appT: 0.2, ta: 0.46, ctr: 'quake', hits: [[0, 'upper'], [0.12, 'risingKnee'], [0.3, 'axe']],
    air: [[0, 0], [0.16, 175], [0.28, 195], [0.36, 0]],
    gang: [{ side: -1, app: 'rise', follow: true }, { side: 1, app: 'drop', late: 0.24, pose: 'axe', follow: true },
           { side: 1, app: 'runFar', dist: 2.6, idle: true }, { side: -1, app: 'run', dist: 2.3, idle: true }] },
  { app: 'run',       side: 1,  appT: 0.2,  hits: [[0, 'jabA'], [0.06, 'jabB'], [0.12, 'jabA'], [0.18, 'jabB'], [0.24, 'jabA'], [0.32, 'straight']], ta: 0.42, small: true },
  { app: 'dive',      side: 1,  appT: 0.28, hits: [[0, 'diveKick'], [0.18, 'lowKick'], [0.3, 'sideKick']], ta: 0.42 },
  { app: 'spin',      side: 1,  appT: 0.3,  hits: [[0, 'roundhouse'], [0.12, 'spinHeel'], [0.24, 'crescent']], ta: 0.38 },
  // THREE AT ONCE from both sides - one spinning kick sends all three flying
  { app: 'run', side: -1, appT: 0.24, ta: 0.44, ctr: 'spinKick', hits: [[0, 'jabA'], [0.1, 'hook'], [0.2, 'sideKick'], [0.32, 'roundhouse']],
    gang: [{ side: -1, app: 'run' }, { side: 1, app: 'poof' }, { side: 1, app: 'meteor', dist: 1.7 }] },
  { app: 'cartwheel', side: 1,  appT: 0.3,  hits: [[0, 'scissor'], [0.2, 'dropkick']], ta: 0.34 },
  { app: 'meteor',    side: 1,  appT: 0.3,  hits: [[0, 'elbowDrop'], [0.18, 'hammer']], ta: 0.32 },
  { app: 'run',       side: -1, appT: 0.2,  hits: [[0, 'tackle'], [0.16, 'knee'], [0.28, 'upper']], ta: 0.4, air: [[0, 0], [0.28, 0], [0.33, 80], [0.4, 0]] },
  // TAG TEAM 2: a sweep pops them up, a knee carries them higher, and one dropping in from behind DROPKICKS them down
  { app: 'slide', side: -1, appT: 0.2, ta: 0.42, hits: [[0, 'sweep'], [0.1, 'risingKnee'], [0.27, 'dropkick']],
    air: [[0, 0], [0.08, 90], [0.2, 160], [0.27, 150], [0.33, 0]],
    gang: [{ side: -1, app: 'slide', follow: true }, { side: 1, app: 'drop', late: 0.22, pose: 'dropkick', follow: true },
           { side: 1, app: 'runFar', dist: 2.4, idle: true }] },
  { app: 'sky',       side: 1,  appT: 0.36, hits: [[0, 'hammerUp'], [0.12, 'hammer']], ta: 0.3 },
  { app: 'leap',      side: -1, appT: 0.26, hits: [[0, 'flyKnee'], [0.16, 'elbow'], [0.28, 'twinPalm']], ta: 0.38 },
  // SURROUNDED: four of them pile on from every side, a long flurry... until it BLOWS OUT of them - an aura burst that throws
  // all of them (and the two coming in) across the stage
  { app: 'run', side: -1, appT: 0.24, ta: 0.62, ctr: 'burst', small: true,
    hits: [[0, 'jabA'], [0.07, 'jabB'], [0.14, 'hook'], [0.21, 'sideKick'], [0.28, 'jabA'], [0.35, 'upper'], [0.42, 'roundhouse'], [0.5, 'straight']],
    gang: [{ side: -1, app: 'run' }, { side: 1, app: 'poof' }, { side: -1, app: 'sky', dist: 1.7 }, { side: 1, app: 'meteor', dist: 1.7 },
           { side: -1, app: 'run', dist: 2.6, idle: true }, { side: 1, app: 'runFar', dist: 2.7, idle: true }] },
  { app: 'rise',      side: 1,  appT: 0.18, hits: [[0, 'risingKnee'], [0.14, 'hook'], [0.26, 'upper']], ta: 0.36, air: [[0, 0], [0.04, 60], [0.14, 30], [0.26, 90], [0.36, 0]] },
  { app: 'meteor',    side: -1, appT: 0.28, hits: [[0, 'spinHeel'], [0.14, 'sideKick']], ta: 0.3 },
  { app: 'dive', side: -1, appT: 0.26, ta: 0.4, ctr: 'spinKick', hits: [[0, 'diveKick'], [0.12, 'lowKick'], [0.22, 'scissor'], [0.32, 'twinPalm']],
    gang: [{ side: -1, app: 'dive' }, { side: 1, app: 'cartwheel' }, { side: -1, app: 'sky', dist: 1.7 }, { side: 1, app: 'meteor', dist: 1.5 }] },
  { app: 'poof',      side: -1, appT: 0.1,  hits: [[0, 'sideKick'], [0.12, 'crescent']], ta: 0.26 },
  { app: 'drop',      side: 1,  appT: 0.22, hits: [[0, 'axe'], [0.12, 'dropkick']], ta: 0.28 },
  // THE DOGPILE: everyone left piles on at once... and gets SMASHED off them - the whole crater blows up
  { app: 'run', side: -1, appT: 0.26, ta: 0.66, ctr: 'quake', big: true,
    hits: [[0, 'jabA'], [0.06, 'hook'], [0.12, 'sideKick'], [0.18, 'upper'], [0.26, 'roundhouse'], [0.34, 'elbow'], [0.42, 'twinPalm'], [0.52, 'dropkick']],
    air: [[0, 0], [0.18, 0], [0.22, 70], [0.42, 90], [0.52, 120], [0.58, 0]],
    gang: [{ side: -1, app: 'run', follow: true }, { side: 1, app: 'poof', follow: true }, { side: -1, app: 'drop', dist: 1.5 }, { side: 1, app: 'dive', dist: 1.5 },
           { side: -1, app: 'leap', dist: 2 }, { side: 1, app: 'runFar', dist: 2.6, idle: true }, { side: -1, app: 'run', dist: 2.8, idle: true }] },
];
// EVERY ENEMY ANSWERS WITH THEIR OWN KIT: each clone gets a different counter from the last, built out of the opponent's
// real moves (their weapon, their grapples, their kicks, their ki...) - [move key, how the clone goes flying, effect].
//  fly: up / far / mid / slide / flat (stomped into the floor) / arc (thrown over their shoulder) / suplex / bomb (powerbomb)
//  fx: slash / fire / ki / kick / slam / grab / hell
const LEGION_KITS = {
  COLBY:     [['neutralRanged', 'far', 'slash'], ['jab3', 'mid', 'kick'], ['scythe3', 'up', 'slash'], ['downGround', 'flat', 'kick'], ['upRanged', 'up', 'slash'],
              ['bair', 'far', 'kick'], ['scythe2', 'arc', 'slash'], ['upGround', 'up', 'kick'], ['downRanged', 'mid', 'slash'], ['fairR', 'far', 'slash'], ['uair', 'up', 'kick']],
  COLTEN:    [['neutralRanged', 'far', 'slash'], ['sideGround', 'mid', 'slash'], ['jab3', 'flat', 'slash'], ['upGround', 'up', 'slash'], ['runAttack', 'slide', 'kick'],
              ['dashAttack', 'far', 'slash'], ['downRanged', 'mid', 'slam'], ['jab2', 'up', 'slash'], ['sideRanged', 'slide', 'slash'], ['fair', 'flat', 'slash']],
  SEVON:     [['jab', 'mid', 'fire'], ['sideGround', 'far', 'fire'], ['upGround', 'up', 'fire'], ['downGround', 'flat', 'fire'], ['dashAttack', 'far', 'fire'],
              ['jab3', 'mid', 'fire'], ['unknowingFire', 'slide', 'fire'], ['jab2', 'up', 'fire'], ['nair', 'mid', 'fire'], ['blazingUniverse', 'flat', 'fire']],
  AIDEN:     [['@suplex', 'suplex', 'grab'], ['neutralRanged', 'far', 'slam'], ['jab3', 'mid', 'slam'], ['@powerbomb', 'bomb', 'grab'], ['sideGround', 'far', 'kick'],
              ['upRanged', 'up', 'slam'], ['@throw', 'arc', 'grab'], ['roundhouse', 'mid', 'kick'], ['jab4', 'slide', 'slam'], ['fair', 'up', 'kick'], ['turnbuckle', 'flat', 'slam']],
  LANCE:     [['kick1', 'mid', 'kick'], ['jab4', 'slide', 'ki'], ['highKick', 'up', 'kick'], ['kick2', 'far', 'kick'], ['dashAttack', 'far', 'kick'],
              ['uair', 'up', 'ki'], ['counter', 'mid', 'ki'], ['dair', 'flat', 'kick'], ['jab2', 'mid', 'kick'], ['upRanged', 'up', 'kick'], ['bair', 'far', 'ki']],
  get LANCEJR() { return this.LANCE; },
  STICKMAN:  [['jab', 'mid', 'kick'], ['sideGround', 'far', 'kick'], ['upGround', 'up', 'kick'], ['downGround', 'flat', 'slam'], ['nair', 'mid', 'kick'],
              ['fair', 'far', 'kick'], ['counter', 'slide', 'ki'], ['uair', 'up', 'kick'], ['@throw', 'arc', 'grab']],
  COLBALIAS: [['hellCross', 'far', 'hell'], ['hookKick', 'mid', 'kick'], ['upGround', 'up', 'hell'], ['bair', 'far', 'kick'], ['dashAttack', 'slide', 'kick'],
              ['fair', 'mid', 'hell'], ['hellFlurry', 'up', 'hell'], ['@throw', 'arc', 'grab'], ['counter', 'slide', 'hell']],
};
const LEGION_FLY = { up: { launch: [250, -1150], spin: 15 }, far: { launch: [1400, -260], spin: 11 }, mid: { launch: [900, -620], spin: 9 },
                     slide: { launch: [1600, 0], slide: true }, flat: { flat: true }, arc: { arc: true }, suplex: { arc: true, behind: true }, bomb: { flat: true, lift: true } };
// a counter, resolved from their kit: { windPose, strikePose, wT, sT, + how it flies, fx }
function legionKitCounter(U, n) {
  const v = U.target, kit = LEGION_KITS[v.char];
  if (!kit || (v.noScythe && (v.char === 'COLBY' || v.char === 'COLTEN'))) return null;   // (bare-handed Colby / Colten: the martial-arts set)
  const usable = kit.filter(([k]) => k[0] === '@' || (v.moveset[k] && v.moveset[k].strike));
  if (!usable.length) return null;
  let i = (n * 7 + 3) % usable.length;
  if (usable.length > 1 && usable[i][0] === U.lastKit) i = (i + 1) % usable.length;      // (never the same answer twice in a row)
  const [key, fly, fx] = usable[i]; U.lastKit = key;
  let windPose, strikePose;
  if (key === '@suplex')         { windPose = LV.catch; strikePose = LV.bridge; }
  else if (key === '@powerbomb') { windPose = LV.liftHigh; strikePose = LV.slamDown; }
  else if (key === '@throw')     { windPose = LV.catch; strikePose = LV.overThrow; }
  else { const m = v.moveset[key]; windPose = m.wind || LV.guard; strikePose = m.strike2 || m.strike; }
  const grab = key[0] === '@';
  return { windPose, strikePose, wT: grab ? 0.14 : 0.09, sT: grab ? 0.24 : 0.18, fx, key, ...LEGION_FLY[fly] };
}
// the counters: wind-up, the strike, how long each takes, and what happens to the clone
//  launch = [speed away from them, speed up]; arc = thrown over their shoulder; flat = stomped into the floor
const LEGION_COUNTERS = {
  uppercut:   { wind: 'upWind', strike: 'uppercut', wT: 0.09, sT: 0.18, launch: [220, -1150], spin: 15 },
  roundhouse: { wind: 'rhWind', strike: 'roundhouse', wT: 0.08, sT: 0.18, launch: [1350, -220], spin: 11 },
  catchThrow: { wind: 'catch', strike: 'overThrow', wT: 0.12, sT: 0.22, arc: true },
  stomp:      { wind: 'stompWind', strike: 'stomp', wT: 0.1, sT: 0.18, flat: true },
  knee:       { wind: 'kneeWind', strike: 'knee', wT: 0.1, sT: 0.16, launch: [380, -760], spin: 8 },
  palm:       { wind: 'palmWind', strike: 'palm', wT: 0.09, sT: 0.18, launch: [1600, 0], slide: true },
  backfist:   { wind: 'bfWind', strike: 'backfist', wT: 0.07, sT: 0.16, launch: [950, -180], spin: 9 },
  headbutt:   { wind: 'hbWind', strike: 'headbutt', wT: 0.1, sT: 0.16, launch: [760, -320], spin: 7 },
  spinKick:   { wind: 'spinWind', strike: 'spinKick', wT: 0.09, sT: 0.2, launch: [1250, -380], spin: 12 },
  own:        { wind: 'guard', strike: null, wT: 0.08, sT: 0.18, launch: [1050, -520], spin: 12 },   // (one of THEIR moves)
  quake:      { wind: 'quakeWind', strike: 'quake', wT: 0.17, sT: 0.32, launch: [820, -980], spin: 14, hop: true, fx: 'quake' },   // GROUND SMASH
  burst:      { wind: 'burstWind', strike: 'burst', wT: 0.34, sT: 0.36, launch: [1500, -520], spin: 16, fx: 'burst' },            // AURA BURST
};
// (a piecewise-linear key track: [[time, value], ...])
const keyLerp = (K, t) => { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t <= K[i][0]) return lerp(K[i - 1][1], K[i][1], (t - K[i - 1][0]) / Math.max(1e-6, K[i][0] - K[i - 1][0])); return K[K.length - 1][1]; };
const legionPoof = (x, y) => burst(x, y - 50, ['#6e6e78', '#b4b4bb', '#3a0000', '#d8d8de'], 16, 0, Math.PI, 340, { grav: -80 });
// the flavour of THEIR counter: a weapon's slash, Sevon's flames, Lance's ki, Captain Heel's slams, Colbalias's hellfire
function legionCounterFx(U, E, x, y) {
  const v = U.target, fx = E.C.fx;
  if (fx === 'slash') { slashLine(x, y, Math.random() * Math.PI, 170 + Math.random() * 60, 0.18); slashLine(x, y, Math.random() * Math.PI, 120, 0.14); sfx.cut(0.8); }
  else if (fx === 'fire') { burst(x, y, SEVON_FIRE, 34, 0, Math.PI, 620, { grav: -300 }); ring(x, y); sfx.cut(0.6); }
  else if (fx === 'ki') { const col = kiColor(v); burst(x, y, [col, '#ffffff'], 30, 0, Math.PI, 700, { grav: 0 }); ring(x, y); sfx.blast && sfx.blast(); }
  else if (fx === 'slam' || fx === 'grab') { dust(x, U.baseY, 18, 2.4); shake = Math.max(shake, 14); sfx.slam(); }
  else if (fx === 'hell') { hellBurst(x, y, 16, 520); }
  else if (fx === 'quake' || fx === 'burst') { burst(x, y, ['#ffffff', '#ffd23f'], 10, 0, Math.PI, 600, { grav: 0 }); }   // (the big blast itself: see legionBigCounter)
  else { particles.push({ x, y, vx: 0, vy: 0, life: 0.14, max: 0.14, r: 26, type: 'impact', rot: Math.random() * Math.PI }); }
}
function legionBigCounter(U, E) {
  const v = U.target, x = v.x, y = U.baseY, col = kiColor(v) || '#ffd23f';
  if (E.C.fx === 'quake') {                                      // fists into the floor: a CRATER, rubble everywhere
    cracks.push({ x, y, life: 3, max: 3, seed: x + E.n, size: E.A.big ? 1.6 : 1.2 });
    dust(x, y, E.A.big ? 46 : 32, 3.4);
    for (let k = 0; k < 18; k++) particles.push({ x: x + (Math.random() - 0.5) * 120, y: y - 4, vx: (Math.random() - 0.5) * 900, vy: -300 - Math.random() * 700, life: 0.9, max: 0.9, size: 3 + Math.random() * 6, color: Math.random() < 0.5 ? '#5a4a3a' : '#8a7a66', type: 'bit', grav: 2200 });
    auraWaves.push({ x, y: y - 10, t: 0, dur: 0.4, max: E.A.big ? 330 : 240, color: '#ffffff' });
    shake = Math.max(shake, E.A.big ? 30 : 24); sfx.slam(); if (sfx.huge) sfx.huge();
  } else {                                                       // the AURA BLOWS OUT: a dome of their power
    for (let k = 0; k < 3; k++) auraWaves.push({ x, y: y - 55, t: -k * 0.07, dur: 0.5, max: 300 + k * 60, color: k === 1 ? '#ffffff' : col });
    burst(x, y - 55, [col, '#ffffff'], 60, 0, Math.PI, 1000, { grav: 0 }); ring(x, y - 55);
    shake = Math.max(shake, 26); if (sfx.huge) sfx.huge(); else sfx.slam();
  }
  impactFrame = Math.max(impactFrame, 0.1); impactAt = { x, y: y - 60, ang: 0, all: true, focus: true };
  hitstop = Math.max(hitstop, 0.14);
  const n = E.clones.length;
  painTexts.push({ x, y: y - 180, t: 0.9, max: 0.9, text: 'x' + n + '!', big: true });
}
// THE SWARM: every clone poofs in at its OWN spot all round them - stood on the floor on both sides, and hanging in a
// ring in the air above - and STAYS there till it's that clone's turn, then goes in from there. (Spots are kept as
// offsets from where the fight is - ax along U.dir, so a raid's other fights get the same swarm, turned their way.)
const SWARM_AIR = ['meteor', 'sky', 'drop', 'dive', 'leap', 'vault'];
function legionSwarm(U) {
  const u = U.user, d = U.dir, all = [];
  LEGION_SEQ.forEach((A, n) => {
    const cl = A.gang ? A.gang.map(g => ({ ...g })) : A.pair ? [{ side: -1, app: 'run' }, { side: 1, app: 'poof' }] : [{ side: A.side, app: A.app }];
    if (u.arcadeBoss && ARCADE_BOSS.clones && !A.pair && !A.gang) cl.push({ side: -cl[0].side, app: 'poof' });
    cl.forEach((c, i) => all.push({ n, i, side: c.side, air: c.late !== undefined || SWARM_AIR.includes(c.app) || (c.app === 'poof' && hash(n * 7.1 + i) < 0.5), dist: c.dist || 1 }));
  });
  const S0 = U.surf, L = S0 ? S0.x + 24 : -Infinity, R = S0 ? S0.x + S0.w - 24 : Infinity;
  for (const side of [-1, 1]) for (const air of [false, true]) {
    const g = all.filter(q => q.side === side && q.air === air), m = g.length;
    const order = g.map((q, k) => [hash(k * 3.7 + side * 11 + (air ? 5 : 0)), q]).sort((a, b) => a[0] - b[0]).map(z => z[1]);   // (who's where: shuffled, so they go in from all over)
    order.forEach((q, k) => {
      const f = m > 1 ? k / (m - 1) : 0.5, j = hash(q.n * 5.3 + q.i * 1.7);
      if (air) {                                                 // a ring above: from straight overhead out to low diagonals
        const j2 = hash(q.n * 2.9 + q.i * 4.3 + 7), phi = 0.1 + f * 1.3 + (j2 - 0.5) * 0.3, Rr = 200 + 250 * ((j + k * 0.618) % 1);   // (scattered: all heights, all angles - not a tidy arch)
        q.ax = side * Math.sin(phi) * Rr; q.dy = -(40 + Math.cos(phi) * Rr);
      } else { q.ax = side * (130 + f * 430 + (j - 0.5) * 40); q.dy = 0; }
      const wx = U.baseX + q.ax * d;
      if (!air && (wx < L || wx > R)) { q.air = true; q.dy = -(150 + 160 * j); q.ax = side * (120 + 180 * j); }   // (no floor there: it hangs in the air instead)
    });
  }
  const ring = all.slice().sort((a, b) => Math.atan2(a.dy, a.ax) - Math.atan2(b.dy, b.ax));   // (they poof in sweeping round the circle)
  ring.forEach((q, k) => q.at = 0.3 + 0.55 * k / Math.max(1, ring.length - 1));
  U.swarm = all; U.slotOf = {}; U.travel = [];
  for (const q of all) (U.slotOf[q.n] || (U.slotOf[q.n] = []))[q.i] = q;
  for (const n in U.slotOf) {                                    // (a long way to come: a touch longer to get there)
    let far = 0;
    for (const q of U.slotOf[n]) far = Math.max(far, Math.hypot(q.ax - q.side * LEGION.reach * q.dist, q.dy));
    U.travel[n] = clamp(far / 330, 1, 1.7);
  }
}
const swarmXY = (U, q) => ({ x: U.baseX + q.ax * U.dir, y: U.baseY + q.dy });
function legionNewExchange(U) {
  const n = U.spent++, p = n / Math.max(1, LEGION.count - 1);
  const A = LEGION_SEQ[Math.min(n, LEGION_SEQ.length - 1)], kind = A.app;   // (clone n's own attack)
  const GEN = ['catchThrow', 'uppercut', 'roundhouse', 'knee', 'palm', 'backfist', 'headbutt', 'stomp', 'own', 'spinKick'];
  let ci = (n * 3 + 1) % GEN.length;
  if (GEN[ci] === U.lastCtr) ci = (ci + 1) % GEN.length;
  const ctrName = A.ctr || (A.pair ? 'spinKick' : GEN[ci]); U.lastCtr = ctrName;
  const s = lerp(LEGION.slow, LEGION.fast, Math.pow(p, 0.8));
  const ownList = ['sideGround', 'upGround', 'jab', 'downGround', 'dashAttack'].map(k => U.target.moveset[k] && U.target.moveset[k].strike).filter(Boolean);
  // their answer: from THEIR kit if they have one (weapon / grapple / kicks / ki), otherwise the martial-arts set
  const kitC = (A.pair || A.ctr) ? null : legionKitCounter(U, n);
  const gC = LEGION_COUNTERS[ctrName];
  const C = kitC || { ...gC, windPose: LV[gC.wind] || LV.guard, strikePose: gC.strike ? LV[gC.strike] : null, fx: gC.fx || 'kick' };
  const E = { n, kind, A, C, ctrName: kitC ? kitC.key : ctrName, s, t: 0, hitN: 0, lastHit: -9, done: false,
              own: ownList.length ? ownList[n % ownList.length] : LV.palm,
              clones: A.gang ? A.gang.map(g => ({ ...g })) : A.pair ? [{ side: -1, app: 'run' }, { side: 1, app: 'poof' }] : [{ side: A.side, app: A.app }] };
  E.clones.forEach((c, i) => c.i = i);
  if (U.user.arcadeBoss && ARCADE_BOSS.clones && !A.pair && !A.gang) E.clones.push({ side: -E.clones[0].side, app: 'poof', i: 1 });   // ARCADE BOSS: +1 clone in every exchange (from the other side)
  const sl = U.slotOf && U.slotOf[n];
  if (sl) for (const c of E.clones) { c.slot = sl[c.i] || null; if (c.slot) c.slot.used = true; }   // (each one leaves ITS spot in the swarm)
  E.A0 = A.appT * s * ((U.travel && U.travel[n]) || 1); E.C0 = E.A0 + A.ta * s; E.CI = E.C0 + E.C.wT * s; E.END = E.CI + E.C.sT * s;
  if (E.clones.some(c => c.app === 'poof')) E.poofed = false;
  U.ex.push(E);
  U.crowd = Math.max(0, U.crowd - E.clones.length);
  return E;
}
// where the clone is and how it's posed, at time t of its exchange
function legionClone(U, E, c, t) {
  const v = U.target, d = U.dir, u = U.user, s = E.s;
  const sx = v.x + c.side * d * LEGION.reach * (c.dist || 1);    // where it strikes from
  const face = -c.side * d;                                      // (facing them)
  const F = u.x + d * ((U.adv || 0) - 30);                       // (the front of the horde, where they run out from)
  const vy = U.baseY - (U.air || 0);
  const S = c.slot ? swarmXY(U, c.slot) : { x: c.side < 0 ? F : v.x + d * 520, y: U.baseY }, fromAir = !!(c.slot && c.slot.dy < -20);
  const hover = () => ({ x: S.x, y: S.y + Math.sin(time * 5 + c.i) * 3, face, pose: fromAir ? LP.tuck : LP.guard });
  if (c.idle) {                                                  // still COMING IN when it all goes off (caught in the blast)
    const k = clamp(t / Math.max(0.01, E.CI), 0, 1), e = easeOut(k);
    return { x: lerp(S.x, sx, e), y: lerp(S.y, U.baseY, fromAir ? k * k : e), face, pose: fromAir ? LP.tuck : LP.run(t * 34 + c.i), spin: fromAir ? -c.side * d * Math.PI * 2 * k : 0 };
  }
  if (c.late !== undefined) {                                    // waits up there... then drops out of the sky ONTO them, mid-juggle
    const at = (t - E.A0) / s;
    if (at < c.late - 0.12) return hover();
    const k = clamp((at - c.late + 0.12) / 0.18, 0, 1), e = k * k;
    return { x: lerp(S.x, v.x + c.side * d * 30, e), y: lerp(S.y, vy - 70, e), face, pose: k < 1 ? LP.axeUp : LP[c.pose || 'axe'], spin: k < 0.6 ? -c.side * d * Math.PI * 2 * (k / 0.6) : 0 };
  }
  if (t < E.A0) {                                                // ...coming in, from its spot in the swarm
    const k = clamp(t / E.A0, 0, 1);
    if (c.app === 'poof') return k < 0.45 ? { ...hover(), alpha: 1 - k / 0.45 } : { x: sx, y: U.baseY, face, pose: LP.guard, alpha: (k - 0.45) / 0.55 };   // gone from its spot... and RIGHT THERE
    if (fromAir) {                                               // out of the air at them: a tumble, then the strike - picking up speed
      const e = k * k, bow = c.app === 'sky' ? Math.sin(Math.PI * k) * 110 : c.app === 'leap' ? Math.sin(Math.PI * k) * 50 : 0;
      const hit = c.app === 'leap' || c.app === 'vault' ? LP.flyKick : c.app === 'drop' || c.app === 'sky' ? LP.axeUp : LP.diveKick;
      return { x: lerp(S.x, sx, e), y: lerp(S.y, U.baseY, e) - bow, face, pose: k < 0.6 ? LP.tuck : hit, spin: k < 0.6 ? -c.side * d * Math.PI * (c.app === 'meteor' ? 3 : 2) * (k / 0.6) : 0 };
    }
    const e = easeOut(k), x = lerp(S.x, sx, e);                  // off the ground at them
    if (SWARM_AIR.includes(c.app)) return { x: lerp(S.x, sx, k), y: U.baseY - Math.sin(Math.PI * k) * 170, face, pose: k < 0.7 ? LP.tuck : LP.flyKick, spin: k < 0.7 ? -c.side * d * Math.PI * 2 * (k / 0.7) : 0 };
    if (c.app === 'slide') return { x, y: U.baseY, face, pose: k < 0.35 ? LP.run(t * 34) : LP.slide };
    if (c.app === 'spin') return { x, y: U.baseY - Math.sin(Math.PI * k) * 30, face, pose: LP.roundhouse, spin: d * Math.PI * 4 * k };   // a tornado
    if (c.app === 'cartwheel') return { x, y: U.baseY, face, pose: LP.scissor, spin: -c.side * d * Math.PI * 2 * k };
    if (c.app === 'rise') return { x, y: U.baseY - (k > 0.75 ? (k - 0.75) * 160 : 0), face, pose: k < 0.75 ? LP.run(t * 34) : LP.upper };   // runs in low... and comes UP into them
    return { x, y: U.baseY, face, pose: LP.run(t * 34 + c.i) };
  }
  // ...the combo: the newest hit's pose, stepping in a touch with each one
  const at = (t - E.A0) / s, H = E.A.hits;
  let j = -1;
  for (let q = 0; q < H.length; q++) if (at >= H[q][0]) j = q;
  const pz = j < 0 ? LP.guard : LP[H[(j + (c.i || 0)) % H.length][1]];   // (a gang: each one on a different strike of the combo)
  const step = Math.min(10, E.hitN * 3);
  return { x: sx - c.side * d * step, y: c.follow ? vy + (U.air || 0) * 0.15 : U.baseY, face, pose: pz };
}
// the clone that just got countered: flies off / gets thrown / gets stomped - then POOF
function legionLaunch(U, E, c, cx, cy) {
  const d = U.dir, v = U.target, C = E.C, away = c.side * d;     // (away from them, on its own side)
  const deb = { x: cx, y: cy, vx: 0, vy: 0, spin: 0, spinV: 0, t: 0, life: 0.34, pose: LP.hurt, face: -away, vk: E.n * 4 + (c.i || 0) };   // (vk: the same universe it came from)
  if (C.lift) {                                                  // POWERBOMB: hoisted up over their head... then DRIVEN into the floor
    Object.assign(deb, { arc: { x0: cx, x1: v.x + away * 40, y0: cy }, life: 0.3, slamT: 0.24, bomb: true });
  } else if (C.arc) {                                            // over the shoulder: an arc to the far side, SLAMMED down (suplex: straight back)
    Object.assign(deb, { arc: { x0: cx, x1: v.x - away * (C.behind ? 80 : 62), y0: cy }, life: 0.26, slamT: 0.2 });
  } else if (C.flat) {
    Object.assign(deb, { pose: LP.flat, spin: 0, life: 0.2, flat: true, y: U.baseY });
    dust(cx, U.baseY, 12, 2); shake = Math.max(shake, 10);
  } else {
    const r = E.clones.length > 1 ? 0.7 + Math.random() * 0.6 : 1;   // (a gang: every one flies its own way)
    deb.vx = away * C.launch[0] * r; deb.vy = C.launch[1] * (E.clones.length > 1 ? 0.6 + Math.random() * 0.7 : 1); deb.spinV = (C.spin || 0) * away * r; deb.slide = !!C.slide;
    if (C.fx === 'quake' || C.fx === 'burst') deb.life = 0.5;
  }
  U.debris.push(deb);
}
function updateLegionUlt(U, dt) {
  const u = U.user, v = U.target, d = U.dir;
  const once = k => !U.events.has(k) && U.events.add(k);
  u.vx = u.vy = 0; v.vx = v.vy = 0;
  u.anim += dt; v.anim += dt;
  u.hitFlash = Math.max(0, u.hitFlash - dt); v.hitFlash = Math.max(0, v.hitFlash - dt);
  U.jolt = Math.max(0, (U.jolt || 0) - dt);
  if (once('setup')) {
    U.crowd = LEGION_SEQ.reduce((n, A) => n + (A.gang ? A.gang.length : A.pair ? 2 : 1) + (u.arcadeBoss && ARCADE_BOSS.clones && !A.pair && !A.gang ? 1 : 0), 0);
    U.spent = 0; U.phase = 'summon'; U.t = 0; U.ex = []; U.debris = []; U.off = 0; U.offT = 0; U.air = 0; U.adv = 0;
    const s = v.onPlatform || ((v.x > STAGE.x && v.x < STAGE.x + STAGE.w) ? STAGE : null);
    if (s) { U.baseY = s.y; }
    U.surf = s; legionSwarm(U);
    // (the fight MOVES - they get driven back, they lunge in - but stays on their ground and off him)
    U.offMin = s ? Math.max(-170, s.x + 60 - U.baseX) : 0; U.offMax = s ? Math.min(170, s.x + s.w - 60 - U.baseX) : 0;
    if (d > 0) U.offMin = Math.max(U.offMin, -150); else U.offMax = Math.min(U.offMax, 150);
    u.x = v.x - d * LEGION.back; u.y = U.baseY; u.face = d;
  }
  U.offT = clamp(U.offT * Math.pow(0.45, dt), U.offMin, U.offMax);   // (always drifting back to the middle of it)
  U.off += (U.offT - U.off) * Math.min(1, dt * 16);
  v.x = U.baseX + U.off + (U.jolt > 0 ? (Math.random() - 0.5) * 6 : 0); v.y = U.baseY - U.air;
  for (const e of U.extras || []) e.t.y = e.baseY - U.air;      // (the others get juggled the same)
  // the clones that got countered, flying off
  for (let i = U.debris.length - 1; i >= 0; i--) {
    const q = U.debris[i];
    q.t += dt;
    if (q.arc) {
      const k = clamp(q.t / q.slamT, 0, 1);
      q.x = lerp(q.arc.x0, q.arc.x1, k); q.y = q.arc.y0 - Math.sin(Math.PI * k) * 120 + k * k * 0;
      q.spin = -Math.sign(q.arc.x1 - q.arc.x0) * Math.PI * 1.2 * k;
      if (q.bomb) q.y = q.arc.y0 - Math.sin(Math.PI * Math.min(1, k * 1.3)) * 170;   // (up high first, then straight down)
      if (k >= 1 && !q.slammed) { q.slammed = true; q.y = U.baseY; q.pose = LP.flat; dust(q.x, U.baseY, q.bomb ? 26 : 14, q.bomb ? 3 : 2); shake = Math.max(shake, q.bomb ? 18 : 12); sfx.hit(0.7); if (q.bomb) { sfx.slam(); cracks.push({ x: q.x, y: U.baseY, life: 2.5, max: 2.5, seed: q.x, size: 1 }); } }
    } else if (!q.flat) {
      q.x += q.vx * dt; q.y += q.vy * dt; q.vy += (q.slide ? 0 : 2600) * dt; q.spin += q.spinV * dt;
      if (q.slide) { q.vx *= Math.pow(0.02, dt); if (Math.random() < dt * 40) dust(q.x, U.baseY, 1, 0.6); }
    }
    if (q.t >= q.life) { legionPoof(q.x, q.y); U.debris.splice(i, 1); if (!playClonePoof()) sfx.whoosh(false); }
  }
  if (U.phase === 'summon') {                                    // the hand sign... and the army POOFS in
    U.userPose = handSign; U.victimPose = LV.guard; v.face = -d;
    for (const e of U.extras || []) { e.t.action.pose = LV.guard; e.t.face = -e.dir; if (U.t >= 0.3 && once('poofX' + e.t.x)) legionPoof(e.baseX - e.dir * LEGION.back, e.baseY); }
    if (U.t >= 0.3 && once('poof')) {
      if (!playClonePoof()) sfx.whoosh(true);
      shake = Math.max(shake, 10);
      painTexts.push({ x: u.x, y: u.y - 170, t: 1.0, max: 1.0, text: 'x' + U.crowd, big: true, ult: true });
    }
    for (const q of U.swarm || []) if (!q.poofed && U.t >= q.at) {   // ...ALL ROUND THEM, sweeping round the circle: poof, poof, poof
      q.poofed = true; const P = swarmXY(U, q); legionPoof(P.x, P.y);
      for (const e of U.extras || []) legionPoof(e.baseX + q.ax * e.dir, e.baseY + q.dy);
      if (Math.random() < 0.25) sfx.whoosh(false);
    }
    U.adv = 0;
    if (U.t >= LEGION.eyes && once('eyes')) {                    // ...and THEIR EYES LIGHT UP
      impactFrame = Math.max(impactFrame, 0.05); impactAt = { x: v.x, y: v.y - 80, ang: 0, all: false, focus: true };
      sfx.parry(); auraWaves.push({ x: v.x, y: v.y - 55, t: 0, dur: 0.35, max: 120, color: '#ffffff' });
    }
    if (U.t >= LEGION.summon) { U.phase = 'rush'; U.t = 0; legionNewExchange(U); }
    return;
  }
  if (U.phase === 'rush') {
    U.userPose = handSign;
    let lead = null;                                             // the exchange the opponent's busy with
    for (const E of U.ex) {
      if (E.done) continue;
      E.t += dt;
      const s = E.s;
      // the combo's hits land
      if (E.t >= E.A0) {
        const at = (E.t - E.A0) / s;
        while (E.hitN < E.A.hits.length && at >= E.A.hits[E.hitN][0]) {
          E.hitN++; E.lastHit = E.t;
          const dmg = E.A.small ? LEGION.smallHit : LEGION.perHit;
          v.damage += dmg * U.power;
          v.hitFlash = 0.05; U.jolt = 0.07;
          for (const e of U.extras || []) { e.t.damage += dmg * U.power; e.t.hitFlash = 0.05; e.jolt = 0.07; }   // (the same clone-for-clone fight at each of them)
          for (const c of E.clones) {
            if (c.idle || (c.late !== undefined && at < c.late)) continue;
            burst(v.x + c.side * d * 14, v.y - 55 - Math.random() * 20, ['#ffffff', '#ff1a1a'], 6, 0, Math.PI, 420, { grav: 0 });
            U.offT -= c.side * d * (E.A.small ? 4 : 9);                // (driven back by it)
          }
          sfx.hit(E.A.small ? 0.3 : 0.45); shake = Math.max(shake, E.A.small ? 3 : 6);
          if (E.hitN === E.A.hits.length) { hitstop = Math.max(hitstop, 0.03); U.offT -= E.clones[0].side * d * 22; }   // (the last one SENDS them)
        }
      }
      if (E.t >= E.C0 && !E.wound) { E.wound = true; sfx.whoosh(false); }   // the counter winds up...
      if (E.t >= E.CI && !E.countered) {                           // ...and lands: the clone's done for
        E.countered = true;
        U.offT += E.clones[0].side * d * 20;                       // (they LUNGE into it)
        if (E.C.fx === 'quake' || E.C.fx === 'burst') legionBigCounter(U, E);
        else if (E.n % 3 === 1 && E.clones.length === 1) {         // a TRADE: the clone's last shot lands as it goes down
          v.damage += LEGION.perHit * U.power; v.hitFlash = 0.08; U.jolt = 0.1;
          painTexts.push({ x: v.x, y: v.y - 160, t: 0.5, max: 0.5, text: 'TRADE', big: false });
        }
        for (const c of E.clones) {
          const P = legionClone(U, E, c, E.CI);
          if (!P) continue;
          legionLaunch(U, E, c, P.x, P.y);
          burst(P.x, P.y - 55, ['#ffffff', '#ffd23f', '#ff1a1a'], 14, 0, Math.PI, 560, { grav: 0 });
          legionCounterFx(U, E, P.x, P.y - 55);
        }
        if (E.n % 4 === 3 || E.n >= LEGION.count - 3) { impactFrame = Math.max(impactFrame, 0.05); impactAt = { x: v.x, y: v.y - 60, ang: 0, all: false, focus: true }; }   // (a flash on every few - not all of them)
        hitstop = Math.max(hitstop, 0.05); shake = Math.max(shake, 9);
        sfx.hit(0.8);
      }
      if (E.t >= E.END) E.done = true;
      if (!E.done && E.t >= E.A0) lead = E;                       // (the newest one in range wins)
      // the NEXT clone sets off so it arrives as this counter finishes
      if (!E.spawnedNext && U.spent < LEGION.count) {
        const p = U.spent / Math.max(1, LEGION.count - 1), sN = lerp(LEGION.slow, LEGION.fast, Math.pow(p, 0.8));
        const nextApp = LEGION_SEQ[Math.min(U.spent, LEGION_SEQ.length - 1)].appT * sN * ((U.travel && U.travel[U.spent]) || 1);
        if (E.t >= E.CI + E.C.sT * s * 0.55 - nextApp) { E.spawnedNext = true; legionNewExchange(U); }
      }
      if (!E.landed && E.t >= E.A0) {                             // (out of the sky: they LAND - dust, and a jolt)
        E.landed = true;
        for (const c of E.clones) if (['meteor', 'sky', 'drop', 'dive'].includes(c.app) && c.late === undefined) {
          const lx = v.x + c.side * d * LEGION.reach * (c.dist || 1);
          dust(lx, U.baseY, 14, 2.2); shake = Math.max(shake, c.app === 'meteor' || c.app === 'sky' ? 12 : 7);
          if (c.app === 'meteor' || c.app === 'sky') { cracks.push({ x: lx, y: U.baseY, life: 1.2, max: 1.2, seed: lx * 7, size: 0.5 }); sfx.slam(); }
        }
      }
      if (E.clones.some(c => c.app === 'poof') && !E.poofed) {   // (poofing in behind them)
        E.poofed = true; for (const c of E.clones) if (c.app === 'poof') legionPoof(v.x + c.side * d * LEGION.reach, U.baseY);
      }
    }
    U.ex = U.ex.filter(E => !E.done || !E.countered);
    // how high they are: juggled by the combo / hopping up for the GROUND SMASH (and slammed back DOWN - a crater)
    let air = 0;
    if (lead) {
      const E = lead;
      if (E.A.air && E.t < E.CI) air = keyLerp(E.A.air, (E.t - E.A0) / E.s);
      if (E.C.hop && E.t >= E.C0 && E.t < E.CI) air = Math.sin(Math.PI * clamp((E.t - E.C0) / (E.CI - E.C0), 0, 1)) * 70;
    }
    const hopping = lead && lead.C.hop && lead.t >= lead.C0;
    if (air > 60 && !hopping) U.high = true;
    if (U.high && air < 10 && !hopping) {                        // SPIKED into the floor
      U.high = false;
      dust(v.x, U.baseY, 22, 2.6); shake = Math.max(shake, 16); sfx.slam(); hitstop = Math.max(hitstop, 0.06);
      cracks.push({ x: v.x, y: U.baseY, life: 2, max: 2, seed: v.x * 3, size: 0.8 });
    }
    U.air = air;
    // what the opponent's doing
    if (lead) {
      const E = lead, c0 = E.clones[0];
      v.face = c0.side * d > 0 ? 1 : -1;                          // (facing the clone)
      if (E.t < E.C0) U.victimPose = U.air > 40 ? { ...LV.tumble, spin: -v.face * U.air / 300 } : E.t - E.lastHit < 0.09 * E.s ? (E.hitN % 2 ? LV.hurtA : LV.hurtB) : LV.guard;
      else if (E.t < E.CI) U.victimPose = E.C.windPose || LV.guard;
      else U.victimPose = E.C.strikePose || E.own;
      if (E.ctrName === 'spinKick' && E.t >= E.CI) U.victimPose = { ...LV.spinKick, spin: v.face * Math.min(1, (E.t - E.CI) / (E.C.sT * E.s)) * Math.PI * 2 };
    } else U.victimPose = LV.guard;
    for (const e of U.extras || []) { e.t.action.pose = U.victimPose; e.t.face = v.face * d * e.dir; }   // (the others fight their clones the same way)
    if (U.spent >= LEGION.count && U.ex.every(E => E.done) && !U.debris.length) { U.phase = 'final'; U.t = 0; v.face = -d; U.victimPose = LV.guard; U.air = 0; }
    return;
  }
  if (U.phase === 'final') {                                     // INSTANT TRANSMISSION behind them...
    if (once('tp')) {
      ghosts.push({ fig: figureOf(u), life: 0.35, max: 0.35, color: '#ff1a1a' });
      u.x = v.x + d * 70; u.y = U.baseY; u.face = -d;
      burst(u.x, u.y - 50, ['#ff1a1a', '#ffffff'], 18, 0, Math.PI, 420, { grav: 0 }); ring(u.x, u.y - 45);
      sfx.vanish(1.3);
    }
    U.userPose = pose({ lean: -0.2, bob: -10, legA: [0.9, 0.8], legB: [-0.7, 0.3], armA: [-1.4, -0.6], armB: [0.5, -1.5] });   // fist drawn back
    for (const e of U.extras || []) { e.t.action.pose = LV.guard; e.t.face = -e.dir; }
    if (U.t >= LEGION.wind) {                                    // ...and the DASH PUNCH to the back of the head
      U.parried = new Set();                                     // (PERFECT BLOCKED by whoever turned and timed it)
      if (!ubColbalias(U)) for (const tg of [v, ...(U.extras || []).map(e => e.t)]) if (ultFinalParried(U, tg, tg.x, tg.y - 70)) U.parried.add(tg);   // (ULT BALL mode: no perfect block)
      u.x = v.x + d * 34;
      U.userPose = pose({ lean: 0.7, bob: -8, legA: [-0.5, 0.3], legB: [-1.0, 0.4], armA: [1.6, 0], armB: [-1.3, -0.3] });
      hellBurst(v.x, v.y - 70, 30, 700);
      for (let k = 0; k < 8; k++) bolt(v.x, v.y - 70, Math.random() * Math.PI * 2, 60 + Math.random() * 60, 0.16, DEVIL_LIGHTNING[k % 3]);
      impactFrame = Math.max(impactFrame, 0.14); impactAt = { x: v.x, y: v.y - 70, ang: 0, all: true, focus: true };   // (the white impact frame)
      endLegionUlt(U);
    }
  }
}
function endLegionUlt(U) {
  const u = U.user, v = U.target, d = U.dir, P = U.parried || new Set();
  const extras = (U.extras || []).slice();
  releaseUltExtras(U, U.def.final, e => -e.dir, P);
  for (const e of extras) if (!P.has(e.t)) { e.t.vy = 0; e.t.ground = false; e.t.y -= 3; if (e.t.action && e.t.action.type === 'hitstun') e.t.action.flat = 0.55; }
  ult = null;
  U.baseX += U.off || 0;                                         // (wherever the fight carried them)
  v.action = null; v.x = U.baseX; v.y = U.baseY;
  u.action = { type: 'land', t: 0, dur: 0.35 };
  if (P.has(v)) return;                                          // (REPELLED: the punch is blocked)
  knock(v, { ...U.def.final, ultFinal: true }, -d, U.power, v.x, v.y - 70);
  // PURELY HORIZONTAL: no lift, and no gravity for a moment - they fly dead flat
  v.vy = 0; v.ground = false; v.y -= 3;
  if (v.action && v.action.type === 'hitstun') v.action.flat = 0.55;
}
// One of the Legion's clones: drawn the same way as his clones in a fight (CLONE_ART) - an exact copy of him (outlined,
// in his outfit; lite = no coat/smoke, for the big horde behind), or the old pitch-black shadow with red eyes
function legionFig(fig, alpha, lite) {
  if (CLONE_ART === 'copy' && !sketch) {
    if (lite) fig.look = cloneLiteLook(fig.look);
    if (!pixelMode) drawFigure(fig, { alpha: alpha * 0.95, tint: FIG_OUTLINE_COLOR, outline: FIG_OUTLINE });
    drawFigure(fig, { alpha });
  } else drawFigure(fig, { alpha, tint: sketch ? '#333333' : '#140404', eye: '#ff2020' });
}
function drawLegionCrowd(U, stand) {
  if (!stand) for (const [ei, e] of (U.extras || []).entries()) {   // THE RAID: the same fight at each of the others...
    const proxyX = U.phase === 'final' ? e.baseX + e.dir * (U.t >= LEGION.wind ? 34 : 70) : e.baseX - e.dir * LEGION.back;
    const P = Object.create(U);
    Object.assign(P, { target: e.t, dir: e.dir, baseX: e.baseX, baseY: e.baseY, user: { ...U.user, x: proxyX, y: e.baseY, face: U.phase === 'final' ? -e.dir : e.dir } });
    P.mirror = { dx: e.baseX, ref: U.baseX + (U.off || 0), flip: e.dir * U.dir, dy: e.baseY - U.baseY };
    drawLegionCrowd(P, true);
    const fig = figureOf(U.user); fig.x = proxyX; fig.y = e.baseY; fig.face = U.phase === 'final' ? -e.dir : e.dir;   // ...with a SHADOW CLONE in his place
    fig.pose = { ...(U.userPose || handSign), raw: true };
    if (U.user.arcadeBoss) fig.look = colbVariantLook(colbVariantAt(U.user, 900 + ei));   // (the BONUS BOSS: another universe's clone)
    legionFig(fig, 0.95, false);
  }
  const u = U.user, d = U.dir, n = Math.min(U.crowd || 0, 40);
  const multi = !!u.arcadeBoss;                                  // (the BONUS BOSS: every clone from another universe - vk = which one)
  const drawClone = (x, y, face, pz, alpha = 0.95, spin = 0, lite = false, vk, share) => {
    const fig = figureOf(u);
    if (multi && vk !== undefined) fig.look = colbVariantLook(colbVariantAt(u, vk));
    fig.x = x; fig.y = y; fig.face = face; fig.pose = { ...pz, raw: true, ...(spin ? { spin } : {}) };
    if (share) { fig.share = share + face + (multi ? 'v' + vk : ''); fig.vx = fig.vy = fig.squash = 0; }   // (the 3D ones waiting their turn: everyone in the same pose is one picture)
    legionFig(fig, alpha, lite);
  };
  if (U.swarm) U.swarm.forEach((q, i) => {                      // THE SWARM: all round them, each at its own spot, waiting its turn
    if (q.used || !q.poofed) return;
    const P = swarmXY(U, q), air = q.dy < -20, face = -Math.sign(q.ax || 1) * d;
    const bob = Math.sin(time * (air ? 4 : 6) + i * 1.3) * (air ? 5 : 2);
    drawClone(P.x, P.y + bob, face, air ? (i % 2 ? LP.tuck : pose({ lean: 0.35, bob: 0, legA: [1.1, 1.8], legB: [0.5, 1.4], armA: [1.2, -1.2], armB: [-0.6, -0.8] }))
                                       : i % 3 ? LP.guard : pose({ lean: 0.2, bob: -8, legA: [0.7, 0.6], legB: [-0.6, 0.2], armA: [0.6, -1.8], armB: [0.4, -1.9] }), 0.9, 0, true, q.n * 4 + (q.i || 0), 'swarm' + (air ? i % 2 : 2 + (i % 3 ? 1 : 0)));
  });
  if (U.ex) for (const E of U.ex) {                              // the ones fighting
    if (E.countered) continue;
    for (const c of E.clones) {
      const P = legionClone(U, E, c, E.t);
      if (!P) continue;
      if (E.t < E.A0 && c.app !== 'poof') for (const lag of [0.05, 0.025]) {   // (going in FAST: afterimages)
        const G = legionClone(U, E, c, Math.max(0, E.t - lag));
        if (G && Math.hypot(G.x - P.x, G.y - P.y) > 12) drawClone(G.x, G.y, G.face, G.pose, 0.22 + (0.05 - lag) * 6, G.spin || 0, true, E.n * 4 + (c.i || 0));
      }
      drawClone(P.x, P.y, P.face, P.pose, 0.95 * (P.alpha ?? 1), P.spin || 0, false, E.n * 4 + (c.i || 0));
    }
  }
  const M = U.mirror;                                              // (at one of the others: the same debris, moved / mirrored to them)
  if (U.debris) for (const q of U.debris) M ? drawClone(M.dx + (q.x - M.ref) * M.flip, q.y + M.dy, q.face * M.flip, q.pose, 0.9, (q.spin || 0) * M.flip, false, q.vk)
                                          : drawClone(q.x, q.y, q.face, q.pose, 0.9, q.spin, false, q.vk);   // ...and the ones flying off
  if (U.phase !== 'final' && U.crowd !== undefined) {
    const fighting = U.ex ? U.ex.reduce((s, E) => s + (E.countered ? 0 : E.clones.length), 0) : 0;
    text('x' + (U.crowd + fighting), u.x, (U.baseY || u.y) - 150, 12, '#ff2a2a', 'center');
  }
}
// (in front of everyone) the opponent's EYES lighting up as the horde charges - and again as their aura bursts
function drawLegionFront(U) {
  const v = U.target; if (!v) return;
  const E = U.ex && U.ex.find(E => !E.done && E.C.fx === 'burst' && E.t >= E.C0);
  const on = (U.phase === 'summon' && U.t >= LEGION.eyes) || E;
  if (!on) return;
  const pz = U.victimPose || LV.guard, lean = pz.lean || 0, S = hScale(v), hipY = -(LEG_UP + LEG_LOW - 1) - (pz.bob || 0) * LEG_SCALE;
  const hx = (Math.sin(lean) * TORSO + Math.sin(lean) * NECK) * v.face, hy = hipY - Math.cos(lean) * TORSO - NECK;
  const x = v.x + (hx + v.face * 6) * S, y = v.y + (hy - 2) * S, k = 0.7 + 0.3 * Math.sin(time * 30);
  ctx.save(); ctx.globalAlpha = k; ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 16; ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.ellipse(x, y, 4.2 * S, 2.2 * S, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(200,240,255,0.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - v.face * 26 * S, y - 3 * S); ctx.stroke();   // (the glint trailing off)
  ctx.restore();
}

// ---------------- GOD SPEED: LIGHTNING BLADE (Colby, DOWN + ultimate) ----------------
// God Speed + Chidori. He vanishes and ZIPS across the screen - from one end, through them (a blow lands), gone; then
// from the OTHER end; then straight down from ABOVE. Lightning strikes them both: they're BOUND in chains of lightning.
// He drops into the Chidori stance - low and wide, his right arm down at his side, his left hand clamped round its
// wrist - and charges the most powerful Chidori he's ever made: lightning crackling and screaming off his hand,
// tearing at the ground. Then he charges, hand carving a trench through the floor, and drives it through their HEART.
// A giant lightning explosion.
const GOD_CHIDORI = { rushWind: 0.3, rushSpeed: 2500, rushTime: 0.26, rushR: 50,   // the opening Chidori RUSH (has to connect)
                      zip: 0.34, zipDmg: 3, bind: 0.85, bindDmg: 2, charge: 1.7, dash: 0.3, impale: 0.55, impaleDmg: 6,
                      far: 560, stance: 290, blue: ['#7fd8ff', '#bfeaff', '#ffffff', '#3aa0ff'] };
const GC_POSE = {
  dash: pose({ lean: 0.85, bob: -6, legA: [1.2, 0.3], legB: [-1.1, 0.4], armA: [1.6, 0], armB: [-1.4, -0.3] }),          // fist first, streaking
  dive: pose({ lean: 0.3, legA: [0.7, 1.4], legB: [0.2, 1.0], armA: [0.4, 0], armB: [-1.0, -0.4] }),                    // coming down on them
  land: pose({ lean: 0.3, bob: -20, legA: [1.1, 1.3], legB: [-0.8, 0.6], armA: [0.9, -0.5], armB: [-0.9, -0.3] }),
  // THE CHIDORI STANCE: crouched low and wide, chidori arm down and back at his side, the other hand gripping its wrist
  stance: pose({ lean: 0.45, bob: -26, legA: [1.15, 1.3], legB: [-0.95, 0.45], armA: [-0.45, 0.05], armB: [-0.15, -0.75] }),
  run: k => pose({ lean: 0.9, bob: -14, legA: [Math.sin(k) * 1.2 + 0.2, 0.8], legB: [-Math.sin(k) * 1.2 + 0.2, 0.8], armA: [-0.85, 0.05], armB: [-1.6, -0.4] }),   // hand dragging behind, low
  thrust: pose({ lean: 0.65, bob: -10, legA: [1.1, 0.6], legB: [-1.1, 0.2], armA: [1.6, 0], armB: [-1.3, -0.4] }),       // straight through them
};
const GC_VICTIM = {
  hit: pose({ lean: -0.4, bob: -4, legA: [0.5, 0.3], legB: [-0.6, 0.3], armA: [-0.8, -0.4], armB: [0.6, -0.5] }),
  bound: pose({ lean: -0.1, bob: 0, legA: [0.12, 0.05], legB: [-0.12, 0.05], armA: [0.15, 0.05], armB: [-0.15, 0.05] }),   // pinned rigid, arms at their sides
  impaled: pose({ lean: -0.55, bob: -2, legA: [0.4, 0.4], legB: [-0.3, 0.6], armA: [-2.3, 0.3], armB: [2.2, -0.3] }),       // arched back on it
};
function gcHit(U, dmg, sx, sy) {
  const v = U.target;
  v.damage += dmg * U.power; if (!v.transformed) v.ult = Math.min(ULT_MAX, (v.ult || 0) + dmg);
  v.hitFlash = 0.08; U.jolt = 0.12;
  for (let k = 0; k < 6; k++) bolt(sx, sy, Math.random() * Math.PI * 2, 50 + Math.random() * 60, 0.14, GOD_CHIDORI.blue[k % 4]);
  burst(sx, sy, GOD_CHIDORI.blue, 16, 0, Math.PI, 620, { grav: 0 });
  hitstop = Math.max(hitstop, 0.06); shake = Math.max(shake, 10);
  sfx.hit(0.9); sfx.clash(false);
}
function updateGodChidoriUlt(U, dt) {
  const u = U.user, v = U.target, d = U.dir, G = GOD_CHIDORI;
  const once = k => !U.events.has(k) && U.events.add(k);
  u.vx = u.vy = 0; v.vx = v.vy = 0;
  u.anim += dt; v.anim += dt;
  v.hitFlash = Math.max(0, v.hitFlash - dt);
  U.jolt = Math.max(0, (U.jolt || 0) - dt);
  if (once('setup')) { U.phase = 'zip'; U.t = 0; U.zipN = 0; U.victimPose = GC_VICTIM.hit; }
  v.x = U.baseX + (U.jolt > 0 ? (Math.random() - 0.5) * 8 : 0); v.y = U.baseY; v.face = -d;
  const vx = U.baseX, vy = U.baseY, chest = vy - 60;
  const streak = (x0, y0, x1, y1) => {                          // a lightning streak along his path
    for (let k = 0; k < 3; k++) bolt(lerp(x0, x1, k / 3), lerp(y0, y1, k / 3) - 50, Math.atan2(-(y1 - y0), x1 - x0), Math.hypot(x1 - x0, y1 - y0) / 3, 0.16, GOD_CHIDORI.blue[k % 4]);
  };
  if (U.phase === 'zip') {                                       // 1. ZIP - ZIP - ZIP: left, right, above
    const n = U.zipN, k = U.t / G.zip;
    const from = n === 0 ? { x: vx - d * G.far, y: vy } : n === 1 ? { x: vx + d * G.far, y: vy } : { x: vx, y: vy - 620 };
    const to = n === 0 ? { x: vx + d * G.far, y: vy } : n === 1 ? { x: vx - d * G.far, y: vy } : { x: vx, y: vy };
    const e = clamp(k, 0, 1);
    u.x = lerp(from.x, to.x, e); u.y = lerp(from.y, to.y, n === 2 ? Math.min(1, e * 2) : e);
    u.face = n === 2 ? d : Math.sign(to.x - from.x) || d;
    U.userPose = n === 2 ? GC_POSE.dive : GC_POSE.dash;
    ghosts.push({ fig: figureOf(u), life: 0.18, max: 0.18, color: '#7fd8ff' });
    if (once('zipIn' + n)) { sfx.vanish(1.4); burst(from.x, from.y - 50, GOD_CHIDORI.blue, 12, 0, Math.PI, 420, { grav: 0 }); }
    if (k >= 0.5 && once('zipHit' + n)) {                         // ...the blow lands as he passes through
      gcHit(U, G.zipDmg, vx, n === 2 ? vy - 100 : chest);
      streak(from.x, from.y, to.x, to.y);
      U.victimPose = { ...GC_VICTIM.hit, lean: n === 2 ? 0.5 : GC_VICTIM.hit.lean };
      impactFrame = Math.max(impactFrame, 0.05); impactAt = { x: vx, y: chest, ang: n === 2 ? Math.PI / 2 : 0, all: false, focus: true };
    }
    if (k >= 1) {
      U.zipN++; U.t = 0;
      if (U.zipN >= 3) { U.phase = 'bind'; U.t = 0; u.x = vx - d * G.stance; u.y = vy; u.face = d; }
      else u.x = vx + 3000;                                       // (gone - off the screen until the next one)
    }
    return;
  }
  if (U.phase === 'bind') {                                      // 2. LIGHTNING STRIKES them both - they're BOUND
    U.userPose = GC_POSE.land; U.victimPose = GC_VICTIM.bound;
    if (once('strike')) {
      lightningStrike(v); lightningStrike(u);
      gcHit(U, G.bindDmg, vx, chest);
      impactFrame = Math.max(impactFrame, 0.12); impactAt = { x: vx, y: chest, ang: Math.PI / 2, all: true, focus: false, invert: true };
      shake = Math.max(shake, 20); sfx.beam(0.6);
      painTexts.push({ x: vx, y: vy - 170, t: 1.0, max: 1.0, text: 'BOUND!', big: true });
    }
    if (U.t >= G.bind) { U.phase = 'charge'; U.t = 0; }
    return;
  }
  if (U.phase === 'charge') {                                    // 3. THE CHIDORI - the most powerful one he's ever made
    U.userPose = GC_POSE.stance; U.victimPose = GC_VICTIM.bound;
    const c = clamp(U.t / G.charge, 0, 1), fist = chidoriFist(u);
    U.orb = 0.3 + 0.7 * c;
    if (Math.random() < dt * (30 + 90 * c)) bolt(fist.x, fist.y, Math.random() * Math.PI * 2, 30 + Math.random() * (40 + 90 * c), 0.08, GOD_CHIDORI.blue[(Math.random() * 4) | 0]);
    if (Math.random() < dt * (10 + 40 * c)) {                     // ...arcs tearing into the ground round his feet
      const gx = u.x + (Math.random() - 0.5) * 160;
      bolt(fist.x, fist.y, Math.atan2(-(vy - fist.y), gx - fist.x), Math.hypot(gx - fist.x, vy - fist.y), 0.1, '#bfeaff');
      burst(gx, vy, ['#bfeaff', '#ffffff'], 3, -Math.PI / 2, 0.8, 260);
    }
    if (Math.random() < dt * 12) dust(u.x, vy, 2, 0.6);
    shake = Math.max(shake, 2 + 6 * c);
    U.chirp = (U.chirp || 0) - dt;
    if (U.chirp <= 0) { U.chirp = 0.12 - 0.06 * c; sfx.clash(false); }   // the chirping of a thousand birds
    if (once('cry')) painTexts.push({ x: u.x, y: u.y - 170, t: 1.2, max: 1.2, text: 'CHIDORI!', big: true, ult: true });
    if (U.t >= G.charge) { U.phase = 'dash'; U.t = 0; U.dashX0 = u.x; sfx.whoosh(true); sfx.beam(0.5); }
    return;
  }
  if (U.phase === 'dash') {                                      // 4. the charge - hand carving through the floor
    const k = clamp(U.t / G.dash, 0, 1);
    u.x = lerp(U.dashX0, vx - d * 34, easeIn2(k)); u.y = vy; u.face = d;
    U.userPose = GC_POSE.run(U.t * 40); U.victimPose = GC_VICTIM.bound;
    const fist = chidoriFist(u);
    burst(fist.x, vy, ['#bfeaff', '#ffffff', '#8a7d6b'], 3, -Math.PI / 2 - d * 0.6, 0.6, 380, { grav: 600 });   // the trench: sparks + rubble
    if (Math.random() < 0.5) dust(fist.x, vy, 1, 0.8);
    ghosts.push({ fig: figureOf(u), life: 0.16, max: 0.16, color: '#7fd8ff' });
    if (k >= 1) { U.phase = 'impale'; U.t = 0; }
    return;
  }
  if (U.phase === 'impale') {                                    // 5. THROUGH THE HEART
    u.x = vx - d * 34; u.y = vy; u.face = d;
    U.userPose = GC_POSE.thrust; U.victimPose = GC_VICTIM.impaled;
    if (once('pierce')) {
      gcHit(U, G.impaleDmg, vx, chest);
      impactFrame = Math.max(impactFrame, 0.14); impactAt = { x: vx, y: chest, ang: 0, all: false, focus: true, invert: true };
      hitstop = Math.max(hitstop, 0.2); shake = Math.max(shake, 22);
      if (gore) burst(vx + d * 20, chest, BLOOD, 30, d > 0 ? 0 : Math.PI, 0.7, 620, { stain: true });
      for (let k = 0; k < 6; k++) bolt(vx + d * 20, chest, (d > 0 ? 0 : Math.PI) + (Math.random() - 0.5) * 1.2, 90 + Math.random() * 90, 0.2, GOD_CHIDORI.blue[k % 4]);   // out of their back
      sfx.hit(1); sfx.clash(true);
    }
    if (Math.random() < dt * 60) bolt(vx, chest, Math.random() * Math.PI * 2, 40 + Math.random() * 50, 0.08, GOD_CHIDORI.blue[(Math.random() * 4) | 0]);
    if (U.t >= G.impale) {                                       // 6. ...and it all EXPLODES
      for (let k = 0; k < 18; k++) bolt(vx, chest, k / 18 * Math.PI * 2, 160 + Math.random() * 160, 0.3, GOD_CHIDORI.blue[k % 4]);
      for (let k = 0; k < 3; k++) ring(vx, chest);
      burst(vx, chest, GOD_CHIDORI.blue, 80, 0, Math.PI, 1100, { grav: 0 });
      lightningStrike(v);
      impactFrame = Math.max(impactFrame, 0.18); impactAt = { x: vx, y: chest, ang: 0, all: true, focus: true, invert: true };
      shake = Math.max(shake, 34); hitstop = Math.max(hitstop, 0.12);
      sfx.blast(); sfx.beam(0.9);
      endGodChidoriUlt(U);
    }
  }
}
function endGodChidoriUlt(U) {
  const u = U.user, v = U.target, d = U.dir;
  ult = null;
  v.action = null; v.x = U.baseX; v.y = U.baseY;
  u.action = { type: 'land', t: 0, dur: 0.4 };
  knock(v, { ...U.def.final, ultFinal: true }, d, U.power, v.x, v.y - 60);
}
// the lightning CHAINS binding them, and the Chidori in his hand
function drawGodChidori(U) {
  const u = U.user, v = U.target, G = GOD_CHIDORI;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const jag = (x0, y0, x1, y1, segs, amp) => {                   // a flickering jagged line
    ctx.beginPath(); ctx.moveTo(x0, y0);
    for (let i = 1; i < segs; i++) { const t = i / segs; ctx.lineTo(lerp(x0, x1, t) + (Math.random() - 0.5) * amp, lerp(y0, y1, t) + (Math.random() - 0.5) * amp); }
    ctx.lineTo(x1, y1); ctx.stroke();
  };
  if (U.phase === 'bind' || U.phase === 'charge' || U.phase === 'dash') {
    const vx = v.x, vy = v.y;
    for (const [w, col, a] of [[6, 'rgba(127,216,255,0.45)', 1], [2, '#ffffff', 1]]) {
      ctx.strokeStyle = col; ctx.lineWidth = w;
      for (const [hy, rx] of [[-78, 24], [-52, 22], [-24, 17]]) {   // coils of lightning round chest, waist and legs
        ctx.beginPath();
        for (let i = 0; i <= 14; i++) { const t = i / 14 * Math.PI * 2; ctx.lineTo(vx + Math.cos(t) * rx + (Math.random() - 0.5) * 4, vy + hy + Math.sin(t) * 6 + (Math.random() - 0.5) * 4); }
        ctx.stroke();
      }
      jag(vx - 18, vy - 70, vx - 90, vy, 6, 10);                  // ...anchored to the ground on both sides
      jag(vx + 18, vy - 70, vx + 90, vy, 6, 10);
      jag(vx, vy - 90, vx + (Math.random() - 0.5) * 30, vy - 260, 6, 14);   // and up into the sky
    }
  }
  if ((U.phase === 'charge' || U.phase === 'dash' || U.phase === 'impale') && u.disp) {
    const fist = chidoriFist(u), c = U.orb || 1, r = 12 + 20 * c + Math.sin(time * 40) * 2;
    const gl = ctx.createRadialGradient(fist.x, fist.y, 0, fist.x, fist.y, r * 3.2);
    gl.addColorStop(0, 'rgba(230, 250, 255, 0.85)'); gl.addColorStop(0.4, 'rgba(90, 195, 255, 0.4)'); gl.addColorStop(1, 'rgba(40, 110, 255, 0)');
    ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(fist.x, fist.y, r * 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#bfeaff'; ctx.lineWidth = 2.2;
    for (let k = 0; k < 6; k++) {                                 // arcs whipping round the orb
      const a0 = time * (11 + k * 3) + k * 1.3;
      ctx.beginPath();
      for (let i = 0; i <= 5; i++) { const aa = a0 + i * 0.45, rr = r * (1.1 + Math.random() * 0.8); ctx.lineTo(fist.x + Math.cos(aa) * rr, fist.y + Math.sin(aa) * rr); }
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(fist.x, fist.y, r * 0.55, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
const HELL_MISSILE = { stun: 0.55 };   // seconds they're frozen when the Hell Missile hits

// ---------------- DEMON'S GAZE (Colbalias, down K) ----------------
// UP K (his recovery move) = he LOOKS at his opponent: their eyes meet and they're MARKED (red eye over them).
// It never misses. Up K again while they're marked = he SWAPS PLACES with them, instantly, wherever they are
// (uses up the mark). Used in the air, the look also gives him a lift (once per jump), so it still recovers.
const GAZE = { maxSpeed: 650, dur: 8, cd: 0.45, color: '#ff1a1a', swapBonus: 3 };   // swapBonus: extra Z vanishes for whoever he swaps (till they land / die)
function demonGaze(f) {
  if ((f.gazeCD || 0) > 0) return;
  f.gazeCD = GAZE.cd;
  const m = f.gazeMark;
  if (m && m.t && m.t.respawnTimer <= 0 && fighters.includes(m.t)) {   // marked: SWAP
    if (powerUpLocked(m.t) || isIntangible(m.t)) {               // (not while they're transforming / mid-comeback / in an ult: it fizzles, the mark stays)
      painTexts.push({ x: m.t.x, y: m.t.y - 150, t: 0.7, max: 0.7, text: 'CAN\u2019T SWAP', big: false }); sfx.whoosh(false); return;
    }
    const noSwap = (f.arcadeBoss && offStage(f) && f.bossSwapUsed) ||                     // (THE ARCADE BOSS: the swap only gets him home from off the stage ONCE a life)
                   m.t.x < BLAST.left + 140 || m.t.x > BLAST.right - 140 || m.t.y > BLAST.bottom - 140 || m.t.y < BLAST.top + 140;   // (never swap INTO a KO)
    if (!noSwap) { if (f.arcadeBoss && offStage(f)) f.bossSwapUsed = true; gazeSwap(f, m.t); return; }
    painTexts.push({ x: f.x, y: f.y - 150, t: 0.7, max: 0.7, text: 'CAN’T SWAP', big: false }); sfx.whoosh(false);
    if (!(!f.ground && !f.upSpecialUsed)) return;                 // (...but in the air it still LIFTS him - it's his recovery: fall through to the lift below)
    f.gazeMark = null; f.upSpecialUsed = true; f.vy = -1150; f.vx *= 0.5; hellBurst(f.x, f.y - 30, 12, 380); return;
  }
  f.gazeMark = null;
  if (!f.ground && !f.upSpecialUsed) {                          // in the air: a lift, so it still works as a recovery
    f.upSpecialUsed = true; f.vy = -1150; f.vx *= 0.5;
    hellBurst(f.x, f.y - 30, 12, 380);
  }
  // WHO he marks: if one of his own CLONES is out, it's always a clone (the closest one) - swap with it to
  // recover, sacrificing it, or to throw it into the opponent's face. No clones out = the closest opponent.
  const near = list => list.sort((p, q) => Math.hypot(p.x - f.x, p.y - f.y) - Math.hypot(q.x - f.x, q.y - f.y))[0];
  const alive = o => o !== f && o.respawnTimer <= 0 && !o.dead && !(o.poofT > 0);
  const foeOnly = f.gazeFoe; f.gazeFoe = false;                 // (the CPU's gaze-swap sacrifice wants the OPPONENT, not a clone)
  const t = (!foeOnly && near(fighters.filter(o => alive(o) && o.minion && !o.strikeClone && o.owner === f))) || near(fighters.filter(o => alive(o) && !allies(f, o) && !(foeOnly && o.minion)));
  const ex = f.x + f.face * 6, ey = f.y - 100;                  // his eyes
  burst(ex, ey, [GAZE.color, '#ffffff'], 8, 0, Math.PI, 200, { grav: 0 });
  sfx.parry();
  if (!t) return;
  const miss = false;                                            // (never misses)
  // the look itself: a red line from his eyes to them
  for (let i = 0; i <= 12; i++) {
    const u = i / 12;
    particles.push({ x: lerp(ex, t.x, u), y: lerp(ey, t.y - 70, u), vx: 0, vy: 0, life: 0.18, max: 0.18, size: 2,
                     color: miss ? '#6e6e78' : GAZE.color, type: 'bit', grav: 0 });
  }
  if (miss) { painTexts.push({ x: t.x, y: t.y - 140, t: 0.6, max: 0.6, text: 'MISSED', big: false }); return; }
  f.gazeMark = { t, time: GAZE.dur };
  painTexts.push({ x: t.x, y: t.y - 140, t: 0.7, max: 0.7, text: 'MARKED', big: false });
  burst(t.x, t.y - 70, [GAZE.color, '#ffffff'], 12, 0, Math.PI, 260, { grav: 0 });
}
// THE SWAP: made OBVIOUS - for a beat, AFTERIMAGES of each of them flicker up where they're about to land ('SWAP!' over
// both), then they both streak across to each other's spot as red blurs, crossing paths (he arcs over,
// they pass under), and land in each other's places. (No slow motion - it would throw off online play.) Neither can be
// hit while it happens.
const SWAP = { tele: 0.4, travel: 0.42, arcHigh: 90, arcLow: 30 };
function gazeSwap(f, t) {
  f.gazeMark = null;
  const snap = g => ({ x: g.x, y: g.y, vx: g.vx, vy: g.vy, ground: g.ground, onPlatform: g.onPlatform });
  f.action = { type: 'gazeSwap', t: 0, other: t, A: snap(f), B: snap(t) };
  t.action = { type: 'swapped', t: 0, by: f };
  t.shielding = false; f.vx = f.vy = t.vx = t.vy = 0;
  for (const g of [f, t]) {
    painTexts.push({ x: g.x, y: g.y - 150, t: 0.9, max: 0.9, text: 'SWAP!', big: true });
    burst(g.x, g.y - 70, [GAZE.color, '#ffffff'], 18, 0, Math.PI, 320, { grav: 0 });
    auraWaves.push({ x: g.x, y: g.y - 50, t: 0, dur: 0.35, max: 80, color: GAZE.color });
  }
  hitstop = Math.max(hitstop, 0.08); shake = Math.max(shake, 8);
  sfx.parry(); sfx.clash(false);
}
function stepGazeSwap(f, a, dt) {
  const t = a.other, A = a.A, B = a.B;
  if (!t || t.respawnTimer > 0 || !fighters.includes(t) || !t.action || t.action.type !== 'swapped') { f.action = null; return; }
  if (a.t < SWAP.tele) {                                          // the tell: a red line between them, eyes flashing
    Object.assign(f, { x: A.x, y: A.y, vx: 0, vy: 0 }); Object.assign(t, { x: B.x, y: B.y, vx: 0, vy: 0 });
    // AFTERIMAGES: each of them flickers up at the spot they're about to land in - you can see exactly where you're going
    a.ghostT = (a.ghostT || 0) - dt;
    if (a.ghostT <= 0) {
      a.ghostT = 0.035;
      ghosts.push({ fig: { ...figureOf(f), x: B.x, y: B.y }, life: 0.3, max: 0.3, color: GAZE.color });
      ghosts.push({ fig: { ...figureOf(t), x: A.x, y: A.y }, life: 0.3, max: 0.3, color: '#ffffff' });
    }
    return;
  }
  if (!a.went) { a.went = true; sfx.vanish(1.2); for (const g of [f, t]) { ring(g.x, g.y - 45); hellBurst(g.x, g.y - 50, 10, 320); } }
  const u = clamp((a.t - SWAP.tele) / SWAP.travel, 0, 1), e = u * u * (3 - 2 * u);   // smooth in and out
  const arc = (k, h) => Math.sin(k * Math.PI) * h;
  f.x = lerp(A.x, B.x, e); f.y = lerp(A.y, B.y, e) - arc(u, SWAP.arcHigh);         // he arcs OVER
  t.x = lerp(B.x, A.x, e); t.y = lerp(B.y, A.y, e) - arc(u, SWAP.arcLow);          // they pass UNDER
  f.vx = f.vy = t.vx = t.vy = 0;
  for (const g of [f, t]) ghosts.push({ fig: figureOf(g), life: 0.22, max: 0.22, color: GAZE.color });   // red streaks along the way
  if (u >= 1) {                                                    // ARRIVED: in each other's places
    Object.assign(f, { x: B.x, y: B.y, vx: B.vx, vy: B.vy, ground: B.ground, onPlatform: B.onPlatform });
    Object.assign(t, { x: A.x, y: A.y, vx: A.vx, vy: A.vy, ground: A.ground, onPlatform: A.onPlatform });
    f.action = null; t.action = null;
    f.face = Math.sign(t.x - f.x) || f.face; t.face = -f.face;
    // A FIGHTING CHANCE: whoever he swapped into his old spot (often out over the pit) gets +3 Z VANISHES until they're back
    // on the stage or KO'd - so the swap-off-the-stage kill isn't a sure thing
    if (!t.minion && !allies(f, t) && !t.ground) { t.swapBonus = GAZE.swapBonus; painTexts.push({ x: t.x, y: t.y - 150, t: 0.8, max: 0.8, text: '+' + GAZE.swapBonus + ' Z VANISH', big: false }); }
    for (const g of [f, t]) { ring(g.x, g.y - 45); burst(g.x, g.y - 50, [GAZE.color, '#ffffff'], 14, 0, Math.PI, 380, { grav: 0 }); }
    shake = Math.max(shake, 8);
  }
}
function updateGaze(f, dt) {
  f.gazeCD = Math.max(0, (f.gazeCD || 0) - dt);
  if (f.ground) f.hbAirUsed = false;                             // (the air headbutt's boost comes back on landing)
  if (!f.gazeMark) return;
  f.gazeMark.time -= dt;
  const t = f.gazeMark.t;
  if (f.gazeMark.time <= 0 || !t || t.respawnTimer > 0 || !fighters.includes(t)) f.gazeMark = null;
}
// red eye over whoever he's marked
function drawGazeMarks() {
  for (const f of fighters) {
    const m = f.gazeMark;
    if (!m || !m.t || m.t.respawnTimer > 0 || clashIsLight(m.t.action)) continue;
    const t = m.t, x = t.x + 18, y = t.y - hurtH(t) - 18;
    const blink = m.time < 1.5 && Math.floor(m.time * 8) % 2;
    ctx.save(); ctx.globalAlpha = blink ? 0.35 : 0.95;
    ctx.fillStyle = '#1a0000'; ctx.beginPath(); ctx.ellipse(x, y, 10, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = GAZE.color; ctx.beginPath(); ctx.ellipse(x, y, 8, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#000000'; ctx.beginPath(); ctx.ellipse(x, y, 1.6, 4, 0, 0, Math.PI * 2); ctx.fill();   // slit pupil
    ctx.restore();
  }
}

function gainDemon(f) {
  const was = f.demon || 0;
  f.demon = Math.min(100, was + DEMON_METER.gain);
  if (was < 100 && f.demon >= 100) {                          // meter just filled: DEMON!
    painTexts.push({ x: f.x, y: f.y - 140, t: 0.8, max: 0.8, text: 'DEMON CLONE READY!', big: true });
    hellBurst(f.x, f.y - 50, 30, 600); ring(f.x, f.y - 50); sfx.parry();
  }
}
function stepHellGrab(f, a) {
  if (a.phase !== 'active') return false;
  const gx = f.x + f.face * 62, gy = f.y - 58;
  if (Math.random() < 0.5) burst(gx, gy, HELLFIRE, 1, 0, Math.PI, 120, { grav: 0 });
  for (const t of fighters) {
    if (t === f || allies(f, t) || t.respawnTimer > 0 || t.halo > 0 || isIntangible(t) || unstoppable(t) || rockCommitted(t)) continue;
    const ta = t.action;
    if (ta && ['grabbed', 'holding', 'thrown', 'whipped', 'ultVictim', 'ultSeq', 'timeStop'].includes(ta.type)) continue;
    if (!circleHitsFighter(gx, gy, 40, t)) continue;   // (Hell Grab reach: raised a bit, 34 -> 40)
    if (grabParried(f, t, gx, gy)) return true;
    // CAUGHT: straight into a hold - now any direction throws them (shields don't stop it)
    t.shielding = false; t.face = -f.face; t.vx = t.vy = 0;
    t.action = { type: 'grabbed', t: 0, holder: f, escape: 1.2 + t.damage * 0.015 };
    f.action = { type: 'holding', t: 0, victim: t, pummelCD: 0, hellHold: true };   // (J = straight into his combo)
    f.vx = 0;
    sfx.grab(); hitstop = Math.max(hitstop, 0.08); shake = Math.max(shake, 6);
    hellBurst(gx, gy, 16, 400);
    return true;
  }
  return false;
}
// ---------------- HELLFIRE CHARGE SHOT (side K) - Samus's Charge Shot ----------------
// Press side K: he starts gathering a ball of hellfire between his palms (CHARGE_SHOT.full seconds to max).
//   - IN THE AIR: he floats down slowly while he charges (CHARGE_SHOT.airTime a jump) and can drift; landing carries on charging
//   - press K again while charging = FIRE it at whatever charge it has
//   - shield / dodge / Z-vanish / jump / move (or grab) = stop charging but KEEP the charge for later
//   - get HIT while charging = the charge is LOST
//   - reach full charge = he stops by himself and HOLDS it (the orb glows in his hand) until the next
//     side K, which fires it instantly
// The more charge, the bigger, faster and harder-hitting the shot.
const CHARGE_SHOT = { full: 1.25, airTime: 1.4, airFall: 110, airDrift: 0.5,
  min: { dmg: 4,  base: 200, growth: 2,   r: 9,  speed: 1000 },
  max: { dmg: 24, base: 540, growth: 7.6, r: 27, speed: 1350 } };
function fireChargeShot(f, a) {
  const c = clamp(f.cshot || 0, 0, 1), L = k => lerp(CHARGE_SHOT.min[k], CHARGE_SHOT.max[k], c);
  spawnShot(f, { x: 36, y: -64, vx: L('speed'), vy: 0, r: L('r'), dmg: L('dmg'), base: L('base'), growth: L('growth'), angle: 35, life: 1.5 }, 1);
  const s = projectiles[projectiles.length - 1];
  s.color = c >= 1 ? '#ff2a2a' : '#c41010'; s.hellShot = c;
  f.vx -= f.face * (60 + 320 * c);                           // recoil
  hellBurst(f.x + f.face * 36, f.y - 64, 10 + Math.round(20 * c), 300 + 300 * c);
  shake = Math.max(shake, 3 + 10 * c); sfx.beam(0.3 + 0.6 * c);
  if (c >= 1) {
    impactFrame = Math.max(impactFrame, 0.06); impactAt = { x: f.x + f.face * 36, y: f.y - 64, ang: 0, all: false, focus: true };
    painTexts.push({ x: f.x, y: f.y - 130, t: 0.5, max: 0.5, text: 'HELLFIRE!', big: true });
  }
  f.cshot = 0;
  a.charging = false; a.phase = 'end'; a.t = 0; a.hit.add('shot');
  a.poseOverride = { ...COLBALIAS_MOVES.hellMissile.strike };
}
function stepChargeShot(f, a, dt, inp) {
  if (a.phase !== 'active') return false;
  if (!a.init) {
    a.init = true; a.dirReleased = !inp.dir;
    if ((f.cshot || 0) >= 1) { fireChargeShot(f, a); return true; }   // already full: fire straight away
    a.charging = true;
  }
  // CHARGING
  if (f.ground) f.vx = approach(f.vx, 0, FRICTION * dt);
  else {                                                     // floating: slow fall, and the stick drifts him instead of cancelling
    f.shotAir = (f.shotAir || 0) + dt; if (f.shotAir < CHARGE_SHOT.airTime) f.vy = Math.min(f.vy, CHARGE_SHOT.airFall);
    f.vx = approach(f.vx, inp.dir * f.stats.airSpeed * CHARGE_SHOT.airDrift, AIR_DRAG * (inp.dir ? 3 : 1) * dt); a.dirReleased = false;
  }
  const was = f.cshot || 0;
  f.cshot = Math.min(1, was + dt / CHARGE_SHOT.full);
  const w = Math.sin(f.anim * 60) * 0.04 * f.cshot;
  a.poseOverride = { ...COLBALIAS_MOVES.hellMissile.wind, lean: COLBALIAS_MOVES.hellMissile.wind.lean + w };
  if (Math.random() < dt * 40) {                             // hellfire being sucked into his hands
    const ang = Math.random() * Math.PI * 2, d = 60;
    particles.push({ x: f.x + f.face * 22 + Math.cos(ang) * d, y: f.y - 62 + Math.sin(ang) * d, vx: -Math.cos(ang) * d * 5, vy: -Math.sin(ang) * d * 5,
                     life: 0.2, max: 0.2, size: 1, color: Math.random() < 0.3 ? '#ffffff' : '#ff2a2a', type: 'bit', grav: 0 });
  }
  if (f.cshot >= 1) {                                        // FULL: stops by himself and holds it
    a.charging = false; f.action = null;
    ring(f.x + f.face * 22, f.y - 62); hellBurst(f.x + f.face * 22, f.y - 62, 14, 300);
    painTexts.push({ x: f.x, y: f.y - 130, t: 0.5, max: 0.5, text: 'FULL CHARGE!', big: false });
    sfx.parry();
    return true;
  }
  if (!inp.dir) a.dirReleased = true;
  // CANCEL (keeps the charge): shield / dodge / vanish, jump, grab, or start moving
  if (inp.blockTap || inp.blockHeld || inp.jumpTap || inp.grabTap || (a.dirReleased && inp.dir)) {
    a.charging = false; f.action = null;
    return true;
  }
  // press K again = fire it now
  if (inp.spcTap && a.t > 0.08) { f.spcBuf = 0; fireChargeShot(f, a); return true; }
  return true;
}
function stepHellwave(f, a) {
  if (a.phase !== 'active') return false;
  if (!a.decided) {
    a.decided = true;
    if ((f.demon || 0) >= 100) {                              // HELLWAVE: dump the whole meter
      a.wave = true; a.waveHit = new Set();
      f.demon = 0;
      auraWaves.push({ x: f.x, y: f.y - 50, t: 0, dur: 0.3, max: DEMON_METER.radius, color: DEMON_METER.color });
      auraWaves.push({ x: f.x, y: f.y - 50, t: -0.06, dur: 0.3, max: DEMON_METER.radius * 0.7, color: '#1a0000' });
      painTexts.push({ x: f.x, y: f.y - 140, t: 0.8, max: 0.8, text: 'HELLWAVE!', big: true });
      shake = Math.max(shake, 12); impactFrame = Math.max(impactFrame, 0.08); impactAt = { x: f.x, y: f.y - 50, ang: 0, all: true, focus: true, invert: true };
      hellBurst(f.x, f.y - 50, 40, 700); sfx.parry(); sfx.beam(0.6);
    } else summonShadowClone(f);
  }
  if (a.wave) {                                               // the wave grows out and freezes anyone it touches
    const r = lerp(30, DEMON_METER.radius, clamp(a.t / 0.3, 0, 1));
    ubSweep(f, f.x, f.y - 50, r, 6, f.face, a, 'wave');
    for (const t of fighters) {
      if (t === f || allies(f, t) || t.respawnTimer > 0 || a.waveHit.has(t) || isIntangible(t)) continue;
      if (circleHitsFighter(f.x, f.y - 50, r, t)) {
        a.waveHit.add(t);
        t.damage += 6 * COLBALIAS_TUNE.dmg; if (!t.transformed) t.ult = Math.min(ULT_MAX, (t.ult || 0) + 6);
        freezeInTime(t, DEMON_METER.freeze, 'FROZEN IN HELL!', true);
      }
    }
  }
  return false;
}

// ---------------- SHADOW CLONES (The Boss) ----------------
// Down K (ground OR air) summons a pitch-black copy of him with burning eyes that FIGHTS FOR HIM: it's a
// real fighter on his team (runs, jumps, attacks, gets hit, gets launched) driven by a FERAL average-level
// AI that only ever chases the opponent and attacks - it never blocks or dodges. Keep pressing it to
// summon more (up to CLONE.max at once). They're deliberately beatable one at a time:
//   - every clone attack has an extra wind-up (their eyes flash white just before it lands) so you can react
//   - they hit for less than half his damage and much less knockback
//   - they're light: they fly off from hits, and fall apart on their 3rd hit (CLONE.hits) or after CLONE.life seconds
// ...but several at once slowly overwhelm you.
// ONE clone at a time: HALF as strong as Colbalias (its power, below), JUST AS FAST (his stats, no extra
// startup), a QUARTER as durable (bursts after 25% damage), and takes 1.5x knockback (lighter).
// (the ARCADE BOSS feels ALL of it: his clones' damage comes back to him in full)
const cloneLink = (o, c) => c && c.scyClone ? 0 : o && o.char === 'COLBY' ? 1 : o && o.arcadeBoss ? CLONE.bossLink : CLONE.link;   // (Colby feels ALL of his mirror's damage - just no knockback)
const CLONE = { max: 1, cd: 0.25, life: 20, delay: 0, dmg: 1, kb: 1, kbTaken: 1.5, hits: 3, slow: 1.3, link: 0.25, bossLink: 0.5 };   // link = the share of a clone's damage Colbalias takes (was half; the arcade boss: was ALL of it)   // ONE clone at once (was two); it bursts on its 3rd hit (was the 2nd)
// TRANSFORMED Colbalias: one MORE clone out at once, and each one takes one more hit before it bursts
// how many fighters he's actually up against (his own TEAM doesn't count - only the people he has to fight)
const colbFoes = owner => owner ? fighters.slice(0, REAL_FIGHTERS).filter(o => o !== owner && !o.out && !allies(owner, o)).length : Math.max(1, REAL_FIGHTERS - 1);
const cloneMax = owner => Math.min(7, CLONE.max + (owner && owner.transformed ? 1 : 0) + (owner && owner.arcadeBoss ? ARCADE_BOSS.clones : 0)   // (the ARCADE final boss: more, by difficulty)
                          + Math.max(0, colbFoes(owner) - 1));   // (+1 for every OPPONENT past the first - 7 at most)
// BIGGER LOBBIES: one more hit per fighter past two (3 in the match = +1, 4 = +2)
const cloneHitsMax = c => CLONE.hits + (c.owner && c.owner.transformed ? 1 : 0);   // (multiplayer clones: no tougher than in a 1v1)
// Summoning a clone costs one of his blue Z-vanish dots (they only refill on the ground) - no endless spam
const cloneStats = () => { const s = { ...DEFAULT_STATS, ...CHARACTERS.COLBALIAS.stats }; s.weight = (s.weight || 1) / CLONE.kbTaken; return s; };
// While COLBALIAS IS TRANSFORMED his clones turn vicious: faster on their feet, faster attacks, and their
// hits do more damage and knockback
const CLONE_RAGE = { move: 1.4, attackSpeed: 1.35, power: 1.5 };   // (his clones while he's in SAGE MODE: faster, quicker and harder-hitting too)
// INVERSE NINJA LAW: the more clones he has out, the weaker EACH one is. A lone clone is a real threat;
// three at once are disposable mooks you juggle and swat away while you fight him.
//   [clones out] -> power = damage/knockback they deal, hp = how much % they can take before they burst
const NINJA_LAW = { 1: { power: 0.3, hp: 25 }, 2: { power: 0.3, hp: 25 }, 3: { power: 0.3, hp: 25 } };   // each clone: under a third of his strength (and he's weak), bursts at 25%
// Clones can NEVER break up a grab or a clash - anyone's. Whoever is being held / thrown / dragged, whoever is
// doing the holding, and both fighters in a clash are completely off-limits to them.
function cloneShielded(att, t) {
  if (!att || !att.minion || !t) return false;
  const ta = t.action;
  if (ta && (ta.holder || ta.type === 'clash' || ta.type === 'holding')) return true;   // held / clashing
  return fighters.some(g => g !== t && g.action && g.action.holder === t);           // holding someone
}
function cloneCount(owner) { return fighters.filter(c => c.minion && c.owner === owner && !c.strikeClone && !c.dead && !(c.poofT > 0)).length; }   // (summoned clones only)
function ninjaLaw(owner) { return NINJA_LAW[clamp(cloneCount(owner), 1, 3)]; }
// Blown away: the clone is knocked back hard by one mighty blow, then bursts into a puff of smoke
function smashClone(hero, c) {
  if (c.dead || c.poofT > 0) return;
  const dir = Math.sign(c.x - hero.x) || hero.face;
  c.poofT = 0.16;                                         // gone in a blink
  c.action = { type: 'hitstun', t: 0, dur: 1 };
  c.vx = dir * 1300; c.vy = -420; c.ground = false; c.y -= 2;
  c.hitFlash = 0.16;
  const hx = (hero.x + c.x) / 2, hy = c.y - 55;
  particles.push({ x: hx, y: hy, vx: 0, vy: 0, life: 0.1, max: 0.1, r: 22, type: 'impact' });
  burst(hx, hy, ['#ffffff', '#ffd23f'], 16, dir > 0 ? 0 : Math.PI, 0.6, 700, { grav: 0 });
  hitstop = Math.max(hitstop, 0.07); shake = Math.max(shake, 9);
  painTexts.push({ x: c.x, y: c.y - 120, t: 0.45, max: 0.45, text: 'POOF!', big: false });
  sfx.hit(0.8);
}
// MORE THAN A 1v1 (3+ fighters, teams too): the hit-freezes, slow motion and x-rays stop EVERYONE, every time anyone lands
// anything - with 4 players the game was frozen over a quarter of the time, which felt like slowdown and input lag. So there:
// a hit only freezes for a blink (freezeK of it, never more than freezeMax), and there's no slow motion (except GAME!), no x-ray
// and no impact frames. 1v1 is untouched. (Decided only by how many fighters there are: the same for everyone online.)
const PARTY = { freezeK: 0.3, freezeMax: 0.03, rs: 1.5, ghosts: 16, bits: 140 };   // (rs / ghosts / bits: how sharp it's drawn, the most after-images, and how many sparks before it thins them out)
const partyMatch = () => REAL_FIGHTERS > 2;
let REAL_FIGHTERS = 2;                                   // fighters[0..N-1] are the players (2-8); anything after is a clone
const teamOf = f => (f && f.owner) || f;
// on the same side: the same fighter (or his clones), or - in a TEAMS match - the same team
const allies = (a, b) => {
  if (!a || !b) return false;
  const A = teamOf(a), B = teamOf(b);
  return A === B || (matchTeams && A.team !== undefined && A.team === B.team);
};
function nearestFoe(f) {
  let best = null, bd = Infinity;
  for (const t of fighters) {
    if (allies(t, f) || t.respawnTimer > 0 || t.dead || t.out || t.poofT > 0) continue;
    const d = Math.abs(t.x - f.x) + Math.abs(t.y - f.y) * 0.5;
    if (d < bd) { bd = d; best = t; }
  }
  return best;
}
// The clones' moveset: the SAME moves as Colbalias - just slower (CLONE.slow) and hitting much softer (their power
// comes from the Inverse Ninja Law, see powerOf). They can't make clones of their own, so: J = his old Hell Flurry
// string, up K = the launch headbutt with no helper, side K = the Red Chidori with no helper (no charging), and
// neutral / down K = HELL MISSILES (their ranged attack).
let cloneMoves = null;
function getCloneMoves() {
  if (cloneMoves) return cloneMoves;
  cloneMoves = {};
  const src = COLBALIAS_MOVES, S = CLONE.slow;
  // his clones have EVERYTHING he has (slower and weaker) - the clone string, the clone weapons, the Red Chidori, the
  // Hell Missile... - except his ultimates, the Demon's Gaze and summoning more clones (their down K = a Hell Missile)
  const from = { upGround: 'hbUpJ', downRanged: 'hellMissile', downGround: 'hellSweep' };   // (down J: a HELL SWEEP - not the detonation that killed them)
  for (const k of ['counter', 'jab', 'jab2', 'jab3', 'jab4', 'sideGround', 'upGround', 'downGround', 'dashAttack', 'nair', 'fair', 'bair', 'uair', 'dair',
                   'upRanged', 'sideRanged', 'neutralRanged', 'downRanged']) {
    const m = src[from[k] || k];
    cloneMoves[k] = { ...m, charge: false, chargedHit: undefined, slowmoHit: undefined, startup: m.startup * S + CLONE.delay, endlag: m.endlag * S + 0.05,
      hitboxes: (m.hitboxes || []).map(h => ({ ...h, dmg: Math.round(h.dmg * CLONE.dmg * 10) / 10, base: h.base * CLONE.kb, growth: h.growth * CLONE.kb * 0.8, xray: undefined })) };
  }
  return cloneMoves;
}
const AI_FERAL = { think: 0.26, defend: 0, aggro: 1, combo: 0.5, mash: 5 };  // average-or-slower reactions, pure aggression
// DOWN K: up to TWO clones a press, if there's room - each one costs a Z vanish dot, and he still can't go past his
// limit (1 in a 1v1 - more transformed / in bigger lobbies; a FULL D-E-M-O-N meter lets ONE more out past it). Room (or dots)
// for only one: just the one.
// ---------------- COLBY'S MIRROR (the scythe's power) ----------------
// While his scythe lies on the ground, the spirit sealed in it steps out: a MIRROR of Colby, on the far side of the scythe,
// doing everything he does reflected - every step, jump and bare-handed move, from the other side (it's driven by his own
// inputs, left and right flipped, with its own body - so it can fall off the stage if he can't steer it back). Whatever it
// takes, he takes (no knockback). Picking the scythe back up puts it away; if it dies, it's back the next time the scythe
// hits the ground. And his ultimate: it's there too - the same God of Combat from the OTHER side, every hit twice, and the
// last one sends them straight UP. (Lore: it's the spirit that makes Colbalias when Colby fuses with the scythe.)
const mirrorOf = f => fighters.find(c => c.mirror && c.owner === f && !c.dead) || null;
function mirrorInput(c) {
  const o = c.owner, i = o && o.lastInp; if (!i) return emptyInput();
  const m = { ...i, dir: -(i.dir || 0), ultTap: false, ultHeld: false };
  if (i.flyTap) m.flyTap = -i.flyTap;
  if (i.cFlick) m.cFlick = { ...i.cFlick, dir: -(i.cFlick.dir || 0) };
  return m;
}
function colbyMirrorTick(f) {
  const s = scythes.find(q => q.owner === f && q.state === 'stuck' && q.weapon === 'scythe');
  let c = mirrorOf(f);
  if (s && !c && f.mirrorFor !== s) {                                // the scythe's down: the MIRROR steps out of it
    f.mirrorFor = s;
    c = makeFighter({ name: 'MIRROR', color: '#6a0a1a', energy: f.energy, x: s.x, controller: 'mirror', char: 'COLBY' });   // (it steps out of the SCYTHE - its other half)
    c.minion = true; c.mirror = true; c.owner = f;
    equipWeapon(c, null);
    c.look = { ...c.look, body: '#3a0d12', headColor: '#7a0b0b', longHair: '#4a4248', demonEyes: true };   // (Colbalias's colours: it's his spirit)
    c.stats = { ...f.stats };
    c.y = Math.min(s.y + 10, STAGE.y); c.vx = 0; c.vy = -260; c.face = -f.face; c.ground = false; c.halo = 0; c.invuln = 0.3;   // (rising up out of the blade)
    for (let k = 0; k < 2; k++) ghosts.push({ fig: figureOf(c), life: 0.35 + k * 0.15, max: 0.35 + k * 0.15, color: k ? '#ff1a1a' : '#ffffff' });
    c.stocks = Infinity; c.ult = 0; c.life = Infinity; c.cpuLevel = null; c.damage = 0;
    fighters.push(c);
    burst(c.x, c.y - 50, ['#1a0000', '#7a0b0b', '#ff1a1a', '#ffffff'], 24, 0, Math.PI, 420, { grav: 0 }); ring(s.x, s.y - 20);
    painTexts.push({ x: c.x, y: c.y - 130, t: 0.6, max: 0.6, text: 'MIRROR', big: false }); sfx.vanish(0.6);
  }
  // his ULTIMATE: the mirror does it too, from the other side
  if (c && f.action && f.action.type === 'reaperGod' && !(c.action && c.action.type === 'rgEcho')) { c.action = { type: 'rgEcho', t: 0 }; c.invuln = 99; }
}
const rgEchoOf = f => fighters.find(c => c.mirror && c.owner === f && !c.dead && c.action && c.action.type === 'rgEcho') || null;
// ---------------- COLBY'S TRANSFORMATION: THE SCYTHE CLONE ----------------
// A full meter + I: Colby stays himself (same moves, same stats) and a second Colby steps out beside him, scythe in hand, and
// fights WITH him for as long as the transformation lasts. All it cares about is keeping HIS combo going:
//   - it gets round to the far side of whoever he's fighting, so they're always between the two of them
//   - while they're stunned it fills the gaps - it lets Colby's own hits land, and cuts in when they're flying away from him or
//     about to recover (from too far off it WARPS in behind them)
//   - whatever it lands never sends them away: it knocks them back in front of COLBY, up to his height (see scyCloneSetUp)
//   - it hits for a lot less than he does, can't crit, and each of its hits in a row stuns for less, so it can't hold anyone forever
// It can be hit and knocked about (none of it hurts Colby). THE PRICE: while he's transformed, he AND the clone take 1.35x
// knockback (COLBY_TF_KB). Knocked off the stage, it re-forms next to him a moment later. The
// meter running out, a KO, or cashing the meter in for the ultimate = it's gone.
const SCY_CLONE = { power: 0.3, reform: 1.5, front: 74, stun: 0.5, decay: 0.85, stunMin: 0.15, chain: 1.2, maxPct: 60,
                    rest: 1.1, warpCD: 0.9, warpFrom: 190, colors: ['#ffffff', '#c9b8ff', '#8a6bff'] };
const scyCloneOf = f => fighters.find(c => c.scyClone && c.owner === f && !c.dead) || null;
let scyMoves = null;
function scyCloneMoves() {                                         // Colby's scythe moves with no charging, crits or launch of their own
  if (scyMoves) return scyMoves;
  scyMoves = { ...COLBY_MOVES };
  for (const k of ['neutralRanged', 'scythe2', 'scythe3', 'downRanged', 'nairR', 'fairR', 'bairR', 'dairR', 'upRanged'])
    scyMoves[k] = { ...COLBY_MOVES[k], charge: false, hitboxes: COLBY_MOVES[k].hitboxes.map(h => ({ ...h, base: Math.min(h.base, 260), growth: 0, noCrit: true, xray: undefined })) };
  return scyMoves;
}
function scyCloneFx(x, y) {
  burst(x, y - 50, SCY_CLONE.colors, 22, 0, Math.PI, 420, { grav: 0 }); ring(x, y - 45);
  if (!playClonePoof()) sfx.whoosh(true);
}
function summonScytheClone(f) {
  if (scyCloneOf(f)) return;
  f.scyBack = 0;
  const c = makeFighter({ name: 'SCYTHE CLONE', color: f.color, energy: f.energy, x: f.x, controller: 'scyClone', char: 'COLBY' });
  c.minion = true; c.scyClone = true; c.owner = f; c.alt = f.alt;
  c.look = { ...lookFor('COLBY', f.alt), timeStop: false };        // (exactly him - it just has no TIME meter)
  c.moveset = scyCloneMoves(); c.stats = { ...f.stats };
  c.x = f.x - f.face * 46; if (f.ground) { const S = f.onPlatform || STAGE; if (!wideFloor()) c.x = clamp(c.x, S.x + 8, S.x + S.w - 8); }
  c.y = f.y; c.vx = 0; c.vy = Math.min(f.vy, 0); c.face = f.face; c.ground = f.ground; c.onPlatform = f.onPlatform; c.halo = 0; c.invuln = 0.4;
  c.stocks = Infinity; c.ult = 0; c.life = Infinity; c.cpuLevel = null;
  fighters.push(c);
  scyCloneFx(c.x, c.y);
}
// (each step, for Colby: it got knocked out of the fight while he's still transformed - it re-forms beside him)
function scyCloneTick(f, dt) {
  if (!f.transformed || (f.ult || 0) <= 0 || ultRunning() || scyCloneOf(f)) return;
  f.scyBack = (f.scyBack || 0) + dt;
  if (f.scyBack >= SCY_CLONE.reform) summonScytheClone(f);
}
// (each step, for the clone: is it time to go?)
function scyCloneLife(c, dt) {
  const o = c.owner;
  c.damage = Math.min(c.damage, SCY_CLONE.maxPct);                 // (never so hurt that one hit sends it flying)
  if (c.poofT > 0) { c.poofT -= dt; if (c.poofT <= 0) killMinion(c); return; }
  if (!o || o.out || o.respawnTimer > 0 || !fighters.includes(o) || !o.transformed || (o.ult || 0) <= 0) { scyCloneFx(c.x, c.y); killMinion(c, true); }
  else if (c.x < BLAST.left + 40 || c.x > BLAST.right - 40 || c.y > BLAST.bottom - 40 || c.y < BLAST.top + 40) killMinion(c);
}
// Its hit landed clean: they're knocked to right in front of COLBY - on whichever side of him they are, up to his height
function scyCloneSetUp(c, t) {
  const o = c.owner; if (!o || o.respawnTimer > 0 || o.out || !fighters.includes(o)) return;
  t.scyN = time - (t.scyAt ?? -9) < SCY_CLONE.chain ? (t.scyN || 0) + 1 : 0; t.scyAt = time;
  const T = Math.max(SCY_CLONE.stunMin, SCY_CLONE.stun * Math.pow(SCY_CLONE.decay, t.scyN));
  const side = Math.sign(t.x - o.x) || o.face, gx = clamp(o.x + side * SCY_CLONE.front, stageL() + 10, stageR() - 10);
  t.vx = clamp((gx - t.x) * LAUNCH_DECAY / (1 - Math.exp(-LAUNCH_DECAY * T)), -1500, 1500);
  const rise = clamp(t.y - (o.y - (o.ground ? 45 : 10)), 26, 260);
  t.vy = -Math.min(1100, Math.sqrt(2 * GRAVITY * HITSTUN_GRAVITY * rise) * 1.15);
  if (t.ground) { t.ground = false; t.y -= 2; }
  t.action.dur = T;
}
// Its brain
function scyCloneInput(c) {
  const inp = emptyInput(), o = c.owner, B = c.scyAI || (c.scyAI = { wait: 0.25, warp: 0 });
  B.wait = Math.max(0, B.wait - STEP); B.warp = Math.max(0, B.warp - STEP);
  if (!o || c.dead) return inp;
  inp.jumpHeld = c.vy < 0;                                         // (always its full jumps)
  const L = stageL(), R = stageR(), mid = (L + R) / 2;
  if (!c.ground && (c.x < L || c.x > R)) {                         // off the stage: get back
    inp.dir = Math.sign(mid - c.x);
    if (c.vy > 0 && c.y > STAGE.y - 90 && !c.action) {
      if (c.airJumps > 0) inp.jumpTap = inp.jumpHeld = true;
      else if (!c.upSpecialUsed) inp.up = inp.spcTap = true;
    }
    return inp;
  }
  let t = null, bd = Infinity;                                     // whoever Colby's fighting
  for (const q of fighters) {
    if (q.minion || allies(q, c) || q.respawnTimer > 0 || q.out || q.dead || q.halo > 0) continue;
    const d = Math.hypot(q.x - o.x, q.y - o.y) - (q.action && q.action.type === 'hitstun' ? 150 : 0);
    if (d < bd) { bd = d; t = q; }
  }
  if (!t || ultRunning()) return inp;
  const ta = t.action, stunned = !!(ta && ta.type === 'hitstun'), left = stunned ? ta.dur - ta.t : 0;
  const side = Math.sign(t.x - o.x) || o.face;
  const tx = t.x + t.vx * 0.08, ty = t.y + (t.ground ? 0 : t.vy * 0.08);
  const dx = tx - c.x, ax = Math.abs(dx), dy = ty - c.y, face = Math.sign(dx) || c.face;
  // get round to the far side of them (never off the edge)
  const goal = clamp(tx + side * 90, L + 34, R - 34);
  if (Math.abs(goal - c.x) > 22) inp.dir = Math.sign(goal - c.x);
  // hands off: he's holding them / they're in a clash, he has them locked in his string, or they can't be hit
  if (cloneShielded(c, t) || (ta && (ta.locked || ta.crit)) || isIntangible(t) || beingUlted(t)) return inp;
  const oa = o.action, his = !!(oa && oa.type === 'attack' && oa.phase !== 'end' && Math.hypot(o.x - t.x, o.y - t.y) < 150);
  if (his && !(stunned && left < 0.14)) return inp;                // (his own hit is on its way: let it land)
  if (!stunned && B.wait > 0) return inp;                          // (nobody stunned: it picks its moments)
  const ca = c.action, onward = ca && ca.type === 'attack' && ca.move.combo && ca.phase !== 'startup' && ca.hit.size > 0;
  if (ca && ca.type !== 'land' && !onward) return inp;
  if (stunned && !ca && left > 0.12 && B.warp <= 0 && Math.hypot(dx, dy) > SCY_CLONE.warpFrom && tx > L + 30 && tx < R - 30) {   // too far off: WARP in behind them
    B.warp = SCY_CLONE.warpCD;
    ghosts.push({ fig: figureOf(c), life: 0.25, max: 0.25, color: '#8a6bff' });
    c.x = clamp(tx + side * 62, L + 20, R - 20); c.y = Math.min(ty, STAGE.y); c.vx = 0; c.vy = 0; c.squat = 0; c.face = -side;
    c.ground = t.ground; c.onPlatform = t.ground ? t.onPlatform : null;
    burst(c.x, c.y - 50, SCY_CLONE.colors, 10, 0, Math.PI, 300, { grav: 0 }); if (sfx.vanish) sfx.vanish(0.5);
    return scyCloneSwing(c, inp, B);
  }
  if (c.ground) {
    if (ax < 145 && dy > -75) { c.face = face; return scyCloneSwing(c, inp, B); }                          // the scythe string
    if (stunned && ax < 60 && dy > -190 && !c.upSpecialUsed) { inp.up = true; return scyCloneSwing(c, inp, B); }   // right above it: Harvest Spin
    if (dy < -75 && ax < 220 && c.squat <= 0) { inp.jumpTap = inp.jumpHeld = true; inp.dir = face; }        // up after them
  } else if (Math.abs(dy) < 95) {
    if (ax < 85) return scyCloneSwing(c, inp, B);                                                          // Crescent Wheel, all round it
    if (ax < 135) { c.face = face; scyCloneSwing(c, inp, B); inp.dir = face; return inp; }                  // Sky Reaper
  } else if (dy < -95 && stunned && ax < 200 && c.vy > -150 && c.airJumps > 0) { inp.jumpTap = inp.jumpHeld = true; inp.dir = face; }
  return inp;
}
function scyCloneSwing(c, inp, B) {
  inp.dir = 0; inp.spcTap = true; B.wait = SCY_CLONE.rest * (0.8 + Math.random() * 0.6);
  return inp;
}
function summonShadowClone(f) {
  if ((f.cloneCD || 0) > 0) { burst(f.x, f.y - 50, ['#3a0000', '#6e6e78'], 8, 0, Math.PI, 200, { grav: 0 }); return; }   // too soon: a puff of smoke
  let made = 0;
  for (let k = 0; k < 2; k++) {
    const extra = !made && cloneCount(f) === cloneMax(f) && (f.demon || 0) >= 100 && !f.minion;   // (the meter's only spent when he actually goes past - and only ONE past his limit, ever; !made: it takes its own press, so a normal summon never burns the meter)
    if ((cloneCount(f) >= cloneMax(f) && !extra) || !canAirDodge(f)) break;           // too many / no dots left
    if (extra) {                                              // DEMON CLONE: the extra one - the meter empties
      f.demon = 0;
      painTexts.push({ x: f.x, y: f.y - 140, t: 0.8, max: 0.8, text: 'DEMON CLONE!', big: true });
      hellBurst(f.x, f.y - 50, 24, 500); ring(f.x, f.y - 50); sfx.parry();
    }
    f.dodgeCount = Math.min(airDodgeMax(f) + FATIGUE_MAX, f.dodgeCount + 1); f.dodgeRecover = DODGE_RECOVER;   // (each one uses up a Z-vanish dot)
    const c = makeFighter({ name: 'CLONE', color: '#5a0a0a', energy: '#ff1a1a', x: f.x, controller: 'minion', char: 'COLBALIAS' });
    c.minion = true; c.owner = f;
    c.moveset = getCloneMoves();
    c.stats = cloneStats();
    c.look = f.arcadeBoss ? colbVariantLook(colbVariant(f)) : { ...f.look, bossAura: null, smoke: false, demonMeter: false };   // (the BONUS BOSS: each clone from another universe)
    c.x = f.x - f.face * (k ? 30 : 8); c.y = f.y; c.vx = f.face * (k ? 160 : 300); c.vy = f.ground ? (k ? -380 : 0) : Math.min(f.vy, 0);   // (the second one pops out behind him with a hop)
    c.face = f.face; c.ground = f.ground && !k; c.halo = 0; c.invuln = 0.25;
    c.stocks = Infinity; c.ult = 0; c.life = CLONE.life; c.cpuLevel = null;
    fighters.push(c);
    burst(c.x, c.y - 50, ['#1a0000', '#3a0000', '#ff1a1a'], 18, 0, Math.PI, 350, { grav: 0 });
    made++;
  }
  if (!made) { burst(f.x, f.y - 50, ['#3a0000', '#6e6e78'], 8, 0, Math.PI, 200, { grav: 0 }); return; }
  f.cloneCD = CLONE.cd; f.sealT = 0.6;                    // (sealT: how long he's drawn holding the seal - looks only)
  painTexts.push({ x: f.x, y: f.y - 130, t: 0.5, max: 0.5, text: made > 1 ? 'CLONES!' : 'CLONE!', big: false });
  if (!playClonePoof()) sfx.whoosh(true);                 // shadow clone jutsu POOF (falls back to a whoosh)
}
// The clones' brain: the normal AI at the FERAL setting, but it only moves, jumps and uses physical attacks
// (no blocking, dodging, grabbing, specials, or ultimates - except up K to get back to the stage)
// BIGGER LOBBIES = SMARTER CLONES: feral in a 1v1, HARD with 3 fighters, MASTER with 4 - and from HARD up they
// defend themselves: shield, roll, spot-dodge and Z VANISH out of the way of hits to stay alive
const cloneAiLevel = owner => { const n = colbFoes(owner) + 1; return n >= 4 ? 'MASTER' : n >= 3 ? 'HARD' : 'FERAL'; };   // (by how many he's up against)
const CLONE_DODGE = { HARD: 0.5, MASTER: 0.78 };         // chance to dodge an attack that's about to land on it
// Colbalias's CPU: backOff = how often he backs away from them while his clones are fighting (to keep his range)
const COLBALIAS_AI = { backOff: 0.45 };
// COLBALIAS'S CPU IS A PARRY MACHINE: he perfect-blocks almost everything (by difficulty) and punishes it with his
// clone string - and he parries YOUR punish back too. Beating him means winning the parry RALLY: perfect-block his
// punish, then don't get parried back... a tennis match where every return can be the winner.
const COLB_PARRY = { EASY: 0.3, NORMAL: 0.55, HARD: 0.75, MASTER: 0.88, IMPOSSIBLE: 0.97, BOSS: 1, FERAL: 0 };
function minionInput(f) {
  const lvl = cloneAiLevel(f.owner);
  const inp = aiInput(f, lvl);
  const offStage = !f.ground && (f.x < STAGE.x || f.x > STAGE.x + STAGE.w || f.y > STAGE.y + 5);
  if (lvl === 'FERAL' && !offStage) { inp.blockTap = inp.blockHeld = false; inp.dirTap = false; }   // (feral: never defends - but it will Z vanish home)
  inp.grabTap = false; inp.ultTap = false; inp.flyTap = 0; inp.taunt = 0;
  const bossClone = !!(f.owner && f.owner.arcadeBoss);
  if (inp.down && bossClone) inp.spcTap = inp.spcHeld = false;   // (the ARCADE BOSS's clones: K = missiles / recovery only)
  // THE ROSTER COLBALIAS's clones aren't held back: they fire his HELLFIRE SHOT from range too (charge it a moment, then
  // let it go) - and down K. (Not the final boss's: his clones stay as they were.)
  if (!bossClone && !offStage) {
    const a = f.action, o = nearestFoe(f);
    if (a && a.type === 'attack' && a.charging) {                 // charging: let it go after a short, random hold
      const hold = a.cloneHold ?? (a.cloneHold = 0.12 + Math.random() * 0.45);
      inp.atkTap = inp.jumpTap = inp.grabTap = inp.blockTap = inp.blockHeld = false; inp.dir = 0;
      inp.spcTap = a.t > hold;
    } else if (!a && f.ground && o && o.respawnTimer <= 0) {
      const dx = o.x - f.x, dy = o.y - f.y;
      if (Math.abs(dx) > 220 && Math.abs(dx) < 760 && Math.abs(dy) < 110 && Math.random() < 0.025) {
        f.face = Math.sign(dx) || f.face;
        Object.assign(inp, { dir: 0, up: false, down: false, atkTap: false, jumpTap: false, grabTap: false, spcTap: true });
      }
    }
  }
  // SURVIVAL REFLEX: an attack is about to land on it - dodge out of the way (roll / spot dodge / Z vanish)
  if (CLONE_DODGE[lvl] && !(f.action && f.action.type !== 'land')) {
    const o = nearestFoe(f), oa = o && o.action;
    if (oa && oa.type === 'attack' && oa.phase === 'startup' && Math.abs(o.x - f.x) < 180 && Math.abs(o.y - f.y) < 140) {
      const left = oa.move.startup * (oa.startupMul || 1) - oa.t;
      const rolled = oa.cloneRolls || (oa.cloneRolls = new Set());
      if (left <= 0.09 && !rolled.has(f)) {
        rolled.add(f);                                      // (one roll per attack per clone)
        if (Math.random() < CLONE_DODGE[lvl] && (f.ground || canAirDodge(f))) {
          const away = Math.sign(f.x - o.x) || 1;
          Object.assign(inp, { blockTap: true, blockHeld: true, dirTap: true, atkTap: false, spcTap: false, jumpTap: false, up: false });
          if (f.ground) { if (Math.random() < 0.55) { inp.dir = away; inp.down = false; } else { inp.dir = 0; inp.down = true; } }
          else { inp.dir = away; inp.down = false; inp.up = Math.random() < 0.4; }
        }
      }
    }
    // shots flying at it: Z vanish / roll through them
    if (!inp.blockTap && projectiles.some(s => s.owner && !allies(f, s.owner) && s.kind !== 'beam' && Math.hypot(s.x - f.x, s.y - (f.y - 45)) < 120 &&
        ((f.x - s.x) * (s.vx || 0) + (f.y - 45 - s.y) * (s.vy || 0)) > 0) && Math.random() < CLONE_DODGE[lvl] * 0.05) {
      Object.assign(inp, { blockTap: true, blockHeld: true, dirTap: true, dir: f.ground ? 0 : Math.sign(f.x - (nearestFoe(f) || f).x) || 1, down: f.ground });
    }
  }
  return inp;
}
function killMinion(c, quiet) {
  if (c.dead) return;
  c.dead = true;
  if (!quiet) {
    burst(c.x, c.y - 50, ['#1a0000', '#3a0000', '#ff1a1a', '#6e6e78'], 22, 0, Math.PI, 380, { grav: -120 });
    ring(c.x, c.y - 50);
  }
}
// After every frame: clones that ran out of time / took too much / got KO'd fade away, and are removed
function updateMinions(dt) {
  for (const c of fighters) {
    if (!c.minion || c.dead) continue;
    c.ult = 0;
    if (c.mirror) {                                                    // COLBY'S MIRROR
      const o = c.owner;
      if (!o || o.out || o.respawnTimer > 0 || !fighters.includes(o) || !scythes.some(q => q.owner === o && q.state === 'stuck' && q.weapon === 'scythe')) killMinion(c);
      else if (c.x < BLAST.left + 40 || c.x > BLAST.right - 40 || c.y > BLAST.bottom - 40 || c.y < BLAST.top + 40) killMinion(c);
      if (c.action && c.action.type === 'rgEcho' && !(o && o.action && o.action.type === 'reaperGod')) { c.action = null; c.invuln = 0.3; }
      continue;
    }
    if (c.scyClone) { scyCloneLife(c, dt); continue; }                 // COLBY'S SCYTHE CLONE
    const rage = !!(c.owner && c.owner.transformed);                  // transformed owner: faster clones (with a red aura)
    if (c.raging !== rage) {
      c.raging = rage;
      const m = rage ? CLONE_RAGE.move : 1;
      const s = cloneStats();
      c.stats = { ...s, runSpeed: s.runSpeed * m, airSpeed: s.airSpeed * m };
      c.look = { ...c.look, transformAura: '#ff1a1a' };
    }
    c.transformed = rage; c.baseStats = null;                          // (just for the aura - their power comes from CLONE_RAGE)
    c.life -= dt;
    if (c.poofT > 0) { c.poofT -= dt; if (c.poofT <= 0) killMinion(c); continue; }   // smashed: flying away, then POOF
    // STRIKE CLONES (his J string): gone the moment their one attack is over - or the moment they're hit
    if (c.strikeClone && (!c.action || c.action.type !== 'attack' || c.action.phase === 'end' || (c.owner && (c.owner.out || c.owner.respawnTimer > 0)))) { killMinion(c); continue; }
    const busy = c.action && ['grabbed', 'thrown', 'whipped', 'ultVictim', 'timeStop'].includes(c.action.type);
    if (!busy && ((c.hitsTaken || 0) >= cloneHitsMax(c) || c.life <= 0 || (c.owner && c.owner.out))) killMinion(c);   // 3 hits and it's gone (CLONE.hits)
    else if (c.x < BLAST.left + 40 || c.x > BLAST.right - 40 || c.y > BLAST.bottom - 40 || c.y < BLAST.top + 40) killMinion(c);   // (past a KO line: gone - never a spot to SWAP into)
  }
  for (let i = fighters.length - 1; i >= REAL_FIGHTERS; i--) {
    const c = fighters[i];
    if (!c.dead) continue;
    for (const o of fighters) {                                       // let go of anything holding it
      const a = o.action;
      if (a && (a.victim === c || a.whipVictim === c)) o.action = null;
    }
    fighters.splice(i, 1);
  }
}
function removeAllMinions() { fighters.length = REAL_FIGHTERS; }

// ---------------- ULTIMATE: 100-TYPE GUANYIN BODHISATTVA ----------------
// (Netero's Nen ability from Hunter x Hunter, as a demon.) Colbalias presses his hands together and a
// colossal hundred-armed statue of crimson stone and gold rises up behind him.
//   RISE (1.3s)      - it erupts out of the ground behind him, the screen shaking (while he says "99 hands")
//   BARRAGE (2.4s)   - its palms shoot out one after another (faster and faster, from every arm) and
//                      pummel the opponent from every direction
//   ZERO HAND (0.6s) - all its arms fold in, its hands clasp, and its mouth fills with light...
//   BEAM (0.8s)      - ...a giant beam blasts out of its mouth straight through them, then the big launch
// Looks like Netero's statue: all GOLD - a tall serene face with long earlobes and a high crown, a prayer-bead
// necklace, a slim robed body with its main hands pressed together, and many long, JOINTED, bone-like arms
// (knobby elbows and wrists) reaching out to both sides in layers, each ending in an open hand.
// (rise is long enough for Netero's "99 hands" line to play before the barrage)
// (ULT BALL mode: COLBALIAS's ultimates CAN'T be perfect-blocked - the Guanyin's palms can be SHIELDED, but anyone still
//  shielding when the Zero Hand beam fires has their shield BROKEN, guaranteed)
const ubColbalias = U => typeof ultBallMode === 'function' && ultBallMode() && U && U.user && U.user.char === 'COLBALIAS';
const STATUE_PARRY_WIN = 0.05;   // Colbalias's 100-Type Guanyin: press block within 0.05s (3 frames) of the beam - nothing earlier counts
const STATUE = { arms: 28, size: 1, rise: 1.3, barrage: 2.4, zero: 0.6, beam: 0.8, palmDmg: 0.32, beamDmg: 0.6,
                 gold: '#d4a22c', goldDark: '#8c6410', goldDeep: '#4a3206', goldHi: '#ffe27a' };
function statueGeom(S) {
  const sc = S.sc;
  return { sc, C: { x: S.x, y: S.y - 300 * sc }, head: { x: S.x, y: S.y - 505 * sc }, mouth: { x: S.x, y: S.y - 462 * sc } };
}
// Arm k: shoulder -> elbow -> hand. Shoulders are stacked down both sides of the body (chest to hips);
// the upper rows reach out and up, the lower rows out and down, forearms bent alternately up / down.
// fold (0..1) pulls every arm in toward the chest (Zero Hand).
function statueArm(S, k, fold = 0) {
  const sc = S.sc, side = k % 2 ? 1 : -1, row = k >> 1, rows = STATUE.arms / 2, u = row / (rows - 1);
  const sway = Math.sin(time * 2 + k * 1.3) * 0.05;
  const sh = { x: S.x + side * 30 * sc, y: S.y - (395 - u * 225) * sc };
  const a1 = lerp(0.6, -0.55, u) + ((row % 3) - 1) * 0.07 + sway;
  const L1 = (155 + (row % 2) * 30) * sc;
  const a2 = a1 + (row % 2 ? 0.7 : -0.55) + sway;
  const L2 = (135 + (row % 3) * 18) * sc;
  let el = { x: sh.x + side * Math.cos(a1) * L1, y: sh.y - Math.sin(a1) * L1 };
  let hd = { x: el.x + side * Math.cos(a2) * L2, y: el.y - Math.sin(a2) * L2 };
  if (fold > 0) {
    const ct = { x: S.x + side * 70 * sc, y: S.y - 330 * sc }, ht = { x: S.x + side * 30 * sc, y: S.y - 300 * sc };
    el = { x: lerp(el.x, ct.x, fold), y: lerp(el.y, ct.y, fold) }; hd = { x: lerp(hd.x, ht.x, fold), y: lerp(hd.y, ht.y, fold) };
  }
  return { sh, el, hd, side };
}
function statuePalm(S, k, fold = 0) { return statueArm(S, k, fold).hd; }
// A golden bone segment: dark outline, gold shaft, a highlight line, and knobby joints at both ends
function drawBone(p, q, w, sc) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = STATUE.goldDeep; ctx.lineWidth = w + 4 * sc;
  ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
  ctx.strokeStyle = STATUE.gold; ctx.lineWidth = w; ctx.stroke();
  ctx.strokeStyle = STATUE.goldHi; ctx.lineWidth = Math.max(1, w * 0.22);
  const nx = -(q.y - p.y), ny = q.x - p.x, nl = Math.hypot(nx, ny) || 1, o = w * 0.22;
  ctx.beginPath(); ctx.moveTo(p.x + nx / nl * o, p.y + ny / nl * o); ctx.lineTo(q.x + nx / nl * o, q.y + ny / nl * o); ctx.stroke();
  for (const j of [p, q]) {
    ctx.fillStyle = STATUE.goldDeep; ctx.beginPath(); ctx.arc(j.x, j.y, w * 0.82 + 2 * sc, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = STATUE.gold; ctx.beginPath(); ctx.arc(j.x, j.y, w * 0.82, 0, Math.PI * 2); ctx.fill();
  }
}
function drawStatueArm(A, sc) {
  drawBone(A.sh, A.el, 13 * sc, sc);
  drawBone(A.el, A.hd, 11 * sc, sc);
  drawStatuePalm(A.hd.x, A.hd.y, Math.atan2(A.hd.y - A.el.y, A.hd.x - A.el.x), sc, 1);
}
// the hits in the "99 hands" voice clip (seconds into sounds/netero-99-hands), and how long a palm takes to fly in
const GY_VOICE_BEATS = [0.885, 0.915, 1.105, 1.25, 1.295, 1.34, 1.535, 1.62, 1.645], GY_VOLLEY_FLY = 0.13;
function updateStatueUlt(U, dt) {
  const u = U.user, v = U.target, T = U.t, d = U.dir;
  const once = k => !U.events.has(k) && U.events.add(k);
  if (!U.statue) {
    const ground = u.x > STAGE.x - 40 && u.x < STAGE.x + STAGE.w + 40 && u.y <= STAGE.y + 1 ? STAGE.y : u.y + 40;
    U.statue = { x: u.x - d * 10, y: ground, sc: STATUE.size, dir: d, rise: 0 };   // towering right behind him (he stands in front of it)
    U.strikes = []; U.nextStrike = 0; U.beamTick = 0;
  }
  const S = U.statue, G = statueGeom(S);
  u.vx = u.vy = 0; u.face = d;
  u.anim += dt;
  u.hitFlash = Math.max(0, u.hitFlash - dt);
  U.jolt = Math.max(0, U.jolt - dt);
  U.userPose = U.def.finalWind;
  U.extras = (U.extras || []).filter(e => fighters.includes(e.t) && e.t.respawnTimer <= 0 && !e.t.out);
  if (v.respawnTimer > 0 || v.out || !fighters.includes(v)) { ult = null; u.action = { type: 'land', t: 0, dur: 0.3 }; return; }   // (their target got knocked out by someone else)
  const T1 = STATUE.rise, T2 = T1 + STATUE.barrage, T3 = T2 + STATUE.zero, T4 = T3 + STATUE.beam;
  if (T < T1) {                                                    // RISE
    S.rise = easeOut(T / T1);
    shake = Math.max(shake, 10 * (1 - T / T1) + 3);
    if (Math.random() < dt * 30) dust(S.x + (Math.random() - 0.5) * 300, S.y, 3, 2.4);
    if (once('rise')) { sfx.slam(); sfx.beam(0.5); }
  } else S.rise = 1;
  // THE OPENING VOLLEY: the voice clip has a run of hits in it while the statue is still rising (seconds into the clip,
  // found from its sharpest transients) - a palm shoots out and LANDS on each one, so you see what you hear
  {
    const vt = time - (u.gyVoiceT !== undefined ? u.gyVoiceT : time - T - 0.26);
    U.beatN = U.beatN || 0;
    while (U.beatN < GY_VOICE_BEATS.length && T < T2 && vt >= GY_VOICE_BEATS[U.beatN] - GY_VOLLEY_FLY) {
      const L = [v, ...(U.extras || []).map(e => e.t)], tg = L[U.beatN % L.length];
      const side = Math.sign(tg.x - S.x) || d, k = ((Math.random() * STATUE.arms / 2) | 0) * 2 + (side > 0 ? 1 : 0);
      U.strikes.push({ k, t: 0, dur: GY_VOLLEY_FLY, ox: (Math.random() - 0.5) * 40, oy: -30 - Math.random() * 50, tg });
      U.beatN++;
    }
  }
  // BARRAGE: palms shoot out at them, faster and faster
  if (T >= T1 && T < T2) {
    U.nextStrike -= dt;
    while (U.nextStrike <= 0) {
      const L = [v, ...(U.extras || []).map(e => e.t)], tg = L[(U.strikeN = (U.strikeN || 0) + 1) % L.length];   // (round the whole raid)
      const side = Math.sign(tg.x - S.x) || d, near = Math.random() < 0.85 ? side : -side;   // mostly the arms on their side
      const k = ((Math.random() * STATUE.arms / 2) | 0) * 2 + (near > 0 ? 1 : 0);
      U.strikes.push({ k, t: 0, dur: 0.13, ox: (Math.random() - 0.5) * 40, oy: -30 - Math.random() * 50, tg });
      U.nextStrike += lerp(0.085, 0.028, (T - T1) / STATUE.barrage) / L.length;   // (more of them: more palms, so everyone gets the whole barrage)
      if (once('barrage')) {                                         // the barrage of hits from your clip
        sfx.whoosh(true); U.hitSnd = ultTrack(playBuffer(neteroHitsBuf, 0.55));
        if (U.hitSnd && actx) U.hitSnd.g.gain.linearRampToValueAtTime(0.95, actx.currentTime + 0.9);   // swells up as the voice line finishes
      }
    }
    // the clip is ~1.7s; the barrage is 2.4s - start it again (overlapping a touch) to cover the rest
    if (neteroHitsBuf && T >= T1 + neteroHitsBuf.duration - 0.15 && once('barrage2')) U.hitSnd2 = ultTrack(playBuffer(neteroHitsBuf, 0.95));
  }
  if (T >= T2 && once('barrageEnd')) { stopBuffer(U.hitSnd, 0.15); stopBuffer(U.hitSnd2, 0.15); }   // silence as the hands fold in
  for (let i = U.strikes.length - 1; i >= 0; i--) {
    const s = U.strikes[i]; s.t += dt;
    if (s.t >= s.dur && !s.hit) {                                  // THWACK
      s.hit = true;
      const tg = s.tg || v, hx = tg.x + s.ox, hy = tg.y + s.oy;
      if (ubColbalias(U) && tg.shielding) {                          // (ULT BALL mode: a palm on a SHIELD - blocked, a little chip off the shield)
        tg.shieldHP = Math.max(1, (tg.shieldHP || 0) - 1.2); tg.blockedFlash = 0.2;
        burst(hx, hy, ['#a8ecff', '#ffffff'], 4, 0, Math.PI, 300, { grav: 0 }); if (s.t > s.dur + 0.1) U.strikes.splice(i, 1); continue;
      }
      tg.damage += STATUE.palmDmg * U.power;
      tg.hitFlash = 0.05; if (tg === v) U.jolt = 0.07; else { const e = U.extras.find(q => q.t === tg); if (e) e.jolt = 0.07; }
      particles.push({ x: hx, y: hy, vx: 0, vy: 0, life: 0.1, max: 0.1, r: 16, type: 'impact', rot: Math.random() * Math.PI });
      burst(hx, hy, [STATUE.goldHi, '#ffffff', '#ff2a2a'], 4, 0, Math.PI, 420, { grav: 0 });
      shake = Math.max(shake, 7); hitstop = Math.max(hitstop, 0.015);
      if (!neteroHitsBuf) sfx.hit(0.35);                           // (your barrage clip covers the hit sounds)
    }
    if (s.t > s.dur + 0.1) U.strikes.splice(i, 1);
  }
  // ZERO HAND: arms fold in, hands clasp, the mouth fills with light
  if (T >= T2 && T < T3) {
    if (once('zero')) { painTexts.push({ x: (S.x + v.x) / 2, y: G.head.y - 60, t: 1.4, max: 1.4, text: 'ZERO HAND', big: true }); sfx.parry(); }
    const k = (T - T2) / STATUE.zero;
    shake = Math.max(shake, 3 + 8 * k);
    if (Math.random() < dt * 60) {                                 // light being drawn into its mouth
      const ang = Math.random() * Math.PI * 2, r = 120;
      particles.push({ x: G.mouth.x + Math.cos(ang) * r, y: G.mouth.y + Math.sin(ang) * r, vx: -Math.cos(ang) * r * 5, vy: -Math.sin(ang) * r * 5,
                       life: 0.2, max: 0.2, size: 1, color: Math.random() < 0.5 ? '#ffffff' : STATUE.goldHi, type: 'bit', grav: 0 });
    }
  }
  // BEAM
  if (T >= T3 && T < T4) {
    if (once('beam')) {
      impactFrame = 0.12; impactAt = { x: v.x, y: v.y - 50, ang: 0, all: true, focus: true, invert: true };
      hitstop = Math.max(hitstop, 0.12); shake = 26; sfx.beam(1); sfx.clash(true);
      U.parried = new Set();                                         // PERFECT BLOCKED, by whoever timed it
      if (ubColbalias(U)) { for (const tg of [v, ...(U.extras || []).map(e => e.t)]) if (tg.shielding) { breakShield(tg); painTexts.push({ x: tg.x, y: tg.y - 150, t: 1, max: 1, text: 'SHIELD BROKEN!', big: true }); } }   // (ULT BALL mode: shielding too early = BROKEN)
      else for (const tg of [v, ...(U.extras || []).map(e => e.t)]) if (ultFinalParried(U, tg, tg.x, tg.y - 50, STATUE_PARRY_WIN)) U.parried.add(tg);   // (FRAME-PERFECT: a tiny window)
    }
    shake = Math.max(shake, 14);
    U.beamTick -= dt;
    if (U.beamTick <= 0) {
      U.beamTick = 0.08;
      for (const tg of [v, ...(U.extras || []).map(e => e.t)]) {
        if (U.parried && U.parried.has(tg)) { burst(tg.x, tg.y - 50, ['#ffd23f', '#ffffff'], 4, 0, Math.PI, 400, { grav: 0 }); continue; }   // (it splashes off them)
        tg.damage += STATUE.beamDmg * U.power; tg.hitFlash = 0.06; if (tg === v) U.jolt = 0.06;
        burst(tg.x, tg.y - 50, ['#ffffff', STATUE.goldHi, '#ff2a2a'], 8, Math.atan2(-(tg.y - G.mouth.y), (tg.x - G.mouth.x)), 0.6, 700, { grav: 0 });
      }
    }
  }
  if (T >= T4) {
    U.baseX = v.x; U.baseY = v.y;
    for (const e of U.extras || []) { e.baseX = e.t.x; e.baseY = e.t.y; e.dir = Math.sign(e.t.x - u.x) || e.dir; }   // (wherever they've moved to)
    releaseUltExtras(U, U.def.final, e => e.dir, U.parried);
    if (U.parried && U.parried.has(v)) { ult = null; v.action = null; v.x = U.baseX; v.y = U.baseY; u.action = { type: 'land', t: 0, dur: 0.3 }; }   // (repelled: no launch)
    else endUlt(U);
  }
}
// The statue itself (drawn behind the fighters)
function drawGuanyin(U) {
  const S = U.statue, G = statueGeom(S), sc = G.sc, T = U.t;
  const T2 = STATUE.rise + STATUE.barrage, T3 = T2 + STATUE.zero;
  const fold = T < T2 ? 0 : clamp((T - T2) / (STATUE.zero * 0.6), 0, 1);
  const striking = new Set((U.strikes || []).filter(s => !s.hit).map(s => s.k));
  ctx.save();
  ctx.translate(0, (1 - S.rise) * 460 * sc);                      // rising up out of the ground
  ctx.globalAlpha = 0.35 + 0.65 * S.rise;
  const hx = G.head.x, hy = G.head.y, X = S.x, Y = S.y;
  const P = (dx, dy) => ({ x: X + dx * sc, y: Y + dy * sc });
  const outline = () => { ctx.strokeStyle = STATUE.goldDeep; ctx.lineWidth = 3 * sc; ctx.stroke(); };
  // soft golden glow behind it, so it stands out from the dark
  const glow = ctx.createRadialGradient(X, Y - 380 * sc, 20 * sc, X, Y - 380 * sc, 480 * sc);
  glow.addColorStop(0, 'rgba(255,214,110,0.32)'); glow.addColorStop(1, 'rgba(255,214,110,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(X, Y - 380 * sc, 480 * sc, 0, Math.PI * 2); ctx.fill();
  // THE ARMS: long jointed golden bones reaching out to both sides in layers (behind the body)
  for (let k = STATUE.arms - 1; k >= 0; k--) {
    if (striking.has(k)) continue;                                // (that one is out punching - drawn in front)
    drawStatueArm(statueArm(S, k, fold), sc);
  }
  // BODY: slim, robed, tapering in at the waist then flaring out into the robe
  ctx.fillStyle = STATUE.gold;
  ctx.beginPath();
  const b = [P(-58, -420), P(58, -420), P(46, -250), P(100, 0), P(-100, 0), P(-46, -250)];
  b.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); ctx.closePath(); ctx.fill(); outline();
  ctx.strokeStyle = STATUE.goldDark; ctx.lineWidth = 2.5 * sc;          // robe folds
  for (const x of [-60, -25, 25, 60]) { const a = P(x * 0.45, -245), c = P(x, -10); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(a.x + x * 0.3 * sc, (a.y + c.y) / 2, c.x, c.y); ctx.stroke(); }
  ctx.fillStyle = STATUE.goldDark; const sash = P(-48, -258); ctx.fillRect(sash.x, sash.y, 96 * sc, 12 * sc);
  // NECK + PRAYER-BEAD NECKLACE (a big U of beads hanging down the chest)
  ctx.fillStyle = STATUE.gold; const nk = P(-16, -445); ctx.fillRect(nk.x, nk.y, 32 * sc, 30 * sc);
  for (let i = 0; i <= 16; i++) {
    const t = i / 16, ang = Math.PI * t;
    const q = P(Math.cos(ang) * 46, -428 + Math.sin(ang) * 95);
    ctx.fillStyle = STATUE.goldDeep; ctx.beginPath(); ctx.arc(q.x, q.y, 8.5 * sc, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i % 4 === 0 ? STATUE.goldHi : STATUE.gold; ctx.beginPath(); ctx.arc(q.x, q.y, 6.5 * sc, 0, Math.PI * 2); ctx.fill();
  }
  // the two MAIN HANDS pressed together in prayer at the chest
  ctx.fillStyle = STATUE.gold;
  ctx.beginPath(); const ph = P(0, -305); ctx.ellipse(ph.x, ph.y, 20 * sc, 52 * sc, 0, 0, Math.PI * 2); ctx.fill(); outline();
  ctx.strokeStyle = STATUE.goldDeep; ctx.lineWidth = 2 * sc; ctx.beginPath(); ctx.moveTo(ph.x, ph.y - 50 * sc); ctx.lineTo(ph.x, ph.y + 50 * sc); ctx.stroke();
  for (const s of [-1, 1]) drawBone(P(s * 50, -400), P(s * 22, -290), 13 * sc, sc);   // forearms up to the hands
  // LONG EARLOBES
  for (const s of [-1, 1]) { ctx.fillStyle = STATUE.gold; ctx.beginPath(); const e = P(s * 42, -490); ctx.ellipse(e.x, e.y, 9 * sc, 32 * sc, 0, 0, Math.PI * 2); ctx.fill(); outline(); }
  // HEAD: a tall, narrow, serene face
  ctx.fillStyle = STATUE.gold;
  ctx.beginPath(); ctx.ellipse(hx, hy, 38 * sc, 60 * sc, 0, 0, Math.PI * 2); ctx.fill(); outline();
  // CROWN: a tall headdress rising off the forehead, with side wings and a jewel
  ctx.fillStyle = STATUE.gold;
  ctx.beginPath();
  const c0 = P(-40, -540), c1 = P(-34, -625), c2 = P(0, -665), c3 = P(34, -625), c4 = P(40, -540);
  ctx.moveTo(c0.x, c0.y); ctx.quadraticCurveTo(c1.x, c1.y, c2.x, c2.y); ctx.quadraticCurveTo(c3.x, c3.y, c4.x, c4.y); ctx.closePath(); ctx.fill(); outline();
  for (const s of [-1, 1]) { ctx.beginPath(); const w0 = P(s * 36, -548), w1 = P(s * 70, -590), w2 = P(s * 44, -580); ctx.moveTo(w0.x, w0.y); ctx.lineTo(w1.x, w1.y); ctx.lineTo(w2.x, w2.y); ctx.closePath(); ctx.fill(); outline(); }
  ctx.fillStyle = STATUE.goldHi; const jw = P(0, -585); ctx.beginPath(); ctx.arc(jw.x, jw.y, 9 * sc, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = STATUE.goldDark; ctx.lineWidth = 2.5 * sc; ctx.beginPath(); const cb = P(-38, -548), ce = P(38, -548); ctx.moveTo(cb.x, cb.y); ctx.lineTo(ce.x, ce.y); ctx.stroke();
  // FACE: calm closed eyes, brow, long straight nose
  ctx.strokeStyle = STATUE.goldDeep; ctx.lineWidth = 3 * sc;
  for (const s of [-1, 1]) {
    const e0 = P(s * 8, -512), e1 = P(s * 28, -510);
    ctx.beginPath(); ctx.moveTo(e0.x, e0.y); ctx.quadraticCurveTo((e0.x + e1.x) / 2, e0.y + 6 * sc, e1.x, e1.y); ctx.stroke();     // closed eye
    const b0 = P(s * 6, -526), b1 = P(s * 30, -524);
    ctx.beginPath(); ctx.moveTo(b0.x, b0.y); ctx.quadraticCurveTo((b0.x + b1.x) / 2, b0.y - 5 * sc, b1.x, b1.y); ctx.stroke();     // brow
  }
  ctx.beginPath(); const n0 = P(0, -522), n1 = P(-4, -482); ctx.moveTo(n0.x, n0.y); ctx.lineTo(n1.x, n1.y); ctx.lineTo(n1.x + 8 * sc, n1.y); ctx.stroke();
  // mouth: calm... then it opens and fills with light for ZERO HAND
  const open = T < T2 ? 0 : clamp((T - T2) / STATUE.zero, 0, 1);
  if (open > 0) {
    ctx.fillStyle = `rgba(255,224,138,${0.45 * open})`;
    ctx.beginPath(); ctx.arc(G.mouth.x, G.mouth.y, (26 + 46 * open) * sc, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(G.mouth.x, G.mouth.y, 14 * sc, (3 + 12 * open) * sc, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.strokeStyle = STATUE.goldDeep; ctx.lineWidth = 2.5 * sc;
    ctx.beginPath(); ctx.moveTo(G.mouth.x - 11 * sc, G.mouth.y); ctx.quadraticCurveTo(G.mouth.x, G.mouth.y + 3 * sc, G.mouth.x + 11 * sc, G.mouth.y); ctx.stroke();
  }
  ctx.restore();
}
// A golden open hand: palm, four fingers and a thumb, pointing along `ang`
function drawStatuePalm(x, y, ang, sc, alpha) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.globalAlpha *= alpha;
  const finger = (fx, fy, len, a) => {
    ctx.save(); ctx.translate(fx * sc, fy * sc); ctx.rotate(a);
    ctx.fillStyle = STATUE.goldDeep; ctx.fillRect(-1.5 * sc, -4.5 * sc, (len + 3) * sc, 9 * sc);
    ctx.fillStyle = STATUE.gold; ctx.fillRect(0, -3 * sc, len * sc, 6 * sc);
    ctx.restore();
  };
  finger(14, -10, 18, -0.15); finger(16, -3.5, 22, -0.04); finger(16, 3.5, 21, 0.04); finger(14, 10, 17, 0.15);
  finger(2, 14, 14, 0.9);                                                     // thumb
  ctx.fillStyle = STATUE.goldDeep; ctx.beginPath(); ctx.ellipse(4 * sc, 0, 18 * sc, 16 * sc, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = STATUE.gold;     ctx.beginPath(); ctx.ellipse(4 * sc, 0, 15.5 * sc, 13.5 * sc, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
// In front of the fighters: palms flying out to hit them, and the Zero Hand beam
function drawGuanyinFront(U) {
  const S = U.statue, G = statueGeom(S), sc = G.sc, v = U.target, T = U.t;
  const T3 = STATUE.rise + STATUE.barrage + STATUE.zero, T4 = T3 + STATUE.beam;
  ctx.save(); ctx.lineCap = 'round';
  for (const s of U.strikes || []) {
    const A = statueArm(S, s.k), P0 = A.hd, k = clamp(s.t / s.dur, 0, 1), e = k * k, tg = s.tg || v;
    const tx = tg.x + s.ox, ty = tg.y + s.oy;
    const P = { x: lerp(P0.x, tx, e), y: lerp(P0.y, ty, e) };
    const ang = Math.atan2(ty - P0.y, tx - P0.x);
    ctx.globalAlpha = s.hit ? clamp(1 - (s.t - s.dur) / 0.1, 0, 1) : 1;
    // the jointed arm stretches all the way out to the target (elbow drifts out to stay bent)
    const el = { x: lerp(A.el.x, (A.sh.x + P.x) / 2, e), y: lerp(A.el.y, (A.sh.y + P.y) / 2 - 40 * sc, e) };
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 10 * sc;          // speed streak behind the hand
    ctx.beginPath(); ctx.moveTo(lerp(P0.x, P.x, 0.35), lerp(P0.y, P.y, 0.35)); ctx.lineTo(P.x, P.y); ctx.stroke();
    drawBone(A.sh, el, 13 * sc, sc); drawBone(el, P, 11 * sc, sc);
    drawStatuePalm(P.x, P.y, ang, sc * 1.2, 1);
  }
  ctx.globalAlpha = 1;
  if (T >= T3 && T < T4) {                                          // ZERO HAND BEAM: mouth -> straight through them (one at each of them)
    const k = (T - T3) / STATUE.beam, grow = clamp(k / 0.12, 0, 1), fade = k > 0.8 ? (1 - k) / 0.2 : 1;
    const M = G.mouth, beams = [v, ...(U.extras || []).map(e => e.t)];
    for (const tg of beams) {
      const tx = tg.x, ty = tg.y - 50, stop = U.parried && U.parried.has(tg);   // (perfect-blocked: it breaks on them)
      const ang = Math.atan2(ty - M.y, tx - M.x), len = Math.hypot(tx - M.x, ty - M.y) * (stop ? 0.97 : 2.2);
      const w = (90 + Math.sin(time * 50) * 8) * grow * fade * sc * (beams.length > 1 ? 0.8 : 1);
      ctx.save(); ctx.translate(M.x, M.y); ctx.rotate(ang);
      for (const [ww, col] of [[1, 'rgba(255,180,50,0.5)'], [0.72, 'rgba(255,214,110,0.85)'], [0.45, '#fff3c4'], [0.22, '#ffffff']]) {   // golden light
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.moveTo(0, -w * ww * 0.35); ctx.lineTo(len, -w * ww); ctx.lineTo(len, w * ww); ctx.lineTo(0, w * ww * 0.35); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
  }
  ctx.restore();
}

// ---------------- AIDEN HITS LIKE A TRUCK ----------------
// He's the slowest guy in the game, so every hit he lands has to hurt: all his attacks, the Alolan Whip,
// his throws and his ultimate do 30% more damage and launch 15% harder than they're written above.
// (Every hit also freezes the game a little longer and shakes the screen harder - see heavyHits.)
const AIDEN_POWER = { dmg: 1.3, kb: 1.15 };
function truckHit(h) {
  if (!h || h._truck) return;                         // (only once per hitbox - some are shared)
  h._truck = true;
  h.dmg = Math.round(h.dmg * AIDEN_POWER.dmg * 10) / 10;
  h.base *= AIDEN_POWER.kb; h.growth *= AIDEN_POWER.kb;
}
for (const k in AIDEN_MOVES) {
  if (k === 'counter') continue;                      // shared with the base stickman
  for (const h of AIDEN_MOVES[k].hitboxes || []) truckHit(h);
}
truckHit(WHIP.hit); truckHit(WHIP.crit); truckHit(INF_FTHROW);

