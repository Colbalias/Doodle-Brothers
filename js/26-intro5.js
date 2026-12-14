// ============================================================================
// INTRO 5 - "TANK!": an homage to a jazzy space-western anime opening.
// Flat colour panels cut by black bars, black SILHOUETTES, scattered typography, white credits, horns.
// CAPTAIN HEEL (Aiden) is the lead - the bounty hunter in the suit; Hailie, Hunter and Colten are the crew.
// Song time: every shot below is in seconds of the song (intro-tank.mp3).
// ============================================================================
const I5 = { src: 'sounds/battle/intro-tank.mp3', len: 89.5 };
const K5F = '"Arial Black", Impact, "Helvetica Neue", sans-serif';
const K5C = { blue: '#2f73b8', red: '#b8161c', yellow: '#c9b51e', navy: '#2c2c8c', purple: '#8a3ccc', teal: '#1aa8a0', magenta: '#c41aa8', orange: '#f26a12', pink: '#eea4b4', cream: '#f6e8c4', grey: '#8c8c8c', green: '#2ab43e', lav: '#c8c8f4' };

// ---------------- THE KIT ----------------
// the inset FRAME most shots sit in (black all round)
const K5B = () => ({ x: W * 0.05, y: H * 0.1, w: W * 0.9, h: H * 0.8 });
function k5Clip(b) { ctx.save(); ctx.beginPath(); ctx.rect(b.x, b.y, b.w, b.h); ctx.clip(); }
// a colour panel cut into STRIPS by black bars (vertical or horizontal)
function k5Strips(b, col, n, vert = true, bar = 10) {
  ctx.fillStyle = col; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.fillStyle = '#000';
  for (let i = 1; i < n; i++) { if (vert) ctx.fillRect(b.x + b.w * i / n - bar / 2, b.y, bar, b.h); else ctx.fillRect(b.x, b.y + b.h * i / n - bar / 2, b.w, bar); }
}
// a GRID of panels, some tinted lighter
function k5Grid(b, cols, rows, col, lite, seed) {
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { ctx.fillStyle = ih(i * 7 + j, seed) < 0.4 ? lite : col; ctx.fillRect(b.x + b.w * i / cols + 4, b.y + b.h * j / rows + 4, b.w / cols - 8, b.h / rows - 8); }
}
// scattered TYPOGRAPHY: lines of small copy and the big bold title words, in ink over the panel
const K5COPY = ['Once upon a time in the year 2026...', 'the Doodle Brothers will play freely', 'without fear of risky things', 'they were gathering in a stickman city', 'breaking traditional styles', 'a new genre itself, created by the crew', 'bounty hunters, who are they?', 'then, at last, they jam.'];
function k5Type(b, T, seed, ink = '#000', a = 0.85, big = true, drift = 0) {
  k5Clip(b); ctx.globalAlpha = a; ctx.fillStyle = ink; ctx.textBaseline = 'top'; ctx.textAlign = 'left';
  for (let i = 0; i < 14; i++) { ctx.font = `bold ${14 + Math.floor(ih(i, seed) * 10)}px ${K5F}`; ctx.fillText(K5COPY[(i + seed) % K5COPY.length], b.x + ih(i, seed + 1) * b.w * 0.7 - drift * (0.5 + ih(i, seed + 2)), b.y + (i / 14) * b.h); }
  if (big) { ctx.font = `900 ${Math.floor(b.h * 0.22)}px ${K5F}`; ctx.fillText('DOODLE', b.x + b.w * 0.05 - drift, b.y + b.h * 0.42); ctx.fillText('BROTHERS', b.x + b.w * 0.42 + drift * 0.6, b.y + b.h * 0.66); }
  ctx.restore();
}
// a white CREDIT: small role over a bold name
function k5Credit(x, y, role, name, a = 1, align = 'left', type = 1) {
  ctx.save(); ctx.globalAlpha = a; ctx.textAlign = align; ctx.textBaseline = 'top'; ctx.fillStyle = '#ffffff';
  ctx.font = `bold 13px ${K5F}`; ctx.fillText(role, x, y);
  const nm = name.slice(0, Math.ceil(name.length * Math.min(1, type))); ctx.font = `900 22px ${K5F}`; ctx.fillText(nm, x, y + 16); ctx.restore();
}
// a SILHOUETTE - the fighter in solid black
const k5Sil = (ch, x, y, s, face, pz, o = {}) => iFig(ch, x, y, s, face, pz, { still: true, noScythe: true, tint: o.col || '#000', ...o });
// a REVOLVER (local: muzzle points +x), filled
function k5Gun(x, y, s, ang, col = '#000', a = 1, flip = 1) {
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s * flip, s); ctx.fillStyle = col;
  ctx.fillRect(0, -9, 92, 16); ctx.fillRect(84, -13, 8, 6);                            // barrel + front sight
  ctx.beginPath(); ctx.roundRect(-34, -16, 40, 30, 8); ctx.fill();                       // cylinder
  ctx.beginPath(); ctx.moveTo(-34, -12); ctx.lineTo(-58, -10); ctx.lineTo(-74, 46); ctx.lineTo(-48, 52); ctx.lineTo(-30, 12); ctx.fill();   // grip
  ctx.beginPath(); ctx.arc(-20, 22, 12, 0, Math.PI); ctx.lineWidth = 5; ctx.strokeStyle = col; ctx.stroke();   // trigger guard
  ctx.restore();
}
function k5Flash(x, y, s, a = 1) { ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#ffe23a'; ctx.beginPath();
  for (let i = 0; i < 12; i++) { const an = i / 12 * Math.PI * 2, r = (i % 2 ? 14 : 34) * s; ctx.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r); } ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 9 * s, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
