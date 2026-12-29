'use strict';
// ---------------- THE PIRATE SHIP, REBUILT ----------------
// The same stage (dusk, the big moon, the brown ship under full sail with her skull and crossbones, four yardarms up each mast), solid now: a real
// hull with cannons and lanterns, sails that fill with wind, rigging that hangs her yardarms from the TOP of each mast - and a real SEA.
// THE SEA is a surface with waves running through it. Everything about it comes from one height (SEA.h): the picture of it is bent to it, and the
// fighters in it float on it (shipWater, 10-actions-physics.js). A splash sends rings out across it that rock whoever they pass under.
// Scene space, as in 75: x right, y DOWN, z toward us; 0,0,0 = the middle of the deck. The water lies at y = 120.
// (SEA.h is worked out from the clock and the fighters alone - never from anything random - so online everyone's on the same waves.)
const SEA = { Y: 120, HL: 690, ZC: -25, HW: 74, seen: new WeakMap(), rip: [], drops: [], t: 0 };
// the waves: [how high, along x, along z, how fast, where it starts]. They run back along her: she's the one that's moving
SEA.W = [[7, 0.011, 0.004, 1.9, 0], [5, 0.019, -0.013, 2.6, 1.3], [3.2, 0.034, 0.027, 3.7, 4], [2, -0.02, 0.05, 2.9, 2.2]];
SEA.ring = (d, age, s) => {                                                      // one splash's rings, d away from it, age seconds on
  if (age < 0 || age > 4.5) return 0; const fr = 230 * age, w = 40 + age * 50, q = (d - fr) / w; let h = s * Math.exp(-age * 1.05) * Math.exp(-q * q) * Math.cos((d - fr) * 0.075);
  return h + s * 1.5 * Math.exp(-d * d / 2600) * Math.sin(age * 9) * Math.exp(-age * 3.2);
};
SEA.h = (wx, t, me) => {                                                        // how high the water is (up = +) where someone at x is, on the fight's own line
  const x = wx - 640; let h = 0; for (const [a, k, , w, p] of SEA.W) h += a * Math.sin(x * k + t * w + p);
  for (const f of fighters) if (f !== me && f.seaT !== undefined && t - f.seaT < 4.5) h += SEA.ring(Math.abs(wx - f.seaX), t - f.seaT, f.seaS); return h;
};

