// ============================================================================
// INTRO 6 - "THE HERO": an homage to a high-octane superhero anime opening.
// COLTEN is the hero - bald-faced confidence turned up to eleven, a white cape, and the POWER FIST on in EVERY shot.
// Fists that ignite, a title over the planet, giant threats, one-punch craters, barrages, the gang of heroes, and the walk.
// Song time: every shot below is in seconds of the song (intro-the-hero.mp3).
// ============================================================================
const I6 = { src: 'sounds/battle/intro-the-hero.mp3', len: 89.5 };
const C6F = '"Arial Black", Impact, "Helvetica Neue", sans-serif';

// ---------------- THE KIT ----------------
// a white CAPE off his shoulders, streaming away from where he faces
function c6Cape(x, y, s, face, pz, T, len = 1, wind = 1) {
  const hd = iHead('COLTEN', x, y, s, face, pz), nx = hd.x - face * hd.r * 0.2, ny = hd.y + hd.r * 1.25, L = 70 * s * len, w1 = Math.sin(T * 7) * 10 * s * wind, w2 = Math.sin(T * 7 + 1.4) * 14 * s * wind;
  ctx.save(); ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(nx - 9 * s, ny); ctx.lineTo(nx + 9 * s, ny);
  ctx.quadraticCurveTo(nx - face * L * 0.35, ny + L * 0.3 + w1, nx - face * L * (0.95 + 0.1 * wind), ny + L * (0.55 - 0.25 * wind) + w2);
  ctx.lineTo(nx - face * L * (0.8 + 0.1 * wind), ny + L * (0.75 - 0.2 * wind) + w2 * 0.6); ctx.lineTo(nx - face * L * (0.6 + 0.05 * wind), ny + L * (0.85 - 0.15 * wind) + w1);
  ctx.quadraticCurveTo(nx - face * L * 0.2, ny + L * 0.55, nx - 9 * s, ny); ctx.closePath();
  const g = ctx.createLinearGradient(nx, ny, nx - face * L, ny + L * 0.6); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#c8ccd8');
  ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = Math.max(2, s * 1.6); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(nx - 8 * s, ny, 3 * s, 0, Math.PI * 2); ctx.arc(nx + 8 * s, ny, 3 * s, 0, Math.PI * 2); ctx.fill();   // the two clasps
  ctx.restore();
}
// THE HERO - cape, optional aura, the power fist always on (and glowing when hot)
function c6Colten(x, y, s, face, pz, T, o = {}) {
  if (o.aura) iAura(x, y, s, o.aura, T, o.auraA ?? 0.8, { tall: 1.3, bolts: 2 });
  if (o.cape !== false) c6Cape(x, y, s, face, pz, T, o.capeLen ?? 1, o.wind ?? 1);
  iFig('COLTEN', x, y, s, face, pz, { fist: true, hot: o.hot !== false, still: o.still, tint: o.tint, glow: o.glow, blur: o.blur, rot: o.rot, alpha: o.alpha });
  return iHead('COLTEN', x, y, s, face, pz);
}
// the POWER FIST in close-up: the whole hero drawn so his fist lands on (fx, fy)
function c6FistCU(fx, fy, s, face, pz, T, o = {}) { const h = iHand('COLTEN', 0, 0, s, face, pz); iFig('COLTEN', fx - h.x, fy - h.y, s, face, pz, { fist: true, hot: true, still: true, ...o }); }
// FIRE - flickering tongues, additive
function c6Fire(x, y, r, T, a = 1, seed = 1) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
  for (let i = 0; i < 26; i++) { const ph = (T * 2.2 + ih(i, seed)) % 1, an = ih(i, seed + 1) * Math.PI * 2, d = r * (0.3 + 0.6 * ih(i, seed + 2)), px = x + Math.cos(an) * d, py = y + Math.sin(an) * d * 0.8 - ph * r * 0.9, rr = r * (0.35 + 0.3 * ih(i, seed + 3)) * (1 - ph);
    const g = ctx.createRadialGradient(px, py, 0, px, py, rr); g.addColorStop(0, 'rgba(255,240,170,0.9)'); g.addColorStop(0.45, 'rgba(255,140,30,0.6)'); g.addColorStop(1, 'rgba(200,30,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, rr, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
// a huge BOOM - white core, gold, orange, rays
function c6Boom(x, y, r, k, T) {
  if (k <= 0) return; const R = r * (0.3 + k);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 28; i++) { const an = i / 28 * Math.PI * 2 + T * 0.3, l = R * (1.4 + 0.8 * ih(i, 61)); ctx.fillStyle = `rgba(255,${180 + (i % 3) * 25},80,${0.35 * (1 - k * 0.5)})`; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(an - 0.03) * l, y + Math.sin(an - 0.03) * l); ctx.lineTo(x + Math.cos(an + 0.03) * l, y + Math.sin(an + 0.03) * l); ctx.fill(); }
  const g = ctx.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,230,120,0.95)'); g.addColorStop(0.65, 'rgba(255,110,20,0.75)'); g.addColorStop(1, 'rgba(120,10,0,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}
// credits - small white lines, centred
// a roster 1v1 for the shots WITHOUT Colten (intro 7's duel engine): A opens with string a, B answers with string b, back and forth
//  (figA: A's look - Hunter's rage form, Hailie's psychic glow)
function c6Fight(A, B, x, y, s, T, t0, a = 0, b = 0, figA = {}) {
  if (typeof c7Duel !== 'function' || !K7[A] || !K7[B]) return;
  c7Duel({ ch: A, fig: figA }, { ch: B }, x, y, s, T, t0, [[0, K7[A][a % K7[A].length]], [1, K7[B][b % K7[B].length]]], { gap: 96 });
}
function c6Credits(lines, x, y, a = 1) { ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.shadowColor = '#000'; ctx.shadowBlur = 6;
  lines.forEach((l, i) => { ctx.fillStyle = '#fff'; ctx.font = i % 2 ? `900 22px ${C6F}` : `bold 13px ${C6F}`; ctx.fillText(l, x, y + Math.floor(i / 2) * 50 + (i % 2) * 17); }); ctx.restore(); }
// the PLANET from orbit, the sun cresting the rim
function c6Planet(T, k = 1) {
  iFill('#000'); ctx.fillStyle = '#fff'; for (let i = 0; i < 90; i++) ctx.fillRect(ih(i, 71) * W, ih(i, 72) * H * 0.6, 2, 2);
  const cx = W / 2, cy = H * 1.55, R = H * 1.15;
  const g = ctx.createRadialGradient(cx, cy - R * 0.4, R * 0.2, cx, cy, R); g.addColorStop(0, '#2a6ac8'); g.addColorStop(0.8, '#0a2a6a'); g.addColorStop(1, '#04102a'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7ac8ff'; ctx.lineWidth = 6; ctx.shadowColor = '#7ac8ff'; ctx.shadowBlur = 30; ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); ctx.shadowBlur = 0;
  iGlow(cx, cy - R, 220 * k, '#ffffff', 0.9 * k); iStreaks(0, 2, '#ffffff', 0.6 * k, T, 73, W, 3);
}
// the TITLE - steel letters, a light sweep, then red
function c6Title(x, y, sc, mode, T, sweep = -1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `900 96px ${C6F}`;
  const txt = 'ONE PUNCH COLTEN';
  if (mode === 'steel') { const g = ctx.createLinearGradient(0, -48, 0, 48); g.addColorStop(0, '#f4f4f8'); g.addColorStop(0.5, '#6a6a78'); g.addColorStop(1, '#d8d8e0'); ctx.fillStyle = '#05050a'; ctx.fillText(txt, 0, 0); ctx.strokeStyle = g; ctx.lineWidth = 4; ctx.strokeText(txt, 0, 0); }
  else { ctx.lineWidth = 10; ctx.strokeStyle = '#ffffff'; ctx.strokeText(txt, 0, 0); ctx.fillStyle = '#e8101a'; ctx.fillText(txt, 0, 0); ctx.font = `900 30px ${C6F}`; ctx.fillStyle = '#fff'; ctx.fillText('— THE POWER FIST —', 0, 74); }
  ctx.restore();
  if (sweep >= 0) { const sx = lerp(-W * 0.2, W * 1.2, sweep); ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(sx, y, 0, sx, y, 380); g.addColorStop(0, 'rgba(255,240,255,0.95)'); g.addColorStop(0.3, 'rgba(180,90,255,0.6)'); g.addColorStop(1, 'rgba(60,0,120,0)'); ctx.fillStyle = g; ctx.fillRect(sx - 400, y - 120, 800, 240); ctx.restore(); }
}
// a simple painted landscape: sky, ranges, ground
function c6Land(sky, ranges, ground, T, seed) {
  iGrad(sky); ranges.forEach((col, k) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-OX, H); for (let i = 0; i <= 14; i++) ctx.lineTo(-OX + i * SW / 14, H * (0.42 + k * 0.1) - ih(i, seed + k) * H * (0.28 - k * 0.06)); ctx.lineTo(W + OX, H + OY); ctx.lineTo(-OX, H + OY); ctx.fill(); });
  if (ground) { ctx.fillStyle = ground; ctx.fillRect(-OX, H * 0.82, SW, H); }
}
// BOLTS of lightning from the sky to a point
function c6Lightning(x, y, T, col = '#e8f0ff', n = 2) { for (let k = 0; k < n; k++) { ctx.save(); ctx.strokeStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 20; ctx.lineWidth = 5 - k * 2; ctx.beginPath(); let px = x + (k - 0.5) * 120, py = -OY; ctx.moveTo(px, py);
  for (let i = 1; i <= 10; i++) { px = lerp(x + (k - 0.5) * 120, x, i / 10) + (ih(i + k * 20, Math.floor(T * 12)) - 0.5) * 80; py = lerp(-OY, y, i / 10); ctx.lineTo(px, py); } ctx.stroke(); ctx.restore(); } iGlow(x, y, 120, col, 0.8); }
