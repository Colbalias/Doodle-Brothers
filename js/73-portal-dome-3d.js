'use strict';
// ---------------- HAILIE: HALL OF PORTALS (DOWN + I, transformed) ----------------
// (An homage to Haku's Crystal Ice Mirrors, with her portals for the mirrors.) On the stage: one very fast kunai, straight ahead - jump it, dodge it or
// perfect block it and nothing happens. It lands, and the match stops for it:
//   on the stage   she's there where the kunai is, and kicks them all the way across into a portal that's already open
//   1.9 - 3.05  they come flying out of it into the DOME: portals all round them, ring over ring, and she's waiting in every one
//   3.05 - 5.8  THE CUTS: out of one, through them, into another. Faster and faster, then from everywhere at once
//   5.8 - 6.4   she lands outside it          6.4 - 7.2  her eyes          7.2 - 8.7  it bursts behind her        8.7  back on the stage: launched
const H_DOME = { wind: 0.18, speed: 2700, life: 0.42, hitR: 42, miss: 0.35, tp: 0.13, kick: 0.3, fly: 0.36, far: 640,
  dome: 1.9, cuts: [3.05, 3.42, 3.76, 4.07, 4.35, 4.6, 4.82, 5.0, 5.15, 5.28], cutT: 0.44, storm: 5.4, land: 5.8, eyes: 6.4, out: 7.2, burst: 7.68, back: 8.7,
  kickDmg: 1, cutDmg: 0.75, stormDmg: 1.5, final: { dmg: 5, base: 580, growth: 7.2, angle: 38, ultFinal: true, xray: 'RIBS' } };
const HDP = {
  cast: pose({ lean: -0.12, bob: -8, legA: [0.55, 0.5], legB: [-0.5, 0.25], armA: [1.7, 0.1], armB: [-0.7, -1.2] }),
  shut: pose({ lean: 0.25, bob: -10, legA: [0.7, 0.7], legB: [-0.6, 0.25], armA: [1.25, -1.9], armB: [-0.9, -0.5] }),
  wind: pose({ lean: -0.3, bob: -10, legA: [0.8, 0.7], legB: [-0.6, 0.3], armA: [-2.0, -0.9], armB: [1.2, -0.5] }),
  threw: pose({ lean: 0.6, bob: -14, legA: [1.15, 0.8], legB: [-1.0, 0.2], armA: [1.55, 0], armB: [-1.3, -0.3] }),
  coil: pose({ lean: 0.35, bob: -14, legA: [0.5, 2.1], legB: [-0.35, 0.6], armA: [1.2, -1.0], armB: [-0.9, -0.7] }),
  kick: pose({ lean: -0.75, bob: -4, legA: [1.95, 0.02], legB: [-0.2, 0.15], armA: [-1.2, -0.5], armB: [0.9, -1.0] }),
  after: pose({ lean: 0.15, bob: -9, legA: [0.9, 0.7], legB: [-0.5, 0.4], armA: [0.8, -1.2], armB: [-0.8, -0.5] }),
  stuck: pose({ lean: -0.3, bob: -4, legA: [0.5, 0.4], legB: [-0.35, 0.4], armA: [1.0, -0.8], armB: [-1.0, 0.3] }),
  flyA: pose({ lean: -1.05, bob: 0, legA: [1.5, 0.3], legB: [0.9, 0.5], armA: [2.0, 0.3], armB: [1.5, 0.4] }),
  flyB: pose({ lean: -1.25, bob: 0, legA: [1.0, 0.7], legB: [1.5, 0.2], armA: [1.5, 0.4], armB: [2.3, 0.2] }),
  held: pose({ lean: -0.1, bob: 0, legA: [0.25, 0.15], legB: [-0.2, 0.1], armA: [0.6, 0.3], armB: [-0.6, 0.3] }),
};
function startHailieDome(f) { f.vx = f.vy = 0; f.action = { type: 'hDome', t: 0, ph: 'wind', shot: null, pose: HDP.wind }; }
const domeFoe = (f, t) => t !== f && !allies(f, t) && fighters.includes(t) && t.respawnTimer <= 0 && !t.out && !t.dead && !(t.poofT > 0) && !t.minion && !(t.halo > 0);
function stepHailieDome(f, a, dt) {
  const C = H_DOME;
  if (a.stage) return stepDomeKick(f, a, dt);
  if (a.freeze) return stepDomeScene(f, a, dt);
  f.vx = approach(f.vx, 0, FRICTION * dt); f.vy = 0;
  if (a.ph === 'miss') { if (a.t >= C.miss) f.action = { type: 'land', t: 0, dur: 0.25 }; return; }
  if (a.ph === 'wind') {                                          // she turns to whoever's nearest, and it's gone: dead level, very fast
    a.pose = HDP.wind; if (!a.turned) { a.turned = true; const t = fighters.filter(q => domeFoe(f, q)).sort((p, q) => Math.hypot(p.x - f.x, p.y - f.y) - Math.hypot(q.x - f.x, q.y - f.y))[0]; if (t) f.face = Math.sign(t.x - f.x) || f.face; }
    if (a.t < C.wind) return; a.ph = 'fly'; a.pose = HDP.threw; a.shot = { x: f.x + f.face * 24, y: f.y - 60, dir: f.face, life: C.life }; sfx.whoosh(true); sfx.knife(0.7);
    burst(a.shot.x, a.shot.y, ['#ffffff', hPortalColor(f)], 10, f.face > 0 ? 0 : Math.PI, 0.35, 620, { grav: 0 }); return;
  }
  const k = a.shot; k.x += k.dir * C.speed * dt; k.life -= dt;
  for (const t of fighters) {
    if (!domeFoe(f, t) || Math.abs(k.x - t.x) > C.hitR || Math.abs(k.y - (t.y - 52)) > C.hitR + 4 || isIntangible(t) || unstoppable(t) || (t.action && ['air', 'roll', 'spot'].includes(t.action.type))) continue;   // (dodged: it flies on by)
    if (t.shielding && t.shieldAge <= PARRY_WINDOW && parryRoll(t)) { perfectBlockFx(t, k.x, k.y); burst(k.x, k.y, ['#ffffff', '#c9ced8'], 10, 0, Math.PI, 300, { grav: 600 }); a.shot = null; a.ph = 'miss'; a.t = 0; return; }
    startDomeKick(f, a, t); return;
  }
  if (k.life <= 0) { a.shot = null; a.ph = 'miss'; a.t = 0; }
}
// IT LANDS: the match stops, she's on them, and they go across the stage - toward whichever end is further off, where a portal is already open
function startDomeKick(f, a, v) {
  const C = H_DOME, dir = v.x < STAGE.x + STAGE.w / 2 ? 1 : -1, L = STAGE.x + 70, R = STAGE.x + STAGE.w - 70;
  v.shielding = false; f.vx = f.vy = v.vx = v.vy = 0;
  Object.assign(a, { freeze: true, stage: true, victim: v, K: 0, shot: null, side: Math.sign(v.x - f.x) || f.face, home: { fx: f.x, fy: f.y, vx: v.x, vy: v.y },
    kick: { dir, x0: v.x, y: v.y, x1: clamp(v.x + dir * C.far, Math.min(L, v.x), Math.max(R, v.x)) } });
  v.action = { type: 'hDomeVictim', t: 0, by: f, pose: HDP.stuck }; v.face = -a.side; v.hitFlash = 0.1; ultBanner = null; hitstop = Math.max(hitstop, 0.07); shake = Math.max(shake, 7); sfx.hit(0.5); sfx.knife();
  burst(v.x, v.y - 55, ['#ffffff', hPortalColor(f)], 14, a.side > 0 ? 0 : Math.PI, 0.7, 480, { grav: 0 });
}
function stepDomeKick(f, a, dt) {
  const C = H_DOME, v = a.victim, k = a.kick, K0 = a.K; a.K += dt / uiRealRate(); const K = a.K, at = t => K0 < t && K >= t || (t === 0 && K0 === 0), col = hPortalColor(f);
  if (!v || !fighters.includes(v) || v.respawnTimer > 0) { f.action = null; return; }
  if (!v.action || v.action.type !== 'hDomeVictim') v.action = { type: 'hDomeVictim', t: 0, by: f, pose: HDP.stuck };
  f.vx = f.vy = v.vx = v.vy = 0; f.anim += dt;
  if (at(0.02)) playPortalSfx();                                  // (the portal, away over there)
  if (K < C.tp) { f.x = a.home.fx; f.y = a.home.fy; f.face = a.side; a.pose = HDP.threw; v.x = k.x0; v.y = k.y; return; }
  if (at(C.tp)) { hTeleport(f, k.x0 - k.dir * 50, k.y); v.face = -k.dir; }
  f.x = k.x0 - k.dir * 50; f.y = k.y; f.face = k.dir;
  if (at(C.kick)) {
    v.damage += C.kickDmg * (f.ultPower || 1) * powerOf(f); v.hitFlash = 0.12; hitstop = Math.max(hitstop, 0.1); shake = Math.max(shake, 18); camPunch = 1; sfx.hit(1); sfx.clash(false); sfx.launch(1); sfx.whoosh(true);
    impactFrame = 0.07; impactAt = { x: k.x0, y: k.y - 52, ang: 0, all: false, focus: true }; ring(k.x0, k.y - 52); burst(k.x0, k.y - 52, ['#ffffff', col], 30, k.dir > 0 ? 0 : Math.PI, 0.5, 900, { grav: 0 }); dust(f.x, k.y, 10, 1.8);
  }
  const w = K < C.kick ? easeOut(clamp((K - C.tp) / (C.kick - C.tp - 0.03), 0, 1)) : 0, e = (K - C.kick) / C.fly;
  a.pose = e < 0 ? lerpPose(HDP.coil, HDP.kick, clamp((w - 0.75) / 0.25, 0, 1)) : lerpPose(HDP.kick, HDP.after, clamp((e - 0.4) / 0.6, 0, 1));
  if (e < 0) { v.x = k.x0; v.y = k.y; return; }
  v.action.pose = lerpPose(HDP.flyA, HDP.flyB, 0.5 + 0.5 * Math.sin(K * 34)); v.x = lerp(k.x0, k.x1, clamp(e, 0, 1)); v.y = k.y - 16 * Math.sin(Math.PI * clamp(e, 0, 1)); v.face = -k.dir; v.ground = false;
  if ((a.gT = (a.gT || 0) - dt) <= 0) { a.gT = 0.025; ghosts.push({ fig: figureOf(v), life: 0.22, max: 0.22, color: col }); }
  if (e >= 1) startDomeScene(f, a, v);                            // ...in it goes, and they're somewhere else
}
function startDomeScene(f, a, v) {
  Object.assign(a, { stage: false, T: H_DOME.dome, cut: 0 }); v.action.pose = HDP.held; v.ground = a.home.vy >= STAGE.y - 2; sfx.vanish(1); playPortalSfx();
}
function stepDomeScene(f, a, dt) {
  const C = H_DOME, v = a.victim, h = a.home, T0 = a.T; a.T += dt / uiRealRate(); const T = a.T, at = t => T0 < t && T >= t, pw = (f.ultPower || 1) * powerOf(f);
  if (!v || !fighters.includes(v) || v.respawnTimer > 0) { f.action = null; return; }
  Object.assign(f, { x: h.fx, y: h.fy, vx: 0, vy: 0, face: a.side }); Object.assign(v, { x: h.vx, y: h.vy, vx: 0, vy: 0 });
  if (!v.action || v.action.type !== 'hDomeVictim') v.action = { type: 'hDomeVictim', t: 0, by: f, pose: HDP.held };
  a.pose = HDP.shut;
  if (at(C.dome + 0.42)) { sfx.slam(); sfx.whoosh(true); }        // (they hit the ground in there)
  if (at(C.dome + 0.78)) { sfx.shing(); sfx.vanish(0.5); }        // (every one of her, getting ready)
  while (a.cut < C.cuts.length && T >= C.cuts[a.cut] + C.cutT / 2) { a.cut++; v.damage += C.cutDmg * pw; v.hitFlash = 0.1; sfx.knife(); sfx.hit(0.3 + 0.05 * a.cut); }
  if (at(C.storm + 0.06)) { v.damage += C.stormDmg * pw; sfx.knife(); sfx.clash(true); sfx.hit(1); }
  if (at(C.storm + 0.16) || at(C.storm + 0.26)) sfx.knife();
  if (at(C.land)) { sfx.whoosh(true); sfx.vanish(0.8); }
  if (at(C.eyes + 0.42)) sfx.clash(false);
  if (at(C.burst)) { sfx.huge(); sfx.clash(true); playPortalSfx(); }
  if (T >= C.back) {                                              // back on the stage: launched out of what's left of it
    v.action = null; f.action = { type: 'land', t: 0, dur: 0.3 };
    impactFrame = 0.12; impactAt = { x: v.x, y: v.y - 50, ang: 0, all: true, focus: true, invert: true };
    v.lastHitBy = f; v.lastHitAt = time; knock(v, C.final, a.side, pw, v.x, v.y - 50, { fighter: f });
    burst(v.x, v.y - 50, [hPortalColor(f), '#ffffff'], 40, 0, Math.PI, 800, { grav: 0 }); auraWaves.push({ x: v.x, y: v.y - 50, t: 0, dur: 0.45, max: 170, color: hPortalColor(f) });
    shake = Math.max(shake, 22); sfx.huge();
  }
}

