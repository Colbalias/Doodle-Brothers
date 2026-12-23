// =====================================================================
//  WAFFLE HUT - a stage: an all-night waffle diner off the highway, late at night under a full moon. The fight's out in
//  its PARKING LOT - a WALK-OFF floor, the lot just keeps going off into the dark past both KO lines (like Checker Hills).
//  THE PLATFORMS (see STAGE_LIST): the diner's flat ROOF (the top of its glowing yellow sign band), the top of the tall
//  tiled ROAD SIGN out front on its pole, and the roof of the red car parked by the door.
//  (The name on the signs is DINER.name - one place to change it.)
// =====================================================================
const DINER = { name: ['WAFFLE', 'HUT'], ink: '#14110c', yellow: '#f6c937', glow: 'rgba(255,214,110,' };
const dnPlat = tag => PLATFORMS.find(p => p.tag === tag);

// ---------------- the night sky, the moon, the trees and power lines (screen space, like every background) ----------------
function drawDinerBackground() {
  const par = cam.x - W / 2;
  const g = ctx.createLinearGradient(0, -OY, 0, H + OY);
  g.addColorStop(0, '#05060b'); g.addColorStop(0.55, '#0c1020'); g.addColorStop(0.72, '#1a1c2a'); g.addColorStop(1, '#0a0a0e');
  ctx.fillStyle = g; ctx.fillRect(-OX, -OY, SW, SH);
  // a few STARS
  for (let k = 0; k < 40; k++) {
    const x = -OX + hash(k * 3.7) * SW - par * 0.01, y = -OY + hash(k * 9.1) * (360 + OY), tw = 0.4 + 0.6 * Math.abs(Math.sin(time * (0.6 + hash(k) * 1.4) + k));
    ctx.fillStyle = `rgba(230,236,255,${0.25 + 0.45 * tw * hash(k * 1.3)})`; ctx.fillRect(x, y, 1.6, 1.6);
  }
  // THE FULL MOON, low on the left: a soft halo round it
  const mx = W * 0.12 - par * 0.015, my = 190;
  const hg = ctx.createRadialGradient(mx, my, 10, mx, my, 160); hg.addColorStop(0, 'rgba(255,248,226,0.35)'); hg.addColorStop(1, 'rgba(255,248,226,0)');
  ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(mx, my, 160, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f4efdf'; ctx.beginPath(); ctx.arc(mx, my, 22, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(170,160,140,0.35)';                         // (its craters)
  for (const [dx, dy, r] of [[-7, -5, 5], [6, 3, 4], [-2, 9, 3], [8, -8, 2.5]]) { ctx.beginPath(); ctx.arc(mx + dx, my + dy, r, 0, Math.PI * 2); ctx.fill(); }
  // THE TREELINE: dark woods along the back of the lot
  ctx.fillStyle = '#07080c'; ctx.beginPath(); ctx.moveTo(-OX, H + OY);
  for (let x = -OX - 40; x <= -OX + SW + 40; x += 18) { const u = x + par * 0.06; ctx.lineTo(x, 400 - 30 * hash(Math.floor(u / 18) * 2.3) - 14 * Math.sin(u * 0.01)); }
  ctx.lineTo(-OX + SW, H + OY); ctx.closePath(); ctx.fill();
  // POWER POLES and their sagging lines (off to the right, behind the diner)
  ctx.strokeStyle = '#1d1e24'; ctx.lineWidth = 5;
  const poles = [0.62, 0.9, 1.18].map(u => -OX + SW * u - par * 0.08);
  for (const x of poles) { ctx.beginPath(); ctx.moveTo(x, 430); ctx.lineTo(x, 250); ctx.stroke(); ctx.fillStyle = '#1d1e24'; ctx.fillRect(x - 24, 262, 48, 4); }
  ctx.strokeStyle = 'rgba(40,42,52,0.9)'; ctx.lineWidth = 1.3;
  for (let i = 0; i < poles.length - 1; i++) for (const dy of [264, 274]) {
    const a = poles[i], b = poles[i + 1]; ctx.beginPath(); ctx.moveTo(a - 20, dy); ctx.quadraticCurveTo((a + b) / 2, dy + 40, b - 20, dy); ctx.stroke();
  }
  // far off, the lights of the highway
  for (let k = 0; k < 7; k++) { const x = -OX + hash(k * 5.1) * SW - par * 0.05, y = 410 + hash(k * 2.2) * 8; ctx.fillStyle = 'rgba(255,190,120,0.55)'; ctx.fillRect(x, y, 2, 2); }
}

// ---------------- the lot, the diner, the sign, the car (world space) ----------------
function drawDinerStage() {
  const s = STAGE, L = s.x, R = s.x + s.w, roof = dnPlat('roof'), sign = dnPlat('sign'), car = dnPlat('car');
  const bx0 = roof ? roof.x : 470, bx1 = roof ? roof.x + roof.w : 1010, top = roof ? roof.y : 318, mid = (bx0 + bx1) / 2;
  // THE LOT: worn asphalt, right out past both KO lines
  const ag = ctx.createLinearGradient(0, s.y, 0, s.y + s.h); ag.addColorStop(0, '#3a3a3e'); ag.addColorStop(1, '#141417');
  ctx.fillStyle = ag; ctx.fillRect(L, s.y, s.w, s.h + 900);
  ctx.fillStyle = '#4b4b50'; ctx.fillRect(L, s.y, s.w, 3);
  ctx.strokeStyle = 'rgba(20,20,22,0.8)'; ctx.lineWidth = 1.5; ctx.beginPath();   // cracks and patches
  for (let k = 0; k < 18; k++) { const x = L + hash(k * 6.3) * s.w, y = s.y + 6 + hash(k * 2.9) * 30; ctx.moveTo(x, y); ctx.lineTo(x + 20, y + 4); ctx.lineTo(x + 34, y + 2); }
  ctx.stroke();
  // the PARKING SPACES: white stripes (seen from the side: thin slanted marks along the top of the lot), one blue space
  ctx.fillStyle = 'rgba(235,235,225,0.75)';
  for (let x = Math.ceil((L - 40) / 110) * 110 + 40; x < R; x += 110) { if (x > bx0 - 60 && x < bx1 + 30) continue; ctx.beginPath(); ctx.moveTo(x, s.y + 1); ctx.lineTo(x + 26, s.y + 1); ctx.lineTo(x + 6, s.y + 9); ctx.lineTo(x - 20, s.y + 9); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle = 'rgba(60,120,220,0.7)'; ctx.fillRect(bx0 - 210, s.y + 1, 90, 8);
  // THE SIDEWALK along the front of the diner, and its yellow BOLLARDS
  ctx.fillStyle = '#8c8a84'; ctx.fillRect(bx0 - 30, s.y - 6, bx1 - bx0 + 60, 6);
  ctx.fillStyle = '#b5b2aa'; ctx.fillRect(bx0 - 30, s.y - 6, bx1 - bx0 + 60, 2);
  // THE DINER
  if (roof) drawDinerBuilding(bx0, bx1, top, s.y - 6);
  for (let x = bx0 - 10; x <= bx1 + 10; x += (bx1 - bx0 + 20) / 6) {
    const blue = Math.abs(x - mid) < 40;                            // (the blue one, by the door)
    ctx.fillStyle = blue ? '#2f6fd8' : DINER.yellow; ctx.fillRect(x - 5, s.y - 44, 10, 38);
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x - 5, s.y - 44, 3, 38);
    ctx.fillStyle = blue ? '#1d4a99' : '#b88f1c'; ctx.beginPath(); ctx.ellipse(x, s.y - 44, 5, 2.5, 0, 0, Math.PI * 2); ctx.fill();
  }
  // THE ROAD SIGN out front: a tall pole, its lamps, the tiled sign up top (its top = a platform)
  if (sign) drawDinerSign(sign, s.y);
  // THE CAR parked by the door (its roof = a platform)
  if (car) drawDinerCar(car, s.y);
  // the landscaping island at the foot of the sign: a curb, a couple of boulders
  if (sign) { const x = sign.x + sign.w / 2;
    ctx.fillStyle = '#6f6d68'; ctx.fillRect(x - 110, s.y - 8, 220, 8); ctx.fillStyle = '#9a978f'; ctx.fillRect(x - 110, s.y - 8, 220, 2);
    for (const [dx, w, h] of [[-70, 34, 26], [52, 40, 22]]) { ctx.fillStyle = '#77736b'; ctx.beginPath(); ctx.ellipse(x + dx, s.y - 8, w, h, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = 'rgba(255,220,150,0.25)'; ctx.beginPath(); ctx.ellipse(x + dx - w * 0.25, s.y - 8 - h * 0.55, w * 0.5, h * 0.3, 0, 0, Math.PI * 2); ctx.fill(); } }
  // THE DARK: the light falls off away from the diner - the far ends of the lot are near black
  const dg = ctx.createRadialGradient(mid, s.y - 60, 220, mid, s.y - 60, 1300);
  dg.addColorStop(0, 'rgba(4,4,8,0)'); dg.addColorStop(0.55, 'rgba(4,4,8,0.35)'); dg.addColorStop(1, 'rgba(4,4,8,0.82)');
  ctx.fillStyle = dg; ctx.fillRect(L, s.y - 2400, s.w, 3400 + s.h);
  // ...and the warm POOL OF LIGHT the diner throws out onto the lot
  const lg = ctx.createRadialGradient(mid, s.y, 40, mid, s.y, 520);
  lg.addColorStop(0, DINER.glow + '0.28)'); lg.addColorStop(1, DINER.glow + '0)');
  ctx.fillStyle = lg; ctx.fillRect(mid - 520, s.y - 60, 1040, 120);
}
function drawDinerBuilding(x0, x1, top, ground) {
  const w = x1 - x0, mid = (x0 + x1) / 2;
  const bandB = top + 40, awnB = bandB + 22, winB = ground - 26;
  // the glow round the whole place
  const hg = ctx.createRadialGradient(mid, (top + ground) / 2, 60, mid, (top + ground) / 2, w * 0.8);
  hg.addColorStop(0, DINER.glow + '0.22)'); hg.addColorStop(1, DINER.glow + '0)');
  ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(mid, (top + ground) / 2, w * 0.8, 0, Math.PI * 2); ctx.fill();
  // the dark brick base under the windows
  ctx.fillStyle = '#2a2220'; ctx.fillRect(x0 + 6, winB, w - 12, ground - winB);
  ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1; ctx.beginPath();
  for (let y = winB + 6; y < ground; y += 6) { ctx.moveTo(x0 + 6, y); ctx.lineTo(x1 - 6, y); }
  ctx.stroke();
  // THE WINDOWS: one long row, lit up warm inside - the counter, the stools, the hanging globe lamps
  ctx.fillStyle = '#ffe9b8'; ctx.fillRect(x0 + 10, awnB, w - 20, winB - awnB);
  const ig = ctx.createLinearGradient(0, awnB, 0, winB); ig.addColorStop(0, 'rgba(255,255,240,0.5)'); ig.addColorStop(1, 'rgba(200,140,60,0.35)');
  ctx.fillStyle = ig; ctx.fillRect(x0 + 10, awnB, w - 20, winB - awnB);
  ctx.fillStyle = '#7a5434'; ctx.fillRect(x0 + 10, winB - 30, w - 20, 10);          // the counter
  ctx.fillStyle = '#c23a2e';
  for (let x = x0 + 30; x < x1 - 20; x += 30) { ctx.fillRect(x - 7, winB - 18, 14, 5); ctx.fillStyle = '#5a5a5a'; ctx.fillRect(x - 1, winB - 13, 2, 13); ctx.fillStyle = '#c23a2e'; }   // the stools
  for (let x = x0 + 50; x < x1 - 30; x += 70) {                        // the globe lamps
    ctx.strokeStyle = '#6b5a40'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, awnB); ctx.lineTo(x, awnB + 12); ctx.stroke();
    ctx.fillStyle = '#fffbe8'; ctx.beginPath(); ctx.arc(x, awnB + 17, 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(60,40,30,0.55)';                              // the late-night regulars at the counter
  for (const u of [0.18, 0.43, 0.71]) { const x = x0 + w * u; ctx.beginPath(); ctx.arc(x, winB - 46, 6, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(x - 6, winB - 40, 12, 16); }
  ctx.fillStyle = '#e8e4da';                                          // the window frames
  for (let x = x0 + 10; x <= x1 - 10; x += (w - 20) / 9) ctx.fillRect(x - 2, awnB, 4, winB - awnB);
  ctx.fillRect(x0 + 10, winB - 3, w - 20, 3);
  ctx.fillStyle = '#3b2b22'; ctx.fillRect(mid - 18, awnB + 6, 36, winB - awnB - 6);   // the door
  ctx.fillStyle = '#ffe9b8'; ctx.fillRect(mid - 13, awnB + 12, 26, winB - awnB - 24);
  // THE AWNING: red and white stripes, slanting out
  ctx.save(); ctx.beginPath(); ctx.moveTo(x0 - 4, bandB); ctx.lineTo(x1 + 4, bandB); ctx.lineTo(x1 + 12, awnB); ctx.lineTo(x0 - 12, awnB); ctx.closePath(); ctx.clip();
  for (let x = x0 - 20, k = 0; x < x1 + 20; x += 14, k++) { ctx.fillStyle = k % 2 ? '#f2ece2' : '#c92f2a'; ctx.fillRect(x, bandB, 14, awnB - bandB); }
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x0 - 20, awnB - 5, w + 40, 5);
  ctx.restore();
  // THE YELLOW BAND with the name across it (its top = the roof, the platform)
  const yg = ctx.createLinearGradient(0, top, 0, bandB); yg.addColorStop(0, '#ffe27a'); yg.addColorStop(1, '#e8b52a');
  ctx.fillStyle = yg; ctx.fillRect(x0, top, w, bandB - top);
  ctx.fillStyle = 'rgba(255,255,230,0.8)'; ctx.fillRect(x0, top, w, 2);
  ctx.fillStyle = '#9b7414'; ctx.fillRect(x0, bandB - 3, w, 3);
  ctx.fillStyle = '#d8d2c4'; ctx.fillRect(x0 - 4, top - 6, w + 8, 6);   // the roof's flashing
  ctx.fillStyle = DINER.ink; ctx.font = 'bold 22px "Arial Black", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(DINER.name.join(' '), mid, (top + bandB) / 2 + 1);
  ctx.textBaseline = 'alphabetic';
}
function drawDinerSign(sg, ground) {
  const x = sg.x + sg.w / 2, top = sg.y, bot = top + 92;
  // the pole, and its lamp arms with their bright lamps
  const pg = ctx.createLinearGradient(x - 10, 0, x + 10, 0); pg.addColorStop(0, '#2b2a28'); pg.addColorStop(0.5, '#56544f'); pg.addColorStop(1, '#232220');
  ctx.fillStyle = pg; ctx.fillRect(x - 9, bot, 18, ground - bot - 8);
  const ly = bot + 70;
  ctx.strokeStyle = '#3a3936'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - 40, ly); ctx.quadraticCurveTo(x, ly - 22, x + 40, ly); ctx.stroke();
  for (const dx of [-40, 40]) {
    const lg = ctx.createRadialGradient(x + dx, ly + 4, 2, x + dx, ly + 4, 90); lg.addColorStop(0, 'rgba(255,250,230,0.9)'); lg.addColorStop(0.2, 'rgba(255,240,200,0.35)'); lg.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(x + dx, ly + 4, 90, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fffdf2'; ctx.beginPath(); ctx.arc(x + dx, ly + 4, 6, 0, Math.PI * 2); ctx.fill();
  }
  // the sign: a black box, glowing, a yellow TILE behind every letter
  const sgl = ctx.createRadialGradient(x, (top + bot) / 2, 20, x, (top + bot) / 2, sg.w);
  sgl.addColorStop(0, DINER.glow + '0.35)'); sgl.addColorStop(1, DINER.glow + '0)');
  ctx.fillStyle = sgl; ctx.beginPath(); ctx.arc(x, (top + bot) / 2, sg.w, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#16130e'; ctx.fillRect(sg.x, top, sg.w, bot - top);
  ctx.fillStyle = 'rgba(255,240,200,0.5)'; ctx.fillRect(sg.x, top, sg.w, 2);
  DINER.name.forEach((word, row) => {
    const n = word.length, ts = Math.min(28, (sg.w - 16) / n - 3), y = top + 8 + row * (ts + 12) + (row ? 0 : 0);
    const x0 = x - (n * (ts + 3) - 3) / 2;
    for (let i = 0; i < n; i++) {
      const tx = x0 + i * (ts + 3);
      ctx.fillStyle = DINER.yellow; ctx.fillRect(tx, y, ts, ts + 6);
      ctx.fillStyle = 'rgba(255,255,220,0.6)'; ctx.fillRect(tx, y, ts, 2);
      ctx.fillStyle = DINER.ink; ctx.font = `bold ${Math.round(ts * 0.8)}px "Arial Black", Arial, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(word[i], tx + ts / 2, y + (ts + 6) / 2 + 1);
    }
  });
  ctx.textBaseline = 'alphabetic';
}
function drawDinerCar(c, ground) {
  const x0 = c.x - 22, x1 = c.x + c.w + 22, y = c.y, body = y + 20, wy = ground - 12;
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.ellipse((x0 + x1) / 2, ground - 1, (x1 - x0) / 2 + 6, 5, 0, 0, Math.PI * 2); ctx.fill();
  const bg = ctx.createLinearGradient(0, body, 0, ground); bg.addColorStop(0, '#c4282a'); bg.addColorStop(1, '#6e1416');
  ctx.fillStyle = bg; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x0, body, x1 - x0, wy - body + 4, 8); else ctx.rect(x0, body, x1 - x0, wy - body + 4); ctx.fill();
  ctx.fillStyle = '#a82224'; ctx.beginPath(); ctx.moveTo(c.x - 4, body); ctx.lineTo(c.x + 10, y); ctx.lineTo(c.x + c.w - 6, y); ctx.lineTo(c.x + c.w + 12, body); ctx.closePath(); ctx.fill();   // the cabin (its roof = the platform)
  ctx.fillStyle = '#26303c'; ctx.beginPath(); ctx.moveTo(c.x + 4, body - 2); ctx.lineTo(c.x + 14, y + 4); ctx.lineTo(c.x + c.w - 10, y + 4); ctx.lineTo(c.x + c.w + 4, body - 2); ctx.closePath(); ctx.fill();   // the windows
  ctx.fillStyle = 'rgba(255,230,170,0.35)'; ctx.fillRect(c.x + 18, y + 6, 20, 10);
  ctx.fillStyle = '#a82224'; ctx.fillRect(c.x + c.w / 2 - 2, y + 2, 4, body - y);
  ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(c.x + 10, y, c.w - 16, 2);
  ctx.fillStyle = '#ffeec0'; ctx.fillRect(x1 - 8, body + 6, 6, 6);     // headlight
  ctx.fillStyle = '#ff4a3a'; ctx.fillRect(x0 + 2, body + 6, 5, 7);     // tail light
  for (const wx of [x0 + 30, x1 - 30]) {
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(wx, wy, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a8a8a'; ctx.beginPath(); ctx.arc(wx, wy, 6, 0, Math.PI * 2); ctx.fill();
  }
}
