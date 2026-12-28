// =====================================================================
//  CLASHES AT THE SPEED OF LIGHT (after "Combat Gods REMAKE", 2:42)
//  Once two fighters lock up they're too fast to see: each one is just a curved BEAM OF LIGHT in their colour. The beams
//  shoot off in OPPOSITE directions, turn round and SLAM back together in the middle (different every time), a ring of light bursting out at every meeting. Then the
//  last stretch, back where it started: a point-blank flurry, all after-images and shock rings.
//  Only DRAWING lives here, worked out from the clash's own clock (a.t) and its list of meeting points (a.duel.path, made in
//  startClash) - no state and no Math.random, so online rollback can't upset it.
// =====================================================================
const CLASH_FLURRY = 20;                                             // flurry: pose changes a second
const clashIsLight = a => !!(a && a.type === 'clash' && a.duel && a.duel.path && a.t < CLASH_HOME);
const clashIsFlurry = a => !!(a && a.type === 'clash' && a.duel && a.duel.path && a.t >= CLASH_HOME);

// THEIR BEAM. c: its colour, core: the hot middle. fx: what it's made of - 'bolt' LIGHTNING (arc / hot: its arcs), 'fire' FLAMES
// (mid: between the outside and the core), 'water' (mid: the lighter water in it) - or nothing: pure light
const CLASH_COLORS = {
  COLBY:     { c: '#2f7bff', core: '#dcefff', fx: 'bolt', arc: '#6fb4ff', hot: '#ffffff' },     // blue lightning
  COLBALIAS: { c: '#a00014', core: '#ff3a3a', fx: 'bolt', arc: '#e0101c', hot: '#ff9c94' },     // dark red lightning
  SEVON:     { c: '#ff4a08', core: '#fff3b8', fx: 'fire', mid: '#ffa51a' },                      // flames
  FLAMEKING: { c: '#1a4dff', core: '#eafcff', fx: 'fire', mid: '#35b4ff' },                      // BLUE flames
  AIDEN:     { c: '#0f6fd8', core: '#e8fbff', fx: 'water', mid: '#4cc4ff' },                     // the sea
  HUNTER:    { c: '#2fe83c', core: '#e4ffe0' },                      // Legendary green
  COLTEN:    { c: '#0fae3c', core: '#d4ffd8' },                      // green (deeper than Hunter's)
  HAILIE:    { c: '#ff1f2e', core: '#ffe2e2' },                      // red
  LANCE:     { c: '#ffb81a', core: '#fffbe0' },                      // Super Saiyan gold
  LANCEJR:   { c: '#fff06a', core: '#ffffff' },                      // (paler gold than his dad's)
  OLDMAN:    { c: '#a866ff', core: '#f3e6ff' },                      // his purple electricity
};
// ...and every ALT SKIN has its own, to match it (still lightning / flames / water - only the colours change). A skin that isn't in
// here takes its colour from its swatch on the select screen, so a new skin gets a matching beam by itself; a colour here is used
// in place of the swatch, and a whole set { c, core, ... } as it is.
const CLASH_SKINS = {
  COLBY:     { DARK: '#1a3fb8', 'DARK WHITE': '#8f9cb4' },
  LANCE:     { DARK: '#2a6ad8', 'DARK CLASSIC': '#3f8cff', 'PURPLE CLASSIC': '#b67aff', 'PURPLE GI': '#5cf07a' },   // (purple gi: his ki is green)
  COLTEN:    { 'SPACE WOLVES': '#a4ccf4' },
  SEVON:     { MIDNIGHT: '#3148b8', 'WHITE RANGER': { c: '#e8b84a', mid: '#fff0c4', core: '#ffffff' } },              // (white flames, gold round the outside like his trim)
  COLBALIAS: { BLACK: { c: '#c9c9d4', core: '#050507', coreW: 14, arc: '#1a1a20', hot: '#ffffff' },                  // BLACK lightning (lit round the edges, or you'd never see it)
               'LIGHT BLACK': { c: '#8a8a98', core: '#17171c', coreW: 13, arc: '#3a3a44', hot: '#e4e4ee' }, DARK: '#6e0a14' },
  HUNTER:    { DARK: '#1a9a2c' },
  AIDEN:     { 'BLACK BONES': { c: '#272c38', mid: '#69748a', core: '#f4f8ff' },                                      // black water
               'LIGHT BLACK BONES': { c: '#49526a', mid: '#98a4bc', core: '#ffffff' }, DARK: { c: '#0a3a7a', mid: '#2878a8', core: '#c8ecf4' } },
  FLAMEKING: { LIGHT: { c: '#2f9dff', mid: '#a4e4ff', core: '#ffffff' }, 'ASHEN RONIN': { c: '#8d8779', mid: '#d8d0be', core: '#ffffff' } },   // (ash-white flames)
  OLDMAN:    { DARK: '#6a34b8' },
  LANCEJR:   { CLASSIC: '#ffd23f', MIDNIGHT: '#4456c0' },
};
const clashRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const clashMix = (h, to, k) => '#' + clashRgb(h).map(v => Math.round(lerp(v, to, k)).toString(16).padStart(2, '0')).join('');
const clashSkinMemo = {};
function clashBeamOf(p) {
  const base = CLASH_COLORS[p.char], alt = p.alt | 0, A = alt ? altList(p.char)[alt - 1] : null;
  if (!base) return { c: p.color || '#ffd23f', core: '#ffffff' };
  if (!A) return base;
  const key = p.char + alt; if (clashSkinMemo[key]) return clashSkinMemo[key];
  const own = (CLASH_SKINS[p.char] || {})[A.name];
  if (own && own.c) return clashSkinMemo[key] = { fx: base.fx, ...own };
  const v = clashRgb(own || (A.look.portal && !/^DARK/.test(A.name) ? A.look.portal : A.swatch)), lo = Math.min(...v) * 0.3, w = v.map(q => q - lo), dark = /^DARK/.test(A.name);
  const c = '#' + w.map(q => Math.round(q / Math.max(...w, 1) * (dark ? 168 : 250)).toString(16).padStart(2, '0')).join('');   // (as bright as it goes - a DARK skin's stays deep)
  return clashSkinMemo[key] = { fx: base.fx, c, mid: clashMix(c, 255, dark ? 0.28 : 0.45), arc: clashMix(c, 255, dark ? 0.2 : 0.4), core: clashMix(c, 255, dark ? 0.62 : 0.86), hot: clashMix(c, 255, dark ? 0.75 : 0.95) };
}
function clashColors(p, other) {
  const C = clashBeamOf(p); if (!other) return C;
  const O = clashBeamOf(other), a = clashRgb(C.c), b = clashRgb(O.c);
  if (O.fx !== C.fx) return C;                                       // (fire and water, lightning and light: no mixing those up)
  if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) > 95) return C;
  const pale = Math.min(...a) > 150, to = pale ? 40 : 255, R = { ...C };   // (the same colour, or as good as: the second one's a pale version of it - or a darker one, if it's pale already)
  for (const k of ['c', 'mid', 'arc']) if (R[k]) R[k] = clashMix(R[k], to, 0.55);
  if (!pale) R.core = '#ffffff';
  return R;
}

