// ============================================================================
// SHOP VIDEO - "BETAVERSE: THE LAST STAND"  (THE SHOP > VIDEOS; sounds/battle/video-betaverse.mp3)
// A fan edit re-made with our own cast, cut shot for shot on the original's audio. It all happens in the BETAVERSE -
// another universe, where two of Colbalias's other selves (one BLACK, one ALL WHITE) wiped everyone out.
//   LANCE (in his own blue) is the last warrior left standing. LANCE JR is the boy he trained.
//    0:00 BETAVERSE                     0:02 the boy face down in the rain -> he gets up -> the burning city
//    0:37 he finds Lance's body         0:39 THE LAST STAND: Lance, one arm, against the two of them -> his beam -> he falls
//    2:02 the boy screams over him -> SUPER SAIYAN
//    2:17 YEARS LATER: grown, he finds them in the city -> the fight -> the last blast -> the dome of light
//    3:51 he stands in the sky, powers down, and looks out over the world they took
// ============================================================================
const BV = { src: 'sounds/battle/video-betaverse.mp3', len: 244.6 };
const BVC = { gold: '#ffd23f', blue: '#7fd8ff', fire: '#ff7a1a', android: '#7fe8ff' };

// ---------------- WHO'S WHO ----------------
//  K  the boy (LANCE JR, young - smaller)   KS him gone SUPER SAIYAN   T  LANCE JR grown up   TS grown, SUPER SAIYAN
//  G  LANCE (his own blue look)              GS Lance SUPER SAIYAN       A7 COLBALIAS, BLACK   A8 COLBALIAS, ALL WHITE
const BV_W = {
  K: { ch: 'LANCEJR', s: 0.66, kid: true }, KS: { ch: 'LANCEJR', s: 0.66, kid: true, o: { lf: 1 }, aura: BVC.gold },
  T: { ch: 'LANCEJR' }, TS: { ch: 'LANCEJR', o: { lf: 1 }, aura: BVC.gold },
  G: { ch: 'LANCE' }, GS: { ch: 'LANCE', o: { lf: 1 }, aura: BVC.gold },
  A7: { ch: 'COLBALIAS', skin: 'BLACK', eyes: BVC.android }, A8: { ch: 'COLBALIAS', skin: 'ALL WHITE', eyes: BVC.android },
};
const BV_AURA = { k: 1, t: 1 };   // (turned down in the fights, so the hits read)
const BV_SUPER = { G: 'GS', K: 'KS', T: 'TS' };
const bvW = k => BV_W[k] || BV_W.T;
const BV_SKINS = {};
// draw with someone in one of their skins (the same switch the other videos use)
// LANCE JR AS A KID (everything before he grows up): a green jacket over a white shirt, brown trousers - and no sword yet
let BV_KID_LOOK = null;
function bvKid(fn) {
  const C = CHARACTERS.LANCEJR, L0 = C.look;
  if (!BV_KID_LOOK) BV_KID_LOOK = { ...L0, jrFit: { ...L0.jrFit, jacket: '#2f8a4f', jacketD: '#1d5c33', tank: '#ece6d4', pants: '#6a5038', pantsD: '#463424', boot: '#a8683a', bootD: '#704422', strap: '#2f8a4f', buckle: '#2f8a4f' } };
  C.look = BV_KID_LOOK; const was = JR_SHEATH.none; JR_SHEATH.none = true;
  try { return fn(); } finally { C.look = L0; JR_SHEATH.none = was; }
}
function bvSkin(w, fn) {
  if (w.kid) { const k = { ...w, kid: false }; return bvKid(() => bvSkin(k, fn)); }
  if (!w.skin || typeof R10_ALT === 'undefined') return fn();
  const key = w.ch + ':' + w.skin;
  if (BV_SKINS[key] === undefined) BV_SKINS[key] = altList(w.ch).findIndex(a => a.name === w.skin) + 1;
  const on = R10_ALT.on, was = R10_ALT[w.ch]; R10_ALT.on = true; R10_ALT[w.ch] = BV_SKINS[key];
  try { return fn(); } finally { R10_ALT.on = on; if (was === undefined) delete R10_ALT[w.ch]; else R10_ALT[w.ch] = was; }
}
// ---------------- POSES ----------------
const BVP = {
  beat: pose({ lean: 0.45, bob: -12, armA: [0.3, -0.2], armB: [-0.2, -0.1], legA: [0.5, 0.6], legB: [-0.6, 0.4] }),     // battered, slumped
  overhead: pose({ lean: -0.05, bob: -8, armA: [3.0, -0.25], armB: [2.85, -0.3], legA: [0.6, 0.4], legB: [-0.6, 0.3] }),  // both hands up over his head
  hover: pose({ lean: 0.05, bob: 0, legA: [0.2, 0.35], legB: [-0.15, 0.55], armA: [0.5, -0.7], armB: [-0.75, 0.3] }),   // (back hand out behind him)
  fist: pose({ lean: 0.1, bob: -10, armA: [0.4, -1.9], armB: [-0.3, -1.7], legA: [0.6, 0.4], legB: [-0.6, 0.3] }),      // fists clenched at his sides, shaking
  push: pose({ lean: 0.35, bob: -6, armA: [1.0, 0.9], armB: [0.9, 1.0], legA: [1.2, 1.6], legB: [-0.2, 1.8] }),          // pushing himself up off the ground
  lie: pose({ lean: 0, bob: 0, armA: [2.6, 0.1], armB: [0.3, 0.1], legA: [0.12, 0.05], legB: [-0.1, 0.05] }),            // flat out (drawn rotated)
  fly: pose({ lean: 1.3, bob: 0, legA: [-1.25, 0.15], legB: [-1.5, 0.35], armA: [1.75, 0], armB: [-0.6, -0.4] }),
};
function bvWalk(ph, k = 1) {
  const a = Math.sin(ph * Math.PI * 2), c = Math.cos(ph * Math.PI * 2);
  return pose({ lean: 0.08 * k, bob: -Math.abs(c) * 4, legA: [0.5 * a, 0.15 + 0.35 * Math.max(0, -a)], legB: [-0.5 * a, 0.15 + 0.35 * Math.max(0, a)], armA: [-0.35 * a, -0.35], armB: [0.35 * a, -0.35] });
}
const bvPz = p => typeof p === 'string' ? (BVP[p] || IP[p] || IP.stand) : (p || IP.stand);

// ---------------- FIGURES ----------------
// a whole figure (aura behind it, the androids' cold eyes glowing)
function bvFig(k, x, y, s, face, pz, T, o = {}) {
  const w = bvW(k); s *= (w.s || 1); pz = bvPz(pz);
  if (w.aura && o.aura !== false) iAura(x, y, s, o.auraCol || w.aura, T, (o.auraA ?? 0.8) * BV_AURA.k, { tall: 1.4 * BV_AURA.t, wide: 1.2, sparks: 6 });
  bvSkin(w, () => iFig(w.ch, x, y, s, face, pz, { still: true, ...(w.o || {}), ...(o.fig || {}), alpha: o.alpha, tint: o.tint, rot: o.rot, glow: o.glow, blur: o.blur }));
  if (w.eyes && !o.tint && o.eyes !== false) iEyes(bvSkin(w, () => iHead(w.ch, x, y, s, face, pz)), face, w.eyes, o.eyeA ?? 0.85, 0.9);
}
// a FACE, close (shout: shaking + speed lines / tears / blood / rot: the head tilted)
function bvFace(k, T, o = {}) {
  const w = bvW(k), face = o.face || 1, pz = o.pz || { ...IP.stand, lean: o.lean ?? 0.04 }, s = o.s || 10;
  const sh = o.shout ? (ih(Math.floor(T * 30), 3) - 0.5) * 10 : 0, hx = (o.hx ?? W / 2) + sh, hy = (o.hy ?? H * 0.52) + sh * 0.5;
  ctx.save();
  if (o.rot) { ctx.translate(hx, hy); ctx.rotate(o.rot); ctx.translate(-hx, -hy); }
  if (w.aura && o.aura !== false) { const h0 = bvSkin(w, () => iHead(w.ch, 0, 0, s, face, pz)); iAura(hx - h0.x, hy - h0.y, s, o.auraCol || w.aura, T, 0.55, { tall: 1.3, wide: 1.3 }); }
  const hd = bvSkin(w, () => iCloseUp(w.ch, s, face, pz, hx, hy, { ...(w.o || {}), tint: o.tint, alpha: o.alpha, noScythe: true }));
  const ec = 'eyes' in o ? o.eyes : w.eyes; if (ec && !o.tint) iEyes(hd, face, ec, o.eyeA ?? 1, o.eyeS || 1.1);
  if (o.blood) { ctx.strokeStyle = '#c81a1a'; ctx.lineWidth = hd.r * 0.06; ctx.lineCap = 'round'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(hd.x - hd.r * (0.5 - i * 0.12), hd.y + hd.r * (0.1 + i * 0.1)); ctx.lineTo(hd.x - hd.r * (0.2 - i * 0.12), hd.y + hd.r * (0.35 + i * 0.1)); ctx.stroke(); } }
  if (o.tear) { ctx.fillStyle = '#bfe8ff'; for (let i = 0; i < 2; i++) { const ty = hd.y + hd.r * (0.05 + ((T * 0.6 + i * 0.5) % 1) * 0.7); ctx.beginPath(); ctx.ellipse(hd.x + face * hd.r * 0.42, ty, hd.r * 0.035, hd.r * 0.06, 0, 0, Math.PI * 2); ctx.fill(); } }
  if (o.white) iGlow(hd.x, hd.y, hd.r * 3, '#fff8e0', 0.75);
  ctx.restore();
  if (o.shout) iSpeedLines(hd.x, hd.y, 26, '#ffffff', 0.22, hd.r * 1.6, T, 2011);
  return hd;
}

