'use strict';
// ---------------- THE HELLFIRE DIMENSION, IN 2.5D (behind Colbalias's comeback, THE ENDLESS ARMY) ----------------
// The fight itself (05-ultimates.js) is the flat one, untouched: who's where, every pose, every hit, the camera. This is only the place round them:
// a cracked black floor running back to the horizon with the fire showing through it, black mountains, walls of flame, rocks hanging in the air, and
// the pillar as a real column stood on that floor. Its camera is the fight's own camera stood back from the fight by as much as it's zoomed out, so
// the fight's plane (z = 0) lands exactly where the flat drawing puts it and everything behind slides past slower the further off it is.
// (No WebGL, SKETCH or PIXEL mode, or anything going wrong: the flat backdrop, as before.)
const HELL3 = { bad: false, lift: 30 };                                            // (lift: how much higher than the fight's camera it looks from - the more, the more floor you see)
{
const { grid, tube, PI2, smo } = R3.kit, put = IK3.put, { fx, flush, wipe } = FK3, { FLAME } = FK3.KIND, F_ = Math.floor;
const h1 = (a, b = 0) => hash(a * 12.9898 + b * 78.233 + 0.5), ok = () => !HELL3.bad && !pixelMode && !sketch && IK3.ok();
const fill = (c, a = 1) => { if (a <= 0) return; ctx.save(); ctx.globalAlpha *= Math.min(1, a); ctx.fillStyle = c; ctx.fillRect(-OX - 80, -OY - 80, SW + 160, SH + 160); ctx.restore(); };
const actor = () => scene === 'fight' && fighters.find(f => f.action && f.action.type === 'madCb' && f.action.songT !== undefined) || null;
// what time it is for the WORLD: it all but stops when they stop time
const worldT = T => { const B = MA_SLOW, r = B.rate ?? 0.1; return T < B.on ? T : T < B.off ? B.on + (T - B.on) * r : T - (B.off - B.on) * (1 - r); };

function look() {                                                                  // (tipped the way a view camera is: higher up, but the fight's plane stays put)
  const z = camZ(), f = 640, D = f / z, l = HELL3.lift; IK3.C = { eye: [cam.x, cam.y - l, D], at: [cam.x, cam.y, 0], f, cf: [0, 0, -1], cr: [1, 0, 0], cd: [0, 1, l / D] }; return D;
}
// everything standing at this distance that could be on the screen, spaced out by gap: i is always the same one, wherever the camera is
const along = (z, gap, m, fn) => { const C = IK3.C, r = (SW / 2 + 60) * (C.eye[2] - z) / C.f + m; for (let i = Math.ceil((C.eye[0] - r) / gap); i <= (C.eye[0] + r) / gap; i++) fn(i, i * gap); };

// ================ THE PLACE ================
const NIGHT = ['#2b0a08', '#200706', '#34100b'];
function world(T, gy) {
  const C = IK3.C, low = lowQuality(), hz = IK3.P([C.eye[0], C.eye[1], -3000]).y;
  let g = ctx.createLinearGradient(0, hz - 520, 0, hz + 20); g.addColorStop(0, '#0a0000'); g.addColorStop(0.5, '#3a0503'); g.addColorStop(0.85, '#a3180a'); g.addColorStop(1, '#ff6a1a'); fill(g);
  // smoke, lit from underneath
  along(-3600, 900, 700, (i, x) => put(IK3.cloud(((i % 5) + 5) % 5, i % 3 ? '#3c0806' : '#5e0f08'), [x + T * 14 % 900, gy - 1750 - 700 * h1(i, 2), -3600 - 500 * h1(i, 1)], { s: 6.5 + 3 * h1(i, 3), sy: 0.4, ry: i, line: 0 }));
  IK3.show({ L: [0, 1, 0.2], dk: '#5a2a2a', w: 0 });
  // the wall of fire on the horizon (it rolls), with the mountains stood in it
  for (let l = 0; l < 3; l++) {
    const z = -4300 + 800 * l; along(z, (low ? 330 : 220) - l * 20, 300, (i, x) => { const b = 0.62 + 0.38 * Math.sin(T * (1.6 + l * 0.7) + i * 2.3) * Math.sin(T * 0.9 + i), H = [1500, 950, 520][l] * (0.55 + 0.6 * h1(i, l)) * b; fx(FLAME, x, gy + 40, z, [250, 205, 150][l], 130 * Math.sin(T + i), -H, 0, i * 1.9 + l * 5, [-0.34, -0.16, 0.05][l], 1, 0, 0, 0, 0, 0, 0.05); });
    flush(T, { w: 0 });
    if (l < 2) { along(z + 400, 1050 - l * 200, 900, (i, x) => { const s = h1(i, l + 60), S = [11, 7][l] * (0.7 + 0.6 * s); put(IK3.peak(F_(s * 5), 1.05, NIGHT[(((i + l) % 3) + 3) % 3], 9, '#000000', 1.5), [x + 400 * (h1(i, l + 70) - 0.5), gy + 30, z + 400], { s: S, ry: s * 6, line: 0 }); }); IK3.show({ w: 0, L: [0.2, 0.75, -0.3], dk: '#7a4038', fog: '#7a1808', from: 1500, to: 7500 }); }
  }
  // the floor: black, cracked, the fire glowing up through it - and the rocks stood on it
  put(IK3.floor('hellfire', 13000, 7600, '#1a0504', 14), [C.at[0], gy, -2700], { line: 0 });
  for (let r = 0; r < 4; r++) { const z = [-330, -620, -1050, -1700][r]; along(z, [560, 430, 520, 620][r], 200, (i, x) => { const s = h1(i, r + 11); if (s < 0.3) return; const S = (0.4 + 0.9 * h1(i, r + 15)) * [0.6, 1, 1.5, 2.4][r]; put(s < 0.62 ? IK3.peak(F_(s * 40) % 6, 1.5, NIGHT[1], 9, '#000000', 1.3) : IK3.rock(F_(s * 50) % 6, NIGHT[1]), [x + 240 * (h1(i, r + 21) - 0.5), gy + 6, z - 130 * h1(i, r + 25)], { s: S, ry: s * 9, line: 0 }); }); }
  // ...and the ones that aren't: hanging in the air, turning over
  along(-1300, 780, 300, (i, x) => { const s = h1(i, 31); put(IK3.rock(F_(s * 60) % 6, NIGHT[2]), [x + 300 * (s - 0.5), gy - 620 - 420 * h1(i, 33) + 26 * Math.sin(T * 0.8 + i * 2), -1300 - 700 * h1(i, 35)], { s: 0.8 + 1.9 * h1(i, 37), sy: 0.7, ry: T * 0.16 + i, rz: 0.3 * Math.sin(T * 0.3 + i), line: 0 }); });
  IK3.show({ w: 0, L: [-0.3, 0.75, -0.2], dk: '#6a3a34', fog: '#c2300e', from: 900, to: 5200, rim: '#ff5a1a', rimA: 0.5 });
  // (the cracks burn lower where the fight is: it's them you should be looking at)
  { const y0 = IK3.P([C.eye[0], gy, -520]).y, y1 = IK3.P([C.eye[0], gy, 0]).y, a = ctx.createLinearGradient(0, y0, 0, y1); a.addColorStop(0, 'rgba(14,2,1,0)'); a.addColorStop(1, 'rgba(14,2,1,0.5)'); ctx.fillStyle = a; ctx.fillRect(-OX - 80, y0, SW + 160, H + OY + 80 - y0); }
  // fires breaking out of the cracks
  for (let r = 2; r >= 0; r--) { const z = [-420, -820, -1450][r]; along(z, [620, 520, 480][r], 150, (i, x) => { if (h1(i, r + 41) < 0.4) return; const X = x + 260 * (h1(i, r + 43) - 0.5), Z = z - 160 * h1(i, r + 45), s = [0.55, 1, 1.7][r] * (0.6 + 0.4 * Math.sin(T * 1.1 + i * 4)); if (s < 0.2) return; for (let k = 0; k < 3; k++) fx(FLAME, X + (k - 1) * 20 * s, gy + 3, Z, 17 * s, 22 * s * Math.sin(T * 3 + i + k), -(k === 1 ? 105 : 62) * s * (0.8 + 0.2 * Math.sin(T * 9 + k * 2 + i)), 0, i * 3 + k, 0.02, 1); }); }
  flush(T, { floor: gy + 3, w: 0 });
  // heat hanging over the far floor
  { const q = IK3.P([C.eye[0], gy, -2200]).y, a = ctx.createLinearGradient(0, q - 70, 0, q + 30); a.addColorStop(0, 'rgba(255,90,20,0)'); a.addColorStop(0.7, 'rgba(255,90,20,0.34)'); a.addColorStop(1, 'rgba(255,90,20,0)'); ctx.fillStyle = a; ctx.fillRect(-OX - 80, q - 70, SW + 160, 100); }
}
// ================ THE PILLAR ================
const pipe = (key, col) => IK3.mesh('hellPipe' + key, K => grid(K, 28, 8, (i, r) => { const t = i / 28 * PI2; return [Math.cos(t), -r / 8, Math.sin(t)]; }, col, { wrap: true, mode: 1, ol: 0, ctr: [0, -0.5, 0] }));
const coil = () => IK3.mesh('hellCoil', K => { for (let j = 0; j < 3; j++) tube(K, u => { const t = u * PI2 * 5 + j * PI2 / 3; return [Math.cos(t), -u * 2200, Math.sin(t)]; }, () => 0.06, j ? '#ff3a2a' : '#ffb08a', { C: 5, R: 130, mode: 1, ol: 0 }); });
function pillar(a, T, gy) {
  if (a.pillarAt === undefined) return; const w = MAD_ARMY.pillarW, q = IK3.P([a.px, gy, 0]); if (q.x < -OX - w * 3 * q.k || q.x > W + OX + w * 3 * q.k) return;
  const g = clamp((T - a.pillarAt) / 0.25, 0, 1), H = 2400, at = [a.px, gy - H * (1 - g), 0], pu = 1 + 0.05 * Math.sin(T * 9);
  IK3.glow([a.px, gy - 30, -w], w * 2.2 * pu, '#ff2a1a', 0.55 * g);
  put(pipe('in', '#7a0b0b'), at, { sx: w * 0.5, sz: w * 0.5, sy: H, line: 0 }); put(coil(), at, { sx: w * 0.62, sz: w * 0.62, ry: T * 3.2, line: 0 }); put(pipe('out', '#ff2a1a'), at, { sx: w * 1.2 * pu, sz: w * 1.2 * pu, sy: H, line: 0, al: 0.24 }); IK3.show({ w: 0 });
  const b = IK3.P(at); ctx.save(); ctx.globalCompositeOperation = 'lighter'; const c = w * 0.26 * pu * b.k, G = ctx.createLinearGradient(b.x - c, 0, b.x + c, 0); G.addColorStop(0, 'rgba(255,60,40,0)'); G.addColorStop(0.5, 'rgba(255,120,90,0.9)'); G.addColorStop(1, 'rgba(255,60,40,0)'); ctx.fillStyle = G; ctx.fillRect(b.x - c, -OY - 80, c * 2, b.y + OY + 80); ctx.restore();
  if (g >= 1) for (let i = 0; i < 3; i++) { const u = (T * 0.8 + i / 3) % 1; IK3.ring([a.px, gy, 0], w * (0.8 + 2.4 * u), 7 * (1 - u) + 1, i ? '#ff3a2a' : '#ffb08a', 0.8 * (1 - u)); }
}

// ================ IN THE GAME ================
const screen = fn => { const z = camZ(); ctx.save(); try { ctx.translate(cam.x, cam.y); ctx.scale(1 / z, 1 / z); ctx.translate(-W / 2, -H / 2); fn(); } finally { ctx.restore(); } };
const PAD = 48, wider = d => { OX += d; OY += d; SW += d * 2; SH += d * 2; };       // (painted a bit bigger than the screen: when it shakes, there's no edge to see)
const guard = fn => { const t0 = time, C0 = IK3.C; wider(PAD); try { fn(); return true; } catch (e) { console.warn('hellfire dimension', e); HELL3.bad = true; wipe(); return false; } finally { time = t0; IK3.C = C0; wider(-PAD); } };
const shown = a => clamp(a.songT / 0.6, 0, 1) * clamp((MAD_ARMY.end - a.songT) / 0.3, 0, 1);
{ const p0 = drawMadPillar; drawMadPillar = function () {
    const f = actor(); if (!f || !ok()) return p0(); const a = f.action, T = a.songT, gy = a.gy, k = shown(a); let good = true;
    if (k > 0) screen(() => { good = guard(() => { wipe(); look(); time = worldT(T); ctx.globalAlpha = 1; if (k < 1) fill('#2a0402', k); if (k >= 0.5) { world(time, gy); pillar(a, time, gy);
      IK3.motes(lowQuality() ? 40 : 90, '#ff9a3a', 0.85, 3, [18, -120, 10], [2200, 760, 1700], 5, [IK3.C.at[0], gy - 300, -900]); time = T;
      for (const p of [...madPups, ...fighters]) if (p.y > gy - 420 && !(p.respawnTimer > 0)) IK3.shadow([p.x, gy + 1, 0], 32, Math.max(0, gy - p.y), 0.6); } if (k < 1) fill('#2a0402', k < 0.5 ? 0 : (1 - k) * 2); }); });
    if (!good) return p0();
    const dark = (T >= 47.5 && T < 49.0) || (T >= 57.4 && T < 58.0) ? 0.6 : 0; if (dark) screen(() => fill('#000000', dark));
    for (const p of madPups) drawFighter(p);
  }; }
{ const g0 = drawMadFront; drawMadFront = function () {                              // embers between us and them
    const f = actor(); if (f && ok() && shown(f.action) >= 1) screen(() => guard(() => { look(); time = worldT(f.action.songT); IK3.motes(lowQuality() ? 10 : 26, '#ffd23f', 0.9, 11, [40, -190, 0], [1000, 700, 260], 4, [IK3.C.at[0], f.action.gy - 250, 130]); })); return g0();
  }; }
// (it covers the whole screen: no need to draw the stage under it)
const over = () => { const f = actor(); return !!f && ok() && shown(f.action) >= 1; };
{ const b0 = drawBackground; drawBackground = function (...a) { if (!over()) return b0.apply(this, a); }; }
{ const s0 = drawStage; drawStage = function (...a) { if (!over()) return s0.apply(this, a); }; }

// ================ GETTING READY (a piece at a time as a match with him in it starts: nothing to wait for later) ================
const parts = [() => IK3.floor('hellfire', 13000, 7600, '#1a0504', 14), () => pipe('in', '#7a0b0b'), () => pipe('out', '#ff2a1a'), coil, ...[0, 1, 2, 3, 4].flatMap(i => ['#3c0806', '#5e0f08'].map(c => () => IK3.cloud(i, c))),
  ...[0, 1, 2, 3, 4].flatMap(i => NIGHT.map(c => () => IK3.peak(i, 1.05, c, 9, '#000000', 1.5))), ...[0, 1, 2, 3, 4, 5].flatMap(i => [() => IK3.peak(i, 1.5, NIGHT[1], 9, '#000000', 1.3), () => IK3.rock(i, NIGHT[1]), () => IK3.rock(i, NIGHT[2])])];
let made = 0; const warm = () => { if (HELL3.bad || made >= parts.length || !ok()) return; const C0 = IK3.C, J0 = IK3.jobs; try { IK3.jobs = [{ M: parts[made++](), T: [0, 0, 0], R: [1, 0, 0, 0, 1, 0, 0, 0, 1], o: {} }]; IK3.dry = true; IK3.show(); } catch (e) { console.warn(e); HELL3.bad = true; } finally { IK3.dry = false; IK3.jobs = J0; IK3.C = C0; } setTimeout(warm, 45); };
{ const s0 = startMatch; startMatch = function (...a) { const r = s0.apply(this, a); if (!made && fighters.some(f => f.char === 'COLBALIAS')) setTimeout(warm, 1600); return r; }; }
}
