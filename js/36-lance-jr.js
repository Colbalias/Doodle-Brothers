// =====================================================================
//  LANCE JR - Lance's son, from an alternate timeline: lavender curtain hair, a cropped indigo jacket, a sword on his back.
//  He borrows his father's kit for now (two arms instead of one), with four differences:
//    - his SIDE ultimate is ENDLESS KI BLADE (his father's is NIGHT LION)
//    - side K is his own BURNING ATTACK instead of the Destructo Disc
//    - no ULTRA INSTINCT: he tops out at SUPER SAIYAN 2 (see lanceTransform)
//    - no comeback (the KO code only gives Super Saiyan God to LANCE himself)
//  (His entry in CHARACTERS is in 04-hunter.js, with everyone else's.)
// =====================================================================
const JR = CHARACTERS.LANCEJR;
JR.sideUlt = KI_BLADE_ULT;                                         // (SIDE + ult is his own: ENDLESS KI BLADE. NIGHT LION is his father's alone)
for (const k in CHARACTERS.LANCE) if (!(k in JR)) JR[k] = CHARACTERS.LANCE[k];   // (his father's ultimates, throws and forms)
// his skins: the same outfit in other colours (not the usual DARK one - that only shaded his skin, the clothes stayed the same)
CHAR_ALTS.LANCEJR = [{ name: 'CLASSIC', swatch: '#ecbf95', look: { body: '#ecbf95' } }, ...[                    // (his default is his father's BLUE; this one has real skin)
  ['CRIMSON', '#b3262e', '#6d1219', '#cf4a24'], ['SKY BLUE', '#3f9fe0', '#22618f', '#cf4a24', '#ecbf95'],
  ['FOREST', '#2f8a4c', '#1a5230', '#cf4a24'], ['MIDNIGHT', '#2b2f45', '#171a29', '#a83a1c'], ['WHITE', '#e4e7ee', '#a3a9ba', '#cf4a24'],
].map(([name, jacket, jacketD, jrHair, body]) => ({ name, swatch: jacket, look: { jrHair, ...(body ? { body } : {}), jrFit: { ...JR.look.jrFit, jacket, jacketD } } }))];
JR.lanceCap = 2;                                                   // (the top of his ladder: SUPER SAIYAN 2)

// ---------------- BURNING ATTACK (side K) ----------------
// A blur of hand signs, fists crossed in front of his face... then both palms thrown open and a ball of golden ki shot out of
// them. It has NO range limit. In the AIR he throws it diagonally DOWN below him. Whoever it hits is STUNNED (armor or not)
// and hangs there - then can't be stunned by it again for a moment, so he can't just keep someone locked in it.
const BURN_ATK = { speed: 1050, r: 25, rFull: 40, dmg: 13, stun: 1.5, again: 2, airAngle: 0.7, color: '#ffd94a', laps: 3 };
// the hand signs: [how far through the wind-up, pose]
const JR_LEGS = { legA: [0.6, 0.5], legB: [-0.55, 0.2] };
const BURN_SIGNS = [
  [0.00, pose({ ...JR_LEGS, lean: 0.02, bob: -6, armA: [1.25, -1.75], armB: [0.5, -0.9] })],      // one forearm straight up, the other low
  [0.11, pose({ ...JR_LEGS, lean: 0.05, bob: -6, armA: [0.75, -0.8], armB: [1.35, -1.9] })],      // ...swapped
  [0.22, pose({ ...JR_LEGS, lean: 0.08, bob: -6, armA: [1.6, 0.05], armB: [0.55, -1.2] })],       // an arm swept out straight
  [0.33, pose({ ...JR_LEGS, lean: 0.02, bob: -7, armA: [1.9, -1.9], armB: [0.9, -0.3] })],        // ...back up by his face
  [0.44, pose({ ...JR_LEGS, lean: 0.06, bob: -7, armA: [0.6, -0.6], armB: [1.7, -0.2] })],        // ...the other one out
  [0.55, pose({ ...JR_LEGS, lean: 0.0, bob: -8, armA: [1.75, 1.2], armB: [1.3, -2.1] })],         // elbows out, hands together
  [0.67, pose({ ...JR_LEGS, lean: -0.06, bob: -11, armA: [1.0, -2.05], armB: [1.25, -2.2] })],    // FISTS CROSSED in front of his face
  [0.90, pose({ ...JR_LEGS, lean: -0.16, bob: -13, armA: [0.95, -2.2], armB: [1.2, -2.35] })]];   // ...and held: here it comes
const BURN_THRUST = pose({ lean: 0.22, bob: -12, legA: [0.9, 0.8], legB: [-0.85, 0.2], armA: [1.66, 0.02], armB: [1.46, -0.02] });
const BURN_THRUST_AIR = pose({ lean: 0.5, bob: -4, legA: [0.5, 1.3], legB: [-0.5, 0.9], armA: [0.95, 0.02], armB: [0.78, -0.02] });
// ---------------- J: HIS SWORD STRING ----------------
// Down Slash > Spinning Slash. (The Gut Kick and the point-blank Burning Attack finisher are kept below, unused.)
// (sw = where the blade points: 0 = down, 1.57 = forward, 3.14 = up - like the arms)
const JR_GUARD = { armB: [0.5, -1.7] };
const JR_SPIN = [pose({ lean: 0.15, bob: -10, legA: [0.75, 0.7], legB: [-0.6, 0.3], armA: [1.57, 0.05], armB: [-0.9, -0.3], sw: 1.6 }),
                 pose({ lean: -0.05, bob: -12, legA: [0.3, 0.5], legB: [-0.3, 0.6], armA: [0.2, -0.2], armB: [0.2, -0.2], sw: 0.5 })];   // (the blade swinging out in front, then whipping round behind him)
const JR_STRING = {
  jab: { name: 'Down Slash', startup: 0.06, active: 0.07, endlag: 0.15, combo: 'jab2', jrSword: true, sweep: true, lunge: 70, lungeFriction: 0.4,
    hitboxes: [{ x: 56, y: -58, r: 28, dmg: 3.5, base: 110, growth: 0.4, angle: 60 }],
    wind: pose({ ...JR_GUARD, lean: -0.15, bob: -4, legA: [0.45, 0.4], legB: [-0.45, 0.2], armA: [2.75, -0.55], sw: 3.55 }),     // sword raised over his head
    strike: pose({ ...JR_GUARD, lean: 0.4, bob: -12, legA: [0.9, 0.9], legB: [-0.7, 0.2], armA: [1.15, 0.1], sw: 0.7 }) },      // ...brought straight down
  jab2: { name: 'Spinning Slash', startup: 0.05, active: 0.16, endlag: 0.15, jrSword: true, lunge: 110, lungeFriction: 0.4,
    hitboxes: [{ x: 50, y: -62, r: 30, dmg: 3.5, base: 120, growth: 0.4, angle: 55 }, { x: -44, y: -62, r: 28, dmg: 3.5, base: 120, growth: 0.4, angle: 125 }],
    wind: pose({ lean: -0.1, bob: -8, legA: [0.6, 0.6], legB: [-0.5, 0.3], armA: [-0.9, -0.6], armB: [1.1, -1.6], sw: -1.4 }),       // the sword drawn back across him
    strike: JR_SPIN[0],
    step(f, a) {                                                     // ...and he SPINS: the body turns twice, the blade sweeping out in front then round behind
      if (a.phase === 'active') { const k = Math.floor(a.t / 0.04); a.poseOverride = { ...JR_SPIN[k % 2], mirror: k % 4 >= 2, raw: true }; } else a.poseOverride = null;
      return false; } },
  jab3: { name: 'Gut Kick', startup: 0.06, active: 0.06, endlag: 0.2, combo: 'jab4', comboIfHit: true, comboAfter: 0.02, jrSword: true, lunge: 120, lungeFriction: 0.4, hitstunBonus: 0.22,
    hitboxes: [{ x: 50, y: -44, r: 22, dmg: 3, base: 150, growth: 0.25, angle: 14 }],             // (low and flat: they fold over and stay right in front of him)
    wind: pose({ lean: -0.2, bob: -2, legA: [1.55, 2.3], legB: [0.05, 0.2], armA: [-0.7, -0.6], armB: [0.6, -1.9], sw: -0.9 }),       // knee chambered, the sword held back
    strike: pose({ lean: -0.4, bob: -2, legA: [1.62, 0.02], legB: [-0.05, 0.15], armA: [-0.9, -0.4], armB: [0.7, -1.9], sw: -1.1 }),  // heel driven into the gut
    onHit(f, t) { shake = Math.max(shake, 6); dust(t.x, t.y - 40, 6, 1.2); } },
  jab4: { name: 'Burning Attack', startup: 0.22, active: 0.16, endlag: 0.3, hitboxes: [],
    wind: BURN_SIGNS[6][1], strike: BURN_THRUST,                     // fists crossed... then both palms, point blank
    fire(f, mult) { burnAttackShot(f, mult); } } };
