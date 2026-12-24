'use strict';
// ---------------- THE TANK! INTRO, IN 2.5D ----------------
// Every shot, cut and credit of the original (26-intro5.js), on the same clock and in the same colours - but the colour panels are solid slabs
// hanging in the black, the lettering stands off them, the revolvers and ships are solid, the camera's a real one, and the silhouettes are the
// game's 3D fighters with the lights off (a muzzle flash lights them up). The flat scenes are still there for a machine that can't draw this.
// THE WORLD HERE IS THE SCREEN: 1 unit = 1 pixel at z = 0, (0, 0, 0) = the middle. So at(px, py, z) puts something where the flat one had it.
// (The kit: 50-intro-kit-3d.js.)
{
const { add, sub, nrm, mix, grid, ball, tube, plate, PI2 } = R3.kit, box = IK3.boxTo, QT = Math.PI / 2;
const RT = 0.35, LF = Math.PI - 0.35, D0 = 900;
const ENV = { L: [-0.3, -0.45, 0.85], dk: '#5a4a66', w: 2.2, ink: '#000000' }, STEEL = { L: [-0.4, -0.8, 0.45], dk: '#4a4a5c', w: 2.4, ink: '#000000', rim: '#ffffff', rimA: 0.35 };
const at = (x, y, z = 0) => { const k = 1 - z / D0; return [(x - W / 2) * k, (y - H / 2) * k, z]; };                     // the point z deep that's at x, y on the screen when the camera's square on
const cam = (u, yaw, pitch = [0.04, 0.04], zoom = [1, 1], to = [0, 0, 0]) => IK3.shot(to, lerp(zoom[0], zoom[1], u), 0.76 * lerp(yaw[0], yaw[1], u), lerp(pitch[0], pitch[1], u), D0);
const R = (x, y, w, h) => ({ x: W * x, y: H * y, w: W * w, h: H * h });                                               // a frame, in parts of the screen
const wrap = (v, n) => ((v % n) + n) % n;

// ================ THE PANELS ================
const cube = col => IK3.box('tk' + col, -50, -50, -50, 50, 50, 50, col);
const slab = (x, y, w, h, z, col, o = {}) => { if (w <= 1 || h <= 1) return; const k = 1 - z / D0; IK3.put(cube(col), at(x + w / 2, y + h / 2, z), { ...o, sx: w * k / 100, sy: h * k / 100, sz: (o.deep || 60) / 100 }); };
// a colour panel cut into n STRIPS, each its own slab at its own depth, shooting into place one after another as the shot opens
function strips(b, col, n, vert, bar, t, seed = 1, z = -190) {
  for (let i = 0; i < n; i++) { const k = iEase.out(iseg(t, i * 0.022, i * 0.022 + 0.2)), zi = z + (n > 1 ? (ih(i, seed) - 0.5) * 120 : 0), d = i % 2 ? 1 - k : 0;
    if (vert) slab(b.x + b.w * i / n + bar / 2, b.y + b.h * d, b.w / n - bar, b.h * k, zi, col); else slab(b.x + b.w * d, b.y + b.h * i / n + bar / 2, b.w * k, b.h / n - bar, zi, col); }
}
// a GRID of tiles, some lighter, flipping over as they land
function tiles(b, cols, rows, col, lite, seed, t) {
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const r = ih(i * 7 + j, seed), k = iEase.out(iseg(t, r * 0.16, r * 0.16 + 0.22)); if (k > 0) slab(b.x + b.w * i / cols + 5, b.y + b.h * j / rows + 5, b.w / cols - 10, b.h / rows - 10, -170 - 130 * ih(i * 7 + j, seed + 1) - 300 * (1 - k), r < 0.4 ? lite : col, { deep: 40, ry: (1 - k) * 2.4 }); }
}
// tilted square FRAMES, one behind another
const ringM = col => IK3.mesh('tkRing' + col, K => { box(K, -50, -50, -4, 50, -42, 4, col); box(K, -50, 42, -4, 50, 50, 4, col); box(K, -50, -42, -4, -42, 42, 4, col); box(K, 42, -42, -4, 50, 42, 4, col); });
const frames = (x, y, dx, dy, w, h, ang, col, T, n = 4) => { for (let i = 0; i < n; i++) IK3.put(ringM(col), at(x + dx * i, y + dy * i, -330 + i * 75), { sx: w / 100 * 1.25, sy: h / 100 * 1.25, sz: 3, rz: ang + 0.05 * Math.sin(T * 1.4 + i), ry: 0.12 * Math.sin(T * 1.1 + i * 0.8) }); };

// ================ THE LETTERING ================
const sheetM = () => IK3.mesh('tkSheet', K => grid(K, 1, 1, (i, r) => [(i - 0.5) * 100, (r - 0.5) * 100, 0], '#ffffff', { mode: 9, ol: 0, uv: (i, r) => [i, r, 9] }));
const wordTex = txt => { ctx.save(); ctx.font = `900 150px ${K5F}`; const w = Math.ceil(ctx.measureText(txt).width) + 24; ctx.restore(); const t = IK3.tex('tkW' + txt, w, 160, c => { c.font = `900 150px ${K5F}`; c.fillStyle = '#ffffff'; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText(txt, 12, 84); }); t.r = t.cv.width / t.cv.height; return t; };
const words = new Map(), wordOf = txt => { let t = words.get(txt); if (!t) words.set(txt, t = wordTex(txt)); return t; };
// a word h tall with its left edge at x, y (screen), standing z deep: cut out of a solid block
function word(txt, x, y, h, z, col, side, o = {}) {
  const t = wordOf(txt), k = 1 - z / D0, w = h * t.r, ry = o.ry || 0, c = at(x + w / 2, y + h / 2, z), nn = [-Math.sin(ry), 0, Math.cos(ry)], N = o.thick || 7;
  for (let i = 0; i <= N; i++) IK3.put(sheetM(), add(c, nn, (i - N) * 5), { tex: t, sx: w * k / 100, sy: h * k / 100, tint: i === N ? col : side, tk: 1, line: 0, ry, rz: o.rz || 0 });
}
const copyTex = (seed, low) => IK3.tex('tkCopy' + seed + low, 1500, 900, c => { c.fillStyle = '#ffffff'; c.textBaseline = 'top'; c.textAlign = 'left'; for (let i = 0; i < 9; i++) { c.font = `bold ${24 + Math.floor(ih(i, seed) * 14)}px ${K5F}`; c.fillText(K5COPY[(i * 3 + seed) % K5COPY.length], ih(i, seed + 1) * 640, 10 + i * 98 + low * 48); } });
// the scattered copy: two sheets of small print at two depths, and the big title words in front of them
function type(b, seed, t, o = {}) {
  const { ink = '#000000', side = '#2a2030', big = true, drift = 0, al = 0.85 } = o;
  for (const [j, z] of [[0, -120], [1, -45]]) { const k = 1 - z / D0, d = drift * (j ? 1 : 0.45); IK3.put(sheetM(), at(b.x + b.w * (j ? 0.56 : 0.44) - d, b.y + b.h / 2, z), { tex: copyTex((seed + j * 5) % 6, j), sx: b.w * 0.86 * k / 100, sy: b.h * 0.94 * k / 100, tint: ink, tk: 1, line: 0, al }); }
  if (big) { const e = iEase.out(iseg(t, 0.03, 0.35)); word('DOODLE', b.x + b.w * 0.05 - drift - 260 * (1 - e), b.y + b.h * 0.4, b.h * 0.23, -70, ink, side); word('BROTHERS', b.x + b.w * 0.36 + drift * 0.6 + 260 * (1 - e), b.y + b.h * 0.67, b.h * 0.23, -20, ink, side); }
}

// ================ THE SILHOUETTES ================
// one of the cast with the lights off: their shadow on the panels behind, a thin edge of light, and the real 3D body under the black. lit: how far the lights are up
let bareC = null; const LOOK = ch => ch === 'COLTEN' ? { look: bareC || (bareC = { ...lookFor('COLTEN', 0), bolter: false }) } : {};
function dark(ch, x, y, s, th, pz, o) {
  const { lit = 0, rim = '#ffffff', rimA = 0.85, cast = 0.32, castX = 44, castY = 22, col = '#000000', solid } = o, q = { still: true, noScythe: true, ...LOOK(ch), ...o }, r = FIG_OUTLINE * s * 0.75 + 1.6;
  if (cast > 0) IK3.flat(ch, x + castX, y + castY, s * 0.97, th, pz, { ...q, tint: '#000000', alpha: cast });
  if (rimA > 0) IK3.flat(ch, x - r, y - r * 0.7, s, th, pz, { ...q, tint: rim, alpha: rimA });
  if (!lowQuality() || lit > 0.1) IK3.flat(ch, x, y, s, th, pz, q); const a = solid || lowQuality() && lit <= 0.1 ? 1 : 0.94 * (1 - lit); if (a > 0.01) IK3.flat(ch, x, y, s, th, pz, { ...q, tint: col, alpha: a });
}
// ...standing in the world (feet at p)
const sil = (ch, p, s, yaw, pz, o = {}) => { const q = IK3.P(p); if (!q.on) return null; const S = s * q.k, th = IK3.turn(yaw); dark(ch, q.x, q.y, S, th, pz, o); return { x: q.x, y: q.y, s: S, th, p, yaw, ch, pz, k: q.k, size: s }; };
// ...or close, their head at a place on the screen
const near = (ch, s, th, pz, x, y, o = {}) => { const t = IK3.tips(ch, 0, 0, s, th, pz, { ...LOOK(ch), ...o }); dark(ch, x - t.head.x, y - t.head.y, s, th, pz, { castX: 60, castY: 30, ...o }); return { x, y, r: t.head.r, ch, th, s }; };
const walk = (ph, base) => k5Walk(ph, base);

