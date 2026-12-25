'use strict';
// ---------------- CAPTAIN HEEL'S PIRATE SHIP, IN 2.5D ----------------
// One solid ship - hull, decks, guns, masts, sails full of wind, a skull on her bow - used by all three of his ultimates:
//   PIRATE SHIP SLAM (neutral)   she sails in out of the sky, he swings her up over his head and smashes her to pieces across the stage
//   BROADSIDE BARRAGE (side)    she goes by across the front, and then you're on her deck, behind one of her guns
//   DEAD MAN'S DECK MATCH (grab) a real ring on her deck, her skeleton crew all round it, and a camera that goes round the whole thing
// Drawing only: the timing, who gets hit and how hard are still stepShipUlt / shipImpact / updateDeckUlt in 02-moves.js. (The kit: 50-intro-kit-3d.js.)
// (No WebGL, SKETCH or PIXEL mode: the flat drawings, exactly as they were.)
const HEEL3 = { bad: false };
{
const { add, sub, mul, nrm, mix, smo, grid, ball, tube, plate, oval, PI2 } = R3.kit, { mm, mv, rz, ry } = FIRE3, box = IK3.boxTo, QT = Math.PI / 2;
const rx = a => [1, 0, 0, 0, Math.cos(a), Math.sin(a), 0, -Math.sin(a), Math.cos(a)];
const ok = () => !HEEL3.bad && !pixelMode && IK3.ok();
const job = (M, T, R, s = 1, o = {}) => IK3.jobs.push({ M, T, R: s === 1 ? R : R.map(v => v * s), o });
const WOOD = '#7a4724', DARK = '#43240f', PLANK = '#b98550', GOLD = '#e8b53e', BLACK = '#25222c', RED = '#8e1f22', BONE = '#efe8d4', IRON = '#3c3c48';

// ================ THE SHIP ================
// her own measurements: x toward the bow, y = 0 her main deck, z across her. 600 long. In the grab ultimate she's 3.6 times that
const X0 = -300, X1 = 300, XQ = -196, XF = 208, YQ = -36, YF = -16, SEC = [X0, XQ, 6, XF, X1], MASTS = [{ x: 150, h: 208 }, { x: -150, h: 228 }], GRIP = [296, 26, 0];   // (GRIP: where he takes hold of her)
const beam = x => { const u = clamp((x - X0) / 600, 0, 1); return 92 * (u < 0.4 ? lerp(0.74, 1, smo(0, 0.4, u)) : Math.pow(Math.max(0, 1 - Math.pow((u - 0.4) / 0.6, 2.6)), 0.6)); };
const topY = x => -13 + YQ * (1 - smo(XQ - 7, XQ + 7, x)) + YF * smo(XF - 7, XF + 7, x) - 15 * Math.pow(Math.max(0, (x - 170) / 130), 2) - 9 * Math.pow(Math.max(0, (-x - 200) / 100), 2);
const keelY = x => 84 - 26 * smo(190, 300, x), deckY = k => k === 0 ? YQ : k === 3 ? YF : 0;
const ROW = [0, 0.05, 0.051, 0.17, 0.171, 0.205, 0.206, 0.32, 0.45, 0.58, 0.68, 0.681, 0.8, 0.9, 1], ROWC = [GOLD, GOLD, BLACK, BLACK, GOLD, GOLD, WOOD, WOOD, WOOD, WOOD, WOOD, RED, RED, RED, RED];
const side = v => Math.sqrt(Math.max(0, 1 - Math.pow(v, 3.2)));
const hullM = k => IK3.mesh('heelHull' + k, K => {                              // (in four lengths, so she can break into them)
  const a = SEC[k], b = SEC[k + 1], bow = k === 3, C = bow ? 24 : 12, R = ROW.length - 1, xs = i => lerp(a, b, bow ? 1 - Math.pow(1 - i / C, 1.7) : i / C);
  for (const s of [-1, 1]) {
    grid(K, C, R, (i, r) => { const x = xs(i), v = ROW[r]; return [x - (bow ? 50 * v * v * smo(0, 1, i / C) : 0), lerp(topY(x), keelY(x), v), s * Math.max(0.5, beam(x) * side(v))]; }, (i, r) => ROWC[r], { solid: true, ctr: [(a + b) / 2 - (bow ? 60 : 0), 20, 0], uv: (i, r) => [ROW[r] * 12, xs(i) / 90, r < 6 ? 0 : 15] });
    tube(K, u => { const x = lerp(a, b - (bow ? 2 : 0), u); return [x, topY(x) - 1, s * beam(x)]; }, 2.6, GOLD, { C: 7, R: bow ? 22 : 12, line: 1, ol: 0.7 });
    grid(K, 12, 1, (i, q) => { const x = lerp(a, b - (bow ? 6 : 0), i / 12); return [x, q ? deckY(k) : topY(x) + 1, s * Math.max(0.3, beam(x) - 2)]; }, '#a56a38', { ol: 0, ctr: [(a + b) / 2, 0, s * 400], uv: (i, q) => [q * 2, i / 3, 15] });   // (planked on the inside too)
    for (const x of [-150, -94, -38, 18, 74, 130, 180]) if (x >= a && x < b) {                    // her guns, run out
      const z = beam(x) * side(0.42) * 0.99, y = 27; box(K, x - 9.5, y - 9, s * z - 3, x + 9.5, y + 9, s * z + 3, GOLD, { ol: 0.6 }); box(K, x - 7, y - 6.5, s * z - 4, x + 7, y + 6.5, s * z + 4, '#120c0a', { ol: 0 });
      tube(K, [[x, y, s * z], [x, y, s * (z + 20)]], u => u > 0.8 ? 5.6 : 4.5, IRON, { C: 10, R: 6, line: 1, mode: 3 }); ball(K, [x, y, s * (z + 20)], [3.6, 3.6, 0.8], '#08080a', { C: 10, R: 4, ol: 0 }); }
  }
  const y = deckY(k), n = 10; grid(K, 12, n, (i, r) => { const x = lerp(a, b - (bow ? 4 : 0), i / 12); return [x, y, (r / n * 2 - 1) * Math.max(0.5, beam(x) - 1)]; }, PLANK, { ol: 0, ctr: [0, 60, 0], uv: (i, r) => [(r / n * 2 - 1) * beam(lerp(a, b, i / 12)) / 7.5, i / 12, 15] });
  const wall = (x, y0, w) => grid(K, 14, 1, (i, r) => [x, r ? 0 : y0, lerp(-w, w, i / 14)], '#a56a38', { ol: 0.4, uv: (i, r) => [i * 0.8, r, 15] });
  if (k === 0) {                                                               // the stern: his cabin's lit windows, the lantern, the ship's wheel up on the quarterdeck
    const pts = []; for (let r = 0; r <= 10; r++) { const v = r / 10; pts.push([beam(X0) * side(v * 0.99), lerp(topY(X0), 84, v)]); } plate(K, [...pts, ...pts.slice().reverse().map(p => [-p[0], p[1]])], [X0, 0, 0], [0, 0, 1], [0, 1, 0], 4, WOOD);
    for (const yy of [-36, 4]) box(K, X0 - 6, yy - 2.5, -beam(X0) - 2, X0 + 1, yy + 2.5, beam(X0) + 2, GOLD, { ol: 0.7 }); for (const z of [-46, -23, 0, 23, 46]) { box(K, X0 - 5, -31, z - 8.5, X0 - 1, -2, z + 8.5, GOLD, { ol: 0.6 }); box(K, X0 - 6, -28, z - 6, X0 - 2, -5, z + 6, '#ffd977', { mode: 1, ol: 0 }); }
    wall(XQ, YQ, beam(XQ) - 2); box(K, XQ - 1, YQ - 2.5, -beam(XQ), XQ + 4, YQ + 2.5, beam(XQ), GOLD, { ol: 0.6 }); box(K, XQ, -30, -11, XQ + 3, 0, 11, GOLD, { ol: 0.6 }); box(K, XQ + 1, -27.5, -8.5, XQ + 4, 0, 8.5, '#6a1518', { ol: 0.4 });
    for (const z of [-50, -30, 30, 50]) { plate(K, oval(7, 7, 14), [XQ + 2, -19, z], [0, 0, 1], [0, 1, 0], 3, GOLD, { ol: 0.6 }); plate(K, oval(4.6, 4.6, 14), [XQ + 3.5, -19, z], [0, 0, 1], [0, 1, 0], 3, '#ffd977', { mode: 1, ol: 0 }); }
    tube(K, [[-226, YQ, 0], [-226, YQ - 17, 0]], 3, DARK, { C: 8, R: 3, line: 1 }); tube(K, u => [-223, YQ - 19 + Math.sin(u * PI2) * 11, Math.cos(u * PI2) * 11], 1.5, WOOD, { C: 6, R: 24, line: 1, ol: 0.6, ref: [1, 0, 0] }); for (let i = 0; i < 4; i++) { const q = i * Math.PI / 4, c = Math.cos(q) * 15, s = Math.sin(q) * 15; tube(K, [[-223, YQ - 19 - s, -c], [-223, YQ - 19 + s, c]], 1, GOLD, { C: 5, R: 2, line: 1, ol: 0.5 }); }
    for (const z of [-38, 38]) { tube(K, [[X0 + 2, topY(X0), z], [X0 - 6, topY(X0) - 15, z]], 1.4, DARK, { C: 5, R: 2, line: 1 }); ball(K, [X0 - 6, topY(X0) - 21, z], [5, 7, 5], '#ffd23f', { C: 10, R: 8, mode: 1 }); }
  }
  if (bow) {                                                                   // the bow: the bowsprit and the figurehead - a skull in his own hat
    wall(XF, YF, beam(XF) - 2); box(K, XF - 4, YF - 2, -beam(XF), XF + 1, YF + 2, beam(XF), GOLD, { ol: 0.6 });
    tube(K, [[272, -30, 0], [388, -78, 0]], u => 5 - 2.4 * u, '#96602f', { C: 9, R: 8, line: 1 }); const c = [312, -14, 0], p = (x, y, z) => [c[0] + x, c[1] + y, c[2] + z];
    tube(K, [[256, 34, 0], [288, 30, 0], [306, 16, 0], p(-4, 8, 0)], u => 13 - 4 * u, WOOD, { C: 10, R: 10 }); ball(K, p(0, 0, 0), [17, 16, 15.5], BONE, { C: 22, R: 14, mode: 3 }); ball(K, p(7, 11, 0), [10, 8, 10], BONE, { C: 14, R: 10, mode: 3 });
    for (const s of [-1, 1]) { ball(K, p(12, -1, s * 6.4), [4.8, 5.2, 4.8], '#15100e', { C: 12, R: 8, ol: 0.2 }); ball(K, p(16, -1, s * 6.6), [1.5, 1.8, 1.8], '#ff7a1a', { C: 8, R: 6, mode: 1, ol: 0 }); } ball(K, p(16.4, 5, 0), [1.8, 2.4, 2], '#15100e', { C: 8, R: 6, ol: 0 });
    for (let i = -2; i <= 2; i++) for (const y0 of [9, 13]) box(K, ...p(15 - Math.abs(i) * 0.7, y0, i * 3.4 - 1.4), ...p(18 - Math.abs(i) * 0.8, y0 + 3.4, i * 3.4 + 1.4), '#fffdf2', { ol: 0.2 });
    const brim = (i, q) => { const a = i / 36 * PI2, t = 0.5 + 0.5 * Math.cos(a * 3), R0 = lerp(14, 22 + 9 * t, q / 5); return p(Math.cos(a) * R0 - 1, -9 - Math.pow(q / 5, 1.7) * (16 - 12 * t), Math.sin(a) * R0 * 0.94); }; ball(K, p(-1, -12, 0), [14, 11, 13], BLACK, { C: 16, R: 8 }); grid(K, 36, 5, brim, BLACK, { wrap: true }); tube(K, u => brim(Math.min(35.999, u * 36), 5), 1.3, GOLD, { C: 6, R: 36, line: 1, ol: 0.5 });
  }
});
const barrelM = () => IK3.mesh('heelBarrel', K => { tube(K, [[0, 0, 0], [0, -22, 0]], u => 7.5 + 2.6 * Math.sin(u * Math.PI), '#96602f', { C: 14, R: 8, line: 1 }); for (const y of [-5, -17]) tube(K, [[0, y - 1, 0], [0, y + 1, 0]], 9.9, IRON, { C: 14, R: 1, line: 1, ol: 0.3 }); for (const y of [0, -22]) plate(K, oval(7.2, 7.2, 14), [0, y, 0], [1, 0, 0], [0, 0, 1], 1, '#b07a44', { ol: 0.3 }); });
const hatchM = () => IK3.mesh('heelHatch', K => { box(K, -34, -5, -26, 34, 0, 26, DARK); for (let i = 0; i < 5; i++) box(K, -31, -6.5, -23 + i * 9.6, 31, -4.5, -16 + i * 9.6, '#8a5a30', { ol: 0.4 }); });
const mastM = i => IK3.mesh('heelMast' + i, K => { const { h } = MASTS[i]; tube(K, [[0, 0, 0], [0, -h, 0]], u => 5 - 2.6 * u, '#8a5a30', { C: 10, R: 12, line: 1 }); ball(K, [0, -h - 1, 0], [3.4, 3.4, 3.4], GOLD, { C: 10, R: 8, mode: 3 }); for (const y of [-12, -40]) tube(K, [[0, y - 2, 0], [0, y + 2, 0]], 5.6, GOLD, { C: 10, R: 1, line: 1, ol: 0.4 });
  grid(K, 16, 3, (j, r) => { const a = j / 16 * PI2, q = 9 + 3.4 * r / 3; return [Math.cos(a) * q, -h * 0.955 - r * 3.6, Math.sin(a) * q]; }, (j, r) => r === 3 || !r ? GOLD : WOOD, { wrap: true }); plate(K, oval(9, 9, 14), [0, -h * 0.955, 0], [1, 0, 0], [0, 0, 1], 1.5, DARK, { ol: 0.3 }); });   // (the crow's nest)
const stumpM = () => IK3.mesh('heelStump', K => { tube(K, [[0, 0, 0], [0, -15, 0]], 5, '#8a5a30', { C: 10, R: 3, line: 1 }); for (let i = 0; i < 6; i++) { const a = i / 6 * PI2; tube(K, [[Math.cos(a) * 3, -14, Math.sin(a) * 3], [Math.cos(a) * 3.6, -21 - 7 * hash(i * 3.1), Math.sin(a) * 3.6]], u => 1.9 * (1 - u) + 0.1, '#e0b27a', { C: 5, R: 3, line: 1, ol: 0.4 }); } });
// a sail in its own frame: x along the yard, z the way the wind's filling it. [top, foot] in parts of the mast, half its width
const SAILS = [[0.9, 0.58, 40, 48], [0.52, 0.16, 52, 60]], wind = (u, v) => 21 * Math.sin(Math.min(1, v * 0.86 + 0.12) * Math.PI * 0.88) * (0.5 + 0.5 * Math.sin(u * Math.PI));
const sailM = (i, j) => IK3.mesh('heelSail' + i + j, K => { const h = MASTS[i].h, [a, b, w0, w1] = SAILS[j]; grid(K, 16, 12, (p, r) => { const u = p / 16, v = r / 12; return [(u * 2 - 1) * lerp(w0, w1, v), -h * lerp(a, b, v) - 5 * Math.sin(u * Math.PI) * v * v, 5 + wind(u, v)]; }, '#ffffff', { ol: 1, mode: 9, uv: (p, r) => [p / 16, r / 12, 9] }); });
const yardM = i => IK3.mesh('heelYard' + i, K => { const h = MASTS[i].h; for (const [a, b, w0, w1] of SAILS) { tube(K, [[-w0 - 6, -h * a, 5], [w0 + 6, -h * a, 5]], u => 1.5 + 1.7 * Math.sin(u * Math.PI), '#96602f', { C: 8, R: 10, line: 1 }); for (const s of [-1, 1]) { ball(K, [s * (w0 + 6), -h * a, 5], [2.3, 2.3, 2.3], GOLD, { C: 8, R: 6 }); tube(K, [[s * w1, -h * b, 5 + wind(0, 1)], [s * 10, -8, 0]], 0.5, '#2a1a12', { C: 4, R: 1, line: 1, ol: 0 }); } } });
const ropesM = () => IK3.mesh('heelRopes', K => { const rp = (a, b, w = 0.6) => tube(K, [a, b], w, '#2a1a12', { C: 4, R: 2, line: 1, ol: 0 });
  for (const { x, h } of MASTS) for (const s of [-1, 1]) { const T = [x, -h * 0.94, s * 4], f = i => { const q = x - 26 + i * 13; return [q, topY(q), s * beam(q) * 0.99]; }; for (let i = 0; i < 5; i++) rp(f(i), T, 0.75); for (let k = 1; k < 15; k++) rp(mix(f(0), T, k / 16), mix(f(4), T, k / 16), 0.45); }   // the rat lines, up to each crow's nest
  rp([386, -77, 0], [150, -200, 0], 0.8); rp([150, -204, 0], [-150, -222, 0], 0.7); rp([-150, -222, 0], [X0, topY(X0), 0], 0.8); });
const flagM = () => IK3.mesh('heelFlag', K => grid(K, 18, 8, (i, r) => [i / 18 * 46, r / 8 * 30, 0], '#ffffff', { ol: 1, uv: (i, r) => [i / 18, r / 8, 9] }));
function roger(c, x, y, s) {                                                   // his colours: the skull, the hat, the patch, the bones
  c.save(); c.translate(x, y); c.scale(s, s); c.lineCap = c.lineJoin = 'round'; const bone = '#f4efe2', dark = '#17141c';
  c.strokeStyle = c.fillStyle = bone; c.lineWidth = 15; for (const k of [-1, 1]) { c.beginPath(); c.moveTo(-96 * k, 6); c.lineTo(96 * k, 96); c.stroke(); for (const [bx, by] of [[-96 * k, 6], [96 * k, 96]]) for (const q of [-1, 1]) { c.beginPath(); c.arc(bx + Math.sign(bx) * 5 + q * 6, by + q * 9 * Math.sign(bx), 12, 0, PI2); c.fill(); } }
  c.beginPath(); c.ellipse(0, 0, 60, 54, 0, 0, PI2); c.fill(); c.beginPath(); c.roundRect(-34, 26, 68, 44, 12); c.fill(); c.fillStyle = c.strokeStyle = dark; c.beginPath(); c.ellipse(-23, 6, 16, 18, 0.1, 0, PI2); c.fill(); c.beginPath(); c.ellipse(24, 6, 19, 20, 0, 0, PI2); c.fill();
  c.lineWidth = 5; c.beginPath(); c.moveTo(40, -6); c.lineTo(60, -14); c.moveTo(10, -8); c.lineTo(-40, -32); c.stroke(); c.beginPath(); c.moveTo(0, 20); c.lineTo(-7, 34); c.lineTo(7, 34); c.fill(); c.lineWidth = 4; c.beginPath(); c.moveTo(-32, 51); c.lineTo(32, 51); for (let k = -2; k <= 2; k++) { c.moveTo(k * 11, 41); c.lineTo(k * 11, 63); } c.stroke();
  c.fillStyle = '#b8202a'; c.beginPath(); c.moveTo(-60, -12); c.quadraticCurveTo(0, -38, 60, -12); c.lineTo(58, -36); c.lineTo(-58, -36); c.fill(); c.fillStyle = dark; c.strokeStyle = GOLD; c.lineWidth = 8; c.beginPath(); c.moveTo(-104, -38); c.quadraticCurveTo(-78, -52, -66, -84); c.quadraticCurveTo(0, -122, 66, -84); c.quadraticCurveTo(78, -52, 104, -38); c.quadraticCurveTo(0, -18, -104, -38); c.closePath(); c.fill(); c.stroke(); c.restore();
}
const sailT = () => IK3.tex('heelSailT', 768, 768, c => { c.fillStyle = '#2b2733'; c.fillRect(0, 0, 768, 768); for (let i = 0; i < 8; i++) { const x = i * 110, g = c.createLinearGradient(x - 34, 0, x + 34, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, 'rgba(0,0,0,0.42)'); g.addColorStop(1, 'rgba(255,255,255,0.05)'); c.fillStyle = g; c.fillRect(x - 34, 0, 68, 768); } roger(c, 384, 370, 2.7); c.strokeStyle = GOLD; c.lineWidth = 18; c.strokeRect(9, 9, 750, 750); });
const flagT = () => IK3.tex('heelFlagT', 512, 340, c => { c.fillStyle = '#17141c'; c.fillRect(0, 0, 512, 340); roger(c, 260, 164, 1.15); });

// put her in the world. P: where the point `grip` of her goes. R: how she's turned. brace: which way her sails are swung round
function ship(P, R, s, o = {}) {
  const T0 = sub(P, mul(mv(R, o.grip || [0, 0, 0]), s)), at = p => add(T0, mul(mv(R, p), s)), b = o.brace ?? 0.85, SR = mm(R, ry(b - QT));
  for (let k = 0; k < 4; k++) job(hullM(k), T0, R, s); for (const [x, z] of [[-176, 58], [-158, 66], [-180, -56], [184, 40], [186, -40]]) job(barrelM(), at([x, 0, z]), R, s); if (!o.ring) job(hatchM(), at([0, 0, 0]), R, s);
  MASTS.forEach((m, i) => { const B = at([m.x, 0, 0]); if (o.snapped) return job(stumpM(), B, R, s); job(mastM(i), B, R, s); job(yardM(i), B, SR, s); for (let j = 0; j < 2; j++) job(sailM(i, j), B, SR, s, { tex: sailT(), wave: [1.6, 3, 5 + i, 1] }); job(flagM(), at([m.x, -m.h, 0]), mm(R, ry(o.fly ?? 0.5)), s, { tex: flagT(), wave: [0.16, 9, 8, 0] }); });   // (the wind's behind her: her flags blow forward, like her sails)
  if (!o.snapped) job(ropesM(), T0, R, s, { line: 0 }); return at;
}

// ================ PIRATE SHIP SLAM ================
// the camera: exactly the fight's own (anything at z = 0 lands where the fight would draw it), with the same depth and tilt as the 2.5D stages
const D = S3.P, fightCam = () => { const h = D3.TILT * D; IK3.C = { eye: [cam.x, cam.y - h, D], at: [cam.x, cam.y, 0], f: D * camZ(), cf: [0, 0, -1], cr: [1, 0, 0], cd: [0, 1, D3.TILT] }; };
const bare = fn => { const z = camZ(); ctx.save(); try { ctx.translate(cam.x, cam.y); ctx.scale(1 / z, 1 / z); ctx.translate(-W / 2, -H / 2); IK3.jobs = []; fightCam(); fn(); } finally { ctx.restore(); IK3.jobs = []; } };   // (out of the fight's camera and into that one)
const DAY = { L: [-0.4, -0.75, 0.55], dk: '#86789f', w: 2.4, ink: '#150c10', rim: '#ffd9a0', rimA: 0.16 }, CLOUDY = '#e2f1ff';
function pose3(a, T) {                                                         // how she's turned, and how far back she is, T seconds in
  const d = a.dir, S = SHIP, k = easeOut(clamp(T / S.sailIn, 0, 1)), sl = clamp((T - S.holdEnd) / (S.slamEnd - S.holdEnd), 0, 1);
  const yw = lerp(lerp(lerp(1.05, 0.4, k), 0.62, smo(S.jumpEnd, S.pullEnd, T)), 0.1, sl), roll = (0.07 * Math.sin(T * 5) + 0.16 * (1 - k)) * (1 - smo(S.sailIn, S.pullEnd, T)) - 0.12 * smo(S.jumpEnd, S.pullEnd, T) * (1 - sl);
  const nod = 0.05 * Math.sin(T * 4.2) * (1 - smo(S.sailIn, S.jumpEnd, T)); return { ry: d > 0 ? yw : Math.PI - yw, roll: roll * d, nod, z: -950 * Math.pow(1 - k, 1.3) };
}
const LAND = 32;                                                                // (so she lies ON the floor, not through it)
function shipAt(f, a, T, S, al = 1) {
  const q = pose3(a, T), R = mm(ry(q.ry), mm(rx(q.roll), rz(-S.th + q.nod))); ship([S.px, S.py - LAND * clamp((T - SHIP.holdEnd) / (SHIP.slamEnd - SHIP.holdEnd), 0, 1), q.z], R, 1, { grip: GRIP, brace: a.dir * 0.8, fly: a.dir > 0 ? 0.35 : -0.35, snapped: Math.cos(S.th) < -0.3 });
  const fo = 1 - smo(SHIP.sailIn, SHIP.jumpEnd + 0.1, T); if (fo > 0.02) {                          // the sea she's brought along with her: a bank of spray boiling along her waterline
    const at = p => add([S.px, S.py, q.z], mv(R, sub(p, GRIP))); for (let i = 0; i < 15; i++) { const u = (i / 15 + T * 0.55) % 1, x = lerp(300, -380, u), side0 = i % 2 ? 1 : -1, w = beam(clamp(x, X0, 250)) + 10 + 24 * u, p = at([x, 66 + 9 * Math.sin(i * 2.1 + T * 9) + 22 * u, side0 * w]); job(IK3.cloud(i % 5, CLOUDY), p, ry(i * 1.3 + T), (0.24 + 0.34 * Math.sin(u * Math.PI)) * fo, { line: 0 }); } }
  ctx.save(); ctx.globalAlpha *= al; IK3.show(DAY); ctx.restore();
}
// SMASHED: the four lengths of her burst apart, and everything that was on her goes flying
const wrecks = [], bits = Array.from({ length: 74 }, (_, i) => { const h = k => hash(i * 7.31 + k * 3.17); return { k: i < 44 ? 'plank' : i < 49 ? 'barrel' : i < 54 ? 'gun' : i < 58 ? 'mast' : i < 61 ? 'sail' : 'coin', c: i % 3, x: h(1), y: h(2), z: (h(3) - 0.5) * 2, vx: (h(4) - 0.5) * 760, vy: 260 + 720 * h(5), vz: (h(6) - 0.42) * 420, r: [h(7) * 6, h(8) * 6, h(9) * 6], w: [(h(10) - 0.5) * 15, (h(11) - 0.5) * 9, (h(12) - 0.5) * 17], s: 0.7 + 0.6 * h(13) }; });
const BIT = {
  plank: c => IK3.mesh('heelPlank' + c, K => plate(K, [[-24, -4], [18, -4.5], [25, -1], [20, 1], [26, 4], [-20, 4.5], [-26, 0]], [0, 0, 0], [1, 0, 0], [0, 1, 0], 2.6, [WOOD, PLANK, '#96602f'][c])), barrel: barrelM,
  gun: () => IK3.mesh('heelGun', K => { tube(K, [[-16, 0, 0], [16, 0, 0]], u => 6.4 - 2 * u + (u > 0.88 ? 1.6 : 0), IRON, { C: 12, R: 10, line: 1, mode: 3 }); ball(K, [-17, 0, 0], [4, 5, 5], IRON, { C: 10, R: 8, mode: 3 }); }),
  mast: () => IK3.mesh('heelSpar', K => tube(K, [[-52, 0, 0], [52, 0, 0]], u => 4.6 - 1.4 * u, '#8a5a30', { C: 9, R: 8, line: 1 })), sail: () => sailM(0, 0), coin: () => IK3.mesh('heelCoin', K => plate(K, oval(4.4, 4.4, 12), [0, 0, 0], [1, 0, 0], [0, 1, 0], 1.4, '#ffd23f', { mode: 3, ol: 0.6 })) };
function wreck(w) {
  const t = w.t, d = w.d, fade = 1 - smo(0.35, 0.75, t), out = 1 - Math.pow(1 - clamp(t / 0.6, 0, 1), 2.4), G = 1700, B = d > 0 ? 0.1 : Math.PI - 0.1;
  if (fade > 0) {
    for (let k = 0; k < 4; k++) {                                              // (upside down: her keel's in the air)
      const m = (SEC[k] + SEC[k + 1]) / 2, e = k - 1.5, hop = Math.max(0, (150 + 60 * hash(k * 5 + 1)) * t - G * 0.36 * t * t), X = mm(ry(B + e * 0.1 * out * d), mm(rx((hash(k * 3 + 2) - 0.5) * 0.7 * out), rz(Math.PI + e * -0.17 * out))), base = mm(ry(B), rz(Math.PI)), c = add([w.x + d * 10, w.gy - 70 - LAND, 0], mv(base, sub([m, 24, 0], GRIP)));
      job(hullM(k), sub([c[0] - e * d * 34 * out, c[1] - hop + 12 * out, c[2]], mv(X, [m, 24, 0])), X); }
    ctx.save(); ctx.globalAlpha *= fade; IK3.show(DAY); ctx.restore();
  }
  const fb = 1 - smo(0.7, 1.1, t); if (fb > 0) { const floorOn = x => x > stageL() - 10 && x < stageR() + 10; for (const b of bits) {
      const x = w.x + d * (20 + b.x * SHIP.L) + b.vx * t, z = b.z * 80 + b.vz * t, y0 = w.gy - 20 - 70 * b.y; let y = y0 - b.vy * t + G / 2 * t * t, q = 1; if (y > w.gy - 4 && floorOn(x)) { y = w.gy - 4; q = 0.25; }
      const R = q === 1 ? mm(ry(b.r[1] + b.w[1] * t), mm(rx(b.r[0] + b.w[0] * t), rz(b.r[2] + b.w[2] * t))) : mm(ry(b.r[1]), rx(QT * 0.92)); job(BIT[b.k](b.c), [x, y, z], R, b.k === 'sail' ? 0.7 : b.s, b.k === 'sail' ? { tex: sailT(), wave: [6, 5, 14, 1] } : {}); }
    ctx.save(); ctx.globalAlpha *= fb; IK3.show(DAY); ctx.restore(); }
  const r = clamp(t / 0.55, 0, 1); if (r < 1) { const m = [w.x + d * SHIP.L / 2, w.gy, 0]; IK3.ring(m, 120 + 640 * easeOut(r), 30 * (1 - r) + 3, '#fff0c8', 0.9 * (1 - r)); IK3.ring(m, 60 + 460 * easeOut(r), 20 * (1 - r) + 2, '#ffb04a', 0.7 * (1 - r)); IK3.glow([m[0], w.gy - 40, 0], 330 * (1 - 0.5 * r), '#ff9a3a', 0.55 * (1 - r)); }
}
function shade(a, T) {                                                         // her shadow, spreading over exactly what she's about to land on
  const k = smo(SHIP.jumpEnd, SHIP.slamEnd, T), d = a.dir; if (k <= 0 || T > SHIP.slamEnd) return; const onStage = Math.abs(a.gy - STAGE.y) < 2, x0 = a.x + d * 10, x1 = a.x + d * (SHIP.L + 40) * (0.35 + 0.65 * smo(SHIP.pullEnd, SHIP.holdEnd, T)), cl = x => onStage ? clamp(x, stageL(), stageR()) : x;
  ctx.fillStyle = `rgba(12,6,18,${0.5 * k})`; for (const g of [1, 0.8]) { ctx.beginPath(); for (const [x, z] of [[x0, -46], [(x0 + x1) / 2, -62], [x1, -48], [x1, 40], [(x0 + x1) / 2, 54], [x0, 40]]) { const q = IK3.P([cl(x), a.gy + 1, z * g]); ctx.lineTo(q.x, q.y); } ctx.closePath(); ctx.fill(); }
}
const ds0 = drawShipUlts; drawShipUlts = function (front) {
  const on = fighters.filter(f => f.action && f.action.type === 'shipUlt'); if (!front && !on.length) return; if (front && !on.length && !wrecks.length) return; if (!ok()) { wrecks.length = 0; return ds0(front); }
  try { bare(() => {
    for (const f of on) { const a = f.action, T = a.t, S = a.ship; if (!front) shade(a, T);   // (wrecks go by WHO, not by the move itself: online, a rewind swaps every move for a copy)

      if (T >= SHIP.slamEnd) { const id = fighters.indexOf(f); if (front && !wrecks.some(w => w.id === id)) wrecks.push({ id, x: a.x, gy: a.gy, d: a.dir, t: 0, at: time }); continue; }
      if (T >= SHIP.holdEnd !== !!front) continue;
      if (front) for (const [b, al] of [[0.05, 0.16], [0.025, 0.3]]) { const k = clamp((T - b - SHIP.holdEnd) / (SHIP.slamEnd - SHIP.holdEnd), 0, 1); if (k > 0) shipAt(f, a, T - b, { px: a.x + a.dir * 10 * k, py: lerp(a.gy - 125, a.gy - 70, k * k), th: -QT - QT * k * k }, al); }   // (coming down so fast she smears)
      shipAt(f, a, T, S); }
    if (front) for (let i = wrecks.length - 1; i >= 0; i--) { const w = wrecks[i], f = fighters[w.id], a = on.includes(f) && f.action.t >= SHIP.slamEnd && f.action; w.t = a ? a.t - SHIP.slamEnd : w.t + clamp(time - w.at, 0, 0.05); w.at = time; if (w.t < 0 || w.t > 1.45) { wrecks.splice(i, 1); continue; } wreck(w); }
  }); } catch (e) { console.warn(e); HEEL3.bad = true; ds0(front); }
};

// ================ DEAD MAN'S DECK MATCH ================
const BIG = 3.6, UP = 44, HZ = 200, SEA = 58 * BIG + UP;                          // how big she is here | how high the ring stands off her deck | half as deep as the ring is | how far down the sea is
const DUSK = { L: [-0.35, -0.72, 0.6], dk: '#7d5a86', w: 2.2, ink: '#170a12', fog: '#ee8a48', from: 1900, to: 7600, thick: 0.95, rim: '#ff9a4a', rimA: 0.3 };
// ---- the ring (its mat is y = 0, the middle of it x = z = 0) ----
const matT = () => IK3.tex('heelMat', 1200, 800, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 60, w / 2, h / 2, 760); g.addColorStop(0, '#efe8d6'); g.addColorStop(1, '#c4b79c'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(120,100,70,0.35)'; c.lineWidth = 4; for (const x of [w / 3, w * 2 / 3]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
  c.strokeStyle = '#1d2a5e'; c.lineWidth = 26; c.strokeRect(13, 13, w - 26, h - 26); c.globalAlpha = 0.8; c.fillStyle = '#8e1f22'; c.beginPath(); c.arc(w / 2, h / 2, 292, 0, PI2); c.fill(); c.strokeStyle = GOLD; c.lineWidth = 9; c.stroke(); roger(c, w / 2, h / 2 + 6, 1.75); c.globalAlpha = 0.16; c.fillStyle = '#5a1518'; for (let i = 0; i < 26; i++) { c.beginPath(); c.ellipse(hash(i) * w, hash(i + 40) * h, 10 + 34 * hash(i + 80), 6 + 16 * hash(i + 90), hash(i) * 3, 0, PI2); c.fill(); } });
