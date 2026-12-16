// ============================================================================
// INTRO 3 - "BLUE BIRD": an homage to a ninja anime opening, starring the cast.
// Lance runs the lead role, Colby is his rival (dark, the blade, the red eye). A glowing blue bird
// threads it all together: ink manga panels -> the logo -> Lance falling through the sky -> the rival split -> the
// team, one by one -> the villains on rainbow light -> the duels -> the night march -> a feather caught -> the lake.
// Song time: every shot below is in seconds of the song (intro-blue-bird.mp3).
// ============================================================================
const I3 = { src: 'sounds/battle/intro-blue-bird.mp3', len: 89.0 };
const I3C = { sky: ['#1a5ad0', '#4a9af0', '#cfe8ff'], bird: '#3aa0ff', red: '#ff3a1a' };

// ---------------- THE KIT ----------------
// THE BLUE BIRD - glowing, flapping (flap 0..1 = wings up..down)
function b3Bird(x, y, s, flap, face = 1, a = 1, glow = 1) {
  if (a <= 0) return;
  iGlow(x, y, 70 * s, I3C.bird, 0.55 * a * glow, false);
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(s * face, s);
  ctx.shadowColor = '#7fd0ff'; ctx.shadowBlur = 24 * glow;
  const g = ctx.createLinearGradient(-30, -20, 30, 20); g.addColorStop(0, '#bfe8ff'); g.addColorStop(0.5, '#3aa0ff'); g.addColorStop(1, '#1050c0');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-26, 4); ctx.lineTo(-52, -6); ctx.lineTo(-48, 6); ctx.lineTo(-56, 14); ctx.lineTo(-26, 10); ctx.fill();   // the tail
  ctx.beginPath(); ctx.ellipse(0, 4, 30, 13, -0.12, 0, Math.PI * 2); ctx.fill();                                                    // the body
  ctx.beginPath(); ctx.arc(26, -6, 11, 0, Math.PI * 2); ctx.fill();                                                                  // the head
  ctx.fillStyle = '#ffd24a'; ctx.beginPath(); ctx.moveTo(35, -8); ctx.lineTo(48, -4); ctx.lineTo(35, -1); ctx.fill();                 // the beak
  ctx.fillStyle = '#0a1a3a'; ctx.beginPath(); ctx.arc(29, -9, 2.4, 0, Math.PI * 2); ctx.fill();
  // the WINGS - a real flap seen side-on: each wing swings UP over the back and DOWN under the belly from the shoulder
  //  (k = +1 up ... -1 down), the outer half (the hand) trailing a little behind the stroke so the wing bends, never a rigid paddle
  const k = Math.cos(flap * Math.PI), kt = Math.cos(Math.min(1, Math.max(0, flap * 1.15 - 0.075)) * Math.PI);   // (the tip swings a touch further than the arm: the wing bends)
  for (const [dx, sc, al] of [[5, 0.8, 0.65], [-2, 1, 1]]) {
    const ky = k * sc, ty = kt * sc;
    ctx.save(); ctx.globalAlpha = a * al; ctx.translate(dx + 4, -4); ctx.scale(-1, 1); ctx.fillStyle = g; ctx.strokeStyle = '#0a3a8a';   // (mirrored: the leading edge faces the HEAD, the tip sweeps BACK toward the tail)
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-12, 0);                                           // the leading edge: shoulder > wrist > tip
    ctx.quadraticCurveTo(-8, -20 * ky, -2, -34 * ky);                               //  (the arm)
    ctx.quadraticCurveTo(4, -50 * ty, 16, -66 * ty);                                //  (the hand, lagging)
    ctx.quadraticCurveTo(14, -48 * ty, 20, -38 * ty);                               // the primaries, back along the trailing edge
    ctx.quadraticCurveTo(14, -30 * ky, 18, -18 * ky);
    ctx.quadraticCurveTo(10, -8 * ky, 14, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}