// ================ ON THE STAGE: the kunai, and the portal waiting for them ================
function drawDomeMark() {
  for (const f of fighters) {
    const a = f.action; if (!a || a.type !== 'hDome' || a.zero || f.respawnTimer > 0) continue; const C = H_DOME, col = hPortalColor(f);
    if (a.shot) { const s = a.shot, L = Math.min(230, Math.abs(s.x - f.x)); ctx.save(); const g = ctx.createLinearGradient(s.x - s.dir * L, 0, s.x, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, sketch ? '#333333' : col); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(s.x - s.dir * L, s.y); ctx.lineTo(s.x, s.y - 5); ctx.lineTo(s.x, s.y + 5); ctx.fill(); ctx.restore(); drawKunaiShot({ x: s.x, y: s.y, vx: s.dir, vy: 0, owner: f }); }
    if (!a.stage) continue; const k = a.kick, v = a.victim, e = (a.K - C.kick) / C.fly, open = easeOut(clamp((a.K - 0.02) / 0.18, 0, 1)), near = clamp((e - 0.7) / 0.3, 0, 1);
    if (e < 0) drawKunaiShape(v.x - a.side * 18, v.y - 56, a.side > 0 ? 0.12 : Math.PI - 0.12, 1.3);                                  // (still in them)
    const rx = 40 * open * (1 + 0.35 * near), ry = 74 * open * (1 + 0.2 * near), x = k.x1 + k.dir * 8, y = k.y - 56; if (rx < 1) continue;
    if (!sketch && !pixelMode && typeof FX3 !== 'undefined' && FX3.hole) { FX3.glow(x, y, 120 * open + 160 * near, 150 * open + 120 * near, col, 0.5 + 0.5 * near); FX3.hole(x, y, rx, ry, col, { a: 1, fl: near, sx: -k.dir * 0.4, sy: 0 }); }
    else { ctx.save(); ctx.fillStyle = 'rgba(10,0,20,0.8)'; ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore(); }
  }
}
{ const d0 = drawHailieKunaiUlt; drawHailieKunaiUlt = function () { d0(); drawDomeMark(); }; }

