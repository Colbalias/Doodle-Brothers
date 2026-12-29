'use strict';
// ---------------- COLBY: GOD OF COMBAT (neutral ultimate) - IN 3D ----------------
// Combat Gods, 5:05 - 5:19, shot for shot, on the clip's own audio (RG.src). The dash catch, the perfect block and the launch at the end are
// still the ones in 05-ultimates.js; everything between them is here. Seconds into the audio:
//   0     brood, "I'VE HAD ENOUGH!"     1.25  them, alone      1.46  RAMMED - and the blitz, straight through them twice
//   3.44  fist meets fist               4.2   HE WEAVES: left, right, down     4.97  THE DODGES: every blow goes through a blue after-image of him, blue lines where he went
//   5.82  caught out: COUNTER (kanji)   6.55  THE FLURRY: ten blows, each a held moment with its kanji, each dead on its hit in the audio; in between he's a line of light     9.14  the red one
//   9.66  THE FINAL PUNCH, three times: ANGLE 1 out of the screen, ANGLE 2 from straight above, ANGLE 3 close, from the side
//   12.4  X-RAY: gold, red, green - the skull cracks, piece by piece, and SHATTERS      14.08  ...and only then are they sent
const GOC = { bad: false, end: 14.08, total: 47,   // (total: how many of RG.perHit it adds up to before the last hit - the same as it always did)
  a1: 9.56, a2: 10.7, ch: 11.45, a3: 11.72, sk: 12.4, green: 12.78, cracks: [12.57, 12.83, 13.08, 13.29], burst: 13.64,
  // [when, how much of the damage]
  hits: [[1.48, 2], [2.11, 1], [2.6, 1], [2.79, 1], [3.0, 1], [3.26, 1], [3.8, 2], [5.98, 2], [6.36, 1], [6.55, 1], [6.72, 2.3], [6.925, 2.3], [7.18, 2.3], [7.43, 2.3], [7.68, 2.3], [7.89, 3.2], [8.43, 2.3], [8.68, 2.3], [8.97, 2.3], [9.137, 5.4], [10.2, 4], [11.08, 4], [11.95, 5], [12.57, 1], [12.83, 1], [13.08, 1], [13.29, 1], [13.64, 3]],
  // the flurry, all in one shot: [when it lands, how he hits, the kanji]. He goes clean through them every time, so the next one's always from the other side
  flurry: [[6.55, 'kick'], [6.72, 'punch', '斬'], [6.925, 'kick', '蹴'], [7.18, 'dash', '斬'], [7.43, 'upper', '打'], [7.68, 'kick', '蹴'], [7.89, 'punch', '毆'], [8.43, 'kick', '蹴'], [8.68, 'upper', '打'], [8.97, 'punch', '毆'], [9.137, 'kick', '爆'], [9.32]], heavy: 7.89,   // (each one ON its hit in the audio, to the hundredth - the same ten the clip gives a kanji. heavy: the one that's held)
  // the dodges: when he goes, and which side of them he turns up on
  blink: [[4.97, 1], [5.29, -1], [5.55, 1]] };
// (RG.hit has noXray: the skull breaks IN the scene, before they're sent - not a second time on the stage)
const GOC_UNIT = GOC.total / GOC.hits.reduce((s, h) => s + h[1], 0);
const GOC_SFX = [[0.23, () => sfx.clash(true)], [1.46, () => sfx.whoosh(true)], [2.52, () => sfx.whoosh(true)], [2.92, () => sfx.whoosh(true)], [3.55, () => sfx.clash(false)], ...[4.23, 4.47, 4.7].map(t => [t, () => sfx.whoosh(false)]), ...GOC.blink.map(b => [b[0], () => sfx.vanish && sfx.vanish(0.6)]), [5.8, () => sfx.vanish && sfx.vanish(0.6)], [5.9, () => sfx.clash(true)], ...[8.25].map(t => [t, () => sfx.whoosh(false)]), [9.6, () => sfx.whoosh(true)], [10.74, () => sfx.whoosh(true)], [11.47, () => sfx.whoosh(true)]];

// ================ WHAT HAPPENS (the same on every computer, however it's drawn) ================
function stepGodScene(f, a, dt) {
  const v = a.victim, pw = powerOf(f) * (f.ultPower || 1);
  if (!v || !fighters.includes(v) || v.respawnTimer > 0 || v.out) { a.victim = null; a.freeze = false; stopRgSong(f, 0.5); f.action = { type: 'land', t: 0, dur: 0.3 }; return; }
  if (!a.home) Object.assign(a, { home: { fx: f.x, fy: f.y, vx: v.x, vy: v.y }, hitN: 0, sfxN: 0, S: null, cam: null, streaks: [], arcs: [], impacts: [], coil: 0, eyes: 0, hideC: false });
  a.T += dt / uiRealRate();
  { const h = f.rgSong; if (h && h.el && !h.el.paused && !h.el.ended && !netActive()) { const ct = h.el.currentTime - RG.from; if (ct > 0.05 && Math.abs(ct - a.T) < 0.6) a.T = ct; } }   // (locked to the audio when it's playing, offline)
  const T = a.T, h = a.home; a.pose = RG_P.ready; a.vPose = RG_V.stand;
  Object.assign(f, { x: h.fx, y: h.fy, vx: 0, vy: 0, face: a.F }); Object.assign(v, { x: h.vx, y: h.vy, vx: 0, vy: 0, face: -a.F, shielding: false });
  if (!v.action || v.action.type !== 'rgVictim') v.action = { type: 'rgVictim', t: 0, by: f }; v.action.pose = a.vPose;
  while (a.hitN < GOC.hits.length && T >= GOC.hits[a.hitN][0]) {
    const w = GOC.hits[a.hitN++][1]; v.damage += RG.perHit * pw * w * GOC_UNIT * (rgEchoOf(f) ? 2 : 1);   // (his MIRROR: every hit twice)
    sfx.hit(w >= 3 ? 1 : w >= 1.5 ? 0.6 : 0.3); if (w >= 3 && sfx.huge) sfx.huge();
  }
  while (a.sfxN < GOC_SFX.length && T >= GOC_SFX[a.sfxN][0]) GOC_SFX[a.sfxN++][1]();
  if (T >= GOC.end) {                                              // ...SENT: from the same place as ever, so it kills when it always did
    const E = RG_COMBO.B[RG_COMBO.B.length - 1]; v.x = a.vx0 + a.F * E.vx; v.y = a.gy - E.vy; f.x = v.x - a.F * 54; f.y = v.y;
    cam.x = v.x; cam.y = v.y - 60; rgFinish(f, a, v, pw, a.F);
  }
}
{ const s0 = stepReaperGod; stepReaperGod = function (f, a, dt) { return a.ph === 'scene' ? stepGodScene(f, a, dt) : s0(f, a, dt); }; }

// ================ HOW IT LOOKS ================
{
const { add, sub, mul, nrm, mix, smo, ball, tube, grid, PI2 } = R3.kit, put = IK3.put, C = GOC;
const CY = '#35d6ff', CYH = '#c8f6ff', GD = '#ffc414', GDH = '#fff1a0', OR = '#ffb48a';
let flat = false, A = null;                                          // (flat: no 3D on this machine, or SKETCH / PIXEL - the same shots with the flat fighters)
const lit = () => sketch ? 'source-over' : 'lighter', k01 = (a, b, t) => clamp((t - a) / (b - a), 0, 1), out = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
const show = e => { if (flat) IK3.jobs = []; else IK3.show(e); };
const fill = (c, a = 1) => { if (a <= 0) return; ctx.save(); ctx.globalAlpha = Math.min(1, a); ctx.fillStyle = c; ctx.fillRect(-OX - 300, -OY - 300, SW + 600, SH + 600); ctx.restore(); };
const comp = (op, c, a = 1) => { ctx.save(); ctx.globalCompositeOperation = op; fill(c, a); ctx.restore(); };
const invert = () => comp('difference', '#ffffff'), mono = () => comp('saturation', '#808080');
const glow = (x, y, rx, ry, c, a) => { if (!sketch) FX3.glow(x, y, rx, ry, c, a); };
const quake = (T, k) => { if (k > 0) ctx.translate(Math.sin(T * 97) * k, Math.cos(T * 83) * k * 0.8); };

// ---- light: a blade of it, a beam right across the screen, the lines he leaves, a curved cut, a hit, a shockwave ----
const lens = (x, y, L, w, rot, col, a = 1) => { if (a <= 0 || w < 0.3) return; ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = Math.min(1, a); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-L, 0); ctx.quadraticCurveTo(0, -w, L, 0); ctx.quadraticCurveTo(0, w, -L, 0); ctx.fill(); ctx.restore(); };
const glint = (x, y, s, a, rot = 0) => { if (a <= 0) return; glow(x, y, 150 * s, 110 * s, CY, a); lens(x, y, 330 * s, 9 * s, rot, CYH, a); lens(x, y, 90 * s, 7 * s, rot + 1.57, CYH, a); lens(x, y, 200 * s, 4 * s, rot, '#ffffff', a); };
// a line of speed between two places in the world: fat where he is now, a hair where he was
function zip(a, b, w, col, al) {
  const p = IK3.P(a), q = IK3.P(b); if (al <= 0 || !p.on || !q.on) return; const d = Math.hypot(q.x - p.x, q.y - p.y) || 1, nx = -(q.y - p.y) / d, ny = (q.x - p.x) / d; ctx.save(); ctx.globalCompositeOperation = lit();
  for (const [k, c, o] of [[1, col, 0.45], [0.55, col, 0.85], [0.18, '#ffffff', 0.95]]) { const u = w * p.k * k / 2, g = ctx.createLinearGradient(p.x, p.y, q.x, q.y); g.addColorStop(0, c); g.addColorStop(0.55, c); g.addColorStop(1, col + '00'); ctx.globalAlpha = Math.min(1, o * al); ctx.fillStyle = g; const hx = lerp(p.x, q.x, 0.16), hy = lerp(p.y, q.y, 0.16); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.quadraticCurveTo(lerp(p.x, hx, 0.45) + nx * u, lerp(p.y, hy, 0.45) + ny * u, hx + nx * u, hy + ny * u); ctx.lineTo(q.x, q.y); ctx.lineTo(hx - nx * u, hy - ny * u); ctx.quadraticCurveTo(lerp(p.x, hx, 0.45) - nx * u, lerp(p.y, hy, 0.45) - ny * u, p.x, p.y); ctx.fill(); }
  ctx.restore();
}
// THE LINE he leaves: just the one, off the middle of him
const zips = (a, b, al, w = 1, ex = 40, col = CY) => { const d = nrm(sub(b, a)); zip(add(a, [0, -52, 0]), add(add(b, mul(d, ex)), [0, -52, 0]), 34 * w, col, al); };
function beam(y, u, dir = 1, w = 26, col = CY) {                     // tearing across the whole screen. u: 0..1
  if (u <= 0 || u >= 1) return; const g = out(u / 0.3), al = 1 - smo(0.45, 1, u), x0 = dir > 0 ? -OX - 100 : W + OX + 100, x1 = x0 + dir * (SW + 260) * g; ctx.save(); ctx.globalCompositeOperation = lit();
  for (const [k, c, o] of [[1.7, col, 0.35], [1, col, 0.9], [0.4, '#ffffff', 1]]) { ctx.globalAlpha = o * al; ctx.fillStyle = c; const h = w * k * (1 - 0.5 * u); ctx.beginPath(); ctx.moveTo(x0, y - h); ctx.quadraticCurveTo((x0 + x1) / 2, y - h * (0.9 + 0.4 * Math.sin(u * 9)), x1, y); ctx.quadraticCurveTo((x0 + x1) / 2, y + h * 0.9, x0, y + h * 0.8); ctx.fill(); } ctx.restore();
  lens(lerp(x0, x1, 0.8), y, 620, 5, 0, '#ffffff', al);
}
function curve(pts, u, w = 20, col = CY) {                           // a cut: it runs along its curve (screen points), fat in the middle, a glint at its head
  if (u <= 0 || u >= 1) return; const n = 22, e = out(u / 0.45), s = smo(0.3, 1, u), at = k => { const [a, b, c] = pts; return [0, 1].map(j => (1 - k) * (1 - k) * a[j] + 2 * k * (1 - k) * b[j] + k * k * c[j]); }; ctx.save(); ctx.globalCompositeOperation = lit();
  for (const [m, c, o] of [[1.9, col, 0.3], [1, col, 1], [0.35, '#ffffff', 1]]) { const L = [], R = []; for (let i = 0; i <= n; i++) { const k = lerp(s, e, i / n), p = at(k), q = at(k + 0.01), d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, h = w * m * Math.sin(Math.PI * Math.pow(i / n, 0.8)) * 0.5 + 0.5, nx = -(q[1] - p[1]) / d * h, ny = (q[0] - p[0]) / d * h; L.push([p[0] + nx, p[1] + ny]); R.push([p[0] - nx, p[1] - ny]); }
    ctx.globalAlpha = o; ctx.fillStyle = c; ctx.beginPath(); for (const p of L) ctx.lineTo(p[0], p[1]); for (const p of R.reverse()) ctx.lineTo(p[0], p[1]); ctx.fill(); } ctx.restore(); const h = at(e); glint(h[0], h[1], 1, 1 - s, 0.1);
}
function spark(q, u, s = 1, cols = ['#ffffff', CY, CYH]) {
  if (!q || u < 0 || u >= 1) return; const e = out(u); glow(q.x, q.y, 260 * s * (1 - u), 220 * s * (1 - u), cols[1], 1 - u); ctx.save(); ctx.globalCompositeOperation = lit();
  for (let i = 0; i < 22; i++) { const a = i / 22 * PI2 + hash(i) * 0.4, r = s * (24 + 230 * e * hash(i * 3)), l = s * (30 + 120 * hash(i * 5)) * (1 - u); lens(q.x + Math.cos(a) * (r + l / 2), q.y + Math.sin(a) * (r + l / 2), l, 7 * s * (1 - u), a, cols[i % 3]); } ctx.restore();
  ctx.save(); ctx.globalAlpha = 1 - u; ctx.fillStyle = '#ffffff'; ctx.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * PI2 + 0.3, r = s * (i % 2 ? 22 : 80 + 46 * hash(i)) * (1 - u * 0.6); ctx.lineTo(q.x + Math.cos(a) * r, q.y + Math.sin(a) * r); } ctx.fill(); ctx.restore();
}
function shock(q, u, s = 1, dir = 1, col = OR) {                     // the air splitting: a standing arc, a cone behind it, a line of light clean across
  if (!q || u <= 0 || u >= 1) return; const e = out(u), al = 1 - u; lens(q.x, q.y, 1500, 34 * s * al, 0, col, 0.55 * al); lens(q.x, q.y, 1400, 11 * s * al, 0, '#ffffff', al);
  for (let i = 0; i < 3; i++) { const r = s * (70 + 260 * e) * (1 - i * 0.18); FX3.ring3(q.x + dir * s * (30 + 190 * e * (i + 1) / 2), q.y, r * 0.3, r, 0, (20 - 5 * i) * s * al, i === 1 ? '#ffffff' : col, al * 0.9); }
}
const vig = (a, c = '0,0,0') => { const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H * 1.1); g.addColorStop(0, `rgba(${c},0)`); g.addColorStop(1, `rgba(${c},${a})`); ctx.fillStyle = g; ctx.fillRect(-OX - 300, -OY - 300, SW + 600, SH + 600); };
// lines racing across the screen (rot: which way)
const lines = (n, T, a, rot, cols, v = 5200, sz = 1) => { if (a <= 0) return; ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(rot); const R = 1300; for (let i = 0; i < n; i++) { const L = 240 + 620 * hash(i * 3), x = ((hash(i * 7) * 2 * R + T * v * (0.6 + 0.7 * hash(i))) % (2 * R)) - R; lens(x, (hash(i * 1.9) - 0.5) * 1400, L, sz * (3 + 22 * hash(i * 5)), 0, cols[i % cols.length], a * (0.25 + 0.75 * hash(i * 11))); } ctx.restore(); };
const burstLines = (q, n, a, cols, T) => { if (a <= 0) return; ctx.save(); const s = Math.floor(T * 30); for (let i = 0; i < n; i++) { const an = i / n * PI2 + 0.2 * hash(i + s), r = 200 + 260 * hash(i * 3 + s), w = 0.006 + 0.022 * hash(i * 5 + s); ctx.globalAlpha = a * (0.3 + 0.7 * hash(i * 7)); ctx.fillStyle = cols[i % cols.length]; ctx.beginPath(); ctx.moveTo(q.x + Math.cos(an) * r, q.y + Math.sin(an) * r); ctx.lineTo(q.x + Math.cos(an - w) * 1900, q.y + Math.sin(an - w) * 1900); ctx.lineTo(q.x + Math.cos(an + w) * 1900, q.y + Math.sin(an + w) * 1900); ctx.fill(); } ctx.restore(); };

