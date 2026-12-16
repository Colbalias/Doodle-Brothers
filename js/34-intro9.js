// ============================================================================
// INTRO 9 - "GURENGE": our homage to the demon-hunter anime opening (sounds/battle/intro-gurenge.mp3), cut shot for
// shot on the song. SEVON is the hero - the flame swordsman carrying his SISTER (COLBY) in a box on his back. Every
// demon is COLBALIAS or one of his clones. The rest of the cast fill in round them:
//    0.0  the snowy cedar forest -> Sevon in the snow -> the dark plain     35.7  the ridge: Sevon and Colby, Hunter and Colten scuffling
//    9.45 his hand on the hilt -> his EYES -> the title                     39.3  HAILIE and a butterfly / 41.8 AIDEN / 44.4 FLAME KING + LANCE
//    16.3 the run -> thrown in the dirt -> up again, sword raised           46.4  the snowy house -> COLBY's hair whips up red -> she turns
//    23.7 the OLD MAN, his master -> LANCE beats him in the night forest   53.1  red -> the night city: COLBALIAS turns his red eyes on us
//    30.4 LANCE and HAILIE / 32.2 HUNTER screams / 34.0 COLTEN's fists     57.7  Colby and Sevon -> the blade -> the FLAME swirl
//    62.5 two COLBALIAS CLONES grin -> hellfire in the blossoms -> the big clone roars -> the flame wave
//    69.0 the empty hall -> the BLOOD MOON, the cast vs the clone army      73.7  the forest / Colten across the moon / Hunter's lightning
//    78.4 the FIRE DRAGON -> Sevon rides it -> the roar -> brother and sister hand in hand -> into the forest -> his eyes
// ============================================================================
const R9 = { src: 'sounds/battle/intro-gurenge.mp3', len: 89.35 };
const R9C = { fire: '#ff7a1a', ember: '#ff3a0a', gold: '#ffd060', demon: '#ff1a2a', wood: '#8a5a32', ink: '#0c0a10' };