// ================ THE FLAT ONE (no WebGL, SKETCH, PIXEL mode) ================
function drawHailieDome(f) {
  const a = f.action, v = a.victim, T = a.T, C = H_DOME, col = hPortalColor(f), c0 = ctx, PI2 = Math.PI * 2; ctx = sctx; ctx.save();
  try {
    ctx.fillStyle = sketch ? '#fbf8ee' : '#07040e'; ctx.fillRect(-OX, -OY, SW, SH);
    const hole = (x, y, rx, ry, al = 1) => { ctx.save(); ctx.globalAlpha = al; ctx.fillStyle = sketch ? '#dddddd' : '#1a0a22'; ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(x, y, Math.max(1, rx), Math.max(1, ry), 0, 0, PI2); ctx.fill(); ctx.stroke(); ctx.restore(); };
    const one = (p, x, y, s, ps, o = {}) => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); const g = figureOf(p); drawFigure({ ...g, x: 0, y: 0, vx: 0, vy: 0, face: o.face || 1, squash: 0, pose: ps }, { alpha: o.al ?? 1, tint: o.tint }); ctx.restore(); };
    if (T < C.land) {
      for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) hole(W / 2 + (i - 4) * (165 - r * 14), H * 0.72 - r * 165, 50, 72);
      { const e = easeOut(clamp((T - C.dome) / 0.42, 0, 1)); one(v, W / 2 - 560 * (1 - e) + 6 * Math.sin(T * 50) * (T > C.cuts[0] ? 1 : 0), H * 0.86 - 260 * (1 - e), 3, e < 1 ? HDP.flyA : HDP.held); }
      C.cuts.concat([C.storm, C.storm + 0.05, C.storm + 0.1]).forEach((t0, i) => { const e = (T - t0) / C.cutT; if (e < 0 || e > 1) return; const b = i * 2.4, d = (e * 2 - 1) * 760, x = W / 2 + Math.cos(b) * d, y = H * 0.6 + Math.sin(b) * d * 0.4; ctx.strokeStyle = col; ctx.lineWidth = 14 * (1 - e); ctx.beginPath(); ctx.moveTo(W / 2 - Math.cos(b) * 760, H * 0.6 - Math.sin(b) * 300); ctx.lineTo(x, y); ctx.stroke(); one(f, x, y + 120, 2.6, H_POSE.stab, { face: Math.cos(b) > 0 ? 1 : -1 }); });
    } else { const k = clamp((T - C.burst) / 0.3, 0, 1); if (T > C.out) { for (let i = 0; i < 9; i++) hole(W * 0.3 + (i % 3 - 1) * 120, H * 0.5 + (Math.floor(i / 3) - 1) * 150, 46, 68, 1 - k); } one(f, W * 0.66, H * 0.9, 3.6, HDP.shut); }
    const w = clamp(1 - Math.abs(T - C.dome) / 0.15, 0, 1) + clamp(1 - Math.abs(T - C.burst - 0.1) / 0.3, 0, 1) + clamp((T - C.back + 0.12) / 0.12, 0, 1); if (w > 0) { ctx.globalAlpha = Math.min(1, w); ctx.fillStyle = '#ffffff'; ctx.fillRect(-OX, -OY, SW, SH); }
  } finally { ctx.restore(); ctx = c0; }
}

// ================ IN 2.5D ================
const HDOME3 = { bad: false };
{
const { add, sub, mul, nrm, mix, smo, grid, tube, plate, PI2 } = R3.kit, put = IK3.put, C = H_DOME;
const ok = () => !HDOME3.bad && !pixelMode && IK3.ok();
const fill = (c, a = 1) => { if (a <= 0) return; ctx.save(); ctx.globalAlpha = Math.min(1, a); ctx.fillStyle = c; ctx.fillRect(-OX - 80, -OY - 80, SW + 160, SH + 160); ctx.restore(); };
const hex = c => '#' + d3Col(c).map(v => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, '0')).join('');
const mx = (a, b, k) => { const p = d3Col(a), q = d3Col(b); return '#' + p.map((v, i) => Math.round(clamp(lerp(v, q[i], k), 0, 1) * 255).toString(16).padStart(2, '0')).join(''); };
const pal = f => { const c = hex(hPortalColor(f)); return { c, hot: mx(c, '#ffffff', 0.6), dk: mx(c, '#080312', 0.86), mid: mx(c, '#120820', 0.6), sky: mx(c, '#0b0a20', 0.9) }; };
const FLAT = { dk: '#ffffff', w: 0, rim: null };