// white SMOKE puffs (gunsmoke / impact clouds)
function k5Smoke(x, y, s, k, seed) { ctx.fillStyle = '#fff'; for (let i = 0; i < 9; i++) { const an = ih(i, seed) * Math.PI * 2, d = k * 70 * s * (0.4 + ih(i, seed + 1)); ctx.beginPath(); ctx.arc(x + Math.cos(an) * d, y + Math.sin(an) * d * 0.7, (14 + 20 * ih(i, seed + 2)) * s * (0.4 + k), 0, Math.PI * 2); ctx.fill(); } }
// a little STARFIGHTER silhouette (local: nose +x)
function k5Ship(x, y, s, ang = 0, col = '#000') {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s); ctx.fillStyle = col;
  ctx.beginPath(); ctx.moveTo(90, 0); ctx.lineTo(20, -10); ctx.lineTo(-60, -9); ctx.lineTo(-70, 0); ctx.lineTo(-60, 9); ctx.lineTo(20, 10); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-10, -8); ctx.lineTo(-40, -70); ctx.lineTo(-26, -70); ctx.lineTo(16, -8); ctx.fill(); ctx.beginPath(); ctx.moveTo(-10, 8); ctx.lineTo(-40, 70); ctx.lineTo(-26, 70); ctx.lineTo(16, 8); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-56, -6); ctx.lineTo(-74, -30); ctx.lineTo(-66, -30); ctx.lineTo(-46, -6); ctx.fill();
  ctx.fillRect(84, -2, 50, 4);                                                           // the long nose spike
  ctx.restore();
}
// a big SHIP hull sweeping past (rounded slab, panel lines)
function k5Hull(x, y, w, h, col = '#000') { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.quadraticCurveTo(x - w * 0.2, y - h, x + w * 0.4, y - h * 0.4); ctx.lineTo(x + w / 2, y); ctx.lineTo(x + w * 0.4, y + h * 0.4); ctx.quadraticCurveTo(x - w * 0.2, y + h, x - w / 2, y); ctx.fill(); }
// walk cycle
const k5Walk = (ph, base = IP.stand) => ({ ...base, legA: [0.55 * Math.sin(ph), 0.25 + 0.25 * Math.sin(ph + 1)], legB: [-0.55 * Math.sin(ph), 0.25 - 0.25 * Math.sin(ph + 1)], armA: [-0.35 * Math.sin(ph), -0.2], armB: [0.35 * Math.sin(ph), -0.2], bob: -3 * Math.abs(Math.cos(ph)) });
const K5P = {
  aim: pose({ lean: 0.02, bob: 0, armA: [1.6, 0], armB: [0.15, -0.1], legA: [0.35, 0.05], legB: [-0.3, 0.05] }),
  aim2: pose({ lean: -0.05, bob: -10, armA: [1.65, 0], armB: [1.5, -0.1], legA: [0.6, 0.5], legB: [-0.45, 0.2] }),
  hands: pose({ lean: 0.02, bob: 0, armA: [0.12, -0.15], armB: [-0.1, -0.2], legA: [0.12, 0.02], legB: [-0.1, 0.02] }),   // hands in pockets - the slouch
  crouch: pose({ lean: 0.1, bob: -40, legA: [1.5, 1.9], legB: [0.6, 1.5], armA: [1.4, -0.4], armB: [-0.4, -0.6] }),
  flip: pose({ lean: -0.4, bob: -20, legA: [1.6, 1.4], legB: [1.2, 1.8], armA: [2.6, -0.4], armB: [-2.4, 0.4] }),
  guard: pose({ lean: 0.05, bob: -10, armA: [1.3, -1.8], armB: [0.9, -1.9], legA: [0.5, 0.4], legB: [-0.4, 0.2] }),   // the fighting stance, fists up
};

