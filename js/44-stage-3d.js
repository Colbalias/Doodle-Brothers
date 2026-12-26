'use strict';
// ---------------- 2.5D STAGE (a TEST - SANDBOX only) ----------------
// The same stage, given DEPTH: a floor you can see the top of, platforms that are real slabs, rock with a front and sides. Only the drawing
// changes: everyone still fights on the one line (z = 0) through the middle of the floor, and ledges / platforms are exactly where they were.
// z = toward the camera. The floor tips down the screen as it comes nearer by the same amount the 3D fighters' feet do (D3.TILT).
const S3 = { BACK: -115, FRONT: 62, PBACK: -52, PFRONT: 40, P: 900, key: '', geo: null };
const s3Can = () => D3.on && D3.ready && !D3.dead && scene === 'fight' && !sketch && !pixelMode && (stageDef.name === 'RUINS' || !!s3Def());
const s3K = z => S3.P / (S3.P - z), s3X = (x, z) => cam.x + (x - cam.x) * s3K(z), s3Y = (y, z) => y + z * D3.TILT;
const s3Rnd = seed => { let a = seed * 7919 + 13; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; };
function s3Geo() {                                                          // everything that never moves: slabs, rock faces, rubble (built once per stage size)
  const key = STAGE.x + '/' + STAGE.w + '/' + PLATFORMS.length; if (S3.key === key) return S3.geo;
  const R = s3Rnd(5), L = STAGE.x, W0 = STAGE.w, rows = [S3.BACK, -80, -46, -12, 24, S3.FRONT], slabs = [];
  for (let r = 0; r < rows.length - 1; r++) for (let x = L - R() * 80; x < L + W0;) { const w = 80 + R() * 95, a = Math.max(L, x), b = Math.min(L + W0, x + w); if (b - a > 6) slabs.push({ a, b, z0: rows[r], z1: rows[r + 1], t: R(), k: (R() - 0.5) * 14, crack: R() < 0.22 ? [0.2 + R() * 0.6, R() * 0.5, (R() - 0.5) * 0.4] : null }); x += w; }
  const face = []; for (let x = 0; x < W0;) { const w = Math.min(W0 - x, 46 + R() * 62); face.push({ x: L + x, w, t: R(), y: 0.35 + R() * 0.3 }); x += w; }
  const bot = [], n = 26; for (let i = 0; i <= n; i++) { const u = i / n, e = Math.min(1, Math.min(u, 1 - u) * 7); bot.push([L + 26 + (W0 - 52) * u, 62 + 74 * Math.sqrt(e) + (R() - 0.5) * 24 * e]); }
  const rocks = []; for (let i = 0; i < 34; i++) { const bk = i < 24; rocks.push({ x: L + 14 + R() * (W0 - 28), z: bk ? S3.BACK + 6 + R() * 26 : S3.FRONT - 5 - R() * 10, r: bk ? 3 + R() * 8 : 1.5 + R() * 2.5, t: R() }); }
  const pil = [[0.04, 46, 17], [0.115, 24, 15], [0.31, 15, 16], [0.69, 19, 16], [0.875, 30, 16], [0.955, 60, 18]].map(([u, h, r]) => ({ x: L + W0 * u, h, r, z: S3.BACK + 14, j: R() }));
  S3.key = key; return S3.geo = { slabs, face, bot, rocks: rocks.sort((a, b) => a.z - b.z), pil };
}
const s3Poly = (p, c) => { ctx.beginPath(); p.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); if (c) { ctx.fillStyle = c; ctx.fill(); } };
const s3Top = (a, b, y, z0, z1) => [[s3X(a, z0), s3Y(y, z0)], [s3X(b, z0), s3Y(y, z0)], [s3X(b, z1), s3Y(y, z1)], [s3X(a, z1), s3Y(y, z1)]];
function s3Shadows(x0, x1, y, lim) {                                        // everyone's shadow on this surface (drawn while clipped to its top)
  for (const f of fighters) {
    if (f.respawnTimer > 0 || f.x < x0 - 20 || f.x > x1 + 20 || f.y > y + 3) continue;
    if (lim && PLATFORMS.some(p => p.y < y && p.y >= f.y - 3 && f.x > p.x && f.x < p.x + p.w)) continue;   // (it lands on the platform above instead)
    const h = y - f.y, k = clamp(1 - h / 420, 0, 1), r = (f.ground && h < 6 ? 36 : 30) * (0.55 + 0.45 * k) * (f.sizeMul || 1) * ((f.look && f.look.scale) || 1); if (k <= 0) continue;
    ctx.fillStyle = `rgba(18,10,8,${0.34 * k})`; ctx.beginPath(); ctx.ellipse(f.x, y + 1, r, r * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(18,10,8,${0.14 * k})`; ctx.beginPath(); ctx.ellipse(f.x, y + 1, r * 1.35, r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
  }
}
const s3Mix = (a, b, t) => { const p = d3Col(a), q = d3Col(b); return `rgb(${[0, 1, 2].map(i => Math.round(lerp(p[i], q[i], t) * 255)).join()})`; };
function drawStage3D() {
  const s = STAGE, G = s3Geo(), B = S3.BACK, F = S3.FRONT, L = s.x, Rr = s.x + s.w, y = s.y; ctx.save(); ctx.lineJoin = 'round';
  // the SIDES of the rock (seen when the camera is out past an edge), then its FRONT: slabs of cracked stone over a ragged underside
  for (const x of [L, Rr]) s3Poly([[s3X(x, B), s3Y(y, B)], [s3X(x, F), s3Y(y, F)], [s3X(x + (x === L ? 26 : -26), F), s3Y(y + 66, F)], [s3X(x + (x === L ? 26 : -26), B), s3Y(y + 60, B)]], '#2b2421');
  const f0 = s3Y(y, F), X = x => s3X(x, F), front = [[X(L), f0], [X(Rr), f0], [X(Rr - 6), f0 + 26], ...[...G.bot].reverse().map(([x, h]) => [X(x), f0 + h]), [X(L + 6), f0 + 26]];
  s3Poly(front, '#3b322d'); ctx.save(); ctx.clip();
  for (const q of G.face) {
    const a = X(q.x), b = X(q.x + q.w), m = f0 + 150 * q.y;
    s3Poly([[a, f0], [b, f0], [b - 5, m], [a + 7, m + 9]], s3Mix('#4a3f38', '#5b4e44', q.t)); s3Poly([[a + 7, m + 9], [b - 5, m], [b + 4, f0 + 160], [a, f0 + 160]], s3Mix('#2c2623', '#38302b', q.t));
    ctx.strokeStyle = '#1f1a18'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(b, f0 + 6); ctx.lineTo(b - 5, m); ctx.lineTo(b + 4, f0 + 160); ctx.stroke();
  }
  { const g = ctx.createLinearGradient(0, f0, 0, f0 + 145); g.addColorStop(0, 'rgba(15,10,9,0)'); g.addColorStop(1, 'rgba(15,10,9,0.6)'); ctx.fillStyle = g; ctx.fillRect(X(L), f0, X(Rr) - X(L), 160); }
  ctx.restore();
  // the FLOOR: old paving stones going back into the distance
  s3Poly(s3Top(L, Rr, y, B, F), '#6d5c4e'); ctx.save(); ctx.clip();
  for (const q of G.slabs) {
    const near = (((q.z0 + q.z1) / 2) - B) / (F - B), p = [[s3X(q.a, q.z0), s3Y(y, q.z0)], [s3X(q.b, q.z0), s3Y(y, q.z0)], [s3X(q.b + q.k * 0.3, q.z1), s3Y(y, q.z1)], [s3X(q.a, q.z1), s3Y(y, q.z1)]];
    s3Poly(p, s3Mix(s3Mix('#6b5a4c', '#8f7963', near), '#a48c73', q.t * 0.35)); ctx.strokeStyle = '#54463c'; ctx.lineWidth = 0.9 + near * 0.9; ctx.stroke();
    if (q.crack) { const [u, v, w] = q.crack, P = (a, b) => { const z = lerp(q.z0, q.z1, b); return [s3X(lerp(q.a, q.b, a), z), s3Y(y, z)]; }; ctx.beginPath(); ctx.moveTo(...P(u, 0)); ctx.lineTo(...P(u + w * 0.5, 0.45)); ctx.lineTo(...P(u + w * 0.3, 0.6)); ctx.lineTo(...P(u + w, 1)); ctx.stroke(); }
  }
  for (const st of stains) if (Math.abs(st.y - y) < 14) { const z = ((st.x * 13.7) % 1 + 1) % 1 * 56 - 28; ctx.globalAlpha = Math.min(1, st.life); ctx.fillStyle = st.color; ctx.beginPath(); ctx.ellipse(s3X(st.x, z), s3Y(y, z), PX() * st.w * 1.1, PX() * st.w * 0.4 + 0.6, 0, 0, Math.PI * 2); ctx.fill(); }   // (blood lies flat on it)
  ctx.globalAlpha = 1; s3Shadows(L, Rr, y, true); ctx.restore();
  ctx.fillStyle = '#c0a789'; ctx.fillRect(X(L), f0 - 1.5, X(Rr) - X(L), 4); ctx.fillStyle = '#7b6857'; ctx.fillRect(X(L), f0 + 2.5, X(Rr) - X(L), 5);   // the near edge catching the light
  // broken pillars and rubble along the back
  for (const p of G.pil) {
    const k = s3K(p.z), x = s3X(p.x, p.z), y0 = s3Y(y, p.z), r = p.r * k, h = p.h * k, e = r * 0.28;
    ctx.fillStyle = 'rgba(18,10,8,0.3)'; ctx.beginPath(); ctx.ellipse(x + 5, y0 + 1, r * 1.5, e * 1.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#54473d'; ctx.beginPath(); ctx.moveTo(x - r, y0 - h); ctx.lineTo(x - r * 0.3, y0 - h - 7 * p.j - 2); ctx.lineTo(x + r * 0.25, y0 - h + 3); ctx.lineTo(x + r, y0 - h - 4); ctx.lineTo(x + r, y0); ctx.ellipse(x, y0, r, e, 0, 0, Math.PI); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6a5a4d'; ctx.fillRect(x - r * 0.72, y0 - h + 4, r * 0.42, h - 3); ctx.fillStyle = '#40362f'; ctx.fillRect(x + r * 0.45, y0 - h + 5, r * 0.55, h - 4);
  }
  for (const q of G.rocks) {
    const x = s3X(q.x, q.z), y0 = s3Y(y, q.z), r = q.r;
    s3Poly([[x - r, y0], [x - r * 0.6, y0 - r * 0.8], [x + r * 0.2, y0 - r * 1.05], [x + r, y0 - r * 0.3], [x + r * 0.8, y0 + r * 0.2]], s3Mix('#5a4c41', '#77654f', q.t)); s3Poly([[x + r * 0.2, y0 - r * 1.05], [x + r, y0 - r * 0.3], [x + r * 0.8, y0 + r * 0.2], [x + r * 0.2, y0]], '#453a33');
  }
  // the PLATFORMS: thick slabs of the same stone
  for (const p of [...PLATFORMS].sort((a, b) => b.y - a.y)) {
    const a = p.x, b = p.x + p.w, z0 = S3.PBACK, z1 = S3.PFRONT, yf = s3Y(p.y, z1), xa = s3X(a, z1), xb = s3X(b, z1), R = s3Rnd(Math.round(p.x) + 9), n = 7;
    for (const x of [a, b]) s3Poly([[s3X(x, z0), s3Y(p.y, z0)], [s3X(x, z1), yf], [s3X(x, z1), yf + 15], [s3X(x, z0), s3Y(p.y + 13, z0)]], '#332b27');
    const low = []; for (let i = 0; i <= n; i++) low.push([lerp(xb, xa, i / n), yf + 15 + (i && i < n ? R() * 11 : 0)]);
    s3Poly([[xa, yf], [xb, yf], ...low], '#4a3e36'); ctx.fillStyle = '#5d4f44'; ctx.fillRect(xa, yf, xb - xa, 9);
    s3Poly(s3Top(a, b, p.y, z0, z1), '#85705c'); ctx.save(); ctx.clip();
    ctx.strokeStyle = '#5d4e42'; ctx.lineWidth = 1.4; ctx.beginPath();
    for (const z of [-20, 12]) { ctx.moveTo(s3X(a, z), s3Y(p.y, z)); ctx.lineTo(s3X(b, z), s3Y(p.y, z)); }
    [[z0, -20], [-20, 12], [12, z1]].forEach(([u, v], r) => { for (let x = a + 30 + r * 24; x < b; x += 62 + R() * 26) { ctx.moveTo(s3X(x, u), s3Y(p.y, u)); ctx.lineTo(s3X(x, v), s3Y(p.y, v)); } }); ctx.stroke();
    s3Shadows(a, b, p.y, true); ctx.restore();
    ctx.fillStyle = '#c0a789'; ctx.fillRect(xa, yf - 1, xb - xa, 3);
  }
  ctx.restore();
}
// ---- EVERY OTHER STAGE: its own art, given depth. The stage's own drawing is used twice - above the floor as it is, and below it moved up to the FRONT
// edge (so its rock / hull / bricks become the face nearest you) - and a floor you can see the top of goes in between. Platforms get a top and a lip.
// under: the scenery stands ON the floor, half way across (else it all sits behind the floor's back edge). back: the scenery moves to the back edge.
// top [far, near] / line / alt: the floor's colours. row, col: how it's laid. pl: its platforms { top, lip, line, z0, z1, th }
const S3_DEFS = {
  hell:     { back: true, top: ['#1d0907', '#43170e'], side: '#120504', edge: '#ff6a22', art: s3Lava, stand: 0 },
  pit:      { top: ['#3b332b', '#665a4d'], line: '#241e19', alt: '#574c41', row: 4, col: 90, edge: '#83776a', pl: { top: ['#5c5146', '#7a6d5f'], lip: '#4a4138', line: '#372f28' } },
  walkoff:  { top: ['#2fa838', '#5fdc55'], alt: '#38b43d', row: 4, col: 96, edge: '#a4f58c', art: s3Grass, pl: { top: ['#3cb843', '#6fe262'], lip: '#a9682a', line: '#2a9a2e' } },
  tower:    { top: ['#6f7683', '#a9afba'], line: '#5a606d', row: 2, col: 150, edge: '#d5dae2', side: '#3a404d', pl: { top: ['#777e8b', '#b2b8c2'], lip: null, line: '#5f6673', z0: -44, z1: 26 } },
  ring:     { back: true, top: ['#1d1d29', '#38384b'], line: '#15151e', row: 4, col: 120, edge: '#54546e' },
  tourney:  { top: ['#b9c3cc', '#e8edf1'], alt: '#c9d2da', line: 'rgba(80,95,115,0.55)', row: 5, col: 'fit16', edge: '#ffffff', side: '#2a4fa0' },
  valley:   { top: ['#75705f', '#b2ab98'], line: 'rgba(62,58,49,0.45)', alt: '#8d8674', row: 3, col: 170, edge: '#d8d2bf', side: '#4a463c', art: s3Moss, pl: { top: ['#8a8474', '#b4ad9b'], lip: '#6e685b', line: 'rgba(62,58,49,0.4)', art: s3Moss } },
  ship:     { top: ['#6d4522', '#a46d39'], line: '#4e2b14', alt: '#8d5c30', row: 8, col: 210, edge: '#e0b040', side: '#4e2b14', rock: true, F: 46, B: -90, pl: { top: ['#5d361a', '#7d4c26'], lip: '#4e2b14', line: '#3a1e0c', z0: -26, z1: 22, th: 8 } },
  arctic:   { top: ['#cfe4f6', '#ffffff'], edge: '#ffffff', side: '#7fc3ee', art: s3Snow, pl: { top: ['#d5e9f8', '#ffffff'], lip: '#8fd0f4', art: s3Snow } },
  chamber:  { top: ['#e9eff8', '#ffffff'], line: 'rgba(170,190,215,0.5)', row: 4, col: 128, edge: '#ffffff', art: s3Curtain },
  castle:   { under: true, top: ['#8f847d', '#c4b4a6'], line: 'rgba(80,68,62,0.55)', alt: '#a99b90', row: 5, col: 74, edge: '#ecd8c4', side: '#7e736e', B: -92, pl: { top: ['#a08f82', '#d3bda8'], lip: '#b49a84', line: 'rgba(80,60,50,0.4)', z0: -44, z1: 20, th: 9 } },
  sanctum:  { under: true, flat: true, B: -78, F: 30, top: ['#4f8f38', '#86c95c'], alt: '#5fa044', row: 2, col: 130, edge: '#b0e688', art: s3Grass, pl: { top: ['#a99e92', '#d9cec1'], lip: '#9a8c7d', line: 'rgba(60,45,35,0.35)', z0: -40, z1: 20, th: 8 } },
  lookout:  { under: true, top: ['#b1a495', '#e4dacd'], alt: '#c3b6a7', line: 'rgba(110,98,88,0.6)', row: 5, col: 78, edge: '#fff8ec', side: '#8a7a78', pl: { top: ['#6d4a44', '#94655b'], lip: '#5a3a36', line: 'rgba(40,20,20,0.35)', z0: -40, z1: 18, th: 7 } },
  wasteland:{ under: true, top: ['#c9965f', '#f0cf9c'], edge: '#ffeccb', side: '#a8734a', art: s3Sand, pl: { top: ['#dcae76', '#f6dcb0'], lip: '#cf9a62', z0: -46, z1: 20, th: 8 } },
  diner:    { under: true, top: ['#28282c', '#4d4d53'], edge: '#66666d', art: s3Lot, pl: null },
};
const S3_KEYS = ['castle', 'sanctum', 'chamber', 'valley', 'lookout', 'wasteland', 'diner', 'ship', 'arctic', 'tourney', 'ring', 'tower', 'walkoff', 'pit', 'hell'];   // (the order drawStage looks for them in)
function s3Def() { for (const k of S3_KEYS) if (stageDef[k]) return S3_DEFS[k]; return null; }
const s3Line = (a, za, b, zb, y) => { ctx.moveTo(s3X(a, za), s3Y(y, za)); ctx.lineTo(s3X(b, zb), s3Y(y, zb)); };
function s3Surface(a, b, y, z0, z1, D, B, F, y1 = y) {                       // the top of something between x = a..b, z = z0..z1 (B..F = the whole floor it's part of: the paving lines up); y1: a slope's other end
  const yy = (x, z) => s3Y(lerp(y, y1, (x - a) / (b - a || 1)), z), P = (x, z) => [s3X(x, z), yy(x, z)], pts = [P(a, z0), P(b, z0), P(b, z1), P(a, z1)];
  const g = ctx.createLinearGradient(0, s3Y(y, B), 0, s3Y(y, F)); g.addColorStop(0, D.top[0]); g.addColorStop(1, D.top[1]);
  ctx.save(); s3Poly(pts, y1 === y ? g : D.top[1]); ctx.clip();
  const vb = viewBounds(), va = Math.max(a, vb.l - 160), vbR = Math.min(b, vb.r + 160);
  if (D.row) {
    const n = D.row, col = D.col === 'fit16' ? STAGE.w / 16 : D.col, x0 = D.col === 'fit16' ? STAGE.x : 0;
    ctx.beginPath(); const lines = [];
    for (let r = 0; r < n; r++) {
      const za = lerp(B, F, r / n), zb = lerp(B, F, (r + 1) / n), off = D.col === 'fit16' || D === S3_DEFS.walkoff || D === S3_DEFS.chamber ? 0 : ((r * 0.37) % 1) * col; if (zb <= z0 || za >= z1) continue; if (r) lines.push([va, za, vbR, za]);
      for (let i = Math.floor((va - x0 - off) / col); x0 + off + i * col < vbR; i++) { const x = x0 + off + i * col; lines.push([x, za, x, zb]);
        if (D.alt && (D.col === 'fit16' || D === S3_DEFS.walkoff ? (i + r) % 2 : hash(i * 3.7 + r * 11.3) < 0.4)) { ctx.moveTo(...P(x, za)); ctx.lineTo(...P(x + col, za)); ctx.lineTo(...P(x + col, zb)); ctx.lineTo(...P(x, zb)); ctx.closePath(); } }
    }
    if (D.alt) { ctx.globalAlpha = 0.55; ctx.fillStyle = D.alt; ctx.fill(); ctx.globalAlpha = 1; }
    if (D.line) { ctx.strokeStyle = D.line; ctx.lineWidth = 1.3; ctx.beginPath(); for (const [p, q, r, s] of lines) { ctx.moveTo(...P(p, q)); ctx.lineTo(...P(r, s)); } ctx.stroke(); }
  }
  if (D.art) D.art(a, b, y, z0, z1, va, vbR);
  if (y1 === y) {
    for (const st of stains) if (Math.abs(st.y - y) < 14 && st.x > a && st.x < b) { const z = ((st.x * 13.7) % 1 + 1) % 1 * 40 - 20; ctx.globalAlpha = Math.min(1, st.life); ctx.fillStyle = st.color; ctx.beginPath(); ctx.ellipse(s3X(st.x, z), s3Y(y, z), PX() * st.w * 1.1, PX() * st.w * 0.4 + 0.6, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 1; s3Shadows(a, b, y, true);
  }
  ctx.restore();
}
// what lies on each floor
function s3Cracks(y, va, vb, step, seed, f) { for (let i = Math.floor(va / step); i * step < vb; i++) { const h = k => hash(i * 7.3 + k * 3.1 + seed), z = lerp(S3.BACK + 8, S3.FRONT - 8, h(1)), x = (i + h(2) * 0.8) * step; f([[x, z], [x + 16 + h(3) * 14, z + 9 - h(4) * 18], [x + 34 + h(5) * 16, z + 4 - h(6) * 8], [x + 52 + h(7) * 26, z + 16 - h(8) * 32]].map(([p, q]) => [s3X(p, q), s3Y(y, q)]), h); } }
function s3Lava(a, b, y, z0, z1, va, vb) {
  const p = 0.5 + 0.5 * Math.sin(time * 3); ctx.lineCap = ctx.lineJoin = 'round';
  for (const [w, c] of [[6, `rgba(210,35,0,${0.35 + 0.25 * p})`], [2.8, `rgba(255,120,20,${0.7 + 0.3 * p})`], [1.1, '#ffe066']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); s3Cracks(y, va, vb, 74, 2.2, q => q.forEach(([X, Y], i) => i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y))); ctx.stroke(); }
}
function s3Grass(a, b, y, z0, z1, va, vb) {
  ctx.strokeStyle = 'rgba(20,95,25,0.6)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.beginPath();
  for (let i = Math.floor(va / 31); i * 31 < vb; i++) { const z = lerp(z0 + 4, z1 - 3, hash(i * 2.9)), x = s3X((i + hash(i)) * 31, z), Y = s3Y(y, z), h = 4 + hash(i * 5.1) * 4; ctx.moveTo(x - 3, Y - h * 0.8); ctx.lineTo(x, Y); ctx.lineTo(x + 0.5, Y - h); ctx.moveTo(x, Y); ctx.lineTo(x + 3.5, Y - h * 0.7); } ctx.stroke();
}
function s3Moss(a, b, y, z0, z1, va, vb) { ctx.fillStyle = 'rgba(79,127,58,0.8)'; for (let i = Math.floor(va / 120); i * 120 < vb; i++) { const z = lerp(z0, z1, hash(i * 3.3)), x = (i + hash(i * 1.7)) * 120; ctx.beginPath(); ctx.ellipse(s3X(x, z), s3Y(y, z), 20 + hash(i) * 26, 4 + hash(i * 2) * 3, 0, 0, Math.PI * 2); ctx.fill(); } }
function s3Snow(a, b, y, z0, z1, va, vb) { ctx.fillStyle = 'rgba(120,175,220,0.28)'; for (let i = Math.floor(va / 90); i * 90 < vb; i++) { const z = lerp(z0, z1, hash(i * 4.3)), x = (i + hash(i * 1.3)) * 90; ctx.beginPath(); ctx.ellipse(s3X(x, z), s3Y(y, z), 40 + hash(i) * 40, 2 + hash(i * 2) * 2.4, 0, 0, Math.PI * 2); ctx.fill(); } }
function s3Sand(a, b, y, z0, z1, va, vb) {
  ctx.fillStyle = 'rgba(168,110,66,0.3)'; for (let i = Math.floor(va / 110); i * 110 < vb; i++) { const z = lerp(z0, z1, hash(i * 4.9)), x = (i + hash(i * 2.3)) * 110; ctx.beginPath(); ctx.ellipse(s3X(x, z), s3Y(y, z), 34 + hash(i) * 40, 2.4, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.strokeStyle = 'rgba(110,66,38,0.6)'; ctx.lineWidth = 1.4; ctx.beginPath(); s3Cracks(y, va, vb, 118, 6.1, q => q.forEach(([X, Y], i) => i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y))); ctx.stroke();
}
function s3Curtain(a, b, y, z0, z1) { ctx.fillStyle = 'rgba(255,255,255,0.72)'; ctx.fillRect(CHAMBER.l - 6000, y - 60, 6000, 120); ctx.fillRect(CHAMBER.r, y - 60, 6000, 120); }
function s3Lot(a, b, y, z0, z1, va, vb) {                                   // the diner's car park: parking stripes, cracks - then its dark, and the light from the windows
  const roof = PLATFORMS.find(p => p.tag === 'roof'), l = roof ? roof.x : 470, r = roof ? roof.x + roof.w : 1010, mid = (l + r) / 2;
  ctx.strokeStyle = 'rgba(15,15,17,0.8)'; ctx.lineWidth = 1.3; ctx.beginPath(); s3Cracks(y, va, vb, 130, 3.7, q => q.forEach(([X, Y], i) => i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y))); ctx.stroke();
  for (let i = Math.floor((va - 40) / 110); i * 110 < vb; i++) { const x = i * 110 + 40; s3Poly([[x, -30], [x + 6, -30], [x + 6, S3.FRONT], [x, S3.FRONT]].map(([p, z]) => [s3X(p, z), s3Y(y, z)]), 'rgba(235,235,225,0.7)'); }
  s3Poly(s3Top(l - 30, r + 30, y, S3.BACK, -8), '#8c8a84');
  for (const [r0, r1, r2, c] of [[mid, 220, 1300, 0], [mid, 40, 620, 1]]) { const g = ctx.createRadialGradient(r0, y - (c ? 0 : 60), r1, r0, y - (c ? 0 : 60), r2); if (c) { g.addColorStop(0, DINER.glow + '0.4)'); g.addColorStop(1, DINER.glow + '0)'); } else { g.addColorStop(0, 'rgba(4,4,8,0)'); g.addColorStop(0.55, 'rgba(4,4,8,0.35)'); g.addColorStop(1, 'rgba(4,4,8,0.82)'); } ctx.fillStyle = g; ctx.fillRect(va, y - 60, vb - va, 120); }
}
function s3Art(fn, z, y0, y1) {                                             // the stage's own drawing between two heights, stood at depth z
  const vb = viewBounds(), rnd0 = Math.random, burst0 = burst; ctx.save(); ctx.beginPath(); { const h = stageDef.hell && y1 > 1e5, l = h ? s3X(STAGE.x, z) : vb.l - 60, r = h ? s3X(STAGE.x + STAGE.w, z) : vb.r + 60; ctx.rect(l, y0, r - l, y1 - y0); ctx.clip(); }
  if (z) { ctx.translate(cam.x, z * D3.TILT); ctx.scale(s3K(z), 1); ctx.translate(-cam.x, 0); }
  if (y1 > 1e5) { Math.random = realRandom; burst = () => {}; }              // (the second go: no extra spray, and no touching the fight's dice)
  try { fn(); } finally { Math.random = rnd0; burst = burst0; ctx.restore(); }
}
function s3Platform(p, D, y = p.y) {
  const q = D.pl, box = p.solid && p.tag !== 'cave' && p.tag !== 'isle', z0 = q.z0 !== undefined ? q.z0 : S3.PBACK, z1 = box ? 0 : q.z1 !== undefined ? q.z1 : S3.PFRONT, th = q.th || 11, a = p.x, b = p.x + p.w, yf = s3Y(y, z1), xa = s3X(a, z1), xb = s3X(b, z1);
  if (!box) {
    if (q.lip) { for (const x of [a, b]) s3Poly([[s3X(x, z0), s3Y(y, z0)], [s3X(x, z1), yf], [s3X(x, z1), yf + th], [s3X(x, z0), s3Y(y, z0) + th]], shade(q.lip, 0.6)); ctx.fillStyle = q.lip; ctx.fillRect(xa, yf, xb - xa, th); ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(xa, yf + th - 3, xb - xa, 3); }
    else s3Hazard(xa, yf, xb - xa, 12);
    ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.fillRect(a + 6, yf + th, p.w - 12, 7);   // (its shade on whatever's under it)
  }
  s3Surface(a, b, y, z0, z1, { row: q.line ? 2 : 0, col: 64, line: q.line, ...q }, z0, z1);
  ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(xa, yf - 1, xb - xa, 2);
}
function s3Hazard(x, y, w, h) {                                              // the skyscraper's slabs: steel, with hazard stripes on the open ends
  ctx.fillStyle = '#5c6372'; ctx.fillRect(x, y, w, h);
  for (const ex of [x, x + w - 36]) { ctx.save(); ctx.beginPath(); ctx.rect(ex, y, 36, h); ctx.clip(); ctx.fillStyle = '#f2c230'; ctx.fillRect(ex, y, 36, h); ctx.fillStyle = '#1a1a1a'; for (let k = -2; k < 5; k++) s3Poly([[ex + k * 10, y + h], [ex + k * 10 + 5, y + h], [ex + k * 10 + 5 + h, y], [ex + k * 10 + h, y]], '#1a1a1a'); ctx.restore(); }
}
function s3Ring() {                                                          // THE WRESTLING RING, up on the floor: a mat with four corners, its skirt in front, ropes round the back and the sides
  const L = ringL(), R = ringR(), T = ringTop(), B = -84, F = 34, D = { top: ['#b9b5a9', '#f0ede3'], line: 'rgba(120,115,100,0.25)', row: 1, col: 160 }, f0 = s3Y(T, F), y0 = s3Y(STAGE.y, F), xa = s3X(L, F), xb = s3X(R, F);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(xa - 12, y0 - 2, xb - xa + 24, 7);
  for (const x of [L, R]) s3Poly([[s3X(x, B), s3Y(T, B)], [s3X(x, F), f0], [s3X(x, F), y0], [s3X(x, B), s3Y(STAGE.y, B)]], '#122a66');
  ctx.fillStyle = '#1b3a8a'; ctx.fillRect(xa, f0, xb - xa, y0 - f0); ctx.fillStyle = '#16307a'; for (let x = L + 30; x < R; x += 60) ctx.fillRect(s3X(x, F), f0 + 8, 3, y0 - f0 - 8);
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.font = `26px ${MARKER_FONT}`; ctx.textAlign = 'center'; ctx.fillText('DOODLE BROTHERS WRESTLING', s3X((L + R) / 2, F), f0 + (y0 - f0) / 2 + 12);
  s3Surface(L, R, T, B, F, { ...D, art: () => { ctx.save(); ctx.translate(s3X((L + R) / 2, -24), s3Y(T, -24)); ctx.scale(1, 0.24); ctx.strokeStyle = ctx.fillStyle = 'rgba(42,79,160,0.35)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, 54, 0, Math.PI * 2); ctx.stroke(); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 42, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); } }, B, F);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(xa, f0 - 1, xb - xa, 3);
  for (const x of [L, R]) { const p = s3X(x, F), q = s3X(x, B), yb = s3Y(T, B);
    for (const [c, h] of [['#d8262a', 34], ['#f2f2f2', 62], ['#2a5bd8', 90]]) { ctx.strokeStyle = c; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(q, yb - h); ctx.lineTo(p, f0 - h); ctx.stroke(); }
    ctx.fillStyle = '#9aa0ab'; ctx.fillRect(p - 6, f0 - 108, 12, 112); for (const [c, h] of [['#d8262a', 34], ['#f2f2f2', 62], ['#2a5bd8', 90]]) { ctx.fillStyle = c; ctx.fillRect(p - 9, f0 - h - 9, 18, 18); } }
}
function s3Any(art) {
  const D = s3Def(), s = STAGE, B = D.B || S3.BACK, F = D.F || S3.FRONT, vb = viewBounds(), oy = D.rock ? Math.sin(time * 1.1) * 3 : 0, under = D.under || !!stageDef.ship && typeof BG3 !== 'undefined' && BG3.drew, y = s.y + oy, L = s.x, R = s.x + s.w, f0 = s3Y(y, F);
  let segs = [[L, R]];
  if (stageDef.sanctum) { segs = []; let x = L; for (const h of stageHoles().slice().sort((a, b) => a[0] - b[0])) { segs.push([x, h[0]]); x = h[1]; } segs.push([x, R]); }
  const strip = (z0, z1) => { for (const [a, b] of segs) s3Surface(a, b, y, z0, z1, D, B, F); };
  ctx.save(); ctx.lineJoin = 'round';
  if (D.side && !(under && !D.under)) for (const x of [L, R]) s3Poly([[s3X(x, B), s3Y(y, B)], [s3X(x, F), f0], [s3X(x, F), f0 + 60], [s3X(x, B), s3Y(y, B) + 50]], D.side);
  if (under) strip(B, 0);
  const solid = PLATFORMS.filter(p => D.pl && !p.ramp && !['fill', 'fork', 'cavewall'].includes(p.tag)).sort((a, b) => b.y - a.y), ramps = D.flat ? PLATFORMS.filter(p => p.ramp) : [];
  if (D.flat) art(); else { s3Art(art, D.back ? B : 0, -1e5, under ? y : f0); s3Art(art, F, f0, 1e6); }
  if (stageDef.tourney) {                                                    // the GRASS round the ring has a top too (it's the ring-out floor)
    const gy = grassY(), G = { top: ['#3f9a38', '#5cc452'], row: 3, col: 80, alt: '#4aa741', art: s3Grass }; s3Surface(BLAST.left - 600, L + (s3X(L, F) < L ? s3X(L, F) - L : 0), gy, B, F, G, B, F); s3Surface(R + (s3X(R, F) > R ? s3X(R, F) - R : 0), BLAST.right + 600, gy, B, F, G, B, F);
  }
  for (const p of ramps) s3Surface(p.x, p.x + p.w, p.ramp[0], 0, 20, D.pl, -40, 20, p.ramp[1]);
  strip(under ? 0 : B, F);
  for (const [a, b] of segs) { ctx.fillStyle = D.edge; ctx.fillRect(s3X(a, F), f0 - 1.5, s3X(b, F) - s3X(a, F), 3); if (D.flat) { ctx.fillStyle = '#4f8f38'; for (let x = a; x < b; x += 14) { ctx.beginPath(); ctx.arc(s3X(x + 7, F), f0 + 1, 7.5, 0, Math.PI); ctx.fill(); } } }
  if (stageDef.ring) s3Ring();
  for (const p of solid) s3Platform(p, p.tag === 'isle' || p.tag === 'gate' && stageDef.sanctum ? { pl: { ...D.pl, top: D.top, lip: '#4f8f38', line: null, art: s3Grass } } : D, p.y + oy);
  ctx.restore();
}
{ const stage0 = drawStage; drawStage = function () { if (!s3Can()) return stage0(); if (stageDef.name === 'RUINS') drawStage3D(); else s3Any(stage0); }; }
