'use strict';
// ---------------- COLBALIAS: TSUKUYOMI, IN 2.5D (his GRAB ultimate) ----------------
// Shot for shot after the scene where Itachi catches Kakashi in it (the user's clip): the EYE opens and drags you in. A burning red sky, a black
// sun, and everything alive turned to a NEGATIVE - black ink with white lines. They're bound to a cross on a black mirror of a floor, white
// ripples running out over it. He's there with a katana. One cut. Then there are two of him. A red moon - and the crosses go on for ever. Then
// so does HE: an army of him, all round them, and the clock's only gone down by ONE SECOND. Every blade goes in at once. The moon goes out; his
// eyes open in the dark, more and more of them; and the illusion cracks like glass.
// Drawing only: the timing, the damage and the launch are TSUKU / stepTsukuyomi in 08-transforms.js. (The kit: 50-intro-kit-3d.js.)
// (No WebGL, SKETCH or PIXEL mode: the flat drawing, on its own old clock - TSUKU_FLAT. The one before this, with the tar and the meteor, is parked
// in parked-ultimates/68-tsukuyomi-meteor-3d.js, in the folder above the source.)
const TSU3 = { bad: false };
{
const { add, sub, nrm, mix, smo, grid, plate, PI2 } = R3.kit, put = IK3.put;
const ok = () => !TSU3.bad && !pixelMode && IK3.ok();
const INK = '#dcdcdc', ENV = { L: [-0.4, -0.7, 0.6], dk: '#8a8a8a', from: 1e6, to: 2e6, ink: INK, w: 1.7, rim: null }, EYEENV = { ...ENV, L: [-0.2, -0.3, 1], dk: '#ffffff', w: 0 };
const all = () => [-OX - 60, -OY - 60, SW + 120, SH + 120];
const fill = (c, a = 1) => { if (a <= 0) return; ctx.save(); ctx.globalAlpha *= Math.min(1, a); ctx.fillStyle = c; ctx.fillRect(...all()); ctx.restore(); };
const pop = (t, d) => clamp(1 - t / d, 0, 1);

// ================ THE EYE THAT OPENS IT ================
function tomoe(c, r) {                                                          // one ring, three commas chasing each other round it
  c.strokeStyle = 'rgba(10,2,2,0.85)'; c.lineWidth = r * 0.035; c.beginPath(); c.arc(0, 0, r * 0.6, 0, PI2); c.stroke();
  c.fillStyle = '#080203'; c.beginPath(); c.arc(0, 0, r * 0.19, 0, PI2); c.fill();
  for (let i = 0; i < 3; i++) { c.save(); c.rotate(i / 3 * PI2); c.translate(r * 0.6, 0); c.beginPath(); c.arc(0, 0, r * 0.135, 0, PI2); c.fill();
    c.beginPath(); c.moveTo(r * 0.135, 0); c.bezierCurveTo(r * 0.15, r * 0.2, r * 0.02, r * 0.33, -r * 0.17, r * 0.36); c.bezierCurveTo(-r * 0.05, r * 0.26, -r * 0.04, r * 0.16, -r * 0.1, r * 0.09); c.closePath(); c.fill(); c.restore(); }
}
function iris(c, r) { const g = c.createRadialGradient(0, 0, r * 0.1, 0, 0, r); g.addColorStop(0, '#f01c1c'); g.addColorStop(0.75, '#b80a0a'); g.addColorStop(1, '#5a0000'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, PI2); c.fill(); tomoe(c, r); c.strokeStyle = '#0a0a0a'; c.lineWidth = r * 0.09; c.beginPath(); c.arc(0, 0, r, 0, PI2); c.stroke(); }
const eyeT = kind => IK3.tex('tsuEye' + kind, 1024, 1024, c => {
  c.fillStyle = '#eadfd4'; c.fillRect(0, 0, 1024, 1024); c.translate(512, 512); const s = c.createRadialGradient(0, 0, 190, 0, 0, 440); s.addColorStop(0, 'rgba(120,40,40,0)'); s.addColorStop(1, 'rgba(110,30,34,0.5)'); c.fillStyle = s; c.fillRect(-512, -512, 1024, 1024);
  if (kind === 'tomoe') iris(c, 158); else drawSharingan(c, 0, 0, 158, 0, 1);
});
const moonT = () => IK3.tex('tsuMoon', 1024, 1024, c => {                       // THE RED MOON: pale rose, dark seas on it
  c.fillStyle = '#cf6a68'; c.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 150; i++) { const x = hash(i * 3.1) * 1024, y = hash(i * 5.7) * 1024, r = 24 + 95 * hash(i * 2.3), dark = hash(i * 7.9) < 0.55, g = c.createRadialGradient(x, y, r * 0.2, x, y, r), n = dark ? '140,38,52' : '236,150,142'; g.addColorStop(0, `rgba(${n},${dark ? 0.5 : 0.4})`); g.addColorStop(0.7, `rgba(${n},${dark ? 0.36 : 0.24})`); g.addColorStop(1, `rgba(${n},0)`); c.fillStyle = g; c.beginPath(); c.ellipse(x, y, r, r * (0.55 + 0.45 * hash(i)), i, 0, PI2); c.fill(); }
  { const g = c.createRadialGradient(690, 270, 20, 690, 270, 170); g.addColorStop(0, 'rgba(50,8,20,0.85)'); g.addColorStop(0.6, 'rgba(70,12,26,0.55)'); g.addColorStop(1, 'rgba(70,12,26,0)'); c.fillStyle = g; c.fillRect(0, 0, 1024, 1024); }   // (the big dark sea, up on its right)
  const e = c.createRadialGradient(512, 512, 330, 512, 512, 512); e.addColorStop(0, 'rgba(90,8,20,0)'); e.addColorStop(1, 'rgba(70,6,16,0.8)'); c.fillStyle = e; c.fillRect(0, 0, 1024, 1024);
});
const ballM = () => IK3.mesh('tsuBall', K => grid(K, 36, 28, (i, r) => { const a = (i / 36 - 0.5) * Math.PI, e = (0.5 - r / 28) * Math.PI; return [Math.sin(a) * Math.cos(e), -Math.sin(e), Math.cos(a) * Math.cos(e)]; }, '#ffffff',
  { ol: 0, ctr: [0, 0, 0], uv: (i, r) => { const a = (i / 36 - 0.5) * Math.PI, e = (0.5 - r / 28) * Math.PI; return [0.5 + 0.5 * Math.sin(a) * Math.cos(e), 0.5 - 0.5 * Math.sin(e), 9]; } }));