// ---- A PORTAL: 92 wide, 148 tall, a funnel of light going back into it and a torn, burning edge. It looks along +z ----
const FR = 8, RX = 46, RY = 74, swirl = (f, P, kind, n) => IK3.tex(['hdome', kind, n, P.c, f.char, f.color, f.look && f.look.body].join(), 256, 400, c => {
  c.fillStyle = P.dk; c.fillRect(0, 0, 256, 400); c.translate(128, 200); c.scale(1.25, 2); const u0 = n / FR;                                     // (five arms: a fifth of a turn and it's back where it began)
  let g = c.createRadialGradient(0, 0, 4, 0, 0, 100); g.addColorStop(0, P.hot); g.addColorStop(0.3, P.c); g.addColorStop(0.7, P.mid); g.addColorStop(1, P.c); c.fillStyle = g; c.fillRect(-110, -110, 220, 220);
  c.lineCap = 'round'; for (let i = 0; i < 5; i++) for (const [w, col, al] of [[15, P.dk, 0.5], [6, P.hot, 0.75], [2, '#ffffff', 0.9]]) { c.beginPath(); for (let j = 0; j <= 24; j++) { const q = j / 24, th = (i + u0) * PI2 / 5 + q * 3.1, r = 104 * Math.pow(q, 0.8); c.lineTo(Math.cos(th) * r, Math.sin(th) * r); } c.globalAlpha = al; c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
  for (let i = 0; i < 3; i++) { const q = 1 - (i + u0) / 3; c.globalAlpha = 0.6 * Math.sin(q * Math.PI); c.strokeStyle = P.hot; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 100 * q, 0, PI2); c.stroke(); } c.globalAlpha = 1;
  if (kind === 'her') {                                                         // her, looking out of it, lit from behind
    c.scale(1 / 1.25, 1 / 2); g = c.createRadialGradient(0, 0, 10, 0, 0, 170); g.addColorStop(0, 'rgba(255,255,255,0.85)'); g.addColorStop(0.55, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(-128, -200, 256, 400);
    const s = Math.sin(u0 * PI2), q = figureOf(f), fig = { ...q, x: 0, y: 0, vx: 0, vy: 0, face: 1, squash: 0, pose: pose({ lean: 0.05 + 0.02 * s, bob: -5 + s, legA: [0.42, 0.35], legB: [-0.4, 0.2], armA: [0.85 + 0.05 * s, -1.6], armB: [-0.35 - 0.05 * s, -0.5] }) }; if (q.d3) fig.d3 = { ...q.d3, f: 1, th: 1.36, w: 0, up: 0, still: false };
    c.translate(0, 128); c.scale(2.35, 2.35); drawFigure(fig, { tint: FIG_OUTLINE_COLOR, outline: FIG_OUTLINE }); drawFigure(fig, {});
  }
});
const edge = (a, k, sd) => { const w = k * (1 + 0.035 * Math.sin(a * 5 + sd) + 0.03 * Math.sin(a * 11 + sd * 2)); return [Math.cos(a) * RX * w, Math.sin(a) * RY * w]; };
const portalM = (P, v) => IK3.mesh('hdomePortal' + v + P.c, K => {
  grid(K, 36, 5, (i, r) => { const a = i / 36 * PI2, u = r / 5; return [Math.cos(a) * RX * u, Math.sin(a) * RY * u, -16 * (1 - u * u)]; }, '#ffffff', { wrap: true, ol: 0, ctr: [0, 0, -400], uv: (i, r) => { const a = i / 36 * PI2, u = r / 5; return [0.5 + 0.49 * u * Math.cos(a), 0.5 + 0.49 * u * Math.sin(a), 9]; } });
  tube(K, u => { const [x, y] = edge(u * PI2, 1.03, v * 2); return [x, y, 0]; }, u => 4.6 + 1.5 * Math.sin(u * PI2 * 7 + v * 2), P.c, { C: 7, R: 44, mode: 1, ol: 0 });
  tube(K, u => { const [x, y] = edge(u * PI2, 0.985, v * 2 + 1); return [x, y, 3.5]; }, 2.1, '#ffffff', { C: 6, R: 40, mode: 1, ol: 0 });
  for (let i = 0; i < 11; i++) { const a = (i + 0.6 * hash(i + v * 9)) / 11 * PI2, l = 0.3 + 0.4 * hash(i * 3 + v); tube(K, u => { const [x, y] = edge(a + u * l, 1.05 + 0.17 * u * u, v); return [x, y, 2]; }, u => 2.7 * (1 - u) + 0.15, i % 3 ? P.c : P.hot, { C: 5, R: 6, mode: 1, ol: 0 }); }   // (scraps of light tearing off it)
});
const facing = d => ({ rx: -Math.asin(clamp(d[1], -1, 1)), ry: -Math.atan2(d[0], d[2]) });
// one standing at p, looking along d. k: how open it is (a line of light first, then it unfolds)
function portal(f, P, p, d, k, o = {}) {
  if (k <= 0) return; const T = o.T, n = Math.floor(T * 14 + (o.sd || 0) * 5), w = easeOut(clamp(k * 2.2, 0, 1)), h = Math.max(0.035, smo(0.3, 1, k) * (1 + 0.14 * Math.sin(Math.PI * smo(0.5, 1, k)))), s = o.s || 1;
  put(portalM(P, (n >> 1) & 1), p, { ...facing(d), sx: s * w, sy: s * h, sz: s, rz: 0.035 * Math.sin(T * 5 + (o.sd || 0)), tex: swirl(f, P, o.her ? 'her' : 'empty', n % FR), line: 0, ...(o.white > 0 ? { tint: '#ffffff', tk: Math.min(1, o.white) } : {}) });
}
const RING = (() => { const L = [], R = 540; for (let r = 0; r < 5; r++) { const el = 0.02 + r * 0.292, c = Math.cos(el), n = Math.floor(PI2 * R * c / 114); for (let i = 0; i < n; i++) { const az = (i + (r % 2) * 0.5) / n * PI2, p = [Math.sin(az) * c * R, -78 - Math.sin(el) * R, Math.cos(az) * c * R]; L.push({ p, d: nrm(sub([0, -90, 0], p)), r, az, sd: hash(L.length * 3.7) }); } } return L; })();
const seen = (p, m = 130) => { const q = IK3.P(p); return q.z > 40 && q.x > -OX - m * q.k && q.x < W + OX + m * q.k && q.y > -OY - m * q.k && q.y < H + OY + m * q.k ? q : null; };

// ---- THE PEOPLE: the real fighters (own skin and form), at a place in that world. at: the middle of them. rot: tipped over on the screen ----
function body(p, at, s, yaw, ps, o = {}) {
  const q = IK3.P(at); if (q.z < 45 || q.k > 9) return null; const g = figureOf(p), th = o.th ?? IK3.turn(yaw), face = Math.cos(th) >= 0 ? 1 : -1;
  const fig = { ...g, x: 0, y: 0, vx: 0, vy: 0, face, squash: 0, pose: ps, ...(p.char === 'COLBY' ? { noScythe: true } : {}) }; if (g.d3) fig.d3 = { ...g.d3, f: face, th, w: 0, up: 0, still: false };
  ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(o.rot || 0); ctx.scale(s * q.k, s * q.k); ctx.translate(0, 50);
  if (o.tint) drawFigure(fig, { tint: o.tint, alpha: o.al ?? 1 });
  else { if (!o.quick) drawFigure(fig, { tint: o.rim || FIG_OUTLINE_COLOR, outline: o.rim ? FIG_OUTLINE * 0.8 : FIG_OUTLINE, alpha: o.al ?? 1 }); if (o.filter) ctx.filter = o.filter; drawFigure(fig, { alpha: o.al ?? 1 }); }
  ctx.restore(); return q;
}
const stand = (p, feet, s, yaw, ps, o) => body(p, add(feet, [0, -50 * s, 0]), s, yaw, ps, o);
const shade_ = (p, r, a = 0.5) => IK3.shadow(p, r, 0, a);
const flare = (q, w, h, a, col) => { if (!q || a <= 0) return; FX3.glow(q.x, q.y, w, h, col, a); FX3.glow(q.x, q.y, w * 0.5, h * 0.45, '#ffffff', a); };
const rays = (q, n, L, a, col, T, w0, w1) => {                                      // light bursting out of a point, fading as it goes
  if (a <= 0 || L <= 1) return; const g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, L); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, col); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g;
  for (let i = 0; i < n; i++) { const b = i / n * PI2 + hash(i) * 0.3 + T, l = L * (0.45 + 0.55 * hash(i * 3)), s = w0 + w1 * hash(i * 5); ctx.globalAlpha = a; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x + Math.cos(b - s) * l, q.y + Math.sin(b - s) * l); ctx.lineTo(q.x + Math.cos(b + s) * l, q.y + Math.sin(b + s) * l); ctx.fill(); } ctx.restore();
};
const puffs = (P, at, t, n, r, s) => { if (t <= 0 || t >= 1) return; for (let i = 0; i < n; i++) { const b = i / n * PI2 + hash(i), d = 26 + r * easeOut(t) * (0.6 + 0.6 * hash(i * 3)); put(IK3.cloud(i % 5, mx(P.c, '#b9b2dc', 0.78)), [at[0] + Math.cos(b) * d, -4 - 26 * t * hash(i * 7), at[2] + Math.sin(b) * d], { s: s * (0.5 + 0.6 * hash(i * 5)) * Math.sin(Math.PI * Math.pow(t, 0.55)), ry: i, line: 0 }); } IK3.show({ dk: '#6f68a0', w: 0 }); };
const star = (q, L, a, col) => { if (a <= 0) return; FX3.glow(q.x, q.y, L, 5 + L * 0.02, col, a); FX3.glow(q.x, q.y, L * 0.7, 3 + L * 0.012, '#ffffff', a); FX3.glow(q.x, q.y, L * 0.09, L * 0.3, '#ffffff', a); };
function void_(P, T, hz, lift = 0) {                                            // where it happens: a night of her colour, cloud racing through it, black ground
  const g = ctx.createLinearGradient(0, hz - 800, 0, hz + 30); g.addColorStop(0, '#05030c'); g.addColorStop(0.55, P.sky); g.addColorStop(1, mx(P.c, '#1d1838', 0.74 - 0.3 * lift)); ctx.fillStyle = g; ctx.fillRect(-OX - 80, -OY - 80, SW + 160, SH + 160);
  for (let i = 0; i < 16; i++) { const L = 7600, z = -2600 - 500 * (i % 3), x = ((hash(i * 3.1) * L + T * (150 + 90 * (i % 3))) % L) - L / 2; put(IK3.cloud(i % 5, i % 2 ? mx(P.c, '#0b0a1c', 0.9) : mx(P.c, '#1c1a38', 0.86)), [x, -260 - 220 * (i % 6) - 150 * hash(i), z], { sx: 7 + 4 * hash(i), sy: 1.2, sz: 1.4, line: 0 }); }
  IK3.show({ dk: '#8a80b0', w: 0 });
}
const horizon = () => clamp(IK3.P(add(IK3.C.eye, nrm([IK3.C.cf[0], 0, IK3.C.cf[2]]), 9000)).y, -OY - 300, H + OY + 300);
const ground = P => put(IK3.floor('hdome' + P.c, 9000, 9000, mx(P.c, '#121028', 0.88), 13, 0), [0, 0, 0], { line: 0 });
const GENV = P => ({ dk: '#6a6088', w: 0, fog: mx(P.c, '#1d1838', 0.76), from: 700, to: 4200, thick: 0.9 });
function shards(P, T, u, from, n, big = 1) {                                      // bits of torn portal, blown out and coming down
  for (let i = 0; i < n; i++) { const b = hash(i * 2.7) * PI2, sp = (240 + 760 * hash(i * 5.3)) * big, up = (260 + 760 * hash(i * 8.1)) * big, p = [from[0] + Math.cos(b) * (300 * big + sp * u), Math.min(-6, from[1] - up * u + 620 * u * u), from[2] + Math.sin(b) * (300 * big + sp * u)]; put(shardM(P, i % 4), p, { s: (0.5 + 1.3 * hash(i * 4.4)), rx: T * (2 + 5 * hash(i)) + i, ry: T * 3 + i * 2, rz: i, line: 0 }); }
}
const shardM = (P, v) => IK3.mesh('hdomeShard' + v + P.c, K => plate(K, [[-9, -16], [6, -22], [13, 2], [3, 20], [-11, 9]].map(([x, y], i) => [x * (0.6 + 0.8 * hash(i + v * 5)), y * (0.6 + 0.8 * hash(i * 2 + v * 3))]), [0, 0, 0], [1, 0, 0], [0, 1, 0], 2.5, [P.hot, P.c, '#ffffff', P.mid][v], { mode: 1, ol: 0 }));