// ================ THE HARDWARE ================
const disc = (K, c, r, col, o = {}) => grid(K, o.C || 28, 2, (i, k) => { const a = i / (o.C || 28) * PI2; return [c[0] + Math.cos(a) * r * k / 2, c[1] + Math.sin(a) * r * k / 2, c[2]]; }, col, { wrap: true, ctr: [c[0], c[1], c[2] - 40], ol: 0, ...o.o });
// THE REVOLVER: muzzle toward +x, the same size as the flat one (the barrel's 92 long)
const IRON = { iron: ['#50505e', '#6a6a7a', '#5a3424'], chrome: ['#c8ccd6', '#e6e9f0', '#e8c81e'] };
const gunK = kind => K => { const [a, b, g] = IRON[kind], M = { mode: 3 };
  tube(K, [[0, -3, 0], [92, -3, 0]], () => 7.5, a, { C: 16, R: 6, ...M }); tube(K, [[2, 7, 0], [74, 7, 0]], () => 4, a, { C: 10, R: 4, ...M }); box(K, 0, -12.5, -2.4, 90, -9, 2.4, b, M); box(K, 82, -18, -1.6, 90, -12, 1.6, b, M); disc2(K, 92.4, 5, '#050508');
  box(K, -36, -21, -6, 6, -15, 6, a, M); box(K, -44, -19, -7, -34, 14, 7, a, M); box(K, -38, 14, -6, 4, 19, 6, a, M);
  plate(K, [[-50, -20], [-41, -20], [-44, -8], [-52, -11]], [0, 0, 0], [1, 0, 0], [0, 1, 0], 6, b, M);                                  // hammer
  plate(K, [[-36, 8], [-46, -12], [-58, -6], [-78, 46], [-52, 54], [-40, 28]], [0, 0, 0], [1, 0, 0], [0, 1, 0], 13, g);                  // grip
  tube(K, u => { const q = Math.PI * u; return [-20 + Math.cos(q) * 13, 19 + Math.sin(q) * 13, 0]; }, () => 2.4, a, { C: 8, R: 14, ...M }); tube(K, [[-20, 19, 0], [-17, 27, 0]], () => 1.8, b, { C: 6, R: 3, ...M }); }, gunM = kind => IK3.mesh('tkGun' + kind, gunK(kind));
const disc2 = (K, x, r, col) => grid(K, 14, 2, (i, k) => { const a = i / 14 * PI2; return [x, -3 + Math.cos(a) * r * k / 2, Math.sin(a) * r * k / 2]; }, col, { wrap: true, ctr: [x - 30, -3, 0], ol: 0, mode: 1 });
const drumK = kind => K => { const [a, b] = IRON[kind]; tube(K, [[-33, 0, 0], [3, 0, 0]], (u, v) => 15, b, { C: 24, R: 4, mode: 3 }); for (let i = 0; i < 6; i++) { const q = i / 6 * PI2; tube(K, [[-20, Math.cos(q) * 13.2, Math.sin(q) * 13.2], [4, Math.cos(q) * 13.2, Math.sin(q) * 13.2]], () => 3.4, '#1a1a22', { C: 8, R: 2 }); } }, drumM = kind => IK3.mesh('tkDrum' + kind, drumK(kind));
// put one down; gives back where its muzzle is. ang: the barrel down (+) or up (-)
function gun(p, s, yaw, ang = 0, o = {}) {
  const kind = o.kind || 'iron', r = { s, ry: yaw, rz: ang, line: o.line ?? 1, tint: o.tint, tk: o.tk }, c = Math.cos(ang), n = Math.sin(ang), W3 = (x, y) => add(p, [(x * c - y * n) * Math.cos(yaw) * s, (x * n + y * c) * s, (x * c - y * n) * Math.sin(yaw) * s]);
  IK3.put(gunM(kind), p, r); IK3.put(drumM(kind), W3(0, -1), { ...r, rx: 0 }); return W3(100, -3);
}
// THE HAND ROUND IT, in the gun's own space: the palm behind the grip, three fingers curled round the front, one on the trigger, the thumb over the top
const SKIN = { AIDEN: '#e9e3d0', COLTEN: '#2c3036', HUNTER: '#dda07c' }, PALM = [-63, 12];
const fistK = ch => K => { const c = SKIN[ch] || '#111116', F = (pts, r) => tube(K, pts, () => r, c, { C: 12, R: 14, round: 1, ol: 0.7 });
  ball(K, [-63, 13, 5], [16, 23, 13], c, { C: 20, R: 14 }); F([[-90, 9, 1], [-76, 11, 3], [-62, 13, 4]], 13);
  for (let i = 0; i < 3; i++) { const y = 11 + i * 13, x = -i * 4.5; F([[-60 + x, y, 13], [-47 + x, y + 1, 15], [-35 + x, y + 1, 9], [-32 + x, y + 1, -4], [-42 + x, y, -13]], 6.9 - i * 0.4); }
  F([[-60, 0, 11], [-44, 1, 13.5], [-29, 10, 9], [-19, 20, 2]], 5.6); F([[-66, -2, 2], [-60, -9, -6], [-46, -9, -11], [-34, -6, -11]], 5.8); };
// ...in somebody's hand. It's PART OF THEIR BODY (see fig.hold in 46): the same depth, size, ink line, shadow and light as the arm it's on. k: gun to body size. ang: the kick of a shot
const HELD = { AIDEN: 0.245, COLTEN: 0.265, HUNTER: 0.305 }, sized = (key, make, k) => { const M = R3.kit.mesh(key + k, make); if (!M.sized) { M.sized = true; for (let i = 0; i < M.V.length; i += R3.F) for (let q = 0; q < 3; q++) M.V[i + q] *= k; M.lo = M.lo.map(v => v * k); M.hi = M.hi.map(v => v * k); } return M; };   // (made to size, so the ink line round it is as thick as his own)
const held = (ch, ang = 0) => { const k = HELD[ch]; return { hold: { parts: [[sized('tkFist' + ch, fistK(ch), k), 0, 0], [sized('tkGun', gunK('iron'), k), 0, 0], [sized('tkDrum', drumK('iron'), k), 0, -1]], palm: PALM, k, ang, tip: [100, -3] } }; };
const muzzle = (a, ang = 0) => { const e = IK3.tips(a.ch, a.x, a.y, a.s, a.th, a.pz, { noScythe: true, ...LOOK(a.ch), ...held(a.ch, ang) }).end; return IK3.un(e.x, e.y, IK3.P(a.p).z - 14); };
const bang = (p, s, a = 1) => { const q = IK3.P(p); if (!q.on || a <= 0) return; FX3.glow(q.x, q.y, 190 * s * q.k, 190 * s * q.k, '#ffb01a', 0.8 * a); k5Flash(q.x, q.y, s * q.k * 1.25, a); };
const shots = (t, from, to, gap) => { if (t < from || t > to) return 0; const q = (t - from) % gap; return 1 - iseg(q, 0.03, 0.17); };                       // how bright the gun is right now (it goes off every gap seconds)
const puffs = (p, s, k, seed) => { if (k <= 0) return; for (let i = 0; i < 8; i++) { const an = ih(i, seed) * PI2, d = k * 105 * s * (0.35 + ih(i, seed + 1)); IK3.put(IK3.cloud(i % 5), add(p, [Math.cos(an) * d, Math.sin(an) * d * 0.7 - 26 * k * s, (ih(i, seed + 3) - 0.5) * 150 * s * k]), { s: (0.22 + 0.4 * ih(i, seed + 2)) * s * (0.35 + k), ry: i + k, rz: k * 0.5 * (i % 2 ? 1 : -1), line: 0 }); } };
const SMOKE = { L: [-0.3, -0.8, 0.5], dk: '#9aa8c8' };
// one round, nose toward +x
const roundM = () => IK3.mesh('tkRound', K => { tube(K, [[-16, 0, 0], [8, 0, 0]], () => 6, '#d8a040', { C: 14, R: 3, mode: 3, round: 1 }); ball(K, [9, 0, 0], [13, 5.6, 5.6], '#b06a3a', { C: 14, R: 10, mode: 3 }); });
// THE CYLINDER, end on, as big as the screen
const bigDrum = () => IK3.mesh('tkBig', K => { tube(K, [[0, 0, -210], [0, 0, 0]], u => 230 - 7 * Math.pow(Math.max(0, u - 0.9) * 10, 2), '#b8c0cc', { C: 44, R: 14, mode: 3 }); disc(K, [0, 0, 0], 223, '#d6dae2', { C: 44 }); for (let i = 0; i < 6; i++) { const a = i / 6 * PI2, x = Math.cos(a) * 134, y = Math.sin(a) * 134; disc(K, [x, y, 1.5], 57, '#16161e'); const b = a + Math.PI / 6; tube(K, [[Math.cos(b) * 226, Math.sin(b) * 226, -170], [Math.cos(b) * 226, Math.sin(b) * 226, -14]], () => 24, '#5a6270', { C: 10, R: 4 }); } disc(K, [0, 0, 1.5], 30, '#3a3a46'); ball(K, [0, 0, 0], [16, 16, 14], '#e8ecf4', { mode: 3 }); });
const bigRound = () => IK3.mesh('tkBigR', K => { tube(K, [[0, 0, -90], [0, 0, 6]], () => 50, '#d8a040', { C: 26, R: 4, mode: 3 }); disc(K, [0, 0, 6], 50, '#e8b858'); disc(K, [0, 0, 7.5], 40, '#c08a30'); disc(K, [0, 0, 9], 17, '#f4dc90'); });

