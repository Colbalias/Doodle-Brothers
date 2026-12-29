'use strict';
// ---------------- IMPACT FRAMES IN 2.5D ----------------
// The split second a huge hit takes over the whole screen, as a few hand-inked drawings: black, white and ONE colour (the colour of
// whoever landed it - the same one as their clash beam). The fighters are their real 3D bodies in hard ink light coming from the hit,
// they stand on a solid floor that breaks under them, and spikes, rings and rocks fly out past the camera.
// Which moves get one, for how long and in which style is all as it was (impactFrame + impactAt, set by the moves):
//   nothing = black page | invert = white page | fire = flames | all = bursts every way, otherwise it goes the way they're sent
//   (straight up / down on the floor = a SLAM: the floor breaks)
// Only DRAWING, all from hash(): nothing here can upset an online match. No WebGL, sketch or pixel mode = the old flat ones.
const IF3 = { on: true, s: null };
{
const PI2 = Math.PI * 2, INK = '#07060c', WHITE = '#fffdf6';
const old0 = drawImpactFrame;
const can = () => IF3.on && D3.on && D3.ready && !D3.dead && !sketch && !pixelMode && typeof FX3 !== 'undefined'
  && !fighters.some(f => f.action && f.action.type === 'cOnePunch' && f.action.fist);      // (ONE PUNCH has its own: the giant fist)
const poly = (P, c) => { ctx.fillStyle = c; ctx.beginPath(); for (let i = 0; i < P.length; i++) i ? ctx.lineTo(P[i][0], P[i][1]) : ctx.moveTo(P[i][0], P[i][1]); ctx.closePath(); ctx.fill(); };
const lum = c => { const q = d3Col(c); return q[0] * 0.3 + q[1] * 0.59 + q[2] * 0.11; };

// who's been hit (the nearest one to it), and who did it
function pairOf(at) {
  const L = (ult && ult.scene ? [ult.target, ult.user] : fighters).filter(f => f && f.respawnTimer <= 0); let v = null, d = 1e9;
  for (const f of L.length ? L : fighters) { const q = Math.hypot(f.x - at.x, f.y - 50 - at.y) - (f.hitFlash > 0 || f.lastHitAt > time - 0.3 ? 120 : 0); if (q < d) { d = q; v = f; } }
  let a = v && v.lastHitBy && v.lastHitAt > time - 0.6 && fighters.includes(v.lastHitBy) ? v.lastHitBy : null;
  if (!a) a = L.find(f => f !== v && f.action && (f.action.victim === v || f.action.type === 'attack')) || v;                                     // (everyone in it already knocked out: still the colour of whoever did it)
  return { L, v, a };
}
// a new hit = a new set of drawings. n: which drawing we're on, k: 0 to 1 through it
function stateOf() {
  const at = impactAt || { x: cam.x, y: cam.y, ang: 0, all: true, focus: false }; let s = IF3.s;
  if (!s || s.at !== impactAt || impactFrame > s.left + 0.0001) {
    const { v, a } = pairOf(at), fx = a && CLASH_COLORS[a.char] ? clashBeamOf(a) : { c: '#ffd23f' };
    let acc = at.fire && fx.fx !== 'fire' ? '#ff5a12' : fx.c; if (lum(acc) < 0.25) { const q = clashRgb(clashMix(acc, 0, 0)), m = Math.max(1, 235 / Math.max(...q, 60)); acc = '#' + q.map(v => Math.round(Math.min(255, v * m)).toString(16).padStart(2, '0')).join(''); }   // (too dark to read on black: the same colour, brighter)
    s = IF3.s = { at: impactAt, dur: Math.max(0.03, impactFrame), seed: 1 + (Math.abs(at.x * 0.731 + at.y * 1.37 + impactFrame * 911) % 997), acc, v, a };
  }
  s.left = impactFrame; const k = clamp(1 - impactFrame / s.dur, 0, 0.999), N = s.dur < 0.07 ? 2 : s.dur < 0.13 ? 3 : 4;
  return { s, at, k, N, n: Math.floor(k * N) };
}
// ---- a SPIKE with an edge down the middle: one side of it catches the light ----
const spike = (x, y, a, r0, r1, w, lit, dark) => { const c = Math.cos(a), s = Math.sin(a), m = r0 + (r1 - r0) * 0.22, X = x + c * m, Y = y + s * m, A = [x + c * r0, y + s * r0], B = [x + c * r1, y + s * r1];
  poly([A, [X - s * w, Y + c * w], B], s * 0.9 - c * 0.4 > 0 ? dark : lit); poly([A, [X + s * w, Y - c * w], B], s * 0.9 - c * 0.4 > 0 ? lit : dark); };
// ---- a lick of FLAME ----
const flame = (x, y, a, r0, r1, w, bend, col) => { const c = Math.cos(a), s = Math.sin(a), P = (r, o) => [x + c * r - s * o, y + s * r + c * o], L = r1 - r0, A = P(r0, 0), T = P(r1, bend), q = [P(r0 + L * 0.1, -w * 1.5), P(r0 + L * 0.55, -w * 0.9 + bend * 0.1), P(r0 + L * 0.5, w * 0.7 + bend * 0.9), P(r0 + L * 0.1, w * 1.5)];
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(...A); ctx.bezierCurveTo(...q[0], ...q[1], ...T); ctx.bezierCurveTo(...q[2], ...q[3], ...A); ctx.fill(); };
// ---- a ROCK: a lump with flat sides, turned any way, three tones ----
const G = (1 + Math.sqrt(5)) / 2, ICO = [[-1, G, 0], [1, G, 0], [-1, -G, 0], [1, -G, 0], [0, -1, G], [0, 1, G], [0, -1, -G], [0, 1, -G], [G, 0, -1], [G, 0, 1], [-G, 0, -1], [-G, 0, 1]],
  TRI = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
function rock(x, y, r, sd, turn, lx, ly, acc, edge, dark) {
  const a = sd * 5.1 + turn, b = sd * 2.7 + turn * 0.7, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
  const V = ICO.map((p, i) => { const m = r * (0.34 + 0.26 * hash(sd * 3.3 + i * 1.9)), X = p[0] * m * 1.15, Y = p[1] * m * 0.85, Z = p[2] * m, x1 = X * ca - Y * sa, y1 = X * sa + Y * ca; return [x + x1 * cb + Z * sb, y + y1, Z * cb - x1 * sb]; });
  const F = []; for (const t of TRI) { const [p, q, s] = t.map(i => V[i]), nx = (q[1] - p[1]) * (s[2] - p[2]) - (q[2] - p[2]) * (s[1] - p[1]), ny = (q[2] - p[2]) * (s[0] - p[0]) - (q[0] - p[0]) * (s[2] - p[2]), nz = (q[0] - p[0]) * (s[1] - p[1]) - (q[1] - p[1]) * (s[0] - p[0]); if (nz > 0) F.push([p, q, s, (nx * lx + ny * ly + nz * 0.35) / (Math.hypot(nx, ny, nz) || 1)]); }
  ctx.lineJoin = 'round'; ctx.strokeStyle = edge; ctx.lineWidth = Math.max(2, r * 0.2); ctx.beginPath(); for (const f of F) { ctx.moveTo(f[0][0], f[0][1]); ctx.lineTo(f[1][0], f[1][1]); ctx.lineTo(f[2][0], f[2][1]); ctx.closePath(); } ctx.stroke();
  for (const f of F) { const c = f[3] > 0.62 ? WHITE : f[3] > 0.2 ? acc : dark; poly(f, c); ctx.strokeStyle = c; ctx.lineWidth = 0.6; ctx.stroke(); }
}
// ---- SCREENTONE: printed dots, getting bigger toward the edges (made once in each colour) ----
const tones = new Map();
function tone(col) {
  let c = tones.get(col); if (c) return c; if (tones.size > 12) tones.clear(); c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); g.fillStyle = col; g.beginPath();
  for (let j = 0; j < 86; j++) for (let i = 0; i < 86; i++) { const x = i * 12 + (j % 2) * 6, y = j * 12, r = 6.2 * clamp((Math.hypot(x - 512, y - 512) - 215) / 330, 0, 1); if (r > 0.6) { g.moveTo(x + r, y); g.arc(x, y, r, 0, PI2); } }
  g.fill(); tones.set(col, c); return c;
}
// ---- THE FLOOR: the stage and its platforms as solid blocks, seen a little from above like the 2.5D stages ----
const gx = (x, z) => s3X(x, z), gy = (y, z) => s3Y(y, z);
function slabs(T, vb) {
  for (const s of [...PLATFORMS, STAGE]) {
    if (s.gone || s.y > vb.b + 60 || s.x > vb.r + 400 || s.x + s.w < vb.l - 400) continue; const st = s === STAGE, B = st ? S3.BACK : S3.PBACK, F = st ? S3.FRONT : S3.PFRONT, l = Math.max(s.x, vb.l - 700), r = Math.min(s.x + s.w, vb.r + 700), h = st ? vb.b - s.y + 200 : 20;
    const f0 = gy(s.y, F), A = [gx(l, F), f0], C = [gx(r, F), f0]; poly([A, C, [C[0] - (st ? 60 : 8), f0 + h], [A[0] + (st ? 60 : 8), f0 + h]], T.side);
    poly([[gx(l, B), gy(s.y, B)], [gx(r, B), gy(s.y, B)], C, A], T.top); ctx.fillStyle = T.edge; ctx.fillRect(A[0], f0 - 1.5, C[0] - A[0], st ? 5 : 3);
  }
}
function cracks(x, s, k, R, T, sd, n) {                                               // running out across the top of the floor, thick to thin, and over the front edge
  const st = s === STAGE, B = st ? S3.BACK : S3.PBACK, F = st ? S3.FRONT : S3.PFRONT; ctx.save(); ctx.beginPath(); ctx.moveTo(gx(s.x, B), gy(s.y, B)); ctx.lineTo(gx(s.x + s.w, B), gy(s.y, B)); ctx.lineTo(gx(s.x + s.w, F), gy(s.y, F) + 1); ctx.lineTo(gx(s.x, F), gy(s.y, F) + 1); ctx.closePath(); ctx.clip();
  const run = (a, len, w, X, Z, q) => { const L = [], M = [], N = 6; for (let i = 0; i <= N; i++) { const u = i / N, o = i && i < N ? (hash(q * 7.7 + i * 3.1) - 0.5) * len * 0.16 : 0, px = X + Math.cos(a) * len * u - Math.sin(a) * o, pz = Z + Math.sin(a) * len * u + Math.cos(a) * o, h = w * (1 - u) * (0.7 + 0.6 * hash(q + i)); L.push([gx(px - Math.sin(a) * h, clamp(pz + Math.cos(a) * h, -400, 300)), gy(s.y, pz + Math.cos(a) * h)]); M.unshift([gx(px + Math.sin(a) * h, clamp(pz - Math.cos(a) * h, -400, 300)), gy(s.y, pz - Math.cos(a) * h)]);
      if (q < 100 && i === 3) run(a + (hash(q * 3) > 0.5 ? 0.6 : -0.6), len * 0.45, w * 0.5, px, pz, q + 100); } poly([...L, ...M], T.crack); };
  for (let i = 0; i < n; i++) run((i + 0.7 * hash(sd + i * 4.7)) / n * PI2, R * k * (0.55 + 0.75 * hash(sd + i * 2.3)), 13, x, 0, i + 1 + sd % 7);
  ctx.restore();
  if (st) for (let i = 0; i < n * 0.7; i++) { const u = (i + hash(sd + i * 9.1)) / (n * 0.7) * 2 - 1, X = gx(x + u * R * k * 0.62, F), Y = gy(s.y, F), len = R * k * (0.75 - 0.5 * Math.abs(u)) * (0.5 + 0.6 * hash(sd + i * 5.7)), w = 8 * (1 - 0.5 * Math.abs(u)), P = [], M = [];      // ...and down the front of it
    for (let j = 0; j <= 5; j++) { const v = j / 5, o = j ? (hash(sd + i * 3.3 + j * 7.9) - 0.5) * 34 + u * 30 * v : 0; P.push([X + o - w * (1 - v), Y + len * v]); M.unshift([X + o + w * (1 - v), Y + len * v]); } if (X > gx(s.x, F) + 10 && X < gx(s.x + s.w, F) - 10) poly([...P, ...M], T.front); }
}
// the floor thrown UP round a slam: a crown of broken slabs, far half or near half
function crown(x, s, k, R, sd, lit, mid, half) {
  for (let i = 0; i < 15; i++) { const a = (i + 0.6 * hash(sd + i * 3.7)) / 15 * PI2, zz = Math.sin(a); if (zz > 0 !== half > 0) continue; const r = R * (0.34 + 0.1 * hash(sd + i)) * (0.6 + 0.4 * k), X = x + Math.cos(a) * r, Z = zz * r * 0.42; if (X < s.x + 8 || X > s.x + s.w - 8) continue;
    const px = gx(X, Z), py = gy(s.y, Z), w = R * (0.045 + 0.04 * hash(sd + i * 8.3)), h = R * k * (0.16 + 0.24 * hash(sd + i * 6.1)) * (half > 0 ? 0.5 : 1), l = Math.cos(a) * h * 0.75, t = w * 0.45;
    poly([[px - w, py + 3], [px + w, py + 3], [px + w * 0.5 + l, py - h * 0.8], [px - w * 0.3 + l, py - h]], INK); poly([[px - w * 0.75, py + 2], [px + w * 0.15, py + 2], [px + w * 0.05 + l, py - h * 0.86], [px - w * 0.22 + l, py - h * 0.93]], Math.cos(a) > 0 ? lit : mid); poly([[px + w * 0.15, py + 2], [px + w * 0.15 + t, py + 2], [px + w * 0.36 + l, py - h * 0.79], [px + w * 0.05 + l, py - h * 0.86]], Math.cos(a) > 0 ? mid : lit); }
}

