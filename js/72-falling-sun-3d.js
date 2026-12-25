'use strict';
// ---------------- FLAME KING: THE SKY (FALLING SUN) AND THE EYE (AMATERASU), IN 2.5D ----------------
// The two times his fire takes over the whole screen. Shot for shot the flat ones (05-ultimates.js) with a real camera in a real sky: solid clouds, a
// round world down there, the two of them turned to suit the shot, and the fire out of 71-flame-king-3d.js. Same cuts at the same moments of the song,
// same MACH counter. Drawing only. (No WebGL, SKETCH or PIXEL mode: the flat drawing.)
{
const { add, sub, mul, nrm, mix, smo, grid, tube, plate, PI2 } = R3.kit, put = IK3.put, { fx, flush, wipe, corona, jet, tongues, gl_, ok, fail } = FK3, { FLAME, BALL, TUBE, SHELL } = FK3.KIND;
const fill = (c, a = 1) => { if (a <= 0) return; ctx.save(); ctx.globalAlpha = Math.min(1, a); ctx.fillStyle = c; ctx.fillRect(-OX - 60, -OY - 60, SW + 120, SH + 120); ctx.restore(); };
const wrap = (v, s) => ((v % s) + s) % s;

// ================ THE TWO OF THEM ================
function one(p, x, y, yaw, ps, big, o = {}) {                                                    // the real fighter (own skin and form) at x, y in whatever's set up. big: their size
  const g = figureOf(p), th = IK3.turn(yaw), face = Math.cos(th) >= 0 ? 1 : -1, fig = { ...g, x, y, vx: 0, vy: 0, face, squash: 0, noScythe: true, pose: ps, sizeMul: big / ((g.look && g.look.scale) || 1) }; if (g.d3) fig.d3 = { ...g.d3, f: face, th, w: 0, up: 0, still: false };
  if (o.tint) { drawFigure(fig, { tint: o.tint }); return; } drawFigure(fig, { tint: FIG_OUTLINE_COLOR, outline: FIG_OUTLINE }); drawFigure(fig, {});
}
// him holding them flat overhead, their middle at a place in the world. rot: turned over on the screen, turn: seen from round that way
function pair(f, v, at, s, rot, o = {}) {
  const q = IK3.P(at); if (!q.on) return; const S2 = f.action.side || 1, tr = Math.sin(time * 70) * 0.03 * (o.shake || 0), yaw = o.yaw ?? (S2 > 0 ? 0.5 : Math.PI - 0.5), g = figureOf(f), face = Math.cos(IK3.turn(yaw)) >= 0 ? 1 : -1;
  ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(rot); ctx.scale(s * q.k, s * q.k * (o.squash || 1));
  one(v, 0, 14, face > 0 ? Math.PI - 0.6 : 0.6, { ...FS_V.flat, armA: [2.1 + tr * 4 + 0.25 * Math.sin(time * 11), -0.5], armB: [-1.9 + 0.25 * Math.sin(time * 9), 0.5], legA: [0.5 + 0.2 * Math.sin(time * 10), 0.7], legB: [-0.45 - 0.2 * Math.sin(time * 12), 0.5], spin: -face * Math.PI / 2 }, 1, o);
  one(f, 0, 70, yaw, { ...FS_P.lift, lean: tr, legA: [0.1 + 0.08 * Math.sin(time * 8), 0.12], legB: [-0.1 - 0.08 * Math.sin(time * 7), 0.1] }, (g.look && g.look.scale) || 1, o); ctx.restore();
}
// fire round them: behind (h -1), or the bits in front (h 1)
const sunRound = (h, at, r, heat, T, up, o) => corona(h, at[0], at[1], at[2], r, Math.min(heat, 1.15), heat > 0.92 ? clamp((heat - 0.92) * 4, 0, 0.35) : 0, up, T, o);

// ================ THE SKY ================
const skyFill = alt => { const g = ctx.createLinearGradient(0, -OY, 0, -OY + SH); g.addColorStop(0, fsMix('#33285e', '#03040c', alt)); g.addColorStop(0.55, fsMix('#b4503f', '#0a1030', alt)); g.addColorStop(1, fsMix('#ffae58', '#24408a', alt)); fill(g); };
const stars = (a, T) => { if (a <= 0) return; ctx.save(); ctx.fillStyle = '#ffffff'; for (let i = 0; i < 240; i++) { const th = hash(i * 2.1) * PI2, y = -0.95 + 1.35 * hash(i * 4.7), c = Math.sqrt(Math.max(0, 1 - y * y)), q = IK3.P(add(IK3.C.eye, [Math.cos(th) * c, y, Math.sin(th) * c], 9000)); if (!q.on) continue; const z = 0.9 + 2 * hash(i * 7.7); ctx.globalAlpha = a * (0.35 + 0.65 * hash(i * 1.3)) * (0.7 + 0.3 * Math.sin(T * 3 + i)); ctx.fillRect(q.x, q.y, z, z); } ctx.restore(); };
const earthT = () => IK3.tex('fkEarth', 1024, 1024, c => {
  c.fillStyle = '#2566b8'; c.fillRect(0, 0, 1024, 1024); const blob = (x, y, r, col, a) => { c.globalAlpha = a; c.fillStyle = col; c.beginPath(); for (let k = 0; k <= 22; k++) { const g = k / 22 * PI2, q = r * (0.7 + 0.5 * hash(F_(x) + (k % 22) * 3.1)); c.lineTo(x + Math.cos(g) * q, y + Math.sin(g) * q); } c.fill(); };
  for (let i = 0; i < 26; i++) { const x = 1024 * hash(i * 3.3), y = 1024 * hash(i * 5.1), r = 40 + 80 * hash(i * 2.7); blob(x, y, r * 1.14, '#4fa0dc', 0.6); blob(x, y, r, '#4f9a58', 1); blob(x + 8, y + 5, r * 0.55, '#8fae62', 0.9); }
  c.lineCap = 'round'; for (let i = 0; i < 90; i++) { const x = 1024 * hash(i * 7.3), y = 1024 * hash(i * 9.1), l = 40 + 130 * hash(i), g = 0.5 + 0.5 * hash(i * 4); c.globalAlpha = 0.72; c.strokeStyle = '#f4faff'; c.lineWidth = 6 + 18 * hash(i * 6); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(g) * l * 0.5 + 20, y + Math.sin(g) * l * 0.5 - 20, x + Math.cos(g) * l, y + Math.sin(g) * l); c.stroke(); }
});
const F_ = Math.floor, CAP = 0.72, earthM = () => IK3.mesh('fkEarth', K => { const at = (i, r) => { const a = i / 64 * PI2, p = Math.max(0.002, r / 30 * CAP); return [Math.sin(p) * Math.cos(a), -Math.cos(p), Math.sin(p) * Math.sin(a)]; }; grid(K, 64, 30, at, '#ffffff', { wrap: true, ol: 0, ctr: [0, 0, 0], uv: (i, r) => { const p = at(i, r), q = 0.5 / Math.sin(CAP); return [0.5 + p[0] * q, 0.5 + p[2] * q, 9]; } }); });
function earth(T, down, a) {                                                                      // the world down there, its edge lit up blue
  if (a <= 0) return; const R = 5200, c = [0, R + down, 0], q = IK3.P(c), d = Math.hypot(...sub(c, IK3.C.eye)), r = IK3.C.f * R / Math.sqrt(Math.max(1, d * d - R * R)); if (q.z < 50) return; const g = ctx.createRadialGradient(q.x, q.y, r * 0.97, q.x, q.y, r * 1.12); g.addColorStop(0, '#d8f2ff'); g.addColorStop(0.3, 'rgba(90,170,255,0.6)'); g.addColorStop(1, 'rgba(60,120,255,0)');
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(q.x, q.y, r * 1.12, 0, PI2); ctx.fill(); ctx.restore(); put(earthM(), c, { s: R, ry: T * 0.015, tex: earthT(), line: 0, al: Math.min(0.999, a) }); IK3.show({ L: [-0.5, -0.7, 0.3], dk: '#3a4a90', w: 0, rim: '#8fd0ff', rimA: 0.9 });
}
// clouds standing round them in a well, going by. go: how far they've moved
function well(n, go, o = {}) {
  const { r0 = 330, r1 = 1300, span = 3200, cols = ['#ffd9b4', '#f0a884', '#b87a90'], s = 1.7, sy = 1, dk = '#8a5a90', seed = 0 } = o;
  for (let i = 0; i < n; i++) { const th = i * 2.4 + seed, u = Math.sqrt(hash(i * 3.3 + seed)), r = lerp(r0, r1, u), p = [Math.cos(th) * r, wrap(hash(i * 5.7 + seed) * span + go, span) - span / 2, Math.sin(th) * r]; if (IK3.P(p).z < 300) continue; put(IK3.cloud(i % 5, cols[Math.min(cols.length - 1, F_(u * cols.length))]), p, { s: s * (0.7 + 0.8 * hash(i * 7.9)), sy, ry: i, line: 0 }); }
  IK3.show({ dk, w: 0, L: [-0.3, -0.5, 0.6] });
}
const rays = (x, y, n, a, T, col, L = 1300) => { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = col; for (let i = 0; i < n; i++) { const g = i / n * PI2 + T, w = 0.035 + 0.05 * hash(i + 3); ctx.globalAlpha = clamp(a * (0.6 + 0.4 * Math.sin(T * 22 + i * 2)), 0, 1); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(g - w) * L, y + Math.sin(g - w) * L); ctx.lineTo(x + Math.cos(g + w) * L, y + Math.sin(g + w) * L); ctx.fill(); } ctx.restore(); };
const streaks = (n, rush, dir, T, col = '255,222,170') => { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { const L = 60 + 520 * rush * (0.4 + hash(i * 1.7)), span = SH + L * 2, y = -OY - L + wrap(hash(i * 9.1) * span + dir * T * (900 + 4200 * rush) * (0.6 + 0.6 * hash(i)), span), x = -OX + hash(i * 6.3) * SW, w = 1.5 + 4 * hash(i * 2) * Math.abs(x / W * 2 - 1); ctx.fillStyle = `rgba(${col},${0.12 + 0.45 * rush * hash(i * 3)})`; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y + L * (dir > 0 ? 0.2 : 0.8)); ctx.lineTo(x + w / 2, y + L); ctx.lineTo(x - w * 0.2, y + L * 0.5); ctx.fill(); } ctx.restore(); };
const bloom = (at, r, a) => { const q = IK3.P(at); if (q.on) FX3.glow(q.x, q.y, r * q.k, r * q.k, '#fff6dc', a); };

