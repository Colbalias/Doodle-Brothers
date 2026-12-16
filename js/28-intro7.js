// ============================================================================
// INTRO 7 - "RESONANCE": an homage to a gothic-cartoon reaper-academy anime opening.
// COLBY is the meister and COLBALIAS is the WEAPON: he turns into Colby's scythe. Every scythe in this intro is
// him (his face glints in the steel), and the demon living inside the blade is Colbalias too - a hint that the
// two of them, combined, are one and the same.
// Song time: every shot below is in seconds of the song (intro-resonance.mp3).
// ============================================================================
const I7 = { src: 'sounds/battle/intro-resonance.mp3', len: 88.4 };
const C7F = '"Permanent Marker", "Arial Black", Impact, sans-serif';
const C7 = { purple: '#3a2a6a', night: '#1a1238', gold: '#ffd23f', blood: '#c0141c', soulB: '#7fd8ff', soulR: '#ff2a3a' };

// ---------------- POSES (Colby + the scythe) ----------------
const C7GRAB = () => ({ ...C7P.reach, armA: [1.45, 0] });   // an arm held STRAIGHT out to take a hand
const C7S = (o) => ({ gx: 8, gy: 8, pitch: -0.4, yaw: 0.1, n: [0, 0, -1], hands: 2, ...o });
const C7P = {
  carry: pose({ lean: 0.04, bob: -7, legA: [0.72, 0.45], legB: [-0.58, 0.05], sc: { gx: 15, gy: -21, pitch: 3.6, yaw: 0.3, n: [0, 0, -1], hands: 2, hb: 32 } }),   // across her shoulders
  ready: pose({ lean: 0.1, bob: -14, legA: [0.9, 1.4], legB: [-0.5, 0.8], sc: C7S({}) }),                                         // low, blade forward
  rear: pose({ lean: -0.2, bob: -10, legA: [0.8, 0.6], legB: [-0.6, 0.4], sc: C7S({ gx: -6, gy: -18, pitch: 2.5, yaw: 0.2, n: [0, 0, 1] }) }),   // reared back overhead
  slash: pose({ lean: 0.35, bob: -4, legA: [1.5, 2.3], legB: [1.1, 2.1], sc: C7S({ gx: 16, gy: 2, pitch: 0.2, n: [0, 0, 1] }) }),
  low: pose({ lean: 0.6, bob: -20, legA: [1.0, 1.5], legB: [-0.6, 0.9], sc: C7S({ gx: 20, gy: 24, pitch: -1.4, n: [0, 0, 1] }) }),
  fling: pose({ lean: 0.15, bob: -6, legA: [0.8, 0.5], legB: [-0.6, 0.3], sc: { gx: 26, gy: 8, pitch: -0.06, yaw: 0, n: [0, 1, 0], hands: 1 } }),
  run: pose({ lean: 0.4, bob: -8, legA: [1.1, 0.6], legB: [-0.9, 0.9], sc: { gx: 15, gy: -21, pitch: 3.6, yaw: 0.3, n: [0, 0, -1], hands: 'B', hb: 32 } }),
  reach: pose({ lean: 0.2, bob: -4, legA: [0.9, 0.4], legB: [-0.7, 0.4], armA: [1.75, -0.1], armB: [-0.4, -0.4] }),
  stand: pose({ lean: 0.04, bob: -2, legA: [0.3, 0.1], legB: [-0.25, 0.1], armA: [0.2, -0.2], armB: [-0.1, -0.2] }),
  lean: pose({ lean: -0.12, bob: -2, legA: [0.5, 0.2], legB: [-0.1, 0.4], armA: [1.15, -1.9], armB: [-0.15, -0.35] }),    // Colbalias, slouched, cigarette
};
const c7Spin = (T, k = 12, lean = 0.1) => pose({ lean, bob: -10, legA: [0.8, 0.9], legB: [-0.6, 0.7], sc: C7S({ gx: 14, gy: -4, pitch: -T * k, n: [0, 0, 1] }) });
const c7Walk = (ph, base = C7P.carry) => ({ ...base, legA: [0.45 * Math.sin(ph), 0.25 + 0.2 * Math.sin(ph + 1)], legB: [-0.45 * Math.sin(ph), 0.25 - 0.2 * Math.sin(ph + 1)], bob: -4 - 3 * Math.abs(Math.cos(ph)) });
// COLBY holding HIM (the demon scythe) - and COLBALIAS himself
const c7Colby = (x, y, s, face, pz, o = {}) => iFig('COLBY', x, y, s, face, pz, { ...o });
const c7Colb = (x, y, s, face, pz, o = {}) => iFig('COLBALIAS', x, y, s, face, pz, o);

// ---------------- THE KIT ----------------
// red / blue banner bars that slam in from the side, with an arrow head
function c7Bars(col, dir, k) { const w = SW * iEase.out(k); ctx.fillStyle = col;
  for (const y of [-OY, H - 90]) { ctx.beginPath(); const x0 = dir > 0 ? -OX : W + OX, x1 = x0 + dir * w; ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.lineTo(x1 + dir * 60, y + (y < 0 ? 90 + OY : 45)); ctx.lineTo(x1, y + 90 + (y < 0 ? OY : OY)); ctx.lineTo(x0, y + 90 + OY); ctx.fill(); } }
