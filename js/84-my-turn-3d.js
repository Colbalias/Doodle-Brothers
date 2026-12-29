'use strict';
// ---------------- LANCE: IT'S MY TURN (DOWN + ultimate) - IN 2.5D ----------------
// The very same move, beat for beat, seen through a camera of its own: the dash punch goes through them - "OK then... guess it's my turn." -
// a flurry from every side - a flying kick from the LEFT - one from the RIGHT, up they go - he grabs a leg, swings them round 360, hurls them
// into the floor - a storm of ki straight down onto them - and the GIANT ki ball.
// This file ONLY DRAWS. What happens (who's hit, when, how hard) is all still updateRushUlt / stepKiBarrage in 07-hits-grabs.js, on RUSH's times:
// every picture here is worked out from the phase it's in and how far through, so it's the same online. 1 v 1 only: with anyone else still
// fighting (the match doesn't stop for this one), or no 3D, it plays out on the stage as it always has.
const MT3 = { bad: false };
{
const P = o => pose(o), cl = (a, b, t) => clamp((t - a) / (b - a), 0, 1), PI = Math.PI, TAU = PI * 2;
const io = u => u * u * (3 - 2 * u), out = u => 1 - Math.pow(1 - u, 3), snap = u => u < 0.5 ? 4 * u * u * u : 1 - Math.pow(2 - 2 * u, 3) / 2;
const { add, sub, smo } = R3.kit, G = () => GOC.kit, K = UIK.keys.K;
const GOLD = '#ffd23f', HOT = '#fff3b8', AMB = '#ff9d1a', WHT = '#ffffff', COLS = [WHT, GOLD, HOT];

// ================ WHERE THEY ARE. Him on the right with his back to them, them in the middle; x = the way he dashed in ================
const mixP = (a, b, u) => { const o = lerpPose(a, b, u), x = a.k3, y = b.k3; if (x || y) { o.k3 = {}; for (const q in x || y) o.k3[q] = lerp(x ? x[q] : 0, y ? y[q] : 0, u); } return o; };
const run = (keys, t) => { let i = 0; while (i < keys.length - 1 && keys[i + 1][0] <= t) i++; const a = keys[i], b = keys[i + 1]; return b ? mixP(a[1], b[1], (b[2] || io)(cl(a[0], b[0], t))) : a[1]; };   // [when, pose, how it gets there]
const num = (keys, t) => { let i = 0; while (i < keys.length - 1 && keys[i + 1][0] <= t) i++; const a = keys[i], b = keys[i + 1]; return b ? lerp(a[1], b[1], (b[2] || io)(cl(a[0], b[0], t))) : a[1]; };
const live = (ps, T, k = 1) => ({ ...ps, lean: ps.lean + 0.025 * k * Math.sin(T * 5.2), bob: ps.bob + 1.3 * k * Math.sin(T * 5.9), armA: [ps.armA[0] + 0.05 * k * Math.sin(T * 4.7), ps.armA[1]], armB: [ps.armB[0] + 0.05 * k * Math.sin(T * 4.3 + 1), ps.armB[1]] });
const L_ = {
  slide: P({ lean: 0.5, bob: -20, legA: [1.15, 1.0], legB: [-1.05, 0.3], armA: [1.65, 0] }), rise: P({ lean: 0.2, bob: -9, legA: [0.6, 0.5], legB: [-0.55, 0.3], armA: [0.6, -0.5] }),
  cool: P({ lean: 0.02, bob: -3, legA: [0.28, 0.14], legB: [-0.3, 0.12], armA: [0.18, -0.16] }), roll: P({ lean: 0.14, bob: -5, legA: [0.3, 0.2], legB: [-0.34, 0.16], armA: [-0.35, -0.5] }),
  fist: P({ lean: -0.03, bob: -4, legA: [0.36, 0.2], legB: [-0.38, 0.16], armA: [1.0, -1.15] }), clench: P({ lean: 0.1, bob: -7, legA: [0.42, 0.3], legB: [-0.45, 0.2], armA: [1.15, -1.3] }),
  set: P({ lean: 0.24, bob: -16, legA: [0.95, 0.95], legB: [-0.85, 0.5], armA: [-0.55, -1.5] }),
  cross: P({ lean: 0.42, bob: -10, legA: [0.95, 0.6], legB: [-0.95, 0.15], armA: [1.62, 0] }), gut: P({ lean: 0.72, bob: -20, legA: [1.2, 1.2], legB: [-0.9, 0.5], armA: [1.4, 0.1] }), upper: P({ lean: -0.12, bob: 0, legA: [0.7, 0.3], legB: [-0.6, 0.2], armA: [2.55, -0.2] }),
  look: P({ lean: -0.25, bob: -14, legA: [0.8, 0.9], legB: [-0.6, 0.8], armA: [-0.5, -0.8] }),
  hurl: P({ lean: 0.75, bob: -4, legA: [0.9, 1.4], legB: [0.2, 1.1], armA: [0.35, 0] }), hang: P({ lean: 0.1, bob: -2, legA: [0.6, 1.0], legB: [0.1, 0.8], armA: [0.5, -0.5] }),
};
const V_ = {
  hit: P({ lean: 1.05, bob: -12, armA: [1.6, -0.9], armB: [1.3, -1.0], legA: [1.0, 0.8], legB: [-0.5, 0.6] }), hold: P({ lean: 0.8, bob: -14, armA: [0.9, -1.5], armB: [0.7, -1.6], legA: [0.8, 0.9], legB: [-0.5, 0.7] }),
  up: P({ lean: 0.2, bob: -6, armA: [0.4, -0.8], armB: [-0.2, -0.6], legA: [0.45, 0.35], legB: [-0.45, 0.3] }), huh: P({ lean: -0.16, bob: -5, armA: [1.0, -1.3], armB: [0.8, -1.5], legA: [0.5, 0.35], legB: [-0.6, 0.25] }),
  guard: P({ lean: 0.1, bob: -9, armA: [1.05, -1.6], armB: [0.75, -1.8], legA: [0.6, 0.55], legB: [-0.6, 0.35] }), shy: P({ lean: -0.38, bob: -8, armA: [1.6, -1.4], armB: [1.3, -1.5], legA: [0.55, 0.4], legB: [-0.75, 0.3] }),
  head: P({ lean: -0.75, bob: -3, armA: [1.5, -0.4], armB: [-0.9, 0.3], legA: [0.8, 0.3], legB: [0.1, 0.7] }), rib: P({ lean: 0.75, bob: -8, armA: [1.6, -0.2], armB: [1.1, -0.6], legA: [0.7, 0.5], legB: [-0.3, 0.8] }), whirl: P({ lean: 0.4, bob: -5, armA: [-1.5, 0.4], armB: [2.4, -0.4], legA: [1.1, 0.7], legB: [-0.8, 0.9] }),
  arch: P({ lean: -0.6, bob: 0, armA: [-0.8, 0.2], armB: [-1.2, 0.2], legA: [0.3, 0.3], legB: [-0.5, 0.9] }), fold: P({ lean: 1.05, bob: -4, armA: [1.9, -0.1], armB: [1.6, -0.2], legA: [1.35, 0.3], legB: [1.0, 0.35] }), daze: P({ lean: 0.25, bob: -11, armA: [0.2, -0.2], armB: [-0.3, -0.2], legA: [0.6, 0.6], legB: [-0.5, 0.6] }),
  loose: P({ lean: -0.2, bob: 0, armA: [2.7, -0.2], armB: [2.3, 0.3], legA: [0.12, 0.1], legB: [-0.5, 0.9] }), splay: P({ lean: -0.4, bob: 0, armA: [2.3, -0.2], armB: [-2.1, 0.2], legA: [1.1, 0.3], legB: [-0.8, 0.6] }), laid: P({ lean: 0, bob: 0, armA: [-0.9, 0.5], armB: [1.1, -0.5], legA: [0.35, 0.5], legB: [-0.35, 0.3] }),
};
// THE LINE (a = seconds into the sound clip; "OK then" is about 3.6, "guess it's my turn" about 4.6 to 5.5)
const TALK_L = [[0, L_.slide], [0.5, L_.slide, out], [1.05, L_.rise], [1.5, L_.cool], [2.3, L_.cool], [2.75, L_.roll], [3.2, L_.cool], [3.5, L_.cool], [3.95, L_.fist], [4.3, L_.fist], [4.42, L_.clench, snap], [4.95, L_.clench], [5.2, L_.set, snap], [5.7, L_.set]];
const TALK_V = [[0, V_.hit], [0.55, V_.hold, out], [1.2, V_.hold], [1.65, V_.up], [2.1, V_.huh, snap], [3.2, V_.huh], [3.6, V_.guard], [4.9, V_.guard], [5.15, V_.shy, snap], [5.7, V_.shy]];
const FL = Array.from({ length: 24 }, (_, i) => { const k = ['cross', 'mid', 'upper', 'high', 'gut', 'bikeA', 'cross', 'torn'][i % 8], M = K[k], a = i * 2.4 + 0.35; return { a, ps: M ? M.s : L_[k], r: M ? M.reach : 48, y: M && M.y ? -M.y * 0.8 : k === 'upper' ? -8 : 0, leg: !!M }; });   // every one from another side of them
const TAKE = [V_.head, V_.rib, V_.whirl, V_.arch, V_.fold], GR = [-20, -170], ARM = 36, LEG = 46;
const orbitOf = th => { const c = Math.cos(th), n = Math.sin(th); return { p: [GR[0] + c * (ARM + LEG), GR[1] - 76 + n * (ARM + LEG) + 50, 0], rot: th + PI / 2, grip: [c * ARM, n * ARM - 76] }; };
const fly = (t, T) => { const u = cl(0, T, t); return Math.pow(u, 1.5); };
const AT = {
  talk(t) { const a = t / GAME_SPEED;
    return { L: { p: [110 + 26 * out(cl(0, 0.6, a)) - 26, 0, 0], yaw: num([[0, 0], [4.45, 0], [4.8, 0.75], [5.05, 0.75], [5.22, PI, snap]], a), ps: live(run(TALK_L, a), a) }, V: { p: [-num([[0, 0], [2.0, 0], [2.3, 14, out], [5.0, 16], [5.25, 34, out], [5.6, 0]], a), 0, 0], yaw: num([[0, PI], [1.55, PI], [1.95, 0]], a), ps: live(run(TALK_V, a), a * 1.2 + 2, 1.5) } }; },
  flurry2(t) { const i = Math.min(FL.length - 1, Math.floor(t / RUSH.flurryEvery + 0.001)), u = t / RUSH.flurryEvery - i, h = FL[i], c = Math.cos(h.a), n = Math.sin(h.a), q = 9 * Math.exp(-u * 2.2), b = TAKE[i % 5], w = TAKE[(i + 4) % 5];
    return { i, L: { p: [c * (h.r - 3 * u), h.y, n * h.r * 0.8], yaw: Math.atan2(-n, -c), ps: h.ps }, V: { p: [-c * q, 0, -n * q], yaw: 0, ps: mixP(w, b, out(cl(0, 0.5, u))) } }; },
  kickL(t) { const u = fly(t, RUSH.kick); return { L: { p: [lerp(-520, -K.side.reach + 10, u), lerp(-70, -36, u), 0], yaw: 0, ps: mixP(K.side.w, K.side.s, snap(cl(0.45, 0.92, u))) }, V: { p: [0, 0, 0], yaw: 0.25 * Math.sin(t * 9), ps: live(mixP(V_.fold, V_.daze, io(cl(0, 0.7, u))), t * 3, 2) } }; },
  kickR(t) { const u = fly(t, RUSH.kick), x = 62 * out(cl(0, 0.6, u)); return { L: { p: [lerp(700, x + K.rise.reach + 6, u), lerp(-60, 0, u), 0], yaw: PI, ps: mixP(K.side.w, K.rise.s, snap(cl(0.5, 0.95, u))) }, V: { p: [x, 0, 0], yaw: 0, rot: 0.22 * out(cl(0, 0.3, u)) * (1 - cl(0.5, 1, u)), ps: mixP(V_.fold, V_.whirl, io(cl(0.1, 0.8, u))) } }; },
  pop(t) { const u = cl(0, RUSH.pop, t); return { L: { p: [112, 0, 0], yaw: PI, ps: mixP(K.rise.s, L_.look, io(cl(0.2, 0.75, u))) }, V: { p: [lerp(62, 40, u), -205 * out(u), 0], yaw: 0, rot: -3.3 * out(u), ps: mixP(V_.arch, V_.splay, u) } }; },
  grab(t) { const u = out(cl(0, RUSH.grab, t)), o = orbitOf(0); return { L: { p: [...GR, 0], yaw: 0.3, ps: P({ lean: -0.1 - 0.12 * u, bob: -4, legA: [0.6, 1.2], legB: [0.2, 0.9], grip: o.grip }) }, V: { p: [lerp(40, o.p[0], u), lerp(-205, o.p[1], u), 0], yaw: 0, rot: lerp(-3.3, o.rot - TAU, u), ps: mixP(V_.splay, V_.loose, u) } }; },
  swing(t) { const u = cl(0, RUSH.swing, t), th = TAU * u * u, o = orbitOf(th); return { th, L: { p: [...GR, 0], yaw: 0.3, ps: P({ lean: -0.3 * Math.cos(th) + 0.05, bob: -4, legA: [0.6 + 0.3 * Math.sin(th), 1.2], legB: [0.2 - 0.3 * Math.cos(th), 0.9], grip: o.grip }) }, V: { p: o.p, yaw: 0, rot: o.rot, ps: live(V_.loose, t * 6, 3) } }; },
  throw(t) { const u = cl(0, RUSH.throwT, t), o = orbitOf(0); return { L: { p: [...GR, 0], yaw: 0.2, ps: mixP(L_.cross, L_.hurl, out(u)) }, V: { p: [lerp(o.p[0], 60, u), lerp(o.p[1], 41, u * u), 0], yaw: 0, rot: PI / 2, ps: mixP(V_.loose, V_.arch, u) } }; },
  settle(t) { const u = cl(0, RUSH.settle, t), b = Math.sin(PI * cl(0, 0.62, u)); return { L: { p: [GR[0], GR[1] - 10 * u, 0], yaw: 0, ps: live(mixP(L_.hurl, L_.hang, io(u)), t * 2) }, V: down(b * 22, t) }; },
};
const down = (up = 0, t = 0) => ({ p: [60, 41 - up, 0], yaw: 0, rot: PI / 2 + 0.05 * Math.sin(t * 40) * (up > 1 ? 1 : 0), ps: V_.laid });
const at = (ph, t) => { const S = AT[ph](Math.max(0, t)); S.L.rot = S.L.rot || 0; S.V.rot = S.V.rot || 0; return S; };
Object.assign(MT3, { at, AT });

// ================ DRAWING THEM ================
let WIDE = 1;                                                          // (a real lens on him: whatever's nearer the camera is bigger, so a boot or a fist coming at it fills the screen. Smaller = more so)
const rollOf = S => (S.rot || 0) * (Math.cos(IK3.turn(S.yaw)) >= -0.0001 ? 1 : -1);
const lensOf = (S, r) => { const C = IK3.C, q = IK3.P(add(S.p, [0, -50, 0])), x = (q.x - W / 2) / q.k, y = (q.y - H / 2) / q.k, c = Math.cos(r), n = Math.sin(r); return { D: Math.max(40, q.z * WIDE), px: (x * c + y * n) * WIDE, py: (y * c - x * n) * WIDE, ph: Math.asin(clamp(C.cf[1], -1, 1)) * c }; };
const lad = (p, S, o = {}) => { const r = rollOf(S); return G().man(p, S.p, S.yaw, S.ps, { ...o, rot: r, lens: lensOf(S, r) }); };
const them = (v, S, o = {}) => G().man(v, S.p, S.yaw, S.ps, { ...o, rot: rollOf(S) });
const ghost = (f, S, al, i = 0) => lad(f, S, { tint: i % 2 ? AMB : GOLD, al, shade: 0 });
function him(f, S, T, o = {}) {
  const q = IK3.P(S.p), A = o.aura ?? 0.35, au = { col: GOLD, inner: HOT, a: A, tall: o.tall || 0.9, sparks: 10, t: T, bolts: o.bolts || 0, boltCol: '#bfeaff' }; if (A > 0 && q.on) IK3.aura(q.x, q.y, q.k, au, -1);
  const b = lad(f, S, { rim: A > 0.2 ? GOLD : undefined, shade: o.shade, filter: o.filter }); if (b && o.eye) IK3.eyes({ x: b.head.x, y: b.head.y, r: 12 * b.S * (b.head.s || 1), ch: 'LANCE', th: b.th }, GOLD, o.eye, o.eyeS || 1);
  if (A > 0 && q.on) IK3.aura(q.x, q.y, q.k, { ...au, a: A * 0.8 }, 1); return b;
}
const pair = (f, v, S, T, o = {}, vo = {}) => { const C = IK3.C.eye, d = S_ => Math.hypot(...sub(S_.p, C)); if (d(S.L) > d(S.V)) { const b = him(f, S.L, T, o); them(v, S.V, vo); return b; } them(v, S.V, vo); return him(f, S.L, T, o); };   // (whoever's further off first)
const bars = k => { ctx.fillStyle = '#000'; const h = 56 * k; ctx.fillRect(-OX - 300, -OY - 300, SW + 600, h + OY + 300); ctx.fillRect(-OX - 300, H - h, SW + 600, h + OY + 300); };
const flash = (u, d, c = WHT, a = 1) => { if (u >= 0 && u < d) G().fill(c, a * (1 - u / d)); };
const wave = (x, t, s, n = 3) => { for (let i = 0; i < n; i++) { const u = t / 0.55 - i * 0.14; if (u > 0 && u < 1) IK3.ring([x, -2, 0], 26 + 460 * s * out(u), 13 * (1 - u), i % 2 ? WHT : GOLD, 1 - u); } };
function crater(x, t, s) {                                             // the floor broken where they landed, still glowing down in the cracks
  if (t < 0) return; const e = out(cl(0, 0.12, t)); ctx.save(); ctx.lineCap = ctx.lineJoin = 'round';
  for (const [w, c, o] of [[4.4, '#120c12', 0.85], [1.5, GOLD, 0.75 * (1 - cl(0.1, 1.6, t))]]) { ctx.strokeStyle = c; ctx.globalAlpha = o; for (let i = 0; i < 15; i++) { const a = i / 15 * TAU + 0.3 * hash(i + 4), R = (62 + 84 * hash(i * 3 + 9)) * s * e; ctx.beginPath(); for (let n = 0; n <= 4; n++) { const r = R * n / 4, b = a + (n ? 0.4 * (hash(i * 7 + n) - 0.5) : 0), q = IK3.P([x + Math.cos(b) * r, 0, clamp(Math.sin(b) * r, -145, 88)]); ctx.lineWidth = w * q.k * 0.45 * s; if (q.on) ctx.lineTo(q.x, q.y); } ctx.stroke(); } }
  ctx.restore();
}
const chunks = (x, t, s, n = 16) => { if (t < 0 || t > 1.1) return; for (let i = 0; i < n; i++) { const a = hash(i * 3.3) * TAU, v = (110 + 260 * hash(i * 5.1)) * s, y = -(260 + 380 * hash(i * 7.7)) * s * t + 760 * t * t; if (y > 4) continue; IK3.put(IK3.rock(i % 5, '#7c6a58'), [x + Math.cos(a) * v * t, y, Math.sin(a) * v * t * 0.6], { s: (0.07 + 0.16 * hash(i * 9.1)) * s, rx: t * 9 * hash(i), ry: i, rz: t * 7 }); } IK3.show({}); };   // pieces of it, thrown up

// ================ THE SHOTS ================
function talk(f, v, U) {
  const k = G(), a = U.t / GAME_SPEED, S = at('talk', U.t); let dark = 0.5;
  if (a < 1.0) {                                                       // he's gone clean through them: the line he left, then the air catching up
    const u = a; IK3.cam([lerp(-30, 40, io(u)), -52, lerp(300, 250, out(u))], [52, -56, 0], 900); k.quake(a, 12 * Math.exp(-a * 7)); k.field({ dark: 0.45 * cl(0, 0.4, a) + 0.1 }); const g = 1 - smo(0.12, 0.6, a);
    k.zips(add(S.L.p, [-6, 0, 0]), [-620, 0, 0], g, 1.7, 0, GOLD); for (let i = 5; i > 0; i--) ghost(f, { ...S.L, p: [110 - i * 38, 0, -4] }, 0.55 * g * (1 - i / 7), i); wave(0, a, 0.7); k.puff([S.L.p[0] - 20, 0, 6], a / 0.8, 0.5, 9);
    pair(f, v, S, a, { aura: 0.5 * (1 - 0.6 * u) }); const q = IK3.P([4, -58, 14]); k.spark(q, a / 0.2, 1.1, COLS); k.shock(q, a / 0.3, 0.9, 1, GOLD); flash(a, 0.09); dark = 0.4;
  } else if (a < 2.35) {                                               // from in front of him: stood there, back to them - and them getting up behind him
    const u = cl(1.0, 2.35, a); IK3.cam([292 - 34 * u, -56 - 4 * u, 128 - 30 * u], [58, -60, 0], 1000); k.field({ dark }); pair(f, v, S, a, { aura: 0.22 }); IK3.motes(26, GOLD, 0.7, 5, [10, -60, 0], [500, 300, 300], 2.4, [80, -90, 0]);
    if (a > 2.02) { const q = IK3.P(add(S.V.p, [0, -132, 0])), z = 1 + 0.5 * (1 - cl(2.02, 2.14, a)); ctx.save(); ctx.translate(q.x, q.y); ctx.scale(z, z); text('!?', 0, 0, 26, '#ffffff', 'center'); ctx.restore(); }
  } else if (a < 3.55) {                                               // from behind THEM, low down: his back, and the ki starting to come off him
    const u = cl(2.35, 3.55, a); IK3.cam([-138 + 22 * u, -40 - 6 * u, 96 - 6 * u], [92, -66 - 4 * u, 0], 900); k.quake(a, 1.6 * u); k.field({ dark: 0.62 }); const q = IK3.P([110, -50, 0]); k.glow(q.x, q.y, 300 + 160 * u, 300 + 160 * u, GOLD, 0.45 * u); k.rocks(a, 0.45 * u); IK3.ring([110, -2, 0], 190 * ((a * 0.9) % 1), 5, GOLD, 0.7 * u * (1 - (a * 0.9) % 1)); pair(f, v, S, a, { aura: 0.25 + 0.4 * u, tall: 0.9 + 0.4 * u });
  } else if (a < 4.5) {                                                // "OK THEN..." - his fist comes up, and shuts
    const u = cl(3.55, 4.5, a), c = cl(4.36, 4.42, a); IK3.cam([176 - 10 * u, -62, 142 - 14 * u], [104, -68 - 2 * u, 0], 900); k.quake(a, 1.5 + 5 * c * (1 - cl(4.42, 4.5, a) * 0.5)); k.field({ dark: 0.72 }); const b = pair(f, v, S, a, { aura: 0.4 + 0.2 * u, tall: 1.1, bolts: c ? 3 : 0 }, { filter: 'brightness(0.7)' });
    if (b && b.hA) { k.glow(b.hA.x, b.hA.y, 110 * u + 160 * c, 110 * u + 160 * c, GOLD, 0.35 * u + 0.35 * c); if (c) k.spark(b.hA, (a - 4.4) / 0.22, 0.5, COLS); }
  } else if (a < 5.12) {                                               // "GUESS IT'S..." - over his shoulder: the eye
    const u = cl(4.5, 5.12, a), g = smo(4.72, 4.8, a), y = -92; IK3.cam([128 - 5 * u, y + 2, 92 - 12 * u], [104, y + 6, 0], 900); k.quake(a, 2 + 2 * u); k.field({ dark: 0.92 }); const b = him(f, S.L, a, { aura: 0.55, tall: 1.2, eye: g, eyeS: 1 + 0.6 * (1 - smo(4.75, 5.0, a)) }); if (b && g > 0) k.lens(b.head.x, b.head.y, 640 * (1 - smo(4.76, 5.0, a)) + 1, 8, 0, HOT, 0.9);
  } else {                                                             // "...MY TURN." - round he comes, and it all goes up
    const t = a - 5.12, u = cl(5.12, RUSH.talk / GAME_SPEED, a), e = out(cl(5.2, 5.4, a)); IK3.cam([-64 + 22 * u, -30, 142 + 40 * e], [92 - 12 * e, -66, 0], 860); k.quake(a, 3 + 12 * e); k.field({ dark: 0.5 }); const q = IK3.P([110, -55, 0]); k.glow(q.x, q.y, 720 * e + 80, 640 * e + 80, GOLD, 0.65 * e); k.burstLines(q, 40, 0.36 * e, [WHT, GOLD, AMB], a); wave(110, a - 5.2, 1.1, 4); k.rocks(a, 0.5 + 0.5 * e);
    pair(f, v, S, a, { aura: 0.6 + 0.4 * e, tall: 1.2 + 0.9 * e, wide: 1.2, bolts: 4, eye: 1 }, { filter: 'brightness(1.15)' }); flash(a - 5.2, 0.12, HOT, 0.7); if (u > 0.86) { const w = IK3.P([110, -60, 0]); k.glint(w.x, w.y, 1.5 * (u - 0.86) / 0.14, 1); } if (t < 0.03) k.fill(WHT, 0.35);
  }
  k.vig(0.6); bars(out(cl(0, 0.3, a)) * (1 - smo(5.45, 5.62, a)));
  const w1 = smo(3.5, 3.62, a), w2 = smo(4.5, 4.6, a), al = 1 - smo(5.5, 5.62, a); if (w1 > 0 && al > 0) { ctx.save(); ctx.globalAlpha = w1 * al; const s = w2 > 0 ? "OK THEN... GUESS IT'S MY TURN." : 'OK THEN...'; text(s, W / 2 + 3, H - 73, 26, '#05060f', 'center'); text(s, W / 2, H - 76, 26, GOLD, 'center'); ctx.restore(); }
}
function flurry(f, v, U) {
  const k = G(), t = U.t, S = at('flurry2', t), u = cl(0, RUSH.flurry, t), g = lerp(-0.75, 0.7, io(u)), D = lerp(250, 206, u), e = RUSH.flurryEvery, r = t / e - S.i; WIDE = 0.6;
  IK3.cam([Math.sin(g) * D, lerp(-40, -72, u), Math.cos(g) * D], [0, -56, 0], 900); k.quake(t, 5 * Math.exp(-r * 2) + 2); k.field({ dark: 0.62 }); k.burstLines(IK3.P([0, -56, 0]), 30, 0.2, [GOLD, WHT], t);
  const old = []; for (let j = 5; j > 0; j--) if (S.i - j >= 0) { const q = at('flurry2', (S.i - j + 0.5) * e).L; old.push([q, 0.62 - 0.1 * (j + r), j]); } const far = q => Math.hypot(...sub(q.p, IK3.C.eye)) > Math.hypot(...IK3.C.eye);
  for (const [q, al, j] of old) if (far(q)) ghost(f, q, al, j); if (far(S.L)) him(f, S.L, t, { aura: 0 }); them(v, S.V, { filter: r < 0.35 ? 'brightness(1.5)' : undefined }); for (const [q, al, j] of old) if (!far(q)) ghost(f, q, al * 0.75, j); if (!far(S.L)) him(f, S.L, t, { aura: 0 });
  for (let j = 0; j < 4; j++) { const i = S.i - j, w = t - i * e; if (i < 0) continue; const h = FL[i], c = Math.cos(h.a), n = Math.sin(h.a), q = IK3.P([c * 15, -46 - 34 * hash(i * 3.7), n * 15]); k.spark(q, w / 0.2, 0.62, COLS); if (i % 4 === 3) k.shock(q, w / 0.22, 0.6, c > 0 ? -1 : 1, GOLD); const a = add([c * 150, -50 + h.y, n * 130], [0, 0, 0]), z = IK3.P(a); if (w < 0.09 && z.on) IK3.trail([c * 22, -50, n * 22], a, 18, GOLD, 1 - w / 0.09); }
  k.vig(0.5); flash(t, 0.1, HOT, 0.8);
  if (u > 0.93) { const q = IK3.P(add(S.L.p, [0, -55, 0])); k.glint(q.x, q.y, 1.1, (u - 0.93) / 0.07); }
}
// (the game holds still for a moment on a hit, and by then it's already on the next beat: so the hold is on the BOOT LANDING, a touch closer)
const HOLD = 0.05;
function landed(f, v, ph, t, at3) {
  kick(f, v, { t: RUSH.kick - 0.001 }, ph); const k = G(), q = IK3.P(at3); k.spark(q, 0.12 + t / 0.24, 1.15, COLS); k.shock(q, 0.12 + t / 0.32, 1, ph === 'kickR' ? -1 : 1, GOLD); k.burstLines(q, 34, 0.4, [WHT, GOLD], t); k.fill(HOT, 0.22 * (1 - t / HOLD));
}
function kick(f, v, U, ph) {                                           // ph: 'kickL' he comes in from behind them, boot first, at US.  'kickR' from the side, low, and up through their chin
  if (ph === 'kickR' && U.t < HOLD) return landed(f, v, 'kickL', U.t, [-4, -78, 14]);
  const k = G(), t = U.t, S = at(ph, t), u = cl(0, RUSH.kick, t), R = ph === 'kickR', near = cl(0.55, 1, u);
  if (!R) { WIDE = 0.4; const g = lerp(1.0, 0.8, u), d = lerp(220, 158, u); IK3.cam([-26 + Math.sin(g) * d, -46 + 18 * u, Math.cos(g) * d], [lerp(-46, -30, u), -70, 0], 860); } else { WIDE = 0.7; IK3.cam([lerp(6, 60, u), -30, lerp(320, 236, io(u))], [lerp(110, 84, u), -70 - 14 * u, 0], 880); }
  k.quake(t, 2 + 5 * u); k.field({ dark: 0.5 }); k.lines(16, t, 0.4 + 0.3 * near, 0, [WHT, GOLD, HOT], R ? -6200 : 6200, 0.8);
  const back = Array.from({ length: 6 }, (_, i) => t - (6 - i) * 0.016).filter(q => q > 0), S0 = at(ph, 0).L.p;
  const L = () => { const h = add(S.L.p, [0, -4, 0]); if (R) k.zips(h, [Math.min(700, S.L.p[0] + 420), h[1], 0], 0.85, 1.3, 0, GOLD); else k.zips(h, [Math.max(-620, S.L.p[0] - 420), h[1], 0], 0.85, 1.3, 0, GOLD); back.forEach((q, i) => ghost(f, at(ph, q).L, 0.1 + 0.07 * i, i)); him(f, S.L, t, { aura: 0.45 }); };
  if (R) { them(v, S.V); L(); } else { L(); them(v, S.V); }
  if (R) { const q = IK3.P([4, -58, 14]); k.spark(q, t / 0.24, 1.15, COLS); k.shock(q, t / 0.32, 1.1, 1, GOLD); if (t < 0.15) ghost(f, at('kickL', RUSH.kick).L, 0.9 * (1 - t / 0.15)); } else { const q = IK3.P(add(S0, [0, -50, 0])); if (q.on) k.glint(q.x, q.y, 1.2, 1 - t / 0.12); }
  k.vig(0.45);
}
function pop(f, v, U) {                                                // up they go - and he's looking up after them, then he isn't there
  if (U.t < HOLD) return landed(f, v, 'kickR', U.t, [74, -96, 14]);
  const k = G(), t = U.t, S = at('pop', t), u = cl(0, RUSH.pop, t); WIDE = 0.8; IK3.cam([lerp(-50, -70, u), -22, 318], [66, lerp(-86, -136, out(u)), 0], 780); k.quake(t, 10 * Math.exp(-t * 9)); k.field({ dark: 0.42 }); k.lines(12, t, 0.35, PI / 2, [WHT, GOLD], -4800, 0.7);
  k.zips([S.V.p[0], S.V.p[1] + 50, 0], [62, 50, 0], 0.8 * (1 - 0.5 * u), 1.1, 0, GOLD); for (let i = 4; i > 0; i--) if (t - i * 0.02 > 0) them(v, at('pop', t - i * 0.02).V, { tint: HOT, al: 0.34 - 0.06 * i, shade: 0 }); them(v, S.V);
  if (u < 0.86) him(f, S.L, t, { aura: 0.45 }); else { const q = IK3.P([112, -50, 0]); k.zips([20, -200, 0], [112, 0, 0], (1 - u) / 0.14 + 0.2, 1.1, 0, GOLD); k.glint(q.x, q.y, 1, 1 - (u - 0.86) / 0.14); }
  const q = IK3.P([70, -78, 14]); k.spark(q, t / 0.24, 1.2, COLS); k.shock(q, t / 0.3, 1, -1, GOLD); wave(80, t, 0.7); k.puff([84, 0, -40], t / 0.6, 0.34, 7); k.vig(0.45);
}
const skyCam = (g, D, u) => IK3.cam([10 + Math.sin(g) * D, -246 + 60 * (1 - u), Math.cos(g) * D], [6, -236, 0], 860);
function swing(f, v, U, ph) {
  const k = G(), t = U.t, S = at(ph, t), sw = ph === 'swing', u = sw ? cl(0, RUSH.swing, t) : 0; WIDE = 0.8; skyCam(sw ? lerp(-0.34, 0.42, io(u)) : -0.42, sw ? lerp(276, 330, u) : lerp(226, 268, cl(0, RUSH.grab, t)), sw ? u : 0); k.quake(t, sw ? 1 + 8 * u * u : 2); k.field({ dark: 0.4 });
  const c = IK3.P([GR[0], GR[1] - 76, 0]), R = (ARM + LEG + 44) * c.k;
  if (sw) {                                                            // the great wheel they make, thicker and brighter the faster it goes
    const sp = u, th = S.th; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const N = 22, L = Math.min(th, 0.5 + 3.6 * sp); for (const [w, r, col, o] of [[46, 0.92, GOLD, 0.4], [20, 0.98, HOT, 0.75], [6, 1.02, WHT, 1]]) for (let i = 0; i < N; i++) { const a0 = th - L * i / N, a1 = th - L * (i + 1) / N, z = 1 - i / N; ctx.globalAlpha = o * z * z * Math.min(1, 0.25 + sp); ctx.strokeStyle = col; ctx.lineWidth = w * z * c.k * 0.4; ctx.beginPath(); ctx.arc(c.x, c.y, R * r, a1, a0 + 0.02); ctx.stroke(); } ctx.restore();
    for (let i = 5; i > 0; i--) { const q = t - i * 0.022; if (q > 0) them(v, at('swing', q).V, { tint: i % 2 ? HOT : GOLD, al: (0.5 - 0.07 * i) * Math.min(1, 2 * sp), shade: 0 }); }
  }
  him(f, S.L, t, { aura: 0.3 + 0.2 * u, tall: 1 + 0.4 * u }); them(v, S.V);
  if (sw) k.burstLines(c, 30, 0.24 * u * u, [WHT, GOLD], t); else { const b = lad(f, S.L, { only: true }), h = b && b.hA; k.zips([GR[0], GR[1], 0], [112, 0, 0], 1 - cl(0, 0.12, t), 1.1, 0, GOLD); if (h) { k.glint(h.x, h.y, 0.9, 1 - t / 0.16); k.spark(h, t / 0.2, 0.5, COLS); } }
  k.vig(0.45);
}
function hurl(f, v, U) {                                               // from the floor, right where they're about to land
  const k = G(), t = U.t, S = at('throw', t), u = cl(0, RUSH.throwT, t); WIDE = 0.7; IK3.cam([-34, -12, 176], [34, lerp(-150, -92, u), 0], 760); k.quake(t, 6 + 8 * u); k.field({ dark: 0.5 }); k.lines(20, t, 0.65, PI / 2, [WHT, GOLD, HOT], 6400, 0.9); him(f, S.L, t, { aura: 0.5 }); k.zips(add(S.V.p, [0, 6, 0]), add(orbitOf(0).p, [0, -70, 0]), 0.9, 1.8, 0, GOLD); for (let i = 4; i > 0; i--) if (t - i * 0.016 > 0) them(v, at('throw', t - i * 0.016).V, { tint: HOT, al: 0.45 - 0.08 * i, shade: 0 }); them(v, S.V); k.vig(0.5);
}
function settle(f, v, U) {
  const k = G(), t = U.t, S = at('settle', t), u = cl(0, RUSH.settle, t); WIDE = 1; IK3.cam([lerp(-96, -112, u), -30, lerp(340, 392, u)], [32, -122 - 6 * u, 0], 840); k.quake(t, 20 * Math.exp(-t * 7)); k.field({ dark: 0.45 }); crater(60, t, 1.25); wave(60, t, 1.2, 4); him(f, S.L, t, { aura: 0.5, tall: 1.1 }); k.puff([60, 0, -14], t / 0.9, 1.15, 16); chunks(60, t, 1); them(v, S.V); k.puff([60, 0, 40], t / 0.7, 0.55, 7); flash(t, 0.09, WHT, 0.45); k.vig(0.5);
}
// ---- he's up there, they're down here: the storm of ki, then the big one. (These are the real shots, wherever they are) ----
const place = (Q, x, y, z = 0) => [Q.D * (x - Q.cx), y - Q.gy, z];
const shots = (f, big) => projectiles.filter(p => p.owner === f && (big ? p.bigKi : p.ultHit && !p.bigKi && p.color === KI_YELLOW));
const storm = (Q, t) => { for (const p of shots(Q.f)) { const z = (hash(p.vx * 0.37 + p.vy * 0.11) - 0.5) * 90, m = Math.hypot(p.vx, p.vy) || 1, a = place(Q, p.x, p.y, z), b = place(Q, p.x - p.vx / m * 78, p.y - p.vy / m * 78, z * 0.8), q = IK3.P(a); if (!q.on || q.k > 14) continue; IK3.trail(a, b, 17, GOLD, 0.95); k_dot(q, 8); } };
const k_dot = (q, r) => { const R = Math.min(120, r * q.k); G().glow(q.x, q.y, R * 2.6, R * 2.6, GOLD, 0.7); ctx.save(); ctx.fillStyle = HOT; ctx.beginPath(); ctx.arc(q.x, q.y, R, 0, TAU); ctx.fill(); ctx.fillStyle = WHT; ctx.beginPath(); ctx.arc(q.x, q.y, R * 0.6, 0, TAU); ctx.fill(); ctx.restore(); };
const pelted = (t, n = 7) => { const k = G(); for (let i = 0; i < n; i++) { const w = t * 9 + i / n, s = Math.floor(w), u = w - s, x = 60 + (hash(s * 3.1 + i * 7.7) - 0.5) * 130, z = (hash(s * 5.3 + i * 2.9) - 0.5) * 80, q = IK3.P([x, -4 - 14 * hash(s + i), z]); if (!q.on) continue; k.spark(q, u, 0.5 * Math.min(2.4, q.k) * 0.45, COLS); if (i < 4) k.puff([x, 0, z], u, 0.3, 4); } };
function barrage(Q, a) {
  const { f, v } = Q, k = G(), t = a.t, bt = t - RUSH.riseT, lp = place(Q, f.x, f.y), S = { p: lp, yaw: Q.D * f.face >= 0 ? 0 : PI, rot: 0, ps: null }, j = Math.sin(t * 58), firing = bt > 0, hit = bt - 0.24, V = down(hit > 0 ? 3 + 3 * Math.sin(t * 71) : 0, t);
  S.ps = firing ? P({ lean: 0.34 + 0.05 * j, bob: -2, legA: [0.75, 1.15], legB: [0.1, 0.9], armA: [0.42 + 0.34 * Math.sin(t * 47), -0.1 * j] }) : mixP(L_.hang, P({ lean: -0.1, bob: 0, legA: [0.2, 0.3], legB: [-0.2, 0.5], armA: [-0.5, -0.4] }), out(cl(0, 0.1, t)));
  if (bt < RUSH.barrage * 0.42) {                                      // from down beside them, looking up at it coming
    WIDE = 0.75; IK3.cam([150, -14, 250], [44, lerp(-110, -162, io(cl(0, RUSH.riseT, t))), 0], 505); k.quake(t, firing ? 5 : 2); k.field({ dark: 0.55 }); crater(60, 1, 1.25); if (!firing) k.zips(lp, [GR[0], GR[1] + 60, 0], 0.9, 1.4, 0, GOLD); const q = IK3.P(add(lp, [0, -50, 0])); if (firing) { k.glow(q.x, q.y, 460, 460, GOLD, 0.5); k.burstLines(q, 26, 0.2, [GOLD, WHT], t); }
    const b = him(f, S, t, { aura: 0.6, tall: 1.3 }); if (firing && b && b.hA) k_dot({ x: b.hA.x, y: b.hA.y, k: b.S }, 9 + 5 * hash(Math.floor(t * 50))); them(v, V); storm(Q, t); if (hit > 0) pelted(t);
  } else {                                                             // over his shoulder, straight down onto them
    const u = cl(RUSH.barrage * 0.42, RUSH.barrage, bt); WIDE = 0.85; IK3.cam([lp[0] - 78 + 14 * u, lp[1] - 236, 112 - 14 * u], [34, lp[1] * 0.42, 0], 660); k.quake(t, 6 + 3 * u); k.field({ dark: 0.5 }); crater(60, 1, 1.25 + 0.4 * u); const q = IK3.P([60, -10, 0]); k.glow(q.x, q.y, 420, 300, GOLD, 0.6); them(v, V); pelted(t, 10); storm(Q, t); const b = him(f, S, t, { aura: 0.45 }); if (b && b.hA) k_dot({ x: b.hA.x, y: b.hA.y, k: b.S }, 9 + 5 * hash(Math.floor(t * 50)));
  }
  k.vig(0.5);
}
function ball(Q, a) {
  const { f, v } = Q, k = G(), t = a.t, u = cl(0, RUSH.ballCharge, t), lp = place(Q, f.x, f.y), wide = u > 0.46, S = { p: lp, yaw: Q.D * f.face >= 0 ? 0 : PI, rot: 0, ps: live(P({ lean: lerp(-0.12, -0.3, u), bob: -2, legA: [0.8, 1.2], legB: [-0.2, 0.9], armA: [1.15 + 0.25 * u, 0] }), t * 9, 0.8) }; WIDE = 0.75;
  if (!wide) IK3.cam([lp[0] + 62 - 40 * u, lp[1] - 34, 204 - 60 * u], [lp[0] + 28, lp[1] - 58, 0], 900); else { const w = cl(0.46, 1, u); IK3.cam([150 - 10 * w, -14, 250 - 12 * w], [44, -162, 0], 505); }
  k.quake(t, 2 + 11 * u * u); k.field({ dark: 0.55 + 0.2 * u }); if (wide) { crater(60, 1, 1.6); k.rocks(t * 2, u); } const c = add(lp, [44 + 30 * u, -58, 6]), q = IK3.P(c), r = (5 + 51 * Math.pow(u, 1.15)) * q.k * (1 + 0.04 * Math.sin(t * 90)); k.glow(q.x, q.y, r * 5 + 60, r * 5 + 60, GOLD, 0.6); k.burstLines(q, 34, 0.3 * u, [WHT, GOLD, AMB], t);
  if (wide) them(v, down(0, t), { filter: 'brightness(1.2)' }); him(f, S, t, { aura: 0.6 + 0.3 * u, tall: 1.3, bolts: 3, eye: wide ? 0 : 0.9 });
  for (let i = 0; i < 18; i++) { const g = 1 - (t * 2.6 + hash(i * 3.1)) % 1, n = hash(i * 7.3) * TAU; k.lens(q.x + Math.cos(n) * (r + g * 210), q.y + Math.sin(n) * (r + g * 210), 60 * g, 4 * (1 - g) + 0.5, n, HOT, 0.9); } FX3.orb(q.x, q.y, r, { col: GOLD, rings: 3, speed: 3, floor: false }); for (let i = 0; i < 4; i++) { const n = hash(Math.floor(t * 26) + i * 9) * TAU; IK3.bolt(q.x + Math.cos(n) * r * 0.8, q.y + Math.sin(n) * r * 0.8, q.x + Math.cos(n) * r * 1.8, q.y + Math.sin(n) * r * 1.8, HOT, 2.4, i + Math.floor(t * 26)); } k.vig(0.5);
}
function falling(Q, b) {                                               // sent: from beside them on the floor, it's all there is
  const { f, v } = Q, k = G(), lp = place(Q, f.x, f.y), c = place(Q, b.x, b.y, 4), far = Math.max(0, -c[1] - 30), n = cl(330, 0, far); WIDE = 0.8; IK3.cam([140 - 6 * n, -14, 238 - 40 * n], [lerp(44, 52, n), lerp(-162, -96, io(n)), 0], 505 + 120 * n); k.quake(n * 3, 5 + 14 * n); k.field({ dark: 0.6 }); crater(60, 1, 1.6); k.rocks(n * 2, 1); him(f, { p: lp, yaw: Q.D * f.face >= 0 ? 0 : PI, rot: 0, ps: L_.cross }, n, { aura: 0.6, tall: 1.2 });
  const q = IK3.P(c), r = 58 * q.k; k.zips(add(c, [0, 52, 0]), add(lp, [40, 0, 0]), 0.8, 2.6, 0, GOLD); k.glow(q.x, q.y, r * 5, r * 5, GOLD, 0.7); k.burstLines(q, 40, 0.4, [WHT, GOLD, AMB], n); them(v, down(0, n), { filter: `brightness(${1.2 + 0.9 * n})` }); FX3.orb(q.x, q.y, r, { col: GOLD, rings: 3, speed: 4, floor: false }); wave(60, 0.12 + 0.3 * n, 0.8 * n + 0.1); k.vig(0.4); k.fill(WHT, smo(0.72, 1, n));
}

// ================ WHEN ================
const solo = (f, w) => !fighters.some(o => o !== f && o !== w && !o.minion && !o.out && !o.dead && !(o.halo > 0));
MT3.can = () => !MT3.bad && !pixelMode && !sketch && !!GOC.kit && !GOC.bad && IK3.ok();
let seen = null;                                                       // (the ball's on its own once he's thrown it: whose it was, and at whom. Only for drawing)
function now() {
  if (ult && ult.def.rush && AT[ult.phase]) return { f: ult.user, v: ult.target, cx: ult.baseX, gy: ult.baseY, D: ult.dir, U: ult, ph: ult.phase };
  for (const f of fighters) {
    const a = f.action; if (a && a.type === 'kiBarrage' && a.target && a.target.respawnTimer <= 0 && fighters.includes(a.target)) { const v = a.target, gy = a.pinY ?? v.y, Q = { f, v, cx: (a.pinX ?? v.x) - a.dir * 60, gy, D: a.dir, a, ph: a.phase }; seen = { ...Q, a: null, ph: 'falling' }; return Q; }
    if (seen && seen.f === f && seen.v.respawnTimer <= 0 && a && a.type === 'land' && seen.v.action && seen.v.action.downed) { const b = shots(f, true)[0]; if (b) return { ...seen, b }; }
  }
  return null;
}
function draw(Q) {
  const { f, v, U, ph } = Q, c0 = ctx; G().use({ f, v, F: Q.D, a: { home: { vx: Q.cx } } }); IK3.jobs = []; WIDE = 1; ctx = sctx; ctx.save(); ctx.globalAlpha = 1;
  try { ctx.beginPath(); ctx.rect(-OX - 1, -OY - 1, SW + 2, SH + 2); ctx.clip();
    if (ph === 'talk') talk(f, v, U); else if (ph === 'flurry2') flurry(f, v, U); else if (ph === 'kickL' || ph === 'kickR') kick(f, v, U, ph); else if (ph === 'pop') pop(f, v, U); else if (ph === 'grab' || ph === 'swing') swing(f, v, U, ph); else if (ph === 'throw') hurl(f, v, U); else if (ph === 'settle') settle(f, v, U); else if (ph === 'barrage') barrage(Q, Q.a); else if (ph === 'ball') ball(Q, Q.a); else falling(Q, Q.b);
  } finally { ctx.restore(); ctx = c0; IK3.jobs = []; D3.pend = null; }
}
// (the SLAM's impact frame is in HIS gold: it goes by who hit them last, and this move never says)
const imp0 = drawImpactFrame; drawImpactFrame = function () {
  const v = ult && ult.def.rush ? ult.target : null; if (!v) return imp0(); const by = v.lastHitBy, when = v.lastHitAt; v.lastHitBy = ult.user; v.lastHitAt = time;
  try { imp0(); } finally { v.lastHitBy = by; v.lastHitAt = when; }
};
const hud0 = drawHUD; drawHUD = function () {
  const Q = MT3.can() ? now() : null; if (!Q || !solo(Q.f, Q.v)) return hud0();
  try { draw(Q); } catch (e) { console.warn(e); MT3.bad = true; MT3.err = e; hud0(); }
};
}