// ================ 1: THE DOME, AND THE CUTS ================
// where the camera is for each cut: always inside, low, close on them, and never where it just was. [yaw, height over the middle, how much closer]
const SHOTS = [[0.15, -0.12, 1], [0.15, -0.12, 1.06], [-0.75, -0.18, 1.1], [-0.75, -0.18, 1.14], [0.95, 0.2, 0.9], [0.95, 0.2, 0.94], [2.6, -0.16, 1.2], [2.6, -0.16, 1.2], [-1.9, 0.05, 1.0], [-1.9, 0.05, 1.0]];
const HURT = [pose({ lean: -0.45, bob: -3, legA: [0.5, 0.4], legB: [-0.35, 0.5], armA: [1.6, 0.5], armB: [-1.5, 0.4] }), pose({ lean: 0.7, bob: -10, legA: [0.5, 0.8], legB: [-0.3, 0.5], armA: [0.6, -1.4], armB: [0.4, -1.2] }), pose({ lean: -0.7, bob: -5, legA: [0.8, 0.5], legB: [-0.5, 0.7], armA: [2.3, 0.4], armB: [-2.0, 0.5] }), pose({ lean: 0.35, bob: -12, legA: [0.8, 1.2], legB: [-0.6, 0.9], armA: [-0.8, -0.4], armB: [1.6, 0.3] })];
const CUTP = [                                                                    // three ways of cutting: across, down through, spinning. [before, the cut, after]
  [pose({ lean: 0.5, bob: -4, legA: [1.0, 1.3], legB: [-0.7, 1.2], armA: [-1.5, -0.9], armB: [1.3, -0.7] }), pose({ lean: 0.8, bob: -4, legA: [0.8, 0.4], legB: [-1.15, 0.35], armA: [1.65, 0.05], armB: [-1.2, -0.4] }), pose({ lean: 0.55, bob: -4, legA: [0.5, 1.1], legB: [-0.95, 0.9], armA: [2.8, 0.35], armB: [-1.4, -0.3] })],
  [pose({ lean: -0.15, bob: -4, legA: [1.1, 1.5], legB: [-0.5, 1.4], armA: [3.0, 0.3], armB: [0.9, -1.0] }), pose({ lean: 0.65, bob: -4, legA: [0.9, 0.9], legB: [-1.0, 0.5], armA: [1.1, 0.0], armB: [-1.5, -0.3] }), pose({ lean: 0.85, bob: -4, legA: [0.6, 1.2], legB: [-1.0, 0.8], armA: [0.0, -0.3], armB: [-1.7, -0.2] })],
];
const quick = e => e < 0.5 ? 0.5 - 0.5 * Math.pow(1 - 2 * e, 1.9) : 0.5 + 0.5 * Math.pow(2 * e - 1, 1.9);   // out like a shot, hanging for a beat right on them, gone
const HEART = [0, -58, 0];
function run(i, yaw) {                                                            // the i-th cut: which portal she's out of, which she's into, and how she's cutting
  const s = i % 2 ? -1 : 1, up = [0.1, 0.55, 0.3, 0.8, 0.15, 0.6, 0.35, 0.9, 0.2, 0.7][i % 10], a = yaw + Math.PI - s * (0.62 + 0.5 * hash(i * 3.3)), n = [Math.sin(a) * Math.cos(up), -Math.sin(up), Math.cos(a) * Math.cos(up)];
  let best = null, bd = -9; for (const q of RING) { const d = nrm(sub(q.p, HEART)), k = d[0] * n[0] + d[1] * n[1] + d[2] * n[2]; if (k > bd) { bd = k; best = q; } }
  const from = best.p, d = nrm(sub(HEART, from)), side = [Math.cos(yaw) * s, 0, -Math.sin(yaw) * s], to = add(add(mul(side, 470), [Math.sin(yaw) * 40, 0, Math.cos(yaw) * 40]), [0, -70 - 200 * hash(i * 7.7), 0]); return { q: best, from, to, d, s };
}
const INS = [run(2, 0.1), run(1, 0.1)];                                                          // (the one they come out of)
const via = (R, e) => { const k = quick(e), c = add(HEART, [0, -4, 0]); return k < 0.5 ? mix(R.from, c, k * 2) : mix(c, R.to, k * 2 - 1); };
function lunge(f, P, R, i, e, big = 1, ghost = true) {                             // her, mid-cut
  if (e <= 0 || e >= 1) return; const A = CUTP[i % 2], spin = i % 3 === 2, at = via(R, e), q = IK3.P(at), q2 = IK3.P(via(R, Math.min(1, e + 0.04))), ps0 = e < 0.44 ? lerpPose(A[0], A[1], smo(0.3, 0.46, e)) : lerpPose(A[1], A[2], smo(0.5, 0.75, e)), right = R.s > 0, th = right ? 0.35 : Math.PI - 0.35, tip = clamp(Math.atan2(q2.y - q.y, Math.abs(q2.x - q.x) + 8), -0.9, 0.9) * (right ? 1 : -1) * 0.7;
  const ps = spin ? { ...ps0, spin: (right ? 1 : -1) * PI2 * smo(0.25, 0.7, e) } : ps0, back = via(R, Math.max(0, e - 0.3)), al = Math.min(1, e / 0.08, (1 - e) / 0.1); if (q.z < 60) return;
  IK3.trail(at, back, 62 * big, P.c, 0.95 * al); if (e > 0.5) IK3.trail(at, add(HEART, [0, -4, 0]), 34 * big, '#ffffff', 0.8 * al);
  if (ghost) for (const k of [0.09, 0.05]) { const g = via(R, Math.max(0, e - k)); if (IK3.P(g).z > 80) body(f, g, 1.1, 0, ps, { th, rot: tip, tint: P.c, al: 0.35 * al }); }
  FX3.glow(q.x, q.y, 120 * q.k, 110 * q.k, P.c, 0.55 * al); body(f, at, 1.1, 0, ps, { th, rot: tip, rim: P.hot, al, quick: !ghost });
}
function gash(P, i, t, s = 1) {                                                   // the line of the cut, hanging across them for a moment
  const u = t / 0.24; if (u < 0 || u > 1) return; const q = IK3.P(HEART), b = [-0.35, 0.5, -0.1, 0.75, -0.65, 0.2, 0.95, -0.45, 0.05, -0.9][i % 10] + (i > 9 ? i : 0), L = (190 + 260 * easeOut(u)) * q.k * 0.55 * s, w = 15 * (1 - u) * Math.sqrt(q.k); ctx.save(); ctx.translate(q.x, q.y + 14 * Math.sin(i * 3)); ctx.rotate(b); ctx.globalCompositeOperation = 'lighter';
  for (const [k, c] of [[2.6, P.c], [1, '#ffffff']]) { ctx.fillStyle = c; ctx.globalAlpha = (1 - u) * (k > 1 ? 0.6 : 1); ctx.beginPath(); ctx.moveTo(-L, 0); ctx.quadraticCurveTo(0, -w * k, L, 0); ctx.quadraticCurveTo(0, w * k, -L, 0); ctx.fill(); } ctx.restore();
  for (let j = 0; j < (i > 9 ? 3 : 9); j++) { const an = b + (j % 2 ? 0 : Math.PI) + (hash(i * 9 + j) - 0.5) * 1.3, r = (30 + 240 * hash(j + i * 4) * easeOut(u)) * q.k * 0.6; FX3.glow(q.x + Math.cos(an) * r, q.y + Math.sin(an) * r + 60 * u * u * q.k, 7 * q.k * (1 - u), 7 * q.k * (1 - u), j % 3 ? P.hot : '#ffffff', 1); }
}
function dome(f, v, P, T) {
  const IN = INS[f.action.kick && f.action.kick.dir > 0 ? 1 : 0];                   // (they come in going the way they were kicked)
  const D = T - C.dome, cutting = T >= C.cuts[0] - 0.08; let n = -1; while (n + 1 < C.cuts.length && T >= C.cuts[n + 1] - 0.02) n++;
  const st = T >= C.storm, su = clamp((T - C.storm) / (C.land - C.storm), 0, 1); let yaw, pit, zm;
  if (!cutting) { const e = smo(0.1, 1.1, D); yaw = lerp(-0.3, 0.15, e); pit = lerp(-0.2, -0.13, e); zm = lerp(1.75, 2.75, e); } else if (st) { yaw = 0.3 + 0.5 * su; pit = -0.06; zm = lerp(2.6, 1.9, easeOut(su)); } else { const S = SHOTS[Math.max(0, n)], t = T - C.cuts[Math.max(0, n)]; yaw = S[0] + 0.16 * t * (n % 4 < 2 ? 1 : -1); pit = S[1]; zm = (2.8 + 0.35 * t) * S[2]; }
  IK3.shot([0, cutting ? -76 : lerp(-125, -90, smo(0.1, 1.1, D)), 0], zm, yaw, pit, 560);
  let jolt = 0, last = -9, hits = 0; C.cuts.forEach((t, i) => { const q = T - t - C.cutT / 2; if (q >= 0) { jolt = Math.max(jolt, 1 - q / 0.2); last = q; hits = i + 1; } }); if (st) { jolt = Math.max(jolt, 0.9 - su * 0.5); last = 0; }
  if (!cutting && D > 0.42) jolt = Math.max(jolt, 0.6 * (1 - (D - 0.42) / 0.25));                     // (they hit the ground)
  ctx.translate(Math.sin(T * 91) * jolt * 13, Math.cos(T * 77) * jolt * 10);
  const all = 1, hz = horizon(); void_(P, T, hz, all * 0.8); ground(P); IK3.show(GENV(P));
  // the portals: ring over ring, all of them open before they ever got here
  const open = [], runs = C.cuts.map((t, i) => { const e = (T - t) / C.cutT; return e > -0.3 && e < 1 ? { i, e, R: run(i, SHOTS[i][0]) } : null; }).filter(Boolean);
  for (const q of RING) {
    const s = seen(q.p); if (!s) continue; const k = 1;
    const hot = Math.max(q === IN.q ? clamp(1 - D / 0.45, 0, 1) : 0, runs.reduce((m, r) => r.R.q === q ? Math.max(m, 1 - Math.abs(r.e - 0.02) / 0.3) : m, 0)), tw = Math.max(1 - Math.abs(D - 0.78 - 0.24 * q.sd) / 0.1, 0, Math.sin(T * 6 + q.sd * 60)) * (hash(Math.floor(T * 5) + q.sd * 91) > 0.86 ? 1 : 0); open.push([q, s, k, hot, tw]);
    FX3.glow(s.x, s.y, 74 * s.k, 104 * s.k * smo(0.3, 1, k), P.c, 0.55 * k);
  }
  for (const [q, , k, hot, tw] of open) portal(f, P, q.p, q.d, k, { T, sd: q.sd, her: q !== IN.q && !(st && q.sd > 0.4), s: 1 + 0.18 * hot, white: Math.max(0.8 * hot, tw * 0.45) });
  IK3.show(FLAT);
  for (const [q, s, k, hot, tw] of open) { if (k < 0.75) star(s, 150 * s.k * (1 - 0.6 * k), 1 - k / 0.75, P.c); if (hot) { flare(s, 330 * s.k, 330 * s.k, hot, P.c); star(s, 420 * s.k, hot, P.hot); } else if (tw) flare(s, 150 * s.k, 170 * s.k, 0.6 * tw, P.c); }
  // light lying on the ground, and mist
  for (let i = 0; i < 3; i++) IK3.ring([0, -2, 0], 70 + i * 120 + 14 * Math.sin(T * 3 + i), 3, P.c, 0.35 * all);
  { const y = IK3.P([0, 0, -430]).y; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(0, y - 70, 0, y + 260); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.4, P.c); g.addColorStop(1, P.mid); ctx.globalAlpha = 0.42 * all; ctx.fillStyle = g; ctx.fillRect(-OX - 80, y - 70, SW + 160, H + OY + 160 - y); ctx.restore(); }
  { const m = IK3.P([0, -70, -200]); FX3.glow(m.x, m.y, 420, 340, P.hot, 0.32 * all); }
  // THEM, dark against all of it: turning, looking for her - then only getting cut
  const look = Math.sin(D * 5.2), nerve = Math.sin(T * 14) * 0.03; let ps, turn, lift = 0, rot = 0;
  const inn = clamp(D / 0.42, 0, 1), w0 = f.action.kick && f.action.kick.dir > 0 ? 1 : -1, down = D - 0.42;
  if (down < 0.62) {                                                              // out of it, head over heels, and down on one knee
    const low = pose({ lean: 0.65, bob: -26, legA: [1.25, 1.6], legB: [-0.8, 1.1], armA: [0.9, 0.1], armB: [-0.7, -0.4] }), up = pose({ lean: 0.1, bob: -5, legA: [0.42, 0.4], legB: [-0.42, 0.25], armA: [0.95, -0.35], armB: [-0.95, -0.35] });
    turn = lerp(0.5, 0.9 + look, smo(0.15, 0.62, down)); ps = down < 0 ? lerpPose(HURT[2], HURT[1], 0.5 + 0.5 * Math.sin(D * 26)) : lerpPose(lerpPose(HURT[1], low, smo(0, 0.09, down)), up, smo(0.26, 0.6, down)); }
  else if (!cutting || hits === 0) { turn = 0.9 + 1.0 * look; ps = pose({ lean: 0.08 + 0.1 * look + nerve, bob: -4 + 1.5 * Math.sin(D * 9), legA: [0.42, 0.4], legB: [-0.42, 0.25], armA: [0.95 + 0.25 * look, -0.35], armB: [-0.95 + 0.25 * look, -0.35] }); }
  else { const A = HURT[(hits - 1) % 4], B = HURT[(hits + 2) % 4], sag = pose({ lean: 0.45, bob: -14, legA: [0.55, 0.9], legB: [-0.35, 0.7], armA: [0.35, -0.3], armB: [0.1, -0.35] }); ps = lerpPose(lerpPose(B, A, easeOut(clamp(last / 0.07, 0, 1))), sag, smo(0.12, 0.42, last)); turn = 0.7 + 0.75 * (hits % 2 ? 1 : -1) + 0.4 * Math.min(last, 0.5); }
  if (st) { const w = Math.sin(T * 40), i = Math.floor((T - C.storm) / 0.07); ps = lerpPose(HURT[i % 4], HURT[(i + 1) % 4], ((T - C.storm) / 0.07) % 1); lift = 46 * easeOut(su); rot = -0.25 * su + 0.05 * w; turn = 0.8 + 6 * su; }
  const flash = cutting && jolt > 0.75, knockX = cutting ? jolt * 9 * (hits % 2 ? 1 : -1) : down < 0 ? 0 : 70 * w0 * (1 - easeOut(clamp(down / 0.4, 0, 1))), feet = [knockX, -lift, 0], ord = runs.map(r => ({ ...r, z: IK3.P(via(r.R, clamp(r.e, 0, 1))).z })), z0 = IK3.P(HEART).z; shade_([knockX, 0, 0], 46, 0.6 * inn);
  for (const r of ord) if (r.z >= z0) lunge(f, P, r.R, r.i, r.e);
  if (st) storm(f, P, T, su, false);
  if (inn < 1) {                                                                  // (still in the air: thrown out of the one they were kicked into)
    const way = q => add(mix(IN.from, [70 * w0, -42, 0], q), [0, -60 * Math.sin(Math.PI * q), 0]), p = way(inn), q = IK3.P(p); IK3.trail(p, way(Math.max(0, inn - 0.35)), 70, P.c, 0.9); FX3.glow(q.x, q.y, 150 * q.k, 130 * q.k, P.c, 0.5);
    body(v, p, 1.12, w0 > 0 ? Math.PI - 0.5 : 0.5, ps, { rim: P.hot, rot: 7 * w0 * (1 - inn), filter: 'brightness(0.7)' });
  } else stand(v, feet, 1.12, turn, ps, { rim: P.hot, rot, filter: flash ? undefined : `brightness(${lerp(0.62, 0.3, all)}) saturate(0.75)` });
  if (!cutting && down > 0) puffs(P, [knockX, 0, 30], clamp(down / 0.5, 0, 1), 8, 90, 0.26);
  if (cutting && jolt > 0.55) { const q = IK3.P(HEART); flare(q, 260 * jolt, 200 * jolt, 0.5 * jolt, P.c); }
  for (const r of ord) if (r.z < z0) lunge(f, P, r.R, r.i, r.e); C.cuts.forEach((t, i) => gash(P, i, T - t - C.cutT / 2)); if (st) storm(f, P, T, su, true);
  IK3.motes(60, P.hot, 0.7 * all, 7, [30, -60, 20], [900, 500, 900], 4, [0, -200, 0]);
  fill('#ffffff', 1 - D / 0.16); const edgeV = ctx.createRadialGradient(W / 2, H / 2, H * 0.5, W / 2, H / 2, H * 1.1); edgeV.addColorStop(0, 'rgba(4,0,12,0)'); edgeV.addColorStop(1, 'rgba(4,0,12,0.6)'); ctx.fillStyle = edgeV; ctx.fillRect(-OX - 80, -OY - 80, SW + 160, SH + 160);
  if (cutting && jolt > 0.86) fill(P.hot, (jolt - 0.86) * 1.6); if (st) fill('#ffffff', (su - 0.72) / 0.28);
}
function storm(f, P, T, su, front) {                                              // and then from everywhere at once
  const t = T - C.storm, yaw = 0.55; for (let i = 0; i < 7; i++) { if ((i % 2 === 0) !== front) continue; const e = (t - i * 0.034) / 0.19; if (e <= 0 || e >= 1) continue; lunge(f, P, run(i * 3 + 11, yaw), i, e, 0.9, false); }
  if (front) for (let i = 0; i < 9; i++) gash(P, i + 10, t - 0.05 - i * 0.032, 1.25);
}

