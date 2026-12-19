// =====================================================================
//  LANCE JR - Lance's son, from an alternate timeline: lavender curtain hair, a cropped indigo jacket, a sword on his back.
//  He borrows his father's kit for now (two arms instead of one), with three differences:
//    - side K is his own BURNING ATTACK instead of the Destructo Disc
//    - no ULTRA INSTINCT: he tops out at SUPER SAIYAN 2 (see lanceTransform)
//    - no comeback (the KO code only gives Super Saiyan God to LANCE himself)
//  (His entry in CHARACTERS is in 04-hunter.js, with everyone else's.)
// =====================================================================
const JR = CHARACTERS.LANCEJR;
for (const k in CHARACTERS.LANCE) if (!(k in JR)) JR[k] = CHARACTERS.LANCE[k];   // (his father's ultimates, throws and forms)
// his skins: the same outfit in other colours (not the usual DARK one - that only shaded his skin, the clothes stayed the same)
CHAR_ALTS.LANCEJR = [{ name: 'CLASSIC', swatch: '#ecbf95', look: { body: '#ecbf95' } }, ...[                    // (his default is his father's BLUE; this one has real skin)
  ['CRIMSON', '#b3262e', '#6d1219', '#b7a3e0'], ['SKY BLUE', '#3f9fe0', '#22618f', '#b7a3e0', '#ecbf95'],
  ['FOREST', '#2f8a4c', '#1a5230', '#b7a3e0'], ['MIDNIGHT', '#2b2f45', '#171a29', '#8f7fd0'], ['WHITE', '#e4e7ee', '#a3a9ba', '#b7a3e0'],
].map(([name, jacket, jacketD, jrHair, body]) => ({ name, swatch: jacket, look: { jrHair, ...(body ? { body } : {}), jrFit: { ...JR.look.jrFit, jacket, jacketD } } }))];
JR.lanceCap = 2;                                                   // (the top of his ladder: SUPER SAIYAN 2)

// ---------------- BURNING ATTACK (side K) ----------------
// A blur of hand signs, fists crossed in front of his face... then both palms thrown open and a ball of golden ki shot out of
// them. It has NO range limit. In the AIR he throws it diagonally DOWN below him. Whoever it hits is STUNNED (armor or not)
// and hangs there - then can't be stunned by it again for a moment, so he can't just keep someone locked in it.
const BURN_ATK = { speed: 1050, r: 25, dmg: 9, stun: 1.5, again: 2, airAngle: 0.7, color: '#ffd94a', laps: 3 };
// the hand signs: [how far through the wind-up, pose]
const JR_LEGS = { legA: [0.6, 0.5], legB: [-0.55, 0.2] };
const BURN_SIGNS = [
  [0.00, pose({ ...JR_LEGS, lean: 0.02, bob: -6, armA: [1.25, -1.75], armB: [0.5, -0.9] })],      // one forearm straight up, the other low
  [0.11, pose({ ...JR_LEGS, lean: 0.05, bob: -6, armA: [0.75, -0.8], armB: [1.35, -1.9] })],      // ...swapped
  [0.22, pose({ ...JR_LEGS, lean: 0.08, bob: -6, armA: [1.6, 0.05], armB: [0.55, -1.2] })],       // an arm swept out straight
  [0.33, pose({ ...JR_LEGS, lean: 0.02, bob: -7, armA: [1.9, -1.9], armB: [0.9, -0.3] })],        // ...back up by his face
  [0.44, pose({ ...JR_LEGS, lean: 0.06, bob: -7, armA: [0.6, -0.6], armB: [1.7, -0.2] })],        // ...the other one out
  [0.55, pose({ ...JR_LEGS, lean: 0.0, bob: -8, armA: [1.75, 1.2], armB: [1.3, -2.1] })],         // elbows out, hands together
  [0.67, pose({ ...JR_LEGS, lean: -0.06, bob: -11, armA: [1.0, -2.05], armB: [1.25, -2.2] })],    // FISTS CROSSED in front of his face
  [0.90, pose({ ...JR_LEGS, lean: -0.16, bob: -13, armA: [0.95, -2.2], armB: [1.2, -2.35] })]];   // ...and held: here it comes