const apronT = () => IK3.tex('heelApron', 1240, 96, (c, w, h) => { c.fillStyle = '#1d2a5e'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(0,0,0,0.22)'; for (let x = 0; x < w; x += 62) c.fillRect(x, 0, 14, h); c.fillStyle = GOLD; c.fillRect(0, 0, w, 7); for (let x = 0; x < w; x += 12) c.fillRect(x, h - 13, 6, 13); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `54px ${MARKER_FONT}`; c.fillStyle = '#f4efe2'; c.fillText("DEAD MAN'S DECK", w / 2, h / 2 + 1); for (const x of [150, w - 150]) roger(c, x, h / 2 - 2, 0.32); });
const flatM = (key, w, d) => IK3.mesh(key, K => grid(K, 4, 4, (i, r) => [(i / 4 - 0.5) * w, 0, (r / 4 - 0.5) * d], '#ffffff', { ol: 0, ctr: [0, 90, 0], uv: (i, r) => [i / 4, r / 4, 9] })), standM = (key, w, h) => IK3.mesh(key, K => grid(K, 4, 2, (i, r) => [(i / 4 - 0.5) * w, r / 2 * h, 0], '#ffffff', { ol: 0, ctr: [0, 0, -90], uv: (i, r) => [i / 4, r / 2, 9] }));
const ringM = () => IK3.mesh('heelRing', K => { const X = DECK.half + 12, Z = HZ + 12; box(K, -X, 1.4, -Z, X, 7, Z, '#cfc6b2', { ol: 0 }); box(K, -X + 3, 7, -Z + 3, X - 3, UP, Z - 3, '#1d2a5e', { ol: 0 }); for (const s of [-1, 1]) { box(K, s * (X + 24) - 22, UP - 15, -34, s * (X + 24) + 22, UP, 34, WOOD); box(K, s * (X + 10) - 12, UP - 30, -34, s * (X + 10) + 12, UP - 15, 34, WOOD); } });
const postM = () => IK3.mesh('heelPost', K => { tube(K, [[0, UP, 0], [0, -DECK.post + 3, 0]], 6, '#4a4a58', { C: 12, R: 8, line: 1, mode: 3 }); ball(K, [0, -DECK.post + 2, 0], [8, 5, 8], GOLD, { C: 14, R: 8, mode: 3 }); for (const h of [40, 72, 104]) tube(K, [[0, -h - 8, 0], [0, -h + 8, 0]], u => 9.6 + 1.6 * Math.sin(u * Math.PI), '#2c63d6', { C: 12, R: 5, line: 1 }); });
const wob = [];
function sideRope(U, s, amt) {                                                 // how far each side's ropes are pushed out: his weight, then the twang after he's gone
  const q = wob[fighters.indexOf(U.user)] ||= {}, r = q[s] || (q[s] = { a: 0, t: -9 }); if (amt > 0.5) { r.a = Math.max(amt, r.t > time - 0.05 ? r.a : 0); r.t = time; return amt; } const e = time - r.t; return e < 0 || e > 0.8 ? 0 : r.a * 0.6 * Math.sin(e * 38) * Math.exp(-e * 6) * -1;
}
const COL = '#d8262b', ropeRow = (K, a, b, bulge) => { for (const h of [40, 72, 104]) tube(K, u => { const p = mix(a, b, u), q = Math.pow(1 - Math.abs(u * 2 - 1), 0.85); return [p[0] + bulge * q * (h === 72 ? 1 : 0.8), -h + 3 * Math.sin(u * Math.PI) + Math.abs(bulge) * 0.1 * q, p[2]]; }, 2.6, COL, { C: 6, R: 14, line: 1, ol: 0.7 }); };
function ring(O, U, front) {
  const X = DECK.half, at = (x, z) => add(O, [x, 0, z]), I = ry(0); if (front !== 2) for (const s of [-1, 1]) job(postM(), at(s * X, front ? HZ : -HZ), I);
  if (front === 2) return job(IK3.mesh('heelRopeF', K => ropeRow(K, [-X, 0, HZ], [X, 0, HZ], 0)), O, I);
  if (front) return; job(ringM(), O, I); job(flatM('heelMatM', X * 2 + 22, HZ * 2 + 22), add(O, [0, 0, 0]), I, 1, { tex: matT(), line: 0 }); job(standM('heelApronM', X * 2 + 22, UP - 5), add(O, [0, 6, HZ + 13]), I, 1, { tex: apronT(), line: 0 });
  job(IK3.mesh('heelRopeB', K => ropeRow(K, [-X, 0, -HZ], [X, 0, -HZ], 0)), O, I); const R = U.ropes || { L: 0, R: 0 };
  for (const [s, v] of [[-1, R.L], [1, R.R]]) { const b = sideRope(U, s, v) * s; job(Math.abs(b) < 0.4 ? IK3.mesh('heelRopeS' + s, K => ropeRow(K, [s * X, 0, -HZ], [s * X, 0, HZ], 0)) : IK3.dyn('heelRopeD' + s, K => ropeRow(K, [s * X, 0, -HZ], [s * X, 0, HZ], b)), O, I); }
}
// ---- THE SKELETON CREW: solid bones, each one jumping about in their own time ----
const HATS = 4, crewM = v => IK3.mesh('heelCrew' + v, K => {                     // facing x, about 80 tall
  const b = (p, w, c = BONE) => tube(K, p, w, c, { C: 7, R: 5, line: 1, round: 1 }); for (const s of [-1, 1]) { b([[0, -30, s * 4], [2, -16, s * 6]], 2.2); b([[2, -16, s * 6], [-1, -1, s * 7]], 1.9); b([[-2, -1, s * 7], [7, -0.6, s * 8]], 1.9); }
  ball(K, [0, -31, 0], [4, 3.2, 6.4], BONE, { C: 10, R: 6 }); b([[0, -31, 0], [-1, -56, 0]], 1.9); for (let r = 0; r < 4; r++) tube(K, u => { const a = u * PI2, w = 8 - Math.abs(r - 1.4) * 1.1; return [Math.cos(a) * 5 + 0.6, -39 - r * 4.4 + Math.cos(a) * 1.2, Math.sin(a) * w]; }, 1.15, BONE, { C: 5, R: 16, line: 1, ol: 0.5 }); b([[-0.5, -55, -9.5], [-0.5, -55, 9.5]], 1.7);
  if (v % 2) grid(K, 14, 4, (i, r) => { const a = i / 14 * PI2, q = r / 4; return [Math.cos(a) * (5.6 + q) - 0.4, -30 + 9 * q + (r === 4 ? 2 * (i % 2) : 0), Math.sin(a) * (7 + 1.6 * q)]; }, v === 1 ? '#8e1f22' : '#2c4a7a', { wrap: true }); else tube(K, [[5, -53, -7], [6, -44, 0], [3, -33, 6]], 1.7, v ? '#e0a030' : '#8e1f22', { C: 6, R: 8, flat: 0.5, ref: [1, 0, 0] });
  const H0 = [1.4, -66, 0], h = (x, y, z) => add(H0, [x, y, z]); ball(K, H0, [8.6, 8.2, 7.6], BONE, { C: 14, R: 10 }); ball(K, h(4, 6.4, 0), [4.8, 3.6, 4.8], BONE, { C: 10, R: 8 }); for (const s of [-1, 1]) ball(K, h(6.6, -0.4, s * 3.2), [2.2, 2.6, 2.3], '#15100e', { C: 8, R: 6, ol: 0 }); box(K, ...h(7, 5.4, -3), ...h(9, 8.4, 3), '#15100e', { ol: 0 });
  if (v === 0 || v === 2) { ball(K, h(-0.6, -3, 0), [9, 7.2, 8.2], v ? '#2c63d6' : '#c0392b', { C: 14, R: 7 }); tube(K, [h(-8, -1, 1), h(-14, 2, 3), h(-15, 9, 2)], u => 1.8 * (1 - 0.5 * u), v ? '#2c63d6' : '#c0392b', { C: 5, R: 5, flat: 0.5 }); }
  else if (v === 1) { ball(K, h(-1, -5, 0), [8, 6.4, 7.6], BLACK, { C: 12, R: 7 }); grid(K, 24, 4, (i, q) => { const a = i / 24 * PI2, t = 0.5 + 0.5 * Math.cos(a * 3), r = lerp(8, 12 + 5 * t, q / 4); return h(Math.cos(a) * r - 1, -4 - Math.pow(q / 4, 1.7) * (9 - 7 * t), Math.sin(a) * r); }, (i, q) => q === 4 ? GOLD : BLACK, { wrap: true }); }
});
const armM = v => IK3.mesh('heelCrewArm' + v, K => {                             // straight up from the shoulder. 0 an open hand, 1 a cutlass, 2 a tankard of grog
  tube(K, [[0, 0, 0], [3, -12, 0]], 1.7, BONE, { C: 6, R: 5, line: 1, round: 1 }); tube(K, [[3, -12, 0], [1, -24, 0]], 1.5, BONE, { C: 6, R: 5, line: 1, round: 1 }); ball(K, [1, -26, 0], [2.6, 2.8, 2.6], BONE, { C: 8, R: 6 });
  if (v === 1) { plate(K, [[-1.5, -29], [1.8, -29], [6, -42], [12, -52], [3, -44], [-1, -36]], [1, 0, 0], [1, 0, 0], [0, 1, 0], 1, '#cfd6de', { mode: 3 }); ball(K, [1, -28.5, 0], [3.6, 1.2, 3], GOLD, { C: 8, R: 5 }); }
  if (v === 2) { tube(K, [[4, -23, 0], [4, -33, 0]], 4.2, '#b9803e', { C: 10, R: 3, line: 1 }); ball(K, [4, -33.5, 0], [4.6, 2.4, 4.6], '#fff8e4', { C: 10, R: 6 }); }
});
const CREW = []; { const h = (i, k) => hash(i * 5.7 + k * 1.9), put = (x, z, s, o = {}) => CREW.push({ x, z, y: UP, s, i: CREW.length, ...o });
  for (let i = 0; i < 9; i++) put(-300 + i * 75 + 16 * (h(i, 1) - 0.5), -246 - 14 * h(i, 2), 1.08); for (let i = 0; i < 7; i++) put(-262 + i * 86, -296 - 8 * h(i, 3), 1.16, { y: UP - 8 });          // behind the ring, two deep
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) put(s * (372 + 34 * (i % 2) + 14 * h(i, 4)), -196 + i * 92, 1.08); for (const [x, z] of [[-262, 282], [-176, 296], [186, 292], [268, 280]]) put(x, z, 1.05, { near: true });          // the ends, and a few with their backs to us
  for (const m of MASTS) { put(m.x * BIG, 0, 0.95, { y: UP - m.h * 0.957 * BIG, up: true }); for (const s of [-1, 1]) put(m.x * BIG + 6, s * 62, 0.9, { y: UP - m.h * 0.52 * BIG - 7, up: true, z0: s }); }                                                       // up in the crow's nests, and out on the yards
  for (let i = 0; i < 4; i++) put(-800 + 34 * (i % 2), -150 + i * 100, 1.1, { y: UP + YQ * BIG }); }                                                                                                                                              // and along the quarterdeck
function crew(O, U, front, blast) {
  const hype = (U.cheer || 1) - 1, low = lowQuality();
  for (const c of CREW) { if (!!c.near !== front || (low && c.i % 2)) continue; const sp = 5 + 4 * hash(c.i * 1.3), ph = time * sp + c.i * 2.1, hop = Math.max(0, Math.sin(ph)) * (6 + 8 * hype) * (c.up ? 0.3 : 1), kind = c.i % 3, pump = Math.sin(ph * 1.7) * (0.3 + 0.25 * hype);
    let { x, z } = c; if (c.z0) { x += -34 * c.z0 * 1.2; z *= 0.7; } const yaw = Math.atan2(-z, -x) + 0.16 * Math.sin(ph * 0.4), p = add(O, [x, c.y - hop, z]), lean = 0.07 * Math.sin(ph * 0.9) - 0.75 * blast, B = mm(ry(yaw), rz(lean)), s = c.s;
    job(crewM(c.i % HATS), p, B, s, { line: 0.8 }); for (const q of [-1, 1]) { const busy = q > 0 || kind === 0, up = busy ? q * (0.42 + 0.14 * Math.sin(ph * 2.1)) : q * 2.7, sw = busy ? pump * (kind === 0 ? q : 1) + (kind === 1 ? 0.35 * Math.sin(ph * 2.4) : 0) : 0.3; job(armM(q > 0 && kind ? kind : 0), add(p, mul(mv(B, [-0.5, -55, q * 9]), s)), mm(B, mm(rx(up), rz(sw - 0.1))), s, { line: 0.8 }); } }
}
function shouts(O, U) {                                                        // now and then one of them yells something
  const hype = (U.cheer || 1) - 1; ctx.save(); ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  for (const c of CREW) { if (c.near) continue; const slot = Math.floor(time * 1.4 + hash(c.i * 3.7) * 7); if (hash(slot * 11.3 + c.i * 1.9) >= 0.09 + 0.13 * hype) continue; const q = IK3.P(add(O, [c.x, c.y - 98 * c.s, c.z])); if (!q.on || q.k < 0.3 || q.k > 2.6) continue; ctx.font = `${Math.round(17 * Math.min(1.5, q.k))}px ${MARKER_FONT}`; const w = CREW_WORDS[Math.floor(hash(slot + c.i) * CREW_WORDS.length)]; ctx.lineWidth = 4; ctx.strokeStyle = '#170a12'; ctx.strokeText(w, q.x, q.y); ctx.fillStyle = '#ffd23f'; ctx.fillText(w, q.x, q.y); }
  ctx.restore();
}
// ---- the sky and the sea ----
const farAt = (az, el) => { const C = IK3.C; return IK3.P(add(C.eye, [Math.sin(az) * 1e5, -Math.tan(el) * 1e5, -Math.cos(az) * 1e5])); };
function sky() {
  const Q = { x: -OX - 90, y: -OY - 90, w: SW + 180, h: SH + 180 }, C = IK3.C, hy = IK3.P([C.eye[0] - C.eye0 * 1e5, C.eye[1], C.eye[2] - C.eye1 * 1e5]).y; ctx.fillStyle = '#ee8a48'; ctx.fillRect(Q.x, Q.y, Q.w, Q.h); if (hy < Q.y) return;
  const g = ctx.createLinearGradient(0, hy - 760, 0, hy); for (const [k, c] of [[0, '#120a26'], [0.35, '#35163f'], [0.65, '#7c2b45'], [0.87, '#cf5a3c'], [1, '#f79a4c']]) g.addColorStop(k, c); ctx.fillStyle = g; ctx.fillRect(Q.x, Q.y, Q.w, hy - Q.y);
  ctx.fillStyle = '#ffeedd'; for (let i = 0; i < 70; i++) { const s = farAt((hash(i) - 0.5) * 3, 0.22 + 0.9 * hash(i + 90)); if (!s.on || s.y > hy) continue; ctx.globalAlpha = 0.35 + 0.5 * Math.abs(Math.sin(time * 2 + i)); ctx.fillRect(s.x, s.y, 2 + 1.6 * hash(i + 7), 2 + 1.6 * hash(i + 7)); } ctx.globalAlpha = 1;
  const s = farAt(-0.17, 0.035); if (s.on) { FX3.glow(s.x, s.y, 620, 430, '#ff7a2a', 0.7); FX3.glow(s.x, s.y, 260, 240, '#ffd27a', 0.8); ctx.fillStyle = '#ffe9b0'; ctx.beginPath(); ctx.arc(s.x, s.y, 96, 0, PI2); ctx.fill(); }                               // the sun, going down behind them
  const m = farAt(0.36, 0.3); if (m.on) { FX3.glow(m.x, m.y, 170, 170, '#ffe2c0', 0.5); ctx.fillStyle = '#ffeccb'; ctx.beginPath(); ctx.arc(m.x, m.y, 44, 0, PI2); ctx.fill(); ctx.fillStyle = 'rgba(190,140,120,0.35)'; for (const [x, y, r] of [[-14, -10, 10], [12, 6, 13], [-8, 18, 7]]) { ctx.beginPath(); ctx.arc(m.x + x, m.y + y, r, 0, PI2); ctx.fill(); } }
  for (let i = 0; i < 12; i++) { const c = farAt((hash(i + 3) - 0.5) * 2.4 + time * 0.003, 0.05 + 0.2 * hash(i + 13)); if (!c.on) continue; ctx.fillStyle = i % 2 ? 'rgba(70,20,50,0.45)' : 'rgba(255,170,110,0.35)'; ctx.beginPath(); ctx.ellipse(c.x, c.y, 150 + 220 * hash(i + 23), 7 + 10 * hash(i + 33), 0, 0, PI2); ctx.fill(); }
}
const seaM = () => IK3.floor('heelSea', 18000, 12000, '#27507e', 12), PUFFS = Array.from({ length: 24 }, (_, i) => { const h = k => hash(i * 3.3 + k * 7.1), near = i % 4 === 0; return [(h(1) - 0.5) * 2600, -520 - 1250 * h(2), near ? 260 + 160 * h(3) : -330 - 800 * h(3), 0.8 + 1.5 * h(4), near]; });
// ---- THE NUKE: a cloud you could walk round - a rolling ring of fire on a boiling stem, and the blast tearing out along the deck ----
const HEAT = ['#fff6c8', '#ffd84a', '#ffa024', '#ee5f1c', '#b3381c', '#74332c', '#4c3a40', '#5e535a'];
const puffM = c => IK3.mesh('heelPuff' + c, K => grid(K, 20, 14, (i, r) => { const a = (i % 20) / 20 * PI2, b = r / 14 * Math.PI, q = 50 * (1 + 0.07 * Math.sin(a * 3 + b * 4) * Math.sin(b) + 0.04 * Math.sin(a * 4 - b * 3) * Math.sin(b)); return [Math.sin(b) * Math.cos(a) * q, -Math.cos(b) * q, Math.sin(b) * Math.sin(a) * q]; }, HEAT[c], { wrap: true, ctr: [0, 0, 0], mode: c < 2 ? 1 : 11, ol: 1 }));
const puff = (p, r, heat, sp) => { if (r > 1) job(puffM(clamp(Math.round((1 - heat) * 7), 0, 7)), p, mm(ry(sp), rx(sp * 0.7)), r / 50, { line: 0 }); };
function nuke(N) {
  const t = N.t, e = easeOut(clamp(t / 0.95, 0, 1)), g = 1 + 0.12 * t, h = 640 * e * g, R = (50 + 165 * e) * g, r = (34 + 78 * e) * g, cool = clamp(t / 1.5, 0, 1), O = [N.x, N.y, 0], fade = 1 - smo(1.25, 1.7, t), low = lowQuality() ? 2 : 1;
  IK3.glow(add(O, [0, -h * 0.55, 0]), 560 * fade, '#ff8a2a', 0.8 * (1 - 0.5 * cool)); if (t < 0.3) IK3.glow(add(O, [0, -40, 0]), 900 * (1 - t / 0.3), '#fff0b0', 1);
  for (let i = 0; i < 15; i += low) for (let j = 0; j < 6; j++) { const a = (i + 0.5 * (j % 2)) / 15 * PI2 + 0.25 * t, b = j / 6 * PI2 + t * 3.4, q = R + r * 0.78 * Math.cos(b), n = hash(i * 3.1 + j * 7.7); puff(add(O, [Math.cos(a) * q, -h + r * 0.62 * Math.sin(b), Math.sin(a) * q]), r * (0.62 + 0.24 * n), 1.02 - 0.72 * cool - 0.42 * (0.5 + 0.5 * Math.cos(b)) + 0.3 * (n - 0.5) + 0.12 * Math.sin(b), i + b); }   // (it rolls: up through the middle, over the top, down the outside)
  for (let i = 0; i < 9; i++) { const a = i * 2.4, q = R * 0.62 * Math.sqrt(i / 9); puff(add(O, [Math.cos(a) * q, -h - r * 0.62 + q * 0.16, Math.sin(a) * q]), r * 0.74, 0.86 - 0.7 * cool + 0.2 * (hash(i * 9.1) - 0.5), a + t); }
  for (let i = 0; i < 30; i += low) { const u = ((i + 0.5) / 30 + t * 0.5) % 1, a = i * 2.4 + t * 1.8 + u * 3, w = lerp(82, 34, smo(0, 0.45, u)) + 34 * smo(0.6, 1, u); puff(add(O, [Math.cos(a) * w * 0.62, -u * h, Math.sin(a) * w * 0.62]), (w * 0.62 + 10) * Math.min(1, t * 6), 1.0 - 0.55 * u - 0.45 * cool + 0.22 * (hash(i * 5.3) - 0.5), a); }
  const k = clamp(t / 1.35, 0, 1), sr = 80 + 560 * easeOut(k); for (let i = 0; i < 22; i += low) { const a = i / 22 * PI2 + 0.1 * hash(i), z = 1 - smo(0.55, 1, k); puff(add(O, [Math.cos(a) * sr, -14 - 34 * hash(i * 2.2) * (1 + k), Math.sin(a) * sr * 0.72]), (30 + 40 * hash(i * 4.4) + 26 * k) * z * Math.min(1, t * 8), 0.72 - 0.9 * k + 0.2 * (hash(i) - 0.5), a + t * 3); }                                                        // the surge along the deck
  ctx.save(); ctx.globalAlpha *= fade; IK3.show({ ...DUSK, L: [-0.3, -0.5, 0.75], dk: '#a8506a', w: 2.4, ink: '#3a0f10', rim: '#ffb04a', rimA: 0.35, from: 1e6, to: 2e6 }); ctx.restore();
  for (const [dl, sp, c] of [[0, 1500, '#fff4d8'], [0.08, 1050, '#ffb04a']]) { const q = t - dl; if (q > 0 && q < 0.8) IK3.ring(add(O, [0, -4, 0]), 60 + q * sp, 34 * (1 - q / 0.8) + 2, c, 1 - q / 0.8); } if (t > 0.25) IK3.ring(add(O, [0, -h * 0.62, 0]), 90 + 190 * smo(0.25, 1.2, t), 16, '#ffe6cc', 0.65 * fade * (1 - smo(0.8, 1.5, t)));
}
// ---- THE CAMERA: [when, how far round, how high, how much closer]. Everything else about it (where it looks) is still the ultimate's own ----
const T0 = DT_, SHOT = [[T0.warp, -1.05, 0.55, 0.42], [1.05, -0.12, 0.2, 1], [1.6, 0.24, 0.17, 1], [2.15, -0.22, 0.2, 1], [T0.leap, 0.3, 0.13, 1.02], [T0.snap, -0.34, 0.11, 1.12], [T0.armEnd, -0.16, 0.14, 1], [T0.climb, 0.36, 0.1, 1.12], [T0.flex, 0.24, 0.03, 1.34], [4.95, 0.1, 0.1, 1], [T0.rise, -0.1, 0.8, 1.15], [T0.hang, 0.06, 0.92, 1.3], [T0.drop, 0.0, 0.22, 1], [6.35, -0.36, 0.17, 0.8], [T0.back + 0.3, 0.42, 0.25, 0.66]];
function look(U) {
  const T = clamp(U.t, SHOT[0][0], SHOT[SHOT.length - 1][0]); let i = 0; while (i < SHOT.length - 2 && SHOT[i + 1][0] < T) i++; const a = SHOT[i], b = SHOT[i + 1], u = smo(a[0], b[0], T), k = [1, 2, 3].map(j => lerp(a[j], b[j], u));
  if (U.entry && (!U.entryDone || U.t < 1.05)) { k[0] = -0.12; k[1] = 0.2; k[2] = 1; if (!U.entryDone) { k[0] = lerp(0.5, -0.12, smo(ENTRY.up, ENTRY.out, U.t)); k[1] = lerp(0.42, 0.2, smo(ENTRY.up, ENTRY.land, U.t)); } }                  // (they fell onto the ship out of a throw: she's already in view)
  const yaw = k[0] * U.dir, D = 1500 / (cam.z * k[2]); IK3.shot([cam.x, cam.y, 0], cam.z * k[2], yaw, k[1], 1500); IK3.C.eye0 = Math.sin(yaw); IK3.C.eye1 = Math.cos(yaw); return { yaw, pitch: k[1], D };
}
let turned = 0; const fg0 = figureOf; figureOf = function (p) { const g = fg0(p); if (turned && g.d3) g.d3 = { ...g.d3, th: g.d3.th + turned }; return g; };   // (the camera's gone round them: so they've turned, to it)
function depth(U, p) {                                                         // he goes up the FAR corner post, not the middle of the ropes (only where he's drawn)
  if (p !== U.user) return 0; const T = U.t; if (U.entry && !U.entryDone) return 0; return -HZ * smo(DT_.armEnd, DT_.climb, T) * (1 - smo(DT_.flex, DT_.rise, T));
}
function man(U, p, yaw, gy) {
  const z = depth(U, p), q = IK3.P([p.x, p.y, z]); if (!q.on) return; if (!(U.events.has('launch') && p === U.user && !U.nuke)) IK3.shadow([p.x, gy, z], 36, Math.max(0, gy - p.y), 0.4);
  ctx.save(); ctx.translate(q.x, q.y); ctx.scale(q.k, q.k); ctx.translate(-p.x, -p.y); turned = yaw; try { drawFighter(p); } finally { turned = 0; ctx.restore(); }
}
function flat2(fn) { const F = [cam.x, cam.y, 0], o = IK3.P(F), a = IK3.P(add(F, [20, 0, 0])), b = IK3.P(add(F, [0, 20, 0])); ctx.save(); ctx.transform((a.x - o.x) / 20, (a.y - o.y) / 20, (b.x - o.x) / 20, (b.y - o.y) / 20, o.x, o.y); ctx.translate(-F[0], -F[1]); try { fn(); } finally { ctx.restore(); } }   // (sparks and after-images live on the fight's flat plane: that plane, as this camera sees it)
function deck(U) {
  const cx = STAGE.x + STAGE.w / 2, gy = STAGE.y, O = [cx, gy, 0], V = look(U), roll = 0.011 * Math.sin(time * 1.1), Z = 1.035, high = U.user.y < gy - 330, blast = U.nuke ? Math.exp(-U.nuke.t * 1.6) * Math.min(1, U.nuke.t * 9) : 0;
  ctx.save(); IK3.zoom = Z; IK3.jobs = [];
  try {
    ctx.translate(W / 2, H / 2); ctx.rotate(roll); ctx.scale(Z, Z); ctx.translate(-W / 2, -H / 2);                                            // (she's rolling on the swell)
    sky(); job(seaM(), [cx, gy + SEA, -2600], ry(0), 1, { line: 0 }); IK3.show(DUSK);
    { const C = IK3.C, s = farAt(-0.17, 0); if (s.on) for (let i = 0; i < 16; i++) { const u = i / 16, y = s.y + 6 + 300 * u * u; ctx.globalAlpha = 0.5 * (1 - u); ctx.fillStyle = '#ffd98a'; const w = (46 + 190 * u) * (0.6 + 0.4 * Math.sin(time * 4 + i * 2.4)); ctx.fillRect(s.x - w / 2 + 14 * Math.sin(i * 5 + time * 2), y, w, 2.5 + 5 * u); } ctx.globalAlpha = 1; }   // the sun on the water
    const place = f => { ring(O, U, f); crew(O, U, f, blast); };
    for (const [x, y, z, s, near] of PUFFS) if (!near) job(IK3.cloud(Math.round(s * 7) % 5, '#ffd9c4'), add(O, [x, y, z]), ry(x), s, { line: 0 });
    ship([cx, gy + UP, 0], ry(0), BIG, { ring: true, brace: 1.0 }); place(false); if (high) { place(true); ring(O, U, 2); } IK3.show(DUSK); shouts(O, U);
    const men = [U.target, U.user].sort((a, b) => depth(U, a) - depth(U, b)); flat2(drawGhosts); for (const p of men) man(U, p, V.yaw, gy);
    if (U.nuke) nuke(U.nuke); flat2(drawParticles);
    if (!high) { place(true); IK3.show(DUSK); ring(O, U, 2); ctx.globalAlpha = lerp(0.8, 0.4, smo(1, 1.7, cam.z)); IK3.show(DUSK); ctx.globalAlpha = 1; }   // (the ropes in front of them go see-through as we come in close: never across a face)
    else { for (const [x, y, z, s, near] of PUFFS) if (near) job(IK3.cloud(Math.round(s * 7) % 5, '#ffe6d6'), add(O, [x + (x > 0 ? 330 : -330), y, z]), ry(x), s * 0.8, { line: 0 }); IK3.show(DUSK); }
    const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 1.05); v.addColorStop(0, 'rgba(20,4,20,0)'); v.addColorStop(1, 'rgba(20,4,20,0.42)'); ctx.fillStyle = v; ctx.fillRect(-OX - 90, -OY - 90, SW + 180, SH + 180);
  } finally { ctx.restore(); IK3.zoom = 0; IK3.jobs = []; }
}
const dd0 = drawDeckScene; drawDeckScene = function (U) { if (!ok()) return dd0(U); try { deck(U); } catch (e) { console.warn(e); HEEL3.bad = true; dd0(U); } };

