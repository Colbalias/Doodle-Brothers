// ============================================================================
// INTRO 10 - "DEPARTURE!": our homage to the hunter anime's ant-arc opening (sounds/battle/intro-departure.mp3), cut shot
// for shot on the song. COLBALIAS is the ANT KING - and every ant is one of his clones. LANCE and
// COLTEN are the two kids; COLBY (scythe in hand) is their mentor in the scythe parts; the OLD MAN prays
// before the king; the rest of the cast are the hunters (COLBY idling with his scythe slung on his back).
//    0.0  the dark water -> the MOON -> the ANT KING rises in front of it   30.2  Lance and Colten on pink: the beetle, the fishing line
//    5.5  under the water: the light, a hand reaching up -> Lance floats    35.4  the scythe flashes -> Colby on pink
//    14.9 the planet -> through the clouds -> DOODLE BROTHERS (ice, then gold)   39.3 the hunters walk / 41.5 the fire / the ANT SWARM
//    24.3 COLBY with his scythe, the boys running along the horizon    45.5 Colten's face in flashing colour / Lance / the hunters in the sky
//    55.1 the clones on red / 60.5 the OLD MAN prays -> the giant golden eyes -> the blast
//    63.1 the guards in the golden sky -> the peak -> THE KING -> Lance and Colby, under the king's eyes
// ============================================================================
const R11 = { src: 'sounds/battle/intro-departure.mp3', len: 79.6 };
const R11C = { ant: '#c8401a', gold: '#ffd23f', eye: '#ff2030', king: '#b0001a' };
const R11CA = 'COLBALIAS', R11L = 'LANCE', R11H = 'COLTEN';   // (the two kids: LANCE and COLTEN)

