'use strict';
// ---------------- COLTEN'S ULTIMATES, IN 2.5D ----------------
//   ONE PUNCH (I / SIDE + I)   his eyes light up - the GIANT looms up behind them, lit from below - and one solid gauntlet, his own green one, wrapped in
//                              red power, comes out of the picture and swallows them
//   AIR SUPPORT (DOWN + I)     a solid gunship: turbines, twin tails, doors that open under her, a real bomb, and a mushroom cloud that rolls
//   THE SUN (his comeback)     a boiling ball of fire with loops of flame standing off it, the floor lifting toward it - squeezed to a star, thrown, and the blast
// The same moves, shot for shot: when things happen, where they are and what they hit is still 03-characters.js (the gunship, the nuke) and 05-ultimates.js.
// Drawing only. (The kit: 50-intro-kit-3d.js, the fire: 71-flame-king-3d.js. No WebGL, SKETCH or PIXEL mode: the flat drawing.)
const COL3 = { bad: false };
{
const { add, sub, mul, nrm, crs, smo, grid, ball, tube, plate, oval, PI2 } = R3.kit, { mm, mv, rz, ry } = FIRE3, box = IK3.boxTo, put = IK3.put, { fx, flush, bare, jet, comet, gl_, tongues, wipe } = FK3, { FLAME, BALL, TUBE, SHELL } = FK3.KIND;
const rx = a => [1, 0, 0, 0, Math.cos(a), Math.sin(a), 0, -Math.sin(a), Math.cos(a)];
const can = () => !COL3.bad && FK3.can(), less = () => (lowQuality() ? 0.55 : 1), fail = e => { console.warn(e); COL3.bad = true; COL3.err = e; };
const job = (M, T, R, s = 1, o = {}) => IK3.jobs.push({ M, T, R: s === 1 ? R : R.map(v => v * s), o });
const show = (env, a = 1) => { if (a <= 0.01) { IK3.jobs = []; return; } ctx.save(); ctx.globalAlpha *= Math.min(1, a); IK3.show(env); ctx.restore(); };
const dome = (x, y, r, fn) => { ctx.save(); ctx.beginPath(); ctx.rect(x - 4000, y - 6000, 8000, 6000); ctx.ellipse(x, y, r, r * 0.2, 0, 0, PI2); ctx.clip(); fn(); ctx.restore(); };   // (a dome of blast stands ON the floor)
const veil = (c, a) => { if (a <= 0) return; const v = viewBounds(); ctx.save(); ctx.globalAlpha = Math.min(1, a); ctx.fillStyle = c; ctx.fillRect(v.l - 60, v.t - 60, v.r - v.l + 120, v.b - v.t + 120); ctx.restore(); };
const rays = (x, y, n, L, col, a, t, w = 0.05) => { if (a <= 0) return; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = col; for (let i = 0; i < n; i++) { const g = i / n * PI2 + t, q = w * (0.5 + hash(i * 3.3)); ctx.globalAlpha = clamp(a * (0.55 + 0.45 * Math.sin(t * 40 + i * 2)), 0, 1); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(g - q) * L, y + Math.sin(g - q) * L); ctx.lineTo(x + Math.cos(g + q) * L, y + Math.sin(g + q) * L); ctx.fill(); } ctx.restore(); };

// ================ ONE PUNCH ================
const RED = '#ff2a1a', ARM = f => (f.look && f.look.astartes) || lookFor('COLTEN', 0).astartes || {};
const fistM = (f, short) => { const A = ARM(f); return IK3.mesh('colFist' + (short ? 1 : 0) + A.green, K => { IK3.gauntlet(K, 1, { short: true, A }); if (short) return; const G = A.green || '#2e9a3e', L = A.light || '#55c763', Y = A.gold || '#c98f4a';   // (the long one: a forearm that goes on back out of the picture)
  tube(K, [[-26, 0, 0], [-250, 0, 0]], u => 17 + 13 * Math.pow(u, 0.6), G, { C: 22, R: 12 }); for (const x of [-34, -86]) tube(K, [[x, 0, 0], [x - 5, 0, 0]], x < -50 ? 26 : 21, Y, { C: 22, R: 1, mode: 3, round: 1 }); box(K, -80, -27, -11, -42, -17, 11, L); for (const z of [-1, 1]) tube(K, [[-14, 7, z * 17], [-80, 8, z * 23]], 2.8, '#aeb6bd', { C: 8, R: 2, mode: 3, round: 1 }); }); };