// ---------------- UP K: SPIN ATTACK (his recovery) ----------------
// The sword held straight out, he SPINS and rises - every turn of it a hit, carrying anyone caught up with him - and as the
// spin runs out its momentum swings straight on into one last slash at the nearest enemy, whichever way they are.
const SPIN_ATK = { rise: -1350, drift: 200, spinFor: 0.36, turn: 0.045, hits: 4, reach: 58, finDmg: 6, finBase: 640, finGrowth: 2.2 };
const SPIN_POSE = [pose({ lean: 0.05, bob: -4, legA: [0.4, 0.5], legB: [-0.35, 0.7], armA: [1.6, 0.05], armB: [-1.3, -0.2], sw: 1.62 }),
                   pose({ lean: -0.05, bob: -4, legA: [0.25, 0.7], legB: [-0.5, 0.4], armA: [0.9, -0.4], armB: [-1.5, 0], sw: 0.95 })];
const spinBoxes = [];
for (let k = 0; k < SPIN_ATK.hits; k++) {
  const from = k * SPIN_ATK.spinFor / SPIN_ATK.hits, to = from + SPIN_ATK.spinFor / SPIN_ATK.hits - 0.005;
  for (const sd of [1, -1]) spinBoxes.push({ x: 38 * sd, y: -58, r: 40, dmg: 1.6, base: 520, growth: 0, angle: sd > 0 ? 80 : 100, from, to, group: k });   // (carries them up with him)
}
JR_STRING.upRanged = { name: 'Spin Attack', startup: 0.07, active: 0.52, endlag: 0.3, landLag: 0.18, jrSword: true, hitstunBonus: 0.15,
  hitboxes: spinBoxes,
  wind: pose({ lean: 0.2, bob: -12, legA: [0.85, 1.3], legB: [-0.6, 0.6], armA: [-1.2, -0.6], armB: [0.9, -1.6], sw: -1.6 }),   // coiled, the sword drawn back
  strike: SPIN_POSE[0],
  fire(f, mult, c, a) {
    if (a.planted) { burst(f.x, f.y - 50, ['#ffffff', '#bfe6ff'], 16, 0, Math.PI, 420, { grav: 0 }); sfx.whoosh(true); return; }   // (on the ground: he spins right where he stands)
    if (f.upSpecialUsed) return;
    f.upSpecialUsed = true; f.vy = SPIN_ATK.rise; f.vx = f.face * SPIN_ATK.drift; f.ground = false; f.y -= 2; a.air = true;
    burst(f.x, f.y, ['#ffffff', '#bfe6ff'], 14, -Math.PI / 2, 0.8, 480); sfx.whoosh(true);
  },
  step(f, a, dt, inp) {
    const S = SPIN_ATK;
    if (a.phase === 'startup' && a.t < dt * 1.5) a.planted = f.ground && !a.air;      // ON THE GROUND: no rising - and hold K to CHARGE it
    if (a.phase === 'startup' && a.planted && a.t >= this.startup && inp && inp.spcHeld) { a.phase = 'charge'; a.t = 0; return true; }
    if (a.phase === 'charge') a.poseOverride = { ...this.wind, lean: this.wind.lean + Math.sin(time * 70) * 0.04, raw: true };
    if (a.phase !== 'active') { if (a.phase !== 'charge') a.poseOverride = null; return false; }
    if (a.t < S.spinFor) {                                           // THE SPIN: the body turning round and round, blade out
      const k = Math.floor(a.t / S.turn);
      a.poseOverride = { ...SPIN_POSE[k % 2], mirror: k % 4 >= 2, raw: true };
      a.hb = null;
      if (a.planted) { f.vx *= 0.8; f.vy = Math.max(f.vy, 0); }
      for (const key of a.hit) {                                     // anyone the spin catches is CARRIED up with him, round the blade, to the final slash
        const t = fighters[+key.split(':')[0]];
        if (!t || t.respawnTimer > 0 || !(t.action && t.action.type === 'hitstun')) continue;
        const side = Math.sign(t.x - f.x) || f.face;
        t.x = lerp(t.x, f.x + side * 46, Math.min(1, dt * 14)); t.y = lerp(t.y, f.y + 4, Math.min(1, dt * 14)); t.vx = f.vx; t.vy = f.vy; t.ground = false;
      }
      if (Math.random() < dt * 40) { const an = Math.random() * Math.PI * 2; particles.push({ x: f.x + Math.cos(an) * 60, y: f.y - 58 + Math.sin(an) * 18, vx: -Math.sin(an) * 260, vy: Math.cos(an) * 80, life: 0.14, max: 0.14, size: 2, color: '#e8f6ff', type: 'bit', grav: 0 }); }
      return false;
    }
    if (!a.aim) {                                                    // THE FINISH: the spin's last turn swings on at the nearest enemy
      const o = nearestFoe(f);
      let dx = o ? o.x - f.x : f.face, dy = o ? (o.y - o.h / 2) - (f.y - 58) : 0;
      if (!o || Math.hypot(dx, dy) > 520) { dx = f.face; dy = 0; }      // (no one near: a slash straight ahead)
      const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
      if (Math.abs(dx) > 0.05) f.face = Math.sign(dx);
      const fx = Math.abs(dx), th = Math.atan2(fx, dy);               // (as a limb angle: 0 = down, 1.57 = forward, 3.14 = up)
      const carried = o && [...a.hit].some(k => fighters[+k.split(':')[0]] === o);
      const deg = carried ? 45 : clamp(Math.atan2(-dy, fx) * 180 / Math.PI, -60, 85);   // (someone he CARRIED up: launched up and away - not spiked)
      a.aim = { th, dx, dy };
      a.hb = [{ x: fx * S.reach, y: -58 + dy * S.reach, r: 46, dmg: S.finDmg, base: S.finBase, growth: S.finGrowth, angle: deg < -20 ? deg : Math.max(deg, 25), group: 9 }];
      if (!a.planted) { f.vx = dx * 260; f.vy = Math.min(f.vy, -120) + dy * 260; }        // (its momentum: he lunges a little with the swing)
      burst(f.x + dx * 60, f.y - 58 + dy * 60, ['#ffffff', '#bfe6ff'], 12, Math.atan2(dy, dx), 0.5, 520, { grav: 0 }); sfx.whoosh();
    }
    const u = clamp((a.t - S.spinFor) / (this.active - S.spinFor), 0, 1), th = a.aim.th;
    a.poseOverride = { ...lerpPose(pose({ lean: 0.1, bob: -6, legA: [0.5, 0.8], legB: [-0.4, 0.5], armA: [th - 1.6, -0.3], armB: [-1.2, -0.2], sw: th - 1.7 }),
                                   pose({ lean: 0.35, bob: -8, legA: [0.8, 0.9], legB: [-0.6, 0.4], armA: [th + 0.1, 0.05], armB: [-1.4, -0.2], sw: th + 0.25 }), easeOut(clamp(u * 2.2, 0, 1))), raw: true };
    return false;
  } };
// ---------------- SIDE J: METEOR CRASH ----------------
// He BLASTS forward into a knee. Catch someone and it's a BARRAGE, all from the front: nine punches and kicks, each one a dart
// forward (a flash, a smack, a whoosh) driving them back - then a last big kick sends them flying. Miss and he's left open.
const METEOR = { dash: 1350, catchFor: 0.3, catchR: 60, gap: 0.12, dmg: 1.3, lift: 34, push: 16,
  finDmg: 5, finBase: 520, finGrowth: 2.6, finAngle: 38 };
