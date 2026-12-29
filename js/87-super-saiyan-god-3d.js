'use strict';
// ---------------- LANCE: SUPER SAIYAN GOD (his comeback) - IN 2.5D ----------------
// The very same comeback, on the same music and the same beats (SSG in 08-transforms.js), seen through a camera of its own:
//   0 - 4.85   ALL HOPE LOST: hanging there, the colour gone out of everything, shaking harder and harder
//   4.85       SUPER SAIYAN GOD - the colour comes back, red
//   8.1        THE COMBOS: the two of them are the CLASHES' lines of light (79-clash-light.js) - his god-red, theirs their own - tearing off opposite ways,
//              turning round and slamming together all over the stage. Every few passes there's a blow that's HELD, and there they are, solid: fist against
//              fist, the flying kick, the flurry into the uppercut, the vanish and the elbow, the ki struggle, the double axe-handle that spikes them.
//              (10.26, 10.58, 10.94, 11.7 and 12.0 are the song's own hits: the uppercut, the elbow, the struggle, the spike, the floor)
//   12.64      he grabs them, up as high as he can go... and DOWN (all that is still stepSsgCut, to the letter: the slam, what it does, the end)
// Where they are is worked out from the time alone (SG3.at), so a line is simply everywhere they've just been, and it's the same on every computer.
// 1 v 1 the other one's held from the start (it takes the whole screen, so they can't be left walking about blind). With anyone else still fighting
// nobody has to stop: the same combos, lines and all, on the stage. No 3D: the same.
const SG3 = { bad: false };
{
const P = o => pose(o), cl = (a, b, t) => clamp((t - a) / (b - a), 0, 1), PI = Math.PI, TAU = PI * 2, io = u => u * u * (3 - 2 * u), out = u => 1 - Math.pow(1 - u, 3);
const { add, sub, mul, smo } = R3.kit, G = () => GOC.kit, K = UIK.keys.K, C = SSG, FIN = C.slamAt - C.dive - C.climb;
const RED = '#ff3b3b', DEEP = '#ff1f24', EMB = '#ff8a3a', HOT = '#ffd9a8', WHT = '#ffffff', COLS = [WHT, HOT, RED];
const GODLINE = { c: '#ff1c22', core: '#fff1dc', fx: 'bolt', arc: '#ff7a2a', hot: '#ffe9c0' };   // HIS LINE: god ki, embers crackling along it
{ const b0 = clashBeamOf; clashBeamOf = function (p) { return p && p.action && p.action.type === 'sgCut' && p.action.god ? GODLINE : b0(p); }; }   // (only in here: the ordinary clashes keep his gold)

// ================ THE COMBOS: every place they meet ================
// t: when. p: where (feet; 0 = the middle of the stage, y down from the floor, z toward us). k: a blow that's held, for h seconds (none: they go straight
// through each other). s: which way he's hitting (1 = right). big: how much of the damage. yaw / near: the camera on it
const NODE = [
  { t: 8.1, p: [0, 0, 0], k: 'start', h: 0, s: 1, yaw: -0.5 },
  { t: 8.47, p: [0, -120, 0], k: 'fist', h: 0.2, s: 1, yaw: 0.3, near: 215 },
  { t: 8.92, p: [-190, -210, -60], s: -1, yaw: -0.25 }, { t: 9.15, p: [170, -70, 50], s: 1, yaw: -0.5 },
  { t: 9.42, p: [-50, -190, 0], k: 'kick', h: 0.17, s: 1, yaw: -0.45, near: 235 },
  { t: 9.79, p: [210, -230, -70], s: -1, yaw: 0.2 },
  { t: 10.0, p: [20, -60, 0], k: 'flurry', h: 0.39, s: 1, yaw: 0.45, near: 218 },
  { t: 10.58, p: [0, -400, 0], k: 'vanish', h: 0.13, s: -1, yaw: 0.05, near: 235 },
  { t: 10.94, p: [0, -150, 0], k: 'beam', h: 0.36, s: 1, yaw: -0.3, near: 400 },
  { t: 11.5, p: [-190, -110, 60], s: -1, yaw: 0.2 },
  { t: 11.7, p: [70, -300, 0], k: 'axe', h: 0.09, s: 1, yaw: 0.4, near: 262 },
  { t: 12.0, p: [110, 0, 0], k: 'floor', h: 0.09, s: 1, yaw: 0.1, near: 330 },
  { t: 12.2, p: [-80, -110, 45], s: 1, yaw: -0.15 }, { t: 12.34, p: [130, -170, -40], s: -1, yaw: -0.25 }, { t: 12.48, p: [-50, -90, 30], s: 1, yaw: -0.15 },
  { t: FIN, p: [0, -70, 0], k: 'grab', h: 9, s: 1, yaw: 0.1, near: 300 },
];
const UPPER = 10.26, GAP = { fist: [47, 47], kick: [K.side.reach - 6, 0], flurry: [44, 10], vanish: [38, 0], beam: [170, 170], axe: [16, 0], floor: [60, 0], grab: [24, 10], start: [170, 150] };
NODE.forEach((n, i) => {                                                // where each of them is as it lands
  const g = GAP[n.k] || [14, 14]; n.i = i; n.h = n.h || 0; n.L = add(n.p, [-n.s * g[0], n.k === 'axe' ? -74 : n.k === 'floor' ? -120 : n.k === 'start' ? -150 : 0, 6]); n.V = add(n.p, [n.s * g[1], 0, 0]);
  n.L1 = n.L; n.V1 = n.V;                                               // ...and by the time it lets go
  if (n.k === 'fist') { n.V1 = add(n.V, [26, -6, 0]); n.L1 = add(n.L, [10, 0, 0]); } if (n.k === 'kick') { n.V1 = add(n.V, [22, -8, 0]); n.L1 = add(n.L, [16, -5, 0]); } if (n.k === 'flurry') { n.V1 = add(n.V, [10, -96, 0]); n.L1 = add(n.L, [14, -34, 0]); }
  if (n.k === 'vanish') n.V1 = add(n.V, [n.s * 14, 6, 0]); if (n.k === 'beam') n.V1 = add(n.V, [18, -4, 0]); if (n.k === 'axe') n.V1 = add(n.V, [0, 26, 0]);
});
const soft = y => y > -12 ? -12 * Math.exp(-(y + 12) / 12) : y;         // (skims the floor, never goes through it)
NODE.forEach((n, i) => {                                                // the way from each to the next: off opposite ways, round, and back in
  const m = NODE[i + 1]; if (!m) return; const d = m.t - n.t - n.h, R = clamp(110 + 900 * d, 170, 430), h = q => hash(i * 7.3 + q), a = (h(1) - 0.35) * 1.5, b = (h(2) - 0.4) * 1.5, z = (i % 2 ? 1 : -1) * R * 0.55, L = m.L, V = m.V;
  const go = (s, a_, z_, r) => [s * Math.cos(a_) * r, -Math.sin(a_) * r * 0.8, z_];
  n.cL = [add(n.L1, go(-n.s, a, z, R)), add(L, go(-m.s, b, -z * 0.6, R * 0.9))]; n.cV = [add(n.V1, go(n.s, 0.35 - a * 0.6, -z, R)), add(V, go(m.s, 0.3 - b * 0.6, z * 0.6, R * 0.9))];
  if (i === 0) { n.cL = [[-250, -230, 60], [-150, -80, 40]]; n.cV = [[290, -60, -50], [170, -210, -30]]; }
  if (n.k === 'flurry') { n.cV = [add(n.V1, [10, -170, 0]), add(V, [40, 130, 0])]; }                   // (the uppercut: straight up)
  if (n.k === 'axe') { n.cV = [add(n.V1, [6, 90, 0]), add(V, [0, -90, 0])]; n.cL = [add(n.L1, [-190, -120, 90]), add(L, [-150, -150, -40])]; }   // (the spike: straight down)
});
const bez = (A, a, b, B, u) => { const v = 1 - u, c = [v * v * v, 3 * v * v * u, 3 * v * u * u, u * u * u], r = [0, 1, 2].map(k => c[0] * A[k] + c[1] * a[k] + c[2] * b[k] + c[3] * B[k]); r[1] = soft(r[1]); return r; };
const mix3 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
const nodeAt = T => { let i = 0; while (i < NODE.length - 1 && NODE[i + 1].t <= T) i++; return NODE[i]; };
// how they get through a held blow: 0 (just landed) to 1
const slide = (n, h) => n.k === 'fist' ? out(cl(0.09, n.h, h)) : n.k === 'flurry' ? out(cl(UPPER - n.t, n.h, h)) : n.k === 'beam' ? cl(0.3, n.h, h) : out(cl(0, n.h || 1, h));
function at(T) {
  const n = nodeAt(T), m = NODE[n.i + 1], h = T - n.t; if (h <= n.h || !m) { const u = n.k ? slide(n, h) : 0; return { n, m, h, on: true, L: mix3(n.L, n.L1, u), V: mix3(n.V, n.V1, u), seen: n.k && n.k !== 'start' ? 1 : 0 }; }
  const u = cl(n.t + n.h, m.t, T), since = h - n.h, to = m.t - T; return { n, m, h, u, on: false, L: bez(n.L1, ...n.cL, m.L, u), V: bez(n.V1, ...n.cV, m.V, u), seen: Math.max(n.k ? 1 - smo(0.01, 0.06, since) : 0, m.k ? 1 - smo(0.012, 0.05, to) : 0) };
}
Object.assign(SG3, { at, NODE });

// ---- how they look in each one ----
const mixP = (a, b, u) => { const o = lerpPose(a, b, u), x = a.k3, y = b.k3; if (x || y) { o.k3 = {}; for (const q in x || y) o.k3[q] = lerp(x ? x[q] : 0, y ? y[q] : 0, u); } return o; };
const live = (ps, T, k = 1) => ({ ...ps, lean: ps.lean + 0.025 * k * Math.sin(T * 5.2), bob: ps.bob + 1.3 * k * Math.sin(T * 5.9), armA: [ps.armA[0] + 0.05 * k * Math.sin(T * 4.7), ps.armA[1]], armB: ps.armB && [ps.armB[0] + 0.05 * k * Math.sin(T * 4.3 + 1), ps.armB[1]] });
const L_ = {
  limp: P({ lean: 0.55, bob: 0, legA: [0.15, 0.35], legB: [-0.05, 0.45], armA: [0.05, 0.25] }), clench: P({ lean: 0.2, bob: -8, legA: [0.55, 0.6], legB: [-0.5, 0.55], armA: [0.5, -1.2] }),
  roar: P({ lean: -0.38, bob: -10, legA: [0.85, 0.6], legB: [-0.85, 0.5], armA: [-1.35, -0.8] }), ready: P({ lean: 0.3, bob: -12, legA: [0.9, 0.9], legB: [-0.8, 0.5], armA: [-0.6, -1.5] }),
  dash: P({ lean: 1.0, bob: -4, legA: [-0.3, 0.2], legB: [-0.55, 0.3], armA: [-1.3, -0.3] }), cross: P({ lean: 0.5, bob: -8, legA: [0.9, 0.9], legB: [-0.9, 0.2], armA: [1.62, 0] }), gut: P({ lean: 0.72, bob: -14, legA: [1.2, 1.2], legB: [-0.9, 0.5], armA: [1.4, 0.1] }),
  hook: P({ lean: 0.55, bob: -8, legA: [0.7, 0.6], legB: [-1.0, 0.3], armA: [1.95, -0.35] }), crouch: P({ lean: 0.7, bob: -26, legA: [1.4, 1.9], legB: [-0.6, 1.4], armA: [0.1, -1.0] }), upper: P({ lean: -0.2, bob: 0, legA: [0.8, 0.9], legB: [-0.4, 0.2], armA: [2.8, -0.12] }),
  elbow: P({ lean: 0.45, bob: -4, legA: [0.8, 0.9], legB: [-0.6, 0.4], armA: [1.5, -2.3] }), ki: P({ lean: 0.3, bob: -8, legA: [0.8, 0.6], legB: [-0.75, 0.3], armA: [1.57, 0] }), over: P({ lean: -0.55, bob: 0, legA: [0.6, 1.4], legB: [0.1, 1.2], armA: [3.2, -0.3] }), smash: P({ lean: 0.95, bob: 0, legA: [0.3, 1.5], legB: [-0.3, 1.2], armA: [0.9, 0.05] }),
  carry: P({ lean: -0.2, bob: 0, legA: [0.2, 0.3], legB: [-0.3, 0.5], armA: [2.95, -0.1] }), dive: P({ lean: 0, bob: 0, legA: [0.2, 0.2], legB: [-0.25, 0.4], armA: [3.1, 0] }), rise: P({ lean: 0.5, bob: -24, legA: [1.3, 1.7], legB: [-0.5, 1.5], armA: [1.0, -0.4] }), stand: P({ lean: -0.02, bob: -6, legA: [0.5, 0.35], legB: [-0.5, 0.25], armA: [0.45, -0.7] }),
};
const V_ = {
  stand: P({ lean: 0.06, bob: -5, armA: [0.5, -0.9], armB: [-0.2, -0.7], legA: [0.42, 0.3], legB: [-0.42, 0.25] }), huh: P({ lean: -0.14, bob: -5, armA: [1.0, -1.3], armB: [0.8, -1.5], legA: [0.5, 0.35], legB: [-0.6, 0.25] }), shy: P({ lean: -0.36, bob: -9, armA: [1.7, -1.4], armB: [1.4, -1.5], legA: [0.55, 0.4], legB: [-0.8, 0.3] }),
  jab: P({ lean: 0.5, bob: -8, armA: [1.6, 0], armB: [0.2, -1.8], legA: [0.95, 0.8], legB: [-0.9, 0.2] }), head: P({ lean: -0.75, bob: -3, armA: [1.5, -0.4], armB: [-0.9, 0.3], legA: [0.8, 0.3], legB: [0.1, 0.7] }), fold: P({ lean: 1.05, bob: -4, armA: [1.9, -0.1], armB: [1.6, -0.2], legA: [1.35, 0.3], legB: [1.0, 0.35] }),
  rib: P({ lean: 0.75, bob: -8, armA: [1.6, -0.2], armB: [1.1, -0.6], legA: [0.7, 0.5], legB: [-0.3, 0.8] }), whirl: P({ lean: 0.4, bob: -5, armA: [-1.5, 0.4], armB: [2.4, -0.4], legA: [1.1, 0.7], legB: [-0.8, 0.9] }), arch: P({ lean: -0.65, bob: 0, armA: [-0.8, 0.2], armB: [-1.2, 0.2], legA: [0.3, 0.3], legB: [-0.5, 0.9] }),
  splay: P({ lean: -0.4, bob: 0, armA: [2.3, -0.2], armB: [-2.1, 0.2], legA: [1.1, 0.3], legB: [-0.8, 0.6] }), ki: P({ lean: 0.2, bob: -8, armA: [1.57, 0], armB: [1.5, 0.05], legA: [0.8, 0.6], legB: [-0.8, 0.3] }), push: P({ lean: -0.3, bob: -14, armA: [1.5, -0.3], armB: [1.4, -0.3], legA: [0.9, 0.9], legB: [-0.9, 0.5] }), laid: P({ lean: 0, bob: 0, armA: [-0.9, 0.5], armB: [1.1, -0.5], legA: [0.35, 0.5], legB: [-0.35, 0.3] }),
};
const TAKE = [V_.head, V_.rib, V_.whirl, V_.arch, V_.fold], FLL = [[L_.cross, 0], [K.mid.s, 12], [L_.hook, 0], [L_.gut, -4], [K.high.s, 8], [L_.cross, 2]], EVERY = 0.044;
// yaw: 0 = facing right. rot: tipped over (radians)
function held(n, h, T) {
  const r = n.s > 0 ? 0 : PI, l = r ? 0 : PI, L = { yaw: r, rot: 0, d: [0, 0, 0] }, V = { yaw: l, rot: 0, d: [0, 0, 0] }, u = cl(0, n.h, h);
  if (n.k === 'fist') { const w = cl(0.08, 0.13, h); L.ps = mixP(L_.cross, L_.gut, 0.5 * w); V.ps = mixP(V_.jab, V_.head, out(w)); V.rot = 0.2 * w; const j = Math.sin(T * 190) * 2.4 * (1 - w); L.d = [j, 0, 0]; V.d = [-j, 0, 0]; }
  else if (n.k === 'kick') { L.ps = K.side.s; V.ps = mixP(V_.rib, V_.fold, out(cl(0, 0.05, h))); V.rot = 0.12; }
  else if (n.k === 'flurry') { const up = T >= UPPER; if (!up) { const i = Math.floor(h / EVERY), q = h / EVERY - i, f = FLL[i % FLL.length]; L.ps = f[0]; L.d = [-f[1] + 6 * q, 0, i % 2 ? 9 : -9]; V.ps = mixP(TAKE[(i + 4) % 5], TAKE[i % 5], out(cl(0, 0.5, q))); V.d = [5 * Math.exp(-q * 3), 0, 0]; } else { const w = out(cl(UPPER, UPPER + 0.04, T)); L.ps = mixP(L_.crouch, L_.upper, 0.35 + 0.65 * w); V.ps = mixP(V_.fold, V_.arch, w); V.rot = 0.5 * w; } }
  else if (n.k === 'vanish') { L.ps = L_.elbow; V.yaw = r; V.ps = mixP(V_.huh, V_.arch, out(cl(0, 0.05, h))); V.rot = 0.25 * out(u) * -n.s; }                    // (they never saw him: he's behind them)
  else if (n.k === 'beam') { const j = Math.sin(T * 160); L.ps = live(L_.ki, T * 3); L.d = [j, 0, 0]; V.ps = mixP(V_.ki, V_.push, cl(0.08, 0.3, h)); V.d = [j * 1.6, 0, 0]; }
  else if (n.k === 'axe') { L.ps = mixP(L_.over, L_.smash, out(cl(0, 0.035, h))); V.ps = V_.fold; V.rot = 0.5; }
  else if (n.k === 'floor') { L.ps = L_.smash; V.ps = V_.laid; V.rot = -PI / 2; V.d = [0, 41 - 24 * Math.sin(PI * u), 0]; }
  else { L.ps = L_.dash; V.ps = V_.splay; }
  return { L, V };
}
function look(T) {                                                      // both of them at a time: where, which way, doing what
  const S = at(T), n = S.on || S.h - S.n.h < 0.06 ? S.n : S.m, H = held(n, clamp(T - n.t, 0, n.h), T), J = { S, n };
  for (const w of ['L', 'V']) { J[w] = { ...H[w], p: add(S[w], H[w].d) }; if (!S.on) J[w].ps = n === S.m ? w === 'L' ? mixP(L_.dash, H.L.ps, 0.7) : H.V.ps : H[w].ps; } return J;
}

// ================ WHAT HAPPENS (the same on every computer, however it's drawn) ================
const solo = (f, w) => !fighters.some(o => o !== f && o !== w && !o.minion && !o.out && !o.dead && !(o.halo > 0));
const midOf = () => (stageL() + stageR()) / 2, orgOf = () => 640 + clamp(midOf() - 640, -140, 140);   // (the middle of the scene, on the stage: the same place the 2.5D stage is drawn from)
const BUSY = ['sgCut', 'sgWait', 'leeUlt', 'hL3Cut', 'uiTransform', 'ss1Cut', 'ssj2Cut', 'ultVictim', 'ultSeq'];
// [when, how much of it, a big one]: it all adds up to the six clashes' worth it always was
const HITS = [[8.47, 0.5, 1], [8.58, 0.5, 0], [8.92, 0.3, 0], [9.15, 0.3, 0], [9.42, 0.9, 1], [9.79, 0.3, 0], ...[0, 1, 2, 3, 4, 5].map(i => [10.0 + i * EVERY, 0.08, 0]), [UPPER, 0.6, 1], [10.58, 0.8, 1], [11.24, 0.8, 1], [11.5, 0.3, 0], [11.7, 0.5, 1], [12.0, 0.4, 1], [12.2, 0.2, 0], [12.34, 0.2, 0], [12.48, 0.2, 0]], SUM = HITS.reduce((s, h) => s + h[1], 0);
const lost = (f, v) => !v || !fighters.includes(v) || v.respawnTimer > 0 || v.out || v.dead;
const hold = (f, v) => { if (!v.action || v.action.type !== 'sgVictim') v.action = { type: 'sgVictim', t: 0, by: f }; v.shielding = false; v.vx = v.vy = 0; };
const step0 = stepSsgCut; stepSsgCut = function (f, a, dt) {
  const T = a.songT + dt / uiRealRate(), cx = midOf(), O = orgOf();
  if (a.solo === undefined) {                                           // 1 v 1: it's just the two of them, from the off
    const v = ssgVictimFor(f); a.solo = !!v && solo(f, v) && !(v.action && BUSY.includes(v.action.type));
    if (a.solo) { a.victim = v; hold(f, v); a.x0 = O + NODE[0].L[0]; a.y0 = STAGE.y + NODE[0].L[1]; f.x = a.x0; f.y = a.y0; f.face = 1; }
  }
  if (a.victim && !a.slammed && lost(f, a.victim)) { a.victim = null; a.solo = false; }
  const v = a.victim, full = a.solo && SG3.can();
  if (T < C.go || T >= FIN || v === null) {
    const slammed = a.slammed; if (T >= FIN && v && !a.ex) a.ex = [];   // (his own choreography is what NODE is now)
    step0(f, a, dt); if (a.solo && v && !a.slammed && f.action === a) { hold(f, v); if (T < C.go) { v.x = O + NODE[0].V[0]; v.y = STAGE.y; v.ground = true; v.onPlatform = null; v.face = -1; v.action.pose = T < C.scream ? V_.stand : V_.shy; } if (full && T < C.slamAt) shake = 0; }
    if (a.slammed && !slammed && a.solo) { cam.x = cx; cam.y = STAGE.y - 170; cam.z = 1; if (full) shake = 0; }
    if (a.slammed && a.solo) a.cam = { x: cx, y: STAGE.y - 170, z: 1, speed: 6 };
    return;
  }
  f.vx = f.vy = 0; a.songT = T;
  if (a.s0 === undefined) {
    if (v === undefined) { const w = ssgVictimFor(f); a.victim = w || null; if (!w) return; hold(f, w); }
    const w = a.victim; a.s0 = [f.x - O - NODE[0].L[0], f.y - STAGE.y - NODE[0].L[1]]; a.s1 = [w.x - O - NODE[0].V[0], w.y - STAGE.y - NODE[0].V[1]]; a.hitN = 0; sfx.whoosh(true); sfx.vanish(1);   // (wherever they really were: they come into it over the first rush)
  }
  const w = a.victim, J = look(T), k = 1 - io(cl(C.go, 8.42, T)), put = (g, S, o) => { g.x = O + S.p[0] + o[0] * k; g.y = Math.min(STAGE.y + S.p[1] + o[1] * k, STAGE.y); g.vx = g.vy = 0; g.face = Math.cos(S.yaw) >= 0 ? 1 : -1; g.ground = false; g.onPlatform = null; return { ...S.ps, spin: S.rot * g.face, raw: true }; };
  hold(f, w); a.pose = put(f, J.L, a.s0); w.action.pose = put(w, J.V, a.s1); a.beamFx = null;
  if (J.S.on && J.n.k === 'beam') { const h = J.S.h / J.n.h; a.beamFx = { lx: f.x + 38, ly: f.y - 64, vx: w.x - 38, vy: w.y - 64, mx: lerp((f.x + w.x) / 2, w.x - 34, h * h), my: f.y - 64, col: w.energy || '#9be7ff', k: h }; }
  a.cam = { x: clamp((f.x + w.x) / 2, cx - 300, cx + 300), y: STAGE.y - 260, z: 0.8, speed: 5 };
  while (a.hitN < HITS.length && T >= HITS[a.hitN][0]) {
    const [t, m, big] = HITS[a.hitN++], x = (f.x + w.x) / 2, y = w.y - 55; w.damage += C.clashFoe * powerOf(f) * C.moves.length * m / SUM; f.damage += C.clashSelf * C.moves.length * m / SUM; w.hitFlash = full ? 0 : 0.1;
    if (m > 0.1) { sfx.clash(!!big); sfx.hit(big ? 1 : 0.6); if (big) sfx.huge(); } else sfx.hit(0.5); if (t === 12.0) sfx.slam();
    if (full) continue;
    shake = Math.max(shake, big ? 22 : m > 0.1 ? 12 : 8); burst(x, y, [C.color, '#ffffff', '#ffb36b'], big ? 40 : 14, 0, PI, big ? 1000 : 600, { grav: 0 }); if (big) { camPunch = 1; ring(x, y); auraWaves.push({ x, y, t: 0, dur: 0.35, max: 200, color: C.color }); }
    if (t === 12.0) { cracks.push({ x: w.x, y: STAGE.y, life: 3, max: 3, seed: w.x, size: 2 }); dust(w.x, STAGE.y, 26, 2.8); }
  }
  while ((a.goN || 0) < NODE.length - 1 && T >= NODE[a.goN || 0].t + NODE[a.goN || 0].h) { a.goN = (a.goN || 0) + 1; if (a.goN % 2) sfx.whoosh(true); }   // (off they go)
  if (full) shake = 0;                                                  // (its own camera does the shaking)
};

// ================ THE LINES ================ (the clashes' own ribbons, crackle, fire and water, along any way they've been)
// way(len, N): N + 1 points of it on the screen, oldest first, over the last len seconds. k: how big things are there
function fluid(way, T, B, k, seed, o = {}) {
  const low = lowQuality(), N = low ? 14 : 28, tk = Math.floor(T * 40), S = pts => pts && pts.length > 3 ? pts.map(p => ({ x: p.x / k, y: p.y / k })) : null, w0 = o.w || 1, al = o.al ?? 1; if (al <= 0) return;
  const line = (len, jag = 0, n = N) => { const p = S(way(len, n)); if (p && jag) for (let j = 1; j < p.length - 1; j++) { p[j].x += (hash(j * 13 + tk * 7 + seed) - 0.5) * jag; p[j].y += (hash(j * 29 + tk * 3 + seed) - 0.5) * jag; } return p; };
  const trail = (len, w, c, a, jag) => { const p = line(len, jag); if (p) clashRibbon(p, w * w0, c, a * al); return p; };
  ctx.save(); ctx.scale(k, k); ctx.lineCap = ctx.lineJoin = 'round'; const c = sketch ? '#333333' : B.c;
  if (!o.still) trail(0.36, 6, c, 0.5); if (!sketch) { ctx.globalCompositeOperation = 'lighter'; trail(0.2, 74, c, 0.16); ctx.globalCompositeOperation = 'source-over'; } trail(0.17, 44, c, 0.24);
  if (B.fx === 'fire' && !sketch) { const p = line(0.17, 0, low ? 24 : 54); if (p) clashFire(p, B, tk + seed, low); } else if (B.fx === 'water' && !sketch) { const p = line(0.18); if (p) clashWater(p, B, T, tk + seed, low); }
  else { trail(0.16, 22, c, 0.95); if (!sketch) trail(0.13, B.coreW || 7, B.core, 1); }
  if (B.fx === 'bolt' && !sketch) { const z = trail(0.17, 9, B.arc, 0.95, 42); trail(0.15, 4, B.hot, 1, 30); if (z) for (let b = 0; b < (low ? 2 : 5); b++) { const s = z[2 + Math.floor(hash(b * 17 + tk * 5 + seed) * (z.length - 4))]; let an = hash(b * 7 + tk * 11 + seed) * TAU, x = s.x, y = s.y; ctx.strokeStyle = b % 2 ? B.hot : B.arc; ctx.lineWidth = 2.6; ctx.globalAlpha = 0.9 * al; ctx.beginPath(); ctx.moveTo(x, y); for (let m = 0; m < 4; m++) { an += (hash(b * 5 + m * 3 + tk) - 0.5) * 1.8; x += Math.cos(an) * 19; y += Math.sin(an) * 19; ctx.lineTo(x, y); } ctx.stroke(); } }
  const e = line(0.02); if (e && !sketch) { const q = e[e.length - 1]; clashGlowBall(q.x, q.y, 40, c, 0.85 * al); clashGlowBall(q.x, q.y, 17, WHT, 0.9 * al); }
  ctx.restore();
}
// (points on top of each other - they've stopped - are left out: a ribbon needs somewhere to go)
const wayOf = (pos, T, proj, from = C.go) => (len, n) => { const o = []; for (let j = 0; j <= n; j++) { const q = proj(pos(Math.max(from, T - len * (1 - j / n)))); if (!q) continue; const l = o[o.length - 1]; if (l && Math.hypot(q.x - l.x, q.y - l.y) < 0.8) continue; o.push(q); } return o; };
const beams = (f, v) => { const A = clashBeamOf(f), B0 = clashBeamOf(v), a = clashRgb(A.c), b = clashRgb(B0.c); if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) > 95) return [A, B0]; const B = { ...B0, core: WHT }; for (const k of ['c', 'mid', 'arc']) if (B[k]) B[k] = clashMix(B[k], 255, 0.58); return [A, B]; };   // (somebody else who's red: theirs goes pale)

