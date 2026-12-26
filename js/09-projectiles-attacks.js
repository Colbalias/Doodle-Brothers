// ---------------- Projectiles ----------------
// (a VERY fast shot - the .50 cal - moves further than a body is wide in one frame: check the whole path it covered, not just
//  where it ended up, so it can't skip straight over someone)
function shotTouches(s, t, dt) {
  if (s.breech) {                                                  // (just fired: anyone stood inside the barrel)
    const d = Math.sign(s.vx) || 1, mx = s.x - s.vx * dt;
    for (let u = 0; u <= s.breech; u += 14) if (circleHitsFighter(mx - d * u, s.y, s.r + 4, t)) return true;
  }
  const n = Math.min(8, Math.ceil(Math.hypot(s.vx, s.vy) * dt / 16));
  if (n <= 1) return circleHitsFighter(s.x, s.y, s.r, t);
  for (let k = 0; k < n; k++) { const u = k / n; if (circleHitsFighter(s.x - s.vx * dt * u, s.y - s.vy * dt * u, s.r, t)) return true; }
  return false;
}
function spawnShot(f, s, mult) {
  projectiles.push({
    owner: f, x: f.x + s.x * f.face, y: f.y + s.y, vx: s.vx * f.face, vy: s.vy,
    r: s.r, dmg: s.dmg * (f.char === 'COLBALIAS' ? COLBALIAS_TUNE.dmg : 1),   // (Colbalias's shots hit soft too)
    base: s.base, growth: s.growth, angle: s.angle, mult: mult * powerOf(f),
    life: s.life, kind: s.kind || 'orb', color: kiColor(f), hit: new Set(), pierce: !!s.pierce, trail: [],
    grav: s.grav || 0,                       // some shots (like Bomb Drop) fall
    noStop: !!s.noStop,                      // tiny rapid-fire hits don't freeze the game
  });
}
// A character's energy color (Lance's ki is light blue no matter which player slot he's in)
function kiColor(f) { return (f.look && f.look.ki) || f.energy; }

// KAMEHAMEHA BEAM: anchored to the shooter's hand, stretches out fast, hits every 0.1s, last hit launches
// where the beam comes out of his hands: straight ahead, or (aimed) above / below him
function beamOrigin(o, s) {
  if (s.vdir < 0) return { x: o.x + o.face * 8, y: o.y - 104 };
  if (s.vdir > 0) return { x: o.x + o.face * 8, y: o.y - 16 };
  return { x: o.x + s.dir * 30, y: o.y - 62 };
}
const LANCE_KAME_DMG = 1.25;   // (LANCE's Kamehamehas hit 25% harder - the knockback's held where it was)
function spawnBeam(f, mult, c, over = 0, aim = 0) {
  const big = 1 + over;                      // overcharged: up to twice as long and twice as thick
  if (over > 0) {
    impactFrame = Math.max(impactFrame, 0.06 + 0.08 * over);
    impactAt = { x: f.x + f.face * 40, y: f.y - 62, ang: 0, all: true, focus: true };
    shake = Math.max(shake, 14 + 10 * over); sfx.clash(true);
  }
  const s = {
    owner: f, kind: 'beam', x: f.x + f.face * 30, y: f.y - 62, dir: f.face, vdir: aim, len: 0, grow: 3400 * big,
    maxLen: lanceKin(f) ? 1e5 : (640 + 160 * c) * big * 1.05, w: (18 + 28 * c) * big * 1.05 * (lanceKin(f) ? 1.15 : 1), life: 0.5, max: 0.5,   // (+5% size)   (LANCE: no range cap - it keeps going till it fades - and 15% thicker)
    tickT: 0, mult: mult * powerOf(f), color: over >= 1 ? '#ffffff' : kiColor(f), over, hit: new Set(), trail: [],
    kx3: (f.kaioken || 0) >= 3,               // (fired in KAIOKEN x10: it goes THROUGH people - worth the damage he takes for it)
    // (aimed UP it launches them straight up; aimed DOWN it spikes them)
    tick:  { dmg: 1.9 * (lanceKin(f) ? LANCE_KAME_DMG : 1), base: 85, growth: 0, angle: aim < 0 ? 88 : aim > 0 ? -80 : 20, noStop: true },
    final: { dmg: 5 * (lanceKin(f) ? LANCE_KAME_DMG : 1), base: 320, growth: 4.3 / (1 + 0.15 * over) * (lanceKin(f) ? 0.95 : 1), angle: aim < 0 ? 88 : aim > 0 ? -75 : 33 },   // (the knockback grows slower at full / over charge)
  };
  Object.assign(s, beamOrigin(f, s));
  projectiles.push(s);
  kameRelease(f);                                                  // ("...HAAAA!" + the blast)
  shake = Math.max(shake, 6 + 8 * c);
  sfx.beam(0.5 + 0.5 * c);
}
function updateBeam(s, dt) {
  const o = s.owner;
  if (!o || o.respawnTimer > 0 || !o.action || (o.action.type !== 'attack' && o.action.type !== 'ultBeam' && !(o.action.type === 'beamClash' && s.clash === o.action.clash))) return true;   // stops if he gets hit
  if (s.vdir) { s.dir = o.face; Object.assign(s, beamOrigin(o, s)); }
  else if (s.mouth) Object.assign(s, hunterMouth(o));        // Hunter's Gigantic Roar: out of his mouth
  else { s.x = o.x + s.dir * 30; s.y = o.y - 62; }
  const lap = stageDef.chamber && !s.vdir ? CHAMBER.r - CHAMBER.l : 0;   // (TIME CHAMBER: out one side and in the other - all the way round to just behind him)
  if (lap) s.maxLen = Math.min(s.maxLen, lap - 60);
  const tip0 = s.len;
  s.len = Math.min(s.maxLen, s.len + (s.grow || 3400) * dt);
  // A NORMAL beam (not an ultimate's) can't go THROUGH people: its end stops at the first one it reaches, and stays ON them
  // (following them as it pushes them back). If they're knocked out of it, it doesn't carry on to anyone behind them.
  // Anyone who steps INTO it on the near side is still hit - they're in the beam - but its end never punches out the far side.
  const ultBeam = s.ult || s.ultHit || (o.action && o.action.type === 'ultBeam');
  if (!ultBeam && !s.kx3) {                                          // (KAIOKEN x10: straight through everyone, like an ultimate's)
    const span = t => {                                              // where a fighter is along the beam: [near, far] - or null if not in its path
      if (t === o || allies(o, t) || t.respawnTimer > 0 || t.halo > 0 || t.dead || t.poofT > 0 || isIntangible(t) || projPhase(t)) return null;
      if (s.vdir) {
        if (t.x + t.w / 2 < s.x - s.w / 2 || t.x - t.w / 2 > s.x + s.w / 2) return null;
        return s.vdir < 0 ? [s.y - t.y, s.y - t.y + hurtH(t)] : [t.y - hurtH(t) - s.y, t.y - s.y];
      }
      if (t.y < s.y - s.w / 2 || t.y - hurtH(t) > s.y + s.w / 2) return null;
      let along = (t.x - s.x) * s.dir; if (lap && along + t.w / 2 < 0) along += lap; return [along - t.w / 2, along + t.w / 2];
    };
    const into = t => Math.min(14, t.w * 0.4);
    if (s.blocker) {                                                 // locked onto someone: stay on them while they're in its path
      const sp = fighters.includes(s.blocker) ? span(s.blocker) : null;
      if (sp && sp[1] > 0) s.capLen = s.len = clamp(sp[0] + into(s.blocker), 0, s.maxLen);
      else s.len = Math.min(s.len, s.capLen ?? s.len);               // (knocked out of it: it ends where it was)
    } else if (s.len > tip0) {                                       // still reaching out: does it run into anyone?
      let stop = s.len, who = null;
      for (const t of fighters) {
        if (t.minion) continue;                                      // (clones don't stop it - it goes straight through them)
        const sp = span(t); if (!sp || sp[1] <= tip0 || sp[0] > s.len) continue;
        const at = Math.max(tip0, sp[0] + into(t)); if (at < stop) { stop = at; who = t; }
      }
      if (who) { s.blocker = who; s.capLen = stop; }
      s.len = stop;
    }
  }
  s.life -= dt; s.tickT -= dt;
  if (s.fkBeam) for (let n = fkRate(520, dt); n--;) {               // (PROMINENCE BURN: real fire pouring off it all the way along)
    const al = Math.random() * s.len, sd = (Math.random() - 0.5) * s.w * 0.9, sp = 200 + Math.random() * 300;
    const px = s.vdir ? s.x + sd : s.x + s.dir * al, py = s.vdir ? s.y + s.vdir * al : s.y + sd;
    fkEmit(px, py, s.vdir ? (Math.random() - 0.5) * 120 : s.dir * sp, s.vdir ? s.vdir * sp : (Math.random() - 0.5) * 120 - 80, 9 + Math.random() * 10, 0.16 + Math.random() * 0.12);
  }
  if (Math.random() < dt * 30) {
    if (s.vdir) burst(s.x, s.y + s.vdir * s.len, [s.color, '#ffffff'], 2, s.vdir < 0 ? Math.PI / 2 : -Math.PI / 2, 0.8, 300, { grav: 0 });
    else burst(s.x + s.dir * s.len, s.y, [s.color, '#ffffff'], 2, s.dir > 0 ? 0 : Math.PI, 0.8, 300, { grav: 0 });
  }
  if (s.tickT <= 0) {
    s.tickT = 0.1;
    const last = s.life <= 0.1;
    const x0 = Math.min(s.x, s.x + s.dir * s.len), x1 = Math.max(s.x, s.x + s.dir * s.len);
    const y0 = Math.min(s.y, s.y + (s.vdir || 0) * s.len), y1 = Math.max(s.y, s.y + (s.vdir || 0) * s.len);
    for (const B of ultBalls.slice()) {                              // (an ULT BALL in the beam)
      const inIt = s.vdir ? Math.abs(B.x - s.x) < s.w / 2 + UB.r && B.y > y0 - UB.r && B.y < y1 + UB.r : B.x > x0 - UB.r && B.x < x1 + UB.r && Math.abs(B.y - s.y) < s.w / 2 + UB.r;
      if (inIt) ubHit(B, o, (last ? s.final : s.tick).dmg * s.mult, s.dir || 1);
    }
    for (const t of fighters) {
      if (t === o || t === s.spare || allies(o, t) || t.respawnTimer > 0 || projPhase(t) || cloneShielded(o, t)) continue;   // (spare: the Old Man's rocket out of his uppercut)
      if (s.vdir) {                                                  // aimed up / down: a vertical column
        if (t.x + t.w / 2 < s.x - s.w / 2 || t.x - t.w / 2 > s.x + s.w / 2) continue;
        if (t.y < y0 || t.y - hurtH(t) > y1) continue;
      } else {
        const inX = x => x + t.w / 2 >= x0 && x - t.w / 2 <= x1;
        if (!inX(t.x) && !(lap && inX(t.x + s.dir * lap))) continue;   // (TIME CHAMBER: ...or the part that came round the other side)
        if (t.y < s.y - s.w / 2 || t.y - hurtH(t) > s.y + s.w / 2) continue;   // (crouching can duck a thin beam)
      }
      // LANCE'S ULT: a guaranteed KO if they were already at KAME_KO_AT% when it caught them - jump it, get out of its line
      // or Z vanish through it (the CPUs know - see aiDodgeKame)
      if (s.final.lanceKO && !(s.startDmg || (s.startDmg = new Map())).has(t)) s.startDmg.set(t, t.damage);
      if (!(s.beamCounted || (s.beamCounted = new Set())).has(t)) { s.beamCounted.add(t); t.beamHits = (t.beamHits || 0) + 1; }   // (the CPUs remember being hit by a beam)
      let h = last ? s.final : s.tick;
      if (last && s.final.lanceKO && (s.ubKill || s.startDmg.get(t) >= KAME_KO_AT)) h = { ...s.final, koAt: 0.001 };   // (a one-hit KO only at 130%+)
      if ((o.action && o.action.type === 'ultBeam') || s.ultHit) h = { ...h, ultHit: true };   // (the ult's beam: no meter for being hit by it)
      if (applyHit(t, h, s.dir, s.mult, s.vdir ? t.x : t.x - s.dir * 10, s.vdir ? t.y - 50 : s.y, { shot: s, beam: true })) markKi(o, t, s);   // Lance's ki marks them (once per beam)
      if (s.life <= 0) break;                                        // (perfect blocked: it's gone)
    }
  }
  return s.life <= 0;
}