const MC = (o) => pose({ legA: [0.5, 0.6], legB: [-0.45, 0.4], armB: [0.6, -1.7], ...o });
const METEOR_HITS = [   // [how far in front of them he is, his height (from theirs), his pose] - always from the FRONT, driving them back
  [62, 0, MC({ lean: 0.3, armA: [1.6, 0], armB: [0.4, -1.9] })],                                   // straight punch
  [58, -10, MC({ lean: -0.45, legA: [2.0, 0.05], legB: [-0.2, 0.3], armA: [-0.5, -1.2] })],          // roundhouse
  [44, -24, MC({ lean: 0.1, legA: [1.85, 2.4], armA: [1.0, -1.6] })],                               // knee
  [56, 6, MC({ lean: 0.4, armA: [1.35, -1.5], armB: [-0.6, -0.4] })],                               // hook
  [40, -60, MC({ lean: 0.6, legA: [0.6, 0.3], legB: [-0.2, 0.9], armA: [0.9, -0.2], armB: [1.0, -0.3] })],   // a hammer-fist from up high
  [64, 4, MC({ lean: -0.5, legA: [1.65, 0.02], legB: [0.4, 1.7], armA: [-0.8, -1.0] })],           // flying side kick
  [54, -18, MC({ lean: 0.35, armA: [1.8, 0.35], armB: [1.2, -2.0] })],                              // backfist
  [58, -8, MC({ lean: -0.4, legA: [2.3, 0.05], legB: [-0.1, 0.2], armA: [-0.6, -1.3] })],           // high kick
  [56, 0, MC({ lean: 0.3, armA: [1.55, -0.1], armB: [1.45, -0.2] })]];                              // double punch
const METEOR_FIN = MC({ lean: -0.65, legA: [2.55, 0.05], legB: [0.1, 0.4], armA: [-1.0, -0.9], armB: [-0.4, -1.4] });   // the big kick
JR_STRING.sideGround = { name: 'Meteor Crash', startup: 0.1, active: 1.6, endlag: 0.24, landLag: 0.1, hitboxes: [], noClash: true,
  wind: MC({ lean: 0.5, bob: -10, legA: [0.9, 1.2], legB: [-0.8, 0.4], armA: [-0.9, -0.5] }),
  strike: MC({ lean: 0.25, legA: [1.9, 2.4], legB: [-0.3, 0.3], armA: [-0.9, -0.6], armB: [1.0, -1.7] }),     // the knee he flies in with
  floatWhile(f, a) { return !!a.mc; },
  step(f, a, dt) {
    const M = METEOR;
    if (a.phase !== 'active') { a.poseOverride = null; return false; }
    if (!a.mc) {                                                     // THE DASH: flying in, knee first
      if (a.t < dt * 1.5) { f.vx = f.face * M.dash; sfx.whoosh(true); burst(f.x, f.y - 50, ['#ffffff', '#bfe6ff'], 10, f.face > 0 ? Math.PI : 0, 0.5, 380, { grav: 0 }); }
      f.vx = f.face * Math.max(Math.abs(f.vx), M.dash * 0.85);            // (a real burst of speed, the whole way)
      const x = f.x + f.face * 34, y = f.y - 52;
      for (const t of fighters) {
        if (t === f || allies(f, t) || t.respawnTimer > 0 || t.dead || t.poofT > 0 || t.invuln > 0 || !circleHitsFighter(x, y, M.catchR, t)) continue;
        if (t.shielding) { f.vx = -f.face * 200; a.t = this.active; sfx.block(); return false; }     // (blocked: bounced off)
        a.mc = { v: t, n: 0, nextT: a.t, x0: t.x, y0: Math.min(t.y, STAGE.y) - M.lift, side: f.face, zipFrom: null };
        f.vx = f.vy = 0; break;
      }
      if (!a.mc && a.t > M.catchFor) { f.vx *= 0.3; a.t = this.active; }    // (whiffed: he skids to a stop - and he's open)
      return false;
    }
    const C = a.mc, v = C.v;
    if (!v || v.respawnTimer > 0) { a.t = this.active; a.mc = null; return false; }
    const hold = () => { v.x = C.x0; v.y = C.y0; v.vx = v.vy = 0; v.ground = false; if (v.action && v.action.type === 'hitstun') v.action.dur = Math.max(v.action.dur, v.action.t + 0.25); };
    if (C.n < METEOR_HITS.length) {
      hold();
      if (a.t >= C.nextT) {                                          // DART in for the next hit - always from the front, driving them back
        const [ox, oy, ps] = METEOR_HITS[C.n], sx = -C.side * ox;
        C.x0 += C.side * M.push; hold();
        const fx0 = f.x, fy0 = f.y - 50;
        f.x = C.x0 + sx; f.y = C.y0 + 52 + oy; f.vx = f.vy = 0; f.face = C.side;
        for (let k = 0; k < 5; k++) particles.push({ x: f.x - C.side * (10 + k * 9), y: f.y - 50 + (Math.random() - 0.5) * 30, vx: -C.side * 300, vy: 0, life: 0.12, max: 0.12, size: 2.5, color: k % 2 ? '#bfe6ff' : '#ffffff', type: 'bit', grav: 0 });   // (speed lines off him)
        sfx.whoosh(C.n % 3 === 2);
        a.poseOverride = { ...ps, raw: true };
        // ...and HIT: a flash, a smack
        const h = { dmg: M.dmg, base: 60, growth: 0, angle: 45 };
        applyHit(v, h, f.face, powerOf(f), v.x, v.y - 50, { fighter: f }); hold();
        const hx = (f.x + v.x) / 2, hy = v.y - 50 + oy * 0.3;
        burst(hx, hy, ['#ffffff', '#fff3a8', '#bfe6ff'], 12, 0, Math.PI, 420, { grav: 0 }); ring(hx, hy);
        sfx.hit(0.55); shake = Math.max(shake, 5);
        C.n++; C.nextT = a.t + M.gap;
      }
      return false;
    }
    if (!C.fin) {                                                    // THE FINISH: one big kick
      C.fin = a.t;
      f.x = C.x0 - C.side * 60; f.y = C.y0 + 52; f.face = C.side;
      a.poseOverride = { ...METEOR_FIN, raw: true };
      applyHit(v, { dmg: M.finDmg, base: M.finBase, growth: M.finGrowth, angle: M.finAngle }, f.face, powerOf(f), v.x, v.y - 50, { fighter: f });
      burst(v.x, v.y - 50, ['#ffffff', '#fff3a8', '#ffb02e'], 30, 0, Math.PI, 700, { grav: 0 }); ring(v.x, v.y - 50);
      sfx.hit(1); sfx.launch(); shake = Math.max(shake, 12);
      return false;
    }
    if (a.t - C.fin > 0.2) { a.t = this.active; a.mc = null; a.poseOverride = null; }
    return false;
  } };
// ---------------- J IN THE AIR: HIS SWORD ----------------
// AIR SIDE J: a SIDE SLASH, swung from behind him round in front (either way, like his father's).
JR_STRING.fair = { name: 'Side Slash', startup: 0.07, active: 0.12, endlag: 0.18, landLag: 0.1, turnAir: true, jrSword: true, sweep: true, linear: true,
  hitboxes: [{ x: 54, y: -58, r: 36, dmg: 7, base: 320, growth: 4.2, angle: 40 }],
  wind: pose({ lean: -0.15, legA: [0.9, 1.6], legB: [0.4, 1.3], armA: [-1.3, -0.5], armB: [0.7, -1.7], sw: -1.5 }),
  strike: pose({ lean: 0.3, legA: [0.7, 1.3], legB: [0.3, 1.0], armA: [1.65, 0.05], armB: [-0.4, -0.6], sw: 1.7 }),
  fire(f) { sfx.slash(0.7); } };
// AIR UP J: an UP SWIPE - the blade carved in an arc over his head, from in front of him round to behind
JR_STRING.uair = { name: 'Up Swipe', startup: 0.07, active: 0.14, endlag: 0.18, landLag: 0.1, jrSword: true, sweep: true, linear: true,
  hitboxes: [{ x: 36, y: -96, r: 34, dmg: 6, base: 330, growth: 4, angle: 82, from: 0, to: 0.07, group: 0 },
             { x: -4, y: -124, r: 38, dmg: 6, base: 330, growth: 4, angle: 90, from: 0.05, to: 0.14, group: 0 }],
  wind: pose({ lean: 0.2, legA: [0.8, 1.5], legB: [0.3, 1.2], armA: [1.5, -0.2], armB: [0.6, -1.6], sw: 1.55 }),
  strike: pose({ lean: -0.3, legA: [0.6, 1.2], legB: [0.2, 1.0], armA: [4.3, 0.05], armB: [0.8, -1.6], sw: 4.45 }),   // (round over the top: up, then behind)
  fire(f) { sfx.slash(0.7); } };
