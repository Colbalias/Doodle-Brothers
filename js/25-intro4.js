// ============================================================================
// INTRO 4 - "THE WORLD": an homage to a dark psychological-thriller anime opening, starring the cast.
// Colby is the genius with the notebook (red eyes, white shirt), Lance the detective crouched on the rooftops,
// Colbalias the death god looming over it all (black wings, red eye, apples) - and when the gods gather, it's his clones.
// Moody grading, gothic letters, apples, crows, checkered floors, rain on a bridge, a long corridor... and the ascension.
// Song time: every shot below is in seconds of the song (intro-the-world.mp3).
// ============================================================================
const I4 = { src: 'sounds/battle/intro-the-world.mp3', len: 79.5 };

// ---------------- THE KIT ----------------
// a colour GRADE over everything drawn so far (multiply = tint the shadows, screen = wash the lights)
function d4Grade(col, a = 0.5, mode = 'multiply') { ctx.save(); ctx.globalCompositeOperation = mode; ctx.globalAlpha = a; iFill(col); ctx.restore(); }
// film GRAIN + flicker
function d4Grain(T, a = 0.08) {
  ctx.save(); ctx.globalAlpha = a; const f = Math.floor(T * 24);
  for (let i = 0; i < 160; i++) { ctx.fillStyle = i % 2 ? '#ffffff' : '#000000'; ctx.fillRect(ih(i, f) * W, ih(i + 300, f) * H, 2, 2); }
  ctx.restore();
}
// an APPLE - glossy red, a leaf, optionally bitten
function d4Apple(x, y, r, bite = 0, rot = 0, a = 1) {
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.rotate(rot);
  const g = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.1, 0, 0, r * 1.1); g.addColorStop(0, '#ff8a7a'); g.addColorStop(0.4, '#e0201a'); g.addColorStop(1, '#5a0404');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -r * 0.72);
  ctx.bezierCurveTo(r * 0.6, -r * 1.15, r * 1.25, -r * 0.4, r * 0.95, r * 0.4); ctx.bezierCurveTo(r * 0.75, r * 1.0, r * 0.2, r * 1.05, 0, r * 0.88);
  ctx.bezierCurveTo(-r * 0.2, r * 1.05, -r * 0.75, r * 1.0, -r * 0.95, r * 0.4); ctx.bezierCurveTo(-r * 1.25, -r * 0.4, -r * 0.6, -r * 1.15, 0, -r * 0.72); ctx.fill();
  if (bite > 0) { ctx.save(); ctx.globalCompositeOperation = 'destination-out'; for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.arc(r * 0.95, k * r * 0.28 - r * 0.05, r * 0.26 * bite, 0, Math.PI * 2); ctx.fill(); } ctx.restore();
    ctx.fillStyle = '#fff4d0'; ctx.beginPath(); ctx.ellipse(r * 0.78, -r * 0.05, r * 0.12 * bite, r * 0.42 * bite, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.ellipse(-r * 0.42, -r * 0.35, r * 0.16, r * 0.26, -0.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#4a2a10'; ctx.lineWidth = r * 0.09; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, -r * 0.7); ctx.quadraticCurveTo(r * 0.05, -r * 1.05, r * 0.15, -r * 1.2); ctx.stroke();
  ctx.fillStyle = '#3a8a2a'; ctx.beginPath(); ctx.ellipse(r * 0.38, -r * 1.05, r * 0.28, r * 0.12, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
// BLACK WINGS - ragged feathered, spread 0..1
function d4Wings(x, y, s, spread, T, col = '#0a0608', rim = '#ff2a2a') {
  for (const side of [-1, 1]) {
    ctx.save(); ctx.translate(x, y); ctx.scale(side * s, s); ctx.rotate(0.35 - spread * 0.45 + Math.sin(T * 2) * 0.05);
    ctx.shadowColor = rim; ctx.shadowBlur = 14; ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(60, -120, 200, -150);
    for (let k = 0; k <= 7; k++) { const u = k / 7, px = 200 - u * 170, py = -150 + u * 210; ctx.lineTo(px + 30 + 26 * (1 - u), py + 26); ctx.lineTo(px, py); }
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}
// a CROW in flight
function d4Crow(x, y, s, flap, face = 1, a = 1) {
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(s * face, s); ctx.fillStyle = '#0a0a0e';
  ctx.beginPath(); ctx.ellipse(0, 0, 26, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(24, -4, 8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(30, -4); ctx.lineTo(42, -1); ctx.lineTo(30, 1); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-24, 0); ctx.lineTo(-44, -8); ctx.lineTo(-44, 8); ctx.fill();
  const wy = lerp(-54, 30, flap); ctx.beginPath(); ctx.moveTo(-10, -2); ctx.quadraticCurveTo(-6, wy * 0.5, -22, wy); ctx.lineTo(6, wy * 0.8); ctx.lineTo(10, -2); ctx.fill();
  ctx.restore();
}
function d4Crows(T, n, seed, a = 1, sz = 1) { for (let i = 0; i < n; i++) { const ph = (ih(i, seed) + T * (0.08 + ih(i, seed + 1) * 0.08)) % 1, x = -200 + ph * (W + 400), y = H * (0.1 + 0.75 * ih(i, seed + 2)) + Math.sin(T * 2 + i) * 20;
  d4Crow(x, y, (0.6 + ih(i, seed + 3) * 1.6) * sz, 0.5 + 0.5 * Math.sin(T * 9 + i * 1.7), 1, a); } }
// FEATHERS drifting
function d4Feathers(T, n, seed, col = '#0a0a10') { for (let i = 0; i < n; i++) { const ph = (ih(i, seed) + T * 0.12) % 1, x = ih(i, seed + 1) * W + Math.sin(T * 1.5 + i) * 60, y = -60 + ph * (H + 120);
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(T * 2 + i) * 0.8); ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 0, 5, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); } }
// an EYE - huge, the iris coloured, the pupil, a highlight (open 0..1)
function d4Eye(x, y, r, iris, T, open = 1, glow = 1) {
  ctx.save();
  ctx.beginPath(); ctx.moveTo(x - r * 1.6, y); ctx.quadraticCurveTo(x, y - r * 1.2 * open, x + r * 1.6, y); ctx.quadraticCurveTo(x, y + r * 1.0 * open, x - r * 1.6, y); ctx.closePath();
  ctx.fillStyle = '#f4f0ea'; ctx.fill(); ctx.save(); ctx.clip();
  const g = ctx.createRadialGradient(x, y, r * 0.1, x, y, r * 0.75); g.addColorStop(0, '#000000'); g.addColorStop(0.3, iris); g.addColorStop(0.85, iris); g.addColorStop(1, '#000000');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 0.75, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2; for (let k = 0; k < 24; k++) { const an = k / 24 * Math.PI * 2; ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * r * 0.3, y + Math.sin(an) * r * 0.3); ctx.lineTo(x + Math.cos(an) * r * 0.72, y + Math.sin(an) * r * 0.72); ctx.stroke(); }
  ctx.fillStyle = '#000000'; ctx.beginPath(); ctx.arc(x, y, r * 0.26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.ellipse(x - r * 0.25, y - r * 0.28, r * 0.14, r * 0.1, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x - r * 2, y - r * 1.4, r * 4, r * 0.55);
  ctx.restore();
  ctx.strokeStyle = '#0a0a0a'; ctx.lineWidth = r * 0.08; ctx.beginPath(); ctx.moveTo(x - r * 1.7, y + 4); ctx.quadraticCurveTo(x, y - r * 1.25 * open, x + r * 1.7, y - 8); ctx.stroke();
  ctx.restore();
  if (glow > 0) iGlow(x, y, r * 1.2, iris, 0.35 * glow, false);
}
// the THRONE, side-on (he faces right): a tall carved back behind him, the seat under his hip, an armrest, gold trim, carved legs
//  (x, y) = where his feet go, s = his scale - so it always fits whoever's sat in it
function d4Throne(x, y, s, T) {
  const L = lookFor('FLAMEKING', 0), S = s * (L.scale || 1), hy = y + (-(LEG_UP + LEG_LOW - 1) + 34 * LEG_SCALE) * S;   // (his hip, in D4P.throne)
  const RED = '#7a1414', DK = '#3a0606', GOLD = '#d8a838', bx = x - 26 * S;
  ctx.save(); ctx.lineJoin = 'round';
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.ellipse(x, y + 4, 60 * S, 6 * S, 0, 0, Math.PI * 2); ctx.fill();      // its shadow
  // the BACK: tall, leaning back a touch, a pointed crown of flames at the top
  ctx.fillStyle = DK; ctx.beginPath(); ctx.moveTo(bx - 10 * S, hy + 4 * S); ctx.lineTo(bx - 22 * S, hy - 92 * S); ctx.lineTo(bx - 14 * S, hy - 104 * S); ctx.lineTo(bx - 6 * S, hy - 96 * S);
  ctx.lineTo(bx, hy - 114 * S); ctx.lineTo(bx + 4 * S, hy - 96 * S); ctx.lineTo(bx + 8 * S, hy - 100 * S); ctx.lineTo(bx + 6 * S, hy - 4 * S); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.2 * S; ctx.stroke();
  ctx.fillStyle = RED; ctx.beginPath(); ctx.moveTo(bx - 6 * S, hy - 6 * S); ctx.lineTo(bx - 15 * S, hy - 84 * S); ctx.lineTo(bx + 1 * S, hy - 84 * S); ctx.lineTo(bx + 2 * S, hy - 6 * S); ctx.closePath(); ctx.fill();   // the cushion
  ctx.fillStyle = GOLD; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(bx - 5 * S - k * 1.6 * S, hy - 22 * S - k * 24 * S, 2 * S, 0, Math.PI * 2); ctx.fill(); }   // (studs)
  iGlow(bx - 2 * S, hy - 112 * S, 22 * S, '#ffb04a', 0.5 + 0.15 * Math.sin(T * 7));
  // the SEAT + its front
  ctx.fillStyle = DK; ctx.fillRect(bx - 10 * S, hy - 2 * S, 62 * S, 12 * S); ctx.strokeStyle = GOLD; ctx.lineWidth = 2 * S; ctx.strokeRect(bx - 10 * S, hy - 2 * S, 62 * S, 12 * S);
  ctx.fillStyle = RED; ctx.beginPath(); ctx.roundRect(bx - 6 * S, hy - 7 * S, 56 * S, 7 * S, 3 * S); ctx.fill();
  // the LEGS: carved, clawed feet
  for (const lx of [bx - 6 * S, bx + 44 * S]) { ctx.fillStyle = DK; ctx.fillRect(lx, hy + 10 * S, 7 * S, y - hy - 10 * S); ctx.fillStyle = GOLD; ctx.beginPath(); ctx.ellipse(lx + 3.5 * S, y - 2 * S, 6 * S, 3 * S, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(lx - 1 * S, hy + 26 * S, 9 * S, 3 * S); }
  // the ARMREST (the far one, under his arm): a post and a scrolled rest
  ctx.fillStyle = DK; ctx.fillRect(bx + 30 * S, hy - 26 * S, 5 * S, 26 * S); ctx.beginPath(); ctx.roundRect(bx - 4 * S, hy - 30 * S, 46 * S, 6 * S, 3 * S); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 1.6 * S; ctx.stroke(); ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(bx + 42 * S, hy - 27 * S, 4 * S, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
// a CITY of towers - three layers, far ones hazed into the sky; each tower a 3D block with a window grid and rooftop kit
function d4Tower(x, top, w, base, col, side, o, seed, T) {
  const sd = w * 0.22, ink = o.ink;
  ctx.fillStyle = side; ctx.beginPath(); ctx.moveTo(x + w, top); ctx.lineTo(x + w + sd, top + sd * 0.35); ctx.lineTo(x + w + sd, base + OY); ctx.lineTo(x + w, base + OY); ctx.fill();   // shaded side
  if (ink) { ctx.strokeStyle = '#0a0a0a'; ctx.lineWidth = 1.5; for (let hy = top + 10; hy < base; hy += 7) { ctx.beginPath(); ctx.moveTo(x + w, hy); ctx.lineTo(x + w + sd, hy + sd * 0.35); ctx.stroke(); } }
  ctx.fillStyle = col; ctx.fillRect(x, top, w, base + OY - top);
  const cols = Math.max(2, Math.floor((w - 12) / 14)), cw = (w - 12) / cols, lit = o.lit ?? 0.35;
  let c = 0; for (let wy = top + 14; wy < base - 8; wy += 20) { for (let k = 0; k < cols; k++) { const on = ih(seed * 131 + c++, 77) < lit;
      ctx.fillStyle = ink ? '#0a0a0a' : on ? (o.night ? '#ffe9a8' : 'rgba(255,248,220,0.55)') : 'rgba(0,0,0,0.22)'; if (ink && !on && ih(seed + c, 78) > 0.4) continue; ctx.fillRect(x + 6 + k * cw + 2, wy, cw - 4, 11); }
    if (!ink && ih(seed, 79) > 0.5) { ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(x, wy - 4, w, 2); } }
  ctx.fillStyle = side; ctx.fillRect(x - 2, top - 6, w + 4, 6);                                                                    // roof cap
  const kit = ih(seed, 80);
  if (kit < 0.35) {                                                 // ANTENNA: a steady mast (lit down one edge so it reads at night) + a softly PULSING beacon (never blinks out)
    const mx = x + w * 0.5; ctx.fillStyle = side; ctx.fillRect(mx - 2, top - 60, 4, 54); ctx.fillRect(mx - 7, top - 34, 14, 2); ctx.fillRect(mx - 5, top - 48, 10, 2);
    if (o.night) { ctx.fillStyle = 'rgba(160,180,230,0.55)'; ctx.fillRect(mx + 1, top - 60, 1, 54); }
    if (o.redTops !== false) { const pul = 0.7 + 0.3 * Math.sin(T * 2.2 + seed); ctx.fillStyle = '#ff3030'; ctx.beginPath(); ctx.arc(mx, top - 62, 2.6, 0, Math.PI * 2); ctx.fill(); iGlow(mx, top - 62, 10, '#ff2020', pul); } }
  else if (kit < 0.6) { ctx.fillStyle = side; ctx.fillRect(x + w * 0.2, top - 26, w * 0.3, 20); ctx.fillRect(x + w * 0.24, top - 6, 3, 6); ctx.fillRect(x + w * 0.44, top - 6, 3, 6); }   // water tank
  else if (kit < 0.8) { ctx.fillStyle = side; ctx.fillRect(x + w * 0.15, top - 30, w * 0.7, 30); ctx.fillStyle = col; ctx.fillRect(x + w * 0.3, top - 52, w * 0.4, 22); }   // stepped crown
  if (ink) { ctx.strokeStyle = '#0a0a0a'; ctx.lineWidth = 2.5; ctx.strokeRect(x, top, w, base + OY - top); }
}
function d4City(T, o = {}) {
  const base = o.base ?? H, n = o.n ?? 16, sky = o.sky || [255, 230, 180];
  const P = o.ink ? [['#c8cede', '#9aa2b8'], ['#e8ebf2', '#b8bfd0'], ['#ffffff', '#d0d4de']]
    : o.cols ? o.cols.map(c => [c, d4Shade(c, 0.6)]) : [['#8a8270', '#5a5444'], ['#5a5444', '#3a3428'], ['#2a261e', '#14120e']];
  for (let layer = 0; layer < 3; layer++) {
    const [col, side] = P[layer], k = layer / 2, m = Math.ceil(n * (1.3 - layer * 0.25));
    for (let i = 0; i < m; i++) {
      const seed = 400 + layer * 50 + i, w = (60 + ih(seed, 1) * 90) * (0.8 + layer * 0.25), x = -OX + (i / m) * (SW + 200) - 100 + ih(seed, 2) * 40 - (o.pan || 0) * (0.3 + k);
      const h = (o.tall ?? 360) * (0.45 + ih(seed, 3) * 0.8) * (0.85 + layer * 0.3);
      d4Tower(x, base - h, w, base, col, side, o, seed, T);
    }
    if (layer < 2 && !o.ink) { ctx.save(); ctx.globalAlpha = 0.28 - layer * 0.1; ctx.fillStyle = `rgb(${sky[0]},${sky[1]},${sky[2]})`; ctx.fillRect(-OX, -OY, SW, SH); ctx.restore(); }   // haze over the far layers
  }
}
function d4Shade(hex, f) { const v = parseInt(hex.slice(1), 16); return `rgb(${((v >> 16) & 255) * f | 0},${((v >> 8) & 255) * f | 0},${(v & 255) * f | 0})`; }
// ARMS reaching up from below toward a point (the crowd that wants the apple)
function d4Reach(tx, ty, T, n = 18, seed = 1, col = '#d8b090') {
  ctx.save(); ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const side = ih(i, seed) < 0.5 ? -1 : 1, bx = W / 2 + side * (200 + ih(i, seed + 1) * 600), by = H + OY + 20;
    const reach = 0.65 + 0.25 * Math.sin(T * 2 + i), ex = lerp(bx, tx + (ih(i, seed + 2) - 0.5) * 300, reach), ey = lerp(by, ty + (ih(i, seed + 3) - 0.3) * 200, reach);
    const mx = lerp(bx, ex, 0.5) + side * 40, my = lerp(by, ey, 0.5) + 30;
    ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = 26; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(mx, my); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.strokeStyle = i % 3 ? col : '#f0e8e0'; ctx.lineWidth = 20; ctx.stroke();
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(ex, ey, 16, 22, Math.atan2(ey - my, ex - mx) + Math.PI / 2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 6; const an = Math.atan2(ey - my, ex - mx);
    for (let f = -2; f <= 2; f++) { ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex + Math.cos(an + f * 0.22) * 34, ey + Math.sin(an + f * 0.22) * 34); ctx.stroke(); }
  }
  ctx.restore();
}
// a CHECKERED floor in perspective (scroll moves it toward us)
function d4Checker(c1, c2, hz, T, scroll = 0, tilt = 0) {
  ctx.save(); ctx.translate(W / 2, hz); ctx.rotate(tilt);
  for (let r = 0; r < 18; r++) {
    const z0 = 1 + r - (scroll % 1), z1 = z0 + 1, y0 = 1400 / z0 - 1400 / 18, y1 = 1400 / z1 - 1400 / 18;
    for (let c = -14; c < 14; c++) { const x00 = c * 200 / z0 * 3, x01 = (c + 1) * 200 / z0 * 3, x10 = c * 200 / z1 * 3, x11 = (c + 1) * 200 / z1 * 3;
      ctx.fillStyle = (c + r + Math.floor(scroll)) % 2 ? c1 : c2; ctx.beginPath(); ctx.moveTo(x00, y0); ctx.lineTo(x01, y0); ctx.lineTo(x11, y1); ctx.lineTo(x10, y1); ctx.fill(); }
  }
  ctx.restore();
}
// a long dark CORRIDOR - ceiling lights rushing past
function d4Corridor(T, push = 0, tilt = 0) {
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(tilt); ctx.translate(-W / 2, -H / 2);
  const vx = W / 2, vy = H * 0.42; iFill('#0e0c08');
  const ring = d => { const z = 1 / (1 + d * 0.5); return { z, w: W * 1.6 * z, h: H * 1.8 * z }; };
  const ds = []; for (let k = 0; k < 16; k++) ds.push(k + 1 - (push * 3 % 1)); 
  for (const d of ds) { const { z, w, h } = ring(d), c = Math.floor(70 * (1 - z) + 20);   // near first (big), far on top (small, brighter)
    ctx.fillStyle = `rgb(${c},${c - 6},${c - 14})`; ctx.fillRect(vx - w / 2, vy - h / 2, w, h);
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = Math.max(1, 6 * z); ctx.strokeRect(vx - w / 2, vy - h / 2, w, h);
    ctx.fillStyle = `rgba(255,240,200,${0.8 * z})`; ctx.fillRect(vx - w * 0.12, vy - h / 2 + 3 * z, w * 0.24, Math.max(2, 14 * z)); }
  const { w, h } = ring(17); ctx.fillStyle = '#e8dcb8'; ctx.fillRect(vx - w / 2, vy - h / 2, w, h); iGlow(vx, vy, 160, '#fff0c8', 0.5);
  ctx.restore();
}
// a NIGHT SKY: deep blue going to violet at the horizon, with stars
function d4NightSky(T, top = '#060a1c', bot = '#2a2a5a') { iGrad([[0, top], [1, bot]]);
  for (let i = 0; i < 70; i++) { const x = -OX + ih(i, 661) * SW, y = -OY + ih(i, 662) * H * 0.7, tw = 0.5 + 0.5 * Math.sin(T * (1 + ih(i, 663) * 3) + i); ctx.fillStyle = `rgba(255,255,240,${0.25 + 0.6 * tw * ih(i, 664)})`; ctx.fillRect(x, y, 2, 2); } }
// RAIN
function d4Rain(T, n = 90, a = 0.5) { ctx.save(); ctx.strokeStyle = `rgba(200,220,240,${a})`; ctx.lineWidth = 1.5;
  for (let i = 0; i < n; i++) { const x = (ih(i, 501) * (W + 200) + T * 120) % (W + 200) - 100, y = ((ih(i, 502) * H + T * 1400) % (H + 100)) - 50; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 8, y + 30); ctx.stroke(); } ctx.restore(); }
// a FULL MOON - cratered, glowing
function d4Moon(x, y, r, col = '#f4eac0') {
  iGlow(x, y, r * 1.5, col, 0.5, false);
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.2, x, y, r); g.addColorStop(0, '#fffbe8'); g.addColorStop(1, col); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(140,120,70,0.35)'; for (let i = 0; i < 14; i++) { const a = ih(i, 511) * Math.PI * 2, d = Math.sqrt(ih(i, 512)) * r * 0.8; ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.05 + ih(i, 513) * 0.12), 0, Math.PI * 2); ctx.fill(); }
}
// a black NOTEBOOK on a desk, a shaft of light across it
function d4Notebook(x, y, s, a = 1) {
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(s, s); ctx.transform(1, 0, -0.35, 0.6, 0, 0);
  ctx.fillStyle = '#0a0a0c'; ctx.fillRect(-150, -200, 300, 400); ctx.strokeStyle = '#3a3a40'; ctx.lineWidth = 4; ctx.strokeRect(-150, -200, 300, 400);
  ctx.restore();
  ctx.save(); ctx.globalAlpha = a; iLogo(x - 10 * s, y + 4 * s, 0.32 * s, 0.9, 1);   // (centred on the cover) ctx.restore();
}
// THE GOTHIC CROSS of light behind the title
function d4Cross(T, k) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,240,235,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(W * 0.5 - 55 * k, -OY, 110 * k, SH);
  const g2 = ctx.createLinearGradient(0, 0, W, 0); g2.addColorStop(0, 'rgba(255,255,255,0)'); g2.addColorStop(0.5, 'rgba(255,240,235,0.9)'); g2.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g2; ctx.fillRect(-OX, H * 0.45 - 40 * k, SW, 80 * k);
  const ry = ((T * 0.35) % 1.4 - 0.2) * H, rx = ((T * 0.28 + 0.5) % 1.4 - 0.2) * W;   // red light sliding along the beams
  iGlow(W * 0.5, ry, 140, '#ff3a2a', 0.7 * k, false); iGlow(rx, H * 0.45, 160, '#ff3a2a', 0.6 * k, false);
  ctx.restore();
}
// the GOD's crimson shadow-spikes fanned behind a figure
function d4Spikes(x, y, R, T, a = 1) {
  ctx.save(); ctx.globalAlpha = a;
  for (let i = 0; i < 22; i++) { const an = -Math.PI + (i / 21) * Math.PI, l = R * (0.6 + 0.4 * ih(i, 521)) * (1 + 0.05 * Math.sin(T * 3 + i));
    const g = ctx.createLinearGradient(x, y, x + Math.cos(an) * l, y + Math.sin(an) * l); g.addColorStop(0, '#ff3a2a'); g.addColorStop(1, 'rgba(60,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x + Math.cos(an - 0.08) * 40, y + Math.sin(an - 0.08) * 40); ctx.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l); ctx.lineTo(x + Math.cos(an + 0.08) * 40, y + Math.sin(an + 0.08) * 40); ctx.fill(); }
  ctx.restore();
}
// COLBALIAS the death god: winged, a silhouette with a red eye (or in full)
function d4God(x, y, s, face, pz, T, o = {}) {
  if (o.wings) d4Wings(x, y - 95 * s, s * 0.55, o.spread ?? 0.8, T, '#0a0608', o.rim || '#a01010');
  iFig('COLBALIAS', x, y, s, face, pz, { still: true, tint: o.sil ? '#0a0608' : undefined, glow: o.glow });
  const hd = iHead('COLBALIAS', x, y, s, face, pz); iEyes(hd, face, '#ff1a1a', o.eye ?? 1, 1.4);
  return hd;
}
// a skyscraper PILLAR - front face with windows, a shaded side, a flat lit roof you can stand on
function d4Pillar(x, top, w, d = 0.35, col = [150, 140, 120]) {
  const [r, g, b] = col, sd = w * d;
  ctx.fillStyle = `rgb(${r * 0.55 | 0},${g * 0.55 | 0},${b * 0.55 | 0})`; ctx.beginPath(); ctx.moveTo(x + w, top); ctx.lineTo(x + w + sd, top - sd * 0.5); ctx.lineTo(x + w + sd, H + OY); ctx.lineTo(x + w, H + OY); ctx.fill();
  const gr = ctx.createLinearGradient(0, top, 0, H); gr.addColorStop(0, `rgb(${r},${g},${b})`); gr.addColorStop(1, `rgb(${r * 0.4 | 0},${g * 0.4 | 0},${b * 0.4 | 0})`);
  ctx.fillStyle = gr; ctx.fillRect(x, top, w, H + OY - top);
  ctx.fillStyle = 'rgba(40,34,26,0.35)'; for (let wy = top + 16; wy < H + OY; wy += 22) for (let wx = x + 8; wx < x + w - 8; wx += 14) ctx.fillRect(wx, wy, 7, 11);
  ctx.fillStyle = `rgb(${Math.min(255, r * 1.35) | 0},${Math.min(255, g * 1.35) | 0},${Math.min(255, b * 1.3) | 0})`; ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x + sd, top - sd * 0.5); ctx.lineTo(x + w + sd, top - sd * 0.5); ctx.lineTo(x + w, top); ctx.fill();
  ctx.strokeStyle = 'rgba(30,24,16,0.5)'; ctx.lineWidth = 2; ctx.strokeRect(x, top, w, H + OY - top);
  if (ih(x | 0, 81) < 0.3) { ctx.fillStyle = `rgb(${r * 0.5 | 0},${g * 0.5 | 0},${b * 0.5 | 0})`; ctx.fillRect(x + w * 0.6, top - sd * 0.5 - 50, 3, 50); iGlow(x + w * 0.6, top - sd * 0.5 - 50, 7, '#ff2020', 0.8); }
}
// the forest of pillars behind the rooftop duel (sunset sky)
function d4Pillars(T, pan = 0) {
  for (let i = 0; i < 14; i++) { const w = 70 + ih(i, 701) * 70, x = -OX + i * (SW / 13) - pan * 0.3 + ih(i, 702) * 40, top = H * (0.05 + ih(i, 703) * 0.35); d4Pillar(x, top, w, 0.3, [120, 112, 98]); }
}
// COLBALIAS, straight on and enormous - the armoured warlord stance: arms crossed, wild mane, crimson plate, robes flaring
function d4GiantFront(cx, hy, r, T, k) {
  const P = (x, y) => [cx + x * r, hy + y * r], poly = (pts, fill, stroke) => { ctx.beginPath(); pts.forEach(([x, y], i) => { const [px, py] = P(x, y); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(2, r * 0.06); ctx.stroke(); } };
  const INK = '#0a0a10', NAVY = '#2a2638', NAVY2 = '#54487a', RED = '#8a1a22', RED2 = '#b02a30', sway = Math.sin(T * 1.3) * 0.12;
  // the MANE - a spiked crown all round the top, then heavy hair pouring down behind both shoulders (longer on his left), jagged ends
  { const pts = [];
    for (let i = 0; i <= 14; i++) { const an = Math.PI * 1.05 + (i / 14) * Math.PI * 0.9, R = i % 2 ? 1.25 : 2.1 + 0.4 * ih(i, 811); pts.push([Math.cos(an) * R * 1.1, Math.sin(an) * R - 0.2]); }
    const sw = sway * 0.8;
    pts.push([1.7, 0.2], [2.2, 1.2], [2.6, 2.6], [2.8 + sw, 4.0], [3.1 + sw, 5.4], [2.6 + sw, 5.0], [2.8 + sw, 6.4], [2.2 + sw, 5.6], [2.0 + sw, 6.6], [1.7, 5.0], [1.2, 2.2],
             [-1.2, 2.2], [-1.6, 4.0], [-1.9 - sw, 4.9], [-2.0 - sw, 4.1], [-2.4 - sw, 4.6], [-2.3 - sw, 3.4], [-2.5, 2.2], [-2.1, 1.1], [-1.7, 0.2]);
    poly(pts, INK);
    ctx.strokeStyle = '#2a2a3a'; ctx.lineWidth = Math.max(1.5, r * 0.04); for (const [x0, x1, y1] of [[1.5, 2.4, 5.2], [1.8, 2.7, 4.4], [-1.5, -2.0, 4.0], [1.3, 1.9, 5.8]]) { const [a1, b1] = P(x0, 1.0), [a2, b2] = P(x1 + sw, y1); ctx.beginPath(); ctx.moveTo(a1, b1); ctx.quadraticCurveTo((a1 + a2) / 2 + r * 0.3, (b1 + b2) / 2, a2, b2); ctx.stroke(); } }
  // LEGS: puffed navy trousers, white wraps, black sandals
  for (const f of [-1, 1]) { poly([[f * 0.25, 8.0], [f * 1.55, 8.0], [f * 1.6, 10.0], [f * 1.25, 10.3], [f * 0.55, 10.3], [f * 0.3, 9.9]], NAVY2, INK);
    poly([[f * 0.62, 10.2], [f * 1.2, 10.2], [f * 1.15, 11.6], [f * 0.66, 11.6]], '#e8e8ee', INK);
    ctx.strokeStyle = '#a8a8b8'; ctx.lineWidth = Math.max(1, r * 0.03); for (let w = 0; w < 5; w++) { const [a1, b1] = P(f * 0.64, 10.35 + w * 0.26), [a2, b2] = P(f * 1.17, 10.45 + w * 0.26); ctx.beginPath(); ctx.moveTo(a1, b1); ctx.lineTo(a2, b2); ctx.stroke(); }
    poly([[f * 0.5, 11.6], [f * 1.3, 11.6], [f * 1.55, 12.3], [f * 0.35, 12.3]], '#1a1a22', INK); }
  // ROBE skirt flaring out
  poly([[-1.3, 4.6], [1.3, 4.6], [2.9, 8.4], [1.6, 8.7], [0, 8.2], [-1.6, 8.7], [-2.9, 8.4]], NAVY, INK);
  // crimson armour SKIRT panels, segmented
  for (const f of [-1, 1]) { for (let i = 0; i < 4; i++) poly([[f * 1.1, 4.6 + i * 0.85], [f * 2.1, 4.9 + i * 0.85], [f * (2.3 + i * 0.12), 5.75 + i * 0.85], [f * 1.25, 5.45 + i * 0.85]], i % 2 ? RED : RED2, INK); }
  // TORSO + chest plate, banded, with little ties
  poly([[-1.35, 1.2], [1.35, 1.2], [1.4, 4.7], [-1.4, 4.7]], NAVY, INK);
  for (let i = 0; i < 6; i++) { poly([[-1.45, 1.6 + i * 0.52], [1.45, 1.6 + i * 0.52], [1.45, 2.08 + i * 0.52], [-1.45, 2.08 + i * 0.52]], i % 2 ? RED : RED2, INK);
    for (const f of [-1, 1]) { const [tx, ty] = P(f * 0.9, 1.84 + i * 0.52); ctx.fillStyle = '#c8a070'; ctx.fillRect(tx - r * 0.1, ty - r * 0.05, r * 0.2, r * 0.1); } }
  // ARMS hanging open at his sides: sleeve to the elbow, a dark guard on the forearm, a gloved hand
  for (const f of [-1, 1]) { const sh = P(f * 1.55, 1.6), el = P(f * 2.2, 3.35), wr = P(f * 2.45, 4.85), hd = P(f * 2.5, 5.3);
    const seg = (A, B, w, col) => { ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = w + Math.max(3, r * 0.1); ctx.beginPath(); ctx.moveTo(...A); ctx.lineTo(...B); ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); };
    seg(sh, el, r * 0.78, NAVY2); seg(el, wr, r * 0.62, NAVY2);
    seg(P(f * 2.24, 3.75), P(f * 2.42, 4.75), r * 0.58, '#2c2a34');                       // forearm guard
    ctx.strokeStyle = '#5a5866'; ctx.lineWidth = Math.max(1.5, r * 0.04); for (const yy of [3.95, 4.3, 4.6]) { const [x1, y1] = P(f * 2.05, yy), [x2, y2] = P(f * 2.6, yy + 0.05); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
    ctx.fillStyle = '#1e1c24'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, r * 0.05); ctx.beginPath(); ctx.ellipse(hd[0], hd[1], r * 0.32, r * 0.42, f * -0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
   }
  // great SHOULDER plates, layered
  for (const f of [-1, 1]) for (let i = 2; i >= 0; i--) poly([[f * 1.0, 1.0 + i * 0.55], [f * 2.35, 1.3 + i * 0.55], [f * (2.55 + i * 0.1), 2.0 + i * 0.6], [f * 1.25, 1.8 + i * 0.55]], i % 2 ? RED : RED2, INK);
  // high COLLAR
  poly([[-0.75, 0.7], [0.75, 0.7], [0.95, 1.6], [-0.95, 1.6]], '#1e1a2a', INK);
  // his FACE as before: grey head, black hair falling both sides, spiked bangs, two burning red eyes
  const [hx, hy2] = P(0, 0), R = r * 1.05, L = lookFor('COLBALIAS', 0);
  ctx.fillStyle = L.headColor || '#8a8a8a'; ctx.beginPath(); ctx.arc(hx, hy2, R, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
  // the HAIRLINE: a solid cap over the top of the head, then a fringe of broad locks that sweep down to a clean, even edge
  //  (a few points dipping just onto the brow) - with longer locks framing the face at both sides
  { const lock = [[-1.08, 0.55], [-0.98, -0.05], [-0.72, -0.32], [-0.6, -0.12], [-0.36, -0.38], [-0.2, -0.16], [0, -0.4], [0.2, -0.16], [0.36, -0.38], [0.6, -0.12], [0.72, -0.32], [0.98, -0.05], [1.08, 0.55]];
    ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(hx - R * 1.12, hy2 + R * 0.62);
    for (const [x, y] of lock) ctx.lineTo(hx + x * R, hy2 + y * R);
    ctx.lineTo(hx + R * 1.12, hy2 + R * 0.62); ctx.lineTo(hx + R * 1.16, hy2 - R * 0.1);
    ctx.arc(hx, hy2 - R * 0.1, R * 1.16, 0, Math.PI, true); ctx.closePath(); ctx.fill();
    // the crown's spikes, rising off the cap
    for (let i = 0; i < 7; i++) { const an = Math.PI * (1.12 + i * 0.127), bx = hx + Math.cos(an) * R * 1.05, by = hy2 - R * 0.1 + Math.sin(an) * R * 1.05, tl = R * (0.45 + 0.2 * (i % 2));
      ctx.beginPath(); ctx.moveTo(bx + Math.cos(an + 1.57) * R * 0.22, by + Math.sin(an + 1.57) * R * 0.22); ctx.lineTo(bx + Math.cos(an) * tl, by + Math.sin(an) * tl); ctx.lineTo(bx - Math.cos(an + 1.57) * R * 0.22, by - Math.sin(an + 1.57) * R * 0.22); ctx.fill(); }
    ctx.strokeStyle = '#2a2a3a'; ctx.lineWidth = Math.max(1.5, R * 0.04);      // a few strands of shine through the fringe
    for (const x of [-0.6, -0.2, 0.2, 0.6]) { ctx.beginPath(); ctx.moveTo(hx + x * R * 0.8, hy2 - R * 0.95); ctx.quadraticCurveTo(hx + x * R * 0.95, hy2 - R * 0.6, hx + x * R, hy2 - R * 0.3); ctx.stroke(); } }
  for (const f of [-1, 1]) { const ex = hx + f * R * 0.36, ey = hy2 + R * 0.22;   // eyes: under the bangs, set apart, sharp and narrow
    iGlow(ex, ey, R * 0.45, '#ff1a1a', 0.8 * k);
    ctx.fillStyle = '#0a0a10'; ctx.beginPath(); ctx.moveTo(ex - f * R * 0.24, ey - R * 0.02); ctx.quadraticCurveTo(ex, ey - R * 0.16, ex + f * R * 0.22, ey - R * 0.1); ctx.quadraticCurveTo(ex, ey + R * 0.1, ex - f * R * 0.24, ey - R * 0.02); ctx.fill();
    ctx.fillStyle = '#ff2020'; ctx.beginPath(); ctx.arc(ex + f * R * 0.01, ey - R * 0.04, R * 0.065, 0, Math.PI * 2); ctx.fill();
    // the BROWS: an even stroke that follows the eye's own slant (low at the inside, rising outward), sat just above it
    ctx.strokeStyle = '#0a0a10'; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(2, R * 0.055);
    ctx.beginPath(); ctx.moveTo(ex - f * R * 0.24, ey - R * 0.13); ctx.quadraticCurveTo(ex, ey - R * 0.27, ex + f * R * 0.23, ey - R * 0.22); ctx.stroke(); }
}
const D4P = {
  crouch: pose({ lean: 0.0, bob: -46, legA: [1.75, 2.5], legB: [1.45, 2.4], armA: [1.1, -2.2], armB: [0.85, -2.3] }),   // the detective's perch: knees up, hands on knees
  reach: pose({ lean: -0.05, bob: 0, armA: [2.7, -0.1], armB: [0.2, -0.2], legA: [0.25, 0.05], legB: [-0.25, 0.05] }),
  lie: pose({ lean: 1.45, bob: 0, armA: [2.4, 0.2], armB: [-0.4, 0.1], legA: [0.15, 0.05], legB: [-0.2, 0.1] }),
  bent: pose({ lean: 0.75, bob: -16, armA: [0.4, -0.6], armB: [0.2, -0.4], legA: [0.6, 0.6], legB: [-0.3, 0.4] }),
  hold: pose({ lean: -0.02, bob: 0, armA: [1.1, -1.4], armB: [0.1, -0.1], legA: [0.2, 0.05], legB: [-0.2, 0.05] }),
  write: pose({ lean: 0.35, bob: -30, armA: [1.0, -1.2], armB: [0.7, -1.4], legA: [1.4, 1.6], legB: [1.2, 1.7] }),
  sit: pose({ lean: 0.05, bob: -36, legA: [1.6, 1.9], legB: [1.4, 2.0], armA: [0.5, -0.6], armB: [0.3, -0.5] }),
  throne: pose({ lean: -0.24, bob: -34, legA: [1.55, 1.5], legB: [1.4, 1.55], armA: [0.55, -1.35], armB: [1.15, -0.5] }),   // (sat BACK in it: thighs on the seat, shins down, one arm on the armrest, a hand on his knee)
  fall: pose({ lean: -0.3, bob: 0, armA: [2.4, 0.3], armB: [-2.2, -0.2], legA: [0.5, 0.6], legB: [-0.3, 0.3] }),
};

// a roster 1v1 COMBO (intro 7's duel engine - 28-intro7.js): A opens with string a, B answers with string b, back and forth
function d4Combo(A, B, x, y, s, T, t0, a = 0, b = 0) {
  if (typeof c7Duel !== 'function' || !K7[A] || !K7[B]) return;
  c7Duel({ ch: A }, { ch: B }, x, y, s, T, t0, [[0, K7[A][a % K7[A].length]], [1, K7[B][b % K7[B].length]]], { gap: 96 });
}
// ---------------- THE SHOTS (seconds are the SONG's) ----------------
const I4_SCENES = [
  // 0 - 1.0  BLACK... Colby's face out of the dark, tilted, a red eye opening
  [0, 1.0, (t, u, T) => {
    iFill('#000'); const a = iseg(t, 0.1, 0.6);
    ctx.save(); ctx.globalAlpha = a; ctx.translate(W / 2, H / 2); ctx.rotate(-0.5); ctx.translate(-W / 2, -H / 2);
    const hd = iCloseUp('COLBY', 11, 1, IP.stand, W * 0.5, H * 0.45, { noScythe: true }); ctx.restore();
    d4Grade('#000000', 0.55, 'source-over'); iGlow(W * 0.58, H * 0.42, 50, '#ff2020', iseg(t, 0.5, 0.9));
  }],
  // 1.0 - 1.5  Colby lying across a golden ornate floor
  [1.0, 1.5, (t, u, T) => {
    iFill('#c8a050'); ctx.strokeStyle = '#7a5a1a'; ctx.lineWidth = 6;
    for (let x = -1; x < 8; x++) for (let y = -1; y < 5; y++) { const cx = x * 200 + 100 - u * 30, cy = y * 200 + 60; ctx.beginPath(); ctx.arc(cx, cy, 70, 0, Math.PI * 2); ctx.stroke(); ctx.fillStyle = '#fff0b0'; ctx.beginPath(); ctx.arc(cx, cy, 18, 0, Math.PI * 2); ctx.fill(); }
    iFig('COLBY', W * 0.5, H * 0.95, 3.4, 1, { ...IP.stand, armA: [0.5, -0.1], armB: [-0.5, -0.1] }, { noScythe: true, still: true });
    d4Grade('#6a5030', 0.4); d4Grain(T);
  }],
  // 1.5 - 2.0  stars bursting in the dark - a shadowed figure reaching
  [1.5, 2.0, (t, u, T) => {
    iGrad([[0, '#2a3020'], [1, '#0a0c08']]);
    for (let i = 0; i < 7; i++) { const x = ih(i, 531) * W, y = ih(i, 532) * H, r = 40 + 60 * Math.abs(Math.sin(T * 6 + i)); iGlow(x, y, r, '#ffffff', 0.9);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; for (let k = 0; k < 8; k++) { const an = k * 0.785; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(an) * r * 1.6, y + Math.sin(an) * r * 1.6); ctx.stroke(); } }
    iFig('COLBY', W * 0.7, H * 1.2, 4.0, -1, D4P.reach, { noScythe: true, tint: '#1a1c18' });
  }],
  // 2.0 - 2.9  THE GOD - looming out of a golden haze, one red eye burning
  [2.0, 2.9, (t, u, T) => {
    iGrad([[0, '#f0d478'], [1, '#8a6a20']]);
    for (let i = 0; i < 6; i++) { ctx.fillStyle = 'rgba(255,240,190,0.25)'; ctx.beginPath(); ctx.ellipse(ih(i, 541) * W + u * 40, H * (0.2 + 0.6 * ih(i, 542)), 380, 120, 0, 0, Math.PI * 2); ctx.fill(); }
    const hd = iCloseUp('COLBALIAS', 7.5 + u * 0.6, -1, IP.stand, W * 0.6, H * 0.42, { tint: '#1a120a' }); iEyes(hd, -1, '#ff1a1a', iseg(t, 0.1, 0.4), 1.5);
    d4Grade('#8a6a30', 0.3); d4Grain(T);
  }],
  // 2.9 - 3.3  Colby bent over cold stone, blue light, eye red
  [2.9, 3.3, (t, u, T) => {
    iGrad([[0, '#c8d0d0'], [1, '#6a7878']]);
    const hd = iCloseUp('COLBY', 6, 1, IP.stand, W * 0.4, H * 0.42, { noScythe: true }); iEyes(hd, 1, '#ff2020', 1, 1.1);
    d4Grade('#5a8aa0', 0.45);
  }],
  // 3.3 - 4.4  CRUCIFORM - Colby arms wide, crimson shadows fanning behind him, the god's hands spread above
  [3.3, 4.4, (t, u, T) => {
    iGrad([[0, '#e0e0d8'], [0.6, '#8a8a80'], [1, '#2a2a24']]);
    d4God(W / 2, H * 1.25, 5.2, 1, IP.spread, T, { sil: true, spread: 1, eye: 0.8 });
    d4Spikes(W / 2, H * 0.6, 520, T, 0.85);
    iFig('COLBY', W / 2, H * 0.98, 3.0, 1, IP.spread, { noScythe: true, glow: '#ff2a2a', blur: 20 });
    d4Grain(T);
  }],
  // 4.4 - 6.5  THE PAINTING - Colby reclining on the left, Colbalias reaching down from the right, the apple between their fingers
  [4.4, 6.5, (t, u, T) => {
    iGrad([[0, '#e8d8b0'], [0.6, '#c8a878'], [1, '#8a6a40']]);
    ctx.fillStyle = 'rgba(255,250,235,0.35)'; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.ellipse(W * (0.55 + 0.45 * ih(i, 551)) - u * 20, H * (0.1 + 0.4 * ih(i, 552)), 220, 70, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#7a6a3a'; ctx.beginPath(); ctx.moveTo(-OX, H * 0.78); ctx.quadraticCurveTo(W * 0.2, H * 0.68, W * 0.45, H * 0.86); ctx.lineTo(W * 0.45, H + OY); ctx.lineTo(-OX, H + OY); ctx.fill();   // Colby's hillside
    ctx.fillStyle = 'rgba(120,40,30,0.55)'; ctx.beginPath(); ctx.ellipse(W * 0.78, H * 0.3, 260, 130, -0.2, 0, Math.PI * 2); ctx.fill();          // Colbalias's crimson cloak-cloud
    const drift = Math.sin(T * 1.5) * 6;
    const cp = { ...IP.stand, lean: -0.45, bob: -40, legA: [1.5, 1.7], legB: [0.7, 0.4], armA: [1.85, 0], armB: [-0.9, -0.3] };
    iFig('COLBY', W * 0.31, H * 0.8, 3.4, 1, cp, { noScythe: true, still: true });
    const gp = { ...IP.stand, lean: 0.15, bob: 0, legA: [0.9, 0.5], legB: [0.3, 0.6], armA: [1.25, 0], armB: [0.6, -0.8] };
    iFig('COLBALIAS', W * 0.66, H * 0.5 + drift, 3.6, -1, gp, { still: true }); iEyes(iHead('COLBALIAS', W * 0.66, H * 0.5 + drift, 3.6, -1, gp), -1, '#ff1a1a', 1, 1.2);
    const h1 = iHand('COLBY', W * 0.31, H * 0.8, 3.4, 1, cp), h2 = iHand('COLBALIAS', W * 0.66, H * 0.5 + drift, 3.6, -1, gp);
    const mx = (h1.x + h2.x) / 2, my = (h1.y + h2.y) / 2 - 10; iGlow(mx, my, 70, '#fff0c0', 0.7); d4Apple(mx, my, 28, 0, Math.sin(T) * 0.2);
    d4Grade('#a07040', 0.22); ctx.strokeStyle = 'rgba(90,60,30,0.08)'; ctx.lineWidth = 1; for (let i = 0; i < 60; i++) { ctx.beginPath(); ctx.moveTo(ih(i, 557) * W, 0); ctx.lineTo(ih(i, 558) * W, H); ctx.stroke(); }   // canvas cracks
    iVignette(0.5); d4Grain(T);
  }],
  // 6.5 - 6.9  an EYE, huge
  [6.5, 6.9, (t, u, T) => { iFill('#d8c8b0'); d4Eye(W / 2, H / 2, 220, '#8a3a1a', T, iEase.out(iseg(t, 0, 0.15))); ctx.fillStyle = '#c84a1a'; for (let i = 0; i < 14; i++) ctx.fillRect(W * 0.1 + i * 70, -OY, 30, H * 0.26 + OY); }],
  // 6.9 - 7.4  Colby above the city at sunset - the wind in his hair
  [6.9, 7.4, (t, u, T) => {
    iGrad([[0, '#ffd890'], [1, '#c88a4a']]); d4City(T, { tall: 300, cols: ['#9a8a70', '#6a5a48', '#3a2e22'] });
    iCloseUp('COLBY', 6.5, 1, IP.stand, W * 0.36, H * 0.42, { noScythe: true }); d4Grade('#a07040', 0.2);
  }],
  // 7.4 - 8.0  Colby on top of his pillar, the towers all round him - the RED aura flaring up
  [7.4, 8.0, (t, u, T) => {
    iGrad([[0, '#ffd890'], [1, '#c88a4a']]); d4Pillars(T, u * 40);
    d4Pillar(W * 0.22, H * 0.62, 260, 0.35, [170, 160, 140]);
    iAura(W * 0.36, H * 0.6, 2.2, '#ff2a1a', T, 0.9 * iseg(t, 0, 0.3), { tall: 1.4, bolts: 2 });
    iFig('COLBY', W * 0.36, H * 0.6, 2.2, 1, IP.stand, { noScythe: true }); d4Grade('#a07040', 0.15); d4Grain(T);
  }],
  // 8.0 - 8.4  the back of LANCE's head, close - looking down at him
  [8.0, 8.4, (t, u, T) => { iGrad([[0, '#ffd890'], [1, '#6a5a40']]); d4City(T, { tall: 400 }); iCloseUp('LANCE', 9, -1, IP.stand, W * 0.38, H * 0.4); d4Grade('#3a3a60', 0.25); }],
  // 8.4 - 10.5  the two pillars - LANCE crouched on his (BLUE aura), COLBY on his (RED aura), facing off across the gap; then Lance close
  [8.4, 10.5, (t, u, T) => {
    iGrad([[0, '#ffd890'], [1, '#c88a4a']]); d4Pillars(T, t * 30);
    if (t < 1.6) {
      const k = 1 - iseg(t, 0.9, 1.6) * 0.6;   // the auras burn hardest at the start
      d4Pillar(W * 0.08, H * 0.7, 240, 0.35, [165, 155, 135]); d4Pillar(W * 0.58, H * 0.5, 260, 0.35, [175, 165, 145]);
      iAura(W * 0.2, H * 0.68, 1.6, '#ff2a1a', T, 0.9 * k, { tall: 1.3, bolts: 2 }); iFig('COLBY', W * 0.2, H * 0.68, 1.6, 1, IP.stand, { noScythe: true });
      iAura(W * 0.72, H * 0.48, 1.5, '#2a8aff', T, 0.9 * k, { tall: 1.3, bolts: 2 }); iFig('LANCE', W * 0.72, H * 0.48, 1.5, -1, D4P.crouch, { still: true });
    } else { iAura(W * 0.58, H * 1.6, 7, '#2a8aff', T, 0.4); const hd = iCloseUp('LANCE', 7, -1, D4P.crouch, W * 0.58, H * 0.36); iEyes(hd, -1, '#7fd8ff', 0.4); }
    d4Grade('#a07040', 0.15); d4Grain(T);
  }],
  // 10.5 - 10.9  dark red petals
  [10.5, 10.9, (t, u, T) => { iFill('#0a0204'); for (let i = 0; i < 40; i++) { const x = ih(i, 561) * W, y = ih(i, 562) * H + u * 40; ctx.fillStyle = `rgba(${120 + ih(i, 563) * 80},10,20,0.8)`; ctx.beginPath(); ctx.ellipse(x, y, 40, 22, ih(i, 564) * 3, 0, Math.PI * 2); ctx.fill(); } }],
  // 10.9 - 11.7  the two of them: a RED eye and a BLUE eye, streaks of light between
  [10.9, 11.7, (t, u, T) => {
    iFill('#f4ece8'); iStreaks(0, 40, '#ff8a8a', 0.6, T, 571, 600, 6);
    d4Eye(W * 0.24, H * 0.45, 130, '#c01818', T); d4Eye(W * 0.76, H * 0.45, 130, '#2a7ad8', T);
    iFlash('#ffffff', 0.6 * (1 - iseg(t, 0, 0.2)));
  }],
  // 11.7 - 15.0  THE TITLE - letters so close they fill the frame... pulling back until it reads
  [11.7, 15.0, (t, u, T) => {
    iGrad([[0, '#3a0a0a'], [1, '#0a0202']]);
    const k = iEase.out(iseg(t, 0, 3.0)), sc = lerp(6, 1, k);
    ctx.save(); ctx.globalAlpha = 0.25 + 0.75 * k; iLogo(W / 2 + (1 - k) * 600, H * 0.45 + (1 - k) * 120, 1, 1, sc); ctx.restore();
    iFlash('#ffffff', 0.85 * (1 - iseg(t, 0, 0.4)));
  }],
  // 15.0 - 22.5  THE TITLE on a cross of light, red light sliding along the beams
  [15.0, 22.5, (t, u, T) => {
    iFill('#0a0606'); d4Cross(T, iEase.out(iseg(t, 0, 0.8)));
    iLogo(W / 2, H * 0.45, 1, 1, 1.05); d4Grain(T, 0.1);
  }],
  // 22.5 - 24.8  an APPLE falls through the dark... into the god's hand
  [22.5, 24.8, (t, u, T) => {
    iFill('#000'); const k = iseg(t, 0, 2.0), y = lerp(-H * 0.1, H * 0.62, iEase.in(k)), x = W * 0.5 + Math.sin(k * 4) * 30;
    if (t > 1.6) { const hk = iEase.out(iseg(t, 1.6, 2.0)); iFig('COLBALIAS', W * 0.5, H * 1.9 + (1 - hk) * 200, 4.2, 1, D4P.reach, { still: true }); }
    d4Apple(x, y, 40, 0, k * 6);
  }],
  // 24.8 - 27.3  over the city from the roof AT NIGHT - Colby at the edge, the lit-up world below him
  [24.8, 27.3, (t, u, T) => {
    d4NightSky(T); d4Moon(W * 0.78, H * 0.16, 60);
    ctx.save(); ctx.translate(0, H * 0.25); ctx.scale(1, 0.7); d4City(T, { tall: 300, n: 24, pan: u * 40, cols: ['#2a3456', '#1a2240', '#0a0e1a'], night: true, lit: 0.4, sky: [30, 40, 80] }); ctx.restore();
    ctx.fillStyle = '#1a1e2c'; ctx.beginPath(); ctx.moveTo(-OX, H * 0.75); ctx.lineTo(W * 0.55, H * 0.82); ctx.lineTo(W * 0.4, H + OY); ctx.lineTo(-OX, H + OY); ctx.fill();
    ctx.strokeStyle = '#3a4260'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-OX, H * 0.75); ctx.lineTo(W * 0.55, H * 0.82); ctx.stroke();   // the roof's lit edge
    iFig('COLBY', W * 0.32, H * 0.86, 2.6, 1, IP.stand, { noScythe: true });
    d4Grade('#3a4a8a', 0.2); d4Grain(T);
  }],
  // 27.3 - 30.2  low angle - Colby against the tower, an apple in his hand... the frame bleeds red
  [27.3, 30.2, (t, u, T) => {
    d4NightSky(T, '#0a0e24', '#3a3060');
    ctx.save(); ctx.translate(W / 2, H); ctx.rotate(-0.08); ctx.translate(-W / 2, -H); d4City(T, { tall: 520, n: 12, pan: u * 20, cols: ['#2a3050', '#181c34', '#0a0c18'], night: true, lit: 0.35, sky: [40, 40, 90], base: H * 1.05 }); ctx.restore();   // the CITY towering up behind him (low angle)
    const pz = D4P.hold; iFig('COLBY', W * 0.52, H * 1.15, 3.6, 1, pz, { noScythe: true }); const h = iHand('COLBY', W * 0.52, H * 1.15, 3.6, 1, pz); iGlow(h.x + 10, h.y - 20, 60, '#ff4a3a', 0.35); d4Apple(h.x + 10, h.y - 20, 26);
    d4Grade('#3a4070', 0.15); d4Grain(T);
    const r = iseg(t, 2.4, 2.9); if (r > 0) { d4Grade('#ff2a1a', r * 0.7, 'multiply'); iFlash('#c01010', r * 0.4); }
  }],
  // 30.2 - 31.4  the god's hand holds the apple up - Colby reflected in it
  [30.2, 31.4, (t, u, T) => {
    iFill('#000'); const r = 210 + u * 20;
    iFig('COLBALIAS', W * 0.42, H * 2.6, 9, 1, D4P.reach, { still: true });
    d4Apple(W * 0.5, H * 0.52, r);
    ctx.save(); ctx.beginPath(); ctx.arc(W * 0.5, H * 0.52, r * 0.8, 0, Math.PI * 2); ctx.clip(); ctx.globalAlpha = 0.35; iFig('COLBY', W * 0.55, H * 0.75, 1.6, -1, IP.stand, { noScythe: true, tint: '#ffe0d0' }); ctx.restore();
  }],
  // 31.4 - 33.4  Colby, still, as a storm of CROWS wheels round him
  [31.4, 33.4, (t, u, T) => {
    iGrad([[0, '#e8e8e0'], [1, '#8a8a80']]); for (let i = 0; i < 8; i++) { ctx.fillStyle = 'rgba(120,120,110,0.4)'; ctx.beginPath(); ctx.ellipse(ih(i, 581) * W, ih(i, 582) * H, 300, 120, 0, 0, Math.PI * 2); ctx.fill(); }
    d4Crows(T, 10, 583, 0.6, 1.4);
    iCloseUp('COLBY', 5.2, 1, IP.stand, W * 0.48, H * 0.4, { noScythe: true });
    d4Crows(T + 3, 6, 590, 1, 2.6);
    d4Grain(T);
  }],
  // 33.4 - 34.9  HAILIE in chains, cold blue - then her eye, close
  [33.4, 34.9, (t, u, T) => {
    iGrad([[0, '#2a3a4a'], [1, '#0a1218']]);
    if (t < 1.0) {
      const hd = iCloseUp('HAILIE', 6, -1, { ...IP.stand, lean: -0.3 }, W * 0.5, H * 0.38);
      ctx.strokeStyle = '#a8a8b0'; ctx.lineWidth = 10; ctx.setLineDash([22, 10]); ctx.beginPath(); ctx.moveTo(-OX, H * 0.2); ctx.quadraticCurveTo(W * 0.4, H * 0.8, W + OX, H * 0.55); ctx.stroke(); ctx.setLineDash([]);
      d4Grade('#4a6a9a', 0.45);
    } else d4Eye(W * 0.55, H * 0.5, 200, '#c8a030', T);
    d4Grain(T);
  }],
  // 34.9 - 36.1  THE CITY in black ink - red lights blinking on the tower tops
  [34.9, 36.1, (t, u, T) => {
    d4NightSky(T, '#04060f', '#1a2448'); d4City(T, { tall: 300, cols: ['#283252', '#161c34', '#080a14'], night: true, lit: 0.38, redTops: true, pan: u * 12, n: 14, sky: [30, 36, 70] });
    d4Grain(T, 0.12);
  }],
  // 36.1 - 37.4  ON THE ROOFTOP - HUNTER and THE OLD MAN trade strings under the blinking red tower lights
  [36.1, 37.4, (t, u, T) => {
    iGrad([[0, '#1a2448'], [1, '#4a5a88']]); d4Moon(W * 0.8, H * 0.2, 70);
    d4City(T, { tall: 260, cols: ['#2a3456', '#1a2240', '#0a0e1a'], pan: 40 + u * 30, night: true, lit: 0.3, redTops: true, n: 16, sky: [40, 50, 90] });
    ctx.fillStyle = '#14182a'; ctx.fillRect(-OX, H * 0.93, SW, H * 0.07 + OY); ctx.fillStyle = '#3a4468'; ctx.fillRect(-OX, H * 0.93, SW, 5);   // the roof edge
    d4Combo('HUNTER', 'OLDMAN', W * 0.5 - u * 30, H * 0.93, 2.4, T, 36.1, 0, 0);
    d4Grade('#3a4a8a', 0.25); iFlash('#ffffff', 0.7 * (1 - iseg(t, 0, 0.12))); d4Grain(T, 0.1);
  }],
  // 37.4 - 39.0  Colby on a pillar against a giant full moon
  [37.4, 39.0, (t, u, T) => {
    iGrad([[0, '#6a6a60'], [1, '#2a2a24']]); d4Moon(W * 0.5, H * 0.45, 380 + u * 20);
    ctx.fillStyle = '#d8d8d0'; ctx.fillRect(W * 0.43, H * 0.66, W * 0.14, H); ctx.fillStyle = '#8a8a80'; ctx.fillRect(W * 0.53, H * 0.66, W * 0.04, H);
    iFig('COLBY', W * 0.5, H * 0.66, 1.5, 1, IP.stand, { noScythe: true, tint: '#1a1a18' }); d4Grain(T);
  }],
  // 39.0 - 40.0  THE GOD bites the apple
  [39.0, 40.0, (t, u, T) => {
    iGrad([[0, '#d8dcd0'], [1, '#6a7070']]);
    const hd = iCloseUp('COLBALIAS', 9, -1, IP.stand, W * 0.62, H * 0.42); iEyes(hd, -1, '#ff1a1a', 1, 1.3);
    d4Apple(W * 0.4, H * 0.62, 120, iseg(t, 0.4, 0.55)); if (t > 0.4 && t < 0.7) for (let i = 0; i < 8; i++) iGlow(W * 0.48 + ih(i, 591) * 80, H * 0.6 + ih(i, 592) * 60 - (t - 0.4) * 300, 8, '#fff4d0', 1);
  }],
  // 40.0 - 41.2  THE TEAM - a hard row of profiles in orange light, one behind another
  [40.0, 41.2, (t, u, T) => {
    iGrad([[0, '#ff9a3a'], [1, '#7a2a0a']]);
    const crew = ['FLAMEKING', 'OLDMAN', 'AIDEN', 'SEVON', 'COLTEN', 'HUNTER'];
    crew.forEach((ch, i) => iCloseUp(ch, 7 - i * 0.6, -1, IP.stand, W * (0.84 - i * 0.14) - u * 30, H * (0.38 + i * 0.03)));
    d4Grade('#ff8a3a', 0.35); d4Grain(T);
  }],
  // 41.2 - 42.4  ...and the team goes at each other - a hard diagonal SPLIT: FLAME KING vs SEVON / AIDEN vs COLTEN
  [41.2, 42.4, (t, u, T) => {
    const k = iEase.out(iseg(t, 0, 0.18)), cut = (side) => { ctx.beginPath(); if (side < 0) { ctx.moveTo(-OX, -OY); ctx.lineTo(W * 0.58 + 80, -OY); ctx.lineTo(W * 0.42 - 80, H + OY); ctx.lineTo(-OX, H + OY); } else { ctx.moveTo(W * 0.58 + 80, -OY); ctx.lineTo(W + OX, -OY); ctx.lineTo(W + OX, H + OY); ctx.lineTo(W * 0.42 - 80, H + OY); } ctx.closePath(); };
    ctx.save(); cut(-1); ctx.clip(); ctx.translate(-(1 - k) * 300, 0);
    iGrad([[0, '#ff9a3a'], [1, '#7a2a0a']]); iStreaks(0, 30, '#ffd08a', 0.4, T, 641, 500, 4);
    d4Combo('FLAMEKING', 'SEVON', W * 0.27, H * 0.86, 2.2, T, 41.2, 0, 0);
    d4Grade('#ff8a3a', 0.25); ctx.restore();
    ctx.save(); cut(1); ctx.clip(); ctx.translate((1 - k) * 300, 0);
    iGrad([[0, '#c81a1a'], [1, '#3a0404']]); iStreaks(0, 30, '#ff8a8a', 0.4, T, 642, 500, 4);
    d4Combo('AIDEN', 'COLTEN', W * 0.74, H * 0.86, 2.2, T, 41.2, 0, 0);
    d4Grade('#8a1a1a', 0.2); ctx.restore();
    ctx.strokeStyle = '#0a0202'; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(W * 0.58 + 80, -OY); ctx.lineTo(W * 0.42 - 80, H + OY); ctx.stroke();   // the slash between them
    iFlash('#ffffff', 0.7 * (1 - iseg(t, 0, 0.12))); d4Grain(T);
  }],
  // 42.4 - 44.2  a vast gothic L - LANCE, hooded in shadow, stepping out of it
  [42.4, 44.2, (t, u, T) => {
    iGrad([[0, '#ffffff'], [1, '#c8c8c8']]);
    const sc = 1.6 - u * 0.5; ctx.save(); ctx.translate(W * 0.4, H * 0.5); ctx.scale(sc, sc);
    ctx.font = 'bold 620px "Old English Text MT", "UnifrakturMaguntia", serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#1a1a1a'; ctx.fillText('L', 0, 0); ctx.restore();
    iFig('LANCE', W * 0.58, H * 1.05, 4.2, -1, { ...IP.stand, lean: 0 }, { tint: '#1a1c22', alpha: iseg(t, 0.6, 1.2) });
    iVignette(0.4); d4Grain(T);
  }],
  // 44.2 - 46.2  THE FLAME KING on a throne in a dark hall, candles burning
  [44.2, 46.2, (t, u, T) => {
    iGrad([[0, '#3a2414'], [1, '#0a0604']]);
    for (let i = 0; i < 6; i++) { const x = W * (0.1 + i * 0.16); ctx.fillStyle = '#2a1a0a'; ctx.fillRect(x - 6, H * 0.2, 12, 90); iGlow(x, H * 0.18, 30 + 4 * Math.sin(T * 9 + i), '#ffb04a', 0.9); }
    d4Throne(W * 0.5, H * 0.8, 3.4, T);
    iFig('FLAMEKING', W * 0.5, H * 0.8, 3.4, 1, D4P.throne, { still: true }); iEyes(iHead('FLAMEKING', W * 0.5, H * 0.8, 3.4, 1, D4P.throne), 1, '#ffb04a', 0.8);
    d4Grade('#6a3a1a', 0.35); iVignette(0.6); d4Grain(T);
  }],
  // 46.2 - 47.3  THE GODS gather - a wall of Colbalias clones, every one different, crammed in, leering
  [46.2, 47.3, (t, u, T) => {
    iGrad([[0, '#c8c0a0'], [1, '#4a4030']]);
    const tints = [null, '#3a0a0a', '#1a2a1a', '#4a3a20', '#2a1a3a', '#5a5040', null, '#3a3020'], eyes = ['#ff1a1a', '#ffd23f', '#7fff7a', '#ff6ad5'];
    for (let row = 0; row < 3; row++) { const s = [2.0, 2.9, 4.2][row], y = H * [0.62, 0.86, 1.18][row], n = [8, 6, 4][row];
      for (let i = 0; i < n; i++) { const k = row * 8 + i, x = W * ((i + 0.5) / n) + (row % 2 ? 50 : 0) - u * 50 * (row + 1), f = x < W / 2 ? 1 : -1, pz = { ...IP.stand, lean: 0.15 * Math.sin(T * 2 + k) };
        iFig('COLBALIAS', x, y, s, f, pz, { still: true, tint: tints[k % tints.length] || undefined });
        iEyes(iHead('COLBALIAS', x, y, s, f, pz), f, eyes[k % 4], 1, 1.3); } }
    d4Grade('#8a7a50', 0.3); d4Grain(T);
  }],
  // 47.3 - 48.4  HAILIE vs LANCE on the red checkered floor - speed against the kicks, the frame tilting... straight into the EYE
  [47.3, 48.4, (t, u, T) => {
    iFill('#1a0404'); d4Checker('#c01818', '#1a0404', H * 0.2, T, t * 3, 0.1);
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(-0.06 - u * 0.08); const z = 1 + u * 0.15; ctx.scale(z, z); ctx.translate(-W / 2, -H / 2);
    d4Combo('HAILIE', 'LANCE', W * 0.5, H * 0.9, 2.5, T, 47.3, 0, 1);
    ctx.restore();
    d4Feathers(T, 10, 651, '#3a0408'); iVignette(0.5); iFlash('#ffffff', 0.7 * (1 - iseg(t, 0, 0.12))); iFlash('#ffffff', iseg(t, 0.95, 1.1)); d4Grain(T);
  }],
  // 48.4 - 49.0  a RED eye, enormous
  [48.4, 49.0, (t, u, T) => { iFill('#e8e0d8'); d4Eye(W / 2, H / 2, 300 + u * 40, '#c01818', T, 1, 1.5); }],
  // 49.0 - 49.4  a red stroke slashes across white
  [49.0, 49.4, (t, u, T) => { iFill('#f4f0ec'); ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(-0.4); ctx.fillStyle = '#b01010'; ctx.fillRect(-W, -30, W * 2 * iEase.out(u), 60); ctx.restore(); }],
  // 49.4 - 49.9  writing - a hand racing across the notebook page, the letters glowing
  [49.4, 49.9, (t, u, T) => {
    iFill('#1a1a1a'); ctx.fillStyle = '#e8e4d8'; ctx.fillRect(W * 0.1, H * 0.1, W * 0.8, H * 0.8);
    ctx.strokeStyle = '#a8a4a0'; ctx.lineWidth = 2; for (let y = H * 0.18; y < H * 0.9; y += 40) { ctx.beginPath(); ctx.moveTo(W * 0.12, y); ctx.lineTo(W * 0.88, y); ctx.stroke(); }
    ctx.strokeStyle = '#1a0a0a'; ctx.lineWidth = 5; ctx.beginPath(); for (let x = W * 0.15; x < W * (0.15 + 0.7 * u); x += 6) ctx.lineTo(x, H * 0.38 + Math.sin(x * 0.12) * 10 + Math.sin(x * 0.05) * 6); ctx.stroke();
    iGlow(W * (0.15 + 0.7 * u), H * 0.38, 40, '#ff2a2a', 0.8);
  }],
  // 49.9 - 50.4  Colby sitting alone on a blue checkered floor
  [49.9, 50.4, (t, u, T) => { iFill('#0a1418'); d4Checker('#1a6a8a', '#0a2a3a', H * 0.25, T, t * 2); iFig('COLBY', W * 0.5, H * 0.92, 2.6, 1, D4P.sit, { noScythe: true }); iVignette(0.6); }],
  // 50.4 - 51.4  LANCE flat on his back on a red checkered floor, red shards flying
  [50.4, 51.4, (t, u, T) => {
    iFill('#1a0404'); d4Checker('#c01818', '#1a0404', H * 0.1, T, t * 3, -0.15);
    iFig('LANCE', W * 0.5, H * 0.92, 2.8, -1, { ...IP.stand, armA: [0.15, -0.1], armB: [-0.15, -0.1] }, { still: true }); iAura(W * 0.5, H * 0.92, 2.8, '#2a8aff', T, 0.5);
    for (let i = 0; i < 12; i++) { const ph = (ih(i, 601) + t * 1.5) % 1, x = ih(i, 602) * W, y = H - ph * H * 1.2; ctx.save(); ctx.translate(x, y); ctx.rotate(i); ctx.fillStyle = '#ff6a6a'; ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(6, 0); ctx.lineTo(0, 20); ctx.lineTo(-6, 0); ctx.fill(); ctx.restore(); iGlow(x, y, 20, '#ff2a2a', 0.6); }
  }],
  // 51.4 - 53.2  THE GOD in flight - between broken towers, past the full moon, black feathers falling
  [51.4, 53.2, (t, u, T) => {
    iGrad([[0, '#2a3a6a'], [1, '#6a7aa0']]); d4Moon(W * 0.62, H * 0.22, 90);
    ctx.save(); ctx.translate(W / 2, H); ctx.rotate(0.12); ctx.translate(-W / 2, -H); d4City(T, { tall: 460, cols: ['#4a5470', '#2a3048', '#0a0e1a'], pan: t * 120, night: true, lit: 0.25, sky: [60, 80, 140] }); ctx.restore();
    const x = lerp(W * 0.15, W * 0.75, iEase.io(u)), y = H * 0.78 - Math.sin(u * Math.PI) * 120;
    { const cy = y - 55 * 3.2, tilt = 0.95 + 0.06 * Math.sin(T * 2.2);   // GLIDING: the whole body tipped forward into the flight (eyes and all), legs trailing straight behind, one arm leading
      ctx.save(); ctx.translate(x, cy); ctx.rotate(tilt); ctx.translate(-x, -cy);
      d4God(x, y, 3.2, 1, { ...IP.stand, lean: 0, bob: 0, legA: [-0.12, 0.08], legB: [-0.32, 0.22], armA: [2.9 + 0.05 * Math.sin(T * 3), 0], armB: [-0.35, -0.15] }, T, { spread: 0.6 + 0.4 * Math.sin(T * 6) });
      ctx.restore(); }
    d4Feathers(T, 18, 611);
  }],
  // 53.2 - 54.5  Colby's face in shadow - the eyes catch fire, red
  [53.2, 54.5, (t, u, T) => {
    const k = iseg(t, 0.4, 0.9); iGrad([[0, k > 0.5 ? '#c8b080' : '#2a241a'], [1, k > 0.5 ? '#6a5a3a' : '#0a0806']]);
    const hd = iCloseUp('COLBY', 9.5, 1, IP.stand, W * 0.5, H * 0.46, { noScythe: true });
    d4Grade('#000000', 0.55 * (1 - k * 0.6), 'source-over'); iEyes(hd, 1, '#ff2a1a', k, 1.0);
    d4Grain(T);
  }],
  // 54.5 - 55.4  falling through mist
  [54.5, 55.4, (t, u, T) => {
    iGrad([[0, '#c8d0c0'], [1, '#6a7468']]); for (let i = 0; i < 8; i++) { ctx.fillStyle = 'rgba(230,240,230,0.35)'; ctx.beginPath(); ctx.ellipse(ih(i, 621) * W, (ih(i, 622) * H - t * 600) % H + H * 0.2, 400, 140, 0, 0, Math.PI * 2); ctx.fill(); }
    iFig('COLBY', W * 0.5, H * 0.7 + u * 120, 3.4, 1, { ...IP.stand, armA: [2.6, 0.1], armB: [-2.6, -0.1], legA: [0.2, 0.3], legB: [-0.15, 0.2] }, { noScythe: true });
  }],
  // 55.4 - 60.3  THE ENDLESS CORRIDOR - Lance far down it, rushing in... then LANCE and COLBY fight it out between the walls
  //  (the walls keep rushing past forever, the camera tilting as the strings trade)
  [55.4, 60.3, (t, u, T) => {
    const tilt = t > 1.2 ? -0.1 * Math.sin((t - 1.2) * 1.3) : 0; d4Corridor(T, t * (t < 1.2 ? 0.35 : 0.8), tilt);
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(tilt); ctx.translate(-W / 2, -H / 2);
    if (t < 1.2) { const s = lerp(0.35, 1.6, iEase.in(iseg(t, 0, 1.2))); iFig('LANCE', W * 0.5, H * 0.42 + 90 * s, s, -1, { ...IP.stand, lean: 0.4, armA: [-0.9, -0.3], armB: [0.9, -0.3], legA: [0.9, 0.6], legB: [-0.7, 0.3] }, { still: true }); }   // charging down the corridor at us
    else {
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(W * 0.5, H * 0.93, 360, 26, 0, 0, Math.PI * 2); ctx.fill();   // their shadow on the floor
      c7Duel({ ch: 'COLBY' }, { ch: 'LANCE' }, W * 0.5, H * 0.93, 2.5, T, 56.6, [[1, K7.LANCE[0]], [0, K7.REAP1], [1, K7.LANCE[1]]], { gap: 120 });
    }
    ctx.restore(); iFlash('#ffffff', 0.8 * (1 - iseg(t, 1.2, 1.35)) * (t >= 1.2 ? 1 : 0)); d4Grade('#6a6040', 0.25); d4Grain(T);
  }],
  // 60.3 - 60.8  LANCE's eye, huge, blue
  [60.3, 60.8, (t, u, T) => { iFill('#d8e0e8'); d4Eye(W / 2, H / 2, 260, '#1a4ac8', T); }],
  // 60.8 - 63.8  HAILIE on the bridge in the rain - then close, lost in thought
  [60.8, 63.8, (t, u, T) => {
    iGrad([[0, '#4a6a7a'], [1, '#0a1a24']]); iGlow(W * 0.3, H * 0.1, 300, '#c8e0f0', 0.5, false);
    if (t < 1.6) {
      ctx.fillStyle = '#1a2a34'; ctx.fillRect(W * 0.18, -OY, 14, H + OY); ctx.strokeStyle = '#2a3a44'; ctx.lineWidth = 8; for (let i = 0; i < 10; i++) { ctx.beginPath(); ctx.moveTo(W * 0.7 + i * 30, H * 0.3 - i * 20); ctx.lineTo(W * 0.7 + i * 30, H + OY); ctx.stroke(); }
      iFig('HAILIE', W * 0.42, H * 0.9, 2.0, 1, IP.stand);
    } else iCloseUp('HAILIE', 6.4, 1, IP.stand, W * 0.5, H * 0.42);
    d4Rain(T); d4Grade('#3a6a8a', 0.35); d4Grain(T);
  }],
  // 63.8 - 66.3  COLBY at the railing, backlit, the rain coming down
  [63.8, 66.3, (t, u, T) => {
    iGrad([[0, '#c8e0f0'], [0.4, '#4a7a9a'], [1, '#0a1a24']]); iGlow(W * 0.15, H * 0.2, 400, '#ffffff', 0.6, false);
    ctx.fillStyle = '#1a2a34'; ctx.fillRect(-OX, H * 0.78, SW, 10); for (let x = -OX; x < W + OX; x += 34) ctx.fillRect(x, H * 0.78, 6, H * 0.22);
    iFig('COLBY', W * 0.36, H * 0.98, 2.8, -1, IP.stand, { noScythe: true, tint: '#0e1a22' });
    d4Rain(T, 120); d4Grain(T);
  }],
  // 66.3 - 67.9  a hand reaches up into the rain
  [66.3, 67.9, (t, u, T) => {
    iGrad([[0, '#2a4a5a'], [1, '#0a1218']]);
    const k = iEase.out(iseg(t, 0, 0.8)), pz = { ...IP.stand, armA: [lerp(0.4, 2.75, k), -0.05], armB: [-0.3, -0.1] };
    iCloseUp('COLBY', 6, 1, pz, W * 0.4, H * 0.82, { noScythe: true });
    d4Rain(T, 140, 0.6); d4Grain(T);
  }],
  // 67.9 - 69.8  Colby, close - eyes lost in shadow, the smile
  [67.9, 69.8, (t, u, T) => {
    iGrad([[0, '#c8e0f0'], [1, '#2a4a5a']]); iGlow(W * 0.2, H * 0.1, 400, '#ffffff', 0.5, false);
    const hd = iCloseUp('COLBY', 8, 1, IP.stand, W * 0.5 + u * 20, H * 0.42, { noScythe: true });
    { const g = ctx.createLinearGradient(0, hd.y - hd.r, 0, hd.y + hd.r * 0.1); g.addColorStop(0, 'rgba(0,0,0,0.7)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(hd.x, hd.y, hd.r * 1.05, Math.PI, 0); ctx.fill(); }
    iEyes(hd, 1, '#ff2a1a', iseg(t, 1.2, 1.6), 1.2); d4Rain(T, 60, 0.3);
  }],
  // 69.8 - 75.0  THE ASCENSION - a GIANT Colbalias rises behind, facing us, arms spread; Colby in front, arms thrown open - the god of the new world
  [69.8, 75.0, (t, u, T) => {
    iGrad([[0, '#fff0d8'], [1, '#c87a3a']]);
    const k = iEase.out(iseg(t, 0.3, 3.0));
    for (let i = 0; i < 16; i++) { const an = -Math.PI / 2 + (i - 7.5) * 0.2, l = 900; ctx.fillStyle = `rgba(255,${120 + i * 6},40,${0.25 * k})`; ctx.beginPath(); ctx.moveTo(W / 2, H * 0.5); ctx.lineTo(W / 2 + Math.cos(an - 0.05) * l, H * 0.5 + Math.sin(an - 0.05) * l); ctx.lineTo(W / 2 + Math.cos(an + 0.05) * l, H * 0.5 + Math.sin(an + 0.05) * l); ctx.fill(); }
    // the GIANT - Colbalias straight on, arms open, rising up behind him
    const gr = 58, ghy = H * 0.17 + (1 - k) * 300;
    iGlow(W / 2, ghy + gr * 4, gr * 7, '#b0001a', 0.45 * k, false);
    ctx.save(); ctx.globalAlpha = 0.2 + 0.8 * k; d4GiantFront(W / 2, ghy, gr, T, k); ctx.restore();
    iMotes(40, '#ffb04a', 0.8 * k, T, 631, 0, -160, 4);
    // Colby, normal size, arms flung open low and wide, chin up
    const cp = iLerpPose(IP.stand, { ...IP.stand, lean: -0.12, armA: [1.25, -0.15], armB: [-1.25, 0.15], legA: [0.3, 0.05], legB: [-0.3, 0.05] }, k);
    iAura(W / 2, H * 0.97, 2.5, '#ff3b3b', T, 0.4 * k, { tall: 1.1 });
    iFig('COLBY', W / 2, H * 0.97, 2.5, 1, cp, { noScythe: true, glow: '#ffd08a', blur: 24 });
    iEyes(iHead('COLBY', W / 2, H * 0.97, 2.5, 1, cp), 1, '#ff2a1a', k, 0.9);
    iFlash('#ffffff', 1 - iseg(t, 0, 1.0)); iFlash('#ffffff', iseg(t, 4.6, 5.2));
  }],
  // 75.0 - 75.4  white
  [75.0, 75.4, (t, u, T) => iFill('#ffffff')],
  // 75.4 - 79.5  the APPLE on the desk, bitten, a shaft of light... it fades, and the NOTEBOOK is lying there instead
  [75.4, 79.5, (t, u, T) => {
    iGrad([[0, '#3a4038'], [1, '#1a201c']]);
    ctx.fillStyle = '#2a302a'; ctx.fillRect(W * 0.1, H * 0.05, W * 0.8, H * 0.22); ctx.fillStyle = '#4a524a'; for (let i = 0; i < 40; i++) ctx.fillRect(W * 0.13 + (i % 20) * 46, H * 0.08 + Math.floor(i / 20) * 34, 38, 26);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,250,230,0.12)'; ctx.beginPath(); ctx.moveTo(W * 0.75, -OY); ctx.lineTo(W * 0.95, -OY); ctx.lineTo(W * 0.5, H + OY); ctx.lineTo(W * 0.15, H + OY); ctx.fill(); ctx.restore();
    iGlow(W * 0.45, H * 0.72, 220, '#fff8e0', 0.4, false);
    const sw = iseg(t, 1.6, 2.4);
    d4Apple(W * 0.45, H * 0.58, 70, 1, 0, 1 - sw);
    if (sw > 0) d4Notebook(W * 0.5, H * 0.62, 1.1, sw);
    iFlash('#ffffff', 1 - iseg(t, 0, 0.5)); iFlash('#000000', iseg(t, 3.6, 4.1));
  }],
];
const I4_SHAKE = [[2.0, 0.4, 6], [10.9, 0.3, 8], [11.7, 0.4, 10], [29.7, 0.5, 8], [36.1, 0.25, 6], [41.2, 0.25, 7], [47.3, 0.25, 7], [56.6, 0.3, 9], [48.4, 0.3, 10], [49.0, 0.4, 12], [69.8, 0.6, 8]];
INTROS.push({ id: 'theworld', src: I4.src, len: I4.len, scenes: I4_SCENES, shake: I4_SHAKE });