const BURN_THRUST = pose({ lean: 0.22, bob: -12, legA: [0.9, 0.8], legB: [-0.85, 0.2], armA: [1.66, 0.02], armB: [1.46, -0.02] });
const BURN_THRUST_AIR = pose({ lean: 0.5, bob: -4, legA: [0.5, 1.3], legB: [-0.5, 0.9], armA: [0.95, 0.02], armB: [0.78, -0.02] });
JR.moves = { ...LANCE_MOVES,
  sideRanged: { name: 'Burning Attack', startup: 0.56, active: 0.16, endlag: 0.24, landLag: 0.12,
    wind: BURN_SIGNS[0][1], strike: BURN_THRUST,
    fire(f, mult) { burnAttackShot(f, mult); },
    step(f, a, dt) {
      const air = !f.ground;
      if (a.phase === 'startup') {
        const u = clamp(a.t / (this.startup * (a.startupMul || 1)), 0, 1);
        let i = 0; while (i < BURN_SIGNS.length - 1 && u >= BURN_SIGNS[i + 1][0]) i++;
        const from = BURN_SIGNS[Math.max(0, i - 1)][1], into = clamp((u - BURN_SIGNS[i][0]) / 0.05, 0, 1);   // (snaps from sign to sign)
        a.poseOverride = { ...lerpPose(from, BURN_SIGNS[i][1], into), raw: true };
        if (air) { f.vy = Math.min(f.vy, 50); f.vx *= Math.exp(-dt * 4); }                                   // (he hangs there for it)
        if (u > 0.67 && Math.random() < dt * 70) {                                                           // ki drawn into his fists
          const an = Math.random() * Math.PI * 2, x = f.x + f.face * 16, y = f.y - 78;
          particles.push({ x: x + Math.cos(an) * 46, y: y + Math.sin(an) * 46, vx: -Math.cos(an) * 300, vy: -Math.sin(an) * 300, life: 0.14, max: 0.14, size: 2, color: Math.random() < 0.4 ? '#ffffff' : BURN_ATK.color, type: 'bit', grav: 0 });
        }
      } else if (a.phase === 'active') {
        a.poseOverride = { ...(a.burnAir ? BURN_THRUST_AIR : BURN_THRUST), raw: true };
        if (air) f.vy = Math.min(f.vy, 30);
      } else a.poseOverride = null;
      return false;
    } } };

