// =====================================================================
//  INTRO 2 - "HEAD-CHA-LA": our homage to the Dragon Ball Z: Kakarot opening cinematic (its song,
//  sounds/battle/intro-cha-la.mp3, cut from the 4.5 s mark of the video). Same idea as intro 1 (20-intro.js): every
//  shot is DRAWN LIVE on the song's clock with the real fighters - shot for shot with the original's cuts, our cast in
//  every role. One of the intros is picked at random every time the game starts (see INTROS in 20-intro.js).
//    0.0  the ULT BALL glows up out of a red field           49.9  the fights: Lance vs Hunter, beams, power-ups
//    3.7  DOODLE BROTHERS over the ocean - LEGENDS          59.0  COLBALIAS, giant, before the full moon
//    12.8 the dive down over the world                       64.0  the golden forms - everyone goes all out
//    16.6 the ball in Lance's hand / Lance + Hailie          76.0  the rush: clash after clash -> Colbalias's red sun
//    23.3 a giant fish / the campfire / the feast            87.4  Lance over the canyons - and the big blue blast
//    27.9 the cast, one beat each                            97.4  three lights fall... THE TEAM on the red sky
//    35.8 the ice / the forest / the island / the city      104.4 the ball, one panel of ink - and everyone GOLD
// =====================================================================
const I2 = { src: 'sounds/battle/intro-cha-la.mp3', len: 107.25 };
const I2C = { red: '#c62a1e', red2: '#8e140e', sky: ['#1c62d8', '#5ea4f2', '#d6ecff'], gold: '#ffd23f' };