// =====================================================================
//  BEAM CLASH (DBZ): two Saiyans' ki attacks (Lance's Kamehameha, Hunter's Blaster Shell) - or ANY two beam / ki-ball
//  ULTIMATES (Final Kamehameha, Gigantic Roar, Eraser Cannon, It's My Turn's giant ki ball, the Flame Dragon) - meet head on
//  and lock up. Both fighters are frozen pushing, and it's the CLASH POWER BAR duel, round after round: whoever wins a
//  round shoves the meeting point a step toward the other. Shove it all the way (BEAM_CLASH.need wins ahead) and it
//  OVERPOWERS them: the loser's attack is gone and the winner's (stronger now) runs right over them.
// =====================================================================
const BEAM_CLASH = { round: 0.62, rounds: 11, need: 3, edge: 0.08, winMul: 1.08, minGap: 70 };   // (winMul: the winner's attack only a LITTLE stronger - it was KOing from 40-60%)
const BC_PUSH = pose({ lean: 0.25, bob: -10, armA: [1.57, -0.05], armB: [1.45, -0.15], legA: [0.85, 0.7], legB: [-0.8, 0.25] });   // (both hands out, straining)
const bcSaiyan = f => !!f && (lanceKin(f) || f.char === 'HUNTER');
const bcIsBall = s => s.kind !== 'beam';
function bcClashable(s) {
  if (!s.owner || s.clash || s.bcDone || s.owner.minion) return false;
  if (s.kind === 'beam') return !s.vdir && s.len > 20 && (s.ult || bcSaiyan(s.owner));   // (sideways beams)
  if (s.eraser) return s.phase !== 'hold';
  if (s.kind === 'dragon') return s.state === 'fly';
  return !!(s.bigKi || s.hShell || s.fkNeutral);   // (FLAME KING's FIREBALL clashes too)
}
const bcUlt = s => !!(s.ult || s.eraser || s.bigKi || s.kind === 'dragon');
const bcFree = o => o && o.respawnTimer <= 0 && (!o.action || ['attack', 'ultBeam', 'flameDragon', 'land'].includes(o.action.type));
function bcSize(s) { return s.kind === 'beam' ? s.w / 2 : s.kind === 'dragon' ? 46 : s.r; }
// where they touch (x), or null
function bcContact(a, b) {
  if (a.kind !== 'beam' && b.kind === 'beam') return bcContact(b, a);
  if (a.kind === 'beam' && b.kind === 'beam') {
    if (a.dir !== -b.dir || Math.abs(a.y - b.y) > (a.w + b.w) / 2 + 10 || (b.x - a.x) * a.dir <= 0) return null;
    const ta = a.x + a.dir * a.len, tb = b.x + b.dir * b.len;
    return (ta - tb) * a.dir >= 0 ? (ta + tb) / 2 : null;
  }
  if (a.kind === 'beam') {                                            // a beam reaching a ball
    const r = bcSize(b);
    if ((b.x - a.x) * a.dir <= 0 || Math.abs(b.y - a.y) > a.w / 2 + r + 30) return null;   // (+30: a ki ball near the beam's line gets caught by it)
    return (a.x + a.dir * a.len - b.x) * a.dir >= -r ? b.x - a.dir * r * 0.5 : null;
  }
  return Math.hypot(a.x - b.x, a.y - b.y) < bcSize(a) + bcSize(b) ? (a.x + b.x) / 2 : null;   // two balls
}
// could these two attacks BEAM CLASH? (not whether they're touching yet - see bcContact)
function bcPair(a, b) {
  if (!bcClashable(a) || !bcClashable(b)) return false;
  const A = a.owner, B = b.owner;
  if (A === B || allies(A, B) || a.clash || b.clash) return false;
  if ((a.kind === 'dragon' && !bcUlt(b)) || (b.kind === 'dragon' && !bcUlt(a))) return false;   // (SEVON's dragon: only another ULTIMATE can clash with it)
  if (!bcUlt(a) && !bcUlt(b) && a.kind !== 'beam' && b.kind !== 'beam' && !(a.fkNeutral || b.fkNeutral)) return false;   // (two plain ki balls just cancel out as usual - FLAME KING's FIREBALL beam clashes with any of them)
  if (a.fkNeutral && b.fkNeutral) return false;                       // (two of his fireballs: they just cancel)
  return bcFree(A) && bcFree(B);
}
function beamClashScan() {
  if (matchOver) return;
  const list = projectiles.filter(bcClashable);
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i], b = list[j];
    if (!bcPair(a, b)) continue;
    const cx = bcContact(a, b);
    if (cx === null) continue;
    startBeamClash(a, b, cx);
  }
}
function bcAnchor(s) {                                                // the end of the struggle on this side (his hands / his ball's side)
  if (s.kind === 'beam') return { x: s.x, y: s.y };
  const o = s.owner, d = Math.sign(s.x - o.x) || o.face;
  return { x: o.x + d * 40, y: s.y };
}
function startBeamClash(a, b, cx) {
  const A0 = bcAnchor(a), B0 = bcAnchor(b);
  if (Math.abs(B0.x - A0.x) < BEAM_CLASH.minGap) return;
  const u0 = clamp((cx - A0.x) / (B0.x - A0.x), 0.15, 0.85);
  const D = { p: [a.owner, b.owner], stop: 0, stopStart: time, lock: [null, null], off: [0, 0.3], target: [0, 0], wins: [0, 0], done: new Set(), last: -1, flash: null, beam: true };
  clashNewStop(D, 0);
  const C = { s: [a, b], p: [a.owner, b.owner], A0, B0, u0, push: 0, u: u0, round: 0, over: false, D, sndT: 0, waveT: 0,
              mx: cx, my: lerp(A0.y, B0.y, u0) };
  [a, b].forEach((s, i) => {
    const o = C.p[i], other = C.p[1 - i];
    s.clash = C;
    const shot = basePose(o), busy = o.action && o.action.type !== 'land';
    o.action = { type: 'beamClash', t: 0, clash: C, duel: D, leader: i === 0, idx: i, prev: o.action, hx: o.x, hy: o.y,
                 pose: bcIsBall(s) && !(busy && s.kind === 'dragon') ? BC_PUSH : shot };
    if (bcIsBall(s) && s.kind !== 'dragon') o.face = Math.sign(other.x - o.x) || o.face;
    o.vx = 0; o.vy = 0; o.comboTimer = 0; o.atkBuf = o.spcBuf = o.jumpBuf = o.dodgeBuf = 0; o.shielding = false;
  });
  clashText = { x: C.mx, y: C.my - 90, t: CLASH_TIME, beam: true };
  impactFrame = 0.14; impactAt = { x: C.mx, y: C.my, ang: 0, all: true, focus: true, invert: true };
  hitstop = Math.max(hitstop, 0.2); shake = Math.max(shake, 18); camPunch = 1;
  for (let k = 0; k < 3; k++) auraWaves.push({ x: C.mx, y: C.my, t: -k * 0.05, dur: 0.45, max: 160 + k * 60, color: k === 1 ? '#ffffff' : a.color });
  burst(C.mx, C.my, ['#ffffff', a.color, b.color], 40, 0, Math.PI, 900, { grav: 0 });
  sfx.clash(true); sfx.beam(1); sfx.huge();
}
const beamClashLive = C => !C.over && C.p.some(o => o.action && o.action.clash === C);
// where the two attacks meet now (and where each one's projectile sits)
function bcPlace(C, dt) {
  const goal = C.push >= 0 ? lerp(C.u0, 1 - BEAM_CLASH.edge, C.push) : lerp(C.u0, BEAM_CLASH.edge, -C.push);
  C.u = lerp(C.u, goal, 1 - Math.exp(-dt * 7));                       // (it SLIDES there, it doesn't jump)
  const wob = Math.sin(time * 37) * 4;                                // (the struggle shudders back and forth)
  C.mx = lerp(C.A0.x, C.B0.x, C.u) + wob; C.my = lerp(C.A0.y, C.B0.y, C.u);
  C.s.forEach((s, i) => {
    const side = Math.sign((i ? C.B0.x : C.A0.x) - C.mx) || 1;      // (which side of the meeting point it pushes from)
    if (s.kind === 'beam') { s.len = Math.max(8, Math.abs(C.mx - s.x)); s.life = s.max; s.tickT = 0.1; }
    else { s.x = C.mx + side * bcSize(s) * 0.55; s.y = C.my; s.vx = 0; s.vy = 0; if (s.trail) s.trail.length = 0; if (s.life !== undefined) s.life = Math.max(s.life, 1); }
  });
}
function stepBeamClash(f, a, dt, inp) {
  const C = a.clash, me = a.idx, other = C.p[1 - me];
  f.x = a.hx; f.y = a.hy; f.vx = 0; f.vy = 0;
  if (C.over) { f.action = null; return; }
  // BROKEN: the other one got knocked out of it (another player), or an attack vanished - this side wins
  const oa = other.action;
  if (!oa || oa.clash !== C || other.respawnTimer > 0 || !projectiles.includes(C.s[1 - me])) return endBeamClash(C, me);
  if (!projectiles.includes(C.s[me])) return endBeamClash(C, 1 - me);
  clashLockInput(f, a, inp);                                          // press attack = lock in your power bar
  if (!a.leader) return;
  const D = C.D, B = BEAM_CLASH;
  if (D.flash) { D.flash.t -= dt; if (D.flash.t <= 0) D.flash = null; }
  bcPlace(C, dt);
  // the struggle: sparks + lightning off the meeting point, swirling shockwaves, the screen trembling
  shake = Math.max(shake, 6);
  if (Math.random() < dt * 40) bolt(C.mx, C.my, Math.random() * Math.PI * 2, 50 + Math.random() * 70, 0.08, Math.random() < 0.5 ? '#ffffff' : C.s[Math.random() < 0.5 ? 0 : 1].color);
  if (Math.random() < dt * 60) burst(C.mx, C.my, ['#ffffff', C.s[0].color, C.s[1].color], 2, -Math.PI / 2, Math.PI, 700, { grav: 0 });
  if ((C.waveT -= dt) <= 0) { C.waveT = 0.28; auraWaves.push({ x: C.mx, y: C.my, t: 0, dur: 0.5, max: 140, color: Math.random() < 0.5 ? C.s[0].color : C.s[1].color }); }
  if ((C.sndT -= dt) <= 0) { C.sndT = 0.32; sfx.beam(0.35); }
  const r = Math.floor(a.t / B.round);
  if (r !== C.round) {                                                // that round's power bars are decided
    bcResolve(C);
    if (C.over) return;
    if (r >= B.rounds) return endBeamClash(C, C.push > 0 ? 0 : C.push < 0 ? 1 : -1);   // out of rounds: whoever's ahead
    C.round = r; clashNewStop(D, r);
  }
}
function bcResolve(C) {
  const D = C.D;
  const v = D.lock.map((l, i) => l !== null ? l : clashBarVal(D, i) * CLASH_BAR.missMul);
  const w = v[0] > v[1] + 0.5 ? 0 : v[1] > v[0] + 0.5 ? 1 : -1;
  D.last = w; D.flash = { w, t: 0.35, v };
  if (w < 0) return;
  D.wins[w]++;
  C.push = clamp(C.push + (w === 0 ? 1 : -1) / BEAM_CLASH.need, -1, 1);
  const W = C.p[w], L = C.p[1 - w], col = C.s[w].color;
  burst(C.mx, C.my, ['#ffffff', col], 26, Math.sign(L.x - W.x) > 0 ? 0 : Math.PI, 0.7, 900, { grav: 0 });
  for (let k = 0; k < 4; k++) bolt(C.mx, C.my, Math.random() * Math.PI * 2, 80 + Math.random() * 60, 0.12, k % 2 ? '#ffffff' : col);
  auraWaves.push({ x: C.mx, y: C.my, t: 0, dur: 0.35, max: 200, color: col });
  impactFrame = Math.max(impactFrame, 0.05); impactAt = { x: C.mx, y: C.my, ang: Math.random() * 3, all: true, focus: true };
  painTexts.push({ x: W.x, y: W.y - 160, t: 0.45, max: 0.45, text: 'PUSH!', big: false });
  shake = Math.max(shake, 14); hitstop = Math.max(hitstop, 0.04); sfx.clash(true);
  if (Math.abs(C.push) >= 1) endBeamClash(C, w);
}
// it's over: w = the winner (0 / 1), -1 = dead even - both blow up
function endBeamClash(C, w) {
  if (C.over) return;
  C.over = true;
  const drop = s => { s.clash = null; s.bcDone = true; s.eraser = false; const i = projectiles.indexOf(s); if (i >= 0) projectiles.splice(i, 1); };
  const mx = C.mx, my = C.my;
  if (w < 0) {                                                        // EVEN: both attacks go off in one huge blast
    C.s.forEach(drop);
    C.p.forEach(o => {
      if (o.action && o.action.clash === C) {
        o.action = { type: 'hitstun', t: 0, dur: 0.4 };
        o.vx = (Math.sign(o.x - mx) || -o.face) * 420; o.vy = -320; o.ground = false; o.y -= 2;
      }
    });
    for (let k = 0; k < 3; k++) auraWaves.push({ x: mx, y: my, t: -k * 0.06, dur: 0.5, max: 240 + k * 70, color: k === 1 ? '#ffffff' : C.s[k ? 1 : 0].color });
    burst(mx, my, ['#ffffff', C.s[0].color, C.s[1].color], 80, 0, Math.PI, 1200, { grav: 100 });
    painTexts.push({ x: mx, y: my - 120, t: 0.8, max: 0.8, text: 'STALEMATE!', big: true });
    impactFrame = 0.14; impactAt = { x: mx, y: my, ang: 0, all: true, focus: true, invert: true };
    shake = 30; hitstop = Math.max(hitstop, 0.14); sfx.huge(); sfx.clash(true);
    return;
  }
  const W = C.p[w], L = C.p[1 - w], sW = C.s[w], sL = C.s[1 - w];
  drop(sL);                                                           // the loser's attack is swallowed up...
  const Wa = W.action && W.action.clash === C ? W.action : null;
  if (Wa) W.action = Wa.prev && Wa.prev.type !== 'land' ? Wa.prev : null;   // (the winner carries on with their attack)
  if (L.action && L.action.clash === C) { L.action = { type: 'hitstun', t: 0, dur: 0.3 }; L.vx = 0; L.vy = 0; }   // ...and they're caught in its path (only for a moment - they can still DI out)
  sW.clash = null; sW.bcDone = true; sW.mult *= BEAM_CLASH.winMul;    // ...and the winner's runs them over, STRONGER
  if (sW.scyProxy) sW.scyWon = true;                                  // (COLBY's thrown scythe won it)
  if (sW.kind === 'beam') {
    sW.maxLen = Math.max(sW.maxLen, Math.abs(L.x - sW.x) + 120); sW.life = Math.max(sW.life, 0.45); sW.tickT = 0;
  } else if (sW.kind === 'dragon') { sW.target = L; }
  else {
    const dx = L.x - sW.x, dy = (L.y - 50) - sW.y, d = Math.hypot(dx, dy) || 1, sp = Math.max(900, Math.hypot(sW.vx || 0, sW.vy || 0));
    sW.vx = dx / d * sp; sW.vy = dy / d * sp; sW.life = Math.max(sW.life || 0, 1.6); sW.hit = new Set();
  }
  painTexts.push({ x: W.x, y: W.y - 170, t: 0.9, max: 0.9, text: 'OVERPOWERED!', big: true });
  for (let k = 0; k < 3; k++) auraWaves.push({ x: mx, y: my, t: -k * 0.05, dur: 0.45, max: 200 + k * 60, color: k === 1 ? '#ffffff' : sW.color });
  burst(mx, my, ['#ffffff', sW.color, sL.color], 60, Math.sign(L.x - W.x) > 0 ? 0 : Math.PI, 1.0, 1100, { grav: 0 });
  impactFrame = 0.14; impactAt = { x: mx, y: my, ang: 0, all: true, focus: true, invert: true };
  shake = 28; hitstop = Math.max(hitstop, 0.12); camPunch = 1; sfx.huge(); sfx.beam(1);
}
// the meeting point: a blinding, spiky white flare ringed with both colours
function drawBeamClashes() {
  for (const f of fighters) {
    const a = f.action;
    if (!a || a.type !== 'beamClash' || !a.leader || a.clash.over) continue;
    const C = a.clash, R = 30 + (bcSize(C.s[0]) + bcSize(C.s[1])) * 0.55;
    ctx.save();
    if (sketch) {
      ctx.strokeStyle = inkOf(f); ctx.lineWidth = 3; ctx.beginPath();
      for (let k = 0; k <= 16; k++) { const an = k / 16 * Math.PI * 2, r = k % 2 ? R * 0.45 : R * (0.9 + 0.3 * hash(k + Math.floor(time * 20))); ctx.lineTo(C.mx + Math.cos(an) * r, C.my + Math.sin(an) * r); }
      ctx.stroke(); ctx.restore(); continue;
    }
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(C.mx, C.my, 0, C.mx, C.my, R * 2.2);
    g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.35, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(C.mx, C.my, R * 2.2, 0, Math.PI * 2); ctx.fill();
    const fr = Math.floor(time * 24);
    for (const [col, sc, n] of [[C.s[0].color, 1.25, 18], [C.s[1].color, 1.1, 16], ['#ffffff', 0.85, 14]]) {   // spiky rays, flickering every frame
      ctx.fillStyle = col; ctx.beginPath();
      for (let k = 0; k < n * 2; k++) {
        const an = k / (n * 2) * Math.PI * 2 + sc, r = k % 2 ? R * 0.35 * sc : R * sc * (0.7 + 0.7 * hash(k * 3.1 + fr + sc * 7));
        const x = C.mx + Math.cos(an) * r, y = C.my + Math.sin(an) * r;
        k ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.closePath(); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(C.mx, C.my, R * 0.42, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

const cannon = { on: false, timer: 1.2, side: 1, y: 400 };
function updateCannons(dt) {
  const target = fighters[0];
  if (!cannon.on || target.respawnTimer > 0) return;
  cannon.timer -= dt;
  if (cannon.timer <= 0) {
    const vb = viewBounds();
    const sx = cannon.side < 0 ? vb.l - 10 : vb.r + 10, sy = cannon.y;
    const tx = target.x, ty = target.y - target.h / 2;
    const d = Math.hypot(tx - sx, ty - sy) || 1, speed = 760;
    projectiles.push({ owner: null, x: sx, y: sy, vx: (tx - sx) / d * speed, vy: (ty - sy) / d * speed,
      r: 13, dmg: 7, base: 300, growth: 5, angle: 35, mult: 1, life: 4, kind: 'orb', color: '#f0a818',
      hit: new Set(), pierce: false, trail: [] });
    cannon.timer = 0.75 + Math.random() * 0.7;
    cannon.side = Math.random() < 0.5 ? -1 : 1;
    cannon.y = 140 + Math.random() * 400;
  }
}

function updateProjectiles(dt, only = null) {
  if (!only) beamClashScan();                                      // (two ki attacks meeting head on: BEAM CLASH)
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const s = projectiles[i];
    if (!s) continue;                                              // (something earlier this frame removed several - e.g. Hailie's kunai trio)
    if (only && s.kind !== only) continue;
    ultHitCtx = ultProjectile(s);                                  // (ultimate shots get through a transformation)
    if (s.clash) { if (beamClashLive(s.clash)) continue; s.clash = null; }   // (locked in a beam clash: the struggle moves it)
    if (s.kind === 'beam') { if (updateBeam(s, dt)) projectiles.splice(i, 1); continue; }
    if (s.kind === 'disc') { if (updateDisc(s, dt)) projectiles.splice(i, 1); continue; }   // Lance's Destructo Disc
    if (s.kind === 'dragon') { if (updateDragon(s, dt)) projectiles.splice(i, 1); continue; }   // Sevon's Flame Dragon
    if (s.kind === 'tiger') { if (updateTiger(s, dt)) projectiles.splice(i, 1); continue; }     // Sevon's Flame Tiger
    if (s.kind === 'batarang') { if (updateBatarang(s, dt)) projectiles.splice(i, 1); continue; }   // Sevon's batarang
    if (s.kind === 'amaShot') { if (updateAmaShot(s, dt)) projectiles.splice(i, 1); continue; }     // Flame King's AMATERASU
    if (s.kind === 'fkPillar') { if (updateFkPillar(s, dt)) projectiles.splice(i, 1); continue; }   // Flame King's pillar of fire
    if (s.kind === 'fkToss') { if (updateFkToss(s, dt)) { const q = projectiles.indexOf(s); if (q >= 0) projectiles.splice(q, 1); } continue; }   // ...the fireballs of his side throw
    if (s.kind === 'fkBurn') { if (updateFkBurn(s, dt)) projectiles.splice(projectiles.indexOf(s), 1); continue; }   // ...the aura his Fire Bolt explodes into
    if (s.kind === 'fkPatch') { if (updateFkPatch(s, dt)) projectiles.splice(i, 1); continue; }     // ...and the patches his Fire Rain leaves
    if (s.kind === 'fkBomb') { if (updateFkBomb(s, dt)) { const q = projectiles.indexOf(s); if (q >= 0) projectiles.splice(q, 1); } continue; }   // ...his FLAME BOMBS
    if (s.kind === 'fkArc') { if (updateFkArc(s, dt)) { const q = projectiles.indexOf(s); if (q >= 0) projectiles.splice(q, 1); } continue; }    // ...and his FLAME WAVE
    if (s.kunai) {                                         // HAILIE'S KUNAI: flying - or stuck in someone
      const o = s.owner;
      if (!o || !fighters.includes(o) || o.respawnTimer > 0) { projectiles.splice(i, 1); continue; }
      if (s.stuck) {
        const t = s.stuck; s.life -= dt;
        if (!fighters.includes(t) || t.respawnTimer > 0 || t.out || s.life <= 0) { projectiles.splice(i, 1); continue; }
        s.x = t.x - (s.side || 1) * 6; s.y = t.y - 62 + (s.slot || 0) * 18; s.trail.length = 0;   // (a second one sits a little lower)
        if (s.grp) { hailieTrioDone(s); continue; }               // (up K's trio: stays stuck till all three have landed - see hailieTrioDone)
        if (s.up) { projectiles.splice(i, 1); if (!o.upSpecialUsed || o.ground) { o.upSpecialUsed = true; hailieStrike(o, t); } continue; }   // (up K: it auto-teleports her in)
        continue;
      }
      s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
      s.trail.push({ x: s.x, y: s.y }); if (s.trail.length > s.trailLen) s.trail.shift();
      let stuck = null;
      ubShot(s);                                                  // (cracks the ULT BALL on its way past - the kunai itself flies on: she may be about to teleport to it)
      for (const t of fighters) {
        if (t === o || allies(o, t) || t.respawnTimer > 0 || isIntangible(t)) continue;
        if (circleHitsFighter(s.x, s.y, s.r, t)) { if (applyHit(t, s, Math.sign(s.vx) || o.face, s.mult, s.x, s.y, { shot: s })) { stuck = t; } break; }
      }
      if (stuck && !s.reflected) { s.slot = projectiles.filter(q => q !== s && q.kunai && q.stuck === stuck).length; s.stuck = stuck; s.life = H_KUNAI.stick; s.side = Math.sign(s.vx) || o.face; burst(s.x, s.y, [HL.gold, '#ffffff'], 8, 0, Math.PI, 300, { grav: 0 }); painTexts.push({ x: stuck.x, y: stuck.y - 130, t: 0.5, max: 0.5, text: 'MARKED', big: false }); continue; }
      if (s.reflected) { s.reflected = false; s.kunai = false; continue; }      // (perfect-blocked: just a knife flying back)
      if (s.life <= 0 || s.x < BLAST.left || s.x > BLAST.right || s.y < BLAST.top) {
        projectiles.splice(i, 1);
        if (s.grp) hailieTrioDone(s);                             // (up K's trio)
        else if (s.up && o.respawnTimer <= 0) { if (!o.upSpecialUsed || o.ground) { o.upSpecialUsed = true; hTeleport(o, s.x, s.y + 96); o.vy = -320; } }   // UP K: she teleports up to it (her recovery)
      }
      continue;
    }
    if (s.eraser && s.phase === 'hold') {                  // Hunter's Eraser Cannon, still forming in his hand
      const oa = s.owner && s.owner.action;
      if (!oa || oa.ball !== s || s.owner.respawnTimer > 0) projectiles.splice(i, 1);
      continue;
    }
    if (s.grav) s.vy += s.grav * dt;
    // STEERED (Colby's Thunder Bolt): turns toward wherever his stick points, while he's still concentrating on it
    if (s.steer) {
      const o = s.owner, oa = o && o.action, inp = o && o.lastInp;
      if (!oa || oa.type !== 'attack' || oa.bolt !== s) s.steer = false;
      else if (inp) {
        const dx = inp.dir || 0, dy = (inp.down ? 1 : 0) - (inp.up ? 1 : 0);
        if (dx || dy) {
          let d = Math.atan2(dy, dx) - s.ang;
          d = Math.atan2(Math.sin(d), Math.cos(d));             // (shortest way round)
          if (Math.abs(d) > Math.PI * 0.8) d = (Math.cos(s.ang) >= 0 ? -1 : 1) * Math.abs(d);   // (a U-turn loops UP and over, not into the floor)
          s.ang += clamp(d, -THUNDER_BOLT.turn * dt, THUNDER_BOLT.turn * dt);
        }
        s.vx = Math.cos(s.ang) * THUNDER_BOLT.speed; s.vy = Math.sin(s.ang) * THUNDER_BOLT.speed;
      }
    }
    if (s.selfHit && s.steer && (s.age = (s.age || 0) + dt) > 0.28 && s.owner && circleHitsFighter(s.x, s.y, s.r + 14, s.owner)) {   // turned back into HIMSELF
      thunderHeadbutt(s.owner, s); projectiles.splice(i, 1); continue;
    }
    if (s.groundWave) {                                     // Hunter's Tile Lift shockwave: tearing along the floor
      if (Math.random() < dt * 50) dust(s.x, STAGE.y, 2, 1.4);
      if (Math.random() < dt * 30) burst(s.x, STAGE.y - 4, ['#cdb79a', '#806b5a'], 1, -Math.PI / 2, 0.6, 300, { grav: 700 });
      if (s.x < STAGE.x || s.x > STAGE.x + STAGE.w) s.life = 0;
    }
    if (s.fkWave) {                                         // Flame King's slam: a wave of fire running along the floor
      for (let k = fkRate(260, dt); k--;) fkEmit(s.x - Math.sign(s.vx) * Math.random() * 40, s.floorY - 4 - Math.random() * 10, -s.vx * 0.12 + (Math.random() - 0.5) * 60, -180 - Math.random() * 260, 7 + Math.random() * 7, 0.22 + Math.random() * 0.14);
      if (s.x < s.edgeL || s.x > s.edgeR) s.life = 0;
    }
    if (s.fkRain && s.vy > 0) for (const pl of PLATFORMS) if (s.x > pl.x && s.x < pl.x + pl.w && s.y < pl.y && s.y + s.vy * dt >= pl.y) { s.y = pl.y; s.landY = pl.y; s.fkFloor = true; s.life = 0; }   // (Fire Rain lands on platforms too)
    if (s.fkBall || s.fkTrap) for (let k = fkRate(s.fkBall ? 140 : 90, dt); k--;) fkEmit(s.x + (Math.random() - 0.5) * s.r, s.y + (Math.random() - 0.5) * s.r, -s.vx * 0.15 + (Math.random() - 0.5) * 60, -s.vy * 0.15 - 40, Math.max(4, s.r * 0.9), 0.2 + Math.random() * 0.12);   // (Flame King's shots burn)
    if (s.electric && Math.random() < dt * 30) bolt(s.x, s.y, Math.random() * Math.PI * 2, 18 + Math.random() * 16, 0.05, Math.random() < 0.5 ? '#ffffff' : s.color);
    if (s.homeT) {                                          // Hunter's TRACKING Blaster Shell: steers onto them (a Z vanish shakes it off)
      const T = s.homeT;
      if (!fighters.includes(T) || T.respawnTimer > 0 || isIntangible(T)) s.homeT = null;
      else {
        const sp = Math.hypot(s.vx, s.vy), cur = Math.atan2(s.vy, s.vx), want = Math.atan2((T.y - T.h / 2) - s.y, T.x - s.x);
        let d = want - cur; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
        const na = cur + clamp(d, -H_SHELL.track.turn * dt, H_SHELL.track.turn * dt);
        s.vx = Math.cos(na) * sp; s.vy = Math.sin(na) * sp;
        if (Math.random() < dt * 40) particles.push({ x: s.x, y: s.y, vx: 0, vy: 0, life: 0.18, max: 0.18, size: 3, color: '#ffffff', type: 'bit', grav: 0 });
      }
    }
    s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
    if (s.fkBolt && (s.run += Math.hypot(s.vx, s.vy) * dt) >= FK_BOLT.range) s.life = 0;   // (FIRE BOLT: the end of its range)
    s.trail.push({ x: s.x, y: s.y }); if (s.trail.length > (s.trailLen || 6)) s.trail.shift();
    let dead = s.life <= 0 || ((s.steer || s.cBolt || s.noRange || stageDef.absolute || stageDef.chamber) ? (s.x < BLAST.left || s.x > BLAST.right || s.y < BLAST.top || s.y > BLAST.bottom) : (s.x < -150 || s.x > W + 150 || s.y < -150 || s.y > H + 150));   // (a STEERED bolt can loop way up high and come back)
    // Hit the solid stage
    if (s.kind !== 'wave' && s.x > STAGE.x && s.x < STAGE.x + STAGE.w && s.y > STAGE.y && s.y < STAGE.y + STAGE.h && !stageHoles().some(h => s.x > h[0] && s.x < h[1])) {   // (not down a SHAFT: it's open)
      burst(s.x, s.y, [s.color, '#ffffff'], 8, Math.PI / 2, 1, 300);
      if (s.fkTrap || s.fkRain) s.fkFloor = true;
      if (s.kind === 'tile') {                             // Hunter's tile: SHATTERS on the floor
        burst(s.x, STAGE.y - 6, ['#b9b0a3', '#8e857a', '#d6cec2', '#806b5a'], 30, -Math.PI / 2, 1.2, 620, { grav: 900 });
        dust(s.x, STAGE.y, 16, 2.2); ring(s.x, STAGE.y - 8); cracks.push({ x: s.x, y: STAGE.y, life: 3, max: 3, seed: (s.x * 1.7) % 1000, size: 1.1 });
        shake = Math.max(shake, 16); sfx.slam();
      }
      if (s.bigKi) {                                       // Lance's giant ki ball: a huge blast where it hits the ground
        burst(s.x, STAGE.y, [s.color, '#ffffff', '#fff3a8'], 50, Math.PI / 2, 1.2, 900, { grav: 300 });
        ring(s.x, STAGE.y - 10); ring(s.x, STAGE.y - 40); dust(s.x, STAGE.y, 24, 3);
        cracks.push({ x: s.x, y: STAGE.y, life: 4, max: 4, seed: Math.random() * 1000, size: 2 });
        shake = Math.max(shake, 24); sfx.huge();
      }
      dead = true;
    }
    if (!dead && ubShot(s) && !s.pierce) dead = true;              // a shot into an ULT BALL
    if (!dead) {
      const line = s.cFifty ? fighters.slice().sort((p, q) => (p.x - q.x) * (Math.sign(s.vx) || 1)) : fighters;   // (the .50 cal: whoever's FIRST in its path)
      for (const t of line) {
        if (t === s.owner || allies(s.owner, t) || s.hit.has(t) || t.respawnTimer > 0 || phasedThrough(s, t) || cloneShielded(s.owner, t)) continue;
        if (shotTouches(s, t, dt)) {
          if (s.holdTarget === t && t.action && t.action.downed) {   // Lance's ki barrage on the one he pinned: hurts, doesn't move them
            const d = s.dmg * s.mult; t.damage += d; if (!t.transformed && !s.ultHit) t.ult = Math.min(ULT_MAX, (t.ult || 0) + d);
            t.hitFlash = 0.06; burst(s.x, s.y, [s.color, '#ffffff'], 6, Math.PI / 2, 1, 320); sfx.hit(0.3);
            s.hit.add(t); if (!s.pierce) { dead = true; break; }
            continue;
          }
          const dirSign = Math.sign(s.vx) || (s.owner ? s.owner.face : 1);
          const frozen0 = t.action && t.action.type === 'timeStop';
          if (applyHit(t, s.eraser && ultBallMode() && t.damage >= ERASER_KO_AT ? { ...s, koAt: 0.001 } : s, dirSign, s.mult, s.x, s.y, { shot: s })) {   // (ULT BALL: the Eraser Cannon's ball itself = a sure KO - only on someone already at 140%+)
            if (s.reflected) { s.reflected = false; s.run = 0; break; }      // perfect-blocked: it's flying back now
            if (s.owner && s.owner.look && s.owner.look.timeStop && !frozen0) s.owner.timeMeter = Math.min(100, (s.owner.timeMeter || 0) + TIME_STOP.gain);   // (Colby's shots fill his TIME meter too)
            // STUN (Colbalias's Hell Missile): frozen in place for a moment
            if (s.stun && !(s.burnAtk && time < (t.burnSafe ?? -9)) && !(s.owner && s.owner.minion) && t.action && t.action.type === 'hitstun' && !t.action.crit) {   // (a CLONE's never stuns)
              if (s.burnAtk) t.burnSafe = time + s.stun + BURN_ATK.again;   // (BURNING ATTACK: can't be stunned by it again straight after)
              if (s.stunHang) t.action.hang = true;                  // (...and they hang there, even in the air)
              if (s.stunKeep) t.action.offDur = t.action.dur;         // (it sends them flying: knocked OFF the stage, only the normal hitstun counts - see stepAction)
              t.action.dur = Math.max(t.action.dur, s.stun); t.action.locked = true;   // (locked: landing doesn't end it)
              const keep = s.stunKeep ?? 0.15;
              t.vx *= keep; t.vy = Math.min(t.vy, 0) * keep;
              painTexts.push({ x: t.x, y: t.y - 130, t: 0.5, max: 0.5, text: 'STUNNED', big: false });
              for (let k = 0; k < 4; k++) bolt(t.x, t.y - 50, Math.random() * Math.PI * 2, 40, 0.12, s.stunColor || '#ff2a2a');
            }
            s.hit.add(t); if (s.burnAtk) markKi(s.owner, t, s);
            if (s.electric) {                                     // Thunder Bolt: bursts in a crackle of lightning
              for (let k = 0; k < 6; k++) bolt(s.x, s.y, Math.random() * Math.PI * 2, 40 + Math.random() * 40, 0.14, k % 2 ? '#ffffff' : s.color);
              burst(s.x, s.y, ['#ffffff', s.color], 16, 0, Math.PI, 520, { grav: 0 }); sfx.clash(false);
            }
            if (!s.pierce) { dead = true; break; }
          }
        }
      }
    }
    s.breech = 0;
    if (dead) { if (s.eraser) eraserBlast(s); if (s.fkBolt) fkBoltBlast(s); if (s.burnAtk && (s.hit.size || s.y > STAGE.y - 60)) burnAttackPop(s); if (s.fkTrap && (s.hit.size || s.fkFloor)) fkPillar(s); if (s.fkRain && (s.hit.size || s.fkFloor)) fkPatch(s); if (s.cShell) coltenShellBlast(s); if (s.cBolt) burst(s.x, s.y, ['#ffd23f', '#ff8a1a', '#ffffff'], 8, 0, Math.PI, 300, { grav: 0 }); projectiles.splice(i, 1); }   // (the Eraser Cannon goes off where it ends)
  }
  // Projectile clash: two shots from different fighters meet and cancel out
  for (let i = projectiles.length - 1; i >= 0; i--) {
    for (let j = i - 1; j >= 0; j--) {
      const a = projectiles[i], b = projectiles[j];
      if (!a || !b || a.owner === b.owner || !a.owner || !b.owner) continue;
      if (a.eraser || b.eraser) continue;                              // (the Eraser Cannon plows through other shots)
      if (a.fkZone || b.fkZone || a.clash || b.clash || a.kind === 'beam' || b.kind === 'beam' || a.kind === 'tile' || b.kind === 'tile' || a.groundWave || b.groundWave) continue;   // (beam-clashing / beams / Hunter's tile + shockwave plow through)
      if (a.phase === 'hold' || b.phase === 'hold') continue;          // (a disc still forming in his hand)
      if (!matchOver && bcPair(a, b) && Math.hypot(a.x - b.x, a.y - b.y) < (a.r || 0) + (b.r || 0)) { startBeamClash(a, b, (a.x + b.x) / 2); if (a.clash) continue; }   // (they met this step: a BEAM CLASH, not a cancel)
      const strong = q => q.kind === 'dragon' || q.kind === 'tiger';   // (SEVON's dragon / tiger: one bolt brushing the coil used to delete the whole ultimate)
      if (strong(a) || strong(b)) {
        if (strong(a) && strong(b)) continue;
        if (Math.hypot(a.x - b.x, a.y - b.y) < (a.r || 0) + (b.r || 0)) { const k = strong(a) ? j : i, q = projectiles[k]; burst(q.x, q.y, [q.color || '#ffffff', '#ffffff'], 10, 0, Math.PI, 360, { grav: 0 }); projectiles.splice(k, 1); break; }   // (the ordinary shot just burns up)
        continue;
      }
      if (Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r) {
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        burst(mx, my, [a.color, b.color, '#ffffff'], 20, 0, Math.PI, 500, { grav: 150 });
        bolt(mx, my, Math.random() * Math.PI * 2, 50, 0.12);
        particles.push({ x: mx, y: my, vx: 0, vy: 0, life: 0.1, max: 0.1, r: 18, type: 'impact' });
        shake = Math.max(shake, 4);
        projectiles.splice(i, 1); projectiles.splice(j, 1);
        break;
      }
    }
  }
}

// ---------------- Dodges ----------------
function fatigued(f, base, free = dodgeFree(f)) {
  const level = Math.min(FATIGUE_MAX, Math.max(0, f.dodgeCount - free));
  const slow = 1 + FATIGUE_SLOWER * level;
  const d = { ...base, level };
  d.dur = base.dur * slow;
  d.iStart = base.iStart * slow;
  d.iEnd = d.iStart + (base.iEnd - base.iStart) * (1 - FATIGUE_LESS_SAFE * level);
  if (base.speed) d.speed = base.speed / slow * (1 - FATIGUE_SHORTER * level);
  if (base.decay) d.decay = base.decay / slow;
  if (base.floatTime) d.floatTime = base.floatTime * slow;
  return d;
}

// Lance's / Hunter's TRANSFORMATIONS: nothing moves them while they power up (knockback, pushes, gravity, the stage...) -
// they stay exactly where the transformation puts them. But they CAN Z vanish out of the spot (a short blink in any
// direction, still transforming) to get somewhere better.
const ROOT_TF = ['ss1Cut', 'ssj2Cut', 'hL3Cut', 'sgCut'];
const rootedTf = f => !!(f.action && ROOT_TF.includes(f.action.type));
// SEVON'S NINTH FORM: while he breathes in (before the shout) he can Z VANISH round the stage to set the rush up
const ninthSummon = f => !!(f.action && f.action.type === 'flameDragon' && f.action.phase === 'summon');
function rootMark(f, a) { if (f.action === a) { a.rootX = f.x; a.rootY = f.y; } }
const TF_VANISH = 260;
function tfVanish(f, inp) {
  const a = f.action;
  let dx = inp.dir || 0, dy = (inp.down ? 1 : 0) - (inp.up ? 1 : 0);
  if (!dx && !dy) dx = f.face;
  const L = Math.hypot(dx, dy); dx /= L; dy /= L;
  f.dodgeCount = Math.min(airDodgeMax(f) + FATIGUE_MAX, f.dodgeCount + (ninthSummon(f) ? 0.5 : 1));   /* (SEVON's Ninth Form breath-in: DOUBLE the Z vanishes - half a dot each) */ f.dodgeRecover = DODGE_RECOVER;
  ghosts.push({ fig: figureOf(f), life: 0.35, max: 0.35, color: '#ffffff' });
  burst(f.x, f.y - 45, [f.energy, '#ffffff'], 14, 0, Math.PI, 420, { grav: 0 });
  const nx = clamp(f.x + dx * TF_VANISH, BLAST.left + 120, BLAST.right - 120);
  let ny = clamp(f.y + dy * TF_VANISH, BLAST.top + 160, BLAST.bottom - 200);
  if (nx > STAGE.x && nx < STAGE.x + STAGE.w && ny > STAGE.y && f.y <= STAGE.y + 1) ny = STAGE.y;   // (never into the stage)
  f.x = nx; f.y = ny; f.ground = ny === STAGE.y && nx > STAGE.x && nx < STAGE.x + STAGE.w; f.onPlatform = null;
  if (a) { a.rootX = f.x; a.rootY = f.y; if (a.y0 !== undefined) a.y0 = f.y; if (a.x0 !== undefined) a.x0 = f.x; }
  if (dx) f.face = dx > 0 ? 1 : -1;
  sfx.vanish();
}
// CAUGHT IN HUNTER'S LEGENDARY 3 PILLAR: a Z vanish (any time - hitstun or not) blinks you clean OUT of the column, off to
// the side you're nearer (or the way you're holding), with a moment of invincibility. It costs a Z dot like any vanish.
const PILLAR_ESCAPE = { clear: 110, invuln: 0.45 };
function pillarEscape(f, inp) {
  const P = f.pillarCaught; f.pillarCaught = null;
  const side = inp.dir || Math.sign(f.x - P.x) || f.face;
  f.dodgeCount = Math.min(airDodgeMax(f) + FATIGUE_MAX, f.dodgeCount + 1); f.dodgeRecover = DODGE_RECOVER;
  ghosts.push({ fig: figureOf(f), life: 0.35, max: 0.35, color: '#ffffff' });
  burst(f.x, f.y - 45, [f.energy, '#ffffff'], 14, 0, Math.PI, 420, { grav: 0 });
  const nx = clamp(P.x + side * (P.half + PILLAR_ESCAPE.clear), BLAST.left + 120, BLAST.right - 120);
  let ny = clamp(f.y, BLAST.top + 200, BLAST.bottom - 200);
  if (nx > STAGE.x && nx < STAGE.x + STAGE.w && ny > STAGE.y) ny = STAGE.y;   // (never into the stage)
  f.x = nx; f.y = ny; f.vx = side * 120; f.vy = 0;
  f.ground = ny === STAGE.y && nx > STAGE.x && nx < STAGE.x + STAGE.w; f.onPlatform = null;
  f.action = null; f.invuln = Math.max(f.invuln || 0, PILLAR_ESCAPE.invuln);
  f.face = -side;
  sfx.vanish();
}
// ANY TRANSFORMATION (anyone's - a new form, a power-up, a comeback form): their Z vanish dots are all refilled
function tfRefillCheck(f) {
  const key = (f.transformed ? 1 : 0) + ':' + (f.lanceForm || 0) + ':' + (f.hForm || 0) + ':' + (f.ui ? 1 : 0) + ':' + (f.ssg ? 1 : 0) + ':' + (f.sage ? 1 : 0)
            + ':' + (f.action && (ROOT_TF.includes(f.action.type) || f.action.type === 'uiTransform') ? f.action.type : '');
  const was = f.tfKey; f.tfKey = key;
  if (was === undefined || was === key) return;
  const [t0, l0, h0, u0, g0, s0, c0] = was.split(':'), [t1, l1, h1, u1, g1, s1, c1] = key.split(':');
  const up = (t1 === '1' && t0 !== '1') || +l1 > +l0 || +h1 > +h0 || (u1 === '1' && u0 !== '1') || (g1 === '1' && g0 !== '1') || (s1 === '1' && s0 !== '1') || (c1 && c1 !== c0);
  if (up) { f.dodgeCount = 0; f.dodgeRecover = 0; f.airDodges = AIR_DODGES; }
}
function startDodge(f, dir, down, up) {
  if (f.odm) odmBreak(f);                         // Sevon: any dodge / Z vanish while tethered cuts the ODM line (ready to re-fire)
  f.dodgeBuf = 0; f.jumpBuf = 0; f.flip = 0; f.squat = 0;
  // LANCE, TRANSFORMED: every Z vanish dot is good for TWO Z vanishes in the air (his forms cost him so much to get to)
  const lanceTwo = lanceKin(f) && !f.minion && !f.ground && (f.transformed || (f.lanceForm || 0) > 0);
  if (lanceTwo && !f.zHalf) f.zHalf = true;                                     // (the first of the pair: free)
  else { f.zHalf = false; f.dodgeCount = Math.min(airDodgeMax(f) + FATIGUE_MAX, f.dodgeCount + 1); }
  f.dodgeRecover = DODGE_RECOVER;
  if (f.ground) {
    if (dir && !down) {
      f.action = { type: 'roll', t: 0, ...fatigued(f, ROLL), dx: dir, ghostT: 0 };
      if (typeof omDecoy === 'function') omDecoy(f);          // (THE OLD MAN: a smoke double left where he was)
      if (f.char === 'OLDMAN' && !f.minion) { omBlink(f, dir); return; }   // THE OLD MAN: no roll - he TELEPORTS that way
      dust(f.x, f.y, 6, 1);
    } else {
      f.action = { type: 'spot', t: 0, ...fatigued(f, SPOT_DODGE), ghostT: 0 };
      f.vx = 0;
    }
  } else {
    // Lance with someone KI-MARKED: this Z vanish is an INSTANT TRANSMISSION to right behind them
    const mark = f.look && f.look.kiMark ? kiMarkTarget(f) : null;
    if (mark) { kiTeleport(f, mark); return; }
    let dx = dir, dy = (down ? 1 : 0) - (up ? 1 : 0);
    const len = Math.hypot(dx, dy) || 1;
    dx /= len; dy /= len;
    f.airDodges--;
    f.canCutJump = false;
    f.action = { type: 'air', t: 0, ...fatigued(f, AIR_DODGE, airDodgeMax(f)), dx, dy, ghostT: 0 };
    if (dx || dy) { f.vx = dx * f.action.speed; f.vy = dy * f.action.speed; }
    else { f.vx *= 0.3; f.vy = 0; }
    if (typeof omDecoy === 'function') omDecoy(f);            // (THE OLD MAN: a smoke double of him left hanging there)
    // Z VANISH: leave an after-image where you were and blink out
    ghosts.push({ fig: figureOf(f), life: 0.35, max: 0.35, color: '#ffffff' });
    burst(f.x, f.y - 45, [f.energy, '#ffffff'], 14, 0, Math.PI, 420, { grav: 0 });
    sfx.vanish();
    return;
  }
  ring(f.x, f.y - 40);
}

// ---------------- Attacks ----------------
// Bare-handed Colby's shared string: which hit comes next ('k' = kick button, 'p' = punch button)
function nextChainKey(f, kind) {
  const step = f.comboTimer > 0 && f.chainStep >= 1 && f.chainStep < CHAIN_LEN ? f.chainStep : 0;
  // THE BLINK STRING: the 6th K = the air-teleport finisher (Heaven's Axe). Colby only gets it in GOD SPEED -
  // without it his K string has no teleports at all (it runs on to the 7th hit, the Superman Punch)
  if (kind === 'p' && step === 5 && (f.char !== 'COLBY' || godSpeed(f))) return 'kFinish';
  if (step === CHAIN_LEN - 1) return kind === 'k' && f.char === 'COLBY' ? 'kSpin' : kind + 'Finish';   // 7th hit = the finisher for that button (Colby's J: the spinning gut kick)
  return kind + (step + 1);
}
function chooseMove(f, inp, btn) {
  if (btn === 'atk') {
    if (f.ground) {
      if (f.running && inp.dir && (f.moveset.runAttack || f.moveset.dashAttack) && !inp.up && !inp.down) { f.face = inp.dir; return f.moveset.runAttack && !f.noScythe ? 'runAttack' : 'dashAttack'; }   // (runAttack: everyone's own RUNNING SIDE J - the old dashAttack moves are kept for everything else that uses them)   // RUNNING ATTACK: SIDE J while running (everyone has one - any other time side J is their normal side J)
      if (inp.up) return 'upGround';
      if (inp.down) return 'downGround';
      if (inp.dir) { f.face = inp.dir; return 'sideGround'; }
      // Bare-handed Colby (Hwoarang style): punches and kicks share ONE chain - J continues it with the
      // next kick, K continues it with the next punch (e.g. punch, kick, punch)
      if (f.noScythe && CHARACTERS[f.char].bareMoves) return nextChainKey(f, 'k');   // bare-handed 7-hit string
      // Keep pressing J: if the last combo kick just finished, continue the chain instead of restarting
      if (f.comboTimer > 0 && f.comboKey && f.comboBtn === 'atk') return f.comboKey;
      return f.moveset.str1 ? 'str1' : 'jab';          // (LANCE: his kick string)
    }
    // (bare-handed: in the middle of his 7-hit string, J in the AIR carries on with it - the string juggles them up there)
    if (f.noScythe && CHARACTERS[f.char].bareMoves && f.comboTimer > 0 && f.chainStep >= 1 && f.chainStep < CHAIN_LEN && !inp.up && !inp.down && !inp.dir) return nextChainKey(f, 'k');
    if (f.lstr && f.comboTimer > 0 && f.comboBtn === 'atk' && /^str/.test(f.comboKey || '') && !inp.up && !inp.down && !inp.dir) return f.comboKey;   // (LANCE, up in the air mid kick string: J carries it on)
    if (inp.up) return 'uair';
    if (inp.down) return 'dair';
    if (inp.dir && f.moveset.fair && f.moveset.fair.turnAir) { f.face = inp.dir; return 'fair'; }   // (Lance's Scissor Kick: either way)
    if (inp.dir && inp.dir === -f.face) return 'bair';
    if (inp.dir && f.moveset.fair && f.moveset.fair.oncePerAir && f.jetAirUsed && f.moveset.fairAlt) return 'fairAlt';   // (Colten: one jump-pack burn per jump)
    if (inp.dir) return 'fair';
    return 'nair';
  }
  if (!f.ground && f.riseTop > 0 && f.moveset.skySlash && !inp.up && !inp.down) { if (inp.dir) f.face = inp.dir; return 'skySlash'; }   // Sevon: K at the top of his rising slash
  if (inp.up) return 'upRanged';                 // up + K is always the recovery move, ground or air
  // In the air, K has its own set of moves (if the character has them). You don't turn around in
  // the air, so holding away from where you face gives the BACK version.
  if (!f.ground) {
    const m = f.moveset;
    if (inp.down && m.dairR) return 'dairR';
    if (inp.dir && inp.dir === -f.face && m.bairR) return 'bairR';
    if (inp.dir && m.fairR) return 'fairR';
    if (!inp.dir && m.nairR) return 'nairR';
  }
  if (inp.down) return 'downRanged';
  if (inp.dir) { f.face = inp.dir; return 'sideRanged'; }
  // Bare-handed Colby: neutral K = the 3-hit punch chain (shares its step with the kick chain)
  if (f.noScythe && CHARACTERS[f.char].bareMoves) {
    return nextChainKey(f, 'p');
  }
  // Keep pressing K: continue a ranged/weapon combo if one just finished
  if (f.comboTimer > 0 && f.comboKey && f.comboBtn === 'spc') return f.comboKey;
  return 'neutralRanged';
}

function startAttack(f, inp, btn) {
  f.dashChain = 0;                                       // (Lance: any move resets his two-dashes-in-a-row)
  if (f.squat > 0) { f.squat = 0; f.ground = true; }    // attack out of the jump crouch = ground move
  // C-stick: use the flick's direction instead of the left stick's
  let fromC = false;
  if (f.cFlick && f.cFlick.btn === btn) {
    inp = { ...inp, dir: f.cFlick.dir, up: f.cFlick.up, down: f.cFlick.down };
    f.cFlick = null; fromC = true;
  }
  // Colby WITHOUT his scythe (he threw it): K near it = pick it up. Otherwise no scythe moves -
  // except up-K still gives him a recovery, and scythe J moves become bare-handed basics.
  // Its thrown scythe is still HOVERING: side K (or K) calls it back to his hand
  if (f.noScythe && btn === 'spc' && warpToScythe(f)) { f.spcBuf = 0; return; }   // REAPER'S WARP: K again = teleport to it
  if (f.noScythe && btn === 'spc' && !inp.up && !inp.down && recallScythe(f)) { f.spcBuf = 0; return; }
  // neutral K right next to it = pick it up. So does his bare-handed neutral J string: a kick/punch thrown while he's
  // over it grabs it instead (so the string can't just run straight past it - picking it up costs the combo)
  const bareJ = btn === 'atk' && f.ground && f.char === 'COLBY' && CHARACTERS[f.char].bareMoves;
  if (f.noScythe && !f.minion && (btn === 'spc' || bareJ) && !inp.dir && !inp.up && !inp.down) {
    // his own (not flying), or ANY weapon lying on the floor - the rival's too
    const s = scythes.find(q => q.state !== 'fly' && q.state !== 'recall' && q.state !== 'clash' && (q.owner === f || q.state === 'stuck' || q.state === 'fall') &&
                               (f.char === 'COLTEN' || q.weapon === nativeWeapon(f)));   // (COLTEN takes any weapon; everyone else only their own)
    if (s && Math.hypot(s.x - f.x, s.y - (f.y - 20)) < SCYTHE_THROW.pickup) { pickupScythe(f, s); return; }
  }
  // SEVON: neutral K while his ODM hook is stuck in someone = REEL IN (then again = the LEVI SPIN)
  if (btn === 'spc' && f.look && f.look.odm && f.odmLedge && !inp.up) { f.spcBuf = 0; f.odmQueued = false; f.action = { type: 'odmLedge', t: 0 }; sfx.whoosh(true); return; }   // dangling: K = reel up onto the ledge
  if (btn === 'spc' && f.look && f.look.odm && f.odm && !inp.dir && !inp.up && !inp.down && odmAdvance(f)) { f.spcBuf = 0; return; }
  // (K again while the hook's still FLYING: no second (empty) hook - it waits, and reels in the moment the hook bites.
  //  Never a wasted move, and never counted towards TOO PREDICTABLE)
  if (btn === 'spc' && f.look && f.look.odm && f.odmHook && !inp.dir && !inp.up && !inp.down) { f.spcBuf = 0; f.odmQueued = time + 1e-6; return; }
  if (btn === 'spc') f.odmQueued = false;            // (any other K - with a direction, say: the queued reel's dropped)
  if (f.ground && !f.minion && !inp.dir && fighters.slice(0, REAL_FIGHTERS).filter(o => !o.out).length === 2) {   // 1v1: face them
    const o = fighters.slice(0, REAL_FIGHTERS).find(q => q !== f && !q.out && q.respawnTimer <= 0);
    if (o && Math.abs(o.x - f.x) > 4) f.face = Math.sign(o.x - f.x);
  }
  if (f.phaseT > 0) { f.phaseT = 0; ghosts.push({ fig: figureOf(f), life: 0.3, max: 0.3, color: '#b06aff' }); }   // (Hailie: attacking pulls her straight back in)
  let key = chooseMove(f, inp, btn);
  if (key === 'runAttack' && f.look && f.look.flyDash && !f.minion) { f.atkBuf = 0; f.running = false; startFlyDash(f, f.face); return; }   // LANCE: running side J = his FLY DASH
  // BARE-HANDED COLBY, the buttons SWAPPED (so it's quick to set up after throwing the scythe): neutral J = JAJANKEN (ground or
  // air) - and neutral K does what J did (the start of the kick string on the ground, the air J in the air). Mid-string,
  // both buttons carry the string on as always.
  if (f.char === 'COLTEN' && btn === 'atk' && f.noScythe && weaponUser(f)) {   // COLTEN has no fists-only moves any more: J while his sword's out = CALL IT BACK
    const sw = scythes.find(q => q.owner === f && (q.state === 'fly' || q.state === 'hover'));
    if (sw) { sw.state = 'recall'; sw.t = 0; sw.recallHit = new Set(); burst(sw.x, sw.y, ['#ffffff', '#cfd8e6'], 10, 0, Math.PI, 300, { grav: 0 }); sfx.whoosh(true); f.atkBuf = 0; return; }
  }
  if (f.noScythe && f.char === 'COLBY' && !inp.dir && !inp.up && !inp.down && !(f.comboTimer > 0)) {
    if (btn === 'atk' && /^(k1|nair)$/.test(key)) key = 'jajanken';
    else if (btn === 'spc' && /^(p1|neutralRanged|nairR)$/.test(key)) key = f.ground ? 'k1' : 'nair';
  }
  // COLBALIAS: summoning a shadow clone is INSTANT - no attack animation, he keeps running/jumping at full
  // speed. (With a full D-E-M-O-N meter he can summon ONE past his limit - see summonShadowClone.)
  if (key === 'downRanged' && f.look && f.look.demonMeter && !f.minion) {
    f.spcBuf = 0;
    summonShadowClone(f);                             // Colbalias: down K = SHADOW CLONE (full meter: one extra)
    return;
  }
  if (key === 'upRanged' && f.look && f.look.demonMeter && !f.minion) {
    f.spcBuf = 0;
    demonGaze(f);                                     // Colbalias: up K = DEMON'S GAZE - look (mark) / SWAP places (his recovery)
    return;
  }
  let move = f.moveset[key];
  if (key === 'neutralRanged' && sniperMode(f)) move = COLTEN_MOVES.sniper;   // (TRANSFORMED: the .50 cal)
  else if (key === 'neutralRanged' && f.char === 'COLTEN' && f.colGun === 'flamer' && !f.minion && !f.noScythe) move = COLTEN_MOVES.flamer;
  else if (key === 'neutralRanged' && f.char === 'COLTEN' && f.colGun === 'plasma' && !f.minion && !f.noScythe) move = COLTEN_MOVES.plasma;   // (the PLASMA PISTOL)   // (his LOADOUT: the HAND FLAMER in the gun slot)
  if (f.look && f.look.demonMeter && !f.minion) {     // ...and the Clone Launch Headbutt is his up J (up air J is the Clone Swipe now)
    if (key === 'upGround') move = COLBALIAS_MOVES.hbUpJ;
  }
  if (f.noScythe) {                                   // no scythe: punches replace the scythe moves
    const bare = CHARACTERS[f.char].bareMoves;
    if (bare && bare[key]) move = bare[key];
    else if (moveUsesScythe(move)) move = STICKMAN_MOVES[key] || STICKMAN_MOVES.sideGround;
    // down K: TIME STOP only once the TIME meter is full - until then it's the DASH CHOKESLAM
    if (key === 'downRanged' && move.timeStop && bare && bare.dashChoke && (f.timeMeter || 0) < 100) move = bare.dashChoke;
  } else if (key === 'downRanged' && f.look && f.look.timeStop && (f.timeMeter || 0) >= 100 && CHARACTERS[f.char].bareMoves) {
    move = { ...CHARACTERS[f.char].bareMoves.downRanged, ...TIME_STOP_SCYTHE };   // COLBY WITH HIS SCYTHE: a full TIME meter turns down K into TIME STOP too (otherwise Reaper Whirl) - a SNAPPIER one
  }
  if (!move) {                                        // (a string's next hit that he doesn't have right now - e.g. the scythe's back in his hand)
    move = f.moveset[key.replace(/\d+$/, '')] || f.moveset.jab; if (!move) return;
  }
  if (move.aether && f.ground && (f.aetherCD || 0) > 0) { f.spcBuf = 0; return; }   // (Reaper's Aether: on cooldown on the ground - never blocks his recovery)
  // DON'T SPAM IT: the same move three times in a row - from the THIRD, every use costs a Z vanish dot (none left = it
  // won't come out). A string of presses (jab, jab 2, jab 3 / Colby's punch-kick chain / any combo follow-up) counts as ONE use.
  if (!f.minion && !(move && move.bolter)) {
    const grp = /^[pk]\d$/.test(key) ? 'chain' : key.replace(/\d+$/, '');
    const cont = /[2-9]$/.test(key) || (f.comboTimer > 0 && key === f.comboKey);   // (carrying on the string - even into a different-named follow-up, like Lance's jab 2 into his kick: not a new use)
    if (!cont) {
      const n = grp === f.repGroup ? (f.repCount || 0) + 1 : 1;
      if (n >= MOVE_REPEAT.from && !canAirDodge(f)) {            // out of dots: it just doesn't come out
        // (...and that press DOESN'T count as a use: mashing it used to keep the spam timer going, so the dots never
        //  refilled and the move was locked out for good - Sevon's ODM hook especially)
        f.atkBuf = 0; f.spcBuf = 0;
        if (!(f.repWarnT > 0)) { painTexts.push({ x: f.x, y: f.y - 130, t: 0.5, max: 0.5, text: 'TOO PREDICTABLE', big: false }); f.repWarnT = 0.5; }
        return;
      }
      f.repGroup = grp; f.repCount = n; f.repAt = time;
      if (f.repCount >= MOVE_REPEAT.from) {
        f.dodgeCount = Math.min(airDodgeMax(f) + FATIGUE_MAX, f.dodgeCount + 1); f.dodgeRecover = DODGE_RECOVER; f.repPaidAt = time;   // (spends a Z vanish dot)
        painTexts.push({ x: f.x, y: f.y - 130, t: 0.4, max: 0.4, text: '-1 Z', big: false });
      }
    }
  }
  f.atkBuf = 0; f.spcBuf = 0; f.jumpBuf = 0; f.flip = 0; f.comboTimer = 0;
  f.action = { type: 'attack', key, move, btn, phase: 'startup', t: 0,
               charge: 0, mult: 1, hit: new Set(), air: !f.ground, started: time, cStick: fromC && f.ground, fromC,
               startupMul: (fromC ? C_STICK.speed : 1) * (f.tc ? TC.startup : 1) * (f.opening > 0 ? PARRY.openStartup : 1) };   // (Total Concentration: quicker too)              // C-stick moves come out faster
  if (f.opening > 0) { f.opening = 0; f.action.punish = true; }   // (the punish after a perfect block: used up)
  if (btn === 'atk' && f.look && f.look.trackDash) startTrackDash(f, f.action);
  if (f.noScythe && f.char === 'COLBY' && /^(p[1-5]|k1)$/.test(key) && f.action.move.chain) colbyBlink(f, f.action);   // bare Colby's K string: BLINK round them
  // CAPTAIN HEEL'S VOICE: specials and smash attacks get a yell, normal attacks a grunt now and then
  if (f.char === 'AIDEN') heelSay(f, /Ranged$/.test(key) ? 'effort' : move.charge ? 'effort' : 'grunt', /Ranged$/.test(key) ? 1 : move.charge ? 0.75 : 0.35);
}

// ---------------- THROWN SCYTHE (Colby's side K) ----------------
// Flies spinning across the stage, hits once (decent damage), then drops and sticks wherever it lands.
// Colby is bare-handed until he picks it up (K while standing near it). If it falls off the stage it
// comes back to him after a moment. KO, ultimate or a new match also give it back.
// After its flight it HOVERS, spinning in place for hoverTime (a spacing tool: it chips anyone who touches it).
// While it hovers, side K (or K) RECALLS it - it flies back to his hand like a boomerang, hitting on the way.
// If he lets it run out, it drops and sticks, and he fights bare-handed until he picks it up.
const SCYTHE_THROW = { speed: 1250, flyTime: 0.45, spin: 28, r: 46, pickup: 90,   // (faster throw, about the same distance)
  hit: { dmg: 14, base: 430, growth: 6, angle: 40 },
  hoverTime: 1.4, hoverSpin: 30, hoverEvery: 0.4, hoverHit: { dmg: 3, base: 160, growth: 1.2, angle: 70 },
  recallSpeed: 1500, recallHit: { dmg: 6, base: 300, growth: 4, angle: 35 } };
const scythes = [];     // thrown weapons (scythe or greatsword - see .weapon)
// COLBY'S RECALL: anyone in the scythe's way home is CAUGHT on it and carried back to him - dropped right in front of him, still
// stunned for a moment (stun), so he can combo them. (hit: the cut that catches them - light, it's the combo that hurts)
const SCY_CARRY = { reach: 10, drop: 48, stun: 0.5, hit: { dmg: 5, base: 120, growth: 0.4, angle: 35 } };
const COLBY_SCYTHE_SPEED = 1.08;   // how fast COLBY's scythe attacks play
const moveUsesScythe = m => !!m && !!((m.strike && (m.strike.sc || m.strike.sw !== undefined)) || (m.wind && m.wind.sc) || m.spinScythe || m.throwScythe);

// ---------------- WEAPONS: Colby's SCYTHE and Colten's GREATSWORD ----------------
// Each of them holds one weapon (or none, after throwing it). WHICH weapon they hold decides their weapon
// moves and how they're drawn: Colby holding the greatsword fights with Colten's sword moves, and Colten
// holding the scythe fights with Colby's scythe moves (their own kicks / look / hair stay theirs).
// RIVALS: if one throws his weapon at the other while the other is EMPTY-HANDED (his own weapon thrown),
// the other CATCHES it out of the air and keeps it as long as he holds it. A KO puts every weapon back with
// its owner.
// COLTEN wielding Sevon's KATANA: Sevon's sword work on J, his sword forms on K, and side K throws it
const COLTEN_KATANA_KIT = (() => {
  const S = SEVON_MOVES, k = {};
  for (const key of ['counter', 'jab', 'jab2', 'jab3', 'sideGround', 'upGround', 'downGround', 'dashAttack', 'nair', 'fair', 'bair', 'uair', 'dair', 'upRanged']) if (S[key]) k[key] = S[key];
  k.neutralRanged = S.unknowingFire;
  k.downRanged = S.blazingUniverse || S.downGround;
  k.sideRanged = { name: 'Gate Throw', startup: 0.14, active: 0.06, endlag: 0.34, landLag: 0.16, throwScythe: true,
    wind: S.sideRanged.wind, strike: S.sideRanged.strike, fire(f) { throwScythe(f); } };
  return k;
})();
// COLTEN wielding Hailie's KUNAI: her knife work on J, her kunai on K (side K: throw / teleport to it, up K: Kunai Rise) -
// and NEUTRAL K throws it away (side K is the kunai itself). Not her Rasengan or her portals - those aren't the weapon.
const COLTEN_KUNAI_KIT = (() => {
  const S = HAILIE_MOVES, k = {};
  for (const key of ['counter', 'jab', 'jab2', 'jab3', 'sideGround', 'upGround', 'downGround', 'dashAttack', 'nair', 'fair', 'bair', 'uair', 'dair', 'sideRanged', 'upRanged']) if (S[key]) k[key] = S[key];
  k.downRanged = S.downGround;
  k.neutralRanged = { name: 'Gate Throw', startup: 0.1, active: 0.06, endlag: 0.3, landLag: 0.14, throwScythe: true,
    wind: H_POSE.throwW, strike: H_POSE.throwS, fire(f) { throwScythe(f); } };
  return k;
})();
// (katana / kunai: Sevon and Hailie never run out - when Colten rips one away they just draw a SPARE. No "owner" to go home to.)
const WEAPONS = { scythe: { name: 'SCYTHE', owner: 'COLBY' }, sword: { name: 'DRAGONSLAYER', owner: 'COLTEN' },
                  katana: { name: 'KATANA', owner: 'SEVON', kit: COLTEN_KATANA_KIT, spare: true },
                  kunai: { name: 'KUNAI', owner: 'HAILIE', kit: COLTEN_KUNAI_KIT, spare: true } };
const CATCH = { window: 0.22, reach: 14 };   // press K within this many seconds of it reaching you (a little extra reach)
// Wielding the RIVAL'S weapon: Colby is quick with Colten's greatsword (faster swings, same power);
// Colten is a brute with Colby's scythe (hits harder, swings slower). Only their weapon moves change.
const RIVAL_WIELD = { COLBY: { speed: 1.25, power: 1 }, COLTEN: { speed: 0.85, power: 1.2 } };
const nativeWeapon = f => (CHARACTERS[f.char] && CHARACTERS[f.char].look && CHARACTERS[f.char].look.weapon) || null;
const weaponUser = f => !!nativeWeapon(f) && !f.minion;
function weaponLook(w) {
  if (w === 'scythe') { const L = CHARACTERS.COLBY.look; return { scythe3d: true, greatsword: false, bleed: true, idle: L.idle, carry: L.carry, stow: L.stow }; }
  if (w === 'katana') return { scythe3d: false, greatsword: true, katana: true, bleed: false, fireHits: true, idle: CHARACTERS.SEVON.look.idle, carry: undefined, stow: undefined };
  if (w === 'kunai') return { scythe3d: false, greatsword: false, kunaiHand: true, bleed: true, idle: H_POSE.idle, carry: undefined, stow: undefined };   // (Hailie's kunai, reverse grip)
  return { scythe3d: false, greatsword: true, bleed: false, idle: CHARACTERS.COLTEN.look.idle, carry: undefined, stow: undefined };
}
function equipWeapon(f, w) {
  const C = CHARACTERS[f.char];
  f.weapon = w;
  const R = w && w !== nativeWeapon(f) ? RIVAL_WIELD[f.char] : null;    // holding the rival's weapon
  f.weaponSpeed = R ? R.speed : 1; f.weaponPower = R ? R.power : 1;
  const base = lookFor(f.char, f.alt);                                            // (keeps their alt skin)
  if (!w) { f.noScythe = true; f.moveset = C.moves; f.look = f.char === 'COLBY' ? { ...base, idle: OM_STANCE } : base; return; }      // empty-handed: his own kicks + bare-handed string (COLBY: the Old Man's karate stance, no scythe to hold)
  f.noScythe = false;
  if (w === nativeWeapon(f)) { f.moveset = f.char === 'COLTEN' && f.colMelee === 'axe' ? coltenAxeMoves() : coltenPS(f) ? coltenPSMoves() : coltenFist(f) ? coltenFistMoves() : C.moves; f.look = coltenPS(f) ? coltenPSLook(base) : coltenFist(f) ? coltenFistLook(base) : base; }   // (COLTEN with the POWER AXE: its own J string)             // his own weapon: his own kit
  else { f.moveset = WEAPONS[w].kit || CHARACTERS[WEAPONS[w].owner].moves; f.look = { ...base, ...weaponLook(w) }; }   // someone else's weapon: THEIR moveset
}
// The rival catches a thrown weapon out of the air
function catchWeapon(t, s) {
  equipWeapon(t, s.weapon);
  t.face = -s.dir || t.face;
  burst(s.x, s.y, ['#ffffff', '#ffd23f', '#cfd8e6'], 18, 0, Math.PI, 420, { grav: 0 });
  ring(s.x, s.y);
  painTexts.push({ x: t.x, y: t.y - 140, t: 0.9, max: 0.9, text: 'CAUGHT THE ' + WEAPONS[s.weapon].name + '!', big: true });
  hitstop = Math.max(hitstop, 0.08); shake = Math.max(shake, 8);
  sfx.shing ? sfx.shing() : sfx.block();
}
// ---------------- COLTEN: MASTER OF ALL WEAPONS (Gilgamesh) ----------------
// His grab tears the weapon out of their hands and it's HIS until he throws it (side K) - and he fights with THEIR moveset.
// His own Dragonslayer goes into the GATE (a golden ripple in the air) and falls back into his hand when he throws the stolen
// one away. Colby is left bare-handed until he gets his scythe back; Sevon just gets a "!" and draws a spare katana.
function gateFx(x, y) {
  for (let k = 0; k < 3; k++) auraWaves.push({ x, y, t: -k * 0.08, dur: 0.45, max: 50 + k * 22, color: '#ffd23f' });
  burst(x, y, ['#ffd23f', '#fff3a8', '#ffffff'], 18, 0, Math.PI, 300, { grav: 0 });
  ring(x, y); sfx.shing ? sfx.shing() : sfx.block();
}
function coltenDisarm(f, t) {
  if (t.minion) return;
  let w = null;
  if (t.char === 'SEVON') w = 'katana';
  else if (t.char === 'HAILIE') w = 'kunai';
  else if (t.weapon && !t.noScythe && WEAPONS[t.weapon] && t.weapon !== nativeWeapon(f)) w = t.weapon;
  if (!w) return;
  if (!WEAPONS[w].spare) equipWeapon(t, null);                         // (Colby: bare-handed until he gets it back)
  if (f.weapon && f.weapon === nativeWeapon(f)) { f.gateSword = true; gateFx(f.x - f.face * 26, f.y - 120); }   // his own: into the Gate
  else if (f.weapon) scythes.push({ owner: f, weapon: f.weapon, x: f.x - f.face * 20, y: f.y - 70, vx: -f.face * 220, vy: -320,   // another stolen one: dropped
                                    dir: f.face, ang: 0, state: 'fall', t: 0, hit: new Set(), lostT: 0 });
  equipWeapon(f, w);
  t.damage += 3; t.hitFlash = 0.1;
  burst(t.x + t.face * 20, t.y - 60, ['#ffffff', '#cfd8e6', '#ffd23f'], 16, 0, Math.PI, 380, { grav: 400 });
  painTexts.push({ x: f.x, y: f.y - 150, t: 1.1, max: 1.1, text: 'TOOK THE ' + WEAPONS[w].name + '!', big: true });
  if (WEAPONS[w].spare) {                                              // SEVON: "!" - then he draws a spare
    painTexts.push({ x: t.x, y: t.y - 128, t: 1.0, max: 1.0, text: '!', big: true, ult: true });
    t.spareSwordT = 0.9; if (sfx.parry) sfx.parry();
  }
  hitstop = Math.max(hitstop, 0.1); shake = Math.max(shake, 8);
}
// KO: whatever he held goes back to its owner, and his own weapon comes back to him.
// (MIRROR MATCHES: two Colbys = two scythes. Every weapon belongs to ONE fighter - nobody's ever left without their own
//  because someone else with the same weapon died.)
const hasOwnWeapon = o => o.weapon === nativeWeapon(o) || (o.gateSword && !!nativeWeapon(o)) || scythes.some(s => s.owner === o && s.weapon === nativeWeapon(o));
const weaponCopies = w => fighters.filter(q => !q.minion && !q.out && (q.weapon === w || (q.gateSword && nativeWeapon(q) === w))).length + scythes.filter(s => s.weapon === w).length;
const weaponOwners = w => fighters.filter(q => !q.minion && !q.out && nativeWeapon(q) === w).length;
function giveWeaponBack(w) {
  // to an owner who's MISSING theirs (not just the first one with that weapon)
  const o = fighters.find(q => !q.minion && !q.out && nativeWeapon(q) === w && !hasOwnWeapon(q));
  if (!o) return;
  equipWeapon(o, w);
}
function resetWeapons(f) {
  f.gateSword = false;
  const mine = nativeWeapon(f);
  if (!mine && !f.weapon) return;
  const held = f.weapon;
  for (let i = scythes.length - 1; i >= 0; i--) {                  // anything he threw that's still lying around
    const s = scythes[i];
    if (s.owner === f) { scythes.splice(i, 1); if (s.weapon !== mine) giveWeaponBack(s.weapon); }
  }
  if (held && held !== mine) { f.weapon = null; giveWeaponBack(held); }
  if (mine) {
    equipWeapon(f, mine);                                        // HE ALWAYS COMES BACK WITH HIS OWN WEAPON
    // ...and if that leaves one too many of it in play (a RIVAL - Colten - was holding it), the rival lets it go.
    // Never another fighter whose OWN weapon it is (the other Colby in a mirror match keeps his).
    if (weaponCopies(mine) > weaponOwners(mine)) {
      const o = fighters.find(q => q !== f && !q.minion && q.weapon === mine && nativeWeapon(q) !== mine);
      if (o) { if (o.gateSword) { o.gateSword = false; equipWeapon(o, nativeWeapon(o)); } else equipWeapon(o, null); }
      else { const k = scythes.findIndex(s => s.weapon === mine && (!s.owner || nativeWeapon(s.owner) !== mine)); if (k >= 0) scythes.splice(k, 1); }
    }
  }
}
function throwScythe(f) {
  const w = f.weapon || nativeWeapon(f) || 'scythe';
  equipWeapon(f, null);
  if (f.gateSword && w !== nativeWeapon(f)) {                 // COLTEN threw a STOLEN weapon: his own drops out of the Gate into his hand
    f.gateSword = false; equipWeapon(f, nativeWeapon(f));
    gateFx(f.x - f.face * 18, f.y - 120);
  }
  scythes.push({ owner: f, weapon: w, x: f.x + f.face * 40, y: f.y - 72, vx: f.face * SCYTHE_THROW.speed * (f.char === 'COLBY' ? COLBY_NERF.throwSpeed : 1), vy: -40, dir: f.face,
                 ang: 0, state: 'fly', t: 0, hit: new Set(), lostT: 0 });
  sfx.whoosh(true);
}
// back in his hand: whatever he threw (if anything's out there)
function returnScythe(f) {
  const i = scythes.findIndex(s => s.owner === f);
  if (i < 0) return;
  const w = scythes[i].weapon;
  scythes.splice(i, 1);
  equipWeapon(f, w);
}
// The thrown scythe stops and spins in place (from its flight, or right where it bit into someone)
function startScytheHover(s) {
  s.state = 'hover'; s.hoverT = s.warp ? WARP.hover : SCYTHE_THROW.hoverTime; s.chip = new Map(); s.t = 0;
  ring(s.x, s.y);
}
// Side K / K while it's hovering: call it back to his hand
function recallScythe(f) {
  const s = scythes.find(q => q.owner === f && q.state === 'hover');
  if (!s) return false;
  s.state = 'recall'; s.t = 0; s.recallHit = new Set(); s.fromX = s.x;
  for (const t of fighters) if (t !== f && circleHitsFighter(s.x, s.y, SCYTHE_THROW.r + 8 + SCY_CARRY.reach, t)) s.recallHit.add(t);   // (whoever it's ALREADY cutting isn't caught by the call-back - only people in its way home)
  burst(s.x, s.y, ['#ffffff', '#cfd8e6'], 10, 0, Math.PI, 300, { grav: 0 });
  sfx.whoosh(true);
  return true;
}
function pickupScythe(f, s) {
  const i = scythes.indexOf(s); if (i >= 0) scythes.splice(i, 1);
  equipWeapon(f, s.weapon || 'scythe');
  f.action = { type: 'land', t: 0, dur: 0.2 };          // quick crouch to grab it
  burst(s.x, s.y - 10, ['#ffffff', '#cfd8e6'], 10, -Math.PI / 2, 0.8, 260);
  sfx.shing ? sfx.shing() : sfx.block();
}
// WEAPON WATCHDOG: a weapon someone in the match needs (Colby's scythe, Colten's greatsword) must always exist
// somewhere - in a hand, or out in the world (flying, hovering, stuck in the floor...). If one ever goes missing (it
// vanished, its thrower left the match...), it drops back down onto the stage after a moment for its owner to pick
// up. (One being held by the rival who caught it isn't missing.)
const WEAPON_LOST_T = 0.8;
const weaponLost = {};
function weaponWatchdog(dt) {
  for (const f of fighters) if (f.spareSwordT > 0) {                   // Sevon drawing his SPARE katana
    f.spareSwordT -= dt;
    if (f.spareSwordT <= 0) { burst(f.x + f.face * 18, f.y - 60, ['#ffffff', '#ff7a1a'], 10, 0, Math.PI, 300, { grav: 0 }); sfx.shing ? sfx.shing() : sfx.block(); }
  }
  for (let i = scythes.length - 1; i >= 0; i--) {                       // a thrown KATANA lying around: Sevon walks over it = takes it back
    const q = scythes[i]; if (!(q.weapon === 'katana' || q.weapon === 'kunai') || q.state !== 'stuck') continue;   // (a thrown KUNAI: the same, with Hailie)
    q.stuckT = (q.stuckT || 0) + dt;
    const sv = fighters.find(o => o.char === WEAPONS[q.weapon].owner && o.respawnTimer <= 0 && Math.hypot(o.x - q.x, (o.y - 30) - q.y) < 70);
    if (sv || q.stuckT > 12) { scythes.splice(i, 1); if (sv) { burst(q.x, q.y - 20, ['#ffffff', '#ff7a1a'], 10, -Math.PI / 2, 0.8, 260); sfx.shing ? sfx.shing() : sfx.block(); } }
  }
  for (const owner of fighters) {
    const w = nativeWeapon(owner);
    if (!w || owner.minion || owner.out || WEAPONS[w] && WEAPONS[w].spare) continue;
    const key = w + owner.slot;
    // missing = not in his hand, not out in the world as his, and there are fewer of it in play than fighters it belongs to
    // (a rival holding it - Colten took it - still counts: it's in play)
    if (hasOwnWeapon(owner) || weaponCopies(w) >= weaponOwners(w)) { weaponLost[key] = 0; continue; }
    weaponLost[key] = (weaponLost[key] || 0) + dt;
    if (weaponLost[key] < WEAPON_LOST_T) continue;
    weaponLost[key] = 0;
    const x = clamp(owner.respawnTimer > 0 ? STAGE.x + STAGE.w / 2 : owner.x, STAGE.x + 90, STAGE.x + STAGE.w - 90);
    scythes.push({ owner, weapon: w, x, y: STAGE.y - 520, vx: 0, vy: 0, dir: owner.face || 1, ang: 0, state: 'fall', t: 0, hit: new Set(), lostT: 0 });
    hudToast = { text: WEAPONS[w].name + ' DROPPED BACK ONTO THE STAGE', t: 1.8 };
  }
}
// COLBY's TIME meter fills off the thrown scythe and REAPER'S AETHER too (it only ever counted plain melee hits and shots)
function timeMeterHit(o, t, d0) {
  if (o && o.look && o.look.timeStop && !o.minion && t.damage > d0 && !(t.action && t.action.type === 'timeStop')) o.timeMeter = Math.min(100, (o.timeMeter || 0) + TIME_STOP.gain);
}
// THE THROWN SCYTHE vs SHOTS: flying, spinning in place or coming home, it CUTS THROUGH ordinary shots (they're stopped dead
// right there) - and a BEAM / big ki attack that meets it head on (anything that can beam clash) LOCKS INTO A BEAM CLASH
// with it, Colby pushing his spinning scythe against it. Win: it carries on into them. Lose: it's knocked out of the air.
const SCY_SHOT_SKIP = ['beam', 'disc', 'dragon', 'tiger', 'batarang', 'fkPillar', 'fkBurn', 'fkToss', 'fkPatch', 'fkBomb', 'fkArc', 'amaShot', 'tile', 'wave'];
function scytheVsShots(s) {
  const o = s.owner; if (!o || o.minion || (s.weapon && s.weapon !== 'scythe')) return false;
  for (const q of projectiles) {
    if (!q.owner || q.owner === o || allies(o, q.owner) || q.clash || q.scyProxy || q.scyStopped) continue;
    if (bcClashable(q)) {                                          // a BEAM CLASH (if they're both free to fight it out)
      if (s.state !== 'fly' && s.state !== 'hover') continue;
      const cx = bcContact(q, { kind: 'scy', x: s.x, y: s.y, r: SCYTHE_THROW.r });
      if (cx === null) continue;
      if (!bcFree(o) || !bcFree(q.owner)) { s.state = 'fall'; s.vx = -Math.sign(q.vx || (q.dir || 1)) * 200; s.vy = -300; burst(s.x, s.y, ['#ffffff', '#cfd8e6'], 14, 0, Math.PI, 400, { grav: 0 }); sfx.block(); return true; }   // (can't: knocked away)
      const P = { owner: o, scyProxy: s, x: s.x, y: s.y, vx: 0, vy: 0, r: SCYTHE_THROW.r, color: '#cfd8e6', life: 5, max: 5, trail: [], hit: new Set(), pierce: false,
                  dmg: SCYTHE_THROW.hit.dmg, base: SCYTHE_THROW.hit.base, growth: SCYTHE_THROW.hit.growth, angle: SCYTHE_THROW.hit.angle, mult: powerOf(o) };
      projectiles.push(P); s.state = 'clash'; s.proxy = P;
      startBeamClash(P, q, cx);
      if (!P.clash) { const k = projectiles.indexOf(P); if (k >= 0) projectiles.splice(k, 1); s.state = 'hover'; s.hoverT = SCYTHE_THROW.hoverTime; s.chip = s.chip || new Map(); s.proxy = null; }   // (too close to fight it out)
      return true;
    }
    if (q.kind && SCY_SHOT_SKIP.includes(q.kind)) continue;          // (zones / beams / ultimates: it can't stop those)
    if (q.kunai || q.fkZone || q.ult || q.eraser || q.groundWave || q.phase === 'hold') continue;
    if (Math.hypot(q.x - s.x, q.y - s.y) > (q.r || 8) + SCYTHE_THROW.r) continue;
    q.scyStopped = true; q.life = 0; q.vx = 0; q.vy = 0;           // CUT: stopped dead
    burst(q.x, q.y, ['#ffffff', '#cfd8e6', q.color || '#ffffff'], 14, 0, Math.PI, 420, { grav: 0 });
    bolt(q.x, q.y, Math.random() * Math.PI * 2, 30, 0.08, '#ffffff'); shake = Math.max(shake, 4); sfx.block();
  }
  return false;
}
function updateScythes(dt) {
  for (let i = scythes.length - 1; i >= 0; i--) {
    const s = scythes[i];
    s.t += dt;
    if (!fighters.includes(s.owner)) { scythes.splice(i, 1); continue; }
    if (s.state === 'aether') {                               // REAPER'S AETHER: flung up overhead - the move moves it
      s.ang += s.dir * SCYTHE_THROW.spin * 1.4 * dt;
      const a = s.owner.action;
      if (!a || a.type !== 'attack' || !a.move.aether || a.aeScythe !== s) { s.state = 'fall'; s.vx = 0; s.vy = 0; }   // (he got knocked out of it: it just drops)
      continue;
    }
    // RIVAL CATCH: an empty-handed weapon user (not the thrower) who PRESSES K (B) as it reaches him catches
    // it, and it's his now. Mistime it (or don't press) and it hits him like any thrown weapon.
    if (s.state === 'fly' || s.state === 'hover') {
      const c = fighters.find(t => t !== s.owner && t.char === 'COLTEN' && weaponUser(t) && t.noScythe && t.respawnTimer <= 0 && !isIntangible(t) &&   // (only COLTEN catches other people's weapons)
                                   time - (t.spcTapT ?? -9) <= CATCH.window &&
                                   !(t.action && ['hitstun', 'grabbed', 'thrown', 'ultVictim', 'dizzy'].includes(t.action.type)) &&
                                   circleHitsFighter(s.x, s.y, SCYTHE_THROW.r + CATCH.reach, t));
      if (c) { scythes.splice(i, 1); c.action = null; c.spcBuf = 0; c.spcTapT = -9; catchWeapon(c, s); continue; }
    }
    if ((s.state === 'fly' || s.state === 'hover' || s.state === 'recall') && scytheVsShots(s)) continue;
    if (s.state === 'clash') {                                     // LOCKED IN A BEAM CLASH: it sits where the struggle puts it, spinning
      const P = s.proxy, alive = P && projectiles.includes(P);
      s.ang += s.dir * SCYTHE_THROW.spin * 1.4 * dt;
      if (alive) { s.x = P.x; s.y = P.y; continue; }
      s.proxy = null;
      if (P && P.bcDone && P.scyWon) startScytheHover(s);           // (it won and ran them over: it spins there, ready to call back)
      else { s.state = 'fall'; s.vx = 0; s.vy = -200; }             // (it lost: knocked out of the air)
      continue;
    }
    const SW = s.weapon === 'sword' ? 1.2 : s.weapon === 'katana' ? 0.85 : s.weapon === 'kunai' ? 0.6 : 1;   // (a kunai: lighter still)   // the Dragonslayer hits harder when thrown, a katana lighter
    if (s.state === 'fly') {
      s.x += s.vx * dt; s.y += s.vy * dt; s.ang += s.dir * SCYTHE_THROW.spin * dt;
      if (Math.random() < dt * 40) particles.push({ x: s.x, y: s.y, vx: 0, vy: 0, life: 0.08, max: 0.08, size: 1, color: '#cfd8e6', type: 'bit', grav: 0 });
      { const SH = s.warp ? WARP.hit : SCYTHE_THROW.hit; ubSweep(s.owner, s.x, s.y, SCYTHE_THROW.r, SH.dmg * SW * powerOf(s.owner), s.dir, s, 'fly'); }   // (the ULT BALL)
      for (const t of fighters) {
        if (t === s.owner || t.respawnTimer > 0 || s.hit.has(t) || phasedThrough(s, t)) continue;
        if (!circleHitsFighter(s.x, s.y, SCYTHE_THROW.r, t)) continue;
        if (allies(s.owner, t)) continue;
        s.hit.add(t);
        const SH = s.warp ? WARP.hit : SCYTHE_THROW.hit, d0 = t.damage;   // (the warp scythe cuts through and keeps going)
        if (applyHit(t, { ...SH, dmg: SH.dmg * SW }, s.dir, powerOf(s.owner), s.x, s.y, { by: s.owner })) {
          timeMeterHit(s.owner, t, d0);
          // it bites in... and stops dead right there, spinning
          if (!s.warp) startScytheHover(s);
          if (s.weapon !== 'sword' && !t.shielding) addBleed(t);   // the thrown scythe makes them bleed too
          if (gore) burst(s.x, s.y, BLOOD, 14, s.dir > 0 ? 0 : Math.PI, 0.8, 420, { stain: true });
        }
      }
      if (s.state === 'fly' && s.t >= (s.flyT ?? SCYTHE_THROW.flyTime)) { if (s.warp) { s.vx = s.vy = 0; } startScytheHover(s); }
    } else if (s.state === 'hover') {
      // SPINNING IN PLACE: slows to a stop, whirls, and chips anyone who touches it every hoverEvery seconds
      s.vx *= Math.exp(-dt * 14); s.vy *= Math.exp(-dt * 14);
      s.x += s.vx * dt; s.y += s.vy * dt + Math.sin(s.t * 6) * 6 * dt;
      s.ang += s.dir * SCYTHE_THROW.hoverSpin * dt;
      if (Math.random() < dt * 30) particles.push({ x: s.x + (Math.random() - 0.5) * 60, y: s.y + (Math.random() - 0.5) * 60, vx: 0, vy: 0,
                                                    life: 0.1, max: 0.1, size: 1, color: '#cfd8e6', type: 'bit', grav: 0 });
      ubSweep(s.owner, s.x, s.y, SCYTHE_THROW.r + 8, SCYTHE_THROW.hoverHit.dmg * powerOf(s.owner), s.dir, s, 'hover', SCYTHE_THROW.hoverEvery);
      for (const t of fighters) {
        if (t === s.owner || allies(s.owner, t) || t.respawnTimer > 0 || projPhase(t)) continue;
        if ((s.chip.get(t) || 0) > 0 || !circleHitsFighter(s.x, s.y, SCYTHE_THROW.r + 8, t)) continue;
        s.chip.set(t, SCYTHE_THROW.hoverEvery);
        const d0 = t.damage;
        applyHit(t, { ...SCYTHE_THROW.hoverHit }, Math.sign(t.x - s.x) || s.dir, powerOf(s.owner), s.x, s.y, { by: s.owner });
        timeMeterHit(s.owner, t, d0);
      }
      for (const [t, c] of s.chip) s.chip.set(t, c - dt);
      s.hoverT -= dt;
      if (s.hoverT <= 0) {
        if (s.warp || (s.owner && s.owner.char === 'COLTEN')) { s.state = 'recall'; s.t = 0; s.recallHit = new Set(); }    // the warp scythe he never warped to / COLTEN's sword (always): comes home
        else { s.state = 'fall'; s.vx = 0; s.vy = -120; }                         // ran out: drops to the floor
      }
    } else if (s.state === 'recall') {
      // BOOMERANG: homes straight back to his hand, hitting anyone in the way (once each)
      const o = s.owner, tx = o.x + o.face * 18, ty = o.y - 64;
      const dx = tx - s.x, dy = ty - s.y, d = Math.hypot(dx, dy) || 1;
      const sp = SCYTHE_THROW.recallSpeed;
      s.x += dx / d * sp * dt; s.y += dy / d * sp * dt; s.ang -= s.dir * SCYTHE_THROW.spin * 1.2 * dt;
      if (Math.random() < dt * 40) particles.push({ x: s.x, y: s.y, vx: 0, vy: 0, life: 0.1, max: 0.1, size: 1, color: '#ffffff', type: 'bit', grav: 0 });
      ubSweep(o, s.x, s.y, SCYTHE_THROW.r, SCYTHE_THROW.recallHit.dmg * powerOf(o), Math.sign(dx) || -s.dir, s, 'recall');
      for (const t of fighters) {
        if (t === o || allies(o, t) || t.respawnTimer > 0 || s.recallHit.has(t) || projPhase(t)) continue;
        if (!circleHitsFighter(s.x, s.y, SCYTHE_THROW.r + SCY_CARRY.reach, t)) continue;
        s.recallHit.add(t);
        const d0 = t.damage;
        if (applyHit(t, { ...SCY_CARRY.hit }, Math.sign(dx) || -s.dir, powerOf(o), s.x, s.y, { by: o }) && t.action && t.action.type === 'hitstun' && o.char === 'COLBY') {
          (s.carry || (s.carry = [])).push(t);                     // CAUGHT on the blade
          if (gore) burst(t.x, t.y - 50, BLOOD, 8, 0, Math.PI, 300, { stain: true });
        }
        timeMeterHit(o, t, d0);
      }
      if (s.carry) s.carry = s.carry.filter(t => {                 // ...carried along on it, back to him
        if (t.respawnTimer > 0 || !t.action || t.action.type !== 'hitstun') return false;
        t.x = s.x - Math.sign(dx || 1) * 10; t.y = s.y + 52; t.vx = 0; t.vy = 0; t.ground = false;
        t.action.dur = Math.max(t.action.dur, t.action.t + 0.2); t.action.locked = true;
        return true;
      });
      if (d < 40 || s.t > 2) {                                                     // caught it!
        scythes.splice(i, 1);
        for (const t of s.carry || []) {                           // ...and whoever came with it lands right in front of him, still reeling: COMBO THEM
          const side = Math.sign((s.fromX ?? o.x + o.face) - o.x) || o.face;   // (on the side it came from)
          t.x = clamp(o.x + side * SCY_CARRY.drop, BLAST.left + 40, BLAST.right - 40); t.y = Math.min(t.y, o.y); t.vx = 0; t.vy = 0;
          t.face = -side; o.face = side; t.action.dur = t.action.t + SCY_CARRY.stun; t.action.locked = true;
          dust(t.x, o.y, 8, 1.4);
        }
        if (o.noScythe) equipWeapon(o, s.weapon || 'scythe');
        else giveWeaponBack(s.weapon);                       // (his hands are full: it goes home to its owner)
        burst(tx, ty, ['#ffffff', '#cfd8e6'], 12, 0, Math.PI, 300, { grav: 0 });
        sfx.shing ? sfx.shing() : sfx.block();
        continue;
      }
    } else if (s.state === 'fall') {
      const py = s.y;
      s.vy += GRAVITY * dt; s.vx *= Math.exp(-dt * 1.5);
      s.x += s.vx * dt; s.y += s.vy * dt; s.ang += s.dir * SCYTHE_THROW.spin * 0.5 * dt;
      // still a spinning blade on the way DOWN: one light cut each (and the ULT BALL)
      ubSweep(s.owner, s.x, s.y, SCYTHE_THROW.r, SCYTHE_THROW.hoverHit.dmg * powerOf(s.owner), s.dir, s, 'fall');
      const fell = s.fallHit || (s.fallHit = new Set());
      for (const t of fighters) {
        if (t === s.owner || allies(s.owner, t) || t.respawnTimer > 0 || fell.has(t) || projPhase(t) || !circleHitsFighter(s.x, s.y, SCYTHE_THROW.r, t)) continue;
        fell.add(t); const d0 = t.damage;
        applyHit(t, { ...SCYTHE_THROW.hoverHit }, Math.sign(t.x - s.x) || s.dir, powerOf(s.owner), s.x, s.y, { by: s.owner });
        timeMeterHit(s.owner, t, d0);
      }
      for (const surf of [STAGE, ...PLATFORMS]) {                // lands and sticks
        if (py <= surf.y && s.y >= surf.y && s.x > surf.x && s.x < surf.x + surf.w) {
          s.y = surf.y; s.state = 'stuck'; s.vx = s.vy = 0;
          dust(s.x, s.y, 8, 1.2); sfx.block();
          break;
        }
      }
      if (s.y > STAGE.y + 450 || s.x < BLAST.left || s.x > BLAST.right) {
        // Fell off the stage: after a moment it drops back down from the sky ONTO the stage (near the
        // edge it went off) - he still has to go get it.
        s.lostT += dt;
        if (s.lostT > 1.2) {
          s.x = clamp(s.x, STAGE.x + 90, STAGE.x + STAGE.w - 90);
          s.y = STAGE.y - 520; s.vx = 0; s.vy = 0; s.lostT = 0; s.t = 0;
          hudToast = { text: 'SCYTHE DROPPED BACK ONTO THE STAGE', t: 1.8 };
        }
      }
    }
  }
}
// a thrown GREATSWORD: spinning end over end in the air, planted point-down in the floor when it lands
function drawThrownSword(s) {
  // the DRAGONSLAYER in the air / planted in the floor point-down
  ctx.save();
  const stuck = s.state === 'stuck';
  ctx.translate(snap(s.x), snap(s.y - (stuck ? 80 : 0)));
  ctx.rotate(stuck ? Math.PI / 2 + s.dir * 0.08 : s.ang);
  ctx.lineCap = 'round';
  const poly = pts => { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); };
  ctx.fillStyle = sketch ? PAPER : '#3d4047'; poly([[-40, 13], [86, 13], [108, 0], [86, -13], [-40, -13]]); ctx.fill();
  ctx.strokeStyle = sketch ? '#222' : '#1b1c20'; ctx.lineWidth = 1.8; ctx.stroke();
  if (!sketch) {                                                                                   // double-edged: both sides sharpened
    ctx.fillStyle = '#8c939c';
    for (const k of [1, -1]) { poly([[-40, 13 * k], [86, 13 * k], [108, 0], [86, 10 * k], [-40, 10 * k]]); ctx.fill(); }
    ctx.strokeStyle = '#2c2e34'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-38, 0); ctx.lineTo(102, 0); ctx.stroke();
  }
  ctx.strokeStyle = sketch ? '#222' : '#2b2d32'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-42, -17); ctx.lineTo(-42, 17); ctx.stroke();                 // crossbar
  ctx.strokeStyle = sketch ? '#222' : '#2a1c10'; ctx.lineWidth = 5.5;
  ctx.beginPath(); ctx.moveTo(-44, 0); ctx.lineTo(-74, 0); ctx.stroke();                    // grip
  ctx.restore();
}
function drawThrownKatana(s) {
  ctx.save();
  const stuck = s.state === 'stuck';
  ctx.translate(snap(s.x), snap(s.y - (stuck ? 50 : 0)));
  ctx.rotate(stuck ? Math.PI / 2 + s.dir * 0.06 : s.ang);
  ctx.lineCap = 'round';
  ctx.strokeStyle = sketch ? '#222' : '#0e0c0c'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-20, 0); ctx.quadraticCurveTo(25, -4, 70, -2); ctx.stroke();
  ctx.strokeStyle = sketch ? PAPER : '#e3e8ef'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(-18, 0); ctx.quadraticCurveTo(25, -4, 70, -2); ctx.stroke();
  ctx.fillStyle = sketch ? '#222' : '#c9a443'; ctx.beginPath(); ctx.ellipse(-22, 0, 3, 7, 0, 0, Math.PI * 2); ctx.fill();   // tsuba
  ctx.strokeStyle = sketch ? '#222' : '#7a1e14'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-25, 0); ctx.lineTo(-44, 0); ctx.stroke();   // red-wrapped grip
  ctx.restore();
}
function drawThrownScythes() {
  for (const s of scythes) {
    if (s.weapon === 'sword') drawThrownSword(s);
    else if (s.weapon === 'katana') drawThrownKatana(s);
    else if (s.weapon === 'kunai') drawKunaiShape(snap(s.x), snap(s.y - (s.state === 'stuck' ? 6 : 0)), s.state === 'stuck' ? (s.dir > 0 ? 0.5 : Math.PI - 0.5) : Math.atan2(s.vy || 0, s.vx || s.dir || 1), 1.6);
    else {
    ctx.save();
    ctx.translate(snap(s.x), snap(s.y - (s.state === 'stuck' ? 6 : 0)));
    ctx.rotate(s.state === 'stuck' ? (s.dir > 0 ? -0.12 : Math.PI + 0.12) : s.ang);
    ctx.lineCap = 'round';
    // shaft
    ctx.strokeStyle = sketch ? '#222' : '#0e0c0c'; ctx.lineWidth = pixelMode ? 9 : 8;     // dark outline
    ctx.beginPath(); ctx.moveTo(-40, 0); ctx.lineTo(38, 0); ctx.stroke();
    ctx.strokeStyle = sketch ? PAPER : '#8a6a4e'; ctx.lineWidth = pixelMode ? 5 : 4;      // wooden shaft
    ctx.beginPath(); ctx.moveTo(-40, 0); ctx.lineTo(38, 0); ctx.stroke();
    // blade: a big curved crescent off the end
    ctx.fillStyle = sketch ? PAPER : '#d6dbe3';
    ctx.beginPath(); ctx.moveTo(36, -3); ctx.quadraticCurveTo(10, -38, -26, -30); ctx.quadraticCurveTo(6, -24, 38, 4); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = sketch ? '#222' : '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
    }
    // hovering: a whirling white disc around the blade so you can see its reach - and it flickers just
    // before it drops (last chance to call it back)
    if (s.state === 'hover' && !sketch) {
      const warn = s.hoverT < 0.35 && Math.floor(time * 20) % 2;
      ctx.save(); ctx.globalAlpha = warn ? 0.1 : 0.22; ctx.fillStyle = '#e8eef7';
      ctx.beginPath(); ctx.arc(s.x, s.y, SCYTHE_THROW.r + 10, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = warn ? 0.3 : 0.7; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(s.x, s.y, SCYTHE_THROW.r + 10, s.ang, s.ang + Math.PI * 1.3); ctx.stroke();
      ctx.restore();
    }
    // waiting to be picked up: a pulsing ring
    if (s.state === 'stuck') {
      ctx.save(); ctx.globalAlpha = 0.35 + Math.sin(time * 6) * 0.2; ctx.strokeStyle = s.owner.color; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(s.x, s.y, 46, 9, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
  }
}

// TRACKING DASH (Lance): a short burst toward the nearest opponent in front of him during the
// attack's startup, so his punches close small gaps. Only tracks someone fairly close and in front.
const TRACK = { range: 130, height: 110, keep: 34, max: 40 };   // max = longest glide (px)
function startTrackDash(f, a) {
  let best = null, bestD = Infinity;
  for (const t of fighters) {
    if (t === f || t.respawnTimer > 0) continue;
    const dx = t.x - f.x, dy = Math.abs((t.y - t.h / 2) - (f.y - f.h / 2));
    if (Math.abs(dx) > TRACK.range || dy > TRACK.height) continue;
    if (a.key !== 'bair' && Math.sign(dx) !== f.face && Math.abs(dx) > 10) continue;   // only forward (bair tracks backward)
    if (a.key === 'bair' && Math.sign(dx) !== -f.face) continue;
    if (Math.abs(dx) < bestD) { bestD = Math.abs(dx); best = t; }
  }
  if (!best) return;
  const dist = Math.min(TRACK.max, bestD - TRACK.keep);   // stop just short so the hit lands
  if (dist <= 2) return;
  const dur = Math.max(0.04, a.move.startup);
  a.track = { dir: Math.sign(best.x - f.x), v: dist / dur };
}

function beginActive(f, a) {
  a.phase = 'active';
  a.t = 0;
  if (a.track) { f.vx *= 0.1; a.track = null; }      // tracking dash ends when the hit comes out
  const m = a.move;
  if (m.lunge && f.ground && !a.blink) f.vx = f.face * m.lunge * Math.sqrt(a.mult) * (f.furyT > 0 ? COLTEN_FURY.lunge : 1);   // (a BLINK hit - Colby teleported - doesn't lunge)
  if (f.furyT > 0 && a.btn === 'atk' && !m.noPush) {                            // COLTEN'S FURY: every move drives him further forward
    f.vx += f.face * COLTEN_FURY.push; ghosts.push({ fig: figureOf(f), life: 0.2, max: 0.2, color: '#ff3a1a' });
  }
  if (a.powered) {                                   // charged power jab: explodes forward
    f.vx = f.face * m.chargedHit.lunge;
    burst(f.x + f.face * 30, f.y - 66, ['#ff8a3c', '#ffd23f', '#ffffff'], 20, f.face > 0 ? 0 : Math.PI, 0.5, 700, { grav: 0 });
    shake = Math.max(shake, 8); sfx.whoosh(true);
  }
  if (m.hop && f.ground) { f.vy = -m.hop; f.ground = false; f.y -= 2; a.air = true; }
  if (m.lift && f.ground) { f.y -= m.lift; f.vy = 0; f.ground = false; a.air = true; }   // pops just off the floor
  if (m.airDash && !f.ground) { f.vx = f.face * m.airDash; f.vy = Math.min(f.vy, 0) * 0.3 - 60; }    // air dash kick: burst forward
  const sawSwing = f.char === 'COLTEN' && !f.minion && !coltenFist(f) && f.weapon === 'sword' && moveUsesScythe(m) && !['runAttack', 'jab3', 'downGround', 'neutralRanged'].includes(a.key);   // (not his kicks, shots or the counter)
  if (sawSwing && coltenAxeSfx(f)) {}                                // (the POWER AXE: Colby's scythe sounds, for now)
  else if (sawSwing) coltenSwing(f, a.key === 'jab' ? 'swipe' : a.key === 'jabB' ? 'swipe2' : a.key === 'jab2' ? 'follow' : 'vary');   // COLTEN: the CHAINSWORD (the 2nd hit of his J string: the follow-through)
  else if (m.knife) { if (m.knife !== 'own') sfx.knife(); }          // HAILIE's knife ('own': the move times its cuts itself)
  else sfx.whoosh(!!(m.sweep || m.spinScythe || a.mult > 1.3));      // swing sound
  // AIDEN releasing a CHARGED move: a burst of fire blasts out the way he swings (bigger the longer he held it)
  const cf0 = a.cfrac ?? (a.mult - 1) / CHARGE_BONUS;
  if (f.look && f.look.fireHits && m.charge && cf0 > 0.1) {
    burst(f.x + f.face * 36, f.y - 55, FIRE, Math.round(10 + 26 * cf0), f.face > 0 ? 0 : Math.PI, 0.9, 380 + 420 * cf0, { grav: -200 });
    if (cf0 > 0.6) { ring(f.x + f.face * 30, f.y - 55); shake = Math.max(shake, 6 + 8 * cf0); }
  }
  if (m.fire) m.fire(f, a.mult, a.cfrac ?? (a.mult - 1) / CHARGE_BONUS, a);
}

