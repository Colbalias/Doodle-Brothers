'use strict';
// ---------------- LANCE: ULTRA INSTINCT (the awakening) - IN 2.5D ----------------
// Plays when the opening hit LANDS (see stepUiDash in 08-transforms.js; a miss still just transforms him). It starts on "HERE IT COMES", goes
// straight into his YELL, and ends before the talking at the end of the clip. He's got the one arm, so it's all LEGS: one unbroken string of
// kicks, each one's follow-through winding up the next, every one of them on a hit in the music. Seconds into the clip:
//   11.45  "HERE IT COMES"      14.0  THE YELL        16.5  he slips three of theirs      18.3  walks past them: the kicks land after he's gone
//   20.35  the string on the floor: low, ribs, head, hook, sweep, up, back kick           23.5  tornado, scissors, flip kick
//   24.9   five in the air, axe kick into the floor      27.3  cartwheel, one hand down    28.6  flying side kicks, straight through them
//   31.2   THE HUNDRED KICKS    33.1  up... 34.2  and the heel comes down                  37.6  under their last swing, kicking off his hand
//   38.2   KAMEHAMEHA           41.4  sent
// WHERE THEY ARE is worked out from the time alone (UIK.at), so every after-image and trail is simply where he was a moment ago. 1 v 1 it's seen
// through a camera of its own; with anyone else still fighting (or no 3D) the very same thing plays out on the stage, and nobody has to stop.
const UIK = { bad: false, total: 46 };                                // (total: the damage before the last hit, times his power - about what it always was)
{
const P = o => pose(o), cl = (a, b, t) => clamp((t - a) / (b - a), 0, 1), PI = Math.PI, TAU = PI * 2;
const E = { io: u => u * u * (3 - 2 * u), out: u => 1 - Math.pow(1 - u, 3), in: u => u * u * u, snap: u => u < 0.5 ? 4 * u * u * u : 1 - Math.pow(2 - 2 * u, 3) / 2, lin: u => u, cut: () => 0 };

// ---- HIS KICKS: w = the CHAMBER (knee up to his chest, heel tucked, hips already turning), s = LANDED (hips turned right over, body leaning away from it,
// up on the ball of a foot that points the other way, and the SOLE or the HEEL going in first). reach: how far off his foot lands, spin: whole turns
// on the way in, roll: head over heels, y: off the floor. k3 (see d3Build in 43): oA/oB = that leg swung out to the side, tw = hips turned over, sl = leaning
// sideways, r/p = the kicking foot rolled over / pointed, pv/hl = the foot he stands on turned away / heel up, wa = his arm swung out
const K0 = { oA: 0, oB: 0, tw: 0, sl: 0, rA: 0, pA: 0, rB: 0, pB: 0, pv: 0, hl: 0, wa: 0 }, P3 = (o, k = {}) => ({ ...pose(o), k3: { ...K0, ...k } });
const lp = (a, b, u) => { const o = lerpPose(a, b, u); if (a.k3 || b.k3) { const x = a.k3 || K0, y = b.k3 || K0; o.k3 = {}; for (const q in K0) o.k3[q] = lerp(x[q], y[q], u); } return o; };
const CHA = { tw: 0.75, oA: 0.35, sl: -0.1, rA: 0.5, pv: -0.9, hl: 0.3, wa: 0.5 }, CHB = { tw: -0.75, oB: -0.35, sl: 0.1, rB: -0.5, pv: 0.9, hl: 0.3, wa: 0.5 };
const K = {
  low:   { reach: 58, w: P3({ lean: -0.1, bob: -5, legA: [-0.12, 0.3], legB: [1.35, 2.1], armA: [0.8, -1.7] }, CHB), s: P3({ lean: -0.4, bob: -8, legA: [-0.3, 0.35], legB: [1.16, 0.02], armA: [-0.8, -0.8] }, { ...CHB, tw: -1.0, oB: 0, rB: -0.9, pv: 1.5, hl: 0.25 }) },
  mid:   { reach: 62, w: P3({ lean: -0.12, bob: 0, legA: [1.95, 2.45], legB: [-0.02, 0.12], armA: [0.8, -1.8] }, CHA), s: P3({ lean: -0.62, bob: 2, legA: [1.62, 0], legB: [-0.22, 0.1], armA: [-0.9, -0.7] }, { tw: 0.8, rA: 0.15, pv: -1.4, hl: 0.45, wa: 0.5 }) },
  high:  { reach: 56, w: P3({ lean: -0.2, bob: 1, legA: [-0.02, 0.1], legB: [2.2, 2.45], armA: [0.6, -1.8] }, CHB), s: P3({ lean: -0.85, bob: 3, legA: [-0.2, 0.05], legB: [2.2, 0], armA: [-1.2, -0.4] }, { tw: -1.1, rB: -0.3, pv: 1.9, hl: 0.55, wa: 0.6 }) },
  hook:  { reach: 58, spin: 1, w: P3({ lean: -0.15, bob: -1, legA: [1.8, 2.3], legB: [-0.05, 0.2], armA: [0.5, -1.7] }, { ...CHA, oA: 0.6 }), s: P3({ lean: -0.95, bob: 1, legA: [2.05, 0.12], legB: [-0.24, 0.12], armA: [-1.4, -0.2] }, { tw: 1.35, rA: 1.45, pv: -2.0, hl: 0.4, wa: 0.6 }) },
  back:  { reach: 64, spin: 1, w: P3({ lean: 0.1, bob: -4, legA: [1.75, 2.6], legB: [0.0, 0.35], armA: [0.8, -1.6] }, { ...CHA, tw: 1.2, rA: 1.2 }), s: P3({ lean: -1.05, bob: 1, legA: [1.66, 0], legB: [-0.3, 0.18], armA: [-1.0, -0.5] }, { tw: 1.5, rA: 1.35, pv: -2.3, hl: 0.4, wa: 0.4 }) },
  sweep: { reach: 62, spin: 1, w: P3({ lean: 0.8, bob: -28, legA: [1.3, 1.8], legB: [1.2, 2.3], armA: [0.5, -0.3] }, { tw: 0.5 }), s: P3({ lean: -0.4, bob: -30, legA: [1.46, 0], legB: [1.25, 2.5], armA: [-0.75, 0.05] }, { tw: 0.9, rA: 1.1, hl: 0.5, wa: 0.4 }) },
  rise:  { reach: 44, w: P3({ lean: 0.2, bob: -16, legA: [0.5, 1.1], legB: [1.9, 2.5], armA: [0.9, -1.4] }, CHB), s: P3({ lean: -0.8, bob: 3, legA: [-0.14, 0.05], legB: [2.75, 0], armA: [-1.0, -0.4] }, { tw: -0.9, rB: -0.2, pv: 1.7, hl: 0.6, wa: 0.6 }) },
  torn:  { reach: 58, spin: 1, y: 40, w: P3({ lean: 0, bob: 0, legA: [1.3, 2.0], legB: [1.9, 2.5], armA: [1.9, -0.9] }, CHB), s: P3({ lean: -0.8, bob: 0, legA: [0.7, 1.9], legB: [1.85, 0], armA: [-1.5, -0.3] }, { tw: -1.2, rB: -0.9, oA: 0.5, wa: 0.7 }) },
  side:  { reach: 66, y: 30, w: P3({ lean: -0.1, bob: 0, legA: [1.95, 2.5], legB: [1.3, 2.4], armA: [0.8, -1.6] }, { ...CHA, tw: 1.1, rA: 1.2 }), s: P3({ lean: -1.0, bob: 0, legA: [1.6, 0], legB: [1.35, 2.45], armA: [-0.9, -0.9] }, { tw: 1.4, rA: 1.35, oB: -0.7, wa: 0.4 }) },
  flip:  { reach: 46, roll: -1, y: 34, w: P3({ lean: 0.4, bob: -22, legA: [0.9, 1.5], legB: [-0.5, 1.2], armA: [-1.2, -0.3] }), s: P3({ lean: -0.45, bob: 0, legA: [2.5, 0], legB: [0.9, 0.7], armA: [-2.0, 0] }, { tw: 0.3 }) },
  bikeA: { reach: 54, w: P3({ lean: -0.1, bob: 0, legA: [2.0, 2.45], legB: [1.1, 1.6], armA: [1.1, -1.3] }, { ...CHA, tw: 0.5 }), s: P3({ lean: -0.6, bob: 0, legA: [1.72, 0], legB: [1.7, 2.45], armA: [-0.9, -0.8] }, { tw: 0.75, rA: 0.25, oB: -0.45, wa: 0.6 }) },
  bikeB: { reach: 54, w: P3({ lean: -0.1, bob: 0, legA: [1.1, 1.6], legB: [2.0, 2.45], armA: [-0.9, -1.0] }, { ...CHB, tw: -0.5 }), s: P3({ lean: -0.65, bob: 0, legA: [1.7, 2.45], legB: [1.95, 0], armA: [0.9, -1.4] }, { tw: -0.75, rB: -0.25, oA: 0.45, wa: 0.6 }) },
  axe:   { reach: 40, roll: 1, w: P3({ lean: -0.35, bob: 0, legA: [2.95, 0.05], legB: [0.2, 0.9], armA: [-1.2, -0.4] }, { tw: 0.5 }), s: P3({ lean: 0.42, bob: 0, legA: [1.0, 0.03], legB: [0.2, 1.6], armA: [-1.7, 0.1] }, { tw: 0.4 }) },
  wheel: { w: P({ lean: 0.5, bob: -8, legA: [1.0, 0.7], legB: [-1.0, 0.2], armA: [2.4, 0] }), s: P({ lean: 0.05, bob: 6, legA: [1.3, 0.03], legB: [-1.3, 0.03], armA: [3.1, 0] }) },
};
const REST = { cool: P({ lean: 0.03, bob: -4, legA: [0.3, 0.2], legB: [-0.3, 0.2], armA: [0.22, -0.12] }),
  stance: P({ lean: 0.1, bob: -11, legA: [0.7, 0.7], legB: [-0.65, 0.4], armA: [1.05, -1.3] }),
  slip: P({ lean: -0.42, bob: -12, legA: [0.75, 0.75], legB: [-0.55, 0.7], armA: [0.3, -0.3] }), duck: P({ lean: 0.8, bob: -30, legA: [1.45, 2.0], legB: [-0.7, 1.6], armA: [-0.5, -0.3] }),
  walkA: P({ lean: 0.05, bob: -4, legA: [0.42, 0.08], legB: [-0.38, 0.22], armA: [-0.2, -0.1] }), walkB: P({ lean: 0.05, bob: -4, legA: [-0.38, 0.22], legB: [0.42, 0.08], armA: [0.25, -0.1] }),
  land: P({ lean: 0.45, bob: -26, legA: [1.3, 1.8], legB: [-0.6, 1.5], armA: [-0.9, -0.2] }), hand: P({ lean: 0, bob: 0, legA: [0.35, 0.05], legB: [-0.55, 1.3], armA: [3.1, 0] }) };
// ---- how they take it ----
const VP = { guard: P({ lean: 0.12, bob: -7, armA: [1.05, -1.6], armB: [0.75, -1.8], legA: [0.5, 0.45], legB: [-0.5, 0.35] }), back: P({ lean: 0.1, bob: -12, armA: [-1.3, -0.8], armB: [1.1, -1.2], legA: [0.9, 0.7], legB: [-0.8, 0.3] }),
  jab: P({ lean: 0.4, bob: -10, armA: [1.6, 0], armB: [0.4, -1.8], legA: [0.95, 0.6], legB: [-0.9, 0.2] }), hook: P({ lean: 0.5, bob: -10, armA: [0.3, -1.6], armB: [1.75, 0.1], legA: [0.95, 0.6], legB: [-0.9, 0.2] }), hay: P({ lean: 0.72, bob: -12, armA: [1.9, 0.25], armB: [-1.2, -0.6], legA: [1.05, 0.7], legB: [-1.0, 0.15] }),
  shy: P({ lean: -0.35, bob: -7, legA: [0.5, 0.4], legB: [-0.7, 0.3], armA: [1.6, -1.5], armB: [1.3, -1.6] }),
  knee: P({ lean: 0.55, bob: -18, legA: [1.0, 1.5], legB: [-0.4, 0.6], armA: [0.9, -0.5], armB: [-0.6, -0.4] }), rib: P({ lean: 0.75, bob: -8, legA: [0.7, 0.5], legB: [-0.3, 0.8], armA: [1.6, -0.2], armB: [1.1, -0.6] }),
  head: P({ lean: -0.8, bob: -4, legA: [0.9, 0.3], legB: [0.1, 0.7], armA: [1.6, -0.4], armB: [-0.9, 0.3] }), whirl: P({ lean: 0.45, bob: -5, legA: [1.1, 0.7], legB: [-0.8, 0.9], armA: [-1.5, 0.4], armB: [2.4, -0.4] }),
  fold: P({ lean: 1.05, bob: -4, legA: [1.35, 0.3], legB: [1.0, 0.35], armA: [1.9, -0.1], armB: [1.6, -0.2] }), arch: P({ lean: -0.7, bob: 0, legA: [0.3, 0.3], legB: [-0.5, 0.9], armA: [-0.8, 0.2], armB: [-1.2, 0.2] }),
  splay: P({ lean: -0.4, bob: 0, legA: [1.1, 0.3], legB: [-0.8, 0.6], armA: [2.3, -0.2], armB: [-2.1, 0.2] }), laid: P({ lean: 0, bob: 0, armA: [-0.9, 0.5], armB: [1.1, -0.5], legA: [0.35, 0.5], legB: [-0.35, 0.3] }),
  up: P({ lean: 0.9, bob: -26, armA: [0.8, -0.6], armB: [0.5, -0.5], legA: [1.3, 1.7], legB: [-0.3, 1.5] }), rage: P({ lean: 0.3, bob: -14, armA: [-0.9, -1.1], armB: [0.9, -1.4], legA: [0.95, 0.8], legB: [-0.85, 0.4] }), rush: P({ lean: 0.95, bob: -12, armA: [-1.3, -0.7], armB: [1.4, -0.5], legA: [1.3, 0.9], legB: [-1.1, 0.4] }) };

// ---- KEYS: where each of them is, which way they face (yaw: 0 = right, PI = left), how far they're turned over (rot), the pose; e: how they get INTO it ----
const LK = [], VK = [], HITS = [], TELE = [];                         // HITS: [when, how much, big]
const key = (A, t, p, yaw, ps, e = 'io', rot = null) => { A.push({ t, p, yaw, ps, e, rot: rot ?? (A.length ? A[A.length - 1].rot : 0) }); };
const samp = (A, T) => {
  let i = 0, j = A.length - 1; while (i < j) { const m = (i + j + 1) >> 1; if (A[m].t <= T) i = m; else j = m - 1; }
  const a = A[i], b = A[i + 1]; if (!b || T <= a.t) return { p: a.p, yaw: a.yaw, rot: a.rot, ps: a.ps };
  const u = E[b.e]((T - a.t) / (b.t - a.t)); return { p: [0, 1, 2].map(k => lerp(a.p[k], b.p[k], u)), yaw: lerp(a.yaw, b.yaw, u), rot: lerp(a.rot, b.rot, u), ps: lp(a.ps, b.ps, u) };
};
const v = (t, x, y, ps, e = 'io', rot = null, yaw = null) => key(VK, t, [x, y, 0], yaw ?? VK[VK.length - 1].yaw, ps, e, rot);
// THEM. (snap: ripped into it by the kick; then they hang, loose, on the way to the next)
key(VK, 0, [-80, 0, 0], 0, VP.guard, 'io', 0); v(13.3, -80, 0, VP.guard); v(14.0, -86, 0, VP.guard); v(14.12, -100, 0, VP.shy, 'out'); v(16.2, -112, 0, VP.shy); v(16.5, -90, 0, VP.back);
v(16.78, -72, 0, VP.back); v(16.85, -50, 0, VP.jab, 'in'); v(17.1, -60, 0, VP.guard); v(17.33, -60, 0, VP.back); v(17.4, -40, 0, VP.hook, 'in'); v(17.65, -56, 0, VP.guard); v(17.9, -56, 0, VP.back); v(17.98, -38, 0, VP.hay, 'in'); v(19.28, -38, 0, VP.hay);
{ const st = [VP.head, VP.rib, VP.whirl, VP.arch, VP.knee]; for (let i = 0; i < 10; i++) { const t = 19.3 + i * 0.1; v(t + 0.04, -38 - (i % 2 ? 9 : -6), i % 3 ? 0 : -8, st[i % 5], 'out'); HITS.push([t, 0.8, 0]); } }
v(20.35, -44, 0, VP.whirl); v(20.4, -40, 0, VP.knee, 'out'); v(20.56, -34, 0, VP.knee); v(20.61, -26, 0, VP.rib, 'out'); v(20.89, -20, 0, VP.rib); v(20.95, -8, 0, VP.head, 'out'); v(21.57, 14, 0, VP.guard); v(21.63, 26, 0, VP.whirl, 'out', 0.2); v(22.05, 40, 0, VP.knee, 'io', 0);
v(22.13, 46, -26, VP.splay, 'out', -1.2); v(22.34, 52, -22, VP.splay, 'io', -1.35); v(22.42, 56, -52, VP.arch, 'out', -0.5); v(22.7, 62, -58, VP.arch, 'io', -0.1); v(22.77, 90, -46, VP.fold, 'out', 0); v(23.51, 430, -22, VP.fold, 'out', 0.35);
v(23.57, 414, -34, VP.whirl, 'out', 0.6); v(23.71, 396, -36, VP.whirl, 'lin', 0.9); v(23.77, 380, -40, VP.head, 'out', 0.3); v(24.35, 262, -6, VP.knee, 'out', 0); v(24.42, 256, -70, VP.arch, 'out', 0.5); v(24.89, 240, -300, VP.splay, 'out', 1.2);
v(24.94, 230, -304, VP.fold, 'out', 0.2); v(25.21, 220, -312, VP.fold); v(25.26, 210, -316, VP.head, 'out', 0.5); v(25.42, 204, -320, VP.head, 'lin'); v(25.47, 194, -322, VP.rib, 'out', 0.1); v(25.63, 188, -326, VP.rib, 'lin'); v(25.68, 178, -330, VP.arch, 'out', 0.6); v(25.83, 172, -334, VP.arch, 'lin'); v(25.89, 158, -344, VP.whirl, 'out', 0.2); v(26.48, 130, -350, VP.splay, 'io', 1.1);
v(26.53, 128, -330, VP.fold, 'out', 1.5); v(26.85, 120, 36, VP.arch, 'in', 1.57); v(27.1, 122, -92, VP.splay, 'out', 2.6); v(27.33, 124, -62, VP.splay, 'io', 3.4); v(27.38, 130, -74, VP.arch, 'out', 3.9); v(27.54, 138, -84, VP.arch, 'lin', 4.3); v(27.59, 146, -94, VP.rib, 'out', 5.3); v(27.76, 154, -84, VP.rib, 'lin', 5.9); v(27.82, 184, -80, VP.fold, 'out', TAU);
v(28.18, 440, -96, VP.fold, 'out', TAU + 0.5); v(28.24, 420, -104, VP.arch, 'out', TAU); v(28.64, 60, -170, VP.splay, 'out', TAU - 1);
// THE STREAKS: back and forth, straight through them. BEAT = the ones on a hit in the music; as many more as there's room for go in between (twelve or so a second)
const BEAT = [28.64, 28.98, 29.26, 29.67, 29.87, 30.1, 30.31, 30.5], BL = BEAT.flatMap((t, i) => { const g = (BEAT[i + 1] ?? t) - t, n = Math.max(1, Math.round(g / 0.085)); return Array.from({ length: n }, (_, j) => t + g * j / n); }), PASS = 0.036;   // (PASS: how long he takes to reach them - and to be gone again)
BL.forEach((t, i) => { const d = i % 2 ? -1 : 1, q = [VP.fold, VP.whirl, VP.arch, VP.head][i % 4]; v(t + 0.035, d * 34, -176 - 14 * (i % 3), q, 'out', TAU + d * 0.7); v((BL[i + 1] ?? t + 0.12) - 0.01, d * 8, -170, q, 'io', TAU + d * 0.3); });
v(31.0, -6, 0, VP.knee, 'in', TAU); v(31.16, -8, 0, VP.rib);
const HUN = Array.from({ length: 17 }, (_, i) => 31.16 + i * 0.073); HUN.forEach((t, i) => { v(t + 0.022, -14 - i * 2.4, 0, [VP.head, VP.rib, VP.arch][i % 3], 'out', TAU + (i % 2 ? 0.1 : -0.08)); v(t + 0.066, -10 - i * 2.4, 0, [VP.head, VP.rib, VP.arch][i % 3], 'lin'); });
v(32.44, -52, 0, VP.head, 'io', TAU); v(32.5, -70, 0, VP.whirl, 'out', TAU - 0.2); v(33.08, -84, 0, VP.knee, 'io', TAU); v(33.15, -84, -80, VP.arch, 'out', TAU - 0.3); v(33.75, -76, -330, VP.splay, 'out', TAU - 1.2); v(34.15, -70, -336, VP.splay, 'io', TAU - 1.5);
v(34.18, -70, -310, VP.fold, 'out', TAU + 1.5); v(34.28, -70, 41, VP.arch, 'in', TAU + 1.57); v(34.45, -70, 6, VP.laid, 'out', TAU + 1.57); v(34.65, -70, 41, VP.laid, 'in', TAU + 1.57); v(35.4, -70, 41, VP.laid);   // (flat out: turned over about their middle, so their feet are 'under' the floor)
 v(35.95, -92, 0, VP.up, 'io', TAU); v(36.5, -130, 0, VP.rage, 'io'); v(37.2, -140, 0, VP.rage);
v(37.32, -130, 0, VP.rush); v(37.6, 8, -8, VP.hay, 'in'); v(37.7, 66, -34, VP.hay, 'lin'); v(37.76, 84, -84, VP.arch, 'out', TAU + 0.6); v(38.3, 300, -130, VP.splay, 'out', TAU * 2); v(39.4, 320, -96, VP.splay, 'io', TAU * 2 + 0.5); v(39.5, 345, -92, VP.fold, 'out', TAU * 2 + 0.2); v(41.39, 450, -100, VP.splay, 'lin', TAU * 2 + 1.0);

// HIM
const l = (t, x, y, z, yaw, ps, e = 'io', rot = null) => key(LK, t, [x, y, z], yaw, ps, e, rot), last = () => LK[LK.length - 1];
const turnTo = (yaw, spin) => { const y0 = last().yaw; while (yaw < y0 - 0.5) yaw += TAU; if (spin) while (yaw < y0 + PI) yaw += TAU; return yaw; };   // (he only ever turns the one way: nothing he does has to stop and go back)
// one kick, landing at t. s: which side of them he's on. o.tele: he isn't there... then he is
function kick(t, kind, s, w, big = 0, o = {}) {
  const M = K[kind], V = samp(VK, t), L0 = last(), yaw = turnTo(s < 0 ? 0 : PI, M.spin), roll = (o.rot ?? L0.rot ?? 0) + (M.roll ? M.roll * (s < 0 ? 1 : -1) * TAU : 0), vy = Math.min(0, V.p[1] + (o.dy || 0) + (M.y || 0) * (V.p[1] > -20 ? -1 : 0)), at = [V.p[0] + s * M.reach, vy, 6];
  const gap = t - L0.t, lead = Math.min(o.lead || (M.spin || M.roll ? 0.2 : 0.1), gap * 0.62), from = o.tele ? [at[0] + s * 46, at[1] - (o.above || 0), 6] : L0.p.map((q, i) => lerp(q, at[i], 0.72));
  if (L0.K && !L0.K.roll && gap - lead > 0.24) l(L0.t + 0.1, ...L0.p, L0.yaw + 0.1, L0.K.w, 'io', L0.rot);   // (time to spare: the leg SNAPS back to his chest before the next one)
  if (o.tele) { const tt = t - lead - 0.03; TELE.push({ t: tt, a: L0.p, b: from }); l(tt, ...from, yaw - (M.spin ? TAU : 0.9), M.w, 'cut', roll - (M.roll ? M.roll * (s < 0 ? 1 : -1) * TAU : 0)); }
  l(t - lead * 0.55, ...from.map((q, i) => lerp(q, at[i], o.tele ? 0.5 : 0.5)), yaw - (M.spin ? 1.7 : 0.75), M.w, 'io', M.roll ? roll - M.roll * (s < 0 ? 1 : -1) * 1.5 : roll);
  l(t, ...at, yaw, M.s, 'snap', roll); l(t + Math.min(0.06, (o.next || 9) * 0.3), at[0] + s * -5, at[1], at[2], yaw + 0.14, M.s, 'out', roll); last().K = M; HITS.push([t, w, big]);
}
key(LK, 0, [35, 0, 0], PI, REST.cool, 'io', 0); l(16.4, 35, 0, 0, PI, REST.cool); l(16.72, 32, 0, 0, PI, REST.cool); l(16.84, 34, 0, 20, PI + 0.25, REST.slip, 'out'); l(17.12, 26, 0, 6, PI, REST.cool); l(17.28, 26, 0, 0, PI, REST.cool); l(17.39, 28, 0, -20, PI - 0.25, REST.slip, 'out'); l(17.68, 22, 0, -4, PI, REST.cool); l(17.86, 22, 0, 0, PI, REST.cool); l(17.97, 14, 0, 10, PI, REST.duck, 'out'); l(18.22, 4, 0, 34, PI, REST.duck);
l(18.45, -14, 0, 42, PI, REST.walkA); l(18.72, -70, 0, 44, PI, REST.walkB); l(18.99, -128, 0, 34, PI, REST.walkA); l(19.26, -170, 0, 20, PI, REST.walkB); l(19.45, -180, 0, 16, PI, REST.cool); l(20.12, -182, 0, 16, PI, REST.cool);
kick(20.35, 'low', -1, 1.5, 0, { tele: 1 }); kick(20.56, 'mid', -1, 1.5); kick(20.89, 'high', -1, 2, 1); kick(21.57, 'hook', -1, 2.5, 1); kick(22.05, 'sweep', -1, 2, 0, { dy: 0 }); kick(22.34, 'rise', -1, 2, 1, { dy: 22 }); kick(22.7, 'back', -1, 3, 2, { dy: 30, lead: 0.24 });
kick(23.51, 'torn', 1, 2.5, 1, { tele: 1, lead: 0.26 }); kick(23.71, 'bikeA', 1, 1.5); kick(24.35, 'flip', 1, 3, 2, { lead: 0.3 }); l(24.62, 300, -60, 0, last().yaw, REST.land, 'out');
kick(24.89, 'bikeA', -1, 1.5, 1, { tele: 1, lead: 0.14 }); kick(25.21, 'bikeB', -1, 1.2); kick(25.42, 'bikeA', -1, 1.2); kick(25.63, 'bikeB', -1, 1.2); kick(25.83, 'torn', -1, 2, 1, { lead: 0.16 }); kick(26.48, 'axe', 1, 3, 2, { tele: 1, lead: 0.42, dy: -46, above: 40 });
l(26.95, 40, 0, 6, last().yaw + 0.2, REST.land, 'in'); 
{ const y = turnTo(0), R = last().rot; l(27.12, 66, 0, 6, y, K.wheel.w, 'io', R + 0.5); l(27.33, 96, 0, 6, y, K.wheel.s, 'snap', R + PI * 0.86); l(27.42, 100, 0, 6, y, K.wheel.s, 'lin', R + PI * 0.98); l(27.54, 108, 0, 6, y, { ...K.wheel.s, legA: [1.0, 0.05], legB: [-1.5, 0.03] }, 'snap', R + PI * 1.28); HITS.push([27.33, 1.5, 0], [27.54, 1.5, 1]);   // (over on his one hand: a heel each time his legs come round)
  kick(27.76, 'back', -1, 3, 2, { dy: 46, lead: 0.17, rot: R + TAU }); }
 kick(28.18, 'side', 1, 2.5, 1, { tele: 1, lead: 0.16, dy: 6 });
{ let e = -150; BL.forEach((t, i) => {                              // (from one side of the stage to the other and back: he comes in at the height he went out at, so it's all one line)
  const d = i % 2 ? 1 : -1, yaw = turnTo(d > 0 ? 0 : PI), y = -168 + [0, -50, 34, -26, 40, -44, 14, -20][i % 8], z = i % 2 ? 40 : -30, to = -170 + ((i >> 1) % 2 ? 1 : -1) * (40 + 120 * hash(i * 2.7 + 1)), M = K[['side', 'side', 'back', 'bikeA'][i % 4]], beat = BEAT.indexOf(t);
  l(t - PASS, -d * 400, e, z, yaw, M.w, i ? 'io' : 'cut'); l(t, -d * 30, y, z * 0.5, yaw, M.s, 'in'); l(t + PASS, d * 400, to, -z, yaw, M.s, 'out'); e = to;
  HITS.push([t, beat === 7 ? 2.5 : beat >= 0 ? 0.8 : 3.5 / (BL.length - 8), beat % 3 === 1 || beat === 7 ? 1 : 0]); }); }
{ const yaw = turnTo(PI); TELE.push({ t: 30.82, a: last().p, b: [54, 0, 6] }); l(30.82, 60, 0, 6, yaw, REST.stance, 'cut'); l(31.09, 52, 0, 6, yaw, K.mid.w);
  const aim = i => 1.72 + 0.62 * Math.sin(i * 2.4);                    // THE HUNDRED KICKS: stood on the one leg, the other one never going down
  HUN.forEach((t, i) => { const a = aim(i), x = 58 - i * 2.4, ot = 0.5 * Math.sin(i * 1.7 + 0.6); l(t, x, 0, 6, yaw, { ...K.mid.s, lean: -0.3 - 0.28 * (a - 1.1), legA: [a, 0], k3: { ...K.mid.s.k3, oA: ot, rA: 0.3 * Math.sin(i * 2.1) } }, 'snap', 0); l(t + 0.036, x, 0, 6, yaw, { ...K.mid.w, lean: -0.25 - 0.2 * (a - 1.1), legA: [a * 1.04, 1.7], k3: { ...K.mid.s.k3, oA: ot * 0.6 } }, 'lin', 0); HITS.push([t, 0.45, 0]); }); }
kick(32.44, 'hook', 1, 2.5, 1, { lead: 0.2 }); kick(33.08, 'rise', 1, 3, 2, { lead: 0.3, dy: 8 }); l(33.45, -44, 0, 6, last().yaw + 0.1, REST.land); TELE.push({ t: 33.5, a: [-44, 0, 6], b: [-34, -470, 0] }); l(33.5, -34, -450, 0, last().yaw, K.axe.w, 'cut', 0); l(33.98, -34, -430, 0, last().yaw, K.axe.w, 'io', -TAU); kick(34.15, 'axe', 1, 4, 2, { lead: 0.06, dy: -44 });
LK.splice(LK.length - 3, 3); l(34.05, -34, -424, 0, PI + TAU * 9, K.axe.w, 'io', -TAU); { const y = LK[LK.length - 2].yaw; last().yaw = y; l(34.15, -32, -382, 0, y, K.axe.s, 'snap', -TAU); l(34.22, -32, -372, 0, y, K.axe.s, 'out', -TAU); }   // (the last one: he hangs over them, heel to the sky... then it falls)
l(34.8, 40, -4, 0, last().yaw, REST.land, 'in', -TAU); l(34.95, 44, 0, 0, last().yaw, REST.land); l(35.6, 50, 0, 0, last().yaw, REST.cool); l(37.42, 50, 0, 0, last().yaw, REST.cool);
{ const y = last().yaw; l(37.58, 46, 0, 0, y, REST.duck, 'out'); l(37.7, 42, -4, 0, y, REST.hand, 'snap', -TAU - PI * 0.92); l(37.82, 42, -4, 0, y, REST.hand, 'out', -TAU - PI); l(38.12, 30, 0, 0, y + PI, REST.land, 'io', -TAU * 2); HITS.push([37.7, 3.5, 2]);   // (down on his one hand, both feet up through their chin)
  l(38.4, 24, 0, 0, y + PI, LANCE_MOVES.neutralRanged.wind, 'out'); l(39.34, 20, 0, 0, y + PI, LANCE_MOVES.neutralRanged.wind); l(39.42, 30, 0, 0, y + PI, LANCE_MOVES.neutralRanged.strike, 'snap'); l(41.39, 20, 0, 0, y + PI, LANCE_MOVES.neutralRanged.strike, 'lin'); }
for (let t = 39.45; t < 41.35; t += 0.1) HITS.push([t, 0.45, 0]);
for (const A of [LK, VK, HITS, TELE]) A.sort((a, b) => (a.t ?? a[0]) - (b.t ?? b[0]));
const UNIT = UIK.total / HITS.reduce((s, h) => s + h[1], 0), FIRE = 39.42, YELL = UI.beats.scream, BLURS = BL.map(t => [t - PASS, t + PASS + 0.008]);
const spent = T => { const p = samp(LK, T).ps, br = Math.sin(T * 5.4), k = E.out(cl(YELL - 0.5, YELL, T)); return lerpPose(P({ lean: 0.62 + 0.06 * br, bob: -11 + 2.5 * br, legA: [0.42, 0.6], legB: [-0.3, 0.6], armA: [0.14 + 0.05 * Math.sin(T * 2.2), 0.04] }), P({ lean: 0.4, bob: -17, legA: [0.75, 0.9], legB: [-0.7, 0.7], armA: [0.7, -1.7] }), k); };
const yell = T => { const j = Math.sin(T * 61) * 0.03, dn = E.io(cl(15.75, 16.35, T)), k = E.out(cl(YELL, YELL + 0.09, T)); return lerpPose(lerpPose(spent(YELL), P({ lean: -0.42 + j, bob: -13, legA: [0.95, 0.6], legB: [-0.95, 0.4], armA: [-1.5 + j, -0.75] }), k), REST.cool, dn); };
UIK.at = T => {
  const L = samp(LK, T), V = samp(VK, T); L.ps = T < YELL ? spent(T) : T < 16.4 ? yell(T) : L.ps;
  if (L.ps.k3) L.ps = { ...L.ps, k3: { ...L.ps.k3, g: L.p[1] > -4 && Math.cos(L.rot) > 0.98 } };   // (g: on the floor)
  const live = (ps, k, n) => ({ ...ps, lean: ps.lean + 0.022 * k * Math.sin(T * 6 + n), bob: ps.bob + 1.1 * k * Math.sin(T * 7.3 + n), armA: [ps.armA[0] + 0.05 * k * Math.sin(T * 5.4 + n), ps.armA[1]] }); L.ps = live(L.ps, 1, 0); V.ps = live(V.ps, 1.4, 2);   // (nobody ever stands dead still)
  return { L, V };
};
UIK.keys = { LK, VK, HITS, TELE, K };

// ================ WHAT HAPPENS (the same on every computer, however it's drawn) ================
const solo = (f, w) => !fighters.some(o => o !== f && o !== w && !o.minion && !o.out && !o.dead && !(o.halo > 0));
const step0 = stepUiTransform; stepUiTransform = function (f, a, dt) {
  const w = a.victim; if (!w || w.respawnTimer > 0 || w.dead || !fighters.includes(w)) return step0(f, a, dt);   // (nobody there: just the yell, as ever)
  f.vx = f.vy = w.vx = w.vy = 0; a.songT += dt / uiRealRate(); const T = a.songT, S = UIK.at(Math.min(T, UI.to)), full = UIK.can() && solo(f, w), fresh = (n, L, fn) => { a[n] = a[n] || 0; while (a[n] < L.length && T >= (L[a[n]].t ?? L[a[n]][0])) fn(L[a[n]++]); };
  if (a.cx0 === undefined) { a.cx0 = a.cx; }   // (cx, gy, D: right where they were hit - see uiSpot in 08)
  const D = a.D, wall = x => stageDef.pit ? clamp(x, STAGE.x + 20, STAGE.x + STAGE.w - 20) : clamp(x, BLAST.left + 60, BLAST.right - 60);   // (nothing in it can carry either of them into a wall, or over a KO line)
  if (!w.action || w.action.type !== 'ultVictim') w.action = { type: 'ultVictim', t: 0, pose: null };
  const put = (p, q) => { const fc = Math.cos(q.yaw) >= 0 ? 1 : -1; p.x = wall(a.cx + D * q.p[0]); p.y = a.gy + q.p[1]; p.face = fc * D; p.ground = q.p[1] > -4; p.onPlatform = p.ground ? PLATFORMS[a.floor] || null : null; return { ...q.ps, spin: q.rot * fc % TAU, raw: q.p[1] < -4 }; }; a.pose = put(f, S.L); w.action.pose = put(w, S.V); w.shielding = false;
  const rein = gap => { w.x = D > 0 ? Math.min(w.x, Math.max(1230, a.hx, f.x + gap)) : Math.max(w.x, Math.min(50, a.hx, f.x - gap)); }; if (T > 37.7) rein(230);   // (held in by the edge, but never right on top of him: the beam needs somewhere to go)
  if (T >= YELL && !f.ui) { uiScream(f); if (full) impactFrame = 0; }
  const mx = (S.L.p[0] + S.V.p[0]) / 2, my = (S.L.p[1] + S.V.p[1]) / 2; a.cam = { x: a.cx + D * mx, y: a.gy + my - 85, z: clamp(520 / (260 + Math.abs(S.L.p[0] - S.V.p[0])), 0.9, 1.6), speed: 7 }; a.bubble = null; a.beam = null; a.charge = T > 38.4 && T < FIRE ? cl(38.4, FIRE, T) : 0;
  fresh('slipN', [16.8, 17.35, 17.92].map(t => [t]), () => { uiNote(); ghosts.push({ fig: figureOf(f), life: 0.18, max: 0.18, color: UI.color }); });
  fresh('hitN', HITS, ([, k, big]) => { uiDamage(f, w, k * UNIT); w.hitFlash = 0; uiHitFx(w, w.x, w.y - 55, big > 0, UI.glow); if (big > 1) { uiNote(0.5); sfx.huge(); } else if (k < 0.5 || full) shake = 0; });
  fresh('teleN', TELE, () => { ghosts.push({ fig: figureOf(f), life: 0.22, max: 0.22, color: UI.color }); if (sfx.vanish) sfx.vanish(0.6); });
  fresh('sfxN', [[26.85, 0], [34.28, 1], [37.35, 2], [38.45, 3], [FIRE, 4]], ([, n]) => {
    if (n < 2) { cracks.push({ x: w.x, y: a.gy, life: 3, max: 3, seed: w.x + n, size: 2 + n }); dust(w.x, a.gy, 24, 3); sfx.slam(); sfx.huge(); shake = Math.max(shake, 22); } else if (n === 2) sfx.whoosh(true); else if (n === 3) sfx.beam(0.6); else { sfx.beam(1); sfx.huge(); shake = Math.max(shake, 20); }
  });
  if (T >= FIRE) { const x0 = f.x + f.face * 40, y0 = f.y - 62, dx = w.x - x0, dy = w.y - 55 - y0, D = Math.hypot(dx, dy) || 1, X = dx / D, Y = dy / D; a.beam = { x0, y0, x1: x0 + X * (D + 3000), y1: y0 + Y * (D + 3000), k: cl(FIRE, UI.to, T) };   // THE WHOLE BEAM HITS: anyone else caught along it takes it too
    a.beamHit = a.beamHit || new Set(); a.tickT = (a.tickT || 0) - dt / uiRealRate(); if (a.tickT <= 0) { a.tickT = 0.1; for (const o of fighters) { if (o === f || o === w || allies(f, o) || o.respawnTimer > 0 || o.out || o.dead || o.poofT > 0) continue; const ox = o.x - x0, oy = o.y - (o.h || 100) / 2 - y0; if (ox * X + oy * Y < 0 || Math.abs(ox * Y - oy * X) > 76) continue; a.beamHit.add(o); uiDamage(f, o, UI.dmg.beam); burst(o.x, o.y - 50, ['#ffffff', kiColor(f)], 4, 0, PI, 400, { grav: 0 }); } } }
  if (full) shake = 0;                                                 // (its own camera does the shaking)
  if (T < UI.to) return;
  rein(0);                                                             // (never SENT from further out than it ever was: being caught by the edge isn't a free KO)
  w.action = null; f.y = a.gy; f.ground = true; f.onPlatform = PLATFORMS[a.floor] || null; knock(w, { ...UI.final }, f.face, powerOf(f), w.x, w.y - 55);           // ...SENT. NOW the meter starts draining
  for (const o of a.beamHit || []) if (fighters.includes(o) && o.respawnTimer <= 0 && !o.out) { if (o.action && o.action.type !== 'hitstun') o.action = null; knock(o, { ...UI.final }, f.face, powerOf(f), o.x, o.y - 55); }
  cam.x = (f.x + w.x) / 2; cam.y = a.gy - 120; f.action = { type: 'land', t: 0, dur: 0.2 };
};
UIK.can = () => !UIK.bad && !pixelMode && !sketch && !!GOC.kit && !GOC.bad && IK3.ok();

// ================ HOW IT LOOKS ================
const { add, sub, mul, nrm, smo } = R3.kit, SV = '#dfe8ff', SVH = '#ffffff', BLU = '#8fb0ff', VIO = '#b9a2ff', COLS = [SVH, SV, BLU];
const G = () => GOC.kit, out = E.out;
// him through a real lens: whatever's nearer the camera is bigger, and a boot coming straight at it fills the screen. WIDE: how near it's pushed (1 = as it is, smaller = more so)
let WIDE = 1;
const lensOf = (S, r) => { const C = IK3.C, q = IK3.P(add(S.p, [0, -50, 0])), x = (q.x - W / 2) / q.k, y = (q.y - H / 2) / q.k, c = Math.cos(r), n = Math.sin(r); return { D: Math.max(40, q.z * WIDE), px: (x * c + y * n) * WIDE, py: (y * c - x * n) * WIDE, ph: Math.asin(clamp(C.cf[1], -1, 1)) * c }; };
const rollOf = S => S.rot * (Math.cos(IK3.turn(S.yaw)) >= -0.0001 ? 1 : -1);
const lad = (f, S, o = {}) => { const r = rollOf(S); return G().man(f, S.p, S.yaw, S.ps, { ...o, rot: r, lens: lensOf(S, r) }); };
// where his foot is on the screen (leg: 'legA' / 'legB'), stood where he was at T
function foot(f, S, leg) { const b = lad(f, S.L, { only: true }), p = b && b[leg === 'legA' ? 'fA' : 'fB']; return p ? { x: p.x, y: p.y, k: b.q.k * p.s, on: b.z > 24 } : { on: false }; }
const legOf = S => { const p = S.L.ps, w = l => Math.abs(l[1]) + (l[0] < 0.8 ? 0.9 : 0); return w(p.legA) < w(p.legB) ? 'legA' : 'legB'; };
// THE CUT his foot leaves through the air: a ribbon, fat at the foot and gone behind it
function trail(f, T, al = 1) {
  const near = HITS.reduce((m, h) => Math.abs(T - h[0] - 0.03) < Math.abs(m) ? T - h[0] - 0.03 : m, 9), a = al * (1 - smo(0.06, 0.15, Math.abs(near))); if (a <= 0.02) return; const leg = legOf(UIK.at(T));
  const N = 10, pts = []; for (let i = 0; i < N; i++) { const t = T - i * 0.012; if (TELE.some(q => q.t > t && q.t <= T) || BLURS.some(b => b[0] > t && b[0] <= T)) break; const p = foot(f, UIK.at(t), leg); if (!p.on) break; pts.push(p); } if (pts.length < 3) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = ctx.lineJoin = 'round';
  for (const [w, c, o] of [[24, BLU, 0.28], [13, SV, 0.6], [5, SVH, 1]]) for (let i = 1; i < pts.length; i++) { const u = 1 - i / pts.length; ctx.globalAlpha = o * a * u; ctx.strokeStyle = c; ctx.lineWidth = w * u * pts[0].k * 0.55 + 0.5; ctx.beginPath(); ctx.moveTo(pts[i - 1].x, pts[i - 1].y); ctx.lineTo(pts[i].x, pts[i].y); ctx.stroke(); } ctx.restore();
}
// THE STREAKS' LINE: one long ribbon of light, all the way back along where he's just been
function ribbon(T) {
  const N = 46, pts = []; for (let i = 0; i < N; i++) { const t = T - i * 0.0055; if (t < BL[0] - PASS || t > BL[BL.length - 1] + PASS) continue; const p = UIK.at(t).L.p, q = IK3.P([p[0], p[1] - 46, p[2]]); if (q.on) pts.push([q.x, q.y, q.k, 1 - i / N]); } if (pts.length < 3) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = ctx.lineJoin = 'round';
  for (const [w, c, o, dy] of [[34, BLU, 0.2, 0], [15, VIO, 0.4, 7], [11, SV, 0.6, -5], [4, SVH, 1, 0]]) for (let i = 1; i < pts.length; i++) { const [x, y, z, u] = pts[i], b = pts[i - 1]; ctx.globalAlpha = o * u; ctx.strokeStyle = c; ctx.lineWidth = w * u * z * 0.5 + 0.5; ctx.beginPath(); ctx.moveTo(b[0], b[1] + dy * b[2]); ctx.lineTo(x, y + dy * z); ctx.stroke(); } ctx.restore();
}
const draw = (p, S, o) => G().man(p, S.p, S.yaw, S.ps, { ...o, rot: S.rot * (Math.cos(IK3.turn(S.yaw)) >= 0 ? 1 : -1) });
const moving = T => { const a = UIK.at(T).L.p, b = UIK.at(T - 0.03).L.p; return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); };
// him: his after-images first, then him in the silver
function him(f, T, S, o = {}) {
  const ui = f.ui, sp = moving(T), q = IK3.P(S.L.p), hot = ui ? (o.aura ?? 0.4) : 0; if (hot && q.on) IK3.aura(q.x, q.y, q.k, { col: BLU, inner: SVH, a: hot, tall: o.tall || 0.9, sparks: 8, t: T }, -1);
  if (ui && T > 16.6) for (let i = 4; i > 0; i--) { const t = T - i * 0.022; if (TELE.some(e => e.t > t && e.t <= T) || BLURS.some(b => b[0] > t && b[0] <= T)) continue; const g = UIK.at(t).L; lad(f, g, { tint: i % 2 ? BLU : SV, al: (0.42 - 0.08 * i) * smo(1, 9, sp), shade: 0 }); }
  const b = lad(f, S.L, { rim: ui ? SV : undefined, filter: o.filter, shade: o.shade }); if (b && ui) IK3.eyes({ x: b.head.x, y: b.head.y, r: 12 * b.S * b.head.s, ch: 'LANCE', th: b.th }, SV, o.eye ?? 0.9, 0.9);
  if (hot && q.on) IK3.aura(q.x, q.y, q.k, { col: BLU, inner: SVH, a: hot * 0.8, tall: o.tall || 0.9, sparks: 8, t: T }, 1); return b;
}
const contact = t => { const S = UIK.at(t), a = S.L.p, b = S.V.p; return [lerp(a[0], b[0], 0.78), Math.min(-14, b[1] - 54 + (t === 20.35 ? 28 : t === 22.05 ? 40 : t === 20.89 || t === 21.57 || t === 32.44 ? -22 : t === 27.33 || t === 27.54 ? 14 : 0)), 14]; };
// everything a kick does when it lands
function impacts(T) {
  const k = G(); for (const [t, w, big] of HITS) { const u = T - t; if (u < 0 || u > 0.4 || t >= FIRE - 0.1) continue; const q = IK3.P(contact(t)), d = Math.cos(UIK.at(t).L.yaw) >= 0 ? 1 : -1; if (!q.on) continue; const s = Math.min(1.6, q.k * 0.33);
    k.spark(q, u / (0.16 + 0.07 * big), s * (w < 0.6 ? 0.45 : 0.7 + 0.3 * big), COLS); if (big) k.shock(q, u / (0.2 + 0.08 * big), s * (0.55 + 0.35 * big), d, BLU); if (big > 1 && u < 0.05) k.burstLines(q, 40, 0.7 * (1 - u / 0.05), [SVH, BLU], T); }
}
const jolt = T => HITS.reduce((s, [t, w, big]) => { const u = T - t; return u < 0 || u > 0.3 ? s : Math.max(s, (w < 0.6 ? 3 : 6 + 9 * big) * Math.exp(-u * 16)); }, 0);
const mid = T => { let x = 0, y = 0, d = 0; for (let i = -3; i <= 3; i++) { const S = UIK.at(T + i * 0.06); x += S.V.p[0] * 0.6 + clamp(S.L.p[0], S.V.p[0] - 170, S.V.p[0] + 170) * 0.4; y += S.V.p[1] * 0.6 + S.L.p[1] * 0.4; d += Math.min(170, Math.abs(S.V.p[0] - S.L.p[0])); } return { x: x / 7, y: y / 7, d: d / 7 }; };   // (looks a little ahead and a little behind: the camera glides, whatever they do)
const orbit = (T, ang, D, h, f = 980, o = [0, 0]) => { const m = mid(T), p = Math.min(1, jolt(T) / 24); IK3.cam([m.x + o[0] + Math.sin(ang) * D, m.y - h, Math.cos(ang) * (D - 22 * p)], [m.x + o[0], m.y - 52 + o[1], 0], f); };
const FLIP = () => fighters.some(q => q.action && q.action.type === 'uiTransform' && q.action.D < 0);   // (the scene's the other way round: writing isn't)
const words = (s, y, size, a) => { if (a <= 0) return; ctx.save(); if (FLIP()) { ctx.translate(W, 0); ctx.scale(-1, 1); } ctx.globalAlpha = a; text(s, W / 2 + 3, y + 3, size, '#05060f', 'center'); text(s, W / 2, y, size, '#ffffff', 'center'); ctx.restore(); };
const bars = k => { ctx.fillStyle = '#000'; const h = 52 * k; ctx.fillRect(-OX - 300, -OY - 300, SW + 600, h + OY + 300); ctx.fillRect(-OX - 300, H - h, SW + 600, h + OY + 300); };

