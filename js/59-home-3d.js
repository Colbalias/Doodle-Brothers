'use strict';
// ---------------- THE HOME SCREEN IN 2.5D ----------------
// The whole roster in their 3D designs, stood together on a burning ridge with the sun going down behind them: one group picture, seen by two
// cameras. On the title it fills the screen; with the menu open the camera moves over, so the logo and the buttons get the left side to
// themselves and nobody's covered up. The sky, the lava and the rocks are drawn once, a piece per frame, and kept; the fighters are drawn over
// them live, breathing in their stances, at most 30 times a second - and if the machine can't keep up with that they hold still.
// (No WebGL on this machine: the flat home screen, see drawHomeCG in 18.)
const HOME3 = { cv: {}, base: {}, drew: 0, cost: 0, slow: 0, job: null, key: '', want: '', since: 0, k: 0, last: 0, T: 2.3 };
{
const { add } = R3.kit, HELL = { dk: '#5a2430', fog: '#7a1e0c', from: 900, to: 5200, thick: 0.92, rim: '#ff8a30', rimA: 0.45, ink: '#120306', w: 2.2 };
const RT = 0.72, LF = Math.PI - 0.72, mv = (ch, k, w = 'strike') => iMovePose(ch, k, w);
// everyone, furthest first. p: where they stand (y = the top of their rock; 0 = the ground)   th: 0 = facing right, a quarter turn = at us
// back: drawn before them   front: drawn after them. Both get (q, h): where they are on screen, and where their hands are
const CAST = [
  { ch: 'LANCEJR', p: [-296, -194, -230], th: RT, pz: () => pose({ lean: 0.1, bob: -8, legA: [0.6, 0.5], legB: [-0.55, 0.3], armA: [0.95, -0.35], armB: [-0.5, -0.8], sw: 2.1 }), blade: true },
  { ch: 'COLBALIAS', p: [296, -194, -230], th: LF, pz: () => iIdle('COLBALIAS'), back: q => { FX3.glow(q.x, q.y - 60 * q.s, 130 * q.s, 130 * q.s, '#c00018', 0.75); },
    front: (q, h) => { FX3.glow(h.hA.x, h.hA.y, 34 * q.s, 34 * q.s, '#ff2020', 1); for (let k = 0; k < 7; k++) { const a = k * 0.9 + 0.3, L = (26 + 14 * (k % 3)) * q.s; IK3.bolt(h.hA.x, h.hA.y, h.hA.x + Math.cos(a) * L, h.hA.y + Math.sin(a) * L, '#ff3a3a', 2.4 * q.s, 90 + k * 5 + 11 * (Math.floor(HOME3.T * 7 + k * 0.37) % 40), 0.4); } FX3.glow(h.hA.x, h.hA.y, 10 * q.s, 10 * q.s, '#ffffff', 1); } },
  { ch: 'COLTEN', p: [-238, -40, -110], th: RT + 0.1, pz: () => iIdle('COLTEN') },
  { ch: 'HUNTER', p: [234, -72, -110], th: LF - 0.1, pz: () => pose({ lean: 0.15, bob: -16, legA: [1.2, 1.1], legB: [-0.95, 0.2], armA: [0.9, -1.2], armB: [-2.3, 0.3] }), aura: { col: '#35e05a', inner: '#c8ffb0', a: 0.6, tall: 0.95, sparks: 0 },   // (lunging in, a ki ball hauled back to throw)
    front: (q, h) => FX3.orb(h.hB.x, h.hB.y, (15 + 1.2 * Math.sin(HOME3.T * 5)) * q.s, { col: '#35e05a', hot: '#e8ffd8', dark: '#0f7a2c', rings: 0, bands: 4, halo: 2.8 }) },
  { ch: 'SEVON', p: [-112, -46, -120], th: RT, pz: () => mv('SEVON', 'sideGround'), drawn: true },
  { ch: 'AIDEN', p: [112, -46, -120], th: LF, pz: () => iIdle('AIDEN'), front: (q, h) => c6Fire(h.hA.x, h.hA.y, 15 * q.s, HOME3.T, 0.9, 31) },
  { ch: 'OLDMAN', p: [0, -34, -130], th: 1.25, pz: () => pose({ lean: -0.04, bob: 0, legA: [0.12, 0.05], legB: [-0.12, 0.05], armA: [-0.45, -1.3], armB: [-0.35, -1.25] }) },   // (calm in the middle of it all, hands behind his back)
  { ch: 'HAILIE', p: [-160, 0, 6], th: RT, pz: () => ({ ...mv('HAILIE', 'neutralRanged'), armA: [-0.7, -0.9], armB: [1.45, -0.2] }),
    front: (q, h) => FX3.orb(h.hB.x + 5 * q.s, h.hB.y - 3 * q.s, (12 + 0.8 * Math.sin(HOME3.T * 4.3)) * q.s, { col: '#3aa0ff', hot: '#cfefff', dark: '#1458c0', rings: 0, bands: 4, halo: 2.8 }) },
  { ch: 'FLAMEKING', p: [150, 0, 6], th: LF, s: 1.06, pz: () => iIdle('FLAMEKING'), aura: { col: '#ff7a1a', inner: '#fff2a0', a: 0.42, tall: 0.95, sparks: 0 },
    front: (q, h) => { for (const k of ['hA', 'hB']) c6Fire(h[k].x, h[k].y, 13 * q.s, HOME3.T, 0.95, k === 'hA' ? 7 : 19); } },
  { ch: 'COLBY', p: [-58, 0, 22], th: RT + 0.1, s: 1.05, pz: () => iIdle('COLBY') },
  { ch: 'LANCE', p: [46, 0, 22], th: LF - 0.1, s: 1.05, pz: () => iIdle('LANCE') },
];
// the two cameras
const VIEW = { title: () => IK3.cam([0, -130, 620], [0, -130, 0], 1500), menu: () => IK3.cam([-124, -168, 800], [-124, -168, 0], 1500) };

function sky() {
  const Q = iFull(), hz = H / 2 + 26, g = ctx.createLinearGradient(0, 0, 0, hz);
  for (const [k, c] of [[0, '#0d0308'], [0.35, '#360810'], [0.68, '#8a1a10'], [0.9, '#e0561a'], [1, '#ffb347']]) g.addColorStop(k, c);
  ctx.fillStyle = g; ctx.fillRect(Q.x, Q.y, Q.w, Q.h);
  const s = IK3.P([0, -330, -2600]); FX3.glow(s.x, s.y, 760, 620, '#ff5a1a', 0.75); FX3.glow(s.x, s.y, 420, 420, '#ffb04a', 0.8);   // the sun, low behind them
  ctx.fillStyle = '#ffe2a0'; ctx.beginPath(); ctx.arc(s.x, s.y, 150, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(20,4,8,0.5)'; for (let i = 0; i < 9; i++) { const x = (ih(i, 1) - 0.5) * 1700 + W / 2, y = 60 + 230 * ih(i, 2), w = 200 + 260 * ih(i, 3); ctx.beginPath(); ctx.ellipse(x, y, w, 7 + 9 * ih(i, 4), 0, 0, Math.PI * 2); ctx.fill(); }   // long flat clouds
}
function land() {
  for (let i = 0; i < 15; i++) IK3.put(IK3.peak(i, 1.05 + 0.5 * ih(i, 1), '#3a1418', 9), [(i - 7) * 300 + 90 * ih(i, 2), 40, -2000 - 500 * ih(i, 3)], { s: (1.3 + 0.62 * Math.abs(i - 7)) * (0.8 + 0.5 * ih(i, 4)), line: 0.5 });
  IK3.put(IK3.floor('homeLava', 6000, 4600, '#2c1416', 14, 0), [0, 0, -1700], { line: 0 });
  IK3.show(HELL);
}
// what each of the back ones stands on
const rock = (c, i) => { const tall = 2.4; IK3.put(IK3.mesa(i + 3, tall, '#4d2c2e', '#3a1f24', null), [c.p[0], c.p[1] + tall * 100, c.p[2]], { sx: 1.12, sz: 0.95, ry: i * 1.7 }); IK3.show(HELL); };
const spot = (c, view) => view === 'menu' ? { ...c, p: [c.p[0] * (c.p[2] < -200 ? 0.78 : c.p[2] < 0 ? 0.9 : 0.88), c.p[1], c.p[2]] } : c;   // (the menu leaves less room: everyone closes up)
// BREATHING: the same slow heave as their idles in a fight, with their weight shifting under it. Everybody at their own pace, so they're never in step
function alive(pz, i) {
  const t = HOME3.T, br = Math.sin(t * (2 + 0.13 * (i % 5)) + i * 1.9), sw = Math.sin(t * (0.8 + 0.07 * (i % 4)) + i * 2.7), late = Math.sin(t * (2 + 0.13 * (i % 5)) + i * 1.9 - 0.7);   // (late: the arms follow the chest)
  const q = { ...pz, bob: (pz.bob || 0) + br * 1.8, lean: (pz.lean || 0) + br * 0.022 + sw * 0.025, armA: [pz.armA[0] + late * 0.055 + sw * 0.03, pz.armA[1] - late * 0.05], armB: [pz.armB[0] - late * 0.05 + sw * 0.03, pz.armB[1] - late * 0.045] };
  if (pz.sw !== undefined) q.sw = pz.sw + late * 0.035; if (pz.sc) q.sc = { ...pz.sc, pitch: pz.sc.pitch + br * 0.04, gy: pz.sc.gy + br };   // (COLBY's scythe rides along, as it does in a fight)
  return q;
}
function put(c0, i, view) {
  const c = spot(c0, view); if (!CHARACTERS[c.ch]) return;
  const S = c.s || 1, q0 = IK3.P(c.p), q = { x: q0.x, y: q0.y, s: S * q0.k }, p0 = c.pz(), pz = alive(p0, i), o = { still: true, sty: p0 === iIdle(c.ch) ? 1 : 0, th: c.th, floor: c.p[1], noScythe: c.noScythe, sheathed: c.drawn ? false : undefined, aura: c.aura };
  if (c.back) c.back(q);
  HOME3.who = 'home' + view + c.ch; HOME3.blade = !!c.blade; try { IK3.act(c.ch, c.p, S, 0, pz, o); } finally { HOME3.who = null; HOME3.blade = false; }
  if (c.front) c.front(q, IK3.tips(c.ch, q.x, q.y, q.s, c.th, pz, o));
}
{ const d0 = drawFigure; drawFigure = function (fig, opts) { return d0(HOME3.who ? { ...fig, share: HOME3.who, ...(HOME3.blade ? { jrBlade: true } : {}) } : fig, opts); }; }   // (share: each body's redrawn 15 times a second, not 30, a few at a time - see D3S. jrBlade: LANCE JR, his sword out)
function haze(a) { const Q = iFull(), g = ctx.createLinearGradient(0, 300, 0, 660); g.addColorStop(0, 'rgba(255,110,40,0)'); g.addColorStop(1, `rgba(190,50,16,${a})`); ctx.fillStyle = g; ctx.fillRect(Q.x, Q.y, Q.w, Q.h); }   // (hot air between the rows: the front one stands out)
function finish(view) {
  const Q = iFull(); IK3.motes(60, '#ffb050', 0.85, 41, [10, -26, 0], [900, 460, 700], 2.4, [0, -190, 60]);
  const v = ctx.createRadialGradient(W / 2, H * 0.52, 380, W / 2, H * 0.52, 900); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(6,0,4,0.82)'); ctx.fillStyle = v; ctx.fillRect(Q.x, Q.y, Q.w, Q.h);
  const t = ctx.createLinearGradient(0, -OY, 0, 300); t.addColorStop(0, 'rgba(8,1,4,0.7)'); t.addColorStop(1, 'rgba(8,1,4,0)'); ctx.fillStyle = t; ctx.fillRect(Q.x, Q.y, Q.w, 300 + OY);
  if (view === 'menu') { const m = ctx.createLinearGradient(0, 0, 560, 0); m.addColorStop(0, 'rgba(8,1,4,0.9)'); m.addColorStop(0.6, 'rgba(8,1,4,0.62)'); m.addColorStop(1, 'rgba(8,1,4,0)'); ctx.fillStyle = m; ctx.fillRect(Q.x, Q.y, 560 + OX, Q.h); }   // (darker behind the buttons)
}
const PEOPLE = [...CAST.map((c, i) => view => { if (i === 7) haze(0.4); put(c, i, view); }), finish];
const SCENERY = [sky, land, ...CAST.map((c, i) => view => { if (c.p[1] < 0 && CHARACTERS[c.ch]) rock(spot(c, view), i); })], STEPS = [...SCENERY, ...PEOPLE];
const blank = () => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(SW * RS)); c.height = Math.max(1, Math.ceil(SH * RS)); return c; };
const drawTo = (cv, view, list) => {
  const c0 = ctx, t0 = time, f0 = R3.fast, i0 = D3.intro, j0 = IK3.jobs; ctx = cv.getContext('2d'); screenT(ctx); time = HOME3.T; R3.fast = false; D3.intro = true; IK3.jobs = [];
  try { VIEW[view](); for (const f of list) f(view); } catch (e) { console.warn('home 3D', e); HOME3.dead = true; } finally { ctx = c0; time = t0; R3.fast = f0; D3.intro = i0; IK3.jobs = j0; D3.pend = null; }
};