const SHOT = {
  // UP: through the clouds, round and round them... to the edge of space, tiny and alone up there... and blazing, brighter and brighter. Then OVER he goes, and down
  wide(f, v, S, T, o) {
    const t = FSUN.t, rise = clamp((T - t.sky) / (t.apex - t.sky), 0, 1), dv = clamp((T - t.jets) / (t.stage - t.jets), 0, 1), diving = T >= t.jets, alt = diving ? 1 - Math.pow(dv, 1.6) : easeInOut(rise), { heat, pulse, mach, boomT } = o, turn = easeInOut(clamp((T - t.flip) / (t.jets - t.flip), 0, 1)), edge = S.name === 'edge', climb = S.name === 'climb';
    const z = diving ? lerp(2.5, 1.95, easeOut(clamp(dv * 4, 0, 1))) : climb ? lerp(1.5, 2.3, rise) : edge ? lerp(0.95, 1.2, S.k) : lerp(2.5, 3.1, clamp((T - 16.11) / 0.78, 0, 1)) * (1 - 0.19 * turn), rot = turn * (Math.PI - 0.16) - 0.1 * (1 - turn) * (1 - rise);
    const yaw = diving ? -0.35 + 0.5 * S.k : climb ? lerp(-0.7, 0.35, easeInOut(S.k)) : edge ? lerp(-0.35, 0.45, S.k) : lerp(0.2, -0.3, S.k), pitch = diving ? -0.24 : climb ? lerp(-0.42, -0.2, S.k) : edge ? 0.2 : lerp(0.12, -0.05, turn), at = [0, diving ? lerp(6, 30, easeOut(clamp(dv * 3, 0, 1))) - 24 : climb ? 6 - 40 * (1 - rise) : 0, 0];
    IK3.shot(at, z, yaw, pitch, 700); skyFill(alt); stars(clamp((alt - 0.25) * 1.5, 0, 1) * (1 - 0.5 * heat), T); earth(T, diving ? lerp(700, 160, dv) : lerp(200, 620, alt), clamp((alt - 0.3) / 0.35, 0, 1));
    const go = diving ? -9000 * dv * dv - 4200 * (T - t.jets) : 5200 * easeOut(rise) + 40 * Math.max(0, T - t.apex); if (alt < 0.86) well(diving ? 34 : 30, go, { r0: 260, sy: diving ? 1.5 + dv : 1 + 0.5 * (1 - rise), cols: heat > 0.5 ? ['#ffe9c0', '#ffc07a', '#c87a70'] : undefined }); 
    const c = IK3.P([0, 8, 0]); FX3.glow(c.x, c.y, 420 + 700 * heat * heat + 200 * pulse, 420 + 700 * heat * heat + 200 * pulse, '#ff8a2a', 0.35 + 0.45 * heat); if (heat > 0.25 && !diving) rays(c.x, c.y, 14, (heat - 0.25) * 0.24 + 0.18 * pulse, T * 0.22, '#ffdc8c', 500 + 700 * heat);
    const rush = diving ? 0.35 + 0.065 * mach : 0.5 * (1 - rise); if (rush > 0.02) streaks(Math.round(24 + 70 * rush), rush, diving ? -1 : 1, T);
    // (the way he's pointing: his jets come off the other end)
    const dir = [-Math.sin(rot), Math.cos(rot), 0], r = (62 + 70 * heat + 26 * pulse) * (climb ? 0.95 : 0.72), pt = k => [dir[0] * k, dir[1] * k, 0], jl = (diving ? 300 + 62 * mach : T < t.apex ? lerp(420, 150, rise) : 90 + 80 * heat) / z * 1.35, jw = (diving ? 64 + 8 * mach : 44 + 14 * heat) / z * 1.15, jp = heat > 0.92 ? 0.45 : 0;
    if (diving) for (const q of [-1, 1]) { const p = pt(8); jet(p[0] + q * 22, p[1], -14, [dir[0] + q * 0.13, dir[1], -0.1], jl * 0.8, jw * 0.6, 0.8, jp, T + q, { n: 7 }); }
    jet(...pt(66), [dir[0], dir[1], -0.05], jl, jw, diving ? 1.1 : Math.max(0.45, heat), jp, T, { n: 16 }); sunRound(-1, [0, 8, -14], r * 1.25, heat * 0.95, T, diving ? 0 : 0.15); flush(T);
    pair(f, v, [0, 0, 0], 1, rot, { shake: 0.3 + heat }); sunRound(1, [0, 14, 10], r * 1.15, heat * 0.9, T + 5, diving ? -0.8 : 0.5, { al: 0.85 });
    if (diving) for (let i = 0; i < 4; i++) { const q = 1 + i * 0.24 + 0.03 * Math.sin(T * 40 + i); fx(SHELL, -dir[0] * (66 + 9 * i), -dir[1] * (66 + 9 * i), 0, 50 * q, dir[0] * 105 * q, dir[1] * 105 * q, 0, i, 0.85 - 0.2 * i, (0.5 - i * 0.1) * clamp(mach / 4, 0.35, 1), 0, 0, 1.4); }   // (the air itself catching fire in front of them)
    flush(T); if (diving && boomT < 0.5) for (let i = 0; i < 2; i++) { const q = clamp(boomT / 0.5 - i * 0.12, 0, 1); IK3.ring(pt(-20 + 260 * q), 40 + 330 * easeOut(q), 18 * (1 - q) + 2, i ? '#ffd9a0' : '#ffffff', (1 - q) * 0.95); }   // a SONIC BOOM at each Mach number
    if (heat > 0.5) bloom([0, 8, 0], r * 1.3, (heat - 0.5) * 0.7 * (diving ? 0.5 : 1));
  },
  // FROM BELOW: they're already tiny, way up there - and his jet comes roaring down past the camera
  low(f, v, S, T) {
    const y = lerp(-330, -760, easeOut(S.k)); IK3.cam([150, 520, 430], [10, y * 0.62, 0], 660); const c = IK3.P([0, y, 0]), g = ctx.createRadialGradient(c.x, c.y, 20, c.x, c.y, 900); g.addColorStop(0, '#ffe2a0'); g.addColorStop(0.18, '#c05a5c'); g.addColorStop(0.5, '#3d2f72'); g.addColorStop(1, '#0a0c26'); fill(g);
    for (let l = 0; l < 4; l++) { const u = wrap(l / 4 + T * 0.55, 1), Y = lerp(-1500, 420, u); for (let i = 0; i < 9; i++) { const th = i / 9 * PI2 + l, p = [Math.cos(th) * (330 + 60 * hash(i + l)), Y, Math.sin(th) * (330 + 60 * hash(i))]; if (IK3.P(p).z > 240) put(IK3.cloud((i + l) % 5, ['#ffd9b0', '#e8a088', '#b87898'][l % 3]), p, { s: 1.3 * Math.min(1, (1 - u) * 5) * Math.min(1, u * 6), ry: i, line: 0 }); } } IK3.show({ dk: '#6a4a90', w: 0, L: [0.1, -0.9, 0.3] });   // (the hole they've punched in the clouds)
    for (let i = 0; i < 9; i++) { const u = i / 8; gl_(-40 * u, lerp(y + 80, 520, u), 260 * u, 90 + 190 * u, '#ff7a1a', 0.6); }
    fx(TUBE, 0, y + 74, 0, 24, -40, 640 - y, 230, 2, 0.02, 1, 0.12, 0, 0.7, 4.4, 1100); fx(TUBE, 0, y + 74, 14, 18, -20, 640 - y, 300, 5, 0.5, 1, 0, 0, 0.8, 3.3, 1100); for (const [w, h] of [[60, 0.35], [105, 0.2]]) fx(SHELL, 0, y + 60, 0, w * 3.2, -40, 1300, 230, 1, h, 0.75, 0, 0, 1.2);
    for (let i = 0; i < 60; i++) { const u = (hash(i * 2.3) + T * (1.1 + hash(i))) % 1, th = i * 2.4 + T * 4, R = 20 + 170 * u, l = 60 + 190 * u; fx(FLAME, Math.cos(th) * R - 38 * u, lerp(y + 80, 560, u), Math.sin(th) * R + 230 * u, 5 + 13 * u, Math.cos(th) * l * 0.25, l * 1.5, l * 0.45, i, 0.22 - 0.2 * hash(i), 1, u * 0.4); }
    sunRound(-1, [0, y + 8, -10], 78, 0.5, T, 0.1); flush(T); pair(f, v, [0, y, 0], 1, -0.05, { squash: 0.9 }); sunRound(1, [0, y + 14, 10], 74, 0.45, T, 0.3); flush(T); IK3.motes(50, '#ffd23f', 0.9, 5, [30, 900, 60], [700, 1200, 700], 6, [0, 0, 120]);
  },
  // SPLIT PANELS, like a comic page: him, blazing - and them, with nowhere to go. The gutter between them is on fire
  panels(f, v, S, T) {
    const k = S.k, slide = 1 - easeOut(clamp(k / 0.14, 0, 1)), top = W / 2 + 150, bot = W / 2 - 150; fill('#120302');
    const half = (left, draw) => { ctx.save(); ctx.translate((left ? -1 : 1) * slide * 900, 0); ctx.beginPath(); const e = left ? -OX - 60 : W + OX + 60; ctx.moveTo(e, -OY - 60); ctx.lineTo(top, -OY - 60); ctx.lineTo(bot, H + OY + 60); ctx.lineTo(e, H + OY + 60); ctx.closePath(); ctx.clip(); draw(); ctx.restore(); };
    const close = (p, ps, yaw, hx, hy, z) => { const g = figureOf(p), th = IK3.turn(yaw), face = Math.cos(th) >= 0 ? 1 : -1, h = onePunchBody({ x: 0, y: 0, face, look: g.look, sizeMul: 1 / ((g.look && g.look.scale) || 1) }, ps).head; ctx.save(); ctx.translate(hx, hy); ctx.scale(z, z); one(p, -h.x, -h.y, yaw, ps, 1); ctx.restore(); }, X = x => x - W / 2, Y = y => y - H / 2;
    half(true, () => {
      const g = ctx.createRadialGradient(330, 400, 30, 330, 400, 780); g.addColorStop(0, '#fff6c8'); g.addColorStop(0.35, '#ffb02e'); g.addColorStop(1, '#a8200a'); fill(g); IK3.cam([X(300) + 60 * k, 0, 700], [X(300) + 60 * k, 0, 0], 700); const s = X(300) + 60 * k - 0; IK3.cam([0, 0, 700], [0, 0, 0], 700);
      for (let l = 0; l < 2; l++) tongues(15, (i, u) => { const L = (420 + 280 * hash(i + l * 9) + 140 * k) * (1.15 - 0.2 * l) * (0.85 + 0.15 * Math.sin(T * 9 + i * 2)); fx(FLAME, -760 + 900 * u, 430, -260 + 130 * l, 74 + 30 * hash(i * 3), 60, -L, 0, i * 2.1 + l, 0.02 + 0.12 * l, 1, 0, 0, 0, 0, 0, 0.05); }); flush(T);
      close(f, pose({ lean: 0.12 + Math.sin(T * 50) * 0.008, armA: [-0.7 + 0.05 * Math.sin(T * 6), -0.5], armB: [-1.0, -0.4] }), 0.62 - 0.12 * k, 340 + 26 * k, 330, 8 + 1.1 * k);
      tongues(11, (i, u) => { const L = 190 + 170 * hash(i + 9) + 50 * Math.sin(T * 11 + i); fx(FLAME, -720 + 830 * u, 400, 110, 34 + 18 * hash(i), 30, -L, 0, i * 3.7, 0.16, 0.92); }); flush(T); IK3.motes(26, '#fff0a0', 0.9, 2, [60, -420, 0], [900, 800, 400], 5, [-300, 0, 150]);
    });
    half(false, () => {
      const g = ctx.createRadialGradient(960, 330, 40, 960, 330, 720); g.addColorStop(0, '#e2541c'); g.addColorStop(0.5, '#6a1408'); g.addColorStop(1, '#160302'); fill(g); IK3.cam([0, 0, 700], [0, 0, 0], 700);
      tongues(13, (i, u) => { const L = 260 + 300 * hash(i + 4) + 160 * k; fx(FLAME, -120 + 860 * u, 440, -260, 60 + 26 * hash(i), -70, -L, 0, i * 2.6, -0.2, 1); }); flush(T);
      close(v, pose({ lean: -0.3 + Math.sin(T * 34) * 0.03, armA: [2.3 + Math.sin(T * 21) * 0.2, -0.6], armB: [1.6 + Math.sin(T * 17) * 0.2, -1] }), Math.PI - 0.62, 950 - 22 * k, 345, 7.2 + 0.8 * k);
      tongues(13, (i, u) => { const L = (140 + 200 * hash(i + 3)) * (0.7 + 0.9 * k) + 40 * Math.sin(T * 12 + i); fx(FLAME, -130 + 850 * u, 400, 110, 32 + 16 * hash(i), -34, -L, 0, i * 2.6, 0.02, 0.92); }); flush(T); IK3.motes(26, '#ff9a30', 0.9, 6, [-60, -420, 0], [900, 800, 400], 5, [320, 0, 150]);
    });
    if (slide > 0.98) return; IK3.cam([0, 0, 700], [0, 0, 0], 700); const dx = bot - top, dy = H + 2 * OY + 120, L = Math.hypot(dx, dy), nx = dy / L, ny = -dx / L;                                   // (the gutter: burning)
    ctx.save(); ctx.globalAlpha = 1 - slide; ctx.strokeStyle = '#0b0201'; ctx.lineWidth = 34; ctx.beginPath(); ctx.moveTo(top, -OY - 60); ctx.lineTo(bot, H + OY + 60); ctx.stroke(); ctx.restore();
    fx(TUBE, X(bot), Y(H + OY + 60), 20, 8, -dx, -dy, 0, 3, 0.4, 1 - slide, 0, 0, 1, 1, 50); for (let i = 0; i < 44; i++) { const u = (hash(i * 3.1) + T * 0.9) % 1, s = i % 2 ? 1 : -1, l = 40 + 50 * hash(i * 7); fx(FLAME, X(bot - dx * u) + nx * s * 5, Y(H + OY + 60 - dy * u) + ny * s * 5, 24, 8 + 5 * hash(i), nx * s * l * 0.45 - dx / L * l, ny * s * l * 0.45 - dy / L * l, 0, i, 0.12, 1 - slide, 0.1); } flush(T);
  },
  // BLACK against a SUN that fills the sky - and it's him
  sil(f, v, S, T, o) {
    const k = S.k, r = lerp(190, 300, easeOut(k)) + 46 * o.pulse; IK3.cam([90 * Math.sin(T * 0.8), 20, 640], [0, 0, 0], 640); const g = ctx.createRadialGradient(W / 2, H / 2, r * 0.5, W / 2, H / 2, 900); g.addColorStop(0, '#fffbe2'); g.addColorStop(0.32, '#ffc13a'); g.addColorStop(0.62, '#e8480e'); g.addColorStop(1, '#4a0a04'); fill(g);
    rays(W / 2, H / 2, 22, 0.42 + 0.3 * o.pulse, -T * 0.35, '#fff2b4'); const R = r * 0.96;
    for (let l = 0; l < 3; l++) tongues([46, 38, 30][l], (i, u, N) => { const th = i / N * PI2 + T * (0.2 - 0.14 * l), life = (hash(i * 4.1 + l) + T * (0.7 + 0.6 * hash(i))) % 1, b = Math.sin(life * Math.PI), L = (60 + 150 * hash(i * 1.7 + l) + 90 * o.pulse) * (0.4 + 0.8 * b); fx(FLAME, Math.cos(th) * R * 0.9, Math.sin(th) * R * 0.9, -90 + 45 * l, 20 + 15 * hash(i * 2 + l), Math.cos(th + 0.25) * L, Math.sin(th + 0.25) * L, 0, i * 1.7 + l * 3, 0.02 + 0.12 * l, 1, 0); });
    fx(BALL, 0, 0, -r * 0.6, R, 0, 0, 0, 2, 0.55, 1, 0, 0, 0.12); flush(T); FX3.glow(W / 2, H / 2, r * 1.5, r * 1.5, '#fffdf0', 0.8); pair(f, v, [0, 0, 60], lerp(1.9, 2.3, k), Math.sin(T * 2) * 0.04, { tint: '#1c0502' });
  },
  // FROM THE GROUND, looking straight up: they're coming right at you
  head(f, v, S, T, o) {
    const k = S.k, z = lerp(0.5, 3.3, Math.pow(k, 1.9)), d = 640 / z, at = [(hash(F_(T * 50)) - 0.5) * 8 / z, -10 / z, -d], r = (70 + 300 * Math.pow(k, 1.6)) / z; IK3.cam([0, 0, 0], [0, 0, -100], 640); const c = IK3.P(at), g = ctx.createRadialGradient(c.x, c.y, 10, c.x, c.y, 900); g.addColorStop(0, '#fff8d8'); g.addColorStop(0.2, '#ffa02e'); g.addColorStop(0.5, '#5c2140'); g.addColorStop(1, '#0b0820'); fill(g);
    for (let l = 0; l < 7; l++) { const u = wrap(l / 7 + T * 1.3, 1), Z = -lerp(4600, 260, u); for (let i = 0; i < 10; i++) { const th = i / 10 * PI2 + l * 1.3, R = 430 + 130 * hash(i + l * 3); put(IK3.cloud((i + l) % 5, ['#ffdcb4', '#e89a80', '#8a5a86'][l % 3]), [Math.cos(th) * R, Math.sin(th) * R * 0.85, Z], { s: 1.7 * Math.min(1, u * 5), rz: th, line: 0 }); } } IK3.show({ dk: '#6a3a70', w: 0, L: [0, 0, -1] });   // (cloud after cloud blown open)
    IK3.rush(90, '#ffe0a0', 0.75, 7, 5200, 500, 420, 6); sunRound(-1, [at[0], at[1], at[2] - r * 0.4], r * 1.5, 1.0, T, 0, { n: 1.2 }); flush(T); if (o.boomT < 0.4) { const q = o.boomT / 0.4; FX3.ring3(c.x, c.y, (r * c.k) + 800 * easeOut(q), (r * c.k + 800 * easeOut(q)) * 0.98, 0, 26 * (1 - q) + 3, '#ffffff', 1 - q); }
    pair(f, v, at, 1, Math.PI + Math.sin(T * 7) * 0.07, { shake: 1, yaw: Math.PI / 2 }); sunRound(1, at, r * 1.4, 0.95, T + 3, 0, { al: 0.8 }); for (let i = 0; i < 3; i++) fx(SHELL, at[0], at[1], at[2] + 95 + i * 14, r * (0.9 + 0.3 * i), 0, 0, -150, i, 0.8 - 0.2 * i, 0.5, 0, 0.2, 1.4); flush(T);
  },
  // HIS JETS, wide open
  jets(f, v, S, T) {
    const k = S.k, jx = (hash(F_(T * 60)) - 0.5) * 14, fy = H / 2 - 215 + 34 * k, g = ctx.createLinearGradient(0, -OY, 0, H + OY); g.addColorStop(0, '#1a4fb0'); g.addColorStop(0.4, '#50245a'); g.addColorStop(1, '#210806'); fill(g); IK3.cam([60 - 120 * k, 30, 760], [0, 0, 0], 760);
    well(26, -5200 * T, { r0: 700, r1: 2300, span: 3600, sy: 2.4, cols: ['#ffb48a', '#8a5a9a', '#4a4a9a'], dk: '#38306a' }); streaks(70, 0.9, -1, T, '200,220,255');
    for (const q of [-1, 1]) { jet(jx + q * 122, fy - 8, -30, [q * 0.17, -1, -0.28], 900 + 160 * k, 118 + 30 * k, 1.5, 0.85, T + q, { n: 20 }); gl_(jx + q * 130, fy, 0, 260, '#9fd8ff', 0.7); } flush(T);
    ctx.save(); const c = IK3.P([jx, fy, 0]); ctx.translate(c.x, c.y); ctx.rotate(Math.PI); ctx.scale(8, 8); one(f, 0, -3, f.action.side > 0 ? 0.9 : Math.PI - 0.9, { ...FS_P.lift, legA: [0.42, 0.06], legB: [-0.42, -0.06] }, (f.look && f.look.scale) || 1); ctx.restore();   // (head down: his boots at the top of it, fire pouring out of them)
    for (const q of [-1, 1]) for (let i = 0; i < 9; i++) { const th = i / 9 * PI2 + T * 4, l = 110 + 90 * hash(i + F_(T * 14)); fx(FLAME, jx + q * 126 + Math.cos(th) * 46, fy - 34 + Math.sin(th) * 12, 60 + Math.sin(th) * 40, 9 + 5 * hash(i), Math.cos(th) * 40 + q * 14, -l, 0, i * 2 + q, 0.25, 0.85, 0.1, 0.8); } flush(T); FX3.glow(c.x, c.y - 30, 420, 260, '#9fd8ff', 0.5);
  },
  // ...and there's nothing left but FIRE: the two of them going down in the middle of it, whiter and whiter
  inferno(f, v, S, T) {
    const k = S.k, jx = (hash(F_(T * 60)) - 0.5) * 20, jy = (hash(F_(T * 60) + 3) - 0.5) * 20, g = ctx.createRadialGradient(W / 2, H / 2 + 30, 30, W / 2, H / 2 + 30, 850); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, fsMix('#ffd25a', '#fff6d0', k)); g.addColorStop(1, fsMix('#d8320a', '#ffb63a', k)); fill(g); IK3.cam([jx + 50 * Math.sin(T * 2), jy, 700], [0, 0, 0], 700);
    const up = (n, z, sd, big, ht, al) => tongues(n, i => { const span = 2100, q = wrap(hash(i * 3 + sd) * span + T * (2500 + 900 * hash(i + sd)), span), x = (hash(i * 5.3 + sd) - 0.5) * 1700, L = (560 + 520 * hash(i + sd)) * big; if (z > 0 && Math.abs(x) < 330) return; fx(FLAME, x, 900 - q, z + 60 * hash(i), (38 + 32 * hash(i * 2 + sd)) * big, Math.sin(T * 6 + i) * 30, -L, 0, i * 1.7 + sd, ht + 0.25 * k + (1 - Math.min(1, Math.abs(x) / 700)) * 0.28, al, 0.08); });
    up(52, -620, 1, 1.5, -0.1, 1); up(44, -380, 7, 1.1, 0.02, 1); jet(0, -110, -120, [0, -1, -0.1], 900, 230, 1.1, 0.12, T, { n: 20 }); sunRound(-1, [0, 30, -110], 250 + 80 * k, 0.8, T, 0.7); flush(T); FX3.glow(W / 2, H / 2 + 30, 460, 420, '#fffdf0', 0.5 + 0.4 * k);
    pair(f, v, [0, 24, 0], 2.3, Math.PI, { tint: fsMix('#3a0a02', '#ffd9a0', Math.pow(k, 3)) }); sunRound(1, [0, 40, 40], 230, 0.7, T, 0.5, { al: 0.85 }); up(20, 150, 13, 0.8, 0.02, 0.92); flush(T); fill('#ffffff', 0.55 * k * k);
  },
};
function skyScene(f) {
  const a = f.action, T = a.songT, t = FSUN.t, v = a.victim, S = fsShot(T), heat = clamp((T - t.sky) / (t.jets - t.sky), 0, 1); let pulse = 0; for (const q of FSUN.pulses) if (T >= q) pulse = Math.max(pulse, Math.exp(-(T - q) * 4));
  let mach = 0; FSUN.mach.forEach((q, i) => { if (T >= q) mach = i + 1; }); const boomT = mach ? T - FSUN.mach[mach - 1] : 9, jf = F_(T * 60), j = mach * 0.9, diving = T >= t.jets, jit = SHOT[S.name] ? 0 : (diving ? 2 + 1.1 * mach : 1 + 5 * heat * heat) + 10 * pulse;
  ctx.save(); ctx.beginPath(); ctx.rect(-OX, -OY, SW, SH); ctx.clip(); ctx.translate((hash(jf) - 0.5) * jit, (hash(jf + 7) - 0.5) * jit); (SHOT[S.name] || SHOT.wide)(f, v, S, T, { heat, pulse, mach, boomT }); ctx.restore();
  // letterbox, the MACH counter, and the flashes: in, out, and on every cut
  const c = ctx, bar = 58; c.save(); c.fillStyle = '#000'; c.fillRect(-OX, -OY, SW, bar + OY); c.fillRect(-OX, H - bar, SW, bar + OY);
  if (mach) { const size = Math.round((32 + 2.4 * mach) * (1 + 0.28 * Math.exp(-boomT * 9))), mx = W / 2 + 350 + (hash(jf) - 0.5) * j, my = 175 + (hash(jf + 5) - 0.5) * j; for (let i = 6; i > 0; i--) text('MACH ' + mach, mx + i * 1.1, my + i * 1.2, size, i > 4 ? '#120302' : '#6a1606', 'center'); text('MACH ' + mach, mx, my, size, mach === 10 ? (F_(T * 16) % 2 ? '#ffffff' : '#ff3a1a') : fsMix('#ffe066', '#ff7a2a', mach / 10), 'center'); }
  c.restore(); fill('#ffffff', Math.max(clamp(1 - (T - t.sky) / 0.4, 0, 1), clamp((T - (t.stage - 0.22)) / 0.22, 0, 1), S.i ? 0.75 * clamp(1 - (T - S.at) / 0.12, 0, 1) : 0, 0.3 * pulse * heat));
}
const screen = (flat, draw) => function (f) {
  if (!ok()) return flat(f); const c0 = ctx, t0 = time; let good = true; ctx = sctx; ctx.save(); wipe(); try { time = f.action.songT || 0; draw(f); } catch (e) { fail(e); good = false; } finally { ctx.restore(); ctx = c0; time = t0; wipe(); } if (!good) flat(f);
};
drawFallingSunSky = screen(drawFallingSunSky, f => { if (f.action.victim) skyScene(f); });