// AIR DOWN J: DOWN THRUST (young Link's) - the sword pointed straight down under him and he DROPS onto them. Every hit POGOS him
// back up off them (up to POGO.max a time), and it can hit again on the way back down. Landing ends it.
const POGO = { fall: 820, hang: 0.12, hangVy: 90, bounce: -1080, again: 0.16, max: 4, drop: 1200, dropT: 0.18, ease: 5000 };   // (drop / dropT: the first PLUNGE off the hang - as fast as anything falls - then it eases back down to the normal fall)   // (hang: a moment poised over them first, then the drop builds up)
JR_STRING.dair = { name: 'Down Thrust', startup: 0.1, active: 2.5, endlag: 0.2, landLag: 0.2, whiffLag: 0.08, jrSword: true,
  hitboxes: [{ x: 6, y: 20, r: 26, dmg: 6, base: 300, growth: 3, angle: 72 }],
  wind: pose({ lean: -0.1, legA: [0.9, 1.9], legB: [0.6, 1.7], armA: [2.6, -0.4], armB: [0.8, -1.6], sw: 3.1 }),           // sword raised...
  strike: pose({ lean: 0.05, bob: -4, legA: [1.1, 2.1], legB: [0.8, 1.9], armA: [0.25, 0.25], armB: [0.7, -1.6], sw: 0 }),  // ...and pointed straight DOWN, knees tucked
  fire(f, mult, c, a) { a.pogo = 0; sfx.whoosh(); },
  step(f, a, dt) {
    if (a.phase !== 'active') return false;
    if (a.hit.size && a.pogoT === undefined) {                        // a hit: BOUNCE
      if (a.pogo++ < POGO.max) { f.vy = POGO.bounce; sfx.hit(0.4); }
      a.pogoT = a.t;
    }
    if (a.pogoT !== undefined && a.t - a.pogoT > POGO.again) { a.hit.clear(); a.pogoT = undefined; }   // (it can hit again on the way back down)
    if (a.t < POGO.hang && a.pogoT === undefined && !a.pogo) f.vy = Math.min(f.vy, POGO.hangVy);   // (poised for a moment...)
    const plunge = !a.pogo && a.pogoT === undefined && a.t >= POGO.hang && a.t < POGO.hang + POGO.dropT;
    if (plunge) f.vy = Math.max(f.vy, POGO.drop);                     // (...then he PLUNGES - a hard first drop, sword first...)
    else if (f.vy > POGO.fall) f.vy = approach(f.vy, POGO.fall, POGO.ease * dt);   // (...easing back to his normal fall after it)
    return false;
  } };
JR.moves = { ...LANCE_MOVES, ...JR_STRING,
  sideRanged: { name: 'Burning Attack', startup: 0.56, active: 0.16, endlag: 0.24, landLag: 0.12,
    wind: BURN_SIGNS[0][1], strike: BURN_THRUST,
    fire(f, mult) { burnAttackShot(f, mult); },
    step(f, a, dt) {
      const air = !f.ground;
      if (a.phase === 'startup') {
        const u = clamp(a.t / (this.startup * (a.startupMul || 1)), 0, 1);
        let i = 0; while (i < BURN_SIGNS.length - 1 && u >= BURN_SIGNS[i + 1][0]) i++;
        const from = BURN_SIGNS[Math.max(0, i - 1)][1], into = clamp((u - BURN_SIGNS[i][0]) / 0.05, 0, 1);   // (snaps from sign to sign)
        a.poseOverride = { ...lerpPose(from, BURN_SIGNS[i][1], into), raw: true };
        if (air) { f.vy = Math.min(f.vy, 50); f.vx *= Math.exp(-dt * 4); }                                   // (he hangs there for it)
        if (u > 0.67 && Math.random() < dt * 70) {                                                           // ki drawn into his fists
          const an = Math.random() * Math.PI * 2, x = f.x + f.face * 16, y = f.y - 78;
          particles.push({ x: x + Math.cos(an) * 46, y: y + Math.sin(an) * 46, vx: -Math.cos(an) * 300, vy: -Math.sin(an) * 300, life: 0.14, max: 0.14, size: 2, color: Math.random() < 0.4 ? '#ffffff' : BURN_ATK.color, type: 'bit', grav: 0 });
        }
      } else if (a.phase === 'active') {
        a.poseOverride = { ...(a.burnAir ? BURN_THRUST_AIR : BURN_THRUST), raw: true };
        if (air) f.vy = Math.min(f.vy, 30);
      } else a.poseOverride = null;
      return false;
    } } };

for (let i = 1; i <= 9; i++) delete JR.moves['str' + i];             // (he has his sword string, not his father's kicks)
const BURN_MOVE = JR.moves.sideRanged;   // (the Burning Attack as first built - for side K)
// K: BURNING ATTACK takes the Kamehameha's place - and HOLD K to charge it like one: the ball grows, and so does what it does
// (up to CHARGE_BONUS more, same as every charged move). Side K is his father's Destructo Disc again for now.
JR.moves.neutralRanged = { ...BURN_MOVE, name: 'Burning Attack', charge: true, startup: 0.5,
  fire(f, mult, c) { burnAttackShot(f, mult, c || 0); },
  step(f, a, dt) {
    if (a.phase === 'charge') {                                      // charging: he KEEPS going through the hand signs till you let go
      const n = 6, per = 0.06, k = a.t / per, i = Math.floor(k) % n;   // (the six signs before the crossed fists, round and round)
      a.poseOverride = { ...lerpPose(BURN_SIGNS[(i + n - 1) % n][1], BURN_SIGNS[i][1], clamp((k % 1) / 0.45, 0, 1)), raw: true };
      if (Math.random() < dt * (40 + 60 * clamp(a.charge / MAX_CHARGE, 0, 1))) {   // ki drawn into his hands, more as it builds
        const an = Math.random() * Math.PI * 2, x = f.x + f.face * 16, y = f.y - 78;
        particles.push({ x: x + Math.cos(an) * 46, y: y + Math.sin(an) * 46, vx: -Math.cos(an) * 300, vy: -Math.sin(an) * 300, life: 0.14, max: 0.14, size: 2, color: Math.random() < 0.4 ? '#ffffff' : BURN_ATK.color, type: 'bit', grav: 0 });
      }
      if (!f.ground) { f.vy = Math.min(f.vy, 50); f.vx *= Math.exp(-dt * 4); }
      return false;
    }
    return BURN_MOVE.step.call(this, f, a, dt);
  } };
// ---------------- SIDE K: JUSTICE SLASH (Colten's old Cross Slash, made his) ----------------
// A string of sword cuts, ONE PER PRESS of side K. Every cut STUNS them for a moment and brushes one stroke of the kanji
// 正 (JUSTICE) in the air beside him - indigo ink with a burning GOLD edge; the 5th cut completes it, the kanji FLASHES and
// that last cut hits much harder and launches. The stun only just lasts until the next cut IF he presses straight away -
// be slow at all and they're free to get out of the way. Like his ki, it MARKS whoever it catches (once a string), so his
// next Z vanish can blink him straight behind them.
const JRK = { strokes: 5, slashT: 0.14, hitAt: 0.06, window: 0.45, stun: 0.34, lunge: 300, reach: 62, r: 50, endlag: 0.28,
              hit: { dmg: 2.4, base: 60, growth: 0, angle: 45 }, final: { dmg: 7, base: 440, growth: 5.2, angle: 38 } };
const JRK_GROUND = { legA: [0.9, 0.9], legB: [-0.7, 0.2] };
const JRK_POSES = () => [                                           // the five cuts: down, across, up, across, and DOWN through
  { wind: JR_STRING.jab.wind, strike: JR_STRING.jab.strike },
  { wind: JR_STRING.jab2.wind, strike: JR_SPIN[0] },
  { wind: pose({ ...JR_STRING.uair.wind, ...JRK_GROUND }), strike: pose({ ...JR_STRING.uair.strike, ...JRK_GROUND, armA: [3.3, 0.05], sw: 3.4 }) },
  { wind: pose({ ...JR_STRING.fair.wind, ...JRK_GROUND }), strike: pose({ ...JR_STRING.fair.strike, ...JRK_GROUND }) },
  { wind: JR_STRING.jab.wind, strike: pose({ ...JR_GUARD, lean: 0.55, bob: -18, legA: [1.15, 1.2], legB: [-0.95, 0.15], armA: [1.0, 0.1], sw: 0.55 }) }];
