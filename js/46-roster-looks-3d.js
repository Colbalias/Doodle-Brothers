'use strict';
// ---------------- 3D FIGHTERS: WHAT EACH OF THEM LOOKS LIKE (see 45-roster-3d.js for the tools) ----------------
{
const { add, sub, mul, dot, crs, nrm, mix, smo, bez, grid, ball, dome, tube, spike, plate, oval, mesh, sprite, PI2 } = R3.kit, Z = [0, 0, 1], RAD = Math.PI / 180;

// ---- who's who (by what they're wearing, so skins, forms and clones all count) ----
const PLAIN_NO = ['hair', 'longHair', 'horns', 'knight', 'muscle', 'skeleton', 'haori', 'bowl', 'gi', 'tail', 'flameKing', 'astartes', 'ranger', 'eyepatch', 'beard', 'pirateHat', 'demonEyes', 'flameHair', 'antennae', 'glasses', 'foreSpikes', 'sledge', 'bolter', 'powerFist', 'fourArms', 'buffLegs', 'odm'];
R3.who = L => L.hellcat ? 'hailie' : L.madara ? 'colbalias' : L.astartes ? 'colten' : L.slayer || L.ranger ? 'sevon' : L.hunter ? 'hunter' : L.skeleton && L.pirateHat ? 'aiden' : L.flameKing ? (L.fkRonin ? 'flameking' : null) : L.roshi ? 'oldman' : L.jrFit ? 'lancejr' : PLAIN_NO.some(k => L[k]) ? null : 'stick';

// ---- things that ease while the game runs (only for drawing) ----
R3.tick = (f, s, dt) => {
  const pz = f.disp, I = f.look.idle || NEUTRAL_POSE, q = Math.abs(pz.legA[0] - I.legA[0]) + Math.abs(pz.legB[0] - I.legB[0]) + 0.6 * Math.abs(pz.armA[0] - I.armA[0]) + 0.4 * Math.abs(pz.armA[1] - I.armA[1]) + Math.abs(pz.bob - I.bob) / 14 + Math.abs(d3Wrap(pz.spin || 0)) * 3;
  const st = f.ground && !f.crouching && !pz.grip && !(f.action && f.action.type === 'attack') ? clamp(1.35 - q * 1.1, 0, 1) : 0; s.sty = s.sty === undefined ? st : s.sty + (st - s.sty) * (1 - Math.exp(-dt * (st > s.sty ? 14 : 26)));
  if (f.look && f.look.madara) { const a = f.action, on = f.sealT > 0 && !a || a && a.type === 'attack' && a.phase === 'startup' && a.move.wind === handSign ? 1 : 0; s.seal = (s.seal || 0) + (on - (s.seal || 0)) * (1 - Math.exp(-dt * (on ? 34 : 13))); if (s.seal < 0.01) s.seal = 0; }
  const e = 1 - Math.exp(-dt * 9), wx = clamp(-(f.vx || 0) * 0.03, -26, 26), wy = clamp(-(f.vy || 0) * 0.02, -16, 20); s.wx = (s.wx || 0) + (wx - (s.wx || 0)) * e; s.wy = (s.wy || 0) + (wy - (s.wy || 0)) * e;   // (hair and cloth lag behind)
};
// THEIR STANCES IN 3D: hips (how high), feet (front, back), lean, arms - each one breathes
const legIK = (x, hip) => { const y = hip - 3.2, l = clamp(Math.hypot(x, y), 6, LEG_UP + LEG_LOW - 0.1), a = Math.atan2(x, y), A = Math.acos(clamp((LEG_UP * LEG_UP + l * l - LEG_LOW * LEG_LOW) / (2 * LEG_UP * l), -1, 1)), B = Math.acos(clamp((LEG_LOW * LEG_LOW + l * l - LEG_UP * LEG_UP) / (2 * LEG_LOW * l), -1, 1)); return [a + A, A + B]; };
const STANCE = {
  stick:     { hip: 46.5, a: 7, b: -7, lean: 0.03, A: [0.42, -0.75], B: [-0.12, -0.55], v: 2.1 },
  hailie:    { hip: 40, a: 17, b: -23, lean: 0.16, A: [0.66, -1.32], B: [0.42, -1.8], v: 2.7 },
  colbalias: { hip: 33.5, a: 30, b: -25, lean: -0.07, A: [1.42, -0.16], B: [0.2, -1.5], v: 1.3 },          // sunk on his back leg, the front one stretched out long, an open palm held out at them (see `open` below)
  colbseal:  { hip: 40.5, a: 17, b: -20, lean: 0.1, A: [0.6, -1.3], B: [0.6, -1.3], v: 1.3 },              // ...calling a clone: feet planted wide, the cross seal at his chest
  coltenps:  { hip: 47, a: 9, b: -11, lean: -0.04, A: [0.9, -0.3], B: [-0.16, -0.3], v: 1.4 },          // COLTEN with the giant sword: stood up straight, an arm over it (see PLANTED)
  coltengun: { hip: 44.5, a: 10, b: -16, lean: -0.1, A: [-0.2, -0.3], B: [1.6, -0.05], v: 1.5 },       // ...with a gun: levelled at them at arm's length, the blade hanging low behind
  coltenfist:{ hip: 42.5, a: 14, b: -15, lean: 0.04, A: [1.25, -0.72], B: [0.95, -0.5], v: 2.6 },         // ...with the power fists: a boxer's guard, elbows in, the lead hand a little further out
  hunter:    { hip: 45.5, a: 13, b: -13, lean: 0.02, A: [0.24, -0.62], B: [-0.14, -0.62], v: 1.6 },
  aiden:     { hip: 41, a: 18, b: -21, lean: 0.16, A: [1.15, -1.55], B: [0.95, -1.75], v: 1.9 },
  flameking: { hip: 43.5, a: 14, b: -18, lean: 0.06, A: [0.85, -1.2], B: [0.35, -1.75], v: 2 },
  oldman:    { hip: 37.5, a: 20, b: -23, lean: 0.08, A: [1.2, -0.72], B: [-0.45, -1.95], v: 1.8 },
  lancejr:   { hip: 43, a: 14, b: -17, lean: 0.07, A: [0.8, -1.5], B: [0.3, -1.95], v: 2.3 } };
function stance(pz, who, k) {
  const S = STANCE[who]; if (!S || k < 0.01) return pz; const w = k * k * (3 - 2 * k), b = Math.sin(time * S.v), hip = S.hip - b * 0.6, m = (a, c) => [lerp(a[0], c[0], w), lerp(a[1], c[1], w)];
  return { ...pz, lean: lerp(pz.lean, S.lean + b * 0.012, w), bob: lerp(pz.bob, (hip - (LEG_UP + LEG_LOW - 1)) / LEG_SCALE, w), legA: m(pz.legA, legIK(S.a, hip)), legB: m(pz.legB, legIK(S.b, hip)), armA: m(pz.armA, [S.A[0] + b * 0.03, S.A[1] - Math.sin(time * S.v - 0.7) * 0.05]), armB: m(pz.armB, [S.B[0] + b * 0.025, S.B[1] - Math.sin(time * S.v - 1) * 0.05]) };
}

// ---------------- BUILDING ONE ----------------
const coltIdle = (fig, L) => fig.rifle || fig.noScythe || L.katana || L.scythe3d || L.kunaiHand ? null : L.powerFist ? 'coltenfist' : L.powerSword ? 'coltenps' : L.bolter && !fig.transformed ? 'coltengun' : null;
R3.build = (fig, opts, extra, who) => {
  const colt = who === 'colten' ? coltIdle(fig, fig.look) : null;
  const look = fig.look, d = fig.d3 || { th: fig.face > 0 ? D3.TURN : Math.PI - D3.TURN, w: 0, scYaw: null }, p0 = fig.pose, seal = who !== 'colbalias' || p0.grip ? 0 : p0.armA === handSign.armA ? 1 : d.seal || 0, pz0 = d.sty > 0.01 && !(who === 'oldman' && look.roshiMax) ? stance(p0, colt || who, d.sty) : p0, pz1 = seal && d.sty > 0.01 ? stance(pz0, 'colbseal', seal * d.sty) : pz0, pz = d.live ? d3Live(pz1, d.live) : pz1, open = who === 'colbalias' ? smo(0, 1, (d.sty || 0) * (1 - seal)) : 0;
  const thS = d.th + (seal ? d3Wrap(Math.PI / 2 - d.th) * 0.62 * seal : 0), ct = Math.cos(thS), st = Math.sin(thS), spin = pz.spin || 0, cs = Math.cos(spin), sn = Math.sin(spin), hip0 = -(LEG_UP + LEG_LOW - 1) - pz.bob * LEG_SCALE, flatOn = Math.abs(d3Wrap(spin)) < 0.15;
  const PL = d.gr && flatOn ? d3Plant([pz.legA, pz.legB], hip0, d.still) : { drop: 0, legs: [pz.legA, pz.legB] }, hipY = hip0 + PL.drop;
  const rot = p => { const x = p[0] * ct - p[2] * st, z = p[0] * st + p[2] * ct; return [x * cs - p[1] * sn, x * sn + p[1] * cs, z]; };
  let n = 0, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; R3.nv = R3.ni = 0;
  const seen = (q, e) => { const s = 1 + q[2] / D3.PERSP, x = q[0] * s, y = (q[1] + hipY) * s + q[2] * D3.TILT; e += 6 + extra; if (x - e < x0) x0 = x - e; if (x + e > x1) x1 = x + e; if (y - e < y0) y0 = y - e; if (y + e > y1) y1 = y + e; return [x, y, s]; };
  const put = (o, p, r) => { const q = rot([p[0], p[1] - hipY, p[2]]), v = seen(q, r), R = r * v[2]; d3Buf[o] = v[0]; d3Buf[o + 1] = v[1]; d3Buf[o + 2] = q[2]; d3Buf[o + 3] = R; };
  const cap = (a, b, ra, rb, col, side, flat = 1, ol = 1) => {
    if (n >= D3.MAX) return; const o = n++ * D3_F, c = d3Col(col); put(o, a, ra); put(o + 4, b, rb); d3Buf[o + 8] = c[0]; d3Buf[o + 9] = c[1]; d3Buf[o + 10] = c[2]; d3Buf[o + 11] = ol;
    if (side) { const q = nrm(rot(side)); d3Buf[o + 12] = q[0]; d3Buf[o + 13] = q[1]; d3Buf[o + 14] = q[2]; } else d3Buf[o + 12] = d3Buf[o + 13] = d3Buf[o + 14] = 0; d3Buf[o + 15] = side ? flat : 1;
  };
  const jobs = [], spr = [], tips = {}, S0 = (look.scale || 1) * (fig.sizeMul || 1), tip = (k, p) => { const q = rot([p[0], p[1] - hipY, p[2]]); tips[k] = { x: fig.x + q[0] * S0, y: fig.y + (q[1] + hipY + q[2] * D3.TILT) * S0 }; };
  const local = p => { const q = rot([p[0], p[1] - hipY, p[2]]), s = 1 + q[2] / D3.PERSP; return { x: q[0] * s, y: (q[1] + hipY) * s + q[2] * D3.TILT }; };
  // a ready-made mesh, standing at o with its own x, y, z pointing along X, Y, W (blow: how much the wind bends it)
  const put3 = (M, o, X = [1, 0, 0], Y = [0, 1, 0], W = Z, blow = 0) => {
    const rx = rot(X), ry = rot(Y), rz = rot(W), T = rot([o[0], o[1] - hipY, o[2]]), bend = blow ? [d.wx || 0, d.wy || 0, 0, blow] : [0, 0, 0, 0];
    jobs.push({ M, R: [...rx, ...ry, ...rz], T, bend }); for (let k = 0; k < 8; k++) { const a = k & 1 ? M.hi[0] : M.lo[0], b = k & 2 ? M.hi[1] : M.lo[1], c = k & 4 ? M.hi[2] : M.lo[2]; seen([0, 1, 2].map(j => T[j] + rx[j] * a + ry[j] * b + rz[j] * c), blow ? 14 : 0); }
  };
  const hang = (S, o, X, Y, th) => { const x = rot(X), y = rot(Y), w = nrm(crs(x, y)), O = rot([o[0], o[1] - hipY, o[2]]); spr.push({ S, O, X: x, Y: y, W: w, th }); for (let k = 0; k < 4; k++) seen([0, 1, 2].map(j => O[j] + x[j] * S.rc[k & 1 ? 2 : 0] + y[j] * S.rc[k & 2 ? 3 : 1]), 2); };
  // ---- his bones ----
  const main = fig.color, skin = look.headColor || main, hip = [0, hipY, 0], sl = Math.sin(pz.lean), cl = Math.cos(pz.lean), up = [sl, -cl, 0], dn = [-sl, cl, 0], fw = [cl, sl, 0], chest = add(hip, up, TORSO), head = [chest[0] + sl * NECK, chest[1] - NECK, 0];
  const beef = who === 'colten' ? look.beef ?? 1 : 0;                                              // (COLTEN's built like a real Space Marine: broad shoulders, arms clear of his legs. 0 = the slimmer old build)
  const big = !!look.muscle, wide = who === 'hunter' ? 16.5 : big ? 15.5 : who === 'colten' ? 12 + 6 * beef : 9.2, sp = big ? 6 : 4.6;
  const legOf = (z, L) => { const root = add(hip, Z, z), k = (z > 0 ? 1 : -1) * (pz.splay || 0.07) /* (splay: an intro pose with the knees apart) */, a2 = L[0] - L[1]; let knee = add(root, [Math.sin(L[0]) * LEG_UP, Math.cos(L[0]) * LEG_UP, k * LEG_UP]); const end = add(knee, [Math.sin(a2) * LEG_LOW, Math.cos(a2) * LEG_LOW, k * LEG_LOW]);
    const flat = Math.abs(d3Wrap(spin)) < 0.3 && end[1] > -10; let toe = flat ? [1, clamp(-Math.sin(a2), -0.35, 0.35) * 0.6, 0] : [Math.cos(a2), -Math.sin(a2), 0]; toe = nrm(toe); toe[2] = z > 0 ? 0.16 : -0.16;
    if (open && z < 0) {                                                                          // (his back knee swings OUT to the side instead of forward: the hips open)
      const v = nrm(sub(end, root)), m = add(root, v, dot(sub(knee, root), v)), q = sub(knee, m), h = Math.hypot(...q), fq = nrm(q), out = nrm(crs(fq, v)), sg = out[2] > 0 ? -1 : 1, w = open * 2.05; knee = add(add(m, fq, h * Math.cos(w)), out, sg * h * Math.sin(w)); toe = nrm(mix(toe, [-0.42, 0, -0.9], open)); const sh = nrm(sub(end, knee)), kn = knee;
      return { z, sd: -1, root, knee, end, P: t => mix(kn, end, t), T: t => mix(root, kn, t), sh, td: nrm(sub(knee, root)), toe, sole: [-toe[1], toe[0], 0], a2 };
    }
    return { z, sd: z > 0 ? 1 : -1, root, knee, end, P: t => mix(knee, end, t), T: t => mix(root, knee, t), sh: [Math.sin(a2), Math.cos(a2), 0], td: [Math.sin(L[0]), Math.cos(L[0]), 0], toe, sole: [-toe[1], toe[0], 0], a2 }; };
  const legB = legOf(-sp, PL.legs[1]), legA = legOf(sp, PL.legs[0]); tip('fA', legA.end); tip('fB', legB.end);
  const sc = pz.sc && look.scythe3d && !fig.noScythe ? { ...pz.sc, yaw: d.scYaw !== null && d.scYaw !== undefined ? d.scYaw : pz.sc.yaw } : null;
  let tw = pz.grip || sc ? 0 : clamp((Math.sin(pz.armA[0]) - Math.sin(pz.armB[0])) * 0.28, -0.5, 0.5);
  const sh = sd => add(add(chest, Z, sd * wide * Math.cos(tw)), fw, sd * wide * Math.sin(tw)), shA = sh(1), shB = sh(-1), AL = big ? 19 : 16, AL2 = big ? 17 : 15;
  const armTo = (root, [t, b], sd, l1 = AL, l2 = AL2) => { if (pz.wide) { const c = Math.cos(pz.wide), n = Math.sin(pz.wide) * sd, at = (p, a, l) => add(p, [Math.sin(a) * l * c, Math.cos(a) * l, Math.abs(Math.sin(a)) * l * n]), e = at(root, t, l1); return { sd, root, el: e, hand: at(e, t - b, l2) }; }   // (wide: an intro pose with the arms swung out to the sides, this far round)
    const a2 = t - b, tuck = 1.6 - 1.8 * beef + 6.5 * smo(1, 2, Math.abs(b)) * (big ? 1.5 : 1), el = add(root, [Math.sin(t) * l1, Math.cos(t) * l1, sd * (3.2 + 2.6 * beef)]); return { sd, root, el, hand: add(el, [Math.sin(a2) * l2, Math.cos(a2) * l2, -sd * tuck]) }; };
  const reach = (root, T, sd, l1 = AL, l2 = AL2) => {
    let v = sub(T, root), D = Math.hypot(...v) || 0.01; const k = clamp(D / (l1 + l2 - 0.5), 1, 1.18); l1 *= k; l2 *= k; v = mul(v, 1 / D); D = clamp(D, 3, l1 + l2 - 0.05);
    let po = [-0.15, 1, 0.55 * sd]; po = nrm(add(po, v, -dot(po, v))); const ca = clamp((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1), sa = Math.sqrt(1 - ca * ca); return { sd, root, el: add(add(root, v, l1 * ca), po, l1 * sa), hand: add(root, v, D) };
  };
  const G = pz.grip ? [pz.grip[0], pz.grip[1], 0] : null;
  // ---- what he's holding, and where his hands have to be for it ----
  const swA = pz.sw, dirOf = a => [Math.sin(a), Math.cos(a), 0], acr = D => nrm([-D[1], D[0], 0]);
  let A = G ? reach(shA, add(G, Z, 5), 1) : armTo(shA, pz.armA, 1), B = G && !pz.oneGrip ? reach(shB, add(G, [-3, 7, -5]), -1) : armTo(shB, pz.armB, -1); const arms = [B, A], after = []; let trail = [];
  if (open > 0.01 && !G) { const b = Math.sin(time * 1.3 - 0.8) * 0.5; arms[0] = B = { ...B, el: mix(B.el, add(shB, [-3.5, 12.5 + b * 0.4, -5.5]), open), hand: mix(B.hand, add(shB, [9.5, 1.5 + b, -2]), open) }; }   // (his stance: that fist cocked by his shoulder)
  if (seal && !G) {                                                                               // THE CROSS SEAL: two fingers up, two across them, elbows out wide
    const c = add(chest, dn, 8), Hh = (x, y, z) => add(add(add(c, fw, x), dn, y), Z, z);
    arms[1] = A = { ...A, el: mix(A.el, add(shA, [5.5, 9, 9.5]), seal), hand: mix(A.hand, Hh(17, 2.2, 1.2), seal) }; arms[0] = B = { ...B, el: mix(B.el, add(shB, [4.5, 7, -9.5]), seal), hand: mix(B.hand, Hh(13.6, -4.4, -7.6), seal) };
  }
  const armed = !fig.noScythe && !G, gun = (look.bolter || fig.rifle) && !G, snipe = gun && (fig.rifle ?? fig.transformed), sword = look.greatsword && armed && !(fig.sheathed && look.katana) && !fig.rifle && !(look.bolter && snipe);
  if (sc) {                                                                                       // (a borrowed SCYTHE)
    const cp = Math.cos(sc.pitch), D = [cp * Math.cos(sc.yaw), -Math.sin(sc.pitch), cp * Math.sin(sc.yaw)]; let q = sc.n || Z_AXIS; if (d.scYaw !== null && d.scYaw !== undefined) { const e = pz.sc.yaw - sc.yaw, c = Math.cos(e), s = Math.sin(e); q = [q[0] * c + q[2] * s, q[1], -q[0] * s + q[2] * c]; }
    let b = crs(q, D); b = Math.hypot(...b) < 0.05 ? [0, -1, 0] : nrm(b); const g = [chest[0] + sc.gx, chest[1] + sc.gy, sc.hands ? 0 : -11], at = s => add(g, D, s), nn = crs(D, b), pt = (db, dd) => add(add(at(72), b, db), D, dd), qz = (a, m, c, u) => mix(mix(a, m, u), mix(m, c, u), u), TP = pt(78, -30); let pc = null, pr = 0;
    after.push(() => { cap(at(-34), at(72), 2.5, 2.5, '#2b2523'); for (let i = 0; i <= 12; i++) { const u = i / 12, o = qz(pt(0, 0), pt(52, 14), TP, u), v = qz(pt(0, -8), pt(33.8, 1), TP, u), c = mix(o, v, 0.5), r = Math.max(0.5, Math.hypot(...sub(o, v)) / 2); if (pc) cap(pc, c, pr, r, '#b4b4bb', nn, Math.max(0.16, 0.9 / Math.max(r, pr)), 0.75); pc = c; pr = r; } });
    if (sc.hands && !G) { if (sc.hands === 2 || sc.hands === 'B') arms[0] = B = reach(shB, at(handB(pz.sc)), -1); if (sc.hands === 2) arms[1] = A = reach(shA, at(0), 1); }
  }
  const flatPose = { armA: [Math.PI / 2, 0], armB: [Math.PI / 2, 0], sw: Math.PI / 2 }, at0 = { x: -31, y: 0 };   // (the drawing's hand at the middle, the weapon lying along x)
  const wpn = (key, rc, fn, o) => sprite(key, rc, fn, o);
  const psword = (o, D, st, cut) => { const N = acr(D), c = Math.min(PSWORD.len, Math.ceil(cut / 4) * 4); put3(PSHILT3(), o, D, N, crs(D, N)); put3(PSBLADE3(c), o, D, N, crs(D, N)); hang(wpn('psglow' + st + (c < PSWORD.len ? c : ''), [4, -36, Math.min(cut, PSWORD.len + 26), 36], () => psGlow(st), { fps: 14, soft: 1 }), o, D, N, 1);   // COLTEN'S POWER SWORD: the solid sword, and its energy round it
    for (const s of [-1, 1]) hang(wpn('psarc' + s + (c < PSWORD.len ? c : ''), [8, -12, Math.min(cut, PSWORD.len), 12], () => psArc(s), { fps: 14, soft: 1 }), add(o, crs(D, N), s * 2.6), D, N, 1); };
  if (sword) {
    const a2 = pz.armA[0] - pz.armA[1], saw = look.chainsword && fig.colMelee !== 'axe' && !look.powerSword && !look.katana, ang0 = swA !== undefined ? swA : saw ? a2 + 1.3 : a2, ang = colt === 'coltengun' && d.sty > 0.02 ? lerp(ang0, fig.colMelee === 'axe' ? 1.32 : 1, d.sty * d.sty * (3 - 2 * d.sty)) : ang0, two = !look.dualKatana && !pz.freeB && !look.bolter && !fig.rifle, D = nrm(add(dirOf(ang), Z, look.dualKatana ? 0.16 : 0.05)), N = acr(D);
    if (two) { let h = [A.hand[0], A.hand[1], 4]; if (look.astartes && swA !== undefined) { const v = sub(A.hand, A.root), k = smo(0.45, 0.85, -v[1] / (Math.hypot(...v) || 1)), q = smo(18, 13, Math.abs(29 * ct - 4 * st)); h = mix(h, mix([shA[0] + 29, shA[1] - 9, 4], [chest[0] + 5, chest[1] - 35, 4], q), k); }   // (COLTEN: both hands out past his face, or right up over his hair)
      arms[1] = A = reach(shA, h, 1); arms[0] = B = reach(shB, add(h, D, look.katana ? -13 : -9), -1); }
    if (look.astartes && swA !== undefined && !two) {                                              // (COLTEN, blade up high: his arms go up in FRONT of his face, or - turned towards us - straight up beside it, never across his head)
      const lift = (J, x, y) => { const v = sub(J.hand, J.root), k = smo(0.45, 0.85, -v[1] / (Math.hypot(...v) || 1)); if (!k) return J; const sx = x * ct - J.sd * 13 * st, q = smo(19, 14, Math.abs(sx)); return reach(J.root, mix(J.hand, add(J.root, mix([x, y, -J.sd * 5], [-3, -26, J.sd * 13], q)), k), J.sd); };
      arms[1] = A = lift(A, 27, -11); if (gun && !snipe) arms[0] = B = lift(B, 29, -3);
    }
    const H = A.hand;
    if (look.katana) after.push(() => put3(KATANA3(), H, D, N, crs(D, N)));
    else if (look.powerSword && colt && d.sty > 0.02) {                                 // PLANTED: stabbed into the floor beside him, his arm slung over the guard
      const k = d.sty * d.sty * (3 - 2 * d.sty), st = fig.psStore || 0, a0 = Math.atan2(D[0], D[1]), a1 = lerp(a0, 0.05, k), D2 = nrm([Math.sin(a1), Math.cos(a1), D[2] * (1 - k)]), H2 = mix(H, [33, -66, 16], k), cut = D2[1] > 0.3 ? Math.min(PSWORD.len + 26, Math.max(20, Math.ceil((-H2[1] + 2) / D2[1]))) : PSWORD.len + 26, br = Math.sin(time * 1.4) * 0.5, hang2 = armTo(shB, pz.armB, -1);
      const on = reach(shA, [H2[0] + 2, H2[1] - 1 + br * 0.5, H2[2] + 3], 1); arms[1] = A = { ...A, el: mix(A.el, on.el, k), hand: mix(A.hand, on.hand, k) }; arms[0] = B = { ...B, el: mix(B.el, hang2.el, k), hand: mix(B.hand, hang2.hand, k) };
      after.push(() => psword(H2, D2, st, cut)); }
    else if (look.powerSword) after.push(() => psword(H, D, fig.psStore || 0, PSWORD.len + 26));
    else if (saw) { const busy = swA !== undefined; after.push(() => { const W3 = crs(D, N); put3(CHAINSAW3(), H, D, N, W3); put3(SAWTEETH3((((time * (busy ? 420 : 140)) / SAW.gap * 4 | 0) % 4 + 4) % 4), H, D, N, W3); }); }
    else if (look.chainsword) { const s = pz.axeSlide || 0, t = pz.axeTwist || 0, k = t * 1.2, N2 = nrm(add(mul(N, Math.cos(k)), Z, Math.sin(k))); after.push(() => put3(AXE3(), add(H, D, -s), D, N2, crs(D, N2))); }
    else after.push(() => hang(wpn('gs', [-36, -22, 162, 22], () => drawGreatsword(at0, flatPose, 1, {})), H, D, N, 7));
    if (look.katana) trail.push([add(H, D, 80), add(H, D, 33), undefined]);
    if (look.dualKatana) { const g2 = pz.sw2 !== undefined ? pz.sw2 : swA !== undefined ? swA + 0.42 : pz.armB[0] - pz.armB[1], D2 = nrm(add(dirOf(g2), Z, -0.16)), N2 = acr(D2), H2 = B.hand; after.push(() => put3(KATANA3(), H2, D2, N2, crs(D2, N2))); trail.push([add(H2, D2, 80), add(H2, D2, 33), 'bladeTrail2']); }
  }
  if (fig.sheathed && look.katana) for (const [an, y] of look.dualKatana ? [[0.2, 0], [0.34, 4]] : [[0.2, 0]]) { const D = [Math.cos(an), -Math.sin(an), 0]; after.push(() => put3(SAYA3(), add(hip, [4, -6 + y, -9 - y * 0.6]), D, [Math.sin(an), Math.cos(an), 0], Z)); }
  if (gun) {
    const a2 = pz.armB[0] - pz.armB[1], D = dirOf(a2), N = acr(D), fl = !!fig.muzzle, ch = fig.plCharge || 0, hot = fig.plHot || 0, kind = snipe ? 'sniper' : fig.colGun === 'flamer' ? 'flamer' : fig.colGun === 'plasma' ? 'plasma' : 'bolter';
    if (snipe) { const h = [B.hand[0], B.hand[1], -3]; arms[0] = B = reach(shB, h, -1); arms[1] = A = reach(shA, add(add(h, D, 16), N, 1), 1); }
    if (kind === 'bolter') after.push(() => { put3(BOLTER3(), B.hand, D, N, crs(D, N)); if (fl) hang(wpn('bolterflash', [-26, -30, 72, 26], () => drawMuzzleFlash((a, c) => ({ x: a + 2, y: c - 6 }), 28, 16), { fps: 20, soft: 1 }), B.hand, D, N, 5); });
    else if (kind === 'sniper') after.push(() => { put3(SNIPER3(), B.hand, D, N, crs(D, N)); if (fl) hang(wpn('sniperflash', [78, -34, 128, 18], () => drawMuzzleFlash((a, c) => ({ x: a + 2, y: c - 6 }), 84, 24), { fps: 20, soft: 1 }), B.hand, D, N, 6); });
    else if (kind === 'flamer') after.push(() => { put3(FLAMER3(), B.hand, D, N, crs(D, N)); hang(wpn('flpilot' + fl, [36, -20, 60, 8], () => flamerFire(fl), { fps: 20, soft: 1 }), B.hand, D, N, 4); });
    else after.push(() => { const h8 = Math.ceil(hot * 4), c8 = Math.ceil(ch * 8); put3(PLASMA3(), B.hand, D, N, crs(D, N)); put3(PLCOIL3(h8 ? -h8 : Math.ceil(ch * 4)), B.hand, D, N, crs(D, N)); if (c8 || h8 || fl) hang(wpn('plglow' + fl + c8 + '_' + h8, [4, -40, 68, 24], () => plasmaGlow(c8 / 8, h8 / 4, fl), { fps: 20, soft: 1 }), B.hand, D, N, 1); });
  }
  if (look.powerFist && !fig.noScythe && !fig.rifle) for (const [J, hot, sd] of [[B, fig.fistHotB, -1], [A, fig.fistHotA, 1]]) {   // COLTEN'S POWER FISTS: solid gauntlets, the power field round them and lightning crawling over both sides
    const D = nrm(sub(J.hand, J.el)), N = acr(D), W3 = crs(D, N), C = look.astartes, e = hot ? Math.ceil(hot) + 8 : 40; after.push(() => { put3(FIST3(sd, C), J.hand, D, N, W3);
      if (!C.plain) { hang(wpn('fistglow' + (hot || 0), [-e, -e, e + 16, e], () => fistGlow(hot), { fps: 16, soft: 1 }), J.hand, D, N, 1); for (const s of [-1, 1]) hang(wpn('fistarc' + s, [-14, -20, 28, 20], () => fistArc(s), { fps: 16, soft: 1 }), add(J.hand, W3, s * 11), D, N, 1); } }); }
  if ((look.hellcat || look.kunaiHand) && !G && !look.bare) {                                                    // the KUNAI, in a reverse grip: the blade out of the bottom of the fist, back along the forearm
    const D = nrm([A.hand[0] - A.el[0], A.hand[1] - A.el[1], 0]), a = swA !== undefined ? dirOf(swA) : D; let p = [-a[1], a[0], 0]; if (-p[0] + p[1] < 0) p = mul(p, -1); let K = nrm([p[0] * 0.75 - a[0] * 0.65, p[1] * 0.75 - a[1] * 0.65, 0.5]); if (swA === undefined && d.sty > 0.02) K = nrm(mix(K, nrm([0.5, 0.86, 0.12]), d.sty * d.sty * (3 - 2 * d.sty))); after.push(() => put3(KUNAI3(), add(add(A.hand, K, 4), Z, 2), K, acr(K), crs(K, acr(K))));
  }
  if (look.jrFit && fig.jrBlade && !G) { const D = dirOf(swA !== undefined ? swA : pz.armA[0] - pz.armA[1]), N = acr(D), H = A.hand; after.push(() => put3(JRBLADE3(), H, D, N, crs(D, N))); trail.push([add(H, D, 66), add(H, D, 26), 'jr']); }
  tip('hA', A.hand); tip('hB', B.hand); tip('head', head);
  if (fig.hold) {                                                                                 // (intros: something HELD, part of his own body: it carries straight on from the forearm. parts: [mesh, x, y], palm: where the hand goes, k: its size (the meshes are already made that size), ang: tipped off that line, tip: the end to report)
    const h = fig.hold, F = nrm(sub(A.hand, A.el)), dn0 = nrm(add([0, 1, 0], F, -F[1])), c = Math.cos(h.ang || 0), s = Math.sin(h.ang || 0), X = add(mul(F, c), dn0, s), Y = add(mul(dn0, c), F, -s), W = crs(X, Y), at = (x, y) => add(add(A.hand, X, (x - h.palm[0]) * h.k), Y, (y - h.palm[1]) * h.k);
    after.push(() => { for (const [M, x, y] of h.parts) put3(M, at(x, y), X, Y, W); }); const e = local(at(...h.tip)); tips.end = { x: fig.x + e.x * S0, y: fig.y + e.y * S0 };
  }

  const ctxG = { fig, look, opts, d, pz, main, skin, hip, chest, head, up, dn, fw, sl, cl, hipY, cap, put3, tip, legA, legB, A, B, shA, shB, G, arms, armTo, reach, tw, wide, spin,
    onT: (M, o = hip, blow) => put3(M, o, fw, dn, Z, blow), onB: (M, o, y, blow) => { const X = nrm([y[1], -y[0], 0]); put3(M, o, X, nrm(y), crs(X, nrm(y)), blow); }, wx: d.wx || 0, wy: d.wy || 0, sty: d.sty || 0, seal, open, c2: d3Col('#ff7a1a'), c3: d3Col('#e0301e'), under: null };
  // (cloth and loose hair, worked out fresh: in body space, but measured from his hip)
  const K = R3, off = p => [p[0], p[1] - hipY, p[2]]; ctxG.cloth = (C, R, at, col, o) => { const e = o && o.pad || 0; grid(K, C, R, (i, r) => { const p = off(at(i, r)); if (r === R || r === 0 || i === 0) seen(rot(p), e); return p; }, col, o && o.ctr ? { ...o, ctr: off(o.ctr) } : o); };
  ctxG.lock = (P, w, col, o) => { P = P.map(off); for (const p of P) seen(rot(p), 3); tube(K, P, w, col, o); }; // long loose hair as ONE smooth sheet round the back of his head, its ends in soft points
  ctxG.mane = (col, len, o = {}) => { const w = ctxG.wx * fig.face, N = o.N || 9, sp2 = o.sp || 1.75, C = N * 6, R2 = 14; ctxG.cloth(C, R2, (i, r) => { const a = (i / C * 2 - 1) * sp2, u = r / R2, c = Math.cos(a), s = Math.sin(a), k = i / 6, f = k - Math.floor(k), h = hash(Math.floor(k) * 3.7 + 2), pt = Math.pow(Math.abs(f * 2 - 1), 1.4), L = len * lerp(1, 0.78, a * a / (sp2 * sp2)) + (h - 0.5) * 5 - pt * 7, rr = 12.9 + 0.55 * Math.sin(f * Math.PI) * smo(0.1, 0.4, u), q = u * u, sw = Math.sin(time * 2 + a * 1.3) * 0.9 * q;
    return [head[0] - 0.6 - c * lerp(rr, rr * 0.82 + 2.5, u) + w * 1.1 * q + sw, head[1] + lerp(-5, L, u) - ctxG.wy * 0.9 * q - Math.abs(w) * 0.4 * q, head[2] + s * rr * lerp(1, o.w || 0.95, u) - d.w * 0.4 * q]; }, col, { ol: 1.1, uv: (i, r) => [i / 6, r / R2 * 0.95 + 0.05, 2] }); };
  ctxG.plate = (pts, O, A2, B2, t, col, o) => { plate(K, pts, off(O), A2, B2, t, col, o); seen(rot(off(O)), 16); };
  WHO[who](ctxG); for (const f of after) f();
  const nE = n, eye = who === 'hunter' || who === 'sevon' ? null : opts.eye; /* (those two never have eyes) */ if (eye) for (const z of [-4.4, 4.4]) cap(add(head, [11, -1.5, z - 1.6]), add(head, [11, -1.5, z + 1.6]), 1.9, 1.9, eye, null, 1, 0);
  return { n: opts.tint ? nE : n, nE, nAll: n, x0, x1, y0, y1, tips, lh: null, jobs, spr, ni: R3.ni, R: [...rot([1, 0, 0]), ...rot([0, 1, 0]), ...rot(Z)], hipY, c2: ctxG.c2, c3: ctxG.c3, under: ctxG.under, trail: trail.map(([a, b, k]) => [local(a), local(b), k]) };
};
// the arc of light his blade leaves (drawn flat, under him, from where the blade really is)
R3.trails = (b, p) => { for (const [t, e, k] of b.trail) { if (k !== 'jr') { katanaTrail(p, t, e, k); continue; }
  const now = performance.now() / 1000, tr = p.jrTrail || (p.jrTrail = []), a = p.action; if (a && a.type === 'attack' && (a.phase === 'active' || (a.phase === 'startup' && a.t > a.move.startup * 0.5))) tr.unshift({ t: now, tip: [t.x, t.y], base: [e.x, e.y] }); while (tr.length && now - tr[tr.length - 1].t > 0.12) tr.pop();
  ctx.save(); for (let i = 0; i + 1 < tr.length; i++) { const q = tr[i], r = tr[i + 1], v = 1 - (now - q.t) / 0.12; if (v <= 0) continue; ctx.globalAlpha = 0.7 * v; ctx.fillStyle = v > 0.6 ? '#ffffff' : '#bfe6ff'; ctx.beginPath(); ctx.moveTo(...q.base); ctx.lineTo(...q.tip); ctx.lineTo(...r.tip); ctx.lineTo(...r.base); ctx.closePath(); ctx.fill(); } ctx.restore(); } };

// ---------------- WEAPONS MADE IN 3D (lying along x, the hand at the middle) ----------------
const KATANA3 = () => mesh('katana', K => {
  const cv = x => x > 0 ? -0.0016 * x * x : 0, G = KATANA.grip, L = KATANA.blade;
  tube(K, [[-G + 4, 0, 0], [3, 0, 0]], 2.6, (u, a) => (Math.floor(u * 14) + Math.floor(a * 4)) % 2 ? '#2a1a12' : '#e8e2cf', { R: 28, C: 8, flat: 0.8, round: 1, ref: [0, 1, 0] }); ball(K, [-G + 3, 0, 0], [2, 3, 2.6], '#c9a23a', { C: 10, R: 6, mode: 3 });
  plate(K, oval(6.8, 5, 18), [4.5, 0, 0], [0, 1, 0], Z, 1.8, '#ff7a1a', { mode: 3 }); plate(K, oval(3.8, 2.8, 12), [5.5, 0, 0], [0, 1, 0], Z, 0.8, '#e0301e', { ol: 0 }); tube(K, [[5.6, 0, 0], [10, 0, 0]], 2.7, '#d9b44a', { R: 2, flat: 0.55, ref: [0, 1, 0], mode: 3, ol: 0.3 });
  const E = ['#cfd7e2', '#ff5a1a', '#ff5a1a', '#e9eef5', '#cfd7e2', '#b9c2ce', '#b9c2ce', '#cfd7e2'];   // (round the blade: its burning edge, then the steel)
  grid(K, 24, 18, (i, r) => { const u = r / 18, x = lerp(9, L, u), a = i / 24 * PI2, w = u > 0.93 ? lerp(2.9, 0.1, (u - 0.93) / 0.07) : lerp(3.1, 2.6, u), y = Math.cos(a) * w, z = Math.sin(a) * 0.75 * (1 - 0.6 * Math.max(0, Math.cos(a))); return [x + (u > 0.93 ? -Math.max(0, y) * 0.9 : 0), cv(x) + y, z]; }, i => { const k = Math.cos(i / 24 * PI2); return k > 0.62 ? '#ff5a1a' : k > 0.34 ? '#ffffff' : '#cbd3de'; }, { wrap: true, ol: 0.7, mode: 3, uv: () => [0.5, 0.5, 0] });
});
const SAYA3 = () => mesh('saya', K => { const B = KATANA.blade + 6, G = KATANA.grip, t = (a, b, w, c, o) => tube(K, [[-a, 0, 0], [-b, 0, 0]], w, c, { R: 3, flat: 0.75, ref: [0, 1, 0], round: 1, ...o }); t(2, B, 2.9, '#8a1c14', { mode: 3 }); t(B - 8, B + 0.5, 3.2, '#c8a040', { mode: 3 }); t(10, 15, 3.3, '#2a1410'); tube(K, [[G, 0, 0], [3, 0, 0]], 2.7, (u, a) => (Math.floor(u * 12) + Math.floor(a * 4)) % 2 ? '#1a1a22' : '#d8d0c0', { R: 24, flat: 0.8, round: 1, ref: [0, 1, 0] }); plate(K, oval(6.5, 4.8, 16), [1, 0, 0], [0, 1, 0], Z, 1.8, '#ff7a1a', { mode: 3 }); });
// COLTEN'S CHAINSWORD: a slab of a housing with a motor at the hilt, and the teeth on their own so they can race round it
const SAW = { x0: 17, x1: 58, r: 5.6, n: 18 }; SAW.len = 2 * (SAW.x1 - SAW.x0) + Math.PI * SAW.r; SAW.gap = SAW.len / SAW.n;
const boxy = (K, x0, y0, x1, y1, t, col, o) => plate(K, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], [0, 0, 0], [1, 0, 0], [0, 1, 0], t, col, o);
const CHAINSAW3 = () => mesh('chainsaw3', K => {
  const X = [1, 0, 0], Y = [0, 1, 0], O = [0, 0, 0], nose = (a, b, r) => [[a, -r], [b, -r], ...[-0.3, -0.15, 0, 0.15, 0.3].map(u => [b + Math.cos(u * Math.PI) * r, Math.sin(u * Math.PI) * r]), [b, r], [a, r]];
  tube(K, [[-14, 0, 0], [4, 0, 0]], 2.5, u => Math.floor(u * 9) % 2 ? '#1a1a1a' : '#34343a', { R: 18, C: 10, round: 1 }); ball(K, [-14.5, 0, 0], [2.6, 3.4, 3.4], '#d8a838', { C: 12, R: 8, mode: 3 });
  plate(K, [[-8.5, -3], [-6, -5.2], [6, -5.2], [8.5, -3], [8.5, 3], [6, 5.2], [-6, 5.2], [-8.5, 3]], [5.6, 0, 0], Y, Z, 4.4, '#d8a838', { mode: 3 });
  plate(K, nose(8, SAW.x1, 5.7), O, X, Y, 3.4, '#101114', { ol: 0.6 }); plate(K, nose(9, SAW.x1 - 0.6, 4.5), O, X, Y, 5.4, '#2f333a', { ol: 0.2, mode: 3 }); plate(K, nose(22, SAW.x1 - 3, 2.4), O, X, Y, 6.6, '#4b525c', { ol: 0, mode: 3 });
  for (let i = 0; i < 4; i++) boxy(K, 26 + i * 7, -1.1, 30 + i * 7, 1.1, 7.2, '#15171a', { ol: 0 });
  plate(K, [[8, -6.4], [10, -7.8], [18, -7.8], [21, -5], [21, 5], [18, 7.8], [10, 7.8], [8, 6.4]], O, X, Y, 9, '#3d434c', { ol: 0.7, mode: 3 }); plate(K, oval(3.6, 3.6, 14).map(p => [p[0] + 14, p[1]]), O, X, Y, 10.4, '#22252a', { ol: 0 }); plate(K, oval(1.7, 1.7, 10).map(p => [p[0] + 14, p[1]]), O, X, Y, 11.6, '#d8a838', { ol: 0, mode: 3 });
});
const SAWTEETH3 = ph => mesh('sawteeth' + ph, K => {
  const S = SAW.x1 - SAW.x0, Q = Math.PI * SAW.r, at = s => { if (s < S) return [[SAW.x0 + s, -SAW.r], [1, 0], [0, -1]]; if (s < S + Q) { const a = -Math.PI / 2 + (s - S) / SAW.r, c = Math.cos(a), n = Math.sin(a); return [[SAW.x1 + c * SAW.r, n * SAW.r], [-n, c], [c, n]]; } return [[SAW.x1 - (s - S - Q), SAW.r], [-1, 0], [0, 1]]; };
  for (let k = 0; k < SAW.n; k++) { const [p, t, n] = at((k + ph / 4) * SAW.gap), T = [t[0], t[1], 0], U = [n[0], n[1], 0]; plate(K, [[-2.3, -1.2], [2.3, -1.2], [2.3, 0.6], [1.5, 3.7], [-2.3, 0.6]], [p[0], p[1], 0], T, U, 3, '#c3cbd4', { ol: 0.45, mode: 3 }); }
});
// COLTEN'S BOLTER: the same gun as the drawing, built part by part, his fist round the grip
const BOLTER3 = () => mesh('bolter3', K => {
  const k = '#0b0d11', D = '#232a33', M = '#323c48', L = '#4a5664', X = [1, 0, 0], Y = [0, 1, 0], O = [2, -6, 0], b = (x0, y0, x1, y1, t, c, ol = 0.4) => plate(K, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], O, X, Y, t, c, { ol, mode: 3 }), p = (pts, t, c, ol = 0.6) => plate(K, pts, O, X, Y, t, c, { ol, mode: 3 });
  p([[-3, 2], [3, 2], [0, 12], [-3, 14], [-8, 12]], 5, D); p([[5, 2], [11, 2], [11, 14], [8, 16], [5, 15]], 5.4, D); for (const y of [6, 9.2, 12.4]) b(4.7, y, 11.3, y + 1.1, 6.2, L, 0);
  p([[-21, -5], [-20, -6], [-15, -6], [-15, 2], [-20, 2], [-21, 1]], 7, D); p(oval(2, 2, 12).map(q => [q[0] - 18.3, q[1] - 2]), 8.2, L, 0);
  p([[-16, -6], [-15, -7], [13, -7], [13, 3], [-15, 3], [-16, 2]], 9, M); b(-15.4, -6.6, 12.6, -4.6, 9.8, L, 0); b(-12, -3.2, 5, -1.7, 9.7, k, 0); for (const x of [-13, 10]) p(oval(0.9, 0.9, 8).map(q => [q[0] + x, q[1] + 0.8]), 10, L, 0);
  b(12, -6.6, 24.5, 2.6, 7, D); for (let i = 0; i < 4; i++) b(14 + i * 2.6, -7, 15.4 + i * 2.6, 3, 8.6, M, 0.2);
  p([[24, -6], [25, -7], [28, -7], [28, 3], [25, 3], [24, 2]], 9.6, M); tube(K, [[28, -8, 0], [31.4, -8, 0]], 3.1, L, { R: 3, C: 14, mode: 3, ol: 0.5 }); ball(K, [31.4, -8, 0], [0.5, 2.6, 2.6], '#050607', { C: 14, R: 8, ol: 0 });
  b(-14, -9.4, 14, -6.8, 4.2, D); for (let i = 0; i < 6; i++) b(-12 + i * 4.2, -10.1, -10 + i * 4.2, -9, 4.8, M, 0); p([[8.6, -9.4], [9.6, -13], [12, -13], [12, -9.4]], 2.8, D); p([[24.5, -7], [25.3, -11], [27.3, -11], [27.3, -7]], 2.4, D);
});
const X1 = [1, 0, 0], Y1 = [0, 1, 0], O0 = [0, 0, 0], quad = (a, b, c, u) => [0, 1].map(k => (1 - u) * (1 - u) * a[k] + 2 * u * (1 - u) * b[k] + u * u * c[k]);
// COLTEN'S POWER AXE: a wrapped haft, a steel socket with the red gem set through it, and two crescents ground down to a bright edge
const AXE3 = () => mesh('axe3', K => {
  const L = 62; tube(K, [[-15, 0, 0], [L - 7, 0, 0]], 2.4, (u, a) => (Math.floor(u * 30 + a * 2) % 3 ? '#5a2420' : '#8a3a34'), { R: 40, C: 12, round: 1 }); ball(K, [-16, 0, 0], [3.4, 3.8, 3.8], '#8f969c', { C: 12, R: 8, mode: 3 }); tube(K, [[L - 14, 0, 0], [L - 10, 0, 0]], 3.4, '#d8dcdf', { R: 3, C: 12, mode: 3, ol: 0.5 });
  for (const s of [1, -1]) { const at = (u, v) => { const o = quad([L - 16, 21], [L - 2, 27.5], [L + 12, 21], u), i = [lerp(L - 8, L + 4, u), 3], w = Math.pow(v, 1.25); return [lerp(i[0], o[0], w), lerp(i[1], o[1], v)]; }, th = v => 3.1 * (1 - 0.62 * smo(0, 0.55, v)) * (1 - 0.94 * smo(0.72, 1, v)) + 0.06;
    grid(K, 28, 16, (i, r) => { const a = i / 28 * PI2, v = (1 - Math.cos(a)) / 2, u = r / 16, q = at(u, v), e = 1 - 0.85 * Math.pow(Math.abs(u * 2 - 1), 8); return [q[0], q[1] * s, (Math.sin(a) >= 0 ? 1 : -1) * Math.min(1, Math.abs(Math.sin(a)) * 4) * th(v) * e]; }, i => { const v = (1 - Math.cos(i / 28 * PI2)) / 2; return v > 0.76 ? '#eef3f6' : '#a9b1b8'; }, { wrap: true, mode: 3, ol: 0.9 });
    for (const z of [1, -1]) for (let w = 0; w < 2; w++) tube(K, [[L - 8 - w * 2, (9 + w * 4) * s, z * (2.1 - 0.4 * w)], [L - 2, (6.4 + w * 4) * s, z * (2.7 - 0.5 * w)], [L + 4 + w * 2, (9 + w * 4) * s, z * (2.1 - 0.4 * w)]], 0.55, '#6f777e', { R: 8, C: 6, ol: 0 }); }   // (the engraved wings)
  plate(K, [[L - 9, -4], [L - 7.5, -5.2], [L + 3.5, -5.2], [L + 5, -4], [L + 5, 4], [L + 3.5, 5.2], [L - 7.5, 5.2], [L - 9, 4]], O0, X1, Y1, 7.6, '#7c848b', { mode: 3 }); tube(K, [[L + 4, 0, 0], [L + 10.5, 0, 0]], u => 3 - 1.3 * u, '#5e656b', { R: 4, C: 12, round: 1, mode: 3 });
  for (const z of [1, -1]) { plate(K, oval(3.9, 3.9, 16).map(p => [p[0] + L - 2, p[1]]), [0, 0, z * 3.9], X1, Y1, 0.8, '#d8dcdf', { ol: 0, mode: 3 }); ball(K, [L - 2, 0, z * 4.1], [2.8, 2.8, 1.8], '#d0161f', { C: 14, R: 10, mode: 3, ol: 0 }); }
});
// COLTEN'S POWER SWORD: the hilt (wrapped grip, skull, gold wings and an eagle), and the blade - cut short where it's stabbed into the floor
const PSHILT3 = () => mesh('pshilt3', K => {
  tube(K, [[-28, 0, 0], [6, 0, 0]], 2.9, (u, a) => (Math.floor(u * 24 + a * 2) % 3 ? '#3a1816' : '#8a2a24'), { R: 34, C: 12, round: 1 }); const B = '#e2d2a6', E = '#2a2018';
  ball(K, [-31.5, 0, 0], [4.6, 4.4, 4], B, { C: 16, R: 12 }); ball(K, [-28.6, 0, 0], [2.4, 3, 2.8], B, { C: 12, R: 8, ol: 0.5 }); for (const z of [1, -1]) { for (const y of [-1.7, 1.7]) ball(K, [-32, y, z * 3.3], [1.3, 1.15, 0.9], E, { C: 8, R: 6, ol: 0 }); ball(K, [-29.6, 0, z * 3.1], [0.8, 0.5, 0.6], E, { C: 6, R: 5, ol: 0 }); }
  for (const s of [1, -1]) { plate(K, [[2, 3], [3, 13], [4, 23], [10, 26], [9, 19], [14, 22], [12, 15], [16, 16], [11, 6], [9, 3]].map(p => [p[0], p[1] * s]), O0, X1, Y1, 4.2, '#c9a24a', { mode: 3, ol: 0.8 }); for (let w = 0; w < 3; w++) for (const z of [1, -1]) tube(K, [[4 + w * 0.6, (7 + w * 1) * s, z * 2.2], [5.4 + w * 1.6, (20 - w * 4) * s, z * 2.2]], 0.6, '#8a6a24', { R: 3, C: 6, ol: 0, round: 1 }); }
  plate(K, [[-1, -4.4], [11, -4], [15, 0], [11, 4], [-1, 4.4]], O0, X1, Y1, 7, '#e0bd62', { mode: 3 }); for (const z of [1, -1]) { ball(K, [6, 0, z * 3.4], [3.6, 2.6, 1.5], '#f0d488', { C: 12, R: 8, mode: 3, ol: 0.3 }); ball(K, [7, 0, z * 4.6], [1.1, 1.1, 0.7], '#c0141c', { C: 8, R: 6, ol: 0 }); }
});
const PSBLADE3 = cut => mesh('psblade3' + cut, K => { const L = PSWORD.len, E = Math.min(cut, L); grid(K, 24, 24, (i, r) => { const x = lerp(10, E, r / 24), w = x > L - 22 ? 8 * (L - x) / 22 + 0.05 : 8, a = i / 24 * PI2, c = Math.cos(a), k = Math.abs(c), f = 0.34; return [x, c * w, (Math.sin(a) >= 0 ? 1 : -1) * (k > f ? 2.7 * (1 - k) / (1 - f) : 2.7 - 0.9 * (1 - k / f)) * Math.min(1, w / 5)]; }, i => { const k = Math.abs(Math.cos(i / 24 * PI2)); return k > 0.93 ? '#e8fbff' : k > 0.6 ? '#2f78ea' : k > 0.36 ? '#7fc4ff' : '#dcf7ff'; }, { wrap: true, ol: 0.8, mode: 3 }); });   // (a groove down the middle of it)
const jag = (n, at) => { ctx.beginPath(); for (let k = 0; k <= n; k++) { const p = at(k); k ? ctx.lineTo(...p) : ctx.moveTo(...p); } ctx.stroke(); }, arcs = (w, col, a, fn) => { ctx.lineJoin = ctx.lineCap = 'round'; ctx.globalAlpha = 0.45; ctx.strokeStyle = col; ctx.lineWidth = w * 3.2; fn(); ctx.globalAlpha = 1; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = w; fn(); ctx.globalCompositeOperation = 'destination-in'; ctx.globalAlpha = a; ctx.fillStyle = '#000'; ctx.fillRect(-200, -200, 600, 400); };   // (all of it under 0.7: see-through, so it's light and not a solid thing)
function psGlow(st) { const L = PSWORD.len, bl = e => { ctx.beginPath(); ctx.moveTo(10, 8 + e); ctx.lineTo(L - 22, 8 + e); ctx.lineTo(L + e * 1.4, 0); ctx.lineTo(L - 22, -8 - e); ctx.lineTo(10, -8 - e); ctx.closePath(); ctx.fill(); }; if (st > 0) { ctx.globalAlpha = 0.18 + 0.12 * Math.sin(time * 10); ctx.fillStyle = '#bfe9ff'; bl(12 + 6 * st); } ctx.fillStyle = '#3fa8ff'; for (const [e, a] of [[10, 0.12], [7, 0.16], [4, 0.24]]) { ctx.globalAlpha = a + 0.03 * Math.sin(time * 12); bl(e); } ctx.globalAlpha = 1; }
function psArc(s) { const q = Math.floor(time * 14) * 7.3 + s * 31, x0 = 14 + 40 * hash(q); arcs(1, '#4fb0ff', 0.64, () => { jag(9, k => [Math.min(x0 + k * (8 + 5 * hash(q + 2)), PSWORD.len - 14), (hash(q + k * 3.1) - 0.5) * 15]); }); }
// COLTEN'S POWER FIST. sd: which way the back of the hand faces (+1 his right, -1 his left). Four fat fingers rolled over, the thumb clamped across them
const FIST3 = (sd, A) => mesh('fist3' + sd + A.green, K => {
  const G = A.green || '#2e9a3e', L = A.light || '#55c763', D = A.dark || '#1d6b28', k = A.black || '#151515', Y = A.gold || '#c98f4a', S = '#aeb6bd', m = z => z * sd;
  tube(K, [[-16, 0, 0], [-3, 0, 0]], u => 7.6 + 2 * u, k, { R: 6, C: 18, ref: [0, 0, 1], flat: 1.05 }); ball(K, [-16, 0, 0], [0.6, 7.4, 7.6], '#22262b', { C: 18, R: 6, ol: 0.5 }); for (const x of [-13.5, -10.3, -7.1]) tube(K, u => [x, Math.cos(u * PI2) * 9, Math.sin(u * PI2) * 9], 1.15, '#5d646b', { R: 28, C: 6, ref: X1, mode: 3, ol: 0.4 });
  plate(K, [[-5, -11], [-3, -13.4], [8, -14.2], [11, -12], [11, 12], [8, 14.2], [-3, 13.4], [-5, 11]], [0, 0, 0], X1, Y1, 15, G); plate(K, [[-3, -10.6], [6.5, -11.4], [8, -9], [8, 9], [6.5, 11.4], [-3, 10.6]], [0, 0, m(7.9)], X1, Y1, 3, L, { ol: 0.5 });      // the hand, and the plate on its back
  plate(K, oval(3.9, 3.9, 18).map(p => [p[0] + 2, p[1]]), [0, 0, m(9.8)], X1, Y1, 1.6, Y, { mode: 3, ol: 0.5 }); ball(K, [2, 0, m(10.4)], [2.3, 2.3, 1.4], '#f0c078', { C: 12, R: 8, mode: 3, ol: 0 });                                                              // the bronze boss
  for (const y of [-8.6, 8.6]) ball(K, [-0.5, y, m(9.4)], [1, 1, 0.8], S, { C: 8, R: 6, mode: 3, ol: 0 });
  for (let i = 0; i < 4; i++) { const y = -10.4 + i * 6.95, c = i % 2 ? D : G, h = 2.95, P = (x0, z0, x1, z1, t, col, o) => { const v = nrm([x1 - x0, 0, m(z1 - z0)]), n = Math.hypot(x1 - x0, z1 - z0); plate(K, [[0, -h], [n, -h], [n, h], [0, h]], [x0, y, m(z0)], v, Y1, t, col, o); };
    P(8, 3.6, 18.2, 3, 8, c, { ol: 0.7 }); ball(K, [17.6, y, m(2.8)], [3.4, 3.1, 4.4], S, { C: 12, R: 8, mode: 3, ol: 0.7 }); P(17.6, 2, 17, -6, 6.6, c, { ol: 0.7 }); P(17.6, -6.4, 7.5, -7.8, 5.4, i % 2 ? G : D, { ol: 0.7 }); }                                         // each finger: out, down over the front, and back into the palm
  for (const y of [3.4, 8.4]) tube(K, [[-3.5, y, m(-8.4)], [6.5, y, m(-8.6)]], 1.2, S, { R: 3, C: 8, mode: 3, ol: 0.4 });                                                                                                                                 // the pistons on the inside
  tube(K, [[-3, -9.5, m(-4)], [2, -15, m(-6.5)], [9.5, -14.6, m(-9.4)]], u => 4.9 - 0.7 * u, G, { R: 10, C: 12, round: 1 }); ball(K, [9.8, -14, m(-9.6)], [3.3, 3.1, 3.1], S, { C: 12, R: 8, mode: 3, ol: 0.6 }); tube(K, [[10.4, -13.2, m(-10)], [15.4, -7.6, m(-11.2)], [15.2, -3.4, m(-11.2)]], u => 3.7 - 0.5 * u, D, { R: 8, C: 12, round: 1 });   // the thumb
});
function fistGlow(hot) { const q = 0.5 + 0.5 * Math.sin(time * 14), R = hot ? hot / (CHARACTERS.COLTEN.look.scale || 1) : 32, g = ctx.createRadialGradient(8, 0, 6, 8, 0, R); g.addColorStop(0, `rgba(127,216,255,${0.48 + 0.18 * q})`); g.addColorStop(1, 'rgba(42,124,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(8, 0, R, 0, PI2); ctx.fill(); if (hot) { ctx.strokeStyle = 'rgba(190,236,255,0.66)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(8, 0, R - 1, 0, PI2); ctx.stroke(); } }
function fistArc(s) { const q = Math.floor(time * 16) * 3.7 + s * 17; arcs(0.75, '#4fb0ff', 0.62, () => { for (let l = 0; l < 2; l++) jag(4, k => [-7 + k * 7.5, (hash(q + k * 2.3 + l * 9) - 0.5) * 34]); }); }
// COLTEN'S GUNS, out of the same parts as the drawings (his fist round the grip): boxes, turned pieces and flat plates
const gunKit = K => { const O = [2, -6, 0]; return { b: (x0, y0, x1, y1, t, c, ol = 0.4, mode = 3) => plate(K, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], O, X1, Y1, t, c, { ol, mode }), p: (pts, t, c, ol = 0.6, z = 0) => plate(K, pts, [2, -6, z], X1, Y1, t, c, { ol, mode: 3 }),
  c: (x0, x1, y, r, c, o = {}) => { tube(K, [[x0 + 2, y - 6, 0], [x1 + 2, y - 6, 0]], r, c, { R: 6, C: 18, mode: 3, ol: 0.6, ...o }); const f = typeof r === 'function' ? r : () => r; for (const [x, u] of [[x0, 0], [x1, 1]]) ball(K, [x + 2, y - 6, 0], [0.4, f(u), f(u)], typeof c === 'function' ? c(u, 0) : c, { C: 18, R: 6, ol: 0.3 }); }, dot: (x, y, z, r, c, o = {}) => ball(K, [x + 2, y - 6, z], [r, r, r * 0.6], c, { C: 8, R: 6, ol: 0, mode: 3, ...o }) }; };
