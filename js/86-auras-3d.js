'use strict';
// ---------------- AURAS ----------------
// In place of the old spiky oval (drawAura in 14-draw-fighters.js, dressed up in 47-fx-3d.js): real flames, drawn by the graphics card. Each power has its
// own fire - its shape, how it moves, its colours - behind them, licking round their feet in front, catching the edge of their body and lighting up the
// floor. They lean back off whoever's moving.
// WHEN there's an aura, whose it is, its colour, its size: all decided exactly where it was before - only the drawing's here. Nothing in it touches the
// fight, or the fight's random numbers. (No WebGL, SKETCH or PIXEL mode, or anything going wrong: the old ones. Clones keep their cheap one.)
const AU3 = { on: true, bad: false, gl: null, n: 0 };
{
const mix = clashMix, can = () => AU3.on && !AU3.bad && s3Can() && FX3.on;
const CW = 256, CH = 320, BX = 96, Y0 = -16, Y1 = 224;                   // each picture's size - and the bit of the world it covers, at size 1 (px either side of them, below their feet, above)

// ---- THE FIRES ----  deep / hot: its darkest and brightest (none: worked out from its colour). tall, wide: its size. amp: how far the tongues reach, sharp: how
// pointed, fast, fine: how small they are. streak: lines of light running up it, licks: scraps torn off the top, sparks, jag: how electric, clear: how much you see through it
const KIND = {
  ki:     { tall: 146, wide: 33, amp: 28, sharp: 0.55, fast: 1.25, fine: 1,    streak: 0.45, licks: 0.5,  sparks: 0.4, jag: 0,    clear: 0.55 },
  gold:   { tall: 160, wide: 35, amp: 40, sharp: 0.95, fast: 1.5,  fine: 1,    streak: 0.5,  licks: 0.6,  sparks: 0.4, jag: 0,    clear: 0.45, deep: '#ff8a00', hot: '#fffad2' },   // SUPER SAIYAN: tall sharp spikes
  gold2:  { tall: 182, wide: 34, amp: 48, sharp: 1,    fast: 2.1,  fine: 1.2,  streak: 0.8,  licks: 0.7,  sparks: 0.6, jag: 0.35, clear: 0.45, deep: '#ff7a00', hot: '#fffde6', arcs: 0.55, arc: '#6fc4ff' },   // SUPER SAIYAN 2: taller, thinner, faster
  god:    { tall: 158, wide: 37, amp: 40, sharp: 0.2,  fast: 0.95, fine: 0.8,  streak: 0.15, licks: 1,    sparks: 1,   jag: 0,    clear: 0.5,  deep: '#b3060a', hot: '#ffd08a' },   // SUPER SAIYAN GOD: slow, rolling fire, embers
  ui:     { tall: 196, wide: 35, amp: 26, sharp: 0.35, fast: 1.05, fine: 0.8,  streak: 1,    licks: 0.35, sparks: 0.9, jag: 0,    clear: 0.6,  deep: '#2f7dff', main: '#9fd8ff', hot: '#ffffff', beam: 0.5 },   // ULTRA INSTINCT: a tall, calm stream of silver-blue
  kaio:   { tall: 150, wide: 41, amp: 44, sharp: 0.8,  fast: 2.4,  fine: 1.25, streak: 0.35, licks: 0.8,  sparks: 0.5, jag: 0.15, clear: 0.75, deep: '#8a0010', hot: '#ff9c7a', beam: 0.22 },   // KAIOKEN: ragged, violent
  volt:   { tall: 158, wide: 34, amp: 40, sharp: 1,    fast: 1.9,  fine: 1.1,  streak: 0.6,  licks: 0.5,  sparks: 0.7, jag: 1,    clear: 0.55, deep: '#3410c4', hot: '#e2f2ff', arcs: 0.8, arc: '#7fd8ff' },   // GOD SPEED: it breaks up like lightning
  legend: { tall: 168, wide: 41, amp: 46, sharp: 0.7,  fast: 1.6,  fine: 0.85, streak: 0.55, licks: 0.9,  sparks: 1,   jag: 0.1,  clear: 0.5,  deep: '#0a7a26', hot: '#f0ffb4', orbs: 1, arcs: 0.25, arc: '#c8ffb0' },   // LEGENDARY: huge, heavy
  dark:   { tall: 148, wide: 35, amp: 42, sharp: 0.6,  fast: 0.9,  fine: 1,    streak: 0.1,  licks: 0.9,  sparks: 0.6, jag: 0,    clear: 0.7,  black: 1, al: 1.6 },                          // (al: shown stronger than asked for - it's mostly black)   Colbalias: black smoke with a burning edge
  fire:   { tall: 156, wide: 37, amp: 44, sharp: 0.3,  fast: 1.5,  fine: 1,    streak: 0.1,  licks: 1,    sparks: 1,   jag: 0,    clear: 0.5,  deep: '#c81e00', hot: '#ffe98a' },
  power:  { tall: 150, wide: 38, amp: 46, sharp: 1,    fast: 1.1,  fine: 0.65, streak: 0.9,  licks: 0.4,  sparks: 0.8, jag: 0.5,  clear: 0.55, orbs: 0.35 },                       // Colten: big hard-edged blades of light
  storm:  { tall: 170, wide: 40, amp: 34, sharp: 0.1,  fast: 0.8,  fine: 1.5,  streak: 0.9,  licks: 0.8,  sparks: 0.5, jag: 0,    clear: 0.7,  arcs: 0.45, arc: '#d8f6ff' },        // the Old Man: wind and thunder
  sage:   { tall: 142, wide: 34, amp: 24, sharp: 0.1,  fast: 0.65, fine: 0.7,  streak: 0.3,  licks: 0.5,  sparks: 0.7, jag: 0,    clear: 0.6,  hot: '#fff0b8' },
};
function kindOf(p, col) {
  if (col === KAIOKEN.color && p.kaioken) return 'kaio'; if (p.tc && col === TC.color) return 'fire';
  if (p.hForm) return p.hForm > 1 ? 'legend' : 'gold';
  if (p.transformed && p.ui) return 'ui'; if (p.ssg) return 'god'; if (p.lanceForm) return p.lanceForm > 1 ? 'gold2' : 'gold';
  if (p.look && p.look.bossAura && !p.transformed) return 'dark';
  if (p.transformed) return p.char === 'COLTEN' ? 'power' : p.char === 'OLDMAN' ? 'storm' : godSpeed(p) || p.char === 'COLBY' ? 'volt' : p.look && p.look.sage ? 'sage' : p.look && (p.look.broly || p.look.rage) ? 'legend' : p.look && p.look.aura ? 'gold' : warm(auraColor(p)) ? 'fire' : 'ki';
  return 'ki';
}
const warm = c => { const [r, g, b] = clashRgb(c); return r > 200 && g < 190 && b < 110; };
const rich = c => { const q = clashRgb(c), m = Math.min(...q) * 0.8, M = Math.max(...q), k = 0.78 * M / Math.max(1, M - m); return '#' + q.map(v => Math.round(clamp((v - m) * k, 0, 255)).toString(16).padStart(2, '0')).join(''); };   // (a darker version of a colour that isn't muddy)
const rgb = c => clashRgb(c).map(v => v / 255), pal = new Map();
const palOf = (K, name, col) => { const k = name + col; let q = pal.get(k); if (q) return q; if (pal.size > 80) pal.clear();
  const main = K.main || col, hot = K.hot || mix(col, 255, 0.72), deep = K.black ? mix(col, 0, 0.86) : K.deep || rich(col); pal.set(k, q = { main, hot, deep, u: [rgb(deep), rgb(main), rgb(hot)] }); return q; };

// ---- THE GRAPHICS CARD'S PART: left half of the picture = what's behind them, right half = what's in front ----
const FS = `#version 300 es
precision highp float; out vec4 O; uniform vec2 px; uniform vec4 box; uniform vec3 c0, c1, c2; uniform float T, S; uniform vec4 A, B; uniform vec4 C; uniform vec3 L, E, ca;
// E: arcs, orbs, beam (ca: the arcs' colour) | A: tall wide amp sharp | B: fast fine streak licks | C: sparks jag clear edge | L: lean, stretch, black
float h2(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 43.7); }
float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
float fb(vec2 p) { return ns(p) * 0.55 + ns(p * 2.1 + 7.3) * 0.3 + ns(p * 4.3 + 3.1) * 0.15; }
void main() {
  vec2 q = gl_FragCoord.xy / px; bool front = q.x > 0.5; q.x = fract(q.x * 2.);
  vec2 w = mix(box.xy, box.zw, q); float H = A.x * L.y, W0 = A.y, amp = A.z;
  if (front) { w.y += 7.; H = 58.; W0 *= 1.1; amp *= 0.8; }
  float h = w.y / H, t = T * B.x; w.x -= L.x * h * abs(h);
  w.x += sin(w.y * 0.028 - t * 5. + S) * 5. * clamp(h, 0., 1.);
  if (C.y > 0.) { float z = floor(w.y / 9.) + floor(T * 16.) * 7.; w.x += (h2(vec2(z, S)) - 0.5) * 15. * C.y * clamp(h * 1.6, 0., 1.); }     // (electric: it jumps sideways in steps)
  float ax = abs(w.x), sd = w.x < 0. ? 11.7 : 0.;
  // its outline: a teardrop, with tongues peeling up and out of its sides
  float W = W0 * pow(max(0., 1. - h), 0.8) * mix(0.78, 1.42, smoothstep(0., 0.34, h)) * smoothstep(-0.13, 0.03, h) - 34. * pow(clamp(h, 0., 2.), 5.);
  float slope = 0.42 * (1. - 1.15 * clamp(h, 0., 1.));
  vec2 u = vec2((ax - slope * w.y) * 0.052 * B.y + sd + S, w.y * 0.017 * B.y - t * 1.9);
  float n = fb(u), r = 1. - abs(2. * n - 1.), tong = mix(smoothstep(0.25, 0.75, n), pow(r, 2.2), A.w);
  float grow = 0.3 + 1.15 * clamp(h, 0., 1.), d = W + amp * (tong - 0.36) * grow - ax;
  if (h < 0.) d -= -h * 60.;
  float m = smoothstep(0., 2.2, d);
  // inside: a brighter flame in the flame, then clear in the middle
  float n2 = fb(u * vec2(1.35, 1.2) + vec2(4.7, -t * 0.7)), d2 = d - 5. - 13. * n2, d3 = d - 13. - 20. * n2;
  float in1 = smoothstep(0., 2.5, d2), in2 = smoothstep(0., 4., d3), mid = smoothstep(6., 30., d3);
  vec3 col = mix(c0, c1, in1); col = mix(col, c2, in2 * (1. - 0.45 * mid)); float a = m * mix(0.8, 0.9, in1) * (1. - (front ? 0.88 : C.z) * mid); if (front) a *= 1. - 0.45 * in2;
  if (L.z > 0.) { float e = 1. - smoothstep(2., 6., d); col = mix(c0, c1, max(e, 0.75 * in2 * (1. - in2) * 4. * (1. - mid))); col = mix(col, c2, e * smoothstep(0.55, 0.75, n2)); a = m * mix(0.86, 0.5, mid); }
  // lines of light running up it
  float st = smoothstep(0.66, 0.86, ns(vec2(w.x * 0.21 + S, w.y * 0.012 - t * 2.6))) * m * B.z; col = mix(col, c2, st * 0.85); a = max(a, st * 0.8);
  // scraps torn off the top of it
  if (h > 0.35) { float k = fb(vec2(w.x * 0.06 * B.y + S * 3., w.y * 0.026 * B.y - t * 1.75)), env = (1. - smoothstep(0.2, 1., ax / (W0 * 1.35 + 8.))) * smoothstep(0.4, 0.8, h) * (1. - smoothstep(0.85, 1.3, h));
    float lk = k - 1. + 0.42 * env, on = smoothstep(0., 0.02, lk) * step(0.01, B.w); on *= B.w; vec3 lc = mix(L.z > 0. ? c0 : c1, c2, smoothstep(0.03, 0.09, lk)); col = mix(col, lc, on * (1. - m)); a = max(a, on * 0.9); }
  // sparks
  for (int i = 0; i < 2; i++) { float g = i == 0 ? 17. : 26.; vec2 v = vec2(w.x + sin(w.y * 0.05 + S) * 4., w.y - T * (i == 0 ? 150. : 95.) * (0.7 + 0.3 * B.x)); vec2 c = floor(v / g); float e = h2(c + S + float(i) * 31.);
    if (e < 0.17 * C.x) { vec2 o = (fract(v / g) - 0.5 - 0.4 * (vec2(h2(c + 5.), h2(c + 9.)) - 0.5)) * g; o.y *= 0.42; float b = (1. - smoothstep(0.5, 1.7, length(o))) * (1. - smoothstep(0.7, 1.35, h)) * (1. - smoothstep(40., 74., ax)) * step(0., h); col = mix(col, c2, b); a = max(a, b); } }
  // orbs of ki, floating up
  if (E.y > 0.) { float g = 34.; vec2 v = vec2(w.x + S * 9. + sin(w.y * 0.03 + T) * 5., w.y - T * 62.), c = floor(v / g); float e = h2(c + S * 1.7); if (e < 0.3 * E.y) { vec2 o = (fract(v / g) - 0.5 - 0.4 * (vec2(h2(c + 3.), h2(c + 8.)) - 0.5)) * g; float R = 3. + 14. * e, l = length(o), k = (1. - smoothstep(R - 1., R, l)) * step(0., h) * (1. - smoothstep(0.8, 1.2, h)) * (1. - smoothstep(48., 78., ax)), b = smoothstep(R - 2.6, R - 0.6, l) + (1. - smoothstep(0., R * 0.45, length(o - vec2(-R, R) * 0.3))); col = mix(col, mix(c1, c2, clamp(0.35 + b, 0., 1.)), k); a = max(a, k * (0.55 + 0.4 * clamp(b, 0., 1.))); } }
  // lightning, jumping about in it
  if (E.x > 0.) for (int i = 0; i < 3; i++) { float fi = float(i), fr = floor(T * (9. + 2. * fi) + fi * 0.37), e = h2(vec2(fr, fi * 7. + S)); if (e > E.x) continue;
    float y0 = h2(vec2(fr, fi + 21.)) * 90., len = 50. + 80. * h2(vec2(fr, fi + 33.)), u1 = (w.y - y0) / len; if (u1 < 0. || u1 > 1.) continue; float side = h2(vec2(fr, fi + 44.)) - 0.5, X = side * 74. + (h2(vec2(fr, fi + 55.)) - 0.5) * 70. * (u1 - 0.5), s1 = w.y / 11., k0 = h2(vec2(floor(s1), fr + fi)), k1 = h2(vec2(floor(s1) + 1., fr + fi));
    X += (mix(k0, k1, fract(s1)) - 0.5) * 24.; float D = abs(w.x - X), tp = sin(u1 * 3.1416), b = 1. - smoothstep(0.7 * tp, 0.7 * tp + 1.1, D), gl = exp(-D * 0.33) * 0.6 * tp; col = mix(col, ca, clamp(gl + b, 0., 1.)); col = mix(col, vec3(1), b * 0.8); a = max(a, max(b, gl)); }
  // a pillar of light they're standing in
  if (E.z > 0. && !front) { float b = E.z * (1. - smoothstep(0.55, 1., ax / 46.)) * (0.55 + 0.45 * ns(vec2(w.x * 0.16 + S, T * 1.4))) * (1. - smoothstep(0.35, 1., w.y / 216.)) * smoothstep(-8., 4., w.y); col = mix(mix(c1, c2, 0.4), col, a / max(0.001, a + b * (1. - a))); a = a + b * (1. - a); }
  if (C.w > 0.) { float e = (1. - smoothstep(1.2, 3.6, abs(d - 2.))) * C.w; col = mix(col, vec3(1), e); a = max(a, e); }                       // (his guard: a white edge)
  if (front) a *= E.x > 0. ? 0.72 : 0.62; if (front) a *= 1. - smoothstep(0.55, 1.1, h);
  a *= smoothstep(0., 0.04, q.x) * smoothstep(1., 0.96, q.x) * smoothstep(1., 0.94, q.y); O = vec4(col * a, a);
}`;
function init() {
  const cv = document.createElement('canvas'); cv.width = CW * 2; cv.height = CH; const gl = cv.getContext('webgl2', { alpha: true, antialias: false, depth: false, premultipliedAlpha: true }); if (!gl) throw new Error('no WebGL');
  const sh = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }, pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main() { gl_Position = vec4(vec2(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1), 0, 1); }')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
  gl.useProgram(pr); gl.bindVertexArray(gl.createVertexArray()); const u = {}; for (const k of ['px', 'box', 'c0', 'c1', 'c2', 'T', 'S', 'A', 'B', 'C', 'L', 'E', 'ca']) u[k] = gl.getUniformLocation(pr, k);
  Object.assign(AU3, { cv, gl, u });
}
function paint(K, P, T, seed, lean, stretch, edge) {
  if (!AU3.gl || AU3.gl.isContextLost()) init(); const { gl, u } = AU3, q = lowQuality() ? 0.6 : 1, w = Math.round(CW * q), h = Math.round(CH * q);
  gl.viewport(0, CH - h, w * 2, h); gl.uniform2f(u.px, w * 2, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, CW * 2, CH); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.uniform4f(u.box, -BX, Y0, BX, Y1); gl.uniform3fv(u.c0, P.u[0]); gl.uniform3fv(u.c1, P.u[1]); gl.uniform3fv(u.c2, P.u[2]); gl.uniform1f(u.T, T % 500); gl.uniform1f(u.S, seed);
  gl.uniform4f(u.A, K.tall, K.wide, K.amp, K.sharp); gl.uniform4f(u.B, K.fast, K.fine, K.streak, K.licks); gl.uniform4f(u.C, K.sparks, K.jag, K.clear, edge); gl.uniform3f(u.L, lean, stretch, K.black || 0); gl.uniform3f(u.E, K.arcs || 0, K.orbs || 0, K.beam || 0); gl.uniform3fv(u.ca, rgb(K.arc || P.hot));
  gl.drawArrays(gl.TRIANGLES, 0, 3); AU3.n++; return [w, h];
}