JR.moves.sideRanged = { name: 'Justice Slash', startup: 0.05, active: 0.1, endlag: JRK.endlag, landLag: 0.12, ckSlash: true, ckN: JRK.strokes, jrSword: true,
  wind: JR_STRING.jab.wind, strike: JR_STRING.jab.strike,
  step(f, a, dt) {
    const P = JRK_POSES(), sc = (figureOf(f).look.scale || 1);
    if (a.fx === undefined) { a.fx = 'slash'; a.n = 0; a.t = 0; a.phase = 'active'; a.struck = false; f.jrk = { n: 0, t: 0, flashT: 0, life: 1 }; f.spcBuf = 0; sfx.whoosh(); }
    if (a.fx === 'slash') {
      const Q = P[a.n]; a.poseOverride = { ...lerpPose(Q.wind, Q.strike, easeOut(clamp(a.t / JRK.slashT, 0, 1))), raw: true };
      if (f.ground) f.vx = a.t < JRK.hitAt + 0.03 ? f.face * JRK.lunge : approach(f.vx, 0, FRICTION * dt); else f.vy = Math.min(f.vy, 60);
      if (a.t >= JRK.hitAt && !a.struck) {                             // THE CUT - and a stroke of the kanji
        a.struck = true; f.jrk.n = a.n + 1; f.jrk.t = 0;
        const last = a.n === JRK.strokes - 1, g = 's' + a.n;
        fxHit(f, a, f.x + f.face * JRK.reach * sc, f.y - 60 * sc, JRK.r * sc, last ? JRK.final : JRK.hit, f.face, g);
        for (const t of (a.hitG && a.hitG[g]) || []) {
          markKi(f, t, a);                                             // (MARKED - once a string)
          if (!last && t.action && t.action.type === 'hitstun') {        // STUNNED - just long enough for the next cut, if he's quick
            t.action.dur = t.action.t + JRK.stun; t.action.locked = true; t.vx = 0; t.vy = t.ground ? 0 : -20;
            for (let k = 0; k < 3; k++) bolt(t.x, t.y - 50, Math.random() * Math.PI * 2, 30, 0.1, BURN_ATK.color);
          }
        }
        if (last) {                                                    // 正 COMPLETE: it FLASHES - and this one sends them flying
          f.jrk.flashT = 0.6; shake = Math.max(shake, 16); hitstop = Math.max(hitstop, 0.1); sfx.huge ? sfx.huge() : sfx.slam();
          impactFrame = Math.max(impactFrame, 0.07); impactAt = { x: f.x + f.face * JRK.reach * sc, y: f.y - 60 * sc, ang: 0, all: false, focus: true };
          burst(f.x + f.face * JRK.reach * sc, f.y - 60 * sc, ['#ffd94a', '#fff3b0', '#ffffff', '#8f7bff'], 30, 0, Math.PI, 700, { grav: 0 });
        } else sfx.slash(1.1);
      }
      if (a.t >= JRK.slashT) { if (a.n >= JRK.strokes - 1) { a.fx = 'end'; a.phase = 'end'; a.t = 0; } else { a.fx = 'wait'; a.t = 0; } }
      return true;
    }
    if (a.fx === 'wait') {                                             // waiting for the next press of side K
      a.poseOverride = { ...P[a.n].strike, raw: true };
      if (f.ground) f.vx = approach(f.vx, 0, FRICTION * dt); else f.vy = Math.min(f.vy, 120);
      if (f.spcBuf > 0) { f.spcBuf = 0; a.n++; a.fx = 'slash'; a.t = 0; a.struck = false; ghosts.push({ fig: figureOf(f), life: 0.16, max: 0.16, color: '#ffd94a' }); sfx.whoosh(); return true; }
      if (a.t >= JRK.window) { a.fx = 'end'; a.phase = 'end'; a.t = 0; }
      return true;
    }
    a.poseOverride = null;
    if (a.t >= JRK.endlag) f.action = null;
    return true;
  } };
// THE KANJI 正 - five brush strokes in a 100 x 100 box (top bar, the centre stroke down, the short bar off it, the short
// left stroke, then the long bottom bar), drawn with Colten's brush (ckBrushPoly)
const JR_JUSTICE = JR.moves.sideRanged;   // (JUSTICE SLASH: off his kit for now - side K is the BURNING ATTACK; kept here, unused)
// ---------------- SIDE K: the BURNING ATTACK (the hand signs, then the ball of ki - as first built) ----------------
JR.moves.sideRanged = BURN_MOVE;
// ---------------- K: MASENKO - both hands brought up over his forehead, the ki gathering there in a golden ball as he
// charges, then both palms thrust out and a golden beam fired. Built like his father's Kamehameha: HOLD K to charge it,
// AIM IT while it charges (UP, DOWN in the air, or turned round), and he floats in the air while he charges and fires.
// (No overcharge and no Instant Transmission - those are Lance's own.)
const MASENKO = { startup: 0.22, active: 0.5, endlag: 0.28, chargeRate: 1.3 };
const MAS_UP = pose({ lean: -0.18, bob: -8, legA: [0.75, 0.6], legB: [-0.75, 0.2], armA: [2.0, -0.94], armB: [1.88, -0.9] });     // (palms together just in front of his forehead)
const MAS_PUSH = pose({ lean: 0.22, bob: -10, legA: [0.85, 0.7], legB: [-0.85, 0.2], armA: [1.57, 0], armB: [1.47, 0.05] });     // (both palms thrust out)
JR.moves.neutralRanged = { name: 'Masenko', startup: MASENKO.startup, active: MASENKO.active, endlag: MASENKO.endlag, charge: true, landLag: 0.12, beam: true,
  chargeRate: MASENKO.chargeRate, airHover: true, masenko: true,
  wind: MAS_UP, strike: MAS_PUSH,
  fire(f, mult, c, a) { spawnBeam(f, mult, c, 0, a ? a.aim || 0 : 0); },
  step(f, a, dt, inp) {
    if (a.phase === 'charge' || a.phase === 'startup') {           // AIM IT while charging (like the Kamehameha)
      if (inp.up) a.aim = -1;
      else if (inp.down && !f.ground) a.aim = 1;
      else if (inp.dir) { a.aim = 0; f.face = inp.dir; }
      if (f.ground && a.aim === 1) a.aim = 0;
      // the ki gathering over his forehead: drawn in from all round, more as it builds
      const sc = (figureOf(f).look.scale || 1), cf = clamp((a.charge || 0) / MAX_CHARGE, 0, 1);
      const hd = titleHand({ x: f.x, y: f.y, s: 1, face: f.face }, MAS_UP, figureOf(f).look), hx = hd.x, hy = hd.y - 4 * sc;   // (right at his palms)
      if (Math.random() < dt * (30 + 70 * cf)) {
        const an = Math.random() * Math.PI * 2, d = 40 + 20 * cf;
        particles.push({ x: hx + Math.cos(an) * d, y: hy + Math.sin(an) * d, vx: -Math.cos(an) * d * 7, vy: -Math.sin(an) * d * 7, life: 0.14, max: 0.14, size: 2, color: Math.random() < 0.4 ? '#ffffff' : kiColor(f), type: 'bit', grav: 0 });
      }
      a.masOrb = { x: hx, y: hy, r: (5 + 9 * cf) * sc };
    } else a.masOrb = null;
    if (a.phase === 'active' && a.aim) {                            // palms thrust up / down instead
      a.poseOverride = a.aim < 0 ? pose({ ...MAS_PUSH, armA: [3.0, 0.02], armB: [2.85, 0.05], lean: -0.15 })
                                 : pose({ ...MAS_PUSH, armA: [0.15, 0.02], armB: [0.3, 0.05], lean: 0.3, legA: [0.8, 1.2], legB: [-0.2, 0.8] });
    }
    return false;
  } };