const C6P = {
  hero: pose({ lean: -0.04, bob: 0, armA: [0.2, -0.1], armB: [-0.15, -0.1], legA: [0.25, 0.05], legB: [-0.2, 0.05] }),             // standing, arms easy
  thumbs: pose({ lean: -0.06, bob: 0, armA: [1.2, -1.6], armB: [-0.15, -0.1], legA: [0.25, 0.05], legB: [-0.2, 0.05] }),
  windup: pose({ lean: -0.2, bob: -16, armA: [-1.3, -1.1], armB: [1.2, -1.4], legA: [0.9, 0.5], legB: [-0.7, 0.3] }),
  punch: pose({ lean: 0.38, bob: -14, armA: [1.62, 0], armB: [-0.6, -1.4], legA: [1.0, 0.4], legB: [-0.95, 0.2] }),
  upper: pose({ lean: 0.1, bob: -8, armA: [2.85, -0.05], armB: [0.3, -1.6], legA: [0.6, 0.6], legB: [-0.5, 0.2] }),
  fly: pose({ lean: 0.9, bob: 0, armA: [2.7, 0], armB: [-0.4, -0.3], legA: [-0.4, 0.3], legB: [-0.7, 0.5] }),
  run: pose({ lean: 0.45, bob: -6, armA: [1.1, -1.4], armB: [-1.0, -1.0], legA: [1.1, 0.6], legB: [-0.9, 0.9] }),
  flex: pose({ lean: -0.08, bob: -6, armA: [1.6, -2.0], armB: [1.4, -2.1], legA: [0.45, 0.1], legB: [-0.4, 0.1] }),
};
const c6Walk = ph => ({ ...C6P.hero, legA: [0.45 * Math.sin(ph), 0.2 + 0.2 * Math.sin(ph + 1)], legB: [-0.45 * Math.sin(ph), 0.2 - 0.2 * Math.sin(ph + 1)], armA: [-0.25 * Math.sin(ph), -0.15], armB: [0.25 * Math.sin(ph), -0.15], bob: -3 * Math.abs(Math.cos(ph)) });
const c6Glare = (hd, face, k = 1) => iEyes(hd, face, '#ffffff', k, 1.1);

// ---------------- THE PUNCH: wind up BEHIND him, SNAP to full stretch, hitstop on contact, follow through ----------------
const C6K = {
  ready: pose({ lean: 0.05, bob: -10, armA: [0.6, -1.9], armB: [1.1, -1.2], legA: [0.7, 0.2], legB: [-0.55, 0.3] }),          // guard up
  wind: pose({ lean: -0.3, bob: -16, armA: [-2.0, -0.9], armB: [1.4, -0.4], legA: [0.8, 0.25], legB: [-0.65, 0.4] }),          // fist drawn back behind his shoulder, lead hand aiming
  hit: pose({ lean: 0.5, bob: -20, armA: [1.6, 0], armB: [-1.2, -0.6], legA: [1.15, 0.35], legB: [-1.05, 0.1] }),              // FULL STRETCH, the other arm ripped back, lunging
  uwind: pose({ lean: 0.25, bob: -26, armA: [-0.8, -0.4], armB: [1.2, -1.2], legA: [1.0, 0.6], legB: [-0.8, 0.5] }),          // uppercut: sunk low, fist down behind
  uhit: pose({ lean: -0.08, bob: -2, armA: [2.95, -0.05], armB: [-0.6, -1.0], legA: [0.5, 0.1], legB: [-0.6, 0.3] }),          // uppercut: straight up
};
// the pose of ONE punch that lands at song time tI.  o: up (uppercut), wind / snap / hold / back (seconds), ready, after
function c6PunchPose(T, tI, o = {}) {
  const R = o.ready || C6K.ready, Wp = o.up ? C6K.uwind : C6K.wind, Hp = o.up ? C6K.uhit : C6K.hit;
  const wd = o.wind ?? 0.5, sd = o.snap ?? 0.1, hd = o.hold ?? 0.3, bd = o.back ?? 0.45, t1 = tI - sd;
  if (T < t1) { const w = iEase.out(iseg(T, t1 - wd, t1)), q = Math.sin(T * 70) * 0.05 * w, P = iLerpPose(R, Wp, w);        // LOADING - the arm shakes at full draw
    return { pz: { ...P, armA: [P.armA[0] + q, P.armA[1]], bob: P.bob + q * 20 }, ph: 'wind', k: w }; }
  if (T < tI) { const s = iseg(T, t1, tI), e = s * s, P = iLerpPose(Wp, Hp, e);                                               // the SNAP - accelerating, the forearm whips forward first
    if (o.up) { const th = lerp(Wp.armA[0], Hp.armA[0], e), fa = lerp(Wp.armA[0] - Wp.armA[1], Hp.armA[0] - Hp.armA[1], Math.sqrt(e)); return { pz: { ...P, armA: [th, th - fa] }, ph: 'snap', k: s }; }
    // a STRAIGHT punch: the fist travels a straight line from behind his shoulder, past his chest, to full stretch (2-bone IK, elbow tucked)
    const fk = A => { const a2 = A[0] - A[1]; return [Math.sin(A[0]) * 16 + Math.sin(a2) * 15, Math.cos(A[0]) * 16 + Math.cos(a2) * 15]; };
    const [x0, y0] = fk(Wp.armA), [x1, y1] = fk(Hp.armA), hx = lerp(x0, x1, e), hy = lerp(y0, y1, e) + 12 * Math.sin(Math.PI * e);
    const d = Math.max(1.5, Math.min(30.9, Math.hypot(hx, hy))), phi = Math.atan2(hx, hy), al = Math.acos(Math.max(-1, Math.min(1, (256 + d * d - 225) / (32 * d))));
    const th = phi - al, a2 = Math.atan2(hx - Math.sin(th) * 16, hy - Math.cos(th) * 16);
    return { pz: { ...P, armA: [th, th - a2] }, ph: 'snap', k: s }; }
  const a = T - tI;
  if (a < hd) return { pz: { ...Hp, lean: Hp.lean + Math.exp(-a * 14) * 0.12 }, ph: 'hit', k: a / hd };                       // CONTACT - held, overshooting
  const b = iseg(a, hd, hd + bd); return { pz: iLerpPose(Hp, o.after || R, iEase.io(b)), ph: 'after', k: b };
}
// the fist's path in the instant before contact: a hot swoosh
function c6Smear(x, y, s, face, T, tI, o = {}) {
  const sd = o.snap ?? 0.1; if (T < tI - sd || T > tI + 0.12) return;
  const pts = []; for (let i = 0; i <= 12; i++) { const tt = tI - sd + sd * i / 12; if (tt > T) break; pts.push(iHand('COLTEN', x, y, s, face, c6PunchPose(tt, tI, o).pz)); }
  if (pts.length < 2) return; const fade = T > tI ? 1 - iseg(T, tI, tI + 0.12) : 1;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = fade;
  for (const [w, col] of [[30, 'rgba(255,120,30,0.35)'], [16, 'rgba(255,220,140,0.6)'], [6, 'rgba(255,255,255,0.95)']]) { ctx.strokeStyle = col; ctx.lineWidth = w * s; ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke(); }
  ctx.restore();
}
// CONTACT: a white frame, a black frame, the starburst, shockwave rings, impact lines, sparks.  a = seconds since the hit
function c6Impact(x, y, sz, a, T, col = '#ffb030', o = {}) {
  if (a < 0 || a > 0.75) return;
  if (!o.noFlash) { if (a < 0.05) iFlash('#ffffff', 0.9); else if (a < 0.1) iFlash('#000000', 0.45); }
  if (a < 0.3) iSpeedLines(x, y, 70, '#ffffff', 0.85 * (1 - a / 0.3), sz * 0.9, T, 140, 6);
  i2Hit(x, y, sz, col, a / 0.35);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let r = 0; r < 3; r++) { const k = iseg(a, r * 0.05, 0.45 + r * 0.1); if (k <= 0 || k >= 1) continue;
    ctx.strokeStyle = r === 1 ? col : '#ffffff'; ctx.globalAlpha = (1 - k) * 0.9; ctx.lineWidth = sz * 0.3 * (1 - k) + 2; ctx.beginPath(); ctx.ellipse(x, y, sz * (0.4 + k * 3.4), sz * (0.4 + k * 3.4) * 0.72, 0, 0, Math.PI * 2); ctx.stroke(); }
  ctx.restore();
  ctx.save(); ctx.globalAlpha = 1 - a / 0.75;
  for (let i = 0; i < 16; i++) { const an = ih(i, 140) * Math.PI * 2, d = a * (5 + 7 * ih(i, 141)) * sz; ctx.fillStyle = i % 2 ? '#fff0b0' : col; ctx.fillRect(x + Math.cos(an) * d - 4, y + Math.sin(an) * d + a * a * 500 - 4, 8, 8); }
  ctx.restore();
}
// COLTEN throwing one punch that LANDS at song time tI - wind-up, smear, hitstop judder, impact.  o.ix/o.iy/o.isz: where it hits
function c6Puncher(x, y, s, face, T, tI, o = {}) {
  const P = c6PunchPose(T, tI, o), a = T - tI, j = a >= 0 && a < 0.1 ? (ih(Math.floor(T * 60), 7) - 0.5) * 3 * s : 0;
  const fast = P.ph === 'snap' || P.ph === 'hit';
  if (P.ph === 'wind' && P.k > 0.5 && !o.noLines) iSpeedLines(x, y - 45 * s, 40, '#ffffff', 0.25 * P.k, 60 * s, T, 142, 3);
  c6Smear(x + j, y, s, face, T, tI, o);
  const hd = c6Colten(x + j, y, s, face, P.pz, T, { wind: fast ? 2.4 : 1.2, aura: o.aura, auraA: o.auraA, glow: P.ph === 'wind' ? '#ffb040' : undefined, blur: 24 * P.k, rot: o.rot, hot: fast ? 60 : false });
  const h = iHand('COLTEN', x + j, y, s, face, P.pz);
  if (P.ph === 'wind') { iGlow(h.x, h.y, 26 * s * P.k, '#ffb040', 0.8 * P.k); c6Fire(h.x, h.y, 14 * s * P.k, T, 0.6 * P.k, 31); }   // the fist CHARGING
  if (!o.noFX) c6Impact(o.ix ?? h.x + face * 10 * s, o.iy ?? h.y, o.isz ?? 34 * s, a, T, o.col, o);
  return { h, hd, P };
}
// the BARRAGE's fist, drawn ONCE (with its glow) onto its own canvas and stamped many times - redrawn a few times a second so the fire flickers
const C6FS = { w: 1400, h: 520, hx: 1180, hy: 260, s: 7, cv: null, at: -1 };
function c6FistSprite(T) {
  const f = Math.floor(T * 10); if (C6FS.cv && C6FS.at === f) return C6FS.cv;
  if (!C6FS.cv) { C6FS.cv = document.createElement('canvas'); C6FS.cv.width = C6FS.w; C6FS.cv.height = C6FS.h; }
  const c = C6FS.cv.getContext('2d'), keep = ctx; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, C6FS.w, C6FS.h);
  ctx = c; try { c6FistCU(C6FS.hx, C6FS.hy, C6FS.s, 1, C6K.hit, T, { glow: '#ff6a20', blur: 20 }); } finally { ctx = keep; }
  C6FS.at = f; return C6FS.cv;
}
// a yelling mouth on a close-up head
const c6Yell = (hd, face, k = 1) => { ctx.fillStyle = '#1a0a0a'; ctx.beginPath(); ctx.ellipse(hd.x + face * hd.r * 0.42, hd.y + hd.r * 0.45, hd.r * 0.36 * k, hd.r * 0.28 * k, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(hd.x + face * hd.r * 0.42 - hd.r * 0.25 * k, hd.y + hd.r * 0.22, hd.r * 0.5 * k, hd.r * 0.08); };
// shards of a broken sky/rock flying out from a point
function c6Shards(x, y, a, col, n = 22, seed = 150) { ctx.save(); for (let i = 0; i < n; i++) { const an = ih(i, seed) * Math.PI * 2, d = a * (300 + 900 * ih(i, seed + 1)), r = 20 + 50 * ih(i, seed + 2), px = x + Math.cos(an) * d, py = y + Math.sin(an) * d;
  ctx.save(); ctx.translate(px, py); ctx.rotate(a * 6 * (ih(i, seed + 3) - 0.5)); ctx.fillStyle = col; ctx.strokeStyle = '#000'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(r * 0.8, r * 0.3); ctx.lineTo(-r * 0.6, r * 0.7); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); } ctx.restore(); }