// ---- THE PLACE: the very stage they're fighting on - its own scenery (75 / 76, seen through this camera), its own floor and platforms ----
const RUIN = { top: ['#6b5a4c', '#a48c73'], line: '#54463c', alt: '#7c6a5a', row: 5, col: 110, edge: '#c0a789', side: '#3b322d', pl: { top: ['#6b5a4c', '#8f7963'], lip: '#4a3f38' } };
const MAT = { top: ['#b9b5a9', '#f0ede3'], line: 'rgba(120,115,100,0.35)', row: 2, col: 200, edge: '#ffffff', side: '#1b3a8a' };
const floorOf = () => stageDef.ring ? MAT : s3Def() || RUIN, floorC = () => s3Hex(floorOf().top, 0.45), dustC = () => floorOf().art === s3Grass ? '#a98a62' : floorC(), s3Hex = ([a, b], t) => '#' + [0, 1, 2].map(i => Math.round(lerp(d3Col(a)[i], d3Col(b)[i], t) * 255).toString(16).padStart(2, '0')).join('');
const ORG = () => A.a.home && A.a.home.gy !== undefined ? A.a.home.vx : 640 + clamp((A.a.home ? A.a.home.vx : A.v.x) - 640, -140, 140), FLR = () => A.a.home && A.a.home.gy !== undefined ? A.a.home.gy : STAGE.y, toS = x => A.F * (x - ORG());   // (the middle of the scene, on the stage; a place on the stage -> the scene's x. FLR: the floor it's on. home.gy given: it's exactly there, however near the edge)
function face3(pts, col, al = 1, stroke) {                           // a flat piece of the world, cut off where it passes the camera
  const C3 = IK3.C, N = 14, q = pts.map(p => { const d = sub(p, C3.eye); return [d[0] * C3.cr[0] + d[1] * C3.cr[1] + d[2] * C3.cr[2], d[0] * C3.cd[0] + d[1] * C3.cd[1] + d[2] * C3.cd[2], d[0] * C3.cf[0] + d[1] * C3.cf[1] + d[2] * C3.cf[2]]; }), o = [];
  for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; if (a[2] >= N) o.push(a); if ((a[2] >= N) !== (b[2] >= N)) o.push(mix(a, b, (N - a[2]) / (b[2] - a[2]))); } if (o.length < 3) return;
  ctx.globalAlpha = al; ctx.beginPath(); for (const p of o) ctx.lineTo(W / 2 + p[0] * C3.f / p[2], H / 2 + p[1] * C3.f / p[2]); ctx.closePath(); if (col) { ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = stroke || col; ctx.lineWidth = stroke ? 1.6 : 0.8; ctx.stroke(); } ctx.globalAlpha = 1;
}
const slab = (a, b, y, z0, z1) => [[a, y, z0], [b, y, z0], [b, y, z1], [a, y, z1]];
function ground(B, Fz) {
  const D = floorOf(), n = D.row ? Math.max(3, D.row) : 5, w = D.col === 'fit16' ? STAGE.w / 16 : D.col || 170, ex = IK3.C.eye[0], a = ex - 1500, b = ex + 1500, o = ORG(); ctx.save(); ctx.lineJoin = 'round';
  face3([[a, 0, Fz], [b, 0, Fz], [b, 170, Fz], [a, 170, Fz]], D.side || s3Hex([D.top[0], '#000000'], 0.45)); for (let i = Math.floor((ex - 700) / 84); i * 84 < ex + 700; i++) { const x = i * 84; face3([[x, 0, Fz], [x + 78, 0, Fz], [x + 72, 60 + 50 * hash(i * 3.1), Fz], [x + 6, 66 + 50 * hash(i * 3.1), Fz]], i % 2 ? '#ffffff' : '#000000', 0.05 + 0.05 * hash(i)); }
  for (let r = 0; r < n; r++) { const z0 = lerp(B, Fz, r / n), z1 = lerp(B, Fz, (r + 1) / n), off = ((r * 0.37) % 1) * w; face3(slab(a, b, 0, z0, z1), s3Hex(D.top, (r + 0.5) / n));
    if (D.row) { const g = o + off; for (let i = Math.floor((ex - 760 + g) / w); i * w - g < ex + 760; i++) { const x = i * w - g; if (D.alt && hash(i * 3.7 + r * 11.3) < 0.45) face3(slab(x, x + w, 0, z0, z1), D.alt, 0.6); if (D.line) face3(slab(x, x + 1.6, 0, z0, z1), D.line); } if (D.line && r) face3(slab(a, b, 0, z0, z0 + 1.6), D.line); } }
  if (!D.row) for (let i = Math.floor((ex - 700) / 62); i * 62 < ex + 700; i++) { const x = i * 62 + 40 * hash(i), z = lerp(B + 10, Fz - 10, hash(i * 4.3)), r = 24 + 40 * hash(i * 2.1), P = []; for (let k = 0; k < 10; k++) P.push([x + Math.cos(k / 10 * PI2) * r, 0, clamp(z + Math.sin(k / 10 * PI2) * r * 0.45, B, Fz)]); face3(P, s3Hex(D.top, i % 2 ? 0 : 1), 0.35);
    if (D.art === s3Lava) { let p = [x, 0, z]; for (let k = 0; k < 4; k++) { const q = [p[0] + 14 + 18 * hash(i + k), 0, clamp(p[2] + 40 * (hash(i * 3 + k) - 0.5), B, Fz)]; face3([[p[0], 0, p[2] - 3], [q[0], 0, q[2] - 3], [q[0], 0, q[2] + 3], [p[0], 0, p[2] + 3]], '#ff7a20', 0.6 + 0.3 * Math.sin(time * 3 + i)); p = q; } } }
  face3(slab(a, b, 0, Fz - 3, Fz), D.edge); face3([[a, 0, Fz], [b, 0, Fz], [b, 3, Fz], [a, 3, Fz]], D.edge, 0.6); ctx.restore();
}
function sign3(str, x0, x1, y0, y1, z, col, tiles) {                   // letters on a wall (they read the right way round when the scene's mirrored)
  const n = str.length, w = (x1 - x0) / n; for (let i = 0; i < n; i++) { const ch = str[A.F < 0 ? n - 1 - i : i]; if (ch === ' ') continue; const a = x0 + i * w, P = [[a, y0, z], [a + w, y0, z], [a, y1, z]].map(IK3.P); if (P.some(p => !p.on)) continue; if (tiles) face3([[a + 2, y0, z], [a + w - 2, y0, z], [a + w - 2, y1, z], [a + 2, y1, z]], tiles);
    ctx.save(); ctx.transform((P[1].x - P[0].x) / 100, (P[1].y - P[0].y) / 100, (P[2].x - P[0].x) / 100, (P[2].y - P[0].y) / 100, P[0].x, P[0].y); ctx.translate(50, 52); if (A.F < 0) ctx.scale(-1, 1); ctx.fillStyle = col; ctx.font = '900 88px "Arial Black", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(ch, 0, 0, 92); ctx.restore(); }
}
function diner() {                                                   // (WAFFLE HUT itself, and its sign)
  const r = PLATFORMS.find(p => p.tag === 'roof'), g = PLATFORMS.find(p => p.tag === 'sign'), z = -190, zb = -420, box = (a, b, y0, y1, c, zz = z) => face3([[a, y0, zz], [b, y0, zz], [b, y1, zz], [a, y1, zz]], c), side = (x, y0, y1, c) => face3([[x, y0, zb], [x, y0, z], [x, y1, z], [x, y1, zb]], c);
  if (r) { const u = toS(r.x + 14), v = toS(r.x + r.w - 14), a = Math.min(u, v), b = Math.max(u, v), y = r.y - STAGE.y, ex = IK3.C.eye[0]; if (ex < a) { side(a, y, 0, '#a8916a'); side(a, y, y + 46, '#c79a1c'); } if (ex > b) { side(b, y, 0, '#a8916a'); side(b, y, y + 46, '#c79a1c'); }
    box(a, b, y, 0, '#e8d6b0'); box(a, b, y, y + 46, '#f6c937'); box(a + 12, b - 12, y + 66, -34, '#3a2a1c'); const n = 7, w = (b - a - 32) / n; for (let i = 0; i < n; i++) { const x = a + 16 + i * w; box(x + 3, x + w - 3, y + 68, i === 3 ? 0 : -38, i === 3 ? '#b8742c' : '#ffd98a'); if (i === 3) box(x + 10, x + w - 10, y + 76, -56, '#ffe9b4'); else { box(x + 12, x + w - 12, y + 84, y + 90, '#c98a3a'); box(x + 20, x + 34, -62, -38, '#c8322a'); box(x + w - 34, x + w - 20, -62, -38, '#c8322a'); } }
    for (let i = 0; i < 26; i++) { const c = (b - a) / 26, x = a + i * c; face3([[x, y + 46, z], [x + c, y + 46, z], [x + c, y + 66, z + 26], [x, y + 66, z + 26]], i % 2 ? '#ffffff' : '#d5322a'); } const m = (a + b) / 2; sign3('WAFFLE HUT', m - 150, m + 150, y + 6, y + 42, z, '#14110c'); }
  if (g) { const u = toS(g.x), v = toS(g.x + g.w), a = Math.min(u, v), b = Math.max(u, v), y = g.y - STAGE.y, m = (a + b) / 2; box(m - 7, m + 7, y + 80, 0, '#565b66'); box(a, b, y, y + 92, '#14110c'); sign3('WAFFLE', a + 8, b - 8, y + 8, y + 40, z, '#14110c', '#f6c937'); sign3('HUT', m - 44, m + 44, y + 48, y + 84, z, '#14110c', '#f6c937'); }
}
function ledges() {                                                  // the stage's platforms, a step behind the fight so they're never in its way
  if (stageDef.diner) return diner();
  const D = floorOf(), Q = D.pl || RUIN.pl, z0 = -170, z1 = -96; if (stageDef.ring) { for (const [c, h] of [['#d8262a', 34], ['#f2f2f2', 62], ['#2a5bd8', 90]]) face3([[-1400, -h, z1], [1400, -h, z1], [1400, -h + 4, z1], [-1400, -h + 4, z1]], c); for (const x of [-470, 470]) face3([[x - 7, -108, z1], [x + 7, -108, z1], [x + 7, 0, z1], [x - 7, 0, z1]], '#9aa0ab'); return; }
  for (const p of PLATFORMS) { const y = p.y - FLR(); if (y > -60 || y < -520 || p.ramp || p.block && p.tag !== 'keep' || ['fill', 'fork', 'cavewall', 'cave', 'isle'].includes(p.tag)) continue; const u = toS(p.x), v = toS(p.x + p.w), a = Math.min(u, v), b = Math.max(u, v), th = Q.th || 12, lip = Q.lip || '#5c6372', ey = IK3.C.eye[1];
    if (ey > y + th) face3(slab(a, b, y + th, z0, z1), s3Hex([lip, '#000000'], 0.45)); if (ey < y) face3(slab(a, b, y, z0, z1), Q.top[1]); face3([[a, y, z1], [b, y, z1], [b, y + th, z1], [a, y + th, z1]], lip); face3([[a, y, z1], [b, y, z1], [b, y + 2.5, z1], [a, y + 2.5, z1]], Q.top[1]); }
}
function real2() {                                                   // (no 3D scenery - SKETCH, PIXEL, no graphics card: the flat stage itself, the camera put as near as it goes)
  const p = IK3.P([0, -50, 0]), c0 = { ...cam }, p0 = camPunch, z = clamp(p.k, 0.8, 5); ctx.save(); if (A.F < 0) { ctx.translate(W, 0); ctx.scale(-1, 1); }
  try { camPunch = 0; cam.z = z; cam.x = ORG() - A.F * (p.x - W / 2) / z; cam.y = FLR() - 50 - (p.y - H / 2) / z; withCover(ctx, () => { if (sketch) drawPaper(); else drawBackground(); }); ctx.save(); applyCamera(ctx); if (sketch) drawStageSketch(); else drawStage(); ctx.restore(); } finally { Object.assign(cam, c0); camPunch = p0; ctx.restore(); }
}
function real3() {
  if (flat || !bg3Can()) return false; const C3 = IK3.C, F = A.F, Z = 1.32, m = (v, k = 1) => [v[0] * F * k, v[1] * k, -v[2] * k]; let ok = false; BG3.eyeAt = { x: ORG() - BG3.CX + F * C3.eye[0], y: C3.eye[1] + (A.a.home && A.a.home.gy !== undefined ? FLR() - STAGE.y : stageDef.ring ? ringTop() - STAGE.y : 0), z: C3.eye[2], f: C3.f / Z, R: [...m(C3.cr, F), ...m(C3.cd), ...m(C3.cf)] };
  ctx.save(); if (F < 0) { ctx.translate(W, 0); ctx.scale(-1, 1); } ctx.translate(W / 2, H / 2); ctx.scale(Z, Z); ctx.translate(-W / 2, -H / 2); try { ok = BG3.draw(); } finally { BG3.eyeAt = null; ctx.restore(); } return ok;   // (drawn a bit past the edges of the screen: it shakes and tips)
}
function field(o = {}) {
  const dk = o.dark || 0; if (!real3()) real2(); else if (stageDef.diner) { ground(-150, 92); ledges(); } else { ledges(); ground(-150, 92); }
  if (sketch) return; if (o.teal) { comp('multiply', '#5fa8b8', o.teal); fill('#0c3a48', 0.22 * o.teal); } if (dk) { comp('multiply', '#4a4450', dk); fill('#08060c', 0.22 * dk); }
}
const puff = (p, u, s, n = 14, spread = [1, 0.6, 1], col = dustC()) => { if (u <= 0 || u >= 1) return; if (flat) { IK3.dust(p, u, col, 9); return; } for (let i = 0; i < n; i++) { const b = i / n * PI2 + hash(i), d = s * (30 + 190 * out(u)) * (0.45 + 0.7 * hash(i * 3)); put(IK3.cloud(i % 5, col), [p[0] + Math.cos(b) * d * spread[0], p[1] - 12 - Math.abs(Math.sin(b * 1.7)) * d * spread[1], p[2] + Math.sin(b) * d * 0.5 * spread[2]], { s: s * (0.3 + 0.42 * hash(i * 5)) * Math.sin(Math.PI * Math.pow(u, 0.4)), ry: i, line: 0, al: 1 - smo(0.35, 0.95, u) }); } show({ dk: '#6a4a48', w: 0 }); };

// ---- THE TWO OF THEM. at: the middle of them; th: turned from facing right (0) toward us (a quarter turn). Gives back where their head and hands are on the screen ----
function body(p, at, s, th, ps, o = {}) {
  const q = IK3.P(at); if (q.z < 24 || q.k > 22) return null; const g = figureOf(p), face = Math.cos(th) >= -0.0001 ? 1 : -1, S = s * q.k, r = o.rot || 0;
  const fig = { ...g, x: 0, y: 0, vx: 0, vy: 0, face, squash: 0, pose: ps, noScythe: true }; if (!flat) fig.d3 = { ...(g.d3 || {}), f: face, th, w: 0, up: 0, sty: 0, still: true, lens: o.lens }; else delete fig.d3;
  let t; if (flat) { const B = onePunchBody({ x: 0, y: 0, face, look: g.look, transformed: g.transformed }, ps); t = { head: B.head, hA: B.hand, hB: B.hand }; } else { t = d3Build(fig, { noHair: true }, 0).tips; fig.d3.still = false; }
  const c = Math.cos(r), n = Math.sin(r), sc = (g.look && g.look.scale) || 1, res = { q, S, z: q.z, th, sc }; for (const k in t) { const X = t[k].x, Z = t[k].y + 50; res[k] = { x: q.x + (X * c - Z * n) * S, y: q.y + (X * n + Z * c) * S, s: t[k].s || 1 }; }
  if (o.only) return res; const al = o.al ?? 1; if (al <= 0.01) return res;
  ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(r); ctx.scale(S, S); ctx.translate(0, 50);
  if (o.tint) { if (o.edge) drawFigure(fig, { tint: o.edge, outline: Math.min(5, 9 / S), alpha: al }); drawFigure(fig, { tint: o.tint, alpha: al }); }
  else { drawFigure(fig, { tint: o.rim || FIG_OUTLINE_COLOR, outline: FIG_OUTLINE * Math.min(o.rim ? 1.6 : 1, (o.rim ? 6 : 4) / S), alpha: al }); if (o.filter) ctx.filter = o.filter; drawFigure(fig, { alpha: al }); ctx.filter = 'none'; if (o.wash) drawFigure(fig, { tint: o.washCol || CY, alpha: o.wash * al }); }
  ctx.restore(); D3.pend = null; return res;
}
// ...stood in the world: pos = their feet, yaw = which way they face (0 = the way he attacks, PI = back at him)
const man = (p, pos, yaw, ps, o = {}) => { const s = o.s || 1; if (o.shade !== 0 && !o.only) IK3.shadow([pos[0], 0, pos[2]], 36, Math.max(0, -pos[1]), o.shade ?? 0.4); return body(p, add(pos, [0, -50 * s, 0]), s, o.th ?? IK3.turn(yaw), ps, o); };
// (and his MIRROR, if it's out, doing the same from the other side of them)
const him = (pos, yaw, ps, o = {}) => { const e = o.vx !== undefined && !o.only && rgEchoOf(A.f); if (e) man(e, [2 * o.vx - pos[0], pos[1], pos[2]], Math.PI - yaw, ps, o.rimM ? { ...o, rim: o.rimM } : o); return man(A.f, pos, yaw, ps, o); };
const MIRB = () => clashBeamOf({ char: 'COLBALIAS', alt: 0 });         // (the MIRROR's light: he's Colbalias's spirit, so it's his red lightning)
const them = (pos, yaw, ps, o) => man(A.v, pos, yaw, ps, o);
const mv = (p, T, k = 1) => ({ ...p, lean: p.lean + 0.025 * k * Math.sin(T * 6), bob: p.bob + 1.3 * k * Math.sin(T * 7.3), armA: [p.armA[0] + 0.05 * k * Math.sin(T * 5.4), p.armA[1]], armB: [p.armB[0] + 0.05 * k * Math.sin(T * 5.1 + 1), p.armB[1]] });   // (nobody ever stands dead still)
const W3 = (b, h) => IK3.un(h.x, h.y, b.z);
// where the middle of him has to be for a tip of him to land on a point of the screen
const land = (p, at, s, th, ps, key, x, y, o) => { const b = body(p, at, s, th, ps, { ...o, only: true }); if (!b) return at; const h = b[key]; return add(add(at, mul(IK3.C.cr, (x - h.x) / b.q.k)), mul(IK3.C.cd, (y - h.y) / b.q.k)); };
const eyes = (b, col, a, sz = 1) => { if (b && a > 0) IK3.eyes({ x: b.head.x, y: b.head.y, r: 12 * b.S * b.sc, ch: 'COLBY', th: b.th }, col, a, sz); };
const G_ = {
  // THE POWER-UP (Goku, Vegeta, Krillin): square on, legs planted wide apart, knees bent out, elbows out, fists clenched. legW / wide / armW: legs, upper arms, forearms swung out to his sides
  brace: { ...pose({ lean: 0.3, bob: -14, armA: [1.25, 0.1], armB: [1.25, 0.1], legA: [1.1, 1.0], legB: [1.1, 1.0] }), wide: 1.5, armW: 0.75, legW: 1.2 },
  power: { ...pose({ lean: 0.22, bob: -13, armA: [1.2, -1.45], armB: [1.2, -1.45], legA: [1.05, 0.9], legB: [1.05, 0.9] }), wide: 1.35, armW: 1.15, legW: 1.25 },
  roar: { ...pose({ lean: 0.4, bob: -13, armA: [0.95, -0.75], armB: [0.95, -0.75], legA: [1.05, 0.9], legB: [1.05, 0.9] }), wide: 1.35, armW: 0.45, legW: 1.25 },
  braceF: pose({ lean: 0.25, bob: -15, armA: [0.95, 0.75], armB: [-0.95, -0.75], legA: [1.05, 1.0], legB: [-1.05, -1.0] }),
  powerF: pose({ lean: 0.05, bob: -13, armA: [1.2, -1.45], armB: [-1.2, 1.45], legA: [1.0, 0.95], legB: [-1.0, -0.95] }),
  guard: pose({ lean: 0.12, bob: -7, armA: [1.05, -1.6], armB: [0.75, -1.8], legA: [0.5, 0.45], legB: [-0.5, 0.35] }),
  sway: pose({ lean: 0.06, bob: -13, armA: [0.95, -1.8], armB: [0.7, -1.9], legA: [0.75, 0.75], legB: [-0.7, 0.6] }),
  duck: pose({ lean: 0.85, bob: -30, armA: [0.9, -1.7], armB: [0.6, -1.8], legA: [1.45, 2.0], legB: [-0.8, 1.6] }),
  slipB: pose({ lean: -0.52, bob: -9, armA: [0.7, -1.6], armB: [0.3, -1.6], legA: [0.75, 0.5], legB: [-0.5, 0.8] }),
  slipD: pose({ lean: 0.72, bob: -24, armA: [0.8, -1.7], armB: [0.5, -1.8], legA: [1.15, 1.6], legB: [-0.7, 1.2] }),
  cool: pose({ lean: -0.04, bob: -3, armA: [0.95, -1.9], armB: [0.7, -2.0], legA: [0.25, 0.12], legB: [-0.25, 0.1] }),
  horse: pose({ lean: 0.18, bob: -20, armA: [1.35, -0.7], armB: [-1.1, -1.4], legA: [1.1, 1.1], legB: [-1.1, 0.7] }),
  jab: pose({ lean: 0.28, bob: -8, armA: [1.6, 0], armB: [0.6, -1.8], legA: [0.8, 0.5], legB: [-0.75, 0.2] }),
  hook: pose({ lean: 0.45, bob: -9, armA: [0.4, -1.5], armB: [1.75, 0.1], legA: [0.8, 0.6], legB: [-0.8, 0.2] }),
  hay: pose({ lean: 0.72, bob: -12, armA: [1.9, 0.25], armB: [-1.2, -0.6], legA: [1.05, 0.7], legB: [-1.0, 0.15] }),
  vkick: pose({ lean: -0.35, bob: -4, armA: [-0.6, -1.1], armB: [0.8, -1.5], legA: [1.75, 0.05], legB: [-0.1, 0.15] }),
  vjump: pose({ lean: -0.3, bob: 0, armA: [2.4, -0.4], armB: [-0.9, -0.9], legA: [1.6, 0], legB: [0.7, 1.9] }),
  back: pose({ lean: 0.3, bob: -14, armA: [-1.5, -0.55], armB: [1.2, -1.0], legA: [1.05, 0.8], legB: [-1.0, 0.3] }),
  slug: pose({ lean: 0.6, bob: -12, armA: [1.62, 0], armB: [-1.0, -1.1], legA: [1.15, 0.8], legB: [-1.05, 0.15] }),
  fist: pose({ lean: 0.2, bob: -10, armA: [1.6, 0], armB: [-0.8, -1.3], legA: [1.0, 0.7], legB: [-0.95, 0.2] }),
  dive: pose({ lean: 0, bob: 0, armA: [3.1, 0], armB: [-0.5, -0.5], legA: [0.25, 0.2], legB: [-0.3, 0.7] }),
  laid: pose({ lean: 0, bob: 0, armA: [-0.9, 0.5], armB: [1.1, -0.5], legA: [0.35, 0.5], legB: [-0.35, 0.3] }),
  see: pose({ lean: -0.08, bob: -6, armA: [-0.75, -0.5], armB: [-0.35, -0.5], legA: [0.5, 0.3], legB: [-0.5, 0.3] }),
  curl: pose({ lean: 1.0, bob: -18, armA: [1.4, -0.4], armB: [0.8, -0.8], legA: [1.4, 1.8], legB: [0.5, 1.7] }),
};
const HURT = [RG_V.recoil, RG_V.bent, RG_V.arch, RG_V.twist, pose({ lean: 0.9, bob: -14, armA: [1.5, 0.3], armB: [1.0, 0.2], legA: [0.8, 1.0], legB: [-0.6, 0.5] })];
const STRIKE = { kick: [RG_P.kwind, RG_P.kick], punch: [G_.back, G_.slug], upper: [RG_P.crouch, RG_P.upper], dash: [RG_P.fly, RG_P.dash] };

// ---- HIS ARM, in real perspective (for the punch that comes out of the screen, and to look inside of): the same sleeve and bare fist he always has
const sq = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
const lump = (K, c, s, col, e = 0.55, o = {}) => grid(K, 20, 14, (i, r) => { const a = i / 20 * PI2, b = r / 14 * Math.PI, q = Math.pow(Math.sin(b), e); return [c[0] + q * sq(Math.cos(a), e) * s[0], c[1] - sq(Math.cos(b), e) * s[1], c[2] + q * sq(Math.sin(a), e) * s[2]]; }, col, { wrap: true, ctr: c, ...o });
const armCols = () => { const g = figureOf(A ? A.f : fighters.find(f => f.char === 'COLBY')); return [g.color, (g.look && g.look.headColor) || g.color]; };
const handM = c => IK3.mesh('gocHand' + c, K => ball(K, [0, 0, 0], [4.3, 4.3, 4.3], c, { C: 28, R: 20 })), sleeveM = c => IK3.mesh('gocSleeve' + c, K => tube(K, [[-31, 0, 0], [-16, 0, 0], [-3, 0, 0]], u => 4.7 - 1.0 * u, c, { C: 24, R: 16, round: 1, line: 1 }));
// (for the X-RAY only: the shape of a real forearm and fist round the bones, seen as glass)
const fistM = () => IK3.mesh('gocFist', K => { const B = '#e9b48c';
  tube(K, [[-168, 8, 0], [-120, 3, 0], [-66, 0, 0], [-20, 0, 0]], u => 20 + 7 * Math.sin(Math.PI * Math.min(1, u * 1.25)) - 6 * u, B, { C: 16, R: 14, line: 1 }); lump(K, [-7, -1, 0], [21, 17, 20], B);
  for (let i = 0; i < 4; i++) { const z = -14.7 + 9.8 * i, d = i === 0 || i === 3 ? 1.5 : 0; tube(K, [[2, -12, z], [13 - d, -14, z], [21 - d, -8, z], [22.5 - d, 3, z], [18 - d, 12, z], [4, 14, z]], u => 5.5, B, { C: 10, R: 14, round: 1, line: 1 }); ball(K, [14 - d, -13, z], [6.4, 5.4, 5.4], B, { C: 12, R: 8 }); }
  tube(K, [[-18, 10, 20], [-2, 15, 23], [12, 15, 17], [20, 13, 6]], u => 6.4 - 1.2 * u, B, { C: 10, R: 12, round: 1, line: 1 });
});
const armBonesM = () => IK3.mesh('gocBones', K => { const B = '#ffffff', b = (p, w) => tube(K, p, u => w * (0.75 + 0.7 * Math.pow(Math.abs(u * 2 - 1), 3)), B, { C: 10, R: 14, round: 1, line: 1 });
  b([[-164, 1, -6], [-90, -5, -6], [-26, -4, -7]], 5.5); b([[-166, 14, 6], [-90, 8, 7], [-26, 5, 8]], 6.5); for (let i = 0; i < 6; i++) ball(K, [-18 + 5 * (i % 2), -7 + 6 * (i % 3), -9 + 9 * ((i / 2) | 0)], [4.6, 4, 4.6], B, { C: 10, R: 7 });
  for (let i = 0; i < 4; i++) { const z = -14 + 9.5 * i; b([[-12, -4, z * 0.8], [12, -12, z]], 3); b([[15, -11, z], [21, 1, z]], 2.7); b([[20, 5, z], [8, 13, z]], 2.5); } b([[-14, 8, 16], [4, 14, 20]], 2.8); b([[7, 14, 19], [19, 12, 7]], 2.5);
});
const aim = d => ({ rz: Math.asin(clamp(d[1], -1, 1)), ry: Math.atan2(d[2], d[0]) });
// from: his shoulder, to: his fist
function reachOut(from, to, s = 1) {
  const [main, skin] = armCols(), q = IK3.P(to), g = IK3.P(from); if (!q.on || !g.on) return; const w = Math.min(7, 1.6 + 0.35 * q.k), a = Math.atan2(q.y - g.y, q.x - g.x), nx = -Math.sin(a), ny = Math.cos(a), r0 = 4.9 * s * g.k, r1 = 3.7 * s * q.k;
  const cone = (e, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(g.x, g.y, r0 + e, a + Math.PI / 2, a - Math.PI / 2); ctx.lineTo(q.x - nx * (r1 + e), q.y - ny * (r1 + e)); ctx.arc(q.x, q.y, r1 + e, a - Math.PI / 2, a + Math.PI / 2); ctx.fill(); };
  ctx.save(); cone(w, '#140e0c'); cone(0, sketch ? '#ffffff' : main); if (!sketch) { cone(0, main); ctx.clip(); const up = ny > 0 ? 1 : -1; ctx.globalAlpha = 0.22; ctx.fillStyle = '#5a4030'; ctx.beginPath(); ctx.moveTo(g.x + nx * up * r0 * 0.3, g.y + ny * up * r0 * 0.3); ctx.lineTo(q.x + nx * up * r1 * 0.3, q.y + ny * up * r1 * 0.3); ctx.lineTo(q.x + nx * up * r1 * 1.2, q.y + ny * up * r1 * 1.2); ctx.lineTo(g.x + nx * up * r0 * 1.2, g.y + ny * up * r0 * 1.2); ctx.fill(); } ctx.restore();
  if (flat) { ctx.save(); for (const [e, c] of [[w, '#140e0c'], [0, sketch ? '#ffffff' : skin]]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(q.x, q.y, 4.3 * s * q.k + e, 0, PI2); ctx.fill(); } ctx.restore(); return; }
  put(handM(skin), to, { s }); show({ dk: '#c49a86', w, ink: '#140e0c', L: nrm(add(mul(IK3.C.cf, -0.75), add(mul(IK3.C.cd, -0.8), mul(IK3.C.cr, -0.45)))) });
}

// ---- THE SKULL, looking back down his arm (-x). The dome of it is made of pieces, broken along ragged lines: they lift, and then they GO ----
const SHARDS = 30, SEED = Array.from({ length: SHARDS }, (_, i) => { const y = 1 - (i + 0.5) / SHARDS * 1.72, a = i * 2.39996 + 0.5 * hash(i), r = Math.sqrt(Math.max(0, 1 - y * y)); return [Math.cos(a) * r, -y, Math.sin(a) * r]; });
const domeP = d => { const f = Math.max(0, -d[0]), low = Math.max(0, d[1]); return [16 + d[0] * (92 - 14 * f * low), -18 + d[1] * (80 - 10 * low) - 5 * Math.max(0, d[0]) * low, d[2] * (70 - 9 * f)]; };
const shardC = SEED.map(d => domeP(nrm(d)));
// (each piece is cut out of the dome along the lines halfway to its neighbours - the lines wander, so they look like cracks)
const shardM = n => IK3.mesh('gocShard' + n, K => {
  const c = shardC[n], NC = 56, NR = 38, dirOf = (i, r) => { const a = i / NC * PI2, b = r / NR * Math.PI * 0.86; return [Math.sin(b) * Math.cos(a), -Math.cos(b), Math.sin(b) * Math.sin(a)]; };
  const wob = (i, r) => { const d = dirOf(i, r), q = (i % NC) * 7 + r * 131; return [0, 1, 2].map(j => d[j] + 0.13 * (hash(q + j * 31) - 0.5)); };
  const others = SEED.map((s, i) => i).filter(i => i !== n).map(i => sub(SEED[n], SEED[i])), side = (o, w) => o[0] * w[0] + o[1] * w[1] + o[2] * w[2];
  const col = d3Col('#f3ead2'), dark = d3Col('#8a5a3c'), vert = (p, nn, e, k) => { const o = K.nv++ * R3.F; [p[0] - c[0], p[1] - c[1], p[2] - c[2], ...nn, ...e, ...k, 0.5, 0.5, 0].forEach((x, j) => { K.V[o + j] = x; }); return K.nv - 1; };
  for (let i = 0; i < NC; i++) for (let r = 0; r < NR; r++) {
    let P = [[i, r], [i + 1, r], [i + 1, r + 1], [i, r + 1]].map(q => ({ d: dirOf(...q), w: wob(...q) })); if (side(SEED[n], P[0].d) < 0.2) continue;
    for (const o of others) { const Q = []; for (let j = 0; j < P.length; j++) { const a = P[j], b = P[(j + 1) % P.length], fa = side(o, a.w), fb = side(o, b.w); if (fa >= 0) Q.push(a); if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); Q.push({ d: mix(a.d, b.d, t), w: mix(a.w, b.w, t) }); } } P = Q; if (P.length < 3) break; }
    if (P.length < 3) continue; const D = P.map(p => nrm(p.d)), O = D.map(d => vert(domeP(d), nrm([d[0] / 92, d[1] / 80, d[2] / 70]), d, col)), I = D.map(d => vert(sub(domeP(d), mul(d, 7)), mul(d, -1), [0, 0, 0], dark));
    for (let j = 1; j < P.length - 1; j++) { K.I[K.ni++] = O[0]; K.I[K.ni++] = O[j]; K.I[K.ni++] = O[j + 1]; K.I[K.ni++] = I[0]; K.I[K.ni++] = I[j]; K.I[K.ni++] = I[j + 1]; }
  }
});
const BONE = '#efe4c8', DARK = '#3a120c';
const brainM = () => IK3.mesh('gocInside', K => { ball(K, [18, -14, 0], [80, 68, 58], DARK, { C: 24, R: 16 }); for (const z of [-1, 1]) ball(K, [-60, 6, z * 31], [21, 21, 21], '#160504', { C: 18, R: 12 }); ball(K, [-68, 36, 0], [15, 15, 11], '#160504', { C: 14, R: 10 }); });
const faceM = () => IK3.mesh('gocFace', K => { const t = (p, w) => tube(K, p, u => w, BONE, { C: 12, R: 12, round: 1, line: 1 });
  for (const z of [-1, 1]) { t([[-72, -10, z * 10], [-70, -20, z * 32], [-46, -14, z * 55], [-34, 6, z * 60]], 9); t([[-72, 0, z * 8], [-74, 20, z * 11], [-68, 34, z * 24], [-52, 32, z * 50], [-36, 12, z * 60]], 8); t([[-50, 34, z * 52], [-16, 33, z * 68], [26, 24, z * 66]], 7.5); }
  t([[-72, -14, 0], [-84, 6, 0], [-88, 20, 0]], 6.5); lump(K, [-46, 57, 0], [35, 13, 37], BONE, 0.8); ball(K, [10, 42, 0], [54, 26, 46], '#c9b48e', { C: 18, R: 12 }); });