if (typeof BG3 !== 'undefined') {
const S = BG3.S, { grid, tube, plate } = R3.kit, PI = Math.PI, PI2 = PI * 2, rn = (i, s = 1) => hash(i * 12.9898 + s * 78.233), rr = (a, b, i, s = 1) => a + (b - a) * rn(i, s);
const f1 = v => { const s = String(v); return /[.e]/.test(s) ? s : s + '.'; };

// ---- the sea's own paint ----
BG3.shaders.sea = [`
  uniform vec4 pj, span; uniform mat3 rot; uniform vec3 eye; uniform float tm, asp; uniform vec4 rp[14]; uniform highp int nr; out vec3 vP; out float vH;
  WAVES
  void main() {
    vec2 g = vec2(float(gl_VertexID % 161) / 160. * 2. - 1., float(gl_VertexID / 161) / 130.); float d = span.x * pow(span.y / span.x, g.y);   // (a sheet laid out from the camera: fine close to, coarse far off)
    vec3 p = vec3(eye.x + g.x * d * asp, ${f1(SEA.Y)}, eye.z - d); float h = H(p.xz); vH = h; p.y -= h; vP = p; vec3 v = rot * vec3(p.xy - eye.xy, d); float N = 60., A = 30000.;
    gl_Position = vec4(v.x * pj.x, -v.y * pj.y, ((A + N) * v.z - 2. * A * N) / (A - N), v.z);
  }`, `
  precision highp float; in vec3 vP; in float vH; SKY uniform vec3 eye, hazC; uniform vec4 fogP, pj, sw[8]; uniform vec4 rp[14]; uniform highp int nr, ns; uniform float hazA, front; out vec4 o;
  WAVES
  float hull(vec2 p) { float u = p.x / ${f1(SEA.HL)}; return abs(p.y - (${f1(SEA.ZC)})) - ${f1(SEA.HW)} * sqrt(max(0., 1. - u * u * u * u)); }
  void main() {
    float d = eye.z - vP.z, al = 1.; vec2 q = vP.xz; bool by = abs(q.x) < ${f1(SEA.HL)}; float hd = by ? hull(q) : 1e4; if (hd < 0.) discard;
    if (front > 0.) { float a = 0.; for (int i = 0; i < ns; i++) a = max(a, smoothstep(330., 120., abs(q.x - sw[i].x)) * sw[i].z); al = a * 0.66; if (al < 0.01) discard; }
    float e = 3. + d * 0.004, h0 = H(q), hx = H(q + vec2(e, 0.)) - h0, hz = H(q + vec2(0., e)) - h0; vec2 fl = q + vec2(tm * 170., 0.);
    float fine = clamp(1.5 - d / 2600., 0., 1.), calm = 1. / (1. + d * d / 9e6); float n1 = fb(fl * vec2(0.012, 0.03)), n2 = fb(fl * vec2(0.021, 0.05) + vec2(tm * 0.5, 3.)); vec2 rip = (vec2(n1, n2) - 0.5) * (0.14 + 0.36 * fine) ;
    vec3 n = normalize(vec3(-hx / e * 0.8 * calm - rip.x * 0.5, 1., -hz / e * 0.8 * calm - rip.y)), V = normalize(vec3(eye.x, -eye.y, eye.z) - vec3(vP.x, -vP.y, vP.z));        // (y UP in here)
    float nv = clamp(dot(n, V), 0., 1.), fr = 0.04 + 0.96 * pow(1. - nv, 4.); vec3 R = reflect(-V, n); R.y = abs(R.y) + 0.02; vec3 up = skyB(normalize(vec3(R.x, -R.y, R.z)));
    float cr = smoothstep(-9., 17., h0); vec3 c = mix(vec3(0.045, 0.13, 0.31), vec3(0.09, 0.33, 0.5), cr); c += vec3(0.05, 0.24, 0.25) * smoothstep(5., 19., h0 + (n1 - 0.5) * 8.);      // deep blue, going green where the light comes through a crest
    c = mix(c, up, clamp(fr * 0.85, 0., 0.85)); vec3 sL = vec3(sunD.x, -sunD.y, sunD.z); float gli = pow(max(dot(R, normalize(sL)), 0.), 90.); c += sunC * (smoothstep(0.3, 0.6, gli) * 0.6 + gli * 0.35) * sunP.w * (0.2 + 0.3 * smoothstep(900., 2600., d));   // the moon, broken up on it
    float band = smoothstep(0.55, 0.6, n1) - smoothstep(0.6, 0.67, n1); c += band * 0.16 * mix(up, vec3(1.), 0.4) * (0.35 + 0.65 * fine);
    float lace = smoothstep(0.42, 0.6, fb(fl * vec2(0.03, 0.055))), foam = smoothstep(11.5, 17., h0 + (n2 - 0.5) * 9.) * lace * 0.8;                     // FOAM: on the crests,
    if (by) { c *= mix(0.55, 1., smoothstep(0., 190., hd + (n1 - 0.5) * 40.)); foam = max(foam, smoothstep(34. + 16. * sin(q.x * 0.03 + tm * 5.) * (n2 + 0.4), 4., hd)); }          // where she cuts through it (and her shadow lies),
    float ax = abs(q.y - (${f1(SEA.ZC)})), bw = ${f1(SEA.HL + 14)} - q.x, arm = bw * 0.3; if (bw > 0.) foam = max(foam, smoothstep(15. + bw * 0.035, 0., abs(ax - arm - 6.)) * exp(-bw * 0.0013) * (0.45 + 0.55 * lace));   // the waves off her bow,
    float st = -${f1(SEA.HL - 40)} - q.x; if (st > 0.) { float w = 66. + st * 0.1; foam = max(foam, smoothstep(w, w * 0.45, ax) * exp(-st * 0.0011) * (0.25 + 0.75 * lace)); }                 // and the wake she leaves
    for (int i = 0; i < nr; i++) { float a = tm - rp[i].z; if (a < 0. || a > 4.5) continue; float r = length(q - rp[i].xy), f0 = 230. * a; foam = max(foam, smoothstep(16. + a * 22., 0., abs(r - f0)) * exp(-a * 0.75) * min(1.2, rp[i].w / 9.) * (0.45 + 0.75 * lace)); foam = max(foam, smoothstep(95., 25., r) * exp(-a * 1.1) * min(1., rp[i].w / 14.) * (0.35 + 0.65 * lace)); }
    for (int i = 0; i < ns; i++) { float r = length((q - vec2(sw[i].x, 0.)) * vec2(1., 1.5)); foam = max(foam, sw[i].y * smoothstep(9., 0., abs(r - 36. - 5. * sin(tm * 4. + q.x * 0.1))) * 0.9); }        // round anyone floating in it
    foam = clamp(foam, 0., 1.); c = mix(c, vec3(0.86, 0.93, 1.) * (0.8 + 0.2 * n.y), smoothstep(0.22, 0.5, foam) * 0.55 + smoothstep(0.55, 0.75, foam) * 0.38); if (front > 0.) al = min(1., al * (1. + foam * 0.5));
    vec3 dir = normalize(vP - eye); float fog = (1. - exp(-pow(max(d - fogP.x, 0.) / fogP.y, 1.3))) * fogP.z; c = mix(c, skyB(dir), fog); c = mix(c, hazC, hazA);
    if (front <= 0.) al = mix(0.86, 1., smoothstep(700., 1500., d)); o = vec4(c * al, al);
  }`];
{ const waves = `float H(vec2 p) { float d = length(p - vec2(eye.x, eye.z)), h = 0.; ${SEA.W.map(([a, k, l, w, q]) => `h += ${f1(a)} * sin(p.x * ${f1(k)} + p.y * ${f1(l)} + tm * ${f1(w)} + ${f1(q)});`).join(' ')}
    h *= (1. + 0.45 * smoothstep(-300., -1600., p.y)) * (1. - smoothstep(4200., 9000., d));
    for (int i = 0; i < nr; i++) { float a = tm - rp[i].z; if (a < 0. || a > 4.5) continue; float r = length(p - rp[i].xy), f = 230. * a, w = (r - f) / (40. + a * 50.); h += rp[i].w * (exp(-a * 1.05) * exp(-w * w) * cos((r - f) * 0.075) + 1.5 * exp(-r * r / 2600.) * sin(a * 9.) * exp(-a * 3.2)); } return h; }`;
  BG3.shaders.sea = BG3.shaders.sea.map(s => s.replace('WAVES', () => waves)); }
const NX = 161, NZ = 131; let vao = null, own = null;
const seaDraw = (gl, C, air, E, front) => {
  const { pr, u } = BG3.progs.sea; gl.useProgram(pr); air(u); if (own !== gl) { own = gl; vao = gl.createVertexArray(); const I = new Uint32Array((NX - 1) * (NZ - 1) * 6); let n = 0; for (let z = 0; z < NZ - 1; z++) for (let x = 0; x < NX - 1; x++) { const a = z * NX + x; I[n++] = a; I[n++] = a + 1; I[n++] = a + NX; I[n++] = a + 1; I[n++] = a + NX + 1; I[n++] = a + NX; } gl.bindVertexArray(vao); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW); }
  gl.uniform4f(u.fogP, ...E.fog, 0); gl.uniform1f(u.asp, SW / 2 / C.f * 1.12 * (C.R ? 2.6 : 1)); gl.uniform1f(u.front, front ? 1 : 0); const near = Math.max(70, C.z - 800); gl.uniform4f(u.span, near, front ? C.z : 26000, 0, 0);
  const R = SEA.list(), a = new Float32Array(56), b = new Float32Array(32), s = SEA.swim; R.forEach((q, i) => a.set([q.x - BG3.CX, q.z || 0, q.t % 3600, q.s], i * 4)); s.forEach((q, i) => b.set([q.x - BG3.CX, q.k, q.a, 0], i * 4));
  gl.uniform4fv(u.rp, a); gl.uniform1i(u.nr, R.length); gl.uniform4fv(u.sw, b); gl.uniform1i(u.ns, s.length); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(vao); gl.drawElements(gl.TRIANGLES, (NX - 1) * (NZ - 1) * 6, gl.UNSIGNED_INT, 0); gl.bindVertexArray(null); gl.disable(gl.BLEND);
};
SEA.swim = [];
SEA.list = () => { const L = []; for (const f of fighters) if (f.seaT !== undefined && time >= f.seaT && time - f.seaT < 4.5) L.push({ x: f.seaX, t: f.seaT, s: f.seaS }); for (const q of SEA.rip) if (L.length < 14) L.push(q); return L; };