// ---- "HERE IT COMES" ----
function comes(f, w, T, S) {
  const k = G(), a = cl(UI.from, 12.35, T);
  if (T < 12.35) { IK3.cam([-70 + 14 * a, -30, 190 - 34 * a], [30, -46, 0], 980); k.field({ dark: 0.75 }); him(f, T, S, { shade: 0.5 }); }          // hunched over, his one arm hanging
  else if (T < 13.2) { const u = cl(12.35, 13.2, T); IK3.cam([-34, -52 + 3 * u, 84 - 14 * u], [18, -68, 0], 980); k.quake(T, 1.5 * u); k.field({ dark: 1 }); const b = him(f, T, S), o = smo(12.86, 12.94, T); if (b) { IK3.eyes({ x: b.head.x, y: b.head.y, r: 12 * b.S * b.head.s, ch: 'LANCE', th: b.th }, SV, o, 1 + 0.8 * (1 - smo(12.9, 13.15, T))); if (o > 0) k.lens(b.head.x, b.head.y, 700 * (1 - smo(12.9, 13.15, T)) + 1, 7, 0, SVH, 0.9); } }
  else { const u = cl(13.2, YELL, T); IK3.cam([-168 + 16 * u, -62, 150 - 10 * u], [10, -46, 0], 900); k.quake(T, 2 + 9 * u * u); k.field({ dark: 0.85 }); const q = IK3.P([35, -50, 0]); k.glow(q.x, q.y, 520 * u * u + 40, 460 * u * u + 40, BLU, 0.8 * u); k.rocks(T, 0.4 + 0.6 * u); IK3.ring([35, -2, 0], 240 * (1 - (u * 3) % 1), 5, SV, 0.7 * u); him(f, T, S); draw(w, S.V, {}); }
  k.vig(0.75); bars(E.out(a)); words('"HERE IT COMES..."', H - 72, 30, smo(UI.from + 0.1, UI.from + 0.3, T) * (1 - smo(13.0, 13.25, T)));
}
// ---- THE YELL ----
function scream(f, w, T, S) {
  const k = G(), t = T - YELL, wide = T > 15.1, u = wide ? T - 15.1 : t, cool = smo(15.8, 16.4, T); 
  if (!wide) IK3.cam([-52 - 10 * u, -34 - 10 * u, 128 + 46 * out(u)], [34, -62, 0], 940); else { const g = 0.62 - 0.5 * E.io(cl(15.1, 16.5, T)); IK3.cam([20 + Math.sin(g) * 330, -40 - 26 * cool, Math.cos(g) * 330], [4, -78 + 16 * cool, 0], 900); }
  k.quake(T, (wide ? 8 : 12) * (1 - cool) + 22 * Math.exp(-t * 9)); k.field({ dark: 0.55 * (1 - 0.6 * cool) }); const q = IK3.P([35, -55, 0]); k.glow(q.x, q.y, 900, 900, BLU, 0.5 * (1 - 0.7 * cool)); k.burstLines(q, 46, 0.38 * (1 - cool), [SVH, BLU, VIO], T);
  for (let i = 0; i < 4; i++) { const g = (t * 1.5 + i / 4) % 1; IK3.ring([35, -2, 0], 40 + 620 * g, 14 * (1 - g), i % 2 ? SVH : BLU, (1 - g) * (1 - cool)); }
  ctx.save(); for (let i = 0; i < 9; i++) { const g = (T * 2.3 + hash(i * 3.7)) % 1, x = q.x + (i - 4) * 46 * q.k * 0.5; k.lens(x * 1, q.y + 160 - 460 * g, 520, 20 * Math.sin(PI * g), PI / 2 + 0.05 * (i - 4), i % 2 ? BLU : SVH, 0.7 * (1 - cool)); } ctx.restore();   // (blades of light going up off him)
  k.rocks(T, 1 - cool); draw(w, S.V, { filter: 'brightness(1.15)' }); him(f, T, S, { aura: lerp(1, 0.4, cool), tall: lerp(1.9, 0.9, cool), eye: 1 }); IK3.motes(30, SV, 0.8, 3, [20, -520, 0], [600, 500, 300], 3, [0, -80, 0]); k.vig(0.5); bars(1 - smo(16.1, 16.5, T)); if (t < 0.3) k.fill('#ffffff', 1 - t / 0.3); if (t > 0.05 && t < 0.1) k.invert();
}
// ---- slipping theirs, walking past, and what lands once he's gone ----
function weave(f, w, T, S) {
  const k = G(), wk = smo(18.1, 18.6, T); orbit(T, lerp(-0.5, 0.42, E.io(cl(16.5, 18.2, T))) - 0.75 * wk, 236 - 20 * wk, 66 + 6 * wk, 960); k.field({ dark: 0.35 }); draw(w, S.V, {});
  for (const t of [16.85, 17.4, 17.98]) { const u = T - t + 0.03; if (u > 0 && u < 0.3) { lad(f, UIK.at(t - 0.13).L, { tint: SV, al: 0.6 * (1 - u / 0.3), shade: 0 }); const q = IK3.P([-6, -66, 10]); k.lens(q.x, q.y, 260, 7 * (1 - u / 0.3), 0.05, SVH, 0.8); } } him(f, T, S); k.vig(0.4);   // (the punch goes through where he just was)
}
const STORM = Array.from({ length: 10 }, (_, i) => ({ t: 19.3 + i * 0.1, a: i * 2.4 + 0.4, k: ['high', 'side', 'mid', 'torn', 'back', 'rise', 'hook', 'low', 'bikeB', 'side'][i] }));
function storm(f, w, T, S) {
  const k = G(), u = cl(19.28, 20.3, T); IK3.cam([-268 + 22 * u, -58, 196], [-96, -56, 0], 860); k.quake(T, jolt(T) * 0.7); k.field({ dark: 0.6 }); const vx = S.V.p;
  const G2 = STORM.filter(s => T > s.t - 0.04 && T < s.t + 0.2).map(s => { const M = K[s.k], c = Math.cos(s.a), n = Math.sin(s.a); return { s, z: n, p: [vx[0] + c * M.reach, -(M.y || 0) * 0.6, n * M.reach * 0.8], yaw: Math.atan2(-n, -c), ps: M.s }; }), ghost = g => { const r = T - g.s.t, al = smo(-0.04, 0, r) * (1 - smo(0.04, 0.2, r)); lad(f, { ...g, rot: 0 }, { tint: SV, al: 0.8 * al, shade: 0 }); };
  G2.filter(g => g.z < 0).forEach(ghost); draw(w, S.V, {}); G2.filter(g => g.z >= 0).forEach(ghost);
  for (const s of STORM) { const r = T - s.t; if (r < 0 || r > 0.2) continue; const q = IK3.P([vx[0] + 16 * Math.cos(s.a), -40 - 50 * hash(s.a), 14]); k.spark(q, r / 0.18, 0.55, COLS); } him(f, T, S); k.vig(0.5);   // (kicks from every side of them - and he's stood with his back to it)
}
// ---- THE KICKS ----
// ROUND THE CORNER: the kick goes at THEM, seen from past their shoulder - so with his hips turned over, the sole or the heel swings round to us as well. Both of them always in the shot.
// [from, to, which side of them he's on, how far round (0 = side-on), how high, how far back, WIDE]
const FRONT = [[20.26, 21.12, -1, 0.98, 58, 180, 0.5], [22.44, 22.86, -1, 0.95, 54, 190, 0.5], [23.32, 23.95, 1, 0.95, 26, 190, 0.5], [24.77, 25.98, -1, 1.0, 14, 185, 0.5], [27.6, 27.93, -1, 0.9, 36, 195, 0.5], [28.03, 28.34, 1, 0.95, 32, 195, 0.5], [30.9, 32.3, 1, 1.02, 56, 172, 0.46]].map(([a, b, s, g, h, d, w]) => ({ a, b, s, g, h, d, w }));
function frontCam(q, T) {
  let x = 0, y = 0; for (let i = -3; i <= 3; i++) { const S = UIK.at(clamp(T + i * 0.05, q.a, q.b)); x += (S.L.p[0] * 0.5 + S.V.p[0] * 0.5) / 7; y += (S.L.p[1] * 0.6 + S.V.p[1] * 0.4) / 7; }
  const u = cl(q.a, q.b, T), g = q.g * lerp(1.12, 0.88, u), d = q.d + 24 * Math.min(1, jolt(T) / 20) - 10 * u; WIDE = q.w;
  IK3.cam([x - q.s * Math.sin(g) * d, y - q.h, Math.cos(g) * d], [x, y - 58, 0], 900); return 0.45;
}
function sole(f, w, T, S, q) {
  const k = G(), leg = legOf(S), ft = foot(f, S, leg), near = HITS.reduce((m, h) => Math.abs(T - h[0]) < Math.abs(m) ? T - h[0] : m, 9), c = ft.on ? ft : { x: W / 2, y: H / 2, k: 5 };
  draw(w, S.V, {}); k.burstLines(c, 40, 0.34 * (1 - smo(0.03, 0.14, Math.abs(near))), [SVH, BLU], T);                                    // the air tearing off it
  // (the flash goes off BEHIND his boot: the sole's what you came to see)
  for (const [t, wt, big] of HITS) { const u = T - t; if (u < 0 || u > 0.3 || t < q.a) continue; const p = foot(f, UIK.at(t), legOf(UIK.at(t))); if (!p.on) continue; const s = 0.8 + 0.5 * big; k.spark(p, u / (0.16 + 0.07 * big), s * (wt < 0.6 ? 0.6 : 1), COLS); k.shock(p, u / (0.2 + 0.08 * big), s * 0.8, 1, BLU); if (big && u < 0.05) k.fill('#ffffff', 0.45 * (1 - u / 0.05)); }
  if (T > 31.14 && T < 32.3) { const n = Math.floor((T - 31.16) / 0.073); him(f, T, S); for (let i = 5; i > 0; i--) { if (n - i < 0) continue; const L = UIK.at(HUN[Math.min(16, n - i + 1)]).L; lad(f, { ...L, p: S.L.p, ps: { ...L.ps, k3: { ...L.ps.k3, lone: 'A' } } }, { tint: i % 2 ? BLU : SV, al: 0.85 - 0.12 * i, shade: 0 }); } lad(f, { ...S.L, ps: { ...S.L.ps, k3: { ...S.L.ps.k3, lone: 'A' } } }, { rim: SV, shade: 0 }); }   // THE HUNDRED KICKS: all of them still in the air
  else { him(f, T, S); trail(f, T, 0.8); }
  for (const e of TELE) { const u = T - e.t; if (u > 0 && u < 0.14) { const g = IK3.P(add(e.b, [0, -55, 0])); k.glint(g.x, g.y, 0.7, 1 - u / 0.14); } }
  k.vig(0.5); for (const [t, , big] of HITS) if (big > 1 && T >= t && T < t + 0.034) k.invert();
}
const CUTS = [22.86, 24.6, 26.62, 27.95, 28.5, 30.85, 33.3, 34.24, 34.9, 37.3];
function fight(f, w, T, S) {
  const k = G(), j = jolt(T), m = mid(T); let dark = 0.35, WIDE7 = 1;
  if (T < CUTS[0]) orbit(T, lerp(0.6, -0.62, E.io(cl(20.2, CUTS[0], T))), 236, lerp(40, 74, cl(20.3, 22.8, T)));
  else if (T < CUTS[1]) orbit(T, lerp(-0.55, 0.45, cl(CUTS[0], CUTS[1], T)), 262, 44);
  else if (T < CUTS[2]) { orbit(T, lerp(0.5, -0.5, E.io(cl(CUTS[1], CUTS[2], T))), 250, lerp(-26, 70, cl(CUTS[1], 26.4, T))); dark = 0.25; }                 // up in the air: from under them to over them
  else if (T < CUTS[3]) { const g = lerp(-0.5, 0.5, cl(CUTS[2], CUTS[3], T)), x = lerp(116, 190, smo(27.6, CUTS[3], T)); IK3.cam([x + Math.sin(g) * 290, -44, Math.cos(g) * 290], [x, -76, 0], 900); }   // (already waiting at the floor when they come down)
  else if (T < CUTS[4]) orbit(T, 0.3, 280, 60);
  else if (T < CUTS[5]) { const g = lerp(-0.45, 0.45, cl(CUTS[4], CUTS[5], T)); IK3.cam([Math.sin(g) * 390, -150, Math.cos(g) * 390], [0, -200, 0], 900); dark = 0.65; }
  else if (T < CUTS[6]) { const h = cl(30.85, 32.4, T); orbit(T, lerp(-0.42, 0.3, E.io(h)), lerp(225, 196, h) + 60 * smo(32.6, 33.2, T), 50, 980, [4, 0]); dark = 0.5; }
  else if (T < CUTS[7]) { const g = cl(33.3, 34.24, T); IK3.cam([-168, -330 + 14 * g, 176 - 26 * g], [-50, -430 + 34 * g, 0], 900); dark = 0.6; WIDE7 = 0.5; }                  // looking straight up at him, heel to the sky... and it comes down on you
  else if (T < CUTS[8]) { const g = cl(CUTS[7], CUTS[8], T); IK3.cam([-20 + 60 * g, -26, 330], [-40, -66, 0], 900); }
  else if (T < CUTS[9]) { const g = cl(CUTS[8], CUTS[9], T); IK3.cam([176 - 26 * g, -64, 214 - 20 * g], [-30, -48, 0], 860); }                                   // over his shoulder: they get back up
  else IK3.cam([20, -44, 262], [22, -58, 0], 900);
  const FR = FRONT.find(q => T >= q.a && T < q.b); WIDE = WIDE7; if (FR) dark = frontCam(FR, T);
  k.quake(T, FR ? j * 0.7 : j); k.field({ dark }); const spd = moving(T); if (T > 28.5 && T < 30.72) { const n = BL.filter(t => t - PASS <= T).length, d = n % 2 ? -1 : 1; k.lines(46, d < 0 ? 100 - T : T, 0.6, 0.16 * (hash(n * 3.1) - 0.5), [SVH, SV, BLU, VIO], 15000, 0.75); }   // (the air going with him, whichever way he's going)
  else if (T > 22.72 && T < 23.5 || T > 27.76 && T < 28.5 || T > 37.3 && T < 37.7) k.lines(32, T, 0.5, 0, [SVH, SV, BLU], 13000, 0.7);
  else if (T < 34) k.lines(20, Math.cos(S.L.yaw) >= 0 ? 100 - T : T, 0.34 * smo(5, 16, spd), 0, [SV, BLU], 12000, 0.55);   // (a gust off every quick step and kick)
  if (T > 34.18 && T < 34.3) k.lines(16, T, 0.6, PI / 2, [SVH, BLU], 5200, 0.8);
  for (const [t, x, s] of [[26.85, 120, 0.8], [34.28, -70, 1.3]]) { const u = T - t; if (u > 0 && u < 0.7) { k.puff([x, 0, -10], u / 0.7, s, 14); for (let i = 0; i < 3; i++) IK3.ring([x, -2, 0], 30 + 460 * s * out(u / 0.5 - i * 0.12), 12, i % 2 ? SVH : BLU, 0.9 - u * 1.8); } if (u > 0 && u < 0.05) k.fill('#ffffff', 0.75 * (1 - u / 0.05)); }   // the floor
  if (T > 26.85) crater(120, T - 26.85, 0.75); if (T > 34.28) crater(-70, T - 34.28, 1.25);
  for (const e of TELE) { const u = T - e.t; if (u < -0.01 || u > 0.18 || Math.hypot(...sub(e.a, e.b)) < 60) continue; k.zips(e.b, e.a, 1 - smo(0.04, 0.18, u), 0.9, 40, BLU); const q = IK3.P(add(e.b, [0, -55, 0])); k.glint(q.x, q.y, 0.7, 1 - u / 0.12); }
  BL.forEach((t, i) => { const u = T - t; if (u < -PASS || u > 0.13) return; const a = UIK.at(t - PASS + 0.001).L.p, b = UIK.at(Math.min(T, t + PASS)).L.p; const al = 1 - smo(0.03, 0.13, u), c = i % 2 ? VIO : BLU; if (u < 0) k.zips(b, a, al, 1.3, 90, c); else { const h = UIK.at(t).L.p; k.zips(h, a, al, 1.3, 90, c); k.zips(h, b, al, 1.3, 90, c); } });   // (in to them, and out the other side) if (T > 28.5 && T < 30.85) ribbon(T);
  if (FR) { sole(f, w, T, S, FR); return; }
  const inBlur = !(T > 28.5 && T < 30.82) || BLURS.some(b => T >= b[0] && T <= b[1]), near = S.L.p[2] >= S.V.p[2]; if (!near) { if (inBlur) him(f, T, S); trail(f, T); }
  draw(w, S.V, { filter: T > 35.6 && T < 37.7 ? 'brightness(0.9)' : undefined });
  if (T > 31.14 && T < 32.4) { const n = Math.floor((T - 31.16) / 0.073); for (let i = 0; i < 6; i++) { const g = HUN[clamp(n - i, 0, 16)]; lad(f, { ...UIK.at(g).L, p: S.L.p }, { tint: i % 2 ? BLU : SV, al: 0.5 - 0.06 * i, shade: 0 }); } for (let i = 0; i < 7; i++) { const s = Math.floor(T * 28) + i * 7, q = IK3.P([S.V.p[0] + 16, -34 - 56 * hash(s), 16]); k.lens(q.x + 60, q.y, 170, 7 * hash(s + 2) + 2, 0.16 * (hash(s + 4) - 0.5), SVH, 0.8); } }   // THE HUNDRED KICKS: all the places his leg has just been
  if (near) { if (inBlur) him(f, T, S); trail(f, T); }
  impacts(T); k.vig(0.38 + 0.2 * dark); for (const [t, , big] of HITS) if (big > 1 && T >= t && T < t + 0.034) k.invert();
}
function crater(x, t, s) { const q = IK3.P([x, 0, 0]); if (!q.on) return; ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(16,12,20,0.75)'; for (let i = 0; i < 13; i++) { const a = i / 13 * TAU + 0.3 * hash(i + x), R = (50 + 70 * hash(i * 3 + x)) * s * out(cl(0, 0.12, t)); ctx.lineWidth = 2.6 * q.k * 0.4 * s; ctx.beginPath(); for (let n = 0; n <= 4; n++) { const r = R * n / 4, b = a + (n ? 0.35 * (hash(i * 7 + n) - 0.5) : 0), z = clamp(Math.sin(b) * r, -145, 88), p = IK3.P([x + Math.cos(b) * r, 0, z]); ctx.lineTo(p.x, p.y); } ctx.stroke(); } ctx.restore(); }
// ---- KAMEHAMEHA ----
function kame(f, w, T, S) {
  const k = G(), go = T >= FIRE, u = cl(38.0, FIRE, T), t = T - FIRE, col = '#6fc4ff', e = cl(FIRE, UI.to, T);
  if (!go) { const g = E.io(u); IK3.cam([lerp(210, 84, g), lerp(-54, -48, g), lerp(210, 150, g)], [lerp(80, 26, g), -52 - 14 * (1 - g), 0], 900); } else IK3.cam([lerp(110, 190, e), -56, lerp(420, 500, out(e))], [lerp(170, 232, e), -82, 0], 860);
  k.quake(T, go ? 9 + 16 * Math.exp(-t * 8) : 1 + 6 * u); k.field({ dark: go ? 0.6 : 0.35 + 0.35 * u }); draw(w, S.V, {}); const b = him(f, T, S, { aura: 0.5 + 0.4 * u, tall: 1 + 0.5 * u, eye: 1 }); if (!b) return; const h = b.hA || b.hB || b.head, z = b.S;
  if (!go) { const r = (4 + 13 * u + Math.sin(T * 47)) * z, n = 16; k.glow(h.x, h.y, r * 6, r * 6, col, 0.9); FX3.orb(h.x, h.y, r, { col, rings: 3, speed: 3 }); for (let i = 0; i < n; i++) { const g = 1 - (T * 2.2 + hash(i * 3.1)) % 1, a = hash(i * 7.3) * TAU; k.lens(h.x + Math.cos(a) * g * 90 * z, h.y + Math.sin(a) * g * 90 * z, 34 * z * g, 2.4 * z * (1 - g), a, SVH, 0.8 * u); } }
  else { const q = IK3.P(add(S.V.p, [0, -55, 0])), a = Math.atan2(q.y - h.y, q.x - h.x), R = 2600 * out(cl(0, 0.16, t)), th = (30 + 4 * Math.sin(T * 70)) * z * (1 + 0.7 * e); ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(a); ctx.globalCompositeOperation = 'lighter';
    for (const [m, c, o] of [[2.6, BLU, 0.22], [1.6, col, 0.5], [1, '#bfe6ff', 0.85], [0.55, '#ffffff', 1]]) { ctx.globalAlpha = o; ctx.fillStyle = c; const y = th * m / 2; ctx.beginPath(); ctx.moveTo(0, -y * 0.55); ctx.quadraticCurveTo(70 * z * 0.4, -y, 130 * z * 0.4, -y); ctx.lineTo(R, -y * 1.25); ctx.lineTo(R, y * 1.25); ctx.lineTo(130 * z * 0.4, y); ctx.quadraticCurveTo(70 * z * 0.4, y, 0, y * 0.55); ctx.arc(0, 0, y * 0.75, PI / 2, PI * 1.5); ctx.fill(); }
    for (let i = 0; i < 12; i++) { const x = (hash(i * 5.1) * 1600 + T * 4200) % 1600; k.lens(x, th * 0.75 * (hash(i * 2.7) * 2 - 1), 130, 5, 0, SVH, 0.8); } ctx.restore();
    k.glow(h.x, h.y, 90 * z, 90 * z, '#ffffff', 0.7); for (let i = 0; i < 3; i++) { const g = (t * 2.4 + i / 3) % 1; FX3.ring3(h.x + Math.cos(a) * 60 * g * z, h.y + Math.sin(a) * 60 * g * z, th * (0.4 + 0.5 * g), th * (1 + 1.5 * g), a, 9 * (1 - g), SVH, 1 - g); } draw(w, S.V, { tint: '#eef7ff', al: 0.75, shade: 0 }); k.spark(q, (t * 5) % 1, 0.7, COLS); if (t < 0.12) k.fill('#ffffff', 0.9 * (1 - t / 0.12)); k.fill('#ffffff', smo(UI.to - 0.3, UI.to - 0.02, T)); }
  k.vig(0.45);
}
function scene_(f) {
  const a = f.action, w = a.victim, T = Math.min(a.songT, UI.to), S = UIK.at(T), c0 = ctx; G().use({ f, v: w, F: a.D, a: { home: { vx: a.cx, gy: a.gy } } }); IK3.jobs = []; WIDE = 1; ctx = sctx; ctx.save(); ctx.globalAlpha = 1;
  try { ctx.beginPath(); ctx.rect(-OX - 1, -OY - 1, SW + 2, SH + 2); ctx.clip(); if (a.D < 0) { ctx.translate(W, 0); ctx.scale(-1, 1); } (T < YELL ? comes : T < 16.5 ? scream : T < 19.28 ? weave : T < 20.24 ? storm : T < 38.0 ? fight : kame)(f, w, T, S); } finally { ctx.restore(); ctx = c0; IK3.jobs = []; D3.pend = null; }
}
const on = () => { const f = fighters.find(q => q.action && q.action.type === 'uiTransform' && q.action.victim && q.action.cx0 !== undefined); return f && UIK.can() && solo(f, f.action.victim) ? f : null; };
const hud0 = drawHUD; drawHUD = function () { const f = on(); if (!f) return hud0(); try { scene_(f); } catch (e) { console.warn(e); UIK.bad = true; UIK.err = e; hud0(); } };
UIK.scene = scene_;
}