const jawM = () => IK3.mesh('gocJaw', K => { tube(K, u => { const a = lerp(-1, 1, u), z = Math.sin(a * 1.45) * 56, x = -74 + 92 * Math.pow(Math.abs(a), 1.7); return [x - 22, 72 - 12 * a * a, z]; }, u => 17 - 4 * Math.abs(u * 2 - 1), BONE, { C: 12, R: 24, round: 1 }); for (const z of [-1, 1]) tube(K, [[-6, 62, z * 54], [6, 30, z * 58], [0, 0, z * 58]], u => 15 - 6 * u, BONE, { C: 12, R: 10, round: 1, line: 1 }); lump(K, [-94, 72, 0], [13, 13, 20], BONE, 0.8); });   // (about its hinge)
const toothM = () => IK3.mesh('gocTooth', K => lump(K, [0, 0, 0], [4.6, 9.5, 5], '#fff8e4', 0.6));
const neckM = () => IK3.mesh('gocNeck', K => { for (let i = 0; i < 5; i++) { lump(K, [40 + 3 * i, 72 + 24 * i, 0], [18, 9, 19], BONE, 0.7); lump(K, [62 + 3 * i, 76 + 24 * i, 0], [12, 5, 6], BONE, 0.8); } for (const z of [-1, 1]) { tube(K, [[8, 200, z * 14], [26, 190, z * 70], [40, 196, z * 150]], u => 11 + 4 * Math.abs(u * 2 - 1), BONE, { C: 12, R: 14, round: 1, line: 1 }); for (let r = 0; r < 4; r++) tube(K, [[60, 214 + 30 * r, z * 14], [40, 206 + 30 * r, z * 92], [-24, 224 + 32 * r, z * 84], [-52, 240 + 30 * r, z * 14]], u => 8, BONE, { C: 10, R: 18 }); } lump(K, [-54, 262, 0], [8, 66, 14], BONE, 0.8); });
const TEETH = [0, 1].flatMap(j => Array.from({ length: 16 }, (_, i) => ({ j, a: (i - 7.5) / 7.5 })));
// p: the middle of it in the world, s: its size, k: 0..4 how far the cracks have run, b: seconds since it broke (<0: it hasn't)
function skull(p, s, yaw, k, b, env) {
  if (flat) {                                                     // (the flat one: broken into wedges the same way)
    const q = IK3.P(p), r = 100 * s * q.k, N = 9, o = b > 0 ? r * (0.25 + 9 * b) : r * 0.018 * k; for (let i = 0; i < N; i++) { const a0 = i / N * PI2 + 0.3 * hash(i), a1 = (i + 1) / N * PI2 + 0.3 * hash((i + 1) % N), m = (a0 + a1) / 2, n = 0.6 + 0.8 * hash(i * 3); ctx.save(); ctx.translate(q.x + Math.cos(m) * o * n, q.y + Math.sin(m) * o * n + (b > 0 ? r * 8 * b * b : 0)); if (b > 0) ctx.rotate(b * 9 * (hash(i * 5) - 0.5)); ctx.beginPath(); ctx.moveTo(-r * 0.1, r * 0.1); ctx.lineTo(Math.cos(a0) * r * 0.6 + r * 0.1 * (hash(i) - 0.5), Math.sin(a0) * r * 0.6); ctx.lineTo(Math.cos(a0) * r * 2, Math.sin(a0) * r * 2); ctx.lineTo(Math.cos(a1) * r * 2, Math.sin(a1) * r * 2); ctx.lineTo(Math.cos(a1) * r * 0.6 + r * 0.1 * (hash((i + 1) % N) - 0.5), Math.sin(a1) * r * 0.6); ctx.closePath(); ctx.clip(); rgSkull(ctx, 0, 0, r); ctx.restore(); }
    return;
  }
  const cy = Math.cos(yaw), sy = Math.sin(yaw), at = (c, d = [0, 0, 0]) => { const v = add(c, d); return add(p, [(v[0] * cy - v[2] * sy) * s, v[1] * s, (v[0] * sy + v[2] * cy) * s]); }, g = Math.max(0, b), e = 1 - Math.exp(-g * 5), boom = b > 0;
  put(neckM(), at([0, 0, 0]), { s, ry: yaw, line: 0.8 }); if (!boom) put(brainM(), at([0, 0, 0]), { s: s * 0.985, ry: yaw, line: 0 });
  const dent = 5 * smo(0, 1, k) + 4 * smo(1, 4, k); put(faceM(), at([dent, 0, 0], boom ? [60 * e + 2300 * g, -30 * e - 1100 * g, 0] : [0, 0, 0]), { s: s * (boom ? 1 - 0.25 * e : 1), ry: yaw, rz: boom ? 0.9 * e : 0.03 * dent * 0.4 });
  const jr0 = -0.05 - 0.05 * k, jr = jr0 - (boom ? 0.9 * e : 0), jd = boom ? [18 * e, 90 * e + 160 * g * g, 0] : [2 * k, 1.5 * k, 0], J = at([22, 32, 0], jd); put(jawM(), J, { s, ry: yaw, rz: jr });
  TEETH.forEach((t, i) => { const z = Math.sin(t.a * 1.25) * 34, x = -80 + 76 * (1 - Math.cos(t.a * 1.35)), n = hash(i * 3.3), loose = boom, gg = g, d = loose ? [(-140 + 420 * n) * gg * 2, (-260 * hash(i * 5) + 40) * gg * 1.6 + 260 * gg * gg, (hash(i * 7) - 0.5) * 420 * gg] : [0, 0, 0]; const cj = Math.cos(jr0), sj = Math.sin(jr0), c0 = t.j ? [22 + (x + 2 - 22) * cj - 55 * sj + 2 * k, 32 + (x + 2 - 22) * sj + 55 * cj + 1.5 * k, z] : [x + dent, 71, z]; put(toothM(), at(c0, d), { s, ry: yaw - t.a * 1.1, rz: loose ? g * 14 * (n - 0.5) : 0, line: 0.6 }); });
  for (let i = 0; i < SHARDS; i++) {                                                         // the cracks run back from where the fist is
    const c = shardC[i], far = Math.hypot(c[0] + 80, c[1] - 10, c[2]) / 200, op = clamp(k * 0.42 - far * 1.1 + 0.35, 0, 1), d = nrm(sub(c, [30, 10, 0])), n = hash(i * 4.7), sp = (330 + 520 * n) * (e * 0.42 + g * 1.25);
    put(shardM(i), at(add(c, mul(d, op * (3 + 5 * n))), boom ? [d[0] * sp + 150 * e, d[1] * sp + 120 * g * g, d[2] * sp] : [0, 0, 0]), { s, ry: yaw + (boom ? e * 5 * (n - 0.5) : 0), rz: (op * 0.09 * (n - 0.5)) + (boom ? e * 6 * (hash(i) - 0.5) : 0), rx: boom ? e * 6 * (hash(i * 9) - 0.5) : 0, line: 0.75 });
  }
  show(env);
}

