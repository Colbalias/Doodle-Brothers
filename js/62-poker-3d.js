'use strict';
// ---------------- DOODLE HOLD'EM IN 2.5D ----------------
// The poker table as a real table in a card room, with everybody sat round it as their own 3D body: hips on the chair, knees under the table, hands on
// the felt. You're at the near left, and it goes round the table from there; the near side is open, so nobody has their back to us.
// Only the DRAWING is here: the rules, the betting, the CPUs and what can be clicked are all still in 22-poker.js, and never see any of this.
// The room and the table are drawn once and kept. The people are redrawn 30 times a second, a couple of them each frame, taking turns.
// (No WebGL on this machine: the flat table, exactly as it was.)
const PK3 = { V: null, dead: false, bg: null, top: null, key: '', cost: 0, n: 0 };
{
const { add, sub, mul, nrm, mix, grid, ball, tube, plate, oval, PI2 } = R3.kit;
const T = 38, A = 196, B = 104, RAIL = 13, PITCH = 0.6;                      // the table: how high, half as long, half as deep, how wide its padded edge is | how far the camera looks down
const cam = () => { const D = 1500 / 2.45, at = [0, -69, 0]; IK3.cam([0, at[1] - Math.sin(PITCH) * D, Math.cos(PITCH) * D], at, 1500); };
const TILT = Math.sin(PITCH);
// where each of them sits: x, z = their hips, th = which way they face (0 = right, a quarter turn = at us), d = from their belly to the edge of the table.
// cards / bet / stack = where those lie on the felt. plate = which way their name hangs from their head
const SEAT = [
  { x: -207, z: 30, th: 0.5, cards: [-128, 34], bet: [-104, 2], stack: [-150, -4], btn: [-138, 62] },
  { x: -128, z: -119, th: 1.2, cards: [-116, -62], bet: [-74, -48], stack: [-146, -56], btn: [-92, -74] },
  { x: 0, z: -124, th: 1.5, cards: [-13, -66], bet: [52, -45], stack: [24, -70], btn: [46, -72] },
  { x: 128, z: -119, th: Math.PI - 1.2, cards: [116, -62], bet: [74, -48], stack: [146, -56], btn: [92, -74] },
  { x: 207, z: 30, th: Math.PI - 0.5, cards: [128, 34], bet: [104, 2], stack: [150, -4], btn: [138, 62] },
];
const facing = (i, M) => { const a = SEAT[i].th, o = i === 0 || i === 4 ? M.out || 0 : 0; return i === 4 ? a - o : a + o; };   // (the ones with big shoulders turn out a bit more at the ends of the table, or you'd never see their faces)
const ORDER = [2, 1, 3, 0, 4], POT = [0, -42];                                // (furthest first)

// ---------------- THE ROOM AND THE TABLE (made once, kept) ----------------
const rimAt = (a, off) => { const c = Math.cos(a), s = Math.sin(a), L = A - B, r = B + off; return [(c > 1e-6 ? L : c < -1e-6 ? -L : 0) + c * r, s * r]; };   // the outline of the table: straight sides, round ends
const C0 = 96, ang = i => ((i + 0.5) / C0) * PI2;
const feltTex = () => IK3.tex('pk3felt', 2048, Math.round(2048 * B / A), (c, w, h) => {
  const k = w / (2 * A), cx = w / 2, cy = h / 2, g = c.createRadialGradient(cx, cy * 0.86, 40, cx, cy, w * 0.52); g.addColorStop(0, '#35a05a'); g.addColorStop(0.55, '#227a41'); g.addColorStop(1, '#0f4a27'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.05)'; c.fillRect(ih(i, 1) * w, ih(i, 2) * h, 3, 3); }   // (the nap of the cloth)
  const pill = (dx, dy) => { const a = (A - dx) * k, b = (B - dy) * k; c.beginPath(); c.roundRect(cx - a, cy - b, a * 2, b * 2, b); };
  c.strokeStyle = 'rgba(255,224,140,0.5)'; c.lineWidth = 5; pill(38, 38); c.stroke(); c.strokeStyle = 'rgba(255,224,140,0.22)'; c.lineWidth = 2.5; pill(42, 42); c.stroke();
  c.save(); c.translate(cx, cy + 47 * k); c.textAlign = 'center'; c.font = `${Math.round(11 * k)}px ${CG_FONT}`; c.fillStyle = 'rgba(255,232,160,0.2)'; c.restore();
});
const TABLE = () => IK3.mesh('pk3table', K => {
  // the padded rail: leather, all the way round, with a line of brass inside it
  grid(K, C0, 10, (i, r) => { const u = r / 10 * Math.PI, p = rimAt(ang(i), -RAIL / 2 + Math.cos(u) * -RAIL / 2 + 0.5); return [p[0], -T + (r ? 0 : 1.2) - Math.sin(u) * 5.2, p[1]]; }, (i, r) => r < 1 ? '#c9a443' : '#6a1f22', { wrap: true, ctr: [0, -T + 30, 0], uv: () => [0, 0, 3], ol: 1 });
  // the wood under it, going in to a fat pedestal
  const P = [[0.5, 0.4], [2, -3], [2, -9], [-2, -13], [-14, -14], [-60, -16]];
  grid(K, C0, 5, (i, r) => { const p = rimAt(ang(i), P[r][0]); return [p[0], -T - P[r][1], p[1]]; }, (i, r) => r === 0 || r === 3 ? '#a8692f' : r < 3 ? '#7c4620' : '#4a2812', { wrap: true, ctr: [0, -T, 0], uv: () => [0, 0, 3] });
  for (const x of [-80, 80]) { grid(K, 28, 6, (i, r) => { const a = i / 28 * PI2, q = [30, 22, 17, 17, 21, 30, 44][r]; return [x + Math.cos(a) * q, -T + 14 + r / 6 * (T - 14), Math.sin(a) * q * 0.8]; }, (i, r) => r === 5 ? '#a8692f' : '#5e3417', { wrap: true, ctr: [x, -12, 0], uv: () => [0, 0, 3] }); }
});
const FELT = () => IK3.mesh('pk3feltm', K => grid(K, C0, 6, (i, r) => { const p = rimAt(ang(i), -RAIL + 0.8), u = r / 6; return [p[0] * u, -T, p[1] * u]; }, '#227a41', { wrap: true, ctr: [0, 50, 0], ol: 0, uv: (i, r) => { const p = rimAt(ang(i), -RAIL + 1), u = r / 6; return [0.5 + p[0] * u / (2 * A), 0.5 + p[1] * u / (2 * B), 9]; } }));
const CHAIR = (h, wd) => IK3.mesh('pk3chair' + h + '|' + wd, K => {            // facing along x, its seat h high, wd wide
  const w = 15 * wd, col = '#7a2226', wood = '#5e3417', X = -13 * wd;
  grid(K, 28, 8, (i, r) => { const a = i / 28 * PI2, u = r / 8 * Math.PI, sq = 1 / Math.pow(Math.pow(Math.abs(Math.cos(a)), 4) + Math.pow(Math.abs(Math.sin(a)), 4), 0.25); return [Math.cos(a) * sq * Math.sin(u) * w * 0.95, -h + 3 - Math.cos(u) * 3.4, Math.sin(a) * sq * Math.sin(u) * w]; }, col, { wrap: true, ctr: [0, -h + 3, 0] });
  for (const x of [-0.75, 0.75]) for (const z of [-0.78, 0.78]) tube(K, [[x * w * 0.95, -h + 5, z * w], [x * w * 1.12, 0, z * w * 1.12]], u => 2.2 - 0.7 * u, wood, { R: 3, line: 1, mode: 3 });
  grid(K, 24, 10, (i, r) => { const u = i / 24 * PI2, v = r / 10, ww = w * (0.9 + 0.16 * Math.sin(v * Math.PI * 0.9)), e = Math.pow(Math.abs(Math.sin(v * Math.PI)), 0.35), c = Math.cos(u), s = Math.sin(u), y = lerp(-h - 3, -h - 41 - 3 * (1 - Math.pow(Math.abs(s), 2)), v); return [X - 1 - v * 6 + c * 2.8 * e - 3 * (1 - s * s) * 0.6, y, Math.sign(s) * Math.pow(Math.abs(s), 0.6) * ww * (0.25 + 0.75 * e)]; }, col, { wrap: true });
  for (const s of [-1, 1]) { tube(K, [[X, -h + 4, s * w * 0.9], [X - 2.5, -h - 20, s * w * 1.08], [X - 7.5, -h - 45, s * w * 0.98]], 2.1, wood, { R: 8, mode: 3, round: 1 }); ball(K, [X - 7.8, -h - 46.5, s * w * 0.98], [2.9, 2.9, 2.9], '#c9a443', { C: 12, R: 8, mode: 3 }); }
});
const SCYTHE = () => IK3.mesh('pk3scythe', K => {                             // COLBY's, stood against the wall behind him while he plays: its own colours, as ever
  tube(K, [[0, 0, 0], [0, -106, 0]], 2.3, '#2b2523', { R: 3, line: 1, round: 1 }); tube(K, [[0, -98, 0], [0, -107, 0]], 3.4, '#6e6e78', { R: 2, line: 1, round: 1, mode: 3 });
  const bz = (a, b, c, u) => mix(mix(a, b, u), mix(b, c, u), u); grid(K, 10, 16, (i, r) => { const u = r / 16, o = bz([0, -106, 0], [46, -122, 0], [72, -82, 0], u), v = bz([0, -97, 0], [36, -108, 0], [72, -82, 0], u), a = i / 10 * PI2, m = mix(o, v, 0.5 + 0.5 * Math.cos(a)); m[2] += Math.sin(a) * 1.3 * (1 - u); return m; }, i => i === 5 ? '#ffffff' : '#b4b4bb', { wrap: true, mode: 3 });
});
const carpet = () => IK3.tex('pk3carpet', 1024, 1024, (c, w, h) => {
  c.fillStyle = '#4a1420'; c.fillRect(0, 0, w, h); const n = 8, q = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = (i + 0.5) * q, y = (j + 0.5) * q; c.fillStyle = (i + j) % 2 ? '#5a1a26' : '#3e101b'; c.beginPath(); c.moveTo(x, y - q / 2); c.lineTo(x + q / 2, y); c.lineTo(x, y + q / 2); c.lineTo(x - q / 2, y); c.fill();
    c.fillStyle = 'rgba(214,160,80,0.4)'; c.font = `${q * 0.34}px "Segoe UI Symbol", serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('♠♥♣♦'[(i + j * 3) % 4], x, y); }
});
const FLOOR = () => IK3.mesh('pk3floor', K => { for (let a = 0; a < 6; a++) for (let b = 0; b < 4; b++) { const x0 = -1500 + a * 500, z0 = -330 + b * 500 - 0; grid(K, 2, 2, (i, r) => [x0 + i * 250, 0, z0 + r * 250], '#4a1420', { ctr: [x0, 90, z0], ol: 0, uv: (i, r) => [i / 2, r / 2, 9] }); } });
const WALL = -330;
const PANEL = () => IK3.mesh('pk3wall', K => {
  const bx = (x0, y0, z0, x1, y1, z1, c, o) => IK3.boxTo(K, x0, y0, z0, x1, y1, z1, c, { mode: 3, ...o });
  bx(-1500, -1500, WALL - 6, 1500, 0, WALL, '#5b1c22', { ol: 0, mode: 0 }); bx(-1500, -84, WALL, 1500, 0, WALL + 5, '#5a3218', { ol: 0 }); bx(-1500, -92, WALL, 1500, -84, WALL + 10, '#8a5428', { ol: 0.8 }); bx(-1500, -10, WALL, 1500, 0, WALL + 10, '#8a5428', { ol: 0.8 });
  for (let i = -14; i <= 14; i++) { const x = i * 92; bx(x - 36, -74, WALL + 5, x + 36, -20, WALL + 8, '#6d3f1f', { ol: 0.5 }); bx(x - 29, -67, WALL + 8, x + 29, -27, WALL + 9.5, '#7c4a26', { ol: 0.3 }); }
  for (let i = -9; i <= 9; i++) if (i % 3 === 0) { const x = i * 92; bx(x - 8, -1500, WALL, x + 8, -92, WALL + 7, '#7c4a26', { ol: 0.6 }); }
});
const POTPLANT = () => IK3.mesh('pk3plant', K => {
  grid(K, 20, 5, (i, r) => { const a = i / 20 * PI2, q = [13, 15, 18, 21, 22, 19][r]; return [Math.cos(a) * q, -r * 7.5, Math.sin(a) * q]; }, (i, r) => r === 4 ? '#c9a443' : '#2c4a6a', { wrap: true, mode: 3 });
  for (let i = 0; i < 17; i++) { const a = i * 2.4, l = 40 + 34 * ih(i, 4), o = 14 + 30 * ih(i, 5), p = [[0, -34, 0], [Math.cos(a) * o * 0.4, -34 - l * 0.7, Math.sin(a) * o * 0.4], [Math.cos(a) * o * 0.9, -34 - l, Math.sin(a) * o * 0.9], [Math.cos(a) * o * 1.5, -34 - l * 0.8, Math.sin(a) * o * 1.5]]; tube(K, p, u => 0.8 + 6.4 * Math.sin(Math.min(1, u * 1.05) * Math.PI) * u, i % 3 ? '#2f7a3c' : '#49a055', { R: 10, C: 6, flat: 0.25, ol: 0.8 }); }
});
const ENV = { L: [-0.25, -0.9, 0.35], dk: '#8a6a8a', fog: '#1a060c', from: 760, to: 1500, thick: 0.75, rim: '#ffb860', rimA: 0.18, ink: '#14070a', w: 2 };
const blank = () => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(SW * RS)); c.height = Math.max(1, Math.ceil(SH * RS)); return c; };
const on = (cv, fn) => { const c0 = ctx, j0 = IK3.jobs; ctx = cv.getContext('2d'); screenT(ctx); ctx.clearRect(-OX, -OY, SW, SH); IK3.jobs = []; try { cam(); fn(); } finally { ctx = c0; IK3.jobs = j0; } };
function scenery(R) {
  const key = [SW, SH, RS].map(v => v.toFixed(3)).join() + R.seats.map((s, i) => s.ch + (s.ch === 'COLBY' && !PK3.V.seats[i].a ? '-' : '')).join(); if (PK3.key === key) return; PK3.key = key;
  const Q = iFull(); PK3.bg = PK3.bg || blank(); PK3.top = PK3.top || blank(); for (const c of [PK3.bg, PK3.top]) { const b = blank(); c.width = b.width; c.height = b.height; }
  on(PK3.bg, () => {
    ctx.fillStyle = '#16060a'; ctx.fillRect(Q.x, Q.y, Q.w, Q.h);
    IK3.put(FLOOR(), [0, 0, 0], { tex: carpet(), line: 0 }); IK3.put(PANEL(), [0, 0, 0], { line: 0.7 }); for (const x of [-420, 420]) IK3.put(POTPLANT(), [x, 0, WALL + 60], { s: 1.15, ry: x });
    if (R.seats.some((s, i) => s.ch === 'COLBY' && PK3.V.seats[i].a > 0) && !R.seats.some(s => s.ch === 'COLBALIAS')) { const p = SEAT[R.seats.findIndex(s => s.ch === 'COLBY')]; const o = p.x > 0 ? 1 : -1; IK3.put(SCYTHE(), [o * (p.z > 0 ? 190 : 196), 0, p.z > 0 ? -88 : -190], { s: 0.92, rz: o * 0.1, sx: -o }); }   // (he IS the scythe, so it's never there with him - and when COLBY's knocked out, he takes it with him)
    IK3.show(ENV);
    ctx.save(); ctx.globalCompositeOperation = 'multiply'; const g = ctx.createRadialGradient(W / 2, 390, 200, W / 2, 390, 860); g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#b89aa0'); g.addColorStop(1, '#4a3440'); ctx.fillStyle = g; ctx.fillRect(Q.x, Q.y, Q.w, Q.h); ctx.restore();   // (the light's all over the table)
    for (const x of [-276, 0, 276]) { const s = IK3.P([x, -150, WALL + 12]); FX3.glow(s.x, s.y, 210, 190, '#ff9a3a', 0.5); }
    for (const p of SEAT) IK3.shadow([p.x, 0, p.z], 34, 0, 0.5); { const s = IK3.P([0, 0, 0]); ctx.fillStyle = 'rgba(8,2,6,0.5)'; ctx.beginPath(); ctx.ellipse(s.x, s.y, A * 2.6, B * 1.7, 0, 0, PI2); ctx.fill(); }
    R.seats.forEach((s, i) => { const p = SEAT[i], M = body(s); IK3.put(CHAIR(Math.round((M.hipW - M.r * M.S * 0.8) * 2) / 2, M.S * (M.wide || 1)), [seatX(i, M), 0, p.z], { ry: facing(i, M) }); }); IK3.show(ENV);
  });
  on(PK3.top, () => { IK3.put(TABLE(), [0, 0, 0], {}); IK3.put(FELT(), [0, 0, 0], { tex: feltTex(), line: 0 }); IK3.show({ ...ENV, from: 1e6, to: 2e6 });
    ctx.save(); ctx.globalCompositeOperation = 'source-atop'; const s = IK3.P([0, -T, -6]), g = ctx.createRadialGradient(0, 0, 20, 0, 0, 540); g.addColorStop(0, 'rgba(255,236,170,0.24)'); g.addColorStop(0.5, 'rgba(255,220,140,0.06)'); g.addColorStop(1, 'rgba(8,0,14,0.42)'); ctx.translate(s.x, s.y); ctx.scale(1, TILT); ctx.fillStyle = g; ctx.fillRect(-1600, -1200, 3200, 2400); ctx.restore(); });   // a pool of light under the lamp
}

// ---------------- THE PEOPLE ----------------
// r: how thick their thighs are (so their knees always clear the table)   e: how much they fidget   back: how far back they sit   think: what they do with a hand while they think
const WHOIS = {
  COLBY: { r: 6.2, e: 0.7, back: 0.02, think: 'chin' }, LANCE: { r: 6.4, e: 1.25, back: -0.05, think: 'fist' }, AIDEN: { r: 6.8, e: 1.1, back: 0, think: 'chin', wide: 1.05, tall: 12, fat: 3 }, COLBALIAS: { r: 6.2, e: 0.35, back: 0.1, think: 'still', out: 0.28 },
  COLTEN: { r: 7.6, e: 0.9, back: -0.02, think: 'fist', wide: 1.2, hand: 9, out: 0.45, fat: 9 }, SEVON: { r: 6.4, e: 0.6, back: 0.03, think: 'chin', tall: 4 }, HUNTER: { r: 8.6, e: 0.9, back: 0.08, think: 'fist', wide: 1.2, hand: 9.5, tall: 11, out: 0.12, fat: 4 }, HAILIE: { r: 5.8, e: 1.3, back: -0.06, think: 'fist' },
  FLAMEKING: { r: 8, e: 1.05, back: 0, think: 'fist', hand: 9 }, OLDMAN: { r: 7.4, e: 0.5, back: 0.04, think: 'beard', hand: 8.5 }, LANCEJR: { r: 6.4, e: 0.6, back: 0.05, think: 'chin' } };
const looks = new Map();
function body(s) {
  const L0 = lookFor(s.ch, s.alt || 0), key = s.ch + '|' + (s.alt || 0); let M = looks.get(key); if (M && M.L0 === L0) return M;
  const w = WHOIS[s.ch] || { r: 6.4, e: 0.8, back: 0, think: 'chin' }, S = L0.scale || 1, big = !!L0.muscle; let hipW = T - 3.4 - w.r * S; hipW = Math.min(hipW, 28 * S);   // (sat as high as their legs allow under the table)
  const look = { ...L0, bolter: null, katana: null, bare: true };                          // (guns and knives stay off the table)
  M = { ...w, ch: s.ch, L0, look, S, hipW, hipL: hipW / S, l1: big ? 19 : 16, l2: big ? 17 : 15, sh: s.ch === 'HUNTER' ? 16.5 : big ? 15.5 : s.ch === 'COLTEN' ? 18 : 9.2, four: !!L0.fourArms, hand: w.hand || 7.6 }; looks.set(key, M); return M;
}
// two bones to a point (x forward, y down, from the shoulder), the elbow hanging: gives the pose's own two angles
const armIK = (x, y, l1, l2) => { let D = clamp(Math.hypot(x, y), 5, l1 + l2 - 0.3); const a = Math.atan2(x, y), u = Math.acos(clamp((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1)), v = Math.acos(clamp((l2 * l2 + D * D - l1 * l1) / (2 * l2 * D), -1, 1)); return [a - u, -(u + v)]; };
const seatX = (i, M) => SEAT[i].x + (i === 0 ? -1 : i === 4 ? 1 : 0) * (M.fat || 0);         // (a big belly needs its chair further out)
const place = (i, M) => { const p = SEAT[i], q = IK3.P([M ? seatX(i, M) : p.x, -T, p.z]); return { x: q.x, y: q.y + T * q.k, k: q.k }; };   // (stood on the screen so that whatever's at table height lines up with the table)
// a hand ON the felt: f = how far in front of their hips, h = how far off the cloth - in their own space, from the shoulder
function onFelt(i, M, th, lean, f, h, low) {
  const p = SEAT[i], q = place(i, M), w = IK3.P([seatX(i, M) + Math.cos(th) * f, -T - h, p.z + Math.sin(th) * f]), z = f / M.S * Math.sin(th), y = ((w.y - q.y) / (q.k * M.S) - z * D3.TILT) / (1 + z / D3.PERSP), up = low ? 0.58 : 1;
  return [f / M.S - Math.sin(lean) * TORSO * up, y + M.hipL + Math.cos(lean) * TORSO * up];
}
const KEYS = ['lean', 'turn', 'ax', 'ay', 'bx', 'by', 'cx', 'cy', 'dx', 'dy', 'wide', 'rise'];
// what they're up to right now: where everything wants to be
function goal(i, s, P, M, t) {
  const e = M.e, sd = i * 1.7 + 0.4, br = Math.sin(t * 1.9 + sd), sway = Math.sin(t * 0.62 + sd * 2.3), m = P.mood, mt = P.mt, G = { lean: 0.13 - M.back + br * 0.012 + sway * 0.028 * e, turn: sway * 0.06 * e + P.look, wide: 0, rise: br * 0.35 };
  let hA = [31, 3.6], hB = [29, 3.6], airA = null, airB = null, airC = null, airD = null;
  hA[0] += Math.sin(t * 0.5 + sd) * 1.8 * e; hB[0] += Math.sin(t * 0.43 + sd * 1.9) * 1.8 * e;
  const F = P.fid, fu = F ? F.t / F.d : 0, fk = F ? Math.sin(Math.min(1, fu) * Math.PI) : 0;
  if (M.four && (m === 'idle' || m === 'think' || m === 'tense')) { airA = [14.5, 11 + br * 0.7]; airB = [13, 15.5 + br * 0.7]; }   // (four arms: the top pair folded, the bottom pair on the table)
  if (m === 'idle' || m === 'think') {                                        // little things they do while they wait
    if (F && F.k === 'drum') hB[1] += Math.max(0, Math.sin(t * 17)) * 2.4 * fk;
    if (F && F.k === 'peek') { G.lean += 0.17 * fk; hA[0] += 5 * fk; hA[1] += 2.5 * fk; hB[0] += 3 * fk; }
    if (F && F.k === 'roll') { G.lean -= 0.14 * fk; G.turn += Math.sin(fu * PI2) * 0.16; hA[0] -= 4 * fk; }
    if (F && F.k === 'stretch') { G.lean -= 0.2 * fk; hB[0] -= 5 * fk; if (fk > 0.25) { airA = [15, 7 + 2.5 * Math.sin(t * 7)]; } }
    if (F && F.k === 'chips') { hA[1] += 3 + 3.5 * Math.abs(Math.sin(t * 6)) * fk; hA[0] += 3 * fk; }
  }
  if (m === 'think') {                                                        // THEIR TURN: in over the table, one hand busy
        G.lean += 0.1 + 0.03 * Math.sin(t * 2.6); hB[1] += Math.max(0, Math.sin(t * 11 + sd)) * 2 * e; const w = Math.sin(t * 3.1);
    if (M.think === 'chin') airA = [15.5 + w * 0.6, 4.4 + w * 0.8]; else if (M.think === 'beard') airA = [19 + w, 11 + 5 * Math.sin(t * 2.2)]; else if (M.think === 'fist') { hA[1] += 5 * Math.max(0, Math.sin(t * 5)); hA[0] += 4; } else hA[1] += 1.5 * Math.max(0, w);
  } else if (m === 'folded') {                                                // out of this one: sat back, arms in
    G.lean = -0.12 - M.back * 0.5 + br * 0.018 + sway * 0.02; G.turn += sway * 0.05; airA = [12.5, 16 + br * 0.6]; airB = [11, 19 + br * 0.6]; if (i % 2 && !M.four) { airB = null; hB = [22, 3.6]; } airC = airD = null;
  } else if (m === 'win') {                                                   // up go the fists, then in come the chips
    const k = mt < 1.7 ? 1 : 0, hop = Math.abs(Math.sin(mt * 7.5)); if (k) { G.lean = -0.06 + 0.05 * Math.sin(mt * 7.5); G.rise = 2.4 * hop * e; G.wide = 0.75; airA = [11, -21 - 5 * hop]; airB = [11, -18 - 5 * Math.abs(Math.sin(mt * 7.5 + 0.7))]; if (i === 0 || i === 4) { G.wide = 0.3; airA = [26, -2 - 8 * hop]; airB = [13, -21 - 5 * hop]; }   // (side on to us: the near fist goes up in FRONT of them, clear of their face)
      if (e < 0.5) { G.wide = 0; G.rise = 0; airA = [14, -4 + 2 * hop]; airB = null; } G.turn += 0.1 * Math.sin(mt * 5); if (M.four) { airC = [20, -2 - 5 * hop]; airD = [20, -2 - 5 * hop]; } }
    else { const p = Math.max(0, Math.sin((mt - 1.7) * 3.2)); G.lean = 0.12 + 0.2 * p; hA = [27 + 16 * p, 5]; hB = [26 + 15 * p, 5]; }
  } else if (m === 'lose') {                                                  // head down, slowly shaking it
    G.lean = 0.4 + 0.02 * br; G.turn += 0.13 * Math.sin(mt * 4.2) * Math.max(0.25, 1 - mt / 3); airA = [17, 5.5 + br]; hB = [30, 3.6 + (mt < 0.9 ? 7 * Math.abs(Math.sin(mt * 9)) : 0)];
  } else if (m === 'bust' || m === 'gone') { G.lean = 1.02 + 0.03 * Math.sin(t * 1.6); hA = [40, 4]; hB = [38, 4]; G.turn = 0; }   // face down on the felt
  else if (m === 'tense') { G.lean += 0.13 + 0.02 * Math.sin(t * 3); hA[1] += Math.max(0, Math.sin(t * 9 + sd)) * 1.6; }     // all in, watching the cards come
  const g = P.ges; if (g) {                                                   // what they just did
    const u = clamp(g.t / g.d, 0, 1), b = Math.sin(u * Math.PI); G.wide *= 1 - b;
    if (g.k === 'knock') { airA = null; hA = [32, 3.2 + 8 * Math.abs(Math.sin(u * PI2))]; }
    if (g.k === 'push') { airA = null; G.lean += 0.17 * b; hA = [31 + 17 * b, 4 + 1.5 * b]; }
    if (g.k === 'shove') { const w = u < 0.3 ? -u / 0.3 : lerp(-1, 1, iEase.out((u - 0.3) / 0.7)) * (u > 0.85 ? 1 - (u - 0.85) / 0.3 : 1); airA = airB = null; G.lean += 0.05 + 0.24 * Math.max(0, w); hA = [31 + 17 * w, 5]; hB = [30 + 17 * w, 5]; airC = airD = null; }
    if (g.k === 'toss') { airA = null; const w = u < 0.35 ? -0.5 * u / 0.35 : iEase.out((u - 0.35) / 0.65) * 1.4 - 0.5; G.lean = lerp(G.lean, 0.16, 1 - u); hA = [31 + 16 * w, 5 + 9 * b]; }
  }
  const th = facing(i, M), st = (o, k1, k2, h, air, low) => { const v = air || onFelt(i, M, th, G.lean, h[0], h[1], low); o[k1] = v[0]; o[k2] = v[1]; };
  st(G, 'ax', 'ay', hA, airA); st(G, 'bx', 'by', hB, airB); if (M.four) { st(G, 'cx', 'cy', [hA[0] * 0.5 + 19, 3.8], airC, 1); st(G, 'dx', 'dy', [hB[0] * 0.5 + 18, 3.8], airD, 1); } else G.cx = G.cy = G.dx = G.dy = 0;
  return G;
}
function poseOf(M, q, far) {                                                      // hips on the chair, thighs flat, feet down: one a little forward, one tucked back
  const t1 = 1.5, h = M.hipL + q.rise * 0.5, drop = clamp(h - Math.cos(t1) * LEG_UP - 3.2, 2, LEG_LOW - 0.2), a = Math.acos(drop / LEG_LOW), o = { lean: q.lean, bob: (h - (LEG_UP + LEG_LOW - 1)) / LEG_SCALE, legA: [t1, t1 - a * 0.9], legB: [t1 - 0.03, t1 + a], armA: armIK(q.ax, q.ay, M.l1, M.l2), armB: armIK(q.bx, q.by, M.l1, M.l2) };
  if (far) o.legA = o.legB = [-0.3, 0.4];                                  // (behind the table nobody sees their legs: kept well back, so nothing of them shows between their hands)
  if (q.wide > 0.02) o.wide = q.wide; if (M.four) { o.armC = armIK(q.cx, q.cy, 18, 16); o.armD = armIK(q.dx, q.dy, 18, 16); } return pose(o);
}

// ---- keeping up with the game: who's doing what, and what just happened ----
const FID = ['drum', 'peek', 'roll', 'stretch', 'chips', 'peek'];
function fresh(R) {
  return { run: R, T: 20 + Math.random() * 40, last: performance.now(), hand: R.hand, dealT: 9, board: R.board.length, boardT: 9, boardN: 0, stage: R.stage, showT: 9, fly: [], bets: R.seats.map(s => s.bet),
    seats: R.seats.map((s, i) => ({ mood: s.out ? 'gone' : 'idle', mt: 9, q: null, th: SEAT[i].th, look: 0, last: s.last, fid: null, next: 1.5 + Math.random() * 5, ges: null, at: -9, cv: null, a: s.out ? 0 : 1, show: 0 })) };
}
const spot = (a, h = 0) => [a[0], -T - h, a[1]];
function follow(R, dt) {
  const V = PK3.V, S = R.seats; V.T += dt; V.dealT += dt; V.boardT += dt; V.showT += dt;
  if (V.hand !== R.hand) { V.hand = R.hand; V.dealT = 0; V.board = 0; V.boardN = 0; V.fly.length = 0; V.bets = S.map(() => 0); for (const P of V.seats) P.show = 0; }
  if (V.board !== R.board.length) { V.boardN = Math.min(V.board, R.board.length); V.board = R.board.length; V.boardT = 0; }
  if (V.stage !== R.stage) { V.stage = R.stage; if (R.stage === 'show') { V.showT = 0; const w = R.result ? R.result.winners : []; w.forEach((k, j) => { for (let n = 0; n < 3; n++) V.fly.push({ a: spot(POT), b: spot(SEAT[k].stack), t: -0.55 - n * 0.09 - j * 0.1, d: 0.55, amt: Math.max(100, S[k].won / 3) }); }); if (w.length) S.forEach((s, i) => { if (s.bet > 0) V.fly.push({ a: spot(SEAT[i].bet), b: spot(SEAT[w[0]].stack), t: -0.5 - 0.05 * i, d: 0.5, amt: s.bet, still: true }); }); } }
  S.forEach((s, i) => {                                                       // the chips they'd put in, swept into the middle at the end of a street
    if (V.bets[i] > 0 && s.bet < V.bets[i]) { V.fly.push({ a: spot(SEAT[i].bet), b: spot(POT), t: -0.03 * i, d: 0.4, amt: V.bets[i] }); }
    if (s.bet > V.bets[i]) V.fly.push({ a: spot(SEAT[i].stack), b: spot(SEAT[i].bet), t: -0.18, d: 0.3, amt: s.bet - V.bets[i], bet: i }); V.bets[i] = s.bet; });
  for (const f of V.fly) f.t += dt; V.fly = V.fly.filter(f => f.t < f.d);
  const acting = R.stage === 'bet' ? R.toAct : R.stage === 'show' && R.result ? R.result.winners[0] : -1;
  S.forEach((s, i) => {
    const P = V.seats[i], M = body(s), show = R.stage === 'show' && R.result; let m = 'idle';
    if (s.out) m = P.mood === 'gone' || P.mood === 'bust' && P.mt > 2.7 ? 'gone' : 'bust'; else if (show && R.result.winners.includes(i)) m = 'win'; else if (s.folded) m = 'folded'; else if (show) m = 'lose'; else if (R.stage === 'bet' && R.toAct === i) m = 'think'; else if (s.allIn) m = 'tense';
    P.mt += dt; if (m !== P.mood) { P.mood = m; P.mt = 0; P.fid = null; }
    if (s.last && s.last !== P.last) { const x = s.last.text, k = x === 'FOLD' ? 'toss' : x === 'CHECK' ? 'knock' : /^ALL IN/.test(x) ? 'shove' : 'push'; P.ges = { k, t: 0, d: k === 'shove' ? 1.15 : k === 'knock' ? 0.55 : 0.75 }; } P.last = s.last;
    if (P.ges && (P.ges.t += dt) > P.ges.d) P.ges = null;
    if (P.fid) { if ((P.fid.t += dt) > P.fid.d) { P.fid = null; P.next = (2.5 + Math.random() * 6) / M.e; } } else if ((P.next -= dt) <= 0) P.fid = { k: FID[Math.floor(Math.random() * FID.length)], t: 0, d: 1.2 + Math.random() * 1.4 };
    let look = 0; if (acting >= 0 && acting !== i && m !== 'bust') { const a = SEAT[acting], b = SEAT[i]; look = clamp(d3Wrap(Math.atan2(a.z - b.z, a.x - b.x) - b.th) * 0.3, -0.26, 0.26); } P.look += (look - P.look) * (1 - Math.exp(-dt * 3.5));   // (they turn to whoever it's on)
    P.a = clamp(P.a + (m === 'gone' ? -dt / 0.6 : dt / 0.4), 0, 1); const sh = show && s.cards.length && !s.you ? 1 : 0; P.show += clamp(sh - P.show, -dt * 5, dt * 3.2);
    const G = goal(i, s, P, M, V.T), k = 1 - Math.exp(-dt * (P.ges ? 22 : m === 'win' ? 15 : 8.5)); if (!P.q) P.q = G; else for (const n of KEYS) P.q[n] += (G[n] - P.q[n]) * k;
  });
}
// ---- drawing one of them into their own picture ----
const BOX = [-78, -112, 78, 14];                                              // (how much room each one needs, round their feet, in fighter units)
function paint(i, s, now) {
  const P = PK3.V.seats[i], M = body(s), q = place(i, M), z = q.k, th = facing(i, M) + P.q.turn, pz = poseOf(M, P.q, i > 0 && i < 4), w = Math.ceil((BOX[2] - BOX[0]) * z * RS), h = Math.ceil((BOX[3] - BOX[1]) * z * RS), c0 = ctx, t0 = time; P.at = now;
  if (!P.cv) P.cv = document.createElement('canvas'); if (P.cv.width !== w || P.cv.height !== h) { P.cv.width = w; P.cv.height = h; } const c = P.cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.clearRect(0, 0, w, h); c.setTransform(z * RS, 0, 0, z * RS, -BOX[0] * z * RS, -BOX[1] * z * RS);
  ctx = c; time = PK3.V.T; try { IK3.flat(s.ch, 0, 0, 1, th, pz, { look: M.look, still: true, sty: 0, air: true, noScythe: true }); } finally { ctx = c0; time = t0; D3.pend = null; }
  P.dim = lerp(P.dim || 0, s.folded || s.out ? 0.5 : 0, 0.18); if (P.dim > 0.02) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = `rgba(14,6,16,${P.dim})`; c.fillRect(0, 0, w, h); c.restore(); }   // (sat this hand out: in the shade)
  // where their arms and head are on the screen: what's over the table, and so is drawn on top of it
  const ct = Math.cos(th), sn = Math.sin(th), L = P.q.lean, sx = Math.sin(L) * TORSO, sy = -(M.hipL + P.q.rise * 0.5) - Math.cos(L) * TORSO, S = M.S * z, at = (x, y, zz) => { const Z = x * sn + zz * ct, e = 1 + Z / D3.PERSP; return [q.x + (x * ct - zz * sn) * e * S, q.y + (y * e + Z * D3.TILT) * S]; };
  const arm = ([t, b], sd, x0, y0, z0, l1, l2) => { const a = t - b, cw = Math.cos(pz.wide || 0), sw = Math.sin(pz.wide || 0), ex = x0 + Math.sin(t) * l1 * cw, ey = y0 + Math.cos(t) * l1, ez = sd * (z0 + 3.5 + Math.abs(Math.sin(t)) * l1 * sw); return [at(ex, ey, ez), at(ex + Math.sin(a) * l2 * cw, ey + Math.cos(a) * l2, ez - sd * (sw ? 0 : 3))]; };
  P.arms = [arm(pz.armA, 1, sx, sy, M.sh, M.l1, M.l2)]; if (M.ch !== 'LANCE') P.arms.push(arm(pz.armB, -1, sx, sy, M.sh, M.l1, M.l2)); if (M.four) { const lx = sx * 0.58, ly = lerp(sy, -M.hipL, 0.42); P.arms.push(arm(pz.armC, 1, lx, ly, 12.5, 18, 16), arm(pz.armD, -1, lx, ly, 12.5, 18, 16)); }
  P.head = at(sx + Math.sin(L) * NECK, sy - NECK, 0); P.r = 12 * S; P.x = q.x + BOX[0] * z; P.y = q.y + BOX[1] * z; P.S = S;
  const p = SEAT[i], d = p.th > 0.9 && p.th < 2.3 ? -(B) - p.z + 1 : 0; P.line = IK3.P([p.x, -T - (d ? 3 : 9), p.z + d]).y;             // (the edge of the table in front of them)
}
const stamp = P => { ctx.globalAlpha = P.a; ctx.drawImage(P.cv, P.x, P.y, P.cv.width / RS, P.cv.height / RS); ctx.globalAlpha = 1; };
function overTable(P, M, i) {
  const wd = P.cv.width / RS, x0 = i === 4 ? P.head[0] - 14 * P.S : P.x - 5, x1 = i === 0 ? P.head[0] + 14 * P.S : P.x + wd + 5;   // (at the ends of the table: not past them on the table's side, or FLAME KING's glow is cut off square across it)
  ctx.save(); ctx.beginPath(); ctx.rect(x0, P.y - 5, x1 - x0, Math.max(1, P.line - P.y + 5));
  const o = (x, y, r) => { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, PI2); }; for (const [e, h] of P.arms) for (let k = 0; k <= 5; k++) o(lerp(e[0], h[0], k / 5), lerp(e[1], h[1], k / 5), M.hand * P.S * (k > 3 ? 1.02 : 0.86)); o(P.head[0], P.head[1], P.r * 1.5); ctx.clip(); stamp(P); ctx.restore();
}

// ---------------- CARDS AND CHIPS ----------------
const pics = new Map();
const cardPic = (c, up, hl) => { const key = up ? c : 'b', q = hl ? key + '!' : key; let p = pics.get(q); if (p) return p; p = document.createElement('canvas'); p.width = 240; p.height = 312; const c0 = ctx; ctx = p.getContext('2d'); ctx.scale(2.4, 2.4); try { pkCard(50, 65, 72, 102, c, up, hl); } finally { ctx = c0; } pics.set(q, p); return p; };   // (72 x 102, in a 100 x 130 picture: room for its glow)
// a card on the felt at a (x, z): w wide on the screen, tip = 0 lying flat .. 1 stood right up facing us, flip = 1 face up .. 0 face down, rot = turned on the table
function card(a, h, w, tip, c, flip = 1, hl = false, rot = 0, alpha = 1) {
  const q = IK3.P(spot(a, h)), k = w / 72, sq = lerp(TILT, 1, tip), fx = Math.abs(flip * 2 - 1), up = flip > 0.5, cr = Math.cos(rot), sr = Math.sin(rot); if (fx < 0.03) return;
  ctx.save(); ctx.globalAlpha *= alpha; { const g = IK3.P(spot(a)); ctx.fillStyle = 'rgba(4,20,10,0.35)'; ctx.beginPath(); ctx.ellipse(g.x + 3, g.y + (tip ? w * 0.62 * sq : 3) + 2, w * 0.56 * fx, w * (tip ? 0.12 : 0.5 * sq), 0, 0, PI2); ctx.fill(); }
  ctx.translate(q.x, q.y); ctx.transform(cr * k, sr * k * sq, -sr * k, cr * k * sq, 0, 0); ctx.scale(fx, 1); ctx.drawImage(cardPic(c, up, hl), -50, -65, 100, 130); ctx.restore();
}
const DEN = [[25000, '#8a3fd0'], [5000, '#22222a'], [1000, '#e2a92a'], [500, '#2f6fd6'], [100, '#d23a3a']], chipPics = new Map();
const chipPic = col => { let p = chipPics.get(col); if (p) return p; p = document.createElement('canvas'); p.width = 96; p.height = 84; const c = p.getContext('2d'), rx = 44, ry = rx * TILT, y = 30, d = 15; c.lineWidth = 3; c.strokeStyle = '#120a0c';
  c.fillStyle = shade(col, 0.66); c.beginPath(); c.ellipse(48, y + d, rx, ry, 0, 0, Math.PI); c.lineTo(48 - rx, y); c.ellipse(48, y, rx, ry, 0, Math.PI, 0, true); c.closePath(); c.fill(); c.stroke(); c.save(); c.clip(); c.fillStyle = '#efe6d8'; for (const x of [-34, -4, 26]) c.fillRect(48 + x, y, 11, d + ry + 4); c.restore();
  c.fillStyle = col; c.beginPath(); c.ellipse(48, y, rx, ry, 0, 0, PI2); c.fill(); c.save(); c.clip(); c.translate(48, y); c.scale(1, TILT); c.fillStyle = '#fff6e6'; for (let i = 0; i < 6; i++) { c.rotate(PI2 / 6); c.fillRect(rx * 0.7, -6, rx * 0.34, 12); } c.restore(); c.beginPath(); c.ellipse(48, y, rx, ry, 0, 0, PI2); c.stroke(); c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.ellipse(48, y, rx * 0.6, ry * 0.6, 0, 0, PI2); c.stroke(); chipPics.set(col, p); return p; };
const pilesOf = amt => { const out = []; let r = Math.max(0, amt); for (let i = 0; i < DEN.length; i++) { const [v, col] = DEN[i]; let n = Math.floor(r / v); if (i < DEN.length - 1 && n > 1) n--; r -= n * v; if (i === DEN.length - 1 && !out.length && !n && amt > 0) n = 1; n = Math.min(n, 16); while (n > 0) { out.push([col, Math.min(8, n)]); n -= 8; } } return out.slice(0, 6); };
const SPOTS = [[0, 0], [11.5, 1.5], [5.5, 9], [-6, 8.5], [-11.5, 0.5], [0.5, -9]];
function chips(p, amt, sz = 1) {                                              // p = where in the world
  if (amt <= 0) return; const L = pilesOf(amt).map((q, i) => [q, SPOTS[i]]).sort((a, b) => a[1][1] - b[1][1]);
  for (const [[col, n], [dx, dz]] of L) { const q = IK3.P([p[0] + dx * sz, p[1], p[2] + dz * sz]), w = 11.4 * q.k * sz, h = w * 84 / 96, up = w * 0.135, P = chipPic(col); if (p[1] > -T - 1) { ctx.fillStyle = 'rgba(4,20,10,0.35)'; ctx.beginPath(); ctx.ellipse(q.x + 3, q.y + 2, w * 0.52, w * 0.32, 0, 0, PI2); ctx.fill(); } for (let k = 0; k < n; k++) ctx.drawImage(P, q.x - w / 2, q.y - w * 0.46 - k * up, w, h); }
}
const tag = (str, x, y, size, col, bg = 'rgba(10,6,10,0.72)') => { ctx.font = `${size}px ${CG_FONT}`; const w = ctx.measureText(str).width + size * 1.1; ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * 0.95, w, size * 1.36, size * 0.5); ctx.fill(); chText(str, x, y + size * 0.12, size, col, 'center'); };

function onTheFelt(R) {
  const V = PK3.V, S = R.seats, show = R.stage === 'show' && R.result, moving = V.fly.reduce((o, f) => { if (f.bet !== undefined) o[f.bet] = (o[f.bet] || 0) + f.amt; return o; }, {}), from = SEAT[R.dealer].btn, put = (t0, a, w, tip, c, flip, hl, rot, al) => {   // a card on its way from whoever's dealing
    const u = clamp((V.dealT - t0) / 0.26, 0, 1); if (V.dealT < t0) return; const e = iEase.out(u); card(mix([...from, 0], [...a, 0], e).slice(0, 2), 14 * Math.sin(u * Math.PI) + (tip ? 1 : 0.4), lerp(w * 0.7, w, e), tip * e, c, flip, hl, rot + (1 - e) * 5, al); };
  const live = S.map((s, i) => i).filter(i => S[i].cards.length), turnOf = (i, k) => { let n = 0; for (let j = 1; j <= S.length; j++) { const z = (R.dealer + j) % S.length; if (z === i) break; if (S[z].cards.length) n++; } return 0.08 + (n + k * live.length) * 0.075; };
  // everyone's own chips
  S.forEach((s, i) => { if (s.out) return; let a = s.chips; if (show && s.won && V.showT < 1.1) a -= s.won; a -= 0; chips(spot(SEAT[i].stack), a); });
  // the pot, and the five in the middle
  const out = S.reduce((t, s) => t + s.bet, 0), pot = pkPot(R), pile = pot - out; if (R.stage === 'show' ? V.showT < 0.6 && V.potWas : pile > 0) chips(spot([POT[0] - 46, POT[1] + 3]), R.stage === 'show' ? V.potWas : pile); if (R.stage !== 'show') V.potWas = pot;
  if (pot > 0 && R.stage !== 'show') { const q = IK3.P(spot([0, -36])); tag('POT ' + pkMoney(pot), q.x, q.y, 21, '#ffe9a8'); }
  for (let k = 0; k < 5; k++) { const a = [-62 + k * 31, 3]; if (k < R.board.length) { const n = k - V.boardN, u = n < 0 ? 1 : clamp((V.boardT - n * 0.14) / 0.34, 0, 1); if (u <= 0) continue; const e = iEase.out(u); card([lerp(from[0], a[0], e), lerp(from[1], a[1], e)], 1 + 16 * Math.sin(u * Math.PI), 70, 0.72, R.board[k], clamp((u - 0.35) / 0.65, 0, 1)); }
    else { const q = IK3.P(spot(a)); ctx.strokeStyle = 'rgba(255,240,190,0.28)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(q.x - 34, q.y - 42, 68, 84, 8); ctx.stroke(); } }
  // their cards: face down in front of them, and stood up to be read when the hand ends (folded ones dimmed)
  S.forEach((s, i) => {
    const P = V.seats[i], Z = SEAT[i]; if (!s.cards.length || s.you || s.out) return; const win = show && R.result.winners.includes(i), rev = show ? P.show : 0; if (s.folded && !show) return;
    const near = i === 4, w = lerp(near ? 42 : 36, near ? 56 : 50, rev), gap = lerp(near ? 15 : 13.5, near ? 21.5 : 21.5, rev), rot = i === 4 ? 0.12 : i === 1 ? 0.1 : i === 3 ? -0.1 : 0; for (let k = 0; k < 2; k++) put(turnOf(i, k), [Z.cards[0] + (k - 0.5) * gap, Z.cards[1] + k * 0.6], w, 0.85 * rev, s.cards[k], rev, win && rev > 0.6, rot * (1 - rev), s.folded ? 0.62 : 1);
  });
  // what they've bet, the dealer's button
  S.forEach((s, i) => { const Z = SEAT[i], b = s.bet - (moving[i] || 0); if (s.bet > 0 && R.stage !== 'show') { if (b > 0) chips(spot(Z.bet), b); const q = IK3.P(spot([Z.bet[0], Z.bet[1] + 15])); chText(pkMoney(s.bet), q.x, q.y + 12, 17, '#ffffff', 'center'); }
    if (R.dealer === i) { const q = IK3.P(spot(Z.btn, 1.5)), r = 6 * q.k, y = q.y; ctx.fillStyle = 'rgba(4,20,10,0.4)'; ctx.beginPath(); ctx.ellipse(q.x + 3, y + 7, r, r * TILT, 0, 0, PI2); ctx.fill(); ctx.fillStyle = '#b9b2a0'; ctx.beginPath(); ctx.ellipse(q.x, y + 4, r, r * TILT, 0, 0, PI2); ctx.fill(); ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.ellipse(q.x, y, r, r * TILT, 0, 0, PI2); ctx.fill(); ctx.strokeStyle = '#2a2020'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.save(); ctx.translate(q.x, y); ctx.scale(1, 0.72); chText('D', 0, 6, 17, '#111', 'center', false); ctx.restore(); } });
  for (const f of V.fly) if (f.t >= 0 || f.still) { const u = clamp(f.t / f.d, 0, 1), e = iEase.io(u), p = mix(f.a, f.b, e); p[1] -= 12 * Math.sin(u * Math.PI) + 1.5; chips(p, f.amt); }
  // YOUR cards, big, at the open side of the table
  const me = S[0]; if (me.cards.length && !me.out) {
    const win = show && R.result.winners.includes(0) && R.result.show, b = pkBest(me.cards.concat(R.board)); for (let k = 0; k < 2; k++) { const u = clamp((V.dealT - turnOf(0, k)) / 0.34, 0, 1); if (u <= 0) continue; const e = iEase.out(u), a = [(k - 0.5) * 31, 73]; card([lerp(from[0], a[0], e), lerp(from[1], a[1], e)], 3 + 12 * Math.sin(u * Math.PI), 84, 0.9, me.cards[k], clamp((u - 0.35) / 0.65, 0, 1), win, (k - 0.5) * 0.09, me.folded ? 0.55 : 1); }
    if (V.dealT > 0.9) { const q = IK3.P(spot([39, 74])), str = me.folded ? 'FOLDED' : b >= 0 ? pkHandName(b) : ''; if (str) { ctx.font = `19px ${CG_FONT}`; tag(str, q.x + 10 + ctx.measureText(str).width / 2, q.y + 8, 19, me.folded ? '#ff8a8a' : '#ffe9a8'); } }
  }
}

// ---------------- NAMES, AND WHAT THEY SAY ----------------
function wrap(str, max) { const L = ['']; for (const w of str.split(' ')) { const n = L[L.length - 1]; if (n && ctx.measureText(n + ' ' + w).width > max) L.push(w); else L[L.length - 1] = n ? n + ' ' + w : w; } return L; }
const HEAD = i => { const p = SEAT[i], q = place(i); return { x: q.x + Math.cos(p.th) * 9 * q.k, y: q.y - 77 * q.k, k: q.k }; };   // (where a name goes: it doesn't move about with them)
function names(R) {
  const V = PK3.V, S = R.seats, show = R.stage === 'show' && R.result;
  S.forEach((s, i) => {
    const h = HEAD(i), M = body(s), turn = R.stage === 'bet' && R.toAct === i, win = show && R.result.winners.includes(i), w = 148, x = h.x, y = h.y - 62 - (M.tall || 0) * h.k, nm = s.you ? 'YOU' : charName(s.ch);
    ctx.save(); if (s.out) ctx.globalAlpha = 0.6; if (turn || win) { ctx.shadowColor = win ? '#9ef08a' : '#ffd23f'; ctx.shadowBlur = 16 + 8 * Math.sin(menuTime * 6); } ctx.fillStyle = 'rgba(12,7,11,0.86)'; ctx.beginPath(); ctx.roundRect(x - w / 2, y, w, 44, 9); ctx.fill(); ctx.shadowBlur = 0; ctx.lineWidth = turn || win ? 3 : 1.5; ctx.strokeStyle = win ? '#9ef08a' : turn ? '#ffd23f' : s.you ? 'rgba(255,210,63,0.7)' : 'rgba(255,255,255,0.22)'; ctx.stroke(); ctx.restore();
    chText(nm, x, y + 18, nm.length > 10 ? 14 : 17, s.out ? '#8a8086' : s.you ? '#ffd23f' : '#ffffff', 'center'); chText(s.out ? 'OUT' : pkMoney(s.chips), x, y + 38, 17, s.out ? '#ff5050' : '#9ef08a', 'center');
    if (show && s.cards.length && !s.you && !s.out && V.seats[i].show > 0.6) { const b = s.best >= 0 ? s.best : pkBest(s.cards.concat(R.board)), q = IK3.P(spot(SEAT[i].cards)), str = s.folded ? 'FOLDED' : b >= 0 ? pkHandName(b) : ''; if (str) tag(str, q.x, q.y + (i === 4 ? 50 : 34), 13, s.folded ? '#ff8a8a' : win ? '#9ef08a' : '#ffffff'); }
    if (s.last) { ctx.globalAlpha = Math.min(1, s.last.t * 2); tag(s.last.text, x, y - 12, 16, '#ffd23f', s.last.text === 'FOLD' ? 'rgba(110,22,22,0.94)' : 'rgba(20,20,20,0.92)'); ctx.globalAlpha = 1; }
  });
  S.forEach((s, i) => { if (!s.say) return;                                   // (on top of everything: beside their head, never over a face)
    const h = HEAD(i), left = i === 1 || i === 4; ctx.globalAlpha = Math.min(1, s.say.t * 2); ctx.font = `16px ${CG_FONT}`; const L = wrap(s.say.text, i === 2 ? 112 : 150), bw = Math.max(...L.map(l => ctx.measureText(l).width)) + 24, bh = L.length * 19 + 13, o = h.k * 21, bx = left ? h.x - o - bw : h.x + o, by = h.y + 6 * h.k, my = by + Math.min(bh - 10, 18);
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#1b1014'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 12); ctx.stroke(); ctx.fill(); ctx.beginPath(); const ex = left ? bx + bw - 1 : bx + 1, s1 = left ? 1 : -1; ctx.moveTo(ex, my - 7); ctx.lineTo(ex + s1 * 12, my + 3); ctx.lineTo(ex, my + 8); ctx.fill(); ctx.textAlign = 'center'; ctx.fillStyle = '#1b1b1b'; L.forEach((l, k) => ctx.fillText(l, bx + bw / 2, by + 22 + k * 19)); ctx.globalAlpha = 1; });
}

// ---------------- THE TABLE ----------------
const flat0 = drawPkTable; drawPkTable = function () {
  if (PK3.dead || !IK3.ok()) return flat0(); const R = poker.run, c0 = ctx, C0b = IK3.C;
  try {
    const now = performance.now(); if (!PK3.V || PK3.V.run !== R) PK3.V = fresh(R); const V = PK3.V, dt = Math.min(0.05, (now - V.last) / 1000); V.last = now; cam(); if (!poker.quit) follow(R, dt); scenery(R); cam();
    const Q = iFull(), S = R.seats; ctx.drawImage(PK3.bg, Q.x, Q.y, Q.w, Q.h);
    // the people: whoever's been waiting longest is redrawn first, a few a frame
    const hz = lowQuality() ? 20 : 30, L = S.map((s, i) => i).filter(i => V.seats[i].a > 0).sort((a, b) => V.seats[a].at - V.seats[b].at); let left = lowQuality() ? 2 : 3; for (const i of L) { const P = V.seats[i]; if (!P.cv || P.scale !== RS || !P.arms || (left > 0 && now - P.at > 1000 / hz - 4)) { left--; paint(i, S[i], now); P.scale = RS; } }
    const show = R.stage === 'show' && R.result, here = ORDER.filter(i => V.seats[i].a > 0);
    for (const i of ORDER) { const turn = R.stage === 'bet' && R.toAct === i, win = show && R.result.winners.includes(i); if ((turn || win) && V.seats[i].a > 0) { const P = V.seats[i]; FX3.glow(P.head[0], P.head[1] + 40, 130, 150, win ? '#7fe06a' : '#ffc23a', 0.5 + 0.12 * Math.sin(menuTime * 5)); } }
    for (const i of here) stamp(V.seats[i]);
    ctx.drawImage(PK3.top, Q.x, Q.y, Q.w, Q.h);
    for (const i of here) { const P = V.seats[i]; ctx.fillStyle = 'rgba(4,18,10,0.3)'; for (const [, h] of P.arms) { ctx.beginPath(); ctx.ellipse(h[0], h[1] + 5 * P.S, 6.5 * P.S, 3.4 * P.S, 0, 0, PI2); if (h[1] > P.line - 6 * P.S) ctx.fill(); } }
    for (const i of here) overTable(V.seats[i], body(S[i]), i);
    onTheFelt(R); names(R); drawPkHud(R, 46); const c = performance.now() - now; PK3.cost = lerp(PK3.cost, c, 0.05); PK3.n++;
  } catch (e) { console.warn('poker 3D', e); PK3.dead = true; ctx = c0; flat0(); } finally { IK3.C = C0b; }
};
}
