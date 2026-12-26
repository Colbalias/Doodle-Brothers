'use strict';
// ---------------- HAILIE: RAIJIN ZERO (ultimate) ----------------
// (An homage to Minato's team ultimate, Flying Raijin: Zero Style.) On the stage: she throws three marked kunai at the nearest enemy - dodge or perfect
// block them and nothing happens. One lands, and the match stops for it (it runs on Hall of Portals' hooks: action 'hDome' with zero: true):
//   ready   her eyes, then kunai fanned in both hands      throw   all of them, everywhere            pass    one goes by them... and she's there: the kick
//   stance  the hand sign, a clone out of the smoke        ball    night falls, the Rasengan          fly     she's at every kunai at once
//   wide    batted round the sky by a yellow light         cloak   the golden cloak goes up           above   down on top of them
//   drive   her from the front, the clone from behind      hit     a Rasengan each                    past    she's through; a blue spark, far off
//   dome    it goes                                        face    the cloak blows out. She smiles
const H_ZERO = { wind: 0.28, speed: 1550, turn: 3.2, life: 0.72, hitR: 34, reach: 1000, fan: 0.13, miss: 0.35,
  thr: 1.35, pass: 2.15, tp: 2.5, kick: 2.86, stance: 3.6, clone: 4.02, run: 4.42, ball: 4.85, fly: 5.6, wide: 6.7, cloak: 7.75, burn: 8.05, above: 8.95, drive: 9.45, behind: 9.82, hit: 10.05, past: 10.75, dome: 11.3, face: 12.35, off: 12.6, back: 13.4,
  cuts: [2.86, 5.86, 6.14, 6.42, 6.84, 7.0, 7.16, 7.32, 7.48, 9.2], cutDmg: 0.75, hitDmg: 2.5, final: { dmg: 5, base: 580, growth: 7.2, angle: 38, ultFinal: true, xray: 'RIBS' } };   // (the same damage and launch as Hall of Portals)
const HZP = {
  wind: pose({ lean: -0.15, bob: -8, legA: [0.6, 0.6], legB: [-0.55, 0.3], armA: [2.4, -0.9], armB: [-1.5, -0.8] }),
  thrown: pose({ lean: 0.35, bob: -10, legA: [0.85, 0.7], legB: [-0.75, 0.25], armA: [1.6, 0.05], armB: [-1.5, 0.1] }),
};
const zeroDef = f => f.action && f.action.def && f.action.def.hZero;
function startHailieZero(f) { f.vx = f.vy = 0; f.action = { type: 'hDome', zero: true, t: 0, ph: 'wind', shots: null, pose: HZP.wind }; }
function stepHailieZero(f, a, dt) {
  const C = H_ZERO; if (a.freeze) return stepZeroScene(f, a, dt);
  f.vx = approach(f.vx, 0, FRICTION * dt); f.vy = 0;
  if (a.ph === 'miss') { if (a.t >= C.miss) f.action = { type: 'land', t: 0, dur: 0.25 }; return; }
  if (a.ph === 'wind') {
    a.pose = HZP.wind; if (a.t < C.wind) return;
    const v = fighters.filter(q => domeFoe(f, q) && Math.hypot(q.x - f.x, q.y - f.y) < C.reach).sort((p, q) => Math.hypot(p.x - f.x, p.y - f.y) - Math.hypot(q.x - f.x, q.y - f.y))[0] || null;
    if (v) f.face = Math.sign(v.x - f.x) || f.face; const x = f.x + f.face * 26, y = f.y - 62, base = v ? Math.atan2(v.y - 50 - y, v.x - x) : f.face > 0 ? 0 : Math.PI;
    a.shots = [-1, 0, 1].map(i => ({ x, y, an: base + i * C.fan, life: C.life, v })); a.ph = 'fly'; a.pose = HZP.thrown; sfx.whoosh(true); sfx.knife(0.5); return;
  }
  a.pose = HZP.thrown;
  for (const k of a.shots) {
    if (k.life <= 0) continue; k.life -= dt;
    if (k.v && domeFoe(f, k.v)) { let d = Math.atan2(k.v.y - 50 - k.y, k.v.x - k.x) - k.an; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) < 1.4) k.an += clamp(d, -C.turn * dt, C.turn * dt); }
    k.x += Math.cos(k.an) * C.speed * dt; k.y += Math.sin(k.an) * C.speed * dt;
    for (const t of fighters) {
      if (!domeFoe(f, t) || Math.hypot(k.x - t.x, k.y - (t.y - 50)) > C.hitR || isIntangible(t) || unstoppable(t) || (t.action && ['air', 'roll', 'spot'].includes(t.action.type))) continue;   // (dodged: it flies on by)
      if (t.shielding && t.shieldAge <= PARRY_WINDOW && parryRoll(t)) { perfectBlockFx(t, k.x, k.y); burst(k.x, k.y, ['#ffffff', '#c9ced8'], 10, 0, Math.PI, 300, { grav: 600 }); a.shots = []; a.ph = 'miss'; a.t = 0; return; }
      startZeroScene(f, a, t); return;
    }
  }
  if (a.shots.every(k => k.life <= 0)) { a.ph = 'miss'; a.t = 0; }
}
function startZeroScene(f, a, v) {
  v.shielding = false; f.vx = f.vy = v.vx = v.vy = 0; const side = Math.sign(v.x - f.x) || f.face;
  Object.assign(a, { freeze: true, victim: v, T: 0, cut: 0, side, shots: [], home: { fx: f.x, fy: f.y, vx: v.x, vy: v.y } });
  v.action = { type: 'hDomeVictim', t: 0, by: f, pose: HDP.held }; ultBanner = null; hitstop = Math.max(hitstop, 0.1); sfx.hit(0.4); sfx.vanish(0.8);
}
function stepZeroScene(f, a, dt) {
  const C = H_ZERO, v = a.victim, h = a.home, T0 = a.T; a.T += dt / uiRealRate(); const T = a.T, at = t => T0 < t && T >= t, pw = (f.ultPower || 1) * powerOf(f);
  if (!v || !fighters.includes(v) || v.respawnTimer > 0) { f.action = null; return; }
  Object.assign(f, { x: h.fx, y: h.fy, vx: 0, vy: 0, face: a.side }); Object.assign(v, { x: h.vx, y: h.vy, vx: 0, vy: 0 });
  if (!v.action || v.action.type !== 'hDomeVictim') v.action = { type: 'hDomeVictim', t: 0, by: f, pose: HDP.held };
  a.pose = HZP.thrown;
  if (at(0.55)) sfx.shing(); if (at(C.thr + 0.1)) { sfx.whoosh(true); sfx.knife(0.7); }
  for (const t of [C.pass, C.pass + 0.14, C.pass + 0.27]) if (at(t)) sfx.whoosh(false);
  for (const t of [C.tp, C.ball - 0.03, C.fly + 0.18, C.fly + 0.46, C.fly + 0.74, C.above + 0.12, C.behind]) if (at(t)) sfx.vanish(0.9);
  if (at(C.clone)) { sfx.vanish(0.5); sfx.whoosh(true); } if (at(C.run)) sfx.whoosh(false); if (at(C.ball + 0.12)) sfx.beam(0.7);
  while (a.cut < C.cuts.length && T >= C.cuts[a.cut]) { a.cut++; v.damage += C.cutDmg * pw; v.hitFlash = 0.1; sfx.hit(0.4 + 0.05 * a.cut); if (a.cut === 1) sfx.clash(false); else sfx.knife(0.9); if (a.cut > 4 && a.cut < 10) sfx.vanish(0.5); }
  if (at(C.burn)) { sfx.huge(); sfx.beam(1); } if (at(C.drive)) sfx.whoosh(true);
  if (at(C.hit)) { v.damage += C.hitDmg * pw; v.hitFlash = 0.1; sfx.hit(1); sfx.clash(true); sfx.beam(1); } if (at(C.past)) sfx.launch();
  if (at(C.dome)) { sfx.huge(); sfx.beam(1); } if (at(C.off)) sfx.whoosh(true);
  if (T >= C.back) {                                              // back on the stage: launched out of it
    v.action = null; f.action = { type: 'land', t: 0, dur: 0.3 };
    impactFrame = 0.12; impactAt = { x: v.x, y: v.y - 50, ang: 0, all: true, focus: true, invert: true };
    v.lastHitBy = f; v.lastHitAt = time; knock(v, C.final, a.side, pw, v.x, v.y - 50, { fighter: f });
    burst(v.x, v.y - 50, H_RASEN.blue, 40, 0, Math.PI, 800, { grav: 0 }); for (let q = 0; q < 3; q++) auraWaves.push({ x: v.x, y: v.y - 50, t: -q * 0.05, dur: 0.45, max: 150 + 50 * q, color: H_RASEN.blue[q] });
    shake = Math.max(shake, 22); sfx.huge();
  }
}
// (hooked in beside Hall of Portals: whichever of the two it is, the rest of the game treats them the same)
{ const a0 = startHailieDome; startHailieDome = function (f) { return zeroDef(f) ? startHailieZero(f) : a0(f); };
  const s0 = stepHailieDome; stepHailieDome = function (f, a, dt) { return a.zero ? stepHailieZero(f, a, dt) : s0(f, a, dt); };
  const k0 = drawHailieKunaiUlt; drawHailieKunaiUlt = function () { k0(); for (const f of fighters) { const a = f.action; if (!a || !a.zero || !a.shots || f.respawnTimer > 0) continue; for (const k of a.shots) { if (k.life <= 0) continue;
    if (!sketch) { ctx.save(); ctx.strokeStyle = '#f4ff5a'; ctx.globalAlpha = 0.5; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(k.x, k.y); ctx.lineTo(k.x - Math.cos(k.an) * 70, k.y - Math.sin(k.an) * 70); ctx.stroke(); ctx.restore(); } drawKunaiShape(k.x, k.y, k.an, 1.25); } } }; }