const b3Flap = (T, sp = 9) => 0.5 + 0.5 * Math.sin(T * sp);
// a FEATHER, drifting
function b3Feather(x, y, s, rot, a = 1) {
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  iGlow(0, 0, 60, '#7fd0ff', 0.6, false);
  const g = ctx.createLinearGradient(0, -60, 0, 60); g.addColorStop(0, '#d8f2ff'); g.addColorStop(0.5, '#3aa0ff'); g.addColorStop(1, '#1050c0');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -64); ctx.quadraticCurveTo(26, -20, 10, 50); ctx.lineTo(0, 62); ctx.lineTo(-10, 50); ctx.quadraticCurveTo(-24, -20, 0, -64); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -60); ctx.quadraticCurveTo(3, 0, 0, 70); ctx.stroke();
  ctx.restore();
}
// a MANGA PANEL: black ink on white, sliding in - draw() paints what's inside (its own coordinates are the screen's)
function b3Panel(x, y, w, h, k, from, draw) {
  if (k <= 0) return;
  const e = iEase.out(Math.min(1, k)), dx = from === 'l' ? -(1 - e) * 400 : from === 'r' ? (1 - e) * 400 : 0, dy = from === 'u' ? -(1 - e) * 300 : from === 'd' ? (1 - e) * 300 : 0;
  ctx.save(); ctx.globalAlpha = Math.min(1, k * 2); ctx.translate(dx, dy);
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.save(); ctx.clip();
  ctx.fillStyle = '#f4f4f0'; ctx.fillRect(x, y, w, h);
  draw();
  ctx.restore();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6; ctx.strokeRect(x, y, w, h);
  ctx.restore();
}
// INK speed lines on white (inside a panel)
function b3Ink(cx, cy, T, seed) { iSpeedLines(cx, cy, 60, '#1b1b1b', 0.55, 160, T * 0.2, seed, 5); }
// clouds sweeping UP past the camera (we fall)
function b3Fall(T, sp = 1, a = 1) {
  for (let i = 0; i < 9; i++) {
    const ph = (ih(i, 71) + T * 0.35 * sp) % 1, y = H + 260 - ph * (H + 600), x = ih(i, 72) * W, r = 120 + ih(i, 73) * 200;
    ctx.save(); ctx.globalAlpha = 0.75 * a; ctx.fillStyle = i % 3 ? '#ffffff' : '#e4f2ff';
    for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.ellipse(x + (k - 2) * r * 0.45, y + Math.sin(k * 2.1 + i) * r * 0.2, r * 0.5, r * 0.32, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  iStreaks(-Math.PI / 2, 26, '#ffffff', 0.45 * a, T, 74, 360, 3);
}
// the RAINBOW LIGHT behind the villains - bands of colour streaming sideways, a glowing grid
function b3Psy(T, seed = 1) {
  const cols = ['#ff3a6a', '#ff9a2a', '#ffe04a', '#3ae0a0', '#2ab0ff', '#7a4aff', '#ff4ad8'];
  for (let i = 0; i < 14; i++) {
    const y = -OY + i * (SH / 13) + Math.sin(T * 2 + i * 1.3 + seed) * 18, hgt = SH / 13 + 14;
    const g = ctx.createLinearGradient(-OX, 0, W + OX, 0), off = (T * 0.6 + i * 0.37) % 1;
    for (let k = 0; k <= 4; k++) g.addColorStop(k / 4, cols[(i + k + Math.floor(T * 3 + off * 7)) % cols.length]);
    ctx.fillStyle = g; ctx.fillRect(-OX, y, SW, hgt);
  }
  ctx.fillStyle = 'rgba(10,10,30,0.25)'; ctx.fillRect(-OX, -OY, SW, SH);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1;
  const sh = (T * 120) % 80; ctx.beginPath();
  for (let x = -OX - 80 + sh; x < W + OX; x += 80) { ctx.moveTo(x, -OY); ctx.lineTo(x, H + OY); }
  for (let y = -OY; y < H + OY; y += 80) { ctx.moveTo(-OX, y); ctx.lineTo(W + OX, y); }
  ctx.stroke(); ctx.restore();
  iStreaks(0, 30, '#ffffff', 0.4, T, 75 + seed, 600, 3);
}
// the forest from ABOVE - treetops, a blue lake, cloud shadows
function b3Forest(cx, cy, zoom, T, lake = true) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(zoom, zoom);
  ctx.fillStyle = '#2f7a2a'; ctx.fillRect(-1600, -1200, 3200, 2400);
  if (lake) { ctx.fillStyle = '#2a7ad8'; ctx.beginPath(); ctx.ellipse(-420, -120, 380, 240, 0.4, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#5aaaf0'; ctx.beginPath(); ctx.ellipse(-440, -140, 300, 170, 0.4, 0, Math.PI * 2); ctx.fill(); }
  for (let i = 0; i < 420; i++) {
    const x = (ih(i, 81) - 0.5) * 3000, y = (ih(i, 82) - 0.5) * 2200, r = 30 + ih(i, 83) * 46;
    if (lake && ((x + 420) / 400) ** 2 + ((y + 120) / 260) ** 2 < 1) continue;
    ctx.fillStyle = ['#2a6a24', '#3f9a34', '#4fae3e', '#357f2c'][i % 4]; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(200,255,160,0.25)'; ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.45, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  for (let i = 0; i < 4; i++) { ctx.fillStyle = 'rgba(255,255,255,0.55)'; const x = ((ih(i, 84) * W + T * 80) % (W + 600)) - 300; ctx.beginPath(); ctx.ellipse(x, ih(i, 85) * H, 260, 120, 0.3, 0, Math.PI * 2); ctx.fill(); }
}
// a WALL at sunset (or in a green haze) - bricks, a long diagonal shadow
function b3Wall(warm) {
  iGrad(warm ? [[0, '#ffb070'], [1, '#e05a4a']] : [[0, '#cfe8c0'], [1, '#8ab88a']]);
  ctx.strokeStyle = warm ? 'rgba(120,30,20,0.35)' : 'rgba(40,80,40,0.3)'; ctx.lineWidth = 3;
  for (let y = 0; y < H + 40; y += 46) { ctx.beginPath(); ctx.moveTo(-OX, y); ctx.lineTo(W + OX, y); ctx.stroke(); for (let x = (y / 46) % 2 ? 0 : 60; x < W + 120; x += 120) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 46); ctx.stroke(); } }
  ctx.fillStyle = warm ? 'rgba(80,10,40,0.45)' : 'rgba(20,60,30,0.35)'; ctx.beginPath(); ctx.moveTo(-OX, -OY); ctx.lineTo(W * 0.42, -OY); ctx.lineTo(W * 0.18, H + OY); ctx.lineTo(-OX, H + OY); ctx.fill();
  ctx.fillStyle = warm ? '#8a3a2a' : '#5a7a4a'; ctx.fillRect(-OX, H * 0.9, SW, H * 0.2);
}
// the LAKE - far mountains, a tree line, still water mirroring the sky (tilt = the camera tilting up into the sky)
function b3Lake(tilt, T) {
  iGrad([[0, '#0a3ab0'], [0.5, '#3a8ae8'], [1, '#bfe0ff']], 0, tilt - H * 1.4, 0, tilt + H * 0.6);
  ctx.save(); ctx.translate(0, tilt);
  for (let i = 0; i < 7; i++) { ctx.fillStyle = 'rgba(255,255,255,0.85)'; const x = ((ih(i, 91) * W + T * 14) % (W + 500)) - 250, y = -H * 1.1 + ih(i, 92) * H * 1.4;
    for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.ellipse(x + k * 60, y + Math.sin(k + i) * 14, 90, 40, 0, 0, Math.PI * 2); ctx.fill(); } }
  const hz = H * 0.55;
  ctx.fillStyle = '#5a7ab8'; ctx.beginPath(); ctx.moveTo(-OX, hz); for (let x = -OX; x <= W + OX; x += 40) ctx.lineTo(x, hz - 60 - 50 * Math.abs(Math.sin(x * 0.004)) - 20 * ih(x, 93)); ctx.lineTo(W + OX, hz); ctx.fill();
  ctx.fillStyle = '#1f4a2a'; ctx.beginPath(); ctx.moveTo(-OX, hz + 4); for (let x = -OX; x <= W + OX; x += 18) ctx.lineTo(x, hz - 10 - 14 * ih(x, 94)); ctx.lineTo(W + OX, hz + 4); ctx.fill();
  const g = ctx.createLinearGradient(0, hz, 0, H + OY); g.addColorStop(0, '#9ccaf6'); g.addColorStop(0.4, '#3a8ae0'); g.addColorStop(1, '#0a3a9a');
  ctx.fillStyle = g; ctx.fillRect(-OX, hz + 3, SW, H + OY - hz + 400);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 18; i++) { const y = hz + 10 + ih(i, 95) * (H - hz), x = ih(i, 96) * W; ctx.beginPath(); ctx.moveTo(x - 40 - (y - hz) * 0.2, y); ctx.lineTo(x + 40 + (y - hz) * 0.2, y); ctx.stroke(); }
  ctx.restore();
}
// NIGHT in the forest - trees black against the deep blue, lantern lights streaming past
function b3Night(T, lights) {
  iGrad([[0, '#06101e'], [1, '#14283c']]);
  for (let i = 0; i < 60; i++) { ctx.fillStyle = `rgba(200,220,255,${0.3 + 0.4 * ih(i, 101)})`; ctx.fillRect(ih(i, 102) * W, ih(i, 103) * H * 0.4, 2, 2); }
  for (let layer = 0; layer < 2; layer++) {
    ctx.fillStyle = layer ? '#050a12' : '#0c1a28';
    for (let i = 0; i < 16; i++) { const x = -OX + i * (SW / 15) + ih(i, 104 + layer) * 40, w = 40 + ih(i, 106) * 30, top = H * (0.08 + 0.18 * ih(i, 107 + layer)) + layer * 50;
      ctx.beginPath(); ctx.moveTo(x - w, H + OY); ctx.lineTo(x - w * 0.3, top + 80); ctx.lineTo(x, top); ctx.lineTo(x + w * 0.3, top + 80); ctx.lineTo(x + w, H + OY); ctx.fill(); }
  }
  if (lights > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i++) { const x = ((ih(i, 108) * W * 1.4 + T * 220 + i * 60) % (W + 400)) - 200, y = H * 0.32 + Math.sin(x * 0.006 + i) * 30 + (i % 3) * 18;
      iGlow(x, y, 26, '#ffb04a', 0.8 * lights); iGlow(x, y, 7, '#fff0c0', lights); }
    ctx.restore(); }
}
// THE DESERT - sand, a hard blue sky
function b3Desert(T) {
  i2Sky(['#0a4ab8', '#3a8ae8', '#9ccaf6']);
  iCloudBank(H * 0.5, 0.8, T, 10, 111, ['#ffffff', '#e8f2ff', '#cfe2f8'], 10, 0.9);
  const g = ctx.createLinearGradient(0, H * 0.55, 0, H); g.addColorStop(0, '#f0c060'); g.addColorStop(1, '#c88a2a');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-OX, H * 0.6); for (let x = -OX; x <= W + OX; x += 40) ctx.lineTo(x, H * 0.58 + Math.sin(x * 0.004) * 16); ctx.lineTo(W + OX, H + OY); ctx.lineTo(-OX, H + OY); ctx.fill();
  ctx.strokeStyle = 'rgba(150,90,20,0.35)'; ctx.lineWidth = 3;
  for (let i = 0; i < 10; i++) { const y = H * 0.66 + i * 26; ctx.beginPath(); ctx.moveTo(-OX, y); for (let x = -OX; x <= W + OX; x += 60) ctx.lineTo(x, y + Math.sin(x * 0.01 + i) * 8); ctx.stroke(); }
}
// a GLOWING BLADE in a fighter's hand (wind chakra blades, the swordsman's sword)
function b3Blade(ch, x, y, s, face, pz, col, len = 70, arm = 'a') {
  const h = iHand(ch, x, y, s, face, pz, arm), an = h.ang ?? (face > 0 ? -0.3 : Math.PI + 0.3);
  const ex = h.x + Math.cos(an) * len * s, ey = h.y + Math.sin(an) * len * s;
  iGlow(h.x, h.y, 30 * s, col, 0.7);
  ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = 20; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(h.x, h.y); ctx.lineTo(ex, ey); ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 1.6 * s; ctx.stroke(); ctx.restore();
}
// a lead's RUN (arms swept back) - ph turns the legs over
const b3Run = (ph, lean = 0.75) => pose({ lean, bob: -6, armA: [-1.35, 0.15], armB: [-1.55, 0.1], legA: [0.9 * Math.sin(ph) + 0.3, 0.7 + 0.5 * Math.max(0, -Math.sin(ph))], legB: [-0.9 * Math.sin(ph) + 0.3, 0.7 + 0.5 * Math.max(0, Math.sin(ph))] });
const I3P = {
  dive: pose({ lean: 0, bob: 0, armA: [0.12, 0.05], armB: [-0.12, -0.05], legA: [0.12, 0.08], legB: [-0.12, 0.08] }),   // head-first, arms pinned at his sides
  slump: pose({ lean: 0.35, bob: -6, armA: [0.15, -0.05], armB: [-0.1, 0.05], legA: [0.25, 0.1], legB: [-0.2, 0.1] }),
  lean: pose({ lean: -0.18, bob: 0, armA: [0.3, -1.5], armB: [0.15, -1.6], legA: [0.45, 0.05], legB: [0.1, 0.05] }),
  reach: pose({ lean: -0.05, bob: 0, armA: [2.7, -0.2], armB: [0.2, -0.2], legA: [0.25, 0.05], legB: [-0.25, 0.05] }),
  blade: pose({ lean: 0.1, bob: -8, armA: [1.2, -0.4], armB: [0.2, -0.3], legA: [0.7, 0.3], legB: [-0.6, 0.3] }),
  swing: pose({ lean: 0.35, bob: -10, armA: [-0.4, -0.2], armB: [-0.6, -0.4], legA: [0.9, 0.3], legB: [-0.7, 0.3] }),
  look: pose({ lean: 0.02, bob: 0, armA: [0.15, -0.15], armB: [0.1, -0.1], legA: [0.2, 0.05], legB: [-0.2, 0.05] }),
  block: pose({ lean: -0.18, bob: -12, armA: [1.25, -2.1], armB: [1.05, -2.2], legA: [0.75, 0.35], legB: [-0.8, 0.45] }),   // forearms up in a cross
  duck: pose({ lean: 0.55, bob: -40, armA: [0.9, -1.6], armB: [0.6, -1.7], legA: [1.5, 1.9], legB: [-0.6, 1.7] }),
  sway: pose({ lean: -0.55, bob: -8, armA: [0.6, -1.5], armB: [-0.3, -1.2], legA: [0.5, 0.3], legB: [-0.9, 0.2] }),         // leaning back out of reach
  land: pose({ lean: 0.35, bob: -30, armA: [-0.9, -0.3], armB: [1.2, -1.2], legA: [1.2, 1.5], legB: [-0.9, 1.2] }),         // a crouched landing
  stagger: pose({ lean: -0.35, bob: -6, armA: [1.9, 0.4], armB: [-1.2, -0.4], legA: [0.8, 0.4], legB: [-0.3, 0.6] }),
};
const b3M = (ch, k, w = 'strike') => iMovePose(ch, k, w);
// ONE FIGHTER through a list of beats: [time, x, y, pose, { f: facing, arc: jump height on the way IN, rot, ease }]
// - snaps between beats (ease out), leaves afterimages on fast moves; returns where they are now
function b3Fighter(ch, t, keys, s, o = {}) {
  let i = 0; while (i < keys.length - 1 && t >= keys[i + 1][0]) i++;
  const k0 = keys[i], k1 = keys[Math.min(i + 1, keys.length - 1)], o0 = k0[4] || {}, o1 = k1[4] || {};
  const dur = Math.max(1e-3, k1[0] - k0[0]), u = k1 === k0 ? 1 : clamp((t - k0[0]) / dur, 0, 1);
  const ez = o1.ease === 'io' ? iEase.io : o1.ease === 'lin' ? (v => v) : iEase.out;
  const at = e => ({ x: lerp(k0[1], k1[1], e), y: lerp(k0[2], k1[2], e) - (o1.arc || 0) * Math.sin(Math.min(1, e) * Math.PI), rot: lerp(o0.rot || 0, o1.rot || 0, e) });
  const e = ez(u), P = at(e), f = u < 0.5 ? (o0.f ?? o.f ?? 1) : (o1.f ?? o0.f ?? o.f ?? 1), pz = iLerpPose(k0[3], k1[3], e);
  const fast = Math.hypot(k1[1] - k0[1], k1[2] - k0[2]) / dur > 700 && u > 0 && u < 1;
  if (fast) for (let g = 1; g <= 3; g++) { const eg = Math.max(0, ez(Math.max(0, u - g * 0.09))), Q = at(eg); iFig(ch, Q.x, Q.y, s, f, iLerpPose(k0[3], k1[3], eg), { sheathed: false, ...(o.fig || {}), still: true, alpha: 0.3 / g, glow: undefined, rot: Q.rot }); }
  if (o.aura) iAura(P.x, P.y, s, o.aura, t + s, o.auraA ?? 0.5, { sparks: 6 });
  iFig(ch, P.x, P.y, s, f, pz, { sheathed: false, ...(o.fig || {}), still: true, rot: P.rot });
  return { x: P.x, y: P.y, f, pz };
}
// the IMPACTS: [time, x, y, kind, size] - clash (steel/guard meets strike), hit (lands clean), whiff (a cut through air)
function b3Fx(t, fx) {
  for (const [t0, x, y, kind, sz = 1, col] of fx) {
    const k = (t - t0) / (kind === 'whiff' ? 0.35 : 0.3); if (k < 0 || k > 1) continue;
    if (kind === 'hit') { i2Hit(x, y, 90 * sz, col || '#ff5a3a', k); continue; }
    if (kind === 'whiff') { iSlash(x, y, 150 * sz, -1.2, 1.2, col || '#ffffff', (1 - k) * 0.8); continue; }
    const a = 1 - k;                                                      // CLASH: a white star, sparks flying, a shock ring
    iGlow(x, y, 120 * sz, col || '#9fe0ff', a); iGlow(x, y, 50 * sz, '#ffffff', a);
    iRing(x, y, (30 + k * 220) * sz, 8 * a, '#ffffff', a);
    ctx.save(); ctx.strokeStyle = col || '#fff6c0'; ctx.lineWidth = 3; ctx.globalAlpha = a;
    for (let n = 0; n < 12; n++) { const an = n * 0.52 + ih(Math.floor(t0 * 10), n), r0 = (20 + k * 160) * sz, r1 = r0 + 50 * sz * a; ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0); ctx.lineTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1); ctx.stroke(); }
    ctx.restore();
  }
}
// the CAMERA punching in on each impact (call before the fighters, restore after)
function b3Punch(t, fx, cx = W / 2, cy = H / 2) {
  let z = 1, sx = 0;
  for (const [t0, , , kind, sz = 1] of fx) { if (kind === 'whiff') continue; const k = (t - t0) / 0.2; if (k >= 0 && k < 1) { z += 0.07 * sz * (1 - k); sx += Math.sin(k * 40) * 8 * sz * (1 - k); } }
  ctx.save(); ctx.translate(cx + sx, cy); ctx.scale(z, z); ctx.translate(-cx, -cy);
}
// a FIREBALL in flight from (x0,y0) to (x1,y1) over [t0, t1]
function b3Fireball(t, t0, t1, x0, y0, x1, y1) {
  const k = (t - t0) / (t1 - t0); if (k < 0 || k > 1.05) return;
  const x = lerp(x0, x1, k), y = lerp(y0, y1, k);
  iStreakTrail(x, y, x - (x1 - x0) * 0.25, y - (y1 - y0) * 0.25, '#ff8a1a', 0.9, 36);
  iGlow(x, y, 80, '#ff6a1a', 1); iGlow(x, y, 36, '#fff0a0', 1);
}
// the RIVALS split screen: two mid-air lunges at each other across the line
const I3P_RIVALS = {
  rivalL: pose({ lean: 0.3, bob: 0, armA: [1.75, -0.05], armB: [-1.35, -0.7], legA: [-0.25, 0.55], legB: [-0.85, 0.25] }),   // Lance: a FLYING PUNCH - the lead fist straight out, the other flung back, legs streaming behind
  rivalC: pose({ lean: -0.25, bob: 0, armA: [2.5, -0.4], armB: [-0.8, -0.9], legA: [1.65, 0.05], legB: [-0.35, 1.3] }),   // Colby: a FLYING KICK - the lead leg shot straight out, the other tucked, arms thrown up and back
};
const b3Red = { glow: '#ff3a1a', blur: 30, tf: true };     // Lance with the red fox chakra round him