// ---------------- THE KIT ----------------
const r9Path = pts => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); };
// FLAME along a path (his sword's fire): a hot core, then dozens of flickering TONGUES of fire standing up off it - each one
// redrawn every few frames at a new height (fire jumps, it doesn't flow) - and embers drifting up off the top
const R9_FLAME = [['#b81404', 1, 0.5], ['#ff5a0a', 0.74, 0.55], ['#ffa020', 0.5, 0.65], ['#fff0b0', 0.22, 0.85]];
function r9Fire(pts, w, T, a = 1, seed = 1) {
  if (a <= 0 || pts.length < 2) return;
  const P = [], step = Math.max(7, w * 0.3);   // (points every `step` px along the path, with the way it's heading)
  let carry = 0;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], L = Math.hypot(x1 - x0, y1 - y0) || 1, tx = (x1 - x0) / L, ty = (y1 - y0) / L;
    for (let d = carry; d < L; d += step) P.push([x0 + tx * d, y0 + ty * d, tx, ty]);
    carry = (carry - L) % step; if (carry < 0) carry += step;
  }
  const fr = Math.floor(T * 20);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.globalAlpha = a * 0.45; ctx.strokeStyle = '#ff4a08'; ctx.lineWidth = w * 0.5; r9Path(pts); ctx.stroke();   // (the hot core the tongues stand on)
  ctx.globalAlpha = a * 0.6; ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = w * 0.14; r9Path(pts); ctx.stroke();
  for (const [col, k, al] of R9_FLAME) {
    ctx.fillStyle = col; ctx.globalAlpha = a * al;
    for (let n = 0; n < P.length; n++) {
      const [x, y, tx, ty] = P[n], n1 = ih(n, seed + fr), n2 = ih(n + 31, seed + fr), n3 = ih(n + 57, seed + (fr >> 1));
      const h = w * (0.6 + 1.3 * n1 * n1) * k, r = w * (0.22 + 0.18 * n2) * (0.5 + k * 0.5);
      let dx = -tx * 0.5 + (n3 - 0.5) * 0.6, dy = -1 - ty * 0.25; const dl = Math.hypot(dx, dy); dx /= dl; dy /= dl;   // (up, swept back off the way it's moving)
      const bx = x + (n2 - 0.5) * w * 0.25, by = y + (n1 - 0.5) * w * 0.2, px = -dy, py = dx, wig = (n3 - 0.5) * r * 1.6;
      ctx.beginPath(); ctx.moveTo(bx + px * r, by + py * r);
      ctx.quadraticCurveTo(bx + dx * h * 0.5 + px * r * 1.15, by + dy * h * 0.5 + py * r * 1.15, bx + dx * h + px * wig, by + dy * h + py * wig);   // up one side to a ragged tip...
      ctx.quadraticCurveTo(bx + dx * h * 0.45 - px * r * 0.9, by + dy * h * 0.45 - py * r * 0.9, bx - px * r, by - py * r);                        // ...down the other
      ctx.quadraticCurveTo(bx - dx * r * 1.3, by - dy * r * 1.3, bx + px * r, by + py * r); ctx.fill();                                            // (a round bottom)
    }
  }
  ctx.fillStyle = '#ffd060';                    // EMBERS
  for (let n = 0; n < P.length; n += 2) { const ph = (T * 1.2 + ih(n, seed + 9)) % 1, [x, y] = P[n]; ctx.globalAlpha = a * 0.8 * (1 - ph);
    ctx.fillRect(x + (ih(n, seed + 10) - 0.5) * w + Math.sin(T * 5 + n) * 8, y - ph * w * 2.6, 3 + 2 * ih(n, seed + 11), 3 + 2 * ih(n, seed + 11)); }
  ctx.restore();
}
// points round an arc (wob: a wavy edge)
function r9Arc(cx, cy, r, a0, a1, n = 26, wob = 0, T = 0) {
  const p = []; for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n), rr = r + wob * Math.sin(i * 1.7 + T * 9); p.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); } return p;
}
// the FIRE DRAGON: a sinuous body of flame trailing back from its head, jaws and a white-hot eye (ang = where it's heading)
function r9Dragon(hx, hy, ang, len, w, T, a = 1, seed = 1) {
  const dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx, N = 30, pts = [];
  for (let i = 0; i <= N; i++) { const u = i / N, wv = Math.sin(u * 9 - T * 7) * w * 1.3 * Math.min(1, u * 3); pts.push([hx - dx * len * u + nx * wv, hy - dy * len * u + ny * wv]); }
  r9Fire(pts, w, T, a, seed); r9Fire(pts.slice(0, Math.floor(N * 0.45)), w * 0.7, T + 0.37, a * 0.8, seed + 7);   // (thicker toward the head)
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
  iGlow(hx, hy, w * 2.4, R9C.fire, 0.9);
  ctx.restore();
  // the HEAD is fire too: the two jaws and the horns are short trails of flame (q = a quadratic curve as points)
  const q = (x0, y0, cx, cy, x1, y1, n = 8) => { const p = []; for (let i = 0; i <= n; i++) { const u = i / n, v = 1 - u; p.push([v * v * x0 + 2 * v * u * cx + u * u * x1, v * v * y0 + 2 * v * u * cy + u * u * y1]); } return p; };
  const op = 0.45 + 0.3 * Math.sin(T * 10) + (ih(Math.floor(T * 20), seed) - 0.5) * 0.2;
  for (const sd of [1, -1]) {
    r9Fire(q(hx - dx * w * 0.4, hy - dy * w * 0.4, hx + dx * w * 1.3 + nx * sd * w * (0.8 + op), hy + dy * w * 1.3 + ny * sd * w * (0.8 + op), hx + dx * w * 2.3 + nx * sd * w * op * 0.7, hy + dy * w * 2.3 + ny * sd * w * op * 0.7), w * 0.42, T, a, seed + 20 + sd);   // the JAWS
    r9Fire(q(hx + nx * sd * w * 0.5, hy + ny * sd * w * 0.5, hx - dx * w * 1.2 + nx * sd * w * 1.4, hy - dy * w * 1.2 + ny * sd * w * 1.4, hx - dx * w * 2.5 + nx * sd * w * 1.2, hy - dy * w * 2.5 + ny * sd * w * 1.2), w * 0.26, T, a, seed + 30 + sd);   // the HORNS
  }
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
  iGlow(hx + nx * w * 0.35, hy + ny * w * 0.35, w * 0.45, '#ffffff', 1);
  ctx.restore();
}
// falling SNOW (or blossom petals: col)
function r9Snow(T, a, seed = 1, n = 90, vx = -40, vy = 90, col = '#ffffff', sz = 3) {
  if (a <= 0) return; ctx.save(); ctx.fillStyle = col;
  for (let i = 0; i < n; i++) { const sp = 0.5 + ih(i, seed + 1), x = (((ih(i, seed) * SW + T * vx * sp + Math.sin(T + i) * 12) % SW) + SW) % SW - OX, y = (((ih(i, seed + 2) * SH + T * vy * sp) % SH) + SH) % SH - OY;
    ctx.globalAlpha = a * (0.4 + 0.6 * ih(i, seed + 3)); ctx.beginPath(); ctx.ellipse(x, y, sz * sp, sz * sp * (col === '#ffffff' ? 1 : 0.6), T + i, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
// a stand of tall straight CEDARS (pan slides them; mist hangs between)
function r9Cedars(cols, pan, seed, n = 12, mist = 'rgba(220,226,232,0.35)') {
  for (let L = 0; L < cols.length; L++) {
    ctx.fillStyle = cols[L];
    for (let i = 0; i < n; i++) { const w = 26 + ih(i, seed + L) * 40 + L * 18, x = ((i * (SW / n) + ih(i, seed + L * 3) * 90 - pan * (0.4 + L * 0.5)) % (SW + 200) + SW + 200) % (SW + 200) - OX - 100;
      ctx.fillRect(x, -OY, w, SH); }
    ctx.fillStyle = mist; ctx.fillRect(-OX, -OY, SW, SH);
  }
}
// the WOODEN BOX on his back (his sister rides in it): planks, a strap, a little roof
function r9Box(x, y, s, face) {
  const bx = x - face * 24 * s, by = y - 78 * s, bw = 34 * s, bh = 50 * s;
  ctx.save(); ctx.fillStyle = R9C.wood; ctx.strokeStyle = '#2a1a0e'; ctx.lineWidth = 2.5 * s;
  ctx.fillRect(bx - bw / 2, by, bw, bh); ctx.strokeRect(bx - bw / 2, by, bw, bh);
  for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(bx - bw / 2, by + bh * k / 4); ctx.lineTo(bx + bw / 2, by + bh * k / 4); ctx.stroke(); }
  ctx.fillStyle = '#5a3a1e'; ctx.fillRect(bx - bw * 0.62, by - 6 * s, bw * 1.24, 7 * s);
  ctx.restore();
}
// a little BUTTERFLY (wings flapping)
function r9Butterfly(x, y, s, T, col = '#ffffff', edge = '#7a3ad8') {
  const f = Math.abs(Math.sin(T * 9)) * 0.7 + 0.3;
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = col; ctx.strokeStyle = edge; ctx.lineWidth = 2 * s;
  for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sd * 14 * s * f, -8 * s, 15 * s * f, 12 * s, sd * 0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(sd * 10 * s * f, 8 * s, 10 * s * f, 8 * s, -sd * 0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  ctx.fillStyle = '#222'; ctx.fillRect(-1.5 * s, -14 * s, 3 * s, 26 * s); ctx.restore();
}
// a big BLOOD MOON
function r9Moon(x, y, r, a = 1, col = ['#ffe0a0', '#ff9a3a', '#c8401a']) {
  ctx.save(); ctx.globalAlpha = a; iGlow(x, y, r * 1.9, col[1], 0.45);
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r); g.addColorStop(0, col[0]); g.addColorStop(0.6, col[1]); g.addColorStop(1, col[2]);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(120,40,10,0.25)'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(x + (ih(i, 901) - 0.5) * r * 1.2, y + (ih(i, 902) - 0.5) * r * 1.2, r * (0.08 + ih(i, 903) * 0.12), 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
// a COLBALIAS CLONE: Colbalias with the clones' red-black haze
const r9Clone = (x, y, s, face, pz, o = {}) => iFig('COLBALIAS', x, y, s, face, pz, { glow: R9C.demon, blur: 18, ...o });
// the TITLE: a brushed red ring round a white disc, DOODLE BROTHERS inside
function r9Title(cx, cy, R, k, T) {
  if (k <= 0) return;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k);
  ctx.fillStyle = '#f6f2ea'; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c4141a'; ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) { ctx.lineWidth = R * (0.07 + ih(i, 911) * 0.05); ctx.globalAlpha = 0.75 + ih(i, 912) * 0.25; ctx.beginPath(); ctx.arc(0, 0, R * (1.02 + ih(i, 913) * 0.04), -0.3 + i * 0.05, Math.PI * 1.85 + ih(i, 914) * 0.3); ctx.stroke(); }
  ctx.restore();
  iLogo(cx, cy + R * 0.18 * k, k, 1, R / 330);
}
// RUN cycle (his own)
const R9P = {
  run: pose({ lean: 0.45, bob: -6, armA: [1.2, -1.3], armB: [-0.9, -0.9], legA: [1.1, 0.6], legB: [-0.8, 0.9] }),
  run2: pose({ lean: 0.45, bob: -10, armA: [-0.9, -0.9], armB: [1.2, -1.3], legA: [-0.8, 0.9], legB: [1.1, 0.6] }),
  walk: pose({ lean: 0.05, bob: -2, armA: [0.35, -0.2], armB: [-0.3, -0.2], legA: [0.4, 0.1], legB: [-0.35, 0.1] }),
  walk2: pose({ lean: 0.05, bob: -4, armA: [-0.3, -0.2], armB: [0.35, -0.2], legA: [-0.35, 0.1], legB: [0.4, 0.1] }),
  crawl: { ...pose({ lean: 1.05, bob: -40, armA: [1.3, -0.3], armB: [0.9, -0.2], legA: [1.6, 1.7], legB: [-0.2, 1.9] }), sw: 1.45, sw2: 1.25 },   // on all fours, the blades flat along the dirt   // on all fours, gripping the sword
  raise: { ...pose({ lean: -0.05, bob: -6, armA: [2.6, -0.9], armB: [2.3, -1.0], legA: [0.5, 0.2], legB: [-0.45, 0.2] }), sw: 3.0, sw2: 2.7 },   // both hands up, the blades straight up   // both hands up on the hilt
  sprawl: pose({ lean: 1.45, bob: -60, armA: [2.6, 0.3], armB: [-2.3, 0.3], legA: [-1.2, 0.2], legB: [-1.6, 0.4] }),
  guard: { ...pose({ lean: 0.08, bob: -10, armA: [0.9, -1.1], armB: [0.6, -1.3], legA: [0.8, 0.5], legB: [-0.7, 0.4] }), sw: 2.3, sw2: 2.75 },   // (both blades up and forward, crossed)
  lean: pose({ lean: 0.5, bob: -4, armA: [0.6, -0.6], armB: [-0.2, -0.3], legA: [0.3, 0.1], legB: [-0.3, 0.1] }),   // leaning in, leering
  crouch: pose({ lean: 0.4, bob: -30, armA: [1.0, -0.5], armB: [0.4, -1.4], legA: [1.4, 1.6], legB: [-0.5, 1.7] }),
  dash: pose({ lean: 1.2, bob: -24, armA: [-1.6, 0.1], armB: [1.4, -0.2], legA: [1.3, 0.6], legB: [-1.4, 0.3] }),
  hurl: pose({ lean: 0.3, bob: -6, armA: [1.8, -0.2], armB: [-0.6, -0.5], legA: [0.8, 0.3], legB: [-0.7, 0.3] }),
};
const r9Run = (T, rate = 9) => iLerpPose(R9P.run, R9P.run2, 0.5 + 0.5 * Math.sin(T * rate));
const r9Walk = (T, rate = 4) => iLerpPose(R9P.walk, R9P.walk2, 0.5 + 0.5 * Math.sin(T * rate));
const r9Gray = a => { if (a <= 0) return; ctx.save(); ctx.globalCompositeOperation = 'saturation'; ctx.globalAlpha = a; iFill('#808080'); ctx.restore(); };   // (the black-and-white opening)
// a CLOSE-UP (like i2Close, but every figure option goes through: sheathed, fist, noScythe...). Sevon's close-ups have
// the sword DRAWN, held low (sheathed, his hand's locked on the hilt - a black bar across his face this close)
// SEVON's two katanas need ANGLES (a pose without them lays each blade straight along the forearm, hilt over the hand):
// hands low = the blades angle down and out, hands up = they point up and out
function r9Blades(pz) {
  if (pz.sw !== undefined || pz.__mv) return pz;
  const up = pz.armA[0] > 1.2;
  return { ...pz, sw: up ? 2.55 : 1.5, sw2: up ? -2.45 : -1.35 };
}
function r9Close(ch, T, o = {}) {
  if (o.bg) iGrad(o.bg.map((c, i) => [i / (o.bg.length - 1), c]));
  if (o.lines) iSpeedLines(o.lx ?? W / 2, o.ly ?? H / 2, o.ln || 50, o.lines, o.la ?? 0.4, o.lr || 280, T, o.seed || 1);
  const s = o.s || 6, face = o.face || 1, pz = o.pz || IP.stand, hx = o.hx ?? W / 2, hy = o.hy ?? H * 0.45;
  const fo = { lf: o.lf, tf: o.tf, glow: o.glow, tint: o.tint, sheathed: o.sheathed ?? (ch === 'SEVON' ? false : undefined), fist: o.fist, noScythe: o.noScythe ?? (ch === 'COLBY') };
  return iCloseUp(ch, s, face, ch === 'SEVON' ? r9Blades(pz) : pz, hx, hy, fo);
}
const R9SV = 'SEVON', R9CB = 'COLBY', R9CA = 'COLBALIAS';

// ---------------- THE SCENES ----------------
const R9_SCENES = [
  // 0.00 - 3.84  the SNOWY CEDAR FOREST, gray - a small figure (Sevon, the box on his back) trudging toward us
  [0, 3.84, (t, u, T) => {
    iGrad([[0, '#c8ccd0'], [1, '#eef0f2']]);
    r9Cedars(['#8a9096', '#5a6066'], 0, 921, 10, 'rgba(230,234,238,0.45)');
    ctx.fillStyle = '#f4f6f8'; ctx.fillRect(-OX, H * 0.86, SW, H);
    const s = 0.7 + u * 0.35, x = W / 2, y = H * 0.9;
    r9Box(x, y, s, 1); iFig(R9SV, x, y, s, 1, r9Walk(T), { tint: '#3a3e44' });
    r9Snow(T, 1, 931, 120);
    r9Gray(1); iVignette(0.55); iFlash('#000', 1 - t / 1.4);
  }],
  // 3.84 - 6.09  SEVON in the snow, in profile, the wind in his hair
  [3.84, 6.09, (t, u, T) => {
    iGrad([[0, '#d8dce0'], [1, '#f2f4f6']]); r9Cedars(['#9aa0a6'], t * 20, 941, 8, 'rgba(236,238,240,0.5)');
    r9Close(R9SV, T, { s: 9, hx: W * 0.38 - u * 30, hy: H * 0.5, face: 1, pz: { ...IP.stand, lean: 0.02 } });
    r9Snow(T, 1, 942, 140, -160, 80, '#ffffff', 4); r9Gray(1); iVignette(0.4);
  }],
  // 6.09 - 6.92  a whiteout of snow
  [6.09, 6.92, (t, u, T) => { iFill('#eef0f2'); r9Snow(T, 1, 951, 220, -600, 120, '#ffffff', 6); iFlash('#ffffff', 0.6 * (1 - Math.abs(u - 0.5) * 2)); }],
  // 6.92 - 8.95  the DARK PLAIN under a storm sky - he's a speck in the long grass
  [6.92, 8.95, (t, u, T) => {
    iGrad([[0, '#2a2c30'], [0.6, '#4a4e54'], [1, '#1a1c1e']]);
    for (let i = 0; i < 5; i++) { ctx.fillStyle = `rgba(90,94,100,${0.3 + i * 0.08})`; ctx.beginPath(); ctx.ellipse(W * (0.2 + i * 0.18) - t * 18, H * (0.2 + ih(i, 961) * 0.2), 260, 50, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#111214'; ctx.fillRect(-OX, H * 0.78, SW, H);
    const x = W * 0.42 + t * 14; r9Box(x, H * 0.8, 0.55, 1); iFig(R9SV, x, H * 0.8, 0.55, 1, r9Walk(T), { tint: '#0a0a0a' });
    ctx.strokeStyle = '#0a0b0c'; ctx.lineWidth = 3; for (let i = 0; i < 90; i++) { const gx = -OX + i * SW / 90, gh = 20 + ih(i, 962) * 60, sw = Math.sin(T * 2 + i * 0.4) * 8;
      ctx.beginPath(); ctx.moveTo(gx, H * 0.8); ctx.quadraticCurveTo(gx + sw, H * 0.8 - gh / 2, gx + sw * 2, H * 0.8 - gh); ctx.stroke(); }
    r9Gray(1); iVignette(0.6);
  }],
  // 8.95 - 9.45  closer: walking, the box and the sword
  [8.95, 9.45, (t, u, T) => {
    iGrad([[0, '#3a3c40'], [1, '#6a6e74']]); ctx.fillStyle = '#1a1b1d'; ctx.fillRect(-OX, H * 0.95, SW, H);
    const x = W * 0.45 + u * 60; r9Box(x, H * 1.05, 4.2, 1); iFig(R9SV, x, H * 1.05, 4.2, 1, r9Walk(T));
    r9Gray(1); iVignette(0.4);
  }],
  // 9.45 - 10.51  his HAND closes on the hilt
  [9.45, 10.51, (t, u, T) => {
    iGrad([[0, '#2a2c2e'], [1, '#4a4c50']]);
    const s = 11, pz = { ...IP.stand, armA: SEVON_REST.armA, armB: SEVON_REST.armB }, h = iHand(R9SV, 0, 0, s, 1, pz);
    iFig(R9SV, W * 0.55 - h.x, H * 0.55 - h.y + (1 - iEase.out(u)) * 40, s, 1, pz, { still: true });
    r9Gray(1); iVignette(0.5);
  }],
  // 10.51 - 11.18  his EYES - shut... then open, burning orange
  [10.51, 11.18, (t, u, T) => {
    iFill('#e8e8e8'); const hd = r9Close(R9SV, T, { s: 12, hx: W * 0.44, hy: H * 0.5, face: 1, pz: IP.stand });
    const k = iseg(t, 0.3, 0.42); r9Gray(1 - k);
    if (k > 0) { iEyes(hd, 1, R9C.fire, k, 1.6); iGlow(hd.x, hd.y, hd.r * 1.4, R9C.fire, 0.25 * k); }
  }],
  // 11.18 - 16.30  THE TITLE: Sevon in profile, the red ring and DOODLE BROTHERS stamped over him
  [11.18, 16.3, (t, u, T) => {
    iGrad([[0, '#2a2c30'], [1, '#5a5e64']]); for (let i = 0; i < 4; i++) { ctx.fillStyle = 'rgba(30,32,36,0.5)'; ctx.beginPath(); ctx.ellipse(W * (0.6 + i * 0.12) - t * 10, H * (0.3 + i * 0.12), 300, 40, 0, 0, Math.PI * 2); ctx.fill(); }
    const hd = r9Close(R9SV, T, { s: 8.5, hx: W * 0.32, hy: H * 0.45, face: 1, pz: { ...IP.stand, lean: 0.06 } });
    r9Gray(0.85); iEyes(hd, 1, R9C.fire, 0.8, 1.1);
    r9Title(W * 0.58, H * 0.5, 230, iEase.back(iseg(t, 0.1, 0.45)), T);
    iFlash('#ffffff', 1 - t / 0.2); iFlash('#000', iseg(t, 4.7, 5.12));
  }],
  // 16.30 - 18.18  THE RUN across the dark field, the box bouncing, the wind tearing past
  [16.3, 18.18, (t, u, T) => {
    iGrad([[0, '#0c1a24'], [0.55, '#1e3a48'], [1, '#0a1418']]);
    for (let i = 0; i < 6; i++) { ctx.fillStyle = 'rgba(40,70,84,0.5)'; ctx.beginPath(); ctx.ellipse(((i * 300 - t * 300) % 1800 + 1800) % 1800 - 200, H * (0.25 + ih(i, 971) * 0.25), 240, 40, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#08100c'; ctx.fillRect(-OX, H * 0.82, SW, H);
    const s = lerp(3.2, 1.6, iEase.out(clamp(u * 1.4, 0, 1))), x = lerp(W * 0.35, W * 0.62, u), y = H * 0.94;
    r9Box(x, y, s, 1); iFig(R9SV, x, y, s, 1, r9Run(T, 16));
    iStreaks(0, 26, '#6a9aaa', 0.35, T, 972, 700, 3);
  }],
  // 18.18 - 20.85  the golden clearing - THROWN, he skids through the dirt and lies there
  [18.18, 20.85, (t, u, T) => {
    iGrad([[0, '#c88a3a'], [0.5, '#e8b060'], [1, '#a8702a']]); r9Cedars(['rgba(120,70,30,0.6)'], 0, 981, 9, 'rgba(255,220,150,0.25)');
    ctx.fillStyle = '#c89a5a'; ctx.fillRect(-OX, H * 0.6, SW, H);
    const k = iEase.out(clamp(t / 0.9, 0, 1)), x = lerp(W * 0.1, W * 0.52, k), y = H * 0.84 - Math.sin(k * Math.PI) * 120 * (1 - k);
    iFig(R9SV, x, y, 2.1, 1, k < 1 ? IP.hurt : R9P.sprawl, { still: true, rot: k < 1 ? k * 6 : 0 });
    if (t > 0.5 && t < 1.4) { ctx.save(); ctx.fillStyle = '#e8c890'; for (let i = 0; i < 10; i++) { const ph = (t - 0.5) / 0.9; ctx.globalAlpha = 0.6 * (1 - ph); ctx.beginPath(); ctx.arc(x - 80 - i * 22, H * 0.86 - ih(i, 982) * 40 * ph, 20 + i * 3 * ph, 0, Math.PI * 2); ctx.fill(); } ctx.restore(); }
    iVignette(0.35);
  }],
  // 20.85 - 22.40  on all fours, gripping the sword - teeth gritted
  [20.85, 22.4, (t, u, T) => {
    iGrad([[0, '#e8a04a'], [1, '#b8702a']]); ctx.fillStyle = '#c8945a'; ctx.fillRect(-OX, H * 0.75, SW, H);
    iFig(R9SV, W * 0.48, H * 0.98, 4.6, 1, R9P.crawl, { still: true, sheathed: false });
    iGlow(W * 0.5, H * 0.3, 400, '#ffe0a0', 0.25, false); iVignette(0.4);
  }],
  // 22.40 - 23.73  ...and up - both hands on the hilt, the blade raised
  [22.4, 23.73, (t, u, T) => {
    iGrad([[0, '#f0c070'], [1, '#c8803a']]); r9Cedars(['rgba(150,90,40,0.5)'], 0, 991, 8, 'rgba(255,230,170,0.2)');
    const k = iEase.out(iseg(t, 0, 0.45)); iFig(R9SV, W * 0.5, H * 1.35, 6, 1, iLerpPose(R9P.guard, R9P.raise, k), { still: true, sheathed: false });
    if (k > 0.8) iGlow(W * 0.5, H * 0.08, 120, '#ffffff', 0.5 * (k - 0.8) * 5);
    iVignette(0.35);
  }],
  // 23.73 - 25.40  his MASTER - the Old Man in the sunlit forest, watching
  [23.73, 25.4, (t, u, T) => {
    iGrad([[0, '#ffe8a0'], [0.5, '#c8a050'], [1, '#5a6a2a']]); r9Cedars(['#6a5a2a', '#3a3a1a'], 0, 1001, 9, 'rgba(255,240,180,0.18)');
    for (let i = 0; i < 5; i++) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.12; ctx.fillStyle = '#fff4c0'; ctx.beginPath(); ctx.moveTo(W * (0.1 + i * 0.2), -OY); ctx.lineTo(W * (0.2 + i * 0.2), -OY); ctx.lineTo(W * (0.05 + i * 0.2), H + OY); ctx.lineTo(W * (-0.05 + i * 0.2), H + OY); ctx.fill(); ctx.restore(); }
    r9Close('OLDMAN', T, { s: 8, hx: W * 0.5, hy: H * 0.42 + u * 6, face: 1, pz: OM_STANCE || IP.stand });
    iVignette(0.4);
  }],
  // 25.40 - 27.99  the NIGHT FOREST: LANCE comes at him out of the dark - Sevon's knocked flying, gets up, swings back
  [25.4, 27.99, (t, u, T) => {
    iGrad([[0, '#06100c'], [1, '#14281e']]); r9Cedars(['#0a1a12', '#050c08'], t * 30, 1011, 10, 'rgba(20,40,30,0.25)');
    ctx.fillStyle = '#081008'; ctx.fillRect(-OX, H * 0.86, SW, H);
    if (t < 1.2) { const c = i2Combo('LANCE', W * 0.32, H * 0.92, 2.2, 1, ['dashAttack', 'highKick'], t, 0.6, { lunge: 40 }); i2Reel(R9SV, c.X + 200, H * 0.92, 2.2, -1, c.hk, { slide: Math.max(0, c.hk) * 120, lift: Math.max(0, c.hk) * 40 }); if (c.hk > 0) i2Hit(c.hx, c.hy, 70, '#7fd8ff', c.hk * 1.4); }
    else { const k = t - 1.2; i2Combo(R9SV, W * 0.5, H * 0.92, 2.2, -1, ['skySlash', 'sideGround'], k, 0.65, { lunge: 40, fig: { sheathed: false } }); iFig('LANCE', W * 0.2 - k * 20, H * 0.92, 2.2, 1, R9P.guard);
      if (k % 0.65 > 0.3) iSlash(W * 0.38, H * 0.72, 160, -2.4, -0.4, '#7fd8ff', 1 - (k % 0.65 - 0.3) / 0.35, -1); }
    iVignette(0.55);
  }],
  // 27.99 - 29.57  SEVON, teeth gritted, sweat flying
  [27.99, 29.57, (t, u, T) => {
    iGrad([[0, '#0a1a14'], [1, '#1a3a2a']]); r9Close(R9SV, T, { s: 8.5, hx: W * 0.45, hy: H * 0.46, face: -1, pz: { ...R9P.guard, lean: 0.12 } });
    iVignette(0.5);
  }],
  // 29.57 - 30.36  ...and he ROARS, arm flung up
  [29.57, 30.36, (t, u, T) => r9Close(R9SV, T, { bg: ['#0e2a40', '#2a6a8a'], s: 8, hy: H * 0.5, face: 1, pz: { ...IP.roar, lean: -0.3 }, lines: '#7ab8d8', la: 0.3 })],
  // 30.36 - 32.16  LANCE and HAILIE against a teal sky, watching him
  [30.36, 32.16, (t, u, T) => {
    iGrad([[0, '#1ab8d8'], [1, '#0a3a4a']]); r9Cedars(['#0a2a24'], 0, 1021, 4, 'rgba(0,0,0,0)');
    r9Close('HAILIE', T, { s: 6, hx: W * 0.66, hy: H * 0.4, face: -1, pz: IP.stand });
    r9Close('LANCE', T, { s: 7.5, hx: W * 0.32 + u * 12, hy: H * 0.46, face: 1, pz: IP.cross });
    iVignette(0.35);
  }],
  // 32.16 - 33.95  HUNTER, screaming, running for his life through the trees (it's all a blur)
  [32.16, 33.95, (t, u, T) => {
    const cut = Math.floor(t / 0.6); iGrad([[0, '#0a1a10'], [1, '#2a4a20']]); r9Cedars(['#14301a', '#0a1a0c'], t * 900, 1031 + cut, 10, 'rgba(0,0,0,0)');
    iStreaks(0, 30, '#3a6a2a', 0.6, T, 1032, 900, 10);
    if (cut === 0) r9Close('HUNTER', T, { s: 7.5, hx: W * 0.5, hy: H * 0.45, face: -1, pz: { ...IP.hurt, lean: -0.2 } });
    else iFig('HUNTER', W * (0.4 + (t % 0.6) * 0.3), H * 1.05, 4, 1, r9Run(T, 22), { still: true });
  }],
  // 33.95 - 35.70  COLTEN, wild, PUNCHING right at the lens - three of them
  [33.95, 35.7, (t, u, T) => {
    iGrad([[0, '#0a1a0c'], [1, '#203a1c']]); iSpeedLines(W / 2, H / 2, 40, '#4a6a3a', 0.35, 260, T, 1041);
    const per = 0.55, k = (t % per) / per, side = Math.floor(t / per) % 2 ? -1 : 1;
    const pz = iLerpPose(IP.windup, IP.punch, iEase.out(iseg(k, 0.2, 0.4))), hd = r9Close('COLTEN', T, { s: 6.5 + iseg(k, 0.2, 0.4) * 1.2, hx: W / 2 - side * 40, hy: H * 0.4, face: side, pz, fist: true });
    if (k > 0.35 && k < 0.7) { iRing(W / 2, H / 2, 150 + (k - 0.35) * 900, 14, '#ffffff', 1 - (k - 0.35) / 0.35); }
  }],
  // 35.70 - 39.25  the RIDGE at dusk: Sevon and Colby walk on - behind them HUNTER bolts past and COLTEN tackles him
  [35.7, 39.25, (t, u, T) => {
    iGrad([[0, '#1a3a4a'], [0.7, '#3a6a7a'], [1, '#2a3a2a']]);
    ctx.fillStyle = '#20302c'; ctx.beginPath(); ctx.moveTo(-OX, H * 0.6); for (let x = -OX; x <= W + OX; x += 60) ctx.lineTo(x, H * 0.55 - 70 * Math.abs(Math.sin(x * 0.004 + 1)) - 20 * ih(x, 1051)); ctx.lineTo(W + OX, H * 0.62); ctx.lineTo(-OX, H * 0.62); ctx.fill();
    ctx.fillStyle = '#122016'; ctx.fillRect(-OX, H * 0.74, SW, H);
    const y = H * 0.78, s = 0.95;
    r9Box(W * 0.6 + t * 6, y, s, 1); iFig(R9SV, W * 0.6 + t * 6, y, s, 1, r9Walk(T)); iFig(R9CB, W * 0.65 + t * 6, y, s, 1, r9Walk(T + 0.4), { noScythe: true });
    const hx = lerp(-OX - 80, W * 0.42, iseg(t, 0.4, 1.4)), cx = lerp(-OX - 200, W * 0.4, iseg(t, 1.1, 2.0));
    if (t < 2.0) iFig('HUNTER', hx, y, s, 1, r9Run(T, 20));
    if (t > 1.1 && t < 2.0) iFig('COLTEN', cx, y - Math.sin(iseg(t, 1.1, 2.0) * Math.PI) * 60, s, 1, IP.leap);
    if (t >= 2.0) { const k = t - 2.0, wx = W * 0.42 + Math.sin(k * 14) * 10; iFig('HUNTER', wx, y, s, -1, IP.hurt, { rot: 1.2 }); iFig('COLTEN', wx - 20, y - 10 - Math.abs(Math.sin(k * 14)) * 14, s, 1, IP.punch);
      ctx.save(); ctx.fillStyle = '#8a9a8a'; ctx.globalAlpha = 0.5; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(wx + (ih(i, 1052) - 0.5) * 80, y - 20 - ih(i + Math.floor(k * 8), 1053) * 40, 18, 0, Math.PI * 2); ctx.fill(); } ctx.restore(); }
  }],
  // 39.25 - 41.79  HAILIE at sunset, a white butterfly on her fingertip
  [39.25, 41.79, (t, u, T) => {
    iGrad([[0, '#3a5aa8'], [0.5, '#c89ad8'], [1, '#ffd0a0']]);
    ctx.fillStyle = '#3a4a6a'; ctx.beginPath(); ctx.moveTo(-OX, H * 0.72); for (let x = -OX; x <= W + OX; x += 60) ctx.lineTo(x, H * 0.62 - 50 * Math.abs(Math.sin(x * 0.005))); ctx.lineTo(W + OX, H + OY); ctx.lineTo(-OX, H + OY); ctx.fill();
    const pz = { ...IP.stand, armA: [1.1, -1.6] }, hd = r9Close('HAILIE', T, { s: 7.5, hx: W * 0.42, hy: H * 0.4, face: 1, pz });
    const h = iHand('HAILIE', hd.fx, hd.fy, 7.5, 1, pz); r9Butterfly(h.x + 10, h.y - 34 + Math.sin(T * 3) * 4, 1.6, T);
    iVignette(0.3);
  }],
  // 41.79 - 44.42  AIDEN glowers in the red light of a paper window
  [41.79, 44.42, (t, u, T) => {
    iGrad([[0, '#3a0a04'], [1, '#1a0602']]);
    ctx.fillStyle = '#ff9a3a'; ctx.globalAlpha = 0.85; ctx.fillRect(W * 0.66, H * 0.05, W * 0.3, H * 0.75); ctx.globalAlpha = 1;
    ctx.strokeStyle = '#3a1404'; ctx.lineWidth = 10; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(W * (0.66 + i * 0.1), H * 0.05); ctx.lineTo(W * (0.66 + i * 0.1), H * 0.8); ctx.stroke(); ctx.beginPath(); ctx.moveTo(W * 0.66, H * (0.05 + i * 0.25)); ctx.lineTo(W * 0.96, H * (0.05 + i * 0.25)); ctx.stroke(); }
    iGlow(W * 0.8, H * 0.4, 500, '#ff7a2a', 0.35, false);
    const hd = r9Close('AIDEN', T, { s: 7.5, hx: W * 0.4, hy: H * 0.42, face: 1, pz: IP.cross }); iEyes(hd, 1, '#ff6a1a', 0.5);
    iVignette(0.5);
  }],
  // 44.42 - 46.42  the FLAME KING and LANCE, side by side under the lanterns
  [44.42, 46.42, (t, u, T) => {
    iGrad([[0, '#2a0a06'], [1, '#4a1a0a']]);
    for (let i = 0; i < 12; i++) iGlow(W * (0.05 + i * 0.08), H * (0.25 + (i % 3) * 0.1), 36, '#ffb04a', 0.8);
    r9Close('FLAMEKING', T, { s: 7, hx: W * 0.3, hy: H * 0.42, face: 1, pz: IP.stand });
    r9Close('LANCE', T, { s: 7, hx: W * 0.7, hy: H * 0.44, face: -1, pz: IP.cross });
    iVignette(0.45);
  }],
  // 46.42 - 48.00  the SNOWY HOUSE: the family out front - Sevon, Colby, the Old Man
  [46.42, 48.0, (t, u, T) => {
    iGrad([[0, '#d8dce4'], [1, '#f4f6fa']]);
    ctx.fillStyle = '#6a5a4a'; ctx.fillRect(W * 0.2, H * 0.3, W * 0.6, H * 0.45); ctx.fillStyle = '#f8f8fa'; ctx.beginPath(); ctx.moveTo(W * 0.12, H * 0.34); ctx.lineTo(W / 2, H * 0.1); ctx.lineTo(W * 0.88, H * 0.34); ctx.fill();
    ctx.fillStyle = '#3a2a1a'; ctx.fillRect(W * 0.45, H * 0.48, W * 0.1, H * 0.27);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(-OX, H * 0.75, SW, H);
    const z = 1 + u * 0.25, s = 1.5 * z;
    iFig('OLDMAN', W * 0.38, H * 0.92, s * 0.85, 1, IP.wave); iFig(R9CB, W * 0.5, H * 0.94, s, -1, iIdle(R9CB)); r9Box(W * 0.6, H * 0.95, s, -1); iFig(R9SV, W * 0.6, H * 0.95, s, -1, IP.stand);
    r9Snow(T, 0.8, 1061, 70, -20, 50); iFlash('#ffffff', 1 - t / 0.4); iFlash('#000', iseg(t, 1.3, 1.58));
  }],
  // 48.00 - 50.55  COLBY from behind on a dark red ground - her long hair whips up, a RED glow climbing it (the demon inside)
  [48.0, 50.55, (t, u, T) => {
    iGrad([[0, '#1a0608'], [1, '#3a0a10']]);
    const s = 5.5, y = H * 1.25, x = W / 2, k = iEase.io(iseg(t, 0.6, 2.2));
    iAura(x, y, s, R9C.demon, T, k * 0.8, { tall: 1.4, sparks: 14 });
    iFig(R9CB, x, y, s, -1, iIdle(R9CB), { glow: k > 0.1 ? R9C.demon : undefined, blur: 30 * k });
    r9Snow(T, 0.6, 1071, 40, 0, -60, '#ff6a6a', 3);
  }],
  // 50.55 - 53.05  ...she TURNS to us - and her eyes flicker red for a moment
  [50.55, 53.05, (t, u, T) => {
    iGrad([[0, '#2a0a0e'], [1, '#4a1018']]);
    const hd = r9Close(R9CB, T, { s: 9 + u * 0.8, hx: W / 2, hy: H * 0.45, face: iseg(t, 0.3, 0.6) > 0.5 ? 1 : -1, pz: IP.stand });
    const fl = t > 1.5 && t < 2.2 && Math.floor(t * 18) % 3 !== 0; if (fl) { iEyes(hd, 1, R9C.demon, 1, 1.3); iGlow(hd.x, hd.y, hd.r * 2, R9C.demon, 0.25); }
    r9Snow(T, 0.5, 1081, 40, 0, -50, '#ff8a8a', 3); iVignette(0.5);
  }],
  // 53.05 - 54.05  a RED wash - veins of it crawling over everything
  [53.05, 54.05, (t, u, T) => {
    iFill('#5a0a0e'); ctx.save(); ctx.strokeStyle = '#a8141e'; ctx.lineWidth = 4; ctx.globalAlpha = 0.7;
    for (let i = 0; i < 30; i++) { let x = ih(i, 1091) * W, y = ih(i, 1092) * H; ctx.beginPath(); ctx.moveTo(x, y); for (let j = 0; j < 8 * u + 2; j++) { x += (ih(i, j + 1093) - 0.5) * 120; y += (ih(i, j + 1094) - 0.5) * 120; ctx.lineTo(x, y); } ctx.stroke(); }
    ctx.restore(); iFlash('#000', iseg(t, 0.7, 1));
  }],
  // 54.05 - 56.05  the NIGHT CITY from high above - a lone figure in the empty street: COLBALIAS
  [54.05, 56.05, (t, u, T) => {
    iGrad([[0, '#04101a'], [1, '#0a2030']]);
    for (let i = 0; i < 9; i++) { const x = W * (i * 0.12) - 40, w = 120, h = 260 + ih(i, 1101) * 300; ctx.fillStyle = i % 2 ? '#0c2a3a' : '#0a2232'; ctx.fillRect(x, H - h, w, h);
      for (let r = 0; r < 8; r++) for (let c = 0; c < 3; c++) if (ih(i * 30 + r * 3 + c, 1102) < 0.35) { ctx.fillStyle = '#3a8aa8'; ctx.globalAlpha = 0.5; ctx.fillRect(x + 14 + c * 36, H - h + 20 + r * 34, 18, 18); ctx.globalAlpha = 1; } }
    ctx.fillStyle = '#06141e'; ctx.fillRect(W * 0.35, -OY, W * 0.3, SH);
    const s = 0.8 + u * 0.4; iFig(R9CA, W / 2, H * 0.78, s, 1, IP.stand, { glow: R9C.demon, blur: 10 });
    iVignette(0.65);
  }],
  // 56.05 - 57.72  close: his back to us... then he TURNS, the red eyes on us
  [56.05, 57.72, (t, u, T) => {
    iGrad([[0, '#06141e'], [1, '#0e2a3a']]);
    const k = iseg(t, 0.5, 0.9), hd = r9Close(R9CA, T, { s: 9, hx: W * 0.52, hy: H * 0.44, face: k > 0.5 ? -1 : 1, pz: IP.stand });
    if (k > 0.5) { iEyes(hd, -1, R9C.demon, 1, 1.4); iGlow(hd.x, hd.y, hd.r * 2.4, R9C.demon, 0.25); }
    iVignette(0.6);
  }],
  // 57.72 - 58.98  COLBY close, eyes calm - SEVON stepping up behind her under the blossoms
  [57.72, 58.98, (t, u, T) => {
    iGrad([[0, '#4a4a7a'], [1, '#c8b8d8']]); r9Snow(T, 0.9, 1111, 70, -60, 40, '#ffd0e0', 5);
    r9Close(R9SV, T, { s: 7, hx: W * 0.3 + u * 30, hy: H * 0.4, face: 1, pz: IP.stand });
    r9Close(R9CB, T, { s: 8.5, hx: W * 0.58, hy: H * 0.46, face: -1, pz: IP.stand });
    iVignette(0.35);
  }],
  // 58.98 - 60.06  the BLADE - a long gleam running down it
  [58.98, 60.06, (t, u, T) => {
    iGrad([[0, '#06080c'], [1, '#14182a']]);
    const x0 = W * 0.08, y0 = H * 0.86, x1 = W * 0.98, y1 = H * 0.18, ux = x1 - x0, uy = y1 - y0, L = Math.hypot(ux, uy), nx = -uy / L * 14, ny = ux / L * 14;
    ctx.fillStyle = '#c8ccd4'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineTo(x1 - ux * 0.03 + nx, y1 - uy * 0.03 + ny); ctx.lineTo(x0 + nx, y0 + ny); ctx.fill();   // the KATANA: a long gentle blade
    ctx.strokeStyle = R9C.fire; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();                                                    // (its flame-red edge)
    ctx.fillStyle = '#1a1410'; ctx.fillRect(-OX, y0 - 10, x0 + OX + 10, 30);
    const g = lerp(-0.1, 1.1, iEase.io(u)); ctx.save(); ctx.globalCompositeOperation = 'lighter'; iGlow(x0 + ux * g, y0 + uy * g, 90, '#ffffff', 0.9); iGlow(x0 + ux * g, y0 + uy * g, 220, R9C.fire, 0.3); ctx.restore();
  }],
  // 60.06 - 61.77  the FLAME SWIRL - fire explodes round him and he spins through it
  [60.06, 61.77, (t, u, T) => {
    iGrad([[0, '#1a0602'], [1, '#3a0e04']]);
    for (let k = 0; k < 4; k++) r9Fire(r9Arc(W / 2, H * 0.55, 200 + k * 90, T * 3 + k * 1.6, T * 3 + k * 1.6 + 3.4, 30, 14, T), 70 - k * 10, T, 1, 1121 + k);
    const sp = iKeys(t, [[0, iMovePose(R9SV, 'blazingUniverse', 'wind')], [0.6, iMovePose(R9SV, 'blazingUniverse', 'strike')], [1.2, iMovePose(R9SV, 'skySlash', 'strike')]]);
    iFig(R9SV, W / 2, H * 0.78, 2.6, Math.floor(t * 4) % 2 ? 1 : -1, sp, { still: true, sheathed: false, glow: R9C.fire, blur: 24 });
    iFlash('#ffe0a0', 0.8 * (1 - t / 0.25));
  }],
  // 61.77 - 62.52  SEVON yells, flame-lit
  [61.77, 62.52, (t, u, T) => { r9Close(R9SV, T, { bg: ['#ff7a1a', '#c8300a'], s: 8.5, hy: H * 0.5, face: 1, pz: { ...IP.roar, lean: -0.28 }, lines: '#ffe0a0', la: 0.4 }); }],
  // 62.52 - 64.15  two COLBALIAS CLONES lean in out of the dark, grinning
  [62.52, 64.15, (t, u, T) => {
    const b = t > 0.83; iGrad(b ? [[0, '#2a0614'], [1, '#5a1a2a']] : [[0, '#140a24'], [1, '#3a1a4a']]);
    const k = b ? (t - 0.83) / 0.8 : t / 0.83, hd = r9Close(R9CA, T, { s: 8.2 + k * 0.7, hx: W * (b ? 0.6 : 0.42), hy: H * 0.5, face: b ? -1 : 1, pz: { ...R9P.lean, lean: 0.3 }, glow: R9C.demon });
    iEyes(hd, b ? -1 : 1, R9C.demon, 1, 1.5); iVignette(0.55);
  }],
  // 64.15 - 65.32  in the BLOSSOMS: hellfire orbs and red streaks rain in - Sevon twists between them
  [64.15, 65.32, (t, u, T) => {
    iGrad([[0, '#2a2a4a'], [1, '#6a5a7a']]); r9Snow(T, 0.8, 1131, 60, -100, 30, '#ffd0e0', 5);
    ctx.save(); ctx.strokeStyle = R9C.demon; ctx.lineWidth = 14; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) { const k = clamp(t * 2.2 - i * 0.5, 0, 1); ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.moveTo(-OX, H * (0.3 + i * 0.2)); ctx.lineTo(lerp(-OX, W + OX, k), H * (0.5 + (i - 1) * 0.12)); ctx.stroke(); } ctx.restore();
    for (let i = 0; i < 4; i++) { const k = (t * 1.3 + i * 0.25) % 1, x = lerp(W + 100, -100, k), y = H * (0.3 + ih(i, 1132) * 0.4); iGlow(x, y, 70, R9C.demon, 0.8); ctx.fillStyle = '#1a0004'; ctx.beginPath(); ctx.arc(x, y, 30, 0, Math.PI * 2); ctx.fill(); }
    iFig(R9SV, W * 0.48, H * 0.72 - Math.sin(u * Math.PI) * 120, 2.2, 1, IP.leap, { still: true, sheathed: false, rot: u * 6 });
  }],
  // 65.32 - 66.15  ...and CUTS them in half, a sheet of flame
  [65.32, 66.15, (t, u, T) => {
    iGrad([[0, '#1a0a1a'], [1, '#4a2a3a']]);
    const c = i2Combo(R9SV, W * 0.4, H * 0.95, 3.2, 1, ['sideGround'], t, 0.83, { lunge: 40, fig: { sheathed: false, glow: R9C.fire } });
    r9Fire(r9Arc(c.X + 40, H * 0.55, 330, -2.2, lerp(-2.2, 0.9, iEase.out(clamp(c.hk + 0.4, 0, 1))), 26, 10, T), 90, T, 1, 1141);
  }],
  // 66.15 - 67.48  the BIG CLONE - a hulking Colbalias, hellfire boiling off him, ROARS
  [66.15, 67.48, (t, u, T) => {
    iGrad([[0, '#2a0a04'], [1, '#6a1a0a']]);
    iAura(W / 2, H * 1.6, 9, R9C.demon, T, 0.9, { tall: 1.3, wide: 1.4, bolts: 3, boltCol: '#ffb0a0', sparks: 20 });
    const hd = r9Close(R9CA, T, { s: 11, hx: W / 2, hy: H * 0.4, face: 1, pz: { ...IP.roar, lean: -0.2 }, glow: R9C.demon });
    iEyes(hd, 1, R9C.demon, 1, 1.6); iSpeedLines(W / 2, H * 0.4, 40, '#ff8a6a', 0.3, 300, T, 1151);
  }],
  // 67.48 - 69.05  SEVON tears through the red room - a WAVE of flame behind his sword
  [67.48, 69.05, (t, u, T) => {
    iGrad([[0, '#3a0a04'], [1, '#8a2a0a']]); ctx.fillStyle = '#2a0a04'; ctx.fillRect(-OX, H * 0.8, SW, H);
    const x = lerp(W * 0.15, W * 0.8, iEase.io(u)); r9Clone(W * 0.75, H * 0.92, 2.2, -1, IP.hurt, { alpha: 1 - iseg(u, 0.6, 1) });
    iFig(R9SV, x, H * 0.92, 2.4, 1, iMovePose(R9SV, 'dashAttack', 'strike'), { still: true, sheathed: false });
    const pts = []; for (let i = 0; i <= 24; i++) { const k = i / 24, xx = lerp(-OX, x, k); pts.push([xx, H * 0.7 - Math.sin(k * 8 - T * 10) * 60 * k]); } r9Fire(pts, 120, T, 1, 1161);
  }],
  // 69.05 - 70.60  the EMPTY HALL - Sevon kneels alone at the far end, light through the screens
  [69.05, 70.6, (t, u, T) => {
    iGrad([[0, '#0a0c0a'], [1, '#1a1c14']]);
    ctx.fillStyle = '#c8e0c0'; ctx.fillRect(W * 0.08, H * 0.25, W * 0.84, H * 0.35); ctx.fillStyle = '#0a0c0a'; for (let i = 0; i < 6; i++) ctx.fillRect(W * (0.08 + i * 0.168) - 8, H * 0.25, 16, H * 0.35);
    ctx.fillStyle = '#2a2a1a'; ctx.beginPath(); ctx.moveTo(W * 0.08, H * 0.6); ctx.lineTo(W * 0.92, H * 0.6); ctx.lineTo(W + OX, H + OY); ctx.lineTo(-OX, H + OY); ctx.fill();
    iFig(R9SV, W / 2, H * 0.63, 0.7, 1, IP.kneel, { tint: '#0a0a0a' });
  }],
  // 70.60 - 73.74  the BLOOD MOON: the whole cast in a row, blades out - and on the far hills, the CLONE ARMY, red eyes by the hundred
  [70.6, 73.74, (t, u, T) => {
    iGrad([[0, '#0a0410'], [0.6, '#3a1020'], [1, '#6a2a1a']]);
    r9Moon(W * 0.5, H * 0.36, 210 + u * 20);
    ctx.fillStyle = '#4a1420'; ctx.beginPath(); ctx.moveTo(-OX, H * 0.74); for (let x = -OX; x <= W + OX; x += 40) ctx.lineTo(x, H * 0.7 - 26 * Math.abs(Math.sin(x * 0.007 + 1))); ctx.lineTo(W + OX, H + OY); ctx.lineTo(-OX, H + OY); ctx.fill();   // the far hills
    for (let i = 0; i < 70; i++) { const x = -OX + ih(i, 1171) * SW, y = H * (0.72 + ih(i, 1172) * 0.05); iFig(R9CA, x, y, 0.36, ih(i, 1173) < 0.5 ? 1 : -1, IP.stand, { tint: '#16040a', still: true });   // THE CLONE ARMY
      if ((T * 1.5 + ih(i, 1174)) % 1 < 0.85) iGlow(x, y - 29, 5, R9C.demon, 1); }
    ctx.fillStyle = '#12040a'; ctx.beginPath(); ctx.moveTo(-OX, H * 0.93); for (let x = -OX; x <= W + OX; x += 50) ctx.lineTo(x, H * 0.9 - 10 * ih(Math.round(x / 50), 1175)); ctx.lineTo(W + OX, H + OY); ctx.lineTo(-OX, H + OY); ctx.fill();   // the near ridge they stand on
    const cast = [['OLDMAN', 0.14], ['HAILIE', 0.25], ['LANCE', 0.36], [R9SV, 0.5], ['HUNTER', 0.64], ['COLTEN', 0.75], ['AIDEN', 0.86]];
    for (const [c, xx] of cast) iFig(c, W * xx, H * 0.93, c === R9SV ? 2.0 : 1.7, xx < 0.5 ? 1 : -1, c === R9SV ? R9P.guard : iIdle(c), { tint: '#0a0206', still: c !== R9SV, sheathed: false });
    iVignette(0.5); iFlash('#000', 1 - t / 0.4);
  }],
  // 73.74 - 75.24  the night forest: Sevon stops - COLTEN and HUNTER crash in beside him
  [73.74, 75.24, (t, u, T) => {
    iGrad([[0, '#061210'], [1, '#14302a']]); r9Cedars(['#0a2018', '#06120c'], 0, 1181, 9, 'rgba(0,0,0,0)');
    r9Close(R9SV, T, { s: 6, hx: W * 0.32, hy: H * 0.44, face: 1, pz: IP.stand });
    if (t > 0.42) r9Close('COLTEN', T, { s: 5.2, hx: W * 0.68, hy: H * 0.4, face: -1, pz: IP.flex });
    if (t > 0.67) r9Close('HUNTER', T, { s: 6.5, hx: W * 0.78, hy: H * 0.52, face: -1, pz: IP.hurt });
    iVignette(0.5);
  }],
  // 75.24 - 76.16  COLTEN LEAPS across the full moon
  [75.24, 76.16, (t, u, T) => {
    iGrad([[0, '#06121e'], [1, '#14304a']]); r9Moon(W / 2, H * 0.45, 240, 1, ['#ffffff', '#d8ecff', '#a8c8e8']);
    iFig('COLTEN', lerp(W * 0.42, W * 0.58, u), H * 0.55 - Math.sin(u * Math.PI) * 40, 2.2, 1, IP.leap, { tint: '#0a1018', still: true });
    ctx.fillStyle = '#06100c'; ctx.beginPath(); ctx.moveTo(-OX, H); for (let x = -OX; x <= W + OX; x += 40) ctx.lineTo(x, H * 0.86 - 30 * ih(Math.round(x / 40), 1191)); ctx.lineTo(W + OX, H + OY); ctx.lineTo(-OX, H + OY); ctx.fill();
  }],
  // 76.16 - 77.79  HUNTER crouched in front of COLBY - shaking... then the sparks start crackling round him
  [76.16, 77.79, (t, u, T) => {
    iGrad([[0, '#0a140c'], [1, '#1a2a18']]); r9Cedars(['#0e2014'], 0, 1201, 8, 'rgba(0,0,0,0)');
    iFig(R9CB, W * 0.66, H * 0.98, 3.2, -1, iIdle(R9CB));
    iFig('HUNTER', W * 0.4, H * 1.02, 3.2, 1, R9P.crouch, { still: true });
    if (t > 0.6) for (let i = 0; i < 3; i++) iBolt(W * 0.4 + (ih(i + Math.floor(T * 14), 1202) - 0.5) * 200, H * 0.6, W * 0.4 + (ih(i, 1203 + Math.floor(T * 14)) - 0.5) * 300, H * 0.95, '#ffe84a', 4, 1204 + i + Math.floor(T * 14));
  }],
  // 77.79 - 78.41  ...and he's GONE - a streak of yellow lightning
  [77.79, 78.41, (t, u, T) => {
    iFill('#2a2004'); iStreaks(-0.08, 40, '#ffe84a', 0.8, T, 1211, 900, 10); iGlow(W / 2, H / 2, 500, '#ffd02a', 0.6);
    iFig('HUNTER', lerp(W * 0.2, W * 0.8, u), H * 0.8, 3, 1, R9P.dash, { still: true, glow: '#ffe84a', blur: 40 });
    iBolt(-OX, H * 0.55, W + OX, H * 0.6, '#ffffff', 10, 1212 + Math.floor(T * 20));
  }],
  // 78.41 - 80.04  FIRE - ribbons of it whipping round the frame
  [78.41, 80.04, (t, u, T) => {
    iGrad([[0, '#0a0402'], [1, '#2a0a02']]);
    for (let k = 0; k < 4; k++) { const pts = []; for (let i = 0; i <= 30; i++) { const q = i / 30; pts.push([lerp(-OX - 100, W + OX + 100, q), H * (0.25 + k * 0.17) + Math.sin(q * 6 + T * 5 + k) * 90 * Math.sin(T * 2 + k)]); } r9Fire(pts, 60 - k * 8, T, Math.min(1, t * 3), 1221 + k); }
    iMotes(40, '#ffb04a', 0.6, T, 1222, 200, -60, 4);
  }],
  // 80.04 - 81.00  the FIRE DRAGON rears up, jaws open
  [80.04, 81.0, (t, u, T) => {
    iGrad([[0, '#0a0402'], [1, '#2a0a02']]);
    r9Dragon(W * 0.55 + Math.sin(T * 3) * 20, H * 0.4, -0.3 + Math.sin(T * 2) * 0.2, 900, 150 * iEase.out(clamp(t * 3, 0, 1)), T, 1, 1231);
  }],
  // 81.00 - 82.50  SEVON RIDES IT - the dragon coiling round his blade as he flies at them
  [81.0, 82.5, (t, u, T) => {
    iGrad([[0, '#080406'], [1, '#2a0a04']]);
    const x = lerp(W * 0.1, W * 0.75, iEase.io(u)), y = H * 0.55 - Math.sin(u * Math.PI) * 100;
    r9Dragon(x + 190, y - 40, -0.2, 1100, 120, T, 1, 1241);
    iFig(R9SV, x, y + 100, 2.4, 1, iMovePose(R9SV, 'skySlash', u < 0.5 ? 'wind' : 'strike'), { still: true, sheathed: false, glow: R9C.fire, blur: 30 });
    if (u > 0.7) r9Clone(W * 0.88, H * 0.9, 2.2, -1, IP.hurt, { alpha: 1 - iseg(u, 0.8, 1) });
  }],
  // 82.50 - 82.75  SEVON's ROAR
  [82.5, 82.75, (t, u, T) => r9Close(R9SV, T, { bg: ['#ffe0a0', '#ff8a2a'], s: 9.5, hy: H * 0.5, face: -1, pz: { ...IP.roar, lean: -0.32 }, lines: '#ffffff', la: 0.5 })],
  // 82.75 - 84.75  in the dark: a hand reaches out... and his SISTER's hand takes it
  [82.75, 84.75, (t, u, T) => {
    iGrad([[0, '#0a1a12'], [1, '#22402c']]);
    const sv = lookFor(R9SV, 0), cb = lookFor(R9CB, 0), k = iEase.io(iseg(t, 0.2, 1.2)), gx = W / 2, gy = H * 0.55;
    const nub = (x0, y0, x1, y1, col) => { ctx.lineCap = 'round'; ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 128; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();   // (a stick ARM, the way they're drawn in the game:
      ctx.strokeStyle = col; ctx.lineWidth = 108; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); };                                                          //  a fat round-ended line - no hand)
    iGlow(gx, gy, 420, '#ffb060', 0.18 + 0.2 * k, false);   // (warm light where they meet)
    nub(W + OX + 100, H * 0.82, gx + 56, gy, sv.body || '#2b2226');
    nub(-OX - 100, H * 0.3, lerp(-OX - 60, gx - 56, k), lerp(H * 0.36, gy, k), cb.body || '#ececec');
    if (k > 0.95) iGlow(gx, gy, 140, '#fff0c0', 0.3);
  }],
  // 84.75 - 87.13  the two of them walk off into the forest... the camera tilts up through the trees to the MOON
  [84.75, 87.13, (t, u, T) => {
    const tilt = iEase.io(iseg(t, 0.8, 2.2)) * H * 0.9;
    iGrad([[0, '#0a2a3a'], [1, '#1a4a5a']]);
    ctx.save(); ctx.translate(0, tilt);
    r9Moon(W / 2, -H * 0.55, 60, 1, ['#ffffff', '#e0f4ff', '#a8d0e8']);
    for (let i = 0; i < 14; i++) { ctx.fillStyle = i % 2 ? '#0e3a48' : '#0a2e3a'; ctx.beginPath(); ctx.ellipse(W * (i / 13), -H * 0.1 + ih(i, 1251) * 80, 160, 120, 0, 0, Math.PI * 2); ctx.fill(); }
    r9Cedars(['#0a2a34'], 0, 1252, 8, 'rgba(0,0,0,0)');
    ctx.fillStyle = '#06161c'; ctx.fillRect(-OX, H * 0.86, SW, H);
    const s = 1.8 - u * 0.4; r9Box(W * 0.56, H * 0.98, s, -1); iFig(R9SV, W * 0.56, H * 0.98, s, -1, r9Walk(T)); iFig(R9CB, W * 0.44, H * 0.98, s, -1, r9Walk(T + 0.5), { noScythe: true });
    ctx.restore();
  }],
  // 87.13 - 89.35  SEVON - his eyes, close, burning, set on what's ahead
  [87.13, 89.35, (t, u, T) => {
    iGrad([[0, '#2a0a04'], [1, '#5a1a0a']]);
    const hd = r9Close(R9SV, T, { s: 15 + u * 1.2, hx: W * 0.45, hy: H * 0.5, face: 1, pz: { ...IP.stand, lean: 0.1 } });
    iEyes(hd, 1, R9C.fire, 1, 1.5); iGlow(hd.x, hd.y, hd.r * 1.5, R9C.fire, 0.2 + 0.1 * Math.sin(T * 6));
    iMotes(30, '#ffb04a', 0.5, T, 1261, 60, -80, 4);
    iFlash('#000', iseg(t, 1.7, 2.2));
  }],
];
const R9_SHAKE = [[11.18, 0.4, 10], [18.6, 0.4, 14], [25.9, 0.3, 10], [34.25, 0.2, 14], [34.8, 0.2, 14], [35.35, 0.2, 14], [37.7, 0.4, 10], [60.06, 0.4, 12],
  [65.6, 0.3, 14], [66.15, 0.5, 18], [67.6, 0.4, 10], [77.79, 0.5, 16], [80.04, 0.4, 12], [81.9, 0.4, 14], [82.5, 0.25, 18]];
INTROS.push({ id: 'gurenge', src: R9.src, len: R9.len, scenes: R9_SCENES, shake: R9_SHAKE });
