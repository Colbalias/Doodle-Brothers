// ============================================================================
// SHOP VIDEO - "COLBALIAS: ORIGIN"  (THE SHOP > VIDEOS, $20,000; sounds/battle/video-colbalias-origin.mp3)
// Where the arcade's final boss came from. COLBALIAS is a Colby from ANOTHER universe - he finds OUR Colby, whispers to him
// to end his best friend... and when Colby's dark power finally breaks loose, Colbalias steps into his body and takes over.
//   LANCE is the friend who won't let him go. COLBY pushes him away - then COLBALIAS stomps.
// Cut like a fan edit: the shot in a SQUARE over a blurred blow-up of itself, a watermark, little subtitles, big shouted words.
//   0:00 the warning, the stranger, the eye        0:23 the valley - the fight starts       1:05 Lance: "COLBY!"
//   1:36 "you never had a family" - the memories   2:11 Lance's power wakes up (red)          2:40 COLBY'S MARKS SPREAD -> COLBALIAS
//   3:12 the last clash                            3:33 the two of them as kids               3:39 the rain - he leaves Lance there
// ============================================================================
const R10 = { src: 'sounds/battle/video-colbalias-origin.mp3', len: 230.5, sq: 560 };
const R10F = `"Trebuchet MS", "Segoe UI", sans-serif`, R10S = '"Times New Roman", Georgia, serif';

// ---------------- WHO'S WHO ----------------
//  L  Lance   LT  Lance TRANSFORMED (super, a red aura)   C  Colby   CC  Colby, the dark marks spreading (red eyes)
//  CB COLBALIAS (Colby's body, taken)   G  COLBALIAS the stranger (the opening)   T  Colten (the third of the team)
const R10W = {
  L: { ch: 'LANCE', o: {} }, LT: { ch: 'LANCE', o: { lf: 1, tf: true }, aura: '#ff5a1a', eyes: '#ff3a1a' },
  C: { ch: 'COLBY', o: {} }, CC: { ch: 'COLBY', o: { glow: '#8a0a1a', blur: 16 }, eyes: '#ff2020', marks: true },
  CB: { ch: 'COLBALIAS', o: {}, eyes: '#ff2020', aura: '#8a0a2a' }, G: { ch: 'COLBALIAS', o: {}, eyes: '#ff2020' },
  T: { ch: 'COLTEN', o: {} },
};
const r10Who = k => R10W[k] || R10W.L;
const r10Pz = ch => ch === 'OLDMAN' ? OM_STANCE : IP.stand;
// a whole FIGURE (aura behind it, glowing eyes if they've got them)
function r10Fig(k, x, y, s, face, pz, T, o = {}) {
  const w = r10Who(k); pz = pz || r10Pz(w.ch);
  if (w.aura && o.aura !== false) iAura(x, y, s, w.aura, T, o.auraA ?? 0.7, { tall: 1.4, wide: 1.2, sparks: 5 });
  iFig(w.ch, x, y, s, face, pz, { still: true, ...w.o, ...(o.fig || {}), ...(o.noScythe || w.ch === 'COLBY' && o.bare ? { noScythe: true } : {}), alpha: o.alpha, tint: o.tint, rot: o.rot });
  if (w.eyes && o.eyes !== false && !o.tint) iEyes(iHead(w.ch, x, y, s, face, pz), face, w.eyes, o.eyeA ?? 1, o.eyeS || 0.9);
}
// a FACE, close
function r10Face(k, T, o = {}) {
  const w = r10Who(k), face = o.face || 1, pz = o.pz || { ...r10Pz(w.ch), lean: o.lean ?? 0.04 }, s = o.s || 10;
  const sh = o.shout ? (ih(Math.floor(T * 30), 3) - 0.5) * 10 : 0;
  if (w.aura && o.aura !== false) { const h0 = iHead(w.ch, 0, 0, s, face, pz); iAura(W / 2 - h0.x + sh, (o.hy ?? H * 0.52) - h0.y, s, w.aura, T, 0.55, { tall: 1.3, wide: 1.3 }); }
  const hd = iCloseUp(w.ch, s, face, pz, (o.hx ?? W / 2) + sh, (o.hy ?? H * 0.52) + sh * 0.5, { ...w.o, tint: o.tint, alpha: o.alpha, noScythe: true });
  if (w.marks || o.marks) r10Marks(hd, T, o.marks ?? 1);
  if (o.blood) { ctx.save(); ctx.strokeStyle = '#c81a1a'; ctx.lineWidth = hd.r * 0.06; ctx.lineCap = 'round'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(hd.x - hd.r * (0.5 - i * 0.12), hd.y + hd.r * (0.1 + i * 0.1)); ctx.lineTo(hd.x - hd.r * (0.2 - i * 0.12), hd.y + hd.r * (0.35 + i * 0.1)); ctx.stroke(); } ctx.restore(); }
  const ec = 'eyes' in o ? o.eyes : w.eyes; if (ec && !o.tint) iEyes(hd, face, ec, o.eyeA ?? 1, o.eyeS || 1.1);
  if (ec === '#ff2020' && w.ch === 'COLBY' && !o.tint) { ctx.save(); ctx.globalAlpha = o.eyeA ?? 1; r10Sharingan(hd.x + face * hd.r * 0.42, hd.y - hd.r * 0.12, hd.r * 0.2 * (o.eyeS || 1.1), T); ctx.restore(); }
  if (o.tear) { ctx.save(); ctx.fillStyle = '#bfe8ff'; const ty = hd.y + hd.r * (0.05 + ((T * 0.6) % 1) * 0.6); ctx.beginPath(); ctx.ellipse(hd.x + face * hd.r * 0.42, ty, hd.r * 0.035, hd.r * 0.06, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
  if (o.shout) iSpeedLines(hd.x, hd.y, 26, '#ffffff', 0.22, hd.r * 1.6, T, 2011);
  return hd;
}
// THE DARKNESS creeping over him - a dark-red shadow that spreads across his head (k = how far it's got)
function r10Marks(hd, T, k) {
  if (k <= 0) return;
  ctx.save(); const g = ctx.createRadialGradient(hd.x - hd.r * 0.3, hd.y - hd.r * 0.2, 0, hd.x - hd.r * 0.3, hd.y - hd.r * 0.2, hd.r * (0.4 + k * 1.4));
  g.addColorStop(0, `rgba(40,0,8,${0.55 * Math.min(1, k * 1.5)})`); g.addColorStop(1, 'rgba(40,0,8,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(hd.x, hd.y, hd.r * 1.02, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  iGlow(hd.x, hd.y, hd.r * 1.6, '#8a0a1a', 0.25 * k);
}
// COLBY'S RED EYE: red iris, black pupil, a thin ring - three tomoe turning on it (x, y, r = the iris)
function r10Sharingan(x, y, r, T, spin = 1.2) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#d0101a'; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#1a0004'; ctx.lineWidth = Math.max(1, r * 0.06); ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = Math.max(1, r * 0.035); ctx.beginPath(); ctx.arc(0, 0, r * 0.58, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#0a0004'; ctx.beginPath(); ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.rotate(T * spin);
  for (let i = 0; i < 3; i++) { ctx.save(); ctx.rotate(i * Math.PI * 2 / 3); ctx.translate(r * 0.58, 0);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.13, 0, Math.PI * 2); ctx.fill();                                    // the head of the comma
    ctx.beginPath(); ctx.moveTo(r * 0.12, -r * 0.05); ctx.quadraticCurveTo(r * 0.1, r * 0.28, -r * 0.12, r * 0.34); ctx.quadraticCurveTo(r * 0.02, r * 0.18, -r * 0.1, r * 0.05); ctx.closePath(); ctx.fill();   // its tail
    ctx.restore(); }
  ctx.restore();
}
// a GIANT EYE (iris: L blue / LT red slit / C black / CR red + one scythe blade / CB red + three blades turning / bw = grey)
function r10Eye(kind, T, o = {}) {
  const bw = o.bw;
  iGrad(bw ? [[0, '#3a3a3a'], [1, '#8a8a8a']] : [[0, o.skin || '#e8c8b0'], [1, '#c8a890']]);
  ctx.save(); ctx.translate(W / 2, H * 0.52); const z = 1 + (o.zoom || 0); ctx.scale(z, z);
  ctx.fillStyle = bw ? '#e8e8e8' : '#ffffff'; ctx.strokeStyle = '#1a0a0a'; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(-330, 20); ctx.quadraticCurveTo(-40, -220, 330, -10); ctx.quadraticCurveTo(40, 170, -330, 20); ctx.fill(); ctx.stroke();
  ctx.save(); ctx.clip();
  const col = { L: '#3a8ae8', LT: '#e82a1a', C: '#1a1a24', CR: '#d81a1a', CB: '#c8101a' }[kind] || '#1a1a24';
  ctx.fillStyle = bw ? '#5a5a5a' : col; ctx.beginPath(); ctx.arc(0, 0, 120, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0a0004';
  if (kind === 'LT') { ctx.beginPath(); ctx.ellipse(0, 0, 16, 92, 0, 0, Math.PI * 2); ctx.fill(); }
  else { ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.fill(); }
  if (kind === 'CR') r10Sharingan(0, 0, 120, T, bw ? 0 : 1.6);
  if (kind === 'CB') { const nb = 3, sp = T * 2.4;   // COLBALIAS: three SCYTHE BLADES in the eye
    for (let b = 0; b < nb; b++) { ctx.save(); ctx.rotate(sp + b * Math.PI * 2 / 3); ctx.beginPath(); ctx.moveTo(30, -10); ctx.quadraticCurveTo(110, -60, 104, 20); ctx.quadraticCurveTo(80, -20, 30, 10); ctx.closePath(); ctx.fill(); ctx.restore(); }
    ctx.strokeStyle = '#0a0004'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, 80, 0, Math.PI * 2); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.ellipse(-50, -50, 26, 16, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(-350, -30); ctx.quadraticCurveTo(-40, -260, 350, -50); ctx.stroke();   // the lid
  ctx.restore();
  if (o.label) { ctx.save(); ctx.font = `bold italic 46px ${R10F}`; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 6; ctx.strokeText(o.label, W / 2, H * 0.86); ctx.fillText(o.label, W / 2, H * 0.86); ctx.restore(); }
}
// ---------------- BACKDROPS ----------------
function r10Water(T, tone = '#2a8a9a', o = {}) {
  iGrad([[0, o.top || '#1a5a6a'], [1, tone]]);
  ctx.save(); ctx.strokeStyle = 'rgba(220,250,255,0.5)'; ctx.lineWidth = 3;
  for (let i = 0; i < 10; i++) { const r = ((T * 60 + i * 70) % 700); ctx.globalAlpha = 0.5 * (1 - r / 700); ctx.beginPath(); ctx.ellipse(W / 2 + (ih(i, 2031) - 0.5) * 300, H * (0.4 + ih(i, 2032) * 0.4), r, r * 0.3, 0, 0, Math.PI * 2); ctx.stroke(); }
  ctx.restore();
  if (o.blood) { ctx.fillStyle = '#c81a1a'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(W / 2 + (ih(i, 2033) - 0.5) * 500, H * (0.3 + ih(i, 2034) * 0.5), 14, 6, 0, 0, Math.PI * 2); ctx.fill(); } }
}
function r10Sky(T, o = {}) {
  iGrad(o.cols || [[0, '#5ab0e8'], [1, '#d8f0ff']]);
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < 6; i++) { const x = ((ih(i, 2041) * 1400 + T * 30) % 1400) - 100, y = H * (0.15 + ih(i, 2042) * 0.7), r = 60 + ih(i, 2043) * 60; ctx.beginPath(); ctx.ellipse(x, y, r * 2, r * 0.6, 0, 0, Math.PI * 2); ctx.ellipse(x + r, y - r * 0.3, r, r * 0.5, 0, 0, Math.PI * 2); ctx.fill(); }
}
function r10Rocks(T, o = {}) {
  iGrad([[0, o.c0 || '#4a5a4a'], [1, o.c1 || '#7a8a6a']]);
  ctx.strokeStyle = 'rgba(20,30,20,0.6)'; ctx.lineWidth = 4; for (let i = 0; i < 14; i++) { const x = W / 2 + (ih(i, 2051) - 0.5) * 800, y = H * ih(i, 2052); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 60, y + 40); ctx.lineTo(x + 40, y + 110); ctx.stroke(); }
  if (o.crater) { ctx.fillStyle = 'rgba(30,40,30,0.6)'; ctx.beginPath(); ctx.ellipse(W / 2, H * 0.55, 180, 90, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = 'rgba(10,20,10,0.8)'; for (let i = 0; i < 10; i++) { const an = i * 0.628; ctx.beginPath(); ctx.moveTo(W / 2 + Math.cos(an) * 170, H * 0.55 + Math.sin(an) * 85); ctx.lineTo(W / 2 + Math.cos(an) * 320, H * 0.55 + Math.sin(an) * 170); ctx.stroke(); } }
}
function r10Night(T) {
  iGrad([[0, '#040a1a'], [1, '#1a3a6a']]);
  iGlow(W / 2 + 120, H * 0.3, 160, '#c8d8ff', 0.6); ctx.fillStyle = '#e8f0ff'; ctx.beginPath(); ctx.arc(W / 2 + 120, H * 0.3, 70, 0, Math.PI * 2); ctx.fill();
  r10Crows(T, 14);
}
function r10Crows(T, n, a = 1) {
  ctx.save(); ctx.fillStyle = '#05050a'; ctx.globalAlpha = a;
  for (let i = 0; i < n; i++) { const x = W / 2 + ((ih(i, 2061) - 0.5) * 900 + T * (40 + ih(i, 2062) * 80)) % 900 - 100, y = H * (0.1 + ih(i, 2063) * 0.7) - T * 10, f = Math.sin(T * 12 + i) * 8, sz = 10 + ih(i, 2064) * 12;
    ctx.beginPath(); ctx.moveTo(x - sz, y - f); ctx.quadraticCurveTo(x - sz * 0.4, y - 4, x, y + 3); ctx.quadraticCurveTo(x + sz * 0.4, y - 4, x + sz, y - f); ctx.quadraticCurveTo(x, y + 6, x - sz, y - f); ctx.fill(); }
  ctx.restore();
}
function r10Rain(T, a = 0.6) {
  ctx.save(); ctx.strokeStyle = `rgba(200,220,255,${a})`; ctx.lineWidth = 2;
  for (let i = 0; i < 90; i++) { const x = (ih(i, 2071) * 1400 + T * 200) % 1400 - 60, y = ((ih(i, 2072) * 900 + T * 1500) % 900) - 90; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 10, y + 40); ctx.stroke(); }
  ctx.restore();
}
function r10Fire(T) {
  iGrad([[0, '#3a0a04'], [1, '#c83a0a']]);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 26; i++) { const x = W / 2 + (ih(i, 2081) - 0.5) * 760, ph = (T * 1.5 + ih(i, 2082)) % 1, y = H * (1 - ph * 0.9), r = 60 + ih(i, 2083) * 90;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,220,120,0.8)'); g.addColorStop(0.5, 'rgba(255,90,20,0.5)'); g.addColorStop(1, 'rgba(255,40,0,0)'); ctx.fillStyle = g; ctx.globalAlpha = 1 - ph; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