// ================ 4: SHE LANDS ================
function lands(f, P, T) {
  const t = T - C.land, u = t / (C.eyes - C.land), e = easeOut(clamp(t / 0.3, 0, 1)); IK3.cam([lerp(-120, -60, u), -34, lerp(270, 225, u)], [6, -54, 0], 720); void_(P, T, horizon()); ground(P); IK3.show(GENV(P));
  const x = lerp(430, 0, e), low = pose({ lean: 0.55, bob: -24, legA: [1.25, 1.5], legB: [-0.95, 0.75], armA: [-1.35, -0.25], armB: [1.0, -0.4] }), rise = pose({ lean: 0.2, bob: -12, legA: [0.75, 0.8], legB: [-0.65, 0.35], armA: [0.75, -1.3], armB: [-0.4, -0.5] }), ps = lerpPose(low, rise, smo(0.32, 0.6, t));
  IK3.trail([x, -48, 0], [x + 520 * (1 - 0.5 * u), -70, -60], 80 * (1 - u), P.c, 1 - u); shade_([x, 0, 0], 46, 0.55); const q = IK3.P([x, -46, 0]); FX3.glow(q.x, q.y, 330 * (1 - u) + 40, 260 * (1 - u) + 40, P.c, 1 - 0.8 * u);
  if (e < 1) for (const k of [70, 140]) body(f, [x + k, -50, 0], 1.15, Math.PI - 0.5, low, { tint: P.c, al: 0.4 * (1 - e) }); stand(f, [x, 0, 0], 1.15, Math.PI - 0.55, ps, { rim: u < 0.5 ? P.hot : undefined });
  puffs(P, [20, 0, 34], clamp(t / 0.6, 0, 1), 9, 120, 0.3); for (let i = 0; i < 14; i++) { const k = (t * 1.7 + hash(i)) % 1, m = IK3.P([x + 30 + 160 * hash(i * 3) * k, -20 - 110 * hash(i * 5) * k, 60 * (hash(i * 7) - 0.5)]); FX3.glow(m.x, m.y, 9 * (1 - k), 9 * (1 - k), P.hot, 1 - u); }
  fill('#ffffff', 1 - t / 0.14);
}
// ================ 5: HER EYES ================
function eyes(f, P, T) {
  const t = T - C.eyes, u = t / (C.out - C.eyes); IK3.cam([0, -90, 300], [0, -90, 0], 900); void_(P, T, H * 0.8); ground(P); IK3.show(GENV(P));
  for (let i = 0; i < 20; i++) { const x = ((hash(i * 3.3) * (SW + 300) - T * (40 + 90 * hash(i))) % (SW + 300) + SW + 300) % (SW + 300) - OX - 150, y = hash(i * 5.9) * H + 20 * Math.sin(T * 2 + i), r = 3 + 9 * hash(i * 8); FX3.glow(x, y, r * 2, r * 2, i % 3 ? P.c : P.hot, 0.6); }
  const g = figureOf(f), S = lerp(17.5, 15.5, easeOut(clamp(u, 0, 1))), up = smo(0.18, 0.5, t), br = Math.sin(t * 4), ps = pose({ lean: lerp(0.42, 0.06, up) + 0.012 * br, bob: -4 + 0.4 * br, legA: [0.3, 0.3], legB: [-0.3, 0.2], armA: [0.15, -0.15], armB: [-0.25, -0.2] }), th = lerp(0.85, 1.22, up), fig = { ...g, x: 0, y: 0, vx: 0, vy: 0, face: 1, squash: 0, pose: ps };
  if (g.d3) fig.d3 = { ...g.d3, f: 1, th, w: 0, up: 0, still: true }; const tp = d3Build(fig, { noHair: true }, 0).tips.head, hx = tp.x, hy = tp.y; if (g.d3) fig.d3.still = false;   // (where her head is, so it stays put in the shot)
  ctx.save(); ctx.translate(W * 0.52 - hx * S * 0.8, H * 0.47 + lerp(46, 0, up) - hy * S); ctx.scale(S, S); drawFigure(fig, { tint: P.hot, outline: 1.3 }); drawFigure(fig, {}); ctx.restore();
  const ex = W * 0.52 + hx * S * 0.2, ey = H * 0.47 + lerp(46, 0, up) - 2 * S, gl = smo(0.36, 0.46, t) * (1 - 0.6 * smo(0.5, 0.8, t)); if (gl > 0) { for (const s of [-1, 1]) FX3.glow(ex + (s * 5.2 + 3) * S, ey, 9 * S * gl, 4 * S * gl, '#9fe8ff', 0.8 * gl); star({ x: ex + 8 * S, y: ey - 4 }, 560 * gl, gl * (1 - smo(0.55, 0.75, t)), '#7fdfff'); }
  fill('#07030f', 1 - t / 0.08);
}
// ================ 6: IT GOES, BEHIND HER ================
function goes(f, v, P, T) {
  const t = T - C.out, b = T - C.burst, bu = clamp(b / (C.back - C.burst), 0, 1), jolt = b > 0 ? Math.max(0, 1 - b / 0.55) : 0; IK3.cam([330 + 26 * t, -74, 1020 - 40 * t], [40 + 10 * t, -225, -100], 620); ctx.translate(Math.sin(T * 90) * 20 * jolt, Math.cos(T * 71) * 16 * jolt); void_(P, T, horizon(), b > 0 ? 1 - bu : 0.4); ground(P); IK3.show(GENV(P));
  const mid = [-230, 0, -160], c = IK3.P(add(mid, [0, -260, 0])), go = b < 0 ? 0 : b, w = smo(-0.35, 0, b);
  FX3.glow(c.x, c.y, 760 * c.k * (1 + 0.5 * w), 620 * c.k * (1 + 0.5 * w), P.c, b < 0 ? 0.7 + 0.3 * w : 1 - bu);
  if (b < 0.1) { const L = RING.map(q => { const d = mul(q.d, -1), p = add(mid, q.p); return { q, d, p, s: seen(p) }; }).filter(o => o.s && (o.p[0] - IK3.C.eye[0]) * o.d[0] + (o.p[1] - IK3.C.eye[1]) * o.d[1] + (o.p[2] - IK3.C.eye[2]) * o.d[2] < 60); for (const o of L) { FX3.glow(o.s.x, o.s.y, 70 * o.s.k, 100 * o.s.k, P.c, 0.5); } for (const o of L) portal(f, P, o.p, o.d, 1, { T: T * (1 + w), sd: o.q.sd, s: 1 + 0.12 * w * Math.sin(T * 60 + o.q.sd * 9), white: w }); IK3.show(FLAT); }
  if (b > 0) {
    for (let i = 0; i < 22; i++) { const a = i / 22 * PI2, r = 260 + 620 * easeOut(clamp(b / 0.9, 0, 1)) * (0.6 + 0.6 * hash(i)); put(IK3.cloud(i % 5, i % 3 ? mx(P.c, '#4a4478', 0.72) : mx(P.c, '#8a84b8', 0.55)), add(mid, [Math.cos(a) * r, -40 - 260 * hash(i * 3) * easeOut(bu), Math.sin(a) * r]), { s: (0.9 + 1.5 * hash(i * 5)) * (0.4 + 0.6 * smo(0, 0.25, b)) * (1 - 0.75 * smo(0.45, 1, b)), ry: i, line: 0 }); } IK3.show({ dk: '#9a90c4', w: 0 });
    const k = 1 - bu; rays(c, 34, 1700 * easeOut(clamp(b / 0.22, 0, 1)), 0.8 * k * k, P.hot, 0, 0.012, 0.04);
    IK3.ring(add(mid, [0, -3, 0]), 300 + 1500 * easeOut(bu), 60 * k, P.hot, k); flare(c, 900 * k * k, 700 * k * k, k, P.c);
    body(v, add(mid, [-60 - 120 * b, -330 - 210 * b + 260 * b * b, 120]), 1.2, 2.4, HURT[2], { rot: -1.9 * b - 0.4, rim: P.hot, filter: `brightness(${0.5 + 0.5 * bu})` });
    shards(P, T, go, add(mid, [0, -240, 0]), 46); IK3.show(FLAT);
  }
  // HER: walking away from it. She doesn't look
  const wk = T * 5.6, s = Math.sin(wk), at = [lerp(352, 366, t / 1.5), 0, lerp(752, 792, t / 1.5)], gust = b > 0 ? Math.max(0, 1 - b / 0.5) : 0; shade_(at, 40, 0.6);
  stand(f, at, 1.22, 1.05, pose({ lean: 0.05 + 0.16 * gust, bob: -3 - 1.6 * Math.abs(s), legA: [0.42 * s, 0.15 + 0.4 * Math.max(0, -s)], legB: [-0.42 * s, 0.15 + 0.4 * Math.max(0, s)], armA: [-0.42 * s + 0.1, -0.3], armB: [0.42 * s - 0.1, -0.3] }), { rim: b > -0.35 ? P.hot : P.c, filter: b > 0 && b < 0.4 ? 'brightness(0.55)' : 'brightness(0.92)' });
  if (b > 0) { for (let i = 0; i < 7; i++) { const p = IK3.P([at[0] - 210 + 130 * hash(i * 3) + (i % 2 ? 200 : -40) * b, -30 - 210 * hash(i * 7) + 160 * b * b, at[2] + 60 + 60 * hash(i)]), z = (12 + 22 * hash(i * 9)) * 1.3; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(T * 5 + i * 2); ctx.scale(Math.cos(T * 7 + i), 1); ctx.fillStyle = i % 2 ? P.hot : '#ffffff'; ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.moveTo(-z * 0.5, 0); ctx.lineTo(z * 0.1, -z); ctx.lineTo(z * 0.45, z * 0.2); ctx.lineTo(-z * 0.1, z * 0.7); ctx.fill(); ctx.restore(); } }
  fill('#ffffff', b > 0 ? 0.95 * (1 - b / 0.3) : 0); fill('#07030f', 1 - t / 0.08); fill('#ffffff', (T - (C.back - 0.14)) / 0.14);
}