// ---------------- THE SHOTS (seconds are the SONG's) ----------------
const I5_SCENES = [
  // 0 - 2.0  black... flashes of the typography collage, black and white
  [0, 2.0, (t, u, T) => {
    iFill('#000');
    if ((t > 0.58 && t < 0.92) || (t > 1.5)) { const b = { x: W * 0.14, y: H * 0.1, w: W * 0.72, h: H * 0.8 }; ctx.fillStyle = t > 1.5 ? '#ddd' : '#fff'; ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.save(); if (t > 1.5) { ctx.translate(W / 2, H / 2); ctx.rotate(-Math.PI / 2 * 0.0 + 0.05); ctx.translate(-W / 2, -H / 2); } k5Type(b, T, t > 1.5 ? 7 : 3, '#111', 1, true, t * 200); ctx.restore(); }
  }],
  // 2.0 - 6.5  thin orange lines draw themselves across the black, boxing out the frame... blue creeps in from the corner
  [2.0, 6.5, (t, u, T) => {
    iFill('#000'); ctx.strokeStyle = '#b07028'; ctx.lineWidth = 2;
    const L = [[0.45, 0.25, 0.95, 0.25], [0.55, 0.0, 0.55, 0.85], [0.3, 0.55, 0.9, 0.55], [0.2, 0.8, 0.6, 0.8], [0.62, 0.1, 0.62, 0.9], [0.5, 0.4, 1.0, 0.4], [0.1, 0.95, 0.5, 0.95]];
    L.forEach(([x0, y0, x1, y1], i) => { const k = iEase.io(iseg(t, i * 0.45, i * 0.45 + 0.9)), sh = t * 30 * (i % 2 ? 1 : -1); if (k <= 0) return; ctx.beginPath(); ctx.moveTo(W * x0 + sh, H * y0); ctx.lineTo(W * lerp(x0, x1, k) + sh, H * lerp(y0, y1, k)); ctx.stroke(); });
    const g = iseg(t, 3.4, 4.5); if (g > 0) { const b = K5B(), w = b.w * g * 0.6, h = b.h * g * 0.5; ctx.fillStyle = K5C.blue; ctx.fillRect(b.x + b.w - w, b.y + b.h - h, w, h); k5Type({ x: b.x + b.w - w, y: b.y + b.h - h, w, h }, T, 11, '#000', 0.9); }
  }],
  // 6.5 - 13.93  CAPTAIN HEEL in profile on the blue - turns, the gun comes up... BANG, and white smoke blooms
  [6.5, 13.93, (t, u, T) => {
    iFill('#000'); const b = K5B(); ctx.fillStyle = K5C.blue; ctx.fillRect(b.x, b.y + b.h * 0.12, b.w, b.h * 0.88); k5Type({ x: b.x, y: b.y + b.h * 0.12, w: b.w, h: b.h * 0.88 }, T, 13, '#000', 0.85, true, t * 6);
    k5Clip(b);
    if (t < 1.4) { const k = iEase.out(iseg(t, 0, 0.9)); k5Sil('AIDEN', b.x + b.w * 0.3 - (1 - k) * 300, H * 1.3, 4.4, 1, K5P.hands); }
    else if (t < 4.6) { const k = iEase.out(iseg(t, 1.4, 2.2)), pz = iLerpPose(K5P.hands, K5P.aim, k);
      k5Sil('AIDEN', b.x + b.w * 0.3, H * 1.3, 4.4, 1, pz); const h = iHand('AIDEN', b.x + b.w * 0.3, H * 1.3, 4.4, 1, pz); if (k > 0.5) k5Gun(h.x + 10, h.y, 1.2, 0, '#000');
      if (t > 3.2) { const f = (t - 3.2) % 0.25 < 0.08; if (f) k5Flash(h.x + 130, h.y - 3, 1.3); } }
    else { k5Sil('AIDEN', b.x + b.w * 0.24, H * 1.3, 4.4, 1, K5P.aim); const h = iHand('AIDEN', b.x + b.w * 0.24, H * 1.3, 4.4, 1, K5P.aim); k5Gun(h.x + 10, h.y, 1.2, -0.1, '#000');
      k5Smoke(h.x + 260, h.y - 20, 1.6, iEase.out(iseg(t, 4.6, 6.0)), 21); k5Smoke(b.x + b.w * 0.85, b.y + b.h * 0.6, 1.3, iEase.out(iseg(t, 5.0, 6.6)), 22); }
    ctx.restore();
    k5Credit(b.x + 14, b.y + 4, t < 3.6 ? 'PLANNED BY' : 'ORIGINAL CONCEPT', t < 3.6 ? 'DOODLE BROTHERS' : 'COLBY', 1, 'left', iseg(t, t < 3.6 ? 0.4 : 3.8, (t < 3.6 ? 0.4 : 3.8) + 0.6));
  }],
  // 13.93 - 17.4  RED strips - Heel flips through the air across the panel
  [13.93, 17.4, (t, u, T) => {
    iFill('#000'); const b = { x: W * 0.08, y: H * 0.06, w: W * 0.84, h: H * 0.78 }; k5Strips(b, K5C.red, 9, true, 12); k5Type(b, T, 17, '#000', 0.55, true, t * 20);
    k5Clip(b); const k = iseg(t, 0, 3.4), x = lerp(b.x + b.w * 0.2, b.x + b.w * 0.75, k), y = b.y + b.h * 0.9 - Math.sin(k * Math.PI) * 160;
    k5Sil('AIDEN', x, y, 2.2, 1, iLerpPose(K5P.crouch, K5P.flip, Math.sin(k * Math.PI)), { rot: k > 0.25 && k < 0.75 ? (k - 0.25) * Math.PI * 4 : 0 }); ctx.restore();
    k5Credit(b.x, b.y + b.h + 10, 'SERIES STORY EDITOR', 'HAILIE', 1, 'left', iseg(t, 0.3, 0.9));
  }],
  // 17.4 - 19.7  RED - Heel close, tall black shape against the strips, coat flaring
  [17.4, 19.7, (t, u, T) => {
    iFill('#000'); const b = { x: W * 0.1, y: H * 0.04, w: W * 0.8, h: H * 0.78 }; k5Strips(b, K5C.red, 8, true, 14);
    k5Clip(b); const hd = iCloseUp('AIDEN', 7, -1, { ...IP.stand, armA: [0.4, -0.6] }, b.x + b.w * 0.42 + u * 30, b.y + b.h * 0.28, { tint: '#000' });
    ctx.strokeStyle = '#000'; ctx.lineWidth = 26; ctx.lineCap = 'round'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(b.x + b.w * (0.55 + i * 0.08), b.y + b.h * 0.4); ctx.lineTo(b.x + b.w * (0.75 + i * 0.1) + Math.sin(T * 3 + i) * 20, b.y + b.h * (0.1 + i * 0.05)); ctx.stroke(); }   // coat-tails whipping
    ctx.restore(); k5Credit(b.x, b.y + b.h + 10, 'ORIGINAL CHARACTER DESIGN', 'COLTEN', 1, 'left', iseg(t, 0.2, 0.8));
  }],
  // 19.7 - 20.77  grey strips - the revolver, close, a green slash cutting across
  [19.7, 20.77, (t, u, T) => {
    iFill('#000'); const b = { x: W * 0.1, y: H * 0.04, w: W * 0.8, h: H * 0.78 }; k5Strips(b, '#a8a8a8', 8, true, 10);
    k5Clip(b); k5Gun(b.x + b.w * 0.45, b.y + b.h * 0.5, 3.6, -0.5 + u * 0.1, '#2a2a2a'); ctx.save(); ctx.translate(W / 2, H * 0.43); ctx.rotate(-0.55); ctx.fillStyle = '#7cf04a'; ctx.fillRect(-W, -26, W * 2 * iEase.out(iseg(t, 0.1, 0.4)), 52); ctx.restore(); ctx.restore();
    k5Credit(b.x, b.y + b.h + 10, 'ORIGINAL CHARACTER DESIGN', 'COLTEN');
  }],
  // 20.77 - 24.19  YELLOW bands - HAILIE's legs striding through, the typography sliding behind
  [20.77, 24.19, (t, u, T) => {
    iFill('#000'); const b = { x: W * 0.06, y: H * 0.1, w: W * 0.88, h: H * 0.8 }; k5Strips(b, K5C.yellow, 6, false, 10); k5Type(b, T, 23, '#000', 0.8, true, t * 30);
    k5Clip(b); k5Sil('HAILIE', b.x + b.w * (0.5 + u * 0.2), b.y + b.h * 1.0, 5.2, 1, k5Walk(t * 4.5)); ctx.restore();
    k5Credit(b.x + 6, b.y - 36, 'MECHANICAL DESIGNER', 'HUNTER', 1, 'left', iseg(t, 0.2, 0.8));
  }],
  // 24.19 - 26.03  YELLOW - Hailie close, her hair whipping in black and white
  [24.19, 26.03, (t, u, T) => {
    iFill('#000'); const b = { x: W * 0.06, y: H * 0.1, w: W * 0.88, h: H * 0.8 }; k5Strips(b, K5C.yellow, 5, false, 10);
    k5Clip(b); iCloseUp('HAILIE', 7, -1, IP.stand, b.x + b.w * 0.55, b.y + b.h * 0.45, { tint: '#000' });
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(b.x + b.w * 0.6, b.y + b.h * (0.2 + i * 0.1)); ctx.bezierCurveTo(b.x + b.w * 0.4, b.y + b.h * 0.1 + i * 30, b.x + b.w * 0.2, b.y + b.h * 0.4, b.x + b.w * (0.05 + 0.03 * Math.sin(T * 4 + i)), b.y + b.h * (0.3 + i * 0.08)); ctx.stroke(); }
    ctx.restore(); k5Credit(b.x + 6, b.y - 36, 'SET DESIGNER', 'OLD MAN');
  }],
  // 26.03 - 27.53  the CYLINDER spinning, teal and chrome, in strips
  [26.03, 27.53, (t, u, T) => {
    iFill('#000'); const b = { x: W * 0.06, y: H * 0.1, w: W * 0.88, h: H * 0.8 }; k5Strips(b, '#b0b4b8', 4, false, 10);
    k5Clip(b); const cx = b.x + b.w * 0.55, cy = b.y + b.h * 0.55, R = 230, sp = t * 6;
    ctx.fillStyle = '#d8dadc'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#333'; ctx.lineWidth = 6; ctx.stroke();
    for (let i = 0; i < 6; i++) { const an = sp + i * Math.PI / 3, x = cx + Math.cos(an) * R * 0.58, y = cy + Math.sin(an) * R * 0.58; ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(x, y, R * 0.24, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#c8a060'; ctx.beginPath(); ctx.arc(x, y, R * 0.14, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#444'; ctx.beginPath(); ctx.arc(cx, cy, R * 0.12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3ad8d0'; ctx.save(); ctx.translate(b.x + b.w * 0.2, b.y + b.h * 0.3); ctx.rotate(-0.4); ctx.fillRect(-300, -30, 600, 60); ctx.restore();
    ctx.restore(); k5Credit(b.x + 6, b.y - 36, 'SET DESIGNER', 'OLD MAN');
  }],
  // 27.53 - 29.28  RED - three revolvers firing in turn, left to right
  [27.53, 29.28, (t, u, T) => {
    iFill('#000'); const b = { x: W * 0.04, y: H * 0.08, w: W * 0.92, h: H * 0.84 }; k5Strips(b, '#a81a20', 3, false, 8);
    k5Clip(b); for (let i = 0; i < 3; i++) { const x = b.x + b.w * (0.25 + i * 0.25), y = b.y + b.h * (0.2 + i * 0.3); k5Gun(x, y, 1.6, 0.25, '#000', 0.85);
      const f = (t - i * 0.35) % 0.7; if (t > i * 0.35 && f < 0.12) k5Flash(x + 160, y + 40, 1.4); }
    ctx.fillStyle = '#000'; ctx.font = `900 54px ${K5F}`; ctx.textBaseline = 'bottom'; ctx.fillText('DOODLE BROTHERS', b.x + b.w * 0.3, b.y + b.h); ctx.restore();
  }],
  // 29.28 - 30.95  RED panels - HUNTER's hands, guns pointed straight at us
  [29.28, 30.95, (t, u, T) => {
    iFill('#000'); const b = { x: W * 0.2, y: H * 0.04, w: W * 0.6, h: H * 0.92 }; k5Strips(b, '#a81a20', 3, true, 10);
    k5Clip(b); for (let i = 0; i < 3; i++) { const x = b.x + b.w * (0.18 + i * 0.32), y = b.y + b.h * (0.35 + i * 0.12) - u * 30; ctx.fillStyle = '#1a0404';
      ctx.beginPath(); ctx.arc(x, y, 46 + i * 8, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(x, y, 20 + i * 4, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(x - 30, y + 30, 60, 180);
      if (i === 2 && t > 1.2) k5Flash(x, y, 2.2, 1 - iseg(t, 1.3, 1.6)); }
    ctx.restore();
    ctx.save(); ctx.translate(b.x + b.w + 20, b.y); ctx.rotate(Math.PI / 2); ctx.fillStyle = '#a81a20'; ctx.font = `900 46px ${K5F}`; ctx.textBaseline = 'bottom'; ctx.fillText('DOODLE BROTHERS', 0, 0); ctx.restore();
  }],
  // 30.95 - 33.03  BLUE grid - Heel fighting: a kick, then the guard
  [30.95, 33.03, (t, u, T) => {
    iFill('#000'); const b = { x: W * 0.08, y: H * 0.06, w: W * 0.84, h: H * 0.86 }; k5Grid(b, 6, 4, '#3a3ad8', '#f0f0ff', 31); k5Type(b, T, 29, '#000', 0.7, true, 0);
    k5Clip(b); const pz = t < 1.08 ? iLerpPose(K5P.guard, IP.kick, iEase.out(iseg(t, 0.2, 0.5))) : iLerpPose(IP.punch, K5P.guard, iEase.out(iseg(t, 1.6, 2.0)));
    k5Sil('AIDEN', b.x + b.w * 0.55, b.y + b.h * 1.05, 4.0, t < 1.08 ? 1 : -1, pz); ctx.restore();
  }],
  // 33.03 - 34.95  quick cuts - the crew in silhouette on tilted colour panels: Colten fires (red), Hailie kicks (green), Hunter swings (yellow)
  [33.03, 34.95, (t, u, T) => {
    iFill('#000');
    const panel = (col, line, ang) => { ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(ang); ctx.fillStyle = col; ctx.fillRect(-W * 0.42, -H * 0.36, W * 0.84, H * 0.72); ctx.strokeStyle = line; ctx.lineWidth = 16; for (let i = 0; i < 3; i++) ctx.strokeRect(-W * 0.3 + i * 110, -H * 0.24 + i * 36, 220, 170); ctx.restore(); };
    const clipP = ang => { ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(ang); ctx.beginPath(); ctx.rect(-W * 0.42, -H * 0.36, W * 0.84, H * 0.72); ctx.restore(); ctx.save(); ctx.clip(); };
    if (t < 0.75) { const ang = 0.18; panel('#d01a10', '#8a0a06', ang); clipP(ang);
      const pz = K5P.aim2; k5Sil('COLTEN', W * 0.42, H * 0.95, 3.2, 1, pz); const h = iHand('COLTEN', W * 0.42, H * 0.95, 3.2, 1, pz); k5Gun(h.x + 8, h.y, 1.0, 0, '#000'); if (t % 0.25 < 0.08) k5Flash(h.x + 118, h.y - 2, 1.1); ctx.restore(); }
    else if (t < 1.2) { const ang = -0.2; panel(K5C.green, '#127a22', ang); clipP(ang);
      k5Sil('HAILIE', W * 0.48, H * 0.95, 3.2, 1, iLerpPose(K5P.guard, IP.kick, iEase.out(iseg(t, 0.75, 0.9)))); ctx.restore(); }
    else { const ang = 0.3; panel('#f2d21a', '#9a8410', ang); clipP(ang);
      const hp = iLerpPose(IP.windup, IP.punch, iEase.out(iseg(t, 1.25, 1.45))); k5Sil('HUNTER', W * 0.45, H * 0.95, 3.2, 1, hp); if (t > 1.42) { const h = iHand('HUNTER', W * 0.45, H * 0.95, 3.2, 1, hp); i2Hit(h.x + 20, h.y, 50, '#ffffff', 1 - iseg(t, 1.42, 1.7)); } ctx.restore(); }
  }],
  // 34.95 - 40.37  NAVY - a white wedge, a hull wheels past... then the little fighter crosses the panel and streaks off
  [34.95, 40.37, (t, u, T) => {
    iFill('#000'); const b = { x: W * 0.06, y: H * 0.08, w: W * 0.88, h: H * 0.84 }; ctx.fillStyle = K5C.navy; ctx.fillRect(b.x, b.y, b.w, b.h);
    k5Clip(b);
    if (t < 0.67) { k5Type(b, T, 37, '#000', 0.6); ctx.fillStyle = K5C.lav; ctx.beginPath(); ctx.moveTo(b.x, b.y + b.h * 0.35); ctx.lineTo(b.x + b.w * (0.4 + t), b.y + b.h * 0.15); ctx.lineTo(b.x + b.w * (0.4 + t), b.y + b.h * 0.3); ctx.lineTo(b.x, b.y + b.h * 0.45); ctx.fill(); }
    else if (t < 1.4) { ctx.fillStyle = K5C.lav; const cx = b.x + b.w * (0.5 - (t - 0.67) * 0.3), cy = b.y + b.h * 0.5; ctx.beginPath(); ctx.arc(cx, cy, 200, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = K5C.navy; ctx.beginPath(); ctx.arc(cx, cy, 120, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = K5C.lav; ctx.lineWidth = 16; ctx.beginPath(); ctx.arc(cx, cy, 70, 0, Math.PI * 2); ctx.stroke(); ctx.fillStyle = K5C.lav; ctx.fillRect(cx - 600, cy - 30, 400, 60); ctx.fillRect(cx + 200, cy - 20, 400, 40); }
    else { const k = iseg(t, 1.4, 4.6), x = lerp(b.x + b.w * 0.25, b.x + b.w * 0.6, iEase.out(Math.min(1, k * 1.4))) - (k > 0.8 ? (k - 0.8) * 4000 : 0), s = lerp(1.6, 0.5, Math.min(1, k * 1.6));
      if (k > 0.8) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, b.y + b.h * 0.45); ctx.lineTo(b.x + b.w, b.y + b.h * 0.45); ctx.stroke(); }
      k5Ship(x, b.y + b.h * 0.45, s, Math.PI, '#fff');
      k5Credit(b.x + b.w * 0.55, b.y + b.h * 0.14, 'ART DIRECTOR', 'HUNTER', 1, 'left', iseg(t, 1.6, 2.2)); k5Credit(b.x + b.w * 0.55, b.y + b.h * 0.72, 'COLOR COORDINATOR', 'HAILIE', 1, 'left', iseg(t, 1.8, 2.4)); }
    ctx.restore();
  }],
  // 40.37 - 44.54  YELLOW + NAVY bands - ships slide past each other; a giant hull sweeps across and blacks out the frame
  [40.37, 44.54, (t, u, T) => {
    iFill('#000'); const b = { x: W * 0.06, y: H * 0.08, w: W * 0.88, h: H * 0.84 }; ctx.fillStyle = K5C.navy; ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = '#a89a10'; ctx.fillRect(b.x, b.y + b.h * 0.04, b.w, b.h * 0.3); ctx.fillRect(b.x, b.y + b.h * 0.66, b.w, b.h * 0.3);
    k5Clip(b); k5Ship(b.x + b.w * (1.1 - t * 0.25), b.y + b.h * 0.19, 1.0, Math.PI); k5Ship(b.x + b.w * (-0.2 + t * 0.2), b.y + b.h * 0.81, 1.1, 0);
    if (t > 2.2) k5Ship(b.x + b.w * (1.4 - (t - 2.2) * 0.4), b.y + b.h * 0.5, 1.4, Math.PI, K5C.lav);
    if (t > 3.5) k5Hull(b.x + b.w * (1.6 - (t - 3.5) * 1.4), b.y + b.h * 0.55, b.w * 1.2, b.h * 0.6);
    ctx.restore();
    k5Credit(b.x + 30, b.y + b.h * 0.4, 'DIRECTOR OF PHOTOGRAPHY', 'COLBY', 1, 'left', iseg(t, 0.3, 0.9)); k5Credit(b.x + 30, b.y + b.h * 0.5 + 6, 'SOUND DIRECTOR', 'COLTEN', 1, 'left', iseg(t, 0.5, 1.1));
  }],
  // 44.54 - 45.8  PINK grid - Heel leaps straight through the title
  [44.54, 45.8, (t, u, T) => {
    iFill('#000'); const b = { x: W * 0.08, y: H * 0.06, w: W * 0.84, h: H * 0.86 }; k5Grid(b, 6, 4, '#e8687a', '#ffe8ec', 44); k5Type(b, T, 45, '#000', 0.85);
    k5Clip(b); k5Sil('AIDEN', lerp(b.x + b.w * 0.2, b.x + b.w * 0.8, u), b.y + b.h * 0.7 - Math.sin(u * Math.PI) * 120, 3.4, 1, IP.leap); ctx.restore();
  }],
  // 45.8 - 47.96  CREAM grid - a red blur of a fight: brush-stroke slashes
  [45.8, 47.96, (t, u, T) => {
    iFill('#000'); const b = { x: W * 0.08, y: H * 0.06, w: W * 0.84, h: H * 0.86 }; k5Grid(b, 7, 5, K5C.cream, '#fff4dc', 46); k5Type(b, T, 47, '#000', 0.6, false);
    k5Clip(b); for (let i = 0; i < 6; i++) { const ph = (t * 1.6 + i * 0.37) % 1; iSlash(b.x + b.w * (0.2 + 0.12 * i), b.y + b.h * (0.3 + 0.1 * (i % 3)), 120 + i * 20, -2 + i, -0.6 + i, '#d01818', 0.85 * (1 - ph)); }
    k5Sil('AIDEN', b.x + b.w * 0.42, b.y + b.h * 0.98, 2.8, 1, IP.punch, { col: '#a01010' }); k5Sil('HUNTER', b.x + b.w * 0.62, b.y + b.h * 0.98, 2.8, -1, IP.hurt, { col: '#a01010' }); ctx.restore();
  }],
  // 47.96 - 49.68  NAVY strips with rippling water - HUNTER in profile, a cigarette's smoke curling
  [47.96, 49.68, (t, u, T) => {
    iFill('#000'); const b = { x: W * 0.1, y: H * 0.04, w: W * 0.8, h: H * 0.86 }; k5Strips(b, '#3434a0', 8, true, 10);
    k5Clip(b); ctx.fillStyle = '#fff'; for (let i = 0; i < 9; i++) { const y = b.y + b.h * (0.1 + i * 0.1), x = b.x + ((ih(i, 48) * b.w + t * 60) % b.w); ctx.beginPath(); ctx.ellipse(x, y, 70, 5, 0, 0, Math.PI * 2); ctx.fill(); }
    iCloseUp('HUNTER', 7.5, -1, IP.stand, b.x + b.w * 0.65, b.y + b.h * 0.35, { tint: '#000' });
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 3; ctx.beginPath(); for (let k = 0; k < 40; k++) ctx.lineTo(b.x + b.w * 0.42 + Math.sin(k * 0.4 + T * 2) * 14, b.y + b.h * 0.5 - k * 8); ctx.stroke();
    ctx.restore(); k5Credit(b.x, b.y + b.h + 6, 'MUSIC COMPOSED BY', 'THE DOODLE BROTHERS', 1, 'left', iseg(t, 0.8, 1.4));
  }],
  // 49.68 - 51.5  NAVY - a boot swings through, then COLTEN's gun, chrome and yellow, in strips
  [49.68, 51.5, (t, u, T) => {
    iFill('#000'); const b = { x: W * 0.1, y: H * 0.04, w: W * 0.8, h: H * 0.86 }; k5Strips(b, t < 0.9 ? '#3434a0' : '#9a9a9a', 8, true, 10);
    k5Clip(b);
    if (t < 0.9) { k5Type(b, T, 49, '#000', 0.6); k5Sil('AIDEN', b.x + b.w * 0.4, b.y + b.h * 1.4, 4.6, 1, iLerpPose(K5P.guard, IP.kick, iEase.out(iseg(t, 0, 0.4)))); }
    else { ctx.save(); ctx.translate(b.x + b.w * 0.45, b.y + b.h * 0.55); ctx.rotate(-0.5); ctx.fillStyle = '#f2e21a'; ctx.fillRect(-60, -160, 420, 220); ctx.fillStyle = '#e8e8e8'; ctx.fillRect(-420, -60, 420, 120); ctx.fillStyle = '#333'; for (let i = 0; i < 6; i++) ctx.fillRect(-400 + i * 64, -50, 30, 100); ctx.restore(); }
    ctx.restore(); k5Credit(b.x, b.y + b.h + 6, 'MUSIC COMPOSED BY', 'THE DOODLE BROTHERS');
  }],
  // 51.5 - 58.22  PURPLE - Heel stands tall, hands in pockets, the slouch... credits roll in on the black
  [51.5, 58.22, (t, u, T) => {
    iFill('#000'); const b = { x: W * 0.64, y: H * 0.04, w: W * 0.28, h: H * 0.92 }; ctx.fillStyle = K5C.purple; ctx.fillRect(b.x, b.y, b.w, b.h);
    k5Clip(b); const k = iEase.out(iseg(t, 0, 1.2)); k5Sil('AIDEN', b.x + b.w * 0.5, b.y + b.h * 1.05 + (1 - k) * 200, 3.4, -1, { ...K5P.hands, lean: -0.05 + 0.03 * Math.sin(T) }); ctx.restore();
    k5Credit(W * 0.12, H * 0.2, 'MUSIC PRODUCER', 'COLBY', 1, 'left', iseg(t, 0.5, 1.1)); k5Credit(W * 0.12, H * 0.38, 'MUSIC DIRECTORS', 'HUNTER  &  HAILIE', 1, 'left', iseg(t, 0.8, 1.6)); k5Credit(W * 0.12, H * 0.56, 'PRODUCED BY', 'DOODLE ENTERTAINMENT', 1, 'left', iseg(t, 1.1, 2.0));
  }],
  // 58.22 - 61.64  RED - Heel's long legs walking out of frame; the theme song credit
  [58.22, 61.64, (t, u, T) => {
    iFill('#000'); const b = { x: W * 0.06, y: H * 0.04, w: W * 0.44, h: H * 0.92 }; ctx.fillStyle = '#d8261a'; ctx.fillRect(b.x, b.y, b.w, b.h);
    k5Clip(b); k5Sil('AIDEN', b.x + b.w * (0.3 + u * 0.4), b.y + b.h * 1.0, 6.5, 1, k5Walk(t * 3.6, K5P.hands)); ctx.restore();
    k5Credit(W * 0.56, H * 0.24, 'OPENING THEME SONG', '"TANK!"', 1, 'left', iseg(t, 0.3, 0.8)); k5Credit(W * 0.56, H * 0.38, 'PERFORMED BY', 'THE DOODLE BROTHERS', 1, 'left', iseg(t, 0.6, 1.3));
  }],
  // 61.64 - 63.56  YELLOW tilted squares - HUNTER fires, arm out straight
  [61.64, 63.56, (t, u, T) => {
    iFill('#c9b51e'); ctx.save(); ctx.translate(W * 0.4, H * 0.6); ctx.rotate(-0.35); ctx.strokeStyle = '#7a6a10'; ctx.lineWidth = 18; for (let i = 0; i < 4; i++) ctx.strokeRect(-200 + i * 120, -160 + i * 40, 260, 220); ctx.restore();
    const pz = K5P.aim; k5Sil('HUNTER', W * 0.62, H * 1.25, 4.6, -1, pz); const h = iHand('HUNTER', W * 0.62, H * 1.25, 4.6, -1, pz); k5Gun(h.x - 58, h.y + 14, 1.3, 0, '#000', 1, -1);
    if (t % 0.4 < 0.1) k5Flash(h.x - 200, h.y + 11, 1.4);
  }],
  // 63.56 - 67.07  RED tilted squares - HAILIE: standing, a toss of the hair, then on the run
  [63.56, 67.07, (t, u, T) => {
    iFill('#c8281c'); ctx.save(); ctx.translate(W * 0.5, H * 0.5); ctx.rotate(-0.3); ctx.strokeStyle = '#8a1208'; ctx.lineWidth = 20; for (let i = 0; i < 4; i++) ctx.strokeRect(-260 + i * 130, -200 + i * 50, 280, 240); ctx.restore();
    if (t < 1.6) k5Sil('HAILIE', W * 0.55, H * 1.05, 3.6, -1, { ...IP.stand, lean: -0.08, armA: [0.6, -1.8], armB: [-0.3, -0.2] });
    else k5Sil('HAILIE', W * (0.3 + (t - 1.6) * 0.25), H * 1.02, 3.8, 1, k5Walk(t * 7, { ...IP.stand, lean: 0.25 }));
  }],
  // 67.07 - 68.57  TEAL squares - COLTEN's boots, sprinting
  [67.07, 68.57, (t, u, T) => {
    iFill('#1aa8a0'); ctx.save(); ctx.translate(W * 0.3, H * 0.5); ctx.rotate(-0.4); ctx.strokeStyle = '#0a6a64'; ctx.lineWidth = 20; for (let i = 0; i < 4; i++) ctx.strokeRect(-200 + i * 110, -160 + i * 40, 240, 220); ctx.restore();
    k5Sil('COLTEN', W * 0.5, H * 0.98, 7, 1, k5Walk(t * 9, { ...IP.stand, lean: 0.3 }));
  }],
  // 68.57 - 69.8  MAGENTA squares - Colten's hands, then him close, goggles glinting
  [68.57, 69.8, (t, u, T) => {
    iFill('#c41aa8'); ctx.save(); ctx.translate(W * 0.5, H * 0.5); ctx.rotate(-0.35); ctx.fillStyle = '#f0a0e0'; for (let i = 0; i < 3; i++) ctx.fillRect(-200 + i * 140, -120 + i * 50, 200, 160); ctx.restore();
    const hd = iCloseUp('COLTEN', 7, 1, { ...IP.stand, armA: [2.4, -1.4], armB: [2.2, -1.2] }, W * 0.5, H * 0.5, { tint: '#000' });
    ctx.fillStyle = '#f0f0f0'; for (const f of [-0.35, 0.35]) { ctx.beginPath(); ctx.arc(hd.x + f * hd.r * 2 + hd.r * 0.3, hd.y - hd.r * 0.1, hd.r * 0.35, 0, Math.PI * 2); ctx.fill(); }
  }],
  // 69.8 - 71.91  TEAL strips - "DOODLE" stamped in, the fighter loops through and away
  [69.8, 71.91, (t, u, T) => {
    iFill('#000'); const b = { x: W * 0.08, y: H * 0.08, w: W * 0.84, h: H * 0.84 }; k5Strips(b, '#1ab0a8', 4, true, 12);
    k5Clip(b); if (t < 1.2) k5Type(b, T, 69, '#0a4a46', 0.9, true, t * 40);
    ctx.fillStyle = '#000'; ctx.font = `900 ${Math.floor(b.h * 0.2)}px ${K5F}`; ctx.textBaseline = 'top'; if (t > 0.6 && t < 1.6) ctx.fillText('"DOODLE', b.x + b.w * 0.12, b.y + b.h * 0.1);
    k5Ship(b.x + b.w * lerp(0.2, 0.85, u), b.y + b.h * (0.65 - 0.4 * u), lerp(1.4, 0.4, u), -0.4); ctx.restore();
  }],
  // 71.91 - 75.33  ORANGE panels - machinery in close-up... then silhouettes of the crew leaping out
  [71.91, 75.33, (t, u, T) => {
    iFill('#000'); const b = { x: W * 0.08, y: H * 0.2, w: W * 0.84, h: H * 0.66 }; ctx.fillStyle = '#f26a12'; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.fillStyle = '#000'; ctx.fillRect(b.x + b.w * 0.5 - 6, b.y, 12, b.h); ctx.save(); ctx.translate(b.x + b.w / 2, b.y + b.h / 2); ctx.rotate(-0.08); ctx.fillRect(-b.w, -5, b.w * 2, 10); ctx.restore();
    k5Clip(b);
    if (t < 1.6) { ctx.fillStyle = 'rgba(80,30,0,0.6)'; ctx.beginPath(); ctx.arc(b.x + b.w * 0.25, b.y + b.h * 0.5, 160, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(b.x + b.w * 0.55, b.y + b.h * 0.3, b.w * 0.4, 30); ctx.fillRect(b.x + b.w * 0.6, b.y + b.h * 0.6, b.w * 0.3, 20); }
    else { const k = iEase.out(iseg(t, 1.6, 2.6)); k5Sil('AIDEN', b.x + b.w * 0.25, b.y + b.h * (1.1 - 0.4 * k), 1.9, 1, IP.leap); k5Sil('HAILIE', b.x + b.w * 0.7, b.y + b.h * (1.15 - 0.45 * k), 1.8, -1, IP.flyUp); k5Sil('HUNTER', b.x + b.w * 0.42, b.y + b.h * (1.2 - 0.3 * k), 1.9, 1, K5P.aim2); }
    ctx.restore(); k5Credit(b.x, b.y - 52, 'PRODUCERS', 'COLBY  &  CAPTAIN HEEL', 1, 'left', iseg(t, 0.2, 1.0));
  }],
  // 75.33 - 78.83  BLUE rings around a yellow eye - "DIRECTED BY"
  [75.33, 78.83, (t, u, T) => {
    iFill('#000'); const b = { x: W * 0.08, y: H * 0.18, w: W * 0.84, h: H * 0.78 }; ctx.fillStyle = '#fff'; ctx.fillRect(b.x, H * 0.04, b.w, H * 0.12); ctx.fillStyle = '#262690'; ctx.fillRect(b.x, b.y, b.w, b.h);
    k5Clip(b); const cx = b.x + b.w * 0.5, cy = b.y + b.h * 0.55, GL = '△▽◇○☉✶⊕⊗⌖◬';
    // turning rings, each carved with ticks and glyphs, counter-rotating
    for (let i = 0; i < 6; i++) { const R = 130 + i * 62, rot = T * (i % 2 ? 0.35 : -0.25) + i;
      ctx.strokeStyle = i % 2 ? '#14145a' : '#4a4ad8'; ctx.lineWidth = 26; ctx.beginPath(); ctx.arc(cx, cy, R, rot, rot + Math.PI * 1.6); ctx.stroke();
      ctx.strokeStyle = '#b8b8ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, R - 15, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#d8d020'; ctx.lineWidth = 2; for (let q = 0; q < 36; q++) { const an = rot + q * Math.PI / 18; ctx.beginPath(); ctx.moveTo(cx + Math.cos(an) * (R + 15), cy + Math.sin(an) * (R + 15)); ctx.lineTo(cx + Math.cos(an) * (R + (q % 3 ? 20 : 30)), cy + Math.sin(an) * (R + (q % 3 ? 20 : 30))); ctx.stroke(); }
      ctx.fillStyle = '#e8e070'; ctx.font = `bold 18px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; for (let q = 0; q < 8; q++) { const an = rot + q * Math.PI / 4 + 0.2; ctx.fillText(GL[(q + i * 3) % GL.length], cx + Math.cos(an) * R, cy + Math.sin(an) * R); } }
    // a triangle of light framing it
    ctx.strokeStyle = '#d8d020'; ctx.lineWidth = 4; ctx.beginPath(); for (let q = 0; q < 3; q++) { const an = -Math.PI / 2 + q * Math.PI * 2 / 3 + T * 0.1; ctx.lineTo(cx + Math.cos(an) * 128, cy + Math.sin(an) * 128); } ctx.closePath(); ctx.stroke();
    // the EYE: almond lids, a gold iris, a slit pupil that narrows, rays behind
    iGlow(cx, cy, 160, '#f0e060', 0.35, false);
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, 82, 0, Math.PI * 2); ctx.fillStyle = '#f4f0d8'; ctx.fill(); ctx.clip();
    const g = ctx.createRadialGradient(cx, cy, 6, cx, cy, 48); g.addColorStop(0, '#fff6a0'); g.addColorStop(0.6, '#d8b820'); g.addColorStop(1, '#5a4a08'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx + Math.sin(T * 1.5) * 10, cy, 56, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(cx + Math.sin(T * 1.5) * 10, cy, 7 + 6 * Math.abs(Math.sin(T * 0.8)), 46, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.strokeStyle = '#000'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(cx, cy, 84, 0, Math.PI * 2); ctx.stroke();
    ctx.restore(); ctx.textAlign = 'left';
    ctx.fillStyle = '#000'; ctx.font = `bold 13px ${K5F}`; ctx.textBaseline = 'top'; ctx.fillText('DIRECTED BY', b.x + 14, H * 0.05); ctx.font = `900 24px ${K5F}`; ctx.fillText('COLBY'.slice(0, Math.ceil(5 * iseg(t, 0.2, 0.8))), b.x + 14, H * 0.08);
  }],
  // 78.83 - 82.83  the CREW in four grey frames over a red bar... and they drop to silhouettes
  [78.83, 82.83, (t, u, T) => {
    iFill('#000'); const sil = t > 2.8, cells = [['AIDEN', 0.32, 0.12], ['HUNTER', 0.52, 0.12], ['HAILIE', 0.32, 0.6], ['COLTEN', 0.52, 0.6]];
    cells.forEach(([ch, x, y], i) => { const b = { x: W * x, y: H * y, w: W * 0.18, h: H * 0.28 }; ctx.fillStyle = sil ? '#000' : '#9a9a9a'; ctx.fillRect(b.x, b.y, b.w, b.h);
      k5Clip(b); iCloseUp(ch, 3.6, i % 2 ? -1 : 1, i === 0 ? K5P.hands : i === 1 ? K5P.aim : IP.stand, b.x + b.w * 0.5, b.y + b.h * 0.4, { tint: sil ? '#3a3a3a' : '#202020' }); ctx.restore(); });
    ctx.fillStyle = '#d0141a'; ctx.fillRect(W * 0.22, H * 0.44, W * 0.56, H * 0.1); ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.font = `bold 13px ${K5F}`; const w1 = ctx.measureText('A PRODUCTION OF').width; ctx.font = `900 22px ${K5F}`; const w2 = ctx.measureText('THE DOODLE BROTHERS').width, x0 = W / 2 - (w1 + 18 + w2) / 2;
    ctx.font = `bold 13px ${K5F}`; ctx.fillText('A PRODUCTION OF', x0, H * 0.49); ctx.font = `900 22px ${K5F}`; ctx.fillText('THE DOODLE BROTHERS', x0 + w1 + 18, H * 0.49);
  }],
  // 82.83 - 88.17  THE TITLE, white on black
  [82.83, 88.17, (t, u, T) => {
    iFill('#000'); const k = iEase.out(iseg(t, 0, 0.3)); iLogo(W / 2, H * 0.48, 1, k, 1.25 - 0.05 * k);
    ctx.fillStyle = '#fff'; ctx.globalAlpha = k; ctx.font = `900 30px ${K5F}`; ctx.textAlign = 'center'; ctx.fillText('SESSION #1  ·  LET\'S JAM', W / 2, H * 0.8); ctx.globalAlpha = 1; ctx.textAlign = 'left';
  }],
  // 88.17 - 89.5  the copyright line
  [88.17, 89.5, (t, u, T) => { iFill('#000'); ctx.fillStyle = '#fff'; ctx.font = `bold 20px ${K5F}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('© 2026 THE DOODLE BROTHERS', W / 2, H * 0.6); ctx.textAlign = 'left'; }],
];
const I5_SHAKE = [[9.7, 0.2, 6], [11.1, 0.4, 10], [28.0, 0.3, 6], [30.6, 0.3, 8], [31.2, 0.3, 8], [44.2, 0.4, 10]];
INTROS.push({ id: 'tank', src: I5.src, len: I5.len, scenes: I5_SCENES, shake: I5_SHAKE });