// where fighter i's beam is at time t: off from one meeting point his own way, round, and back in to the next
function clashBeamAt(D, i, t) {
  const n = D.path.length - 1, q = clamp(t / CLASH_BLOW, 0, n - 0.0001), k = Math.floor(q), u = q - k;
  const P = D.path[k], Q = D.path[k + 1], G = Q.go[i], v = 1 - u, c0 = v * v * v, c1 = 3 * v * v * u, c2 = 3 * v * u * u, c3 = u * u * u;
  const y = c0 * P.y + c1 * G[1] + c2 * G[3] + c3 * Q.y, floor = floorAt((P.x + Q.x) / 2) - 40;
  return { x: c0 * P.x + c1 * G[0] + c2 * G[2] + c3 * Q.x, y: y > floor ? floor + 28 * (1 - Math.exp((floor - y) / 28)) : y };   // (skims the floor, never goes through it)
}
// a tapering ribbon along points (thin at the tail, w wide at the head)
function clashRibbon(pts, w, color, alpha) {
  const L = [], R = [], n = pts.length - 1;
  for (let i = 0; i <= n; i++) {
    const A = pts[Math.max(0, i - 1)], B = pts[Math.min(n, i + 1)], dx = B.x - A.x, dy = B.y - A.y, l = Math.hypot(dx, dy) || 1;
    const h = w / 2 * Math.pow(i / n, 0.8) * (i === n ? 0.35 : 1);
    L.push([pts[i].x - dy / l * h, pts[i].y + dx / l * h]); R.push([pts[i].x + dy / l * h, pts[i].y - dx / l * h]);
  }
  ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.beginPath();
  L.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
  for (let i = n; i >= 0; i--) ctx.lineTo(R[i][0], R[i][1]);
  ctx.closePath(); ctx.fill();
}
// FLAMES along a beam: a solid burning body with tongues streaming back off it and curling up, a new shape every blink (three
// layers: outside, middle, core)
function clashFire(pts, C, tk, low) {
  const n = pts.length - 1;
  [[C.c, 1, 0.85], [C.mid, 0.64, 0.95], [C.core, 0.3, 1]].forEach(([col, sz, al], L) => {
    clashRibbon(pts, 30 * sz, col, al);                              // (the body of it: one solid streak...)
    ctx.globalAlpha = al; ctx.fillStyle = col; ctx.beginPath();
    for (let j = 1; j <= n; j++) {
      const p = pts[j], q = pts[j - 1], dx = p.x - q.x, dy = p.y - q.y, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, k = j / n;
      const r = (3 + 13 * k) * sz * (0.8 + 0.4 * hash(j * 7 + tk * 3));
      if (low && j % 2) continue;                                    // (...with tongues off it)
      const h = hash(j * 11 + tk * 5), sd = hash(j * 5 + tk) < 0.5 ? -1 : 1, len = (30 + 84 * h) * (0.3 + 0.7 * k) * sz, out = len * (0.1 + 0.3 * hash(j * 3 + tk * 7)) * sd;
      const nx = -uy, ny = ux, tx = p.x - ux * len + nx * out, ty = p.y - uy * len + ny * out - len * 0.32;   // (the tip: back, a bit out, and up)
      const bx = p.x - ux * len * 0.45 + nx * (out * 1.3 + r * sd), by = p.y - uy * len * 0.45 + ny * (out * 1.3 + r * sd);
      ctx.moveTo(p.x + nx * r, p.y + ny * r); ctx.quadraticCurveTo(bx, by, tx, ty);
      ctx.quadraticCurveTo(p.x - ux * len * 0.4, p.y - uy * len * 0.4, p.x - nx * r, p.y - ny * r); ctx.closePath();
    }
    ctx.fill('nonzero');
  });
  for (let j = 0; j < (low ? 6 : 16); j++) {                         // embers drifting up off it
    const p = pts[Math.floor(hash(j * 19 + (tk >> 2)) * n)], r = 1.4 + hash(j * 7) * 2.6, up = (tk % 4) * 5;
    ctx.globalAlpha = 0.9; ctx.fillStyle = j % 3 ? C.mid : C.core;
    ctx.fillRect(p.x + (hash(j * 23 + (tk >> 2)) - 0.5) * 70, p.y - 14 - up - hash(j * 31 + (tk >> 2)) * 46, r * 2, r * 2);
  }
}
// WATER: a rolling stream - two strands twisting round each other, foam along its edges, spray flung off and falling
function clashWater(pts, C, t, tk, low) {
  const n = pts.length - 1;
  const strand = (amp, ph) => pts.map((p, j) => {
    const a = pts[Math.max(0, j - 1)], b = pts[Math.min(n, j + 1)], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, o = Math.sin(j * 0.75 - t * 38 + ph) * amp * Math.min(1, j / n * 1.6);
    return { x: p.x - dy / l * o, y: p.y + dx / l * o };
  });
  clashRibbon(strand(5, 0), 42, C.c, 0.55);
  clashRibbon(strand(11, 0), 24, C.c, 0.95); clashRibbon(strand(11, Math.PI), 22, C.mid, 0.85);
  clashRibbon(strand(6, 1.4), 7, C.core, 0.9);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4;                  // (the foam: broken white lines down both edges)
  for (const ph of [0.4, 0.4 + Math.PI]) {
    const e = strand(17, ph); ctx.globalAlpha = 0.85; ctx.beginPath();
    for (let j = 3; j < n; j++) if (hash(j * 5 + (tk >> 1) + ph) > 0.35) { ctx.moveTo(e[j].x, e[j].y); ctx.lineTo(e[j + 1].x, e[j + 1].y); }
    ctx.stroke();
  }
  const H = pts[n];
  for (let j = 0; j < (low ? 10 : 30); j++) {                        // spray (the further back, the longer it's been falling)
    const i = 1 + Math.floor(hash(j * 13) * (n - 1)), age = 1 - i / n, p = pts[i], r = 1.8 + hash(j * 7) * 4;
    ctx.globalAlpha = 0.95 - age * 0.5; ctx.fillStyle = j % 3 ? C.mid : '#ffffff';
    ctx.beginPath(); ctx.arc(p.x + (hash(j * 17) - 0.5) * (30 + 110 * age), p.y + (hash(j * 29) - 0.6) * (30 + 70 * age) + 80 * age * age, r, 0, 7); ctx.fill();
  }
  for (let j = 0; j < 6; j++) {                                      // (white water at the front of it)
    const an = hash(j * 3 + tk) * 7, d = hash(j * 5 + tk) * 15; ctx.globalAlpha = 0.8; ctx.fillStyle = j % 2 ? '#ffffff' : '#bfeaff';
    ctx.beginPath(); ctx.arc(H.x + Math.cos(an) * d, H.y + Math.sin(an) * d, 4 + hash(j * 9 + tk) * 6, 0, 7); ctx.fill();
  }
}
function clashGlowBall(x, y, r, rgb, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgb); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.globalAlpha = alpha; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
// the ring of light where they meet: a hot white band that swells and thins out, with a tilted halo round it
function clashRing(x, y, age, life, size, tilt, from = 0.3) {
  const k = age / life; if (k < 0 || k >= 1) return;
  const r = lerp(size * from, size, easeOut(k)), ink = sketch ? '#222222' : '#ffffff';
  ctx.strokeStyle = ink;
  ctx.globalAlpha = 0.28 * (1 - k); ctx.lineWidth = lerp(size * 0.34, 5, k); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke();
  ctx.globalAlpha = (1 - k) * (1 - k * 0.3); ctx.lineWidth = lerp(size * 0.13, 1.5, easeOut(k)); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke();
  if (tilt !== null && k < 0.7) {
    ctx.globalAlpha = 0.9 * (1 - k / 0.7); ctx.lineWidth = lerp(size * 0.07, 1, k);
    ctx.beginPath(); ctx.ellipse(x, y, r * 1.75, r * 0.24, tilt, 0, 7); ctx.stroke();
  }
}

