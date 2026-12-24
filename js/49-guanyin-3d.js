'use strict';
// ---------------- COLBALIAS'S 100-TYPE GUANYIN BODHISATTVA, IN 3D ----------------
// The golden statue behind him (Netero's): a huge round headdress with flames and an emblem on it over a calm, sleeping face, hands pressed
// together in prayer, a second pair clasped below, long robes - and jointed, bone-like arms fanned out all the way round.
// Drawing only: when each palm is thrown, where it lands and the beam are all still worked out in 02-moves.js.
{
const { add, sub, mul, crs, nrm, mix, smo, grid, ball, tube, PI2 } = R3.kit, kept = new Map();
const mesh = (key, make) => { let m = kept.get(key); if (!m) kept.set(key, m = R3.kit.mesh(key, make)); return m; };   // (his parts are kept for good: they're big, and made before he's needed)
const EYE = 440;                                                                                  // how high up we're looking at him from (things swell toward us round this height)
const GOLD = '#eab52f', LITE = '#ffd95e', DEEP = '#a8730f', LINE = '#3a2504', DARK = '#6b4406', BACK = '#c08c1e', M = { mode: 3 };

// ---- HIS PARTS (statue units: x = right, y = down from the floor, z = toward us) ----
const HD = [0, -592, 0], HR = [96, 66, 82];                                                       // the headdress: its middle, how big
const onDome = (az, el, k = 1.01) => [HD[0] + Math.sin(az) * Math.cos(el) * HR[0] * k, HD[1] - Math.sin(el) * HR[1] * k, HD[2] + Math.cos(az) * Math.cos(el) * HR[2] * k];
const BODY = () => mesh('gyBody', K => {
  const prof = [[-436, 17, 17], [-424, 34, 27], [-408, 62, 36], [-385, 66, 40], [-345, 57, 40], [-300, 48, 36], [-258, 44, 33], [-225, 52, 38], [-160, 70, 50], [-90, 86, 60], [-35, 100, 68], [0, 112, 76]], at = y => { let k = 0; while (k < prof.length - 2 && y > prof[k + 1][0]) k++; const a = prof[k], b = prof[k + 1], u = clamp((y - a[0]) / (b[0] - a[0]), 0, 1); return [lerp(a[1], b[1], u), lerp(a[2], b[2], u)]; };
  const fold = (a, y) => { const u = smo(-255, -40, y); return Math.sin(a * 13 + Math.sin(a * 3) * 1.6) * 0.075 * u; };
  grid(K, 104, 34, (i, r) => { const a = i / 104 * PI2, y = lerp(-436, 0, r / 34), [x, z] = at(y), k = 1 + fold(a, y); return [Math.cos(a) * x * k, y, Math.sin(a) * z * k]; }, (i, r) => fold(i / 104 * PI2, lerp(-436, 0, r / 34)) < -0.035 ? DEEP : GOLD, { wrap: true, ...M, ol: 0.9 });
  const front = (x, y, e = 2) => { const [rx, rz] = at(y); return [x, y, Math.sqrt(Math.max(0, 1 - (x / rx) * (x / rx))) * rz + e]; };
  for (const s of [-1, 1]) {
    tube(K, [front(s * 34, -424), front(s * 44, -390, 3), front(s * 20, -330, 4), front(-s * 14, -268, 4)], 7.5, LITE, { ...M, R: 16, C: 10, flat: 0.5, ref: [0, 0, 1] });   // the robe's collar, crossing over
    tube(K, [[s * 62, -410, 16], [s * 92, -350, 26], [s * 78, -270, 40], [s * 104, -170, 34], [s * 96, -70, 58], [s * 122, -6, 48]], u => 13 - 5 * u, GOLD, { ...M, R: 26, C: 10, flat: 0.35, ref: [0, 0, 1] });   // a long sleeve of cloth down each side
  }
  grid(K, 44, 4, (i, r) => { const a = i / 44 * PI2, b = r / 4 * Math.PI; const [x, z] = at(-258); return [Math.cos(a) * (x + 2 + 5 * Math.sin(b)), -270 + r * 6, Math.sin(a) * (z + 2 + 5 * Math.sin(b))]; }, LITE, { wrap: true, ...M });
  tube(K, [front(-9, -250, 9), front(-12, -190, 10), front(-7, -120, 12), front(-13, -45, 12)], 10, LITE, { ...M, R: 16, flat: 0.3, ref: [0, 0, 1] }); tube(K, [front(9, -250, 9), front(13, -200, 10), front(9, -140, 12), front(14, -80, 12)], 9, GOLD, { ...M, R: 16, flat: 0.3, ref: [0, 0, 1] });   // the sash's ends
  for (let i = 0; i <= 18; i++) { const a = Math.PI * i / 18, big = i === 9; ball(K, front(Math.cos(a) * 47, -418 + Math.sin(a) * 66, 5), big ? [10, 10, 9] : [6.4, 6.4, 6.4], big || i % 3 === 0 ? LITE : GOLD, { ...M, C: 12, R: 8, ol: 0.8 }); }   // prayer beads
});
const HEAD = () => mesh('gyHead', K => {
  const C = [0, -506, 4], S = [40, 58, 41], on = (x, y, e = 0) => [x, y, C[2] + S[2] * Math.sqrt(Math.max(0, 1 - (x / S[0]) ** 2 - ((y - C[1]) / S[1]) ** 2)) + e];
  ball(K, C, S, GOLD, { ...M, C: 36, R: 24, ol: 0.85 }); tube(K, [[0, -462, -2], [0, -424, -2]], 18, GOLD, { ...M, C: 16, R: 3, line: 1 });
  for (const s of [-1, 1]) {
    tube(K, [[s * 39, -535, 0], [s * 48, -520, 0], [s * 46, -490, 2], [s * 43, -462, 6]], u => 8 * (0.75 + 0.45 * Math.sin(u * 5)), GOLD, { ...M, R: 12, round: 1, flat: 0.55, ref: [0, 0, 1] });   // long earlobes
    const eye = [[7, -511], [15, -506.5], [24, -507], [32, -512]].map(([x, y]) => on(s * x, y, 1.2)), brow = [[4, -521], [13, -530], [24, -530], [34, -522]].map(([x, y]) => on(s * x, y, 1)), lid = [[7, -513], [15, -517], [24, -517], [31, -514]].map(([x, y]) => on(s * x, y, 0.6));
    tube(K, lid, 3.6, LITE, { ...M, ol: 0, R: 10, round: 1 }); tube(K, eye, u => 0.7 + 1.7 * Math.sin(Math.PI * (0.15 + 0.8 * u)), LINE, { ol: 0, R: 10, round: 1 }); tube(K, brow, u => 0.8 + 1.5 * Math.sin(Math.PI * (0.2 + 0.7 * u)), DARK, { ol: 0, R: 10, round: 1 });
    tube(K, [on(s * 19, -502, 0.6), on(s * 20, -492, 0.6), on(s * 19, -482, 0.6)], u => 1.6 * (1 - u) + 0.3, DARK, { ol: 0, R: 5, line: 1 });   // the line down from each eye
  }
  tube(K, [on(0, -526, 0), on(0, -510, 5), on(0, -497, 9), on(0, -488, 8)], u => 2.6 + 3 * u, GOLD, { ...M, R: 10, round: 1, ol: 0.3 }); tube(K, [on(-5, -485, 4), on(0, -484, 6), on(5, -485, 4)], 1.1, DARK, { ol: 0, R: 4, line: 1 }); ball(K, on(0, -534, 1), [4.4, 4.4, 3], LITE, { ...M, C: 12, R: 8, ol: 0.4 });
});
const LIPS = () => mesh('gyLips', K => { for (const [y, w, c] of [[-464.5, 2.6, LITE], [-459, 3, LITE], [-462, 1.1, LINE]]) tube(K, [[-13, y + (c === LINE ? -0.5 : 1.2), 33], [-5, y - 1, 38.5], [5, y - 1, 38.5], [13, y + (c === LINE ? -0.5 : 1.2), 33]], u => w * Math.sin(Math.PI * (0.12 + 0.76 * u)), c, { mode: c === LINE ? 0 : 3, ol: 0, R: 10, round: 1 }); });
const CROWN = () => mesh('gyCrown', K => {
  grid(K, 56, 22, (i, r) => { const az = i / 56 * PI2, u = r / 22, lift = 0.2 * Math.pow(Math.max(0, Math.cos(az)), 3), low = lerp(-0.5, -0.12, Math.max(0, Math.cos(az))) + lift, el = lerp(Math.PI / 2, low, u); return onDome(az, Math.min(1.555, el), 1); }, GOLD, { wrap: true, ...M, ol: 0.75, ctr: HD });   // the great round cap, its front edge arched up off his brow
  grid(K, 40, 6, (i, r) => { const az = i / 40 * PI2, u = r / 6, lift = 0.2 * Math.pow(Math.max(0, Math.cos(az)), 3), low = lerp(-0.5, -0.12, Math.max(0, Math.cos(az))) + lift, p = onDome(az, low, 0.985), q = [p[0] * 0.42, -556, p[2] * 0.42]; return mix(p, q, u); }, '#4a2f05', { wrap: true, ol: 0 });   // dark inside it
  tube(K, u => { const az = u * PI2, lift = 0.2 * Math.pow(Math.max(0, Math.cos(az)), 3); return onDome(az, lerp(-0.5, -0.12, Math.max(0, Math.cos(az))) + lift, 1.01); }, 6.5, LITE, { ...M, R: 60, C: 10, ref: [0, 1, 0], ol: 1 });   // its rim
  for (const s of [-1, 1]) for (const [a0, e0, h, w] of [[0.5, 0.2, 0.55, 7], [0.78, 0.14, 0.72, 9], [1.08, 0.08, 0.62, 9], [1.38, 0.04, 0.78, 10], [1.72, 0.02, 0.6, 9]]) {   // tongues of flame licking up each side
    const P = k => u => onDome(s * (a0 + 0.1 * Math.sin(u * 4.6 + a0 * 3)), e0 + h * k * u, 1.0); tube(K, P(1), u => w * Math.pow(1 - u, 0.8) * (0.8 + 0.5 * Math.sin(Math.PI * Math.min(1, u * 1.6))) + 0.2, DARK, { R: 16, C: 8, flat: 0.34, ref: [0, 0, 1], ol: 0 }); tube(K, P(0.72), u => w * 0.52 * Math.pow(1 - u, 0.8) + 0.1, LITE, { ...M, R: 12, C: 8, flat: 0.75, ref: [0, 0, 1], ol: 0 });
  }
  const E = onDome(0, 0.62, 1.03), n = nrm([0, -0.62, 0.8]), u0 = [1, 0, 0], v0 = crs(n, u0), pt = (a, r, e = 0) => add(add(add(E, u0, Math.cos(a) * r), v0, Math.sin(a) * r), n, e);   // the emblem on his brow
  ball(K, E, [9, 9, 9], LITE, { ...M, C: 16, R: 10 }); tube(K, u => pt(u * PI2, 14, 1), 3, LITE, { ...M, R: 28, C: 8, ref: n }); for (let i = 0; i < 10; i++) tube(K, [pt(i / 10 * PI2, 15, 0), pt(i / 10 * PI2 + 0.12, 25, 0)], u => 3.4 * (1 - u) + 0.3, GOLD, { ...M, R: 5, C: 8, line: 1, ol: 0.8 });
  ball(K, [0, HD[1] - HR[1] - 4, 0], [11, 9, 11], LITE, { ...M, C: 18, R: 10 }); ball(K, [0, HD[1] - HR[1] - 17, 0], [6, 9, 6], GOLD, { ...M, C: 14, R: 10 });   // the knob on top
});
const RIB = () => mesh('gyRib', K => { for (const s of [-1, 1]) { tube(K, [[s * 82, -570, 6], [s * 118, -590, 14], [s * 130, -640, 4], [s * 112, -686, -10], [s * 128, -720, -18]].map(p => p), u => 7.5 * (1 - u * 0.65), LITE, { ...M, R: 26, C: 10, flat: 0.28, ref: [0, 0, 1] }); tube(K, [[s * 80, -560, 10], [s * 104, -530, 22], [s * 92, -480, 30], [s * 112, -430, 34], [s * 98, -372, 44]], u => 8 * (1 - u * 0.6), GOLD, { ...M, R: 26, C: 10, flat: 0.28, ref: [0, 0, 1] }); } });   // ribbons off the headdress, floating up and hanging down
// one length of arm (from y 0 to 1: stretched to fit), a joint, an open hand and a fist (both: +x = the way it points, z = out of the palm, 1 = a palm's width)
const BONE = c => mesh('gyBone' + c, K => { tube(K, u => [0, u, 0], u => 0.8 - 0.26 * Math.sin(Math.PI * u), c, { ...M, R: 12, C: 14, ref: [1, 0, 0], ol: 0.095 }); });   // (its outline is thin because it's about to be made ~10 times fatter)
const JOINT = c => mesh('gyJoint' + c, K => { ball(K, [0, 0, 0], [1, 1, 1], c, { ...M, C: 16, R: 10, ol: 0.085 }); tube(K, u => [Math.cos(u * PI2) * 0.95, 0, Math.sin(u * PI2) * 0.95], 0.2, DEEP, { ...M, R: 20, C: 6, ref: [0, 1, 0], ol: 0 }); });
const HAND = (c, tight) => mesh('gyHand' + c + tight, K => {
  ball(K, [10, 0, 0], [15, 14, 6.5], c, { ...M, C: 20, R: 12 }); ball(K, [5, 9, 3.5], [8, 6, 4.5], c, { ...M, C: 12, R: 8, ol: 0 });
  for (let i = 0; i < 4; i++) { const y = -10 + i * 6.7, L = [15, 19, 18, 14][i], sp = tight ? 0 : (i - 1.5) * 0.12, dir = a => [Math.cos(sp) * Math.cos(a), Math.sin(sp) * Math.cos(a), Math.sin(a)], p0 = [20, y, 0], p1 = add(p0, dir(tight ? 0 : 0.12), L * 0.5), p2 = add(p1, dir(tight ? 0 : 0.3), L * 0.4), p3 = add(p2, dir(tight ? 0 : 0.5), L * 0.36); for (const [a, b, r] of [[p0, p1, 3.7], [p1, p2, 3.4], [p2, p3, 3]]) tube(K, [a, b], u => r * (1 + 0.16 * Math.abs(u * 2 - 1)), c, { ...M, C: 10, R: 6, line: 1, round: 1, ol: 0.7 }); }
  tube(K, [[2, 11, 2], [10, 19, 4], [18, tight ? 14 : 23, 6]], u => 4.4 - 1.2 * u, c, { ...M, C: 10, R: 10, round: 1, line: 1 });
});
const FIST = () => mesh('gyFist', K => {
  ball(K, [9, 0, 0], [14, 15, 11], GOLD, { ...M, C: 22, R: 14, ol: 0.5 }); for (let i = 0; i < 4; i++) { const y = -11.4 + i * 7.6, r = i === 0 || i === 3 ? 4.2 : 4.6; tube(K, [[11, y, -7], [23, y, -7.5], [27, y, 2], [23, y, 9], [13, y, 9.5]], r, i % 2 ? LITE : GOLD, { ...M, C: 12, R: 16, round: 1, ol: 0.4 }); }
  tube(K, [[4, 13, 6], [13, 15, 13], [21, 5, 15], [22, -3, 14]], u => 4.8 - 0.8 * u, LITE, { ...M, C: 12, R: 14, round: 1, ol: 0.4 });
});

// ---- PUTTING HIM TOGETHER ----
const rowsN = 14, EXTRA = 16;
function armAt(k, T, out, fold) {                                                                  // arm k: shoulder, elbow, wrist, which way the hand points. The first 28 are the ones that hit; the rest are only there to be seen, further back
  const back = k >= STATUE.arms, n = back ? k - STATUE.arms : k, side = n % 2 ? 1 : -1, row = n >> 1, rows = back ? EXTRA / 2 : rowsN, u = row / (rows - 1), h = hash(k * 3.7 + 1), sway = Math.sin(time * 1.7 + k * 1.3) * 0.035;
  const a1 = lerp(1.36, -0.5, u) + (back ? 0.1 : (h - 0.5) * 0.12) + sway, up = back ? row % 2 : (row % 3) !== 1, a2 = a1 + (up ? 0.62 + 0.25 * h : -0.5 - 0.2 * h) * (a1 > 1.05 && up ? 0.55 : 1) + sway * 1.6, open = smo(0, 1, clamp(out * 1.7 - row / rows * 0.7, 0, 1));
  const sh = [side * lerp(34, 50, Math.sin(Math.PI * Math.min(1, u * 1.3))), lerp(-412, -275, u), back ? -44 : -20 + 16 * (row % 2)], L1 = (back ? 205 : 148 + 26 * (row % 3)) * lerp(0.45, 1, open), L2 = (back ? 185 : 138 + 20 * ((row + 1) % 3)) * lerp(0.35, 1, open), z = back ? -70 : [10, -46, 42][row % 3];
  let el = [sh[0] + side * Math.cos(a1) * L1, sh[1] - Math.sin(a1) * L1, sh[2] + z * 0.6], hd = [el[0] + side * Math.cos(a2) * L2, el[1] - Math.sin(a2) * L2, el[2] + z * 0.7 + 14];
  if (fold > 0 && !back) { const w = smo(0, 1, fold), r = row / rows; el = mix(el, [side * (98 + 30 * Math.sin(r * 9)), lerp(-350, -205, r), 24], w); hd = mix(hd, [side * 17, lerp(-318, -205, r), 62 + 10 * (row % 3)], w); }
  return { sh, el, hd, side, back, a: Math.atan2(hd[1] - el[1], hd[0] - el[0]) };
}
let J = null, RY = null;                                                                          // the pieces to draw; how far he's turned
const turn = p => [p[0] * RY[0] + p[2] * RY[1], p[1], -p[0] * RY[1] + p[2] * RY[0]];
const piece = (Me, o, X, Y, W, raw) => { const f = raw ? p => p : turn; const t = f(o); J.push({ M: Me, R: [...f(X), ...f(Y), ...f(W)], T: [t[0], t[1] + EYE, t[2]], bend: [0, 0, 0, 0] }); };
const whole = Me => piece(Me, [0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
const bone = (p, q, w, c, raw) => { const d = sub(q, p), y = nrm(d), x = nrm(crs(y, Math.abs(y[2]) > 0.95 ? [1, 0, 0] : [0, 0, 1])), z = crs(x, y); piece(BONE(c), p, mul(x, w), d, mul(z, w), raw); };
const knob = (p, w, c, raw) => piece(JOINT(c), p, [w, 0, 0], [0, w, 0], [0, 0, w], raw);
function limb(A, w, c, hand, hs, raw, palm = 0) {
  bone(A.sh, A.el, w, c, raw); bone(A.el, A.hd, w * 0.88, c, raw); knob(A.sh, w * 1.15, c, raw); knob(A.el, w * 1.12, c, raw); knob(A.hd, w * 0.95, c, raw);
  const x = nrm(sub(A.hd, A.el)), z0 = [0, palm, 1], d = z0[0] * x[0] + z0[1] * x[1] + z0[2] * x[2], z = nrm(sub(z0, mul(x, d))), y = mul(crs(z, x), A.side); piece(hand, A.hd, mul(x, hs), mul(y, hs), mul(z, hs), raw);
}
const LN = [0x3a / 255, 0x25 / 255, 0x04 / 255];
// draws the pieces and pastes them on the game's picture. box = the part of the world to cover (from the statue's feet)
function show(x0, y0, x1, y1, line) {
  const gl = D3.gl, bw = x1 - x0, bh = y1 - y0, m = ctx.getTransform(), px = Math.hypot(m.a, m.b), k = Math.min(px, D3.size / bw, D3.size / bh), w = Math.max(1, Math.ceil(bw * k)), h = Math.max(1, Math.ceil(bh * k)), b = { jobs: J, ni: 0, spr: [], hipY: 0, c2: [0, 0, 0], c3: [0, 0, 0] }, box = [(x0 + x1) / 2, (y0 + y1) / 2 + EYE, bw / 2, bh / 2];
  gl.viewport(0, 0, w, h); gl.scissor(0, 0, w + 4, h + 4); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); R3.pass(gl, b, box, line, LN); R3.pass(gl, b, box, 0, null);
  ctx.imageSmoothingEnabled = true; ctx.drawImage(D3.cv, 0, D3.size - h, w, h, x0, y0, bw, bh);
}
const ok = () => D3.on && D3.ready && !D3.dead && !sketch && !pixelMode && (D3.gl || d3Init()) && !D3.gl.isContextLost();
// making his parts takes a moment, so it's done one at a time as a match with Colbalias in it starts, not when the ultimate does
const PARTS = [BODY, HEAD, CROWN, RIB, LIPS, FIST, () => HAND(GOLD, 0), () => HAND(BACK, 0), () => HAND(LITE, 0), () => HAND(LITE, 1), () => HAND(GOLD, 1), () => BONE(GOLD), () => BONE(BACK), () => JOINT(GOLD), () => JOINT(BACK), () => JOINT(LITE)]; let made = 0;
const warm = () => { if (made < PARTS.length) { PARTS[made++](); setTimeout(warm, 30); } };
{ const s0 = startMatch; startMatch = function (...a) { const r = s0.apply(this, a); if (!made && fighters.some(f => f.char === 'COLBALIAS')) setTimeout(warm, 60); return r; }; }
const phase = U => { const T = U.t, T2 = STATUE.rise + STATUE.barrage; return { T, T2, T3: T2 + STATUE.zero, fold: T < T2 ? 0 : clamp((T - T2) / (STATUE.zero * 0.6), 0, 1), open: T < T2 ? 0 : clamp((T - T2) / STATUE.zero, 0, 1) }; };

const back0 = drawGuanyin; drawGuanyin = function (U) {
  if (!ok()) return back0(U);
  const S = U.statue, sc = S.sc, { T, fold, open } = phase(U), rise = S.rise, away = new Set((U.strikes || []).filter(s => !s.hit).map(s => s.k)), th = (S.dir * 0.3 + Math.sin(time * 0.9) * 0.05) * (1 - open); RY = [Math.cos(th), Math.sin(th)]; J = [];
  whole(BODY()); whole(HEAD()); whole(CROWN()); whole(RIB()); if (!open) whole(LIPS());
  for (let k = STATUE.arms + EXTRA - 1; k >= 0; k--) { if (away.has(k)) continue; const A = armAt(k, T, rise, fold); limb(A, A.back ? 10 : 12.5, A.back ? BACK : GOLD, HAND(A.back ? BACK : GOLD, 0), A.back ? 1 : 1.2, false, fold > 0.5 ? 0 : 0.25); }
  const br = Math.sin(time * 1.4) * 1.5;
  for (const s of [-1, 1]) {                                                                      // his own hands: pressed together at his chest...
    const A = { sh: [s * 60, -402, 12], el: [s * 88, -318, 48], hd: [s * 7.5, -338 + br, 74], side: s }; bone(A.sh, A.el, 13, GOLD); bone(A.el, A.hd, 11.5, GOLD); knob(A.sh, 17, GOLD); knob(A.el, 14, LITE); knob(A.hd, 10.5, LITE); piece(HAND(LITE, 1), A.hd, [0, -1.45, 0.12], [0, 0.12, 1.45], [-s * 1.3, 0, 0]);
    const B = { sh: [s * 50, -330, 6], el: [s * 128, -262, 40], hd: [s * 11, -268 + br, 78], side: s }; bone(B.sh, B.el, 12, GOLD); bone(B.el, B.hd, 11, GOLD); knob(B.el, 13.5, LITE); knob(B.hd, 10, LITE); piece(HAND(GOLD, 1), B.hd, [-s * 0.25, 1.35, 0.15], [s * 1.35, 0.25, 0], [0, 0, 1.35]);   // ...and a second pair clasped below, pointing down
  }
  ctx.save(); ctx.translate(S.x, S.y); ctx.scale(sc, sc);
  const gl = ctx.createRadialGradient(0, -400, 30, 0, -400, 560); gl.addColorStop(0, `rgba(255,226,130,${0.42 * rise})`); gl.addColorStop(0.45, `rgba(255,200,70,${0.2 * rise})`); gl.addColorStop(1, 'rgba(255,190,60,0)'); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(0, -400, 560, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.16 * rise; ctx.fillStyle = '#ffd76a'; for (let i = 0; i < 16; i++) { const a = i / 16 * PI2 + time * 0.12, w = 0.055 + 0.03 * Math.sin(i * 2.4), r = 520 + 60 * Math.sin(time * 2 + i * 1.9); ctx.beginPath(); ctx.moveTo(0, -500); ctx.lineTo(Math.cos(a - w) * r, -500 + Math.sin(a - w) * r); ctx.lineTo(Math.cos(a + w) * r, -500 + Math.sin(a + w) * r); ctx.closePath(); ctx.fill(); } ctx.restore();   // light coming off him
  if (rise < 1) { ctx.beginPath(); ctx.rect(-900, -1200, 1800, 1216); ctx.clip(); ctx.translate(0, (1 - rise) * 700); }   // up out of the floor
  show(-560, -900, 560, 40, 3.2);
  if (open > 0) {                                                                                 // ZERO HAND: his mouth opens and fills with light
    ctx.fillStyle = '#2a1a02'; ctx.beginPath(); ctx.ellipse(0, -462, 15 + 3 * open, 3 + 14 * open, 0, 0, Math.PI * 2); ctx.fill(); const g2 = ctx.createRadialGradient(0, -462, 2, 0, -462, 34 + 70 * open); g2.addColorStop(0, `rgba(255,255,255,${open})`); g2.addColorStop(0.35, `rgba(255,232,150,${0.8 * open})`); g2.addColorStop(1, 'rgba(255,200,70,0)'); ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(0, -462, 34 + 70 * open, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
};
const front0 = drawGuanyinFront; drawGuanyinFront = function (U) {
  if (!ok()) return front0(U);
  const S = U.statue, sc = S.sc, { T, T2, T3 } = phase(U), T4 = T3 + STATUE.beam, th = S.dir * 0.3 + Math.sin(time * 0.9) * 0.05; RY = [Math.cos(th), Math.sin(th)]; J = [];
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const L = []; for (const s of U.strikes || []) {   // THE ARMS THAT ARE OUT HITTING THEM: every other one a fist, swelling up as it comes at us
    const A = armAt(s.k, T, 1, 0), k = clamp(s.t / s.dur, 0, 1), e = k * k, tg = s.tg || U.target, q0 = 1 + 60 / D3.PERSP, to = [(tg.x + s.ox - S.x) / sc / q0, ((tg.y + s.oy - S.y) / sc + EYE - 60 * D3.TILT) / q0 - EYE, 60], gone = s.hit ? clamp((s.t - s.dur) / 0.1, 0, 1) : 0, sh = turn(A.sh), h0 = turn(A.hd), e0 = turn(A.el), dx = nrm(sub(to, e0)), big = lerp(1.25, 2.5, e) * (1 - gone * 0.5);
    const hd = mix(h0, add(to, dx, -18 * big), e * (1 - gone * 0.25)), el = mix(e0, add(mix(sh, hd, 0.5), [0, -46, 40]), e), w = lerp(12.5, 17, e); L.push([h0, hd, big]);
    limb({ sh, el, hd, side: A.side }, w, GOLD, s.k % 4 < 2 ? FIST() : HAND(LITE, 0), big, true, 0.2);
    for (const p of [sh, el, hd]) { const q = 60 + 22 * big; x0 = Math.min(x0, p[0] * 1.12 - q, p[0] - q); x1 = Math.max(x1, p[0] * 1.12 + q, p[0] + q); y0 = Math.min(y0, p[1] - q - 20); y1 = Math.max(y1, p[1] + q + 24); }
  }
  ctx.save(); ctx.translate(S.x, S.y); ctx.scale(sc, sc); ctx.lineCap = 'round';
  for (const [a, b, g] of L) { const q = mix(a, b, 0.25), gr = ctx.createLinearGradient(q[0], q[1], b[0], b[1]); gr.addColorStop(0, 'rgba(255,225,130,0)'); gr.addColorStop(1, 'rgba(255,246,205,0.65)'); ctx.strokeStyle = gr; ctx.lineWidth = 26 * g; ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }   // the air it tears through
  if (J.length) show(x0, y0, x1, y1, 3); ctx.restore();
  if (T >= T3 && T < T4) {                                                                        // ZERO HAND: the beam, out of his mouth and straight through them
    const k = (T - T3) / STATUE.beam, grow = clamp(k / 0.12, 0, 1), fade = k > 0.8 ? (1 - k) / 0.2 : 1, G = statueGeom(S), P = G.mouth, all = [U.target, ...(U.extras || []).map(e => e.t)];
    for (const tg of all) { const tx = tg.x, ty = tg.y - 50, stop = U.parried && U.parried.has(tg), d = Math.hypot(tx - P.x, ty - P.y); FX3.tube({ x: P.x, y: P.y, ang: Math.atan2(ty - P.y, tx - P.x), L: d * (stop ? 0.97 : 2.2), R: (74 + Math.sin(time * 50) * 5) * grow * Math.max(0.05, fade) * sc * (all.length > 1 ? 0.8 : 1), near: 0.3, flare: d * 0.8, col: '#ffb92e', hot: '#fff3c4', head: stop ? 1.3 : 0, muz: 1.2, a: Math.min(1, fade * 1.6) }); }
  }
};
}