// ================ AMATERASU: THE EYE ================
const EY = -10, EW = 300, lidU = (x, o) => { const s = clamp(x / EW, -1, 1); return EY - 5 * s + (1 - s * s) * lerp(35, -78, o); }, lidD = (x, o) => { const s = clamp(x / EW, -1, 1); return EY - 5 * s + (1 - s * s) * lerp(37, 62, o); };
const skinZ = (x, y) => -x * x / 4200 - Math.max(0, y - 120) * 0.05 + 96 * Math.exp(-((x / 330) ** 2) - ((y - EY) / 150) ** 2) + 46 * Math.exp(-((x / 420) ** 2) - ((y + 150) / 46) ** 2) + 34 * Math.exp(-(((x - 120) / 340) ** 2) - ((y - 250) / 100) ** 2);
const skinC = (x, y) => { const k = clamp((Math.hypot(x, y - 260) - 60) / 700, 0, 1), m = (a, b, u) => { const p = d3Col(a), q = d3Col(b); return '#' + p.map((v, i) => Math.round((v + (q[i] - v) * u) * 255).toString(16).padStart(2, '0')).join(''); }; const gx = (skinZ(x + 6, y) - skinZ(x - 6, y)) / 12, gy = (skinZ(x, y + 6) - skinZ(x, y - 6)) / 12, l = 1 / Math.hypot(gx, gy, 1), s = clamp(0.5 + 0.62 * (0.25 * gx - 0.42 * gy) * l + 0.42 * (l - 0.94), 0, 1), c = k < 0.55 ? m('#f8cda2', '#e8b28a', k / 0.55) : m('#e8b28a', '#6a3e2a', (k - 0.55) / 0.45); return s < 0.5 ? m(c, '#8a4a34', (0.5 - s) * 1.5) : m(c, '#ffe6c0', (s - 0.5) * 1.1); };   // (lit from below by his own fire, shaded by the shape of the face)
const faceM = o => IK3.dyn('fkFace', K => {
  const C = 56, X = i => (i / C - 0.5) * 1560, crease = (x, y, e) => -13 * Math.exp(-(((y - e + 34) / 7) ** 2)) * clamp(1.2 - Math.abs(x) / 330, 0, 1);
  grid(K, C, 26, (i, r) => { const x = X(i), e = lidU(x, o), y = lerp(e, -430, Math.pow(r / 26, 1.9)); return [x, y, skinZ(x, y) + crease(x, y, e) + (r ? 0 : -8 * clamp(1.05 - (x / EW) ** 2, 0, 1))]; }, (i, r) => skinC(X(i), lerp(lidU(X(i), o), -430, Math.pow(r / 26, 1.9))), { ol: 0, mode: 1, ctr: [0, 0, -900] });
  grid(K, C, 20, (i, r) => { const x = X(i), e = lidD(x, o), y = lerp(e, 430, Math.pow(r / 20, 1.7)); return [x, y, skinZ(x, y) + (r ? 0 : -8 * clamp(1.05 - (x / EW) ** 2, 0, 1))]; }, (i, r) => skinC(X(i), lerp(lidD(X(i), o), 430, Math.pow(r / 20, 1.7))), { ol: 0, mode: 1, ctr: [0, 0, -900] });
  const line = (fn, w, col) => tube(K, u => { const x = lerp(-EW - 6, EW + 6, u), y = fn(x, o); return [x, y, skinZ(x, y) + 3]; }, u => w * (0.35 + 0.65 * Math.sin(Math.PI * clamp(u, 0.02, 0.98))), col, { C: 8, R: 30, line: 1 }); line(lidU, 9, '#1b120c'); if (o > 0.05) line(lidD, 5, '#7a2a1c');
  for (let i = 0; i < 9; i++) { const x = -0.84 * EW + i * 0.21 * EW, y = lidU(x, o), z = skinZ(x, y), d = lerp(1, -0.9, o), l = 34 + 10 * hash(i); tube(K, [[x, y, z + 4], [x - 6 + x * 0.03, y + l * 0.5 * d, z + 26], [x - 14 + x * 0.09, y + l * d, z + 30]], u => 4.2 * (1 - u) + 0.5, '#140c08', { C: 6, R: 7, line: 1 }); }
});
const browM = () => IK3.mesh('fkBrow', K => { tube(K, u => { const x = lerp(-345, 350, u), y = -122 - 46 * Math.sin(u * Math.PI) + 26 * u; return [x, y, skinZ(x, y) + 10]; }, u => 17 * Math.pow(Math.sin(Math.PI * clamp(0.1 + u * 0.88, 0, 1)), 0.6) + 1, '#2a1a0e', { C: 9, R: 30, line: 1, flat: 0.6 });
  for (let i = 0; i < 18; i++) { const u = 0.05 + i * 0.052, x = lerp(-345, 350, u), y = -122 - 46 * Math.sin(u * Math.PI) + 26 * u, z = skinZ(x, y) + 20; tube(K, [[x, y + 9, z], [x + 20, y - 7, z + 6], [x + 44, y - 17, z]], v => 5.5 * (1 - v) + 0.4, i % 3 ? '#3a2412' : '#22140a', { C: 5, R: 7, line: 1 }); } });
