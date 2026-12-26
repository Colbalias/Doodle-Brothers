// =====================================================================
//  OLD MAN'S LOOKOUT - a stage: the mountaintop where the Old Man trained Lance and Colby. Dawn, high over a sea of
//  pink-and-lavender cloud, with far peaks poking up through it.
//  THE LAYOUT (see STAGE_LIST): the stone-tiled courtyard is the whole floor, right out to both edges - where it DROPS OFF,
//  sheer cliffs into the clouds (the main stage's ledges). Over the left half: the temple's lower roof, an eave out either
//  side (a platform). Over the right: the top beam of the old stone GATE (a platform), a pine leaning out over the edge.
// =====================================================================
const LOOKOUT = { mtnDepth: 560 };
const lkPlat = tag => PLATFORMS.find(p => p.tag === tag);

// ---------------- the sky, the far peaks, the sea of cloud (screen space, like every background) ----------------
function drawLookoutBackground() {
  const par = cam.x - W / 2;
  const g = ctx.createLinearGradient(0, -OY, 0, H + OY);
  g.addColorStop(0, '#e7b49c'); g.addColorStop(0.3, '#f2cfbb'); g.addColorStop(0.62, '#dccadf'); g.addColorStop(1, '#c4bde0');
  ctx.fillStyle = g; ctx.fillRect(-OX, -OY, SW, SH);
  // the SUN, low over the top-left: a warm glow
  const sx = W * 0.06 - par * 0.02, sy = 30;
  const sg = ctx.createRadialGradient(sx, sy, 10, sx, sy, 620);
  sg.addColorStop(0, 'rgba(255,244,214,0.95)'); sg.addColorStop(0.25, 'rgba(255,222,170,0.55)'); sg.addColorStop(1, 'rgba(255,210,170,0)');
  ctx.fillStyle = sg; ctx.fillRect(-OX, -OY, SW, SH);
  // high streaks of cloud
  ctx.fillStyle = 'rgba(255,240,232,0.45)';
  for (let k = 0; k < 7; k++) {
    const w = 260 + hash(k * 3.1) * 260, x = ((hash(k * 7.7) * (W + 800) + time * (4 + k)) % (W + 800)) - 400 - par * 0.02, y = 40 + hash(k * 5.3) * 170;
    ctx.beginPath(); ctx.ellipse(x, y, w / 2, 9 + hash(k) * 8, 0, 0, Math.PI * 2); ctx.fill();
  }
  // FAR PEAKS: hazy lavender, poking up out of the clouds
  const peaks = [[0.12, 300, 150], [0.36, 250, 210], [0.6, 285, 170], [0.82, 270, 190], [1.02, 300, 140]];
  for (const [u, top, hw] of peaks) {
    const x = -OX + SW * u - par * 0.05;
    const pg = ctx.createLinearGradient(0, top, 0, top + 150); pg.addColorStop(0, '#a894b6'); pg.addColorStop(1, '#cdbfd6');
    ctx.fillStyle = pg; ctx.beginPath(); ctx.moveTo(x - hw * 1.6, top + 160);
    ctx.quadraticCurveTo(x - hw * 0.5, top + 40, x - 10, top + 4); ctx.lineTo(x + 6, top); ctx.quadraticCurveTo(x + hw * 0.5, top + 50, x + hw * 1.7, top + 160); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,236,222,0.35)';                       // (the sunlit side)
    ctx.beginPath(); ctx.moveTo(x + 6, top); ctx.quadraticCurveTo(x - hw * 0.3, top + 60, x - hw * 0.9, top + 150); ctx.lineTo(x - hw * 0.2, top + 150); ctx.closePath(); ctx.fill();
  }
  // THE SEA OF CLOUD: rows of soft billows, the far ones pinker and smaller, drifting
  const rows = [[350, 0.06, '#efd6d4', 60, 0.9], [395, 0.1, '#e9cfdc', 80, 0.92], [450, 0.16, '#e2c8df', 100, 0.95], [520, 0.24, '#d8c3e2', 130, 0.97]];
  rows.forEach(([y, p, col, r, a], ri) => {
    ctx.fillStyle = col; ctx.globalAlpha = a;
    ctx.fillRect(-OX, y + r * 0.2, SW, SH);
    const step = r * 1.3, off = ((time * (5 + ri * 3) - par * p) % step + step) % step;
    for (let x = -OX - step * 2 + off; x < -OX + SW + step * 2; x += step) {
      const j = hash(Math.round((x - off) / step) * 1.37 + ri * 9.1);
      ctx.beginPath(); ctx.ellipse(x, y + j * 18, r * (0.8 + j * 0.5), r * (0.42 + j * 0.2), 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,245,240,0.35)';                       // (the tops of the billows catch the light)
    for (let x = -OX - step * 2 + off; x < -OX + SW + step * 2; x += step) {
      const j = hash(Math.round((x - off) / step) * 1.37 + ri * 9.1);
      ctx.beginPath(); ctx.ellipse(x - r * 0.15, y + j * 18 - r * 0.2, r * (0.5 + j * 0.3), r * 0.16, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  });
}

// ---------------- the mountaintop (world space) ----------------
function lkTuft(x, y, s = 1) {                                     // a clump of grass
  ctx.fillStyle = '#7f9c4e';
  ctx.beginPath(); ctx.ellipse(x, y, 16 * s, 5 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#a7bf66'; ctx.lineWidth = 1.6; ctx.beginPath();
  for (let k = -3; k <= 3; k++) { ctx.moveTo(x + k * 4 * s, y); ctx.lineTo(x + k * 5 * s + 2, y - (6 + Math.abs((k * 7) % 5)) * s); }
  ctx.stroke();
}
function drawLookoutStage() {
  const s = STAGE, ev = lkPlat('eave'), tr = lkPlat('gate');
  const L = s.x, R = s.x + s.w, D = LOOKOUT.mtnDepth;
  // THE MOUNTAIN: the peak's rock falling away under the rim - craggy, mossy, swallowed by cloud further down
  const mg = ctx.createLinearGradient(0, s.y, 0, s.y + D); mg.addColorStop(0, '#a39282'); mg.addColorStop(0.45, '#8a7a78'); mg.addColorStop(1, '#a08fae');
  ctx.fillStyle = mg; ctx.beginPath(); ctx.moveTo(L - 6, s.y);
  const jag = (a, b, n, y0, y1, seed) => { for (let k = 1; k <= n; k++) { const u = k / n; ctx.lineTo(lerp(a, b, u) + (hash(seed + k) - 0.5) * 40, lerp(y0, y1, u)); } };
  jag(L - 6, L + 300, 7, s.y, s.y + D, 3.3);                     // (the peak narrows away under the rim, down into the cloud)
  ctx.lineTo(R - 300, s.y + D);
  jag(R - 300, R + 6, 7, s.y + D, s.y, 8.1);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(60,44,60,0.22)';                           // (the shaded faces of the crags)
  for (let k = 0; k < 7; k++) {
    const x = L + 120 + hash(k * 9.3) * (s.w - 240), y = s.y + 30 + hash(k * 3.7) * 200, w = 60 + hash(k * 1.7) * 90;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y + 12); ctx.lineTo(x + w * 0.6, y + 120); ctx.lineTo(x - 10, y + 90); ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(50,40,50,0.35)'; ctx.lineWidth = 3;      // cracks and ledges in the rock
  for (let k = 0; k < 9; k++) {
    const x = L + 80 + hash(k * 4.4) * (s.w - 160), y = s.y + 40 + hash(k * 2.2) * (D * 0.6);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 14, y + 28); ctx.lineTo(x + 4, y + 56); ctx.stroke();
  }
  ctx.fillStyle = '#6f8a48';                                       // moss hanging down the rock
  for (let k = 0; k < 10; k++) { const x = L + 30 + hash(k * 6.1) * (s.w - 60), y = s.y + 30 + hash(k * 1.9) * 160; ctx.beginPath(); ctx.ellipse(x, y, 20 + hash(k) * 22, 7, 0, 0, Math.PI * 2); ctx.fill(); }
  // THE COURTYARD: dressed stone right out to both edges - the tiled top, a course of big blocks under it, then the cliff
  stoneBricks(L, s.y + 12, s.w, 46, '#b6aa9b', 'rgba(90,78,70,0.45)', 44, 19);
  { const sh = ctx.createLinearGradient(0, s.y + 12, 0, s.y + 58); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(60,40,50,0.3)');
    ctx.fillStyle = sh; ctx.fillRect(L, s.y + 12, s.w, 46); }
  ctx.fillStyle = '#ddd3c6'; ctx.fillRect(L, s.y, s.w, 13);         // the tiled top (seen edge-on)
  ctx.strokeStyle = 'rgba(110,98,88,0.55)'; ctx.lineWidth = 1.2; ctx.beginPath();
  for (let x = L + 30; x < R; x += 52) { ctx.moveTo(x, s.y); ctx.lineTo(x - 6, s.y + 13); }
  ctx.moveTo(L, s.y + 6); ctx.lineTo(R, s.y + 6); ctx.stroke();
  ctx.fillStyle = 'rgba(255,248,236,0.7)'; ctx.fillRect(L, s.y, s.w, 2);   // (the lit edge)
  ctx.fillStyle = '#9a8e80'; ctx.fillRect(L, s.y + 12, s.w, 3);
  for (const u of [0.04, 0.22, 0.47, 0.66, 0.96]) lkTuft(L + s.w * u, s.y + 1, 0.7);   // (grass in the cracks)
  ctx.fillStyle = '#6f8a48';                                       // moss creeping over the two edges
  for (const x of [L + 4, R - 4]) { ctx.beginPath(); ctx.ellipse(x, s.y + 30, 12, 30, 0, 0, Math.PI * 2); ctx.fill(); }
  // THE STONE LANTERN at the left end
  { const x = L + 50, y = s.y;
    ctx.fillStyle = '#8f8a86'; ctx.fillRect(x - 6, y - 46, 12, 46); ctx.fillRect(x - 14, y - 8, 28, 8);
    ctx.fillStyle = '#a7a29d'; ctx.fillRect(x - 13, y - 66, 26, 20);
    ctx.fillStyle = 'rgba(255,214,140,0.75)'; ctx.fillRect(x - 6, y - 62, 12, 12);
    ctx.fillStyle = '#7c7773'; ctx.beginPath(); ctx.moveTo(x - 22, y - 66); ctx.lineTo(x, y - 84); ctx.lineTo(x + 22, y - 66); ctx.closePath(); ctx.fill(); }
  // THE TEMPLE at the back of the courtyard (left) - the same on both sides: its lower roof (the platform) with an eave either end
  if (ev) drawLookoutTemple(s.y, ev);
  // THE PINE: leaning out over the right edge (behind the gate)
  drawLookoutPine(R - 30, s.y);
  // THE GATE, standing on the courtyard's stone: two stone pillars and its roofed top beam (that's the platform)
  if (tr) drawLookoutGate(tr, s.y);
  // THE CLOUD SEA swallowing the mountain's foot, and MIST wrapping round it under the rim
  { const cy = s.y + 330, cg = ctx.createLinearGradient(0, cy - 60, 0, cy + 200); cg.addColorStop(0, 'rgba(226,206,226,0)'); cg.addColorStop(0.4, 'rgba(226,206,226,0.85)'); cg.addColorStop(1, '#d8c3e2');
    ctx.fillStyle = cg; if (!(typeof BG3 !== 'undefined' && BG3.drew)) ctx.fillRect(BLAST.left - 800, cy - 60, BLAST.right - BLAST.left + 1600, 1200); }
  if (typeof BG3 !== 'undefined' && BG3.drew) {                      // (over the 3D cloud sea: soft banks of it, piled round the foot of the mountain)
    for (let k = 0; k < 26; k++) {
      const low = k > 9, w = s.w + 620, r = low ? 210 + hash(k * 5.1) * 110 : 120 + hash(k * 5.1) * 80, x = L - 310 + ((hash(k * 3.9) * w + time * (6 + k % 4 * 3)) % w), y = s.y + (low ? 430 + hash(k * 2.7) * 230 : 230 + hash(k * 2.7) * 120), e = clamp(Math.min(x - L + 310, L - 310 + w - x) / 160, 0, 1);
      ctx.save(); ctx.globalAlpha *= e * (low ? 0.95 : 0.5); ctx.translate(x, y); ctx.scale(1.5, low ? 0.72 : 0.42); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r), c = k % 3 ? '255,226,222' : '240,208,232'; g.addColorStop(0, `rgba(${c},1)`); g.addColorStop(0.5, `rgba(${c},0.8)`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.fillRect(-r, -r, r * 2, r * 2); ctx.restore();
    }
  } else for (let k = 0; k < 14; k++) {
    const x = L - 260 + ((hash(k * 3.9) * (s.w + 520) + time * (8 + k % 4 * 3)) % (s.w + 520)), y = s.y + 150 + hash(k * 2.7) * 260;
    ctx.fillStyle = `rgba(240,226,236,${0.35 + hash(k) * 0.3})`;
    ctx.beginPath(); ctx.ellipse(x, y, 110 + hash(k * 5.1) * 120, 30 + hash(k * 1.1) * 20, 0, 0, Math.PI * 2); ctx.fill();
  }
}
function drawLookoutTemple(base, ev) {
  // (symmetric about its middle: the walls, the lower roof - its two eaves - and the main roof over them all mirror)
  const mid = ev.x + ev.w / 2, hw = ev.w * 0.36, x0 = mid - hw, x1 = mid + hw;
  const wallTop = ev.y + 24;
  ctx.fillStyle = '#c9bfb2'; ctx.fillRect(x0 - 8, base - 10, x1 - x0 + 16, 10);   // the stone plinth
  ctx.fillStyle = '#b3a99c'; ctx.fillRect(mid - 60, base - 18, 120, 8);        // (the steps up to the door)
  // the walls: dark timber posts, latticed panels between
  ctx.fillStyle = '#6a4b38'; ctx.fillRect(x0, wallTop, x1 - x0, base - 10 - wallTop);
  ctx.fillStyle = '#4a3326';
  const posts = 6; for (let k = 0; k <= posts; k++) ctx.fillRect(lerp(x0, x1 - 9, k / posts), wallTop, 9, base - 10 - wallTop);
  ctx.strokeStyle = 'rgba(40,26,20,0.6)'; ctx.lineWidth = 1.4; ctx.beginPath();
  for (let k = 0; k < posts; k++) {
    const a = lerp(x0, x1 - 9, k / posts) + 9, b = lerp(x0, x1 - 9, (k + 1) / posts);
    for (let y = wallTop + 10; y < base - 14; y += 9) { ctx.moveTo(a, y); ctx.lineTo(b, y); }
    for (let x = a + 8; x < b; x += 8) { ctx.moveTo(x, wallTop + 8); ctx.lineTo(x, base - 14); }
  }
  ctx.stroke();
  ctx.fillStyle = '#2e1f18'; ctx.fillRect(mid - 26, wallTop + 22, 52, base - 32 - wallTop);   // the open doorway
  // the railing round the veranda
  ctx.fillStyle = '#5a3e2e'; ctx.fillRect(x0 - 10, base - 34, x1 - x0 + 20, 4);
  for (let x = x0 - 8; x < x1 + 10; x += 16) ctx.fillRect(x, base - 34, 3, 24);
  // THE ROOFS: slate tiles, the ends swept up. The LOWER EAVE runs out over the drop-off (= the platform); the main roof above it
  const roof = (l, r, y, h, lift) => {
    const rg = ctx.createLinearGradient(0, y - h, 0, y); rg.addColorStop(0, '#5a6274'); rg.addColorStop(1, '#3e4555');
    ctx.fillStyle = rg; ctx.beginPath();
    ctx.moveTo(l - 10, y - lift); ctx.quadraticCurveTo(l + 30, y + 2, l + 70, y - 4);
    ctx.lineTo(r - 70, y - 4); ctx.quadraticCurveTo(r - 30, y + 2, r + 10, y - lift);
    ctx.lineTo(r - 40, y - h); ctx.lineTo(l + 40, y - h); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(30,34,44,0.55)'; ctx.lineWidth = 1.5; ctx.beginPath();   // tile ridges
    for (let x = l + 20; x < r - 10; x += 11) { ctx.moveTo(x + (x - (l + r) / 2) * 0.08, y - h + 2); ctx.lineTo(x, y - 4); }
    ctx.stroke();
    ctx.fillStyle = '#2f3542'; ctx.fillRect(l + 40, y - h - 5, r - l - 80, 6);   // the ridge cap
    ctx.fillStyle = 'rgba(255,230,210,0.25)'; ctx.fillRect(l + 40, y - h - 5, r - l - 80, 2);
  };
  ctx.fillStyle = '#4a3326'; ctx.fillRect(mid - ev.w * 0.3, ev.y - 34, ev.w * 0.6, 36);   // (the wall between the two roofs)
  roof(ev.x + 10, ev.x + ev.w - 10, ev.y + 26, 28, 14);           // the LOWER ROOF - an eave out either side (its top = the platform)
  roof(mid - ev.w * 0.42, mid + ev.w * 0.42, ev.y - 30, 70, 22);  // the main roof
}
function drawLookoutGate(tr, ground) {
  const p0 = tr.x + 22, p1 = tr.x + tr.w - 22, top = tr.y;
  for (const x of [p0, p1]) {                                     // the two weathered pillars
    const pg = ctx.createLinearGradient(x - 10, 0, x + 10, 0); pg.addColorStop(0, '#6d635e'); pg.addColorStop(0.5, '#8d827b'); pg.addColorStop(1, '#5c534f');
    ctx.fillStyle = pg; ctx.fillRect(x - 10, top + 10, 20, ground - top - 10);
    ctx.fillStyle = '#4d4541'; ctx.fillRect(x - 14, ground - 10, 28, 10);
  }
  ctx.fillStyle = '#5c534f'; ctx.fillRect(p0 - 4, top + 34, p1 - p0 + 8, 9);    // the tie beam
  // the top beam, with its little tiled roof (the platform)
  ctx.fillStyle = '#6d635e'; ctx.fillRect(tr.x + 6, top + 4, tr.w - 12, 10);
  ctx.fillStyle = '#4a5162'; ctx.beginPath();
  ctx.moveTo(tr.x - 10, top - 6); ctx.quadraticCurveTo(tr.x + 20, top + 6, tr.x + 40, top + 2);
  ctx.lineTo(tr.x + tr.w - 40, top + 2); ctx.quadraticCurveTo(tr.x + tr.w - 20, top + 6, tr.x + tr.w + 10, top - 6);
  ctx.lineTo(tr.x + tr.w - 18, top - 18); ctx.lineTo(tr.x + 18, top - 18); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2f3542'; ctx.fillRect(tr.x + 18, top - 22, tr.w - 36, 5);
  // the bronze bell hanging in the gate
  const bx = (p0 + p1) / 2, by = top + 43;
  ctx.strokeStyle = '#3a332f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by + 14); ctx.stroke();
  ctx.fillStyle = '#7a6a3a'; ctx.beginPath(); ctx.moveTo(bx - 9, by + 14); ctx.lineTo(bx + 9, by + 14); ctx.lineTo(bx + 13, by + 38); ctx.lineTo(bx - 13, by + 38); ctx.closePath(); ctx.fill();
}
function drawLookoutPine(x, ground) {
  ctx.strokeStyle = '#4a3a30'; ctx.lineCap = 'round';
  ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(x, ground); ctx.quadraticCurveTo(x + 10, ground - 120, x + 70, ground - 210); ctx.stroke();
  ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(x + 40, ground - 160); ctx.quadraticCurveTo(x + 100, ground - 170, x + 150, ground - 150); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 20, ground - 100); ctx.quadraticCurveTo(x - 30, ground - 130, x - 60, ground - 125); ctx.stroke();
  const sway = Math.sin(time * 0.8) * 2;
  for (const [dx, dy, w, h] of [[70, -230, 70, 22], [150, -160, 60, 18], [-60, -135, 50, 16], [110, -205, 50, 16], [30, -190, 46, 14]]) {
    ctx.fillStyle = '#3f5a30'; ctx.beginPath(); ctx.ellipse(x + dx + sway, ground + dy, w, h, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5a7a3c'; ctx.beginPath(); ctx.ellipse(x + dx + sway - 6, ground + dy - 5, w * 0.7, h * 0.55, 0, 0, Math.PI * 2); ctx.fill();
  }
}