// ---- what falls in it: rings, a crown of water, drops that make rings of their own (all of it only for show) ----
const poke = (x, s, z = 0) => { SEA.rip.unshift({ x, z, t: time, s }); if (SEA.rip.length > 9) SEA.rip.pop(); };
const crown = (x, s) => { const n = Math.min(34, 8 + s * 1.3 | 0); for (let i = 0; i < n; i++) { const a = (i / n - 0.5) * 2.5 + (realRandom() - 0.5) * 0.3, v = (170 + s * 15) * (0.45 + 0.75 * realRandom()); SEA.drops.push({ x: x + Math.sin(a) * 26, y: STAGE.y + SEA.Y - 6, vx: Math.sin(a) * v * 0.75 - 60, vy: -Math.cos(a) * v, r: 2 + realRandom() * (3 + s * 0.16), n: i % 5 === 0 }); } if (SEA.drops.length > 160) SEA.drops.splice(0, SEA.drops.length - 160); };
function watch() {
  const dt = clamp(time - SEA.t, 0, 0.05); if (time < SEA.t - 0.5) { SEA.rip.length = SEA.drops.length = 0; } SEA.t = time; SEA.rip = SEA.rip.filter(q => time - q.t < 4.5 && q.t <= time); SEA.swim = [];
  const sea = STAGE.y + SEA.Y;
  for (const f of fighters) {
    if (f.respawnTimer > 0) continue; let q = SEA.seen.get(f); if (!q) SEA.seen.set(f, q = { t: f.seaT, w: 0, out: false }); const top = sea - SEA.h(f.x, time), inn = f.y > top + 4 && !(f.action && f.action.type === 'shipUlt');
    if (f.seaT !== undefined && f.seaT !== q.t && time - f.seaT < 0.4) crown(f.seaX, f.seaS); q.t = f.seaT;
    if (inn && SEA.swim.length < 8) { const up = f.y - 95 < top; SEA.swim.push({ x: f.x, k: up ? 1 : 0, a: clamp((f.y - top) / 40, 0, 1) }); if (up && Math.abs(f.vx || 0) > 60 && time - q.w > 0.3) { q.w = time; poke(f.x, 3.5); } }
    if (q.inn && !inn && f.vy < -200) { poke(f.x, 9); crown(f.x, 7); } q.inn = inn;                                                                   // (jumping back out: dripping)
  }
  for (const L of [projectiles, ultBalls]) for (const p of L) { if (!p || typeof p.y !== 'number') continue; const was = SEA.seen.get(p), now = p.y > sea; if (was !== undefined && was !== now) { poke(p.x, 9); crown(p.x, 9); } SEA.seen.set(p, now); }
  for (let i = SEA.drops.length - 1; i >= 0; i--) { const d = SEA.drops[i]; d.vy += 1150 * dt; d.x += d.vx * dt; d.y += d.vy * dt; if (d.vy > 0 && d.y > sea) { if (d.n) poke(d.x, 2.2, (d.r * 37 % 1 - 0.3) * 90); SEA.drops.splice(i, 1); } }
}
BG3.after.ship = (gl, C, air, s, E) => { watch(); seaDraw(gl, C, air, E, false); };