function lids(open, k) {                                                         // the lids: a wide almond of light in the dark, a wet red edge to it, lashes
  const w = W * 0.4 * k, u = H * 0.5 * open * k, d = H * 0.4 * open * k, x = W / 2, y = H / 2, L = x - w, R = x + w, up = c => c.bezierCurveTo(x - w * 0.5, y - u, x + w * 0.42, y - u, R, y - 6), dn = c => c.bezierCurveTo(x + w * 0.5, y + d, x - w * 0.45, y + d, L, y + 10 * open);
  ctx.save(); const g = ctx.createRadialGradient(x, y, 60, x, y, W * 0.62 * k); g.addColorStop(0, '#2a0c0c'); g.addColorStop(0.6, '#120405'); g.addColorStop(1, '#000000');
  ctx.beginPath(); ctx.rect(...all()); ctx.moveTo(L, y + 10 * open); up(ctx); dn(ctx); ctx.fillStyle = g; ctx.fill('evenodd');
  ctx.beginPath(); ctx.moveTo(L, y + 10 * open); up(ctx); dn(ctx); ctx.save(); ctx.clip(); const s = ctx.createLinearGradient(0, y - u * 0.75, 0, y - u * 0.1); s.addColorStop(0, 'rgba(20,0,0,0.85)'); s.addColorStop(1, 'rgba(20,0,0,0)'); ctx.fillStyle = s; ctx.fillRect(L, y - u, w * 2, u); ctx.strokeStyle = '#8c1a14'; ctx.lineWidth = 16 * k; ctx.stroke(); ctx.restore();
  ctx.lineCap = 'round'; ctx.strokeStyle = '#000'; ctx.lineWidth = 15 * k; ctx.beginPath(); ctx.moveTo(L, y + 10 * open); up(ctx); ctx.stroke(); ctx.lineWidth = 6 * k; ctx.beginPath(); ctx.moveTo(R, y - 6); dn(ctx); ctx.stroke();
  ctx.fillStyle = '#000'; for (let i = 0; i < 9; i++) { const q = 0.12 + i * 0.095, m = 1 - q, px = m * m * m * L + 3 * m * m * q * (x - w * 0.5) + 3 * m * q * q * (x + w * 0.42) + q * q * q * R, py = y - 3 * m * q * u, dx = (q - 0.5) * 60 * k, l = (26 + 14 * Math.sin(i * 2)) * k; ctx.beginPath(); ctx.moveTo(px - 9 * k, py + 2); ctx.quadraticCurveTo(px + dx * 0.4, py - l * 0.6, px + dx, py - l); ctx.quadraticCurveTo(px + dx * 0.6, py - l * 0.3, px + 9 * k, py + 2); ctx.fill(); }
  ctx.strokeStyle = 'rgba(120,30,26,0.55)'; ctx.lineWidth = 5 * k; ctx.beginPath(); ctx.moveTo(L + w * 0.1, y - u * 0.42); ctx.bezierCurveTo(x - w * 0.5, y - u * 1.18, x + w * 0.42, y - u * 1.18, R + w * 0.06, y - u * 0.3); ctx.stroke(); ctx.restore();
}
function opening(k) {                                                           // tomoe whirling, faster, into the pinwheel - and in you go
  fill('#000000', clamp(k / 0.12, 0, 1)); const zoom = Math.pow(clamp((k - 0.66) / 0.3, 0, 1), 2.2), open = easeOut(clamp((k - 0.08) / 0.3, 0, 1)), morph = clamp((k - 0.42) / 0.16, 0, 1), spin = 1.2 * k + k * k * 22; IK3.cam([0, 0, lerp(1080, 560, zoom)], [0, 0, 0], 640);
  fill('#ac7e7b'); put(ballM(), [0, 0, 0], { s: 480, rz: spin, tex: eyeT('tomoe'), line: 0 }); if (morph > 0) put(ballM(), [0, 0, 0], { s: 481.5, rz: spin * 1.3, tex: eyeT('wheel'), line: 0, al: Math.min(0.999, morph) }); IK3.show(EYEENV); lids(open, 1 + 3 * zoom);
  FX3.glow(W / 2, H / 2, 420, 300, '#ff1a10', 0.35 * open * morph); fill('#960000', 0.6 * (k - 0.7) / 0.3); fill('#ffffff', (k - 0.9) / 0.1);
}