// ---- making the pictures: a piece a frame, so nothing hitches. The screen changing size makes them again (the old ones are stretched till then) ----
function step() {
  const key = [SW, SH, RS].map(v => v.toFixed(3)).join(), now = performance.now();
  if (key !== HOME3.want) { HOME3.want = key; HOME3.since = now; }
  if (HOME3.key !== key && (!HOME3.key || now - HOME3.since > 250)) { HOME3.key = key; HOME3.job = { list: ['title', 'menu'], at: 0, cv: null }; }
  const J = HOME3.job; if (!J) { if (HOME3.key === key) breathe(now); return; } const view = J.list[0];
  if (!J.cv) J.cv = blank();
  drawTo(J.cv, view, [STEPS[J.at]]);
  if (++J.at === SCENERY.length) { J.base = blank(); J.base.getContext('2d').drawImage(J.cv, 0, 0); }   // (everything but the people: kept to draw them over)
  if (J.at >= STEPS.length) { HOME3.cv[view] = J.cv; HOME3.base[view] = J.base; HOME3.born = HOME3.born || now; J.cv = null; J.at = 0; J.list.shift(); if (!J.list.length) HOME3.job = null; }
}
// ---- and then they MOVE: the fighters again, over the kept scenery - only in the view that's showing ----
function breathe(now) {
  const gap = now - HOME3.drew; if (HOME3.slow >= 45 || gap < (lowQuality() ? 62 : 31)) return; HOME3.drew = now;
  const view = home.phase !== 'title' ? 'menu' : 'title', cv = HOME3.cv[view], base = HOME3.base[view]; if (!cv || !base) return;
  HOME3.T += Math.min(gap, 60) / 1000;                                 // (coming back to this screen, they carry on from where they were)
  const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(base, 0, 0);
  drawTo(cv, view, PEOPLE); HOME3.cost = lerp(HOME3.cost, performance.now() - now, 0.1);
  HOME3.slow = gap < 400 && (gap > 110 || HOME3.cost > 22) ? HOME3.slow + 1 : Math.max(0, HOME3.slow - 0.5);   // (falling behind, over and over: they stand still from now on)
}