function burnAttackShot(f, mult) {
  const B = BURN_ATK, air = !f.ground, an = air ? B.airAngle : 0;
  if (f.action) f.action.burnAir = air;
  spawnShot(f, { x: air ? 34 : 46, y: air ? -42 : -64, vx: Math.cos(an) * B.speed, vy: Math.sin(an) * B.speed, r: B.r, dmg: B.dmg, base: 130, growth: 0.4, angle: 40, life: 1e6 }, mult);
  Object.assign(projectiles[projectiles.length - 1], { burnAtk: true, noRange: true, color: B.color, trailLen: 7, stun: B.stun, stunKeep: 0, stunHang: true, stunColor: B.color, burnThrough: true });
  const s = projectiles[projectiles.length - 1];
  burst(s.x, s.y, [B.color, '#ffffff'], 20, f.face > 0 ? -an : Math.PI + an, 0.7, 560, { grav: 0 });
  if (air) f.vx -= f.face * 120; else f.vx = -f.face * 110;         // (the kick of it)
  shake = Math.max(shake, 7); sfx.beam(0.6);
}
// it hits something: a pop of golden ki
function burnAttackPop(s) {
  ring(s.x, s.y); burst(s.x, s.y, [BURN_ATK.color, '#ffffff', '#ffb02e'], 34, 0, Math.PI, 620, { grav: 0 });
  shake = Math.max(shake, 8); sfx.blast();
}
// just the ball: white-hot in the middle, gold round it, a soft glow and a short fading tail (no beams off it)
function drawBurnAttack(s) {
  ctx.save();
  s.trail.forEach((t, i) => { const k = (i + 1) / (s.trail.length + 1); ctx.globalAlpha = 0.22 * k; ctx.fillStyle = BURN_ATK.color; ctx.beginPath(); ctx.arc(t.x, t.y, s.r * (0.45 + 0.5 * k), 0, Math.PI * 2); ctx.fill(); });
  ctx.globalAlpha = 1;
  const R = s.r * (1 + 0.05 * Math.sin(time * 45)), g = ctx.createRadialGradient(s.x, s.y, R * 0.7, s.x, s.y, R * 2);
  g.addColorStop(0, 'rgba(255,226,90,0.75)'); g.addColorStop(1, 'rgba(255,205,60,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s.x, s.y, R * 2, 0, Math.PI * 2); ctx.fill();
  const b = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, R);
  b.addColorStop(0, '#ffffff'); b.addColorStop(0.5, '#fffbd8'); b.addColorStop(0.8, '#ffe76a'); b.addColorStop(1, '#f7c21e');
  ctx.fillStyle = b; ctx.beginPath(); ctx.arc(s.x, s.y, R, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// THE CPU: throws it from any distance, and from above when they're on the line it'll take
function jrAI(f, ai, o, adx, dy, toward, oa) {
  if (f.char !== 'LANCEJR' || f.minion || !o || time < (o.burnSafe ?? -9)) return false;
  const line = f.ground ? adx > 230 && adx < 1500 && Math.abs(dy) < 60 && Math.random() < 0.12
                        : dy > 70 && Math.abs(adx - dy / Math.tan(BURN_ATK.airAngle)) < 80 && Math.random() < 0.3;
  if (!line) return false;
  ai.dir = toward; ai.run = false; ai.tapSpc = true; return true;
}

// ---------------- HIS SECOND ARM ----------------
// His father's poses only ever use ONE arm, so the other would just hang there: it guards, or joins in (both hands on a beam,
// both flung back on an aura burst). Only fills in poses that leave it at rest.
function jrArms(p, ps) {
  if (!ps || ps.armB !== NEUTRAL_POSE.armB || ps.grip) return ps;
  const A = ps.armA || NEUTRAL_POSE.armA, m = p.action && p.action.type === 'attack' ? p.action.move : null;
  if ((m && (m.beam || m.auraBurst || m.name === 'Ki Burst' || m.name === 'Tenma Kiai')) || (p.action && /Beam|beamClash/.test(p.action.type))) return { ...ps, armB: [A[0] - 0.12, A[1] - 0.06] };
  return { ...ps, armB: A[0] < 0 ? [0.8, -1.6] : [0.45, -1.8] };
}

// ---------------- HOW HE LOOKS ----------------
// the sword slung across his back (drawn first, behind everything): the hilt over his back shoulder, the scabbard down past his hip
function drawJrSword(hip, shoulder, f, opts, C) {
  const a = { x: shoulder.x - f * 17, y: shoulder.y - 17 }, b = { x: hip.x + f * 11, y: hip.y + 13 };
  const L = Math.hypot(b.x - a.x, b.y - a.y), ux = (b.x - a.x) / L, uy = (b.y - a.y) / L, at = d => [a.x + ux * d, a.y + uy * d];
  const seg = (d0, d1, w, col) => { ctx.strokeStyle = opts.tint || col; ctx.lineWidth = w + (opts.outline || 0); ctx.beginPath(); ctx.moveTo(...at(d0)); ctx.lineTo(...at(d1)); ctx.stroke(); };
  const save = [ctx.strokeStyle, ctx.lineWidth, ctx.lineCap];
  ctx.lineCap = 'butt';
  seg(14, L, 7, sketch ? '#333333' : '#5a2f22'); seg(L - 5, L + 3, 8, C.steel);        // scabbard + its metal tip
  seg(0, 13, 5, sketch ? '#222222' : '#7a2d24');                                       // the wrapped grip
  ctx.lineCap = 'round'; seg(-3, -1, 7, C.steel);                                      // pommel
  ctx.strokeStyle = opts.tint || C.steel; ctx.lineWidth = 4 + (opts.outline || 0);      // guard
  const [gx, gy] = at(14); ctx.beginPath(); ctx.moveTo(gx - uy * 8, gy + ux * 8); ctx.lineTo(gx + uy * 8, gy - ux * 8); ctx.stroke();
  [ctx.strokeStyle, ctx.lineWidth, ctx.lineCap] = save;
}
function jrBoot(hip, leg, f, C, far) { giBoot(hip, leg, f, { blue: far ? C.bootD : C.boot }); }
// black tank, baggy black trousers, yellow boots and belt, the cropped jacket hanging open, the teal strap
function drawJrBody(hip, shoulder, pz, f, LW, C) {
  const ux = (shoulder.x - hip.x) / TORSO, uy = (shoulder.y - hip.y) / TORSO, px = -uy * f, py = ux * f;   // (u: up the spine, p: out of his chest)
  const P = (al, ac) => [hip.x + ux * al + px * ac, hip.y + uy * al + py * ac];
  const path = (pts, close) => { ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(...q) : ctx.moveTo(...q)); if (close) ctx.closePath(); };
  ctx.strokeStyle = C.tank; ctx.lineWidth = LW + 3; line(hip, shoulder);
  ctx.strokeStyle = C.pants; ctx.lineWidth = LW + 3; limb(hip, pz.legA, LEG_UP, LEG_LOW, f); ctx.lineWidth = LW + 1; jrBoot(hip, pz.legA, f, C, false);
  ctx.fillStyle = C.jacket; path([P(TORSO + 3, -8), P(TORSO + 3, 4), P(TORSO - 5, 4.5), P(8, 2.5), P(7, -8.5)], true); ctx.fill();   // the jacket: cropped at the ribs, open at the front
  ctx.strokeStyle = C.jacketD; ctx.lineWidth = 1.6; path([P(TORSO + 2, 4), P(TORSO - 5, 4.5), P(8, 2.5), P(7, -8.5)]); ctx.stroke();
  ctx.strokeStyle = C.strap; ctx.lineWidth = 3.2; path([P(TORSO + 2, -5), P(5, 7)]); ctx.stroke();                                       // the sword's strap
  ctx.fillStyle = C.buckle; ctx.beginPath(); ctx.arc(...P(13, 1.2), 2.1, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = C.boot; ctx.lineWidth = 5; path([P(3, -7.5), P(3, 7.5)]); ctx.stroke();                                             // belt
  ctx.fillStyle = C.buckle; ctx.beginPath(); ctx.arc(...P(3, 4), 2.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = C.jacketD; path([P(TORSO + 7, -7), P(TORSO + 6, 5), P(TORSO - 1, 6), P(TORSO, -8)], true); ctx.fill();               // the popped collar
  ctx.lineWidth = LW;
}
// a bare hand on the end of the sleeve
function jrHand(shoulder, arm, f, grip, col) {
  let x, y;
  if (grip) { x = grip.x; y = grip.y; if (Math.hypot(x - shoulder.x, y - shoulder.y) > 31) { const k = 31 / Math.hypot(x - shoulder.x, y - shoulder.y); x = shoulder.x + (x - shoulder.x) * k; y = shoulder.y + (y - shoulder.y) * k; } }
  else { const [th, b] = arm; x = shoulder.x + (Math.sin(th) * 16 + Math.sin(th - b) * 16) * f; y = shoulder.y + Math.cos(th) * 16 + Math.cos(th - b) * 16; }
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
}
// lavender CURTAINS: parted in the middle, falling either side of his face to his jaw
function drawJrHair(head, f, fig, look, opts, ink) {
  const col = fig.ssg ? SSG.hair : look.jrHair, sw = Math.sin(time * 4) * 0.5 - clamp((fig.vx || 0) * f / 900, -1, 1) * 2.5;
  const X = d => head.x + f * d, Y = d => head.y + d;
  ctx.fillStyle = sketch ? PAPER : opts.tint || col;
  ctx.beginPath(); ctx.moveTo(X(-12 + sw), Y(9));
  ctx.quadraticCurveTo(X(-20), Y(-6), X(-12), Y(-15)); ctx.quadraticCurveTo(X(-4), Y(-22), X(5), Y(-18));
  ctx.quadraticCurveTo(X(14), Y(-20), X(17), Y(-9)); ctx.quadraticCurveTo(X(18.5), Y(-2), X(15 + sw * 0.5), Y(6));       // the front curtain...
  ctx.quadraticCurveTo(X(14), Y(-4), X(7), Y(-12));                                                                        // ...up to the parting
  ctx.quadraticCurveTo(X(5), Y(-4), X(2 + sw * 0.5), Y(5)); ctx.lineTo(X(-1), Y(0));                                        // the near one, over his ear
  ctx.lineTo(X(-4 + sw * 0.6), Y(7)); ctx.lineTo(X(-7), Y(2)); ctx.lineTo(X(-12 + sw), Y(9)); ctx.closePath(); ctx.fill();
  if (opts.tint) return;
  ctx.strokeStyle = sketch ? ink : shade(look.jrHair, 0.62); ctx.lineWidth = sketch ? 2 : 1.3; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();
  if (sketch) return;
  for (const [cx, cy, ex, ey] of [[13, -15, 15, -3], [1, -13, 0, -2], [-5, -14, -5, 2], [-11, -10, -10, 4]]) { ctx.beginPath(); ctx.moveTo(X(5.5), Y(-17)); ctx.quadraticCurveTo(X(cx), Y(cy), X(ex), Y(ey)); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X(-10), Y(-11)); ctx.quadraticCurveTo(X(-5), Y(-16.5), X(1), Y(-15.5)); ctx.stroke();
}
// SUPER SAIYAN: short, EVEN spikes, all about the same size, close to his head and swept the same way (up and back), with his
// centre parting still falling either side of his forehead. Painted back to front: a darker row, then a gold row sitting in the
// gaps between them, then the pale gold bangs. Super Saiyan 2: a touch longer and sharper, with one less loose strand.
// Each lock: [root x, y, pull x, y, pull x, y, tip x, y, half-width]   (from his head, + = the way he faces)
const jrSpike = (root, dir, len, hw) => {                           // (root: where on his scalp, 0 = the top, + = his face; dir: where it points, 0 = up, - = back)
  const ox = Math.sin(root), oy = -Math.cos(root), dx = Math.sin(dir), dy = -Math.cos(dir), x = ox * 10, y = oy * 10 - 1, tx = x + ox * 3 + dx * len, ty = y + oy * 3 + dy * len;
  return [x, y, x + ox * len * 0.4, y + oy * len * 0.4, tx - dx * len * 0.4 - dy * 2.5, ty - dy * len * 0.4 + dx * 2.5, tx, ty, hw];
};
const JR_SSJ = {
  back: [[-1.5, -1.12, 19], [-0.95, -0.84, 22], [-0.4, -0.54, 23], [0.1, -0.22, 22]].map(q => jrSpike(...q, 6.6)),
  mid: [[-2.05, -1.5, 9, 3.4], [-1.65, -1.2, 14, 5], [-1.15, -0.95, 16, 5.6], [-0.6, -0.66, 17, 5.8], [-0.08, -0.36, 17, 5], [0.3, -0.04, 15, 3.2]].map(q => jrSpike(...q)),
  front: [[5, -13, 1, -20, -9, -19, -10, -5, 2.7], [7, -13, 11, -20, 18.5, -17, 17, -4, 2.6], [5.5, -12, 2, -17, -4, -15, -4, -4, 2]] };
function drawJrSsjHair(head, f, fig, look, opts, ink) {
  const two = fig.lanceForm === 2, flat = sketch || opts.tint, gold = sketch ? PAPER : opts.tint || look.ssjHair;
  const C = flat ? { back: gold, mid: gold, front: gold } : { back: '#dca21a', mid: gold, front: '#fff0a0' };
  const line = sketch ? ink : '#7a4f08', wx = clamp((fig.vx || 0) * f / 900, -1, 1) * 5, wy = clamp((fig.vy || 0) / 1400, -1, 1) * 4;
  const N = 14, X = x => head.x + f * x, Y = y => head.y + y;
  const lock = (q, i, part) => {
    const fr = part === 'front', g = fr ? 1 : (two ? 1.15 : 1) * (1 + 0.03 * Math.sin(time * 8 + i * 2.3)), hw = q[8] * (two && !fr ? 0.88 : 1), sway = Math.sin(time * 9 + i * 1.9) * (fr ? 0.5 : 0.9);
    const p = k => [q[0] + (q[k] - q[0]) * g, q[1] + (q[k + 1] - q[1]) * g], P = [p(0), p(2), p(4), p(6)], A = [], B = [], mid = [];
    for (let n = 0; n <= N; n++) {
      const t = n / N, u = 1 - t, e = t * t * (fr ? 0.35 : 1);
      const at = d => u * u * u * P[0][d] + 3 * u * u * t * P[1][d] + 3 * u * t * t * P[2][d] + t * t * t * P[3][d];
      const dv = d => u * u * (P[1][d] - P[0][d]) + 2 * u * t * (P[2][d] - P[1][d]) + t * t * (P[3][d] - P[2][d]);
      const x = at(0) - (wx - sway) * e, y = at(1) - wy * e + sway * 0.4 * e, dx = dv(0), dy = dv(1), l = Math.hypot(dx, dy) || 1;
      const w = hw * Math.pow(1 - t, 0.75) * (0.8 + 0.75 * t);                    // full through the middle, then a fine tip
      A.push([x - dy / l * w, y + dx / l * w]); B.push([x + dy / l * w, y - dx / l * w]); mid.push([x + dy / l * w * 0.3, y - dx / l * w * 0.3]);
    }
    ctx.beginPath(); [...A, ...B.reverse()].forEach((v, n) => n ? ctx.lineTo(X(v[0]), Y(v[1])) : ctx.moveTo(X(v[0]), Y(v[1])));   // (left open at the root, so it grows out of the hair under it)
    ctx.fillStyle = C[part]; ctx.fill();
    if (opts.tint) return;
    ctx.strokeStyle = line; ctx.lineWidth = fr ? 1.1 : 1.3;
    const edge = [...A, ...B], cut = fr ? 1 : part === 'mid' ? 5 : 2;                 // (no ink round the root: it melts into the hair it grows from)
    ctx.beginPath(); for (let n = cut; n < edge.length - cut; n++) n > cut ? ctx.lineTo(X(edge[n][0]), Y(edge[n][1])) : ctx.moveTo(X(edge[n][0]), Y(edge[n][1])); ctx.stroke();
    if (sketch) return;
    const strand = (a, b, col, w) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); for (let n = a; n <= b; n++) n > a ? ctx.lineTo(X(mid[n][0]), Y(mid[n][1])) : ctx.moveTo(X(mid[n][0]), Y(mid[n][1])); ctx.stroke(); };
    if (part === 'back') strand(4, 11, '#b98210', 1.1); else if (part === 'mid') strand(3, 10, '#fff6bd', 1.5); else strand(3, 11, '#e2b23a', 0.9);
  };
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  JR_SSJ.back.forEach((q, i) => lock(q, i, 'back'));
  ctx.beginPath(); ctx.moveTo(X(-10), Y(7)); ctx.quadraticCurveTo(X(-17), Y(-5), X(-9), Y(-13)); ctx.quadraticCurveTo(X(2), Y(-18), X(12), Y(-9));   // the scalp: down to his nape...
  ctx.quadraticCurveTo(X(10), Y(-11), X(6), Y(-12)); ctx.quadraticCurveTo(X(-1), Y(-9), X(-4), Y(2)); ctx.lineTo(X(-6.5), Y(-1)); ctx.closePath();      // ...and round his hairline, with a short sideburn
  ctx.fillStyle = gold; ctx.fill(); if (!opts.tint) { ctx.strokeStyle = line; ctx.lineWidth = 1.1; ctx.stroke(); }
  JR_SSJ.mid.forEach((q, i) => lock(q, 10 + i, 'mid'));
  JR_SSJ.front.forEach((q, i) => { if (!(two && i > 1)) lock(q, 20 + i, 'front'); });
  ctx.restore();
}