// ---- ON THE STAGE (more than two of them, or no 3D): the lines in the world, and no body where there's only light ----
const onStage = f => { const a = f.action; return a && a.type === 'sgCut' && a.victim && a.s0 && a.songT >= C.go && a.songT < FIN + 0.1 && !lost(f, a.victim) && !(a.solo && SG3.can()) ? a : null; };
{ const d0 = drawClashLight; drawClashLight = function () {
    d0(); for (const f of fighters) { const a = onStage(f); if (!a) continue; const T = Math.min(a.songT, FIN), O = orgOf(), B = beams(f, a.victim), k = t => 1 - io(cl(C.go, 8.42, t)), pr = p => ({ x: O + p[0], y: STAGE.y + p[1] - 50 });
      const pos = (w, o) => t => { const p = at(t)[w]; return [p[0] + o[0] * k(t), p[1] + o[1] * k(t), 0]; }; ctx.save(); fluid(wayOf(pos('V', a.s1), T, pr), T, B[1], 1, 50); fluid(wayOf(pos('L', a.s0), T, pr), T, B[0], 1, 0);
      for (const n of NODE) { const q = pr(n.p), h = T - n.t; if (n.i && n.k !== 'grab') clashRing(q.x, q.y, h, 0.3, n.k ? 175 : 125, n.i % 2 ? (hash(n.i * 7) - 0.5) * 2.4 : null); } ctx.restore(); }
  }; }
{ const d0 = drawFighter; drawFighter = function (p) { for (const f of fighters) if (f === p || (f.action && f.action.victim === p)) { const a = onStage(f); if (a && a.songT < FIN) { const s = at(a.songT).seen; if (s < 0.5) return; } } return d0(p); }; }

