'use strict';
// ---------------- COLBALIAS: TSUKUYOMI, IN 2.5D (his GRAB ultimate) ----------------
// The same genjutsu as the flat one (08-transforms.js), shot for shot, but solid: the EYE opens in the dark, its three tomoe whirl into the pinwheel
// and it drags you in. Inside: a blood-red sky, black clouds racing, a black moon with a burning rim, crows - and everything alive drained to black
// and white. The ground's black tar and it takes them a lurch at a time, down to the waist. The METEOR lands. The moon opens: it was the eye all
// along. It comes down, swallows everything, and the illusion cracks like glass. HOUR 72 / 72.
// Drawing only: the timing, the damage and the launch are still TSUKU / stepTsukuyomi in 08-transforms.js. (The kit: 50-intro-kit-3d.js.)
// (No WebGL, SKETCH or PIXEL mode: the flat drawing.)
const TSU3 = { bad: false };
{
const { add, sub, nrm, mix, smo, grid, ball, tube, plate, PI2 } = R3.kit, put = IK3.put;
const ok = () => !TSU3.bad && !pixelMode && IK3.ok();
const BLK = '#0b0203', TAR = '#160405', BLOOD = '#b3200f', HOT = '#ff3a22', LAVA = '#ffa82e';
const ENV = { L: [-0.45, -0.75, 0.5], dk: '#7a3038', fog: '#a81c0e', from: 700, to: 4200, thick: 0.9, ink: '#050001', w: 2.6, rim: '#ff2a18', rimA: 0.4 };
const NOFOG = { ...ENV, from: 1e6, to: 2e6 }, EYEENV = { ...NOFOG, L: [-0.2, -0.3, 1], dk: '#ffffff', w: 0, rim: null };

// ================ THE EYE ================
function tomoe(c, r) {                                                          // one ring, three commas chasing each other round it
  c.strokeStyle = 'rgba(10,2,2,0.85)'; c.lineWidth = r * 0.035; c.beginPath(); c.arc(0, 0, r * 0.6, 0, PI2); c.stroke();
  c.fillStyle = '#080203'; c.beginPath(); c.arc(0, 0, r * 0.19, 0, PI2); c.fill();
  for (let i = 0; i < 3; i++) { c.save(); c.rotate(i / 3 * PI2); c.translate(r * 0.6, 0); c.beginPath(); c.arc(0, 0, r * 0.135, 0, PI2); c.fill();
    c.beginPath(); c.moveTo(r * 0.135, 0); c.bezierCurveTo(r * 0.15, r * 0.2, r * 0.02, r * 0.33, -r * 0.17, r * 0.36); c.bezierCurveTo(-r * 0.05, r * 0.26, -r * 0.04, r * 0.16, -r * 0.1, r * 0.09); c.closePath(); c.fill(); c.restore(); }
}
const eyeT = kind => IK3.tex('tsuEye' + kind, 1024, 1024, c => {
  const moon = kind === 'moon', r = moon ? 500 : 158; c.fillStyle = moon ? '#0a0203' : '#eadfd4'; c.fillRect(0, 0, 1024, 1024); c.translate(512, 512);
  if (!moon) { const s = c.createRadialGradient(0, 0, 190, 0, 0, 440); s.addColorStop(0, 'rgba(120,40,40,0)'); s.addColorStop(1, 'rgba(110,30,34,0.5)'); c.fillStyle = s; c.fillRect(-512, -512, 1024, 1024); }
  if (kind !== 'tomoe') drawSharingan(c, 0, 0, r, 0, 1);
  else { const g = c.createRadialGradient(0, 0, r * 0.1, 0, 0, r); g.addColorStop(0, '#f01c1c'); g.addColorStop(0.75, '#b80a0a'); g.addColorStop(1, '#5a0000'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, PI2); c.fill(); tomoe(c, r); c.strokeStyle = '#0a0a0a'; c.lineWidth = r * 0.09; c.beginPath(); c.arc(0, 0, r, 0, PI2); c.stroke(); }
});
const ballM = () => IK3.mesh('tsuBall', K => grid(K, 36, 28, (i, r) => { const a = (i / 36 - 0.5) * Math.PI, e = (0.5 - r / 28) * Math.PI; return [Math.sin(a) * Math.cos(e), -Math.sin(e), Math.cos(a) * Math.cos(e)]; }, '#ffffff',
  { ol: 0, ctr: [0, 0, 0], uv: (i, r) => { const a = (i / 36 - 0.5) * Math.PI, e = (0.5 - r / 28) * Math.PI; return [0.5 + 0.5 * Math.sin(a) * Math.cos(e), 0.5 - 0.5 * Math.sin(e), 9]; } }));
function lids(open, k) {                                                         // the lids: a wide almond of light in the dark, a wet red edge to it, lashes
  const w = W * 0.4 * k, u = H * 0.5 * open * k, d = H * 0.4 * open * k, x = W / 2, y = H / 2, L = x - w, R = x + w, up = c => c.bezierCurveTo(x - w * 0.5, y - u, x + w * 0.42, y - u, R, y - 6), dn = c => c.bezierCurveTo(x + w * 0.5, y + d, x - w * 0.45, y + d, L, y + 10 * open);
  ctx.save(); const g = ctx.createRadialGradient(x, y, 60, x, y, W * 0.62 * k); g.addColorStop(0, '#2a0c0c'); g.addColorStop(0.6, '#120405'); g.addColorStop(1, '#000000');
  ctx.beginPath(); ctx.rect(-OX - 60, -OY - 60, SW + 120, SH + 120); ctx.moveTo(L, y + 10 * open); up(ctx); dn(ctx); ctx.fillStyle = g; ctx.fill('evenodd');
  ctx.beginPath(); ctx.moveTo(L, y + 10 * open); up(ctx); dn(ctx); ctx.save(); ctx.clip(); const s = ctx.createLinearGradient(0, y - u * 0.75, 0, y - u * 0.1); s.addColorStop(0, 'rgba(20,0,0,0.85)'); s.addColorStop(1, 'rgba(20,0,0,0)'); ctx.fillStyle = s; ctx.fillRect(L, y - u, w * 2, u); ctx.strokeStyle = '#8c1a14'; ctx.lineWidth = 16 * k; ctx.stroke(); ctx.restore();   // (the lid's shadow across it)
  ctx.lineCap = 'round'; ctx.strokeStyle = '#000'; ctx.lineWidth = 15 * k; ctx.beginPath(); ctx.moveTo(L, y + 10 * open); up(ctx); ctx.stroke(); ctx.lineWidth = 6 * k; ctx.beginPath(); ctx.moveTo(R, y - 6); dn(ctx); ctx.stroke();
  ctx.fillStyle = '#000'; for (let i = 0; i < 9; i++) { const q = 0.12 + i * 0.095, m = 1 - q, px = m * m * m * L + 3 * m * m * q * (x - w * 0.5) + 3 * m * q * q * (x + w * 0.42) + q * q * q * R, py = y - 3 * m * q * u, dx = (q - 0.5) * 60 * k, l = (26 + 14 * Math.sin(i * 2)) * k; ctx.beginPath(); ctx.moveTo(px - 9 * k, py + 2); ctx.quadraticCurveTo(px + dx * 0.4, py - l * 0.6, px + dx, py - l); ctx.quadraticCurveTo(px + dx * 0.6, py - l * 0.3, px + 9 * k, py + 2); ctx.fill(); }
  ctx.strokeStyle = 'rgba(120,30,26,0.55)'; ctx.lineWidth = 5 * k; ctx.beginPath(); ctx.moveTo(L + w * 0.1, y - u * 0.42); ctx.bezierCurveTo(x - w * 0.5, y - u * 1.18, x + w * 0.42, y - u * 1.18, R + w * 0.06, y - u * 0.3); ctx.stroke(); ctx.restore();   // (the fold over it)
}
const facing = at => { const d = nrm(sub(IK3.C.eye, at)); return { rx: -Math.asin(clamp(d[1], -1, 1)), ry: -Math.atan2(d[0], d[2]) }; };
const moon = (at, r, wake, roll) => put(ballM(), at, { ...facing(at), s: r, rz: roll, tex: eyeT('moon'), line: 0, tint: '#070001', tk: 1 - wake });

// ================ THE WORLD IN THERE ================
const floorM = () => IK3.floor('tsuFloor', 14000, 14000, '#2a0505', 13, 0);
const veinsM = () => IK3.mesh('tsuVeins', K => {                                 // red veins running off through the black ground
  for (let i = 0; i < 34; i++) { let a = i / 34 * PI2 + hash(i) * 0.3, x = Math.cos(a) * 210, z = Math.sin(a) * 210; const P = [[x, -1.5, z]]; for (let j = 0; j < 9; j++) { a += (hash(i * 7 + j) - 0.5) * 0.7; const s = 90 + 130 * hash(i * 3 + j); x += Math.cos(a) * s; z += Math.sin(a) * s; P.push([x, -1.5, z]); } tube(K, P, u => 4.5 * (1 - u) + 0.6, i % 3 ? '#7c120c' : '#c02414', { C: 4, R: 18, line: 1, mode: 1, ol: 0, flat: 0.25, ref: [0, 1, 0] }); }
});
const poolM = () => IK3.mesh('tsuPool', K => grid(K, 48, 8, (i, r) => { const a = i / 48 * PI2, u = r / 8, q = 200 * u * (1 + 0.07 * Math.sin(a * 5) + 0.05 * Math.sin(a * 9 + 1)); return [Math.cos(a) * q, -2.5 - 4 * Math.sin(u * 14) * (1 - u), Math.sin(a) * q]; }, BLK, { wrap: true, ol: 0, mode: 11, ctr: [0, 400, 0] }));
const lipM = T => IK3.dyn('tsuLip', K => grid(K, 32, 6, (i, r) => { const a = i / 32 * Math.PI, u = r / 6, q = 16 + 46 * u, h = 17 * Math.sin(u * Math.PI) * (0.8 + 0.28 * Math.sin(a * 5 + T * 6)); return [Math.cos(a) * q, -4 - h, Math.sin(a) * q * 0.9]; }, BLK, { ol: 0, mode: 11, ctr: [0, 60, 0] }));   // (the tar heaped up in front of them)
const armM = () => IK3.mesh('tsuTendril', K => tube(K, u => [10 * Math.sin(u * 5), -u * 100, 6 * Math.cos(u * 4)], u => 8 * Math.pow(1 - u, 0.7) + 0.6, BLK, { C: 7, R: 16, mode: 11 }));   // a rope of tar, reaching up
const MR = 235, rr = (a, b) => MR * (0.9 + 0.07 * Math.sin(a * 3 + b * 4) + 0.06 * Math.sin(a * 5 - b * 7 + 2) + 0.05 * Math.sin(b * 11 + a)), onRock = (a, b, k = 1) => { const q = rr(a, b) * k; return [Math.sin(b) * Math.cos(a) * q, -Math.cos(b) * q, Math.sin(b) * Math.sin(a) * q]; };
const rockM = () => IK3.mesh('tsuMeteor', K => {                                // THE METEOR: black rock, red-hot in the cracks
  grid(K, 30, 20, (i, r) => onRock(i / 30 * PI2, r / 20 * Math.PI, 1 + 0.09 * (hash((i % 30) * 7.1 + (r % 20) * 3.3) - 0.5)), '#3a1a16', { wrap: true, mode: 8, ctr: [0, 0, 0], uv: () => [0, 0, 8] });
  for (let k = 0; k < 18; k++) { let a = hash(k * 8.8) * PI2, b = 0.5 + hash(k * 3.7) * 2.1; const P = [onRock(a, b, 1.03)]; for (let j = 0; j < 5; j++) { a += (hash(k * 5 + j) - 0.5) * 0.8; b = clamp(b + (hash(k * 9 + j) - 0.45) * 0.5, 0.2, 2.9); P.push(onRock(a, b, 1.03)); } tube(K, P, u => 6.5 * (1 - u) + 1.2, k % 3 ? LAVA : '#ff5a1e', { C: 6, R: 14, line: 1, mode: 1, ol: 0 }); }
});
const craterM = () => IK3.mesh('tsuCrater', K => grid(K, 40, 6, (i, r) => { const a = i / 40 * PI2, u = r / 6, q = 200 + 260 * u; return [Math.cos(a) * q, -84 * Math.sin(Math.pow(u, 0.6) * Math.PI) * (0.75 + 0.5 * hash((i % 40) * 2.3)), Math.sin(a) * q]; }, (i, r) => r % 2 ? '#3a0d08' : '#1f0605', { wrap: true, mode: 8, ctr: [0, 200, 0], uv: () => [0, 0, 8] }));
const crowM = () => IK3.mesh('tsuCrow', K => { ball(K, [0, 0, 0], [17, 6, 6], BLK, { C: 10, R: 7, mode: 1 }); ball(K, [16, -3, 0], [6.5, 5, 5], BLK, { C: 8, R: 6, mode: 1 }); tube(K, [[20, -3, 0], [30, -1, 0]], u => 2.2 * (1 - u) + 0.2, BLK, { C: 5, R: 3, line: 1, mode: 1 }); plate(K, [[-12, -3], [-34, -8], [-31, 0], [-34, 8], [-12, 3]], [0, 0, 0], [1, 0, 0], [0, 0, 1], 1.5, BLK, { mode: 1 }); });
const wingM = s => IK3.mesh('tsuWing' + s, K => plate(K, [[11, 2], [16, 26], [6, 52], [1, 44], [-3, 50], [-6, 38], [-11, 42], [-11, 26], [-16, 28], [-11, 2]].map(([x, z]) => [x, z * s]), [0, -2, 0], [1, 0, 0], [0, 0, 1], 1.5, BLK, { mode: 1 }));
function crow(p, yaw, s, t) { const fl = 0.15 + 0.75 * Math.sin(t); put(crowM(), p, { ry: yaw, s, line: 0 }); for (const q of [-1, 1]) put(wingM(q), p, { ry: yaw, rx: -q * fl, s, line: 0 }); }
const MOONAT = [900, -1150, -2700], HIM = [330, 0, -250];

// ================ THE CAMERA: a wide reveal, in close on every lurch, then up at the meteor ================
function camera(T, C, head) {
  const last = C.stabs[C.stabs.length - 1] + C.lunge + 0.45;
  if (T < C.stabs[0] - 0.15) { const u = easeOut(clamp((T - C.eye) / 0.6, 0, 1)); return IK3.shot([lerp(260, 120, u), lerp(-330, -190, u), 0], lerp(0.6, 0.95, u), lerp(-0.5, -0.24, u), 0.05, 640); }   // the whole place, the moon over them
  if (T < last) {
    let i = 0; while (i + 1 < C.stabs.length && T >= C.stabs[i + 1] - 0.15) i++; const t = T - C.stabs[i] + 0.15, side = i % 2 ? 1 : -1;
    if (i === 2 || i === 5) return IK3.shot([150, -150, -90], 1.25 + 0.1 * t, side * -0.16 + 0.05 * t, 0.03, 640);                                          // the two of them: him, watching it happen
    if (i % 2) return IK3.shot([0, -28, 0], 2.7 + 0.25 * t, 0.45 * side + 0.12 * t, 0.36, 640);                                                             // the ground taking them
    return IK3.shot([0, head, 0], 4.1 + 0.4 * t, 0.3 * side - 0.1 * t, 0.03, 640);                                                                           // their FACE
  }
  if (T < C.mass) { const u = clamp((T - last) / (C.mass - last), 0, 1), e = smo(0, 0.45, u), b = smo(0.72, 1, u); return IK3.cam([lerp(90, 210, b), -34 - 60 * b, lerp(330, 640, b)], mix(mix([0, -60, 0], [150, -330, -300], e), [0, -130, 0], b), 560); }   // from down in the tar: here it comes
  const t = T - C.mass; return IK3.shot([90, -210, 0], lerp(0.62, 0.5, easeOut(clamp(t / 1.2, 0, 1))), -0.1 - 0.1 * t, 0.06, 640);
}

// ================ DRAWING IT ================
const BW = 'grayscale(1) contrast(1.35) brightness(1.3)';
function someone(p, at, s, yaw, ps, clipY, filter) {                            // the real fighter (their own skin and form), stood in that world. clipY: nothing of them below here
  const q = IK3.P(at); if (!q.on) return; const g = figureOf(p), th = IK3.turn(yaw), face = Math.cos(th) >= 0 ? 1 : -1;
  const fig = { ...g, x: 0, y: 0, vx: 0, vy: 0, face, squash: 0, pose: ps, ...(p.char === 'COLBY' ? { noScythe: true } : {}) }; if (g.d3) fig.d3 = { ...g.d3, f: face, th, w: 0, up: 0, still: false };
  ctx.save(); if (clipY !== undefined) { ctx.beginPath(); ctx.rect(-4000, -4000, 9000, 4000 + clipY); ctx.clip(); } if (filter) ctx.filter = filter; ctx.translate(q.x, q.y); ctx.scale(s * q.k, s * q.k);
  drawFigure(fig, { tint: FIG_OUTLINE_COLOR, outline: FIG_OUTLINE }); drawFigure(fig, {}); ctx.restore();
}
const fill = (c, a) => { if (a <= 0) return; ctx.save(); ctx.globalAlpha = Math.min(1, a); ctx.fillStyle = c; ctx.fillRect(-OX - 60, -OY - 60, SW + 120, SH + 120); ctx.restore(); };
function sky(T) {
  const hz = clamp(IK3.P(add(IK3.C.eye, nrm([IK3.C.cf[0], 0, IK3.C.cf[2]]), 9000)).y, -OY - 400, H + OY + 400), g = ctx.createLinearGradient(0, hz - 900, 0, hz + 20);
  g.addColorStop(0, '#3a0203'); g.addColorStop(0.4, '#7c0d08'); g.addColorStop(0.8, '#c4240f'); g.addColorStop(1, '#ee4a22'); ctx.fillStyle = g; ctx.fillRect(-OX - 60, -OY - 60, SW + 120, SH + 120);
}
function opening(k) {                                                           // THE EYE OPENS: tomoe whirling, faster, into the pinwheel - and in you go
  fill('#000000', clamp(k / 0.12, 0, 1)); const zoom = Math.pow(clamp((k - 0.66) / 0.3, 0, 1), 2.2), open = easeOut(clamp((k - 0.08) / 0.3, 0, 1)), morph = clamp((k - 0.42) / 0.16, 0, 1), spin = 1.2 * k + k * k * 22; IK3.cam([0, 0, lerp(1080, 560, zoom)], [0, 0, 0], 640);
  fill('#ac7e7b', 1);   put(ballM(), [0, 0, 0], { s: 480, rz: spin, tex: eyeT('tomoe'), line: 0 }); if (morph > 0) put(ballM(), [0, 0, 0], { s: 481.5, rz: spin * 1.3, tex: eyeT('wheel'), line: 0, al: Math.min(0.999, morph) }); IK3.show(EYEENV); lids(open, 1 + 3 * zoom);
  FX3.glow(W / 2, H / 2, 420, 300, '#ff1a10', 0.35 * open * morph); fill('#960000', 0.6 * (k - 0.7) / 0.3); fill('#ffffff', (k - 0.9) / 0.1);
}
function world(f, a, T) {
  const C = TSUKU, v = a.victim, sm = figureOf(v).sizeMul || 1, hit = T >= C.mass, ht = T - C.mass, jolt = a.jolt || 0;
  let sunk = 0; for (const s of C.stabs) sunk += easeOut(clamp((T - s - C.lunge) / 0.25, 0, 1)); const S = 1.15, depth = 100 * S * sm * (0.05 + 0.058 * sunk), head = depth - 88 * S * sm;
  camera(T, C, head); const shk = hit ? Math.max(0, 1.1 - ht) * 20 : jolt * 14; ctx.translate(Math.sin(T * 97) * shk * 0.5, Math.cos(T * 83) * shk * 0.5); sky(T);
  // the moon: black, with a burning rim... until the meteor lands. Then it opens
  const wake = clamp(ht / 0.45, 0, 1), sw = clamp((T - C.swallow) / (C.back - C.swallow - 0.35), 0, 1), mq = IK3.P(MOONAT), MRd = 330 * (1 + 0.25 * (hit ? easeOut(wake) : 0));
  if (mq.on && !sw) { FX3.glow(mq.x, mq.y, 1150 * mq.k, 1150 * mq.k, '#ff3018', 0.75); FX3.glow(mq.x, mq.y, 560 * mq.k, 560 * mq.k, '#ffb08a', 0.7); moon(MOONAT, MRd, hit ? wake : 0, T * 1.6); }
  // black clouds, racing: long flat rags of them, layer over layer
  for (let i = 0; i < 20; i++) { const far = i % 3, z = -3100 - far * 700, L = 8400, x = ((hash(i * 3.3) * L + T * (260 + 190 * far)) % L) - L / 2; put(IK3.cloud(i % 5, i % 2 ? '#1a0204' : '#2c0406'), [x, -820 - 190 * (i % 6) - 260 * hash(i * 5.7), z], { sx: 7 + 4 * hash(i), sy: 0.75 + 0.35 * hash(i * 2), sz: 1.4, line: 0 }); }
  IK3.show({ ...NOFOG, rimA: 0 });
  put(floorM(), [0, 0, 0], { line: 0 }); put(veinsM(), [0, 0, 0], { line: 0 });
  if (!hit) put(poolM(), [0, 0, 0], { ry: -T * 0.8, line: 0 }); else { put(craterM(), [0, 0, 0]); put(rockM(), [0, -95, 0], { rz: 0.5, rx: 0.3 }); }
  const mu = clamp((T - C.swarm + 0.45) / (C.mass - C.swarm + 0.45), 0, 1), mp = mix([1050, -2500, -2300], [0, -150, 0], Math.pow(mu, 1.7)); if (!hit && mu > 0) put(rockM(), mp, { rx: T * 1.6, rz: T * 1.1 });
  if (!hit && mu > 0) { IK3.trail(mp, add(mp, nrm([1050, -2350, -2300]), 1700), MR * 2.1, '#ff5a1e', 0.95); IK3.glow(mp, MR * 1.6, '#ff6a2a', 0.45); }
  IK3.show(ENV);
  { const q = IK3.P([MOONAT[0] * 0.55, 0, -1300]); if (q.on && !sw) FX3.glow(q.x, q.y, 620 * q.k, 46 * q.k + 8, '#ff4a28', 0.55); }                          // (its light lying on the wet ground)
  if (!hit) for (let k = 0; k < 4; k++) { const u = (T * 0.55 + k / 4) % 1; IK3.ring([0, -4, 0], 50 + 230 * u, 5, HOT, 0.75 * (1 - u)); }                    // the tar rippling out from them
  if (!hit && mu > 0.35) { const q = IK3.P([0, -2, 0]); ctx.fillStyle = `rgba(0,0,0,${0.6 * (mu - 0.35)})`; ctx.beginPath(); ctx.ellipse(q.x, q.y, 420 * mu * q.k, 90 * mu * q.k, 0, 0, PI2); ctx.fill(); }   // its shadow, spreading
  // HIM: standing on top of the tar, not sinking at all. Just looking - then one arm goes up, and the sky answers
  if (IK3.P(HIM).z > 60 && !(hit && ht > 0.25)) { const c = Math.sin(T * 1.9), up = smo(C.swarm - 0.7, C.swarm - 0.1, T), j = clamp(jolt * 4, 0, 1); IK3.ring([HIM[0], -3, HIM[2]], 34 + 60 * ((T * 0.5) % 1), 3, HOT, 0.6 * (1 - (T * 0.5) % 1));
    someone(f, HIM, 1.15, Math.PI * 0.74, pose({ lean: 0.03 + 0.03 * c + 0.05 * j, bob: -2 + 1.5 * c, legA: [0.26, 0.12], legB: [-0.24, 0.12], armA: [lerp(0.2 + 0.05 * c + 0.9 * j, 2.95, up), lerp(-0.35 - 0.4 * j, -0.08, up)], armB: [-0.18 - 0.05 * c, -0.3] }), undefined, BW); }
  // THEM: thrashing, arms clawing up out of it, going down
  if (!hit) {
    const w = Math.sin(T * 13), w2 = Math.sin(T * 10.3 + 1), w3 = Math.sin(T * 6.1), q = IK3.P([0, 0, 0]);
    for (let i = 0; i < 4; i++) { const b = -Math.PI / 2 + (i - 1.5) * 0.7; put(armM(), [Math.cos(b) * 58, 6, Math.sin(b) * 46], { ry: i * 2, rz: -0.35 * Math.cos(b) + 0.12 * Math.sin(T * 3 + i), s: (0.35 + 0.09 * sunk) * (0.8 + 0.4 * hash(i)), wave: [7, 3, 5, 1], line: 0 }); } IK3.show(NOFOG);   // (ropes of tar behind them...)
    const ps = pose({ lean: -0.12 + 0.2 * w3 - 0.3 * jolt, bob: 1.5 * w, legA: [0.3 + 0.15 * w, 0.5], legB: [-0.3 - 0.1 * w2, 0.4], armA: [2.3 + 0.55 * w, -0.8 + 0.4 * w2], armB: [-2.1 + 0.5 * w2, 0.9 - 0.4 * w] });
    someone(v, [Math.sin(T * 80) * 3 * jolt, depth, 0], S, 0.35 + 0.35 * w3, ps, q.y + 2 * q.k, BW);
    const e = IK3.C.eye; put(lipM(T), [0, 0, 0], { ry: -Math.atan2(e[0], e[2]), line: 0 }); for (const s of [-1, 1]) put(armM(), [s * 44, 8, 30], { ry: s, rz: s * -0.5 + 0.15 * Math.sin(T * 4 + s), s: 0.22 + 0.055 * sunk, wave: [6, 3, 6, 1], line: 0 });   // (...and in front)
    for (let i = 0; i < 9; i++) { const b = i / 9 * PI2 + T * 3, h = Math.max(0, Math.sin(T * 6 + i * 2.1)); put(IK3.rock(i % 3, BLK), [Math.cos(b) * 50, -8 - 26 * h * (0.4 + 3 * jolt), Math.abs(Math.sin(b)) * 36], { s: 0.06 + 0.05 * hash(i), line: 0 }); } IK3.show(NOFOG);
  } else {
    if (ht < 1) { IK3.ring([0, -6, 0], 160 + 1500 * easeOut(ht), 90 * (1 - ht) + 4, '#ffd2a0', 1 - ht); IK3.ring([0, -6, 0], 100 + 950 * easeOut(ht), 60 * (1 - ht) + 3, HOT, 0.9 * (1 - ht)); }
    for (let i = 0; i < 26; i++) { const b = hash(i * 2.2) * PI2, sp = 380 + 620 * hash(i * 3.9), up = 700 + 900 * hash(i * 5.3), y = -40 - up * ht + 1050 * ht * ht; if (y > 0) continue; put(IK3.rock(i % 4, i % 4 ? '#2a0f0c' : '#ff6a2a'), [Math.cos(b) * (220 + sp * ht), y, Math.sin(b) * (220 + sp * ht)], { s: 0.3 + 0.6 * hash(i * 7), rx: T * 6 + i, rz: T * 4 }); }
    for (let i = 0; i < 16; i++) { const b = i / 16 * PI2, e = easeOut(clamp(ht / 1.1, 0, 1)), r = 260 + 420 * e; put(IK3.cloud(i % 5, i % 2 ? '#4a1410' : '#2a0a08'), [Math.cos(b) * r, -30 - 110 * e * hash(i * 3), Math.sin(b) * r], { s: (0.6 + 0.8 * e) * (1 - 0.8 * smo(0.35, 0.95, ht)), ry: i, line: 0 }); } IK3.show(ENV);
    IK3.glow([0, -120, 0], 420 * Math.max(0, 1 - ht), '#ff8a4a', Math.max(0, 1 - ht * 1.4));
  }
  // the CROWS: wheeling round the lot of it (and scattering when it lands)
  for (let i = 0; i < 13; i++) { const b = i / 13 * PI2 + hash(i) + T * (0.75 + 0.3 * hash(i * 2)), r = 330 + 420 * hash(i * 4.4) + (hit ? 900 * ht : 0), p = [Math.cos(b) * r, -230 - 330 * hash(i * 6.1) - 30 * Math.sin(T * 2 + i) - (hit ? 500 * ht : 0), Math.sin(b) * r - 200]; if (IK3.P(p).z > 150) crow(p, b + Math.PI / 2, 0.95 + 0.4 * hash(i), T * 13 + i * 2); } IK3.show(NOFOG);
  if (sw > 0) {                                                                 // and the moon comes down for all of it
    fill('#000000', 0.55 * sw); const e = sw * sw, C0 = IK3.C, z = lerp(2900, 268, Math.pow(sw, 0.6)), from = IK3.P(MOONAT), at = IK3.un(lerp(clamp(from.x, 0, W), W / 2, easeOut(sw)), lerp(clamp(from.y, 60, H), H / 2, easeOut(sw)), z);
    const q = IK3.P(at); FX3.glow(q.x, q.y, 420 * q.k, 420 * q.k, HOT, 0.6); moon(at, 236, 1, T * 1.6 + 5 * e); IK3.show(EYEENV); IK3.C = C0;
  }
}
function feathers(T, al) {                                                      // black feathers, drifting down through it all
  for (let i = 0; i < 16; i++) { const sp = 30 + hash(i * 5.1) * 50, big = i < 4 ? 2.4 : 1, x = ((hash(i * 1.7) * (W + 300) + T * (14 + hash(i * 2.3) * 20)) % (W + 300)) - 150, y = ((hash(i * 3.9) * (H + 200) + T * sp * big) % (H + 200)) - 100, r = (8 + hash(i * 4.4) * 8) * big;
    ctx.save(); ctx.globalAlpha = (i < 4 ? 0.6 : 0.9) * al; ctx.translate(x, y); ctx.rotate(Math.sin(T * 1.7 + i) * 0.8 + i); ctx.scale(Math.cos(T * 1.3 + i * 2) * 0.5 + 0.7, 1); ctx.fillStyle = '#080102'; ctx.beginPath(); ctx.moveTo(0, -r * 1.2); ctx.quadraticCurveTo(r * 0.62, -r * 0.3, r * 0.3, r * 0.8); ctx.lineTo(r * 0.1, r * 0.55); ctx.lineTo(0, r); ctx.quadraticCurveTo(-r * 0.6, r * 0.2, 0, -r * 1.2); ctx.fill(); ctx.strokeStyle = '#5a1010'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(0, r * 1.45); ctx.stroke(); ctx.restore(); }
}
function hours(T) {                                                             // the hours going by in there
  const C = TSUKU, u = clamp((T - C.eye) / (C.swallow - C.eye), 0, 1), h = 1 + Math.floor(71 * Math.pow(u, 0.85)), s = `HOUR ${h} / 72`;
  ctx.save(); ctx.font = hudFont(24); ctx.textAlign = 'right'; ctx.lineWidth = 7; ctx.strokeStyle = '#000'; ctx.fillStyle = h >= 72 ? '#ffffff' : '#ff4a36'; ctx.strokeText(s, W - 34, 98); ctx.fillText(s, W - 34, 98); ctx.restore();
}
function cracks(T) {                                                            // the illusion goes, like glass
  const u = clamp((T - (TSUKU.back - 0.65)) / 0.5, 0, 1); if (u <= 0) return; const L = Math.hypot(SW, SH) * 0.7 * easeOut(u); ctx.save(); ctx.lineJoin = 'round';
  for (let i = 0; i < 13; i++) { let a = i / 13 * PI2 + hash(i * 9.1) * 0.4, x = W / 2, y = H / 2, d = 0, k = 0; ctx.beginPath(); ctx.moveTo(x, y); while (d < L) { const s = 50 + hash(i * 13 + k) * 60; a += (hash(i * 7 + k * 3) - 0.5) * 0.6; x += Math.cos(a) * s; y += Math.sin(a) * s; d += s; k++; ctx.lineTo(x, y); } ctx.strokeStyle = '#000'; ctx.lineWidth = 8; ctx.stroke(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke(); }
  ctx.restore();
}
function genjutsu(f) {
  const a = f.action, T = a.songT || 0, C = TSUKU; IK3.jobs = [];
  if (T < C.eye) { opening(T / C.eye); return; }
  ctx.save(); try { world(f, a, T); } finally { ctx.restore(); }
  { const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 1.05); g.addColorStop(0, 'rgba(20,0,0,0)'); g.addColorStop(1, 'rgba(20,0,0,0.6)'); ctx.fillStyle = g; ctx.fillRect(-OX, -OY, SW, SH); }
  if (T < C.swallow + 0.6) feathers(T, 1); cracks(T); fill('#ffffff', 1 - (T - C.eye) / 0.3); if ((a.jolt || 0) > 0.15 && T < C.mass) fill('#ffffff', (a.jolt - 0.15) * 1.6); if (T >= C.mass) fill('#ff1e1e', 0.85 * (1 - (T - C.mass) / 0.45)); fill('#ffffff', (T - (C.back - 0.15)) / 0.15);
  ctx.fillStyle = '#000'; ctx.fillRect(-OX, -OY, SW, 54 + OY); ctx.fillRect(-OX, H - 54, SW, 54 + OY); hours(T);
}
const flat = drawTsukuyomi; drawTsukuyomi = function (f) {
  if (!ok()) return flat(f); const c0 = ctx; let good = true; ctx = sctx; ctx.save();
  try { genjutsu(f); } catch (e) { console.warn(e); TSU3.bad = true; good = false; } finally { ctx.restore(); ctx = c0; IK3.jobs = []; } if (!good) flat(f);
};

// ================ GETTING READY (a piece at a time as a match with him in it starts) ================
const parts = [ballM, floorM, veinsM, poolM, armM, rockM, craterM, crowM, () => wingM(-1), () => wingM(1), ...['tomoe', 'wheel', 'moon'].map(k => () => (eyeT(k), { ...ballM(), t: eyeT(k) }))];
let made = 0; const warm = () => { if (TSU3.bad || made >= parts.length || !ok()) return; try { const p = parts[made++](), M = p.t ? ballM() : p; IK3.jobs = [{ M, T: [0, 0, 0], R: [1, 0, 0, 0, 1, 0, 0, 0, 1], o: p.t ? { tex: p.t } : {} }]; IK3.dry = true; IK3.show(); } catch (e) { console.warn(e); TSU3.bad = true; } finally { IK3.dry = false; IK3.jobs = []; } setTimeout(warm, 45); };
{ const s0 = startMatch; startMatch = function (...a) { const r = s0.apply(this, a); if (!made && fighters.some(f => f.char === 'COLBALIAS')) setTimeout(warm, 900); return r; }; }
}