// ================ BROADSIDE BARRAGE ================
// (his side ultimate, 65-broadside.js.) The same ship going by, then her deck close up: the rail, the gun and the balls it throws are solid, all in
// one picture so they hide each other properly. The crosshair, the marks on the ground and where the muzzle is are still brGun / drawBrReticle's own
// The camera here: anything at z = 0 lands on that very spot of the screen. at3 = the other way round: the point `z` deep that lands on (x, y)
let tilt = 0.35; const deckCam = t => { tilt = t; IK3.C = { eye: [W / 2, H / 2 - t * D, D], at: [W / 2, H / 2, 0], f: D, cf: [0, 0, -1], cr: [1, 0, 0], cd: [0, 1, t] }; };
const kz = z => D / (D - z), at3 = (x, y, z) => [W / 2 + (x - W / 2) / kz(z), H / 2 + (y - H / 2) / kz(z) - tilt * z, z];
const RAIL = -150, GZ = -55, MZ = -185, BRW = 1700;                             // how deep the rail, the breech and the muzzle are | half her deck's width
const deckM = () => IK3.mesh('heelBrDeck', K => {                                // (y = 0 the deck, x = 0 the middle of the screen)
  grid(K, 34, 4, (i, r) => [(i / 17 - 1) * BRW, 0, lerp(RAIL - 6, 260, r / 4)], PLANK, { ol: 0, ctr: [0, 90, 0], uv: (i, r) => [(i / 17 - 1) * BRW / 46, r * 0.8, 15] });
  box(K, -BRW, -34, RAIL - 8, BRW, 0, RAIL, '#8a5228'); box(K, -BRW, -38, RAIL - 11, BRW, -32, RAIL + 5, GOLD, { ol: 0.6 }); box(K, -BRW, -5, RAIL - 2, BRW, 0, RAIL + 6, DARK, { ol: 0.5 });
  box(K, -BRW, -84, RAIL - 16, BRW, -68, RAIL + 12, '#9a5c2e'); box(K, -BRW, -89, RAIL - 18, BRW, -83, RAIL + 14, GOLD, { ol: 0.7 });
  for (let x = -BRW + 40; x < BRW; x += 74) tube(K, [[x, -36, RAIL - 3], [x, -70, RAIL - 3]], u => 5 + 5 * Math.pow(Math.sin(u * Math.PI), 2) + (u < 0.1 || u > 0.9 ? 2 : 0), '#a8683a', { C: 9, R: 10, line: 1 });
  for (let x = -BRW + 188; x < BRW; x += 370) { box(K, x - 13, -98, RAIL - 18, x + 13, 0, RAIL + 15, WOOD); box(K, x - 17, -104, RAIL - 22, x + 17, -97, RAIL + 19, GOLD, { ol: 0.7 }); ball(K, [x, -113, RAIL - 1], [10, 10, 10], GOLD, { C: 14, R: 10, mode: 3 }); }
});
const barrelGunM = () => IK3.mesh('heelBrGun', K => {                            // along x, breech at 0, muzzle at 100
  tube(K, [[-10, 0, 0], [100, 0, 0]], u => 45 - 13 * u + (u > 0.92 ? 5 : 0), '#4b4b59', { C: 26, R: 24, line: 1, mode: 3 }); for (const [x, r] of [[2, 47], [22, 45], [56, 41], [90, 37]]) tube(K, [[x - 3.4, 0, 0], [x + 3.4, 0, 0]], r, GOLD, { C: 26, R: 2, line: 1, mode: 3, ol: 0.7 });
  ball(K, [-10, 0, 0], [15, 44, 44], '#5a5a6a', { C: 24, R: 12, mode: 3 }); tube(K, [[-20, 0, 0], [-28, 0, 0]], 11, GOLD, { C: 14, R: 2, line: 1, mode: 3 }); ball(K, [-34, 0, 0], [12, 16, 16], GOLD, { C: 16, R: 10, mode: 3 });
  tube(K, [[12, -44, 0], [12, -51, 0]], 5, GOLD, { C: 10, R: 2, line: 1, mode: 3, ol: 0.5 }); for (const s of [-1, 1]) tube(K, [[44, 6, s * 34], [44, 6, s * 60]], 9, IRON, { C: 12, R: 2, line: 1, mode: 3 });
});
const carriageM = () => IK3.mesh('heelBrCarriage', K => {                        // on the deck, pointing along x, 100 or so high at the breech
  for (const s of [-1, 1]) { const z = s * 55; plate(K, [[-52, -26], [-52, -58], [-26, -58], [-26, -76], [4, -76], [4, -92], [66, -92], [78, -26]], [0, 0, z], [1, 0, 0], [0, 1, 0], 13, '#8e5028'); for (const x of [-30, 54]) { tube(K, [[x, -22, z + s * 8], [x, -22, z + s * 24]], 22, WOOD, { C: 20, R: 2, line: 1 }); plate(K, oval(22, 22, 20), [x, -22, z + s * 24], [1, 0, 0], [0, 1, 0], 2, '#a8683a', { ol: 0.5 }); ball(K, [x, -22, z + s * 26], [8, 8, 5], GOLD, { C: 12, R: 8, mode: 3 }); } }
  box(K, -46, -46, -50, -30, -30, 50, DARK); box(K, 42, -46, -50, 60, -30, 50, DARK); box(K, -44, -60, -20, 10, -50, 20, WOOD);
});
const shotM = hot => IK3.mesh('heelBrShot' + (hot ? 1 : 0), K => { ball(K, [0, 0, 0], [1, 1, 1], hot ? '#c8341c' : '#4a4a58', { C: 20, R: 14, mode: 3, ol: 0.05 }); });
const coilM = () => IK3.mesh('heelBrCoil', K => { for (let j = 0; j < 3; j++) tube(K, u => [Math.cos(u * PI2) * (30 - 3 * j), -5 - j * 8, Math.sin(u * PI2) * (30 - 3 * j)], 5, '#d2b27a', { C: 7, R: 24, line: 1, ref: [0, 1, 0] }); });
const TOON = { L: [-0.4, -0.75, 0.55], dk: '#7a5f86', w: 2.8, ink: '#150c10', rim: '#ffd9a0', rimA: 0.18 };
const over3 = (al = 1) => { ctx.save(); ctx.globalAlpha *= al; IK3.show(TOON); ctx.restore(); };
function gun(f, G, y0, low) {                                                    // the cannon, laid exactly from brGun's breech to brGun's muzzle, and what's left of his shot stacked beside it
  const a = f.action, k = a.kick || 0, b = at3(G.x, G.y + low, GZ), m = at3(G.mx, G.my + low, MZ), v = sub(m, b), L = Math.hypot(...v), X = nrm(v), Z = nrm([-X[2], 0, X[0]]), Y = [Z[1] * X[2] - Z[2] * X[1], Z[2] * X[0] - Z[0] * X[2], Z[0] * X[1] - Z[1] * X[0]];
  job(barrelGunM(), b, [...X.map(q => q * L / 100), ...Y, ...Z]); const yaw = Math.atan2(-X[2], X[0]); job(carriageM(), [b[0] - Math.cos(yaw) * 12, y0, GZ + 12 + 14 * k], ry(yaw));
  if (f === brShown()[0]) for (let i = 0; i < a.shots; i++) { const last = i === 0, r = last ? 24 : 15, p = last ? [0, 0] : [[34, 0], [64, 0], [94, 0], [49, 1], [79, 1], [64, 2], [124, 0]][i - 1] || [150, 0]; job(shotM(last), [W * 0.71 + p[0], y0 - r - p[1] * 25, -80], ry(i), r); }
  if (k > 0) { const u = 1 - k, q = add(m, mul(X, 20)); for (let i = 0; i < 9; i++) { const n = hash(i * 3.7), e = easeOut(u); puff(add(q, [X[0] * e * (60 + 110 * n) + (i - 4) * 15 * (0.4 + e), X[1] * e * 70 - e * 46 * n + (n - 0.5) * 30, -20 - 60 * e * n]), (17 + 26 * e + 10 * n) * Math.min(1, k * 2.4), 1.05 - 1.5 * u - 0.25 * n, i + u * 2); } }   // the blast: fire, then smoke rolling away
  return m;
}
const shotAt = (b, G, q) => { const P = toScreen(b.x, b.y), Z = camZ(), e = 1 - Math.pow(1 - q, 1.6); return { x: lerp(G.mx, P.x, e), y: lerp(G.my, P.y, e) - Math.sin(q * Math.PI) * 95, r: lerp(b.last ? 40 : 27, (b.last ? 26 : 17) * Z, e) }; };
function mark(b) {                                                               // where it's going to land (as it always was)
  const c = ctx, u = clamp(b.t / BROADSIDE.flight, 0, 1), P = toScreen(b.x, b.y), R = (b.last ? BROADSIDE.last.r : BROADSIDE.r) * camZ(), arc = r => { c.beginPath(); c.arc(P.x, P.y, r, 0, PI2); };
  c.save(); c.globalAlpha = 0.16 + 0.22 * u; c.fillStyle = '#ff3a1a'; arc(R); c.fill(); c.globalAlpha = 0.9; c.lineWidth = 3; c.strokeStyle = '#ff3a1a'; arc(R); c.stroke(); c.strokeStyle = '#ffd23f'; arc(R * (1 - u) + 4); c.stroke(); c.restore();
}
function shot(b, G) {                                                            // a ball in the air: behind the gun, spinning, with fire and smoke strung out after it
  const u = clamp(b.t / BROADSIDE.flight, 0, 1), s = shotAt(b, G, u), z = MZ - 40; FX3.glow(s.x, s.y, s.r * 3.4, s.r * 3.4, b.last ? '#ff5a1a' : '#ffa040', 0.75);
  for (let i = 8; i > 0; i--) { const q = u - i * 0.04; if (q <= 0) continue; const o = shotAt(b, G, q); puff(at3(o.x, o.y, z - i * 3), o.r * (0.92 - 0.05 * i) / kz(z), (b.last ? 1.0 : 0.85) - i * 0.12, i + time * 5); }
  job(shotM(b.last), at3(s.x, s.y, z), mm(ry(time * 9), rx(time * 13)), s.r / kz(z));
}
function side3() {
  const S = brShown(); if (!S.length) return; const B = BROADSIDE, F = S.reduce((p, q) => q.action.t > p.action.t ? q : p), a = F.action, T = a.t, d = a.dir, bot = H + OY, out = a.ph === 'leave' ? clamp(a.leaveT / B.leave, 0, 1) : 0;
  const up = a.ph === 'leave' ? 1 - easeOut(out) : easeOut(clamp((T - B.sail - B.leap * 0.35) / (B.leap * 0.55), 0, 1)), near = clamp((T - B.sail) / (B.leap * 0.75), 0, 1); IK3.jobs = [];
  if (near < 1 || out > 0) {                                                     // across the front, then in so close that all that's left of her is her rail and her deck
    deckCam(D3.TILT); const k = easeOut(clamp(T / B.sail, 0, 1)), s = 1.45 + 1.4 * near * near, x = out ? W / 2 + d * easeOut(out) * 1900 : lerp(W / 2 - d * 1850, W / 2, k), al = out ? 0.95 * Math.min(1, out * 6) * (1 - out * 0.5) : 1 - smo(0.25, 1, near);
    const yaw = (out ? 0.12 : lerp(0.5, 0.2, k) * (1 - near)), P = [x, bot - 84 + 210 * near * near + Math.sin(time * 2.1) * 7, -170], R = mm(ry(d > 0 ? yaw : Math.PI - yaw), mm(rx(0.05 * Math.sin(time * 1.9)), rz(0.03 * Math.sin(time * 1.7)))), at = ship(P, R, s, { brace: d * 0.8, fly: d * 0.35 });
    for (let i = 0; i < 22; i++) { const u = (i / 22 + time * 0.6) % 1, q = lerp(310, -330, u), p = at([q, 0, 0]), w = (beam(clamp(q, X0, 240)) + 14 + 20 * u) * s; job(IK3.cloud(i % 5, CLOUDY), [p[0], bot + 6 - 26 * Math.sin(u * Math.PI) - 12 * hash(i * 3), p[2] + w], ry(i * 1.7 + time), (0.3 + 0.42 * Math.sin(u * Math.PI)) * (1 - near), { line: 0 }); }   // the spray she's throwing up
    over3(al);
  }
  deckCam(0.35); const G = S.map((f, i) => brGun(f, i, S.length)), bob = Math.sin(time * 1.7) * 4, low = (1 - up) * 260, y0 = bot + 10 + bob + low;
  S.forEach((f, i) => { if (f.action.t >= B.sail) for (const b of f.action.balls) { mark(b); shot(b, G[i]); } });
  if (up > 0) { job(deckM(), [W / 2, y0, 0], rz(Math.sin(time * 1.1) * 0.006)); job(coilM(), [W * 0.6, y0, -95], ry(0)); job(barrelM(), [W * 0.9, y0, -92], ry(0.4), 3.1); job(barrelM(), [W * 0.97, y0, -70], ry(1.4), 3.1);
    S.forEach((f, i) => { if (f.action.t < B.sail) return; const m = gun(f, G[i], y0, low), k = f.action.kick || 0; if (k > 0.35) { const q = IK3.P(m), v = (k - 0.35) / 0.65; FX3.glow(q.x, q.y, 210 * v, 210 * v, '#ffb03a', v); } }); }
  over3();
  S.forEach((f, i) => {
    const A = f.action, g = G[i], hx = g.x - 96, hy = bot - 14 + bob, big = 2.05, k = A.kick || 0; if (A.t < B.sail) return;
    if (A.ph === 'leap') { const u = clamp((A.t - B.sail) / B.leap, 0, 1), p = toScreen(A.x0, A.y0), e = u * u * (3 - 2 * u); drawBrHeel(f, lerp(p.x, hx, e), lerp(p.y, hy, e) - Math.sin(u * Math.PI) * 250, lerp(camZ(), big, e), u > 0.55); }
    else if (A.ph === 'leave') { const u = clamp(A.leaveT / B.leave, 0, 1); drawBrHeel(f, hx + u * 120, hy - easeOut(u) * 900, lerp(big, 0.8, u), true); }
    else { if (k > 0.4) { const q = [g.mx + g.ux * 14, g.my + g.uy * 14], v = (k - 0.4) / 0.6; FX3.glow(q[0], q[1], 130 * v, 130 * v, '#fff0b0', v); }
      IK3.shadow(at3(hx, bot - 16 + bob, -10), 74, 0, 0.35); drawBrHeel(f, hx - 16 * k, hy + 6 * k, big, true); if (A.ph === 'aim') drawBrReticle(f, g); }
  });
}
const br0 = drawBroadside; drawBroadside = function () { if (!ok()) return br0(); if (!brShown().length) return; ctx.save(); try { side3(); } catch (e) { console.warn(e); HEEL3.bad = true; } finally { ctx.restore(); IK3.jobs = []; } };