// ================ THE SHOTS ================
let WIDE = 1, B_ = null;                                               // (WIDE: a real lens on him - whatever's nearer the camera is bigger. Smaller = more so)
const rollOf = S => (S.rot || 0) * (Math.cos(IK3.turn(S.yaw)) >= -0.0001 ? 1 : -1), lensOf = (S, r) => { const Q = IK3.C, q = IK3.P(add(S.p, [0, -50, 0])), x = (q.x - W / 2) / q.k, y = (q.y - H / 2) / q.k, c = Math.cos(r), n = Math.sin(r); return { D: Math.max(40, q.z * WIDE), px: (x * c + y * n) * WIDE, py: (y * c - x * n) * WIDE, ph: Math.asin(clamp(Q.cf[1], -1, 1)) * c }; };
const body = (p, S, o = {}) => { const r = rollOf(S); return G().man(p, S.p, S.yaw, S.ps, { ...o, rot: r, lens: lensOf(S, r) }); };
function god(f, S, T, o = {}) {
  const q = IK3.P(S.p), A = o.aura ?? 0.45, au = { col: DEEP, inner: '#ffb070', a: A, tall: o.tall || 1, wide: o.wide || 1, sparks: 14, t: T, bolts: o.bolts || 0, boltCol: HOT }; if (A > 0 && q.on) IK3.aura(q.x, q.y, q.k, au, -1);
  const b = body(f, S, { rim: A > 0.2 ? RED : undefined, shade: o.shade, filter: o.filter, al: o.al }); if (b && o.eye) IK3.eyes({ x: b.head.x, y: b.head.y, r: 12 * b.S * (b.head.s || 1), ch: 'LANCE', th: b.th }, RED, o.eye, o.eyeS || 1);
  if (A > 0 && q.on) IK3.aura(q.x, q.y, q.k, { ...au, a: A * 0.75 }, 1); return b;
}
const comp = (op, c, a = 1) => { if (a <= 0) return; ctx.save(); ctx.globalCompositeOperation = op; G().fill(c, a); ctx.restore(); };
const bars = k => { if (k <= 0) return; const h = 58 * k; ctx.fillStyle = '#000'; ctx.fillRect(-OX - 300, -OY - 300, SW + 600, h + OY + 300); ctx.fillRect(-OX - 300, H - h, SW + 600, h + OY + 300); };
const flash = (u, d, c = WHT, a = 1) => { if (u >= 0 && u < d) G().fill(c, a * (1 - u / d)); };
const wave = (x, t, s, n = 3, y = -2) => { for (let i = 0; i < n; i++) { const u = t / 0.6 - i * 0.14; if (u > 0 && u < 1) IK3.ring([x, y, 0], 26 + 480 * s * out(u), 14 * (1 - u), i % 2 ? HOT : RED, 1 - u); } };
const ash = (T, a) => IK3.motes(70, '#bdbdbd', a, 7, [18, 34, 6], [900, 620, 700], 3.4, [0, -170, 0]);
function crater(x, t, s) {                                              // the floor broken, still glowing red down in the cracks
  if (t < 0) return; const e = out(cl(0, 0.12, t)); ctx.save(); ctx.lineCap = ctx.lineJoin = 'round';
  for (const [w, c, o] of [[4.8, '#120a0c', 0.88], [1.7, RED, 0.85 * (1 - cl(0.2, 2.4, t))]]) { ctx.strokeStyle = c; ctx.globalAlpha = o; for (let i = 0; i < 17; i++) { const a = i / 17 * TAU + 0.3 * hash(i + 4), R = (62 + 84 * hash(i * 3 + 9)) * s * e; let l = null; for (let n = 0; n <= 4; n++) { const r = R * n / 4, b = a + (n ? 0.4 * (hash(i * 7 + n) - 0.5) : 0), q = IK3.P([x + Math.cos(b) * r, 0, clamp(Math.sin(b) * r, -145, 88)]); if (l && l.on && q.on) { ctx.lineWidth = Math.max(0.5, w * q.k * 0.45 * s * (1.15 - n / 5)); ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.lineTo(q.x, q.y); ctx.stroke(); } l = q; } } }
  ctx.restore();
}
const chunks = (x, t, s, n = 18) => { if (t < 0 || t > 1.2) return; for (let i = 0; i < n; i++) { const a = hash(i * 3.3) * TAU, v = (110 + 280 * hash(i * 5.1)) * s, y = -(280 + 420 * hash(i * 7.7)) * s * t + 760 * t * t; if (y > 4) continue; IK3.put(IK3.rock(i % 5, '#6a4a42'), [x + Math.cos(a) * v * t, y, Math.sin(a) * v * t * 0.6], { s: (0.08 + 0.18 * hash(i * 9.1)) * s, rx: t * 9 * hash(i), ry: i, rz: t * 7 }); } IK3.show({ dk: '#7a3030' }); };

