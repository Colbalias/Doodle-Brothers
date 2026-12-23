// ============================================================================
// INTRO 11 - "GRAND TOUR": our homage to the Dragon Ball GT English opening, cut shot for shot on the (bass-boosted) song.
// LANCE JR is the kid on the adventure, LANCE is who he grows into, SEVON and HAILIE travel with him. COLBALIAS is the
// villain, HUNTER the giant, CAPTAIN HEEL (Aiden) the schemer with the balls. It ends on DOODLE BROTHERS on a GT-style bolt.
//    0.0 the seven balls -> the red dragon's eye      27.9 Captain Heel's treasure -> the dragon rises -> rockets
//    9.4 the scream (choir) -> the beam               38.0 the one-on-ones -> Colbalias sweats -> the green blast
//   16.0 the villains / the kid goes gold             44.5 three hands, three ki balls -> 47.6 the dragon -> the whole cast
//   19.6 Sevon ignites (choir) -> Colbalias fires     52.4 the last charge (choir) -> LANCE's red beam -> THE LOGO
// (Loads after the other intros: uses the kits in 20-, 23-, 27- and 31-.)
// ============================================================================
const R12 = { len: 64.06 };
const g12 = {};
// SUPER SAIYAN GOD for iFig (the intro kit has no flag for it)
let G12GOD = false;
{ const df = drawFigure; drawFigure = function (fig, o) { return df(G12GOD ? { ...fig, ssg: true, lanceForm: SSG_FORM, transformed: true } : fig, o); }; }
const g12God = fn => { G12GOD = true; try { return fn(); } finally { G12GOD = false; } };
// the RED DRAGON: the ink dragon's own drawing, repainted
const g12Dragon = (0, eval)('(' + introDragon.toString().replace(/#2e8f2a/g, '#d3202a').replace(/#3aa636/g, '#e8434a').replace(/#1d5a1a/g, '#c99a1e').replace(/#0c2410/g, '#3a0508').replace(/#163a14/g, '#b81a20').replace(/#5aff6a/g, '#ff6a3a').replace(/#c81e1e/g, '#8a1218').replace(/#ff2222/g, '#4ae8ff').replace(/rgba\(10,40,10/g, 'rgba(70,0,0').replace(/#c9a25a/g, '#e0b83a') + ')');

const GOLD = '#ffd23f', JRS = 0.8;
const SSJ = { lf: 1, tf: true, glow: GOLD, blur: 26, still: true };
const gP = {
  up: pose({ lean: -0.12, bob: -10, armA: [0.95, -1.5], armB: [-0.95, 1.5], legA: [0.62, 0.35], legB: [-0.62, 0.35] }),   // fists clenched low, screaming
  fall: pose({ lean: 0.25, bob: 0, armA: [2.2, -0.3], armB: [-2.0, 0.4], legA: [0.9, 1.0], legB: [-0.5, 1.0] }),
  offer: pose({ lean: 0.1, bob: 0, armA: [1.7, 0], armB: [-1.6, 0.3], legA: [0.9, 0.9], legB: [-0.6, 0.9] }),
  dive: pose({ lean: 0.9, bob: 0, armA: [2.4, 0], armB: [-1.2, 0], legA: [-0.7, 0.4], legB: [-1.1, 0.5] }),
  shield: pose({ lean: -0.15, bob: -16, armA: [1.9, -1.2], armB: [0.8, -1.7], legA: [0.9, 0.9], legB: [-0.7, 0.4] }),
  behind: pose({ lean: 0.25, bob: -10, armA: [-0.9, -0.5], armB: [-1.1, -0.45], legA: [0.9, 0.7], legB: [-0.8, 0.35] }),   // both hands cupped at the hip
};
const gz = (z, x, y, fn) => { ctx.save(); ctx.translate(x, y); ctx.scale(z, z); ctx.translate(-x, -y); fn(); ctx.restore(); };
const gFace = (ch, T, o = {}) => i2Close(ch, T, { ...o, hx: (o.hx ?? W / 2) + (o.shake ? (ih(Math.floor(T * 30), 3) - 0.5) * o.shake : 0) });
// a tapered BEAM of ki: from (x0,y0) width w0 to (x1,y1) width w1
function gBeam(x0, y0, x1, y1, w0, w1, col, T, a = 1) {
  const L = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / L, ny = (x1 - x0) / L, wob = 1 + 0.05 * Math.sin(T * 70);
  ctx.save(); ctx.globalAlpha = a;
  for (const [k, c, b] of [[1.35, col, 50], [1, '#ffffff', 20]]) {
    ctx.shadowColor = col; ctx.shadowBlur = b; ctx.fillStyle = c; ctx.globalAlpha = a * (c === col ? 0.6 : 1);
    ctx.beginPath(); ctx.moveTo(x0 + nx * w0 * k / 2, y0 + ny * w0 * k / 2); ctx.lineTo(x1 + nx * w1 * k * wob / 2, y1 + ny * w1 * k * wob / 2);
    ctx.arc(x1, y1, w1 * k * wob / 2, Math.atan2(ny, nx), Math.atan2(-ny, -nx), true); ctx.lineTo(x0 - nx * w0 * k / 2, y0 - ny * w0 * k / 2); ctx.fill();
  }
  ctx.restore();
}
const gAura = (x, y, s, T, a = 1, o = {}) => iAura(x, y, s, '#ffb81a', T, a, { normal: true, inner: '#ffe45a', ...o });   // GOLD that stays gold on a bright sky
function gOrb(x, y, r, col, T) {   // a solid ball of ki
  iGlow(x, y, r * 2.4, col, 0.9, false); ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = 40; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r * (1 + 0.03 * Math.sin(T * 60)), 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.arc(x, y, r * 0.72, 0, 7); ctx.fill(); ctx.restore();
}
function gSky(T, c = ['#1450b4', '#3f97e6', '#bfe6ff'], sp = 60, seed = 40) {
  iGrad([[0, c[0]], [0.6, c[1]], [1, c[2]]]);
  ctx.save(); ctx.fillStyle = '#fff';
  for (let i = 0; i < 9; i++) { const x = ((ih(i, seed) * 1700 + T * sp) % 1700 + 1700) % 1700 - 210, y = H * (0.08 + ih(i, seed + 1) * 0.8), w = 90 + ih(i, seed + 2) * 150; ctx.globalAlpha = 0.35;
    for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.ellipse(x + (k - 1.5) * w * 0.5, y - (k % 2) * 14, w * 0.45, 20 + k * 4, -0.12, 0, 7); ctx.fill(); } }
  ctx.restore();
}
function gCliffs(open = 0.32, seed = 5) {   // rock walls either side
  for (const sg of [-1, 1]) { for (let l = 0; l < 2; l++) { ctx.fillStyle = ['#6a4426', '#3c2414'][l]; ctx.beginPath(); ctx.moveTo(W / 2 + sg * 900, -80);
      for (let k = 0; k <= 12; k++) { const u = k / 12; ctx.lineTo(W / 2 + sg * (W * (open + 0.12 * (1 - u)) + l * 60 + (ih(k, seed + l + sg) - 0.5) * 70), -80 + u * 900); } ctx.lineTo(W / 2 + sg * 900, 820); ctx.fill(); }
    ctx.strokeStyle = 'rgba(20,8,2,0.5)'; ctx.lineWidth = 5; for (let k = 0; k < 9; k++) { const x = W / 2 + sg * (W * (open + 0.13) + ih(k, seed + 9) * 200), y = ih(k, seed + 8) * H; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + sg * 14, y + 70); ctx.lineTo(x - sg * 8, y + 130); ctx.stroke(); } }
}
function gStorm(T) {   // the dragon's dark teal storm
  iGrad([[0, '#6a9a9c'], [0.32, '#2c5560'], [0.55, '#0d1b3e'], [1, '#050a24']]);
  for (let i = 0; i < 12; i++) { const x = ((ih(i, 61) * 1800 + T * 50) % 1800) - 260, y = H * ih(i, 62) * 0.4, r = 160 + ih(i, 63) * 160, g = ctx.createRadialGradient(x, y, 0, x, y, r); const c = i % 2 ? '150,190,190' : '20,50,64'; g.addColorStop(0, `rgba(${c},0.5)`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
}
function gScratch(T, a = 0.7) { const fr = Math.floor(T * 12); ctx.save(); ctx.strokeStyle = '#dfe8ff'; ctx.lineWidth = 2; ctx.globalAlpha = a; for (let i = 0; i < 6; i++) { let x = ih(i, fr) * W, y = ih(i, fr + 1) * H; const an = ih(i, fr + 2) * 6.3; ctx.beginPath(); ctx.moveTo(x, y); for (let k = 0; k < 4; k++) { x += Math.cos(an) * 70 + (ih(k, fr + i) - 0.5) * 40; y += Math.sin(an) * 70 + (ih(k, fr + i + 9) - 0.5) * 40; ctx.lineTo(x, y); } ctx.stroke(); } ctx.restore(); }
function gFire(T, cx, cy, sc, a = 1, seed = 70) {   // a rolling cloud of FIRE
  ctx.save(); for (let i = 0; i < 70; i++) { const an = ih(i, seed) * 6.283 + T * 0.4, d = Math.sqrt(ih(i, seed + 1)) * 560 * sc, x = cx + Math.cos(an) * d * 1.5, y = cy + Math.sin(an) * d * 0.55 + Math.sin(T * 5 + i) * 12, r = (90 + ih(i, seed + 2) * 130) * sc;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r), c = ['255,226,60', '255,176,20', '224,104,8', '255,204,40'][i % 4]; g.addColorStop(0, `rgba(${c},${0.85 * a})`); g.addColorStop(0.6, `rgba(${c},${0.4 * a})`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); } ctx.restore();
}
function gIsland(x, y, s) {   // the floating LOOKOUT
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineWidth = 3; ctx.strokeStyle = '#2a1408';
  const cols = ['#c8743a', '#e8c890', '#3a8a78', '#b8582a', '#8a4420'];
  for (let k = 0; k < 5; k++) { const w0 = 100 * Math.sqrt(1 - (k / 5.4) ** 2), w1 = 100 * Math.sqrt(1 - ((k + 1) / 5.4) ** 2); ctx.fillStyle = cols[k]; ctx.beginPath(); ctx.moveTo(-w0, k * 15); ctx.lineTo(w0, k * 15); ctx.lineTo(w1, k * 15 + 15); ctx.lineTo(-w1, k * 15 + 15); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  for (let i = -5; i <= 5; i++) { ctx.fillStyle = '#ffe9b0'; ctx.beginPath(); ctx.arc(i * 17, 22, 4, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#f4ecd8'; ctx.beginPath(); ctx.ellipse(0, 0, 102, 18, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillRect(-18, -30, 36, 28); ctx.strokeRect(-18, -30, 36, 28); ctx.fillStyle = '#e8b83a'; ctx.beginPath(); ctx.arc(0, -30, 18, Math.PI, 0); ctx.fill(); ctx.stroke(); ctx.restore();
}
function gEyes(cx, cy, s, T, col = '#fff04a', a = 1) {   // two huge glowing EYES
  ctx.save(); ctx.globalAlpha = a; ctx.shadowColor = '#ff9a1a'; ctx.shadowBlur = 40; ctx.fillStyle = col;
  for (const sg of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + sg * 90 * s, cy + 34 * s); ctx.lineTo(cx + sg * 330 * s, cy - 78 * s); ctx.quadraticCurveTo(cx + sg * 330 * s, cy + 40 * s, cx + sg * 200 * s, cy + 66 * s); ctx.quadraticCurveTo(cx + sg * 130 * s, cy + 66 * s, cx + sg * 90 * s, cy + 34 * s); ctx.fill(); }
  ctx.restore();
}
function gDHead(x, y, an, s, T) {   // a dragon's HEAD in profile, all light (an = the way it's going)
  ctx.save(); ctx.translate(x, y); ctx.rotate(an); if (Math.cos(an) < 0) ctx.scale(1, -1); ctx.scale(s, s); ctx.lineJoin = 'round'; ctx.strokeStyle = '#a83a0a'; ctx.lineWidth = 5; const jaw = 0.25 + 0.12 * Math.sin(T * 14);
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 8; ctx.lineCap = 'round'; for (const k of [0, 14]) { ctx.beginPath(); ctx.moveTo(-6 + k, -28); ctx.quadraticCurveTo(-40 + k, -60, -78 + k, -62); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-40 + k, -56); ctx.lineTo(-52 + k, -82); ctx.stroke(); }
  ctx.strokeStyle = '#a83a0a'; ctx.lineWidth = 5; ctx.fillStyle = '#ffe9a0'; ctx.save(); ctx.rotate(jaw); ctx.beginPath(); ctx.moveTo(-20, 8); ctx.lineTo(74, 12); ctx.lineTo(66, 28); ctx.lineTo(-10, 38); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  ctx.fillStyle = '#fff4c8'; ctx.beginPath(); ctx.moveTo(-40, -34); ctx.quadraticCurveTo(0, -48, 30, -24); ctx.lineTo(80, -20); ctx.quadraticCurveTo(96, -6, 84, 10); ctx.lineTo(-10, 12); ctx.lineTo(-40, 34); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff'; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.moveTo(18 + k * 13, 11); ctx.lineTo(24 + k * 13, 24); ctx.lineTo(30 + k * 13, 11); ctx.fill(); }
  ctx.fillStyle = '#d81a1a'; ctx.beginPath(); ctx.moveTo(4, -20); ctx.lineTo(30, -14); ctx.lineTo(10, -8); ctx.fill(); ctx.fillStyle = '#a83a0a'; ctx.beginPath(); ctx.arc(76, -10, 4, 0, 7); ctx.fill(); ctx.strokeStyle = '#ffb01a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(70, 0); ctx.bezierCurveTo(110, 30, 60, 60, 10 + Math.sin(T * 9) * 20, 90); ctx.stroke(); ctx.restore();
}
function gHall(T, eyes = 0) {   // the deep-blue domed hall
  iGrad([[0, '#141a5a'], [0.7, '#2a3aa0'], [1, '#101440']]);
  ctx.strokeStyle = 'rgba(8,10,50,0.8)'; ctx.lineWidth = 5; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(W / 2, H * 1.7, H * (1.05 + i * 0.22), Math.PI, 0); ctx.stroke(); }
  for (let i = 0; i < 5; i++) { const x = W * (i * 0.25), g = 90; ctx.fillStyle = '#0a0e3a'; ctx.beginPath(); ctx.moveTo(x - g, H * 0.86); ctx.lineTo(x - g, H * 0.52); ctx.arc(x, H * 0.52, g, Math.PI, 0); ctx.lineTo(x + g, H * 0.86); ctx.fill(); ctx.strokeStyle = '#6a7ad8'; ctx.stroke(); }
  ctx.fillStyle = '#0c1040'; ctx.fillRect(-OX, H * 0.86, SW, H);
}
function gRocket(x, y, an, s, T) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(an); ctx.scale(s, s); ctx.globalAlpha = 0.6; ctx.fillStyle = '#e8ecff'; for (let k = 0; k < 9; k++) { ctx.beginPath(); ctx.arc(-50 - k * 26, Math.sin(k + T * 20) * 5, 9 + k * 2.4, 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
  iGlow(-44, 0, 34, '#ffb01a', 1); ctx.strokeStyle = '#2a0808'; ctx.lineWidth = 4; ctx.fillStyle = '#e0302a'; ctx.beginPath(); ctx.moveTo(-36, -13); ctx.lineTo(18, -13); ctx.quadraticCurveTo(44, -8, 50, 0); ctx.quadraticCurveTo(44, 8, 18, 13); ctx.lineTo(-36, 13); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(4, -13, 9, 26); ctx.fillStyle = '#7a1414'; for (const g of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-36, g * 12); ctx.lineTo(-52, g * 26); ctx.lineTo(-16, g * 12); ctx.fill(); ctx.stroke(); } ctx.restore();
}
function gDrift(T, seed = 90) {   // the hands' place: deep blue, light shafts, floating crystal
  iGrad([[0, '#1a2a9a'], [1, '#0a1050']]); ctx.save(); ctx.globalAlpha = 0.22; ctx.fillStyle = '#8ab8ff'; for (let i = 0; i < 7; i++) { const x = ih(i, seed) * W; ctx.beginPath(); ctx.moveTo(x, -OY); ctx.lineTo(x + 60, -OY); ctx.lineTo(x + 130, H); ctx.lineTo(x - 20, H); ctx.fill(); } ctx.restore();
  for (let i = 0; i < 7; i++) i2Shard(ih(i, seed + 1) * W, ((ih(i, seed + 2) * 1000 - T * 160) % 1000 + 1000) % 1000 - 60, 36 + ih(i, seed + 3) * 60, i + seed, (ih(i, 5) - 0.5));
}
// a CLOSE-UP of a fighter's HAND, and the ki in it
function gHand(ch, s, face, pz, hx, hy, r, T, o = {}) { const k = ch === 'LANCEJR' ? 1 : 1, h = iHand(ch, 0, 0, s * k, face, pz); iFig(ch, hx - h.x, hy - h.y, s * k, face, pz, { still: true, noScythe: true, ...o }); if (r > 0) { gOrb(hx + face * r * 0.9, hy + r * 0.1, r, '#ffe94a', T); iSpeedLines(hx + face * r * 0.9, hy, 12, '#fff6a0', 0.5, r * 1.4, T, 91, 5); } }
function gBolts(x, y, r, n, col, T, w = 5) { for (let i = 0; i < n; i++) { const fr = Math.floor(T * 18) + i * 13, a = ih(fr, 1) * 6.283, b = a + 1.5 + ih(fr, 2) * 2; iBolt(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8, x + Math.cos(b) * r, y + Math.sin(b) * r * 0.8, col, w, fr, 0.5); } }
function gRedField(T, pan = 0) { iGrad([[0, '#3a0408'], [0.6, '#c02a1a'], [1, '#e8703a']]); ctx.fillStyle = 'rgba(80,4,8,0.6)'; for (let i = 0; i < 7; i++) { const x = ((i * 260 - pan + T * 25) % 1800 + 1800) % 1800 - 260; ctx.beginPath(); ctx.ellipse(x, H * (0.12 + ih(i, 101) * 0.4), 230, 26, 0, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#4a1410'; for (let i = 0; i < 9; i++) { const x = i * 160 - pan * 0.4, h = 70 + ih(i, 102) * 130; ctx.beginPath(); ctx.moveTo(x - 90, H * 0.8); ctx.lineTo(x - 30, H * 0.8 - h); ctx.lineTo(x + 30, H * 0.8 - h * 0.8); ctx.lineTo(x + 100, H * 0.8); ctx.fill(); } ctx.fillStyle = '#2a0a08'; ctx.fillRect(-OX, H * 0.79, SW, H); }
// an ink NEGATIVE: white outline figure on black with rays
function gNeg(ch, x, y, s, pz, T, o = {}) { iFill('#120e12'); iSpeedLines(x, y - 60 * s, 9, '#ffffff', 1, 50 * s, T, 111, 16); ctx.save(); for (let i = 0; i < 8; i++) iFig(ch, x + Math.cos(i * 0.785) * 5, y + Math.sin(i * 0.785) * 5, s, 1, pz, { still: true, tint: '#ffffff', ...o }); iFig(ch, x, y, s, 1, pz, { still: true, tint: '#120e12', ...o }); ctx.restore(); }

// ---------------- THE LOGO: our marker lettering on a GT-style bolt ----------------
const G12L = {};
function gLogoBuild() {
  const K = 2, mk = () => { const c = document.createElement('canvas'); c.width = W * K; c.height = H * K; const x = c.getContext('2d'); x.scale(K, K); x.lineJoin = 'miter'; x.miterLimit = 6; return [c, x]; };
  const PM = '"Permanent Marker", cursive';
  const plate = [[292, 206], [786, 206], [766, 262], [1236, 140], [1160, 316], [1212, 316], [1092, 566], [812, 566], [634, 700], [682, 566], [330, 566], [70, 632], [246, 520], [168, 520], [226, 372], [196, 372]];
  const path = (x, P) => { x.beginPath(); P.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath(); };
  const text = (x, str, cx, y, size, seed, vary, rot, fn, sq = 0.88) => {   // (same wobble as the title's letters, leaning like GT's)
    x.save(); x.font = `${size}px ${PM}`; x.textAlign = 'center'; x.lineJoin = 'round'; const ch = [...str], sc = ch.map((_, i) => 1 + (hash(i * 3.7 + seed) - 0.5) * vary), w = ch.map((k, i) => x.measureText(k).width * sc[i] * sq); let px = cx - w.reduce((a, b) => a + b, 0) / 2;
    const L = ch.map((k, i) => { const q = { k, i, x: px + w[i] / 2, s: sc[i] }; px += w[i]; return q; });
    fn(each => L.forEach(q => { x.save(); x.translate(q.x, y + (hash(q.i * 5.3 + seed + 1) - 0.5) * 0.08 * size); x.transform(1, -0.035, -0.2, 1, 0, 0); x.rotate((hash(q.i * 9.1 + seed) - 0.5) * rot); x.scale(q.s, q.s); each(q.k, q.i); x.restore(); })); x.restore(); };
  const doodle = x => text(x, 'DOODLE', 512, 346, 164, 3, 0.14, 0.1, run => {
    x.strokeStyle = x.fillStyle = '#000'; x.lineWidth = 26; run(k => { x.strokeText(k, 6, 7); }); x.lineWidth = 20; run(k => x.strokeText(k, 0, 0));
    x.fillStyle = x.strokeStyle = '#ffe600'; x.lineWidth = 3; run((k, i) => { if (i === 2) return; x.fillText(k, 0, 0); x.strokeText(k, 0, 0); });
    run((k, i) => { if (i !== 2) return; const r = 55, cy = -57; x.beginPath(); x.arc(0, cy, r + 9, 0, 7); x.fillStyle = '#000'; x.fill(); x.beginPath(); x.arc(0, cy, r, 0, 7); x.fillStyle = '#ffe600'; x.fill(); x.beginPath(); for (let j = 0; j < 10; j++) { const rr = j % 2 ? 18 : 45, a = -1.57 + j * Math.PI / 5; x.lineTo(Math.cos(a) * rr, cy + 2 + Math.sin(a) * rr); } x.closePath(); x.fillStyle = '#e0202a'; x.fill(); x.strokeStyle = '#000'; x.lineWidth = 3; x.stroke(); });
  });
  const bros = x => text(x, 'BROTHERS', 636, 532, 202, 7, 0.16, 0.08, run => {
    x.strokeStyle = x.fillStyle = '#000'; x.lineWidth = 34; run(k => x.strokeText(k, 7, 9)); x.lineWidth = 28; run(k => x.strokeText(k, 0, 0));
    x.strokeStyle = '#f6f8fa'; x.lineWidth = 11; run(k => x.strokeText(k, 0, 0));
    const g = x.createLinearGradient(0, -150, 0, 4); [[0, '#ffffff'], [0.28, '#b4bac2'], [0.46, '#6c737d'], [0.5, '#e9edf1'], [0.72, '#a9b0b9'], [1, '#5b626c']].forEach(q => g.addColorStop(...q)); x.fillStyle = g; run(k => x.fillText(k, 0, 0));
  });
  const plateDraw = x => {
    x.save(); x.translate(-10, 9); path(x, plate); x.strokeStyle = '#8b9098'; x.lineWidth = 50; x.stroke(); x.restore();
    path(x, plate); x.strokeStyle = '#ffffff'; x.lineWidth = 42; x.stroke(); x.strokeStyle = '#000'; x.lineWidth = 12; x.stroke(); x.fillStyle = '#0c0a0a'; x.fill();
    x.save(); path(x, plate); x.clip(); const g = x.createLinearGradient(0, 160, 0, 700); g.addColorStop(0, '#f0323a'); g.addColorStop(1, '#a80c14'); x.fillStyle = g;
    for (const P of [[[760, 330], [1214, 156], [1130, 372]], [[1100, 332], [1196, 328], [1082, 558], [700, 548], [644, 684], [712, 548]], [[96, 624], [270, 524], [720, 540], [700, 560], [330, 560]], [[226, 380], [300, 370], [250, 512], [180, 512]]]) { path(x, P); x.fill(); }
    x.fillStyle = '#0c0a0a'; for (const P of [[[900, 292], [1150, 206], [930, 310]], [[1000, 330], [1140, 262], [1030, 350]]]) { path(x, P); x.fill(); } x.restore();
  };
  let [a, xa] = mk(); doodle(xa); let [b, xb] = mk(); plateDraw(xb); xb.globalCompositeOperation = 'source-in'; xb.fillStyle = '#fff'; xb.fillRect(0, 0, W, H);
  let [c, xc] = mk(); plateDraw(xc); bros(xc); doodle(xc); let [d, xd] = mk(); bros(xd); let [e] = mk();
  Object.assign(G12L, { text: a, white: b, full: c, bros: d, tmp: e });
}
function gLogo(t, T) {   // t = seconds since the letters start (the full logo lands at 0.7)
  if (!G12L.full) gLogoBuild();
  const wipe = (img, k) => { if (k <= 0) return; ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W * k, H); ctx.clip(); ctx.drawImage(img, 0, 0, W, H); ctx.restore(); };
  if (t < 0.7) return gz(0.9, W / 2, H * 0.54, () => {
    const k = iseg(t, 0.2, 0.42); if (k > 0) { ctx.save(); ctx.translate((1 - iEase.out(k)) * 500, -(1 - iEase.out(k)) * 200); ctx.globalAlpha = k; ctx.drawImage(G12L.white, 0, 0, W, H); ctx.restore(); }
    wipe(G12L.bros, iseg(t, 0.38, 0.62));
    const q = iseg(t, 0, 0.22); ctx.save(); ctx.beginPath(); for (let i = 0; i < 8; i++) ctx.rect(0, 200 + i * 24, W, 24 * q); ctx.clip(); ctx.drawImage(G12L.text, (1 - q) * -40, 0, W, H); ctx.restore();
  });
  const z = 0.9 + 0.16 * (1 - iEase.out(iseg(t, 0.7, 0.95))) + 0.012 * (t - 0.7);
  gz(z, W / 2, H * 0.54, () => {
    ctx.drawImage(G12L.full, 0, 0, W, H);
    for (const [a, d] of [[1.0, 0.7], [2.6, 0.9]]) { const k = iseg(t, a, a + d); if (k > 0 && k < 1) {   // a GLINT running across the metal
      const x = G12L.tmp.getContext('2d'); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H); x.drawImage(G12L.full, 0, 0, W, H); x.globalCompositeOperation = 'source-in'; const px = -200 + k * (W + 400), g = x.createLinearGradient(px - 90, 0, px + 90, 60); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.85)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); ctx.drawImage(G12L.tmp, 0, 0, W, H); } }
    const s = 0.5 + 0.5 * Math.sin(T * 3); iGlow(1206, 160, 60 + 50 * s, '#fff2c0', 0.75); iGlow(640, 660, 40 + 40 * (1 - s), '#ffe08a', 0.6);
  });
}