// THE FINAL VALLEY - one fixed place for the whole fight: the two stone giants (Lance left, Colbalias right) carved into the cliffs, the falls between them, the river below
const R10A = { xL: 0.19, xR: 0.81, base: 0.93, ss: 4.0 };
function r10Arena(T, o = {}) {
  iGrad([[0, '#45627c'], [0.55, '#95b0c2'], [1, '#c6d6de']]);
  ctx.fillStyle = '#86a0b0'; ctx.beginPath(); ctx.moveTo(-OX, H * 0.6); for (let i = 0; i <= 14; i++) ctx.lineTo(-OX + SW * i / 14, H * (0.26 + ih(i, 9101) * 0.12)); ctx.lineTo(W + OX, H * 0.6); ctx.fill();   // far hills
  const wx0 = W * 0.39, wx1 = W * 0.61, wy0 = H * 0.15, wy1 = H * 0.8;   // THE FALLS
  ctx.fillStyle = '#cfe6ee'; ctx.fillRect(wx0, wy0, wx1 - wx0, wy1 - wy0);
  ctx.fillStyle = 'rgba(140,185,205,0.45)'; for (let i = 0; i < 9; i++) ctx.fillRect(wx0 + (i + 0.3) * (wx1 - wx0) / 9, wy0, 5, wy1 - wy0);
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < 24; i++) { const x = wx0 + (i + 0.5) * (wx1 - wx0) / 24, y = wy0 + ((T * 420 + ih(i, 9102) * 600) % (wy1 - wy0)); ctx.fillRect(x - 2, y, 4, Math.min(40 + ih(i, 9103) * 50, wy1 - y)); }
  for (const sd of [0, 1]) {   // the CLIFFS (left, then the right one mirrored)
    ctx.save(); if (sd) { ctx.translate(W, 0); ctx.scale(-1, 1); }
    ctx.fillStyle = '#5f6d58'; ctx.beginPath(); ctx.moveTo(-OX, H * 0.08); ctx.lineTo(W * 0.2, H * 0.1); ctx.lineTo(W * 0.37, H * 0.13); ctx.lineTo(W * 0.4, H * 0.3); ctx.lineTo(W * 0.385, H * 0.5); ctx.lineTo(W * 0.405, H * 0.82); ctx.lineTo(-OX, H * 0.82); ctx.fill();
    ctx.fillStyle = '#7a8c62'; ctx.beginPath(); ctx.moveTo(-OX, H * 0.06); ctx.lineTo(W * 0.2, H * 0.08); ctx.lineTo(W * 0.37, H * 0.12); ctx.lineTo(W * 0.37, H * 0.145); ctx.lineTo(W * 0.2, H * 0.11); ctx.lineTo(-OX, H * 0.1); ctx.fill();   // (grass on top)
    ctx.strokeStyle = 'rgba(30,40,28,0.45)'; ctx.lineWidth = 4; for (let i = 0; i < 9; i++) { const y = H * (0.2 + i * 0.07), x0 = W * (0.02 + ih(i, 9104) * 0.1); ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + W * (0.12 + ih(i, 9105) * 0.14), y + 10 - ih(i, 9106) * 20); ctx.stroke(); }
    ctx.restore();
  }
  iFig('LANCE', W * R10A.xL, H * R10A.base, R10A.ss, 1, IP.stand, { still: true, tint: '#a3ab9f' });       // the STATUES
  iFig('COLBALIAS', W * R10A.xR, H * R10A.base, R10A.ss, -1, IP.stand, { still: true, tint: '#959a92' });
  const rg = ctx.createLinearGradient(0, H * 0.78, 0, H + OY); rg.addColorStop(0, '#4a9aa8'); rg.addColorStop(1, '#1d5866'); ctx.fillStyle = rg; ctx.fillRect(-OX, H * 0.79, SW, H * 0.21 + OY);   // THE RIVER
  ctx.fillStyle = 'rgba(255,255,255,0.75)'; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.ellipse(wx0 + (i + 0.5) * (wx1 - wx0) / 7, H * 0.8, 36 + 10 * Math.sin(T * 6 + i), 10, 0, 0, Math.PI * 2); ctx.fill(); }   // foam
  ctx.save(); ctx.strokeStyle = 'rgba(220,250,255,0.35)'; ctx.lineWidth = 2; for (let i = 0; i < 8; i++) { const r = (T * 50 + i * 60) % 480; ctx.globalAlpha = 1 - r / 480; ctx.beginPath(); ctx.ellipse(W / 2, H * 0.82, r * 1.6, r * 0.12, 0, 0, Math.PI); ctx.stroke(); } ctx.restore();
  if (o.dark) { ctx.fillStyle = 'rgba(8,16,32,0.5)'; ctx.fillRect(-OX, -OY, SW, SH); }
  if (o.rain) r10Rain(T);
}
// where you can STAND (or hang) in the valley - the river, the statues' heads, the top of the falls, the open air
function r10Spots() {
  if (R10A.spots) return R10A.spots;
  const hL = iHead('LANCE', W * R10A.xL, H * R10A.base, R10A.ss, 1, IP.stand), hR = iHead('COLBALIAS', W * R10A.xR, H * R10A.base, R10A.ss, -1, IP.stand);
  return (R10A.spots = [
    { x: W * 0.5, y: H * 0.88, s: 2.1 }, { x: W * 0.32, y: H * 0.9, s: 2.2 }, { x: W * 0.68, y: H * 0.9, s: 2.2 },
    { x: hL.x + 50, y: hL.y - hL.r * 1.05, s: 1.35 }, { x: hR.x - 50, y: hR.y - hR.r * 1.05, s: 1.35 },
    { x: W * 0.5, y: H * 0.5, s: 1.8, air: 1 }, { x: W * 0.38, y: H * 0.36, s: 1.5, air: 1 }, { x: W * 0.62, y: H * 0.58, s: 1.9, air: 1 },
    { x: W * 0.5, y: H * 0.3, s: 1.3, air: 1 }, { x: W * 0.5, y: H * 1.02, s: 3.0 }, { x: W * 0.25, y: H * 0.55, s: 1.7, air: 1 }, { x: W * 0.75, y: H * 0.45, s: 1.7, air: 1 },
  ]);
}
function r10Valley(T, o = {}) {
  r10Arena(T, o);
  if (o.on) for (const [k, side] of o.on) { const hd = iHead(side < 0 ? 'LANCE' : 'COLBALIAS', W * (side < 0 ? R10A.xL : R10A.xR), H * R10A.base, R10A.ss, -side, IP.stand); r10Fig(k, hd.x, hd.y - hd.r * 1.05, 1.1, -side, null, T); }
}
// the backdrop by name
function r10Bg(key, T) {
  switch (key) {
    case 'sky': return r10Sky(T);
    case 'water': return r10Water(T);
    case 'redwater': return r10Water(T, '#8a2a1a', { top: '#3a0a0a' });
    case 'rocks': return r10Rocks(T);
    case 'night': return r10Night(T);
    case 'fire': return r10Fire(T);
    case 'valley': case 'arena': return r10Arena(T);
    case 'rain': iGrad([[0, '#1a2a3a'], [1, '#3a4a5a']]); return r10Rain(T);
    case 'fog': iGrad([[0, '#a8b8b8'], [1, '#e8f0f0']]); return;
    default: { const C = { white: ['#ffffff', '#e8eef0'], dark: ['#06060a', '#1a1a24'], bw: ['#3a3a3a', '#9a9a9a'], warm: ['#e8b878', '#f8e0b8'], pink: ['#c88a9a', '#f0c8d0'], red: ['#3a0404', '#c82a1a'], orange: ['#e8781a', '#ffc87a'], yellow: ['#f0c83a', '#fff0a8'], purple: ['#3a1a6a', '#b88aff'], teal: ['#1a5a6a', '#6ac8d8'], blue: ['#1a3a8a', '#6a9ae8'], grey: ['#5a6a6a', '#b8c8c8'] }[key] || ['#000', '#222'];
      return iGrad([[0, C[0]], [1, C[1]]]); }
  }
}
// ---------------- THE SHOT KINDS ----------------
const R10_MV = { LANCE: ['jab', 'jab2', 'kick1', 'kick2', 'highKick', 'sideGround', 'upGround', 'fair', 'meteorFist', 'dashAttack', 'kiBurst', 'jab4', 'jab3', 'nair', 'bair', 'shurikenAir', 'downGround', 'runAttack'], COLBY: ['jab', 'jab2', 'jab3', 'sideGround', 'dashKickMove', 'upGround', 'nair', 'fair', 'scythe2', 'scythe3', 'dashAttack', 'bair', 'uair', 'downGround', 'nairR', 'fairR', 'runAttack'], COLBALIAS: ['hellFlurry', 'hellCross', 'hookKick', 'sideGround', 'upGround', 'jab2', 'jab4', 'fair', 'twinAxe', 'twinSpin', 'hellSweep', 'cloneSwipe', 'jab', 'jab3', 'nair', 'bair', 'downGround', 'dashAttack', 'cloneFlail', 'runAttack', 'nair', 'nair'], COLTEN: ['jab', 'dashAttack'] };
const r10Mv = (ch, i) => R10_MV[ch] ? R10_MV[ch][i % R10_MV[ch].length] : 'jab';
const R10K = {
  text: (t, u, T, p) => { iFill('#000'); ctx.save(); ctx.textAlign = 'center'; ctx.fillStyle = '#e8e8e8'; ctx.font = `${p.size || 26}px ${R10S}`; p.lines.forEach((l, i) => ctx.fillText(l, W / 2, H / 2 + (i - (p.lines.length - 1) / 2) * (p.size || 26) * 1.6)); ctx.restore(); },
  flash: (t, u, T, p) => { iFill(p.col || '#ffffff'); if (p.k) { r10Bg(p.under || 'white', T); iFlash(p.col || '#ffffff', 1 - u); } },
  face: (t, u, T, p) => { r10Bg(p.bg || 'grey', T); r10Face(p.who, T, { ...p, s: (p.s || 10) * (1 + u * (p.push ?? 0.08)) }); if (p.rain) r10Rain(T); if (p.vig) iVignette(p.vig); },
  eye: (t, u, T, p) => r10Eye(p.who, T, { ...p, zoom: u * 0.12 }),
  stand: (t, u, T, p) => { r10Bg(p.bg || 'grey', T); r10Fig(p.who, W / 2 + (p.x || 0) + (p.dx || 0) * u, H * (p.y || 0.95), p.s || 3.4, p.face || 1, p.pz, T, p); if (p.crows) r10Crows(T, p.crows); if (p.rain) r10Rain(T); },
  fall: (t, u, T, p) => {   // tumbling through the air / sinking through water
    r10Bg(p.bg || 'sky', T); const s = p.s || 3, w = r10Who(p.who);
    if (p.under) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) { ctx.fillStyle = 'rgba(160,220,255,0.08)'; ctx.beginPath(); ctx.moveTo(W / 2 - 300 + i * 120, -OY); ctx.lineTo(W / 2 - 240 + i * 120 + 60, H); ctx.lineTo(W / 2 - 300 + i * 120 + 30, H); ctx.fill(); } ctx.restore();
      ctx.fillStyle = 'rgba(220,250,255,0.6)'; for (let i = 0; i < 14; i++) { const ph = (T * 0.8 + ih(i, 2091)) % 1; ctx.beginPath(); ctx.arc(W / 2 + (ih(i, 2092) - 0.5) * 240, H * (0.9 - ph), 4 + ih(i, 2093) * 6, 0, Math.PI * 2); ctx.fill(); } }
    iFig(w.ch, W / 2 + (p.dx || 0) * u, H * lerp(p.y0 ?? 0.45, p.y1 ?? 0.75, u), s, p.face || 1, IP.hurt, { still: true, ...w.o, rot: (p.spin ?? 0.8) * u + (p.rot || 0), tint: p.tint });
  },
  ssj: (t, u, T, p) => {   // LANCE GOES SUPER SAIYAN: power gathers (k < 0.5), then BURSTS - gold hair, a shockwave, lightning, the ground lifting
    r10Bg(p.bg || 'dark', T); const k = (p.k0 ?? 0) + ((p.k1 ?? 1) - (p.k0 ?? 0)) * u, s = p.s || 4.6, x = W / 2, y = H * 0.96, gone = k >= 0.5, cy = y - 80 * s;
    const sh = (k < 0.5 ? k * 6 : 10 * (1 - (k - 0.5) * 1.6)) * (ih(Math.floor(T * 30), 41) - 0.5); ctx.save(); ctx.translate(sh, sh * 0.6);
    iGlow(x, cy, 160 + 520 * k, gone ? '#ffd24a' : '#ffffff', 0.25 + 0.6 * k);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 18; i++) { const an = ih(i, 4101) * 6.283 + T * 0.3, L = (300 + 700 * k) * (0.6 + ih(i, 4102)); ctx.globalAlpha = (gone ? 0.35 : 0.12) * (0.6 + 0.4 * ih(i, Math.floor(T * 16)));
      ctx.fillStyle = i % 2 ? '#ffe88a' : '#ffffff'; ctx.beginPath(); ctx.moveTo(x, cy); ctx.lineTo(x + Math.cos(an - 0.03) * L, cy + Math.sin(an - 0.03) * L); ctx.lineTo(x + Math.cos(an + 0.03) * L, cy + Math.sin(an + 0.03) * L); ctx.fill(); } ctx.restore();
    ctx.fillStyle = 'rgba(90,80,60,0.9)'; for (let i = 0; i < 16; i++) { const ph = (T * (0.5 + ih(i, 4103)) + ih(i, 4104)) % 1, r = 6 + ih(i, 4105) * 16;   // the rocks lifting off the ground
      ctx.beginPath(); ctx.arc(x + (ih(i, 4106) - 0.5) * 640, y - ph * H * (0.3 + 0.6 * k), r * (0.5 + k), 0, Math.PI * 2); ctx.fill(); }
    iAura(x, y, s, gone ? '#ffcf3a' : '#ffffff', T, gone ? 1.1 : 0.25 + 0.8 * k, { tall: 1.4 + 0.6 * k, wide: 1.2 + 0.4 * k, sparks: gone ? 14 : 4 });
    r10Fig(gone ? 'LT' : 'L', x, y, s, 1, gone ? pose({ lean: -0.08, bob: -8, armA: [1.0, -0.2], armB: [-1.0, -0.2], legA: [0.55, 0.2], legB: [-0.55, 0.2] }) : IP.charge, T, { aura: false });
    if (gone) { ctx.save(); ctx.strokeStyle = '#e8f4ff'; ctx.lineWidth = 4; ctx.shadowColor = '#8ad0ff'; ctx.shadowBlur = 14; for (let i = 0; i < 4; i++) { if (ih(i, Math.floor(T * 14)) < 0.45) continue;   // lightning crackling round him
        let px = x + (ih(i, 4107 + Math.floor(T * 14)) - 0.5) * 70 * s, py = y - ih(i, 4108 + Math.floor(T * 14)) * 150 * s; ctx.beginPath(); ctx.moveTo(px, py); for (let j = 0; j < 5; j++) { px += (ih(i * 7 + j, Math.floor(T * 14)) - 0.5) * 70; py += 18 + ih(j, i) * 20; ctx.lineTo(px, py); } ctx.stroke(); } ctx.restore();
      const w0 = (k - 0.5) * 2; iRing(x, cy, 60 + w0 * 900, 18 * (1 - w0) + 2, '#fff2b0', Math.max(0, 1 - w0)); iFlash('#fff8d0', 1 - w0 * 5); }
    ctx.restore();
  },
  rush: (t, u, T, p) => {   // FLYING IN, seen from above: flat out over the river, the attack thrust out ahead, cloaked in his own energy
    r10OverWater(T); const w = r10Who(p.who), f = p.face || 1, s = p.s || 2.6, x = W / 2 + f * lerp(-620, 380, Math.pow(u, 0.8)), y = H * 0.55 + 6 * Math.sin(T * 7);
    const pz = r10FlyPose(w.ch, T), h = iHand(w.ch, x, y, s, f, pz), r = 22 + 4 * s + 5 * Math.sin(T * 30), dark = p.ball === 'dark';
    r10Cloak(h.x, h.y, s, f, dark ? '#2a2630' : '#ff6a1a', T, 0.85);
    for (let g = 3; g >= 1; g--) iFig(w.ch, x - f * g * 90, y, s, f, pz, { still: true, ...w.o, noScythe: true, alpha: 0.18 - g * 0.04, glow: undefined });
    iFig(w.ch, x, y, s, f, pz, { still: true, ...w.o, noScythe: true }); if (w.eyes) iEyes(iHead(w.ch, x, y, s, f, pz), f, w.eyes, 1, 0.9);
    r10Ball(h.x + f * r * 0.4, h.y, r, p.ball, T);
  },
  collide: (t, u, T, p) => {   // THE COLLISION: both charge in, attacks out - and they MEET: one swelling sphere of both powers
    r10OverWater(T); const A = r10Who(p.a || 'LT'), B = r10Who(p.b || 'CB'), s = p.s || 2.6, hp = p.hit ?? 0.45, y = H * 0.55 + 5 * Math.sin(T * 7);
    const k = Math.pow(clamp(u / hp, 0, 1), 1.6), hit = u >= hp, w0 = hit ? (u - hp) / (1 - hp) : 0, sh = hit ? 14 * (1 - w0 * 0.6) * (ih(Math.floor(T * 30), 51) - 0.5) : 0;
    ctx.save(); ctx.translate(sh, sh * 0.7);
    iSpeedLines(W / 2, H * 0.5, 36, '#ffffff', hit ? 0.5 : 0.3, 220, T, 2301);
    const pA = r10FlyPose(A.ch, T), pB = r10FlyPose(B.ch, T + 0.4);
    const reachA = iHand(A.ch, 0, y, s, 1, r10FlyPose(A.ch)).x, reachB = -iHand(B.ch, 0, y, s, -1, r10FlyPose(B.ch)).x;   // (so on contact their HANDS meet, dead centre)
    const xA = lerp(W / 2 - 700, W / 2 - reachA - 6, k) - (hit ? 14 * w0 : 0), xB = lerp(W / 2 + 700, W / 2 + reachB + 6, k) + (hit ? 14 * w0 : 0);
    const hA = iHand(A.ch, xA, y, s, 1, pA), hB = iHand(B.ch, xB, y, s, -1, pB), r = 40;
    r10Cloak(hA.x, hA.y, s, 1, '#ff6a1a', T, hit ? 0.5 : 0.85); r10Cloak(hB.x, hB.y, s, -1, '#2a2630', T, hit ? 0.5 : 0.85);
    if (!hit) for (let g = 5; g >= 1; g--) { iGlow(hA.x - g * 46, hA.y, r * (1.3 - g * 0.12), '#6ab8ff', 0.5 / g); iGlow(hB.x + g * 46, hB.y, r * (1.3 - g * 0.12), '#ff2a4a', 0.5 / g); }
    if (!hit) for (let g = 3; g >= 1; g--) { const dx = g * 70; iFig(A.ch, xA - dx, y, s, 1, pA, { still: true, ...A.o, alpha: 0.2 - g * 0.05, glow: undefined }); iFig(B.ch, xB + dx, y, s, -1, pB, { still: true, ...B.o, noScythe: true, alpha: 0.2 - g * 0.05, glow: undefined }); }   // afterimages
    iFig(A.ch, xA, y, s, 1, pA, { still: true, ...A.o, rot: 0 }); iFig(B.ch, xB, y, s, -1, pB, { still: true, ...B.o, noScythe: true, rot: 0 });
    if (B.eyes) iEyes(iHead(B.ch, xB, y, s, -1, pB), -1, B.eyes, 1, 0.9);
    if (!hit) { r10Ball(hA.x + r * 0.5, hA.y, r, 'blue', T); r10Ball(hB.x - r * 0.5, hB.y, r, 'dark', T); }
    else { const cx = (hA.x + hB.x) / 2, cy = (hA.y + hB.y) / 2, R0 = 60 + 520 * iEase.out(w0);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 26; i++) { const an = ih(i, 5101) * 6.283 + T * 0.8, L = R0 * (1.4 + ih(i, 5102) * 1.6); ctx.globalAlpha = 0.3 + 0.3 * ih(i, Math.floor(T * 20)); ctx.fillStyle = i % 3 ? '#d8a8ff' : (i % 2 ? '#6ab8ff' : '#ff4a6a');
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(an - 0.025) * L, cy + Math.sin(an - 0.025) * L); ctx.lineTo(cx + Math.cos(an + 0.025) * L, cy + Math.sin(an + 0.025) * L); ctx.fill(); } ctx.restore();
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R0); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, '#e8c8ff'); g.addColorStop(0.75, 'rgba(150,80,255,0.85)'); g.addColorStop(1, 'rgba(90,30,200,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R0, 0, Math.PI * 2); ctx.fill();
      r10Ball(cx - 22, cy, 42 * (1 - w0 * 0.4), 'blue', T); r10Ball(cx + 22, cy, 42 * (1 - w0 * 0.4), 'dark', T);   // the two attacks, palm to palm, grinding against each other
      for (let i = 0; i < 3; i++) { const q = (w0 * 1.6 + i / 3) % 1; iRing(cx, cy, R0 * (0.6 + q * 1.4), 10 * (1 - q), '#ffffff', 0.7 * (1 - q)); }
      iFlash('#ffffff', 1 - w0 * 5); }
    ctx.restore();
  },
  blitz: (t, u, T, p) => {   // SPEED BLITZ: the attacker (a) VANISHES and reappears on the other side every beat - left, right, left - Colby (b) knocked back and forth between them
    r10Bg(p.bg || 'rocks', T); const A = r10Who(p.a || 'LT'), B = r10Who(p.b || 'C'), s = p.s || 3.2, per = p.per || 0.2, sides = p.sides || 'LRLR', sd = p.seed || 0;
    const i = Math.floor(t / per), lt = t - i * per, k = lt / per, f = sides[i % sides.length] === 'R' ? -1 : 1, pf = i ? (sides[(i - 1) % sides.length] === 'R' ? -1 : 1) : -f;
    const jug = p.air ? H * (0.05 + 0.05 * (i % 3)) : 0, cx = W / 2 + Math.sin(i * 2.3 + sd) * 30, y = H * (p.y || 0.9) - jug, mvs = R10_MV[A.ch] || ['jab'], mv = mvs[(i * 3 + sd) % mvs.length];
    const hk0 = (k - 0.4) / 0.45, shk = hk0 > 0 && hk0 < 0.25 ? 14 * (1 - hk0 / 0.25) : 0;
    ctx.save(); if (shk) ctx.translate((ih(i, 3501) - 0.5) * shk * 2, (ih(i, 3502) - 0.5) * shk * 2);
    iSpeedLines(cx, y - 70 * s, 30, '#ffffff', 0.2 + (shk ? 0.2 : 0), 260, T, 3511 + i);
    if (jug) { ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(cx, H * (p.y || 0.9), 200, 22, 0, 0, Math.PI * 2); ctx.fill(); }
    const ax = cx - f * 110 * s, px = cx - pf * 92 * s;
    if (k < 0.3) { const g = 1 - k / 0.3;   // the VANISH: a ghost where he just was, and a streak across to where he is now
      iFig(A.ch, px, y, s, pf, iMovePose(A.ch, mvs[((i - 1) * 3 + sd + mvs.length * 9) % mvs.length], 'strike'), { still: true, ...A.o, alpha: 0.35 * g, glow: undefined });
      ctx.save(); ctx.globalAlpha = 0.8 * g; ctx.strokeStyle = A.aura ? '#fff2b0' : '#ffffff'; ctx.lineCap = 'round'; for (let j = 0; j < 5; j++) { ctx.lineWidth = 10 - j * 1.6; const yy = y - (30 + j * 26) * s * 0.9; ctx.beginPath(); ctx.moveTo(px, yy); ctx.quadraticCurveTo(cx, yy - (40 + j * 10) * (j % 2 ? 1 : -1), ax, yy); ctx.stroke(); } ctx.restore(); }
    if (A.aura) iAura(ax, y, s, A.aura, T, 0.5 * clamp(k / 0.2, 0, 1), { sparks: 6 });
    const c = i2Combo(A.ch, ax, y, s, f, [mv], lt, per, { lunge: 18, reach: 70, fig: { ...A.o, alpha: clamp(k / 0.12, 0.2, 1) } });
    i2Reel(B.ch, cx, y, s, -f, c.hk, { slide: Math.max(0, c.hk) * 16 * s, glow: B.o.glow, lift: jug ? Math.max(0, c.hk) * 24 * s : 0 });
    if (c.hk > 0) i2Hit(c.hx, c.hy, 38 * s, A.aura ? '#ffd24a' : '#ffffff', c.hk * 1.4); if (c.hk > 0 && c.hk < 0.12) iFlash('#ffffff', 0.2);
    ctx.restore();
  },
  spinslam: (t, u, T, p) => {   // THE FINISHER: Lance GRABS Colby, they SPIN up into the sky together... and come down in one giant SLAM
    r10Bg(p.bg || 'sky', T); const A = r10Who(p.a || 'LT'), B = r10Who(p.b || 'C'), s = p.s || 2.6, cx = W / 2, gy = H * 0.94;
    const rise = clamp((u - 0.15) / 0.42, 0, 1), fall = clamp((u - 0.57) / 0.13, 0, 1), imp = clamp((u - 0.7) / 0.3, 0, 1);
    const sh = imp > 0 ? 22 * (1 - imp) * (ih(Math.floor(T * 30), 61) - 0.5) : 0; ctx.save(); ctx.translate(sh, sh * 0.8);
    if (imp > 0) {   // the crater, the shockwave, the rocks
      ctx.fillStyle = 'rgba(40,30,20,0.85)'; ctx.beginPath(); ctx.ellipse(cx, gy, 120 + 220 * iEase.out(imp), 26 + 40 * iEase.out(imp), 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#2a2018'; ctx.lineWidth = 5; for (let i = 0; i < 9; i++) { const an = Math.PI + (i / 8) * Math.PI, L = (160 + ih(i, 6101) * 200) * iEase.out(imp); ctx.beginPath(); ctx.moveTo(cx, gy); ctx.lineTo(cx + Math.cos(an) * L * 1.6, gy + Math.sin(an) * L * 0.25 + 20); ctx.stroke(); }
      i2Burst(cx, gy - 30, ['#ffffff', '#ffe08a', '#c8a070'], T, imp, 1.1);
      ctx.fillStyle = '#6a5a48'; for (let i = 0; i < 14; i++) { const an = -Math.PI * (0.1 + 0.8 * ih(i, 6102)), d = imp * (200 + 400 * ih(i, 6103)); ctx.beginPath(); ctx.arc(cx + Math.cos(an) * d, gy + Math.sin(an) * d + imp * imp * 300, 6 + ih(i, 6104) * 14, 0, Math.PI * 2); ctx.fill(); }
      iFig(B.ch, cx + 20, gy - 10, s, -1, IP.hurt, { still: true, ...B.o, rot: 1.45 });
      iFig(A.ch, cx - 60, gy - 10, s, 1, iMovePose(A.ch, 'jab', 'strike'), { still: true, ...A.o });
      if (A.aura) iAura(cx - 60, gy - 10, s, A.aura, T, 0.6 * (1 - imp), { sparks: 6 });
      iRing(cx, gy - 30, 80 + imp * 900, 22 * (1 - imp) + 2, '#ffffff', 1 - imp); iFlash('#ffffff', 1 - imp * 4);
    } else if (fall > 0) {   // PLUNGING: Lance on top, driving him down head-first
      const y = lerp(H * 0.32, gy, iEase.in(fall));
      ctx.save(); ctx.globalAlpha = 0.6; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6; for (let j = 0; j < 7; j++) { const xx = cx - 90 + j * 30; ctx.beginPath(); ctx.moveTo(xx, y - 260 - j * 20); ctx.lineTo(xx, y - 80); ctx.stroke(); } ctx.restore();
      if (A.aura) iAura(cx, y - 60 * s, s, A.aura, T, 0.8, { sparks: 8 });
      iFig(B.ch, cx, y, s, 1, IP.hurt, { still: true, ...B.o, rot: Math.PI });
      iFig(A.ch, cx, y - 130 * s, s, 1, iMovePose(A.ch, 'jab', 'strike'), { still: true, ...A.o, rot: Math.PI * 0.9 });
    } else {   // the GRAB, then the SPIN - rising, whirling round each other
      const y = lerp(gy, H * 0.32, iEase.out(rise)), a = rise * Math.PI * 7, r = 70 * Math.min(1, rise * 4), xA = cx + Math.cos(a) * r, xB = cx - Math.cos(a) * r, fa = Math.sin(a) >= 0 ? 1 : -1;
      if (rise > 0) { ctx.save(); ctx.globalAlpha = 0.5; ctx.strokeStyle = '#ffffff'; for (let j = 0; j < 4; j++) { ctx.lineWidth = 8 - j * 1.5; ctx.beginPath(); ctx.ellipse(cx, y - (40 + j * 40) * s * 0.6, 120 + j * 30, 26 + j * 6, 0, a + j, a + j + 4); ctx.stroke(); } ctx.restore(); }
      if (A.aura) iAura(xA, y, s, A.aura, T, 0.7, { sparks: 8 });
      iFig(B.ch, rise > 0 ? xB : cx + 70, y, s, rise > 0 ? -fa : -1, IP.hurt, { still: true, ...B.o, rot: rise * 0.6 * Math.sin(a) });
      iFig(A.ch, rise > 0 ? xA : cx - 40, y, s, rise > 0 ? fa : 1, iMovePose(A.ch, 'jab', 'strike'), { still: true, ...A.o, rot: rise * 0.4 * Math.sin(a) });
    }
    ctx.restore();
  },
  brawl: (t, u, T, p) => {   // A FULL-OUT FIGHT ALL OVER THE VALLEY: their real kits - hits, Z-VANISHES, perfect-block VOLLEYS, CLASHES - and they ZIP from spot to spot at light speed (Colbalias brings his CLONES)
    r10Arena(T); const ev = r10Brawl(p); let ei = ev.findIndex(q => t < q.t0 + q.d); if (ei < 0) ei = ev.length - 1;
    const e = ev[ei], pe = ei ? ev[ei - 1] : e, lt = Math.max(0, t - e.t0), k = Math.min(1, lt / e.d), Wn = { A: r10Who(p.a), B: r10Who(p.b) }, other = q => q === 'A' ? 'B' : 'A';
    const zq = e.sp === pe.sp && ei ? 1 : (ei ? iEase.out(clamp(lt / 0.065, 0, 1)) : 1), px = pe.sp.x + pe.dx, s = lerp(pe.sp.s, e.sp.s, zq);
    const cx = lerp(px, e.sp.x, zq) + e.dx * k, y = lerp(pe.sp.y, e.sp.y, zq) - (e.sp.air ? 8 * Math.sin(T * 4) : 0), g = 104 * s;
    const X = q => cx + (q === 'A' ? e.sideA : -e.sideA) * g / 2, F = q => X(other(q)) > X(q) ? 1 : -1, fig = q => ({ ...Wn[q].o, noScythe: Wn[q].ch === 'COLBY' ? undefined : true });
    let shk = 0; const hitFx = (x, yy, hk, col, big) => { if (hk <= 0) return; i2Hit(x, yy, (big ? 62 : 44) * s, col, hk * 1.4); iRing(x, yy, (20 + hk * (big ? 260 : 140)) * s / 2, (big ? 14 : 8) * (1 - hk), '#ffffff', Math.max(0, 1 - hk * 1.3));
      if (big) i2Burst(x, yy, ['#ffffff', col, '#ffe8a0'], T, Math.min(1, hk * 1.2), 0.3 * s / 2);
      if (big && e.sp.y > H * 0.8 && hk < 0.6) { ctx.save(); ctx.fillStyle = 'rgba(225,248,255,0.8)'; for (let i = 0; i < 9; i++) { const an = -Math.PI * (0.15 + 0.7 * ih(i, 8811)), d = hk * (60 + 120 * ih(i, 8812)) * s; ctx.beginPath(); ctx.arc(x + Math.cos(an) * d, y + Math.sin(an) * d * 1.4 + hk * hk * 80 * s, (5 + ih(i, 8813) * 7) * s / 2, 0, Math.PI * 2); ctx.fill(); } ctx.restore(); }   // (the river BURSTS up)
      if (hk < 0.25) shk = Math.max(shk, (big ? 28 : 16) * (1 - hk / 0.25)); if (hk < 0.1) iFlash('#ffffff', big ? 0.45 : 0.2); };
    const scol2 = q => Wn[q].ch === 'COLBALIAS' ? 'rgba(255,60,80,0.9)' : (Wn[q].aura ? 'rgba(255,230,140,0.9)' : 'rgba(255,255,255,0.9)');
    const col = q => Wn[q].ch === 'COLBALIAS' ? '#ff2a3a' : (Wn[q].aura ? '#ffd24a' : '#ffffff'), guard = q => iMovePose(Wn[q].ch, 'counter', 'strike');
    const aura = q => { if (Wn[q].aura) iAura(X(q), y, s, Wn[q].aura, T, 0.45, { sparks: 5 }); };
    const CL = { tint: '#2a0a12', alpha: 0.88, noScythe: true }, puff = (x, yy, a) => { if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#1a0a10'; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(x + (ih(i, 8801) - 0.5) * 60 * s / 2, yy - (20 + ih(i, 8802) * 90) * s / 2, (14 + ih(i, 8803) * 16) * s / 2 * (1.6 - a), 0, Math.PI * 2); ctx.fill(); } ctx.restore(); };
    ctx.save(); const sh0 = p.__shk || 0; if (sh0) ctx.translate((ih(Math.floor(T * 30), 81) - 0.5) * sh0 * 2, (ih(Math.floor(T * 30), 82) - 0.5) * sh0 * 2);
    if (zq < 1) {   // THE ZIP: both of them streak across the valley to the next spot
      ctx.save(); ctx.lineCap = 'round'; for (const q of ['A', 'B']) { const ox = q === 'A' ? -g / 2 : g / 2; ctx.strokeStyle = Wn[q].ch === 'COLBALIAS' ? 'rgba(255,60,80,0.8)' : (Wn[q].aura ? 'rgba(255,230,140,0.85)' : 'rgba(255,255,255,0.85)');
        for (let j = 0; j < 4; j++) { ctx.lineWidth = (12 - j * 2.5) * s / 2; ctx.globalAlpha = (1 - zq) * (1 - j * 0.2); const yy = -(30 + j * 26) * s; ctx.beginPath(); ctx.moveTo(px + ox, pe.sp.y + yy); ctx.lineTo(cx + ox, y + yy); ctx.stroke(); } } ctx.restore(); }
    if (e.sp.air || zq < 1) iSpeedLines(cx, y - 70 * s, 26, '#ffffff', 0.16, 240, T, 2600 + e.n);
    const draw = () => {
      const a = e.atk, d = other(a), f = F(a);
      if (e.type === 'hit' || e.type === 'tele') {
        if (e.type === 'tele' && k < 0.3) { const tx = cx - (a === 'A' ? e.sideA : -e.sideA) * g / 2, gl = 1 - k / 0.3;   // he was just over THERE
          iFig(Wn[a].ch, tx, y, s, -f, iMovePose(Wn[a].ch, e.mv, 'strike'), { still: true, ...fig(a), alpha: 0.3 * gl, glow: undefined });
          ctx.save(); ctx.globalAlpha = 0.8 * gl; ctx.strokeStyle = '#fff2b0'; ctx.lineCap = 'round'; for (let j = 0; j < 4; j++) { ctx.lineWidth = 9 - j * 1.8; const yy = y - (40 + j * 28) * s; ctx.beginPath(); ctx.moveTo(tx, yy); ctx.quadraticCurveTo(cx, yy - 50 * (j % 2 ? 1 : -1), X(a), yy); ctx.stroke(); } ctx.restore(); }
        aura(a); const c = i2Combo(Wn[a].ch, X(a), y, s, f, [e.mv], lt, e.d, { lunge: 26, reach: 70, fig: { ...fig(a), alpha: e.type === 'tele' ? clamp(k / 0.12, 0.25, 1) : 1 } });
        i2Reel(Wn[d].ch, X(d), y, s, -f, c.hk, { slide: Math.max(0, c.hk) * (e.big ? 80 : 26) * s, glow: Wn[d].o.glow, lift: e.big && c.hk > 0 ? c.hk * 45 * s : 0 }); hitFx(c.hx, c.hy, c.hk, col(a), e.big);
      } else if (e.type === 'vanish') {   // a swings - d is GONE (afterimage), and is suddenly BEHIND him
        aura(a); const c = i2Combo(Wn[a].ch, X(a), y, s, f, [e.mv], lt, e.d, { lunge: 14, reach: 70, fig: fig(a) }), nx = X(a) - f * g * 0.9;
        if (k < 0.42) iFig(Wn[d].ch, X(d), y, s, -f, IP.ready, { still: true, ...fig(d) });
        else { const q = clamp((k - 0.42) / 0.3, 0, 1); iFig(Wn[d].ch, X(d), y, s, -f, IP.ready, { still: true, ...fig(d), alpha: 0.5 * (1 - q), glow: undefined });
          ctx.save(); ctx.globalAlpha = 0.7 * (1 - q); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; for (let j = 0; j < 6; j++) { const yy = y - (20 + j * 22) * s; ctx.beginPath(); ctx.moveTo(X(d) - 40, yy); ctx.lineTo(X(d) + 40, yy); ctx.stroke(); } ctx.restore(); }
        if (k > 0.62) iFig(Wn[d].ch, nx, y, s, f, IP.ready, { still: true, ...fig(d), alpha: clamp((k - 0.62) / 0.15, 0, 1) });
        if (c.hk > 0 && c.hk < 0.4) { ctx.save(); ctx.globalAlpha = 1 - c.hk * 2.5; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(c.hx, c.hy, 30 * s, -0.8, 0.8); ctx.stroke(); ctx.restore(); }   // (the whiff)
      } else if (e.type === 'volley') {   // PERFECT BLOCKS - blow for blow, every one turned away
        const n = e.cnt, sub = e.d / n, j = Math.min(n - 1, Math.floor(lt / sub)), st = j % 2 ? d : a, gd = other(st), ff = F(st), mvs = R10_MV[Wn[st].ch];
        aura(st); aura(gd); const c = i2Combo(Wn[st].ch, X(st), y, s, ff, [mvs[(e.n * 5 + j * 3) % mvs.length]], lt - j * sub, sub, { lunge: 10, reach: 70, fig: fig(st), ghost: false });
        iFig(Wn[gd].ch, X(gd) + ff * Math.max(0, c.hk) * 8 * s, y, s, -ff, guard(gd), { still: true, ...fig(gd) });
        if (c.hk > 0) { i2Hit(c.hx, c.hy, 22 * s, '#bfe4ff', c.hk * 1.8); iRing(c.hx, c.hy, 18 * s * (1 + c.hk * 2), 6, '#ffffff', Math.max(0, 1 - c.hk * 1.5)); if (c.hk < 0.2) shk = Math.max(shk, 6); }
      } else if (e.type === 'rapid') {   // A FLURRY: a burst of blows, so fast they blur - driving him back across the valley, the last one BIG
        const n = e.cnt || 7, sub = e.d / n, j = Math.min(n - 1, Math.floor(lt / sub)), mvs = R10_MV[Wn[a].ch], push = f * (j + clamp((lt - j * sub) / sub, 0, 1)) * 9 * s;
        aura(a); for (let m = 1; m <= 2; m++) iFig(Wn[a].ch, X(a) + push - f * m * 12 * s, y, s, f, iMovePose(Wn[a].ch, mvs[(e.n * 5 + j + m) % mvs.length], 'strike'), { still: true, ...fig(a), alpha: 0.18, glow: undefined });   // (the blur of the ones before)
        const c = i2Combo(Wn[a].ch, X(a) + push, y, s, f, [mvs[(e.n * 5 + j) % mvs.length]], lt - j * sub, sub, { lunge: 12, reach: 70, fig: fig(a), ghost: false });
        const last = j === n - 1; i2Reel(Wn[d].ch, X(d) + push, y, s, -f, last ? c.hk : Math.min(0.3, Math.max(0, c.hk)), { slide: last ? Math.max(0, c.hk) * 90 * s : 0, lift: last && c.hk > 0 ? c.hk * 30 * s : 0, glow: Wn[d].o.glow }); hitFx(c.hx + push * 0, c.hy, c.hk, col(a), last);
      } else if (e.type === 'launch') {   // LAUNCH + SPIKE: an uppercut sends him up - he zips ABOVE him - and spikes him down into the river
        const top = Math.min(y - g * 0.5, Math.max(170 * s + 40, y - g * 1.7)), up = iEase.out(clamp((k - 0.2) / 0.3, 0, 1)), down = iEase.in(clamp((k - 0.66) / 0.2, 0, 1)), floor = Math.max(y, H * 0.86), dy = lerp(lerp(y, top, up), floor, down);
        if (k < 0.3) { aura(a); const c = i2Combo(Wn[a].ch, X(a), y, s, f, ['upGround'], lt, e.d * 0.3, { lunge: 20, reach: 60, fig: fig(a) }); hitFx(c.hx, c.hy - 20 * s, c.hk, col(a), true); }
        else if (k < 0.5) { const q = (k - 0.3) / 0.2, ax = lerp(X(a), X(d), q), ay = lerp(y, top - g * 0.55, iEase.out(q)); ctx.save(); ctx.globalAlpha = 0.6 * (1 - q); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6 * s / 2; ctx.beginPath(); ctx.moveTo(X(a), y - 60 * s); ctx.lineTo(ax, ay - 60 * s); ctx.stroke(); ctx.restore(); iFig(Wn[a].ch, ax, ay, s, f, IP.flyUp, { still: true, ...fig(a), alpha: 0.5 + 0.5 * q }); }
        else { const sp = k < 0.66; iFig(Wn[a].ch, X(d) - f * 10 * s, (sp ? top - g * 0.55 : lerp(top - g * 0.55, floor - g * 0.4, down)), s, f, iMovePose(Wn[a].ch, 'dair', sp ? 'wind' : 'strike'), { still: true, ...fig(a) }); if (!sp && down < 0.25) hitFx(X(d), top - g * 0.3, down * 4, col(a), true); }
        iFig(Wn[d].ch, X(d), dy, s, -f, IP.hurt, { still: true, ...fig(d), rot: -f * (k < 0.66 ? 0.6 + up * 1.4 : 2.6 + down) });
        if (down >= 1) { const q = clamp((k - 0.86) / 0.14, 0, 1); iRing(X(d), floor - 10, 30 + q * 300 * s / 2, 12 * (1 - q), '#e8fbff', 1 - q); i2Burst(X(d), floor - 20, ['#ffffff', '#bfefff', '#6ac8d8'], T, q, 0.6 * s / 2); if (q < 0.25) shk = Math.max(shk, 30 * (1 - q * 4)); }
      } else if (e.type === 'pingpong') {   // PING-PONG: knocked flying - but he's ALREADY THERE, and sends him back the other way. Three times.
        const n = 3, sub = e.d / n, j = Math.min(n - 1, Math.floor(lt / sub)), q = (lt - j * sub) / sub, P = m => cx + (m % 2 ? 1 : -1) * f * g * 1.3, x0 = P(j), x1 = P(j + 1), dxp = lerp(x0, x1, iEase.out(q));
        ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 5 * s / 2; ctx.beginPath(); ctx.moveTo(x0, y - 60 * s); ctx.lineTo(dxp, y - 60 * s - Math.sin(q * Math.PI) * 30); ctx.stroke(); ctx.restore();
        iFig(Wn[d].ch, dxp, y - Math.sin(q * Math.PI) * 30, s, x1 > x0 ? -1 : 1, IP.hurt, { still: true, ...fig(d), rot: (x1 > x0 ? 1 : -1) * q * 3 });
        const ax = x1 + (x1 > x0 ? 1 : -1) * g * 0.45, af = x1 > x0 ? -1 : 1; aura(a);
        iFig(Wn[a].ch, ax, y, s, af, q < 0.75 ? iMovePose(Wn[a].ch, R10_MV[Wn[a].ch][(e.n + j * 3) % R10_MV[Wn[a].ch].length], 'wind') : iMovePose(Wn[a].ch, R10_MV[Wn[a].ch][(e.n + j * 3) % R10_MV[Wn[a].ch].length], 'strike'), { still: true, ...fig(a), alpha: clamp(q * 4, 0, 1) });
        if (q > 0.8) hitFx(x1, y - 70 * s, (q - 0.8) * 4, col(a), j === n - 1);
      } else if (e.type === 'trade') {   // CROSS-COUNTER: both land at the SAME time - and both go flying
        aura('A'); aura('B'); if (k < 0.45) { i2Combo(Wn.A.ch, X('A'), y, s, F('A'), [e.mv], lt, e.d * 0.45 / 0.42 * 0.42, { lunge: 24, reach: 70, fig: fig('A') }); i2Combo(Wn.B.ch, X('B'), y, s, F('B'), [e.mv2], lt, e.d * 0.45 / 0.42 * 0.42, { lunge: 24, reach: 70, fig: fig('B') }); }
        else { const hk = (k - 0.45) / 0.55; i2Reel(Wn.A.ch, X('A'), y, s, F('A'), hk, { slide: hk * 60 * s, glow: Wn.A.o.glow }); i2Reel(Wn.B.ch, X('B'), y, s, F('B'), hk, { slide: hk * 60 * s, glow: Wn.B.o.glow });
          hitFx(X('A') + F('A') * g * 0.55, y - 80 * s, hk, col('B'), true); hitFx(X('B') + F('B') * g * 0.55, y - 64 * s, hk, col('A'), true); }
      } else if (e.type === 'timestop') {   // COLBY'S TIME STOP: the lavender wave rolls out - the world goes GREY and Lance hangs there mid-swing... Colby blinks all round him, every blow
        // FROZEN where it lands - and when time comes back they ALL go off at once
        const ts = '#b39dff', vx = X(d), t0 = 0.14, t1 = 0.84, fz = k >= t0 && k < t1, mvs = R10_MV[Wn[a].ch], n2 = 6, O = [[-1, 0], [1, 0], [-0.8, -0.55], [0.9, -0.3], [-1, 0], [1, -0.65]];
        const marks = []; for (let m = 0; m < n2; m++) marks.push([vx + (O[m][0] < 0 ? -1 : 1) * g * 0.28, y - (60 + m * 14) * s - Math.max(0, -O[m][1]) * 40 * s]);
        const lancePose = iMovePose(Wn[d].ch, e.mv2, 'strike');
        if (k < t0) { const q = k / t0; aura(d); iFig(Wn[d].ch, vx, y, s, -f, q < 0.5 ? iMovePose(Wn[d].ch, e.mv2, 'wind') : lancePose, { still: true, ...fig(d) });
          iFig(Wn[a].ch, X(a), y, s, f, IP.charge, { still: true, ...fig(a) }); iRing(X(a), y - 70 * s, 30 + q * 900, 14 * (1 - q) + 2, ts, 1 - q * 0.5); iRing(X(a), y - 70 * s, 20 + q * 620, 8, '#ffffff', 0.8 * (1 - q)); if (q > 0.7) iFlash(ts, 0.3 * (q - 0.7) / 0.3); }
        else if (fz) { const q = (k - t0) / (t1 - t0), j = Math.min(n2 - 1, Math.floor(q * n2)), lq = q * n2 - j;
          iFig(Wn[d].ch, vx, y, s, -f, lancePose, { still: true, ...fig(d) });   // (frozen - he doesn't even know it's happening)
          ctx.save(); ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = '#808080'; ctx.fillRect(-W, -H, W * 3, H * 3); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = 'rgba(60,40,120,0.28)'; ctx.fillRect(-W, -H, W * 3, H * 3); ctx.restore();   // THE WORLD, STOPPED
          for (let m = 0; m < j + (lq > 0.45 ? 1 : 0); m++) { const [mx, my] = marks[m]; iGlow(mx, my, 26 * s, ts, 0.8); i2Hit(mx, my, 30 * s, '#ffffff', 0.22); }   // (every blow - hanging in the air)
          const sd2 = O[j][0] < 0 ? -1 : 1, ox = vx + sd2 * g * 0.75, oy = y + O[j][1] * g * 0.6;
          if (j) { const p0 = O[j - 1][0] < 0 ? -1 : 1, bq = clamp(lq / 0.2, 0, 1); if (bq < 1) { ctx.save(); ctx.globalAlpha = 1 - bq; ctx.strokeStyle = ts; ctx.lineWidth = 6 * s / 2; ctx.beginPath(); ctx.moveTo(vx + p0 * g * 0.75, y + O[j - 1][1] * g * 0.6 - 70 * s); ctx.quadraticCurveTo(vx, y - g * 1.3, ox, oy - 70 * s); ctx.stroke(); ctx.restore(); } }
          for (let m = Math.max(0, j - 2); m < j; m++) { const pm = O[m][0] < 0 ? -1 : 1; iFig(Wn[a].ch, vx + pm * g * 0.75, y + O[m][1] * g * 0.6, s, -pm, iMovePose(Wn[a].ch, mvs[(e.n + m * 5) % mvs.length], 'strike'), { still: true, ...fig(a), alpha: 0.25, glow: undefined }); }
          iAura(ox, oy, s, ts, T, 0.6, { sparks: 5 }); iFig(Wn[a].ch, ox, oy, s, -sd2, iMovePose(Wn[a].ch, mvs[(e.n + j * 5) % mvs.length], lq < 0.4 ? 'wind' : 'strike'), { still: true, ...fig(a) });   // (HIM - the only thing still in colour)
          ctx.save(); ctx.textAlign = 'center'; ctx.font = `bold 46px ${R10F}`; ctx.lineWidth = 9; ctx.strokeStyle = '#000'; ctx.fillStyle = ts; ctx.globalAlpha = Math.min(1, q * 6); ctx.strokeText('TIME STOP!', W / 2, H * 0.16); ctx.fillText('TIME STOP!', W / 2, H * 0.16); ctx.restore();
          if (q > 0.93) iFlash('#ffffff', (q - 0.93) / 0.07 * 0.5); }
        else {   // ...AND TIME MOVES AGAIN: all of them at once
          const q = (k - t1) / (1 - t1); iFig(Wn[a].ch, vx + g * 0.75, y + O[n2 - 1][1] * g * 0.6 * (1 - q), s, -1, IP.ready, { still: true, ...fig(a) });
          i2Reel(Wn[d].ch, vx, y, s, -f, Math.min(1, 0.3 + q), { slide: q * 160 * s, lift: Math.sin(q * Math.PI) * 50 * s, glow: Wn[d].o.glow });
          for (let m = 0; m < n2; m++) { const [mx, my] = marks[m], hk = clamp(q * 1.4 - m * 0.04, 0, 1); hitFx(mx + q * 120 * s * -f * 0, my, hk, m % 2 ? ts : '#ffffff', m === n2 - 1); }
          if (q < 0.2) { shk = Math.max(shk, 34); iFlash('#ffffff', 0.5 * (1 - q * 5)); } }
      } else if (e.type === 'zcluster') {   // Z-VANISH CLUSTER: split-second beats - every swing goes through an AFTERIMAGE, because the other one has already blinked to where he'd be next... and swings
        const N = 7, sub = e.d / N, j = Math.min(N - 1, Math.floor(lt / sub)), lq = (lt - j * sub) / sub, FS = [1, 1, -1, -1, 1, -1, 1], air = y - g * 1.5 > 130, DY = [0, -0.75, 0, -0.6, 0, -0.75, 0];
        const PS = []; let qx = cx + f * g * 0.4, qy = y; PS.push([qx, qy]);   // (PS[0] = where the defender starts)
        for (let m = 0; m < N; m++) { const fm = f * FS[m], [px0, py0] = PS[m]; PS.push([clamp(px0 - fm * g * 0.8, W * 0.08, W * 0.92), y + (air ? DY[m] * g : 0)]); }
        const who = m => m % 2 ? d : a, last = j === N - 1, Pj = PS[j + 1], Qj = PS[j], fj = Qj[0] > Pj[0] ? 1 : -1, sw = who(j), tg = who(j + 1), mvs = R10_MV[Wn[sw].ch];
        const vlines = (x, yy, al) => { if (al <= 0) return; ctx.save(); ctx.globalAlpha = al; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; for (let m = 0; m < 6; m++) { const ly = yy - (20 + m * 22) * s; ctx.beginPath(); ctx.moveTo(x - 40 * s / 2, ly); ctx.lineTo(x + 40 * s / 2, ly); ctx.stroke(); } ctx.restore(); };
        aura(sw); const mvj = Pj[1] < Qj[1] - 10 ? 'dair' : Pj[1] > Qj[1] + 10 ? 'upGround' : mvs[(e.n * 3 + j * 5) % mvs.length];
        if (lq < 0.15) vlines(Pj[0], Pj[1], 1 - lq / 0.15);   // (he's just blinked in)
        const c = i2Combo(Wn[sw].ch, Pj[0], Pj[1], s, fj, [mvj], lt - j * sub, sub, { lunge: 8, reach: 70, fig: { ...fig(sw), alpha: clamp(lq / 0.1, 0.3, 1) }, ghost: false });
        if (!last) { const gone = clamp((lq - 0.3) / 0.15, 0, 1);   // ...and the one he's swinging at is ALREADY GONE
          iFig(Wn[tg].ch, Qj[0], Qj[1], s, -fj, j ? iMovePose(Wn[tg].ch, R10_MV[Wn[tg].ch][(e.n * 3 + (j - 1) * 5) % R10_MV[Wn[tg].ch].length], 'strike') : IP.ready, { still: true, ...fig(tg), alpha: 1 - gone * 0.7, glow: gone ? undefined : fig(tg).glow });
          if (gone > 0) vlines(Qj[0], Qj[1], 0.8 * (1 - gone * 0.6));
          if (c.hk > 0 && c.hk < 0.4) { ctx.save(); ctx.globalAlpha = 1 - c.hk * 2.5; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(c.hx, c.hy, 30 * s, -0.8, 0.8); ctx.stroke(); ctx.restore(); shk = Math.max(shk, 5); } }
        else if (e.ans) {   // the last beat: they BOTH read it - fist meets fist
          iFig(Wn[tg].ch, Qj[0], Qj[1], s, -fj, iMovePose(Wn[tg].ch, 'jab', lq < 0.35 ? 'wind' : 'strike'), { still: true, ...fig(tg) }); aura(tg);
          if (c.hk > 0) { const mx = (Pj[0] + Qj[0]) / 2, my = (Pj[1] + Qj[1]) / 2 - 90 * s; i2Hit(mx, my, 70 * s, '#ffffff', c.hk * 1.3); iRing(mx, my, 30 + c.hk * 360 * s / 2, 14 * (1 - c.hk), '#ffffff', 1 - c.hk); i2Burst(mx, my, ['#ffffff', col(a), col(d)], T, c.hk, 0.5 * s / 2); if (c.hk < 0.25) { shk = Math.max(shk, 26); iFlash('#ffffff', 0.3); } } }
        else { i2Reel(Wn[tg].ch, Qj[0], Qj[1], s, -fj, c.hk, { slide: Math.max(0, c.hk) * 100 * s, lift: c.hk > 0 ? c.hk * 30 * s : 0, glow: Wn[tg].o.glow }); hitFx(c.hx, c.hy, c.hk, col(sw), true); }   // (in the blitz he reads it first)
      } else if (e.type === 'warp') {   // COLBY'S REAPER'S WARP: hurl the scythe - then TELEPORT to it. As an ATTACK (it cuts through him, and he warps after it and comes down slashing)
        // or as a DODGE (the blow lands on a purple afterimage - he's up behind him... and comes down on him; in the blitz, Lance has READ it and is waiting there)
        const cb = Wn[a].ch === 'COLBY' ? a : d, ln = other(cb), fc = X(ln) > X(cb) ? 1 : -1, purple = '#a87aff', atk2 = e.v === 'atk';
        const S = atk2 ? [X(ln) + fc * g * 1.0, Math.max(150 * s, y - g * 0.95)] : [X(ln) - fc * g * 0.55, Math.max(150 * s, y - g * 1.0)];   // (where the scythe ends up)
        const scy = (x, yy, an, al) => { ctx.save(); ctx.globalAlpha = al; ctx.translate(x, yy); ctx.rotate(an); ctx.scale(s / 2, s / 2); iGlow(0, 0, 50, purple, 0.5); ctx.strokeStyle = '#4a3020'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-46, 0); ctx.lineTo(46, 0); ctx.stroke();
          ctx.fillStyle = '#e8ecf4'; ctx.strokeStyle = '#1a1a22'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(40, -4); ctx.quadraticCurveTo(70, -60, 10, -78); ctx.quadraticCurveTo(52, -50, 34, 4); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); };
        const hx0 = X(cb) + fc * 30 * s, hy0 = y - 110 * s, tq = clamp((k - 0.15) / 0.33, 0, 1), sx = lerp(hx0, S[0], iEase.out(tq)), sy = atk2 ? lerp(hy0, S[1], tq * tq) : lerp(hy0, S[1], iEase.out(tq)), warpT = atk2 ? 0.5 : 0.36;
        const burstP = (x, yy, q) => { if (q <= 0 || q >= 1) return; iRing(x, yy, 20 + q * 160 * s / 2, 10 * (1 - q), purple, 1 - q); i2Burst(x, yy, ['#ffffff', purple, '#cfd8e6'], T, q, 0.3 * s / 2); };
        if (k < warpT) {   // the throw
          if (k > 0.15) scy(sx, sy, T * 26, 1);
          if (atk2) { iFig('COLBY', X(cb), y, s, fc, iMovePose('COLBY', 'upRanged', k < 0.15 ? 'wind' : 'strike'), { still: true, ...fig(cb), noScythe: k >= 0.15 });
            const ph = Math.abs(sx - X(ln)) < 30 * s && k > 0.15; i2Reel(Wn[ln].ch, X(ln), y, s, -fc, k > 0.3 ? Math.min(0.5, (k - 0.3) * 3) : 0, { glow: Wn[ln].o.glow }); if (k > 0.26 && k < 0.42) hitFx(X(ln), y - 100 * s, (k - 0.26) / 0.16, purple, false); }
          else { const c = i2Combo(Wn[ln].ch, X(ln), y, s, -fc, [e.mv], lt, e.d * 0.42 / 0.42 * 0.85, { lunge: 30, reach: 70, fig: fig(ln) }); aura(ln);
            iFig('COLBY', X(cb), y, s, fc, iMovePose('COLBY', 'upRanged', k < 0.15 ? 'wind' : 'strike'), { still: true, ...fig(cb), noScythe: k >= 0.15 }); } }
        else {
          const wq = clamp((k - warpT) / 0.08, 0, 1); burstP(X(cb), y - 70 * s, wq); burstP(S[0], S[1] + 40 * s, wq);
          if (wq < 1) iFig('COLBY', X(cb), y, s, fc, IP.ready, { still: true, ...fig(cb), noScythe: true, tint: purple, alpha: 0.6 * (1 - wq), glow: undefined });   // (the afterimage)
          if (!atk2 && k < 0.62) { const c = i2Combo(Wn[ln].ch, X(ln), y, s, -fc, [e.mv], lt, e.d * 0.85, { lunge: 30, reach: 70, fig: fig(ln) }); if (c.hk > 0 && c.hk < 0.5) { ctx.save(); ctx.globalAlpha = 1 - c.hk * 2; ctx.strokeStyle = purple; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(c.hx, c.hy, 34 * s, -0.8, 0.8); ctx.stroke(); ctx.restore(); } }   // (WHIFF - through the afterimage)
          const dq = clamp((k - warpT - 0.1) / 0.3, 0, 1), cx2 = lerp(S[0], X(ln) - (atk2 ? -fc : fc) * g * 0.5, iEase.in(dq)), cy2 = lerp(S[1] + 44 * s, y, iEase.in(dq)), ff2 = atk2 ? -fc : fc;
          if (!atk2 && !e.ans) {   // THE BLITZ: Lance read it - he's ALREADY up there as Colby lands on the scythe
            const rq = clamp((k - warpT - 0.06) / 0.12, 0, 1), lx2 = S[0] + fc * g * 0.7; iFig('COLBY', S[0], S[1] + 44 * s, s, -fc, IP.ready, { still: true, ...fig(cb), alpha: wq });
            if (k >= 0.62 || rq > 0) { aura(ln); const c = i2Combo(Wn[ln].ch, lx2, S[1] + 44 * s, s, -fc, ['dair'], lt - (warpT + 0.06) * e.d, e.d * (1 - warpT - 0.06), { lunge: 10, reach: 70, fig: { ...fig(ln), alpha: rq } }); hitFx(c.hx, c.hy, c.hk, col(ln), true); }
          } else {
            iFig('COLBY', cx2, cy2, s, ff2, iMovePose('COLBY', dq < 0.5 ? 'dair' : 'dair', dq < 0.15 ? 'wind' : 'strike'), { still: true, ...fig(cb), alpha: wq });
            if (atk2 || k >= 0.62) { const hk = clamp((dq - 0.75) / 0.25, 0, 1) + (dq >= 1 ? clamp((k - warpT - 0.4) / 0.2, 0, 1) * 0.6 : 0);
              i2Reel(Wn[ln].ch, X(ln), y, s, atk2 ? fc : -fc, dq < 0.75 ? (atk2 ? 0.4 : 0) : Math.min(1, hk), { slide: dq < 0.75 ? 0 : hk * 90 * s, glow: Wn[ln].o.glow }); if (dq >= 0.75) hitFx(X(ln), y - 90 * s, Math.min(1, hk), purple, true); }
          }
        }
      } else if (e.type === 'blink4') {   // AFTERIMAGE STORM: he blinks all round him - in front, BEHIND, above, below - a blow from every side, the afterimages hanging in the air
        const O = [[-1, 0], [1, 0], [-0.3, -0.95], [0.7, -0.55], [-1, 0]], n2 = O.length, sub = e.d / n2, j = Math.min(n2 - 1, Math.floor(lt / sub)), mvs = R10_MV[Wn[a].ch], vx = X(d);
        const P = m => [vx + f * O[m][0] * g * 0.82, y + O[m][1] * g], FF = m => O[m][0] < 0 ? f : -f;
        for (let m = Math.max(0, j - 2); m < j; m++) { const [ox, oy] = P(m); iFig(Wn[a].ch, ox, oy, s, FF(m), iMovePose(Wn[a].ch, mvs[(e.n * 3 + m * 4) % mvs.length], 'strike'), { still: true, ...fig(a), alpha: 0.28 - (j - m) * 0.08, glow: undefined }); }
        if (j) { const [x0, y0] = P(j - 1), [x1, y1] = P(j), bq = clamp((lt - j * sub) / (sub * 0.25), 0, 1); if (bq < 1) { ctx.save(); ctx.globalAlpha = 1 - bq; ctx.strokeStyle = scol2(a); ctx.lineWidth = 7 * s / 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0 - 70 * s); ctx.quadraticCurveTo(vx, y - g * 1.2, x1, y1 - 70 * s); ctx.stroke(); ctx.restore(); } }
        const [ox, oy] = P(j), last = j === n2 - 1; aura(a);
        const c = i2Combo(Wn[a].ch, ox, oy, s, FF(j), [O[j][1] < -0.8 ? 'dair' : mvs[(e.n * 3 + j * 4) % mvs.length]], lt - j * sub, sub, { lunge: 10, reach: 70, fig: fig(a), ghost: false });
        i2Reel(Wn[d].ch, vx, y, s, -FF(j), last ? c.hk : Math.min(0.35, Math.max(0, c.hk)), { slide: last ? Math.max(0, c.hk) * 110 * s : 0, lift: last && c.hk > 0 ? c.hk * 40 * s : 0, glow: Wn[d].o.glow }); hitFx(c.hx, c.hy, c.hk, col(a), last || j === 2);
      } else if (e.type === 'skychase') {   // SKY CHASE: knocked up - and chased UP, a blow at every height, zig-zagging round him... until at the top HE turns it round and hammers him back down into the river
        const top = Math.min(y - g * 0.6, Math.max(180 * s + 40, y - g * 2)), floor = Math.max(y, H * 0.86), rk = 0.74, up = iEase.out(clamp(k / rk, 0, 1)), vy = lerp(y, top, up);
        if (k < rk) { const n2 = 4, sub = rk * e.d / n2, j = Math.min(n2 - 1, Math.floor(lt / sub)), sd2 = j % 2 ? -f : f, mvs = R10_MV[Wn[a].ch];
          ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 5 * s / 2; ctx.beginPath(); ctx.moveTo(X(d), y - 60 * s); ctx.lineTo(X(d), vy - 60 * s); ctx.stroke(); ctx.restore();
          const c = i2Combo(Wn[a].ch, X(d) - sd2 * g * 0.7, vy + g * 0.15, s, sd2, [j === 0 ? 'upGround' : mvs[(e.n + j * 5) % mvs.length]], lt - j * sub, sub, { lunge: 8, reach: 70, fig: fig(a), ghost: false });
          iFig(Wn[d].ch, X(d), vy, s, -sd2, IP.hurt, { still: true, ...fig(d), rot: -sd2 * (0.4 + Math.max(0, c.hk) * 0.8) }); hitFx(c.hx, c.hy, c.hk, col(a), j === 0); }
        else { const q = (k - rk) / (1 - rk), fall = iEase.in(clamp((q - 0.25) / 0.5, 0, 1)), ay = lerp(top + g * 0.15, floor, fall);
          aura(d); iFig(Wn[d].ch, X(d) + f * 10 * s, top - (q < 0.25 ? 0 : 6 * s), s, -f, iMovePose(Wn[d].ch, 'dair', q < 0.2 ? 'wind' : 'strike'), { still: true, ...fig(d) });   // (HE turns it round)
          if (q >= 0.2 && q < 0.45) hitFx(X(d), top + g * 0.1, (q - 0.2) * 4, col(d), true);
          iFig(Wn[a].ch, X(d) - f * 14 * s, ay, s, f, IP.hurt, { still: true, ...fig(a), rot: f * (1 + fall * 2.4) });
          if (fall >= 1) { const z = clamp((q - 0.75) / 0.25, 0, 1); iRing(X(d), floor - 10, 30 + z * 300 * s / 2, 12 * (1 - z), '#e8fbff', 1 - z); i2Burst(X(d), floor - 20, ['#ffffff', '#bfefff', '#6ac8d8'], T, z, 0.6 * s / 2); if (z < 0.25) shk = Math.max(shk, 28); } }
      } else if (e.type === 'hellfire') {   // COLBALIAS'S PROJECTILES - HELL MISSILE / HELLWAVE / HELLFIRE SHOT, one after another: Lance Z-VANISHES through the bolts and the shot, JUMPS the
        // wave, closing in with every dodge... and then RUNS BACK in through it all and lands one
        const CLX = x => clamp(x, W * 0.07, W * 0.93), fc = f, bx = CLX(cx - fc * g * 1.2), LPx = [2.4, 1.9, 1.4, 0.95].map(m => CLX(bx + fc * g * m)), ord = e.v.split(','), SEG = 0.23;
        const j = Math.min(3, Math.floor(k / SEG)), q = j < 3 ? (k - j * SEG) / SEG : (k - 3 * SEG) / (1 - 3 * SEG), hx0 = bx + fc * 50 * s, hy = y - 96 * s, red = '#ff2a3a', ln = d, lm = R10_MV[Wn[ln].ch][(e.n * 5) % R10_MV[Wn[ln].ch].length];
        const vl = (x, a2) => { if (a2 <= 0) return; ctx.save(); ctx.globalAlpha = a2; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; for (let m = 0; m < 6; m++) { const yy = y - (20 + m * 22) * s; ctx.beginPath(); ctx.moveTo(x - 40 * s / 2, yy); ctx.lineTo(x + 40 * s / 2, yy); ctx.stroke(); } ctx.restore(); };
        const LA = (x, yy, pz, o = {}) => { if (Wn[ln].aura) iAura(x, yy, s, Wn[ln].aura, T, 0.45, { sparks: 4 }); iFig(Wn[ln].ch, x, yy, s, -fc, pz, { still: true, ...fig(ln), ...o }); };
        iAura(bx, y, s, Wn[a].aura || '#8a0a2a', T, 0.55, { sparks: 6 });
        if (j < 3) {
          const K2 = ord[j], mvn = K2 === 'wave' ? 'downRanged' : K2 === 'missile' ? 'hellMissile' : 'neutralRanged', lx = LPx[j], nx = LPx[j + 1];
          iFig(Wn[a].ch, bx, y, s, fc, q < 0.25 ? iMovePose(Wn[a].ch, mvn, 'wind') : q < 0.7 ? iMovePose(Wn[a].ch, mvn, 'strike') : IP.ready, { still: true, ...fig(a) });
          const tq = (q - 0.25) / 0.3, px = hx0 + (lx - hx0) * tq;   // (it reaches where he WAS at q 0.55, and keeps going)
          if (K2 === 'shot' && q < 0.25) { const r = (6 + 16 * q / 0.25) * s / 2; iGlow(hx0, hy, r * 3, red, 0.9); ctx.fillStyle = '#2a0006'; ctx.beginPath(); ctx.arc(hx0, hy, r, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#ff8a8a'; ctx.beginPath(); ctx.arc(hx0, hy, r * 0.5, 0, Math.PI * 2); ctx.fill(); }
          if (q >= 0.25 && q < 1) {
            if (tq < 0.12) { { i2Burst(hx0, K2 === 'wave' ? y - 10 : hy, ['#ff2a1a', '#ff6a1a', '#2a0000'], T, tq / 0.12, 0.35 * s / 2); } if (tq < 0.06) shk = Math.max(shk, 8); }
            if (K2 === 'missile') { ctx.save(); ctx.lineCap = 'round'; for (const [w2, c2] of [[16, 'rgba(255,40,40,0.35)'], [8, '#ff2a2a'], [3, '#ffd0d0']]) { ctx.strokeStyle = c2; ctx.lineWidth = w2 * s / 2; ctx.beginPath(); ctx.moveTo(px - fc * 150 * s / 2, hy); ctx.lineTo(px, hy); ctx.stroke(); } ctx.restore(); iGlow(px, hy, 30 * s / 2, red, 0.9); }
            else if (K2 === 'shot') { const r = 22 * s / 2; iGlow(px, hy, r * 3, red, 0.9); ctx.save(); ctx.globalAlpha = 0.5; ctx.strokeStyle = '#ff2a2a'; ctx.lineWidth = r; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(px - fc * r * 4, hy); ctx.lineTo(px, hy); ctx.stroke(); ctx.restore();
              ctx.fillStyle = '#2a0006'; ctx.beginPath(); ctx.arc(px, hy, r, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#ff6a6a'; ctx.beginPath(); ctx.arc(px, hy, r * 0.55, 0, Math.PI * 2); ctx.fill(); }
            else { ctx.save(); for (let m = 0; m < 7; m++) { const fx = px - fc * m * 16 * s / 2, fh = (70 - m * 8 + Math.sin(T * 30 + m) * 8) * s / 2;   // HELLWAVE: a rolling wall of hellfire along the ground
                ctx.globalAlpha = 1 - m * 0.12; ctx.fillStyle = m % 2 ? '#ff6a1a' : '#ff1a1a'; ctx.beginPath(); ctx.moveTo(fx - 16 * s / 2, y); ctx.quadraticCurveTo(fx - fc * 10 * s / 2, y - fh * 0.6, fx + fc * 4 * s / 2, y - fh); ctx.quadraticCurveTo(fx + fc * 12 * s / 2, y - fh * 0.4, fx + 16 * s / 2, y); ctx.closePath(); ctx.fill(); }
              ctx.globalAlpha = 1; iGlow(px, y - 30 * s / 2, 60 * s / 2, '#ff3a1a', 0.7); ctx.restore(); }
          }
          if (K2 === 'wave') {   // he JUMPS it - forward, over the fire
            const jq = clamp((q - 0.38) / 0.36, 0, 1), jx = lerp(lx, nx, jq), jy = y - Math.sin(jq * Math.PI) * g * 0.95;
            LA(jx, jy, jq > 0 && jq < 1 ? IP.leap : q < 0.38 ? guard(ln) : IP.ready);
          } else {   // Z-VANISH: it goes straight through an AFTERIMAGE - he's already a step closer
            const gone = clamp((q - 0.47) / 0.12, 0, 1);
            if (gone < 1) LA(lx, y, IP.ready, { alpha: 1 - gone * 0.65, glow: gone ? undefined : fig(ln).glow }); else LA(lx, y, IP.ready, { alpha: 0.35 * (1 - clamp((q - 0.59) / 0.2, 0, 1)), glow: undefined });
            if (gone > 0) vl(lx, 0.8 * (1 - clamp((q - 0.47) / 0.4, 0, 1)));
            if (q > 0.55 && q < 0.75) { const bq = (q - 0.55) / 0.2; iRing(lx, hy, 10 + bq * 90 * s / 2, 6 * (1 - bq), '#ff6a6a', 1 - bq); }
            if (q > 0.58) { LA(nx, y, IP.ready, { alpha: clamp((q - 0.58) / 0.12, 0, 1) }); vl(nx, 1 - clamp((q - 0.58) / 0.3, 0, 1)); }
          }
        } else {   // ...and he RUNS BACK in, straight through the smoke - and lands it
          const rx0 = LPx[3], rx1 = CLX(bx + fc * g * 0.62), rq = clamp(q / 0.42, 0, 1), xr = lerp(rx0, rx1, iEase.in(rq)), t1 = (3 * SEG + 0.42 * (1 - 3 * SEG)) * e.d;
          if (rq < 1) { ctx.save(); ctx.strokeStyle = scol2(ln); ctx.lineCap = 'round'; ctx.lineWidth = 8 * s / 2; ctx.globalAlpha = 0.7 * rq; ctx.beginPath(); ctx.moveTo(rx0, y - 60 * s); ctx.lineTo(xr, y - 60 * s); ctx.stroke(); ctx.restore();
            LA(xr, y, r10RunPose(T * 3.4)); iFig(Wn[a].ch, bx, y, s, fc, IP.ready, { still: true, ...fig(a) }); }
          else if (!e.ans) {   // (HE HAS THE LEAD: he saw it coming - SPINNING DEMON meets him on the way in)
            const c = i2Combo(Wn[a].ch, bx, y - 20 * s, s, fc, ['nair'], lt - t1, e.d - t1, { lunge: 30, reach: 70, fig: fig(a) });
            i2Reel(Wn[ln].ch, rx1, y, s, -fc, c.hk, { slide: Math.max(0, c.hk) * 110 * s, lift: c.hk > 0 ? c.hk * 40 * s : 0, glow: Wn[ln].o.glow }); hitFx(c.hx, c.hy, c.hk, col(a), true); }
          else { if (Wn[ln].aura) iAura(rx1, y, s, Wn[ln].aura, T, 0.5, { sparks: 5 }); const c = i2Combo(Wn[ln].ch, rx1, y, s, -fc, [lm], lt - t1, e.d - t1, { lunge: 24, reach: 70, fig: fig(ln) });
            i2Reel(Wn[a].ch, bx, y, s, fc, c.hk, { slide: Math.max(0, c.hk) * 90 * s, lift: c.hk > 0 ? c.hk * 30 * s : 0, glow: Wn[a].o.glow }); hitFx(c.hx, c.hy, c.hk, col(ln), true); }
        }
      } else if (e.type === 'zdodge') {   // Z-VANISH DODGES: three swings - three afterimages, he's gone every time... the last blink takes him right out to range - a look -
        // and they RUN BACK at each other, fist into fist
        const CLX = x => clamp(x, W * 0.07, W * 0.93), ax = X(a), mvs = R10_MV[Wn[a].ch], room = z => z > 0 ? W * 0.93 - ax : ax - W * 0.07, fz = room(f) > g * 1.7 ? f : -f;
        const PD = [X(d), CLX(ax - f * g * 0.85), CLX(ax + f * g * 0.85), CLX(ax + fz * g * 2.3)], SEG = 0.17, j = Math.min(3, Math.floor(k / SEG));
        const vl = (x, a2) => { if (a2 <= 0) return; ctx.save(); ctx.globalAlpha = a2; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; for (let m = 0; m < 6; m++) { const yy = y - (20 + m * 22) * s; ctx.beginPath(); ctx.moveTo(x - 40 * s / 2, yy); ctx.lineTo(x + 40 * s / 2, yy); ctx.stroke(); } ctx.restore(); };
        const auraAt = (q2, x) => { if (Wn[q2].aura) iAura(x, y, s, Wn[q2].aura, T, 0.45, { sparks: 5 }); else if (Wn[q2].ch === 'COLBALIAS') iAura(x, y, s, '#8a0a2a', T, 0.4, { sparks: 4 }); };
        if (j < 3) { const q = (k - j * SEG) / SEG, dx0 = PD[j], fa = dx0 > ax ? 1 : -1, nx = PD[j + 1];
          auraAt(a, ax); const c = i2Combo(Wn[a].ch, ax, y, s, fa, [mvs[(e.n * 3 + j * 5) % mvs.length]], lt - j * SEG * e.d, SEG * e.d, { lunge: 14, reach: 70, fig: fig(a), ghost: false });
          const gone = clamp((q - 0.32) / 0.18, 0, 1);
          iFig(Wn[d].ch, dx0, y, s, -fa, j ? IP.ready : guard(d), { still: true, ...fig(d), alpha: 1 - gone * 0.7, glow: gone ? undefined : fig(d).glow }); if (gone > 0) vl(dx0, 0.8 * (1 - gone * 0.5));
          if (c.hk > 0 && c.hk < 0.4) { ctx.save(); ctx.globalAlpha = 1 - c.hk * 2.5; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(c.hx, c.hy, 30 * s, -0.8, 0.8); ctx.stroke(); ctx.restore(); shk = Math.max(shk, 4); }   // (the whiff)
          if (q > 0.55) { const ap = clamp((q - 0.55) / 0.15, 0, 1); auraAt(d, nx); iFig(Wn[d].ch, nx, y, s, nx > ax ? -1 : 1, IP.ready, { still: true, ...fig(d), alpha: ap }); vl(nx, 1 - ap * 0.7); }
        } else { const q = (k - 3 * SEG) / (1 - 3 * SEG), dX = PD[3], sg = dX > ax ? 1 : -1, mid = (ax + dX) / 2, run = iEase.in(clamp((q - 0.18) / 0.52, 0, 1)), xa = lerp(ax, mid - sg * g * 0.34, run), xd = lerp(dX, mid + sg * g * 0.34, run);
          if (q < 0.7) { auraAt(a, xa); auraAt(d, xd); iFig(Wn[a].ch, xa, y, s, sg, q < 0.18 ? IP.ready : r10RunPose(T * 3.4), { still: true, ...fig(a) }); iFig(Wn[d].ch, xd, y, s, -sg, q < 0.18 ? IP.ready : r10RunPose(T * 3.4 + 0.5), { still: true, ...fig(d) });
            if (q < 0.18) vl(dX, 1 - q / 0.18);
            if (run > 0) { ctx.save(); ctx.lineCap = 'round'; ctx.lineWidth = 7 * s / 2; for (const [x0, x1, q2] of [[ax, xa, a], [dX, xd, d]]) { ctx.strokeStyle = scol2(q2); ctx.globalAlpha = 0.6 * run; ctx.beginPath(); ctx.moveTo(x0, y - 60 * s); ctx.lineTo(x1, y - 60 * s); ctx.stroke(); } ctx.restore(); } }
          else { const cq = (q - 0.7) / 0.3, bk = iEase.out(cq) * g * 0.25; auraAt(a, xa - sg * bk); auraAt(d, xd + sg * bk);
            iFig(Wn[a].ch, xa - sg * bk, y, s, sg, IP.punch, { still: true, ...fig(a) }); iFig(Wn[d].ch, xd + sg * bk, y, s, -sg, IP.punch, { still: true, ...fig(d) });
            const my = y - 96 * s; i2Hit(mid, my, 70 * s, '#ffffff', cq * 1.3); iRing(mid, my, 30 + cq * 360 * s / 2, 14 * (1 - cq), '#ffffff', 1 - cq); i2Burst(mid, my, ['#ffffff', col(a), col(d)], T, cq, 0.5 * s / 2); if (cq < 0.25) { shk = Math.max(shk, 26); iFlash('#ffffff', 0.35 * (1 - cq * 4)); } }
        }
      } else if (e.type === 'runback') {   // KNOCKED BACK, skidding across the ground... he digs his feet in - and they BOTH RUN BACK at each other: whoever's ahead gets there first ('catch': the hitter; 'full': the one he hit)
        const CLX = x => clamp(x, W * 0.07, W * 0.93), sk = 0.36, ax = X(a), dfar = CLX(X(d) + f * g * 1.7), mid = (ax + dfar) / 2, wn = e.v === 'full' ? d : a, ls = other(wn);
        const auraAt = (q2, x) => { if (Wn[q2].aura) iAura(x, y, s, Wn[q2].aura, T, 0.45, { sparks: 5 }); else if (Wn[q2].ch === 'COLBALIAS') iAura(x, y, s, '#8a0a2a', T, 0.4, { sparks: 4 }); };
        const dust = (x, a2) => { if (a2 <= 0) return; ctx.save(); ctx.globalAlpha = a2; ctx.fillStyle = 'rgba(200,190,175,0.8)'; for (let m = 0; m < 5; m++) { ctx.beginPath(); ctx.arc(x - f * m * 14 * s / 2, y - (6 + ih(m, 8831) * 16) * s / 2, (8 + m * 3) * s / 2, 0, Math.PI * 2); ctx.fill(); } ctx.restore(); };
        if (k < sk) { auraAt(a, ax); const c = i2Combo(Wn[a].ch, ax, y, s, f, [e.mv], lt, sk * e.d, { lunge: 24, reach: 70, fig: fig(a) }), hk = Math.max(0, c.hk), xd = lerp(X(d), dfar, iEase.out(hk));
          i2Reel(Wn[d].ch, xd, y, s, -f, Math.min(0.6, c.hk), { glow: Wn[d].o.glow }); if (hk > 0) dust(xd, 1 - hk * 0.6); hitFx(c.hx, c.hy, c.hk, col(a), true); }
        else { const q = (k - sk) / (1 - sk), ra = 0.62, lead = 0.12, xa0 = ax, xd0 = dfar, meetX = wn === a ? mid + f * g * 0.3 : mid - f * g * 0.3;
          const rW = iEase.in(clamp((q - 0.12) / (ra - 0.12 - lead), 0, 1)), rL = iEase.in(clamp((q - 0.12 - lead) / (ra - 0.12), 0, 1)) * 0.6;   // (the winner gets going FIRST - and gets there first)
          const pos = q2 => { const x0 = q2 === a ? xa0 : xd0, tgt = q2 === wn ? meetX : (q2 === a ? xa0 : xd0) + (meetX - (q2 === a ? xa0 : xd0)) * 0.35, r = q2 === wn ? rW : rL; return lerp(x0, tgt, r); };
          const fa2 = q2 => q2 === a ? f : -f, xw = pos(wn), xl = q2 => pos(q2);
          if (q < 0.12) { dust(xd0, 0.6 * (1 - q / 0.12)); auraAt(a, xa0); auraAt(d, xd0); iFig(Wn[a].ch, xa0, y, s, f, IP.ready, { still: true, ...fig(a) }); iFig(Wn[d].ch, xd0, y, s, -f, IP.kneel, { still: true, ...fig(d) }); }
          else if (q < ra) { for (const q2 of [a, d]) { const xx = pos(q2), st = q2 === a ? xa0 : xd0; auraAt(q2, xx); iFig(Wn[q2].ch, xx, y, s, fa2(q2), Math.abs(xx - st) > 2 ? r10RunPose(T * 3.4 + (q2 === a ? 0 : 0.5)) : IP.ready, { still: true, ...fig(q2) });
              if (Math.abs(xx - st) > 2) { ctx.save(); ctx.strokeStyle = scol2(q2); ctx.lineCap = 'round'; ctx.lineWidth = 7 * s / 2; ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.moveTo(st, y - 60 * s); ctx.lineTo(xx, y - 60 * s); ctx.stroke(); ctx.restore(); } } }
          else { const t1 = (sk + ra * (1 - sk)) * e.d, mw = wn === a ? e.mv : R10_MV[Wn[wn].ch][(e.n * 7 + 3) % R10_MV[Wn[wn].ch].length], xlz = pos(ls);
            auraAt(wn, xw); const c = i2Combo(Wn[wn].ch, xw, y, s, fa2(wn), [mw], lt - t1, e.d - t1, { lunge: 22, reach: 70, fig: fig(wn) });
            i2Reel(Wn[ls].ch, xlz, y, s, fa2(ls), c.hk, { slide: Math.max(0, c.hk) * 90 * s, lift: c.hk > 0 ? c.hk * 35 * s : 0, glow: Wn[ls].o.glow }); hitFx(c.hx, c.hy, c.hk, col(wn), true); }
        }
      } else if (e.type === 'grab') {   // THEIR REAL GRABS. LANCE: BAKURETSU MASHO (folded over his foot, aura blazing - then the kick), SPECIAL BEAM CANNON (shove, hop back, two fingers
        // to the forehead... the drilling beam), GOD BIND (frozen in a red aura while he piles the hits on - they all land at once). COLBALIAS: VOLLEYBALL SPIKE (shoulder throw - a clone
        // SETS him - run, jump, SPIKE), GERMAN SUPLEX (bridged into the ground behind him - four clones pop up and they ALL stomp), and the SKY THROW (chucked up out of sight)
        const CLX = x => clamp(x, W * 0.07, W * 0.93), vx0 = X(d), gx = CLX(vx0 - f * g * 0.45), gq = clamp(k / 0.16, 0, 1), xg = lerp(X(a), gx, iEase.out(gq)), K2 = e.v, red = '#ff3a1a', ch = Wn[a].ch, vch = Wn[d].ch;
        const AG = (x, yy, pz, o = {}) => { if (Wn[a].aura) iAura(x, yy, s, Wn[a].aura, T, o.big ? 0.95 : 0.5, { sparks: o.big ? 10 : 5 }); else if (ch === 'COLBALIAS') iAura(x, yy, s, '#8a0a2a', T, 0.5, { sparks: 5 }); iFig(ch, x, yy, s, o.face || f, pz, { still: true, ...fig(a), rot: o.rot }); };
        const VG = (x, yy, pz, o = {}) => iFig(vch, x, yy, s, o.face || -f, pz, { still: true, ...fig(d), ...o, face: undefined, big: undefined });
        const streak = (x0, y0, x1, y1, a2 = 0.7) => { ctx.save(); ctx.globalAlpha = a2; ctx.strokeStyle = '#ffffff'; ctx.lineCap = 'round'; ctx.lineWidth = 8 * s / 2; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.restore(); };
        const slam = (x, yy, q, c2) => { if (q <= 0 || q >= 1) return; iRing(x, yy, 30 + q * 320 * s / 2, 14 * (1 - q), '#ffffff', 1 - q); i2Burst(x, yy, ['#ffffff', c2, '#8a7a68'], T, q, 0.6 * s / 2); if (q < 0.2) shk = Math.max(shk, 28); };
        if (k < 0.16) { AG(xg, y, IP.punch); VG(vx0, y, IP.ready); if (gq > 0.85) { ctx.save(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.globalAlpha = 0.8; ctx.beginPath(); ctx.arc(vx0 - f * 20 * s, y - 90 * s, 26 * s, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); } }   // (GRABBED)
        else if (K2 === 'masho') { const q = (k - 0.16) / 0.84;
          if (q < 0.15) { AG(gx, y, iMovePose(ch, 'kick1', 'wind')); VG(vx0, y, IP.hurt); }
          else if (q < 0.68) { const hold = (q - 0.15) / 0.53; AG(gx, y, iMovePose(ch, 'kick1', 'strike'), { big: true }); VG(vx0 - f * 8 * s, y - 26 * s, IP.hurt, { rot: f * 1.1 }); hitFx(vx0 - f * 10 * s, y - 70 * s, hold * 3, col(a), true); iGlow(gx - f * 60 * s, y - 90 * s, 120 * s / 2 * (1 + hold), Wn[a].aura || '#ffd24a', 0.4); shk = Math.max(shk, 3 + hold * 5); }
          else { const fq = (q - 0.68) / 0.32, ex = CLX(vx0 + f * g * 2.4), xx = lerp(vx0, ex, iEase.out(fq)); AG(gx, y, iMovePose(ch, 'highKick', 'strike')); streak(vx0, y - 70 * s, xx, y - 70 * s - fq * 40 * s); VG(xx, y - Math.sin(fq * Math.PI) * 50 * s, IP.hurt, { rot: f * (1 + fq * 4) }); hitFx(vx0, y - 80 * s, fq * 1.6, col(a), true); } }
        else if (K2 === 'sbc') { const q = (k - 0.16) / 0.84, push = clamp(q / 0.12, 0, 1), vx = lerp(vx0, CLX(vx0 + f * g * 0.35), iEase.out(push)), hop = clamp((q - 0.12) / 0.3, 0, 1), lx = lerp(gx, CLX(gx - f * g * 1.1), iEase.out(hop)), ly = y - Math.sin(hop * Math.PI) * 60 * s;
          const fh = [lx + f * 22 * s, ly - 128 * s], fire = clamp((q - 0.58) / 0.3, 0, 1);
          if (q < 0.12) { AG(lerp(gx, gx + f * 10 * s, push), y, IP.palm); VG(vx, y, IP.hurt); }
          else if (q < 0.58) { AG(lx, ly, IP.salute); VG(vx, y, IP.ready, { alpha: 1 }); const cq = clamp((q - 0.25) / 0.33, 0, 1); iGlow(fh[0], fh[1], (10 + cq * 30) * s / 2, '#ffe14a', 0.9); ctx.save(); ctx.strokeStyle = '#b86bff'; ctx.lineWidth = 2; for (let m = 0; m < 4; m++) { const an = T * 14 + m * 1.57, rr = (14 + cq * 16) * s / 2; ctx.beginPath(); ctx.moveTo(fh[0] + Math.cos(an) * rr, fh[1] + Math.sin(an) * rr); ctx.lineTo(fh[0] + Math.cos(an) * rr * 0.4, fh[1] + Math.sin(an) * rr * 0.4); ctx.stroke(); } ctx.restore(); }
          else { const bx0 = lx + f * 60 * s, by = y - 100 * s, bx1 = f > 0 ? W + 60 : -60, grow = clamp(fire / 0.1, 0, 1), fade = fire > 0.85 ? (1 - fire) / 0.15 : 1, w2 = 10 * s / 2 * grow * fade;
            AG(lx, y, IP.punch); ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,225,74,0.5)'; ctx.lineWidth = w2 * 2.4; ctx.beginPath(); ctx.moveTo(bx0, by); ctx.lineTo(bx1, by); ctx.stroke(); ctx.strokeStyle = '#fff6c0'; ctx.lineWidth = w2; ctx.stroke();
            ctx.strokeStyle = '#b86bff'; ctx.lineWidth = 3 * fade; ctx.beginPath(); for (let xx = bx0; f > 0 ? xx < bx1 : xx > bx1; xx += f * 6) { const yy = by + Math.sin((xx - bx0) * 0.06 * f - T * 40) * 14 * s / 2 * grow; xx === bx0 ? ctx.moveTo(xx, yy) : ctx.lineTo(xx, yy); } ctx.stroke(); ctx.restore();   // (the SPIRAL round the beam)
            const hk = clamp(fire * 1.4, 0, 1); i2Reel(vch, vx, y, s, -f, hk, { slide: hk * 120 * s, lift: hk * 20 * s, glow: Wn[d].o.glow }); hitFx(vx, by, hk, '#ffe14a', true); } }
        else if (K2 === 'godbind') { const q = (k - 0.16) / 0.84, lift = clamp(q / 0.12, 0, 1) * 30 * s, rel = clamp((q - 0.78) / 0.22, 0, 1), vy = y - lift;
          const hits = [[-0.15, -95], [0.2, -70], [-0.05, -120], [0.1, -55]], hq = clamp((q - 0.15) / 0.6, 0, 1), nH = Math.min(4, Math.floor(hq * 4.4));
          if (rel <= 0) { iGlow(vx0, vy - 70 * s, 120 * s / 2, red, 0.55); iAura(vx0, vy, s, red, T, 0.6, { sparks: 4 }); VG(vx0, vy, IP.hurt, { tint: '#ff3a1a' });   // FROZEN in the red aura
            if (q < 0.15) AG(gx, y, IP.palm, { big: true }); else { const j2 = Math.min(3, Math.floor(hq * 4)), sx = vx0 + (j2 % 2 ? f : -f) * g * 0.7, mvs = R10_MV[ch]; AG(sx, y, iMovePose(ch, mvs[(e.n * 3 + j2 * 7) % mvs.length], 'strike'), { face: j2 % 2 ? -f : f }); }
            for (let m = 0; m < nH; m++) { const [ox, oy] = hits[m]; ctx.save(); ctx.globalAlpha = 0.9; ctx.strokeStyle = '#ffe14a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(vx0 + ox * g, vy + oy * s, 16 * s / 2, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }   // (the hits, held - like a time stop)
            ctx.save(); ctx.textAlign = 'center'; ctx.font = `bold 30px ${R10F}`; ctx.lineWidth = 6; ctx.strokeStyle = '#000'; ctx.fillStyle = red; ctx.globalAlpha = clamp(q * 6, 0, 1); ctx.strokeText('GOD BIND', W / 2, H * 0.16); ctx.fillText('GOD BIND', W / 2, H * 0.16); ctx.restore(); }
          else { AG(vx0 - f * g * 0.7, y, IP.ready); i2Reel(vch, vx0, vy, s, -f, Math.min(1, 0.3 + rel), { slide: rel * 150 * s, lift: Math.sin(rel * Math.PI) * 60 * s, glow: Wn[d].o.glow }); for (let m = 0; m < 4; m++) { const [ox, oy] = hits[m]; hitFx(vx0 + ox * g, vy + oy * s, clamp(rel * 1.4 - m * 0.05, 0, 1), m % 2 ? red : '#ffe14a', m === 3); } } }
        else if (K2 === 'spike') { const q = (k - 0.16) / 0.84, th = clamp(q / 0.2, 0, 1), lx2 = CLX(vx0 + f * g * 1.4), set = clamp((q - 0.22) / 0.22, 0, 1), top = y - g * 1.5, jq = clamp((q - 0.36) / 0.3, 0, 1), sq = clamp((q - 0.7) / 0.16, 0, 1);
          let vx = lerp(gx, lx2, th), vy = th < 1 ? y - Math.sin(th * Math.PI) * g * 0.9 : (set > 0 ? lerp(y, top, iEase.out(set)) : y);
          if (sq > 0) { vx = lx2; vy = lerp(top, y, iEase.in(sq)); }
          if (q < 0.2) AG(gx, y, IP.punch, { rot: -f * th * 0.4 });   // (over the SHOULDER)
          else if (q < 0.36) AG(gx, y, IP.ready);
          else if (sq <= 0) { const ax2 = lerp(gx, lx2 - f * g * 0.3, jq), ay2 = y - Math.sin(Math.min(1, jq * 1.25) * Math.PI / 2) * (g * 1.6); AG(ax2, ay2, jq < 0.35 ? r10RunPose(T * 3.4) : IP.leap); }
          else AG(lx2 - f * g * 0.3, lerp(y - g * 1.6, y - g * 1.3, sq), iMovePose(ch, 'fair', 'strike'));
          if (set > 0 && sq <= 0) { const cy = y; puff(lx2, cy, 1 - set * 1.5); iFig('COLBALIAS', lx2, cy, s, -f, set < 0.5 ? IP.kneel : IP.flyUp, { still: true, ...CL }); }   // the clone SETS him
          VG(vx, vy, IP.hurt, { rot: -f * (th * 3 + set * 2 + sq * 2) });
          if (q >= 0.2 && q < 0.3) slam(lx2, y - 10, (q - 0.2) / 0.1, '#8a7a68');
          if (sq > 0.05 && sq < 0.3) hitFx(vx, top, (sq - 0.05) * 4, col(a), true); if (sq >= 1) slam(lx2, y - 10, clamp((q - 0.86) / 0.14, 0, 1), '#ff2a3a');
          if (q > 0.68 && q < 0.86) { ctx.save(); ctx.textAlign = 'center'; ctx.font = `bold 30px ${R10F}`; ctx.lineWidth = 6; ctx.strokeStyle = '#000'; ctx.fillStyle = '#ff2a3a'; ctx.strokeText('SPIKE!', lx2, top - 60 * s); ctx.fillText('SPIKE!', lx2, top - 60 * s); ctx.restore(); } }
        else if (K2 === 'suplex') { const q = (k - 0.16) / 0.84, br = clamp(q / 0.26, 0, 1), an = iEase.in(br) * Math.PI, bx2 = CLX(gx - f * g * 0.55), st = clamp((q - 0.38) / 0.62, 0, 1);
          const vx = lerp(vx0 - f * g * 0.1, bx2, br), vy = y - Math.sin(an) * g * 0.75;
          if (q < 0.3) AG(gx, y, IP.spread, { rot: -f * br * 1.2 }); else if (q < 0.38) AG(gx, y, IP.kneel);
          VG(vx, br >= 1 ? y - 6 : vy, IP.hurt, { rot: br >= 1 ? -f * 1.57 : -f * an * 1.2 });
          if (q >= 0.26 && q < 0.38) slam(bx2, y - 10, (q - 0.26) / 0.12, '#8a7a68');
          if (st > 0) { const P = [-0.75, -0.38, 0.38, 0.75], sub = 0.13;   // FOUR CLONES pop up round him - and they ALL stomp, him too
            for (let m = 0; m < 4; m++) { const cxm = bx2 + P[m] * g, pq = clamp(st / 0.12 - m * 0.3, 0, 1); if (pq <= 0) continue; puff(cxm, y, 1 - pq);
              const sw = ((st * 6 + m * 0.5) % 1), up = sw < 0.5; iFig('COLBALIAS', cxm, y - (up ? 16 * s : 0), s, P[m] < 0 ? 1 : -1, up ? iMovePose('COLBALIAS', 'downGround', 'wind') : iMovePose('COLBALIAS', 'downGround', 'strike'), { still: true, ...CL, alpha: 0.88 * pq });
              if (!up && sw < 0.62) { i2Hit(bx2 + P[m] * g * 0.35, y - 20 * s, 30 * s / 2, '#ff2a3a', (sw - 0.5) * 8); shk = Math.max(shk, 7); } }
            if (q >= 0.38) AG(gx, y - ((st * 6) % 1 < 0.5 ? 16 * s : 0), iMovePose(ch, 'downGround', (st * 6) % 1 < 0.5 ? 'wind' : 'strike')); } }
        else {   // SKY THROW: chucked straight up, out of sight - the highest throw there is
          const q = (k - 0.16) / 0.84, up = iEase.in(clamp((q - 0.2) / 0.5, 0, 1)), vy = lerp(y - 20 * s, -OY - 200, up);
          AG(gx, y, q < 0.2 ? IP.kneel : IP.flyUp); VG(vx0 - f * 10 * s, vy, IP.hurt, { rot: q * 12 });
          if (up > 0) streak(vx0, y - 60 * s, vx0, vy + 40 * s, 0.6 * (1 - up * 0.5)); if (q >= 0.2 && q < 0.3) slam(gx, y - 10, (q - 0.2) / 0.1, '#ff2a3a');
          if (q > 0.78) { const tw = (q - 0.78) / 0.22; ctx.save(); ctx.globalAlpha = Math.sin(tw * Math.PI); ctx.fillStyle = '#ffffff'; ctx.translate(vx0, H * 0.06); ctx.rotate(T * 8); ctx.fillRect(-14, -2, 28, 4); ctx.fillRect(-2, -14, 4, 28); ctx.restore(); } }
      } else if (e.type === 'blasts') {   // KI VOLLEY: a stream of ki blasts - he SWATS every one away... then charges straight through the last and lands one (in the blitz, the last one just lands)
        const n2 = 6, end = 0.72, sub = end * e.d / n2, j = Math.min(n2 - 1, Math.floor(lt / sub)), bq = (lt - j * sub) / sub, hx = X(a) + f * 52 * s, hy = y - 96 * s, dxh = X(d) - f * 30 * s, bc = col(a);
        if (k < end) { aura(a); iFig(Wn[a].ch, X(a), y, s, f, j % 2 ? IP.punch : iMovePose(Wn[a].ch, 'jab', 'strike'), { still: true, ...fig(a) });
          for (let m = Math.max(0, j - 2); m <= j; m++) { const mq = (lt - m * sub) / sub; if (mq < 0) continue; const tr = clamp(mq / 0.55, 0, 1), sw = clamp((mq - 0.55) / 0.6, 0, 1), dn = (m % 3) - 1;
            const bx = sw > 0 ? dxh - f * sw * 140 * s * 0 + f * sw * 200 * s : lerp(hx, dxh, tr), by = sw > 0 ? hy - sw * (dn * 120 + 160) * s : lerp(hy, y - 90 * s, tr);
            if (sw < 1) { iGlow(bx, by, 22 * s, bc, 0.9 * (1 - sw)); ctx.save(); ctx.globalAlpha = 1 - sw; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(bx, by, 8 * s, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
            if (m === j && mq > 0.55 && mq < 0.75) i2Hit(dxh, y - 90 * s, 34 * s, bc, (mq - 0.55) * 5); }
          const lastOne = !e.ans && j === n2 - 1 && bq > 0.55; aura(d);
          if (lastOne) { const hk = (bq - 0.55) / 0.45; i2Reel(Wn[d].ch, X(d), y, s, -f, hk, { slide: hk * 70 * s, glow: Wn[d].o.glow }); hitFx(dxh, y - 90 * s, hk, bc, true); }
          else iFig(Wn[d].ch, X(d), y, s, -f, bq > 0.5 && bq < 0.8 ? iMovePose(Wn[d].ch, j % 2 ? 'jab' : 'counter', 'strike') : guard(d), { still: true, ...fig(d) }); }
        else if (e.ans) { const q = (k - end) / (1 - end), rx = lerp(X(d), X(a) - f * g * 0.55, iEase.in(clamp(q / 0.4, 0, 1)));
          ctx.save(); ctx.strokeStyle = scol2(d); ctx.lineWidth = 10 * s / 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(X(d), y - 70 * s); ctx.lineTo(rx, y - 70 * s); ctx.stroke(); ctx.restore(); aura(d);
          iFig(Wn[d].ch, rx, y, s, -f, q < 0.4 ? r10FlyPose(Wn[d].ch, T) : iMovePose(Wn[d].ch, 'jab', 'strike'), { still: true, ...fig(d) });
          const hk = clamp((q - 0.4) / 0.6, 0, 1); i2Reel(Wn[a].ch, X(a), y, s, f, q < 0.4 ? 0 : hk, { slide: hk * 90 * s, glow: Wn[a].o.glow }); if (q >= 0.4) hitFx(X(a) - f * 20 * s, y - 80 * s, hk, col(d), true); }
        else { const hk = Math.min(1, 0.4 + (k - end) / (1 - end)); i2Reel(Wn[d].ch, X(d), y, s, -f, hk, { slide: hk * 80 * s, glow: Wn[d].o.glow }); iFig(Wn[a].ch, X(a), y, s, f, IP.punch, { still: true, ...fig(a) }); }
      } else if (e.type === 'lockup') {   // POWER LOCK: fists slam together - neither gives an inch - the ground breaks up round them, their auras roar... and it BLOWS them apart
        const mid = cx, sep = k < 0.14 ? lerp(g * 1.1, g * 0.62, iEase.out(k / 0.14)) : g * 0.62, jit = k > 0.14 && k < 0.78 ? (ih(Math.floor(T * 40), 91) - 0.5) * 6 * s : 0, blow = clamp((k - 0.78) / 0.22, 0, 1);
        for (const q of ['A', 'B']) { const sgn = X(q) < X(other(q)) ? -1 : 1, px2 = mid + sgn * (sep / 2 + blow * 120 * s) + jit * sgn;
          if (Wn[q].aura || Wn[q].ch === 'COLBALIAS') iAura(px2, y, s, Wn[q].aura || '#8a0a2a', T, k > 0.14 ? 0.8 : 0.4, { sparks: 7 });
          if (blow > 0) i2Reel(Wn[q].ch, px2, y, s, -sgn, blow, { glow: Wn[q].o.glow }); else iFig(Wn[q].ch, px2, y, s, -sgn, IP.punch, { still: true, ...fig(q) }); }
        if (k > 0.14 && k < 0.78) { const pz = (k - 0.14) / 0.64; ctx.save(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; for (let m = 0; m < 5; m++) { const an = ih(Math.floor(T * 20) + m, 93) * Math.PI * 2, rr = (30 + ih(m, 94) * 50) * s; ctx.globalAlpha = 0.8; ctx.beginPath(); ctx.moveTo(mid, y - 96 * s); ctx.lineTo(mid + Math.cos(an) * rr * 0.5, y - 96 * s + Math.sin(an) * rr * 0.4); ctx.lineTo(mid + Math.cos(an) * rr, y - 96 * s + Math.sin(an) * rr); ctx.stroke(); } ctx.restore();
          iGlow(mid, y - 96 * s, (30 + pz * 40) * s, '#ffffff', 0.7); if (Math.floor(pz * 6) !== Math.floor((pz - 0.02) * 6)) iRing(mid, y - 96 * s, 60 * s, 6, '#ffffff', 0.6); shk = Math.max(shk, 4 + pz * 8);
          ctx.save(); ctx.fillStyle = 'rgba(120,110,100,0.85)'; for (let m = 0; m < 8; m++) { const rx = mid + (ih(m, 95) - 0.5) * g * 2.2, ry = y - pz * (20 + ih(m, 96) * 90) * s; ctx.fillRect(rx, ry, (6 + ih(m, 97) * 10) * s / 2, (6 + ih(m, 98) * 10) * s / 2); } ctx.restore(); }   // (the rocks lifting)
        if (blow > 0) { iRing(mid, y - 96 * s, 30 + blow * 500 * s / 2, 18 * (1 - blow), '#ffffff', 1 - blow); i2Burst(mid, y - 96 * s, ['#ffffff', col('A'), col('B')], T, blow, 0.7 * s / 2); if (blow < 0.25) { shk = Math.max(shk, 30); iFlash('#ffffff', 0.45 * (1 - blow * 4)); } }
      } else if (e.type === 'sendoff') {   // SENT FLYING right across the valley... then EITHER both full-send back at each other ('full'), OR whoever's ahead blasts after him, gets there FIRST and starts a combo ('catch')
        const mg = W * 0.09 + (e.v === 'full' ? 0 : g * 0.85), ex = f > 0 ? W - mg : mg, fl = q => lerp(X(d), ex, iEase.out(clamp((q - 0.2) / 0.3, 0, 1))), wall = e.v === 'full';
        const streak = (x0, x1, yy, c) => { ctx.save(); ctx.lineCap = 'round'; for (let j = 0; j < 3; j++) { ctx.strokeStyle = c; ctx.globalAlpha = 0.8 - j * 0.2; ctx.lineWidth = (12 - j * 3) * s / 2; const oy = yy - (40 + j * 30) * s; ctx.beginPath(); ctx.moveTo(x0, oy); ctx.lineTo(x1, oy); ctx.stroke(); } ctx.restore(); };
        const scol = q => Wn[q].ch === 'COLBALIAS' ? 'rgba(255,60,80,0.9)' : (Wn[q].aura ? 'rgba(255,230,140,0.9)' : 'rgba(255,255,255,0.9)');
        if (k < 0.2) { aura(a); const c = i2Combo(Wn[a].ch, X(a), y, s, f, [e.mv], lt, e.d * 0.2 / 0.42 * 0.42 * 1.0, { lunge: 30, reach: 70, fig: fig(a) }); iFig(Wn[d].ch, X(d), y, s, -f, guard(d), { still: true, ...fig(d) }); hitFx(c.hx, c.hy, c.hk, col(a), true); }
        else if (wall) {   // ...into the cliff - and then they FULL SEND at each other
          const dx = fl(k), hitW = k >= 0.5, mid = (X(a) + ex) / 2, go = iEase.in(clamp((k - 0.66) / 0.22, 0, 1)), meet = k >= 0.88;
          if (k < 0.66) { streak(X(d), dx, y, 'rgba(255,255,255,0.7)'); iFig(Wn[a].ch, X(a), y, s, f, iMovePose(Wn[a].ch, e.mv, 'strike'), { still: true, ...fig(a) }); aura(a);
            iFig(Wn[d].ch, dx, y, s, -f, hitW ? IP.charge : IP.hurt, { still: true, ...fig(d), rot: hitW ? 0 : -f * (k - 0.2) * 8 });
            if (hitW) { const q = clamp((k - 0.5) / 0.16, 0, 1); i2Burst(ex + f * 30 * s, y - 70 * s, ['#ffffff', '#8a8070', '#c8bca8'], T, q, 0.45 * s / 2); iRing(ex + f * 20 * s, y - 70 * s, 30 + q * 220 * s / 2, 10 * (1 - q), '#ffffff', 1 - q); if (q < 0.3) shk = Math.max(shk, 26 * (1 - q / 0.3)); if (Wn[d].aura) iAura(dx, y, s, Wn[d].aura, T, q, { sparks: 6 }); } }
          else if (!meet) { const ax = lerp(X(a), mid - f * 30 * s, go), dxx = lerp(ex, mid + f * 30 * s, go); streak(X(a), ax, y, scol(a)); streak(ex, dxx, y, scol(d)); iSpeedLines(mid, y - 70 * s, 30, '#ffffff', 0.25, 200, T, 2700 + e.n);
            iFig(Wn[a].ch, ax, y + 30 * s, s, f, r10FlyPose(Wn[a].ch, T), { still: true, ...fig(a) }); iFig(Wn[d].ch, dxx, y + 30 * s, s, -f, r10FlyPose(Wn[d].ch, T + 0.4), { still: true, ...fig(d) }); }
          else { const q = (k - 0.88) / 0.12; iFig(Wn[a].ch, mid - f * 34 * s, y, s, f, iMovePose(Wn[a].ch, 'jab', 'strike'), { still: true, ...fig(a) }); iFig(Wn[d].ch, mid + f * 34 * s, y, s, -f, iMovePose(Wn[d].ch, 'jab', 'strike'), { still: true, ...fig(d) });
            i2Hit(mid, y - 80 * s, 80 * s, '#ffffff', q * 1.3); iRing(mid, y - 80 * s, 30 + q * 420 * s / 2, 16 * (1 - q), '#ffffff', 1 - q); i2Burst(mid, y - 80 * s, ['#ffffff', col(a), col(d)], T, q, 0.6 * s / 2); if (q < 0.3) { shk = Math.max(shk, 30); iFlash('#ffffff', 0.4 * (1 - q / 0.3)); } }
        } else {   // ...but he's ALREADY THERE - blasts past him mid-flight, turns, and catches him with the first of a combo
          const ck = 0.42, dx = fl(Math.min(k, ck)), go = clamp((k - 0.22) / (ck - 0.22), 0, 1), ax = lerp(X(a), dx + f * g * 0.85, iEase.in(go));
          if (k < ck) { streak(X(d), dx, y, 'rgba(255,255,255,0.7)'); streak(X(a), ax, y, scol(a)); aura(a); iFig(Wn[d].ch, dx, y, s, -f, IP.hurt, { still: true, ...fig(d), rot: -f * (k - 0.2) * 6 }); iFig(Wn[a].ch, ax, y + 30 * s, s, f, r10FlyPose(Wn[a].ch, T), { still: true, ...fig(a) }); }
          else { const mvs = R10_MV[Wn[a].ch], n2 = 4, sub = (1 - ck) * e.d / n2, cl = lt - ck * e.d, j = Math.min(n2 - 1, Math.floor(cl / sub)), last = j === n2 - 1, bx = dx + f * g * 0.85;
            aura(a); const c = i2Combo(Wn[a].ch, bx, y, s, -f, [j === 0 ? 'jab' : mvs[(e.n * 3 + j * 5) % mvs.length]], cl - j * sub, sub, { lunge: 12, reach: 70, fig: fig(a), ghost: false });
            i2Reel(Wn[d].ch, dx, y, s, f, last ? c.hk : Math.min(0.3, Math.max(0, c.hk)), { slide: last ? Math.max(0, c.hk) * 100 * s : 0, lift: last && c.hk > 0 ? c.hk * 30 * s : 0, glow: Wn[d].o.glow }); hitFx(c.hx, c.hy, c.hk, col(a), j === 0 || last);
            if (j === 0 && cl < sub * 0.3) streak(X(a), bx, y, scol(a)); }
        }
      } else if (e.type === 'throw') {   // GRAB, SPIN, HURL - right across the valley, into the rock
        const mx = (X(a) + X(d)) / 2, sp = clamp((k - 0.22) / 0.28, 0, 1), fl = clamp((k - 0.5) / 0.4, 0, 1), an = sp * Math.PI * 2;
        aura(a);
        if (k < 0.22) { iFig(Wn[a].ch, lerp(X(a), X(d) - f * g * 0.45, k / 0.22), y, s, f, IP.punch, { still: true, ...fig(a) }); iFig(Wn[d].ch, X(d), y, s, -f, IP.ready, { still: true, ...fig(d) }); }
        else if (k < 0.5) { const r = g * 0.45; iFig(Wn[a].ch, mx - Math.cos(an) * r * 0.3, y, s, Math.cos(an) > 0 ? f : -f, IP.punch, { still: true, ...fig(a) }); iFig(Wn[d].ch, mx + Math.cos(an) * r, y - g * 0.3 * Math.abs(Math.sin(an)), s, -f, IP.hurt, { still: true, ...fig(d), rot: an });
          ctx.save(); ctx.globalAlpha = 0.5; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6 * s / 2; ctx.beginPath(); ctx.ellipse(mx, y - 60 * s, r, r * 0.3, 0, an, an + 2.5); ctx.stroke(); ctx.restore(); }
        else { const ex = f > 0 ? W * 0.95 : W * 0.05, dx2 = lerp(mx + f * g * 0.45, ex, iEase.out(fl)); iFig(Wn[a].ch, mx, y, s, f, iMovePose(Wn[a].ch, 'jab', 'strike'), { still: true, ...fig(a) });
          ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 8 * s / 2; ctx.beginPath(); ctx.moveTo(mx, y - 60 * s); ctx.lineTo(dx2, y - 60 * s); ctx.stroke(); ctx.restore();
          iFig(Wn[d].ch, dx2, y, s, -f, IP.hurt, { still: true, ...fig(d), rot: -f * (1 + fl * 6) });
          if (fl >= 1) { const q = clamp((k - 0.9) / 0.1, 0, 1); i2Burst(ex, y - 60 * s, ['#7a6a58', '#b8a890', '#ffffff'], T, q, 0.7 * s / 2); if (q < 0.3) shk = Math.max(shk, 26); } }
      } else if (e.type === 'counter') {   // PARRY + COUNTER: the swing is turned aside... and the answer comes back twice as hard
        if (k < 0.45) { aura(a); const c = i2Combo(Wn[a].ch, X(a), y, s, f, [e.mv], lt, e.d * 0.45, { lunge: 20, reach: 60, fig: fig(a) }); iFig(Wn[d].ch, X(d), y, s, -f, guard(d), { still: true, ...fig(d) });
          if (c.hk > 0) { iRing(c.hx, c.hy, 20 * s * (1 + c.hk * 3), 8 * (1 - c.hk), '#bfe4ff', 1 - c.hk); iGlow(c.hx, c.hy, 30 * s, '#bfe4ff', 0.8 * (1 - c.hk)); } }
        else { aura(d); const c = i2Combo(Wn[d].ch, X(d), y, s, -f, [e.mv2], lt - e.d * 0.45, e.d * 0.55, { lunge: 30, reach: 70, fig: fig(d) }); i2Reel(Wn[a].ch, X(a), y, s, f, c.hk, { slide: Math.max(0, c.hk) * 80 * s, lift: c.hk > 0 ? c.hk * 30 * s : 0, glow: Wn[a].o.glow }); hitFx(c.hx, c.hy, c.hk, col(d), true); }
      } else if (e.type === 'kame' || e.type === 'markkame') {   // LANCE's KAMEHAMEHA: before he's Super Saiyan Colby DODGES it - after, the KI MARK makes it a sure thing
        const L = e.atk, C = other(L), mk = e.type === 'markkame', f0 = F(L);
        const tp = mk ? 0.34 : 0, cs = mk ? 0.4 : 0.1, fs = mk ? 0.56 : 0.5;   // (teleport / charge start / FIRE)
        let lx = X(L), lf = f0; const cx0 = X(C);
        if (mk) {   // 1. he flicks a little ki MARK onto Colby...
          const q = clamp(k / 0.2, 0, 1), mx = lerp(X(L) + f0 * 30 * s, cx0, q), my = y - 70 * s;
          if (k < 0.2) { iGlow(mx, my, 12 * s, '#7ac8ff', 0.9); ctx.save(); ctx.fillStyle = '#e8f6ff'; ctx.beginPath(); ctx.arc(mx, my, 4 * s, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
          if (k >= 0.2) { const a = 0.6 + 0.4 * Math.sin(T * 20); ctx.save(); ctx.translate(cx0, y - 70 * s); ctx.rotate(T * 4); ctx.strokeStyle = `rgba(122,200,255,${a})`; ctx.lineWidth = 2.5 * s / 2; ctx.beginPath(); ctx.arc(0, 0, 10 * s, 0, Math.PI * 2); ctx.stroke(); for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(6 * s, 0); ctx.lineTo(14 * s, 0); ctx.stroke(); } ctx.restore(); }   // (the MARK, spinning on him)
          if (k >= tp) { lx = cx0 + f0 * g * 0.6; lf = -f0; }   // 2. ...and is suddenly RIGHT BEHIND HIM (instant transmission, onto the mark)
          if (k >= tp && k < tp + 0.08) { iFig(Wn[L].ch, X(L), y, s, f0, IP.ready, { still: true, ...fig(L), alpha: 0.4 * (1 - (k - tp) / 0.08), glow: undefined }); iFlash('#bfe8ff', 0.15); }
        }
        const firing = k >= fs, pzL = k < cs ? (mk && k < tp ? iMovePose(Wn[L].ch, 'jab', 'strike') : IP.ready) : firing ? IP.palm : IP.charge;
        aura(L); if (Wn[L].aura && lx !== X(L)) iAura(lx, y, s, Wn[L].aura, T, 0.5, { sparks: 5 });
        iFig(Wn[L].ch, lx, y, s, lf, pzL, { still: true, ...fig(L) });
        const hd = iHand(Wn[L].ch, lx, y, s, lf, pzL);
        if (k >= cs && !firing) { const q = (k - cs) / (fs - cs); iGlow(hd.x - lf * 8 * s, hd.y, (14 + 26 * q) * s / 2, '#6ab8ff', 0.9); r10Ball(hd.x - lf * 6 * s, hd.y, (8 + 14 * q) * s / 2, 'blue', T); }
        // Colby: DODGES (vanishes upward and is gone from the beam's path) - or, MARKED, eats it
        const dodge = !mk && k > fs - 0.04, hit = mk && firing, hq = hit ? (k - fs) / (1 - fs) : 0;
        if (dodge) { const q = clamp((k - fs + 0.04) / 0.12, 0, 1); iFig(Wn[C].ch, cx0, y, s, -f0, IP.ready, { still: true, ...fig(C), alpha: 0.45 * (1 - q), glow: undefined }); iFig(Wn[C].ch, cx0 + lf * g * 0.2, y - g * 0.9 * iEase.out(q), s, -f0, IP.leap, { still: true, ...fig(C), alpha: q }); }
        else if (hit) i2Reel(Wn[C].ch, cx0, y, s, lf, Math.min(1, hq * 1.5), { slide: hq * 120 * s, lift: hq * 30 * s, glow: Wn[C].o.glow });
        else iFig(Wn[C].ch, cx0, y, s, mk && k >= tp ? f0 : -f0, k > cs ? IP.ready : IP.ready, { still: true, ...fig(C) });
        if (firing) {   // 3. THE BEAM
          const q = clamp((k - fs) / 0.08, 0, 1), len = q * (W + OX * 2), bw = (20 + 8 * Math.sin(T * 40)) * s / 2 * (1 - Math.max(0, (k - 0.9) * 8)), bx = hd.x, by = hd.y;
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const [ww, c, a] of [[3.2, '#2a6aff', 0.35], [2, '#6ab8ff', 0.6], [1.1, '#cfeaff', 0.9], [0.5, '#ffffff', 1]]) { ctx.globalAlpha = a; ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(lf > 0 ? bx : bx - len, by - bw * ww, len, bw * ww * 2, bw * ww); ctx.fill(); } ctx.restore();
          iGlow(bx, by, bw * 3, '#bfe4ff', 0.9);
          if (hit) { hitFx(cx0 + lf * 10 * s, by, Math.min(1, hq * 1.2), '#7ac8ff', true); if (hq < 0.3) shk = Math.max(shk, 30); }
        }
      } else if (e.type === 'clones' || e.type === 'sandwich') {   // COLBALIAS's SHADOW CLONES: they pop out of the dark around Lance and pile in - from behind, from above, from the front
        const v = e.atk === 'B' ? 'A' : 'B', cb = other(v), vx = X(v), f2 = F(cb), mvs = R10_MV.COLBALIAS;
        const gang = e.type === 'sandwich' ? [[vx + f2 * g, y, -f2, 0.14, true], [X(cb), y, f2, 0.5, false]] : [[vx + f2 * g, y, -f2, 0.12, true], [vx - f2 * g * 0.2, y - g * 0.75, f2, 0.36, true], [X(cb), y, f2, 0.62, false]];
        const per2 = e.type === 'sandwich' ? e.d * 0.48 : e.d * 0.36; let hk = -1, from = f2, big = false;
        gang.forEach(([gx, gy, gf, off, clone], j) => { const lt2 = lt - off * e.d; if (clone && k > 0.92) { puff(gx, gy, (k - 0.92) * 12); return; }
          if (lt2 < 0 && clone) {   // the clone RUSHES in from across the valley - a dark streak - right at Lance
            const q = clamp(1 + lt2 / (0.12 * e.d + 0.05), 0, 1), sx = gx - gf * g * 3.2, rx = lerp(sx, gx, iEase.out(q)), ry = gy + (j === 1 ? -g * (1 - q) : 0);
            ctx.save(); ctx.strokeStyle = 'rgba(40,0,10,0.7)'; ctx.lineCap = 'round'; for (let m = 0; m < 3; m++) { ctx.lineWidth = (10 - m * 3) * s / 2; ctx.beginPath(); ctx.moveTo(sx, gy - (40 + m * 30) * s); ctx.lineTo(rx, ry - (40 + m * 30) * s); ctx.stroke(); } ctx.restore();
            iFig('COLBALIAS', rx, ry, s, gf, r10FlyPose('COLBALIAS'), { still: true, ...CL, alpha: 0.88 * q }); return; }
          const c = i2Combo('COLBALIAS', gx, gy, s, gf, [mvs[(e.n * 3 + j * 4) % mvs.length]], Math.max(0, lt2), per2, { lunge: 16, reach: 70, fig: clone ? CL : fig(cb) });
          if (c.hk > 0) { hitFx(c.hx, c.hy, c.hk, '#ff2a3a', j === gang.length - 1); if (hk < 0 || c.hk < hk) { hk = c.hk; from = gf; big = j === gang.length - 1; } } });
        i2Reel(Wn[v].ch, vx, y, s, -from, hk, { slide: Math.max(0, hk) * (big ? 80 : 22) * s, lift: big && hk > 0 ? hk * 40 * s : 0, glow: Wn[v].o.glow }); if (Wn[v].aura) iAura(vx, y, s, Wn[v].aura, T, 0.35, { sparks: 4 });
      } else if (e.type === 'boom') {   // a clone GRABS Lance... and BLOWS UP
        const v = e.atk === 'B' ? 'A' : 'B', cb = other(v), vx = X(v), fv = F(v), q = clamp((k - 0.5) / 0.5, 0, 1);
        iFig(Wn[cb].ch, X(cb), y, s, F(cb), iMovePose('COLBALIAS', 'detonate', 'wind'), { still: true, ...fig(cb) });
        if (k < 0.5) { puff(vx - fv * g * 0.25, y, k < 0.15 ? 1 - k / 0.15 : 0); iFig('COLBALIAS', vx - fv * g * 0.25, y, s, fv, IP.ready, { still: true, ...CL }); iFig(Wn[v].ch, vx, y, s, fv, IP.hurt, { still: true, ...fig(v) }); }
        else { i2Reel(Wn[v].ch, vx, y, s, fv, q, { slide: q * 40 * s, lift: q * 30 * s, glow: Wn[v].o.glow }); i2Burst(vx - fv * g * 0.25, y - 60 * s, ['#000000', '#ff2a3a', '#5a0a14'], T, q, 0.9 * s / 2); iRing(vx, y - 60 * s, 30 + q * 400 * s / 2, 14 * (1 - q), '#ff4a5a', 1 - q); if (q < 0.25) shk = 20 * (1 - q / 0.25); if (q < 0.08) iFlash('#ff3a3a', 0.3); }
      } else {   // CLASH: both throw at once - and MEET in the middle
        aura('A'); aura('B'); const back = k > 0.55 ? iEase.out((k - 0.55) / 0.45) * 20 * s : 0;
        const ca = i2Combo(Wn.A.ch, X('A') - F('A') * back, y, s, F('A'), [e.mv], lt, e.d, { lunge: 24, reach: 70, fig: fig('A') });
        i2Combo(Wn.B.ch, X('B') - F('B') * back, y, s, F('B'), [e.mv2], lt, e.d, { lunge: 24, reach: 70, fig: fig('B') });
        if (ca.hk > 0) { const mx = cx, my = ca.hy; i2Burst(mx, my, ['#ffffff', col('A'), col('B')], T, Math.min(1, ca.hk * 1.3), 0.7 * s / 2); iRing(mx, my, 30 + ca.hk * 500 * s, 18 * (1 - ca.hk), '#ffffff', 1 - ca.hk); iRing(mx, my, 20 + ca.hk * 300 * s, 10 * (1 - ca.hk), col('B'), 0.8 * (1 - ca.hk)); if (ca.hk < 0.3) shk = 32 * (1 - ca.hk / 0.3); if (ca.hk < 0.1) iFlash('#ffffff', 0.5); }
      }
    };
    ctx.save(); draw(); ctx.restore();
    ctx.restore(); p.__shk = shk;
  },
  ultEyes: (t, u, T, p) => {   // COLBY'S ULT - "I'VE HAD ENOUGH!": head down... a CYAN flash runs round him - close on his eyes, lit cyan
    r10Bg('dark', T); const hd = r10Face('C', T, { s: 11 + u * 2, face: -1, eyes: null, hy: H * 0.8 });
    const q = clamp(u / 0.35, 0, 1); iRing(hd.x, hd.y, hd.r * (0.8 + q * 2.4), 14 * (1 - q) + 2, '#4af0ff', 1 - q * 0.6);
    iGlow(hd.x - hd.r * 0.42, hd.y - hd.r * 0.12, hd.r * 0.5, '#4af0ff', 0.8); iEyes(hd, -1, '#4af0ff', 1, 1.25);
    iSpeedLines(hd.x, hd.y, 30, '#bff8ff', 0.3, hd.r * 1.7, T, 4101); if (u < 0.1) iFlash('#bff8ff', 0.5 * (1 - u * 10));
  },
  ultBarrage: (t, u, T, p) => {   // ...then the BARRAGE: Colby flies in from EVERY side on the beat, juggling Lance higher and higher - and one last punch blasts him FLAT
    r10Arena(T); const s = 1.8, n = 10, fin = 0.84, cx = W / 2, base = H * 0.86, L = r10Who('L'), C = r10Who('C');
    const j = Math.min(n - 1, Math.floor(Math.min(u, fin - 0.001) / fin * n)), q = (Math.min(u, fin) / fin * n) - j, ly = base - (j + q) * 26 - Math.sin(q * Math.PI) * 18;
    if (u < fin) {
      const an = ih(j, 4201) * Math.PI * 2, dist = 130 * s, sx = cx + Math.cos(an) * dist * 1.6, sy = ly - 60 * s + Math.sin(an) * dist, f = sx < cx ? 1 : -1, ap = iEase.out(clamp(q / 0.5, 0, 1));
      for (let g = 1; g <= 3; g++) { const pa = ih(j - g, 4201) * Math.PI * 2; iFig('COLBY', cx + Math.cos(pa) * dist * 1.6 * 0.6, ly - 60 * s + Math.sin(pa) * dist * 0.6 + 60 * s, s, Math.cos(pa) < 0 ? 1 : -1, IP.punch, { still: true, noScythe: true, alpha: 0.25 / g, glow: undefined }); }   // (afterimages of the last few)
      ctx.save(); ctx.strokeStyle = 'rgba(74,240,255,0.8)'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(lerp(sx, cx - f * 40 * s, ap), lerp(sy, ly - 60 * s, ap)); ctx.stroke(); ctx.restore();
      iFig('COLBY', lerp(sx, cx - f * 46 * s, ap), lerp(sy, ly - 60 * s, ap) + 60 * s, s, f, q < 0.5 ? r10FlyPose('COLBY', T) : iMovePose('COLBY', ['jab', 'fair', 'nair', 'bair', 'jab2', 'upGround'][j % 6], 'strike'), { still: true, noScythe: true });
      iFig('LANCE', cx, ly, s, -f, IP.hurt, { still: true, ...L.o, rot: (j % 2 ? 1 : -1) * (0.4 + q) });
      if (q > 0.45) { const hk = (q - 0.45) / 0.55; i2Hit(cx - f * 10 * s, ly - 66 * s, 44 * s, '#4af0ff', hk * 1.4); iRing(cx, ly - 66 * s, 20 + hk * 160, 8 * (1 - hk), '#bff8ff', 1 - hk); }
    } else {   // THE LAST PUNCH: straight down the middle - he's blasted flat across the valley
      const k = (u - fin) / (1 - fin), top = base - n * 26; iFig('COLBY', cx - 60 * s, top, s, 1, iMovePose('COLBY', 'jab', 'strike'), { still: true, noScythe: true });
      const lx = lerp(cx, W + 200, iEase.out(k)), lyy = lerp(top, base, iEase.in(k));
      ctx.save(); ctx.strokeStyle = 'rgba(191,248,255,0.8)'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(cx, top - 66 * s); ctx.lineTo(lx, lyy - 30 * s); ctx.stroke(); ctx.restore();
      iFig('LANCE', lx, lyy, s, -1, IP.hurt, { still: true, ...L.o, rot: 1.4 }); i2Burst(cx, top - 66 * s, ['#ffffff', '#4af0ff', '#bff8ff'], T, Math.min(1, k * 1.5), 0.45); if (k < 0.08) iFlash('#bff8ff', 0.35);
    }
  },
  cloneRush: (t, u, T, p) => {   // COLBALIAS'S ULT - SHADOW CLONE RUSH (as in the game): the hand sign, his clones POOF in behind him, and they come at Lance one
    // at a time - running, leaping, poofing in behind, sliding, dropping out of the sky, two at once - every one gets its combo in, until Lance ONE-TAPS it and
    // it bursts into smoke. Faster and faster. When the last one's gone, Colbalias is BEHIND him: a dash punch to the back of the head, PURELY HORIZONTAL.
    r10Arena(T); const s = 2.4, g = 104 * s, gy = H * 0.92, LX = W * 0.62, CX = W * 0.2, Lw = r10Who('LT'), Cw = r10Who('CB'), CL = { tint: '#2a0a12', alpha: 0.88, noScythe: true }, P0 = 0.12, P1 = 0.86;
    const SEQ = R10_RUSH, n = SEQ.length, wts = SEQ.map((_, i) => lerp(0.86, 0.48, i / (n - 1))), wsum = wts.reduce((a, b) => a + b, 0);
    ctx.save(); const sh0 = p.__shk || 0; if (sh0) ctx.translate((ih(Math.floor(T * 30), 81) - 0.5) * sh0 * 2, (ih(Math.floor(T * 30), 82) - 0.5) * sh0 * 2);
    const puff = (x, yy, a, sz = 1) => { if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#3a1a22' : '#1a0a10'; ctx.beginPath(); ctx.arc(x + (ih(i, 8801) - 0.5) * 70 * s / 2 * sz, yy - (20 + ih(i, 8802) * 100) * s / 2 * sz, (16 + ih(i, 8803) * 18) * s / 2 * sz * (1.7 - a), 0, Math.PI * 2); ctx.fill(); } ctx.restore(); };
    let shk = 0, ei = -1, q = 0;
    if (u >= P0 && u < P1) { let acc = (u - P0) / (P1 - P0) * wsum; for (ei = 0; ei < n - 1 && acc > wts[ei]; ei++) acc -= wts[ei]; q = clamp(acc / wts[ei], 0, 1); }
    const left = u < P0 ? Math.floor(u / P0 * (n + 4)) : u >= P1 ? 0 : n - ei;   // (the clones still waiting in the ranks behind him)
    for (let m = Math.min(left, n) - 1; m >= 0; m--) { const cx = CX - (m + 1) * 36 * s * 0.8, cy = gy - (m % 2) * 18; iFig('COLBALIAS', cx, cy, s * 0.92, 1, m % 3 ? IP.ready : handSign, { still: true, ...CL, alpha: 0.75 });
      if (u < P0 && m === Math.min(left, n) - 1) puff(cx, cy, 1 - ((u / P0 * (n + 4)) % 1)); }
    // HIM
    if (u < P1) { const pz = u < P0 + 0.04 ? handSign : IP.ready; iAura(CX, gy, s, Cw.aura, T, 0.5, { sparks: 4 }); iFig(Cw.ch, CX, gy, s, 1, pz, { still: true, ...Cw.o, noScythe: true }); }
    if (u < P0 + 0.02) { const a = Math.min(1, u / 0.03) * (1 - clamp((u - P0) / 0.02, 0, 1)); ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.font = `bold 54px ${R10F}`; ctx.lineWidth = 10; ctx.strokeStyle = '#000'; ctx.fillStyle = '#ff2a3a'; ctx.strokeText('SHADOW CLONE RUSH', W / 2, H * 0.2); ctx.fillText('SHADOW CLONE RUSH', W / 2, H * 0.2); ctx.restore(); }
    if (u >= P1) {   // THE FINISH: the instant transmission behind him - and the dash punch to the back of his head
      const k = (u - P1) / (1 - P1), bx = LX + g * 0.75, hit = 0.32;
      if (k < 0.18) { const fl = k / 0.18; iFig(Cw.ch, CX, gy, s, 1, IP.ready, { still: true, ...Cw.o, noScythe: true, alpha: 1 - fl }); ctx.save(); ctx.globalAlpha = 1 - fl; ctx.strokeStyle = '#ff6a7a'; ctx.lineWidth = 3; for (let j = 0; j < 6; j++) { const yy = gy - (20 + j * 22) * s; ctx.beginPath(); ctx.moveTo(CX - 40, yy); ctx.lineTo(CX + 40, yy); ctx.stroke(); } ctx.restore(); }
      if (k >= 0.12) { const ap = clamp((k - 0.12) / 0.08, 0, 1); iAura(bx, gy, s, Cw.aura, T, 0.7 * ap, { sparks: 6 }); iFig(Cw.ch, bx - (k > 0.22 ? g * 0.25 * clamp((k - 0.22) / 0.1, 0, 1) : 0), gy, s, -1, k < 0.22 ? IP.ready : iMovePose('COLBALIAS', 'jab', 'strike'), { still: true, ...Cw.o, noScythe: true, alpha: ap }); }
      if (k < hit) { iAura(LX, gy, s, Lw.aura, T, 0.45, { sparks: 4 }); iFig(Lw.ch, LX, gy, s, -1, LV.guard, { still: true, ...Lw.o }); }
      else { const fk = (k - hit) / (1 - hit), lx = lerp(LX, -250, iEase.out(fk));
        ctx.save(); ctx.lineCap = 'round'; for (let j = 0; j < 4; j++) { ctx.strokeStyle = j % 2 ? 'rgba(255,90,110,0.8)' : 'rgba(255,255,255,0.8)'; ctx.lineWidth = 14 - j * 3; const yy = gy - (40 + j * 26) * s; ctx.beginPath(); ctx.moveTo(LX + 20, yy); ctx.lineTo(lx + 40, yy); ctx.stroke(); } ctx.restore();
        iFig(Lw.ch, lx, gy, s, 1, LV.hurtA, { still: true, ...Lw.o, rot: -0.5 - fk * 0.4 });
        if (fk < 0.4) { const hk = fk / 0.4; i2Hit(LX + g * 0.2, gy - 120 * s, 70 * s, '#ff2a3a', hk * 1.4); iRing(LX + g * 0.2, gy - 120 * s, 30 + hk * 300, 14 * (1 - hk), '#ffffff', 1 - hk); i2Burst(LX + g * 0.2, gy - 120 * s, ['#ffffff', '#ff2a3a', '#ffd0d0'], T, hk, 0.5); if (hk < 0.25) { shk = 30 * (1 - hk * 4); iFlash('#ffffff', 0.4 * (1 - hk * 4)); } } }
    } else if (ei < 0) { iAura(LX, gy, s, Lw.aura, T, 0.45, { sparks: 4 }); iFig(Lw.ch, LX, gy, s, -1, LV.guard, { still: true, ...Lw.o }); }
    else {   // ONE EXCHANGE
      const E = SEQ[ei], side = E.side, f = -side, sx = LX + side * g * 0.8, nh = E.hits.length, CTR = R10_CTR[E.ctr], A0 = 0.28, H1 = 0.64, C0 = 0.7;
      const clonesHere = E.pair ? [[side, 0], [-side, 1]] : [[side, 0]], hj = q < A0 ? -1 : Math.min(nh - 1, Math.floor((q - A0) / (H1 - A0) * nh)), hq = q < A0 ? 0 : ((q - A0) / (H1 - A0) * nh) % 1;
      for (const [sd, ix] of clonesHere) {
        const tx = LX + sd * g * 0.8, cf = -sd, start = E.app === 'vault' ? [LX - W * 0.45, gy] : [LX + sd * W * 0.5, gy];
        if (q < A0) {   // the APPROACH
          const a = iEase.out(q / A0); let x = lerp(start[0], tx, a), y = gy, pz = LP.run(T * 22), rot = 0, al = 0.88;
          if (E.app === 'leap') { y = gy - Math.sin(a * Math.PI) * H * 0.3; pz = LP.flyKick; }
          else if (E.app === 'slide') pz = LP.slide;
          else if (E.app === 'drop') { x = tx; y = lerp(gy - H * 0.9, gy, iEase.in(q / A0)); pz = q < A0 * 0.6 ? LP.axeUp : LP.axe; }
          else if (E.app === 'meteor') { x = lerp(tx + sd * W * 0.3, tx, iEase.in(q / A0)); y = lerp(gy - H * 0.95, gy, iEase.in(q / A0)); pz = LP.tuck; rot = q / A0 * 8 * cf; }
          else if (E.app === 'dive') { x = lerp(tx + sd * W * 0.4, tx, iEase.in(q / A0)); y = lerp(gy - H * 0.7, gy, iEase.in(q / A0)); pz = LP.diveKick; }
          else if (E.app === 'vault') { x = lerp(start[0], tx, a); y = gy - Math.sin(a * Math.PI) * H * 0.45; pz = LP.tuck; rot = a * Math.PI * 2 * -cf; }
          else if (E.app === 'poof') { x = tx; pz = LP.guard; al = 0.88 * clamp(q / A0 * 2, 0, 1); puff(tx, gy, 1 - q / A0); }
          if (E.app !== 'poof') { ctx.save(); ctx.strokeStyle = 'rgba(120,10,30,0.5)'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(lerp(start[0], x, 0.6), lerp(E.app === 'drop' || E.app === 'meteor' || E.app === 'dive' ? gy - H * 0.8 : y, y, 0.6) - 70 * s); ctx.lineTo(x, y - 70 * s); ctx.stroke(); ctx.restore(); }
          iFig('COLBALIAS', x, y, s, cf, pz, { still: true, ...CL, alpha: al, rot });
        } else if (q < C0) {   // THE COMBO - he takes every one
          const lean = Math.sin(hq * Math.PI) * 8 * s, air = E.air ? Math.sin(((q - A0) / (H1 - A0)) * Math.PI) * 50 * s : 0;
          iFig('COLBALIAS', tx - sd * lean, gy - air, s, cf, LP[E.hits[Math.max(0, hj)]], { still: true, ...CL });
          if (ix === 0 && q < H1 && hq > 0.35) { const hk = (hq - 0.35) / 0.65; i2Hit(LX + sd * g * 0.32, gy - (70 + (hj % 3) * 18) * s - air, 40 * s, '#ff2a3a', hk * 1.5); if (hk < 0.2) shk = Math.max(shk, E.hits.length > 4 ? 8 : 14); }
        } else {   // ...and the COUNTER: one blow, and it's sent flying - and BURSTS into smoke
          const fk = clamp((q - C0 - 0.06) / (1 - C0 - 0.06), 0, 1), dir = CTR.fly, fx = tx + (dir[0] === 'over' ? -sd * g * 1.6 * Math.min(1, fk * 1.4) : sd * dir[0] * W * 0.5 * iEase.out(fk)), fy = gy + (dir[0] === 'over' ? -Math.sin(Math.min(1, fk * 1.4) * Math.PI) * g * 1.4 : dir[1] * H * 0.6 * iEase.out(fk));
          if (fk < 0.8) iFig('COLBALIAS', fx, fy, s, cf, dir[1] === 0 && dir[0] === 0 ? LP.flat : LP.hurt, { still: true, ...CL, alpha: 0.88 * (1 - clamp((fk - 0.6) / 0.2, 0, 1)), rot: dir[1] === 0 && dir[0] === 0 ? 0 : fk * 9 * -cf });
          if (fk > 0.55) puff(fx, fy, 1 - (fk - 0.55) / 0.45);
          if (ix === 0 && fk > 0 && fk < 0.35) { const hk = fk / 0.35; i2Hit(LX + sd * g * 0.4, gy - 90 * s, 60 * s, '#ffd24a', hk * 1.4); iRing(LX + sd * g * 0.4, gy - 90 * s, 20 + hk * 200, 10 * (1 - hk), '#ffffff', 1 - hk); if (hk < 0.25) { shk = Math.max(shk, 22); iFlash('#ffffff', 0.2); } }
        }
      }
      // LANCE: takes it, takes it... then answers
      const lp = q < A0 ? LV.guard : q < C0 ? (hj % 2 ? LV.hurtB : LV.hurtA) : q < C0 + 0.06 ? CTR.p[0] : CTR.p[1];
      iAura(LX, gy, s, Lw.aura, T, 0.45, { sparks: 4 }); iFig(Lw.ch, LX, gy, s, side, lp, { still: true, ...Lw.o });
    }
    ctx.restore(); p.__shk = shk;
  },
  fallCrash: (t, u, T, p) => {   // AFTER THE CLASH: back in their base forms, both of them DROP out of the smoke and slam into the valley floor... both still. Then only
    // ONE of them moves - hands down, up onto a knee - and the dark pours back over him as he rises: COLBALIAS. Lance doesn't get up.
    r10Arena(T); ctx.fillStyle = 'rgba(20,12,28,0.35)'; ctx.fillRect(-OX, 0, SW, H);
    const s = 2.3, gy = H * 0.9, top = [W / 2, H * 0.06], cl = 1 - clamp(u / 0.5, 0, 1);
    ctx.save(); for (let i = 0; i < 9; i++) { ctx.globalAlpha = 0.55 * (0.4 + cl * 0.6); ctx.fillStyle = i % 2 ? '#4a4450' : '#6a6470'; ctx.beginPath(); ctx.arc(W / 2 + (ih(i, 5101) - 0.5) * 520, H * 0.02 + ih(i, 5102) * 90 - u * 30, 70 + ih(i, 5103) * 90, 0, Math.PI * 2); ctx.fill(); } ctx.restore();   // (the smoke of the clash, above)
    const who = [['LANCE', W * 0.3, 0.38, -1], ['COLBY', W * 0.68, 0.42, 1]];
    for (const [ch, lx, land, sd] of who) {
      const fq = clamp(u / land, 0, 1), fx = lerp(top[0] + sd * 30, lx, fq), fy = lerp(top[1], gy, iEase.in(fq));
      if (fq < 1) {   // FALLING - tumbling, trailing smoke
        ctx.save(); ctx.strokeStyle = 'rgba(80,74,90,0.6)'; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(lerp(top[0], fx, 0.4), lerp(top[1], fy, 0.4) - 60 * s); ctx.lineTo(fx, fy - 60 * s); ctx.stroke(); ctx.restore();
        iFig(ch, fx, fy, s, -sd, IP.hurt, { still: true, rot: sd * fq * 7 }); continue; }
      const iq = clamp((u - land) / 0.12, 0, 1);   // THE IMPACT
      ctx.fillStyle = 'rgba(30,22,16,0.85)'; ctx.beginPath(); ctx.ellipse(lx, gy + 4, 150, 24, 0, 0, Math.PI * 2); ctx.fill();
      if (iq < 1) { iRing(lx, gy - 10, 30 + iq * 320, 14 * (1 - iq), '#e8e0d0', 1 - iq); i2Burst(lx, gy - 20, ['#ffffff', '#a89a88', '#6a5e50'], T, iq, 0.9);
        ctx.save(); ctx.fillStyle = 'rgba(60,48,36,0.9)'; for (let i = 0; i < 10; i++) { const an = -Math.PI * (0.1 + 0.8 * ih(i, 5110 + sd)), d = iq * (90 + 200 * ih(i, 5112)); ctx.fillRect(lx + Math.cos(an) * d, gy - 10 + Math.sin(an) * d + iq * iq * 160, 8 + ih(i, 5113) * 12, 8 + ih(i, 5114) * 12); } ctx.restore(); if (iq < 0.15) iFlash('#ffffff', 0.25); }
      if (ch === 'LANCE') { iFig('LANCE', lx, gy - 4, s, 1, IP.hurt, { still: true, rot: -1.5 }); continue; }   // (and he stays there)
      // COLBY: still... then the get-up - and it's COLBALIAS who finishes it
      const gk = clamp((u - 0.62) / 0.36, 0, 1); let lieR = 1.5, pz = IP.hurt, hop = 0;
      if (gk > 0) { if (gk < 0.2) pz = lerpPose(IP.hurt, IP.kneel, gk / 0.2 * 0.3);
        else if (gk < 0.55) { const q = iEase.out((gk - 0.2) / 0.35); lieR = 1.5 * (1 - q); pz = lerpPose(IP.hurt, IP.kneel, 0.3 + 0.7 * q); }
        else { const q = r10Smooth((gk - 0.55) / 0.45); lieR = 0; pz = lerpPose(IP.kneel, iIdle('COLBALIAS'), q); hop = Math.sin(q * Math.PI) * 14; } }
      const dk = clamp((gk - 0.45) / 0.4, 0, 1);   // (the dark, taking him back)
      ctx.save(); ctx.translate(lx, gy); ctx.rotate(lieR); ctx.translate(-lx, -gy);
      if (dk > 0) iGlow(lx, gy - 70 * s - hop, 80 + 160 * dk, '#ff1a2a', 0.5 * dk);
      iFig('COLBY', lx, gy - 4 - hop, s, -1, pz, { still: true, alpha: 1 - dk, noScythe: true });
      if (dk > 0) { iFig('COLBALIAS', lx, gy - 4 - hop, s, -1, pz, { still: true, alpha: dk }); const hd = iHead('COLBALIAS', lx, gy - 4 - hop, s, -1, pz); iEyes(hd, -1, '#ff2020', dk, 1.2); }
      ctx.restore();
      if (gk > 0.3 && dk < 1) { ctx.save(); ctx.lineCap = 'round'; for (let i = 0; i < 6; i++) { const r = clamp(gk * 1.6 - i * 0.08, 0, 1); ctx.strokeStyle = i % 2 ? 'rgba(20,0,6,0.8)' : 'rgba(150,10,30,0.75)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(lx + (i - 3) * 14, gy); ctx.quadraticCurveTo(lx + (i - 3) * 30 + Math.sin(T * 6 + i) * 20, gy - 60 * r * s, lx + (i - 3) * 6, gy - 130 * r * s); ctx.stroke(); } ctx.restore(); }
      if (dk >= 1 && gk < 0.98) { const q = clamp((gk - 0.85) / 0.13, 0, 1); iRing(lx, gy - 70 * s, 30 + q * 400, 12 * (1 - q), '#ff2a3a', 1 - q); }
    }
    iVignette(0.5, '0,0,0');
  },
  ultTurn: (t, u, T, p) => {   // LANCE'S ULT - "IT'S MY TURN", ALL OF IT (as in the game, sped up): the mach-speed dash punch... back turned, "OK then... guess it's my
    // turn." - a FLURRY - he vanishes - a flying kick from the LEFT - one from the RIGHT pops him up - he's ON him: grabs a leg, swings him round 360 and HURLS him into
    // the ground - shoots up above him and RAINS ki blasts down onto him - and one GIANT ki ball to finish it
    r10Arena(T); const L0 = 3.9, k = t * L0 / (p.t1 - p.t0), s = 2.1, gy = H * 0.9, CX = W * 0.4, lx2 = W * 0.72, A = r10Who('LT'), B = r10Who('C'), g = 104 * s, KY = '#ffd23f';
    ctx.save(); const sh0 = p.__shk || 0; if (sh0) ctx.translate((ih(Math.floor(T * 30), 81) - 0.5) * sh0 * 2, (ih(Math.floor(T * 30), 82) - 0.5) * sh0 * 2); let shk = 0;
    const LF = (x, y, f, pz, o = {}) => { iAura(x, y, s, A.aura, T, 0.55, { sparks: 5 }); iFig(A.ch, x, y, s, f, pz, { still: true, ...A.o, ...o }); };
    const CF = (x, y, f, pz, o = {}) => iFig(B.ch, x, y, s, f, pz, { still: true, ...B.o, ...o });
    const vl = (x, y, a) => { if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = '#fff2b0'; ctx.lineWidth = 3; for (let m = 0; m < 6; m++) { const yy = y - (20 + m * 22) * s; ctx.beginPath(); ctx.moveTo(x - 40, yy); ctx.lineTo(x + 40, yy); ctx.stroke(); } ctx.restore(); };
    const hit = (x, y, q, big) => { if (q <= 0 || q >= 1) return; i2Hit(x, y, (big ? 70 : 44) * s, '#ffd24a', q * 1.4); iRing(x, y, 20 + q * (big ? 300 : 150), (big ? 14 : 8) * (1 - q), '#ffffff', 1 - q); if (big) i2Burst(x, y, ['#ffffff', '#ffd24a', '#ffe8a0'], T, q, 0.6); if (q < 0.25) shk = Math.max(shk, big ? 26 : 12); };
    const popY = gy - g * 1.5, SC = [CX, popY];
    if (k < 0.25) {   // 1. THE DASH PUNCH
      const q = k / 0.25, x = lerp(-200, lx2, iEase.in(q));
      ctx.save(); ctx.strokeStyle = 'rgba(255,230,140,0.9)'; ctx.lineCap = 'round'; for (let m = 0; m < 4; m++) { ctx.lineWidth = 16 - m * 3; ctx.beginPath(); ctx.moveTo(-OX, gy - (40 + m * 26) * s); ctx.lineTo(x, gy - (40 + m * 26) * s); ctx.stroke(); } ctx.restore();
      CF(CX, gy, -1, IP.ready); LF(x, gy, 1, r10FlyPose('LANCE', T)); if (q > 0.6) { iFlash('#ffffff', 0.6 * (1 - (q - 0.6) / 0.4)); hit(CX, gy - 70 * s, (q - 0.6) * 2.5, true); }
    } else if (k < 1.0) {   // 2. "OK THEN... GUESS IT'S MY TURN."
      const q = (k - 0.25) / 0.75; i2Reel(B.ch, CX, gy, s, -1, Math.min(0.25, q * 0.5), { glow: B.o.glow }); LF(lx2, gy, 1, IP.stand);
      const words = q < 0.4 ? 'OK THEN...' : "OK THEN... GUESS IT'S MY TURN."; ctx.save(); ctx.textAlign = 'left'; ctx.font = `bold 34px ${R10F}`; ctx.lineWidth = 7; ctx.strokeStyle = '#000'; ctx.fillStyle = '#ffd84a'; ctx.strokeText(words, W * 0.5, gy - 250 * s); ctx.fillText(words, W * 0.5, gy - 250 * s); ctx.restore();
    } else if (k < 1.45) {   // 3. THE FLURRY
      const q = k - 1.0, sub = 0.064, j = Math.floor(q / sub), mvs = ['jab', 'jab2', 'jab3', 'jab4', 'kick1', 'jab2', 'highKick'], lx = CX + g * 0.78;
      vl(lx, gy, 1 - q / 0.08); for (let m = 1; m <= 2; m++) iFig(A.ch, lx + m * 10 * s, gy, s, -1, iMovePose('LANCE', mvs[(j + m) % mvs.length], 'strike'), { still: true, ...A.o, alpha: 0.2, glow: undefined });
      const c = i2Combo(A.ch, lx, gy, s, -1, [mvs[j % mvs.length]], q - j * sub, sub, { lunge: 10, reach: 70, fig: A.o, ghost: false }); i2Reel(B.ch, CX, gy, s, 1, Math.min(0.3, Math.max(0, c.hk)), { glow: B.o.glow }); hit(c.hx, c.hy, c.hk, false);
    } else if (k < 1.7) {   // 4. VANISH - a flying kick from the LEFT
      const q = (k - 1.45) / 0.25; vl(CX + g * 0.78, gy, 1 - q * 3); const lx = CX - g * 0.8;
      LF(lx, gy - 30 * s, 1, iMovePose('LANCE', 'fair', q < 0.35 ? 'wind' : 'strike'), { alpha: clamp(q * 5, 0, 1) }); i2Reel(B.ch, CX + Math.max(0, q - 0.35) * 40 * s, gy, s, -1, q < 0.35 ? 0.1 : q, { glow: B.o.glow }); hit(CX - 20 * s, gy - 90 * s, (q - 0.35) * 2, true);
    } else if (k < 1.95) {   // 5. ...one from the RIGHT - it POPS him up
      const q = (k - 1.7) / 0.25, cx2 = CX + 26 * s, up = iEase.out(clamp((q - 0.35) / 0.65, 0, 1)); vl(CX - g * 0.8, gy - 30 * s, 1 - q * 3);
      LF(cx2 + g * 0.8, gy, -1, iMovePose('LANCE', 'upGround', q < 0.35 ? 'wind' : 'strike'), { alpha: clamp(q * 5, 0, 1) }); CF(lerp(cx2, CX, up), lerp(gy, popY, up), 1, IP.hurt, { rot: up * 2.5 }); hit(cx2 + 20 * s, gy - 110 * s, (q - 0.35) * 2, true);
    } else if (k < 2.5) {   // 6. ON HIM - grabs a leg, swings him round 360... and HURLS him into the ground
      const q = (k - 1.95) / 0.55, sw = clamp(q / 0.65, 0, 1), an = iEase.in(sw) * Math.PI * 2, r = g * 0.7;
      if (q < 0.12) vl(SC[0] + g * 0.4, SC[1], 1);
      if (sw < 1) { LF(SC[0], SC[1], Math.cos(an) > 0 ? 1 : -1, IP.punch); CF(SC[0] + Math.cos(an) * r, SC[1] + 30 * s - Math.sin(an) * r * 0.45, 1, IP.hurt, { rot: an + 1.57 });
        ctx.save(); ctx.globalAlpha = 0.6; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 7; ctx.beginPath(); ctx.ellipse(SC[0], SC[1] - 40 * s, r, r * 0.45, 0, -an, -an + 2.4, true); ctx.stroke(); ctx.restore(); }
      else { const hq = (q - 0.65) / 0.35, tx = W * 0.56, dx = lerp(SC[0] + r, tx, iEase.in(hq)), dy = lerp(SC[1], gy, iEase.in(hq)); LF(SC[0], SC[1], 1, iMovePose('LANCE', 'jab', 'strike'));
        ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(SC[0] + r, SC[1] - 40 * s); ctx.lineTo(dx, dy - 40 * s); ctx.stroke(); ctx.restore(); CF(dx, dy, 1, IP.hurt, { rot: 2.4 + hq * 3 }); }
    } else {   // 7. - 9. he SHOOTS UP over him... RAINS ki blasts down... and the GIANT ball
      const gx2 = W * 0.56, q7 = clamp((k - 2.5) / 0.15, 0, 1), lx = lerp(SC[0], gx2 - 40, iEase.out(q7)), ly = lerp(SC[1], H * 0.24, iEase.out(q7)), hd = [lx + 30 * s, ly - 40 * s];
      const iq = clamp((k - 2.5) / 0.14, 0, 1);   // (the crash into the ground)
      ctx.fillStyle = 'rgba(30,22,16,0.85)'; ctx.beginPath(); ctx.ellipse(gx2, gy + 4, 150, 24, 0, 0, Math.PI * 2); ctx.fill();
      if (iq < 1) { iRing(gx2, gy - 10, 30 + iq * 380, 16 * (1 - iq), '#e8e0d0', 1 - iq); i2Burst(gx2, gy - 20, ['#ffffff', '#a89a88', '#6a5e50'], T, iq, 0.9); if (iq < 0.2) shk = Math.max(shk, 30); }
      CF(gx2, gy - 4, 1, IP.hurt, { rot: -1.5 });
      ctx.save(); ctx.strokeStyle = 'rgba(255,230,140,0.8)'; ctx.lineWidth = 9; if (q7 < 1) { ctx.beginPath(); ctx.moveTo(SC[0], SC[1] - 60 * s); ctx.lineTo(lx, ly - 60 * s); ctx.stroke(); } ctx.restore();
      if (k < 3.2) {   // THE BARRAGE: a tight cone of small yellow blasts, straight down onto him
        LF(lx, ly, 1, IP.punch, { rot: 1.1 }); const b0 = 2.65;
        for (let m = 0; m < 26; m++) { const st = b0 + m * 0.02, bq = (k - st) / 0.11; if (bq < 0 || bq > 1.4) continue; const tx = gx2 + (ih(m, 6101) - 0.5) * 90, ty = gy - 30 - ih(m, 6102) * 50;
          if (bq <= 1) { const bx = lerp(hd[0], tx, bq), by = lerp(hd[1], ty, bq); iGlow(bx, by, 16, KY, 0.9); ctx.fillStyle = '#fffbe0'; ctx.beginPath(); ctx.arc(bx, by, 6, 0, Math.PI * 2); ctx.fill(); }
          else { const xq = (bq - 1) / 0.4; i2Hit(tx, ty, 30, KY, xq * 1.4); if (xq < 0.3) shk = Math.max(shk, 8); } }
      } else {   // THE GIANT KI BALL
        const q = (k - 3.2) / 0.7, ch = clamp(q / 0.25, 0, 1), fl = clamp((q - 0.25) / 0.25, 0, 1), boom = clamp((q - 0.5) / 0.5, 0, 1), R0 = 60;
        LF(lx, ly, 1, q < 0.25 ? IP.charge : IP.punch, { rot: q < 0.25 ? 0 : 1.1 });
        if (boom <= 0) { const bx = lerp(hd[0], gx2, iEase.in(fl)), by = lerp(hd[1] - (1 - fl) * 20, gy - 40, iEase.in(fl)), rr = R0 * (0.3 + 0.7 * ch); iGlow(bx, by, rr * 2, KY, 0.9); ctx.fillStyle = '#fff6c8'; ctx.beginPath(); ctx.arc(bx, by, rr, 0, Math.PI * 2); ctx.fill(); }
        else { iGlow(gx2, gy - 40, 140 + boom * 380, KY, 0.9 * (1 - boom * 0.6)); iRing(gx2, gy - 40, 40 + boom * 700, 22 * (1 - boom), '#ffffff', 1 - boom); i2Burst(gx2, gy - 40, ['#ffffff', KY, '#ffb02a'], T, boom, 1.4); if (boom < 0.2) { shk = Math.max(shk, 34); iFlash('#fff6c8', 0.6 * (1 - boom * 5)); } }
      }
    }
    ctx.restore(); p.__shk = shk;
  },
  guanyin: (t, u, T, p) => {   // COLBALIAS'S ULT - 100-TYPE GUANYIN BODHISATTVA (the game's own statue, all of it, a touch faster): his hands press together and the colossal
    // hundred-armed statue RISES behind him... its palms shoot out from every arm, faster and faster, battering Lance from every side... ZERO HAND: every arm folds in,
    // the mouth fills with light... and the BEAM
    r10Arena(T); ctx.fillStyle = 'rgba(30,10,10,0.3)'; ctx.fillRect(-OX, 0, SW, H);
    const L0 = STATUE.rise + STATUE.barrage + STATUE.zero + STATUE.beam, k = t * L0 / (p.t1 - p.t0), gy = H * 0.94, s = 1.7, CBX = W * 0.3, LX = W * 0.76, Lw = r10Who('LT'), Cw = r10Who('CB');
    const T1 = STATUE.rise, T2 = T1 + STATUE.barrage, T3 = T2 + STATUE.zero, T4 = T3 + STATUE.beam;
    ctx.save(); const sh0 = p.__shk || 0; if (sh0) ctx.translate((ih(Math.floor(T * 30), 81) - 0.5) * sh0 * 2, (ih(Math.floor(T * 30), 82) - 0.5) * sh0 * 2); let shk = k < T1 ? 6 + 8 * (k / T1) : 0;
    // the palms of the barrage: faster and faster, from every arm
    if (!p.__strikes) { const L = []; let tt = T1 + 0.05, m = 0; while (tt < T2 - 0.1) { L.push({ k: Math.floor(ih(m, 6201) * STATUE.arms), st: tt, dur: 0.13, ox: (ih(m, 6202) - 0.5) * 70, oy: -30 - ih(m, 6203) * 130 }); tt += lerp(0.2, 0.045, (tt - T1) / STATUE.barrage); m++; } p.__strikes = L; }
    const blast = k >= T3 ? clamp((k - T3) / STATUE.beam, 0, 1) : 0, lx = LX + (blast > 0.35 ? iEase.in((blast - 0.35) / 0.65) * 700 : 0);
    const S = { x: CBX - 60, y: gy, sc: 0.98, dir: 1, rise: iEase.out(clamp(k / T1, 0, 1)) }, tgt = { x: lx, y: gy };
    const strikes = p.__strikes.filter(q => k >= q.st && k < q.st + q.dur + 0.1).map(q => ({ ...q, t: k - q.st, hit: k - q.st >= q.dur, tg: tgt }));
    const U = { statue: S, t: Math.min(k, T4 - 0.001), strikes, target: tgt, extras: [] };
    drawGuanyin(U);
    if (k < T1) { ctx.save(); ctx.fillStyle = 'rgba(60,48,36,0.9)'; for (let i = 0; i < 14; i++) { const rx = S.x + (ih(i, 6211) - 0.5) * 420, ry = gy - (k / T1) * (40 + ih(i, 6212) * 260); ctx.fillRect(rx, ry, 10 + ih(i, 6213) * 14, 10 + ih(i, 6214) * 14); } ctx.restore(); }   // (rock lifting as it rises)
    iAura(CBX, gy, s, Cw.aura, T, 0.6, { sparks: 5 }); iFig(Cw.ch, CBX, gy, s, 1, handSign, { still: true, ...Cw.o, noScythe: true });   // (HIM - hands pressed together)
    // LANCE: braced... battered from every side... and BLOWN AWAY
    const recent = strikes.filter(q => q.hit), hk = recent.length ? 1 - Math.min(...recent.map(q => q.t - q.dur)) / 0.1 : 0;
    if (blast > 0.35) iFig(Lw.ch, lx, gy - (blast - 0.35) * 160, s, -1, IP.hurt, { still: true, ...Lw.o, rot: 0.6 + blast * 3 });
    else if (k >= T1 && k < T2) { iAura(lx, gy, s, Lw.aura, T, 0.4, { sparks: 4 }); iFig(Lw.ch, lx, gy, s, -1, Math.floor(k * 20) % 2 ? LV.hurtA : LV.hurtB, { still: true, ...Lw.o }); }
    else { iAura(lx, gy, s, Lw.aura, T, 0.5, { sparks: 4 }); iFig(Lw.ch, lx, gy, s, -1, LV.guard, { still: true, ...Lw.o }); }
    drawGuanyinFront(U);
    for (const q of recent) { const hx = lx + q.ox, hy = gy + q.oy, xq = (q.t - q.dur) / 0.1; i2Hit(hx, hy, 46, '#ffd24a', xq * 1.4); if (xq < 0.3) shk = Math.max(shk, 10); }
    if (k >= T2 && k < T3 + 0.2) { const a = Math.min(1, (k - T2) / 0.1) * (k > T3 ? 1 - (k - T3) / 0.2 : 1); ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.font = `bold 64px ${R10F}`; ctx.lineWidth = 11; ctx.strokeStyle = '#000'; ctx.fillStyle = '#ffd84a'; ctx.strokeText('ZERO HAND', W / 2, H * 0.18); ctx.fillText('ZERO HAND', W / 2, H * 0.18); ctx.restore(); }
    if (k < 0.9) { const a = Math.min(1, k / 0.15) * (1 - clamp((k - 0.7) / 0.2, 0, 1)); ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.font = `bold 40px ${R10F}`; ctx.lineWidth = 8; ctx.strokeStyle = '#000'; ctx.fillStyle = '#ff2a3a'; ctx.strokeText('100-TYPE GUANYIN BODHISATTVA', W / 2, H * 0.1); ctx.fillText('100-TYPE GUANYIN BODHISATTVA', W / 2, H * 0.1); ctx.restore(); }
    if (blast > 0 && blast < 0.15) { iFlash('#fff3c4', 0.5 * (1 - blast / 0.15)); } if (blast > 0 && blast < 0.6) shk = Math.max(shk, 22);
    ctx.restore(); p.__shk = shk;
  },
  standoff: (t, u, T, p) => {   // THE VALLEY, wide: the two of them on the statues' heads, across the falls
    r10Arena(T); for (const [k, side] of [[p.a || 'L', -1], [p.b || 'C', 1]]) { const hd = iHead(side < 0 ? 'LANCE' : 'COLBALIAS', W * (side < 0 ? R10A.xL : R10A.xR), H * R10A.base, R10A.ss, -side, IP.stand); r10Fig(k, hd.x, hd.y - hd.r * 1.05, 1.1, -side, null, T); }
  },
  charge: (t, u, T, p) => {   // THEY LAUNCH off the statues and fly at each other - and MEET over the falls at p.meet
    r10Arena(T); const A = r10Who(p.a || 'L'), B = r10Who(p.b || 'C'), meet = p.meet, go = p.go, q = clamp((T - go) / (meet - go), 0, 1), hit = T >= meet, w0 = hit ? Math.min(1, (T - meet) / 0.4) : 0;
    const mx = W / 2, my = H * 0.52, z = p.zoom || 1; ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-mx, -(z > 1 ? my + 60 - 70 * 1.3 : H / 2)); if (hit) { const sh = 16 * (1 - w0) * (ih(Math.floor(T * 30), 91) - 0.5); ctx.translate(sh, sh); }
    const s = 1.3, sp = r10Spots(), path = (a, b, f) => ({ x: lerp(a.x, b.x, f), y: lerp(a.y, b.y, f) - Math.sin(f * Math.PI) * H * 0.03 });
    const pa = path(sp[3], { x: mx - 34, y: my + 60 }, q), pb = path(sp[4], { x: mx + 34, y: my + 60 }, q);
    for (const [w, pt, f, st, cl] of [[A, pa, 1, sp[3], '#ffe08a'], [B, pb, -1, sp[4], '#ff8080']]) {
      if (q > 0 && !hit) { ctx.save(); ctx.strokeStyle = cl; ctx.lineCap = 'round'; for (let j = 0; j < 3; j++) { ctx.globalAlpha = 0.6 - j * 0.15; ctx.lineWidth = 8 - j * 2; ctx.beginPath(); for (let i = 0; i <= 12; i++) { const pp = path(st, { x: mx - f * 34, y: my + 60 }, Math.max(0, q - 0.35 + i * 0.35 / 12)); i ? ctx.lineTo(pp.x, pp.y - (40 + j * 30) * s) : ctx.moveTo(pp.x, pp.y - (40 + j * 30) * s); } ctx.stroke(); } ctx.restore(); }
      const pz = q <= 0 ? IP.ready : hit ? iMovePose(w.ch, 'jab', 'strike') : r10FlyPose(w.ch);
      if (w.aura) iAura(pt.x, pt.y, s, w.aura, T, 0.5, { sparks: 5 });
      iFig(w.ch, pt.x - (hit ? f * 10 * w0 : 0), pt.y, s, f, pz, { still: true, ...w.o, noScythe: w.ch === 'COLBY' ? undefined : true }); if (w.eyes) iEyes(iHead(w.ch, pt.x, pt.y, s, f, pz), f, w.eyes, 1, 0.9);
    }
    if (hit) { const cy = my + 60 - 60 * s; i2Burst(mx, cy, ['#ffffff', '#ffe08a', '#ff6a6a'], T, w0, 0.4 / z); iRing(mx, cy, 20 + w0 * 500 / z, 12 * (1 - w0) / z, '#ffffff', 1 - w0); iFlash('#ffffff', 0.4 * (1 - w0 * 6));
      ctx.save(); ctx.globalAlpha = 0.7 * (1 - w0); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(mx, H * 0.84, 100 + w0 * 600, 14 + w0 * 30, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }   // (the shockwave rips the river)
    ctx.restore();
  },
  combo: (t, u, T, p) => {   // A REAL EXCHANGE: fast beats (per s each) - pat says who swings on each one (A / B), block = beats that get guarded
    r10Bg(p.bg || 'rocks', T); const P = r10Who(p.a), Q = r10Who(p.b), s = p.s || 3.2, per = p.per || 0.2, pat = p.pat || 'ABAB', sd = p.seed || 0;
    const i = Math.floor(t / per), lt = t - i * per, who = pat[i % pat.length], A = who === 'A' ? P : Q, D = who === 'A' ? Q : P, f = who === 'A' ? 1 : -1;
    const blocked = (p.block || []).includes(i % pat.length), mvs = R10_MV[A.ch] || ['jab'], mv = mvs[(i * 2 + sd + (who === 'B' ? 1 : 0)) % mvs.length];
    const cx = W / 2 + Math.sin(i * 1.7 + sd) * 40, air = p.air ? H * 0.1 * Math.abs(Math.sin(i * 0.8 + sd)) : 0, y = H * (p.y || 0.9) - air;
    const hk0 = (lt / per - 0.4) / 0.45, shk = hk0 > 0 && hk0 < 0.25 ? (blocked ? 5 : 12) * (1 - hk0 / 0.25) : 0;
    ctx.save(); if (shk) ctx.translate((ih(i, 3401) - 0.5) * shk * 2, (ih(i, 3402) - 0.5) * shk * 2);
    iSpeedLines(cx, y - 70 * s, 26, '#ffffff', 0.16 + (shk ? 0.15 : 0), 300, T, 2111 + i);
    if (air) { ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(cx, H * (p.y || 0.9), 260, 26, 0, 0, Math.PI * 2); ctx.fill(); }
    const ax = cx - f * 54 * s; if (A.aura) iAura(ax, y, s, A.aura, T, 0.45, { sparks: 5 }); if (D.aura) iAura(ax + f * 92 * s, y, s, D.aura, T, 0.35, { sparks: 3 });
    const c = i2Combo(A.ch, ax, y, s, f, [mv], lt, per, { lunge: 18, reach: 70, fig: { ...A.o, noScythe: A.ch === 'COLBY' ? false : undefined } });
    if (blocked) { const kb = iEase.out(clamp(c.hk * 3, 0, 1)); iFig(D.ch, c.X + f * (92 * s + kb * 14 * s), y, s, -f, iLerpPose(IP.ready, pose({ lean: -0.15, armA: [0.9, -1.4], armB: [0.7, -1.6], legA: [0.6, 0.4], legB: [-0.5, 0.3] }), clamp(c.hk * 4, 0, 1)), { still: true, ...D.o });
      if (c.hk > 0) { i2Hit(c.hx, c.hy, 22 * s, '#bfe4ff', c.hk * 1.8); iRing(c.hx, c.hy, 20 * s * (1 + c.hk * 2), 6, '#ffffff', Math.max(0, 1 - c.hk * 1.5)); } }
    else { i2Reel(D.ch, c.X + f * 92 * s, y, s, -f, c.hk, { slide: Math.max(0, c.hk) * 18 * s, glow: D.o.glow, lift: air ? Math.max(0, c.hk) * 20 * s : 0 });
      if (c.hk > 0) i2Hit(c.hx, c.hy, 36 * s, A.aura || (A.ch === 'COLBALIAS' ? '#ff2a3a' : '#ffffff'), c.hk * 1.4); if (c.hk > 0 && c.hk < 0.12) iFlash('#ffffff', 0.18); }
    if (p.splash) { ctx.fillStyle = 'rgba(230,250,255,0.7)'; for (let k = 0; k < 8; k++) { const ph = ((t * 3 + k / 8) % 1); ctx.beginPath(); ctx.arc(cx + (ih(k, 2101) - 0.5) * 400, H * (p.y || 0.9) - ph * 120, 6 * (1 - ph) + 2, 0, Math.PI * 2); ctx.fill(); } }
    ctx.restore();
  },
  beat: (t, u, T, p) => {   // ONE HIT: a lands on b
    r10Bg(p.bg || 'rocks', T); const A = r10Who(p.a), B = r10Who(p.b), s = p.s || 3.4, f = p.side || 1, y = H * (p.y || 0.92), x = W / 2 - f * 110;
    if (A.aura) iAura(x, y, s, A.aura, T, 0.6, { sparks: 6 });
    const c = i2Combo(A.ch, x, y, s, f, [p.mv || r10Mv(A.ch, Math.floor(T * 3))], t, Math.max(0.2, p.per || (p.t1 - p.t0)), { lunge: 24, reach: 70, fig: A.o });
    i2Reel(B.ch, c.X + f * 92 * s, y, s, -f, c.hk, { slide: Math.max(0, c.hk) * 40 * s, glow: B.o.glow });
    if (c.hk > 0) i2Hit(c.hx, c.hy, 40 * s, p.col || (A.aura || '#ffffff'), c.hk * 1.4);
  },
  duel: (t, u, T, p) => {   // trading blows, back and forth
    r10Bg(p.bg || 'water', T); const per = p.per || 0.32, i = Math.floor(t / per), first = i % 2 ? p.b : p.a, second = i % 2 ? p.a : p.b, f = i % 2 ? -1 : 1, A = r10Who(first), B = r10Who(second), s = p.s || 3.2, y = H * (p.y || 0.92), x = W / 2 - f * 100;
    if (A.aura) iAura(x, y, s, A.aura, T, 0.5, { sparks: 4 }); if (B.aura) iAura(x + f * 200, y, s, B.aura, T, 0.5, { sparks: 4 });
    const c = i2Combo(A.ch, x, y, s, f, [r10Mv(A.ch, i)], t - i * per, per, { lunge: 20, reach: 70, fig: A.o });
    i2Reel(B.ch, c.X + f * 92 * s, y, s, -f, c.hk, { slide: Math.max(0, c.hk) * 30 * s, glow: B.o.glow });
    if (c.hk > 0) i2Hit(c.hx, c.hy, 34 * s, A.aura || '#ffffff', c.hk * 1.4);
    if (p.splash) { ctx.fillStyle = 'rgba(230,250,255,0.7)'; for (let k = 0; k < 8; k++) { const ph = ((t * 3 + k / 8) % 1); ctx.beginPath(); ctx.arc(W / 2 + (ih(k, 2101) - 0.5) * 400, y - ph * 120, 6 * (1 - ph) + 2, 0, Math.PI * 2); ctx.fill(); } }
  },
  run: (t, u, T, p) => {   // a DASH - across the water, kicking up spray
    r10Bg(p.bg || 'water', T); iSpeedLines(W / 2, H * 0.5, 30, '#ffffff', 0.25, 360, T, 2111); const w = r10Who(p.who), s = p.s || 3.2, f = p.face || 1, x = W / 2 + f * lerp(-260, 260, u), y = H * (p.y || 0.9);
    if (w.aura) iAura(x, y, s, w.aura, T, 0.6, { sparks: 6 });
    for (let g = 1; g <= 3; g++) iFig(w.ch, x - f * g * 30, y, s, f, r10RunPose(t * 3.2 - g * 0.08), { still: true, ...w.o, alpha: 0.2 / g });
    iFig(w.ch, x, y, s, f, r10RunPose(t * 3.2), { still: true, ...w.o });
    ctx.fillStyle = 'rgba(230,250,255,0.75)'; for (let k = 0; k < 10; k++) { const ph = ((T * 4 + k / 10) % 1); ctx.beginPath(); ctx.arc(x - f * (ph * 160), y - ph * 60 * Math.sin(k), 8 * (1 - ph) + 2, 0, Math.PI * 2); ctx.fill(); }
  },
  clash: (t, u, T, p) => {   // they FLY at each other and meet in the middle
    r10Bg(p.bg || 'sky', T); const A = r10Who(p.a), B = r10Who(p.b), s = p.s || 3, k = iEase.in(clamp(u / 0.6, 0, 1)), y = H * (p.y || 0.7);
    if (A.aura) iAura(lerp(W / 2 - 380, W / 2 - 70, k), y, s, A.aura, T, 0.5); if (B.aura) iAura(lerp(W / 2 + 380, W / 2 + 70, k), y, s, B.aura, T, 0.5);
    const hit = u > 0.55;   // RUNNING at each other - and only on contact, the punch
    iFig(A.ch, lerp(W / 2 - 380, W / 2 - 70, k), y, s, 1, hit ? iMovePose(A.ch, 'jab', 'strike') : r10RunPose(t * 3.2), { still: true, ...A.o, noScythe: true });
    iFig(B.ch, lerp(W / 2 + 380, W / 2 + 70, k), y, s, -1, hit ? iMovePose(B.ch, 'jab', 'strike') : r10RunPose(t * 3.2 + 0.5), { still: true, ...B.o, noScythe: true });
    if (u > 0.6) { i2Hit(W / 2, y - 70 * s, 70 * s, p.col || '#ffffff', (u - 0.6) / 0.4); iFlash('#ffffff', (0.75 - u) * 3); }
  },
  orb: (t, u, T, p) => {   // a HAND, close - the energy forming in it (ball: 'blue' Lance's ki / 'dark' Colbalias's lightning / none)
    r10Bg(p.bg || 'grey', T); const w = r10Who(p.who), f = p.face || 1, pz = iMovePose(w.ch, 'jab', 'strike'), s = Math.min(6.5, (p.s || 11) * 0.5), h0 = iHand(w.ch, 0, 0, s, f, pz), hx = W / 2 + 70 * f, hy = H * 0.5, x = hx - h0.x, y = hy - h0.y;
    if (w.aura) iAura(x, y, s, w.aura, T, 0.4);
    iFig(w.ch, x, y, s, f, pz, { still: true, ...w.o, noScythe: true });
    const g = clamp(u * 1.6, 0, 1), r = 20 + 70 * g, bx = hx + f * r * 0.7, by = hy;
    r10Ball(bx, by, r, p.ball, T);
  },
  sphere: (t, u, T, p) => {   // THE CLASH - one giant sphere of both their powers
    r10Bg(p.bg || 'dark', T); const r = (p.r0 || 120) + (p.r1 ?? 260) * iEase.out(u);
    iGlow(W / 2, H / 2, r * 2, p.col || '#b85aff', 0.9); ctx.fillStyle = p.core || '#7a2ad8'; ctx.beginPath(); ctx.arc(W / 2, H / 2, r, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.strokeStyle = 'rgba(255,230,255,0.7)'; ctx.lineWidth = 3; for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.ellipse(W / 2, H / 2, r * 0.9, r * (0.2 + i * 0.1), T * 3 + i, 0, Math.PI * 2); ctx.stroke(); } ctx.restore();
    if (p.rays) iStreaks(0, 24, '#ffffff', 0.5, T, 2121, 900, 4);
  },
  valley: (t, u, T, p) => r10Valley(T, p),
  statues: (t, u, T, p) => {   // THE STANDOFF: the two of them on their statues' heads, across the falls, LOOKING AT EACH OTHER - nothing else (a slow push-in, both always in frame)
    const z = lerp(p.z0 || 1, p.z1 || 1.08, iEase.inOut ? iEase.inOut(u) : u), cy = H * 0.42;
    ctx.save(); ctx.translate(W / 2, cy); ctx.scale(z, z); ctx.translate(-W / 2, -cy); r10Valley(T, { on: [['LT', -1], ['CB', 1]] }); ctx.restore();
  },
  sky: (t, u, T, p) => r10Sky(T, p),
  water: (t, u, T, p) => { r10Water(T, p.tone, p); if (p.burst) i2Burst(W / 2, H * 0.6, ['#ffffff', '#bfefff', p.red ? '#ff4a2a' : '#6ac8e8'], T, u, 1.1); if (p.tiny) for (const [k, dx] of p.tiny) r10Fig(k, W / 2 + dx, H * 0.6, 1.1, dx < 0 ? 1 : -1, IP.ready, T); },
  rocks: (t, u, T, p) => { r10Rocks(T, p); if (p.dust) { ctx.fillStyle = 'rgba(200,190,160,0.5)'; for (let i = 0; i < 12; i++) { const ph = (T * 0.6 + ih(i, 2131)) % 1; ctx.beginPath(); ctx.arc(W / 2 + (ih(i, 2132) - 0.5) * 600, H * (0.8 - ph * 0.6), 40 + ph * 80, 0, Math.PI * 2); ctx.fill(); } }
    if (p.tiny) { const k = Math.floor(T * 6) % 2; r10Fig(p.tiny[0], W / 2 - 40 - k * 10, H * 0.62, 1.2, 1, iMovePose(r10Who(p.tiny[0]).ch, 'jab', k ? 'strike' : 'wind'), T); r10Fig(p.tiny[1], W / 2 + 40 + k * 10, H * 0.62, 1.2, -1, k ? IP.hurt : IP.ready, T); } },
  fire: (t, u, T, p) => { r10Fire(T); if (p.who) r10Fig(p.who, W / 2, H * 1.0, 3.6, p.face || 1, null, T, { tint: '#1a0404' }); },
  slash: (t, u, T, p) => { r10Bg(p.bg || 'white', T); ctx.save(); ctx.strokeStyle = p.col || '#1a2a3a'; ctx.lineCap = 'round'; for (let i = 0; i < 4; i++) { ctx.lineWidth = 30 - i * 6; ctx.globalAlpha = 1 - i * 0.2; ctx.beginPath(); ctx.moveTo(W / 2 - 380, H * (0.2 + i * 0.05)); ctx.quadraticCurveTo(W / 2, H * 0.5, W / 2 + 380 * iEase.out(clamp(u * 2, 0, 1)), H * (0.8 - i * 0.05)); ctx.stroke(); } ctx.restore(); },
  grab: (t, u, T, p) => {   // one GRABS the other (the real figures, close - the game's own proportions)
    r10Bg(p.bg || 'warm', T); const k = iEase.out(clamp(u * 3, 0, 1)), s = 6, A = r10Who(p.a || 'L'), B = r10Who(p.b || 'C');
    const pz = iLerpPose(iMovePose(A.ch, 'jab', 'wind'), iMovePose(A.ch, 'jab', 'strike'), k), h0 = iHand(A.ch, 0, 0, s, -1, pz), hx = W / 2 - 20, hy = H * 0.46;
    iFig(B.ch, W / 2 - 150, H * 1.12, s, 1, iLerpPose(IP.ready, IP.hurt, k), { still: true, ...B.o, noScythe: true });
    iFig(A.ch, hx - h0.x, hy - h0.y + H * 0.05 * (1 - k), s, -1, pz, { still: true, ...A.o });
  },
  fist: (t, u, T, p) => {   // a FIST-BUMP - Colby and Lance, arms out, meeting in the middle (p.sketch = pencil only)
    r10Bg(p.bg || 'white', T); const k = iEase.out(clamp(u * 2.5, 0, 1)), s = 5.5, o = p.sketch ? { tint: '#b8b8c0', alpha: 0.7 } : {};
    for (const [ch, f] of [['COLBY', 1], ['LANCE', -1]]) { const pz = iLerpPose(iMovePose(ch, 'jab', 'wind'), iMovePose(ch, 'jab', 'strike'), k), h0 = iHand(ch, 0, 0, s, f, pz), hx = W / 2 - f * (14 + (1 - k) * 160);
      iFig(ch, hx - h0.x, H * 0.5 - h0.y, s, f, pz, { still: true, noScythe: true, ...o }); }
    if (k >= 1 && !p.sketch) iGlow(W / 2, H * 0.5, 70, '#ffffff', 0.5);
  },
  memory: (t, u, T, p) => {   // THE OLD DAYS - warm and soft, the two of them as KIDS
    r10Bg(p.bg || 'warm', T); const s = p.s || 2.4, y = H * (p.y || 0.95);
    if (p.kind === 'team') { r10Fig('L', W / 2 - 90, y, s, 1, IP.stand, T, { aura: false, eyes: false }); r10Fig('C', W / 2 + 90, y, s, -1, IP.stand, T, { bare: true, eyes: false }); }
    else if (p.kind === 'door') { ctx.fillStyle = '#0a0a10'; ctx.fillRect(W / 2 - 360, -OY, 720, H + OY * 2); ctx.fillStyle = '#c8b898'; ctx.fillRect(W / 2 - 110, H * 0.25, 220, H * 0.75); r10Fig('C', W / 2, y, s * 1.2, 1, IP.stand, T, { bare: true, eyes: false, tint: '#14141e' }); }
    else if (p.kind === 'alone') { ctx.strokeStyle = '#5a3a1a'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(W / 2 - 60, 0); ctx.lineTo(W / 2 - 60, H * 0.75); ctx.moveTo(W / 2 + 60, 0); ctx.lineTo(W / 2 + 60, H * 0.75); ctx.stroke(); ctx.fillStyle = '#5a3a1a'; ctx.fillRect(W / 2 - 80, H * 0.75, 160, 14); r10Fig('L', W / 2, H * 0.98, s, 1, { ...IP.stand, lean: 0.35 }, T, { aura: false, eyes: false }); }
    else if (p.kind === 'hug') { iGlow(W / 2, H * 0.5, 300, '#fff0c8', 0.6); r10Fig('L', W / 2 - 50, y, s * 1.4, 1, IP.salute || IP.stand, T, { aura: false, eyes: false }); r10Fig('C', W / 2 + 60, y, s * 1.4, -1, IP.stand, T, { bare: true, eyes: false }); }
    else if (p.kind === 'walk') { const a = 1 - clamp((t - (p.fade || 99)) / 1.2, 0, 1); iFlash('#ffffff', 0.35); r10Fig('C', W / 2 - 45, y, s, -1, iIdle('COLBY'), T, { bare: true, eyes: false, alpha: a }); r10Fig('L', W / 2 + 45, y, s, -1, iIdle('LANCE'), T, { aura: false, eyes: false, alpha: a }); }
    else if (p.kind === 'roof') { r10Sky(T); ctx.fillStyle = '#8a8a9a'; ctx.fillRect(W / 2 - 360, H * 0.78, 720, H); r10Fig('L', W / 2 - 50, H * 0.8, 1.8, 1, IP.stand, T, { aura: false, eyes: false }); r10Fig('C', W / 2 + 50, H * 0.8, 1.8, -1, IP.stand, T, { bare: true, eyes: false }); }
    else if (p.kind === 'room') { ctx.fillStyle = '#5a3a4a'; ctx.fillRect(W / 2 - 360, H * 0.8, 720, H); r10Fig('G', W / 2 - 80, H * 0.95, 3.6, 1, IP.stand, T, { eyes: false, tint: '#1a0a14' }); r10Fig('C', W / 2 + 120, H * 0.95, 2.0, -1, IP.stand, T, { bare: true, eyes: false }); }
    else if (p.kind === 'fight') { const k = Math.floor(T * 5) % 2; r10Fig('L', W / 2 - 60, y, s, 1, iMovePose('LANCE', 'jab', k ? 'strike' : 'wind'), T, { aura: false, eyes: false }); r10Fig('C', W / 2 + 60, y, s, -1, k ? IP.hurt : IP.ready, T, { bare: true, eyes: false }); }
    if (p.sepia !== false) { ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = p.wash || 'rgba(255,220,170,0.35)'; ctx.fillRect(-OX, -OY, SW, SH); ctx.restore(); }
  },
  night: (t, u, T, p) => { r10Night(T); if (p.who) r10Fig(p.who, W / 2 - 80 + (p.dx || 0), H * (p.y || 1.05), p.s || 4, 1, IP.stand, T, { tint: '#05050a' }); },
  wings: (t, u, T, p) => {   // COLBALIAS's dark power flaring off his back like jagged wings
    r10Bg(p.bg || 'grey', T); const s = p.s || 3.6, x = W / 2, y = H * (p.y || 0.98), hd = iHead('COLBALIAS', x, y, s, 1, IP.spread), k = iEase.out(clamp(u * 2, 0, 1)) * (p.k ?? 1);
    ctx.save(); ctx.fillStyle = '#1a0a1a'; ctx.strokeStyle = '#ff2a4a'; ctx.lineWidth = 3;
    for (const sg of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x, hd.y + hd.r * 2); for (let i = 0; i <= 5; i++) { const an = -0.3 - i * 0.22, L = (180 + i * 40) * k * s / 3.6; ctx.lineTo(x + sg * Math.cos(an) * L * 1.4, hd.y + hd.r * 2 + Math.sin(an) * L); ctx.lineTo(x + sg * Math.cos(an - 0.1) * L * 0.8, hd.y + hd.r * 2 + Math.sin(an - 0.1) * L * 0.6); } ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.restore(); r10Fig('CB', x, y, s, 1, IP.spread, T, { aura: false });
  },
  transform: (t, u, T, p) => {   // COLBY -> COLBALIAS: the marks spread... and the other one steps INTO him
    r10Bg(p.bg || 'grey', T); const k = (p.k0 ?? 0) + ((p.k1 ?? 1) - (p.k0 ?? 0)) * u, s = p.s || 9;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 8; i++) { const an = T * 3 + i * 0.785, r = 420 - 200 * k; ctx.strokeStyle = i % 2 ? '#ff2a3a' : '#5a0a1a'; ctx.globalAlpha = 0.3 + 0.4 * k; ctx.lineWidth = 6 + 8 * k; ctx.beginPath(); ctx.arc(W / 2, H * 0.5, r, an, an + 1); ctx.stroke(); } ctx.restore();
    if (k < 1) { const hd = r10Face('C', T, { s, hy: H * 0.5, eyes: k > 0.2 ? '#ff2020' : null, eyeA: k, marks: false, alpha: 1 }); r10Marks(hd, T, k); }
    if (k > 0.55) r10Face('CB', T, { s, hy: H * 0.5, alpha: (k - 0.55) / 0.45, aura: false });
    iVignette(0.4 + 0.4 * k, '40,0,0');
  },
  meld: (t, u, T, p) => {   // COLBY MELDS WITH HIS SCYTHE: the dark pours out of the blade, up his arm, over him - and COLBALIAS is what's left
    r10Bg(p.bg || 'dark', T); const k = (p.k0 ?? 0) + ((p.k1 ?? 1) - (p.k0 ?? 0)) * u, s = p.s || 4.4, x = W / 2 + (p.ground ? 150 : 0), y = H * 0.93;
    // (on the ground: lying flat while it takes him - then the GET-UP: still... hands planted... rolls up onto a knee... and RISES, the dark blasting out of him)
    const gk = p.ground ? clamp((k - 0.8) / 0.2, 0, 1) : 1; let lieR = p.ground ? -1.5 : 0, cbPose = iIdle('COLBALIAS'), hop = 0;
    if (p.ground && gk > 0) { if (gk < 0.2) cbPose = lerpPose(IP.hurt, IP.kneel, gk / 0.2 * 0.3);
      else if (gk < 0.6) { const q = iEase.out((gk - 0.2) / 0.4); lieR = -1.5 * (1 - q); cbPose = lerpPose(IP.hurt, IP.kneel, 0.3 + 0.7 * q); }
      else { const q = r10Smooth((gk - 0.6) / 0.4); lieR = 0; cbPose = lerpPose(IP.kneel, iIdle('COLBALIAS'), q); hop = Math.sin(q * Math.PI) * 22; } }
    if (p.ground) { ctx.fillStyle = 'rgba(30,22,16,0.9)'; ctx.beginPath(); ctx.ellipse(W / 2, y + 6, 470, 60, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#1a120c'; ctx.lineWidth = 5; for (let i = 0; i < 9; i++) { const an = Math.PI + (i / 8) * Math.PI; ctx.beginPath(); ctx.moveTo(W / 2 + Math.cos(an) * 300, y + Math.sin(an) * 30); ctx.lineTo(W / 2 + Math.cos(an) * (480 + ih(i, 3311) * 200), y + Math.sin(an) * 60 - 10); ctx.stroke(); }   // (the crater from the slam)
      ctx.save(); ctx.translate(x, y); ctx.rotate(lieR); ctx.translate(-x, -y); }   // (lying flat - pivoting up from the feet as he RISES)
    const pz = iIdle('COLBY'), hd0 = iHead('COLBY', x, y, s, 1, pz), hn = iHand('COLBY', x, y, s, 1, pz);
    iGlow(hn.x, hn.y, 90 + 260 * k, '#ff1a2a', 0.35 + 0.5 * k);   // (behind him - the scythe itself keeps its own colours)
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 8; i++) { const an = T * 3 + i * 0.785, r = 380 - 260 * k; ctx.strokeStyle = i % 2 ? '#ff2a3a' : '#5a0a1a'; ctx.globalAlpha = 0.25 + 0.4 * k; ctx.lineWidth = 5 + 7 * k; ctx.beginPath(); ctx.arc(hn.x, hn.y, Math.max(30, r), an, an + 1); ctx.stroke(); } ctx.restore();
    const out = p.ground ? clamp((k - 0.6) / 0.14, 0, 1) : clamp((k - 0.62) / 0.3, 0, 1);   // (on the ground it SNAPS)
    iFig('COLBY', x, y, s, 1, pz, { still: true, alpha: 1 - out });
    ctx.save(); ctx.lineCap = 'round'; for (let i = 0; i < 7; i++) {   // the tendrils: blade -> arm -> chest -> head, further the higher k goes
      const reach = clamp(k * 1.5 - i * 0.04, 0, 1); if (reach <= 0) continue; const w1 = Math.sin(T * 5 + i * 1.7) * 60, tx = lerp(hn.x, hd0.x + (ih(i, 3301) - 0.5) * hd0.r * 1.6, reach), ty = lerp(hn.y, hd0.y + (ih(i, 3302) - 0.3) * hd0.r * 1.4, reach);
      ctx.strokeStyle = i % 2 ? 'rgba(20,0,6,0.85)' : 'rgba(150,10,30,0.8)'; ctx.lineWidth = 10 - i; ctx.beginPath(); ctx.moveTo(hn.x, hn.y); ctx.quadraticCurveTo((hn.x + tx) / 2 + w1, (hn.y + ty) / 2 - 40, tx, ty); ctx.stroke(); }
    ctx.restore();
    if (k > 0.2 && out < 1) { r10Marks(hd0, T, k); ctx.save(); ctx.globalAlpha = 1 - out; iEyes(hd0, 1, '#ff2020', clamp((k - 0.2) * 3, 0, 1), 1.1); ctx.restore(); }
    if (out > 0) { iFig('COLBALIAS', x, y - hop, s, 1, cbPose, { still: true, alpha: out }); const hd = iHead('COLBALIAS', x, y - hop, s, 1, cbPose); iEyes(hd, 1, '#ff2020', out, 1.2); }
    if (p.ground) ctx.restore();
    if (p.ground && k > 0.72 && k < 0.8) { const q = (k - 0.72) / 0.08; iFlash('#ff2a3a', 0.65 * (1 - q)); iRing(W / 2, y - 80, 40 + q * 900, 22 * (1 - q), '#ff2a3a', 1 - q); iRing(W / 2, y - 80, 20 + q * 600, 10 * (1 - q), '#ffffff', 0.8 * (1 - q)); }   // (THE SNAP)
    if (p.ground && gk > 0.62 && gk < 0.95) { const q = (gk - 0.62) / 0.33; iRing(x, y - 60, 40 + q * 820, 20 * (1 - q), '#ff2a3a', 1 - q); i2Burst(x, y - 40, ['#1a0006', '#ff2a3a', '#5a0a1a'], T, q, 1.1);
      ctx.save(); ctx.fillStyle = 'rgba(40,28,20,0.9)'; for (let i = 0; i < 12; i++) { const an = -Math.PI * (0.1 + 0.8 * ih(i, 3401)), d = q * (200 + 300 * ih(i, 3402)); ctx.fillRect(x + Math.cos(an) * d, y - 20 + Math.sin(an) * d + q * q * 260, 10 + ih(i, 3403) * 16, 10 + ih(i, 3404) * 16); } ctx.restore(); }   // (the shockwave as he stands - rock flying)
    if (k > 0.95 && !p.ground) iFlash('#ff2a3a', (k - 0.95) * 8);
    iVignette(0.4 + 0.4 * k, '40,0,0');
  },
  rainLie: (t, u, T, p) => {   // LANCE, out cold in the rain - (p.over: COLBALIAS standing over him) (p.sash: the red cloth on his chest)
    iGrad([[0, '#1a2a3a'], [1, '#3a4a5a']]); ctx.fillStyle = '#2a3a3a'; ctx.fillRect(-OX, H * 0.7, SW, H);
    iFig('LANCE', W / 2 + (p.over ? 60 : 0), H * 0.86, p.s || 2.6, 1, IP.hurt, { still: true, rot: -1.45, tint: p.dim ? '#3a4a5a' : undefined });
    if (p.sash) r10Sash(W / 2 + 40, H * 0.76, 1, T);
    if (p.over) r10Fig('CB', W / 2 - 120, H * 0.9, 3.4, 1, IP.stand, T, { aura: false });
    r10Rain(T);
  },
  sash: (t, u, T, p) => { r10Bg(p.bg || 'dark', T); r10Sash(W / 2 + Math.sin(T * 3) * 40, lerp(H * 0.2, H * 0.7, u), 3, T, u * 2); if (p.rain !== false) r10Rain(T, 0.4); },
  feet: (t, u, T, p) => {   // WALKING, low - the real figure, big, so just its stump legs are in the square
    r10Bg(p.bg || 'rain', T); const w = r10Who(p.who || 'CB'), sw = p.still ? 0 : Math.sin(t * 7.5), s = p.s || 13;
    const pz = p.still ? pose({ legA: [0.3, 0.05], legB: [-0.3, 0.05] }) : pose({ bob: -Math.abs(sw) * 6, legA: [0.5 * sw, 0.15 + 0.25 * Math.max(0, sw)], legB: [-0.5 * sw, 0.15 + 0.25 * Math.max(0, -sw)], armA: [0.4 * -sw, 0.2], armB: [0.4 * sw, 0.2] });
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(-OX, H / 2 + 230, SW, 200);
    iFig(w.ch, W / 2, H / 2 + 240, s, p.face || 1, pz, { still: true, noScythe: true, ...w.o });
    if (p.still) for (let i = 0; i < 3; i++) { const ph = (T * 0.6 + i / 3) % 1; ctx.save(); ctx.globalAlpha = 0.6 * (1 - ph); ctx.strokeStyle = '#e8f8ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(W / 2, H / 2 + 245, 80 + ph * 300, 18 + ph * 60, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
    if (!p.bg || p.bg === 'rain') r10Rain(T);
  },
  walkaway: (t, u, T, p) => {   // COLBALIAS WALKS AWAY - his BACK to the camera, getting smaller and smaller down the valley, into the rain
    iGrad([[0, '#0a1420'], [0.55, '#1e2e3e'], [1, '#2a3a4a']]); const hz = H * 0.42;
    ctx.fillStyle = '#121c26'; ctx.beginPath(); ctx.moveTo(-OX, -OY); ctx.lineTo(W * 0.42, hz); ctx.lineTo(-OX, H + OY); ctx.fill(); ctx.beginPath(); ctx.moveTo(W + OX, -OY); ctx.lineTo(W * 0.58, hz); ctx.lineTo(W + OX, H + OY); ctx.fill();   // the cliffs, running off into the distance
    ctx.fillStyle = '#1a3040'; ctx.beginPath(); ctx.moveTo(W * 0.42, hz); ctx.lineTo(W * 0.58, hz); ctx.lineTo(W + OX, H + OY); ctx.lineTo(-OX, H + OY); ctx.fill();   // the river, wet and dark
    const d = 1 + u * 5.5, sc = 4.2 / d, gx = W / 2, gy = hz + (H * 1.05 - hz) / d, ph = t * 5.2, st = Math.sin(ph);   // (further away = smaller and closer to the horizon)
    const L = lookFor('COLBALIAS', 0), body = '#4a4258', hairC = '#16141c', red = '#b8262c', redD = '#6a0e12', ink = '#0a080c', lw = 6 * sc;
    ctx.save(); ctx.globalAlpha = 1 - clamp((u - 0.82) / 0.18, 0, 1); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(gx, gy, 40 * sc, 8 * sc, 0, 0, Math.PI * 2); ctx.fill();
    const hip = gy - 46 * sc, sh = gy - 104 * sc, hy = sh - 24 * sc, sway = st * 2 * sc;
    for (const [sx, k] of [[-1, st], [1, -st]]) { const lift = Math.max(0, k) * 12 * sc; ctx.strokeStyle = ink; ctx.lineWidth = lw * 2.8; ctx.beginPath(); ctx.moveTo(gx + sx * 10 * sc, hip); ctx.lineTo(gx + sx * 13 * sc, gy - lift); ctx.stroke(); ctx.strokeStyle = '#2e2838'; ctx.lineWidth = lw * 1.9; ctx.stroke(); }   // legs
    for (const sx of [-1, 1]) { const sw = sx * st * 3 * sc; ctx.strokeStyle = ink; ctx.lineWidth = lw * 2.6; ctx.beginPath(); ctx.moveTo(gx + sx * 30 * sc, sh + 10 * sc); ctx.lineTo(gx + sx * 34 * sc + sw, sh + 58 * sc); ctx.stroke(); ctx.strokeStyle = body; ctx.lineWidth = lw * 1.8; ctx.stroke(); }   // arms (sleeves)
    ctx.fillStyle = ink; ctx.beginPath(); ctx.roundRect(gx - 28 * sc, sh - 4 * sc, 56 * sc, hip - sh + 14 * sc, 12 * sc); ctx.fill(); ctx.fillStyle = body; ctx.beginPath(); ctx.roundRect(gx - 24 * sc, sh, 48 * sc, hip - sh + 6 * sc, 10 * sc); ctx.fill();   // the back
    for (const sx of [-1, 1]) {   // RED ARMOUR: the big segmented shoulder plates...
      const x0 = gx + sx * 22 * sc, y0 = sh - 6 * sc; ctx.fillStyle = ink; ctx.beginPath(); ctx.roundRect(sx > 0 ? x0 - 3 * sc : x0 - 27 * sc, y0 - 3 * sc, 30 * sc, 44 * sc, 8 * sc); ctx.fill();
      ctx.fillStyle = red; ctx.beginPath(); ctx.roundRect(sx > 0 ? x0 : x0 - 24 * sc, y0, 24 * sc, 38 * sc, 6 * sc); ctx.fill();
      ctx.strokeStyle = redD; ctx.lineWidth = 2.2 * sc; for (let m = 1; m < 4; m++) { ctx.beginPath(); ctx.moveTo(sx > 0 ? x0 : x0 - 24 * sc, y0 + m * 9.5 * sc); ctx.lineTo(sx > 0 ? x0 + 24 * sc : x0, y0 + m * 9.5 * sc); ctx.stroke(); } }
    ctx.fillStyle = ink; ctx.fillRect(gx - 29 * sc, hip - 12 * sc, 58 * sc, 14 * sc); ctx.fillStyle = red; ctx.fillRect(gx - 27 * sc, hip - 10 * sc, 54 * sc, 10 * sc);   // ...the waist band...
    for (const sx of [-1, 1]) { ctx.fillStyle = ink; ctx.beginPath(); ctx.roundRect(gx + sx * 16 * sc - 12 * sc, hip - 2 * sc, 24 * sc, 32 * sc, 5 * sc); ctx.fill(); ctx.fillStyle = red; ctx.beginPath(); ctx.roundRect(gx + sx * 16 * sc - 10 * sc, hip, 20 * sc, 28 * sc, 4 * sc); ctx.fill(); ctx.strokeStyle = redD; ctx.lineWidth = 2 * sc; for (let m = 1; m < 3; m++) { ctx.beginPath(); ctx.moveTo(gx + sx * 16 * sc - 10 * sc, hip + m * 9 * sc); ctx.lineTo(gx + sx * 16 * sc + 10 * sc, hip + m * 9 * sc); ctx.stroke(); } }   // ...and the hip plates
    // THE MANE: a huge spiky mass of dark hair - spikes up top, falling wide down his back to below the waist
    ctx.fillStyle = hairC; ctx.strokeStyle = ink; ctx.lineWidth = 2.5 * sc; ctx.beginPath();
    const top = [[-18, 2], [-24, -8], [-17, -11], [-19, -24], [-9, -19], [-7, -34], [-1, -22], [4, -36], [8, -21], [15, -30], [14, -15], [24, -19], [18, -5], [24, 2]];
    ctx.moveTo(gx - 17 * sc, hy + 8 * sc); for (const [dx, dy] of top) ctx.lineTo(gx + dx * sc, hy + dy * sc);
    const side = n => { const pts = []; for (let i = 0; i <= 8; i++) { const q = i / 8; pts.push([n * (17 + 4 * Math.sin(q * Math.PI * 0.9) + (i % 2 ? 3 : 0)), 6 + q * (hip - hy + 14 * sc) / sc]); } return pts; };
    for (const [dx, dy] of side(1)) ctx.lineTo(gx + dx * sc + sway, hy + dy * sc);
    for (let i = 0; i <= 6; i++) { const q = i / 6, xx = lerp(18, -18, q); ctx.lineTo(gx + xx * sc + sway, hy + (hip - hy) + (i % 2 ? 4 : 18) * sc); }   // (the jagged ends, below the waist)
    for (const [dx, dy] of side(-1).reverse()) ctx.lineTo(gx + dx * sc + sway, hy + dy * sc);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(90,84,110,0.5)'; ctx.lineWidth = 1.6 * sc; for (let i = 0; i < 5; i++) { const xx = gx + (-12 + i * 6) * sc; ctx.beginPath(); ctx.moveTo(xx, hy - 6 * sc); ctx.quadraticCurveTo(xx + (i - 3) * 2 * sc + sway, hy + 50 * sc, xx + (i - 3) * 3 * sc + sway, hip + 6 * sc); ctx.stroke(); }   // (strands)
    ctx.restore();
    r10Rain(T); iVignette(0.6, '0,0,0');
  },
  end: (t, u, T, p) => {   // THE END CARD
    iFill('#000'); const a = clamp(t / 0.8, 0, 1);
    ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.fillStyle = '#ff2a2a'; ctx.shadowColor = '#ff0000'; ctx.shadowBlur = 24; ctx.font = `bold 110px ${R10S}`; ctx.fillText('COLBALIAS', W / 2, H * 0.48);
    ctx.shadowBlur = 0; ctx.fillStyle = '#e8e8e8'; ctx.font = `italic 34px ${R10S}`; ctx.fillText('o r i g i n', W / 2, H * 0.58);
    ctx.globalAlpha = a * clamp((t - 1.2) / 0.8, 0, 1); ctx.font = `20px ${R10F}`; ctx.fillStyle = '#c9bfc4'; ctx.fillText('HE CAME FOR ONE COLBY.  HE WANTS THEM ALL.  -  FACE HIM AT THE END OF ARCADE MODE', W / 2, H * 0.72);
    ctx.restore(); iEyes({ x: W / 2 + 6, y: H * 0.3, r: 70 }, 1, '#ff2020', a * (0.6 + 0.4 * Math.sin(T * 3)), 1);
  },
};
// a RUNNING CYCLE (ph = phase in turns): legs swinging past each other, arms pumping, leaning in
const r10Smooth = q => q * q * (3 - 2 * q);
// FROM ABOVE: the river rushing by underneath, foam streaking past
function r10OverWater(T) {
  iGrad([[0, '#a9c3c6'], [1, '#8fb0b5']]);
  ctx.save(); ctx.strokeStyle = 'rgba(240,252,255,0.55)'; ctx.lineCap = 'round';
  for (let i = 0; i < 60; i++) { const y = (ih(i, 9201) * (H + 2 * OY)) - OY, L = 60 + ih(i, 9202) * 220, x = ((ih(i, 9203) * (SW + L) + T * (900 + ih(i, 9204) * 900) * (i % 2 ? 1 : -1)) % (SW + L) + SW + L) % (SW + L) - OX - L; ctx.lineWidth = 1.5 + ih(i, 9205) * 3; ctx.globalAlpha = 0.25 + ih(i, 9206) * 0.4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + L, y); ctx.stroke(); }
  ctx.restore();
}
// the ENERGY CLOAK around a flier: a flame-edged teardrop from just ahead of the hand to far behind the feet
function r10Cloak(hx, cy, s, f, col, T, a = 0.8) {
  const len = 280 * s;
  ctx.save(); ctx.globalAlpha = a;
  for (const [sc, al] of [[1.15, 0.35], [1, 0.6], [0.7, 0.85]]) {
    ctx.fillStyle = col; ctx.globalAlpha = a * al; ctx.beginPath(); ctx.moveTo(hx + f * 20 * s * sc, cy);
    for (let i = 0; i <= 16; i++) { const q = i / 16, xx = hx - f * len * q * sc, w = (34 * s * sc) * Math.sin(Math.PI * Math.min(1, q * 1.4 + 0.1)) * (1 + 0.25 * Math.sin(T * 30 + i * 1.7)); ctx.lineTo(xx, cy - w); }
    for (let i = 16; i >= 0; i--) { const q = i / 16, xx = hx - f * len * q * sc, w = (34 * s * sc) * Math.sin(Math.PI * Math.min(1, q * 1.4 + 0.1)) * (1 + 0.25 * Math.sin(T * 27 + i * 2.3)); ctx.lineTo(xx, cy + w); }
    ctx.closePath(); ctx.fill(); }
  ctx.restore();
}
// FLYING: leaning right into it, the lead arm thrust out, legs trailing together behind (no splits)
function r10FlyPose(ch, T = 0) { const w = Math.sin(T * 17); return { ...IP.fly, legA: [-1.25 + 0.12 * w, 0.15 + 0.1 * w], legB: [-1.5 - 0.1 * w, 0.35 - 0.08 * w] }; }
function r10RunPose(ph) {
  const a = Math.sin(ph * Math.PI * 2), c = Math.cos(ph * Math.PI * 2);
  return pose({ lean: 0.28, bob: -Math.abs(c) * 10, legA: [0.75 * a, 0.2 + 0.5 * Math.max(0, -a)], legB: [-0.75 * a, 0.2 + 0.5 * Math.max(0, a)], armA: [-0.9 * a, -0.6], armB: [0.9 * a, -0.6] });
}
// an ENERGY ATTACK in a hand: 'blue' = Lance's KAMEHAMEHA (swirling ki), 'dark' = Colbalias's SOUL REAPER (red lightning)
function r10Ball(bx, by, r, kind, T) {
    if (kind === 'blue') { iGlow(bx, by, r * 1.8, '#6ab8ff', 0.9); ctx.save(); ctx.strokeStyle = '#e8f6ff'; ctx.lineWidth = 4; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.ellipse(bx, by, r, r * (0.3 + 0.1 * i), T * (6 + i) + i, 0, Math.PI * 2); ctx.stroke(); } ctx.restore(); ctx.fillStyle = 'rgba(200,235,255,0.7)'; ctx.beginPath(); ctx.arc(bx, by, r * 0.6, 0, Math.PI * 2); ctx.fill(); }
    if (kind === 'dark') { iGlow(bx, by, r * 1.8, '#ff2a4a', 0.8); ctx.save(); ctx.strokeStyle = '#ffd0e0'; ctx.lineWidth = 3; ctx.shadowColor = '#ff2a4a'; ctx.shadowBlur = 12; for (let i = 0; i < 10; i++) { ctx.beginPath(); let px = bx, py = by; ctx.moveTo(px, py); for (let j = 0; j < 5; j++) { px += (ih(i * 9 + j, Math.floor(T * 24)) - 0.5) * r * 0.8; py += (ih(i * 9 + j, Math.floor(T * 24) + 7) - 0.5) * r * 0.8; ctx.lineTo(px, py); } ctx.stroke(); } ctx.restore(); ctx.fillStyle = '#fff0f4'; ctx.beginPath(); ctx.arc(bx, by, r * 0.3, 0, Math.PI * 2); ctx.fill(); }
}
// the BRAWL's fight card: a seeded string of events (hit / tele / vanish / volley / clash) filling the shot - worked out once
// what the exchanges are drawn from (never the same as any of the last three): an even fight, and Lance's Super Saiyan blitz
const R10_POOL = ['zcluster', 'zcluster', 'zcluster', 'zcluster', 'zdodge', 'zdodge', 'runback', 'runback', 'vanish', 'hit', 'rapid', 'launch', 'pingpong', 'throw', 'counter', 'trade', 'vanish', 'volley', 'clash', 'sendoff', 'blink4', 'skychase', 'blasts', 'lockup', 'tele', 'skychase', 'blasts', 'rapid', 'counter', 'lockup'];
const R10_GRABS = { LANCE: ['masho', 'sbc', 'godbind'], COLBALIAS: ['spike', 'suplex', 'sky'] };
const R10_HF = ['missile,wave,shot', 'wave,missile,shot', 'missile,shot,wave', 'shot,wave,missile', 'wave,shot,missile', 'shot,missile,wave'];
const R10_DOMP = ['zcluster', 'zcluster', 'zcluster', 'zdodge', 'runback', 'sendoff', 'tele', 'rapid', 'launch', 'pingpong', 'throw', 'vanish', 'volley', 'counter', 'blink4', 'skychase', 'blasts', 'hit'];
// SHADOW CLONE RUSH's clones, in order (as in the game): how each comes in, which side, its combo, and how Lance answers it
const R10_RUSH = [
  { app: 'run', side: -1, hits: ['jabA', 'jabB', 'straight'], ctr: 'catchThrow' },
  { app: 'leap', side: -1, hits: ['flyKick', 'roundhouse'], ctr: 'roundhouse', air: true },
  { app: 'poof', side: 1, hits: ['elbow', 'straight'], ctr: 'backfist' },
  { app: 'slide', side: -1, hits: ['sweep', 'knee'], ctr: 'stomp' },
  { app: 'run', side: -1, hits: ['jabA', 'roundhouse'], ctr: 'spinKick', pair: true },
  { app: 'meteor', side: -1, hits: ['axe', 'jabB'], ctr: 'uppercut' },
  { app: 'vault', side: 1, hits: ['spinHeel', 'hook'], ctr: 'roundhouse' },
  { app: 'run', side: 1, hits: ['jabA', 'jabB', 'jabA', 'jabB', 'jabA', 'straight'], ctr: 'palm' },
  { app: 'drop', side: -1, hits: ['elbowDrop', 'hammer'], ctr: 'knee' },
  { app: 'dive', side: 1, hits: ['diveKick', 'lowKick', 'sideKick'], ctr: 'spinKick' },
  { app: 'poof', side: -1, hits: ['twinPalm', 'upper'], ctr: 'palm' },
  { app: 'run', side: 1, hits: ['tackle', 'shoulder'], ctr: 'catchThrow', pair: true },
];
// Lance's answers: [wind-up, blow] and where it sends the clone ([dx, dy] - 'over' = thrown over his shoulder; [0, 0] = stomped flat)
const R10_CTR = {
  catchThrow: { p: [LV.catch, LV.overThrow], fly: ['over', 0] }, roundhouse: { p: [LV.rhWind, LV.roundhouse], fly: [1, -0.35] }, backfist: { p: [LV.bfWind, LV.backfist], fly: [1, -0.2] },
  stomp: { p: [LV.stompWind, LV.stomp], fly: [0, 0] }, spinKick: { p: [LV.spinWind, LV.spinKick], fly: [1, -0.3] }, uppercut: { p: [LV.upWind, LV.uppercut], fly: [0.2, -1.2] },
  palm: { p: [LV.palmWind, LV.palm], fly: [1, -0.1] }, knee: { p: [LV.kneeWind, LV.knee], fly: [0.8, -0.7] },
};
// every fight in the video is built IN ORDER from one shared history: no exchange is ever the same kind as any of the last three (even across a cut), and no
// combo (kind + who + which moves) is EVER used twice
const R10_BRAWLS = [], R10_HIST = { recent: [], seen: new Set(), n: 0, kame: 0, mk: 0 };
function r10Brawl(p) {
  if (p.__ev) return p.__ev;
  for (const q of R10_BRAWLS) if (!q.__ev) r10BrawlGen(q);
  return p.__ev || r10BrawlGen(p);
}
function r10BrawlGen(p) {
  const dur = (p.t1 - p.t0) || 2, sd = p.seed || 0, per = Math.min(p.per || 0.19, 0.19), dom = p.mode === 'blitz', clones = r10Who(p.b).ch === 'COLBALIAS', SP = r10Spots(), ev = []; let t = 0, n = 0, sideA = -1, next = null, spot = SP[Math.floor(ih(sd, 7099) * SP.length)];
  const recent = R10_HIST.recent, pick = (L, q) => { let i = Math.floor(R(q) * L.length); for (let m = 0; m < L.length && recent.includes(L[i]); m++) i = (i + 1) % L.length; return L[i]; };
  const R = q => ih(n * 7 + q, 7100 + sd), mv = (k, q) => { const m = R10_MV[r10Who(p[k === 'A' ? 'a' : 'b']).ch]; return m[Math.floor(R(q) * m.length) % m.length]; };
  while (t < dur - 0.05) {
    let e, fromNext = false;
    if (next) { e = next; next = null; fromNext = true; }
    else if (p.ts && n === 0) e = { type: 'timestop', atk: 'B' };   // (Colby STOPS TIME)
    else { const r = R(1);
      const dt = dom ? pick(R10_DOMP, 1) : null, atk = dom ? (['vanish', 'volley', 'counter'].includes(dt) ? 'B' : 'A') : (R(3) < 0.5 ? 'A' : 'B');
      const T2 = dt || (clones && atk === 'B' && R(6) < 0.4 ? pick(['clones', 'sandwich', 'boom'], 1) : pick(R10_POOL, 1));
      const warpy = r10Who(p.b).ch === 'COLBY' && R(13) < (dom ? 0.22 : 0.3) && !recent.includes('warp');
      const wv = dom ? 'dodge' : (R(14) < 0.55 ? 'atk' : 'dodge');
      e = warpy ? { type: 'warp', atk: wv === 'atk' ? 'B' : 'A', v: wv, ans: !dom } : { type: T2, atk, big: R(7) < 0.6, v: dom ? (R(12) < 0.7 ? 'catch' : 'full') : (R(12) < 0.5 ? 'catch' : 'full'), ans: !dom, cnt: T2 === 'rapid' ? 6 + Math.floor(R(2) * 4) : 4 + Math.floor(R(2) * 3) }; }
    if (n >= 1 && R(11) < (dom ? 0.1 : 0.18) && r10Who(p.a).ch === 'LANCE' && r10Who(p.b).ch === 'COLBY' && !recent.some(q => q === 'kame' || q === 'markkame') && (dom ? R10_HIST.mk < 3 : R10_HIST.kame < 3)) { e = dom ? { type: 'markkame', atk: 'A' } : { type: 'kame', atk: 'A' }; R10_HIST[dom ? 'mk' : 'kame']++; }
    if (p.lead === 'B' && !fromNext && e.type !== 'timestop') {   // COLBALIAS HAS THE LEAD (right after he transforms): he wins ~80% of the exchanges - Lance's swings go through afterimages, his land
      const dodgeT = ['vanish', 'volley', 'counter', 'zdodge'].includes(e.type), lw = R(17) < 0.86 || ['clones', 'sandwich', 'boom'].includes(e.type);
      e.atk = ['clones', 'sandwich', 'boom'].includes(e.type) ? 'B' : lw ? (dodgeT ? 'A' : 'B') : (dodgeT ? 'B' : 'A'); e.ans = lw ? dodgeT : true; if (lw && ['runback', 'sendoff'].includes(e.type)) e.v = 'catch'; }
    R10_HIST.gk = R10_HIST.gk || {};
    if (p.grv && n === 1 && !fromNext) e = { type: 'grab', atk: 'A', v: p.grv, ans: true };   // (a set grab - Super Saiyan Lance's GOD BIND in his blitz)
    if (!fromNext && clones && ((p.gr && n === (p.hf ? 1 : 0)) || (n >= 1 && !p.hf && R(18) < 0.36 && !recent.includes('grab') && (R10_HIST.gk.LANCE || 0) + (R10_HIST.gk.COLBALIAS || 0) < 6 && t + per * 9.4 < dur + 0.1)) && e.type !== 'hellfire') {   // THEIR GRABS (each of the six used in turn - Colbalias's while he has the lead)
      const gB = R10_HIST.gk.COLBALIAS || 0, gA = R10_HIST.gk.LANCE || 0, ga = ['B', 'B', 'A', 'B', 'A', 'A'][(gA + gB) % 6], gc = r10Who(p[ga === 'A' ? 'a' : 'b']).ch, GL = R10_GRABS[gc] || R10_GRABS.LANCE; const gi = R10_HIST.gk[gc] = (R10_HIST.gk[gc] || 0) + 1;
      e = { type: 'grab', atk: ga, v: GL[(gi - 1) % GL.length], ans: true }; }
    if (!fromNext && clones && e.type !== 'grab' && ((p.hf && n === 0) || (n >= 1 && R(15) < 0.24 && !recent.includes('hellfire') && t + per * 8.6 < dur + 0.1))) e = { type: 'hellfire', atk: 'B', v: R10_HF[(R10_HIST.hf = (R10_HIST.hf || 0) + 1) % R10_HF.length], ans: p.lead !== 'B' };   // (COLBALIAS's projectiles)
    e.atk = e.atk || 'A'; e.n = R10_HIST.n++;
    { const Ma = R10_MV[r10Who(p[e.atk === 'A' ? 'a' : 'b']).ch], Mb = R10_MV[r10Who(p.b).ch], i0 = Math.floor(R(4) * Ma.length), j0 = Math.floor(R(5) * Mb.length);   // (a combo nobody's seen yet)
      for (let m = 0; m < Ma.length * Mb.length; m++) { e.mv = Ma[(i0 + m) % Ma.length]; e.mv2 = Mb[(j0 + Math.floor(m / Ma.length) * 3 + m) % Mb.length]; const sig = [e.type, e.atk, e.v || '', e.mv, e.mv2].join('|'); if (!R10_HIST.seen.has(sig)) { R10_HIST.seen.add(sig); break; } } }
    if (e.type === 'tele') sideA = -sideA;   // (he blinks to the OTHER side first)
    if (n && R(8) < 0.7) spot = SP[(SP.indexOf(spot) + 1 + Math.floor(R(9) * (SP.length - 1))) % SP.length];   // ZIP somewhere else in the valley (never the same spot)
    recent.push(e.type); if (recent.length > 3) recent.shift();   // (no launching off the top of the frame)
    if (['launch', 'skychase'].includes(e.type) && spot.y < H * 0.7) spot = SP.filter(q => q.y > H * 0.75)[n % SP.filter(q => q.y > H * 0.75).length];   // (needs the height above him - down to the river)
    if (['sendoff', 'timestop', 'hellfire', 'runback', 'grab'].includes(e.type)) { const rv = SP.filter(q => q.y > H * 0.75); spot = rv.reduce((a, b) => Math.abs(b.x - W / 2) < Math.abs(a.x - W / 2) ? b : a, rv[0]); }   // (from mid-river: room to fly right across)
    e.sp = spot; e.dx = ['sendoff', 'timestop', 'hellfire', 'runback', 'zdodge', 'grab'].includes(e.type) ? 0 : (R(10) - 0.5) * 140 * spot.s / 2;
    e.sideA = sideA; e.d = per * ({ volley: e.cnt * 0.6, clash: 1.7, vanish: 1.3, clones: 2.8, sandwich: 1.6, boom: 2.2, kame: 3.4, markkame: 5.2, rapid: e.cnt * 0.45, launch: 4.4, pingpong: 4.2, trade: 2, throw: 3.6, counter: 2.4, timestop: 9.5, hellfire: 8.6, grab: 9.4, zdodge: 6.6, runback: 5.4, zcluster: 6.2, warp: 5.4, blink4: 4.6, skychase: 5.4, blasts: 5, lockup: 4.6, sendoff: e.v === 'full' ? 6.4 : 6 }[e.type] || 1); e.t0 = t;
    if (['hellfire', 'grab'].includes(e.type) && t + e.d > dur && dur - t >= e.d * 0.72) e.d = dur - t;   // (a set piece plays out IN FULL inside its shot - a touch faster if it has to)
    if (e.type === 'vanish') { const d = e.atk === 'A' ? 'B' : 'A'; sideA = -sideA; next = { type: 'hit', atk: d, big: true }; }   // ...the dodger comes back round BEHIND and lands one
    if (e.type === 'volley' && dom) next = { type: 'hit', atk: 'A', big: true };
    ev.push(e); t += e.d; n++;
  }
  return (p.__ev = ev);
}
// the red SASH (Colby's), torn
function r10Sash(x, y, s, T, k = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(Math.sin(T * 2) * 0.2 * Math.min(1, k)); ctx.fillStyle = '#c81a1a'; ctx.strokeStyle = '#3a0404'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-60, -10); ctx.quadraticCurveTo(0, -24, 60, -8); ctx.lineTo(54, 10); ctx.lineTo(40, 4); ctx.lineTo(30, 14); ctx.quadraticCurveTo(0, 4, -50, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#ff8a8a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-40, -2); ctx.lineTo(30, 2); ctx.stroke(); ctx.restore();
}
// ---------------- THE SHOT LIST: [start, kind, params] (each runs until the next one starts) ----------------
const R10_SHOTS = [
  [0.0, 'text', { lines: ['Warning.', 'Flashing lights.', 'Viewer discretion is advised.'] }],
  [1.45, 'text', { lines: ['THE DOODLE BROTHERS PRESENT', '', 'a story from another universe'], size: 22 }],
  [2.43, 'memory', { kind: 'room', bg: 'pink', wash: 'rgba(255,190,210,0.3)' }],
  [3.2, 'flash', { k: true, under: 'white' }],
  [3.45, 'eye', { who: 'CB', label: 'COLBALIAS', bw: true }],
  [4.92, 'flash', { col: '#000' }],
  [5.25, 'night', { who: 'G', s: 4.5 }],
  [6.5, 'night', { who: 'G', s: 3.2, dx: 60, y: 1.0 }],
  [7.0, 'night', {}],
  [7.22, 'face', { who: 'G', bg: 'bw', tint: undefined, s: 10, vig: 0.6 }],
  [10.23, 'fall', { who: 'L', bg: 'blue', y0: 0.3, y1: 0.8, tint: '#0a1a3a', spin: 1.2 }],
  [10.9, 'water', { burst: true, top: '#0a2a4a', tone: '#1a4a7a' }],
  [11.4, 'fall', { who: 'L', bg: 'teal', under: true, y0: 0.35, y1: 0.7, spin: 0.4, rot: 1.6 }],
  [12.5, 'fall', { who: 'L', bg: 'blue', under: true, s: 1.6, y0: 0.5, y1: 0.75, spin: 0.2, rot: 1.8 }],
  [14.37, 'water', { burst: true }],
  [15.0, 'face', { who: 'L', bg: 'teal', shout: true }],
  [16.2, 'memory', { kind: 'team' }],
  [16.83, 'face', { who: 'L', bg: 'grey', blood: true }],
  [17.75, 'memory', { kind: 'hug', bg: 'warm' }],
  [18.23, 'face', { who: 'L', bg: 'blue', s: 11 }],
  [18.75, 'flash', { col: '#e8e0c8' }],
  [19.0, 'face', { who: 'L', bg: 'grey', blood: true, s: 11 }],
  [20.63, 'face', { who: 'L', bg: 'warm', s: 14, shout: true, hy: H * 0.3 }],
  [21.37, 'flash', { col: '#000' }],
  [21.73, 'face', { who: 'C', bg: 'grey', blood: true, s: 11, face: -1, eyes: null }],
  [22.2, 'face', { who: 'C', bg: 'grey', blood: true, s: 11.5, face: -1, eyes: '#ff2020', eyeA: 1 }],
  [23.2, 'stand', { who: 'C', bg: 'water', s: 2.2, y: 0.75 }],
  [24.2, 'stand', { who: 'C', bg: 'water', s: 3.6, y: 1.05 }],
  [24.83, 'feet', { who: 'C', bg: 'water', still: true, s: 10 }],
  [25.28, 'water', { burst: true }],
  [25.48, 'feet', { who: 'C', bg: 'sky', still: true, s: 10 }],
  [25.73, 'standoff', { a: 'L', b: 'C' }],
  [26.57, 'charge', { a: 'L', b: 'C', go: 26.57, meet: 27.25 }],
  [27.03, 'charge', { a: 'L', b: 'C', go: 26.57, meet: 27.25, zoom: 2.2 }],
  [27.65, 'brawl', { a: 'L', b: 'C', mode: 'even', per: 0.22, seed: 40 }],
  [28.63, 'eye', { who: 'L' }],
  [29.12, 'brawl', { ts: true, a: 'L', b: 'C', mode: 'even', bg: 'rocks', seed: 41 }],
  [30.8, 'face', { who: 'L', bg: 'blue', s: 12, blood: true, shout: true }],
  [31.55, 'face', { who: 'L', bg: 'grey', s: 9, face: -1 }],
  [31.82, 'brawl', { a: 'L', b: 'C', mode: 'even', bg: 'rocks', seed: 42 }],
  [34.07, 'brawl', { a: 'L', b: 'C', mode: 'even', bg: 'rocks', seed: 43 }],
  [36.72, 'brawl', { a: 'L', b: 'C', mode: 'even', bg: 'rocks', seed: 44 }],
  [37.37, 'face', { who: 'L', bg: 'teal', s: 9 }],
  [37.75, 'brawl', { a: 'L', b: 'C', mode: 'even', bg: 'teal', seed: 45 }],
  [39.0, 'face', { who: 'L', bg: 'warm', s: 13, shout: true }],
  [40.0, 'face', { who: 'L', bg: 'yellow', shout: true }],
  [41.82, 'face', { who: 'L', bg: 'orange', s: 12, shout: true, aura: false }],
  [43.3, 'eye', { who: 'L' }],
  [43.58, 'eye', { who: 'L', bw: true }],
  [44.08, 'face', { who: 'L', bg: 'orange', s: 13, shout: true }],
  [45.6, 'brawl', { a: 'L', b: 'C', mode: 'even', bg: 'water', seed: 46 }],
  [47.67, 'ultEyes', {}],
  [48.4, 'ultBarrage', {}],
  [49.93, 'brawl', { a: 'L', b: 'C', mode: 'even', bg: 'warm', seed: 48 }],
  [52.02, 'face', { who: 'L', bg: 'blue', s: 10 }],
  [52.63, 'brawl', { ts: true, a: 'L', b: 'C', mode: 'even', bg: 'water', seed: 49 }],
  [54.95, 'face', { who: 'L', bg: 'white', alpha: 0.6 }],
  [57.6, 'face', { who: 'C', bg: 'blue', s: 10, eyes: '#ff2020' }],
  [59.45, 'face', { who: 'L', bg: 'orange', s: 13, shout: true }],
  [60.0, 'brawl', { a: 'L', b: 'C', mode: 'even', bg: 'orange', seed: 50 }],
  [61.3, 'face', { who: 'L', bg: 'orange', s: 14, shout: true }],
  [62.02, 'brawl', { a: 'L', b: 'C', mode: 'even', bg: 'orange', seed: 51 }],
  [63.53, 'ssj', { k0: 0, k1: 0.42, bg: 'dark' }],
  [64.9, 'ssj', { k0: 0.46, k1: 1, bg: 'dark' }],
  [65.65, 'face', { who: 'LT', bg: 'orange', s: 10, shout: true }],
  [66.4, 'ultTurn', {}],
  [70.3, 'brawl', { a: 'LT', b: 'C', mode: 'blitz', bg: 'teal', seed: 52 }],
  [72.05, 'face', { who: 'LT', bg: 'teal', s: 11, shout: true }],
  [73.0, 'face', { who: 'LT', bg: 'teal', s: 15, shout: true, hy: H * 0.4 }],
  [73.73, 'brawl', { a: 'LT', b: 'C', mode: 'blitz', bg: 'water', seed: 53 }],
  [76.32, 'face', { who: 'LT', bg: 'grey', s: 10 }],
  [76.65, 'brawl', { a: 'LT', b: 'C', mode: 'blitz', bg: 'sky', seed: 54 }],
  [77.93, 'face', { who: 'LT', bg: 'warm', s: 11 }],
  [78.33, 'face', { who: 'LT', bg: 'warm', s: 13, shout: true }],
  [78.95, 'face', { who: 'C', bg: 'grey', s: 10 , blood: true}],
  [79.13, 'brawl', { a: 'LT', b: 'C', mode: 'blitz', bg: 'sky', seed: 55 }],
  [81.12, 'face', { who: 'LT', bg: 'sky', s: 10 }],
  [81.68, 'brawl', { a: 'LT', b: 'C', mode: 'blitz', bg: 'teal', seed: 56 }],
  [83.53, 'face', { who: 'C', bg: 'dark', s: 16, face: -1 , blood: true}],
  [83.72, 'brawl', { a: 'LT', b: 'C', mode: 'blitz', bg: 'water', seed: 57 }],
  [93.98, 'brawl', { grv: 'godbind', a: 'LT', b: 'C', mode: 'blitz', bg: 'rocks', seed: 58 }],
  [97.42, 'face', { who: 'C', bg: 'grey', s: 13, eyes: '#ff2020', eyeA: 0.5 , blood: true}],
  [98.28, 'memory', { kind: 'door' }],
  [98.88, 'face', { who: 'C', bg: 'grey', s: 11, eyes: '#ff2020', eyeA: 0.6, blood: true, face: -1 }],
  [99.58, 'memory', { kind: 'door' }],
  [100.28, 'memory', { kind: 'team' }],
  [100.9, 'feet', { who: 'C', bg: 'warm' }],
  [102.55, 'memory', { kind: 'door', bg: 'dark', wash: 'rgba(120,120,160,0.4)' }],
  [103.62, 'eye', { who: 'CR' }],
  [104.62, 'face', { who: 'G', bg: 'dark', s: 10, vig: 0.7 }],
  [105.43, 'face', { who: 'G', bg: 'bw', s: 11, face: -1 }],
  [106.18, 'face', { who: 'C', bg: 'grey', s: 12, eyes: null, marks: 0.2 , blood: true}],
  [107.48, 'memory', { kind: 'alone' }],
  [107.88, 'memory', { kind: 'door', bg: 'dark' }],
  [108.3, 'face', { who: 'C', bg: 'warm', s: 10, face: -1 , blood: true}],
  [108.93, 'face', { who: 'C', bg: 'grey', s: 13, eyes: '#ff2020' , blood: true}],
  [109.85, 'brawl', { a: 'LT', b: 'C', mode: 'blitz', bg: 'teal', seed: 59 }],
  [110.95, 'face', { who: 'LT', bg: 'grey', s: 11 }],
  [111.23, 'brawl', { a: 'LT', b: 'C', mode: 'blitz', bg: 'rocks', seed: 60 }],
  [112.58, 'memory', { kind: 'fight', bg: 'orange' }],
  [113.17, 'eye', { who: 'CR' }],
  [114.08, 'face', { who: 'C', bg: 'grey', s: 11, eyes: '#ff2020', face: -1, blood: true }],
  [114.42, 'brawl', { a: 'LT', b: 'C', mode: 'blitz', bg: 'rocks', seed: 61 }],
  [117.15, 'memory', { kind: 'hug' }],
  [117.58, 'face', { who: 'LT', bg: 'warm', s: 10 }],
  [120.0, 'face', { who: 'LT', bg: 'red', s: 12, shout: true }],
  [120.62, 'spinslam', { bg: 'sky' }],
  [122.25, 'meld', { ground: true, k0: 0, k1: 0.22 }],
  [122.47, 'face', { who: 'CC', bg: 'dark', s: 10, marks: 0.5, blood: true, lean: -1.3 }],
  [122.87, 'meld', { ground: true, k0: 0.22, k1: 0.6 }],
  [123.53, 'meld', { ground: true, k0: 0.6, k1: 0.82 }],
  [124.33, 'meld', { ground: true, k0: 0.82, k1: 1 }],
  [125.08, 'cloneRush', {}],
  [131.18, 'eye', { who: 'LT', skin: '#3a1a0a' }],
  [133.0, 'brawl', { gr: true, a: 'LT', b: 'CB', mode: 'even', lead: 'B', bg: 'teal', seed: 64 }],
  [136.0, 'stand', { who: 'LT', bg: 'teal', s: 3, pz: IP.charge }],
  [137.05, 'face', { who: 'LT', bg: 'teal', s: 11, shout: true }],
  [138.0, 'face', { who: 'CB', bg: 'white', s: 12, face: -1}],
  [138.42, 'brawl', { gr: true, a: 'LT', b: 'CB', mode: 'even', lead: 'B', bg: 'valley', seed: 65 }],
  [142.35, 'brawl', { hf: true, a: 'LT', b: 'CB', mode: 'even', lead: 'B', bg: 'teal', seed: 66 }],
  [143.92, 'face', { who: 'CB', bg: 'warm', s: 11, face: -1}],
  [144.25, 'brawl', { gr: true, a: 'LT', b: 'CB', mode: 'even', lead: 'B', bg: 'teal', seed: 67 }],
  [146.48, 'face', { who: 'LT', bg: 'orange', s: 12, shout: true }],
  [146.63, 'brawl', { a: 'LT', b: 'CB', mode: 'even', lead: 'B', bg: 'blue', seed: 68 }],
  [147.42, 'face', { who: 'CB', bg: 'grey', s: 10, face: -1}],
  [147.85, 'brawl', { a: 'LT', b: 'CB', mode: 'even', lead: 'B', bg: 'water', seed: 69 }],
  [149.33, 'face', { who: 'LT', bg: 'purple', s: 10 }],
  [150.17, 'brawl', { gr: true, a: 'LT', b: 'CB', mode: 'even', lead: 'B', bg: 'water', seed: 70 }],
  [151.65, 'face', { who: 'LT', bg: 'red', s: 9 }],
  [152.0, 'guanyin', {}],
  [156.57, 'stand', { who: 'LT', bg: 'rocks', s: 3.6, pz: IP.charge }],
  [157.0, 'face', { who: 'CB', bg: 'grey', s: 10 }],
  [157.75, 'face', { who: 'LT', bg: 'red', s: 13, shout: true }],
  [158.63, 'brawl', { hf: true, a: 'LT', b: 'CB', mode: 'even', lead: 'B', bg: 'rocks', seed: 73 }],
  [160.0, 'face', { who: 'CB', bg: 'fog', s: 9, face: -1, alpha: 0.8}],
  [160.45, 'face', { who: 'CB', bg: 'fog', s: 11 }],
  [160.97, 'stand', { who: 'CB', bg: 'dark', s: 3.4, pz: IP.charge }],
  [161.65, 'brawl', { a: 'LT', b: 'CB', mode: 'even', bg: 'rocks', seed: 74 }],
  [162.65, 'face', { who: 'CB', bg: 'fog', s: 10, face: -1 }],
  [163.73, 'face', { who: 'CB', bg: 'dark', s: 12, face: -1 }],
  [164.55, 'stand', { who: 'CB', bg: 'grey', s: 3.6, pz: IP.charge }],
  [165.17, 'face', { who: 'CB', bg: 'bw', s: 11 }],
  [165.58, 'face', { who: 'LT', bg: 'orange', s: 10, shout: true }],
  [166.03, 'stand', { who: 'CB', bg: 'arena', s: 3.4 }],
  [166.67, 'brawl', { gr: true, a: 'LT', b: 'CB', mode: 'even', bg: 'red', seed: 75 }],
  [168.52, 'face', { who: 'CB', bg: 'blue', s: 10 }],
  [170.35, 'statues', { z0: 1.0, z1: 1.08 }],
  [178.85, 'statues', { z0: 1.18, z1: 1.26 }],
  [185.23, 'statues', { z0: 1.32, z1: 1.42 }],
  [192.33, 'orb', { who: 'CB', bg: 'teal', ball: 'dark', face: -1 }],
  [194.12, 'face', { who: 'LT', bg: 'red', s: 11, shout: true }],
  [195.18, 'rush', { who: 'LT', ball: 'blue', bg: 'red' }],
  [195.72, 'flash', { k: true, under: 'yellow' }],
  [196.0, 'eye', { who: 'LT' }],
  [196.85, 'rush', { who: 'LT', ball: 'blue', bg: 'white', s: 2.8 }],
  [197.42, 'rush', { who: 'CB', ball: 'dark', bg: 'grey', face: -1 }],
  [197.92, 'flash', { col: '#fff0c8' }],
  [198.2, 'orb', { who: 'LT', bg: 'orange', ball: 'blue', s: 13 }],
  [198.7, 'face', { who: 'CB', bg: 'bw', s: 11, face: -1 }],
  [199.58, 'flash', { col: '#b88aff' }],
  [200.03, 'collide', { bg: 'grey', hit: 0.75 }],
  [200.88, 'flash', {}],
  [201.18, 'collide', { bg: 'blue', hit: 0.15 }],
  [201.9, 'flash', {}],
  [202.4, 'sphere', { bg: 'purple', rays: true, r0: 60 }],
  [203.0, 'sphere', { bg: 'white', r0: 200, r1: 60 }],
  [204.13, 'face', { who: 'LT', bg: 'red', s: 10 }],
  [204.87, 'eye', { who: 'CB', bw: true }],
  [205.43, 'face', { who: 'LT', bg: 'blue', s: 11 }],
  [206.15, 'face', { who: 'LT', bg: 'grey', s: 12, shout: true }],
  [206.5, 'face', { who: 'CB', bg: 'red', s: 11 }],
  [206.8, 'face', { who: 'CB', bg: 'red', s: 13, face: -1 }],
  [208.0, 'sphere', { bg: 'valley', r0: 20, r1: 120 }],
  [209.42, 'flash', {}],
  [209.95, 'slash', { bg: 'white', col: '#3a5a7a' }],
  [210.28, 'rocks', { dust: true, c0: '#5a5a4a' }],
  [210.78, 'water', { top: '#000', tone: '#1a2a4a' }],
  [211.38, 'sphere', { bg: 'white', core: '#0a0a14', col: '#3a3a5a', r0: 160, r1: 40 }],
  [212.6, 'flash', {}],
  [213.2, 'fallCrash', {}],
  [215.87, 'feet', { who: 'CB', bg: 'rain', face: -1 }],
  [217.3, 'face', { who: 'CB', bg: 'rain', s: 9, face: -1, rain: true }],
  [218.82, 'face', { who: 'C', bg: 'dark', s: 12, eyes: '#ff2020', vig: 0.8 }],
  [219.8, 'rainLie', {}],
  [220.27, 'rainLie', { over: true }],
  [220.85, 'face', { who: 'L', bg: 'rain', s: 10, rain: true, blood: true, eyes: null }],
  [221.58, 'face', { who: 'CB', bg: 'grey', s: 12, rain: true }],
  [222.18, 'face', { who: 'CB', bg: 'dark', s: 9, face: -1, rain: true }],
  [222.73, 'face', { who: 'L', bg: 'rain', s: 12, rain: true, blood: true, eyes: null }],
  [223.3, 'face', { who: 'C', bg: 'rain', s: 11, rain: true, tear: true, eyes: '#ff2020', eyeA: 0.4 }],
  [223.8, 'face', { who: 'CB', bg: 'dark', s: 11, face: -1, rain: true }],
  [225.1, 'walkaway', {}],
  [227.4, 'end', {}],
];
// SUBTITLES (small, at the bottom of the square) and the BIG shouted words
const R10_SUBS = [   // ONE line per spoken sentence - each spanning exactly the stretch where that voice is talking in the song (my own words)
  [2.43, 7.12, 'few can wield this power. but there is a price.', 'G'], [7.63, 9.83, 'the life of your best friend.', 'G'],
  [10.23, 14.85, 'we were a team, colby. did you forget that?', 'L'], [14.87, 21.35, 'everything we went through together... it means nothing to you now?!', 'L'],
  [21.73, 23.18, 'i already gave you my answer.', 'C'], [23.2, 26.58, "we're friends. that's exactly why it means more to end up", 'C'],
  [39.07, 43.57, "i won't let colbalias take you away. you hear me?!", 'L'], [43.58, 47.65, "i'll break every bone in your body if that's what stops you!", 'L'],
  [49.37, 50.62, 'what even are you to me?!', 'C'],
  [50.63, 52.0, "i'm your friend, damn it!", 'L'], [52.02, 57.58, "and that's why i won't let colbalias get his hands on you!", 'L'],
  [57.6, 59.37, 'what would you know about any of it?!', 'C'], [59.55, 64.87, "if you won't wake up, i'll drag you home in pieces!", 'L'],
  [96.68, 102.53, 'you never even had a family. you were alone from the start!', 'C'], [102.55, 104.6, "i'm hurting because i actually had", 'C'],
  [105.45, 109.83, 'so how could you understand what it means to lose all of it?!', 'C'],
  [110.2, 112.6, "you're right... i don't know what that feels like.", 'L'], [112.62, 114.65, 'then why chase me this far?', 'C'],
  [114.75, 120.6, "because you're the first real bond i've ever had.", 'L'],
  [121.2, 122.27, "it's too late.", 'C'], [122.93, 123.52, "i'll stop you.", 'L'],
  [170.22, 172.97, 'take a look around. recognize this place?', 'B'], [172.98, 177.13, 'they call it the final valley. fitting, for a', 'B'],
  [178.23, 180.42, "wouldn't you say, lance?", 'B'], [181.05, 184.58, "i told you we were done talking, didn't i?", 'B'],
  [184.6, 187.48, 'then so be it. this is where it ends.', 'B'], [187.5, 191.72, 'this fight... and every fight before it.', 'B'],
  [219.08, 221.57, 'kill your best friend...', 'G'], [221.58, 222.72, 'not my friend. my brother.', 'C'],
  [223.35, 227.33, "i'll get my hands on that power... my own way.", 'B'],
];
const R10_SPEAKER = { L: ['LANCE', '#ffb04a'], C: ['COLBY', '#ff8a8a'], G: ['COLBALIAS', '#ff3a4a'], B: ['COLBALIAS', '#ff3a4a'] };
const R10_BIG = [   // (the big words, on the original's exact beats)
  [26.58, 27.3, 'DESTROYING'], [27.3, 27.75, 'YOU.'], [66.05, 66.4, 'COLBY!'], [47.67, 48.4, "I'VE HAD ENOUGH!"], [68.28, 68.78, "YOU'RE NOT"], [68.78, 69.5, 'GOING'], [69.5, 70.3, 'ANYWHERE!'],
  [71.35, 72.07, "I'LL BREAK EVERY"], [72.07, 72.38, 'BONE'], [72.38, 72.73, 'IN'], [72.73, 73.17, 'YOUR'], [73.17, 73.7, 'BODY!'],
  [104.6, 105.2, 'TIES!'], [122.52, 122.9, 'NOW!'], [123.93, 124.4, 'LANCE!'], [177.32, 177.9, 'FIGHT.'],
  [192.98, 193.7, 'SOUL REAPER!!'], [194.62, 195.2, 'KAMEHAMEHA!!'],
];
// ---------------- THE EDIT ----------------
// every shot fills the whole widescreen frame
const R10_ALT = { on: false };   // (Lance wears his ORANGE GI skin - flesh tone and the orange gi - all through the video)
function r10Frame(fn, t, u, T, t0) {   // FULL WIDESCREEN now - no square, no blurred backdrop
  if (!R10_ALT.LANCE) R10_ALT.LANCE = altList('LANCE').findIndex(a => a.name === 'ORANGE GI') + 1; R10_ALT.on = true; try { r10FrameIn(fn, t, u, T, t0); } finally { R10_ALT.on = false; }
}
function r10FrameIn(fn, t, u, T, t0) {
  ctx.save(); ctx.fillStyle = '#000'; ctx.fillRect(-OX, -OY, SW, SH);
  ctx.save(); const z = 1 + u * 0.04 + 0.07 * (1 - iEase.out(clamp(t / 0.14, 0, 1)));   // a slow push-in, and a PUNCH on every cut
  ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2); fn(t, u, T); ctx.restore();
  ctx.globalAlpha = 1; ctx.textAlign = 'center'; ctx.font = `italic bold 18px ${R10S}`; ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 3;
  ctx.strokeText('DOODLE BROTHERS', W / 2, 30); ctx.fillText('DOODLE BROTHERS', W / 2, 30);                       // the watermark
  const sub = R10_SUBS.find(s => T >= s[0] && T < s[1]);
  if (sub) { ctx.font = `italic 26px ${R10F}`; ctx.lineWidth = 5; ctx.strokeStyle = '#000'; ctx.fillStyle = '#ffffff'; ctx.strokeText(sub[2], W / 2, H - 30); ctx.fillText(sub[2], W / 2, H - 30);
    const nm = R10_SPEAKER[sub[3]];   // WHO'S TALKING - a small coloured name over the line (the big words in the middle don't get one)
    if (nm) { ctx.font = `bold 21px ${R10F}`; ctx.lineWidth = 5; ctx.strokeStyle = '#000'; ctx.fillStyle = nm[1]; ctx.strokeText(nm[0], W / 2, H - 64); ctx.fillText(nm[0], W / 2, H - 64); } }
  const big = R10_BIG.find(s => T >= s[0] && T < s[1]);
  if (big) { const k = (T - big[0]) / (big[1] - big[0]), sz = Math.min(150, 1500 / Math.max(4, big[2].length)), j = (ih(Math.floor(T * 24), 5) - 0.5) * 10;
    ctx.save(); ctx.translate(W / 2 + j, H / 2 + 30 - j); ctx.scale(1 + 0.25 * (1 - iEase.out(clamp(k * 4, 0, 1))), 1); ctx.font = `900 ${Math.round(sz)}px "Arial Black", Impact, sans-serif`; const fw = ctx.measureText(big[2]).width; if (fw > W - 200) ctx.scale((W - 200) / fw, (W - 200) / fw); ctx.lineWidth = 12; ctx.strokeStyle = '#000'; ctx.fillStyle = '#ffffff';
    ctx.strokeText(big[2], 0, 0); ctx.fillText(big[2], 0, 0); ctx.restore(); }
  ctx.restore();
}
const R10_FIGHT = new Set(['beat', 'combo', 'duel', 'run', 'clash', 'rush', 'collide', 'blitz', 'grab', 'stand', 'charge', 'standoff']);
const R10_SCENES = R10_SHOTS.map((s, i) => {
  const t0 = s[0], t1 = i + 1 < R10_SHOTS.length ? R10_SHOTS[i + 1][0] : R10.len, kind = R10K[s[1]], p = { ...s[2], t0, t1 }; if (s[1] === 'brawl') R10_BRAWLS.push(p);
  if (['C', 'CC', 'CB'].includes(p.who) && p.face === undefined && s[1] !== 'night') p.face = -1;   // (Colby faces Lance's way - they look AT each other across the cuts)
  if (R10_FIGHT.has(s[1]) && (!p.bg || ['rocks', 'water', 'teal', 'sky', 'valley', 'grey', 'red', 'blue', 'white', 'orange', 'yellow', 'warm', 'fog'].includes(p.bg))) p.bg = 'arena';   // (every fight happens IN the valley)
  if (s[1] === 'end') return [t0, t1, (t, u, T) => kind(t, u, T, p)];   // (the end card: full screen)
  return [t0, t1, (t, u, T) => r10Frame((tt, uu, TT) => kind(tt, uu, TT, p), t, u, T, t0)];
});
// the hits that SHAKE the whole frame
const R10_SHAKE = R10_SHOTS.filter(s => s[1] === 'beat' || s[1] === 'clash' || (s[1] === 'ssj' && s[2].k1 === 1) || (s[1] === 'water' && s[2].burst)).map(s => [s[0] + (s[1] === 'clash' ? 0.3 : 0.12), 0.3, 9])
  .concat(Array.from({ length: 15 }, (_, i) => [63.53 + i * 0.1, 0.14, 2 + i * 1.1]), [[64.96, 0.55, 24], [124.04, 0.5, 18], [124.91, 0.45, 15], [214.21, 0.5, 22], [214.33, 0.5, 18], [65.65, 2.0, 3], [72.05, 1.6, 5], [200.03, 2.4, 8], [202.4, 1.7, 12], [211.38, 1.2, 6]]);
const R10_VIDEO = { id: 'colbalias-origin', src: R10.src, len: R10.len, scenes: R10_SCENES, shake: R10_SHAKE };

// ---------------- ON THE SHELF ----------------
shopCat('videos').items.push({
  id: 'video-colbalias-origin', name: 'COLBALIAS: ORIGIN', price: 20000, video: R10_VIDEO,
  desc: 'HOW THE FINAL BOSS GOT HERE - A COLBY FROM ANOTHER UNIVERSE, LANCE, AND THE NIGHT AT THE FINAL VALLEY  (3:50)',
  draw(x, y, size) {   // the thumbnail: Colbalias, red-eyed, in a little red square
    ctx.save(); ctx.fillStyle = '#3a0408'; ctx.fillRect(x - size, y - size * 0.9, size * 2, size * 1.6); ctx.beginPath(); ctx.rect(x - size, y - size * 0.9, size * 2, size * 1.6); ctx.clip();
    const hd = iCloseUp('COLBALIAS', size / 16, 1, IP.stand, x, y - size * 0.2, {}); iEyes(hd, 1, '#ff2020', 1, 1.2);
    ctx.restore(); ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.moveTo(x + size * 0.55, y + size * 0.3); ctx.lineTo(x + size * 0.85, y + size * 0.45); ctx.lineTo(x + size * 0.55, y + size * 0.6); ctx.fill();
  },
});