// ---- KANJI, brushed on: heavy strokes gone dry and ragged, ink thrown off them ----
const INK = new Map();
function kanjiPic(w, col, halo = false) {
  const key = w + col + halo; let c = INK.get(key); if (c) return c; c = document.createElement('canvas'); const n = w.length; c.width = 420 * n; c.height = 460; const g = c.getContext('2d'); g.translate(210 * n, 230); g.transform(1, -0.06, -0.12, 1, 0, 0); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.font = '900 320px "HGGyoshotai","HGP行書体","Yu Mincho","YuMincho","MS Mincho","Hiragino Mincho ProN","Noto Serif JP",serif';
  g.fillStyle = g.strokeStyle = col; g.lineWidth = 5; g.strokeText(w, 0, 0); g.fillText(w, 0, 0); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 120 * n; i++) { const x = (hash(i * 3.1) - 0.5) * 420 * n, y = (hash(i * 5.7) - 0.5) * 380, l = 20 + 110 * hash(i * 2.3); g.save(); g.translate(x, y); g.rotate(-0.5 + 0.12 * hash(i)); g.globalAlpha = 0.85; g.fillRect(-l / 2, 0, l, 0.6 + 2.0 * hash(i * 9) * hash(i * 4)); g.restore(); }
  g.globalCompositeOperation = 'source-over'; for (let i = 0; i < (halo ? 0 : 46 * n); i++) { const a = hash(i * 1.3) * PI2, r = 110 + 110 * hash(i * 7.7); g.beginPath(); g.arc(Math.cos(a) * r * n, Math.sin(a) * r * 0.95, 1 + 7 * Math.pow(hash(i * 3.9), 3), 0, PI2); g.fill(); } INK.set(key, c); return c;
}
const kanji = (w, x, y, s, col, rot = 0, a = 1, halo = null) => { if (a <= 0) return; const c = kanjiPic(w, col); ctx.save(); ctx.translate(x, y); ctx.scale(A.F * s, s); ctx.rotate(rot); ctx.globalAlpha = a; if (halo) { const h = kanjiPic(w, halo, true); for (let i = 0; i < 8; i++) ctx.drawImage(h, -c.width / 2 + 9 * Math.cos(i * PI2 / 8), -c.height / 2 + 9 * Math.sin(i * PI2 / 8)); } ctx.drawImage(c, -c.width / 2, -c.height / 2); ctx.restore(); };   // (the scene is mirrored when he attacks to the left: the writing never is)
function brush(x0, y0, x1, y1, w, k, col, bow = 0) {                                          // one dry stroke of a big brush, k of the way along
  if (k <= 0) return; const d = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0); ctx.save(); ctx.translate(x0, y0); ctx.rotate(a); ctx.fillStyle = col; const n = 15; for (let i = 0; i < n; i++) { const o = (i / (n - 1) - 0.5) * 2, l0 = d * 0.12 * hash(i * 3 + w), l1 = d * k * (0.72 + 0.28 * hash(i * 7 + w)) * (1 - 0.2 * o * o), h = w / n * (0.8 + 0.8 * hash(i * 5)), y = o * w * 0.5; ctx.beginPath(); ctx.moveTo(l0, y * 0.25); ctx.quadraticCurveTo((l0 + l1) / 2, y - h + bow, l1, y * 0.5 + bow * 0.2); ctx.quadraticCurveTo((l0 + l1) / 2, y + h + bow, l0, y * 0.25); ctx.fill(); } ctx.restore();
}