// the GRINNING MOON (Soul Eater's): a fat crescent with a SHARK GRIN - a long gash full of jagged teeth, blood drooling off it in
//  long stretching drips - a beady eye, pocks, and a thick, faintly BOILING ink outline (it re-wobbles a few times a second)
function c7Moon(x, y, r, T, a = 1) {
  ctx.save(); ctx.globalAlpha = a; iGlow(x, y, r * 1.6, '#fff0a0', 0.4);
  const bx = x + r * 0.55, by = y - r * 0.35, br = r * 0.85, bo = Math.floor(T * 8), wob = k => r * 0.012 * Math.sin(bo * 2.1 + k);
  const bite = () => { ctx.beginPath(); ctx.rect(x - r * 2, y - r * 2, r * 4, r * 4); ctx.arc(bx + wob(1), by + wob(2), br, 0, Math.PI * 2); };
  // the CRESCENT: the bite is CUT AWAY (the sky shows through), never painted over
  ctx.save(); ctx.beginPath(); ctx.arc(x + wob(3), y + wob(4), r, 0, Math.PI * 2); ctx.clip(); bite(); ctx.clip('evenodd');
  const g = ctx.createRadialGradient(x - r * 0.4, y + r * 0.2, r * 0.1, x, y, r); g.addColorStop(0, '#fff6b0'); g.addColorStop(1, '#f0c832'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.fillStyle = 'rgba(180,130,20,0.35)'; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(x - r * 0.7 + ih(i, 761) * r * 0.9, y - r * 0.6 + ih(i, 762) * r * 1.4, r * (0.03 + ih(i, 763) * 0.05), 0, Math.PI * 2); ctx.fill(); }   // pocks
  ctx.strokeStyle = '#140c04'; ctx.lineWidth = r * 0.11; ctx.beginPath(); ctx.arc(x + wob(3), y + wob(4), r, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(bx + wob(1), by + wob(2), br, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  ctx.save(); bite(); ctx.clip('evenodd');
  // the GRIN: a long curved gash, black inside
  const m0 = [x - r * 0.82, y + r * 0.02], m1 = [x + r * 0.6, y + r * 0.66], top = (q) => [lerp(m0[0], m1[0], q), lerp(m0[1], m1[1], q) - Math.sin(q * Math.PI) * r * -0.18],
    bot = (q) => [lerp(m0[0], m1[0], q), lerp(m0[1], m1[1], q) + Math.sin(q * Math.PI) * r * 0.34];
  ctx.fillStyle = '#1a0406'; ctx.beginPath(); for (let q = 0; q <= 1.001; q += 0.05) ctx.lineTo(...top(q)); for (let q = 1; q >= -0.001; q -= 0.05) ctx.lineTo(...bot(q)); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#140c04'; ctx.lineWidth = r * 0.04; ctx.stroke();
  // TEETH: jagged white triangles down from the top lip and up from the bottom - a shark's mouth
  ctx.fillStyle = '#fffbea'; ctx.strokeStyle = '#140c04'; ctx.lineWidth = Math.max(1, r * 0.012);
  for (let k = 0; k < 11; k++) { const q0 = 0.05 + k * 0.085, q1 = q0 + 0.085, [ax, ay] = top(q0), [cx2, cy2] = top(q1), [mx, my] = bot((q0 + q1) / 2), len = 0.42 + 0.12 * Math.sin(k * 1.7);
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(cx2, cy2); ctx.lineTo(lerp((ax + cx2) / 2, mx, len), lerp((ay + cy2) / 2, my, len)); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  for (let k = 0; k < 10; k++) { const q0 = 0.1 + k * 0.085, q1 = q0 + 0.085, [ax, ay] = bot(q0), [cx2, cy2] = bot(q1), [mx, my] = top((q0 + q1) / 2), len = 0.36 + 0.1 * Math.cos(k * 2.3);
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(cx2, cy2); ctx.lineTo(lerp((ax + cx2) / 2, mx, len), lerp((ay + cy2) / 2, my, len)); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  // the eye: a beady black dot with a glint, a heavy brow
  ctx.fillStyle = '#140c04'; ctx.beginPath(); ctx.arc(x - r * 0.5, y - r * 0.2, r * 0.085, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - r * 0.52, y - r * 0.23, r * 0.025, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#140c04'; ctx.lineWidth = r * 0.04; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - r * 0.66, y - r * 0.38); ctx.quadraticCurveTo(x - r * 0.5, y - r * 0.4, x - r * 0.36, y - r * 0.3); ctx.stroke();
  ctx.restore();
  // BLOOD drooling off the bottom lip: stretching drips, each falling, swelling, snapping off and starting again
  for (let k = 0; k < 4; k++) { const q = 0.3 + k * 0.17, [dx, dy] = bot(q), ph = (T * 0.45 + ih(k, 764)) % 1, L = r * (0.18 + ph * 0.75), w = r * 0.035;
    ctx.fillStyle = C7.blood; ctx.strokeStyle = '#140c04'; ctx.lineWidth = Math.max(1, r * 0.012);
    ctx.beginPath(); ctx.moveTo(dx - w, dy - 2); ctx.quadraticCurveTo(dx - w * 0.5, dy + L * 0.7, dx - w * 1.4, dy + L); ctx.arc(dx, dy + L, w * 1.4, Math.PI, 0, true); ctx.quadraticCurveTo(dx + w * 0.5, dy + L * 0.7, dx + w, dy - 2); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (ph > 0.75) { ctx.beginPath(); ctx.arc(dx, dy + L + (ph - 0.75) * r * 2.4, w * 1.1, 0, Math.PI * 2); ctx.fill(); } }
  ctx.restore();
}
// the LAUGHING SUN (the day sky's): a white-hot disc, a ring of sharp spiky rays turning slowly, cackling - squeezed-shut eyes, a big
//  open mouth with teeth, a hooked nose, a drool of blood
function c7Sun(x, y, r, T, a = 1) {
  ctx.save(); ctx.globalAlpha = a; iGlow(x, y, r * 2, '#fff8c0', 0.5);
  const INK = '#140c04'; ctx.lineJoin = 'round';
  ctx.fillStyle = '#fff4a8'; ctx.strokeStyle = INK; ctx.lineWidth = r * 0.06; ctx.beginPath();
  for (let i = 0; i < 28; i++) { const an = i / 28 * Math.PI * 2 + T * 0.15, R = i % 2 ? r * 1.05 : r * (1.55 + 0.15 * Math.sin(i * 3 + T * 3)); ctx.lineTo(x + Math.cos(an) * R, y + Math.sin(an) * R); }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  const lau = Math.sin(T * 14) * 0.5 + 0.5;   // (shaking with laughter)
  ctx.lineWidth = r * 0.07; ctx.lineCap = 'round';
  for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + k * r * 0.55, y - r * 0.28); ctx.quadraticCurveTo(x + k * r * 0.35, y - r * 0.5, x + k * r * 0.15, y - r * 0.3); ctx.stroke(); }   // ^ ^ eyes, squeezed shut
  ctx.beginPath(); ctx.moveTo(x, y - r * 0.2); ctx.quadraticCurveTo(x + r * 0.22, y + r * 0.05, x - r * 0.02, y + r * 0.08); ctx.stroke();           // the nose
  ctx.fillStyle = '#1a0406'; ctx.beginPath(); ctx.moveTo(x - r * 0.62, y + r * 0.16); ctx.quadraticCurveTo(x, y + r * (0.95 + lau * 0.08), x + r * 0.62, y + r * 0.16); ctx.quadraticCurveTo(x, y + r * 0.32, x - r * 0.62, y + r * 0.16); ctx.fill(); ctx.lineWidth = r * 0.05; ctx.stroke();
  ctx.fillStyle = '#fffbea'; for (let i = 0; i < 7; i++) { const tx = x - r * 0.48 + i * r * 0.16; ctx.beginPath(); ctx.moveTo(tx - r * 0.06, y + r * 0.24); ctx.lineTo(tx + r * 0.06, y + r * 0.24); ctx.lineTo(tx, y + r * 0.38); ctx.fill(); }
  ctx.fillStyle = C7.blood; ctx.beginPath(); ctx.ellipse(x + r * 0.2, y + r * 0.72 + (T * 30 % 20), r * 0.035, r * 0.08, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
// a hanging STAR on a string (the night sky's decorations) - swaying
function c7HangStar(x, len, r, T, seed) { const sw = Math.sin(T * 1.3 + seed) * 0.12, ex = x + Math.sin(sw) * len, ey = -OY + Math.cos(sw) * len;
  ctx.strokeStyle = 'rgba(20,12,30,0.8)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, -OY); ctx.lineTo(ex, ey); ctx.stroke();
  ctx.fillStyle = '#ffe35a'; ctx.strokeStyle = '#140c04'; ctx.lineWidth = 2.5; ctx.beginPath(); for (let i = 0; i < 10; i++) { const an = -Math.PI / 2 + i * Math.PI / 5 + sw, R = i % 2 ? r * 0.45 : r; ctx.lineTo(ex + Math.cos(an) * R, ey + r + Math.sin(an) * R); } ctx.closePath(); ctx.fill(); ctx.stroke(); }
// a CURL cloud: a lumpy cloud with a spiral curling off one end, inked
function c7Curl(x, y, r, col, ink, dir = 1) { ctx.fillStyle = col; ctx.strokeStyle = ink; ctx.lineWidth = Math.max(2, r * 0.08);
  ctx.beginPath(); for (let k = 0; k < 4; k++) ctx.arc(x + k * r * 0.7 * dir, y + Math.sin(k * 2) * r * 0.15, r * (0.5 + (k % 2) * 0.15), Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); for (let an = 0; an < 12; an += 0.2) { const rr = an * r * 0.045; ctx.lineTo(x + (3.2 * r * 0.7 + r * 0.55) * dir + Math.cos(an) * rr * dir, y - r * 0.1 + Math.sin(an) * rr); } ctx.stroke(); }
// a floating EYEBALL - stitched, veined, its pupil following something
function c7Eyeball(x, y, r, T, seed, a = 1) { ctx.save(); ctx.globalAlpha = a; const bob = Math.sin(T * 2 + seed) * r * 0.2;
  ctx.fillStyle = '#f4ecd8'; ctx.strokeStyle = '#140c04'; ctx.lineWidth = Math.max(1.5, r * 0.1); ctx.beginPath(); ctx.arc(x, y + bob, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(190,20,30,0.7)'; ctx.lineWidth = Math.max(1, r * 0.05); for (let k = 0; k < 4; k++) { const an = k * 1.6 + seed; ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * r, y + bob + Math.sin(an) * r); ctx.lineTo(x + Math.cos(an) * r * 0.55, y + bob + Math.sin(an + 0.3) * r * 0.55); ctx.stroke(); }
  const px = Math.sin(T * 0.9 + seed) * r * 0.35; ctx.fillStyle = '#c0141c'; ctx.beginPath(); ctx.arc(x + px, y + bob, r * 0.42, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(x + px, y + bob, r * 0.1, r * 0.32, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#140c04'; ctx.lineWidth = Math.max(1, r * 0.06); for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(x - r * 0.9 + (k + 2) * r * 0.1, y + bob - r * 0.95 + Math.abs(k) * r * 0.04); ctx.lineTo(x - r * 0.75 + (k + 2) * r * 0.1, y + bob - r * 0.7); ctx.stroke(); }   // stitches across the top
  ctx.restore(); }
// a SPIRAL - the Soul Eater squiggle, in the corners of things
function c7Spiral(x, y, r, col, T, w = 3) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); for (let an = 0; an < 14; an += 0.15) { const rr = an / 14 * r; ctx.lineTo(x + Math.cos(an + T) * rr, y + Math.sin(an + T) * rr); } ctx.stroke(); }
// purple sky with lilac clouds
function c7Night(T) { iGrad([[0, '#1e1244'], [0.6, '#4a2a7a'], [1, '#7a4a8a']]);
  for (let i = 0; i < 40; i++) { ctx.fillStyle = `rgba(255,240,200,${0.4 + 0.4 * Math.sin(T * 3 + i)})`; ctx.fillRect(ih(i, 703) * SW - OX, ih(i, 704) * H * 0.7, 2, 2); }   // pinprick stars
  for (let i = 0; i < 6; i++) { const x = ((ih(i, 701) * SW + T * 20) % (SW + 300)) - OX - 150, y = 40 + ih(i, 702) * H * 0.45; c7Curl(x, y, 26 + ih(i, 705) * 14, 'rgba(200,170,235,0.85)', 'rgba(30,16,60,0.9)', i % 2 ? 1 : -1); }   // CURL clouds
  for (let i = 0; i < 5; i++) c7HangStar(-OX + (i + 0.5) * SW / 5 + ih(i, 706) * 60, 60 + ih(i, 707) * 120, 12 + ih(i, 708) * 8, T, i);   // stars dangling on strings
}
// a CROOKED HOUSE - tall, tilted, yellow windows
function c7House(x, y, w, h, tilt, seed, wall = '#a8b4d8') {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.fillStyle = wall; ctx.strokeStyle = '#141020'; ctx.lineWidth = 5; ctx.lineJoin = 'round';
  const bulge = (ih(seed, 11) - 0.5) * w * 0.25;                                  // (the walls bow - nothing here is straight)
  ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.quadraticCurveTo(-w / 2 - bulge, -h / 2, -w / 2 + w * 0.04, -h); ctx.lineTo(w / 2 - w * 0.04, -h); ctx.quadraticCurveTo(w / 2 + bulge, -h / 2, w / 2, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  // the ROOF: a tall witch hat that bends over and CURLS at the tip
  const cd = ih(seed, 12) > 0.5 ? 1 : -1, rh = w * (0.7 + ih(seed, 13) * 0.6);
  ctx.fillStyle = '#2a2240'; ctx.beginPath(); ctx.moveTo(-w / 2 - 12, -h + 4); ctx.quadraticCurveTo(-w * 0.1, -h - rh * 0.5, cd * w * 0.18, -h - rh);
  ctx.quadraticCurveTo(cd * w * 0.42, -h - rh * 1.08, cd * w * 0.36, -h - rh * 0.9); ctx.quadraticCurveTo(cd * w * 0.28, -h - rh * 0.8, cd * w * 0.2, -h - rh * 0.9);
  ctx.quadraticCurveTo(w * 0.12, -h - rh * 0.45, w / 2 + 12, -h + 4); ctx.closePath(); ctx.fill(); ctx.stroke();
  // WINDOWS: crooked (each one tipped its own way), some lit, some black with a pair of eyes peeking out
  const cols = Math.max(1, Math.floor(w / 46)), rows = Math.max(1, Math.floor(h / 70));
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const q = ih(r * 7 + c, seed); if (q < 0.2) continue;
    const wx = -w / 2 + (c + 0.5) * w / cols, wy = -h + 46 + r * 70; ctx.save(); ctx.translate(wx, wy); ctx.rotate((ih(r * 7 + c, seed + 1) - 0.5) * 0.35);
    const dark = q > 0.88; ctx.fillStyle = dark ? '#0c0814' : '#ffd94a'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(-12, 17); ctx.lineTo(-13, -10); ctx.quadraticCurveTo(0, -24, 13, -10); ctx.lineTo(12, 17); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (dark) { ctx.fillStyle = '#ff3030'; ctx.fillRect(-6, -2, 4, 4); ctx.fillRect(3, -2, 4, 4); } else { ctx.beginPath(); ctx.moveTo(0, -17); ctx.lineTo(0, 17); ctx.moveTo(-12, 3); ctx.lineTo(12, 3); ctx.stroke(); }
    ctx.restore(); }
  ctx.restore();
}
// THE TOWN from a swooping camera: rows of crooked houses
function c7Town(T, swing = 0, seed = 710) { for (let i = 0; i < 11; i++) { const x = -OX + i * SW / 10 + (ih(i, seed) - 0.5) * 60; c7House(x, H + 40, 120 + ih(i, seed + 1) * 80, 260 + ih(i, seed + 2) * 380, (ih(i, seed + 3) - 0.5) * 0.35 + swing * (i - 5) * 0.06, seed + i, i % 3 ? '#a8b4d8' : '#c8cce8'); } }
// FLYING DOWN THE STREET: houses rushing past on both sides toward a vanishing point
function c7Street(T, speed = 1) {
  iGrad([[0, '#4a3a7a'], [1, '#6a5a8a']]); const vx = W / 2, vy = H * 0.42;
  ctx.fillStyle = '#7a7c90'; ctx.beginPath(); ctx.moveTo(vx - 20, vy); ctx.lineTo(vx + 20, vy); ctx.lineTo(W + OX, H + OY); ctx.lineTo(-OX, H + OY); ctx.fill();
  ctx.strokeStyle = 'rgba(40,40,60,0.5)'; ctx.lineWidth = 2; for (let i = 0; i < 12; i++) { const z = ((i / 12 + T * 0.6 * speed) % 1), y = vy + (H - vy) * z * z * 1.4; ctx.beginPath(); ctx.moveTo(-OX, y); ctx.lineTo(W + OX, y); ctx.stroke(); }
  for (let i = 0; i < 9; i++) { const z = ((i / 9 + T * 0.35 * speed) % 1), k = z * z * 2.2 + 0.05;
    for (const side of [-1, 1]) { const x = vx + side * (60 + 900 * k), y = vy + (H - vy) * k * 0.9 + 40 * k; c7House(x, y, 150, 430, side * -0.12, 720 + i * 3 + (side > 0 ? 1 : 0), side > 0 ? '#b8c0e0' : '#98a4c8'); } }
}
// a SOUL: a glowing orb with a flame tip (blue = Colby's, red = Colbalias's)
function c7Soul(x, y, r, col, T, a = 1) { ctx.save(); ctx.globalAlpha = a; iGlow(x, y, r * 2.2, col, 0.7 * a); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0.2, Math.PI - 0.2); ctx.quadraticCurveTo(x - r * 0.9, y - r * 0.9, x + Math.sin(T * 5) * r * 0.4, y - r * 1.9); ctx.quadraticCurveTo(x + r * 0.9, y - r * 0.9, x + r * Math.cos(0.2), y + r * Math.sin(0.2)); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.7 * a; ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.1, r * 0.25, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
// a SOUL WAVELENGTH: a glowing zigzag between two points
function c7Wave(x0, y0, x1, y1, col, T, amp = 30, a = 1) { const n = 24, dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 18; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.beginPath();
  for (let i = 0; i <= n; i++) { const t = i / n, z = (i % 2 ? 1 : -1) * amp * Math.sin(t * Math.PI) * (0.6 + 0.4 * Math.sin(T * 9 + i)); const px = x0 + dx * t + nx * z, py = y0 + dy * t + ny * z; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); ctx.restore(); }
// THE BLACK ROOM inside the scythe: a checkered floor, red curtains, a single lamp
function c7Room(T) { iFill('#0a0404'); const vy = H * 0.45;
  // the ZIGZAG floor: black and cream chevron stripes running off to the back of the room
  for (let r = 0; r < 14; r++) { const z0 = r / 14, z1 = (r + 1) / 14, y0 = vy + (H + OY - vy) * z0 * z0, y1 = vy + (H + OY - vy) * z1 * z1, w0 = 60 + 1700 * z0 * z0, w1 = 60 + 1700 * z1 * z1;
    ctx.fillStyle = r % 2 ? '#141010' : '#e8dcc0'; ctx.beginPath(); const n = 9;
    for (let i = 0; i <= n * 2; i++) { const q = i / (n * 2), xx = W / 2 + (q - 0.5) * w0, zz = i % 2 ? (y1 - y0) * 0.5 : 0; ctx.lineTo(xx, y0 + zz); }
    for (let i = n * 2; i >= 0; i--) { const q = i / (n * 2), xx = W / 2 + (q - 0.5) * w1, zz = i % 2 ? (y1 - y0) * 0.5 : 0; ctx.lineTo(xx, y1 + zz); }
    ctx.closePath(); ctx.fill(); }
  // the CURTAINS: heavy red velvet all the way round, in deep folds
  for (let i = 0; i < 22; i++) { const x = -OX + i * SW / 21, f = i % 2; ctx.fillStyle = f ? '#5a0408' : '#a0141c'; ctx.beginPath(); ctx.moveTo(x - SW / 42, -OY);
    ctx.quadraticCurveTo(x + Math.sin(T * 0.8 + i) * 6, vy * 0.5, x - SW / 42 + Math.sin(T * 0.6 + i) * 4, vy + 4); ctx.lineTo(x + SW / 42 + Math.sin(T * 0.6 + i + 1) * 4, vy + 4); ctx.quadraticCurveTo(x + Math.sin(T * 0.8 + i + 1) * 6, vy * 0.5, x + SW / 42, -OY); ctx.fill(); }
  const g = ctx.createLinearGradient(0, vy - 60, 0, vy + 4); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.55)'); ctx.fillStyle = g; ctx.fillRect(-OX, vy - 60, SW, 64);
  iGlow(W / 2, H * 0.15, 260, '#ffb070', 0.25); }
// a DOODLE SKULL (the academy's emblem)
function c7Skull(x, y, r, col = '#fff', ink = '#111') { ctx.save(); ctx.fillStyle = col; ctx.strokeStyle = ink; ctx.lineWidth = r * 0.06; ctx.beginPath(); ctx.arc(x, y, r, Math.PI * 0.85, Math.PI * 2.15); ctx.lineTo(x + r * 0.6, y + r * 0.95); ctx.lineTo(x - r * 0.6, y + r * 0.95); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = ink; for (const k of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x + k * r * 0.38, y + r * 0.05, r * 0.22, r * 0.3, 0, 0, Math.PI * 2); ctx.fill(); } ctx.beginPath(); ctx.moveTo(x, y + r * 0.35); ctx.lineTo(x - r * 0.1, y + r * 0.55); ctx.lineTo(x + r * 0.1, y + r * 0.55); ctx.fill();
  for (let i = -2; i <= 2; i++) ctx.fillRect(x + i * r * 0.2 - r * 0.03, y + r * 0.7, r * 0.06, r * 0.25); ctx.restore(); }
// dark sepia PIPES (the underground)
function c7Pipes(T, pan = 0) { iGrad([[0, '#3a3024'], [1, '#14100a']]); for (let i = 0; i < 9; i++) { const x = -OX + ((i * 180 + pan) % (SW + 180)) - 90, w = 50 + (i % 3) * 20; const g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0); g.addColorStop(0, '#1a160e'); g.addColorStop(0.5, '#6a5a40'); g.addColorStop(1, '#1a160e'); ctx.fillStyle = g; ctx.fillRect(x - w / 2, -OY, w, SH); ctx.fillStyle = '#2a2216'; for (let k = 0; k < 4; k++) ctx.fillRect(x - w / 2 - 6, ((k * 220 + i * 70) % SH) - OY, w + 12, 18); }
  ctx.fillStyle = 'rgba(20,16,10,0.6)'; ctx.fillRect(-OX, H * 0.82, SW, H);
  ctx.fillStyle = '#0a0806'; for (let i = 0; i < 26; i++) { const x = -OX + i * SW / 25 + ih(i, 791) * 30, L = 30 + ih(i, 792) * 120 + Math.sin(T * 0.7 + i) * 12, w = 6 + ih(i, 793) * 10;   // INK dripping down from the top
    ctx.beginPath(); ctx.moveTo(x - w, -OY); ctx.lineTo(x - w * 0.5, -OY + L); ctx.arc(x, -OY + L, w * 0.5, Math.PI, 0, true); ctx.lineTo(x + w, -OY); ctx.fill(); }
  for (let i = 0; i < 4; i++) { const x = -OX + ((i * 330 + 170 + pan * 0.6) % SW), y = H * (0.3 + (i % 2) * 0.25), open = Math.max(0, Math.sin(T * 1.3 + i * 2));   // EYES opening in the dark between the pipes
    if (open > 0.1) { ctx.fillStyle = '#ffe35a'; for (const k of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x + k * 14, y, 8, 8 * open, 0, 0, Math.PI * 2); ctx.fill(); } ctx.fillStyle = '#000'; for (const k of [-1, 1]) ctx.fillRect(x + k * 14 - 1.5, y - 6 * open, 3, 12 * open); } }
  for (let i = 0; i < 3; i++) c7Spiral(-OX + ((i * 520 + 260 + pan) % SW), H * 0.9, 22, 'rgba(200,170,120,0.4)', T * (i % 2 ? 1 : -1), 3); }
// the ACADEMY on its rock, under a cartoon sky
function c7Academy(T, k = 1, o = {}) {
  iGrad([[0, '#2a6ad8'], [1, '#9ac8f0']]); c7Sun(W * 0.16, H * 0.2, 62, T); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#1a2a4a'; ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) { const x = ((ih(i, 731) * SW + T * 30) % (SW + 300)) - OX - 150, y = 50 + ih(i, 732) * 150; ctx.beginPath(); for (let j = 0; j < 4; j++) ctx.arc(x + j * 40, y + Math.sin(j * 2) * 10, 30, Math.PI, 0); ctx.fill(); ctx.stroke(); }
  const INK = '#1a1208', cx = W * 0.5, by = H * 0.58;
  // the TOWN far below, crooked roofs round the foot of the rock
  for (let i = 0; i < 26; i++) { const x = -OX + i * SW / 25, h = 40 + ih(i, 734) * 60; ctx.fillStyle = i % 2 ? '#c8b088' : '#b89c74'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - 26, H + OY); ctx.lineTo(x - 26, H * 0.86 - h); ctx.lineTo(x, H * 0.86 - h - 26); ctx.lineTo(x + 26, H * 0.86 - h); ctx.lineTo(x + 26, H + OY); ctx.fill(); ctx.stroke(); }
  // THE ROCK - a tall crag, the castle perched on its flat top  (drawn at 0.6 scale about the bottom of the frame, so the spires fit)
  ctx.save(); ctx.translate(cx, H); ctx.scale(0.6, 0.6); ctx.translate(-cx, -H);
  ctx.fillStyle = '#a8865a'; ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(cx - 330, by); ctx.lineTo(cx + 330, by);
  ctx.lineTo(cx + 290, by + 90); ctx.lineTo(cx + 240, by + 140); ctx.lineTo(cx + 170, by + 260); ctx.lineTo(cx + 150, H + OY); ctx.lineTo(cx - 160, H + OY); ctx.lineTo(cx - 190, by + 250); ctx.lineTo(cx - 260, by + 130); ctx.lineTo(cx - 300, by + 80); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(60,40,20,0.45)'; ctx.lineWidth = 3; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(cx - 250 + i * 80, by + 20); ctx.lineTo(cx - 230 + i * 70 + ih(i, 735) * 30, by + 200); ctx.stroke(); }
  // the STAIRS climbing the rock
  ctx.fillStyle = '#e8e0d0'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx - 40, by); ctx.lineTo(cx + 40, by); ctx.lineTo(cx + 70, H + OY); ctx.lineTo(cx - 70, H + OY); ctx.closePath(); ctx.fill(); ctx.stroke();
  for (let i = 1; i < 12; i++) { const yy = by + i * 28, w = 40 + i * 2.6; ctx.beginPath(); ctx.moveTo(cx - w, yy); ctx.lineTo(cx + w, yy); ctx.stroke(); }
  // a TOWER: white walls, a black band, a tall red-black spire with a gold candle-flame on top
  const tower = (tx, w, h, spire) => { const top = by - h;
    ctx.fillStyle = '#ece6d8'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(tx - w / 2, by); ctx.lineTo(tx - w / 2 * 0.86, top); ctx.lineTo(tx + w / 2 * 0.86, top); ctx.lineTo(tx + w / 2, by); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2a2230'; ctx.fillRect(tx - w / 2 * 0.86, top, w * 0.86, 14); ctx.strokeRect(tx - w / 2 * 0.86, top, w * 0.86, 14);
    ctx.fillStyle = '#c0141c'; ctx.beginPath(); ctx.moveTo(tx - w / 2 * 0.95, top); ctx.quadraticCurveTo(tx - w * 0.1, top - spire * 0.5, tx, top - spire); ctx.quadraticCurveTo(tx + w * 0.1, top - spire * 0.5, tx + w / 2 * 0.95, top); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2a0a0e'; ctx.beginPath(); ctx.moveTo(tx - w * 0.12, top - spire * 0.25); ctx.quadraticCurveTo(tx, top - spire * 0.7, tx, top - spire); ctx.quadraticCurveTo(tx + w * 0.05, top - spire * 0.5, tx + w * 0.12, top - spire * 0.25); ctx.fill();
    for (let r = 0; r < Math.floor(h / 70); r++) { ctx.fillStyle = '#ffd94a'; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(tx - 9, top + 50 + r * 70); ctx.lineTo(tx - 9, top + 34 + r * 70); ctx.arc(tx, top + 34 + r * 70, 9, Math.PI, 0); ctx.lineTo(tx + 9, top + 50 + r * 70); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    const fl = 1 + 0.15 * Math.sin(T * 9 + tx); iGlow(tx, top - spire - 8, 26, '#ffd23f', 0.8); ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.ellipse(tx, top - spire - 8, 6, 12 * fl, 0, 0, Math.PI * 2); ctx.fill(); };
  for (const [dx, w, h, sp] of [[-270, 60, 230, 120], [270, 60, 230, 120], [-180, 74, 300, 150], [180, 74, 300, 150], [-90, 84, 360, 170], [90, 84, 360, 170], [0, 110, 440, 210]]) tower(cx + dx, w, h, sp);
  // the great HALL across the front, battlements along its top
  ctx.fillStyle = '#e8e0d0'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.fillRect(cx - 240, by - 170, 480, 170); ctx.strokeRect(cx - 240, by - 170, 480, 170);
  for (let i = 0; i < 12; i++) { ctx.fillRect(cx - 240 + i * 42, by - 190, 24, 20); ctx.strokeRect(cx - 240 + i * 42, by - 190, 24, 20); }
  // the giant CANDLE-SPIKES jutting out of the walls (the Academy's signature)
  for (const [k2, yy, len] of [[-1, 120, 150], [1, 120, 150], [-1, 60, 110], [1, 60, 110]]) { const sx = cx + k2 * 240, sy = by - yy;
    ctx.fillStyle = '#2a2230'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(sx, sy - 14); ctx.lineTo(sx + k2 * len, sy - 4); ctx.lineTo(sx + k2 * len, sy + 4); ctx.lineTo(sx, sy + 14); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff4c8'; ctx.fillRect(sx + k2 * len - 7, sy - 36, 14, 32); ctx.strokeRect(sx + k2 * len - 7, sy - 36, 14, 32); iGlow(sx + k2 * len, sy - 44, 20, '#ffb030', 0.9); ctx.fillStyle = '#ffb030'; ctx.beginPath(); ctx.ellipse(sx + k2 * len, sy - 44, 5, 10 * (1 + 0.2 * Math.sin(T * 11 + yy)), 0, 0, Math.PI * 2); ctx.fill(); }
  // the SKULL face over the gate, and the gate itself
  c7Skull(cx, by - 105, 62);
  ctx.fillStyle = '#2a0a0e'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(cx - 30, by); ctx.lineTo(cx - 30, by - 30); ctx.arc(cx, by - 30, 30, Math.PI, 0); ctx.lineTo(cx + 30, by); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}
// a cathedral HALL of pillars (blue, with a pink fire at the end)
function c7Hall(T, fire = 1) { iGrad([[0, '#0a2a4a'], [1, '#1a6aa8']]); for (let i = 0; i < 8; i++) { const z = i / 8, x = W / 2 + (i % 2 ? 1 : -1) * (80 + 520 * (1 - z)); ctx.fillStyle = `rgba(150,220,255,${0.35 + 0.4 * (1 - z)})`; ctx.fillRect(x - 30 * (1 - z) - 8, -OY, 60 * (1 - z) + 16, SH); ctx.beginPath(); ctx.arc(x, H * 0.1, 60 * (1 - z) + 16, Math.PI, 0); ctx.fill(); }
  for (let i = 0; i < 8; i++) { const z = i / 8, x = W / 2 + (i % 2 ? 1 : -1) * (80 + 520 * (1 - z)), y = H * 0.42 - z * 40, s2 = 1 - z * 0.7;   // CANDLES on every pillar, guttering
    ctx.fillStyle = '#f4ecd8'; ctx.strokeStyle = '#0a1420'; ctx.lineWidth = 2; ctx.fillRect(x - 6 * s2, y - 30 * s2, 12 * s2, 30 * s2); ctx.strokeRect(x - 6 * s2, y - 30 * s2, 12 * s2, 30 * s2);
    iGlow(x, y - 40 * s2, 26 * s2, '#ffb040', 0.8); ctx.fillStyle = '#ffd060'; ctx.beginPath(); ctx.ellipse(x, y - 40 * s2, 4 * s2, 10 * s2 * (1 + 0.2 * Math.sin(T * 11 + i)), 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#082038'; ctx.fillRect(-OX, H * 0.8, SW, H);
  ctx.save(); ctx.beginPath(); ctx.rect(-OX, H * 0.8, SW, H); ctx.clip(); for (let r = 0; r < 6; r++) for (let c = -10; c < 10; c++) { if ((r + c) & 1) continue; const y0 = H * 0.8 + r * r * 6, y1 = H * 0.8 + (r + 1) * (r + 1) * 6; ctx.fillStyle = 'rgba(150,220,255,0.18)'; ctx.beginPath(); ctx.moveTo(W / 2 + c * (20 + r * 30), y0); ctx.lineTo(W / 2 + (c + 1) * (20 + r * 30), y0); ctx.lineTo(W / 2 + (c + 1) * (20 + (r + 1) * 30), y1); ctx.lineTo(W / 2 + c * (20 + (r + 1) * 30), y1); ctx.fill(); } ctx.restore();   // a checkered floor
  if (fire > 0) { iGlow(W / 2, H * 0.6, 140, '#ff3a9a', fire); c6Fire(W / 2, H * 0.62, 70, T, fire * 0.8, 74); } }
// the TWISTED ROOM: crimson, slanted beams
function c7Twist(T, rot = 0) { iGrad([[0, '#5a0a1a'], [1, '#c84a6a']]); ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(rot); for (let i = 0; i < 12; i++) { ctx.fillStyle = i % 2 ? 'rgba(40,0,10,0.55)' : 'rgba(255,160,190,0.25)'; ctx.save(); ctx.rotate(i * 0.52 + T * 0.1); ctx.fillRect(-60, -900, 120 + (i % 3) * 40, 1800); ctx.restore(); }
  ctx.restore(); ctx.strokeStyle = 'rgba(20,0,6,0.7)'; ctx.lineWidth = 3; for (let i = 0; i < 10; i++) { ctx.beginPath(); ctx.moveTo(ih(i, 741) * W, -OY); ctx.lineTo(ih(i, 742) * W, H + OY); ctx.stroke(); }
  // a SKEWED CHECKERBOARD floor, tilting away
  ctx.save(); ctx.translate(W / 2, H * 0.9); ctx.transform(1, 0, -0.6 + Math.sin(T * 0.4) * 0.15, 0.35, 0, 0); for (let r = -2; r < 6; r++) for (let c = -12; c < 12; c++) { if ((r + c) & 1) continue; ctx.fillStyle = 'rgba(20,0,8,0.75)'; ctx.fillRect(c * 70, r * 70, 70, 70); } ctx.restore();
  for (let i = 0; i < 6; i++) c7Spiral(ih(i, 743) * W, ih(i, 744) * H * 0.7, 30 + ih(i, 745) * 40, 'rgba(255,200,220,0.5)', T * (i % 2 ? 1 : -1), 3);   // SPIRALS turning
  for (let i = 0; i < 5; i++) c7Eyeball(W * (0.1 + i * 0.2) + Math.sin(T + i) * 20, H * (0.15 + (i % 2) * 0.12), 18 + (i % 3) * 6, T, i * 3, 0.9);   // EYES watching
}
// a big blue cartoon SKY with spiral clouds
function c7Sky(T) { iGrad([[0, '#2a7ae8'], [1, '#bde0ff']]); c7Sun(W * 0.84, H * 0.2, 70, T); ctx.strokeStyle = '#1a3a7a'; ctx.lineWidth = 4; for (let i = 0; i < 8; i++) { const x = ((ih(i, 751) * SW + T * 60) % (SW + 300)) - OX - 150, y = ih(i, 752) * H, r = 50 + ih(i, 753) * 50;
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); for (let j = 0; j < 5; j++) ctx.arc(x + j * r * 0.6, y + Math.sin(j * 1.7) * r * 0.25, r * 0.55, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); for (let a = 0; a < 9; a += 0.25) ctx.lineTo(x + r * 1.2 + Math.cos(a) * a * 3, y + Math.sin(a) * a * 3); ctx.stroke(); } }
// THE RED EYES (the madness behind the director's credit): Colbalias's eyes, huge, in a red-black tunnel
function c7EyesBG(T, a = 1) { iFill('#120406'); ctx.save(); ctx.globalAlpha = a; for (let i = 0; i < 30; i++) { const an = i / 30 * Math.PI * 2 + T * 0.2; ctx.strokeStyle = i % 2 ? '#3a0810' : '#5a0a14'; ctx.lineWidth = 30; ctx.beginPath(); ctx.moveTo(W / 2, H / 2); ctx.lineTo(W / 2 + Math.cos(an) * 1200, H / 2 + Math.sin(an) * 1200); ctx.stroke(); }
  for (const k of [-1, 1]) { const ex = W / 2 + k * 300, ey = H / 2; ctx.fillStyle = '#2a0408'; ctx.beginPath(); ctx.ellipse(ex, ey, 230, 110, k * 0.15, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#c0141c'; ctx.beginPath(); ctx.ellipse(ex, ey, 200, 88, k * 0.15, 0, Math.PI * 2); ctx.fill();
    for (let r = 3; r > 0; r--) { ctx.strokeStyle = '#3a0408'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(ex, ey, r * 22, 0, Math.PI * 2); ctx.stroke(); } ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(ex, ey, 14, 70, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore(); }
// SWIRL of light (the transformation)
function c7Swirl(x, y, T, col = '#e8f4ff', a = 1) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; for (let i = 0; i < 6; i++) { ctx.strokeStyle = col; ctx.lineWidth = 26 - i * 3; ctx.shadowColor = col; ctx.shadowBlur = 30; ctx.beginPath(); for (let t = 0; t < 1; t += 0.02) { const an = t * 7 + T * 6 + i, r = 40 + t * 520; ctx.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r * 0.55); } ctx.stroke(); }
  ctx.restore(); iMotes(40, '#ffffff', 0.8 * a, T, 760, 0, -60, 4); }
const c7Cred = (lines, x, y, a = 1) => c6Credits(lines, x, y, a);
// THE INK PASS, over every shot: paper grain + halftone dots (multiplied in), and a ragged hand-inked FRAME round the edge that
//  BOILS - three slightly different drawings of it swapped 8 times a second, like a line redrawn on every frame of cel animation.
//  (all pre-rendered once into offscreen canvases: per frame it's two drawImages)
let C7INK = null;
function c7InkBuild() {
  const mk = () => { const c = document.createElement('canvas'); c.width = Math.ceil(SW); c.height = Math.ceil(SH); return c; };
  const paper = mk(), p = paper.getContext('2d');
  p.fillStyle = '#ffffff'; p.fillRect(0, 0, paper.width, paper.height);
  for (let i = 0; i < 9000; i++) { const v = 200 + Math.floor(ih(i, 771) * 55); p.fillStyle = `rgb(${v},${v - 6},${v - 16})`; p.fillRect(ih(i, 772) * paper.width, ih(i, 773) * paper.height, 1 + ih(i, 774) * 2, 1 + ih(i, 775) * 2); }   // grain
  p.fillStyle = 'rgba(120,90,60,0.18)'; for (let y = 0; y < paper.height; y += 7) for (let x = (y / 7) % 2 ? 3.5 : 0; x < paper.width; x += 7) { const d = Math.hypot(x / paper.width - 0.5, y / paper.height - 0.5); p.beginPath(); p.arc(x, y, 0.4 + d * 2.2, 0, Math.PI * 2); p.fill(); }   // halftone, heavier at the edges
  const frames = [0, 1, 2].map(n => { const c = mk(), q = c.getContext('2d'), w = c.width, h = c.height, m = 26;
    q.fillStyle = '#0a0606'; q.beginPath(); q.rect(0, 0, w, h);
    const edge = (x0, y0, x1, y1, inx, iny) => { const L = Math.hypot(x1 - x0, y1 - y0), k = Math.ceil(L / 22); for (let i = 0; i <= k; i++) { const t = i / k, j = m * (0.35 + 0.65 * ih(i * 3 + n * 101 + x0 + y0, 776)) + (ih(i + n * 57, 777) > 0.93 ? m * 1.4 : 0); q.lineTo(lerp(x0, x1, t) + inx * j, lerp(y0, y1, t) + iny * j); } };
    q.moveTo(0, 0); edge(0, 0, w, 0, 0, 1); edge(w, 0, w, h, -1, 0); edge(w, h, 0, h, 0, -1); edge(0, h, 0, 0, 1, 0); q.closePath(); q.fill('evenodd');
    for (let i = 0; i < 16; i++) { const side = i % 4, t = ih(i + n * 31, 778), x = side === 0 ? t * w : side === 1 ? w - m * 1.1 : side === 2 ? t * w : m * 1.1, y = side === 0 ? m * 1.1 : side === 1 ? t * h : side === 2 ? h - m * 1.1 : t * h;   // INK SPLATS off the frame
      q.beginPath(); q.arc(x, y, 3 + ih(i, 779) * 7, 0, Math.PI * 2); q.fill(); for (let d = 0; d < 3; d++) { q.beginPath(); q.arc(x + (ih(i * 3 + d, 780) - 0.5) * 50, y + (ih(i * 3 + d, 781) - 0.5) * 50, 1.5 + ih(i + d, 782) * 3, 0, Math.PI * 2); q.fill(); } }
    return c; });
  // CUT each boil frame into its four EDGE STRIPS (+ the paper's halftone/grain under the ink there) - only the border is ever drawn,
  //  never a full-screen sheet (a full-screen image pass costs ~6ms a frame here; the strips are a fraction of the pixels)
  const E = 84, w = paper.width, h = paper.height, strip = (fr, sx, sy, sw, sh) => { const c = document.createElement('canvas'); c.width = sw; c.height = sh; const q = c.getContext('2d');
    q.globalAlpha = 0.5; q.drawImage(paper, sx, sy, sw, sh, 0, 0, sw, sh); q.globalAlpha = 1; q.globalCompositeOperation = 'destination-in';   // (the grain fades out toward the middle)
    const g = sy === 0 ? q.createLinearGradient(0, 0, 0, sh) : sy > 0 && sw === w ? q.createLinearGradient(0, sh, 0, 0) : sx === 0 ? q.createLinearGradient(0, 0, sw, 0) : q.createLinearGradient(sw, 0, 0, 0);
    g.addColorStop(0, 'rgba(0,0,0,0.9)'); g.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = g; q.fillRect(0, 0, sw, sh);
    q.globalCompositeOperation = 'source-over'; q.drawImage(fr, sx, sy, sw, sh, 0, 0, sw, sh); return c; };
  // (paper isn't white-transparent: turn it into dark grain on clear, so it can sit over the picture with plain blending)
  const pd = paper.getContext('2d'), img = pd.getImageData(0, 0, w, h), d = img.data; for (let i = 0; i < d.length; i += 4) { const v = d[i]; d[i + 3] = Math.max(0, 255 - v) * 2.2; d[i] = 60; d[i + 1] = 40; d[i + 2] = 20; } pd.putImageData(img, 0, 0);
  C7INK = { E, w, h, sets: frames.map(fr => [strip(fr, 0, 0, w, E), strip(fr, 0, h - E, w, E), strip(fr, 0, E, E, h - 2 * E), strip(fr, w - E, E, E, h - 2 * E)]) };
}
function c7Ink(T) { if (!C7INK) c7InkBuild(); const { E, sets } = C7INK, [tp, bt, lf, rt] = sets[Math.floor(T * 8) % 3], kx = SW / C7INK.w, ky = SH / C7INK.h;
  ctx.drawImage(tp, -OX, -OY, SW, E * ky); ctx.drawImage(bt, -OX, -OY + SH - E * ky, SW, E * ky); ctx.drawImage(lf, -OX, -OY + E * ky, E * kx, SH - 2 * E * ky); ctx.drawImage(rt, -OX + SW - E * kx, -OY + E * ky, E * kx, SH - 2 * E * ky); }
// the SCYTHE on its own, big (close-ups) - its normal colours. o.ghost: Colbalias's face, faintly reflected in the steel
function c7Blade(x, y, ang, L, T, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.lineCap = 'round';
  ctx.strokeStyle = '#26211f'; ctx.lineWidth = L * 0.035; ctx.beginPath(); ctx.moveTo(-L * 0.9, 0); ctx.lineTo(0, 0); ctx.stroke();
  const blade = () => { ctx.beginPath(); ctx.moveTo(0, -L * 0.02); ctx.quadraticCurveTo(L * 0.25, L * 0.2, L * 0.05, L * 0.62); ctx.quadraticCurveTo(L * 0.02, L * 0.3, -L * 0.08, L * 0.06); ctx.closePath(); };
  if (o.glow) { ctx.shadowColor = o.glow; ctx.shadowBlur = 40; }
  ctx.fillStyle = '#b4b4bb'; blade(); ctx.fill(); ctx.shadowBlur = 0;
  if (o.ghost > 0) iEyes({ x: L * 0.02, y: L * 0.2, r: L * 0.09 }, 1, '#ff2020', o.ghost, 0.8);   // just his EYE, glinting in the steel
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = L * 0.008; ctx.beginPath(); ctx.moveTo(0, -L * 0.02); ctx.quadraticCurveTo(L * 0.25, L * 0.2, L * 0.05, L * 0.62); ctx.stroke();
  ctx.restore();
}

// ---------------- COMBOS: everyone throws their REAL kit - wind-up, a snap to the strike, a hit, and the next move flows out of it ----------------
const C7AIR = /^(nair|fair|bair|uair|dair|nairR|fairR|bairR|dairR|dropkickAir|flipKickAir|shurikenAir|hbUair|meteorFist|cloneDive|skySlash)$/;
// every fighter MOVES differently: w = share of the move spent winding up, sn = how long the snap takes, fx = what a hit looks like,
// step = how far they lunge per hit, tw/tc = their limb streak (width, colour)
const C7ST = {
  LANCE:     { w: 0.3,  sn: 0.1,  fx: 'ki',    step: 12, tw: 14, tc: '#7fe8ff' },   // crisp martial artist, ki rings on contact
  HAILIE:    { w: 0.26, sn: 0.08, fx: 'star',  step: 8,  tw: 9,  tc: '#ff8ad8', hop: 30 },   // a blur of tiny fast hits, sparkles
  SEVON:     { w: 0.55, sn: 0.04, fx: 'cut',   step: 26, tw: 4,  tc: '#ffffff' },   // the swordsman: a long, still draw... then an instant cut
  HUNTER:    { w: 0.44, sn: 0.2,  fx: 'boom',  step: 6,  tw: 22, tc: '#ffd27a' },   // heavy and slow, every hit cracks the ground
  AIDEN:     { w: 0.32, sn: 0.12, fx: 'slam',  step: 14, tw: 14, tc: '#ff9a3a', hop: 46 },   // the wrestler: flying kicks and headbutts
  FLAMEKING: { w: 0.38, sn: 0.12, fx: 'fire',  step: 8,  tw: 18, tc: '#ff7a1a' },   // every hit bursts into flame
  OLDMAN:    { w: 0.24, sn: 0.08, fx: 'bolt',  step: 10, tw: 10, tc: '#9be7ff' },   // short, sharp palms crackling with thunder
  COLTEN:    { w: 0.4,  sn: 0.1,  fx: 'punch', step: 10, tw: 18, tc: '#ffb030' },   // wound-up haymakers, shockwave rings
  COLBALIAS: { w: 0.3,  sn: 0.1,  fx: 'hell',  step: 14, tw: 14, tc: '#ff2030' },   // hellfire red and black
  COLBY:     { w: 0.3,  sn: 0.16, fx: 'reap',  step: 16, flow: true },               // the scythe NEVER stops: wind flows into swing flows into follow-through
};
// like iLerpPose but it can go PAST the target (u > 1) - the follow-through of a swing
function c7Extrap(a, b, u) { const o = { ...a };
  for (const k in b) { const va = a[k], vb = b[k];
    if (typeof vb === 'number' && typeof va === 'number') o[k] = va + (vb - va) * u;
    else if (Array.isArray(vb) && Array.isArray(va)) o[k] = vb.map((v, i) => typeof v === 'number' && typeof va[i] === 'number' ? va[i] + (v - va[i]) * u : v);
    else if (vb && va && typeof vb === 'object' && typeof va === 'object') o[k] = c7Extrap(va, vb, u);
    else o[k] = vb; }
  return o; }
const c7Smooth = t => t * t * (3 - 2 * t);
function c7ComboPose(ch, T, t0, seq, loop = true) {
  const st = C7ST[ch] || C7ST.LANCE, tot = seq.reduce((a, q) => a + q[1], 0); let tt = Math.max(0, T - t0); tt = loop ? tt % tot : Math.min(tt, tot - 1e-4);
  let i = 0, s0 = 0; while (i < seq.length - 1 && tt >= s0 + seq[i][1]) { s0 += seq[i][1]; i++; }
  const key = seq[i][0], dur = seq[i][1], p = (tt - s0) / dur, prev = seq[(i + seq.length - 1) % seq.length][0], first = !i && (!loop || T - t0 < tot);
  const W_ = k => { const w = iMovePose(ch, k, 'wind'), s = iMovePose(ch, k, 'strike'); return s.sc && !w.sc ? { ...w, sc: s.sc } : w; };
  const Wp = W_(key), Sp = iMovePose(ch, key, 'strike'), FT = 0.28;
  const endOf = k => st.flow ? c7Extrap(W_(k), iMovePose(ch, k, 'strike'), 1 + FT) : iMovePose(ch, k, 'strike');
  let Pp = first ? (Sp.sc ? C7P.ready : IP.ready) : endOf(prev); if (Sp.sc && !Pp.sc) Pp = { ...Pp, sc: Wp.sc };
  const w = st.w, sn = st.sn; let pz, ph;
  if (p < w) { const e = p / w; pz = iLerpPose(Pp, Wp, st.flow ? c7Smooth(e) : iEase.out(e)); ph = 'wind'; }
  else if (p < w + sn) { const e = (p - w) / sn; pz = iLerpPose(Wp, Sp, st.flow ? e * e * (2 - e) * 0.5 + e * e * 0.5 : e * e); ph = 'snap'; }
  else { const e = (p - w - sn) / (1 - w - sn); pz = st.flow ? c7Extrap(Wp, Sp, 1 + FT * (1 - (1 - e) * (1 - e))) : Sp; ph = 'hit'; }
  const flip = seq[i][2] || (/^bair/.test(key) ? -1 : 1);
  return { pz, ph, p, key, i, flip, st, air: C7AIR.test(key), snapK: ph === 'snap' ? (p - w) / sn : ph === 'hit' ? 1 : 0, hitK: ph === 'hit' ? (p - w - sn) / (1 - w - sn) : -1 };
}
// where a move connects: the fist for punches, out front (high / low) for kicks
function c7HitPt(ch, x, y, s, f, C) {
  const k = C.key, kick = /kick|Kick|roundhouse|stomp|dropkick|falcon|Flip|Sweep|hookKick|snake/i.test(k) || (C.air && !/^(fair|nair)/.test(k));
  if (!kick) return iHand(ch, x, y, s, f, C.pz);
  return { x: x + f * 54 * s, y: y - (/dair|stomp|down|Sweep|meteor/i.test(k) ? 18 : /uair|up|headbutt/i.test(k) ? 100 : 58) * s };
}
const c7Lift = (C, s, hop) => C.air ? Math.sin(Math.min(1, C.p) * Math.PI) * hop * s : 0;
// each kit's OWN hit effect
function c7HitFx(fx, x, y, s, k, T, f) {
  if (k < 0 || k > 0.55) return; const q = k / 0.55, a = 1 - q;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  if (fx === 'ki') { ctx.strokeStyle = '#7fe8ff'; ctx.globalAlpha = a; for (let r = 0; r < 2; r++) { ctx.lineWidth = (8 - r * 4) * s / 2; ctx.beginPath(); ctx.ellipse(x, y, (20 + q * 60 + r * 18) * s, (12 + q * 34 + r * 10) * s, f * 0.5, 0, Math.PI * 2); ctx.stroke(); } }
  else if (fx === 'star') { ctx.fillStyle = '#ffd0f4'; for (let i = 0; i < 6; i++) { const an = i * 1.05 + k, r = q * 46 * s, px = x + Math.cos(an) * r, py = y + Math.sin(an) * r, z = 7 * s * a; ctx.globalAlpha = a; ctx.beginPath(); for (let j = 0; j < 8; j++) { const rr = j % 2 ? z * 0.35 : z, aa = j * Math.PI / 4; ctx.lineTo(px + Math.cos(aa) * rr, py + Math.sin(aa) * rr); } ctx.fill(); } }
  else if (fx === 'cut') { ctx.globalAlpha = a; ctx.strokeStyle = '#ffffff'; ctx.shadowColor = '#bfe0ff'; ctx.shadowBlur = 20; ctx.lineWidth = 5 * s * a; const L = (60 + q * 220) * s; ctx.beginPath(); ctx.moveTo(x - f * L, y + L * 0.35); ctx.lineTo(x + f * L, y - L * 0.35); ctx.stroke(); }
  else if (fx === 'boom') { ctx.globalAlpha = a * 0.8; ctx.fillStyle = '#d8c8a0'; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(x + (i - 3) * 16 * s * (0.5 + q), y + 40 * s - q * 18 * s * (i % 2 + 1), (8 + q * 14) * s, 0, Math.PI * 2); ctx.fill(); } ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 10 * s * a; ctx.beginPath(); ctx.arc(x, y, (16 + q * 80) * s, 0, Math.PI * 2); ctx.stroke(); }
  else if (fx === 'slam') { ctx.globalAlpha = a; ctx.strokeStyle = '#ffb060'; ctx.lineWidth = 4 * s; for (let i = 0; i < 10; i++) { const an = i / 10 * Math.PI * 2; ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * (14 + q * 30) * s, y + Math.sin(an) * (14 + q * 30) * s); ctx.lineTo(x + Math.cos(an) * (30 + q * 60) * s, y + Math.sin(an) * (30 + q * 60) * s); ctx.stroke(); } }
  else if (fx === 'fire') { ctx.restore(); c6Fire(x, y, (26 + q * 30) * s, T, a, 790 + Math.floor(x)); return; }
  else if (fx === 'bolt') { ctx.globalAlpha = a; ctx.strokeStyle = '#d8f4ff'; ctx.shadowColor = '#7fd0ff'; ctx.shadowBlur = 16; ctx.lineWidth = 3 * s / 1.5; for (let b = 0; b < 4; b++) { let px = x, py = y; ctx.beginPath(); ctx.moveTo(px, py); const an = b * 1.6 + 0.4; for (let j = 0; j < 5; j++) { px += Math.cos(an) * 14 * s + (ih(j + b * 7, 797 + Math.floor(T * 30)) - 0.5) * 18 * s; py += Math.sin(an) * 14 * s + (ih(j + b * 5, 798 + Math.floor(T * 30)) - 0.5) * 18 * s; ctx.lineTo(px, py); } ctx.stroke(); } }
  else if (fx === 'punch') { ctx.globalAlpha = a; ctx.strokeStyle = '#ffe0a0'; for (let r = 0; r < 3; r++) { ctx.lineWidth = (10 - r * 3) * s / 2; ctx.beginPath(); ctx.arc(x + f * r * 12 * s, y, (12 + q * 50 + r * 14) * s, -1.2, 1.2); ctx.stroke(); } }
  else if (fx === 'hell') { ctx.globalAlpha = a; ctx.fillStyle = '#ff2030'; for (let i = 0; i < 8; i++) { const an = i * 0.79 + 0.3, r = (10 + q * 50) * s; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(an - 0.12) * r, y + Math.sin(an - 0.12) * r); ctx.lineTo(x + Math.cos(an) * r * 1.6, y + Math.sin(an) * r * 1.6); ctx.lineTo(x + Math.cos(an + 0.12) * r, y + Math.sin(an + 0.12) * r); ctx.fill(); } }
  ctx.restore();
  if (fx !== 'cut') i2Hit(x, y, (fx === 'boom' || fx === 'punch' ? 34 : 22) * s, fx === 'hell' ? '#ff2030' : '#ffffff', q);
}
// the one TAKING the hits: flinches, slides back, gets launched or spiked depending on the move
function c7Victim(ch, x, y, s, face, C, o = {}) {
  const k = C.hitK >= 0 ? Math.max(0, 1 - C.hitK * 1.4) : 0, lift = /up|uair|headbutt|tileLift|kiBurst|Missile|turnbuckle/i.test(C.key), spike = /dair|meteor|stomp|Dive|down/i.test(C.key);
  const kb = (C.hitK >= 0 ? iEase.out(Math.min(1, C.hitK * 2)) : 0) * (o.kb ?? 22) * s;
  const pz = k > 0.02 ? iLerpPose(IP.ready, IP.hurt, Math.min(1, k * 1.6)) : (C.ph === 'wind' && C.p > C.st.w * 0.5 ? (IP.block || IP.ready) : IP.ready);
  const yy = y - (lift ? Math.sin(Math.min(1, Math.max(0, C.hitK)) * Math.PI) * 90 * s : 0) + (spike ? k * 10 * s : 0);
  const xx = x + face * kb;
  iFig(ch, xx, yy, s, -face, pz, { still: true, rot: face * k * (lift ? 0.7 : 0.35), ...(o.fig || {}) });
  return { x: xx, y: yy };
}
// ONE FIGHTER running a combo from their kit. o.vs = { ch } puts a roster opponent in front of them taking the hits
function c7Fighter(ch, x, y, s, face, T, t0, seq, o = {}) {
  const C = c7ComboPose(ch, T, t0, seq, o.loop !== false), st = C.st, f = face * C.flip;
  const lunge = (C.ph === 'snap' ? C.snapK : C.ph === 'hit' ? 1 - C.hitK * 0.6 : 0) * st.step * s, X = x + face * lunge, yy = y - c7Lift(C, s, o.hop ?? st.hop ?? 36);
  const h = c7HitPt(ch, X, yy, s, f, C);
  if (o.vs) c7Victim(o.vs.ch, x + face * (o.vs.gap ?? 70) * s, y, s, face, C, o.vs);
  if (C.ph === 'snap' || (C.ph === 'hit' && C.hitK < 0.3)) {                                              // the streak of the limb, in their colour
    const w = c7HitPt(ch, x, yy, s, f, { ...C, pz: iMovePose(ch, C.key, 'wind') }), a = C.ph === 'snap' ? 0.8 : 0.8 * (1 - C.hitK / 0.3);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.globalAlpha = a;
    for (const [lw, c] of [[st.tw, st.tc], [st.tw * 0.35, '#ffffff']]) { ctx.strokeStyle = c; ctx.lineWidth = lw * s / 3; ctx.beginPath(); ctx.moveTo(w.x, w.y); ctx.quadraticCurveTo((w.x + h.x) / 2 - f * 10 * s, Math.min(w.y, h.y) - 26 * s, h.x, h.y); ctx.stroke(); }
    ctx.restore(); }
  iFig(ch, X, yy, s, f, C.pz, { still: true, sheathed: false, ...(o.fig || {}) });   // (in a FIGHT: Sevon's sword stays drawn)
  c7HitFx(o.fx || st.fx, h.x, h.y, s, C.hitK, T, f);
  return { C, h, f, y: yy };
}
// a 1v1: the two trade STRINGS. ex = [[0 or 1 (who attacks), seq], ...]; the attacker presses forward, the defender gets driven back, then it flips
function c7Duel(A, B, x, y, s, T, t0, ex, o = {}) {
  const lens = ex.map(e => e[1].reduce((a, q) => a + q[1], 0)), tot = lens.reduce((a, b) => a + b, 0); let tt = (T - t0) % tot, i = 0, st = 0;
  while (tt >= st + lens[i]) { st += lens[i]; i++; }
  const att = ex[i][0] ? B : A, def = ex[i][0] ? A : B, dir = ex[i][0] ? -1 : 1, pr = (tt - st) / lens[i], gap = o.gap ?? 86;
  const cx = x + dir * lerp(-1, 1, pr) * 26 * s, ts = T - tt + st;
  if (att.ch === 'COLBY') return c7Reaper(cx - dir * gap * s / 2, y, s, dir, T, ts, ex[i][1], { loop: false, vs: { ...def, gap }, ...(o.reaper || {}) });
  return c7Fighter(att.ch, cx - dir * gap * s / 2, y, s, dir, T, ts, ex[i][1], { loop: false, vs: { ...def, gap }, fig: att.fig });
}

// ---------------- COLBY'S SCYTHE: the blade's tip tracked frame by frame -> one long, smooth crescent behind every swing ----------------
function c7Tip(x, y, s, f, pz) {
  if (!pz.sc) return null; let sc = pz.sc;
  if (pz.turn && Math.cos(sc.yaw) < 0) { f = -f; const n = sc.n || Z_AXIS; sc = { ...sc, yaw: Math.PI - sc.yaw, n: [-n[0], -n[1], -n[2]] }; }
  const S = s * (lookFor('COLBY', 0).scale || 1), hipY = -(LEG_UP + LEG_LOW - 1) - (pz.bob || 0) * LEG_SCALE, sh = { x: Math.sin(pz.lean || 0) * TORSO * f, y: hipY - Math.cos(pz.lean || 0) * TORSO };
  const G = scytheGeom(sh, sc, f), top = G.at(72), bx = G.b[0] * f * 1.3, by = G.b[1] * 1.3, dx = G.d[0] * f, dy = G.d[1];
  const tip = { x: top.x + bx * 60 - dx * 30, y: top.y + by * 60 - dy * 30 }, mid = { x: top.x + bx * 30 - dx * 10, y: top.y + by * 30 - dy * 10 }, sp = pz.spin || 0;
  const W2 = p => { const c = Math.cos(sp), si = Math.sin(sp), px = p.x, py = p.y - hipY; return { x: x + (px * c - py * si) * S, y: y + (px * si + py * c + hipY) * S }; };
  return { tip: W2(tip), mid: W2(mid), top: W2(top) };
}
// COLBY running a scythe combo. o: xf(T) / yf(T) to travel, col (slash colour), vs (who's on the end of it), hop
function c7Reaper(x, y, s, face, T, t0, seq, o = {}) {
  const lunge = C => (C.ph === 'snap' ? c7Smooth(C.snapK) : C.ph === 'hit' ? 1 - c7Smooth(C.hitK) * 0.7 : C.p / C.st.w * 0.3) * 16 * s;
  const at = tt => { const C = c7ComboPose('COLBY', tt, t0, seq, o.loop !== false), X = (o.xf ? o.xf(tt) : x) + face * lunge(C), Y = (o.yf ? o.yf(tt) : y) - c7Lift(C, s, o.hop ?? 44); return { C, X, Y, f: face * C.flip }; };
  const now = at(T), col = o.col || '#ff3a5a';
  if (o.vs) c7Victim(o.vs.ch, (o.xf ? o.xf(T) : x) + face * (o.vs.gap ?? 80) * s, (o.yf ? o.yf(T) : y) - (o.vs.air ? c7Lift(now.C, s, o.hop ?? 44) : 0), s, face, now.C, { kb: 34, ...o.vs });
  // AFTERIMAGES while the blade is moving fast
  if (now.C.ph === 'snap' || (now.C.ph === 'hit' && now.C.hitK < 0.25)) for (let j = 2; j >= 1; j--) { const q = at(T - j * 0.022); iFig('COLBY', q.X, q.Y, s, q.f, q.C.pz, { still: true, alpha: 0.18 / j, tint: col }); }
  // THE CRESCENT: the tip's path over the last ~0.2s, sampled finely - tapered, white-hot at the edge, fading into colour
  const n = 26, tips = []; for (let j = 0; j < n; j++) { const q = at(T - j * 0.008), g = c7Tip(q.X, q.Y, s, q.f, q.C.pz); if (!g) break; tips.push(g); }
  if (tips.length > 3) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    for (let j = 0; j < tips.length - 1; j++) { const a = tips[j], b = tips[j + 1], fade = Math.pow(1 - j / tips.length, 1.4), d = Math.hypot(a.tip.x - b.tip.x, a.tip.y - b.tip.y); if (d < 1.5) continue;
      const m = (P, Q, u) => ({ x: P.tip.x + (P.mid.x - P.tip.x) * u, y: P.tip.y + (P.mid.y - P.tip.y) * u }), wdt = 1 - j / tips.length;
      ctx.globalAlpha = 0.55 * fade; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(a.tip.x, a.tip.y); ctx.lineTo(b.tip.x, b.tip.y); const bm = m(b, 0, wdt), am = m(a, 0, wdt); ctx.lineTo(bm.x, bm.y); ctx.lineTo(am.x, am.y); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 0.95 * fade; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = (4.5 * wdt + 0.5) * s / 2; ctx.beginPath(); ctx.moveTo(a.tip.x, a.tip.y); ctx.lineTo(b.tip.x, b.tip.y); ctx.stroke(); }
    ctx.restore(); }
  iFig('COLBY', now.X, now.Y, s, now.f, now.C.pz, { still: true, ...(o.fig || {}) });
  const g = c7Tip(now.X, now.Y, s, now.f, now.C.pz);
  if (g && now.C.hitK >= 0 && now.C.hitK < 0.4) { const k = now.C.hitK / 0.4; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#ffffff'; ctx.shadowColor = col; ctx.shadowBlur = 24; ctx.lineWidth = 6 * s * (1 - k);   // a clean CUT LINE through the target
    const vx = g.tip.x - g.mid.x, vy = g.tip.y - g.mid.y, L = Math.hypot(vx, vy) || 1, ux = -vy / L, uy = vx / L, R = (40 + k * 120) * s; ctx.beginPath(); ctx.moveTo(g.tip.x - ux * R, g.tip.y - uy * R); ctx.lineTo(g.tip.x + ux * R, g.tip.y + uy * R); ctx.stroke(); ctx.restore();
    i2Hit(g.tip.x, g.tip.y, 22 * s, col, k); }
  return { ...now, g };
}
// the ROOM's demon: COLBALIAS himself, lounging in a chair, grinning
function c7Imp(x, y, s, face, T) { const pz = IP.sit, hd = iHead('COLBALIAS', x, y, s, face, pz); iFig('COLBALIAS', x, y, s, face, pz, { still: true });
  ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(2, hd.r * 0.08); ctx.beginPath(); for (let i = 0; i < 7; i++) ctx.lineTo(hd.x - hd.r * 0.2 + face * i * hd.r * 0.12, hd.y + hd.r * (i % 2 ? 0.5 : 0.35)); ctx.stroke();
  iEyes(hd, face, '#ff2020', 1, 1.1); return hd; }