// (the golden ball of ki over his forehead while he charges - drawn over him, see drawFighters' extras)
function drawMasenkoOrbs() {
  for (const f of fighters) {
    const a = f.action, o = a && a.type === 'attack' && a.move === JR.moves.neutralRanged && a.masOrb;
    if (!o) continue;
    const fl = 0.85 + 0.15 * Math.sin(time * 40);
    const g = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r * 3.2);
    g.addColorStop(0, 'rgba(255,255,240,0.95)'); g.addColorStop(0.3, 'rgba(255,224,102,0.7)'); g.addColorStop(1, 'rgba(255,200,60,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(o.x, o.y, o.r * 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fffbe6'; ctx.beginPath(); ctx.arc(o.x, o.y, o.r * fl, 0, Math.PI * 2); ctx.fill();
  }
}
const JRK_BRUSH = [
  { pts: [[16, 13], [50, 10], [84, 13]], w: t => 10 - 4 * t },
  { pts: [[50, 13], [50, 50], [50, 88]], w: t => 11 - 3 * t },
  { pts: [[52, 50], [66, 48], [80, 51]], w: t => 9 - 4 * t },
  { pts: [[27, 52], [27, 70], [27, 88]], w: t => 9 - 2 * t },
  { pts: [[7, 91], [50, 88], [95, 91]], w: t => t < 0.85 ? 8 + 6 * t : 13 * (1 - (t - 0.85) / 0.15) + 2 },
];
function drawJrKanji() {
  for (const f of fighters) {
    const K = f.jrk; if (!K) continue;
    if (f.respawnTimer > 0) { f.jrk = null; continue; }
    K.t += 1 / 60;
    const live = f.action && f.action.type === 'attack' && f.action.move === JR_JUSTICE && f.action.fx !== 'end';
    if (K.flashT > 0) K.flashT -= 1 / 60; else if (!live) { K.life -= 1 / 60 * 1.8; if (K.life <= 0) { f.jrk = null; continue; } }
    const sc = (figureOf(f).look.scale || 1), S = 80 * sc, fl = Math.max(0, K.flashT) / 0.6, k = (1 + 0.3 * fl) * S / 100;
    const cx = f.x - f.face * 92 * sc, cy = f.y - 170 * sc, al = Math.max(0, Math.min(1, K.life));
    const toW = (x, y) => ({ x: cx + (x - 50) * k, y: cy + (y - 50) * k });
    ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k); ctx.translate(-50, -50); ctx.globalAlpha = al;
    const fillPoly = poly => { ctx.beginPath(); ctx.moveTo(poly[0][0], poly[0][1]); for (const q of poly) ctx.lineTo(q[0], q[1]); ctx.closePath(); };
    const g = ctx.createRadialGradient(50, 50, 4, 50, 50, 70); g.addColorStop(0, 'rgba(255,210,60,' + (0.22 + 0.4 * fl) + ')'); g.addColorStop(1, 'rgba(140,110,255,0)');
    ctx.fillStyle = g; ctx.fillRect(-25, -25, 150, 150);
    for (let i = 0; i < JRK_BRUSH.length; i++) {
      const st = JRK_BRUSH[i], done = i < K.n, frac = !done ? 1 : i === K.n - 1 ? clamp(K.t / 0.1, 0.02, 1) : 1;
      const { poly, c } = ckBrushPoly(st, frac);
      if (!done) { fillPoly(poly); ctx.fillStyle = 'rgba(10,8,30,0.28)'; ctx.fill(); continue; }   // (still to come: a faint shadow)
      ctx.shadowColor = fl > 0 ? '#fffbe0' : '#ffc21a'; ctx.shadowBlur = 14 + 26 * fl;           // GOLD EDGE glowing round it...
      fillPoly(poly); ctx.strokeStyle = fl > 0.35 ? '#fffbe0' : '#ffd94a'; ctx.lineWidth = 4.5 + Math.sin(time * 18 + i) * 1.2; ctx.lineJoin = 'round'; ctx.stroke();
      ctx.shadowBlur = 0;
      const ink = ctx.createLinearGradient(0, 0, 100, 100); ink.addColorStop(0, fl > 0.35 ? '#fff3b0' : '#2a2370'); ink.addColorStop(1, fl > 0.35 ? '#ffc21a' : '#120d3a');   // ...the indigo ink on top
      fillPoly(poly); ctx.fillStyle = ink; ctx.fill();
      if (al > 0.2 && Math.random() < (fl > 0 ? 0.9 : 0.35) * frac) {   // golden ki sparks drifting up off it
        const q = c[Math.floor(Math.random() * c.length)], w = toW(q.x, q.y - q.w * 0.3);
        particles.push({ x: w.x, y: w.y, vx: (Math.random() - 0.5) * 40, vy: -60 - Math.random() * 80, life: 0.3, max: 0.3, size: 2, color: Math.random() < 0.4 ? '#ffffff' : '#ffd94a', type: 'bit', grav: 0 });
      }
    }
    ctx.restore();
  }
}
function burnAttackShot(f, mult, c = 0) {
  const B = BURN_ATK, air = !f.ground, an = air ? B.airAngle : 0, R = lerp(B.r, B.rFull, clamp(c, 0, 1));   // (c: how charged - a bigger ball)
  if (f.action) f.action.burnAir = air;
  spawnShot(f, { x: air ? 34 : 46, y: air ? -42 : -64, vx: Math.cos(an) * B.speed, vy: Math.sin(an) * B.speed, r: R, dmg: B.dmg, base: 130, growth: 0.4, angle: 40, life: 1e6 }, mult);
  Object.assign(projectiles[projectiles.length - 1], { burnAtk: true, noRange: true, color: B.color, trailLen: 7, stun: B.stun, stunKeep: 0, stunHang: true, stunColor: B.color, burnThrough: true });
  const s = projectiles[projectiles.length - 1];
  burst(s.x, s.y, [B.color, '#ffffff'], 20, f.face > 0 ? -an : Math.PI + an, 0.7, 560, { grav: 0 });
  if (air) f.vx -= f.face * 120; else f.vx = -f.face * 110;         // (the kick of it)
  shake = Math.max(shake, 7); sfx.beam(0.6);
}
// it hits something: a pop of golden ki
function burnAttackPop(s) {
  ring(s.x, s.y); burst(s.x, s.y, [BURN_ATK.color, '#ffffff', '#ffb02e'], 34, 0, Math.PI, 620, { grav: 0 });
  shake = Math.max(shake, 8); sfx.blast();
}
// just the ball: white-hot in the middle, gold round it, a soft glow and a short fading tail (no beams off it)
function drawBurnAttack(s) {
  ctx.save();
  s.trail.forEach((t, i) => { const k = (i + 1) / (s.trail.length + 1); ctx.globalAlpha = 0.22 * k; ctx.fillStyle = BURN_ATK.color; ctx.beginPath(); ctx.arc(t.x, t.y, s.r * (0.45 + 0.5 * k), 0, Math.PI * 2); ctx.fill(); });
  ctx.globalAlpha = 1;
  const R = s.r * (1 + 0.05 * Math.sin(time * 45)), g = ctx.createRadialGradient(s.x, s.y, R * 0.7, s.x, s.y, R * 2);
  g.addColorStop(0, 'rgba(255,226,90,0.75)'); g.addColorStop(1, 'rgba(255,205,60,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s.x, s.y, R * 2, 0, Math.PI * 2); ctx.fill();
  const b = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, R);
  b.addColorStop(0, '#ffffff'); b.addColorStop(0.5, '#fffbd8'); b.addColorStop(0.8, '#ffe76a'); b.addColorStop(1, '#f7c21e');
  ctx.fillStyle = b; ctx.beginPath(); ctx.arc(s.x, s.y, R, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// THE CPU: throws it from any distance, and from above when they're on the line it'll take
function jrAI(f, ai, o, adx, dy, toward, oa) {
  if (f.char !== 'LANCEJR' || f.minion || !o || time < (o.burnSafe ?? -9)) return false;
  const line = f.ground ? adx > 230 && adx < 1500 && Math.abs(dy) < 60 && Math.random() < 0.12
                        : dy > 70 && Math.abs(adx - dy / Math.tan(BURN_ATK.airAngle)) < 80 && Math.random() < 0.3;
  if (!line) return false;
  ai.dir = 0; ai.run = false; ai.tapSpc = true; return true;
}

// ---------------- HIS SECOND ARM ----------------
// His father's poses only ever use ONE arm, so the other would just hang there: it guards, or joins in (both hands on a beam,
// both flung back on an aura burst). Only fills in poses that leave it at rest.
function jrArms(p, ps) {
  if (!ps || ps.armB !== NEUTRAL_POSE.armB || ps.grip) return ps;
  const A = ps.armA || NEUTRAL_POSE.armA, m = p.action && p.action.type === 'attack' ? p.action.move : null;
  if ((m && (m.beam || m.auraBurst || m.name === 'Ki Burst' || m.name === 'Tenma Kiai')) || (p.action && /Beam|beamClash/.test(p.action.type))) return { ...ps, armB: [A[0] - 0.12, A[1] - 0.06] };
  return { ...ps, armB: A[0] < 0 ? [0.8, -1.6] : [0.45, -1.8] };
}

// ---------------- HOW HE LOOKS ----------------
const JR_SHEATH = { tip: 11, none: false };   // (where the scabbard's end sits, ahead of his hip - a video can tuck it in behind him)
// the sword slung across his back (drawn first, behind everything): the hilt over his back shoulder, the scabbard down past his hip
function drawJrSword(hip, shoulder, f, opts, C, drawn) {   // (drawn: it's in his hand - just the empty scabbard)
  if (JR_SHEATH.none) return;   // (a video's younger Lance Jr: no sword yet)
  const a = { x: shoulder.x - f * 17, y: shoulder.y - 17 }, b = { x: hip.x + f * JR_SHEATH.tip, y: hip.y + 13 };
  const L = Math.hypot(b.x - a.x, b.y - a.y), ux = (b.x - a.x) / L, uy = (b.y - a.y) / L, at = d => [a.x + ux * d, a.y + uy * d];
  const seg = (d0, d1, w, col) => { ctx.strokeStyle = opts.tint || col; ctx.lineWidth = w + (opts.outline || 0); ctx.beginPath(); ctx.moveTo(...at(d0)); ctx.lineTo(...at(d1)); ctx.stroke(); };
  const save = [ctx.strokeStyle, ctx.lineWidth, ctx.lineCap];
  ctx.lineCap = 'butt';
  seg(14, L, 7, sketch ? '#333333' : '#5a2f22'); seg(L - 5, L + 3, 8, C.steel);        // scabbard + its metal tip
  if (drawn) { [ctx.strokeStyle, ctx.lineWidth, ctx.lineCap] = save; return; }
  seg(0, 13, 5, sketch ? '#222222' : '#7a2d24');                                       // the wrapped grip
  ctx.lineCap = 'round'; seg(-3, -1, 7, C.steel);                                      // pommel
  ctx.strokeStyle = opts.tint || C.steel; ctx.lineWidth = 4 + (opts.outline || 0);      // guard
  const [gx, gy] = at(14); ctx.beginPath(); ctx.moveTo(gx - uy * 8, gy + ux * 8); ctx.lineTo(gx + uy * 8, gy - ux * 8); ctx.stroke();
  [ctx.strokeStyle, ctx.lineWidth, ctx.lineCap] = save;
}
function jrBoot(hip, leg, f, C, far) { giBoot(hip, leg, f, { blue: far ? C.bootD : C.boot }); }
// black tank, baggy black trousers, yellow boots and belt, the cropped jacket hanging open, the teal strap
function drawJrBody(hip, shoulder, pz, f, LW, C) {
  const ux = (shoulder.x - hip.x) / TORSO, uy = (shoulder.y - hip.y) / TORSO, px = -uy * f, py = ux * f;   // (u: up the spine, p: out of his chest)
  const P = (al, ac) => [hip.x + ux * al + px * ac, hip.y + uy * al + py * ac];
  const path = (pts, close) => { ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(...q) : ctx.moveTo(...q)); if (close) ctx.closePath(); };
  ctx.strokeStyle = C.tank; ctx.lineWidth = LW + 3; line(hip, shoulder);
  ctx.strokeStyle = C.pants; ctx.lineWidth = LW + 3; limb(hip, pz.legA, LEG_UP, LEG_LOW, f); ctx.lineWidth = LW + 1; jrBoot(hip, pz.legA, f, C, false);
  ctx.fillStyle = C.jacket; path([P(TORSO + 3, -8), P(TORSO + 3, 4), P(TORSO - 5, 4.5), P(8, 2.5), P(7, -8.5)], true); ctx.fill();   // the jacket: cropped at the ribs, open at the front
  ctx.strokeStyle = C.jacketD; ctx.lineWidth = 1.6; path([P(TORSO + 2, 4), P(TORSO - 5, 4.5), P(8, 2.5), P(7, -8.5)]); ctx.stroke();
  ctx.strokeStyle = C.strap; ctx.lineWidth = 3.2; path([P(TORSO + 2, -5), P(5, 7)]); ctx.stroke();                                       // the sword's strap
  ctx.fillStyle = C.buckle; ctx.beginPath(); ctx.arc(...P(13, 1.2), 2.1, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = C.boot; ctx.lineWidth = 5; path([P(3, -7.5), P(3, 7.5)]); ctx.stroke();                                             // belt
  ctx.fillStyle = C.buckle; ctx.beginPath(); ctx.arc(...P(3, 4), 2.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = C.jacketD; path([P(TORSO + 7, -7), P(TORSO + 6, 5), P(TORSO - 1, 6), P(TORSO, -8)], true); ctx.fill();               // the popped collar
  ctx.lineWidth = LW;
}
// a bare hand on the end of the sleeve
function jrHand(shoulder, arm, f, grip, col) {
  let x, y;
  if (grip) { x = grip.x; y = grip.y; if (Math.hypot(x - shoulder.x, y - shoulder.y) > 31) { const k = 31 / Math.hypot(x - shoulder.x, y - shoulder.y); x = shoulder.x + (x - shoulder.x) * k; y = shoulder.y + (y - shoulder.y) * k; } }
  else { const [th, b] = arm; x = shoulder.x + (Math.sin(th) * 16 + Math.sin(th - b) * 16) * f; y = shoulder.y + Math.cos(th) * 16 + Math.cos(th - b) * 16; }
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
}
// lavender CURTAINS: parted in the middle, falling either side of his face to his jaw
function drawJrHair(head, f, fig, look, opts, ink) {
  const col = fig.ssg ? SSG.hair : look.jrHair, sw = Math.sin(time * 4) * 0.5 - clamp((fig.vx || 0) * f / 900, -1, 1) * 2.5;
  const X = d => head.x + f * d, Y = d => head.y + d;
  ctx.fillStyle = sketch ? PAPER : opts.tint || col;
  ctx.beginPath(); ctx.moveTo(X(-12 + sw), Y(9));
  ctx.quadraticCurveTo(X(-20), Y(-6), X(-12), Y(-15)); ctx.quadraticCurveTo(X(-4), Y(-22), X(5), Y(-18));
  ctx.quadraticCurveTo(X(14), Y(-20), X(17), Y(-9)); ctx.quadraticCurveTo(X(18.5), Y(-2), X(15 + sw * 0.5), Y(6));       // the front curtain...
  ctx.quadraticCurveTo(X(14), Y(-4), X(7), Y(-12));                                                                        // ...up to the parting
  ctx.quadraticCurveTo(X(5), Y(-4), X(2 + sw * 0.5), Y(5)); ctx.lineTo(X(-1), Y(0));                                        // the near one, over his ear
  ctx.lineTo(X(-4 + sw * 0.6), Y(7)); ctx.lineTo(X(-7), Y(2)); ctx.lineTo(X(-12 + sw), Y(9)); ctx.closePath(); ctx.fill();
  if (opts.tint) return;
  ctx.strokeStyle = sketch ? ink : shade(look.jrHair, 0.62); ctx.lineWidth = sketch ? 2 : 1.3; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();
  if (sketch) return;
  for (const [cx, cy, ex, ey] of [[13, -15, 15, -3], [1, -13, 0, -2], [-5, -14, -5, 2], [-11, -10, -10, 4]]) { ctx.beginPath(); ctx.moveTo(X(5.5), Y(-17)); ctx.quadraticCurveTo(X(cx), Y(cy), X(ex), Y(ey)); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X(-10), Y(-11)); ctx.quadraticCurveTo(X(-5), Y(-16.5), X(1), Y(-15.5)); ctx.stroke();
}
// SUPER SAIYAN: short, EVEN spikes, all about the same size, close to his head and swept the same way (up and back), with his
// centre parting still falling either side of his forehead. Painted back to front: a darker row, then a gold row sitting in the
// gaps between them, then the pale gold bangs. Super Saiyan 2: a touch longer and sharper, with one less loose strand.
// Each lock: [root x, y, pull x, y, pull x, y, tip x, y, half-width]   (from his head, + = the way he faces)
const jrSpike = (root, dir, len, hw) => {                           // (root: where on his scalp, 0 = the top, + = his face; dir: where it points, 0 = up, - = back)
  const ox = Math.sin(root), oy = -Math.cos(root), dx = Math.sin(dir), dy = -Math.cos(dir), x = ox * 10, y = oy * 10 - 1, tx = x + ox * 3 + dx * len, ty = y + oy * 3 + dy * len;
  return [x, y, x + ox * len * 0.4, y + oy * len * 0.4, tx - dx * len * 0.4 - dy * 2.5, ty - dy * len * 0.4 + dx * 2.5, tx, ty, hw];
};
const JR_SSJ = {
  back: [[-1.5, -1.12, 19], [-0.95, -0.84, 22], [-0.4, -0.54, 23], [0.1, -0.22, 22]].map(q => jrSpike(...q, 6.6)),
  mid: [[-2.05, -1.5, 9, 3.4], [-1.65, -1.2, 14, 5], [-1.15, -0.95, 16, 5.6], [-0.6, -0.66, 17, 5.8], [-0.08, -0.36, 17, 5], [0.3, -0.04, 15, 3.2]].map(q => jrSpike(...q)),
  front: [[5, -13, 1, -20, -9, -19, -10, -5, 2.7], [7, -13, 11, -20, 18.5, -17, 17, -4, 2.6], [5.5, -12, 2, -17, -4, -15, -4, -4, 2]] };
function drawJrSsjHair(head, f, fig, look, opts, ink) {
  const two = fig.lanceForm === 2, flat = sketch || opts.tint, gold = sketch ? PAPER : opts.tint || look.ssjHair;
  const C = flat ? { back: gold, mid: gold, front: gold } : { back: '#dca21a', mid: gold, front: '#fff0a0' };
  const line = sketch ? ink : '#7a4f08', wx = clamp((fig.vx || 0) * f / 900, -1, 1) * 5, wy = clamp((fig.vy || 0) / 1400, -1, 1) * 4;
  const N = 14, X = x => head.x + f * x, Y = y => head.y + y;
  const lock = (q, i, part) => {
    const fr = part === 'front', g = fr ? 1 : (two ? 1.15 : 1) * (1 + 0.03 * Math.sin(time * 8 + i * 2.3)), hw = q[8] * (two && !fr ? 0.88 : 1), sway = Math.sin(time * 9 + i * 1.9) * (fr ? 0.5 : 0.9);
    const p = k => [q[0] + (q[k] - q[0]) * g, q[1] + (q[k + 1] - q[1]) * g], P = [p(0), p(2), p(4), p(6)], A = [], B = [], mid = [];
    for (let n = 0; n <= N; n++) {
      const t = n / N, u = 1 - t, e = t * t * (fr ? 0.35 : 1);
      const at = d => u * u * u * P[0][d] + 3 * u * u * t * P[1][d] + 3 * u * t * t * P[2][d] + t * t * t * P[3][d];
      const dv = d => u * u * (P[1][d] - P[0][d]) + 2 * u * t * (P[2][d] - P[1][d]) + t * t * (P[3][d] - P[2][d]);
      const x = at(0) - (wx - sway) * e, y = at(1) - wy * e + sway * 0.4 * e, dx = dv(0), dy = dv(1), l = Math.hypot(dx, dy) || 1;
      const w = hw * Math.pow(1 - t, 0.75) * (0.8 + 0.75 * t);                    // full through the middle, then a fine tip
      A.push([x - dy / l * w, y + dx / l * w]); B.push([x + dy / l * w, y - dx / l * w]); mid.push([x + dy / l * w * 0.3, y - dx / l * w * 0.3]);
    }
    ctx.beginPath(); [...A, ...B.reverse()].forEach((v, n) => n ? ctx.lineTo(X(v[0]), Y(v[1])) : ctx.moveTo(X(v[0]), Y(v[1])));   // (left open at the root, so it grows out of the hair under it)
    ctx.fillStyle = C[part]; ctx.fill();
    if (opts.tint) return;
    ctx.strokeStyle = line; ctx.lineWidth = fr ? 1.1 : 1.3;
    const edge = [...A, ...B], cut = fr ? 1 : part === 'mid' ? 5 : 2;                 // (no ink round the root: it melts into the hair it grows from)
    ctx.beginPath(); for (let n = cut; n < edge.length - cut; n++) n > cut ? ctx.lineTo(X(edge[n][0]), Y(edge[n][1])) : ctx.moveTo(X(edge[n][0]), Y(edge[n][1])); ctx.stroke();
    if (sketch) return;
    const strand = (a, b, col, w) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); for (let n = a; n <= b; n++) n > a ? ctx.lineTo(X(mid[n][0]), Y(mid[n][1])) : ctx.moveTo(X(mid[n][0]), Y(mid[n][1])); ctx.stroke(); };
    if (part === 'back') strand(4, 11, '#b98210', 1.1); else if (part === 'mid') strand(3, 10, '#fff6bd', 1.5); else strand(3, 11, '#e2b23a', 0.9);
  };
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  JR_SSJ.back.forEach((q, i) => lock(q, i, 'back'));
  ctx.beginPath(); ctx.moveTo(X(-10), Y(7)); ctx.quadraticCurveTo(X(-17), Y(-5), X(-9), Y(-13)); ctx.quadraticCurveTo(X(2), Y(-18), X(12), Y(-9));   // the scalp: down to his nape...
  ctx.quadraticCurveTo(X(10), Y(-11), X(6), Y(-12)); ctx.quadraticCurveTo(X(-1), Y(-9), X(-4), Y(2)); ctx.lineTo(X(-6.5), Y(-1)); ctx.closePath();      // ...and round his hairline, with a short sideburn
  ctx.fillStyle = gold; ctx.fill(); if (!opts.tint) { ctx.strokeStyle = line; ctx.lineWidth = 1.1; ctx.stroke(); }
  JR_SSJ.mid.forEach((q, i) => lock(q, 10 + i, 'mid'));
  JR_SSJ.front.forEach((q, i) => { if (!(two && i > 1)) lock(q, 20 + i, 'front'); });
  ctx.restore();
}
// his SWORD in his hand: a straight, plain blade - leather-wrapped grip, a squared steel guard - and a pale blue-white streak
// behind it as it swings
function drawJrBlade(shoulder, pz, f, opts, main) {
  const { hand, ux, uy } = swordHold(shoulder, pz, f), P = d => [hand.x + ux * d, hand.y + uy * d], ol = opts.outline || 0;
  const p = opts.bladeOf, now = performance.now() / 1000;
  if (p && !opts.tint && !sketch) {                                  // the swing's streak
    const tr = p.jrTrail || (p.jrTrail = []), a = p.action;
    if (a && a.type === 'attack' && (a.phase === 'active' || (a.phase === 'startup' && a.t > a.move.startup * 0.5))) tr.unshift({ t: now, tip: P(66), base: P(26) });
    while (tr.length && now - tr[tr.length - 1].t > 0.12) tr.pop();
    ctx.save();
    for (let i = 0; i + 1 < tr.length; i++) {
      const q = tr[i], r = tr[i + 1], k = 1 - (now - q.t) / 0.12; if (k <= 0) continue;
      ctx.globalAlpha = 0.7 * k; ctx.fillStyle = k > 0.6 ? '#ffffff' : '#bfe6ff';
      ctx.beginPath(); ctx.moveTo(...q.base); ctx.lineTo(...q.tip); ctx.lineTo(...r.tip); ctx.lineTo(...r.base); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  ctx.save(); ctx.lineCap = 'butt';
  const seg = (d0, d1, w, col) => { ctx.strokeStyle = opts.tint || col; ctx.lineWidth = w + ol; ctx.beginPath(); ctx.moveTo(...P(d0)); ctx.lineTo(...P(d1)); ctx.stroke(); };
  if (!opts.tint) seg(8, 64, 6.5, sketch ? '#222' : '#3a4250');          // (its outline)
  seg(8, 62, 4.5, sketch ? '#eee' : '#d7dee8');                          // the blade...
  if (!opts.tint && !sketch) seg(10, 60, 1.2, '#ffffff');                // ...its shine
  ctx.fillStyle = opts.tint || (sketch ? '#eee' : '#d7dee8'); ctx.beginPath(); const t0 = P(62), nx = -uy, ny = ux;   // the point
  ctx.moveTo(t0[0] + nx * 2.6, t0[1] + ny * 2.6); ctx.lineTo(...P(70)); ctx.lineTo(t0[0] - nx * 2.6, t0[1] - ny * 2.6); ctx.closePath(); ctx.fill();
  seg(-11, 4, 5, sketch ? '#222' : '#7a2d24');                           // grip
  seg(4, 8, 11, sketch ? '#555' : '#9aa6b4');                            // guard
  ctx.lineCap = 'round'; seg(-13, -12, 6.5, sketch ? '#555' : '#9aa6b4'); // pommel
  ctx.restore();
}