// ================ THE SHOTS ================
const up3 = (a, b, k) => flat ? lerpPose(G_[a + 'F'] || G_.powerF, G_[b + 'F'] || G_.powerF, k) : { ...lerpPose(G_[a], G_[b], k), wide: lerp(G_[a].wide, G_[b].wide, k), armW: lerp(G_[a].armW, G_[b].armW, k), legW: lerp(G_[a].legW, G_[b].legW, k) };
const strain = (ps, T, k) => ({ ...mv(ps, T * 4, 0.8 * k), lean: ps.lean + 0.03 * k * Math.sin(T * 47), wide: ps.wide && ps.wide + 0.05 * k * Math.sin(T * 53) });   // (shaking with it)
const pebble = i => IK3.mesh('gocRock' + i % 4, K => grid(K, 9, 6, (a, b) => { const u = a / 9 * PI2, v = b / 6 * Math.PI, r = 5 * (0.7 + 0.6 * hash(a % 9 * 5 + b * 11 + i % 4 * 31)); return [Math.cos(u) * Math.sin(v) * r * 1.25, -Math.cos(v) * r * 0.85, Math.sin(u) * Math.sin(v) * r]; }, ['#a8744a', '#8c5c3a', '#bb8a5c', '#77503a'][i % 4], { wrap: true, ctr: [0, 0, 0] }));
const rocks = (T, k) => { if (k <= 0 || flat) return; for (let i = 0; i < 34; i++) { const a = hash(i * 3.1) * PI2, d = 60 + 230 * hash(i * 7.7), g = (T * (0.35 + 0.5 * hash(i * 2.3)) + hash(i * 9.1)) % 1; put(pebble(i), [Math.cos(a) * d, -8 - 210 * g * k, Math.sin(a) * d * 0.8 - 20], { s: (0.35 + 0.8 * hash(i * 5.3)) * Math.min(1, 6 * g) * (g > 0.85 ? (1 - g) / 0.15 : 1), rz: T * 4 * (hash(i) - 0.5), ry: T * 5 * (hash(i * 4) - 0.5) }); } show(); };   // (the ground coming up in bits round him)
function brood(T) {                                                  // down low, everything clenched, the first stones lifting
  const u = T / 0.23; IK3.cam([14, -34, 262 - 26 * u], [0, -46, 0], 1000); quake(T, 5 * u); field({ dark: 0.3 }); rocks(T, 0.5); him([0, 0, 0], 1.32, strain(up3('brace', 'brace', 0), T, 1.4), { rim: CY }); vig(0.6); fill('#ffffff', 1 - T / 0.08);
}
function enough(T) {
  const t = T - 0.23, close = T > 0.84, u = T - 0.84, j = Math.max(0, 1 - t / 0.4), up = out(t / 0.1);
  if (!close) IK3.cam([20 - 30 * t, -40, 290 - 40 * out(t / 0.6)], [0, -38, 0], 1050); else IK3.cam([44, -60, 128 - 26 * u], [2, -52, 0], 950); quake(T, 14 * j + (close ? 4 : 2)); field({ dark: 0.62 });
  const q = IK3.P([0, -60, 0]), w = 1 - smo(0.03, 0.34, t); if (!close) { fill(CY, 0.85 * w); for (let i = 0; i < 3; i++) IK3.ring([0, -2, 0], 30 + 420 * out(t * 1.6 - i * 0.16), 12, CY, 0.8 - t * 1.6 + i * 0.2); } glow(q.x, q.y, close ? 900 : 760, 800, CY, 0.5);
  if (!sketch) { for (let i = 0; i < 7; i++) { const g = (T * 2.6 + hash(i * 3.7)) % 1, x = (i - 3) * (close ? 190 : 120) + 40 * (hash(i + Math.floor(T * 2.6 + hash(i * 3.7))) - 0.5); lens(W / 2 + x * (1 + 0.5 * g), H * 0.62 - 300 * g, 620, (close ? 34 : 22) * Math.sin(Math.PI * g), Math.PI / 2 + 0.05 * (i - 3), i % 2 ? CY : CYH, 0.75 * up); } }   // (blades of light going up off him)
  rocks(T, 1); const b = him([0, 0, 0], close ? 1.12 : 1.3, strain(close ? up3('power', 'roar', smo(0, 0.05, u + 0.03)) : up3('brace', 'power', up), T, 1.6), { rim: CY, wash: 0.75 * (1 - smo(0.02, 0.3, t)) });
  if (b) { eyes(b, CY, up, close ? 1.25 : 1.6); if (close) shout(b, 1); if (!close) lens(b.head.x, b.head.y, 1500, 26 * (1 - smo(0, 0.35, t)), 0, '#ffffff', 1); }
  IK3.motes(24, CY, 0.8 * up, 3, [20, -520, 0], [500, 500, 300], 3, [0, -80, 0]); vig(0.6); if (close) fill('#ffffff', 0.6 * (1 - u / 0.06));
  { const s = close ? 46 : 40, x = W / 2, y = H - 74, q = 1 + 0.35 * (1 - out(t / 0.1)); ctx.save(); ctx.translate(x, y); ctx.scale(A.F * q, q); text("I'VE HAD ENOUGH!", 3, 4, s, '#1a0d04', 'center'); text("I'VE HAD ENOUGH!", 0, 0, s, GD, 'center'); ctx.restore(); }
}
function huh(T) { const t = T - 1.25; IK3.cam([-120 + 60 * t, -66, 300], [6, -56, 0], 960); field(); them([20, 0, 0], Math.PI - 0.5, rgWary(1.75 + t)); vig(0.35); fill('#ffffff', 0.5 * (1 - t / 0.05)); }
function ram(T) {
  const t = T - 1.46, h = T - 1.5, slow = out(h / 0.4), j = h > 0 ? Math.max(0, 1 - h / 0.2) : 0; IK3.cam([-40 + 60 * slow, -46, 300 - 34 * slow], [14 * slow, -58, 0], 1050); quake(T, 20 * j); field({ dark: 0.25 + 0.4 * smo(0.1, 0.3, h) });
  const x = h < 0 ? lerp(-520, -58, t / 0.04) : -58 + 16 * slow, vx = 16 * slow; zips([x, 0, 6], [x - 430, 0, 6], h < 0 ? 1 : 1 - smo(0.12, 0.42, h), 1.2, 120);
  for (let i = 3; i > 0; i--) him([x - 34 * i * (1 - 0.6 * smo(0, 0.3, h)), 0, 0], 0, G_.slug, { tint: CY, al: (0.5 - 0.12 * i) * (1 - smo(0.05, 0.35, h)), shade: 0 });
  them([vx, h > 0 ? -8 * slow : 0, 0], Math.PI, h > 0 ? lerpPose(RG_V.recoil, mv(HURT[4], T * 6, 2), out(h / 0.07)) : rgWary(2.0)); const b = him([x, 0, 8], 0.05, mv(G_.slug, T * 6), { vx }); eyes(b, CY, 1, 1.2);
  if (h > 0) { const q = IK3.P([vx - 14, -58, 20]); spark(q, h / 0.24, 1.3); shock(q, h / 0.34, 0.9); if (h < 0.045) { mono(); invert(); } } vig(0.45);
}
function crash(T) {                                                  // thrown, bounced off the floor, over, and up on his hands
  const t = T - 1.98, l = T - 2.11, x = 640 * (1 - Math.exp(-3.2 * t)), hop = l < 0 ? -46 * (1 - t / 0.13) : -46 * Math.abs(Math.sin(Math.min(1, l / 0.24) * Math.PI)), up = smo(0.22, 0.42, l);
  IK3.cam([x - 40 + 60 * t, -54, 290], [x, -46, 0], 900); quake(T, 12 * Math.max(0, 1 - Math.abs(l) / 0.14)); field(); lines(8, T, 0.25 * (1 - smo(0, 0.4, t)), Math.PI, ['#c8a890'], 4200, 0.6);
  puff([lerp(0, 640, 0.34), 0, -10], l / 0.45, 0.62, 9); body(A.v, [x, lerp(-34 + hop, -46, up), 0], 1, IK3.turn(Math.PI), lerpPose(lerpPose(RG_V.tumble, G_.curl, smo(0, 0.2, l)), RG_V.down, up), { rot: lerp(1.35 + t * 13, PI2, smo(0.28, 0.42, t)) }); IK3.shadow([x, 0, 0], 40, -hop, 0.4); vig(0.35);
}
function blitz(T, at, dir, i) {                                      // straight through them, in one side and out the other
  const t = T - at, hit = 0.08, u = t / 0.24, x = dir * (-620 + 5400 * t), j = Math.max(0, 1 - Math.abs(t - hit) / 0.12), yaw = dir > 0 ? 0 : Math.PI; IK3.cam([dir * -70, -60 - 26 * i, 310], [dir * 30, -54, 0], 960); quake(T, 18 * j); field({ teal: 0.35 }); lines(16, dir > 0 ? T : -T, 0.4, 0, ['#d8a888', '#8a6a5c'], 5600, 0.7);
  const vx = t > hit ? dir * 300 * (t - hit) : 0; if (t < hit) zips([x, 0, -4], [x - dir * 520, 0, -4], 1, 1.4, 160);
  them([vx, t > hit ? -14 * u : 0, 0], Math.PI, t > hit ? lerpPose(RG_V.stand, i ? HURT[0] : HURT[3], out((t - hit) / 0.04)) : mv(RG_V.bent, T * 4)); for (let g = 4; g >= 0; g--) him([x - dir * 46 * g, 0, 10], yaw, g ? RG_P.dash : G_.slug, { ...(g ? { tint: CY, al: 0.6 - 0.12 * g, shade: 0 } : {}), vx });
  if (t >= hit) zips([x, 0, 14], [x - dir * 560, 0, 14], 1 - smo(0.1, 0.22, t), 1.5, 160); const q = IK3.P([vx, -62, 20]); shock(q, (t - hit) / 0.2, 1, dir); spark(q, (t - hit) / 0.18, 1); vig(0.3);
}
function beamThrough(T, at, dir, low) {                              // too fast to see: only the light
  const t = T - at, u = t / 0.22; IK3.cam([40 * dir, -56, 300], [0, -52, 0], 960); quake(T, 8 * (1 - u)); field({ teal: 1 }); them([dir * 26 * out(u), 0, 0], Math.PI, lerpPose(HURT[low ? 1 : 0], mv(HURT[low ? 4 : 3], T * 8, 2), smo(0, 1, u)), { rim: CY, filter: 'brightness(0.7)' });
  const p = IK3.P([0, low ? -40 : -74, 12]); beam(p.y, 0.1 + 0.8 * u, dir, 24); const f = IK3.P([0, 0, 0]); glow(f.x, f.y + 20, 900, 60, CY, 0.8 * (1 - u)); glint(p.x + dir * 260 * u, p.y, 1.1, 1 - u); vig(0.35);
}
function clash(T) {
  const t = T - 3.44;
  if (t < 0.1) { fill('#0a0204'); const x = W / 2, y = H / 2 - 20; glow(x, y, 520, 420, '#ff9a7a', 0.7); for (let i = 0; i < 6; i++) lens(x + 260, y + 60 * i - 60, 520, 22, 0.12 + 0.05 * i, CY, 0.7); glow(x, y, 220, 220, '#ffffff', 1); lens(x, y, 1100, 16, 0, '#ffffff', 1); lens(x, y, 260, 12, 1.57, '#ffffff', 1); return; }
  const u = t - 0.1, e = out(u / 0.25), tr = 3 * Math.sin(T * 90); IK3.cam([50 - 90 * e, -50, 265 - 20 * e], [0, -56, 0], 1000); quake(T, 5 + 14 * Math.max(0, 1 - u / 0.1)); field(); const q0 = [2, -66, 10];
  them([-50 + tr * 0.3, 0, 0], 0, mv(G_.slug, T * 7), {}); zips([56, 0, 0], [300, 0, 0], 0.8 * (1 - smo(0.05, 0.25, u)), 0.9, 60); for (let i = 2; i > 0; i--) him([52 + 26 * i, 0, 0], Math.PI, G_.slug, { tint: CY, al: 0.4 * (1 - smo(0, 0.2, u)), shade: 0 }); const b = him([52 - tr * 0.3, 0, 4], Math.PI, mv(G_.slug, T * 7 + 1)); eyes(b, CY, 1, 1.2);
  const q = IK3.P(q0); FX3.ring3(q.x, q.y, 60 + 230 * e, 60 + 230 * e, 0, 12 * (1 - e) + 2, OR, 0.8 * (1 - 0.7 * e)); spark(q, (u * 4) % 1, 0.55, ['#ffffff', OR, CYH]); glow(q.x, q.y, 130, 130, '#ffffff', 0.8); vig(0.4);
}
function blown(T) {                                                  // he wins it: they go back across the floor, over and over - and get up
  const t = (T - 3.8) * 1.5, x = -760 * (1 - Math.exp(-4.4 * t)), roll = smo(0, 0.36, t), up = smo(0.36, 0.56, t), y = lerp(-52 - 34 * Math.sin(Math.PI * Math.min(1, t / 0.3)), -48, smo(0.2, 0.34, t)); IK3.cam([x + 130 - 60 * up, -62, 300 - 20 * up], [x + 30 * (1 - up), -52, 0], 920); quake(T, 22 * Math.max(0, 1 - t / 0.2)); field();
  if (t < 0.16) { shock(IK3.P([x + 110, -60, 0]), t / 0.16, 1.5, -1); him([80, 0, 0], Math.PI, G_.slug); } lines(14, -T, 0.5 * (1 - smo(0.05, 0.3, t)), 0, [OR, '#c09078'], 6000, 0.8); puff([x + 120, 0, -20], t / 0.6, 0.8, 11);
  IK3.shadow([x, 0, 0], 38, 10, 0.4); body(A.v, [x, y, 0], 1, IK3.turn(0), lerpPose(lerpPose(RG_V.tumble, G_.curl, smo(0.05, 0.25, t)), lerpPose(RG_V.down, RG_V.lunge, smo(0.46, 0.62, t)), up), { rot: -PI2 * roll }); vig(0.35); if (t < 0.03) fill('#ffffff', 0.85);
}
// ---- THE DODGES ----
// him: slipping their blows by a hair till 4.97, then he's simply not there. Where he was, a blue after-image, and the blow goes through THAT; from it to
// wherever he is now, lines of blue
const DSIDE = T => { let s = -1; for (const [t, d] of C.blink) if (T >= t) s = d; return s; }, DX = 76;
const VBLOW = [[4.32, 'slug', -1], [4.56, 'hook', -1], [4.8, 'hay', -1], [5.04, 'hay', -1], [5.35, 'vkick', 1], [5.61, 'vjump', -1], [5.83, 'slug', 1]];
function vAt(T) {                                                    // them: what they're throwing, and at which side
  let i = -1; while (i + 1 < VBLOW.length && VBLOW[i + 1][0] - 0.07 <= T) i++; const b = VBLOW[Math.max(0, i)], n = VBLOW[i + 1], P = q => G_[q], u = T - b[0];
  if (i < 0) return { ps: lerpPose(RG_V.lunge, G_.guard, smo(4.2, 4.24, T)), side: -1, u: -1, k: b[1] };
  const w = b[1] === 'vkick' || b[1] === 'vjump' ? RG_P.kwind : G_.back; let ps = u < 0 ? lerpPose(G_.guard, w, out((u + 0.07) / 0.045)) : lerpPose(w, P(b[1]), out(u / 0.035)); if (n && u > 0.1) ps = lerpPose(ps, G_.guard, smo(0.1, Math.max(0.13, n[0] - b[0] - 0.08), u));
  let yaw = b[2] < 0 ? Math.PI : 0; if (n && n[2] !== b[2]) { const q = smo(0.1, n[0] - b[0] - 0.06, u); yaw = b[2] < 0 ? Math.PI - Math.PI * q : Math.PI * q; } return { ps, side: b[2], yaw, u, k: b[1], hop: b[1] === 'vjump' ? 34 * Math.sin(Math.PI * k01(-0.07, 0.17, u)) : 0 };
}
const cPose = T => lerpPose(G_.guard, G_.cool, smo(4.97, 5.05, T));
// FIRST, ON HIS FEET: his whole head and body go LEFT of one punch, RIGHT of the next, and DOWN under the last (we're over their shoulder, looking at him)
const sway = T => { const s = (a, b, c, d) => smo(a, b, T) * (1 - smo(c, d, T)); return { r: 0.5 * s(4.46, 4.53, 4.67, 4.74) - 0.62 * s(4.22, 4.3, 4.42, 4.5), d: s(4.69, 4.77, 4.92, 4.98) }; };
function weave(T) {
  const t = T - 4.2, V = vAt(T), HX = -66; IK3.cam([74 - 12 * t, -82, 204], [-22, -56, 0], 960); quake(T, V.u > 0 ? 5 * Math.exp(-V.u * 24) : 0); field({ dark: 0.3 });
  const hm = (tt, o = {}) => { const { r, d } = sway(tt), side = Math.min(1, Math.abs(r) * 1.8), ps = lerpPose(lerpPose(G_.guard, G_.sway, side), G_.duck, d), q = mul(IK3.C.cr, 50 * Math.sin(r)); return man(A.f, [HX + q[0], 50 * (1 - Math.cos(r)), q[2]], 0, o.tint ? ps : mv(ps, tt * 2), { rot: r, shade: 0, ...o }); };
  IK3.shadow([HX, 0, 0], 40, 0, 0.42);
  for (const [bT, k] of [[4.3, 4.2], [4.53, 4.36], [4.77, 4.6]]) { const g = T - bT + 0.05; if (g > 0 && g < 0.24) { const fd = 1 - smo(0.05, 0.24, g); hm(k, { tint: CY, al: 0.8 * fd }); hm(k, { tint: '#e8fdff', al: 0.3 * fd }); } }   // (where he just was: the punch goes through that)
  for (let k = 6; k > 0; k--) hm(T - 0.017 * k, { tint: CY, al: 0.5 - 0.065 * k });
  const b = hm(T); eyes(b, CY, 1, 1.3);
  if (b) { const P = []; for (let k = 0; k <= 8; k++) { const h = hm(T - 0.013 * k, { only: true }); if (h) P.push(h.head); } const L = P.length > 1 ? Math.hypot(P[0].x - P[P.length - 1].x, P[0].y - P[P.length - 1].y) : 0, al = smo(20, 110, L); if (al > 0) { ctx.save(); ctx.globalCompositeOperation = lit(); ctx.lineCap = 'round'; for (const [dy, w, c] of [[2, 22, CY], [2, 8, '#ffffff']]) for (let k = 1; k < P.length; k++) { ctx.globalAlpha = al * (1 - k / P.length); ctx.strokeStyle = c; ctx.lineWidth = w * (1 - k / P.length) + 0.5; ctx.beginPath(); ctx.moveTo(P[k - 1].x, P[k - 1].y + dy); ctx.lineTo(P[k].x, P[k].y + dy); ctx.stroke(); } ctx.restore(); } }   // the blue line his head leaves
  const e = V.u > 0 ? out(V.u / 0.06) * (1 - smo(0.1, 0.2, V.u)) : 0, v = them([34 - 16 * e, 0, -4], Math.PI, V.ps);
  if (v && V.u > -0.01 && V.u < 0.12) { const q = IK3.P([-34, -70, 8]), k = 1 - Math.max(0, V.u) / 0.12; ctx.save(); ctx.globalCompositeOperation = lit(); for (let i = 0; i < 4; i++) lens(q.x - 10 + 22 * i, q.y + (i - 1.5) * 13, 130, 7 * k, 0.1, '#ffffff', 0.75 * k); ctx.restore(); } vig(0.35);
}
function dodges(T) {
  const t = T - 4.42, u = t / 1.4, last = C.blink.reduce((m, b) => T >= b[0] ? b[0] : m, 0), bt = last ? T - last : 9, yw = lerp(-0.62, 0.66, smo(0, 1, u)), D = 330 - 26 * Math.exp(-bt * 9), V = vAt(T), fin = T - 5.8;
  IK3.cam([Math.sin(yw) * D, -78 + 22 * Math.sin(u * 5), Math.cos(yw) * D], [0, -54, 0], 1000); quake(T, 5 * Math.exp(-bt * 16) + (V.u > 0 ? 4 * Math.exp(-V.u * 26) : 0)); field({ teal: 0.55 * Math.exp(-bt * 7), dark: 0.75 * smo(0.03, 0.1, fin) });
  const side = DSIDE(T), fx = 14 * smo(0, 0.05, fin), cx = side * DX + fx, cz = 34 * smo(0, 0.05, fin), yaw = side < 0 ? 0 : Math.PI, pool = (x, z, a) => { const q = IK3.P([x, 0, z]); glow(q.x, q.y, 95 * q.k, 24 * q.k, CY, a); };
  const L = [];                                                      // (everything standing there, far things first)
  C.blink.forEach(([bT, to], i) => { const g = T - bT; if (g < 0 || g > 0.4) return; const from = -to * DX, fade = 1 - smo(0.08, 0.38, g); pool(from, 0, fade);
    L.push([0, () => { him([from, 0, 0], from < 0 ? 0 : Math.PI, cPose(bT), { tint: CY, al: 0.85 * fade, shade: 0 }); him([from, 0, 0], from < 0 ? 0 : Math.PI, cPose(bT), { rim: CYH, tint: '#e8fdff', al: 0.35 * fade * (1 - smo(0, 0.12, g)), shade: 0 }); }]);
    for (let k = 1; k <= 5; k++) { const e = k / 6, ag = g - e * 0.05; if (ag > 0) L.push([-60 * Math.sin(Math.PI * e), () => him([lerp(from, to * DX, e), 0, (i % 2 ? 60 : -60) * Math.sin(Math.PI * e)], to > 0 ? 0 : Math.PI, RG_P.dash, { tint: CY, al: 0.6 * (1 - smo(0, 0.2, ag)), shade: 0 })]); } });
  L.push([1, () => them([side * 0 + (V.k === 'slug' ? 16 * k01(0, 0.05, V.u) : 0), -(V.hop || 0), 0], V.yaw ?? Math.PI, V.ps)]);
  const inn = clamp(bt / 0.05, 0, 1); if (bt > 0.025) L.push([cz + 2, () => { if (bt < 0.3) pool(cx, cz, 1 - bt / 0.3); if (fin > 0) { him([side * DX, 0, 0], yaw, G_.cool, { tint: CY, al: 0.85, shade: 0 }); him([side * DX + fx * 0.5, 0, cz * 0.5], yaw, G_.cool, { tint: CY, al: 0.5, shade: 0 }); } const b = him([cx, 0, cz], yaw, mv(cPose(T), T * 2), { rim: bt < 0.2 || fin > 0 ? CY : undefined, wash: last ? 0.9 * (1 - smo(0.05, 0.16, bt)) * inn : 0 }); eyes(b, CY, 1, 1.1); }]);
  L.sort((a, b) => a[0] - b[0]).forEach(l => l[1]());
  C.blink.forEach(([bT, to], i) => { const g = T - bT; if (g < 0 || g > 0.26) return; const x = lerp(-to * DX, to * DX, out(g / 0.05)), z = i % 2 ? 46 : -30; zips([x + to * 30, 0, z], [-to * (DX + 150), 0, z], 1 - smo(0.07, 0.26, g), 1.35, 90); const q = IK3.P([to * DX, -56, 0]); glint(q.x, q.y, 0.9, 1 - g / 0.16); });
  if (V.u > -0.01 && V.u < 0.13) { const q = IK3.P([V.side * 58, V.k === 'vkick' ? -62 : V.k === 'vjump' ? -78 : V.k === 'hay' ? -72 : -68, 16]), k = 1 - V.u / 0.13; ctx.save(); ctx.globalCompositeOperation = lit(); for (let i = 0; i < 4; i++) lens(q.x - V.side * (30 + 20 * i), q.y + (i - 1.5) * 13, (110 + 40 * hash(i)) * (0.6 + 0.4 * k), 6 * k, -0.05 * V.side, '#ffffff', 0.8 * k); ctx.restore(); }
  if (fin > 0.02) { const q = IK3.P([side * DX + 10, -66, 10]), e = out((fin - 0.02) / 0.1); FX3.ring3(q.x, q.y, 40 + 70 * e, 40 + 70 * e, 0, 5, OR, 0.8 * (1 - 0.6 * e)); } vig(0.35); if (bt < 0.02) fill(CYH, 0.22);
}
function counter(T) {
  if (T < 5.985) { fill('#000000'); IK3.cam([-52, -66, 250], [-52, -64, 0], 1000); quake(T, 6); const k = out((T - 5.9) / 0.03); him([54, 0, 0], Math.PI, G_.cool, { tint: '#1a8aa8', shade: 0 }); them([0, 0, 0], 0, G_.slug, { tint: '#ffffff', edge: '#000000', shade: 0 }); him([74, 0, 10], Math.PI, G_.cool, { tint: '#ffffff', edge: '#000000', shade: 0 }); brush(250, 520, 1010, 250, 60, k, '#ffffff'); kanji('反撃', 330, 215, 0.74 + 0.5 * (1 - k), '#ffffff', -0.05, 1, '#000000'); fill('#ffffff', 0.8 * (1 - (T - 5.9) / 0.02)); return; }
  const t = T - 5.985;
  if (t < 0.09) { IK3.cam([0, -60, 250], [0, -56, 0], 1000); fill('#ece2e2'); const q = IK3.P([62, -60, 0]), r = 90 * out(t / 0.05); them([0, 0, 0], 0, G_.slug, { tint: '#a8d8dc', shade: 0 }); him([66, 0, 0], Math.PI, G_.cool, { tint: '#1c2ee0', shade: 0 }); lens(q.x, q.y, 1500, 22, 0, '#5a0a0a', 1); const g = ctx.createRadialGradient(q.x, q.y, r * 0.7, q.x, q.y, r * 2); g.addColorStop(0, 'rgba(0,0,0,0.95)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(q.x, q.y, r * 2, 0, PI2); ctx.fill(); ctx.fillStyle = '#000000'; ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, PI2); ctx.fill(); return; }
  const u = t - 0.09, e = out(u / 0.3), sink = smo(0.08, 0.24, u), go = T - 6.36, gone = go > 0; IK3.cam([60 - 40 * e, -52, 290 - 30 * e], [28, -52, 0], 980); quake(T, 14 * Math.max(0, 1 - u / 0.2)); field({ dark: 0.55, teal: gone ? 1 : 0.4 });
  const q = IK3.P([66, -56, 0]); glow(q.x, q.y, 420, 380, '#ffe6b0', 0.8 * (1 - smo(0, 0.35, u))); IK3.ring([66, -2, 0], 40 + 150 * e, 8, OR, 0.9 * (1 - e)); them([0 - 10 * e, 0, 0], 0, mv(gone ? HURT[0] : lerpPose(G_.slug, RG_V.recoil, 0.6 * e), T * 6, 2), { filter: 'brightness(0.75)' });
  if (!gone) { for (let i = 3; i > 0; i--) him([66 - 7 * i, 0, -4 * i], Math.PI, lerpPose(G_.cool, G_.horse, smo(0.08, 0.24, u - 0.035 * i)), { tint: CY, al: 0.55 - 0.12 * i, shade: 0 }); const b = him([66, 0, 0], Math.PI, mv(lerpPose(G_.cool, G_.horse, sink), T * 5), { wash: 0.9 * (1 - smo(0, 0.14, u)), washCol: '#fff6d8', rim: GD }); eyes(b, CY, 1, 1.3); }
  else { him([66, 0, 0], Math.PI, G_.horse, { tint: CY, al: 0.8 * (1 - smo(0, 0.16, go)), shade: 0 }); zips([-300, 0, 10], [80, 0, 10], 1 - smo(0.06, 0.18, go), 1.7, 160); beam(IK3.P([0, -56, 0]).y, go / 0.12, -1, 26); if (go > 0.08) curve([[860, -60], [640, 180], [500, 330]], (go - 0.08) / 0.13, 34); }
  FX3.ring3(q.x, q.y, 90 + 260 * e, 90 + 260 * e, 0, 14 * (1 - e) + 1, OR, 1 - e); if (u < 0.12) lens(q.x, q.y, 1500, 20 * (1 - u / 0.12), 0, '#ffd8a8', 1); vig(0.55);
}
// ---- THE FLURRY ----
// sprinting: his legs go round, the arm he's about to hit with is back
const RUN = [pose({ lean: 0.8, bob: -13, armA: [-1.35, -0.7], armB: [1.1, -1.0], legA: [1.35, 1.0], legB: [-0.95, 0.35] }), pose({ lean: 0.8, bob: -9, armA: [-1.5, -0.5], armB: [0.7, -1.2], legA: [-0.95, 0.35], legB: [1.35, 1.0] })];
const sprint = T => lerpPose(RUN[0], RUN[1], 0.5 + 0.5 * Math.sin(T * 62));
// THE FLURRY, without a single cut: the camera stays on them, and he tears through from one side to the other and straight back
const FL = C.flurry, FN = FL.length - 1, flAt = t => { let i = 0; while (i + 1 < FN && FL[i + 1][0] <= t) i++; return i; }, flSide = i => i % 2 ? -1 : 1, flGap = k => k === 'kick' ? 74 : 60;
function flPath(t) {                                                 // where he is: ON them, then out low past the far side, up and round, and back down into them - loop after loop, never a corner
  const i = flAt(t), [t0, kind] = FL[i], s = flSide(i), x0 = s * flGap(kind); if (t < t0) return { i, s, u: 0, h: 0, x: x0 + s * (t0 - t) * 3000, y: -(t0 - t) * 900, z: 8 };
  const d = FL[i + 1][0] - t0, fz = !FL[i][2] ? 0.03 : i === FN - 1 ? 0.12 : t0 === C.heavy ? 0.35 : d < 0.18 ? 0.08 : 0.115, h = t - t0, u = clamp((h - fz) / (d - fz), 0, 1), last = i === FN - 1, R = Math.min(400, 170 + 1250 * d) * (0.88 + 0.24 * hash(i * 3.3)), H = Math.min(330, 90 + 1100 * d) * (0.6 + 0.8 * hash(i * 5.9)), x1 = last ? -s * 760 : -s * flGap(FL[i + 1][1]);
  if (!last && d - fz < 0.17) { const w = Math.sin(Math.PI * u), q = i % 3 === 1 ? 1 - smo(0, 1, u) : smo(0, 1, u); return { i, s, u, h, fz, x: lerp(x0, x1, smo(0, 1, u)) - s * (215 + 60 * hash(i * 3.3)) * w - (h < fz ? s * 8 * h / fz : 0), y: 16 * w - 215 * w * q, z: 8 + (i % 2 ? 50 : -50) * w }; }   // (a beat apart: straight out past them, whipped round, and in again)
  if (!last) { const w = 3 * Math.PI * u, D = Math.min(1, d / 0.38) * (0.9 + 0.2 * hash(i * 3.3)); return { i, s, u, h, fz, x: lerp(x0, x1, smo(0, 1, u)) - s * 235 * D * Math.sin(w) - (h < fz ? s * 8 * h / fz : 0), y: -165 * D * Math.sin(Math.PI * u) * (0.5 - 0.5 * Math.cos(w)) - 14 * Math.sin(Math.PI * u), z: 8 + 60 * Math.sin(2 * w) * (i % 2 ? 1 : -1) }; }   // (out one side, over the top of them, out the other, back through them - and in again)
  const v = 1 - u, b1 = 3 * v * v * u, b2 = 3 * v * u * u, b3 = u * u * u;
  return { i, s, u, h, fz, x: v * v * v * x0 + (b1 + b2) * -s * R * 1.33 + b3 * x1 - (h < fz ? s * 8 * h / fz : 0), y: b1 * 34 - b2 * H * 1.45 - (last ? b3 * 240 : 0), z: 8 + (i % 2 ? 40 : -40) * Math.sin(Math.PI * u) };
}
const flLift = T => -34 * smo(7.6, 9.2, T);                          // (every hit takes them a bit further off the floor)
function flBody(t, o) { const p = flPath(t), kind = FL[p.i][1], nk = (FL[p.i + 1] || [])[1] || 'dash', back = p.u >= 0.5 && p.i < FN - 1, sd = back ? -p.s : p.s, [w0, w1] = STRIKE[nk], hit = STRIKE[kind][1]; return him([p.x, Math.min(0, p.y) + flLift(t), p.z], sd < 0 ? 0 : Math.PI, back ? lerpPose(w0, w1, smo(0.86, 1, p.u)) : lerpPose(hit, RG_P.dash, smo(0.05, 0.3, p.u)), o); }
// too fast to see: between hits he IS the line - his own beam from the CLASHES (79-clash-light.js), the same ribbon and the same crackle, along exactly the way he goes
const flBeam = (T, red) => red ? { c: '#ff4a12', core: '#fff3b8', arc: GD, hot: '#ffffff' } : clashBeamOf(A.f);
function clashLine(T, red, mir = false) {                            // (mir: his MIRROR's own line - the same way, from the other side of them)
  const B = mir && !red ? MIRB() : flBeam(T, red), sx = mir ? -1 : 1, sd = mir ? 500 : 0, col = sketch ? '#222222' : B.c, tk = Math.floor(T * 40), low = lowQuality(), N = low ? 16 : 30, k = IK3.P([0, -60, 0]).k * 0.62;
  const line = (len, jag = 0) => { const pts = []; for (let j = 0; j <= N; j++) { const t = T - len * (1 - j / N), q = flPath(t), p = IK3.P([sx * q.x, Math.min(q.y - 56, -10) + flLift(t), q.z]); if (!p.on) continue; const g = jag && j && j < N ? jag * k : 0; pts.push({ x: p.x + (hash(j * 13 + tk * 7 + sd) - 0.5) * g, y: p.y + (hash(j * 29 + tk * 3 + sd) - 0.5) * g }); } return pts.length > 3 ? pts : null; };
  const trail = (len, w, c, al, jag) => { const pts = line(len, jag); if (pts) clashRibbon(pts, w * k, c, al); return pts; };
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; trail(0.1, 6, col, 0.4); trail(0.068, 44, col, 0.22); trail(0.066, 22, col, 0.95); if (!sketch) trail(0.06, 7, B.core, 1);   // (short enough that the last pass is gone before the next: only ever ONE line each)
  if (B.arc && !sketch) { const z = trail(0.066, 7, B.arc, 0.9, 26); trail(0.058, 3.4, B.hot, 1, 18); if (z) for (let b = 0; b < (low ? 1 : 3); b++) { const q = z[2 + Math.floor(hash(b * 17 + tk * 5 + sd) * (z.length - 4))]; let an = hash(b * 7 + tk * 11 + sd) * PI2, x = q.x, y = q.y; ctx.strokeStyle = b % 2 ? B.hot : B.arc; ctx.lineWidth = 2.4 * k; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.moveTo(x, y); for (let m = 0; m < 4; m++) { an += (hash(b * 5 + m * 3 + tk) - 0.5) * 1.8; x += Math.cos(an) * 17 * k; y += Math.sin(an) * 17 * k; ctx.lineTo(x, y); } ctx.stroke(); } }
  const e = line(0.02); if (e && !sketch) { const q = e[e.length - 1]; clashGlowBall(q.x, q.y, 36 * k, B.c, 0.8); } ctx.restore();
}
function flurry(T) {                                                 // EVERY HIT IS ITS OWN MOMENT: he's there, solid, the blow held, the stage gone dark and its kanji as big as the screen behind them. Only BETWEEN them is he the line
  const p = flPath(T), i = p.i, [t0, kind, word] = FL[i], big = t0 === C.heavy, red = i === FN - 1, on = p.h < p.fz, j = Math.max(0, 1 - p.h / 0.12), K = k01(FL[0][0], 9.32, T), hurt = HURT[i % HURT.length], prev = HURT[(i + HURT.length - 1) % HURT.length], hold = !word ? 0 : red ? 1 : 1 - smo(0, 0.3, p.u), lit1 = Math.max(hold, red ? 0 : smo(0.93, 1, p.u) * 0.5);
  const yw = (-0.2 + 0.42 * K) * (1 - hold) + p.s * (0.16 + 0.12 * Math.min(1, p.h / p.fz)) * hold, dist = lerp(480, big || red ? 285 : 310, hold) - 16 * j - 70 * hold * Math.min(1, p.h / 0.2), lx = p.x * 0.06 * (1 - hold) + p.s * 10 * hold; ctx.translate(W / 2, H / 2); ctx.rotate(-p.s * (0.05 * hold + 0.03 * j)); ctx.scale(1.12, 1.12); ctx.translate(-W / 2, -H / 2);
  IK3.cam([Math.sin(yw) * dist + lx, -64 + flLift(T) * 0.7 + 14 * hold, Math.cos(yw) * dist], [lx, -66 + flLift(T) * 0.85, 0], 960); quake(T, (big || red ? 26 : 17) * j + 1.2); field({ dark: 0.55, teal: red ? 0 : 0.35 }); if (red) { comp('multiply', '#ff3a24', 0.85); const q = IK3.P([0, -60, 0]); glow(q.x, q.y, 1100, 420, '#ff3a10', 0.7); } else if (!sketch) fill('#04060e', 0.62 * lit1); else fill('#ffffff', 0.55 * lit1);
  if (word && hold > 0) { const e = out((p.h + 0.012) / 0.04), x = W / 2 - p.s * (215 + 26 * p.h / p.fz), y = 300; if (!red) glow(x, y, 620, 460, big ? GD : CY, 0.42 * hold); else glow(x, y, 620, 460, '#ff7a00', 0.8); kanji(word, x, y, (big || red ? 2.05 : 1.8) + 1.3 * (1 - e) + 0.12 * p.h / p.fz, red ? GD : '#ffffff', -0.06 * p.s, hold * Math.min(1, 0.3 + e), red ? '#a80c00' : '#000000'); }
  const behind = p.z < 0 && !on, col = red ? '#ff8a2a' : clashBeamOf(A.f).c, seen = on ? 1 : 1 - smo(0.03, 0.16, p.u) + (red ? 0 : smo(0.86, 0.95, p.u)), him_ = () => { if (seen > 0.02) { const b = flBody(T, { vx: 0, al: Math.min(1, seen), rim: on ? (red ? GD : CY) : col, rimM: red ? undefined : MIRB().arc }); eyes(b, CY, seen, 1.3); } }, beams = () => { if (rgEchoOf(A.f)) clashLine(T, red, true); clashLine(T, red); };
  if (behind) { beams(); him_(); }
  them([-p.s * (big || red ? 34 : 24) * out(p.h / 0.07) * (1 - 0.85 * smo(0.3, 1, p.u)), flLift(T) - (kind === 'upper' ? 26 : 6) * Math.sin(Math.PI * clamp(p.h / 0.24, 0, 1)), 0], Math.PI - (p.s < 0 ? Math.PI : 0) * hold, lerpPose(prev, mv(red ? RG_V.tumble : hurt, T * 9, 2), out(p.h / 0.035)), { rim: p.h < 0.06 ? '#ffffff' : undefined });
  if (!behind) { beams(); him_(); }
  { const q = IK3.P([p.s * 6, (kind === 'upper' ? -92 : kind === 'kick' ? -74 : -64) + flLift(T), 20]), h = p.h; if (h < 0.06 && !sketch) { ctx.save(); clashGlowBall(q.x, q.y, big || red ? 420 : 240, 'rgba(255,240,215,1)', (big || red ? 0.7 : 0.4) * (1 - h / 0.06)); ctx.restore(); }
    spark(q, h / (big || red ? 0.2 : 0.14), big || red ? 1.5 : 0.85, big || red ? ['#ffffff', GD, OR] : ['#ffffff', CY, CYH]); ctx.save(); clashRing(q.x, q.y, h, big || red ? 0.28 : 0.18, big || red ? 380 : 290, (hash(i * 7) - 0.5) * 2.4); ctx.restore(); }   // (the clashes' own ring of light)
  vig(0.5); if ((big || red) && p.h < 0.03) { mono(); invert(); }
}
function airborne(T) {                                               // off their feet - and he's already streaking under them
  const t = T - 9.32, x = 210 * t; IK3.cam([x - 30, -58, 330], [x, -74, 0], 960); field({ teal: 0.85 }); body(A.v, [x, -96 - 26 * Math.sin(Math.PI * k01(0, 0.4, t)), 0], 1, IK3.turn(Math.PI), mv(RG_V.tumble, T * 8, 3), { rot: 1.15 - 2.4 * t }); IK3.shadow([x, 0, 0], 40, 60, 0.4);
  [[0, 1, -30], [0.1, -1, -52], [0.2, 1, -40]].forEach(([s, d, y]) => { const u = (t - s) / 0.2; if (u > 0 && u < 1) { const g = out(u / 0.4); zips([x + d * lerp(-500, 420, g), 0, 20], [x + d * lerp(-900, -100, g), 0, 20], 1 - smo(0.3, 0.52, u), 1.2, 80); for (let k = 0; k < 3; k++) him([x + d * (lerp(-500, 420, g) - 40 * k), 0, 16], d > 0 ? 0 : Math.PI, RG_P.dash, { tint: CY, al: (0.7 - 0.2 * k) * (1 - u), shade: 0 }); } }); const q = IK3.P([x, 0, 0]); glow(q.x, q.y + 14, 1000, 54, CY, 0.7); vig(0.35); fill('#ffffff', 0.7 * (1 - t / 0.05));
}
// ================ THE FINAL PUNCH, THREE TIMES ================
const neg = t => { if (t >= 0 && t < 0.055) invert(); };
function shout(b, k) { if (!b || k <= 0) return; const r = 12 * b.S * b.sc, c = Math.cos(b.th), x = b.head.x + r * 0.86 * c, y = b.head.y + r * 0.44; ctx.save(); ctx.fillStyle = '#4a1208'; ctx.strokeStyle = '#1a0804'; ctx.lineWidth = r * 0.06; ctx.beginPath(); ctx.ellipse(x, y, r * 0.3 * Math.max(0.35, Math.sin(b.th)), r * 0.36 * k, 0, 0, PI2); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ffffff'; ctx.fillRect(x - r * 0.15, y - r * 0.3 * k, r * 0.3, r * 0.08); ctx.restore(); }
// close on a punch in the face: the camera on their head, his arm coming in on it. gap: how far short his fist is
function contact(T, eye, f3, vps, gap, o = {}) {
  const vat = [0, -50, 0], vy = o.vyaw ?? Math.PI; IK3.cam(add([0, -84, 0], eye), [0, -84, 0], f3); const pre = body(A.v, vat, 1, IK3.turn(vy), vps, { only: true }), hw = W3(pre, pre.head); const aim = add(hw, o.off || [-4, 3, 0]); IK3.cam(add(aim, eye), aim, f3);
  o.back && o.back(); const b = body(A.v, vat, 1, IK3.turn(vy), vps, o.v || {}), h = IK3.P(add(W3(b, b.head), [-9 * b.sc - gap, 1, o.fz ?? 6])), cth = IK3.turn(o.cyaw || 0); let at = land(A.f, [-60, -50, 4], 1, cth, G_.fist, 'hA', h.x, h.y, {}); at = land(A.f, at, 1, cth, G_.fist, 'hA', h.x, h.y, {}); return { b, h, at, cth, hand: IK3.un(h.x, h.y, h.z) };
}
function angle1(T) {
  const t = T - C.a1;
  if (T < 9.9) {                                                     // him, coming: the arm right back, screaming
    const u = clamp(t / (9.9 - C.a1), 0, 1), X = 104 - 26 * u, D = 1150 * Math.pow(72 / 1150, Math.pow(u, 0.85)), x = X - D, near = smo(0.6, 0.95, u); IK3.cam([X, -66, 54 - 12 * u], [X - 118, -67, lerp(-40, 0, near)], 860); quake(T, 4 + 5 * u); field({ dark: 0.35 + 0.35 * near }); const z = lerp(-34, 0, near), q = IK3.P([x, -70, z]); burstLines(q, 46, 0.3 + 0.3 * near, [CY, '#8a7468', '#b89a86'], T);   // (right from the far end of the stage)
    zips([x - 6, 0, z], [x - 420, 0, z], 1 - near, 1.3, 200); for (let g = 4; g > 0; g--) man(A.f, [x - 60 * g, 0, z], 0.1, sprint(T - 0.02 * g), { shade: 0, tint: CY, al: (0.55 - 0.11 * g) * (1 - near) }); puff([x - 70, 0, z], 0.3 + 0.4 * u, 0.6 * (1 - near) + 0.01, 8);
    const b = man(A.f, [x, 0, z], 0.1, lerpPose(sprint(T), mv(G_.back, T * 9, 2), near), { shade: near > 0.5 ? 0 : 0.4, rim: near > 0.5 ? '#3a1c08' : CY });
    if (b) { eyes(b, CY, 1, 1.7); shout(b, 0.6 + 0.4 * u); glint(b.hA.x, b.hA.y, 0.6 + 0.6 * u, 0.5, 0.2); } vig(0.55); fill('#ffffff', 0.9 * (1 - t / 0.05)); return;
  }
  if (T < 10.09) {                                                   // ...and THE FIST, out of the screen
    const u = k01(9.9, 10.09, T), e = Math.pow(u, 0.8) * (0.55 + 0.45 * u); IK3.cam([116, -70, 24], [0, -68, 0], 900); quake(T, 8 + 16 * u); field({ dark: 0.8 }); const q = IK3.P([20, -78, 4]); burstLines(q, 60, 0.6, [CY, '#b89a86', '#5a5048'], T); const { eye: to, cr, cd, cf } = IK3.C, off = (r, d) => add(mul(cr, r), mul(cd, d)), st = add([-18 + 40 * e, 0, 9 * e], off(9 + 5 * e, -2 + 6 * e)), b = man(A.f, st, 0.3, mv(G_.back, T * 9, 2), { shade: 0, rim: '#0c2a38' }); eyes(b, CY, 1, 1.7); shout(b, 1);
    const sh = b ? add(W3(b, b.head), add(off(-7, 13), mul(cf, -6))) : st, p0 = add(sh, add(off(-9, 4), mul(cf, -10))), p1 = add(to, add(mul(cf, 15), off(-0.6, 0.4))), z0 = IK3.P(p0).z, p = mix(p0, p1, (z0 - z0 * Math.pow(15 / z0, Math.pow(u, 1.35))) / (z0 - 15));   // (coming at a steady rate on the SCREEN: twice the size, and twice again)
     reachOut(sh, p, 1); { const q = IK3.P(p), g = IK3.P(sh); for (let i = 0; i < 7; i++) { const a = i / 7 * PI2 + 0.3, r = 5.6 * q.k, x = q.x + Math.cos(a) * r, y = q.y + Math.sin(a) * r, d = Math.atan2(y - H / 2, x - W / 2); lens(x + Math.cos(d) * r * 0.8, y + Math.sin(d) * r * 0.8, r * (0.7 + 0.5 * hash(i + Math.floor(T * 40))), 3 + 0.05 * r, d, i % 2 ? CY : '#ffffff', 0.9 * smo(0.15, 0.4, u)); } } vig(0.4); fill('#ffffff', smo(0.86, 1, u)); return;
  }
  if (T < 10.2) {                                                    // them, seeing it
    const u = k01(10.09, 10.2, T); const r = contact(T, [-46 + 10 * u, -2, 62 - 14 * u], 1050, mv(G_.see, T * 9, 1.5), 40, { back: () => { field({ dark: 0.85 }); lines(34, T, 0.8, 0, ['#40606a', '#2a3a40', '#5aa8b8'], 7000, 1); } }); const g = ctx.createLinearGradient(-OX, 0, W * 0.6, 0); g.addColorStop(0, 'rgba(80,225,255,0.75)'); g.addColorStop(1, 'rgba(80,225,255,0)'); ctx.fillStyle = g; ctx.fillRect(-OX - 300, -OY - 300, SW + 600, SH + 600); if (r.b) eyes({ ...r.b }, '#ffffff', 1, 0.9); vig(0.5); return;
  }
  if (T < 10.45) {                                                   // IT LANDS (over their shoulder)
    const h = T - 10.2, e = out(h / 0.2); quake(T, 26 * Math.max(0, 1 - h / 0.14) + 3); const r = contact(T, [46 - 12 * e, -6, 80 - 16 * e], 1020, mv(lerpPose(RG_V.recoil, HURT[2], 0.25 * e), T * 9, 1.4), 4.5 - 3.5 * e, { off: [-13, 2, 0], back: () => field({ dark: 0.8 }), v: { filter: 'brightness(0.72)' } });
    body(A.f, r.at, 1, r.cth, G_.fist, {}); spark(r.h, h / 0.3, 1.5, ['#ffffff', CY, CYH]); for (let i = 0; i < 2; i++) { const w = clamp(h / 0.25 - i * 0.25, 0, 1); FX3.ring3(r.h.x, r.h.y, 60 + 520 * w, 60 + 520 * w, 0, 20 * (1 - w), i ? '#ffffff' : CY, w > 0 ? 1 - w : 0); } vig(0.5); neg(h); return;
  }
  const h = T - 10.45, e = out(h / 0.4), vx = 90 + 2300 * h; IK3.cam([110 + 40 * e, -58, 390], [110, -64, 0], 900); quake(T, 26 * Math.max(0, 1 - h / 0.3)); field(); lines(30, T, 0.9 * (1 - smo(0.05, 0.4, h)), 0, [OR, '#9a705c', '#ffffff'], 7600, 0.9);   // wide: they're gone, and the ground goes with them
  puff([70, 0, -150], 0.02 + h / 0.6, 1.5, 18, [1.7, 0.45, 0.3]); if (vx < 1400) { zip([vx, -72, 0], [vx - 420, -72, 0], 60, OR, 0.8); body(A.v, [vx, -76, 0], 1, IK3.turn(Math.PI), RG_V.tumble, { rot: 1.5 }); } const b = him([lerp(10, 40, e), 0, 0], 0, mv(lerpPose(G_.slug, RG_P.punch, e), T * 5), { rim: CY });
  shock(IK3.P([84, -72, 0]), h / 0.3, 1.8); puff([130, 12, 70], h / 0.55, 0.45, 9, [3.4, 0.3, 0.6]); vig(0.4); fill('#ffffff', 0.95 * (1 - h / 0.05));
}
function angle2(T) {                                                 // FROM STRAIGHT ABOVE
  const t = T - C.a2, hit = 11.08, h = T - hit, go = T - 11.33, e = out(h / 0.2), drift = 30 * t; const k = go > 0 ? out(go / 0.1) : 0, ru = clamp(t / (hit - C.a2), 0, 1), c0 = h < 0 ? -2300 * (1 - Math.pow(ru, 1.15)) : 0, cx = drift + 90 * k + (h < 0 ? (c0 + 40) * (1 - smo(0.62, 0.95, ru)) : 0), hi = 230 * (1 - smo(0.55, 1, ru)); IK3.cam([cx, -372 - hi + 24 * e + 50 * clamp(h, 0, 0.27) + 60 * k, 0.4], [cx, 0, 0], 1080); quake(T, h > 0 ? 24 * Math.max(0, 1 - h / 0.14) + 2 : 0); if (go > 0) quake(T, 22 * (1 - go / 0.25));
  if (sketch) fill('#ece7d8'); else { fill(floorC()); if (!flat) ground(-620, 620); comp('multiply', '#6a6672', 0.5); }
  lines(h < 0 ? 34 : 20, T, h > 0 && go < 0 ? 0.25 : 0.6, 0, h < 0 ? [CY, '#ffffff', '#3a2c28'] : ['#8a6a58', '#3a2c28'], h < 0 ? -7200 : 5200, 1.1); const V = [drift + 44 + (go > 0 ? 3000 * go : 0) + 10 * e, -60, 0], bl = 0.6 * smo(0.6, 0.9, ru) * (h < 0 ? 1 : 0);
  if (bl > 0) { const g = ctx.createLinearGradient(-OX, 0, W * 0.62, 0); g.addColorStop(0, `rgba(80,225,255,${0.95 * bl})`); g.addColorStop(1, 'rgba(80,225,255,0)'); ctx.fillStyle = g; ctx.fillRect(-OX - 300, -OY - 300, SW + 600, SH + 600); }
  const top = (p, at, front, ps, o = {}) => { const q = IK3.P([at[0] + 16, 0, at[2] + 12]); ctx.save(); ctx.translate(q.x - IK3.P(at).x, q.y - IK3.P(at).y); body(p, at, 1, front * 1.5, ps, { rot: Math.PI / 2, tint: '#1a0e0c', al: 0.4 }); ctx.restore(); return body(p, at, 1, front * 1.5, ps, { rot: Math.PI / 2, ...o }); };   // (lying along the way they're going, as seen from above: his back, their front)
  if (V[0] < cx + 800) top(A.v, V, 1, mv(G_.laid, T * 9, 3), h < 0 ? { rim: bl > 0.3 ? CY : undefined } : {});
  { const q = IK3.P(V), hx = q.x - (h < 0 ? 0 : 0) + 46 * q.k + c0 * q.k - 6 * q.k, hy = q.y + 3 * q.k, at0 = land(A.f, [V[0] - 60, -78, 0], 1, -1.5, G_.dive, 'hA', hx, hy, { rot: Math.PI / 2 }); if (go < 0) { zips([at0[0] - 10, 40, 0], [at0[0] - (h < 0 ? 900 : 460), 40, 0], h < 0 ? 1 : 1 - smo(0.05, 0.25, h), 1.4, 120); for (let g = 3; g > 0; g--) body(A.f, add(at0, [-(h < 0 ? 62 : 32) * g, 0, 0]), 1, -1.5, G_.dive, { rot: Math.PI / 2, tint: CY, al: (0.55 - 0.13 * g) * (1 - smo(0.05, 0.25, h)) }); }
    const at = go > 0 ? [drift - 30 + 40 * k, -78, 0] : at0, b = top(A.f, at, -1, mv(G_.dive, T * 8, 1));
    if (h > 0) { const c = IK3.P([V[0] + 40, -60, 0]); if (go < 0) { spark({ x: hx, y: hy }, h / 0.26, 1.5, ['#ffffff', CY, CYH]); FX3.ring3(hx, hy, 50 + 420 * e, 50 + 420 * e, 0, 18 * (1 - e) + 1, CY, 1 - e); } else { const w = go / 0.14, x = IK3.P([drift + 60, -60, 0]).x; FX3.ring3(x + 200 * k, c.y, 80 + 420 * k, 80 + 420 * k, 0, 26 * (1 - w), OR, 1 - w); lens(x + 200, c.y, 1500, 40 * (1 - w), 0, '#ffffff', 1); lines(40, T, 1 - w, 0, [OR, '#ffffff', '#b08870'], 8200, 1); } } }
  if (go > 0) puff([drift + 70, 0, 0], go / 0.3, 0.62, 16, [2.6, 0, 3.4]); vig(0.55); neg(h); neg(go); if (t < 0.04) fill('#ffffff', 0.8 * (1 - t / 0.04));
}
function chase(T) {                                                   // flat out after them, the length of the stage: the camera beside him, them flying ahead - and he catches up
  const u = k01(C.ch, C.a3, T), x = lerp(-1150, 620, Math.pow(u, 1.1)), gap = lerp(560, 120, smo(0, 1, u)), cx = x + lerp(120, 60, u); IK3.cam([cx - 40, -40, 330 - 60 * u], [cx, -66, 0], 900); quake(T, 4 + 6 * u); ctx.translate(W / 2, H / 2); ctx.rotate(-0.05); ctx.scale(1.08, 1.08); ctx.translate(-W / 2, -H / 2); field({ dark: 0.45, teal: 0.3 }); lines(34, T, 0.8, 0, [CY, '#ffffff', '#7fb8c8'], -7600, 0.9);
  const vx = x + gap; zip([vx, -70, 0], [vx - 260, -70, 0], 40, OR, 0.7); body(A.v, [vx, -74, 0], 1, IK3.turn(Math.PI), mv(RG_V.tumble, T * 9, 3), { rot: 1.35 }); IK3.shadow([vx, 0, 0], 40, 60, 0.35);
  if (rgEchoOf(A.f)) zips([-x, 0, 0], [900 - x, 0, 0], 1, 1.5, 200, MIRB().arc); zips([x, 0, 0], [x - 900, 0, 0], 1, 1.5, 200); for (let g = 6; g > 0; g--) him([x - 56 * g, 0, -2 * g], 0, sprint(T - 0.02 * g), { tint: CY, al: 0.64 - 0.09 * g, shade: 0 }); puff([x - 90, 0, 0], 0.3 + 0.4 * u, 0.6, 9, [2.4, 0.5, 0.6]);
  const b = him([x, 0, 6], 0, lerpPose(sprint(T), G_.back, smo(0.7, 1, u)), { vx: 0, rim: CY, rimM: MIRB().arc }); eyes(b, CY, 1, 1.4); shout(b, u); vig(0.45); fill('#ffffff', 0.6 * (1 - (T - C.ch) / 0.04));
}
function angle3(T) {                                                 // CLOSE, from the side: nowhere left to go
  const hit = 11.95, h = T - hit, t = T - C.a3, near = smo(0, 0.22, t), e = out(h / 0.3); quake(T, h > 0 ? 28 * Math.max(0, 1 - h / 0.16) + 2.5 : 1.5 * near); const E = h < 0 ? [6 - 10 * near, 3, 104 - 10 * near] : [-2 + 4 * e, 2, 92 - 9 * e];
  const vps = mv(h < 0 ? G_.see : lerpPose(RG_V.recoil, HURT[2], 0.3 * e), T * 8, 1.2), r = contact(T, E, 1020, vps, h < 0 ? 200 : 4.5 - 3.5 * e, { off: h < 0 ? [6, 4, 0] : [-12, 5, 0], vyaw: Math.PI - 0.1, cyaw: 0.05, fz: 7, v: { filter: `brightness(${h < 0 ? 0.55 : 0.62})`, rim: h < 0 && near > 0.4 ? CY : undefined }, back: () => { field({ dark: 1 }); fill('#07060c', 0.45); if (h < 0) { const x = lerp(-OX - 500, W * 0.12, near * near); glow(x, H / 2, 900, 900, CY, near); glow(x - 200, H / 2, 800, 1000, '#ffffff', 0.5 * near); } } });
  if (h < 0) { eyes(r.b, '#ffffff', 1, 0.8); if (r.b) { lens(r.b.head.x - 30, r.b.head.y - 4, 170 + 700 * near * near, 4 + 6 * near, 0, '#ffffff', 0.9); } const l = k01(11.84, hit, T); if (l > 0) { fill(CY, 0.55 * l); beam(r.h.y, 0.1 + 0.3 * l, 1, 60); } vig(0.5); fill('#000000', 1 - t / 0.05); return; }
  body(A.f, r.at, 1, r.cth, G_.fist, {}); const sk = h < 0.05; if (sk) skull(W3(r.b, r.b.head), 0.128 * r.b.sc, 0, 0, -1, { dk: '#b09a80', w: 2, L: [-0.4, -0.7, 0.6] });
  spark(r.h, h / 0.34, 1.7, ['#ffffff', CY, CYH]); for (let i = 0; i < 3; i++) { const w = clamp(h / 0.3 - i * 0.2, 0, 1); FX3.ring3(r.h.x + 60, r.h.y, 60 + 560 * w, 90 + 560 * w, 0, 18 * (1 - w), i % 2 ? '#ffffff' : OR, w > 0 ? 1 - w : 0); } vig(0.6, '20,4,0'); if (sk) invert();
}
// ================ THE X-RAY ================
function xray3(T) {
  const g = T >= C.green, b = T - C.burst, k = C.cracks.reduce((s, c) => s + smo(0, 0.07, T - c), 0), lastC = C.cracks.reduce((m, c) => T >= c ? T - c : m, 9), jolt = Math.max(Math.exp(-lastC * 14), b > 0 ? Math.exp(-b * 5) : 0), t = T - C.sk, look = g ? 2 : T >= 12.57 ? 1 : 0, z = g ? out((T - C.green) / 0.1) : 0;
  const pal = [{ bg: '#2c0a10', hi: '#5a1016', body: '#d8a83a', arm: '#ffe9c8', dk: '#a87a4a' }, { bg: '#5a0000', hi: '#d01008', body: '#1a0000', arm: '#ff5a3a', dk: '#a04a2a' }, { bg: '#06140a', hi: '#2f6a34', body: '#4f9a68', arm: '#a8ffc8', dk: '#9a8a6a' }][look], push = lerp(0, 9, z) + 5 * smo(C.green, C.burst, T); quake(T, 15 * jolt);
  const vps = mv(lerpPose(RG_V.recoil, HURT[2], 0.3), T * 5, 0.8), r = contact(T, [lerp(4, 1, z), 2, 83 - push], 1020, vps, 10 - 1.1 * k, { off: [lerp(-13, -8, z), lerp(6, 4, z), 0], vyaw: Math.PI - 0.1, cyaw: 0.05, fz: 7, v: { tint: pal.body, al: look === 1 ? 0.85 : 0.34 }, back: () => {
    fill(pal.bg); const q = { x: W * 0.55, y: H * 0.45 }, gr = ctx.createRadialGradient(q.x, q.y, 40, q.x, q.y, 760); gr.addColorStop(0, pal.hi); gr.addColorStop(1, pal.bg); ctx.fillStyle = gr; ctx.fillRect(-OX - 300, -OY - 300, SW + 600, SH + 600); ctx.fillStyle = look === 1 ? '#7a0000' : '#0a2410'; for (let i = 0; i < 90; i++) { const a = hash(i * 1.9) * PI2, d = 240 + 560 * hash(i * 3.7); ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.ellipse(q.x + Math.cos(a) * d, q.y + Math.sin(a) * d * 0.7, 4 + 24 * Math.pow(hash(i * 5.3), 2), 3 + 13 * Math.pow(hash(i * 7.1), 2), a, 0, PI2); ctx.fill(); } ctx.globalAlpha = 1; if (jolt > 0.15) burstLines(q, 44, 0.5 * jolt, [pal.hi, pal.arm], T); } });
  if (!r.b) return; const head = W3(r.b, r.b.head), s = 0.128 * r.b.sc; glow(r.b.head.x, r.b.head.y, 520, 480, look === 2 ? '#7affa0' : pal.arm, 0.35 + 0.4 * jolt);
  skull(add(head, [0.5 * k, 0, 0]), s, 0.1 + 0.05 * Math.sin(T * 3), k, b, { dk: pal.dk, w: 2.2, ink: '#2a0e08', L: [-0.35, -0.7, 0.62], rim: look === 2 ? '#c8ffd8' : pal.arm, rimA: 0.5 });
  // his arm: glass, with the bones in it
  body(A.f, r.at, 1, r.cth, G_.fist, { tint: pal.arm, al: 0.3 }); const p = add(r.hand, mul(IK3.C.cf, -6)), o = { s: 0.36, ry: 0.05, rz: 0.02 }; if (!flat) { put(fistM(), p, { ...o, tint: pal.arm, tk: 2, al: 0.42, line: 0.5 }); show({ dk: '#7ab890', w: 1.6, ink: pal.arm, rim: '#ffffff', rimA: 0.6 }); put(armBonesM(), p, { ...o, tint: look === 2 ? '#e4fff0' : '#fff2c8', tk: 1.9 }); show({ dk: '#8fd8b0', w: 1.4, ink: look === 2 ? '#1e6a44' : '#7a3a10' }); } glow(r.h.x + 20, r.h.y, 150, 130, '#ffffff', 0.15 + 0.45 * jolt);
  if (lastC < 0.2) spark({ x: r.h.x + 90, y: r.h.y }, lastC / 0.2, 0.5 + 0.15 * k, ['#ffffff', look === 2 ? '#b8ffd0' : GD, '#fff8e0']); lens(r.h.x, r.h.y, 1500, 16 * jolt, 0, '#ffffff', jolt);
  if (b > 0) { const u = b / 0.44; for (let i = 0; i < 3; i++) { const w = clamp(u * 1.5 - i * 0.18, 0, 1); FX3.ring3(r.b.head.x, r.b.head.y, 80 + 760 * out(w), 80 + 760 * out(w), 0, 30 * (1 - w), i % 2 ? '#ffffff' : '#9affc0', w > 0 ? 1 - w : 0); } burstLines(r.b.head, 50, 0.8 * (1 - u), ['#ffffff', '#b8ffd0'], T); ctx.save(); for (let i = 0; i < 60; i++) { const a = hash(i * 2.7) * PI2, d = (120 + 900 * hash(i * 4.1)) * out(u), z2 = (3 + 10 * hash(i * 6.3)) * (1 - 0.4 * u); ctx.fillStyle = i % 3 ? '#fff6dc' : '#c8322a'; ctx.save(); ctx.translate(r.b.head.x + Math.cos(a) * d + 160 * u, r.b.head.y + Math.sin(a) * d * 0.8 + 160 * u * u); ctx.rotate(i + u * 9); ctx.fillRect(-z2 / 2, -z2 / 3, z2, z2 * 0.66); ctx.restore(); } ctx.restore(); if (b < 0.035) fill('#ffffff', 0.9); }
  vig(0.7, look === 1 ? '20,0,0' : '0,10,4'); if (t < 0.04) fill('#ffffff', 0.85 * (1 - t / 0.04)); if (T >= 12.72 && T < C.green) { mono(); comp('color-dodge', '#8a8a8a'); if (T < 12.75) invert(); } if (g) fill('#ffffff', 0.7 * (1 - (T - C.green) / 0.07)); fill('#ffffff', k01(C.end - 0.14, C.end - 0.01, T));
}

const SHOTS = [[0.23, brood], [1.25, enough], [1.46, huh], [1.98, ram], [2.52, crash], [2.76, T => blitz(T, 2.52, 1, 0)], [2.92, T => beamThrough(T, 2.74, 1, 0)], [3.17, T => blitz(T, 2.92, -1, 1)], [3.44, T => beamThrough(T, 3.22, -1, 1)], [3.8, clash], [4.2, blown], [4.97, weave], [5.9, dodges], [6.55, counter], [9.32, flurry], [C.a1, airborne], [C.a2, angle1], [C.ch, angle2], [C.a3, chase], [C.sk, angle3], [99, xray3]];
function scene_(f) {
  const a = f.action; A = { f, v: a.victim, F: a.F, a }; IK3.jobs = []; const c0 = ctx; ctx = sctx; ctx.save(); ctx.globalAlpha = 1;
  try { ctx.beginPath(); ctx.rect(-OX - 1, -OY - 1, SW + 2, SH + 2); ctx.clip(); if (a.F < 0) { ctx.translate(W, 0); ctx.scale(-1, 1); } SHOTS.find(s => a.T < s[0])[1](a.T); } finally { ctx.restore(); ctx = c0; IK3.jobs = []; D3.pend = null; }
}
const s0 = drawReaperGodScreen; drawReaperGodScreen = function (f) {
  if (f.action.ph !== 'scene' || !f.action.victim) return s0(f);
  flat = GOC.bad || pixelMode || sketch || !IK3.ok();
  try { scene_(f); } catch (e) { if (flat) throw e; console.warn(e); GOC.bad = true; GOC.err = e; flat = true; scene_(f); }
};
GOC.scene = scene_;
GOC.kit = { use(a) { A = a; flat = false; }, man, field, puff, spark, shock, zips, glint, lens, lines, burstLines, vig, fill, invert, quake, glow, rocks };   // (the stage through a free camera, and its light: Lance's Ultra Instinct uses them too - 82)

// ================ GETTING READY (a piece at a time as a match with him in it starts) ================
let todo = null; const parts = () => [...armCols().map((c, i) => () => i ? handM(c) : sleeveM(c)), fistM, armBonesM, brainM, faceM, jawM, toothM, neckM, ...Array.from({ length: SHARDS }, (_, i) => () => shardM(i)), ...[0, 1, 2, 3, 4].map(k => () => IK3.cloud(k, dustC())), ...['斬', '毆', '打', '反撃'].map(w => () => { kanjiPic(w, '#ffffff'); kanjiPic(w, '#000000', true); }), () => { kanjiPic('爆', GD); kanjiPic('爆', '#a80c00', true); }];
const warm = () => {
  if (GOC.bad || !todo || !todo.length || !IK3.ok()) return; if (scene === 'fight' && !fighters.some(f => f.action && f.action.freeze)) { try { const M = todo.shift()(); if (M) { IK3.jobs = [{ M, T: [0, 0, 0], R: [1, 0, 0, 0, 1, 0, 0, 0, 1], o: {} }]; IK3.dry = true; IK3.show(); } } catch (e) { console.warn(e); GOC.bad = true; } finally { IK3.dry = false; IK3.jobs = []; } }
  setTimeout(warm, 60);
};
{ const m0 = startMatch; startMatch = function (...a) { const r = m0.apply(this, a), had = !!(todo && todo.length); todo = fighters.some(f => f.char === 'COLBY') ? parts() : []; if (todo.length && !had) setTimeout(warm, 2200); return r; }; }
}