// ---- 0 - 4.85: ALL HOPE LOST ----
const HOME = NODE[0].L, FOE = NODE[0].V, foeS = (ps, T, k = 1) => ({ p: FOE, yaw: PI, rot: 0, ps: live(ps, T, k) });
function hope(f, v, T) {
  const k = G(), br = cl(C.line, C.scream, T), sn = br * br, tr = Math.sin(T * 75) * 0.1 * sn + Math.sin(T * 41) * 0.04 * sn, S = { p: add(HOME, [Math.sin(T * 63) * 3 * sn, 20 - 20 * cl(0, 3, T) + 4 * Math.sin(T * 0.9), 0]), yaw: 0.15, rot: 0 };
  S.ps = mixP(live(L_.limp, T * 0.45, 2.2), L_.clench, sn); S.ps = { ...S.ps, lean: S.ps.lean + tr, armA: [S.ps.armA[0] + tr, S.ps.armA[1]] }; let b = null; const rate = 0.8 + 0.9 * br, ph = (T * rate) % 1, beat = Math.max(Math.exp(-ph * 18), 0.6 * Math.exp(-Math.max(0, ph - 0.18) * 18) * (ph > 0.18 ? 1 : 0));
  if (T < 1.75) {                                                       // hanging there, the whole stage dead below him
    const u = cl(0, 1.75, T); IK3.cam([HOME[0] + lerp(150, 96, io(u)), HOME[1] - 10 + 14 * u, lerp(330, 262, io(u))], [HOME[0] + 26, HOME[1] - 40, 0], 900); k.field({ dark: 0.5 }); ash(T, 0.6); body(v, foeS(V_.stand, T)); b = body(f, S, { shade: 0.25 });
  } else if (T < 3.25) {                                                // from behind him: who did it, stood there looking up
    const u = cl(1.75, 3.25, T); IK3.cam([HOME[0] - 104 + 12 * u, HOME[1] - 96 - 6 * u, 116 - 10 * u], [lerp(40, 60, u), -92, 0], 760); k.quake(T, 2 * sn); k.field({ dark: 0.55 }); ash(T, 0.6); body(v, foeS(V_.stand, T, 1.4)); b = body(f, S, { shade: 0.25 });
  } else {                                                              // right in on him: the shaking, the fist closing, red cracking off him
    const u = cl(3.25, C.scream, T), hd = add(S.p, [18 - 12 * sn, -76 - 8 * sn, 0]); WIDE = 0.75; IK3.cam([hd[0] + lerp(84, 58, u), hd[1] + lerp(30, 12, u), lerp(128, 88, io(u))], add(hd, [-4, 6, 0]), 860); k.quake(T, 1.5 + 8 * sn); k.field({ dark: 0.65 + 0.2 * u }); ash(T, 0.5); b = body(f, S, { shade: 0 });
  }
  comp('saturation', '#808080', 0.94 * cl(0, 0.35, T)); k.fill('#000000', 0.12 + 0.12 * beat); k.vig(0.72 + 0.2 * beat);   // (every bit of colour gone, the dark coming in like a slow heartbeat)
  if (b && sn > 0.02) {                                                 // ...except this
    const q = IK3.P(add(S.p, [0, -52, 0])), r = 60 + 110 * sn; k.glow(q.x, q.y, r * q.k, r * q.k, DEEP, 0.6 * sn * (0.8 + 0.2 * Math.sin(T * 34))); for (let i = 0; i < 26; i++) { const g = (T * (0.9 + hash(i)) + hash(i * 3.7)) % 1, w = IK3.P(add(S.p, [(hash(i * 5.1) - 0.5) * 100, 10 - 150 * g, (hash(i * 9.3) - 0.5) * 70])); if (!w.on || hash(i * 2.3) > sn * 1.4) continue; ctx.save(); ctx.globalAlpha = (1 - g) * 0.95; ctx.fillStyle = i % 3 ? RED : HOT; ctx.fillRect(w.x, w.y, 2.6 * w.k * 0.55, 6 * w.k * 0.55); ctx.restore(); }
    if (sn > 0.3) for (let i = 0; i < 4; i++) { const fr = Math.floor(T * 15) + i * 11; if (hash(fr) > sn) continue; const a = hash(fr + 3) * TAU, z = q.k * 34; IK3.bolt(q.x + Math.cos(a) * z * 0.5, q.y + Math.sin(a) * z, q.x + Math.cos(a) * z * 2, q.y + Math.sin(a) * z * 2.1, RED, 2.6, fr, 0.4); }
    IK3.eyes({ x: b.head.x, y: b.head.y, r: 12 * b.S * (b.head.s || 1), ch: 'LANCE', th: b.th }, RED, smo(4.35, 4.75, T), 1 + 0.6 * smo(4.5, 4.85, T));
  }
  flash(T, 0.25, '#000000');
}
// ---- 4.85 - 8.1: SUPER SAIYAN GOD ----
function scream(f, v, T) {
  const k = G(), t = T - C.scream, j = Math.sin(T * 61) * 0.035, e = out(cl(0, 0.5, t)), S = { p: add(HOME, [0, -6 * Math.sin(T * 2.2) - 14 * e, 0]), yaw: 0.2, rot: 0, ps: live({ ...L_.roar, lean: L_.roar.lean + j, armA: [L_.roar.armA[0] + j * 2, L_.roar.armA[1]] }, T * 1.5, 1.4) };
  const heart = () => IK3.P(add(S.p, [0, -52, 0])), rays = (q, a) => { k.glow(q.x, q.y, 760, 660, DEEP, 0.6 * a); k.burstLines(q, 44, 0.36 * a, [RED, EMB, HOT], T); }, tone = a => comp('multiply', '#ff7a66', a);
  if (T < 6.15) {                                                       // it all comes back at once - and round him
    const u = cl(C.scream, 6.15, T), g = lerp(-0.5, 0.55, io(u)), D = lerp(170, 300, out(u)); WIDE = 0.8; IK3.cam([HOME[0] + Math.sin(g) * D, HOME[1] + lerp(30, 6, u), Math.cos(g) * D], add(S.p, [0, -62, 0]), 860); k.quake(T, 26 * Math.exp(-t * 4) + 5); k.field({ dark: 0.35 }); tone(0.55); rays(heart(), 1); k.rocks(T, 0.8);
    god(f, S, T, { aura: 0.95, tall: 1.5 + 0.7 * Math.exp(-t * 3), wide: 1.15, bolts: 5, eye: 1, eyeS: 1.2, shade: 0 }); const q = heart(); for (let i = 0; i < 4; i++) { const w = t / 0.7 - i * 0.16; if (w > 0 && w < 1) FX3.ring3(q.x, q.y, 60 + 900 * out(w), 60 + 900 * out(w), 0, 26 * (1 - w), i % 2 ? WHT : RED, 1 - w); }
    if (t < 0.07) k.invert(); flash(t - 0.07, 0.3, WHT, 1);
  } else if (T < 7.3) {                                                 // the whole stage: red light on everything, and them, arm up against it
    const u = cl(6.15, 7.3, T); WIDE = 1; IK3.cam([lerp(250, 226, u), -34 - 6 * u, lerp(250, 226, u)], [lerp(-20, -34, u), -128, 0], 700); k.quake(T, 5 + 2 * u); k.field({ dark: 0.45 }); tone(0.6); rays(heart(), 0.75); wave(HOME[0], (T * 1.1) % 0.75, 0.9, 3); k.rocks(T, 0.9); god(f, S, T, { aura: 0.95, tall: 1.6, wide: 1.2, bolts: 4, eye: 1 }); body(v, { ...foeS(V_.shy, T * 2.4, 2), p: add(FOE, [6 * u + 1.5 * Math.sin(T * 47), 0, 0]) }, { rim: RED }); IK3.motes(40, EMB, 0.9, 3, [260, -60, 40], [900, 460, 500], 4, [0, -140, 0]);
  } else {                                                              // his face. Then he sets himself - and he's gone
    const u = cl(7.3, C.go, T), set = io(cl(7.55, 7.8, T)), hd = add(S.p, [2 + 16 * set, -92 + 10 * set, 0]); S.ps = mixP(S.ps, live(L_.ready, T * 3), set); WIDE = 0.72; IK3.cam([hd[0] + lerp(86, 128, set), hd[1] + 14, lerp(92, 176, set)], add(hd, [0, 8 + 14 * set, 0]), 860); k.quake(T, 4 + 5 * u); k.field({ dark: 0.65 }); tone(0.5); rays(heart(), 0.7); const b = god(f, S, T, { aura: 0.85, tall: 1.4, bolts: 3, eye: 1, eyeS: 1.2 + 0.5 * u, shade: 0 });
    if (b && u > 0.8) k.lens(b.head.x, b.head.y, 700 * Math.sin(PI * cl(0.8, 1, u)) + 1, 9, 0, HOT, 0.95);
  }
  k.vig(0.5, '30,0,0');
}
const said = T => { const a = smo(C.line, C.line + 0.15, T) * (1 - smo(C.lineEnd, C.lineEnd + 0.2, T)); if (a <= 0) return; const g = T >= C.scream, j = g ? 2.2 : 0; ctx.save(); ctx.globalAlpha = a; const s = 'I WILL NOT LET YOU DESTROY MY WORLD!', x = W / 2 + j * Math.sin(T * 71), y = H - 76 + j * Math.cos(T * 63); text(s, x + 3, y + 3, 28, '#0a0304', 'center'); text(s, x, y, 28, g ? '#ff5a4a' : '#e8e4e4', 'center'); ctx.restore(); };