// ---------------- THE SHOTS (seconds are the SONG's) ----------------
const I6_SCENES = [
  // 0 - 4.75  black... THE POWER FIST rises out of the dark, red-hot - and IGNITES
  [0, 4.75, (t, u, T) => {
    iFill('#000'); const k = iEase.out(iseg(t, 0.4, 1.6)), heat = iseg(t, 1.6, 2.2), hot = iseg(t, 2.4, 4.4);
    iGlow(W / 2, H * 0.48, 260, '#ff3a10', 0.3 + 0.5 * heat);
    if (t > 1.6) c6Fire(W / 2, H * 0.5, 240 + 60 * hot, T, 0.5 + 0.5 * heat, 3);
    ctx.save(); ctx.globalAlpha = k; c6FistCU(W / 2, H * 0.5 + (1 - k) * 80, 9, 1, { ...C6P.punch, armA: [1.62, 0] }, T, { glow: hot > 0 ? '#ffd040' : '#ff2a00', blur: 40 + 40 * hot }); ctx.restore();
    if (t > 1.9 && t < 2.3) c6Boom(W / 2, H * 0.48, 260, iseg(t, 1.9, 2.3), T);
    if (t > 2.3) { iFlash('#ff8a20', 0.25 * hot); c6Credits(['ORIGINAL WORK', 'THE DOODLE BROTHERS'], W / 2, H * 0.15, iseg(t, 2.4, 2.8)); }
  }],
  // 4.75 - 5.17  WHITE
  [4.75, 5.17, (t, u, T) => { iFill('#ffffff'); c6Credits(['ORIGINAL WORK', 'THE DOODLE BROTHERS'], W / 2, H * 0.15, 0.4); }],
  // 5.17 - 9.09  the fist fades to him - COLTEN, cape snapping, the wind-up... his face, deadly calm... and he PUNCHES THE CAMERA
  [5.17, 9.09, (t, u, T) => {
    iFill('#000'); const PI = { wind: 1.5, snap: 0.13, ready: C6P.hero };   // (fists down at his sides until he winds up)   // the punch LANDS at 9.03, right on the hit in the song
    if (t < 1.2) { ctx.save(); ctx.globalAlpha = 1 - iseg(t, 0, 1.0); c6FistCU(W / 2, H * 0.5, 9, 1, C6P.punch, T, { glow: '#fff', blur: 40 }); ctx.restore();
      ctx.save(); ctx.globalAlpha = iseg(t, 0.4, 1.2); c6Colten(W * 0.62, H * 1.08, 3.6, -1, C6P.hero, T, { wind: 1.4 }); ctx.restore(); }
    else if (T < 8.0) { const k = iEase.out(iseg(t, 1.2, 1.9)); iSpeedLines(W * 0.55, H * 0.45, 60, '#ffffff', 0.5 * k, 220, T, 51, 3);   // he turns... and DRAWS THE FIST BACK
      c6Puncher(W * 0.55, H * 1.1, 3.8, 1, T, 9.03, { ...PI, aura: '#ffd23f', auraA: 0.5 * k, noFX: true }); }
    else if (T < 8.9) { const z = iseg(T, 8.0, 8.9); iSpeedLines(W * 0.55, H * 0.42, 90, '#ffffff', 0.8, 150, T, 52, 5);   // DASHING at us, fist cocked behind, shaking with power
      const pz = c6PunchPose(T, 9.03, PI).pz, hd = iCloseUp('COLTEN', 5.5 + z * 1.5, 1, pz, W * (0.56 + Math.sin(T * 60) * 0.003), H * 0.42, { fist: true }); c6Glare(hd, 1, 1);
      const h = iHand('COLTEN', hd.fx, hd.fy, 5.5 + z * 1.5, 1, pz); iGlow(h.x, h.y, 120, '#ffb040', 0.8); c6Fire(h.x, h.y, 90, T, 0.7, 32); }
    else { const s = iseg(T, 8.9, 9.03), e = s * s; iSpeedLines(W / 2, H / 2, 100, '#ffffff', 0.95, 50, T, 53, 7);   // THE FIST - into the lens
      c6FistCU(W * lerp(0.3, 0.5, e), H * 0.5, lerp(6, 26, e), 1, C6K.hit, T, { glow: '#ffd040', blur: 70 });
      if (T >= 9.03) { iFlash('#c81a0a', 0.9); c6Impact(W / 2, H / 2, 260, T - 9.03, T, '#ff4010', { noFlash: true }); } }
  }],
  // 9.09 - 9.93  the punch LANDS - a white shockwave rips the screen
  [9.09, 9.93, (t, u, T) => {   // black ringing silence... then the WORLD SHATTERS (9.5)
    iFill('#000'); if (T < 9.5) { iGlow(W / 2, H / 2, 300, '#c81a0a', 0.6 * (1 - iseg(T, 9.09, 9.5))); return; }
    const a = T - 9.5; iFill('#f4f4f4'); c6Boom(W / 2, H / 2, 420, iEase.out(iseg(a, 0, 0.4)), T); c6Shards(W / 2, H / 2, a, '#1a1a1a', 30, 160);
    iSpeedLines(W / 2, H / 2, 100, '#000000', 0.6 * (1 - iseg(a, 0, 0.4)), 120, T, 54, 6); iFlash('#ffffff', 1 - iseg(a, 0, 0.12)); }],
  // 9.93 - 12.85  THE TITLE - steel letters out of the dark, a violet flare sweeping across them
  [9.93, 12.85, (t, u, T) => { iFill('#050308'); const k = iEase.out(iseg(t, 0, 0.5)); c6Title(W / 2, H * 0.5, lerp(1.3, 1.0, k), 'steel', T, (t % 1.5) / 1.5); iFlash('#c8a0ff', 0.6 * (1 - iseg(t, 0, 0.3))); }],
  // 12.85 - 18.02  the title in RED over the planet, the sun cresting the horizon
  [12.85, 18.02, (t, u, T) => { c6Planet(T, iEase.out(iseg(t, 0, 0.8))); c6Title(W / 2, H * 0.5, 1.0 + u * 0.04, 'red', T); iFlash('#ffffff', 0.8 * (1 - iseg(t, 0, 0.4))); }],
  // 18.02 - 20.35  THE THREATS - giants loom behind him one after another: Hunter in a rage, the Flame King, Colbalias - he doesn't even blink
  [18.02, 20.35, (t, u, T) => {
    const k = t < 0.58 ? 0 : t < 1.33 ? 1 : 2, [ch, bg, tint, eye] = [['HUNTER', ['#c86a10', '#3a1a04'], '#6a3a08', '#ffd23f'], ['FLAMEKING', ['#0a5a5a', '#021a1a'], '#0a3a3a', '#7affd8'], ['COLBALIAS', ['#c80a0a', '#ffffff'], '#5a0404', '#ff2a2a']][k];
    iGrad([[0, bg[0]], [1, bg[1]]]); iSpeedLines(W / 2, H * 0.4, 50, k === 2 ? '#ffffff' : '#000000', 0.35, 200, T, 55 + k, 4);
    const tI = k === 1 ? 19.0 : 20.26, rk = k > 0 && T > tI ? Math.exp(-(T - tI) * 6) : 0;          // (the giant reels from the hit)
    const hd = iCloseUp(ch, 12, k === 1 ? -1 : 1, IP.roar, W * 0.5 + rk * 90, H * 0.36 - rk * 30, { tint }); iEyes(hd, k === 1 ? -1 : 1, eye, 1, 1.6);
    if (k === 0) c6Colten(W * 0.32, H * 0.98, 1.4, 1, C6P.hero, T, { wind: 1.2 });
    else c6Puncher(W * 0.32, H * 0.98, 1.4, 1, T, tI, { ready: C6P.hero, wind: 0.3, snap: 0.08, ix: W * 0.47, iy: H * 0.4, isz: 110 });
  }],
  // 20.35 - 22.11  a sheer snowy cliff - a speck of a hero at the top
  [20.35, 22.11, (t, u, T) => {
    c6Land([[0, '#cfe4f4'], [1, '#ffffff']], ['#a8c0d8'], null, T, 81);
    ctx.fillStyle = '#2a3a4a'; ctx.beginPath(); ctx.moveTo(-OX, H * 0.25); ctx.lineTo(W * 0.35, H * 0.3); ctx.lineTo(W * 0.42, H + OY); ctx.lineTo(-OX, H + OY); ctx.fill(); ctx.fillStyle = '#f4f8ff'; ctx.beginPath(); ctx.moveTo(-OX, H * 0.22); ctx.lineTo(W * 0.36, H * 0.28); ctx.lineTo(W * 0.3, H * 0.34); ctx.lineTo(-OX, H * 0.3); ctx.fill();
    { const tI = T < 21.1 ? 20.86 : 21.32; c6Puncher(W * 0.3, H * 0.3, 0.7, 1, T, tI, { ready: C6P.hero, up: tI < 21, wind: 0.22, snap: 0.07, hold: 0.15, back: 0.25, isz: 46, noFlash: true }); if (T > tI && T < tI + 0.08) iFlash('#ffffff', 0.5); }
    for (let i = 0; i < 30; i++) ctx.fillRect((ih(i, 82) * W + T * 80) % W, (ih(i, 83) * H + T * 120) % H, 3, 3);
  }],
  // 22.11 - 23.11  night, a vast moon over the peaks, the hero tiny on a ridge
  [22.11, 23.11, (t, u, T) => { c6Land([[0, '#0a1430'], [1, '#2a3a5a']], ['#1a2238', '#0a0e1a'], null, T, 84); iGlow(W * 0.58, H * 0.32, 260, '#c8d0e8', 0.5, false); ctx.fillStyle = '#d8dcea'; ctx.beginPath(); ctx.arc(W * 0.58, H * 0.32, 190, 0, Math.PI * 2); ctx.fill(); c6Land([[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0)']], ['#0a0e1a'], null, T, 85); c6Puncher(W * 0.3, H * 0.66, 0.9, 1, T, 22.7, { ready: C6P.hero, wind: 0.3, snap: 0.08, isz: 70, noFlash: true }); if (T > 22.7 && T < 22.78) iFlash('#e8f0ff', 0.6); }],
  // 23.11 - 24.11  a GIANT stomps through the snow toward him - he's a dot at its feet
  [23.11, 24.11, (t, u, T) => { iGrad([[0, '#e8eef4'], [1, '#ffffff']]); iFig('COLBALIAS', W * 0.42, H * 1.15 + Math.abs(Math.sin(t * 6)) * 10, 5.5, 1, { ...IP.roar, lean: 0.3 }, { still: true, tint: '#2a2a30' }); iEyes(iHead('COLBALIAS', W * 0.42, H * 1.15, 5.5, 1, { ...IP.roar, lean: 0.3 }), 1, '#ff2020', 1, 1.4); c6Colten(W * 0.82, H * 0.92, 0.9, -1, C6P.hero, T); }],
  // 24.11 - 25.61  a lonely road at night - the hero walking... LIGHTNING hammers down on him (he doesn't care)
  [24.11, 25.61, (t, u, T) => { iGrad([[0, '#1a2030'], [1, '#05070a']]); ctx.fillStyle = '#1a1a1a'; ctx.beginPath(); ctx.moveTo(W * 0.46, H * 0.55); ctx.lineTo(W * 0.54, H * 0.55); ctx.lineTo(W * 0.9, H + OY); ctx.lineTo(W * 0.1, H + OY); ctx.fill(); ctx.strokeStyle = '#e8e0a0'; ctx.setLineDash([30, 30]); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(W / 2, H * 0.56); ctx.lineTo(W / 2, H); ctx.stroke(); ctx.setLineDash([]);
    c6Colten(W * 0.5, H * 0.75, 1.0, 1, c6Walk(t * 6), T); if (t > 0.6) { c6Lightning(W * 0.5, H * 0.68, T, '#f0f4ff', 2); iFlash('#ffffff', 0.4 * (1 - iseg(t, 0.6, 0.9))); } }],
  // 25.61 - 26.9  a sea of FIRE, yellow eyes in it - he walks right through
  [25.61, 26.9, (t, u, T) => { iGrad([[0, '#3a0800'], [1, '#c83a00']]); c6Fire(W * 0.3, H * 0.6, 300, T, 1, 9); c6Fire(W * 0.75, H * 0.55, 320, T + 0.5, 1, 10); for (const [x, y] of [[0.22, 0.4], [0.3, 0.42], [0.7, 0.3], [0.78, 0.32]]) iGlow(W * x, H * y, 26, '#ffe020', 1);
    c6Colten(W * 0.52, H * 0.96, 1.6, 1, c6Walk(t * 5), T); }],
  // 26.9 - 28.2  a METEOR falls on the planet - and something golden rockets up to meet it
  [26.9, 28.2, (t, u, T) => { c6Planet(T, 0.3); const mx = lerp(W * 0.75, W * 0.55, u), my = lerp(-OY, H * 0.35, u); iStreaks(1.9, 8, '#ffffff', 0.5, T, 86, 300, 4); iGlow(mx, my, 70, '#fff0c0', 1); if (T < 28.07) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(mx, my, 20, 0, Math.PI * 2); ctx.fill(); }
    const cy = lerp(H * 1.05, H * 0.55, iEase.out(iseg(T, 26.9, 28.07)));   // he rockets up to meet it - UPPERCUT on contact
    c6Puncher(W * 0.5, cy, 0.9, 1, T, 28.07, { up: true, wind: 0.6, snap: 0.12, aura: '#ffd23f', ix: W * 0.55, iy: H * 0.35, isz: 70 }); if (T > 28.07) c6Boom(W * 0.55, H * 0.35, 200, iseg(T, 28.07, 28.2), T); }],
  // 28.2 - 29.78  purple LIGHTNING over a volcano... then the LAVA cave - he stands in it unbothered
  [28.2, 29.78, (t, u, T) => {
    if (t < 0.8) { iGrad([[0, '#1a0a2a'], [1, '#3a1a3a']]); ctx.fillStyle = '#0a0608'; ctx.beginPath(); ctx.moveTo(W * 0.2, H + OY); ctx.lineTo(W * 0.42, H * 0.55); ctx.lineTo(W * 0.58, H * 0.55); ctx.lineTo(W * 0.8, H + OY); ctx.fill(); c6Lightning(W * 0.5, H * 0.55, T, '#ff8aff', 3); c6Colten(W * 0.5, H * 0.56, 0.6, 1, C6P.hero, T); }
    else { iGrad([[0, '#2a0800'], [1, '#ff6a10']]); ctx.fillStyle = '#1a0400'; ctx.beginPath(); ctx.ellipse(W / 2, -H * 0.1, W * 0.7, H * 0.55, 0, 0, Math.PI); ctx.fill(); c6Fire(W / 2, H * 0.9, 380, T, 0.9, 12); c6Colten(W * 0.5, H * 0.9, 1.5, 1, C6P.hero, T, { aura: '#ffb02a', auraA: 0.4 }); }
  }],
  // 29.78 - 30.61  a GIANT ROBOT straddles the ruins
  [29.78, 30.61, (t, u, T) => { iGrad([[0, '#c8ccd8'], [1, '#8a8a90']]); ctx.fillStyle = '#5a5e68'; ctx.fillRect(W * 0.32, H * 0.15, W * 0.36, H * 0.4); ctx.fillRect(W * 0.2, H * 0.3, W * 0.12, 40); ctx.fillRect(W * 0.68, H * 0.3, W * 0.12, 40); ctx.fillRect(W * 0.36, H * 0.55, 60, H * 0.4); ctx.fillRect(W * 0.6, H * 0.55, 60, H * 0.4); for (const x of [0.42, 0.58]) iGlow(W * x, H * 0.3, 24, '#ffd23f', 1);
    c6Puncher(W * 0.5, H * 0.95, 1.1, 1, T, 30.9, { wind: 0.7, snap: 0.1, noFX: true }); }],   // he sees it... and starts winding up
  // 30.61 - 31.36  ONE PUNCH - a colossal face caves in, the hero a dot on its cheek
  [30.61, 31.36, (t, u, T) => { iGrad([[0, '#e8e4d8'], [1, '#8a8478']]); const hurt = T > 30.9, hd = iCloseUp('HUNTER', 16, 1, hurt ? IP.hurt : IP.roar, W * 0.4 + (hurt ? -40 * iEase.out(iseg(T, 30.9, 31.2)) : 0), H * 0.5, { tint: '#6a5a48' });   // ONE PUNCH on 30.9
    c6Puncher(W * 0.74, H * 0.62, 1.3, -1, T, 30.9, { wind: 0.7, snap: 0.1, ix: W * 0.6, iy: H * 0.5, isz: 110, col: '#ffe040' }); if (hurt) c6Boom(W * 0.6, H * 0.5, 160, iseg(T, 30.9, 31.3), T); }],
  // 31.36 - 33.36  walking out of the monster jungle, bodies everywhere, cape fluttering - utterly bored
  [31.36, 33.36, (t, u, T) => { iGrad([[0, '#1a3a1a'], [1, '#0a1a0a']]); for (let i = 0; i < 10; i++) { ctx.fillStyle = `rgba(${40 + i * 4},${60 + i * 6},30,0.8)`; ctx.beginPath(); ctx.ellipse(ih(i, 91) * W, ih(i, 92) * H * 0.6, 160, 90, ih(i, 93), 0, Math.PI * 2); ctx.fill(); }
    for (let i = 0; i < 4; i++) iFig(['HUNTER', 'SEVON', 'AIDEN', 'FLAMEKING'][i], W * (0.15 + i * 0.24), H * 0.98, 1.5, i % 2 ? -1 : 1, { ...IP.hurt, lean: 1.3 }, { still: true, rot: 1.2 * (i % 2 ? -1 : 1), tint: '#3a2a3a' });
    c6Colten(W * 0.5, H * 0.95 + u * 20, 2.6 + u * 0.4, 1, c6Walk(t * 4), T); }],
  // 33.36 - 35.36  he crouches, then he's GONE - a blur of a sprint, credits trailing
  [33.36, 35.36, (t, u, T) => { iFill('#000'); iStreaks(0, 30, '#ffd23f', 0.5, T, 94, 500, 4); c6Colten(lerp(W * 0.85, W * 0.25, iEase.in(u)), H * 0.9, 3.2, -1, C6P.run, T, { wind: 2, aura: '#ffd23f', auraA: 0.4 }); c6Credits(['SERIES COMPOSITION', 'COLBY'], W / 2, H * 0.3, iseg(t, 0.2, 0.6)); }],
  // 35.36 - 37.36  THE FIST, close, red-hot, trembling with power
  [35.36, 37.36, (t, u, T) => { iGrad([[0, '#2a0400'], [1, '#000']]); iGlow(W / 2, H / 2, 300, '#ff2a00', 0.5); c6FistCU(W * 0.5 + Math.sin(T * 40) * 3, H * 0.5, 11, 1, C6P.punch, T, { glow: '#ff4010', blur: 60 }); c6Credits(['SERIES COMPOSITION', 'COLBY'], W / 2, H * 0.3); }],
  // 37.36 - 39.0  from behind - the cape, the desert, the long shadow
  [37.36, 39.0, (t, u, T) => { iGrad([[0, '#e8c890'], [1, '#a87a3a']]); ctx.fillStyle = 'rgba(60,30,10,0.4)'; ctx.beginPath(); ctx.moveTo(W * 0.5, H * 0.95); ctx.lineTo(W * 0.1, H + OY); ctx.lineTo(W * 0.3, H + OY); ctx.fill(); c6Colten(W * 0.5, H * 0.95, 3.2, -1, C6P.hero, T, { wind: 0.8, capeLen: 1.3 }); c6Credits(['CHARACTER DESIGN', 'HAILIE'], W * 0.72, H * 0.3); }],
  // 39.0 - 41.36  the gauntlet opens... closes into a FIST... then him, square-on, eyes shadowed
  [39.0, 41.36, (t, u, T) => {
    iFill('#0a0604');
    if (t < 1.4) { const k = iEase.out(iseg(t, 0.4, 1.0)); c6FistCU(W * 0.5, H * 0.5, 9 + k * 2, 1, iLerpPose({ ...C6P.punch, armA: [1.3, 0.6] }, C6P.punch, k), T, { glow: '#ff3a10', blur: 30 * k }); }
    else if (T < 40.95) { const hd = iCloseUp('COLTEN', 8, 1, C6P.flex, W * 0.5, H * 0.38, { fist: true }); ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.arc(hd.x, hd.y, hd.r * 1.02, Math.PI, 0); ctx.fill(); c6Glare(hd, 1, 1); }
    else { const s = iseg(T, 40.95, 41.18), e = s * s; iSpeedLines(W / 2, H / 2, 100, '#ffffff', 0.9, 50, T, 54, 7);   // ...and he PUNCHES THE LENS, on the hit
      c6FistCU(W * lerp(0.32, 0.5, e), H * 0.5, lerp(6, 24, e), 1, C6K.hit, T, { glow: '#ffd040', blur: 60 });
      if (T >= 41.18) { iFlash('#c81a0a', 0.8 * (1 - iseg(T, 41.18, 41.36))); c6Impact(W / 2, H / 2, 240, T - 41.18, T, '#ff4010', { noFlash: true }); } }
    c6Credits(['CHARACTER DESIGN', 'HAILIE'], W * 0.5, H * 0.12);
  }],
  // 41.36 - 43.5  a giant mesa over the forest - the stillness before
  [41.36, 43.5, (t, u, T) => { c6Land([[0, '#4a90e0'], [1, '#c8e4ff']], ['#8aa0b0'], null, T, 101); iMesa(W * 0.6, H * 0.85, 380, 420, '#d8c0a0', '#8a6a48', '#4a8a3a', 3); ctx.fillStyle = '#0a1a0a'; for (let i = 0; i < 26; i++) { const x = i * W / 25, h = 80 + ih(i, 102) * 90; ctx.beginPath(); ctx.moveTo(x - 30, H + OY); ctx.lineTo(x, H - h); ctx.lineTo(x + 30, H + OY); ctx.fill(); }
    const top = H * 0.85 - 420, ck = iseg(T, 43.02, 43.3);
    if (ck > 0) { ctx.strokeStyle = '#2a1a0a'; ctx.lineWidth = 5; ctx.lineCap = 'round'; for (let i = 0; i < 6; i++) { ctx.beginPath(); let px = W * 0.6 + 12, py = top + 6; ctx.moveTo(px, py); for (let j = 1; j <= 5; j++) { px += (ih(i * 9 + j, 103) - 0.5) * 70; py += 70 * ck; ctx.lineTo(px, py); } ctx.stroke(); } }   // the mesa CRACKS
    c6Puncher(W * 0.6, top + 4, 0.6, 1, T, 43.02, { ready: C6P.hero, wind: 0.35, snap: 0.08, isz: 60, noFlash: true }); if (T > 43.02 && T < 43.1) iFlash('#ffffff', 0.55); }],
  // 43.5 - 46.96  CHAINS whipping at him in the dark... he catches one - BOOM - a canyon wall comes down
  [43.5, 46.96, (t, u, T) => {
    if (t < 1.5) { iGrad([[0, '#1a1e24'], [1, '#05070a']]); ctx.strokeStyle = '#2a2a30'; ctx.lineWidth = 16; ctx.setLineDash([26, 10]); for (let i = 0; i < 3; i++) { const sn = T < 44.5 ? 1 : 1 - iseg(T, 44.5, 44.8); ctx.beginPath(); ctx.moveTo(-OX, H * (0.2 + i * 0.25)); ctx.quadraticCurveTo(W * 0.4, H * (0.6 - i * 0.2) + Math.sin(T * 4 + i) * 40, W * lerp(0.75, 0.55, sn), H * 0.5); ctx.stroke(); } ctx.setLineDash([]);
      c6Puncher(W * 0.6, H * 0.9, 2.2, -1, T, 44.5, { wind: 0.5, snap: 0.1, isz: 80 }); if (t > 1.0) c6Boom(W * 0.48, H * 0.5, 200, iseg(t, 1.0, 1.5), T); }
    else { iGrad([[0, '#6a90c8'], [1, '#c8a87a']]); ctx.fillStyle = '#a8825a'; ctx.beginPath(); ctx.moveTo(-OX, -OY); ctx.lineTo(W * 0.7, -OY); ctx.lineTo(W * 0.5, H + OY); ctx.lineTo(-OX, H + OY); ctx.fill(); ctx.strokeStyle = '#6a4a2a'; ctx.lineWidth = 4; for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.moveTo(ih(i, 103) * W * 0.6, 0); ctx.lineTo(ih(i, 104) * W * 0.5, H); ctx.stroke(); }
      const k = iseg(t, 2.2, 3.4); c6Boom(W * 0.35, H * 0.5, 320, k, T); for (let i = 0; i < 16; i++) { const a = ih(i, 105) * Math.PI * 2, d = k * 500 * ih(i, 106); ctx.fillStyle = '#6a4a2a'; ctx.fillRect(W * 0.35 + Math.cos(a) * d, H * 0.5 + Math.sin(a) * d, 26, 20); }
      c6Puncher(W * 0.66, H * 0.95, 1.8, -1, T, 45.7, { wind: 0.55, snap: 0.1, ix: W * 0.5, iy: H * 0.62, isz: 90 }); }
    c6Credits(['ART DIRECTOR', 'HUNTER', 'COLOR DESIGN', 'SEVON'], W * 0.5, H * 0.08, 0.9);
  }],
  // 46.96 - 48.97  the APE MOB charges - he steps in, one hit each, they go flying
  [46.96, 48.97, (t, u, T) => { iGrad([[0, '#c8b890'], [1, '#6a5a3a']]);   // FOUR brutes, FOUR hits - each one on the beat Saitama's land
    const HITS = [[47.27, 0.3, 0], [47.65, 0.7, 0], [48.05, 0.33, 1], [48.45, 0.68, 0]];
    HITS.forEach(([ti, bx], i) => { const hit = T >= ti, k = iseg(T, ti, ti + 0.7), dir = bx < 0.5 ? -1 : 1, x = W * bx + (hit ? dir * k * 520 : 0), y = H * 0.95 - (hit ? Math.sin(k * Math.PI) * 320 : 0);
      if (!hit && T < ti - 0.9) return; iFig('HUNTER', x, y, 2.3, -dir, hit ? IP.hurt : { ...IP.roar, lean: 0.3 }, { still: true, tint: '#4a3a2a', rot: hit ? k * 5 * dir : 0, hForm: 1 }); });
    let n = HITS.findIndex(([ti]) => T < ti + 0.18); if (n < 0) n = 3; const [ti, bx, up] = HITS[n], face = bx < 0.5 ? -1 : 1;
    c6Puncher(W * 0.5, H * 0.95, 2.4, face, T, ti, { up: !!up, wind: 0.2, snap: 0.07, hold: 0.12, back: 0.1, isz: 70, ix: W * (bx + (face > 0 ? -0.04 : 0.04)), iy: H * (up ? 0.6 : 0.72) }); }],
  // 48.97 - 50.63  THE BARRAGE - a hundred power fists at once, streaking
  [48.97, 50.63, (t, u, T) => { iGrad([[0, '#4a0a04'], [1, '#c83a10']]); iStreaks(0, 40, '#ffd8a0', 0.5, T, 107, 600, 6);   // THE BARRAGE - jabs so fast they leave copies
    const spr = c6FistSprite(T);
    for (let i = 0; i < 14; i++) { const ph = (T * 7 + ih(i, 108)) % 1, ex = ph < 0.25 ? (ph / 0.25) ** 2 : 1 - (ph - 0.25) / 0.75, y = H * (0.12 + ih(i, 109) * 0.76), k = (4 + ih(i, 110) * 3) / C6FS.s;
      ctx.save(); ctx.globalAlpha = 0.35 + 0.55 * ex; ctx.drawImage(spr, W * (0.35 + ex * 0.5) - C6FS.hx * k, y - C6FS.hy * k, C6FS.w * k, C6FS.h * k); ctx.restore();
      if (ph < 0.3) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,220,160,0.5)'; ctx.lineWidth = 18; ctx.beginPath(); ctx.moveTo(W * 0.2, y); ctx.lineTo(W * (0.35 + ex * 0.5), y); ctx.stroke(); ctx.restore(); } }
    const ph = (T * 9) % 1; c6Puncher(W * 0.22, H * 1.02, 3.6, 1, T, T - ph / 9 + 1 / 9, { wind: 0.04, snap: 0.035, hold: 0.02, back: 0.02, noFX: true, noLines: true });
    if (T > 50.4) { iFlash('#fff4c8', iseg(T, 50.4, 50.6)); } }],
  // 50.63 - 53.64  the cliff wall: the punches LAND as glowing craters... then the whole face goes up in a sun-bright blast
  [50.63, 53.64, (t, u, T) => {
    iGrad([[0, '#4a90e0'], [1, '#a8d0f0']]); ctx.fillStyle = '#7a6448'; ctx.beginPath(); ctx.moveTo(W * 0.18, H + OY); ctx.lineTo(W * 0.3, H * 0.05); ctx.lineTo(W * 0.72, H * 0.08); ctx.lineTo(W * 0.82, H + OY); ctx.fill();
    const n = Math.floor(iseg(t, 0.3, 1.6) * 20); for (let i = 0; i < n; i++) { const x = W * (0.4 + ih(i, 111) * 0.2), y = H * (0.35 + ih(i, 112) * 0.35); ctx.fillStyle = '#3a1a08'; ctx.beginPath(); ctx.arc(x, y, 26, 0, Math.PI * 2); ctx.fill(); iGlow(x, y, 34, '#ff8a20', 0.9); }
    c6Boom(W * 0.5, H * 0.5, 600, iEase.out(iseg(t, 1.9, 2.8)), T); if (t > 2.4) iFlash('#fff4c8', iseg(t, 2.4, 2.7) * 0.9 * (1 - iseg(t, 2.7, 3.0)));
  }],
  // 53.64 - 55.64  night sky - he soars through it, cape like a banner
  [53.64, 55.64, (t, u, T) => { iGrad([[0, '#0a1430'], [1, '#c87a4a']]); ctx.fillStyle = '#fff'; for (let i = 0; i < 60; i++) ctx.fillRect(ih(i, 113) * W, ih(i, 114) * H * 0.6, 2, 2);
    c6Colten(lerp(W * 0.2, W * 0.8, u), H * 0.55 - Math.sin(u * Math.PI) * 120, 1.8, 1, C6P.fly, T, { capeLen: 1.4, wind: 1.8 }); c6Credits(['EDITOR', 'AIDEN', 'SOUND', 'OLD MAN', 'MUSIC', 'THE DOODLE BROTHERS'], W / 2, H * 0.12, 0.9); }],
  // 55.64 - 57.39  a roaring wall of FLAME - the blast opens and he's standing in the middle of it
  [55.64, 57.39, (t, u, T) => { iGrad([[0, '#fff0c0'], [1, '#c84a10']]); c6Fire(W / 2, H * 0.6, 520, T, 1, 15); iSpeedLines(W / 2, H / 2, 70, '#fff4c0', 0.6, 160, T, 116, 5); c6Colten(W / 2, H * 0.95, 2.4, 1, C6P.flex, T, { aura: '#ffffff', auraA: 0.6, wind: 2 }); }],
  // 57.39 - 60.23  the BOSS FIGHT: the hero's yell, the villain's snarl, the uppercut that sends him to orbit
  [57.39, 60.23, (t, u, T) => {
    if (T < 57.86) { iGrad([[0, '#5a5040'], [1, '#2a241a']]); iSpeedLines(W * 0.42, H * 0.42, 70, '#ffffff', 0.5, 140, T, 117, 4);   // the YELL, fist cocked back beside his head
      const pz = c6PunchPose(T, 58.05, { wind: 0.5, snap: 0.15 }).pz, hd = iCloseUp('COLTEN', 6.5, 1, pz, W * 0.52, H * 0.42, { fist: true }); c6Yell(hd, 1); c6Glare(hd, 1, 1);
      const h = iHand('COLTEN', hd.fx, hd.fy, 6.5, 1, pz); iGlow(h.x, h.y, 110, '#ffb040', 0.7); }
    else if (T < 58.05) { iGrad([[0, '#3a3a3a'], [1, '#0a0a0a']]); const hd = iCloseUp('COLBALIAS', 9, -1, IP.roar, W * 0.6, H * 0.42); iEyes(hd, -1, '#ff2020', 1, 1.6);   // the monster's snarl - and the fist ARRIVES
      const e = iseg(T, 57.9, 58.05) ** 2; if (e > 0) c6FistCU(lerp(-W * 0.1, W * 0.5, e), H * 0.45, 8, 1, C6K.hit, T, { glow: '#ffd040', blur: 50 }); }
    else if (T < 58.75) { iGrad([[0, '#2a2018'], [1, '#0a0806']]); if (T < 58.4) { const hd = iCloseUp('COLBALIAS', 9, -1, IP.hurt, W * 0.62 + (T - 58.05) * 300, H * 0.42); }   // CONTACT 58.05 - then he spins down into the uppercut
      c6Puncher(W * 0.45, H * 0.98, 3.0, 1, T, 58.75, { up: true, wind: 0.45, snap: 0.14, ready: C6K.hit, noFX: true }); c6Impact(W * 0.52, H * 0.45, 140, T - 58.05, T, '#ff5030'); }
    else if (T < 59.25) { iGrad([[0, '#2a2018'], [1, '#0a0806']]); ctx.fillStyle = '#3aa8f0'; ctx.beginPath(); ctx.ellipse(W * 0.52, H * 0.45, W * 0.42 * iEase.out(iseg(T, 58.75, 58.9)), H * 0.55, 0, 0, Math.PI * 2); ctx.fill();   // UPPERCUT 58.75 - a hole punched in the sky
      c6Puncher(W * 0.45, H * 1.02, 3.0, 1, T, 58.75, { up: true, wind: 0.45, snap: 0.14, hold: 0.6, ix: W * 0.55, iy: H * 0.1, isz: 120, noFlash: false });
      iFig('COLBALIAS', W * 0.58, H * 0.3 - (T - 58.75) * 1200, 2.0, -1, IP.hurt, { still: true, rot: T * 9 }); c6Shards(W * 0.52, H * 0.2, T - 58.75, '#2a2018', 14, 170); }
    else { iGrad([[0, '#c84010'], [1, '#3a0a04']]); const hit = T >= 59.67, kb = iseg(T, 59.67, 60.2);   // the STAR BEAST - drawn back 59.3, CONTACT 59.67, it bursts
      iGlow(W * 0.78, H * 0.45, 300, '#ffe040', hit ? 1 - kb : 0.8); if (!hit || kb < 0.3) { ctx.save(); ctx.fillStyle = '#ffe040'; ctx.strokeStyle = '#000'; ctx.lineWidth = 6; ctx.beginPath(); for (let i = 0; i < 10; i++) { const an = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 110 : 260; ctx.lineTo(W * 0.8 + Math.cos(an) * r, H * 0.5 + Math.sin(an) * r); } ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
      if (hit) { c6Boom(W * 0.72, H * 0.48, 260, kb, T); c6Shards(W * 0.72, H * 0.48, T - 59.67, '#ffd040', 26, 180); }
      c6Puncher(W * 0.34, H * 1.02, 3.2, 1, T, 59.67, { wind: 0.35, snap: 0.12, hold: 0.5, ix: W * 0.6, isz: 120, col: '#ffe040' }); }
  }],
  // 60.23 - 63.56  the yell, close, speed lines blazing... up through the clouds... a flying kick in the dark
  [60.23, 63.56, (t, u, T) => {
    if (T < 61.05) { iFill('#e8f4ff'); iSpeedLines(W * 0.45, H * 0.45, 100, '#7aaad8', 0.8, 120, T, 118, 5);   // the face of total focus, fist hauled back over his shoulder
      const pz = c6PunchPose(T, 61.17, { wind: 0.7, snap: 0.12 }).pz, sc = 6.5 + (T - 60.23) * 1.5, hd = iCloseUp('COLTEN', sc, 1, pz, W * 0.5, H * 0.46, { fist: true }); c6Glare(hd, 1, 1);
      const h = iHand('COLTEN', hd.fx, hd.fy, sc, 1, pz); iGlow(h.x, h.y, 120, '#ff8a20', 0.8); c6Fire(h.x, h.y, 80, T, 0.8, 33); }
    else if (T < 61.42) { iGrad([[0, '#6aa8e8'], [1, '#c8e4ff']]);   // the horned beast - the fist lands 61.17
      if (T < 61.17) { iFig('COLBALIAS', W * 0.62, H * 1.2, 5, -1, IP.roar, { still: true, tint: '#1a3a1a' }); const e = iseg(T, 61.05, 61.17) ** 2; c6FistCU(lerp(-W * 0.1, W * 0.5, e), H * 0.4, 7, 1, C6K.hit, T, { glow: '#ffd040', blur: 50 }); }
      else { c6Boom(W * 0.5, H * 0.4, 320, iEase.out(iseg(T, 61.17, 61.42)), T); c6Impact(W * 0.5, H * 0.4, 160, T - 61.17, T, '#ffb030'); } }
    else if (T < 61.75) { iGrad([[0, '#a8d0f4'], [1, '#e8f4ff']]); ctx.strokeStyle = '#3a6aa0'; ctx.lineWidth = 5; for (let i = 0; i < 14; i++) { let px = W / 2, py = H * 0.4; ctx.beginPath(); ctx.moveTo(px, py); for (let k = 0; k < 6; k++) { const an = ih(i, 190) * Math.PI * 2 + (ih(i * 7 + k, 191) - 0.5) * 0.7; px += Math.cos(an) * 80; py += Math.sin(an) * 80; ctx.lineTo(px, py); } ctx.stroke(); }   // the SKY CRACKS
      c6Shards(W / 2, H * 0.4, T - 61.42, '#cfe4fa', 20, 192); c6Colten(W / 2, H * 0.4 + 30, 0.25, 1, C6P.fly, T); }
    else if (T < 62.3) { iGrad([[0, '#6aa8e8'], [1, '#e8f4ff']]); iCloudBank(H * 0.9, 0.8, t, 200, 119, ['#ffffff', '#e8f4ff', '#cfe4fa'], 12, 0.9);   // flying - the fist out front, ON FIRE
      const y = H * 0.85 - (T - 61.75) * 200; c6Colten(W * 0.5, y, 2.4, 1, C6K.hit, T, { capeLen: 1.3, wind: 2.4, rot: -0.9 }); c6Fire(W * 0.5 + 95, y - 230, 70, T, 0.9, 16); }
    else { iFill('#0a1430'); iStreaks(1.2, 24, '#ffffff', 0.4, T, 120, 400, 3); const k = iseg(T, 62.3, 62.92);   // DIVING fist-first into the rock - CONTACT 62.92
      ctx.fillStyle = '#c86a20'; ctx.strokeStyle = '#000'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-OX, H * (1.05 - 0.25 * k)); for (let i = 0; i <= 12; i++) ctx.lineTo(-OX + i * SW / 12, H * (1.05 - 0.25 * k) - ih(i, 193) * 40); ctx.lineTo(W + OX, H + OY); ctx.lineTo(-OX, H + OY); ctx.fill(); ctx.stroke();
      if (T < 62.92) c6Puncher(lerp(W * 0.25, W * 0.42, k), lerp(H * 0.1, H * 0.66, k), 2.4, 1, T, 62.92, { wind: 0.45, snap: 0.12, rot: 0.9, noFX: true });
      else { const a = T - 62.92; c6Shards(W * 0.5, H * 0.8, a, '#c86a20', 30, 194); c6Puncher(W * 0.42, H * 0.66, 2.4, 1, T, 62.92, { snap: 0.12, rot: 0.9, ix: W * 0.5, iy: H * 0.78, isz: 140, col: '#ff8a20' }); } }
  }],
  // 63.56 - 66.57  black... a violet VORTEX of thorns, a red glint - he punches straight through its heart
  [63.56, 66.57, (t, u, T) => {
    iFill('#0a0414'); if (t < 0.5) return;
    for (let i = 0; i < 40; i++) { const an = i / 40 * Math.PI * 2 + T * 0.6, r0 = 60 + (i % 5) * 50, r1 = r0 + 300; ctx.strokeStyle = i % 2 ? '#3a1a5a' : '#1a3a2a'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(W / 2 + Math.cos(an) * r0, H / 2 + Math.sin(an) * r0); ctx.quadraticCurveTo(W / 2 + Math.cos(an + 0.5) * r1 * 0.7, H / 2 + Math.sin(an + 0.5) * r1 * 0.7, W / 2 + Math.cos(an + 0.8) * r1, H / 2 + Math.sin(an + 0.8) * r1); ctx.stroke(); }
    iGlow(W / 2 + 40, H * 0.4, 20, '#ff2020', 1); c6Colten(W * 0.5, H * 0.82, 2.0, 1, C6P.fly, T, { aura: '#c08aff', auraA: 0.6, wind: 2, rot: Math.sin(T * 3) * 0.4 });   // spinning through the vortex
    if (t > 2.3) { iFill('#e8fff8'); for (let i = 0; i < 30; i++) { ctx.fillStyle = '#1a3a1a'; ctx.beginPath(); ctx.ellipse(ih(i, 121) * W, ih(i, 122) * H, 30, 18, ih(i, 123) * 3, 0, Math.PI * 2); ctx.fill(); } c6Colten(W * 0.5, H * 0.7, 2.0, 1, C6P.upper, T, { wind: 2 }); }
    c6Credits(['MUSIC PRODUCER', 'COLBY', 'OPENING THEME', '"THE HERO!!"', 'PERFORMED BY', 'THE DOODLE BROTHERS'], W / 2, H * 0.12, 0.85);
  }],
  // 66.57 - 68.65  deep blue - THE RIVAL (Hunter, raging) brawls the Flame King in the dark
  [66.57, 68.65, (t, u, T) => { iGrad([[0, '#0a1a5a'], [1, '#1a3ab0']]); iStreaks(0, 18, '#7fa8ff', 0.2, T, 66, 300, 2);
    c6Fight('HUNTER', 'FLAMEKING', W * 0.5, H * 0.98, 2.8, T, 66.57, 0, 0, { hForm: 1 });
    c6Credits(['MUSIC PRODUCER', 'COLBY', 'OPENING THEME', '"THE HERO!!"', 'PERFORMED BY', 'THE DOODLE BROTHERS'], W / 2, H * 0.12, 0.85); }],
  // 68.65 - 72.07  THE DISCIPLE (Lance) vs THE NINJA (Sevon) at sunset - ki and steel, trading strings
  [68.65, 72.07, (t, u, T) => { iGrad([[0, '#c86a2a'], [0.5, '#f0a860'], [1, '#3a2a2a']]); iGlow(W * 0.5, H * 0.55, 260, '#ffd890', 0.5);
    ctx.fillStyle = '#2a1a1a'; ctx.fillRect(-OX, H * 0.93, SW, H);   // (the ground they fight on)
    c6Fight('LANCE', 'SEVON', W * 0.5, H * 0.95, 2.8, T, 68.65, 2, 0);
    c6Credits(['ANIMATION PRODUCER', 'LANCE', 'ANIMATION', 'DOODLE HOUSE'], W * 0.5, H * 0.14, 0.9); }],
  // 72.07 - 74.54  THE PSYCHIC (Hailie), green light round her, takes on the Old Man
  [72.07, 74.54, (t, u, T) => { iGrad([[0, '#0a2a3a'], [1, '#0a6a6a']]); for (let i = 0; i < 4; i++) { ctx.strokeStyle = `rgba(80,255,200,${0.4 - i * 0.08})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(W * 0.5, H * 0.6, 80 + i * 60 + (T * 80) % 60, 0, Math.PI * 2); ctx.stroke(); }
    c6Fight('HAILIE', 'OLDMAN', W * 0.5, H * 0.98, 2.8, T, 72.07, 0, 0, { glow: '#5affc8', blur: 18 });
    c6Credits(['ANIMATION PRODUCER', 'LANCE', 'ANIMATION', 'DOODLE HOUSE'], W * 0.75, H * 0.1, 0.9); }],
  // 74.54 - 75.91  THE HERO ASSOCIATION - everybody, packed in
  [74.54, 75.91, (t, u, T) => { iGrad([[0, '#1a2a5a'], [1, '#0a0a1a']]); const row = ['AIDEN', 'HUNTER', 'SEVON', 'HAILIE', 'LANCE', 'FLAMEKING', 'OLDMAN', 'COLBY'];
    row.forEach((ch, i) => iFig(ch, W * (0.06 + i * 0.125), H * (i % 2 ? 0.98 : 0.9), 2.2, i < 4 ? 1 : -1, IP.cross, { still: true, noScythe: true }));
    c6Colten(W * 0.5, H * 1.05, 3.0, 1, C6P.thumbs, T); }],
  // 75.91 - 78.08  black, a red stroke - he DROPS out of the sky, cape streaming, and lands in a crouch
  [75.91, 78.08, (t, u, T) => { iFill('#000'); ctx.save(); ctx.translate(W * 0.35, 0); ctx.rotate(0.35); ctx.fillStyle = '#8a0a0a'; ctx.fillRect(-40, -100, 50, H * 1.6); ctx.restore();
    const k = iEase.in(iseg(t, 0.3, 1.3)); c6Colten(W * 0.55, lerp(-H * 0.2, H * 0.95, k), lerp(1.0, 3.0, k), 1, k < 1 ? C6P.fly : C6P.windup, T, { capeLen: 1.4, wind: 2 }); if (t > 1.3) c6Boom(W * 0.55, H * 0.95, 200, iseg(t, 1.3, 1.8), T); }],
  // 78.08 - 80.08  the EYES - the boredom drops away; for once, he's serious
  [78.08, 80.08, (t, u, T) => {
    if (t < 0.5) { iGrad([[0, '#3a2a1a'], [1, '#0a0604']]); const hd = iCloseUp('COLTEN', 9, 1, C6P.hero, W * 0.5, H * 0.45, { fist: true }); c6Glare(hd, 1, 1); }
    else if (t < 1.32) { iFill('#2a1a10'); d4Eye(W / 2, H / 2, 240, '#2a1a10', T, 0.55, 0); }
    else { iGrad([[0, '#2a2a2a'], [1, '#0a0a0a']]); const k = iEase.out(iseg(T, 79.4, 79.9)), pz = iLerpPose(C6K.ready, C6K.wind, k), hd = iCloseUp('COLTEN', 7, 1, pz, W * 0.55, H * 0.42, { fist: true }); c6Glare(hd, 1, 1);   // the fist comes up past his face - he's SERIOUS
      if (T > 79.85) c6Yell(hd, 1, iseg(T, 79.85, 80.0)); }
  }],
  // 80.08 - 82.83  THE SERIOUS PUNCH - the yell, the arm coiling, every muscle... and it lets go: golden beams split the world
  [80.08, 82.83, (t, u, T) => {   // SERIOUS PUNCH: the roar, the arm drawn all the way back, the swing on 82.15, the world splits
    const PI = { wind: 1.4, snap: 0.16, hold: 0.7 };
    if (T < 80.53) { iGrad([[0, '#3a2a1a'], [1, '#0a0604']]); iSpeedLines(W * 0.5, H * 0.45, 90, '#ffffff', 0.5, 140, T, 123, 4); const hd = iCloseUp('COLTEN', 8 + t * 2, 1, C6K.wind, W * 0.55, H * 0.45, { fist: true }); c6Yell(hd, 1, 1.2); c6Glare(hd, 1, 1); }
    else if (T < 81.68) { const k = iseg(T, 80.53, 81.68); iGrad([[0, '#f0c020'], [1, '#c86a10']]); iSpeedLines(W * 0.4, H * 0.5, 90, '#ffffff', 0.7, 160, T, 124, 5);   // the arm, every plate trembling, dragging back
      for (let i = 0; i < 30; i++) { const ph = (T * 1.5 + ih(i, 195)) % 1, an = ih(i, 196) * Math.PI * 2, d = (1 - ph) * 400; iGlow(W * 0.5 + Math.cos(an) * d, H * 0.5 + Math.sin(an) * d, 10, '#fff4c0', ph); }   // power pouring INTO the fist
      c6FistCU(W * (0.55 - k * 0.15) + Math.sin(T * 80) * 4 * k, H * 0.5, 10 + k * 5, 1, C6K.hit, T, { glow: '#ffffff', blur: 50 }); c6Fire(W * (0.55 - k * 0.15), H * 0.5, 200 + 80 * k, T, 0.8, 17); }
    else if (T < 82.15) { iFill('#000'); iSpeedLines(W * 0.5, H * 0.5, 60, '#ffffff', 0.9, 100, T, 125, 6);   // full body - the last of the draw, then the SWING
      c6Puncher(W * 0.36, H * 1.1, 4.4, 1, T, 82.15, { ...PI, aura: '#ffd23f', auraA: 0.5, noFX: true });
      if (T > 81.99) { ctx.save(); ctx.strokeStyle = '#fff'; ctx.lineCap = 'round'; for (let i = 0; i < 6; i++) { ctx.globalAlpha = 0.8; ctx.lineWidth = 10 - i; ctx.beginPath(); ctx.arc(W * 0.42, H * 0.6, 260 + i * 30, -2.6 + i * 0.05, -0.1); ctx.stroke(); } ctx.restore(); } }
    else if (T < 82.28) { iFill('#ffffff'); c6Impact(W / 2, H * 0.5, 260, T - 82.15, T, '#000000', { noFlash: true }); }   // CONTACT 82.15 - pure white
    else { iFill('#f2e21a'); for (let i = 0; i < 10; i++) { const an = -Math.PI / 2 + (i - 4.5) * 0.3; ctx.fillStyle = i % 2 ? '#000' : '#fff8c0'; ctx.beginPath(); ctx.moveTo(W / 2, H * 0.55); ctx.lineTo(W / 2 + Math.cos(an - 0.05) * 1400, H * 0.55 + Math.sin(an - 0.05) * 1400); ctx.lineTo(W / 2 + Math.cos(an + 0.05) * 1400, H * 0.55 + Math.sin(an + 0.05) * 1400); ctx.fill(); }
      c6Colten(W * 0.46, H * 0.95, 2.0, 1, C6K.hit, T, { rot: -0.7, wind: 2.5 }); }   // the arm still out at full stretch, the blast going up
  }],
  // 82.83 - 85.08  white... the blast tears the sky open, and everything goes orange
  [82.83, 85.08, (t, u, T) => { if (t < 1.0) { iFill('#f4f0f4'); iGlow(W / 2, H * 0.8, 160, '#c870c8', 0.6); c6Credits(['DIRECTED BY', 'COLTEN'], W / 2, H * 0.42); } else { iGrad([[0, '#ffe8a0'], [1, '#c83a10']]); c6Boom(W / 2, H / 2, 700, iEase.out(iseg(t, 1.0, 2.0)), T); iSpeedLines(W / 2, H / 2, 80, '#ffffff', 0.7, 100, T, 126, 6); c6Credits(['DIRECTED BY', 'COLTEN'], W / 2, H * 0.42); } }],
  // 85.08 - 89.5  THE WALK HOME - looking up from the street, the buildings soaring, light streaming, cape snapping: just a guy who's a hero for fun
  [85.08, 89.5, (t, u, T) => {
    iGrad([[0, '#1a4ab0'], [1, '#7ab0f0']]);
    for (let i = 0; i < 12; i++) { const an = -Math.PI / 2 + (i - 5.5) * 0.18; ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.moveTo(W / 2, H * 0.3); ctx.lineTo(W / 2 + Math.cos(an - 0.04) * 1600, H * 0.3 + Math.sin(an - 0.04) * 1600); ctx.lineTo(W / 2 + Math.cos(an + 0.04) * 1600, H * 0.3 + Math.sin(an + 0.04) * 1600); ctx.fill(); }
    for (const side of [-1, 1]) for (let i = 0; i < 4; i++) { const x0 = W / 2 + side * (W * 0.18 + i * 90), x1 = W / 2 + side * (W * 0.75 + i * 140); ctx.fillStyle = ['#8a7a6a', '#6a5a4a', '#a89888', '#5a4a3a'][i]; ctx.beginPath(); ctx.moveTo(x0, H * 0.25 - i * 30); ctx.lineTo(x1, -OY); ctx.lineTo(x1, H + OY); ctx.lineTo(x0, H * 0.9); ctx.fill();
      ctx.fillStyle = 'rgba(200,230,255,0.35)'; for (let w = 0; w < 6; w++) { const f = (w + 1) / 7; ctx.fillRect(lerp(x0, x1, f) - 10, lerp(H * 0.3, H * 0.05, f), 20 * f + 6, 30 * f + 8); } }
    ctx.fillStyle = '#3a3a40'; ctx.fillRect(-OX, H * 0.9, SW, H); ctx.strokeStyle = '#e8e8e8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-OX, H * 0.9); ctx.lineTo(W + OX, H * 0.9); ctx.stroke();
    iGlow(W / 2, H * 0.3, 80, '#ffffff', 0.9);
    c6Colten(W * 0.5, H * 0.93, 2.2, 1, c6Walk(t * 3), T, { wind: 1.8, capeLen: 1.3 });
    c6Credits(['PRODUCTION', 'DOODLE BROTHERS HQ'], W * 0.5, H * 0.55, iseg(t, 0.5, 1.0) * (1 - iseg(t, 3.6, 4.2)));
    iFlash('#000000', iseg(t, 4.0, 4.4));
  }],
];
const I6_SHAKE = [[1.9, 0.4, 8], [9.03, 0.12, 24], [9.5, 0.5, 20], [19.0, 0.3, 16], [20.26, 0.3, 16], [20.86, 0.2, 8], [21.32, 0.2, 8], [22.7, 0.3, 10], [41.18, 0.35, 20], [43.02, 0.35, 12], [25.0, 0.4, 10], [28.07, 0.35, 12], [30.9, 0.5, 18], [44.5, 0.35, 14], [45.7, 0.6, 16], [47.27, 0.2, 12], [47.65, 0.2, 12], [48.05, 0.25, 14], [48.45, 0.25, 14], [48.97, 1.5, 6], [50.45, 0.4, 14], [52.5, 1.0, 18], [58.05, 0.35, 20], [58.75, 0.4, 18], [59.67, 0.5, 18], [61.17, 0.4, 18], [62.92, 0.6, 22], [77.2, 0.4, 16], [82.15, 0.9, 26], [83.9, 1.0, 14]];
INTROS.push({ id: 'thehero', src: I6.src, len: I6.len, scenes: I6_SCENES, shake: I6_SHAKE });
