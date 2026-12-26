// =====================================================================
//  THE WASTELANDS - a stage: a rocky desert badlands under a hard blue sky. Sandstone mesas and buttes everywhere, tall
//  rock spires far off in a pink haze, little puffs of cloud, and the wind whipping dust across the flats.
//  THE LAYOUT (see STAGE_LIST): the fight's on top of a great flat sandstone BUTTE - its sandy top is the whole floor, and
//  at both ends it DROPS OFF (sheer cliffs down into the canyon - the main stage's ledges). Rising off it: a MESA either
//  side (their flat tops are platforms) and, high in the middle, a BALANCED ROCK - a slab teetering on a thin neck of stone.
// =====================================================================
const WASTE = { depth: 620, ink: 'rgba(78,46,24,0.7)' };
const wlPlat = tag => PLATFORMS.find(p => p.tag === tag);

// ---------------- the sky, the far spires, the distant badlands (screen space, like every background) ----------------
function drawWastelandBackground() {
  const par = cam.x - W / 2;
  // THE SKY: deep blue up top, paler toward the horizon - where it warms into a PINK HAZE of dust
  const g = ctx.createLinearGradient(0, -OY, 0, H + OY);
  g.addColorStop(0, '#1688e8'); g.addColorStop(0.32, '#3fa9f5'); g.addColorStop(0.5, '#8fd0fb'); g.addColorStop(0.62, '#e9c6d8'); g.addColorStop(1, '#e8b6a2');
  ctx.fillStyle = g; ctx.fillRect(-OX, -OY, SW, SH);
  // WIND STREAKS: long faint diagonal lines across the sky
  ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 1.4; ctx.beginPath();
  for (let k = 0; k < 6; k++) {
    const x = ((hash(k * 4.3) * (W + 900) + time * 30) % (W + 900)) - 450 - par * 0.03, y = 20 + hash(k * 8.1) * 220, len = 300 + hash(k * 2.9) * 400;
    ctx.moveTo(x, y); ctx.lineTo(x + len, y - len * 0.14);
  }
  ctx.stroke();
  // little PUFFS OF CLOUD drifting by - white, with a soft blue underside
  for (let k = 0; k < 6; k++) {
    const x = ((hash(k * 6.7) * (W + 500) + time * (6 + k * 1.5)) % (W + 500)) - 250 - par * 0.04, y = 90 + hash(k * 3.3) * 200, s = 0.6 + hash(k * 1.9) * 0.7;
    ctx.fillStyle = '#ffffff';
    for (const [dx, dy, r] of [[-22, 4, 14], [0, -4, 18], [22, 2, 15], [8, 8, 12]]) { ctx.beginPath(); ctx.ellipse(x + dx * s, y + dy * s, r * s * 1.3, r * s, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = 'rgba(150,196,236,0.55)'; ctx.beginPath(); ctx.ellipse(x + 2 * s, y + 12 * s, 36 * s, 5 * s, 0, 0, Math.PI * 2); ctx.fill();
  }
  // FAR SPIRES: tall thin towers of rock, lost in the pink haze
  const spires = [[0.04, 250, 18], [0.13, 205, 14], [0.27, 270, 22], [0.41, 225, 12], [0.55, 190, 24], [0.7, 245, 16], [0.83, 210, 20], [0.95, 265, 15]];
  ctx.globalAlpha = 0.7;
  for (const [u, top, hw] of spires) {
    const x = -OX + SW * u - par * 0.04, base = 440;
    ctx.fillStyle = '#d6a9b8'; ctx.beginPath(); ctx.moveTo(x - hw * 1.5, base);
    ctx.lineTo(x - hw, top + 60); ctx.lineTo(x - hw * 1.15, top + 16); ctx.lineTo(x - hw * 0.7, top); ctx.lineTo(x + hw * 0.8, top + 4);
    ctx.lineTo(x + hw * 1.1, top + 30); ctx.lineTo(x + hw * 0.9, top + 90); ctx.lineTo(x + hw * 1.6, base); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,226,220,0.4)';                                    // (the sunlit face, on the left)
    ctx.beginPath(); ctx.moveTo(x - hw * 0.7, top); ctx.lineTo(x - hw * 0.1, top + 2); ctx.lineTo(x - hw * 0.3, base); ctx.lineTo(x - hw * 1.5, base); ctx.lineTo(x - hw, top + 60); ctx.closePath(); ctx.fill();
  }
  ctx.globalAlpha = 1;
  { const hz = ctx.createLinearGradient(0, 250, 0, 470); hz.addColorStop(0, 'rgba(242,200,204,0)'); hz.addColorStop(1, 'rgba(242,200,204,0.6)');
    ctx.fillStyle = hz; ctx.fillRect(-OX, 250, SW, 220); }                      // (the haze thickens near the ground)
  // MID BADLANDS: a ragged row of sandstone mesas and boulders - sunlit tops, shaded sides, dark ink lines
  const mesas = [[0.0, 0.1, 352], [0.08, 0.2, 380], [0.18, 0.26, 360], [0.3, 0.38, 372], [0.42, 0.5, 350], [0.53, 0.64, 378], [0.66, 0.72, 356], [0.76, 0.86, 368], [0.9, 1.02, 346]];
  mesas.forEach(([a, b, top], i) => {
    const x0 = -OX + SW * a - par * 0.09, x1 = -OX + SW * b - par * 0.09;
    wlRock(x0, x1, top, 470, 11 + i * 3.7, { top: '#f3d9b2', side: '#e2bd92', shade: '#cfa483', ink: 'rgba(150,100,70,0.4)', lw: 1.2, layers: 2 });
  });
  // THE FLATS below the horizon: sand fading off into the dust, with a few shrubs and stones
  const fg = ctx.createLinearGradient(0, 460, 0, H + OY); fg.addColorStop(0, '#e6c08a'); fg.addColorStop(1, '#c79660');
  ctx.fillStyle = fg; ctx.fillRect(-OX, 462, SW, SH);
  ctx.strokeStyle = 'rgba(140,90,50,0.35)'; ctx.lineWidth = 1.2; ctx.beginPath();
  for (let k = 0; k < 10; k++) { const x = -OX + hash(k * 5.5) * SW - par * 0.12, y = 480 + hash(k * 2.1) * 120; ctx.moveTo(x, y); ctx.lineTo(x + 40 + hash(k) * 60, y + 2); }
  ctx.stroke();
  for (let k = 0; k < 8; k++) wlShrub(-OX + hash(k * 9.7) * SW - par * 0.12, 474 + hash(k * 4.9) * 60, 0.45 + hash(k * 1.3) * 0.25);
}

// a chunk of sandstone (a mesa, a butte, a rock): jagged sides, a flat sunlit top, the shaded right side, strata lines
function wlRock(x0, x1, top, bottom, seed, c) {
  const w = x1 - x0, j = k => (hash(seed + k * 1.7) - 0.5);
  const pts = [[x0 - w * 0.06, bottom], [x0 + w * 0.02 + j(1) * 8, top + (bottom - top) * 0.5], [x0 + j(2) * 6, top + 14], [x0 + w * 0.06, top],
               [x1 - w * 0.06, top], [x1 + j(3) * 6, top + 12], [x1 - w * 0.02 + j(4) * 8, top + (bottom - top) * 0.55], [x1 + w * 0.08, bottom]];
  const path = () => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) ctx.lineTo(p[0], p[1]); ctx.closePath(); };
  ctx.fillStyle = c.side; path(); ctx.fill();
  ctx.save(); path(); ctx.clip();
  ctx.fillStyle = c.shade;                                           // (the shaded side - the sun's up on the left)
  ctx.beginPath(); ctx.moveTo(x1 - w * 0.28, top); ctx.lineTo(x1 + w * 0.2, top); ctx.lineTo(x1 + w * 0.2, bottom); ctx.lineTo(x1 - w * 0.38, bottom); ctx.closePath(); ctx.fill();
  ctx.fillStyle = c.top; ctx.fillRect(x0 - w, top, w * 3, Math.min(10, (bottom - top) * 0.2));   // the flat sunlit top
  ctx.strokeStyle = c.ink; ctx.lineWidth = c.lw * 0.8; ctx.beginPath();   // strata: the rock's layers
  for (let k = 1; k <= c.layers; k++) {
    const y = top + (bottom - top) * (k / (c.layers + 1)) + j(k + 7) * 8;
    ctx.moveTo(x0 - 4, y); ctx.quadraticCurveTo(x0 + w * 0.5, y + j(k + 9) * 10, x1 + 4, y + j(k + 11) * 6);
  }
  for (let k = 0; k < Math.max(2, Math.round(w / 70)); k++) {     // and its cracks
    const x = x0 + w * (0.15 + 0.7 * hash(seed + k * 3.1)), y = top + 14 + hash(seed + k * 5.3) * (bottom - top) * 0.4;
    ctx.moveTo(x, y); ctx.lineTo(x + j(k + 20) * 14, y + 22); ctx.lineTo(x + j(k + 21) * 10, y + 40);
  }
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = c.ink; ctx.lineWidth = c.lw; path(); ctx.stroke();   // the ink outline
}
function wlShrub(x, y, s = 1) {                                    // a scrubby little desert bush
  for (const [dx, dy, r, col] of [[-10, 0, 10, '#4f8a3a'], [8, -2, 12, '#4f8a3a'], [0, -8, 11, '#5f9d44'], [-4, -10, 6, '#7cb85a']]) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x + dx * s, y + dy * s, r * s * 1.2, r * s, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(40,70,30,0.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(x, y - 3 * s, 22 * s, 12 * s, 0, 0, Math.PI * 2); ctx.stroke();
}

// ---------------- the butte (world space) ----------------
function drawWastelandStage() {
  const s = STAGE, L = s.x, R = s.x + s.w, D = WASTE.depth;
  const mL = wlPlat('mesaL'), mR = wlPlat('mesaR'), bal = wlPlat('balance');
  // THE CANYON far below: dusty depths under the butte
  { const cg = ctx.createLinearGradient(0, s.y + 120, 0, s.y + 900); cg.addColorStop(0, 'rgba(170,110,80,0)'); cg.addColorStop(0.45, 'rgba(150,96,72,0.75)'); cg.addColorStop(1, '#7e5444');
    ctx.fillStyle = cg; if (!(typeof BG3 !== 'undefined' && BG3.drew)) ctx.fillRect(BLAST.left - 800, s.y + 120, BLAST.right - BLAST.left + 1600, 1400); }
  // THE BUTTE: sheer sandstone cliffs falling away under both edges, narrowing as they go down into the canyon
  { const mg = ctx.createLinearGradient(0, s.y, 0, s.y + D); mg.addColorStop(0, '#d9a46a'); mg.addColorStop(0.5, '#bf8552'); mg.addColorStop(1, '#a87a62');
    ctx.fillStyle = mg; ctx.beginPath(); ctx.moveTo(L - 4, s.y);
    const jag = (a, b, n, y0, y1, seed) => { for (let k = 1; k <= n; k++) { const u = k / n; ctx.lineTo(lerp(a, b, u) + (hash(seed + k) - 0.5) * 34, lerp(y0, y1, u)); } };
    jag(L - 4, L + 300, 8, s.y, s.y + D, 2.1);
    ctx.lineTo(R - 300, s.y + D);
    jag(R - 300, R + 4, 8, s.y + D, s.y, 6.4);
    ctx.closePath(); ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = 'rgba(120,64,36,0.25)';                        // (the shaded right-hand faces)
    for (let k = 0; k < 8; k++) {
      const x = L + 80 + hash(k * 7.1) * (s.w - 160), y = s.y + 40 + hash(k * 3.9) * 260, w = 50 + hash(k * 2.3) * 80;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y + 10); ctx.lineTo(x + w * 0.7, y + 140); ctx.lineTo(x - 6, y + 110); ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = WASTE.ink; ctx.lineWidth = 2; ctx.beginPath();   // the STRATA - bands of rock - and cracks
    for (let k = 1; k <= 6; k++) {
      const y = s.y + 30 + k * 62;
      ctx.moveTo(L - 300, y); for (let x = L - 300; x < R + 300; x += 120) ctx.lineTo(x + 120, y + (hash(k * 9 + x * 0.01) - 0.5) * 14);
    }
    for (let k = 0; k < 10; k++) { const x = L + 60 + hash(k * 4.7) * (s.w - 120), y = s.y + 30 + hash(k * 1.3) * 300; ctx.moveTo(x, y); ctx.lineTo(x + 12, y + 30); ctx.lineTo(x + 2, y + 58); }
    ctx.stroke();
    ctx.restore();
  }
  // THE TOP: packed sand and rock, right out to both edges
  ctx.fillStyle = '#c99561'; ctx.fillRect(L, s.y + 10, s.w, 30);
  ctx.fillStyle = '#ecc892'; ctx.fillRect(L, s.y, s.w, 12);          // the sunlit sandy top (seen edge-on)
  ctx.fillStyle = 'rgba(255,240,210,0.75)'; ctx.fillRect(L, s.y, s.w, 2);
  ctx.strokeStyle = WASTE.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(L, s.y + 12); ctx.lineTo(R, s.y + 12); ctx.stroke();
  ctx.lineWidth = 1.4; ctx.beginPath();                              // cracks in the dry ground
  for (let k = 0; k < 9; k++) { const x = L + 70 + k * (s.w - 140) / 8 + (hash(k * 3.3) - 0.5) * 50; ctx.moveTo(x, s.y + 2); ctx.lineTo(x + 8, s.y + 7); ctx.lineTo(x + 2, s.y + 12); }
  ctx.stroke();
  // THE MESAS: rising off the butte - their flat tops are the side platforms
  const rk = { top: '#f1cf9c', side: '#dca86d', shade: '#bd8650', ink: WASTE.ink, lw: 2.2, layers: 3 };
  if (mL) wlRock(mL.x + 6, mL.x + mL.w - 6, mL.y, s.y + 4, 31.7, rk);
  if (mR) wlRock(mR.x + 6, mR.x + mR.w - 6, mR.y, s.y + 4, 47.3, rk);
  // THE BALANCED ROCK: a thin neck of stone, and a slab teetering on top of it (that's the high platform)
  if (bal) {
    const mid = bal.x + bal.w / 2;
    wlRock(mid - 26, mid + 22, bal.y + 34, s.y + 4, 61.9, { ...rk, layers: 4 });
    wlRock(mid - 46, mid + 42, bal.y + 22, bal.y + 44, 66.1, { ...rk, layers: 0 });   // (where it pinches in under the slab)
    wlRock(bal.x + 4, bal.x + bal.w - 4, bal.y, bal.y + 34, 72.3, { ...rk, layers: 1 });
  }
  // boulders, shrubs and pebbles on the flats
  for (const [u, sz, sd] of [[0.03, 26, 3.1], [0.33, 18, 5.7], [0.62, 22, 8.3], [0.97, 30, 9.9]]) {
    const x = L + s.w * u; wlRock(x - sz, x + sz, s.y - sz * 0.9, s.y + 2, sd, { ...rk, layers: 0, lw: 1.8 });
  }
  for (const u of [0.15, 0.45, 0.56, 0.83]) wlShrub(L + s.w * u, s.y + 1, 0.8);
  ctx.fillStyle = '#a87648';
  for (let k = 0; k < 14; k++) { const x = L + 20 + hash(k * 2.7) * (s.w - 40); ctx.beginPath(); ctx.ellipse(x, s.y + 1, 3 + hash(k) * 3, 2, 0, 0, Math.PI * 2); ctx.fill(); }
  // DUST blowing across the top of the butte
  for (let k = 0; k < 10; k++) {
    const span = s.w + 600, x = L - 300 + ((hash(k * 3.1) * span + time * (70 + k * 9)) % span), y = s.y - 6 - hash(k * 5.9) * 60;
    ctx.fillStyle = `rgba(236,200,150,${0.18 + hash(k * 1.7) * 0.18})`;
    ctx.beginPath(); ctx.ellipse(x, y, 60 + hash(k * 7.3) * 80, 6 + hash(k) * 6, 0, 0, Math.PI * 2); ctx.fill();
  }
}