// ---------------- PLACES ----------------
function bvRain(T, a = 0.55) { r10Rain(T, a); }
function bvGround(y, col, lit) { ctx.fillStyle = col; ctx.fillRect(-OX - 50, y, SW + 100, H + OY - y + 50); if (lit) { ctx.fillStyle = lit; ctx.fillRect(-OX - 50, y, SW + 100, 3); } }
// the NIGHT FIELD: dark hills, a black treeline, wet grass
function bvNight(T) {
  iGrad([[0, '#050d16'], [0.7, '#0c2226'], [1, '#0a1a1a']]);
  ctx.fillStyle = '#0a1a1e'; ctx.beginPath(); ctx.moveTo(-OX, H * 0.62); for (let i = 0; i <= 12; i++) ctx.lineTo(-OX + SW * i / 12, H * (0.5 + 0.08 * ih(i, 7301))); ctx.lineTo(-OX + SW, H); ctx.lineTo(-OX, H); ctx.fill();
  ctx.fillStyle = '#061012';
  for (let i = 0; i < 26; i++) { const x = -OX + SW * (i + 0.5) / 26, r = 30 + ih(i, 7302) * 40; ctx.beginPath(); ctx.arc(x, H * 0.66 - r * 0.6, r, 0, Math.PI * 2); ctx.fill(); }
  bvGround(H * 0.66, '#0b1a14');
  ctx.strokeStyle = 'rgba(60,110,80,0.35)'; ctx.lineWidth = 2; ctx.beginPath();
  for (let i = 0; i < 70; i++) { const x = -OX + ih(i, 7303) * SW, y = H * (0.68 + ih(i, 7304) * 0.32); ctx.moveTo(x, y); ctx.lineTo(x + 3, y - 8 - ih(i, 7305) * 8); }
  ctx.stroke();
}
// THE BURNING CITY at night: broken towers in silhouette, fires glowing at their feet (red: the fire light flares over all of it)
function bvRuins(T, o = {}) {
  iGrad([[0, '#05070f'], [0.7, '#140e26'], [1, '#22101a']]);
  const pan = (o.pan || 0) * (o.u || 0) * 120;
  for (let L = 0; L < 2; L++) {
    ctx.fillStyle = L ? '#0a0810' : '#120f1e';
    for (let i = 0; i < 11; i++) {
      const x = -OX + SW * (i / 10) - pan * (L + 1) + (L ? 50 : 0), w = 70 + ih(i, 7311 + L) * 70, h = H * (0.25 + ih(i, 7312 + L) * 0.35) * (L ? 0.8 : 1), y = H * 0.74 - h;
      ctx.beginPath(); ctx.moveTo(x, H * 0.74); ctx.lineTo(x, y + 20); ctx.lineTo(x + w * 0.3, y + ih(i, 7313) * 30); ctx.lineTo(x + w * 0.55, y + 26); ctx.lineTo(x + w * 0.8, y - 10 + ih(i, 7314) * 20); ctx.lineTo(x + w, y + 34); ctx.lineTo(x + w, H * 0.74); ctx.fill();
      if (!L) { ctx.fillStyle = 'rgba(255,140,60,0.18)'; for (let j = 0; j < 6; j++) if (ih(i * 9 + j, 7315) < 0.4) ctx.fillRect(x + 10 + (j % 2) * w * 0.45, y + 50 + Math.floor(j / 2) * 40, 12, 16); ctx.fillStyle = '#120f1e'; }
    }
  }
  bvGround(H * 0.74, '#100a12');
  const fl = 0.5 + 0.5 * Math.sin(T * 9) * Math.sin(T * 5.3);
  for (let i = 0; i < 6; i++) iGlow(-OX + SW * (0.1 + i * 0.16) - pan, H * 0.76, 110 + 40 * ih(i, 7316), '#ff5a1a', 0.35 + 0.25 * fl);
  ctx.fillStyle = '#07050a'; for (let i = 0; i < 9; i++) { const x = -OX + SW * ih(i, 7317) - pan * 1.4, r = 60 + ih(i, 7318) * 90; ctx.beginPath(); ctx.ellipse(x, H * 0.8, r, r * 0.35, 0, Math.PI, 0); ctx.fill(); }   // rubble in front
  if (o.red) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(200,30,20,${0.12 + 0.22 * Math.max(0, Math.sin(T * 7))})`; ctx.fillRect(-OX, -OY, SW, SH); ctx.restore(); }
}
function bvDark(T) { iGrad([[0, '#03050c'], [1, '#0c1428']]); }
function bvFireBg(T) { iGrad([[0, '#0a0406'], [1, '#3a1206']]); const fl = 0.6 + 0.4 * Math.sin(T * 11); iGlow(W / 2, H * 1.05, 520, '#ff6a1a', 0.55 * fl); iMotes(30, '#ffb060', 0.6, T, 7321, 40, -120, 3); }
// THE CITY by day: white towers and domes, palms, a plaza
function bvDay(T) {
  iGrad([[0, '#2f7fe0'], [1, '#bfe6ff']]);
  ctx.fillStyle = '#8fb6d4'; ctx.beginPath(); ctx.moveTo(-OX, H * 0.6); for (let i = 0; i <= 8; i++) ctx.lineTo(-OX + SW * i / 8, H * (0.42 + 0.1 * ih(i, 7331))); ctx.lineTo(-OX + SW, H * 0.7); ctx.lineTo(-OX, H * 0.7); ctx.fill();
  for (let i = 0; i < 9; i++) {
    const x = -OX + SW * (i + 0.2) / 9, w = 70 + ih(i, 7332) * 60, h = H * (0.15 + ih(i, 7333) * 0.3), y = H * 0.72 - h;
    if (ih(i, 7334) < 0.35) { ctx.fillStyle = '#e8eef4'; ctx.beginPath(); ctx.ellipse(x + w / 2, H * 0.72, w * 0.7, h * 0.6, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = 'rgba(80,120,170,0.35)'; ctx.fillRect(x + w * 0.1, H * 0.72 - h * 0.25, w * 0.8, 6); continue; }
    ctx.fillStyle = '#dfe7ee'; ctx.fillRect(x, y, w, h); ctx.fillStyle = '#b9c7d4'; ctx.fillRect(x + w * 0.7, y, w * 0.3, h);
    ctx.fillStyle = 'rgba(60,110,170,0.45)'; for (let r = 0; r < h / 26 - 1; r++) for (let c = 0; c < 3; c++) ctx.fillRect(x + 8 + c * (w * 0.22), y + 12 + r * 26, w * 0.14, 12);
  }
  for (let i = 0; i < 5; i++) { const x = -OX + SW * (0.08 + i * 0.22), y = H * 0.74; ctx.strokeStyle = '#6b5a3a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 10, y - 60, x + 4, y - 110); ctx.stroke();
    ctx.fillStyle = '#3f8a4a'; for (let j = 0; j < 6; j++) { const an = -Math.PI / 2 + (j - 2.5) * 0.55; ctx.beginPath(); ctx.ellipse(x + 4 + Math.cos(an) * 26, y - 110 + Math.sin(an) * 12 + 8, 30, 7, an, 0, Math.PI * 2); ctx.fill(); } }
  bvGround(H * 0.74, '#9fb08f', '#c8d4b0'); ctx.fillStyle = '#b8b2a0'; ctx.fillRect(-OX - 50, H * 0.8, SW + 100, H);
}
// THE OPEN SKY over the mountains (the end)
function bvSky(T) {
  iGrad([[0, '#1f6fd8'], [1, '#a8d8ff']]);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3; for (let i = 0; i < 3; i++) { const y = H * (0.18 + i * 0.1); ctx.beginPath(); ctx.moveTo(-OX + ((T * 20 + i * 300) % SW), y); ctx.lineTo(-OX + ((T * 20 + i * 300) % SW) + 260, y - 30); ctx.stroke(); }
  ctx.fillStyle = '#4f86b8'; ctx.beginPath(); ctx.moveTo(-OX, H * 0.75); ctx.lineTo(W * 0.15, H * 0.42); ctx.lineTo(W * 0.32, H * 0.6); ctx.lineTo(W * 0.55, H * 0.36); ctx.lineTo(W * 0.78, H * 0.58); ctx.lineTo(W + OX, H * 0.45); ctx.lineTo(W + OX, H); ctx.lineTo(-OX, H); ctx.fill();
  ctx.fillStyle = '#3a9a4a'; ctx.beginPath(); ctx.moveTo(-OX, H * 0.8); ctx.quadraticCurveTo(W * 0.4, H * 0.66, W + OX, H * 0.78); ctx.lineTo(W + OX, H + OY); ctx.lineTo(-OX, H + OY); ctx.fill();
}
function bvGold(T) { iGrad([[0, '#ffb43a'], [1, '#ff7a1a']]); iGlow(W / 2, H / 2, 700, '#fff6c8', 0.9); }
function bvBlueLight(T) { bvDark(T); iGlow(W * 0.25, H * 0.5, 700, '#6ab8ff', 0.7 + 0.1 * Math.sin(T * 40)); }
function bvBg(key, T, o) {
  if (key === 'night') bvNight(T); else if (key === 'ruins') bvRuins(T, o || {}); else if (key === 'day') bvDay(T); else if (key === 'sky') bvSky(T);
  else if (key === 'fire') bvFireBg(T); else if (key === 'gold') bvGold(T); else if (key === 'blueLight') bvBlueLight(T);
  else if (key === 'white') iFill('#fffaf0'); else if (key === 'black') iFill('#000');
  else if (key === 'dust') { iGrad([[0, '#6a6458'], [1, '#3a362e']]); iMotes(30, '#a8a090', 0.4, T, 7341, 60, -20, 6); }
  else bvDark(T);
}
// ---------------- EFFECTS ----------------
function bvBlast(x, y, r, col, T, a = 1) {   // a ball of ki going off
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 16; i++) { const an = ih(i, 7351) * 6.283 + T, L = r * (1.2 + ih(i, Math.floor(T * 20)) * 1.2); ctx.globalAlpha = 0.35 * a; ctx.fillStyle = i % 2 ? col : '#ffffff';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(an - 0.05) * L, y + Math.sin(an - 0.05) * L); ctx.lineTo(x + Math.cos(an + 0.05) * L, y + Math.sin(an + 0.05) * L); ctx.fill(); }
  ctx.restore();
  iGlow(x, y, r * 1.6, col, 0.9 * a); ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#fffbe8'; ctx.beginPath(); ctx.arc(x, y, r * 0.55, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}
function bvShot(x0, y0, x1, y1, col, w, T) { iBeam(x0, y0, x1, y1, col, w, T); }
function bvCity(y, col) { ctx.fillStyle = col; for (let i = 0; i < 14; i++) { const x = -OX + SW * i / 13, w = 60 + ih(i, 7361) * 60, h = 60 + ih(i, 7362) * 160; ctx.fillRect(x, y - h, w, h); } ctx.fillRect(-OX, y, SW, H + OY - y); }

// ---------------- THE SHOTS ----------------
const BVK = {
  title: (t, u, T, p) => {   // BETAVERSE, on black
    iFill('#000'); const a = clamp(u / 0.3, 0, 1) * clamp((1 - u) / 0.2, 0, 1);
    ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `900 96px "Arial Black", Impact, sans-serif`;
    const word = 'BETAVERSE', sp = 18, wid = [...word].reduce((s, c) => s + ctx.measureText(c).width + sp, -sp); let x = W / 2 - wid / 2;
    ctx.shadowColor = 'rgba(255,210,80,0.6)'; ctx.shadowBlur = 30 * a;
    for (const c of word) { const cw = ctx.measureText(c).width; ctx.fillStyle = '#f2f2f2'; ctx.fillText(c, x + cw / 2, H / 2); x += cw + sp; }
    ctx.restore();
  },
  black: () => iFill('#000'),
  flash: (t, u, T, p) => { if (p.under) { bvBg(p.under, T); iFlash(p.col || '#ffffff', 1 - u); } else iFill(p.col || '#ffffff'); },
  lieClose: (t, u, T, p) => {   // FACE DOWN IN THE MUD: close on his head, lying there, shaking
    bvBg(p.bg || 'night', T); const sob = p.sob ? Math.abs(Math.sin(T * 7)) * 6 : 0;
    ctx.save(); const hx = W * 0.48, hy = H * 0.55 - sob; ctx.translate(hx, hy); ctx.rotate(p.rot ?? 1.35); ctx.translate(-hx, -hy);
    bvFace(p.who, T, { s: p.s || 11, hx, hy, lean: 0.1, eyes: null, tear: p.tear }); ctx.restore();
    ctx.fillStyle = 'rgba(10,20,16,0.85)'; ctx.fillRect(-OX, H * 0.8, SW, H);   // (the mud he's lying in)
    if (p.rain) bvRain(T, 0.5); iVignette(0.6);
  },
  field: (t, u, T, p) => {   // THE NIGHT FIELD, with people in it (rise: he pushes himself up and stands)
    bvBg(p.bg || 'night', T, { u });
    for (const f of p.figs || []) {
      const pz = f.rise ? iLerpPose(BVP.push, IP.stand, iEase.io(clamp(u * 1.3 - 0.1, 0, 1))) : bvPz(f.pz);
      bvFig(f.k, W * (f.x ?? 0.5) + (f.dx || 0) * u, H * (f.y ?? 0.8), f.s || 3, f.face || 1, pz, T, f);
    }
    if (p.rain) bvRain(T); iVignette(0.5);
  },
  far: (t, u, T, p) => {   // FAR OFF across the field: a flash of ki in the distance... then streaks of light shooting off into the sky
    bvNight(T); bvFig('K', W * 0.72, H * 0.7, 1.2, -1, IP.stand, T);
    const f0 = clamp((u - 0.25) / 0.2, 0, 1), f1 = clamp((u - 0.5) / 0.5, 0, 1);
    if (f0 > 0 && f1 <= 0) bvBlast(W * 0.3, H * 0.42, 40 + 60 * f0, BVC.android, T, f0);
    if (f1 > 0) for (let i = 0; i < 2; i++) { const x = lerp(W * 0.3, W * (0.15 + i * 0.5), f1), y = lerp(H * 0.42, -OY - 40, f1); bvShot(x, y, x + 40 - i * 80, y + 40, '#bfefff', 6, T); iGlow(x, y, 30, '#bfefff', 0.9); }
    if (p.rain) bvRain(T); iVignette(0.6);
  },
  ruins: (t, u, T, p) => {   // THE BURNING CITY
    bvRuins(T, { ...p, u });
    for (const f of p.figs || []) bvFig(f.k, W * (f.x ?? 0.5) + (f.dx || 0) * u, H * (f.y ?? 0.8), f.s || 1.6, f.face || 1, bvPz(f.pz), T, { tint: f.tint ?? '#05050a' });
    if (p.rain) bvRain(T); iVignette(0.5);
  },
  eyes: (t, u, T, p) => {   // in the dark of the ruins: two pairs of cold eyes, watching
    bvRuins(T, {}); iFill('rgba(0,0,0,0.65)');
    for (const [x, d] of [[0.38, 0], [0.62, 0.7]]) { const a = clamp((u - d * 0.3) / 0.25, 0, 1) * (ih(Math.floor(T * 6), x * 10) < 0.1 ? 0.2 : 1);
      for (const dx of [-18, 18]) { iGlow(W * x + dx, H * 0.45, 26, BVC.android, 0.9 * a); ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(W * x + dx, H * 0.45, 9, 3.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); } }
    if (p.rain) bvRain(T, 0.35);
  },
  legs: (t, u, T, p) => {   // WALKING, low - just his legs in frame
    bvBg(p.bg || 'ruins', T, { u }); const s = p.s || 9, x = W * (p.x0 ?? 0.3) + (p.dx ?? 260) * u, ph = T * (p.slow ? 0.55 : 0.9);
    bvFig(p.who, x, H * (p.y ?? 1.0), s, p.face || 1, bvWalk(ph, 0.4), T, { aura: p.aura });
    if (p.rain) bvRain(T); iVignette(0.45);
  },
  face: (t, u, T, p) => { bvBg(p.bg || 'dark', T, { u }); bvFace(p.who, T, { ...p, s: (p.s || 10) * (1 + u * (p.push ?? 0.08)), hy: p.hy ? H * p.hy : undefined }); if (p.rain) bvRain(T); if (p.vig !== false) iVignette(0.45); },
  lie: (t, u, T, p) => {   // LANCE, lying where he fell (over: the boy standing over him)
    bvBg(p.bg || 'ruins', T); const s = p.close ? 5 : 2.6, gy = H * (p.close ? 0.78 : 0.82), x = W * (p.close ? 0.5 : 0.55);
    bvFig(p.who, x, gy + 44 * s * 0.98, s, 1, BVP.lie, T, { rot: Math.PI / 2, eyes: false });
    ctx.fillStyle = 'rgba(8,6,10,0.85)'; ctx.fillRect(-OX, gy + 2, SW, H);
    if (p.over) bvFig(p.over, x - 260, gy, 2.6, 1, { ...IP.stand, lean: 0.25 }, T);
    if (p.rain) bvRain(T); iVignette(0.55);
  },
  boom: (t, u, T, p) => {   // AN EXPLOSION: a fireball swelling out of the middle of the frame (ring: a shock ring too)
    iFill(p.gold ? '#2a1404' : '#0a0406'); const k = iEase.out(u);
    iSpeedLines(W / 2, H / 2, 40, '#ffffff', 0.3, 120, T, 7371);
    bvBlast(W / 2, H / 2, 90 + 380 * k, p.gold ? BVC.gold : BVC.fire, T, 1);
    if (p.ring) iRing(W / 2, H / 2, 60 + 900 * k, 24 * (1 - k) + 2, '#fff2b0', 1 - k);
    iFlash('#ffffff', 0.8 - u * 3);
  },
  rubble: (t, u, T, p) => {   // AFTERWARDS: smoke and broken stone tumbling through the dark (fire: still burning)
    if (p.fire) bvFireBg(T); else bvDark(T);
    ctx.fillStyle = '#2a2a34';
    for (let i = 0; i < 26; i++) { const x = W / 2 + (ih(i, 7381) - 0.5) * 1400 * (0.4 + u), y = H / 2 + (ih(i, 7382) - 0.5) * 800 * (0.4 + u), r = 8 + ih(i, 7383) * 40;
      ctx.save(); ctx.translate(x, y); ctx.rotate(T * (ih(i, 7384) - 0.5) * 3); ctx.fillRect(-r, -r * 0.6, r * 2, r * 1.2); ctx.restore(); }
    ctx.fillStyle = 'rgba(120,120,140,0.18)'; for (let i = 0; i < 10; i++) { ctx.beginPath(); ctx.arc(W * ih(i, 7385), H * ih(i, 7386), 120 + 80 * u, 0, Math.PI * 2); ctx.fill(); }
  },
  stand: (t, u, T, p) => {   // people standing there
    bvBg(p.bg || 'dark', T, { u });
    for (const f of p.figs || []) {
      const pant = p.pant ? Math.sin(T * 6) * 0.05 : 0, pz = { ...bvPz(f.pz) }; pz.lean = (pz.lean || 0) + pant;
      bvFig(f.k, W * (f.x ?? 0.5) + (f.dx || 0) * u, H * (f.y ?? 0.86), f.s || 3.2, f.face || 1, pz, T, f);
    }
    if (p.smoke) { ctx.fillStyle = 'rgba(80,80,100,0.25)'; for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.arc(W * ih(i, 7391) + T * 20, H * (0.6 + ih(i, 7392) * 0.4), 160, 0, Math.PI * 2); ctx.fill(); } }
    if (p.rain) bvRain(T); iVignette(0.4);
  },
  charge2: (t, u, T, p) => {   // THE TWO OF THEM, side by side, ki gathering in their hands
    bvRuins(T, {}); iFill('rgba(0,0,10,0.35)');
    const pz = pose({ lean: 0, bob: -4, armA: [0.55, -0.4], armB: [-0.45, -0.3], legA: [0.35, 0.1], legB: [-0.35, 0.1] });
    for (const [k, x] of [['A8', 0.4], ['A7', 0.6]]) { const X = W * x, Y = H * (x < 0.5 ? 0.6 : 0.52) + Math.sin(T * 2 + x * 9) * 6; bvFig(k, X, Y, 3, 1, pz, T);
      const w = bvW(k); for (const arm of ['a', 'b']) { const h = bvSkin(w, () => iHand(w.ch, X, Y, 3, 1, pz, arm)); bvBlast(h.x, h.y, 8 + 22 * u, '#ffb040', T, clamp(u * 2, 0, 1)); } }
    iVignette(0.5);
  },
  volley: (t, u, T, p) => {   // THEY OPEN FIRE: blast after blast out of both hands
    bvFireBg(T);
    for (const [k, x, y] of [['A8', 0.2, 0.42], ['A7', 0.4, 0.3]]) { const X = W * x, Y = H * y + Math.sin(T * 2 + x * 9) * 6, pz = { ...BVQ.palmsDown, armA: [1.05 + 0.2 * Math.sin(T * 30 + x * 9), 0] }; bvFig(k, X, Y, 2.6, 1, pz, T);   // (up in the air, firing DOWN)
      const w = bvW(k), h = bvSkin(w, () => iHand(w.ch, X, Y, 2.6, 1, pz)); bvBlast(h.x, h.y, 26, '#ffb040', T);
      for (let i = 0; i < 6; i++) { const q = ((T * 3 + i / 6 + x) % 1), bx = lerp(h.x, W + OX + 80, q), by = lerp(h.y, H * 1.05, q) + (ih(i, Math.floor(T * 3 + i / 6 + x)) - 0.5) * 120 * q; bvShot(bx - 60, by, bx, by, '#ffb040', 9, T); iGlow(bx, by, 22, '#ffd080', 0.9); } }
    iVignette(0.4);
  },
  bombard: (t, u, T, p) => {   // LANCE CAUGHT IN IT: blasts raining in from both sides, going off all over him
    bvDark(T); bvGround(H * 0.84, '#0a0810'); bvFig('G', W / 2, H * 0.84, 2.6, -1, BVP.beat, T);
    for (let i = 0; i < 10; i++) { const q = (T * 2.2 + i / 10) % 1, side = i % 2 ? 1 : -1, x0 = W / 2 + side * 900, y0 = H * (0.1 + ih(i, 7401) * 0.3);
      if (q < 0.7) { const qq = q / 0.7, x = lerp(x0, W / 2, qq), y = lerp(y0, H * 0.7, qq); bvShot(x - side * 70, y - 20, x, y, '#ffb040', 8, T); }
      else bvBlast(W / 2 + (ih(i, 7402) - 0.5) * 120, H * (0.62 + ih(i, 7403) * 0.15), 50 + 60 * (q - 0.7) / 0.3, BVC.fire, T, 1 - (q - 0.7) / 0.3); }
    iFlash('#ffffff', u > 0.55 ? 0.35 + 0.35 * Math.sin(T * 40) : 0);
  },
  ssj: (t, u, T, p) => {   // SUPER SAIYAN: the power gathers (k < 0.5), then BURSTS - gold hair, a shockwave, lightning, the ground lifting
    bvBg(p.bg || 'dark', T); const k = (p.k0 ?? 0) + ((p.k1 ?? 1) - (p.k0 ?? 0)) * u, s = p.s || 4.4, x = W / 2, y = H * 0.96, gone = k >= 0.5, cy = y - 80 * s;
    const sh = (k < 0.5 ? k * 6 : 10 * (1 - (k - 0.5) * 1.6)) * (ih(Math.floor(T * 30), 41) - 0.5); ctx.save(); ctx.translate(sh, sh * 0.6);
    iGlow(x, cy, 160 + 520 * k, gone ? '#ffd24a' : '#ffffff', 0.25 + 0.6 * k);
    ctx.fillStyle = 'rgba(70,64,60,0.9)'; for (let i = 0; i < 16; i++) { const ph = (T * (0.5 + ih(i, 4103)) + ih(i, 4104)) % 1, r = 6 + ih(i, 4105) * 16; ctx.beginPath(); ctx.arc(x + (ih(i, 4106) - 0.5) * 640, y - ph * H * (0.3 + 0.6 * k), r * (0.5 + k), 0, Math.PI * 2); ctx.fill(); }
    if (!gone) iAura(x, y, s, '#ffffff', T, 0.25 + 0.8 * k, { tall: 1.4 + 0.6 * k, wide: 1.3, sparks: 4 });
    bvFig(gone ? BV_SUPER[p.who] : p.who, x, y, s, 1, gone ? pose({ lean: -0.12, bob: -8, armA: [1.0, -0.2], armB: [-1.0, -0.2], legA: [0.55, 0.2], legB: [-0.55, 0.2] }) : IP.charge, T, { auraA: 1.1 });
    if (gone) { const w0 = (k - 0.5) * 2; iRing(x, cy, 60 + w0 * 900, 18 * (1 - w0) + 2, '#fff2b0', Math.max(0, 1 - w0)); iFlash('#fff8d0', 1 - w0 * 5);
      ctx.strokeStyle = '#e8f4ff'; ctx.lineWidth = 4; ctx.shadowColor = '#8ad0ff'; ctx.shadowBlur = 14; for (let i = 0; i < 4; i++) { if (ih(i, Math.floor(T * 14)) < 0.45) continue;
        let px = x + (ih(i, 4107 + Math.floor(T * 14)) - 0.5) * 70 * s, py = y - ih(i, 4108 + Math.floor(T * 14)) * 150 * s; ctx.beginPath(); ctx.moveTo(px, py); for (let j = 0; j < 5; j++) { px += (ih(i * 7 + j, Math.floor(T * 14)) - 0.5) * 70; py += 18 + ih(j, i) * 20; ctx.lineTo(px, py); } ctx.stroke(); } }
    ctx.restore();
    if (p.rain) bvRain(T, 0.4);
  },
  eye: (t, u, T, p) => {   // AN EYE, huge - wide open
    if (p.skin) { iFill(p.skin); iGlow(W / 2, H / 2, 700, p.lit || p.skin, 0.5); } else bvBg(p.bg || 'gold', T); const z = 1 + u * 0.1, sh = (ih(Math.floor(T * 30), 61) - 0.5) * 8;
    ctx.save(); ctx.translate(W / 2 + sh, H / 2); ctx.scale(z, z);
    ctx.fillStyle = '#fffdf6'; ctx.beginPath(); ctx.moveTo(-430, 30); ctx.quadraticCurveTo(-60, -230, 430, -40); ctx.quadraticCurveTo(80, 190, -430, 30); ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = p.col || '#127a7a'; ctx.beginPath(); ctx.arc(20, -10, 120, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0a0a0a'; ctx.beginPath(); ctx.arc(20, -10, p.tiny ? 28 : 60, 0, Math.PI * 2); ctx.fill(); if (p.glow) iGlow(20, -10, 150, p.col, 0.5);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(-20, -50, 22, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.strokeStyle = p.ink || '#1a0e06'; ctx.lineWidth = 18; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-450, 26); ctx.quadraticCurveTo(-60, -240, 450, -46); ctx.stroke();
    ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(-420, -120); ctx.quadraticCurveTo(-40, -330, 440, -200); ctx.stroke();   // the brow
    ctx.restore();
  },
  beamCharge: (t, u, T, p) => {   // HIS ONE HAND, the ki gathering in it - the light washing over his face
    bvBg('blueLight', T); bvFace(p.who, T, { s: 9.5, hx: W * 0.62, hy: H * 0.55, face: -1, shout: u > 0.5 });
    const r = 30 + 90 * iEase.out(u), bx = W * 0.25, by = H * 0.55;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 14; i++) { const an = ih(i, 7411) * 6.283 + T * 2, L = r * (2 + ih(i, Math.floor(T * 16)) * 3); ctx.globalAlpha = 0.25; ctx.fillStyle = '#bfe8ff';
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(an - 0.03) * L, by + Math.sin(an - 0.03) * L); ctx.lineTo(bx + Math.cos(an + 0.03) * L, by + Math.sin(an + 0.03) * L); ctx.fill(); } ctx.restore();
    bvBlast(bx, by, r, BVC.blue, T);
  },
  beamSide: (t, u, T, p) => {   // HE FIRES - the beam across the whole frame
    bvBg(p.bg || 'dark', T); const s = p.s || 3, X = W * 0.2, Y = H * 0.86, pz = IP.palm, w = bvW(p.who);
    bvFig(p.who, X, Y, s, 1, pz, T); const h = bvSkin(w, () => iHand(w.ch, X, Y, s, 1, pz)), L = iEase.out(clamp(u * 3, 0, 1));
    const tipX = lerp(h.x, W + OX + 200, L);
    if (p.targets) for (const [k, tx, ty] of [['A7', 0.74, 0.84], ['A8', 0.88, 0.88]]) {   // (both of them, right in its path)
      const X0 = W * tx, hitQ = clamp((tipX - X0) / 300, 0, 1);
      bvFig(k, X0 + hitQ * 140, H * ty - hitQ * 40, 2.6, -1, hitQ > 0 ? IP.hurt : BVQ.block, T, { rot: hitQ * 0.9 }); }
    bvShot(h.x, h.y, tipX, h.y, p.col || BVC.blue, (p.big ? 70 : 40) * (1 + 0.1 * Math.sin(T * 50)), T);
    if (p.targets) for (const [k, tx, ty] of [['A7', 0.74, 0.84], ['A8', 0.88, 0.88]]) { const X0 = W * tx, hitQ = clamp((tipX - X0) / 300, 0, 1);   // (swallowed - just their shapes left in the light)
      if (hitQ > 0) { bvFig(k, X0 + hitQ * 140, H * ty - hitQ * 40, 2.6, -1, IP.hurt, T, { rot: hitQ * 0.9, tint: '#3a1c04', alpha: 0.7 * hitQ }); bvBlast(X0 + hitQ * 140, H * ty - 120, 60 + 140 * hitQ, BVC.gold, T, 0.6); } }
    iFlash(p.col || BVC.blue, 0.15);
  },
  beamBack: (t, u, T, p) => {   // FROM BEHIND HIM: the beam tearing away from his hand toward them
    bvBg(p.bg || 'dark', T); if (p.city) bvCity(H * 0.66, '#0c1020');
    const s = p.close ? 6 : 4, X = W * (p.close ? 0.2 : 0.25), Y = H * (p.close ? 1.25 : 1.05), pz = IP.palm, w = bvW(p.who), col = p.col || BVC.blue;
    const h = bvSkin(w, () => iHand(w.ch, X, Y, s, 1, pz)), vx = W * 0.85, vy = H * 0.45, wob = 1 + 0.08 * Math.sin(T * 47);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const [k, c, a] of [[1.6, col, 0.35], [1, col, 0.8], [0.45, '#ffffff', 1]]) { ctx.globalAlpha = a; ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(h.x, h.y - 70 * k * wob); ctx.lineTo(vx, vy - 12 * k); ctx.lineTo(vx, vy + 12 * k); ctx.lineTo(h.x, h.y + 70 * k * wob); ctx.fill(); }
    ctx.restore(); bvBlast(vx, vy, 60, col, T, 0.8);
    bvFig(p.who, X, Y, s, 1, pz, T); iGlow(h.x, h.y, 120, col, 0.9);
  },
  pillar: (t, u, T, p) => {   // A PILLAR OF LIGHT standing up out of the city (down: crashing down INTO it), a gold burst where it meets the ground
    bvDark(T); if (p.ruins) bvRuins(T, {}); bvCity(H * 0.8, '#05060c');
    const col = p.col || BVC.gold, k = clamp(u * 2, 0, 1), top = p.down ? lerp(-OY, -OY, k) : lerp(H * 0.8, -OY, iEase.out(k)), bot = p.down ? lerp(-OY, H * 0.8, iEase.out(k)) : H * 0.8;
    bvShot(W / 2, top, W / 2, bot, col, 60 + 10 * Math.sin(T * 40), T);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 30; i++) { const an = -Math.PI / 2 + (ih(i, 7421) - 0.5) * 2.6, L = 200 + ih(i, Math.floor(T * 12)) * 500 * k; ctx.globalAlpha = 0.3; ctx.fillStyle = i % 2 ? '#ffd860' : '#ffffff';
      ctx.beginPath(); ctx.moveTo(W / 2, H * 0.8); ctx.lineTo(W / 2 + Math.cos(an - 0.04) * L, H * 0.8 + Math.sin(an - 0.04) * L); ctx.lineTo(W / 2 + Math.cos(an + 0.04) * L, H * 0.8 + Math.sin(an + 0.04) * L); ctx.fill(); }
    ctx.restore(); iGlow(W / 2, H * 0.8, 260 + 200 * k, '#ffd060', 0.8); iMotes(40, '#ffe080', 0.7, T, 7422, 60, -160, 3);
  },
  split: (t, u, T, p) => {   // SPLIT SCREEN: the two of them, lit from below by what they're firing
    bvFireBg(T);
    for (const [k, x0, x1, f] of [['A8', -OX, W / 2, 1], ['A7', W / 2, W + OX, -1]]) { ctx.save(); ctx.beginPath(); ctx.rect(x0, -OY, x1 - x0, SH); ctx.clip(); bvFireBg(T);
      bvFace(k, T, { s: 8.5, hx: (x0 + x1) / 2, hy: H * 0.45, face: f, vig: false, shout: p.shout }); iGlow((x0 + x1) / 2, H * 1.0, 360, p.glow || '#ffb040', 0.7 + 0.2 * Math.sin(T * 30)); ctx.restore(); }
    ctx.fillStyle = '#000'; ctx.fillRect(W / 2 - 3, -OY, 6, SH);
  },
  beamsIn: (t, u, T, p) => {   // BOTH THEIR BLASTS, coming straight at us
    bvDark(T); const k = iEase.in(u);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const sx of [0.42, 0.58]) { const x0 = W * sx, y0 = H * 0.3, w = 20 + 600 * k;
      for (const [m, c, a] of [[1.4, '#ffb040', 0.35], [1, '#ffd060', 0.7], [0.4, '#ffffff', 1]]) { ctx.globalAlpha = a; ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x0 - 8 * m, y0); ctx.lineTo(x0 + 8 * m, y0); ctx.lineTo(W / 2 + w * m, H + OY); ctx.lineTo(W / 2 - w * m, H + OY); ctx.fill(); } }
    ctx.restore(); for (const sx of [0.42, 0.58]) bvBlast(W * sx, H * 0.3, 30, '#ffd060', T); iFlash('#fff6d0', (u - 0.7) * 3);
  },
  dome: (t, u, T, p) => {   // THE DOME OF LIGHT swallowing the city
    bvDark(T); const k = iEase.out(u), R = 120 + 900 * k, cx = W / 2, cy = H * 0.84;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R); g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, p.gold ? '#ffe070' : '#ffc040'); g.addColorStop(0.85, '#ff8a1a'); g.addColorStop(1, 'rgba(255,90,20,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#ff9a2a'; for (let i = 0; i < 24; i++) { const x = cx + (ih(i, 7431) - 0.5) * R * 1.8, h = 40 + ih(i, Math.floor(T * 10) + i) * 120; ctx.beginPath(); ctx.moveTo(x - 20, cy); ctx.lineTo(x, cy - h); ctx.lineTo(x + 20, cy); ctx.fill(); }   // the flames along its foot
    bvCity(cy, 'rgba(10,6,4,0.85)'); iFlash('#ffffff', 0.9 - u * 4); iMotes(50, '#ffe080', 0.8, T, 7432, 80, -200, 4);
  },
  hover: (t, u, T, p) => {   // HE COMES DOWN OUT OF THE SKY, the aura blazing - and the two of them look up at him from the rooftops
    bvDay(T); const y = lerp(H * 0.2, H * 0.32, iEase.out(u));
    if (p.who === 'T') iAura(W / 2, y, 1.5, '#e8f4ff', T, 0.7, { tall: 1.3, wide: 1.1, sparks: 4 }); bvFig(p.who || 'TS', W / 2, y + Math.sin(T * 3) * 6, 1.5, -1, BVP.hover, T);
    ctx.fillStyle = '#cfd9e2'; ctx.fillRect(W * 0.12, H * 0.62, 180, H); ctx.fillRect(W * 0.72, H * 0.58, 180, H);
    bvFig('A8', W * 0.12 + 70, H * 0.62, 1.6, 1, IP.stand, T); bvFig('A7', W * 0.72 + 110, H * 0.58, 1.6, -1, IP.cross, T);
  },
  hit: (t, u, T, p) => {   // ONE HIT: a closes in and lands on b - the flash, b knocked flying
    bvBg(p.bg || 'day', T); const s = p.big ? 4.4 : 3.2, hp = 0.35, f = p.dir || 1, k = clamp(u / hp, 0, 1), after = clamp((u - hp) / (1 - hp), 0, 1), gy = H * 0.88;
    const xb = W / 2 + f * (60 + after * 520), xa = lerp(W / 2 - f * 520, W / 2 - f * 80, iEase.out(k)) + f * after * 60;
    bvFig(p.b, xb, gy - after * 60, s, -f, u < hp ? IP.ready : IP.hurt, T, { rot: after * 0.8 * f });
    bvFig(p.a, xa, gy, s, f, u < hp ? (k < 0.7 ? IP.windup : IP.punch) : IP.punch, T);
    if (u >= hp) { const q = (u - hp) * 4; bvBlast(W / 2 + f * 40, gy - 90 * s * 0.6, 60 + 80 * q, p.col || '#ffffff', T, Math.max(0, 1 - q)); iFlash('#ffffff', 0.6 - q * 2); }
    if (u < hp) iSpeedLines(W / 2, H / 2, 30, '#ffffff', 0.25, 200, T, 7441);
  },
  blast: (t, u, T, p) => {   // A KI BLAST from a's hand, straight into b - and it goes off on them
    bvBg(p.bg || 'day', T); const s = 2.8, f = p.dir || 1, gy = H * 0.88, XA = W / 2 - f * 380, XB = W / 2 + f * 380, pz = IP.palm, w = bvW(p.a), col = p.col || (p.a.startsWith('A') ? '#ffb040' : BVC.gold);
    bvFig(p.b, XB, gy, s, -f, u < 0.5 ? IP.ready : IP.hurt, T); bvFig(p.a, XA, gy, s, f, pz, T);
    const h = bvSkin(w, () => iHand(w.ch, XA, gy, s, f, pz)), q = clamp(u / 0.5, 0, 1);
    if (q < 1) { const bx = lerp(h.x, XB, q); bvShot(bx - f * 90, h.y, bx, h.y, col, 14, T); bvBlast(bx, h.y, 28, col, T); }
    else { const z = (u - 0.5) * 2; bvBlast(XB, gy - 50 * s, 80 + 220 * iEase.out(z), col, T, 1 - z * 0.6); iFlash('#ffffff', 0.5 - z * 2); }
  },
  rush: (t, u, T, p) => {   // FLAT OUT across the frame - afterimages behind him, the air streaking past
    bvBg(p.bg || 'day', T); iFill('rgba(255,255,255,0.12)'); const f = p.dir || 1, x = W / 2 + f * lerp(-700, 500, u), y = H * 0.5 + Math.sin(T * 9) * 8;
    iStreaks(f > 0 ? Math.PI : 0, 30, '#ffffff', 0.45, T, 7451, 520, 3);
    for (let g = 4; g >= 1; g--) bvFig(p.a, x - f * g * 90, y, 2.6, f, BVP.fly, T, { alpha: 0.2 - g * 0.04, aura: false });
    bvFig(p.a, x, y, 2.6, f, BVP.fly, T);
  },
  aura: (t, u, T, p) => {   // POWERING UP where he stands: the aura roaring up round him, the ground breaking under his feet
    bvBg(p.bg || 'day', T); const s = p.close ? 6 : 3.6, y = H * (p.close ? 1.25 : 0.92), sh = (ih(Math.floor(T * 30), 71) - 0.5) * 6;
    ctx.save(); ctx.translate(sh, 0);
    if (p.col) iAura(W / 2, y, s, p.col, T, 1.1, { tall: 1.6, wide: 1.4, sparks: 12 });
    bvFig(p.who, W / 2, y, s, p.face || 1, BVP.fist, T, { auraA: 1.1 });
    ctx.fillStyle = 'rgba(90,80,60,0.85)'; for (let i = 0; i < 12; i++) { const ph = (T * (0.6 + ih(i, 7461)) + ih(i, 7462)) % 1; ctx.beginPath(); ctx.arc(W / 2 + (ih(i, 7463) - 0.5) * 600, y - ph * H * 0.6, 5 + ih(i, 7464) * 10, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  },
  crash: (t, u, T, p) => {   // SLAMMED INTO A TOWER: he hits the wall, it caves in round him - he hangs there... then drops to the street
    bvDay(T); const wx = W * 0.6, gy = H * 0.9, wy = H * 0.42, s = 2.6;
    ctx.fillStyle = '#dfe7ee'; ctx.fillRect(wx, -OY, W, gy - -OY + 4); ctx.fillStyle = 'rgba(60,110,170,0.4)'; for (let r = 0; r < 12; r++) for (let c = 0; c < 4; c++) if (-OY + 20 + r * 60 < gy - 30) ctx.fillRect(W * 0.63 + c * 90, -OY + 20 + r * 60, 50, 30);
    const hit = 0.22, k = clamp(u / hit, 0, 1), fall = clamp((u - 0.45) / 0.33, 0, 1), down = u >= 0.78;
    if (u > hit) {   // the crater in the wall, and the cracks running out of it
      ctx.fillStyle = 'rgba(90,96,110,0.7)'; ctx.beginPath(); ctx.ellipse(wx + 6, wy - 40, 40, 110, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#4a5260'; ctx.lineWidth = 4; for (let i = 0; i < 9; i++) { const an = (i / 9) * 6.283; ctx.beginPath(); ctx.moveTo(wx, wy - 40); ctx.lineTo(wx + Math.cos(an) * 60 + Math.abs(Math.cos(an)) * 120, wy - 40 + Math.sin(an) * 180); ctx.stroke(); } }
    let x, y, rot;
    if (u < hit) { x = lerp(W * 0.1, wx - 30, iEase.in(k)); y = wy + 60; rot = 1.2; bvGhosts(p.who, x - 260, y, x, y, s, -1, IP.hurt, T, 4, { rot: 1.2 }); }
    else if (u < 0.45) { x = wx - 30 + Math.sin(T * 50) * 2; y = wy + 60; rot = 1.2; }   // (stuck in it)
    else { x = wx - 30 - fall * 70; y = lerp(wy + 60, gy + 43 * s, iEase.in(fall)); rot = lerp(1.2, Math.PI / 2, fall); }   // (peeling off - down to the ground)
    if (u > 0.45 && !down) { ctx.fillStyle = '#8a909c'; for (let i = 0; i < 10; i++) { const q = clamp(fall * 1.2 - ih(i, 7481) * 0.3, 0, 1); ctx.fillRect(wx - 20 - ih(i, 7482) * 90, lerp(wy - 80 + ih(i, 7483) * 80, gy - 8, q * q), 8 + ih(i, 7484) * 14, 8 + ih(i, 7485) * 10); } }   // (rubble coming down with him)
    bvFig(p.who, x, y, s, -1, IP.hurt, T, { rot });
    if (u > hit && u < 0.6) { const q = (u - hit) / 0.38; ctx.fillStyle = `rgba(200,200,190,${0.6 * (1 - q)})`; for (let i = 0; i < 10; i++) { ctx.beginPath(); ctx.arc(wx - ih(i, 7471) * 300 * q, wy + (ih(i, 7472) - 0.5) * 300, 40 + 80 * q, 0, Math.PI * 2); ctx.fill(); } iFlash('#ffffff', 0.5 - q * 3); }
    bvDust(x + 40, gy + 6, (u - 0.78) / 0.22, 1.8);
  },
  crater: (t, u, T, p) => {   // AT THE BOTTOM OF THE CRATER, in the rubble
    bvBg('dust', T); ctx.fillStyle = '#4a463c'; ctx.beginPath(); ctx.ellipse(W / 2, H * 0.78, 520, 120, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#2e2b24'; ctx.beginPath(); ctx.ellipse(W / 2, H * 0.8, 400, 80, 0, 0, Math.PI * 2); ctx.fill();
    bvFig(p.who, W / 2 + 40, H * 0.8 + 44 * 2.4 * 0.98, 2.4, -1, BVP.lie, T, { rot: -Math.PI / 2 + 0.2 });
    ctx.fillStyle = '#6a6458'; for (let i = 0; i < 16; i++) { ctx.beginPath(); ctx.arc(W / 2 + (ih(i, 7481) - 0.5) * 800, H * (0.72 + ih(i, 7482) * 0.15), 10 + ih(i, 7483) * 25, 0, Math.PI * 2); ctx.fill(); }
  },
  overhead: (t, u, T, p) => {   // BOTH HANDS UP: a ball of gold light swelling over his head, rays bursting out of it (back: seen from behind, a silhouette)
    bvBg(p.close ? 'gold' : 'day', T); if (!p.close) iFill(`rgba(255,180,60,${0.2 + 0.4 * u})`);
    const s = p.close ? 5.5 : 3.4, X = W / 2, Y = H * (p.close ? 1.2 : 0.95), w = bvW(p.who), h = bvSkin(w, () => iHand(w.ch, X, Y, s, 1, BVP.overhead)), r = 30 + (p.rmax ?? 110) * iEase.out(u);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 28; i++) { const an = ih(i, 7491) * 6.283 + T * 0.6, L = r * (3 + ih(i, Math.floor(T * 14)) * 4); ctx.globalAlpha = p.rays ?? 0.3; ctx.fillStyle = i % 2 ? '#ffe080' : '#ffffff';
      ctx.beginPath(); ctx.moveTo(h.x, h.y - r * 0.6); ctx.lineTo(h.x + Math.cos(an - 0.025) * L, h.y - r * 0.6 + Math.sin(an - 0.025) * L); ctx.lineTo(h.x + Math.cos(an + 0.025) * L, h.y - r * 0.6 + Math.sin(an + 0.025) * L); ctx.fill(); } ctx.restore();
    bvFig(p.who, X, Y, s, 1, BVP.overhead, T, p.back ? { tint: '#1a1008', aura: false } : {});
    bvBlast(h.x, h.y - r * 0.6, r, BVC.gold, T);
  },
  finish: (t, u, T, p) => {   // IT'S OVER: white, burning down to gold
    iFill('#fffaf0'); iFlash('#ffd060', u * 0.5); iMotes(40, '#ffb040', 0.6 * u, T, 7501, 40, -80, 4);
    const a = clamp((u - 0.15) / 0.2, 0, 1) * clamp((1 - u) / 0.25, 0, 1);
    ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `italic 900 120px "Arial Black", Impact, sans-serif`; ctx.lineWidth = 12; ctx.strokeStyle = '#7a3a06'; ctx.fillStyle = '#ffb81a';
    ctx.strokeText('FINISH', W / 2, H / 2); ctx.fillText('FINISH', W / 2, H / 2); ctx.restore();
  },
  calm: (t, u, T, p) => {   // HE STANDS THERE IN THE SKY - and powers down, the gold going out of his hair
    bvSky(T); const off = t >= (p.at ?? 1.8), k = off ? clamp((t - (p.at ?? 1.8)) / 0.5, 0, 1) : 0;
    bvFig(off ? 'T' : 'TS', W / 2, H * 1.3, 5.5, 1, IP.ready, T, { auraA: 0.9 });
    if (off) iFlash('#ffffff', 0.8 - k * 1.6);
  },
  hoverWide: (t, u, T, p) => {   // FAR OFF, alone, high over the mountains - the world they took, his to look after now
    bvSky(T); bvFig('T', W / 2, H * 0.48 + Math.sin(T * 1.6) * 5, 1.3, 1, BVP.hover, T); iFlash('#000', (u - 0.8) * 5);
  },
};

// ============================================================================
// THE NEW SHOTS: the walk to Lance's body, the THREE-WAY BEAM STRUGGLE, Lance Jr's real FIGHT, and the past bleeding
// into the present (the struggle flashing through Lance Jr's Masenko)
// ============================================================================
const bvMv = (ch, key, which = 'strike') => { const m = CHARACTERS[ch] && CHARACTERS[ch].moves[key]; return (m && (m[which] || m.strike)) || IP.stand; };
const BVQ = {
  block: pose({ lean: -0.12, bob: -8, armA: [2.3, -2.3], armB: [2.0, -2.1], legA: [0.6, 0.4], legB: [-0.6, 0.3] }),
  duck: pose({ lean: 0.6, bob: -26, armA: [0.9, -1.4], armB: [0.5, -1.4], legA: [1.25, 1.5], legB: [-0.6, 1.3] }),
  split: pose({ lean: 0, bob: -22, legA: [1.65, 0.05], legB: [-1.65, 0.05], armA: [2.5, -0.3], armB: [-2.5, 0.3] }),
  dodge: pose({ lean: -0.7, bob: -6, armA: [-0.6, -0.5], armB: [-0.9, -0.4], legA: [0.95, 0.3], legB: [-0.2, 0.5] }),
  palmsDown: pose({ lean: 0.15, bob: 0, armA: [1.0, 0], armB: [0.85, 0.05], legA: [0.3, 0.5], legB: [-0.2, 0.75] }),
  grab: pose({ lean: 0.25, bob: -8, armA: [1.5, -0.3], armB: [1.35, -0.4], legA: [0.75, 0.4], legB: [-0.6, 0.3] }),
  slam: pose({ lean: 0.5, bob: 0, legA: [-0.4, 0.3], legB: [-0.9, 0.6], armA: [2.9, -0.2], armB: [2.7, -0.1] }),
  throw: pose({ lean: 0.4, bob: -10, armA: [1.9, 0], armB: [-0.8, -0.5], legA: [0.9, 0.4], legB: [-0.8, 0.3] }),
  fireDown: pose({ lean: 0.2, bob: 0, armA: [0.55, 0], armB: [0.42, 0.04], legA: [0.25, 0.5], legB: [-0.2, 0.75] }),   // (palms straight down at him)   // (hovering, both palms down at him)
  kameUp: pose({ lean: -0.04, bob: -14, armA: [3.0, 0.04], armB: [2.92, 0], legA: [0.85, 0.55], legB: [-0.85, 0.35] }),   // (straight UP)
  braceUp: pose({ lean: -0.06, bob: -18, armA: [2.85, -0.55], armB: [2.7, -0.45], legA: [0.9, 0.6], legB: [-0.9, 0.4] }),   // (arms crossed over his head, holding it off)     // (the Kamehameha, thrust UP at them)
};
const bvSwing = (ch, key, k, a, b) => iLerpPose(bvMv(ch, key, 'wind'), bvMv(ch, key), iEase.out(clamp((k - a) / (b - a), 0, 1)));
const bvHand = (k, x, y, s, face, pz, arm = 'a') => { const w = bvW(k); return bvSkin(w, () => iHand(w.ch, x, y, s * (w.s || 1), face, bvPz(pz), arm)); };
// a HIT: a white star bursting out of the contact point, a ring, and it's gone (q: 0 -> 1 over the burst)
function bvHitFx(x, y, q, col = '#ffffff', big = 1) {
  if (q < 0 || q > 1) return; const a = 1 - q;
  iGlow(x, y, (40 + 90 * q) * big, col, a);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#ffffff'; ctx.globalAlpha = a;
  for (let i = 0; i < 10; i++) { const an = ih(i, Math.floor(x + y)) * 6.283, L = (50 + 120 * q) * big * (0.6 + ih(i, 91) * 0.8), w = 0.09;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(an - w) * L * 0.3, y + Math.sin(an - w) * L * 0.3); ctx.lineTo(x + Math.cos(an) * L, y + Math.sin(an) * L); ctx.lineTo(x + Math.cos(an + w) * L * 0.3, y + Math.sin(an + w) * L * 0.3); ctx.fill(); }
  ctx.restore(); iRing(x, y, (16 + 130 * q) * big, 9 * a + 1, '#ffffff', a);
}
function bvGhosts(k, x0, y0, x1, y1, s, face, pz, T, n = 4, o = {}) {   // AFTERIMAGES strung out behind someone moving fast
  for (let g = n; g >= 1; g--) { const q = g / (n + 1); bvFig(k, lerp(x1, x0, q), lerp(y1, y0, q), s, face, pz, T, { ...o, alpha: 0.32 * (1 - q), aura: false, eyes: false }); }
}
function bvZip(x0, y0, x1, y1, a = 1) {   // the streak a light-speed move leaves
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  for (const [w, c, al] of [[26, '#ffd23f', 0.25], [10, '#fff2b0', 0.6], [3, '#ffffff', 1]]) { ctx.strokeStyle = c; ctx.globalAlpha = al * a; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
  ctx.restore();
}
function bvDust(x, y, q, big = 1) { if (q < 0 || q > 1) return; ctx.save(); ctx.fillStyle = `rgba(210,200,180,${0.55 * (1 - q)})`; for (let i = 0; i < 9; i++) { const d = (i - 4) / 4; ctx.beginPath(); ctx.arc(x + d * (60 + 220 * q) * big, y - 10 - Math.abs(d) * 10 * q, (18 + 40 * q) * big * (1 - Math.abs(d) * 0.4), 0, Math.PI * 2); ctx.fill(); } ctx.restore(); }

// ---------------- LANCE'S BODY: the boy walking up to it in the rain ----------------
BVK.walkTo = (t, u, T, p) => {
  bvRuins(T, {}); iFill('rgba(0,0,10,0.25)');
  const s = 2.6, gy = H * 0.84, bx = W * 0.72, k = iEase.out(clamp(u / 0.88, 0, 1)), x = lerp(W * 0.06, W * 0.5, k), stop = u > 0.88;
  iGlow(bx, gy - 20, 260, '#8fb6d4', 0.25);   // (a little cold light on him)
  bvFig('G', bx, gy + 43 * s, s, 1, BVP.lie, T, { rot: -Math.PI / 2, eyes: false });
  ctx.fillStyle = '#07050a'; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.ellipse(bx - 260 + ih(i, 7601) * 560, gy + 6, 30 + ih(i, 7602) * 40, 12, 0, Math.PI, 0); ctx.fill(); }
  ctx.fillStyle = 'rgba(8,6,10,0.9)'; ctx.fillRect(-OX, gy + 4, SW, H);
  const pz = stop ? iLerpPose(bvWalk(T * 0.5, 0.5), { ...IP.stand, lean: 0.25 }, clamp((u - 0.88) / 0.08, 0, 1)) : { ...bvWalk(T * 0.5 * (1 - k * 0.5), 0.5), lean: 0.2 };
  bvFig('K', x, gy, s, 1, pz, T);
  bvRain(T, 0.55); iVignette(0.55);
};

// ---------------- THE THREE-WAY BEAM STRUGGLE ----------------
// LANCE on the ground, the two of them HOVERING above him: his Kamehameha goes UP, their blasts come DOWN, and the
// three beams meet at one point (k: where - 0 at his hands, 1 at theirs). view: 'wide' / 'low' (behind him) / 'close'
// THEIR BEAM, on its way down: fired at 56.97, and only halfway to him when he lets the Kamehameha go at 79.63
// (k measured from his hands: 1 = still in theirs, 0.5 = halfway down)
const bvTip = T => lerp(0.95, 0.5, clamp((T - 56.97) / (79.63 - 56.97), 0, 1));   // (a slow, steady fall - HALFWAY down by the time he fires)
const BV_TFACE = { A7: 1, A8: -1 };   // (A7 on the left, A8 on the right - turned in toward each other)
const BV_TRIO = {
  wide: { L: [0.5, 1.0, 1.5], A7: [0.455, 0.14, 0.92], A8: [0.545, 0.14, 0.92] },
  low: { L: [0.5, 1.22, 2.7], A7: [0.47, 0.085, 0.66], A8: [0.53, 0.085, 0.66] },
};
function bvTrioPts(view, pzL) {
  const V = BV_TRIO[view === 'low' ? 'low' : 'wide'], P = {};
  for (const key of ['L', 'A7', 'A8']) { const [x, y, s] = V[key]; P[key] = { x: W * x, y: H * y, s }; }
  P.hL = bvHand('G', P.L.x, P.L.y, P.L.s, 1, pzL);
  const hB = bvHand('G', P.L.x, P.L.y, P.L.s, 1, pzL, 'b'); P.hL = { x: (P.hL.x + hB.x) / 2, y: (P.hL.y + hB.y) / 2 };
  for (const key of ['A7', 'A8']) { const a = bvHand(key, P[key].x, P[key].y, P[key].s, BV_TFACE[key], BVQ.fireDown), b = bvHand(key, P[key].x, P[key].y, P[key].s, BV_TFACE[key], BVQ.fireDown, 'b'); P['h' + key] = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
  P.M = { x: (P.hA7.x + P.hA8.x) / 2, y: (P.hA7.y + P.hA8.y) / 2 };
  return P;
}
function bvStruggle(view, k, T, o = {}) {
  const tipK = o.tipK, charge = o.charge, pzL = o.pzL || (charge ? bvMv('LANCE', 'neutralRanged', 'wind') : BVQ.kameUp), P = bvTrioPts(view, pzL), ext = o.ext ?? 1, who = o.lance || 'GS', solo = o.solo;
  const X = { x: lerp(P.hL.x, P.M.x, k), y: lerp(P.hL.y, P.M.y, k) }, zoom = view === 'close';
  ctx.save();
  if (zoom) { ctx.translate(W / 2, H / 2); ctx.scale(2.6, 2.6); ctx.translate(-X.x, -X.y); }
  bvRuins(T, {}); iFill(`rgba(0,0,20,${charge ? 0.3 : 0.45})`);
  if (!charge) { iGlow(X.x, X.y, 520, '#d8e8ff', 0.35 + 0.1 * Math.sin(T * 30)); }
  const sh = charge ? 2 : 6, j = (ih(Math.floor(T * 40), 7701) - 0.5) * sh;
  ctx.fillStyle = 'rgba(70,60,60,0.9)'; for (let i = 0; i < 18; i++) { const ph = (T * (0.4 + ih(i, 7702) * 0.6) + ih(i, 7703)) % 1; ctx.beginPath(); ctx.arc(P.L.x + (ih(i, 7704) - 0.3) * 700, P.L.y - ph * H * 0.7, 3 + ih(i, 7705) * 9, 0, Math.PI * 2); ctx.fill(); }   // the ground coming apart under him
  if (who === 'GS') iAura(P.L.x + j, P.L.y, P.L.s, BVC.gold, T, 1, { tall: 1.5, wide: 1.3, sparks: 10 });
  bvFig(who, P.L.x + j, P.L.y, P.L.s, 1, pzL, T, { aura: false, eyes: false });
  for (const key of ['A7', 'A8']) { iAura(P[key].x, P[key].y, P[key].s, key === 'A7' ? '#3a2a4a' : '#e8e8f0', T, 0.6, { tall: 1.3, wide: 1.1, sparks: 3 }); bvFig(key, P[key].x - j * 0.5, P[key].y, P[key].s, BV_TFACE[key], BVQ.fireDown, T); }
  if (charge) {   // THE CHARGE: the blue ball swelling at his hip, theirs swelling in their palms
    const c = o.c ?? 1; if (!solo) { iGlow(P.hL.x, P.hL.y, 160 * (0.4 + c), BVC.blue, 0.8); r10Ball(P.hL.x, P.hL.y, (22 + 40 * c) * P.L.s / 2.3, 'blue', T); }
    if (tipK === undefined) for (const key of ['A7', 'A8']) bvBlast(P['h' + key].x, P['h' + key].y, (8 + 20 * c) * P[key].s / 1.8, '#ffa030', T, clamp(c * 1.5, 0, 1));
    else { const Xt = { x: lerp(P.hL.x, P.M.x, tipK), y: lerp(P.hL.y, P.M.y, tipK) };   // (their beam, still coming)
      for (const key of ['A7', 'A8']) { const h = P['h' + key]; iBeam(h.x, h.y, Xt.x, Xt.y, '#ffa030', 18, T + 1); }
      bvBlast(Xt.x, Xt.y, 46 + 6 * Math.sin(T * 30), '#ffa030', T); iGlow(Xt.x, Xt.y, 200, '#ffd890', 0.6); }
  } else {
    const wL = 30 * (view === 'low' ? 1.8 : 1) * (1 + 0.15 * Math.sin(T * 37)), wA = 18 * (view === 'low' ? 0.8 : 1);
    const end = (h) => ({ x: lerp(h.x, X.x, ext), y: lerp(h.y, X.y, ext) });
    if (!solo) { const eL = { x: lerp(P.hL.x, X.x, o.extL ?? ext), y: lerp(P.hL.y, X.y, o.extL ?? ext) }; iBeam(P.hL.x, P.hL.y, eL.x, eL.y, BVC.blue, wL, T); }
    for (const key of ['A7', 'A8']) { const h = P['h' + key], e = end(h); iBeam(h.x, h.y, e.x, e.y, '#ffa030', wA, T + 1); }
    if (ext >= 1 && (o.extL ?? 1) >= 1) {   // WHERE THEY MEET: half blue, half orange, lightning spitting off it, rings pulsing out
      const R = (view === 'low' ? 60 : 46) * (1 + 0.12 * Math.sin(T * 41)), ax = Math.atan2(P.M.y - P.hL.y, P.M.x - P.hL.x);
      iGlow(X.x - Math.cos(ax) * R * 0.4, X.y - Math.sin(ax) * R * 0.4, R * 2.4, solo ? '#ffd890' : BVC.blue, 0.9);
      iGlow(X.x + Math.cos(ax) * R * 0.4, X.y + Math.sin(ax) * R * 0.4, R * 2.4, '#ff9a20', 0.9);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 22; i++) { const side = i % 2 ? 1 : -1, an = ax + Math.PI / 2 * side + (ih(i, Math.floor(T * 20)) - 0.5) * 1.2, L = R * (1.5 + ih(i, Math.floor(T * 20) + 3) * 3.5);
        ctx.strokeStyle = i % 3 ? '#fff2b0' : '#bfe8ff'; ctx.globalAlpha = 0.7; ctx.lineWidth = 2 + ih(i, 7706) * 3; ctx.beginPath(); ctx.moveTo(X.x, X.y); ctx.lineTo(X.x + Math.cos(an) * L, X.y + Math.sin(an) * L); ctx.stroke(); }   // the sparks spraying off its sides
      ctx.restore();
      for (let i = 0; i < 4; i++) { if (ih(i, Math.floor(T * 16)) < 0.4) continue; const an = ih(i, Math.floor(T * 16) + 9) * 6.283, L = R * (2 + ih(i, 7707) * 2); iBolt(X.x, X.y, X.x + Math.cos(an) * L, X.y + Math.sin(an) * L, i % 2 ? '#bfe8ff' : '#ffd890', 3, Math.floor(T * 16) * 7 + i); }
      for (let i = 0; i < 3; i++) { const q = ((T * 2.4 + i / 3) % 1); iRing(X.x, X.y, R + q * R * 5, 6 * (1 - q), '#ffffff', 0.6 * (1 - q)); }
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(X.x, X.y, R * 0.75, 0, Math.PI * 2); ctx.fill();
      if (o.flash) iFlash('#ffffff', o.flash);
    }
  }
  ctx.restore();
  if (!charge) iSpeedLines(W / 2, H / 2, 30, '#ffffff', 0.12, 300, T, 7708);
  iVignette(0.45);
}
BVK.aboveCharge = (t, u, T, p) => bvStruggle(p.view || 'wide', 0.5, T, { charge: true, solo: true, c: iEase.out(u), lance: 'G', pzL: { ...BVP.beat, lean: -0.35 } });
BVK.downBeam = (t, u, T, p) => bvStruggle(p.view || 'wide', bvTip(T), T, { solo: true, lance: p.lance || 'G', pzL: p.lance === 'GS' ? { ...IP.ready, lean: -0.25 } : { ...BVP.beat, lean: -0.35 } });   // (their beam on its way down - he looks up at it)
BVK.kameCharge = (t, u, T, p) => bvStruggle('wide', 0.5, T, { charge: true, c: iEase.out(u), tipK: bvTip(T) });
BVK.kameFire = (t, u, T, p) => { const e = iEase.io(clamp(u / 0.3, 0, 1)); bvStruggle(p.view || 'wide', 0.5, T, { extL: e, flash: u > 0.3 ? Math.max(0, 0.9 - (u - 0.3) * 6) : 0 }); };   // (his beam races up to meet theirs, halfway)
BVK.struggle = (t, u, T, p) => bvStruggle(p.view || 'wide', lerp(p.k0 ?? 0.5, p.k1 ?? 0.5, iEase.io(u)), T);
// THE PAST, flashing through: the struggle as a MEMORY - washed out, cold, edges burning white
BVK.memory = (t, u, T, p) => {
  bvStruggle(p.view || 'wide', p.k ?? 0.5, T);
  ctx.save(); ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = 'rgba(128,128,128,0.75)'; ctx.fillRect(-OX, -OY, SW, SH); ctx.restore();
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = '#9ab8d8'; ctx.fillRect(-OX, -OY, SW, SH); ctx.restore();
  iVignette(0.75, '255,255,255'); iFlash('#ffffff', 0.5 - u * 2);
  ctx.save(); ctx.globalAlpha = 0.15; ctx.fillStyle = '#ffffff'; for (let i = 0; i < 40; i++) ctx.fillRect(-OX + ih(i, Math.floor(T * 24)) * SW, -OY, 1 + ih(i, 7711) * 2, SH); ctx.restore();   // (film scratches)
};
// BOTH AT ONCE: the present shot, with the past laid over it (a double exposure)
BVK.echo = (t, u, T, p) => {
  BVK[p.now](t, u, T, p);
  ctx.save(); ctx.globalAlpha = 0.38 + 0.12 * Math.sin(T * 9); ctx.globalCompositeOperation = 'screen';
  ctx.translate(W / 2, H / 2); ctx.scale(1.08, 1.08); ctx.translate(-W / 2, -H / 2); bvStruggle(p.view || 'wide', p.k ?? 0.5, T); ctx.restore();
};

// ---------------- THE FIGHT: Lance Jr against both of them ----------------
// every brawl shot is a string of EXCHANGES picked from this pool (never one of the last few again), cut fast, each its
// own little shot - with real hit sparks, afterimages, blocks, dodges, launches and throws.  e: f = which way Jr faces,
// a = who he's on, b = the other one
const BVB = {
  combo: { d: 1.0, hits: [0.16, 0.34, 0.52, 0.78], f(k, T, e) {
    const s = 2.6, gy = H * 0.88, f = e.f, h = this.hits, mv = ['jab', 'jab2', 'kick1', 'highKick'];
    let n = 0; for (const x of h) if (k >= x) n++;
    const i = Math.min(3, n), pz = k < h[0] - 0.12 ? IP.ready : bvSwing('LANCEJR', mv[Math.min(3, i)], k, h[Math.min(3, i)] - 0.12, h[Math.min(3, i)]);
    const last = k >= h[3] ? (k - h[3]) / (1 - h[3]) : 0, xJ = W / 2 - f * 120 + f * 38 * Math.min(n, 3) + f * last * 60;
    const xT = W / 2 + f * 40 + f * 40 * Math.min(n, 3) + f * iEase.out(last) * 760, yT = gy - Math.sin(Math.min(1, last) * Math.PI * 0.55) * 220;
    bvFig(e.b, W / 2 + f * 420, gy, 2.1, -f, IP.ready, T, { alpha: 0.9 });   // (the other one, coming in)
    if (last > 0) bvGhosts(e.a, xT - f * 200, yT + 30, xT, yT, s, -f, IP.hurt, T, 3, { rot: f * last * 2.4 });
    bvFig(e.a, xT, yT, s, -f, n ? IP.hurt : IP.ready, T, { rot: f * last * 2.4 + (n && !last ? -f * 0.12 : 0) });
    bvFig(e.j, xJ, gy, s, f, pz, T, { auraA: 0.6 });
    for (let j = 0; j < 4; j++) bvHitFx(W / 2 + f * (8 + 40 * j), gy - (j > 1 ? 72 : 60) * s, (k - h[j]) * this.d / 0.2, j === 3 ? BVC.gold : '#ffffff', j === 3 ? 1.7 : 1);
  } },
  vanish: { d: 0.85, hits: [0.66], f(k, T, e) {
    const s = 2.6, gy = H * 0.88, f = e.f, xT = W / 2 + f * 60;
    const look = k > 0.38 ? -f : -f, gone = k > 0.28 && k < 0.44;
    const after = k > 0.66 ? (k - 0.66) / 0.34 : 0, tx = xT - f * iEase.out(after) * 700, ty = gy - Math.sin(after * 2) * 120;
    bvFig(e.a, tx, ty, s, k > 0.42 && k < 0.66 ? f : look, after ? IP.hurt : (k > 0.3 ? IP.ready : bvSwing('COLBALIAS', 'jab', k, 0.1, 0.28)), T, { rot: -f * after * 2 });
    if (k < 0.28) { const x = lerp(W / 2 - f * 420, xT - f * 120, iEase.in(k / 0.28)); bvGhosts(e.j, x - f * 200, gy, x, gy, s, f, bvMv('LANCEJR', 'dashAttack', 'wind'), T, 4); bvFig(e.j, x, gy, s, f, bvMv('LANCEJR', 'dashAttack', 'wind'), T); }
    else if (gone) { const q = (k - 0.28) / 0.16; bvFig(e.j, xT - f * 120, gy, s, f, IP.ready, T, { alpha: 1 - q * 2, aura: false }); bvZip(xT - f * 120, gy - 60 * s, xT + f * 220, gy - 60 * s, 1 - q); iRing(xT - f * 120, gy - 60 * s, 40 + q * 200, 6, '#fff2b0', 1 - q); }
    else { const x = xT + f * 150; if (k < 0.48) iRing(x, gy - 60 * s, 30 + (k - 0.44) * 3000, 8, '#ffffff', 1 - (k - 0.44) * 25);
      bvFig(e.j, x, gy, s, -f, k < 0.52 ? IP.ready : bvSwing('LANCEJR', 'highKick', k, 0.52, 0.66), T); }
    bvHitFx(xT + f * 30, gy - 70 * s, (k - 0.66) * this.d / 0.22, BVC.gold, 1.4);
  } },
  sandwich: { d: 1.05, hits: [0.3, 0.72], f(k, T, e) {
    const s = 2.5, gy = H * 0.88, c = W / 2;
    const out = k > 0.72 ? iEase.out((k - 0.72) / 0.28) : 0;
    const x7 = lerp(c - 380, c - 130, iEase.out(clamp(k / 0.28, 0, 1))) - out * 520, x8 = lerp(c + 380, c + 130, iEase.out(clamp((k - 0.15) / 0.3, 0, 1))) + out * 520;
    bvFig('A7', x7, gy - out * 80, s, 1, out ? IP.hurt : bvSwing('COLBALIAS', 'hellCross', k, 0.12, 0.3), T, { rot: -out * 1.6 });
    bvFig('A8', x8, gy - out * 80, s, -1, out ? IP.hurt : bvSwing('COLBALIAS', 'hookKick', k, 0.35, 0.5), T, { rot: out * 1.6 });
    const pz = k < 0.2 ? IP.ready : k < 0.38 ? BVQ.block : k < 0.58 ? BVQ.duck : iLerpPose(BVQ.duck, BVQ.split, clamp((k - 0.6) / 0.1, 0, 1));
    bvFig(e.j, c, gy, s, k < 0.4 ? -1 : 1, pz, T);
    const bq = (k - 0.3) * this.d / 0.25; if (bq >= 0 && bq < 1) { iGlow(c - 70, gy - 70 * s, 120, BVC.gold, 1 - bq); iEllRing(c - 60, gy - 70 * s, 50 + bq * 40, 1.6, 6, '#fff2b0', 1 - bq); }   // (BLOCKED)
    if (k > 0.45 && k < 0.6) iSpeedLines(c, gy - 80 * s, 14, '#ffffff', 0.2, 60, T, 7721);   // (the kick whistling over his head)
    for (const d of [-1, 1]) bvHitFx(c + d * 150, gy - 50 * s, (k - 0.72) * this.d / 0.2, '#ffffff', 1.2);
  } },
  launch: { d: 1.15, hits: [0.18, 0.7, 0.84], f(k, T, e) {
    const s = 2.2, gy = H * 0.9, f = e.f, xT = W / 2 + f * 50;
    const up = k < 0.18 ? 0 : k < 0.7 ? iEase.out(clamp((k - 0.18) / 0.32, 0, 1)) : 1 - iEase.in(clamp((k - 0.7) / 0.14, 0, 1)), down = k > 0.84;
    const yT = gy - up * 360;
    if (k > 0.7 && !down) bvGhosts(e.a, xT, gy - 360, xT, yT, s, -f, IP.hurt, T, 4);
    bvFig(e.a, xT, down ? gy + 10 : yT, s, -f, k < 0.18 ? IP.ready : IP.hurt, T, { rot: down ? -f * 1.4 : -f * up * 0.9 });
    let xJ = W / 2 - f * 60, yJ = gy, pz;
    if (k < 0.18) pz = bvSwing('LANCEJR', 'upGround', k, 0.04, 0.18);
    else if (k < 0.3) pz = bvMv('LANCEJR', 'upGround');
    else if (k < 0.7) { const q = clamp((k - 0.3) / 0.25, 0, 1); yJ = gy - iEase.out(q) * 440; xJ = lerp(W / 2 - f * 60, xT - f * 20, q); pz = k < 0.58 ? IP.leap : bvSwing('LANCEJR', 'dair', k, 0.58, 0.7); }
    else { const q = clamp((k - 0.7) / 0.25, 0, 1); yJ = gy - 440 + iEase.io(q) * 440; xJ = xT - f * 120; pz = q < 1 ? BVQ.slam : IP.ready; }
    bvFig(e.j, xJ, yJ, s, f, pz, T);
    bvHitFx(xT, gy - 50 * s, (k - 0.18) * this.d / 0.2); bvHitFx(xT, gy - 360 - 40 * s, (k - 0.7) * this.d / 0.2, BVC.gold, 1.5);
    bvDust(xT, gy + 6, (k - 0.84) * this.d / 0.5, 1.6); if (down) { ctx.strokeStyle = '#2a2420'; ctx.lineWidth = 4; for (let i = 0; i < 7; i++) { const an = Math.PI + i / 6 * Math.PI; ctx.beginPath(); ctx.moveTo(xT, gy + 8); ctx.lineTo(xT + Math.cos(an) * 160, gy + 8 - Math.sin(an) * 18); ctx.stroke(); } }
  } },
  zigzag: { d: 1.0, hits: [0.14, 0.34, 0.54, 0.76], f(k, T, e) {
    const s = 2.4, gy = H * 0.88, c = W / 2, h = this.hits, mv = ['jab3', 'kick2', 'sideGround', 'highKick'];
    let n = 0; for (const x of h) if (k >= x) n++;
    const kick = [0, 0]; for (let j = 0; j < 4; j++) if (k >= h[j]) kick[j % 2] += 1;
    const fly = k > h[3] ? (k - h[3]) / (1 - h[3]) : 0;
    bvFig('A7', c - 240 - kick[0] * 30, gy, s, 1, kick[0] ? IP.hurt : IP.ready, T);
    bvFig('A8', c + 240 + kick[1] * 30 + iEase.out(fly) * 500, gy - fly * 100, s, -1, kick[1] ? IP.hurt : IP.ready, T, { rot: fly * 1.8 });
    const j = Math.min(3, n), side = j % 2 ? 1 : -1, x = c + side * 120, prev = c - side * 120, q = clamp((k - (h[j] - 0.12)) / 0.06, 0, 1);
    if (q < 1) { bvZip(prev, gy - 55 * s, x, gy - 55 * s, 1 - q); bvGhosts(e.j, prev, gy, x, gy, s, side, IP.ready, T, 4); }
    bvFig(e.j, lerp(prev, x, q), gy, s, side, bvSwing('LANCEJR', mv[j], k, h[j] - 0.1, h[j]), T);
    for (let i = 0; i < 4; i++) bvHitFx(c + (i % 2 ? 1 : -1) * 200, gy - 62 * s, (k - h[i]) * this.d / 0.18, i === 3 ? BVC.gold : '#ffffff', i === 3 ? 1.5 : 1);
  } },
  fistClash: { d: 0.85, hits: [0.36], big: 22, f(k, T, e) {
    const s = 2.6, gy = H * 0.88, f = e.f, c = W / 2, q = iEase.in(clamp(k / 0.36, 0, 1)), hold = k > 0.36, back = k > 0.78 ? (k - 0.78) / 0.22 : 0;
    const rJ = bvHand(e.j, 0, gy, s, f, IP.punch).x, rA = bvHand(e.a, 0, gy, s, -f, IP.punch).x;
    const xJ = lerp(c - f * 600, c - rJ, q) - f * back * 120 + (hold ? (ih(Math.floor(T * 40), 31) - 0.5) * 6 : 0), xA = lerp(c + f * 600, c - rA, q) + f * back * 120;
    if (!hold) { bvGhosts(e.j, xJ - f * 260, gy, xJ, gy, s, f, IP.punch, T, 4); bvGhosts(e.a, xA + f * 260, gy, xA, gy, s, -f, IP.punch, T, 4); }
    bvFig(e.a, xA, gy, s, -f, IP.punch, T); bvFig(e.j, xJ, gy, s, f, IP.punch, T);
    if (hold) { const w = (k - 0.36) / 0.64, hy = bvHand(e.j, xJ, gy, s, f, IP.punch).y;
      for (let i = 0; i < 3; i++) { const qq = (w * 2 + i / 3) % 1; iRing(c, hy, 30 + qq * 600, 14 * (1 - qq), '#ffffff', 1 - qq); }
      iGlow(c, hy, 160, '#fff2b0', 1 - w * 0.6); bvDust(c, gy + 4, w, 2.4); iSpeedLines(c, hy, 40, '#ffffff', 0.35 * (1 - w), 180, T, 7731); }
  } },
  volley: { d: 1.0, hits: [0.3, 0.5, 0.7], f(k, T, e) {
    const gy = H * 0.9, f = e.f, jx = W / 2 - f * 280, jy = H * 0.5;
    const x7 = W / 2 + f * 120, x8 = W / 2 + f * 330;
    bvFig('A7', x7, gy, 2.3, -f, k > 0.3 ? IP.hurt : BVQ.block, T); bvFig('A8', x8, gy, 2.3, -f, k > 0.5 ? IP.hurt : BVQ.block, T);
    const alt = Math.floor(k * 18) % 2, pz = { ...BVQ.palmsDown, armA: [alt ? 0.9 : 1.25, 0], armB: [alt ? 1.25 : 0.9, 0] };
    bvFig(e.j, jx, jy + Math.sin(T * 4) * 6, 2.3, f, pz, T);
    const h = bvHand(e.j, jx, jy, 2.3, f, pz, alt ? 'a' : 'b');
    for (let i = 0; i < 9; i++) { const q = ((k * 9 + i / 9) % 1), tx = (i % 2 ? x8 : x7) + (ih(i, 7741) - 0.5) * 80; if (k > 0.85) continue;
      const bx = lerp(h.x, tx, q), by = lerp(h.y, gy - 40, q); bvShot(bx - (tx - h.x) * 0.06, by - (gy - h.y) * 0.06, bx, by, BVC.gold, 8, T); iGlow(bx, by, 18, '#fff2b0', 0.9);
      if (q > 0.9) bvBlast(tx, gy - 50, 50, BVC.fire, T, 0.8); }
    if (k > 0.8) bvBlast((x7 + x8) / 2, gy - 60, 120 + 260 * (k - 0.8) * 5, BVC.fire, T, 1 - (k - 0.8) * 3);
  } },
  counter: { d: 0.8, hits: [0.62], f(k, T, e) {
    const s = 2.6, gy = H * 0.88, f = e.f, xA = W / 2 + f * 110, dodge = k > 0.18 && k < 0.45, after = k > 0.62 ? (k - 0.62) / 0.38 : 0;
    bvFig(e.a, xA + f * after * 260, gy - after * 40, s, -f, after ? { ...IP.hurt, lean: 0.9 } : bvSwing('COLBALIAS', 'hellCross', k, 0.05, 0.3), T, { rot: f * after * 0.6 });
    const xJ = W / 2 - f * (dodge ? 90 : 40);
    bvFig(e.j, xJ, gy, s, f, dodge ? BVQ.dodge : k < 0.18 ? IP.ready : bvSwing('LANCEJR', 'upGround', k, 0.48, 0.62), T);
    if (k > 0.22 && k < 0.36) iSpeedLines(W / 2, gy - 75 * s, 12, '#ffffff', 0.3, 40, T, 7751);   // (the swing missing him by an inch)
    bvHitFx(xA - f * 40, gy - 62 * s, (k - 0.62) * this.d / 0.22, BVC.gold, 1.4);
  } },
  throw: { d: 1.05, hits: [0.6, 0.82], f(k, T, e) {
    const s = 2.4, gy = H * 0.88, f = e.f, c = W / 2 - f * 160, xB = W / 2 + f * 380;
    const spin = clamp((k - 0.15) / 0.4, 0, 1), an = spin * Math.PI * 4, rel = k > 0.55;
    const rq = rel ? clamp((k - 0.55) / 0.08, 0, 1) : 0, tum = k > 0.6 ? (k - 0.6) / 0.4 : 0;
    const ox = rel ? lerp(c + f * 90, xB - f * 60, rq) + f * tum * 520 : c + Math.cos(an) * f * 100, oy = rel ? gy - 60 - tum * 80 : gy - 40 - Math.abs(Math.sin(an)) * 40;
    bvFig(e.b, xB + f * tum * 520, gy - tum * 60, s, -f, tum ? IP.hurt : IP.ready, T, { rot: f * tum * 2 });
    if (rel && rq < 1) bvGhosts(e.a, c, oy, ox, oy, s, -f, IP.hurt, T, 4, { rot: 1.5 * f });
    bvFig(e.a, ox, oy + 40, s, -f, IP.hurt, T, { rot: rel ? f * (1.5 + tum * 3) : an + 1.5 });
    bvFig(e.j, c, gy, s, rel ? f : (Math.cos(an) >= 0 ? f : -f), k < 0.15 ? BVQ.grab : rel ? BVQ.throw : BVQ.grab, T);
    if (k > 0.15 && k < 0.55) iSpeedLines(c, gy - 60 * s, 20, '#ffffff', 0.2, 120, T, 7761);
    bvHitFx(xB, gy - 55 * s, (k - 0.6) * this.d / 0.22, '#ffffff', 1.6); bvDust(xB + f * 520, gy + 4, (k - 0.82) * this.d / 0.4, 1.4);
  } },
  burning: { d: 1.25, hits: [0.82], big: 18, f(k, T, e) {
    const s = 2.5, gy = H * 0.88, f = e.f, xJ = W / 2 - f * 300, x7 = W / 2 + f * 170, x8 = W / 2 + f * 300;
    const boom = k > 0.82 ? (k - 0.82) / 0.18 : 0;
    bvFig(e.a, x7, gy, 2.3, -f, boom ? IP.hurt : IP.ready, T, { rot: f * boom * 0.8 }); bvFig(e.b, x8, gy, 2.3, -f, boom ? IP.hurt : IP.ready, T, { rot: f * boom * 0.8 });
    let pz;
    if (k < 0.55) { const st = Math.floor(k * 22); pz = pose({ lean: 0.05, bob: -10, armA: [0.8 + ih(st, 1) * 1.8, -ih(st, 2) * 1.2], armB: [0.6 + ih(st, 3) * 1.8, -ih(st, 4) * 1.2], legA: [0.6, 0.4], legB: [-0.6, 0.3] });   // THE BURNING ATTACK's hand signs, too fast to follow
      for (let g = 1; g <= 3; g++) { const sg = st - g; bvFig(e.j, xJ, gy, s, f, pose({ lean: 0.05, bob: -10, armA: [0.8 + ih(sg, 1) * 1.8, -ih(sg, 2) * 1.2], armB: [0.6 + ih(sg, 3) * 1.8, -ih(sg, 4) * 1.2], legA: [0.6, 0.4], legB: [-0.6, 0.3] }), T, { alpha: 0.3 / g, aura: false }); } }
    else pz = IP.palm;
    bvFig(e.j, xJ, gy, s, f, pz, T);
    if (k > 0.5) { const h = bvHand(e.j, xJ, gy, s, f, IP.palm), q = clamp((k - 0.6) / 0.22, 0, 1), bx = lerp(h.x, (x7 + x8) / 2, q);
      if (k < 0.6) bvBlast(h.x, h.y, 20 + (k - 0.5) * 400, BVC.gold, T); else if (!boom) { bvShot(h.x, h.y, bx, h.y, BVC.gold, 16, T); bvBlast(bx, h.y, 46, BVC.gold, T); } }
    if (boom) bvBlast((x7 + x8) / 2, gy - 60 * 2.3, 100 + 340 * iEase.out(boom), BVC.gold, T, 1 - boom * 0.5);
  } },
  slash: { d: 0.8, hits: [0.36, 0.62], f(k, T, e) {
    const s = 2.6, gy = H * 0.88, f = e.f, xT = W / 2, a = k < 0.3, q = clamp((k - 0.3) / 0.06, 0, 1);
    bvFig(e.a, xT + (k > 0.62 ? f * (k - 0.62) * 300 : 0), gy, s, -f, k > 0.36 ? IP.hurt : IP.ready, T, { rot: k > 0.62 ? f * (k - 0.62) * 2 : 0 });
    const xJ = a ? xT - f * 260 : lerp(xT - f * 260, xT + f * 260, q);
    if (!a && q < 1) { bvZip(xT - f * 260, gy - 55 * s, xJ, gy - 55 * s); }
    bvFig(e.j, xJ, gy, k < 0.5 ? s : s, k < 0.5 ? f : -f, a ? IP.ready : k < 0.5 ? bvMv('LANCEJR', 'dashAttack') : bvSwing('LANCEJR', 'sideGround', k, 0.48, 0.62), T);
    const s1 = (k - 0.36) * this.d / 0.3; if (s1 >= 0 && s1 < 1) iSlash(xT, gy - 60 * s, 150, -0.9, 0.9, '#fff2b0', 1 - s1, f);
    const s2 = (k - 0.62) * this.d / 0.3; if (s2 >= 0 && s2 < 1) iSlash(xT, gy - 60 * s, 170, 2.3, 4.0, BVC.gold, 1 - s2, f);
    bvHitFx(xT, gy - 60 * s, (k - 0.62) * this.d / 0.2, BVC.gold, 1.3);
  } },
  air: { d: 1.1, bg: 'sky', hits: [0.22, 0.48, 0.74], f(k, T, e) {
    const s = 2.0, h = this.hits, path = [[0.3, 0.55], [0.7, 0.3], [0.55, 0.72], [0.15, 0.2]], mv = ['fair', 'bair', 'uair'];
    let n = 0; for (const x of h) if (k >= x) n++;
    const seg = Math.min(3, n), q = n ? iEase.out(clamp((k - h[n - 1]) / 0.2, 0, 1)) : 0, from = path[Math.max(0, seg - 1)], to = path[seg];
    const ax = W * lerp(from[0], to[0], n ? q : 0), ay = H * lerp(from[1], to[1], n ? q : 0);
    if (n && q < 1) bvGhosts(e.a, W * from[0], H * from[1], ax, ay, s, -1, IP.hurt, T, 4, { rot: n * 1.3 });
    bvFig(e.a, ax, ay, s, -1, IP.hurt, T, { rot: n * 1.3 + k * 2 });
    const j = Math.min(2, n), tgt = path[j], dir = j % 2 ? -1 : 1, jx = W * tgt[0] - dir * 90, jy = H * tgt[1] + 20;
    const pj = j ? path[j - 1] : [0.05, 0.9], zq = clamp((k - (h[j] - 0.14)) / 0.08, 0, 1);
    const x = lerp(W * pj[0] - dir * 90, jx, zq), y = lerp(H * pj[1] + 20, jy, zq);
    if (zq < 1) bvZip(W * pj[0], H * pj[1], x, y);
    if (n < 3) bvFig(e.j, x, y, s, dir, bvSwing('LANCEJR', mv[j], k, h[j] - 0.1, h[j]), T);
    else bvFig(e.j, W * 0.35, H * 0.62, s, 1, RBP_FLY(), T);
    for (let i = 0; i < 3; i++) bvHitFx(W * path[i][0], H * path[i][1] - 40 * s, (k - h[i]) * this.d / 0.2, i === 2 ? BVC.gold : '#ffffff', 1.2);
  } },
  rapid: { d: 0.95, hits: [0.8], f(k, T, e) {
    const s = 2.7, gy = H * 0.88, f = e.f, c = W / 2, st = Math.floor(k * 26), go = k < 0.72;
    const pj = go ? (st % 2 ? IP.punch : IP.windup) : bvSwing('LANCEJR', 'kick2', k, 0.7, 0.8), pa = go ? (st % 2 ? IP.windup : IP.punch) : IP.hurt;
    const after = k > 0.8 ? (k - 0.8) / 0.2 : 0, j = (ih(st, 41) - 0.5) * 10;
    bvFig(e.a, c + f * 80 + f * after * 400 + j, gy, s, -f, pa, T, { rot: f * after * 1.2 });
    bvFig(e.j, c - f * 80 - j, gy, s, f, pj, T);
    if (go) { const x = c + (ih(st, 42) - 0.5) * 40, y = gy - (50 + ih(st, 43) * 30) * s; bvHitFx(x, y, (k * 26 % 1), '#ffffff', 0.55); iSpeedLines(c, gy - 60 * s, 16, '#ffffff', 0.18, 90, T, 7771); }
    bvHitFx(c + f * 60, gy - 66 * s, (k - 0.8) * this.d / 0.2, BVC.gold, 1.6);
  } },
  tradeoff: { d: 1.0, hits: [0.28, 0.78], f(k, T, e) {   // THEY get one in: Jr knocked sliding back... then he slaps their blast away
    const s = 2.5, gy = H * 0.88, f = e.f, c = W / 2;
    const knock = k > 0.28 ? iEase.out(clamp((k - 0.28) / 0.3, 0, 1)) : 0, xJ = c - f * 40 - f * knock * 260;
    bvFig(e.a, c + f * 80, gy, s, -f, bvSwing('COLBALIAS', 'hookKick', k, 0.12, 0.28), T);
    bvFig(e.b, c + f * 380, gy, s, -f, k > 0.5 ? IP.palm : IP.ready, T);
    const pz = k < 0.28 ? IP.ready : k < 0.6 ? { ...IP.hurt, lean: -0.3, armA: [0.6, -1.4], armB: [0.4, -1.4] } : k < 0.74 ? IP.ready : pose({ lean: 0.2, bob: -6, armA: [2.6, -0.5], armB: [0.4, -1.4], legA: [0.6, 0.4], legB: [-0.6, 0.3] });
    bvFig(e.j, xJ, gy, s, f, pz, T);
    if (k > 0.28 && k < 0.62) bvDust(xJ + f * 30, gy + 4, (k - 0.28) / 0.34, 0.8);
    bvHitFx(c + f * 10, gy - 70 * s, (k - 0.28) * this.d / 0.18);
    if (k > 0.5) { const hb = bvHand(e.b, c + f * 380, gy, s, -f, IP.palm), q = clamp((k - 0.5) / 0.28, 0, 1), tx = xJ + f * 40, ty = gy - 70 * s;
      if (k < 0.78) { const bx = lerp(hb.x, tx, q), by = lerp(hb.y, ty, q); bvShot(bx + f * 70, by, bx, by, '#ffa030', 12, T); bvBlast(bx, by, 30, '#ffa030', T); }
      else { const q2 = (k - 0.78) / 0.22; bvBlast(tx + f * 40 * q2, ty - q2 * 500, 30, '#ffa030', T, 1 - q2); bvShot(tx, ty, tx + f * 40 * q2, ty - q2 * 500, '#ffa030', 8, T); } }   // (swatted up into the sky)
    bvHitFx(xJ + f * 50, gy - 75 * s, (k - 0.78) * this.d / 0.2, BVC.gold, 1.1);
  } },
};
const RBP_FLY = () => BVP.fly;
const BV_BRAWL_KEYS = Object.keys(BVB);
function bvBrawlPlan(p) {
  if (p.plan) return p.plan;
  const len = p.t1 - p.t0, out = [], recent = (BV_BRAWL_RECENT.list); let sum = 0, i = 0;
  while (sum < len - 0.35) { let key, tries = 0; do { key = BV_BRAWL_KEYS[Math.floor(ih(i * 7 + tries, p.seed) * BV_BRAWL_KEYS.length)]; tries++; } while (recent.includes(key) && tries < 60);
    recent.push(key); if (recent.length > 6) recent.shift();
    const ev = { key, f: ih(i, p.seed + 1) < 0.5 ? 1 : -1, a: ih(i, p.seed + 2) < 0.5 ? 'A7' : 'A8' }; ev.b = ev.a === 'A7' ? 'A8' : 'A7'; ev.j = p.jr || 'TS'; ev.d = BVB[key].d; out.push(ev); sum += ev.d; i++; }
  let t = 0; const sc = len / sum; for (const ev of out) { ev.t = t; ev.d *= sc; t += ev.d; }
  return (p.plan = out);
}
const BV_BRAWL_RECENT = { list: [] };
BVK.brawl = (t, u, T, p) => {
  const plan = bvBrawlPlan(p), ev = plan.find(e => t >= e.t && t < e.t + e.d) || plan[plan.length - 1], E = BVB[ev.key], k = clamp((t - ev.t) / ev.d, 0, 1), lt = t - ev.t;
  let sh = 0; for (const h of E.hits) { const q = (k - h) * ev.d; if (q >= 0 && q < 0.2) sh = Math.max(sh, (E.big || 13) * (1 - q / 0.2)); }
  ctx.save(); const z = 1.03 + 0.05 * k + 0.07 * (1 - iEase.out(clamp(lt / 0.12, 0, 1)));
  ctx.translate(W / 2 + (ih(Math.floor(T * 60), 81) - 0.5) * sh * 2, H / 2 + (ih(Math.floor(T * 60), 82) - 0.5) * sh * 2); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2);
  bvBg(E.bg || p.bg || 'day', T); BV_AURA.k = 0.42; BV_AURA.t = 0.8; try { E.f(k, T, ev); } finally { BV_AURA.k = 1; BV_AURA.t = 1; }
  ctx.restore();
  for (const h of E.hits) { const q = (k - h) * ev.d; if (q >= 0 && q < 0.045) iFlash('#ffffff', 0.4); }
};

// THE MASENKO: he holds the charge the whole way (a few angles on it), the ball swelling from first cut to last
const BV_MAS = { t0: 200.27, t1: 218.13 };
const BV_MAS_VIEWS = [[200.27, { back: true }], [202.4, {}], [205.0, { close: true }], [207.43, {}], [210.13, { close: true }], [214.3, {}], [215.7, { close: true }], [216.8, {}]];
BVK.masenko = (t, u, T, p) => {
  const g = clamp((T - BV_MAS.t0) / (BV_MAS.t1 - BV_MAS.t0), 0, 1); let V = BV_MAS_VIEWS[0];
  for (const v of BV_MAS_VIEWS) if (T >= v[0]) V = v;
  BVK.overhead(t, g, T, { who: 'TS', rmax: 50, rays: 0.16, ...V[1] });
  iFlash('#fff6d0', 0.5 - (T - V[0]) * 8);   // (a flash on each change of angle)
};
// THE PAST, laid OVER the present: while Lance Jr charges, Lance's own last stand flashes in on top of it - the same
// beams, the same two of them - like they're seeing it again through him  [start, end, view, where the beams meet]
const BV_PAST = [[203.3, 204.3, 'wide', 0.5], [205.6, 206.7, 'low', 0.55], [208.5, 209.6, 'low', 0.5], [211.2, 212.6, 'wide', 0.4],
  [213.2, 214.2, 'low', 0.3], [216.1, 217.2, 'wide', 0.42], [220.2, 221.2, 'wide', 0.2]];
function bvPast(T) {
  const P = BV_PAST.find(w => T >= w[0] && T < w[1]); if (!P) return;
  const q = (T - P[0]) / (P[1] - P[0]), a = 0.42 * Math.pow(Math.sin(Math.PI * q), 0.6) * (0.85 + 0.15 * Math.sin(T * 40));
  ctx.save(); ctx.globalAlpha = Math.min(0.72, a * 1.7); ctx.fillStyle = '#05070f'; ctx.fillRect(-OX, -OY, SW, SH); ctx.restore();   // (the present dims a little under it, so the past shows)
  ctx.save(); ctx.globalAlpha = Math.min(0.8, a * 1.8); ctx.globalCompositeOperation = 'screen'; bvStruggle(P[2], P[3], T); ctx.restore();
  ctx.save(); ctx.globalAlpha = a * 0.35; ctx.fillStyle = '#9ab8e8'; ctx.globalCompositeOperation = 'multiply'; ctx.fillRect(-OX, -OY, SW, SH); ctx.restore();
  iFlash('#ffffff', 0.25 - q * 5);
  ctx.save(); ctx.globalAlpha = 0.12 * a; ctx.fillStyle = '#ffffff'; for (let i = 0; i < 30; i++) ctx.fillRect(-OX + ih(i, Math.floor(T * 24)) * SW, -OY, 1 + ih(i, 7711) * 2, SH); ctx.restore();
}

// ---------------- THE EDIT (on the original's cuts) ----------------
const BV_SHOTS = [
  [0.0, 'title', {}],
  // THE RAIN: the boy, face down
  [2.4, 'lieClose', { who: 'K', rain: true, sob: true, tear: true }],
  [5.87, 'field', { figs: [{ k: 'K', x: 0.55, rise: true, s: 2.4 }], rain: true }],
  [7.47, 'field', { figs: [{ k: 'K', x: 0.5, s: 4.6, y: 1.1, face: -1 }], rain: true }],
  [9.87, 'far', { rain: true }],
  [11.73, 'ruins', { rain: true, pan: 1, red: true }],
  [13.87, 'legs', { who: 'K', bg: 'ruins', rain: true }],
  [15.8, 'face', { who: 'K', bg: 'ruins', rain: true, s: 9, tear: true }],
  [22.4, 'ruins', { rain: true, pan: -1, red: true }],
  [27.73, 'eyes', { rain: true }],
  [29.33, 'ruins', { rain: true, red: true, figs: [{ k: 'K', x: 0.55, s: 1.3 }] }],
  [32.53, 'face', { who: 'K', bg: 'dark', s: 9.5, push: 0.15, rain: true }],
  [34.67, 'face', { who: 'K', bg: 'dark', s: 10.5, shout: true, rain: true }],
  [36.0, 'walkTo', {}],
  [38.93, 'flash', { col: '#ffffff' }],
  // THE LAST STAND
  [39.07, 'face', { who: 'GS', bg: 'dark', s: 9, shout: true }],
  [39.73, 'boom', {}],
  [40.8, 'rubble', {}],
  [43.2, 'legs', { who: 'G', bg: 'dark', slow: true, s: 8 }],
  [45.9, 'stand', { bg: 'dark', figs: [{ k: 'G', x: 0.5, s: 3.6, pz: 'beat' }], smoke: true }],
  [48.53, 'aboveCharge', {}],
  [50.63, 'stand', { bg: 'ruins', figs: [{ k: 'G', pz: 'beat', s: 3, x: 0.45 }], pant: true }],
  [53.87, 'face', { who: 'G', bg: 'dark', s: 10, lean: 0.4, blood: true }],
  [56.97, 'downBeam', {}],
  [58.4, 'downBeam', { view: 'low' }],
  [60.2, 'downBeam', { view: 'close' }],
  [61.87, 'rubble', { fire: true }],
  [64.0, 'face', { who: 'G', bg: 'fire', s: 10, lean: 0.3, blood: true }],
  [66.27, 'ssj', { who: 'G', bg: 'fire', k0: 0.3 }],
  [67.6, 'eye', { col: '#127a7a', skin: '#2a6fd1', lit: '#6aa8ff' }],   // (Lance: his own blue)
  [68.83, 'downBeam', { lance: 'GS' }],
  [70.37, 'face', { who: 'GS', bg: 'fire', s: 11, blood: true }],
  [72.0, 'kameCharge', {}],
  [75.6, 'beamCharge', { who: 'GS' }],
  [79.63, 'kameFire', {}],
  [81.37, 'struggle', { k0: 0.5, k1: 0.56 }],
  [82.77, 'struggle', { view: 'low', k0: 0.56, k1: 0.62 }],
  [85.77, 'struggle', { view: 'close', k0: 0.62, k1: 0.66 }],
  [89.5, 'struggle', { k0: 0.66, k1: 0.74 }],
  [93.7, 'face', { who: 'GS', bg: 'blueLight', s: 10, shout: true }],
  [97.43, 'struggle', { view: 'low', k0: 0.74, k1: 0.58 }],
  [100.67, 'face', { who: 'GS', bg: 'blueLight', s: 12, shout: true, rot: -0.3, blood: true }],
  [103.0, 'struggle', { view: 'close', k0: 0.58, k1: 0.44 }],
  [105.0, 'face', { who: 'GS', bg: 'blueLight', s: 14, shout: true, rot: 0.4, blood: true }],
  [107.97, 'split', {}],
  [110.37, 'struggle', { k0: 0.44, k1: 0.05 }],
  [112.3, 'beamsIn', {}],
  [113.37, 'pillar', { col: BVC.gold, down: true }],
  [117.4, 'dome', {}],
  [120.97, 'lie', { who: 'G', bg: 'dark', close: true, rain: true }],
  // HE SCREAMS
  [122.17, 'ruins', { rain: true }],
  [123.7, 'face', { who: 'K', bg: 'dark', s: 14, hy: 0.3, rain: true, lean: 0.6 }],
  [124.4, 'face', { who: 'K', bg: 'ruins', s: 10, shout: true, rain: true, tear: true }],
  [126.93, 'field', { bg: 'ruins', figs: [{ k: 'K', pz: 'kneel', s: 2.6, x: 0.5 }], rain: true }],
  [128.0, 'stand', { bg: 'ruins', figs: [{ k: 'K', pz: 'charge', s: 3.2, x: 0.5 }], rain: true }],
  [129.67, 'face', { who: 'K', bg: 'dark', s: 12, shout: true, rain: true }],
  [130.8, 'face', { who: 'KS', bg: 'gold', s: 12, shout: true, white: true }],
  [131.43, 'flash', { col: '#000' }],
  [131.6, 'face', { who: 'KS', bg: 'gold', s: 12.5, shout: true }],
  [133.03, 'pillar', { col: BVC.gold, ruins: true }],
  [137.07, 'black', {}],
  // YEARS LATER
  [137.33, 'stand', { bg: 'day', figs: [{ k: 'A8', x: 0.32, s: 2.2, face: 1 }, { k: 'A7', x: 0.62, s: 2.2, face: -1, pz: 'cross' }] }],
  [139.47, 'legs', { who: 'T', bg: 'day', aura: false, dx: 140 }],
  [141.4, 'stand', { bg: 'day', figs: [{ k: 'T', s: 6, y: 1.35, x: 0.5, face: -1 }] }],
  [145.9, 'stand', { bg: 'day', figs: [{ k: 'A7', x: 0.4, s: 5, y: 1.3, face: 1, pz: 'cross' }, { k: 'A8', x: 0.62, s: 5, y: 1.3, face: -1 }] }],
  [146.53, 'hover', { who: 'T' }],
  [150.27, 'face', { who: 'A7', bg: 'day', s: 10, face: -1 }],
  [154.5, 'aura', { who: 'T', col: '#e8f4ff', bg: 'day' }],
  // THE FIGHT
  [156.13, 'brawl', { jr: 'T' }],
  [164.87, 'boom', {}],
  [166.27, 'aura', { who: 'T', col: BVC.blue, bg: 'day' }],
  [168.47, 'ssj', { who: 'T', bg: 'day', k0: 0.35 }],
  [170.37, 'aura', { who: 'TS', bg: 'day' }],
  [171.3, 'boom', { gold: true, ring: true }],
  [172.0, 'brawl', {}],
  [179.5, 'brawl', { bg: 'sky' }],
  [183.8, 'hit', { a: 'TS', b: 'A8', big: true }],
  [184.37, 'boom', { gold: true }],
  [185.8, 'face', { who: 'TS', bg: 'gold', s: 11 }],
  [188.47, 'aura', { who: 'TS', bg: 'gold', close: true }],
  [190.63, 'face', { who: 'A7', bg: 'day', s: 10, face: -1 }],
  [191.97, 'aura', { who: 'TS', bg: 'gold', close: true }],
  [194.67, 'flash', { col: '#ffffff' }],
  [194.93, 'hit', { a: 'TS', b: 'A7', big: true }],
  [196.03, 'boom', { gold: true }],
  [196.27, 'crash', { who: 'A7' }],
  [197.6, 'crater', { who: 'A7' }],
  [199.37, 'face', { who: 'A7', bg: 'dust', s: 11, face: -1 }],
  // THE LAST BLAST
  [200.27, 'masenko', {}],
  [212.7, 'eye', { col: BVC.android, glow: true, skin: '#f2f2f2', lit: '#ffffff', tiny: true }],   // (the WHITE one)
  [214.3, 'masenko', {}],
  [214.75, 'eye', { col: BVC.android, glow: true, skin: '#161616', lit: '#2e2e36', ink: '#000000', tiny: true }],   // (the BLACK one - obsidian)
  [215.7, 'masenko', {}],
  [218.13, 'flash', { col: '#ffffff' }],
  [218.4, 'boom', { gold: true, ring: true }],
  [219.47, 'beamSide', { who: 'TS', col: BVC.gold, big: true, bg: 'gold', targets: true }],
  [221.6, 'split', { shout: true, glow: '#ffd23f' }],   // (both of them, as it hits)
  [223.2, 'flash', { col: '#ffffff' }],
  [224.0, 'dome', { gold: true }],
  [228.27, 'finish', {}],
  // AFTER
  [231.1, 'stand', { bg: 'sky', figs: [{ k: 'TS', s: 5.5, y: 1.3, pz: 'cross' }] }],
  [234.4, 'black', {}],
  [235.47, 'calm', { at: 1.85 }],
  [240.0, 'hoverWide', {}],
];
function bvFrame(fn, t, u, T) {   // a slow push-in, and a PUNCH on every cut
  ctx.save(); ctx.fillStyle = '#000'; ctx.fillRect(-OX, -OY, SW, SH);
  const z = 1 + u * 0.04 + 0.06 * (1 - iEase.out(clamp(t / 0.14, 0, 1)));
  ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2);
  const tip = JR_SHEATH.tip; JR_SHEATH.tip = -6; try { fn(t, u, T); bvPast(T); } finally { JR_SHEATH.tip = tip; }
  ctx.restore();
}
const BV_SCENES = BV_SHOTS.map((s, i) => {
  const t0 = s[0], t1 = i + 1 < BV_SHOTS.length ? BV_SHOTS[i + 1][0] : BV.len, kind = BVK[s[1]], p = { ...s[2], t0, t1, seed: Math.round(t0 * 100) };
  if (s[1] === 'title') return [t0, t1, (t, u, T) => kind(t, u, T, p)];
  return [t0, t1, (t, u, T) => bvFrame((tt, uu, TT) => kind(tt, uu, TT, p), t, u, T)];
});
// the hits that SHAKE the whole frame
const BV_SHAKE = BV_SHOTS.filter(s => ['boom', 'hit', 'crash', 'dome', 'pillar'].includes(s[1]) || (s[1] === 'ssj')).map(s => [s[0] + (s[1] === 'hit' ? 0.3 : s[1] === 'ssj' ? 0.6 : 0.05), 0.4, s[1] === 'dome' || s[1] === 'pillar' ? 14 : 9])
  .concat([[58.6, 3.2, 5], [80.0, 5.5, 4], [86.0, 7.5, 6], [111.0, 2.2, 8], [131.7, 1.2, 12], [218.6, 3.0, 10]]);
const BV_VIDEO = { id: 'betaverse', src: BV.src, len: BV.len, scenes: BV_SCENES, shake: BV_SHAKE };

// ---------------- ON THE SHELF ----------------
shopCat('videos').items.push({
  id: 'video-betaverse', name: 'BETAVERSE: THE LAST STAND', price: 20000, video: BV_VIDEO,
  desc: 'IN THE BETAVERSE, TWO OTHER COLBALIASES TOOK THE WORLD. LANCE MADE HIS LAST STAND - AND THE BOY HE TRAINED GREW UP  (4:05)',
  draw(x, y, size) {   // the thumbnail: Lance Jr, Super Saiyan, gold on black
    ctx.save(); ctx.fillStyle = '#1a1206'; ctx.fillRect(x - size, y - size * 0.9, size * 2, size * 1.6); ctx.beginPath(); ctx.rect(x - size, y - size * 0.9, size * 2, size * 1.6); ctx.clip();
    iGlow(x, y, size * 1.2, '#ffb040', 0.6); iCloseUp('LANCEJR', size / 16, 1, IP.stand, x, y - size * 0.2, { lf: 1 });
    ctx.restore(); ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.moveTo(x + size * 0.55, y + size * 0.3); ctx.lineTo(x + size * 0.85, y + size * 0.45); ctx.lineTo(x + size * 0.55, y + size * 0.6); ctx.fill();
  },
});

// ---------------- WATCH IT ON ITS OWN: index.html?watch=betaverse ----------------
// plays the video straight away (no shop, no bucks) - and when it ends, or you skip it, it starts again from the top
(function () {
  let q = null; try { q = new URLSearchParams(location.search).get('watch'); } catch (e) {}
  if (q !== 'betaverse') return;
  const play = () => startIntro('shop', { ...BV_VIDEO, onEnd: () => setTimeout(play, 400) });
  const wait = setInterval(() => { if (typeof scene !== 'undefined' && scene !== 'intro' && !intro) { clearInterval(wait); play(); } }, 200);
})();