const FLAMER3 = () => mesh('flamer3', K => { const { b, p, c, dot } = gunKit(K), k = '#15171a', D = '#3e444b', M = '#6b727b', L = '#a3aab3';
  tube(K, [[-13, -15, 0], [-20, -15, 0], [-20, -7, 0], [-13, -7, 0]], 1.5, D, { R: 18, C: 8, mode: 3, line: 1 }); p([[-3, 2], [3, 2], [0, 12], [-3, 14], [-8, 12]], 5, '#1c1c1c');
  p([[-16, -8], [-15, -9], [11, -9], [11, 3], [-15, 3], [-16, 2]], 10, M); b(-15, -9.6, 10.6, -7.4, 8, L, 0.3); b(-12, -6, -2, 0, 11.4, D, 0.3); for (const z of [5.9, -5.9]) for (const [x, y] of [[-11, -5], [-3, -5], [-11, -1], [-3, -1]]) dot(x, y, z, 1, L); for (const z of [5.1, -5.1]) dot(5, -4, z, 1.6, L);
  p([[2, -9], [3, -13], [7, -13], [8, -9]], 3.4, D); c(4, 26, 5.4, 1.4, D); for (let x = 8; x < 25; x += 4) c(x, x + 1.4, 5.4, 2, k, { ol: 0 });
  tube(K, [[9.5, 1.4, 0], [9.5, 14, 0]], 5.4, u => (u > 0.42 && u < 0.62 ? '#c4552c' : M), { R: 12, C: 20, mode: 3 }); ball(K, [9.5, 1.4, 0], [5.4, 1.8, 5.4], L, { C: 20, R: 8, mode: 3, ol: 0.6 }); ball(K, [9.5, 14, 0], [5.4, 2, 5.4], M, { C: 20, R: 8, mode: 3, ol: 0.6 }); tube(K, [[9.5, -4, 0], [9.5, 1, 0]], 1.3, D, { R: 2, C: 8 });   // the fuel canister
  c(11, 38, -2, 2.4, D); c(12, 29, -2, 5.2, M); for (const x of [12.6, 28.4]) c(x - 0.8, x + 0.8, -2, 5.8, L, { ol: 0.4 }); for (let i = 0; i < 4; i++) for (let a = 0; a < 8; a++) { const g = a / 8 * PI2 + i * 0.39; ball(K, [16.6 + i * 3.5 + 0.5, -8 + Math.sin(g) * 5.1, Math.cos(g) * 5.1], [1.05, 1.05, 1.05], k, { C: 7, R: 5, ol: 0 }); }   // the heat shroud and its holes
  c(36.5, 42, -2, u => 2.4 + 2.6 * u, M); ball(K, [44.2, -8, 0], [0.6, 3.9, 3.9], '#0b0b0b', { C: 16, R: 6, ol: 0 }); c(24, 40, 4.5, 1.2, D); c(38.8, 42, 4.5, 1.9, L);
});
function flamerFire(fl) { const q = 1 + Math.sin(time * 40) * 0.25; ctx.fillStyle = 'rgba(90,170,255,0.9)'; ctx.beginPath(); ctx.arc(45.8, -1.5, 2.2 * q, 0, PI2); ctx.fill(); ctx.fillStyle = 'rgba(255,190,80,0.9)'; ctx.beginPath(); ctx.arc(47.4, -1.5, 1.2 * q, 0, PI2); ctx.fill(); if (fl) { ctx.fillStyle = 'rgba(255,170,40,0.95)'; ctx.beginPath(); ctx.arc(46.5, -8, 5, 0, PI2); ctx.fill(); ctx.fillStyle = '#fff8d0'; ctx.beginPath(); ctx.arc(46.5, -8, 2.4, 0, PI2); ctx.fill(); } }
const PLASMA3 = () => mesh('plasma3', K => { const { b, p, c, dot } = gunKit(K), k = '#141414', R = '#b3352b', G = '#8f9189', D = '#5d5f58', Y = '#d8a838';
  p([[-3, 2], [3, 2], [0, 12], [-3, 14], [-8, 12]], 5, '#4a4c47'); p([[-16, -8.5], [-14.5, -10], [12, -10], [16, -6], [16, 4], [-14.5, 4], [-16, 2.5]], 9, R); b(-14.6, -10.7, 11.4, -8.4, 7, '#d65a4e', 0.3); b(-14, 0, -6, 3, 10.2, G, 0.3); ball(K, [-12, -17.4, 0], [3, 3, 3], R, { C: 12, R: 8, mode: 3 });
  for (const x of [-8, 11.6]) c(x, x + 1.6, -12.4, 4.6, D); for (const z of [4.8, -4.8]) p([[6, -1], [1, -5], [4, -4], [5.4, -2.6], [6, -4.2], [6.6, -2.6], [8, -4], [11, -5], [8, 0], [6, 1.6]], 1, Y, 0.3, z); for (const z of [4.6, -4.6]) for (const [x, y] of [[-13, -7], [13, 1]]) dot(x, y, z, 1, G);
  c(14, 34, -2.4, u => (u < 0.12 ? 6 + 16 * u : u < 0.6 ? 8 : 8 - 14 * Math.pow(u - 0.6, 1.25)), u => (u > 0.93 ? D : G), { R: 20, C: 22 }); for (const x of [15.6, 27.4]) c(x, x + 1.2, -2.4, 8.4, '#b8bab2', { ol: 0.4 }); for (let a = 0; a < 8; a++) { const g = a / 8 * PI2 + 0.39, q = [Math.sin(g) * 8, Math.cos(g) * 8]; tube(K, [[19.6, -8.4 + q[0], q[1]], [28, -8.4 + q[0], q[1]]], 0.95, '#2b2d29', { R: 3, C: 6, round: 1, ol: 0 }); }   // the muzzle bulb, its slots all the way round
  ball(K, [36.2, -8.4, 0], [0.5, 2.6, 2.6], k, { C: 14, R: 6, ol: 0 });
});
const PLCOIL3 = q => mesh('plcoil3' + q, K => { const mixc = (a, b, t) => { const A = d3Col(a), B = d3Col(b); return '#' + A.map((v, i) => Math.round(clamp(lerp(v, B[i], t), 0, 1) * 255).toString(16).padStart(2, '0')).join(''); }, core = q < 0 ? mixc('#e06a4a', '#ffe0c0', -q / 4) : mixc('#6ec3ea', '#f2fdff', q / 4), ring = q < 0 ? mixc('#8a2a1a', '#ff5a3a', -q / 4) : mixc('#3d8fb8', '#8fdcff', q / 4);
  tube(K, [[-5, -18.4, 0], [13, -18.4, 0]], 2.9, core, { R: 4, C: 14, mode: 1, ol: 0.5 }); for (let i = 0; i < 7; i++) tube(K, u => [-3.6 + i * 2.6, -18.4 + Math.sin(u * PI2) * 3.5, Math.cos(u * PI2) * 3.5], 0.85, ring, { R: 18, C: 6, ref: X1, ol: 0.3, mode: q ? 1 : 3 }); });   // the cooling coils: blue, whiter as it charges - red when it overheats
