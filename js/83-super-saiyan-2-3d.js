'use strict';
// ---------------- LANCE: SUPER SAIYAN 2 - THE BACKDROP, IN 2.5D ----------------
// In place of the flat one (drawSsj2Backdrop in 08-transforms.js), on the same beats. The look is Gohan's: everything behind the fight goes BLACK, sharp red
// slashes cut across it, then a band of molten orange opens up along the cut, mottled and burnt away to black at its edges. Nothing else in there - no
// scenery. The depth: the cut runs from a long way off (left) to close by (right), the slashes are blades hanging at different distances, and the band is a
// trough with its brightest ki floating in front of the rest, so they slide past each other as the fight's camera moves.
// Only the picture BEHIND the stage: him, the fight, the music and the timing are untouched.
// (No WebGL, SKETCH or PIXEL mode, or anything going wrong: the flat one, as before.)
const SS23 = { bad: false };
{
const { grid } = R3.kit, put = IK3.put, F = 900, N = 48, U0 = -0.4, U1 = 1.4;
const h1 = (a, b = 0) => hash(a * 12.9898 + b * 78.233 + 0.5), ok = () => !SS23.bad && !pixelMode && !sketch && IK3.ok(), cl = (a, b, t) => clamp((t - a) / (b - a), 0, 1);

// ---- the view: still, but for a drift of its own and a share of whatever the fight's camera does ----
const from = new WeakMap();
function look(a, T) {
  let o = from.get(a); if (!o) from.set(a, o = { x: cam.x, y: cam.y, z: camZ() });
  const soft = (v, m) => m * Math.tanh(v / m), pk = cl(SSJ2_CUT.fill, SSJ2_CUT.burst, T);
  const eye = [soft((cam.x - o.x) * 0.45, 260) + 46 * Math.sin(T * 0.55), soft((cam.y - o.y) * 0.3, 60) + 10 * Math.sin(T * 0.8), -12 * T - 70 * pk - soft((camZ() / o.z - 1) * 300, 150)];
  IK3.C = { eye, at: [0, 0, -1000], f: F, cf: [0, 0, -1], cr: [1, 0, 0], cd: [0, 1, 0] };
}

// ---- THE CUT: u along it (0 = the left of the screen, 1 = the right), off = how far across it (px on the screen, + is below), z = nearer us ----
const X0 = -80, Y0 = H * 0.03, X1 = W + 80, Y1 = H * 0.66, LEN = Math.hypot(X1 - X0, Y1 - Y0), NX = -(Y1 - Y0) / LEN, NY = (X1 - X0) / LEN;
const on = (u, off, z = 0) => { const d = 1450 - 600 * clamp(u, -0.3, 1.3), w = 1100 / d, x = X0 + (X1 - X0) * u + NX * off * w, y = Y0 + (Y1 - Y0) * u + NY * off * w; return [(x - W / 2) * d / F, (y - H / 2) / F * d, z - d]; };

// the slashes: from, to, how far off the cut, how thick, which end's the thick one (-1 left, 1 right), how near
const CUTS = [[-0.4, 0.42, 0, 74, -1, 0], [-0.4, 0.33, 50, 20, -1, 90], [-0.4, 0.21, 72, 11, -1, 170], [-0.2, 0.26, -48, 9, -1, -120], [0.5, 1.4, 0, 52, 1, 40], [0.45, 1.4, 40, 20, 1, 130], [0.66, 1.4, -40, 12, 1, -90], [0.8, 1.4, 62, 9, 1, 200], [-0.4, 1.4, 4, 5, 0, -40]];
const blades = (key, col, p, k, half, dy, dz) => IK3.dyn('ss2Cuts' + key, K => { CUTS.forEach(([a, b, off, w, end, z], j) => {
  const s = off < 0 || j === 4 ? -1 : 1, b1 = Math.min(b, a + (b - a) * clamp(p * 1.25 - 0.03 * j, 0, 1)), wide = w * (1 - 0.8 * k); if (b1 <= a) return;
  grid(K, 14, 1, (i, r) => { const u = a + (b1 - a) * i / 14, t = (u - a) / (b - a), full = end < 0 ? Math.pow(1 - t, 0.8) : end > 0 ? Math.pow(t, 0.8) : 0.5 + 0.5 * Math.sin(t * Math.PI), tip = Math.min(1, (b1 - u) / 0.05 + (b1 >= b ? 1 : 0)); return on(u, off * (1 + 0.6 * k) + s * half * 1.06 + (r ? 0.5 : -0.5) * wide * full * tip + dy, z + dz); }, col, { mode: 17, ol: 0 }); }); });

// the band: a trough, deepest down its middle. lift: how far in front of that this layer floats
const band = (key, mode, T, half, lift, col) => IK3.dyn('ss2Band' + key, K => grid(K, N, 10, (i, r) => { const u = U0 + (U1 - U0) * i / N, v = r / 5 - 1; return on(u, v * half * (1 + 0.07 * Math.sin(u * 9 + v * 2) + 0.05 * Math.sin(u * 21 - T * 1.5 + v)), -340 * (1 - v * v) + lift); }, col, { mode, ol: 0, uv: (i, r) => [(U0 + (U1 - U0) * i / N) * 5.2 + lift * 0.01, r / 5 - 1, mode] }));

function cut(T) {
  const C = SSJ2_CUT, p = easeOut(cl(C.line, C.lineDone, T)), end = cl(C.len - 0.75, C.len - 0.1, T), k = cl(C.lineDone, C.fill, T) * (1 - end * end * (3 - 2 * end)), pk = cl(C.fill, C.burst, T), boom = T >= C.burst ? Math.exp(-(T - C.burst) * 1.8) : 0;
  const half = k * k * (3 - 2 * k) * H * (0.2 + 0.05 * pk + 0.07 * boom), hot = 1 + 0.12 * pk + 0.25 * boom, hx = v => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, '0'), tone = '#' + hx(0.86 * hot) + '00' + hx(half / 200);
  if (half > 1) {
    // its glow on the dark
    for (let u = 0.02; u < 1.1; u += 0.16) { const q = IK3.P(on(u, 0)), r = half * q.k * 2.3 + 50; FX3.glow(q.x, q.y, r, r, '#a01c04', (0.34 + 0.12 * pk + 0.3 * boom) * Math.min(1, k * 2)); }
    put(band('Deep', 16, T, half, 0, tone), [0, 0, 0], { line: 0, al: 0.999 }); put(band('Near', 18, T, half, 150, tone), [0, 0, 0], { line: 0, al: 0.999 });
  }
  if (p > 0) { put(blades('Back', '#5a0610', p, k, half, 5, -45), [0, 0, 0], { line: 0 }); put(blades('', '#ee1428', p, k, half, 0, 0), [0, 0, 0], { line: 0 }); }
  IK3.show({ w: 0 });
  if (p > 0 && p < 1) { const q = IK3.P(on(U0 + (U1 - U0) * p, 0)); FX3.glow(q.x, q.y, 170, 170, '#ff2030', 0.9); }
  if (half > 20) IK3.motes(lowQuality() ? 16 : 40, '#ff8a2a', 0.8 * k, 3, [90, -60, 40], [2000, 800, 900], 5, [0, 0, -1000]);
  // his lightning, across the band
  if (pk > 0.35 && k > 0.5) for (let i = 0; i < 2; i++) { const fr = Math.floor(T * 11 + i * 0.4); if (h1(fr, i) > 0.2 + 0.4 * pk) continue; const u = 0.1 + 0.8 * h1(fr, i + 4), a = IK3.P(on(u, -half)), b = IK3.P(on(u + 0.1 * (h1(fr, i + 7) - 0.5), half)); IK3.bolt(a.x, a.y, b.x, b.y, SSJ2_ARCS[1 + i % 2], 2, fr * 3 + i, 0.3); }
}

// ---- IN THE GAME: in place of the flat one ----
{ const b0 = drawSsj2Backdrop; drawSsj2Backdrop = function (f, c) {
    if (!ok()) return b0(f, c);
    const a = f.action, T = a.songT, t0 = time, C0 = IK3.C, J0 = IK3.jobs, ctx0 = ctx, L = SSJ2_CUT.len; let good = true; ctx = c; c.save();
    try { time = T; IK3.jobs = []; look(a, T);
      c.globalAlpha = 0.97 * cl(0, 0.5, T) * cl(L, L - 0.45, T); c.fillStyle = '#090607'; c.fillRect(-OX - 60, -OY - 60, SW + 120, SH + 120);   // (everything behind them: black)
      c.globalAlpha = cl(L, L - 0.3, T); if (T >= SSJ2_CUT.line && c.globalAlpha > 0) cut(T);
    } catch (e) { console.warn('super saiyan 2 backdrop', e); SS23.bad = true; good = false; } finally { c.restore(); time = t0; IK3.C = C0; IK3.jobs = J0; ctx = ctx0; }
    if (!good) return b0(f, c);
  }; }
}
