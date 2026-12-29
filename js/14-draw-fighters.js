// ---------- Poses ----------
// Angles can wrap around (e.g. a full spin ends at 2*PI = same as 0). With wrap=true we take the short way.
function lerpAng(x, y, k, wrap) {
  if (!wrap) return lerp(x, y, k);
  const d = ((y - x + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  return x + d * k;
}
const Z_AXIS = [0, 0, 1];
function lerpSc(a, b, k, wrap) {
  const na = a.n || Z_AXIS, nb = b.n || Z_AXIS;
  return { gx: lerp(a.gx, b.gx, k), gy: lerp(a.gy, b.gy, k),
           pitch: lerpAng(a.pitch, b.pitch, k, wrap), yaw: lerpAng(a.yaw, b.yaw, k, wrap),
           n: [lerp(na[0], nb[0], k), lerp(na[1], nb[1], k), lerp(na[2], nb[2], k)],
           hb: lerp(handB(a), handB(b), k),
           hands: k < 0.5 ? a.hands : b.hands };
}
// Where the back hand grips, measured along the shaft from the front hand (+ = toward the blade)
function handB(sc) {
  return sc.hb !== undefined ? sc.hb : (sc.hands === 'B' ? 0 : -26);
}
const ZERO_LIMB = [0, 0];
function lerpPose(a, b, k, wrap = false) {
  const L = (x, y) => { x = x || y || ZERO_LIMB; y = y || x; return [lerp(x[0], y[0], k), lerp(x[1], y[1], k)]; };   // (a missing limb can't crash the game)
  const out = { lean: lerp(a.lean, b.lean, k), bob: lerp(a.bob, b.bob, k), spin: lerpAng(a.spin || 0, b.spin || 0, k, wrap),
           legA: L(a.legA, b.legA), legB: L(a.legB, b.legB), armA: L(a.armA, b.armA), armB: L(a.armB, b.armB) };
  if (a.sc && b.sc) out.sc = lerpSc(a.sc, b.sc, k, wrap);
  else if (a.sc || b.sc) out.sc = b.sc || a.sc;
  if (a.sw !== undefined || b.sw !== undefined) out.sw = lerpAng(a.sw ?? b.sw, b.sw ?? a.sw, k, wrap);   // Colten's greatsword angle
  if (a.sw2 !== undefined || b.sw2 !== undefined) {         // Sevon's second katana (a pose without one: fanned just off the first)
    const s2 = q => q.sw2 !== undefined ? q.sw2 : q.sw !== undefined ? q.sw + 0.42 : undefined;
    const from = s2(a), to = s2(b);
    if (to !== undefined) out.sw2 = lerpAng(from ?? to, to, k, wrap);
  }
  // Four-armed fighters: the lower pair of arms (poses without them get a default that follows the upper arms)
  if (a.k3 || b.k3) {                                       // LANCE's kicking form (see d3Build in 43): eases in and out - and once it's all but gone, it's gone
    const x = a.k3 || {}, y = b.k3 || {}, o = {}; let m = 0; for (const q in { ...x, ...y }) { o[q] = lerp(x[q] || 0, y[q] || 0, k); m = Math.max(m, Math.abs(o[q])); }
    if (b.k3 || m > 0.03) out.k3 = o;
  }
  if (a.armC || b.armC) out.armC = L(a.armC || lowerArm(a.armA), b.armC || lowerArm(b.armA));
  if (a.armD || b.armD) out.armD = L(a.armD || lowerArm(a.armB), b.armD || lowerArm(b.armB));
  return out;
}
// Default pose for a lower arm: roughly follows the upper arm on the same side, a bit more tucked in
function lowerArm(arm) { return [arm[0] * 0.8 + 0.15, arm[1] * 0.85 - 0.15]; }
const easeOut = k => 1 - Math.pow(1 - k, 3);

// Characters with a weapon always hold it: poses that don't say otherwise use their "carry" grip.
// Grip target on the opponent's chest, in the grabber's own coordinates (x = forward)
function gripOn(p, v, dx = 0) {
  return [(v.x - p.x) * p.face + dx, (v.y - p.y) - 58];
}

function withCarry(p, ps) {
  if (!p.look || ps.sc) return ps;
  // Grappling needs both hands: the weapon gets slung across the back instead
  if (ps.grip && p.look.stow) return { ...ps, sc: p.look.stow };
  return p.look.carry ? { ...ps, sc: p.look.carry } : ps;
}

// THE BIG MEN'S RUN: no arms-back ninja sprint - a freight train. Upright, chest out, fists pumping at his ribs, knees driving up and each foot
// coming down flat and hard: he sinks on every landing and heaves himself up off it. Long, slow strides (the feet still cover the same ground).
const heavyRunner = L => !!(L.heavyGait || L.hunter || (L.skeleton && L.pirateHat));
function heavyRun(p) {
  const L = p.look, col = !!L.heavyGait, q = p.runPhase * (col ? 0.45 : L.hunter ? 0.46 : 0.5), s = Math.sin(q), c = Math.cos(q), land = Math.pow(Math.abs(s), 1.5);   // (land: 1 = legs at full stretch, a foot hitting the floor)
  const leg = (s, c) => { const up = Math.max(0, c); return [0.24 + s * 1.12 + up * 0.55, 0.12 + up * 1.75 + Math.max(0, -s) * 0.4]; };
  const arm = (s, big) => [0.02 - s * big, -1.45 - 0.35 * Math.max(0, -s) + 0.3 * Math.max(0, s)];
  const big = col ? 0.75 : 1.15, ps = { lean: (col ? 0.3 : L.hunter ? 0.28 : 0.32) + 0.07 * land, spin: 0, bob: 3 - 11 * land, legA: leg(s, c), legB: leg(-s, -c), armA: arm(s, big), armB: arm(-s, big) };
  if (L.skeleton) { ps.armC = arm(-s, 0.8); ps.armD = arm(s, 0.8); }                          // (four arms: the lower pair pumps the other way)
  if (col) { ps.armA[0] += 0.35; ps.armB[0] += 0.3; }                                         // (his hands are full: carried up in front of him)
  return ps;
}
function movementPose(p) {
  const flipSpin = p.flip > 0 ? p.face * p.flip * Math.PI * 2 : 0;
  const speed = Math.abs(p.vx);
  let ps;
  if (p.ground || p.halo > 0) {
    if (p.crouching) {                   // ducked down low: knees deep, body folded forward, guard up
      const br = Math.sin(p.anim * 3) * 0.03;
      ps = pose({ bob: -26, lean: 0.55 + br, legA: [1.25, 2.3], legB: [0.55, 2.0], armA: [1.0, -1.9], armB: [0.6, -1.9] });
    }
    else if (p.squat > 0) ps = pose({ bob: -8, legA: [0.6, 1.2], legB: [0.3, 0.9], lean: 0.2 });
    else if (p.slide > 0) ps = pose({ lean: -0.1, bob: -6, legA: [0.9, 0.9], legB: [-0.7, 0.2], armA: [1.4, -0.4], armB: [-1.2, 0.4] });
    else if (speed > 40 && p.running && p.look && heavyRunner(p.look)) return heavyRun(p);   // (the big men: HUNTER, CAPTAIN HEEL, COLTEN)
    else if (speed > 40 && p.running) {
      // NARUTO RUN: body pitched way forward, head down, arms swept straight back, legs churning
      const s = Math.sin(p.runPhase), c = Math.cos(p.runPhase);
      ps = { lean: 0.95, spin: 0, bob: -4 + Math.abs(s) * 3,
        legA: [s * 1.15, 0.35 + Math.max(0, c) * 1.5], legB: [-s * 1.15, 0.35 + Math.max(0, -c) * 1.5],
        armA: [-2.25 + s * 0.06, 0.12], armB: [-2.4 - s * 0.06, 0.1] };
      if (p.look && p.look.stow) return { ...ps, sc: p.look.stow };     // Colby slings the scythe on his back to run
      return ps;
    } else if (speed > 40 && p.look && p.look.heavyGait) {   // COLTEN: a stiff, heavy POWER-ARMOUR stride - short swings, every step landing hard
      const s = Math.sin(p.runPhase), c = Math.cos(p.runPhase);
      ps = { lean: 0.12, spin: 0, bob: -2 + Math.abs(s) * 4,
        legA: [s * 0.6, 0.12 + Math.max(0, c) * 0.55], legB: [-s * 0.6, 0.12 + Math.max(0, -c) * 0.55],
        armA: [0.35 - s * 0.25, -0.85], armB: [0.25 + s * 0.25, -1.0] };
    } else if (speed > 40) {
      const s = Math.sin(p.runPhase), c = Math.cos(p.runPhase);
      ps = { lean: 0.3 * Math.min(1, speed / RUN_SPEED), spin: 0, bob: Math.abs(s) * 3,
        legA: [s * 0.85, 0.25 + Math.max(0, c) * 1.1], legB: [-s * 0.85, 0.25 + Math.max(0, -c) * 1.1],
        armA: [-s * 0.9, -1.1], armB: [s * 0.9, -1.1] };
    } else if (p.look && p.look.idle) {
      // Character's own fighting stance: slow, heavy breathing
      const br = Math.sin(p.anim * 2.2);
      const st = p.look.powerFist && rifleOut(p) ? CHARACTERS.COLTEN.look.idle : p.look.idle;   // (the POWER FIST's guard would point the rifle at the sky)
      ps = { ...st, bob: st.bob + br * 1.5, lean: st.lean + br * 0.02 };
      if (st.sc) ps.sc = { ...st.sc, pitch: st.sc.pitch + br * 0.04, gy: st.sc.gy + br * 1 };
    } else {
      const b = Math.sin(p.anim * 2.5);
      ps = pose({ bob: b * 1.2, armA: [0.35 + b * 0.04, -0.6], armB: [-0.25 - b * 0.04, -0.4] });
    }
  } else if (p.vy < 0) {
    ps = pose({ lean: 0.05, spin: flipSpin, legA: [0.9, 1.6], legB: [-0.1, 0.9], armA: [2.6, -0.3], armB: [-2.3, 0.3] });
  } else {
    const w = Math.sin(p.anim * 10) * 0.15;
    ps = pose({ lean: -0.05, spin: flipSpin, legA: [0.35, 0.5], legB: [-0.3, 0.2], armA: [1.8 + w, -0.4], armB: [-1.6 - w, 0.4] });
  }
  return withCarry(p, ps);
}

// The pose a fighter is AIMING for right now (the drawn pose eases toward this - see tickPose).
function getPose(p) { const ps = withCarry(p, basePose(p)); return p.look && p.look.jrFit ? jrArms(p, ps) : ps; }   // (LANCE JR: his second arm - see jrArms)

// LANCE's arm thrust up / down for an aimed Kamehameha
const kameAimPose = aim => aim < 0 ? pose({ armA: [3.0, 0.02], lean: -0.15, bob: -8, legA: [0.75, 0.6], legB: [-0.75, 0.2] })
                                   : pose({ armA: [0.15, 0.02], lean: 0.3, bob: -4, legA: [0.8, 1.2], legB: [-0.2, 0.8] });
// A MOVE THAT FLOWS (m.kickPath - LANCE's kicks, see LANCE_FLOW in 01): his body goes through a whole list of positions while it's out, instead of holding one
const FLOW_EASE = { x: k => 1 - Math.pow(1 - k, 3), i: k => k * k * (1.4 - 0.4 * k), s: k => k * k * (3 - 2 * k) };
function flowPose(p, a, m) {
  const K = m.kickPath.keys, n = K.length - 1, last = K[n][1];
  const at = L => { let i = 0; while (i < L.length - 2 && a.t >= L[i + 1][0]) i++; const A = L[i], B = L[i + 1]; return lerpPose(A[1], B[1], FLOW_EASE[B[2] || 's'](clamp((a.t - A[0]) / (B[0] - A[0]), 0, 1))); };
  if (a.phase === 'startup') return m.kickPath.pre ? at(m.kickPath.pre) : { ...K[0][1] };                 // (pre: a longer wind-up that moves too)
  if (a.phase === 'active') {
    const s = at(K);
    s.spin = m.flip ? p.face * (m.flipDir || 1) * Math.PI * 2 * (m.flipTurns || 1) * clamp(a.t / (m.strike2 ? m.strike2At : m.active), 0, 1) : 0;
    if (m.mirrorSpin) s.mirror = Math.floor(a.t / m.mirrorSpin) % 2 === 1;                        // (the flat drawing styles)
    s.raw = true; return s;
  }
  const k = clamp(a.t / m.endlag, 0, 1), o = m.kickPath.out, c = 0.42;
  if (o && k < c) return lerpPose(last, o, easeOut(k / c));
  return lerpPose(o || last, movementPose(p), easeOut(o ? (k - c) / (1 - c) : k) * 0.95, true);
}
function basePose(p) {
  const a = p.action;
  if (a && a.odmPose) return { ...a.odmPose };                // Sevon on his ODM gear (reeling in / Levi spin)
  if (a && a.type === 'cruelSun' && a.pose) return { ...a.pose };   // Colten: THE SUN
  if (a && (a.type === 'madCb' || a.type === 'madPup' || a.type === 'madVictim') && a.pose) return { ...a.pose };    // Colbalias: his comeback
  if (a && a.type === 'amaterasu' && a.pose) return { ...a.pose };  // Flame King: Amaterasu
  if (a && (a.type === 'hL3Cut' || a.type === 'ss1Cut' || a.type === 'ssj2Cut' || a.type === 'tsukuyomi' || a.type === 'tsukuVictim' || a.type === 'hDome' || a.type === 'hDomeVictim' || a.type === 'sgCut' || a.type === 'sgVictim' || a.type === 'fxSac' || a.type === 'leeUlt' || a.type === 'leeVictim' || a.type === 'hGrindCut') && a.pose) return { ...a.pose };   // Hunter powering up into Legendary 3
  if (a && a.type === 'beamClash') { const q = { ...a.pose }; q.lean += Math.sin(p.anim * 70) * 0.04; return q; }   // pushing his beam, shaking
  if (a && a.type === 'attack') {
    const m = a.move;
    if (m.beam && m.overcharge && a.phase === 'active' && a.t < KAME_PUSH) return lerpPose(m.wind, a.aim ? kameAimPose(a.aim) : m.strike, easeOut(clamp(a.t / (KAME_PUSH * 0.8), 0, 1)));   // LANCE's KAMEHAMEHA: his arm drives the ball out from his hip (see drawBeam in 47)
    if (a.poseOverride) return { ...a.poseOverride };       // moves that animate themselves (Alolan Whip, Cross Chop)
    if (m.kickPath && a.phase !== 'charge') return flowPose(p, a, m);
    if (a.phase === 'startup' || a.phase === 'charge') {
      const w = m.windUp && a.phase === 'startup'                // (Colten: the wind-up RISES into place - you see it coming)
        ? lerpPose(movementPose(p), m.wind, easeOut(clamp(a.t / Math.max(0.02, m.startup * 0.85), 0, 1)))
        : { ...m.wind };
      if (a.phase === 'charge') w.lean += Math.sin(p.anim * 70) * 0.05;   // shaking with power
      return w;
    }
    if (a.phase === 'active') {
      if (m.flip) {                                // somersault: the whole body (and weapon) turns full circles
        // (with a strike2, the flip finishes by strike2At and the last part is the strike2 pose, upright)
        const t = clamp(a.t / (m.strike2 ? m.strike2At : m.active), 0, 1);
        const base = m.strike2 && a.t >= m.strike2At ? m.strike2 : m.strike;
        const s = { ...base, spin: p.face * (m.flipDir || 1) * Math.PI * 2 * (m.flipTurns || 1) * t, raw: true };   // (flipDir -1 = backflip)
        if (s.sc) s.sc = { ...s.sc, raw: true };
        if (m.scissor && Math.floor(a.t / m.scissor) % 2) { s.legA = m.strike.legB; s.legB = m.strike.legA; }   // legs scissor
        return s;
      }
      if (m.mirrorSpin) {                          // spinning like a shuriken: the body whips round (front/back flips fast)
        return { ...m.strike, mirror: Math.floor(a.t / m.mirrorSpin) % 2 === 1, spin: 0, raw: true };
      }
      if (m.spinScythe) {                          // whirling scythe around his body
        const s = { ...m.strike };
        s.sc = { ...m.strike.sc, yaw: -a.t * (m.spinSpeed || 28), raw: true };
        if (m.turn) s.turn = true;                 // body turns with it (blade after-images come from stepAction)
        if (m.footwork && p.ground) {              // ...and his feet step round under him (bigger steps the faster he's steering) - he used to slide along on stiff legs
          const q = a.t * m.footwork, sn = Math.sin(q), c = Math.cos(q), k = lerp(0.5, 0.8, clamp(Math.abs(p.vx) / 250, 0, 1));
          s.legA = [0.12 + sn * k, 0.35 + Math.max(0, c) * 1.6 * k]; s.legB = [0.12 - sn * k, 0.35 + Math.max(0, -c) * 1.6 * k];
        }
        return s;
      }
      if (m.sweep) {                               // weapon swings follow a real arc from wind-up to finish
        const t = clamp(a.t / (m.active * 0.9), 0, 1);
        const s = lerpPose(m.wind, m.strike, m.linear ? t : easeOut(t));   // spins turn at a steady speed
        if (s.sc) s.sc.raw = true;
        if (m.turn) s.turn = true;
        return s;
      }
      if (m.flurry) return { ...(Math.floor(p.anim * 40) % 2 ? m.strike : m.strike2) };   // flurry: arms flicking between punches
      if (m.rapid) {                                  // rapid-fire: arm jitters with each blast
        const s = { ...m.strike };
        s.armA = [m.strike.armA[0] + Math.sin(p.anim * 70) * 0.12, m.strike.armA[1]];
        return s;
      }
      if (m.strike3 && a.t >= m.strike3At) return { ...m.strike3 };
      return { ...(m.strike2 && a.t >= m.strike2At ? m.strike2 : m.strike) };
    }
    return lerpPose(m.strike3 || m.strike2 || m.strike, movementPose(p), easeOut(clamp(a.t / m.endlag, 0, 1)) * 0.9, true);
  }
  // FLY DASH: Superman pose - body tipped forward, fist leading, legs trailing
  if (a && a.type === 'flydash') {
    const tilt = Math.atan2(a.vy, Math.abs(a.vx));                     // tip up/down with the flight angle
    return pose({ spin: p.face * (1.25 + tilt), lean: 0, legA: [0.05, 0.1], legB: [-0.1, 0.3], armA: [2.75, 0] });
  }
  if (a && a.type === 'flyRecover') {     // tumbling, off balance
    const w = Math.sin(p.anim * 16) * 0.3;
    return pose({ lean: -0.5 + w, legA: [0.8, 1.2], legB: [-0.4, 0.6], armA: [-2.2 + w, 0.4], spin: p.face * -0.3 });
  }
  // ULTIMATE poses
  if (a && a.type === 'timeStop') return { ...a.pose, raw: true };   // frozen mid-motion
  if (a && (a.type === 'shipUlt' || a.type === 'broadside') && a.pose) return { ...a.pose };
  if (a && (a.type === 'hKunaiUlt' || a.type === 'hRasenDrop' || a.type === 'cOnePunch' || a.type === 'hakai' || a.type === 'hakaiVictim' || a.type === 'reaperGod' || a.type === 'rgVictim' || a.type === 'kiBlade' || a.type === 'kiBladeVictim' || a.type === 'nightLion' || a.type === 'lionVictim' || a.type === 'fallSun' || a.type === 'fsVictim' || a.type === 'omKameCb' || a.type === 'rgEcho') && a.pose) return { ...a.pose };   // Hailie's Kunai Barrage (the throw)   // Aiden's pirate ship ultimate animates itself
  if (a && a.type === 'kiBarrage') {                  // Lance hanging in the air, hand thrust down at the stage
    const w = Math.sin(p.anim * 60) * 0.12;
    const k = a.phase === 'barrage' ? Math.sin(p.anim * 45) * 0.5 : 0;   // (barrage: his arm jerking all over as he sprays)
    return pose({ lean: 0.25, bob: -2, legA: [0.7, 1.1], legB: [0.2, 0.8], armA: [a.phase === 'ball' ? 1.0 : 0.6 + w + k, 0] });
  }
  if (a && a.type === 'impaled') { const w = Math.sin(p.anim * 22) * 0.2; return { ...pose({ lean: -0.3, legA: [0.5 + w, 0.4], legB: [-0.4, 0.5], armA: [-2.3 + w, 0.3], armB: [2.2, -0.3], spin: a.spin || 0 }), raw: true }; }   // stuck on Colby's scythe
  if (a && a.type === 'hitstun' && a.downed) return { ...pose({ lean: -0.3, legA: [0.5, 0.3], legB: [-0.4, 0.4], armA: [-2.3, 0.3], armB: [2.2, -0.3], spin: a.downed * Math.PI / 2 }), raw: true };   // knocked flat
  if (a && a.type === 'ledge' && a.pose) return { ...a.pose };     // hanging from / climbing up the ledge
  if (a && a.type === 'ultBeam') {                     // hand cupped at the hip while charging, thrust out when firing
    const m = p.moveset.neutralRanged, U = CHARACTERS[p.char].ult;
    if (U && !U.fkBeam && m.overcharge) {              // LANCE: the last of the wind-up is the PUSH - the ball driven forward from his hip, so it's out in front of him as the beam goes
      const w = U.windTime * (ultBallMode() ? UB_ULT.kameWind : 1), out = a.aim ? kameAimPose(a.aim) : m.strike;
      if (a.phase !== 'charge') return { ...out };
      const q = lerpPose(m.wind, out, easeOut(clamp((a.t - w * 0.68) / (w * 0.3), 0, 1))); q.lean += Math.sin(p.anim * 70) * 0.05; return q;
    }
    const ps = { ...(a.phase === 'charge' ? m.wind : m.strike) };
    if (a.phase === 'charge') ps.lean += Math.sin(p.anim * 70) * 0.05;   // shaking with power
    return ps;
  }
  if (a && a.type === 'kiCharge') {                   // Lance: the DBZ power-up scream - head back, fist clenched at his side, legs planted wide
    const sh = Math.sin(p.anim * 70) * 0.04;
    return { ...pose({ lean: -0.32 + sh, bob: -14, legA: [0.8, 0.55], legB: [-0.8, 0.45], armA: [0.45 + sh, -1.5] }) };
  }
  if (a && a.type === 'uiTransform') {                 // Lance: arms out, rising in the aura... then the teleport strikes
    if (a.pose) return { ...a.pose };
    return { ...pose({ bob: -6, lean: -0.05, legA: [0.55, 0.3], legB: [-0.5, 0.2], armA: [0.3, -0.2] }) };   // standing over them
  }
  if (a && a.type === 'flameDragon') {                 // Sevon: the stance and the breath... riding the dragon... the follow-through
    const ps = { ...(a.pose || NINTH_POSE.stance) };
    if (a.phase === 'summon') ps.lean += Math.sin(p.anim * 60) * 0.03;
    return ps;
  }
  if (a && a.type === 'ultStart' && a.ecwPose) return { ...a.ecwPose, raw: true };   // (the Old Man's Evil Containment Wave)
  if (a && a.type === 'ultStart') {
    const def = a.def || CHARACTERS[p.char].ult;
    return { ...(a.t < 0.12 ? def.finalWind : def.finalStrike) };
  }
  if (a && a.type === 'ultSeq' && ult) return { ...ult.userPose, raw: true };
  if (a && a.type === 'ultVictim' && a.pose) return { ...a.pose };                                   // (held in Lance's Ultra Instinct combo)
  if (a && a.type === 'ultVictim' && ult && ult.victimPose) return { ...ult.victimPose, raw: true };   // (wrestling ultimate)
  if (a && a.type === 'whipped') {                    // flung across into the ropes, limp
    const w = Math.sin(p.anim * (a.scream ? 42 : 20)) * (a.scream ? 0.55 : 0.2);   // (screaming: thrashing)
    return { ...pose({ lean: -0.5, legA: [0.6 + w, 0.6], legB: [-0.5, 0.4 - w * 0.5], armA: [-2.4 + w, 0.3], armB: [2.3 - w, -0.3], spin: a.spin || 0 }), raw: true };
  }
  if (a && a.type === 'ultVictim' && ult) {
    // getting battered: jerks with every hit
    const j = ult.jolt > 0 ? (Math.random() - 0.5) * 0.6 : 0;
    const w = Math.sin(p.anim * 35) * 0.25;
    return { ...pose({ lean: -0.4 + j, bob: -2, legA: [-0.4 + w, 0.5], legB: [0.5, 0.9], armA: [-2.2 + w + j, 0.3], armB: [2.3 - w, -0.3],
                       spin: j * 0.5 }), raw: true };
  }
  if (a && a.type === 'clash' && a.key === 'grab') {
    // Grab clash: hands locked together, shoving back and forth (alternating who's winning)
    const beat = Math.floor(a.t / CLASH_BEAT) + a.parity;
    const push = beat % 2 ? 1 : -1;
    return pose({ lean: 0.35 + push * 0.15, bob: -8, legA: [0.85, 0.8], legB: [-0.75, 0.15],
                  grip: [(a.other.x - p.x) * p.face * 0.5 + push * 4, -66] });
  }
  if (a && a.type === 'clash' && p.char === 'COLBALIAS' && clashStyleOf(p)) {   // COLBALIAS: stood back, arms folded - his clones are doing it
    const br = Math.sin(p.anim * 3);
    return pose({ lean: -0.1, bob: br * 1.2, legA: [0.32, 0.06], legB: [-0.3, 0.06], armA: [0.55, -2.35], armB: [0.25, -2.45] });
  }
  if (a && a.type === 'clash') {
    // Trading blows: each fighter flips between wind-up and strike of the move they clashed with (or THEIR weapon's
    // swings - see CLASH_STYLE), offset by one beat from the other fighter, so the hits alternate back and forth.
    if (clashIsFlurry(a)) return clashFlurryPose(p, a);           // (the last stretch: a new blow every blink)
    const m = clashMoveOf(p, a);
    const beat = (a.blowN || 0) + a.parity;                     // flips on every exchanged blow
    const s = { ...(beat % 2 ? m.wind : (m.strike2 || m.strike)) };
    s.bob = (s.bob || 0) - 3;
    if (s.sc) s.sc = { ...s.sc, raw: false };
    return s;
  }
  if (a && a.type === 'grab') {      // lunging grab: both hands shoot out to the grab point
    const G = { ...GRAB, ...(CHARACTERS[p.char].grab || {}) };
    const reach = a.t >= G.startup && a.t <= G.startup + G.active;
    const whiff = a.t > G.startup + G.active;
    return pose({ lean: reach ? 0.45 : whiff ? 0.3 : 0.15, bob: -6, legA: [0.75, 0.7], legB: [-0.55, 0.2],
                  grip: reach ? [G.reachX + 8, G.reachY] : whiff ? [34, -46] : [18, -60] });
  }
  if (a && a.type === 'holding') {   // both hands clamped on their chest; pummel = knee to the gut
    const pm = (a.pummel || 0) > 0;
    if (p.look && p.look.fourArms)                 // four arms: the upper pair holds them, a lower fist pounds the gut
      return pose({ lean: 0.15, bob: -6, legA: [0.65, 0.5], legB: [-0.5, 0.2], grip: gripOn(p, a.victim),
                    lowFree: true, armC: pm ? [1.6, 0] : [0.6, -1.6], armD: [0.9, -1.5] });
    return pose({ lean: 0.15, bob: -4, legA: pm ? [1.35, 1.9] : [0.6, 0.5], legB: [-0.5, 0.2],
                  grip: gripOn(p, a.victim, pm ? -6 : 0) });
  }
  if (a && a.type === 'grabbed') {   // struggling, pushing against the grabber's arms
    const w = Math.sin(p.anim * 25) * (a.shake > 0 ? 0.35 : 0.12);
    return pose({ lean: -0.35 + w, bob: -2, legA: [0.3 + w, 0.4], legB: [-0.3, 0.3], armA: [1.2 + w, -0.6], armB: [-1.2 - w, 0.5] });
  }
  if (a && a.type === 'throw' && a.kind === 'marineUp') {        // COLTEN: LEFT, RIGHT... and the rising KICK
    const M = MARINE_UP, t = a.t, base = { lean: 0.12, bob: -10, legA: [0.75, 0.5], legB: [-0.65, 0.2], armA: [0.7, -1.5], armB: [0.9, -1.7], sw: 0.4 };
    let P = base;
    if (t >= M.p1 - 0.06 && t < M.p2 - 0.06) P = { ...base, lean: 0.32, armB: [1.62, -0.05] };                                   // LEFT (the gun hand)
    else if (t >= M.p2 - 0.06 && t < M.kick - 0.16) P = { ...base, lean: 0.38, armA: [1.62, -0.05], armB: [0.6, -1.6], sw: 1.4 };   // RIGHT
    else if (t >= M.kick - 0.16 && t < M.kick - 0.02) P = { ...base, lean: 0.25, bob: -20, legA: [0.95, 1.4], legB: [-0.7, 0.6] };    // (sinks low...)
    else if (t >= M.kick - 0.02) P = { lean: -0.5, bob: -2, legA: [3.0, 0.05], legB: [-0.25, 0.1], armA: [-0.7, -0.4], armB: [-0.5, -0.6], sw: -1.2 };   // ...KICK, straight up
    return { ...pose(P), freeB: true, raw: true };
  }
  if (a && a.type === 'throw' && a.kind === 'marineStomp') {     // COLTEN: the boot raised high... and STOMPED
    const M = MARINE_STOMP, k = clamp(a.t / M.raise, 0, 1);
    if (a.t < M.stomp) return { ...pose({ lean: -0.2 * k, bob: -6, legA: [lerp(0.6, 1.35, k), lerp(0.4, 2.3, k)], legB: [-0.45, 0.15], armA: [-0.7, -0.5], armB: [0.7, -1.3], sw: -1.35 }), freeB: true, raw: true };
    return { ...pose({ lean: 0.35, bob: -16, legA: [0.75, 0.15], legB: [-0.6, 0.5], armA: [-0.7, -0.5], armB: [0.4, -1.0], sw: -1.35 }), freeB: true, raw: true };
  }
  if (a && a.type === 'throw' && a.kind === 'legSlam') {          // COLTEN: one fist locked round their leg, swinging them over his head
    if (!a.released) return { ...pose({ lean: LEG_SLAM.lean, bob: LEG_SLAM.bob, legA: [0.85, 0.7], legB: [-0.8, 0.2], grip: legSlamGeom(p, 1, a.theta ?? LEG_SLAM.low).grip }), raw: true };
    return { ...pose({ lean: 0.5, bob: -16, legA: [1.0, 1.1], legB: [-0.85, 0.3], armA: [-0.5, -0.4], armB: [0.9, 0.1], sw: -1.2 }), freeB: true, raw: true };   // the follow-through, low over them
  }
  if (a && a.type === 'throw' && a.kind === 'broly') {
    // one arm locked on their ankles, swinging them over his head; leans into each slam
    if (!a.released) {
      const th = a.theta ?? BROLY.front;
      return { ...pose({ lean: BROLY.lean, bob: BROLY.bob, legA: [0.85, 0.8], legB: [-0.8, 0.15],
                         grip: brolyGeom(p, 1, th).grip }), raw: true };
    }
    return pose({ lean: 0.4, bob: -14, legA: [0.95, 1.1], legB: [-0.8, 0.3], armA: [0.6, 0] });   // follow-through
  }
  if (a && a.type === 'throw' && ['portalLoop', 'elbowDrop', 'piledriver', 'fkChoke', 'fkToss', 'fkSlam', 'rko', 'neckRun', 'neckRunBack', 'harvest', 'thunderKnee', 'skySpin', 'suplexStomp', 'volleySpike', 'masho', 'beamCannon', 'godBind'].includes(a.kind)) return { ...(a.pose || pose({})) };
  if (a && a.type === 'throw' && a.kind === 'giantSwing') {
    if (a.released) return pose({ lean: -0.2, bob: -6, legA: [0.6, 0.5], legB: [-0.6, 0.3], armA: [-1.7, 0], armB: [-1.5, -0.2], armC: [-1.4, 0.1], armD: [-1.2, 0] });
    return { ...pose({ lean: -0.35, bob: -10, legA: [0.7, 0.6], legB: [-0.6, 0.4], grip: gripOn(p, a.victim, 0) }), raw: true };   // leaning back, spinning
  }
  if (a && a.type === 'throw' && a.kind === 'quadPress') {
    if (a.released) return pose({ lean: -0.2, legA: [0.3, 0.2], legB: [-0.3, 0.2], armA: [3.0, 0], armB: [2.8, 0], armC: [2.6, 0.2], armD: [2.4, 0.2] });
    return pose({ lean: -0.12, bob: -10 + Math.min(1, a.t / a.rel) * 6, legA: [0.6, 0.6], legB: [-0.6, 0.5], grip: gripOn(p, a.victim) });
  }
  if (a && a.type === 'throw') {
    const k = clamp(a.t / a.rel, 0, 1);
    const g = a.released ? null : gripOn(p, a.victim);
    if (a.kind === 'forward') {
      if (!a.released) return k < 0.45
        ? pose({ lean: -0.25, bob: -8, legA: [0.5, 0.6], legB: [-0.7, 0.3], grip: g })          // pull them in
        : pose({ lean: 0.55, bob: -6, legA: [0.9, 0.7], legB: [-0.8, 0.1], grip: g });          // heave
      return pose({ lean: 0.5, bob: -6, legA: [0.9, 0.7], legB: [-0.8, 0.1], armA: [1.9, 0], armB: [1.7, -0.2] });
    }
    if (a.kind === 'back') {
      if (!a.released) return pose({ lean: -0.3, bob: -6, legA: [0.45, 0.4], legB: [-0.6, 0.3], grip: g });
      return pose({ lean: -0.15, bob: -4, legA: [0.5, 0.4], legB: [-0.5, 0.2], armA: [1.7, 0], armB: [1.4, -0.3] });
    }
    if (a.kind === 'up') {
      if (!a.released) return pose({ lean: -0.15 - 0.15 * k, bob: -8 + 8 * k, legA: [0.4, 0.4], legB: [-0.4, 0.3], grip: g });
      return pose({ lean: -0.2, legA: [0.3, 0.2], legB: [-0.3, 0.2], armA: [3.0, 0], armB: [2.8, 0] });
    }
    // down
    if (!a.released) return k < 0.55
      ? pose({ lean: -0.25, bob: -2, legA: [0.4, 0.3], legB: [-0.5, 0.2], grip: g })              // lift
      : pose({ lean: 0.7, bob: -14, legA: [0.9, 1.3], legB: [-0.7, 0.6], grip: g });             // slam
    return pose({ lean: 0.65, bob: -14, legA: [0.9, 1.3], legB: [-0.7, 0.6], armA: [0.5, 0], armB: [0.3, 0] });
  }
  if (a && a.type === 'thrown' && a.holder.action && (a.holder.action.kind === 'broly' || a.holder.action.kind === 'legSlam')) {
    // hanging upside down by the ankles, legs together, arms flailing
    const w = Math.sin(p.anim * 22) * 0.35;
    return { ...pose({ lean: 0, bob: 0, legA: [0.08, 0.05], legB: [-0.08, 0.05], armA: [2.6 + w, 0.4], armB: [-2.5 - w, -0.4],
                       spin: a.holder.action.vspin || 0 }), raw: true };
  }
  if (a && a.type === 'thrown' && a.holder.action && a.holder.action.vpose) return { ...a.holder.action.vpose, raw: true };   // (folded over Lance's flying kick)
  if (a && a.type === 'thrown' && a.holder.action && a.holder.action.vspin !== undefined) {
    // Aiden's throws: swung round flat (giant swing) / hoisted, slammed and lying flat (elbow drop)
    const w = Math.sin(p.anim * 20) * 0.25;
    return { ...pose({ lean: 0, legA: [0.2 + w, 0.2], legB: [-0.2, 0.2], armA: [2.6 + w, 0.3], armB: [-2.5 - w, -0.3],
                       spin: a.holder.action.vspin }), mirror: !!a.holder.action.vmirror, raw: true,
             turnX: a.holder.action.turn !== undefined ? a.holder.action.turn : 1 };   // (turn: corkscrewing round with him - piledriver)
  }
  if (a && a.type === 'thrown' && a.holder.action && (a.holder.action.kind === 'marineUp' || a.holder.action.kind === 'marineStomp')) {
    const j = a.holder.action.jolt || 0, w = Math.sin(p.anim * 14) * 0.08;   // stunned on their feet, rocked back by each punch
    return { ...pose({ lean: -0.2 - j + w, bob: -6, legA: [0.35, 0.35], legB: [-0.35, 0.3], armA: [0.4 - j, -0.5], armB: [-0.3, -0.6] }), raw: true };
  }
  if (a && a.type === 'thrown') {    // limp and tumbling through the throw
    const ha = a.holder.action;
    const k = ha && ha.rel ? clamp(ha.t / ha.rel, 0, 1) : 1;
    const spin = a.kind === 'forward' ? -0.9 * k : a.kind === 'back' ? 2.3 * k
               : a.kind === 'up' ? -1.3 * k : (k < 0.55 ? -0.4 * k : -1.55);
    const w = Math.sin(p.anim * 20) * 0.2;
    return { ...pose({ lean: -0.3, legA: [0.5 + w, 0.9], legB: [-0.4, 0.6], armA: [2.2 - w, 0.3], armB: [-2.0, -0.3], spin }),
             raw: true };
  }
  if (a && a.type === 'reparry') return pose({ lean: 0.05, bob: -10, legA: [0.7, 0.6], legB: [-0.6, 0.2], armA: [1.2, -1.9], armB: [1.0, -2.0] });   // snapping the guard up
  if (a && a.type === 'parried') {   // staggering back, arms flung open
    const w = Math.sin(p.anim * 14) * 0.15;
    return pose({ lean: -0.55 + w, bob: -2, legA: [0.5, 0.4], legB: [-0.45, 0.2], armA: [-2.4, 0.3], armB: [2.5, -0.3] });
  }
  if (a && a.type === 'uiDash') {                               // LANCE'S ULTRA INSTINCT DASH: gather... blur... LEAP into a double axe kick
    if (a.phase === 'smash') return { ...pose(a.t - a.t0 < UI_DASH.tell                               // reappeared over them: fist raised...
      ? { lean: -0.3, bob: -2, legA: [0.8, 1.4], legB: [0.3, 1.0], armA: [3.0, 0.15], armB: [-1.0, -0.4] }
      : { lean: 0.7, bob: -2, legA: [0.8, 1.4], legB: [0.3, 1.0], armA: [0.6, 0.05], armB: [-1.2, -0.4] }), raw: true };   // ...and SMASHED down
    if (a.phase === 'whiff') return pose({ lean: 0.4, bob: -4, legA: [0.8, 1.2], legB: [0.3, 0.9], armA: [0.6, 0.05], armB: [-1.2, -0.4] });
    return pose({ lean: 0.3, bob: -14, legA: [0.9, 0.9], legB: [-0.7, 0.4], armA: [-0.6, -1.4], armB: [0.4, -1.6] });
  }
  if (a && a.type === 'land') return pose({ bob: -10, lean: 0.3, legA: [0.75, 1.5], legB: [0.55, 1.3] });
  if (a && a.type === 'taunt') return tauntPose(p, a);
  if (a && a.type === 'spot') return pose({ lean: 0.35, bob: -10, legA: [0.75, 1.5], legB: [0.55, 1.3], armA: [0.9, -1.9], armB: [0.5, -1.9] });
  if (a && a.type === 'roll' && a.blink) return pose({ lean: 0.12, bob: -6, legA: [0.55, 0.45], legB: [-0.45, 0.15], armA: [0.5, -1.4], armB: [-0.3, -1.2] });   // (the Old Man's blink: just standing there, already arrived)
  if (a && a.type === 'roll') {
    const prog = Math.min(1, a.t / (a.dur * 0.8));
    return pose({ lean: 0.6, bob: -14, spin: a.dx * prog * Math.PI * 2, legA: [1.6, 2.5], legB: [1.3, 2.3], armA: [1.2, -1.6], armB: [0.8, -1.6] });
  }
  if (a && a.type === 'air' && p.look && p.look.rollDodge) {     // COLTEN: a COMBAT ROLL, even in mid-air
    const prog = Math.min(1, a.t / Math.max(0.12, (a.iEnd || 0.3)));
    return { ...pose({ lean: 0.6, bob: -14, spin: p.face * prog * Math.PI * 2, legA: [1.6, 2.5], legB: [1.3, 2.3], armA: [1.2, -1.6], armB: [0.8, -1.6] }), raw: true };
  }
  if (a && a.type === 'cReload') return { ...pose({ lean: 0.1, bob: -8, legA: [0.7, 0.55], legB: [-0.65, 0.25], armA: [0.9, -1.2], armB: [1.1 + Math.sin(a.t * 20) * 0.15, -1.5] }), freeB: true, raw: true };   // COLTEN reloading
  if (a && a.type === 'throw' && a.kind === 'collarFlip')        // SEVON: front-flipping with them
    return { ...pose({ lean: 0.2, bob: -4, legA: [1.2, 1.9], legB: [0.8, 1.7], armA: [1.9, -0.3], armB: [1.6, -0.5], sw: 2.4, spin: a.flipSpin || 0 }), raw: true };
  if (a && a.type === 'throw' && a.kind === 'throatCrush') {    // COLTEN: held up by the throat
    const sq = a.t > 0.25 && a.t < 0.8 ? Math.sin(a.t * 60) * 0.05 : 0;
    return { ...pose({ lean: -0.05 + sq, bob: -6, legA: [0.7, 0.5], legB: [-0.6, 0.2], armA: [2.2, a.t > 0.78 ? 0.6 : 0.15], armB: [-0.3, -1.0] }), freeB: true, raw: true };
  }
  if (a && a.type === 'cAirStrike') return { ...pose({ lean: -0.1, bob: -4, legA: [0.5, 0.3], legB: [-0.45, 0.2], armA: [0.4, -0.8], armB: [2.4, -2.4] }), freeB: true, raw: true };   // calling it in on the vox
  if (a && a.type === 'air') return pose({ lean: 0.3, bob: -4, legA: [1.1, 2.0], legB: [0.6, 1.6], armA: [0.9, -2.0], armB: [0.4, -2.0] });
  if (p.shielding && p.look && p.look.swordShield)               // SEVON: spinning the katana in a blazing circle in front of him
    return { ...pose({ lean: 0.1, bob: -8, legA: [0.75, 0.7], legB: [-0.55, 0.3], armA: [1.5, 0.05], armB: [1.4, 0.1], sw: time * 26 }), raw: true };
  if (p.shielding) return pose({ lean: 0.2, bob: -5, legA: [0.5, 0.9], legB: [-0.3, 0.5], armA: [1.6, -1.9], armB: [1.2, -2.0] });
  if (a && a.type === 'dizzy' && a.fell) {                       // (spun herself silly: flat on her back, seeing stars)
    const w = Math.sin(p.anim * 6) * 0.15;
    const flat = pose({ lean: -1.5, bob: -44, legA: [1.45 + w, 0.15], legB: [1.3 - w, 0.3], armA: [2.6 + w, 0.3], armB: [-2.5, -0.3] }), k = clamp(a.t / 0.22, 0, 1);
    return { ...(k < 1 ? lerpPose(HAILIE_MOVES.runAttack.strike, flat, k * k) : flat), raw: true };   // (she topples over backwards, faster and faster - she used to be flat in one frame)
  }
  if (a && a.type === 'dizzy') {
    const w = Math.sin(p.anim * 6) * 0.25;
    return pose({ lean: w * 1.5, bob: -3, legA: [0.25, 0.3], legB: [-0.25, 0.2], armA: [0.3 + w, 0.2], armB: [-0.3 + w, -0.2] });
  }
  if (a && a.type === 'hitstun' && p.fkBurn) {                       // BURNING in Flame King's aura: thrashing about
    const w = Math.sin(p.anim * 22), w2 = Math.sin(p.anim * 17 + 1);
    return pose({ lean: -0.2 + 0.16 * w2, bob: -4, legA: [0.45 + 0.2 * w, 0.7], legB: [-0.45 - 0.15 * w2, 0.5], armA: [2.3 + 0.4 * w, -0.9], armB: [-2.2 + 0.4 * w2, 0.9] });
  }
  if (a && a.type === 'hitstun') {
    const w = Math.sin(p.anim * 30) * 0.3;
    return pose({ lean: -0.4, legA: [-0.5 + w, 0.4], legB: [0.4, 0.8], armA: [-2.3 + w, 0.3], armB: [2.4 - w, -0.3] });
  }
  return movementPose(p);
}

// Smooth animation: the drawn pose glides toward the target pose instead of snapping (no more "paper cut-out").
const POSE_SMOOTH = 26, POSE_SMOOTH_ATTACK = 45;
function tickPose(f, dt) {
  const target = getPose(f);
  if (!f.disp || target.raw) { f.disp = target; return; }   // raw poses (being thrown) are already smooth
  const fast = f.action && ['attack', 'clash', 'grab', 'holding', 'throw', 'ultStart'].includes(f.action.type);
  f.disp = lerpPose(f.disp, target, 1 - Math.exp(-dt * (fast ? POSE_SMOOTH_ATTACK : POSE_SMOOTH)), true);
  if (target.sc && target.sc.raw) f.disp.sc = target.sc;   // fast weapon arcs are already smooth
  f.disp.turn = target.turn;
  f.disp.turnX = target.turnX;                              // (a body turning round - spin kicks: snaps, it isn't smoothed away)
  f.disp.grip = target.grip;                                // hands stay locked on whoever is being held
  f.disp.oneGrip = target.oneGrip;                          // (...with one hand: the other arm's free)
  f.disp.lowFree = target.lowFree;                          // (four arms: lower pair not on the grip)
  if (f.disp.sc && target.sc) f.disp.sc.hands = target.sc.hands;   // which hands hold the weapon switches instantly
}

// ANTENNAE (Lance's dark blue skin in the orange gi): a Namekian's, like Piccolo's - a pair growing out of his forehead side by
// side. Drawn BEFORE his hair, so they come out from under the fringe: thick at the root, tapering as they arch up and forward,
// and the tips droop. They bob a little, and stream back when he moves.
function drawAntennae(head, f, fig, look, opts, ink) {
  const base = sketch ? PAPER : opts.tint || shade(look.headColor || look.body || fig.color, 1.45);
  const line = ink || '#0c1626';
  const wind = clamp((fig.vx || 0) * f / 900, -1, 1) * 6, lift = clamp((fig.vy || 0) / 1400, -1, 1) * 4;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // [root x, y (on his forehead), first pull x, y, second pull x, y, tip x, y]
  for (const [i, q] of [[0, [6, -8, 8, -22, 14, -33, 23, -27]], [1, [10, -5, 15, -16, 23, -25, 30, -16]]]) {   // the far one (higher), then the near one
    const bob = Math.sin(time * 4 + i * 1.1) * 0.8;
    const p = [q[0], q[1], q[2] - wind * 0.2, q[3], q[4] - wind * 0.7, q[5] - lift * 0.5, q[6] - wind + bob * 0.5, q[7] - lift + bob];
    const at = t => { const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
      return [head.x + f * (a * p[0] + b * p[2] + c * p[4] + d * p[6]), head.y + a * p[1] + b * p[3] + c * p[5] + d * p[7]]; };
    const pts = []; for (let k = 0; k <= 14; k++) pts.push(at(k / 14));
    const stroke = (col, extra) => { ctx.strokeStyle = col; for (let k = 0; k < 14; k++) { ctx.lineWidth = lerp(3.4, 1.7, k / 13) + extra; ctx.beginPath(); ctx.moveTo(...pts[k]); ctx.lineTo(...pts[k + 1]); ctx.stroke(); } };
    if (!opts.tint) stroke(line, 1.8);
    stroke(sketch || opts.tint || i ? base : shade(base, 0.8), 0);
  }
  ctx.restore();
}
// Hunter in a rage form: his hair turns gold (Super Saiyan) / pale green-gold (Legendary) - and grows long down his back (Legendary 3)
const _hFormLooks = new WeakMap();
function hunterFormLook(L, n) {
  let c = _hFormLooks.get(L); if (!c) _hFormLooks.set(L, c = []);
  return c[n] || (c[n] = { ...L, longHair: HUNTER_FORMS[n].hair, maneLen: HUNTER_FORMS[n].mane || 1.25 });
}
// HUNTER'S HAIR: layers of spikes (a dark back layer behind his body, then the main layer and a lighter front
// layer over his head) - shaggy and black at base, and bigger, spikier and more flared with every form.
// Each spike: [angle (0 = straight up, + = round the back of his head), length, half-width, bend back].
const _hSp = (from, to, n, len, w, bend) => Array.from({ length: n }, (_, i) => {
  const t = n > 1 ? i / (n - 1) : 0.5;
  return [from + (to - from) * t, typeof len === 'function' ? len(t, i) : len, w, bend];
});
const _hJag = (base, amp) => (t, i) => base + amp * Math.sin(t * 2.8) + (i % 2 ? -amp * 0.12 : 0);   // (a smooth swell, longest round the top)
// One form's hair, built as STACKED layers (like an anime drawing), back to front:
//   back  - the biggest, darkest spikes, rooted at the back of the skull, drawn behind his body
//   mid   - the main spikes, rooted on top, set in the GAPS between the back ones (so both show)
//   front - a few lighter locks rooted toward the front of the crown, standing up over the rest
//   bangs - short spikes over his forehead
const _hForm = ({ from, to, n, len, amp, w, bend, flow, grow = 0 }, front, bangs, extraBack = []) => {
  const G = t => 1 + grow * (t - 0.5);                      // (grow > 0: longer and fuller toward the back / bottom)
  const back = _hSp(from, to, n, (t, i) => _hJag(len, amp)(t, i) * G(t), w, bend).map((sp, i) => (sp[2] *= G(i / (n - 1)) ** 0.6, sp));
  const mid = back.slice(1).map(([th, L], i) => { const t = (i + 0.5) / (n - 1); return [(th + back[i][0]) / 2, (len * 0.82 + amp * 0.5 * Math.sin(t * 2.8)) * G(t), w * 0.92 * G(t) ** 0.6, bend * 0.75]; });
  return { flow, back: [...back, ...extraBack], mid, front: front.map(([th, L]) => [th, L, w * 0.8, bend * 0.4]), bangs: bangs.map(([th, L]) => [th, L, 0.22, -0.15]) };
};
const HUNTER_HAIR = [
  _hForm({ from: 0.05, to: 1.9, n: 5, len: 19, amp: 4, w: 0.42, bend: 0.25, flow: 1.0 },                       // BASE: short, wild, chunky
         [[-0.3, 12], [0.2, 14], [0.7, 12]], [[-1.0, 8], [-0.72, 9]]),
  _hForm({ from: -0.15, to: 1.75, n: 5, len: 26, amp: 5, w: 0.42, bend: 0.14, flow: 0.75 },                      // SUPER SAIYAN: up, bigger, sharper
         [[-0.35, 15], [0.1, 19], [0.55, 17]], [[-1.0, 9], [-0.7, 11]]),
  _hForm({ from: -0.25, to: 1.85, n: 6, len: 31, amp: 6, w: 0.42, bend: 0.16, flow: 0.85 },                    // LEGENDARY: bigger and flared
         [[-0.4, 17], [0.0, 22], [0.4, 24], [0.8, 20]], [[-1.05, 10], [-0.75, 12]]),
  { mane: true },                                                                                              // LEGENDARY 3: its own thing altogether - see H3_LOCKS
];
const hTone = (hex, k) => {                                   // (k < 1: darker; k > 1: toward white)
  const n = parseInt(hex.slice(1), 16), ch = [n >> 16, (n >> 8) & 255, n & 255];
  return '#' + ch.map(v => Math.round(k <= 1 ? v * k : v + (255 - v) * (k - 1)).toString(16).padStart(2, '0')).join('');
};
// where each layer grows from (relative to the head: + = toward his face, - = up) and how it's shaded
const H_HAIR_LAYER = {
  back:  { ox: -3.5, oy: 1,  r: 9,  tone: [0.7, 0.76] },     // [black hair, coloured hair]
  mid:   { ox: -0.5, oy: -2, r: 8,  tone: [1.04, 0.95] },
  front: { ox: 2.5,  oy: -5, r: 6,  tone: [1.1, 1.2] },
  bangs: { ox: 5,    oy: -6, r: 5,  tone: [1.08, 1.12] },
};
// LEGENDARY 3's hair: not spikes fanned out from one spot, but big fat LEAF-shaped locks laid over each other like roof tiles - swept up and
// back off his forehead, over the crown, and down his back in tiers to his legs, every tip flicking out. Used by his 3D body (46) and the flat drawing.
// Each lock: { p: 4 curve points [x + = forward, y + = down, z = side to side] from the middle of his head, w: half-width, side: which way its flat face spreads, c: shade, at: layer }
const H3_LOCKS = (() => {
  const L = [], out = (p, r, y, az) => [p[0] - Math.cos(az) * r, p[1] + y, p[2] + Math.sin(az) * r];
  const spine = t => { const u = 1 - t, q = (a, b, c, d) => u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; return [q(-6, -17, -19, -15), q(-5, 2, 26, 50), 0]; };
  // THE MANE: six tiers down his back, the lowest first
  for (let k = 5; k >= 0; k--) {
    const t = k / 5, S = spine(t * 0.84), row = k === 5 ? [-0.75, 0, 0.75] : k % 2 ? [-1.02, -0.34, 0.34, 1.02] : [-1.3, -0.68, 0, 0.68, 1.3];
    row.forEach((az, i) => {
      const h = hash(k * 7.3 + i * 3.1 + 2), g = hash(k * 2.9 + i * 5.7 + 8), n = lerp(1, 0.9, t) * (0.88 + 0.26 * h), wide = lerp(1.12, 0.85, t);
      const A = out(S, 1, 0, az), B = out(S, 13 * wide, -3 + 5 * t, az), C = out(S, (21 + 3 * g) * wide, 13 * n, az), T = out(S, (37 + 9 * g) * wide * (1 - 0.25 * t), (31 + 5 * t) * n, az);   // (the tip flicks out)
      L.push({ p: [A, B, C, T], w: lerp(9, 7.6, t) * (0.9 + 0.2 * h), side: [Math.sin(az), 0, Math.cos(az)], c: lerp(0.98, 0.84, t) + 0.08 * (h - 0.5), at: 'back' });
    });
  }
  // THE CROWN, back to front: [root x, y | tip x, y | half-width] at a few places across his head - all of them up off the skull, then curving back
  const crown = (at, c, zs, fan, rx, ry, tx, ty, w, lift) => zs.forEach((z, i) => {
    const h = hash(tx * 1.7 + i * 4.3 + 5) - 0.5, e = Math.abs(z), r = [rx - e * e * 5, ry + e * e * 10, z * 10.5], T = [tx + h * 5 - e * 2, ty + e * e * 17 + h * 5, z * fan];
    const M = [lerp(r[0], T[0], 0.3) + lift, lerp(r[1], T[1], 0.42), lerp(r[2], T[2], 0.5) * 1.1], N = [lerp(r[0], T[0], 0.62) + lift * 0.8, lerp(r[1], T[1], 0.84), lerp(r[2], T[2], 0.85)];
    L.push({ p: [r, M, N, T], w: w * (1 - 0.14 * e), side: [0.25 * e, -0.9 * e, 1 - 0.75 * e], c: c + 0.05 * h, at });
  });
  crown('mid', 0.94, [-1, -0.36, 0.36, 1], 33, -8, -5, -42, 11, 8.4, -5);
  crown('mid', 0.98, [-1, 0, 1], 36, -5, -8, -39, -24, 8.6, 0);
  crown('mid', 1, [-1, -0.36, 0.36, 1], 33, -1, -10, -26, -40, 8.2, 1.5);
  crown('front', 1.04, [-1, 0, 1], 28, 4, -9.5, -11, -49, 8, 3.5);
  crown('front', 1.08, [-0.85, -0.28, 0.28, 0.85], 19, 8, -7.5, 2, -36, 6, 5);
  // ...and THE FORELOCK: up from the hairline, over, and down past his brow
  L.push({ p: [[8, -9, 2], [14, -21, 3], [21, -14, 5], [16.5, 0.5, 6.5]], w: 3, side: [0.3, 0, 1], c: 1.12, at: 'bangs' });
  return L;
})();
function drawH3Hair(head, f, fig, look, opts, layer, ink) {     // the flat drawing of it: the same locks seen side-on
  const col = look.longHair, grow = fig.hairGrow !== undefined && fig.hairGrow < 1 ? 0.62 + 0.38 * fig.hairGrow : 1;
  const wx = clamp((fig.vx || 0) * f * 0.02, -10, 14), wy = clamp((fig.vy || 0) * 0.014, -14, 10);
  ctx.save(); ctx.lineJoin = ctx.lineCap = 'round';
  H3_LOCKS.forEach((q, i) => {
    if (q.at !== layer || q.p[3][2] < -14) return;                // (the far side of his head: hidden behind the rest)
    const P = q.p.map(([x, y], j) => { const k = Math.min(1, Math.hypot(x, y) / 70) * j / 3, s = Math.sin(time * 5 + i * 1.9) * 1.6 * k; return { x: head.x + f * (x * grow - wx * k + s), y: head.y + y * grow - wy * k + s * 0.5 }; });
    const nx = P[3].y - P[0].y, ny = P[0].x - P[3].x, l = Math.hypot(nx, ny) || 1, w = q.w * grow * 1.25, X = nx / l * w, Y = ny / l * w;
    const leaf = () => { ctx.moveTo(P[0].x + X * 0.6, P[0].y + Y * 0.6); ctx.bezierCurveTo(P[1].x + X, P[1].y + Y, P[2].x + X, P[2].y + Y, P[3].x, P[3].y); ctx.bezierCurveTo(P[2].x - X, P[2].y - Y, P[1].x - X, P[1].y - Y, P[0].x - X * 0.6, P[0].y - Y * 0.6); };
    ctx.beginPath(); leaf(); ctx.closePath(); ctx.fillStyle = sketch ? PAPER : opts.tint || hTone(col, Math.min(1.3, q.c * 0.9)); ctx.fill();
    if (opts.tint) return;
    ctx.strokeStyle = sketch ? ink : hTone(col, 0.42); ctx.lineWidth = sketch ? 2 : 1.3; ctx.beginPath(); leaf(); ctx.stroke();
    if (sketch || layer === 'bangs') return;
    ctx.strokeStyle = hTone(col, 1.5); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(lerp(P[1].x, P[2].x, 0.3) + X * 0.5, lerp(P[1].y, P[2].y, 0.3) + Y * 0.5); ctx.quadraticCurveTo(P[2].x + X * 0.45, P[2].y + Y * 0.45, lerp(P[2].x, P[3].x, 0.8), lerp(P[2].y, P[3].y, 0.8)); ctx.stroke();   // the light along its edge
  });
  ctx.restore();
}
function drawHunterHair(head, f, fig, look, opts, layer, ink) {
  if (fig.hForm === 3) return drawH3Hair(head, f, fig, look, opts, layer, ink);
  const n = clamp(fig.hForm || 0, 0, HUNTER_HAIR.length - 1), set = HUNTER_HAIR[n][layer], L = H_HAIR_LAYER[layer];
  const col = look.longHair || '#121212', dark = parseInt(col.slice(1), 16) < 0x404040;
  const fill = sketch ? PAPER : opts.tint || hTone(col, L.tone[dark ? 0 : 1]);
  // a darker edge on every spike so the layers read apart (on black hair: a lighter one)
  const edge = sketch ? ink : opts.tint ? null : dark ? hTone(col, layer === 'back' ? 1.02 : 1.16) : hTone(col, 0.6);
  const blow = clamp((fig.vx || 0) * f * 0.0006, -0.3, 0.35), lift = clamp(-(fig.vy || 0) * 0.00025, -0.2, 0.25);   // (running / rising: it streams back)
  const o = { x: head.x + f * L.ox, y: head.y + L.oy };       // this layer's root
  ctx.save();
  const dir = (th, r, c = o) => ({ x: c.x - f * Math.sin(th) * r, y: c.y - Math.cos(th) * r });
  const flow = HUNTER_HAIR[n].flow ?? 0.6, seed = layer.length * 13.7;
  const U = th => ({ x: -f * Math.sin(th), y: -Math.cos(th) });            // (a direction, by angle)
  set.forEach(([th0, len0, w], i) => {
    const flick = n ? Math.sin(time * 26 + i * 1.9 + layer.length) * 0.03 : 0;      // (powered up: the hair crackles)
    const down = Math.max(0, Math.sin(th0 / 2));                                     // (the spikes down his back sway most)
    const jit = (hash(seed + i * 7.31) - 0.5) * 0.36;                                // (each lock leaves the head at its own angle...)
    const th = th0 + jit + (blow + lift) * down + flick;
    const len = len0 * (0.92 + 0.16 * hash(seed + i * 3.17)) * (1 + flick);
    const pull = clamp(flow + (blow + lift) * 0.6 - th, -0.8, 0.8) * 0.7;           // (...and CURVES into the same sweep at the tip)
    const thT = th + pull;
    const uA = U(th), uB = U(thT), uM = U(th + pull * 0.5);
    const nA = { x: -uA.y, y: uA.x }, nM = { x: -uM.y, y: uM.x };
    const R = dir(th, L.r), hw = L.r * Math.sin(w) * 1.9;
    const P1 = { x: R.x + uA.x * len * 0.5, y: R.y + uA.y * len * 0.5 };
    const T = { x: P1.x + uB.x * len * 0.55, y: P1.y + uB.y * len * 0.55 };
    const r1 = { x: R.x + nA.x * hw, y: R.y + nA.y * hw }, r2 = { x: R.x - nA.x * hw, y: R.y - nA.y * hw };
    const c1 = { x: P1.x + nM.x * hw * 1.05, y: P1.y + nM.y * hw * 1.05 }, c2 = { x: P1.x - nM.x * hw * 1.05, y: P1.y - nM.y * hw * 1.05 };
    const outline = () => { ctx.moveTo(r1.x, r1.y); ctx.quadraticCurveTo(c1.x, c1.y, T.x, T.y); ctx.quadraticCurveTo(c2.x, c2.y, r2.x, r2.y); };
    ctx.beginPath(); outline(); ctx.lineTo(o.x, o.y); ctx.closePath();
    ctx.fillStyle = fill; ctx.fill();
    if (edge) {                                                // outline the OUTER edges only (not the root, inside the head)
      ctx.strokeStyle = edge; ctx.lineWidth = sketch ? 2 : 1.4; ctx.lineJoin = 'round';
      ctx.beginPath(); outline(); ctx.stroke();
    }
    if (!sketch && !opts.tint && layer !== 'back') {          // a shine streak along one side of each lock, following its curve
      const sx = (p, k) => ({ x: p.x + nM.x * hw * k, y: p.y + nM.y * hw * k });
      const a1 = sx(R, 0.35), a2 = sx(P1, 0.4), a3 = { x: lerp(P1.x, T.x, 0.6) + nM.x * hw * 0.15, y: lerp(P1.y, T.y, 0.6) + nM.y * hw * 0.15 };
      ctx.strokeStyle = hTone(col, dark ? 1.22 : 1.4); ctx.lineWidth = 1.1; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(a1.x, a1.y); ctx.quadraticCurveTo(a2.x, a2.y, a3.x, a3.y); ctx.stroke();
    }
  });
  ctx.restore();
}
function fistFig(p) {                                          // (the POWER FISTS: the power field on the hand that's hitting swells to the size of the hit)
  const a = p.action, m = a && a.type === 'attack' ? a.move : null;
  if (!m || a.phase !== 'active') return null;
  const hits = k => {                                                // (how big this hand's hit is right now - 0 = it isn't hitting)
    if (a.st === 'dash' || a.st === 'reach' || (a.st === 'left' && k === 'B') || (a.st === 'done' && k === 'A' && a.t - a.t0 < 0.08)) return FIST.r;
    const h = m.name !== 'Backfist' && m.hitboxes && m.hitboxes.find(q => (q.hand || 'A') === k && q.r >= FIST.r && (q.from === undefined || (a.t >= q.from && a.t <= q.to)));
    return h ? h.r : 0;
  };
  return { fistHotA: hits('A'), fistHotB: hits('B') };
}
function figureOf(p) {
  return { x: p.x, y: p.y, vx: p.vx, vy: p.vy, face: p.face, pose: p.disp || getPose(p), squash: p.squash,
           color: bodyColorOf(p), ink: inkOf(p), look: p.look, muzzle: (p.muzzleT || 0) > 0, ...(coltenFist(p) ? fistFig(p) : null), ...(p.char === 'COLTEN' ? { rifle: rifleOut(p) && !(p.action && p.action.type === 'clash') } : null), colGun: p.colGun, jrBlade: !!(p.action && p.action.type === 'attack' && p.action.move.jrSword), colMelee: p.colMelee, psStore: p.psStore || 0, plCharge: p.plCharge || 0, plHot: p.plHot || 0, transformed: !!p.transformed, noScythe: !!p.noScythe || p.spareSwordT > 0 || !!(p.action && (p.action.type === 'reaperGod' || (p.action.type === 'leeUlt' && p.action.cg))), ui: !!p.ui, lanceForm: p.lanceForm || 0, ssg: !!p.ssg, odmGas: p.odmGas, sizeMul: p.sizeMul || 1, hForm: p.hForm || 0, hairGrow: p.hairGrow,
           ...(p.hForm && p.look && p.look.rage ? { look: hunterFormLook(p.look, p.hForm) } : {}),
           ...(p.transformed && p.look && p.look.escanorForm ? { look: escLook(p.look), color: escLook(p.look).body } : {}),
           ...(omMaxNow(p) && !p.look.roshiMax ? { look: omMaxLook(p.look) } : {}) };   // (THE OLD MAN at MAX POWER)   // (Colten transformed: his skin, not steel)
}

// Characters can have their own body color (Colby is red). If both players pick the same character,
// the second one is drawn darker so you can tell them apart.
function bodyColorOf(p) {
  const b = p.look && p.look.body;
  if (!b) return p.color;
  const twin = fighters.some(o => o !== p && o.look && o.look.body === b) && fighters.indexOf(p) > 0;
  if (!twin) return b;
  const n = parseInt(b.slice(1), 16), lum = ((n >> 16) + ((n >> 8) & 255) + (n & 255)) / 3;
  return lum < 60 ? shade(b, 2.4) : shade(b, 0.55);          // a black body goes charcoal grey for the twin instead
}

// ---------- 2.5D scythe ----------
// sc = { gx, gy: front-hand grip (from the shoulder, x = forward), pitch: shaft angle up/down
//        (0 = forward, 1.57 = up, 3.14 = back), yaw: turn around the body (0 = in the screen plane,
//        + = toward the camera, - = into the screen), n: the plane the swing happens in (blade leads
//        the swing), hands: 2 = two-handed, 'B' = back hand only }
const CAM_TILT = 0.45;
function scytheGeom(shoulder, sc, f) {
  const cp = Math.cos(sc.pitch);
  const d = [cp * Math.cos(sc.yaw), -Math.sin(sc.pitch), cp * Math.sin(sc.yaw)];
  const n = sc.n || Z_AXIS;
  let b = [n[1] * d[2] - n[2] * d[1], n[2] * d[0] - n[0] * d[2], n[0] * d[1] - n[1] * d[0]];   // n x d
  let bl = Math.hypot(b[0], b[1], b[2]);
  if (bl < 0.05) { b = [0, -1, 0]; bl = 1; }
  b = [b[0] / bl, b[1] / bl, b[2] / bl];
  const g = { x: shoulder.x + sc.gx * f, y: shoulder.y + sc.gy };
  // Camera looks down slightly, so things toward us sit a bit lower on screen (flat swings become ellipses)
  const pd = [d[0], d[1] + d[2] * CAM_TILT, d[2]], pb = [b[0], b[1] + b[2] * CAM_TILT, b[2]];
  const at = s => ({ x: g.x + pd[0] * s * f, y: g.y + pd[1] * s, z: d[2] * s });
  return { g, d: pd, b: pb, at, f, depth: d[2] * 72 + b[2] * 30, hands: sc.hands, hb: handB(sc) };
}

function drawScythe3D(S, tint) {
  const { d, b, at, f } = S;
  const behind = S.depth < -8;
  const butt = at(-34), top = at(72);
  ctx.lineCap = 'round';
  ctx.strokeStyle = tint || (sketch ? '#1b1b1b' : behind ? '#1a1716' : '#26211f');
  ctx.lineWidth = sketch ? 4 : 5;
  if (sketch) inkLine([butt, top]);
  else { ctx.beginPath(); ctx.moveTo(butt.x, butt.y); ctx.lineTo(top.x, top.y); ctx.stroke(); }
  // Blade: curls back from the top of the shaft, foreshortened by how it's turned toward/away from us
  const BL = 1.3;   // blade size (big reaper blade, like the sketch)
  const bx = b[0] * f * BL, by = b[1] * BL, dx = d[0] * f, dy = d[1];
  const tip = { x: top.x + bx * 60 - dx * 30, y: top.y + by * 60 - dy * 30 };
  const c1 = { x: top.x + bx * 40 + dx * 14, y: top.y + by * 40 + dy * 14 };
  const c2 = { x: top.x + bx * 26 + dx * 1, y: top.y + by * 26 + dy * 1 };
  // Sketch: dark graphite-shaded blade with an ink outline and a white highlight, like the drawing
  ctx.fillStyle = tint || (sketch ? (behind ? '#6a6a6a' : '#3a3a3a') : behind ? '#6e6e78' : '#b4b4bb');
  ctx.beginPath();
  ctx.moveTo(top.x, top.y);
  ctx.quadraticCurveTo(c1.x, c1.y, tip.x, tip.y);
  ctx.quadraticCurveTo(c2.x, c2.y, top.x - dx * 8, top.y - dy * 8);
  ctx.fill();
  if (sketch && !tint) { ctx.strokeStyle = '#111'; ctx.lineWidth = 2.5; ctx.stroke(); }
  if (!tint && !behind) {
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(top.x, top.y); ctx.quadraticCurveTo(c1.x, c1.y, tip.x, tip.y); ctx.stroke();
  }
}

// Two-bone arm reaching for a point (elbow bends downward, like holding a weapon)
function ikArm(root, target, l1 = 16, l2 = 15) {
  let dx = target.x - root.x, dy = target.y - root.y;
  let dist = Math.hypot(dx, dy) || 0.001;
  const reach = Math.min(Math.max(dist, Math.abs(l1 - l2) + 0.5), l1 + l2 - 0.01);
  const base = Math.atan2(dy, dx);
  const alpha = Math.acos(clamp((l1 * l1 + reach * reach - l2 * l2) / (2 * l1 * reach), -1, 1));
  const e1 = { x: root.x + Math.cos(base + alpha) * l1, y: root.y + Math.sin(base + alpha) * l1 };
  const e2 = { x: root.x + Math.cos(base - alpha) * l1, y: root.y + Math.sin(base - alpha) * l1 };
  const elbow = e1.y > e2.y ? e1 : e2;
  const hand = { x: root.x + dx / dist * reach, y: root.y + dy / dist * reach };
  if (sketch) return inkLine([root, elbow, hand]);
  ctx.beginPath(); ctx.moveTo(root.x, root.y); ctx.lineTo(elbow.x, elbow.y); ctx.lineTo(hand.x, hand.y); ctx.stroke();
}

function drawFigure(fig, opts = {}) {
  let f = fig.face, pz = fig.pose;
  if (pz.mirror) f = -f;                              // mid-spin: drawn facing the other way for this frame
  // CORKSCREW SPIN (turnX = cos of the turn angle, -1..1): the body narrows as it turns side-on and
  // flips to face the other way past 90 degrees - a smooth spin round a vertical axis
  const turnX = pz.turnX !== undefined ? pz.turnX : 1;
  if (turnX < 0) f = -f;
  const sq = fig.squash;
  // Spinning moves: when the scythe swings round behind him, his body turns too (we flip which way
  // he's drawn facing, and mirror the scythe angle so it stays pointing the same way in the world)
  if (pz.turn && pz.sc && Math.cos(pz.sc.yaw) < 0) {
    f = -f;
    const n = pz.sc.n || Z_AXIS;
    pz = { ...pz, sc: { ...pz.sc, yaw: Math.PI - pz.sc.yaw, n: [-n[0], -n[1], -n[2]] } };   // blade keeps leading
  }
  const look0 = fig.look || {};
  // COLTEN TRANSFORMED: huge and bare-chested (see escLook - cached on the look)
  const look = fig.transformed && look0.escanorForm ? escLook(look0) : look0;
  ctx.save();
  ctx.globalAlpha = opts.alpha ?? 1;
  ctx.translate(snap(fig.x), snap(fig.y));
  { const S = (look.scale || 1) * (fig.sizeMul || 1); if (S !== 1) ctx.scale(S, S); }   // (Aiden is a bigger guy; Hunter grows with his rage)
  if (turnX !== 1) ctx.scale(Math.max(0.22, Math.abs(turnX)), 1);   // corkscrew spin: squeezed side-on
  ctx.scale(1 + sq * 0.5, 1 - sq * 0.5);

  const hipY = -(LEG_UP + LEG_LOW - 1) - pz.bob * LEG_SCALE;
  if (pz.spin) { ctx.translate(0, hipY); ctx.rotate(pz.spin); ctx.translate(0, -hipY); }

  const hip = { x: 0, y: hipY };
  const shoulder = { x: Math.sin(pz.lean) * TORSO * f, y: hip.y - Math.cos(pz.lean) * TORSO };
  const head = { x: shoulder.x + Math.sin(pz.lean) * NECK * f, y: shoulder.y - NECK };
  const main = opts.tint || (sketch ? fig.ink : fig.color);
  const back = opts.tint || (sketch ? main : shade(fig.color, 0.62));   // far-side limbs a bit darker, for depth
  const S = look.scythe3d && pz.sc && !fig.noScythe ? scytheGeom(shoulder, pz.sc, f) : null;   // (no scythe after throwing it)
  const LW = (sketch ? 7 : 9) + (opts.outline || 0);  // sketch: marker-pen thickness (+ fatter for the dark OUTLINE pass)
  const ink = sketch ? main : null;                   // sketch: hair is outlined in the fighter's pen
  if (look.flameKing && !opts.tint) { drawFlameKingFire(head, shoulder, f, fig, 'back'); if (look.fkRonin) drawRoninBack(hip, shoulder, head, f, look); }
  if (look.astartes) drawAstartesPack(hip, shoulder, f, astartesTint(look.astartes, opts.tint));
  if (fig.sheathed && look.katana) { drawSheathedKatana(hip, f, opts); if (look.dualKatana) drawSheathedKatana(hip, f, opts, 0.34, 4); }   // (both of SEVON's blades)   // SEVON at rest: the katana in its scabbard at his hip   // COLTEN: the jump pack on his back   // FLAME KING: the glow, crown and shoulder wings (behind him)

  // Solid, thick, flat-colored figure (Combat Gods style), no outline
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = LW;
  ctx.strokeStyle = back;
  const GI = look.gi && !opts.tint && !sketch ? look.gi : null;   // Lance's gi (not on outline / sketch passes)
  if (GI) ctx.strokeStyle = GI.dark;                          // far pant leg
  const JF = look.jrFit && !opts.tint && !sketch ? look.jrFit : null;   // LANCE JR's clothes (see drawJrBody)
  if (look.jrFit) drawJrSword(hip, shoulder, f, opts, look.jrFit, fig.jrBlade);
  if (JF) { ctx.strokeStyle = JF.pantsD; ctx.lineWidth = LW + 2; }
  if (look.muscle && !look.skeleton) ctx.lineWidth = LW + 2;  // thick legs
  limb(hip, pz.legB, LEG_UP, LEG_LOW, f);
  if (GI) giBoot(hip, pz.legB, f, GI);
  if (JF) { ctx.lineWidth = LW + 1; jrBoot(hip, pz.legB, f, JF, true); }
  ctx.lineWidth = LW;
  // SAIYAN TAIL (Lance): a furry brown tail out of the small of his back, curling up at the end and
  // swaying as he moves. Super Saiyan: it turns GOLD and glows.
  if (look.tail) {
    const ssj = fig.transformed && !!look.tailSsj;              // (only Lance's tail goes gold)
    const sway = Math.sin(time * 3.2 + fig.x * 0.01) * 0.35 + clamp(-(fig.vx || 0) * 0.0008, -0.4, 0.4) * f;
    const lift = clamp(-(fig.vy || 0) * 0.006, -8, 10);
    const base = { x: hip.x - f * 4, y: hip.y - 6 };
    const pts = [];
    const bez = (p0, p1, p2, p3, n) => { for (let i = 0; i <= n; i++) { const u = i / n, v = 1 - u;
      pts.push({ x: v * v * v * p0.x + 3 * v * v * u * p1.x + 3 * v * u * u * p2.x + u * u * u * p3.x,
                 y: v * v * v * p0.y + 3 * v * v * u * p1.y + 3 * v * u * u * p2.y + u * u * u * p3.y }); } };
    if (look.tailSpade) {                                      // demon tail: droops, then whips up at the end
      const tip = { x: base.x - f * (44 + sway * 12), y: base.y - 2 - lift + sway * 6 };
      bez(base, { x: base.x - f * 16, y: base.y + 22 }, { x: base.x - f * (40 + sway * 8), y: base.y + 26 - lift * 0.5 }, tip, 12);
      pts.push({ x: tip.x - f * 4, y: tip.y - 9 });
    } else {
      // SAIYAN TAIL (Goku/Vegeta style): same thickness all the way, swings down and back from the small of
      // his back in a smooth S, then rolls up into a round curl at the end
      const P = { x: base.x - f * (30 + sway * 6), y: base.y + 14 - lift * 0.4 + sway * 3 };
      bez(base, { x: base.x - f * 6, y: base.y + 20 }, { x: P.x + f * 4, y: P.y + 16 }, P, 10);
      const r = 8.5 + sway * 1.2, C = { x: P.x - f * r, y: P.y };        // curls up and away from his body
      for (let i = 1; i <= 14; i++) {
        const ang = (i / 14) * Math.PI * 1.55;                           // ~280 degrees of a loop
        pts.push({ x: C.x + f * Math.cos(ang) * r * (1 - i * 0.012), y: C.y - Math.sin(ang) * r * (1 - i * 0.012) });
      }
    }
    const col = opts.tint || (sketch ? (ssj ? '#e0a400' : main) : ssj ? look.tailSsj || '#ffd23f' : look.tail);
    const stroke = (w, list = pts) => { ctx.lineWidth = w; ctx.beginPath(); list.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke(); };
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (ssj && !opts.tint && !sketch) {                        // golden glow around it, flickering
      ctx.strokeStyle = `rgba(255,220,80,${0.25 + 0.15 * Math.sin(time * 20)})`; stroke(13);
      ctx.strokeStyle = 'rgba(255,240,160,0.4)'; stroke(9);
    }
    if (look.tailSpade) {
      ctx.strokeStyle = col;
      for (let i = 1; i < pts.length; i++) {                   // demon tail tapers toward the tip
        ctx.lineWidth = 7 - i * 0.35;
        ctx.beginPath(); ctx.moveTo(pts[i - 1].x, pts[i - 1].y); ctx.lineTo(pts[i].x, pts[i].y); ctx.stroke();
      }
    } else {
      // FURRY (not shiny): a matte base, then little tufts of fur sticking out all along both sides,
      // slanted back toward his body like brushed fur, in a few shades of brown (gold in Super Saiyan)
      const baseHex = ssj ? '#c98a00' : (col.startsWith('#') ? col : '#6b4423');
      if (!opts.tint && !sketch) { ctx.strokeStyle = shade(baseHex, 0.72); stroke(7); }   // dark under-fur edge
      ctx.strokeStyle = col; stroke(5);
      if (!opts.tint && !sketch) {
        const shades = [shade(baseHex, 1.22), col, shade(baseHex, 0.82)];
        ctx.lineWidth = 1.5;
        for (let i = 1; i < pts.length; i++) {
          const p0 = pts[i - 1], p1 = pts[i];
          const dx = p1.x - p0.x, dy = p1.y - p0.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
          for (let k = 0; k < 3; k++) {
            const side = k === 1 ? 1 : -1, mid = k === 2 ? 0.5 : 0;            // tufts on both edges (+ one more on the outer edge)
            const len = 3.4 + ((i * 7 + k * 3) % 5) * 0.55;                       // uneven fur lengths (fixed per spot, so it doesn't flicker)
            const bx = lerp(p0.x, p1.x, 1 - mid) + nx * side * 2.2, by = lerp(p0.y, p1.y, 1 - mid) + ny * side * 2.2;
            ctx.strokeStyle = shades[(i + k) % 3];
            ctx.beginPath(); ctx.moveTo(bx, by);
            ctx.lineTo(bx + nx * side * len - ux * len * 0.9, by + ny * side * len - uy * len * 0.9);
            ctx.stroke();
          }
        }
      }
    }
    if (look.tailSpade) {                                      // the arrowhead spade on the end of a demon tail
      const e = pts[pts.length - 1], p0 = pts[pts.length - 2];
      const ang = Math.atan2(e.y - p0.y, e.x - p0.x), ca = Math.cos(ang), sa = Math.sin(ang);
      const P = (fw, sd) => ({ x: e.x + ca * fw - sa * sd, y: e.y + sa * fw + ca * sd });
      const pts2 = [P(13, 0), P(1, 7), P(3, 0), P(1, -7)];
      ctx.fillStyle = opts.tint || (sketch ? main : look.tailSpadeColor || col);
      ctx.beginPath(); pts2.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath(); ctx.fill();
    }
    ctx.lineWidth = LW;
  }
  // Grappling: both hands reach for a point (the opponent's chest) - pz.grip = [forward, up] from the feet
  const grip = pz.grip ? { x: pz.grip[0] * f, y: pz.grip[1] } : null;
  // FOUR ARMS (Machamp style): a second pair of arms comes out of the ribs, just under the shoulders
  const four = !!look.fourArms;
  const lowSh = four ? { x: lerp(shoulder.x, hip.x, 0.42), y: lerp(shoulder.y, hip.y, 0.42) } : null;
  const AL = look.muscle ? 19 : 16, AL2 = look.muscle ? 17 : 15;   // (big guys have longer arms)
  const armC = four ? (pz.armC || lowerArm(pz.armA)) : null, armD = four ? (pz.armD || lowerArm(pz.armB)) : null;
  const lowGrip = four && grip && !pz.lowFree;               // grappling: all four hands clamp on
  const MUS = look.muscle && !sketch && !look.skeleton;
  const ARM_W = look.skeleton ? LW : look.muscle ? LW + 3 : LW;   // (bones are thinner than muscles)                   // big muscular arms
  const EDGE = MUS && !opts.tint ? shade(fig.color, 0.5) : null;   // dark edge on arms in front of the body
  ctx.lineWidth = ARM_W;
  // Far arm: grips the opponent, or holds the lower part of the shaft (two hands) / the whole scythe (one hand)
  if (JF) ctx.strokeStyle = JF.jacketD;
  // ONE ARM (Future Gohan): he lost his LEFT arm. Facing right, that's the far side (nothing there); facing LEFT it's the
  // near side - so his one arm (the right) is drawn here, behind his body, and the near side is left empty
  if (look.oneArm) { if (f < 0) { if (grip) ikArm(shoulder, grip); else limb(shoulder, pz.armA, 16, 15, f); } }
  else if (grip && !pz.oneGrip) ikArm(shoulder, { x: grip.x - f * 3, y: grip.y + 7 });   // (oneGrip: just the near hand has hold of them)
  else if (S && (S.hands === 2 || S.hands === 'B')) ikArm(shoulder, S.at(S.hb));
  else if (look.sledge && !grip) ikArm(shoulder, swordSecondHand(shoulder, pz, f, 18), AL, AL2);   // HUNTER: both hands on the sledgehammer's handle
  else if (look.greatsword && !fig.noScythe && !(fig.sheathed && look.katana) && !look.dualKatana && !pz.freeB && !look.bolter && !fig.rifle) ikArm(shoulder, swordSecondHand(shoulder, pz, f, look.katana ? 13 : 9));   // (COLTEN: one hand on the chainsword - the bolter's in the other)
  else if (pz.freeB || look.bolter || fig.rifle) limb(shoulder, pz.armB, 16, 15, f);   // both hands on the greatsword (Colten / a borrowed katana: spaced along the grip)
  else if (MUS) muscleLimb(shoulder, pz.armB, AL, AL2, f, ARM_W, back, null);
  else limb(shoulder, pz.armB, 16, 15, f);
  if (JF) { jrHand(shoulder, pz.armB, f, grip && { x: grip.x - f * 3, y: grip.y + 7 }, shade(fig.color, 0.84)); ctx.strokeStyle = back; }
  if (look.hunter && (!grip || pz.oneGrip)) { drawHunterDelt(shoulder, pz.armB, f, back, null); drawHunterBracer(shoulder, pz.armB, f, opts); }   // (the far arm's delt + bracer)
  if (look.roshi && !look.roshiMax && !grip && !opts.tint) drawRoshiSleeve(shoulder, pz.armB, f, true);
  if ((look.bolter || fig.rifle) && !grip && !opts.tint) ((fig.rifle ?? fig.transformed) ? drawSniper50 : fig.colGun === 'flamer' ? drawHandFlamer : fig.colGun === 'plasma' ? drawPlasmaPistol : drawBolter)(shoulder, pz.armB, f, !!fig.muzzle, fig.plCharge || 0, fig.plHot || 0);   // COLTEN: the BOLTER, always in his other hand (TRANSFORMED: the .50 cal)
  if (look.powerFist && !fig.noScythe && !fig.rifle) drawPowerFist(shoulder, pz.armB, f, opts, look.astartes, grip && { x: grip.x - f * 3, y: grip.y + 7 }, fig.fistHotB, true);   // COLTEN: the POWER FIST on his other hand
  if (look.flameKing && !grip && !opts.tint) (look.fkRonin ? drawRoninArm : drawFkArm)(shoulder, pz.armB, f, true, look);
  if (look.dualKatana && !grip && !fig.noScythe && !fig.sheathed) drawKatana(shoulder, pz, f, { ...opts, trailKey: 'bladeTrail2' }, swordHoldB(shoulder, pz, f));   // SEVON: the second katana, in his back hand
  if (look.dualKatana && look.katana && !grip && !fig.noScythe && !fig.sheathed && !look.ranger) katanaFist(swordHoldB(shoulder, pz, f).hand, main, ARM_W);   // (his hand closed OVER the grip - not buried under the hilt)
  if (four) {                                                 // far LOWER arm
    ctx.strokeStyle = back; ctx.lineWidth = ARM_W;
    if (lowGrip) ikArm(lowSh, { x: grip.x - f * 4, y: grip.y + 28 }, 15, 14);
    else if (MUS) muscleLimb(lowSh, armD, AL - 1, AL2 - 1, f, ARM_W - 1, back, null);
    else limb(lowSh, armD, 15, 14, f);
  }
  ctx.lineWidth = LW;

  if (S && S.depth < -8) drawScythe3D(S, opts.tint);     // scythe is behind his body

  // Long hair: thick, straight strands swept back off the head, hanging down past his neck to the
  // shoulder blades. Drawn behind the body. It trails behind him when he moves.
  if (look.longHair && !look.rage) {
    const sway = clamp(-(fig.vx || 0) * 0.014, -14, 14);
    const lift = clamp(-(fig.vy || 0) * 0.008, -8, 10);
    const strands = [ // [root angle offset, tip back, tip down, width] - thick, straight, down to the shoulder blades
      [0.15, 14, 46, 0.5], [0.55, 21, 40, 0.46], [0.95, 26, 32, 0.4], [0.35, 8, 50, 0.44]];
    const ML = look.maneLen || 1;                          // (Hunter's Legendary 3: a mane right down his back)
    strands.forEach(([ao, tb, td0, w], i) => {
      const td = td0 * ML;
      ctx.fillStyle = sketch ? PAPER : opts.tint || (i === 3 ? look.longHair : shade(look.longHair, 0.82));
      const a = -Math.PI / 2 - f * ao;                    // around the back of the head
      const tip = { x: head.x - f * tb + sway * (0.6 + i * 0.15), y: head.y + td - lift * (0.5 + i * 0.2) };
      ctx.beginPath();
      ctx.moveTo(head.x + Math.cos(a - w) * 11, head.y + Math.sin(a - w) * 11);
      ctx.quadraticCurveTo(head.x - f * (tb * 0.6) + sway * 0.4, head.y + td * 0.3, tip.x, tip.y);
      ctx.lineTo(head.x - f * 3, head.y + 14);
      ctx.lineTo(head.x + Math.cos(a + w) * 11, head.y + Math.sin(a + w) * 11);
      ctx.fill();
      if (ink) { ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.stroke(); }   // inked outline
    });
  }
  if (look.rage) drawHunterHair(head, f, fig, look, opts, 'back', ink);   // HUNTER: his layered, spiky hair (the back layer)
  if (look.haori) drawHaori(hip, shoulder, f, fig, opts, main);   // SEVON: the flame-hemmed haori, behind his body
  if (look.madara) drawMadara(hip, shoulder, f, fig, opts, main, 'back');   // COLBALIAS: Madara's collar, behind him
  if (look.odm) drawOdmGear(hip, f, opts, fig);                  // ...and the ODM gear on his hips (with its gas gauges)

  ctx.lineWidth = LW;
  ctx.strokeStyle = main;
  if (look.muscle) {
    // MUSCULAR: a big V-shaped torso (broad chest and shoulders, narrow waist) instead of a single line
    const ux = (shoulder.x - hip.x) / TORSO, uy = (shoulder.y - hip.y) / TORSO;       // up the spine
    const px = -uy, py = ux;                                                           // across the body
    const TW = look.skeleton ? 0.8 : 1;                                                // (the skeleton's ribcage is a bit narrower)
    const SW = 20 * TW, HW = 8 * TW;
    ctx.fillStyle = main;
    ctx.beginPath();
    const HB = look.hunter;                                      // HUNTER: rounded, bulging muscle (lats, round delts, sloped traps) - not a triangle
    const Q = (a, u) => ({ x: hip.x + px * a + ux * u, y: hip.y + py * a + uy * u });
    if (HB) {
      // (the same V as everyone muscular - just with soft, swelling muscle edges and rounded shoulders, no hard corners)
      const T = TORSO, M = (fn, ...pts) => { const q = pts.map(([a, u]) => Q(a, u)); ctx[fn](...q.flatMap(o => [o.x, o.y])); };
      // (Broly-style: a NARROWER chest and lats - the big round DELTS are on the arms, so they turn with them: drawHunterDelt)
      M('moveTo', [7, 0]);
      M('quadraticCurveTo', [12.5, T * 0.45], [14.5, T - 3]);                          // the lat - slim
      M('quadraticCurveTo', [17.5, T + 3], [13, T + 8]);                               // a rounded top
      M('quadraticCurveTo', [6, T + 13.5], [0, T + 12]);                               // the trap curving up to his neck
      M('quadraticCurveTo', [-6, T + 13.5], [-13, T + 8]);
      M('quadraticCurveTo', [-17.5, T + 3], [-14.5, T - 3]);
      M('quadraticCurveTo', [-12.5, T * 0.45], [-7, 0]);
    } else {
      ctx.moveTo(hip.x + px * HW, hip.y + py * HW);
      ctx.lineTo(shoulder.x + px * SW + ux * 4, shoulder.y + py * SW + uy * 4);
      ctx.quadraticCurveTo(shoulder.x + ux * 12 * TW, shoulder.y + uy * 12 * TW, shoulder.x - px * SW + ux * 4, shoulder.y - py * SW + uy * 4);   // traps up to the neck
      ctx.lineTo(hip.x - px * HW, hip.y - py * HW);
    }
    ctx.closePath();
    if (look.skeleton && !opts.tint) {
      // SKELETON: a dark hollow chest, the spine up the middle, a collarbone, four pairs of ribs and the pelvis
      ctx.fillStyle = sketch ? PAPER : 'rgba(26,21,17,0.88)'; ctx.fill();
      ctx.strokeStyle = main; ctx.lineCap = 'round';
      ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(hip.x, hip.y); ctx.lineTo(shoulder.x, shoulder.y); ctx.stroke();                  // spine
      ctx.lineWidth = 3;
      for (const sd of [-1, 1]) {                                  // collarbone: curved out from the top of the spine, shaped like the ribs under it
        const w = 19 * TW, bx = shoulder.x + ux * 1, by = shoulder.y + uy * 1;
        ctx.beginPath(); ctx.moveTo(bx, by);
        ctx.quadraticCurveTo(bx + px * w * sd + ux * 3, by + py * w * sd + uy * 3, bx + px * w * 0.85 * sd - ux * 5, by + py * w * 0.85 * sd - uy * 5);
        ctx.stroke();
      }
      for (let k = 0; k < 4; k++) {
        const s = 0.18 + k * 0.17, bx = lerp(shoulder.x, hip.x, s), by = lerp(shoulder.y, hip.y, s), w = (17 - k * 2.6) * TW;
        for (const sd of [-1, 1]) {
          ctx.beginPath(); ctx.moveTo(bx, by);
          ctx.quadraticCurveTo(bx + px * w * sd + ux * 3, by + py * w * sd + uy * 3, bx + px * w * 0.85 * sd - ux * 6, by + py * w * 0.85 * sd - uy * 6);
          ctx.stroke();
        }
      }
      ctx.fillStyle = main; ctx.beginPath(); ctx.ellipse(hip.x, hip.y + 1, 9 * TW, 5, Math.atan2(py, px), 0, Math.PI * 2); ctx.fill();   // pelvis
      ctx.lineWidth = LW;
    } else ctx.fill();
    if (look.skeleton && !opts.tint) { /* (no muscle shading on bones) */ }
    else if (sketch) { ctx.lineWidth = 2.5; ctx.stroke(); ctx.lineWidth = LW; }
    else if (!opts.tint) {                                     // pecs + abs lines (shading)
      ctx.strokeStyle = look.detail || shade(fig.color, 0.6); ctx.lineWidth = 2; ctx.stroke();      // torso outline
      ctx.strokeStyle = look.detail || shade(fig.color, 0.72); ctx.lineWidth = 2;
      const cx = shoulder.x - ux * 9, cy = shoulder.y - uy * 9;
      if (HB) {                                                  // HUNTER: two rounded pecs (narrower now) + a line where each big delt meets them
        const T = TORSO;
        for (const sd of [-1, 1]) {                                // the underside of each pec: a curve, not a straight line
          const a = Q(sd * 11, T - 4), b = Q(sd * 7.5, T - 12), c = Q(0, T - 9);
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(b.x, b.y, c.x, c.y); ctx.stroke();
        }
      } else {
        ctx.beginPath(); ctx.moveTo(cx - px * 11, cy - py * 11); ctx.quadraticCurveTo(cx + ux * -6, cy + uy * -6, cx, cy); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + px * 11, cy + py * 11); ctx.quadraticCurveTo(cx + ux * -6, cy + uy * -6, cx, cy); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(hip.x + ux * 6, hip.y + uy * 6); ctx.stroke();       // abs line
      for (const k of [0.35, 0.6]) {
        const ax = lerp(cx, hip.x, k), ay = lerp(cy, hip.y, k);
        ctx.beginPath(); ctx.moveTo(ax - px * 5, ay - py * 5); ctx.lineTo(ax + px * 5, ay + py * 5); ctx.stroke();
      }
      ctx.strokeStyle = main; ctx.lineWidth = LW;
    }
    ctx.strokeStyle = main; ctx.lineWidth = look.skeleton ? LW : LW + 2;
    limb(hip, pz.legA, LEG_UP, LEG_LOW, f);
    ctx.lineWidth = LW;
  } else if (JF) {
    drawJrBody(hip, shoulder, pz, f, LW, JF); ctx.strokeStyle = main;
  } else if (GI) {
    // GI: orange top, blue undershirt showing at the neck, orange pants, blue sash, blue boots
    ctx.strokeStyle = GI.main; ctx.lineWidth = LW + 3;
    line(hip, shoulder);
    ctx.lineWidth = LW;
    limb(hip, pz.legA, LEG_UP, LEG_LOW, f);
    giBoot(hip, pz.legA, f, GI);
    const ux = (shoulder.x - hip.x) / TORSO, uy = (shoulder.y - hip.y) / TORSO;           // up the spine
    ctx.fillStyle = GI.blue;                                                                // undershirt V at the neck
    ctx.beginPath(); ctx.moveTo(shoulder.x - uy * 5, shoulder.y + ux * 5); ctx.lineTo(shoulder.x + uy * 5, shoulder.y - ux * 5);
    ctx.lineTo(shoulder.x - ux * 9, shoulder.y - uy * 9); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = GI.blue; ctx.lineWidth = 5;                                           // sash belt + its tail
    const bx = hip.x + ux * 5, by = hip.y + uy * 5;
    ctx.beginPath(); ctx.moveTo(bx - uy * 7, by + ux * 7); ctx.lineTo(bx + uy * 7, by - ux * 7); ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(bx - f * 5, by); ctx.lineTo(bx - f * 9, by + 11); ctx.stroke();
    ctx.lineWidth = LW; ctx.strokeStyle = main;
  } else {
    line(hip, shoulder);
    limb(hip, pz.legA, LEG_UP, LEG_LOW, f);
  }
  if (look.slayer && !look.ranger) { drawSlayer(hip, shoulder, f, fig, opts, main, 'legs', pz.legB); drawSlayer(hip, shoulder, f, fig, opts, main, 'legs', pz.legA); }   // SEVON: flame leg wraps + sandals
  if (look.haori) drawHaori(hip, shoulder, f, fig, opts, main, 'front');   // SEVON: the haori's front panel, over his torso and near leg
  if (look.slayer && !look.ranger) drawSlayer(hip, shoulder, f, fig, opts, main, 'front');   // SEVON: the white belt + gold buttons
  if (look.madara) { drawMadara(hip, shoulder, f, fig, opts, main, 'legs', pz.legB); drawMadara(hip, shoulder, f, fig, opts, main, 'legs', pz.legA);
                     drawMadara(hip, shoulder, f, fig, opts, main, 'front'); }   // COLBALIAS: shin wraps + sandals, then the armour
  if (look.buffLegs) { drawBuffLegs(hip, f, opts, pz.legB, look.knight); drawBuffLegs(hip, f, opts, pz.legA, look.knight); }   // COLTEN transformed: his armoured legs
  if (look.hellcat) { drawHellcat(hip, shoulder, f, fig, opts, 'legs', pz.legB); drawHellcat(hip, shoulder, f, fig, opts, 'legs', pz.legA); drawHellcat(hip, shoulder, f, fig, opts, 'front'); }   // HAILIE
  if (look.lee) { drawLee(hip, shoulder, f, fig, opts, main, 'legs', pz.legB); drawLee(hip, shoulder, f, fig, opts, main, 'legs', pz.legA);
                  drawLee(hip, shoulder, f, fig, opts, main, 'front', pz.legA); }   // COLBY: leg warmers + sandals, holster, belt
  // FLAME BELT (Incineroar): a ring of flickering fire around his waist
  if (look.flameBelt) {
    const fl = sketch ? ['#e0a400'] : opts.tint ? [opts.tint] : ['#ff5a1a', '#ffb02e', '#ffe066'];
    for (let k = -2; k <= 2; k++) {
      const bx = hip.x + k * 4.5, by = hip.y - 2, hgt = 4 + 4 * hash(Math.floor(time * 18) + k * 7);
      ctx.fillStyle = fl[(k + 2) % fl.length];
      ctx.beginPath(); ctx.moveTo(bx - 4, by + 3); ctx.lineTo(bx, by - hgt); ctx.lineTo(bx + 4, by + 3); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = opts.tint || (sketch ? main : '#1a1a1a');
    ctx.fillRect(hip.x - 10, hip.y - 2, 20, 5);                // the belt itself
  }

  // Round head - or, for a SKELETON (Captain Heel), a real SIDE-PROFILE SKULL on a neck of vertebrae
  ctx.fillStyle = main;
  if (look.skeleton) drawSkullProfile(head, shoulder, f, main, opts, look);
  else { if (look.headColor && !opts.tint && !sketch) ctx.fillStyle = look.headColor; ctx.beginPath(); ctx.arc(head.x, head.y, 12 + (opts.outline || 0) / 2, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = main; }
  // Spiky swept-back hair (Hwoarang style)
  if (look.hair) {
    ctx.fillStyle = opts.tint || look.hair;
    for (let k = 0; k < 4; k++) {
      const a = -Math.PI / 2 - f * (0.1 + k * 0.45);
      const tip = a - f * 0.35;
      const len = 26 - k * 2;
      ctx.beginPath();
      ctx.moveTo(head.x + Math.cos(a - 0.4) * 10, head.y + Math.sin(a - 0.4) * 10);
      ctx.lineTo(head.x + Math.cos(tip) * len, head.y + Math.sin(tip) * len);
      ctx.lineTo(head.x + Math.cos(a + 0.4) * 10, head.y + Math.sin(a + 0.4) * 10);
      ctx.fill();
    }
    ctx.beginPath(); ctx.arc(head.x - f * 2, head.y - 3, 11, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
  }
  if (look.longHair) {
    // Crown: hair swept straight back over the top of the head (no bangs - it's pulled back)
    ctx.fillStyle = sketch ? PAPER : opts.tint || look.longHair;
    // Covers from just in front of the top of the head, over the top, round to the back of the neck
    const mir = a => f > 0 ? a : Math.PI - a;
    ctx.beginPath();
    ctx.arc(head.x - f * 1, head.y - 1, 13, mir(-0.95), mir(2.75), f > 0);
    ctx.lineTo(head.x - f * 3, head.y + 2);
    ctx.fill();
    if (ink) {                                 // outline + a couple of pen strokes for strands
      ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(head.x + f * 4, head.y - 11); ctx.quadraticCurveTo(head.x - f * 6, head.y - 10, head.x - f * 11, head.y + 2); ctx.stroke();
    }
    if (look.rage) for (const ly of ['mid', 'front', 'bangs']) drawHunterHair(head, f, fig, look, opts, ly, ink);   // HUNTER: the main + front layers
  }
  if (look.horns) {
    // DEMON HORNS (like the reference sculpt): a pair of tall RED horns rising off either side of the top
    // of his head. Each one grows out of a gnarled, ridged knot of horn at the base, throws off a small
    // curled prong low down, bows outward, then sweeps up tall with the tip curving back inward.
    // (s = which side: +1 = the side he faces / in front, -1 = the far side, drawn darker behind)
    const spine = [[7, -9, 5.2], [11, -17, 4.8], [13, -27, 4.0], [12, -37, 3.0], [8.5, -46, 1.8], [4.5, -53, 0]];   // [x, y, half-width]
    const hornCols = s => s > 0 ? { body: '#c62a22', dark: '#7d1712', lite: '#ff6b5c' } : { body: '#8d1c16', dark: '#561009', lite: '#c44a3c' };
    const drawHorn = s => {
      const C = hornCols(s), P = ([x, y]) => ({ x: head.x + s * f * x, y: head.y + y });
      const fill = col => { ctx.fillStyle = opts.tint || (sketch ? main : col); };
      // the main horn: outline built from the spine, offset to each side by its width
      const L = [], R = [];
      spine.forEach(([x, y, w], i) => {
        const nx = spine[Math.min(i + 1, spine.length - 1)], pv = spine[Math.max(i - 1, 0)];
        let dx = nx[0] - pv[0], dy = nx[1] - pv[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
        L.push(P([x - dy * w, y + dx * w])); R.push(P([x + dy * w, y - dx * w]));
      });
      fill(C.body);
      ctx.beginPath(); L.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
      for (let i = R.length - 1; i >= 0; i--) ctx.lineTo(R[i].x, R[i].y); ctx.closePath(); ctx.fill();
      // little ridge spikes along the outer edge
      fill(C.body);
      for (const [i, len] of [[1, 5], [2, 4]]) {
        const [x, y, w] = spine[i];
        const a = P([x + w * 0.6, y + 2]), b = P([x + w + len, y - 2]), c = P([x + w * 0.6, y - 4]);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.closePath(); ctx.fill();
      }
      // the small curled prong low on the outside
      ctx.beginPath(); const q0 = P([10, -10]), q1 = P([19, -12]), q2 = P([21, -22]), q3 = P([15, -15]);
      ctx.moveTo(q0.x, q0.y); ctx.quadraticCurveTo(q1.x, q1.y, q2.x, q2.y); ctx.quadraticCurveTo(q3.x, q3.y, P([9, -14]).x, P([9, -14]).y); ctx.closePath(); ctx.fill();
      // gnarled knot of horn at the base
      fill(C.dark);
      for (const [x, y, r] of [[6, -9, 4.5], [10, -11, 4], [8, -14, 3.5], [12, -9, 3]]) { const p = P([x, y]); ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill(); }
      if (!opts.tint && !sketch) {
        ctx.fillStyle = C.body;
        for (const [x, y, r] of [[7, -11, 2.4], [10.5, -13, 2]]) { const p = P([x, y]); ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill(); }
        // highlight running up the front edge, and ring grooves across the horn
        ctx.strokeStyle = C.lite; ctx.lineWidth = 1.2;
        ctx.beginPath(); spine.slice(1).forEach(([x, y, w], i) => { const p = P([x - w * 0.45, y]); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }); ctx.stroke();
        ctx.strokeStyle = C.dark; ctx.lineWidth = 1;
        for (const k of [1, 2, 3]) { const [x, y, w] = spine[k]; const a = P([x - w, y + 1]), b = P([x + w, y - 1]); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      }
    };
    drawHorn(-1);                                                // far horn (behind)
    drawHorn(1);                                                 // near horn
  }
  if (look.demonEyes && look.sage && fig.transformed && !opts.tint) {
    // SAGE MODE: orange pigment round the eye, and a yellow toad eye with a flat bar of a pupil
    ctx.fillStyle = sketch ? '#c46a10' : '#e8701a';
    ctx.beginPath(); ctx.moveTo(head.x + f * 1, head.y - 6); ctx.quadraticCurveTo(head.x + f * 8, head.y - 9, head.x + f * 12, head.y - 4);
    ctx.lineTo(head.x + f * 12, head.y + 2); ctx.quadraticCurveTo(head.x + f * 6, head.y + 4, head.x + f * 1, head.y + 1); ctx.closePath(); ctx.fill();
    ctx.fillStyle = SAGE.eye; ctx.beginPath(); ctx.ellipse(head.x + f * 7, head.y - 2, 3.6, 2.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#111111'; ctx.fillRect(head.x + f * 7 - 2.8, head.y - 2.6, 5.6, 1.3);
  } else if (look.demonEyes && !opts.tint) {
    // Glowing red eyes, slanted (angry)
    const glow = 0.35 + 0.2 * Math.sin(time * 6), eyeC = typeof look.demonEyes === 'string' ? look.demonEyes : null;   // (a colour: another universe's eyes)
    ctx.fillStyle = eyeC ? eyeC + Math.round(glow * 255).toString(16).padStart(2, '0') : `rgba(255,30,30,${glow})`;
    ctx.beginPath(); ctx.arc(head.x + f * 6, head.y - 2, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = eyeC || (sketch ? '#c0392b' : '#ff3a2a');
    ctx.beginPath(); ctx.moveTo(head.x + f * 2, head.y - 4); ctx.lineTo(head.x + f * 11, head.y - 1); ctx.lineTo(head.x + f * 3, head.y); ctx.closePath(); ctx.fill();
  }
  if (look.smoke && !opts.tint) {                               // cigarette hanging from his mouth, ember glowing
    ctx.strokeStyle = sketch ? main : '#e8e4dc'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(head.x + f * 9, head.y + 5); ctx.lineTo(head.x + f * 19, head.y + 7); ctx.stroke();
    ctx.fillStyle = Math.sin(time * 9) > -0.3 ? '#ff6a1a' : '#ffb02e';
    ctx.fillRect(head.x + f * 19 - 1.5, head.y + 5.5, 3, 3);
  }
  if (look.antennae) drawAntennae(head, f, fig, look, opts, ink);   // (before his hair: the roots are tucked under it)
  if (look.jrHair && !fig.ssg && (fig.transformed || fig.lanceForm)) drawJrSsjHair(head, f, fig, look, opts, ink);   // (LANCE JR: his own)
  else if (look.ssjHair && !fig.ui && !fig.ssg && (fig.transformed || fig.lanceForm)) {   // (Ultra Instinct = his NORMAL bowl cut, just white - below; SUPER SAIYAN GOD too, just red)
    // SUPER SAIYAN HAIR (Goku style), drawn in LAYERS: tall darker spikes at the back sweeping up and back, a gold middle
    // layer fanning over the crown, and bright forelocks falling over his forehead - every spike curved, ink-outlined and
    // lit with a streak. It's ALIVE: each spike sways on its own, the whole mane pulses with his energy and it blows back
    // when he moves. Super Saiyan 2 = longer, sharper spikes and the single iconic bang.
    const form = fig.lanceForm || 1;
    const gold = sketch ? PAPER : opts.tint || (fig.ssg ? SSG.hair : look.ssjHair);   // (SUPER SAIYAN GOD: red)
    const deep = sketch || opts.tint ? gold : fig.ssg ? '#9e1a20' : '#d9a21c', lite = sketch || opts.tint ? gold : fig.ssg ? '#ff9a8a' : '#fff3a6';
    const outline = sketch || !opts.tint;
    const hairInk = sketch ? ink : fig.ssg ? '#4a0608' : '#7a4f08';   // dark amber line art (god: dark red)
    const L = form === 2 ? 0.92 : 0.8, Wd = form === 2 ? 0.82 : 1;
    const X = dx => head.x + f * dx, Y = dy => head.y + dy;
    const wind = clamp((fig.vx || 0) * f / 900, -1, 1) * 0.28 + clamp((fig.vy || 0) / 1400, -1, 1) * 0.12;   // blown back by his movement
    // Like Goku's: every spike grows OUT of the scalp, then bends toward ONE shared flow - up and back - so the tips all
    // head for the same general area but fan out different ways. Broad bases, smooth flame-like curves, few spikes.
    // [root (where on the scalp: 0 = top, + = toward his face), length, base half-width (rad), spread off the flow]
    const FLOW = -0.42;                                                  // the shared direction (0 = up, - = back)
    const BACK = [[-1.95, 24, 0.5, -0.95], [-1.35, 34, 0.5, -0.6], [-0.75, 42, 0.5, -0.3], [-0.15, 46, 0.48, -0.05], [0.45, 36, 0.44, 0.2]];
    const MID = [[-1.65, 22, 0.46, -0.78], [-1.0, 31, 0.48, -0.44], [-0.35, 37, 0.48, -0.15], [0.3, 30, 0.44, 0.12], [0.9, 21, 0.4, 0.45]];
    const FRONT = form === 2 ? [[0.95, 15, 0.26, 2.95]]
                             : [[1.35, 9, 0.24, 2.7], [1.0, 12, 0.28, 2.95], [0.62, 10, 0.24, 3.15]];
    const spike = ([root, len, w, spread], i, grow = 1) => {
      const front = spread > 1.5;                                       // forelocks hang down, they don't blow much
      const sway = Math.sin(time * 9 + i * 1.9) * (front ? 0.04 : 0.07);
      const ln = len * L * grow * (front ? 1 : 1 + 0.045 * Math.sin(time * 8 + i * 2.3)), ww = w * Wd * grow;
      const R = 11.5, cx0 = 0, cy0 = -1;
      const root1 = root - ww, root2 = root + ww;                        // the base: an arc of the scalp
      const b1 = { x: cx0 + Math.sin(root1) * R, y: cy0 - Math.cos(root1) * R }, b2 = { x: cx0 + Math.sin(root2) * R, y: cy0 - Math.cos(root2) * R };
      const ta = (front ? spread : FLOW + spread) + sway - (front ? wind * 0.3 : wind);
      const out = { x: Math.sin(root), y: -Math.cos(root) };            // straight out of the scalp...
      const tip = { x: cx0 + out.x * R * 0.6 + Math.sin(ta) * ln, y: cy0 + out.y * R * 0.6 - Math.cos(ta) * ln };   // ...bending to the flow
      // a broad flame shape: the curve bulges out of the scalp first, then bends over toward the flow
      const B = { x: (b1.x + b2.x) / 2, y: (b1.y + b2.y) / 2 }, hw = Math.hypot(b2.x - b1.x, b2.y - b1.y) / 2;
      const bend = front ? 0.04 : 0.2, dx = tip.x - B.x, dy = tip.y - B.y, dl = Math.hypot(dx, dy) || 1;
      const M = { x: B.x + dx * 0.42 + out.x * ln * bend, y: B.y + dy * 0.42 + out.y * ln * bend };
      let nx = -dy / dl, ny = dx / dl;
      if ((b1.x - B.x) * nx + (b1.y - B.y) * ny < 0) { nx = -nx; ny = -ny; }   // (n points toward the b1 side)
      const c1 = { x: M.x + nx * hw * 0.95, y: M.y + ny * hw * 0.95 }, c2 = { x: M.x - nx * hw * 0.95, y: M.y - ny * hw * 0.95 };
      ctx.beginPath(); ctx.moveTo(X(b1.x), Y(b1.y));
      ctx.quadraticCurveTo(X(c1.x), Y(c1.y), X(tip.x), Y(tip.y));
      ctx.quadraticCurveTo(X(c2.x), Y(c2.y), X(b2.x), Y(b2.y));
      ctx.closePath();
      return { bx: (b1.x + b2.x) / 2, by: (b1.y + b2.y) / 2, cx: (c1.x + c2.x) / 2, cy: (c1.y + c2.y) / 2, tx: tip.x, ty: tip.y };
    };
    const layer = (list, col, streak, i0) => {
      const out = [];
      list.forEach((sp, i) => { out.push(spike(sp, i0 + i)); ctx.fillStyle = col; ctx.fill();
        if (outline) { ctx.strokeStyle = hairInk; ctx.lineWidth = 1.4; ctx.lineJoin = 'round'; ctx.stroke(); } });
      if (streak && !sketch && !opts.tint) {                           // a light streak up each spike
        ctx.strokeStyle = streak; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
        for (const r of out) { ctx.beginPath(); ctx.moveTo(X(lerp(r.bx, r.cx, 0.4)), Y(lerp(r.by, r.cy, 0.4))); ctx.quadraticCurveTo(X(r.cx), Y(r.cy), X(lerp(r.cx, r.tx, 0.55)), Y(lerp(r.cy, r.ty, 0.55))); ctx.stroke(); }
      }
    };
    layer(BACK, deep, gold, 0);                                         // 1) the tall back spikes, a shade darker
    ctx.fillStyle = gold;                                               // the scalp under it all
    ctx.beginPath(); ctx.arc(head.x, head.y - 1, 13, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
    if (outline) { ctx.strokeStyle = hairInk; ctx.lineWidth = 1.4; ctx.stroke(); }
    layer(MID, gold, lite, 10);                                         // 2) the middle layer, fanning over the crown
    if (!sketch && !opts.tint) {                                        // shadow where the forelocks meet the brow
      ctx.fillStyle = 'rgba(150,90,10,0.35)';
      ctx.beginPath(); ctx.ellipse(X(6), Y(-9), 7, 3, 0, 0, Math.PI * 2); ctx.fill();
    }
    layer(FRONT, lite, null, 20);                                       // 3) bright forelocks over his forehead
  } else if (look.jrHair) {
    drawJrHair(head, f, fig, look, opts, ink);
  } else if (look.bowl) {
    // Blonde BOWL CUT - drawn as HAIR, not a helmet: a soft, slightly shaggy mop with a choppy fringe of separate
    // locks across the forehead, longer locks hanging down over the ear at the back, strand lines, a shine and a
    // little tuft sticking up on the crown. (f = which way he faces: the fringe is at the front.)
    const bowlC = fig.ui && look.ssjHair ? UI.hair : fig.ssg ? SSG.hair : look.bowl;   // Lance in Ultra Instinct: same cut, silver-white (Super Saiyan God: red)
    const hc = sketch ? PAPER : opts.tint || bowlC, sw = Math.sin(time * 4) * 0.6;
    const X = dx => head.x + f * dx, Y = dy => head.y + dy;
    ctx.fillStyle = hc;
    ctx.beginPath();
    ctx.moveTo(X(-13), Y(6));                                          // back of the neck: longer locks over the ear
    ctx.quadraticCurveTo(X(-17), Y(-6), X(-12), Y(-13));
    ctx.quadraticCurveTo(X(-4), Y(-19), X(4), Y(-17));                 // the crown
    ctx.quadraticCurveTo(X(13), Y(-14), X(15), Y(-4));
    // the fringe: separate locks of different lengths, pointing down over the forehead (front to back)
    const locks = [[15, -4], [13.5, 2.5], [11, -1], [9, 3.5], [6, -1], [3, 3], [0, -0.5], [-3, 3.5], [-6, 0], [-9, 4.5], [-11, 2], [-13, 7]];
    for (let k = 0; k < locks.length; k++) { const [lx, ly] = locks[k]; ctx.lineTo(X(lx + (k % 2 ? sw * 0.4 : 0)), Y(ly)); }
    ctx.closePath(); ctx.fill();
    if (sketch && !opts.tint) { ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.stroke(); }
    else if (!opts.tint) {
      ctx.strokeStyle = shade(bowlC, 0.72); ctx.lineWidth = 1.2; ctx.lineCap = 'round';   // strands, sweeping down from the crown
      for (const [sx, ex, ey] of [[-6, -10, 3], [-1, -4, 2], [4, 3, 2], [8, 9, 1]]) {
        ctx.beginPath(); ctx.moveTo(X(sx * 0.6), Y(-16)); ctx.quadraticCurveTo(X(sx), Y(-8), X(ex), Y(ey)); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255,248,210,0.75)'; ctx.lineWidth = 2;                          // a soft shine
      ctx.beginPath(); ctx.arc(X(1), Y(-6), 9, f > 0 ? -2.2 : -1.84, f > 0 ? -1.3 : -0.94); ctx.stroke();
    }
    ctx.strokeStyle = sketch && !opts.tint ? ink : hc; ctx.lineWidth = 2.2; ctx.lineCap = 'round';   // a tuft sticking up on the crown
    ctx.beginPath(); ctx.moveTo(X(-3), Y(-17)); ctx.quadraticCurveTo(X(-5), Y(-22), X(-9 + sw), Y(-23)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(X(-1), Y(-17)); ctx.quadraticCurveTo(X(0), Y(-22), X(-3 + sw), Y(-24)); ctx.stroke();
  }
  if (look.eyepatch) {
    // WHITE EYEPATCH over his eye (the one facing us), strap running round the back of the head
    const ec = opts.tint && opts.tint !== '#ffffff' ? shade(opts.tint, 0.4) : sketch ? main : (look.eyepatchColor || '#f2f2f2');
    ctx.strokeStyle = ec; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(head.x - f * 11, head.y - 7); ctx.lineTo(head.x + f * 9, head.y - 1); ctx.stroke();   // strap
    ctx.fillStyle = ec;
    ctx.beginPath(); ctx.ellipse(head.x + f * 6, head.y - 1, 5, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    if (!sketch && !opts.tint && !look.beard) {          // angry brow over the other side (not on Captain Heel)
      ctx.strokeStyle = look.detail || shade(fig.color, 0.55); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(head.x + f * 1, head.y - 8); ctx.lineTo(head.x + f * 11, head.y - 5); ctx.stroke();
    }
  }
  // SKULL (Aiden): the face details on his skull profile (see drawSkullProfile - the eye on our side is under the eyepatch)
  if (look.skeleton && !opts.tint) {
    if (!look.beard) {                                   // cheekbone line
      ctx.strokeStyle = look.detail; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(head.x - f * 2, head.y + 2, 9, f > 0 ? 0.4 : Math.PI - 1.1, f > 0 ? 1.1 : Math.PI - 0.4); ctx.stroke();
    } else {
      // CAPTAIN HEEL: proper SKULL cheekbones - a sunken hollow tucked in UNDER a sharp cheekbone ridge (high up on
      // the face, well clear of the beard), and a hollow at the temple behind the eye
      // (on his side-profile skull: the CHEEKBONE arch runs from under the eye socket back to the ear hole, with the
      //  sunken cheek under it, between it and the jaw - behind the teeth)
      const X = dx => head.x + f * dx, Y = dy => head.y + dy;
      const boneC = sketch ? PAPER : (look.body || '#e8e2cf');
      ctx.fillStyle = sketch ? 'rgba(0,0,0,0.12)' : 'rgba(40,30,20,0.24)';
      ctx.beginPath(); ctx.moveTo(X(8), Y(3.4)); ctx.lineTo(X(-1.5), Y(5)); ctx.lineTo(X(-0.8), Y(8.4)); ctx.lineTo(X(5.2), Y(8.4)); ctx.closePath(); ctx.fill();   // the sunken cheek
      ctx.strokeStyle = sketch ? main : shade(boneC, 0.62); ctx.lineWidth = 1.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(X(9), Y(2.4)); ctx.quadraticCurveTo(X(3), Y(4.4), X(-1.5), Y(3.6)); ctx.stroke();   // the cheekbone (zygomatic) arch
      ctx.fillStyle = sketch ? 'rgba(0,0,0,0.1)' : 'rgba(40,30,20,0.16)';
      ctx.beginPath(); ctx.ellipse(X(0.5), Y(-3), 3, 3.6, 0, 0, Math.PI * 2); ctx.fill();   // temple hollow, behind the eye
    }
  }
  // BLACK BEARD (Aiden): a big bushy beard off his jaw, a moustache over the teeth, and two braids with red ties
  if (look.beard) {
    const bc = opts.tint || (sketch ? main : look.beard), sway = Math.sin(time * 3) * 1.2;
    ctx.fillStyle = bc;
    // the FULL beard: from under the ear, down the whole jaw to a point, up over the chin - and a moustache over the teeth
    ctx.beginPath();
    ctx.moveTo(head.x - f * 9, head.y + 1);                                         // from under the ear...
    ctx.quadraticCurveTo(head.x - f * 10, head.y + 16, head.x - f * 2 + sway, head.y + 25);   // ...down the jaw...
    ctx.lineTo(head.x + f * 5 + sway, head.y + 29);                                 // ...the point of the beard...
    ctx.quadraticCurveTo(head.x + f * 15, head.y + 18, head.x + f * 13.5, head.y + 7);    // ...up to the chin
    ctx.lineTo(head.x + f * 2, head.y + 10);
    ctx.closePath(); ctx.fill();
    // the MOUSTACHE: thick under the nose, sweeping out both ways and DROOPING down at the ends, where it runs
    // straight into the beard - one piece with it
    const mx = head.x + f * 9.5, my = head.y + 5.6, M = (dx, dy) => [mx + f * dx, my + dy];
    ctx.beginPath();
    ctx.moveTo(...M(0, -1.3));                                                       // under the nose
    ctx.quadraticCurveTo(...M(3.6, -1.6), ...M(5.2, 0.8));                           // front half, sweeping forward...
    ctx.quadraticCurveTo(...M(6.4, 3.4), ...M(5.6, 7));                              // ...and drooping DOWN into the beard
    ctx.lineTo(...M(3.4, 6.6));
    ctx.quadraticCurveTo(...M(3.2, 3), ...M(0, 2.4));                                // underside back to the middle
    ctx.quadraticCurveTo(...M(-4.2, 3.2), ...M(-6.6, 6.4));                          // back half, drooping down across the cheek...
    ctx.lineTo(...M(-8.4, 5.6));
    ctx.quadraticCurveTo(...M(-7.6, 0.6), ...M(-4.6, -0.6));                         // ...into the beard
    ctx.quadraticCurveTo(...M(-2.2, -1.6), ...M(0, -1.3));
    ctx.closePath(); ctx.fill();
    if (!opts.tint && !sketch) {                                                    // a little sheen along it
      ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 0.8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(...M(-5, 0.4)); ctx.quadraticCurveTo(...M(0, -0.6), ...M(5, 0.6)); ctx.stroke();
    }
    ctx.strokeStyle = bc; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (const [ox, len] of [[-1, 12], [7, 10]]) {                                  // two braids hanging off it
      const bx = head.x + f * ox + sway, by = head.y + 25;
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + sway * 0.6, by + len); ctx.stroke();
      if (!opts.tint && !sketch) { ctx.fillStyle = '#c0392b'; ctx.fillRect(bx + sway * 0.6 - 2, by + len * 0.55, 4, 3); ctx.fillStyle = bc; }
    }
  }
  // PIRATE HAT (Aiden) - like the classic costume tricorne: a RED BANDANA tied round his skull (knot + two long tails
  // hanging off the back), and over it a big black tricorne - a tall rounded crown, the wide brim swooping up at both
  // tips, gold piping all the way round, and a big white SKULL over CROSSED CUTLASSES on the front.
  if (look.pirateHat) {
    const HT = look.hat || {}, hc = opts.tint || (sketch ? main : HT.main || '#141215'), red = opts.tint || (sketch ? main : '#d0202a');
    const sway = Math.sin(time * 4) * 1.5, X = dx => head.x + dx, Y = dy => head.y + dy;
    // the bandana: a band across the forehead, knotted at the back, two tails flapping down behind
    ctx.fillStyle = red;
    ctx.beginPath(); ctx.moveTo(X(-13), Y(-9)); ctx.quadraticCurveTo(X(0), Y(-12), X(13), Y(-9));
    ctx.lineTo(X(13), Y(-3)); ctx.quadraticCurveTo(X(0), Y(-6), X(-13), Y(-3)); ctx.closePath(); ctx.fill();
    const kx = head.x - f * 12, ky = head.y - 5;
    ctx.beginPath(); ctx.arc(kx, ky, 3.2, 0, Math.PI * 2); ctx.fill();                                               // the knot
    for (const [w, len, off] of [[4.5, 20, 0], [3.5, 15, 4]]) {                                                      // the tails
      ctx.beginPath(); ctx.moveTo(kx - f * off * 0.3, ky);
      ctx.quadraticCurveTo(kx - f * (6 + off), ky + len * 0.5, kx - f * (4 + off) + sway, ky + len);
      ctx.lineTo(kx - f * (4 + off) + w * -f + sway, ky + len - 2);
      ctx.quadraticCurveTo(kx - f * (2 + off), ky + len * 0.45, kx + f * 2, ky + 1); ctx.closePath(); ctx.fill();
    }
    if (!opts.tint && !sketch) { ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(X(-11), Y(-9), 22, 1.5); }   // satin sheen
    // the tricorne: slimmer, with the sides CURVING IN - from each upturned tip the edge sweeps in toward the middle
    // before rising into the rounded crown (a waisted, swept shape rather than a big dome)
    const hatPath = (k = 1, dy = 0) => {                            // (k < 1 = the slightly smaller inner fold)
      ctx.beginPath();
      ctx.moveTo(X(-22 * k), Y(-17 + dy));                                                  // left tip, flicked up
      ctx.bezierCurveTo(X(-13 * k), Y(-17 + dy), X(-13 * k), Y(-33 * k + dy), X(0), Y(-33 * k + dy));   // in, then up: concave side
      ctx.bezierCurveTo(X(13 * k), Y(-33 * k + dy), X(13 * k), Y(-17 + dy), X(22 * k), Y(-17 + dy));     // ...and down to the right tip
      ctx.quadraticCurveTo(X(11 * k), Y(-8 + dy), X(0), Y(-9 + dy));                        // the front brim dipping in the middle
      ctx.quadraticCurveTo(X(-11 * k), Y(-8 + dy), X(-22 * k), Y(-17 + dy));
      ctx.closePath();
    };
    ctx.save(); ctx.translate(0, 4);                                // (the hat sits a little LOWER on his skull - snug over the bandana)
    ctx.fillStyle = hc; hatPath(); ctx.fill();
    if (sketch && !opts.tint) { ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.stroke(); }
    if (!opts.tint && !sketch) {
      ctx.fillStyle = HT.fold || '#211d22'; hatPath(0.86, 1); ctx.fill();       // the turned-up front fold, a shade lighter
      ctx.strokeStyle = HT.pipe || '#c9a443'; ctx.lineWidth = 1.3; hatPath(); ctx.stroke();   // GOLD PIPING round the whole edge (alt: black)
      // the classic SKULL AND CROSSBONES (a touch smaller to suit the slimmer hat)
      ctx.save(); ctx.translate(head.x, head.y - 22); ctx.scale(0.8, 0.8); ctx.translate(-head.x, -(head.y - 22));
      const sx = head.x, sy = head.y - 22, bone = HT.emblem || '#f2efe6';
      ctx.strokeStyle = bone; ctx.fillStyle = bone; ctx.lineCap = 'round';
      for (const s of [1, -1]) {                                    // two bones crossed in an X behind the skull, knobbly ends
        const x0 = sx - s * 11, y0 = sy + 10, x1 = sx + s * 11, y1 = sy - 6;
        ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
        const ang = Math.atan2(y1 - y0, x1 - x0), px = -Math.sin(ang) * 1.6, py = Math.cos(ang) * 1.6;
        for (const [ex, ey] of [[x0, y0], [x1, y1]]) {               // each end: two little knobs side by side
          ctx.beginPath(); ctx.arc(ex + px, ey + py, 1.9, 0, Math.PI * 2); ctx.arc(ex - px, ey - py, 1.9, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.beginPath(); ctx.arc(sx, sy - 1, 5, 0, Math.PI * 2); ctx.fill();       // the skull
      ctx.fillRect(sx - 3, sy + 2, 6, 3.6);                                       // its jaw
      ctx.fillStyle = hc;
      ctx.beginPath(); ctx.arc(sx - 1.9, sy - 1.2, 1.45, 0, Math.PI * 2); ctx.arc(sx + 1.9, sy - 1.2, 1.45, 0, Math.PI * 2); ctx.fill();   // eye sockets
      ctx.beginPath(); ctx.moveTo(sx, sy + 0.6); ctx.lineTo(sx - 0.8, sy + 2); ctx.lineTo(sx + 0.8, sy + 2); ctx.closePath(); ctx.fill();   // nose
      ctx.strokeStyle = hc; ctx.lineWidth = 0.7; ctx.lineCap = 'butt';
      for (const dx of [-1.5, 0, 1.5]) { ctx.beginPath(); ctx.moveTo(sx + dx, sy + 2.6); ctx.lineTo(sx + dx, sy + 5.4); ctx.stroke(); }   // the 3 TEETH lines
      ctx.restore();
    }
    ctx.restore();                                                  // (end of the lowered hat)
  }
  // COLTEN: brown hair spiked up only at the forehead (a short cap of hair, spikes at the front)
  if (look.foreSpikes) {
    const hc = opts.tint || (sketch ? main : look.foreSpikes);
    ctx.fillStyle = hc;
    ctx.beginPath(); ctx.arc(head.x - f * 1, head.y - 2, 12.5, Math.PI * 1.05, Math.PI * 1.95); ctx.closePath(); ctx.fill();   // hair cap
    const spikes = [[0.15, 9, 0.35], [0.45, 12, 0.15], [0.75, 10, -0.05]];    // [how far forward on the head, length, lean]
    for (const [k, len, tilt] of spikes) {
      const ang = -Math.PI / 2 + f * (0.25 + k * 1.0);                     // around the front-top of the head
      const bx = head.x + Math.cos(ang) * 11, by = head.y + Math.sin(ang) * 11;
      const dir = ang - f * tilt;
      ctx.beginPath();
      ctx.moveTo(bx + Math.cos(ang + Math.PI / 2) * 4, by + Math.sin(ang + Math.PI / 2) * 4);
      ctx.lineTo(bx + Math.cos(dir) * len, by + Math.sin(dir) * len);
      ctx.lineTo(bx - Math.cos(ang + Math.PI / 2) * 4, by - Math.sin(ang + Math.PI / 2) * 4);
      ctx.closePath(); ctx.fill();
    }
  }
  if (look.flameHair) drawFlameHair(head, f, opts, main, fig);   // SEVON: swept-back ginger hair, orange tips
  if (look.ranger) drawRangerSuit(hip, shoulder, head, pz, f, opts, look);
  if (look.hunter) drawHunterGear(hip, shoulder, head, pz, f, opts, fig);
  if (look.roshi && !opts.tint) drawRoshiClothes(hip, shoulder, pz, f, look.roshiMax);   // THE OLD MAN's tunic + baggy pants
  if (look.flameKing && !opts.tint) (look.fkRonin ? drawRoninSuit : drawFkSuit)(hip, shoulder, pz, f, look);      // FLAME KING's suit, belt and boots
  if (look.astartes) drawAstartesArmor(hip, shoulder, head, pz, f, opts, look.astartes);   // COLTEN: Salamanders power armour
  if (look.knight) drawKnightArmor(hip, shoulder, head, pz, f, opts, look.knight);   // COLTEN: plate armor, tabard and great helm   // SEVON's alt: the BLUE RANGER - helmet, chest diamonds, belt, boots
  // COLTEN: rectangle reading glasses
  if (look.flameKing && !opts.tint) { if (look.fkRonin) drawRoninHead(head, f, look); else drawFlameKingFire(head, shoulder, f, fig, 'front'); }   // FLAME KING: the fire mask
  if (look.roshi && !opts.tint) drawRoshiGear(head, shoulder, hip, f, look.roshiMax);      // THE OLD MAN
  if (look.astartesHelm) drawAstartesHelm(head, f, astartesTint(look.astartes || {}, opts.tint));   // COLTEN (helmed skins): the ASTARTES HELM
  if (look.glasses && !opts.tint) {
    ctx.strokeStyle = sketch ? main : '#141414'; ctx.lineWidth = 1.8;
    ctx.strokeRect(head.x + f * 2 - (f > 0 ? 0 : 10), head.y - 4, 10, 5.5);                        // lens frame
    ctx.fillStyle = 'rgba(210,235,255,0.35)'; ctx.fillRect(head.x + f * 2 - (f > 0 ? 0 : 10), head.y - 4, 10, 5.5);
    ctx.beginPath(); ctx.moveTo(head.x + f * 2, head.y - 2.5); ctx.lineTo(head.x - f * 10, head.y - 3.5); ctx.stroke();   // arm back to the ear
  }
  if (opts.eye && !look.hunter && !look.slayer) {                                         // glowing eye when powered up
    ctx.fillStyle = opts.eye;
    ctx.fillRect(head.x + (f > 0 ? 2 : -9), head.y - 3, 7, 4);
  }

  if (S && S.depth >= -8) drawScythe3D(S, opts.tint);    // scythe is in front of his body

  if (look.hellcat) drawHellcatHead(head, f, opts, look);
                 // HAILIE: the hood and the gold mask
  // Near arm last, so the gripping hand sits on top of the shaft
  ctx.lineWidth = ARM_W;
  ctx.strokeStyle = main;
  const edgedIk = (root, tgt, l1, l2) => {                    // gripping arm, with the dark edge too
    if (EDGE) { ctx.strokeStyle = EDGE; ctx.lineWidth = ARM_W + 3; ikArm(root, tgt, l1, l2); }
    ctx.strokeStyle = main; ctx.lineWidth = ARM_W; ikArm(root, tgt, l1, l2);
  };
  if (four) {                                                 // near LOWER arm (under the upper one)
    if (lowGrip) edgedIk(lowSh, { x: grip.x, y: grip.y + 24 }, 15, 14);
    else if (MUS) muscleLimb(lowSh, armC, AL - 1, AL2 - 1, f, ARM_W - 1, main, EDGE);
    else limb(lowSh, armC, 15, 14, f);
  }
  if (MUS && !grip && !(S && S.hands === 2)) {                // big round shoulder, then the arm over it
    ctx.fillStyle = EDGE || main; ctx.beginPath(); ctx.arc(shoulder.x + f * 2, shoulder.y + 3, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = main; ctx.beginPath(); ctx.arc(shoulder.x + f * 2, shoulder.y + 3, 7.5, 0, Math.PI * 2); ctx.fill();
  }
  if (JF) { ctx.strokeStyle = JF.jacket; ctx.lineWidth = LW + 1; }
  if (look.oneArm && f < 0) { /* (facing left: the near side is his missing arm - see the far arm) */ }
  else if (grip) { if (MUS) edgedIk(shoulder, grip); else ikArm(shoulder, grip); }
  else if (S && S.hands === 2) ikArm(shoulder, S.g);
  else if ((look.bolter || fig.rifle) && (fig.rifle ?? fig.transformed) && !fig.noScythe && sniperFore && !opts.tint) ikArm(shoulder, sniperFore);   // COLTEN, SNIPER MODE: both hands on the rifle
  else if (MUS) muscleLimb(shoulder, pz.armA, AL, AL2, f, ARM_W, main, EDGE);
  else limb(shoulder, pz.armA, 16, 15, f);
  if (look.jrFit && fig.jrBlade && !grip) drawJrBlade(shoulder, pz, f, opts, main);   // LANCE JR: his sword, out for his sword strikes
  if (JF) { jrHand(shoulder, pz.armA, f, grip, main); ctx.strokeStyle = main; ctx.lineWidth = LW; }
  if (look.hunter && !grip) { drawHunterDelt(shoulder, pz.armA, f, main, EDGE); drawHunterBracer(shoulder, pz.armA, f, opts); }   // (the near arm's delt + bracer, on top of it)
  if (look.roshi && !look.roshiMax && !grip && !opts.tint) drawRoshiSleeve(shoulder, pz.armA, f, false);
  if (look.astartes) drawAstartesPauldron(shoulder, f, astartesTint(look.astartes, opts.tint));   // COLTEN: the pauldron, OVER his near arm
  if (look.flameKing && !grip && !opts.tint) (look.fkRonin ? drawRoninArm : drawFkArm)(shoulder, pz.armA, f, false, look);
  if ((look.hellcat || look.kunaiHand) && !grip) {               // HAILIE (or Colten, holding hers): her kunai, always in her front hand - in a REVERSE GRIP:
    const H = swordHold(shoulder, pz, f), ux = H.ux, uy = H.uy;     //  the blade comes out the bottom of her fist and lies back along her
    let px = -uy, py = ux; if (-px * f + py < 0) { px = -px; py = -py; }   // (picked against a FIXED back-and-down direction: it never flips between grips as the arm swings)   //  forearm (pointing down / back), the ring
    let dx = px * 0.75 - ux * 0.65, dy = py * 0.75 - uy * 0.65; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;   //  poking out over her thumb
    drawKunaiShape(H.hand.x + dx * 4, H.hand.y + dy * 4, Math.atan2(dy, dx), 1.1, opts.tint);
    ctx.fillStyle = opts.tint || main; ctx.beginPath(); ctx.arc(H.hand.x, H.hand.y, 3.6, 0, Math.PI * 2); ctx.fill();   // (her fist closed round the grip)
  }
  if (look.greatsword && !grip && !fig.noScythe && !(fig.sheathed && look.katana) && !fig.rifle && !(look.bolter && (fig.rifle ?? fig.transformed))) (look.katana ? drawKatana : look.powerSword ? (sh, pz2, f2, o2) => drawPowerSword(sh, pz2, f2, { ...o2, psStore: fig.psStore || 0 }) : look.chainsword ? (fig.colMelee === 'axe' ? drawPowerAxe : drawChainsword) : drawGreatsword)(shoulder, pz, f, opts);   // the greatsword (Sevon: katana), in his front hand
  if (look.katana && look.greatsword && !grip && !fig.noScythe && !fig.sheathed && !fig.rifle && !look.ranger) katanaFist(swordHold(shoulder, pz, f).hand, main, ARM_W);   // SEVON: his fist closed OVER the grip (the hilt was drawn on top of his hand)
  if (look.powerFist && !fig.noScythe && !fig.rifle) drawPowerFist(shoulder, pz.armA, f, opts, look.astartes, grip, fig.fistHotA);   // COLTEN: the POWER FIST (sniper mode: both hands are on the rifle)
  if (look.sledge && !grip) drawSledge(shoulder, pz, f, opts, look);      // HUNTER: the sledgehammer
  if (look.auraArmor && fig.transformed && !opts.tint && !sketch) drawAuraArmor(hip, shoulder, head, f);
  if (look.ranger && !opts.tint) drawRangerGloves(shoulder, pz, f, look);
  if (look.knight && !opts.tint) { const h = swordHold(shoulder, pz, f).hand; ctx.fillStyle = sketch ? main : look.knight.dark; ctx.beginPath(); ctx.arc(h.x, h.y, 5, 0, Math.PI * 2); ctx.fill(); }   // (his gauntlet)   // (white gloves, over his hands on the hilt)
  ctx.restore();
}
// HUNTER'S SLEDGEHAMMER: a long wooden handle (taped grip) and a big steel head with a gold band - held in his front hand,
// angle from the pose's "sw" (like the greatsword)
function drawSledge(shoulder, pz, f, opts, look) {
  const { hand, ux, uy } = swordHold(shoulder, pz, f);
  const nx = -uy, ny = ux, P = (al, ac) => ({ x: hand.x + ux * al + nx * ac, y: hand.y + uy * al + ny * ac });
  ctx.save(); ctx.lineCap = 'round';
  const a = P(-30, 0), b = P(66, 0);
  ctx.strokeStyle = opts.tint || (sketch ? '#333' : '#6b4a2a'); ctx.lineWidth = 6 + (opts.outline || 0);
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  if (!opts.tint && !sketch) { ctx.strokeStyle = '#1e1e22'; ctx.lineWidth = 6.5; const g0 = P(-30, 0), g1 = P(-6, 0); ctx.beginPath(); ctx.moveTo(g0.x, g0.y); ctx.lineTo(g1.x, g1.y); ctx.stroke(); }   // taped grip
  const head = [P(58, -24), P(86, -24), P(86, 24), P(58, 24)];                 // the steel head, across the handle's end
  ctx.fillStyle = opts.tint || (sketch ? PAPER : '#7c838e');
  ctx.beginPath(); head.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); ctx.closePath(); ctx.fill();
  if (!opts.tint) {
    ctx.strokeStyle = sketch ? '#222' : '#2c3036'; ctx.lineWidth = 2; ctx.stroke();
    if (!sketch) {
      ctx.fillStyle = '#a7aeb8'; const hl = [P(60, -22), P(84, -22), P(84, -14), P(60, -14)]; ctx.beginPath(); hl.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); ctx.closePath(); ctx.fill();   // shine
      ctx.strokeStyle = '#e0b030'; ctx.lineWidth = 4; const g0 = P(72, -24), g1 = P(72, 24); ctx.beginPath(); ctx.moveTo(g0.x, g0.y); ctx.lineTo(g1.x, g1.y); ctx.stroke();   // gold band
    }
  }
  ctx.restore();
}
// HUNTER'S GEAR: a big gold championship belt (centre plate, side plates, a ruby), gold bracers on
// both forearms, plain white gi pants and black boots with gold laces. Transformed: glowing orange veins.
function drawHunterGear(hip, shoulder, head, pz, f, opts, fig) {
  if (opts.tint) return;
  const GOLD = sketch ? '#ffffff' : '#e0b030', GOLD_D = sketch ? '#222' : '#9a7414';
  const ux = (shoulder.x - hip.x) / TORSO, uy = (shoulder.y - hip.y) / TORSO, nx = -uy, ny = ux;
  ctx.save(); ctx.lineCap = 'round';
  // trousers + boots (over the legs)
  const leg = L => { const [th, bend] = L; const mid = { x: hip.x + Math.sin(th) * LEG_UP * f, y: hip.y + Math.cos(th) * LEG_UP };
    const a2 = th - bend; return { mid, end: { x: mid.x + Math.sin(a2) * LEG_LOW * f, y: mid.y + Math.cos(a2) * LEG_LOW } }; };
  for (const L of [pz.legB, pz.legA]) {
    const g = leg(L);
    // WHITE GI PANTS: loose and baggy, a soft shade down the back of each leg, tucked into the boots
    ctx.strokeStyle = sketch ? '#ffffff' : '#f2efe6'; ctx.lineWidth = 13;
    ctx.beginPath(); ctx.moveTo(hip.x, hip.y); ctx.lineTo(g.mid.x, g.mid.y); ctx.lineTo(lerp(g.mid.x, g.end.x, 0.62), lerp(g.mid.y, g.end.y, 0.62)); ctx.stroke();
    if (!sketch) {
      ctx.strokeStyle = 'rgba(120,110,95,0.35)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(hip.x - f * 3, hip.y + 2); ctx.lineTo(g.mid.x - f * 4, g.mid.y); ctx.lineTo(lerp(g.mid.x, g.end.x, 0.58) - f * 4, lerp(g.mid.y, g.end.y, 0.58)); ctx.stroke();
      const cuff = { x: lerp(g.mid.x, g.end.x, 0.6), y: lerp(g.mid.y, g.end.y, 0.6) };   // the baggy cuff spilling over the boot top
      ctx.fillStyle = '#f2efe6'; ctx.beginPath(); ctx.ellipse(cuff.x, cuff.y, 8, 5, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = sketch ? '#222' : '#121214'; ctx.lineWidth = 10;                  // boot
    ctx.beginPath(); ctx.moveTo(lerp(g.mid.x, g.end.x, 0.6), lerp(g.mid.y, g.end.y, 0.6)); ctx.lineTo(g.end.x, g.end.y); ctx.stroke();
    if (!sketch) { ctx.strokeStyle = GOLD; ctx.lineWidth = 1.4; const k = lerp(g.mid.y, g.end.y, 0.75); ctx.beginPath(); ctx.moveTo(lerp(g.mid.x, g.end.x, 0.75) - 4, k); ctx.lineTo(lerp(g.mid.x, g.end.x, 0.75) + 4, k); ctx.stroke(); }
  }
  // the championship belt: a gold band round his waist, a big plate in front with a blue jewel
  const bx = hip.x + ux * 4, by = hip.y + uy * 4;
  ctx.strokeStyle = GOLD; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(bx - nx * 9, by - ny * 9); ctx.lineTo(bx + nx * 9, by + ny * 9); ctx.stroke();
  const px = bx + f * 4, py = by;                                 // a wrestling CHAMPIONSHIP plate: big centre plate, side plates, a ruby
  ctx.fillStyle = GOLD;
  for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(px + sd * 9, py, 4, 4.5, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.beginPath(); ctx.ellipse(px, py, 10, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = GOLD_D; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(px, py, 7, 5.4, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = sketch ? '#222' : '#d8261e'; ctx.beginPath(); ctx.ellipse(px, py, 3.2, 2.8, 0, 0, Math.PI * 2); ctx.fill();
  if (!sketch) { ctx.fillStyle = '#ffc0b8'; ctx.beginPath(); ctx.arc(px - 1, py - 1, 1, 0, Math.PI * 2); ctx.fill(); }
  // TRANSFORMED: glowing orange veins up his chest (no eyes)
  const lv = fig && (fig.transformed || fig.hForm) ? 2 : 0;
  if (lv > 0 && !sketch) {
    ctx.strokeStyle = fig.hForm ? HUNTER_FORMS[fig.hForm].aura : HUNTER_SIZE.color; ctx.globalAlpha = 0.35 + 0.2 * lv + 0.15 * Math.sin(time * 12); ctx.lineWidth = 1.4;
    for (const s2 of [-1, 1]) { const c0 = { x: hip.x + ux * 10 + nx * s2 * 4, y: hip.y + uy * 10 + ny * s2 * 4 }, c1 = { x: shoulder.x - ux * 4 + nx * s2 * 6, y: shoulder.y - uy * 4 + ny * s2 * 6 };
      ctx.beginPath(); ctx.moveTo(c0.x, c0.y); ctx.lineTo((c0.x + c1.x) / 2 + nx * s2 * 3, (c0.y + c1.y) / 2 + ny * s2 * 3); ctx.lineTo(c1.x, c1.y); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
// HUNTER'S GOLD BRACERS: drawn straight after each arm, so each one sits on top of its own arm
// HUNTER's big round DELT: a muscle cap sitting on the top of the upper arm - it points wherever the arm does
function drawHunterDelt(shoulder, A, f, color, edge) {
  const th = A[0], dx = Math.sin(th) * f, dy = Math.cos(th);
  const cx = shoulder.x + dx * 6, cy = shoulder.y + dy * 6, rot = Math.atan2(dy, dx);
  ctx.save(); ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(cx, cy, 12, 10, rot, 0, Math.PI * 2); ctx.fill();
  if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(cx, cy, 12, 10, rot, -Math.PI * 0.15, Math.PI * 0.95); ctx.stroke(); }
  ctx.restore();
}
function drawHunterBracer(shoulder, A, f, opts) {
  if (opts.tint) return;
  const GOLD = sketch ? '#ffffff' : '#e0b030', GOLD_D = sketch ? '#222' : '#9a7414';
  const AL = sketch ? 16 : 19, AL2 = sketch ? 15 : 17;
  const [th, bend] = A, mid = { x: shoulder.x + Math.sin(th) * AL * f, y: shoulder.y + Math.cos(th) * AL };
  const a2 = th - bend, h1 = { x: mid.x + Math.sin(a2) * AL2 * 0.3 * f, y: mid.y + Math.cos(a2) * AL2 * 0.3 }, h2 = { x: mid.x + Math.sin(a2) * AL2 * 0.9 * f, y: mid.y + Math.cos(a2) * AL2 * 0.9 };
  ctx.save(); ctx.lineCap = 'round';
  ctx.strokeStyle = GOLD_D; ctx.lineWidth = 13; ctx.beginPath(); ctx.moveTo(h1.x, h1.y); ctx.lineTo(h2.x, h2.y); ctx.stroke();   // big, chunky GOLD BRACERS
  ctx.strokeStyle = GOLD; ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(h1.x, h1.y); ctx.lineTo(h2.x, h2.y); ctx.stroke();
  if (!sketch) {
    ctx.strokeStyle = '#fff0a8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(lerp(h1.x, h2.x, 0.1), lerp(h1.y, h2.y, 0.1) - 3); ctx.lineTo(lerp(h1.x, h2.x, 0.9), lerp(h1.y, h2.y, 0.9) - 3); ctx.stroke();   // shine
    ctx.strokeStyle = GOLD_D; ctx.lineWidth = 1.4;
    for (const u of [0.15, 0.85]) { const q = { x: lerp(h1.x, h2.x, u), y: lerp(h1.y, h2.y, u) }; ctx.beginPath(); ctx.arc(q.x, q.y, 4.5, 0, Math.PI * 2); ctx.stroke(); }   // rims
  }
  ctx.restore();
}
// THE RANGER SUIT (Sevon's BLUE RANGER skin - and the whole team in his Megazord's cockpit, each in their own colour): the
// suit in the body colour with a white chest band of diamonds and white shoulder flashes, a silver belt with the gold
// morpher buckle, white boots and gloves with coloured cuffs - and the helmet: a dome in the suit colour with a raised crest
// ridge, the black visor trimmed in silver, the vented silver mouth plate and the ear pieces.
function drawRangerSuit(hip, shoulder, head, pz, f, opts, look = {}) {
  if (opts.tint) return;
  const C = look.body || '#1f55d6', Cd = shade(C, 0.7), Cl = sketch ? '#ffffff' : (() => { const n = parseInt(C.slice(1), 16), L = v => Math.round(v + (255 - v) * 0.35).toString(16).padStart(2, '0'); return '#' + L(n >> 16) + L((n >> 8) & 255) + L(n & 255); })();   // (Cl: lifted toward white for the highlight)
  const W = sketch ? '#ffffff' : look.rangerTrim || '#f6f6f6', SIL = sketch ? '#ffffff' : '#c8ccd4', INKC = sketch ? INK : '#0d0d10';
  const ux = (shoulder.x - hip.x) / TORSO, uy = (shoulder.y - hip.y) / TORSO, nx = -uy, ny = ux;
  const at = (u, n) => ({ x: hip.x + ux * u + nx * n, y: hip.y + uy * u + ny * n });
  // the white CHEST BAND, edged - with the diamonds cut into it
  { const a = at(19.5, -6.5), b = at(19.5, 6.5), c = at(14.5, 6.5), d = at(14.5, -6.5);
    ctx.fillStyle = W; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.fill();
    if (!sketch) { ctx.strokeStyle = Cd; ctx.lineWidth = 0.9; ctx.stroke(); } }
  ctx.fillStyle = sketch ? INK : C;
  for (let k = -1; k <= 1; k++) {
    const c = at(17, k * 4.2), d = 1.9;
    ctx.beginPath(); ctx.moveTo(c.x + ux * d, c.y + uy * d); ctx.lineTo(c.x + nx * d, c.y + ny * d); ctx.lineTo(c.x - ux * d, c.y - uy * d); ctx.lineTo(c.x - nx * d, c.y - ny * d); ctx.closePath(); ctx.fill();
  }
  // a white flash at the shoulder
  { const s0 = at(21.5, -4), s1 = at(21.5, 4); ctx.strokeStyle = W; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(s0.x, s0.y); ctx.lineTo(s1.x, s1.y); ctx.stroke(); }
  // the silver BELT and the gold MORPHER buckle (a red centre)
  ctx.strokeStyle = SIL; ctx.lineWidth = 4; ctx.lineCap = 'butt';
  const bx = hip.x + ux * 3, by = hip.y + uy * 3;
  ctx.beginPath(); ctx.moveTo(bx - nx * 6.5, by - ny * 6.5); ctx.lineTo(bx + nx * 6.5, by + ny * 6.5); ctx.stroke();
  ctx.fillStyle = sketch ? '#ffffff' : '#f2c84b'; ctx.fillRect(bx + f * 2 - 3.5, by - 3.5, 7, 7);
  if (!sketch) { ctx.fillStyle = '#d8262c'; ctx.fillRect(bx + f * 2 - 1.5, by - 1.5, 3, 3); ctx.strokeStyle = '#8a6a10'; ctx.lineWidth = 0.8; ctx.strokeRect(bx + f * 2 - 3.5, by - 3.5, 7, 7); }
  // white BOOTS with a coloured cuff
  const foot = leg => { const [th, bend] = leg; const mid = { x: hip.x + Math.sin(th) * LEG_UP * f, y: hip.y + Math.cos(th) * LEG_UP };
    const a2 = th - bend; return { mid, end: { x: mid.x + Math.sin(a2) * LEG_LOW * f, y: mid.y + Math.cos(a2) * LEG_LOW } }; };
  ctx.lineCap = 'round';
  for (const leg of [pz.legB, pz.legA]) {
    const L = foot(leg), k0 = 0.5;
    ctx.strokeStyle = W; ctx.lineWidth = sketch ? 7 : 9; ctx.beginPath(); ctx.moveTo(lerp(L.mid.x, L.end.x, k0), lerp(L.mid.y, L.end.y, k0)); ctx.lineTo(L.end.x, L.end.y); ctx.stroke();
    if (!sketch) { ctx.strokeStyle = Cd; ctx.lineWidth = 9.5; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(lerp(L.mid.x, L.end.x, k0), lerp(L.mid.y, L.end.y, k0)); ctx.lineTo(lerp(L.mid.x, L.end.x, k0 + 0.08), lerp(L.mid.y, L.end.y, k0 + 0.08)); ctx.stroke(); ctx.lineCap = 'round'; }
  }
  // THE HELMET: the dome in the suit colour (lit from above, shaded under the jaw)...
  if (sketch) ctx.fillStyle = '#ffffff';
  else { const g = ctx.createRadialGradient(head.x - f * 3, head.y - 6, 2, head.x, head.y, 14.5); g.addColorStop(0, Cl); g.addColorStop(0.6, C); g.addColorStop(1, Cd); ctx.fillStyle = g; }
  ctx.beginPath(); ctx.arc(head.x, head.y, 13.5, 0, Math.PI * 2); ctx.fill();
  if (sketch) { ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke(); }
  const X = dx => head.x + f * dx, Y = dy => head.y + dy;
  // ...the raised CREST RIDGE over the top, with the white stripe down it...
  ctx.fillStyle = sketch ? '#ffffff' : Cd; ctx.beginPath(); ctx.moveTo(X(-3), Y(-14.5)); ctx.lineTo(X(3), Y(-14.5)); ctx.lineTo(X(4), Y(-6)); ctx.lineTo(X(-2), Y(-6)); ctx.closePath(); ctx.fill();
  ctx.fillStyle = W; ctx.fillRect(X(f > 0 ? -1 : -1) - 0.5, Y(-14), 2.4, 7.5);
  // ...the EAR PIECE on the side...
  ctx.fillStyle = SIL; ctx.beginPath(); ctx.arc(X(-4), Y(1), 3.2, 0, Math.PI * 2); ctx.fill();
  if (!sketch) { ctx.fillStyle = Cd; ctx.beginPath(); ctx.arc(X(-4), Y(1), 1.5, 0, Math.PI * 2); ctx.fill(); }
  // ...the black VISOR (dipping to a point in the middle), trimmed in silver...
  ctx.beginPath(); ctx.moveTo(X(-1), Y(-7)); ctx.lineTo(X(12), Y(-7)); ctx.lineTo(X(13.5), Y(-1)); ctx.lineTo(X(9), Y(2)); ctx.lineTo(X(6), Y(-2)); ctx.lineTo(X(2), Y(1)); ctx.closePath();
  ctx.fillStyle = INKC; ctx.fill(); ctx.strokeStyle = SIL; ctx.lineWidth = 1.1; ctx.stroke();
  if (!sketch) { ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillRect(X(f > 0 ? 3 : -8), Y(-6), 5, 1.3); ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(X(f > 0 ? 8 : -10), Y(-5), 2, 1); }   // glints
  // ...and the silver MOUTH PLATE with its vents
  ctx.fillStyle = SIL; ctx.beginPath(); ctx.moveTo(X(5), Y(4)); ctx.lineTo(X(12.5), Y(3)); ctx.lineTo(X(11), Y(9.5)); ctx.lineTo(X(6), Y(10)); ctx.closePath(); ctx.fill();
  if (!sketch) { ctx.strokeStyle = '#7a808c'; ctx.lineWidth = 0.7; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(X(7), Y(5.5 + k * 1.4)); ctx.lineTo(X(11), Y(5 + k * 1.4)); ctx.stroke(); } }
  ctx.lineCap = 'round';
}
// COLTEN'S KNIGHT ARMOR (neck down - no helmet): a steel breastplate under a green tabard with a gold hem, a steel belt
// and a round pauldron on the shoulder. (Steel limbs = his body colour; gauntlet drawn at the end of drawFigure.)
// COLTEN: SALAMANDERS ASTARTES POWER ARMOUR - a broad green chest plate with a gold aquila, a black belt with a gold buckle,
// a HUGE rounded pauldron (black rim, the Salamanders' red drake on it), armoured knees and heavy boots
function drawAstartesArmor(hip, shoulder, head, pz, f, opts, A) {
  if (opts.tint) return;
  const ux = (shoulder.x - hip.x) / TORSO, uy = (shoulder.y - hip.y) / TORSO, nx = -uy, ny = ux;
  const leg = L => { const [th, bend] = L; const mid = { x: hip.x + Math.sin(th) * LEG_UP * f, y: hip.y + Math.cos(th) * LEG_UP };
    const a2 = th - bend; return { mid, end: { x: mid.x + Math.sin(a2) * LEG_LOW * f, y: mid.y + Math.cos(a2) * LEG_LOW } }; };
  ctx.save(); ctx.lineCap = 'round';
  for (const [L, far] of [[pz.legB, true], [pz.legA, false]]) {      // boots + knee pads
    const g = leg(L);
    ctx.strokeStyle = A.black; ctx.lineWidth = 13;                  // (BOTH boots black)
    ctx.beginPath(); ctx.moveTo(lerp(g.mid.x, g.end.x, 0.55), lerp(g.mid.y, g.end.y, 0.55)); ctx.lineTo(g.end.x, g.end.y); ctx.lineTo(g.end.x + f * 6, g.end.y + 1); ctx.stroke();
    ctx.fillStyle = far ? A.dark : A.light; ctx.beginPath(); ctx.arc(g.mid.x + f * 2, g.mid.y, 6.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = A.green; ctx.lineWidth = 17;                    // the chest plate
  ctx.beginPath(); ctx.moveTo(hip.x + ux * 6, hip.y + uy * 6); ctx.lineTo(shoulder.x - ux * 1, shoulder.y - uy * 1); ctx.stroke();
  ctx.strokeStyle = A.light; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(hip.x + ux * 9 + nx * 5 * f, hip.y + uy * 9 + ny * 5 * f); ctx.lineTo(shoulder.x - ux * 3 + nx * 5 * f, shoulder.y - uy * 3 + ny * 5 * f); ctx.stroke();
  const ax = lerp(hip.x, shoulder.x, 0.72) + f * 3, ay = lerp(hip.y, shoulder.y, 0.72);   // the gold AQUILA across the chest
  ctx.fillStyle = A.gold;
  for (const sd of [-1, 1]) for (const [w1, w2, dy] of [[11, 10, 0], [9, 7, 3.5], [7, 5, 6.5]]) {   // (layered feathers, spread wide)
    ctx.beginPath(); ctx.moveTo(ax, ay - dy * 0.3); ctx.lineTo(ax + nx * w1 * sd - ux * (2 + dy), ay + ny * w1 * sd - uy * (2 + dy)); ctx.lineTo(ax + nx * w2 * sd - ux * dy * 0.4, ay + ny * w2 * sd - uy * dy * 0.4); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle = shade(A.gold, 0.7); ctx.beginPath(); ctx.arc(ax, ay + 1, 2.6, 0, Math.PI * 2); ctx.fill();
  const bx = hip.x + ux * 4, by = hip.y + uy * 4;                    // the belt
  ctx.strokeStyle = A.black; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(bx - nx * 9, by - ny * 9); ctx.lineTo(bx + nx * 9, by + ny * 9); ctx.stroke();
  ctx.fillStyle = A.gold; ctx.fillRect(bx + f * 1 - 2.5, by - 2.5, 5, 5);
  ctx.restore();
}
// the JUMP PACK, on his back (behind him): a dark armoured box with two thrusters underneath
// THE ASTARTES HELM: a rounded green dome over the whole head, a black faceplate with the breathing grille, glowing red lenses
// COLTEN's armour colours - or every one of them the TINT (a silhouette / the outline pass still shows the armour's shape)
function astartesTint(A, tint) { if (!tint) return A; const o = {}; for (const k in A) o[k] = typeof A[k] === 'string' && A[k][0] === '#' ? tint : A[k]; for (const k of ['green', 'dark', 'black', 'gold', 'red', 'eye', 'trim']) o[k] = tint; return o; }
function drawAstartesHelm(head, f, A) {
  const g = A.green || '#2e9a3e', d = A.dark || '#1d6b28', k = A.black || '#151515';
  ctx.save();
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(head.x, head.y - 1, 14.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = d; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = A.light || '#55c763'; ctx.beginPath(); ctx.ellipse(head.x - f * 4, head.y - 9, 5, 2.4, -0.4 * f, 0, Math.PI * 2); ctx.fill();   // (shine)
  ctx.fillStyle = k; ctx.beginPath();                                // the faceplate
  ctx.moveTo(head.x + f * 2, head.y - 6); ctx.lineTo(head.x + f * 14, head.y - 4); ctx.lineTo(head.x + f * 15, head.y + 6); ctx.lineTo(head.x + f * 8, head.y + 13); ctx.lineTo(head.x + f * 1, head.y + 10); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ff3a2a'; ctx.beginPath(); ctx.ellipse(head.x + f * 9, head.y - 2, 3.2, 2.2, 0.15 * f, 0, Math.PI * 2); ctx.fill();   // the RED lens
  ctx.fillStyle = 'rgba(255,120,100,0.6)'; ctx.beginPath(); ctx.arc(head.x + f * 10, head.y - 2.6, 1, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5a5a5a'; ctx.lineWidth = 1;                    // the grille
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(head.x + f * (8 + i * 1.5), head.y + 4 + i * 2); ctx.lineTo(head.x + f * (13 - i), head.y + 3 + i * 2); ctx.stroke(); }
  ctx.restore();
}
// the near PAULDRON - drawn after his near arm, so the arm comes out from UNDER it
function drawAstartesPauldron(shoulder, f, A) {
  const px = shoulder.x - f * 1, py = shoulder.y + 5;
  ctx.save();
  ctx.fillStyle = A.black; ctx.beginPath(); ctx.ellipse(px, py, 11.5, 10, 0, Math.PI * 0.9, Math.PI * 2.1); ctx.closePath(); ctx.fill();
  ctx.fillStyle = A.green; ctx.beginPath(); ctx.ellipse(px, py, 9.5, 8, 0, Math.PI * 0.9, Math.PI * 2.1); ctx.closePath(); ctx.fill();
  ctx.fillStyle = A.light; ctx.beginPath(); ctx.ellipse(px - 2, py - 4.5, 4.5, 1.8, -0.3, 0, Math.PI * 2); ctx.fill();   // (the shine)
  ctx.fillStyle = A.red; ctx.beginPath(); ctx.moveTo(px - 4, py - 1.5); ctx.quadraticCurveTo(px, py - 8, px + 4, py - 2.5); ctx.lineTo(px + 1, py - 4); ctx.lineTo(px - 1.5, py - 0.8); ctx.closePath(); ctx.fill();   // (the legion's icon)
  ctx.restore();
}
function drawAstartesPack(hip, shoulder, f, A) {
  { const px = shoulder.x - f * 6, py = shoulder.y + 5;             // the FAR pauldron, behind his body
    ctx.fillStyle = A.black; ctx.beginPath(); ctx.ellipse(px, py, 11, 9.5, 0, Math.PI * 0.9, Math.PI * 2.1); ctx.closePath(); ctx.fill();
    ctx.fillStyle = A.dark; ctx.beginPath(); ctx.ellipse(px, py, 9, 7.5, 0, Math.PI * 0.9, Math.PI * 2.1); ctx.closePath(); ctx.fill(); }
  const ux = (shoulder.x - hip.x) / TORSO, uy = (shoulder.y - hip.y) / TORSO;
  const cx = lerp(hip.x, shoulder.x, 0.62) - f * 13, cy = lerp(hip.y, shoulder.y, 0.62);
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.atan2(uy, ux) + Math.PI / 2);
  ctx.fillStyle = A.dark; ctx.fillRect(-11, -16, 22, 32);
  ctx.fillStyle = A.green; ctx.fillRect(-9, -14, 18, 12);
  ctx.fillStyle = A.black; for (const sx of [-6, 6]) { ctx.beginPath(); ctx.arc(sx, -20, 7, 0, Math.PI * 2); ctx.fill(); }   // (the two black thruster domes over his shoulders)
  ctx.fillStyle = A.black; for (const sx of [-5, 5]) { ctx.beginPath(); ctx.moveTo(sx - 4, 14); ctx.lineTo(sx + 4, 14); ctx.lineTo(sx + 3, 21); ctx.lineTo(sx - 3, 21); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle = A.gold; ctx.fillRect(-2, -13, 4, 3);
  ctx.restore();
}
// the CHAINSWORD: a heavy toothed blade housing, its chain of teeth racing round (faster when he swings)
function drawChainsword(shoulder, pz, f, opts) {
  // (no swing angle set - an idle or a stance: hold it like a SWORD in a fist - the blade out of the top of the fist, ~75 deg off the
  //  forearm, up and forward - not run straight on along the forearm like a spear)
  const hold = swordHold(shoulder, pz, f); let { ux, uy } = hold; const hand = hold.hand;
  if (pz.sw === undefined) { const a = pz.armA[0] - pz.armA[1] + 1.3; ux = Math.sin(a) * f; uy = Math.cos(a); }
  const nx = -uy, ny = ux;
  const P = (al, ac) => ({ x: hand.x + ux * al + nx * ac, y: hand.y + uy * al + ny * ac });
  const poly = pts => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath(); };
  const L = 58, o = (opts.outline || 0) * 0.45;   // (66 -> 58: a smidge shorter)
  ctx.save(); ctx.lineCap = 'round';
  if (opts.tint) { ctx.fillStyle = opts.tint; poly([P(6, 7 + o), P(L + o, 7 + o), P(L + 6 + o, 0), P(L + o, -6 - o), P(6, -6 - o)]); ctx.fill();
    ctx.strokeStyle = opts.tint; ctx.lineWidth = 4 + o; ctx.beginPath(); ctx.moveTo(P(-14, 0).x, P(-14, 0).y); ctx.lineTo(P(6, 0).x, P(6, 0).y); ctx.stroke(); ctx.restore(); return; }
  ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.moveTo(P(-14, 0).x, P(-14, 0).y); ctx.lineTo(P(4, 0).x, P(4, 0).y); ctx.stroke();   // grip
  ctx.fillStyle = '#d8a838'; poly([P(3, -7.5), P(9, -7.5), P(9, 7.5), P(3, 7.5)]); ctx.fill();                      // gold guard
  ctx.fillStyle = '#2a2c30'; poly([P(8, 5.5), P(L, 5.5), P(L + 6, 0), P(L, -5.5), P(8, -5.5)]); ctx.fill();          // the housing
  ctx.strokeStyle = '#0c0c0e'; ctx.lineWidth = 1.4; ctx.stroke();
  const busy = !!(pz.sw !== undefined), sp = time * (busy ? 420 : 140);                                             // THE TEETH, racing along the edge
  ctx.fillStyle = '#b9c1ca';                                                                                       /* THE CHAIN: teeth all the way round the blade - down one edge, round the tip, back up the other */
  const tooth = (a, b, c) => { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.fill(); };
  for (const side of [1, -1]) for (let k = 0; k < 10; k++) {
    const span = L - 12, al = 12 + ((((k * 5.6 + (side > 0 ? sp : -sp)) % span) + span) % span);
    tooth(P(al, 5.5 * side), P(al + 2.5 * side, 9 * side), P(al + 5 * side, 5.5 * side));
  }
  for (let k = 0; k < 5; k++) {                                                                                     /* (round the nose) */
    const th = -Math.PI / 2 + ((k + (sp / 6) % 1) / 5) * Math.PI, cx = L + 1, r = 5.5;
    const q = t => P(cx + Math.cos(t) * r, Math.sin(t) * r), qo = t => P(cx + Math.cos(t) * (r + 3.5), Math.sin(t) * (r + 3.5));
    tooth(q(th - 0.28), qo(th), q(th + 0.28));
  }
  ctx.restore();
}
// the POWER AXE: a long haft wrapped in red leather, and a steel head with TWO crescent blades, winged, a red gem in the middle
function drawPowerAxe(shoulder, pz, f, opts) {
  const { hand, ux, uy } = swordHold(shoulder, pz, f), nx = -uy, ny = ux, sl = pz.axeSlide || 0;   // (axeSlide: held further up the haft - twirled from the middle)
  const P = (al, ac) => ({ x: hand.x + ux * (al - sl) + nx * ac, y: hand.y + uy * (al - sl) + ny * ac });
  const L = 62, o = (opts.outline || 0) * 0.45;
  const tw = 1 - 0.78 * (pz.axeTwist || 0), Pb = (al, ac) => P(al, ac * tw);   // (TWISTED flat in a horizontal swing: the blades seen edge-on)
  const blade = (sd, grow) => {                                      // one crescent blade, on side sd (+1 / -1)
    const g = grow, a = Pb(L - 8, 4 * sd), b = Pb(L - 12 - g, 11 * sd), c = Pb(L - 16 - g, (21 + g) * sd), cc = Pb(L - 2, (26 + g) * sd), d = Pb(L + 12 + g, (21 + g) * sd),
          e = Pb(L + 8 + g, 11 * sd), h = Pb(L + 3, 4 * sd), m1 = Pb(L - 2, 15 * sd);   // (slimmed down: the blades were HUGE)
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(b.x, b.y, c.x, c.y); ctx.quadraticCurveTo(cc.x, cc.y, d.x, d.y);
    ctx.quadraticCurveTo(e.x, e.y, h.x, h.y); ctx.quadraticCurveTo(m1.x, m1.y, a.x, a.y); ctx.closePath();
  };
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (opts.tint) {
    ctx.fillStyle = opts.tint; blade(1, o); ctx.fill(); blade(-1, o); ctx.fill();
    ctx.strokeStyle = opts.tint; ctx.lineWidth = 5 + o * 2; ctx.beginPath(); ctx.moveTo(P(-18, 0).x, P(-18, 0).y); ctx.lineTo(P(L + 6, 0).x, P(L + 6, 0).y); ctx.stroke();
    ctx.restore(); return;
  }
  ctx.strokeStyle = '#5a2420'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(P(-14, 0).x, P(-14, 0).y); ctx.lineTo(P(L - 7, 0).x, P(L - 7, 0).y); ctx.stroke();   // the haft
  ctx.strokeStyle = '#8a3a34'; ctx.lineWidth = 1.2;                                                                   // (criss-cross leather wrap)
  for (let k = -10; k < L - 14; k += 7) { const q1 = P(k, -2.4), q2 = P(k + 5, 2.4); ctx.beginPath(); ctx.moveTo(q1.x, q1.y); ctx.lineTo(q2.x, q2.y); ctx.stroke(); }
  ctx.fillStyle = '#8f969c'; ctx.beginPath(); const pm = P(-16, 0); ctx.arc(pm.x, pm.y, 3.6, 0, Math.PI * 2); ctx.fill();   // pommel cap
  for (const sd of [1, -1]) {                                                                                         // THE TWO BLADES
    blade(sd, 0); ctx.fillStyle = '#a9b1b8'; ctx.fill(); ctx.strokeStyle = '#3c4248'; ctx.lineWidth = 1.4; ctx.stroke();
    const e0 = Pb(L - 14, 20 * sd), e1 = Pb(L - 2, 25 * sd), e2 = Pb(L + 10, 20 * sd);                                    // (the bright cutting edge)
    ctx.strokeStyle = '#e8eef2'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(e0.x, e0.y); ctx.quadraticCurveTo(e1.x, e1.y, e2.x, e2.y); ctx.stroke();
    ctx.strokeStyle = '#6f777e'; ctx.lineWidth = 1.1;                                                                 // (the engraved wings)
    if (tw > 0.6) for (let w = 0; w < 2; w++) { const w0 = P(L - 2, (6 + w * 4) * sd), w1 = P(L - 8 - w * 2, (9 + w * 4) * sd), w2 = P(L + 4 + w * 2, (9 + w * 4) * sd);
      ctx.beginPath(); ctx.moveTo(w1.x, w1.y); ctx.quadraticCurveTo(w0.x, w0.y, w2.x, w2.y); ctx.stroke(); }
  }
  const poly = pts => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath(); };
  ctx.fillStyle = '#7c848b'; poly([P(L - 9, -5), P(L + 5, -5), P(L + 5, 5), P(L - 9, 5)]); ctx.fill();            // the socket
  ctx.fillStyle = '#5e656b'; poly([P(L + 5, -3), P(L + 9, -3), P(L + 9, 3), P(L + 5, 3)]); ctx.fill();            // (the cap past the head)
  ctx.fillStyle = '#c0141c'; const gm = P(L - 2, 0); ctx.beginPath(); ctx.ellipse(gm.x, gm.y, 3, 3, 0, 0, Math.PI * 2); ctx.fill();   // the red gem
  ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(gm.x - 0.9, gm.y - 0.9, 1, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d8dcdf'; const cuff = P(L - 12, 0); ctx.beginPath(); ctx.arc(cuff.x, cuff.y, 2.6, 0, Math.PI * 2); ctx.fill();   // (the binding under the head)
  ctx.restore();
}
// the POWER FIST, over his whole front hand: a ribbed cuff, a huge armoured block of a gauntlet with four thick segmented
// fingers and a thumb - and its power field crackling round it
function drawPowerFist(shoulder, arm, f, opts, A, grip, hot, far) {   // (far = the one on his far arm, behind him: we see the INSIDE of that hand - whichever way he faces)
  const [th, bend] = arm, mid = { x: shoulder.x + Math.sin(th) * 16 * f, y: shoulder.y + Math.cos(th) * 16 }, a2 = th - bend;
  let hand = { x: mid.x + Math.sin(a2) * 15 * f, y: mid.y + Math.cos(a2) * 15 }, ux = Math.sin(a2) * f, uy = Math.cos(a2);
  if (grip) { const dx = grip.x - shoulder.x, dy = grip.y - shoulder.y, d = Math.hypot(dx, dy) || 1; hand = grip; ux = dx / d; uy = dy / d; }   // (holding someone)
  const nx = -uy * f, ny = ux * f, P = (al, ac) => ({ x: hand.x + ux * al + nx * ac, y: hand.y + uy * al + ny * ac });   // (+ across is always DOWN the fist)
  const poly = (pts, fill) => { ctx.beginPath(); pts.forEach(([a, c], i) => { const p = P(a, c); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); };
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (opts.tint) {
    const o = (opts.outline || 0) * 0.5; poly([[-15 - o, -9 - o], [-4, -14 - o], [18 + o, -14 - o], [21 + o, 0], [18 + o, 14 + o], [-4, 14 + o], [-15 - o, 9 + o]], opts.tint); ctx.restore(); return;
  }
  const C = sketch ? { green: '#ffffff', light: '#ffffff', dark: '#dddddd', black: '#333333', gold: '#ffffff' } : A || { green: '#2e9a3e', light: '#55c763', dark: '#1d6b28', black: '#151515', gold: '#c98f4a' };
  if (!sketch && !(A && A.plain)) {                                 // THE POWER FIELD (A.plain = switched off: an intro)
    const q = 0.5 + 0.5 * Math.sin(time * 14), c = P(8, 0), R0 = hot ? hot / (CHARACTERS.COLTEN.look.scale || 1) : 30, g = ctx.createRadialGradient(c.x, c.y, 6, c.x, c.y, R0);
    g.addColorStop(0, `rgba(127,216,255,${0.45 + 0.2 * q})`); g.addColorStop(1, 'rgba(42,124,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c.x, c.y, R0, 0, Math.PI * 2); ctx.fill();
    if (hot) { ctx.strokeStyle = 'rgba(190,236,255,0.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(c.x, c.y, R0 - 1, 0, Math.PI * 2); ctx.stroke(); }   // (hitting: the ball it hits in)
  }
  const edge = w => { ctx.strokeStyle = '#101210'; ctx.lineWidth = w; ctx.stroke(); };
  poly([[-15, -8], [-3, -10], [-3, 10], [-15, 8]], C.black); edge(1.2);                                // the cuff, ribbed
  ctx.strokeStyle = sketch ? '#222222' : '#5d646b'; ctx.lineWidth = 1.4;
  for (const k of [-12, -9, -6]) { const p = P(k, -8), q = P(k, 8); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); }
  poly([[-4, -13], [9, -14], [11, 0], [9, 14], [-4, 13]], C.green); edge(1.5);                         // the back of the hand
  poly([[-2, -11], [7, -12], [8, -5], [-2, -5]], C.light);
  for (let k = 0; k < 4; k++) {                                                                        // four thick FINGERS, curled over the front
    const y = -13.5 + k * 6.9;
    poly([[8, y], [19, y + 0.6], [20, y + 5.8], [8, y + 6.4]], k % 2 ? C.dark : C.green); edge(1.1);
    poly([[15, y + 1.2], [19, y + 1.4], [19.4, y + 5], [15, y + 5.2]], sketch ? '#ffffff' : '#aeb6bd');   // (a steel knuckle on each)
  }
  if (!far) {                                                       // the NEAR fist: the back of the hand (its thumb is round the other side - never seen)
    const c = P(2, 2); ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(c.x, c.y, 3, 0, Math.PI * 2); ctx.fill(); edge(0.9);   // the bronze boss
  } else {                                                          // the FAR fist: the inside of the hand - the palm, with the thumb on TOP
    poly([[-3, 2], [7, 2], [8, 12], [-3, 11]], C.dark); edge(1);                                       // the palm plate
    ctx.strokeStyle = sketch ? '#222222' : '#aeb6bd'; ctx.lineWidth = 1.6;                             // (two pistons driving the fingers)
    for (const y of [5, 8.5]) { const a = P(-2, y), b = P(7, y); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
    poly([[-3, -8], [-2, -15], [6, -19], [12, -18], [11, -10], [4, -7]], C.green); edge(1.2);          // the THUMB: a thick armoured base...
    poly([[-1, -13], [6, -17], [10, -16.5], [9.5, -14], [5, -13]], C.light);
    poly([[10, -18], [19, -15], [21, -9], [17, -6], [10, -10]], C.dark); edge(1.2);                    // ...and its end, clamped down over the fingers
    poly([[14, -14.5], [18, -13], [19, -9.5], [15.5, -9.5]], sketch ? '#ffffff' : '#aeb6bd');          // (its steel knuckle)
    const c = P(1, -3); ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(c.x, c.y, 2.6, 0, Math.PI * 2); ctx.fill(); edge(0.9);
  }
  if (!sketch && !(A && A.plain)) {                                 // LIGHTNING crawling over it
    const seed = Math.floor(time * 16), R = k => { const v = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
    ctx.strokeStyle = '#e8fbff'; ctx.lineWidth = 1.2;
    for (let l = 0; l < 2; l++) { ctx.beginPath(); for (let k = 0; k <= 4; k++) { const p = P(-6 + k * 7, (R(k + l * 9) - 0.5) * 34); k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); } ctx.stroke(); }
  }
  ctx.restore();
}
// the POWER SWORD: a long straight blade wreathed in BLUE crackling energy, a gold winged crossguard, a red-wrapped grip
// and a skull pommel - held in BOTH hands
function drawPowerSword(shoulder, pz, f, opts) {
  const { hand, ux, uy } = swordHold(shoulder, pz, f), nx = -uy, ny = ux;
  const P = (al, ac) => ({ x: hand.x + ux * al + nx * ac, y: hand.y + uy * al + ny * ac });
  const poly = pts => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath(); };
  const L = PSWORD.len, o = (opts.outline || 0) * 0.5;
  const blade = (e = 0) => [P(10, 8 + e), P(L - 22, 8 + e), P(L + e * 1.4, 0), P(L - 22, -8 - e), P(10, -8 - e)];
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (opts.tint) {
    ctx.fillStyle = opts.tint; poly(blade(o)); ctx.fill();
    ctx.strokeStyle = opts.tint; ctx.lineWidth = 6 + o * 2;
    ctx.beginPath(); ctx.moveTo(P(-30, 0).x, P(-30, 0).y); ctx.lineTo(P(8, 0).x, P(8, 0).y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(P(6, -22).x, P(6, -22).y); ctx.lineTo(P(6, 22).x, P(6, 22).y); ctx.stroke();
    ctx.restore(); return;
  }
  // grip: red leather wrap, and a skull pommel
  ctx.strokeStyle = '#2a1414'; ctx.lineWidth = 5.5; ctx.beginPath(); ctx.moveTo(P(-28, 0).x, P(-28, 0).y); ctx.lineTo(P(6, 0).x, P(6, 0).y); ctx.stroke();
  ctx.strokeStyle = '#8a2a24'; ctx.lineWidth = 1.4;
  for (let k = -24; k < 4; k += 4) { const a = P(k, -2.6), b = P(k + 2.5, 2.6); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  const pm = P(-31, 0); ctx.fillStyle = '#d8c79a'; ctx.beginPath(); ctx.arc(pm.x, pm.y, 4.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2a2018'; for (const s2 of [-1.4, 1.4]) { const e = P(-31.5, s2); ctx.beginPath(); ctx.arc(e.x, e.y, 0.9, 0, Math.PI * 2); ctx.fill(); }
  // THE ENERGY: a soft blue glow round the whole blade (brighter and bigger with POWER STORED in it)
  if (!sketch && opts.psStore > 0) { const q = 0.5 + 0.5 * Math.sin(time * 10); ctx.globalAlpha = 0.25 + 0.2 * q; ctx.fillStyle = '#bfe9ff'; poly(blade(12 + 6 * opts.psStore)); ctx.fill(); ctx.globalAlpha = 1; }
  if (!sketch) {
    ctx.globalAlpha = 0.28 + 0.08 * Math.sin(time * 12); ctx.fillStyle = '#3fa8ff'; poly(blade(5)); ctx.fill();
    ctx.globalAlpha = 0.18; poly(blade(9)); ctx.fill(); ctx.globalAlpha = 1;
  }
  // the blade itself: bright icy core fading to deep blue edges
  const g = ctx.createLinearGradient(P(0, -8).x, P(0, -8).y, P(0, 8).x, P(0, 8).y);
  g.addColorStop(0, '#1d5fd6'); g.addColorStop(0.5, '#cff4ff'); g.addColorStop(1, '#1d5fd6');
  ctx.fillStyle = sketch ? PAPER : g; poly(blade()); ctx.fill();
  ctx.strokeStyle = sketch ? '#222' : '#0d2f7a'; ctx.lineWidth = 1.3; ctx.stroke();
  if (!sketch) {                                                     // LIGHTNING crawling up it (re-drawn a few times a second)
    const seed = Math.floor(time * 14);
    const rnd = k => { const v = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.3; ctx.globalAlpha = 0.9;
    for (let ln = 0; ln < 2; ln++) {
      ctx.beginPath(); let at = 14 + rnd(ln * 31) * 30; let p0 = P(at, (rnd(ln * 7) - 0.5) * 10); ctx.moveTo(p0.x, p0.y);
      while (at < L - 20) { at += 10 + rnd(at + ln) * 16; const q = P(Math.min(at, L - 18), (rnd(at * 3 + ln) - 0.5) * 12); ctx.lineTo(q.x, q.y); }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  // the gold WINGED crossguard (wings swept up toward the blade), and a little eagle head in the middle
  ctx.fillStyle = '#c9a24a'; ctx.strokeStyle = '#6a4e18'; ctx.lineWidth = 1;
  for (const s2 of [1, -1]) {
    poly([P(2, 4 * s2), P(4, 23 * s2), P(10, 26 * s2), P(9, 19 * s2), P(14, 22 * s2), P(12, 15 * s2), P(16, 16 * s2), P(11, 6 * s2), P(9, 3 * s2)]); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = '#e0bd62'; poly([P(0, -5), P(12, -4), P(14, 0), P(12, 4), P(0, 5)]); ctx.fill(); ctx.stroke();
  ctx.restore();
}
// the POWER SWORD's SWORD BEAM: a glowing blue crescent, white-hot along its edge, crackling, with a fading trail
function drawPsBeam(s) {
  const d = Math.sign(s.vx) || 1, R = s.r * 1.6, k = clamp(s.life / 0.12, 0, 1);
  ctx.save(); ctx.globalAlpha = k; ctx.lineCap = 'round';
  for (let t = 3; t >= 1; t--) {                                    // (the trail: older copies behind it, fading)
    const x = s.x - d * t * 16; ctx.globalAlpha = k * (0.12 + 0.06 * (3 - t));
    ctx.strokeStyle = '#3f8cff'; ctx.lineWidth = 16 - t * 3; ctx.beginPath(); ctx.arc(x - d * R * 0.5, s.y, R, -Math.PI * 0.42, Math.PI * 0.42, d < 0); if (d < 0) { ctx.beginPath(); ctx.arc(x + R * 0.5, s.y, R, Math.PI * 0.58, Math.PI * 1.42); } ctx.stroke();
  }
  ctx.globalAlpha = k;
  const arc = (w, col) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath();
    if (d > 0) ctx.arc(s.x - R * 0.5, s.y, R, -Math.PI * 0.42, Math.PI * 0.42); else ctx.arc(s.x + R * 0.5, s.y, R, Math.PI * 0.58, Math.PI * 1.42); ctx.stroke(); };
  arc(22, 'rgba(63,140,255,0.35)'); arc(12, '#5fc4ff'); arc(5, '#e8fbff');
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2;                 // (lightning crackling along it)
  ctx.beginPath(); for (let i = 0; i <= 6; i++) { const a = (d > 0 ? -0.42 : 0.58) * Math.PI + i / 6 * 0.84 * Math.PI, rr = R + (Math.random() - 0.5) * 8;
    const x = (d > 0 ? s.x - R * 0.5 : s.x + R * 0.5) + Math.cos(a) * rr, y = s.y + Math.sin(a) * rr; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
  ctx.restore();
}
// the BOLTER, in his free hand: a chunky dark rifle with a gold eagle, its muzzle out past the fist
// (the MUZZLE FLASH: a star of fire bursting out of the barrel)
function drawMuzzleFlash(P, at, size) {
  const c = P(at, -2), d = P(at + 1, -2), ux = d.x - c.x, uy = d.y - c.y, nx = -uy, ny = ux;
  const pt = (a, b) => [c.x + ux * a + nx * b, c.y + uy * a + ny * b];
  ctx.save();
  ctx.fillStyle = 'rgba(255,170,40,0.9)'; ctx.beginPath();
  [[0, -4], [size * 0.5, -size * 0.45], [size * 0.55, -3], [size * 1.3 + Math.random() * 4, 0], [size * 0.55, 3], [size * 0.5, size * 0.45], [0, 4]].forEach(([a, b], i) => { const q = pt(a, b); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); });
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff8d0'; ctx.beginPath();
  [[0, -2], [size * 0.35, -size * 0.2], [size * 0.8, 0], [size * 0.35, size * 0.2], [0, 2]].forEach(([a, b], i) => { const q = pt(a, b); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); });
  ctx.closePath(); ctx.fill();
  ctx.restore();
}
// THE PLASMA PISTOL (after the reference): a red casing with a gold eagle, BLUE cooling coils along the top, a grey bulb
// of a muzzle with its vent slots, and the pistol grip. Charging, the muzzle glows blue - overheating, it glows RED.
function drawPlasmaPistol(shoulder, arm, f, flash, charge = 0, hot = 0) {
  const [th, bend] = arm, mid = { x: shoulder.x + Math.sin(th) * 16 * f, y: shoulder.y + Math.cos(th) * 16 };
  const a2 = th - bend, end = { x: mid.x + Math.sin(a2) * 15 * f, y: mid.y + Math.cos(a2) * 15 };
  const ux = Math.sin(a2) * f, uy = Math.cos(a2), nx = -uy * f, ny = ux * f;
  const hx = -2, hy = 6, ox = end.x - ux * hx - nx * hy, oy = end.y - uy * hx - ny * hy;
  const P = (al, ac) => ({ x: ox + ux * al + nx * ac, y: oy + uy * al + ny * ac });
  const armCol = ctx.strokeStyle;
  const poly = (pts, fill, stroke) => { ctx.beginPath(); pts.forEach(([a, c], i) => { const p = P(a, c); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }); ctx.closePath();
    ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); } };
  const line = (a1, c1, a2_, c2, col, w) => { const p = P(a1, c1), q = P(a2_, c2); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); };
  const K = '#141414', RED = '#b3352b', REDD = '#7e2019', BLU = '#6ec3ea', GRY = '#8f9189', GRYD = '#5d5f58';
  ctx.save(); ctx.lineJoin = 'round';
  poly([[-3, 2], [3, 2], [0, 12], [-3, 14], [-8, 12]], '#4a4c47', K);                    // pistol grip
  poly([[-16, -10], [12, -10], [16, -6], [16, 4], [-16, 4]], RED, K);                    // the red casing
  poly([[-16, -10], [12, -10], [13, -8.5], [-16, -8.5]], '#d65a4e');
  poly([[-14, 0], [-6, 0], [-6, 3], [-14, 3]], GRY, K);                                  // (a grey plate)
  ctx.fillStyle = RED; { const q = P(-13, -12); ctx.beginPath(); ctx.arc(q.x, q.y, 3, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = K; ctx.lineWidth = 1; ctx.stroke(); }   // the knob on the back
  poly([[-7, -14], [12, -14], [12, -9], [-7, -9]], BLU, K);                              // the BLUE COOLING COILS
  for (let a = -5.5; a < 12; a += 1.8) line(a, -13.6, a, -9.4, '#3d8fb8', 0.8);
  ctx.fillStyle = '#d8a838'; { const q = P(6, -2); ctx.beginPath(); ctx.moveTo(q.x, q.y); for (const [a, c] of [[1, -4], [4, -3], [6, -1], [8, -3], [11, -4], [8, 0]]) { const r = P(a, c); ctx.lineTo(r.x, r.y); } ctx.closePath(); ctx.fill(); }   // gold eagle
  poly([[14, -11], [26, -11], [32, -7], [34, -2], [32, 3], [26, 6], [14, 6]], GRY, K);   // the grey MUZZLE BULB
  poly([[14, -11], [26, -11], [28, -9.5], [14, -9.5]], '#b8bab2');
  for (const c of [-7, -3, 1]) line(21, c, 29, c, GRYD, 1.8);                            // (its vent slots)
  const glow = Math.max(charge, hot), hotCol = hot > 0;
  if (glow > 0.02 || flash) {                                                            // the muzzle glowing: blue charging, RED overheating
    const q = P(34, -2), r = 3 + 7 * glow + (flash ? 3 : 0), pulse = hotCol ? 1 + Math.sin(time * 50) * 0.25 : 1;
    const g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, r * 2 * pulse);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, hotCol ? '#ff6a4a' : '#bff0ff'); g.addColorStop(1, hotCol ? 'rgba(255,40,20,0)' : 'rgba(42,140,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(q.x, q.y, r * 2 * pulse, 0, Math.PI * 2); ctx.fill();
    if (hotCol) for (let a = -5.5; a < 12; a += 1.8) line(a, -13.6, a, -9.4, 'rgba(255,90,60,' + (0.3 + 0.6 * hot) + ')', 0.9);   // (the coils glowing red too)
  }
  { const h = P(hx, hy); ctx.fillStyle = armCol; ctx.beginPath(); ctx.arc(h.x, h.y, 5, 0, Math.PI * 2); ctx.fill(); }   // his fist on the grip
  ctx.restore();
}
// THE HAND FLAMER (after the reference): a loop of a stock at the back, a boxy riveted body, the pistol grip, a pilot pipe
// and a round fuel canister slung underneath, and a big finned cone of a nozzle out front with a pointed burner tip
function drawHandFlamer(shoulder, arm, f, flash) {
  const [th, bend] = arm, mid = { x: shoulder.x + Math.sin(th) * 16 * f, y: shoulder.y + Math.cos(th) * 16 };
  const a2 = th - bend, end = { x: mid.x + Math.sin(a2) * 15 * f, y: mid.y + Math.cos(a2) * 15 };
  const ux = Math.sin(a2) * f, uy = Math.cos(a2), nx = -uy * f, ny = ux * f;
  const hx = -2, hy = 6, ox = end.x - ux * hx - nx * hy, oy = end.y - uy * hx - ny * hy;
  const P = (al, ac) => ({ x: ox + ux * al + nx * ac, y: oy + uy * al + ny * ac });
  const armCol = ctx.strokeStyle;
  const poly = (pts, fill, stroke) => { ctx.beginPath(); pts.forEach(([a, c], i) => { const p = P(a, c); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }); ctx.closePath();
    ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); } };
  const line = (a1, c1, a2_, c2, col, w) => { const p = P(a1, c1), q = P(a2_, c2); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); };
  const K = '#15171a', D = '#3e444b', M = '#6b727b', L = '#a3aab3';
  ctx.save(); ctx.lineJoin = 'round';
  line(-22, -9, -22, -1, D, 2.5); line(-22, -9, -15, -9, D, 2.5); line(-22, -1, -15, -1, D, 2.5);   // the loop stock
  poly([[-3, 2], [3, 2], [0, 12], [-3, 14], [-8, 12]], '#1c1c1c', K);                    // pistol grip
  poly([[-16, -9], [11, -9], [11, 3], [-16, 3]], M, K);                                  // the boxy body
  poly([[-16, -9], [11, -9], [11, -7], [-16, -7]], L);
  poly([[-12, -6], [-2, -6], [-2, 0], [-12, 0]], D, K);                                   // (a riveted plate)
  ctx.fillStyle = L; for (const [a, c] of [[-11, -5], [-3, -5], [-11, -1], [-3, -1], [5, -4]]) { const q = P(a, c); ctx.beginPath(); ctx.arc(q.x, q.y, 0.9, 0, Math.PI * 2); ctx.fill(); }
  poly([[2, -9], [3, -13], [7, -13], [8, -9]], D, K);                                     // rear sight
  line(4, 5, 26, 5, D, 2.6);                                                              // the pilot pipe
  for (let a = 8; a < 25; a += 3) line(a, 3.8, a, 6.2, K, 0.8);
  poly([[3, 7], [12, 7], [13, 9], [13, 19], [12, 21], [3, 21], [2, 19], [2, 9]], M, K);   // the FUEL CANISTER
  poly([[3, 7], [12, 7], [12, 9], [3, 9]], L); line(7.5, 3, 7.5, 7, D, 2);
  // THE FLAMETHROWER TIP: a perforated HEAT SHROUD round the barrel, a flared muzzle, and the IGNITER under it with its
  // little blue pilot flame always lit
  poly([[11, -4], [38, -4], [38, 0], [11, 0]], D, K);                                     // the barrel
  poly([[12, -7], [29, -7], [29, 3], [12, 3]], M, K);                                     // the heat shroud...
  ctx.fillStyle = K; for (let a = 14; a < 28; a += 3.2) for (const c of [-4.5, 0.5]) { const q = P(a, c); ctx.beginPath(); ctx.arc(q.x, q.y, 0.95, 0, Math.PI * 2); ctx.fill(); }   // ...its vent holes
  poly([[12, -7], [29, -7], [29, -5.5], [12, -5.5]], L);
  poly([[37, -4], [42, -6.5], [42, 2.5], [37, 0]], M, K);                                 // the flared muzzle
  ctx.fillStyle = '#0b0b0b'; { const q = P(42, -2); ctx.beginPath(); ctx.ellipse(q.x, q.y, 1.4, 4, Math.atan2(uy, ux), 0, Math.PI * 2); ctx.fill(); }
  line(24, 4.5, 40, 4.5, D, 2.2);                                                         // the IGNITER tube under it...
  poly([[39, 3], [42, 3], [42, 6], [39, 6]], L, K);
  { const q = P(43.5, 4.5), fl = 1 + Math.sin(time * 40) * 0.25;                          // ...its pilot light, always burning
    ctx.fillStyle = 'rgba(90,170,255,0.9)'; ctx.beginPath(); ctx.arc(q.x, q.y, 2.2 * fl, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,190,80,0.9)'; ctx.beginPath(); ctx.arc(q.x + ux * 1.5, q.y + uy * 1.5, 1.2 * fl, 0, Math.PI * 2); ctx.fill(); }
  if (flash) { const q = P(44, -2); ctx.fillStyle = 'rgba(255,170,40,0.95)'; ctx.beginPath(); ctx.arc(q.x, q.y, 5, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fff8d0'; ctx.beginPath(); ctx.arc(q.x, q.y, 2.2, 0, Math.PI * 2); ctx.fill(); }
  { const h = P(hx, hy); ctx.fillStyle = armCol; ctx.beginPath(); ctx.arc(h.x, h.y, 5, 0, Math.PI * 2); ctx.fill(); }   // his fist on the grip
  ctx.restore();
}
// THE .50 CAL (after the reference): skeleton stock, pistol grip, a long slab-sided receiver with two oval cut-outs, a rail
// and a big scope on top, then the barrel and a fat suppressor with a port at the end
let sniperFore = null;                                              // (where his other hand goes: the front of the rifle)
function drawSniper50(shoulder, arm, f, flash) {
  const [th, bend] = arm, mid = { x: shoulder.x + Math.sin(th) * 16 * f, y: shoulder.y + Math.cos(th) * 16 };
  const a2 = th - bend, end = { x: mid.x + Math.sin(a2) * 15 * f, y: mid.y + Math.cos(a2) * 15 };
  const ux = Math.sin(a2) * f, uy = Math.cos(a2), nx = -uy * f, ny = ux * f;
  const hx = -2, hy = 6, ox = end.x - ux * hx - nx * hy, oy = end.y - uy * hx - ny * hy;
  const P = (al, ac) => ({ x: ox + ux * al + nx * ac, y: oy + uy * al + ny * ac });
  const armCol = ctx.strokeStyle;
  const poly = (pts, fill, stroke) => { ctx.beginPath(); pts.forEach(([a, c], i) => { const p = P(a, c); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }); ctx.closePath();
    ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); } };
  const K = '#0b0d11', D = '#22252a', M = '#30343a', L = '#4a4f57';
  ctx.save(); ctx.lineJoin = 'round';
  poly([[-36, -7], [-24, -7], [-24, 4], [-36, 6]], D, K);                                  // the skeleton stock...
  poly([[-33, -4], [-27, -4], [-27, 2], [-33, 3]], '#3a4a5c');                             // (...its open frame)
  poly([[-24, -5], [-18, -5], [-18, 2], [-24, 2]], D, K);
  poly([[-3, 2], [3, 2], [0, 12], [-3, 14], [-8, 12]], D, K);                              // pistol grip
  poly([[5, 3], [12, 3], [12, 13], [5, 13]], D, K);                                        // magazine
  poly([[-18, -8], [34, -8], [34, 4], [-18, 4]], M, K);                                    // the long receiver
  poly([[-18, -8], [34, -8], [34, -5.5], [-18, -5.5]], L);
  for (const [a, b] of [[8, 18], [20, 30]]) {                                              // the two OVAL cut-outs
    const c1 = P(a, -1), c2 = P(b, -1); ctx.strokeStyle = K; ctx.lineWidth = 3.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(c1.x, c1.y); ctx.lineTo(c2.x, c2.y); ctx.stroke(); }
  poly([[-14, -10.5], [32, -10.5], [32, -8], [-14, -8]], D, K);                            // the rail
  poly([[-2, -10.5], [2, -10.5], [2, -14], [-2, -14]], D, K); poly([[16, -10.5], [20, -10.5], [20, -14], [16, -14]], D, K);   // scope rings
  poly([[-10, -18], [22, -18], [22, -13], [-10, -13]], '#16181c', K);                      // the SCOPE...
  poly([[22, -20], [29, -21], [29, -10], [22, -11]], '#16181c', K);                        // ...its big front bell
  poly([[-14, -17], [-10, -17.5], [-10, -13.5], [-14, -14]], '#16181c', K);                // ...and the eyepiece
  ctx.fillStyle = 'rgba(120,200,255,0.5)'; { const c = P(28.6, -15.5); ctx.beginPath(); ctx.arc(c.x, c.y, 1.6, 0, Math.PI * 2); ctx.fill(); }
  poly([[34, -6], [46, -6], [46, 2], [34, 2]], D, K);                                      // handguard
  poly([[46, -3.5], [60, -3.5], [60, -0.5], [46, -0.5]], M, K);                            // the barrel
  poly([[60, -5.5], [84, -5.5], [84, 1.5], [60, 1.5]], '#1b1d21', K);                      // the fat suppressor
  ctx.strokeStyle = K; ctx.lineWidth = 2.4; { const a = P(75, -2), b = P(80, -2); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }   // (its port)
  { const h = P(hx, hy); ctx.fillStyle = armCol; ctx.beginPath(); ctx.arc(h.x, h.y, 5, 0, Math.PI * 2); ctx.fill(); }   // his fist on the grip
  if (flash) drawMuzzleFlash(P, 84, 24);
  sniperFore = P(14, 4);
  ctx.restore();
}
function drawBolter(shoulder, arm, f, flash) {
  const [th, bend] = arm, mid = { x: shoulder.x + Math.sin(th) * 16 * f, y: shoulder.y + Math.cos(th) * 16 };
  const a2 = th - bend, end = { x: mid.x + Math.sin(a2) * 15 * f, y: mid.y + Math.cos(a2) * 15 };
  const ux = Math.sin(a2) * f, uy = Math.cos(a2), nx = -uy * f, ny = ux * f;     // (across: + is always DOWN the gun, whichever way he faces)
  const hx = -2, hy = 6, ox = end.x - ux * hx - nx * hy, oy = end.y - uy * hx - ny * hy;   // (the gun sits so his FIST is round the grip)
  const P = (al, ac) => ({ x: ox + ux * al + nx * ac, y: oy + uy * al + ny * ac });
  const armCol = ctx.strokeStyle;
  const poly = (pts, fill, stroke) => { ctx.beginPath(); pts.forEach(([a, c], i) => { const p = P(a, c); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }); ctx.closePath();
    ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); } };
  const line = (a1, c1, a2_, c2, col, w) => { const p = P(a1, c1), q = P(a2_, c2); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); };
  const K = '#0b0d11', D = '#232a33', M = '#323c48', L = '#4a5664';                  // (the gunmetal: near-black blue-greys)
  ctx.save(); ctx.lineJoin = 'round';
  poly([[-3, 2], [3, 2], [0, 12], [-3, 14], [-8, 12]], D, K);                            // the pistol grip, raked back
  poly([[5, 3], [11, 3], [11, 14], [8, 16], [5, 15]], D, K);                             // the magazine, in front of it
  line(6, 6, 10, 6, K, 0.8); line(6, 9.5, 10, 9.5, K, 0.8); line(6, 13, 9.5, 13, K, 0.8);
  poly([[-21, -6], [-16, -6], [-16, 2], [-21, 2]], D, K);                                // the stubby rear block
  ctx.fillStyle = L; { const c = P(-18.5, -2); ctx.beginPath(); ctx.arc(c.x, c.y, 2, 0, Math.PI * 2); ctx.fill(); }
  poly([[-16, -7], [13, -7], [13, 3], [-16, 3]], M, K);                                  // the boxy receiver
  poly([[-16, -7], [13, -7], [13, -4.5], [-16, -4.5]], L);                               // (light along the top)
  line(-12, -2.5, 6, -2.5, K, 1.2);                                                       // the ejection slot
  poly([[13, -7], [24, -7], [24, 3], [13, 3]], D, K);                                    // the RIBBED barrel shroud
  for (let a = 15; a < 23.5; a += 2.4) line(a, -1.5, a, 3, K, 1);
  poly([[24, -7], [28, -7], [28, 3], [24, 3]], M, K);                                    // the muzzle block
  ctx.fillStyle = K; { const c = P(27.2, -2); ctx.beginPath(); ctx.arc(c.x, c.y, 1.4, 0, Math.PI * 2); ctx.fill(); }
  poly([[-14, -9.5], [14, -9.5], [14, -7], [-14, -7]], D, K);                            // the top rail
  poly([[9, -9.5], [10, -13], [12, -13], [12, -9.5]], D, K);                             // (rear sight)
  poly([[24.5, -7], [25.3, -11], [27.3, -11], [27.3, -7]], D, K);                                // (front sight)
  { const h = P(hx, hy); ctx.fillStyle = armCol; ctx.beginPath(); ctx.arc(h.x, h.y, 5, 0, Math.PI * 2); ctx.fill();   // HIS FIST, wrapped round the grip
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 0.8; for (const d of [-1.6, 0, 1.6]) { const a = P(hx + 1.5, hy + d), b = P(hx + 4, hy + d); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); } }
  if (flash) drawMuzzleFlash(P, 28, 16);
  ctx.restore();
}
function drawKnightArmor(hip, shoulder, head, pz, f, opts, K) {
  if (opts.tint) return;
  const steel = sketch ? '#ffffff' : K.steel, dark = sketch ? '#1b1b1b' : K.dark;
  const ux = (shoulder.x - hip.x) / TORSO, uy = (shoulder.y - hip.y) / TORSO, nx = -uy, ny = ux;
  if (K.shirtless) {                                             // (transformed: bare-chested - only his steel belt stays on)
    const bx = hip.x + ux * 3, by = hip.y + uy * 3;
    ctx.strokeStyle = dark; ctx.lineWidth = 4; ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.moveTo(bx - nx * 9, by - ny * 9); ctx.lineTo(bx + nx * 9, by + ny * 9); ctx.stroke(); ctx.lineCap = 'round';
    return;
  }
  // breastplate
  ctx.strokeStyle = steel; ctx.lineCap = 'round'; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(hip.x + ux * 7, hip.y + uy * 7); ctx.lineTo(shoulder.x - ux * 2, shoulder.y - uy * 2); ctx.stroke();
  // the tabard: a green panel down the front, past the hips, with a gold hem
  ctx.fillStyle = sketch ? '#ffffff' : K.tabard;
  const t0 = { x: shoulder.x - ux * 3 + f * 2, y: shoulder.y - uy * 3 }, t1 = { x: hip.x - ux * 12 + f * 2, y: hip.y - uy * 12 };
  ctx.beginPath(); ctx.moveTo(t0.x - nx * 4.5, t0.y - ny * 4.5); ctx.lineTo(t0.x + nx * 4.5, t0.y + ny * 4.5);
  ctx.lineTo(t1.x + nx * 6, t1.y + ny * 6); ctx.lineTo(t1.x - nx * 6, t1.y - ny * 6); ctx.closePath(); ctx.fill();
  if (!sketch) {
    ctx.strokeStyle = K.trim; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(t1.x - nx * 6, t1.y - ny * 6); ctx.lineTo(t1.x + nx * 6, t1.y + ny * 6); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.2;                        // a shine down the steel
    ctx.beginPath(); ctx.moveTo(hip.x + ux * 9 - nx * 4, hip.y + uy * 9 - ny * 4); ctx.lineTo(shoulder.x - ux * 4 - nx * 4, shoulder.y - uy * 4 - ny * 4); ctx.stroke();
  }
  // a steel belt over the tabard
  ctx.strokeStyle = dark; ctx.lineWidth = 3;
  const bx = hip.x + ux * 4, by = hip.y + uy * 4;
  ctx.beginPath(); ctx.moveTo(bx - nx * 7, by - ny * 7); ctx.lineTo(bx + nx * 7, by + ny * 7); ctx.stroke();
  // pauldron
  ctx.fillStyle = steel; ctx.beginPath(); ctx.arc(shoulder.x + f * 1, shoulder.y + 2, 8.5, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = dark; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(shoulder.x + f * 1, shoulder.y + 2, 6, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  ctx.lineCap = 'round';
}
const katanaFist = (h, col, w) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(h.x, h.y, w * 0.55, 0, Math.PI * 2); ctx.fill(); };
function drawRangerGloves(shoulder, pz, f, look) {
  const h1 = swordHold(shoulder, pz, f).hand, h2 = look.dualKatana ? swordHoldB(shoulder, pz, f).hand : look.greatsword ? swordSecondHand(shoulder, pz, f, look.katana ? 13 : 9) : null;
  ctx.fillStyle = sketch ? '#ffffff' : '#f6f6f6';
  for (const h of [h1, h2]) if (h) { ctx.beginPath(); ctx.arc(h.x, h.y, 4.6, 0, Math.PI * 2); ctx.fill(); if (!sketch) { ctx.strokeStyle = shade(look.body || '#1f55d6', 0.7); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(h.x, h.y, 4.6, 0, Math.PI * 2); ctx.stroke(); } }
}
// COLTEN'S GREATSWORD: a long, broad blade held in his front hand. Its angle comes from the pose ("sw");
// poses without one just hold it in line with his forearm.
// where his front hand is, and which way the blade points
function swordHold(shoulder, pz, f) {
  const [th, bend] = pz.armA;
  const mid = { x: shoulder.x + Math.sin(th) * 16 * f, y: shoulder.y + Math.cos(th) * 16 };
  const a2 = th - bend;
  const hand = { x: mid.x + Math.sin(a2) * 15 * f, y: mid.y + Math.cos(a2) * 15 };
  const ang = pz.sw !== undefined ? pz.sw : a2;
  return { hand, ux: Math.sin(ang) * f, uy: Math.cos(ang) };
}
// TWO-HANDED GRIP: his other hand holds the hilt just below the first one (toward the pommel)
const swordSecondHand = (shoulder, pz, f, gap = 9) => { const s = swordHold(shoulder, pz, f); return { x: s.hand.x - s.ux * gap, y: s.hand.y - s.uy * gap }; };   // (gap: how far down the hilt)
function drawGreatsword(shoulder, pz, f, opts) {
  // THE DRAGONSLAYER (Guts): "too big to be called a sword" - a massive slab of raw iron, as wide as he is, parallel edges
  // all the way up to a blunt angled point, a plain iron crossbar and a long leather-wrapped grip. Dark, heavy, battered.
  const { hand, ux, uy } = swordHold(shoulder, pz, f);              // (ux, uy = along the blade)
  const nx = -uy, ny = ux;                                         // across it
  const P = (along, across) => ({ x: hand.x + ux * along + nx * across, y: hand.y + uy * along + ny * across });
  const o = opts.outline || 0;
  const blade = (e = 0) => [P(8, 13 + e), P(134 + e, 13 + e), P(156 + e * 1.5, 0), P(134 + e, -13 - e), P(8, -13 - e)];   // (double-edged: the point is centred)
  const poly = pts => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath(); };
  ctx.save(); ctx.lineCap = 'round';
  if (opts.tint) {                                                  // outline / silhouette pass: one solid shape
    ctx.fillStyle = opts.tint; poly(blade(o / 2)); ctx.fill();
    ctx.strokeStyle = opts.tint; ctx.lineWidth = 6 + o;
    ctx.beginPath(); ctx.moveTo(P(-26, 0).x, P(-26, 0).y); ctx.lineTo(P(8, 0).x, P(8, 0).y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(P(7, -17).x, P(7, -17).y); ctx.lineTo(P(7, 17).x, P(7, 17).y); ctx.stroke();
    ctx.restore(); return;
  }
  // the long grip, leather wrapped, and a small iron pommel
  ctx.strokeStyle = '#2a1c10'; ctx.lineWidth = 5.5;
  ctx.beginPath(); ctx.moveTo(P(-26, 0).x, P(-26, 0).y); ctx.lineTo(P(6, 0).x, P(6, 0).y); ctx.stroke();
  ctx.strokeStyle = '#5a3d22'; ctx.lineWidth = 1.2;
  for (let k = -22; k < 4; k += 5) { ctx.beginPath(); ctx.moveTo(P(k, -2.6).x, P(k, -2.6).y); ctx.lineTo(P(k + 3, 2.6).x, P(k + 3, 2.6).y); ctx.stroke(); }
  ctx.fillStyle = '#3a3c42'; ctx.beginPath(); ctx.arc(P(-28, 0).x, P(-28, 0).y, 3.4, 0, Math.PI * 2); ctx.fill();
  // a plain iron crossbar
  ctx.strokeStyle = '#2b2d32'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(P(7, -17).x, P(7, -17).y); ctx.lineTo(P(7, 17).x, P(7, 17).y); ctx.stroke();
  // the SLAB
  ctx.fillStyle = sketch ? PAPER : '#3d4047'; poly(blade()); ctx.fill();
  ctx.strokeStyle = sketch ? '#222' : '#1b1c20'; ctx.lineWidth = 1.6; ctx.stroke();
  if (!sketch) {
    for (const s of [1, -1]) {                                                                             // DOUBLE-EDGED: both sides sharpened
      ctx.fillStyle = '#6a7079'; poly([P(8, 13 * s), P(134, 13 * s), P(156, 0), P(134, 6 * s), P(8, 7 * s)]); ctx.fill();   // the bevel along the edge
      ctx.fillStyle = '#8c939c'; poly([P(8, 13 * s), P(134, 13 * s), P(156, 0), P(134, 11 * s), P(8, 11 * s)]); ctx.fill(); // the sharpened edge, catching the light
    }
    ctx.strokeStyle = '#2c2e34'; ctx.lineWidth = 1.4;                                                     // the ridge down the middle
    ctx.beginPath(); ctx.moveTo(P(10, 0).x, P(10, 0).y); ctx.lineTo(P(150, 0).x, P(150, 0).y); ctx.stroke();
    ctx.strokeStyle = '#25272c'; ctx.lineWidth = 1.1;                                                     // battle scars
    for (const [a1, c1, a2, c2] of [[40, -6, 47, -1], [78, -9, 83, -3], [112, -4, 120, 2], [60, 2, 64, 6]]) { ctx.beginPath(); ctx.moveTo(P(a1, c1).x, P(a1, c1).y); ctx.lineTo(P(a2, c2).x, P(a2, c2).y); ctx.stroke(); }
  }
  ctx.restore();
}
// COLTEN TRANSFORMED: a suit of glowing, see-through AURA ARMOR - helmet, pauldrons, breastplate and greaves
function drawAuraArmor(hip, shoulder, head, f) {
  const c = AURA_ARMOR.color, pulse = 0.55 + 0.2 * Math.sin(time * 9);
  const ux = (shoulder.x - hip.x) / TORSO, uy = (shoulder.y - hip.y) / TORSO, px = -uy, py = ux;
  ctx.save();
  ctx.globalAlpha *= pulse;
  ctx.fillStyle = c; ctx.strokeStyle = '#eafff2'; ctx.lineWidth = 2;
  // breastplate
  ctx.beginPath();
  ctx.moveTo(shoulder.x + px * 12, shoulder.y + py * 12); ctx.lineTo(shoulder.x - px * 12, shoulder.y - py * 12);
  ctx.lineTo(hip.x - px * 8 + ux * 6, hip.y - py * 8 + uy * 6); ctx.lineTo(hip.x + px * 8 + ux * 6, hip.y + py * 8 + uy * 6);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // pauldrons
  for (const s of [1, -1]) {
    ctx.beginPath(); ctx.ellipse(shoulder.x + px * 13 * s, shoulder.y + py * 13 * s - 2, 8, 6, Math.atan2(uy, ux), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  // helmet: a crested dome over the head
  ctx.beginPath(); ctx.arc(head.x, head.y - 1, 15, Math.PI * 1.02, Math.PI * 1.98); ctx.lineTo(head.x + 15, head.y + 3); ctx.lineTo(head.x - 15, head.y + 3); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(head.x - f * 4, head.y - 15); ctx.lineTo(head.x + f * 2, head.y - 27); ctx.lineTo(head.x + f * 6, head.y - 14); ctx.closePath(); ctx.fill(); ctx.stroke();
  // glow
  ctx.globalAlpha *= 0.4; ctx.lineWidth = 7; ctx.strokeStyle = c;
  ctx.beginPath(); ctx.arc(head.x, head.y - 1, 17, Math.PI * 1.02, Math.PI * 1.98); ctx.stroke();
  ctx.restore();
}

// A MUSCULAR arm: thick upper arm with a bicep bulge, slightly thinner forearm, and (for arms in front
// of the body) a dark edge so it stands out against his chest
function muscleLimb(root, [th, bend], l1, l2, f, W, col, edge) {
  if (sketch) { ctx.strokeStyle = col; return limb(root, [th, bend], l1, l2, f); }
  const mid = { x: root.x + Math.sin(th) * l1 * f, y: root.y + Math.cos(th) * l1 };
  const a2 = th - bend;
  const end = { x: mid.x + Math.sin(a2) * l2 * f, y: mid.y + Math.cos(a2) * l2 };
  const bi = { x: lerp(root.x, mid.x, 0.55), y: lerp(root.y, mid.y, 0.55) };
  const seg = (p, q, w) => { ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); };
  if (edge) {
    ctx.strokeStyle = edge; ctx.fillStyle = edge;
    seg(root, mid, W + 3); seg(mid, end, W);
    ctx.beginPath(); ctx.arc(bi.x, bi.y, W * 0.6 + 1.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = col; ctx.fillStyle = col;
  seg(root, mid, W); seg(mid, end, W - 3);
  ctx.beginPath(); ctx.arc(bi.x, bi.y, W * 0.6, 0, Math.PI * 2); ctx.fill();       // bicep
  ctx.beginPath(); ctx.arc(end.x, end.y, W * 0.42, 0, Math.PI * 2); ctx.fill();     // fist
}
// Lance's gi: a blue boot over the bottom of the lower leg
function giBoot(root, [th, bend], f, GI) {
  const mid = { x: root.x + Math.sin(th) * LEG_UP * f, y: root.y + Math.cos(th) * LEG_UP };
  const a2 = th - bend;
  const end = { x: mid.x + Math.sin(a2) * LEG_LOW * f, y: mid.y + Math.cos(a2) * LEG_LOW };
  const save = ctx.strokeStyle, w = ctx.lineWidth;
  ctx.strokeStyle = GI.blue; ctx.lineWidth = w + 1;
  ctx.beginPath(); ctx.moveTo(lerp(mid.x, end.x, 0.55), lerp(mid.y, end.y, 0.55)); ctx.lineTo(end.x, end.y); ctx.stroke();
  ctx.strokeStyle = save; ctx.lineWidth = w;
}
function limb(root, [th, bend], l1, l2, f) {
  const mid = { x: root.x + Math.sin(th) * l1 * f, y: root.y + Math.cos(th) * l1 };
  const a2 = th - bend;
  const end = { x: mid.x + Math.sin(a2) * l2 * f, y: mid.y + Math.cos(a2) * l2 };
  if (sketch) return inkLine([root, mid, end]);
  ctx.beginPath(); ctx.moveTo(root.x, root.y); ctx.lineTo(mid.x, mid.y); ctx.lineTo(end.x, end.y); ctx.stroke();
}

function line(a, b) {
  if (sketch) return inkLine([a, b]);
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
}

const FIG_OUTLINE = 4.5, FIG_OUTLINE_COLOR = '#0b0808';   // fighter outline: extra thickness / colour

// ---------------- ATTACK SMEARS ----------------
// Like the white crescent smears in an animated fight: while an attack is coming out, whichever hand or
// foot is whipping through the air fastest leaves a short, tapered white arc behind it.
const SMEAR = { minSpeed: 650, life: 0.085, width: 15 };
// Where a fighter's hands and feet are in the world right now (same maths as drawFigure)
function figureTips(p) {
  const pz = p.disp; if (!pz) return null;
  let f = p.face; if (pz.mirror) f = -f;
  const sc = (p.look && p.look.scale) || 1;
  const hipY = -(LEG_UP + LEG_LOW - 1) - pz.bob * LEG_SCALE;
  const sh = { x: Math.sin(pz.lean) * TORSO * f, y: hipY - Math.cos(pz.lean) * TORSO };
  const end = (r, [th, bend], l1, l2) => {
    const mx = r.x + Math.sin(th) * l1 * f, my = r.y + Math.cos(th) * l1, a2 = th - bend;
    return { x: mx + Math.sin(a2) * l2 * f, y: my + Math.cos(a2) * l2 };
  };
  const pts = { hA: end(sh, pz.armA, 16, 15), hB: end(sh, pz.armB, 16, 15),
                fA: end({ x: 0, y: hipY }, pz.legA, LEG_UP, LEG_LOW), fB: end({ x: 0, y: hipY }, pz.legB, LEG_UP, LEG_LOW) };
  const c = Math.cos(pz.spin || 0), s = Math.sin(pz.spin || 0);
  for (const k in pts) {
    let { x, y } = pts[k];
    if (pz.spin) { const dy = y - hipY; [x, y] = [x * c - dy * s, hipY + x * s + dy * c]; }
    pts[k] = { x: p.x + x * sc, y: p.y + y * sc };
  }
  return pts;
}
function updateSmear(p, dt) {
  const tr = p.smear || (p.smear = { pts: [], prev: null });
  for (const q of tr.pts) q.age += dt;
  while (tr.pts.length && tr.pts[0].age > SMEAR.life) tr.pts.shift();
  const a = p.action;
  const swinging = a && a.type === 'attack' && (a.phase === 'active' || (a.phase === 'end' && a.t < 0.04)) && !a.move.rapid && !a.move.beam;
  const tips = p.respawnTimer <= 0 ? figureTips(p) : null;
  if (swinging && tips && tr.prev && dt > 0) {
    let best = null, bv = 0;
    for (const k in tips) {                                 // the fastest-moving hand/foot (relative to his body)
      if (!tr.prev[k]) continue;                            // (a limb that wasn't there a moment ago: a weapon or a body change)
      const v = Math.hypot(tips[k].x - tr.prev[k].x - p.vx * dt, tips[k].y - tr.prev[k].y - p.vy * dt) / dt;
      if (v > bv) { bv = v; best = k; }
    }
    if (best && bv > SMEAR.minSpeed) {
      if (tr.key !== best && tr.pts.length) tr.pts.length = 0;   // a different limb: start a new smear
      tr.key = best;
      tr.pts.push({ x: tips[best].x, y: tips[best].y, age: 0 });
      if (tr.pts.length > 12) tr.pts.shift();
    }
  }
  tr.prev = tips;
}
function drawSmear(p) {
  const tr = p.smear;
  if (!tr || tr.pts.length < 3 || sketch) return;
  const P = tr.pts, n = P.length;
  // a crescent ribbon: thin at the oldest end, full width at the newest, fading out as it ages
  const L = [], R = [];
  for (let i = 0; i < n; i++) {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)];
    let dx = b.x - a.x, dy = b.y - a.y; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    const w = SMEAR.width * (i / (n - 1)) * (1 - P[i].age / SMEAR.life);
    L.push({ x: P[i].x - dy * w, y: P[i].y + dx * w }); R.push({ x: P[i].x + dy * w * 0.25, y: P[i].y - dx * w * 0.25 });
  }
  ctx.save();
  ctx.globalAlpha = 0.75;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(L[0].x, L[0].y);
  for (const q of L) ctx.lineTo(q.x, q.y);
  for (let i = n - 1; i >= 0; i--) ctx.lineTo(R[i].x, R[i].y);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

// CLONE CROWDS (big lobbies full of Colbalias): past CLONE_CROWD clones on screen, each one is drawn LITE (see drawFighter)
const CLONE_CROWD = 8;
let cloneCrowdFrame = -1, cloneCrowdOn = false;
// SHADOW CLONE COLOURS: they match the outfit Colbalias has on. His normal look: a pitch-black silhouette with a dark red
// rim (his crimson). An alt: a silhouette in that outfit's own colour, with a rim a shade off it (the eyes stay demon red;
// the wind-up flash is white on dark clones, black on light ones).
const hexMix = (a, b, k) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
// HOW COLBALIAS'S CLONES LOOK: 'copy' = exact copies of him (his outfit, his colours). 'shadow' = the OLD look, kept as a
// backup - a silhouette in his outfit's colours with burning red eyes that flash on the wind-up (see cloneScheme below).
const CLONE_ART = 'copy';
function cloneScheme(c) {
  const o = c.owner, L = o && o.look, base = CHARACTERS.COLBALIAS.look;
  // RED clones for his red-armoured outfits (CLASSIC and DARK); BLACK clones only for the two black skins (BLACK, LIGHT BLACK)
  const altName = o && o.alt ? (altList('COLBALIAS')[o.alt - 1] || {}).name : null;
  if (!L || !/^#[0-9a-f]{6}$/i.test(L.body || '') || (L.body === base.body && L.headColor === base.headColor) || altName === 'DARK')
    return { fill: '#3a0606', rim: '#b01010', eye: '#ff3030', flash: '#ffffff', flash2: '#ffb0b0' };
  const b = L.body, lum = [1, 3, 5].reduce((s, i, k) => s + parseInt(b.slice(i, i + 2), 16) * [0.299, 0.587, 0.114][k], 0) / 255;
  return lum > 0.5 ? { fill: hexMix(b, '#000000', 0.06), rim: hexMix(b, '#000000', 0.38), eye: '#ff2020', flash: '#000000', flash2: '#5a0a0a' }
                   : { fill: hexMix(b, '#000000', 0.35), rim: hexMix(b, '#ffffff', 0.18), eye: '#ff2020', flash: '#ffffff', flash2: '#ffb0b0' };
}
const cloneCrowd = () => { if (cloneCrowdFrame !== time) { cloneCrowdFrame = time; let n = 0; for (const f of fighters) if (f.minion) n++; cloneCrowdOn = n > CLONE_CROWD; } return cloneCrowdOn; };
const cloneLite = new WeakMap();
// (the old shadow clones: no coat either - you can't see it on a silhouette. The COPY clones keep their armour: only the smoke goes)
const cloneLiteLook = L => { if (!L) return L; let q = cloneLite.get(L); if (!q) { q = CLONE_ART === 'copy' ? { ...L, smoke: false } : { ...L, madara: false, smoke: false }; cloneLite.set(L, q); } return q; };
const cloneRim = new WeakMap();
const cloneRimLook = L => { if (!L) return L; let q = cloneRim.get(L); if (!q) { q = { ...L, madara: false, smoke: false, longHair: false, demonEyes: false, sage: false }; cloneRim.set(L, q); } return q; };
let buryDrawing = null;                                             // (just for drawing - never kept on the fighter, where it would count as part of the match online)
function drawFighter(p) {
  if (p.hbPinned) return;                                          // (Hunter Ball party: OUT this round)
  const inScene = p.action && p.action.type === 'leeVictim' && p.action.buryY !== undefined;   // (...in the floor at the end of Colby's comeback)
  if ((p.buryT > 0 || inScene) && buryDrawing !== p) {                  // BURIED: only the top of them sticks out of the floor
    const floorY = inScene ? p.action.buryY : p.buryFloor;
    buryDrawing = p; ctx.save(); ctx.beginPath(); ctx.rect(p.x - 300, floorY - 900, 600, 900); ctx.clip();
    try { drawFighter(p); } finally { ctx.restore(); buryDrawing = null; }
    ctx.fillStyle = '#6b5440'; ctx.beginPath(); ctx.ellipse(p.x, floorY, 30, 7, 0, Math.PI, 0); ctx.fill();
    return;
  }
  const a = p.action;
  if (a && a.type === 'uiDash' && a.phase === 'vanish') return;   // (Lance mid-Embodied-Light: gone - just the streak of light)
  if (clashIsLight(a)) return;                                     // (mid-clash: too fast to see, just a beam of light - drawClashLight)
  if (a && a.type === 'cOnePunch') return;                         // (Colten's One Punch draws him itself - the close-up, the GIANT)
  if (brAboard(p)) return;                                         // (Captain Heel, out on his ship's deck: drawBroadside draws him)
  if (a && a.type === 'mzUlt') return;                             // (Sevon's in the MEGAZORD)
  if (a && a.type === 'hakaiVictim') return;
  if (p.jarred) return;                                            // (sealed in the Old Man's jar - the jar's drawn instead: drawEcw)
  if (a && (a.type === 'reaperGod' || a.type === 'rgEcho') && a.hideC) return;              // (God of Combat: mid-blitz he's only his after-images)                       // (Colby's HAKAI draws them itself - coming apart)
  if (a && a.type === 'taunt' && p.look && p.look.pirateHat) {         // Captain Heel's taunt skits: barrel / anchor / bones
    drawHeelTauntProps(p, a);
    if (a.bones) { drawBonePile(p, a); return; }
  }
  const tired = a && a.level > 0;
  const intangible = isIntangible(p) && p.invuln <= 0 && !sceneHeld(p) && !(a && ['shipUlt', 'broadside', 'sunFrozen', 'clash', 'thrown', 'ultSeq', 'ultVictim', 'ultBeam', 'flameDragon', 'uiTransform', 'hL3Cut', 'ss1Cut', 'tsukuyomi', 'hDome', 'tsukuVictim', 'hDomeVictim', 'sgCut', 'sgVictim', 'fxSac', 'fxFrozen', 'leeUlt', 'leeVictim', 'madVictim', 'hGrindCut'].includes(a.type)) && !(a && a.move && (a.move.dragonFist || a.move.finalExp));   // not dodging
  const blink = p.invuln > 0 && Math.floor(p.invuln * 12) % 2 === 0;
  const charging = a && a.type === 'attack' && a.phase === 'charge';
  const chargeFlash = charging && Math.floor(p.anim * 16) % 2 === 0;

  let tint = null;
  if (p.hitFlash > 0) tint = '#ffffff';                                  // flash white when hit
  else if (intangible) tint = tired ? '#6e6e78' : '#cdb79a';
  else if (a && a.type === 'timeStop') tint = a.bind ? '#ff8a6a' : a.hell ? '#5a1414' : '#9d8fd6';   // (God Bind: god-red)   // frozen in time: lavender-grey (Hellwave: scorched blood-red)
  else if (chargeFlash) tint = p.energy;
  // Sketch: hit = red pen, dodging = pencil grey, charging = yellow highlighter
  if (sketch && tint) tint = p.hitFlash > 0 ? '#c0392b' : intangible ? (tired ? '#b0b0b0' : '#8c8c8c') : '#e0a400';

  if (p.dodgeCount > dodgeFree(p) && Math.random() < 0.15) burst(p.x, p.y - p.h, SWEAT, 1, Math.PI / 2, 0.8, 150);

  // Z vanish: almost invisible while air-dodging, with a faint flicker as you zip across
  const vanished = intangible && a && a.type === 'air' && !(p.look && p.look.rollDodge);   // (Colten ROLLS instead)
  const alpha = p.phaseT > 0 ? 0.32 + 0.12 * Math.sin(time * 14) : blink ? 0.45 : vanished ? (Math.floor(p.anim * 40) % 3 === 0 ? 0.28 : 0.06) : intangible ? 0.75 : 1;   // (Hailie incorporeal: a flickering ghost of herself)
  // Ki AURA: flickers around ki fighters while charging, firing ki or flying
  const powered = p.look && p.look.aura && a && (a.type === 'flydash' || charging || a.type === 'ultBeam' ||
    (a.type === 'attack' && (a.move.rapid || a.move.beam) && a.phase !== 'end') ||
    (ult && ult.user === p && ult.phase === 'final'));                      // ultimate charge-up
  if (p.minion) {                                                           // CLONES: a single cheap aura (not 2 full ones each)
    if (!sketch && ((p.owner && p.owner.transformed) || p.transformed)) drawAura(p, p.scyClone ? '#8a6bff' : '#ff1a1a', false, 1.05, 0.55);
  } else {
  if ((p.transformed && !p.hForm) || p.lanceForm) drawAura(p, auraColor(p), true);   // (Lance's forms stay on with an empty meter)
  if (p.hForm && !sketch) drawHunterAura(p);                         // HUNTER'S RAGE FORMS: a huge aura (green + lightning when Legendary)
  if (p.lanceForm === 2 && !p.ssg) drawSsj2Arcs(p);                           // SUPER SAIYAN 2: lightning round the aura
  if (a && a.type === 'kiCharge' && !sketch) drawKiCharge(p);       // Lance's ki charge
  if (a && a.type === 'attack' && a.move.auraBurst && a.phase !== 'end' && !sketch) {   // Lance's AURA BURST: the aura blows out round him
    const k = a.phase === 'startup' ? 0.3 : 0.3 + 0.7 * clamp(a.t / a.move.active, 0, 1);
    drawAura(p, kiColorNow(p), true, 1.3 + 1.6 * k, 1.0 - 0.3 * k);
  }
  if (p.transformed && p.ui) drawUiWisps(p);
  if (p.transformed && p.look && p.look.sage && !p.minion && !(p.sageCD > 0) && !sketch) drawSageWisps(p);   // Sage Mode: the auto dodge is ready                       // TRANSFORMED: big, constant aura (everyone)
  if (godSpeed(p) && !sketch) drawGodSpeedArcs(p);                          // Colby's GOD SPEED: electricity crackling all over him
  else if (powered) drawAura(p);
  else if (p.look && p.look.bossAura) {                                     // the final boss always smoulders
    // HELLFIRE SHOT stored (not being charged right now): his aura tells you. Partly charged = it burns a
    // bit bigger and brighter. FULLY charged = it swells up and THROBS like a heartbeat, flashing white-hot
    // at the edge and crackling with red lightning.
    const stored = !(a && a.charging) ? (p.cshot || 0) : 0;
    const base = (p.demon || 0) >= 100 ? 0.75 : 0.4;
    if (stored >= 1) {
      const beat = Math.pow(0.5 + 0.5 * Math.sin(time * 9), 2), sc = 1.12 + 0.16 * beat;
      drawAura(p, beat > 0.5 ? '#ff2a2a' : '#ff5a2a', true, sc, 0.85 + 0.15 * beat);
      if (!sketch) {
        ctx.save(); ctx.globalAlpha = 0.25 + 0.6 * beat; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
        spikyAuraPath(p.x, p.y - 46, 30 * sc, 52 * sc, 30 * sc, 0); ctx.stroke(); ctx.restore();
      }
      if (Math.random() < 0.12) bolt(p.x + (Math.random() - 0.5) * 40, p.y - 50 - Math.random() * 30, Math.random() * Math.PI * 2, 40, 0.07, Math.random() < 0.5 ? '#ff2a2a' : '#ffffff');
    } else drawAura(p, p.look.bossAura, false, 1.0 + 0.15 * stored, base + 0.35 * stored);
  }
  }
  if (p.tc) drawAura(p, TC.color, !p.transformed);                                // SEVON: TOTAL CONCENTRATION - a flame aura
  if (p.kaioken) for (let k = 0; k < Math.min(2, p.kaioken); k++) drawAura(p, KAIOKEN.color, !p.transformed && k === 0);   // (x3 / x10: a bigger, double aura)                // KAIOKEN: red aura (on top of Super Saiyan's gold)
  if (p.minion && !p.mirror && !p.scyClone && CLONE_ART === 'copy') {                      // CLONES AS EXACT COPIES of him: drawn just like Colbalias himself, in his outfit
    const windup = a && a.type === 'attack' && a.phase === 'startup';
    const fadeIn = p.strikeClone ? 1 : clamp((CLONE.life - p.life) / 0.15, 0, 1), fadeOut = clamp(p.life / 0.6, 0, 1), al = alpha * Math.min(fadeIn, fadeOut);
    const fig = figureOf(p); if (cloneCrowd()) { fig.look = cloneLiteLook(fig.look); fig.crowd = p; }   // (a crowd of them: drawn lite)
    if (!sketch && !pixelMode) drawFigure(fig, { alpha: al * 0.95, tint: FIG_OUTLINE_COLOR, outline: FIG_OUTLINE });
    drawFigure(fig, { alpha: al, tint, bladeOf: p });
    if (windup && !sketch) {                                 // (the tell stays: a little glint over its head as it winds up)
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(snap(p.x - 2), snap(p.y - p.h - 22), 4, 10); ctx.fillRect(snap(p.x - 2), snap(p.y - p.h - 9), 4, 4);
    }
  } else if (p.minion && !p.mirror && !p.scyClone) {                                       // (COLBY's MIRROR isn't a shadow clone - it's drawn as itself, below)
    const CS = cloneScheme(p);                                             // (in the colours of the outfit Colbalias has on)
    // SHADOW CLONE: a pitch-black silhouette with burning red eyes. Its eyes FLASH WHITE during the wind-up
    // of every attack - the tell that a hit is coming.
    const windup = a && a.type === 'attack' && a.phase === 'startup';
    const fadeIn = p.strikeClone ? 1 : clamp((CLONE.life - p.life) / 0.15, 0, 1), fadeOut = clamp(p.life / 0.6, 0, 1);   // (J-string clones pop in at once)
    // (A CROWD of them - big lobbies, lots of Colbalias: drawn LITE - no coat, no smoke. On a pitch-black silhouette you can't
    //  see the coat anyway, and it's most of the cost of drawing one. A handful of clones: full detail, as always.)
    const fig = figureOf(p), crowd = cloneCrowd(); if (crowd) fig.look = cloneLiteLook(fig.look);
    if (!sketch && !pixelMode) drawFigure(crowd ? { ...fig, look: cloneRimLook(fig.look) } : fig, { alpha: alpha * 0.8 * Math.min(fadeIn, fadeOut), tint: CS.rim, outline: FIG_OUTLINE });   // the rim (a crowd: round the bare body only)
    drawFigure(fig, { alpha: alpha * 0.92 * Math.min(fadeIn, fadeOut), tint: tint || (sketch ? '#333333' : CS.fill),
      eye: windup ? (Math.floor(p.anim * 30) % 2 ? CS.flash : CS.flash2) : CS.eye });
    if (windup && !sketch) {                                 // + a little glint over its head
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(snap(p.x - 2), snap(p.y - p.h - 22), 4, 10); ctx.fillRect(snap(p.x - 2), snap(p.y - p.h - 9), 4, 4);
    }
  } else {
    // OUTLINE: a dark, slightly fatter silhouette behind the fighter so they always read clearly against
    // the background and each other (the thick-bodied, high-contrast look of an animated stick fight)
    if (!sketch && !pixelMode && !vanished) drawFigure(figureOf(p), { alpha: alpha * 0.95, tint: p.mirror ? '#c0101e' : p.scyClone ? '#8a6bff' : p.ultBall && ultBallMode() ? ubOutline() : FIG_OUTLINE_COLOR, outline: p.ultBall && ultBallMode() ? FIG_OUTLINE * 2.2 : FIG_OUTLINE });   // (holding an ULT BALL: a glowing purple outline)   // (COLBY's MIRROR: a blood-red outline - so it's never mistaken for him)
    drawFigure(figureOf(p), { alpha, tint: vanished ? (sketch ? '#8c8c8c' : p.energy) : tint, bladeOf: p,
      eye: charging || (a && a.type === 'attack' && a.mult > 1.3) ? '#fff3a8' : null });
    if (a && a.type === 'flameDragon' && a.phase !== 'follow' && !sketch) drawNinthBlaze(p, a);   // Sevon's NINTH FORM: his body fills with flame
  }

  // Frozen in time: a clock face around them with its hand ticking down how long is left
  if (a && a.type === 'timeStop' && a.bind) drawGodBind(p, a);    // Lance's God Bind: held in a red aura
  else if (a && a.type === 'timeStop') {
    const cx = p.x, cy = p.y - 48, R = 62, left = 1 - a.t / a.dur;
    ctx.save();
    ctx.strokeStyle = a.hell ? DEMON_METER.color : TIME_STOP.color; ctx.lineWidth = 3; ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
    for (let k = 0; k < 12; k++) {
      const an = k / 12 * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(an) * (R - 7), cy + Math.sin(an) * (R - 7)); ctx.lineTo(cx + Math.cos(an) * R, cy + Math.sin(an) * R); ctx.stroke();
    }
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
    const ha = -Math.PI / 2 + (1 - left) * Math.PI * 2;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ha) * (R - 12), cy + Math.sin(ha) * (R - 12)); ctx.stroke();
    ctx.restore();
  }
  // Scythe throw telegraph: a bright glint flashing on the raised blade
  if (a && a.type === 'attack' && a.move.throwScythe && a.phase === 'startup' && a.t > 0.12) {
    const gx = p.x - p.face * 14, gy = p.y - 128, s = 10 + Math.sin(p.anim * 40) * 4;
    ctx.save(); ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.9;
    ctx.beginPath(); ctx.moveTo(gx, gy - s * 1.6); ctx.lineTo(gx + 3, gy - 3); ctx.lineTo(gx + s * 1.6, gy); ctx.lineTo(gx + 3, gy + 3);
    ctx.lineTo(gx, gy + s * 1.6); ctx.lineTo(gx - 3, gy + 3); ctx.lineTo(gx - s * 1.6, gy); ctx.lineTo(gx - 3, gy - 3); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // Ranged charge: energy ball growing in the hand (not for weapon swings like Colby's scythe)
  // Colbalias's HELLFIRE SHOT: the orb between his palms - only while he's actively charging it
  // (once it's stored, the orb is hidden and his aura shows it instead)
  if ((p.cshot || 0) > 0 && !p.minion && a && a.charging) {
    const c = p.cshot, full = c >= 1, chg = a && a.charging;
    const hx = p.x + p.face * (chg ? 28 : 22), hy = p.y - (chg ? 64 : 60);
    const r = snap(4 + 11 * c + (full ? Math.sin(time * 14) * 1.5 : 0));
    ctx.save();
    ctx.fillStyle = sketch ? 'rgba(192,57,43,0.25)' : `rgba(255,30,30,${0.25 + 0.15 * Math.sin(time * 10)})`;
    ctx.beginPath(); ctx.arc(hx, hy, r * 1.9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = sketch ? '#c0392b' : '#ff2a2a'; ctx.beginPath(); ctx.arc(hx, hy, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd6d0'; ctx.beginPath(); ctx.arc(hx, hy, r * 0.45, 0, Math.PI * 2); ctx.fill();
    if (full && Math.floor(time * 8) % 2) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(hx, hy, r + 4, 0, Math.PI * 2); ctx.stroke(); }
    ctx.restore();
  }
  if (a && a.type === 'attack' && a.btn === 'spc' && (a.phase === 'charge' || a.phase === 'startup') && !(p.look && p.look.scythe3d) && !a.move.chargeShot && !a.move.masenko && !a.move.hBall && !kameInHand(p)) {   // (the MASENKO's ball is over his forehead - drawMasenkoOrbs; a KAMEHAMEHA's is in his hand - js/47; HUNTER's is in his palm - drawHunterBalls)
    const r = snap((6 + 15 * clamp(a.charge / MAX_CHARGE, 0, 1)) *
                   (1 + (a.move.overcharge ? clamp((a.charge - MAX_CHARGE) / OVERCHARGE_TIME, 0, 1) : 0)));   // overcharge: ball keeps growing
    ctx.fillStyle = sketch ? '#f2d24b' : kiColor(p);
    ctx.beginPath(); ctx.arc(p.x + p.face * 30, p.y - 66, r / 2, 0, Math.PI * 2); ctx.fill();
    if (sketch) { ctx.strokeStyle = inkOf(p); ctx.lineWidth = 2; ctx.stroke(); }
    else {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(p.x + p.face * 30, p.y - 66, r / 4, 0, Math.PI * 2); ctx.fill();
    }
  }

  // CHIDORI: a sphere of blue lightning wrapped around his front fist while the Annihilator charges up
  if (a && a.type === 'attack' && a.move.chidori && (a.phase === 'charge' || a.phase === 'startup') && !p.minion) {
    const fist = chidoriFist(p);
    const c = a.phase === 'charge' ? clamp(a.charge / MAX_CHARGE, 0, 1) : 0.15;
    const r = 9 + 13 * c + Math.sin(time * 30) * 1.5;
    ctx.save();
    const red = !!a.move.chidoriRed;                       // Colbalias's RED Chidori
    const gl = ctx.createRadialGradient(fist.x, fist.y, 0, fist.x, fist.y, r * 2.8);
    gl.addColorStop(0, red ? 'rgba(255, 220, 220, 0.6)' : 'rgba(220, 250, 255, 0.55)');
    gl.addColorStop(0.45, red ? 'rgba(255, 40, 40, 0.32)' : 'rgba(90, 195, 255, 0.28)');
    gl.addColorStop(1, red ? 'rgba(160, 0, 0, 0)' : 'rgba(40, 110, 255, 0)');
    ctx.fillStyle = gl;
    ctx.beginPath(); ctx.arc(fist.x, fist.y, r * 2.8, 0, Math.PI * 2); ctx.fill();
    // arcs of lightning whipping around the orb
    ctx.strokeStyle = red ? '#ff8080' : '#bfeaff'; ctx.lineWidth = 2; ctx.globalAlpha = 0.9;
    for (let k = 0; k < 3; k++) {
      const a0 = time * (9 + k * 3) + k * 2.1;
      ctx.beginPath();
      for (let i = 0; i <= 4; i++) {
        const aa = a0 + i * 0.42, rr = r * (1.2 + Math.random() * 0.55);
        const px = fist.x + Math.cos(aa) * rr, py = fist.y + Math.sin(aa) * rr;
        if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#eaf9ff';
    ctx.beginPath(); ctx.arc(fist.x, fist.y, r * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  if (p.shielding && p.look && p.look.auraShield) {
    // Lance doesn't use a bubble: his aura flares up around him. Bigger when the shield is fresh,
    // shrinking as it wears down; a bright edge shows it's protecting him.
    const hp = clamp(p.shieldHP / SHIELD_MAX, 0, 1);
    const sc = 1.05 + 0.55 * hp;
    drawAura(p, kiColor(p), true, sc, 0.6);              // (drawn over him, so a bit see-through)
    ctx.save(); ctx.globalAlpha = 0.45 + 0.3 * hp; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
    spikyAuraPath(p.x, p.y - 46, 30 * sc, 52 * sc, 30 * sc, 0); ctx.stroke();       // bright spiky edge = protected
    ctx.restore();
  } else if (p.shielding && p.look && p.look.swordShield) {
    // SEVON: no bubble - a CIRCLE OF FLAMING SWORD CUTS. The blade's spun so fast round him it leaves a wheel of fire
    // arcs; it's big and bright when the guard's fresh, smaller and dimmer as it wears down.
    const hp = clamp(p.shieldHP / SHIELD_MAX, 0, 1), r = 30 + 32 * hp, cx = p.x, cy = p.y - 46;
    ctx.save(); ctx.lineCap = 'round';
    if (!sketch) {
      const g = ctx.createRadialGradient(cx, cy, r * 0.3, cx, cy, r * 1.15);
      g.addColorStop(0, 'rgba(255,176,46,0.05)'); g.addColorStop(0.75, 'rgba(255,122,26,' + (0.18 + 0.12 * hp) + ')'); g.addColorStop(1, 'rgba(224,48,30,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r * 1.15, 0, Math.PI * 2); ctx.fill();
    }
    const spin = time * 14;
    for (let i = 0; i < 6; i++) {                                // six sword cuts chasing each other round the circle
      const a0 = spin + i * Math.PI / 3;
      for (const [w, col, al] of sketch ? [[2.5, inkOf(p), 1]] : [[9, '#e0301e', 0.35], [5, '#ff7a1a', 0.7], [2, '#fff3a8', 1]]) {
        ctx.globalAlpha = al * (0.55 + 0.45 * hp); ctx.strokeStyle = col; ctx.lineWidth = w;
        ctx.beginPath(); ctx.arc(cx, cy, r - (i % 2) * 5, a0, a0 + 0.75); ctx.stroke();
      }
    }
    ctx.restore();
    if (!sketch && realRandom() < 0.6) {                         // embers thrown off the edge
      const an = realRandom() * Math.PI * 2;
      particles.push({ x: cx + Math.cos(an) * r, y: cy + Math.sin(an) * r, vx: -Math.sin(an) * 180, vy: Math.cos(an) * 180 - 60,
                       life: 0.25, max: 0.25, size: 2, color: SEVON_FIRE[(realRandom() * 4) | 0], type: 'bit', grav: -150 });
    }
  } else if ((p.shielding || (p.action && p.action.type === 'attack' && p.action.move && p.action.move.cCounter && p.action.fx === 'stance')) && p.look && p.look.stormShield && !sketch) {   // COLTEN: a rectangular STORM SHIELD, braced in front of him
    const hp = clamp(p.shieldHP / SHIELD_MAX, 0, 1), sc = (p.look.scale || 1), x = p.x + p.face * 24 * sc, y = p.y - 50 * sc, w = 15 * sc, h = 40 * sc;
    ctx.save(); ctx.globalAlpha = 0.55 + 0.45 * hp;
    ctx.fillStyle = '#d8a838'; ctx.fillRect(x - w - 2, y - h - 2, w * 2 + 4, h * 2 + 4);
    ctx.fillStyle = '#1f6b2c'; ctx.fillRect(x - w, y - h, w * 2, h * 2);
    ctx.fillStyle = '#0f3a17'; ctx.fillRect(x - w + 3, y - h + 3, 4, h * 2 - 6);
    ctx.fillStyle = '#d8a838';                                       // the aquila on its face
    ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.lineTo(x - w * 0.8, y - 14); ctx.lineTo(x - w * 0.6, y - 2); ctx.lineTo(x, y + 6); ctx.lineTo(x + w * 0.6, y - 2); ctx.lineTo(x + w * 0.8, y - 14); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(160,230,255,' + (0.5 * hp) + ')'; ctx.lineWidth = 2; ctx.strokeRect(x - w - 4, y - h - 4, w * 2 + 8, h * 2 + 8);   // (its power field)
    if (hp < 0.6) { ctx.strokeStyle = '#0b0b0b'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x - w * 0.5, y - h * 0.6); ctx.lineTo(x + 2, y - h * 0.1); ctx.lineTo(x - 3, y + h * 0.4); ctx.stroke(); }
    ctx.restore();
  } else if (p.shielding && sketch) {             // sketch: a dashed pen circle
    const r = 22 + 38 * (p.shieldHP / SHIELD_MAX);
    ctx.strokeStyle = inkOf(p); ctx.lineWidth = 2.5;
    ctx.setLineDash([10, 7]);
    ctx.beginPath(); ctx.arc(p.x + (hash(boilFrame()) - 0.5) * 2, p.y - 40, r, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  } else if (p.shielding) {
    const r = 22 + 38 * (p.shieldHP / SHIELD_MAX);
    ctx.fillStyle = p.energy;
    ctx.globalAlpha = 0.25;
    ctx.beginPath(); ctx.arc(p.x, p.y - 40, r, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.8;
    ctx.strokeStyle = p.energy; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p.x, p.y - 40, r, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
  }

  if (p.halo > 0 && sketch) {
    ctx.strokeStyle = inkOf(p); ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 6, 38, 7, 0, 0, Math.PI * 2); ctx.stroke();
  } else if (p.halo > 0) {
    ctx.fillStyle = '#fff3a8';
    ctx.fillRect(snap(p.x - 36), snap(p.y + 3), 72, 6);
    ctx.fillStyle = p.energy;
    ctx.fillRect(snap(p.x - 27), snap(p.y + 9), 54, 3);
  }
}

// Flickering flame-shaped aura around the body
// DBZ-style spiky aura outline: an oval with sharp flame spikes all up the sides and over the top
// (pointing outward and rising), smooth along the bottom. Spikes flicker in length every frame.
function spikyAuraPath(cx, cy, w, h, spike, seed) {
  const n = 34;                                            // points around the oval (half are spike tips)
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = Math.PI / 2 + (i / n) * Math.PI * 2;         // start at the bottom, go all the way round
    const ex = Math.cos(a), ey = Math.sin(a);              // point on the oval (ey < 0 = upper half)
    const bx = cx + ex * w, by = cy + ey * h;
    const upness = clamp(-ey * 0.9 + 0.35, 0, 1);          // spikes grow toward the top, none at the bottom
    const tip = i % 2 === 1;
    let len = 0;
    if (tip && upness > 0) len = spike * upness * (0.65 + 0.45 * Math.abs(Math.sin(time * 26 + i * 1.9 + seed)));
    let dx = ex, dy = ey - 0.9 * upness;                   // tips lean upward like rising flames
    const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
    const px = tip ? bx + dx * len : cx + ex * w * 0.97, py = tip ? by + dy * len : cy + ey * h * 0.97;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}
function drawHunterAura(p) {
  const F = HUNTER_FORMS[p.hForm], S = hScale(p) * 0.92;
  ctx.save(); ctx.translate(p.x, p.y); ctx.scale(S, S); ctx.translate(-p.x, -p.y);
  drawAura(p, F.aura, true, 1.25 + (p.transformed ? 0.15 : 0));
  ctx.restore();
  if (F.arcs && Math.random() < 0.18) bolt(p.x + (Math.random() - 0.5) * 50 * S, p.y - 10 - Math.random() * 90 * S, Math.random() * Math.PI * 2, 18 + Math.random() * 26, 0.05, Math.random() < 0.5 ? '#ffffff' : F.aura);
}
function drawAura(p, col = kiColor(p), big = false, scale = null, alphaMul = 1) {
  const cx = p.x, cy = p.y - 46, s = scale || (big ? 1.25 : 1);
  ctx.save();
  if (sketch) {
    ctx.strokeStyle = big ? 'rgba(200,150,0,0.75)' : 'rgba(30,60,140,0.65)'; ctx.lineWidth = 2;
    spikyAuraPath(cx, cy, 30 * s, 52 * s, 26 * s, 0); ctx.stroke();
    ctx.restore(); return;
  }
  const w = 30 * s, h = 52 * s;
  // 1) outer spiky flame in the aura's color
  ctx.globalAlpha = (big ? 0.5 : 0.36) * alphaMul;
  ctx.fillStyle = col;
  if (p.minion) {                                       // COLBALIAS'S CLONES: one cheap layer - no glow, no sparks (4 of them add up)
    spikyAuraPath(cx, cy, w, h, 30 * s, 0); ctx.fill(); ctx.restore(); return;
  }
  spikyAuraPath(cx, cy, w, h, 30 * s, 0); ctx.fill();
  // 2) a lighter inner layer of shorter spikes
  ctx.globalAlpha = (big ? 0.42 : 0.3) * alphaMul;
  ctx.fillStyle = '#fff6c2';
  spikyAuraPath(cx, cy + 4 * s, w * 0.78, h * 0.82, 16 * s, 3.1); ctx.fill();
  // 3) soft white glowing core (the bright middle in the reference)
  const g = ctx.createRadialGradient(cx, cy + 4 * s, 2, cx, cy + 4 * s, h * 0.85);
  g.addColorStop(0, 'rgba(255,255,255,' + (0.55 * alphaMul) + ')');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.globalAlpha = 1; ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(cx, cy + 4 * s, w * 0.8, h * 0.85, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (Math.random() < 0.5) particles.push({ x: cx + (Math.random() - 0.5) * 40, y: p.y - Math.random() * 30, vx: 0, vy: -260,
                                            life: 0.3, max: 0.3, size: 1, color: col, type: 'bit', grav: -200 });
  if (big && Math.random() < 0.06) bolt(cx + (Math.random() - 0.5) * 30, cy, Math.random() * Math.PI * 2, 35, 0.06, '#ffffff');   // crackling sparks
}

function drawGhosts() {
  // Colored after-images, like the motion smears in the animation. Each one is a whole figure to draw, so only the
  // newest 30 are drawn (PERFORMANCE quality: every other one, newest 14)
  if (typeof drawOmDecoys === 'function') drawOmDecoys();       // (THE OLD MAN's Z vanish smoke doubles)
  const low = lowQuality(), max = low ? 14 : partyMatch() ? PARTY.ghosts : 30;
  for (let i = Math.max(0, ghosts.length - max * (low ? 2 : 1)); i < ghosts.length; i += low ? 2 : 1) {
    const g = ghosts[i];
    if (sketch) drawFigure(g.fig, { alpha: (g.life / g.max) * 0.35, tint: '#9a9a9a' });   // pencil ghost lines
    else drawFigure(g.fig, { alpha: (g.life / g.max) * 0.45, tint: g.color || g.fig.color });
  }
}

// Sketch versions of the effects: red-ink blood dots, ink scribbles, pencil smudges
function drawParticlesSketch() {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const p of particles) {
    if (p.type === 'beamfx') { drawBeam(p); continue; }   // ultimate Kamehameha
    const a = Math.max(0, p.life / p.max);
    if (p.type === 'bit') {
      ctx.fillStyle = BLOOD.includes(p.color) ? '#b3261e' : '#2a2a2a';
      ctx.globalAlpha = BLOOD.includes(p.color) ? 1 : 0.7;
      ctx.beginPath(); ctx.arc(p.x, p.y, 1.4 + p.size * 1.2, 0, Math.PI * 2); ctx.fill();
    } else if (p.type === 'bolt') {
      ctx.globalAlpha = a > 0.5 ? 1 : a * 2;
      ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 2;
      inkLine(p.pts.map(q => ({ x: q[0], y: q[1] })));
    } else if (p.type === 'streak') {
      ctx.globalAlpha = a * 0.6; ctx.strokeStyle = '#555'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.ax * 0.05, p.y - p.ay * 0.05); ctx.stroke();
    } else if (p.type === 'smoke') {
      ctx.globalAlpha = Math.min(1, a * 1.6) * 0.85; ctx.fillStyle = '#fbfbfb'; ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (p.type === 'dust') {
      ctx.globalAlpha = a * 0.6; ctx.strokeStyle = '#7a7a7a'; ctx.lineWidth = 1.5;
      const r = p.r * (0.6 + (1 - a));
      ctx.beginPath(); ctx.arc(p.x, p.y - r, r, 0, Math.PI * 1.7); ctx.stroke();
    } else if (p.type === 'ring') {
      ctx.globalAlpha = a; ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r * 1.6, p.r * 0.4, 0, 0, Math.PI * 2); ctx.stroke();
    } else if (p.type === 'slash') {
      // Ink slash stroke
      const dx = Math.cos(p.ang) * p.len / 2, dy = Math.sin(p.ang) * p.len / 2;
      ctx.globalAlpha = a; ctx.strokeStyle = '#111'; ctx.lineWidth = 2 + 5 * a;
      ctx.beginPath(); ctx.moveTo(p.x - dx, p.y - dy); ctx.lineTo(p.x + dx, p.y + dy); ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (p.type === 'impact') {
      // Comic-style ink starburst
      ctx.globalAlpha = 1; ctx.strokeStyle = '#111'; ctx.lineWidth = 3;
      for (let i = 0; i < 10; i++) {
        const ang = i / 10 * Math.PI * 2 + hash(i + p.x) * 0.3;
        const r1 = p.r * 0.5, r2 = p.r * (1.2 + hash(i * 3 + p.y) * 0.8);
        ctx.beginPath(); ctx.moveTo(p.x + Math.cos(ang) * r1, p.y + Math.sin(ang) * r1);
        ctx.lineTo(p.x + Math.cos(ang) * r2, p.y + Math.sin(ang) * r2); ctx.stroke();
      }
    }
  }
  ctx.globalAlpha = 1;
}

function drawParticles() {
  if (sketch) return drawParticlesSketch();
  const thin = particles.length > (lowQuality() ? 200 : partyMatch() ? PARTY.bits : Infinity);   // PERFORMANCE quality: lots of sparks = draw every other one
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    if (p.type === 'beamfx') { drawBeam(p); continue; }   // ultimate Kamehameha
    if (thin && (i & 1) && p.type === 'bit') continue;
    const a = Math.max(0, p.life / p.max);
    if (p.type === 'bit') {
      ctx.fillStyle = p.color;
      const s = (pixelMode ? PIX : 3) * p.size;
      ctx.fillRect(snap(p.x), snap(p.y), s, s);
    } else if (p.type === 'bolt') {
      // Lightning: thick colored stroke with a white core
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.globalAlpha = a > 0.5 ? 1 : a * 2;
      for (const [w, c] of [[7, p.color], [3, '#ffffff']]) {
        ctx.lineWidth = w; ctx.strokeStyle = c;
        ctx.beginPath(); ctx.moveTo(p.pts[0][0], p.pts[0][1]);
        for (const q of p.pts) ctx.lineTo(q[0], q[1]);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (p.type === 'streak') {
      ctx.fillStyle = '#cdb79a';
      ctx.globalAlpha = a * 0.7;
      const n = 4;
      for (let i = 0; i < n; i++) ctx.fillRect(snap(p.x - p.ax * 0.012 * i), snap(p.y - p.ay * 0.012 * i), PX(), PX());
      ctx.globalAlpha = 1;
    } else if (p.type === 'smoke') {
      ctx.globalAlpha = Math.min(1, a * 1.6) * 0.9;
      if (pixelMode) { ctx.fillStyle = '#e8e8e8'; const s = snap(p.r * 1.6) || PIX; ctx.fillRect(snap(p.x - s / 2), snap(p.y - s / 2), s, s); }
      else {
        ctx.fillStyle = '#9a9aa2'; ctx.beginPath(); ctx.arc(p.x + 2, p.y + 3, p.r, 0, Math.PI * 2); ctx.fill();   // (shadowed underside)
        ctx.fillStyle = '#f2f2f4'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (p.type === 'dust') {
      ctx.fillStyle = '#b39a7f';
      ctx.globalAlpha = a * 0.8;
      const s = snap(p.r * (0.5 + a * 0.5)) || PIX;
      ctx.fillRect(snap(p.x), snap(p.y) - s, s, s);
      ctx.globalAlpha = 1;
    } else if (p.type === 'ring') {
      ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = a; ctx.lineWidth = 3;
      ctx.strokeRect(snap(p.x - p.r * 1.6), snap(p.y - p.r * 0.4), snap(p.r * 3.2), snap(p.r * 0.8) || PIX);
      ctx.globalAlpha = 1;
    } else if (p.type === 'slash') {
      // Slash streak: a sharp white blade-line with a red edge, thinning as it fades
      const dx = Math.cos(p.ang) * p.len / 2, dy = Math.sin(p.ang) * p.len / 2;
      const w = 2 + 10 * a;
      ctx.globalAlpha = Math.min(1, a * 1.5);
      ctx.fillStyle = '#d63a2a';
      ctx.beginPath();
      ctx.moveTo(p.x - dx, p.y - dy);
      ctx.lineTo(p.x - Math.sin(p.ang) * w, p.y + Math.cos(p.ang) * w);
      ctx.lineTo(p.x + dx, p.y + dy);
      ctx.lineTo(p.x + Math.sin(p.ang) * w * 0.4, p.y - Math.cos(p.ang) * w * 0.4);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(p.x - dx, p.y - dy);
      ctx.lineTo(p.x - Math.sin(p.ang) * w * 0.55, p.y + Math.cos(p.ang) * w * 0.55);
      ctx.lineTo(p.x + dx, p.y + dy);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (p.type === 'impact' && pixelMode) {
      // Blocky starburst at the hit point (pixel art style)
      ctx.fillStyle = '#ffffff';
      const r = p.r;
      ctx.fillRect(snap(p.x - r), snap(p.y) - 3, snap(r * 2), 6);
      ctx.fillRect(snap(p.x) - 3, snap(p.y - r), 6, snap(r * 2));
      ctx.fillStyle = '#ffd23f';
      ctx.fillRect(snap(p.x - r * 0.5), snap(p.y - r * 0.5), snap(r), snap(r));
    } else if (p.type === 'impact') {
      // Anime hit flash: a sharp 8-point white starburst with a bright core, popping out and fading
      const r = p.r, rot = p.rot || 0;
      ctx.globalAlpha = Math.min(1, a * 1.6);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      for (let k = 0; k < 16; k++) {
        const ang = rot + k / 16 * Math.PI * 2, rr = k % 2 ? r * 0.22 : r * (k % 4 ? 0.7 : 1.15);
        const px = p.x + Math.cos(ang) * rr, py = p.y + Math.sin(ang) * rr;
        if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      }
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff3a8'; ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.22, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    } else if (p.type === 'hitline') {
      // Speed line flying off a hit: a thin white needle, thick at the front, tapering behind
      const dx = Math.cos(p.ang), dy = Math.sin(p.ang), w = 3.2 * a + 0.6;
      ctx.globalAlpha = Math.min(1, a * 1.5);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(p.x + dx * 6, p.y + dy * 6);
      ctx.lineTo(p.x - dy * w, p.y + dx * w);
      ctx.lineTo(p.x - dx * p.len, p.y - dy * p.len);
      ctx.lineTo(p.x + dy * w, p.y - dx * w);
      ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
}

// Kamehameha beam: glowing column with a white-hot core and a round head
// LANCE'S ULTIMATE as a proper KAMEHAMEHA: a blazing sphere at his hand, a beam with a white-hot core and
// rippling blue edges, swirling energy rings racing down it, and a big bulb of energy at its head
function drawKameBeam(s) {
  const k = clamp(s.life / s.max, 0, 1), fade = k < 0.2 ? k / 0.2 : 1;
  const w = s.w * (0.92 + Math.sin(time * 50) * 0.06) * fade;
  const x0 = s.x, x1 = s.x + s.dir * s.len, d = s.dir;
  const edge = (side, mul) => {                                  // a wavy edge along the beam
    const pts = [];
    for (let x = 0; x <= s.len; x += 24) {
      const ripple = 1 + 0.09 * Math.sin(x * 0.045 - time * 40) + 0.05 * Math.sin(x * 0.11 + time * 23);
      pts.push([x0 + d * x, s.y + side * (w * mul / 2) * ripple]);
    }
    return pts;
  };
  const body = (mul, col, al) => {
    ctx.globalAlpha = al * fade; ctx.fillStyle = col;
    const top = edge(-1, mul), bot = edge(1, mul).reverse();
    ctx.beginPath(); [...top, ...bot].forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(x1, s.y, w * mul * 0.62, 0, Math.PI * 2); ctx.fill();          // the bulb at its head
    ctx.beginPath(); ctx.arc(x0, s.y, w * mul * 0.7, 0, Math.PI * 2); ctx.fill();           // the sphere at his hand
  };
  ctx.save();
  body(1.9, s.color, 0.18);                                     // wide glow
  body(1.35, s.color, 0.4);
  body(1.0, s.mouth ? '#3be05a' : '#6cc8ff', 0.9);                // the beam (Hunter's roar: green)
  body(0.55, s.mouth ? '#d8ffd8' : '#dff5ff', 1);
  body(0.28, '#ffffff', 1);                                     // white-hot core
  // swirling energy rings racing down the beam
  ctx.globalAlpha = 0.7 * fade; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
  for (let x = (time * 1400) % 150; x < s.len - 40; x += 150) {
    ctx.beginPath(); ctx.ellipse(x0 + d * x, s.y, 9, w * 0.62, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // crackle round the head
  if (Math.random() < 0.6) { ctx.globalAlpha = fade; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
    const a0 = Math.random() * Math.PI * 2; ctx.beginPath(); ctx.arc(x1, s.y, w * 0.8 + Math.random() * 20, a0, a0 + 1.2); ctx.stroke(); }
  ctx.restore();
}
// the Kamehameha ball growing in his cupped hand while he charges the ultimate
function drawKameCharge() {
  for (const f of fighters) {
    const a = f.action;
    if (!a || a.type !== 'ultBeam' || a.phase !== 'charge' || f.respawnTimer > 0) continue;
    const U = CHARACTERS[f.char].ult, c = clamp(a.t / U.windTime, 0, 1);
    const x = f.x - f.face * 14, y = f.y - 48, r = 6 + 30 * c + Math.sin(time * 40) * 2;   // cupped back at his hip ("KA-ME-HA-ME...")
    ctx.save();
    for (const [mul, col, al] of [[2.2, kiColor(f), 0.18], [1.5, kiColor(f), 0.45], [1, U.fkBeam ? '#ffd23f' : '#9be7ff', 0.95], [0.55, '#ffffff', 1]]) {
      ctx.globalAlpha = al; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r * mul, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 0.8; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) { const a0 = time * 12 + i * 2.1; ctx.beginPath(); ctx.arc(x, y, r * 1.3, a0, a0 + 0.9); ctx.stroke(); }
    ctx.restore();
  }
}
function drawFkBeam(s) {                                           // PROMINENCE BURN: a raging TORRENT of fire, not a neat beam - billows of flame
  const k = clamp(s.life / s.max, 0, 1), fade = k < 0.12 ? k / 0.12 : 1, L = s.len, x0 = s.x, d = s.dir, W = s.w * fade, T = time;   // streaming out of him, swelling,
  if (L < 2 || W < 1) return;                                                                                                 // churning and spilling sideways as they go
  const gap = 22, n = Math.ceil(L / gap) + 2, span = n * gap;
  const puff = (i, layer) => {
    const sd = i * 7.13 + layer * 31.7, sp = 1300 + 700 * hash(sd);
    const along = (i * gap + T * sp + hash(sd + 1) * gap) % span; if (along > L) return null;
    const grow = 0.5 + 0.9 * Math.min(1, along / 650);                                           // (it fans out the further it goes)
    const lat = (Math.sin(T * 7 + i * 2.3 + layer) * 0.32 + Math.sin(T * 13.7 + i * 0.9) * 0.18 + (hash(sd + 2) - 0.5) * 0.5) * W * grow * 0.55;
    return { x: x0 + d * along, y: s.y + lat, g: grow, a: along < 50 ? along / 50 : along > L - 30 ? Math.max(0.3, (L - along) / 30) : 1, h: hash(sd + 3) };
  };
  ctx.save();
  // smoke and soot curling off the edges
  ctx.fillStyle = '#2a1410';
  for (let i = 0; i < n; i += 2) { const p = puff(i, 9); if (!p || p.x * d < (x0 + d * 160) * d) continue;
    ctx.globalAlpha = 0.16 * p.a; ctx.beginPath(); ctx.arc(p.x, p.y + (p.h - 0.5) * W * 0.5 * p.g - W * 0.25 * p.g, W * 0.42 * p.g, 0, Math.PI * 2); ctx.fill(); }
  ctx.globalCompositeOperation = 'lighter';
  for (const [layer, col, al, rs] of [[0, '#a8140a', 0.32, 0.62], [1, '#e8380e', 0.38, 0.5], [2, '#ff7a1a', 0.42, 0.38], [3, '#ffb53a', 0.5, 0.26], [4, '#ffe9a0', 0.55, 0.14]]) {
    ctx.fillStyle = col;
    for (let i = 0; i < n; i++) { const p = puff(i, layer); if (!p) continue;
      ctx.globalAlpha = al * p.a; ctx.beginPath(); ctx.arc(p.x, layer >= 3 ? s.y + (p.y - s.y) * 0.35 : p.y, W * rs * p.g * (0.7 + 0.6 * p.h), 0, Math.PI * 2); ctx.fill(); }
  }
  // where it's SHOVING forward: a churning wall of fire
  const hx = x0 + d * L;
  for (let q = 0; q < 7; q++) { const a = T * 9 + q * 0.9, r = W * (0.45 + 0.25 * Math.sin(T * 17 + q * 2));
    ctx.globalAlpha = 0.32; ctx.fillStyle = q % 2 ? '#ff5a14' : '#ffb02e';
    ctx.beginPath(); ctx.arc(hx + d * Math.cos(a) * W * 0.25, s.y + Math.sin(a) * W * 0.55, r, 0, Math.PI * 2); ctx.fill(); }
  // ...and pouring out of him: white-hot
  for (const [r, col, al] of [[0.75, '#ff7a1a', 0.5], [0.5, '#ffd23f', 0.7], [0.28, '#ffffff', 0.9]]) { ctx.globalAlpha = al; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x0, s.y, W * r * (0.9 + 0.15 * Math.sin(T * 40)), 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
let kameInHand = () => false;   // (js/47: is his Kamehameha's ball being drawn in his 3D hand? Then the flat one in front of him isn't)
const KAME_PUSH = 0.09;   // (how long the push takes: the ball's still in his hand, then the beam shoots out of it)
function drawBeam(s) {
  if (stageDef.chamber && !s.vdir && !s.lapped && (s.x + s.dir * s.len < CHAMBER.l || s.x + s.dir * s.len > CHAMBER.r)) {   // TIME CHAMBER: out one side, in the other
    ctx.save(); ctx.beginPath(); ctx.rect(CHAMBER.l, -4000, CHAMBER.r - CHAMBER.l, 9000); ctx.clip();
    for (const dx of [0, -s.dir * (CHAMBER.r - CHAMBER.l)]) drawBeam({ ...s, x: s.x + dx, lapped: true });
    ctx.restore(); return;
  }
  if (s.vdir) {                                                     // aimed up / down: draw it as a straight beam, turned
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.vdir * Math.PI / 2);
    const turned = { ...s, x: 0, y: 0, dir: 1, vdir: 0 };
    drawBeam(turned); ctx.restore(); return;
  }
  if (s.fkBeam && !sketch) return drawFkBeam(s);
  if (s.ult && !sketch) return drawKameBeam(s);
  const k = clamp(s.life / s.max, 0, 1), fade = k < 0.2 ? k / 0.2 : 1;
  const w = s.w * (0.8 + Math.sin(time * 60) * 0.1) * fade;
  const x0 = s.x, x1 = s.x + s.dir * s.len;
  ctx.save();
  if (sketch) {
    ctx.strokeStyle = s.owner ? inkOf(s.owner) : '#111'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x0, s.y - w / 2); ctx.lineTo(x1, s.y - w / 2); ctx.moveTo(x0, s.y + w / 2); ctx.lineTo(x1, s.y + w / 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(x1, s.y, w * 0.7, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1.5;
    for (let x = Math.min(x0, x1); x < Math.max(x0, x1); x += 14) { ctx.beginPath(); ctx.moveTo(x, s.y - w / 3); ctx.lineTo(x + 8, s.y + w / 3); ctx.stroke(); }
    ctx.restore(); return;
  }
  for (const [mul, col, al] of [[1.6, s.color, 0.25], [1.0, s.color, 0.85], [0.45, '#ffffff', 1]]) {
    ctx.globalAlpha = al * fade;
    ctx.fillStyle = col;
    ctx.fillRect(Math.min(x0, x1), s.y - (w * mul) / 2, Math.abs(x1 - x0), w * mul);
    ctx.beginPath(); ctx.arc(x1, s.y, (w * mul) * 0.75, 0, Math.PI * 2); ctx.fill();      // beam head
    ctx.beginPath(); ctx.arc(x0, s.y, (w * mul) * 0.55, 0, Math.PI * 2); ctx.fill();      // glow at the hand
  }
  ctx.restore();
}

function drawProjectiles() {
  if (cannon.on && fighters[0].respawnTimer <= 0 && cannon.timer < 0.4 && Math.floor(cannon.timer * 20) % 2) {
    const x = cannon.side < 0 ? 6 : W - 6;
    ctx.fillStyle = '#f0a818';
    for (let k = 0; k < 6; k++) ctx.fillRect(snap(x - cannon.side * k * 3) - (cannon.side < 0 ? 0 : PIX), snap(cannon.y - 15 + k * 3), PIX, snap(30 - k * 6));
  }
  if (!sketch) drawKameCharge();                                // Lance's ultimate: the ki ball growing in his hand
  for (const f of fighters) if (f.action && f.action.type === 'uiTransform') drawUiKame(f);   // Lance's UI cutscene Kamehameha
  for (const s of projectiles) if (s.scyProxy) { } else if (s.kind === 'amaShot') drawAmaShot(s); else if (s.kind === 'fkBurn') drawFkBurn(s); else if (s.psBeam) drawPsBeam(s); else if (s.kunai) drawKunaiShot(s); else if (s.kind === 'beam') drawBeam(s); else if (s.kind === 'tile') drawTile(s); else if (s.kind === 'disc') drawDisc(s); else if (s.kind === 'dragon') drawDragon(s); else if (s.kind === 'tiger') drawTiger(s); else if (s.kind === 'batarang') drawBatarang(s); else if (s.kind === 'fkPillar') drawFkPillar(s); else if (s.kind === 'fkPatch') drawFkPatch(s); else if (s.kind === 'fkBomb') drawFkBomb(s); else if (s.kind === 'fkArc') drawFkArc(s);
  drawFkAuras(); drawOmCb(); drawColtenShields(); drawColtenFury(); if (typeof drawJrKanji === 'function') drawJrKanji(); if (typeof drawMasenkoOrbs === 'function') drawMasenkoOrbs(); drawColtenShips(); drawMzBlasts(); drawMadMeteors(); drawUltBall();   // (the 火 kanji on his Cross Slash is gone - drawColtenKanji is kept but unused)
  if (sketch) {                          // pen-drawn energy balls with a scribbled fill
    ctx.lineCap = 'round';
    for (const s of projectiles) {
      if (s.cBolt || s.cShell) { drawColtenRound(s); continue; }
      if (s.fkWave || s.kind === 'amaShot' || s.scyProxy) continue;
      if (s.kind === 'fkBurn' || s.kind === 'fkPillar' || s.kind === 'fkPatch' || s.kind === 'fkBomb' || s.kind === 'fkArc' || s.kind === 'beam' || s.kind === 'disc' || s.kind === 'dragon' || s.kind === 'tiger' || s.kind === 'batarang' || s.kind === 'tile' || s.kunai) continue;
      const ink = s.owner ? inkOf(s.owner) : '#7a4b00';
      ctx.strokeStyle = ink;
      if (s.kind === 'wave') {
        const d = Math.sign(s.vx);
        ctx.lineWidth = 3;
        for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(s.x - d * k * 10, s.y, s.r + k * 2, -Math.PI / 2, Math.PI / 2, d < 0); ctx.stroke(); }
        continue;
      }
      ctx.fillStyle = PAPER; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let k = -s.r * 0.6; k <= s.r * 0.6; k += 4) { ctx.moveTo(s.x + k - 3, s.y + s.r * 0.5); ctx.lineTo(s.x + k + 3, s.y - s.r * 0.5); }
      ctx.stroke();
      ctx.globalAlpha = 0.5; ctx.lineWidth = 1.5;          // motion lines behind it
      ctx.beginPath(); ctx.moveTo(s.x - s.vx * 0.03, s.y - s.vy * 0.03 - 4); ctx.lineTo(s.x - s.vx * 0.06, s.y - s.vy * 0.06 - 4);
      ctx.moveTo(s.x - s.vx * 0.03, s.y - s.vy * 0.03 + 4); ctx.lineTo(s.x - s.vx * 0.06, s.y - s.vy * 0.06 + 4); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    return;
  }
  for (const s of projectiles) {
    if (s.kind === 'fkBurn' || s.kind === 'fkPillar' || s.kind === 'fkPatch' || s.kind === 'fkBomb' || s.kind === 'fkArc' || s.kind === 'beam' || s.kind === 'disc' || s.kind === 'dragon' || s.kind === 'tiger' || s.kind === 'batarang' || s.kind === 'tile' || s.kunai) continue;
    if (s.fkWave || s.kind === 'amaShot' || s.scyProxy) continue;   // (Flame King's floor fire: it's drawn as the fire itself)
    if (s.burnAtk) { drawBurnAttack(s); continue; }
    if (s.electric) { drawThunderBolt(s); continue; }
    if (s.cBolt || s.cShell) { drawColtenRound(s); continue; }   // (Colten's bolts, .50 cal rounds and artillery shells: real ammo, not energy)
    if (s.plasma) {                                                // COLTEN's PLASMA: a blue-white ball with a hot glow and a fading streak
      for (let i = 0; i < s.trail.length; i++) { const t = s.trail[i], kk = i / s.trail.length; ctx.globalAlpha = 0.35 * kk; ctx.fillStyle = '#2a8cff'; ctx.beginPath(); ctx.arc(t.x, t.y, s.r * (0.4 + 0.5 * kk), 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 1; const gg = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 1.9);
      gg.addColorStop(0, '#ffffff'); gg.addColorStop(0.35, '#bff0ff'); gg.addColorStop(0.6, 'rgba(79,200,255,0.9)'); gg.addColorStop(1, 'rgba(42,140,255,0)');
      ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 1.9, 0, Math.PI * 2); ctx.fill();
      if (Math.random() < 0.3) bolt(s.x, s.y, Math.random() * Math.PI * 2, s.r * 2, 0.05, '#bff0ff');
      continue;
    }
    s.trail.forEach((t, i) => {
      const k = i / s.trail.length;
      ctx.fillStyle = s.color; ctx.globalAlpha = k * 0.5;
      const r = snap(s.r * k) || PIX;
      ctx.fillRect(snap(t.x) - r / 2, snap(t.y) - r / 2, r, r);
    });
    ctx.globalAlpha = 1;
    if (s.kind === 'wave') {
      const d = Math.sign(s.vx);
      ctx.fillStyle = s.color;
      for (let k = 0; k < 5; k++) ctx.fillRect(snap(s.x + d * k * 4), snap(s.y - s.r + k * 5), PIX * 2, snap(s.r * 2 - k * 10) || PIX);
      continue;
    }
    ctx.fillStyle = s.color;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 0.5, 0, Math.PI * 2); ctx.fill();
    if (Math.random() < 0.3) bolt(s.x, s.y, Math.random() * Math.PI * 2, s.r * 2.5, 0.05, s.color);   // crackle
  }
  drawHellLightning();
}
// COLBALIAS'S SHOTS (his and his clones' - the Hell Missile, the Hellfire Shot): wrapped in an aura of RED LIGHTNING,
// jagged arcs crackling round them and flicking back off the tail
const HELL_LIGHTNING = { core: '#ff1a1a', glow: 'rgba(255,30,30,0.35)', hot: '#ffd0d0' };
function drawHellLightning() {
  if (sketch) return;
  for (const s of projectiles) {
    const o = s.owner;
    if (!o || o.char !== 'COLBALIAS' || s.kind === 'beam' || s.scyProxy || s.clash || !(s.r > 0)) continue;
    const R = s.r * 1.9 + 6, d = Math.sign(s.vx || 1);
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const g = ctx.createRadialGradient(s.x, s.y, s.r * 0.6, s.x, s.y, R * 1.2);   // the red glow round it
    g.addColorStop(0, HELL_LIGHTNING.glow); g.addColorStop(1, 'rgba(255,30,30,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s.x, s.y, R * 1.2, 0, Math.PI * 2); ctx.fill();
    const arcs = 3 + Math.round(clamp(s.r / 8, 0, 3));
    for (let k = 0; k < arcs; k++) {                          // jagged arcs: some round it, some streaming off the back
      const tail = k % 2 === 1;
      let a0 = tail ? Math.PI * (d > 0 ? 1 : 0) + (Math.random() - 0.5) * 1.2 : Math.random() * Math.PI * 2;
      let px = s.x + Math.cos(a0) * s.r * 0.8, py = s.y + Math.sin(a0) * s.r * 0.8;
      const pts = [[px, py]], segs = 4, len = tail ? R * 1.6 : R;
      for (let j = 0; j < segs; j++) {
        a0 += (Math.random() - 0.5) * 1.4;
        px += Math.cos(a0) * len / segs; py += Math.sin(a0) * len / segs;
        pts.push([px, py]);
      }
      for (const [w, col] of [[4.5, HELL_LIGHTNING.core], [1.6, HELL_LIGHTNING.hot]]) {
        ctx.strokeStyle = col; ctx.lineWidth = w; ctx.globalAlpha = w > 2 ? 0.85 : 1;
        ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let j = 1; j < pts.length; j++) ctx.lineTo(pts[j][0], pts[j][1]); ctx.stroke();
      }
    }
    ctx.restore();
  }
}

// COLTEN'S AMMO: a BOLT (a stubby brass shell with its little rocket burning out the back), a .50 CAL round (a long brass
// bullet on a white-hot tracer line) and the gunship's ARTILLERY SHELLS (big olive-drab shells, nose down, trailing smoke)
function drawColtenRound(s) {
  const ang = Math.atan2(s.vy, s.vx);
  if (s.trail.length > 1) {                                          // the streak / smoke behind it
    const t0 = s.trail[0];
    if (s.cShell) {
      for (let i = 0; i < s.trail.length; i++) { const t = s.trail[i], k = i / s.trail.length;
        ctx.globalAlpha = 0.35 * k; ctx.fillStyle = '#9a9a9a'; ctx.beginPath(); ctx.arc(t.x, t.y - 6, 4 + 6 * (1 - k), 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 1;
    } else {
      const g = ctx.createLinearGradient(t0.x, t0.y, s.x, s.y); g.addColorStop(0, 'rgba(255,220,120,0)'); g.addColorStop(1, s.cFifty ? 'rgba(255,255,230,0.95)' : 'rgba(255,170,60,0.85)');
      ctx.strokeStyle = g; ctx.lineWidth = s.cFifty ? 4 : 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(t0.x, t0.y); ctx.lineTo(s.x, s.y); ctx.stroke();
    }
  }
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(ang);
  const poly = (pts, fill) => { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = '#1a1208'; ctx.lineWidth = 1.2; ctx.stroke(); };
  if (s.nuke) {                                                      // THE NUKE: a fat olive bomb, nose down, with its fins and yellow band
    poly([[-30, -14], [10, -14], [30, -6], [34, 0], [30, 6], [10, 14], [-30, 14]], '#5a6438');
    poly([[10, -14], [30, -6], [34, 0], [30, 6], [10, 14]], '#3e4528');
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(-14, -14, 7, 28); ctx.fillStyle = '#1a1a1a'; ctx.beginPath(); ctx.arc(-1, 0, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd23f'; for (let k2 = 0; k2 < 3; k2++) { const an = k2 * Math.PI * 2 / 3; ctx.beginPath(); ctx.moveTo(-1, 0); ctx.arc(-1, 0, 5, an - 0.5, an + 0.5); ctx.closePath(); ctx.fill(); }   // (the trefoil)
    poly([[-30, -14], [-44, -24], [-40, -6]], '#3e4528'); poly([[-30, 14], [-44, 24], [-40, 6]], '#3e4528'); poly([[-30, -4], [-46, 0], [-30, 4]], '#3e4528');
  } else if (s.cShell) {                                             // ARTILLERY SHELL
    poly([[-18, -7], [6, -7], [20, 0], [6, 7], [-18, 7]], '#5d6b3a');
    poly([[6, -7], [20, 0], [6, 7]], '#3a3d33');
    ctx.fillStyle = '#d9a441'; ctx.fillRect(-14, -7, 4, 14); ctx.fillStyle = '#e8c64a'; ctx.fillRect(-4, -7, 2, 14);
    poly([[-18, -7], [-24, -11], [-22, -3]], '#3a3d33'); poly([[-18, 7], [-24, 11], [-22, 3]], '#3a3d33');   // (tail fins)
  } else if (s.cFifty) {                                             // .50 CAL ROUND
    poly([[-11, -3], [4, -3], [12, 0], [4, 3], [-11, 3]], '#d9a441');
    poly([[4, -3], [12, 0], [4, 3]], '#b8642a');
  } else {                                                           // BOLT
    ctx.fillStyle = 'rgba(255,140,40,0.9)'; ctx.beginPath(); ctx.moveTo(-6, -3); ctx.lineTo(-17 - Math.random() * 6, 0); ctx.lineTo(-6, 3); ctx.closePath(); ctx.fill();   // its rocket
    ctx.fillStyle = '#fff3a8'; ctx.beginPath(); ctx.moveTo(-6, -1.5); ctx.lineTo(-11, 0); ctx.lineTo(-6, 1.5); ctx.closePath(); ctx.fill();
    poly([[-7, -4], [3, -4], [9, 0], [3, 4], [-7, 4]], '#d9a441');
    poly([[3, -4], [9, 0], [3, 4]], '#7a7f88');
    ctx.fillStyle = '#5a3a14'; ctx.fillRect(-5, -4, 2, 8);
  }
  ctx.restore();
}
// Colby's THUNDER BOLT: a glowing ball of lightning dragging a jagged, crackling tail (like PK Thunder's)
function drawThunderBolt(s) {
  const T = s.trail, n = T.length;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (n > 1) {
    for (const [w, col, a] of [[12, s.color, 0.35], [5, s.color, 0.85], [2, '#ffffff', 1]]) {   // glow, body, white-hot core
      ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = w;
      ctx.beginPath();
      T.forEach((p, i) => {
        const k = i / (n - 1), j = (1 - k) * 7;                  // (more jagged toward the end of the tail)
        const x = p.x + (Math.random() - 0.5) * j, y = p.y + (Math.random() - 0.5) * j;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      });
      ctx.lineTo(s.x, s.y); ctx.stroke();
    }
  }
  ctx.globalAlpha = 0.35; ctx.fillStyle = s.color;               // the ball
  ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 1.9, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 0.55, 0, Math.PI * 2); ctx.fill();
  if (Math.random() < 0.5) bolt(s.x, s.y, Math.random() * Math.PI * 2, s.r * 3, 0.05, Math.random() < 0.5 ? '#ffffff' : s.color);
}
// The black & white impact frame: everything goes black, fighters turn white, lightning bursts out.
function drawImpactFrame() {
  // Fill the whole screen first, then draw the fighters/lightning through the camera
  const inv = impactAt && impactAt.invert, fire = impactAt && impactAt.fire && !sketch;
  ctx.fillStyle = sketch ? (inv ? '#111' : PAPER) : fire ? (inv ? '#ff7a1a' : '#1c0300') : (inv ? '#ffffff' : '#000000');
  ctx.fillRect(-OX - 60, -OY - 60, SW + 120, SH + 120);
  ctx.save();
  applyCamera(ctx);
  drawImpactFrameWorld();
  ctx.restore();
}

function drawImpactFrameWorld() {
  if (sketch) {
    // Sketch impact frame: blank page (or a solid-ink page when inverted), manga burst lines from the hit
    const inv = impactAt && impactAt.invert;
    ctx.fillStyle = inv ? '#111' : PAPER; ctx.fillRect(-50, -50, W + 100, H + 100);
    if (impactAt) {
      ctx.strokeStyle = inv ? PAPER : '#111'; ctx.lineCap = 'round';
      for (let i = 0; i < 40; i++) {
        const ang = i / 40 * Math.PI * 2;
        const r1 = 60 + hash(i) * 50, r2 = 700;
        ctx.lineWidth = 1 + hash(i * 7) * 4;
        ctx.beginPath(); ctx.moveTo(impactAt.x + Math.cos(ang) * r1, impactAt.y + Math.sin(ang) * r1);
        ctx.lineTo(impactAt.x + Math.cos(ang) * r2, impactAt.y + Math.sin(ang) * r2); ctx.stroke();
      }
    }
    for (const f of (ult && ult.scene ? [ult.target, ult.user] : fighters)) if (f.respawnTimer <= 0) drawFigure(figureOf(f), { tint: inv ? PAPER : '#000000' });
    return;
  }
  // Normal: black screen, white fighters. Inverted: white screen, black fighters (alternates on clash beats).
  // FIRE (Aiden): a scorched dark-red screen, blazing orange silhouettes and flames instead of lightning.
  const inv = impactAt && impactAt.invert, fire = impactAt && impactAt.fire;
  const bg = fire ? (inv ? '#ff7a1a' : '#1c0300') : inv ? '#ffffff' : '#000000';
  const fg = fire ? (inv ? '#1c0300' : '#ffb02e') : inv ? '#000000' : '#ffffff';
  const spark = fire ? ['#ff3d0a', '#ffd23f', '#ff7a1a'] : null;
  ctx.fillStyle = bg;
  ctx.fillRect(-50, -50, W + 100, H + 100);
  if (impactAt && impactAt.focus) {
    // Manga focus lines: thin wedges rushing in from the edges toward the impact point
    ctx.fillStyle = fire ? (inv ? 'rgba(28,3,0,0.8)' : 'rgba(255,110,20,0.7)') : inv ? 'rgba(0,0,0,0.85)' : 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 70; i++) {
      const ang = i / 70 * Math.PI * 2 + Math.random() * 0.05;
      const r1 = 170 + Math.random() * 120, r2 = 1500, w = 0.006 + Math.random() * 0.012;
      ctx.beginPath();
      ctx.moveTo(impactAt.x + Math.cos(ang) * r1, impactAt.y + Math.sin(ang) * r1);
      ctx.lineTo(impactAt.x + Math.cos(ang - w) * r2, impactAt.y + Math.sin(ang - w) * r2);
      ctx.lineTo(impactAt.x + Math.cos(ang + w) * r2, impactAt.y + Math.sin(ang + w) * r2);
      ctx.fill();
    }
  }
  for (const f of (ult && ult.scene ? [ult.target, ult.user] : fighters)) if (f.respawnTimer <= 0) drawFigure(figureOf(f), { tint: fg });
  if (impactAt) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // Lightning: in one direction for normal hits, in every direction for clashes
    const n = impactAt.all ? 14 : 9;
    for (let i = 0; i < n; i++) {
      const ang = impactAt.all ? (i / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.3
                               : impactAt.ang + (i - 4) * 0.35 + (Math.random() - 0.5) * 0.2;
      const len = (impactAt.all ? 160 : 200) + Math.random() * 330;
      ctx.strokeStyle = spark ? spark[i % 3] : i % 3 === 0 ? fg : '#ffd23f';
      ctx.lineWidth = (fire ? 6 : 3) + Math.random() * 9;              // (fire: thicker, like licking flames)
      ctx.beginPath(); ctx.moveTo(impactAt.x, impactAt.y);
      for (let k = 1; k <= 6; k++) {
        ctx.lineTo(impactAt.x + Math.cos(ang) * len * k / 6 + (Math.random() - 0.5) * 50,
                   impactAt.y - Math.sin(ang) * len * k / 6 + (Math.random() - 0.5) * 50);
      }
      ctx.stroke();
    }
    // Blinding core
    ctx.fillStyle = fire ? '#ff7a1a' : '#ffd23f';
    ctx.beginPath(); ctx.arc(impactAt.x, impactAt.y, (impactAt.all ? 20 : 30) * (fire ? 1.4 : 1), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = fire ? '#ffe066' : fg;
    ctx.beginPath(); ctx.arc(impactAt.x, impactAt.y, impactAt.all ? 11 : 18, 0, Math.PI * 2); ctx.fill();
  }
}

function drawKO() {
  for (const k of koFlashes) {
    const a = k.t / 0.6;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(k.x, k.y);
    ctx.rotate(Math.atan2(cam.y - k.y, cam.x - k.x));     // beam points back toward the middle of the view
    if (sketch) {                                   // ink speed lines
      ctx.strokeStyle = '#111';
      for (let i = 0; i < 7; i++) {
        ctx.lineWidth = 2 + i % 3;
        const y = (i - 3) * 18 * a;
        ctx.beginPath(); ctx.moveTo(20 + i * 10, y); ctx.lineTo(700, y * 2.5); ctx.stroke();
      }
      ctx.restore();
      continue;
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, -40 * a, 700, 80 * a);
    ctx.fillStyle = k.color;
    ctx.fillRect(0, -70 * a, 700, 15 * a);
    ctx.fillRect(0, 55 * a, 700, 15 * a);
    ctx.restore();
  }
}

// Turn the low-res frame into palette-limited, dithered pixel art.
function pixelate() {
  const img = ctx.getImageData(0, 0, LW, LH);
  const d = img.data;
  for (let y = 0; y < LH; y++) {
    for (let x = 0; x < LW; x++) {
      const i = (y * LW + x) * 4;
      const t = BAYER[((y & 3) << 2) | (x & 3)] * DITHER;
      const r = clamp(d[i] + t, 0, 255), g = clamp(d[i + 1] + t, 0, 255), b = clamp(d[i + 2] + t, 0, 255);
      const p = LUT[((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3)];
      d[i] = PR[p]; d[i + 1] = PG[p]; d[i + 2] = PB[p];
    }
  }
  ctx.putImageData(img, 0, 0);
}