function plasmaGlow(ch, hot, fl) { const w = Math.max(ch, hot), r = (3 + 7 * w + (fl ? 3 : 0)) * 2 * (hot ? 1 + Math.sin(time * 50) * 0.25 : 1), g = ctx.createRadialGradient(38, -8, 0, 38, -8, r); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.95)'); g.addColorStop(0.45, hot ? 'rgba(255,106,74,0.66)' : 'rgba(150,226,255,0.66)'); g.addColorStop(1, hot ? 'rgba(255,40,20,0)' : 'rgba(42,140,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(38, -8, r, 0, PI2); ctx.fill(); }
const SNIPER3 = () => mesh('sniper3', K => { const { b, p, c, dot } = gunKit(K), k = '#0b0d11', D = '#22252a', M = '#30343a', L = '#4a4f57', S = '#16181c';
  b(-36, -7, -33, 6, 6.4, D); b(-34, -7, -23.6, -4, 5, D); p([[-34, 3], [-24, 1.6], [-24, 4], [-34, 6]], 5, D); b(-36.8, -7.6, -35.4, 6.8, 7, k, 0.3); b(-24.4, -7, -18, 4, 6, D); p([[-3, 2], [3, 2], [0, 12], [-3, 14], [-8, 12]], 5, D); b(5, 2, 12, 13, 5.4, D); for (const y of [5.4, 8.6, 11.6]) b(4.6, y, 12.4, y + 1, 6.2, L, 0);
  p([[-18, -7], [-17, -8], [34, -8], [34, 4], [-17, 4], [-18, 3]], 8.6, M); b(-17, -8.5, 33.6, -5.6, 7, L, 0.3); for (const [x0, x1] of [[8, 18], [20, 30]]) p([...oval(1.9, 1.9, 12).map(q => [q[0] + (q[0] < 0 ? x0 : x1), q[1] - 1])], 9.6, k, 0); for (const z of [4.4, -4.4]) for (const x of [-15, -4, 3]) dot(x, -1, z, 0.9, L);
  b(-14, -10.6, 32, -8, 4.4, D); for (let i = 0; i < 9; i++) b(-13 + i * 5, -11.3, -10.6 + i * 5, -10.2, 5, L, 0); for (const x of [-2, 16]) { b(x, -13, x + 4, -10, 4.4, D); c(x, x + 4, -15.5, 3.5, D); }
  c(-10, 22, -15.5, 2.6, S); c(21, 29, -15.5, u => 2.7 + 2.7 * Math.min(1, u * 1.6), S); ball(K, [31.2, -21.5, 0], [0.9, 4.5, 4.5], '#78c8ff', { C: 16, R: 8, mode: 3, ol: 0 }); c(-14.5, -9, -15.5, u => 3.4 - 0.7 * u, S); ball(K, [-12.6, -21.5, 0], [0.5, 2.6, 2.6], '#3a5a70', { C: 12, R: 6, ol: 0 }); c(4, 8, -15.5, 3.2, L, { ol: 0.3 }); tube(K, [[8, -23, 0], [8, -26, 0]], 1.7, D, { R: 2, C: 10, round: 1 });   // the scope, with its glass and dials
  b(33, -6, 46, 2, 7.4, D); for (let i = 0; i < 4; i++) b(35 + i * 2.8, -6.5, 36.4 + i * 2.8, 2.5, 8, k, 0); c(44, 62, -2, 1.9, M); c(60, 84, -2, 3.7, '#1b1d21'); for (const x of [61, 71, 82.4]) c(x, x + 1.4, -2, 4.1, M, { ol: 0.3 }); for (const z of [3.5, -3.5]) p(oval(3, 1, 12).map(q => [q[0] + 77.4, q[1] - 2]), 1, k, 0, z); ball(K, [86.6, -8, 0], [0.5, 1.8, 1.8], '#000000', { C: 12, R: 6, ol: 0 });   // the barrel, and the fat suppressor
  for (const s of [-1, 1]) tube(K, [[42, -5, s * 3], [22, -3.6, s * 5]], 1, D, { R: 4, C: 8, round: 1, ol: 0.5 });   // (its bipod, folded back)
});
const KUNAI3 = () => mesh('kunai', K => {
  const P = [[3, 0, 0], [9, -5, 0], [9, 0, 1.9], [9, 5, 0], [9, 0, -1.9], [28, 0, 0]], q = (a, b, c, col) => { const n = nrm(crs(sub(b, a), sub(c, a))), m = mul(add(add(a, b), c), 1 / 3), s = dot(n, sub(m, [12, 0, 0])) < 0 ? -1 : 1; const k = K.nv; grid(K, 1, 1, (i, r) => i ? c : r ? b : a, col, { ctr: [12, 0, 0], solid: 1, ol: 0.8 }); };
  for (let k = 0; k < 4; k++) { const a = P[1 + k], b = P[1 + (k + 1) % 4]; q(P[5], a, b, k === 0 || k === 3 ? '#8a97aa' : '#4a5566'); q(P[0], a, b, k === 0 || k === 3 ? '#6f7b8e' : '#3a4352'); }
  tube(K, [[-9, 0, 0], [4, 0, 0]], 2.1, u => Math.floor(u * 12) % 2 ? '#f2efe6' : '#d5cfbf', { R: 24, round: 1 }); tube(K, u => [-12.5 + Math.cos(u * PI2) * 3.4, Math.sin(u * PI2) * 3.4, 0], 1.1, '#3a4352', { R: 18, C: 6, ref: Z });
});
R3.kunai = KUNAI3;                                                                                // (74 draws the thrown ones with it)
const JRBLADE3 = () => mesh('jrblade', K => {
  grid(K, 16, 10, (i, r) => { const u = r / 10, x = lerp(8, 70, u), a = i / 16 * PI2, w = u > 0.88 ? lerp(3.2, 0.1, (u - 0.88) / 0.12) : 3.2; return [x, Math.cos(a) * w, Math.sin(a) * 1.1]; }, i => { const k = Math.abs(Math.sin(i / 16 * PI2)); return k > 0.9 ? '#ffffff' : '#ccd5e0'; }, { wrap: true, ol: 0.8 });
  tube(K, [[-11, 0, 0], [5, 0, 0]], 2.5, u => Math.floor(u * 9) % 2 ? '#7a2d24' : '#5e2019', { R: 18, round: 1 }); tube(K, [[6, -8.5, 0], [6, 8.5, 0]], 2.1, '#9aa6b4', { R: 2, round: 1, mode: 3 }); ball(K, [-12.5, 0, 0], [3, 3.3, 3], '#9aa6b4', { C: 10, R: 6, mode: 3 });
});