// ---- how they're moving: the fire trails off them. And when it first lit (it flares up) ----
const st = new WeakMap();
function stateOf(p) {
  let s = st.get(p); if (!s) st.set(p, s = { lx: 0, ly: 0, t: time, on: time, seen: -9 }); const dt = clamp(time - s.t, 0, 0.1); if (time < s.t || time - s.seen > 0.25) s.on = time; s.t = s.seen = time;
  if (dt > 0) { const e = 1 - Math.exp(-dt * 9); s.lx += (clamp(-(p.vx || 0) * 0.085, -62, 62) - s.lx) * e; s.ly += (clamp((p.vy || 0) * 0.0004, -0.28, 0.3) - s.ly) * e; } return s;
}
let cur = null;                                                           // the fighter being drawn: { p, fronts, rim, body (they've been drawn) }
const old = drawAura, sp0 = spikyAuraPath;
spikyAuraPath = function (...a) { if (cur && cur.lit) { ctx.beginPath(); return; } return sp0(...a); };                 // (the old white spikes traced round a guard or a stored Hellfire Shot: the new fire has its own edge)
drawAura = function (p, col = kiColor(p), big = false, scale = null, alphaMul = 1) {
  if (p.minion || !can()) return old(p, col, big, scale, alphaMul);
  const T0 = ctx.getTransform(), a0 = ctx.globalAlpha;
  try {
    const name = kindOf(p, col), K = KIND[name], P = palOf(K, name, col), s = stateOf(p), guard = !!(cur && cur.body && p.shielding), age = time - s.on, fl = guard ? 0 : Math.exp(-age * 7);
    const z = (scale || (big ? 1.25 : 1)) * 0.86 * (1 + 0.28 * fl), al = clamp((big ? 1 : 0.8) * alphaMul * (K.al || 1), 0, 1), x = p.x, y = p.y, seed = (fighters.indexOf(p) + 1) * 3.17 + (name === 'kaio' ? 40 : 0);
    const [w, h] = paint(guard ? { ...K, clear: 0.92 } : K, P, time, seed, s.lx / z, 1 + s.ly + 0.35 * fl, guard ? 0.9 : 0), X = x - BX * z, Y = y - Y1 * z, W_ = BX * 2 * z, H_ = (Y1 - Y0) * z;
    ctx.save(); ctx.globalAlpha = a0 * al; ctx.imageSmoothingEnabled = true;
    if (!guard) {
      FX3.glow(x + s.lx * 0.3, y - 78 * z, 92 * z, 150 * z, P.main, (K.black ? 0.28 : 0.42) + 0.4 * fl);                                                                    // the light off it in the air
      const g = p.ground ? [STAGE, ...PLATFORMS].find(q => !q.gone && x > q.x - 20 && x < q.x + q.w + 20 && Math.abs(q.y - y) < 12) : null;
      if (g) { ctx.save(); ctx.beginPath(); ctx.rect(g.x, y - 30, g.w, 60); ctx.clip(); FX3.glow(x, y + 3, 128 * z, 26 * z, P.main, 0.85); FX3.glow(x, y + 2, 56 * z, 11 * z, P.hot, 0.7);   // ...on the floor
        ctx.globalAlpha = a0 * al * 0.3; ctx.translate(0, y + 1); ctx.scale(1, -0.17); ctx.drawImage(AU3.cv, 0, 0, w, h, X, -Y1 * z, W_, H_); ctx.restore();                              // ...and the fire itself, mirrored in it
        const u = (time * 1.3 + seed) % 1; if (big) FX3.ring3(x, y + 2, (30 + 62 * u) * z, (30 + 62 * u) * 0.24 * z, 0, 3.4 * (1 - u) + 0.5, P.hot, 0.65 * (1 - u), -1); }
    }
    ctx.drawImage(AU3.cv, 0, 0, w, h, X, Y, W_, H_); ctx.restore();
    if (cur && cur.p === p && !cur.body) {
      cur.lit = true; if (!cur.rim || al >= cur.rim.a) cur.rim = { c: K.black ? P.main : mix(P.main, 255, 0.45), a: al * a0 };
      if (cur.fronts.length < 2) { const f = cur.fronts.length ? document.createElement('canvas') : FRONT; f.width = w; f.height = h; f.getContext('2d').drawImage(AU3.cv, w, 0, w, h, 0, 0, w, h);
        cur.fronts.push(() => { ctx.save(); ctx.setTransform(T0); ctx.globalAlpha = a0 * al; ctx.drawImage(f, X, Y, W_, H_); ctx.restore(); }); }
    } else if (cur && cur.p === p) cur.lit = true;
  } catch (e) { console.warn('auras', e); AU3.bad = true; AU3.err = e; ctx.setTransform(T0); ctx.globalAlpha = a0; old(p, col, big, scale, alphaMul); }
};
const FRONT = document.createElement('canvas');
// their edge catches the light: a line of it round the outside of their usual dark outline
const fig0 = drawFigure; drawFigure = function (fig, o = {}) {
  if (cur && !cur.body && cur.lit && cur.rim && o.outline === FIG_OUTLINE && o.tint === FIG_OUTLINE_COLOR) { const r = cur.rim; cur.rim = null; fig0(fig, { alpha: (o.alpha ?? 1) * r.a, tint: r.c, outline: FIG_OUTLINE + 2.6 }); }
  else if (cur && !o.outline && o.bladeOf === cur.p) { const c = cur; fig0(fig, o); c.body = true; return; }
  return fig0(fig, o);
};
const df = drawFighter; drawFighter = function (p) {
  if (cur || !can()) return df(p); const c = cur = { p, fronts: [], rim: null, body: false, lit: false }; try { df(p); } finally { cur = null; } for (const f of c.fronts) f();
};
AU3.KIND = KIND; AU3.kindOf = kindOf;
}