const hairM = () => IK3.mesh('fkFringe', K => { tube(K, [[-900, -372, 110], [0, -362, 150], [900, -372, 110]], () => 100, '#1a1208', { C: 12, R: 12, flat: 0.5 }); for (let l = 0; l < 2; l++) for (let i = 0; i < 13; i++) { const x = -780 + i * 130 + l * 62, L = 165 + 100 * hash(i * 3 + l) - 40 * l; tube(K, [[x, -470, 120 + 50 * l], [x + 30, -400, 190 + 50 * l], [x + 46 + 40 * hash(i), -390 + L * 0.7, 180 + 40 * l], [x + 20 + 70 * hash(i + 4), -385 + L, 150 + 40 * l]], u => 78 * Math.pow(1 - u, 0.75) + 1, l ? '#3a1408' : '#1a1208', { C: 9, R: 14, flat: 0.55 }); } });
const eyeT = () => IK3.tex('fkEye', 1024, 1024, c => {
  c.fillStyle = '#f4ece0'; c.fillRect(0, 0, 1024, 1024); c.translate(512, 512); const s = c.createRadialGradient(0, 0, 200, 0, 0, 480); s.addColorStop(0, 'rgba(140,40,30,0)'); s.addColorStop(1, 'rgba(140,40,30,0.55)'); c.fillStyle = s; c.fillRect(-512, -512, 1024, 1024);
  c.strokeStyle = 'rgba(190,30,20,0.55)'; c.lineCap = 'round'; for (let i = 0; i < 26; i++) { let a = (i % 2 ? 0 : Math.PI) + (hash(i) - 0.5) * 1.1, r = 480, x = Math.cos(a) * r, y = Math.sin(a) * r; c.lineWidth = 2 + 3 * hash(i * 2); c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 6; k++) { r -= 26 + 20 * hash(i + k); a += (hash(i * 7 + k) - 0.5) * 0.12; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.stroke(); }
  const R = 186, g = c.createRadialGradient(0, 0, 15, 0, 0, R); g.addColorStop(0, '#ff3b1a'); g.addColorStop(0.7, '#b0100a'); g.addColorStop(1, '#3a0000'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, PI2); c.fill(); c.strokeStyle = 'rgba(255,120,60,0.35)'; c.lineWidth = 3; for (let i = 0; i < 60; i++) { const a = i / 60 * PI2; c.beginPath(); c.moveTo(Math.cos(a) * 70, Math.sin(a) * 70); c.lineTo(Math.cos(a) * (120 + 50 * hash(i)), Math.sin(a) * (120 + 50 * hash(i))); c.stroke(); } c.strokeStyle = '#1a0202'; c.lineWidth = 13; c.beginPath(); c.arc(0, 0, R, 0, PI2); c.stroke();
});
const eyeM = () => IK3.mesh('fkEyeball', K => { const at = (i, r) => { const a = (i / 36 - 0.5) * Math.PI, e = (0.5 - r / 28) * Math.PI; return [Math.sin(a) * Math.cos(e), -Math.sin(e), Math.cos(a) * Math.cos(e)]; }; grid(K, 36, 28, at, '#ffffff', { ol: 0, ctr: [0, 0, 0], uv: (i, r) => { const p = at(i, r); return [0.5 + 0.5 * p[0], 0.5 + 0.5 * p[1], 9]; } }); });
const tearsM = (k, o) => IK3.dyn('fkTears', K => { for (const [ox, len, w] of [[-150, 80, 11], [110, 240, 15]]) { const L = len * Math.min(1, k * (ox > 0 ? 1 : 1.4)), y0 = lidD(ox, o) - 4, at = u => { const y = y0 + L * u, x = ox + 5 * Math.sin(y * 0.03); return [x, y, skinZ(x, y) + 4]; }; if (L < 4) continue; tube(K, at, u => w * (0.5 + 0.16 * Math.sin(u * 9) + 0.42 * Math.pow(u, 5)), '#8c0d0d', { C: 12, R: 22, mode: 3, flat: 0.8, round: true }); tube(K, u => { const p = at(0.08 + 0.8 * u); return [p[0] - w * 0.2, p[1], p[2] + w * 0.38]; }, () => w * 0.09, '#ff8a7a', { C: 5, R: 14, mode: 1, ol: 0 }); } });
function theEye(f) {
  const a = f.action, T = a.songT || 0, z = 1 + 0.07 * clamp(T / AMA.open, 0, 1), op = clamp((T - AMA.open) / 0.1, 0, 1), jolt = op > 0 ? Math.max(0, 1 - (T - AMA.open) * 5) * 9 : 0; fill('#070707'); IK3.cam([lerp(-46, 30, clamp(T / 4, 0, 1)) + jolt * Math.sin(T * 90), 14, 900 / z], [0, 0, 0], 900);
  const e = EY + 2; if (op > 0) { put(eyeM(), [0, e, -252], { s: 330, tex: eyeT(), line: 0 }); IK3.show({ L: [-0.2, 0.15, 1], dk: '#c89a90', w: 0 });
    const q = (x, y) => IK3.P([x, y, skinZ(x, y)]); ctx.save(); ctx.beginPath(); for (let i = 0; i <= 24; i++) { const x = lerp(-EW, EW, i / 24), p = q(x, lidU(x, op)); ctx.lineTo(p.x, p.y); } for (let i = 24; i >= 0; i--) { const x = lerp(-EW, EW, i / 24), p = q(x, lidD(x, op)); ctx.lineTo(p.x, p.y); } ctx.clip();
    for (let k = 0; k < 3; k++) { const an = T * 2.2 + k * PI2 / 3; for (let j = 0; j < 3; j++) { const b = an + 1.2 + (j - 1) * 0.34; fx(FLAME, Math.cos(an) * 24, e + Math.sin(an) * 24, 84 + j, 23 - 5 * Math.abs(j - 1), Math.cos(b) * (112 - 26 * Math.abs(j - 1)), Math.sin(b) * (112 - 26 * Math.abs(j - 1)), 0, k * 4.1 + j, -0.35, 1, 0, 2); } } flush(T); { const p = IK3.P([0, e, 90]); ctx.fillStyle = '#000'; ctx.beginPath(); for (let i = 0; i <= 40; i++) { const g = i / 40 * PI2, r = (38 + 2.5 * Math.sin(g * 5 + T * 14) + 2 * Math.sin(g * 9 - T * 19)) * p.k; ctx.lineTo(p.x + Math.cos(g) * r, p.y + Math.sin(g) * r); } ctx.fill(); }   // its black heart: three black flames whirling round a black core
    { const s = ctx.createLinearGradient(0, H / 2 - 95, 0, H / 2 - 20); s.addColorStop(0, 'rgba(20,0,0,0.75)'); s.addColorStop(1, 'rgba(20,0,0,0)'); ctx.fillStyle = s; ctx.fillRect(0, 0, W, H); FX3.glow(W / 2 - 46, H / 2 - 44, 26, 16, '#ffffff', 1); } ctx.restore(); }
  put(faceM(op), [0, 0, 0], {}); put(browM(), [0, 0, 0], { rz: 0.035 * op, tint: undefined }); const tk = clamp((T - AMA.tear) / 1.6, 0, 1); if (tk > 0) put(tearsM(tk, op), [0, 0, 0], { line: 0.6 }); put(hairM(), [0, 66, 0], {});
  IK3.show({ L: [-0.25, 0.42, 0.85], dk: '#a87070', w: 2.2, ink: '#2a120a' }); FX3.glow(W / 2, H + 30, 760, 300, '#ff7a1a', 0.2 + 0.07 * Math.sin(T * 13)); if (op > 0) FX3.glow(W / 2, H / 2, 420, 200, '#ff2a10', 0.35);
  tongues(13, (i, u) => { const L = 120 + 90 * hash(i) + 30 * Math.sin(T * 10 + i * 2); fx(FLAME, -720 + 1440 * u, 322, 120, 26 + 12 * hash(i * 3), 12 * Math.sin(T * 5 + i), -L * (0.45 + 0.75 * Math.abs(u * 2 - 1)), 0, i * 2.2, 0.05, 0.94); }); flush(T); IK3.motes(34, '#ffb04a', 0.9, 3, [14, -110, 0], [1400, 760, 420], 5, [0, 0, 260]);   // (his own fire, lighting him from below)
  if (T > AMA.open + 0.1) { const k = clamp((T - AMA.open - 0.1) / (AMA.fire - AMA.open - 0.15), 0, 1), R = 40 + easeOut(k) * Math.hypot(SW, SH), y = H / 2 - 8; IK3.cam([0, 0, 900], [0, 0, 0], 900); const N = 30; if (R < 900) for (let l = 0; l < 2; l++) for (let i = 0; i < N; i++) { const th = i / N * PI2 + T * (l ? 3 : -2) + l, L = R * (0.3 + 0.35 * hash(i * 3 + l)); fx(FLAME, Math.cos(th) * R * 0.86, -8 + Math.sin(th) * R * 0.86, 40 - 20 * l, R * 0.12, Math.cos(th + 0.5) * L, Math.sin(th + 0.5) * L, 0, i * 1.7 + l, -0.35, 1, 0, 2); } flush(T); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(W / 2, y, R, 0, PI2); ctx.fill(); }   // ...and it SWALLOWS THE SCREEN, burning at the edge
  ctx.fillStyle = '#000'; ctx.fillRect(-OX, -OY, SW, OY + 70); ctx.fillRect(-OX, H - 70, SW, OY + 70);
}
drawAmaCut = screen(drawAmaCut, theEye);