// ---- 8.1 - 12.64: THE COMBOS ----
const waist = (S, w) => t => add(at(t)[w], [0, -50, 0]), proj = p => { const q = IK3.P(p); return q.on && q.k < 14 ? q : null; };
function eyeOn(T) {                                                     // one camera, that never cuts: out wide on the lines, and in on every blow
  const S = at(T), n = S.n, m = S.m || n, u = S.on ? 0 : io(S.u), near = (q, t0, t1) => q.k && q.near ? 1 - smo(t0, t1, Math.abs(T - clamp(T, q.t, q.t + q.h))) : 0, a = near(n, 0.02, 0.12), b = near(m, 0.0, 0.1), H1 = Math.max(a, b), D = lerp(lerp(560, n.near || 560, a), m.near || 560, b);
  const mid = q => add(mix3(q.k === 'start' ? [0, -60, 0] : q.L, q.k === 'start' ? [0, -60, 0] : q.V, q.k === 'axe' ? 0.6 : 0.5), [0, q.k === 'floor' ? -34 : -56, 0]), c = mix3(mid(n), mid(m), u); if (S.on && n.k === 'flurry') c[1] -= 60 * out(cl(UPPER, n.t + n.h, T)); const y = lerp(n.yaw, m.yaw, u) + (S.on ? 0.25 * S.h : 0.25 * n.h * (1 - u)); c[1] = lerp(Math.min(c[1], -130), c[1], H1);
  return { eye: [c[0] + Math.sin(y) * D, Math.min(c[1] + lerp(-14, 16, H1), -16), Math.cos(y) * D], at: c, H1, S };
}
function lineOf(w, T, o = {}) { const h = IK3.P(add(at(T)[w], [0, -50, 0])), k = clamp(h.k, 0.6, 3.4) * 0.62; fluid(wayOf(waist(null, w), T, proj), T, B_[w === 'L' ? 0 : 1], k, w === 'L' ? 0 : 50, o); }
const handOf = (b, S, s) => b && b.hA ? b.hA : IK3.P(add(S.p, [s * 34, -64, 0]));
function struggle(f, v, J, T, bl, bv) {                                 // THE KI STRUGGLE: the same light, out of their hands
  const k = G(), h = J.S.h, u = h / J.n.h, a = handOf(bl, J.L, 1), b = handOf(bv, J.V, -1), g = out(cl(0, 0.05, h)), m0 = lerp(0.5, 0.97, u * u) + 0.02 * Math.sin(T * 53), M = { x: lerp(a.x, b.x, m0), y: lerp(a.y, b.y, m0) }, z = IK3.P([0, -200, 0]).k * 0.62;
  const run = (p, q, sd) => (len, n) => Array.from({ length: n + 1 }, (_, j) => { const w = j / n * g, o = Math.sin(w * 13 - T * 46 + sd) * 5 * z * Math.sin(PI * w); return { x: lerp(p.x, q.x, w), y: lerp(p.y, q.y, w) + o }; });
  fluid(run(b, M, 2), T, B_[1], z, 50, { still: true, w: 1.5 }); fluid(run(a, M, 0), T, B_[0], z, 0, { still: true, w: 1.9 + 0.8 * u }); const r = (34 + 40 * u) * z; k.glow(M.x, M.y, r * 7, r * 7, DEEP, 0.7); k.glow(M.x, M.y, r * 2.6, r * 2.6, WHT, 0.9); k.burstLines(M, 40, 0.34 * g, COLS, T); k.spark(M, (T * 7) % 1, 0.7, COLS);
  if (h > 0.28) { k.spark(b, (h - 0.28) / 0.2, 1.5, COLS); k.fill(HOT, 0.55 * smo(0.28, 0.36, h)); }
}
function combos(f, v, T) {
  const k = G(), E = eyeOn(T), J = look(T), S = J.S, n = S.n, hot = Math.max(0, 1 - S.h / 0.13) * (n.i ? 1 : 0), big = !!n.k; WIDE = 0.75; ctx.translate(W / 2, H / 2); ctx.rotate(0.05 * hot * (n.i % 2 ? 1 : -1)); ctx.scale(1.1, 1.1); ctx.translate(-W / 2, -H / 2);
  IK3.cam(E.eye, E.at, 900); k.quake(T, (big ? 19 : 10) * hot + 1.5); k.field({ dark: 0.62 }); comp('multiply', '#c8505a', 0.35); k.fill('#0a0206', 0.18 + 0.3 * E.H1); if (T >= 12.0) crater(110, T - 12.0, 1.1);
  if (S.on && n.k && n.near) { const q = IK3.P(add(n.p, [0, -56, 0])); k.burstLines(q, 36, 0.26, [RED, HOT, B_[1].c], T); }
  // whoever's further off goes first: a line can go behind the other, or behind a body
  const far = w => IK3.P(add(S[w], [0, -50, 0])).z, order = far('L') > far('V') ? ['L', 'V'] : ['V', 'L']; let bl = null, bv = null;
  for (const w of order) {
    lineOf(w, T, { al: S.on && n.k ? 1 - smo(0, 0.12, S.h) : 1 }); if (S.seen <= 0.02) continue;
    if (w === 'L') { if (n.k === 'flurry' && S.on && T < UPPER + 0.03) for (let i = 3; i > 0; i--) { const q = look(Math.max(n.t, T - i * EVERY)); body(f, q.L, { tint: i % 2 ? EMB : RED, al: 0.5 - 0.11 * i, shade: 0 }); } bl = god(f, J.L, T, { aura: S.on ? 0.42 : 0, shade: 0.3 * S.seen, eye: S.on ? 1 : 0, al: S.seen < 1 ? S.seen : undefined }); }
    else bv = body(v, J.V, { al: S.seen < 1 ? S.seen : undefined, shade: 0.3 * S.seen, rim: S.on && S.h < 0.06 ? WHT : undefined, filter: S.on && S.h < 0.06 ? 'brightness(1.5)' : undefined });
  }
  if (S.on && n.k === 'beam') struggle(f, v, J, T, bl, bv);
  for (const m of NODE) {                                               // THE MEETINGS: the clashes' own ring of light, every time
    const h = T - m.t; if (!m.i || h < 0 || h > 0.32 || m.k === 'grab' || m.k === 'beam') continue; const q = IK3.P(add(m.p, [m.k === 'kick' ? 0 : m.k === 'vanish' ? -m.s * 10 : 0, m.k === 'floor' ? -6 : m.k === 'axe' ? -84 : -62, 12])); if (!q.on) continue; const z = clamp(q.k, 0.7, 3.4) * 0.6;
    ctx.save(); if (h < 0.09) clashGlowBall(q.x, q.y, (m.k ? 330 : 230) * z, 'rgba(255,240,215,1)', 0.75 * (1 - h / 0.09)); clashRing(q.x, q.y, h, 0.3, (m.k ? 235 : 165) * z, (hash(m.i * 7) - 0.5) * 2.4); ctx.restore(); k.spark(q, h / (m.k ? 0.24 : 0.17), (m.k ? 0.62 : 0.42) * z * 1.5, [WHT, HOT, m.i % 2 ? RED : B_[1].c]); if (m.k === 'kick' || m.k === 'vanish' || m.k === 'axe') k.shock(q, h / 0.28, 0.6, m.s, RED);
  }
  if (n.k === 'flurry') { const i = Math.floor(S.h / EVERY); if (T < UPPER) for (let j = 0; j < 3; j++) { const w = S.h - (i - j) * EVERY; if (i < j) continue; const q = IK3.P(add(n.p, [8 + 14 * (hash(i - j) - 0.5), -48 - 46 * hash((i - j) * 3.7), 12])); k.spark(q, w / 0.13, 0.55, COLS); } const h = T - UPPER; if (h >= 0 && h < 0.34) { const q = IK3.P(add(n.V, [-4, -96, 12])), z = q.k * 0.6; k.spark(q, h / 0.26, 1.1, COLS); ctx.save(); clashRing(q.x, q.y, h, 0.32, 250 * z, 1.2); ctx.restore(); k.lens(q.x, q.y, 1200, 26 * (1 - h / 0.34), PI / 2, HOT, 0.8); } }
  if (T >= 12.0) { const t = T - 12.0; k.puff([110, 0, -10], t / 0.6, 0.75, 13); chunks(110, t, 0.8, 12); wave(110, t, 0.9); }
  if (n.i === 0) { const q = IK3.P(add(HOME, [0, -52, 0])), h = S.h; if (q.on) { k.spark(q, h / 0.3, 1.1, COLS); k.shock(q, h / 0.34, 0.9, 1, RED); } flash(h, 0.12, HOT, 0.8); }
  k.vig(0.45); if (n.k && n.near && n.k !== 'beam' && S.h < 0.03 || T >= UPPER && T < UPPER + 0.03) k.invert();
}
// ---- 12.64: THE FINISH ----
const TOP = -900, coil = (t, r = 46) => { const u = cl(FIN, C.slamAt - C.dive, t), y = lerp(-70, TOP, 1 - Math.pow(1 - u, 2.2)), a = t * 26, R = r * Math.sin(PI * Math.min(1, u * 1.1)); return [Math.cos(a) * R, y, Math.sin(a) * R]; };
function climb(f, v, T, X0) {
  const k = G(), u = cl(FIN, C.slamAt - C.dive, T), p = [0, coil(T)[1], 0], ap = smo(0.78, 1, u), g = lerp(0.35, -0.5, io(u)), D = lerp(250, 330, u); WIDE = 0.8; IK3.cam([X0 + Math.sin(g) * D, p[1] + lerp(60, 150, u), Math.cos(g) * D], [X0, p[1] - lerp(70, 96, u), 0], 860); k.quake(T, 7); k.field({ dark: 0.6 }); comp('multiply', '#c8505a', 0.35); k.lines(26, T, 0.6 * (1 - ap), PI / 2, [WHT, RED, EMB], 9000, 0.85);
  const w = add(p, [X0, 0, 0]), way = (r, s) => wayOf(t => { const c = coil(t, r); return [X0 + c[0] * s, c[1] - 40, c[2] * s]; }, T, proj, FIN), z = clamp(IK3.P(w).k, 0.6, 3.4) * 0.6; fluid(way(46, -1), T, B_[1], z, 50, { al: 0.85, w: 0.8 }); fluid(way(46, 1), T, B_[0], z, 0);   // (their light, wound up in his)
  const gk = io(cl(0, 0.25, u)), L = { p: w, yaw: 0.25, rot: 0, ps: live(L_.carry, T * 4) }, V = { p: add(w, [lerp(34, 12, gk), lerp(-10, -112, gk), 0]), yaw: PI, rot: lerp(0, -1.35, gk), ps: live(V_.splay, T * 7, 3) }; body(v, V, { shade: 0 }); const b = god(f, L, T, { aura: 0.8, tall: 1.4, eye: 1, shade: 0, bolts: 3 });
  if (u < 0.2) { const q = IK3.P(add(V.p, [0, -50, 10])); k.spark(q, u / 0.2, 1, COLS); wave(X0, T - FIN, 0.8); } if (ap > 0 && b) { k.glow(b.head.x, b.head.y, 500 * ap, 420 * ap, DEEP, 0.7 * ap); k.glint(b.head.x, b.head.y, 1.3 * ap, ap); } k.vig(0.5, '30,0,0'); flash(T - FIN, 0.06, WHT, 0.5);
}
function dive(f, v, T, X0) {                                            // from the floor, right where it's coming down
  const k = G(), u = cl(C.slamAt - C.dive, C.slamAt, T), p = [X0, lerp(-560, 0, Math.pow(u, 1.5)), 0]; WIDE = 0.7; IK3.cam([X0 + 70, -14, 270], [X0, lerp(-400, -110, u), 0], 500); k.quake(T, 10 + 16 * u); k.field({ dark: 0.7 }); comp('multiply', '#ff5a4a', 0.5); k.lines(30, T, 0.8, PI / 2, [WHT, RED, HOT], -11000, 1.1); const q = IK3.P(p); k.glow(IK3.P([X0, 0, 0]).x, IK3.P([X0, 0, 0]).y, 700 * u + 80, 160 * u + 20, DEEP, 0.9);
  const z = clamp(q.k, 0.5, 3.4) * 0.8; fluid((len, n) => Array.from({ length: n + 1 }, (_, j) => IK3.P([X0 + 10 * Math.sin(j * 0.6 + T * 60), p[1] - 60 - (1 - j / n) * 620, 0])), T, B_[0], z, 0, { w: 2.4, still: true });
  body(v, { p: add(p, [0, 30, 0]), yaw: PI, rot: PI * 0.9, ps: V_.arch }, { shade: 0 }); god(f, { p: add(p, [0, -46, 4]), yaw: 0, rot: PI * 0.96, ps: L_.dive }, T, { aura: 0.9, shade: 0 }); k.vig(0.45); k.fill(WHT, 0.8 * smo(0.75, 1, u));
}
function slam(f, v, T, O, X0) {                                         // the crater - and him, getting up out of it. (They're wherever they've really been sent)
  const k = G(), t = T - C.slamAt, u = cl(0, C.len - C.slamAt, t), up = io(cl(0.18, 0.5, t)); WIDE = 0.9; IK3.cam([X0 - 60 + 30 * u, lerp(-30, -60, u), lerp(330, 450, out(u))], [X0, lerp(-84, -120, u), 0], 820); k.quake(T, 34 * Math.exp(-t * 5)); k.field({ dark: 0.5 * (1 - 0.6 * u) }); comp('multiply', '#ff7a66', 0.6 * (1 - u)); const q = IK3.P([X0, 0, 0]);
  k.glow(q.x, q.y, 900, 260, DEEP, 0.9 * (1 - u)); crater(X0, t + 0.05, 1.7); wave(X0, t, 1.6, 5); k.burstLines({ x: q.x, y: q.y - 40 }, 50, 0.5 * (1 - cl(0, 0.35, t)), COLS, T);
  { const h = cl(0, 0.4, t); if (h < 1) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const [w, c, o] of [[150, DEEP, 0.4], [84, RED, 0.6], [34, HOT, 0.9]]) { const R = w * q.k * 0.7 * (1 - h) * (1 + 0.6 * out(h)); ctx.globalAlpha = o * (1 - h); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(q.x - R * 1.6, q.y); ctx.quadraticCurveTo(q.x - R * 0.7, q.y - 120, q.x - R * 0.6, -OY - 400); ctx.lineTo(q.x + R * 0.6, -OY - 400); ctx.quadraticCurveTo(q.x + R * 0.7, q.y - 120, q.x + R * 1.6, q.y); ctx.fill(); } ctx.restore(); } }   // (the light going back up)
  k.puff([X0, 0, -30], t / 1.0, 1.3, 16); if (v.respawnTimer <= 0 && !v.dead && !v.out) { const g = figureOf(v), S = { p: [v.x - O, v.y - STAGE.y, 0], yaw: v.face > 0 ? 0 : PI, rot: 0, ps: g.pose || V_.arch }, r = S.ps && S.ps.spin || 0; G().man(v, S.p, S.yaw, S.ps, { rot: r }); }
  god(f, { p: [X0 - 10, 0, 6], yaw: 0.35, rot: 0, ps: live(mixP(L_.rise, L_.stand, up), T * 2) }, T, { aura: 0.55 + 0.3 * (1 - u), tall: 1.2, eye: 1 }); chunks(X0, t, 1.25, 24); k.puff([X0, 0, 60], t / 0.7, 0.55, 7); k.vig(0.4 * (1 - 0.5 * u)); flash(t, 0.14, WHT, 0.9);
}