// ================ THE FLAT ONE (no WebGL, SKETCH, PIXEL mode) ================
function drawZeroFlat(f) {
  const a = f.action, v = a.victim, T = a.T, C = H_ZERO, c0 = ctx, PI2 = Math.PI * 2, sk = sketch; ctx = sctx; ctx.save();
  try {
    const night = clamp((T - C.ball) / 0.4, 0, 1), gy = H * 0.84, g = ctx.createLinearGradient(0, 0, 0, gy); g.addColorStop(0, night > 0.5 ? '#06182e' : '#3aa6e4'); g.addColorStop(1, night > 0.5 ? '#1c4a5c' : '#c9efff');
    ctx.fillStyle = sk ? '#fbf8ee' : g; ctx.fillRect(-OX, -OY, SW, SH); ctx.fillStyle = sk ? '#e8e4d6' : night > 0.5 ? '#12381f' : '#4f9a35'; ctx.fillRect(-OX, gy, SW, SH);
    const one = (p, x, y, s, ps, o = {}) => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); const q = { ...figureOf(p), x: 0, y: 0, vx: 0, vy: 0, face: o.face || 1, squash: 0, pose: ps }; drawFigure(q, { alpha: o.al ?? 1 }); if (o.gold && !sk) drawFigure(q, { tint: '#ffcf3a', alpha: 0.7 * o.gold }); ctx.restore(); };
    const ball = (x, y, r) => { ctx.fillStyle = sk ? '#ffffff' : '#bfeaff'; ctx.strokeStyle = sk ? '#333333' : '#3aa0ff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, r, 0, PI2); ctx.fill(); ctx.stroke(); for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(x, y, r * (0.4 + 0.2 * k), T * 14 + k * 2, T * 14 + k * 2 + 2.2); ctx.stroke(); } };
    const line = (y, k) => { if (k <= 0) return; ctx.fillStyle = sk ? '#333333' : '#f4ff5a'; ctx.fillRect(-OX, y - 26 * k, SW, 52 * k); ctx.fillStyle = '#ffffff'; ctx.fillRect(-OX, y - 12 * k, SW, 24 * k); };
    const gold = clamp((T - C.burn) / 0.2, 0, 1) * (T > C.off ? 0 : 1), mid = W / 2;
    if (T < C.pass) { one(f, mid, gy, 3.4, T < C.thr ? HZP.wind : HZP.thrown); if (T < C.thr) for (let i = 0; i < 4; i++) drawKunaiShape(mid + 90 + i * 8, gy - 330 + i * 26, -1 + i * 0.4, 3); else for (let i = 0; i < 9; i++) { const k = (T - C.thr) / 0.8, an = i / 9 * PI2; drawKunaiShape(mid + Math.cos(an) * 900 * k, gy - 190 + Math.sin(an) * 420 * k, an, 2 + 4 * k); } }
    else if (T < C.stance) { const k = T > C.kick ? (T - C.kick) * 1300 : 0; one(v, mid + 130 + k, gy - k * 0.35, 3, HDP.held, { face: -1 }); if (T < C.tp) drawKunaiShape(lerp(-200, mid, (T - C.pass) / 0.35), gy - 160, 0, 3.4); else one(f, mid - 40, gy, 3, T < C.kick ? H_POSE.stab : H_POSE.stab2); line(gy - 150, 1 - Math.abs(T - C.tp) / 0.12); }
    else if (T < C.fly) { one(f, mid - 150, gy, 3.4, HZP.wind); if (T > C.clone && T < C.ball) one(f, mid + 170 + Math.max(0, T - C.run) * 1500, gy, 3.1, H_POSE.stab); if (T > C.ball) ball(mid - 40, gy - 170, 40 * clamp((T - C.ball) / 0.4, 0, 1)); line(gy - 200, 1 - Math.abs(T - C.ball) / 0.12); }
    else if (T < C.cloak || (T >= C.above && T < C.drive)) { const w = T * 6; one(v, mid + Math.sin(w) * 120, gy - 220 + Math.cos(w * 1.3) * 60, 2.4, HDP.held); for (const t of C.cuts.slice(1)) { const e = (T - t + 0.12) / 0.24; if (e < 0 || e > 1) continue; one(f, mid + (e * 2 - 1) * 620, gy - 180, 2.5, H_POSE.stab); line(gy - 330, 1 - Math.abs(e - 0.5) * 2); } }
    else if (T < C.hit) { one(f, mid - (T > C.drive ? 160 : 0), gy, 3.4, H_POSE.palmW, { gold }); ball(mid + (T > C.drive ? -20 : 80), gy - 180, 46); if (T > C.drive) { one(v, mid + 170, gy, 3.2, HDP.held, { face: -1 }); if (T > C.behind) { one(f, mid + 380, gy, 3.2, H_POSE.palm, { face: -1 }); ball(mid + 262, gy - 180, 40); } } }
    else if (T < C.dome) { one(f, mid - 150, gy, 3.4, H_POSE.palm, { gold }); if (T < C.past) { one(v, mid + 130, gy, 3.2, HDP.held, { face: -1 }); one(f, mid + 360, gy, 3.2, H_POSE.palm, { face: -1 }); ball(mid + 40, gy - 180, 64 + 80 * (T - C.hit)); ball(mid + 220, gy - 180, 64 + 80 * (T - C.hit)); } else ball(mid + 380, gy - 90, 14); }
    else if (T < C.face) { const k = easeOut(clamp((T - C.dome) / 0.6, 0, 1)); ctx.save(); ctx.beginPath(); ctx.rect(-OX, -OY, SW, gy + OY); ctx.clip(); ball(mid + 60, gy, 460 * k); ctx.restore(); one(f, mid - 60, gy + 30, 2.4, H_POSE.idle, { gold }); }
    else one(f, mid, gy + 420, 8, H_POSE.idle, { gold });
    const w = clamp(1 - Math.abs(T - C.hit) / 0.12, 0, 1) + clamp(1 - Math.abs(T - C.dome) / 0.2, 0, 1) + clamp((T - C.back + 0.12) / 0.12, 0, 1); if (w > 0) { ctx.globalAlpha = Math.min(1, w); ctx.fillStyle = '#ffffff'; ctx.fillRect(-OX, -OY, SW, SH); }
  } finally { ctx.restore(); ctx = c0; }
}