// ================ GETTING READY (a piece at a time, as a match with him in it starts: nothing to wait for later) ================
const pic = document.createElement('canvas'), parts = [() => { const c0 = ctx, m = sctx.getTransform(); pic.width = 512; pic.height = 288; ctx = pic.getContext('2d'); ctx.save(); try { ctx.setTransform(m); wipe(); IK3.cam([0, 0, 900], [0, 0, 0], 900); for (let k = 0; k < 7; k++) fx(k, k * 60 - 150, 0, 0, 20, 0, -60, 0, 1, 0, 1, 0, 0, 1, 1, 1); flush(0); } finally { ctx.restore(); ctx = c0; wipe(); } return null; },
  ...FK3.parts, () => (earthT(), earthM()), browM, hairM, () => (eyeT(), eyeM()), ...['#ffd9b4', '#f0a884', '#b87a90', '#ffe9c0', '#ffc07a', '#c87a70', '#e8f2ff', '#c8dcf8', '#ffd9b0', '#e8a088', '#b87898', '#ffdcb4', '#e89a80', '#8a5a86', '#ffb48a', '#8a5a9a', '#4a4a9a', '#a8dcff', '#3f86ff', '#1a3cc0', '#ffd09a', '#f0823a', '#a83418'].flatMap(c => [0, 1, 2, 3, 4].map(k => () => IK3.cloud(k, c))), () => IK3.rock(1, '#1a2148')];
let made = 0; const warm = () => { if (FK3.bad || made >= parts.length || !ok()) return; const C0 = IK3.C, J0 = IK3.jobs; try { const M = parts[made++](); if (M) { IK3.jobs = [{ M, T: [0, 0, 0], R: [1, 0, 0, 0, 1, 0, 0, 0, 1], o: {} }]; IK3.dry = true; IK3.show(); } } catch (e) { fail(e); } finally { IK3.dry = false; IK3.jobs = J0; IK3.C = C0; } setTimeout(warm, 40); };
{ const s0 = startMatch; startMatch = function (...a) { const r = s0.apply(this, a); if (!made && fighters.some(f => f.char === 'FLAMEKING')) setTimeout(warm, 700); return r; }; }
}