// ================ HIS ROPES: THE ALOLAN WHIP (side K) ================
// One end of a real wrestling ring: just the ropes and the turnbuckles, no floor -
// a post at the back, one at the front, and whoever he throws goes into the ropes BETWEEN them, which wrap round them, give, and fling them out again.
// (Where it is, how far the ropes give and when: still ropeFx, in 02-moves.js. His old TURNBUCKLE ELBOW DROP, not used any more, keeps the flat ones.)
const WZ = 60, ROPES3 = [40, 72, 104];
const cornerM = () => IK3.mesh('heelCornerPost', K => {
  tube(K, [[0, 2, 0], [0, -108, 0]], u => 6.4 - 0.8 * u, '#4a4a58', { C: 14, R: 8, line: 1, mode: 3 }); tube(K, [[0, 0, 0], [0, -7, 0]], 10.5, GOLD, { C: 14, R: 2, line: 1, mode: 3 }); ball(K, [0, -110, 0], [8.6, 5.6, 8.6], GOLD, { C: 16, R: 10, mode: 3 });
  for (const h of ROPES3) { tube(K, [[0, -h - 9, 0], [0, -h + 9, 0]], u => 9.8 + 2 * Math.sin(u * Math.PI), '#2c63d6', { C: 14, R: 6, line: 1 }); for (const y of [-7, 7]) tube(K, [[0, -h + y - 1, 0], [0, -h + y + 1, 0]], 10.9, '#f4efe2', { C: 14, R: 1, line: 1, ol: 0 }); }
});
const strand = (K, a, b, h, at1, col) => tube(K, u => { const p = at1(u, mix(a, b, u)); return [p[0], p[1] - h, p[2]]; }, 2.9, col, { C: 7, R: 14, line: 1, ol: 0.7 });
function ropeState(r) {                                                          // how long it's been up, how far it's sprung out (1 = all the way) and how far the ropes are pushed
  const f = fighters.find(f => f.action && f.action.whip && f.action.whip.fx === r), t = f ? f.action.whip.t : 9, T2 = WHIP.out + WHIP.bounce, e = f ? t - T2 : WHIP.back + r.max - r.life;
  const u = clamp(t / 0.17, 0, 1), pop = u < 1 ? 1 + 2.4 * Math.pow(u - 1, 3) + 1.4 * Math.pow(u - 1, 2) : 1, al = clamp(r.life / r.max * 3, 0, 1);      // (the posts shoot up past their height and settle)
  return { al, up: Math.max(0.02, pop * smo(0, 0.7, al)), push: r.stretch > 0.1 ? r.stretch : e > 0 ? -15 * Math.sin(e * 42) * Math.exp(-e * 6.5) : 0, hit: clamp(r.stretch / 26, 0, 1), e };
}
function ringEnd(r, i, front) {
  const S = ropeState(r), B = ry(r.dir > 0 ? 0 : Math.PI).map((v, k) => k === 6 ? v + 0.8 : v), O = [r.x, r.y, 0], R = [B[0], B[1], B[2], 0, S.up, 0, B[6], B[7], B[8]], at = p => add(O, mv(B, p)), L = r.len, hot = S.hit > 0 ? `rgb(${Math.round(lerp(216, 255, S.hit))},${Math.round(lerp(38, 130, S.hit))},${Math.round(lerp(43, 50, S.hit))})` : COL, s = front ? 1 : -1;
  // (local z runs the other way round when it's facing left: `front` is always the side nearest US)
  // (B leans: that end of the ring's at an angle, so the post at the front stands clear of whoever's in the ropes)
  const z = s * r.dir; job(cornerM(), at([0, 0, z * WZ]), R);
  job(IK3.dyn('heelWhipB' + i + s, K => { for (const h of ROPES3) { const g = S.push * (h === 72 ? 1.12 : 0.92); strand(K, [0, 0, z * WZ], [0, 0, 0], h, (u, p) => [p[0] + g * Math.pow(u, S.hit > 0 ? 0.8 : 1.3), p[1] + 3 * u + Math.abs(g) * 0.12 * u * (h - 72) / 32, p[2]], hot); } }), O, R);
  if (!front) job(IK3.dyn('heelWhipC' + i, K => { for (const h of ROPES3) strand(K, [0, 0, z * WZ], [-L + 18, 0, z * WZ], h, (u, p) => { const w = S.push * 0.25 * Math.sin(u * Math.PI); return [p[0], p[1] + 5 * Math.sin(u * Math.PI) + w, p[2] + (u > 0.9 ? 6 * hash(h) : 0)]; }, COL); }), O, R);
  ctx.save(); ctx.globalAlpha *= S.al; IK3.show(DAY); ctx.restore();
  if (front) { if (S.hit > 0) IK3.glow(add(O, [r.dir * r.stretch, -66, 0]), 115 * S.hit, '#ff9a3a', 0.38 * S.hit); if (S.e > 0 && S.e < 0.24) { const k = S.e / 0.24; IK3.ring(add(O, [0, -2, 0]), 24 + 150 * easeOut(k), 13 * (1 - k) + 1, '#ffe2a8', 0.85 * (1 - k)); } }   // (they give... and TWANG)
}
const flatRopes = () => !ropeFx.length || !ok() || ropeFx.some(r => r.max > 1.6) || (ult && ult.def.wrestle && ult.ring), dr0 = drawRopes, dc0 = drawCage;
drawRopes = function () { if (flatRopes()) return dr0(); try { bare(() => ropeFx.forEach((r, i) => ringEnd(r, i, false))); } catch (e) { console.warn(e); HEEL3.bad = true; dr0(); } };
drawCage = function () { dc0(); if (flatRopes()) return; try { bare(() => ropeFx.forEach((r, i) => ringEnd(r, i, true))); } catch (e) { console.warn(e); HEEL3.bad = true; } };   // (the half of it that's in front of them)

