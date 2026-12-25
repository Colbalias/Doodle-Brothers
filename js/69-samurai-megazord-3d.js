'use strict';
// ---------------- SEVON'S COMEBACK: THE SAMURAI MEGAZORD, IN 2.5D ----------------
// The same comeback as the flat one (05-ultimates.js), solid: the five Rangers in their cockpit boxes draw together - then the robot they make.
// Five machines locked together, so every limb's its own colour: a red body and helmet, a pink arm, a yellow sword arm, a blue leg and a green
// one. Black kabuto with the great gold V, a silver face, red shoulder plates, banners on its back - and a katana as long as half the stage.
// Drawing only: the timing, where it cuts, who's hit and the PERFECT BLOCK window are still stepMegazord / mzPhi / mzAimY in 05-ultimates.js.
// (No WebGL, SKETCH or PIXEL mode: the old flat drawing.)
const MZ3 = { bad: false };
{
const { add, sub, mul, nrm, crs, mix, smo, grid, ball, tube, plate, oval, PI2 } = R3.kit, { mm, mv, rz, ry } = FIRE3, box = IK3.boxTo, D = S3.P;
const ok = () => !MZ3.bad && !pixelMode && IK3.ok();
const RED = '#e0262e', REDD = '#a3141c', BLACK = '#2c2933', BLACKD = '#1b1920', GOLD = '#f0bd3c', STEEL = '#dfe5ee', STEELD = '#98a2b3', PINK = '#ee5fa8', YELLOW = '#f6c91e', BLUE = '#2a63e0', GREEN = '#2fae4a', GLOW = '#bfe8ff';
const LIGHT = { L: [-0.5, -0.7, 0.6], dk: '#6c6488', w: 3, ink: '#0f0c14', rim: '#9fd4ff', rimA: 0.28 };

// ================ ITS PIECES (its waist at 0,0; up = -y; the head tops out about -195, the feet are at 136) ================
const both = fn => { for (const s of [-1, 1]) fn(s); };
const flip = (pts, s) => pts.map(([x, y]) => [x * s, y]);
const slab = (K, pts, z, t, col, o) => plate(K, pts, [0, 0, z], [1, 0, 0], [0, 1, 0], t, col, o);
const legsM = () => IK3.mesh('mzLegs', K => both(s => { const c = s < 0 ? BLUE : GREEN, b = (x0, y0, z0, x1, y1, z1, col, o) => box(K, Math.min(s * x0, s * x1), y0, z0, Math.max(s * x0, s * x1), y1, z1, col, o);
  b(12, -2, -16, 36, 48, 16, BLACK); b(16, 6, 14, 32, 40, 19, c);                                                       // thigh
  b(7, 44, -20, 43, 66, 24, c); slab(K, flip([[14, 42], [36, 42], [40, 54], [25, 68], [10, 54]], s), 27, 7, GOLD);        // the knee
  b(5, 64, -24, 47, 122, 22, c); b(11, 72, 20, 41, 114, 27, STEEL); b(17, 78, 26, 35, 84, 29, BLACKD); b(17, 90, 26, 35, 96, 29, BLACKD); b(17, 102, 26, 35, 108, 29, BLACKD); b(46, 70, -14, 52, 112, 12, STEELD);
  b(3, 114, -26, 49, 120, 28, GOLD); b(2, 120, -28, 50, 136, 40, BLACK); slab(K, flip([[6, 136], [8, 122], [44, 122], [46, 136]], s), 44, 12, c); }));
const kanjiT = () => IK3.tex('mzMark', 256, 256, c => { const g = c.createRadialGradient(100, 90, 10, 128, 128, 128); g.addColorStop(0, '#ff5a4a'); g.addColorStop(1, '#a80f18'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); c.fillStyle = '#ffd84a'; c.strokeStyle = '#3a0508'; c.lineWidth = 12; c.font = 'bold 170px "Yu Mincho", "MS Mincho", "Noto Serif JP", serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText('侍', 128, 138); c.fillText('侍', 128, 138); });
const markM = () => IK3.mesh('mzMarkDisc', K => grid(K, 32, 2, (i, r) => { const a = i / 32 * PI2, q = 14.5 * r / 2; return [Math.cos(a) * q, -68 + Math.sin(a) * q, 42]; }, '#ffffff', { ol: 0, ctr: [0, -68, -400], uv: (i, r) => { const a = i / 32 * PI2, q = 0.49 * r / 2; return [0.5 + Math.cos(a) * q, 0.5 + Math.sin(a) * q, 9]; } }));
const bodyM = () => IK3.mesh('mzBody', K => {
  // the banners on its back
  both(s => { tube(K, [[s * 24, -80, -34], [s * 34, -210, -38]], 2.4, STEELD, { C: 6, R: 3, line: 1 }); slab(K, flip([[34, -210], [76, -203], [71, -148], [32, -156]], s), -38, 5, BLACKD); slab(K, flip([[40, -202], [69, -197], [65, -156], [39, -162]], s), -35, 4, RED); });
  // the core, ribbed, and the chest over it
  box(K, -34, -98, -24, 34, -2, 20, BLACK); for (let i = 0; i < 4; i++) box(K, -25 + i, -40 + i * 7, 18, 25 - i, -36 + i * 7, 25, STEELD, { ol: 0.6 });
  box(K, -44, -100, -34, 44, -46, -20, REDD);
  both(s => { slab(K, flip([[1, -100], [48, -100], [46, -68], [31, -44], [1, -47]], s), 18, 30, RED); slab(K, flip([[18, -95], [44, -95], [41, -73], [29, -56], [18, -58]], s), 34, 6, '#f2423f'); slab(K, flip([[1, -45], [31, -42], [48, -68], [44, -72], [29, -49], [1, -52]], s), 34, 9, GOLD); for (let i = 0; i < 3; i++) slab(K, flip([[27, -90 + i * 7], [39, -90 + i * 7], [38, -87 + i * 7], [27, -87 + i * 7]], s), 38, 3, BLACKD, { ol: 0 }); });
  box(K, -47, -106, -30, 47, -98, 36, GOLD); box(K, -14, -114, -13, 14, -104, 14, BLACKD);
  tube(K, u => [Math.cos(u * PI2) * 17, -68 + Math.sin(u * PI2) * 17, 38], 4, GOLD, { C: 8, R: 36, line: 1, ref: [0, 0, 1], mode: 3 }); slab(K, oval(16, 16, 24).map(([x, y]) => [x, y - 68]), 37, 8, REDD);
  // the belt, and a skirt of overlapping plates
  box(K, -38, -12, -27, 38, 2, 28, BLACKD); slab(K, [[-11, -16], [11, -16], [15, -5], [0, 10], [-15, -5]], 31, 7, GOLD); slab(K, [[-4, -8], [4, -8], [0, 3]], 35, 4, RED);
  both(s => { for (let k = 0; k < 3; k++) { const x = 3 + k * 13; slab(K, flip([[x, 0], [x + 16, 0], [x + 19, 30 - k * 3], [x + 1, 33 - k * 3]], s), 34 - k * 4, 6, k % 2 ? REDD : RED); slab(K, flip([[x + 1, 27 - k * 3], [x + 19, 24 - k * 3], [x + 19, 30 - k * 3], [x + 1, 33 - k * 3]], s), 35 - k * 4, 7, GOLD, { ol: 0.6 }); } box(K, Math.min(s * 40, s * 47), -2, -24, Math.max(s * 40, s * 47), 28, 20, REDD); });
});
const headM = () => IK3.mesh('mzHead', K => {                                    // (its neck at 0,0)
  box(K, -14, -24, -14, 14, -1, 15, STEEL); slab(K, [[-14, -10], [14, -10], [11, 1], [5, 5], [-5, 5], [-11, 1]], 16, 7, STEEL); slab(K, [[-14, -22], [14, -22], [13, -12], [3, -10], [0, -8], [-3, -10], [-13, -12]], 16.5, 4, BLACKD);
  both(s => slab(K, flip([[2.5, -14], [11.5, -19], [11.5, -15], [3.5, -11.8]], s), 18.6, 2, '#fff07a', { mode: 1, ol: 0 })); for (let i = 0; i < 3; i++) box(K, -6 + i * 0.8, -6 + i * 3, 18, 6 - i * 0.8, -4.6 + i * 3, 20.4, BLACKD, { ol: 0 });   // eyes, and the grille of its mouth
  for (let k = 2; k >= 0; k--) { const q = 25 + k * 5.5, y = -20 + k * 7; grid(K, 28, 2, (i, r) => { const a = PI2 * (0.17 + 0.66 * i / 28); return [Math.sin(a) * (q + r * 4.5), y + r * 5.5, Math.cos(a) * (q + r * 4.5) * 0.92]; }, (i, r) => r === 2 ? GOLD : BLACK, { ctr: [0, y, 0] }); }   // the neck guard, in rows, open at the front
  grid(K, 32, 9, (i, r) => { const a = i / 32 * PI2, e = r / 9 * Math.PI / 2, rib = 1 + 0.035 * Math.abs(Math.sin(a * 5)); return [Math.sin(e) * Math.cos(a) * 24 * rib, -21 - Math.cos(e) * 25, Math.sin(e) * Math.sin(a) * 25 * rib]; }, BLACK, { wrap: true, ctr: [0, -20, 0], mode: 3 });   // the bowl
  tube(K, u => [Math.cos(u * PI2) * 24.5, -21, Math.sin(u * PI2) * 25.5], 2.6, GOLD, { C: 6, R: 36, line: 1, ref: [0, 1, 0] }); slab(K, [[-23, -27], [23, -27], [26, -20], [0, -23], [-26, -20]], 25, 7, BLACKD);
  both(s => { slab(K, flip([[22, -32], [39, -38], [41, -17], [25, -14]], s), 13, 6, RED); slab(K, flip([[25, -30], [36, -34], [37, -21], [27, -18]], s), 17, 3, BLACKD, { ol: 0.5 });   // the turned-back flaps
    slab(K, flip([[1, -27], [9, -29], [23, -46], [34, -70], [39, -92], [27, -78], [14, -54], [1, -38]], s), 29, 5, GOLD); });                                                              // THE V
  slab(K, [[0, -46], [8, -34], [0, -23], [-8, -34]], 32, 6, RED); slab(K, [[0, -41], [4.5, -34], [0, -28], [-4.5, -34]], 35, 4, '#ff8a80', { mode: 1, ol: 0 });
});
const sodeM = () => IK3.mesh('mzSode', K => { ball(K, [0, 6, 0], [15, 14, 15], BLACK, { C: 14, R: 10 }); for (let k = 2; k >= 0; k--) { const w = 19 + k * 3.5, y = -16 + k * 12, z = 22 + k * 3; slab(K, [[-w + 2, y], [w - 2, y], [w + 4, y + 15], [-w - 2, y + 15]], 0, z * 2, k % 2 ? REDD : RED); box(K, -w - 3, y + 12, -z - 1, w + 5, y + 16, z + 1, GOLD, { ol: 0.7 }); } box(K, -15, -21, -18, 15, -15, 18, GOLD); });   // shoulder plates, three deep
// the bones: 1 long down y, 1 wide - stretched to fit
const upperM = () => IK3.mesh('mzUpper', K => { box(K, -0.62, 0, -0.62, 0.62, 1, 0.62, BLACK); box(K, -0.82, 0.3, -0.82, 0.82, 0.72, 0.82, STEELD); });
const foreM = c => IK3.mesh('mzFore' + c, K => { box(K, -0.7, -0.06, -0.7, 0.7, 1, 0.7, BLACK); box(K, -1, 0.06, -1, 1, 0.86, 1, c); box(K, -0.55, 0.16, -1.15, 0.55, 0.62, 1.15, STEEL); box(K, -1.12, 0.7, -1.12, 1.12, 0.84, 1.12, GOLD); });
const jointM = () => IK3.mesh('mzJoint', K => { ball(K, [0, 0, 0], [9, 9, 9], STEELD, { C: 14, R: 10, mode: 3 }); });
const fistM = () => IK3.mesh('mzFist', K => { box(K, -10, -11, -11, 9, 11, 11, BLACK); for (let i = 0; i < 4; i++) box(K, 5, -11 + i * 5.6, -10, 14, -6.6 + i * 5.6, 10, BLACKD); box(K, -8, -9, 10, 6, 9, 14, GOLD, { ol: 0.6 }); });
const hiltM = () => IK3.mesh('mzHilt', K => { tube(K, [[-32, 0, 0], [20, 0, 0]], 4.2, (u, v) => (Math.floor(u * 14) + Math.floor(v * 2)) % 2 ? '#7a1418' : BLACKD, { C: 8, R: 28, line: 1 }); box(K, -37, -5, -5, -31, 5, 5, GOLD); plate(K, oval(9, 14, 20), [19, 0, 0], [0, 0, 1], [0, 1, 0], 4.5, GOLD); box(K, 20, -4.5, -3.4, 29, 5.5, 3.4, GOLD, { ol: 0.7 }); });
const bladeM = () => IK3.mesh('mzBlade', K => {                                  // a katana along x, 0 to 100, its edge at +y, bowed back a little
  const N = 16, bow = u => 3.4 * Math.sin(u * Math.PI), top = [], mid = [], low = []; for (let i = 0; i <= N; i++) { const u = i / N, x = u * (i === N ? 100 : 97), c = bow(u); top.push([x, -4.6 + c + (i === N ? 4.6 : 0)]); mid.push([x, 1.4 + c - (i === N ? 1.4 : 0)]); low.push([x, 5 + c - (i === N ? 5 : i === N - 1 ? 1.2 : 0)]); }
  for (let i = 0; i < N; i++) { slab(K, [top[i], top[i + 1], mid[i + 1], mid[i]], 0, 4.4, STEEL, { ol: i === N - 1 ? 0.4 : 0.9 }); slab(K, [mid[i], mid[i + 1], low[i + 1], low[i]], 0, 2.4, '#e9f8ff', { mode: 1, ol: 0.9 }); } });
const job = (M, T, R, o = {}) => IK3.jobs.push({ M, T, R, o }), I = [1, 0, 0, 0, 1, 0, 0, 0, 1], sc = (R, s) => R.map(v => v * s);
const along = (a, b, w) => { const d = sub(b, a), y = nrm(d), x = nrm(crs(y, Math.abs(y[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), z = crs(x, y); return [...mul(x, w), ...d, ...mul(z, w)]; };
function arm(sh, el, ha, S, col) { job(upperM(), sh, along(sh, el, 11 * S)); job(jointM(), el, sc(I, S * 1.15)); job(foreM(col), el, along(el, ha, 13 * S)); }
function sword(hand, tip, w, edge = [0, 1, 0]) {                                 // from its fist to a point: the edge leading that way
  const d = sub(tip, hand), L = Math.hypot(...d), X = nrm(d); let Y = sub(edge, mul(X, edge[0] * X[0] + edge[1] * X[1] + edge[2] * X[2])); Y = Math.hypot(...Y) < 0.05 ? nrm(crs([0, 0, 1], X)) : nrm(Y); const Z = crs(X, Y), h = [...mul(X, w), ...mul(Y, w), ...mul(Z, w)];
  job(hiltM(), hand, h); job(bladeM(), add(hand, mul(X, 26 * w)), [...mul(X, (L - 26 * w) / 100), ...mul(Y, w * 1.25), ...mul(Z, w)]); job(fistM(), hand, h);
}
// all of it but the sword arm. P = where its waist is, S = how big, yaw = how far it's turned
function body(P, S, yaw, t, o = {}) {
  const R = sc(ry(yaw), S), br = 1.2 * Math.sin(t * 2.2), at = p => add(P, mv(R, p));
  job(legsM(), P, R); job(bodyM(), at([0, -br * 0.4, 0]), R); job(markM(), at([0, -br * 0.4, 0]), R, { tex: kanjiT(), line: 0 }); job(headM(), at([0, -108 - br, 2]), sc(mm(ry(yaw * 1.4), rz(0.025 * Math.sin(t * 1.7))), S * 1.12));
  both(s => job(sodeM(), at([s * 64, -92 - br, 0]), sc(mm(ry(yaw), rz(s * 0.2)), S)));
  const g = o.guard || 0, sh = at([-62, -84 - br, 0]), el = at([-86 - 4 * g, -50, 10]), ha = at([lerp(-76, -60, g) + 3 * Math.sin(t * 1.9), -8 - g * 44, 34 + 14 * g]); arm(sh, el, ha, S, PINK); job(fistM(), ha, R);
  return { at, sh: at([62, -84 - br, 0]) };
}
const eyes = (B, S, a) => { for (const s of [-1, 1]) IK3.glow(B.at([s * 8, -126, 24]), 7 * S, '#ffe25a', 0.75 * a); };
const raised = (B, S, k = 0) => { const ha = B.at([94, -146 + k, 24]), el = B.at([106, -108, 12]), tip = B.at([-62, -322 + k, -10]); arm(B.sh, el, ha, S, YELLOW); sword(ha, tip, S, [-0.6, 0.3, 0.7]); return { ha, tip }; };   // the sword up over its head

// ================ IN THE FIGHT ================
const fightCam = () => { IK3.C = { eye: [cam.x, cam.y - D3.TILT * D, D], at: [cam.x, cam.y, 0], f: D * camZ(), cf: [0, 0, -1], cr: [1, 0, 0], cd: [0, 1, D3.TILT] }; };
const bare = fn => { const z = camZ(); ctx.save(); try { ctx.translate(cam.x, cam.y); ctx.scale(1 / z, 1 / z); ctx.translate(-W / 2, -H / 2); IK3.jobs = []; fightCam(); fn(); } finally { ctx.restore(); IK3.jobs = []; } };
const kz = z => D / (D - z), put3 = (x, y, z) => [cam.x + (x - cam.x) / kz(z), cam.y + (y - cam.y) / kz(z) - D3.TILT * z, z];   // the point `z` deep that lands right where (x, y) in the fight is
const BZ = -260, state = a => { const T = mzT(), end = T.s + MZ.swing; return { T, M: mzPos(a), phi: mzPhi(a), fade: a.ph === 'after' ? 1 - clamp((a.t - end - 0.7) / (MZ.after - 0.7), 0, 1) : 1, glow: a.t < T.r ? 0 : clamp((a.t - T.r) / MZ.charge, 0, 1), glint: a.t >= T.s - MZ.free && a.t < T.s - MZ.free + 0.3 ? (a.t - (T.s - MZ.free)) / 0.3 : 0 }; };
const turn = phi => phi === null ? -0.24 : 0.5 * Math.cos(phi);                 // (its whole body goes round with the cut)
const shoulder = (M, phi, t) => add(put3(M.x, M.y, BZ), mv(sc(ry(turn(phi)), MZ.size / kz(BZ)), [62, -84 - 1.2 * Math.sin(t * 2.2), 0]));
function swing(a, phi, M) {                                                      // the arm and the blade, on the circle the cut's on
  const S = MZ.size, cy = a.cutY ?? STAGE.y - 70, c = Math.cos(phi), n = Math.sin(phi), hand = put3(M.x + 78 * S * c, cy + 22 * n - 6 * S, lerp(BZ, 150, clamp(n * 0.5 + 0.5, 0, 1))), tip = put3(M.x + mzR() * c, cy + MZ.depth * n, n > 0 ? 330 * n : BZ + 160 * n), sh = shoulder(M, phi, a.t);
  const el = add(mix(sh, hand, 0.5), [60 * Math.sign(c || 1), -30, 60]); arm(sh, el, hand, S, YELLOW); sword(hand, tip, S * 0.92, [n, 0.25, c]); return { hand, tip };
}
const flatBack = drawMegazordBack; drawMegazordBack = function () {
  if (!ok()) return flatBack(); const f = fighters.find(q => q.action && q.action.type === 'mzUlt'); if (!f || f.action.t < mzT().j) return;
  try {
    const a = f.action, Q = state(a), t = a.t, vb = viewBounds(); ctx.fillStyle = `rgba(8,4,18,${0.45 * Q.fade})`; ctx.fillRect(vb.l - 60, vb.t - 60, vb.r - vb.l + 120, vb.b - vb.t + 120);
    bare(() => {
      const S = MZ.size / kz(BZ), P = put3(Q.M.x, Q.M.y, BZ), shk = t < Q.T.r ? 7 * (1 - clamp((t - Q.T.j) / MZ.rise, 0, 1)) : 0; P[0] += Math.sin(t * 70) * shk; IK3.glow(add(P, [0, -90 * S, -60]), 120 * S, '#5aa8ff', (0.12 + 0.25 * Q.glow) * Q.fade);
      ctx.save(); ctx.globalAlpha *= Q.fade; const B = body(P, S, turn(Q.phi), t, { guard: Q.glow }); let up = null;
      if (Q.phi === null) up = raised(B, S, Math.sin(t * 3) * 3 * Q.glow); else if (Math.sin(Q.phi) < 0) swing(a, Q.phi, Q.M);
      IK3.show(LIGHT); ctx.restore(); eyes(B, S, Q.fade * (0.75 + 0.25 * Math.sin(t * 9)));
      if (up && Q.glow > 0) { for (let i = 1; i < 7; i++) IK3.glow(mix(up.ha, up.tip, 0.08 + i / 7 * 0.9), 20 * S * Q.glow, '#7cc8ff', 0.34 * Q.glow);   // the blade charging, white-blue
        if (Q.glint) { const q = IK3.P(mix(up.ha, up.tip, 0.25 + 0.7 * Q.glint)), r = 210 * Math.sin(Q.glint * Math.PI) * q.k; ctx.save(); ctx.fillStyle = '#fff'; ctx.beginPath(); for (let i = 0; i < 8; i++) { const e = i / 8 * PI2, d = i % 2 ? r * 0.12 : r; ctx.lineTo(q.x + Math.cos(e) * d, q.y + Math.sin(e) * d); } ctx.fill(); ctx.restore(); } }   // THE GLINT: block NOW
      if (t < Q.T.r + 0.4) { const u = clamp((t - Q.T.j) / (MZ.rise + 0.4), 0, 1); for (let i = 0; i < 12; i++) { const x = Q.M.x + (i - 5.5) * 95; job(IK3.cloud(i % 5, '#c4b8b0'), put3(x, STAGE.y + 20 - 90 * Math.sin(u * Math.PI) * (0.5 + hash(i)), BZ + 90), ry(i), { line: 0 }); } ctx.save(); ctx.globalAlpha *= 0.85 * (1 - u); IK3.show(LIGHT); ctx.restore(); }
    });
  } catch (e) { console.warn(e); MZ3.bad = true; flatBack(); }
};
const flatFront = drawMegazordFront; drawMegazordFront = function () {
  if (!ok()) return flatFront(); const f = fighters.find(q => q.action && q.action.type === 'mzUlt'); if (!f) return; const a = f.action, Q = state(a); if (Q.phi === null) return;
  try {
    const cy = a.cutY ?? STAGE.y - 70, R = mzR(), end = Q.T.s + MZ.swing;
    if (a.t >= Q.T.s) { const st = clamp(Q.phi, 0, Math.PI), aft = Math.max(0, a.t - end), al = clamp(1 - aft / 0.8, 0, 1); if (al > 0 && st < Math.PI - 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter';   // the cut: a crescent of light, thickest where it's nearest
      for (const [c, w, o] of [['#2a6fe8', 120, 0.35], ['#8fd4ff', 62, 0.6], ['#ffffff', 22, 1]]) { ctx.globalAlpha = o * al; ctx.fillStyle = c; ctx.beginPath(); const n = 40, e = (i, s) => { const p = lerp(st, Math.PI, i / n), u = 1 - i / n; ctx.lineTo(Q.M.x + R * Math.cos(p), cy + MZ.depth * Math.sin(p) + s * w * 0.5 * u * (0.25 + Math.sin(p))); }; for (let i = 0; i <= n; i++) e(i, -1); for (let i = n; i >= 0; i--) e(i, 1); ctx.fill(); }
      for (let i = 0; i < 36; i++) { const p = Math.min(Math.PI, st + hash(i * 2.7) * 0.9), u = (a.t * 2 + hash(i)) % 1; ctx.globalAlpha = al * (1 - u); ctx.fillStyle = i % 3 ? GLOW : '#ffffff'; ctx.fillRect(Q.M.x + R * Math.cos(p) - 60 * u, cy + MZ.depth * Math.sin(p) + (hash(i * 5) - 0.5) * 90, 40 * (1 - u) + 6, 4); } ctx.restore(); } }
    if (Math.sin(Q.phi) >= 0) bare(() => { ctx.save(); ctx.globalAlpha *= Q.fade; const s = swing(a, Q.phi, Q.M); IK3.show(LIGHT); ctx.restore(); for (let i = 1; i < 7; i++) IK3.glow(mix(s.hand, s.tip, i / 7), 70, '#7cc8ff', 0.3 * Q.fade); });
  } catch (e) { console.warn(e); MZ3.bad = true; }
};

// ================ THE COCKPIT (the first 2.3 seconds): five boxes, five Rangers, they draw together ================
const pitM = () => IK3.mesh('mzPit', K => {                                      // inside it: a ribbed steel room, lit strips, a console each side
  box(K, -420, 0, -260, 420, 14, 260, '#4a4e5c'); for (let i = -4; i <= 4; i++) box(K, i * 90 - 3, -2, -250, i * 90 + 3, 1, 260, '#8fd4ff', { mode: 1, ol: 0 });
  box(K, -420, -330, -280, 420, 4, -262, '#5b6070'); for (let i = -4; i <= 4; i++) { box(K, i * 92 - 7, -330, -264, i * 92 + 7, 0, -240, '#8b92a4'); if (i < 4) for (const y of [-290, -215]) box(K, i * 92 + 18, y, -264, i * 92 + 74, y + 50, -254, '#39404f'); }
  for (let k = 0; k < 3; k++) tube(K, u => { const a = Math.PI * (1 + u); return [Math.cos(a) * 330, -60 + Math.sin(a) * 230, -230 + k * 130]; }, 14, k % 2 ? '#8b92a4' : '#c5ccd9', { C: 6, R: 26, ref: [0, 0, 1] });
  tube(K, u => [Math.cos(u * PI2) * 76, -150 + Math.sin(u * PI2) * 76, -244], 9, GOLD, { C: 8, R: 40, line: 1, ref: [0, 0, 1], mode: 3 }); slab(K, oval(70, 70, 32).map(([x, y]) => [x, y - 150]), -248, 8, '#fff3d0', { mode: 1 });
  both(s => { box(K, Math.min(s * 130, s * 215), -58, -40, Math.max(s * 130, s * 215), 0, 40, '#39404f'); box(K, Math.min(s * 126, s * 219), -66, -46, Math.max(s * 126, s * 219), -56, 46, STEELD); for (let i = 0; i < 4; i++) box(K, s * 172 - 34 + i * 18, -46, 40, s * 172 - 22 + i * 18, -34, 44, ['#ff5a4a', '#ffd23f', '#6dff9a', '#8fd4ff'][i], { mode: 1, ol: 0.5 }); });
});
let pitCv = null;
function pit() {                                                                 // (the empty room, drawn once and kept: five of them a frame would be slow)
  if (pitCv) return pitCv; const cv = document.createElement('canvas'), q = canvas.width / SW; /* (at the screen's own scale: a picture of another size makes the graphics card start a new one, a third of a second) */ cv.width = Math.round(833 * q); cv.height = Math.round(667 * q); const c0 = ctx, C0 = IK3.C, jobs = IK3.jobs; ctx = cv.getContext('2d');
  try { ctx.fillStyle = '#2a2d38'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.scale(q, q); ctx.translate(416.5 - W / 2, 333.5 - H / 2); IK3.jobs = []; IK3.shot([0, -112, 0], 1.75, 0.16, 0.07, 760); job(pitM(), [0, 0, 0], I); IK3.show({ ...LIGHT, w: 2, fog: '#cfe6ff', from: 300, to: 1500, thick: 0.35 }); } finally { ctx = c0; IK3.C = C0; IK3.jobs = jobs; }
  return pitCv = cv;
}
function cockpit(f) {
  const t = f.action.t, drawn = easeOut(clamp((t - 1.45) / 0.14, 0, 1)), RL = mzRangerLook(); ctx.fillStyle = '#0b0b10'; ctx.fillRect(-OX, -OY, SW, SH); const room = pit();
  const panel = (b, col, k, who, n) => { if (k <= 0) return; const s = 0.6 + 0.4 * easeOut(Math.min(1, k)), w = b.w * s, h = b.h * s, cx = b.x + b.w / 2, cy = b.y + b.h / 2, x = cx - w / 2, y = cy - h / 2, pan = 40 * Math.sin(t * 0.9 + n);
    ctx.save(); ctx.globalAlpha = Math.min(1, k * 1.5); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); const q = h * 1.25 / 0.8; ctx.drawImage(room, cx - q / 2 + pan * 0.4, y - h * 0.1, q, h * 1.25); ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha *= 0.4; ctx.fillStyle = col; ctx.fillRect(x, y, w, h); ctx.restore();
    if (drawn > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= 0.45 * drawn; ctx.fillStyle = col; for (let i = 0; i < 14; i++) { const a = i / 14 * PI2 + t * 0.5; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * w, cy + Math.sin(a) * w); ctx.lineTo(cx + Math.cos(a + 0.16) * w, cy + Math.sin(a + 0.16) * w); ctx.fill(); } ctx.restore(); }
    const b1 = Math.sin(t * 4 + n), low = pose({ lean: 0.2 + 0.03 * b1, bob: -12 + 1.2 * b1, armA: [0.95 + 0.05 * b1, -1.1], armB: [0.7, -1.3], legA: [0.85, 0.75], legB: [-0.75, 0.3], sw: 2.3 }), high = pose({ lean: -0.12 + 0.03 * b1, bob: -6 + b1, armA: [2.75 + 0.06 * b1, 0.35], armB: [2.45, 0.55], legA: [0.75, 0.6], legB: [-0.7, 0.35], sw: 3 });
    const look = who ? RL : { ...RL, body: col }, fig = { ...figureOf(f), x: 0, y: 0, vx: 0, vy: 0, squash: 0, look, color: look.body, sizeMul: 1, transformed: false, noScythe: false, face: 1, pose: lerpPose(low, high, drawn) }; if (fig.d3) fig.d3 = { ...fig.d3, f: 1, th: 0.55, w: 0, up: 0, still: false };
    const z = h / 132 / (look.scale || 1); ctx.translate(cx - w * 0.02, cy + h * 0.45); ctx.scale(z, z); drawFigure(fig, { tint: FIG_OUTLINE_COLOR, outline: FIG_OUTLINE }); drawFigure(fig, {}); ctx.restore();
    ctx.save(); ctx.globalAlpha = Math.min(1, k * 1.5); ctx.strokeStyle = '#0b0b10'; ctx.lineWidth = 14; ctx.strokeRect(x, y, w, h); ctx.strokeStyle = who ? BLUE : col; ctx.lineWidth = 8; ctx.strokeRect(x, y, w, h); if (k < 1.6) { ctx.globalAlpha = Math.max(0, 0.8 - k * 0.5); ctx.fillStyle = '#fff'; ctx.fillRect(x, y, w, h); } ctx.restore(); };
  const BX = [[40, 40], [W - 420, 40], [40, H - 340], [W - 420, H - 340]]; MZ.rangers.forEach((R, i) => panel({ x: BX[i][0], y: BX[i][1], w: 380, h: 300 }, R.c, (t - 0.12 - i * 0.22) / 0.2, null, i)); panel({ x: W / 2 - 250, y: H / 2 - 200, w: 500, h: 400 }, BLUE, (t - 1) / 0.25, f, 4);
  if (t >= 1.45) { ctx.globalAlpha = clamp((t - 1.45) / 0.3, 0, 1); text('SAMURAI MEGAZORD', W / 2, H - 22, 26, '#ffd23f', 'center'); ctx.globalAlpha = 1; }
}
// ...and THE ROBOT THEY MAKE (0.6s): all of it, head to foot, from down by its feet - SLASH
const cityM = () => IK3.mesh('mzCity', K => { for (let i = 0; i < 46; i++) { const a = i / 46 * PI2, r = 430 + 520 * hash(i * 3.1), h = 40 + 95 * hash(i * 5.3), w = 26 + 24 * hash(i * 7.7), x = Math.sin(a) * r, z = Math.cos(a) * r; if (z > 200) continue; box(K, x - w, -h, z - w, x + w, 4, z + w, ['#5a2a3a', '#6e3440', '#4a2234'][i % 3]); for (let j = 0; j < 3; j++) box(K, x - w * 0.7, -h + 10 + j * 14, z + w - 1, x + w * 0.7, -h + 15 + j * 14, z + w + 1.5, '#ffd27a', { mode: 1, ol: 0 }); } });
function hero(f) {
  const t = f.action.t, k = clamp((t - mzT().k) / MZ.kanji, 0, 1), sh = 10 * Math.max(0, 1 - k * 3); IK3.jobs = []; ctx.translate(Math.sin(t * 90) * sh, Math.cos(t * 77) * sh); IK3.shot([-10, -176, 0], lerp(1.75, 1.58, easeOut(k)), lerp(0.42, 0.2, k), 0.02, 820);
  const g = ctx.createLinearGradient(0, -OY, 0, H + OY); g.addColorStop(0, '#5a0710'); g.addColorStop(0.7, '#e0301e'); g.addColorStop(1, '#ffb04a'); ctx.fillStyle = g; ctx.fillRect(-OX - 20, -OY - 20, SW + 40, SH + 40);
  ctx.save(); ctx.fillStyle = 'rgba(255,214,90,0.3)'; for (let i = 0; i < 18; i++) { const a = i / 18 * PI2 + t * 0.35; ctx.beginPath(); ctx.moveTo(W / 2, H * 0.5); ctx.lineTo(W / 2 + Math.cos(a) * 1600, H * 0.5 + Math.sin(a) * 1600); ctx.lineTo(W / 2 + Math.cos(a + 0.17) * 1600, H * 0.5 + Math.sin(a + 0.17) * 1600); ctx.fill(); } ctx.restore();
  job(IK3.floor('mzGround', 5000, 5000, '#7a3230', 13), [0, 0, 0], I, { line: 0 }); job(cityM(), [0, 0, 0], I); IK3.show({ ...LIGHT, fog: '#f05a2c', from: 400, to: 2000, thick: 0.8, w: 2 });
  { const p = easeOut(clamp(k / 0.35, 0, 1)), s = lerp(2.4, 1, p) + 0.08 * k; ctx.save(); ctx.globalAlpha = p; ctx.translate(W * 0.81, H * 0.5 + 95); ctx.scale(s, s); ctx.font = 'bold 290px "Yu Mincho", "MS Mincho", "Noto Serif JP", serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = 22; ctx.strokeStyle = '#1a0406'; ctx.strokeText('斬', 0, 0); ctx.fillStyle = '#ffd23f'; ctx.fillText('斬', 0, 0); ctx.restore(); }   // SLASH
  const B = body([-10, -136, 0], 1, 0.06, t, { guard: k }), u = raised(B, 1, 0); IK3.show(LIGHT); eyes(B, 1, 1); for (let i = 1; i < 7; i++) IK3.glow(mix(u.ha, u.tip, 0.08 + i / 7 * 0.9), 15, '#7cc8ff', 0.3);
  const fl = Math.max(1 - k * 5, (k - 0.8) * 5); if (fl > 0) { ctx.globalAlpha = Math.min(1, fl); ctx.fillStyle = '#ffffff'; ctx.fillRect(-OX - 20, -OY - 20, SW + 40, SH + 40); ctx.globalAlpha = 1; }
}
const flatPit = drawMegazordCockpit; drawMegazordCockpit = function (f) {
  if (!ok()) return flatPit(f); const c0 = ctx; let good = true; ctx = sctx; ctx.save(); try { (f.action.t < mzT().k ? cockpit : hero)(f); } catch (e) { console.warn(e); MZ3.bad = true; good = false; } finally { ctx.restore(); ctx = c0; IK3.jobs = []; } if (!good) flatPit(f);
};
const parts = [legsM, bodyM, markM, headM, sodeM, upperM, () => foreM(PINK), () => foreM(YELLOW), jointM, fistM, hiltM, bladeM, pitM, cityM]; let made = 0;
const warm = () => { if (MZ3.bad || !ok()) return; if (made >= parts.length) { try { kanjiT(); pit(); } catch (e) { console.warn(e); MZ3.bad = true; } return; } try { IK3.jobs = [{ M: parts[made++](), T: [0, 0, 0], R: I, o: {} }]; IK3.dry = true; IK3.show(); } catch (e) { console.warn(e); MZ3.bad = true; } finally { IK3.dry = false; IK3.jobs = []; } setTimeout(warm, 45); };
{ const s0 = startMatch; startMatch = function (...a) { const r = s0.apply(this, a); if (!made && fighters.some(f => f.char === 'SEVON')) setTimeout(warm, 1300); return r; }; }
}