// ================ IN 2.5D ================
const HZERO3 = { bad: false };
{
const { add, sub, mul, nrm, mix, smo, ball, tube, plate, PI2 } = R3.kit, put = IK3.put, C = H_ZERO;
const ok = () => !HZERO3.bad && !pixelMode && IK3.ok(), Y = '#f2ff3c', YH = '#fdffc4', BL = '#3aa0ff', GO = '#ffc22e', FL = '#ff7a14';
const fill = (c, a = 1) => { if (a <= 0) return; ctx.save(); ctx.globalAlpha = Math.min(1, a); ctx.fillStyle = c; ctx.fillRect(-OX - 80, -OY - 80, SW + 160, SH + 160); ctx.restore(); };
const k01 = (a, b, t) => clamp((t - a) / (b - a), 0, 1);

// ---- THE KUNAI: the very one she holds (KUNAI3 in 46). Lies along x ----
const kunaiM = () => IK3.mesh('hzKunai', K => { const M = R3.kunai(); K.V.set(M.V); K.I.set(M.I); K.nv = M.V.length / R3.F; K.ni = M.I.length; });
const along = d => ({ rz: Math.asin(clamp(d[1], -1, 1)), ry: Math.atan2(d[2], d[0]) });
const kun = (p, d, s = 1, o = {}) => put(kunaiM(), p, { ...along(nrm(d)), s: s * 1.3, ...o });
const onScr = (x, y) => { const c = IK3.C; return add(mul(c.cr, x), mul(c.cd, y)); };   // (a direction on the screen, in the world)

// ---- THE PLACE: a meadow by a lake ----
const treeM = v => IK3.mesh('hzTree' + v, K => {
  tube(K, [[0, 6, 0], [6 * (v - 1), -90, 0], [10 * (v - 1), -190, 8]], u => 17 - 7 * u, '#6b4a30', { C: 9, R: 6, line: 1 });
  for (let i = 0; i < 9; i++) { const a = i * 2.4 + v, q = i ? 66 + 26 * hash(i + v) : 0, r = 62 + 26 * hash(i * 3 + v); ball(K, [Math.cos(a) * q * 1.25, -225 - 78 * hash(i * 7 + v) - (i ? 0 : 60), Math.sin(a) * q], [r * 1.15, r * 0.85, r], ['#3f8f34', '#52a83e', '#347a2e'][i % 3], { C: 12, R: 8, mode: 11, ol: i ? 1 : 0 }); }
});
const horizon = () => clamp(IK3.P(add(IK3.C.eye, nrm([IK3.C.cf[0], 0, IK3.C.cf[2]]), 9000)).y, -OY - 300, H + OY + 300);
const TREES = Array.from({ length: 34 }, (_, i) => { const a = i / 34 * PI2 + 0.1 * hash(i), r = 1050 + 520 * hash(i * 3.1); return [Math.sin(a) * r, 0, Math.cos(a) * r, 0.95 + 0.7 * hash(i * 7.7), i % 3]; });
function field(T, night, o = {}) {
  const hz = horizon(), g = ctx.createLinearGradient(0, hz - 620, 0, hz + 20); g.addColorStop(0, '#1f93dc'); g.addColorStop(0.6, '#66c6f2'); g.addColorStop(1, '#d6f4ff'); ctx.fillStyle = g; ctx.fillRect(-OX - 80, -OY - 80, SW + 160, SH + 160);
  const e = IK3.C.eye; for (let i = 0; i < 12; i++) { const a = i / 12 * PI2 + T * 0.006, r = 5200; put(IK3.cloud(i % 5, '#ffffff'), [e[0] + Math.sin(a) * r, -900 - 900 * hash(i * 2.3), e[2] + Math.cos(a) * r], { sx: 5 + 3 * hash(i), sy: 2.4, sz: 3, ry: a, line: 0 }); } IK3.show({ dk: '#9cc4e4', w: 0 });
  for (let i = 0; i < 14; i++) { const a = i / 14 * PI2, r = 3600; put(IK3.peak(i % 4, 0.34, i % 2 ? '#5f9a7a' : '#4f8a74', 2), [Math.sin(a) * r, 20, Math.cos(a) * r], { s: 17 + 6 * hash(i), line: 0 }); }
  put(IK3.floor('hzGrass', 9000, 9000, '#5aa63a', 13, 0), [0, 0, 0], { line: 0 }); put(IK3.floor('hzLake', 1500, 300, '#2f86b8', 12, 0), [-150, -1.5, -760], { line: 0 });
  for (const [x, z, s, k] of DIRT) put(dirtM(k), [x, -1 - k * 0.2, z], { sx: s, sz: s * 0.6, line: 0 });
  for (let i = 0; i < 26; i++) put(IK3.rock(i % 4, '#a8a48e'), [-880 + i * 58, -6, -598 + 14 * hash(i)], { s: 0.5 + 0.34 * hash(i * 3), ry: i, line: 0.6 });
  for (const [x, y, z, s, v] of TREES) { const q = IK3.P([x, -150, z]); if (q.z > 60 && Math.abs(q.x - W / 2) < SW * 0.5 + 300 * q.k * s) put(treeM(v), [x, y, z], { s, ry: x, line: 0.8 }); }
  if (!o.noGrass) for (const [x, z, s, k] of GRASS) { const q = IK3.P([x, 0, z]); if (q.z > 40 && q.k > 0.9 && q.x > -OX - 60 && q.x < W + OX + 60) put(grassM(k), [x, 0, z], { s, ry: k * 2, line: 0 }); }
  IK3.show({ dk: '#4a7a6a', w: 1.6, ink: '#16301c', fog: '#bfe6ee', from: 1200, to: 5200, thick: 0.75 });
  if (night > 0) { ctx.save(); ctx.globalCompositeOperation = 'multiply'; fill('#1d4468', night); ctx.restore(); fill('#041222', 0.38 * night); }
}
const DIRT = [[80, 40, 2.6, 0], [-420, -180, 3.2, 1], [520, -260, 3.6, 2], [-60, 420, 2.2, 1], [700, 300, 2.8, 0]];
const dirtM = v => IK3.mesh('hzDirt' + v, K => R3.kit.grid(K, 26, 1, (i, r) => { const a = i / 26 * PI2, q = 60 * (0.02 + 0.98 * r) * (1 + 0.2 * Math.sin(a * 3 + v) + 0.12 * Math.sin(a * 7 + v * 2)); return [Math.cos(a) * q, 0, Math.sin(a) * q]; }, '#b89a62', { wrap: true, ctr: [0, 90, 0], mode: 13, ol: 0 }));
const grassM = v => IK3.mesh('hzTuft' + v, K => { for (let i = 0; i < 9; i++) { const a = i * 2.4 + v, q = 3 + 9 * hash(i + v * 3), h = 10 + 13 * hash(i * 5 + v), x = Math.cos(a) * q, z = Math.sin(a) * q; plate(K, [[-1.3, 0], [1.3, 0], [2.5 * Math.cos(a), -h]], [x, 0, z], [1, 0, 0], [0, 1, 0], 0.5, i % 2 ? '#7cc850' : '#4c9a34', { ol: 0 }); } });
const GRASS = Array.from({ length: 130 }, (_, i) => [(hash(i * 1.7) - 0.5) * 1700, (hash(i * 2.9) - 0.5) * 1300, 0.7 + 0.8 * hash(i * 4.1), i % 4]);
const STEEL = { dk: '#4a5470', w: 1.8, ink: '#10141c' };

// ---- THE PEOPLE. th: turned from facing right (0) toward us (a quarter turn). gold: the cloak, 0..1. Says where their hands and head are on the screen ----
// (the cloak lights her eyes up: set where this mask has them)
const eyes_ = (hd, col, a, size) => { if (a <= 0) return; const c = Math.cos(hd.th), n = Math.sin(hd.th), k = hd.r / 12; ctx.save(); for (const z of [-5.6, 5.6]) { const d = 12.4 * n + z * c; if (d < 1) continue; const x = hd.x + (12.4 * c - z * n) * k, y = hd.y + (-4.4 + d * 0.24) * k; FX3.glow(x, y, hd.r * 0.7 * size, hd.r * 0.5 * size, col, a); ctx.globalAlpha = Math.min(1, a); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(x, y, hd.r * 0.2 * size * (0.35 + 0.65 * Math.abs(n)), hd.r * 0.075 * size, z * n * -0.04, 0, PI2); ctx.fill(); } ctx.restore(); };
const BARE = new WeakMap(), bareOf = l => { let b = BARE.get(l); if (!b) BARE.set(l, b = { ...l, bare: true }); return b; };   // (empty-handed: no kunai in the fist the Rasengan is in)
function body(p, at, s, th, ps, o = {}) {
  const q = IK3.P(at); if (q.z < 45 || q.k > 14) return null; const g = figureOf(p), face = Math.cos(th) >= -0.0001 ? 1 : -1, S = s * q.k, r = o.rot || 0, G = o.gold || 0;
  const fig = { ...g, ...(o.bare ? { look: bareOf(g.look) } : {}), x: 0, y: 0, vx: 0, vy: 0, face, squash: 0, pose: ps, ...(p.char === 'COLBY' ? { noScythe: true } : {}), d3: { ...(g.d3 || {}), f: face, th, w: 0, up: 0, sty: 0, still: true } };
  const t = d3Build(fig, { noHair: true }, 0).tips, c = Math.cos(r), n = Math.sin(r), out = { q, S, z: q.z }; for (const k in t) { const X = t[k].x, Z = t[k].y + 50; out[k] = { x: q.x + (X * c - Z * n) * S, y: q.y + (X * n + Z * c) * S }; } fig.d3.still = false;
  if (o.only) return out; if (G) FX3.glow(q.x, q.y + 8 * S, 90 * S, 100 * S, FL, 0.4 * G);
  ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(r); ctx.scale(S, S); ctx.translate(0, 50); const al = o.al ?? 1;
  if (o.tint) drawFigure(fig, { tint: o.tint, alpha: al });
  else { drawFigure(fig, { tint: G > 0.5 ? '#d83600' : o.rim || FIG_OUTLINE_COLOR, outline: G || o.rim ? FIG_OUTLINE * Math.min(1, 5 / S) : FIG_OUTLINE * Math.min(1, 4 / S), alpha: al }); if (o.filter) ctx.filter = o.filter; drawFigure(fig, { alpha: al }); ctx.filter = 'none'; if (G) drawFigure(fig, { tint: '#ffe06a', alpha: 0.72 * G * al }); }
  ctx.restore(); return out;
}
const stand = (p, feet, s, th, ps, o) => body(p, add(feet, [0, -50 * s, 0]), s, th, ps, o);
const shade_ = (p, r, a = 0.42) => IK3.shadow(p, r, 0, a);
const rasen = (x, y, r, T, gold = 0) => { if (r < 1) return; if (gold > 0) { for (let i = 0; i < 14; i++) { const a = i / 14 * PI2 + T * 5, l = r * (1.35 + 0.35 * Math.sin(T * 23 + i * 2)); FX3.glow(x + Math.cos(a) * l, y + Math.sin(a) * l, r * 0.6, r * 0.6, i % 2 ? FL : GO, 0.8 * gold); } }
  FX3.glow(x, y, r * (gold ? 3 : 4.2), r * (gold ? 3 : 4.2), BL, 0.55); if (!(FX3.rasen && FX3.rasen(x, y, r))) FX3.orb(x, y, r, { col: BL, hot: '#cfefff', dark: '#1458c0', rings: 0, bands: 4, speed: 3, halo: 2.6, t: T });
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#dff6ff'; ctx.lineCap = 'round'; for (let i = 0; i < 6; i++) { const a = T * (9 + i) + i * 2.1; ctx.globalAlpha = 0.6; ctx.lineWidth = Math.max(1, r * 0.05); ctx.beginPath(); ctx.ellipse(x, y, r * 1.12, r * (0.25 + 0.14 * i), i * 0.55, a, a + 1.5); ctx.stroke(); } ctx.restore(); };
// ---- THE YELLOW FLASH: a blade of light right across the screen, a thin ring, square sparks. u: 0..1 ----
const lens = (x, y, L, w, rot, col, a) => { if (a <= 0 || w < 0.4) return; ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = Math.min(1, a); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-L, 0); ctx.quadraticCurveTo(0, -w, L, 0); ctx.quadraticCurveTo(0, w, -L, 0); ctx.fill(); ctx.restore(); };
function flash(q, u, s = 1, rot = 0) {
  if (!q || u <= 0 || u >= 1) return; const p = u < 0.18 ? u / 0.18 : Math.pow(1 - (u - 0.18) / 0.82, 1.8), w = 190 * s * p + 2; ctx.save(); ctx.globalCompositeOperation = 'lighter'; lens(q.x, q.y, 1500, w * 1.9, rot, Y, 0.5 * p); ctx.globalCompositeOperation = 'source-over'; lens(q.x, q.y, 1450, w, rot, Y, 0.95); lens(q.x, q.y, 1250, w * 0.72, rot, YH, 1); lens(q.x, q.y, 1000, w * 0.45, rot, '#ffffff', 1); ctx.restore();
  FX3.glow(q.x, q.y, 420 * s * p, 300 * s * p, Y, p); const R = 260 * s * (0.5 + 0.7 * easeOut(u)); ctx.save(); ctx.globalAlpha = 1 - u; ctx.strokeStyle = YH; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(q.x, q.y, R, 0, PI2); ctx.stroke();
  ctx.fillStyle = YH; for (let i = 0; i < 16; i++) { const a = hash(i * 3.3) * PI2, d = R * (0.5 + 0.9 * hash(i * 7)) * (0.4 + easeOut(u)), z = (4 + 9 * hash(i * 5)) * (1 - u) * s; ctx.save(); ctx.translate(q.x + Math.cos(a) * d, q.y + Math.sin(a) * d * 0.7); ctx.rotate(i + u * 5); ctx.fillRect(-z / 2, -z / 2, z, z); ctx.restore(); } ctx.restore();
}
function sparks(q, u, s = 1, cols = ['#ffffff', '#ffe27a', '#9cff6a']) {                      // a hit landing
  if (!q || u <= 0 || u >= 1) return; const e = easeOut(u); FX3.glow(q.x, q.y, 260 * s * (1 - u), 220 * s * (1 - u), cols[1], 1 - u); ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 26; i++) { const a = i / 26 * PI2 + hash(i) * 0.4, r0 = s * (30 + 210 * e * hash(i * 3)), l = s * (30 + 130 * hash(i * 5)) * (1 - u); lens(q.x + Math.cos(a) * (r0 + l / 2), q.y + Math.sin(a) * (r0 + l / 2), l, 7 * s * (1 - u), a, cols[i % 3], 1); } ctx.restore();
  ctx.fillStyle = '#ffffff'; ctx.save(); ctx.globalAlpha = 1 - u; ctx.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * PI2 + 0.3, r = s * (i % 2 ? 26 : 95 + 50 * hash(i)) * (1 - u * 0.6); ctx.lineTo(q.x + Math.cos(a) * r, q.y + Math.sin(a) * r); } ctx.fill(); ctx.restore();
}
const rays = (q, n, L, a, col, r0, w0, w1) => { if (a <= 0) return; const g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, L); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, col); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.globalAlpha = a; ctx.beginPath(); for (let i = 0; i < n; i++) { const b = i / n * PI2 + hash(i) * 0.3 + r0, l = L * (0.45 + 0.55 * hash(i * 3)), s = w0 + w1 * hash(i * 5); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x + Math.cos(b - s) * l, q.y + Math.sin(b - s) * l); ctx.lineTo(q.x + Math.cos(b + s) * l, q.y + Math.sin(b + s) * l); ctx.closePath(); } ctx.fill(); ctx.restore(); };
const streaks = (n, a, rot, T, v = 2600, col = '#ffffff') => { if (a <= 0) return; ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(rot); ctx.globalCompositeOperation = 'lighter'; const R = 1300; for (let i = 0; i < n; i++) { const L = 200 + 500 * hash(i * 3), x = ((hash(i * 7) * 2 * R + T * v * (0.6 + 0.7 * hash(i))) % (2 * R)) - R; lens(x, (hash(i * 1.9) - 0.5) * 1500, L, 2 + 9 * hash(i * 5), 0, col, a * (0.3 + 0.7 * hash(i * 11))); } ctx.restore(); };
const flames = (x, y0, s, T, k, n = 16, hot = 0) => {                                              // the cloak going up: sheets of orange, scraps torn off it
  if (k <= 0) return; ctx.save(); for (const [c, w, h, a] of [[FL, 1, 1, 0.8], ['#ffb52a', 0.72, 0.8, 0.85], ['#fff3a0', 0.42, 0.58, 0.9]].slice(0, hot ? 3 : 2)) { ctx.fillStyle = c; ctx.globalAlpha = (hot ? a : a * 0.62) * Math.min(1, k); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n * 2 - 1, y = y0 + 9 * s * Math.sqrt(1 - u * u), bx = x + u * 62 * s * w, hh = 230 * s * h * k * (1 - 0.55 * u * u) * (0.55 + 0.45 * Math.abs(Math.sin(T * 17 + i * 2.7))), ww = 15 * s * w, l = 14 * s * Math.sin(T * 11 + i); ctx.beginPath(); ctx.moveTo(bx - ww, y); ctx.bezierCurveTo(bx - ww * 1.4, y - hh * 0.4, bx + l - ww, y - hh * 0.6, bx + l, y - hh); ctx.bezierCurveTo(bx + l + ww * 0.4, y - hh * 0.6, bx + ww * 1.6, y - hh * 0.4, bx + ww, y); ctx.quadraticCurveTo(bx, y + ww * 0.8, bx - ww, y); ctx.fill(); } } ctx.restore();
};
const scraps = (x, y, s, T, a, n = 18) => { if (a <= 0) return; ctx.save(); for (let i = 0; i < n; i++) { const g = (T * (0.7 + 0.6 * hash(i)) + hash(i * 3)) % 1, X = x + ((hash(i * 7) - 0.5) * 230 + 24 * Math.sin(T * 5 + i)) * s, Z = y - (g * 220 - 20) * s, z = (2.5 + 5.5 * hash(i * 5)) * s * Math.sin(Math.PI * g); ctx.globalAlpha = a; ctx.fillStyle = i % 3 ? FL : GO; ctx.beginPath(); ctx.moveTo(X - z * 0.5, Z + z); ctx.quadraticCurveTo(X - z, Z, X + z * 0.2 * Math.sin(T * 9 + i), Z - z * 1.5); ctx.quadraticCurveTo(X + z * 0.9, Z, X + z * 0.4, Z + z); ctx.quadraticCurveTo(X, Z + z * 1.5, X - z * 0.5, Z + z); ctx.fill(); } ctx.restore(); };
const poof = (at, u, s) => { if (u <= 0 || u >= 1) return; for (let i = 0; i < 12; i++) { const b = i / 12 * PI2 + hash(i), d = s * (22 + 78 * easeOut(u)) * (0.5 + 0.6 * hash(i * 3)); put(IK3.cloud(i % 5, '#f4f6fa'), [at[0] + Math.cos(b) * d, at[1] - 10 + Math.sin(b) * d * 0.9, at[2] + 26 - 30 * hash(i)], { s: s * (0.3 + 0.3 * hash(i * 5)) * Math.sin(Math.PI * Math.pow(u, 0.45)), ry: i, line: 0 }); } IK3.show({ dk: '#a8b0c8', w: 0 }); };
const vig = a => { const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 1.1); g.addColorStop(0, 'rgba(0,6,16,0)'); g.addColorStop(1, `rgba(0,6,16,${a})`); ctx.fillStyle = g; ctx.fillRect(-OX - 80, -OY - 80, SW + 160, SH + 160); };