// ---------------- SHARED BITS OF BODY ----------------
const shoe = (g, L, col, so, r = 3.6, len = 7.5, k = 0.92) => { const H = add(L.P(k), L.sole, 0.6); g.cap(add(H, L.toe, -1.5), add(H, L.toe, len), r, r * 0.94, col); g.cap(add(add(H, L.toe, -2), L.sole, r * 0.78), add(add(H, L.toe, len + 1.5), L.sole, r * 0.72), r, r * 0.96, so, L.sole, 0.35, 0.6); };
const arm = (g, J, c, cf, r = 4.5, hc = c, hr = 4.4) => { g.cap(J.root, J.el, r, r * 0.88, c); g.cap(J.el, J.hand, r * 0.88, r * 0.78, cf); g.cap(J.hand, J.hand, hr, hr, hc); };
const neck = (g, c, r = 3.8) => g.cap(add(g.chest, g.up, 1), add(g.head, g.up, -8), r, r, c);
const torso = (g, c, a = 6, b = 7, w = 1.36) => { g.cap(g.hip, add(g.hip, g.up, 6), a, a * 0.95, c, Z, 1.25); g.cap(add(g.hip, g.up, 7), add(g.chest, g.up, -2), a * 0.95, b, c, Z, w); };
const belt = (g, y, r, col, fl = 0.32) => { const B = add(g.hip, g.up, y); g.cap(B, B, r, r, col, g.up, fl, 0.5); return B; };
const curve = (...p) => p;
// muscles: a chest you could park a car on. Each lump is its own shape, so they catch the light like the real thing
function beef(g, c, dark, W) {
  const { hip, chest, up, fw, cap } = g, at = (u, f, z) => add(add(add(hip, up, u), fw, f), Z, z);
  cap(hip, at(5, 0, 0), 7.2, 6.8, c, Z, 1.25); cap(at(6, 0, 0), at(14, 0.5, 0), 6.8, 8.2, c, Z, 1.35);
  for (const s of [-1, 1]) { cap(at(9, -1.5, s * 5.5), at(20, -2, s * (W - 7.5)), 5.2, 7.2, c); cap(at(18.5, 4.2, s * 4.6), at(19.5, 3.2, s * (W - 9.5)), 6.1, 5.4, c, fw, 0.78, 0); cap(at(24, -1, s * (W - 7)), at(31, -1, s * 3.5), 5.4, 4.4, c); }   // lats, pecs, traps
  cap(at(12.2, 7.9, -1), at(12.2, 7.9, 1), 0.7, 0.7, dark, null, 1, 0); for (const s of [-1, 1]) for (const [u, w] of [[4.5, 2.1], [8, 2.4], [11.4, 2.6]]) cap(at(u, 6.2, s * 2.6), at(u, 6.2, s * 2.9), w, w, c, up, 0.75, 0);   // the six-pack
  cap(at(15.6, 9.5, 0), at(21, 8.6, 0), 0.55, 0.55, dark, null, 1, 0); for (const s of [-1, 1]) cap(at(14.7, 9.1, s * 1.5), at(15.2, 7.6, s * 8), 0.6, 0.6, dark, null, 1, 0);
}
const bigArm = (g, J, c, r = 6, fist = c) => { g.cap(J.root, J.el, r, r * 0.86, c); const m = mix(J.root, J.el, 0.55), f = nrm(sub(J.el, J.root)); g.cap(add(m, [f[1], -f[0], 0], 1.4), add(m, [f[1], -f[0], 0], 1.4), r * 1.12, r * 1.12, c, f, 1.2, 0.8); g.cap(J.el, J.hand, r * 0.95, r * 0.7, c); g.cap(J.hand, J.hand, r * 0.88, r * 0.88, fist); };

// ---------------- HAIR SHAPES ----------------
// JR: curtains - parted in the middle, falling either side of the face to the jaw, longer at the nape
const CURTAINS = () => mesh('curtains', K => { const N = 18, C = 126, R = 22; grid(K, C, R, (i, r) => {
  const az = i / C * PI2, da = Math.min(az, PI2 - az), x = i / C * N, k = Math.floor(x), f = Math.pow(Math.abs(Math.sin((x - k) * Math.PI)), 0.5), h = hash(k * 2.9 + 4), t = r / R, fr = Math.exp(-(da * da) / 0.035);
  let low = da < 0.8 ? lerp(11.6, 3, smo(0.02, 0.8, da)) : da < 1.2 ? lerp(3, -6.5, smo(0.8, 1.1, da)) : da < 1.7 ? lerp(-6.5, -2, smo(1.2, 1.65, da)) : lerp(-2, -10.5, smo(1.7, 2.7, da)); low -= f * (1.5 + h * 1.6) * smo(0.2, 0.5, da);
  const wd = 14.9 + 0.5 * f + 2.1 * Math.exp(-Math.pow((da - 0.95) / 0.35, 2)), hs = Math.max(low + 2, 3.5 - da), a = Math.min(1, t / 0.66); let ho, y; if (t < 0.66) { ho = wd * Math.pow(Math.sin(a * Math.PI / 2), 0.9); y = lerp(hs, 17.2, Math.cos(a * Math.PI / 2)); } else { const u = (t - 0.66) / 0.34; ho = wd - 1.6 * u * u + 0.8 * u * Math.exp(-Math.pow((da - 0.95) / 0.3, 2)); y = lerp(hs, low, u); }
  ho -= 2.4 * fr * smo(0.15, 0.6, t); y -= 1.5 * Math.exp(-(da * da) / 0.02) * (1 - t); return [ho * Math.cos(az) - 0.4, -y, ho * Math.sin(az) * 0.98]; }, '#fff', { wrap: true, ctr: [0, 0, 0], uv: (i, r) => [i / C * N, r / R, 2] }); });
const tinted = (key, M, col) => { const k = key + col; let T = R3.made.get(k); if (T) return T; const c = d3Col(col), V = new Float32Array(M.V); for (let i = 9; i < V.length; i += R3.F) { V[i] *= c[0]; V[i + 1] *= c[1]; V[i + 2] *= c[2]; } T = { V, I: M.I, lo: M.lo, hi: M.hi, gl: null, g: null }; R3.made.set(k, T); return T; };
// a set of spikes: each one [root, tip, width, colour] - out of the scalp first, then bending over to where it's going
const spikes = (K, L, o = {}) => { for (const [r, t, w, col, mid] of L) { const M = mid || add(mul(r, 1.45), sub(t, r), 0.24); tube(K, [r, mix(r, M, 0.7), mix(M, t, 0.35), t], spike(w * 1.55, o.k === undefined ? 0.35 : o.k), typeof col === 'function' ? col : u => shade(col, 0.86 + 0.2 * u), { C: 9, R: 12, uv: (a, u) => [a * 3 + 0.5, u, o.mode === undefined ? 2 : o.mode], ol: 0.9, flat: o.flat || 1 }); } };
const scalp = (K, col, front, back, R0 = 13.1, mode = 2) => grid(K, 48, 14, (i, r) => { const az = i / 48 * PI2, b = (1 - Math.cos(az)) / 2, low = lerp(front, back, b * b * (3 - 2 * b)), e = lerp(Math.PI / 2, Math.asin(clamp(low / R0, -1, 1)), r / 14); return [R0 * Math.cos(e) * Math.cos(az) - 0.4, -R0 * Math.sin(e), R0 * Math.cos(e) * Math.sin(az)]; }, col, { wrap: true, ctr: [0, 0, 0], ol: 0.6, uv: (i, r) => [i / 4, r / 14 * 0.3, mode] });
// LANCE JR, SUPER SAIYAN: Trunks' hair - pale blond, parted in the middle: two thick bangs arch up off his brow and droop down either side of it, and
// behind them the rest flares up and out in two big wings of flame-shaped tips, with a dip between them. Super Saiyan 2: longer and sharper
const mixC = (a, b, t) => { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), c = q => Math.round(lerp((A >> q) & 255, (B >> q) & 255, t)).toString(16).padStart(2, '0'); return '#' + c(16) + c(8) + c(0); };
const JRSSJ = (two, gold0) => mesh('jrssj' + two + gold0, K => {
  const gold = mixC(gold0, '#fffbe6', 0.52), L = two ? 1.17 : 1, dim = mixC(gold, '#c9a24a', 0.3), lite = mixC(gold, '#ffffff', 0.5); scalp(K, gold, 9, -7, 13.1, 0);
  const lock = (r, a, b, t, w, c, o = {}) => { const k = p => o.set ? p : [r[0] + (p[0] - r[0]) * L, r[1] + (p[1] - r[1]) * L, r[2] + (p[2] - r[2]) * (two ? 1.05 : 1)]; tube(K, [r, k(a), k(b), k(t)], o.w || (u => w * (1 - u) * (1 + 1.35 * u) + 0.03), u => mixC(c, lite, clamp(u * 1.2 - 0.5, 0, 0.7)), { C: 14, R: 16, ol: o.ol || 0.7, uv: (q, u) => [0.5, 0.2, 0] }); };
  for (const s of [-1, 1]) {
    ball(K, [-4.2, -14.2, s * 6.2], [11.2, 10, 8.4], gold, { C: 20, R: 12, ol: 0.7 });                                          // (the body of each wing: what the tips grow out of)
    lock([3.5, -11, s * 3.6], [6, -20, s * 5], [5, -29, s * 8.5], [-0.5, -41, s * 11.5], 7.4, gold);                               // THE WINGS: the tall tips either side of the dip...
    lock([1.5, -9, s * 6.5], [5, -16, s * 13], [4, -24, s * 17.5], [-1, -35, s * 19.5], 6.8, gold);
    lock([0, -6.5, s * 8.5], [3, -10, s * 17], [1, -16, s * 22.5], [-3.5, -26.5, s * 25], 5.8, gold);                             // ...fanning out over his ears, each one curling up at the end
    lock([-1.5, -3, s * 9.5], [0, -4.5, s * 17], [-2, -8.5, s * 22], [-6, -16.5, s * 25], 4.6, gold);
    lock([-3, 0.5, s * 9.8], [-3.5, 0.5, s * 15], [-6, -2, s * 18.5], [-10, -7.5, s * 20.5], 3.5, dim);
    lock([-5, -10, s * 4.5], [-8, -20, s * 6.5], [-12, -28, s * 9.5], [-20, -37.5, s * 11], 7.4, gold);                          // the back of each wing
    lock([-8, -7, s * 5], [-16, -13, s * 8], [-22, -18, s * 11], [-29.5, -27.5, s * 12.5], 6.6, gold);
    lock([-9.5, -2.5, s * 5], [-17, -5, s * 7.5], [-23, -8, s * 9.5], [-29, -16, s * 10.5], 5.2, dim);
    lock([-10.4, 2.5, s * 4.2], [-15, 2, s * 5.5], [-19.5, 0.5, s * 6.5], [-24, -5, s * 7], 3.6, dim);
    lock([4.5, -11.5, s * 0.8], [11.5, -24, s * 2.4], [18.5, -16.5, s * 9.8], [14.2, -1.6, s * 10.4], 4, gold, { set: 1, ol: 0.8, w: u => 4 * Math.pow(1 - u, 0.75) * (0.75 + 0.95 * u) + 0.03 });   // THE BANGS: up from the part, over, and down past his brow
  }
  lock([-6, -10, 0], [-11, -18, 0], [-17, -23, 0], [-25, -31, 0], 6.5, dim); lock([12.4, -7.5, 0.6], [15.6, -7.5, 0.8], [16, -4, 2], [14.6, 1.2, 2.8], 0.9, gold, { set: 1, ol: 0.5 });   // (and one thin strand on his forehead)
});
// HUNTER: the same layers of spikes as his flat drawing, fanned out round his whole head
const HMANE = (n, col) => mesh('hmane' + n + col, K => {
  const H = HUNTER_HAIR[n], dark = parseInt(col.slice(1), 16) < 0x404040, tone = (l, k) => hTone(col, H_HAIR_LAYER[l].tone[dark ? 0 : 1] * k), S = []; scalp(K, tone('mid', 1), 7.5, -9);
  const row = (l, B, wk) => H[l].forEach(([th, len, w, bend], i) => { for (const b of B) { const j = (hash(i * 7.3 + b * 11 + n) - 0.5) * 0.3, t = th + j, cb = Math.cos(b), pull = clamp((H.flow || 1) - t, -0.8, 0.8) * 0.7, R = l === 'bangs' ? 11 : 10, ln = len * (l === 'bangs' ? 1 : 0.88 + 0.24 * hash(i * 3.1 + b * 5)) * lerp(1, 0.86, Math.abs(b));
      const dir = (q, s) => [-Math.sin(q) * Math.cos(b * s), -Math.cos(q) * Math.cos(b * s), Math.sin(b * s)], r = mul(dir(t, 1), R), m = add(r, dir(t, 1), ln * 0.45), tp = add(m, dir(t + pull, l === 'back' ? 0.8 : 0.9), ln * 0.6); S.push([r, tp, Math.min(7.5, 10 * Math.sin(w) * 1.5) * wk, shade(tone(l, 1), l === 'back' ? 1.15 : 1), m]); } });
  row('back', [-0.8, 0, 0.8], 1); row('mid', [-0.55, 0.55], 1); row('front', [-0.65, 0, 0.65], 0.9); row('bangs', [-0.6, 0.5], 0.75); spikes(K, S);
});
// ...and at LEGENDARY 3, the great mane (H3_LOCKS, 14-draw-fighters.js): fat leaf-shaped locks, each with a crease down its middle and pale, lit edges
const HMANE3 = col => mesh('hmane3' + col, K => {
  const deep = shade(col, 0.5), lit = mixC(col, '#f4ffa0', 0.72); scalp(K, shade(col, 0.8), 7.5, -9);
  tube(K, [[-5, -4, 0], [-17, 2, 0], [-19, 24, 0], [-15, 48, 0]], u => 11 * Math.pow(1 - u, 0.5) + 0.03, deep, { C: 14, R: 14, ol: 0, uv: () => [0.5, 0.2, 2] });   // (the dark thick of it, so there's never a gap)
  for (const q of H3_LOCKS) { const base = shade(col, 0.76 * q.c); tube(K, q.p, u => q.w * (0.66 + 1.5 * u) * Math.pow(1 - u, 0.98) + 0.03, (u, a) => mixC(mixC(deep, base, smo(0, 0.35, u)), lit, Math.max(0.95 * smo(0.72, 0.98, Math.abs(Math.cos(a * PI2))) * smo(0.25, 0.6, u), 0.8 * smo(0.55, 1, u))), { C: 16, R: 14, flat: 0.55, ref: nrm(q.side), uv: (a, u) => [a * 2 + 0.5, u, 2], ol: 0.9 }); }
});
// SEVON: the flame mane - gold at the root, burning red at the ends
const FMANE = () => mesh('fmane', K => {
  scalp(K, '#f2b326', 7, -9.5, 13.2, 5); const S = [];
  SEVON_MANE.forEach((L, li) => { for (const b of li === 0 ? [-0.75, -0.25, 0.25, 0.75] : li === 1 ? [-0.95, -0.35, 0.35, 0.95] : [-0.7, 0, 0.7]) L.locks.forEach(([a, len, hw, sw], i) => { const j = (hash(i * 5.1 + b * 9 + li) - 0.5) * 0.25, t = a + j, D = (q, s) => [-Math.sin(q) * Math.cos(b * s), -Math.cos(q) * Math.cos(b * s), Math.sin(b * s)], r = mul(D(t, 1), L.r - 1.5), m = add(r, D(t, 1.1), len * 0.42); S.push([r, add(m, D(t + sw * 0.9, 0.95), len * 0.78), 4.6 * hw / 0.5, L.gold, m]); }); });
  for (const [z, x, y, w] of [[-5, 14, -1.5, 2.6], [0.5, 16, -2.5, 2.8], [6, 13.5, -1, 2.6]]) S.push([[8, -10, z * 0.7], [x, y, z * 1.25], w, '#f7c02e', [15, -11, z]]); for (const s of [-1, 1]) S.push([[2, -4, s * 11], [4.5, 15, s * 10.5], 2.7, '#f7c02e', [6, 3, s * 14.5]]); spikes(K, S, { mode: 5, k: 0.6 });
});

