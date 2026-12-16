// ============================================================================
// INTRO 8 - "ROCK THE DRAGON": our homage to the 90s English dub opening (sounds/battle/intro-rock-the-dragon.mp3),
// cut shot for shot on the song. LANCE is the hero again - the two-finger teleport, the red power-up, the scream,
// and SUPER SAIYAN at the end. The rest of the cast fill in round him:
//    0.0  the INK DRAGON over the dead forest -> its face                   27.75 the OLD MAN sweats -> brawls the FLAME KING on red
//    8.4  the flash -> Lance teleports in -> the blue scream               30.2  Lance, furious -> holds off SEVON and AIDEN at once
//    11.9 Lance powers up RED -> leaps at us                               32.2  COLBY fuses with his scythe -> COLBALIAS roars on the cliff
//    14.5 HUNTER's spinning disc / COLTEN smashes the Flame King          36.75 the glacier: Lance runs, flips, lands on his head
//    18.9 Lance takes on the whole gang -> dodges a flurry -> falls        38.75 SEVON vs COLBY on the red rocks -> COLBALIAS bursts free
//    24.0 lands -> SCREAMS -> the red power-up, full body                  43.6  HAILIE / 45.2 AIDEN tears through a jet / 50 the run
//    51.4 HUNTER's green blast / 53 COLBY powers up in space / 53.75 the Flame King / 54 Sevon drops in
//    55.2 the whole cast, DOODLE BROTHERS -> Lance goes SUPER SAIYAN in the middle of them
// ============================================================================
const R8 = { src: 'sounds/battle/intro-rock-the-dragon.mp3', len: 60.25 };
const R8C = { kaio: '#ff2a2a', gold: '#ffd23f', ink: '#141018' };