// ---- how everyone holds themselves ----
const P_ = {
  calm: pose({ lean: 0.1, bob: -4, legA: [0.35, 0.2], legB: [-0.3, 0.15], armA: [0.25, -0.3], armB: [-0.35, -0.25] }),
  fan: pose({ lean: 0.16, bob: -10, legA: [0.6, 0.6], legB: [-0.55, 0.3], armA: [1.4, -1.05], armB: [0.45, -1.5] }),
  coil: pose({ lean: 0.5, bob: -14, legA: [0.8, 0.9], legB: [-0.7, 0.4], armA: [0.3, -1.5], armB: [0.75, -1.2] }),
  flung: pose({ lean: 0.1, bob: -12, legA: [0.95, 0.55], legB: [-0.95, 0.25], armA: [2.0, 0.25], armB: [-2.0, 0.25] }),
  sign: pose({ lean: 0.04, bob: -6, legA: [0.5, 0.3], legB: [-0.5, 0.2], armA: [1.35, -1.25], armB: [0.95, -1.55] }),
  cup: pose({ lean: 0.16, bob: -12, legA: [0.75, 0.75], legB: [-0.7, 0.35], armA: [0.75, -0.75], armB: [1.35, -1.45] }),
  runA: pose({ lean: 0.62, bob: -8, legA: [1.1, 0.7], legB: [-0.9, 0.9], armA: [-1.0, -0.4], armB: [-1.35, -0.2] }), runB: pose({ lean: 0.62, bob: -8, legA: [-0.9, 0.9], legB: [1.1, 0.7], armA: [-1.1, -0.4], armB: [-1.25, -0.2] }),
  low: pose({ lean: 0.75, bob: -26, legA: [1.2, 1.7], legB: [-0.8, 0.8], armA: [-0.9, -0.5], armB: [0.9, -0.6] }),
  kick: pose({ lean: -0.65, bob: -6, legA: [2.05, 0.05], legB: [-0.25, 0.1], armA: [-1.1, -0.6], armB: [0.8, -1.2] }), after: pose({ lean: 0.2, bob: -9, legA: [0.8, 0.9], legB: [-0.5, 0.5], armA: [1.9, -0.3], armB: [-1.2, -0.3] }),
  cutW: pose({ lean: 0.3, bob: -4, legA: [1.0, 1.4], legB: [-0.6, 1.2], armA: [2.9, 0.3], armB: [-1.2, -0.6] }), cut: pose({ lean: 0.8, bob: -4, legA: [0.8, 0.5], legB: [-1.1, 0.5], armA: [1.2, 0], armB: [-1.5, -0.3] }), cutE: pose({ lean: 0.9, bob: -4, legA: [0.5, 1.0], legB: [-0.9, 0.9], armA: [-0.2, -0.3], armB: [-1.7, -0.2] }),
  back: pose({ lean: 0.4, bob: -14, legA: [1.0, 0.9], legB: [-0.95, 0.35], armA: [1.45, -0.1], armB: [-1.75, 0.15] }), drive: pose({ lean: 0.62, bob: -14, legA: [1.15, 0.8], legB: [-1.1, 0.25], armA: [1.6, 0], armB: [-1.2, -0.4] }),
  held: pose({ lean: 0.4, bob: -12, legA: [0.6, 0.9], legB: [-0.4, 0.5], armA: [0.7, -0.4], armB: [0.2, -0.5] }),
};
const HURT = [pose({ lean: -0.5, bob: -3, legA: [0.7, 0.5], legB: [-0.3, 0.7], armA: [1.8, 0.4], armB: [-1.6, 0.4] }), pose({ lean: 0.75, bob: -8, legA: [0.9, 0.9], legB: [-0.1, 0.8], armA: [1.0, -0.6], armB: [0.5, -0.9] }), pose({ lean: -0.8, bob: -5, legA: [1.1, 0.6], legB: [0.1, 1.0], armA: [2.5, 0.3], armB: [-2.2, 0.4] })];
const flail = T => { const k = T * 7, i = Math.floor(k); return lerpPose(HURT[i % 3], HURT[(i + 1) % 3], smo(0, 1, k % 1)); };
const breathe = (p, T, k = 1) => ({ ...p, lean: p.lean + 0.02 * k * Math.sin(T * 5), bob: p.bob + 1.2 * k * Math.sin(T * 6.3), armA: [p.armA[0] + 0.03 * k * Math.sin(T * 4.4), p.armA[1]], armB: [p.armB[0] + 0.03 * k * Math.sin(T * 4.1 + 1), p.armB[1]] });