function draw() {
  const { s, at, k, N, n } = stateOf(), z = camZ(), vb = viewBounds(), x = at.x, y = at.y, inv = !!at.invert, fire = !!at.fire, sd = s.seed + n * 31.7, h = q => hash(sd * 0.917 + q * 12.9898), long = s.dur >= 0.1;
  const neg = long && n === 0, white = inv !== neg, Q = clamp(0.95 / z, 0.75, 1.7), E = easeOut(clamp((k * N + 0.6) / N, 0, 1)), acc = s.acc, R = Math.hypot(vb.r - vb.l, vb.b - vb.t);   // (a big one opens on one drawing in negative, then turns over)
  const deep = clashMix(acc, 0, 0.55), page = fire ? (white ? acc : '#160205') : white ? WHITE : INK, ink = white ? INK : WHITE, far = fire ? (white ? clashMix(acc, 0, 0.3) : deep) : white ? '#c9c6cf' : clashMix(acc, 0, 0.68);
  const up = Math.sin(at.ang || 0), slam = !at.all && Math.abs(up) > 0.95 || at.all && Math.abs(up) > 0.95, ax = Math.cos(at.ang || 0), ay = -up, dir = !at.all && !slam;
  ctx.fillStyle = page; ctx.fillRect(-OX - 60, -OY - 60, SW + 120, SH + 120);
  ctx.save(); applyCamera(ctx);
  { const u = 1 - (n + 1) / N, roll = (hash(s.seed) > 0.5 ? 1 : -1) * (long ? 0.035 + 0.05 * u : 0.025), zo = (long ? clamp(1.95 / z, 1.04, 1.55) : 1.08) * (1 + (long ? 0.16 : 0.06) * u), c = long ? 0.6 : 0.15, X = lerp(x, cam.x, c), Y = lerp(y, cam.y, c); let f = zo;
    for (const q of [s.a, s.v]) if (q && q.respawnTimer <= 0 && q.x > vb.l && q.x < vb.r && q.y > vb.t && q.y < vb.b + 40) { const dx = q.x - x, dy = q.y - 50 - y, mx = Math.max(40, (dx > 0 ? vb.r - X : X - vb.l) - 60), my = Math.max(40, (dy > 0 ? vb.b - Y : Y - vb.t) - 70); f = Math.min(f, mx / Math.max(1, Math.abs(dx)), my / Math.max(1, Math.abs(dy))); }   // (never so close that either of them's cut off)
    f = Math.max(f, 0.8); ctx.translate(X, Y); ctx.rotate(roll); ctx.scale(f, f); ctx.translate(-x, -y); }   // the camera thrown in at it, a little crooked
  // 1. the page: spikes rushing in from far away, then printed dots round the edges
  const back = at.focus === false ? 22 : 40;
  for (let i = 0; i < back; i++) { const a = (i + 0.9 * h(i)) / back * PI2, o = dir ? 1 - 0.45 * Math.max(0, Math.cos(a - Math.atan2(ay, ax))) : 1; spike(x, y, a, (150 + 210 * h(i + 50)) * Q * o, R * 1.15, R * (0.006 + 0.03 * h(i + 90) ** 2), far, page); }
  if (at.focus !== false) for (let i = 0; i < 34; i++) { const a = (i + h(i + 200)) / 34 * PI2; spike(x, y, a, (230 + 260 * h(i + 240)) * Q, R * 1.15, R * (0.003 + 0.013 * h(i + 280) ** 2), ink, i % 3 ? ink : acc); }
  ctx.drawImage(tone(far), x - R * 0.72, y - R * 0.72, R * 1.44, R * 1.44);
  // 2. the floor, breaking if it's near enough
  const arc = arcticCut() || (ult && ult.scene), T = { top: fire ? deep : white ? '#e4e1e8' : clashMix(acc, 0, 0.6), side: INK, edge: ink, crack: white ? INK : fire ? clashMix(acc, 255, 0.5) : WHITE, front: fire ? clashMix(acc, 255, 0.5) : WHITE }; let g = null;
  if (!arc) { slabs(T, vb); for (const p of [STAGE, ...PLATFORMS]) if (!p.gone && x > p.x - 20 && x < p.x + p.w + 20 && p.y >= y - 30 && (!g || p.y < g.y)) g = p; if (g && g.y - y > (slam ? 260 : 130)) g = null; }
  if (g) cracks(x, g, E, (slam ? 420 : 230) * Q, T, s.seed, slam ? 13 : 8);
  // 3. the burst, behind them
  const S = (at.all ? 1.15 : 1) * (long ? 1.12 : 0.88) * Q * (0.8 + 0.35 * E), va = Math.atan2(ay, ax);
  const burst = (r, w, c1, c2, cnt, q) => { for (let i = 0; i < cnt; i++) { const a = (i + 0.55 * h(i + q)) / cnt * PI2, st = at.all ? 1 : 0.62 + 0.95 * Math.max(0, Math.cos(a - va)) ** 3, L = r * S * st * (i % 2 ? 0.58 : 1) * (0.75 + 0.5 * h(i + q + 40)); fire ? flame(x, y, a, 0, L * 1.12, w * S * 1.25, L * (0.75 * h(i + q + 70) - 0.375) - Math.cos(a) * L * 0.45, c1) : spike(x, y, a, 0, L, w * S, c1, c2); } };
  const ring = half => { const w = (24 - 12 * E) * Q;
    if (slam && g) for (const [q, c] of [[1, ink], [0.62, acc]]) FX3.ring3(x, g.y + 2, 360 * E * q * Q, 86 * E * q * Q, 0, w * q, c, 1, half);                       // flat along the floor
    else if (dir) for (let i = 0; i < 3; i++) { const d = (70 + 105 * i) * E * Q, r = (72 + 46 * i) * Q; FX3.ring3(x + ax * d, y + ay * d, r * 0.34, r, va, w * (1 - 0.2 * i), i % 2 ? acc : ink, 1, half); }   // punched through, one after another
    else FX3.ring3(x, y, 330 * E * Q, 92 * E * Q, -0.32 * (hash(s.seed + 2) > 0.5 ? 1 : -1), w * 1.15, ink, 1, half); };                                           // one great ring round the two of them
  if (slam && g) crown(x, g, E, 430 * Q, s.seed, white ? WHITE : acc, white ? acc : deep, -1);
  ctx.save(); if (g) { ctx.beginPath(); ctx.rect(x - R, y - R * 2, R * 2, gy(g.y, 26) - y + R * 2); ctx.clip(); }                         // (it comes up off the floor, not through it)
  burst(300, 27, white ? INK : deep, white ? '#1d1a26' : clashMix(acc, 0, 0.35), 18, 300); burst(226, 22, acc, clashMix(acc, 0, 0.3), 18, 300); burst(118, 16, WHITE, fire ? WHITE : clashMix(acc, 255, 0.72), 14, 400); ctx.restore();
  ring(-1);
  // 4. the fighters: their 3D bodies, lit by the hit
  const L = pairOf(at).L.sort((p, q) => (p.drawZ || 0) - (q.drawZ || 0));
  for (const f of L) { const fig = { ...figureOf(f), share: null, crowd: null }, me = f === s.a && f !== s.v; let lx = x - f.x, ly = y - (f.y - 55); const m = Math.hypot(lx, ly) || 1; if (m < 14) { lx = -ax * 14 || -10; ly = -14; } const q = Math.hypot(lx, ly, 0.4 * Math.max(m, 14));
    if (!d3Can(fig)) { drawFigure(fig, { tint: ink }); continue; }
    D3.ink = { c: d3Col(me || fire ? acc : '#8d8a99'), L: [lx / q, ly / q, 0.4 * Math.max(m, 14) / q, 0] };
    try { D3.pend = { c: white && !fire ? INK : WHITE, w: 7 }; drawFigure(fig, {}); } finally { D3.ink = null; D3.pend = null; } }
  // 5. in front: the near half of the ring, the flash on the point itself, rocks and ink coming at the camera
  if (slam && g) crown(x, g, E, 430 * Q, s.seed + 3, white ? WHITE : acc, white ? acc : deep, 1);
  ring(1);
  { const r = (at.all ? 40 : 46) * Q * (1.25 - 0.5 * k), a0 = hash(s.seed + 5) * 0.7; for (let i = 0; i < 4; i++) { const a = a0 + i * PI2 / 4; spike(x, y, a, 0, r * (i % 2 ? 1 : 1.7) * 1.18, r * 0.2, acc, acc); } for (let i = 0; i < 4; i++) { const a = a0 + i * PI2 / 4; spike(x, y, a, 0, r * (i % 2 ? 1 : 1.7), r * 0.12, WHITE, WHITE); } }
  const cnt = (slam ? 17 : at.all ? 12 : 9) - (long ? 0 : 3);
  for (let i = 0; i < cnt; i++) { const H = q => hash(s.seed * 1.31 + i * 7.13 + q), a = slam && g ? -Math.PI * (0.08 + 0.84 * H(1)) : dir ? va + (H(1) - 0.5) * 1.5 : H(1) * PI2, near = H(2) ** 2, d = (120 + 420 * H(3)) * E * Q * (1 + near * 0.6), X = x + Math.cos(a) * d, Y = (slam && g ? g.y : y) + Math.sin(a) * d * 0.85, l = Math.hypot(x - X, y - Y) || 1;
    if (g && Y > g.y - 6 && !near) continue; rock(X, Y, (8 + 13 * H(4) + 30 * near) * Q, H(5) * 9, k * 2.4, (x - X) / l, (y - Y) / l, acc, INK, white ? INK : clashMix(acc, 0, 0.62)); }
  for (let i = 0; i < 26; i++) { const a = dir ? va + (h(i + 600) - 0.5) * 1.1 : h(i + 600) * PI2, d = (130 + 360 * h(i + 630)) * E * Q, r = (2 + 6 * h(i + 660) ** 2) * Q, c = Math.cos(a), q = Math.sin(a), X = x + c * d, Y = y + q * d; if (g && Y > g.y) continue; ctx.fillStyle = i % 4 ? ink : acc; ctx.beginPath(); ctx.ellipse(X, Y, r * 2.6, r * 0.8, a, 0, PI2); ctx.fill(); }   // ink flicked off the brush
  ctx.restore();
}
drawImpactFrame = function () {
  if (!can()) return old0(); const T = ctx.getTransform(), a = ctx.globalAlpha;
  ctx.save(); let ok = false; try { draw(); ok = true; } catch (e) { IF3.on = false; IF3.err = e; console.error('impact frames', e); D3.ink = null; }
  ctx.restore(); if (!ok) { ctx.setTransform(T); ctx.globalAlpha = a; old0(); }
};
}