// ---------------- HEADGEAR ----------------
const HK = { ink: '#17171b', gold: '#f0c62e', goldD: '#9a7414', strap: '#2b2220', cyan: '#6fe6ff' };   // HAILIE's kit (after Wraith's anniversary suit)
// a sleeve round a bone, from y0 to y1 along it: one clean colour
const sleeve = (K, y0, y1, r0, r1, col, o = {}) => grid(K, 20, 6, (i, r) => { const a = i / 20 * PI2, u = r / 6, q = lerp(r0, r1, u) + (o.puff || 0) * Math.sin(u * Math.PI); return [Math.cos(a) * q, lerp(y0, y1, u), Math.sin(a) * q * (o.w || 1)]; }, col, { wrap: true });
const HOOD = col => mesh('hood' + col, K => {                                                     // loose cloth: a peak over her brow, a soft point hanging off the back, creases, and a thick rolled edge standing clear of the mask
  const T = nrm([-0.95, -0.3, 0]), U = nrm([0.3, -0.95, 0]), C = 72, R = 22, dk = shade(col, 0.72), g2 = (x, w) => Math.exp(-x * x / (w * w));
  const edge = a => { const k = Math.cos(a); return (k > 0 ? lerp(112, 121, k) + 9 * g2(Math.sin(a), 0.3) : lerp(112, 116, -k)) * RAD; }, fold = (a, k) => Math.sin(Math.abs(d3Wrap(a)) * 8 + k * 3.4);
  const pt = (a, k) => { const ph = Math.max(0.0005, edge(a) * k), s = Math.sin(ph), c = Math.cos(ph), up = Math.max(0, Math.cos(a)), q = 14 + 5.5 * g2(ph, 0.5) + 2.3 * smo(0.72, 1, k) + 2.6 * g2(d3Wrap(a), 0.42) * smo(0.55, 1, k) + 0.6 * fold(a, k) * smo(0.2, 0.55, k) * (1 - 0.75 * up); return [(T[0] * c + U[0] * Math.cos(a) * s) * q, (T[1] * c + U[1] * Math.cos(a) * s) * q + 2.2 * g2(ph, 0.5), Math.sin(a) * s * q]; };
  grid(K, C, R, (i, r) => pt(i / C * PI2, r / R), col, { wrap: true, ctr: [0, 0, 0] });
  for (const s of [-1, 1]) for (const [a0, a1, k0, k1] of [[1.0, 1.3, 0.3, 0.8], [1.75, 1.95, 0.22, 0.88], [2.5, 2.45, 0.35, 0.9]]) tube(K, u => mul(pt(s * lerp(a0, a1, u), lerp(k0, k1, u)), 1.005), u => 0.12 + 0.6 * Math.sin(u * Math.PI), dk, { R: 14, C: 6, ol: 0 });   // creases
  tube(K, u => pt(u * PI2 * 0.9999, 1), 1.5, dk, { R: 60, C: 8, ol: 0.7 });                        // the rolled edge
  for (const s of [-1, 1]) { const O = pt(s * 0.52, 0.86), n = nrm(O), A = nrm(crs(n, [1, 0, 0]).map(v => v * -s)), B = crs(A, n).map(v => v * -s), tri3 = k => [[-3.4 * k, 2.2 * k], [3.8 * k, 1.4 * k], [1.4 * k, -3.6 * k]];
    plate(K, tri3(1.05), add(O, n, 0.5), A, B, 1.5, HK.gold, { mode: 3, ol: 0.7 }); plate(K, tri3(0.45), add(O, n, 1), A, B, 1.5, HK.ink, { ol: 0 }); }
});
const MASK = () => mesh('mask', K => {                                                            // a sharp gold faceplate down to a point over black, two slim glowing eyes - no mouth
  dome(K, [1, 0, 0], [0, -1, 0], 40, 10, () => 72 * RAD, () => 12.9, HK.ink, { ol: 0 });
  const on = (az, y, out = 0) => { const q = Math.sqrt(Math.max(1, 13.5 * 13.5 - y * y)) + 1.7 * Math.max(0, 1 - Math.abs(az) / 0.42) * smo(-10, -1, y) * (1 - 0.6 * smo(3, 10, y)) + out; return [Math.cos(az) * q, y, Math.sin(az) * q * 0.97]; };
  grid(K, 28, 14, (i, r) => { const u = i / 14 - 1, k = Math.abs(u); return on(u * 1.02, lerp(-9.6 + 2.2 * k, 10.2 - 7.4 * Math.pow(k, 0.8), r / 14)); }, HK.gold, { ctr: [0, 0, 0], solid: 1, mode: 3, ol: 0.7 });
  for (const s of [-1, 1]) {
    const eye = (a0, a1, y0, y1, o) => [0, 1, 2, 3].map(n => on(s * lerp(a0, a1, n / 3), lerp(y0, y1, n / 3), o));
    tube(K, eye(0.2, 0.74, -1.1, -2.7, -0.3), 1.9, HK.ink, { ol: 0, flat: 0.55, C: 8, R: 10, line: 1, ref: [0, 1, 0], round: 1 }); tube(K, eye(0.27, 0.66, -1.3, -2.45, 0.35), u => 1.05 * (1 - 0.35 * u), HK.cyan, { mode: 1, ol: 0, C: 8, R: 10, line: 1, ref: [0, 1, 0], flat: 0.6, round: 1 });
  }
});
const HSHIN = col => mesh('hshin' + col, K => { sleeve(K, 10, 22.5, 4.8, 4.2, col); sleeve(K, 8.4, 10.4, 5.1, 5.1, HK.ink); });                // the boots, with a black cuff
const HTHIGH = () => mesh('hthigh', K => grid(K, 18, 6, (i, r) => { const a = i / 18 * PI2, u = r / 6, q = lerp(5.9, 4.7, u); return [Math.cos(a) * q, lerp(1, 25, u), Math.sin(a) * q]; }, '#222228', { wrap: true, mode: 3 }));   // (shiny black leather)
const HKNEE = col => mesh('hknee' + col, K => { for (const [a0, y0, y1, q, c] of [[1.1, -4.4, 4.8, 5.6, col], [0.8, -3.1, 3.5, 6.3, '#26262b']]) grid(K, 12, 6, (i, r) => { const a = lerp(-a0, a0, i / 12), v = r / 6 * 2 - 1, R0 = q + 0.7 * (1 - v * v); return [Math.cos(a) * R0, lerp(y0, y1, r / 6), Math.sin(a) * R0]; }, c, { ctr: [0, 0, 0], solid: 1, ol: 0.7 }); });
const HPOUCH = (col, s) => mesh('hpouch' + col + s, K => { for (const x of [-3, 2.9]) { const at = (y0, y1, w, t, c) => plate(K, [[x - w, y0], [x + w, y0], [x + w, y1], [x - w, y1]], [0, 0, s * 6.6], [1, 0, 0], [0, 1, 0], t, c); at(-3.6, 5.6, 2.5, 3.4, '#26262b'); at(-4.2, -0.6, 2.75, 4.2, col); } });   // (two on the outside of each thigh, with coloured flaps)
const HARMUP = () => mesh('harmup', K => { sleeve(K, 4.5, 13, 4.8, 4.4, HK.gold); sleeve(K, 3.4, 5, 5.1, 5.1, HK.ink); });     // (gold sleeves)
const HARMLO = col => mesh('harmlo' + col, K => { sleeve(K, 0.5, 11, 4.5, 4.1, HK.ink); sleeve(K, 10.2, 12.4, 4.5, 4.5, col); });  // (black gauntlets, the glove's cuff)
const HCHEST = col => mesh('hchest' + col, K => sleeve(K, -5.5, -20.5, 5.6, 6.7, col, { w: 1.3 }));
const HCOWL = col => mesh('hcowl' + col, K => {                                                   // the hood's cloth, draped in folds over her shoulders and down to a point on her chest
  const dk = shade(col, 0.72), f = (a, u) => Math.sin(Math.abs(d3Wrap(a)) * 5 + u * 4);
  const at = (a, u) => { const k = Math.cos(a), q = lerp(6.4, 9.6, Math.sqrt(u)) + 0.6 * f(a, u) * u; return [k * q, lerp(-8, 3.6 + 5 * Math.pow(Math.max(0, k), 3) + 1.5 * Math.max(0, -k), u), Math.sin(a) * q * 1.3]; };
  grid(K, 48, 10, (i, r) => at(i / 48 * PI2, r / 10), col, { wrap: true }); tube(K, u => at(u * PI2 * 0.9999, 1), 0.7, dk, { R: 48, C: 6, ol: 0.5 });
  for (const a of [-2.5, -1.2, -0.45, 0.45, 1.2, 2.5]) tube(K, u => { const p = at(a * lerp(1.12, 0.92, u), lerp(0.4, 0.92, u)); return [p[0] * 1.01, p[1], p[2] * 1.01]; }, u => 0.12 + 0.5 * Math.sin(u * Math.PI), dk, { R: 8, C: 6, ol: 0 });
});
const HBELT = col => mesh('hbelt' + col, K => {                                                   // the big gold buckle, the white lettering, and the little device with its light at the back
  plate(K, [[-3.6, -2.6], [3.6, -2.6], [3.6, 2.6], [-3.6, 2.6]], [8.3, 0, 0], Z, [0, 1, 0], 1.7, HK.gold, { mode: 3 }); plate(K, [[-1.7, -1], [1.7, -1], [1.7, 1], [-1.7, 1]], [9.2, 0, 0], Z, [0, 1, 0], 0.6, HK.goldD, { ol: 0 });
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const a = s * (0.74 + i * 0.25), n = [Math.cos(a), 0, Math.sin(a)], t = [-n[2], 0, n[0]], bit = (x, y, w, h) => plate(K, [[x - w, y - h], [x + w, y - h], [x + w, y + h], [x - w, y + h]], mul(n, 7.95), t, [0, 1, 0], 0.7, '#f4f0ea', { ol: 0 }); bit(0, i % 2 ? -0.75 : 0.05, 0.62, 0.2); bit(i % 2 ? 0.2 : -0.3, 0, 0.2, 0.95); }
  boxy(K, -8.6, -5.6, -5.4, 0.4, 6.4, '#26262b'); tube(K, [[-8.8, -4, -2], [-8.8, -4, 2]], 0.7, HK.cyan, { mode: 1, ol: 0, R: 3 });
});
const HELM = (g, d2, lt, k) => mesh('helm' + g + lt, K => {                                        // an ASTARTES helm: a round dome, a black faceplate, two red lenses and the grille
  ball(K, [-0.4, -1, 0], [14.6, 14.8, 14.2], g, { C: 26, R: 16 }); tube(K, u => { const a = lerp(-0.5, 2.4, u); return [-0.4 + Math.cos(a) * 15, -1 - Math.sin(a) * 15.1, 0]; }, 1.5, lt, { R: 18, round: 1, ol: 0.4 });
  dome(K, [1, 0.28, 0].map((v, i, a) => v / Math.hypot(...a)), [0.27, -0.963, 0], 40, 10, a => (Math.cos(a) > 0 ? 46 : 62) * RAD, (a, q) => 15.2 + 2.3 * (1 - q) * Math.exp(-Math.pow(Math.sin(a) * q, 2) * 6), k, { ol: 0.6 });
  for (const s of [-1, 1]) { ball(K, [13.4, -2.6, s * 6.4], [2.4, 2.2, 3.3], '#ff3a2a', { C: 12, R: 8, mode: 1, ol: 0 }); ball(K, [14.8, -3.4, s * 5.6], [1.1, 0.8, 1], '#ffb0a4', { C: 8, R: 6, mode: 1, ol: 0 }); for (let i = 0; i < 3; i++) tube(K, [[17.3 - i * 0.8, 5 + i * 2.4, s * 1.2], [14 - i * 1.1, 5.2 + i * 2.4, s * (6.4 - i)]], 0.6, '#77777c', { R: 2, ol: 0, line: 1 }); }
});
const RHELM = (C, W) => mesh('rhelm' + C + W, K => {                                              // a RANGER's helmet
  const Cd = shade(C, 0.7), SIL = '#c8ccd4'; ball(K, [0, 0, 0], [13.9, 13.9, 13.4], C, { C: 28, R: 18, mode: 3 }); const vis = (R0, k, col, m, ol) => grid(K, 36, 8, (i, r) => { const u = i / 36 * 2 - 1, az = u * 1.16 * k, v = r / 8, dip = Math.abs(u) < 0.32 ? -1.6 + 5 * Math.abs(u) : 1.9 - 3.6 * (Math.abs(u) - 0.32), y = lerp(-7.4 * k, dip * k + (k < 1 ? -0.7 : 0.5), v), q = Math.sqrt(Math.max(1, R0 * R0 - y * y)); return [Math.cos(az) * q, y, Math.sin(az) * q * 0.97]; }, col, { ctr: [0, 0, 0], solid: 1, ol, mode: m });
  vis(14.35, 1.05, SIL, 3, 0); vis(14.7, 0.94, '#0d0d10', 3, 0); tube(K, u => { const a = lerp(0.75, 2.5, u); return [Math.cos(a) * 14.6, -Math.sin(a) * 14.6, 0]; }, u => 2.6, Cd, { R: 16, round: 1, ol: 0.6 }); tube(K, u => { const a = lerp(0.72, 2.4, u); return [Math.cos(a) * 16, -Math.sin(a) * 16, 0]; }, 1.4, W, { R: 16, round: 1, ol: 0.2 });
  for (const s of [-1, 1]) { ball(K, [-2.5, 1, s * 13], [3.7, 3.7, 1.8], SIL, { C: 14, R: 8, mode: 3, ol: 0.5 }); ball(K, [-2.5, 1, s * 14.2], [1.8, 1.8, 1.2], Cd, { C: 10, R: 6, ol: 0 }); }
  grid(K, 14, 5, (i, r) => { const az = (i / 14 * 2 - 1) * 0.58, y = lerp(4.6, 10.2, r / 5), q = lerp(14.6, 11.6, r / 5); return [Math.cos(az) * q, y, Math.sin(az) * q * lerp(1, 0.8, r / 5)]; }, (i, r) => r % 2 ? '#7a808c' : SIL, { ctr: [0, 0, 0], solid: 1, ol: 0.4, mode: 0 });
});
const SKULL = c => mesh('skull' + c, K => {
  const dk = '#1a1511', lo = shade(c, 0.78); ball(K, [-2, -3, 0], [13.2, 12.2, 11], c, { C: 24, R: 16 }); ball(K, [5.5, 3.2, 0], [7.4, 7.6, 7.2], c, { C: 18, R: 12 }); ball(K, [4.5, 10.2, 0], [7.6, 3.6, 5.8], c, { C: 18, R: 10 });
  for (const s of [-1, 1]) { ball(K, [9.4, -2, s * 5], [3, 4.4, 4], dk, { C: 14, R: 10, ol: 0 }); tube(K, [[11.4, -6.6, s * 1], [11.8, -7.6, s * 5], [8.6, -5.4, s * 9.4]], 1.7, c, { R: 6, line: 1, round: 1, ol: 0.3 }); tube(K, [[10.6, 3, s * 5.4], [6, 3.2, s * 8.6], [-1, 3.4, s * 10]], 1.5, lo, { R: 6, line: 1, round: 1, ol: 0.2 }); }
  ball(K, [12.6, 2.6, 0], [1.4, 2.1, 1.7], dk, { C: 10, R: 8, ol: 0 }); for (let i = -3; i <= 3; i++) { const a = i * 0.27; ball(K, [5 + Math.cos(a) * 7.6, 7, Math.sin(a) * 6.6], [1.1, 1.5, 0.85], '#f6f2e6', { C: 8, R: 6, ol: 0 }); } tube(K, u => { const a = lerp(-1.05, 1.05, u); return [5 + Math.cos(a) * 7.5, 8.7, Math.sin(a) * 6.5]; }, 0.6, dk, { R: 10, ol: 0 });
});
const TRICORNE = H => mesh('hat' + H.main + H.emblem, K => {                                      // three turned-up sides: a point at the front, a skull and crossbones on both sides you can see
  const cor = a => { const k = ((a / (PI2 / 3)) % 1 + 1) % 1; return Math.pow(Math.abs(k * 2 - 1), 1.7); }, edge = a => { const c = cor(a), r = lerp(13.6, 25, c); return [Math.cos(a) * r, lerp(-25.5, -15.5, c), Math.sin(a) * r * 0.96]; };
  grid(K, 36, 10, (i, r) => { const a = i / 36 * PI2, b = r / 10 * Math.PI / 2; return [Math.sin(b) * Math.cos(a) * 12.6 - 0.5, -8 - Math.cos(b) * 20, Math.sin(b) * Math.sin(a) * 12.2]; }, H.main, { wrap: true, ctr: [0, -8, 0] });
  grid(K, 72, 8, (i, r) => { const a = i / 72 * PI2, u = r / 8, e = edge(a), b = [Math.cos(a) * 12.2, -6.5, Math.sin(a) * 11.8], m = add(mix(b, e, 0.5), [Math.cos(a), 0, Math.sin(a)], 2.2 + 3.4 * cor(a)); return mix(mix(b, m, u), mix(m, e, u), u); }, H.fold, { wrap: true, ctr: [0, -14, 0] });
  tube(K, u => edge(u * PI2 * 0.9999), 1.15, H.pipe, { R: 72, C: 7, ol: 0.5 });
  for (const s of [-1, 1]) { const a = s * Math.PI / 3, n = [Math.cos(a), -0.1, Math.sin(a)], X = [-Math.sin(a) * s, 0, Math.cos(a) * s], O = add([n[0] * 17.4, -17.6, n[2] * 16.7], n, 0.3), P = (x, y, k = 0) => add(add(add(O, X, x), [0, 1, 0], y), n, k);
    for (const q of [-1, 1]) { tube(K, [P(-6.8 * q, 4.8), P(6.8 * q, -3.6)], 1.35, H.emblem, { R: 3, ol: 0, line: 1 }); for (const [x, y] of [[-6.8 * q, 4.8], [6.8 * q, -3.6]]) for (const v of [-1.2, 1.2]) ball(K, P(x + v * 0.4, y + v), [1.7, 1.7, 1.7], H.emblem, { C: 8, R: 6, ol: 0 }); }
    ball(K, P(0, -1, 0.6), [4.6, 4.5, 4.6], H.emblem, { C: 14, R: 10, ol: 0 }); ball(K, P(0, 3, 0.8), [2.9, 2.4, 2.9], H.emblem, { C: 10, R: 8, ol: 0 }); for (const v of [-1.9, 1.9]) ball(K, P(v, -0.9, 4.2), [1.35, 1.5, 1.35], H.main, { C: 8, R: 6, ol: 0, mode: 1 }); ball(K, P(0, 1.3, 4.6), [0.7, 0.8, 0.7], H.main, { C: 6, R: 5, ol: 0, mode: 1 }); }
});
const RONINHAIR = C => mesh('ronin' + C.hair + C.hairD, K => {                                    // combed hard back, up into a high tail
  const T = nrm([-0.86, -0.7, 0]), U = nrm([0.7, -0.86, 0].map((v, i) => i === 1 ? -0.86 : v)), q = nrm(add(U, T, -dot(U, T)));
  dome(K, T, q, 72, 20, a => { const k = Math.cos(a); return (k > 0 ? lerp(96, 103, k) : lerp(96, 62, Math.pow(-k, 0.6))) * RAD - 0.09 * Math.abs(Math.sin(a * 9)) * smo(-0.2, 0.3, Math.abs(Math.sin(a))); }, (a, k, ph) => 13.3 + 1.3 * Math.sin(Math.PI * Math.min(1, k * 1.05)) * Math.max(0.2, Math.cos(a)) + 1.6 * Math.exp(-ph * ph * 14), C.hair, { uv: (i, r) => [i / 72 * 18, r / 20, 2] });
});
const COMBED = col => mesh('combed' + col, K => {                                                 // THE OLD MAN: straight back, up into the knot
  dome(K, nrm([-0.12, -1, 0]), nrm([1, -0.12, 0]), 72, 18, a => { const k = Math.cos(a); return (k > 0 ? lerp(92, 62, Math.pow(k, 0.7)) : lerp(92, 128, Math.pow(-k, 0.8))) * RAD; }, (a, k) => 12.9 + 0.7 * Math.sin(Math.PI * k), col, { uv: (i, r) => [i / 72 * 20, r / 18, 2] });
  ball(K, [-1, -14.6, 0], [5.8, 3.6, 5.8], col, { C: 16, R: 8, uv: (i, r) => [i / 2, 0.8, 2] }); ball(K, [-1, -19, 0], [4.6, 4.9, 4.6], col, { C: 16, R: 10, uv: (i, r) => [i / 2, r / 10, 2] }); tube(K, [[-14, -15.4, -1.5], [12, -20.2, 1.5]], 1.1, '#8a5a2b', { R: 3, line: 1, round: 1, ol: 0.6 }); tube(K, [[12, -20.2, 1.5], [16.5, -21, 1.8]], u => 1.6 * (1 - u) + 0.05, '#8a5a2b', { R: 4, line: 1, ol: 0.5 });
});
const FORETOP = col => mesh('foretop' + col, K => {                                                // a BUZZ CUT: clipped right down to the skull, with a row of short spikes stood up along his hairline
  const dk = shade(col, 0.7), T = nrm([-0.35, -1, 0]), U = nrm([1, -0.35, 0]);
  dome(K, T, U, 48, 16, a => { const k = Math.cos(a); return (k > 0 ? lerp(103, 70, Math.pow(k, 0.55)) : lerp(103, 122, Math.pow(-k, 0.6))) * RAD; }, () => 12.6, (i, r) => r >= 13 ? dk : r >= 11 ? shade(col, 0.82) : col, { ol: 0.7 });
  const row = (list, bx, tx, k) => { for (const [z, l, w] of list) { const x = bx - Math.abs(z) * 0.3, y = -Math.sqrt(Math.max(1, 155 - x * x - z * z)) + 1.6, n = nrm([tx - Math.abs(z) * 0.02, -1, z * 0.06]); tube(K, [[x, y, z], add([x, y, z], n, l * k)], u => w * (1 - u) + 0.05, u => shade(col, 0.95 + 0.25 * u), { C: 8, R: 5, line: 1, ol: 0.8 }); } };
  row([[-7.4, 7.5, 2.4], [-3.8, 9.6, 2.7], [0, 10.6, 2.9], [3.8, 9.6, 2.7], [7.4, 7.5, 2.4]], 7.6, 0.55, 1); row([[-5.6, 7, 2.3], [-1.9, 8, 2.5], [1.9, 8, 2.5], [5.6, 7, 2.3]], 4.2, 0.25, 0.9);
});
const EMB = (key, make) => mesh(key, make);