// THE FIGHTER: nose toward +x, about 230 long
const shipM = (col, trim) => IK3.mesh('tkShip' + col, K => { tube(K, [[-70, 0, 0], [-40, 0, 0], [20, 0, 0], [92, 2, 0]], u => u < 0.12 ? 9 + 40 * u : 14 - 11 * Math.pow((u - 0.12) / 0.88, 1.6), col, { C: 16, R: 18, mode: 3 }); tube(K, [[88, 2, 0], [138, 2, 0]], () => 1.8, trim, { C: 6, R: 2 });
  ball(K, [22, -9, 0], [21, 8, 7], '#5ad0e8', { mode: 3 }); for (const d of [-1, 1]) { plate(K, [[18, 8], [-10, 78], [-28, 78], [-36, 8]].map(([x, z]) => [x, z * d]), [0, 1, 0], [1, 0, 0], [0, 0, 1], 4, col); box(K, -44, -3, d * 76 - 3, 14, 5, d * 76 + 3, trim); tube(K, [[-78, 0, d * 12], [-48, 0, d * 12]], () => 7, trim, { C: 12, R: 3, mode: 3 }); }
  plate(K, [[-34, -8], [-60, -8], [-80, -42], [-66, -42]], [0, 0, 0], [1, 0, 0], [0, 1, 0], 4, trim); });
const WHITE = ['#eef0fa', '#c8323a'], BLACK = ['#1e1e2a', '#6a6a80'], LAV = ['#c8c8f4', '#6a6ad0'];
const ship = (p, s, yaw, C, o = {}) => { const q = IK3.P(add(p, [-Math.cos(yaw) * 84 * s, 0, -Math.sin(yaw) * 84 * s])); if (q.on && !o.cold) FX3.glow(q.x, q.y, 60 * s * q.k, 34 * s * q.k, '#ff9a2a', 0.75 + 0.25 * Math.sin(time * 50)); IK3.put(shipM(...C), p, { s, ry: yaw, rz: o.rz || 0, rx: o.roll || 0 }); };
// THE FREIGHTER: 1000 long, lit windows down its side
const hullM = () => IK3.mesh('tkHull', K => { tube(K, [[-500, 0, 0], [-200, 0, 0], [250, 0, 0], [500, 0, 0]], u => 40 + 170 * Math.pow(Math.sin(Math.min(1, u * 0.86 + 0.08) * Math.PI), 0.6), '#1c1c28', { C: 22, R: 26 }); for (let i = 0; i < 16; i++) { const x = -330 + i * 44, z = 40 + 170 * Math.pow(Math.sin(((x + 511) / 1000 * 0.86 + 0.08) * Math.PI), 0.6) - 8; box(K, x, -34, z - 12, x + 22, -20, z + 3, ih(i, 3) > 0.35 ? '#ffd86a' : '#3a3a4c', { mode: 1 }); box(K, x, 14, z - 12, x + 12, 24, z + 4, ih(i, 5) > 0.5 ? '#ff9a4a' : '#3a3a4c', { mode: 1 }); } for (let i = 0; i < 7; i++) box(K, -300 + i * 96, -240 - 40 * ih(i, 7), -40, -240 + i * 96, -150, 40, i % 2 ? '#2c2c3c' : '#242432'); });
const gateM = () => IK3.mesh('tkGate', K => { const C = '#c8c8f4'; for (const [r, w] of [[170, 34], [72, 12]]) tube(K, u => [Math.cos(u * PI2) * r, Math.sin(u * PI2) * r, 0], () => w, C, { C: 14, R: 48 }); for (let i = 0; i < 6; i++) { const a = i / 6 * PI2; tube(K, [[Math.cos(a) * 76, Math.sin(a) * 76, 0], [Math.cos(a) * 150, Math.sin(a) * 150, 0]], () => 7, '#8a8ae0', { C: 8, R: 2 }); } box(K, -640, -28, -28, -190, 28, 28, C); box(K, 190, -18, -20, 640, 18, 20, C); for (let i = 0; i < 5; i++) box(K, -620 + i * 84, -70, -8, -566 + i * 84, 70, 8, '#6a6ad0'); });
const gearM = () => IK3.mesh('tkGear', K => { const n = 14; tube(K, [[0, 0, -34], [0, 0, 34]], () => 140, '#6a2c08', { C: 34, R: 2 }); disc(K, [0, 0, 34], 140, '#8a3c0c', { C: 34 }); for (let i = 0; i < n; i++) { const a = i / n * PI2, c = Math.cos(a), s = Math.sin(a); plate(K, [[128, -17], [172, -11], [172, 11], [128, 17]], [0, 0, 0], [c, s, 0], [-s, c, 0], 60, '#6a2c08'); } for (let i = 0; i < 5; i++) disc(K, [Math.cos(i / 5 * PI2) * 84, Math.sin(i / 5 * PI2) * 84, 35.5], 25, '#2a1004'); disc(K, [0, 0, 35.5], 38, '#ffb060'); ball(K, [0, 0, 34], [18, 18, 16], '#3a1606', { mode: 3 }); });
const rodM = () => IK3.mesh('tkRod', K => { tube(K, [[-230, 0, 0], [60, 0, 0]], () => 26, '#6a2c08', { C: 18, R: 3, mode: 3, round: 1 }); tube(K, [[50, 0, 0], [260, 0, 0]], () => 13, '#ffd0a0', { C: 14, R: 3, mode: 3, round: 1 }); });
// ribbons that whip about in the wind (coat-tails, hair, smoke): each a line of points for u 0..1
const ribbon = (key, n, f, r, col, o = {}) => IK3.dyn('tk' + key, K => { for (let i = 0; i < n; i++) tube(K, u => f(i, u), u => r(u, i), typeof col === 'function' ? col(i) : col, { C: 6, R: 22, ...o }); });