// ---------------- the kit ----------------
// a DRAGON BALL - glowing, slowly turning (n stars)
function i2Ball(x, y, r, a = 1, spin = 0, glow = 1, n = 4) {
  if (a <= 0) return;
  iGlow(x, y, r * 2.4, '#ff9a1a', 0.45 * a * glow, false);
  iDball(x, y, r, n, spin, a);
}
function i2Sky(cols = I2C.sky) { iGrad([[0, cols[0]], [0.55, cols[1]], [1, cols[2]]]); }
// the sea below a horizon at hz (glints drifting)
function i2Ocean(hz, t, deep = '#0f4fae', near = '#2a8ad8') {
  const R = iFull(); const g = ctx.createLinearGradient(0, hz, 0, H + OY); g.addColorStop(0, '#8cc6f2'); g.addColorStop(0.08, near); g.addColorStop(1, deep);
  ctx.fillStyle = g; ctx.fillRect(R.x, hz, R.w, H + OY - hz);
  ctx.save(); ctx.globalAlpha = 0.5; ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 46; i++) { const d = ih(i, 91), y = hz + 4 + d * d * (H + OY - hz), w = 8 + d * 70; const x = ((ih(i, 92) * (R.w + 200) + t * (20 + d * 90)) % (R.w + 200)) + R.x - 100; ctx.fillRect(x, y, w, 1 + d * 2.5); }
  ctx.restore();
}
// the WORLD FROM ABOVE: fields, sea, a river, the rock pillars - (cx, cy) the spot under the camera, rot, zoom
function i2Aerial(cx, cy, rot, zoom, T, seed = 5) {
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(rot); ctx.scale(zoom, zoom); ctx.translate(-cx, -cy);
  ctx.fillStyle = '#5fae3e'; ctx.fillRect(-4000, -4000, 8000, 8000);
  ctx.fillStyle = '#7cc24e'; for (let i = 0; i < 40; i++) { ctx.beginPath(); ctx.ellipse((ih(i, seed) - 0.5) * 5000, (ih(i, seed + 1) - 0.5) * 5000, 200 + ih(i, seed + 2) * 400, 120 + ih(i, seed + 3) * 260, ih(i, seed + 4) * 3, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#d8b67a'; for (let i = 0; i < 26; i++) { ctx.beginPath(); ctx.ellipse((ih(i, seed + 5) - 0.5) * 5000, (ih(i, seed + 6) - 0.5) * 5000, 140 + ih(i, seed + 7) * 220, 80 + ih(i, seed + 8) * 140, ih(i, seed + 9) * 3, 0, Math.PI * 2); ctx.fill(); }
  // the sea - everything off to the west
  const g = ctx.createLinearGradient(-2600, 0, -900, 0); g.addColorStop(0, '#0f4fae'); g.addColorStop(0.8, '#2a8ad8'); g.addColorStop(1, '#8fd8f0');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-4000, -4000); ctx.lineTo(-1000, -4000);
  for (let y = -4000; y <= 4000; y += 200) ctx.lineTo(-1000 + Math.sin(y * 0.002) * 260 + ih(y, seed) * 80, y); ctx.lineTo(-4000, 4000); ctx.fill();
  // a river
  ctx.strokeStyle = '#3d9ae0'; ctx.lineWidth = 40; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-1000, 300);
  for (let x = -1000; x <= 3000; x += 150) ctx.lineTo(x, 300 + Math.sin(x * 0.003) * 400); ctx.stroke();
  // the ROCK PILLARS from above - shadow, sides, the green tops
  for (let i = 0; i < 60; i++) {
    const x = (ih(i, seed + 20) - 0.4) * 4600, y = (ih(i, seed + 21) - 0.5) * 4600, r = 40 + ih(i, seed + 22) * 90; if (x < -900) continue;
    ctx.fillStyle = 'rgba(30,50,20,0.35)'; ctx.beginPath(); ctx.ellipse(x + r * 0.9, y + r * 0.7, r * 1.1, r * 0.9, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b07a44'; ctx.beginPath(); ctx.ellipse(x + r * 0.25, y + r * 0.2, r, r * 0.85, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e2b77c'; ctx.beginPath(); ctx.ellipse(x, y, r * 0.95, r * 0.8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6fae3a'; ctx.beginPath(); ctx.ellipse(x - r * 0.05, y - r * 0.05, r * 0.7, r * 0.58, 0, 0, Math.PI * 2); ctx.fill();
  }
  // TREES - clumped into forests: each one a lumpy canopy (several lobes), a cast shadow, a darker underside, a sunlit top
  i2Trees(seed);
  ctx.restore();
}
// the aerial FORESTS: ~18 clumps of trees, every tree drawn in layers (shadow > dark lobes > mid canopy > highlight)
const I2_TREE_COLS = [['#1f5a22', '#2f7f2c', '#5fb048'], ['#235f1e', '#3a8a2a', '#76c050'], ['#1a4f2a', '#2c7440', '#5aa86a'], ['#2e5a18', '#4a8a24', '#8cc448']];
function i2Trees(seed) {
  const trees = [];
  for (let c = 0; c < 18; c++) { const cx = (ih(c, seed + 40) - 0.3) * 4400, cy = (ih(c, seed + 41) - 0.5) * 4400, n = 10 + Math.floor(ih(c, seed + 42) * 14), spread = 120 + ih(c, seed + 43) * 220;
    if (cx < -800) continue;
    for (let i = 0; i < n; i++) { const an = ih(c * 50 + i, seed + 44) * 6.283, d = Math.sqrt(ih(c * 50 + i, seed + 45)) * spread;
      trees.push({ x: cx + Math.cos(an) * d, y: cy + Math.sin(an) * d * 0.8, r: 16 + ih(c * 50 + i, seed + 46) * 18, col: I2_TREE_COLS[(c + i % 2) % I2_TREE_COLS.length], k: c * 50 + i }); } }
  for (let i = 0; i < 50; i++) { const x = (ih(i, seed + 30) - 0.3) * 4600, y = (ih(i, seed + 31) - 0.5) * 4600; if (x > -800) trees.push({ x, y, r: 14 + ih(i, seed + 32) * 14, col: I2_TREE_COLS[i % 4], k: 900 + i }); }   // (a few loners in the fields)
  trees.sort((p, q) => p.y - q.y);
  ctx.fillStyle = 'rgba(20,45,15,0.38)'; for (const t of trees) { ctx.beginPath(); ctx.ellipse(t.x + t.r * 0.7, t.y + t.r * 0.55, t.r * 1.15, t.r * 0.8, 0.5, 0, Math.PI * 2); ctx.fill(); }   // (the shadows first, all together)
  for (const t of trees) { const lobes = 4 + (t.k % 3);
    ctx.fillStyle = t.col[0]; ctx.beginPath(); for (let j = 0; j < lobes; j++) { const a = j / lobes * 6.283 + t.k; ctx.moveTo(t.x + Math.cos(a) * t.r * 0.45 + t.r * 0.6, t.y + Math.sin(a) * t.r * 0.45); ctx.arc(t.x + Math.cos(a) * t.r * 0.45, t.y + Math.sin(a) * t.r * 0.45, t.r * 0.6, 0, 6.283); } ctx.fill();   // the dark, lumpy mass
    ctx.fillStyle = t.col[1]; ctx.beginPath(); for (let j = 0; j < lobes; j++) { const a = j / lobes * 6.283 + t.k + 0.4, px = t.x - t.r * 0.12 + Math.cos(a) * t.r * 0.32, py = t.y - t.r * 0.12 + Math.sin(a) * t.r * 0.32; ctx.moveTo(px + t.r * 0.48, py); ctx.arc(px, py, t.r * 0.48, 0, 6.283); } ctx.fill();   // the canopy
    ctx.fillStyle = t.col[2]; ctx.beginPath(); ctx.arc(t.x - t.r * 0.3, t.y - t.r * 0.3, t.r * 0.26, 0, 6.283); ctx.arc(t.x - t.r * 0.05, t.y - t.r * 0.42, t.r * 0.16, 0, 6.283); ctx.fill();   // the sunlit top
  }
}
// CLOUDS whipping past the camera (a dive)
function i2CloudRush(t, a = 1, seed = 7, speed = 1) {
  ctx.save();
  for (let i = 0; i < 9; i++) {
    const ph = (t * 0.9 * speed + ih(i, seed)) % 1, s = 0.4 + ph * 3.2, x = W / 2 + (ih(i, seed + 1) - 0.5) * 1400 * s, y = H / 2 + (ih(i, seed + 2) - 0.5) * 900 * s;
    ctx.globalAlpha = a * Math.sin(ph * Math.PI) * 0.75; ctx.fillStyle = '#ffffff';
    for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(x + (k - 1.5) * 70 * s, y + Math.sin(k * 2) * 20 * s, (60 + k * 8) * s, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.restore();
}
// a STARBURST explosion (rays + core + rings) - k = 0..1 through it
function i2Burst(cx, cy, cols, T, k = 0.5, size = 1) {
  const R = (180 + 620 * iEase.out(k)) * size;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 30; i++) { const an = ih(i, 33) * 6.283 + T * 0.4, w = 0.015 + ih(i, 34) * 0.04, L = R * (1.2 + ih(i, 35) * 1.6);
    ctx.globalAlpha = 0.35 + 0.3 * ih(i, Math.floor(T * 20)); ctx.fillStyle = cols[i % cols.length];
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(an - w) * L, cy + Math.sin(an - w) * L); ctx.lineTo(cx + Math.cos(an + w) * L, cy + Math.sin(an + w) * L); ctx.fill(); }
  ctx.restore();
  iGlow(cx, cy, R, cols[0], 0.8); iGlow(cx, cy, R * 0.28, '#ffffff', 1);
  for (let i = 0; i < 2; i++) iRing(cx, cy, R * (0.5 + i * 0.35), 14 - i * 5, cols[(i + 1) % cols.length], 0.6 * (1 - k));
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 40; i++) { const an = ih(i, 37) * 6.283, d = (0.2 + ih(i, 38)) * R * (0.6 + k); ctx.globalAlpha = 0.9 * (1 - k * 0.6); ctx.fillStyle = i % 3 ? '#ffffff' : cols[1 % cols.length];
    ctx.beginPath(); ctx.arc(cx + Math.cos(an) * d, cy + Math.sin(an) * d, 2 + ih(i, 39) * 4, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
// a MOTION BLUR frame - colour bands + streaks at angle ang (the camera whipping past something)
function i2Blur(cols, ang, T, seed = 1) {
  const R = iFull(); ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(ang);
  for (let i = 0; i < 9; i++) { ctx.fillStyle = cols[i % cols.length]; ctx.globalAlpha = 0.9; const y = -900 + i * 220 + ((T * 900 + ih(i, seed) * 200) % 220); ctx.fillRect(-1600, y, 3200, 240); }
  ctx.restore(); iStreaks(ang, 40, '#ffffff', 0.45, T, seed, 700, 6);
}
// a CLOSE-UP shot: bg, speed lines, the face (+ aura, glowing eyes) - the cast's "one beat each"
function i2Close(ch, T, o = {}) {
  if (o.bg) iGrad(o.bg.map((c, i) => [i / (o.bg.length - 1), c]), 0, 0, o.bgx || 0, o.bgx ? 0 : H);
  if (o.lines) iSpeedLines(o.lx ?? W / 2, o.ly ?? H / 2, o.ln || 50, o.lines, o.la ?? 0.4, o.lr || 280, T, o.seed || 1);
  const s = o.s || 6, face = o.face || 1, pz = o.pz || { ...IP.ready, lean: 0.05, armA: [0.4, -0.5], armB: [0.2, -0.4] };
  const hx = o.hx ?? W / 2, hy = o.hy ?? H * 0.45;
  if (o.aura) { const h0 = iHead(ch, 0, 0, s, face, pz); iAura(hx - h0.x, hy - h0.y, s, o.aura, T, o.auraA ?? 0.6, { tall: 1.1, bolts: o.bolts || 0, sparks: 10 }); }
  const hd = iCloseUp(ch, s, face, pz, hx, hy, { lf: o.lf, tf: o.tf, hForm: o.hForm, glow: o.glow, tint: o.tint, max: o.max });
  if (o.eyes) iEyes(hd, face, o.eyes, 1, o.eyeS || 1.1);
  return hd;
}
// a rocky CANYON seen from the side - the mesas, the grass, the far mountains (pan = how far we've moved)
function i2Canyon(pan, horizon = H * 0.62, warm = false, farPan = pan) {   // (farPan: where the far range sits - fixed while flying past)
  i2Sky(warm ? ['#3a7ad8', '#9cc8f0', '#f4e2c0'] : ['#2a72e0', '#86c0f6', '#e6f4ff']);
  ctx.fillStyle = '#8aa6c8'; ctx.beginPath(); ctx.moveTo(-OX, horizon); for (let x = -OX; x <= W + OX; x += 40) ctx.lineTo(x, horizon - 60 - 50 * Math.abs(Math.sin((x + farPan * 0.2) * 0.004)) - 20 * ih(Math.floor((x + farPan * 0.2) / 40), 3)); ctx.lineTo(W + OX, horizon); ctx.fill();
  ctx.fillStyle = '#6fae3a'; ctx.fillRect(-OX, horizon, SW, H + OY - horizon);
  ctx.fillStyle = '#8cc24e'; for (let i = 0; i < 12; i++) { const x = ((ih(i, 61) * 2400 - pan) % 2400 + 2400) % 2400 - 400; ctx.beginPath(); ctx.ellipse(x, horizon + 40 + ih(i, 62) * 200, 200, 30, 0, 0, Math.PI * 2); ctx.fill(); }
  for (let i = 0; i < 8; i++) { const d = ih(i, 63), x = ((ih(i, 64) * 2600 - pan * (0.4 + d)) % 2600 + 2600) % 2600 - 500;
    iMesa(x, horizon + 20 + d * 120, 120 + d * 160, 160 + d * 300, '#e2b77c', '#a8743f', '#6fae3a', 60 + i); }
}
// THE JAGGED BLACK HILLS along the bottom (the red-sky lineup)
function i2Jag(y, T) {
  ctx.fillStyle = '#120404'; ctx.beginPath(); ctx.moveTo(-OX, H + OY);
  for (let x = -OX, i = 0; x <= W + OX; x += 26, i++) ctx.lineTo(x, y - (ih(i, 98) < 0.25 ? 70 + ih(i, 99) * 90 : 10 + ih(i, 97) * 40) * (0.7 + 0.3 * Math.sin(i * 0.7)));
  ctx.lineTo(W + OX, H + OY); ctx.fill();
  ctx.fillStyle = '#1a0606'; for (let i = 0; i < 60; i++) { const ph = (T * 0.06 + ih(i, 96)) % 1; ctx.fillRect(ih(i, 95) * W, y - 40 - ih(i, 94) * 160 - ph * 40, 3 + ih(i, 93) * 5, 3 + ih(i, 92) * 5); }   // (bits of rock hanging in the air)
}
// a GIANT FISH (leaping)
function i2Fish(x, y, s, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.fillStyle = '#3a5a8a'; ctx.beginPath(); ctx.moveTo(-190, 0); ctx.lineTo(-260, -70); ctx.lineTo(-245, 0); ctx.lineTo(-260, 70); ctx.closePath(); ctx.fill();   // (the tail)
  const g = ctx.createLinearGradient(0, -70, 0, 70); g.addColorStop(0, '#4a6fa8'); g.addColorStop(0.55, '#9fc2e8'); g.addColorStop(1, '#f2f6ff');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 210, 72, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#1b2a44'; ctx.lineWidth = 6; ctx.stroke();
  ctx.fillStyle = '#3a5a8a'; ctx.beginPath(); ctx.moveTo(-40, -66); ctx.quadraticCurveTo(10, -130, 70, -62); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(140, -18, 16, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(144, -18, 8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#1b2a44'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(180, 20); ctx.quadraticCurveTo(195, 30, 205, 18); ctx.stroke();
  ctx.restore();
}
// a heap of FOOD (drumsticks, buns) at (x, y)
function i2Feast(x, y, s, T) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#e8e2d6'; ctx.beginPath(); ctx.ellipse(0, 40, 420, 70, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#b8a890'; ctx.lineWidth = 6; ctx.stroke();
  for (let i = 0; i < 22; i++) {
    const px = (ih(i, 71) - 0.5) * 640, py = 20 - ih(i, 72) * 150 + Math.abs(px) * 0.18, rot = (ih(i, 73) - 0.5) * 2;
    ctx.save(); ctx.translate(px, py); ctx.rotate(rot);
    if (i % 3) { ctx.fillStyle = '#f4f0e6'; ctx.fillRect(30, -7, 40, 14); ctx.beginPath(); ctx.arc(72, -9, 9, 0, 6.3); ctx.arc(72, 9, 9, 0, 6.3); ctx.fill();   // a DRUMSTICK
      const g = ctx.createRadialGradient(-6, -10, 4, 0, 0, 52); g.addColorStop(0, '#f0a050'); g.addColorStop(1, '#8a3a12'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 50, 34, 0, 0, Math.PI * 2); ctx.fill(); }
    else { ctx.fillStyle = '#f2c46a'; ctx.beginPath(); ctx.ellipse(0, 0, 40, 26, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#7a3a12'; ctx.fillRect(-40, 0, 80, 8); ctx.fillStyle = '#f2c46a'; ctx.fillRect(-40, 8, 80, 10); }
    ctx.restore();
  }
  ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,255,255,0.4)'; for (let i = 0; i < 6; i++) { const ph = (T * 0.5 + i / 6) % 1; ctx.globalAlpha = 0.3 * Math.sin(ph * Math.PI); ctx.beginPath(); ctx.ellipse((i - 2.5) * 90 + Math.sin(T + i) * 20, -150 - ph * 160, 18, 40, 0, 0, Math.PI * 2); ctx.fill(); }   // (steam)
  ctx.restore();
}
// the FUTURE CITY: domes, towers with rings on top, a monorail curving through
function i2City(pan, T) {
  i2Sky(['#2a6ae0', '#8ec4f6', '#eaf6ff']);
  ctx.fillStyle = '#9fb8d6'; for (let i = 0; i < 20; i++) { const x = ((ih(i, 81) * 2400 - pan * 0.3) % 2400 + 2400) % 2400 - 400, h = 80 + ih(i, 82) * 160; ctx.fillRect(x, H * 0.62 - h, 50 + ih(i, 83) * 60, h); }
  ctx.fillStyle = '#5fae3e'; ctx.fillRect(-OX, H * 0.62, SW, H);
  ctx.fillStyle = '#b8c4cc'; ctx.fillRect(-OX, H * 0.7, SW, 40); ctx.fillRect(-OX, H * 0.86, SW, 30);
  for (let i = 0; i < 10; i++) { const x = ((ih(i, 84) * 2600 - pan) % 2600 + 2600) % 2600 - 500, d = ih(i, 85), y = H * (0.68 + d * 0.22), r = 70 + d * 120;   // DOMES
    const g = ctx.createLinearGradient(x - r, y - r, x + r, y); g.addColorStop(0, '#ffffff'); g.addColorStop(1, i % 3 ? '#d8dde6' : '#ffe08a');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.8, 0, Math.PI, 0); ctx.fill(); ctx.strokeStyle = '#8a96a8'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#5ab4ff'; for (let k = 0; k < 4; k++) ctx.fillRect(x - r * 0.6 + k * r * 0.35, y - r * 0.25, r * 0.18, r * 0.12); }
  for (let i = 0; i < 3; i++) { const x = ((ih(i, 86) * 2600 + 700 - pan * 0.8) % 2600 + 2600) % 2600 - 500, y = H * 0.74, h = 330 + i * 60;   // TOWERS, rings on top
    ctx.fillStyle = '#e8eef6'; ctx.fillRect(x - 10, y - h, 20, h); ctx.strokeStyle = '#8a96a8'; ctx.lineWidth = 2; ctx.strokeRect(x - 10, y - h, 20, h);
    for (let k = 0; k < 3; k++) { const yy = y - h + k * 60; ctx.fillStyle = k === 1 ? '#7ac0ff' : '#ffffff'; ctx.beginPath(); ctx.ellipse(x, yy, 46 - k * 6, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); } }
  ctx.strokeStyle = '#c8d0dc'; ctx.lineWidth = 26; ctx.beginPath(); ctx.moveTo(-OX, H * 0.4);   // the MONORAIL
  for (let x = -OX; x <= W + OX; x += 30) ctx.lineTo(x, H * 0.4 + Math.sin((x + pan) * 0.003) * 80 + (x / W) * 60); ctx.stroke();
  ctx.strokeStyle = '#8a96a8'; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = '#2f8a3a'; for (let i = 0; i < 18; i++) { const x = ((ih(i, 87) * 2600 - pan * 1.2) % 2600 + 2600) % 2600 - 500; ctx.beginPath(); ctx.arc(x, H * 0.92 - ih(i, 88) * 30, 26 + ih(i, 89) * 20, 0, Math.PI * 2); ctx.fill(); }
}
// THE ICE: flying low over a frozen sea toward the mountains - shards rushing past, cracks racing at us, the wind
function i2Mtns(seed, base, hgt, col, shade, snow, n, zoom) {
  const pts = []; for (let i = 0; i <= n; i++) { const x = -OX - 100 + (SW + 200) * i / n, peak = i % 2 ? 0.25 + ih(i, seed) * 0.3 : 0.65 + ih(i, seed + 1) * 0.35; pts.push([x, base - hgt * peak]); }
  const sc = (p) => [W / 2 + (p[0] - W / 2) * zoom, base + (p[1] - base) * zoom];
  const P = pts.map(sc);
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-OX - 200, base + 4); P.forEach(p => ctx.lineTo(p[0], p[1])); ctx.lineTo(W + OX + 200, base + 4); ctx.fill();
  for (let i = 1; i < P.length - 1; i++) if (P[i][1] < P[i - 1][1] && P[i][1] < P[i + 1][1]) {   // each peak: a shaded side + a SNOW CAP
    const [x, y] = P[i], [lx, ly] = P[i - 1], [rx, ry] = P[i + 1];
    ctx.fillStyle = shade; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(rx, ry); ctx.lineTo(lerp(x, rx, 0.3), base); ctx.closePath(); ctx.fill();
    const c = 0.34; ctx.fillStyle = snow; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(lerp(x, rx, c), lerp(y, ry, c));
    ctx.lineTo(lerp(x, rx, c * 0.55), lerp(y, ry, c) - 6); ctx.lineTo(lerp(x, (lx + rx) / 2, c * 0.4), lerp(y, ry, c * 0.8) + 8); ctx.lineTo(lerp(x, lx, c * 0.6), lerp(y, ly, c) - 4); ctx.lineTo(lerp(x, lx, c), lerp(y, ly, c)); ctx.closePath(); ctx.fill();
  }
}
function i2Shard(x, y, sz, seed, lean) {                         // one jagged ICE SHARD (x, y = its base)
  const n = 5 + Math.floor(ih(seed, 1) * 3), pts = [];
  for (let k = 0; k <= n; k++) { const u = k / n, hgt = Math.sin(u * Math.PI) * (0.6 + 0.8 * ih(seed, k + 2)) * (k === Math.floor(n / 2) ? 1.7 : 1); pts.push([x + (u - 0.5) * sz * 1.4 + lean * hgt * sz * 0.4, y - hgt * sz]); }
  const g = ctx.createLinearGradient(x - sz, y - sz * 1.6, x + sz, y); g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, '#c8ecff'); g.addColorStop(1, '#5aa8e0');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - sz * 0.7, y); pts.forEach(p => ctx.lineTo(p[0], p[1])); ctx.lineTo(x + sz * 0.7, y); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#2a6aa8'; ctx.lineWidth = Math.max(1, sz * 0.04); ctx.stroke();
  const top = pts.reduce((a, p) => p[1] < a[1] ? p : a, pts[0]);   // the lit face + a glint
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.moveTo(top[0], top[1]); ctx.lineTo(x - sz * 0.15, y); ctx.lineTo(x - sz * 0.5, y); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(40,100,160,0.5)'; ctx.lineWidth = Math.max(1, sz * 0.025); ctx.beginPath(); ctx.moveTo(top[0], top[1]); ctx.lineTo(x + sz * 0.1, y); ctx.stroke();
}
function i2Ice(t, u, T) {
  const hz = H * 0.5, zoom = 1 + u * 0.1;
  iGrad([[0, '#1a2f7a'], [0.3, '#4a78c8'], [0.48, '#bcdcff'], [0.5, '#fff4e0'], [1, '#d8ecff']]);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';               // the AURORA
  for (let k = 0; k < 3; k++) { ctx.globalAlpha = 0.18; ctx.fillStyle = ['#5affc8', '#6ab8ff', '#c08aff'][k]; ctx.beginPath();
    for (let x = -OX; x <= W + OX; x += 30) ctx.lineTo(x, H * (0.1 + k * 0.05) + Math.sin(x * 0.006 + T * 0.8 + k * 2) * 30);
    for (let x = W + OX; x >= -OX; x -= 30) ctx.lineTo(x, H * (0.18 + k * 0.05) + Math.sin(x * 0.005 + T * 0.6 + k) * 40); ctx.fill(); }
  ctx.restore();
  iGlow(W * 0.66, hz - 40, 380, '#fff0c8', 0.85); iGlow(W * 0.66, hz - 40, 60, '#ffffff', 1);   // the low SUN
  i2Mtns(41, hz + 2, 230, '#8aa6d8', '#6a88c0', '#f4f9ff', 9, zoom);
  i2Mtns(47, hz + 4, 160, '#5a78b8', '#3f5c9a', '#e8f4ff', 13, 1 + u * 0.22);
  const g = ctx.createLinearGradient(0, hz, 0, H); g.addColorStop(0, '#f4fbff'); g.addColorStop(0.15, '#bfe2fa'); g.addColorStop(1, '#6ab0e8');   // the frozen sea
  ctx.fillStyle = g; ctx.fillRect(-OX, hz + 3, SW, H + OY - hz);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35; ctx.fillStyle = '#fff6d8';   // the sun's path across the ice
  ctx.beginPath(); ctx.moveTo(W * 0.64, hz); ctx.lineTo(W * 0.68, hz); ctx.lineTo(W * 0.95, H + OY); ctx.lineTo(W * 0.4, H + OY); ctx.fill(); ctx.restore();
  ctx.strokeStyle = 'rgba(40,110,180,0.45)'; ctx.lineWidth = 2;        // CRACKS racing at us out of the distance
  for (let i = 0; i < 16; i++) { const an = (ih(i, 48) - 0.5) * 2.6, ph = (T * 0.5 + ih(i, 49)) % 1; ctx.beginPath(); let x = W / 2 + Math.sin(an) * 60, y = hz + 6; ctx.moveTo(x, y);
    for (let k = 1; k <= 6; k++) { const d = Math.pow(k / 6 * (0.4 + ph), 2); x = W / 2 + Math.sin(an) * (60 + d * 1500) + (ih(i, k) - 0.5) * 40 * d; y = hz + 6 + d * (H - hz) * 1.3; ctx.lineTo(x, y); } ctx.stroke(); }
  // the SHARDS - far to near, coming at the camera
  const sh = []; for (let i = 0; i < 26; i++) { const d = (ih(i, 50) + T * 0.32) % 1; sh.push([d, i]); }
  sh.sort((a, b) => a[0] - b[0]).forEach(([d, i]) => { const p = Math.pow(d, 2.4), side = ih(i, 51) < 0.5 ? -1 : 1;
    const x = W / 2 + side * (40 + ih(i, 52) * 140 + p * (300 + ih(i, 53) * 1100)), y = hz + 4 + p * (H - hz + 160);
    ctx.save(); ctx.globalAlpha = Math.min(1, d * 6); i2Shard(x, y, 6 + p * (110 + ih(i, 54) * 160), i, side * (0.2 + ih(i, 55) * 0.5)); ctx.restore(); });
  ctx.save(); ctx.globalCompositeOperation = 'lighter';                // GLINTS
  for (let i = 0; i < 26; i++) { const tw = Math.max(0, Math.sin(T * 7 + i * 1.7)); if (tw < 0.6) continue; const x = ih(i, 56) * W, y = hz + 10 + ih(i, 57) * (H - hz), r = (tw - 0.6) * 30;
    ctx.globalAlpha = 0.9; ctx.fillStyle = '#ffffff'; ctx.fillRect(x - r, y - 1, r * 2, 2); ctx.fillRect(x - 1, y - r, 2, r * 2); }
  ctx.restore();
  for (let k = 0; k < 3; k++) { ctx.fillStyle = `rgba(240,248,255,${0.22 - k * 0.05})`; const yy = hz + 20 + k * 50; ctx.beginPath();   // drifting FOG
    for (let x = -OX; x <= W + OX; x += 40) ctx.lineTo(x, yy + Math.sin(x * 0.01 + T * (1.5 + k)) * 12); ctx.lineTo(W + OX, yy + 70); ctx.lineTo(-OX, yy + 70); ctx.fill(); }
  iStreaks(0.18, 34, '#ffffff', 0.5, T, 58, 260, 2.5);                 // the WIND - blowing snow
  iMotes(70, '#ffffff', 0.85, T, 59, -340, 80, 3); iMotes(30, '#ffffff', 0.9, T * 1.4, 60, -700, 160, 6);
}
// a HIT SPARK - k = 0..1 since it landed
function i2Hit(x, y, sz, col, k) {
  if (k < 0 || k > 1) return;
  const a = 1 - k, r = sz * (0.7 + k * 0.8);
  iGlow(x, y, sz * 1.8, col, a);
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#ffffff'; ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.beginPath();
  for (let n = 0; n < 16; n++) { const an = n * Math.PI / 8 + ih(Math.floor(x + y), 1), rr = n % 2 ? r * 0.32 : r * (0.8 + 0.4 * ih(n, Math.floor(x))); ctx.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); }
  ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  iRing(x, y, sz * (0.4 + k * 2.4), 10 * a, col, a);
  ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
  for (let n = 0; n < 8; n++) { const an = n * 0.785 + 0.3, r0 = sz * (0.6 + k * 1.5), r1 = r0 + sz * 0.9 * a; ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0); ctx.lineTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1); ctx.stroke(); }
  ctx.restore();
}
// a COMBO: their REAL moves, strung together - `per` seconds each: a wind-up, then the strike SNAPS out (a lunge, afterimages)
// returns where the hit lands (hx, hy) and how long ago (hk: 0..1, <0 = not yet)
function i2Combo(ch, x, y, s, face, moves, t, per, o = {}) {
  const i = Math.max(0, Math.floor(t / per)), k = (t - i * per) / per, mv = moves[i % moves.length], pv = moves[(i + moves.length - 1) % moves.length];
  const wind = iMovePose(ch, mv, 'wind'), strike = iMovePose(ch, mv, 'strike'), prev = i ? iMovePose(ch, pv, 'strike') : (o.start || IP.ready);
  const sk = iseg(k, 0.3, 0.42), pz = k < 0.3 ? iLerpPose(prev, wind, iEase.out(k / 0.3)) : iLerpPose(wind, strike, iEase.out(sk));
  const X = x + face * ((o.lunge ?? 22) * s * iEase.out(sk) + (o.drift || 0) * (i + iEase.out(sk)));
  const fig = { sheathed: false, ...(o.fig || {}), still: true };   // (in a FIGHT: Sevon's sword stays drawn)
  if (sk > 0 && sk < 1 && o.ghost !== false) for (let g = 1; g <= 3; g++) iFig(ch, X - face * g * 16 * s, y, s, face, iLerpPose(wind, strike, Math.max(0, iEase.out(sk) - g * 0.25)), { ...fig, alpha: 0.22 / g, glow: undefined });
  if (o.aura) iAura(X, y, s, o.aura, (o.T || 0) + i, 0.5, { sparks: 6 });
  iFig(ch, X, y, s, face, pz, fig);
  return { i, k, mv, X, hk: (k - 0.4) / 0.45, hx: X + face * (o.reach ?? 70) * s, hy: y - (o.hy ?? 72) * s };
}
// taking the hits: knocked back on each one, spinning off the last
function i2Reel(ch, x, y, s, face, hk, o = {}) {
  const kb = iEase.out(clamp(hk * 2.5, 0, 1)), back = clamp(hk, 0, 1);
  iFig(ch, x - face * (kb * 26 * s + (o.slide || 0)), y - (o.lift || 0), s, face, iLerpPose(IP.hurt, o.rest || IP.ready, clamp((hk - 0.35) / 0.65, 0, 1)), { still: true, rot: -face * 0.35 * (1 - back) + (o.rot || 0), glow: o.glow, tint: o.tint });
}
// a golden flying CLOUD (they ride it) - puffy, glowing, a wisp trailing off the back
function i2Nimbus(x, y, s, T) {
  iGlow(x, y, 200 * s, '#ffd24a', 0.35, false);
  for (let k = 0; k < 10; k++) { const ph = ((T * 1.4 + k / 10) % 1); ctx.fillStyle = `rgba(255,226,120,${0.5 * (1 - ph)})`; ctx.beginPath(); ctx.arc(x - 120 * s - ph * 420 * s, y + 6 * s + Math.sin(ph * 9 + k) * 10 * s, (34 - ph * 20) * s, 0, Math.PI * 2); ctx.fill(); }
  const puffs = [[-110, 8, 46], [-60, -6, 58], [0, -14, 66], [62, -6, 58], [112, 8, 44], [-30, 22, 50], [40, 22, 50]];
  for (const [dx, dy, r] of puffs) { const g = ctx.createRadialGradient(x + dx * s - r * 0.3 * s, y + dy * s - r * 0.4 * s, r * 0.1 * s, x + dx * s, y + dy * s, r * s);
    g.addColorStop(0, '#fff6c8'); g.addColorStop(0.6, '#ffd24a'); g.addColorStop(1, '#f0a01a'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s + Math.sin(T * 3 + dx) * 2 * s, r * s, 0, Math.PI * 2); ctx.fill(); }
}
// COLTEN, shooting - his gun up, muzzle flashing, tracers streaking off (rate = shots a second)
function i2Shoot(x, y, s, face, T, o = {}) {
  const shot = ((T * (o.rate || 8)) % 1), pz = iLerpPose(iMovePose('COLTEN', o.move || 'neutralRanged', 'strike'), iMovePose('COLTEN', o.move || 'neutralRanged', 'wind'), shot < 0.25 ? 0.25 - shot : 0);
  if (o.aura) iAura(x, y, s, o.aura, T, 0.6, { sparks: 6 });
  iFig('COLTEN', x - face * (shot < 0.2 ? 3 * s : 0), y, s, face, pz, { still: true, ...(o.fig || {}) });
  const h = iGunHand('COLTEN', x, y, s, face, pz), mx = h.x + face * 26 * s, my = h.y - 4 * s;   // (the GUN hand, not the one by his hip)
  if (shot < 0.35) { const a = 1 - shot / 0.35; iGlow(mx, my, 34 * s, '#ffe27a', a); iGlow(mx, my, 14 * s, '#ffffff', a);
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.moveTo(mx, my - 8 * s); ctx.lineTo(mx + face * 40 * s, my); ctx.lineTo(mx, my + 8 * s); ctx.fill(); ctx.restore(); }
  ctx.save(); ctx.strokeStyle = '#ffe9a0'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let k = 0; k < 4; k++) { const ph = (shot + k) / 4 * 1.0 + 0.05, d = ph * W * 1.2; ctx.globalAlpha = 0.9 * (1 - ph); ctx.beginPath(); ctx.moveTo(mx + face * d, my + (k % 2 ? -1 : 1) * ph * 20); ctx.lineTo(mx + face * (d + 70), my + (k % 2 ? -1 : 1) * ph * 20); ctx.stroke(); }
  ctx.restore();
  for (let k = 0; k < 3; k++) { const ph = (T * 3 + k / 3) % 1; ctx.fillStyle = `rgba(255,200,80,${1 - ph})`; ctx.fillRect(h.x - face * (10 + ph * 50) * s, h.y - 10 * s + ph * ph * 120 * s, 3 * s, 6 * s); }   // spent shells
  return { mx, my };
}
// LANCE vs the 5 CLONES - u 0..1 through the shot; each clone gets a fifth of it
const I2_KILLS = [['dashAttack', '#7fd8ff'], ['upGround', '#bff0ff'], ['highKick', '#7fd8ff'], ['neutralRanged', '#4ab8ff'], ['dair', '#ffffff']];
function i2CloneKills(u, T) {
  const j = Math.min(4, Math.floor(u * 5)), q = u * 5 - j, [mv, col] = I2_KILLS[j], G = H * 0.88, CX = W * 0.6, s = 2.3;
  i2Canyon(3100 + j * 340 + q * 160, H * 0.55);   // (each beat a new spot in the canyon - a cut)
  iStreaks(0, 16, '#ffffff', 0.2, T, 89 + j, 300, 3);
  const hitAt = 0.36, kq = iseg(q, hitAt, 1), hit = q >= hitAt, flashK = hit ? 1 - iseg(q, hitAt, hitAt + 0.25) : 0;
  // LANCE: dash in, wind up, strike
  const inK = iEase.out(iseg(q, 0, 0.26)), stK = iEase.out(iseg(q, 0.2, hitAt));
  let lx = lerp(-W * 0.05, W * 0.42, inK), ly = G;
  if (j === 1) ly = G - stK * 70;                                   // (he rises with the uppercut)
  if (j === 4) { lx = lerp(W * 0.3, CX - 70, inK); ly = lerp(G - 420, G, iEase.in(iseg(q, 0.05, hitAt))); }   // (dropping from above)
  if (!hit) iStreakTrail(lx, ly - 90, lx - 500, ly - 90, col, 0.7 * (1 - stK * 0.5), 40);
  const pz = iLerpPose(iMovePose('LANCE', mv, 'wind'), iMovePose('LANCE', mv, 'strike'), stK);
  // the CLONE
  let cx = CX, cy = G, rot = 0, al = 1, cpz = IP.ready;
  if (hit) { cpz = IP.hurt;
    if (j === 0) { cx = CX + iEase.out(kq) * 900; cy = G - kq * 50; rot = 0.9 * Math.min(1, kq * 4); }                              // blasted flat back
    if (j === 1) { cx = CX + kq * 140; cy = G - iEase.out(kq) * 800; rot = kq * 10; }                                                  // launched, spinning
    if (j === 2) { cx = CX + kq * 760; cy = G - Math.sin(kq * Math.PI) * 260; rot = -kq * 13; }                                        // cartwheeling away
    if (j === 3) { al = 1 - iseg(kq, 0.1, 0.6); cx = CX + kq * 40; }                                                                      // burnt away
    if (j === 4) { cy = G + 18; rot = -Math.min(1, kq * 3) * 1.45; }                                                                       // slammed FLAT
  }
  if (j === 2 && hit) for (let g = 1; g <= 3; g++) { const k2 = Math.max(0, kq - g * 0.05); iFig('COLBALIAS', CX + k2 * 760, G - Math.sin(k2 * Math.PI) * 260, s, -1, cpz, { rot: -k2 * 13, alpha: 0.25 / g, still: true }); }
  if (al > 0.02) iFig('COLBALIAS', cx, cy, s, -1, cpz, { rot, alpha: al, still: true });
  if (j === 3 && hit) {                                              // the KI BLAST: a beam from his palm... and the clone breaking into embers
    const h = iHand('LANCE', lx, ly, s, 1, pz), bw = 46 * (1 - iseg(kq, 0.4, 0.8));
    if (bw > 1) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = col; ctx.globalAlpha = 0.85; ctx.fillRect(h.x, h.y - bw / 2, W + OX - h.x, bw); ctx.fillStyle = '#ffffff'; ctx.fillRect(h.x, h.y - bw / 5, W + OX - h.x, bw / 2.5); ctx.restore(); iGlow(h.x, h.y, 90, '#ffffff', 0.9); }
    for (let k = 0; k < 40; k++) { const a = ih(k, 301) * 6.283, d = kq * (80 + ih(k, 302) * 420); ctx.fillStyle = k % 3 ? '#4ab8ff' : '#ffffff'; ctx.globalAlpha = Math.max(0, 1 - kq * 1.1); ctx.fillRect(CX + Math.cos(a) * d * 0.6 + kq * 200, G - 110 + Math.sin(a) * d * 0.7, 6, 6); }
    ctx.globalAlpha = 1;
  }
  if (j === 4 && hit) {                                              // the SLAM: a crater, cracks, a ring of dust
    ctx.fillStyle = 'rgba(70,40,20,0.55)'; ctx.beginPath(); ctx.ellipse(CX, G + 10, 150, 26, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(60,30,10,0.8)'; ctx.lineWidth = 4; for (let k = 0; k < 7; k++) { const a = (k / 7 - 0.5) * 3; ctx.beginPath(); ctx.moveTo(CX, G + 10); ctx.lineTo(CX + Math.sin(a) * 260 * Math.min(1, kq * 3), G + 10 + Math.abs(Math.cos(a)) * 30); ctx.stroke(); }
    for (let k = 0; k < 12; k++) { const d = (k % 2 ? 1 : -1) * (40 + iEase.out(kq) * (160 + ih(k, 303) * 200)); ctx.fillStyle = `rgba(230,200,150,${0.8 * (1 - kq)})`; ctx.beginPath(); ctx.arc(CX + d, G - 10 - ih(k, 304) * 50 * kq, 26 + kq * 40, 0, Math.PI * 2); ctx.fill(); }
  }
  iAura(lx, ly, s, col, T, 0.6);
  iFig('LANCE', lx, ly, s, 1, pz, { still: true });
  if (hit && j !== 3) { i2Hit(CX - 20, G - 110 - (j === 1 ? 60 : 0), 120, col, kq * 1.4); if (flashK > 0) iRing(CX - 20, G - 110, iEase.out(1 - flashK) * 320, 10, col, flashK); }
  if (flashK > 0) iFlash('#ffffff', flashK * 0.45);
}
// one TREE in the woods: a shadow, flared roots, a tapered barked trunk, two branches, and a lumpy layered canopy overhead
function i2WoodTree(x, base, w, p, i, side) {
  const top = -OY, hgt = base - top, cy = top + 20 + p * 40, R = w * 3.2 + 20;
  ctx.fillStyle = 'rgba(20,50,15,0.35)'; ctx.beginPath(); ctx.ellipse(x - side * w * 0.6, base + 2, w * 1.6, w * 0.3 + 2, 0, 0, Math.PI * 2); ctx.fill();   // its shadow
  const tg = ctx.createLinearGradient(x - w, 0, x + w, 0); tg.addColorStop(0, '#3a2410'); tg.addColorStop(0.45, '#8a5a2e'); tg.addColorStop(1, '#3e2612');
  ctx.fillStyle = tg; ctx.beginPath();                                         // the trunk: wide + rooted at the base, narrowing up into the leaves
  ctx.moveTo(x - w * 0.36, top); ctx.lineTo(x - w * 0.5, base - hgt * 0.12); ctx.quadraticCurveTo(x - w * 0.55, base - w * 0.25, x - w * 1.05, base + 2);
  ctx.lineTo(x - w * 0.3, base - w * 0.1); ctx.lineTo(x, base + 3); ctx.lineTo(x + w * 0.3, base - w * 0.1); ctx.lineTo(x + w * 1.05, base + 2);
  ctx.quadraticCurveTo(x + w * 0.55, base - w * 0.25, x + w * 0.5, base - hgt * 0.12); ctx.lineTo(x + w * 0.36, top); ctx.fill();
  if (w > 10) { ctx.strokeStyle = 'rgba(40,22,8,0.55)'; ctx.lineWidth = Math.max(1, w * 0.05);   // BARK: a few wavy grooves and a knot
    for (let k = 0; k < 3; k++) { const bx = x + (k - 1) * w * 0.22; ctx.beginPath(); for (let yy = base - w * 0.3; yy > top; yy -= 24) ctx.lineTo(bx + Math.sin(yy * 0.05 + k * 2 + i) * w * 0.05, yy); ctx.stroke(); }
    ctx.fillStyle = 'rgba(40,22,8,0.6)'; ctx.beginPath(); ctx.ellipse(x + w * 0.12, base - hgt * (0.35 + ih(i, 230) * 0.2), w * 0.09, w * 0.16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,230,170,0.18)'; ctx.lineWidth = w * 0.1; ctx.beginPath(); ctx.moveTo(x + w * 0.05, base - w * 0.4); ctx.lineTo(x + w * 0.02, top); ctx.stroke(); }   // (a lit edge)
  ctx.strokeStyle = '#4a2e14'; ctx.lineCap = 'round';                          // two BRANCHES reaching up and out to leaf clumps
  const clumps = [];
  for (const d of [-1, 1]) { const by = top + hgt * (0.3 + ih(i * 2 + d, 231) * 0.15), ex = x + d * w * (1.6 + ih(i, 232)), ey = by - hgt * 0.16;
    ctx.lineWidth = Math.max(1.5, w * 0.22); ctx.beginPath(); ctx.moveTo(x, by); ctx.quadraticCurveTo(x + d * w * 0.9, by - hgt * 0.02, ex, ey); ctx.stroke(); clumps.push([ex, ey, w * 0.9 + 6]); }
  const LEAF = ['#1d4a1e', '#2e6a28', '#4a8f34', '#7cc04e'];
  const blob = (cx, cy2, r, n, col, off) => { ctx.fillStyle = col; ctx.beginPath(); for (let j = 0; j < n; j++) { const a = j / n * 6.283 + i + off, px = cx + Math.cos(a) * r * 0.55, py = cy2 + Math.sin(a) * r * 0.4; ctx.moveTo(px + r * 0.55, py); ctx.arc(px, py, r * 0.55, 0, 6.283); } ctx.fill(); };
  for (const [cx, cy2, r] of clumps) { blob(cx, cy2, r, 5, LEAF[0], 0); blob(cx - r * 0.12, cy2 - r * 0.15, r * 0.75, 4, LEAF[2], 0.5); }   // the branch clumps
  blob(x, cy, R, 7, LEAF[0], 0);                                               // the CANOPY: dark underside...
  blob(x - R * 0.1, cy - R * 0.14, R * 0.82, 6, LEAF[1], 0.4);                  // ...the mid leaves...
  blob(x - R * 0.24, cy - R * 0.26, R * 0.48, 4, LEAF[2], 0.9);                 // ...sunlit...
  ctx.fillStyle = LEAF[3]; ctx.beginPath(); ctx.arc(x - R * 0.32, cy - R * 0.34, R * 0.14, 0, 6.283); ctx.arc(x - R * 0.12, cy - R * 0.42, R * 0.09, 0, 6.283); ctx.fill();   // ...and the brightest tips
}
// THE WOODS - flying low and fast between the trunks (like the ice), shafts of sun, leaves whipping past
function i2Woods(t, u, T) {
  const hz = H * 0.46;
  i2Sky(['#3a7ae0', '#9ccaf6', '#e6f6ff']);
  iGlow(W * 0.62, hz - 40, 300, '#fff4c8', 0.8);
  // the far TREELINE: two layers of rounded treetops - a hazy blue-green back row, a darker front row
  [['#6a9a78', 58, 26, 221, 0.9], ['#2f6230', 34, 20, 201, 1]].forEach(([col, hgt, step, sd, k]) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-OX, hz + 4);
    for (let x = -OX; x <= W + OX + step; x += step) { const r = step * (0.7 + ih(Math.floor(x / step), sd) * 0.6), y = hz - hgt * k - 40 * ih(Math.floor(x / step), sd + 1); ctx.arc(x, y + r, r, Math.PI, 0); }
    ctx.lineTo(W + OX, hz + 4); ctx.fill(); });
  const g = ctx.createLinearGradient(0, hz, 0, H); g.addColorStop(0, '#5a9a3a'); g.addColorStop(1, '#2f6a22'); ctx.fillStyle = g; ctx.fillRect(-OX, hz, SW, H + OY - hz);
  ctx.strokeStyle = 'rgba(30,70,20,0.5)'; ctx.lineWidth = 3;                                   // the ground rushing under us
  for (let i = 0; i < 14; i++) { const ph = (ih(i, 202) + T * 1.1) % 1, p = ph * ph, y = hz + p * (H - hz + 100), x = W / 2 + (ih(i, 203) - 0.5) * (200 + p * 3000); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (x - W / 2) * 0.2, y + 6 + p * 30); ctx.stroke(); }
  const tr = []; for (let i = 0; i < 30; i++) tr.push([(ih(i, 204) + T * 0.42) % 1, i]);
  tr.sort((a, b) => a[0] - b[0]).forEach(([d, i]) => {                                         // the TRUNKS - far to near, coming at us
    const p = Math.pow(d, 2.3), side = i % 2 ? 1 : -1, x = W / 2 + side * (50 + ih(i, 205) * 120 + p * (260 + ih(i, 206) * 900)), base = hz + p * (H - hz + 260), w = 4 + p * (70 + ih(i, 207) * 60);
    ctx.save(); ctx.globalAlpha = Math.min(1, d * 5);
    i2WoodTree(x, base, w, p, i, side);
    ctx.restore();
  });
  ctx.save(); ctx.globalCompositeOperation = 'lighter';                                         // SUNBEAMS slanting through
  for (let i = 0; i < 6; i++) { ctx.globalAlpha = 0.07 + 0.03 * Math.sin(T * 2 + i); ctx.fillStyle = '#fff6d8'; const x0 = W * (0.4 + i * 0.1) + Math.sin(T * 0.5 + i) * 40; ctx.beginPath(); ctx.moveTo(x0, -OY); ctx.lineTo(x0 + 60, -OY); ctx.lineTo(x0 - 180, H + OY); ctx.lineTo(x0 - 300, H + OY); ctx.fill(); }
  ctx.restore();
  for (let i = 0; i < 40; i++) { const ph = (ih(i, 208) + T * (0.5 + ih(i, 209) * 0.6)) % 1, p = ph * ph, x = W / 2 + (ih(i, 210) - 0.5) * (100 + p * 2600), y = H * 0.4 + (ih(i, 211) - 0.5) * (80 + p * 1400), r = 2 + p * 14;   // LEAVES
    ctx.save(); ctx.translate(x, y); ctx.rotate(T * 6 + i); ctx.fillStyle = ['#7ac84a', '#4a9a2a', '#c8d84a'][i % 3]; ctx.globalAlpha = Math.min(1, ph * 4); ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
  iStreaks(0, 20, '#ffffff', 0.25, T, 212, 300, 2);
}
// SEVON'S ODM GEAR: swinging on twin cables from an anchor A - angle a0 -> a1 around it at radius r over [t0, t1];
// gas puffs behind him, flame off the blades. returns his feet.
function i2Odm(t, t0, t1, A, r, a0, a1, s, T, o = {}) {
  const at = q => { const th = lerp(a0, a1, iEase.io(clamp((q - t0) / (t1 - t0), 0, 1))); return [A[0] + Math.cos(th) * r, A[1] + Math.sin(th) * r]; };
  const [x, y] = at(t), dir = a1 > a0 ? -1 : 1;
  for (let k = 1; k < 14; k++) { const q = t - k * 0.04; if (q < t0) break; const [qx, qy] = at(q);
    ctx.fillStyle = `rgba(255,255,255,${0.6 * (1 - k / 14)})`; ctx.beginPath(); ctx.arc(qx, qy - 40 * s, (8 + k * 2.4) * s * 0.7, 0, Math.PI * 2); ctx.fill(); }
  const hip = [x, y - 50 * s];
  ctx.save(); ctx.strokeStyle = '#2a2a30'; ctx.lineWidth = 2.5;
  for (const [dx, dy] of [[-6, 0], [10, 12]]) { ctx.beginPath(); ctx.moveTo(hip[0], hip[1]); ctx.lineTo(A[0] + dx, A[1] + dy); ctx.stroke(); ctx.fillStyle = '#c8ccd4'; ctx.fillRect(A[0] + dx - 4, A[1] + dy - 4, 8, 8); }
  ctx.restore();
  const face = o.face ?? (dir < 0 ? 1 : -1);
  const pz = pose({ lean: 0.55, bob: -8, legA: [0.9, 1.1], legB: [0.3, 1.3], armA: [1.3, -0.25], armB: [2.1, -0.15] });
  const [px, py] = at(Math.max(t0, t - 0.03));
  iStreakTrail(x, y - 60 * s, x - (x - px) * 14, y - 60 * s - (y - py) * 14, '#ff8a1a', 0.7, 18 * s);
  iFig('SEVON', x, y, s, face, pz, { still: true, rot: (o.lean ?? 0.35) * -face });
  return { x, y };
}
// sunlight glare (a lens flare) in a corner
function i2Flare(x, y, a = 1) { iGlow(x, y, 380, '#fff6d8', 0.7 * a); for (let k = 1; k <= 4; k++) iGlow(lerp(x, W / 2, k * 0.35), lerp(y, H / 2, k * 0.35), 26 + k * 10, ['#9fe8ff', '#ffd88a', '#c8a0ff', '#9fffb8'][k - 1], 0.35 * a, false); }
// one figure tinted gold all over with a gold aura (the finale)
const I2_GOLD = ch => ({   // (no per-figure glow: a live blur on 10 fighters at once dropped the game to ~14fps - the aura + a soft glow behind each does it)
  lf: ch === 'LANCE' ? 1 : 0, tf: ch === 'LANCE', hForm: ch === 'HUNTER' ? 2 : 0, max: ch === 'OLDMAN' });