// ================ THE PLACE ================
// the sky: hot orange-red, darker down at the ground, smudges of black cloud tearing across it
const smudge = i => IK3.tex('tsuSmudge' + i, 512, 160, c => { for (let k = 0; k < 46; k++) { const u = hash(k * 3.7 + i * 11), x = 60 + 392 * u, y = 80 + (hash(k * 5.1 + i) - 0.5) * 84 * Math.sin(u * Math.PI), r = 14 + 34 * hash(k * 2.9 + i * 3); c.save(); c.translate(x, y); c.scale(2.2, 0.8); const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, 'rgba(34,6,4,0.34)'); g.addColorStop(1, 'rgba(34,6,4,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, PI2); c.fill(); c.restore(); } }).cv;
const horizon = () => clamp(IK3.P(add(IK3.C.eye, nrm([IK3.C.cf[0], 0, IK3.C.cf[2]]), 9000)).y, -OY - 900, H + OY + 900);
function sky(T, fast = 1) {
  const hz = horizon(), g = ctx.createLinearGradient(0, hz - 820, 0, hz + 10); g.addColorStop(0, '#b8432a'); g.addColorStop(0.5, '#a5331f'); g.addColorStop(0.82, '#7c160d'); g.addColorStop(1, '#4a0605'); ctx.fillStyle = g; ctx.fillRect(-OX - 400, -OY - 400, SW + 800, SH + 800);
  for (let i = 0; i < 22; i++) { const far = i % 3, z = -3000 - far * 800, L = 9000, x = ((hash(i * 3.3) * L + T * fast * (420 + 260 * far)) % L) - L / 2, q = IK3.P([IK3.C.eye[0] + x, -260 - 235 * (i % 9) - 200 * hash(i * 5.7), IK3.C.eye[2] + (IK3.C.cf[2] > 0 ? -z : z)]); if (!q.on) continue; const w = (900 + 900 * hash(i * 2.2)) * q.k, h = w * (0.2 + 0.16 * hash(i * 4)); ctx.drawImage(smudge(i % 4), q.x - w / 2, q.y - h / 2, w, h); }
}
function ripple(p, r, a, w = 1.6) {                                             // a thin white ring, lying on the black
  if (a <= 0.02 || r <= 1) return; ctx.save(); ctx.strokeStyle = `rgba(205,205,205,${a})`; ctx.lineWidth = w; ctx.beginPath(); let pen = false;
  for (let i = 0; i <= 56; i++) { const b = i / 56 * PI2, q = IK3.P([p[0] + Math.cos(b) * r, 0, p[2] + Math.sin(b) * r]); if (q.z < 30) { pen = false; continue; } if (pen) ctx.lineTo(q.x, q.y); else ctx.moveTo(q.x, q.y); pen = true; } ctx.stroke(); ctx.restore();
}
const ripples = (p, T, R, n = 4, a = 0.75) => { for (let i = 0; i < n; i++) { const u = (T * 0.42 + i / n) % 1; ripple(p, 24 + R * u, a * (1 - u)); } };
function ground() { const hz = horizon(); if (hz > H + OY + 400) return; const g = ctx.createLinearGradient(0, hz, 0, hz + 620); g.addColorStop(0, '#050404'); g.addColorStop(0.3, '#101010'); g.addColorStop(1, '#1a1a1a'); ctx.fillStyle = g; ctx.fillRect(-OX - 400, hz, SW + 800, SH + 1800); ctx.fillStyle = 'rgba(255,120,80,0.3)'; ctx.fillRect(-OX - 400, hz - 1, SW + 800, 2); }
const roll = a => { const s = 1 + Math.abs(a) * 0.95; ctx.translate(W / 2, H / 2); ctx.rotate(a); ctx.scale(s, s); ctx.translate(-W / 2, -H / 2); };
const facing = at => { const d = nrm(sub(IK3.C.eye, at)); return { rx: -Math.asin(clamp(d[1], -1, 1)), ry: -Math.atan2(d[0], d[2]) }; };
function redMoon(at, r, rz = 0.2) { const q = IK3.P(at); if (!q.on) return; const R = r * q.k, g = ctx.createRadialGradient(q.x, q.y, R * 0.9, q.x, q.y, R * 1.42); g.addColorStop(0, 'rgba(40,4,14,0.85)'); g.addColorStop(0.35, 'rgba(60,6,16,0.45)'); g.addColorStop(1, 'rgba(60,6,16,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(q.x, q.y, R * 1.45, 0, PI2); ctx.fill(); put(ballM(), at, { ...facing(at), s: r, rz, tex: moonT(), line: 0 }); IK3.show(EYEENV); }
function blackSun(at, r) { const q = IK3.P(at); if (!q.on) return; const R = r * q.k, g = ctx.createRadialGradient(q.x, q.y, R * 0.55, q.x, q.y, R * 1.7); g.addColorStop(0, '#080202'); g.addColorStop(0.3, 'rgba(20,3,3,0.8)'); g.addColorStop(1, 'rgba(60,8,6,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(q.x, q.y, R * 1.8, 0, PI2); ctx.fill(); }

// ================ THE CROSS AND THE BLADES ================
const S = 1.15, LIFT = 46, BODY = 13;                                            // how big people are in here; how far their feet hang off the floor; how far they stand out from the wood
// (made to measure: M = where this fighter's hands and head come when their arms are out)
const crossM = M => IK3.mesh('tsuCross' + M.key, K => {
  const top = -LIFT + M.beam * S, h = M.half * S + 26, W0 = '#141414', st = (pts, n, z, x0, x1, y0, y1, along) => { for (let i = 0; i < n; i++) { const u = hash(i * 3.3 + x0), v = hash(i * 7.7 + y0), l = 8 + 26 * hash(i * 1.9), x = lerp(x0 + 3, x1 - 3, u), y = lerp(y0 + 3, y1 - 3, v), a = along ? [Math.min(x1 - 2, x + l), y + 0.9] : [x + 0.9, Math.min(y1 - 2, y + l)]; plate(K, [[x, y], [a[0], y], [a[0], a[1]], [x, a[1]]], [0, 0, z], [1, 0, 0], [0, 1, 0], 0.5, i % 4 ? '#4c4c4c' : '#a8a8a8', { mode: 1, ol: 0 }); } };
  IK3.boxTo(K, -15, top - 34, -9, 15, 30, 9, W0, { mode: 1 }); IK3.boxTo(K, -h, top - 13, -7, h, top + 13, 10, W0, { mode: 1 });
  st(0, 46, 9.3, -15, 15, top + 14, 0, false); st(0, 8, 9.3, -15, 15, top - 34, top - 14, false); st(0, 60, 10.3, -h, h, top - 13, top + 13, true);
});
const cuffM = () => IK3.mesh('tsuCuff', K => { IK3.boxTo(K, -4.5, -11, -3, 4.5, 11, 3, '#1c1c1c', { mode: 1 }); for (const y of [-8, 8]) IK3.boxTo(K, -1.2, y - 1.2, 3, 1.2, y + 1.2, 4.2, '#d0d0d0', { mode: 1, ol: 0 }); });
// a katana, its point at 0 and the rest of it going back along -x: black, with one white edge
const bladeM = () => IK3.mesh('tsuBlade', K => {
  const L = 92, up = u => -7 * Math.sin(u * 1.9) , n = 9, a = [], b = [], e = []; for (let i = 0; i <= n; i++) { const u = i / n, x = -u * L; a.push([x, up(u) + (i ? -2.6 : 0)]); b.unshift([x, up(u) + (i ? 2.4 : 0)]); }
  for (let i = 0; i <= n; i++) { const u = i / n; e.push([-u * L, up(u) + (i ? 2.6 : 0)]); } for (let i = n; i >= 0; i--) { const u = i / n; e.push([-u * L, up(u) + (i ? 1.1 : 0)]); }
  for (let i = 0; i < n; i++) { plate(K, [a[i], a[i + 1], b[n - i - 1], b[n - i]], [0, 0, 0], [1, 0, 0], [0, 1, 0], 1.6, '#161616', { mode: 1 }); plate(K, [e[i], e[i + 1], e[2 * n - i], e[2 * n + 1 - i]], [0, 0, 0], [1, 0, 0], [0, 1, 0], 2.1, '#ffffff', { mode: 1, ol: 0 }); }
  const y = up(1); IK3.boxTo(K, -L - 3, y - 6, -5, -L, y + 6, 5, '#2a2a2a', { mode: 1 }); for (let i = 0; i < 6; i++) IK3.boxTo(K, -L - 8 - i * 5, y - 2.3, -2.3, -L - 3 - i * 5, y + 2.3, 2.3, i % 2 ? '#d8d8d8' : '#1a1a1a', { mode: 1, ol: i ? 0 : 1 });
});
const along = d => ({ rz: Math.asin(clamp(d[1], -1, 1)), ry: Math.atan2(d[2], d[0]) });
const blade = (tip, d, s = S, spin = 0) => put(bladeM(), tip, { ...along(d), s, rx: spin });
// every blade that goes into them: when, where on their body, and which way it was going. n = how many so far have gone in
const STABS = i => { if (i < 3) return { p: [[-3, 0], [6, 7], [-6, -4]][i], d: nrm([[-0.86, -0.34, -0.36], [0.8, -0.16, -0.55], [-0.85, -0.1, -0.5]][i]) }; const a = i * 2.4 + 0.5; return { p: [(hash(i * 3.1) - 0.5) * 17, (hash(i * 9.3) - 0.42) * 34], d: nrm([Math.sign(Math.cos(a)) * (0.6 + 0.4 * Math.abs(Math.cos(a))), -0.24 + 0.34 * Math.sin(a), -0.4]) }; };
const hitAt = i => { const C = TSUKU, s = C.stabs; return i < s.length ? s[i] + C.lunge : C.mass; };
function impaled(T, M, from = 0, late = 1e9) {                                  // (each one comes in over its last tenth of a second, then stays, quivering)
  const N = TSUKU.stabs.length + 7; for (let i = from; i < N; i++) { const t = T - hitAt(i), j = i < TSUKU.stabs.length ? 0 : hash(i) * 0.05; if (t < -0.13 - j || i >= late) continue; const s = STABS(i), out = 150 * Math.pow(clamp(-t / 0.13, 0, 1), 1.4), q = t > 0 ? 0.06 * Math.sin(t * 70) * pop(t, 0.35) : 0;
    const d = nrm(add(s.d, [0, q, 0])), tip = add([s.p[0] * S, -LIFT + (M.beam * 0.72 + s.p[1]) * S, BODY + 5], s.d, -out); blade(tip, d); }
}

// ================ THE PEOPLE ================
const lum = c => { const v = d3Col(c || '#888888'); return 0.3 * v[0] + 0.6 * v[1] + 0.1 * v[2]; };
const NEG = 'grayscale(1) brightness(2.3) invert(1)';                            // him: everything goes to black, and his ink lines to white
const pale = g => lum(g.color) > 0.42 ? 'grayscale(1) contrast(1.35) brightness(1.08)' : 'invert(1) grayscale(1) contrast(1.35) brightness(1.05)';   // them: always the pale thing in the picture, whatever colour they are
const looks = new WeakMap(), armed = L => { let k = looks.get(L); if (!k) looks.set(L, k = { ...L, greatsword: true, katana: true }); return k; };     // (him, with a katana)
function figure(p, th, ps, sword) {
  const g = figureOf(p), fig = { ...g, x: 0, y: 0, vx: 0, vy: 0, face: Math.cos(th) >= -0.0001 ? 1 : -1, squash: 0, pose: ps, noScythe: !sword, sheathed: false }; if (sword) fig.look = armed(g.look);
  if (g.d3) fig.d3 = { ...g.d3, f: fig.face, th, w: 0, up: 0, sty: 0, seal: 0, live: undefined, still: false, gr: !!sword }; return fig;
}
const ink = (fig, filter) => { ctx.save(); ctx.filter = filter; drawFigure(fig, { tint: FIG_OUTLINE_COLOR, outline: FIG_OUTLINE }); drawFigure(fig, {}); ctx.restore(); D3.pend = null; };
function stand(p, at, yaw, ps, o = {}) {                                        // somebody, stood in there. (Seen from above they're foreshortened, the way the cross is)
  const q = IK3.P(at); if (!q.on) return; const s = (o.s || S) * q.k, dip = o.flat ? 1 : Math.sqrt(1 - Math.pow(clamp(IK3.C.cf[1], -0.95, 0.95), 2)); ctx.save(); ctx.translate(q.x, q.y); ctx.scale(s, s * dip); ink(figure(p, IK3.turn(yaw), ps, o.sword), o.filter || NEG); ctx.restore();
}
const measured = new WeakMap(), HANG = { legA: [0.07, 0.03], legB: [-0.03, 0.05], armA: [1.6, 0], armB: [1.6, 0], wide: Math.PI / 2 }, FLATHANG = { ...HANG, armA: [1.57, 0], armB: [-1.57, 0], wide: 0 };
function measure(v) {
  const g = figureOf(v); let M = measured.get(g.look); if (M) return M; let beam = -72, half = 42, head = -88;
  try { const t = d3Build(figure(v, Math.PI / 2, pose(HANG)), { noHair: true }, 0).tips; const hs = [t.hA, t.hB].filter(Boolean); if (hs.length && t.head) { beam = hs.reduce((a, h) => a + h.y, 0) / hs.length; half = Math.max(...hs.map(h => Math.abs(h.x))); head = t.head.y; } } catch (e) {}
  if (!Number.isFinite(beam + half + head)) { beam = -72; half = 42; head = -88; } M = { beam, half, head, key: Math.round(beam) + '_' + Math.round(half) }; measured.set(g.look, M); return M;
}
function hanging(T, jolt, one = 0) {                                            // how they're hanging: breathing hard, straining at the cuffs, thrown about by every hit
  const br = Math.sin(T * 5.2 + one), j = clamp(jolt * 4, 0, 1), sh = Math.sin(T * 71 + one) * j;
  return { lean: 0.05 + 0.05 * br - 0.26 * j + 0.05 * sh, bob: 0.7 * br, legA: [0.09 + 0.05 * br + 0.42 * j, 0.06 + 0.5 * j], legB: [-0.02 - 0.03 * br + 0.2 * j, 0.06 + 0.34 * j], ch: 0.05 * br + 0.14 * sh };
}
function victim(v, T, jolt, M, at = [0, 0, 0], yaw = Math.PI / 2) {
  const h = hanging(T, jolt), d3 = !!figureOf(v).d3, b = d3 ? HANG : FLATHANG, { ch, ...r } = h, ps = pose({ ...b, ...r, armA: [b.armA[0] + ch, 0.08 * ch], armB: [b.armB[0] - ch * 0.6, 0] });
  stand(v, add(at, [Math.sin(yaw - Math.PI / 2) * -BODY, -LIFT, Math.cos(yaw - Math.PI / 2) * BODY]), yaw, ps, { filter: pale(figureOf(v)) });
}
const cuffs = M => { for (const s of [-1, 1]) put(cuffM(), [s * (M.half - 7) * S, -LIFT + M.beam * S, BODY + 6]); };
function bound(v, T, a, M, late) { put(crossM(M), [0, 0, 0]); IK3.show(ENV); victim(v, T, a.jolt || 0, M); cuffs(M); impaled(T, M, 0, late); IK3.show(ENV); }   // THE lot: wood, them on it, the cuffs, and whatever's in them so far

const HOLD = (T, i = 0) => { const b = Math.sin(T * 2.1 + i); return pose({ lean: 0.04 + 0.02 * b, bob: 0.8 * b, legA: [0.22, 0.1], legB: [-0.22, 0.1], armA: [0.75 + 0.05 * b, -1.15], armB: [0.55 + 0.05 * b, -1.25], sw: 2.75 + 0.05 * b }); };   // blade up in front of him
const THRUST = (u, i = 0) => { const e = easeOut(clamp(u, 0, 1)); return pose({ lean: lerp(-0.12, 0.34, e), bob: -3 * e, legA: [lerp(0.2, 0.75, e), lerp(0.2, 0.55, e)], legB: [lerp(-0.2, -0.62, e), 0.1], armA: [lerp(0.5, 1.5, e), lerp(-0.9, -0.1, e)], armB: [lerp(0.4, 1.3, e), lerp(-1.1, -0.2, e)], sw: lerp(1.95, 1.62, e) }); };
// HIS ARMY: he's drawn once for each way round he can be standing, and those pictures are stamped out by the hundred
let army = { look: null, n: 0 }; const WAYS = 16, SPR = 340;
function soldier(f, th, lunge) {
  const g = figureOf(f); if (army.look !== g.look) { for (const k of [...IK3.texs.keys()]) if (k.startsWith('tsuMan')) IK3.texs.delete(k); army = { look: g.look, n: 0 }; }
  const w = ((Math.round(th / PI2 * WAYS) % WAYS) + WAYS) % WAYS, key = 'tsuMan' + w + (lunge ? 'L' : 'H'), had = IK3.texs.get(key); if (had) return had.cv; army.n++;
  return IK3.tex(key, SPR, SPR, c => { c.translate(SPR / 2, SPR * 0.86); c.scale(1.85, 1.85); ink(figure(f, w / WAYS * PI2, lunge ? THRUST(1) : HOLD(0), true), NEG); }).cv;
}
function rank(f, list, T) {                                                     // [x, z, how far in he's lunged, seed, how there he is] - the far ones first
  const L = list.map(m => ({ m, q: IK3.P([m[0], 0, m[1]]) })).filter(o => o.q.on && o.q.z > 60 && o.q.x > -OX - 200 && o.q.x < W + OX + 200).sort((a, b) => b.q.z - a.q.z), dip = Math.sqrt(1 - Math.pow(clamp(IK3.C.cf[1], -0.95, 0.95), 2));
  for (const { m, q } of L) { const s = S * q.k / 1.85, yaw = Math.atan2(-m[1], -m[0]), P = soldier(f, IK3.turn(yaw), m[2] > 0.5), up = 1 + 0.012 * Math.sin(T * 2.3 + m[3] * 9); ctx.save(); ctx.globalAlpha *= clamp(m[4] ?? 1, 0, 1); ctx.translate(q.x, q.y); ctx.scale(s, s * dip * up); ctx.drawImage(P, -SPR / 2, -SPR * 0.86); ctx.restore(); }
}

// ================ PICTURES WITHIN IT ================
function theirEye(t, shut = 0) {                                                // THEIR EYE, right up close: a black eyeball, a pale ring shrunk to nothing, white cracks running out from it
  const x = W / 2 + Math.sin(t * 90) * 3, y = H / 2 + Math.cos(t * 77) * 3, w = W * 0.37, op = easeOut(clamp(t / 0.09, 0, 1)) * (1 - shut), u = H * 0.5 * op, d = H * 0.38 * op, L = x - w, R = x + w, lid = () => { ctx.moveTo(L, y + 26); ctx.bezierCurveTo(x - w * 0.55, y - u, x + w * 0.4, y - u, R, y - 14); ctx.bezierCurveTo(x + w * 0.5, y + d, x - w * 0.4, y + d, L, y + 26); };
  fill('#c9c9c9'); ctx.save(); ctx.fillStyle = '#0c0c0c'; ctx.beginPath(); ctx.moveTo(-OX - 60, -OY - 60); ctx.lineTo(W + OX + 60, -OY - 60); ctx.lineTo(W + OX + 60, H * 0.8); ctx.quadraticCurveTo(x, H * 1.02, -OX - 60, H * 0.72); ctx.fill();
  ctx.strokeStyle = '#4a4a4a'; ctx.lineWidth = 2; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(L + 60 + i * 9, y + d * 0.78 + 14 + i * 5); ctx.quadraticCurveTo(x, y + d * 0.98 + 16 + i * 6, R - 70 - i * 7, y + d * 0.74 + 8 + i * 5); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(L + 20, y - u * 0.55); ctx.bezierCurveTo(x - w * 0.5, y - u * 1.12, x + w * 0.4, y - u * 1.12, R - 10, y - u * 0.5); ctx.lineWidth = 4; ctx.stroke();
  ctx.beginPath(); lid(); ctx.fillStyle = '#000'; ctx.fill(); ctx.save(); ctx.clip();
  ctx.lineCap = 'round'; for (let i = 0; i < 18; i++) { let a = i / 18 * PI2 + hash(i) * 0.3, r = w * 0.92, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * 0.62; const end = 0.35 + 0.2 * hash(i * 3), n = 7; ctx.strokeStyle = i % 3 ? '#8d8d8d' : '#e8e8e8'; for (let k = 1; k <= n; k++) { const e = r * lerp(1, end, k / n * clamp(t / 0.12, 0, 1)), b = a + (hash(i * 7 + k) - 0.5) * 0.22, qx = x + Math.cos(b) * e, qy = y + Math.sin(b) * e * 0.62; ctx.lineWidth = 3.4 * (1 - k / (n + 2)); ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(qx, qy); ctx.stroke(); px = qx; py = qy; } }
  const r = lerp(120, 44, easeOut(clamp(t / 0.16, 0, 1))); ctx.fillStyle = '#bdbdbd'; ctx.beginPath(); ctx.arc(x, y - 6, r, 0, PI2); ctx.fill(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = r * 0.16; ctx.stroke(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y - 6, r * 0.24, 0, PI2); ctx.fill(); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(x + r * 0.34, y - 6 + r * 0.36, r * 0.09, 0, PI2); ctx.fill(); ctx.restore();
  ctx.strokeStyle = '#f4f4f4'; ctx.lineWidth = 15; ctx.lineJoin = 'round'; ctx.beginPath(); lid(); ctx.stroke(); ctx.restore();
}
function streaks(T, cx, cy) { fill('#8f2415'); ctx.save(); for (let i = 0; i < 46; i++) { const a = i / 46 * PI2 + hash(i) * 0.12 + Math.floor(T * 24) * 0.7, w = 0.02 + 0.05 * hash(i * 3), r = 1600; ctx.fillStyle = i % 2 ? 'rgba(60,8,6,0.5)' : 'rgba(198,74,46,0.5)'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); ctx.lineTo(cx + Math.cos(a + w) * r, cy + Math.sin(a + w) * r); ctx.fill(); } ctx.restore(); }
function sweep(t) {                                                             // long blades going past, right in front of us
  fill('#93281a'); ctx.save(); for (let i = 0; i < 16; i++) { ctx.fillStyle = i % 2 ? 'rgba(70,10,8,0.45)' : 'rgba(205,80,50,0.35)'; const y = hash(i * 3 + Math.floor(t * 30)) * H; ctx.fillRect(-OX - 60, y, SW + 120, 6 + 26 * hash(i * 5)); }
  for (let i = 0; i < 4; i++) { const u = clamp((t - i * 0.035) / 0.13, 0, 1); if (u <= 0) continue; const th = 26 + i * 17, y = 96 + i * 142 + i * i * 6, x = lerp(-W * 1.5, 0, easeOut(u)) + 260 * t, L = W * 1.32, bow = 34; ctx.save(); ctx.translate(x - 60, y); ctx.lineJoin = 'round';
    const edge = (a, b) => { ctx.beginPath(); ctx.moveTo(-80, a); ctx.quadraticCurveTo(L * 0.5, a - bow, L, a + bow * 0.4); ctx.lineTo(L * 0.94, b + bow * 0.4); ctx.quadraticCurveTo(L * 0.5, b - bow, -80, b); ctx.closePath(); }; edge(-th * 0.5, th * 0.75); ctx.fillStyle = '#2e2e2e'; ctx.fill(); edge(-th * 0.5, th * 0.4); ctx.fillStyle = '#060606'; ctx.fill(); edge(-th * 0.62, -th * 0.46); ctx.fillStyle = '#ffffff'; ctx.fill();
    const gx = ((t * 3.4 + i * 0.21) % 1) * L; ctx.save(); edge(-th * 0.5, th * 0.4); ctx.clip(); ctx.fillStyle = '#ffffff'; for (const [o, w] of [[0, th * 1.5], [th * 2.1, th * 0.5]]) { ctx.beginPath(); ctx.moveTo(gx + o, th); ctx.lineTo(gx + o + w, th); ctx.lineTo(gx + o + w + th * 1.6, -th * 1.6); ctx.lineTo(gx + o + th * 1.6, -th * 1.6); ctx.fill(); } ctx.restore(); ctx.restore(); } ctx.restore();
}
function redEye(x, y, w, side, open, spin, wheel, a, glow) {                    // one of HIS eyes, in the dark. side: -1 the left one, 1 the right
  if (a <= 0 || open <= 0.02) return; const h = w * 0.36 * open; ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.scale(side, 1); if (glow) { ctx.save(); ctx.scale(1, 0.62); FX3.glow(0, 0, w * 1.05, w * 0.95, '#ffffff', 0.55 * glow); ctx.restore(); }
  const shape = () => { ctx.beginPath(); ctx.moveTo(-w * 0.44, h * 0.42); ctx.bezierCurveTo(-w * 0.24, -h * 0.55, w * 0.12, -h * 0.95, w * 0.56, -h * 0.62); ctx.bezierCurveTo(w * 0.42, h * 0.2, w * 0.2, h * 0.72, -w * 0.08, h * 0.74); ctx.bezierCurveTo(-w * 0.24, h * 0.74, -w * 0.36, h * 0.6, -w * 0.44, h * 0.42); ctx.closePath(); };
  shape(); ctx.fillStyle = '#f2efec'; ctx.fill(); ctx.save(); ctx.clip(); ctx.save(); ctx.translate(w * 0.03, -h * 0.02); ctx.rotate(spin); const r = w * 0.2; if (wheel < 1) iris(ctx, r); if (wheel > 0) drawSharingan(ctx, 0, 0, r, 0, wheel * a); ctx.restore(); ctx.fillStyle = 'rgba(0,0,0,0.42)'; ctx.fillRect(-w, -h * 1.2, w * 2, h * 0.72); ctx.restore();
  ctx.lineJoin = 'round'; ctx.strokeStyle = '#000'; ctx.lineWidth = w * 0.018; shape(); ctx.stroke(); ctx.lineCap = 'round'; ctx.lineWidth = w * 0.06; ctx.beginPath(); ctx.moveTo(-w * 0.46, h * 0.46); ctx.bezierCurveTo(-w * 0.24, -h * 0.6, w * 0.12, -h * 1.02, w * 0.62, -h * 0.7); ctx.stroke(); ctx.restore();
}
const PAIRS = [[0, 0], [-1.35, -0.72], [1.3, -0.95], [1.42, 0.62], [-1.2, 0.98], [0.15, -1.75], [-0.1, 1.8], [-2.7, 0.1], [2.75, -0.15], [-2.5, -1.7], [2.5, -1.85], [2.6, 1.6], [-2.6, 1.75], [-4, -0.85], [4, 0.8], [-3.95, 1.1], [4.05, -1.1]];
function eyesInTheDark(t, len) {                                                // his eyes open in it. Then more of them. Then more
  fill('#030101'); const back = smo(0.3, len, t), z = lerp(1.18, 0.5, back), wheel = smo(0.5, 0.72, t), sp = t * t * 9;
  PAIRS.forEach(([px, py], i) => { const t0 = i ? 0.3 + 0.032 * i : 0, op = easeOut(clamp((t - t0) / 0.16, 0, 1)); if (op <= 0) return; const x = W / 2 + px * 330 * z, y = H / 2 + py * 190 * z, w = (i ? 118 : 176) * z; for (const s of [-1, 1]) redEye(x + s * (i ? 105 : 150) * z, y, w, s, op, s * (sp + i), wheel, 1, i ? 0 : 1); });
}
function words(txt, y, size, a, col = '#ffffff') { if (a <= 0) return; ctx.save(); ctx.globalAlpha = Math.min(1, a); ctx.font = hudFont(size); ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.26; ctx.strokeStyle = '#000'; ctx.fillStyle = col; ctx.strokeText(txt, W / 2, y); ctx.fillText(txt, W / 2, y); ctx.restore(); }

// ================ THE SHOTS ================ (t: into the shot, u: 0..1 through it)
const FIELD = []; for (let r = 0; r < 6; r++) for (let i = -5; i <= 5; i++) { if (Math.abs(i) < 1 && r < 5) continue; FIELD.push([(i + (hash(r * 9 + i) - 0.5) * 0.3) * 205, -r * 245 - 60 * hash(i * 3 + r), r * 12 + i]); }
const CROWD = []; for (let r = 0; r < 8; r++) { const R = 150 + r * 74, n = 9 + r * 6; for (let i = 0; i < n; i++) { const a = (i + 0.5 * (r % 2) + 0.3 * hash(r * 31 + i)) / n * PI2; CROWD.push([Math.cos(a) * R, Math.sin(a) * R, r, hash(r * 17 + i * 3)]); } }
const near = (x, z) => Math.abs(x) < 60 && z > 0;                                // (nobody stands right in front of the lens)
const GLINT = k => [lerp(-20, -36, k) * S, lerp(-80, -150, k) * S, 0];           // (a gleam running up his blade)
const SHOTS = [
  [1.2, (t, u, T, a, f, v, M) => {                                              // the sky, the black sun - down onto them, from their feet
    const e = smo(0.12, 1, u); IK3.cam([lerp(30, 10, e), -9, lerp(190, 158, e)], [lerp(-150, 0, e), lerp(-330, -112 * S, e), -40], 560); roll(0.12 * (1 - e)); sky(T, 1.6); blackSun([-1500, -2650, -2300], 170); ground(); ripples([0, 0, 0], T, 420); bound(v, T, a, M, 0); }],
  [2.0, (t, u, T, a, f, v, M) => {                                              // from high up: the two of them, alone out there
    IK3.shot([72, -62, 30], 2.25 + 0.2 * u, 0.42 + 0.12 * u, 0.55, 700); sky(T); ground(); ripples([0, 0, 0], T, 330, 4, 0.8); ripples([165, 0, 90], T + 0.4, 220, 3, 0.7); bound(v, T, a, M, 0); stand(f, [165, 0, 90], Math.atan2(-90, -165), HOLD(T), { sword: true }); }],
  [2.72, (t, u, T, a, f, v, M) => {                                             // HIM, side-on, the blade standing in front of his face
    IK3.shot([6, -92 * S, 0], 5.4 + 0.5 * u, 0, 0.02, 700); sky(T, 2.4); stand(f, [26, 0, 0], Math.PI * 0.7, HOLD(T, 2), { sword: true, flat: true });
    const k = smo(0.2, 0.9, u), q = IK3.P(add([26, 0, 0], GLINT(k))); FX3.glow(q.x, q.y, 40, 70, '#ffffff', 0.9 * Math.sin(k * Math.PI)); }],
  [3.08, (t, u, T, a, f, v, M) => {                                             // the first one goes in
    const k = pop(T - hitAt(0), 0.3) * (T >= hitAt(0) ? 1 : 0); IK3.shot([4 + 5 * k * Math.sin(T * 80), -LIFT + M.beam * 0.72 * S, 0], 6 + 1.3 * u, 0.42, 0.12, 700); sky(T); ground(); bound(v, T, a, M, 1); }],
  [3.62, t => theirEye(t, smo(0.3, 0.38, t))],
  [4.0, (t, u, T, a, f, v, M) => {                                              // ...and there are TWO of him: one steps out of the other. Left, right
    const tall = clamp(-88 / M.head, 0.7, 1.1); IK3.shot([0, -84 / tall, 0], (2.5 + 0.25 * u) * tall, -0.1 + 0.2 * u, -0.06, 640); sky(T); ground(); ripples([0, 0, 0], T, 300); bound(v, T, a, M, 1); const p1 = clamp((T - hitAt(1) + 0.16) / 0.16, 0, 1), p2 = clamp((T - hitAt(2) + 0.16) / 0.16, 0, 1), split = easeOut(clamp(t / 0.26, 0, 1));
    const x2 = lerp(-122, 122, split); if (split < 1) { ctx.save(); ctx.globalAlpha = 0.4; for (const g of [0.18, 0.36]) stand(f, [lerp(x2, -122, g), 0, 70], x2 > 0 ? Math.PI * 1.08 : 0.08, HOLD(T), { sword: true }); ctx.restore(); }
    stand(f, [lerp(-122, -112, p2), 0, 70], -0.22, p2 > 0 ? THRUST(p2) : HOLD(T, 1), { sword: true }); if (split > 0.02) stand(f, [lerp(x2, 112, p1), 0, 70], Math.PI + 0.22, p1 > 0 ? THRUST(p1) : HOLD(T, 3), { sword: true }); }],
  [5.0, (t, u, T) => { IK3.cam([0, -200, 0], [0, -1100, -2400], 640); sky(T, 0.8); redMoon(add(IK3.C.eye, IK3.C.cf, 2400), lerp(760, 640, u), 0.2); }],
  [5.4, (t, u, T, a, f, v, M) => {                                              // the crosses go on for ever, and they're on every one
    IK3.cam([70 - 60 * u, -22, 330 - 50 * u], [10, -215, -500], 520); roll(-0.17 + 0.05 * u); sky(T); redMoon([-420, -1330, -2600], 250); ground(); const j = a.jolt || 0;
    for (let r = 5; r >= 0; r--) { const row = FIELD.filter((c, i) => c[2] - r * 12 >= -5 && c[2] - r * 12 <= 5 && IK3.P([c[0], -80, c[1]]).z > 70); for (const c of row) put(crossM(M), [c[0], 0, c[1]], { ry: 0.0016 * c[0] }); IK3.show(ENV); for (const c of row) { const yaw = Math.PI / 2 + 0.0016 * c[0]; copy(v, M, [c[0], 0, c[1]], yaw, T, c[2]); } } }],
  [6.1, (t, u, T, a, f, v, M) => {                                              // from above again: and then HE's everywhere
    const e = smo(0, 1, u); IK3.shot([0, -50, 0], lerp(1.75, 0.92, e), 0.62 - 0.2 * u, 0.66, 720); fill('#0b0b0b'); sky(T); ground(); ripples([0, 0, 0], T, 520, 5, 0.8);
    const L = CROWD.map(c => [c[0], c[1], 0, c[3], (t - 0.08 - 0.055 * c[2] - 0.12 * c[3]) / 0.12]).filter(c => c[4] > 0), away = nrm([IK3.C.cf[0], 0, IK3.C.cf[2]]), behind = c => c[0] * away[0] + c[1] * away[2] > 0; rank(f, L.filter(behind), T); bound(v, T, a, M, 3); rank(f, L.filter(c => !behind(c)), T); }],
  [7.0, t => sweep(t)],
  [7.26, (t, u, T, a, f, v, M) => {                                             // in they go, one after another
    const k = clamp((a.jolt || 0) * 4, 0, 1); IK3.shot([5 * Math.sin(T * 90) * k, -LIFT + M.beam * 0.86 * S, 0], 3.3 + 0.5 * u, -0.4 + 0.25 * u, 0.02, 640); roll(0.1 * Math.sin(T * 13)); streaks(T, W / 2, H * 0.5); bound(v, T, a, M); }],
  [7.72, (t, u, T) => {                                                         // every blade there is, coming to one point
    IK3.cam([0, 0, 250], [0, 0, 0], 560); streaks(T, W / 2, H / 2); for (let i = 0; i < 13; i++) { const b = i / 13 * PI2 + 0.2 * hash(i), d = nrm([-Math.cos(b), -Math.sin(b), -0.62]); blade(add([0, 0, 0], d, -lerp(170, 8, easeOut(clamp(t / 0.17 - 0.02 * (i % 4), 0, 1)))), d, 1.5); } IK3.show({ ...ENV, w: 2.4 }); }],
  [7.96, (t, u, T, a, f, v, M) => {                                             // ALL OF THEM (8.2)
    const h = T - TSUKU.mass, k = h > 0 ? pop(h, 0.6) : 0, z = h < 0 ? 1.7 + 1.2 * t : lerp(3, 2.05, easeOut(clamp(h / 0.9, 0, 1))); IK3.shot([Math.sin(T * 90) * 9 * k, -78 + Math.cos(T * 71) * 8 * k, 0], z, 0.16 - 0.14 * u, 0.1, 640); if (h > 0 && h < 0.22) streaks(T, W / 2, H * 0.45); else sky(T, 2); ground(); ripples([0, 0, 0], T, 420); if (h > 0) for (const d of [0, 0.07, 0.15]) ripple([0, 0, 0], 1100 * easeOut(clamp((h - d) / 0.8, 0, 1)), pop(h - d, 0.8), 5);
    const n = clamp((T - hitAt(7) + 0.12) / 0.12, 0, 1), ring = CROWD.filter(c => c[2] < 4 && !near(c[0], c[1])).map(c => { const g = c[2] === 0 ? 1 - 0.36 * easeOut(n) : 1 - 0.12 * easeOut(n); return [c[0] * g, c[1] * g, c[2] < 2 ? n : 0, c[3], 1]; }); rank(f, ring.filter(c => c[1] <= 0), T); fill('#000000', 0.42); bound(v, T, a, M); rank(f, ring.filter(c => c[1] > 0 && Math.abs(c[0]) > 92 + c[1] * 0.35), T); }],
  [9.02, t => theirEye(t, smo(0.24, 0.38, t))],
  [9.4, (t, u, T) => { IK3.cam([0, -200, 0], [0, -1100, -2400], 640); sky(T, 0.6); redMoon(add(add(IK3.C.eye, IK3.C.cf, 2400), IK3.C.cr, -500 + 500 * u), lerp(470, 560, u), 0.2); fill('#050101', smo(0.45, 1, u)); }],   // the moon... going out
  [10.05, (t, u) => eyesInTheDark(t, 1.35)],
];
// one of the crowd of THEM: a picture of them on their cross, for each way round, used over and over
function copy(v, M, at, yaw, T, i) {
  const q = IK3.P(add(at, [0, -LIFT, BODY])); if (!q.on) return; const g = figureOf(v), th = IK3.turn(yaw), w = ((Math.round(th / PI2 * 24) % 24) + 24) % 24; if (them.look !== g.look) { for (const k of [...IK3.texs.keys()]) if (k.startsWith('tsuThem')) IK3.texs.delete(k); them.look = g.look; }
  const P = IK3.tex('tsuThem' + w, SPR, SPR, c => { c.translate(SPR / 2, SPR * 0.86); c.scale(1.85, 1.85); ink(figure(v, w / 24 * PI2, pose(g.d3 ? HANG : FLATHANG)), pale(g)); }).cv, s = S * q.k / 1.85; ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(0.02 * Math.sin(T * 5 + i)); ctx.scale(s, s); ctx.drawImage(P, -SPR / 2, -SPR * 0.86); ctx.restore();
}
const them = { look: null };

function clock(T) {                                                             // the time they've got left in there. It hardly moves
  const C = TSUKU; if (T > C.swallow) return; const gone = T >= 6.72, s = gone ? '71:59:59' : '72:00:00'; ctx.save(); ctx.font = hudFont(24); ctx.textAlign = 'right'; ctx.lineWidth = 7; ctx.lineJoin = 'round'; ctx.strokeStyle = '#000'; ctx.fillStyle = gone ? '#ff4a36' : '#ffffff'; ctx.strokeText(s, W - 34, 92); ctx.fillText(s, W - 34, 92); ctx.restore();
  words('72 HOURS', H - 86, 40, clamp((T - 2.1) / 0.1, 0, 1) * pop(T - 2.55, 0.16)); if (gone) words('71 HOURS, 59 MINUTES, 59 SECONDS', H - 86, 34, clamp((T - 6.72) / 0.05, 0, 1) * pop(T - 6.96, 0.04), '#ff4a36');
}
function cracks(T) {                                                            // the illusion goes, like glass
  const u = clamp((T - (TSUKU.back - 0.6)) / 0.45, 0, 1); if (u <= 0) return; const L = Math.hypot(SW, SH) * 0.7 * easeOut(u); ctx.save(); ctx.lineJoin = 'round';
  for (let i = 0; i < 13; i++) { let a = i / 13 * PI2 + hash(i * 9.1) * 0.4, x = W / 2, y = H / 2, d = 0, k = 0; ctx.beginPath(); ctx.moveTo(x, y); while (d < L) { const s = 50 + hash(i * 13 + k) * 60; a += (hash(i * 7 + k * 3) - 0.5) * 0.6; x += Math.cos(a) * s; y += Math.sin(a) * s; d += s; k++; ctx.lineTo(x, y); } ctx.strokeStyle = '#000'; ctx.lineWidth = 8; ctx.stroke(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke(); }
  ctx.restore();
}
function genjutsu(f) {
  const a = f.action, v = a.victim, T = a.songT || 0, C = TSUKU; IK3.jobs = []; const M = measure(v);
  if (T < C.eye) { opening(T / C.eye); const n = Math.floor(T * 60); if (n < WAYS * 2) { ctx.save(); soldier(f, (n % WAYS) / WAYS * PI2, n >= WAYS); ctx.restore(); } return; }   // (his army gets drawn meanwhile, one a frame)
  let i = 0; while (i + 1 < SHOTS.length && T >= SHOTS[i + 1][0]) i++; const s0 = SHOTS[i][0], s1 = i + 1 < SHOTS.length ? SHOTS[i + 1][0] : C.back;
  ctx.save(); try { SHOTS[i][1](T - s0, clamp((T - s0) / (s1 - s0), 0, 1), T, a, f, v, M); } finally { ctx.restore(); }
  if (T < C.swallow) { const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.5, W / 2, H / 2, H * 1.1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.5)'); ctx.fillStyle = g; ctx.fillRect(...all()); }
  cracks(T); fill('#ffffff', 1 - (T - C.eye) / 0.25); for (let k = 0; k < C.stabs.length; k++) { const t = T - hitAt(k); if (t >= 0 && t < 0.09) fill('#ffffff', (k < 3 ? 0.55 : 0.28) * (1 - t / 0.09)); } { const t = T - C.mass; if (t >= 0) fill(t < 0.06 ? '#000000' : '#ffffff', t < 0.06 ? 0.9 : 0.8 * (1 - (t - 0.06) / 0.2)); } fill('#ffffff', (T - (C.back - 0.15)) / 0.15);
  ctx.fillStyle = '#000'; ctx.fillRect(-OX, -OY, SW, 54 + OY); ctx.fillRect(-OX, H - 54, SW, 54 + OY); clock(T);
}
const flat0 = drawTsukuyomi, flat = f => { const C = { ...TSUKU }; Object.assign(TSUKU, TSUKU_FLAT); try { flat0(f); } finally { Object.assign(TSUKU, C); } };   // (the flat one: still the tar and the meteor, so it keeps their clock)
drawTsukuyomi = function (f) {
  if (!ok()) return flat(f); const c0 = ctx, n0 = D3.noir; let good = true; ctx = sctx; ctx.save();
  try { genjutsu(f); } catch (e) { console.warn(e); TSU3.bad = true; good = false; } finally { ctx.restore(); ctx = c0; D3.noir = n0; D3.pend = null; IK3.jobs = []; } if (!good) flat(f);
};

// ================ GETTING READY (a piece at a time as a match with him in it starts) ================
const parts = [ballM, bladeM, cuffM, ...[0, 1, 2, 3].map(i => () => (smudge(i), null)), ...['tomoe', 'wheel'].map(k => () => (eyeT(k), { ...ballM(), t: eyeT(k) })), () => ({ ...ballM(), t: moonT() })];
let made = 0; const warm = () => { if (TSU3.bad || made >= parts.length || !ok()) return; try { const p = parts[made++](); if (p) { const M = p.t ? ballM() : p; IK3.jobs = [{ M, T: [0, 0, 0], R: [1, 0, 0, 0, 1, 0, 0, 0, 1], o: p.t ? { tex: p.t } : {} }]; IK3.dry = true; IK3.show(); } } catch (e) { console.warn(e); TSU3.bad = true; } finally { IK3.dry = false; IK3.jobs = []; } setTimeout(warm, 45); };
{ const s0 = startMatch; startMatch = function (...a) { const r = s0.apply(this, a); if (!made && fighters.some(f => f.char === 'COLBALIAS')) setTimeout(warm, 900); return r; }; }
}