// ================ GETTING READY ================
// (she takes a moment to build: a piece at a time as a match with him in it starts, not when he calls her)
const parts = [0, 1, 2, 3].map(k => () => hullM(k)).concat([barrelM, hatchM, stumpM, ropesM, flagM, seaM, ringM, postM, () => mastM(0), () => mastM(1), () => yardM(0), () => yardM(1), () => sailM(0, 0), () => sailM(0, 1), () => sailM(1, 0), () => sailM(1, 1)], [0, 1, 2, 3].map(v => () => crewM(v)), [0, 1, 2].map(v => () => armM(v)), HEAT.map((_, c) => () => puffM(c)), [0, 1, 2].map(c => () => BIT.plank(c)), [BIT.gun, BIT.mast, BIT.coin, deckM, barrelGunM, carriageM, coilM, cornerM, () => shotM(false), () => shotM(true)], [0, 1, 2, 3, 4].flatMap(i => [CLOUDY, '#ffd9c4', '#ffe6d6'].map(c => () => IK3.cloud(i, c))));
let made = 0; const warm = () => {
  if (HEEL3.bad || !ok()) return; if (made < parts.length) { try { const M = parts[made++](); IK3.jobs = [{ M, T: [0, 0, 0], R: ry(0), o: made === 5 ? { tex: sailT() } : made === 6 ? { tex: matT() } : made === 7 ? { tex: flagT() } : made === 8 ? { tex: apronT() } : {} }]; IK3.dry = true; IK3.show(); } catch (e) { console.warn(e); HEEL3.bad = true; } finally { IK3.dry = false; IK3.jobs = []; } setTimeout(warm, 45); } };
{ const s0 = startMatch; startMatch = function (...a) { const r = s0.apply(this, a); wrecks.length = 0; if (!made && fighters.some(f => f.char === 'AIDEN')) setTimeout(warm, 700); return r; }; }
}