// ---- BEHIND the fighters: the world drops dark, and (flurry) speed lines, after-images, Colbalias's clones ----
function drawClashBack() {
  for (const f of fighters) {
    const a = f.action; if (!a || a.type !== 'clash' || !a.leader || !a.duel || !a.duel.path || f.respawnTimer > 0) continue;
    const vb = viewBounds(), fl = clashIsFlurry(a), party = REAL_FIGHTERS > 2;
    ctx.save();
    ctx.globalAlpha = clamp(a.t / 0.08, 0, 1) * clamp((a.dur - a.t) / 0.08, 0, 1);
    ctx.fillStyle = sketch ? 'rgba(0,0,0,0.08)' : party ? 'rgba(6,4,12,0.22)' : 'rgba(6,4,12,0.56)';
    ctx.fillRect(vb.l - 80, vb.t - 80, vb.r - vb.l + 160, vb.b - vb.t + 160);
    if (fl) {
      const H0 = a.duel.path[a.duel.path.length - 1], tk = Math.floor(a.t * CLASH_FLURRY);
      ctx.fillStyle = sketch ? '#333333' : '#ffffff';
      for (let i = 0; i < (lowQuality() ? 12 : 26); i++) {            // speed lines, thrown out from the two of them
        const an = hash(i * 13 + tk * 7) * Math.PI * 2, r0 = 110 + hash(i * 5 + tk) * 120, w = 0.006 + hash(i * 3 + tk * 11) * 0.03, r1 = r0 + 260 + hash(i + tk * 3) * 500;
        ctx.globalAlpha = 0.05 + hash(i * 17 + tk) * 0.13;
        ctx.beginPath(); ctx.moveTo(H0.x + Math.cos(an) * r0, H0.y + Math.sin(an) * r0);
        ctx.lineTo(H0.x + Math.cos(an - w) * r1, H0.y + Math.sin(an - w) * r1); ctx.lineTo(H0.x + Math.cos(an + w) * r1, H0.y + Math.sin(an + w) * r1); ctx.fill();
      }
    }
    ctx.restore();
    if (fl && a.key !== 'grab') for (const p of a.duel.p) clashAfterImages(p, a.duel.p[0] === p ? null : a.duel.p[0]);
  }
}
function clashAfterImages(p, other) {
  const a = p.action; if (!clashIsFlurry(a)) return;
  const st = clashStyleOf(p), clones = st && st.clones, base = figureOf(p), sd = a.cur !== undefined ? a.cur : a.side, tk = Math.floor(a.t * CLASH_FLURRY), glow = clashColors(p, other).c;
  for (let j = lowQuality() ? 1 : 3; j >= 1; j--) {                 // where they were a blink ago
    const h = hash((tk - j) * 9 + a.parity * 31) - 0.5;
    drawFigure({ ...base, x: a.anchorX + sd * (8 + j * 9), y: a.anchorY + h * 34, face: -sd, pose: clashFlurryPose(p, a, j) }, { alpha: 0.42 - j * 0.09, tint: sketch ? '#9a9a9a' : glow });
  }
  if (clones) for (const [ox, oy, j] of [[0, 0, 0], [-sd * 6, -74, 1]]) {   // COLBALIAS: his clones do the fighting, he stands back
    drawFigure({ ...base, x: a.anchorX + ox, y: a.anchorY + oy, face: -sd, pose: clashFlurryPose(p, a, j) }, { alpha: 0.95 });
  }
}
// a different blow every blink: wind-up, strike, on to the next move (back = how many poses ago)
const CLASH_POOL = ['jab', 'jab2', 'sideGround', 'jab3', 'upGround', 'dashAttack', 'fair'];
function clashFlurryPose(p, a, back = 0) {
  const st = clashStyleOf(p), ms = (st ? st.keys : CLASH_POOL).map(k => p.moveset[k]).filter(m => m && m.wind && m.strike);
  const tk = Math.max(0, Math.floor(a.t * CLASH_FLURRY) - back + a.parity), m = ms.length ? ms[(tk >> 1) % ms.length] : p.moveset.jab;
  const s = { ...(tk % 2 ? (m.strike2 || m.strike) : m.wind) }; s.bob = (s.bob || 0) - 3; if (s.sc) s.sc = { ...s.sc, raw: false };
  return s;
}