function scene_(f) {
  const a = f.action, v = a.victim, T = a.T, P = pal(f); IK3.jobs = []; ctx.save();
  try { if (T < C.land) dome(f, v, P, T); else if (T < C.eyes) lands(f, P, T); else if (T < C.out) eyes(f, P, T); else goes(f, v, P, T); } finally { ctx.restore(); }
}
const flat = drawHailieDome; drawHailieDome = function (f) {
  if (!ok()) return flat(f); const c0 = ctx; let good = true; ctx = sctx; ctx.save();
  try { scene_(f); } catch (e) { console.warn(e); HDOME3.bad = true; good = false; } finally { ctx.restore(); ctx = c0; IK3.jobs = []; } if (!good) flat(f);
};
HDOME3.scene = scene_;

// ================ GETTING READY (a piece at a time as a match with her in it starts) ================
let todo = null; const warm = () => {
  if (HDOME3.bad || !todo || !todo.length || !ok()) return; if (scene === 'fight' && !fighters.some(f => f.action && f.action.type === 'hDome')) { try { const p = todo.shift()(); if (p) { IK3.jobs = [{ M: p.M, T: [0, 0, 0], R: [1, 0, 0, 0, 1, 0, 0, 0, 1], o: p.t ? { tex: p.t } : {} }]; IK3.dry = true; IK3.show(); } } catch (e) { console.warn(e); HDOME3.bad = true; } finally { IK3.dry = false; IK3.jobs = []; } }
  setTimeout(warm, 60);
};
{ const s0 = startMatch; startMatch = function (...a) { const r = s0.apply(this, a), had = !!(todo && todo.length); todo = [];
  for (const f of fighters) if (f.char === 'HAILIE') { const P = pal(f); for (const v of [0, 1]) todo.push(() => ({ M: portalM(P, v) })); for (let i = 0; i < 4; i++) todo.push(() => ({ M: shardM(P, i) })); for (const k of ['empty', 'her']) for (let i = 0; i < FR; i++) todo.push(() => ({ M: portalM(P, 0), t: swirl(f, P, k, i) })); }
  if (todo.length && !had) setTimeout(warm, 1500); return r; }; }
}