// more poses
const I2P = {
  look: pose({ lean: 0.02, bob: 0, armA: [0.2, -0.2], armB: [0.12, -0.15], legA: [0.2, 0.05], legB: [-0.2, 0.05] }),
  yell: pose({ lean: -0.2, bob: -12, armA: [0.9, -1.4], armB: [-0.9, 1.4], legA: [0.8, 0.5], legB: [-0.8, 0.5] }),
  push: pose({ lean: 0.2, bob: -10, armA: [1.62, 0.02], armB: [1.52, 0.08], legA: [0.8, 0.4], legB: [-0.8, 0.3] }),
  pull: pose({ lean: -0.1, bob: -12, armA: [-0.8, -1.6], armB: [-1.0, -1.5], legA: [0.8, 0.5], legB: [-0.8, 0.4] }),
  hold: pose({ lean: -0.12, bob: -6, armA: [2.75, 0.15], armB: [-2.75, -0.15], legA: [0.6, 0.3], legB: [-0.6, 0.3] }),
  cheer: pose({ lean: 0.05, bob: -4, armA: [0.55, -2.2], armB: [-0.55, 2.2], legA: [0.3, 0.1], legB: [-0.3, 0.1] }),
  rub: pose({ lean: 0.05, bob: 0, armA: [2.5, -1.9], armB: [0.2, -0.3], legA: [0.25, 0.05], legB: [-0.25, 0.05] }),
  hop: pose({ lean: 0.1, bob: -4, armA: [2.2, -0.6], armB: [-2.2, 0.6], legA: [1.2, 1.6], legB: [-0.4, 1.4] }),
  sit: pose({ lean: 0.05, bob: -36, legA: [1.6, 1.9], legB: [1.4, 2.0], armA: [0.9, -1.1], armB: [0.7, -1.0] }),
  eat: pose({ lean: 0.15, bob: -4, armA: [1.0, -2.3], armB: [0.6, -1.4], legA: [0.3, 0.1], legB: [-0.3, 0.1] }),
};