// ---------------- THE SCENES ----------------  [from, to, draw, dissolve seconds]
const G12 = [
  // THE SEVEN BALLS spiral up out of the dark
  [0, 4.0, (t, u, T) => {
    iFill('#040204'); const k = iEase.in(iseg(t, 0, 4.1)), sp = 0.12 + 0.6 * iseg(t, 0, 2.6) + k * 1.5; iGlow(W / 2, H / 2, 500 * sp, '#5a1408', 0.5 * iseg(t, 0.4, 2), false);
    const L = Array.from({ length: 7 }, (_, i) => { const a = i * 0.8976 + t * 1.35, d = 0.45 + 0.55 * ih(i, 201), z = 0.55 + 0.45 * Math.sin(a + i); return [W / 2 + Math.cos(a) * 520 * d * sp, H / 2 + Math.sin(a) * 330 * d * sp, (22 + 62 * z) * (0.45 + sp), i + 1, z]; }).sort((a, b) => a[4] - b[4]);
    for (const [x, y, r, n] of L) i2Ball(x, y, r, iseg(t, 0.2, 1.4), Math.sin(t + n) * 0.4, 0.7, n);
    iVignette(0.6);
  }],
  // light through deep water: LANCE, legs planted, the aura licking up - and up past him to the white
  [4.0, 4.95, (t, u, T) => { gSky(T, ['#0a4a78', '#2a8ab0', '#8ae0e0']); iAura(W / 2, H * 1.35, 7, '#ffe86a', T, 0.7, { tall: 1.3, wide: 1.6 }); iFig('LANCE', W / 2, lerp(H * 1.0, H * 1.75, u), 7, 1, gP.up, SSJ); iFlash('#d8fbff', 0.25 + 0.75 * iseg(t, 0.6, 0.95)); }, 0.35],
  // ...it was all in THE DRAGON'S EYE
  [4.95, 7.2, (t, u, T) => {
    iGrad([[0, '#a01a1e'], [1, '#5a0a10']]); const z = lerp(1.9, 1.0, iEase.out(u)); ctx.save(); ctx.translate(W / 2, H * 0.48); ctx.scale(z, z); ctx.rotate(-0.08);
    const eye = k => { ctx.beginPath(); ctx.moveTo(-430 * k, 60 * k); ctx.quadraticCurveTo(-240 * k, -240 * k, 160 * k, -215 * k); ctx.quadraticCurveTo(400 * k, -190 * k, 450 * k, -60 * k); ctx.quadraticCurveTo(360 * k, 210 * k, 30 * k, 225 * k); ctx.quadraticCurveTo(-300 * k, 210 * k, -430 * k, 60 * k); };
    ctx.shadowColor = '#000'; ctx.shadowBlur = 40; ctx.fillStyle = '#140808'; eye(1.16); ctx.fill(); ctx.shadowBlur = 0; ctx.save(); eye(1); ctx.clip(); ctx.translate(-W / 2, -H * 0.48);
    gSky(T, ['#0a50a8', '#2aa0e0', '#c8f6ff'], 200); i2Close('LANCEJR', T, { s: 6.5, hx: W * 0.5, hy: H * 0.42, face: 1, pz: I2P.look, lf: 1, tf: true, glow: '#c8f4ff' });
    gBeam(W * 0.9, H * 0.05, lerp(W * 0.9, W * -0.1, iseg(t, 1.2, 1.9)), lerp(H * 0.05, H * 0.75, iseg(t, 1.2, 1.9)), 30, 260 * iseg(t, 1.2, 1.9), '#8ae8ff', T, iseg(t, 1.2, 1.4));
    ctx.restore(); ctx.save(); eye(1); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.beginPath(); ctx.ellipse(-190, -90, 120, 26, -0.5, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(0,30,60,0.6)'; ctx.lineWidth = 50; eye(1.02); ctx.stroke(); ctx.restore();
    ctx.restore(); iVignette(0.6); iFlash('#d8fbff', 1 - iseg(t, 0, 0.35));
  }],
  // THE RED DRAGON - pulling back off its face
  [7.2, 8.45, (t, u, T) => { gStorm(T); g12Dragon(T, lerp(3.6, 0.95, iEase.out(u)), W / 2, lerp(H * 0.62, H * 0.42, u)); iVignette(0.45); }],
  // fire rolls over it, the FOUR-STAR BALL drops through, a red streak - white
  [8.45, 9.1, (t, u, T) => { gStorm(T); g12Dragon(T, 0.9, W / 2, H * 0.4); gFire(T, lerp(-200, W * 0.45, iEase.out(u)), H * 0.25, 0.9); i2Ball(lerp(W * 0.35, W * 0.55, u), lerp(H * 0.8, H * 0.45, u), 90, 1, T * 3); if (t > 0.35) iStreakTrail(W * 1.1, H * 0.6, W * 0.35, H * 0.58, '#ff2a2a', 0.9, 44); iFlash('#ffffff', iseg(t, 0.45, 0.65)); }],
  [9.1, 9.42, () => iFill('#000')],
  // ---- THE CHOIR ---- LANCE screams
  [9.42, 9.8, (t, u, T) => { gSky(T, undefined, 500); gAura(W / 2, H * 1.6, 12, T, 0.6, { tall: 1.5, wide: 1.6 }); gFace('LANCE', T, { s: 13 + u * 2, hx: W * 0.5, hy: H * 0.5, face: 1, pz: IP.roar, lf: 1, tf: true, glow: GOLD, shake: 16, eyes: '#8af0ff', eyeS: 0.7 }); iSpeedLines(W / 2, H / 2, 40, '#ffffff', 0.45, 330, T, 5); }],
  // ...and the camera tears back between the cliffs, the aura filling the gorge
  [9.8, 10.55, (t, u, T) => { gSky(T, undefined, 300); gz(lerp(1.5, 1, iEase.out(u)), W / 2, H * 0.6, () => gCliffs(0.24)); const s = lerp(6.5, 2.9, iEase.out(u)), y = lerp(H * 1.35, H * 0.87, iEase.out(u)); gAura(W / 2, y, s, T, 1, { tall: 1.9, wide: 1.9, bolts: 2 }); iFig('LANCE', W / 2, y, s, 1, gP.up, SSJ); }, 0.12],
  [10.55, 10.69, (t, u, T) => gNeg('LANCE', W / 2, H * 0.86, 3, gP.up, T, { lf: 1, tf: true })],
  [10.69, 11.04, (t, u, T) => { gSky(T); gCliffs(0.24); i2Burst(W / 2, H * 0.55, ['#ffe86a', '#fff6c8'], T, u, 1 + u); iFlash('#fffbe8', iseg(u, 0.35, 0.8)); }],
  // LANCE JR drops in and shoves the ball right at us
  [11.04, 12.0, (t, u, T) => {
    iGrad([[0, '#58b81a'], [1, '#a8e85a']]); iCloudBank(H * 0.95, 0.7, T, 260, 211, ['#e8ffd0', '#c8f4a0', '#a8e07a'], 8, 0.7); iStreaks(1.3, 14, '#ffffff', 0.3, T, 212);
    const d = iEase.out(iseg(t, 0, 0.32)); iFig('LANCEJR', lerp(W * 0.75, W * 0.62, d), lerp(H * 0.62, H * 1.35, d), 6.2, -1, iLerpPose(gP.fall, gP.offer, iseg(t, 0.25, 0.5)), { still: true, rot: 0.25 * (1 - d) });
    const k = iEase.back(iseg(t, 0.38, 0.62)); if (t > 0.38) i2Ball(lerp(W * 0.2, W * 0.42, k), H * 0.5, 50 + 210 * k, 1, 0.1 * Math.sin(T * 9), 0.6, 3); iFlash('#fff', 1 - iseg(t, 0, 0.12));
  }],
  // LANCE's beam...
  [12.0, 12.55, (t, u, T) => { gSky(T, ['#0a1c6a', '#1c4cb8', '#5aa0f0'], -900); gAura(W * 0.86, H * 1.0, 3.6, T, 0.9, { tall: 1.5 }); iFig('LANCE', W * 0.87, H * 0.98, 3.6, -1, I2P.push, SSJ); const h = iHand('LANCE', W * 0.87, H * 0.98, 3.6, -1, I2P.push); gBeam(h.x - 20, h.y, lerp(h.x - 160, -50, iEase.out(u)), lerp(h.y, H * 0.3, u), 60, lerp(180, 560, u), '#5ad0ff', T); }, 0.1],
  // ...lights up COLBALIAS
  [12.55, 13.15, (t, u, T) => { iGrad([[0, '#061a4a'], [1, '#1a5ac0']]); gFace('COLBALIAS', T, { s: 9, hx: W * 0.36, hy: H * 0.42, face: 1, pz: gP.shield, glow: '#8ae8ff', shake: 8 }); iFlash('#6ad8ff', 0.25); gOrb(lerp(W * 1.4, W * 0.72, iEase.in(u)), H * 0.8, lerp(200, 620, iEase.in(u)), '#aef0ff', T); }, 0.1],
  [13.15, 13.62, (t, u, T) => { gSky(T, ['#0a1c7a', '#1c48b8', '#4a88e0'], 200); gBeam(W * 1.05, H * 1.15, lerp(W * 0.6, W * 0.2, u), lerp(H * 0.55, H * 0.16, u), 300, lerp(130, 70, u), '#5ad0ff', T); }],
  // COLBY dives through the gorge, crescents of crimson light off the scythe
  [13.62, 14.6, (t, u, T) => { gSky(T, ['#2aa8d0', '#6ad8e8', '#d0ffff'], 500); gz(1 + u * 0.5, W / 2, H / 2, () => gCliffs(0.2, 9)); const k = iseg(t, 0.35, 0.95), s = lerp(1.7, 3.6, iEase.in(u)), pz = iLerpPose(iMovePose('COLBY', 'sideGround', 'wind'), iMovePose('COLBY', 'sideGround', 'strike'), iEase.out(iseg(t, 0.45, 0.6))); iFig('COLBY', W * 0.5, H * 0.62 + s * 38, s, 1, pz, { still: true, rot: 0.25 });
    ctx.save(); ctx.shadowColor = '#ff2a8a'; ctx.shadowBlur = 40; for (const f of [-1, 1]) iSlash(W / 2 + f * (90 + 260 * iEase.in(k)), H * 0.5, 190 + 620 * iEase.in(k), -0.8, 0.75, '#ff2f9a', 1, f); ctx.restore(); iFlash('#ff2fa8', iseg(t, 0.82, 0.93)); }],
  // the three of them, together
  [14.6, 14.9, (t, u, T) => { gSky(T, ['#08123a', '#1a3a9a', '#3a6ad0'], -1200); iStreaks(2.9, 18, '#bfe0ff', 0.5, T, 221, 500, 3); [['SEVON', 0.72, 0.62, 2.7], ['LANCEJR', 0.6, 0.98, 2.7], ['HAILIE', 0.88, 1.08, 2.9]].forEach(([c, x, y, s]) => { iFig(c, W * x, H * y, s, -1, I2P.push, { still: true, sheathed: true }); const h = iHand(c, W * x, H * y, s, -1, I2P.push); gBeam(h.x - 20, h.y, h.x - lerp(60, 700, u), h.y + 60 * u, 60, 150, '#6ad8ff', T); }); }],
  // FLAMEKING, smiling about it
  [14.9, 16.03, (t, u, T) => { iGrad([[0, '#2a0a04'], [1, '#a84a08']]); iMotes(40, '#ffb04a', 0.9, T, 231, 30, -160, 4); gFace('FLAMEKING', T, { s: 9 + u, hx: W * 0.44, hy: H * 0.46, face: 1, pz: IP.cross, aura: '#ffb01a', auraA: 0.5 }); iVignette(0.55); }],
  // COLTEN revs up under a red sky
  [16.03, 16.7, (t, u, T) => { iGrad([[0, '#12020a'], [1, '#5a0a14']]); for (let i = 0; i < 60; i++) { ctx.fillStyle = '#ffd8c8'; ctx.fillRect(ih(i, 241) * W, ih(i, 242) * H, 2, 2); } iAura(W / 2, H * 1.18, 4.6, '#3aff7a', T, 0.55, { tall: 1.3, wide: 1.5, bolts: 3, boltCol: '#9affb8' }); iFig('COLTEN', W / 2, H * 1.16, 4.6 + u * 0.25, 1, IP.ready, { still: true, tf: true, glow: '#3aff7a', blur: 18 }); }, 0.1],
  // the kid in the crater: light falls on him - and he goes GOLD
  [16.7, 17.86, (t, u, T) => {
    gSky(T, ['#0a2a7a', '#2a6ac8', '#8ac8f0'], 60); ctx.fillStyle = '#5a4a40'; ctx.beginPath(); ctx.moveTo(-OX, H * 0.3); for (let x = 0; x <= 14; x++) ctx.lineTo(x * 100 - 20, H * (0.24 + 0.1 * ih(x, 251))); ctx.lineTo(W + OX, H); ctx.lineTo(-OX, H); ctx.fill(); ctx.strokeStyle = 'rgba(20,10,10,0.45)'; ctx.lineWidth = 6; for (let i = 0; i < 22; i++) { const x = i * 62; ctx.beginPath(); ctx.moveTo(x, H * 0.34); ctx.lineTo(x + 8, H * 0.72); ctx.stroke(); } ctx.fillStyle = '#c8a878'; ctx.beginPath(); ctx.ellipse(W / 2, H * 0.98, 900, 170, 0, 0, 7); ctx.fill();
    const ss = t > 0.42; if (!ss) for (let i = 0; i < 6; i++) iStreakTrail(W / 2 + (i - 2.5) * 40, H * 0.42, W / 2 + (i - 2.5) * 230, -100, '#fff07a', iseg(t, 0, 0.15), 20); if (ss) gAura(W / 2, H * 0.92, 3.3, T, 1, { tall: 1.9, wide: 2, bolts: 2 });
    iFig('LANCEJR', W / 2, H * 0.92, 3.3, 1, gP.up, ss ? SSJ : { still: true }); iFlash('#fffbe0', t < 0.42 ? iseg(t, 0.32, 0.42) : 1 - iseg(t, 0.42, 0.6));
  }],
  // HUNTER, bleached by the light
  [17.86, 18.15, (t, u, T) => { iGrad([[0, '#c8ffd8'], [1, '#ffffff']]); gFace('HUNTER', T, { s: 5.6, hx: W * 0.52, hy: H * 0.36, face: 1, pz: IP.roar, hForm: 3, shake: 14 }); ctx.save(); ctx.globalCompositeOperation = 'saturation'; ctx.globalAlpha = 0.8; iFill('#888'); ctx.restore(); iFlash('#e8fff0', 0.3); }],
  // COLBALIAS throws one away like it's nothing
  [18.15, 19.03, (t, u, T) => { iGrad([[0, '#2a1a5a'], [0.6, '#8a2a7a'], [1, '#d83a7a']]); iStreaks(0.2, 10, '#ffb0e0', 0.4, T, 261, 600, 5); const k = iEase.out(iseg(t, 0.05, 0.3)), pz = iLerpPose(iMovePose('COLBALIAS', 'hellMissile', 'wind'), I2P.push, k), x = W * 0.34, y = H * 1.12; iFig('COLBALIAS', x, y, 5.4, 1, pz, { still: true }); const h = iHand('COLBALIAS', x, y, 5.4, 1, pz), q = iEase.in(iseg(t, 0.3, 0.75)); gOrb(h.x + 60 + q * 900, h.y - q * 60, 110 + q * 200, '#ff3ad0', T); }],
  // ---- THE CHOIR ---- a CLONE comes apart in white
  [19.03, 19.62, (t, u, T) => { iFill('#06050c'); ctx.strokeStyle = '#2a3a8a'; ctx.lineWidth = 3; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(i * 260 - 300, H + 60); ctx.lineTo(i * 180 + 100, -60); ctx.stroke(); } const s = lerp(9, 2.2, iEase.out(u)), y = lerp(H * 1.75, H * 0.75, iEase.out(u)); iFig('COLBALIAS', W * 0.52, y, s, 1, IP.hurt, { still: true, tint: '#d8d0ff', rot: -0.3 }); ctx.fillStyle = '#e4deff'; for (let i = 0; i < 16; i++) { const a = ih(i, 271) * 6.28, d = u * (120 + 460 * ih(i, 272)); ctx.save(); ctx.translate(W * 0.52 + Math.cos(a) * d, y - 55 * s + Math.sin(a) * d); ctx.rotate(a); ctx.beginPath(); ctx.ellipse(0, 0, 40 * (1 - u * 0.5), 12, 0, 0, 7); ctx.fill(); ctx.restore(); } iStreaks(0.5, 8, '#fff6a8', 0.9, T, 273, 160, 10); }],
  // SEVON screams... and IGNITES
  [19.62, 20.07, (t, u, T) => { iGrad([[0, '#2a5ac0'], [1, '#5a90e0']]); ctx.fillStyle = '#e0c8a0'; ctx.beginPath(); ctx.moveTo(W * 0.15, -50); ctx.lineTo(W * 1.1, -50); ctx.lineTo(W * 1.1, H * 0.7); ctx.closePath(); ctx.fill(); const s = lerp(7, 4.6, iEase.out(u)); iFig('SEVON', W * 0.52, H * 0.52 + s * 62, s, 1, gP.up, { still: true, sheathed: true }); }],
  [20.07, 20.56, (t, u, T) => { iGrad([[0, '#ff7a1a'], [1, '#ffd84a']]); iAura(W / 2, H * 1.02, 4.1, '#ff5a1a', T, 1, { tall: 2, wide: 2.2 }); iFig('SEVON', W / 2, H * 1.0, 4.1, 1, gP.up, { still: true, sheathed: true, glow: '#fff0a0', blur: 30 }); if (t > 0.18) gBolts(W / 2, H * 0.55, 380, 7, '#ffd8f8', T, 6); iFlash('#fff', 1 - iseg(t, 0, 0.12)); }],
  // HAILIE and LANCE JR, shielding their eyes from it
  [20.56, 21.1, (t, u, T) => { iGrad([[0, '#0a1a5a'], [1, '#3a4aa0']]); for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#2a3a8a' : '#4a5ab8'; ctx.fillRect(i * 190 - 60, H * (0.3 + 0.2 * ih(i, 281)), 150, H); } ctx.fillStyle = '#6a70a8'; ctx.beginPath(); ctx.moveTo(-OX, H * 0.95); ctx.lineTo(W + OX, H * 0.8); ctx.lineTo(W + OX, H + 60); ctx.lineTo(-OX, H + 60); ctx.fill(); iGlow(W * 0.22, H * 0.34, 420 + 40 * Math.sin(T * 40), '#ffb01a', 1); iRing(W * 0.22, H * 0.34, 170 + 500 * (t * 2 % 1), 14, '#fff0a0', 1 - (t * 2 % 1)); iFig('SEVON', W * 0.22, H * 0.46, 1.4, 1, gP.up, { still: true, sheathed: true, glow: '#fff' });
    iFig('LANCEJR', W * 0.58, H * 0.97, 2.7, -1, gP.shield, { still: true }); iFig('HAILIE', W * 0.82, H * 0.93, 3.1, -1, gP.shield, { still: true }); iFlash('#fff', iseg(t, 0.3, 0.42) * (1 - iseg(t, 0.46, 0.54) * 0.3)); }],
  // LANCE JR, golden, on the red field - he looks back, and goes
  [21.1, 22.42, (t, u, T) => { gRedField(T, u * 60); for (let i = 0; i < 3; i++) { const ph = (T * 1.6 + i * 0.37) % 1; iStreakTrail(W * (0.42 - ph * 0.28), H * (0.05 + ph * 0.55), W * (0.62 - ph * 0.2), -80 + ph * 200, '#fff6a0', 1 - ph, 16); } const back = t > 0.62, go = iEase.in(iseg(t, 1.05, 1.32)), x = W * 0.66 - go * 500, y = H * 1.3 - go * 500; if (back) iAura(x, y, 5.4, GOLD, T, 0.35 + go, { tall: 1.3 }); iFig('LANCEJR', x, y, 5.4 * (1 - go * 0.6), back ? -1 : 1, go > 0 ? IP.fly : back ? IP.ready : IP.stand, { ...SSJ, glow: '#ffe88a', blur: 14 }); iFlash('#fff', 1 - iseg(t, 0, 0.25)); }],
  // COLBALIAS opens his hands
  [22.42, 23.17, (t, u, T) => { iGrad([[0, '#4a6a9a'], [1, '#8aa0c0']]); ctx.strokeStyle = '#2a3a5a'; ctx.lineWidth = 6; for (let i = 0; i < 12; i++) { const a = i * 0.52 + 0.2; ctx.beginPath(); ctx.moveTo(W / 2 + Math.cos(a) * 200, H / 2 + Math.sin(a) * 150); ctx.lineTo(W / 2 + Math.cos(a + 0.12) * 450, H / 2 + Math.sin(a + 0.12) * 330); ctx.lineTo(W / 2 + Math.cos(a - 0.05) * 900, H / 2 + Math.sin(a - 0.05) * 700); ctx.stroke(); } const k = iEase.back(iseg(t, 0.12, 0.35)); const cp = iLerpPose(IP.spread, I2P.push, k), ch = iHand('COLBALIAS', W * 0.36, H * 1.12, 5.8, 1, cp), bx = ch.x + 130, by = ch.y; iFig('COLBALIAS', W * 0.36, H * 1.12, 5.8, 1, cp, { still: true }); if (k > 0) { gOrb(bx, by, 30 + 130 * iseg(t, 0.25, 0.55), '#c84aff', T); iSpeedLines(bx, by, 26, '#e8b8ff', iseg(t, 0.3, 0.5), 200, T, 291); } iFlash('#f4e0ff', iseg(t, 0.55, 0.72)); }, 0.08],
  // a star falls
  [23.17, 23.82, (t, u, T) => { iGrad([[0, '#5a4a18'], [1, '#c8b060']]); ctx.fillStyle = 'rgba(70,50,10,0.45)'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.ellipse(((ih(i, 301) * 1500 + T * 90) % 1500) - 100, H * (0.1 + i * 0.1), 320, 28, 0, 0, 7); ctx.fill(); } const y = lerp(-40, H * 1.3, iEase.in(u)); gBeam(W * 0.52, -80, W * 0.52, y, 50, 130, '#fff27a', T); }],
  // and the OLD MAN is caught in it
  [23.82, 24.72, (t, u, T) => { gSky(T, ['#4a90e0', '#9ad0ff', '#e8f8ff']); iFig('OLDMAN', W * 0.62 + u * 60, H * 1.0, 4.8, -1, iLerpPose(gP.shield, IP.hurt, iseg(t, 0.35, 0.6)), { still: true, rot: u * 0.2 }); gFire(T * 2, lerp(-900, W * 0.45, iEase.in(iseg(t, 0, 0.75))), H * 0.5, 1.25, 0.9, 311); iGlow(lerp(-700, W * 0.4, iEase.in(iseg(t, 0, 0.75))), H * 0.5, 700, '#fff4c0', 1); iFlash('#fffbe8', iseg(t, 0.6, 0.88)); }],
  // HUNTER, GIANT, over the city
  [24.72, 25.52, (t, u, T) => { iGrad([[0, '#a82a5a'], [1, '#ff8aa0']]); iFig('HUNTER', W * 0.5, H * 1.5, 7.6, -1, iLerpPose(IP.flex, IP.roar, iEase.io(iseg(t, 0.3, 0.55))), { hForm: 1, still: true }); ctx.fillStyle = '#3a1430'; for (let i = 0; i < 16; i++) { const h = 60 + ih(i, 321) * 150; ctx.fillRect(i * 86 - 30, H - h, 74, h); ctx.fillStyle = '#ffd88a'; for (let j = 0; j < 6; j++) if (ih(i, j + 322) < 0.5) ctx.fillRect(i * 86 - 20 + (j % 3) * 20, H - h + 14 + (j > 2) * 26, 9, 12); ctx.fillStyle = '#3a1430'; } if (t > 0.35) iSpeedLines(W * 0.45, H * 0.3, 30, '#ffffff', 0.4, 300, T, 323); }],
  // the faces, one after the other
  [25.52, 26.0, (t, u, T) => { gSky(T, ['#1a8a9a', '#4ac0c8', '#c0f0e8'], 300); gFace('FLAMEKING', T, { s: 13, hx: W * 0.46, hy: H * 0.52, face: 1, pz: IP.roar, shake: 14 }); }],
  [26.0, 26.42, (t, u, T) => gFace('COLTEN', T, { bg: ['#1a1420', '#5a4a5a'], s: 11 + u, hx: W * 0.45, hy: H * 0.46, face: 1, pz: IP.stand })],
  [26.42, 26.74, (t, u, T) => { iFill('#0c0a12'); iStreaks(0, 16, '#5a5a78', 0.7, T, 331, 700, 6); gFace('AIDEN', T, { s: 11, hx: W * 0.5, hy: H * 0.58, face: 1, pz: IP.stand }); }],
  [26.74, 27.28, (t, u, T) => gFace('COLBY', T, { bg: ['#6a1008', '#ff9a4a'], s: 7.5, hx: W * 0.5, hy: H * 0.4, face: 1, pz: iMovePose('COLBY', 'sideGround', 'wind'), aura: '#ff3b3b', auraA: 0.7, bolts: 2, shake: 12, lines: '#fff0c0', la: 0.4 })],
  [27.28, 27.45, (t, u, T) => { iGrad([[0, '#2a5a8a'], [1, '#6a90a8']]); iSpeedLines(W / 2, H / 2, 14, '#ffe0b0', 0.9, 30, T, 341, 20); iFig('LANCE', W / 2, H * 0.78, 2.6, 1, IP.spread, { tint: '#ffd8a8', still: true, lf: 1, tf: true }); }],
  [27.45, 27.92, (t, u, T) => { gSky(T, ['#0a6ac8', '#3aa8f0', '#c8f0ff'], 80); const s = lerp(2.9, 2.2, u); gAura(W / 2, H * 0.8, s, T, 1, { tall: 2, wide: 2.3, bolts: 1 }); iFig('LANCE', W / 2, H * 0.8, s, 1, gP.up, SSJ); }],
  // CAPTAIN HEEL and his treasure
  [27.92, 29.02, (t, u, T) => { iGrad([[0, '#0a2a30'], [1, '#1a5a58']]); iSpeedLines(W / 2, H * 0.3, 26, '#4a9a90', 0.35, 260, T, 351, 12); const wig = Math.sin(T * 18) * 0.16; iFig('AIDEN', W / 2, H * 1.14, 5.8, 1, { ...IP.spread, armA: [1.9 + wig, 0.35], armB: [-1.9 + wig, -0.35] }, { still: true }); ctx.fillStyle = '#5a0a1a'; ctx.beginPath(); ctx.ellipse(W / 2, H * 1.04, 760, 180, 0, 0, 7); ctx.fill(); for (let i = 0; i < 9; i++) { const x = W * (0.1 + i * 0.1), y = H * (0.9 + (i % 2) * 0.05), g = ctx.createRadialGradient(x - 20, y - 30, 8, x, y, 90); g.addColorStop(0, '#fff0d8'); g.addColorStop(1, '#c87848'); ctx.fillStyle = g; ctx.strokeStyle = '#5a2a14'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(x, y, 74, 60, 0, 0, 7); ctx.fill(); ctx.stroke(); } }],
  // ...they were never eggs
  [29.02, 29.96, (t, u, T) => { iGrad([[0, '#8ab0d0'], [1, '#e8e0d0']]); ctx.fillStyle = '#2a3a6a'; ctx.beginPath(); ctx.arc(W / 2, H * 0.7, 330, Math.PI, 0); ctx.fill(); ctx.strokeStyle = '#6a7a98'; ctx.lineWidth = 12; ctx.stroke(); iFig('FLAMEKING', W * 0.22, H * 0.94, 3.5, 1, IP.cross, { still: true }); iFig('COLTEN', W * 0.79, H * 0.94, 3.5, -1, IP.cross, { still: true }); iFig('AIDEN', W / 2, H * 0.92 - Math.abs(Math.sin(T * 10)) * 30, 3.2, 1, I2P.cheer, { still: true }); for (let i = 0; i < 7; i++) i2Ball(W * (0.05 + i * 0.15), H * (0.93 + (i % 2) * 0.04), 92, 1, 0.3 * i, 0.4, i + 1); iFlash('#fff', 1 - iseg(t, 0, 0.12)); }],
  // THE DRAGON tears up out of them, all gold and lightning
  [29.96, 31.0, (t, u, T) => { iFill('#04060e'); ctx.save(); ctx.translate(W * 0.5, H * 1.1); const P = []; for (let i = 0; i <= 60; i++) { const v = i / 60; if (v > iEase.out(iseg(t, 0, 0.8)) + 0.05) break; P.push([Math.sin(v * 7.5 + T * 3) * 330 * (0.35 + v * 0.7), -v * H * 0.98, 150 * (1 - v * 0.55)]); }
      ctx.lineCap = 'round'; ctx.shadowColor = '#ffb01a'; ctx.shadowBlur = 40; for (const [wK, c] of [[1.12, '#a83a0a'], [1, '#ffe9a0'], [0.6, '#fffbe8']]) { for (let i = 1; i < P.length; i++) { ctx.strokeStyle = c; ctx.lineWidth = P[i][2] * wK; ctx.beginPath(); ctx.moveTo(P[i - 1][0], P[i - 1][1]); ctx.lineTo(P[i][0], P[i][1]); ctx.stroke(); } ctx.shadowBlur = 0; }
      ctx.strokeStyle = '#d8584a'; ctx.lineWidth = 9; for (let i = 1; i < P.length; i += 2) { const [x, y, w] = P[i], a = Math.atan2(y - P[i - 1][1], x - P[i - 1][0]) + 1.57; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * w * 0.45, y + Math.sin(a) * w * 0.45); ctx.lineTo(x - Math.cos(a) * w * 0.45, y - Math.sin(a) * w * 0.45); ctx.stroke(); } if (P.length > 3) { const [x, y] = P[P.length - 1], q = P[P.length - 3]; gDHead(x, y, Math.atan2(y - q[1], x - q[0]), 1.5, T); } ctx.restore();
      gBolts(W / 2, H * 0.45, 520, 6, '#ffd23f', T, 5); for (const x of [0.06, 0.94]) { ctx.fillStyle = '#3a5a9a'; ctx.strokeStyle = '#a8c0e8'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(W * x, H, 190, Math.PI, 0); ctx.fill(); ctx.stroke(); } iFlash('#fff4c0', 0.05 + 0.08 * ih(Math.floor(T * 15), 7)); }],
  // THE ROCKETS: one trails in, then they all come for LANCE
  [31.0, 31.95, (t, u, T) => { gHall(T); const k = iEase.in(iseg(t, 0, 0.55)); gRocket(lerp(W * 0.3, W * 0.62, k), lerp(-150, H * 1.15, k), 1.15, 1.9, T); const j = iEase.out(iseg(t, 0.42, 0.95)); iFig('LANCE', W * 0.42, lerp(H * 1.75, H * 0.92, j), 4, 1, IP.leap, { still: true }); }],
  [31.95, 32.66, (t, u, T) => { gz(1.15, W / 2, H / 2, () => gHall(T)); const x = lerp(W * 0.3, W * 0.45, u), y = H * (0.78 - 0.16 * Math.sin(u * 3.1)); for (let i = 0; i < 4; i++) { const v = iseg(t, i * 0.13, i * 0.13 + 0.42); gRocket(lerp(W * 1.15, -200, v), H * (0.2 + i * 0.2) + Math.sin(v * 5) * 60, 3.14 + 0.25 * Math.cos(v * 5), 1.3, T); } bvGhosts && iFig('LANCE', x - 60, y + 20, 2.8, 1, IP.leap, { alpha: 0.25, still: true, rot: -u * 6 }); iFig('LANCE', x, y, 2.8, 1, IP.leap, { still: true, rot: -u * 6.28 }); }],
  // ...he just CATCHES them
  [32.66, 33.32, (t, u, T) => { gHall(T); iSpeedLines(W * 0.5, H * 0.5, 22, '#ffe23a', 1, 260, T, 361, 30); const pz = pose({ lean: 0.1, bob: -8, armA: [1.0, -1.5], armB: [-0.9, 1.6], legA: [0.7, 0.4], legB: [-0.7, 0.3] }); gRocket(W * 0.68, H * 0.52, 3.2, 2.7, T); iFig('LANCE', W * 0.5, H * 1.02, 5.4, 1, pz, { still: true }); gRocket(W * 0.3, H * 0.6, -0.1, 2.7, T); }],
  // and something opens its EYES behind him
  [33.32, 34.55, (t, u, T) => { iGrad([[0, '#1a1a5a'], [0.5, '#4a1440'], [1, '#a01a1a']]); ctx.fillStyle = 'rgba(120,10,20,0.5)'; for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.ellipse(W * ih(i, 371), H * (0.55 + 0.06 * i), 300, 22, 0, 0, 7); ctx.fill(); } gEyes(W / 2, H * 0.52, 1.35, T, '#fff04a', iseg(t, 0.1, 0.4)); iFig('LANCE', W / 2, H * 1.06, 5.2, t > 0.7 ? 1 : -1, IP.stand, { still: true }); iVignette(0.4); }],
  // the WISH: LANCE... becomes a boy again
  [34.55, 35.42, (t, u, T) => { iGrad([[0, '#0a0e5a'], [1, '#1a2aa0']]); r9Close('LANCE', T, { s: lerp(9, 8, u), hx: W * 0.46, hy: H * 0.45, face: 1, pz: I2P.look }); ctx.save(); const k = iseg(t, 0.4, 0.75); if (k > 0) { iFlash('#1a2aa0', k); if (k > 0.5) r9Close('LANCEJR', T, { s: 6.5, hx: W * 0.46, hy: H * 0.6, face: 1, pz: I2P.look }); iGlow(W * 0.46, H * 0.55, 400, '#8ab8ff', 0.6 * (1 - Math.abs(k - 0.5) * 2)); } ctx.restore(); }, 0.2],
  [35.42, 35.86, (t, u, T) => { iGrad([[0, '#0a2060'], [1, '#1a4a98']]); for (let i = 0; i < 4; i++) { const x = W * (0.12 + i * 0.29); ctx.fillStyle = '#c8d8f8'; ctx.fillRect(x - 130, H * 0.3, 26, H * 0.55); ctx.strokeStyle = '#c8d8f8'; ctx.lineWidth = 20; ctx.beginPath(); ctx.arc(x, H * 0.34, 118, Math.PI, 0); ctx.stroke(); ctx.fillRect(x + 107, H * 0.33, 22, H * 0.52); } ctx.fillStyle = '#0a1440'; ctx.fillRect(-OX, H * 0.84, SW, H); iFig('LANCEJR', W * 0.41, H * 0.86, 2.0, 1, IP.stand, { still: true }); }],
  // the balls BLOW - Captain Heel's plan, gone - and scatter
  [35.86, 36.3, (t, u, T) => { gHall(T); iFig('AIDEN', W / 2, H * 0.9, 3.4, 1, IP.hurt, { still: true }); iGlow(W / 2, H * 1.05, 420 + 700 * u, '#ffe08a', 1); iSpeedLines(W / 2, H, 34, '#fff6d8', 0.9, 160, T, 381, 26); for (let i = 0; i < 7; i++) i2Ball(W * (0.2 + i * 0.1), H * 0.95, 44, 1, i, 1, i + 1); }],
  [36.3, 37.0, (t, u, T) => { iGrad([[0, '#8a7ad8'], [1, '#fff4d8']]); iSpeedLines(W / 2, H * 0.9, 50, '#ffffff', 0.9, 60, T, 382, 24); for (let i = 0; i < 7; i++) { const a = -2.7 + i * 0.37, d = 160 + 800 * iseg(t, 0, 0.75); i2Ball(W / 2 + Math.cos(a) * d, H * 0.95 + Math.sin(a) * d, 60, 1, T * 6, 1, i + 1); } iFlash('#fffaf0', iseg(t, 0.3, 0.6)); }],
  [37.0, 38.0, (t, u, T) => { iGrad([[0, '#02081e'], [1, '#0e3a78']]); iCloudBank(H * 0.95, 0.9, T, 30, 391, ['#1a4a88', '#0e3266', '#08224a'], 10, 0.8); gIsland(W * 0.46, H * 0.72, 1.35); const L = 200 + 900 * iEase.out(iseg(t, 0, 0.7)); ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 7; i++) { const a = i * 0.8976 + 0.3, x = W * 0.42, y = H * 0.36; iStreakTrail(x + Math.cos(a) * L, y + Math.sin(a) * L, x + Math.cos(a) * L * 0.2, y + Math.sin(a) * L * 0.2, '#ffb84a', 0.9, 10); i2Ball(x + Math.cos(a) * L, y + Math.sin(a) * L, 12, 1, 0, 1, i + 1); } ctx.restore(); iGlow(W * 0.42, H * 0.36, 260 * (1 - u) + 40, '#ffd890', 1 - u * 0.6); iFlash('#fff', 1 - iseg(t, 0, 0.25)); }],
  // ---- THE ONE-ON-ONES ----
  [38.0, 38.6, (t, u, T) => { gSky(T, ['#0a8aa8', '#3ac0d0', '#b0f0f0'], -500); const S = i2Shoot(W * 0.2, H * 0.72, 2.7, 1, T, { rate: 9 }); i2Reel('HUNTER', W * 0.78, H * 0.8, 2.5, -1, (t * 2.6) % 1, { lift: 30 }); i2Hit(W * 0.76, H * 0.5, 70, '#9aff5a', (t * 2.6) % 1); }],
  [38.6, 39.55, (t, u, T) => { r8Desert(T * 500); const hit = t < 0.48 ? t : t - 0.48, per = 0.48; r8Beat(t < 0.48 ? 'COLTEN' : 'HUNTER', t < 0.48 ? 'HUNTER' : 'COLTEN', W * 0.42 * (t < 0.48 ? 1 : 1.35), H * 0.93, 3, t < 0.48 ? 1 : -1, t < 0.48 ? 'sideGround' : 'stomp2', hit, per, { col: t < 0.48 ? '#46e05a' : '#4dff6a', T, fig: t < 0.48 ? { fist: true, hot: true } : { hForm: 1 }, gap: 110 }); }],
  [39.55, 40.26, (t, u, T) => { ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(-0.28); ctx.scale(1.35, 1.35); ctx.translate(-W / 2, -H / 2); r8Desert(-T * 900); const k = iEase.in(iseg(t, 0, 0.7)), x = lerp(W * 0.9, W * 0.42, k), s = lerp(0.8, 4.6, k), y = lerp(H * 0.66, H * 1.02, k); gAura(x, y, s, T, 0.8, { tall: 1.4, wide: 1.7 }); iFig('LANCEJR', x, y, s, -1, IP.fly, SSJ); iStreaks(2.9, 16, '#ffe8b0', 0.7, T, 401, 600, 5); ctx.restore(); }],
  [40.26, 41.0, (t, u, T) => { iGrad([[0, '#1a6aa8'], [1, '#a0dce8']]); iCloudBank(H * 1.02, 0.8, T, 200, 411); const a = t < 0.37; r8Beat(a ? 'SEVON' : 'FLAMEKING', a ? 'FLAMEKING' : 'SEVON', W * (a ? 0.4 : 0.62), H * 0.9, 3.2, a ? 1 : -1, a ? 'sideGround' : 'sideGround', a ? t : t - 0.37, 0.37, { col: a ? '#ff8a1a' : '#ffd04a', T }); if ((a ? t : t - 0.37) > 0.15) c6Fire && gFire(T, W * 0.5, H * 0.65, 0.35, 0.5, 412); }],
  // LANCE, the light behind him
  [41.0, 41.46, (t, u, T) => { iGrad([[0, '#fff0a8'], [1, '#f0d8f0']]); iGlow(W / 2, H * 0.4, 700, '#fff8d8', 1); gFace('LANCE', T, { s: 10 + u, hx: W / 2, hy: H * 0.47, face: 1, pz: I2P.look, glow: '#fffbe0' }); const g = ctx.createLinearGradient(0, H * 0.5, 0, H); g.addColorStop(0, 'rgba(60,30,90,0)'); g.addColorStop(1, 'rgba(60,30,90,0.55)'); ctx.fillStyle = g; ctx.fillRect(-OX, 0, SW, H + OY); }],
  // ...COLBALIAS doesn't like it
  [41.46, 42.3, (t, u, T) => { iGrad([[0, '#0a1a5a'], [1, '#c8d84a']], 0, 0, 0, H); iSpeedLines(W * 0.2, H, 20, '#e8f07a', 0.3, 200, T, 421, 14); const hd = gFace('COLBALIAS', T, { s: 10.5, hx: W * (0.5 + 0.05 * iseg(t, 0.4, 0.6)), hy: H * 0.46, face: -1, pz: t > 0.42 ? IP.hurt : IP.stand, shake: t > 0.42 ? 10 : 0 }); ctx.fillStyle = '#c8f0ff'; ctx.strokeStyle = '#2a5a8a'; ctx.lineWidth = 3; for (let i = 0; i < 4; i++) { const x = hd.x - 60 + i * 42, y = hd.y - 90 + ((T * 260 + i * 70) % 260); ctx.beginPath(); ctx.moveTo(x, y - 22); ctx.quadraticCurveTo(x + 15, y + 6, x, y + 12); ctx.quadraticCurveTo(x - 15, y + 6, x, y - 22); ctx.fill(); ctx.stroke(); } }],
  // COLBY and HAILIE watch the green light come up out of HUNTER
  [42.3, 42.86, (t, u, T) => { iGrad([[0, '#04281a'], [1, '#1a7a4a']]); ctx.fillStyle = '#0a3a28'; for (let i = 0; i < 5; i++) ctx.fillRect(i * 280 - 40, H * 0.1, 200, H * 0.4); ctx.fillStyle = '#2a9a5a'; ctx.beginPath(); ctx.ellipse(W * 0.66, H * 0.95, 760, 220, 0, 0, 7); ctx.fill(); iSpeedLines(W * 0.7, H * 0.55, 30, '#04180e', 0.7, 330, T, 431, 14); iFig('HUNTER', W * 0.7, H * 0.84, 2.0, -1, IP.kneel, { hForm: 3, glow: '#3aff7a', blur: 40 }); iGlow(W * 0.7, H * 0.5, 260 + 200 * u, '#3aff8a', 1); iFig('COLBY', W * 0.16, H * 1.08, 3.5, 1, IP.stand, { still: true, noScythe: true }); iFig('HAILIE', W * 0.32, H * 1.08, 3.3, 1, IP.stand, { still: true }); }],
  [42.86, 43.86, (t, u, T) => { iFill('#0a8a3a'); for (let i = 0; i < 40; i++) { const a = ih(i, 441) * 6.283, d = ih(i, 442) * 520 * (0.5 + u); iGlow(W / 2 + Math.cos(a) * d * 1.5, H / 2 + Math.sin(a) * d, 180 + 130 * ih(i, 443), '#7affa0', 0.8); } iFig('HUNTER', W * 0.5, H * 1.0, 3 + u * 0.6, 1, IP.roar, { still: true, hForm: 3, tint: '#0a7a34' }); iFlash('#e0ffe8', 1 - iseg(t, 0, 0.35)); }],
  [43.86, 44.5, (t, u, T) => { iGrad([[0, '#d8ccb0'], [1, '#8a7a60']]); ctx.strokeStyle = '#6a5a44'; ctx.lineWidth = 8; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(W * 0.55 + i * 70, -20); ctx.lineTo(W * 0.52 + i * 75 + ih(i, 451) * 40, H + 20); ctx.stroke(); } gFace('OLDMAN', T, { s: 10.5, hx: W * 0.42, hy: H * 0.47, face: 1, pz: IP.roar, shake: 14 }); iStreaks(0.4, 10, '#fff2b0', 0.9, T, 452, 700, 6); }],
  // ---- THREE HANDS, THREE BALLS OF KI ----
  [44.5, 45.06, (t, u, T) => { gDrift(T); gHand('SEVON', 11, 1, I2P.push, W * 0.4, H * 0.42, 150 * iEase.back(iseg(t, 0.22, 0.42)), T, { sheathed: true }); }],
  [45.06, 45.74, (t, u, T) => { gDrift(T, 94); gHand('HAILIE', 11, -1, I2P.push, W * 0.62, H * 0.45, 165 * iEase.back(iseg(t, 0.3, 0.5)), T); }],
  [45.74, 46.36, (t, u, T) => { gDrift(T, 98); gHand('LANCEJR', 11, 1, I2P.push, W * 0.38, H * 0.5, 165 * iEase.back(iseg(t, 0.2, 0.42)), T); }],
  [46.36, 46.62, (t, u, T) => { gDrift(T); const x = W * 0.36; iFig('SEVON', x, H * 1.04, 5.4, 1, I2P.push, { still: true, sheathed: true }); const h = iHand('SEVON', x, H * 1.04, 5.4, 1, I2P.push); gOrb(h.x + 90, h.y, 50 + 90 * u, '#ffe94a', T); }],
  [46.62, 46.86, (t, u, T) => { gDrift(T, 94); const x = W * 0.66; iFig('HAILIE', x, H * 1.04, 5.4, -1, I2P.push, { still: true }); const h = iHand('HAILIE', x, H * 1.04, 5.4, -1, I2P.push); gOrb(h.x - 90, h.y, 50 + 90 * u, '#ffe94a', T); }],
  [46.86, 47.16, (t, u, T) => { gDrift(T, 98); const h = iHand('LANCEJR', W * 0.44, H * 1.02, 5.2, -1, I2P.pull); iSpeedLines(h.x, h.y, 26, '#ffe94a', 0.9, 80, T, 461, 24); iFig('LANCEJR', W * 0.44, H * 1.02, 5.2, -1, I2P.pull, { still: true }); gOrb(h.x, h.y, 70 + 40 * u, '#ffe94a', T); }],
  [47.16, 47.62, (t, u, T) => { iGrad([[0, '#0a0a2a'], [1, '#2a3a8a']]); iFig('LANCEJR', W * 0.12, H * 0.5, 1.5, 1, I2P.push, { still: true }); iFig('COLBALIAS', W * 0.82, H * 0.9, 3, -1, gP.shield, { still: true }); gOrb(lerp(W * 0.25, W * 0.7, iEase.in(u)), lerp(H * 0.36, H * 0.55, u), lerp(80, 820, iEase.in(u)), '#fff07a', T); iFlash('#fffdd8', iseg(u, 0.55, 0.9)); }],
  // THE DRAGON over the whole sky
  [47.62, 50.2, (t, u, T) => { iGrad([[0, '#04161e'], [0.6, '#12444e'], [1, '#1a3a9a']]); for (let i = 0; i < 9; i++) { ctx.fillStyle = `rgba(${i % 2 ? '110,170,170' : '4,24,34'},0.22)`; ctx.beginPath(); ctx.ellipse(W / 2 + Math.sin(T * 0.3 + i) * 300, H * (0.08 + i * 0.1), 800, 34, 0.06 * (i % 3 - 1), 0, 7); ctx.fill(); } gz(0.92 + u * 0.3, W / 2, H * 0.34, () => { g12Dragon(T, 1.15, W / 2, H * 0.34); }); gIsland(W / 2, H * 0.8, 1.2); if (ih(Math.floor(T * 5), 471) < 0.35) iBolt(W * ih(Math.floor(T * 5), 472), -20, W * ih(Math.floor(T * 5), 473), H * 0.6, '#c8e8ff', 4, Math.floor(T * 5)); iFlash('#fffdd8', 1 - iseg(t, 0, 0.7)); iVignette(0.45); }],
  // THE WHOLE CAST under its eyes, and the light coming off the kid
  [50.2, 52.42, (t, u, T) => { iGrad([[0, '#1a0208'], [0.5, '#8a0c14'], [1, '#c83a1a']]); ctx.fillStyle = 'rgba(20,0,6,0.5)'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.ellipse(((ih(i, 481) * 1700 + T * 70) % 1700) - 200, H * (0.05 + i * 0.07), 330, 24, 0, 0, 7); ctx.fill(); } gEyes(W / 2, H * 0.2, 1.05 + u * 0.08, T); iGlow(W / 2, H * 0.86, 360 + 300 * u, '#ffb84a', 0.8, false);
    gz(1 + u * 0.06, W / 2, H, () => { const row = (L, y, k) => L.forEach(([c, x, f]) => iFig(c, W * x, H * y, k, f, c === 'OLDMAN' ? OM_STANCE : c === 'LANCE' ? IP.stand : iIdle(c), {}));
      ctx.fillStyle = '#2a0408'; ctx.beginPath(); ctx.moveTo(-60, H); for (let i = 0; i <= 16; i++) ctx.lineTo(i * 84 - 30, H * (0.775 + 0.02 * ih(i, 483))); ctx.lineTo(W + 60, H); ctx.fill();
      row([['HUNTER', 0.1, 1], ['OLDMAN', 0.29, 1], ['LANCE', 0.5, 1], ['FLAMEKING', 0.71, -1], ['AIDEN', 0.9, -1]], 0.8, 2.3); 
      row([['COLTEN', 0.17, 1], ['SEVON', 0.36, 1], ['HAILIE', 0.64, -1], ['COLBY', 0.83, -1]], 0.99, 2.7); });
    for (let i = 0; i < 7; i++) i2Ball(W / 2 + Math.cos(i * 0.8976 + T) * 120, H * 0.93 + Math.sin(i * 0.8976 + T) * 26, 15, 1, 0, 1, i + 1); iFig('LANCEJR', W / 2, H * 0.97, 1.9, 1, IP.kneel, { still: true, glow: '#fff0a0' }); iSpeedLines(W / 2, H * 0.85, 16, '#ffe89a', 0.1 + u * 0.22, 120, T, 482, 12); iVignette(0.4); iFlash('#fff4c8', iseg(t, 1.95, 2.2)); }],
  // ---- THE CHOIR, one last time ---- LANCE, all gold
  [52.42, 53.05, (t, u, T) => { iGrad([[0, '#fff8d8'], [1, '#fff0b0']]); iSpeedLines(W / 2, H / 2, 60, '#ffb81a', 0.8, 230, T, 491, 22); const s = lerp(2.4, 3.3, u); iAura(W / 2, H * 0.62 + s * 62, s, '#ffc81a', T, 0.9, { tall: 1.8, wide: 1.9, normal: true, inner: '#ffe88a' }); iFig('LANCE', W / 2, H * 0.62 + s * 62, s, 1, gP.up, SSJ); iFlash('#fff', 1 - iseg(t, 0, 0.15)); }],
  [53.05, 53.72, (t, u, T) => { gFace('LANCE', T, { bg: ['#fff4c0', '#ffd88a'], lines: '#ffffff', la: 0.9, s: 13.5 + u * 2, hx: W / 2, hy: H * 0.5, face: 1, pz: gP.up, lf: 1, tf: true, glow: GOLD, shake: 20, eyes: '#6af0ff', eyeS: 0.7 }); }, 0.12],
  // COLBALIAS roars back
  [53.72, 54.02, (t, u, T) => gFace('COLBALIAS', T, { bg: ['#120608', '#5a0a10'], s: 13, hx: W * 0.5, hy: H * 0.5, face: 1, pz: IP.stand, shake: 10 })],
  [54.02, 54.25, (t, u, T) => gFace('COLBALIAS', T, { bg: ['#000', '#2a0406'], s: 24, hx: W * 0.36, hy: H * 0.56, face: 1, pz: IP.stand, eyes: '#ff2a2a', eyeS: 1 })],
  [54.25, 55.0, (t, u, T) => { iGrad([[0, '#fff4ff'], [1, '#e8c8e0']]); iSpeedLines(W / 2, H * 0.4, 50, '#c0143a', 0.45, 260, T, 501, 14); const s = lerp(8.5, 5, iEase.out(u)); iAura(W / 2, H * (0.4 + 0.18 * s), s, '#b0001a', T, 0.8, { normal: true, tall: 1.5, wide: 1.7, inner: '#ff4a5a' }); gFace('COLBALIAS', T, { s, hx: W / 2, hy: H * 0.36, face: 1, pz: IP.roar, shake: 14 }); }],
  // LANCE - SUPER SAIYAN GOD - and Colbalias, locked up
  [55.0, 55.77, (t, u, T) => { iGrad([[0, '#1a0a2a'], [1, '#f0c0b0']]); iSpeedLines(W / 2, H / 2, 40, '#ffffff', 0.35, 240, T, 511); const j = (ih(Math.floor(T * 30), 1) - 0.5) * 12; iFig('COLBALIAS', W * 0.66 + j, H * 1.02, 5, -1, pose({ lean: 0.3, bob: -10, armA: [1.55, 0.05], armB: [1.35, -0.2], legA: [0.8, 0.4], legB: [-0.8, 0.3] }), { still: true }); iAura(W * 0.33, H * 1.02, 5, '#ff3a3a', T, 0.6, { tall: 1.4 }); g12God(() => iFig('LANCE', W * 0.33 - j, H * 1.02, 5, 1, pose({ lean: 0.3, bob: -10, armA: [1.55, -0.05], armB: [1.35, 0.2], legA: [0.8, 0.4], legB: [-0.8, 0.3] }), { still: true, glow: '#ff4a4a', blur: 20 })); gBolts(W * 0.5, H * 0.56, 110, 4, '#ffb0c8', T, 5); }],
  [55.77, 56.58, (t, u, T) => { const h = t % 0.27, i = Math.floor(t / 0.27); iGrad([[0, '#2a0a1a'], [1, '#ffd0b0']]); g12God(() => r8Beat('LANCE', 'COLBALIAS', W * (0.3 + i * 0.08), H * 1.02, 3.7, 1, ['jab3', 'highKick', 'meteorFist'][i % 3], h, 0.27, { col: '#ff5a4a', T, gap: 84, fig: { glow: '#ff4a4a' } })); iStreaks(0, 14, '#fff', 0.5, T, 521, 500, 4); iFlash('#fff', iseg(t, 0.72, 0.81)); }],
  // he winds up, red light pouring out of his hands
  [56.58, 58.02, (t, u, T) => { iGrad([[0, '#fbfbe0'], [1, '#f0f0c4']]); const s = lerp(5.4, 3.5, iEase.out(u)), x = lerp(W * 0.4, W * 0.5, iEase.out(u)), y = H * 0.55 + s * 62; const h = g12God(() => iHand('LANCE', x, y, s, 1, gP.behind)); ctx.save(); for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.25 + t * 0.12, w = 0.012 + 0.012 * ih(i, 531); ctx.fillStyle = i % 2 ? '#d8482a' : '#e87850'; ctx.beginPath(); ctx.moveTo(h.x, h.y); ctx.lineTo(h.x + Math.cos(a - w) * 1700, h.y + Math.sin(a - w) * 1700); ctx.lineTo(h.x + Math.cos(a + w) * 1700, h.y + Math.sin(a + w) * 1700); ctx.fill(); } ctx.restore(); g12God(() => iFig('LANCE', x, y, s, 1, gP.behind, { still: true })); gOrb(h.x, h.y, 26 + 44 * u, '#ff4a2a', T); }],
  // and lets it go - straight at US
  [58.02, 58.52, (t, u, T) => { iGrad([[0, '#fbfbe0'], [1, '#f0f0c4']]); g12God(() => iFig('LANCE', W / 2, H * 0.62, 2.7, 1, IP.ready, { still: true })); const k = iEase.in(iseg(t, 0, 0.32)), r = lerp(40, 1700, k), g = ctx.createLinearGradient(0, H * 0.3, 0, H); g.addColorStop(0, '#d8502a'); g.addColorStop(1, '#a8281a'); ctx.fillStyle = g; ctx.shadowColor = '#ff8a5a'; ctx.shadowBlur = 40; ctx.beginPath(); ctx.moveTo(W / 2 - 40 - 120 * k, H * 0.4 - k * 400); ctx.lineTo(W / 2 + 40 + 120 * k, H * 0.4 - k * 400); ctx.lineTo(W / 2 + r, H + 60); ctx.lineTo(W / 2 - r, H + 60); ctx.fill(); ctx.shadowBlur = 0; iFlash('#bc4722', iseg(t, 0.2, 0.36)); }],
  // THE LOGO: fire, the dragon, and DOODLE BROTHERS written in lightning
  [58.52, 64.07, (t, u, T) => {
    gStorm(T); g12Dragon(T, 0.85, W / 2, H * 0.17); const f = 1 - iseg(t, 1.1, 1.9); if (f > 0) gFire(T * 1.5, W * 0.5 + iEase.in(iseg(t, 0.9, 1.9)) * 500, H * (0.22 + 0.5 * iseg(t, 0.8, 1.7)), 1.15, f);
    if (t < 0.25) iStreakTrail(W * 0.35, H * 0.62, W * 1.1, H * 0.6, '#ff2a2a', 1 - t * 4, 50);
    const dk = iseg(t, 2.1, 3.0); if (dk > 0) { iFlash('#0a0806', dk); if (dk >= 1) { iCloseUp('COLBALIAS', 19, 1, IP.stand, W * 0.46, H * 0.5, {}); iFlash('#0a0806', 1 - 0.32 * iseg(t, 3.0, 3.7)); } }
    if (t < 2.4) gScratch(T, 0.6 * (1 - dk)); gLogo(t - 0.3, T); iFlash('#bc4722', 1 - iseg(t, 0, 0.12)); iFlash('#f4fffc', t > 0.93 ? 1 - iseg(t, 1.05, 1.3) : 0); iFlash('#000', iseg(t, 4.95, 5.45));
  }],
];
// a DISSOLVE between two shots (the GT opening is full of them): the new shot fades in over the last frame of the old one
let g12Off = null;
for (const s of G12) { const f = s[2]; s[2] = (t, u, T) => gz(1.05, W / 2, H / 2, () => f(t, u, T)); }
const R12_SCENES = G12.map((s, i) => !s[3] ? s : [s[0], s[1], (t, u, T) => {
  if (t >= s[3] || !i) return s[2](t, u, T);
  const p = G12[i - 1], d = p[1] - p[0]; p[2](d - 0.001, 1, T);
  if (!g12Off) g12Off = document.createElement('canvas'); if (g12Off.width !== canvas.width) { g12Off.width = canvas.width; g12Off.height = canvas.height; }
  const m = ctx, x = g12Off.getContext('2d'); x.setTransform(m.getTransform()); ctx = x; try { s[2](t, u, T); } finally { ctx = m; }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = t / s[3]; ctx.drawImage(g12Off, 0, 0); ctx.restore();
}]);
const R12_SHAKE = [[8.5, 0.5, 8], [9.42, 0.9, 9], [10.69, 0.35, 16], [12.0, 0.5, 10], [14.6, 0.3, 8], [17.12, 0.6, 9], [18.45, 0.3, 10], [20.07, 0.5, 12], [22.9, 0.27, 14], [23.9, 0.8, 9], [25.05, 0.45, 14], [27.45, 0.4, 8], [30.0, 0.9, 8], [32.66, 0.3, 14], [35.86, 0.8, 14], [38.8, 0.2, 10], [39.28, 0.2, 14], [40.42, 0.15, 12], [40.8, 0.15, 12], [42.86, 0.8, 12], [47.16, 0.5, 14], [52.42, 1.2, 9], [54.25, 0.7, 12], [55.0, 0.7, 7], [55.88, 0.12, 12], [56.15, 0.12, 12], [56.42, 0.12, 16], [58.1, 0.4, 18], [59.5, 0.45, 14]];
INTROS.push({ id: 'grandtour', src: 'sounds/battle/intro-grand-tour.mp3', len: R12.len, scenes: R12_SCENES, shake: R12_SHAKE });