const WHO = {
  // ---------------- STICKMAN: the original. One colour, no face, nothing on him - so he's all clean, round shapes ----------------
  stick(g) {
    const { cap, main, legA, legB } = g; for (const L of [legB, legA]) { cap(L.root, L.knee, 5.4, 4.7, main); cap(L.knee, L.P(0.94), 4.7, 4.2, main); const H = add(L.P(0.92), L.sole, 0.2); cap(add(H, L.toe, -1), add(H, L.toe, 6.5), 3.9, 3.5, main); }
    torso(g, main, 5.8, 6.4, 1.3); neck(g, main, 3.9); for (const J of g.arms) arm(g, J, main, main, 4.6, main, 4.7); cap(g.head, g.head, 12.4, 12.4, main);
  },
  // ---------------- HAILIE: quick, light, low. A red hood and a sharp gold mask, red over black, gold sleeves, a long cape-tail, a kunai held backwards ----------------
  hailie(g) {
    const { cap, main, legA, legB, hip, chest, up, fw, head } = g, K = HK.ink, body = main;
    for (const L of [legB, legA]) {
      cap(L.root, L.knee, 5.6, 4.5, K); cap(L.knee, L.P(0.5), 4.4, 4.3, K); cap(L.P(0.5), L.P(0.92), 4.1, 3.8, body); g.onB(HTHIGH(), L.root, L.td); g.onB(HSHIN(body), L.knee, L.sh); g.onB(HKNEE(body), L.knee, nrm(add(L.td, L.sh)));
      cap(L.T(0.36), L.T(0.36), 6.3, 6.3, HK.strap, L.td, 0.2, 0.4); g.onB(HPOUCH(body, L.sd), L.T(0.36), L.td); shoe(g, L, body, K, 3.7, 7);
    }
    cap(hip, add(hip, up, 5), 6.1, 5.4, K, Z, 1.2); cap(add(hip, up, 6), add(chest, up, -2.5), 5, 6.3, body, Z, 1.28); g.onT(HCHEST(body));   // (slim through the waist)
    const S = (u, f, z) => add(add(add(hip, up, u), fw, f), Z, z); for (const s of [-1, 1]) { cap(S(21, 4.4, s * 6), S(13.5, 7.2, s * 0.8), 1.7, 1.7, HK.strap, null, 1, 0.4); cap(S(21, -4.4, s * 6), S(12, -7, s * 1), 1.7, 1.7, HK.strap, null, 1, 0.4); }
    cap(S(12.4, 7.2, -5), S(12.4, 7.2, 5), 1.7, 1.7, HK.strap, null, 1, 0.4); cap(S(12.4, 5, 5.4), S(12.4, -5, 5.4), 1.6, 1.6, HK.strap, null, 1, 0.3); cap(S(12.4, 5, -5.4), S(12.4, -5, -5.4), 1.6, 1.6, HK.strap, null, 1, 0.3);   // the harness
    belt(g, 1, 7.6, HK.strap, 0.24); belt(g, 4.6, 7.9, body, 0.32); g.onT(HBELT(body), S(4.6, 0, 0));
    cap(add(chest, up, 1), add(head, up, -8), 4.8, 5, K); g.onT(HCOWL(body), chest);                                            // the hood's collar, over her shoulders
    const w = g.wx * g.fig.face, t = Math.sin(time * 3), flat = Math.abs(d3Wrap(g.spin)) < 0.3;                                   // the CAPE: one long tail off the back of the hood, over her right shoulder blade
    g.cloth(8, 15, (i, r) => { const u = (r > 10 ? r - 1 : r) / 14, q = u * u, z = (i / 8 - 0.5) * lerp(9, 12, u), y = chest[1] - 2 + 41 * u - g.wy * 0.9 * q - Math.abs(w) * 0.5 * q; return [chest[0] - 7.2 - 5.5 * Math.sqrt(u) + w * 1.5 * q + (t * 1.4 + Math.sin(time * 4 + i * 0.8) * 0.7) * q + 0.8 * Math.sin(i / 8 * PI2) * u, flat ? Math.min(y, -2.5) : y, 2.5 + z]; }, (i, r) => r > 10 ? body : K);   // (rows 10 and 11 sit together: a clean edge where the red end starts)
    for (const J of g.arms) { cap(J.root, J.el, 4.2, 3.6, body); cap(J.el, J.hand, 4, 3.3, K); cap(J.hand, J.hand, 4.2, 4.2, body); g.onB(HARMUP(), J.root, nrm(sub(J.el, J.root))); g.onB(HARMLO(body), J.el, nrm(sub(J.hand, J.el))); }
    cap(head, head, 12, 12, K); g.put3(HOOD(body), head); g.put3(MASK(), head);
  },
  // ---------------- COLBALIAS: Colby from somewhere worse. Red war plate, ash hair to his shoulder blades, red eyes, always smoking ----------------
  colbalias(g) {
    const { cap, main, legA, legB, hip, chest, up, dn, fw, head, look, fig, skin } = g, base = typeof look.madara === 'string' ? look.madara : MADARA.armor, dk = shade(base, 0.6), lt = shade(base, 1.3), f = fig.face;
    for (const L of [legB, legA]) { cap(L.root, L.knee, 5.8, 4.7, main); cap(L.knee, L.P(0.4), 4.7, 4.5, main); cap(L.P(0.42), L.P(0.8), 4.8, 4.2, MADARA.wrap); for (const k of [0.48, 0.58, 0.68, 0.78]) cap(add(L.P(k), L.sh, 0.4), add(L.P(k), L.sh, -0.4), 4.95 - k * 0.6, 4.95 - k * 0.6, '#c9c7bf', L.sh, 0.12, 0); cap(L.P(0.8), L.P(0.9), 4, 3.8, skin); shoe(g, L, skin, MADARA.sandal, 3.5, 7.5); cap(add(L.P(0.92), L.toe, 4), add(L.P(0.92), L.toe, 4), 4.1, 4.1, MADARA.sandal, L.toe, 0.32, 0); }
    cap(hip, add(hip, up, 6), 6.2, 6, main, Z, 1.25); cap(add(hip, up, 7), add(chest, up, -2), 6, 6.8, main, Z, 1.36);
    g.onT(mesh('mplate' + base, q => {                                                            // the chest plate: four bands, laced, with gold studs - and the tall collar
      for (let i = 0; i < 4; i++) { const y0 = -4.5 - i * 4.6, r0 = 7.4 + i * 0.5; grid(q, 32, 4, (c, r) => { const a = c / 32 * PI2, u = r / 4, rr = r0 + 0.9 * Math.sin(u * Math.PI) - (r === 0 ? 0.9 : 0); return [Math.cos(a) * rr * 0.98, y0 - u * 5, Math.sin(a) * rr * 1.36]; }, (c, r) => r === 0 ? dk : base, { wrap: true, ol: i ? 0.7 : 1 }); for (const s of [-1, 1]) ball(q, [r0 * 0.93 + 0.9, y0 - 2.4, s * 3.4], [1, 1.1, 1.1], '#d9a640', { C: 8, R: 6, mode: 3, ol: 0.3 }); }
      grid(q, 24, 6, (c, r) => { const a = lerp(0.62 * Math.PI, 1.38 * Math.PI, c / 24), u = r / 6, k = Math.abs(c / 12 - 1); return [Math.cos(a) * (6.5 + 4.5 * u) - 0.5, -21 - u * (15 - 6 * k * k), Math.sin(a) * (8.5 + 5.5 * u)]; }, (c, r) => r === 6 ? lt : base, { ol: 1, uv: (c, r) => [c / 4.8, r / 6 + 0.5, 4] });   // (the collar, flaring up behind his neck)
    }));
    const lo = L => { const e = L.end[1] > hip[1] + 17 ? (hip[1] + 17 - L.knee[1] < 0 ? mix(L.root, L.knee, 17 / Math.max(1, L.knee[1] - L.root[1])) : L.knee) : L.knee; return e[0] - hip[0]; }, a1 = lo(legA), b1 = lo(legB), xf = Math.max(a1, b1, 4), xb = Math.min(a1, b1, -4), sw = g.wx * f * 0.25;
    g.cloth(40, 7, (i, r) => { const a = i / 40 * PI2, u = r / 7, c = Math.cos(a), s = Math.sin(a), R0 = 7.8, bx = c > 0 ? xf * 0.72 + 8 : -xb * 0.72 + 8; return [hip[0] + lerp(fw[0] * c * R0, c * bx + (c < 0 ? sw : sw * 0.3), u), hip[1] - 4 + u * 21 - g.wy * 0.15 * u * u, s * lerp(R0 * 1.3, 12.4, u)]; }, (i, r) => r === 7 ? dk : base, { wrap: true, uv: (i, r) => [i / 40 * 8, r / 7 * 3.02 - 0.01, 4], ctr: add(hip, [0, 8, 0]) });   // the armoured skirt
    neck(g, skin); belt(g, 4.5, 8.7, '#2a2024', 0.24);
    for (const [J, s] of [[g.arms[0], -1], [g.arms[1], 1]]) { arm(g, J, main, main, 4.5, skin, 4.2); cap(mix(J.el, J.hand, 0.45), mix(J.el, J.hand, 0.8), 4.2, 3.9, '#26242a');
      const D = nrm(sub(J.el, J.root)), O = add(J.root, D, 1); g.onB(mesh('mguard' + base, q => { for (let i = 0; i < 3; i++) grid(q, 14, 3, (c, r) => { const a = lerp(-1.5, 1.5, c / 14), R0 = 6.3 + i * 0.3 + r * 0.25; return [Math.sin(a) * R0, -3 + i * 4.4 + r * 1.6, Math.cos(a) * R0]; }, (c, r) => r === 3 ? dk : base, { ol: 0.9 }); }), O, s > 0 ? D : D); }
    if (g.open > 0.02 && !g.G) {                                                                  // his lead hand: an open palm, fingers spread; the other's a fist
      const J = g.arms[1], k = g.open, D = nrm(add(nrm(sub(J.hand, J.el)), [0, -1.05, 0], k)), N = nrm([D[1], -D[0], 0]), at = (a, n, z) => add(add(add(J.hand, D, a * k), N, n * k), Z, z), P = at(3.6, 0, 0); cap(J.hand, P, 3.7, 3.6, skin);
      for (let i = 0; i < 4; i++) { const z = (i - 1.5) * 2.1, q = at(7.4, 1.2 - Math.abs(i - 1.5) * 0.4, z * 1.5), r = at(11 - Math.abs(i - 1.3) * 0.8, 0.4, z * 1.95); cap(add(P, Z, z), q, 1.4, 1.25, skin, null, 1, 0.7); cap(q, r, 1.25, 0.9, skin, null, 1, 0.7); }
      const t = at(4.6, -2.4, 4.4); cap(add(J.hand, N, -1.2 * k), t, 1.7, 1.5, skin, null, 1, 0.8); cap(t, at(7.4, -2.8, 6), 1.4, 1, skin, null, 1, 0.8);
      const F = g.arms[0].hand; cap(add(F, [1.6, -0.6, 1.4]), add(F, [1.8, 0.8, -1.6]), 3.5, 3.5, skin);
    }
    if (g.seal > 0.3 && !g.G) {                                                                   // the seal's hands: each a palm, two slim fingers held straight together, the other two curled in and the thumb over them
      const k = smo(0.3, 0.9, g.seal), hand = (W, U, N, S) => {                                    // (W the wrist, U the way the fingers point, N out of the palm, S across it to the little finger)
        const at = (u, n, q) => add(add(add(W, U, u), N, n), S, q), c = (a, b, r0, r1, o = 0.55) => cap(a, b, r0, r1, skin, null, 1, o);
        cap(at(0.5, 0, 0), at(4.4, 0, 0), 2.7, 3.3, skin, N, 0.72);                                 // the palm
        for (const q of [-1.95, -0.2]) { c(at(5, 0.1, q), at(5 + 4.6 * k, 0.2, q * 0.86), 1.12, 1.05); c(at(5 + 4.6 * k, 0.2, q * 0.86), at(5 + 8.6 * k, 0, q * 0.74), 1.05, 0.8); }   // two straight fingers
        for (const q of [1.5, 3]) { const l = q > 2 ? 0.5 : 0; c(at(5, 0.3, q), at(5.9 - l, 2.5, q), 1.15, 1.1); c(at(5.9 - l, 2.5, q), at(3.2, 3.1, q * 0.92), 1.1, 0.95); }              // two curled into the palm
        c(at(1.6, 1.2, -2.7), at(3.6, 3, -1.5), 1.35, 1.2); c(at(3.6, 3, -1.5), at(4.3, 3.7, 1.7), 1.2, 0.95); };                                                                       // the thumb, folded over them
      hand(g.arms[1].hand, nrm([0.05, -1, -0.1]), nrm([1, 0.05, -0.15]), Z);                        // the lower hand: fingers straight up
      hand(g.arms[0].hand, nrm([0.12, -0.05, 1]), nrm([1, 0, -0.12]), [0, 1, 0]);                    // the upper one: lying across, just behind them
    }
    const h = head; cap(h, h, 12, 12, skin); g.put3(tinted('silkC', mesh('silkraw', K => scalp(K, '#ffffff', 8.6, -8, 13.1)), look.longHair), h);
    // his hair: silver silk, straight and very long - a sheet down his back, long locks in front of the shoulders, loose strands swept back off his face
    const hc = look.longHair, hd = shade(hc, 0.86), hl = mixC(hc, '#ffffff', 0.5), wx = g.wx * f, F = (x, y, z) => add(add(add(h, fw, x), dn, y), Z, z), sway = Math.sin(time * 1.5) * 0.7;
    g.mane(hc, 60, { N: 11, sp: 1.72 });
    const rib = (w, tip = 0.62) => u => w * (0.55 + 0.45 * smo(0, 0.25, u)) * (u < tip ? 1 : Math.pow(1 - (u - tip) / (1 - tip), 0.75)) + 0.12, C = (x, y, z) => add(add(add(chest, fw, x), dn, y), Z, z);
    for (const s of [-1, 1]) {                                                                     // it falls from a part down the middle: every lock starts at the top of his head
      const at = (az, el, R0) => F(Math.cos(el) * Math.cos(az) * R0 - 0.4, -Math.sin(el) * R0, s * Math.cos(el) * Math.sin(az) * R0), top = x => F(x, -Math.sqrt(Math.max(1, 172 - x * x)), s * 0.7), tan = az => nrm([Math.sin(az), 0, -s * Math.cos(az)]);
      const fall = (x, az, w, col, ends, o) => g.lock([top(x), at(az, 0.72, 13.5), at(az + 0.03, 0.08, 13.7), ...ends], rib(w), col, { C: 12, R: 26, flat: 0.34, ref: tan(az), ol: 0.6, ...o });
      fall(-4, 1.75, 5, hd, [F(-4, 13, s * 11.5), F(-9 + wx * 0.3, 27, s * 8.5), F(-11 + wx * 0.8 + sway, 44, s * 7.5)]);
      fall(-0.5, 1.36, 4.6, hc, [F(1, 12, s * 12.2), F(-5 + wx * 0.2, 22, s * 11), F(-9 + wx * 0.7 + sway, 38, s * 9.5)]);
      fall(3, 1.0, 4.2, hc, [C(8, -3, s * 11.4), C(10.8 + wx * 0.15, 8, s * 9.6 + sway * 0.4), C(9.8 + wx * 0.45 + sway, 21, s * 9), C(8 + wx * 0.8 + sway * 1.6, 35, s * 8.2)]);      // the long lock in front of each shoulder
      fall(6, 0.72, 2.3, hl, [F(9.6 + wx * 0.1, 11, s * 10.2), F(10.4 + wx * 0.35 + sway, 24, s * 9)], { ol: 0.5 });                                                                  // ...a thinner one beside his face
      g.lock([at(0.85, 0.55, 13.9), at(1.15, 0.1, 14.5), at(1.75, -0.22, 14.6), at(2.4, -0.42, 14.2)], rib(1.5, 0.4), hl, { C: 9, R: 18, flat: 0.55, ref: [0, 1, 0], ol: 0.45 });          // ...and a strand drawn back past his ear
    }
    const sage = look.demonEyes && look.sage && fig.transformed, eC = sage ? SAGE.eye : typeof look.demonEyes === 'string' ? look.demonEyes : '#ff3a2a';
    g.put3(mesh('deye' + eC + sage, q => { for (const s of [-1, 1]) { if (sage) grid(q, 10, 6, (i, r) => { const az = s * lerp(0.12, 0.95, i / 10), y = lerp(-6.5, 2.5, r / 6) * (1 - 0.35 * i / 10), R0 = Math.sqrt(12.25 * 12.25 - y * y); return [Math.cos(az) * R0, y, Math.sin(az) * R0]; }, '#e8701a', { ctr: [0, 0, 0], solid: 1, ol: 0 });
      grid(q, 10, 4, (i, r) => { const u = i / 10, az = s * lerp(0.16, 0.8, u), top = lerp(-1.6, -4.6, u), bot = lerp(-0.2, -1, u) + (sage ? 1 : 0), y = lerp(top, bot, r / 4) + 0.4, R0 = Math.sqrt(12.5 * 12.5 - y * y); return [Math.cos(az) * R0, y, Math.sin(az) * R0]; }, eC, { ctr: [0, 0, 0], solid: 1, ol: 0, uv: () => [0, 0, 1] }); if (sage) tube(q, [[12.2, -1.6, s * 3.2], [10.4, -2, s * 6.8]], 0.65, '#111', { R: 2, line: 1, ol: 0, mode: 1 }); } }), h);
    if (look.smoke) { const c0 = add(h, [11.4, 5, 2]), c1 = add(c0, [8.5, 1.4, 1.6]); cap(c0, c1, 1.25, 1.25, '#e8e4dc', null, 1, 0.5); cap(c1, add(c1, [1, 0.2, 0.2]), 1.4, 1.4, Math.sin(time * 9) > -0.3 ? '#ff6a1a' : '#ffb02e', null, 1, 0); }
  },
  // ---------------- SEVON: a flame-haired swordsman in a white haori with a burning hem - or, in his other suits, a Ranger ----------------
  sevon(g) {
    const { cap, main, legA, legB, hip, chest, up, fw, head, look, fig, skin } = g, rg = look.ranger, f = fig.face, S = (u, x, z) => add(add(add(hip, up, u), fw, x), Z, z);
    if (rg) {
      const W = look.rangerTrim || '#f6f6f6', Cd = shade(main, 0.7);
      for (const L of [legB, legA]) { cap(L.root, L.knee, 5.8, 4.7, main); cap(L.knee, L.P(0.5), 4.7, 4.5, main); cap(L.P(0.52), L.P(0.9), 5, 4.4, W); cap(L.P(0.52), L.P(0.52), 5.5, 5.5, Cd, L.sh, 0.3, 0.5); shoe(g, L, W, Cd, 3.8, 7.5); }
      torso(g, main); neck(g, main, 4.4); g.onT(mesh('rsuit' + main + W, q => {
        grid(q, 40, 4, (i, r) => { const a = i / 40 * PI2, u = r / 4; return [Math.cos(a) * (7.25 + (r % 4 ? 0.25 : 0)), -13.6 - u * 6, Math.sin(a) * 9.9]; }, (i, r) => r % 4 ? W : Cd, { wrap: true, ol: 0.3 }); for (let k = -2; k <= 2; k++) { const a = k * 0.42; plate(q, [[0, -2.2], [2, 0], [0, 2.2], [-2, 0]], [Math.cos(a) * 7.7, -16.6, Math.sin(a) * 10.3], nrm([-Math.sin(a), 0, Math.cos(a) * 1.3]), [0, 1, 0], 0.7, main, { ol: 0 }); } for (const s of [-1, 1]) tube(q, [[3, -22.6, s * 6.5], [-3, -22.6, s * 6.5]], 1.4, W, { R: 3, line: 1, round: 1, ol: 0.3 }); }));
      belt(g, 3, 8.2, '#c8ccd4', 0.3); g.onT(EMB('morpher', q => { plate(q, [[-4, -3.8], [4, -3.8], [4, 3.8], [-4, 3.8]], [8, 0, 0], Z, [0, 1, 0], 1.8, '#f2c84b', { mode: 3 }); plate(q, oval(1.9, 1.9, 10), [9.2, 0, 0], Z, [0, 1, 0], 0.8, '#d8262c', { ol: 0 }); }), S(3, 0, 0));
      for (const J of g.arms) { arm(g, J, main, main, 4.5, W, 4.7); cap(mix(J.el, J.hand, 0.62), J.hand, 4.3, 4.4, W); cap(mix(J.el, J.hand, 0.6), mix(J.el, J.hand, 0.6), 4.8, 4.8, Cd, sub(J.hand, J.el), 0.3, 0.4); }
      cap(head, head, 12, 12, main); g.put3(RHELM(main, W), head);
    } else {
      const C = SLAYER;
      for (const L of [legB, legA]) {
        cap(L.root, L.knee, 5.9, 4.8, main); cap(L.knee, L.P(0.34), 4.8, 4.6, main); const Y = nrm(sub(L.end, L.knee));
        g.onB(mesh('fwrap', q => grid(q, 24, 8, (i, r) => { const a = i / 24 * PI2, u = r / 8, R0 = lerp(5.3, 4.6, u); return [Math.cos(a) * R0, u * 13.4, Math.sin(a) * R0]; }, C.wrap, { wrap: true, uv: (i, r) => [i / 24 * 6, 1.25 * (1 - r / 8), 6] })), L.P(0.31), Y); cap(L.P(0.31), L.P(0.31), 5.5, 5.5, '#c98d10', L.sh, 0.14, 0);
        cap(L.P(0.84), L.P(0.92), 3.9, 3.8, skin); shoe(g, L, skin, C.sandal, 3.5, 7.5); cap(add(L.P(0.92), L.toe, 4), add(L.P(0.92), L.toe, 4), 4.2, 4.2, C.sandal, L.toe, 0.32, 0);
      }
      torso(g, main); neck(g, main, 4.3); cap(add(chest, up, 5), add(chest, up, 5), 4.1, 4.1, skin); belt(g, 3.5, 8.4, C.belt, 0.32); g.onT(EMB('sbuckle', q => { plate(q, [[-2.9, -2.7], [2.9, -2.7], [2.9, 2.7], [-2.9, 2.7]], [8.4, -3.5, 0], Z, [0, 1, 0], 1.4, C.buckle, { mode: 3 }); for (const u of [9, 14, 19]) ball(q, [6.6 + u * 0.035, -u, 0], [1.1, 1.3, 1.3], C.button, { C: 8, R: 6, mode: 3, ol: 0.3 }); }));
      // THE HAORI: open down the front, over his shoulders and down to the shin, its hem on fire; it swings out behind him
      const hemY = Math.min(hip[1] + 38, -3), back = Math.min(...[legA, legB].map(L => L.P(0.45)[0] - hip[0])), frt = Math.max(...[legA, legB].map(L => L.P(0.2)[0] - hip[0])), sw = g.wx * f, ly = g.wy, wob = i => Math.sin(time * 3 + i * 0.9) * 0.8;
      if (look.haori) g.cloth(36, 14, (i, r) => {
        const v = r / 14, a = lerp(0.56, PI2 - 0.56, i / 36), c = Math.cos(a), s = Math.sin(a), sc = 1 + 0.045 * Math.sin(i * 1.4) * v; let o, rx, rz;
        if (v < 0.36) { const u = v / 0.36; o = add(hip, up, lerp(TORSO + 4.5, 2, Math.pow(u, 1.25))); rx = lerp(4.6, 8.8, smo(0, 0.4, u)); rz = u < 0.2 ? lerp(5.4, 13.2, Math.sin(u / 0.2 * Math.PI / 2)) : lerp(13.2, 11.6, (u - 0.2) / 0.8); return add(add(o, fw, c * rx - (c < 0 ? 0.8 : 0)), Z, s * rz); }
        const u = (v - 0.36) / 0.64, y = lerp(hip[1] - 2, hemY - ly * 0.55 * Math.max(0, -c * 0.7 + 0.5), u), bx = c < 0 ? Math.max(15, -back + 5) - Math.min(0, sw) * 0.9 : Math.max(9, Math.min(17, frt * 0.55 + 5)); rx = lerp(8.8, bx, Math.pow(u, 1.15)); rz = lerp(11.6, 14.5 + Math.abs(sw) * 0.05, u); return [hip[0] + (c * rx * sc) + Math.max(0, sw) * 0.35 * u * u + wob(i) * u, y, s * rz * sc - g.d.w * 0.35 * u * -c];
      }, (i, r) => Math.floor(i / 36 * 11 + 0.5) % 2 ? '#f6f3ec' : '#e9e4d8', { ol: 1.1, pad: 2, uv: (i, r) => [i / 36 * 15, Math.max(0, (1 - r / 14)) * 4.2, 6] });
      for (const J of g.arms) arm(g, J, main, main, 4.5, skin, 4.4);
      cap(head, head, 12, 12, skin); g.put3(FMANE(), head, undefined, undefined, undefined, 0.6); /* (no eyes: his face is left plain) */
    }
    if (look.odm) { const gas = fig.odmGas !== undefined ? fig.odmGas : ODM_GAS.max; [1, -1].forEach((s, i) => { const o = S(1, 0, s * 10.5); cap(add(o, [-8, 1, 0]), add(o, [6, -1, 0]), 3.3, 3.3, '#8a8f99'); cap(add(o, [-5, 0.6, 0]), add(o, [-5, 0.6, 0]), 3.6, 3.6, '#5c616b', [1, 0, 0], 0.4, 0); cap(add(o, [2.4, -0.4, s * 3]), add(o, [2.4, -0.4, s * 3]), 1.4, 1.4, i < gas ? '#7fd8ff' : '#e0301e', null, 1, 0); }); }
  },
  // ---------------- COLTEN: a Space Marine. Everything is thick, heavy and bolted on; the shoulders are the size of his head ----------------
  colten(g) {
    const { cap, legA, legB, hip, chest, up, fw, head, look, fig, skin } = g, A = look.astartes, S = (u, x, z) => add(add(add(hip, up, u), fw, x), Z, z), gr = A.green, dk = A.dark, lt = A.light, bk = A.black, bf = look.beef ?? 1, bz = 1 + 0.24 * bf, grow = (q, x, y, z) => { if (bf) for (let v = 0; v < q.nv; v++) { const o = v * R3.F; q.V[o] *= x; q.V[o + 1] *= y; q.V[o + 2] *= z; } };   // (beef: how broad he is)
    for (const L of [legB, legA]) {
      cap(L.root, L.knee, 7, 6.2, gr); cap(L.T(0.55), L.T(0.9), 6.6, 6.4, dk, null, 1, 0.4); cap(L.knee, L.P(0.52), 5.6, 6.2, gr); const kn = add(L.knee, nrm([L.sh[1], -L.sh[0], 0]), 2.6); cap(kn, kn, 5.9, 5.9, lt, nrm([L.sh[1], -L.sh[0], 0]), 0.85); cap(add(kn, nrm([L.sh[1], -L.sh[0], 0]), 4.7), add(kn, nrm([L.sh[1], -L.sh[0], 0]), 4.7), 1.7, 1.7, A.gold, null, 1, 0.3);
      cap(L.P(0.56), L.P(0.9), 6.7, 6, bk); cap(L.P(0.56), L.P(0.56), 7.2, 7.2, '#34343a', L.sh, 0.22, 0.4); shoe(g, L, bk, '#34343a', 5, 9);
    }
    cap(hip, S(5, 0, 0), 7.6, 7.2, dk, Z, 1.25 * (1 + 0.08 * bf)); cap(S(6, 0.4, 0), S(11, 0.4, 0), 7.4, 8, bk, Z, 1.25 * (1 + 0.14 * bf), 0.6); cap(S(14, 0.6, 0), S(21, 0, 0), 9.4, 9.2, gr, Z, 1.32 * bz); cap(S(24, 0, 0), S(24, 0, 0), 7.6, 7.6, dk, up, 0.5);
    g.onT(mesh('aplate' + gr + A.gold + (bf || ''), q => {
      grid(q, 22, 10, (i, r) => { const a = lerp(-1.18, 1.18, i / 22), u = r / 10, b = 9.9 + 1.7 * Math.sin(u * Math.PI) * Math.exp(-Math.pow(Math.abs(a) - 0.5, 2) * 5); return [Math.cos(a) * b, -10.4 - u * 12.6, Math.sin(a) * b * 1.3]; }, (i, r) => r === 0 ? dk : gr, { ctr: [0, -16, 0], solid: 1, ol: 0.8 });   // the breastplate, with its two swells
      const O = [11.3, -16.6, 0]; for (const s of [-1, 1]) for (const [w1, w2, y] of [[12, 10.4, 0], [9.6, 7.8, 2.9], [7, 5.2, 5.6]]) { const pt = (w, dy) => { const a = w / 13; return [Math.cos(a) * 11.6 + 0.2, -17.6 + dy, s * Math.sin(a) * 14.6]; }, P1 = pt(0.6, y), P2 = pt(w1, y - 4.4), P3 = pt(w2, y + 0.2), P4 = pt(0.6, y + 2.2); grid(q, 6, 2, (i, r) => { const u = i / 6, a = mix(P1, P2, u), b = mix(P4, P3, u), m = mix(a, b, r / 2); m[0] += 0.75 * Math.sin(u * Math.PI); return m; }, r => A.gold, { ctr: [0, -16, 0], solid: 1, ol: 0.35, mode: 3 }); }   // THE AQUILA
      ball(q, [12.6, -17, 0], [1.6, 3.4, 1.9], shade(A.gold, 0.85), { C: 10, R: 8, ol: 0.4, mode: 3 });
      // the JUMP PACK
      plate(q, [[-11, -13], [-8, -16], [8, -16], [11, -13], [11, 13], [8, 16], [-8, 16], [-11, 13]], [-15.5, -14, 0], Z, [0, 1, 0], 11, dk); plate(q, [[-8.5, -13], [8.5, -13], [8.5, -1], [-8.5, -1]], [-21.4, -14, 0], Z, [0, 1, 0], 1.6, gr, { ol: 0.3 }); plate(q, [[-2.5, -11], [2.5, -11], [2.5, -7], [-2.5, -7]], [-22.4, -14, 0], Z, [0, 1, 0], 1, A.gold, { ol: 0 });
      for (const s of [-1, 1]) { ball(q, [-14.5, -33.5, s * 10], [8, 7.6, 7.6], bk, { C: 18, R: 12, mode: 3 }); tube(q, u => { const a = u * PI2; return [-14.5 + Math.cos(a) * 7.7, -30.6, s * 10 + Math.sin(a) * 7.4]; }, 1.2, gr, { R: 20, C: 6, ol: 0.3 }); tube(q, [[-15.5, 1, s * 6], [-16.5, 8.5, s * 7]], u => 3.4 + 1.8 * u, '#2a2c30', { R: 4, line: 1, mode: 3 }); ball(q, [-16.5, 8.6, s * 7], [4, 1, 4], '#0b0b0c', { C: 12, R: 6, ol: 0, mode: 1 }); }
      grow(q, 1 + 0.05 * bf, 1, bz);
    }));
    belt(g, 4.4, 10, bk, 0.3); g.onT(EMB('abuckle' + A.gold, q => { plate(q, [[-3.4, -3], [3.4, -3], [3.4, 3], [-3.4, 3]], [10, -4.4, 0], Z, [0, 1, 0], 1.8, A.gold, { mode: 3 }); plate(q, oval(1.5, 1.5, 8), [11.2, -4.4, 0], Z, [0, 1, 0], 0.8, '#2a2018', { ol: 0 }); }));
    for (const [J, s] of [[g.arms[0], -1], [g.arms[1], 1]]) {
      cap(J.root, J.el, 5.4, 4.9, dk); cap(J.el, J.el, 5.6, 5.6, bk, null, 1, 0.6); cap(mix(J.el, J.hand, 0.2), mix(J.el, J.hand, 0.82), 5.4, 5.8, gr); cap(J.hand, J.hand, 5.1, 5.1, bk);
      const D = nrm(add(nrm(sub(J.el, J.root)), [0, 1, 0], 1.1)), O = add(add(J.root, [0, 1, 0], -1), Z, s * 2);
      g.onB(mesh('pauldron' + s + gr + A.red + A.gold + (bf || ''), q => {                                     // THE PAULDRON: a great curved plate, rimmed in black, the legion's mark on it
        const T = [0, -0.62, 0.785 * s], U = [1, 0, 0]; dome(q, T, U, 36, 9, () => 1.36, (a, k) => 11.6 - 0.9 * k * k, (i, r) => r >= 8 ? bk : r === 1 ? lt : gr, { mode: 0 }); tube(q, u => { const a = u * PI2, c = Math.cos(1.36), v = Math.sin(1.36), W = crs(T, U); return [0, 1, 2].map(j => (T[j] * c + (U[j] * Math.cos(a) + W[j] * Math.sin(a)) * v) * 10.9); }, 1.5, bk, { R: 30, C: 7, ol: 0.6 });
        const n = [0, 0.05, s], M2 = (x, y) => { const q2 = nrm([x / 11, y / 11 - 0.1, s]); return mul(q2, 12); }; grid(q, 10, 3, (i, r) => { const u = i / 10, x = lerp(-5.4, 5.4, u) * (s > 0 ? 1 : 1), y = -1.5 - 4.2 * Math.sin(u * Math.PI) + (r / 3 - 0.5) * 4.6 * Math.sin(Math.PI * Math.min(1, u * 1.1 + 0.05)); return M2(x, y); }, A.red, { ctr: [0, 0, 0], solid: 1, ol: 0 });
        const k = 1 + 0.13 * bf; grow(q, k, k, k);
      }), O, D);
    }
    neck(g, bk, 6); if (look.astartesHelm) g.put3(HELM(gr, dk, lt, bk), head);
    else {
      cap(head, head, 12, 12, skin); if (look.foreSpikes) g.put3(FORETOP(look.foreSpikes), head);
      if (look.glasses) g.put3(mesh('specs', q => { for (const s of [-1, 1]) { const O = [11.6, -1.4, s * 5.2], X = nrm([-0.42 * s, 0, 1]), Y = [0, 1, 0]; plate(q, [[-4.4, -2.9], [4.4, -2.9], [4.4, 2.9], [-4.4, 2.9]], O, X, Y, 0.9, '#cfe9f6', { ol: 0 }); for (const [a, b] of [[[-4.4, -2.9], [4.4, -2.9]], [[4.4, -2.9], [4.4, 2.9]], [[4.4, 2.9], [-4.4, 2.9]], [[-4.4, 2.9], [-4.4, -2.9]]]) tube(q, [a, b].map(([x, y]) => add(add(O, X, x), Y, y)), 0.95, '#141414', { R: 2, line: 1, round: 1, ol: 0 }); tube(q, [add(add(O, X, s * 4.4), Y, -1.6), [0, -2.6, s * 12.4], [-7, -2.4, s * 10.4]], 0.7, '#141414', { R: 6, line: 1, ol: 0 }); ball(q, [12.3, -1, s * 4.6], [0.4, 1.3, 1], '#20301f', { C: 8, R: 6, ol: 0 }); } tube(q, [[12.6, -2, -1], [12.6, -2, 1]], 0.7, '#141414', { R: 2, line: 1, ol: 0 }); }), head);
    }
  },
  // ---------------- HUNTER: the biggest man in the game. All muscle, gold at his wrists and waist, and hair that grows with his rage ----------------
  hunter(g) {
    const { cap, main, legA, legB, hip, chest, up, fw, head, look, fig } = g, GOLD = '#e0b030', GD = '#9a7414', BR = !!look.broly, W = BR ? '#2b2338' : '#f2efe6', dk = shade(main, 0.62), n = clamp(fig.hForm || look.formShown || 0, 0, 3);
    for (const L of [legB, legA]) { cap(L.root, L.knee, 8.2, 7.4, W); cap(L.knee, L.P(0.5), 7.4, 7.6, W); cap(L.P(0.56), L.P(0.56), 7.9, 7.9, BR ? '#453a58' : '#d6d1c2', L.sh, 0.4, 0.7); cap(L.P(0.6), L.P(0.92), 5.4, 5, '#17171a'); cap(L.P(0.74), L.P(0.74), 5.7, 5.7, GOLD, L.sh, 0.16, 0); shoe(g, L, '#17171a', GOLD, 4.6, 8.5); }
    cap(hip, add(hip, up, 2), 8.4, 8.2, W, Z, 1.25); beef(g, main, dk, 17);
    if (BR) {                                                     // BROLY: no belt - the green pelt tied round his waist, and the scar down his chest
      const B = belt(g, 3, 10.6, '#3f7a35', 0.4); for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, h = 13 + 5 * hash(k * 7), o = add(B, [Math.cos(a) * 9.4, -1, Math.sin(a) * 10.6]); g.lock([o, add(o, [Math.cos(a) * 2.6, h * 0.35, Math.sin(a) * 2.6]), add(o, [Math.cos(a) * 3, h * 0.7, Math.sin(a) * 3]), add(o, [Math.cos(a) * 2, h, Math.sin(a) * 2])], u => 4.2 * Math.pow(1 - u, 0.7) + 0.1, k % 2 ? '#4f9242' : '#35692c', { C: 6, R: 6, ol: 0.6 }); }
      { const q = (u, f, z) => add(add(add(hip, up, u), fw, f), Z, z); cap(q(24, 9.4, -7), q(12, 9.6, 3), 0.9, 0.7, '#a8505a', null, 1, 0); }
    } else belt(g, 4, 10, GOLD, 0.36), g.onT(EMB('champ', q => {                                         // THE CHAMPIONSHIP BELT
      const pl = (r, rz, ry, z, c, o) => { const a = z / 11.5; plate(q, oval(rz, ry, 20), [Math.cos(a) * r, -4, Math.sin(a) * r * 1.05], nrm([-Math.sin(a), 0, Math.cos(a)]), [0, 1, 0], 1.6, c, { mode: 3, ...o }); }; pl(11, 8.4, 6.6, 0, GOLD); pl(12, 6.2, 4.7, 0, GD, { ol: 0 }); pl(12.7, 5.4, 4, 0, GOLD, { ol: 0 }); ball(q, [13.7, -4, 0], [1.4, 2.4, 2.8], '#d8261e', { C: 12, R: 8, mode: 3, ol: 0.3 }); for (const s of [-1, 1]) { pl(10.8, 3.6, 4.2, s * 11.5, GOLD); pl(11.7, 1.7, 2.1, s * 11.5, '#d8261e', { ol: 0 }); } }));
    for (const J of g.arms) { bigArm(g, J, main, 7); const D = nrm(sub(J.el, J.root)), c = add(J.root, D, 1.5); cap(c, add(c, D, 2.5), 9.6, 9, main, null, 1, 1); const q = t => mix(J.el, J.hand, t), V = sub(J.hand, J.el); cap(q(0.28), q(0.86), 6.9, 6.5, GOLD); cap(q(0.26), q(0.26), 7.6, 7.6, GD, V, 0.22, 0.4); cap(q(0.88), q(0.88), 7.2, 7.2, GD, V, 0.22, 0.4); cap(q(0.57), q(0.57), 7.3, 7.3, '#fff0a8', V, 0.1, 0); }   // delts and BRACERS
    neck(g, main, 6.6); cap(head, head, 12, 12, main);
    if (n || fig.transformed) { const a = n ? HUNTER_FORMS[n].aura : HUNTER_SIZE.color; /* (no eyes, powered up or not) */ for (const s of [-1, 1]) { const q = (u, f, z) => add(add(add(hip, up, u), fw, f), Z, z); cap(q(8, 8.3, s * 4.8), q(13, 8.6, s * 6), 0.6, 0.6, a, null, 1, 0); cap(q(13, 8.6, s * 6), q(20, 8.6, s * 5.5), 0.6, 0.6, a, null, 1, 0); } }
    const gk = n === 3 && fig.hairGrow !== undefined && fig.hairGrow < 1 ? 0.62 + 0.38 * fig.hairGrow : 1; g.put3(n === 3 ? HMANE3(look.longHair) : HMANE(n, look.longHair || '#121212'), head, [gk, 0, 0], [0, gk, 0], [0, 0, gk], n === 3 ? 1.2 : 0.7);
  },
  // ---------------- AIDEN: Captain Heel. A pirate skeleton with four arms, a beard down to his ribs and a belt made of fire ----------------
  aiden(g) {
    const { cap, main, legA, legB, hip, chest, up, fw, head, look, fig, G } = g, c = main, lo = shade(c, 0.8), knob = (p, r, k = c) => cap(p, p, r, r, k);
    const bone = (a, b, r, r2 = r) => { cap(a, b, r, r2, c); }, two = (a, b, r) => { const v = nrm(sub(b, a)), s = nrm(crs(v, [0.3, 0.2, 1])); cap(add(a, s, 1.9), add(b, s, 1.5), r, r, c); cap(add(a, s, -1.9), add(b, s, -1.5), r, r, lo); };
    for (const L of [legB, legA]) { knob(L.root, 6.6); bone(L.root, L.knee, 5.3, 4.8); knob(add(L.knee, [0, 0, 2.2]), 5.4); knob(add(L.knee, [0, 0, -2.2]), 5.4); { const v = L.sh, q = nrm(crs(v, [0.3, 0.2, 1])), b = L.P(0.9); cap(add(L.knee, q, 2.4), add(b, q, 1.9), 3.5, 3, c); cap(add(L.knee, q, -2.4), add(b, q, -1.9), 3.3, 2.9, lo); } knob(L.P(0.9), 4.8); const H = add(L.P(0.92), L.sole, 0.6); for (const z of [-2.6, 0, 2.6]) cap(add(H, Z, z * 0.6), add(add(H, L.toe, 10 - Math.abs(z) * 0.6), Z, z * 1.25), 2.7, 2.2, c); }
    g.onT(mesh('ribs' + c, q => {                                                                  // the RIBCAGE: real hoops of bone round a dark hollow, up the spine to the collarbones
      ball(q, [0.5, -14.5, 0], [7.2, 9.4, 11], '#1a1511', { C: 20, R: 12, ol: 0.2 }); for (let i = 0; i < 8; i++) ball(q, [-3.2 - 2.6 * Math.sin(i / 7 * Math.PI), -i * 3.4, 0], [3, 2, 3.3], i % 2 ? lo : c, { C: 10, R: 6, ol: 0.6 });
      for (let k = 0; k < 5; k++) { const y = -21.5 + k * 3.7, w = 14.6 - k * 1.35 - (k === 0 ? 2 : 0), dp = 9.4 - k * 0.5; for (const s of [-1, 1]) tube(q, u => { const a = lerp(Math.PI * 0.97, k > 3 ? 0.75 : 0.16, u); return [Math.cos(a) * dp, y + 3.6 * Math.sin(u * Math.PI * 0.62), s * Math.sin(a) * w]; }, 1.55, c, { R: 18, C: 7, round: 1, ol: 0.6 }); }
      tube(q, [[9.4, -21, 0], [9.2, -9.5, 0]], u => 2.2 - u * 0.9, c, { R: 4, line: 1, round: 1, ol: 0.5, flat: 0.6, ref: Z }); for (const s of [-1, 1]) { tube(q, [[7.6, -23, s * 1.5], [6, -26, s * 7], [1, -25, s * 12], [0, -24, s * 16]], 1.9, c, { R: 10, round: 1, ol: 0.6 }); tube(q, [[0, 2.5, s * 1], [4, -2, s * 6], [-3, -4.5, s * 9], [-5, -1, s * 4]], u => 3 * (1 - 0.3 * u), c, { R: 10, round: 1, ol: 0.6 }); } ball(q, [0, 1, 0], [4.4, 3.4, 4.6], c, { C: 12, R: 8, ol: 0.6 });
    }));
    const lowS = s => add(mix(chest, hip, 0.42), Z, s * 12.5), pz = g.pz, LA = G && !pz.lowFree ? g.reach(lowS(1), [G[0], G[1] + 24, 6], 1, 18, 16) : g.armTo(lowS(1), pz.armC || lowerArm(pz.armA), 1, 18, 16), LB = G && !pz.lowFree ? g.reach(lowS(-1), [G[0] - 4, G[1] + 28, -6], -1, 18, 16) : g.armTo(lowS(-1), pz.armD || lowerArm(pz.armB), -1, 18, 16);
    for (const J of [LB, LA, ...g.arms]) { knob(J.root, 5); bone(J.root, J.el, 3.7, 3.4); knob(J.el, 4.4); two(J.el, mix(J.el, J.hand, 0.92), 2.2); const v = nrm(sub(J.hand, J.el)), s = nrm(crs(v, [0.2, 0.1, 1])); knob(J.hand, 4.3); for (let k = -1; k <= 1; k++) cap(add(add(J.hand, s, k * 2.7), v, 2.4), add(add(J.hand, s, k * 2.7), v, 4), 1.9, 1.8, k ? lo : c); }
    const B = belt(g, 3, 11.5, '#1a1a1a', 0.3); g.onT(EMB('abelt', q => plate(q, oval(4.2, 3.8, 14), [11.4, 0, 0], Z, [0, 1, 0], 1.8, '#c9a443', { mode: 3 })), B);
    for (let k = 0; k < 12; k++) { const a = k / 12 * PI2 + 0.2, h = 6 + 6 * hash(Math.floor(time * 18) + k * 7) + 2 * Math.sin(time * 11 + k), o = add(B, [Math.cos(a) * 9.6, -1.5, Math.sin(a) * 10.8]); g.lock([o, add(o, [Math.cos(a) * 2, -h * 0.4, Math.sin(a) * 2]), add(o, [Math.cos(a) * 0.6, -h * 0.8, Math.sin(a) * 0.6]), add(o, [0, -h * 1.25, 0])], spike(2.6, 0.4), u => u > 0.55 ? '#ffe066' : k % 2 ? '#ff5a1a' : '#ffb02e', { C: 6, R: 6, uv: () => [0, 0, 1], ol: 0.6 }); }   // THE FLAME BELT
    cap(add(chest, up, 1), add(head, up, -6), 2.8, 2.6, c); g.put3(SKULL(c), head);
    if (look.beard) { const bc = look.beard, t = Math.sin(time * 3) * 1.2 + g.wx * fig.face * 0.4; const L = [[4, 9, 0, 9, 31, 0, 7.5], [2, 7, 6, 6, 27, 6, 5.4], [2, 7, -6, 6, 27, -6, 5.4], [-3, 4, 8.6, 0, 20, 8, 4.2], [-3, 4, -8.6, 0, 20, -8, 4.2], [8, 10, 3.4, 12, 26, 4, 4.2], [8, 10, -3.4, 12, 26, -4, 4.2]];
      for (const [x, y, z, tx, ty, tz, w] of L) g.lock([add(head, [x, y, z]), add(head, [lerp(x, tx, 0.3) + 2, y + 5, z * 1.1]), add(head, [tx + 1 + t * 0.4, lerp(y, ty, 0.7), tz]), add(head, [tx + t, ty - g.wy * 0.3, tz * 0.7])], u => w * (0.8 + 0.6 * u) * Math.pow(1 - u, 0.6) + 0.05, bc, { C: 10, R: 12, uv: (a, u) => [a * 5 + 0.5, u * 0.6 + 0.1, 2] });
      for (const s of [-1, 1]) { g.lock([add(head, [13.6, 5, s * 0.4]), add(head, [15, 4.2, s * 5]), add(head, [11.6, 7, s * 9]), add(head, [10, 14 + t * 0.2, s * 9.6])], u => 2.6 * Math.pow(1 - u, 0.6) + 0.1, bc, { R: 10, uv: (a, u) => [a * 2 + 0.5, u, 2] }); const b0 = add(head, [6, 22, s * 5]), b1 = add(head, [6 + t * 1.5, 37 - g.wy * 0.4, s * 6.5]); g.lock([b0, mix(b0, b1, 0.3), mix(b0, b1, 0.7), b1], u => 1.9 + 0.5 * Math.sin(u * 26), bc, { R: 22, round: 1 }); cap(mix(b0, b1, 0.82), mix(b0, b1, 0.88), 2.8, 2.8, '#c0392b', null, 1, 0.5); } }
    const pc = look.eyepatchColor || '#141414'; if (look.eyepatch) g.put3(mesh('patch' + pc, q => { ball(q, [10.8, -2, 5], [2.6, 5, 4.6], pc, { C: 14, R: 10, ol: 0.5 }); tube(q, [[12.4, -4, 2], [9, -8.4, -7], [-3, -8, -11.6], [-14, -3, -4], [-14, -3, 4], [-3, -4.5, 11.4], [9, -2.6, 8]], 1, pc, { R: 24, line: 1, ol: 0.2 }); ball(q, [11.6, -2, -5], [1, 1.5, 1.5], '#ff5a1a', { C: 8, R: 6, mode: 1, ol: 0 }); }), head);
    const HT = look.hat || {}, H = { main: HT.main || '#1b181d', fold: HT.fold || '#29242b', pipe: HT.pipe || '#c9a443', emblem: HT.emblem || '#f2efe6' };
    g.put3(mesh('bandana', q => { grid(q, 32, 5, (i, r) => { const a = i / 32 * PI2, y = lerp(-12, -6, r / 5) - 0.8 * Math.cos(a), k = 1 + 0.05 * Math.sin(r / 5 * Math.PI); return [Math.cos(a) * 13 * k - 1.6, y, Math.sin(a) * 11.4 * k]; }, '#d0202a', { wrap: true }); ball(q, [-15.6, -6, 0], [3, 3, 3], '#d0202a', { C: 10, R: 8 }); }), head);
    const w = g.wx * fig.face, tt = Math.sin(time * 4) * 1.5; for (const [l, z] of [[22, 2.6], [17, -2.6]]) g.lock([add(head, [-15, -6, z * 0.4]), add(head, [-20 + w * 0.3, -1, z]), add(head, [-20 + w * 0.8 + tt * 0.5, l * 0.55 - g.wy * 0.4, z * 1.6]), add(head, [-21 + w * 1.4 + tt, l - g.wy * 0.9, z * 2.2])], u => 1.6 + 2.2 * u, '#d0202a', { flat: 0.25, ref: Z, R: 12, ol: 0.9 });
    g.put3(TRICORNE(H), add(head, [-1, -0.5, 0]), nrm([1, -0.06, 0]), nrm([0.06, 1, 0]));
  },
  // ---------------- FLAME KING: a wandering swordsman. One wide sleeve, one arm bound in cloth, wide trousers burning at the hem ----------------
  flameking(g) {
    const { cap, legA, legB, hip, chest, up, fw, head, look, fig, skin } = g, C = typeof look.fkRonin === 'object' ? look.fkRonin : RONIN_C, f = fig.face, S = (u, x, z) => add(add(add(hip, up, u), fw, x), Z, z), w = g.wx * f; g.c2 = d3Col(C.edge);
    for (const L of [legB, legA]) {
      cap(L.P(0.55), L.P(0.9), 4.6, 4.2, C.boot); shoe(g, L, C.boot, shade(C.boot, 1.8), 3.9, 7.5);
      g.cloth(28, 12, (i, r) => { const a = i / 28 * PI2, u = r / 12, c = Math.cos(a), s = Math.sin(a), pl = 1 + 0.05 * Math.cos(a * 7) * u; let o, D, R0;     // THE HAKAMA: each leg wide enough for two
        if (u < 0.5) { const k = u / 0.5; o = L.T(k); R0 = lerp(6.8, 9.2, k); D = mix(L.td, L.sh, smo(0.6, 1, k) * 0.5); } else { const k = (u - 0.5) / 0.5; o = L.P(k * 0.72); R0 = lerp(9.2, 12.6, k); D = mix(L.sh, L.td, smo(0.4, 0, k) * 0.5); } D = nrm(D); const X = [D[1], -D[0], 0];
        return add(add(add(o, X, c * R0 * pl), Z, s * R0 * 0.92 * pl), [1, 0, 0], u * u * w * 0.18); }, C.hak, { wrap: true, uv: (i, r) => [i / 28 * 14, (1 - r / 12) * 4.4, 7] });
    }
    cap(hip, S(5, 0, 0), 7, 7, C.robe, Z, 1.25); cap(S(7, 0, 0), S(20, 0, 0), 6.6, 7.6, C.robe, Z, 1.38);
    g.onT(mesh('robe' + C.robe + C.edge + C.under + C.sash, q => {
      grid(q, 12, 8, (i, r) => { const u = r / 8, w2 = lerp(5.6, 0.3, u), z = lerp(-w2, w2, i / 12); return [Math.sqrt(Math.max(1, 64 - z * z * 0.6)) + 0.1, -22.5 + u * 10.5, z]; }, C.under, { ctr: [0, -16, 0], solid: 1, ol: 0 });   // (his undershirt, in the V)
      for (const [s, y, x] of [[1, -9, 8.7], [-1, -11.6, 8.3]]) tube(q, [[2.5, -25, s * 6.6], [7.4, -22, s * 5.6], [x, -16, s * 2.4], [x, y, -s * 3.4]], 1.35, C.edge, { R: 14, round: 1, ol: 0.5 });
      grid(q, 36, 6, (i, r) => { const a = i / 36 * PI2, u = r / 6; return [Math.cos(a) * (8.1 + 0.4 * Math.sin(u * Math.PI)), -1 - u * 8.6, Math.sin(a) * 10.4]; }, (i, r) => r === 0 || r === 6 ? C.edge : C.sash, { wrap: true, ol: 0.8 });   // the wide flat SASH...
      for (const s of [-1, 1]) for (const k of [-1, 1]) ball(q, [-3 + k * 3.6, -5.4 + k * 1.3, s * 11.8], [3.7, 2.7, 2.1], C.sash, { C: 12, R: 8, ol: s > 0 ? 0.8 : 0.8 }); for (const s of [-1, 1]) ball(q, [-3, -5.4, s * 12.8], [2, 2.1, 1.8], C.sashD, { C: 10, R: 8, ol: 0.5 });   // ...and its knot
      // the SWORD across his back
      const a = [-10.5, -36, 11], b = [-11, 14, -12], P = t => mix(a, b, t); tube(q, [P(0.3), P(1)], 3, C.sheath, { R: 3, line: 1, round: 1, mode: 3 }); for (const t of [0.42, 0.96]) tube(q, [P(t), P(t + 0.035)], 3.5, C.edge, { R: 2, line: 1, round: 1, ol: 0.3 }); tube(q, [P(0), P(0.27)], 2.4, u => Math.floor(u * 9) % 2 ? C.wrap : C.sashD, { R: 18, line: 1, round: 1 }); { const D = nrm(sub(b, a)), X = nrm(crs(D, [1, 0, 0])); plate(q, oval(6, 5, 16), P(0.285), X, crs(D, X), 1.6, C.edge, { mode: 3 }); }
    }));
    const t = time * 3.2; for (const [len, dr, z, col, q, wd] of [[25, 24, 2, C.sashD, 2.1, 3.8], [33, 16, -2.5, C.sash, 1.2, 4]]) g.lock([add(hip, [-6, -5, z]), add(hip, [-14, -2 + Math.sin(t + q + 1.2) * 1.5, z * 1.8]), add(hip, [-len * 0.75 + w * 0.6, dr * 0.5 + Math.sin(t + q + 0.8) * 3 - g.wy * 0.4, z * 2.6]), add(hip, [-len + w * 1.1, dr + Math.sin(t + q) * 4 - g.wy, z * 3])], u => wd * (0.55 + 0.9 * u) * (u > 0.93 ? 0.5 : 1), col, { flat: 0.22, ref: Z, R: 14, ol: 1 });   // the sash's tails
    neck(g, skin); const [B, A] = g.arms;
    cap(B.root, B.el, 4.6, 4.2, C.under); cap(mix(B.root, B.el, 0.4), B.el, 4.9, 4.5, C.wrap); cap(B.el, mix(B.el, B.hand, 0.82), 4.5, 4, C.wrap); for (const [p, q] of [[mix(B.root, B.el, 0.45), B.el], [B.el, B.hand]]) for (const k of [0.12, 0.38, 0.64]) cap(mix(p, q, k), mix(p, q, k), 4.95 - k * 0.5, 4.95 - k * 0.5, C.wrapD, add(sub(q, p), [2, 3, 4]), 0.13, 0); cap(B.hand, B.hand, 4.3, 4.3, skin);
    if (A) { cap(A.root, A.el, 6.6, 6.2, C.robe); cap(A.el, A.hand, 4, 3.6, C.under); cap(A.hand, A.hand, 4.4, 4.4, skin); const V = nrm(sub(A.hand, A.el)), L = Math.hypot(...sub(A.hand, A.el)), dn = nrm(add([0, 1, 0], V, -V[1])), sd = crs(V, dn);   // THE WIDE SLEEVE: hangs off his forearm, whichever way it points
      g.cloth(24, 8, (i, r) => { const a = i / 24 * PI2, u = r / 8, c = Math.cos(a), R0 = lerp(6.2, 7, u), hg = (c > 0 ? 9.5 * Math.pow(u, 1.2) : 0) * c; return add(add(add(A.el, V, lerp(-3, L * 0.7, u)), dn, c * R0 + hg), sd, Math.sin(a) * lerp(6, 6.2, u)); }, (i, r) => r === 8 ? C.edge : C.robe, { wrap: true, ol: 1 }); }
    cap(head, head, 12, 12, skin); g.put3(RONINHAIR(C), head); g.put3(mesh('roface' + C.eye, q => { for (const s of [-1, 1]) { for (const [a0, a1, top, bot, R1, col, m] of [[0.2, 0.58, 1.5, 1.1, 12.12, '#f4f1ea', 0], [0.29, 0.43, 1.35, 0.95, 12.2, C.eye, 1]]) grid(q, 10, 6, (i, r) => { const u = i / 10, e = Math.sqrt(Math.max(0.02, 1 - Math.pow(u * 2 - 1, 2))), az = s * lerp(a0, a1, u), y = -1.1 + lerp(-top * Math.min(1, e * 1.1), bot * e, r / 6), R0 = Math.sqrt(R1 * R1 - y * y); return [Math.cos(az) * R0, y, Math.sin(az) * R0]; }, col, { ctr: [0, 0, 0], solid: 1, ol: 0, mode: m }); tube(q, [[12.4, -2.9, s * 1.9], [10, -4.3, s * 7.6]], 0.85, '#4d525c', { R: 3, line: 1, round: 1, ol: 0 }); } tube(q, [[11.2, -6.4, 4], [12.2, -1.6, 5], [11.2, 3.6, 3.4]], 0.6, '#a14a3a', { R: 6, ol: 0, line: 1 }); }), head);
    const T0 = add(head, [-11.4, -9.8, 0]); cap(add(T0, [1.6, 1.4, 0]), add(T0, [-1, -0.8, 0]), 3.8, 3.5, C.sash); [[-30, 14, 0, 5.2, 0, C.hair], [-26, 21, 4.5, 4.2, 0.7, C.hairD], [-28, 18, -4.5, 4.2, 1.4, C.hairD], [-22, 26, 0, 3.6, 2, C.hairD]].forEach(([x, y, z, wd, ph, col]) => { const s = Math.sin(t * 0.8 + ph) * 2; g.lock([T0, add(T0, [-9, -7, z * 0.3]), add(T0, [x * 0.8 + w * 0.5, y * 0.25 + s * 0.4 - g.wy * 0.4, z]), add(T0, [x + w * 1.1, y + s - g.wy, z * 1.4])], spike(wd, 1.4), u => u > 0.74 ? C.ember : col, { flat: 0.7, R: 16, C: 10, uv: (a, u) => [a * 4 + 0.5, u, 2] }); });   // the high tail, its ends still glowing
    if (!g.opts.tint) g.under = () => { const c = Math.cos(g.d.th); drawFlameKingFire({ x: head[0] * c, y: head[1] }, { x: chest[0] * c, y: chest[1] }, f, fig, 'back'); };
  },
  // ---------------- THE OLD MAN: small, light, white hair to his waist - until he powers up ----------------
  oldman(g) {
    const { cap, legA, legB, hip, chest, up, fw, head, look, fig } = g, C = OM_CLOTH, max = look.roshiMax, sk = '#e8c49a', f = fig.face, w = g.wx * f, S = (u, x, z) => add(add(add(hip, up, u), fw, x), Z, z), hr = C.hair;
    for (const L of [legB, legA]) { cap(L.root, L.knee, max ? 8.4 : 7, max ? 8 : 6.8, C.pants); cap(L.knee, L.P(0.66), max ? 8 : 6.8, max ? 7.6 : 6.6, C.pants); cap(L.P(0.7), L.P(0.7), 6.2, 6.2, C.pantsD, L.sh, 0.5); cap(L.P(0.76), L.P(0.9), 3.9, 3.8, C.robe); shoe(g, L, C.shoe, '#3a3740', 3.7, 7.5); }
    if (max) { cap(hip, S(3, 0, 0), 8.6, 8.4, C.pants, Z, 1.25); beef(g, sk, '#a8784c', 16); }
    else {
      torso(g, C.robe, 6.4, 6.8); const kn = [legA, legB].map(L => L.T(0.72)[0] - hip[0]), xf = Math.max(...kn, 5) * 0.8 + 8, xb = Math.min(...kn, -5) * 0.8 - 8, skirt = (len, gr, a0, a1, cols, o = {}) => g.cloth(30, 8, (i, r) => { const a = lerp(a0, a1, i / 30), u = r / 8, c = Math.cos(a), s = Math.sin(a), R0 = 7.6 + gr; return [hip[0] + lerp(c * R0, (c > 0 ? xf : -xb) * c * lerp(1, len / 18, 0.5) + gr * c + w * 0.3 * (c < 0 ? 1 : 0.2), u), hip[1] - 5 + u * (len + 5) - g.wy * 0.25 * u * u, s * lerp(R0 * 1.3, 13 + gr, u)]; }, cols, o);
      skirt(18, 0, 0, PI2, (i, r) => r === 8 ? C.robeD : C.robe, { wrap: true, ctr: add(hip, [0, 6, 0]) }); skirt(12.5, 1.1, 0.55, PI2 - 0.55, (i, r) => i < 2 || i > 28 || r === 8 ? C.gold : C.vest, {});
      g.onT(mesh('omvest', q => { grid(q, 40, 10, (i, r) => { const a = lerp(0.42, PI2 - 0.42, i / 40), u = r / 10, y = -3 - u * 20.5, k = r === 10 ? 0.86 : 1; return [Math.cos(a) * lerp(8.2, 8, u) * k, y, Math.sin(a) * lerp(10.6, 10.9, u) * (r === 10 ? 0.7 : 1)]; }, (i, r) => i < 3 || i > 37 ? C.gold : i > 14 && i < 26 ? C.vestD : C.vest, { ol: 1, ctr: [0, -12, 0] }); tube(q, u => { const a = lerp(0.5, PI2 - 0.5, u); return [Math.cos(a) * 5.2 - 0.4, -25.4 + Math.cos(a) * 1.4, Math.sin(a) * 6]; }, 1.9, C.robe, { R: 20, round: 1, ol: 0.6 }); }));
    }
    const B = belt(g, 4, max ? 9.6 : 9.4, C.sash, 0.36); for (const z of [-2, 2.4]) { const k = add(B, [8.4, 0.5, z]); g.lock([k, add(k, [2.5, 4, z * 0.3]), add(k, [2.5 + w * 0.2, 9, z * 0.7]), add(k, [1.5 + w * 0.4 + Math.sin(time * 2.4 + z) * 0.8, 15.5 - g.wy * 0.4, z])], 2.1, C.sash, { flat: 0.35, ref: Z, R: 8, round: 1 }); } cap(add(B, [8.6, 0, 0.2]), add(B, [8.6, 0, 0.2]), 2.6, 2.6, C.sash);
    for (const J of g.arms) if (max) { bigArm(g, J, sk, 6.8); cap(add(J.root, nrm(sub(J.el, J.root)), 1.5), add(J.root, nrm(sub(J.el, J.root)), 4), 9, 8.4, sk); } else {
      cap(J.el, J.hand, 3.8, 3.4, sk); cap(J.hand, J.hand, 4.2, 4.2, sk); cap(J.root, J.el, 5.6, 6.2, C.robe); cap(J.el, mix(J.el, J.hand, 0.48), 6.2, 7, C.robe); cap(mix(J.el, J.hand, 0.52), mix(J.el, J.hand, 0.52), 7.3, 7.3, C.robeD, sub(J.hand, J.el), 0.3, 0.6);
      if (g.sty > 0.02 && J.sd > 0) { const D = nrm(sub(J.hand, J.el)), N = nrm([D[1], -D[0], 0]), k = g.sty; cap(J.hand, add(add(J.hand, D, 4.5 * k), N, 2.5 * k), 3.6, 3.2, sk, N, lerp(1, 0.6, k)); cap(add(add(J.hand, D, 4.5 * k), N, 2.5 * k), add(add(J.hand, D, 8 * k), N, 6 * k), 3, 2, sk, N, lerp(1, 0.6, k)); } }   // (his lead hand, open)
    neck(g, sk, max ? 6 : 3.7); cap(head, head, 12, 12, sk); g.put3(COMBED(hr), head);
    const t = time, a = Math.sin(t * 3) * 1.4, b = Math.sin(t * 2.3 + 1) * 1.6, uv = k => ({ uv: (q, u) => [q * k + 0.5, u * 0.55 + 0.05, 2], R: 14, C: 10 }), bl = max ? 0.6 : 1, H = (x, y, z) => add(head, [x, y, z]);
    g.mane(hr, 36, { N: 8, sp: 1.6 });   // down his back
    for (const [x, z, l, wd] of [[8, 0, 45, 5], [5.5, 4.6, 37, 4.2], [5.5, -4.6, 37, 4.2], [9.6, 2.6, 33, 3], [9.6, -2.6, 33, 3]]) g.lock([H(x, 5, z), H(x + 5, 5 + l * 0.25 * bl, z), H(x + 4 + a * 0.5 + w * 0.2, l * 0.7 * bl, z * 0.7), H(x + 1 + a + w * 0.5, l * bl - g.wy * 0.5, z * 0.3)], u => wd * (0.85 + 0.5 * u) * Math.pow(1 - u, 0.6) + 0.05, hr, uv(5));   // the BEARD
    for (const s of [-1, 1]) {
      g.lock([H(12.6, 3.2, s * 0.8), H(14.6, 3.4, s * 5), H(12, 14, s * 9), H(12 + a + w * 0.4, 50 * bl - g.wy * 0.5, s * 7.5)], u => 1.9 * Math.pow(1 - u, 0.35) + 0.1, hr, { R: 16, C: 8, ol: 0.8 });   // moustache
      g.lock([H(12, -5.2, s * 1.6), H(12.6, -6.8, s * 6), H(9.5, -4.6, s * 11.5), H(8.5 + b * 0.2, -9, s * 16)], u => 1.6 * Math.pow(1 - u, 0.45) + 0.1, hr, { R: 12, C: 8, ol: 0.4 });   // eyebrows, out past his face and up at the tips
      cap(H(11.8, -2.2, s * 3), H(10.6, -2.6, s * 6.4), 0.8, 0.8, '#2a1e16', null, 1, 0);
    }
  },
  // ---------------- LANCE JR: his father's build, a cropped jacket, yellow boots, a sword over his shoulder - and both arms ----------------
  lancejr(g) {
    const { cap, main, legA, legB, hip, chest, up, fw, head, look, fig } = g, J = look.jrFit, S = (u, x, z) => add(add(add(hip, up, u), fw, x), Z, z);
    for (const L of [legB, legA]) { cap(L.root, L.knee, 6.4, 5.7, J.pants); cap(L.knee, L.P(0.44), 5.7, 6, J.pants); cap(L.P(0.46), L.P(0.46), 6.1, 6.1, J.pantsD, L.sh, 0.35, 0.6); cap(L.P(0.52), L.P(0.9), 5.1, 4.5, J.boot); cap(L.P(0.54), L.P(0.54), 5.7, 5.7, J.bootD, L.sh, 0.28, 0.4); shoe(g, L, J.boot, J.bootD, 4, 7.8); }
    cap(hip, S(6, 0, 0), 6.1, 5.7, J.pants, Z, 1.24); cap(S(7, 0, 0), S(20, 0, 0), 5.7, 6.6, J.tank, Z, 1.36);
    g.onT(mesh('jrjacket' + J.jacket + J.strap, q => {                                            // the JACKET: cropped at the ribs, hanging open, its collar up
      const e = 0.62; grid(q, 40, 10, (i, r) => { const a = lerp(e, PI2 - e, i / 40), u = r / 10, y = -8 - u * 15.4, k = u > 0.86 ? lerp(1, 0.62, (u - 0.86) / 0.14) : 1; return [Math.cos(a) * lerp(8, 7.9, u) * (u > 0.86 ? 0.95 : 1), y, Math.sin(a) * lerp(10.2, 10.8, u) * k]; }, (i, r) => r === 0 || i < 2 || i > 38 ? J.jacketD : J.jacket, { ol: 1, ctr: [0, -14, 0] });
      grid(q, 30, 4, (i, r) => { const a = lerp(0.8, PI2 - 0.8, i / 30), u = r / 4; return [Math.cos(a) * (5.6 + 1.7 * u) - 0.3, -22.5 - u * (4.6 - 1.2 * Math.cos(a)), Math.sin(a) * (6.6 + 1.7 * u)]; }, J.jacketD, { ol: 1 });
      tube(q, [[6.4, -22, -6.4], [9.4, -15, -1], [7.6, -4.5, 6]], 1.35, J.strap, { R: 14, ol: 0.4, line: 1 }); ball(q, [9.6, -14, 0], [1.4, 2.4, 2.4], J.buckle, { C: 12, R: 8, mode: 3, ol: 0.4 });
      if (!JR_SHEATH.none) { const a = [-10.5, -37, 15], b = [-11, 9, -12], P = t => mix(a, b, t), D = nrm(sub(b, a)), X = nrm(crs(D, [1, 0, 0])); tube(q, [P(0.3), P(1)], 3.7, '#5a2f22', { R: 3, line: 1, round: 1, flat: 0.7, ref: X }); tube(q, [P(0.93), P(1.05)], 4, J.steel, { R: 3, line: 1, round: 1, mode: 3, flat: 0.8, ref: X }); }
    })); if (!fig.jrBlade && !JR_SHEATH.none) g.onT(mesh('jrhilt' + J.steel, q => { const a = [-10.5, -37, 15], b = [-11, 9, -12], P = t => mix(a, b, t), D = nrm(sub(b, a)), X = nrm(crs(D, [1, 0, 0])); tube(q, [P(0), P(0.26)], 2.5, u => Math.floor(u * 8) % 2 ? '#7a2d24' : '#5e2019', { R: 16, line: 1, round: 1 }); ball(q, P(-0.02), [3.3, 3.3, 3.3], J.steel, { C: 12, R: 8, mode: 3 }); tube(q, [add(P(0.28), X, -8.5), add(P(0.28), X, 8.5)], 2.2, J.steel, { R: 3, line: 1, round: 1, mode: 3 }); }));
    belt(g, 3.6, 7.9, J.boot, 0.36); g.onT(EMB('jrbuckle' + J.buckle, q => ball(q, [8, -3.6, 0], [1.6, 2.7, 2.7], J.buckle, { C: 12, R: 8, mode: 3, ol: 0.5 }))); neck(g, main, 3.9);
    for (const A of g.arms) { cap(A.root, A.el, 5.3, 4.8, J.jacket); cap(A.el, mix(A.el, A.hand, 0.72), 4.8, 4.6, J.jacket); cap(mix(A.el, A.hand, 0.74), mix(A.el, A.hand, 0.74), 5.1, 5.1, J.jacketD, sub(A.hand, A.el), 0.32, 0.5); cap(mix(A.el, A.hand, 0.7), A.hand, 3.5, 3.5, main); cap(A.hand, A.hand, 4.5, 4.5, main); }
    cap(head, head, 12, 12, main); const ss = !fig.ssg && (fig.transformed || fig.lanceForm);
    if (ss) g.put3(JRSSJ(fig.lanceForm === 2, look.ssjHair || '#ffd23f'), head, undefined, undefined, undefined, 0.5); else g.put3(tinted('curtC', CURTAINS(), fig.ssg ? SSG.hair : fig.ui ? UI.hair : look.jrHair), head, undefined, undefined, undefined, 0.5);
  },
};
// (COLBALIAS's crown: Colby's combed-back cap, turned into one of these meshes)
const SLICKC = () => mesh('slickraw', K => { const M = lhMesh('slick'); for (let w = 0, i = 0; w < M.V.length; w += LNH_F, i++) { const v = M.V; K.V.set([v[w], v[w + 1], v[w + 2], v[w + 3], v[w + 4], v[w + 5], v[w + 6], v[w + 7], v[w + 8], 1, 1, 1, v[w + 9] * 22, v[w + 10], 2], K.nv++ * R3.F); } for (const q of M.I) K.I[K.ni++] = q; });
}