// ---------------- THE SHOTS (seconds are the SONG's) ----------------
const I2_SCENES = [
  // 0 - 3.67  a DRAGON BALL glows up out of a red field
  [0, 3.67, (t, u, T) => {
    iFill(I2C.red); iVignette(0.55, '70,6,4');
    const z = 1 + u * 0.08, r = 120 * z, x = W / 2, y = H / 2 - 20;
    const hole = iseg(t, 0, 0.6), fill = iEase.io(iseg(t, 0.5, 2.4));
    if (fill < 1) { ctx.save(); ctx.globalAlpha = hole * (1 - fill); ctx.fillStyle = '#1a0202'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      iRing(x, y, r + 4, 10, '#ff6a4a', hole * 0.9 * (1 - fill)); }
    i2Ball(x, y, r, fill, t * 0.7, iseg(t, 1.6, 2.8));
    iMotes(30, '#ffb08a', 0.25, T, 3, 20, -20, 3);
  }],
  // 3.67 - 12.75  DOODLE BROTHERS over the ocean... then LEGENDS is swept in beneath it
  [3.67, 12.75, (t, u, T) => {
    i2Sky(['#1556c8', '#5aa2f0', '#cfe8ff']); i2Flare(W * 0.88, H * 0.05, 0.6 + 0.4 * iseg(t, 7.5, 9));
    const hz = H * 0.66 + u * 20; iCloudBank(hz - 30, 0.55, t, 10, 12, ['#ffffff', '#eef6ff', '#d4e6fb'], 14, 0.9); i2Ocean(hz + 10, t);
    const pop = iEase.back(iseg(t, 0, 0.35)), k = 0.92 + 0.08 * pop + u * 0.05;
    iLogo(W / 2, H * 0.38, k, 1, 1.15);
    // LEGENDS - swept in under the logo with a white brush stroke (8.5 -> 9.8)
    const sw = iEase.io(iseg(t, 4.83, 6.0)), lt = iseg(t, 5.0, 6.3);
    if (sw > 0) { ctx.save(); ctx.strokeStyle = '#ffffff'; ctx.lineCap = 'round'; ctx.lineWidth = 16 * (1 - iseg(t, 6.0, 7.0) * 0.6); ctx.shadowColor = '#9fd8ff'; ctx.shadowBlur = 16;
      ctx.beginPath(); const x0 = W * 0.24, x1 = lerp(x0, W * 0.78, sw); ctx.moveTo(x0, H * 0.72); ctx.quadraticCurveTo((x0 + x1) / 2, H * 0.77, x1, H * 0.7 - Math.sin(sw * Math.PI) * 20);
      if (sw >= 1) ctx.arc(W * 0.78 + 30, H * 0.68, 30, Math.PI, Math.PI * 2.6 * Math.min(1, iseg(t, 6.0, 6.5)));   // (and the swirl at the end)
      ctx.stroke(); ctx.restore(); }
    if (lt > 0) { const word = 'L E G E N D S'; ctx.save(); ctx.font = `600 66px Georgia, "Times New Roman", serif`; ctx.textAlign = 'left';
      const full = ctx.measureText(word).width, x0 = W / 2 - full / 2; ctx.beginPath(); ctx.rect(x0 - 10, H * 0.6, (full + 20) * iEase.out(lt), 100); ctx.clip();
      ctx.lineWidth = 8; ctx.strokeStyle = '#ffffff'; ctx.strokeText(word, x0, H * 0.7); ctx.fillStyle = '#20324e'; ctx.fillText(word, x0, H * 0.7); ctx.restore(); }
    iFlash('#ffffff', 1 - iseg(t, 0, 0.3));
    iFlash('#ffffff', iseg(t, 8.3, 9.08) * 0.75);
  }],
  // 12.75 - 14.0  WHITE - the logo rushes at the camera through blue speed lines
  [12.75, 14.0, (t, u, T) => {
    iFill('#ffffff'); iSpeedLines(W / 2, H / 2, 70, '#5aa8f0', 0.55 + 0.3 * u, 120 + u * 200, T, 13, 12);
    const k = iEase.in(u); iLogo(W / 2, H * 0.38 + k * 60, 1 + k * 3.5, 1 - k, 1.15);
    iCloudBank(H * 0.9 - u * 100, 0.6, t, 400, 14, ['#ffffff', '#e8f4ff', '#cfe4fa'], 12, 0.6 * u);
  }],
  // 14.0 - 16.58  DOWN over the world - the camera dives, rolling, down through the clouds... and levels out over the rocks
  [14.0, 16.58, (t, u, T) => {
    if (t < 1.65) {
      const k = t / 1.65; iFill('#5fae3e');
      i2Aerial(-600 + k * 900, -300 + k * 600, -0.7 + k * 0.55, 0.32 + k * 0.5, T, 5);
      i2CloudRush(t, 1 - k * 0.4, 7, 1.4); iFlash('#ffffff', 1 - iseg(t, 0, 0.3) * 0.9 - 0.1); iVignette(0.3, '20,40,90');
      return;
    }
    i2Canyon(850 + (t - 1.65) * 1500, H * 0.52, false, 850);   // FLYING through it: the far range stays put, the ground and mesas rush past
    iStreaks(0, 20, '#ffffff', 0.25, T, 16, 300, 3); iFlash('#ffffff', 0.5 * (1 - iseg(t, 1.65, 1.95)));
  }],
  // 16.58 - 18.3  the DRAGON BALL in Lance's hand, right up close - and the camera tilts up to him
  [16.58, 18.3, (t, u, T) => {
    i2Sky(['#2a72e8', '#76b4f6', '#cfe6ff']);
    const up = iEase.io(u) * 90, pz = { ...I2P.look, armA: [1.2, -1.6] };
    i2Close('LANCE', T, { s: 7.2, face: -1, pz, hx: W * 0.78, hy: H * 0.2 + up });
    i2Ball(W * 0.38, H * 0.64 + up, 230, 1, T * 0.4, 0.7);
    ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = '#ffffff'; ctx.fillRect(-OX, -OY, SW, 6); ctx.restore();
  }],
  // 18.3 - 23.3  LANCE, pulled wide - riding the golden cloud across the sky, looking out at the horizon
  [18.3, 23.3, (t, u, T) => {
    i2Sky(['#1d5fd8', '#5fa8f4', '#d0e8ff']);
    iCloudBank(H * 0.9, 0.9, T, 60, 19, ['#ffffff', '#eaf4ff', '#cfe2fb'], 14, 0.9);
    for (let i = 0; i < 6; i++) { const x = ((ih(i, 191) * W * 1.5 - T * 260) % (W + 600) + W + 600) % (W + 600) - 300, y = H * (0.12 + 0.18 * ih(i, 192));
      ctx.fillStyle = 'rgba(255,255,255,0.8)'; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.ellipse(x + k * 50, y + Math.sin(k + i) * 10, 70, 28, 0, 0, Math.PI * 2); ctx.fill(); } }
    const z = 1 + u * 0.1, bob = Math.sin(T * 2.2) * 10, cx = W * 0.5, cy = H * 0.62 + bob;
    ctx.save(); ctx.translate(W / 2, H * 0.55); ctx.scale(z, z); ctx.translate(-W / 2, -H * 0.55);
    i2Nimbus(cx, cy + 60, 1.7, T);
    iFig('LANCE', cx + 10, cy + 6, 3.1, 1, { ...I2P.look, armA: [0.3, -0.5] });
    ctx.restore();
    iStreaks(0, 24, '#ffffff', 0.35, T, 18, 300, 3);
  }],
  // 23.3 - 24.0  a GIANT FISH leaps out of the sea
  [23.3, 24.0, (t, u, T) => {
    iGrad([[0, '#2a6ad8'], [0.5, '#4a9ae8'], [1, '#1a4aa8']]);
    i2Fish(W * 0.5 + u * 60, H * 0.62 - iEase.out(u) * 220, 1.4, -0.9 + u * 0.4);
    ctx.save(); ctx.fillStyle = '#ffffff'; for (let i = 0; i < 40; i++) { const d = ih(i, 23) * 300 * (0.4 + u); ctx.globalAlpha = 0.9 * (1 - u * 0.7);
      ctx.beginPath(); ctx.arc(W * 0.42 + (ih(i, 24) - 0.5) * 300, H * 0.95 - d + u * u * 400 * ih(i, 25), 4 + ih(i, 26) * 10, 0, Math.PI * 2); ctx.fill(); } ctx.restore();
    ctx.fillStyle = '#e8f6ff'; ctx.fillRect(-OX, H * 0.94, SW, H);
  }],
  // 24.0 - 27.08  the CAMPFIRE in the woods - the fish roasting, everyone round it
  [24.0, 27.08, (t, u, T) => {
    iGrad([[0, '#2a4a2a'], [0.5, '#1a3a1e'], [1, '#2a3a1a']]);
    ctx.fillStyle = '#163018'; for (let i = 0; i < 12; i++) { const x = ih(i, 41) * (W + 200) - 100 - u * 60, w = 60 + ih(i, 42) * 80; ctx.fillRect(x, -OY, w, H * 0.8); ctx.beginPath(); ctx.arc(x + w / 2, H * 0.05, w * 1.6, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#4a6a2a'; ctx.fillRect(-OX, H * 0.8, SW, H);
    const fx = W * 0.5 - u * 40, fy = H * 0.86;
    iGlow(fx, fy - 40, 460 + 30 * Math.sin(T * 13), '#ff8a2a', 0.55, false);
    i2Fish(fx, fy - 190, 0.75, 0.05);
    ctx.strokeStyle = '#5a3a1a'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(fx - 230, fy - 180); ctx.lineTo(fx + 230, fy - 200); ctx.stroke();
    for (const sx of [-220, 220]) { ctx.beginPath(); ctx.moveTo(fx + sx, fy - 190); ctx.lineTo(fx + sx - 30, fy + 10); ctx.moveTo(fx + sx, fy - 190); ctx.lineTo(fx + sx + 30, fy + 10); ctx.stroke(); }
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 16; i++) { const ph = T * (2 + ih(i, 44)) + i; ctx.globalAlpha = 0.5; ctx.fillStyle = i % 3 ? '#ff8a1a' : '#ffe27a'; const h = 70 + 50 * Math.abs(Math.sin(ph));
      ctx.beginPath(); ctx.moveTo(fx + (i - 8) * 8 - 20, fy); ctx.quadraticCurveTo(fx + (i - 8) * 6 + Math.sin(ph) * 20, fy - h * 0.6, fx + (i - 8) * 4, fy - h); ctx.quadraticCurveTo(fx + (i - 8) * 6 + 10, fy - h * 0.4, fx + (i - 8) * 8 + 20, fy); ctx.fill(); }
    ctx.restore();
    iMotes(20, '#ffb04a', 0.7, T, 45, 10, -90, 3);
    const log = (lx, ly) => { ctx.fillStyle = '#6a4220'; ctx.beginPath(); ctx.roundRect(lx - 70, ly - 26, 140, 30, 14); ctx.fill(); ctx.strokeStyle = '#3a2210'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#c89a5a'; ctx.beginPath(); ctx.ellipse(lx + 68, ly - 11, 9, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.strokeStyle = 'rgba(40,20,8,0.5)'; ctx.beginPath(); ctx.moveTo(lx - 50, ly - 14); ctx.lineTo(lx + 30, ly - 16); ctx.stroke(); };
    log(fx - 360, fy + 34); log(fx + 330, fy + 34);
    iFig('COLBY', fx - 360, fy + 10, 1.5, 1, I2P.sit, { noScythe: true }); iFig('AIDEN', fx + 330, fy + 10, 1.5, -1, I2P.sit);
    iFig('LANCE', fx + 520, fy + 40, 1.8, -1, I2P.cheer);
    iVignette(0.6);
  }],
  // 27.08 - 27.9  THE FEAST - Lance and Colten, chowing down
  [27.08, 27.9, (t, u, T) => {
    iGrad([[0, '#f0c890'], [1, '#c88a50']]);
    const b1 = Math.abs(Math.sin(T * 14)) * 10, b2 = Math.abs(Math.sin(T * 14 + 1.5)) * 10;
    i2Close('COLTEN', T, { s: 5.2, face: 1, pz: I2P.eat, hx: W * 0.3, hy: H * 0.36 + b2 });
    i2Close('LANCE', T, { s: 5.6, face: -1, pz: I2P.eat, hx: W * 0.68, hy: H * 0.32 + b1 });
    i2Feast(W * 0.5, H * 0.95, 1.4, T);
  }],
  // 27.9 - 29.0  flying over the sea, a blue streak behind him
  [27.9, 29.0, (t, u, T) => {
    i2Sky(['#2a6ae0', '#7ab8f4', '#cfe8ff']); i2Ocean(H * 0.42, T * 6, '#0a3a8e', '#2a7ad8');
    const x = lerp(W * 0.62, W * 0.72, u), y = lerp(H * 0.4, H * 0.36, u);
    iStreakTrail(x, y, x - 900, y + 300, '#7fd8ff', 0.9, 34); iGlow(x, y, 60, '#7fd8ff', 0.8);
    iFig('LANCE', x, y + 40, 0.7, 1, IP.fly);
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; for (let i = 0; i < 6; i++) { const ph = (T * 3 + i / 6) % 1; ctx.fillRect(x - 900 * ph, y + 300 * ph + 150, 40, 3); }
  }],
  // 29.0 - 29.92  Captain Heel - a big wave
  [29.0, 29.92, (t, u, T) => {
    iGrad([[0, '#bfe4ff'], [1, '#fff4dc']]);
    for (let i = 0; i < 10; i++) iGlow(ih(i, 29) * W, ih(i, 30) * H, 40 + ih(i, 31) * 60, ['#ffd8a0', '#a8d8ff', '#ffc0d8'][i % 3], 0.4, false);
    const wv = Math.sin(T * 12) * 0.3;
    i2Close('AIDEN', T, { s: 4.6, face: 1, pz: { ...IP.wave, armA: [2.6 + wv, -0.5] }, hx: W * 0.46, hy: H * 0.4 });
  }],
  // 29.92 - 30.92  Colby, in the kitchen - all fired up
  [29.92, 30.92, (t, u, T) => {
    iGrad([[0, '#fff2e0'], [1, '#e8d2b0']]);
    ctx.fillStyle = '#c8a070'; ctx.fillRect(-OX, H * 0.15, SW, 110); ctx.fillStyle = '#f4f4f0'; ctx.fillRect(-OX, H * 0.62, SW, H);
    ctx.strokeStyle = '#a07a4a'; ctx.lineWidth = 4; for (let k = 0; k < 8; k++) ctx.strokeRect(-OX + k * 210 + 20, H * 0.15 + 10, 180, 90);
    ctx.fillStyle = '#d8d8d8'; ctx.fillRect(W * 0.12, H * 0.62, 200, 140); ctx.fillStyle = '#333'; ctx.fillRect(W * 0.12 + 20, H * 0.62 + 30, 160, 90);
    ctx.fillStyle = '#c03030'; ctx.beginPath(); ctx.arc(W * 0.82, H * 0.58, 50, 0, Math.PI); ctx.fill();
    const k = iEase.back(iseg(t, 0.1, 0.4));
    iCloseUp('COLBY', 5.0, 1, iLerpPose(IP.stand, I2P.cheer, k), W * 0.5, H * 0.36, { noScythe: true });
  }],
  // 30.92 - 31.83  Hunter in the empty arena at night - a sheepish rub of the head
  [30.92, 31.83, (t, u, T) => {
    iGrad([[0, '#0e1a3a'], [1, '#3a4a6a']]);
    ctx.fillStyle = '#5a6a8a'; ctx.fillRect(-OX, H * 0.7, SW, H); ctx.strokeStyle = '#3a4a6a'; ctx.lineWidth = 3; for (let k = 0; k < 14; k++) { ctx.beginPath(); ctx.moveTo(k * 100 - 100, H * 0.7); ctx.lineTo(k * 160 - 500, H + OY); ctx.stroke(); }
    for (const px of [W * 0.15, W * 0.85]) { ctx.fillStyle = '#b8c0d0'; ctx.fillRect(px - 20, H * 0.2, 40, H * 0.5); ctx.fillStyle = '#ffe8a0'; iGlow(px, H * 0.18, 60, '#ffe8a0', 0.8); }
    i2Close('HUNTER', T, { s: 4.6, face: u < 0.5 ? 1 : -1, pz: { ...I2P.look, armA: [0.12, -0.08], armB: [-0.1, -0.06], lean: 0.02 * Math.sin(T * 2) }, hx: W * 0.5 + u * 20, hy: H * 0.4 });
  }],
  // 31.83 - 32.75  THE OLD MAN, at home
  [31.83, 32.75, (t, u, T) => {
    i2Sky(['#5aa0f0', '#a8d4ff', '#e8f6ff']); ctx.fillStyle = '#ff9ab8'; ctx.fillRect(-OX, H * 0.1, W * 0.25 + OX, H * 0.7);
    ctx.fillStyle = '#6fbe4a'; ctx.fillRect(-OX, H * 0.72, SW, H);
    i2Close('OLDMAN', T, { s: 4.8, face: -1, pz: { ...I2P.look, armB: [0.6, -1.4] }, hx: W * 0.55 - u * 20, hy: H * 0.38 });
  }],
  // 32.75 - 33.75  Colten - out on the grass, letting rip
  [32.75, 33.75, (t, u, T) => {
    i2Sky(['#5aa0f0', '#a8d4ff', '#e8f6ff']); ctx.fillStyle = '#4a9a3a'; ctx.fillRect(-OX, H * 0.62, SW, H);
    ctx.fillStyle = '#6fbe4a'; for (let i = 0; i < 80; i++) { const x = ih(i, 33) * W, y = H * 0.64 + ih(i, 34) * H * 0.4; ctx.fillRect(x, y, 3, -10 - ih(i, 35) * 12); }
    for (let i = 0; i < 3; i++) { const x = W * (0.78 + i * 0.07), y = H * 0.66, hit = Math.floor(T * 8 + i) % 3 === 0;   // targets out in the field
      ctx.fillStyle = '#8a5a2a'; ctx.fillRect(x - 3, y, 6, 50); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, 22, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#e03a3a'; ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill();
      if (hit) iGlow(x, y, 30, '#ffe27a', 0.9); }
    i2Shoot(W * 0.34, H * 1.02, 3.4, 1, T, { rate: 9 });
  }],
  // 33.75 - 35.75  THE FLAME KING on his own tiny planet - the whole little world in frame, a sun burning over it
  [33.75, 35.75, (t, u, T) => {
    iGrad([[0, '#3a1a7a'], [0.55, '#b04ab8'], [1, '#ff9ac8']]);
    for (let i = 0; i < 70; i++) { ctx.fillStyle = `rgba(255,255,255,${0.3 + 0.5 * ih(i, 36) * (0.6 + 0.4 * Math.sin(T * 3 + i))})`; ctx.fillRect(ih(i, 37) * W, ih(i, 38) * H * 0.8, 2, 2); }
    const sx = W * 0.8, sy = H * 0.2;                                   // THE SUN - rays turning slowly, a hot white core
    iGlow(sx, sy, 330, '#ffb84a', 0.55, false);
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(T * 0.15); ctx.fillStyle = 'rgba(255,220,120,0.35)';
    for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(0, 190 + 30 * (i % 2)); ctx.lineTo(14, 0); ctx.fill(); }
    ctx.restore();
    const sg = ctx.createRadialGradient(sx - 20, sy - 20, 10, sx, sy, 80); sg.addColorStop(0, '#fffbe0'); sg.addColorStop(0.5, '#ffd24a'); sg.addColorStop(1, '#ff8a1a');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sx, sy, 80, 0, Math.PI * 2); ctx.fill();
    const zm = 1 + u * 0.12, px = W * 0.44, py = H * 0.8, pr = 250 * zm;   // THE PLANET - slowly pushing in
    iGlow(px, py, pr * 1.35, '#a8ff9a', 0.25, false);
    const pg = ctx.createRadialGradient(px + pr * 0.35, py - pr * 0.45, pr * 0.1, px, py, pr); pg.addColorStop(0, '#9be86a'); pg.addColorStop(0.65, '#4aae3a'); pg.addColorStop(1, '#2a7a2a');
    ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.clip();   // the night side (away from the sun)
    ctx.fillStyle = 'rgba(20,10,60,0.35)'; ctx.beginPath(); ctx.arc(px - pr * 0.55, py + pr * 0.5, pr * 1.05, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.strokeStyle = '#1f5a1f'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#d8c090'; ctx.lineWidth = 12 * zm; ctx.beginPath(); ctx.arc(px, py, pr - 16 * zm, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();   // the road
    const onTop = (an, draw) => { ctx.save(); ctx.translate(px + Math.cos(an) * pr, py + Math.sin(an) * pr); ctx.rotate(an + Math.PI / 2); ctx.scale(zm, zm); draw(); ctx.restore(); };
    onTop(-Math.PI * 0.74, () => {                                     // the HOUSE
      ctx.fillStyle = '#f4ecd8'; ctx.strokeStyle = '#5a4a3a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(-48, -62, 96, 66, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d23a2a'; ctx.beginPath(); ctx.moveTo(-62, -58); ctx.quadraticCurveTo(0, -118, 62, -58); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#7a4a2a'; ctx.beginPath(); ctx.roundRect(-11, -34, 22, 38, [11, 11, 0, 0]); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#8fd8ff'; for (const wx of [-38, 22]) { ctx.beginPath(); ctx.roundRect(wx, -48, 15, 15, 3); ctx.fill(); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(18, -98); ctx.lineTo(18, -78); ctx.stroke(); ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(18, -101, 5, 0, Math.PI * 2); ctx.fill(); });
    onTop(-Math.PI * 0.27, () => {                                     // the TREE
      ctx.strokeStyle = '#7a4a1a'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(0, -80); ctx.stroke();
      ctx.fillStyle = '#2f8a2a'; ctx.beginPath(); ctx.ellipse(0, -100, 28, 40, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#1f5a1f'; ctx.lineWidth = 3; ctx.stroke(); });
    onTop(-Math.PI * 0.62, () => { ctx.fillStyle = '#ff4a4a'; ctx.beginPath(); ctx.roundRect(-26, -22, 52, 18, 6); ctx.fill(); ctx.fillStyle = '#222'; for (const wx of [-15, 15]) { ctx.beginPath(); ctx.arc(wx, -4, 6, 0, Math.PI * 2); ctx.fill(); } });   // a little car
    const k = iEase.back(iseg(t, 0.7, 1.0));
    iFig('FLAMEKING', px + 20 * zm, py - pr + 4, 1.5 * zm, -1, iLerpPose(iIdle('FLAMEKING'), I2P.cheer, k));
  }],
  // 35.75 - 38.92  THE ICE - skimming low over a frozen sea at the mountains, shards rushing past... into a white mist
  [35.75, 38.92, (t, u, T) => { i2Ice(t, u, T); iFlash('#ffffff', iseg(t, 2.55, 3.17) * 0.92); }],
  // 38.92 - 42.5  THE FOREST - flying low and fast between the trunks, the sun breaking through
  [38.92, 42.5, (t, u, T) => { i2Woods(t, u, T); i2Flare(W * 0.62, H * 0.38, 0.6); iFlash('#ffffff', iseg(t, 3.0, 3.58) * 0.6); }],
  // 42.5 - 46.5  THE OLD MAN'S ISLAND - and the sun blazes out
  [42.5, 46.5, (t, u, T) => {
    const z = 1 + u * 0.08; ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2);
    introIsland(0.05, T, { noSign: true });
    ctx.restore();
    i2Flare(W * 0.7, H * 0.05, 0.5 + iseg(t, 2.8, 4.0));
    iFlash('#ffffff', 1 - iseg(t, 0, 0.5)); iFlash('#ffffff', iseg(t, 3.4, 4.0));
  }],
  // 46.5 - 50.0  THE CITY - domes and towers
  [46.5, 50.0, (t, u, T) => { i2City(u * 500, T); iFlash('#ffffff', 1 - iseg(t, 0, 0.5)); iFlash('#ffffff', iseg(t, 3.2, 3.5) * 0.5); }],
  // 50.0 - 51.0  a GIANT looms - and Hailie flies right at us
  [50.0, 51.0, (t, u, T) => {
    iGrad([[0, '#6a3a2a'], [1, '#d8a070']]); iSpeedLines(W / 2, H * 0.6, 50, '#fff0d8', 0.5, 220, T, 50);
    iFig('COLBALIAS', W * 0.42, H * 1.45, 5.2, 1, IP.punch, { tint: '#7a1a12', still: true }); iEyes(iHead('COLBALIAS', W * 0.42, H * 1.45, 5.2, 1, IP.punch), 1, '#ffd23f', 1, 1.3);
    const k = iEase.in(u); iAura(W * 0.55, H * 0.95 + k * 160, 2.4 + k * 3, '#ff4d6d', T, 0.5); iFig('HAILIE', W * 0.55, H * 0.95 + k * 160, 2.4 + k * 3, 1, IP.fly);
  }],
  // 51.0 - 52.3  LANCE vs HUNTER - face to face
  [51.0, 52.3, (t, u, T) => {
    iGrad([[0, '#d88a5a'], [1, '#f0c8a0']], 0, 0, W, 0); iSpeedLines(W / 2, H * 0.45, 40, '#ffffff', 0.35, 300, T, 51);
    const p = iEase.out(iseg(t, 0, 0.4)), pz = { ...IP.punch, lean: 0.45 };
    i2Close('LANCE', T, { s: 6.4, face: 1, pz, hx: W * 0.5 - 150 + 40 * p, hy: H * 0.42 });
    i2Close('HUNTER', T, { s: 6.4, face: -1, pz, hx: W * 0.5 + 150 - 40 * p, hy: H * 0.42 });
    for (let i = 0; i < 4; i++) iBolt(W / 2, H * 0.3, W / 2 + (ih(Math.floor(T * 20), i) - 0.5) * 120, H * 0.3 + (ih(i, Math.floor(T * 20)) - 0.5) * 200, i % 2 ? '#7fd8ff' : '#4dff6a', 3, Math.floor(T * 20) + i);
  }],
  // 52.3 - 53.0  whip-pan over the canyon
  [52.3, 53.0, (t, u, T) => i2Blur(['#c89a5a', '#e8c890', '#7a9a4a', '#d8b070'], 0.15, T, 52)],
  // 53.0 - 54.0  LANCE vs HUNTER - a full exchange: Lance's combo... and Hunter answers with his own
  [53.0, 54.0, (t, u, T) => {
    iGrad([[0, '#ff8ad0'], [1, '#a050e0']]); iSpeedLines(W * 0.5, H * 0.45, 60, '#ffffff', 0.45, 160, T, 53);
    const lx = W * 0.34, hx = W * 0.66, y = H * 0.98, s = 3.0;
    if (t < 0.5) { const c = i2Combo('LANCE', lx, y, s, 1, ['jab', 'jab2', 'kick1', 'highKick'], t, 0.125, { reach: 60 });
      i2Reel('HUNTER', hx + c.i * 14, y, s, -1, c.hk); i2Hit(c.hx, c.hy, 70, '#7fd8ff', c.hk); }
    else { const c = i2Combo('HUNTER', hx, y, s, -1, ['jab', 'jab2', 'sideGround'], t - 0.5, 0.167, { reach: 60 });
      i2Reel('LANCE', lx - c.i * 14, y, s, 1, c.hk); i2Hit(c.hx, c.hy, 80, '#4dff6a', c.hk); }
  }],
  // 54.0 - 54.6  HUNTER fires - a green beam
  [54.0, 54.6, (t, u, T) => {
    i2Canyon(1400, H * 0.66);
    const pz = I2P.push, x = W * 0.32, y = H * 0.98; iFig('HUNTER', x, y, 2.6, 1, pz); const hd = iHand('HUNTER', x, y, 2.6, 1, pz);
    iBeam(hd.x, hd.y, W + 300, hd.y - 60, '#4dff6a', 30 + u * 20, T);
  }],
  // 54.6 - 55.6  BLINDING - the blast lands
  [54.6, 55.6, (t, u, T) => { iGrad([[0, '#ff9a5a'], [1, '#ffd8a0']]); i2Burst(W * 0.5, H * 0.55, ['#ffb070', '#ffffff', '#ffd8a0'], T, u, 1.2); }],
  // 55.6 - 56.3  COLTEN powers up in the crater - the rocks lift
  [55.6, 56.3, (t, u, T) => {
    iGrad([[0, '#6a3a1a'], [1, '#c87a3a']]);
    ctx.fillStyle = '#4a2a12'; ctx.beginPath(); ctx.ellipse(W / 2, H * 0.96, 700, 120, 0, 0, Math.PI * 2); ctx.fill();
    iEllRing(W / 2, H * 0.4, 600 + u * 300, 0.15, 20, '#ffe8b0', 0.6 * (1 - u));
    for (let i = 0; i < 16; i++) { ctx.fillStyle = '#3a2210'; ctx.fillRect(W / 2 + (ih(i, 55) - 0.5) * 1000, H * 0.9 - u * (80 + ih(i, 56) * 260), 12 + ih(i, 57) * 26, 10 + ih(i, 58) * 18); }
    i2Shoot(W / 2 - 80, H * 0.92, 2.4, 1, T, { rate: 12, aura: '#46e05a', move: 'plasma' });
  }],
  // 56.3 - 56.8  a purple blur
  [56.3, 56.8, (t, u, T) => i2Blur(['#a050e0', '#ff8ad0', '#ffffff', '#7a3ab8'], -0.6, T, 56)],
  // 56.8 - 57.4  LANCE - a dash, then a flying kick through a Colbalias clone, red ki blazing
  [56.8, 57.4, (t, u, T) => {
    iGrad([[0, '#ff6a2a'], [1, '#ffd08a']]); iStreaks(0.15, 40, '#ffffff', 0.5, T, 57, 500, 5);
    const c = i2Combo('LANCE', W * 0.22, H * 0.92, 3.0, 1, ['dashAttack', 'fair'], t, 0.3, { drift: 110, lunge: 40, fig: { glow: '#ff3a2a' }, aura: '#ff3a2a', T });
    i2Reel('COLBALIAS', W * 0.7 + c.i * 60, H * 0.92, 3.0, -1, c.hk, { slide: c.i * 30, tint: '#5a0a10' }); i2Hit(c.hx, c.hy, 90, '#ff6a3a', c.hk);
  }],
  // 57.4 - 59.0  LANCE powers up - all red
  [57.4, 59.0, (t, u, T) => {
    iGrad([[0, '#7a0a0a'], [1, '#e83a1a']]);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 30; i++) { const ph = (T * 2 + ih(i, 58)) % 1; ctx.globalAlpha = 0.4 * (1 - ph); ctx.fillStyle = '#ff8a6a'; ctx.fillRect(ih(i, 59) * W, H - ph * H * 1.2, 6, 60 + ph * 120); } ctx.restore();
    i2Close('LANCE', T, { s: 4.0, face: 1, pz: iKeys(t, [[0, IP.charge], [0.7, I2P.yell]]), hy: H * 0.3, aura: '#ff3a2a', auraA: 0.9, bolts: 2, glow: '#ff2a1a', eyes: t > 0.7 ? '#ffffff' : undefined });
  }],
  // 59.0 - 60.2  COLBALIAS - GIANT, black against the full moon
  [59.0, 60.2, (t, u, T) => {
    iGrad([[0, '#06103a'], [1, '#1a3a8a']]);
    for (let i = 0; i < 60; i++) { ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.4 + 0.5 * ih(i, 60); ctx.fillRect(ih(i, 61) * W, ih(i, 62) * H, 2, 2); } ctx.globalAlpha = 1;
    const mx = W * 0.5, my = H * 0.45; iGlow(mx, my, 420, '#cfe0ff', 0.6); ctx.fillStyle = '#eef4ff'; ctx.beginPath(); ctx.arc(mx, my, 250, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(160,180,220,0.4)'; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(mx + (ih(i, 63) - 0.5) * 300, my + (ih(i, 64) - 0.5) * 300, 20 + ih(i, 65) * 40, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#1a1208'; ctx.beginPath(); ctx.moveTo(W * 0.6, H + OY); ctx.lineTo(W * 0.68, H * 0.62); ctx.lineTo(W * 0.85, H * 0.58); ctx.lineTo(W + OX, H * 0.66); ctx.lineTo(W + OX, H + OY); ctx.fill();
    iFig('COLBALIAS', mx - 20, my + 210, 2.6, 1, iKeys(t, [[0, IP.cross], [0.5, IP.spread]]), { tint: '#05050a', still: true });
    iEyes(iHead('COLBALIAS', mx - 20, my + 210, 2.6, 1, IP.spread), 1, '#ff2222', iseg(t, 0.5, 0.7));
  }],
  // 60.2 - 63.4  COLBALIAS takes Lance apart in blue - his whole combo, the camera cutting round them on the beats... and the launcher
  [60.2, 63.4, (t, u, T) => {
    iGrad([[0, '#04102a'], [1, '#0a3a7a']]);
    const ang = Math.floor(t / 0.78), flip = ang % 2 ? -1 : 1, zm = [1, 1.25, 0.9, 1.15, 1.35][ang % 5];
    iSpeedLines(W / 2, H * 0.55, 70, '#5ac8ff', 0.5, 200, T, 60 + ang, 6); iGlow(W / 2, H * 0.55, 560, '#3a8aff', 0.5, false);
    ctx.save(); ctx.translate(W / 2, H * 0.95); ctx.scale(zm * flip, zm); ctx.translate(-W / 2, -H * 0.95);
    const moves = ['hellFlurry', 'jab', 'jab2', 'hookKick', 'hellCross', 'jab3', 'twinAxe', 'sideGround'];
    if (t < 2.6) { const c = i2Combo('COLBALIAS', W * 0.38, H * 0.95, 2.8, 1, moves, t, 0.325, { fig: { glow: '#ff2030' }, aura: '#b0001a', T });
      i2Reel('LANCE', W * 0.64, H * 0.95, 2.8, -1, c.hk, { rest: IP.ready }); i2Hit(c.hx, c.hy, 80, '#ff4a4a', c.hk); }
    else { const k = iseg(t, 2.6, 3.2), c = i2Combo('COLBALIAS', W * 0.38, H * 0.95, 2.8, 1, ['upGround'], t - 2.6, 0.6, { fig: { glow: '#ff2030' } });   // the LAUNCHER
      iFig('LANCE', W * 0.64 + k * 80, H * 0.95 - iEase.out(clamp(c.hk, 0, 1)) * 700, 2.8, -1, IP.hurt, { still: true, rot: k * 4 }); i2Hit(c.hx, c.hy - 60, 130, '#ff4a4a', c.hk); }
    ctx.restore();
    iStreaks(0, 24, '#9fe0ff', 0.35, T, 61, 500, 4);
  }],
  // 63.4 - 64.0  Lance takes it - knocked flying
  [63.4, 64.0, (t, u, T) => {
    iGrad([[0, '#3a0a04'], [1, '#9a2a0a']]); iSpeedLines(W * 0.3, H * 0.4, 50, '#ffb08a', 0.5, 140, T, 63);
    iFig('LANCE', lerp(W * 0.3, W * 0.7, iEase.out(u)), H * 0.95, 3.6, -1, IP.hurt, { rot: u * 1.2 });
  }],
  // 64.0 - 65.2  HUNTER, golden - a flurry into a Colbalias clone, a manga panel round them
  [64.0, 65.2, (t, u, T) => {
    iGrad([[0, '#ffb020'], [1, '#ff6a0a']]); iSpeedLines(W * 0.5, H * 0.5, 70, '#7a1a04', 0.55, 120, T, 64, 5);
    const c = i2Combo('HUNTER', W * 0.3, H * 0.98, 3.0, 1, ['jab', 'jab2', 'jab3', 'sideGround', 'upGround'], t, 0.24, { drift: 26, fig: { hForm: 2, glow: '#ffd23f' }, aura: '#ffd23f', T });
    const last = c.i >= 4; i2Reel('COLBALIAS', W * 0.66 + c.i * 26, H * 0.98 - (last ? iEase.out(clamp(c.hk, 0, 1)) * 300 : 0), 3.0, -1, c.hk, { tint: '#3a0a0a', rot: last ? c.hk * 2 : 0 });
    i2Hit(c.hx, c.hy, 90, '#fff2a0', c.hk);
  }],
  // 65.2 - 66.4  THE FLAME KING - a golden firestorm, his shape in the heart of it
  [65.2, 66.4, (t, u, T) => {
    iGrad([[0, '#ff8a0a'], [1, '#ffd83a']]);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 40; i++) { const an = ih(i, 65) * 6.283 + T * (1 + ih(i, 66)), r = 100 + ih(i, 67) * 600; ctx.globalAlpha = 0.25; ctx.fillStyle = i % 2 ? '#fff4b0' : '#ff8a1a';
      ctx.beginPath(); ctx.ellipse(W / 2 + Math.cos(an) * r, H * 0.55 + Math.sin(an) * r * 0.6, 80, 20, an + 1.57, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
    iGlow(W / 2, H * 0.5, 300, '#c070ff', 0.7);
    iFig('FLAMEKING', W / 2, H * 0.9, 2.8, 1, iKeys(t, [[0, IP.charge], [0.6, I2P.yell]]), { glow: '#ffffff', blur: 30 });
  }],
  // 66.4 - 67.6  SEVON - out in the fields... then he's off on his ODM gear, swinging from a mesa top
  [66.4, 67.6, (t, u, T) => {
    if (t < 0.55) { i2Canyon(200, H * 0.6); i2Close('SEVON', T, { s: 4.6, face: 1, pz: I2P.look, hx: W * 0.42, hy: H * 0.4 }); return; }
    i2Canyon(200, H * 0.66); iMesa(W * 0.72, H * 0.78, 200, 560, '#e2b77c', '#a8743f', '#6fae3a', 7);
    i2Odm(t, 0.55, 1.2, [W * 0.66, H * 0.78 - 560 + 30], 430, 2.55, 0.75, 1.5, T);
    iStreaks(0.2, 20, '#ffffff', 0.3, T, 66, 300, 3);
  }],
  // 67.6 - 68.8  COLBALIAS charges a red sun in his hand
  [67.6, 68.8, (t, u, T) => {
    iGrad([[0, '#1a0408'], [1, '#4a0a14']]); iSpeedLines(W * 0.5, H * 0.55, 50, '#ff6a6a', 0.3, 200, T, 67);
    const pz = { ...I2P.push, armB: [0.5, -1.2] }; i2Close('COLBALIAS', T, { s: 4.2, face: 1, pz, hx: W * 0.4, hy: H * 0.3, eyes: '#ff2222' });
    const h = iHand('COLBALIAS', W * 0.4 - iHead('COLBALIAS', 0, 0, 4.2, 1, pz).x, H * 0.3 - iHead('COLBALIAS', 0, 0, 4.2, 1, pz).y, 4.2, 1, pz);
    iGlow(h.x + 40, h.y, 120 + u * 200 + 20 * Math.sin(T * 40), '#ff3a2a', 1);
    for (let i = 0; i < 5; i++) iBolt(h.x + 40, h.y, h.x + 40 + Math.cos(i * 1.3 + T * 8) * 220, h.y + Math.sin(i * 1.3 + T * 8) * 180, '#ffb0b0', 2.5, Math.floor(T * 20) + i);
  }],
  // 68.8 - 69.4  Sevon - his eyes set
  [68.8, 69.4, (t, u, T) => { i2Canyon(300, H * 0.6); i2Close('SEVON', T, { s: 6, face: -1, pz: IP.ready, hx: W * 0.55, hy: H * 0.42, aura: '#ff8a1a', auraA: 0.4 }); }],
  // 69.4 - 70.6  WHITE-HOT - a blast fills the screen
  [69.4, 70.6, (t, u, T) => { iGrad([[0, '#ff9a1a'], [1, '#ffe08a']]); i2Burst(W * 0.4, H * 0.5, ['#ffd23f', '#ffffff', '#ffb050'], T, u, 1.3); }],
  // 70.6 - 71.2  HAILIE - golden
  [70.6, 71.2, (t, u, T) => i2Close('HAILIE', T, { bg: ['#ffd23f', '#ff8a1a'], lines: '#ffffff', la: 0.4, s: 5.2, face: 1, pz: I2P.yell, hy: H * 0.38, aura: '#ffd23f', auraA: 0.9, glow: '#ffd23f', bolts: 2 })],
  // 71.2 - 71.8  a BLUE blast
  [71.2, 71.8, (t, u, T) => { iFill('#2a8aff'); i2Burst(W * 0.5, H * 0.6, ['#7fd8ff', '#ffffff', '#3a6aff'], T, u, 0.9); }],
  // 71.8 - 72.4  HUNTER - golden, arms wide, the sky lit gold
  [71.8, 72.4, (t, u, T) => {
    iGrad([[0, '#5a3aa8'], [1, '#ffb04a']]);
    iAura(W / 2, H * 0.98, 3, '#ffd23f', T, 1, { tall: 1.5, bolts: 3 }); iFig('HUNTER', W / 2, H * 0.98, 3, 1, IP.spread, { hForm: 2, glow: '#ffd23f' });
  }],
  // 72.4 - 73.0  SEVON - his sky slash, up into the clouds, a blade of white fire behind him
  [72.4, 73.0, (t, u, T) => {
    i2Sky(['#1a5ad8', '#4a90f0', '#9ccaff']); iCloudBank(H * 0.95, 0.6, t, 30, 72, ['#ffffff', '#e8f4ff', '#cfe4fa'], 12, 0.9);
    const spire = (x, top, w) => { ctx.fillStyle = '#4b5468'; ctx.beginPath(); ctx.moveTo(x - w, H + OY); ctx.lineTo(x - w * 0.2, top + 30); ctx.lineTo(x, top); ctx.lineTo(x + w * 0.25, top + 40); ctx.lineTo(x + w, H + OY); ctx.fill();
      ctx.fillStyle = '#f2f6fb'; ctx.beginPath(); ctx.moveTo(x - w * 0.25, top + 46); ctx.lineTo(x, top); ctx.lineTo(x + w * 0.3, top + 50); ctx.fill(); };
    spire(W * 0.2, H * 0.08, 150); spire(W * 0.84, H * 0.12, 170);
    if (t < 0.32) i2Odm(t, 0, 0.32, [W * 0.2, H * 0.08 + 10], 360, 1.9, 0.6, 1.4, T);
    else i2Odm(t, 0.32, 0.6, [W * 0.84, H * 0.12 + 10], 340, 2.7, 1.5, 1.4, T);
  }],
  // 73.0 - 73.6  SEVON vs THE FLAME KING - Blazing Universe, three cuts - the King spins away
  [73.0, 73.6, (t, u, T) => {
    i2Sky(['#2a6ae0', '#7ab8f4', '#e0f0ff']); iStreaks(-0.4, 30, '#ffffff', 0.4, T, 73, 400, 4);
    const c = i2Combo('SEVON', W * 0.3, H * 0.95, 2.8, 1, ['blazingUniverse', 'sideGround', 'upGround'], t, 0.2, { drift: 40, fig: { glow: '#ffd23f' }, aura: '#ff8a1a', T });
    iSlash(c.hx - 40, c.hy, 180, -1.2 + c.i, 0.4 + c.i, ['#ff3a0a', '#ffb01a', '#fff2a0'][c.i % 3], 1 - clamp(c.hk, 0, 1));
    i2Reel('FLAMEKING', W * 0.68 + c.i * 40, H * 0.95, 2.8, -1, c.hk, { rot: c.i * 0.6 }); i2Hit(c.hx, c.hy, 80, '#ffb01a', c.hk);
  }],
  // 73.6 - 74.2  Hunter - a glare
  [73.6, 74.2, (t, u, T) => { i2Canyon(800, H * 0.6, true); i2Close('HUNTER', T, { s: 6.4, face: -1, pz: IP.cross, hx: W * 0.42, hy: H * 0.42 }); }],
  // 74.2 - 75.4  LANCE racing across the canyon
  [74.2, 75.4, (t, u, T) => {
    if (t < 0.6) { i2Canyon(1000 + t * 1500, H * 0.4, true); const x = lerp(W * 0.3, W * 0.5, t / 0.6); iStreakTrail(x, H * 0.55, x - 400, H * 0.6, '#7fd8ff', 0.8, 20); iFig('LANCE', x, H * 0.6, 0.8, 1, IP.fly); return; }
    i2Canyon(1900, H * 0.5, true); i2Close('LANCE', T, { s: 6, face: 1, pz: IP.punch, hx: W * 0.45, hy: H * 0.45 });
  }],
  // 75.4 - 76.0  Lance and Hunter fly AT each other over the canyon - and COLLIDE
  [75.4, 76.0, (t, u, T) => {
    i2Canyon(2200, H * 0.5, true); iStreaks(-0.35, 30, '#ffffff', 0.5, T, 75, 500, 3);
    const k = iEase.in(Math.min(1, u / 0.8)), lx = lerp(W * 0.1, W * 0.45, k), ly = lerp(H * 0.75, H * 0.42, k), hx = lerp(W * 1.05, W * 0.55, k), hy = lerp(H * 0.2, H * 0.38, k);
    iStreakTrail(lx, ly, lx - 500, ly + 280, '#7fd8ff', 0.9, 26); iStreakTrail(hx, hy, hx + 500, hy - 200, '#4dff6a', 0.9, 26);
    iFig('LANCE', lx, ly + 110, 2.6, 1, k < 0.85 ? IP.fly : IP.punch); iFig('HUNTER', hx, hy + 110, 2.6, -1, k < 0.85 ? IP.fly : IP.punch);
    if (u > 0.8) { const c = iseg(u, 0.8, 1); i2Hit(W * 0.5, H * 0.38, 160, '#ffffff', c); iFlash('#ffffff', 0.6 * (1 - c)); }
  }],
  // 76.0 - 76.6  three faces, right up together - Lance, Hunter, Colbalias
  [76.0, 76.6, (t, u, T) => {
    iGrad([[0, '#c86a3a'], [1, '#f0b880']]); iSpeedLines(W / 2, H / 2, 50, '#ffffff', 0.4, 260, T, 76);
    i2Close('COLBALIAS', T, { s: 5, face: -1, pz: IP.punch, hx: W * 0.8, hy: H * 0.35 });
    i2Close('HUNTER', T, { s: 5.6, face: -1, pz: IP.punch, hx: W * 0.56, hy: H * 0.5 });
    i2Close('LANCE', T, { s: 5.6, face: 1, pz: IP.punch, hx: W * 0.28, hy: H * 0.48 });
  }],
  // 76.6 - 77.2  Hunter in a panel of ink lines
  [76.6, 77.2, (t, u, T) => i2Close('HUNTER', T, { bg: ['#c83a2a', '#ff8a5a'], lines: '#1a0404', la: 0.55, ln: 90, s: 5.6, face: 1, pz: I2P.yell, hy: H * 0.45 })],
  // 77.2 - 77.8  Colbalias - caught in the light
  [77.2, 77.8, (t, u, T) => { i2Close('COLBALIAS', T, { bg: ['#a8a0c8', '#f0f0ff'], lines: '#ffffff', la: 0.5, s: 6, face: -1, pz: IP.hurt, hy: H * 0.42 }); iFlash('#ffffff', 0.4 * (1 - u)); }],
  // 77.8 - 78.4  LANCE goes GOLD
  [77.8, 78.4, (t, u, T) => i2Close('LANCE', T, { bg: ['#ff9a1a', '#ffe27a'], lines: '#ffffff', la: 0.5, s: 4.2, face: 1, pz: I2P.yell, hy: H * 0.32, aura: '#ffd23f', auraA: 1, bolts: 3, lf: 1, tf: true, glow: '#ffd23f' })],
  // 78.4 - 79.0  Hunter roars - pink light
  [78.4, 79.0, (t, u, T) => { iFill('#ff9ad8'); i2Burst(W * 0.6, H * 0.45, ['#ff6ad5', '#ffffff', '#ffd23f'], T, u, 0.9); i2Close('HUNTER', T, { s: 3.6, face: 1, pz: I2P.yell, hx: W * 0.3, hy: H * 0.4, hForm: 2, aura: '#ffd23f' }); }],
  // 79.0 - 79.6  beams crossing
  [79.0, 79.6, (t, u, T) => {
    iGrad([[0, '#2a8a3a'], [1, '#d8ffb0']]);
    iBeam(-OX, H * 0.8, W + OX, H * 0.2, '#4dff6a', 50, T); iBeam(W + OX, H * 0.9, -OX, H * 0.35, '#ffd23f', 40, T + 1);
  }],
  // 79.6 - 80.2  HAILIE, golden - a four-hit combo
  [79.6, 80.2, (t, u, T) => {
    iGrad([[0, '#ffb01a'], [1, '#ff6a1a']]); iSpeedLines(W * 0.6, H * 0.5, 60, '#ffffff', 0.45, 140, T, 79);
    const c = i2Combo('HAILIE', W * 0.32, H * 0.98, 3.0, 1, ['jab', 'jab2', 'jab3', 'sideGround'], t, 0.15, { drift: 20, fig: { glow: '#ffd23f' }, aura: '#ffd23f', T });
    i2Reel('COLBALIAS', W * 0.68 + c.i * 22, H * 0.98, 3.0, -1, c.hk, { tint: '#3a0a0a' }); i2Hit(c.hx, c.hy, 80, '#fff2a0', c.hk);
  }],
  // 80.2 - 80.8  CAPTAIN HEEL - the Falcon Kick, on fire, straight through a clone
  [80.2, 80.8, (t, u, T) => {
    iGrad([[0, '#3a0a04'], [1, '#c84a0a']]); iStreaks(0, 40, '#ffd08a', 0.5, T, 80, 600, 5);
    const k = iEase.in(Math.min(1, u / 0.55)), x = lerp(-W * 0.1, W * 0.6, k);
    iStreakTrail(x, H * 0.62, x - 700, H * 0.62, '#ff6a1a', 1, 70); iAura(x, H * 0.92, 2.8, '#ff6a1a', T, 0.8);
    iFig('AIDEN', x, H * 0.92, 2.8, 1, iMovePose('AIDEN', 'falconKick', 'strike'), { glow: '#ff6a1a', still: true });
    const hk = iseg(u, 0.55, 1); i2Reel('COLBALIAS', W * 0.75 + hk * 260, H * 0.92 - hk * 200, 2.8, -1, u < 0.55 ? -1 : hk, { tint: '#2a0808', rot: hk * 3 }); i2Hit(W * 0.72, H * 0.62, 150, '#ffb01a', hk);
  }],
  // 80.8 - 82.6  HUNTER, golden, under a purple sky - powering higher
  [80.8, 82.6, (t, u, T) => {
    iGrad([[0, '#2a0a4a'], [0.6, '#6a2a8a'], [1, '#ff8a3a']]);
    for (let i = 0; i < 40; i++) { ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.5 * ih(i, 81); ctx.fillRect(ih(i, 82) * W, ih(i, 83) * H * 0.6, 2, 2); } ctx.globalAlpha = 1;
    const s = 2.6 + u * 0.6, x = t < 1.2 ? W * 0.55 : W * 0.4;
    iAura(x, H * 1.0, s, '#ffd23f', T, 1, { tall: 1.3 + u * 0.6, bolts: 3, boltCol: '#ff9aff' }); iFig('HUNTER', x, H * 1.0, s, t < 1.2 ? -1 : 1, iKeys(t, [[0, IP.charge], [1.2, I2P.yell]]), { hForm: 2, glow: '#ffd23f' });
  }],
  // 82.6 - 83.2  LANCE - gold, his eyes
  [82.6, 83.2, (t, u, T) => i2Close('LANCE', T, { bg: ['#ffcf6a', '#ffefc0'], lines: '#ffffff', s: 9, face: 1, pz: IP.ready, hy: H * 0.5, lf: 1, tf: true, eyes: '#e8fbff', eyeS: 1.3 })],
  // 83.2 - 83.8  white
  [83.2, 83.8, (t, u, T) => { iGrad([[0, '#ffb01a'], [1, '#fff0b0']]); i2Burst(W / 2, H / 2, ['#fff2a0', '#ffffff'], T, u, 1.4); }],
  // 83.8 - 84.4  gold + pink lightning - the power, everywhere
  [83.8, 84.4, (t, u, T) => {
    iGrad([[0, '#ff8a1a'], [1, '#ffd23f']]); i2Burst(W / 2, H * 0.6, ['#ffd23f', '#ffffff', '#ff6ad5'], T, u, 1);
    for (let i = 0; i < 6; i++) iBolt(W * ih(i, Math.floor(T * 12)), -10, W * ih(i + 3, Math.floor(T * 12)), H, '#ff6ad5', 4, Math.floor(T * 12) + i);
  }],
  // 84.4 - 85.6  COLBALIAS - a red sun held up over his head, crackling
  [84.4, 85.6, (t, u, T) => {
    iGrad([[0, '#1a0420'], [1, '#6a0a3a']]);
    const x = W * 0.5, y = H * 1.02, s = 3.2, r = 170 + u * 90 + 10 * Math.sin(T * 30), by = H * 0.24;
    iGlow(x, by, r * 1.6, '#ff3a5a', 0.8); iGlow(x, by, r, '#ffd0d8', 1);
    for (let i = 0; i < 8; i++) iBolt(x + (ih(i, Math.floor(T * 15)) - 0.5) * 600, H * 0.2, x + (ih(i + 4, Math.floor(T * 15)) - 0.5) * 900, H * 0.8, '#ff6ad5', 3, Math.floor(T * 15) + i);
    iAura(x, y, s, '#b0001a', T, 0.8); iFig('COLBALIAS', x, y, s, 1, I2P.hold, { glow: '#ff2030' });
  }],
  // 85.6 - 86.2  the sky - a star of light
  [85.6, 86.2, (t, u, T) => { i2Sky(['#3a6ae0', '#8ab8f8', '#e8f2ff']); iCloudBank(H * 0.7, 0.7, t, 40, 85, ['#ffffff', '#eef4ff', '#d8e6fb'], 12, 0.8);
    const k = Math.sin(u * Math.PI); iGlow(W * 0.6, H * 0.35, 200 * k, '#ffffff', 1); ctx.save(); ctx.translate(W * 0.6, H * 0.35); ctx.rotate(0.3); ctx.fillStyle = '#ffffff'; ctx.globalAlpha = k; ctx.fillRect(-300 * k, -3, 600 * k, 6); ctx.fillRect(-3, -200 * k, 6, 400 * k); ctx.restore(); }],
  // 86.2 - 86.8  Lance - a yell
  [86.2, 86.8, (t, u, T) => i2Close('LANCE', T, { bg: ['#3a6ae0', '#ffb0a0'], lines: '#ffffff', la: 0.3, s: 7, face: -1, pz: I2P.yell, hy: H * 0.48, eyes: '#ffffff' })],
  // 86.8 - 87.4  an orange blur
  [86.8, 87.4, (t, u, T) => i2Blur(['#ff8a1a', '#ffd08a', '#7a9a4a', '#ff6a1a'], 0.5, T, 86)],
  // 87.4 - 88.6  DOWN over the canyons again
  [87.4, 88.6, (t, u, T) => { i2Aerial(800 + u * 500, 200 - u * 300, 0.2, 0.55 + u * 0.15, T, 9); iStreaks(1.2, 26, '#ffffff', 0.35, T, 87, 400, 3); }],
  // 88.6 - 89.2  Lance - winding up
  [88.6, 89.2, (t, u, T) => { i2Canyon(3000, H * 0.75); iAura(W * 0.5, H * 1.05, 3.8, '#7fd8ff', T, 0.5); iFig('LANCE', W * 0.5, H * 1.05, 3.8, 1, iLerpPose(IP.ready, IP.windup, iEase.out(u))); }],
  // 89.2 - 90.8  LANCE takes the 5 clones apart, a DIFFERENT finisher for each (a beat apiece, a cut between):
  //   1 a dash punch that blasts it flat out of frame / 2 an uppercut, spinning it off the top / 3 a roundhouse, cartwheeling it away /
  //   4 a point-blank ki blast that burns it to dust / 5 an axe kick from above that slams it into the ground
  [89.2, 90.8, (t, u, T) => i2CloneKills(u, T)],
  // 90.8 - 92.8  the canyon, wide - and Lance streaks in at the end
  [90.8, 92.8, (t, u, T) => {
    i2Canyon(4500, H * 0.6);
    iMesa(W * 0.62, H * 0.95, 380, 560, '#e2b77c', '#a8743f', '#6fae3a', 91);
    if (t > 1.3) { const k = iseg(t, 1.3, 2.0), x = lerp(-100, W * 0.5, k); iStreakTrail(x, H * 0.7, x - 500, H * 0.72, '#7fd8ff', 0.9, 20); iFig('LANCE', x, H * 0.74, 0.8, 1, IP.fly); }
  }],
  // 92.8 - 93.4  LANCE - the blue light gathering in his hands
  [92.8, 93.4, (t, u, T) => {
    i2Close('LANCE', T, { bg: ['#0a2a7a', '#2a6ae0'], lines: '#9fe8ff', la: 0.4, s: 5.6, face: 1, pz: I2P.pull, hx: W * 0.55, hy: H * 0.4, eyes: '#ffffff' });
    iGlow(W * 0.25, H * 0.65, 140 + u * 120 + 20 * Math.sin(T * 40), '#7fd8ff', 1);
  }],
  // 93.4 - 94.0  THE BEAM STRUGGLE - Lance's blue vs Colbalias's red, meeting in the middle... and blue wins
  [93.4, 94.0, (t, u, T) => {
    iGrad([[0, '#04102a'], [1, '#2a0a3a']], 0, 0, W, 0);
    const lP = I2P.push, cP = I2P.push, lx = W * 0.15, cx = W * 0.85, y = H * 0.86, s = 2.8;
    iAura(lx, y, s, '#7fd8ff', T, 0.8, { bolts: 2 }); iAura(cx, y, s, '#b0001a', T + 1, 0.8, { bolts: 2 });
    iFig('LANCE', lx, y, s, 1, lP); iFig('COLBALIAS', cx, y, s, -1, cP, { glow: '#ff2030' });
    const a = iHand('LANCE', lx, y, s, 1, lP), b = iHand('COLBALIAS', cx, y, s, -1, cP);
    const p = 0.5 + 0.06 * Math.sin(T * 9) + iEase.in(u) * 0.38, mx = lerp(a.x, b.x, p), my = lerp(a.y, b.y, p);
    iBeam(a.x, a.y, mx, my, '#7fd8ff', 48, T); iBeam(b.x, b.y, mx, my, '#ff3a3a', 40, T + 0.5);
    const R = 110 + 30 * Math.sin(T * 30); iGlow(mx, my, R * 2, '#c8a0ff', 0.7); iGlow(mx, my, R, '#ffffff', 1);
    for (let i = 0; i < 8; i++) iBolt(mx, my, mx + Math.cos(i * 0.8 + T * 9) * (R + 120), my + Math.sin(i * 0.8 + T * 9) * (R + 90), i % 2 ? '#7fd8ff' : '#ff6a6a', 3, Math.floor(T * 20) + i, 0.35);
    iStreaks(0, 20, '#ffffff', 0.3, T, 93, 500, 3);
  }],
  // 94.0 - 94.6  WHITE
  [94.0, 94.6, (t, u, T) => { iGrad([[0, '#1a5ae0'], [1, '#9fe0ff']]); i2Burst(W * 0.6, H * 0.45, ['#7fd8ff', '#ffffff', '#3a8aff'], T, u, 1.2); }],
  // 94.6 - 95.2  Lance - the push, his whole body behind it
  [94.6, 95.2, (t, u, T) => i2Close('LANCE', T, { bg: ['#1a3aa8', '#ff6a5a'], lines: '#ffffff', la: 0.4, s: 6, face: -1, pz: I2P.push, hx: W * 0.5, hy: H * 0.45, aura: '#7fd8ff', auraA: 0.8, eyes: '#ffffff' })],
  // 95.2 - 95.8  the beam - straight at us
  [95.2, 95.8, (t, u, T) => { iGrad([[0, '#0a4ac8'], [1, '#7fd8ff']]); iSpeedLines(W / 2, H / 2, 60, '#ffffff', 0.5, 100, T, 95); iGlow(W * 0.55, H * 0.5, 260 + u * 500, '#9fe8ff', 1); iGlow(W * 0.55, H * 0.5, 140 + u * 300, '#ffffff', 1); }],
  // 95.8 - 96.4  white-blue - a star
  [95.8, 96.4, (t, u, T) => { iFill('#0a1a5a'); i2Burst(W * 0.55, H * 0.5, ['#7fd8ff', '#ffffff', '#c8a0ff'], T, u, 1.1); }],
  // 96.4 - 97.4  THE BLAST - pink, gold and blue rays, everything
  [96.4, 97.4, (t, u, T) => { iFill('#1a0a3a'); i2Burst(W * 0.5, H * 0.52, ['#ff6ad5', '#ffd23f', '#7fd8ff', '#ffffff'], T, 0.2 + u * 0.5, 1.0); iFlash('#ffffff', iseg(t, 0.75, 1.0) * 0.8); }],
  // 97.4 - 98.0  NIGHT - three lights fall from the sky
  [97.4, 98.0, (t, u, T) => {
    iGrad([[0, '#040a1a'], [1, '#14284a']]);
    for (let i = 0; i < 50; i++) { ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.6 * ih(i, 97); ctx.fillRect(ih(i, 98) * W, ih(i, 99) * H * 0.7, 2, 2); } ctx.globalAlpha = 1;
    for (const [x, col] of [[0.3, '#ff9a8a'], [0.5, '#ffe8a0'], [0.72, '#9fe0ff']]) { const k = iEase.in(iseg(t, 0.0, 0.5)); iStreakTrail(W * x, H * 0.82 * k - 10, W * x, -OY, col, 0.9, 6); iGlow(W * x, H * 0.82 * k, 40, col, 0.9); }
    ctx.fillStyle = '#0a1420'; ctx.beginPath(); ctx.moveTo(-OX, H + OY); for (let x = -OX, i = 0; x <= W + OX; x += 40, i++) ctx.lineTo(x, H * 0.82 - (ih(i, 100) < 0.3 ? 120 : 30) * ih(i, 101)); ctx.lineTo(W + OX, H + OY); ctx.fill();
  }],
  // 98.0 - 107.25  THE TEAM - red sky, the black hills: Hunter steps in, Lance drops in... then the ball, an ink panel... and they all go GOLD
  [98.0, 107.25, (t, u, T) => i2Finale(t, T)],
];
// THE LINEUP: [who, x (0..1), y (0..1, the feet), scale, facing]
const I2_TEAM = [
  ['COLBALIAS', 0.15, 0.8, 2.15, 1], ['OLDMAN', 0.3, 0.79, 2.0, 1], ['SEVON', 0.7, 0.79, 2.1, -1], ['COLTEN', 0.86, 0.8, 2.15, -1],
  ['LANCE', 0.5, 0.86, 2.6, 1],
  ['HUNTER', 0.09, 0.98, 2.4, 1], ['COLBY', 0.25, 0.97, 2.3, 1], ['HAILIE', 0.4, 0.99, 2.0, 1], ['AIDEN', 0.62, 0.97, 2.3, -1], ['FLAMEKING', 0.8, 0.98, 2.4, -1],
];
const I2_TEAM_POSE = { COLBALIAS: IP.cross, HUNTER: IP.cross, LANCE: IP.ready, COLBY: null, OLDMAN: null, COLTEN: iMovePose('COLTEN', 'neutralRanged', 'strike') };
function i2TeamDraw(T, o = {}) {
  for (const [c, x, y, s, face] of I2_TEAM) {
    if (o.skip && o.skip.includes(c)) continue;
    let X = W * x, Y = H * y, pz = I2_TEAM_POSE[c] !== undefined ? (I2_TEAM_POSE[c] || iIdle(c)) : IP.ready;
    if (c === 'LANCE' && o.drop !== undefined && o.drop < 1) { Y -= (1 - iEase.out(o.drop)) * 1100; pz = o.drop < 0.85 ? IP.leap : IP.ready; }
    if (c === 'HUNTER' && o.swing !== undefined) X += (1 - iEase.out(o.swing)) * 600;
    const gold = o.gold ? iseg(o.gold, x * 0.6, x * 0.6 + 0.25) : 0;
    if (gold > 0) { iGlow(X, Y - 55 * s, 70 * s, '#ffd23f', 0.55 * gold, false); iAura(X, Y, s, '#ffd23f', T + x * 10, 0.45 * gold, { sparks: 6 }); }   // (a soft glow behind - NOT a blur on every figure: that tanked the frame rate)
    iFig(c, X, Y, s, face, pz, gold > 0.5 ? I2_GOLD(c) : {});
  }
}
function i2Finale(t, T) {
  // 98.0 - 99.4  the red sky, empty - the black hills
  const red = () => { iGrad([[0, '#d23a24'], [0.7, I2C.red], [1, I2C.red2]]); iVignette(0.45, '60,4,2'); };
  if (t < 1.4) { red(); i2Jag(H * 0.82, T); iFlash('#ffffff', 0.6 * (1 - iseg(t, 0, 0.25))); return; }
  // 99.4 - 104.4  Hunter swings in, close... then THE TEAM - and Lance drops into the middle
  if (t < 6.4) {
    red(); i2Jag(H * 0.82, T);
    const z = 1 + iseg(t, 2.4, 6.4) * 0.04; ctx.save(); ctx.translate(W / 2, H); ctx.scale(z, z); ctx.translate(-W / 2, -H);
    if (t < 2.0) {                                                   // (Hunter, close, arms folded - then the camera pulls back)
      const k = iEase.out(iseg(t, 1.4, 1.75));
      i2TeamDraw(T, { skip: ['LANCE', 'HUNTER'] });
      iCloseUp('HUNTER', 4.6, -1, IP.cross, W * 0.68 + (1 - k) * 700, H * 0.36);
    } else i2TeamDraw(T, { drop: iseg(t, 2.6, 3.0) });
    ctx.restore();
    if (t > 2.95 && t < 3.3) iRing(W * 0.5, H * 0.9, iseg(t, 2.95, 3.3) * 400, 10, '#ffffff', 1 - iseg(t, 2.95, 3.3));   // (he LANDS)
    iFlash('#ffffff', 0.5 * (1 - iseg(t, 1.4, 1.6))); if (t >= 2.0) iFlash('#ffffff', 0.5 * (1 - iseg(t, 2.0, 2.2)));
    return;
  }
  // 104.4 - 104.95  THE BALL, on the red
  if (t < 6.95) { iFill(I2C.red); iVignette(0.5, '70,6,4'); i2Ball(W / 2, H / 2, 150, 1, T * 0.6); iFlash('#ffffff', 0.5 * (1 - iseg(t, 6.4, 6.55))); return; }
  // 104.95 - 105.15  ONE PANEL OF INK - Lance in black on white, the lines rushing in
  if (t < 7.15) { iFill('#ffffff'); iSpeedLines(W / 2, H * 0.45, 80, '#111111', 0.9, 230, T, 105, 7); iFig('LANCE', W / 2, H * 0.95, 3.2, 1, IP.salute, { tint: '#111111', still: true }); return; }
  // 105.15 - 107.25  THE TEAM under the blue sky - and a wave of gold sweeps them all
  i2Sky(['#1d63dc', '#8cc8ff', '#e8f2ff']);
  iMesa(W * 0.06, H * 0.84, 220, 380, '#e2b77c', '#a8743f', '#6fae3a', 82); iMesa(W * 0.96, H * 0.86, 260, 460, '#d5a86d', '#9a6a39', '#6fae3a', 83);
  ctx.fillStyle = '#d8b880'; ctx.fillRect(-OX, H * 0.8, SW, H * 0.2 + OY);
  const g = iseg(t, 7.5, 8.6);
  i2TeamDraw(T, { gold: g > 0 ? g * 1.6 : 0 });
  if (g > 0 && g < 1) { const x = lerp(-OX - 200, W + OX + 200, g); ctx.save(); ctx.globalCompositeOperation = 'lighter';   // (the wave of gold)
    const gr = ctx.createLinearGradient(x - 300, 0, x + 120, 0); gr.addColorStop(0, 'rgba(255,210,63,0)'); gr.addColorStop(0.8, 'rgba(255,230,120,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gr; ctx.fillRect(x - 300, -OY, 420, SH); ctx.restore(); }
  iFlash('#ffffff', 0.7 * (1 - iseg(t, 7.15, 7.4)));
  iFlash('#000000', iseg(t, 8.85, 9.25));
}
const I2_SHAKE = [[89.315, 0.16, 10], [89.635, 0.16, 12], [89.955, 0.16, 10], [90.275, 0.16, 8], [90.595, 0.16, 20], [12.75, 0.4, 10], [51.0, 0.4, 12], [53.25, 0.5, 16], [54.6, 0.6, 14], [57.4, 1.5, 5], [60.2, 3.1, 6], [63.4, 0.5, 14], [64.3, 0.6, 12], [69.4, 0.8, 18],
  [71.2, 0.4, 12], [76.0, 0.6, 10], [79.0, 0.5, 10], [83.2, 0.6, 16], [84.4, 1.2, 6], [93.4, 0.6, 12], [94.0, 0.6, 18], [95.8, 0.6, 16], [96.4, 1.0, 22], [101.0, 0.35, 10]];
INTROS.push({ id: 'chala', src: I2.src, len: I2.len, scenes: I2_SCENES, shake: I2_SHAKE });

// (the game opens on one of the intros - once they're all loaded; this is the last of them)
document.addEventListener('DOMContentLoaded', () => { if (scene === 'home' && home.phase === 'title' && !window.__noIntro && !introDevOff()) startIntro('boot'); });   // (once EVERY file is loaded - so the later intros are in the draw too)   // (straight into an intro - the old startup animation video is cut)   // (?nointro: test / dev loads skip it)