// ================ WHEN ================
SG3.can = () => !SG3.bad && !pixelMode && !sketch && !!GOC.kit && !GOC.bad && IK3.ok();
function scene_(f) {
  const a = f.action, v = a.victim, T = Math.min(a.songT, C.len), c0 = ctx, C0 = IK3.C, O = orgOf(), X0 = midOf() - O; G().use({ f, v, F: 1, a: { home: { vx: midOf() } } }); B_ = beams(f, v); IK3.jobs = []; WIDE = 1; ctx = sctx; ctx.save(); ctx.globalAlpha = 1;
  try { ctx.beginPath(); ctx.rect(-OX - 1, -OY - 1, SW + 2, SH + 2); ctx.clip(); ctx.save();
    if (T > 1 && T < 1.5) { const j = IK3.jobs; IK3.jobs = []; IK3.dry = true; try { G().puff([0, 0, 0], 0.5, 1, 1 + Math.floor((T - 1) * 10)); } finally { IK3.dry = false; IK3.jobs = j; } }   // (the dust, made now, a cloud at a time: nothing to wait for when he hits the floor)
    if (T < C.scream) hope(f, v, T); else if (T < C.go) scream(f, v, T); else if (T < FIN) combos(f, v, T); else if (T < C.slamAt - C.dive) climb(f, v, T, X0); else if (T < C.slamAt) dive(f, v, T, X0); else slam(f, v, T, O, X0);
    ctx.restore(); bars(out(cl(0, 0.5, T)) * (1 - smo(C.go - 0.05, C.go + 0.15, T))); if (T < C.go) said(T);
  } finally { ctx.restore(); ctx = c0; IK3.C = C0; IK3.jobs = []; D3.pend = null; }
}
const on = () => { const f = fighters.find(q => q.action && q.action.type === 'sgCut' && q.action.solo && q.action.victim); return f && SG3.can() ? f : null; };
const hud0 = drawHUD; drawHUD = function () { const f = on(); if (!f) return hud0(); ctx.save(); try { scene_(f); } catch (e) { console.warn('super saiyan god', e); SG3.bad = true; SG3.err = e; ctx.restore(); hud0(); return; } ctx.restore(); };
SG3.scene = scene_;
}
