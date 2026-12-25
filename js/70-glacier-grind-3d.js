'use strict';
// ---------------- HUNTER: GLACIER GRIND, IN 2.5D (his GRAB ultimate) ----------------
// The place he takes them: a frozen lake at dusk, ringed with leaning spires of ice, the northern lights over it. It breaks as he goes: every slam
// throws up a crown of ice where they hit, and dragging them leaves a torn-up trench of it behind. All of it stays there till the end.
// Drawing only (the beats, the damage and his one-armed holds are still stepHunterGrindCut in 07-hits-grabs.js). No WebGL, SKETCH or PIXEL mode: the flat one.
const GLAC3 = { bad: false };
{
const { add, mul, nrm, crs, smo, grid, plate, PI2 } = R3.kit, D = S3.P;
const ok = () => !GLAC3.bad && !pixelMode && IK3.ok();
const ICE = '#a9dcf2', ICED = '#6fb2dc', DEEP = '#3f7fb4', SNOW = '#f2f9ff', ENVI = { L: [-0.5, -0.7, 0.5], dk: '#7f86c8', fog: '#c79ac0', from: 1100, to: 6500, thick: 0.8, ink: '#1a2a4c', w: 2.4, rim: '#ffd9ea', rimA: 0.3 };
const spireM = v => IK3.mesh('glacSpire' + v, K => { const n = 6, h = 100; grid(K, n, 4, (i, r) => { const a = i / n * PI2 + v, u = r / 4, q = (r === 4 ? 0.5 : (17 - 9 * u) * (0.8 + 0.4 * hash((i % n) * 3.7 + v * 9))); return [Math.cos(a) * q + 9 * u * u * (hash(v) - 0.5), -h * u * (r === 4 ? 1 : 0.9 + 0.12 * hash((i % n) + v)), Math.sin(a) * q]; }, (i, r) => r === 0 ? DEEP : r < 2 ? ICED : r < 4 ? ICE : SNOW, { wrap: true, ctr: [0, -40, 0], uv: () => [0, 0, 8] }); });
const slabM = v => IK3.mesh('glacSlab' + v, K => plate(K, [[-30, -8], [-12, -27], [16, -24], [32, -3], [20, 22], [-17, 25]].map(([x, y], i) => [x * (0.8 + 0.4 * hash(i + v * 7)), y * (0.8 + 0.4 * hash(i * 3 + v))]), [0, 0, 0], [1, 0, 0], [0, 0, 1], 11, v % 2 ? ICE : '#c9ecfa'));
const lakeM = () => IK3.mesh('glacLake', K => grid(K, 60, 40, (i, r) => [(i / 60 - 0.5) * 9000, 0, 700 - r / 40 * 5200], (i, r) => { const n = hash(i * 1.7 + r * 9.1); return n < 0.12 ? SNOW : n < 0.5 ? '#9fd0ea' : '#8cc3e4'; }, { ol: 0, ctr: [0, 900, 0], mode: 13 }));
const job = (M, T, o, x) => IK3.put(M, T, { ...o, ...x });
const fightCam = () => { IK3.C = { eye: [cam.x, cam.y - D3.TILT * D, D], at: [cam.x, cam.y, 0], f: D * camZ(), cf: [0, 0, -1], cr: [1, 0, 0], cd: [0, 1, D3.TILT] }; };
const bare = fn => { const z = camZ(); ctx.save(); try { ctx.translate(cam.x, cam.y); ctx.scale(1 / z, 1 / z); ctx.translate(-W / 2, -H / 2); IK3.jobs = []; fightCam(); fn(); } finally { ctx.restore(); IK3.jobs = []; } };
const marks = new WeakMap();                                                    // what he's broken so far: { crowns: [{ x, t }], trench: [{ x, t }] }
function broken(a) {
  let m = marks.get(a); if (!m) marks.set(a, m = { crowns: [], trench: [], last: -9 }); const T = a.songT, v = a.victim; if (a.lastSlam !== undefined && a.lastSlam !== m.last) { m.last = a.lastSlam; m.crowns.push({ x: a.slamX, t: T }); }
  if (T >= 29.6 && !m.dive) { m.dive = 1; m.crowns.push({ x: v.x, t: T }); } if (T >= 29.6 && T < 32.4 && !m.trench.some(q => Math.abs(q.x - v.x) < 42)) m.trench.push({ x: v.x, t: T }); return m;
}
const pop = u => u <= 0 ? 0 : u >= 1 ? 1 : 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2);
function crown(c, i, T, front) {                                                 // the ice thrown up round where they hit: the back of it behind them, a low lip in front
  const gy = STAGE.y, g = pop((T - c.t) / 0.16), big = 1 + 0.1 * i; for (let k = 0; k < 13; k++) { const b = k / 13 * PI2 + i, z = Math.sin(b) * 74 * big - 12; if (z > 8 !== front) continue; const h = (front ? 0.2 : 0.75) * (0.55 + 0.75 * hash(k * 3 + i * 7)) * big * g, x = c.x + Math.cos(b) * 112 * big; job(spireM(k % 4), [x, gy + 6, z], { s: 1, sx: 0.8, sz: 0.8, sy: Math.max(0.02, h), rz: Math.cos(b) * 0.6, rx: -Math.sin(b) * 0.4 }); if (k % 2) job(slabM(k % 3), [c.x + Math.cos(b) * 160 * big, gy - 7 * g, z * 1.4], { s: 0.55 + 0.3 * hash(k), rz: Math.cos(b) * 0.45 * g, ry: b }); }
  const u = (T - c.t) / 0.95; if (u > 0 && u < 1) for (let k = 0; k < 16; k++) { const b = hash(k * 2.3 + i) * PI2, z = Math.sin(b) * 330 * u; if (z > 8 !== front) continue; const y = gy - (420 + 420 * hash(k + i)) * u + 900 * u * u; if (y < gy) job(slabM(k % 3), [c.x + Math.cos(b) * (120 + 380 * hash(k * 5)) * u, y, z], { s: 0.2 + 0.35 * hash(k * 7), rx: T * 9 + k, rz: T * 7 }); }
}
function sky(T) {
  const vb = viewBounds(), L = vb.l - 80, w = vb.r - vb.l + 160, t0 = vb.t - 80, hz = cam.y + D3.TILT * -D, g = ctx.createLinearGradient(0, Math.min(t0, hz - 900), 0, hz + 40); g.addColorStop(0, '#1b1f55'); g.addColorStop(0.45, '#4c4f9c'); g.addColorStop(0.8, '#c784ac'); g.addColorStop(1, '#ffcfa8'); ctx.fillStyle = g; ctx.fillRect(L, t0, w, vb.b - t0 + 80);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let k = 0; k < 3; k++) for (let i = 0; i < 44; i++) { const x = L + i / 43 * w, q = Math.sin(i * 0.23 + T * (0.5 + 0.2 * k) + k * 2) * 60 + Math.sin(i * 0.11 - T * 0.4) * 70, y = hz - 330 - k * 110 + q, h = 210 + 80 * Math.sin(i * 0.7 + T * 2 + k), e = ctx.createLinearGradient(0, y - h, 0, y); e.addColorStop(0, 'rgba(90,120,255,0)'); e.addColorStop(0.75, k === 1 ? 'rgba(170,110,255,0.20)' : 'rgba(80,255,200,0.20)'); e.addColorStop(1, 'rgba(120,255,220,0)'); ctx.fillStyle = e; ctx.fillRect(x, y - h, w / 43 + 1, h); } ctx.restore();   // the northern lights
}
function lake(f) {
  const a = f.action, T = a.songT, m = broken(a), gy = STAGE.y, cx = (stageL() + stageR()) / 2; sky(T);
  bare(() => {
    job(lakeM(), [cx, gy, 0], {}, { line: 0 }); for (let i = 0; i < 15; i++) job(IK3.peak(i, 0.9 + 0.4 * hash(i), '#7d83bd', 0.5, '#fdeef6'), [cx + (i - 7) * 620 + 200 * hash(i * 3), gy + 10, -3300 - 500 * (i % 3)], { s: 9 + 5 * hash(i * 7) }, { line: 0.6 });
    for (let i = 0; i < 26; i++) { const x = cx + (i - 12.5) * 175 + 70 * (hash(i * 3.3) - 0.5), z = -520 - 620 * hash(i * 5.7), s = 2 + 3.4 * hash(i * 2.1); job(spireM(i % 4), [x, gy + 8, z], { s, ry: i, rz: (hash(i * 9) - 0.5) * 0.5 }); job(slabM(i % 3), [x + 90, gy - 4, z + 130], { s: 1 + hash(i), ry: i * 2, rz: 0.12 }); }   // the ring of spires
    m.crowns.forEach((c, i) => crown(c, i, T, false)); for (const q of m.trench) for (const k of [0, 1]) { const n = hash(q.x + k), g = pop((T - q.t) / 0.14); job(spireM(k + (n > 0.5 ? 2 : 0)), [q.x + 20 * n, gy + 6, -34 - 26 * k], { sx: 0.6, sz: 0.6, sy: Math.max(0.02, (0.3 + 0.4 * n) * g), rz: (n - 0.5) * 0.9, rx: -0.5 }); }
    IK3.show(ENVI);
  });
}
const inFront = f => bare(() => { const a = f.action, T = a.songT, m = broken(a); m.crowns.forEach((c, i) => crown(c, i, T, true)); IK3.show(ENVI);
  const lastC = m.crowns[m.crowns.length - 1]; if (lastC) { const u = (T - lastC.t) / 0.5; if (u > 0 && u < 1) { IK3.ring([lastC.x, STAGE.y - 3, 0], 60 + 560 * easeOut(u), 34 * (1 - u) + 2, '#e8fbff', 1 - u); IK3.dust([lastC.x, STAGE.y, 20], u, '#dff2ff', 10); } }
  ctx.save(); ctx.fillStyle = '#ffffff'; for (let i = 0; i < 70; i++) { const w = SW + 200, x = ((hash(i) * w - T * (70 + 120 * hash(i * 3))) % w + w) % w - OX - 100, y = (hash(i * 7) * SH + T * (50 + 90 * hash(i * 5))) % SH - OY, s = 2 + 4 * hash(i * 2); ctx.globalAlpha = 0.35 + 0.5 * hash(i * 11); ctx.fillRect(x, y, s, s); } ctx.restore(); });   // snow, blowing past
const flat = drawArctic; drawArctic = function (field = true) { const f = field && arcticCut(); if (!f || !ok()) return flat(field); try { lake(f); } catch (e) { console.warn(e); GLAC3.bad = true; flat(field); } };
const cage0 = drawCage; drawCage = function () { cage0(); const f = arcticCut(); if (!f || !ok()) return; try { inFront(f); } catch (e) { console.warn(e); GLAC3.bad = true; } };   // (drawn right after the two of them)
const parts = [lakeM, ...[0, 1, 2, 3].map(v => () => spireM(v)), ...[0, 1, 2].map(v => () => slabM(v))]; let made = 0;
const warm = () => { if (GLAC3.bad || made >= parts.length || !ok()) return; try { IK3.jobs = []; IK3.put(parts[made++](), [0, 0, 0]); IK3.dry = true; IK3.show(); } catch (e) { console.warn(e); GLAC3.bad = true; } finally { IK3.dry = false; IK3.jobs = []; } setTimeout(warm, 45); };
{ const s0 = startMatch; startMatch = function (...a) { const r = s0.apply(this, a); if (!made && fighters.some(f => f.char === 'HUNTER')) setTimeout(warm, 1700); return r; }; }
}