// ================ THE SHOTS ================
function ready(f, v, T) {
  const up = smo(0.42, 0.66, T), go = smo(1.02, 1.32, T), push = T * 10; IK3.cam([lerp(-16, 34, up) + 60 * go, lerp(-80, -62, up) - 22 * go, lerp(148, 218, up) + 50 * go - push], [lerp(0, 5, up), lerp(-69, -56, up) + 4 * go, 0], lerp(1750, 1420, up)); field(T, 0, { noGrass: true });
  const ps = breathe(lerpPose(lerpPose(P_.calm, P_.fan, up), P_.coil, go), T, 1.3), b = stand(f, [0, 0, 0], 1, lerp(lerp(1.42, 1.02, up), 0.5, go), ps, { bare: true });
  if (b && up > 0.02) {                                                                    // four in each hand, fanned out from the fists
    for (const [h, a0, sp, sz, sd] of [[b.hA, -0.5 + 0.45 * go, 0.3, 1.02, 0], [b.hB, 2.75 + 0.5 * go, 0.27, 0.86, 5]]) for (let i = 0; i < 4; i++) { const open = smo(0.44 + i * 0.05, 0.68 + i * 0.05, T), an = a0 + (i - 1.5) * sp * open + 0.02 * Math.sin(T * 9 + i + sd), d = onScr(Math.cos(an), Math.sin(an)); kun(add(IK3.un(h.x, h.y, b.z - 16 - i * 1.5), mul(d, 13 * sz)), add(d, mul(IK3.C.cf, -0.22)), 0.72 * sz * open, { rx: 0.5 }); }
    IK3.show(STEEL); const gl = 1 - Math.abs(T - 0.86) / 0.14; if (gl > 0) { const x = b.hA.x + 13 * b.S, y = b.hA.y - 24 * b.S; FX3.glow(x, y, 300 * gl, 16, '#ffffff', gl); FX3.glow(x, y, 16, 170 * gl, '#ffffff', gl); }
  }
  fill('#ffffff', 1 - T / 0.12);
}
const VOLLEY = Array.from({ length: 16 }, (_, i) => { const a = i / 16 * PI2 + 0.3 * hash(i), t = i % 2 ? 1 : 0.62; return nrm([Math.cos(a) * 0.62 * t + 0.12, -0.1 + 0.2 * hash(i * 3) - 0.09 * Math.sin(a), 0.55 + 0.4 * Math.sin(a) * t]); });
function throwAll(f, v, T) {
  const t = T - C.thr, e = easeOut(clamp(t / 0.7, 0, 1)); IK3.cam([170 - 30 * t, -250 + 40 * e, 560 + 40 * t], [50, -30, 40], 900); field(T, 0); shade_([0, 0, 0], 44);
  const w = smo(0, 0.13, t); stand(f, [0, 0, 0], 1, lerp(0.5, 0.62, w), breathe(lerpPose(P_.coil, P_.flung, easeOut(w)), T, 1.5));
  const L = VOLLEY.map((d, i) => { const D = 40 + 900 * Math.max(0, t - 0.05 - 0.05 * hash(i * 5)); return { d, D, p: add([0, -78, 0], mul(d, D)) }; }).filter(o => o.D > 46 && IK3.P(o.p).z > 60 && o.p[1] < -4);
  for (const o of L) { const s = clamp(1 + o.p[1] / 300, 0.2, 1); IK3.shadow([o.p[0] - o.p[1] * 0.3, 0, o.p[2]], 13, 0, 0.3 * s); IK3.trail(o.p, sub(o.p, mul(o.d, 130)), 9, '#ffffff', 0.5); }
  for (const [i, o] of L.entries()) kun(o.p, o.d, 1.05, { rx: T * 2 + i }); IK3.show(STEEL); IK3.rush(26, '#ffffff', 0.35 * smo(0.05, 0.2, t), 4, 3400, 260, 420, 3);
  fill('#ffffff', 0.7 * (1 - t / 0.08));
}
function passBy(f, v, T) {
  const t = T - C.pass, tp = T - C.tp, ck = T - C.kick, hit = ck > 0, j = hit ? Math.max(0, 1 - ck / 0.28) : 0, pull = smo(0, 0.5, ck); IK3.cam([-10 + 24 * t - 70 * pull, -82 + 14 * pull, 330 + 150 * pull], [12 + 60 * pull, -56, 0], 1180); ctx.translate(Math.sin(T * 91) * 16 * j, Math.cos(T * 77) * 12 * j); field(T, 0);
  streaks(14, 0.28 * (1 - smo(0, 0.4, tp)), 0.02, T, 3200);
  const lead = [];
  for (let i = 0; i < 8; i++) { const x = -560 + 1500 * (t - i * 0.075), p = [x, -100 + 74 * hash(i * 3.7), -70 + 26 * i]; if (tp < 0.05 && x > -520 && x < 620) { kun(p, [1, 0.03 * Math.sin(i), 0.04], 1.05, { rx: T * 3 + i }); lead.push(p); } }
  // THEM: turning to see what just went past
  const fly = hit ? ck * 780 : 0, vp = [74 + fly, 0, 0]; if (!hit || fly < 700) { shade_([vp[0], 0, 0], 40, hit ? 0.2 : 0.42); if (hit) IK3.trail([vp[0], -70 - fly * 0.22, 0], [vp[0] - 240, -58, 0], 60, '#ffffff', 0.35);
    body(v, [vp[0], -54 - fly * 0.24, 0], 1.08, hit ? Math.PI - 0.3 : lerp(Math.PI - 0.35, Math.PI - 1.2, smo(0, 0.35, t)), hit ? HURT[2] : breathe(lerpPose(P_.held, HURT[0], 0.25 * smo(0.1, 0.34, t)), T, 2), { rot: hit ? -0.5 - ck * 5 : 0 }); }
  IK3.show(STEEL); for (const p of lead) IK3.trail(add(p, [-26, 0, 0]), add(p, [-210, 0, 0]), 10, '#ffffff', 0.4);
  // ...and HER, where one of them was
  if (tp > 0.03) { const w = smo(0.05, 0.2, tp), k = smo(0.24, 0.36, tp), a = smo(0.2, 0.5, ck), at = [lerp(-46, -6, k) + 12 * a, 0, 14], ps = ck < 0.2 ? lerpPose(lerpPose(P_.cut, P_.low, w), P_.kick, k) : lerpPose(P_.kick, P_.after, a); shade_(at, 42); stand(f, at, 1.08, lerp(0.2, 0.05, k) + (a > 0 ? -1.5 * a : 0), breathe(ps, T, 1), {});
    if (k > 0.2 && ck < 0.2) { const q = IK3.P([46, -92, 20]); IK3.slash(q.x - 90, q.y + 30, 150, -1.9, 0.35, '#ffffff', 1 - ck / 0.2 - (k < 1 ? 1 - k : 0), 1, 0.7, -0.4); } }
  flash(IK3.P([-46, -62, 14]), (tp + 0.03) / 0.3, 0.95); if (hit) { sparks(IK3.P([84, -72, 20]), ck / 0.5, 1.5); if (ck < 0.05) fill('#ffffff', 0.6); }
}
function stance(f, v, T) {
  const t = T - C.stance, b = T - C.ball, night = smo(0.02, 0.35, b), z = smo(0.05, 0.6, b); IK3.cam([lerp(20, -8, z) + 10 * t, lerp(-22, -50, z), lerp(262, 205, z)], [lerp(44, 0, z), lerp(-78, -54, z), 0], lerp(1130, 1320, z)); field(T, night, { noGrass: true });
  const cup = smo(0.04, 0.24, b), at = [-22, 0, 0], cl = T - C.clone, run = Math.max(0, T - C.run);
  if (cl > 0.05 && b < 0.05) { const g = run * 11, rp = lerpPose(P_.runA, P_.runB, 0.5 + 0.5 * Math.sin(g * 1.6)); stand(f, [98 + 900 * run * run + 60 * run, 0, -46], 1, lerp(1.05, 0.1, smo(0, 0.16, run)), breathe(run > 0 ? lerpPose(P_.sign, rp, smo(0, 0.14, run)) : P_.sign, T + 2)); }
  poof([98, -56, -46], cl / 0.62, 1);
  const c = night > 0 ? Math.min(1, night) : 0, bod = stand(f, at, 1.02, lerp(1.0, 0.82, cup), breathe(lerpPose(P_.sign, P_.cup, cup), T, 1.2), { bare: b > 0, filter: c > 0 ? `brightness(${1 - 0.32 * c}) saturate(${1 - 0.2 * c})` : undefined, rim: c > 0.6 ? '#4ab8ff' : undefined });
  if (bod && b > 0.08) { const r = (3 + 8 * smo(0.08, 0.55, b)) * bod.S * (1 + 0.04 * Math.sin(T * 40)), x = bod.hA.x + 5 * bod.S, y = bod.hA.y - r * 0.9; for (let i = 0; i < 18; i++) { const g = (T * 2.2 + hash(i)) % 1, a = hash(i * 3) * PI2 + g * 3, d = (1 - g) * 230; FX3.glow(x + Math.cos(a) * d, y + Math.sin(a) * d, 9, 9, i % 3 ? '#7fd8ff' : '#ffffff', Math.sin(g * Math.PI)); } rasen(x, y, r, T); }
  if (b > -0.04) { flash(IK3.P([20, -66, 0]), (b + 0.04) / 0.3, 0.16); } vig(0.5 * night); fill('#ffffff', 0.8 * (1 - t / 0.09));
}
// ---- them, thrown through the air with the kunai all round them: the ground going past underneath ----
function rushGround(T, lit) {
  const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, lit ? '#4a5a34' : '#12382c'); g.addColorStop(0.5, lit ? '#6f7c4a' : '#1d4a36'); g.addColorStop(1, lit ? '#3a4a30' : '#0d2c28'); ctx.fillStyle = g; ctx.fillRect(-OX - 80, -OY - 80, SW + 160, SH + 160);
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(-0.62); for (let i = 0; i < 13; i++) { const R = 1500, x = ((hash(i * 7.1) * 2 * R - T * 2300) % (2 * R) + 2 * R) % (2 * R) - R; lens(x, (hash(i * 2.9) - 0.5) * 1500, 460 + 300 * hash(i), 90 + 110 * hash(i * 3), 0, i % 2 ? (lit ? '#8f8450' : '#3a4a34') : (lit ? '#39502a' : '#0f3324'), 0.55); } ctx.restore(); streaks(34, lit ? 0.42 : 0.26, -0.62, -T, 3000, lit ? '#f4ffd0' : '#bfe6d8');
}
const RIDE = Array.from({ length: 11 }, (_, i) => { const a = i / 11 * PI2 + 0.4; return [Math.cos(a) * (150 + 90 * hash(i)), -60 + Math.sin(a) * (105 + 45 * hash(i * 3)), -110 + 190 * hash(i * 7), i]; });
function flight(f, v, T) {
  const t = T - C.fly, hits = [C.cuts[1], C.cuts[2], C.cuts[3]]; let last = 9, n = -1; hits.forEach((h, i) => { if (T >= h) { last = T - h; n = i; } }); const j = Math.max(0, 1 - last / 0.16); IK3.cam([-60 + 40 * Math.sin(t * 2), -80, 330], [0, -62, 0], 980); ctx.translate(Math.sin(T * 93) * 15 * j, Math.cos(T * 79) * 12 * j); rushGround(T, false);
  const far = RIDE.filter(r => r[2] < 0), near = RIDE.filter(r => r[2] >= 0), kd = nrm([0.8, -0.55, 0.1]), one = r => kun([r[0] + 6 * Math.sin(T * 13 + r[3]), r[1] + 5 * Math.cos(T * 11 + r[3]), r[2]], add(kd, [0, 0.08 * Math.sin(T * 9 + r[3]), 0]), 1 + 0.12 * (r[3] % 3), { rx: T * 4 + r[3] });
  for (const r of far) one(r); IK3.show({ ...STEEL, dk: '#2a4a5a' });
  const vat = [16 + 12 * Math.sin(T * 5) + j * 14 * (n % 2 ? -1 : 1), -62 + 8 * Math.cos(T * 4), 0], tip = 0.95 + 0.4 * Math.sin(T * 3.1) + 0.7 * j * (n % 2 ? -1 : 1);
  const her = front => hits.forEach((h, i) => { const e = (T - h + 0.13) / 0.34; if (e <= 0 || e >= 1 || (e > 0.42) !== front) return; const s = i % 2 ? -1 : 1, from = [-150 * s, -40 - 50 * (i % 3), 120], to = [170 * s, -90 + 60 * (i % 2), 60], q = e < 0.42 ? mix(from, [-34 * s, -62, 50], easeOut(e / 0.42)) : mix([-34 * s, -62, 50], to, (e - 0.42) / 0.58), ps = e < 0.42 ? lerpPose(P_.cutW, P_.cut, smo(0.22, 0.42, e)) : lerpPose(P_.cut, P_.cutE, smo(0.42, 0.7, e)); IK3.trail(q, mix(q, from, 0.7), 46, Y, 0.6 * (1 - e)); body(f, q, 1.12, s > 0 ? 0.3 : Math.PI - 0.3, ps, { rot: (0.5 - e) * 0.7 * s, al: Math.min(1, (1 - e) / 0.15) }); });
  her(false); body(v, vat, 1.05, 0.5 + 0.5 * Math.sin(T * 2.3), flail(T), { rot: tip, filter: j > 0.8 ? 'brightness(2.4)' : 'brightness(0.86)' }); her(true);
  for (const r of near) one(r); IK3.show({ ...STEEL, dk: '#2a4a5a' });
  hits.forEach((h, i) => { const s = i % 2 ? -1 : 1; flash(IK3.P([-120 * s, -45 - 45 * (i % 3), 110]), (T - h + 0.16) / 0.26, 0.85, 0.05 * s); const q = IK3.P([vat[0], vat[1], 30]), u = (T - h) / 0.24; if (u > 0 && u < 1) { lens(q.x, q.y, 520, 24 * (1 - u), [-0.5, 0.7, 0.1][i], '#ffffff', 1); lens(q.x, q.y, 420, 60 * (1 - u), [-0.5, 0.7, 0.1][i], '#bff0ff', 0.35); sparks(q, u, 0.55, ['#ffffff', '#bff0ff', Y]); } }); vig(0.55); fill(YH, 0.7 * (1 - t / 0.07));
}
const HOPS = [[-90, -60, 0], [70, -150, -60], [-130, -230, -20], [90, -300, -90], [-40, -210, 60], [150, -120, 10], [190, -36, 0]];
function wideSky(f, v, T) {
  const t = T - C.wide, k = clamp((T - C.cuts[4] + 0.16) / 0.16, 0, 5.999), i = Math.floor(k), u = k - i, a = HOPS[i], b = HOPS[i + 1], p = mix(a, b, easeOut(u)); IK3.cam([40 + 90 * t, -60 - 40 * t, 700 - 90 * t], [-20 + 40 * t, -140 + 30 * t, 0], 960); const j = Math.max(0, 1 - u / 0.5) * (i > 0 ? 1 : 0); ctx.translate(Math.sin(T * 88) * 7 * j, Math.cos(T * 71) * 7 * j); field(T, 1);
  { const at = [-330, 0, -60]; shade_(at, 36); const q = stand(f, at, 1, 0.5, breathe(P_.cup, T, 1.4), { bare: true, rim: '#4ab8ff', filter: 'brightness(0.75)' }); if (q) rasen(q.hA.x + 5 * q.S, q.hA.y - 12 * q.S, 12 * q.S, T); }   // (HER, down there the whole time, the Rasengan still turning)
  shade_([p[0], 0, p[2]], 34, 0.28); const from = add(a, [(i % 2 ? 1 : -1) * 230, -120 + 60 * (i % 3), 30]);
  for (let h = Math.max(0, i - 2); h <= i; h++) { const A = HOPS[h], F = add(A, [(h % 2 ? 1 : -1) * 230, -120 + 60 * (h % 3), 30]), al = h === i ? 1 : 0.5 / (i - h + (u > 0.5 ? 0.6 : 0)), pts = Array.from({ length: 9 }, (_, n) => { const e = n / 8; return add(mix(F, A, e), [0, -90 * Math.sin(Math.PI * e) * (h % 2 ? 1 : -1), 0]); }), S = pts.map(IK3.P); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = ctx.lineJoin = 'round'; for (const [w, c, o] of [[34, Y, 0.35], [17, Y, 0.9], [7, '#ffffff', 1]]) { ctx.globalAlpha = al * o * (1 - 0.45 * u); ctx.strokeStyle = c; for (let n = 0; n < 8; n++) { ctx.lineWidth = w * (0.2 + n / 8) * (1 - 0.5 * u); ctx.beginPath(); ctx.moveTo(S[n].x, S[n].y); ctx.lineTo(S[n + 1].x, S[n + 1].y); ctx.stroke(); } } ctx.restore(); }
  body(v, p, 1.05, 0.4 + k, flail(T * 1.3), { rot: k * 2.3, filter: j > 0.7 ? 'brightness(2.6)' : 'brightness(0.95)' });
  if (u < 0.75) { const s = i % 2 ? 1 : -1; body(f, add(mix(from, a, 0.82 + 0.1 * u), [0, 0, 20]), 1.05, s > 0 ? Math.PI - 0.25 : 0.25, lerpPose(P_.cut, P_.cutE, u), { rot: 0.4 * s, al: 1 - u / 0.75 }); }
  const q = IK3.P(a); sparks(q, u * 0.9 + 0.05, 0.75, ['#ffffff', Y, '#bff0ff']); flash(q, u * 0.8 + 0.06, 0.2, (i % 2 ? 0.05 : -0.04)); vig(0.55); fill('#04101c', 1 - t / 0.07);
}
function cloak(f, v, T) {
  const t = T - C.cloak, b = T - C.burn, G = smo(0, 0.16, b), z = smo(0.05, 0.45, b), j = b > 0 ? Math.max(0, 1 - b / 0.5) : 0; IK3.cam([lerp(-26, -6, z), lerp(-62, -66, z), lerp(330, 190, z) - 14 * t], [2, lerp(-44, -58, z), 0], 1240); ctx.translate(Math.sin(T * 92) * 14 * j, Math.cos(T * 75) * 11 * j); field(T, 1, { noGrass: z > 0.5 });
  const q0 = IK3.P([0, 0, 0]), S = q0.k; shade_([0, 0, 0], 46, 0.5); FX3.glow(q0.x, q0.y - 60 * S, 240 * S, 220 * S, b > 0 ? FL : BL, 0.55 - 0.15 * G);
  if (b > 0) { rays({ x: q0.x, y: q0.y - 60 * S }, 26, 1300 * smo(0, 0.2, b), 0.5 * (1 - 0.85 * smo(0.15, 0.6, b)), GO, T * 0.3, 0.012, 0.03); flames(q0.x, q0.y + 6 * S, S, T, smo(0, 0.14, b) * (1 - 0.66 * smo(0.3, 0.6, b)), 16, b < 0.4); }
  const bod = stand(f, [0, 0, 0], 1.02, lerp(1.0, 1.12, z), breathe(P_.cup, T, 1.6), { bare: true, gold: G, rim: '#4ab8ff', filter: G ? undefined : 'brightness(0.85)' });
  if (b > 0) { const w = 1 - smo(0.08, 0.36, b); if (w > 0) { ctx.save(); ctx.globalAlpha = w; flames(q0.x, q0.y + 8 * S, S * 0.9, T + 3, 0.9, 12, 1); ctx.restore(); } scraps(q0.x, q0.y - 20 * S, S, T, G); }
  if (bod) { const r = lerp(11, 12, G) * bod.S * (1 + 0.04 * Math.sin(T * 43)); rasen(bod.hA.x + 5 * bod.S, bod.hA.y - r * 0.8, r, T, G); if (G && z > 0.6) { const hd = { ...bod.head, r: 12 * bod.S, ch: 'HAILIE', th: 1.12 }; eyes_(hd, '#ff4a12', smo(0.3, 0.5, b), 0.8); } }
  if (b > 0) for (let i = 0; i < 3; i++) IK3.ring([0, -3, 0], 40 + 700 * clamp(b * 1.3 - i * 0.12, 0, 1), 10 * (1 - clamp(b * 1.3 - i * 0.12, 0, 1)), GO, b * 1.3 - i * 0.12 > 0 ? 0.9 : 0); vig(0.45); if (b > 0) fill('#fff6c0', 0.95 * (1 - b / 0.16)); fill('#04101c', 1 - t / 0.08);
}
function above(f, v, T) {
  const t = T - C.above, h = T - C.cuts[9], j = h > 0 ? Math.max(0, 1 - h / 0.2) : 0; IK3.cam([20, -150, 320], [10, -76, 0], 960); ctx.translate(Math.sin(T * 90) * 18 * j, Math.cos(T * 77) * 18 * j); rushGround(T, true);
  const drop = h > 0 ? h * 260 : 0, vat = [-6, -46 + drop, 0]; body(v, vat, 1.15, 0.7, h > 0 ? HURT[0] : flail(T), { rot: -1.0 + 0.5 * t + (h > 0 ? 1.8 * h : 0), filter: j > 0.75 ? 'brightness(2.4)' : undefined });
  const e = k01(C.above + 0.1, C.cuts[9], T); if (t > 0.1 && h < 0.2) { const at = mix([58, -150, 30], [26, -92, 30], h > 0 ? 1 : e * e); IK3.trail(at, add(at, [70, -240, 0]), 60, Y, 0.7); body(f, at, 1.15, Math.PI - 0.35, h > 0 ? P_.cutE : lerpPose(P_.cutW, P_.cut, smo(0.55, 1, e)), { rot: -0.55 }); }
  flash(IK3.P([58, -140, 30]), (t - 0.05) / 0.24, 0.6); flash(IK3.P([10, -60, 30]), h / 0.24, 1.25, 1.15); if (h > 0) sparks(IK3.P([6, -60, 30]), h / 0.3, 1.3, ['#ffffff', Y, YH]); fill(YH, 0.8 * (1 - t / 0.07)); if (h > 0.12) fill('#ffffff', (h - 0.12) / 0.14);
}
function drive(f, v, T) {
  const t = T - C.drive, bh = T - C.behind;
  if (bh < 0) {                                                                            // HER, coming, the ball drawn back
    const e = t / (C.behind - C.drive); IK3.cam([10, -54, 250], [-2, -50, 0], 1020); field(T, 1, { noGrass: true }); IK3.rush(60, '#fff2b0', 0.7, 9, 4200, 420, 420, 5); const z = lerp(-190, 60, e * e), at = [-6, 0, z], q0 = IK3.P(at); flames(q0.x, q0.y, q0.k, T, 0.5, 14);
    const r0 = Math.sin(T * 24), b = stand(f, at, 1.05, 0.95, { ...P_.back, legA: [0.8 + 0.4 * r0, 0.9], legB: [-0.7 - 0.4 * r0, 0.6] }, { gold: 1, bare: true }); scraps(q0.x, q0.y, q0.k, T, 1); if (b) { rasen(b.hB.x, b.hB.y, 12 * b.S, T, 1); eyes_({ ...b.head, r: 12 * b.S, ch: 'HAILIE', th: 0.95 }, '#ff4a12', 1, 0.7); } fill('#ffffff', 1 - t / 0.09); vig(0.4); return;
  }
  IK3.cam([60, -84, 270], [0, -50, -40], 1060); field(T, 1, { noGrass: true }); const e = bh / (C.hit - C.behind), at = [lerp(-130, -84, e), 0, lerp(-210, -90, e)], q0 = IK3.P(at); flames(q0.x, q0.y, q0.k, T, 0.6, 14); const b = stand(f, at, 1.05, 0.55, lerpPose(P_.back, P_.drive, smo(0.55, 1, e)), { gold: 1, bare: true }); if (b) rasen(lerp(b.hB.x, b.hA.x, smo(0.55, 0.9, e)), lerp(b.hB.y, b.hA.y, smo(0.55, 0.9, e)), 12 * b.S, T, 1);
  shade_([0, 0, 0], 42, 0.5); stand(v, [0, 0, 0], 1.08, -2.3, breathe(P_.held, T, 3)); shade_([78, 0, 60], 42, 0.5);
  { const w = smo(0.55, 1, e), k = smo(0.55, 0.9, e), c = stand(f, [lerp(92, 78, e), 0, 60], 1.12, -2.5, lerpPose(P_.back, P_.drive, w), { bare: true, rim: '#4ab8ff' }); if (c) rasen(lerp(c.hB.x, c.hA.x, k), lerp(c.hB.y, c.hA.y, k), 12 * c.S * smo(0, 0.3, e), T + 5); }   // (seen from behind: them, and the clone already there, a Rasengan of its own coming round)
  flash(IK3.P([78, -62, 60]), (bh + 0.02) / 0.26, 0.6); vig(0.4);
}
function hitBoth(f, v, T) {
  const t = T - C.hit, u = t / (C.past - C.hit), slow = easeOut(clamp(t / 0.12, 0, 1)); IK3.cam([-30 + 40 * u, -72, 232 - 26 * u], [6, -48, 0], 1060); const j = 1 - 0.6 * u; ctx.translate(Math.sin(T * 95) * 18 * j, Math.cos(T * 81) * 14 * j); field(T, 1, { noGrass: true });
  const q = IK3.P([4, -64, 12]); FX3.glow(q.x, q.y, 1100, 800, GO, 0.55); rays(q, 32, 1400, 0.65, '#ffb52a', T * 0.8, 0.012, 0.045); IK3.rush(22, '#ffe9a0', 0.5, 5, -3600, 380, 420, 5);
  const push = 8 * Math.sin(T * 60) * (1 - u), a = [-90 + 14 * slow + push * 0.3, 0, 0], c = [116 - 14 * slow - push * 0.3, 0, -14], cl = stand(f, c, 1.1, Math.PI - 0.12, breathe(P_.drive, T + 1, 2), { bare: true, rim: '#8fdcff', filter: 'brightness(1.1)' }); const q0 = IK3.P(a); flames(q0.x, q0.y, q0.k, T, 0.55, 14);
  stand(v, [14 + push, -5 - 10 * u, 0], 1.08, Math.PI - 0.25, lerpPose(HURT[1], HURT[0], 0.5 + 0.5 * Math.sin(T * 30)), { rim: '#ffffff', filter: 'brightness(0.72)' }); const b = stand(f, a, 1.1, 0.12, breathe(P_.drive, T, 2), { gold: 1, bare: true });
  if (cl) { const r = (12 + 8 * u + Math.sin(T * 47)) * cl.S, x = cl.hA.x - r * 0.35; rasen(x, cl.hA.y, r, T + 5); for (let i = 0; i < 3; i++) { const w = (T * 3.4 + 0.5 + i / 3) % 1; FX3.ring3(x, cl.hA.y, r * (1 + 2.2 * w), r * (0.35 + 0.8 * w), 0.5 - i * 0.5, 9 * (1 - w), i % 2 ? '#ffffff' : '#9fe0ff', 1 - w); } }   // (the clone's, into their back)
  if (b) { const r = (12 + 8 * u + Math.sin(T * 50)) * b.S; rasen(b.hA.x + r * 0.35, b.hA.y, r, T, 1); for (let i = 0; i < 3; i++) { const w = (T * 3.4 + i / 3) % 1; FX3.ring3(b.hA.x + r * 0.4, b.hA.y, r * (1 + 2.2 * w), r * (0.35 + 0.8 * w), -0.5 + i * 0.5, 9 * (1 - w), i % 2 ? GO : '#9fe0ff', 1 - w); } scraps(q0.x, q0.y, q0.k, T, 1); }
  sparks(IK3.P([14, -66, 20]), (t * 2.2) % 1, 0.7, ['#ffffff', Y, '#ffb52a']); fill('#ffff9a', 1 - t / 0.16); fill('#ffffff', (u - 0.84) / 0.16);
}
function past(f, v, T) {
  const t = T - C.past, far = 620 + 1900 * easeOut(clamp(t / 0.55, 0, 1)); IK3.cam([-70, -60, 330 + 20 * t], [30, -72, -120], 980); field(T, 1); const q = IK3.P([200 + far * 0.12, -70, -far]); FX3.glow(q.x, q.y, 60, 60, BL, 1); FX3.glow(q.x, q.y, 260 * smo(0.35, 0.55, t), 9, '#dff6ff', smo(0.3, 0.55, t)); FX3.orb(q.x, q.y, 9, { col: BL, hot: '#cfefff', rings: 0, t: T });
  IK3.trail([200 + far * 0.12, -70, -far], [20, -60, -40], 30, GO, 0.8 * (1 - smo(0, 0.4, t))); const at = [-34, 0, 30], q0 = IK3.P(at); shade_(at, 46, 0.5); flames(q0.x, q0.y, q0.k, T, 0.4 * (1 - t), 14); stand(f, at, 1.1, -0.95, breathe(lerpPose(P_.drive, P_.after, smo(0.05, 0.4, t)), T, 2), { gold: 1 }); scraps(q0.x, q0.y, q0.k, T, 1, 12);
  for (let i = 0; i < 4; i++) FX3.ring3(W * 0.5, H * 0.52, (300 + 90 * i) * (0.8 + 1.5 * t), (190 + 40 * i) * (0.8 + 1.5 * t), -0.5 + 0.35 * i, (34 - 6 * i) * (1 - smo(0, 0.45, t)), i % 2 ? GO : FL, 0.75 * (1 - smo(0, 0.45, t)), 0, i * 1.7 + t * 5, 1.9); vig(0.4); fill('#ffffff', 1 - t / 0.1);
}
function dome(f, v, T) {
  const t = T - C.dome, u = t / (C.face - C.dome), g = easeOut(clamp(t / 0.55, 0, 1)), j = Math.max(0, 1 - t / 0.9); IK3.cam([0, -40, 470], [30, -120, 0], 640); ctx.translate(W / 2 + Math.sin(T * 90) * 20 * j, H / 2 + Math.cos(T * 73) * 16 * j); ctx.rotate(0.07); ctx.translate(-W / 2, -H / 2); field(T, 1); fill('#3a4a50', 0.55);
  const c = IK3.P([70, 0, -260]), R = (90 + 330 * g + 16 * t) * c.k * 1.05; FX3.glow(c.x, c.y, R * 2.4, R * 2.1, '#7fd0ff', 0.8); ctx.save(); ctx.beginPath(); ctx.rect(-OX - 300, -OY - 400, SW + 600, c.y + OY + 400); ctx.clip();
  const gr = ctx.createRadialGradient(c.x + R * 0.1, c.y - R * 0.2, R * 0.05, c.x, c.y, R); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.36, '#e6fbff'); gr.addColorStop(0.66, '#6fdcff'); gr.addColorStop(0.92, '#2f8cf0'); gr.addColorStop(1, '#8f8cff'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(c.x, c.y, R, 0, PI2); ctx.fill();
  ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#ffffff'; for (let i = 0; i < 8; i++) { const a = T * (1.4 + 0.3 * i) * (i % 2 ? 1 : -1) + i; ctx.globalAlpha = 0.5; ctx.lineWidth = 1.5 + 3 * hash(i); ctx.beginPath(); ctx.ellipse(c.x, c.y, R * (0.55 + 0.42 * hash(i * 3)), R * (0.2 + 0.7 * hash(i * 5)), i * 0.6, a, a + 1.3); ctx.stroke(); } ctx.globalAlpha = 0.9; ctx.strokeStyle = '#ffd9b0'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(c.x, c.y, R + 5, 0, PI2); ctx.stroke(); ctx.globalAlpha = 0.5; ctx.strokeStyle = '#ff9a7a'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(c.x, c.y, R + 11, 0, PI2); ctx.stroke(); ctx.restore();
  for (let i = 0; i < 30; i++) { const a = hash(i * 2.3) * PI2, d = 380 * (0.75 + 0.5 * hash(i * 3)) * g, h = (60 + 330 * hash(i * 5)) * t - 190 * t * t; put(IK3.rock(i % 4, i % 3 ? '#5a5a4a' : '#8fb0b8'), [70 + Math.cos(a) * d, -4 - Math.max(0, h), -260 + Math.sin(a) * d * 0.8], { s: 0.08 + 0.2 * hash(i * 7), rx: T * 3 + i, ry: i, line: 0.5 }); } IK3.show({ dk: '#2a5a7a', w: 1.4, rim: '#9fe6ff', rimA: 0.8 });
  { const at = [-26, 0, 40], q = IK3.P(at); FX3.glow(q.x, q.y, 260 * q.k, 40 * q.k, '#4aa8ff', 0.7); stand(f, at, 1, -1.1, breathe(lerpPose(P_.after, P_.calm, smo(0.1, 0.6, u)), T, 2.4), { rim: '#bfeaff', filter: 'brightness(0.22) saturate(1.6)' }); scraps(q.x, q.y, q.k, T, 0.7, 8); }   // (HER, dark against it)
  streaks(16, 0.2 * j, 0.1, T, 2600, '#dff6ff'); vig(0.35); fill('#ffffff', 1 - (t - 0.08) / 0.3);
}
function face(f, v, T) {
  const t = T - C.face, o = T - C.off, G = 1 - smo(0, 0.22, o), sm = smo(0.12, 0.42, o); IK3.cam([14 - 8 * t, -76, 122 + 5 * t], [3, -62, 0], 1060); field(T, 0.75, { noGrass: true }); { const g = ctx.createLinearGradient(W * 0.45, 0, W + OX, 0); g.addColorStop(0, 'rgba(190,235,255,0)'); g.addColorStop(1, 'rgba(214,244,255,0.85)'); ctx.fillStyle = g; ctx.fillRect(-OX - 80, -OY - 80, SW + 160, SH + 160); }
  const ps = breathe(lerpPose(P_.calm, pose({ lean: -0.06, bob: -3, legA: [0.3, 0.2], legB: [-0.3, 0.15], armA: [0.5, -2.2], armB: [-0.25, -0.2] }), sm), T, 0.8), S = IK3.P([0, 0, 0]).k, q0 = IK3.P([0, 0, 0]); flames(q0.x, q0.y - 20 * S, S, T, 0.8 * G + (o > 0 ? 0.5 * Math.max(0, 1 - o / 0.4) : 0), 14);
  const b = stand(f, [0, 0, 0], 1, lerp(1.2, 1.34, sm), ps, { gold: G, rot: 0.05 * sm * Math.sin(T * 6) }); if (b && G > 0.1) eyes_({ ...b.head, r: 12 * b.S, ch: 'HAILIE', th: 1.2 }, '#ff4a12', G, 0.7);
  if (b) smile(b, sm, 1.34); scraps(q0.x, q0.y - 40 * S, S, T, Math.max(G, 1 - o / 0.7), 22); if (o > 0 && o < 0.4) { FX3.glow(W / 2, H * 0.6, 900 * (1 - o / 0.4), 700, GO, 0.7 * (1 - o / 0.4)); } fill('#ffffff', 1 - t / 0.1); fill('#ffffff', (T - (C.back - 0.12)) / 0.12);
}
function smile(b, k, th) {                                                                 // a grin, on the front of her face
  if (k <= 0) return; const r = 12 * b.S, c = Math.cos(th), x = b.head.x + 11 * c * b.S, y = b.head.y + r * 0.42, w = r * 0.34 * k; ctx.save(); ctx.lineCap = 'round'; ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#1a0c0c'; ctx.lineWidth = r * 0.045; ctx.beginPath(); ctx.moveTo(x - w, y - r * 0.05); ctx.quadraticCurveTo(x, y + r * 0.08, x + w, y - r * 0.05); ctx.quadraticCurveTo(x, y + r * 0.42 * k, x - w, y - r * 0.05); ctx.fill(); ctx.stroke(); ctx.restore();
}

