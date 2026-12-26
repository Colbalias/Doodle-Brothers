// ---------------- FINAL VALLEY (the Valley of the End) ----------------
// Two GIANT STONE STATUES face each other across a roaring waterfall - COLBY on the left, LANCE on the right, each with
// one hand raised in a seal - standing on the cliff tops, green with trees. The fight is down at the BOTTOM: a big flat
// rock in the river at the foot of the falls, with two stepping stones.
const valleyClouds = Array.from({ length: 8 }, (_, i) => ({ x: i * 200 + rnd() * 120, y: 30 + rnd() * 130, w: 140 + rnd() * 170, s: 3 + rnd() * 6 }));
const valleyRidge = Array.from({ length: 22 }, (_, i) => ({ x: i * 70 - 60, h: 40 + rnd() * 70 }));
const valleyTrees = Array.from({ length: 40 }, () => ({ u: rnd(), r: 14 + rnd() * 16, d: rnd() * 10 }));
const VALLEY_SEAL = pose({ lean: 0, bob: 0, armA: [0.95, -2.2], armB: [0.12, -0.15], legA: [0.12, 0], legB: [-0.12, 0] });   // (one hand raised in a seal)
const VALLEY = { fallW: 175, cliffTop: 290, river: 548, statue: 2.2 };
// one STATUE: the character, carved in stone - a shadow side, the body, a pedestal
function drawValleyStatue(char, x, y, face) {
  const C = CHARACTERS[char]; if (!C) return;
  const fig = { x, y, vx: 0, vy: 0, face, pose: VALLEY_SEAL, squash: 0, color: '#8f8b7c', ink: '#3b382f', look: C.look, transformed: false, noScythe: true, sizeMul: VALLEY.statue / ((C.look && C.look.scale) || 1) };
  ctx.fillStyle = '#5e5a4e'; ctx.fillRect(snap(x - 70), snap(y), 140, 26);                 // the pedestal
  ctx.fillStyle = '#7b776a'; ctx.fillRect(snap(x - 70), snap(y), 140, 6);
  drawFigure({ ...fig, x: x - face * 7, y: y + 2 }, { tint: '#47443a' });                  // (the side in shadow)
  drawFigure(fig, { tint: '#8f8b7c' });
  ctx.save(); ctx.globalAlpha = 0.25; drawFigure({ ...fig, x: x + face * 3, y: y - 2 }, { tint: '#c9c4b2' }); ctx.restore();   // (sunlit edge)
}
function drawValleyBackground() {
  const par = cam.x - W / 2, V = VALLEY, mid = W / 2 - par * 0.06;
  // sky: deep blue up top, pale near the horizon
  const g = ctx.createLinearGradient(0, -OY, 0, V.river);
  g.addColorStop(0, '#3f8fdc'); g.addColorStop(0.55, '#8cc6f2'); g.addColorStop(1, '#dbeeff');
  ctx.fillStyle = g; ctx.fillRect(-OX, -OY, SW, SH);
  for (const c of valleyClouds) {                                   // drifting clouds
    const x = ((c.x + time * c.s) % (W + c.w + 200)) - c.w - 100;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.ellipse(x, c.y, c.w * 0.5, 18, 0, 0, Math.PI * 2); ctx.ellipse(x + c.w * 0.18, c.y - 12, c.w * 0.28, 20, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#9fb4c8';                                        // far hazy ridge
  ctx.beginPath(); ctx.moveTo(-OX - 100, 360);
  for (const r of valleyRidge) ctx.lineTo(r.x - par * 0.03, 360 - r.h);
  ctx.lineTo(W + OX + 100, 360); ctx.lineTo(W + OX + 100, V.river); ctx.lineTo(-OX - 100, V.river); ctx.fill();
  // THE CLIFFS (both sides), green on top, falling sheer to the river
  for (const side of [-1, 1]) {
    const inner = mid + side * V.fallW, outer = side < 0 ? -OX - 200 : W + OX + 200, top = V.cliffTop;
    const cg = ctx.createLinearGradient(0, top, 0, V.river + 40); cg.addColorStop(0, '#7a7464'); cg.addColorStop(1, '#3f3b32');
    ctx.fillStyle = cg; ctx.beginPath();
    ctx.moveTo(outer, top - 10); ctx.lineTo(inner + side * 30, top); ctx.lineTo(inner + side * 8, top + 40); ctx.lineTo(inner + side * 16, top + 110);
    ctx.lineTo(inner, top + 170); ctx.lineTo(inner + side * 12, V.river + 40); ctx.lineTo(outer, V.river + 40); ctx.fill();
    ctx.strokeStyle = 'rgba(40,36,30,0.45)'; ctx.lineWidth = 3;     // strata
    for (let k = 1; k < 6; k++) { const yy = top + k * 40; ctx.beginPath(); ctx.moveTo(inner + side * 20, yy); ctx.lineTo(outer, yy + side * 6); ctx.stroke(); }
    for (const t of valleyTrees) {                                  // the forest along the top
      const x = side < 0 ? lerp(outer, inner + side * 34, t.u) : lerp(inner + side * 34, outer, t.u);
      ctx.fillStyle = t.d > 5 ? '#2f6b2a' : '#3e8a35';
      ctx.beginPath(); ctx.arc(x, top - 6 - t.d, t.r, 0, Math.PI * 2); ctx.fill();
    }
  }
  // THE WATERFALL between them
  const fx0 = mid - V.fallW + 10, fx1 = mid + V.fallW - 10, ftop = V.cliffTop + 8;
  const wg = ctx.createLinearGradient(fx0, 0, fx1, 0); wg.addColorStop(0, '#7fb6dd'); wg.addColorStop(0.5, '#e8f6ff'); wg.addColorStop(1, '#7fb6dd');
  ctx.fillStyle = wg; ctx.fillRect(fx0, ftop, fx1 - fx0, V.river - ftop + 10);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (let k = 0; k < 18; k++) {                                    // the water pouring down
    const x = fx0 + (k + 0.5) * (fx1 - fx0) / 18, len = 40 + (k * 37) % 50, y = ftop + ((time * 420 + k * 97) % (V.river - ftop));
    ctx.fillRect(x - 2, y, 4, len);
  }
  ctx.fillStyle = '#d6efff'; ctx.fillRect(fx0 - 6, ftop - 4, fx1 - fx0 + 12, 8);   // the lip
  for (let k = 0; k < 9; k++) {                                     // the MIST at the bottom
    const x = fx0 + (k / 8) * (fx1 - fx0), r = 30 + 10 * Math.sin(time * 3 + k);
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.ellipse(x, V.river - 4, r * 1.4, r * 0.6, 0, 0, Math.PI * 2); ctx.fill();
  }
  // THE STATUES: Colby (left) and Lance (right), facing each other over the falls
  drawValleyStatue('COLBY', mid - V.fallW - 95, V.cliffTop - 26, 1);
  drawValleyStatue('LANCE', mid + V.fallW + 95, V.cliffTop - 26, -1);
  // the river at the bottom
  const rg = ctx.createLinearGradient(0, V.river, 0, H + OY); rg.addColorStop(0, '#5aa2d6'); rg.addColorStop(1, '#1d4c78');
  ctx.fillStyle = rg; ctx.fillRect(-OX, V.river, SW, H + OY - V.river);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let k = 0; k < 14; k++) { const x = ((k * 131 + time * 30) % (W + 200)) - 100, y = V.river + 12 + (k % 5) * 18; ctx.fillRect(x, y, 60 + (k % 3) * 30, 2); }
}
// THE FIGHT, at the bottom: a big flat rock in the river (two stepping stones), water lapping round it
// ---------------- THE PIRATE SHIP STAGE ----------------
// (background, screen space) the dusk sky, the moon, and islands sliding by on the horizon - the ship's under way
function drawShipBackground() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1a0f2e'); g.addColorStop(0.5, '#6b2a3a'); g.addColorStop(0.78, '#f08a3c'); g.addColorStop(1, '#f4b860');
  ctx.fillStyle = g; ctx.fillRect(-400, -400, W + 800, H + 800);
  const par = cam.x - W / 2;
  ctx.fillStyle = 'rgba(255,230,180,0.9)'; ctx.beginPath(); ctx.arc(W * 0.78 - par * 0.02, H * 0.2, 44, 0, Math.PI * 2); ctx.fill();   // the moon
  for (let i = 0; i < 5; i++) {                                     // ISLANDS drifting past (far, slow - the ship's moving)
    const w = 220 + hash(i * 3.1) * 260, x = ((W + 600) - ((time * 18 + i * 420) % (W + 900))) - 300 - par * 0.04, y = H * 0.62;
    ctx.fillStyle = '#3a1f2e'; ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.quadraticCurveTo(x - w * 0.2, y - 60 - hash(i) * 50, x, y - 40); ctx.quadraticCurveTo(x + w * 0.25, y - 70 - hash(i * 2) * 40, x + w / 2, y); ctx.fill();
    ctx.fillStyle = '#2a1424'; for (let k = 0; k < 3; k++) { const px = x - w * 0.2 + k * w * 0.18; ctx.fillRect(px, y - 70 - k * 6, 3, 34); ctx.beginPath(); ctx.ellipse(px + 1, y - 72 - k * 6, 14, 5, 0.3, 0, Math.PI * 2); ctx.fill(); }   // (palms)
  }
  ctx.fillStyle = '#26324e'; ctx.fillRect(-400, H * 0.62, W + 800, H);  // the sea to the horizon
  ctx.fillStyle = 'rgba(255,200,140,0.25)'; for (let k = 0; k < 7; k++) { const y = H * 0.64 + k * 14; ctx.fillRect(W * 0.6 - par * 0.02 - 80 + Math.sin(time * 2 + k) * 10, y, 160 - k * 14, 2); }   // (moonlight on the water)
}
// (stage, world space) the near sea scrolling past, the hull rocking on the swell, masts + sails, the deck, the yardarms
function drawShipStage() {
  const vb = viewBounds(), L = vb.l - 400, R = vb.r + 400, x0 = STAGE.x, x1 = STAGE.x + STAGE.w, gy = STAGE.y;
  const rock = Math.sin(time * 1.1) * 3, sea = gy + 120;
  const b3 = (typeof BG3 !== 'undefined' && BG3.drew);                      // (the 3D background has its own sea)
  if (!b3) { ctx.fillStyle = '#18294a'; ctx.fillRect(L, sea, R - L, 1500); }      // the sea
  ctx.strokeStyle = 'rgba(160,200,240,0.35)'; ctx.lineWidth = 3;
  if (!b3) for (let r = 0; r < 6; r++) { const y = sea + 14 + r * r * 10; ctx.beginPath();
    for (let x = L; x <= R; x += 30) ctx.lineTo(x, y + Math.sin((x + time * (160 + r * 30)) * 0.018 + r) * (4 + r)); ctx.stroke(); }
  ctx.save(); ctx.translate(0, rock);
  const ink = '#140c06', masts = SEA.masts.map(M => ({ x: x0 + (x1 - x0) * M.u, h: M.top, w: M.w }));
  if (b3) {                                                          // (3D: the ship herself is in the background scene - only the foot of each mast is drawn here, stepped into the deck)
    for (const { x } of masts) {
      ctx.fillStyle = 'rgba(20,10,6,0.35)'; ctx.beginPath(); ctx.ellipse(x + 6, gy - 2, 34, 7, 0, 0, Math.PI * 2); ctx.fill();
      for (const [w, y, h, c0, c1] of [[24, gy - 34, 34, '#8a5a34', '#4a2c18'], [38, gy - 14, 14, '#94633a', '#4e2f1a'], [27, gy - 20, 6, '#54464a', '#221a1c']]) { const g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0); g.addColorStop(0, c1); g.addColorStop(0.62, c0); g.addColorStop(1, c1); ctx.fillStyle = g; ctx.fillRect(x - w / 2, y, w, h); ctx.strokeStyle = ink; ctx.lineWidth = 1.6; ctx.strokeRect(x - w / 2, y, w, h); }
      ctx.strokeStyle = '#c8a870'; ctx.lineWidth = 3; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.ellipse(x + 34, gy - 3 - k * 4, 15 - k, 4, 0, 0, Math.PI * 2); ctx.stroke(); }   // a coil of rope
    }
    ctx.restore(); if (Math.random() < 0.7) burst(x1 + 60, sea - 6, ['#ffffff', '#cfe8ff'], 2, -Math.PI * 0.75, 0.6, 300, { grav: 900 }); return;
  }
  // masts + sails (behind the deck), billowing
  for (const { x: mx, h: mh, w } of masts) {
    ctx.fillStyle = ink; ctx.fillRect(mx - 9, gy - mh, 18, mh); ctx.fillRect(mx - 3, gy - mh - 74, 6, 76);   // (the flag's own staff, on top)
    const bill = 14 + Math.sin(time * 1.6 + mx) * 6;
    for (const [top, hh, ww] of [[mh - 48, mh - 534, w], [342, 194, w * 0.94]]) {   // (the topsail: all of it above the top yardarm)
      ctx.fillStyle = '#efe4c8'; ctx.beginPath(); ctx.moveTo(mx - ww / 2, gy - top); ctx.lineTo(mx + ww / 2, gy - top);
      ctx.quadraticCurveTo(mx + ww / 2 + bill, gy - top + hh * 0.5, mx + ww / 2 - 6, gy - top + hh); ctx.lineTo(mx - ww / 2 + 6, gy - top + hh);
      ctx.quadraticCurveTo(mx - ww / 2 + bill, gy - top + hh * 0.5, mx - ww / 2, gy - top); ctx.fill();
      ctx.strokeStyle = 'rgba(80,60,40,0.4)'; ctx.lineWidth = 2; ctx.stroke();
    }
    SEA.skull(ctx, mx + bill * 0.4, gy - (mh + 486) / 2, (mh - 534) / 215);   // skull and crossbones, in the middle of the topsail
    ctx.fillStyle = '#c4271f'; ctx.beginPath(); ctx.moveTo(mx + 3, gy - mh - 70); ctx.quadraticCurveTo(mx + 60, gy - mh - 58 + Math.sin(time * 6) * 8, mx + 122, gy - mh - 42 + Math.sin(time * 6 - 2) * 9); ctx.quadraticCurveTo(mx + 60, gy - mh - 26 + Math.sin(time * 6) * 8, mx + 3, gy - mh - 14); ctx.fill();   // (the flag, flying from the very top)
  }
  // the HULL: stern on the left, the bow (and bowsprit) on the right
  ctx.fillStyle = '#6b3d1f';
  ctx.beginPath(); ctx.moveTo(x0 - 40, gy - 50); ctx.lineTo(x1 + 30, gy - 30); ctx.quadraticCurveTo(x1 + 90, gy + 40, x1 - 60, gy + 150);
  ctx.lineTo(x0 + 70, gy + 150); ctx.quadraticCurveTo(x0 - 30, gy + 90, x0 - 40, gy - 50); ctx.fill();
  ctx.strokeStyle = '#4e2b14'; ctx.lineWidth = 3; for (const y of [gy + 40, gy + 80, gy + 115]) { ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); }
  ctx.strokeStyle = '#e0b040'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x0 - 40, gy - 48); ctx.lineTo(x1 + 30, gy - 28); ctx.stroke();
  ctx.fillStyle = '#16100a'; for (let x = x0 + 60; x < x1 - 60; x += 110) ctx.fillRect(x, gy + 55, 24, 16);   // gun ports
  ctx.strokeStyle = ink; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x1 + 20, gy - 30); ctx.lineTo(x1 + 190, gy - 110); ctx.stroke();   // the bowsprit
  ctx.fillStyle = '#8a5a2e'; ctx.fillRect(x0 - 20, gy, x1 - x0 + 40, 20);   // the DECK
  ctx.strokeStyle = '#4e2b14'; ctx.lineWidth = 1.5; for (let x = x0 - 20; x < x1 + 20; x += 50) { ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x, gy + 20); ctx.stroke(); }
  for (const pl of PLATFORMS) {                                       // the YARDARMS + the crow's nest
    ctx.fillStyle = '#4e2b14'; ctx.fillRect(pl.x, pl.y, pl.w, 10);
    ctx.strokeStyle = 'rgba(30,20,10,0.6)'; ctx.lineWidth = 1.5; const M = masts.find(q => Math.abs(q.x - pl.x - pl.w / 2) < 60); if (M) for (let k = 0; k < 4; k++) { const x = pl.x + k * pl.w / 3; ctx.beginPath(); ctx.moveTo(x, pl.y); ctx.lineTo(M.x + Math.sign(x - M.x) * 8, gy - M.h + 14); ctx.stroke(); }   // (the lines it hangs from: UP to the top of its mast)
  }
  ctx.restore();
  // SPRAY off the bow and the WAKE behind
  if (Math.random() < 0.7) burst(x1 + 60, sea - 6, ['#ffffff', '#cfe8ff'], 2, -Math.PI * 0.75, 0.6, 300, { grav: 900 });
  ctx.fillStyle = 'rgba(255,255,255,0.5)'; for (let k = 0; k < 8; k++) { const wx = x0 + 40 - ((time * 160 + k * 70) % 600); ctx.fillRect(wx, sea + 4 + (k % 3) * 6, 40, 3); }
}
function drawValleyStage() {
  const s = STAGE, wy = s.y + 58, b3 = (typeof BG3 !== 'undefined' && BG3.drew);   // (b3: the 3D background has its own river)
  const wg = ctx.createLinearGradient(0, wy, 0, wy + 700); wg.addColorStop(0, '#4f98cf'); wg.addColorStop(1, '#0f2f4f');
  if (!b3) { ctx.fillStyle = wg; ctx.fillRect(BLAST.left - 800, wy, BLAST.right - BLAST.left + 1600, 1400); }   // the river (behind the rock)
  for (let y = 0; y < s.h; y += 3) {                                // the rock
    const inset = snap((y / s.h) * 26);
    ctx.fillStyle = y < 14 ? '#9a9382' : y < 50 ? '#7a7466' : y < 95 ? '#615c50' : '#4a463c';
    ctx.fillRect(s.x + inset, s.y + y, s.w - inset * 2, 3);
  }
  ctx.fillStyle = '#b2ab98'; ctx.fillRect(s.x, s.y, s.w, 4);
  ctx.fillStyle = '#4f7f3a';                                        // moss on the edges
  for (let k = 0; k < 9; k++) { const x = s.x + 20 + k * (s.w - 40) / 8; ctx.beginPath(); ctx.ellipse(x, s.y + 3, 22 + (k % 3) * 8, 5, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.strokeStyle = '#3e3a31'; ctx.lineWidth = 3;                   // cracks
  for (let k = 0; k < 6; k++) { const x = s.x + 90 + k * (s.w - 180) / 5; ctx.beginPath(); ctx.moveTo(x, s.y + 12); ctx.lineTo(x + 12, s.y + 40); ctx.lineTo(x + 2, s.y + 64); ctx.stroke(); }
  ctx.fillStyle = 'rgba(79,152,207,0.55)'; if (b3) ctx.fillRect(s.x, wy, s.w, s.y + s.h - wy); else ctx.fillRect(BLAST.left - 800, wy, BLAST.right - BLAST.left + 1600, s.h);   // (the water over the bottom of it)
  ctx.fillStyle = 'rgba(255,255,255,0.7)';                          // foam where the water laps the rock
  for (let k = 0; k < 24; k++) { const x = s.x - 30 + ((k * 61 + time * 40) % (s.w + 60)); ctx.fillRect(x, wy - 2 + Math.sin(time * 4 + k) * 2, 26, 3); }
  for (const p of PLATFORMS) {                                      // the stepping stones
    ctx.fillStyle = '#6e685b'; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(p.x, p.y, p.w, 26, 10); else ctx.rect(p.x, p.y, p.w, 26); ctx.fill();
    ctx.fillStyle = '#a39c8b'; ctx.fillRect(p.x + 6, p.y, p.w - 12, 4);
    ctx.fillStyle = '#4f7f3a'; ctx.beginPath(); ctx.ellipse(p.x + p.w * 0.3, p.y + 2, 18, 4, 0, 0, Math.PI * 2); ctx.fill();
  }
}
// ---------------- CASTLE ROOFTOPS + SKY SANCTUM (drawing) ----------------
// stone bricks: the base colour, then the mortar lines (every other row offset by half a brick)
function stoneBricks(x, y, w, h, base, mortar, bw = 36, bh = 15) {
  ctx.fillStyle = base; ctx.fillRect(x, y, w, h);
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.strokeStyle = mortar; ctx.lineWidth = 1.5; ctx.beginPath();
  for (let r = 0, yy = y; yy < y + h; r++, yy += bh) {
    ctx.moveTo(x, yy); ctx.lineTo(x + w, yy);
    for (let xx = x + (r % 2 ? bw / 2 : 0); xx < x + w; xx += bw) { ctx.moveTo(xx, yy); ctx.lineTo(xx, yy + bh); }
  }
  ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.06)';                                // (a few darker stones)
  for (let r = 0, yy = y; yy < y + h; r++, yy += bh) for (let xx = x + (r % 2 ? bw / 2 : 0), c = 0; xx < x + w; xx += bw, c++) if (hash(r * 7.1 + c * 3.3 + x) < 0.22) ctx.fillRect(xx + 1, yy + 1, bw - 2, bh - 2);
  ctx.restore();
}
function barredWindow(cx, cy, w, h) {                                // an arched window with bars
  ctx.fillStyle = '#2a2730'; ctx.beginPath(); ctx.moveTo(cx - w / 2, cy + h / 2); ctx.lineTo(cx - w / 2, cy - h / 2 + w / 2); ctx.arc(cx, cy - h / 2 + w / 2, w / 2, Math.PI, 0); ctx.lineTo(cx + w / 2, cy + h / 2); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#8d8a92'; ctx.lineWidth = 2; ctx.beginPath();
  for (let k = 1; k < 4; k++) { const x = cx - w / 2 + k * w / 4; ctx.moveTo(x, cy - h / 2 + 3); ctx.lineTo(x, cy + h / 2); }
  ctx.moveTo(cx - w / 2, cy); ctx.lineTo(cx + w / 2, cy); ctx.stroke();
  ctx.strokeStyle = '#d9cdbd'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx - w / 2 - 2, cy + h / 2 + 2); ctx.lineTo(cx + w / 2 + 2, cy + h / 2 + 2); ctx.stroke();
}
function slateCone(cx, by, w, h, light = '#4f7d5e', dark = '#2f5a40') {   // a tall green slate spire
  ctx.fillStyle = light; ctx.beginPath(); ctx.moveTo(cx - w / 2, by); ctx.lineTo(cx, by - h); ctx.lineTo(cx + w / 2, by); ctx.closePath(); ctx.fill();
  ctx.fillStyle = dark; ctx.beginPath(); ctx.moveTo(cx, by - h); ctx.lineTo(cx + w / 2, by); ctx.lineTo(cx + w * 0.08, by); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(20,40,28,0.35)'; ctx.lineWidth = 1.2; ctx.beginPath();
  for (let k = 1; k < 9; k++) { const u = k / 9, y = by - h + h * u; ctx.moveTo(cx - w / 2 * u, y); ctx.lineTo(cx + w / 2 * u, y); }
  ctx.stroke();
  ctx.fillStyle = '#c9bca6'; ctx.fillRect(cx - w / 2 - 3, by - 4, w + 6, 6);
}
function cornice(x, y, w, h = 10) {                                  // the lighter stone band along a top edge
  ctx.fillStyle = '#c9a98f'; ctx.fillRect(x - 6, y, w + 12, h);
  ctx.fillStyle = '#e3cbb5'; ctx.fillRect(x - 6, y, w + 12, 3);
  ctx.fillStyle = 'rgba(70,50,40,0.35)'; for (let xx = x - 6; xx < x + w + 6; xx += 26) ctx.fillRect(xx, y + 3, 2, h - 3);
}
function drawCastleBackground() {
  const vb = viewBounds(), L = vb.l - 400, R = vb.r + 400, T = vb.t - 400, B = vb.b + 400, gy = STAGE.y, now = performance.now() / 1000;
  const sky = ctx.createLinearGradient(0, T, 0, gy + 200);           // a soft lavender dusk
  sky.addColorStop(0, '#a99ad0'); sky.addColorStop(0.55, '#d8c3dc'); sky.addColorStop(1, '#f1dcd9');
  ctx.fillStyle = sky; ctx.fillRect(L, T, R - L, B - T);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 8; i++) {
    const cx = L + ((i * 467 + now * 6 + cam.x * 0.8) % (R - L + 600)) - 300, cy = T + 300 + (i % 3) * 90 + hash(i * 1.7) * 60, w = 140 + hash(i * 5.3) * 140;
    for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.ellipse(cx + (k - 1.5) * w * 0.33, cy - Math.sin(k * 1.4) * 14, w * 0.3, w * 0.13, 0, 0, Math.PI * 2); ctx.fill(); }
  }
  const range = (par, base, hgt, span, col, seed) => {                // hazy mountains, far and near
    const off = cam.x * par; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(L, base + 400);
    for (let x = L; x <= R + span; x += span / 4) { const i = Math.floor((x - off) / span), u = ((x - off) / span) - i;
      ctx.lineTo(x, base - hgt * (0.45 + 0.55 * hash(i * 2.3 + seed)) * Math.sin(Math.PI * u) - 20 * hash(i + seed)); }
    ctx.lineTo(R + span, base + 400); ctx.closePath(); ctx.fill();
  };
  range(0.9, gy + 40, 260, 520, '#b9a9c4', 1);
  { const mx = 980 + cam.x * 0.85 - 640 * 0.85, by = gy + 60;      // the great lone peak behind the castle
    ctx.fillStyle = '#8f88a6'; ctx.beginPath(); ctx.moveTo(mx - 520, by); ctx.lineTo(mx - 70, by - 470); ctx.lineTo(mx + 30, by - 455); ctx.lineTo(mx + 560, by); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7b7594'; ctx.beginPath(); ctx.moveTo(mx + 30, by - 455); ctx.lineTo(mx + 560, by); ctx.lineTo(mx + 80, by); ctx.closePath(); ctx.fill(); }
  range(0.75, gy + 90, 170, 430, '#8c97a6', 4);
  range(0.6, gy + 150, 110, 360, '#6f8a72', 9);
  const fg = ctx.createLinearGradient(0, gy + 120, 0, gy + 700);     // the green valley far below
  fg.addColorStop(0, '#6f8f6a'); fg.addColorStop(1, '#3f5a3c');
  ctx.fillStyle = fg; ctx.fillRect(L, gy + 140, R - L, B - gy);
  ctx.fillStyle = 'rgba(240,225,235,0.35)'; ctx.fillRect(L, gy + 110, R - L, 60);   // (haze over the valley)
}
function drawCastleStage() {
  const s = STAGE, keep = PLATFORMS.find(p => p.tag === 'keep'), top = PLATFORMS.find(p => p.tag === 'top');
  const BR = '#a99e98', MO = '#7e736e', BRD = '#968b86';
  // THE TOWER (behind everything): from the keep up to its flat top
  if (keep && top) {
    const cx = keep.x + keep.w / 2, tw = 124, tx = cx - tw / 2;
    stoneBricks(tx, top.y, tw, keep.y - top.y, BR, MO);
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(tx + tw - 18, top.y, 18, keep.y - top.y);   // (its shaded side)
    for (const y of [top.y + 70, top.y + 160, top.y + 250]) { ctx.fillStyle = '#bfb2a6'; ctx.fillRect(tx - 4, y, tw + 8, 7); }   // (the bands round it)
    barredWindow(cx + 22, top.y + 42, 24, 30);
    cornice(tx, top.y, tw, 12);
    ctx.fillStyle = BRD; for (let k = 0; k < 5; k++) ctx.fillRect(tx - 6 + k * (tw + 12) / 5 + 4, top.y - 14, (tw + 12) / 5 - 10, 14);   // (crenellations)
    for (const pl of PLATFORMS) if (pl.tag === 'ledge') {             // the stone ledges up its face
      ctx.fillStyle = '#c2a68e'; ctx.fillRect(pl.x, pl.y, pl.w, 12);
      ctx.fillStyle = '#dcc3ad'; ctx.fillRect(pl.x, pl.y, pl.w, 3);
      ctx.fillStyle = '#8f7663'; for (const bx of [pl.x + 10, pl.x + pl.w - 22]) { ctx.beginPath(); ctx.moveTo(bx, pl.y + 12); ctx.lineTo(bx + 12, pl.y + 12); ctx.lineTo(bx + 6, pl.y + 26); ctx.closePath(); ctx.fill(); }
    }
  }
  // THE TURRETS either side: a square stone tower, flat-topped (you stand on it), its slate spire rising from the back of the roof
  for (const pl of PLATFORMS) if (pl.tag === 'turret') {
    slateCone(pl.x + pl.w / 2, pl.y + 2, pl.w - 44, pl.tag === 'turret' && pl.x < 640 ? 200 : 170);
    stoneBricks(pl.x + 8, pl.y, pl.w - 16, s.y - pl.y, BR, MO);
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(pl.x + pl.w - 26, pl.y, 18, s.y - pl.y);
    barredWindow(pl.x + pl.w / 2, pl.y + (s.y - pl.y) * 0.55, 20, 26);
    cornice(pl.x + 8, pl.y, pl.w - 16, 10);
  }
  // THE ROOFTOPS (the main floor) - the castle wall under them
  stoneBricks(s.x, s.y, s.w, s.h, BR, MO);
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(s.x, s.y + s.h - 26, s.w, 26);
  for (let k = 0; k < 6; k++) barredWindow(s.x + s.w * (0.08 + k * 0.168), s.y + 72, 24, 32);
  cornice(s.x, s.y, s.w, 12);
  { const gx = s.x + 10, gw = 230;                                    // the green slate roof over the left wing (in front)
    ctx.fillStyle = '#3f6b4f'; ctx.beginPath(); ctx.moveTo(gx, s.y + 12); ctx.lineTo(gx + gw, s.y + 12); ctx.lineTo(gx + gw - 30, s.y + 44); ctx.lineTo(gx + 20, s.y + 44); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(20,40,28,0.4)'; ctx.lineWidth = 1.2; ctx.beginPath(); for (let x = gx + 14; x < gx + gw; x += 12) { ctx.moveTo(x, s.y + 13); ctx.lineTo(x + 4, s.y + 43); } ctx.stroke(); }
  // THE KEEP: the raised gatehouse in the middle (its top is a platform; you walk through under it)
  if (keep) {
    const kh = s.y - keep.y;
    stoneBricks(keep.x, keep.y, keep.w, kh + 2, '#b0a59f', MO);
    ctx.fillStyle = 'rgba(0,0,0,0.1)'; ctx.fillRect(keep.x, keep.y + kh - 10, keep.w, 12);
    cornice(keep.x, keep.y, keep.w, 11);
    for (const u of [0.18, 0.5, 0.82]) {                              // (three great ARCHWAYS: you walk straight through the keep along the bottom)
      const ax = keep.x + keep.w * u, aw = 104, r = 20, y0 = keep.y + 16, arch = (g, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(ax - aw / 2 - g, s.y + 2); ctx.lineTo(ax - aw / 2 - g, y0 + r); ctx.quadraticCurveTo(ax - aw / 2 - g, y0 - g, ax, y0 - g); ctx.quadraticCurveTo(ax + aw / 2 + g, y0 - g, ax + aw / 2 + g, y0 + r); ctx.lineTo(ax + aw / 2 + g, s.y + 2); ctx.closePath(); ctx.fill(); };
      arch(6, '#d3bda8'); arch(0, '#4a4048'); const sh = ctx.createLinearGradient(0, y0, 0, s.y); sh.addColorStop(0, 'rgba(18,12,22,0.75)'); sh.addColorStop(1, 'rgba(120,96,92,0.35)'); arch(0, sh);
    }
  }
  // the platforms' own edges are already drawn (the ledges, the turret tops, the keep)
}
// THE SKY: a STATIC backdrop - painted on the screen, not in the world, so it doesn't slide or zoom about as the camera roams
// this big stage, and nothing in it drifts. High clear sky, a few far-off islands with castles on them, the sea of cloud below.
function drawSanctumBackground() {
  const L = -OX, T = -OY, R = L + SW, B = T + SH;
  const sky = ctx.createLinearGradient(0, T, 0, B);
  sky.addColorStop(0, '#5f93e0'); sky.addColorStop(0.6, '#a9cdf3'); sky.addColorStop(1, '#e4f1fc');
  ctx.fillStyle = sky; ctx.fillRect(L, T, SW, SH);
  for (let i = 0; i < 5; i++) {                                       // other islands, far off
    const ix = L + SW * (0.08 + i * 0.21), iy = T + SH * (0.42 + (i % 3) * 0.09 + hash(i) * 0.05), iw = 34 + hash(i * 3.3) * 40;
    ctx.fillStyle = 'rgba(150,170,175,0.55)'; ctx.beginPath(); ctx.moveTo(ix - iw, iy); ctx.lineTo(ix + iw, iy); ctx.lineTo(ix + iw * 0.3, iy + iw * 0.9); ctx.lineTo(ix - iw * 0.4, iy + iw * 0.6); ctx.fill();
    ctx.fillStyle = 'rgba(120,165,110,0.6)'; ctx.fillRect(ix - iw, iy - 4, iw * 2, 6);
    ctx.fillStyle = 'rgba(140,150,170,0.6)'; ctx.fillRect(ix - iw * 0.3, iy - iw * 0.55, iw * 0.24, iw * 0.55); ctx.fillRect(ix - iw * 0.06, iy - iw * 0.3, iw * 0.5, iw * 0.3);   // (a far-off castle)
    ctx.beginPath(); ctx.moveTo(ix - iw * 0.34, iy - iw * 0.55); ctx.lineTo(ix - iw * 0.18, iy - iw * 0.85); ctx.lineTo(ix - iw * 0.02, iy - iw * 0.55); ctx.fill();
  }
  const sea = T + SH * 0.8;                                           // the SEA OF CLOUD far below
  ctx.fillStyle = '#f4f8fd'; ctx.fillRect(L, sea + 30, SW, B - sea);
  for (let row = 0; row < 3; row++) {
    ctx.fillStyle = row === 0 ? 'rgba(255,255,255,0.95)' : row === 1 ? 'rgba(232,242,252,0.95)' : 'rgba(214,232,248,0.9)';
    const y = sea + row * 34, span = 110 + row * 30;
    for (let x = L - span * (0.3 + row * 0.25); x < R + span; x += span) { ctx.beginPath(); ctx.ellipse(x, y + 30, span * 0.75, 30 + row * 8, 0, Math.PI, 0); ctx.fill(); }
  }
}
// a rocky island chunk under a floor: grass on top, rock tapering away below it
function skyRock(x, y, w, depth, seed) {
  ctx.fillStyle = '#a88d6c'; ctx.beginPath(); ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  for (let k = 1; k <= 6; k++) { const u = k / 6; ctx.lineTo(x + w - w * 0.5 * u + (hash(seed + k) - 0.5) * 30, y + depth * Math.sqrt(u)); }
  for (let k = 5; k >= 0; k--) { const u = k / 6; ctx.lineTo(x + w * 0.5 * u + (hash(seed - k) - 0.5) * 30, y + depth * Math.sqrt(u) * 0.95); }
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(70,50,35,0.28)'; ctx.beginPath(); ctx.moveTo(x + w * 0.55, y + 12); ctx.lineTo(x + w, y); ctx.lineTo(x + w * 0.55, y + depth); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(80,60,40,0.45)'; ctx.lineWidth = 2;
  for (let k = 0; k < 4; k++) { const sx = x + w * (0.2 + k * 0.2); ctx.beginPath(); ctx.moveTo(sx, y + 16); ctx.lineTo(sx + 10, y + 16 + depth * 0.3); ctx.lineTo(sx - 4, y + depth * 0.5); ctx.stroke(); }
  ctx.fillStyle = '#6fae4a'; ctx.beginPath(); ctx.moveTo(x - 6, y + 4);   // the grass, drooping over the edges
  for (let xx = x - 6; xx <= x + w + 6; xx += 14) ctx.lineTo(xx, y - 3 - hash(xx * 0.3 + seed) * 5);
  ctx.lineTo(x + w + 6, y + 6); for (let xx = x + w + 6; xx >= x - 6; xx -= 18) ctx.lineTo(xx, y + 10 + hash(xx * 0.7 + seed) * 12);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8fcf62'; ctx.fillRect(x, y - 2, w, 3);
}
function marbleColumn(x, y0, y1, w = 16) {
  ctx.fillStyle = '#ece6da'; ctx.fillRect(x - w / 2, y0, w, y1 - y0);
  ctx.fillStyle = 'rgba(120,110,95,0.25)'; ctx.fillRect(x + w / 2 - 5, y0, 5, y1 - y0);
  ctx.strokeStyle = 'rgba(150,140,125,0.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x - 2, y0 + 4); ctx.lineTo(x - 2, y1 - 4); ctx.stroke();
  ctx.fillStyle = '#d9d1c2'; ctx.fillRect(x - w / 2 - 4, y0, w + 8, 6); ctx.fillRect(x - w / 2 - 4, y1 - 6, w + 8, 6);
}
function drawSanctumStage() {
  const s = STAGE, P = tag => PLATFORMS.find(p => p.tag === tag), now = performance.now() / 1000, bot = s.y + s.h;
  const keep = P('keep'), roof = P('roof'), gate = P('gate'), arch = P('arch'), tower = P('tower'), cave = P('cave'), cw = P('cavewall'),
        isle = P('isle'), step = P('step'), bridge = P('bridge');
  const BR = '#bdb5ac', MO = '#8a8079';
  const chain = (x0, y0, x1, y1) => { ctx.strokeStyle = '#5d5862'; ctx.lineWidth = 4; ctx.setLineDash([8, 6]); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.setLineDash([]); };
  const crenels = (x, y, w, n, h = 12) => { ctx.fillStyle = '#a9a199'; for (let k = 0; k < n; k++) ctx.fillRect(x + k * w / n + 3, y - h, w / n - 8, h); };
  const slab = (x, y, w, col = '#cbbfb1') => { ctx.fillStyle = col; ctx.fillRect(x, y, w, 12); ctx.fillStyle = '#e4dacd'; ctx.fillRect(x, y, w, 3); ctx.fillStyle = 'rgba(60,45,35,0.3)'; ctx.fillRect(x, y + 9, w, 3); };
  const torch = (x, y) => {
    const fl = 0.8 + 0.2 * Math.sin(now * 13 + x * 0.37);
    ctx.fillStyle = 'rgba(255,170,60,0.2)'; ctx.beginPath(); ctx.arc(x, y - 6, 40 * fl, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4a3a2c'; ctx.fillRect(x - 3, y, 6, 18);
    ctx.fillStyle = '#ff9a3c'; ctx.beginPath(); ctx.ellipse(x, y - 7, 6, 12 * fl, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff0a0'; ctx.beginPath(); ctx.ellipse(x, y - 3, 3, 5 * fl, 0, 0, Math.PI * 2); ctx.fill();
  };
  const banner = (x, y, h) => { ctx.fillStyle = '#9b2f3a'; ctx.beginPath(); ctx.moveTo(x - 12, y); ctx.lineTo(x + 12, y); ctx.lineTo(x + 12, y + h); ctx.lineTo(x, y + h - 12); ctx.lineTo(x - 12, y + h); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e3b23c'; ctx.fillRect(x - 12, y, 24, 4); ctx.beginPath(); ctx.arc(x, y + h * 0.4, 6, 0, Math.PI * 2); ctx.fill(); };
  // THE KEEP'S INNER TOWER (furthest back): its flat top is the highest place to stand in the middle
  if (roof && keep) {
    stoneBricks(roof.x + 10, roof.y, roof.w - 20, keep.y - roof.y, BR, MO);
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(roof.x + roof.w - 30, roof.y, 20, keep.y - roof.y);
    barredWindow(roof.x + roof.w / 2, roof.y + 52, 22, 30);
    slateCone(roof.x + 16, roof.y, 30, 84); slateCone(roof.x + roof.w - 16, roof.y, 30, 84);
    ctx.fillStyle = '#5d5862'; ctx.fillRect(roof.x + roof.w / 2 - 2, roof.y - 70, 4, 70);   // (a pennant flying over it)
    ctx.fillStyle = '#9b2f3a'; ctx.beginPath(); ctx.moveTo(roof.x + roof.w / 2 + 2, roof.y - 70); ctx.lineTo(roof.x + roof.w / 2 + 34 + 4 * Math.sin(now * 3), roof.y - 62); ctx.lineTo(roof.x + roof.w / 2 + 2, roof.y - 52); ctx.fill();
    cornice(roof.x + 10, roof.y, roof.w - 20, 10);
  }
  // THE CURTAIN WALL (right): a great arcade of arches, its walk on top - and its tower
  if (tower && arch) {
    stoneBricks(tower.x + 10, tower.y, tower.w - 20, arch.y - tower.y, BR, MO);
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(tower.x + tower.w - 30, tower.y, 20, arch.y - tower.y);
    barredWindow(tower.x + tower.w / 2, tower.y + 50, 20, 28);
    crenels(tower.x + 4, tower.y, tower.w - 8, 4); cornice(tower.x + 10, tower.y, tower.w - 20, 10);
  }
  if (arch) {
    stoneBricks(arch.x, arch.y, arch.w, s.y - arch.y, BR, MO);
    const n = 4, aw = arch.w / n - 30;
    for (let k = 0; k < n; k++) {                                     // (the sky showing through its arches)
      const ax = arch.x + (k + 0.5) * arch.w / n, ay = arch.y + 40, ah = s.y - ay;
      ctx.fillStyle = '#b4cdec'; ctx.beginPath(); ctx.moveTo(ax - aw / 2, ay + ah); ctx.lineTo(ax - aw / 2, ay + aw / 2); ctx.arc(ax, ay + aw / 2, aw / 2, Math.PI, 0); ctx.lineTo(ax + aw / 2, ay + ah); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(ax + aw / 2 - 8, ay + aw / 2, 8, ah - aw / 2);
    }
    crenels(arch.x, arch.y, arch.w, 9, 10); cornice(arch.x, arch.y, arch.w, 12);
  }
  // THE GATE TOWER off the left: a little floating rock with a watchtower standing on it - you stand on its grass
  if (gate) {
    skyRock(gate.x, gate.y, gate.w, 120, 11);
    const tx = gate.x + gate.w - 62, tw = 44, th = 96;                 // (the tower stands at the back of it, behind you)
    stoneBricks(tx, gate.y - th, tw, th, BR, MO);
    ctx.fillStyle = 'rgba(0,0,0,0.14)'; ctx.fillRect(tx + tw - 12, gate.y - th, 12, th);
    ctx.fillStyle = '#3b3236'; ctx.fillRect(tx + tw / 2 - 4, gate.y - th + 30, 8, 24);   // (an arrow slit)
    crenels(tx - 4, gate.y - th, tw + 8, 3, 9); slateCone(tx + tw / 2, gate.y - th - 9, tw + 14, 58);
  }
  // THE KEEP'S ARCHWAY: a great stone arch you walk right under - its top (the lintel) is solid all round, so anyone
  // knocked up into it bounces back off. Banners hang down its piers.
  if (keep) {
    const lb = keep.y + keep.h, pw = 46, ax0 = keep.x + pw, ax1 = keep.x + keep.w - pw, ar = (ax1 - ax0) / 2, acx = (ax0 + ax1) / 2;
    ctx.fillStyle = '#9b9289'; ctx.fillRect(keep.x + 6, lb, pw - 6, s.y - lb); ctx.fillRect(ax1, lb, pw - 6, s.y - lb);   // the piers (behind you)
    ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.fillRect(keep.x + pw - 12, lb, 12, s.y - lb); ctx.fillRect(ax1, lb, 10, s.y - lb);
    ctx.fillStyle = '#d9d1c2'; ctx.fillRect(keep.x, s.y - 14, pw + 4, 14); ctx.fillRect(ax1 - 4, s.y - 14, pw + 4, 14);
    stoneBricks(keep.x, keep.y, keep.w, keep.h, '#c6bdb4', MO);                                  // the lintel - solid
    ctx.fillStyle = '#c6bdb4'; ctx.beginPath(); ctx.moveTo(ax0, lb); ctx.lineTo(ax0, lb + 34);  // (the arch's curve under it)
    ctx.quadraticCurveTo(ax0 + 6, lb + 4, ax0 + 40, lb); ctx.moveTo(ax1, lb); ctx.lineTo(ax1, lb + 34); ctx.quadraticCurveTo(ax1 - 6, lb + 4, ax1 - 40, lb); ctx.fill();
    ctx.strokeStyle = '#e4dacd'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(keep.x, lb); ctx.lineTo(keep.x + keep.w, lb); ctx.stroke();
    ctx.fillStyle = '#e3b23c'; ctx.beginPath(); ctx.moveTo(acx, keep.y + 12); ctx.lineTo(acx + 14, keep.y + 34); ctx.lineTo(acx, keep.y + 56); ctx.lineTo(acx - 14, keep.y + 34); ctx.closePath(); ctx.fill();   // (a keystone crest)
    banner(keep.x + pw / 2 + 3, lb + 4, 62); banner(ax1 + pw / 2 - 3, lb + 4, 62);
    crenels(keep.x, keep.y, keep.w, 8, 10); cornice(keep.x, keep.y, keep.w, 11);
  }
  // UNDER THE ISLAND: the rock it all stands on, the SHAFT sloping down into THE CAVE (under the right side), and THE FORK
  // - a second tunnel back under the shaft, deeper, out to the LOWER ISLAND on the left
  const ramps = PLATFORMS.filter(p => p.ramp), holes = stageHoles(), og = P('ramp'), fk = P('fork');
  if (cave && og && fk && holes.length) {
    const h0 = holes[0], cR = cw ? cw.x + cw.w : cave.x + cave.w, cB = cave.y + cave.h;
    const g = ctx.createLinearGradient(0, bot, 0, cB + 300); g.addColorStop(0, '#9a8064'); g.addColorStop(1, '#6a5441');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(s.x, bot);          // the island's rock: a big hanging lump, deepest under the cave
    for (const [x, y] of [[s.x + s.w, bot], [s.x + s.w - 60, bot + 70], [cR + 8, bot + 30], [cR + 4, cB], [cR - 30, cB + 60], [cR - 160, cB + 170], [cave.x + cave.w * 0.55, cB + 250],
                          [cave.x + 160, cB + 230], [fk.x + fk.w * 0.6, fk.ramp[0] + 110], [fk.x + 20, fk.ramp[0] + 70], [fk.x - 10, fk.ramp[0] - 30],
                          [fk.x - 90, fk.ramp[0] - 190], [s.x + 260, bot + 140], [s.x + 70, bot + 40]]) ctx.lineTo(x, y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(70,50,35,0.25)'; ctx.beginPath(); ctx.moveTo(cR - 300, cB + 60); ctx.lineTo(cR + 40, cB + 40); ctx.lineTo(cR - 160, cB + 170); ctx.lineTo(cave.x + cave.w * 0.55, cB + 250); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(70,50,35,0.4)'; ctx.lineWidth = 2;
    for (let k = 0; k < 8; k++) { const x = fk.x + 80 + k * (cR - fk.x - 160) / 7; ctx.beginPath(); ctx.moveTo(x, cB + 20); ctx.lineTo(x + 12, cB + 80); ctx.lineTo(x - 2, cB + 150); ctx.stroke(); }
    // the hollow: the shaft, the cave, and the fork's tunnel - dark stone walls behind them
    const roofY = x => fk.ramp[0] - 160 + (x - fk.x) * (fk.ramp[1] - fk.ramp[0]) / fk.w;   // (the fork tunnel's ceiling)
    const pts = [[h0[0], s.y - 2], [h0[1], s.y - 2], [h0[1], bot], [cw ? cw.x : cR, bot], [cw ? cw.x : cR, cave.y], [cave.x, cave.y],
                 [fk.x, fk.ramp[0]], [fk.x - 30, fk.ramp[0] + 4], [fk.x - 30, roofY(fk.x) + 6], [fk.x, roofY(fk.x)], [cave.x, roofY(cave.x)], [og.x, s.y + 4]];
    ctx.save(); ctx.beginPath(); pts.forEach(([x, y], k) => k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.clip();
    const bx0 = fk.x - 40, bw = cR - bx0 + 10;
    stoneBricks(bx0, s.y - 4, bw, fk.ramp[0] - s.y + 10, '#4f4752', '#3a333d', 40, 18);
    const sh = ctx.createLinearGradient(0, s.y, 0, fk.ramp[0]); sh.addColorStop(0, 'rgba(10,6,12,0.25)'); sh.addColorStop(1, 'rgba(10,6,12,0.65)');
    ctx.fillStyle = sh; ctx.fillRect(bx0, s.y - 4, bw, fk.ramp[0] - s.y + 10);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(h0[1], bot, cR - h0[1], 18);   // (shadow under the floor)
    for (let x = cave.x + 260; x < (cw ? cw.x : cR) - 100; x += 240) {   // the cave's vaulted arches, on columns
      ctx.strokeStyle = 'rgba(120,110,125,0.5)'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(x + 120, cave.y - 150, 120, Math.PI, 0); ctx.stroke();
      ctx.fillStyle = '#5c5460'; ctx.fillRect(x - 10, cave.y - 150, 20, 150); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x + 4, cave.y - 150, 6, 150);
    }
    ctx.restore();
    { const gx = cave.x + cave.w * 0.62, gw = 90, gy = cave.y - 92;    // a barred cell in the cave wall
      ctx.fillStyle = '#231c24'; ctx.fillRect(gx - gw / 2, gy, gw, 92); ctx.strokeStyle = '#7d7480'; ctx.lineWidth = 3; ctx.beginPath();
      for (let x = gx - gw / 2 + 9; x < gx + gw / 2; x += 12) { ctx.moveTo(x, gy); ctx.lineTo(x, gy + 92); } ctx.moveTo(gx - gw / 2, gy + 30); ctx.lineTo(gx + gw / 2, gy + 30); ctx.stroke(); }
    torch(cave.x + cave.w * 0.4, cave.y - 120); torch(cave.x + cave.w - 60, cave.y - 120); torch(fk.x + fk.w * 0.35, roofY(fk.x + fk.w * 0.35) + 40);
    for (const rp of ramps) {                                           // THE RAMPS: worn stone steps along the slope (they walk smooth - the steps are just the look)
      const [y0, y1] = rp.ramp, rx0 = rp.x, rx1 = rp.x + rp.w, m = (y1 - y0) / rp.w;
      ctx.fillStyle = '#cbbfb1'; ctx.beginPath(); ctx.moveTo(rx0, y0); ctx.lineTo(rx1, y1); ctx.lineTo(rx1, y1 + 14); ctx.lineTo(rx0, y0 + 14); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8a8079'; ctx.beginPath(); ctx.moveTo(rx0, y0 + 14); ctx.lineTo(rx1, y1 + 14); ctx.lineTo(rx1, y1 + 40); ctx.lineTo(rx0, y0 + 40); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#e4dacd'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(rx0, y0); ctx.lineTo(rx1, y1); ctx.stroke();
      ctx.strokeStyle = 'rgba(60,45,35,0.4)'; ctx.lineWidth = 2; ctx.beginPath();
      for (let x = rx0 + 22; x < rx1; x += 22) { ctx.moveTo(x, y0 + (x - rx0) * m); ctx.lineTo(x, y0 + (x - rx0) * m + 12); } ctx.stroke();
    }
    slab(cave.x, cave.y, cave.w);                                      // the cave floor, and its far wall
    const cl = P('cledge');
    if (cl) { ctx.fillStyle = '#a79e95'; ctx.beginPath(); ctx.moveTo(cl.x + 14, cl.y + 12); ctx.lineTo(cl.x + cl.w - 14, cl.y + 12); ctx.lineTo(cl.x + cl.w / 2, cl.y + 44); ctx.closePath(); ctx.fill();
      chain(cl.x + 12, cl.y, cl.x + 12, bot - 4); chain(cl.x + cl.w - 12, cl.y, cl.x + cl.w - 12, bot - 4); slab(cl.x, cl.y, cl.w); }
    if (cw) { stoneBricks(cw.x, bot, cw.w, cave.y + cave.h - bot, '#8f867f', '#6d645e'); ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(cw.x, bot, 14, cave.y + cave.h - bot); }
  }
  // THE BALCONY over the middle: a stone ledge on two columns
  const mid = P('mid');
  if (mid) {
    for (const u of [0.15, 0.85]) { const x = mid.x + mid.w * u; stoneBricks(x - 10, mid.y + 12, 20, s.y - mid.y - 12, BR, MO); ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect(x + 4, mid.y + 12, 6, s.y - mid.y - 12); }
    crenels(mid.x, mid.y, mid.w, 6, 8); slab(mid.x, mid.y, mid.w);
  }
  // the HANGING WALKWAY (left, under the floor) on its chains
  if (step) {
    const ax = Math.max(s.x + 34, step.x + step.w / 2), ay = bot + 4;   // (both chains run up to ONE iron ring under the floor)
    chain(step.x + 14, step.y, ax, ay); chain(step.x + step.w - 14, step.y, ax, ay);
    ctx.strokeStyle = '#4a4550'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(ax, ay + 2, 7, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#5d5862'; ctx.fillRect(ax - 9, bot - 4, 18, 6);
    slab(step.x, step.y, step.w, '#b49b7d');
    ctx.fillStyle = '#7f6a52'; for (let x = step.x + 6; x < step.x + step.w - 6; x += 22) ctx.fillRect(x, step.y + 3, 2, 8);
  }
  // the CHAINED LEDGE out past the right edge
  if (bridge) {
    chain(bridge.x + 16, bridge.y, Math.min(bridge.x + 30, s.x + s.w - 20), bot - 4); chain(bridge.x + bridge.w - 16, bridge.y, s.x + s.w - 12, bot - 4);
    ctx.fillStyle = '#a79e95'; for (const u of [0.25, 0.75]) { const x = bridge.x + bridge.w * u; ctx.beginPath(); ctx.moveTo(x - 16, bridge.y + 12); ctx.lineTo(x + 16, bridge.y + 12); ctx.lineTo(x, bridge.y + 40); ctx.closePath(); ctx.fill(); }
    slab(bridge.x, bridge.y, bridge.w);
  }
  // THE LOWER ISLAND (under the left side): a big grassy hill of rock, a stone hall on it and little round towers, more
  // towers hanging off its underside on chains - and chained up to the island above
  if (isle) {
    const tower2 = (x, y, w, h, hang) => {                              // a little round stone tower (hang: it hangs DOWN from y)
      const y0 = hang ? y : y - h;
      ctx.fillStyle = '#e2dbd0'; ctx.fillRect(x - w / 2, y0, w, h); ctx.fillStyle = 'rgba(90,80,70,0.25)'; ctx.fillRect(x + w / 2 - 7, y0, 7, h);
      ctx.fillStyle = '#6b6258'; for (let k = 0; k < 2; k++) ctx.fillRect(x - 5, y0 + 10 + k * h * 0.42, 10, h * 0.22);
      ctx.fillStyle = '#cfc6b8'; ctx.fillRect(x - w / 2 - 4, y0, w + 8, 6); ctx.fillRect(x - w / 2 - 4, y0 + h - 6, w + 8, 6);
      ctx.fillStyle = '#b9ae9f'; ctx.beginPath();
      if (hang) { ctx.moveTo(x - w / 2, y0 + h); ctx.lineTo(x + w / 2, y0 + h); ctx.lineTo(x, y0 + h + w * 0.8); }
      else { ctx.moveTo(x - w / 2 - 4, y0); ctx.lineTo(x + w / 2 + 4, y0); ctx.lineTo(x, y0 - w * 0.7); }
      ctx.closePath(); ctx.fill();
    };
    chain(isle.x + isle.w * 0.35, isle.y - 40, isle.x + isle.w * 0.3, bot + 40); chain(isle.x + 40, isle.y, s.x + 30, bot - 4);
    skyRock(isle.x, isle.y, isle.w, 330, 7);
    for (const [u, d, w] of [[0.05, 80, 28], [0.5, 350, 26], [0.95, 70, 28]]) {   // (towers hanging off its underside)
      const x = isle.x + isle.w * u; chain(x, isle.y + d * 0.35, x, isle.y + d - 4); tower2(x, isle.y + d, w, 70, true);
    }
    const hx = isle.x + 70, hw2 = 200, hh = 110;                       // the HALL
    stoneBricks(hx, isle.y - hh, hw2, hh, '#ded6c9', '#b9ae9f');
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(hx + hw2 - 18, isle.y - hh, 18, hh);
    for (let k = 0; k < 3; k++) { const ax = hx + 40 + k * 60; ctx.fillStyle = '#3b3236'; ctx.beginPath(); ctx.moveTo(ax - 14, isle.y); ctx.lineTo(ax - 14, isle.y - 50); ctx.arc(ax, isle.y - 50, 14, Math.PI, 0); ctx.lineTo(ax + 14, isle.y); ctx.fill(); }
    ctx.fillStyle = '#c9a77a'; ctx.fillRect(hx - 8, isle.y - hh - 10, hw2 + 16, 12); cornice(hx, isle.y - hh, hw2, 8);
    tower2(hx + 10, isle.y - hh - 10, 34, 60, false); tower2(isle.x + isle.w * 0.55, isle.y, 38, 90, false); tower2(isle.x + isle.w * 0.72, isle.y, 30, 64, false);
  }
  // THE ISLAND'S TOP: the castle's foundation wall, grass and a paved way along it (in two halves either side of the tunnel)
  const segs = []; { let x = s.x; for (const h of holes.slice().sort((a, b) => a[0] - b[0])) { segs.push([x, h[0]]); x = h[1]; } segs.push([x, s.x + s.w]); }
  for (const [a0, a1] of segs) {
    stoneBricks(a0, s.y, a1 - a0, s.h, BR, MO);
    ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(a0, bot - 18, a1 - a0, 18);
    for (let x = a0 + 70; x < a1 - 40; x += 230) { ctx.fillStyle = '#3b3236'; ctx.fillRect(x - 4, s.y + 30, 8, 26); }   // (arrow slits)
    ctx.fillStyle = '#6fae4a'; ctx.beginPath(); ctx.moveTo(a0 - (a0 === s.x ? 8 : 0), s.y + 4);
    for (let x = a0 - (a0 === s.x ? 8 : 0); x <= a1 + (a1 === s.x + s.w ? 8 : 0); x += 14) ctx.lineTo(x, s.y - 3 - hash(x * 0.3) * 5);
    ctx.lineTo(a1 + (a1 === s.x + s.w ? 8 : 0), s.y + 8); for (let x = a1; x >= a0; x -= 18) ctx.lineTo(x, s.y + 12 + hash(x * 0.7) * 14);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8fcf62'; ctx.fillRect(a0, s.y - 2, a1 - a0, 3);
  }
  for (const h of holes) for (const ex of h) { ctx.fillStyle = '#cbbfb1'; ctx.fillRect(ex - 8, s.y - 1, 16, s.h + 1); ctx.fillStyle = '#e4dacd'; ctx.fillRect(ex - 8, s.y - 1, 16, 3); }   // (the tunnel mouth's stone edges)
}
// The CASTLE and SKY SANCTUM skies are laid out in WORLD coords (viewBounds), but backgrounds get drawn in screen space
// (under coverXf). Undo the cover and put the camera on, so the sky always fills the view - otherwise, with the camera
// down in the cave or zoomed way out, the sky slid off and the screen went black.
function inWorldSky(fn) {
  const k = Math.max(SW / W, SH / H);
  ctx.save(); ctx.scale(1 / k, 1 / k); ctx.translate(-(-OX + (SW - W * k) / 2), -(-OY + (SH - H * k) / 2)); applyCamera(ctx);
  try { fn(); } finally { ctx.restore(); }
}
function drawBackground() {
  if (stageDef.castle) return inWorldSky(drawCastleBackground);
  if (stageDef.sanctum) return drawSanctumBackground();
  if (stageDef.chamber) return drawChamberBackground();
  if (stageDef.valley) return drawValleyBackground();
  if (stageDef.lookout) return drawLookoutBackground();
  if (stageDef.wasteland) return drawWastelandBackground();
  if (stageDef.diner) return drawDinerBackground();
  if (stageDef.ship) return drawShipBackground();
  if (stageDef.arctic) { ctx.fillStyle = '#5ea1e8'; ctx.fillRect(-400, -400, W + 800, H + 800); return; }   // (the GLACIER: its sky + mountains are drawn with the stage)
  if (stageDef.tourney) return drawTourneyBackground();
  if (stageDef.ring) return drawRingBackground();
  if (stageDef.tower) return drawTowerBackground();
  if (stageDef.walkoff) return drawHillsBackground();
  if (stageDef.pit) return drawPitBackground();
  if (stageDef.hell) return drawHellBackground();
  // Stormy charcoal-brown sky
  const g = ctx.createLinearGradient(0, 0, 0, 470);
  g.addColorStop(0, '#1a1716');
  g.addColorStop(0.6, '#332c29');
  g.addColorStop(1, '#56493f');
  ctx.fillStyle = g;
  ctx.fillRect(-OX, -OY, SW, SH);

  // Drifting smoke bands
  for (const c of smoke) {
    const x = ((c.x + time * c.s) % (W + c.w)) - c.w;
    ctx.fillStyle = 'rgba(14,12,12,0.35)';
    ctx.fillRect(snap(x), snap(c.y), snap(c.w), snap(14));
    ctx.fillStyle = 'rgba(86,73,63,0.25)';
    ctx.fillRect(snap(x + 30), snap(c.y + 14), snap(c.w * 0.7), snap(6));
  }

  // Jagged ruins on the horizon (two layers)
  ruins(ruinsFar, 455, '#433a35', 1);
  ruins(ruinsNear, 470, '#332c29', 1.4);

  // Flat dusty plain far below, with haze at the horizon
  const pg = ctx.createLinearGradient(0, 470, 0, H);
  pg.addColorStop(0, '#978069');
  pg.addColorStop(0.15, '#806b5a');
  pg.addColorStop(1, '#433a35');
  ctx.fillStyle = pg;
  ctx.fillRect(0, snap(470), W, H);
  ctx.fillStyle = 'rgba(205,183,154,0.25)';
  ctx.fillRect(0, snap(464), W, snap(10));

  // Falling ash
  ctx.fillStyle = '#8f8f98';
  for (const a of ash) {
    const y = (a.y + time * a.s) % H;
    const x = (a.x + Math.sin(time + a.d) * 20 + W) % W;
    ctx.fillRect(snap(x), snap(y), PX(), PX());
  }
}

function ruins(list, base, color, scale) {
  ctx.fillStyle = color;
  for (const r of list) {
    const h = r.h * scale;
    ctx.fillRect(snap(r.x), snap(base - h), snap(18 * scale), snap(h + 20));
    if (r.spire) ctx.fillRect(snap(r.x + 6), snap(base - h - 40 * scale), snap(5 * scale), snap(40 * scale));
  }
}

// =====================================================================
//  HELLFIRE STAGE: blood-red sky, black jagged mountains, a boiling lava sea with fire geysers
//  erupting out of it, embers rising everywhere, and a slab of obsidian with glowing lava cracks,
//  flames licking along its edge and two huge fire pillars at the ends.
// =====================================================================
const hellEmbers = Array.from({ length: 90 }, () => ({ x: rnd() * W, y: rnd() * H, s: 30 + rnd() * 70, d: rnd() * 6, big: rnd() < 0.2 }));
const hellPeaksFar = Array.from({ length: 26 }, (_, i) => ({ x: i * 56 - 40, h: 90 + rnd() * 150, w: 70 + rnd() * 60 }));
const hellPeaksNear = Array.from({ length: 18 }, (_, i) => ({ x: i * 80 - 60, h: 50 + rnd() * 110, w: 90 + rnd() * 70 }));
const hellGeysers = Array.from({ length: 6 }, (_, i) => ({ x: 80 + i * 225 + rnd() * 60, period: 2.6 + rnd() * 2.4, off: rnd() * 5, w: 18 + rnd() * 14 }));
const hellCracks = Array.from({ length: 9 }, (_, i) => {           // jagged lava veins in the slab (fixed shapes)
  const pts = []; let x = 90 + i * 128 + (rnd() - 0.5) * 30, y = 6;
  while (y < 130) { pts.push([x, y]); x += (rnd() - 0.5) * 34; y += 12 + rnd() * 18; }
  return pts;
});
// THE PIT - a dungeon: a back wall of dark stone blocks, torches flickering in iron brackets, chains hanging from the
// dark above, and a faint shaft of daylight from the opening far overhead
function drawPitBackground() {
  ctx.fillStyle = '#16120f'; ctx.fillRect(-2000, -2000, W + 4000, H + 4000);
  const g = ctx.createLinearGradient(0, -700, 0, 520);                    // daylight from way up top, fading into the dark
  g.addColorStop(0, 'rgba(200,190,160,0.22)'); g.addColorStop(0.45, 'rgba(90,80,64,0.08)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(STAGE.x, -900, STAGE.w, 1420);
  // the back wall: rows of stone blocks
  for (let row = 0; row < 26; row++) {
    const y = 500 - (row + 1) * 46, off = row % 2 ? 0 : 55;
    for (let x = STAGE.x - 110 + off; x < STAGE.x + STAGE.w + 110; x += 110) {
      const n = hash(row * 31 + Math.floor(x / 110) * 7);
      ctx.fillStyle = n < 0.33 ? '#2a241f' : n < 0.66 ? '#241f1b' : '#2f2823';
      ctx.fillRect(snap(x + 3), snap(y + 3), 104, 40);
      if (n > 0.8) { ctx.fillStyle = 'rgba(70,90,50,0.35)'; ctx.fillRect(snap(x + 10), snap(y + 30), 40, 10); }   // moss
    }
  }
  // torches: iron bracket, flickering flame, a pool of warm light on the stone
  for (const tx of [STAGE.x + 230, STAGE.x + STAGE.w / 2, STAGE.x + STAGE.w - 230]) {
    const ty = 270, fl = 0.8 + 0.2 * Math.sin(time * 13 + tx) + 0.1 * Math.sin(time * 31 + tx * 2);
    const rg = ctx.createRadialGradient(tx, ty, 4, tx, ty, 190 * fl);
    rg.addColorStop(0, 'rgba(255,170,70,0.32)'); rg.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = rg; ctx.fillRect(tx - 200, ty - 200, 400, 400);
    ctx.fillStyle = '#1a1714'; ctx.fillRect(snap(tx - 4), snap(ty + 4), 8, 22); ctx.fillRect(snap(tx - 9), snap(ty + 2), 18, 5);
    ctx.fillStyle = '#ff7a1a'; ctx.beginPath(); ctx.moveTo(tx - 7, ty + 3); ctx.quadraticCurveTo(tx - 2, ty - 18 * fl, tx, ty - 26 * fl); ctx.quadraticCurveTo(tx + 3, ty - 14 * fl, tx + 7, ty + 3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.ellipse(tx, ty - 4, 3, 7 * fl, 0, 0, Math.PI * 2); ctx.fill();
  }
  // chains hanging down out of the dark
  ctx.strokeStyle = '#3c3833'; ctx.lineWidth = 3;
  for (const cx of [STAGE.x + 380, STAGE.x + 800, STAGE.x + 980]) {
    const sw = Math.sin(time * 0.8 + cx) * 6;
    for (let k = 0; k < 18; k++) { const y = -500 + k * 22; ctx.beginPath(); ctx.ellipse(cx + sw * (k / 18), y, k % 2 ? 3 : 5, 9, 0, 0, Math.PI * 2); ctx.stroke(); }
  }
}
// the floor, and the two great walls of the pit (drawn in front of the back wall, behind the fighters)
function drawPitStage(sk = false) {
  const s = STAGE, top = -1400, bot = s.y + s.h + 600;
  const wall = (x0, w, side) => {
    ctx.fillStyle = sk ? PAPER : '#3a332c'; ctx.fillRect(x0, top, w, bot - top);
    if (!sk) for (let row = 0; row * 40 < bot - top; row++) {                       // big blocks
      const y = top + row * 40, off = row % 2 ? 0 : 40;
      for (let x = x0 - 80 + off; x < x0 + w; x += 80) {
        const n = hash(row * 13 + Math.floor((x + 3000) / 80) * 17 + side * 5);
        ctx.fillStyle = n < 0.4 ? '#4a4239' : n < 0.75 ? '#433b33' : '#514840';
        ctx.fillRect(snap(Math.max(x0, x + 2)), snap(y + 2), Math.min(76, x0 + w - Math.max(x0, x + 2)), 36);
      }
    }
    ctx.fillStyle = sk ? '#222' : '#1d1915';                                          // the inner face, in shadow
    ctx.fillRect(side < 0 ? x0 + w - 6 : x0, top, 6, bot - top);
  };
  wall(s.x - 420, 420, -1); wall(s.x + s.w, 420, 1);
  // cracks where people have been slammed into the walls
  ctx.strokeStyle = sk ? '#222' : '#15120f'; ctx.lineWidth = 2;
  for (const c of pitCracks) {
    for (let k = 0; k < 5; k++) {
      const a = (hash(c.seed + k) - 0.5) * 2.4, L = 14 + hash(c.seed * 3 + k) * 26;
      ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(c.x - c.side * Math.cos(a) * L, c.y + Math.sin(a) * L); ctx.stroke();
    }
  }
  // the floor: worn flagstones
  ctx.fillStyle = sk ? PAPER : '#2c2620'; ctx.fillRect(s.x, s.y, s.w, bot - s.y);
  if (!sk) {
    ctx.fillStyle = '#5a5046'; ctx.fillRect(s.x, s.y, s.w, 6);
    for (let x = s.x; x < s.x + s.w; x += 90) { ctx.fillStyle = '#211c17'; ctx.fillRect(snap(x), s.y + 6, 3, 40); }
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(s.x, s.y + 46, s.w, bot - s.y);
  } else { ctx.strokeStyle = '#222'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x + s.w, s.y); ctx.stroke();
           ctx.beginPath(); ctx.moveTo(s.x, top); ctx.lineTo(s.x, s.y); ctx.moveTo(s.x + s.w, top); ctx.lineTo(s.x + s.w, s.y); ctx.stroke(); }
  // stone ledges sticking out of the walls / a slab hanging on chains (the platforms)
  for (const pl of PLATFORMS) {
    ctx.fillStyle = sk ? PAPER : '#4f463d'; ctx.fillRect(pl.x, pl.y, pl.w, 14);
    if (!sk) { ctx.fillStyle = '#6a5f53'; ctx.fillRect(pl.x, pl.y, pl.w, 3); ctx.fillStyle = '#2a241f'; ctx.fillRect(pl.x, pl.y + 11, pl.w, 3); }
    else { ctx.strokeStyle = '#222'; ctx.lineWidth = 2; ctx.strokeRect(pl.x, pl.y, pl.w, 14); }
    if (pl.x > s.x + 100 && pl.x + pl.w < s.x + s.w - 100) {                       // the hanging one: chains up into the dark
      ctx.strokeStyle = sk ? '#222' : '#3c3833'; ctx.lineWidth = 2;
      for (const cx of [pl.x + 14, pl.x + pl.w - 14]) { ctx.beginPath(); ctx.moveTo(cx, pl.y); ctx.lineTo(cx, -700); ctx.stroke(); }
    }
  }
}
function drawHellBackground() {
  const pulse = 0.5 + 0.5 * Math.sin(time * 2.2);
  // Sky: black at the top, burning blood-red down to an orange glow at the horizon
  const g = ctx.createLinearGradient(0, 0, 0, 480);
  g.addColorStop(0, '#0b0202');
  g.addColorStop(0.45, '#3a0705');
  g.addColorStop(0.8, '#8a1606');
  g.addColorStop(1, '#ff4a12');
  ctx.fillStyle = g; ctx.fillRect(-OX, -OY, SW, SH);
  // Big hellish glow pulsing behind the mountains
  ctx.fillStyle = `rgba(255,90,20,${0.08 + 0.08 * pulse})`;
  ctx.beginPath(); ctx.ellipse(W / 2, 470, 760, 230, 0, 0, Math.PI * 2); ctx.fill();
  // Black smoke clouds rolling across the sky
  for (const c of smoke) {
    const x = ((c.x + time * c.s * 1.6) % (W + c.w)) - c.w;
    ctx.fillStyle = 'rgba(8,2,2,0.55)'; ctx.fillRect(snap(x), snap(c.y - 20), snap(c.w), snap(18));
    ctx.fillStyle = 'rgba(120,20,8,0.3)'; ctx.fillRect(snap(x + 30), snap(c.y - 2), snap(c.w * 0.7), snap(6));
  }
  // THE ECLIPSE (Berserk): a BLACK SUN hangs over hell, its corona blazing white-gold, blood-red rays streaming out of it -
  // it shifts a little as the camera moves (it's far, far away)
  const par = (cam.x - W / 2);
  { const ex = W * 0.62 - par * 0.03, ey = 150 - (cam.y - 390) * 0.03, R = 74;
    ctx.save();
    for (let i = 0; i < 18; i++) {                                    // the rays
      const an = i / 18 * Math.PI * 2 + time * 0.05, len = R * (2.2 + 0.8 * hash(i * 2.7)) * (0.9 + 0.1 * Math.sin(time * 1.5 + i));
      ctx.fillStyle = 'rgba(200,20,10,' + (0.14 + 0.08 * hash(i)) + ')';
      ctx.beginPath(); ctx.moveTo(ex + Math.cos(an - 0.05) * R, ey + Math.sin(an - 0.05) * R); ctx.lineTo(ex + Math.cos(an) * len, ey + Math.sin(an) * len); ctx.lineTo(ex + Math.cos(an + 0.05) * R, ey + Math.sin(an + 0.05) * R); ctx.fill();
    }
    const cg = ctx.createRadialGradient(ex, ey, R * 0.9, ex, ey, R * 1.9);   // the corona
    cg.addColorStop(0, 'rgba(255,250,220,0.95)'); cg.addColorStop(0.15, 'rgba(255,200,90,0.7)'); cg.addColorStop(0.5, 'rgba(220,60,20,0.3)'); cg.addColorStop(1, 'rgba(120,0,0,0)');
    ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(ex, ey, R * 1.9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#050101'; ctx.beginPath(); ctx.arc(ex, ey, R, 0, Math.PI * 2); ctx.fill();   // the BLACK SUN
    ctx.strokeStyle = 'rgba(255,255,240,' + (0.7 + 0.3 * Math.sin(time * 3)) + ')'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(ex, ey, R + 1, 0, Math.PI * 2); ctx.stroke();
    ctx.restore(); }
  // Jagged black mountains (two layers, slight parallax with the camera)
  const peaks = (list, base, col, k) => {
    ctx.fillStyle = col;
    for (const p of list) {
      const x = p.x - par * k;
      ctx.beginPath(); ctx.moveTo(snap(x - p.w / 2), base); ctx.lineTo(snap(x - p.w * 0.12), snap(base - p.h * 0.7));
      ctx.lineTo(snap(x), snap(base - p.h)); ctx.lineTo(snap(x + p.w * 0.18), snap(base - p.h * 0.62)); ctx.lineTo(snap(x + p.w / 2), base); ctx.fill();
    }
  };
  peaks(hellPeaksFar, 478, '#2a0604', 0.05);
  peaks(hellPeaksNear, 486, '#140302', 0.1);
  // FIRE GEYSERS: columns of fire erupting out of the lava sea
  for (const q of hellGeysers) {
    const ph = ((time + q.off) % q.period) / q.period;        // 0..1 through its cycle
    if (ph > 0.42) continue;
    const k = Math.sin(ph / 0.42 * Math.PI);                  // shoots up, falls back
    const h = 60 + 260 * k, x = q.x - par * 0.12;
    for (let j = 0; j < 3; j++) {
      ctx.fillStyle = ['rgba(255,60,10,0.75)', 'rgba(255,150,30,0.8)', 'rgba(255,235,120,0.9)'][j];
      const w = q.w * (1 - j * 0.3) * (0.8 + 0.2 * Math.sin(time * 30 + j));
      ctx.beginPath(); ctx.moveTo(snap(x - w), 492); ctx.quadraticCurveTo(snap(x - w * 0.4), snap(492 - h * 0.6), snap(x), snap(492 - h * (1 - j * 0.15)));
      ctx.quadraticCurveTo(snap(x + w * 0.4), snap(492 - h * 0.6), snap(x + w), 492); ctx.fill();
    }
  }
  // LAVA SEA far below: bright molten surface, darker crust further down, waves rolling across
  const lg = ctx.createLinearGradient(0, 480, 0, H);
  lg.addColorStop(0, '#ffd23f'); lg.addColorStop(0.06, '#ff7a1a'); lg.addColorStop(0.35, '#c22a08'); lg.addColorStop(1, '#4a0803');
  ctx.fillStyle = lg; ctx.fillRect(0, snap(480), W, H);
  for (let r = 0; r < 6; r++) {                                // wave crests
    const y = 492 + r * 34, sp = 30 + r * 12;
    ctx.fillStyle = r < 2 ? 'rgba(255,240,150,0.55)' : 'rgba(255,150,40,0.35)';
    for (let x = -80; x < W + 80; x += 150) {
      const xx = (x + time * sp * (r % 2 ? 1 : -1)) % (W + 160) - 80;
      ctx.fillRect(snap(xx), snap(y + Math.sin(time * 2 + x) * 3), snap(60 - r * 5), PX());
    }
  }
  // Bubbles popping on the lava
  for (let i = 0; i < 10; i++) {
    const t = (time * 0.7 + i * 0.37) % 1, x = (i * 137 + 60) % W, y = 500 + (i * 53) % 180;
    if (t < 0.6) { ctx.fillStyle = 'rgba(255,220,90,0.7)'; ctx.beginPath(); ctx.arc(x, y, 2 + t * 8, Math.PI, 0); ctx.fill(); }
  }
  // Embers rising through the whole scene
  for (const e of hellEmbers) {
    const y = H - ((H - e.y + time * e.s) % (H + 20));
    const x = (e.x + Math.sin(time * 1.3 + e.d) * 26 + W) % W;
    ctx.fillStyle = (Math.floor(time * 10 + e.d * 3) % 3) ? '#ff8a2a' : '#ffe066';
    const sz = (e.big ? 2 : 1) * PX();
    ctx.fillRect(snap(x), snap(y), sz, sz);
  }
  // Heat haze tint, breathing with the glow
  ctx.fillStyle = `rgba(255,40,0,${0.03 + 0.04 * pulse})`; ctx.fillRect(-OX, -OY, SW, SH);
}
function drawHellStage() {
  const s = STAGE, pulse = 0.5 + 0.5 * Math.sin(time * 3);
  // Obsidian slab: glossy black-red rock, tapering underneath
  for (let y = 0; y < s.h; y += 3) {
    const inset = snap((y / s.h) * 30);
    ctx.fillStyle = y < 18 ? '#2b0e0a' : y < 60 ? '#1c0807' : y < 100 ? '#120505' : '#0a0303';
    ctx.fillRect(s.x + inset, s.y + y, s.w - inset * 2, 3);
  }
  // Glowing lava veins through the rock (pulsing)
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const pts of hellCracks) {
    for (const [w, col] of [[7, `rgba(200,30,0,${0.35 + 0.25 * pulse})`], [3.5, `rgba(255,120,20,${0.7 + 0.3 * pulse})`], [1.5, '#ffe066']]) {
      ctx.strokeStyle = col; ctx.lineWidth = w;
      ctx.beginPath(); pts.forEach(([x, y], i) => { const X = s.x + x, Y = s.y + y; if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); }); ctx.stroke();
    }
  }
  // Lava dripping off the underside
  for (let i = 0; i < 8; i++) {
    const t = (time * 0.8 + i * 0.29) % 1, x = s.x + 80 + i * 140 + (i % 2) * 30;
    const inset = 30 * 0.95, y0 = s.y + s.h - 4;
    if (x < s.x + inset || x > s.x + s.w - inset) continue;
    ctx.fillStyle = '#ff6a1a';
    ctx.fillRect(snap(x), snap(y0), PX() * 1.5, snap(6 + t * 10));
    if (t > 0.5) { ctx.fillStyle = '#ffb02e'; ctx.fillRect(snap(x), snap(y0 + 20 + (t - 0.5) * 260), PX() * 1.5, PX() * 2); }
  }
  // Red-hot surface edge
  ctx.fillStyle = '#3d120c'; ctx.fillRect(s.x, s.y, s.w, 9);
  ctx.fillStyle = `rgba(255,${90 + 60 * pulse | 0},20,1)`; ctx.fillRect(s.x, s.y, s.w, 3);
  // Flames licking up along the edge of the slab (behind the fighters)
  for (let x = s.x + 6; x < s.x + s.w; x += 26) {
    const k = hash(Math.floor(time * 14) + x * 0.37);
    if (k < 0.35) continue;
    const h = 8 + k * 16;
    ctx.fillStyle = k > 0.8 ? '#ffe066' : k > 0.6 ? '#ffb02e' : '#ff5a1a';
    ctx.beginPath(); ctx.moveTo(snap(x - 6), s.y + 1); ctx.lineTo(snap(x + (k - 0.5) * 6), snap(s.y - h)); ctx.lineTo(snap(x + 6), s.y + 1); ctx.fill();
  }
  // Two huge pillars of fire roaring up at each end of the stage
  for (const ex of [s.x + 8, s.x + s.w - 8]) {
    for (let j = 0; j < 4; j++) {
      const flick = Math.sin(time * (18 + j * 5) + ex) * 0.5 + 0.5;
      const h = 110 - j * 22 + flick * 26, w = 26 - j * 5;
      ctx.fillStyle = ['rgba(180,20,0,0.85)', '#ff4a12', '#ff9a2a', '#ffe680'][j];
      ctx.beginPath(); ctx.moveTo(snap(ex - w), s.y + 2);
      ctx.quadraticCurveTo(snap(ex - w * 0.8 + flick * 6), snap(s.y - h * 0.55), snap(ex + (flick - 0.5) * 10), snap(s.y - h));
      ctx.quadraticCurveTo(snap(ex + w * 0.8 - flick * 6), snap(s.y - h * 0.55), snap(ex + w), s.y + 2); ctx.fill();
    }
    ctx.fillStyle = '#1a0605'; ctx.fillRect(snap(ex - 16), s.y - 4, 32, 10);          // brazier base
  }
  for (const st of stains) {
    ctx.globalAlpha = Math.min(1, st.life);
    ctx.fillStyle = st.color;
    ctx.fillRect(snap(st.x), st.y, PX() * st.w * 1.5, PX());
  }
  ctx.globalAlpha = 1;
}

// the tower itself (cut away): the back wall of every storey with its big windows, steel columns, the floor slabs (hazard
// stripes on their open edges), and on the roof a helipad, a water tank and the antenna mast with its blinking light
function drawTowerStage() {
  const s = STAGE, vb = viewBounds(), floors = PLATFORMS.slice().sort((a, b) => b.y - a.y);
  const storeys = [{ x: s.x, w: s.w, y: s.y }, ...floors];          // (each slab, bottom up - the storey above it runs to the next one)
  // below the main floor: the lower floors of the building, falling away into the haze
  const bot = Math.max(vb.b + 40, s.y + s.h + 200);
  const lg = ctx.createLinearGradient(0, s.y + s.h, 0, bot);
  lg.addColorStop(0, '#232838'); lg.addColorStop(1, 'rgba(35,40,56,0.15)');
  ctx.fillStyle = lg; ctx.fillRect(s.x + 30, s.y + s.h, s.w - 60, bot - s.y - s.h);
  ctx.fillStyle = 'rgba(255,214,140,0.22)';
  for (let y = s.y + s.h + 30; y < bot; y += 60) for (let x = s.x + 50; x < s.x + s.w - 70; x += 46) if ((x * 7 + y * 3) % 5 < 2) ctx.fillRect(x, y, 26, 30);
  // each storey: back wall + windows + columns
  for (let i = 0; i < storeys.length - 1; i++) {
    const lo = storeys[i], hi = storeys[i + 1], x = hi.x, w = hi.w, y0 = hi.y, y1 = lo.y;   // (the storey is as wide as its ceiling)
    if (y1 < vb.t - 20 || y0 > vb.b + 20) continue;
    ctx.fillStyle = '#2b3246'; ctx.fillRect(x + 10, y0, w - 20, y1 - y0);
    const ww = 92, gap = 18, n = Math.floor((w - 40) / (ww + gap)), x0 = x + (w - (n * (ww + gap) - gap)) / 2;
    for (let k = 0; k < n; k++) {                                  // the big windows: the dusk sky behind
      const wx = x0 + k * (ww + gap), wy = y0 + 24, wh = y1 - y0 - 44;
      const g = ctx.createLinearGradient(0, wy, 0, wy + wh); g.addColorStop(0, '#45507e'); g.addColorStop(1, '#b0687a');
      ctx.fillStyle = g; ctx.fillRect(wx, wy, ww, wh);
      ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.beginPath(); ctx.moveTo(wx + 10, wy); ctx.lineTo(wx + 34, wy); ctx.lineTo(wx + 8, wy + wh); ctx.lineTo(wx - 16 + 10, wy + wh); ctx.fill();   // (a glint)
      ctx.fillStyle = '#1b2030'; ctx.fillRect(wx + ww / 2 - 2, wy, 4, wh); ctx.fillRect(wx, wy + wh * 0.55, ww, 3);   // mullions
    }
    ctx.fillStyle = '#3c4458';                                     // steel columns at the ends
    ctx.fillRect(x + 10, y0, 14, y1 - y0); ctx.fillRect(x + w - 24, y0, 14, y1 - y0);
    ctx.fillStyle = 'rgba(255,230,160,0.5)';                       // ceiling lights
    for (let lx = x + 80; lx < x + w - 80; lx += 160) ctx.fillRect(lx, y0 + 14, 40, 3);
  }
  // the main floor: a thick slab of concrete and steel
  ctx.fillStyle = '#4a5160'; ctx.fillRect(s.x, s.y, s.w, s.h);
  ctx.fillStyle = '#3a404d'; for (let y = s.y + 30; y < s.y + s.h; y += 36) ctx.fillRect(s.x, y, s.w, 6);
  ctx.fillStyle = '#2a2f3a'; for (let x = s.x + 40; x < s.x + s.w; x += 120) ctx.fillRect(x, s.y + 12, 8, s.h - 12);
  // every slab: concrete top, steel edge with rivets, HAZARD STRIPES at the open ends
  const slab = (x, y, w, th) => {
    ctx.fillStyle = '#9aa0ab'; ctx.fillRect(x, y, w, 5);
    ctx.fillStyle = '#5c6372'; ctx.fillRect(x, y + 5, w, th - 5);
    ctx.fillStyle = '#7a8190'; for (let rx = x + 12; rx < x + w - 8; rx += 26) ctx.fillRect(rx, y + th - 6, 3, 3);
    for (const ex of [x, x + w - 34]) {
      ctx.save(); ctx.beginPath(); ctx.rect(ex, y + 5, 34, th - 5); ctx.clip();
      ctx.fillStyle = '#f2c230'; ctx.fillRect(ex, y + 5, 34, th - 5); ctx.fillStyle = '#1a1a1a';
      for (let k = -2; k < 6; k++) { ctx.beginPath(); ctx.moveTo(ex + k * 10, y + th); ctx.lineTo(ex + k * 10 + 5, y + th); ctx.lineTo(ex + k * 10 + 5 + th, y + 5); ctx.lineTo(ex + k * 10 + th, y + 5); ctx.fill(); }
      ctx.restore();
    }
  };
  slab(s.x, s.y, s.w, 16);
  for (const p of floors) slab(p.x, p.y, p.w, 16);
  // THE ROOF
  const roof = floors.find(p => p.roof);
  if (roof) {
    const cx = roof.x + roof.w / 2, y = roof.y;
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3;   // helipad (drawn flat on the deck, from the side: a stripe)
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(cx - 120, y - 2, 240, 2);
    ctx.fillStyle = '#3c4458'; ctx.fillRect(roof.x + 30, y - 70, 70, 70);  // a water tank on stilts
    ctx.fillStyle = '#58606f'; ctx.fillRect(roof.x + 26, y - 110, 78, 44); ctx.beginPath(); ctx.moveTo(roof.x + 22, y - 110); ctx.lineTo(roof.x + 65, y - 135); ctx.lineTo(roof.x + 108, y - 110); ctx.fill();
    ctx.fillStyle = '#2b3246'; ctx.fillRect(roof.x + 36, y - 66, 6, 66); ctx.fillRect(roof.x + 88, y - 66, 6, 66);
    ctx.fillStyle = '#4a5160'; ctx.fillRect(roof.x + roof.w - 130, y - 40, 90, 40);   // the stair housing
    ctx.fillStyle = '#2b3246'; ctx.fillRect(roof.x + roof.w - 110, y - 32, 26, 32);
    ctx.fillStyle = '#5c6372'; ctx.fillRect(cx - 4, y - 300, 8, 300);   // THE ANTENNA
    for (let k = 0; k < 6; k++) { ctx.fillRect(cx - 26 + k * 2, y - 40 - k * 44, 52 - k * 4, 3); }
    const on = Math.sin(time * 4) > 0;
    ctx.fillStyle = on ? '#ff3030' : '#5a1010'; ctx.beginPath(); ctx.arc(cx, y - 306, 7, 0, Math.PI * 2); ctx.fill();
    if (on) { ctx.fillStyle = 'rgba(255,60,60,0.25)'; ctx.beginPath(); ctx.arc(cx, y - 306, 22, 0, Math.PI * 2); ctx.fill(); }
  }
  for (const st of stains) { ctx.globalAlpha = Math.min(1, st.life); ctx.fillStyle = st.color; ctx.fillRect(snap(st.x), st.y, PX() * st.w * 1.5, PX()); }
  ctx.globalAlpha = 1;
}
// THE ARENA: the floor runs flat out past both KO lines - black mats ringside, then the barricade with the front rows of the
// crowd behind it on the right, and on the left the ENTRANCE: a ramp coming down from the entrance stage (its big screen,
// the lights) onto the floor. In the middle the RING sits up on the floor: the blue skirt, the steel steps at its corners,
// the mat on top, the posts and the three ropes.
const ringFans = Array.from({ length: 60 }, (_, i) => ({ x: i * 26 + (i % 3) * 7, s: rnd(), c: rnd() }));
function drawRingStage() {
  const s = STAGE, L = ringL(), R = ringR(), T = ringTop(), mid = (L + R) / 2;
  // --- the ENTRANCE (left): the stage set + big screen, and the ramp down to the floor ---
  if (!(typeof BG3 !== 'undefined' && BG3.drew)) {                 // (the 3D background has its own entrance and crowd)
  const eX0 = L - 900, eX1 = L - 520, eY = s.y - 120;                 // the entrance stage
  ctx.fillStyle = '#0c0c16'; ctx.fillRect(eX0 - 40, eY - 260, eX1 - eX0 + 80, 260);   // the set behind it
  ctx.fillStyle = '#1a1a30'; ctx.fillRect(eX0, eY - 230, eX1 - eX0, 150);              // the big screen
  const scr = ctx.createLinearGradient(eX0, 0, eX1, 0); scr.addColorStop(0, '#3a1a6e'); scr.addColorStop(0.5, '#d8262a'); scr.addColorStop(1, '#2a5bd8');
  ctx.globalAlpha = 0.55 + 0.15 * Math.sin(time * 2); ctx.fillStyle = scr; ctx.fillRect(eX0 + 10, eY - 220, eX1 - eX0 - 20, 130); ctx.globalAlpha = 1;
  ctx.fillStyle = '#ffffff'; ctx.font = `40px ${MARKER_FONT}`; ctx.textAlign = 'center'; ctx.fillText('DB', (eX0 + eX1) / 2, eY - 140);
  ctx.font = `14px ${MARKER_FONT}`; ctx.fillText('DOODLE BROTHERS WRESTLING', (eX0 + eX1) / 2, eY - 112);
  for (let k = 0; k < 6; k++) {                                       // the lights on the set, chasing
    const on = Math.floor(time * 6 + k) % 3 === 0; ctx.fillStyle = on ? '#ffe9a0' : '#3a3550';
    ctx.beginPath(); ctx.arc(eX0 + 20 + k * (eX1 - eX0 - 40) / 5, eY - 244, 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#26263a'; ctx.fillRect(eX0 - 40, eY, eX1 - eX0 + 80, s.y - eY);       // the entrance stage itself
  ctx.fillStyle = '#3a3a58'; ctx.fillRect(eX0 - 40, eY, eX1 - eX0 + 80, 6);
  const rX0 = eX1 + 40, rX1 = L - 200;                                // THE RAMP: down from the stage onto the floor
  ctx.fillStyle = '#20203a'; ctx.beginPath(); ctx.moveTo(rX0, eY); ctx.lineTo(rX1, s.y); ctx.lineTo(rX0, s.y); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#3a3a58'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(eX0 - 40, eY); ctx.lineTo(rX0, eY); ctx.lineTo(rX1, s.y); ctx.stroke();
  for (let k = 0; k <= 10; k++) {                                     // LED strip along its edge
    const x = lerp(rX0, rX1, k / 10), y = lerp(eY, s.y, k / 10), on = (Math.floor(time * 8) - k) % 4 === 0;
    ctx.fillStyle = on ? '#ffffff' : k % 2 ? '#2a5bd8' : '#d8262a'; ctx.fillRect(x - 3, y - 6, 6, 4);
  }
  // --- the BARRICADE and the front rows of the crowd (right side, past ringside) ---
  const bX0 = R + 240;
  for (const c of ringFans) {
    const x = bX0 + 20 + c.x, y = s.y - 58 + Math.sin(time * (4 + c.c * 3) + c.s * 20) * (c.c < 0.35 ? 5 : 1.5);
    ctx.fillStyle = c.c < 0.5 ? '#3d3a5e' : '#4a4672';
    ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(x - 13, y + 7, 26, 34);
    if (c.c < 0.2) { ctx.fillRect(x - 17, y - 22, 5, 26); ctx.fillRect(x + 12, y - 22, 5, 26); }   // (arms up)
    if (c.s > 0.97 - 0.02 * Math.sin(time * 9 + c.c * 40)) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x + 4, y - 2, 3, 0, Math.PI * 2); ctx.fill(); }   // camera flashes
  }
  ctx.fillStyle = '#0d0c18'; ctx.fillRect(bX0, s.y - 26, 2400, 26);                    // the barricade
  ctx.fillStyle = '#4a4a66'; ctx.fillRect(bX0, s.y - 26, 2400, 4);
  }
  // --- the ARENA FLOOR (it goes on past the KO lines) ---
  ctx.fillStyle = '#16161f'; ctx.fillRect(s.x, s.y, s.w, s.h + 400);
  ctx.fillStyle = '#22222e'; for (let y = s.y + 22; y < s.y + s.h + 400; y += 30) ctx.fillRect(s.x, y, s.w, 3);
  ctx.fillStyle = '#2c2c3a'; ctx.fillRect(s.x, s.y, s.w, 8);
  ctx.fillStyle = '#34344a'; ctx.fillRect(L - 200, s.y, R - L + 400, 8);              // the ringside mats
  // --- THE RING (raised) ---
  ctx.fillStyle = '#1b3a8a'; ctx.fillRect(L, T, R - L, s.y - T);                       // the skirt
  ctx.fillStyle = '#16307a'; for (let x = L + 30; x < R; x += 60) ctx.fillRect(x, T + 10, 3, s.y - T - 10);   // its folds
  ctx.fillStyle = '#ffffff'; ctx.font = `26px ${MARKER_FONT}`; ctx.textAlign = 'center'; ctx.globalAlpha = 0.85;
  ctx.fillText('DOODLE BROTHERS WRESTLING', mid, T + 42); ctx.globalAlpha = 1;
  for (const [x, d] of [[L, -1], [R, 1]]) {                           // the steel steps at the corners
    ctx.fillStyle = '#7d828e';
    for (let k = 0; k < 3; k++) ctx.fillRect(d < 0 ? x - 46 + k * 14 : x + k * 0, s.y - (k + 1) * 18, 46 - k * 14, 18);
    ctx.fillStyle = '#a7acb6'; for (let k = 0; k < 3; k++) ctx.fillRect(d < 0 ? x - 46 + k * 14 : x, s.y - (k + 1) * 18, 46 - k * 14, 3);
  }
  ctx.fillStyle = '#d9d6cc'; ctx.fillRect(L, T, R - L, 8);                             // the mat
  ctx.fillStyle = '#b8b4a8'; ctx.fillRect(L, T + 6, R - L, 3);
  const ropes = [['#d8262a', 34], ['#f2f2f2', 62], ['#2a5bd8', 90]];
  for (const [col, h] of ropes) {                                                     // the ropes (sagging a touch)
    ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(L, T - h); ctx.quadraticCurveTo(mid, T - h + 5, R, T - h); ctx.stroke();
  }
  for (const x of [L, R]) {                                                           // the corner posts + turnbuckle pads
    ctx.fillStyle = '#9aa0ab'; ctx.fillRect(x - 6, T - 108, 12, 108);
    for (const [col, h] of ropes) { ctx.fillStyle = col; ctx.fillRect(x - 9, T - h - 9, 18, 18); }
  }
  for (const st of stains) { ctx.globalAlpha = Math.min(1, st.life); ctx.fillStyle = st.color; ctx.fillRect(snap(st.x), st.y, PX() * st.w * 1.5, PX()); }
  ctx.globalAlpha = 1;
}
// the RING: a raised square of pale stone tiles with a dark blue rim, on the GRASS (the ring-out zone - it runs out past the
// KO lines both ways)
function drawTourneyStage() {
  const s = STAGE, gy = grassY();
  const grass = ctx.createLinearGradient(0, gy, 0, gy + 500);
  grass.addColorStop(0, '#4fae45'); grass.addColorStop(1, '#2f7d2c');
  ctx.fillStyle = grass; ctx.fillRect(BLAST.left - 600, gy, BLAST.right - BLAST.left + 1200, 900);
  ctx.fillStyle = 'rgba(255,255,255,0.06)'; for (let x = Math.floor((BLAST.left - 600) / 80) * 80; x < BLAST.right + 600; x += 160) ctx.fillRect(x, gy, 80, 900);   // mowing stripes
  { const by = s.y + TOURNEY.rim, bh = gy - by;                                        // THE RING'S STONE BASE, standing on the grass
    const st = ctx.createLinearGradient(0, by, 0, gy); st.addColorStop(0, '#a9b2bc'); st.addColorStop(1, '#7d8792');
    ctx.fillStyle = st; ctx.fillRect(s.x, by, s.w, bh);
    ctx.strokeStyle = 'rgba(60,70,85,0.45)'; ctx.lineWidth = 1.5;                       // the stone blocks
    const rows = Math.max(2, Math.round(bh / 34));
    for (let r = 1; r < rows; r++) { const y = by + bh * r / rows; ctx.beginPath(); ctx.moveTo(s.x, y); ctx.lineTo(s.x + s.w, y); ctx.stroke(); }
    for (let r = 0; r < rows; r++) { const y0 = by + bh * r / rows, y1 = by + bh * (r + 1) / rows, off = r % 2 ? 0.5 : 0;
      for (let x = s.x + (off * s.w / 12); x < s.x + s.w; x += s.w / 12) { ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke(); } }
    const sh = ctx.createLinearGradient(0, by, 0, by + 18); sh.addColorStop(0, 'rgba(0,0,0,0.3)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sh; ctx.fillRect(s.x, by, s.w, 18);                                 // (in the rim's shadow)
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(s.x - 18, gy - 3, s.w + 36, 6);     // its shadow on the grass
    ctx.fillStyle = '#7fd06f'; ctx.fillRect(BLAST.left - 600, gy, BLAST.right - BLAST.left + 1200, 3); }   // (the grass's lit edge - the floor you can stand on)
  ctx.fillStyle = '#2a4fa0'; ctx.fillRect(s.x - 6, s.y + 8, s.w + 12, TOURNEY.rim - 8 + 4);   // the rim (front face)
  ctx.fillStyle = '#d7dde3'; ctx.fillRect(s.x, s.y, s.w, 10);                        // the tile surface
  ctx.fillStyle = '#c3ccd5'; ctx.fillRect(s.x, s.y + 10, s.w, TOURNEY.rim - 12);
  ctx.strokeStyle = 'rgba(80,95,115,0.55)'; ctx.lineWidth = 1.5;                       // the tile grid
  for (let x = s.x; x <= s.x + s.w + 1; x += s.w / 16) { ctx.beginPath(); ctx.moveTo(x, s.y); ctx.lineTo(x, s.y + TOURNEY.rim - 2); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(s.x, s.y + 10); ctx.lineTo(s.x + s.w, s.y + 10); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(s.x, s.y, s.w, 2);            // (the lit edge)
  for (const st of stains) { ctx.globalAlpha = Math.min(1, st.life); ctx.fillStyle = st.color; ctx.fillRect(snap(st.x), st.y, PX() * st.w * 1.5, PX()); }
  ctx.globalAlpha = 1;
}
function drawStage() {
  if (stageDef.castle) return drawCastleStage();
  if (stageDef.sanctum) return drawSanctumStage();
  if (stageDef.chamber) return drawChamberStage();
  if (stageDef.valley) return drawValleyStage();
  if (stageDef.lookout) return drawLookoutStage();
  if (stageDef.wasteland) return drawWastelandStage();
  if (stageDef.diner) return drawDinerStage();
  if (stageDef.ship) return drawShipStage();
  if (stageDef.arctic) return drawGlacierStage();
  if (stageDef.tourney) return drawTourneyStage();
  if (stageDef.ring) return drawRingStage();
  if (stageDef.tower) return drawTowerStage();
  if (stageDef.walkoff) return drawHillsStage();
  if (stageDef.pit) return drawPitStage();
  if (stageDef.hell) return drawHellStage();
  const s = STAGE;
  // Rocky mesa: dusty top, dark cracked rock underneath
  for (let y = 0; y < s.h; y += 3) {
    const inset = snap((y / s.h) * 24);
    ctx.fillStyle = y < 24 ? '#56493f' : y < 70 ? '#433a35' : y < 110 ? '#332c29' : '#26211f';
    ctx.fillRect(s.x + inset, s.y + y, s.w - inset * 2, 3);
  }
  ctx.strokeStyle = '#1a1716';
  ctx.lineWidth = 3;
  for (let i = 0; i < 7; i++) {                     // cracks
    const x = s.x + 60 + i * 95;
    ctx.beginPath();
    ctx.moveTo(snap(x), s.y + 14);
    ctx.lineTo(snap(x + 14), s.y + 50);
    ctx.lineTo(snap(x + 4), s.y + 80);
    ctx.lineTo(snap(x + 20), s.y + 120);
    ctx.stroke();
  }
  ctx.fillStyle = '#978069'; ctx.fillRect(s.x, s.y, s.w, 9);    // dusty top
  ctx.fillStyle = '#b39a7f'; ctx.fillRect(s.x, s.y, s.w, 3);

  for (const p of PLATFORMS) {
    ctx.fillStyle = '#26211f'; ctx.fillRect(p.x + 6, p.y + 9, p.w - 12, 9);
    ctx.fillStyle = '#6b5a4c'; ctx.fillRect(p.x, p.y, p.w, 12);
    ctx.fillStyle = '#b39a7f'; ctx.fillRect(p.x, p.y, p.w, 3);
  }

  for (const st of stains) {
    ctx.globalAlpha = Math.min(1, st.life);
    ctx.fillStyle = st.color;
    ctx.fillRect(snap(st.x), st.y, PX() * st.w * 1.5, PX());
  }
  ctx.globalAlpha = 1;
}