// ================ THE SHOTS ================ (t: seconds into the shot, u: 0..1 of it, T: the song's clock)
function collage(t, u, T) {                                                            // black... and flashes of the lettering, black on white
  iFill('#000'); const two = t > 1.5; if (!two && !(t > 0.58 && t < 0.92)) return; const b = R(0.14, 0.1, 0.72, 0.8); cam(two ? iseg(t, 1.5, 2) : iseg(t, 0.58, 0.92), two ? [0.5, 0.3] : [-0.55, -0.35], [0.12, 0.05], two ? [1.15, 1.25] : [1, 1.08]);
  strips(b, two ? '#dddddd' : '#ffffff', 1, true, 0, 9); type(b, two ? 7 : 3, 9, { drift: t * 70 - 40, ink: '#111111', side: '#8a8a8a' }); IK3.show(ENV);
}
const WIRES = [[0.45, 0.25, 0.95, 0.25], [0.55, 0, 0.55, 0.85], [0.3, 0.55, 0.9, 0.55], [0.2, 0.8, 0.6, 0.8], [0.62, 0.1, 0.62, 0.9], [0.5, 0.4, 1, 0.4], [0.1, 0.95, 0.5, 0.95]];
function wires(t, u, T) {                                                              // thin orange lines draw themselves across the dark, boxing out the frame; blue creeps in from the corner
  iFill('#000'); cam(iEase.io(u), [0.75, -0.12], [0.3, 0.04], [0.8, 1]);
  WIRES.forEach(([x0, y0, x1, y1], i) => { const k = iEase.io(iseg(t, i * 0.45, i * 0.45 + 0.9)), sh = t * 30 * (i % 2 ? 1 : -1); if (k > 0) slab(W * x0 + sh, H * y0, Math.max(3.5, W * (x1 - x0) * k), Math.max(3.5, H * (y1 - y0) * k), [-260, 60, -120, 160, -340, 220, -40][i], '#d8882c', { deep: 3.5, line: 0 }); });
  const g = iEase.io(iseg(t, 3.4, 4.5)), b = K5B(); if (g > 0) { const w = b.w * g * 0.6, h = b.h * g * 0.5, q = { x: b.x + b.w - w, y: b.y + b.h - h, w, h }; strips(q, K5C.blue, 1, true, 0, 9); if (g > 0.25) type(q, 11, 9, { side: '#17406a' }); } IK3.show(ENV);
}
function heel(t, u, T) {                                                               // CAPTAIN HEEL on the blue: he turns, the gun comes up... BANG, and white smoke blooms
  iFill('#000'); const b0 = K5B(), b = { x: b0.x, y: b0.y + b0.h * 0.12, w: b0.w, h: b0.h * 0.88 }, k = iEase.out(iseg(t, 0, 0.9)), g = iEase.out(iseg(t, 1.4, 2.2)), after = iEase.io(iseg(t, 4.5, 5.6)), f = shots(t, 3.2, 4.6, 0.25);
  cam(iEase.io(u), [-0.42, 0.34], [0.1, -0.02], [1.02, 1.1], [30, 0, 0]); strips(b, K5C.blue, 1, true, 0, 9); type(b, 13, t, { drift: t * 6, side: '#17406a' }); IK3.show(ENV);
  const pz = iLerpPose(K5P.hands, K5P.aim, g), a = sil('AIDEN', at(b.x + b.w * (0.3 - 0.05 * after) - (1 - k) * 420, H * 1.28, 0), 4.4, lerp(1.1, 0.2, g), pz, { rim: '#9ad0ff', lit: 0.9 * f, ...held('AIDEN', -0.06 * f) });
  if (g > 0.08 && a) { const m = muzzle(a, -0.06 * f); if (f > 0) bang(m, 1.5, f); if (t > 3.2) puffs(add(m, [40 + 40 * iseg(t, 3.2, 7), -20, 0]), 1.9, iEase.out(iseg(t, 4.55, 6.2)), 21); puffs(at(b.x + b.w * 0.86, b.y + b.h * 0.62, -40), 1.6, iEase.out(iseg(t, 5, 6.8)), 22); IK3.show(SMOKE); }
  const q = t < 3.6; k5Credit(b0.x + 14, b0.y + 4, q ? 'PLANNED BY' : 'ORIGINAL CONCEPT', q ? 'DOODLE BROTHERS' : 'COLBY', 1, 'left', iseg(t, q ? 0.4 : 3.8, q ? 1 : 4.4));
}
function flip(t, u, T) {                                                               // RED strips: Heel flips through the air across them
  iFill('#000'); const b = R(0.08, 0.06, 0.84, 0.78), k = iseg(t, 0, 3.4), h = Math.sin(k * Math.PI), x = lerp(b.x + b.w * 0.16, b.x + b.w * 0.8, k), y = b.y + b.h * 0.95 - h * 190; cam(iEase.io(u), [0.5, -0.45], [0.16, -0.06], [1.05, 1.12], [(x - W / 2) * 0.22, 0, 0]);
  strips(b, K5C.red, 9, true, 12, t, 17); type(b, 17, t, { drift: t * 20, al: 0.6, side: '#5c080c' }); IK3.show(ENV);
  for (let i = 3; i >= 0; i--) { const q = clamp(k - i * 0.028, 0, 1), hq = Math.sin(q * Math.PI), p = at(lerp(b.x + b.w * 0.16, b.x + b.w * 0.8, q), b.y + b.h * 0.95 - hq * 190, 60), pz = iLerpPose(K5P.crouch, K5P.flip, hq), rot = clamp((q - 0.22) / 0.56, 0, 1) * PI2;
    if (!i) sil('AIDEN', p, 2.5, 0.35, pz, { rot, rim: '#ff9a8a' }); else if (hq > 0.3) { const s = IK3.P(p); IK3.flat('AIDEN', s.x, s.y, 2.5 * s.k, IK3.turn(0.35), pz, { still: true, rot, tint: '#4a0408', alpha: 0.34 - i * 0.08 }); } }
  k5Credit(b.x, b.y + b.h + 10, 'SERIES STORY EDITOR', 'HAILIE', 1, 'left', iseg(t, 0.3, 0.9));
}
function coat(t, u, T) {                                                               // RED: Heel close, tall and black against the strips, coat-tails whipping
  iFill('#000'); const b = R(0.1, 0.04, 0.8, 0.78); cam(u, [-0.35, 0.2], [-0.12, 0], [1.05, 1.15]); strips(b, K5C.red, 8, true, 14, t, 18); IK3.show(ENV);
  IK3.put(ribbon('Coat', 5, (i, v) => at(b.x + b.w * (0.46 + 0.05 * i + v * 0.52) , b.y + b.h * (0.62 + 0.07 * i - v * (0.34 - i * 0.05)) + 34 * v * Math.sin(T * 7 - v * 6 + i), -40 + 130 * v * Math.sin(T * 3 + i)), v => 21 * (1 - v * 0.6), '#0c0c12'), [0, 0, 0]); IK3.show({ ...ENV, rim: '#ff8a7a', rimA: 0.7, w: 1 });
  near('AIDEN', 7, IK3.turn(lerp(2.75, 2.25, iEase.io(u))), { ...IP.stand, armA: [0.4, -0.6] }, b.x + b.w * 0.42 + u * 30, b.y + b.h * 0.3, { rim: '#ffb0a0', wind: 8 }); k5Credit(b.x, b.y + b.h + 10, 'ORIGINAL CHARACTER DESIGN', 'COLTEN', 1, 'left', iseg(t, 0.2, 0.8));
}
function iron(t, u, T) {                                                               // the revolver, close, a green slash cutting across
  iFill('#000'); const b = R(0.1, 0.04, 0.8, 0.78); cam(iEase.out(u), [-0.65, 0.1], [0.3, 0.02], [0.95, 1.1]); strips(b, '#a8a8a8', 8, true, 10, t, 19); IK3.show(ENV); gun(at(b.x + b.w * 0.43, b.y + b.h * 0.54, 40), 4.1, 0.25, -0.42 + u * 0.1); IK3.show(STEEL);
  const k = iEase.out(iseg(t, 0.1, 0.4)); if (k > 0) { IK3.put(cube('#7cf04a'), at(W * (0.5 - 0.8 * (1 - k)), H * 0.43, 250), { sx: 17 * k, sy: 0.4, sz: 0.4, rz: -0.55 }); IK3.show(ENV); } k5Credit(b.x, b.y + b.h + 10, 'ORIGINAL CHARACTER DESIGN', 'COLTEN');
}
function stride(t, u, T) {                                                             // YELLOW bands: HAILIE's legs striding through, the lettering sliding behind
  iFill('#000'); const b = R(0.06, 0.1, 0.88, 0.8); cam(iEase.io(u), [-0.45, 0.4], [-0.1, 0.05], [1, 1.1], [60 * u, 0, 0]); strips(b, K5C.yellow, 6, false, 10, t, 23); type(b, 23, t, { drift: t * 34, side: '#6a5e08' }); IK3.show(ENV);
  sil('HAILIE', at(b.x + b.w * (0.42 + u * 0.24), b.y + b.h * 1.02, 60), 5.2, 0.3, walk(t * 4.5), { rim: '#fff6a0', wind: -5 }); k5Credit(b.x + 6, b.y - 36, 'MECHANICAL DESIGNER', 'HUNTER', 1, 'left', iseg(t, 0.2, 0.8));
}
function hair(t, u, T) {                                                               // YELLOW: Hailie close, her hair whipping past in black and white
  iFill('#000'); const b = R(0.06, 0.1, 0.88, 0.8); cam(u, [0.4, 0.05], [0.05, 0], [1.05, 1.15]); strips(b, K5C.yellow, 5, false, 10, t, 24); IK3.show(ENV); near('HAILIE', 7, IK3.turn(lerp(2.0, 2.6, iEase.io(u))), IP.stand, b.x + b.w * 0.6, b.y + b.h * 0.45, { rim: '#fff6a0', wind: 13, lift: 2 });
  IK3.put(ribbon('Hair', 9, (i, v) => at(b.x + b.w * (0.74 - v * 0.78), b.y + b.h * (0.1 + i * 0.085) - 70 * Math.sin(v * 2.6) + 26 * v * Math.sin(T * 6 - v * 5 + i * 0.7), 110 + 170 * v * Math.sin(i * 1.9 + T * 1.6)), v => 8 * Math.sin(Math.min(1, v + 0.12) * Math.PI) + 0.6, i => i % 2 ? '#ffffff' : '#0c0c12'), [0, 0, 0], { line: 0.5 }); IK3.show(ENV); k5Credit(b.x + 6, b.y - 36, 'SET DESIGNER', 'OLD MAN');
}
function drum(t, u, T) {                                                               // the CYLINDER spinning, chrome, the rounds dropping home; a bar of teal
  iFill('#000'); const b = R(0.06, 0.1, 0.88, 0.8), sp = t * 3.4, c = at(b.x + b.w * 0.55, b.y + b.h * 0.55, 30); cam(iEase.io(u), [-0.75, 0.25], [0.28, 0.04], [0.95, 1.12]); strips(b, '#7e868e', 4, false, 10, t, 26); IK3.put(cube('#3ad8d0'), at(b.x + b.w * 0.2, b.y + b.h * 0.3, -90), { sx: 6.2 * iEase.out(iseg(t, 0, 0.3)) + 0.01, sy: 0.62, sz: 0.4, rz: -0.4 }); IK3.show(ENV);
  IK3.put(bigDrum(), c, { rz: sp }); for (let i = 0; i < 6; i++) { const a = i / 6 * PI2 + sp, k = iEase.out(iseg(t, 0.08 + i * 0.16, 0.3 + i * 0.16)); if (k > 0) IK3.put(bigRound(), add(c, [Math.cos(a) * 134, Math.sin(a) * 134, 4 + 420 * (1 - k)]), {}); } IK3.show(STEEL); k5Credit(b.x + 6, b.y - 36, 'SET DESIGNER', 'OLD MAN');
}
function three(t, u, T) {                                                              // RED: three revolvers firing in turn, left to right
  iFill('#000'); const b = R(0.04, 0.08, 0.92, 0.84), M = []; cam(iEase.io(u), [0.55, -0.35], [0.12, 0], [0.98, 1.06]); strips(b, '#a81a20', 3, false, 8, t, 27); word('DOODLE BROTHERS', b.x + b.w * 0.24, b.y + b.h - 74, 74, -60, '#000000', '#5c080c'); IK3.show(ENV);
  for (let i = 0; i < 3; i++) { const q = t > i * 0.35 ? (t - i * 0.35) % 0.7 : 9, kick = 1 - iseg(q, 0, 0.25); M.push([gun(at(b.x + b.w * (0.22 + i * 0.25) - 26 * kick, b.y + b.h * (0.2 + i * 0.28), 60), 2, 0.42, 0.2 - 0.3 * kick), 1 - iseg(q, 0.04, 0.16)]); } IK3.show(STEEL); for (const [p, a] of M) bang(p, 1.7, a);
}
function barrels(t, u, T) {                                                            // RED panels: HUNTER's guns, pointed straight at us
  iFill('#000'); const b = R(0.2, 0.04, 0.6, 0.92), M = []; cam(iEase.io(u), [-0.5, 0.12], [0.18, 0], [0.95, 1.1]); strips(b, '#a81a20', 3, true, 10, t, 28);
  { const w = wordOf('DOODLE BROTHERS'); for (let i = 0; i < 6; i++) IK3.put(sheetM(), at(b.x + b.w + 46, H / 2, -60 + i * 5), { tex: w, sx: 6.4, sy: 6.4 / w.r, rz: QT, tint: i === 5 ? '#c8202a' : '#5c080c', tk: 1, line: 0 }); } IK3.show(ENV);
  for (let i = 0; i < 3; i++) { const p = at(b.x + b.w * (0.18 + i * 0.32), b.y + b.h * (0.36 + i * 0.12) - u * 30, 0), d = sub(IK3.C.eye, p); M.push(gun(p, 2.6 + i * 0.3, Math.atan2(d[2], d[0]) + 0.1 - i * 0.1, Math.atan2(d[1], Math.hypot(d[0], d[2])) + 0.05)); } IK3.show(STEEL); if (t > 1.2) { bang(M[2], 2.6, 1 - iseg(t, 1.3, 1.6)); iFlash('#ffe9a0', 0.5 * (1 - iseg(t, 1.2, 1.36))); }
}
function spar(t, u, T) {                                                               // BLUE grid: Heel fighting - a kick, then the guard
  iFill('#000'); const b = R(0.08, 0.06, 0.84, 0.86), one = t < 1.08; cam(one ? iseg(t, 0, 1.08) : iseg(t, 1.08, 2.08), one ? [-0.5, 0.1] : [0.55, 0.2], [0.08, -0.02], [1, 1.1]); tiles(b, 6, 4, '#3a3ad8', '#f0f0ff', 31, t); type(b, 29, t, { al: 0.75, side: '#16166a' }); IK3.show(ENV);
  const k = iEase.out(iseg(t, 0.2, 0.42)), pz = one ? iLerpPose(K5P.guard, IP.kick, k) : iLerpPose(IP.punch, K5P.guard, iEase.out(iseg(t, 1.6, 2))), a = sil('AIDEN', at(b.x + b.w * (one ? 0.42 : 0.58), b.y + b.h * 1.05, 50), 4, one ? 0.25 : Math.PI - 0.25, pz, { rim: '#c8c8ff', lit: 0.55 * (one ? k * (1 - iseg(t, 0.42, 0.7)) : 1 - iseg(t, 1.08, 1.4)) });
  if (one && k > 0.5 && a) { const h = IK3.tips('AIDEN', a.x, a.y, a.s, a.th, pz), f = h.fA || h.hA; FX3.ring3(f.x, f.y, 150 * iseg(t, 0.3, 0.6), 210 * iseg(t, 0.3, 0.6), 0.2, 20 * (1 - iseg(t, 0.3, 0.6)), '#ffffff', 1 - iseg(t, 0.3, 0.6)); }
}
function crew(t, u, T) {                                                               // quick cuts, the crew on tilted panels: Colten fires, Hailie kicks, Hunter swings
  iFill('#000'); const n = t < 0.75 ? 0 : t < 1.2 ? 1 : 2, q = t - [0, 0.75, 1.2][n], ang = [0.18, -0.2, 0.3][n], [col, line] = [['#d01a10', '#8a0a06'], [K5C.green, '#127a22'], ['#f2d21a', '#9a8410']][n], k = iEase.out(iseg(q, 0, 0.18)); cam(iseg(q, 0, 0.75), [[-0.5, -0.1], [0.5, 0.2], [-0.45, 0.05]][n], [0.1, 0], [1, 1.12]);
  IK3.put(cube(col), [0, 0, -190 - 500 * (1 - k)], { sx: W * 0.0084 * 1.2, sy: H * 0.0072 * 1.2, sz: 0.6, rz: ang + (1 - k) * 0.7 }); for (let i = 0; i < 3; i++) IK3.put(ringM(line), [-190 + i * 120 , -110 + i * 46, -120 + i * 34], { sx: 2.6, sy: 2, sz: 2, rz: ang }); IK3.show(ENV);
  if (n === 0) { const f = shots(t, 0.02, 0.8, 0.25), a = sil('COLTEN', at(W * 0.4, H * 0.97, 60), 3.3, 0.35, K5P.aim2, { rim: '#ffb09a', lit: 0.9 * f, ...held('COLTEN', -0.06 * f) }), m = muzzle(a, -0.06 * f); bang(m, 1.5, f); }
  else if (n === 1) sil('HAILIE', at(W * 0.45, H * 0.97, 60), 3.3, 0.25, iLerpPose(K5P.guard, IP.kick, iEase.out(iseg(q, 0, 0.15))), { rim: '#c8ffc8', wind: -9 });
  else { const pz = iLerpPose(IP.windup, IP.punch, iEase.out(iseg(q, 0.05, 0.25))), h = iseg(t, 1.42, 1.7), a = sil('HUNTER', at(W * 0.43, H * 0.97, 60), 3.3, 0.3, pz, { rim: '#fff6b0', lit: t > 1.42 ? 0.8 * (1 - h) : 0 }); if (t > 1.42 && a) { const p = IK3.tips('HUNTER', a.x, a.y, a.s, a.th, pz).hA; i2Hit(p.x + 20, p.y, 70, '#ffffff', 1 - h); } }
}
function space(t, u, T) {                                                              // NAVY: a white wedge, a gate wheels past... then the little fighter crosses, and streaks off
  iFill('#000'); const b = R(0.06, 0.08, 0.88, 0.84); if (t < 0.67) { cam(t / 0.67, [0.45, 0.2], [0.1, 0], [1, 1.1]); strips(b, K5C.navy, 1, true, 0, 9); type(b, 37, t, { al: 0.7, side: '#14144a' }); IK3.show(ENV); IK3.put(cube(K5C.lav), at(b.x + b.w * (0.05 + t * 0.7), b.y + b.h * 0.28, 60), { sx: 7, sy: 0.75, sz: 1.2, rz: -0.18, ry: 0.4 }); IK3.show(ENV); return; }
  if (t < 1.4) { const q = iseg(t, 0.67, 1.4); cam(q, [-0.7, 0.35], [0.24, 0.02], [0.95, 1.05]); strips(b, K5C.navy, 1, true, 0, 9); IK3.show(ENV); IK3.put(gateM(), at(b.x + b.w * (0.56 - q * 0.22), b.y + b.h * 0.5, 20), { rx: T * 1.6, rz: 0.05 }); IK3.show(ENV); return; }
  const k = iseg(t, 1.4, 4.6), go = k > 0.8 ? (k - 0.8) / 0.2 : 0, s = lerp(2.3, 1.0, iEase.io(Math.min(1, k * 1.5))), p = at(lerp(b.x + b.w * 0.2, b.x + b.w * 0.5, iEase.out(Math.min(1, k * 1.4))) - go * go * 1500, b.y + b.h * (0.45 + 0.02 * Math.sin(T * 3)), lerp(170, 20, Math.min(1, k * 1.5))); cam(iEase.io(k), [0.55, -0.3], [0.32, 0.05], [1, 1.04]); strips(b, K5C.navy, 1, true, 0, 9); IK3.show(ENV);
  for (let i = 0; i < 46; i++) { const q = IK3.P(at(b.x + wrap(ih(i, 41) * b.w + t * (30 + 60 * ih(i, 43)), b.w), b.y + 14 + ih(i, 42) * (b.h - 28), -140)); ctx.fillStyle = '#b8b8f0'; ctx.fillRect(q.x, q.y, 1 + 2.4 * ih(i, 44), 1 + 2.4 * ih(i, 44)); }
  if (go > 0) { const a = IK3.P(p), e = IK3.P(at(b.x + b.w * 0.5, b.y + b.h * 0.45, 20)); ctx.strokeStyle = `rgba(255,255,255,${1 - go * 0.7})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(e.x, e.y); ctx.stroke(); } ship(p, s, Math.PI, WHITE, { roll: -0.5 + 0.35 * Math.sin(T * 1.7) + go * 2 }); IK3.show(ENV);
  k5Credit(b.x + b.w * 0.55, b.y + b.h * 0.14, 'ART DIRECTOR', 'HUNTER', 1, 'left', iseg(t, 1.6, 2.2)); k5Credit(b.x + b.w * 0.55, b.y + b.h * 0.72, 'COLOR COORDINATOR', 'HAILIE', 1, 'left', iseg(t, 1.8, 2.4));
}
function traffic(t, u, T) {                                                            // YELLOW and NAVY bands: ships slide past each other, then a giant hull sweeps across and blacks out the frame
  iFill('#000'); const b = R(0.06, 0.08, 0.88, 0.84), Y = '#a89a10'; cam(iEase.io(u), [-0.4, 0.3], [0.22, 0.02], [1, 1.05]); slab(b.x, b.y, b.w, b.h, -260, K5C.navy); slab(b.x, b.y + b.h * 0.04, b.w * iEase.out(iseg(t, 0, 0.3)), b.h * 0.3, -190, Y); slab(b.x, b.y + b.h * 0.66, b.w * iEase.out(iseg(t, 0.06, 0.36)), b.h * 0.3, -190, Y); IK3.show(ENV);
  ship(at(b.x + b.w * (1.1 - t * 0.25), b.y + b.h * 0.19, 0), 1.25, Math.PI, BLACK, { roll: -0.45 }); ship(at(b.x + b.w * (-0.2 + t * 0.2), b.y + b.h * 0.81, 60), 1.35, 0, BLACK, { roll: 0.45 }); if (t > 2.2) ship(at(b.x + b.w * (1.4 - (t - 2.2) * 0.4), b.y + b.h * 0.5, 150), 1.6, Math.PI, LAV, { roll: -0.4 }); IK3.show({ ...ENV, rim: '#fff6a0', rimA: 0.4 });
  k5Credit(b.x + 30, b.y + b.h * 0.4, 'DIRECTOR OF PHOTOGRAPHY', 'COLBY', 1, 'left', iseg(t, 0.3, 0.9)); k5Credit(b.x + 30, b.y + b.h * 0.5 + 6, 'SOUND DIRECTOR', 'COLTEN', 1, 'left', iseg(t, 0.5, 1.1));
  if (t > 3.1) { IK3.put(hullM(), at(b.x + b.w * (2.0 - (t - 3.1) * 1.5), b.y + b.h * 0.55, 240), { s: 1.75, rx: -0.12 }); IK3.show({ ...ENV, rim: '#8a8ae0', rimA: 0.3 }); } iFill(`rgba(0,0,0,${iseg(t, 3.98, 4.15)})`);
}
function leap(t, u, T) {                                                               // PINK grid: Heel leaps straight through the title
  iFill('#000'); const b = R(0.08, 0.06, 0.84, 0.86), k = iEase.io(u); cam(u, [0.5, -0.3], [0.1, -0.04], [1, 1.1]); tiles(b, 6, 4, '#e8687a', '#ffe8ec', 44, t); type(b, 45, t, { side: '#7a2434' }); IK3.show(ENV);
  sil('AIDEN', at(lerp(b.x + b.w * 0.14, b.x + b.w * 0.86, u), b.y + b.h * 0.82 - Math.sin(u * Math.PI) * 140, lerp(-10, 200, k)), 3.4, 0.45, IP.leap, { rim: '#ffd8de', wind: -10 });
}
function brawl(t, u, T) {                                                              // CREAM grid: a red blur of a fight, brush-stroke slashes
  iFill('#000'); const b = R(0.08, 0.06, 0.84, 0.86), n = Math.floor(t / 0.42), q = t - n * 0.42, k = iEase.out(iseg(q, 0.06, 0.18)), A = n % 2 === 0, hit = 1 - iseg(q, 0.16, 0.4), y = b.y + b.h * 1.0, RED = '#a01010'; cam(iEase.io(u), [-0.55, 0.5], [0.12, 0], [1.02, 1.16]); tiles(b, 7, 5, K5C.cream, '#fff4dc', 46, t); type(b, 47, t, { al: 0.7, big: false }); IK3.show(ENV);
  const blow = [IP.punch, IP.kick, IP.palm][n % 3], swing = iLerpPose(IP.windup, blow, k), reel = iLerpPose(K5P.guard, IP.hurt, k), o = { col: RED, rim: '#ffffff', lit: 0.12 }; sil('HUNTER', at(b.x + b.w * 0.64 + (A ? 26 * k : 0), y, 20), 3, Math.PI - 0.3, A ? reel : swing, o); sil('AIDEN', at(b.x + b.w * 0.4 - (A ? 0 : 26 * k), y, 60), 3, 0.3, A ? swing : reel, o);
  for (let i = 0; i < 6; i++) { const ph = (t * 1.6 + i * 0.37) % 1, p = IK3.P(at(b.x + b.w * (0.2 + 0.12 * i), b.y + b.h * (0.3 + 0.1 * (i % 3)), -80 + i * 55)); IK3.slash(p.x, p.y, (130 + i * 20) * p.k, -2 + i, -0.6 + i, '#d01818', 0.85 * (1 - ph), i % 2 ? -1 : 1, 0.6, -0.4 + i * 0.2); } if (q > 0.12) { const p = IK3.P(at(b.x + b.w * 0.52, b.y + b.h * 0.56, 60)); FX3.ring3(p.x, p.y, 200 * (1 - hit), 260 * (1 - hit), 0.2, 20 * hit, '#ffffff', hit); }
}
function smoke(t, u, T) {                                                              // NAVY strips over rippling water: HUNTER in profile, a cigarette's smoke curling
  iFill('#000'); const b = R(0.1, 0.04, 0.8, 0.86); cam(iEase.io(u), [0.4, -0.1], [0.06, 0], [1.05, 1.15]); strips(b, '#3434a0', 8, true, 10, t, 48); for (let i = 0; i < 12; i++) IK3.put(IK3.mesh('tkGlint', K => ball(K, [0, 0, 0], [70, 5, 5], '#ffffff', { mode: 1 })), at(b.x + 70 + wrap(ih(i, 48) * b.w + t * 60, b.w - 140), b.y + b.h * (0.06 + i * 0.078), -90 + 60 * ih(i, 49)), { sx: 0.7 + 0.5 * Math.sin(T * 3 + i), line: 0 }); IK3.show(ENV);
  const hd = near('HUNTER', 7.5, IK3.turn(lerp(2.5, 2.95, u)), IP.stand, b.x + b.w * 0.65, b.y + b.h * 0.37, { rim: '#b8b8ff', wind: 4 }), x = hd.x - hd.r * 1.65, y = hd.y + hd.r * 0.62, L = W / 2, z = 60, tip = IK3.P(at(x, y, z));
  IK3.put(ribbon('Cig', 1, (i, v) => mix(at(x, y, z), at(x + hd.r * 0.75, y - 6, z - 20), v), () => 5, '#ffffff'), [0, 0, 0]); IK3.put(ribbon('Smk', 2, (i, v) => at(x + Math.sin(v * 9 + T * 2 + i * 2) * 44 * v + i * 10, y - v * 330, z + 60 * v * Math.cos(v * 7 + T + i)), (v, i) => (7 - i * 2.5) * Math.sin(Math.min(1, v * 0.94 + 0.06) * Math.PI) + 0.4, '#dcdcf4', { mode: 1, R: 34 }), [0, 0, 0], { line: 0, al: 0.8 }); IK3.show(ENV); iGlow(tip.x, tip.y, 26, '#ff6a1a', 0.8 + 0.2 * Math.sin(T * 9));
  k5Credit(b.x, b.y + b.h + 6, 'MUSIC COMPOSED BY', 'THE DOODLE BROTHERS', 1, 'left', iseg(t, 0.8, 1.4));
}
function boot(t, u, T) {                                                               // NAVY: a boot swings through; then the big gun, chrome and yellow
  iFill('#000'); const b = R(0.1, 0.04, 0.8, 0.86), one = t < 0.9; cam(one ? t / 0.9 : iEase.out(iseg(t, 0.9, 1.82)), one ? [-0.5, 0] : [0.75, 0.15], [0.05, 0], [1, 1.12]); strips(b, one ? '#3434a0' : '#8a8a8a', 8, true, 10, one ? t : t - 0.9, 50);
  if (one) { type(b, 49, t, { al: 0.7, side: '#14144a' }); IK3.show(ENV); sil('AIDEN', at(b.x + b.w * 0.34, b.y + b.h * 1.36, 90), 4.8, 0.55, iLerpPose(K5P.guard, IP.kick, iEase.out(iseg(t, 0, 0.3))), { rim: '#b8b8ff' }); }
  else { IK3.show(ENV); IK3.put(cube('#f2e21a'), at(b.x + b.w * 0.66, b.y + b.h * 0.3, -70), { sx: 4.4, sy: 1.6, sz: 0.5, rz: -0.5 }); IK3.show(ENV); gun(at(b.x + b.w * 0.42, b.y + b.h * 0.56, 60), 4.6, 0.3, -0.5 + 0.12 * iseg(t, 0.9, 1.8), { kind: 'chrome' }); IK3.show({ ...STEEL, rimA: 0 }); }
  k5Credit(b.x, b.y + b.h + 6, 'MUSIC COMPOSED BY', 'THE DOODLE BROTHERS');
}
function slouch(t, u, T) {                                                             // PURPLE: Heel stands tall, hands in his pockets; credits roll in on the black
  iFill('#000'); const b = R(0.64, 0.04, 0.28, 0.92), k = iEase.out(iseg(t, 0, 1.2)); cam(iEase.io(u), [-0.5, 0.16], [0.12, 0], [0.98, 1.04], [100, 0, 0]); strips(b, K5C.purple, 1, true, 0, t); IK3.show(ENV);
  sil('AIDEN', at(b.x + b.w * 0.5, b.y + b.h * 1.03 + (1 - k) * 260, 40), 3.5, lerp(1.2, 2.3, iEase.io(u)), { ...K5P.hands, lean: -0.05 + 0.03 * Math.sin(T) }, { rim: '#e6c0ff', wind: 4 });
  k5Credit(W * 0.12, H * 0.2, 'MUSIC PRODUCER', 'COLBY', 1, 'left', iseg(t, 0.5, 1.1)); k5Credit(W * 0.12, H * 0.38, 'MUSIC DIRECTORS', 'HUNTER  &  HAILIE', 1, 'left', iseg(t, 0.8, 1.6)); k5Credit(W * 0.12, H * 0.56, 'PRODUCED BY', 'DOODLE ENTERTAINMENT', 1, 'left', iseg(t, 1.1, 2.0));
}
function legs(t, u, T) {                                                               // RED: Heel's long legs walking out of frame; the theme song's credit
  iFill('#000'); const b = R(0.06, 0.04, 0.44, 0.92); cam(iEase.io(u), [0.4, -0.25], [-0.14, 0], [1, 1.06], [-60, 0, 0]); strips(b, '#d8261a', 1, true, 0, t); IK3.show(ENV); sil('AIDEN', at(b.x + b.w * (0.26 + u * 0.42), b.y + b.h * 1.0, 50), 6.5, 0.3, walk(t * 3.6, K5P.hands), { rim: '#ffb0a0' });
  k5Credit(W * 0.56, H * 0.24, 'OPENING THEME SONG', '"TANK!"', 1, 'left', iseg(t, 0.3, 0.8)); k5Credit(W * 0.56, H * 0.38, 'PERFORMED BY', 'THE DOODLE BROTHERS', 1, 'left', iseg(t, 0.6, 1.3));
}
function hunterFires(t, u, T) {                                                        // YELLOW tilted squares: HUNTER fires, arm out straight
  iFill('#c9b51e'); cam(iEase.io(u), [-0.4, 0.3], [0.06, -0.04], [1, 1.12]); frames(W * 0.28, H * 0.4, 130, 44, 260, 220, -0.35, '#7a6a10', T); IK3.show(ENV); const f = shots(t, 0, 9, 0.4), a = sil('HUNTER', at(W * 0.64 + 10 * f, H * 1.25, 0), 4.6, Math.PI - 0.3, K5P.aim, { rim: '#fff6b0', lit: 0.9 * f, ...held('HUNTER', -0.06 * f) }), m = muzzle(a, -0.06 * f); bang(m, 1.8, f);
}
function hailieRuns(t, u, T) {                                                         // RED tilted squares: HAILIE, standing, a toss of the hair; then on the run
  iFill('#c8281c'); const run = t >= 1.6, q = iseg(t, 1.6, 3.51); cam(run ? q : iseg(t, 0, 1.6), run ? [-0.5, 0.3] : [0.35, -0.1], [0.05, 0], [1, 1.1]); frames(W * 0.34 - (run ? t * 90 - 150 : 0), H * 0.3, 140, 56, 290, 250, -0.3, '#8a1208', T); IK3.show(ENV);
  if (!run) sil('HAILIE', at(W * 0.55, H * 1.05, 40), 3.7, lerp(2.7, 1.5, iEase.io(iseg(t, 0.2, 1.4))), { ...IP.stand, lean: -0.08 - 0.06 * Math.sin(iseg(t, 0.4, 1.2) * Math.PI), armA: [0.6, -1.8], armB: [-0.3, -0.2] }, { rim: '#ffc0b0', wind: 14 * Math.sin(iseg(t, 0.3, 1.4) * PI2), lift: 3 }); else { sil('HAILIE', at(W * (0.3 + q * 0.42), H * 1.02, 40 + 120 * q), 3.8, 0.4, walk(t * 9.5, { ...IP.stand, lean: 0.25 }), { rim: '#ffc0b0', wind: -14 }); IK3.rush(16, '#ffb0a0', 0.4, 63, 2400, 260, 480, 4); }
}
function coltenRuns(t, u, T) {                                                         // TEAL squares: COLTEN's boots, sprinting
  iFill('#1aa8a0'); cam(iEase.io(u), [-0.35, 0.35], [-0.14, 0], [1, 1.08]); frames(W * 0.24 - t * 70, H * 0.3, 140, 50, 260, 230, -0.4, '#0a6a64', T, 5); IK3.show(ENV); sil('COLTEN', at(W * 0.46, H * 1.0 - 14 * Math.abs(Math.sin(t * 11)), 40), 7, 0.35, walk(t * 11, { ...IP.stand, lean: 0.3 }), { rim: '#c0fff8' }); IK3.rush(16, '#d0fffa', 0.4, 67, 2600, 260, 500, 4);
}
function goggles(t, u, T) {                                                            // MAGENTA squares: Colten close, hands up, goggles glinting
  iFill('#c41aa8'); cam(iEase.out(u), [0.5, -0.1], [0.05, 0], [1, 1.12]); for (let i = 0; i < 3; i++) IK3.put(cube('#f0a0e0'), at(W * 0.42 + i * 150, H * 0.4 + i * 54, -260 + i * 80), { sx: 2.5, sy: 2, sz: 0.4, rz: -0.35 + 0.06 * Math.sin(T * 2 + i), ry: 0.2 * Math.sin(T * 1.5 + i) }); IK3.show(ENV);
  const hd = near('COLTEN', 7, lerp(0.75, 1.3, iEase.out(u)), { ...IP.stand, armA: [2.4, -1.4], armB: [2.2, -1.2] }, W * 0.5, H * 0.46, { rim: '#ffc8f4' }), g = iseg(t, 0.35, 0.95), c = Math.cos(hd.th), n = Math.sin(hd.th), k = hd.r / 12;
  for (const z of [-4.6, 4.6]) { const x = hd.x + (11 * c - z * n) * k, y = hd.y - 1.5 * k, r = hd.r * 0.27; ctx.save(); ctx.fillStyle = '#f0f0f0'; ctx.beginPath(); ctx.ellipse(x, y, r * (0.35 + 0.65 * n), r, 0, 0, PI2); ctx.fill(); ctx.clip(); ctx.fillStyle = '#ff8ae0'; ctx.fillRect(x - r * 2 + g * r * 4, y - r, r * 0.6, r * 2); ctx.restore(); iGlow(x, y, r * 2.6, '#ffffff', 0.7 * Math.sin(g * Math.PI)); }
}
function stamp(t, u, T) {                                                              // TEAL strips: "DOODLE" stamped in, the fighter loops through and away
  iFill('#000'); const b = R(0.08, 0.08, 0.84, 0.84), k = iseg(t, 0.6, 0.75); cam(iEase.io(u), [-0.35, 0.4], [0.12, -0.03], [1, 1.08]); strips(b, '#1ab0a8', 4, true, 12, t, 69); type(b, 69, t, { ink: '#0a4a46', side: '#127a74', big: false, drift: t * 40 }); if (k > 0) word('"DOODLE"', b.x + b.w * 0.08, b.y + b.h * 0.08, b.h * 0.26, 60 + 420 * (1 - iEase.out(k)), '#000000', '#0a5a54', { thick: 10 }); IK3.show(ENV);
  const a = u * PI2, lp = Math.sin(iseg(u, 0.25, 0.75) * Math.PI), at2 = v => at(b.x + b.w * lerp(0.05, 0.95, v), b.y + b.h * (0.75 - 0.45 * v - 0.32 * Math.sin(iseg(v, 0.25, 0.75) * PI2) * 0.8), lerp(230, -80, v)), p = at2(u), q = sub(at2(u + 0.02), p); for (let i = 1; i < 9; i++) IK3.glow(at2(Math.max(0, u - i * 0.018)), 12 - i, '#ffffff', 0.5 - i * 0.05); ship(p, lerp(1.9, 0.8, u), 0.35, WHITE, { rz: Math.atan2(q[1], q[0]), roll: a * 1.5 + lp }); IK3.show(ENV);
}
function works(t, u, T) {                                                              // ORANGE panels: machinery in close-up... then the crew leaping out of it
  iFill('#000'); const b = R(0.08, 0.2, 0.84, 0.66), OR = '#f26a12', m = 1.6; cam(iEase.io(u), [0.45, -0.3], [0.1, -0.05], [1, 1.1]); for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) slab(b.x + b.w * i / 2 + 7, b.y + b.h * j / 2 + 6, b.w / 2 - 14, b.h / 2 - 12, -200 + 70 * ((i + j) % 2), OR); IK3.show(ENV);
  const away = iEase.in(iseg(t, 1.45, 1.85)) * 700; if (away < 690) { IK3.put(gearM(), at(b.x + b.w * 0.25, b.y + b.h * 0.5 + away, 0), { rz: T * 1.5, ry: 0.2 }); IK3.put(gearM(), at(b.x + b.w * 0.46, b.y + b.h * 0.82 + away, -40), { rz: -T * 1.5 * 1.6 + 0.2, s: 0.62, ry: 0.2 }); for (let i = 0; i < 2; i++) IK3.put(rodM(), at(b.x + b.w * (0.76 + 0.07 * Math.sin(T * 7 + i * Math.PI)), b.y + b.h * (0.32 + 0.34 * i) + away, 20), { s: 0.95 }); IK3.show({ ...ENV, dk: '#7a3010' }); }
  if (t > m) { const k = iEase.out(iseg(t, m, m + 1)), g = 22 * Math.sin(t * 2), o = { rim: '#ffd0a0' }; sil('HUNTER', at(b.x + b.w * 0.47, b.y + b.h * (1.5 - 0.52 * k) + g, -30), 2.1, 0.5, K5P.aim2, o); sil('COLTEN', at(b.x + b.w * 0.92, b.y + b.h * (1.6 - 0.62 * k) - g, -10), 2, 2.6, IP.leap, o); sil('AIDEN', at(b.x + b.w * 0.24, b.y + b.h * (1.5 - 0.62 * k) - g, 80), 2.3, 0.5, IP.leap, o); sil('HAILIE', at(b.x + b.w * 0.71, b.y + b.h * (1.55 - 0.7 * k) + g, 70), 2.2, Math.PI - 0.6, IP.flyUp, { ...o, wind: 6, lift: -5 }); }
  k5Credit(b.x, b.y - 52, 'PRODUCERS', 'COLBY  &  CAPTAIN HEEL', 1, 'left', iseg(t, 0.2, 1.0));
}
// the rings round the eye: each one a solid hoop with its ticks standing up off it
const hoopM = i => IK3.mesh('tkHoop' + i, K => { const r = 135 + i * 62, col = i % 2 ? '#2a2a8c' : '#4a4ad8', n = 30 + i * 5; tube(K, u => [Math.cos(u * PI2) * r, Math.sin(u * PI2) * r, 0], u => u > 0.82 ? 3 : 14, col, { C: 10, R: 90 }); for (let q = 0; q < n; q++) { const a = q / n * PI2, c = Math.cos(a), s = Math.sin(a), h = q % 3 ? 7 : 16; plate(K, [[r + 13, -1.6], [r + 13 + h, -1.6], [r + 13 + h, 1.6], [r + 13, 1.6]], [0, 0, 0], [c, s, 0], [-s, c, 0], 4, '#d8d020', { ol: 0, mode: 1 }); } for (let q = 0; q < 8; q++) { const a = q / 8 * PI2 + 0.2; ball(K, [Math.cos(a) * r, Math.sin(a) * r, 13], [7, 7, 4], '#e8e070', { ol: 0, C: 8, R: 5 }); } });
const eyeM = () => IK3.mesh('tkEye', K => { ball(K, [0, 0, 0], [84, 84, 84], '#f4f0d8', { C: 30, R: 20 }); const cap = (r, a0, a1, sx, col) => grid(K, 30, 3, (i, k) => { const a = i / 30 * PI2, q = lerp(a0, a1, k / 3); return [Math.cos(a) * Math.sin(q) * r * sx, Math.sin(a) * Math.sin(q) * r, Math.cos(q) * r]; }, col, { wrap: true, ctr: [0, 0, 0], ol: 0, mode: 1 }); cap(84.8, 0, 0.72, 1, '#5a4a08'); cap(85.6, 0, 0.66, 1, '#d8b820'); cap(86.4, 0, 0.42, 1, '#fff08a'); });
const slitM = () => IK3.mesh('tkSlit', K => grid(K, 24, 4, (i, k) => { const a = i / 24 * PI2, q = 0.56 * k / 4, x = Math.cos(a) * Math.sin(q) * 16, y = Math.sin(a) * Math.sin(q) * 87.4; return [x, y, Math.sqrt(87.4 * 87.4 - x * x - y * y)]; }, '#000000', { wrap: true, ctr: [0, 0, 0], ol: 0, mode: 1 }));
function director(t, u, T) {                                                           // BLUE rings turning round a yellow eye: DIRECTED BY
  iFill('#000'); const b = R(0.08, 0.18, 0.84, 0.78), c = at(b.x + b.w * 0.5, b.y + b.h * 0.52, 0); cam(iEase.io(u), [-0.4, 0.3], [0.2, -0.06], [0.98, 1.12], [0, 20, 0]); slab(b.x, b.y, b.w, b.h, -230, '#1c1c78'); IK3.show(ENV); const g = IK3.P(c); FX3.glow(g.x, g.y, 300, 300, '#f0e060', 0.4);
  for (let i = 0; i < 5; i++) IK3.put(hoopM(i), c, { rz: T * (i % 2 ? 0.35 : -0.25) + i, rx: 0.42 * Math.sin(T * 0.7 + i * 1.1), ry: 0.42 * Math.cos(T * 0.6 + i * 1.4) }); const lk = { ry: -0.45 * Math.sin(T * 1.5), rx: 0.15 * Math.sin(T * 1.1), line: 1 }; IK3.put(eyeM(), c, lk); IK3.put(slitM(), c, { ...lk, sx: 0.7 + 0.6 * Math.abs(Math.sin(T * 0.8)), line: 0 }); IK3.show({ ...ENV, dk: '#6a6a9a' });
  ctx.fillStyle = '#fff'; ctx.fillRect(b.x, H * 0.04, b.w, H * 0.12); ctx.textAlign = 'left'; ctx.fillStyle = '#000'; ctx.font = `bold 13px ${K5F}`; ctx.textBaseline = 'top'; ctx.fillText('DIRECTED BY', b.x + 14, H * 0.05); ctx.font = `900 24px ${K5F}`; ctx.fillText('COLBY'.slice(0, Math.ceil(5 * iseg(t, 0.2, 0.8))), b.x + 14, H * 0.08);
}
function four(t, u, T) {                                                               // the CREW in four grey frames over a red bar, the lights up on them at last... and they drop to silhouettes
  iFill('#000'); cam(iEase.io(u), [0.34, -0.14], [0.06, 0], [1, 1.06]); const off = iseg(t, 2.8, 2.9), cells = [['AIDEN', 0.29, 0.07, K5P.hands], ['HUNTER', 0.52, 0.07, IP.cross], ['HAILIE', 0.29, 0.6, IP.stand], ['COLTEN', 0.52, 0.6, IP.stand]];
  cells.forEach(([ch, x, y, pz], i) => { const b = R(x, y, 0.19, 0.32), z = -40 + 40 * (i % 2), k = iEase.out(iseg(t, i * 0.09, i * 0.09 + 0.25)); if (k <= 0) return; slab(b.x, b.y, b.w * k, b.h, z - 30, off > 0.5 ? '#08080a' : '#9a9a9a'); IK3.show(ENV);
    const q = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, c]) => IK3.P(at(b.x + b.w * k * a, b.y + b.h * c, z))), m = IK3.P(at(b.x + b.w * 0.5, b.y + b.h * 0.42, z)); ctx.save(); ctx.beginPath(); for (const p of q) ctx.lineTo(p.x, p.y); ctx.closePath(); ctx.clip(); near(ch, 4 * m.k, IK3.turn(i % 2 ? 2.2 : 0.95), pz, m.x, m.y, { lit: 1 - off, solid: off >= 1, col: '#3a3a3a', rim: off > 0.5 ? '#d0141a' : '#ffffff', castX: 26, castY: 12, wind: 3 }); ctx.restore(); });
  const k = iEase.out(iseg(t, 0.1, 0.4)); slab(W * 0.22, H * 0.44, W * 0.56 * k, H * 0.1, 50, '#d0141a', { deep: 40 }); IK3.show(ENV); if (k < 0.99) return; const q = IK3.P(at(W / 2, H * 0.49, 72)); ctx.save(); ctx.translate(q.x, q.y); ctx.transform(Math.cos(lerp(0.34, -0.14, iEase.io(u))), 0, 0, 1, 0, 0); ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.font = `bold 13px ${K5F}`; const w1 = ctx.measureText('A PRODUCTION OF').width; ctx.font = `900 22px ${K5F}`; const x0 = -(w1 + 18 + ctx.measureText('THE DOODLE BROTHERS').width) / 2; ctx.fillText('THE DOODLE BROTHERS', x0 + w1 + 18, 0); ctx.font = `bold 13px ${K5F}`; ctx.fillText('A PRODUCTION OF', x0, 0); ctx.restore();
}
function title(t, u, T) {                                                              // THE TITLE, on black
  iFill('#000'); const k = iEase.out(iseg(t, 0, 0.3)), e = iEase.out(iseg(t, 0, 4)); IK3.logo(W / 2, H * 0.45, 1.25 - 0.05 * k + 0.5 * (1 - k), k, lerp(-2.4, 0.9, e), 0.7, 1.1, 0.5 * (1 - e)); ctx.save(); ctx.fillStyle = '#fff'; ctx.globalAlpha = k; ctx.font = `900 30px ${K5F}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('SESSION #1  ·  LET\'S JAM', W / 2, H * 0.83); ctx.restore();
}
const rights = (t, u, T) => { iFill('#000'); ctx.save(); ctx.fillStyle = '#fff'; ctx.font = `bold 20px ${K5F}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('© 2026 THE DOODLE BROTHERS', W / 2, H * 0.6); ctx.restore(); };

const SHOTS = [[0, 2.0, collage], [2.0, 6.5, wires], [6.5, 13.93, heel], [13.93, 17.4, flip], [17.4, 19.7, coat], [19.7, 20.77, iron], [20.77, 24.19, stride], [24.19, 26.03, hair], [26.03, 27.53, drum], [27.53, 29.28, three], [29.28, 30.95, barrels], [30.95, 33.03, spar], [33.03, 34.95, crew], [34.95, 40.37, space], [40.37, 44.54, traffic], [44.54, 45.8, leap], [45.8, 47.96, brawl], [47.96, 49.68, smoke], [49.68, 51.5, boot], [51.5, 58.22, slouch], [58.22, 61.64, legs],
  [61.64, 63.56, hunterFires], [63.56, 67.07, hailieRuns], [67.07, 68.57, coltenRuns], [68.57, 69.8, goggles], [69.8, 71.91, stamp], [71.91, 75.33, works], [75.33, 78.83, director], [78.83, 82.83, four], [82.83, 88.17, title], [88.17, 89.5, rights]];
// (each shot is run once out of sight, in order, before it's wanted: see IK3.ready)
IK3.replace('tank', SHOTS, [sheetM, () => wordOf('DOODLE'), () => wordOf('BROTHERS'), () => wordOf('DOODLE BROTHERS'), () => wordOf('"DOODLE"'), ...[0, 1, 2, 3, 4, 5].flatMap(k => [() => copyTex(k, 0), () => copyTex(k, 1)]), () => gunM('iron'), () => drumM('iron'), () => gunM('chrome'), () => drumM('chrome'), bigDrum, bigRound, () => shipM(...WHITE), () => shipM(...BLACK), () => shipM(...LAV), hullM, gateM, gearM, rodM, ...[0, 1, 2, 3, 4].map(k => () => hoopM(k)), eyeM, slitM, ...[0, 1, 2, 3, 4].map(k => () => IK3.cloud(k)), ...SHOTS.slice(2, -2).flatMap(([a, b, f]) => [0.12, 0.8].map(k => IK3.ready(f, a, b, lerp(a, b, k))))]);
if (settings.intro === 'brass') settings.intro = 'tank';                               // (MIDNIGHT BRASS had this place on the list for a while: 53-intro-brass-3d.js, no longer loaded)
}