// over the fighters: the water between us and anyone who's in it, and the drops in the air
const front0 = drawShipSeaFront; drawShipSeaFront = function () {
  if (!stageDef.ship || !BG3.drew || !bg3Can()) return front0(); if (fighters.some(inMadScene)) return;
  if (SEA.swim.length) { const gl = BG3.gl, w = BG3.cv.width, h = BG3.cv.height, z = camZ(); BG3.pass((air, C, E) => { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); seaDraw(gl, C, air, E, true); }); ctx.save(); ctx.translate(cam.x, cam.y); ctx.scale(1 / z, 1 / z); ctx.drawImage(BG3.cv, 0, 0, w, h, -SW / 2, -SH / 2, SW, SH); ctx.restore(); }
  if (SEA.drops.length) { ctx.save(); for (const [c, g] of [['rgba(40,78,130,0.9)', 1.5], ['#e8f6ff', 0]]) { ctx.fillStyle = c; ctx.beginPath(); for (const d of SEA.drops) { const a = Math.atan2(d.vy, d.vx), k = 1 + Math.min(0.9, Math.hypot(d.vx, d.vy) / 500), r = d.r; ctx.moveTo(d.x + Math.cos(a) * (r * k + g), d.y + Math.sin(a) * (r * k + g)); ctx.ellipse(d.x, d.y, r * k + g, r / Math.sqrt(k) + g, a, 0, PI2); } ctx.fill(); } ctx.restore(); }
};