// ---------------- THE KIT ----------------
// an ANT (a Colbalias clone): full figure, eyes glowing
function r11Ant(x, y, s, face, pz, T, o = {}) {
  r11Skin(o.skin, () => iFig(R11CA, x, y, s, face, pz, { glow: o.glow ?? R11C.eye, blur: o.blur ?? 12, ...o }));
}
// COLTEN as one of the kids: bare-handed (no power fist - noScythe - and, for the length of the draw, no bolter)
function r11Bare(fn) { const C = CHARACTERS[R11H], L = C.look; C.look = { ...L, bolter: false }; try { return fn(); } finally { C.look = L; } }
// the three ROYAL GUARDS each wear one of his skins, so the KING (his own look) stands out: draw fn() dressed in skin n
const R11_GUARD = [2, 1, 5];   // ALL WHITE (the leaper), BLACK (the glider), DARK ALL WHITE (the one who stands his ground)
function r11Skin(n, fn) {
  if (!n || typeof R10_ALT === 'undefined') return fn();
  const on = R10_ALT.on, was = R10_ALT[R11CA]; R10_ALT.on = true; R10_ALT[R11CA] = n;
  try { return fn(); } finally { R10_ALT.on = on; if (was === undefined) delete R10_ALT[R11CA]; else R10_ALT[R11CA] = was; }
}
// the KING's close-up: Colbalias, eyes
function r11King(T, o = {}) {
  const hd = r11Skin(o.skin, () => r9Close(R11CA, T, { s: o.s || 8, hx: o.hx ?? W / 2, hy: o.hy ?? H * 0.48, face: o.face || 1, pz: o.pz || IP.stand, glow: o.glow, tint: o.tint }));
  if (o.eyes !== false) iEyes(hd, o.face || 1, o.eyeCol || R11C.eye, 1, 1.4);
  return hd;
}
// dark WATER at night, rippling
function r11Water(T, cols = ['#0a1a3a', '#2a4a8a', '#8ab0e8']) {
  iGrad([[0, cols[0]], [1, cols[1]]]);
  ctx.save(); ctx.strokeStyle = cols[2]; ctx.lineCap = 'round';
  for (let i = 0; i < 46; i++) { const y = (i / 46) * H, w = 40 + ih(i, 1301) * 160, x = ((ih(i, 1302) * SW + T * (20 + ih(i, 1303) * 30)) % SW) - OX;
    ctx.globalAlpha = 0.25 + 0.35 * ih(i, 1304); ctx.lineWidth = 3 + ih(i, 1305) * 5; ctx.beginPath(); ctx.ellipse(x, y, w, 6 + ih(i, 1306) * 6, 0, 0, Math.PI); ctx.stroke(); }
  ctx.restore();
}
// UNDERWATER: light shafts from above, bubbles rising
function r11Under(T, a = 1) {
  iGrad([[0, '#2a2a4a'], [1, '#08081a']]);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 9; i++) { const x = W * (0.1 + i * 0.1) + Math.sin(T * 0.5 + i) * 30; ctx.globalAlpha = 0.07 * a; ctx.fillStyle = '#c8d0ff'; ctx.beginPath(); ctx.moveTo(x - 20, -OY); ctx.lineTo(x + 20, -OY); ctx.lineTo(x + 140 + i * 6, H + OY); ctx.lineTo(x - 60, H + OY); ctx.fill(); }
  iGlow(W / 2, -20, 260, '#ffffff', 0.7 * a);
  ctx.restore();
  ctx.save(); ctx.strokeStyle = 'rgba(200,210,255,0.6)'; ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) { const ph = (T * 0.25 + ih(i, 1311)) % 1, x = W * ih(i, 1312) + Math.sin(T * 2 + i) * 10, y = H * (1.1 - ph * 1.3), r = 3 + ih(i, 1313) * 10; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke(); }
  ctx.restore();
}
// the PLANET from space: a curve of ocean and swirling cloud (z = how far in we've pushed)
function r11Planet(T, z = 1, cy = H * 1.9, R = 1500) {
  iFill('#02040a'); for (let i = 0; i < 80; i++) { ctx.fillStyle = `rgba(255,255,255,${0.3 + 0.5 * ih(i, 1321)})`; ctx.fillRect(ih(i, 1322) * W, ih(i, 1323) * H * 0.6, 2, 2); }
  ctx.save(); ctx.translate(W / 2, cy); ctx.scale(z, z);
  iGlow(0, 0, R * 1.08, '#4a8aff', 0.5, false);
  ctx.fillStyle = '#1a4a9a'; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 40; i++) { const a = -Math.PI / 2 + (ih(i, 1324) - 0.5) * 1.4 + T * 0.01, rr = R * (0.55 + ih(i, 1325) * 0.43); ctx.beginPath(); ctx.ellipse(Math.cos(a) * rr, Math.sin(a) * rr, 60 + ih(i, 1326) * 120, 18 + ih(i, 1327) * 20, a + Math.PI / 2, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
// sparkly BOKEH (the title's background)
function r11Bokeh(T, cols = ['#ff4ad8', '#4ad8ff', '#ffd84a', '#8a4aff']) {
  iGrad([[0, '#14082a'], [1, '#3a1a6a']]); iSpeedLines(W / 2, H / 2, 40, '#8a6aff', 0.25, 160, T, 1331);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 40; i++) { const ph = (T * 0.15 + ih(i, 1332)) % 1, a = ih(i, 1333) * Math.PI * 2, d = 80 + ph * 900; iGlow(W / 2 + Math.cos(a) * d, H / 2 + Math.sin(a) * d * 0.6, 20 + ph * 50, cols[i % cols.length], 0.4 * (1 - ph)); }
  ctx.restore();
}
// a PINK pop-art panel (halftone dots, hearts)
function r11Pink(T) {
  iGrad([[0, '#ff6ac8'], [1, '#d83aa8']]);
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; for (let y = 0; y < H; y += 22) for (let x = (y / 22) % 2 ? 11 : 0; x < W; x += 22) { ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill(); }
}
// a bright BLUE SKY with big clouds
function r11Sky(T, pan = 0) {
  iGrad([[0, '#0a3ae8'], [0.6, '#3a8aff'], [1, '#a8d8ff']]);
  ctx.fillStyle = '#ffffff'; for (let i = 0; i < 8; i++) { const x = ((i * 260 - pan) % 2080 + 2080) % 2080 - 300, y = H * (0.55 + ih(i, 1341) * 0.4); for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(x + k * 60, y - Math.sin(k) * 40, 70 + ih(i * 4 + k, 1342) * 40, 0, Math.PI * 2); ctx.fill(); } }
}
// the GOLDEN sky of the royal guard
function r11Gold(T, pan = 0) {
  iGrad([[0, '#ffd23f'], [0.6, '#e8a020'], [1, '#a85a10']]);
  ctx.fillStyle = 'rgba(255,240,180,0.4)'; for (let i = 0; i < 10; i++) { const x = ((i * 220 - pan) % 2200 + 2200) % 2200 - 300; ctx.beginPath(); ctx.ellipse(x, H * (0.3 + ih(i, 1351) * 0.5), 260, 40, 0, 0, Math.PI * 2); ctx.fill(); }
}
// a jagged ROCK PEAK
function r11Peak(x, base, w, h, col = '#5a3a5a') {
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x - w / 2, base);
  for (let i = 0; i <= 10; i++) { const u = i / 10; ctx.lineTo(x - w / 2 + u * w, base - h * Math.sin(u * Math.PI) * (0.8 + 0.2 * ih(i, 1361))); }
  ctx.lineTo(x + w / 2, base); ctx.fill();
}
// the king's EYES across the whole sky
function r11SkyEyes(cx, cy, sz, T, col = '#c040ff', a = 1) {
  ctx.save(); ctx.globalAlpha = a;
  for (const sd of [-1, 1]) { const x = cx + sd * sz * 1.6;
    ctx.strokeStyle = col; ctx.lineWidth = sz * 0.06; iGlow(x, cy, sz * 1.2, col, 0.4);
    ctx.beginPath(); ctx.moveTo(x - sz, cy); ctx.quadraticCurveTo(x, cy - sz * 0.7, x + sz, cy); ctx.quadraticCurveTo(x, cy + sz * 0.7, x - sz, cy); ctx.stroke();
    iGlow(x, cy, sz * 0.35, '#ffb0ff', 1); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, cy, sz * 0.12, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
const R11P = {
  pray: pose({ lean: 0.05, bob: -4, armA: [1.0, -2.0], armB: [0.95, -2.05], legA: [0.3, 0.05], legB: [-0.3, 0.05] }),   // palms pressed together at his chest
  reach: pose({ lean: -0.1, bob: 0, armA: [3.05, 0], armB: [0.3, -0.4], legA: [0.2, 0.3], legB: [-0.3, 0.5] }),
  float: pose({ lean: -0.15, bob: 0, armA: [2.2, -0.4], armB: [-2.0, 0.3], legA: [0.3, 0.5], legB: [-0.4, 0.7] }),
  hold: pose({ lean: 0.1, bob: -4, armA: [1.35, -0.9], armB: [0.6, -0.5], legA: [0.3, 0.05], legB: [-0.3, 0.05] }),   // holding something up to look at
  tangled: pose({ lean: -0.2, bob: -6, armA: [0.4, -2.2], armB: [-0.4, 2.2], legA: [0.25, 0.1], legB: [-0.3, 0.1] }),
  pointUp: pose({ lean: -0.05, bob: 0, armA: [2.8, -0.1], armB: [0.2, -0.3], legA: [0.3, 0.05], legB: [-0.3, 0.05] }),
  crawl: pose({ lean: 1.1, bob: -38, armA: [1.6, -0.5], armB: [1.1, -0.3], legA: [1.5, 1.6], legB: [-0.3, 1.8] }),
  perch: pose({ lean: 0.25, bob: -30, armA: [0.9, -0.6], armB: [0.5, -0.8], legA: [1.4, 1.7], legB: [-0.4, 1.8] }),
  sit: pose({ lean: 0.05, bob: -32, armA: [0.6, -0.8], armB: [-0.3, -0.5], legA: [1.5, 1.3], legB: [1.3, 1.5] }),
};
// COLBY's idle for this intro: standing easy, his SCYTHE SLUNG ON HIS BACK, arms loose
// (relaxed and upright, weight on the back leg, one hand hooked on the sling at his chest, the other hanging loose; the scythe
//  slung BEHIND him - shaft across his back, blade up over his far shoulder - and he breathes, shifting his weight)
const R11_SLING = { gx: -4, gy: 18, pitch: 2.2, yaw: 0.75, n: [0, 0, -1], hands: 0 };
const r11ColbyIdle = T => { const b = Math.sin(T * 2.2), w = Math.sin(T * 0.9);
  return pose({ lean: 0.02 + w * 0.015, bob: b * 1.5, legA: [0.16 + w * 0.03, 0.04], legB: [-0.2 + w * 0.03, 0.1], armA: [0.42 + b * 0.03, -1.75], armB: [-0.12 + b * 0.04, -0.22], sc: R11_SLING }); };
const r11Walk = (T, rate = 5) => iLerpPose(R9P.walk, R9P.walk2, 0.5 + 0.5 * Math.sin(T * rate));
const r11Run = (T, rate = 14) => iLerpPose(R9P.run, R9P.run2, 0.5 + 0.5 * Math.sin(T * rate));
// a smooth RUN CYCLE (cyc in strides): eased between the two run frames, so the legs pass through instead of snapping
const r11RunCycle = cyc => iLerpPose(R9P.run, R9P.run2, 0.5 - 0.5 * Math.cos(cyc * Math.PI * 2));
// the ANT SQUAD on red: each cut, a different clone doing something (move poses straight out of his kit)
const R11_SQUAD = [['hellFlurry', 1, 0.42], ['dashAttack', -1, 0.55], ['hookKick', 1, 0.5], ['hellCross', -1, 0.6], ['hellFlurry', -1, 0.38], ['dashAttack', 1, 0.62], ['hookKick', -1, 0.45], ['hellCross', 1, 0.5], ['dashAttack', -1, 0.4]];

// ---------------- THE SCENES ----------------
const R11_SCENES = [
  // 0.00 - 2.50  dark WATER at night - the shadows of figures standing at its edge
  [0, 2.5, (t, u, T) => {
    r11Water(T);
    ctx.save(); ctx.globalAlpha = 0.5; for (const [c, x] of [[R11L, 0.38], [R11H, 0.5], [R11CA, 0.66]]) iFig(c, W * x, H * 0.95, 2.4, 1, IP.stand, { tint: '#06081a', rot: Math.PI, still: true }); ctx.restore();
    iVignette(0.6); iFlash('#000', 1 - t / 0.5);
  }],
  // 2.50 - 3.50  the FULL MOON
  [2.5, 3.5, (t, u, T) => { iGrad([[0, '#02040c'], [1, '#0a1020']]); r9Moon(W * 0.42 + u * 40, H * 0.5, 170, 1, ['#ffffff', '#d8e8ff', '#8aa8d8']); }],
  // 3.50 - 5.51  ...and THE ANT KING rises in front of it - a silhouette, eyes lighting up gold
  [3.5, 5.51, (t, u, T) => {
    iGrad([[0, '#0a0206'], [1, '#2a0a14']]); r9Moon(W * 0.3, H * 0.45, 190, 1, ['#ffffff', '#d8e8ff', '#8aa8d8']);
    const k = iEase.out(iseg(t, 0, 1.2)), hd = r11King(T, { s: 9, hx: W * 0.62, hy: H * (0.95 - k * 0.42), tint: '#140408', eyes: false });
    const e = iseg(t, 1.1, 1.5); if (e > 0) { iEyes(hd, 1, R11C.gold, e, 1.6); iGlow(hd.x, hd.y, hd.r * 1.6, R11C.gold, 0.25 * e); }
  }],
  // 5.51 - 9.50  UNDER THE WATER: light from far above, bubbles rising past
  [5.51, 9.5, (t, u, T) => { r11Under(T, iseg(t, 0, 1)); iVignette(0.5); }],
  // 9.50 - 11.40  a HAND reaches up toward the light (an arm, stretching)
  [9.5, 11.4, (t, u, T) => {
    r11Under(T); const k = iEase.out(iseg(t, 0, 1.4)), L = lookFor(R11L, 0);
    ctx.lineCap = 'round'; ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 92; ctx.beginPath(); ctx.moveTo(W * 0.44, H + 200); ctx.lineTo(W * 0.47, H * (0.95 - k * 0.45)); ctx.stroke();
    ctx.strokeStyle = L.body || '#7b3fd1'; ctx.lineWidth = 76; ctx.stroke();
    iGlow(W * 0.47, H * (0.95 - k * 0.45) - 40, 120, '#ffffff', 0.5 * k);
  }],
  // 11.40 - 14.93  LANCE, floating up through the light shafts
  [11.4, 14.93, (t, u, T) => {
    r11Under(T, 1 - u * 0.4); iFig(R11L, W / 2 + Math.sin(T) * 20, H * (1.1 - u * 0.5), 2.2, 1, R11P.float, { still: true, tint: '#0a0a1a', alpha: 0.9 });
    iFlash('#ffffff', iseg(t, 3.0, 3.5));
  }],
  // 14.93 - 18.40  the PLANET - and we dive down through its clouds into the light
  [14.93, 18.4, (t, u, T) => {
    const z = 1 + iEase.in(u) * 5; r11Planet(T, z, H * (1.9 + iEase.in(u) * 2));
    iSpeedLines(W / 2, H / 2, 40, '#ffffff', iseg(u, 0.4, 1) * 0.6, 200 - u * 120, T, 1371); iFlash('#ffffff', iseg(u, 0.75, 1));
  }],
  // 18.40 - 21.30  DOODLE BROTHERS - in ICE, over a storm of sparkles
  [18.4, 21.3, (t, u, T) => {
    r11Bokeh(T); iLogo(W / 2, H * 0.52, iEase.back(iseg(t, 0, 0.4)), 1, 1.0);
    ctx.save(); ctx.globalCompositeOperation = 'color'; ctx.globalAlpha = 0.85; iFill('#4ad0ff'); ctx.restore();
    iFlash('#ffffff', 1 - t / 0.3);
  }],
  // 21.30 - 24.27  ...then in full COLOUR - then a white burst
  [21.3, 24.27, (t, u, T) => { r11Bokeh(T); iLogo(W / 2, H * 0.52, 1 + u * 0.05, 1, 1.0); iFlash('#ffffff', 1 - t / 0.2); iFlash('#ffffff', iseg(t, 2.3, 2.97)); }],
  // 24.27 - 30.16  COLBY, scythe in hand, close on the right - the boys running along the blue horizon behind
  [24.27, 30.16, (t, u, T) => {
    iFill('#000'); ctx.fillStyle = '#1a4ae8'; ctx.fillRect(-OX, H * 0.22, SW, H * 0.48); iStreaks(0, 20, '#8ab8ff', 0.6, T, 1381, 500, 4);
    ctx.fillStyle = '#04081a'; ctx.fillRect(-OX, H * 0.56, SW, H * 0.14);
    const rx = W * 0.36 - t * 8;   // (a steady drift along the horizon - no snapping back)
    for (const [c, dx, ph] of [[R11L, 0, 0], [R11H, 56, 0.45]]) { const cyc = T * 2.1 + ph; const fn = () => iFig(c, rx + dx, H * 0.58 - Math.abs(Math.sin(cyc * Math.PI)) * 3, 0.75, -1, r11RunCycle(cyc), { noScythe: c === R11H }); c === R11H ? r11Bare(fn) : fn(); }
    const hand = iseg(t, 3.4, 4.0) * (1 - iseg(t, 5.0, 5.6)), pz = { ...CHARACTERS.COLBY.look.idle, armA: [lerp(0.6, 2.3, hand), lerp(-0.8, -2.4, hand)] };
    r9Close('COLBY', T, { s: 7.5, hx: W * 0.7, hy: H * 0.42, face: -1, pz, noScythe: false });   // (COLBY, scythe in hand)
  }],
  // 30.16 - 33.41  LANCE and COLTEN on pink - Lance holds up a beetle he's caught, Colten leans in to look
  [30.16, 33.41, (t, u, T) => {
    r11Pink(T); const hd = r9Close(R11L, T, { s: 6, hx: W * 0.36, hy: H * 0.5, face: 1, pz: R11P.hold });
    const bx = W * 0.5, by = H * 0.43 + Math.sin(T * 6) * 3;   // the BEETLE, held up in his fist: shell, horn, wiggling legs
    ctx.save(); ctx.strokeStyle = '#1a1206'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(bx - 14 + i * 14, by + sd * 16); ctx.lineTo(bx - 20 + i * 16, by + sd * (34 + Math.sin(T * 14 + i) * 5)); ctx.stroke(); }
    ctx.fillStyle = '#2a1a08'; ctx.beginPath(); ctx.ellipse(bx, by, 42, 30, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c8962a'; ctx.beginPath(); ctx.ellipse(bx - 4, by - 2, 32, 22, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#2a1a08'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(bx - 34, by + 4); ctx.lineTo(bx + 26, by - 8); ctx.stroke();
    ctx.fillStyle = '#1a1206'; ctx.beginPath(); ctx.moveTo(bx + 34, by - 10); ctx.quadraticCurveTo(bx + 70, by - 40, bx + 64, by - 66); ctx.lineTo(bx + 54, by - 40); ctx.lineTo(bx + 30, by - 2); ctx.fill(); ctx.restore();
    r11Bare(() => r9Close(R11H, T, { s: 6.4, hx: W * 0.64, hy: H * 0.5 + Math.sin(T * 2) * 4, face: -1, pz: IP.stand, noScythe: true }));
  }],
  // 33.41 - 35.41  Lance swings his FISHING LINE... and it wraps Colten up
  [33.41, 35.41, (t, u, T) => {
    r11Pink(T); iFig(R11L, W * 0.3, H * 1.05, 3.4, 1, R11P.pointUp, { still: true });
    const h = iHand(R11L, W * 0.3, H * 1.05, 3.4, 1, R11P.pointUp), k = iEase.out(iseg(t, 0.2, 1.2)), hx = W * 0.62, hy = H * 0.5;
    r11Bare(() => iFig(R11H, W * 0.64, H * 1.05, 3.4, -1, k > 0.6 ? R11P.tangled : IP.stand, { still: true, noScythe: true }));
    ctx.save(); ctx.strokeStyle = '#2a5a3a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(h.x, h.y);
    for (let i = 0; i <= 40; i++) { const q = i / 40, a = q * 18 * k; ctx.lineTo(lerp(h.x, hx, Math.min(1, q * 2)) + Math.cos(a) * 70 * k * Math.max(0, q * 2 - 1), lerp(h.y, hy, Math.min(1, q * 2)) + Math.sin(a) * 120 * k * Math.max(0, q * 2 - 1)); }
    ctx.stroke(); ctx.restore();
  }],
  // 35.41 - 35.99  a SCYTHE flashes across the frame
  [35.41, 35.99, (t, u, T) => { iFill('#ffffff'); iSlash(W / 2, H * 0.7, 520, -2.8, -0.2, '#d83aa8', 1 - u, 1); iStreaks(-0.3, 20, '#ff8ad8', 0.6, T, 1391, 700, 6); }],
  // 35.99 - 39.25  COLBY on pink, his long scythe out - a glint runs down the blade
  [35.99, 39.25, (t, u, T) => {
    iGrad([[0, '#e8287a'], [1, '#8a0a4a']]);
    for (let i = 0; i < 3; i++) iFig(['AIDEN', 'COLTEN', 'SEVON'][i], W * (0.2 + i * 0.1), H * 0.95, 1.4, 1, IP.stand, { tint: '#5a0a2a' });
    iFig('COLBY', W * 0.62 + u * 20, H * 1.02, 3.2, -1, iMovePose('COLBY', 'sideGround', 'wind'));   // (COLBY, his scythe out)
    const g = iseg(t, 1.5, 2.6); if (g > 0 && g < 1) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; iGlow(W * (0.4 + g * 0.3), H * (0.3 + g * 0.2), 80, '#ffffff', 1 - g); ctx.restore(); }
  }],
  // 39.25 - 41.50  THE HUNTERS walk in under a big sky - Colby among them, his scythe slung on his back
  [39.25, 41.5, (t, u, T) => {
    r11Sky(T, t * 40); const y = H * 0.93;
    const team = [['AIDEN', 0.18, 2.6], ['FLAMEKING', 0.32, 2.3], ['HUNTER', 0.46, 2.4], ['COLTEN', 0.6, 2.4], ['SEVON', 0.74, 2.3]];
    for (const [c, x, s] of team) iFig(c, W * x + u * 30, y, s * 0.85, 1, r11Walk(T + x * 3));
    const cw = r11Walk(T + 2.6);   // (COLBY walks with them, the same way, his scythe slung on his back and a hand on the sling)
    iFig('COLBY', W * 0.88 + u * 30, y, 2.05, 1, { ...cw, armA: [0.42, -1.75], sc: R11_SLING });
  }],
  // 41.50 - 43.38  the village BURNS
  [41.5, 43.38, (t, u, T) => {
    iGrad([[0, '#3a0a02'], [1, '#c8400a']]);
    for (let i = 0; i < 6; i++) { ctx.fillStyle = '#1a0602'; const x = W * (i / 5), w = 120 + ih(i, 1401) * 80, h = 120 + ih(i, 1402) * 100; ctx.fillRect(x - w / 2, H * 0.85 - h, w, h); ctx.beginPath(); ctx.moveTo(x - w * 0.6, H * 0.85 - h); ctx.lineTo(x, H * 0.85 - h - 70); ctx.lineTo(x + w * 0.6, H * 0.85 - h); ctx.fill(); }
    for (let i = 0; i < 5; i++) { const pts = []; for (let k = 0; k <= 12; k++) pts.push([-OX + k * SW / 12, H * (0.86 - i * 0.03)]); r9Fire(pts, 110 - i * 12, T + i, 0.9, 1403 + i); }
    ctx.fillStyle = '#1a0602'; ctx.fillRect(-OX, H * 0.86, SW, H);
  }],
  // 43.38 - 44.75  THE SWARM - hundreds of ants (clones), red in the firelight, crawling over each other
  [43.38, 44.75, (t, u, T) => {
    iGrad([[0, '#2a0602'], [1, '#6a1a04']]);
    for (let row = 0; row < 4; row++) for (let i = 0; i < 7 - row; i++) {   // rows of clones charging left, the near rows bigger and brighter
      const k = row / 3, sc = 1.0 + k * 1.5, sp = 120 + k * 260, x = ((i / (7 - row)) * (SW + 400) - t * sp + ih(i + row * 9, 1411) * 120) % (SW + 400), y = H * (0.5 + k * 0.5);
      r11Ant((x + SW + 400) % (SW + 400) - OX - 200, y, sc, -1, r11Run(T + i * 0.7 + row), T + i, { tint: ['#3a0a04', '#5a1406', '#7a1e08', '#9a280a'][row], glow: R11C.eye, blur: 8 + row * 4 }); }
    iVignette(0.5);
  }],
  // 44.75 - 45.50  a clone LUNGES right at us
  [44.75, 45.5, (t, u, T) => {
    iGrad([[0, '#0a0a1a'], [1, '#2a1a3a']]);
    const k = iEase.in(iseg(t, 0, 0.6)); r11King(T, { s: 9 + k * 5, hx: W * (0.42 + k * 0.06), hy: H * 0.5, face: 1, pz: IP.roar, glow: R11C.eye });
  }],
  // 45.50 - 49.55  COLTEN's face, wild - washed in flashing colour
  [45.5, 49.55, (t, u, T) => {
    const cols = ['#c8a8ff', '#a8ffd8', '#ffe8a8', '#ffa8d8'], c = cols[Math.floor(t * 3) % 4];
    iFill(c); const hd = r11Bare(() => r9Close(R11H, T, { s: 9, hx: W * 0.45, hy: H * 0.48, face: 1, pz: IP.roar, noScythe: true }));
    ctx.save(); ctx.globalCompositeOperation = 'difference'; ctx.globalAlpha = Math.floor(t * 6) % 2 ? 0.9 : 0; iFill('#ffffff'); ctx.restore();
  }],
  // 49.55 - 50.05  LANCE, close, steady
  [49.55, 50.05, (t, u, T) => { r9Close(R11L, T, { bg: ['#ff8a3a', '#c8400a'], s: 9, hy: H * 0.5, pz: IP.stand }); }],
  // 50.05 - 50.55  a purple FLASH - two eyes in it
  [50.05, 50.55, (t, u, T) => { iGrad([[0, '#3a0a5a'], [1, '#8a2ac8']]); iStreaks(Math.PI / 2, 30, '#c880ff', 0.6, T, 1421, 700, 8); for (const sd of [-1, 1]) iGlow(W / 2 + sd * 220, H / 2, 120, '#ffffff', 1); }],
  // 50.55 - 51.13  AIDEN, roaring
  [50.55, 51.13, (t, u, T) => { r11Sky(T); r9Close('AIDEN', T, { s: 8.5, hx: W * 0.55, hy: H * 0.5, face: -1, pz: { ...IP.roar, lean: -0.3 } }); }],
  // 51.13 - 53.55  THE HUNTERS IN THE SKY: Aiden throws himself into a punch, Colten leaps, Sevon dives
  [51.13, 53.55, (t, u, T) => {
    r11Sky(T, t * 200); const c = Math.floor((t) / 0.8);
    if (c === 0) { iFig('AIDEN', lerp(W * 0.3, W * 0.6, u * 3), H * 0.6, 2.4, 1, IP.punch, { still: true }); }
    else if (c === 1) { iFig('COLTEN', lerp(W * 0.2, W * 0.7, (t - 0.8) / 0.8), H * 0.55 - Math.sin((t - 0.8) / 0.8 * Math.PI) * 80, 2.2, 1, IP.leap, { still: true, fist: true }); }
    else iFig('SEVON', lerp(W * 0.7, W * 0.35, (t - 1.6) / 0.8), lerp(H * 0.3, H * 0.75, (t - 1.6) / 0.8), 2.2, -1, iMovePose('SEVON', 'skySlash', 'strike'), { still: true });
  }],
  // 53.55 - 55.14  the FLAME KING's fire rolls across the sky
  [53.55, 55.14, (t, u, T) => {
    r11Sky(T, 100); iFig('FLAMEKING', W * 0.25, H * 0.7, 2.2, 1, IP.palm, { still: true });
    const pts = []; for (let i = 0; i <= 24; i++) { const q = i / 24; pts.push([lerp(W * 0.32, W * 0.32 + iEase.out(u) * 1100, q), H * 0.55 + Math.sin(q * 6 + T * 3) * 50 * q]); } r9Fire(pts, 130, T, 1, 1431);
  }],
  // 55.14 - 59.55  THE CLONES on red - cut after cut, each one in the middle of something
  [55.14, 59.55, (t, u, T) => {
    iGrad([[0, '#e81a1a'], [1, '#8a0a0a']]); ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.moveTo(-OX, H * 0.6); ctx.quadraticCurveTo(W * 0.5, H * 0.2, W + OX, H * 0.1); ctx.lineTo(W + OX, H * 0.3); ctx.quadraticCurveTo(W * 0.5, H * 0.45, -OX, H * 0.8); ctx.fill(); ctx.globalAlpha = 1;
    r11Peak(W * 0.8, H, 500, 420, '#3a0a0a');
    const i = Math.min(R11_SQUAD.length - 1, Math.floor(t / 0.49)), k = (t - i * 0.49) / 0.49, [mv, face, sc] = R11_SQUAD[i];
    const pz = iLerpPose(iMovePose(R11CA, mv, 'wind'), iMovePose(R11CA, mv, 'strike'), iEase.out(iseg(k, 0.15, 0.5)));
    r11Ant(W * (0.5 - face * 0.1) + face * k * 60, H * (0.75 + sc * 0.3), sc * 6, face, pz, T, { glow: R11C.eye, blur: 16 });
  }],
  // 59.55 - 60.48  black
  [59.55, 60.48, () => iFill('#000')],
  // 60.48 - 61.06  the OLD MAN, alone in the dark - palms pressed together
  [60.48, 61.06, (t, u, T) => { iFill('#000'); iGlow(W * 0.4, H * 0.55, 260, '#a8c8ff', 0.2); iFig('OLDMAN', W * 0.4, H * 0.98, 3.0, 1, R11P.pray, { still: true }); }],
  // 61.06 - 62.06  ...before two GIANT GOLDEN EYES opening in the dark - the king
  [61.06, 62.06, (t, u, T) => {
    iFill('#000'); const e = iEase.out(iseg(t, 0, 0.5));
    for (const sd of [-1, 1]) { const x = W / 2 + sd * 300; iGlow(x, H * 0.45, 340 * e, R11C.gold, 0.8); ctx.fillStyle = '#fff4c0'; ctx.beginPath(); ctx.ellipse(x, H * 0.45, 230, 110 * e, sd * 0.15, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#c88a10'; ctx.beginPath(); ctx.ellipse(x, H * 0.45, 60, 80 * e, 0, 0, Math.PI * 2); ctx.fill(); }
    iFig('OLDMAN', W / 2, H * 0.98, 1.1, 1, R11P.pray, { still: true, tint: '#4a3a1a' });
  }],
  // 62.06 - 63.06  the BLAST - gold light tearing through the dark
  [62.06, 63.06, (t, u, T) => {
    iFill('#000'); ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 8; i++) { const a = ih(i, 1441) * Math.PI * 2, d = 120 + u * 500; iGlow(W / 2 + Math.cos(a) * d * ih(i, 1442), H / 2 + Math.sin(a) * d * 0.6, 160 + u * 200, '#ffe080', 0.7 * (1 - u * 0.5)); }
    ctx.restore(); iBolt(W * 0.3, -OY, W * 0.55, H + OY, '#fff8d0', 10, 1443 + Math.floor(T * 10)); iFlash('#ffffff', 1 - t / 0.15);
  }],
  // 63.06 - 64.00  a GUARD, close - white glare, red eyes
  [63.06, 64.0, (t, u, T) => { iGrad([[0, '#fff0c8'], [1, '#e8b040']]); r11King(T, { s: 9, hx: W * 0.5, hy: H * 0.48, face: -1, pz: R9P.lean, glow: '#ffffff', skin: R11_GUARD[2] }); }],
  // 64.00 - 67.57  THE ROYAL GUARD across the golden sky - one leaps, one glides past, one stands his ground
  [64.0, 67.57, (t, u, T) => {
    r11Gold(T, t * 160);
    if (t < 1.23) r11Ant(lerp(W * 0.1, W * 0.8, t / 1.23), H * 0.5 - Math.sin(t / 1.23 * Math.PI) * 120, 1.8, 1, R9P.dash, T, { skin: R11_GUARD[0] });
    else if (t < 2.4) { const k = (t - 1.23) / 1.17; r11Ant(W * 0.45, H * 0.6, 2.6, 1, IP.float || IP.fly, T, { rot: 0.1, skin: R11_GUARD[1] }); }
    else r11King(T, { s: 7.5, hx: W * 0.55, hy: H * 0.45, face: -1, pz: IP.roar, glow: R11C.eye, skin: R11_GUARD[2] });
  }],
  // 67.57 - 70.99  the ROCK PEAK in the gold: the guard land on it, one by one, and crouch below their king
  [67.57, 70.99, (t, u, T) => {
    r11Gold(T); r11Peak(W * 0.45, H * 1.05, 900, 380, '#4a2a4a');
    const land = (i, x, y, s, pz, face) => { const k = iEase.out(iseg(t, i * 0.6, i * 0.6 + 0.5)); if (k > 0) r11Ant(x, y - (1 - k) * 300, s, face, k < 1 ? R9P.dash : pz, T, { alpha: k, skin: R11_GUARD[i] }); };
    land(0, W * 0.3, H * 0.86, 1.5, R11P.perch, 1); land(1, W * 0.58, H * 0.82, 1.5, R11P.perch, -1); land(2, W * 0.42, H * 0.76, 1.4, R11P.perch, 1);
    if (t > 2.0) r11Ant(W * 0.47, H * 0.68, 1.6, -1, IP.cross, T, { glow: R11C.king, blur: 24 });
  }],
  // 70.99 - 72.10  THE KING on his rock, a fire of red and green rising behind him
  [70.99, 72.1, (t, u, T) => {
    iGrad([[0, '#0a0a14'], [1, '#2a0a0a']]);
    for (let i = 0; i < 2; i++) { const pts = []; for (let k = 0; k <= 16; k++) pts.push([-OX + k * SW / 16, H * (0.95 - i * 0.08)]); r9Fire(pts, 130, T + i, 0.85, 1451 + i); }
    r11Peak(W / 2, H * 1.05, 760, 300, '#1a0a14'); r11Ant(W / 2, H * 0.66, 2.5, 1, IP.cross, T, { glow: R11C.king, blur: 30 });
  }],
  // 72.10 - 73.99  closer - THE KING, the fire behind him, his eyes on us
  [72.1, 73.99, (t, u, T) => {
    iGrad([[0, '#0a1a0a'], [1, '#2a0a0a']]);
    for (let i = 0; i < 2; i++) { const pts = []; for (let k = 0; k <= 16; k++) pts.push([-OX + k * SW / 16, H * (1.02 - i * 0.12)]); r9Fire(pts, 130, T + i * 0.3, 0.7, 1461 + i); }
    ctx.save(); ctx.globalCompositeOperation = 'hue'; ctx.globalAlpha = 0.35; ctx.fillStyle = '#2aff6a'; ctx.fillRect(W * 0.6, -OY, W * 0.4 + OX, SH); ctx.restore();
    r11King(T, { s: 9 + u * 0.6, hx: W * 0.48, hy: H * 0.5, face: 1, pz: IP.cross, eyeCol: '#c040ff', glow: R11C.king });
  }],
  // 73.99 - 74.74  LANCE in profile, out of the dark
  [73.99, 74.74, (t, u, T) => { iGrad([[0, '#02040a'], [1, '#1a2a4a']]); r9Close(R11L, T, { s: 8.5, hx: W * 0.42, hy: H * 0.5, face: 1, pz: IP.stand }); iFlash('#000', 1 - iseg(t, 0, 0.35)); }],
  // 74.74 - 75.45  COLBY in profile, the light behind him
  [74.74, 75.45, (t, u, T) => { iGrad([[0, '#e8f0ff'], [1, '#6a8ab8']]); r9Close('COLBY', T, { s: 8.5, hx: W * 0.55, hy: H * 0.5, face: 1, pz: IP.stand }); }],
  // 75.45 - 76.10  a swirl of dark blue
  [75.45, 76.1, (t, u, T) => { iFill('#0a1a4a'); for (let i = 0; i < 6; i++) iRing(W / 2, H / 2, 80 + i * 90 + u * 200, 30, '#2a4aa8', 0.5); }],
  // 76.10 - 79.60  Lance and Colby on top of the world - and the king's EYES over the whole sky
  [76.1, 79.6, (t, u, T) => {
    iGrad([[0, '#02020a'], [0.6, '#1a1040'], [1, '#c8a8ff']]);
    r11SkyEyes(W / 2, H * 0.28, 210, T, '#c040ff', iseg(t, 0, 0.6));
    ctx.save(); ctx.translate(W / 2, H * 3.2); ctx.fillStyle = '#d8d8ff'; ctx.beginPath(); ctx.arc(0, 0, H * 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(80,90,200,0.5)'; for (let i = 0; i < 20; i++) { const a = -Math.PI / 2 + (ih(i, 1471) - 0.5) * 0.9; ctx.beginPath(); ctx.ellipse(Math.cos(a) * H * 2.3, Math.sin(a) * H * 2.3, 90, 20, a + Math.PI / 2, 0, Math.PI * 2); ctx.fill(); } ctx.restore();
    iFig(R11L, W * 0.46, H * 0.82, 1.6, 1, IP.stand); iFig('COLBY', W * 0.54, H * 0.82, 1.6, -1, r11ColbyIdle(T));   // (Lance and Colby, his scythe on his back)
    ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = '#000'; for (const x of [0.46, 0.54]) { ctx.beginPath(); ctx.moveTo(W * x - 10, H * 0.82); ctx.lineTo(W * x - 160 + (x - 0.5) * 2000, H + OY); ctx.lineTo(W * x + 160 + (x - 0.5) * 2000, H + OY); ctx.lineTo(W * x + 10, H * 0.82); ctx.fill(); } ctx.restore();
    iFlash('#000', iseg(t, 2.8, 3.5));
  }],
];
const R11_SHAKE = [[18.4, 0.4, 10], [24.27, 0.3, 8], [35.41, 0.3, 12], [44.75, 0.2, 14], [45.2, 0.3, 14], [51.2, 0.3, 10], [55.14, 0.25, 10], [57.1, 0.25, 10], [62.06, 0.8, 18], [67.9, 0.3, 8], [72.1, 0.4, 10]];
INTROS.push({ id: 'departure', src: R11.src, len: R11.len, scenes: R11_SCENES, shake: R11_SHAKE });