// a fist pointing along X, thumb on our side of it, rolled over by `roll`
const along = (X, roll = 0) => { X = nrm(X); const Y = nrm(add([0, 1, 0], X, -X[1])); let Z = crs(X, Y); if (Z[2] < 0) Z = mul(Z, -1); const c = Math.cos(roll), s = Math.sin(roll); return [...X, ...add(mul(Y, c), Z, s), ...add(mul(Z, c), Y, -s)]; };
// him, turned out of the picture by `turn`. tips: where his head and hands really are
const bare0 = new WeakMap(), empty = L => { let o = bare0.get(L); if (!o) bare0.set(L, o = { ...L, bolter: false, powerFist: false }); return o; };   // (nothing in his hands: this is his own fist)
function him(f, x, y, ps, turn, big = 1, air) {
  const g0 = figureOf(f), g = { ...g0, look: empty(g0.look) }, th = f.face > 0 ? turn : Math.PI - turn, fig = { ...g, x, y, vx: 0, vy: 0, squash: 0, noScythe: true, rifle: false, pose: ps, sizeMul: big }; if (g.d3) fig.d3 = { ...g.d3, f: f.face, th, w: 0, up: 0, still: true, ...(air ? { gr: false } : {}) };
  return { fig, th, S: ((g.look && g.look.scale) || 1) * big, tips: d3Build(fig, { noHair: true }, 0).tips };
}
const redden = a => { const v = viewBounds(); ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = a; ctx.fillStyle = '#ff3a34'; ctx.fillRect(v.l - 60, v.t - 60, v.r - v.l + 120, v.b - v.t + 120); ctx.restore(); };   // (everything behind him goes red)
const solid = (q, line = FIG_OUTLINE_COLOR) => { drawFigure(q.fig, { tint: line, outline: FIG_OUTLINE }); drawFigure(q.fig, {}); D3.pend = null; };
const forearm = (q, arm) => { const a = arm[0] - arm[1]; return [Math.sin(a) * Math.cos(q.th), Math.cos(a), Math.sin(a) * Math.sin(q.th)]; };
const OP = ONE_PUNCH, OPP = ONE_PUNCH_POSE;
const COILED = pose({ lean: -0.52, bob: -18, armA: [-1.75, -3.35], armB: [1.15, -1.35], legA: [0.85, 0.9], legB: [-1.0, 0.4] }), THROWN = pose({ lean: 1.0, bob: -18, armA: [1.62, 0], armB: [-1.35, -0.9], legA: [1.3, 0.6], legB: [-1.2, 0.05] });
const eyesOf = f => {                                                             // the close-up: his head comes UP, shaking with it
  const a = f.action, k = easeOut(clamp(a.t / 0.2, 0, 1)), sh = Math.sin(time * 85) * 0.02 * a.eyes, low = { ...OPP.glare, lean: 0.62, armA: [0.35, -1.5], armB: [0.15, -1.7] };
  const p = lerpPose(low, OPP.glare, k); p.lean += sh; p.bob -= 2 * Math.sin(time * 9); return him(f, f.x, f.y, p, lerp(0.35, 0.8, k));
};
const giantPose = a => a.fist ? lerpPose(COILED, THROWN, easeOut(clamp((a.fist.t + 0.02) / 0.07, 0, 1))) : (() => { const k = clamp(a.t / OP.wind, 0, 1), p = lerpPose(OPP.glare, COILED, easeOut(clamp(k * 1.25, 0, 1))); p.lean += Math.sin(time * 70) * 0.016 * k; return p; })();
const giantOf = f => { const a = f.action, G = onePunchGiant(f, a).g, rise = a.fist ? 0 : 1 - easeOut(clamp(a.t / 0.16, 0, 1)); return him(f, G.x + f.face * 70, G.y + 240 * rise, giantPose(a), 0.62, G.sizeMul, true); };
// where THE FIST is: out of the giant's hand, through them, across the stage - and out toward us all the way
function fistAt(f) {
  const a = f.action, P = OP.fist, F = f.face, k = clamp(a.fist.t / P.life, 0, 1), e = a.fist.t < 0.18 ? 0.12 * a.fist.t / 0.18 : 0.12 + 0.3 * Math.pow(clamp((a.fist.t - 0.18) / (P.life - 0.18), 0, 1), 0.85), s = P.w * 0.66 / 42, z = lerp(-190, 20, e);
  const X = nrm([F, 0.05 * (1 - e), lerp(0.62, 0.3, e)]), front = [a.fist.x0 + F * (P.w * 0.3 + P.travel * e), lerp(a.fist.y, (a.v ? a.vy0 : a.fist.y) - 60, Math.min(1, k * 3)) - z * D3.TILT, z];
  return { k, e, s, X, at: add(front, X, -26 * s), front, R: along(X, lerp(-1.1, 0.12, easeOut(Math.min(1, k * 2.2)))), al: 1 - smo(0.75, 1, k) };
}
const HOTENV = { L: [0.35, -0.8, 0.45], dk: '#2c0f0c', ink: '#0c0202', w: 3.4, rim: '#ff3a1c', rimA: 1 };
const clouds = (f, T, fade) => {                                                  // the dark rolling behind him
  for (let i = 0; i < 13; i++) { const u = i / 12 * 2 - 1, y = cam.y + 40 - 210 * hash(i * 3.7) + 260 * Math.abs(u); put(IK3.cloud(i % 5, i % 3 ? '#5a1410' : '#7c1f14'), [cam.x + u * 980 + 26 * Math.sin(T * 1.3 + i), y, -470 - 90 * hash(i)], { s: 2 + 1.1 * hash(i * 5), ry: i, line: 0 }); } show({ dk: '#4a1020', w: 0, L: [0, 0.7, 0.6] }, fade * 0.8);
};
function punchBack(f) {
  const a = f.action, T = time; if (a.ph === 'reach') return false;
  if (a.ph === 'eyes') {
    const q = eyesOf(f), h = q.tips.head, k = a.eyes; veil('#120204', 0.5 + 0.2 * k); FX3.glow(h.x, h.y, 240, 190, '#c0200e', 0.45 * k); rays(h.x, h.y, 16, 520, '#ff5a24', 0.1 * k, T * 0.25);
    bare(() => { for (let i = 0; i < 26 * less(); i++) { const u = i / 25 * 2 - 1, l = (0.6 + 0.7 * hash(i * 3)) * (0.35 + 0.65 * k); fx(FLAME, f.x + u * 88, f.y - 4, -40 - 30 * hash(i), 9 + 5 * hash(i * 2), Math.sin(T * 7 + i) * 8, -115 * l, 0, i * 1.7, -0.2 + 0.1 * k, 1, 0.12); } flush(T); }); redden(0.85 * k);
    solid(q, k > 0.5 ? '#5a0a06' : FIG_OUTLINE_COLOR); a.q3 = null; return true;
  }
  const fly = a.ph === 'fly', fade = fly ? 1 - clamp(a.t / OP.after, 0, 1) : 1, v = viewBounds(), cx = (v.l + v.r) / 2, cy = (v.t + v.b) / 2; veil('#1c0203', 0.86 * fade);
  { const g = ctx.createRadialGradient(cx, cy, 40, cx, cy, (v.r - v.l) * 0.7); g.addColorStop(0, `rgba(255,44,18,${0.46 * fade})`); g.addColorStop(1, 'rgba(20,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(v.l - 60, v.t - 60, v.r - v.l + 120, v.b - v.t + 120); }
  if (fly) { const p = lerpPose(THROWN, OPP.punch, clamp(a.t / 0.3, 0, 1)); solid(him(f, f.x, f.y, p, 0.55)); return true; }
  const q = giantOf(f), H = q.tips.head, hd = q.tips.hA; rays(H.x, H.y + 60, 20, 1300, '#ff3a18', 0.12, T * 0.12, 0.07); bare(() => clouds(f, T, 1));
  bare(() => { for (let i = 0; i < 40 * less(); i++) { const u = hash(i * 4.1) * 2 - 1, life = (hash(i * 2.7) + T * (1.2 + hash(i))) % 1, l = 210 + 200 * hash(i * 7); fx(FLAME, q.fig.x + u * 330, a.vy0 !== undefined ? a.vy0 + 120 - 420 * life : f.y + 120 - 420 * life, -230 + 40 * hash(i), 22 + 16 * hash(i * 9), u * 40, -l * Math.sin(life * Math.PI), 0, i * 1.3, -0.3, 1, life * 0.7); } flush(T); });   // the red power pouring up off him
  redden(0.9);
  drawFigure(q.fig, { tint: '#ff3418', outline: FIG_OUTLINE }); drawFigure(q.fig, {}); D3.pend = null; drawFigure(q.fig, { tint: '#3a0304', alpha: 0.56 }); D3.pend = null; drawFigure(q.fig, { tint: '#c4180c', alpha: 0.3 }); D3.pend = null;
  const kk = a.fist ? 1 : clamp(a.t / OP.wind, 0, 1); if (!a.fist) bare(() => {      // his fist, drawn right back, the power swelling in it
    const X = nrm([f.face, 0.12, 0.75]), s = 0.4 * q.S * (1 + 0.35 * kk), R = 34 + 50 * kk, y = hd.y, p = [hd.x, y, 12]; gl_(p[0], p[1], 0, R * 3.2, RED, 0.9); for (let i = 0; i < 34 * less(); i++) { const g = i / 34 * PI2 + T * 3, c = Math.cos(g), d = Math.sin(g), z = Math.sin(i * 2.4) * 30, l = R * (0.7 + 0.9 * hash(i * 3 + Math.floor(T * 14))); fx(FLAME, p[0] + c * R * 0.42, p[1] + d * R * 0.42, z - 14, 9 + 9 * kk, c * l, d * l - l * 0.35, z * 0.3, i * 1.9, -0.16 + 0.16 * kk, 1, 0.1); } flush(T);
    job(fistM(f, true), p, along(X), s); show({ ...HOTENV, rimA: 0.6 + 0.6 * kk }); gl_(p[0], p[1], 40, R * 1.3, '#ff6a3a', 0.45 * kk); flush(T);
    for (let i = 0; i < 9; i++) { const u = 1 - (T * 2.6 + hash(i * 5)) % 1, g = i * 2.4, P = IK3.P([p[0] + Math.cos(g) * 330 * u, p[1] + Math.sin(g) * 330 * u, 20]), Q = IK3.P([p[0] + Math.cos(g) * (330 * u + 90), p[1] + Math.sin(g) * (330 * u + 90), 20]); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (1 - u) * kk; ctx.strokeStyle = i % 2 ? '#ff5a30' : '#ffd0a0'; ctx.lineWidth = 4 * P.k; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(P.x, P.y); ctx.lineTo(Q.x, Q.y); ctx.stroke(); ctx.restore(); }   // (everything being dragged into it)
  });
  const er = { x: H.x, y: H.y, r: 12 * q.S, ch: 'COLTEN', th: q.th }; IK3.eyes(er, '#ff4a2a', 1, 1.5); IK3.eyes(er, '#ffffff', 0.9, 0.9); return true;
}
function punchFront(f) {
  const a = f.action, T = time; if (a.ph === 'reach') return;
  if (a.ph === 'eyes' && a.eyes > 0) {
    const q = eyesOf(f), H = q.tips.head, e = a.eyes, pop = 1 + 0.8 * Math.max(0, 1 - Math.abs(a.t - 0.16) / 0.1); IK3.eyes({ x: H.x, y: H.y, r: 12 * q.S, ch: 'COLTEN', th: q.th }, OP.gold, e, 1.25 * pop);
    const x = H.x + 8 * q.S * Math.cos(q.th), y = H.y + 1; FX3.glow(x, y, 120 * e * pop, 3.2, '#ffe9a0', e); FX3.glow(x, y, 46 * pop, 34 * pop, OP.gold, 0.4 * e);
  }
  if (!a.fist) return; const Q = fistAt(f), { X, s, front, at, k, e } = Q, F = f.face; if (Q.al <= 0) return;
  bare(() => {
    const U = nrm(crs(X, [0, 1, 0])), V = crs(X, U), n = Math.round(40 * less()), gone = smo(0.5, 1, k), ring = (t, r, l) => add(add(add(at, X, l), U, Math.cos(t) * r), V, Math.sin(t) * r);
    for (let i = 0; i < 5; i++) { const p = add(at, X, -i * 26 * s); gl_(p[0], p[1], p[2], s * (46 - 4 * i), RED, 0.8 * Q.al); }
    for (let i = 0; i < n; i++) { const t = i / n * PI2 + T * 5, L = (hash(i * 3.1) + T * 2.4) % 1, r = (18 + 7 * L) * s, p = ring(t, r, (16 - 95 * L) * s); if (Math.sin(t) * 0 + p[2] > at[2] + 4 * s) continue; const l = (16 + 26 * hash(i * 7)) * s; fx(FLAME, p[0], p[1], p[2], (2.4 + 2 * hash(i)) * s, -X[0] * l, -X[1] * l, -X[2] * l, i * 1.7, -0.3, 1, Math.max(gone, L * 0.5)); }
    ctx.save(); ctx.globalAlpha *= Q.al; flush(T); ctx.restore();
    for (let i = 0; i < 12; i++) { const t = i * 2.4, r = (26 + 26 * hash(i)) * s, p = ring(t, r, -20 * s); IK3.trail(p, add(p, X, -(60 + 60 * hash(i * 3)) * s), 1.1 * s, i % 3 ? '#ff4a24' : '#ffc080', 0.7 * Q.al); }
    job(fistM(f, true), at, Q.R, s); show({ ...HOTENV, w: 5 }, Q.al);
    for (let i = 0; i < n * 0.5; i++) { const t = i / (n * 0.5) * PI2 - T * 6, L = (hash(i * 5.3) + T * 3) % 1, p = ring(t, 21 * s, (6 - 60 * L) * s), l = (9 + 13 * hash(i * 9)) * s; if (p[2] < at[2] + 6 * s) continue; fx(FLAME, p[0], p[1], p[2], 1.3 * s, -X[0] * l, -X[1] * l - 3 * s, -X[2] * l, i * 2.3, -0.2, 0.9, Math.max(gone, L * 0.8)); }   // (licking back over the near side of it)
    for (let i = 0; i < 3; i++) { const q = 1 + 0.32 * i, p = add(front, X, (3 + 2 * i) * s); fx(SHELL, p[0], p[1], p[2], 27 * s * q, -X[0] * 46 * s * q, -X[1] * 46 * s * q, -X[2] * 46 * s * q, i, 0.5 - 0.16 * i, (0.6 - 0.17 * i) * Q.al, 0, 0, 1.5); }   // the air piled up in front of it
    ctx.save(); ctx.globalAlpha *= Q.al; flush(T); ctx.restore();
    if (a.v || a.vx0 !== undefined) { const c = IK3.P([a.vx0, a.vy0 - 55, 0]); for (let i = 0; i < 4; i++) { const u = clamp((a.fist.t - 0.03 - i * 0.045) / 0.34, 0, 1); if (u > 0 && u < 1) FX3.ring3(c.x + F * 40 * i * c.k, c.y, (90 + 210 * easeOut(u)) * c.k * 0.45, (90 + 470 * easeOut(u)) * c.k, 0.08 * F, (30 * (1 - u) + 3) * c.k, i % 2 ? '#ffffff' : '#ff6a3a', 1 - u); }   // rings going out round where they were standing
      const u = a.fist.t; for (let i = 0; i < 26 * less(); i++) { const g = hash(i * 2.2) * PI2, d = 420 + 900 * hash(i * 3.9), y = a.vy0 - 6 - (300 + 620 * hash(i * 5.3)) * u + 1100 * u * u; if (y < a.vy0 + 4) put(IK3.rock(i % 4, i % 3 ? '#4a2a24' : '#c8482a'), [a.vx0 + (Math.cos(g) * 0.7 + F * 0.8) * d * u, y, Math.sin(g) * 220 * u * 2], { s: 0.12 + 0.24 * hash(i * 7), rx: T * 9 + i, rz: T * 7 + i }); } show({ ...HOTENV, w: 1.8 }, Q.al); }
  });
}
const back0 = drawColtenOnePunchBack; drawColtenOnePunchBack = function () {
  if (!can()) return back0(); const L = fighters.filter(f => f.action && f.action.type === 'cOnePunch'), a0 = ctx.globalAlpha;
  try { sunBack(); nukesBack(); if (L.some(f => f.action.ph === 'reach')) back0(); else for (const f of L) punchBack(f); } catch (e) { fail(e); wipe(); ctx.globalAlpha = a0; back0(); }
};
const front0 = drawColtenOnePunch; drawColtenOnePunch = function () { if (!can()) return front0(); try { for (const f of fighters) if (f.action && f.action.type === 'cOnePunch') punchFront(f); } catch (e) { fail(e); wipe(); front0(); } };
// THE IMPACT FRAME (white, everyone black): him behind them, black - and that fist, the only colour in it
const imp0 = drawImpactFrameWorld; drawImpactFrameWorld = function () {
  imp0(); if (!can()) return; const f = fighters.find(q => q.action && q.action.type === 'cOnePunch' && q.action.fist); if (!f) return;
  try { const q = giantOf(f), a = f.action, Q = fistAt(f); drawFigure(q.fig, { tint: '#0a0000' }); IK3.eyes({ x: q.tips.head.x, y: q.tips.head.y, r: 12 * q.S, ch: 'COLTEN', th: q.th }, '#ff2a1a', 1, 1.6); bare(() => { job(fistM(f), Q.at, Q.R, Q.s, { tint: '#ff2414', tk: 2 }); show({ L: [0.4, -0.8, 0.3], dk: '#1a0000', ink: '#000000', w: 7 }); }); if (a.v) { drawFigure(figureOf(a.v), { tint: '#ffffff', alpha: 1 }); } D3.pend = null; } catch (e) { fail(e); wipe(); }
};

// ================ AIR SUPPORT: THE GUNSHIP ================
// facing x, y down, 400 long, the same outline as the flat one. SEC: x, its top, its bottom, half its width
const SEC = [[-206, -14, 0, 18], [-203, -34, 14, 38], [-180, -42, 26, 48], [-60, -54, 36, 58], [60, -51, 41, 58], [118, -44, 44, 53], [150, -38, 38, 45], [172, -18, 33, 34], [188, 2, 20, 21], [192, 7, 13, 6]], K0 = '#14161b', STEEL = '#59616c', IRON = '#2b2f37';
const secAt = x => { let i = 0; while (i < SEC.length - 2 && SEC[i + 1][0] < x) i++; const a = SEC[i], b = SEC[i + 1], u = clamp((x - a[0]) / (b[0] - a[0]), 0, 1); return a.map((v, k) => lerp(v, b[k], u)); };
const sq = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p), skin = (x, a, g = 0) => { const [, t, b, w] = secAt(x), c = Math.cos(a), s = Math.sin(a); return [x, (t + b) / 2 + sq(s, 0.5) * ((b - t) / 2 + g), sq(c, 0.5) * (w + g)]; };
const loft = (K, x0, x1, n, g, col, o = {}) => grid(K, 36, n, (i, r) => skin(lerp(x0, x1, r / n), i / 36 * PI2, g), col, { wrap: true, ...o });
const both = fn => { for (const s of [-1, 1]) fn(s); };
const pal = S => { const A = S.A, G0 = A.green || '#2e9a3e'; return { G: shade(G0, 0.8), D: A.dark || shade(G0, 0.6), L: G0, Y: A.gold || '#c98f4a', key: G0 + (A.gold || '') }; };
const hullM = C => IK3.mesh('colShip' + C.key, K => {
  const S = SEC.map(q => q[0]); grid(K, 36, SEC.length - 1, (i, r) => skin(S[r], i / 36 * PI2), (i, r) => { const s = Math.sin(i / 36 * PI2); return s > 0.45 ? STEEL : s < -0.8 ? C.D : C.G; }, { wrap: true, ctr: [0, -4, 0] });
  loft(K, 8, 66, 2, 1.6, C.L); for (const x of [-150, -100, -20, 8, 66, 112]) loft(K, x - 1.6, x + 1.6, 1, 2.6, C.D, { ol: 0.3 });                                         // the light panel, and the seams
  loft(K, -176, 124, 5, -0.5, C.D); both(s => { box(K, -176, -8, s * 57 - 3, 100, -3, s * 57 + 3, C.Y, { ol: 0.4 }); for (let x = -168; x < 110; x += 15) ball(K, skin(x, s > 0 ? -0.62 : Math.PI + 0.62, 1), [1.7, 1.7, 1.7], '#9aa4b0', { C: 6, R: 5, ol: 0 }); });
  ball(K, [110, -42, 0], [31, 15, 31], K0, { C: 22, R: 12, mode: 3 }); both(s => { ball(K, [122, -46, s * 12], [15, 8.5, 9], '#5fd4ff', { C: 12, R: 8, mode: 3, ol: 0.5 }); }); box(K, 84, -58, -2.5, 140, -52, 2.5, C.G);                    // the cockpit
  box(K, -40, -72, -24, 44, -50, 24, C.D); ball(K, [2, -72, 0], [36, 12, 22], C.G, { C: 20, R: 10 }); both(s => { tube(K, [[34, -70, s * 11], [152, -68, s * 11]], u => 4.6 - 0.8 * u, IRON, { C: 12, R: 4, line: 1, mode: 3 }); tube(K, [[146, -68, s * 11], [164, -67.7, s * 11]], 7, K0, { C: 12, R: 2, line: 1, round: 1 }); });   // the turret on her back, two long guns
  both(s => {
    plate(K, [[-142, -36], [-190, -36], [-222, -108], [-188, -108]], [0, 0, s * 38], [1, 0, 0], [0, 1, 0], 7, C.G); plate(K, [[-196, -96], [-216, -96], [-222, -108], [-188, -108]], [0, 0, s * 38], [1, 0, 0], [0, 1, 0], 8.6, C.Y, { ol: 0.4 });             // twin tails
    plate(K, [[-40, 46], [-150, 46], [-214, 142], [-160, 150]], [0, 26, 0], [1, 0, 0], [0, 0, s], 9, C.G); plate(K, [[-172, 126], [-204, 126], [-214, 142], [-160, 150]], [0, 26, 0], [1, 0, 0], [0, 0, s], 11, C.Y, { ol: 0.4 });                          // swept wings
    for (const q of [84, 112]) { tube(K, [[-170, 36, s * q], [-92, 36, s * q]], 7.5, IRON, { C: 12, R: 4, line: 1, round: 1 }); ball(K, [-90, 36, s * q], [11, 7, 7], '#d8342a', { C: 12, R: 8, mode: 3 }); }                                              // missiles under them
    tube(K, [[-118, 12, s * 48], [-118, 12, s * 74]], 33, K0, { C: 26, R: 3, line: 1 }); tube(K, u => [-118 + Math.cos(u * PI2) * 31, 12 + Math.sin(u * PI2) * 31, s * 75], 4.2, STEEL, { C: 8, R: 32, ref: [0, 0, 1], mode: 3 });                       // the turbine's housing
    for (const y of [-19, 5]) { tube(K, [[-196, y, s * 22], [-216, y, s * 22]], u => 10.5 + 2.5 * u, IRON, { C: 14, R: 3, line: 1 }); ball(K, [-215, y, s * 22], [3, 9.5, 9.5], '#ffb63a', { C: 12, R: 6, mode: 1, ol: 0 }); }
    plate(K, [[-60, -13], [-96, -30], [-90, -13], [-72, -4], [-66, 6], [-60, 12], [-54, 6], [-48, -4], [-30, -13], [-24, -30]].map(p => [p[0] + 18, p[1] - 8]), [0, 0, s * 60], [1, 0, 0], [0, 1, 0], 3, C.Y, { ol: 0.7 }); ball(K, [-42, -26, s * 60], [5, 6, 2.5], C.Y, { C: 10, R: 8, ol: 0.6 });   // the eagle
    tube(K, [[128, 22, s * 46], [178, 24, s * 48]], u => (u < 0.4 ? 7 : 3.6), IRON, { C: 10, R: 6, line: 1, mode: 3 }); ball(K, [183, 14, s * 12], [4, 4.5, 5], '#fff3b0', { C: 10, R: 8, mode: 1, ol: 0.5 });                                          // cheek guns, nose lights
  });
  box(K, -22, 36, -34, 62, 47, 34, C.D); box(K, -14, 44, -26, 54, 48, 26, '#07080a', { ol: 0 });                                                                          // the bomb bay
});
const stripeT = () => IK3.tex('colStripe', 512, 128, c => { c.fillStyle = '#f2c230'; c.fillRect(0, 0, 512, 128); c.fillStyle = '#111111'; for (let x = -128; x < 640; x += 64) { c.beginPath(); c.moveTo(x, 128); c.lineTo(x + 32, 128); c.lineTo(x + 96, 0); c.lineTo(x + 64, 0); c.fill(); } });
const noseM = () => IK3.mesh('colNose', K => grid(K, 36, 5, (i, r) => skin(lerp(150, 178, r / 5), i / 36 * PI2, 1.8), '#ffffff', { wrap: true, uv: (i, r) => [i / 36, r / 5, 9] }));
const fanM = () => IK3.mesh('colFan', K => { for (let i = 0; i < 8; i++) { const a = i / 8 * PI2, c = Math.cos(a), s = Math.sin(a); plate(K, [[6, -3], [28, -7], [28, 4], [6, 3]], [0, 0, 0], [c, s, 0.18], [-s, c, 0.3], 1.6, '#8b95a2', { ol: 0.5 }); } ball(K, [0, 0, 0], [9, 9, 6], '#ffb02e', { C: 14, R: 8, mode: 1 }); });
const doorM = C => IK3.mesh('colDoor' + C.key, K => box(K, -14, -1.5, 0, 54, 1.5, 26, STEEL));
const SKY = { L: [-0.35, -0.8, 0.5], dk: '#5f6688', w: 2.6, ink: '#0c0d10', rim: '#ffe2b0', rimA: 0.25 };
function gunship(S) {
  const T = time, k = AIRSTRIKE.sc, d = S.dir, C = pal(S), mid = (stageL() + stageR()) / 2, past = ((S.x + d * 20 * k) - mid) * d / AIRSTRIKE.speed;                      // (past: seconds since she let it go)
  const open = smo(-0.75, -0.25, past) * (1 - smo(0.5, 1.1, past)), kick = past > 0 ? Math.exp(-past * 3) * Math.sin(Math.min(past * 9, Math.PI)) : 0, y = S.y + Math.sin(T * 3) * 3 - 16 * kick, yaw = 0.24 + 0.05 * Math.sin(T * 0.9), R = mm(ry(d > 0 ? yaw : Math.PI - yaw), mm(rx(d * (0.13 + 0.05 * Math.sin(T * 1.7))), rz(0.05 - 0.09 * kick + 0.012 * Math.sin(T * 2.3)))), O = [S.x, y, 0], at = p => add(O, mul(mv(R, p), k));
  for (const s of [-1, 1]) { const b = mv(R, [-1, 0, 0]); for (const yy of [-19, 5]) { const p = at([-214, yy, s * 22]); jet(p[0], p[1], p[2], b, 190 + 30 * hash(Math.floor(T * 30) + s), 25, 0.75, 0.12, T + s + yy, { n: 6 }); } } flush(T);
  job(hullM(C), O, R, k); job(noseM(), O, R, k, { tex: stripeT(), line: 0 }); for (const s of [-1, 1]) { job(fanM(), at([-118, 12, s * 73]), mm(R, rz(T * 26)), k); job(doorM(C), at([0, 49, s * 26]), mm(R, s > 0 ? mm(ry(0), rx(Math.PI - 1.7 * open)) : rx(1.7 * open)), k, { line: 0.7 }); } IK3.show(SKY);
  for (const s of [-1, 1]) { const p = at([186, 14, s * 12]); gl_(p[0], p[1], p[2], 42, '#fff0b0', 0.75); } if (S.flashT > 0) { const p = at([20, 60, 0]); gl_(p[0], p[1], p[2], 120, '#ffe08a', S.flashT / 0.15); } flush(T);
  const a = IK3.P(at([188, 16, 12])), g = IK3.P([S.x + d * 470, STAGE.y, 0]), w = 110 * g.k; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const l = ctx.createLinearGradient(a.x, a.y, g.x, g.y); l.addColorStop(0, 'rgba(255,240,180,0.34)'); l.addColorStop(1, 'rgba(255,240,180,0)'); ctx.fillStyle = l; ctx.beginPath(); ctx.moveTo(a.x, a.y - 4); ctx.lineTo(g.x + w, g.y); ctx.lineTo(g.x - w, g.y); ctx.fill(); ctx.restore();   // her searchlight, ahead of her on the floor
}
const under = S => { ctx.save(); ctx.beginPath(); ctx.rect(stageL(), STAGE.y - 40, stageR() - stageL(), 120); ctx.clip(); for (const [w, a] of [[1, 0.2], [0.72, 0.2]]) { ctx.fillStyle = `rgba(8,4,14,${a})`; ctx.beginPath(); ctx.ellipse(S.x, STAGE.y + 3, 260 * AIRSTRIKE.sc * w, 24 * w, 0, 0, PI2); ctx.fill(); } ctx.restore(); };   // (her shadow)
// THE BOMB: nose along x
const bombM = () => IK3.mesh('colBomb', K => {
  const P = [[-31, 9], [-26, 13], [-10, 15], [8, 14.5], [22, 10], [31, 4.5], [34, 0.3]], pr = x => { let i = 0; while (i < P.length - 2 && P[i + 1][0] < x) i++; const u = clamp((x - P[i][0]) / (P[i + 1][0] - P[i][0]), 0, 1); return lerp(P[i][1], P[i + 1][1], u); };
  grid(K, 24, 20, (i, r) => { const x = lerp(-31, 34, r / 20), a = i / 24 * PI2; return [x, Math.cos(a) * pr(x), Math.sin(a) * pr(x)]; }, (i, r) => (r > 13 ? '#3e4528' : '#66723c'), { wrap: true, mode: 3, ctr: [0, 0, 0] }); ball(K, [-31, 0, 0], [2, 9, 9], '#2a2f1c', { C: 14, R: 6, ol: 0.4 });
  for (const x of [-20, 11]) tube(K, [[x - 2.4, 0, 0], [x + 2.4, 0, 0]], pr(x) + 0.9, '#ffd23f', { C: 24, R: 1, line: 1, ol: 0.4 });
  for (let i = 0; i < 4; i++) { const a = i / 4 * PI2 + 0.785, B = [0, Math.cos(a), Math.sin(a)]; plate(K, [[-20, 11], [-46, 25], [-50, 25], [-46, 6], [-30, 6]], [0, 0, 0], [1, 0, 0], B, 2.2, '#3e4528'); } tube(K, u => [-46, Math.cos(u * PI2) * 19, Math.sin(u * PI2) * 19], 2, '#2a2f1c', { C: 6, R: 26, ref: [1, 0, 0] });   // fins, and the ring round them
  for (const s of [-1, 1]) { plate(K, oval(7.4, 7.4, 20), [-4, 0, s * 15], [1, 0, 0], [0, 1, 0], 1.6, '#ffd23f', { ol: 0.4 }); for (let j = 0; j < 3; j++) { const a = j * PI2 / 3 - Math.PI / 2, pts = [[0, 0]]; for (let q = -3; q <= 3; q++) pts.push([Math.cos(a + q * 0.17) * 6.2, Math.sin(a + q * 0.17) * 6.2]); plate(K, pts, [-4, 0, s * 16.1], [1, 0, 0], [0, 1, 0], 1, '#14140f', { ol: 0 }); } }
});
const rnd0 = drawColtenRound; drawColtenRound = function (s) {
  if (!s.nuke || !can()) return rnd0(s);
  try { bare(() => { const n = s.trail.length; for (let i = 0; i < n; i++) { const q = s.trail[i], u = i / n; put(IK3.cloud(i % 5, '#b9b2ac'), [q.x, q.y - 14, -10], { s: 0.13 + 0.17 * (1 - u), ry: i, line: 0 }); } show({ dk: '#6a6070', w: 0 }, 0.7); gl_(s.x, s.y, 0, 90, '#ff8a2a', 0.35 + 0.25 * Math.sin(time * 30)); flush(time); job(bombM(), [s.x, s.y, 10], mm(rz(Math.atan2(s.vy, s.vx)), rx(time * 3)), 1.3); IK3.show(SKY); }); } catch (e) { fail(e); wipe(); rnd0(s); }
};
// ================ THE NUKE ================
const HEAT = ['#fff0b0', '#ffc45a', '#ff8a34', '#d8552a', '#94402c', '#61403a', '#4a3a3c'], puffM = (v, h) => IK3.mesh('colPuff' + v + h, K => { for (let i = 0; i < 6; i++) { const a = i * 2.4 + v, u = 1 - 2 * (i + 0.5) / 6, c = Math.sqrt(1 - u * u) * 26, r = 27 + 12 * hash(i * 3.1 + v * 7); ball(K, [Math.cos(a) * c, u * 24, Math.sin(a) * c], [r, r * 0.92, r], HEAT[h], { C: 14, R: 10, mode: 11, ol: 0 }); } });
const puff = (x, y, z, r, heat, i) => { if (r > 1) put(puffM(i % 3, clamp(Math.round(heat), 0, 6)), [x, y, z], { s: r / 48, ry: i * 1.7, rx: i, line: 0 }); };
function mushroom(N) {                                                            // behind everyone: the ball of fire, then the cloud, rolling over and over as it climbs
  const t = N.t, T = time, x = N.x, y = N.y, fb = easeOut(clamp(t / 0.35, 0, 1)), q = less(), fade = t > 2 ? Math.max(0, 1 - (t - 2) / 1.2) : 1, Z = -150;
  veil('#2a0a04', 0.5 * smo(0, 0.1, t) * (1 - smo(0.6, 1.8, t))); FX3.glow(x, y - 160, 1500, 1000, '#ff8a2a', 0.8 * (1 - smo(0.4, 1.9, t)));
  bare(() => {
    if (t < 1.25) { const R = 470 * (0.3 + 0.7 * fb), g = smo(0.4, 1.2, t); gl_(x, y - 60, Z, R * 2.3, '#ff7a1a', 1 - g); fx(BALL, x, y - R * 0.18, Z - R * 0.35, R, 0, -R * 0.35 * smo(0.2, 1, t), 0, 3, 0.55 - 0.85 * smo(0.05, 1, t), 1, g, 0, 0.42);
      tongues(44 * q, (i, u) => { const a = Math.PI * u, c = Math.cos(a), s = Math.sin(a), l = R * (0.25 + 0.4 * hash(i * 3.3)) * (1 - g); fx(FLAME, x + c * R * 0.88, y - s * R * 0.9, Z + 30, R * 0.085, c * l, -s * l - l * 0.3, 0, i * 1.9, 0.1 - 0.35 * t, 1, g); }); flush(T, { floor: y + 8 }); }
    if (t > 0.22) {
      const rise = easeOut(Math.min(1, (t - 0.22) / 1.35)), grow = Math.min(1, (t - 0.22) / 0.3), top = y - 110 - 400 * rise, cap = (95 + 135 * rise) * grow, cool = smo(0.3, 2.2, t) * 4.2, roll = t * 3.4;
      const nS = Math.round(9 * q) + 3; for (let i = 0; i < nS; i++) for (let j = 0; j < 3; j++) { const u = ((i + j / 3) / nS + t * 0.22) % 1, a = j * 2.1 + i * 1.3 + t * 1.4, w = (34 + 26 * Math.pow(1 - u, 2) + 20 * u) * grow; puff(x + Math.cos(a) * w * 0.55, lerp(y, top + cap * 0.3, u), Z + Math.sin(a) * w * 0.55, w * 0.95, cool + 1.8 - 1.5 * u + hash(i * 3 + j), i + j); }   // the stem
      const M = Math.round(15 * q) + 2; for (let i = 0; i < M; i++) for (let j = 0; j < 5; j++) { const a = i / M * PI2 + j * 0.2, p = j / 5 * PI2 - roll + hash(i * 7) * 0.8, rr = cap * (0.62 + 0.36 * Math.cos(p)), yy = top + Math.sin(p) * cap * 0.34, inner = Math.cos(p) < -0.1 || Math.sin(p) > 0.5; puff(x + Math.cos(a) * rr, yy, Z + Math.sin(a) * rr * 0.8, cap * (0.3 + 0.07 * hash(i * 5 + j)), cool + (inner ? 0.2 : 2) + 0.9 * hash(i + j * 9), i + j); }   // the cap: a ring turning inside out
      for (let i = 0; i < 9; i++) { const a = i * 2.4, d = Math.sqrt(i / 9) * cap * 0.62; puff(x + Math.cos(a) * d, top - cap * (0.42 - 0.18 * (i / 9)), Z + Math.sin(a) * d * 0.8, cap * 0.42, cool + 1.5 + hash(i * 3), i); }
      const sk = easeOut(clamp((t - 0.22) / 1, 0, 1)); for (let i = 0; i < 26 * q; i++) { const a = i / (26 * q) * PI2, d = 120 + 520 * sk * (0.85 + 0.3 * hash(i * 3)); puff(x + Math.cos(a) * d, y - 14 - 22 * hash(i * 5), Z * 0.4 + Math.sin(a) * d * 0.18, (44 + 34 * sk) * (1 - 0.6 * smo(1.2, 2.4, t)), cool + 2.6 + hash(i), i); }                          // dust running out along the floor
      show({ dk: t < 1.2 ? '#a83a1c' : '#5a4650', w: 0, L: [-0.35, -0.75, 0.55], rim: '#ffa04a', rimA: 0.7 * (1 - smo(0.6, 2.2, t)) }, fade); gl_(x, top + cap * 0.35, Z + 60, cap * 1.2, '#ffb04a', 0.8 * (1 - smo(0.6, 2, t))); flush(T);
      for (const [h, w] of [[0.45, 1.05], [0.75, 0.75]]) { const c = IK3.P([x, lerp(y, top, h), Z]), u = smo(0.45, 1.2, t); FX3.ring3(c.x, c.y, cap * w * (0.5 + 0.9 * u) * c.k, cap * w * (0.5 + 0.9 * u) * 0.24 * c.k, 0, 13 * c.k, '#fff0dc', 0.6 * u * (1 - smo(1.4, 2.4, t))); }                                                                                                  // the white collars round the stem
    }
  });
}
function nukeFront(N) {                                                           // over everyone: the flash, the wave going out through them, what it threw up
  const t = N.t, T = time, x = N.x, y = N.y; if (t < 0.4) FX3.glow(x, y - 60, 1500, 1100, '#fff6d8', 0.95 * (1 - t / 0.4)); if (t > 1.6) return;
  bare(() => { const c = IK3.P([x, y, 0]); for (let i = 0; i < 3; i++) { const u = (t - i * 0.09) / 0.9; if (u > 0 && u < 1) { const r = (80 + 1350 * easeOut(u)) * c.k; FX3.ring3(c.x, c.y, r, r * 0.2, 0, (40 * (1 - u) + 3) * c.k, i % 2 ? '#ffb45a' : '#ffffff', (1 - u) * 0.95); } }
    if (t < 0.7) { const u = t / 0.7, R = 200 + 900 * easeOut(u); fx(SHELL, x, y - R, 0, R, 0, R, 0, 1, 0.5, 0.75 * (1 - u), 0, 0, 2.4, 2); dome(x, y, R, () => flush(T)); }
    for (let i = 0; i < 34 * less(); i++) { const g = hash(i * 2.2) * PI2, d = 300 + 640 * hash(i * 3.9), yy = y - 20 - (560 + 760 * hash(i * 5.3)) * t + 900 * t * t; if (yy < y) { const X = x + Math.cos(g) * d * t, z = Math.sin(g) * 260 * t; put(IK3.rock(i % 4, i % 3 ? '#5a4036' : '#ff8a3a'), [X, yy, z], { s: 0.14 + 0.32 * hash(i * 7), rx: T * 6 + i, rz: T * 5 + i }); if (i % 4 === 0) fx(FLAME, X, yy, z, 12, -Math.cos(g) * 26, 60 - 60 * t, 0, i, 0.1, 1, t * 0.6); } } flush(T); show({ dk: '#6a3020', w: 1.8, rim: '#ffb04a', rimA: 0.6 }, 1 - smo(1.1, 1.6, t)); });
}
let nukesDone = false; function nukesBack() { nukesDone = true; for (const N of cNukes) mushroom(N); }
const ships0 = drawColtenShips; drawColtenShips = function () {
  if (!can() || !nukesDone) return ships0(); nukesDone = false; const S = cShips.slice(), N = cNukes.slice(); cShips.length = cNukes.length = 0; try { ships0(); } finally { cShips.push(...S); cNukes.push(...N); }   // (the flat one also draws other things: a log, tracers, a laser sight)
  if (!S.length && !N.length) return; try { for (const n of N) nukeFront(n); for (const s of S) { under(s); bare(() => gunship(s)); } } catch (e) { fail(e); wipe(); ships0(); }
};

// ================ THE SUN ================
const booms = new Map(), ex0 = sunExplode; sunExplode = function (f, x, sure, airY) { const r = ex0.apply(this, arguments); booms.set(fighters.indexOf(f), { x, y: STAGE.y, air: airY ?? null, at: time }); return r; };   // (remembered for the drawing: when and where it went off)
const live = f => { const a = f.action; return a && a.type === 'cruelSun' && !(f.respawnTimer > 0) && a.songT >= SUN_STRIKE.time ? a : null; };
const loopM = (id, S, r, T, wide) => IK3.dyn('colLoop' + id + wide, K => { for (let i = 0; i < 6; i++) { const ph = (T * 0.17 + hash(i * 3.7 + id)) % 1, up = Math.sin(ph * Math.PI), n = Math.floor(T * 0.17 + hash(i * 3.7 + id)), a0 = hash(i * 5.1 + n * 2.3) * PI2, sp = 0.24 + 0.2 * hash(i + n * 7), lean = (hash(i * 9 + n) - 0.5) * 0.7; if (up < 0.08) continue;
  tube(K, u => { const g = a0 + (u - 0.5) * 2 * sp, h = r * (0.93 + (0.24 + 0.24 * hash(i * 2 + n)) * up * Math.pow(Math.sin(u * Math.PI), 0.7)), z = Math.sin(u * Math.PI) * lean * r * 0.7; return [S.x + Math.cos(g) * h, S.y + Math.sin(g) * h, z - r * 0.1]; }, u => r * (wide ? 0.034 : 0.015) * (0.8 + 0.4 * Math.sin(u * 14 - T * 9 + i)) * (0.4 + up), wide ? '#ff5a14' : '#fff0a0', { C: 7, R: 22, line: 1, mode: 1, ol: 0 }); } });
function sunBall(S, T, id, hot) {                                                 // the sun itself. hot 0..1: squeezed, blinding
  const { x, y, r } = S, n = Math.round(clamp(r / 2.6, 22, 92) * less()), pal = 0.35 * hot; gl_(x, y, -40, r * 3.1, '#ff6a14', 0.75); gl_(x, y, -40, r * 1.7, '#ffc04a', 0.6);
  for (let l = 0; l < 2; l++) for (let i = 0; i < n; i++) { const g = i / n * PI2 + T * (l ? -0.12 : 0.18), life = (hash(i * 4.3 + l) + T * (0.45 + 0.4 * hash(i * 1.9))) % 1, b = Math.sin(life * Math.PI), L = r * (0.16 + 0.34 * Math.pow(hash(i * 3.1 + l * 5), 2)) * (0.35 + b), c = Math.cos(g), s = Math.sin(g), sw = 0.45; fx(FLAME, x + c * r * 0.86, y + s * r * 0.86, -r * 0.2 - 10 + l * 8, r * (0.055 + 0.05 * hash(i * 8)), (c - s * sw) * L, (s + c * sw) * L, 0, i * 1.7 + l, -0.02 + 0.13 * l + 0.4 * hot, 1, life > 0.7 ? (life - 0.7) * 1.8 : 0, pal, 0, 0, 0, 0.06); }
  flush(T); if (r > 26 && hot < 0.5) { put(loopM(id, S, r, T, 1), [0, 0, 0], { line: 0 }); put(loopM(id, S, r, T, 0), [0, 0, 1], { line: 0 }); show({ w: 0 }); }
  fx(BALL, x, y, 0, r * 0.94, 0, 0, 0, 2, 0.17 + 0.6 * hot, 1, 0, pal, 0.1); fx(SHELL, x, y, 0, r * 0.98, 0, 0, 0, 1, 0.55, 0, 0, pal, 2); flush(T); FX3.glow(IK3.P([x, y, 0]).x, IK3.P([x, y, 0]).y, r * camZ() * 0 + r * 0.95 * IK3.P([x, y, 0]).k, r * 0.95 * IK3.P([x, y, 0]).k, '#fff8d8', 0.4 + 0.6 * hot);
}
function debris(a, S, k, h, T) {                                                  // the floor coming up in pieces, drawn in toward it
  const n = Math.round(30 * smo(0.12, 0.7, k) * less()); for (let i = 0; i < n; i++) { const z = (hash(i * 6.1) * 2 - 1) * 170; if (z * h < 0) continue; const u = (hash(i * 3.3) + T * (0.13 + 0.12 * hash(i))) % 1, x = a.x0 + (hash(i * 2.9) * 2 - 1) * (180 + 420 * k), q = smo(0, 1, u); put(IK3.rock(i % 4, ['#6a4a3a', '#8a5a3a', '#4a3630'][i % 3]), [lerp(x, S.x, q * q * 0.6), lerp(STAGE.y + 6, S.y + S.r * 0.4, q), z * (1 - 0.6 * q)], { s: (0.1 + 0.26 * hash(i * 7)) * Math.sin(Math.min(1, u * 6) * 1.57) * (1 - smo(0.75, 1, u)), rx: T * 2 + i, rz: T * 1.6 + i }); }
  IK3.show({ dk: '#4a1c20', w: 1.8, L: nrm([0.1, -1, 0.35]), rim: '#ffae3a', rimA: 1 });
}
function sunBack() {
  for (const f of fighters) {
    const a = live(f); if (!a) continue; const T = a.songT, id = fighters.indexOf(f); if (T >= SUN.throwAt) { veil('#1a0402', 0.45 * (1 - smo(SUN.throwAt + 0.4, SUN.throwAt + 1.6, T))); continue; }
    const S = sunAt(f, T), k = clamp(T / SUN.compress, 0, 1), sq_ = clamp((T - SUN.compress) / (SUN.throwAt - SUN.compress), 0, 1), v = viewBounds(); veil('#1e0604', 0.62 * smo(0.02, 0.5, k) + 0.15 * sq_);
    { const R = (v.r - v.l) * 0.75, g = ctx.createRadialGradient(S.x, S.y, S.r * 0.5, S.x, S.y, R); g.addColorStop(0, `rgba(255,150,40,${0.55 * smo(0, 0.6, k)})`); g.addColorStop(0.45, `rgba(200,50,10,${0.32 * smo(0, 0.6, k)})`); g.addColorStop(1, 'rgba(60,6,4,0)'); ctx.fillStyle = g; ctx.fillRect(v.l - 60, v.t - 60, v.r - v.l + 120, v.b - v.t + 120); }
    rays(S.x, S.y, 18, S.r * 2.2 + 700 * k, '#ffc45a', 0.06 + 0.12 * k + 0.2 * sq_, T * 0.07, 0.06); FX3.light(S.x, S.y, S.r * 1.5 + 30, '#ff8a1a', 1.2);
    bare(() => { debris(a, S, k, -1, T); sunBall(S, T, id, sq_); if (k > 0.45) { tongues(40, (i, u) => { const l = (22 + 60 * hash(i * 3)) * smo(0.45, 1, k) * (0.6 + 0.5 * Math.sin(T * 7 + i * 2)); fx(FLAME, lerp(stageL() + 10, stageR() - 10, u), STAGE.y + 2, -70 + 40 * hash(i * 5), 7 + 5 * hash(i), (S.x > lerp(stageL(), stageR(), u) ? 14 : -14), -l, 0, i * 1.9, -0.08, 1, 0.1); }); flush(T); } });   // (the floor itself catching)
  }
}
function sunFront() {
  for (const f of fighters) {
    const a = live(f); if (!a) continue; const T = a.songT, sh = a.shot;
    if (T < SUN.throwAt) {
      const S = sunAt(f, T), k = clamp(T / SUN.compress, 0, 1), sq_ = clamp((T - SUN.compress) / (SUN.throwAt - SUN.compress), 0, 1);
      for (const t of a.caught || []) { drawFigure(figureOf(t), { tint: '#4a1002', alpha: 0.72 }); D3.pend = null; }                                                           // (whoever's in there: burnt black against it)
      bare(() => { debris(a, S, k, 1, T); for (const t of a.caught || []) for (let i = 0; i < 12; i++) { const g = i / 12 * PI2 + T * 3, l = 40 + 40 * hash(i * 3 + Math.floor(T * 12)); fx(FLAME, t.x + Math.cos(g) * 22, t.y - 40 + Math.sin(g) * 34, 26, 8, Math.cos(g) * 14, -l, 0, i * 1.7, 0.15, 0.85, 0.1); }
        if (sq_ > 0) { const n = 34 * less(); for (let i = 0; i < n; i++) { const u = (hash(i * 3.1) + T * 2.6) % 1, g = i * 2.4 + u * 1.8, R = S.r + 520 * (1 - u) * (1 - 0.35 * sq_), l = 110 + 190 * (1 - u); fx(FLAME, S.x + Math.cos(g) * R, S.y + Math.sin(g) * R, Math.sin(i * 1.7) * 90 * (1 - u), 2.6 + 2.6 * u, Math.cos(g) * l, Math.sin(g) * l, 0, i, 0.02 + 0.16 * u, Math.sin(u * Math.PI), 0, 0.3 * sq_); } }                                                                 // all of it going back IN
        flush(T); if (sq_ > 0) { const c = IK3.P([S.x, S.y, 0]); for (let i = 0; i < 4; i++) { const u = (T * 2.1 + i / 4) % 1, R = (S.r + 460 * (1 - u) * (1 - u)) * c.k; FX3.ring3(c.x, c.y, R, R * (0.22 + 0.16 * i), i * 0.8 - 1.2, (4 + 9 * u) * c.k, i % 2 ? '#ffffff' : '#ffc04a', u * 0.9); } } });
      if (sq_ > 0.25) flare(S.x, S.y, (S.r + 40) * 3.2 * smo(0.25, 1, sq_), T); continue;
    }
    if (sh && !sh.done) { FX3.light(sh.x, sh.y, sh.r * 3.4, '#ffb02e', 1.3); bare(() => { const m = 1 / Math.max(1, Math.hypot(sh.vx, sh.vy)); jet(sh.x, sh.y, -14, [-sh.vx * m, -sh.vy * m, 0], 330, sh.r * 1.5, 0.9, 0.1, T, { n: 16 }); comet(sh.x, sh.y, 0, sh.r * 1.12, sh.vx, sh.vy, 0.42, 0.12, T, 2, 1.5); flush(T); }); flare(sh.x, sh.y, sh.r * 5, T); }
  }
  for (const [id, B] of booms) { const e = time - B.at; if (e < 0 || e > 1.7) { booms.delete(id); continue; } blast(B, e); }
}
const flare = (x, y, r, T) => { const w = 1 + 0.12 * Math.sin(T * 60); FX3.glow(x, y, r * 2.3 * w, r * 0.09, '#fff6d0', 1); FX3.glow(x, y, r * 0.07, r * 1.35 * w, '#fff6d0', 0.9); FX3.glow(x, y, r * 0.55, r * 0.55, '#ffffff', 0.9); };
function blast(B, e) {                                                            // THE WHOLE FLOOR GOES UP
  const u = e / 1.7, g = easeOut(clamp(e / 0.22, 0, 1)), gone = smo(0.35, 1, u), x0 = stageL() - 40, x1 = stageR() + 40, R = Math.min(640, (x1 - x0) * 0.5) * g, top = viewBounds().t - 200, T = e + 3, q = less(); FX3.glow(B.x, B.y - 80, 1500, 900, '#ff8a2a', 0.8 * (1 - smo(0.2, 0.9, u))); if (e < 0.3) FX3.glow(B.x, B.y - 80, 1500, 1100, '#fff6d8', 1 - e / 0.3);
  bare(() => {
    const pw = lerp(190, 110, easeOut(u)); gl_(B.x, B.y - 90, 0, R * 1.5, '#ff7a1a', 1 - u); fx(TUBE, B.x, B.y, -90, pw, 0, top - B.y, 0, 2, 0.36 - 0.5 * u, 1, smo(0.12, 0.62, u), 0, 1.3, 0.9, 260); fx(BALL, B.x, B.y + 10, -150, R * 0.46, 0, -90 * g, 0, 4, 0.5 - 0.6 * u, 1, smo(0.25, 0.85, u), 0, 0.45);
    for (let l = 0; l < 3; l++) tongues(38 * q, (i, k) => { const x = lerp(x0, x1, k), d = Math.abs(x - B.x) / 700, r3 = hash(i * 4.1 + l * 7), at = clamp((e - d * 0.16) / 0.12, 0, 1), L = (150 + 330 * Math.max(0, 1 - d)) * (0.4 + 0.8 * r3) * (0.75 + 0.3 * Math.sin(e * 16 + i * 2)) * at * (1 - 0.6 * u); fx(FLAME, x + 30 * (r3 - 0.5), B.y + 6, -130 + 65 * l, 20 + 18 * hash(i * 2.3 + l), (x - B.x) * 0.1 + 24 * Math.sin(e * 7 + i), -L, 0, i * 2.7 + l * 5, 0.2 - 0.3 * u - 0.12 * d, l === 2 ? 0.92 : 1, gone, 0, 0, 0, 0, 0.05); });
    flush(T, { floor: B.y + 8 }); fx(SHELL, B.x, B.y - R * 1.15, 0, R * 1.15, 0, R * 1.15, 0, 1, 0.45, 0.8 * (1 - smo(0.1, 0.5, u)), 0, 0, 2.2, 2); dome(B.x, B.y, R * 1.15, () => flush(T));
    if (B.air !== null && B.air < B.y - 80) { const r = 200 * g, z = smo(0.15, 0.6, u); fx(BALL, B.x, B.air, 0, r, 0, 0, 0, 5, 0.5 - 0.7 * u, 1, z, 0, 0.55); tongues(26 * q, i => { const a = i * 2.4; fx(FLAME, B.x + Math.cos(a) * r * 0.8, B.air + Math.sin(a) * r * 0.8, 10, r * 0.13, Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8, 0, i, 0.1, 1, z); }); flush(T); }   // (it hit someone up in the air: it bursts there too)
    for (let i = 0; i < 36 * q; i++) { const a = hash(i * 2.2) * PI2, d = 260 + 620 * hash(i * 3.9), y = B.y - 20 - (600 + 760 * hash(i * 5.3)) * e + 900 * e * e; if (y < B.y) put(IK3.rock(i % 4, i % 3 ? '#4a2a22' : '#ffa03a'), [B.x + Math.cos(a) * d * e * 1.3, y, Math.sin(a) * 200 * e], { s: 0.14 + 0.32 * hash(i * 7), rx: T * 6 + i, rz: T * 5 + i }); } show({ dk: '#6a2414', w: 1.8, rim: '#ffb04a', rimA: 0.8 }, 1 - smo(0.6, 1, u));
    const c = IK3.P([B.x, B.y, 0]); for (let i = 0; i < 4; i++) { const w = (e - i * 0.09) / 0.7; if (w > 0 && w < 1) { const r = (60 + 1300 * easeOut(w)) * c.k; FX3.ring3(c.x, c.y, r, r * 0.19, 0, (38 * (1 - w) + 3) * c.k, i % 2 ? '#ff9a3a' : '#fff6d8', 1 - w); } }
  });
}
const sun0 = drawCruelSun; drawCruelSun = function () { if (!can()) { booms.clear(); return sun0(); } try { sunFront(); } catch (e) { fail(e); wipe(); sun0(); } };

// ================ GETTING READY (a piece at a time as a match with him in it starts, so nothing hitches later) ================
let todo = []; const parts = () => { const L = [], F = fighters.filter(f => f.char === 'COLTEN'); for (const f of F) L.push(() => fistM(f), () => fistM(f, true), () => hullM(pal({ A: ARM(f) })), () => doorM(pal({ A: ARM(f) }))); if (L.length) { L.push(noseM, fanM, bombM); for (let v = 0; v < 3; v++) for (let h = 0; h < 7; h++) L.push(() => puffM(v, h)); for (let v = 0; v < 5; v++) L.push(() => IK3.cloud(v, '#5a1410'), () => IK3.cloud(v, '#7c1f14'), () => IK3.cloud(v, '#b9b2ac')); } return L; };
const warm = () => {
  if (COL3.bad || !todo.length || !can()) return; if (scene === 'fight') { const jobs = IK3.jobs; try { IK3.jobs = [{ M: todo.shift()(), T: [0, 0, 0], R: [1, 0, 0, 0, 1, 0, 0, 0, 1], o: {} }]; IK3.dry = true; IK3.show(); } catch (e) { fail(e); } finally { IK3.dry = false; IK3.jobs = jobs; } } setTimeout(warm, 60);
};
{ const s0 = startMatch; startMatch = function (...a) { const r = s0.apply(this, a), had = todo.length; booms.clear(); todo = parts(); if (todo.length && !had) setTimeout(warm, 1800); return r; }; }
}