// ---- THE SHIP, and the evening she's sailing through ----
const cloth = (key, top, billow, sag) => BG3.shape('cloth' + key, K => grid(K, 16, 12, (i, r) => { const u = i / 16, v = r / 12, w = top + (1 - top) * Math.min(1, v * 1.5); return [(u - 0.5) * w, -1 + v - sag * Math.sin(u * PI) * v * v, billow * Math.sin(u * PI) * Math.sin(Math.min(1, v * 0.86 + 0.12) * PI)]; }, '#ffffff', { uv: (i, r) => [i / 16, r / 12, 0], ctr: [0, -0.5, -99] }));
const skull = (c, x, y, s) => {                                                  // SKULL AND CROSSBONES, the middle of it at x, y
  c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = c.strokeStyle = '#1b1a1f'; c.lineCap = 'round'; c.lineWidth = 13; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(-58 * d, 8); c.lineTo(58 * d, 62); c.stroke(); for (const e of [-1, 1]) for (const q of [-1, 1]) { c.beginPath(); c.arc(58 * d * e + q * 4, 35 + 27 * e + q * -8, 10, 0, PI2); c.fill(); } }
  c.beginPath(); c.ellipse(0, -20, 44, 41, 0, 0, PI2); c.fill(); c.beginPath(); c.roundRect(-25, 4, 50, 34, 9); c.fill(); c.fillStyle = '#efe4c8'; for (const d of [-1, 1]) { c.beginPath(); c.ellipse(d * 17, -14, 12, 13, d * 0.25, 0, PI2); c.fill(); } c.beginPath(); c.moveTo(0, -4); c.lineTo(6, 8); c.lineTo(-6, 8); c.fill(); for (const d of [-12, 0, 12]) c.fillRect(d - 1.5, 20, 3, 16); c.restore();
};
const sail = mark => (c, w, h) => {
  const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#f6ecd2'); g.addColorStop(1, '#e2d2ae'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(120,92,56,0.35)'; c.lineWidth = 3; for (let k = 1; k < 7; k++) { c.beginPath(); c.moveTo(w * k / 7, 0); c.lineTo(w * k / 7, h); c.stroke(); }
  c.fillStyle = 'rgba(110,84,50,0.55)'; for (const v of [0.24, 0.78]) { c.fillRect(0, h * v, w, 3); for (let k = 0; k < 21; k++) c.fillRect(w * (k + 0.5) / 21, h * v - 4, 3, 16); }                        // seams, and the reef points
  c.fillStyle = '#d8c69c'; for (const [x, y, a, b] of [[0.1, 0.5, 58, 46], [0.84, 0.1, 46, 40]]) { c.fillRect(w * x, h * y, a, b); c.setLineDash([7, 6]); c.strokeRect(w * x + 4, h * y + 4, a - 8, b - 8); c.setLineDash([]); }   // a patch or two
  if (mark) skull(c, w / 2, h * 0.5, h / 205); c.strokeStyle = '#3a2716'; c.lineWidth = 11; c.strokeRect(2, 2, w - 4, h - 4);
};
const pennant = (c, w, h) => { c.beginPath(); c.moveTo(0, 6); c.lineTo(w - 6, h * 0.5); c.lineTo(0, h - 6); c.closePath(); c.fillStyle = '#cf2a24'; c.fill(); c.fillStyle = 'rgba(90,6,14,0.35)'; c.beginPath(); c.moveTo(0, h * 0.5); c.lineTo(w - 6, h * 0.5); c.lineTo(0, h - 6); c.fill(); c.strokeStyle = '#2a0b0d'; c.lineWidth = 8; c.lineJoin = 'round'; c.beginPath(); c.moveTo(4, 6); c.lineTo(w - 8, h * 0.5); c.lineTo(4, h - 6); c.closePath(); c.stroke(); };
SEA.skull = skull;
// her masts (13-stages-draw.js draws the flat ones from this too). x: where, top: how high above the deck, w: how wide her topsail is
SEA.masts = [{ u: 0.3, top: 770, w: 262 }, { u: 0.68, top: 710, w: 240 }];
BG3.defs.ship = { sky: ['#171b48', '#4a3f80', '#f0946a', '#26406c'], sun: [0.3, -0.16, -1], sunCol: '#ffe8c0', sunR: 0.085, sunKind: 1, sunFall: 24, sunGlow: 0.4, sunPath: 1.5, stars: 1, clouds: [0.47, 0.25, 1.3, 0.012], cloudCol: '#c8748a', L: [0.4, -0.55, 0.55], dk: '#6a5c92', rim: '#ffc090', rimA: 0.3, fog: [2400, 8500, 0.85], hazeA: 0.07, haze: '#14162e', build(s) {
  const Y = SEA.Y, W = 13000, isle = (x, z, w, v, i) => { const an = [3, x, v, W]; s.add(S.dome(), [x, Y + 12, z], { sx: w * 1.25, sy: w * 0.09, sz: w * 0.5, col: '#d8b070', m: 6, an }); s.add(S.peak(1 + i % 6, 1, 9, '#ffffff', '#ffffff', 1.15), [x + w * 0.1, Y + 10, z - 60], { sx: w / 230, sy: w / 260, sz: w / 330, col: '#3f7a52', m: 2, an }); for (let k = 0; k < 5; k++) { const X = x + (k / 4 - 0.5) * w * 0.86, h = w * rr(0.24, 0.4, k, i), L = (k % 2 ? 1 : -1) * 0.18; s.add(S.pipe('palm' + L, [[0, 0, 0], [L * 0.25, -0.4, 0], [L, -1, 0]], u => 0.05 - 0.022 * u), [X, Y - w * 0.03, z + 30], { s: h, col: '#7a5638', line: 0.6, an }); s.add(S.leaf(), [X + L * h, Y - w * 0.03 - h, z + 30], { s: h * 0.55, col: '#2f7a48', line: 0.5, ry: k, an }); } };
  isle(-2900, -2300, 1100, -62, 1); isle(1500, -3300, 1700, -46, 2); isle(5200, -2500, 900, -60, 3); isle(-5600, -4300, 2400, -36, 4);
  for (let k = 0; k < 6; k++) { const x = rr(-6000, 6000, k, 3), z = rr(-1900, -1000, k, 4); s.add(S.rock(1 + k % 4), [x, Y, z], { s: rr(0.7, 1.7, k, 5), sy: 1.3, col: '#4a4a62', m: 2, an: [3, x, -95, W] }); }
  { const x = 2600, z = -3900, an = [3, x, -24, W], c = '#33243a'; s.add(S.poly('hull', [[-0.5, -0.2], [0.46, -0.16], [0.62, -0.3], [0.44, 0.06], [-0.42, 0.06]], 0.22), [x, Y, z], { s: 640, col: c, an }); for (const [m, h] of [[-0.24, 0.9], [0.14, 1]]) { s.cyl(x + m * 640, Y - 90, z, 12, h * 560, c, { an, C: 5 }); for (let k = 0; k < 2; k++) s.box(x + m * 640, Y - 190 - k * 190, z + 10, 230 - k * 40, 160, 14, '#c8a898', 0, null, { an }); } }   // another ship, a long way off
  for (let i = 0; i < 11; i++) { const z = rr(-6500, -4500, i, 7), x = (i / 11 - 0.5) * 16000 + rr(-400, 400, i, 8); s.add(S.cloud(1 + i % 5), [x, rr(-1050, -330, i, 9), z], { s: 4 * rr(0.6, 1.35, i, 10), sy: 0.72, ry: rr(-0.4, 0.4, i, 11), m: 3, col: '#e8a4a8', line: 0, an: [3, x, -26 * rr(0.7, 1.3, i, 12), 16000] }); }

  // HER HULL: round-bellied, her bow sweeping up on the right. (an [7, 0, 1.1, 3]: she rocks, exactly as the deck does)
  const an = [7, 0, 1.1, 3], w0 = '#7a4826', w1 = '#5c3319', gold = '#e0ae40', ZC = SEA.ZC, wide = x => Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(x) / 706, 5)));
  const P = (u, a) => { const v = Math.abs(a), x0 = -698 + 1396 * u, x = x0 * (1 - 0.16 * v * v) + (u > 0.85 ? 40 * (u - 0.85) / 0.15 * (1 - v) : 0), b = wide(x0); return [x, 2 + 205 * v * (1 - 0.18 * Math.pow(Math.abs(2 * u - 1), 4)), ZC + Math.sign(a) * b * (72 + 9 * Math.sin(v * PI)) * Math.sqrt(1 - Math.pow(v, 3.2))]; };
  s.add(BG3.shape('shipHull', K => grid(K, 60, 28, (i, r) => P(i / 60, r / 14 - 1), '#ffffff', { ctr: [0, 60, ZC] })), [0, 0, 0], { col: w0, m: 14, u: [23, 0], an });
  const along = (key, v, r, col, m = 0) => s.add(S.pipe('hl' + key, Array.from({ length: 33 }, (_, i) => { const p = P(0.012 + 0.976 * i / 32, v); return [p[0], p[1], p[2] + 1]; }), r, { R: 44, C: 6 }), [0, 0, 0], { col, m, line: 0.8, an });
  along('g', 0.02, 5, gold, 17); along('a', 0.17, 5, w1); along('b', 0.46, 6, w1); along('c', 0.6, 4, '#e8dcc0');
  for (let k = 0; k < 11; k++) { const x = -560 + k * 110, u = (x + 698) / 1396, p = P(u, 0.32); s.box(p[0], p[1] + 15, p[2] + 1, 34, 30, 8, '#170f0b', 0, null, { an }); s.box(p[0], p[1] - 15, p[2] + 9, 40, 7, 20, '#a03226', 0, null, { an }); s.add(S.cyl(0.78, 12), [p[0], p[1] + 1, p[2] - 2], { sx: 21, sy: 32, sz: 21, rx: PI / 2, col: '#3c3c46', m: 17, an }); s.add(S.cyl(1, 12), [p[0], p[1] + 1, p[2] + 28], { sx: 21, sy: 5, sz: 21, rx: PI / 2, col: '#54545e', an }); s.add(S.cyl(1, 10), [p[0], p[1] + 1, p[2] + 33.5], { sx: 11, sy: 0.6, sz: 11, rx: PI / 2, col: '#0c0a0c', line: 0, an }); }   // her guns, run out
  for (let k = 0; k < 4; k++) { const p = P(0.036 + k * 0.014, 0.3); s.box(p[0], p[1] + 14, p[2] - 1, 12, 26, 7, '#ffcf78', 1, null, { an }); }                    // the captain's cabin: somebody's in
  // the rail along the far side, her stern lantern, the bowsprit
  s.box(4, -46, ZC - 78, 1330, 7, 12, gold, 17, null, { an }); s.box(4, -30, ZC - 78, 1330, 5, 6, w1, 0, null, { an }); for (let k = 0; k < 34; k++) s.cyl(-650 + k * 39.6, 6, ZC - 78, 8, 54, w0, { C: 6, line: 0.7, an }); for (const x of [-660, 668]) { s.box(x, 10, ZC - 78, 22, 78, 22, w1, 0, null, { an }); s.add(S.ball(10, 7), [x, -76, ZC - 78], { s: 19, col: gold, m: 17, an }); }
  for (const [x, z] of [[-660, ZC - 78], [668, ZC - 78]]) { s.cyl(x, -84, z, 5, 26, '#2c2320', { C: 6, an }); s.add(S.cyl(0.8, 6), [x, -110, z], { sx: 21, sy: 27, sz: 21, col: '#ffd890', m: 1, an }); s.cone(x, -136, z, 28, 13, '#2c2320', { C: 6, an }); s.glow(x, -122, z + 14, 105, 105, '#ffb050', 0.75, an); } s.light(-660, -110, 30, 420, '#ffa850', 0.12); s.light(668, -110, 30, 360, '#ffa850', 0.12);
  s.add(S.pipe('sprit', [[655, -6, ZC], [760, -56, ZC], [905, -124, ZC]], u => 12 - 6 * u, { C: 9 }), [0, 0, 0], { col: w1, an }); s.add(S.ball(12, 9), [724, 2, ZC], { sx: 46, sy: 50, sz: 44, col: gold, m: 17, an }); for (const e of [-1, 1]) s.add(S.pipe('ram' + e, [[0, 0, 0], [6, -16, e * 18], [-14, -14, e * 32], [-10, 6, e * 30], [6, 8, e * 26]], u => 7 * (1 - u) + 1.5, { C: 7, R: 14 }), [728, -8, ZC], { col: '#c08a2c', m: 17, an });   // a golden ram on her prow

  // THE MASTS. Each yardarm (a platform: 44-stage-3d.js draws those) hangs in LINES from the top of her mast
  const rope = (a, b, r = 1.7, c = '#3a2a1c', sag = 0, out = 0) => s.add(BG3.shape('rope' + [...a, ...b].map(v => v | 0), K => tube(K, Array.from({ length: sag || out ? 13 : 2 }, (_, i, N = sag || out ? 12 : 1) => [0, 1, 2].map(k => a[k] + (b[k] - a[k]) * i / N + (k ? (k === 1 ? sag : out) * 4 * (i / N) * (1 - i / N) : 0))), r, '#ffffff', { C: 5, R: sag || out ? 16 : 2 })), [0, 0, 0], { col: c, line: 0, an });
  const plats = PLATFORMS.map(p => ({ a: p.x - BG3.CX, b: p.x + p.w - BG3.CX, y: p.y - BG3.CY })), tops = [];
  SEA.masts.forEach((M, i) => {
    const X = STAGE.x + STAGE.w * M.u - BG3.CX, Z = -34, T = -M.top, mine = plats.filter(p => Math.abs((p.a + p.b) / 2 - X) < 60); tops.push([X, T, Z]);
    s.cyl(X, 6, Z, 25, M.top * 0.62, '#6a4224', { top: 0.86, C: 14, m: 14, u: [58, 0], an }); s.cyl(X, 6 - M.top * 0.62, Z, 20, M.top * 0.38 + 6, '#6a4224', { top: 0.7, C: 14, m: 14, u: [58, 0], an });
    for (const y of [-190, -300, -410, T + 62]) s.cyl(X, y, Z, 29, 9, '#2e2220', { C: 14, line: 0.7, an }); s.cyl(X, T + 6, Z, 34, 9, gold, { C: 14, m: 17, an });                          // iron bands, the gold cap
    // the FLAG: on its own staff, on the very top of the mast, its edge laced to the staff
    s.cyl(X, T, Z, 7, 74, '#3a2a20', { C: 7, an }); s.add(S.ball(9, 7), [X, T - 77, Z], { s: 14, col: gold, m: 17, an }); s.pic(X + 3 + 62, T - 10, Z, 124, 58, 300, 140, pennant, { mesh: BG3.shape('flagcloth', K => grid(K, 18, 6, (a, r) => [a / 18 - 0.5, -1 + r / 6, 0], '#ffffff', { uv: (a, r) => [a / 18, r / 6, 0], ctr: [0, -0.5, -99] })), an: [8, i * 2, 11, 0], lit: 0.45 });
    // the sails: the topsail with the skull and crossbones square in the middle, all of it clear above the top yardarm; the mainsail behind the lower ones
    for (const [y0, y1, w, mark] of [[T + 48, -486, M.w, true], [-342, -148, M.w * 0.94, false]]) { const h = y1 - y0; s.add(S.cyl(1, 9), [X - w * 0.54, y0, Z + 14], { sx: 12, sy: w * 1.08, sz: 12, rz: PI / 2, col: w1, an }); s.pic(X, y1, mark ? -4 : -8, w, h, 460, 340, sail(mark), { mesh: cloth(mark ? 'T' : 'M', 0.94, 19, 0.1), sz: 1, an: [9, i * 2.4 + (mark ? 0 : 1), 4, 0], lit: 0.32 }); }
    for (const p of mine) for (const [x, z, t] of [[p.a + 8, 22, 0], [p.b - 8, 22, 0], [p.a + 8, -24, 8], [p.b - 8, -24, 8]]) rope([x, p.y + 2 + z * 0.1, z], [X + Math.sign(x - X) * 7, T + 8 + t, z > 0 ? -14 : Z - 8], t ? 1.5 : 1.9, '#3a2a1c', 0, z > 0 ? 36 : 0);      // UP, from the yardarms to the top of the mast
  });
  rope([898, -121, ZC], [tops[1][0], tops[1][1] + 14, -34], 1.9, '#3a2a1c', 14); rope([770, -62, ZC], [tops[1][0], -470, -34], 1.7, '#3a2a1c', 12); rope([tops[0][0], tops[0][1] + 14, -34], [tops[1][0], tops[1][1] + 14, -34], 1.7, '#3a2a1c', 26); rope([tops[0][0], tops[0][1] + 14, -34], [-664, -70, ZC - 78], 1.9, '#3a2a1c', 14);   // the stays, bow to stern
} };
}