// ---- IN FRONT: the beams, the rings, the flash ----
function drawClashLight() {
  for (const f of fighters) {
    const a = f.action; if (!a || a.type !== 'clash' || !a.leader || !a.duel || !a.duel.path || f.respawnTimer > 0) continue;
    const D = a.duel, t = a.t, low = lowQuality(), N = low ? 14 : 26;
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (t < CLASH_HOME + 0.14) D.p.forEach((p, i) => {
      const C = clashColors(p, i ? D.p[0] : null), col = sketch ? (i ? '#8c8c8c' : '#222222') : C.c, tk = Math.floor(t * 40);
      const line = (len, dy = 0, jag = 0, N = low ? 14 : 26) => {
        const t0 = Math.max(0, t - len), t1 = Math.min(t, CLASH_HOME), pts = [];
        if (t1 - t0 < 0.004) return null;
        for (let j = 0; j <= N; j++) { const q = clashBeamAt(D, i, lerp(t0, t1, j / N)); pts.push({ x: q.x, y: q.y + dy }); }
        if (jag) for (let j = 1; j < N; j++) { const h = (hash(j * 13 + tk * 7 + i) - 0.5) * jag, g = (hash(j * 29 + tk * 3 + i) - 0.5) * jag; pts[j].x += h; pts[j].y += g; }
        return pts;
      };
      const trail = (len, w, c, al, dy, jag) => { const pts = line(len, dy, jag); if (pts) clashRibbon(pts, w, c, al); return pts; };
      trail(0.36, 6, col, 0.5);                                     // (the glow it leaves hanging in the air)
      const fx = sketch ? null : C.fx;
      trail(0.17, 44, col, 0.2);
      if (fx === 'fire') { const f = line(0.17, 0, 0, low ? 24 : 54); if (f) clashFire(f, C, tk, low); }
      else if (fx === 'water') { const f = line(0.18); if (f) clashWater(f, C, t, tk, low); }
      else { trail(0.16, 21, col, 0.9); if (!sketch) trail(0.13, C.coreW || 6, C.core, 1); }
      if (fx === 'bolt') {                                      // LIGHTNING: it crackles along the beam, forking off it
        const z = trail(0.17, 9, C.arc, 0.95, 0, 46); trail(0.15, 4, C.hot, 1, 0, 34);
        if (z) for (let b = 0; b < (low ? 2 : 5); b++) {
          const s = z[2 + Math.floor(hash(b * 17 + tk * 5) * (N - 4))]; let an = hash(b * 7 + tk * 11) * Math.PI * 2, x = s.x, y = s.y;
          ctx.strokeStyle = b % 2 ? C.hot : C.arc; ctx.lineWidth = 2.6; ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.moveTo(x, y);
          for (let m = 0; m < 4; m++) { an += (hash(b * 5 + m * 3 + tk) - 0.5) * 1.8; x += Math.cos(an) * 19; y += Math.sin(an) * 19; ctx.lineTo(x, y); }
          ctx.stroke();
        }
      }
      const st = clashStyleOf(p);
      if (st && st.clones && a.key !== 'grab') { trail(0.13, 7, col, 0.8, -28); trail(0.1, 7, col, 0.8, 26); }   // (Colbalias: his clones, streaking alongside)
      if (t < CLASH_HOME && !sketch) { const h = clashBeamAt(D, i, t); clashGlowBall(h.x, h.y, 34, col, 0.8); }
    });
    for (let k = Math.max(0, Math.floor(t / CLASH_BLOW) - 2); k < D.path.length && k * CLASH_BLOW <= t; k++) {   // the meetings
      const P = D.path[k], age = t - k * CLASH_BLOW, big = k % CLASH_BLOWS === 0;
      if (age < 0.09 && !sketch) {
        clashGlowBall(P.x, P.y, big ? 330 : 230, 'rgba(255,240,215,1)', 0.75 * (1 - age / 0.09));
        const fy = floorAt(P.x); if (fy - P.y < 150 && fy - P.y > 0) { ctx.globalAlpha = 0.8 * (1 - age / 0.09); ctx.fillStyle = '#fff3dc'; ctx.beginPath(); ctx.ellipse(P.x, fy, 170, 9, 0, 0, 7); ctx.fill(); }   // (it lights the floor up)
      }
      clashRing(P.x, P.y, age, 0.3, big ? 175 : 125, k % 2 ? (hash(k * 7) - 0.5) * 2.4 : null);
    }
    if (clashIsFlurry(a)) {                                          // the flurry: a shock ring every couple of poses, halos tipped every way
      const H0 = D.path[D.path.length - 1], gap = 2 / CLASH_FLURRY, n = Math.floor((t - CLASH_HOME) / gap);
      for (let k = Math.max(0, n - 2); k <= n; k++) clashRing(H0.x + (hash(k * 3 + 1) - 0.5) * 30, H0.y + (hash(k * 5 + 2) - 0.5) * 34, t - CLASH_HOME - k * gap, 0.2, 112, hash(k * 11) * Math.PI, 0.6);
    }
    ctx.restore();
  }
}