// ---- the screen itself ----
const menuRect = k => { const n = homeItems().length, st = Math.min(50, 408 / n); return { x: 62, y: 262 + k * st, w: 330, h: st - 7 }; };
const home0 = drawHomeCG; drawHomeCG = function () {
  if (HOME3.dead || !IK3.ok()) { homeRect3D = null; return home0(); }
  homeRect3D = menuRect; step();
  const now = performance.now(), dt = Math.min(0.05, (now - HOME3.last) / 1000), menu = home.phase !== 'title'; if (now - HOME3.last > 400) HOME3.k = menu ? 1 : 0; HOME3.last = now;
  HOME3.k = clamp(HOME3.k + (menu ? dt : -dt) / 0.32, 0, 1); const e = HOME3.k * HOME3.k * (3 - 2 * HOME3.k), { title, menu: side } = HOME3.cv;
  withMenuDrawing(() => {
    sctx.fillStyle = '#0d0308'; sctx.fillRect(-OX, -OY, SW, SH);
    if (title && (e < 1 || !side)) { sctx.globalAlpha = clamp((now - HOME3.born) / 300, 0, 1); sctx.drawImage(title, -OX, -OY, SW, SH); sctx.globalAlpha = 1; }   // (fades up the first time)
    if (side && e > 0) { sctx.globalAlpha = e; sctx.drawImage(side, -OX, -OY, SW, SH); sctx.globalAlpha = 1; }
    sctx.save(); const s = lerp(1, 0.62, e); sctx.translate(lerp(W / 2, 236, e), lerp(170, 134, e)); sctx.scale(s, s); sctx.translate(-W / 2, -175); titleStill(drawCGTitle); sctx.restore();
    if (!menu) {
      if (Math.floor(menuTime * 2) % 2 === 0) { sctx.save(); sctx.font = `36px ${CG_FONT}`; sctx.textAlign = 'center'; sctx.lineJoin = 'round'; sctx.lineWidth = 9; sctx.strokeStyle = '#120306'; sctx.strokeText('PRESS ANY BUTTON', W / 2, H - 22); sctx.fillStyle = '#ffffff'; sctx.fillText('PRESS ANY BUTTON', W / 2, H - 22); sctx.restore(); }
    } else { sctx.save(); sctx.globalAlpha = e; sctx.translate((e - 1) * 60, 0); homeItems().forEach((it, k) => {
      const r = menuRect(k), on = home.sel === k, dx = on ? 16 : 0, fs = Math.min(32, Math.round(r.h * 0.84));
      slantRect(r.x - 4 + dx, r.y - 3, r.w + 8, r.h + 6, 16, '#0a0204'); slantRect(r.x + dx, r.y, r.w, r.h, 16, on ? '#d62a22' : 'rgba(52,18,22,0.94)'); slantRect(r.x + dx, r.y, on ? 24 : 19, r.h, 16, on ? '#ffd23f' : '#8a2a1a');
      sctx.save(); sctx.translate(r.x + 42 + dx, r.y + r.h / 2 + fs * 0.36); sctx.transform(1, 0, -0.15, 1, 0, 0); sctx.font = `${fs}px ${CG_FONT}`; sctx.textAlign = 'left'; sctx.fillStyle = on ? '#ffffff' : '#e6d3cc'; sctx.fillText(it, 0, 0); sctx.restore();
    }); sctx.restore(); }
    sctx.font = `18px ${CG_FONT}`; sctx.textAlign = 'right'; sctx.fillStyle = '#c99a86'; sctx.fillText('v' + ((window.appInfo && window.appInfo.version) || 'dev'), W - 20, H - 16);
  });
};
}