const K7 = {   // each fighter has their OWN strings, straight out of their move lists (and their own rhythm)
  LANCE: [[['jab', 0.16], ['jab2', 0.16], ['jab3', 0.16], ['jab4', 0.2], ['kick1', 0.26], ['highKick', 0.36]],                 // the flurry into the head kick
          [['kick1', 0.24], ['kick2', 0.24], ['upGround', 0.3], ['uair', 0.26], ['meteorFist', 0.45]],                        // kicks, launch, meteor fist
          [['sideGround', 0.3], ['dashAttack', 0.3], ['kiBurst', 0.55]]],                                                      // into the ki burst
  HAILIE: [[['jab', 0.12], ['jab2', 0.12], ['jab3', 0.12], ['jab', 0.12], ['jab2', 0.12], ['sideGround', 0.28]],                // a blur of jabs
           [['dashAttack', 0.24], ['upGround', 0.26], ['uair', 0.22], ['fair', 0.22], ['dair', 0.3]],                          // dash, launch, juggle, spike
           [['downGround', 0.22], ['sideGround', 0.26], ['nair', 0.24], ['bair', 0.28]]],
  SEVON: [[['jab', 0.2], ['jab2', 0.2], ['sideGround', 0.55], ['skySlash', 0.5]],                                               // iai: still... then CUT
          [['dashAttack', 0.4], ['upGround', 0.32], ['uair', 0.28], ['blazingUniverse', 0.65]],
          [['jab3', 0.26], ['unknowingFire', 0.5], ['sideRanged', 0.45]]],
  HUNTER: [[['jab', 0.3], ['jab2', 0.3], ['sideGround', 0.5], ['stomp2', 0.45]],                                                 // slow, heavy, ground-cracking
           [['tileLift', 0.55], ['upGround', 0.45], ['blasterShell', 0.5]],
           [['dashAttack', 0.4], ['stomp3', 0.38], ['stomp4', 0.38], ['downGround', 0.45]]],
  AIDEN: [[['jab', 0.18], ['jab2', 0.18], ['snakeBite', 0.26], ['roundhouse', 0.32], ['roundhouse2', 0.32]],                    // the kickboxer string
          [['headbuttUp', 0.3], ['dropkickAir', 0.4], ['turnbuckle', 0.5]],                                                     // the wrestler string
          [['dashAttack', 0.3], ['flipKickAir', 0.38], ['falconKick', 0.45]]],
  FLAMEKING: [[['jab', 0.26], ['jab2', 0.26], ['sideGround', 0.4], ['neutralRanged', 0.45]],
              [['upGround', 0.4], ['uair', 0.3], ['dair', 0.4], ['sideRanged', 0.45]],
              [['downGround', 0.36], ['fair', 0.3], ['upRanged', 0.5]]],
  OLDMAN: [[['omTaidoJab', 0.15], ['omMishimaCross', 0.18], ['omBackfist', 0.2], ['omThunderPalm', 0.4]],                      // sharp palms -> thunder
           [['omSpin3', 0.3], ['omFlipKick', 0.32], ['omSpinDemon', 0.38], ['omHEW', 0.45]],
           [['omWeaveHit', 0.24], ['omSentai', 0.34], ['omTaidoJab', 0.15], ['omThunderPalm', 0.4]]],
  COLTEN: [[['jab', 0.22], ['jab2', 0.22], ['jab3', 0.3], ['sideGround', 0.42]],
           [['jabB', 0.2], ['upGround', 0.36], ['fairAlt', 0.3], ['flamer', 0.5]]],
  COLBALIAS: [[['hellFlurry', 0.2], ['hellCross', 0.24], ['hookKick', 0.3], ['twinAxe', 0.38]],
              [['cloneSwipe', 0.3], ['twinSpin', 0.4], ['hellSweep', 0.34], ['hellMissile', 0.45]]],
  // COLBY: fast, flowing scythe strings - every swing's follow-through IS the next swing's wind-up
  REAP1: [['sideGround', 0.3], ['scythe2', 0.26], ['scythe3', 0.3], ['dashAttack', 0.3], ['upGround', 0.32], ['uair', 0.26], ['dair', 0.36]],
  REAP2: [['nair', 0.28], ['fair', 0.28], ['bair', 0.3], ['uair', 0.26], ['fair', 0.28], ['nairR', 0.3], ['dair', 0.4], ['runAttack', 0.4]],
};
// ---------------- THE SHOTS (seconds are the SONG's) ----------------
const I7_SCENES = [
  // 0 - 0.58  black
  [0, 0.58, () => iFill('#000')],
  // 0.58 - 1.17  RED: COLBALIAS's grin - the weapon
  [0.58, 1.17, (t, u, T) => { iFill('#141014'); const hd = iCloseUp('COLBALIAS', 10, 1, C7P.lean, W * 0.5, H * 0.5); iEyes(hd, 1, '#ff2020', 1, 1.4);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.beginPath(); for (let i = 0; i < 9; i++) ctx.lineTo(hd.x + hd.r * (-0.05 + i * 0.12), hd.y + hd.r * (i % 2 ? 0.55 : 0.4)); ctx.stroke(); c7Bars(C7.blood, 1, iseg(t, 0, 0.2)); }],
  // 1.17 - 2.42  BLUE: COLBY - the meister... then the two of them, eye to eye, glitching
  [1.17, 2.42, (t, u, T) => {
    if (t < 0.33) { iFill('#f4f0ff'); const hd = iCloseUp('COLBY', 10, -1, C7P.carry, W * 0.5, H * 0.5, {}); iEyes(hd, -1, '#3aa8ff', 0.3, 0.8); c7Bars('#2a3ad8', -1, iseg(t, 0, 0.2)); return; }
    const j = (ih(Math.floor(T * 24), 3) - 0.5) * 30; iFill('#2a2228');
    const a = iCloseUp('COLBALIAS', 18, 1, C7P.lean, W * 0.25 + j, H * 0.5); iEyes(a, 1, '#ff2020', 1, 2);
    const b = iCloseUp('COLBY', 18, -1, C7P.carry, W * 0.75 - j, H * 0.5, { noScythe: true }); iEyes(b, -1, '#3aa8ff', 0.3, 0.8);
    for (let i = 0; i < 8; i++) { ctx.fillStyle = `rgba(${i % 2 ? '255,40,60' : '80,200,255'},0.25)`; ctx.fillRect(-OX, ih(i, Math.floor(T * 24)) * H, SW, 10 + 30 * ih(i, 9)); }
  }],
  // 2.42 - 3.42  the GRINNING MOON over the purple sky
  [2.42, 3.42, (t, u, T) => { c7Night(T); c7Moon(W * 0.45, H * 0.45 + (1 - u) * 30, 230, T); }],
  // 3.42 - 4.84  the moon over the city sign - then the camera tips over the crooked rooftops
  [3.42, 4.84, (t, u, T) => { c7Night(T); c7Moon(W * 0.62, H * 0.3, 140 - u * 40, T);
    ctx.save(); ctx.translate(W / 2, H); ctx.rotate(-0.25 + u * 0.35); ctx.translate(-W / 2, -H); c7Town(T, u); ctx.restore();
    if (t < 0.6) { ctx.save(); ctx.translate(W * 0.5, H * 0.55); ctx.rotate(-0.08); ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#1a1208'; ctx.lineWidth = 6; ctx.fillRect(-260, -60, 520, 120); ctx.strokeRect(-260, -60, 520, 120); ctx.fillStyle = '#1a1208'; ctx.font = `64px ${C7F}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('DOODLE CITY', 0, 4); ctx.restore(); } }],
  // 4.84 - 10.59  flying down the crooked streets... the gang strolling... the skull... Sevon leaps the rooftops
  [4.84, 10.59, (t, u, T) => {
    if (T < 8.0) { c7Street(T, 1.4); c7Cred(['ORIGINAL STORY', 'COLBY', 'PUBLISHED BY', 'DOODLE BROTHERS HQ'], W * 0.5, H * 0.28, iseg(T, 5.3, 5.7)); return; }
    c7Street(T * 0.3, 0.6);
    if (T < 9.4) { c7Duel({ ch: 'LANCE' }, { ch: 'HUNTER' }, W * 0.74, H * 0.9, 1.8, T, 8.0, [[1, K7.HUNTER[0]], [0, K7.LANCE[0]]]); c7Duel({ ch: 'HAILIE' }, { ch: 'AIDEN' }, W * 0.33, H * 1.0, 2.8, T, 8.0, [[0, K7.HAILIE[0]], [1, K7.AIDEN[0]]]); }   // two street fights at once   // sparring down the street
    else if (T < 9.95) { c7Skull(W * 0.5, H * 0.55, 150 + (T - 9.4) * 60); }
    else { const k = iseg(T, 9.95, 10.59); c7Fighter('SEVON', lerp(-W * 0.05, W * 1.05, k), H * 0.6 - Math.sin(k * Math.PI) * 200, 2.6, 1, T, 9.95, [['nair', 0.2], ['fair', 0.22], ['uair', 0.22]], { hop: 0, fx: 'cut' }); }   // Sevon, slashing as he flies over
    c7Cred(['ORIGINAL STORY', 'COLBY', 'PUBLISHED BY', 'DOODLE BROTHERS HQ'], W * 0.5, H * 0.28, 1);
  }],
  // 10.59 - 13.10  Lance's shoulder... a lamppost... the Flame King's cat-grin... the Old Man tips his hat
  [10.59, 13.10, (t, u, T) => { c7Street(T * 0.2, 0.3);
    if (t < 0.5) { const pz = c7ComboPose('LANCE', T, 10.59, [['jab', 0.25], ['jab2', 0.25]]).pz; iCloseUp('LANCE', 6.5, 1, pz, W * 0.5, H * 0.42); }
    else if (t < 1.0) { ctx.fillStyle = '#2a2230'; ctx.fillRect(W * 0.48, -OY, 30, SH); iGlow(W * 0.49, H * 0.2, 80, '#ffe080', 0.9); }
    else if (t < 1.5) { const C = c7ComboPose('FLAMEKING', T, 11.59, [['neutralRanged', 0.5]], false), hd = iCloseUp('FLAMEKING', 6, 1, C.pz, W * 0.4, H * 0.45); iEyes(hd, 1, '#ffe020', 1, 1.3); if (C.ph !== 'wind') { const h = iHand('FLAMEKING', hd.fx, hd.fy, 6, 1, C.pz); c6Fire(h.x + 40, h.y, 90, T, 0.9, 776); } }
    else if (t < 2.0) { const C = c7ComboPose('OLDMAN', T, 12.09, [['omThunderPalm', 0.5]], false), hd = iCloseUp('OLDMAN', 6, -1, C.pz, W * 0.5, H * 0.42); if (C.hitK >= 0) { const h = iHand('OLDMAN', hd.fx, hd.fy, 6, -1, C.pz); i2Hit(h.x, h.y, 90, '#8fe3ff', C.hitK); } }
    else { c7Street(T * 0.2, 0.3); }
  }],
  // 13.10 - 16.02  two silhouettes in a lit doorway - COLBY with her weapon, COLBALIAS - and the TITLE slams in, ablaze
  [13.10, 16.02, (t, u, T) => {
    iFill('#0a0a10'); ctx.fillStyle = '#f4f0e0'; ctx.fillRect(W * 0.43, H * 0.1, W * 0.14, H * 0.5); iGlow(W * 0.5, H * 0.35, 200, '#fff4d0', 0.4);
    ctx.fillStyle = '#2a2a30'; ctx.beginPath(); ctx.moveTo(W * 0.43, H * 0.6); ctx.lineTo(W * 0.57, H * 0.6); ctx.lineTo(W + OX, H + OY); ctx.lineTo(-OX, H + OY); ctx.fill();
    c7Colby(W * 0.47, H * 0.6, 1.0, 1, C7P.carry, { tint: '#000', still: true, noScythe: true }); c7Colb(W * 0.53, H * 0.6, 1.0, -1, C7P.lean, { tint: '#000', still: true });
    if (t > 0.4) { const k = iEase.out(iseg(t, 0.4, 0.75)); ctx.fillStyle = '#a80a10'; ctx.fillRect(-OX, H * 0.4, SW * k, 150); }
    if (t > 0.6) { const k = iEase.out(iseg(t, 0.6, 0.9)); c6Fire(W * 0.5, H * 0.52, 280, T, 0.8 * k, 75); iLogo(W * 0.5 + (1 - k) * 900, H * 0.5, 1, 1, 0.62); }
    if (t > 2.4) { const k = iEase.in(iseg(t, 2.4, 2.92)); ctx.fillStyle = '#fff'; for (let i = 0; i < 5; i++) ctx.fillRect(W + OX - SW * k * (1 + i * 0.1), H * (0.1 + i * 0.18), SW, 50); }
  }],
  // 16.02 - 22.02  THE PIPES: Colbalias waits in the dark, Colby runs for him, reaches out - he takes her hand and BECOMES THE SCYTHE
  [16.02, 22.02, (t, u, T) => {
    c7Pipes(T, T * 40);
    if (T < 17.5) { const hd = iCloseUp('COLBALIAS', 4.5, -1, C7P.lean, W * 0.62, H * 0.4); iEyes(hd, -1, '#ff2020', 0.8, 1.2); if (T > 16.9) iGlow(W * 0.3, H * 0.6, 200, '#ffd23f', 0.4); }
    else if (T < 18.4) { const k = iseg(T, 17.5, 18.4); c7Colby(lerp(W * 0.2, W * 0.55, k), H * 0.95, 2.4, 1, { ...C7P.reach, legA: [0.8 * Math.sin(T * 14), 0.4], legB: [-0.8 * Math.sin(T * 14), 0.4] }, { noScythe: true }); }
    else if (T < 20.2) { const hd = iCloseUp('COLBY', 6, 1, C7GRAB(), W * 0.3, H * 0.42, { noScythe: true }); iEyes(hd, 1, '#3aa8ff', 0.3, 0.8);   // her hand out... his comes to meet it
      const hb = iHand('COLBY', hd.fx, hd.fy, 6, 1, C7GRAB()), k = iEase.out(iseg(T, 19.2, 20.0)), P = C7GRAB(), h0 = iHand('COLBALIAS', 0, 0, 6, -1, P);   // his hand is placed to land EXACTLY on hers
      iFig('COLBALIAS', hb.x + 18 - h0.x + (1 - k) * 240, hb.y - h0.y, 6, -1, P, { still: true }); if (T > 19.95) i2Hit(hb.x + 9, hb.y, 60, '#ff4060', iseg(T, 19.95, 20.2)); c7Cred(['CHARACTER DESIGN', 'COLBY', 'ANIMATION DIRECTOR', 'LANCE'], W * 0.24, H * 0.08); }
    else { const k = iseg(T, 20.2, 22.02); iFlash('#000', 0.3);                                                                          // he dissolves into red light - and the scythe forms
      ctx.save(); ctx.globalAlpha = 1 - iseg(T, 20.2, 20.9); iFig('COLBALIAS', W * 0.62, H * 0.98, 2.6, -1, C7P.stand, { still: true, glow: '#ff2020', blur: 40 }); ctx.restore();
      c7Swirl(W * 0.55, H * 0.55, T, '#ff6a6a', iseg(T, 20.3, 20.8) * (1 - iseg(T, 21.4, 22.0)));
      if (T > 20.9) c7Blade(W * 0.6, H * 0.4, 0.4 + (1 - iEase.out(iseg(T, 20.9, 21.6))) * 3, 420, T, { glow: '#ff6060', ghost: iseg(T, 21.4, 21.9) });
      c7Cred(['CHARACTER DESIGN', 'COLBY', 'ANIMATION DIRECTOR', 'LANCE'], W * 0.24, H * 0.08); }
  }],
  // 22.02 - 27.78  the WHITE SWIRL - his eye snaps open in the blade - she spins him - and squares up, scythe ready
  [22.02, 27.78, (t, u, T) => {
    if (T < 22.5) { iFill('#1a2a3a'); c7Swirl(W / 2, H / 2, T, '#cfeaff', 1); }
    else if (T < 24.0) { iFill('#1a1210'); c7Blade(W * 0.38, H * 0.25, 0.25, 760, T, { ghost: iEase.out(iseg(T, 22.9, 23.4)) }); iSpeedLines(W * 0.5, H * 0.5, 50, '#ff2a2a', 0.25, 300, T, 761, 3); }
    else if (T < 25.0) { c7Pipes(T, T * 120); iSpeedLines(W * 0.5, H * 0.5, 60, '#ffffff', 0.4, 200, T, 762, 3); }
    else if (T < 26.0) { c7Pipes(T, 0); c7Reaper(W * 0.36, H * 0.97, 3.0, 1, T, 25.0, [['nair', 0.3], ['sideGround', 0.3], ['upGround', 0.4]], { vs: { ch: 'AIDEN', gap: 110 }, loop: false }); }   // FIRST BLOOD: spin, cut, launch
    else { c7Pipes(T, 0); const hd = iCloseUp('COLBY', 5.5, 1, C7P.ready, W * 0.42, H * 0.38, {}); iEyes(hd, 1, '#3aa8ff', 0.3, 0.8); }
    c7Cred(['KEY ANIMATION', 'HAILIE  ·  AIDEN  ·  SEVON', 'IN-BETWEENS', 'HUNTER  ·  OLD MAN'], W * 0.3, H * 0.12, T < 22.5 ? 0 : 1);
  }],
  // 27.78 - 32.87  the ACADEMY on its rock - held wide... then the camera pushes up the stairs toward the skull gate
  [27.78, 32.87, (t, u, T) => { const push = iEase.io(iseg(t, 2.6, 5.09)), z = 1 + t * 0.03 + push * 0.9;
    ctx.save(); ctx.translate(W / 2, H * 0.66); ctx.scale(z, z); ctx.translate(-W / 2, -H * 0.66); c7Academy(T); ctx.restore();   // (the push aims at the skull gate)
    if (t < 3.0) c7Cred(['CONCEPT DESIGN', 'COLTEN', 'PROP DESIGN', 'FLAME KING'], W * 0.17, H * 0.3); }],
  // 32.87 - 35.12  the moon glitches - and the WITCH (the Flame King) sits across it
  [32.87, 35.12, (t, u, T) => { c7Night(T); c7Moon(W * 0.5, H * 0.5, 300, T); if (t < 0.6) { for (let i = 0; i < 9; i++) { ctx.fillStyle = i % 2 ? '#ffd23f' : '#2a1a58'; ctx.fillRect(-OX, ih(i, Math.floor(T * 20)) * H, SW, 20 + 40 * ih(i, 772)); } return; }
    const r = c7Fighter('FLAMEKING', W * 0.36, H * 0.92, 3.8, 1, T, 33.47, [['neutralRanged', 0.5], ['sideRanged', 0.45], ['upRanged', 0.5]], { fig: { tint: '#140814', glow: '#ffd23f', blur: 18 } });   // the witch hurls fire off the moon
    for (let i = 0; i < 3; i++) { const a = (T - 33.6 - i * 0.48); if (a > 0 && a < 1.2) c6Fire(W * 0.4 + a * 900, H * 0.55 - a * 120 + i * 40, 50, T, 1 - a / 1.2, 777 + i); }
    iEyes(iHead('FLAMEKING', W * 0.36, r.y, 3.8, r.f, r.C.pz), r.f, '#ffd23f', 1, 1.3); c7Cred(['ART DIRECTOR', 'HUNTER', 'COLOR DESIGN', 'HAILIE'], W * 0.78, H * 0.3); }],
  // 35.12 - 39.5  the grey street - Hunter takes on a crowd... then Lance, diving through turquoise light
  [35.12, 39.5, (t, u, T) => {
    if (T < 36.9) { iGrad([[0, '#c8c8c8'], [1, '#6a6a6a']]); for (let i = 0; i < 6; i++) { ctx.fillStyle = `rgba(60,60,60,${0.3 + i * 0.05})`; ctx.fillRect(W * (0.05 + i * 0.16), H * 0.1, 90, H * 0.7); }
      c7Duel({ ch: 'HUNTER', fig: { tint: '#2a2a2a' } }, { ch: 'OLDMAN', fig: { tint: '#5a5a5a' } }, W * 0.5, H * 0.95, 2.6, T, 35.12, [[0, K7.HUNTER[0]], [1, K7.OLDMAN[0]]]); }   // Hunter vs the Old Man, in grey
    else { iGrad([[0, '#0a4a5a'], [1, '#2ac8c8']]); for (let i = 0; i < 8; i++) { ctx.fillStyle = 'rgba(160,255,240,0.25)'; ctx.fillRect(W * (i / 8) + Math.sin(T + i) * 20, -OY, 40, SH); } iMotes(40, '#c8fff0', 0.8, T, 773, 0, -60, 4);
      if (T < 38.1) iFig('LANCE', W * 0.45, lerp(H * 0.45, H * 0.95, iEase.out(iseg(T, 36.9, 38.1))), 2.6, 1, IP.stand, { still: true, glow: '#c8fff0', blur: 20 });   // Lance drifts down, standing tall...
      else c7Duel({ ch: 'LANCE', fig: { glow: '#c8fff0', blur: 20 } }, { ch: 'FLAMEKING' }, W * 0.5, H * 0.95, 2.6, T, 38.1, [[0, K7.LANCE[1]], [1, K7.FLAMEKING[0]]]); }                      // ...lands and lets loose
    c7Cred(['ART DIRECTOR', 'HUNTER', 'COLOR DESIGN', 'HAILIE'], W * 0.28, H * 0.3);
  }],
  // 39.5 - 41.9  Colbalias on the steps, bored, smoking... Colby walks up - and the two of them head out together
  [39.5, 41.9, (t, u, T) => { iGrad([[0, '#c8a8a0'], [1, '#8a6a68']]); ctx.fillStyle = '#7a5a58'; for (let i = 0; i < 8; i++) ctx.fillRect(-OX + i * 200 + (i % 2) * 40, H * 0.1 + (i % 3) * 30, 150, 60);
    if (T < 40.4) { const hd = iCloseUp('COLBALIAS', T < 40.0 ? 3.2 : 8, 1, C7P.lean, W * 0.45, H * 0.45); iEyes(hd, 1, '#ff2020', 0.7, 1.1); iMotes(8, '#cccccc', 0.5, T, 774, 10, -40, 5); }
    else if (T < 41.0) { c7Colb(W * 0.3, H * 0.98, 3.0, 1, C7P.lean, {}); c7Colby(W * 0.68, H * 1.0, 3.2, -1, C7P.carry, { noScythe: true }); }
    else { c7Colb(W * 0.42 + (T - 41) * 80, H * 0.98, 3.0, 1, c7Walk(T * 6, C7P.stand), {}); c7Colby(W * 0.58 + (T - 41) * 80, H * 1.0, 3.2, 1, c7Walk(T * 6 + 1.5), { noScythe: true }); } }],
  // 41.9 - 45.88  she shoulders him and walks... the skull graffiti: Sevon cocky, Hailie at his side
  [41.9, 45.88, (t, u, T) => {
    if (T < 42.7) { iGrad([[0, '#a8a0a8'], [1, '#6a6068']]); c7Colby(W * 0.5, H * 1.0, 3.4, 1, c7Walk(T * 5), {}); }
    else { iFill('#dcd8d0'); for (let i = 0; i < 6; i++) c7Skull(W * (0.1 + i * 0.17), H * (0.3 + (i % 2) * 0.3), 90 + (i % 3) * 20, '#ffffff', '#2a2a2a');
      c7Duel({ ch: 'SEVON' }, { ch: 'HAILIE' }, W * 0.5, H * 1.0, 3.0, T, 42.7, [[0, K7.SEVON[0]], [1, K7.HAILIE[1]], [0, K7.SEVON[1]], [1, K7.HAILIE[2]]]); }   // Sevon vs Hailie, katana vs speed
    c7Cred(['DIRECTOR OF PHOTOGRAPHY', 'AIDEN', 'EDITOR', 'SEVON', 'SOUND', 'OLD MAN'], W * 0.4, H * 0.08, iseg(T, 42.4, 42.8));
  }],
  // 45.88 - 47.96  Aiden close... Lance close... the three of them stacked inside a giant skull
  [45.88, 47.96, (t, u, T) => {
    if (T < 46.3) { iFill('#1a1a1a'); iCloseUp('AIDEN', 6.5, 1, c7ComboPose('AIDEN', T, 45.88, [['roundhouse', 0.4]], false).pz, W * 0.5, H * 0.42); }
    else if (T < 46.7) { iFill('#1a1a1a'); for (const k of [-1, 1]) c7Skull(W * 0.5 + k * 420, H * 0.5, 200, '#e8e8e8', '#1a1a1a'); iCloseUp('LANCE', 6.5, -1, c7ComboPose('LANCE', T, 46.3, [['highKick', 0.4]], false).pz, W * 0.5, H * 0.42); }
    else { iFill('#1a1a1a'); c7Skull(W * 0.5, H * 0.45, 330, '#e8e8e8', '#1a1a1a');   // the three of them, a combo each, inside the skull
      c7Duel({ ch: 'AIDEN' }, { ch: 'LANCE' }, W * 0.5, H * 1.0, 2.4, T, 46.7, [[0, K7.AIDEN[1]], [1, K7.LANCE[2]]]); }
  }],
  // 47.96 - 51.13  THE BIG DINNER - everyone round one table, chaos
  [47.96, 51.13, (t, u, T) => { iGrad([[0, '#f4f0a8'], [1, '#c8c8f0']]); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#2a2a2a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(W * 0.2, H * 0.55); ctx.lineTo(W * 0.8, H * 0.55); ctx.lineTo(W * 0.92, H * 0.85); ctx.lineTo(W * 0.08, H * 0.85); ctx.closePath(); ctx.fill(); ctx.stroke();
    for (let i = 0; i < 12; i++) { const a = (T * 1.3 + ih(i, 785)) % 1; ctx.fillStyle = ['#c8a040', '#c04030', '#40a040'][i % 3]; ctx.beginPath(); ctx.ellipse(W * (0.18 + i * 0.055), H * (0.62 + (i % 2) * 0.12) - Math.sin(a * Math.PI) * 120 * (i % 3 === 0), 30, 14, a * 6 * (i % 3 === 0), 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }   // the food flying
    // A FOOD FIGHT - three 1v1s breaking out across the table
    c7Duel({ ch: 'HUNTER' }, { ch: 'SEVON' }, W * 0.2, H * 0.62, 1.6, T, 47.96, [[0, K7.HUNTER[2]], [1, K7.SEVON[2]]]);
    c7Duel({ ch: 'HAILIE' }, { ch: 'LANCE' }, W * 0.5, H * 0.62, 1.6, T, 48.1, [[1, K7.LANCE[0]], [0, K7.HAILIE[0]]]);
    c7Duel({ ch: 'OLDMAN' }, { ch: 'AIDEN' }, W * 0.8, H * 0.62, 1.6, T, 48.25, [[0, K7.OLDMAN[1]], [1, K7.AIDEN[2]]]);
    c7Colby(W * 0.32, H * 1.04, 2.4, 1, C7P.carry, { still: true, noScythe: true }); c7Colb(W * 0.68, H * 1.04, 2.4, -1, C7P.lean, { still: true }); }],
  // 51.13 - 56.22  the DARK ONE: a black Colbalias clone with a black blade - in cut-paper clouds, then a red field under lightning
  [51.13, 56.22, (t, u, T) => {
    const dark = () => c7Duel({ ch: 'COLBALIAS', fig: { tint: '#0a0a0a' } }, { ch: 'COLTEN', fig: { fist: true } }, W * 0.55, H * 1.0, 2.8, T, 51.13, [[0, K7.COLBALIAS[0]], [1, K7.COLTEN[0]], [0, K7.COLBALIAS[1]], [1, K7.COLTEN[1]]]);   // the DARK ONE vs Colten
    if (T < 53.4) { iGrad([[0, '#1a3ad8'], [1, '#0a0a1a']]); for (let i = 0; i < 9; i++) { ctx.fillStyle = i % 2 ? '#ffffff' : '#000000'; ctx.beginPath(); ctx.arc(((ih(i, 781) * SW + T * 200) % SW) - OX, ih(i, 782) * H, 80 + 40 * ih(i, 783), 0, Math.PI * 2); ctx.fill(); } dark(); }
    else { iGrad([[0, '#2a0408'], [1, '#8a0a10']]); ctx.strokeStyle = '#1a0204'; ctx.lineWidth = 3; for (let i = 0; i < 20; i++) { const x = ih(i, 784) * W; ctx.beginPath(); ctx.moveTo(x, H * 0.75); ctx.lineTo(x, H * 0.62); ctx.moveTo(x - 12, H * 0.66); ctx.lineTo(x + 12, H * 0.66); ctx.stroke(); }
      if (T > 54.2 && T < 55.4) c6Lightning(W * 0.6, H * 0.6, T, '#ffffff', 2); dark(); }
    c7Cred(['MUSIC', 'THE DOODLE BROTHERS', 'MUSIC PRODUCERS', 'COLBY  ·  COLTEN'], W * 0.3, H * 0.08);
  }],
  // 56.22 - 60.39  the MAD DOCTOR (Hunter, stitched-up, glasses glinting) and his rival - then the Old Man, shaking
  [56.22, 60.39, (t, u, T) => {
    if (T < 57.4) { iFill('#e8e8e8'); ctx.strokeStyle = '#2a2a2a'; ctx.lineWidth = 6; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(W * 0.1 + i * 200, H * 0.2); ctx.lineTo(W * 0.1 + i * 200, H * 0.9); ctx.stroke(); for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.moveTo(W * 0.1 + i * 200 - 14, H * (0.25 + k * 0.14)); ctx.lineTo(W * 0.1 + i * 200 + 14, H * (0.25 + k * 0.14)); ctx.stroke(); } }
      const hd = iCloseUp('HUNTER', 8, 1, IP.stand, W * 0.5, H * 0.45); ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(hd.x - hd.r * 0.1, hd.y - hd.r * 0.3, hd.r * 0.8, hd.r * 0.3); }
    else if (T < 59.9) { iGrad([[0, '#5a3a8a'], [1, '#c8a8e8']]); c7Duel({ ch: 'HUNTER' }, { ch: 'FLAMEKING' }, W * 0.5, H * 1.0, 2.8, T, 57.4, [[0, K7.HUNTER[1]], [1, K7.FLAMEKING[1]], [0, K7.HUNTER[2]]]); }   // the doctor and the witch, trading blows
    else { iFill('#141014'); iCloseUp('OLDMAN', 9, 1, IP.stand, W * 0.5 + Math.sin(T * 50) * 4, H * 0.45); }
    c7Cred(['MUSIC', 'THE DOODLE BROTHERS', 'MUSIC PRODUCERS', 'COLBY  ·  COLTEN'], W * 0.75, H * 0.08, T < 59.9 ? 1 : 0);
  }],
  // 60.39 - 62.40  the blue HALL - the demon's shadow looms in pink fire - Colby charges down it
  [60.39, 62.40, (t, u, T) => { c7Hall(T, 1);
    if (T < 61.3) { c7Colb(W * 0.5, H * 1.25, 6.5, 1, IP.spread, { tint: '#2a0a2a', still: true }); iEyes(iHead('COLBALIAS', W * 0.5, H * 1.25, 6.5, 1, IP.spread), 1, '#ff3aa8', 1, 1.6); }
    else c7Colby(lerp(W * 0.3, W * 0.5, iseg(T, 61.3, 62.4)), H * 0.92, 1.6, 1, C7P.run, {}); }],
  // 62.40 - 68.65  THE TWISTED ROOM: Colby fights through it - every slash, her scythe's eye blazing
  [62.40, 68.65, (t, u, T) => {
    c7Twist(T, Math.sin(T * 0.5) * 0.2);
    if (T < 64.9) c7Duel({ ch: 'COLBY' }, { ch: 'SEVON' }, W * 0.5, H * 1.02, 3.4, T, 62.4, [[1, [['sideGround', 0.4]]], [0, K7.REAP1]], { gap: 120 });                                      // THE GROUND STRING: cut, cut, reap, launch, chase, spike
    else if (T < 65.9) { const hd = iCloseUp('COLBY', 5.5, 1, C7P.ready, W * 0.45, H * 0.38, {}); iEyes(hd, 1, '#3aa8ff', 0.3, 0.8); }
    else { const X = tt => lerp(W * 0.15, W * 0.8, iseg(tt, 65.9, 68.65)), Y = tt => H * 0.9 - Math.sin(iseg(tt, 65.9, 68.65) * Math.PI) * 160;   // THE AIR STRING across the room
      c7Reaper(X(T), Y(T), 2.6, 1, T, 65.9, K7.REAP2, { xf: X, yf: Y, hop: 20, col: '#ff5a8a', vs: { ch: 'LANCE', air: true, gap: 100, kb: 16 } }); }   // juggling Lance across the room
    c7Cred(['OPENING THEME', '"RESONANCE"', 'PERFORMED BY', 'THE DOODLE BROTHERS'], W * 0.25, H * 0.08, iseg(T, 62.9, 63.3));
  }],
  // 68.65 - 71.24  Sevon dashes in yellow streaks - Hailie, blades out, among the masks
  [68.65, 71.24, (t, u, T) => { c7Twist(T, 0.3);
    if (T < 70.1) { iStreaks(0, 30, '#ffe040', T > 69.1 ? 0.8 : 0.3, T, 791, 500, 6); c7Duel({ ch: 'SEVON' }, { ch: 'AIDEN' }, lerp(W * 0.3, W * 0.5, iseg(T, 68.65, 69.3)), H * 0.95, 3.0, T, 68.65, [[0, K7.SEVON[1]], [1, K7.AIDEN[0]]]); }   // Sevon dashes in, blade first
    else { for (let i = 0; i < 5; i++) c7Skull(W * (0.1 + i * 0.2), H * 0.22, 50, '#e8c8c8', '#3a0a0a'); c7Duel({ ch: 'HAILIE' }, { ch: 'OLDMAN' }, W * 0.5, H * 1.0, 3.1, T, 70.1, [[0, K7.HAILIE[1]], [1, K7.OLDMAN[0]]]); } }],
  // 71.24 - 76.91  the BLUE SKY: Lance kicks, Aiden spins, eyes blaze... then INSIDE THE SCYTHE: the black room, the little red demon
  //                in his chair (Colbalias!) - Colbalias reaching out of the dark... and Colby, her soul wavelength blazing blue
  [71.24, 76.91, (t, u, T) => {
    if (T < 73.9) { c7Sky(T);
      const r = c7Duel({ ch: 'LANCE' }, { ch: 'AIDEN' }, W * 0.5, H * 0.92, 2.9, T, 71.24, [[0, K7.LANCE[0]], [1, K7.AIDEN[2]], [0, [['kiBurst', 0.75]]]]);   // Lance vs Aiden in the sky, ki burst to finish
      if (T > 73.2 && r.C.key === 'kiBurst' && r.C.ph === 'hit') iGlow(r.h.x, r.h.y, 160, '#9be7ff', 1 - r.C.hitK);
      c7Cred(['PRODUCERS', 'COLBY  ·  COLBALIAS'], W * 0.3, H * 0.1); }
    else if (T < 74.4) { iFill('#1a1010'); const hd = iCloseUp('LANCE', 10, 1, IP.stand, W * 0.5, H * 0.45); iEyes(hd, 1, '#ffd23f', 1, 1.5); }
    else if (T < 75.4) { c7Room(T); ctx.fillStyle = '#2a0a0a'; ctx.strokeStyle = '#000'; ctx.lineWidth = 6; ctx.fillRect(W * 0.38, H * 0.42, W * 0.24, H * 0.5); ctx.strokeRect(W * 0.38, H * 0.42, W * 0.24, H * 0.5); c7Imp(W * 0.5, H * 0.9, 2.6, 1, T); }   // INSIDE THE SCYTHE: Colbalias, in his chair
    else if (T < 75.9) { c7Room(T); const hd = iCloseUp('COLBALIAS', 8, -1, { ...C7P.reach, armA: [1.9, -0.1] }, W * 0.55, H * 0.4); iEyes(hd, -1, '#ff2020', 0.9, 0.7); }
    else { iFill('#061428'); iCloseUp('COLBY', 6, 1, C7P.carry, W * 0.45, H * 0.4, { glow: '#3aa8ff', blur: 30 }); c7Wave(W * 0.1, H * 0.6, W * 0.9, H * 0.55, '#5ac8ff', T, 50); c7Soul(W * 0.3, H * 0.75, 40, '#7fd8ff', T); c7Soul(W * 0.8, H * 0.3, 40, '#ff3a4a', T); c7Wave(W * 0.33, H * 0.72, W * 0.77, H * 0.33, '#ffffff', T, 26, 0.9); }
  }],
  // 76.91 - 79.50  HIS EYES - huge, red, everywhere (the director's credit)
  [76.91, 79.50, (t, u, T) => { c7EyesBG(T); iFlash('#ff2020', 0.4 * (1 - iseg(t, 0, 0.3))); c7Cred(['DIRECTOR', 'COLBY'], W * 0.5, H * 0.45); }],
  // 79.50 - 82.08  a hand reaching... caught. Colbalias grabs Colby's hand - two souls, one wavelength - and she stands ready
  [79.50, 82.08, (t, u, T) => { iGrad([[0, '#1a1238'], [1, '#5a4a8a']]);
    if (T < 80.4) { const k = iEase.out(iseg(T, 79.5, 80.2)); ctx.strokeStyle = '#e6dcc4'; ctx.lineWidth = 64; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-OX, H * 0.55); ctx.lineTo(W * 0.45, H * 0.5); ctx.stroke(); ctx.strokeStyle = '#4b4549'; ctx.beginPath(); ctx.moveTo(W + OX, H * 0.45); ctx.lineTo(W * (0.95 - 0.43 * k), H * 0.5); ctx.stroke(); if (k > 0.95) { i2Hit(W * 0.49, H * 0.5, 50, '#ff4060', iseg(T, 80.15, 80.4)); } }
    else if (T < 81.4) { c7Colby(W * 0.34, H * 1.05, 3.6, 1, C7GRAB(), { noScythe: true }); { const hc = iHand('COLBY', W * 0.34, H * 1.05, 3.6, 1, C7GRAB()), P = C7GRAB(), h0 = iHand('COLBALIAS', 0, 0, 3.6, -1, P); c7Colb(hc.x + 10 - h0.x, hc.y - h0.y, 3.6, -1, P, {}); } c7Soul(W * 0.3, H * 0.25, 30, '#7fd8ff', T); c7Soul(W * 0.7, H * 0.25, 30, '#ff3a4a', T); c7Wave(W * 0.33, H * 0.25, W * 0.67, H * 0.25, '#ffffff', T, 30); }
    else { c7Colby(W * 0.5, H * 1.0, 3.4, 1, C7P.ready, {}); iGlow(W * 0.5, H * 0.6, 200, '#ff2040', 0.3); }
  }],
  // 82.08 - 82.83  a giant crescent SLASH of blue light across the city
  [82.08, 82.83, (t, u, T) => { iGrad([[0, '#1a1238'], [1, '#3a3a6a']]); c7Town(T, 0); iFill('rgba(10,10,30,0.55)'); const k = iEase.out(iseg(T, 82.2, 82.6));   // ONE SWING cuts the city
    if (T > 82.2) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#9ad8ff'; ctx.shadowColor = '#5ac8ff'; ctx.shadowBlur = 40; ctx.lineWidth = 60 * (1 - iseg(T, 82.2, 82.83) * 0.5); ctx.beginPath(); ctx.arc(W * 0.5, H * 0.3, 520, 0.2, 0.2 + k * 2.6); ctx.stroke(); ctx.restore(); }
    c7Reaper(W * 0.45, H * 0.95, 3.0, -1, T, 81.95, [['scythe3', 0.6]], { loop: false, col: '#5ac8ff' }); }],
  // 82.83 - 84.67  his eyes again... she leaps into the blood-red sky, scythe high
  [82.83, 84.67, (t, u, T) => { if (T < 83.4) { c7EyesBG(T); return; } iGrad([[0, '#1a0a2a'], [0.6, '#c0141c'], [1, '#3a0408']]);
    const X = tt => lerp(W * 0.72, W * 0.36, iseg(tt, 83.4, 84.67)), Y = tt => H * 0.85 - Math.sin(iseg(tt, 83.4, 84.67) * Math.PI) * 240;   // the leap: a three-hit air string
    c7Reaper(X(T), Y(T), 2.6, -1, T, 83.4, [['uair', 0.38], ['fair', 0.4], ['dair', 0.5]], { xf: X, yf: Y, hop: 0, loop: false, col: '#ff6a8a' }); c7Cred(['ANIMATION PRODUCTION', 'DOODLE HOUSE'], W * 0.3, H * 0.4); }],
  // 84.67 - 86.00  the SCREAM - she brings him down: a pink-white slash tears the frame
  [84.67, 86.00, (t, u, T) => { iGrad([[0, '#5a1a6a'], [1, '#c0141c']]); const hd = iCloseUp('COLBY', 8, 1, C7P.rear, W * 0.5, H * 0.45, {}); ctx.fillStyle = '#1a0a0a'; ctx.beginPath(); ctx.ellipse(hd.x + hd.r * 0.4, hd.y + hd.r * 0.45, hd.r * 0.3, hd.r * 0.25, 0, 0, Math.PI * 2); ctx.fill(); iEyes(hd, 1, '#3aa8ff', 0.3, 0.8);
    if (t > 0.45) { const k = iseg(t, 0.45, 0.9); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#ffb8e0'; ctx.shadowColor = '#ff5ab0'; ctx.shadowBlur = 40; ctx.lineWidth = 50 * (1 - k * 0.6); ctx.beginPath(); ctx.moveTo(-OX, H * 0.1); ctx.lineTo(lerp(-OX, W + OX, iEase.out(k)), lerp(H * 0.1, H * 0.95, iEase.out(k))); ctx.stroke(); ctx.restore(); iFlash('#ffffff', 0.5 * (1 - iseg(t, 0.45, 0.6))); }
    c7Cred(['ANIMATION PRODUCTION', 'DOODLE HOUSE'], W * 0.3, H * 0.4); }],
  // 86.00 - 86.34  Hailie, startled    86.34 - 86.84  COLBALIAS - the shark grin
  [86.00, 86.34, (t, u, T) => { iGrad([[0, '#ffd8e8'], [1, '#ff8ac8']]); const hd = iCloseUp('HAILIE', 10, 1, IP.stand, W * 0.5, H * 0.45); }],
  // 86.34 - 86.84  THE GRIN, split down the middle: Colby on one side, Colbalias on the other - the same face
  [86.34, 86.84, (t, u, T) => { const jag = (side) => { ctx.beginPath(); ctx.moveTo(W / 2, -OY); for (let i = 0; i <= 12; i++) ctx.lineTo(W / 2 + (i % 2 ? 18 : -18), -OY + i * SH / 12); ctx.lineTo(side < 0 ? -OX : W + OX, H + OY); ctx.lineTo(side < 0 ? -OX : W + OX, -OY); ctx.closePath(); };
    ctx.save(); jag(-1); ctx.clip(); iGrad([[0, '#e8f4ff'], [1, '#8ac8ff']]); const a = iCloseUp('COLBY', 12, 1, C7P.stand, W * 0.5, H * 0.5, { noScythe: true }); iEyes(a, 1, '#3aa8ff', 0.5, 1.2); ctx.restore();
    ctx.save(); jag(1); ctx.clip(); iGrad([[0, '#3a0a10'], [1, '#c0141c']]); const hd = iCloseUp('COLBALIAS', 12, 1, C7P.stand, W * 0.5, H * 0.5); iEyes(hd, 1, '#ff2020', 1, 1.5);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 8; ctx.beginPath(); for (let i = 0; i < 9; i++) ctx.lineTo(hd.x + hd.r * (-0.05 + i * 0.12), hd.y + hd.r * (i % 2 ? 0.55 : 0.4)); ctx.stroke(); ctx.restore();
    ctx.strokeStyle = '#000'; ctx.lineWidth = 6; ctx.beginPath(); for (let i = 0; i <= 12; i++) ctx.lineTo(W / 2 + (i % 2 ? 18 : -18), -OY + i * SH / 12); ctx.stroke(); }],
  // 86.84 - 87.25  the TEAM with their weapons - Colby in front with HIM
  [86.84, 87.25, (t, u, T) => { iGrad([[0, '#ffffff'], [1, '#8a8a8a']]); c7Fighter('LANCE', W * 0.24, H * 1.0, 2.6, 1, T, 86.84, [['highKick', 0.4]], { loop: false }); c7Fighter('SEVON', W * 0.76, H * 1.0, 2.6, -1, T, 86.84, [['sideGround', 0.4]], { loop: false });
    c7Reaper(W * 0.5, H * 1.02, 3.2, 1, T, 86.84, [['upGround', 0.4]], { loop: false }); }],
  // 87.25 - 88.4  the end card: chains, his eye in the blade, the logo
  [87.25, 88.4, (t, u, T) => { iFill('#0a0808'); ctx.strokeStyle = '#3a3030'; ctx.lineWidth = 10; for (const k of [-1, 1]) for (let i = 0; i < 12; i++) { ctx.beginPath(); ctx.ellipse(W / 2 + k * (120 + i * 55), H * 0.35 + i * 14 * k * 0.3, 26, 14, 0.2 * k, 0, Math.PI * 2); ctx.stroke(); }
    c7Blade(W * 0.42, H * 0.2, 0.35, 340, T, { ghost: 0.8 }); iLogo(W * 0.5, H * 0.72, 1, 1, 0.5); iFlash('#000', iseg(t, 0.8, 1.15)); }],
];
const I7_SHAKE = [[25.2, 0.2, 8], [63.0, 1.6, 5], [82.2, 0.35, 16], [0.58, 0.2, 10], [1.17, 0.2, 10], [1.5, 0.9, 6], [13.7, 0.4, 14], [20.9, 0.5, 10], [33.0, 0.5, 6], [54.2, 1.2, 8], [80.15, 0.3, 10], [82.08, 0.4, 14], [85.1, 0.4, 16]];
INTROS.push({ id: 'resonance', src: I7.src, len: I7.len, scenes: I7_SCENES.map(([a, b, f]) => [a, b, (t, u, T) => { f(t, u, T); c7Ink(T); }]), shake: I7_SHAKE });   // (every shot gets the ink pass)