const SHOTS = [[C.thr, ready], [C.pass, throwAll], [C.stance, passBy], [C.fly, stance], [C.wide, flight], [C.cloak, wideSky], [C.above, cloak], [C.drive, above], [C.hit, drive], [C.past, hitBoth], [C.dome, past], [C.face, dome], [99, face]];
function scene_(f) { const a = f.action; IK3.jobs = []; ctx.save(); try { SHOTS.find(s => a.T < s[0])[1](f, a.victim, a.T); } finally { ctx.restore(); } }
const d0 = drawHailieDome; drawHailieDome = function (f) {
  if (!f.action.zero) return d0(f); if (!ok()) return drawZeroFlat(f); const c0 = ctx; let good = true; ctx = sctx; ctx.save();
  try { scene_(f); } catch (e) { console.warn(e); HZERO3.bad = true; HZERO3.err = e; good = false; } finally { ctx.restore(); ctx = c0; IK3.jobs = []; } if (!good) drawZeroFlat(f);
};
HZERO3.scene = scene_;

// ================ GETTING READY (a piece at a time as a match with her in it starts) ================
let todo = null; const parts = () => [kunaiM, ...[0, 1, 2].map(v => () => treeM(v)), ...[0, 1, 2].map(v => () => dirtM(v)), ...[0, 1, 2, 3].map(v => () => grassM(v)), ...[0, 1, 2, 3].map(v => () => IK3.rock(v, '#a8a48e')), ...[0, 1, 2, 3, 4].map(v => () => IK3.cloud(v, '#ffffff')), ...[0, 1, 2, 3, 4].map(v => () => IK3.cloud(v, '#f4f6fa')), ...[0, 1, 2, 3].map(v => () => IK3.peak(v, 0.34, v % 2 ? '#5f9a7a' : '#4f8a74', 2)), () => IK3.floor('hzGrass', 9000, 9000, '#5aa63a', 13, 0), () => IK3.floor('hzLake', 1500, 300, '#2f86b8', 12, 0)];
const warm = () => {
  if (HZERO3.bad || !todo || !todo.length || !ok()) return; if (scene === 'fight' && !fighters.some(f => f.action && f.action.type === 'hDome')) { try { const M = todo.shift()(); IK3.jobs = [{ M, T: [0, 0, 0], R: [1, 0, 0, 0, 1, 0, 0, 0, 1], o: {} }]; IK3.dry = true; IK3.show(); } catch (e) { console.warn(e); HZERO3.bad = true; } finally { IK3.dry = false; IK3.jobs = []; } }
  setTimeout(warm, 60);
};
{ const s0 = startMatch; startMatch = function (...a) { const r = s0.apply(this, a), had = !!(todo && todo.length); todo = fighters.some(f => f.char === 'HAILIE') ? parts() : []; if (todo.length && !had) setTimeout(warm, 2600); return r; }; }
}