// ---------------- THE KIT ----------------
// a bare, twisted DEAD TREE in silhouette: a trunk that forks and forks again (x, base, h = its height)
function r8DeadTree(x, base, h, seed, col) {
  ctx.save(); ctx.strokeStyle = col; ctx.lineCap = 'round';
  const br = (x0, y0, an, len, w, d) => {
    const x1 = x0 + Math.cos(an) * len, y1 = y0 + Math.sin(an) * len, bend = (ih(d * 13 + seed, Math.round(x0)) - 0.5) * len * 0.5;
    ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2 + bend, (y0 + y1) / 2, x1, y1); ctx.stroke();
    if (d <= 0) return;
    const n = ih(seed, d * 7 + Math.round(y0)) < 0.35 ? 3 : 2;
    for (let k = 0; k < n; k++) br(x1, y1, an + (k - (n - 1) / 2) * 0.75 + (ih(seed + k, d) - 0.5) * 0.5, len * (0.62 + ih(k, seed + d) * 0.2), w * 0.6, d - 1);
  };
  br(x, base, -Math.PI / 2 + (ih(seed, 1) - 0.5) * 0.35, h * 0.36, h * 0.055, 4);
  ctx.restore();
}
// a CROWD of heads and shoulders along the bottom, in silhouette
function r8Crowd(y, col, seed, n = 24) {
  ctx.fillStyle = col;
  for (let i = 0; i < n; i++) { const x = -OX + (i + 0.5) * (SW / n) + (ih(i, seed) - 0.5) * 30, r = 15 + ih(i, seed + 1) * 9, yy = y + ih(i, seed + 2) * 18;
    ctx.beginPath(); ctx.arc(x, yy - r * 2.3, r, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.ellipse(x, yy, r * 2.1, r * 1.3, 0, Math.PI, 0); ctx.fill(); }
  ctx.fillRect(-OX, y, SW, H + OY - y);
}
// a red KAIOKEN blaze: a big aura plus a screen of red flame tongues licking up (a = how much)
function r8Blaze(x, y, s, T, a = 1, tall = 1.4) {
  iAura(x, y, s, R8C.kaio, T, a, { tall, wide: 1.4, bolts: 2, boltCol: '#ffb0a0', inner: '#ff9a8a', sparks: 18 });
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 14; i++) { const ph = (T * 1.6 + ih(i, 811)) % 1, px = x + (ih(i, 812) - 0.5) * 300 * s, py = y - ph * 260 * s, r = (40 + ih(i, 813) * 50) * s * (1 - ph * 0.5);
    ctx.globalAlpha = a * 0.35 * (1 - ph); ctx.fillStyle = '#ff2a1a'; ctx.beginPath(); ctx.moveTo(px - r * 0.4, py); ctx.quadraticCurveTo(px, py - r * 2.2, px + r * 0.4, py); ctx.fill(); }
  ctx.restore();
}
// a DESERT of mesas under a big sky (pan slides them)
function r8Desert(pan, sky = ['#16a6ee', '#62d0ff', '#d6f4ff'], hz = H * 0.66, ground = ['#e8a050', '#b8662a']) {
  iGrad([[0, sky[0]], [0.6, sky[1]], [1, sky[2]]]);
  for (let i = 0; i < 6; i++) { const x = ((i * 290 - pan * 0.4) % 1740 + 1740) % 1740 - 230, y = H * (0.12 + ih(i, 821) * 0.22); ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.ellipse(x, y, 120 + ih(i, 822) * 90, 22, 0, 0, Math.PI * 2); ctx.ellipse(x + 50, y - 14, 70, 22, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#9a7a8a'; ctx.beginPath(); ctx.moveTo(-OX, hz); for (let x = -OX; x <= W + OX; x += 40) ctx.lineTo(x, hz - 30 - 40 * Math.abs(Math.sin((x + pan * 0.2) * 0.004)) - 20 * ih(Math.round((x + pan * 0.2) / 40), 823)); ctx.lineTo(W + OX, hz); ctx.fill();
  for (let i = 0; i < 5; i++) { const x = ((i * 360 + 80 - pan * 0.7) % 1800 + 1800) % 1800 - 260; iMesa(x, hz + 20, 90 + ih(i, 824) * 70, 140 + ih(i, 825) * 170, '#d9a06a', '#9a6436', '#5f9a34', i + 3); }
  const g = ctx.createLinearGradient(0, hz, 0, H); g.addColorStop(0, ground[0]); g.addColorStop(1, ground[1]); ctx.fillStyle = g; ctx.fillRect(-OX, hz, SW, H + OY - hz);
  ctx.fillStyle = 'rgba(120,60,20,0.35)'; for (let i = 0; i < 14; i++) { const x = ((ih(i, 826) * 1600 - pan) % 1600 + 1600) % 1600 - 160; ctx.beginPath(); ctx.ellipse(x, hz + 30 + ih(i, 827) * (H - hz - 40), 30 + ih(i, 828) * 50, 6, 0, 0, Math.PI * 2); ctx.fill(); }
}
// a rugged storm-sky plain at dusk (navy sky, a white band of cloud, red rock)
function r8Dusk(pan = 0, hz = H * 0.7) {
  iGrad([[0, '#06142e'], [0.5, '#1f4f8a'], [0.78, '#cfe6ff'], [1, '#e8b080']]);
  ctx.fillStyle = 'rgba(255,255,255,0.8)'; for (let i = 0; i < 7; i++) { const x = ((i * 240 - pan * 0.3) % 1680 + 1680) % 1680 - 200; ctx.beginPath(); ctx.ellipse(x, hz - 70 + ih(i, 831) * 30, 200, 26, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#7a4a3a'; ctx.beginPath(); ctx.moveTo(-OX, hz); for (let x = -OX; x <= W + OX; x += 50) ctx.lineTo(x, hz - 18 - 26 * ih(Math.round((x + pan * 0.5) / 50), 832)); ctx.lineTo(W + OX, hz); ctx.fill();
  const g = ctx.createLinearGradient(0, hz, 0, H); g.addColorStop(0, '#c87a40'); g.addColorStop(1, '#6a3418'); ctx.fillStyle = g; ctx.fillRect(-OX, hz, SW, H + OY - hz);
}
// the GLACIER: ice cliffs, blue cracks, snow
function r8Glacier(T, z = 1) {
  iGrad([[0, '#1a8ae8'], [0.5, '#7ac8ff'], [1, '#e8f8ff']]);
  ctx.save(); ctx.translate(W / 2, H * 0.62); ctx.scale(z, z); ctx.translate(-W / 2, -H * 0.62);
  for (let i = -2; i < 16; i++) { const x = i * 100, top = H * (0.12 + ih(i, 841) * 0.16), w = 100;
    const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, '#ffffff'); g.addColorStop(0.6, '#cfefff'); g.addColorStop(1, '#5fb8f0'); ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(x, H * 0.62); ctx.lineTo(x + 6, top + 20); ctx.lineTo(x + w * 0.4, top); ctx.lineTo(x + w * 0.8, top + 14); ctx.lineTo(x + w + 4, H * 0.62); ctx.fill();
    ctx.fillStyle = 'rgba(20,110,200,0.55)'; for (let j = 0; j < 3; j++) { const cx = x + 18 + j * 28 + ih(i, 842 + j) * 10; ctx.fillRect(cx, top + 40 + ih(i, 845 + j) * 40, 5 + ih(i, 848 + j) * 6, H * 0.62 - top - 60); } }
  ctx.fillStyle = '#ffffff'; ctx.fillRect(-OX, H * 0.62, SW, H);
  ctx.fillStyle = 'rgba(120,190,240,0.5)'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.ellipse(ih(i, 849) * W, H * 0.66 + ih(i, 850) * H * 0.3, 90 + ih(i, 851) * 90, 8, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
// the RED ROCK arena: carved orange rock with arched doorways under a burning sky
function r8RedRocks(pan, hz = H * 0.8) {
  iGrad([[0, '#a81808'], [0.6, '#ff4a12'], [1, '#ff9a3a']]);
  for (let i = 0; i < 6; i++) { const x = ((i * 300 - pan * 0.6) % 1800 + 1800) % 1800 - 250, w = 200 + ih(i, 861) * 120, top = H * (0.15 + ih(i, 862) * 0.3);
    ctx.fillStyle = '#c85a14'; ctx.strokeStyle = '#5a1a04'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x, hz); ctx.bezierCurveTo(x - 20, top + 80, x + w * 0.2, top - 30, x + w * 0.5, top); ctx.bezierCurveTo(x + w * 0.8, top - 20, x + w + 30, top + 90, x + w, hz); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e88a2a'; ctx.beginPath(); ctx.ellipse(x + w * 0.38, top + 60, w * 0.2, 30, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4a0e04'; const dx = x + w * 0.55, dy = top + (hz - top) * 0.45, dw = w * 0.16; ctx.beginPath(); ctx.moveTo(dx - dw, dy + 70); ctx.lineTo(dx - dw, dy); ctx.arc(dx, dy, dw, Math.PI, 0); ctx.lineTo(dx + dw, dy + 70); ctx.fill(); }
  const g = ctx.createLinearGradient(0, hz, 0, H); g.addColorStop(0, '#d06a1c'); g.addColorStop(1, '#7a2a08'); ctx.fillStyle = g; ctx.fillRect(-OX, hz, SW, H + OY - hz);
  ctx.strokeStyle = 'rgba(90,26,4,0.5)'; ctx.lineWidth = 3; for (let i = 0; i < 12; i++) { const x = ((i * 140 - pan) % 1680 + 1680) % 1680 - 200; ctx.beginPath(); ctx.moveTo(x, hz + 10); ctx.lineTo(x - 80, H + OY); ctx.stroke(); }
}
// a STARFIELD
function r8Space(T, seed = 870) {
  iGrad([[0, '#02040e'], [0.6, '#0a1a4a'], [1, '#1a3a8a']]);
  for (let i = 0; i < 140; i++) { const tw = 0.5 + 0.5 * Math.sin(T * 3 + i); ctx.fillStyle = `rgba(255,255,255,${0.4 + 0.6 * tw * ih(i, seed)})`; const sz = ih(i, seed + 1) < 0.1 ? 3 : 1.6; ctx.fillRect(-OX + ih(i, seed + 2) * SW, -OY + ih(i, seed + 3) * SH, sz, sz); }
}
// the night plain: deep blue, a few clouds, a flat horizon
function r8Night(T, pan = 0) {
  iGrad([[0, '#020818'], [0.55, '#0a2a6a'], [1, '#164a9a']]);
  ctx.fillStyle = 'rgba(40,90,170,0.7)'; for (let i = 0; i < 6; i++) { const x = ((i * 300 - pan - T * 40) % 1800 + 1800) % 1800 - 250, y = H * (0.45 + ih(i, 881) * 0.4); ctx.beginPath(); ctx.ellipse(x, y, 260, 40, 0, 0, Math.PI * 2); ctx.ellipse(x + 90, y - 20, 130, 30, 0, 0, Math.PI * 2); ctx.fill(); }
}
// a FIGHTER JET, side on (lavender) - x, y = its middle; torn = 0..1 how badly it's been ripped open
function r8Jet(x, y, s, torn = 0, T = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineJoin = 'round'; ctx.strokeStyle = '#2a2448'; ctx.lineWidth = 4;
  ctx.fillStyle = '#b8a8e8'; ctx.beginPath(); ctx.moveTo(-640, 10); ctx.quadraticCurveTo(-560, -60, -380, -70); ctx.lineTo(420, -80); ctx.lineTo(560, -230); ctx.lineTo(640, -230); ctx.lineTo(600, -70); ctx.lineTo(660, -40); ctx.lineTo(640, 50); ctx.lineTo(-420, 60); ctx.closePath(); ctx.fill(); ctx.stroke();   // fuselage + tail fin
  ctx.fillStyle = '#9a88d0'; ctx.beginPath(); ctx.moveTo(-120, 20); ctx.lineTo(260, 20); ctx.lineTo(420, 120); ctx.lineTo(120, 110); ctx.closePath(); ctx.fill(); ctx.stroke();                   // the wing
  ctx.fillStyle = '#6a7ad0'; ctx.beginPath(); ctx.moveTo(-480, -50); ctx.quadraticCurveTo(-400, -150, -250, -130); ctx.lineTo(-180, -72); ctx.closePath(); ctx.fill(); ctx.stroke();        // the canopy
  ctx.strokeStyle = 'rgba(42,36,72,0.5)'; ctx.lineWidth = 2; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(-300 + i * 80, -70); ctx.lineTo(-300 + i * 80, 55); ctx.stroke(); }
  ctx.fillStyle = '#d81a2a'; for (const [px, py] of [[-330, -30], [160, -40], [600, -150]]) { ctx.beginPath(); ctx.moveTo(px, py - 12); ctx.lineTo(px + 14, py + 8); ctx.lineTo(px - 14, py + 8); ctx.fill(); }
  if (torn > 0) {                                                  // the RIP: a jagged black gash from the middle back, sparks inside
    const L = 700 * torn; ctx.fillStyle = '#1a1430'; ctx.beginPath(); ctx.moveTo(-200, -40);
    for (let i = 0; i <= 12; i++) ctx.lineTo(-200 + L * i / 12, -60 - ih(i, 891) * 24); for (let i = 12; i >= 0; i--) ctx.lineTo(-200 + L * i / 12, 30 + ih(i, 892) * 24); ctx.fill();
    ctx.fillStyle = '#ffd84a'; for (let i = 0; i < 10; i++) if (ih(i, Math.floor(T * 12)) < torn) ctx.fillRect(-200 + ih(i, 893) * L, -40 + ih(i, 894) * 70, 6, 6);
    ctx.fillStyle = '#9a88d0'; for (let i = 0; i < 8; i++) { const px = -200 + ih(i, 895) * L, py = -90 - ih(i, 896) * 60 * torn; ctx.save(); ctx.translate(px, py - ((T * 120) % 200)); ctx.rotate(T * 4 + i); ctx.fillRect(-14, -6, 28, 12); ctx.restore(); }
  }
  ctx.restore();
}
// ---- THE ONE-ON-ONES: nine places, nine fights, half a second each ----
// each place: draws its world and returns the floor y the two stand on
const R8_SPOTS = {
  wing(T) {          // on top of a FIGHTER JET, above the clouds
    iGrad([[0, '#0a5ac8'], [1, '#8ad0ff']]); iCloudBank(H * 0.9, 0.7, T, -1400, 1181, ['#ffffff', '#e0f0ff', '#b8d8ff'], 12);
    iStreaks(0, 18, '#ffffff', 0.5, T, 1182, 500, 4); r8Jet(W * 0.48, H * 1.02, 1.5, 0, T); return H * 0.9;
  },
  neon(T) {          // a ROOFTOP in a neon city at night
    iGrad([[0, '#0a0420'], [1, '#3a0a4a']]);
    for (let i = 0; i < 16; i++) { const x = i * 90 - 40, h = 160 + ih(i, 1191) * 300, w = 70 + ih(i, 1192) * 40; ctx.fillStyle = '#140a2a'; ctx.fillRect(x, H * 0.78 - h, w, h);
      for (let j = 0; j < 14; j++) if (ih(i * 20 + j, 1193 + Math.floor(T * 2)) < 0.4) { ctx.fillStyle = j % 3 ? '#ff4ad8' : '#4af0ff'; ctx.fillRect(x + 8 + (j % 3) * 20, H * 0.78 - h + 14 + Math.floor(j / 3) * 26, 10, 12); } }
    const fl = 0.7 + 0.3 * (ih(Math.floor(T * 9), 1194) < 0.85); iGlow(W * 0.72, H * 0.22, 220, '#ff2ad0', 0.5 * fl, false);
    ctx.save(); ctx.font = `bold 64px ${CG_FONT}`; ctx.textAlign = 'center'; ctx.shadowColor = '#ff2ad0'; ctx.shadowBlur = 30; ctx.fillStyle = `rgba(255,170,240,${fl})`; ctx.fillText('NOODLES', W * 0.72, H * 0.25); ctx.restore();
    ctx.fillStyle = '#2a1a3a'; ctx.fillRect(-OX, H * 0.86, SW, H); ctx.fillStyle = '#4af0ff'; ctx.fillRect(-OX, H * 0.86, SW, 4); return H * 0.88;
  },
  volcano(T) {       // the RIM of a volcano, lava below
    iGrad([[0, '#1a0204'], [0.6, '#6a0a04'], [1, '#ff5a0a']]);
    ctx.fillStyle = '#ff7a1a'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(W * (0.1 + i * 0.22), H * 0.92, 200, 30 + 8 * Math.sin(T * 3 + i), 0, 0, Math.PI * 2); ctx.fill(); }
    iGlow(W / 2, H * 0.95, 600, '#ff6a0a', 0.6, false); iMotes(50, '#ffb04a', 0.9, T, 1201, 30, -160, 4);
    ctx.fillStyle = '#1a0a08'; ctx.beginPath(); ctx.moveTo(-OX, H * 0.9); ctx.lineTo(W * 0.2, H * 0.84); ctx.lineTo(W * 0.8, H * 0.84); ctx.lineTo(W + OX, H * 0.9); ctx.lineTo(W + OX, H + OY); ctx.lineTo(-OX, H + OY); ctx.fill(); return H * 0.86;
  },
  ship(T) {          // the deck of a PIRATE SHIP at sunset
    iGrad([[0, '#3a1a5a'], [0.5, '#ff6a4a'], [1, '#ffd08a']]); iGlow(W * 0.7, H * 0.55, 160, '#ffe08a', 0.9);
    i2Ocean(H * 0.62, T, '#1a2a6a', '#e87a5a');
    ctx.save(); ctx.translate(W / 2, H); ctx.rotate(Math.sin(T * 2) * 0.03); ctx.translate(-W / 2, -H);   // (rocking)
    ctx.fillStyle = '#5a2a10'; ctx.fillRect(W * 0.14, -OY, 26, H * 0.85); ctx.fillStyle = '#f0e0c0'; ctx.beginPath(); ctx.moveTo(W * 0.16, H * 0.05); ctx.quadraticCurveTo(W * 0.32, H * 0.25, W * 0.16, H * 0.55); ctx.fill();
    ctx.fillStyle = '#1a1a1a'; ctx.beginPath(); ctx.arc(W * 0.22, H * 0.26, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a4a1a'; ctx.fillRect(-OX, H * 0.82, SW, H); ctx.strokeStyle = '#4a2008'; ctx.lineWidth = 3; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-OX, H * (0.86 + i * 0.05)); ctx.lineTo(W + OX, H * (0.86 + i * 0.05)); ctx.stroke(); }
    ctx.fillStyle = '#5a2a10'; ctx.fillRect(-OX, H * 0.76, SW, 14); for (let x = 0; x < W; x += 70) ctx.fillRect(x, H * 0.76, 10, H * 0.06);
    ctx.restore(); return H * 0.86;
  },
  asteroid(T) {      // a ROCK floating in space, a ringed planet behind
    r8Space(T, 1211);
    const px = W * 0.75, py = H * 0.3; const g = ctx.createRadialGradient(px - 60, py - 60, 20, px, py, 170); g.addColorStop(0, '#ffd8a0'); g.addColorStop(1, '#a85a2a'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, 170, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,230,190,0.8)'; ctx.lineWidth = 10; ctx.beginPath(); ctx.ellipse(px, py, 300, 50, -0.3, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#6a6a7a'; ctx.beginPath(); ctx.ellipse(W / 2, H * 1.1, W * 0.6, H * 0.26, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#4a4a5a'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(W * (0.15 + i * 0.14), H * 0.96, 30, 8, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#7a7a8a'; for (let i = 0; i < 6; i++) { const x = ((ih(i, 1212) * W + T * 80) % (W + 200)) - 100, y = H * (0.1 + ih(i, 1213) * 0.5); ctx.beginPath(); ctx.arc(x, y, 8 + ih(i, 1214) * 18, 0, Math.PI * 2); ctx.fill(); }
    return H * 0.88;
  },
  falls(T) {         // a ledge in front of a WATERFALL
    iGrad([[0, '#2a8a5a'], [1, '#0a3a2a']]);
    ctx.fillStyle = '#c8f0ff'; ctx.fillRect(W * 0.3, -OY, W * 0.4, H); ctx.fillStyle = '#7ad0f0'; for (let i = 0; i < 14; i++) { const x = W * 0.3 + i * W * 0.4 / 14, y = ((T * 900 + ih(i, 1221) * 700) % 900) - 200; ctx.fillRect(x, y, 10, 160); }
    ctx.fillStyle = '#1a4a2a'; ctx.fillRect(-OX, -OY, W * 0.3 + OX, H + OY); ctx.fillRect(W * 0.7, -OY, W * 0.3 + OX, H + OY);
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.arc(W * (0.3 + ih(i, 1222) * 0.4), H * 0.86 + Math.sin(T * 4 + i) * 8, 50 + ih(i, 1223) * 40, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#4a4a3a'; ctx.fillRect(-OX, H * 0.88, SW, H); return H * 0.9;
  },
  bamboo(T) {        // a BAMBOO forest by moonlight, leaves blowing through
    iGrad([[0, '#061a1a'], [1, '#1a4a3a']]); iGlow(W * 0.5, H * 0.25, 140, '#f0f8e0', 0.8);
    for (let i = 0; i < 18; i++) { const x = ih(i, 1231) * W, w = 14 + ih(i, 1232) * 18, d = ih(i, 1233); ctx.fillStyle = d < 0.5 ? '#0e3a2a' : '#2a6a3a'; ctx.fillRect(x, -OY, w, H + OY); ctx.fillStyle = 'rgba(0,0,0,0.35)'; for (let y = 40; y < H; y += 110) ctx.fillRect(x, y + d * 60, w, 5); }
    ctx.fillStyle = '#8ad04a'; for (let i = 0; i < 24; i++) { const x = ((ih(i, 1234) * W - T * 400) % W + W) % W, y = ((ih(i, 1235) * H + T * 120) % H); ctx.save(); ctx.translate(x, y); ctx.rotate(T * 4 + i); ctx.beginPath(); ctx.ellipse(0, 0, 10, 3, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
    ctx.fillStyle = '#1a2a1a'; ctx.fillRect(-OX, H * 0.88, SW, H); return H * 0.9;
  },
  glacier(T) { r8Glacier(T, 1.1); return H * 0.86; },
  storm(T) {         // the tip of a SPIRE in a thunderstorm
    iGrad([[0, '#0a0a14'], [1, '#3a3a5a']]);
    const fr = Math.floor(T * 6); if (ih(fr, 1241) < 0.5) { iFlash('#c8d0ff', 0.3); iBolt(W * (0.1 + ih(fr, 1242) * 0.8), -OY, W * (0.1 + ih(fr, 1243) * 0.8), H * 0.6, '#d8e0ff', 5, fr); }
    ctx.strokeStyle = 'rgba(160,170,220,0.35)'; ctx.lineWidth = 2; for (let i = 0; i < 60; i++) { const x = ((ih(i, 1244) * W + T * 300) % W), y = ((ih(i, 1245) * H + T * 1400) % H); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 10, y + 40); ctx.stroke(); }   // rain
    ctx.fillStyle = '#14141e'; ctx.beginPath(); ctx.moveTo(W * 0.15, H + OY); ctx.lineTo(W * 0.3, H * 0.86); ctx.lineTo(W * 0.7, H * 0.86); ctx.lineTo(W * 0.85, H + OY); ctx.fill(); return H * 0.87;
  },
};
// [start, place, attacker, victim, move, flash colour, attacker's look]
const R8_SPOT_CUTS = [[0, 'wing', 'HAILIE', 'HUNTER', 'dashAttack', '#ff4d6d'], [0.5, 'neon', 'SEVON', 'COLTEN', 'sideGround', '#ff8a1a'], [1.0, 'volcano', 'FLAMEKING', 'AIDEN', 'sideGround', '#ffb01a'],
  [1.55, 'ship', 'AIDEN', 'OLDMAN', 'roundhouse', '#ff6a1a'], [2.05, 'asteroid', 'OLDMAN', 'FLAMEKING', 'omThunderPalm', '#8fe3ff'], [2.6, 'falls', 'COLTEN', 'SEVON', 'sideGround', '#46e05a', { fist: true, hot: true }],
  [3.1, 'bamboo', 'COLBY', 'HAILIE', 'sideGround', '#ff3b3b'], [3.55, 'glacier', 'HUNTER', 'SEVON', 'upGround', '#4dff6a'], [4.05, 'storm', 'LANCE', 'COLBALIAS', 'meteorFist', '#7fd8ff']];
const R8_SPOTS_LEN = 4.55;
function r8Spots(t, T) {
  let i = 0; while (i < R8_SPOT_CUTS.length - 1 && t >= R8_SPOT_CUTS[i + 1][0]) i++;
  const [t0, where, A, B, mv, col, fig] = R8_SPOT_CUTS[i], end = i < R8_SPOT_CUTS.length - 1 ? R8_SPOT_CUTS[i + 1][0] : R8_SPOTS_LEN, per = end - t0, tt = t - t0, face = i % 2 ? -1 : 1, s = 2.5;
  const fy = R8_SPOTS[where](T);
  const hk = (tt / per - 0.4) / 0.45, punch = hk > 0 ? 0.1 * Math.max(0, 1 - hk * 2) : 0;                                   // the camera PUNCHES in on the hit
  ctx.save(); ctx.translate(W / 2, fy - 80); ctx.scale(1 + punch, 1 + punch); ctx.translate(-W / 2, -(fy - 80));
  r8Beat(A, B, W / 2 - face * 70 * s, fy, s, face, mv, tt, per, { col, fig, lift: mv === 'upGround' ? 80 : 0 });
  ctx.restore();
  if (tt < 0.05) iFlash('#ffffff', 0.7 * (1 - tt / 0.05));
  if (hk > 0 && hk < 0.15) iFlash(col, 0.35);
}
// CRYSTALS: pale blue shards (x, base) - burst = 0..1 thrown outward
function r8Crystals(cx, base, n, sz, burst, seed, T) {
  for (let i = 0; i < n; i++) { const an = -Math.PI / 2 + (ih(i, seed) - 0.5) * 2.4, d = burst * (200 + ih(i, seed + 1) * 500), x = cx + (ih(i, seed + 2) - 0.5) * sz * 2 + Math.cos(an) * d, y = base - ih(i, seed + 3) * sz * 0.6 + Math.sin(an) * d + burst * burst * 300, r = sz * (0.25 + ih(i, seed + 4) * 0.4);
    ctx.save(); ctx.translate(x, y); ctx.rotate((ih(i, seed + 5) - 0.5) * 1.2 + burst * T * (ih(i, seed + 6) - 0.5) * 8);
    ctx.fillStyle = i % 3 ? '#cfe6ff' : '#8ab8ff'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -r * 1.6); ctx.lineTo(r * 0.5, 0); ctx.lineTo(0, r * 0.4); ctx.lineTo(-r * 0.5, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
}
// THE DODGE: whole fighters lunge at Lance from alternating sides (per seconds each) - he leans right out of the way
const R8_DODGE = [['SEVON', 'sideGround'], ['AIDEN', 'jab2'], ['FLAMEKING', 'sideGround'], ['COLBALIAS', 'hookKick'], ['HAILIE', 'dashAttack']];
const R8P_SLIP = pose({ lean: -0.62, bob: -18, armA: [0.6, -1.7], armB: [0.3, -1.9], legA: [0.3, 0.8], legB: [-0.9, 0.7] });   // leaning back, guard up
function r8Dodge(t, T) {
  iGrad([[0, '#04102a'], [0.75, '#1a4a8a'], [1, '#2a5aa0']]); iSpeedLines(W / 2, H * 0.5, 34, '#5a8ad8', 0.25, 340, T, 1021);
  ctx.fillStyle = '#0a1a3a'; ctx.fillRect(-OX, H * 0.9, SW, H);
  const per = 0.35, i = Math.floor(t / per), k = (t - i * per) / per, side = i % 2 ? 1 : -1, [ch, mv] = R8_DODGE[i % R8_DODGE.length], s = 3.3, y = H * 0.97;
  const slip = iEase.out(clamp((k - 0.22) / 0.18, 0, 1)) * (1 - iEase.io(clamp((k - 0.75) / 0.25, 0, 1)));   // (slips just before it lands, back up after)
  const lx = W / 2 - side * 60 * slip, pz = iLerpPose(IP.ready, R8P_SLIP, slip);
  if (slip > 0.2) for (let g = 1; g <= 2; g++) iFig('LANCE', lx + side * g * 28, y, s, side, iLerpPose(IP.ready, R8P_SLIP, slip * (1 - g * 0.3)), { still: true, alpha: 0.18 / g });   // afterimages
  iFig('LANCE', lx, y, s, side, pz, { still: true });
  i2Combo(ch, W / 2 + side * 330, y, s, -side, [mv], k * per, per, { lunge: 30, fig: { sheathed: false } });
  if (k > 0.38 && k < 0.6) { ctx.save(); ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = 1 - (k - 0.38) / 0.22; ctx.lineWidth = 4; for (let n = 0; n < 4; n++) { ctx.beginPath(); ctx.moveTo(W / 2 + side * 90, y - 200 - n * 26); ctx.lineTo(W / 2 - side * 170, y - 210 - n * 26); ctx.stroke(); } ctx.restore(); }   // the whiff
}
// a FIGHT between two of the cast on the duel engine (their real move strings)
function r8Fight(A, B, x, y, s, T, t0, a = 0, b = 0, figA = {}, figB = {}) {
  if (typeof c7Duel !== 'function') return;
  const seq = (ch, n) => ch === 'COLBY' ? [['nair', 0.3], ['sideGround', 0.3], ['upGround', 0.4]] : K7[ch][n % K7[ch].length];
  c7Duel({ ch: A, fig: figA }, { ch: B, fig: figB }, x, y, s, T, t0, [[0, seq(A, a)], [1, seq(B, b)]], { gap: 96 });
}
// a quick ONE-HIT beat: ch attacks with move `mv`, the victim reels (t = time into the beat, per = its length)
function r8Beat(ch, vs, x, y, s, face, mv, t, per, o = {}) {
  const c = i2Combo(ch, x, y, s, face, [mv], t, per, { lunge: 26, reach: 70, fig: o.fig, aura: o.aura, T: o.T });
  i2Reel(vs, c.X + face * (o.gap ?? 92) * s, y, s, -face, c.hk, { slide: Math.max(0, c.hk) * 50 * s, lift: Math.max(0, c.hk) * (o.lift || 0) * s });
  if (c.hk > 0) i2Hit(c.hx, c.hy, 40 * s, o.col || '#ffffff', c.hk * 1.4);
  return c;
}
// the finale's LINE-UP: the whole cast across the frame, Lance in the middle
const R8_TEAM = [['SEVON', -0.4, 1, 0.92], ['COLBALIAS', -0.31, 1, 1.0], ['OLDMAN', -0.21, 1, 0.98], ['HAILIE', -0.12, 1, 0.94], ['HUNTER', 0.12, -1, 0.94], ['AIDEN', 0.21, -1, 0.98], ['COLTEN', 0.31, -1, 1.0], ['FLAMEKING', 0.4, -1, 0.92]];
function r8Team(T, s, y, o = {}) {
  for (const [ch, dx, face, k] of R8_TEAM) iFig(ch, W / 2 + dx * W * (o.spread || 1), y + (1 - k) * 60, s * k, face, ch === 'OLDMAN' ? OM_STANCE : iIdle(ch), { ...(o.fig || {}) });
}

// ---------------- POSES ----------------
const R8P = {
  brace: pose({ lean: 0.18, bob: -24, armA: [0.55, -1.95], armB: [0.35, -2.05], legA: [1.05, 0.95], legB: [-1.0, 0.95] }),   // crouched, arms crossed - powering up
  spreadLeap: pose({ lean: -0.1, bob: -4, armA: [2.1, 0.3], armB: [-2.1, -0.3], legA: [0.9, 1.3], legB: [-0.5, 1.2] }),
  disc: pose({ lean: -0.08, bob: -6, armA: [3.05, -0.15], armB: [0.4, -0.5], legA: [0.6, 0.3], legB: [-0.55, 0.3] }),
  throwDisc: pose({ lean: 0.35, bob: -8, armA: [1.4, 0.05], armB: [-0.5, -0.6], legA: [0.85, 0.3], legB: [-0.7, 0.25] }),
  run: pose({ lean: 0.4, bob: -6, armA: [1.2, -1.3], armB: [-0.9, -0.9], legA: [1.1, 0.6], legB: [-0.8, 0.9] }),
  run2: pose({ lean: 0.4, bob: -10, armA: [-0.9, -0.9], armB: [1.2, -1.3], legA: [-0.8, 0.9], legB: [1.1, 0.6] }),
  duck: pose({ bob: -26, lean: 0.55, legA: [1.25, 2.3], legB: [0.55, 2.0], armA: [1.0, -1.9], armB: [0.6, -1.9] }),   // the in-game DUCK (crouching)
  ball: pose({ lean: 0.08, bob: -6, armA: [1.3, -0.5], armB: [1.1, -0.75], legA: [0.55, 0.3], legB: [-0.5, 0.3] }),   // two hands cupping a ball of ki
  point: pose({ lean: 0.05, bob: 0, armA: [1.62, 0], armB: [0.2, -0.3], legA: [0.3, 0.05], legB: [-0.3, 0.05] }),
  drop: pose({ lean: 0.1, bob: 0, armA: [2.6, -0.6], armB: [-0.6, -0.5], legA: [0.3, 0.9], legB: [-0.4, 0.5] }),
};
const r8Run = (T, rate = 7) => iLerpPose(R8P.run, R8P.run2, 0.5 + 0.5 * Math.sin(T * rate));

// ---------------- THE SCENES ----------------
const R8_SCENES = [
  // 0.0 - 6.04  THE INK DRAGON coils over a dead forest, a crowd watching in silhouette (a slow push in)
  [0, 6.04, (t, u, T) => {
    iGrad([[0, '#020c08'], [0.45, '#0e4a2e'], [0.75, '#3aa87a'], [1, '#0a2a1a']]);
    ctx.save(); ctx.translate(W / 2, H * 0.4); const z = 1 + u * 0.16; ctx.scale(z, z); ctx.translate(-W / 2, -H * 0.4);
    introDragon(T, 0.95, W * 0.52, H * 0.2);
    for (let i = 0; i < 4; i++) { ctx.fillStyle = `rgba(150,255,190,${0.1 + i * 0.03})`; ctx.beginPath(); ctx.ellipse(W / 2 + Math.sin(T * 0.4 + i) * 160, H * (0.55 + i * 0.07), 900, 40, 0, 0, Math.PI * 2); ctx.fill(); }   // the mist
    for (let i = 0; i < 8; i++) r8DeadTree(-60 + i * 200 + ih(i, 921) * 80, H * 1.02, H * (0.7 + ih(i, 922) * 0.45), 930 + i, i % 2 ? '#0c2a3a' : '#10384a');
    ctx.restore();
    r8Crowd(H * 0.93, '#04100a', 940);
    iVignette(0.6); iFlash('#000', 1 - t / 0.4);
  }],
  // 6.04 - 8.04  its FACE, straight down the lens
  [6.04, 8.04, (t, u, T) => {
    iGrad([[0, '#06140a'], [1, '#0c2a14']]);
    introDragon(T, 1.7 + u * 0.15, W / 2, H * 0.46);
    iVignette(0.5);
  }],
  // 8.04 - 8.42  black
  [8.04, 8.42, () => iFill('#000')],
  // 8.42 - 9.96  THE FLASH - a white burst, dark spikes rushing in, beams of gold light
  [8.42, 9.96, (t, u, T) => {
    iFill('#ffffff');
    const k = clamp(t / 0.35, 0, 1);
    if (k < 1) { iSpeedLines(W / 2, H / 2, 14, '#2a2a2a', 1 - k, 240 + k * 300, T, 951, 14); iRing(W / 2, H / 2, 700 - k * 300, 8, '#555555', 1 - k); }
    ctx.save(); ctx.globalCompositeOperation = 'multiply';
    for (let i = 0; i < 5; i++) { const x = W * (0.3 + i * 0.12) + Math.sin(T * 2 + i) * 30, a = clamp((t - 0.25 - i * 0.12) / 0.3, 0, 1) * (1 - clamp((t - 1.2) / 0.3, 0, 1)); const g = ctx.createLinearGradient(x - 40, 0, x + 40, 0);
      g.addColorStop(0, 'rgba(255,240,150,0)'); g.addColorStop(0.5, `rgba(255,220,80,${a})`); g.addColorStop(1, 'rgba(255,240,150,0)'); ctx.fillStyle = g; ctx.fillRect(x - 40, -OY, 80, SH); }
    ctx.restore();
  }],
  // 9.96 - 10.96  LANCE TELEPORTS IN - he flickers into being out of the light, then he's there
  [9.96, 10.96, (t, u, T) => {
    iGrad([[0, '#1a6ad8'], [0.7, '#7ac8ff'], [1, '#d8f0ff']]); iCloudBank(H * 0.86, 0.8, T, -40, 1251, ['#ffffff', '#e0f0ff', '#b8d8ff'], 10);
    const k = clamp(t / 0.45, 0, 1), on = k >= 1 || ih(Math.floor(t * 30), 1252) < k, x = W / 2, y = H * 1.08, s = 4.2;
    if (k < 1) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 9; i++) { const lx = x + (ih(i, 1253 + Math.floor(t * 24)) - 0.5) * 220; ctx.globalAlpha = 0.6 * (1 - k); ctx.fillStyle = '#e8fbff'; ctx.fillRect(lx, -OY, 6 + ih(i, 1254) * 10, SH); } ctx.restore(); iGlow(x, H * 0.5, 300, '#bfefff', 0.8 * (1 - k)); }
    if (on) { iAura(x, y, s, '#7fd8ff', T, 0.35 * (1 - u), { sparks: 6 }); iFig('LANCE', x + (k < 1 ? (ih(Math.floor(t * 30), 1255) - 0.5) * 30 : 0), y, s, 1, IP.ready, { alpha: k < 1 ? 0.6 : 1, glow: k < 1 ? '#bfefff' : undefined }); }
    iVignette(0.3);
  }],
  // 10.96 - 11.85  the BLUE SCREAM - a negative flash, all in blue
  [10.96, 11.85, (t, u, T) => {
    iFill('#ffffff');
    i2Close('LANCE', T, { s: 7.5, hy: H * 0.42, pz: { ...IP.roar, lean: -0.3 }, face: -1 });
    ctx.save(); ctx.globalCompositeOperation = 'difference'; iFill('#ffffff'); ctx.globalCompositeOperation = 'multiply'; iFill('#3a8cff'); ctx.restore();
    iSpeedLines(W / 2, H * 0.42, 50, '#ffffff', 0.55, 240, T, 961);
  }],
  // 11.85 - 13.62  LANCE POWERS UP RED - crouched, arms crossed, the blaze engulfing him then pulling in
  [11.85, 13.62, (t, u, T) => {
    iGrad([[0, '#7ad0e8'], [0.55, '#f0c8d8'], [1, '#c87a5a']]);
    ctx.fillStyle = '#d88aa0'; ctx.beginPath(); ctx.moveTo(-OX, H * 0.62); ctx.lineTo(W * 0.55, H * 0.36); ctx.lineTo(W * 0.85, H * 0.42); ctx.lineTo(W + OX, H * 0.5); ctx.lineTo(W + OX, H * 0.7); ctx.lineTo(-OX, H * 0.7); ctx.fill();   // the pink range
    iMesa(W * 0.12, H * 0.72, 240, 300, '#c89a6a', '#8a5a3a', '#6a7a3a', 961);
    ctx.fillStyle = '#9a6a4a'; ctx.fillRect(-OX, H * 0.7, SW, H);
    const s = 3.4, x = W / 2, y = H * 0.98;
    r8Blaze(x, y, s, T, 1, 1.6);
    iFig('LANCE', x, y, s, 1, R8P.brace, { glow: R8C.kaio, blur: 30 });
    iFlash('#ff2a1a', 0.55 * (1 - iEase.out(u)));                       // (the red washes over the whole frame, then draws in to him)
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; iSpeedLines(x, y - 120, 30, '#ff6a5a', 0.35 * (1 - u), 200, T, 962, 12); ctx.restore();
  }],
  // 13.62 - 14.45  he LEAPS at us, arms flung wide, a volcano smoking behind
  [13.62, 14.45, (t, u, T) => {
    iGrad([[0, '#0a1a40'], [0.5, '#2a6aa8'], [1, '#c8d8f0']]);
    ctx.fillStyle = '#6a6a9a'; ctx.beginPath(); ctx.moveTo(W * 0.2, H * 0.78); ctx.lineTo(W * 0.46, H * 0.42); ctx.lineTo(W * 0.54, H * 0.42); ctx.lineTo(W * 0.85, H * 0.78); ctx.fill();   // the volcano
    for (let i = 0; i < 7; i++) { ctx.fillStyle = i % 2 ? '#3a8ac8' : '#5aa8e0'; ctx.beginPath(); ctx.ellipse(W / 2 + (i - 3) * 140, H * 0.2 + Math.abs(i - 3) * 14, 170, 50, 0, 0, Math.PI * 2); ctx.fill(); }   // the cloud spreading off the top
    ctx.fillStyle = '#4a7ab8'; ctx.fillRect(W * 0.47, H * 0.22, W * 0.06, H * 0.22);
    ctx.fillStyle = '#7a5a3a'; ctx.fillRect(-OX, H * 0.78, SW, H);
    const k = iEase.in(u), s = 0.9 + k * 4.6;
    iFig('LANCE', W / 2, H * (0.82 + k * 0.95), s, 1, iLerpPose(IP.spread, R8P.spreadLeap, clamp(u * 2, 0, 1)), { still: true });
  }],
  // 14.45 - 15.08  a blur across the sky - HUNTER whips past
  [14.45, 15.08, (t, u, T) => {
    iGrad([[0, '#1ab8f0'], [1, '#e8fbff']]); iCloudBank(H * 0.72, 0.9, T, -900, 971);
    iFig('HUNTER', lerp(-200, W + 200, iEase.io(u)), H * 0.6, 2.4, 1, IP.fly, { still: true, rot: 0.2 });
    iStreaks(0, 30, '#ffffff', 0.7, T, 972, 600, 8); iFlash('#ffffff', 0.7 - u * 1.4);
  }],
  // 15.08 - 16.38  HUNTER on the mesas: a spinning DISC of ki held overhead... and thrown
  [15.08, 16.38, (t, u, T) => {
    r8Desert(t * 20);
    const x = W * 0.42, y = H * 0.94, s = 2.4, th = clamp((t - 0.95) / 0.2, 0, 1), pz = iLerpPose(R8P.disc, R8P.throwDisc, iEase.out(th));
    iFig('HUNTER', x, y, s, 1, pz);
    const h = iHand('HUNTER', x, y, s, 1, R8P.disc), dk = clamp(t / 0.5, 0, 1), dx = th > 0 ? h.x + iEase.in(th) * 900 : h.x, dy = th > 0 ? h.y - 40 + th * 140 : h.y - 46 * s;
    ctx.save(); ctx.translate(dx, dy); ctx.rotate(T * 30); const R = 70 * dk; iGlow(0, 0, R * 1.8, '#4dff6a', 0.8);
    ctx.fillStyle = '#d8ffe0'; ctx.beginPath(); ctx.ellipse(0, 0, R, R * 0.22, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#4dff6a'; ctx.lineWidth = 3; for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.ellipse(0, 0, R * i / 4, R * 0.22 * i / 4, 0, 0, Math.PI * 2); ctx.stroke(); } ctx.restore();
  }],
  // 16.38 - 16.58  white
  [16.38, 16.58, (t, u, T) => { iFill('#ffffff'); iStreaks(-0.2, 20, '#c8e8ff', 0.8, T, 981, 700, 10); }],
  // 16.58 - 17.67  COLTEN braced in front of a dust cloud - the FLAME KING bursts out at him... and eats the POWER FIST
  [16.58, 17.67, (t, u, T) => {
    iGrad([[0, '#14a8e8'], [1, '#bfeaff']]);
    for (let i = 0; i < 8; i++) { const r = 160 + ih(i, 991) * 120; ctx.fillStyle = i % 2 ? '#f4e8d0' : '#e8d8b8'; ctx.beginPath(); ctx.arc(W * (0.62 + ih(i, 992) * 0.38), H * (0.3 + ih(i, 993) * 0.5), r, 0, Math.PI * 2); ctx.fill(); }   // the dust cloud
    ctx.fillStyle = '#5a8a3a'; ctx.beginPath(); ctx.ellipse(W * 0.4, H * 1.05, W * 0.6, H * 0.22, 0, Math.PI, 0); ctx.fill();
    const hitT = 0.9, hk = (t - hitT) / 0.3;
    if (hk < 0) { const k = clamp(t / hitT, 0, 1), s = 0.4 + 2.2 * iEase.in(k); iFig('FLAMEKING', lerp(W * 0.72, W * 0.5, k), lerp(H * 0.6, H * 0.95, k), s, -1, IP.fly, { still: true }); }
    else i2Reel('FLAMEKING', W * 0.6, H * 0.97, 2.6, -1, hk, { slide: hk * 200 });
    const pz = hk < 0 ? iMovePose('COLTEN', 'sideGround', 'wind') : iMovePose('COLTEN', 'sideGround', 'strike');
    iFig('COLTEN', W * 0.24, H * 1.15, 3.6, 1, pz, { fist: true, hot: true, still: true });
    if (hk >= 0) i2Hit(W * 0.52, H * 0.66, 90, '#46e05a', hk);
  }],
  // 17.67 - 17.88  he's knocked flying, dust and stones
  [17.67, 17.88, (t, u, T) => {
    iGrad([[0, '#14a8e8'], [1, '#bfeaff']]);
    iFig('FLAMEKING', lerp(W * 0.6, -100, u), lerp(H * 0.6, H * 0.1, u), 2.2, 1, IP.hurt, { still: true, rot: -u * 2 });
    ctx.fillStyle = '#3a2a1a'; for (let i = 0; i < 20; i++) ctx.fillRect(W * (0.5 + ih(i, 1001) * 0.5) - u * 300, H * (0.4 + ih(i, 1002) * 0.6) - u * ih(i, 1003) * 200, 8, 8);
    iStreaks(-0.4, 20, '#ffffff', 0.6, T, 1004, 500, 6);
  }],
  // 17.88 - 18.71  across the sky, two specks COLLIDE - and we rush in on the clash
  [17.88, 18.71, (t, u, T) => {
    iGrad([[0, '#14b0f0'], [1, '#8adcff']]);
    ctx.fillStyle = '#6a7a3a'; ctx.beginPath(); ctx.moveTo(-OX, H); for (let x = -OX; x <= W + OX; x += 60) ctx.lineTo(x, H * 0.86 - 30 * Math.abs(Math.sin(x * 0.01))); ctx.lineTo(W + OX, H + OY); ctx.fill();
    const z = 0.6 + iEase.in(u) * 3.2, cx = W / 2, cy = H * 0.42;
    iFig('COLTEN', cx - 34 * z, cy + 70 * z, z, 1, iMovePose('COLTEN', 'jab', 'strike'), { fist: true, still: true });
    iFig('FLAMEKING', cx + 34 * z, cy + 70 * z, z, -1, iMovePose('FLAMEKING', 'jab', 'strike'), { still: true });
    i2Hit(cx, cy + 10 * z, 30 * z, '#ffd23f', (t * 4) % 1);
  }],
  // 18.71 - 18.88  white
  [18.71, 18.88, (t, u, T) => { iFill('#ffffff'); iStreaks(0.5, 24, '#9ad8ff', 0.8, T, 1011, 800, 10); }],
  // 18.88 - 20.96  LANCE TAKES ON THE GANG - one beat each, the camera jumping round him
  [18.88, 20.96, (t, u, T) => {
    const per = 0.415, i = Math.min(4, Math.floor(t / per)), tt = t - i * per;
    const beats = [['SEVON', 'jab', 1, 2.6], ['AIDEN', 'highKick', -1, 3.0], ['FLAMEKING', 'dashAttack', 1, 2.3], ['COLBALIAS', 'upGround', -1, 3.2], ['SEVON', 'kick1', 1, 2.8]];
    const [vs, mv, face, s] = beats[i];
    r8Dusk(i * 400 + tt * 200);
    r8Beat('LANCE', vs, W / 2 - face * 30 * s, H * 0.98, s, face, mv, tt, per, { col: '#7fd8ff', lift: mv === 'upGround' ? 90 : 0 });
    if (tt < 0.05) iFlash('#ffffff', 0.6);
  }],
  // 20.96 - 22.71  LANCE SLIPS A FLURRY - the gang come at him one after another, from both sides, and miss every time
  [20.96, 22.71, (t, u, T) => r8Dodge(t, T)],
  // 22.71 - 23.70  sent TUMBLING through shattered ki
  [22.71, 23.7, (t, u, T) => {
    iGrad([[0, '#0a3a7a'], [1, '#4aa8e8']]);
    ctx.strokeStyle = 'rgba(10,30,80,0.6)'; ctx.lineWidth = 30; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(W * 0.2, H * 1.3, 380 + i * 110, -1.4, -0.2); ctx.stroke(); }
    ctx.fillStyle = '#e8f0ff'; for (let i = 0; i < 18; i++) { const an = ih(i, 1031) * 2 - 1, d = 100 + ih(i, 1032) * 400 + t * 300, x = W * 0.25 + Math.cos(an) * d, y = H * 0.4 + Math.sin(an) * d; ctx.save(); ctx.translate(x, y); ctx.rotate(an); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(80 + ih(i, 1033) * 120, -12); ctx.lineTo(60, 14); ctx.fill(); ctx.restore(); }
    iGlow(W * 0.25, H * 0.4, 220, '#ffffff', 0.8);
    iFig('LANCE', lerp(W * 0.35, W * 0.7, u), lerp(H * 0.45, H * 0.8, u), 2.0, 1, IP.hurt, { still: true, rot: u * 5 });
  }],
  // 23.70 - 23.92  black - a speck falling
  [23.7, 23.92, (t, u, T) => { iFill('#000'); iFig('LANCE', W / 2, H * (0.2 + u * 0.15), 0.7, 1, IP.hurt, { still: true, rot: 3.1 }); }],
  // 23.92 - 24.71  he LANDS - crouched, rocks bursting
  [23.92, 24.71, (t, u, T) => {
    iGrad([[0, '#2a8ac8'], [0.6, '#e8f0f8'], [1, '#c8b8a0']]);
    ctx.fillStyle = '#b88a5a'; ctx.beginPath(); ctx.moveTo(W * 0.62, H); ctx.quadraticCurveTo(W * 0.7, H * 0.4, W + OX, H * 0.35); ctx.lineTo(W + OX, H + OY); ctx.fill();
    ctx.fillStyle = '#8a6a4a'; ctx.fillRect(-OX, H * 0.86, SW, H);
    const k = clamp(t / 0.28, 0, 1), y = lerp(-H * 0.2, H * 0.96, iEase.in(k));
    iFig('LANCE', W * 0.46, y, 2.8, 1, k < 1 ? IP.flyUp : IP.kneel, { still: true });
    if (k >= 1) { const d = (t - 0.28) / 0.5; ctx.fillStyle = `rgba(200,170,130,${0.8 * (1 - d)})`; for (let i = 0; i < 10; i++) { ctx.beginPath(); ctx.arc(W * 0.46 + (i - 4.5) * 50 * (1 + d), H * 0.94 - ih(i, 1041) * 40 * d, 40 + d * 30, 0, Math.PI * 2); ctx.fill(); } }
  }],
  // 24.71 - 25.20  he SCREAMS
  [24.71, 25.2, (t, u, T) => i2Close('LANCE', T, { bg: ['#020a1a', '#0a2a5a'], s: 6.5 + u, hy: H * 0.5, pz: { ...IP.roar, lean: -0.2 }, lines: '#ffffff', la: 0.2 })],
  // 25.20 - 25.60  ...and the red takes him
  [25.2, 25.6, (t, u, T) => { i2Close('LANCE', T, { bg: ['#ffffff', '#ffd0d0'], s: 7.5, hy: H * 0.5, pz: { ...IP.roar, lean: -0.25 }, lines: '#ff2a2a', la: 0.6, ln: 70, lr: 200, glow: R8C.kaio, blur: 30 }); iFlash('#ff2a1a', u * 0.8); }],
  // 25.60 - 27.00  a red STORM of streaks
  [25.6, 27.0, (t, u, T) => { i2Blur(['#ff4a4a', '#ffd0d0', '#ff2a2a', '#ffffff'], Math.PI / 2 - 0.15, T, 1051); }],
  // 27.00 - 27.75  THE RED POWER-UP, full body - rocks lifting off the ground
  [27.0, 27.75, (t, u, T) => {
    iGrad([[0, '#0a0208'], [0.7, '#3a0a14'], [1, '#6a1a1a']]);
    ctx.fillStyle = '#2a0a0a'; for (let i = 0; i < 26; i++) { const ph = (T * 0.8 + ih(i, 1061)) % 1, x = -OX + ih(i, 1062) * SW, y = H - ph * H * 1.1, r = 3 + ih(i, 1063) * 9; ctx.fillRect(x, y, r, r); }
    const s = 3.0 + u * 0.4, x = W / 2, y = H * 0.98;
    r8Blaze(x, y, s, T, 1, 2.0);
    iFig('LANCE', x, y, s, 1, IP.roar, { glow: R8C.kaio, blur: 36 });
  }],
  // 27.75 - 28.42  the OLD MAN, sweating it - two quick close-ups
  [27.75, 28.42, (t, u, T) => {
    const a = t < 0.3;
    i2Close('OLDMAN', T, { bg: a ? ['#0a2a1a', '#1a4a3a'] : ['#0a0a2a', '#2a2a6a'], s: a ? 10 : 11.5, face: a ? 1 : -1, hx: a ? W * 0.45 : W * 0.55, hy: H * 0.56, pz: { ...OM_STANCE, lean: 0.05 } });
    if (!a) { ctx.fillStyle = '#9adcff'; ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 4; const x = W * 0.4, y = H * 0.28 + (t - 0.3) * 60; ctx.beginPath(); ctx.moveTo(x, y - 30); ctx.quadraticCurveTo(x + 22, y + 10, x, y + 20); ctx.quadraticCurveTo(x - 22, y + 10, x, y - 30); ctx.fill(); ctx.stroke(); }   // a bead of sweat
  }],
  // 28.42 - 30.17  ...then the OLD MAN brawls the FLAME KING on red
  [28.42, 30.17, (t, u, T) => {
    iGrad([[0, '#2a0a3a'], [0.35, '#ff2a3a'], [0.8, '#ff6a8a'], [1, '#ffffff']]);
    ctx.fillStyle = '#3a0a2a'; for (let i = 0; i < 5; i++) { const x = W * (0.05 + i * 0.22); ctx.fillRect(x, -OY, 30, H * 0.7); ctx.beginPath(); ctx.moveTo(x - 20, H * 0.7); ctx.lineTo(x + 50, H * 0.7); ctx.lineTo(x + 15, H * 0.62); ctx.fill(); }
    const close = t > 0.85;
    r8Fight('OLDMAN', 'FLAMEKING', W / 2, H * (close ? 1.12 : 0.92), close ? 3.4 : 2.3, T, 28.42, 0, 0);
    iVignette(0.4, '60,0,20');
  }],
  // 30.17 - 31.08  LANCE, furious
  [30.17, 31.08, (t, u, T) => i2Close('LANCE', T, { bg: ['#000000', '#1a0a0a'], s: 7 + u * 0.6, hy: H * 0.48, aura: R8C.kaio, auraA: 0.5, eyes: '#ff6a5a', pz: { ...IP.ready, lean: 0.12 } })],
  // 31.08 - 31.40  a cyan flash
  [31.08, 31.4, (t, u, T) => { i2Close('LANCE', T, { bg: ['#bff6ff', '#38c8f0'], s: 7.6, hy: H * 0.48, tint: '#e8fcff', lines: '#ffffff', la: 0.8 }); }],
  // 31.40 - 31.70  closer, through red light
  [31.4, 31.7, (t, u, T) => i2Close('LANCE', T, { bg: ['#ff3a2a', '#ffb0a0'], s: 9, hy: H * 0.5, lines: '#ffffff', la: 0.5, ln: 60, pz: { ...IP.ready, lean: 0.18 } })],
  // 31.70 - 32.20  LANCE in the middle, a pillar of ki - SEVON and AIDEN lunge in from both sides
  [31.7, 32.2, (t, u, T) => {
    iFill(t < 0.25 ? '#04040a' : '#dff6ff');
    const x = W / 2, y = H * 0.9, s = 2.2;
    iAura(x, y, s, '#9adcff', T, 1, { tall: 2.2, wide: 1.3, bolts: 3 });
    iFig('LANCE', x, y, s, 1, IP.charge, { glow: '#bfefff', blur: 24 });
    const k = iEase.out(clamp(t / 0.3, 0, 1));
    iFig('SEVON', lerp(-80, W * 0.24, k), y - 80, s, 1, iMovePose('SEVON', 'dashAttack', 'strike'), { still: true, sheathed: false });
    iFig('AIDEN', lerp(W + 80, W * 0.76, k), y - 40, s, -1, iMovePose('AIDEN', 'dashAttack', 'strike'), { still: true });
  }],
  // 32.20 - 34.70  THE FUSION: COLBY's scythe burns red in his hands... then pours INTO him
  [32.2, 34.7, (t, u, T) => {
    iGrad([[0, '#06020a'], [0.6, '#2a0612'], [1, '#5a0a1a']]);
    const melt = clamp((t - 1.1) / 1.1, 0, 1), s = 3.6 + u * 2.2, pz = iIdle('COLBY'), h0 = iHead('COLBY', 0, 0, s, 1, pz), x = W * 0.5 - h0.x, y = H * 0.36 - h0.y;   // (his face held up in the top third, closing in)
    ctx.save(); ctx.globalCompositeOperation = 'lighter';                                     // dark-red ribbons spiralling in on him
    for (let i = 0; i < 10; i++) { const an = T * (2 + u * 4) + i * 0.628, r = (520 - 380 * u) * (0.7 + 0.3 * ih(i, 1171)); ctx.strokeStyle = i % 2 ? '#ff2a3a' : '#8a0a1a'; ctx.globalAlpha = 0.35 + 0.4 * u; ctx.lineWidth = 6 + 10 * u;
      ctx.beginPath(); ctx.arc(W / 2, H * 0.45, r, an, an + 1.2 + u); ctx.stroke(); }
    ctx.restore();
    const hd = iHead('COLBY', x, y, s, 1, pz), h = iHand('COLBY', x, y, s, 1, pz);
    if (melt < 1) iFig('COLBY', x, y, s, 1, pz, { still: true, alpha: 1 });                        // (the scythe in his normal colours)
    if (melt > 0) iFig('COLBY', x, y, s, 1, OM_STANCE, { still: true, noScythe: true, glow: '#ff2a3a', blur: 20 + 40 * melt, alpha: melt });
    iGlow(h.x, h.y, (90 + 120 * Math.sin(T * 9) ** 2) * (1 - melt * 0.5), '#ff2a3a', 0.5 + 0.5 * u);                       // the blade burning
    ctx.save(); ctx.globalCompositeOperation = 'lighter';                                     // ...flowing up his arm, into his chest
    for (let i = 0; i < 26; i++) { const ph = (T * 1.8 + ih(i, 1172)) % 1, k = ph * melt; if (melt <= 0) break;
      const px = lerp(h.x + (ih(i, 1173) - 0.5) * 260, hd.x, k), py = lerp(h.y + (ih(i, 1174) - 0.5) * 260, hd.y + hd.r * 2, k);
      ctx.globalAlpha = melt * (1 - ph); ctx.fillStyle = i % 3 ? '#ff3a4a' : '#ffffff'; ctx.beginPath(); ctx.arc(px, py, 6 + 8 * (1 - ph), 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
    iEyes(hd, 1, '#ff2020', melt, 1.4);
    iVignette(0.5 + 0.3 * u, '40,0,0');
    iFlash('#ffffff', clamp((t - 2.25) / 0.25, 0, 1));
  }],
  // 34.70 - 36.75  ...and COLBALIAS rises out of the light on the cliff at night - ROARING, red lightning off him
  [34.7, 36.75, (t, u, T) => {
    iGrad([[0, '#040a1a'], [0.6, '#0a3a5a'], [1, '#2a8aa8']]);
    ctx.fillStyle = '#0a2a4a'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(W * (0.1 + i * 0.22), H * 0.1 + ih(i, 1071) * 40, 220, 50, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#7a4a3a'; ctx.beginPath(); ctx.ellipse(W * 0.04, H * 0.78, 260, 120, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c88a5a'; ctx.strokeStyle = '#3a1a0a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(W * 0.15, H + OY); ctx.quadraticCurveTo(W * 0.3, H * 0.8, W / 2, H * 0.78); ctx.quadraticCurveTo(W * 0.7, H * 0.8, W * 0.85, H + OY); ctx.fill(); ctx.stroke();   // the cliff top
    const rise = iEase.out(clamp(t / 0.5, 0, 1)), roar = clamp((t - 0.45) / 0.3, 0, 1), y = H * 0.82, s = 3.2;
    iAura(W / 2, y, s, '#ff2020', T, 0.6 + 0.4 * roar, { tall: 1.8, wide: 1.5, bolts: 3, boltCol: '#ff8080' });
    iFig('COLBALIAS', W / 2, y + (1 - rise) * 200, s, 1, iLerpPose(IP.charge, IP.roar, roar), { glow: '#ff2020', blur: 30 });
    if (roar > 0.5) { iRing(W / 2, H * 0.45, 160 + ((t * 600) % 500), 6, '#ff8080', 0.35); iEyes(iHead('COLBALIAS', W / 2, y, s, 1, IP.roar), 1, '#ff2020', 1, 1.2); }
    iFlash('#ffffff', 1 - t / 0.35);
  }],
  // 36.75 - 37.75  THE GLACIER - LANCE races at us, ice exploding behind him
  [36.75, 37.75, (t, u, T) => {
    r8Glacier(T, 1 + u * 0.06);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 10; i++) iGlow(W * (0.3 + ih(i, 1081) * 0.4), H * (0.2 + ih(i, 1082) * 0.3) - u * 60, 120 + i * 10, '#cfefff', 0.4); ctx.restore();
    iFig('LANCE', W * 0.5, H * (0.66 + u * 0.2), 0.8 + u * 1.4, 1, r8Run(T, 20), { still: true });
  }],
  // 37.75 - 38.12  ...he VAULTS over us
  [37.75, 38.12, (t, u, T) => { r8Glacier(T, 1.3); iFig('LANCE', W * 0.5, lerp(H * 1.6, H * 0.4, u), 5.5, 1, IP.leap, { still: true, rot: -u * 1.4 }); }],
  // 38.12 - 38.75  ...and lands on his head - upside down, seeing stars
  [38.12, 38.75, (t, u, T) => {
    r8Glacier(T, 1.5); ctx.save(); ctx.translate(W / 2, H * 0.5); ctx.rotate(Math.PI + Math.sin(T * 6) * 0.08); ctx.translate(-W / 2, -H * 0.5);
    const hd = iCloseUp('LANCE', 6, 1, IP.hurt, W / 2, H * 0.5); ctx.restore();
    ctx.fillStyle = '#ffd23f'; for (let i = 0; i < 5; i++) { const an = T * 5 + i * 1.256; ctx.save(); ctx.translate(W / 2 + Math.cos(an) * 130, H * 0.66 + Math.sin(an) * 30); ctx.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 7 : 16, a = k * Math.PI / 5; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.fill(); ctx.restore(); }
  }],
  // 38.75 - 40.75  SEVON vs COLBY on the red rocks - katana against scythe
  [38.75, 40.75, (t, u, T) => {
    const late = t > 1.0;
    r8RedRocks(t * 60 + (late ? 500 : 0));
    r8Fight('SEVON', 'COLBY', W / 2, H * (late ? 1.04 : 0.95), late ? 2.9 : 2.3, T, 38.75, 0, 0);
  }],
  // 40.75 - 41.10  SEVON, close - a bead of sweat
  [40.75, 41.1, (t, u, T) => {
    i2Close('SEVON', T, { bg: ['#1a0a04', '#5a2a0a'], s: 7.5, hy: H * 0.5, face: -1, pz: { ...IP.ready, lean: 0.05 } });
    ctx.fillStyle = '#9adcff'; ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 4; const x = W * 0.58, y = H * 0.3 + t * 80; ctx.beginPath(); ctx.moveTo(x, y - 30); ctx.quadraticCurveTo(x + 22, y + 10, x, y + 20); ctx.quadraticCurveTo(x - 22, y + 10, x, y - 30); ctx.fill(); ctx.stroke();
  }],
  // 41.10 - 42.20  COLBY roars back, light streaking off him
  [41.1, 42.2, (t, u, T) => {
    i2Close('COLBY', T, { bg: ['#ff6a1a', '#ff2a1a'], s: 7 + u * 0.8, hy: H * 0.48, pz: { ...IP.roar, lean: -0.2 }, aura: '#ff3b3b', auraA: 0.5 });
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; iStreaks(-0.6, 30, '#fff0d0', 0.6, T, 1091, 700, 12); ctx.restore();
  }],
  // 42.20 - 43.60  a PILLAR of light from a crystal field... COLBALIAS bursts out of it
  [42.2, 43.6, (t, u, T) => {
    iGrad([[0, '#1a1a4a'], [0.6, '#5a2a6a'], [1, '#c83a5a']]);
    ctx.fillStyle = '#2a1a3a'; for (const [x, w, h] of [[0.12, 260, 0.5], [0.88, 300, 0.56]]) { ctx.beginPath(); ctx.moveTo(W * x - w / 2, H); ctx.lineTo(W * x - w * 0.6, H * (1 - h)); ctx.quadraticCurveTo(W * x, H * (1 - h) - 60, W * x + w * 0.6, H * (1 - h)); ctx.lineTo(W * x + w / 2, H); ctx.fill(); }
    const burst = clamp((t - 0.25) / 0.6, 0, 1), close = t > 0.8, s = close ? 3.4 : 2.0, y = H * (close ? 1.1 : 0.8);
    if (t < 0.3) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(W / 2 - 120, 0, W / 2 + 120, 0); g.addColorStop(0, 'rgba(255,120,200,0)'); g.addColorStop(0.5, 'rgba(255,200,240,0.95)'); g.addColorStop(1, 'rgba(255,120,200,0)'); ctx.fillStyle = g; ctx.fillRect(W / 2 - 120, -OY, 240, H * 0.8 + OY); ctx.restore(); }
    else { iAura(W / 2, y, s, '#ff2a2a', T, 0.9, { tall: 1.6, wide: 1.4, bolts: 2 }); iFig('COLBALIAS', W / 2, y, s, 1, IP.roar, { glow: '#ff2a2a', blur: 30 }); }
    r8Crystals(W / 2, H * 0.82, 26, close ? 120 : 70, burst, 1101, T);
    if (t > 0.25 && t < 0.4) iFlash('#ffffff', 1 - (t - 0.25) / 0.15);
  }],
  // 43.60 - 44.90  HAILIE, curled in a ball, spinning across the night... then she unfurls
  [43.6, 44.9, (t, u, T) => {
    r8Night(T, t * 300);
    if (t < 1.05) { const k = t / 1.05, x = lerp(W * 0.2, W * 0.62, k), y = H * 0.82 - Math.sin(k * Math.PI) * H * 0.42;
      for (let g = 1; g <= 3; g++) { const kg = Math.max(0, k - g * 0.04); iFig('HAILIE', lerp(W * 0.2, W * 0.62, kg), H * 0.82 - Math.sin(kg * Math.PI) * H * 0.42, 2.6, 1, R8P.duck, { still: true, rot: kg * Math.PI * 4, alpha: 0.2 / g, glow: '#ff4d6d' }); }
      iFig('HAILIE', x, y, 2.6, 1, R8P.duck, { still: true, rot: k * Math.PI * 4 }); }     // (two full flips in her DUCK)
    else iFig('HAILIE', W * 0.62, H * 0.82, 2.6, 1, iLerpPose(R8P.duck, IP.ready, iEase.out(clamp((t - 1.05) / 0.15, 0, 1))), { glow: '#ff4d6d' });
  }],
  // 44.90 - 45.15  LANCE cups a blazing ball of ki
  [44.9, 45.15, (t, u, T) => {
    r8Night(T); const x = W * 0.42, y = H * 1.15, s = 4.2; iFig('LANCE', x, y, s, 1, R8P.ball, { still: true });
    const a = iHand('LANCE', x, y, s, 1, R8P.ball), b = iHand('LANCE', x, y, s, 1, R8P.ball, 'b'), bx = (a.x + b.x) / 2 + 20, by = (a.y + b.y) / 2;
    iGlow(bx, by, 260, '#fff6c8', 1); iGlow(bx, by, 100, '#ffffff', 1);
  }],
  // 45.15 - 49.70  ONE-ON-ONES, all over the world - one hit each, cut on the beat
  [45.15, 49.7, (t, u, T) => r8Spots(t, T)],
  // 49.70 - 50.10  a white BEAM sweeps the field - HAILIE sprints out in front of it
  [49.7, 50.1, (t, u, T) => {
    iGrad([[0, '#4a8ac8'], [1, '#f8f8ff']]); ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.moveTo(-OX, H * 0.2); ctx.lineTo(W * 0.6 + u * 400, H * 0.45); ctx.lineTo(-OX, H * 0.95); ctx.fill(); ctx.restore();
    iFig('HAILIE', W * (0.5 + u * 0.15), H * 0.9, 1.4, 1, r8Run(T, 26), { still: true });
  }],
  // 50.10 - 51.40  LANCE runs the dark plain, ki sparking off the ground
  [50.1, 51.4, (t, u, T) => {
    r8Dusk(t * 300, H * 0.74);
    ctx.fillStyle = '#3a3a2a'; ctx.beginPath(); ctx.ellipse(W * 0.12 - t * 60, H * 0.42, 220, 170, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(W * 0.1 - t * 60, H * 0.42, 40, H * 0.34);
    const x = lerp(W * 0.25, W * 0.55, u); iFig('LANCE', x, H * 0.95, 1.7, 1, r8Run(T, 18), { still: true });
    for (let i = 0; i < 5; i++) { const ph = (T * 2 + i / 5) % 1; iGlow(x + 300 - ph * 600, H * 0.94, 30 * (1 - ph), '#ff8ad8', 0.8); }
  }],
  // 51.40 - 52.00  HUNTER throws out a hand - a GREEN blast tears across the field
  [51.4, 52.0, (t, u, T) => {
    iGrad([[0, '#021a0a'], [1, '#0a4a1a']]);
    const x = W * 0.66, y = H * 1.12, s = 3.4, pz = iMovePose('HUNTER', 'jab', 'strike'), h = iHand('HUNTER', x, y, s, -1, pz);
    iAura(x, y, s, '#4dff6a', T, 0.7, { bolts: 2, boltCol: '#b6ffbe', sparks: 10 });
    iFig('HUNTER', x, y, s, -1, pz, { still: true, glow: '#4dff6a', blur: 18 });
    iBeam(h.x - 20, h.y, -OX - 100, h.y + 40, '#4dff6a', 80 + 10 * Math.sin(T * 30), T); iGlow(h.x - 30, h.y, 200, '#4dff6a', 1); iStreaks(Math.PI, 20, '#b6ffbe', 0.4, T, 1261, 500, 6);
  }],
  // 52.00 - 52.90  closer - HUNTER through the green glare, a ball of it charging in his hand
  [52.0, 52.9, (t, u, T) => {
    iGrad([[0, '#0a5a1a'], [1, '#4dff6a']]); iSpeedLines(W * 0.6, H * 0.45, 40, '#d8ffe0', 0.3, 260, T, 1262);
    i2Close('HUNTER', T, { s: 5.2, hx: W * 0.38, hy: H * 0.4, face: 1, pz: iMovePose('HUNTER', 'jab', 'wind'), aura: '#4dff6a', auraA: 0.5 });
    const bx = W * 0.72, by = H * 0.55, r = 70 + u * 90 + 8 * Math.sin(T * 25); iGlow(bx, by, r * 3, '#4dff6a', 1); iGlow(bx, by, r, '#ffffff', 1);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#b6ffbe'; ctx.lineWidth = 3; for (let n = 0; n < 3; n++) { ctx.beginPath(); ctx.arc(bx, by, r * (0.6 + n * 0.2), T * 6 + n, T * 6 + n + 2.4); ctx.stroke(); } ctx.restore();
  }],
  // 52.90 - 53.20  COLBY, yelling
  [52.9, 53.2, (t, u, T) => i2Close('COLBY', T, { bg: ['#020818', '#0a2a6a'], s: 7.2, hy: H * 0.48, pz: { ...IP.roar, lean: -0.18 } })],
  // 53.20 - 53.45  COLBY alone in space
  [53.2, 53.45, (t, u, T) => { r8Space(T); iFig('COLBY', W / 2, H * 0.8, 1.6, 1, IP.ready); }],
  // 53.45 - 53.75  ...and he POWERS UP, lightning cracking round him
  [53.45, 53.75, (t, u, T) => {
    r8Space(T, 1141); ctx.save(); ctx.globalCompositeOperation = 'lighter'; iSpeedLines(W / 2, H * 0.6, 30, '#ffb0a0', 0.5, 200, T, 1142, 16); ctx.restore();
    iAura(W / 2, H * 0.86, 2.0, '#ff3b3b', T, 1, { tall: 1.8, bolts: 4, boltCol: '#ffe0a0' }); iFig('COLBY', W / 2, H * 0.86, 2.0, 1, IP.roar, { glow: '#ff3b3b', blur: 30 });
  }],
  // 53.75 - 54.00  the FLAME KING points right at us
  [53.75, 54.0, (t, u, T) => i2Close('FLAMEKING', T, { bg: ['#9adcf0', '#e8f8ff'], s: 6, hx: W * 0.62, hy: H * 0.4, face: -1, pz: R8P.point })],
  // 54.00 - 54.20  SEVON drops in, sword up
  [54.0, 54.2, (t, u, T) => { iGrad([[0, '#14a8f0'], [1, '#bfeaff']]); iFig('SEVON', W * 0.45, lerp(H * 0.7, H * 1.0, u), 2.6, 1, iMovePose('SEVON', 'skySlash', 'wind'), { still: true, sheathed: false }); }],
  // 54.20 - 54.45  a white slash
  [54.2, 54.45, (t, u, T) => { iFill('#ffffff'); iStreaks(-1.0, 26, '#8a9aaa', 0.8, T, 1151, 900, 4); }],
  // 54.45 - 54.70  SEVON, close, gritting his teeth
  [54.45, 54.7, (t, u, T) => i2Close('SEVON', T, { bg: ['#14a8f0', '#7ad0ff'], s: 7, hy: H * 0.5, face: -1, pz: iMovePose('SEVON', 'skySlash', 'strike'), sheathed: false })],
  // 54.70 - 55.20  red - COLBY turns to face it
  [54.7, 55.2, (t, u, T) => {
    iGrad([[0, '#ff1a0a'], [1, '#c80a0a']]);
    if (t > 0.25) { const k = iEase.out((t - 0.25) / 0.25); iFig('COLBY', lerp(W * 0.3, W * 0.42, k), H * 1.25, 4.0, 1, IP.ready, { still: true }); }
  }],
  // 55.20 - 56.75  THE WHOLE CAST on red - DOODLE BROTHERS smashes in - Lance walks to the middle
  [55.2, 56.75, (t, u, T) => {
    iGrad([[0, '#ff2a0a'], [1, '#c8140a']]);
    r8Team(T, 2.75, H * 0.99);
    const lk = iEase.out(clamp((t - 0.6) / 0.6, 0, 1)); iFig('LANCE', W / 2, H * 0.99 + (1 - lk) * 300, 2.9, 1, IP.stand);
    iFig('COLBY', W / 2 + W * 0.045, H * 1.0, 2.6, -1, iIdle('COLBY'), { noScythe: true, alpha: lk });   // (no scythe in the line-up: Colbalias is in it)
    const lg = iEase.back(clamp((t - 0.2) / 0.35, 0, 1)); iLogo(W / 2, H * 0.42, lg, clamp((t - 0.2) / 0.1, 0, 1), 0.85);
    if (t > 1.2) iDball(W / 2 + 40, H * 0.62, 34 * iEase.back(clamp((t - 1.2) / 0.3, 0, 1)), 4, T);
  }],
  // 56.75 - 60.25  the flash -> blue sky -> LANCE GOES SUPER SAIYAN in the middle of them all
  [56.75, 60.25, (t, u, T) => {
    iGrad([[0, '#1a5ae8'], [0.6, '#5ab0ff'], [1, '#c8e8ff']]);
    const ss = clamp((t - 0.3) / 0.6, 0, 1);
    r8Team(T, 2.75, H * 0.99);
    iFig('COLBY', W / 2 + W * 0.045, H * 1.0, 2.6, -1, iIdle('COLBY'), { noScythe: true });
    if (ss > 0) { iAura(W / 2, H * 0.99, 2.9, R8C.gold, T, ss, { tall: 2.2, wide: 1.6, bolts: 2 }); ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 8; i++) { const ph = (T * 1.4 + ih(i, 1161)) % 1; iGlow(W / 2 + (ih(i, 1162) - 0.5) * 500, H * 0.9 - ph * H * 0.8, 80 * (1 - ph), '#ffb01a', 0.5 * ss); } ctx.restore(); }
    iFig('LANCE', W / 2, H * 0.99, 2.9, 1, ss > 0 ? IP.roar : IP.stand, ss > 0 ? { lf: 1, tf: true, glow: R8C.gold, blur: 40 } : {});
    iLogo(W / 2, H * 0.42, 1, 1, 0.85);
    iFlash('#ffffff', 1 - t / 0.25); iFlash('#ffffff', t > 0.3 && t < 0.5 ? 0.7 * (1 - (t - 0.3) / 0.2) : 0);
    iFlash('#000000', clamp((t - 3.05) / 0.4, 0, 1));
  }],
];
const R8_SHAKE = [[45.35, 0.2, 12], [45.85, 0.2, 12], [46.37, 0.2, 12], [46.90, 0.2, 12], [47.42, 0.2, 12], [47.95, 0.2, 12], [48.43, 0.2, 12], [48.90, 0.2, 12], [49.40, 0.2, 12], [11.9, 1.6, 6], [13.62, 0.3, 8], [17.5, 0.35, 16], [18.45, 0.3, 14], [24.2, 0.35, 16], [25.2, 1.8, 7], [27.0, 0.75, 10], [32.0, 0.25, 12], [35.0, 1.6, 9], [42.45, 0.6, 14], [53.45, 0.3, 10], [55.4, 0.3, 14], [57.05, 0.8, 10]];
INTROS.push({ id: 'rockdragon', src: R8.src, len: R8.len, scenes: R8_SCENES, shake: R8_SHAKE });