// ---------------- THE SHOTS (seconds are the SONG's) ----------------
const I3_SCENES = [
  // 0 - 3.7  BLACK - the blue bird flies in... ink panels slide up round it: Colby's face, and LANCE's, close, his aura rising
  [0, 3.7, (t, u, T) => {
    iFill('#000');
    b3Panel(W * 0.16, H * 0.12, W * 0.2, H * 0.76, iseg(t, 0.9, 1.5), 'd', () => { b3Ink(W * 0.26, H * 0.4, T, 1); iCloseUp('COLBY', 9, 1, I3P.look, W * 0.25, H * 0.42, { noScythe: true }); });
    b3Panel(W * 0.38, H * 0.3, W * 0.42, H * 0.36, iseg(t, 1.8, 2.4), 'r', () => {
      b3Ink(W * 0.59, H * 0.48, T, 3); const h0 = iHead('LANCE', 0, 0, 9, -1, I3P.look);
      iAura(W * 0.6 - h0.x, H * 0.52 - h0.y, 9, '#7fd8ff', T, 0.55, { tall: 1.1, sparks: 8 });
      const hd = iCloseUp('LANCE', 9, -1, I3P.look, W * 0.6, H * 0.52); iEyes(hd, -1, '#7fd8ff', 0.7); });
    const k = iEase.out(iseg(t, 0, 0.9)); b3Bird(lerp(W * 0.1, W * 0.86, k), lerp(H * 0.7, H * 0.16, k) + Math.sin(T * 3) * 6, k < 1 ? 1.1 : 0.7, k < 1 ? b3Flap(T, 14) : b3Flap(T, 2) * 0.3, 1);
  }],
  // 3.7 - 7.0  two answering panels: LANCE across the frame, looking right... COLBY, tall, hand hanging loose
  [3.7, 7.0, (t, u, T) => {
    iFill('#000');
    b3Panel(W * 0.08, H * 0.34, W * 0.5, H * 0.24, iseg(t, 0, 0.5), 'l', () => { b3Ink(W * 0.2, H * 0.46, T, 4);
      const hd = iCloseUp('LANCE', 6.5, 1, { ...I3P.look, lean: 0.1 }, W * 0.33 + t * 12, H * 0.5); iEyes(hd, 1, '#7fd8ff', 0.5); });
    b3Panel(W * 0.6, H * 0.08, W * 0.14, H * 0.78, iseg(t, 1.2, 1.7), 'u', () => { iCloseUp('COLBY', 7, -1, { ...I3P.slump, armA: [0.05, 0] }, W * 0.64, H * -0.25, { noScythe: true }); });
    b3Bird(W * 0.3 + Math.sin(T) * 20, H * 0.8, 0.5, b3Flap(T, 10), 1);
  }],
  // 7.0 - 10.2  three panels: Lance's grin, COLBY'S RED EYE opening, Lance's eye
  [7.0, 10.2, (t, u, T) => {
    iFill('#000');
    b3Panel(W * 0.02, H * 0.52, W * 0.32, H * 0.28, iseg(t, 0, 0.4), 'l', () => { iCloseUp('LANCE', 6, 1, I3P.look, W * 0.18, H * 0.68); });
    const ek = iseg(t, 0.9, 1.4);
    b3Panel(W * 0.36, H * 0.12, W * 0.24, H * 0.7, ek, 'd', () => { b3Ink(W * 0.5, H * 0.4, T, 2); const hd = iCloseUp('COLBY', 9, -1, I3P.look, W * 0.5, H * 0.42, { noScythe: true }); iEyes(hd, -1, '#ff2020', iseg(t, 1.6, 2.0), 1.5); });
    b3Panel(W * 0.62, H * 0.18, W * 0.3, H * 0.24, iseg(t, 1.7, 2.1), 'r', () => { const hd = iCloseUp('LANCE', 6, 1, I3P.look, W * 0.77, H * 0.32); });
    b3Bird(W * 0.12, H * 0.22 + Math.sin(T * 2) * 8, 0.55, b3Flap(T, 12), 1);
  }],
  // 10.2 - 13.4  Colby walks away in a panel... the bird grows, beats its wings, and flies straight AT us - a blue wipe
  [10.2, 13.4, (t, u, T) => {
    iFill('#000');
    b3Panel(W * 0.38, H * 0.05, W * 0.24, H * 0.9, iseg(t, 0, 0.4), 'u', () => { iFig('COLBY', W * 0.5, H * 0.9, 3.0, -1, I3P.slump, { still: true, alpha: 1 }); });
    const k = iEase.in(iseg(t, 1.6, 3.1)), s = 0.7 + k * 9;
    b3Bird(lerp(W * 0.7, W * 0.42, k), lerp(H * 0.72, H * 0.5, k), s, b3Flap(T, 8), -1, Math.min(1, 1.2 - k * 0.1));
    if (k > 0.85) iFlash('#3aa0ff', (k - 0.85) / 0.15);
  }],
  // 13.4 - 17.8  THE LOGO - floating on a bright sky, clouds drifting under it
  [13.4, 17.8, (t, u, T) => {
    i2Sky(['#0a4ac0', '#3a8ae8', '#bfe0ff']);
    iCloudBank(H * 0.86, 1.1, T, 30, 121, ['#ffffff', '#e8f4ff', '#c8e0fa'], 14, 1);
    iFlash('#3aa0ff', 1 - iseg(t, 0, 0.4));
    iLogo(W / 2, H * 0.42, 1 + u * 0.04, iseg(t, 0.1, 0.5), 1.1);
  }],
  // 17.8 - 18.4  LANCE blurs past - right in our face
  [17.8, 18.4, (t, u, T) => {
    i2Blur(['#5aa8f0', '#ffd24a', '#ff8a2a'], 0.2, T, 3);
    iCloseUp('LANCE', 9, 1, b3Run(T * 12, 0.5), lerp(W * 0.1, W * 0.7, u), H * 0.45, { alpha: 0.95 });
  }],
  // 18.4 - 19.0  his LEAP, close - legs tucked, over the green
  [18.4, 19.0, (t, u, T) => {
    iFill('#3a8a3a'); b3Forest(W / 2, H / 2, 2.2, T, false); iStreaks(0.6, 30, '#ffffff', 0.4, T, 122, 400, 4);
    iFig('LANCE', lerp(W * 0.3, W * 0.7, u), H * 1.2, 6.5, 1, IP.leap, { still: true });
  }],
  // 19.0 - 20.0  from HIGH above - the forest, a tiny figure leaping out over it... into cloud
  [19.0, 20.0, (t, u, T) => {
    b3Forest(W / 2, H / 2, 0.6 + u * 0.15, T, false);
    iFig('LANCE', W * 0.6 + u * 40, H * 0.46, 0.6, 1, IP.leap, { still: true });
    iFlash('#ffffff', iseg(t, 0.5, 1.0) * 0.95);
  }],
  // 20.0 - 24.9  FALLING - Lance head-first through the sky, clouds tearing up past him
  [20.0, 24.9, (t, u, T) => {
    i2Sky(['#0a3ab0', '#3a8ae8', '#cfe8ff']);
    b3Fall(T, 1.3);
    const sw = Math.sin(T * 1.4) * 0.12;
    iFig('LANCE', W * 0.5 + Math.sin(T * 0.9) * 40, H * 0.5 + Math.sin(T * 1.7) * 10, 3.2, 1, { ...I3P.dive, legA: [0.12 + 0.08 * Math.sin(T * 5), 0.1], legB: [-0.12 - 0.08 * Math.sin(T * 5), 0.1] }, { rot: Math.PI + sw });
    for (const [a, b] of [[1.4, 2.0], [3.5, 4.1]]) { const k = iseg(t, a, b); if (k > 0 && k < 1) iFlash('#ffffff', Math.sin(k * Math.PI) * 0.92); }
  }],
  // 24.9 - 28.5  RIVALS - the screen split: Lance in red fox chakra, Colby in the dark blue - falling, facing off
  [24.9, 28.5, (t, u, T) => {
    iGrad([[0, '#4a0a0a'], [1, '#c83a2a']]);
    ctx.save(); ctx.beginPath(); ctx.moveTo(W * 0.62, -OY); ctx.lineTo(W + OX, -OY); ctx.lineTo(W + OX, H + OY); ctx.lineTo(W * 0.42, H + OY); ctx.clip();
    iGrad([[0, '#0a1430'], [1, '#2a4a8a']]); iMotes(30, '#9fd0ff', 0.6, T, 123, -40, -120, 3);
    { const d = iEase.io(u) * 40, cx = W * 0.78 - d, cy = H * 0.84 + Math.sin(T * 1.3) * 10;   // COLBY: diving in from the right, knee up, his fist drawn back - drifting at the line
      iAura(cx, cy, 4, '#3a6aff', T, 0.7);
      iFig('COLBY', cx, cy, 4, -1, I3P_RIVALS.rivalC, { noScythe: true, glow: '#3a6aff', blur: 30, rot: -0.1 + Math.sin(T * 1.3) * 0.04 }); }
    ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.moveTo(-OX, -OY); ctx.lineTo(W * 0.62, -OY); ctx.lineTo(W * 0.42, H + OY); ctx.lineTo(-OX, H + OY); ctx.clip();
    iMotes(30, '#ffb07a', 0.6, T, 124, 40, -120, 3);
    { const d = iEase.io(u) * 40, lx = W * 0.2 + d, ly = H * 0.88 + Math.sin(T) * 10;   // LANCE: lunging in from the left, reaching, the other fist cocked - the fox chakra streaming off him
      iAura(lx, ly, 4, '#ff3a1a', T, 0.8);
      iFig('LANCE', lx, ly, 4, 1, iMovePose('LANCE', 'dashAttack', 'strike'), { ...b3Red, rot: 0.12 + Math.sin(T) * 0.04 }); }
    ctx.restore();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(W * 0.62, -OY); ctx.lineTo(W * 0.42, H + OY); ctx.stroke();
    const k = iseg(t, 3.0, 3.6); for (let i = 0; i < 8 * k; i++) b3Bird(W * 0.9 - i * 90 * k, H * (0.2 + (i % 4) * 0.2), 0.8 + i * 0.1, b3Flap(T + i, 12), -1, 1);   // (the birds come)
  }],
  // 28.5 - 29.5  a flock of blue birds BURSTS across the screen
  [28.5, 29.5, (t, u, T) => {
    iGrad([[0, '#0a2a6a'], [1, '#2a6ad8']]);
    for (let i = 0; i < 26; i++) { const ph = (u * 1.4 + ih(i, 125) * 0.6), x = W * 1.2 - ph * W * 1.6 + ih(i, 126) * 200, y = H * (0.1 + 0.8 * ih(i, 127)) + Math.sin(T * 4 + i) * 30;
      b3Bird(x, y, 0.8 + ih(i, 128) * 2.2, b3Flap(T + i, 14), -1, 1); }
    iFlash('#bfe8ff', Math.max(0, iseg(t, 0.7, 1.0)) * 0.9);
  }],
  // 29.5 - 33.0  HAILIE - in a pale green haze, turning to look back at us
  [29.5, 33.0, (t, u, T) => {
    iGrad([[0, '#e0f0d0'], [1, '#9ec89a']]); iCloudBank(H * 0.5, 1.2, T, 14, 131, ['#f4fff0', '#d8f0cc', '#b8d8b0'], 12, 0.7);
    iFlash('#bfe8ff', 1 - iseg(t, 0, 0.4));
    const k = iEase.io(iseg(t, 1.2, 2.2));
    iCloseUp('HAILIE', 6.0, k < 0.5 ? -1 : 1, I3P.look, W * (0.6 - u * 0.04), H * 0.34);
  }],
  // 33.0 - 35.0  THE TEAM at the sunset wall - Aiden shadowboxing, Hunter pushing off the wall and cracking his knuckles, Colten revving up
  [33.0, 35.0, (t, u, T) => {
    b3Wall(true); const pan = u * 60;
    const hk = iEase.out(iseg(t, 0.5, 0.9));
    iFig('HUNTER', W * 0.18 - pan + hk * 40, H * 0.95, 3.0, 1, iLerpPose(I3P.lean, IP.flex, hk));
    if (hk >= 1 && Math.floor(t * 4) % 2) i2Hit(W * 0.18 - pan + 40 + 60, H * 0.95 - 210, 22, '#ffffff', (t * 4) % 1);
    const c = i2Combo('AIDEN', W * 0.44 - pan, H * 0.95, 2.9, 1, ['jab', 'jab2', 'jab', 'roundhouse'], t, 0.42, { lunge: 10, ghost: true });
    if (c.hk > 0 && c.hk < 0.5) iStreaks(0, 6, '#ffffff', 0.4 * (1 - c.hk * 2), T, 136, 120, 2);
    const rv = Math.sin(T * 40) * 2 * iseg(t, 0.8, 1.0);
    iFig('COLTEN', W * 0.8 - pan + rv, H * 0.95, 2.8, -1, iLerpPose(I3P.lean, IP.charge, iEase.out(iseg(t, 0.6, 1.0))));
    if (t > 1.0) { iMotes(14, '#ffd24a', 0.9, T, 137, -260, -160, 3); iGlow(W * 0.72 - pan, H * 0.7, 60, '#ffb04a', 0.4 + 0.2 * Math.sin(T * 30)); }
  }],
  // 35.0 - 36.5  SEVON - in the green haze, eyes closed... then open
  [35.0, 36.5, (t, u, T) => {
    b3Wall(false);
    const hd = iCloseUp('SEVON', 5.0, -1, IP.cross, W * 0.58, H * 0.34); iEyes(hd, -1, '#ff8a1a', iseg(t, 0.9, 1.2), 1);
  }],
  // 36.5 - 39.0  THE OLD MAN and THE FLAME KING - under a high blue sky, then the sun going down
  [36.5, 39.0, (t, u, T) => {
    const w = iseg(t, 1.2, 1.6);
    i2Sky(['#2a6ad8', '#6aaaf0', '#d8ecff']); iCloudBank(H * 0.8, 1, T, 20, 132, undefined, 12, 1);
    if (w > 0) { ctx.save(); ctx.globalAlpha = w; b3Wall(true); ctx.restore(); }
    iFig('OLDMAN', W * 0.3 + u * 30, H * 1.12, 4.2, 1, IP.cross); iFig('FLAMEKING', W * 0.7 + u * 30, H * 1.12, 4.2, -1, iIdle('FLAMEKING'));
  }],
  // 39.0 - 41.0  over the forest and the lake - Lance a speck, bounding across the treetops
  [39.0, 41.0, (t, u, T) => {
    b3Forest(W / 2 - u * 120, H / 2, 0.8, T, true);
    const x = W * 0.55 + u * 160, y = H * 0.4 - Math.abs(Math.sin(T * 6)) * 20;
    iFig('LANCE', x, y, 0.75, 1, b3Run(T * 14), { still: true });
  }],
  // 41.0 - 45.0  THE SKY - Lance bounding across it: a close kick-off, a cloud, a flying leap, another, a spin
  [41.0, 45.0, (t, u, T) => {
    i2Sky(['#0a4ac0', '#3a8ae8', '#d8ecff']); iCloudBank(H * 0.95, 1.2, T, 60, 133, undefined, 14, 0.9); iStreaks(0, 24, '#ffffff', 0.3, T, 134, 400, 3);
    if (t < 1.0) iFig('LANCE', W * 0.5, H * 1.5 - iEase.out(t) * 260, 5, 1, IP.flyUp, { still: true });
    else if (t < 2.5) { const k = iseg(t, 1.3, 2.5); iFig('LANCE', lerp(W * 0.2, W * 0.75, k), H * 0.75 - Math.sin(k * Math.PI) * 220, 3.2, 1, iLerpPose(IP.leap, IP.fly, k), { still: true }); }
    else { const k = iseg(t, 2.8, 4.0); iFig('LANCE', lerp(W * 0.25, W * 0.7, k), H * 0.85 - Math.sin(k * Math.PI) * 160, 3.6, 1, IP.leap, { still: true, rot: k * 0.8 }); }
    for (const [a, b] of [[0.9, 1.4], [2.4, 2.9]]) { const k = iseg(t, a, b); if (k > 0 && k < 1) iFlash('#ffffff', Math.sin(k * Math.PI) * 0.9); }
  }],
  // 45.0 - 45.5  his FACE - set, eyes forward
  [45.0, 45.5, (t, u, T) => {
    i2Sky(['#2a7ae0', '#6ab0f0', '#d8ecff']); iSpeedLines(W * 0.3, H * 0.5, 40, '#ffffff', 0.4, 300, T, 135);
    const hd = iCloseUp('LANCE', 11, -1, I3P.look, W * 0.45 + u * 30, H * 0.45); iEyes(hd, -1, '#7fd8ff', 0.6);
  }],
  // 45.5 - 47.0  THE VILLAINS - Colbalias, close, his red eye on rainbow light
  [45.5, 47.0, (t, u, T) => {
    b3Psy(T, 1);
    const hd = iCloseUp('COLBALIAS', 7.5, 1, I3P.look, W * (0.42 + u * 0.06), H * 0.42); iEyes(hd, 1, '#ff2020', 1, 1.4);
  }],
  // 47.0 - 49.5  THE FLAME KING vs HUNTER - fireballs; Hunter vaults one, slides under the next, comes up with an uppercut into
  // the King's guard - the King shoves him off, swings back, Hunter blocks; they spring apart
  [47.0, 49.5, (t, u, T) => {
    b3Psy(T, 2);
    const g = H * 1.02, s = 3.1, FX = [[1.55, W * 0.62, H * 0.5, 'clash', 1.2, '#ffb04a'], [1.95, W * 0.47, H * 0.56, 'clash', 1, '#7fff9a']];
    b3Fireball(t, 0.45, 0.95, W * 0.66, H * 0.62, W * 0.0, H * 0.62); b3Fireball(t, 0.95, 1.35, W * 0.66, H * 0.84, W * 0.1, H * 0.84);
    b3Punch(t, FX);
    b3Fighter('FLAMEKING', t, [[0, W * 0.75, g, IP.charge], [0.3, W * 0.75, g, b3M('FLAMEKING', 'neutralRanged', 'wind')], [0.45, W * 0.74, g, b3M('FLAMEKING', 'neutralRanged')],
      [0.8, W * 0.75, g, b3M('FLAMEKING', 'neutralRanged', 'wind')], [0.95, W * 0.74, g, b3M('FLAMEKING', 'neutralRanged')], [1.4, W * 0.72, g, I3P.block],
      [1.62, W * 0.8, g, I3P.block], [1.78, W * 0.74, g, b3M('FLAMEKING', 'sideGround', 'wind')], [1.95, W * 0.6, g, b3M('FLAMEKING', 'sideGround')],
      [2.2, W * 0.82, g, IP.ready, { arc: 90 }], [2.5, W * 0.82, g, IP.ready]], s, { f: -1, fig: { glow: '#ff8a1a' } });
    b3Fighter('HUNTER', t, [[0, W * 0.12, g, IP.ready], [0.55, W * 0.14, g, IP.charge], [0.95, W * 0.36, g, IP.leap, { arc: 210 }], [1.0, W * 0.38, g, I3P.land],
      [1.3, W * 0.52, g, I3P.duck], [1.4, W * 0.54, g, b3M('HUNTER', 'upGround', 'wind')], [1.55, W * 0.55, g, b3M('HUNTER', 'upGround')],
      [1.7, W * 0.44, g, I3P.sway], [1.9, W * 0.42, g, I3P.block], [2.05, W * 0.36, g, I3P.block], [2.3, W * 0.18, g, IP.ready, { arc: 90 }], [2.5, W * 0.18, g, IP.ready]], s, { f: 1, aura: t > 1.3 ? '#4dff6a' : null });
    ctx.restore(); b3Fx(t, FX);
  }],
  // 49.5 - 51.0  LANCE vs COLBALIAS - Lance's dash kick, Colbalias ducks it; his uppercut, Lance blocks and is thrown up;
  // they meet in the air - kick against cross - and the slash wipes the frame
  [49.5, 51.0, (t, u, T) => {
    b3Psy(T, 3);
    const g = H * 1.02, s = 3.1, FX = [[0.38, W * 0.6, H * 0.46, 'whiff', 1.2], [0.66, W * 0.56, H * 0.5, 'clash', 1.1, '#ff6a6a'], [1.08, W * 0.52, H * 0.34, 'clash', 1.6, '#c8a0ff']];
    b3Punch(t, FX);
    b3Fighter('COLBALIAS', t, [[0, W * 0.7, g, IP.ready], [0.3, W * 0.7, g, I3P.duck], [0.45, W * 0.68, g, b3M('COLBALIAS', 'upGround', 'wind')], [0.62, W * 0.62, g, b3M('COLBALIAS', 'upGround')],
      [0.82, W * 0.66, g, b3M('COLBALIAS', 'hellCross', 'wind')], [1.05, W * 0.58, g - 140, b3M('COLBALIAS', 'hellCross'), { arc: 120 }], [1.5, W * 0.62, g - 140, b3M('COLBALIAS', 'hellCross')]], s, { f: -1, fig: { glow: '#ff2030' } });
    b3Fighter('LANCE', t, [[0, W * 0.08, g, b3Run(0)], [0.25, W * 0.4, g, b3M('LANCE', 'dashAttack')], [0.38, W * 0.48, g, b3M('LANCE', 'highKick')],
      [0.5, W * 0.46, g, I3P.block], [0.66, W * 0.48, g, I3P.block], [0.85, W * 0.3, g - 200, I3P.block, { arc: 60, rot: -0.5 }],
      [1.05, W * 0.44, g - 200, b3M('LANCE', 'fair'), { rot: 0 }], [1.5, W * 0.42, g - 200, b3M('LANCE', 'fair')]], s, { f: 1, aura: '#7fd8ff' });
    ctx.restore(); b3Fx(t, FX);
    const k = iseg(t, 1.1, 1.5); if (k > 0) { iSlash(W * 0.5, H * 0.5, 500, -2.2, -2.2 + k * 4, '#fff0e0', 1); iFlash('#fff4e8', k * k); }
  }],
  // 51.0 - 55.0  PURPLE DUSK - Colbalias in front, unwinding... Lance behind him, head down
  [51.0, 55.0, (t, u, T) => {
    iGrad([[0, '#1a0a3a'], [0.6, '#5a3a8a'], [1, '#2a1a4a']]);
    ctx.fillStyle = 'rgba(10,0,20,0.5)'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(ih(i, 151) * W, H * 0.2 + ih(i, 152) * H * 0.3, 180, 300, 0.2, 0, Math.PI * 2); ctx.fill(); }
    iFlash('#fff4e8', 1 - iseg(t, 0, 0.3));
    iCloseUp('LANCE', 7.5, 1, I3P.slump, W * 0.7, H * 0.3 + Math.sin(T) * 4);
    const k = iEase.io(iseg(t, 1.4, 2.2)), pz = iLerpPose(I3P.look, IP.charge, iseg(t, 2.6, 3.4));
    const hd = iCloseUp('COLBALIAS', 6.4, k < 0.5 ? -1 : 1, pz, W * 0.36, H * 0.36);
    iEyes(hd, k < 0.5 ? -1 : 1, '#ff2020', iseg(t, 2.2, 2.6), 1.2);
    if (t > 2.6) { const a = iseg(t, 2.6, 3.4); iGlow(W * 0.38, H * 0.82, 200, '#b0001a', 0.5 * a); }
  }],
  // 55.0 - 57.1  COLBALIAS vs LANCE in the dusk - his flurry, Lance parrying every hit and giving ground... the hook kick,
  // Lance ducks it - and comes UP: the uppercut lands, Colbalias flips away and lands in a crouch; they square up
  [55.0, 57.1, (t, u, T) => {
    iGrad([[0, '#2a1a4a'], [1, '#5a3a8a']]);
    for (let i = 0; i < 4; i++) iSlash(W * 0.5, H * 0.55, 260 + i * 70, -3 + T * 3 + i, -2.2 + T * 3 + i, i % 2 ? '#ffffff' : '#d8c8ff', 0.35);
    const g = H * 1.02, s = 3.2;
    const FX = [[0.18, W * 0.5, H * 0.52, 'clash', 0.8, '#ff6a6a'], [0.38, W * 0.47, H * 0.5, 'clash', 0.8, '#ff6a6a'], [0.58, W * 0.44, H * 0.48, 'clash', 0.9, '#ff6a6a'],
      [0.9, W * 0.46, H * 0.45, 'whiff', 1.2, '#ffffff'], [1.12, W * 0.5, H * 0.42, 'hit', 1.4, '#7fd8ff']];
    b3Punch(t, FX);
    b3Fighter('COLBALIAS', t, [[0, W * 0.66, g, b3M('COLBALIAS', 'jab', 'wind')], [0.18, W * 0.6, g, b3M('COLBALIAS', 'jab')], [0.28, W * 0.6, g, b3M('COLBALIAS', 'jab2', 'wind')],
      [0.38, W * 0.56, g, b3M('COLBALIAS', 'jab2')], [0.48, W * 0.56, g, b3M('COLBALIAS', 'jab3', 'wind')], [0.58, W * 0.53, g, b3M('COLBALIAS', 'jab3')],
      [0.75, W * 0.56, g, b3M('COLBALIAS', 'hookKick', 'wind')], [0.9, W * 0.53, g, b3M('COLBALIAS', 'hookKick')], [1.12, W * 0.54, g, IP.hurt],
      [1.55, W * 0.84, g, I3P.land, { arc: 230, rot: Math.PI * 2 }], [1.75, W * 0.86, g, I3P.land], [2.1, W * 0.84, g, IP.ready]], s, { f: -1, fig: { glow: '#ff2030' }, aura: t > 1.6 ? '#b0001a' : null });
    b3Fighter('LANCE', t, [[0, W * 0.4, g, IP.ready], [0.18, W * 0.39, g, I3P.block], [0.28, W * 0.37, g, IP.ready], [0.38, W * 0.36, g, I3P.block], [0.48, W * 0.34, g, IP.ready],
      [0.58, W * 0.33, g, I3P.block], [0.82, W * 0.34, g, I3P.duck], [0.98, W * 0.38, g, b3M('LANCE', 'upGround', 'wind')], [1.12, W * 0.42, g, b3M('LANCE', 'upGround')],
      [1.5, W * 0.4, g, b3M('LANCE', 'upGround')], [2.1, W * 0.3, g, IP.ready]], s, { f: 1, aura: t > 0.9 ? '#7fd8ff' : null });
    ctx.restore(); b3Fx(t, FX);
    if (t < 0.25) iFlash('#ffffff', 0.8 * (1 - t / 0.25));
  }],
  // 57.1 - 57.6  a hard ZOOM through brown speed lines
  [57.1, 57.6, (t, u, T) => { iGrad([[0, '#4a2a1a'], [1, '#8a5a3a']]); iSpeedLines(W / 2, H / 2, 90, '#e8c8a0', 0.7, 60 + u * 300, T, 161, 8); }],
  // 57.6 - 59.5  THE DESERT - Sevon leaps in with an overhead cut; Aiden catches it on crossed blades - a blade-lock, grinding,
  // sparks - and they spring apart
  [57.6, 59.5, (t, u, T) => {
    b3Desert(T);
    const g = H * 0.92, s = 3.2, lock = t > 0.5 && t < 1.25, FX = [[0.5, W * 0.5, H * 0.42, 'clash', 1.7, '#ffd08a'], [1.25, W * 0.5, H * 0.44, 'clash', 1.1, '#9fe0ff']];
    b3Punch(t, FX);
    const jit = lock ? Math.sin(T * 50) * 4 : 0;
    const sv = b3Fighter('SEVON', t, [[0, W * 0.85, g, I3P.blade], [0.15, W * 0.82, g, b3M('SEVON', 'skySlash', 'wind')], [0.5, W * 0.57 + jit, g, b3M('SEVON', 'skySlash'), { arc: 260 }],
      [1.25, W * 0.56 + jit, g, b3M('SEVON', 'skySlash')], [1.55, W * 0.84, g, I3P.land, { arc: 120 }], [1.9, W * 0.84, g, I3P.blade]], s, { f: -1, fig: { glow: '#ff8a1a' } });
    const apz = t < 0.4 ? IP.ready : t < 1.25 ? I3P.block : t < 1.55 ? IP.leap : IP.ready;
    const ad = b3Fighter('AIDEN', t, [[0, W * 0.3, g, IP.ready], [0.4, W * 0.4, g, I3P.block], [0.5, W * 0.42 - jit, g, I3P.block], [1.25, W * 0.43 - jit, g, I3P.block],
      [1.55, W * 0.14, g, IP.leap, { arc: 150, rot: -Math.PI * 2 }], [1.9, W * 0.16, g, I3P.land]], s, { f: 1 });
    if (lock) { iGlow(W * 0.5, H * 0.42, 90 + 20 * Math.sin(T * 40), '#fff0c0', 0.8); for (let i = 0; i < 6; i++) iBolt(W * 0.5, H * 0.42, W * 0.5 + Math.cos(i + T * 20) * 120, H * 0.42 + Math.sin(i * 2 + T * 20) * 90, '#ffd08a', 2, Math.floor(T * 30) + i, 0.3); }
    ctx.restore(); b3Fx(t, FX);
  }],
  // 59.5 - 63.7  AIDEN vs SEVON - a real exchange: they charge and meet blade on blade; Sevon's sweep, Aiden ducks it; Aiden's
  // low strike, Sevon hops back; Sevon's thrust - Aiden vaults clean over him and turns his roundhouse into Sevon's guard;
  // three fast trades; they leap apart... charge... and PASS through each other - a beat of stillness - and both stagger
  [59.5, 63.7, (t, u, T) => {
    b3Desert(T);
    const g = H * 0.92, s = 3.0, M = (k, w) => b3M('SEVON', k, w), A = (k, w) => b3M('AIDEN', k, w);
    const FX = [[0.45, W * 0.5, H * 0.5, 'clash', 1.2, '#9fe0ff'], [0.7, W * 0.52, H * 0.6, 'whiff', 1.1, '#ffd08a'], [0.95, W * 0.56, H * 0.82, 'whiff', 0.8, '#9fe0ff'],
      [1.9, W * 0.5, H * 0.5, 'clash', 1.3, '#ffd08a'], [2.15, W * 0.48, H * 0.5, 'clash', 0.8, '#9fe0ff'], [2.35, W * 0.5, H * 0.46, 'clash', 0.8, '#ffd08a'], [2.55, W * 0.48, H * 0.52, 'clash', 0.9, '#9fe0ff'],
      [3.45, W * 0.5, H * 0.5, 'clash', 2.0, '#ffffff'], [3.95, W * 0.2, H * 0.5, 'hit', 1.1, '#ffd08a'], [3.95, W * 0.8, H * 0.5, 'hit', 1.1, '#9fe0ff']];
    b3Punch(t, FX);
    const sv = b3Fighter('SEVON', t, [[0, W * 0.9, g, b3Run(T * 14)], [0.35, W * 0.68, g, M('jab', 'wind')], [0.45, W * 0.64, g, M('jab')], [0.6, W * 0.66, g, M('sideGround', 'wind')],
      [0.7, W * 0.64, g, M('sideGround')], [0.85, W * 0.68, g, I3P.sway], [1.05, W * 0.78, g, IP.ready, { arc: 80 }], [1.25, W * 0.74, g, M('dashAttack', 'wind')],
      [1.45, W * 0.42, g, M('dashAttack')], [1.75, W * 0.4, g, M('dashAttack')], [1.9, W * 0.4, g, I3P.block, { f: 1 }], [2.15, W * 0.4, g, M('jab'), { f: 1 }],
      [2.35, W * 0.38, g, I3P.block, { f: 1 }], [2.55, W * 0.4, g, M('jab2'), { f: 1 }], [2.95, W * 0.16, g, IP.ready, { arc: 120, f: 1 }], [3.15, W * 0.15, g, b3Run(1), { f: 1 }],
      [3.45, W * 0.58, g, M('blazingUniverse'), { f: 1, ease: 'lin' }], [3.6, W * 0.8, g, M('blazingUniverse'), { f: 1 }], [3.95, W * 0.8, g, M('blazingUniverse'), { f: 1 }], [4.2, W * 0.8, g, I3P.stagger, { f: 1 }]],
      s, { f: -1, fig: { glow: '#ff8a1a' } });
    const ad = b3Fighter('AIDEN', t, [[0, W * 0.1, g, b3Run(T * 14)], [0.35, W * 0.32, g, A('jab', 'wind')], [0.45, W * 0.36, g, A('jab')], [0.62, W * 0.36, g, I3P.duck],
      [0.8, W * 0.38, g, A('snakeBite', 'wind')], [0.95, W * 0.46, g, A('snakeBite')], [1.25, W * 0.34, g, IP.ready], [1.45, W * 0.3, g, IP.ready],
      [1.75, W * 0.66, g, IP.leap, { arc: 260, rot: Math.PI * 2, f: -1 }], [1.82, W * 0.64, g, A('roundhouse', 'wind'), { f: -1 }], [1.9, W * 0.6, g, A('roundhouse'), { f: -1 }],
      [2.15, W * 0.6, g, A('jab'), { f: -1 }], [2.35, W * 0.62, g, I3P.block, { f: -1 }], [2.55, W * 0.6, g, A('jab2'), { f: -1 }],
      [2.95, W * 0.84, g, IP.ready, { arc: 120, f: -1 }], [3.15, W * 0.85, g, b3Run(1), { f: -1 }], [3.45, W * 0.42, g, A('roundhouse'), { f: -1, ease: 'lin' }],
      [3.6, W * 0.2, g, A('roundhouse'), { f: -1 }], [3.95, W * 0.2, g, A('roundhouse'), { f: -1 }], [4.2, W * 0.2, g, I3P.stagger, { f: -1 }]], s, { f: 1 });
    if (t > 3.45 && t < 3.95) { const k = iseg(t, 3.45, 3.6); iStreakTrail(W * 0.2, H * 0.55, W * 0.8, H * 0.5, '#ffffff', 0.7 * (1 - iseg(t, 3.6, 3.95)), 30 * k); }
    ctx.restore(); b3Fx(t, FX);
    if (t > 3.6 && t < 3.95) iFlash('#000000', 0.25);   // (the beat of stillness)
  }],
  // 63.7 - 69.8  NIGHT - the whole crew from behind, still, as lantern lights stream through the trees
  [63.7, 69.8, (t, u, T) => {
    b3Night(T, iseg(t, 2.6, 3.4));
    { const g = ctx.createLinearGradient(0, H * 0.45, 0, H); g.addColorStop(0, 'rgba(90,130,180,0)'); g.addColorStop(0.6, 'rgba(90,130,180,0.55)'); g.addColorStop(1, 'rgba(60,90,140,0.3)'); ctx.fillStyle = g; ctx.fillRect(-OX, H * 0.45, SW, H); }
    const crew = ['HUNTER', 'OLDMAN', 'HAILIE', 'LANCE', 'COLTEN', 'AIDEN', 'SEVON', 'FLAMEKING'];
    crew.forEach((ch, i) => iFig(ch, W * (0.08 + i * 0.12), H * 1.06, 2.6 + (i % 2) * 0.2, i < 4 ? 1 : -1, iIdle(ch), { tint: '#0a1018', still: true }));
    iFlash('#000000', 1 - iseg(t, 0, 0.5));
    if (t > 5.4) iFlash('#000000', iseg(t, 5.4, 6.1));
  }],
  // 69.8 - 71.5  THE ENEMY on the rocks - a row of Colbalias clones in the wind, red eyes
  [69.8, 71.5, (t, u, T) => {
    i2Sky(['#0a3ab0', '#3a7ad8', '#9cc8f0']);
    ctx.fillStyle = '#4a4a5a'; ctx.beginPath(); ctx.moveTo(-OX, H + OY); ctx.lineTo(-OX, H * 0.6); ctx.lineTo(W * 0.2, H * 0.52); ctx.lineTo(W * 0.5, H * 0.66); ctx.lineTo(W * 0.8, H * 0.58); ctx.lineTo(W + OX, H * 0.7); ctx.lineTo(W + OX, H + OY); ctx.fill();
    ctx.fillStyle = '#6a6a7a'; ctx.beginPath(); ctx.moveTo(-OX, H * 0.6); ctx.lineTo(W * 0.2, H * 0.52); ctx.lineTo(W * 0.3, H * 0.6); ctx.fill();
    for (let i = 0; i < 5; i++) { const x = W * (0.12 + i * 0.19), y = H * (0.62 + (i % 2) * 0.08) + 120, s = 1.8 + (i % 3) * 0.2;
      iFig('COLBALIAS', x - u * 40, y, s, i < 3 ? 1 : -1, IP.cross, { still: true }); iEyes(iHead('COLBALIAS', x - u * 40, y, s, i < 3 ? 1 : -1, IP.cross), i < 3 ? 1 : -1, '#ff2020', 0.9); }
  }],
  // 71.5 - 72.8  COLBY - blade out, standing alone in front of them
  [71.5, 72.8, (t, u, T) => {
    i2Sky(['#0a3ab0', '#3a8ae8', '#cfe8ff']); iCloudBank(H * 0.9, 1, T, 20, 171, undefined, 12, 1);
    iFig('COLBY', W * 0.4 + u * 30, H * 1.05, 3.8, 1, iMovePose('COLBY', 'scythe2', 'wind'), { glow: '#3a6aff', blur: 20 });
    iFig('COLBALIAS', W * 0.85, H * 0.9, 1.4, -1, IP.cross, { alpha: 0.6 });
  }],
  // 72.8 - 74.5  COLBY from behind - he turns his head, the red eye catching the light
  [72.8, 74.5, (t, u, T) => {
    i2Sky(['#0a3ab0', '#3a8ae8', '#cfe8ff']); iCloudBank(H * 0.95, 1, T, 20, 172, undefined, 12, 1);
    const k = iEase.io(iseg(t, 0.4, 1.0)), hd = iCloseUp('COLBY', 8, k < 0.5 ? -1 : 1, I3P.look, W * 0.5, H * 0.45, { noScythe: true });
    iEyes(hd, k < 0.5 ? -1 : 1, '#ff2020', iseg(t, 0.9, 1.2), 1.5);
  }],
  // 74.5 - 75.5  just the sky
  [74.5, 75.5, (t, u, T) => { i2Sky(['#0a3ab0', '#3a8ae8', '#cfe8ff']); iCloudBank(H * 0.95 - u * 40, 1, T, 20, 173, undefined, 12, 1); }],
  // 75.5 - 77.0  LANCE - head bowed in the wind... and he lifts it
  [75.5, 77.0, (t, u, T) => {
    i2Sky(['#0a3ab0', '#3a8ae8', '#cfe8ff']); iCloudBank(H * 0.95, 1, T, 20, 174, undefined, 12, 1); iStreaks(0, 16, '#ffffff', 0.3, T, 175, 300, 2);
    const k = iEase.io(iseg(t, 0.5, 1.3)); iCloseUp('LANCE', 8, 1, iLerpPose({ ...I3P.slump, lean: 0.6 }, I3P.look, k), W * 0.4 + k * 40, H * (0.62 - k * 0.15));
  }],
  // 77.0 - 79.5  a BLUE FEATHER drifting down the sky... a hand reaches up and catches it
  [77.0, 79.5, (t, u, T) => {
    i2Sky(['#0a3ab0', '#2a7ae0', '#9cc8f0']); iCloudBank(H * 0.9, 1, T, 16, 176, undefined, 12, 0.9);
    const pz = iLerpPose(I3P.look, I3P.reach, iEase.out(iseg(t, 0.9, 1.6))), fx = W * 0.32, fy = H * 1.5;
    const hd = iHand('LANCE', fx, fy, 5.5, 1, I3P.reach);
    const k = iseg(t, 0, 1.8), x = lerp(W * 0.7, hd.x, iEase.io(k)) + Math.sin(T * 3) * 30 * (1 - k), y = lerp(-H * 0.1, hd.y - 30, iEase.out(k));
    iFig('LANCE', fx, fy, 5.5, 1, pz, { still: true });
    b3Feather(x, y, 0.9, Math.sin(T * 2.4) * 0.6 * (1 - k) + 0.3, 1);
  }],
  // 79.5 - 87.0  THE LAKE - Lance alone on the still water; he straightens, looks up... and the camera tilts up into the sky
  [79.5, 87.0, (t, u, T) => {
    const tilt = iEase.io(iseg(t, 4.0, 7.5)) * H * 1.4;
    b3Lake(tilt, T);
    const k = iEase.io(iseg(t, 1.0, 2.4)), pz = iLerpPose({ ...I3P.slump, lean: 0.7 }, { ...I3P.look, lean: -0.1 }, k);
    ctx.save(); ctx.translate(0, tilt);
    iFig('LANCE', W * 0.48, H * 0.82, 1.4, 1, pz);
    { const wy = H * 0.82 + 7;   // (his REFLECTION: mirrored at the soles of his feet, clipped to the water, a little squashed - never overlapping his legs)
      ctx.save(); ctx.beginPath(); ctx.rect(-OX, wy, SW, SH); ctx.clip(); ctx.translate(W * 0.48, wy); ctx.scale(1, -0.7); ctx.translate(-W * 0.48, -wy); iFig('LANCE', W * 0.48, wy, 1.4, 1, pz, { still: true, alpha: 0.28 }); ctx.restore();
      ctx.strokeStyle = 'rgba(220,240,255,0.55)'; ctx.lineWidth = 2; for (let i = 0; i < 6; i++) { const yy = wy + 8 + i * 11, w = 30 - i * 2 + Math.sin(T * 3 + i) * 4; ctx.beginPath(); ctx.moveTo(W * 0.48 - w, yy); ctx.lineTo(W * 0.48 + w, yy); ctx.stroke(); } }   // (ripples breaking it up)
    iRing(W * 0.48, H * 0.82, 30 + ((T * 30) % 60), 2, '#ffffff', 0.5);
    ctx.restore();
  }],
  // 87.0 - 89.0  the SKY, a sun flare... and the LOGO
  [87.0, 89.0, (t, u, T) => {
    b3Lake(H * 1.4, T);
    i2Flare(W * 0.5, H * 0.18, iseg(t, 0, 0.8));
    iLogo(W / 2, H * 0.5, 1 + u * 0.03, iseg(t, 0.3, 0.9), 1.0);
    iFlash('#000000', iseg(t, 1.6, 2.0));
  }],
];
const I3_SHAKE = [[13.4, 0.3, 8], [49.9, 0.5, 10], [55.0, 0.4, 12], [57.6, 0.6, 10], [60.7, 3.0, 4]];
INTROS.push({ id: 'bluebird', src: I3.src, len: I3.len, scenes: I3_SCENES, shake: I3_SHAKE });
