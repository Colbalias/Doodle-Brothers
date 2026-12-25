'use strict';
// ---------------- FLAME KING: HIS FIRE, IN 2.5D ----------------
// Every flame he throws, solid: tongues you can see are round, fireballs that boil, jets with shock diamonds down the middle of them, all painted by the
// graphics card in the same stepped toon fire as Sevon's tiger. In a fight it's drawn in two goes - what's behind the fighters, then what's in front -
// so an aura really goes ROUND him. The comeback (FALLING SUN) is shot for shot the flat one, with a real camera: up through the clouds to the edge of
// space, over they go, MACH 10 back down, and the blue explosion. AMATERASU: a real eye, and black flame.
// Drawing only: what burns, how far, how hard and when are still 04-hunter.js and 05-ultimates.js, and nothing in here changes any of it.
// (No WebGL, SKETCH or PIXEL mode: the flat drawing.)
const FK3 = { bad: false };
{
const { add, sub, mul, nrm, crs, mix, smo, grid, ball, tube, plate, PI2 } = R3.kit, put = IK3.put, F_ = Math.floor;
const ok = () => !FK3.bad && !pixelMode && IK3.ok(), can = () => ok() && FX3.on && s3Can();
const fail = e => { console.warn(e); FK3.bad = true; };

// ================ THE FIRE: the graphics card's side ================
// One piece = 16 numbers: where it starts + how wide / which way and how long + how much it curls up / seed, heat, see-through, burnt away / colour (0 orange .. 1 blue, 2 black) + 3 more
const LICK = 0, FLAME = 1, BALL = 2, TUBE = 3, JET = 4, SHELL = 5, LASH = 6, N16 = 16;
const VS = `#version 300 es
precision highp float; precision highp int; layout(location=0) in vec2 q; layout(location=1) in vec4 a; layout(location=2) in vec4 b; layout(location=3) in vec4 c; layout(location=4) in vec4 d;
uniform vec3 eye, cr, cd, cf; uniform vec4 pj; uniform float tm, ol; uniform int kd; out vec3 vN, vP, vL; out vec4 vC, vD; out float vV;
${FIRE3.FIRE}
vec3 E, G; float L;
vec3 ctr(float t) {
  vec3 p = a.xyz + b.xyz * t; float s = c.x;
  if (kd < 2) p += (E * sin(t * 5. - tm * 12. + s * 2.) + G * cos(t * 4.2 - tm * 9. + s * 3.1)) * min(L * 0.13, a.w * 1.5) * t + vec3(0., -b.w * L * t * t, 0.);
  if (kd == 6) { float g = min(L * 0.13, a.w * 1.1) * t; p += (E * (sin(t * 4.2 - tm * 9.5 + s * 2.) + 0.25 * sin(t * 8. - tm * 16. + s * 5.)) + G * cos(t * 3.6 - tm * 8. + s * 3.1)) * g + vec3(0., -b.w * L * t * t, 0.); }
  if (kd == 3) p += (E * sin(t * L * 0.006 - tm * 9. + s) + G * cos(t * L * 0.005 - tm * 7. + s)) * a.w * 0.12 * min(1., t * 6.);
  return p; }
float rad(float t) {
  if (kd < 2) return a.w * 1.3 * (0.62 + 1.25 * t) * pow(max(0., 1. - t), 1.3) * sqrt(min(1., t * 8. + 0.01)) + 0.02;
  if (kd == 6) return a.w * 1.35 * (0.7 + 1.15 * t) * pow(max(0., 1. - t), 1.12) * sqrt(min(1., t * 8. + 0.01)) * (1. + 0.16 * sin(t * 9. - tm * 11. + c.x * 4.) * smoothstep(0.1, 0.4, t)) + 0.02;
  if (kd == 3) { float f = mix(d.y, d.z, min(1., t * L / max(d.w, 1.))), h = min(0.5, a.w * f / L); return a.w * f * sqrt(max(0., 1. - pow(max(0., (t - 1. + h) / h), 2.))) * sqrt(min(1., t * L / (a.w * 0.4) + 0.05)); }
  if (kd == 4) return a.w * 0.5 * mix(1., 1.75, smoothstep(0., 0.2, t)) * pow(max(0., 1. - t), 0.8) * (1. + 0.05 * sin(t * 40. - tm * 60.)) * sqrt(min(1., t * 30. + 0.05));
  return a.w * (d.z > 1.5 ? sqrt(max(0., 1. - (1. - t) * (1. - t))) : sqrt(t)); }
void main() {
  L = max(length(b.xyz), 0.001); vec3 ax = b.xyz / L, p, n; float push = 0.; vC = c; vD = d; vV = q.y;
  E = normalize(cross(ax, abs(ax.z) < 0.8 ? vec3(0., 0., 1.) : vec3(1., 0., 0.))); G = cross(ax, E);
  if (kd == 2) {
    float v = q.y * 3.14159265; n = vec3(sin(v) * cos(q.x), -cos(v), sin(v) * sin(q.x)); float m = vn(n * 2.3 + vec3(c.x * 7., tm * 2.6, c.x)) * 0.65 + vn(n * 5.3 + vec3(3., tm * 5., c.x * 3.)) * 0.35, k = max(0., dot(n, ax));
    p = a.xyz + n * a.w * (1. + d.y * (m - 0.45)) + (L > 0.01 ? b.xyz * pow(k, 2.4) * (0.7 + 0.6 * m) : vec3(0.)); vL = n * 2.4 + c.x; vV = 0.; n = normalize(n - ax * k * min(0.6, L / a.w * 0.25)); push = a.w * 1.2 + 8.;
  } else {
    float t = q.y, w = rad(t), s = (rad(min(1., t + 0.03)) - rad(max(0., t - 0.03))) / (0.06 * L); vec3 r = E * cos(q.x) + G * sin(q.x); if (kd == 6) w *= 1. + 0.8 * (vn(vec3(t * L / a.w * 0.7 - tm * 5. + c.x, r.xy * 1.7 + r.z)) - 0.5); if (kd == 3) w *= 1. + 0.55 * (vn(vec3(t * L / a.w * 0.9 - tm * 8. + c.x, r.xy * 1.5 + r.z)) - 0.5);
    p = ctr(t) + r * w; n = normalize(r - ax * clamp(s, -3., 3.)); vL = vec3(t * L / a.w * (kd == 4 ? 0.22 : kd == 6 ? 0.17 : 0.42) - tm * (kd == 6 ? 3.4 : kd >= 3 ? 9. : 4.5) + c.x * 5., (r.xy * 1.15 + r.z * 0.6) * (kd == 3 ? 2.4 : kd == 6 ? 1.5 : 1.) + c.x); push = a.w * (kd < 2 || kd == 6 ? 2.2 : 1.1) + 8.;
  }
  float z0 = max(dot(p - eye, cf), 1.); if (ol > 0.) p += n * ol * z0 / pj.z;
  vec3 e = p - eye, v = vec3(dot(e, cr), dot(e, cd), dot(e, cf)); float N = 8., F = 14000., zz = v.z + (ol > 0. ? push : 0.);
  gl_Position = vec4(v.x * pj.x, -v.y * pj.y, ((F + N) * v.z - 2. * F * N * (v.z > 1. && zz > 1. ? v.z / zz : 1.)) / (F - N), v.z); vN = n; vP = p;
}`;
const FS = `#version 300 es
precision highp float; precision highp int; in vec3 vN, vP, vL; in vec4 vC, vD; in float vV; uniform vec3 eye; uniform float tm, ol, flr; uniform vec2 sx; uniform int kd; out vec4 o;
${FIRE3.FIRE}
vec3 blue(float h) { h = clamp(h, 0., 1.); vec3 c = mix(vec3(0.03, 0.03, 0.30), vec3(0.08, 0.24, 0.90), smoothstep(0.02, 0.26, h)); c = mix(c, vec3(0.18, 0.58, 1.), smoothstep(0.26, 0.50, h)); c = mix(c, vec3(0.58, 0.88, 1.), smoothstep(0.50, 0.74, h)); return mix(c, vec3(0.96, 1., 1.), smoothstep(0.78, 0.96, h)); }
vec3 pal(float h) { return vD.x > 1.5 ? mix(vec3(0.02, 0.008, 0.03), vec3(0.24, 0.07, 0.33), smoothstep(0.60, 0.85, h)) : mix(fire(h), blue(h), clamp(vD.x, 0., 1.)); }
void main() {
  if (vP.y > flr || vP.x < sx.x || vP.x > sx.y) discard;
  vec3 n = normalize(vN), V = normalize(eye - vP); float nv = abs(dot(n, V)), e = 1. - nv, a = vn(vL * 2.1), b = vn(vL * 4.7 + 7.), f = a * 0.62 + b * 0.38;
  if (kd == 5) { float k = pow(e, vD.y) * vC.z * (0.75 + 0.5 * f); o = vec4(pal(vC.y) * k, k * 0.35); return; }
  if (vC.w > 0. && f < vC.w * 1.15 - 0.12) discard;                                                // (burning away)
  if (kd < 2 && vV > 0.5 && b < (vV - 0.5) * 1.15) discard;
  if (kd == 6 && vV > 0.4 && f < (vV - 0.4) * 0.80) discard;                                      // (the ends of it tearing off)
  if (kd == 4 && vV > 0.45 && f < (vV - 0.45) * 0.95) discard;
  if (ol > 0.) { o = vec4(vD.x > 1.5 ? (kd == 6 ? mix(vec3(0.56, 0.20, 0.86), vec3(0.24, 0.05, 0.40), vV) : vec3(0.42, 0.13, 0.58)) : mix(vec3(0.62, 0.07, 0.02), vec3(0.03, 0.07, 0.55), clamp(vD.x, 0., 1.)), 1.) * vC.z; return; }
  if (kd == 6 && vD.x > 1.5) {                                                                     // THE BLACK FLAME: black, the heat in it running up through it in violet streaks, its thin edges lit
    float s = smoothstep(0.44, 0.70, f), lit = max(0., dot(n, normalize(vec3(-0.5, -0.5, 0.35)))), r = smoothstep(0.35, 0.9, e), k = 0.62 * s * (0.45 + 0.55 * r) + 0.34 * r * lit + 0.20 * smoothstep(0.35, 0.95, vV) - 0.06 + vC.y; k = clamp(floor(k * 7. + 0.5) / 7. * 0.7 + k * 0.3, 0., 1.);
    vec3 c = mix(vec3(0.012, 0.004, 0.022), vec3(0.19, 0.04, 0.33), smoothstep(0.10, 0.36, k)); c = mix(c, vec3(0.45, 0.13, 0.74), smoothstep(0.38, 0.62, k)); c = mix(c, vec3(0.80, 0.52, 1.), smoothstep(0.68, 0.92, k)); o = vec4(c, 1.) * vC.z; return; }
  float l = dot(n.z * V.z < 0. ? -n : n, normalize(vec3(-0.42, -0.62, 0.66))), h = 0.40 + (kd < 2 ? 0.16 : 0.24) * l - 0.24 * e * e + 0.80 * (f - 0.48) + vC.y;
  if (kd < 2) h += 0.36 - 0.74 * vV + 0.12 * sin(vC.x * 2.4);
  if (kd == 3) h += 0.30 * nv * nv;
  if (kd == 4) { float s = fract(vV * 9. + 0.04 * sin(tm * 80.)), dm = smoothstep(0.30, 0.0, abs(s - 0.5) * (0.5 + 1.1 * e)) * smoothstep(0.62, 0.35, vV); h += 0.45 * nv * nv - 0.55 * vV + 0.45 * dm * nv; }
  o = vec4(pal(floor(h * 10. + 0.5) / 10. * 0.6 + h * 0.4), 1.) * vC.z;
}`;
const MESH = [[6, 7], [10, 13], [30, 20], [18, 110], [14, 44], [36, 14], [12, 30]];                          // (how finely each kind's made: round, along)
let G = null; const L_ = MESH.map(() => ({ d: new Float32Array(N16 * 64), n: 0 })), glo = []; let bx = [1e9, 1e9, -1e9, -1e9];
function prog(gl) {
  if (G && G.gl === gl) return G; const sh = (t, s) => { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) throw new Error('flame king: ' + gl.getShaderInfoLog(q)); return q; }, pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('flame king: ' + gl.getProgramInfoLog(pr));
  const u = {}; for (const k of ['eye', 'cr', 'cd', 'cf', 'pj', 'tm', 'ol', 'kd', 'flr', 'sx']) u[k] = gl.getUniformLocation(pr, k);
  const M = MESH.map(([C, R]) => { const V = new Float32Array((C + 1) * (R + 1) * 2), I = new Uint16Array(C * R * 6); let w = 0, k = 0; for (let i = 0; i <= C; i++) for (let r = 0; r <= R; r++) { V[w++] = i / C * PI2; V[w++] = r / R; if (i < C && r < R) { const p = i * (R + 1) + r, q = p + R + 1; I.set([p, q, p + 1, q, q + 1, p + 1], k); k += 6; } }
    const vao = gl.createVertexArray(), vb = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, V, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, vb); for (let j = 0; j < 4; j++) { gl.enableVertexAttribArray(1 + j); gl.vertexAttribPointer(1 + j, 4, gl.FLOAT, false, N16 * 4, j * 16); gl.vertexAttribDivisor(1 + j, 1); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW); gl.bindVertexArray(null); return { vao, vb, n: I.length }; });
  return G = { gl, pr, u, M };
}
// one more piece of fire for the next go
function fx(k, x, y, z, w, dx, dy, dz, sd = 0, heat = 0, al = 1, gone = 0, pal = 0, e1 = 0.35, e2 = 1, e3 = 1, curl = 0) {
  if (al <= 0.02 || gone >= 1 || w <= 0.05) return; const l = L_[k]; if ((l.n + 1) * N16 > l.d.length) { if (l.n > 6000) return; const d = new Float32Array(l.d.length * 2); d.set(l.d); l.d = d; }
  const C = IK3.C, D = l.d; let o = l.n * N16, vis = false; for (let i = 0; i < 2; i++) { const px = x + dx * i - C.eye[0], py = y + dy * i - (i ? curl * Math.hypot(dx, dy, dz) : 0) - C.eye[1], pz = z + dz * i - C.eye[2], q = px * C.cf[0] + py * C.cf[1] + pz * C.cf[2]; if (q < 20) { if (q > -w * 2 || i) bx = [-1e9, -1e9, 1e9, 1e9]; vis = vis || q > -w; continue; }
    const s = C.f / q, X = W / 2 + (px * C.cr[0] + py * C.cr[1] + pz * C.cr[2]) * s, Y = H / 2 + (px * C.cd[0] + py * C.cd[1] + pz * C.cd[2]) * s, r = w * (k === LASH ? 4 : 1.9) * s + 6; if (X + r > -OX && X - r < W + OX && Y + r > -OY && Y - r < H + OY) vis = true; bx[0] = Math.min(bx[0], X - r); bx[1] = Math.min(bx[1], Y - r); bx[2] = Math.max(bx[2], X + r); bx[3] = Math.max(bx[3], Y + r); }
  if (!vis && k < 3) return; l.n++;
  D[o++] = x; D[o++] = y; D[o++] = z; D[o++] = w; D[o++] = dx; D[o++] = dy; D[o++] = dz; D[o++] = curl; D[o++] = sd; D[o++] = heat; D[o++] = al; D[o++] = gone; D[o++] = pal; D[o++] = e1; D[o++] = e2; D[o] = e3;
}
const gl_ = (x, y, z, r, col, a) => glo.push([x, y, z, r, col, a]);                               // (a soft light in the world, under the fire)
// paint everything that's been added, over what's on the screen
function flush(tm, o = {}) {
  for (const [x, y, z, r, col, a] of glo) { const q = IK3.P([x, y, z]); if (q.on) FX3.glow(q.x, q.y, r * q.k, r * q.k, col, a); } glo.length = 0;
  let any = 0; for (const l of L_) any += l.n; const B = bx; bx = [1e9, 1e9, -1e9, -1e9]; if (!any) return; const clear = () => { for (const l of L_) l.n = 0; };
  const gl = IK3.gl, P = prog(gl), u = P.u, C = IK3.C, Q = iFull(), m = ctx.getTransform(), px = Math.min(Math.hypot(m.a, m.b) / (IK3.zoom || 1), (lowQuality() ? 800 : 1700) / Q.w), w = Math.ceil(Q.w * px - 0.01), h = Math.ceil(Q.h * px - 0.01);
  if (IK3.cv.width !== w || IK3.cv.height !== h) { IK3.cv.width = w; IK3.cv.height = h; } const x0 = clamp(F_((B[0] - Q.x) * px), 0, w), y0 = clamp(F_((B[1] - Q.y) * px), 0, h), x1 = clamp(Math.ceil((B[2] - Q.x) * px), 0, w), y1 = clamp(Math.ceil((B[3] - Q.y) * px), 0, h); if (x1 - x0 < 1 || y1 - y0 < 1) return clear();
  gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.useProgram(P.pr);
  gl.uniform3f(u.eye, ...C.eye); gl.uniform3f(u.cr, ...C.cr); gl.uniform3f(u.cd, ...C.cd); gl.uniform3f(u.cf, ...C.cf); gl.uniform4f(u.pj, 2 * C.f / Q.w, 2 * C.f / Q.h, C.f, 0); gl.uniform1f(u.tm, tm % 400); gl.uniform1f(u.flr, o.floor ?? 1e9); gl.uniform2f(u.sx, o.l ?? -1e9, o.r ?? 1e9);
  L_.forEach((l, k) => { if (!l.n) return; const M = P.M[k]; gl.bindVertexArray(M.vao); gl.bindBuffer(gl.ARRAY_BUFFER, M.vb); gl.bufferData(gl.ARRAY_BUFFER, l.d.subarray(0, l.n * N16), gl.DYNAMIC_DRAW); gl.uniform1i(u.kd, k); const go = v => { gl.uniform1f(u.ol, v); gl.drawElementsInstanced(gl.TRIANGLES, M.n, gl.UNSIGNED_SHORT, 0, l.n); };
    if (k === SHELL) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); go(0); gl.depthMask(true); gl.disable(gl.BLEND); } else { if (o.w !== 0) go(o.w || (k === LICK ? 1.5 : 2.2)); go(0); } });
  gl.bindVertexArray(null); clear(); ctx.save(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.imageSmoothingEnabled = true; ctx.drawImage(IK3.cv, x0, y0, x1 - x0, y1 - y0, Q.x + x0 / px, Q.y + y0 / px, (x1 - x0) / px, (y1 - y0) / px); ctx.restore();
}
const wipe = () => { for (const l of L_) l.n = 0; glo.length = 0; bx = [1e9, 1e9, -1e9, -1e9]; IK3.jobs = []; };

// ================ SHAPES MADE OF IT ================
const warmC = p => (p > 1.5 ? '#5a1a7a' : p > 0.5 ? '#2a7cff' : '#ff7a1a');
// A BURNING BALL OF FIRE, r across: it boils in the middle, licks tear off it every way. h: -1 the back of it (behind them), 1 the few licks in front. up: how hard it's blown upward
function corona(h, x, y, z, r, heat, pal, up, T, o = {}) {
  if (r < 3) return; const n = Math.round(clamp(r / 2.1, 26, 84) * (o.n || 1) * (lowQuality() ? 0.6 : 1)), hot = heat * 0.34 - 0.12, al = o.al ?? 1;
  if (h > 0) gl_(x, y, z, r * 1.05, pal > 0.5 ? '#bfeaff' : '#ffe9b0', (0.06 + 0.1 * heat) * al); if (h < 0) { gl_(x, y, z, r * 1.9, warmC(pal), 0.75 * al); gl_(x, y, z, r * 1.1, pal > 0.5 ? '#9fe2ff' : heat > 0.6 ? '#fff0b0' : '#ffb63a', (0.35 + 0.4 * heat) * al); fx(BALL, x, y, z - r * 0.55, r * 0.58, 0, -r * 0.4 * up, 0, 1.3, hot + 0.14, al, o.gone || 0, pal, 0.55); }
  for (let i = 0; i < n; i++) {
    const v = 1 - 2 * (i + 0.5) / n, c = Math.sqrt(1 - v * v), th = i * 2.4 + T * 0.25, X = Math.cos(th) * c, Z = Math.sin(th) * c, life = (hash(i * 4.3) + T * (0.9 + 0.8 * hash(i * 1.9))) % 1, k = Math.sin(life * Math.PI);
    if (h < 0 ? Z > 0.35 : Z < 0.2 || i % 3 || Math.abs(X) < 0.45) continue; const q = r * (0.38 + 0.16 * hash(i * 2.7)), l = r * (0.34 + 0.78 * Math.pow(hash(i * 3.1), 1.4)) * (0.4 + 0.75 * k) * (h > 0 ? 0.75 : 1);
    fx(FLAME, x + X * q, y + v * q, z + Z * q * 0.55 + (h > 0 ? 24 : -8), r * (0.06 + 0.075 * hash(i * 8.7)) * (h > 0 ? 0.65 : 1), X * l, (v - up * (v > 0 ? 1.1 : 0.45)) * l, Z * l * 0.45, i * 1.9, hot + 0.10 - 0.24 * hash(i * 9.1), (h > 0 ? 0.8 : 1) * al, Math.max(o.gone || 0, life > 0.7 ? (life - 0.7) * 1.6 : 0), pal, 0, 0, 0, up * 0.22);
  }
}
// AN AFTERBURNER: a long hard cone, a softer sheath of flame round it
function jet(x, y, z, d, len, w, heat, pal, T, o = {}) {
  const [a, b, c] = nrm(d), L = len * (0.94 + 0.06 * Math.sin(T * 60)), S = nrm(crs([a, b, c], Math.abs(c) < 0.8 ? [0, 0, 1] : [1, 0, 0])), U = crs([a, b, c], S);
  for (let i = 0; i < 4; i++) gl_(x + a * L * i * 0.16, y + b * L * i * 0.16, z + c * L * i * 0.16, w * (1.9 - 0.25 * i), warmC(pal), 0.55); fx(JET, x, y, z, w, a * L, b * L, c * L, T % 7, heat * 0.3, o.al ?? 1, 0, pal);
  const n = o.n ?? 12; for (let i = 0; i < n; i++) { const u = (hash(i * 3.7) + T * (2 + hash(i))) % 1, t = i / n * PI2 + T * 3, R = w * (0.45 + 0.35 * u), l = L * (0.16 + 0.16 * hash(i * 5)), px = x + a * L * u * 0.55, py = y + b * L * u * 0.55, pz = z + c * L * u * 0.55, C = Math.cos(t) * R, D = Math.sin(t) * R;
    fx(FLAME, px + S[0] * C + U[0] * D, py + S[1] * C + U[1] * D, pz + S[2] * C + U[2] * D, w * (0.13 + 0.12 * hash(i * 7)), a * l + S[0] * C * 0.5, b * l + S[1] * C * 0.5, c * l + S[2] * C * 0.5, i * 2.1, heat * 0.25 - 0.15, 0.95, u * 0.7, pal); }
}
// a FIREBALL with its flames streaming off behind it (vx, vy: the way it's going)
function comet(x, y, z, r, vx, vy, heat, pal, T, sd = 0, tail = 1) {
  const v = Math.hypot(vx, vy), m = v > 1 ? 1 / v : 0, a = -vx * m, b = v > 1 ? -vy * m : -1; gl_(x, y, z, r * 3, warmC(pal), 0.8); fx(BALL, x, y, z, r, a * r * 1.1 * tail, b * r * 1.1 * tail, 0, sd, heat + 0.16, 1, 0, pal, 0.3);
  for (let i = 0; i < 9; i++) { const t = i / 9 * PI2 + T * 9, C = Math.cos(t), D = Math.sin(t), l = r * (1.5 + 1.3 * hash(i * 3 + F_(T * 9 + i * 0.7))) * tail; fx(FLAME, x - b * C * r * 0.6 + a * r * 0.3, y + a * C * r * 0.6 + b * r * 0.3, z + D * r * 0.6, r * 0.34, a * l - b * C * r * 0.3, b * l + a * C * r * 0.3, D * r * 0.2, i * 1.7 + sd, heat - 0.08, 1, 0.15, pal, 0, 0, 0, 0.1); }
}
const tongues = (n, f) => { const N = Math.max(2, Math.round(n * (lowQuality() ? 0.6 : 1))); for (let i = 0; i < N; i++) f(i, i / (N - 1), N); };

// ================ IN THE FIGHT ================
const D_ = S3.P, fightCam = () => { const h = D3.TILT * D_; IK3.C = { eye: [cam.x, cam.y - h, D_], at: [cam.x, cam.y, 0], f: D_ * camZ(), cf: [0, 0, -1], cr: [1, 0, 0], cd: [0, 1, D3.TILT] }; };
const bare = fn => { const z = camZ(); ctx.save(); try { ctx.translate(cam.x, cam.y); ctx.scale(1 / z, 1 / z); ctx.translate(-W / 2, -H / 2); wipe(); fightCam(); fn(); } finally { ctx.restore(); wipe(); } };
const isMine = s => s.fkBall || s.fkTrap || s.fkRain || s.fkBolt || s.fkWave || ['fkArc', 'fkBurn', 'fkBomb', 'fkPillar', 'fkPatch', 'amaShot'].includes(s.kind);
let front = false;                                                                                // (this frame's fire has been drawn: the flat ones stay out of it)
const FIREMOVES = { fkDunk: 'hA', fkKick: 'fA' };
function bits(h) {                                                                                 // the loose fire coming off everything: every bit of it a solid tongue, the way it's going
  const vb = viewBounds(), n = fkFire.length, thin = lowQuality() ? 2 : n > 900 ? 1.5 : 1; let skip = 0;
  for (let i = 0; i < n; i++) { const q = fkFire[i]; if ((q.seed > 5.4 ? 1 : -1) !== h) continue; if (q.x < vb.l - 60 || q.x > vb.r + 60 || q.y < vb.t - 60 || q.y > vb.b + 60) continue; if ((skip += 1) % thin >= 1) continue;
    const k = q.life / q.max, v = Math.hypot(q.vx, q.vy) || 1, l = q.r * (2.1 + Math.min(2.6, v / 170)) * (0.65 + 0.5 * k), a = q.vx / v, b = q.vy / v, z = h * (6 + 5 * (q.seed % 3));
    fx(LICK, q.x - a * l * 0.35, q.y - b * l * 0.35, z, q.r * (0.42 + 0.34 * k) * thin, a * l, b * l, 0, q.seed, 0.34 * k - 0.16, h > 0 ? 0.88 : 1, k < 0.55 ? (0.55 - k) * 1.5 : 0); if (i % 9 === 0) gl_(q.x, q.y, z, q.r * 4.5, '#ff6a1a', 0.32 * k); }
}
function shots(h, T) {
  for (const s of projectiles) {
    if (s.kind === 'amaShot') { if (h > 0) blackShot(s, T); continue; }
    if (s.kind === 'fkArc') {                                                                      // THE FLAME WAVE: a wall of fire curling outward, with a back to it and a front
      const A = FK_ARC, D = A[s.arc], out = s.t < A.grow ? 0 : 1 - Math.max(0, s.life / A.fade), w = A.band * s.sc; if (h < 0) gl_(s.x, s.y, 0, s.r * 1.5, '#ff5a14', 0.55 * (1 - out));
      if (h < 0) for (let i = 0; i < 40; i++) { const u = i / 39, th = D.th0 + (D.th1 - D.th0) * u, e = 0.35 + 0.65 * Math.min(1, Math.min(u, 1 - u) * 6), P = fkArcAng({ ...s, r: Math.max(6, s.r - w * 0.5) }, th), Q = fkArcAng({ ...s, r: Math.max(6, s.r - w * 0.5) }, th + 0.05); fx(BALL, P.x, P.y, -8, w * 0.46 * e * (1 - 0.35 * out), (Q.x - P.x) * 1.2, (Q.y - P.y) * 1.2, 0, i % 5, 0.4 - 0.3 * out, 1, out * 0.8, 0, 0.25); }   // (white-hot along the middle, one solid sweep)
      for (const [z, m, ht] of h < 0 ? [[-42, 1.25, -0.2], [-20, 1.1, -0.06]] : [[4, 1, 0.1], [24, 0.72, 0.22]]) tongues(26, (i, u) => { const th = D.th0 + (D.th1 - D.th0) * u, P = fkArcAng({ ...s, r: Math.max(6, s.r - w * 0.75) }, th), ox = Math.cos(th) * s.face * s.w, oy = Math.sin(th), j = hash(i * 3.3 + z), l = w * (1.5 + 0.9 * j + 0.25 * Math.sin(T * 26 + i * 2)) * m, e = 0.55 + 0.45 * Math.min(1, Math.min(u, 1 - u) * 5);
        fx(FLAME, P.x, P.y, z, w * 0.36 * m * e, ox * l * e - oy * s.face * l * 0.28, oy * l * e + ox * s.face * l * 0.28, z * 0.3, i * 1.7 + z, ht - 0.1 * j, 1, out, 0, 0, 0, 0, 0.1); });
    } else if (s.kind === 'fkBurn') {                                                              // THE FIRE BOLT'S AURA (and his throws'): fire going right round them - the middle's left open, so you can see who's in there
      const B = FK_BOLT, age = s.max - s.life, k = Math.min(1, age / 0.12) * Math.min(1, s.life / (s.fromThrow ? 0.35 : 0.15)); if (k <= 0.02) continue; const R = (s.R || B.R) * (0.4 + 0.6 * k) * (1 + 0.35 * Math.max(0, 1 - age / 0.22));
      if (h < 0) { gl_(s.x, s.y, -20, R * 1.5, '#ff5a14', 0.8 * k); gl_(s.x, s.y, -20, R * 0.8, '#ffb63a', 0.5 * k); }
      for (let l = 0; l < (h < 0 ? 3 : 2); l++) tongues(h < 0 ? 17 : 15, (i, u, N) => { const th = Math.PI * (i + 0.5) / N + (l % 2 ? 0.1 : 0), c = Math.cos(th), z = Math.sin(th) * h, life = (hash(i * 5.9 + l * 3) + T * (1.1 + 0.9 * hash(i * 2.3 + l))) % 1, b = Math.sin(life * Math.PI), rim = Math.sqrt(Math.max(0, 1 - c * c));
        if (h > 0 && !l && Math.abs(c) < 0.62) return; const low = h > 0 && l, y = low ? s.y + R * (0.5 + 0.22 * rim) : s.y + R * (0.1 + 0.52 * rim * (l ? 1 : 0.4)) - life * R * 0.75, t = R * (low ? 0.2 : 0.42 + 0.5 * hash(i * 3.7 + l)) * (0.45 + 0.6 * b);
        fx(FLAME, s.x + c * R * (0.9 - 0.14 * l * (h < 0)), y, z * R * 0.5, R * (low ? 0.05 : 0.075 + 0.05 * hash(i * 8.1)) * (0.6 + 0.5 * b), -c * t * 0.3 + Math.sin(T * 5 + i) * t * 0.12, -t, 0, i * 2.3 + l * 7, (h < 0 ? -0.05 : 0.05) - 0.14 * l * (h < 0) + 0.1 * b, h > 0 ? 0.9 : 1, Math.max(1 - k, life > 0.65 ? (life - 0.65) * 1.5 : 0), 0, 0, 0, 0, 0.08); });
    } else if (s.kind === 'fkPillar') {                                                            // a roaring column of fire
      const P = FK.pillar, k = Math.min(1, (s.max - s.life) / 0.1) * Math.min(1, s.life / 0.2 + 0.3), w = P.w / 2; if (h < 0) { gl_(s.x, s.y - 60, 0, 130, '#ff6a1a', 0.7 * k); fx(TUBE, s.x, s.y + 4, -18, w * 0.7, 0, -P.h * k, 0, 2, 0.02, 1, 0.12, 0, 1.15, 0.75, 90); }
      tongues(16, (i, u) => { const th = i / 16 * PI2 + T * 5, z = Math.sin(th); if (z * h < 0) return; const v = (hash(i * 3.1) + T * 2.2) % 1; fx(FLAME, s.x + Math.cos(th) * w * 0.8, s.y - v * P.h * 0.7 * k, z * w * 0.8, 8 + 5 * hash(i), Math.cos(th) * -8, -70 * k, 0, i * 2.7, 0.08, h > 0 ? 0.8 : 1, v * 0.7); });
    } else if (s.kind === 'fkPatch') {                                                             // fire standing on the floor
      const k = Math.min(1, s.life / 0.6) * Math.min(1, (s.max - s.life) / 0.15 + 0.3); if (h < 0) gl_(s.x, s.y - 8, 0, 70, '#ff6a1a', 0.6 * k);
      tongues(15, (i, u) => { const z = (hash(i * 4.7) * 2 - 1) * 24; if (z * h < 0) return; const l = (26 + 26 * hash(i * 2.9)) * k * (0.75 + 0.3 * Math.sin(T * (9 + 5 * hash(i)) + i * 2)) * (1 - 0.45 * Math.abs(u * 2 - 1)); fx(FLAME, s.x + (u - 0.5) * FK.patch.w, s.y + 3, z, 7 + 4 * hash(i), Math.sin(T * 4 + i) * 6, -l, 0, i * 1.9, 0.02, h > 0 ? 0.92 : 1, 1 - k); });
    } else if (s.fkWave) {                                                                         // THE SLAM'S WAVE: a breaking crest of fire running along the floor
      const d = Math.sign(s.vx) || 1, k = Math.min(1, s.life / 0.12), y = s.floorY ?? s.y; if (h < 0) gl_(s.x, y - 30, 0, 100, '#ff6a1a', 0.7 * k);
      tongues(18, (i, u) => { const z = (hash(i * 6.1) * 2 - 1) * 36; if (z * h < 0) return; const b = u * 74, l = (92 - b * 0.62) * (0.8 + 0.3 * hash(i * 3)) * k; fx(FLAME, s.x + d * (14 - b), y + 4, z, 11 - u * 3, d * l * (0.42 - 0.5 * u), -l, 0, i * 2.1, 0.12 - 0.2 * u, h > 0 ? 0.92 : 1, u * 0.3); });
    } else if (h > 0 && s.kind === 'fkBomb') {                                                     // THE FLAME BOMB: an iron ball full of fire, splitting as the fuse runs down
      const k = 1 - s.life / s.max, p = 0.5 + 0.5 * Math.sin(T * (10 + 40 * k)); gl_(s.x, s.y, -30, s.r * 3, '#ff7a1a', 0.2 + 0.4 * p * (0.3 + k)); put(ironM(), [s.x, s.y, 30], { s: s.r / 13 * (1 + 0.07 * p * k), ry: T * 1.7, rz: T * 0.9, tint: '#ff5a14', tk: 0.5 * p * k }); fx(FLAME, s.x, s.y - s.r * 0.9, 34, 4.5 + 2 * k, 2 * Math.sin(T * 9), -14 - 10 * k, 0, 1, 0.25);
    } else if (h > 0 && (s.fkBall || s.fkTrap || s.fkRain || s.fkBolt)) comet(s.x, s.y, 4, Math.max(5, s.r), s.vx, s.vy, 0.04, 0, T, s.r % 5, 1);
    else if (h > 0 && s.kind === 'beam' && s.fkBeam) torrent(s, T);
  }
  if (h < 0) for (const w of auraWaves) if (w.color === '#ff6a1a' && w.t >= 0 && Math.abs(w.max - FK_BOMB.blastR * 1.1) < 0.5) {   // (the bomb going up: a dome of fire bursting out of it)
    const k = w.t / w.dur, r = w.max * (0.25 + 0.65 * easeOut(k)); gl_(w.x, w.y, 0, r * 2, '#ff7a1a', 1 - k); fx(BALL, w.x, w.y, -r * 0.5, r, 0, -r * 0.3 * k, 0, 3, 0.4 - 0.5 * k, 1, smo(0.25, 1, k) * 0.95, 0, 0.6);
    tongues(20, i => { const v = 1 - 2 * (i + 0.5) / 20, c = Math.sqrt(1 - v * v), t = i * 2.4; fx(FLAME, w.x + Math.cos(t) * c * r * 0.8, w.y + v * r * 0.8, Math.sin(t) * c * r * 0.5, r * 0.13, Math.cos(t) * c * r * 0.6, v * r * 0.6, 0, i, 0.15 - 0.3 * k, 1, k * 0.9); }); }
}
// PROMINENCE BURN: a raging torrent of fire, fanning out the further it goes, flames tearing off it the whole way
function torrent(s, T) {
  const k = clamp(s.life / s.max, 0, 1), fade = k < 0.12 ? k / 0.12 : 1, L = s.len, w = s.w * 0.5 * fade; if (L < 2 || w < 1) return;
  const dirs = s.vdir ? [0, s.vdir] : [s.dir, 0], [a, b] = dirs, gone = 1 - fade, laps = stageDef.chamber && !s.vdir && (s.x + a * L < CHAMBER.l || s.x + a * L > CHAMBER.r) ? [0, -a * (CHAMBER.r - CHAMBER.l)] : [0], vb = viewBounds();
  for (const lx of laps) { const X = s.x + lx, Y = s.y;
    fx(TUBE, X, Y, -6, w * 1.05, a * L, b * L, 0, 1.7, 0.10, 1, gone * 0.6, 0, 0.7, 1.45, 650); for (let i = 0; i < 9; i++) { const u = L * i / 8; gl_(X + a * u, Y + b * u, 0, w * (2.2 + i * 0.2), '#ff5a14', 0.6 * fade); }
    const gap = 26, n = Math.ceil(L / gap), sp = n * gap; for (let i = 0; i < n; i++) for (let q = 0; q < 2; q++) { const sd = i * 7.13 + q * 31.7, u = (i * gap + T * (1500 + 600 * hash(sd))) % sp, g = 0.7 + 0.75 * Math.min(1, u / 650), th = u * 0.013 - T * 13 + q * Math.PI + (hash(sd + 1) - 0.5) * 1.6, C = Math.cos(th), Z = Math.sin(th), R = w * g * 0.92, l = w * (1.5 + 1.5 * hash(sd + 2)); if (u > L) continue; const px = X + a * u, py = Y + b * u; if (px < vb.l - 200 || px > vb.r + 200 || py < vb.t - 200 || py > vb.b + 200) continue;
      fx(FLAME, px + (b ? C * R : 0), py + (b ? 0 : C * R), Z * R, w * (0.2 + 0.12 * hash(sd + 3)), a * l + (b ? C * w * 0.7 : 0), b * l + (b ? 0 : C * w * 0.7), Z * w * 0.4, sd % 9, (Z > 0 ? 0.08 : -0.2) + 0.1 * (hash(sd) - 0.5), 1, Math.max(gone, 0.12)); }
    const hx = X + a * L, hy = Y + b * L; for (let i = 0; i < 5; i++) { const t = T * 9 + i * 1.26; fx(BALL, hx + (b ? Math.cos(t) * w * 0.8 : a * w * 0.2), hy + (b ? b * w * 0.2 : Math.cos(t) * w * 0.8), Math.sin(t) * w * 0.6, w * (0.72 + 0.2 * Math.sin(T * 17 + i * 2)), 0, 0, 0, i, 0.05, 1, gone, 0, 0.6); }
    gl_(X, Y, 20, w * 2.6, '#ffe9a0', 0.9 * fade); fx(BALL, X, Y, 14, w * 0.85 * (0.95 + 0.08 * Math.sin(T * 40)), a * w * 0.8, b * w * 0.8, 0, 5, 0.42, 1, gone, 0, 0.35);
  }
}
function wraps(h, T) {                                                                              // what's burning ON people
  for (const f of fighters) {
    if (f.respawnTimer > 0 || f.hbPinned) continue; const a = f.action, m = a && a.type === 'attack' && a.move;
    if (f.amaBurn && !f.out && !f.dead) blackBurn(f, h, T);
    if (m && f.look && f.look.flameKing) {
      const J = fkJoints(f), sc = f.look.scale || 1;
      if (a.fx === 'fly' && a.vx !== undefined && Math.hypot(f.vx, f.vy) > 200) {                  // FLAME DASH: he's the head of a comet
        const v = Math.hypot(a.vx, a.vy), x = a.vx / v, y = a.vy / v, cx = f.x, cy = fkMid(f), al = Math.min(1, a.t / 0.05); if (h < 0) { jet(cx - x * 6, cy - y * 6, -16, [-x, -y, 0], 230 * al, 62 * sc, 0.55, 0, T); gl_(cx, cy, 0, 110, '#ff7a1a', 0.7); }
        for (let i = 0; i < 20; i++) { const t = i / 20 * PI2 + T * 11, C = Math.cos(t), Z = Math.sin(t); if (Z * h < 0 || (h > 0 && Math.abs(C) < 0.5)) continue; const R = 34 * sc, l = 80 + 40 * hash(i * 3 + F_(T * 12)); fx(FLAME, cx + x * 34 - y * C * R * 0.75, cy + y * 34 + x * C * R * 0.75, Z * R, 5.5 * sc, -x * l - y * C * 16, -y * l + x * C * 16, 0, i * 2, 0.1, h > 0 ? 0.85 : 1, 0.15); }
      } else if (J && m.fkKick && (a.fx === 'go' || a.fx === 'wind')) {                            // FALCON KICK: his foot's the fireball
        const b = a.boost || 0, go = a.fx === 'go', R = (go ? 17 : 7) * (1 + 0.5 * b) * sc, F = J.fA; if (h > 0) comet(F.x + f.face * 4, F.y, 14, R, go ? f.vx : 0, go ? f.vy : 0, 0.1 + 0.15 * b, 0, T, 2, go ? 2.2 + b : 1);
        else if (go) { const v = Math.hypot(f.vx, f.vy) || 1; jet(F.x, F.y, -8, [-f.vx / v, -f.vy / v, 0], 170 + 90 * b, 42 * (1 + 0.4 * b) * sc, 0.5, 0, T); }
      } else if (J && m.fkDunk && (a.fx === 'rise' || a.fx === 'dunk') && h > 0) { const F = J.hA; comet(F.x, F.y, 14, 9.5 * sc, f.vx, f.vy, 0.12, 0, T, 4, 1.8); }                        // POWER DUNK: his fist
      if (J && m.fkSpin && a.phase !== 'end') [J.hA, J.hB].forEach((p, i) => { const t = time * 0 + Math.atan2(p.y - (f.y - 58 * sc), p.x - f.x), z = (i ? -1 : 1) * 16; if (z * h > 0) comet(p.x, p.y, z, 11 * sc, -Math.sin(t) * 300, Math.cos(t) * 300, 0.16, 0, T, i * 3, 1.5); });   // FIREBALL SPIN: one in each hand
    }
    if (h > 0 && f.look && f.look.flameKing) { const c = m && m.fkBall && a.fx === 'charge' ? a.c : f.fkStore || 0; if (c > 0) comet(f.x + f.face * 38, f.y - 62, 16, 5 + 12 * c, 0, 0, 0.05 + 0.18 * c, 0, T, 1, 0.8); }   // the fireball growing in his hand (or stored there)
    if (h > 0 && f.fkStk && f.fkStk.length) { fx(FLAME, f.x + 24, f.y - hurtH(f) + 17, 30, 5.5, 0, -17, 0, f.slot || 0, 0.1); }   // (the little flame by the head of anyone he's burning)
  }
}

// ================ AMATERASU: the black flame ================
function blackShot(s, T) {                                                                         // the shot: a knot of it, tearing along with its flames streaming out behind
  const d = Math.sign(s.vx) || 1, r = s.r; gl_(s.x - d * r, s.y, 0, r * 3.2, '#5a1a86', 0.7);
  s.trail.forEach((t, i) => { if (i % 2) return; const k = i / s.trail.length; for (let q = -1; q < 2; q++) { const j = hash(i * 3.1 + q); fx(LASH, t.x + q * r * 0.3, t.y + r * (0.7 - 0.5 * j), q * 14, r * (0.13 + 0.12 * k), -d * r * 0.7 * k + Math.sin(T * 6 + i + q) * r * 0.2, -r * (1 + 1.5 * k) * (0.6 + 0.6 * j), 0, i * 1.7 + q * 2.3, q ? 0.05 : 0.34, 1, (1 - k) * 0.75, 2); } });   // (it stays burning in the air where it's been)
  fx(BALL, s.x, s.y, 0, r * 0.62, -d * r * 1.1, 0, 0, 3, -0.2, 1, 0, 2, 0.7);
  for (let i = 0; i < 26; i++) { const t = i * 2.4 + T * 7, u = Math.sqrt(hash(i * 5.3)), C = Math.cos(t) * u, Z = Math.sin(t) * u, l = r * (1.7 + 1.7 * hash(i * 3.7)) * (0.8 + 0.2 * Math.sin(T * 17 + i * 2)); fx(LASH, s.x + d * r * (0.75 - 0.9 * u), s.y + C * r * 0.85, Z * r * 0.85, r * (0.27 + 0.14 * hash(i)), -d * l, C * r * 0.5 - r * 0.25, Z * r * 0.3, i * 2.1, i % 3 ? 0.04 : 0.34, 1, 0.08, 2, 0, 0, 0, 0.12); }
}
// ON SOMEONE: it's got them, and it won't go out. A blaze standing right up off them - tall behind, curling round in front, bits of it tearing away upward the whole time
const caught = new WeakMap();                                                                      // (when each burn was first drawn: it FLARES as it catches)
function blackBurn(f, h, T) {
  const B = f.amaBurn; let t0 = caught.get(B); if (t0 === undefined || T < t0) caught.set(B, t0 = T); const age = T - t0, flare = Math.exp(-age * 5), k0 = Math.min(1, 0.35 + age * 5), g = figureOf(f), sc = (g.look && g.look.scale) || 1, H_ = 92 * sc, sl = (f.slot || 0) * 3.7;
  const wx = clamp(-(f.vx || 0) * 0.055, -55, 55), wy = clamp(-(f.vy || 0) * 0.04, -30, 45), cy = f.y - H_ * 0.5;   // (the way they're moving: it blows back off them)
  if (h < 0) { gl_(f.x, cy - 14, 0, (105 + 90 * flare) * sc, '#6a1fa8', 0.6 + 0.3 * flare); gl_(f.x, f.y - 6, 0, 60 * sc, '#8a3cff', 0.3); }
  // the blaze: every tongue's born low on them, climbs, stretches and tears off - then another
  const N = h < 0 ? 38 : 15; tongues(N, i => { const out = h < 0 && i % 5 < 2;                      // (out: the hotter, violet fire standing up behind the black)
    const sd = i * 5.9 + sl + (h > 0 ? 40 : 0), sp = 0.75 + 0.6 * hash(sd), p = hash(sd + 1) + T * sp, life = p % 1, turn = F_(p), a = hash(sd + 2 + turn * 1.3), b = hash(sd + 3 + turn * 2.1), grow = Math.sin(Math.min(1, life * 1.35) * Math.PI * 0.5) * (1 - 0.35 * smo(0.7, 1, life));
    const X = (a * 2 - 1), mid = 1 - X * X, y = f.y - H_ * (h < 0 ? 0.62 : 0.42) * b - life * H_ * 0.34, tall = H_ * (h < 0 ? 0.42 + 0.62 * mid : 0.26 + 0.24 * mid) * (0.65 + 0.6 * hash(sd + 4 + turn)) * grow * k0 * (1 + 0.9 * flare) * (out ? 1.3 : 1);
    if (h > 0 && Math.abs(X) < 0.4 && b > 0.5) return;                                              // (not over their face)
    fx(LASH, f.x + X * (out ? 35 : 28) * sc, y + 5, h * (out ? 34 : 8 + 13 * mid), (out ? 11 : h < 0 ? 8.5 : 6) * sc * (0.65 + 0.65 * a) * (0.55 + 0.45 * grow), X * tall * (out ? 0.16 : -0.04) + wx * (0.6 + a), -tall + wy, 0, sd, out ? 0.36 + 0.16 * a : 0.13 * b - 0.04, h > 0 ? 0.92 : 1, life > 0.6 ? (life - 0.6) * 1.7 : 0, 2, 0, 0, 0, 0.06); });
  // licking round their feet, if they're on the ground
  if (f.ground) tongues(h < 0 ? 13 : 12, (i, u) => { const th = Math.PI * u, X = Math.cos(th), Z = Math.sin(th) * h, l = (18 + 30 * hash(i * 3.3 + sl)) * sc * (0.75 + 0.35 * Math.sin(T * (7 + 4 * hash(i)) + i * 2.6)) * k0 * (1 + flare); fx(LASH, f.x + X * 33 * sc, f.y + 3, Z * 22, 3.9 * sc, X * 5 + wx * 0.2, -l, 0, i * 3.1 + sl, i % 2 ? 0.3 : 0.05, 1, 0, 2); });
  // scraps of it, torn loose and going up
  tongues(h < 0 ? 12 : 7, i => { const sd = i * 7.7 + sl + h, p = hash(sd) + T * (0.55 + 0.5 * hash(sd + 1)), u = p % 1, n = F_(p), X = (hash(sd + n * 1.9) - 0.5) * 62 * sc, r = (2.2 + 2.6 * hash(sd + 3)) * sc * (1 - 0.5 * u); fx(LICK, f.x + X + Math.sin(T * 4 + i * 2) * 9 * u + wx * u * 1.6, f.y - H_ * 0.55 - u * H_ * 1.35, h * 14, r, Math.sin(T * 5 + i) * 4 + wx * 0.12, -r * 3.6, 0, sd, 0.12, 1, u * 0.75, 2); });
  // IT CATCHES: a burst of it off them, every way
  if (h < 0 && flare > 0.08) tongues(22, i => { const th = i / 22 * PI2 + 0.3 * hash(i), l = (45 + 60 * hash(i * 2.9)) * sc * (0.5 + 0.7 * Math.min(1, age * 9)), q = 8 + 46 * easeOut(Math.min(1, age * 3)); fx(LASH, f.x + Math.cos(th) * q * sc, cy + Math.sin(th) * q * sc, -20, 17 * sc * (0.5 + 0.5 * flare), Math.cos(th) * l, Math.sin(th) * l - 26, 0, i * 2.7, i % 2 ? 0.4 : 0.05, 1, 1 - Math.min(1, flare * 1.25), 2, 0, 0, 0, 0.2); });
}

// ================ FALLING SUN, on the stage ================
const blueness = T => easeInOut(clamp((T - FSUN.t.blue + 0.08) / 0.16, 0, 1));
function sunAct(f, h, now) {                                                                       // his aura, the dash, straight up - and, later, the dive
  const a = f.action, T = a.songT, t = FSUN.t, sc = f.look.scale || 1;
  if (T < t.stage) {
    const r = fsR(T), heat = [0.1, 0.5, 0.8][Math.max(0, fsStage(T))], cy = f.y - 50 * sc; if (T < t.lit) return;
    if (h < 0 && a.ph === 'charge' && T >= t.dash) { const g = (a.dir || 0) + Math.PI; jet(f.x, cy, -24, [Math.cos(g), Math.sin(g), 0], 420, 80, heat, 0, now, { n: 18 }); }
    if (h < 0 && T >= t.up) { const k = clamp((T - t.up) / 0.4, 0, 1); jet(f.x, f.y - 4, -12, [0, 1, 0], 120 + 620 * k, 46 + 50 * k, 0.85, 0, now, { n: 18 }); }
    corona(h, f.x, cy, h < 0 ? -20 : 0, r, heat, 0, T < t.dash ? 0.8 : 0.2, now); return;
  }
  const bl = blueness(T); if (T < t.chase) return;
  const len = a.chase ? 1500 : 900, w = a.chase ? 84 : 130; if (h < 0) { jet(f.x, f.y, -18, [0, -1, 0], len, w, 0.85, bl, now, { n: 24 }); for (const q of [-1, 1]) jet(f.x + q * 20, f.y, -30, [q * 0.12, -1, 0], len * 0.6, w * 0.5, 0.6, bl, now + q, { n: 8 }); }
  corona(h, f.x, f.y + 55, h < 0 ? -24 : 0, 118, 0.8, bl, 1.5, now, { n: 1.1 });
  if (h > 0) for (let i = 0; i < 3; i++) fx(SHELL, f.x, f.y + 134 + i * 7, 0, 74 + 24 * i, 0, -(150 + 70 * i), 0, i, 0.75 - 0.2 * i, 0.42 - 0.1 * i, 0, bl, 1.5);                            // (the air piled up in front of them)
  if (T >= t.hit) { const v = a.victim, top = viewBounds().t - 200, y = (v ? v.y : f.y) + 30; if (h < 0) fx(TUBE, f.x, y, -10, 46, 0, top - y, 0, 1, 0.45, 1, 0, bl, 1, 1, 100); else gl_(f.x, y, 0, 260, '#9fe2ff', 0.9); }
}
function sunBoom(B, h) {                                                                            // THE SLAM: a dome of blue fire, its pillar into the sky, a ring of flame standing round it
  const e = time - B.at; if (e < 0 || e > FSUN.boom) return; const u = e / FSUN.boom, g = easeOut(clamp(e / 0.2, 0, 1)), al = Math.min(1, (1 - u) * 1.8), R = 420 * g, now = e + 3, top = viewBounds().t - 200, gone = smo(0.42, 1, u);
  if (h < 0) {
    gl_(B.x, B.y - 60, 0, R * 1.8, '#1a4cf0', al); gl_(B.x, B.y - 60, 0, R, '#9fe2ff', al * (1 - u)); const pw = lerp(150, 26, easeOut(u)); fx(TUBE, B.x, B.y, -70, pw * 0.8, 0, top - B.y, 0, 2, 0.36 - 0.3 * u, 1, gone * 0.9, 1, 1.25, 0.9, 260); fx(SHELL, B.x, B.y - R, -40, R, 0, R, 0, 1, 0.42, al * 0.8, 0, 1, 1.1, 2);
    fx(BALL, B.x, B.y + 10, -130, R * 0.42, 0, -70, 0, 4, 0.5 - 0.5 * u, 1, smo(0.3, 0.95, u), 1, 0.4);
    for (let l = 0; l < 3; l++) tongues(24, (i, k0) => { const k = k0 * 2 - 1, r3 = hash(i * 4.1 + l * 7), life = (r3 + e * (1.1 + 0.8 * hash(i + l))) % 1, H_ = (90 + 270 * (1 - k * k)) * (0.35 + 0.8 * r3) * (0.45 + 0.7 * Math.sin(life * Math.PI)) * (1 - u * 0.65) * g; fx(FLAME, B.x + k * R * 0.86 + 20 * (r3 - 0.5), B.y + 6, -150 + 45 * l, 15 + 13 * hash(i * 2.3 + l), k * H_ * 0.18 + 20 * Math.sin(e * 6 + i), -H_, 0, i * 2.7 + l * 5, 0.22 * (1 - Math.abs(k)) - 0.2 * u + 0.04 * l, 1, gone, 1, 0, 0, 0, 0.05); });   // (blue fire boiling up inside it, highest in the middle)
  } else { fx(SHELL, B.x, B.y - R * 1.02, 0, R * 1.02, 0, R * 1.02, 0, 1, 0.75, al * 0.9, 0, 1, 2.6, 2); gl_(B.x, B.y - 50, 0, R * 0.7, '#dcf6ff', 0.75 * al * (1 - u)); }
  for (let l = 0; l < 2; l++) tongues(34, (i, k0, N) => { const th = Math.PI * (i + 0.5) / N, c = Math.cos(th), z = Math.sin(th) * h * (l ? 0.36 : 0.44), r3 = hash(i * 5.7 + B.seed + l * 13), lk = 0.65 + 0.35 * Math.sin(e * (7 + 5 * r3) + i * 2.1), H_ = (h < 0 ? 1 : 0.5) * (46 + 150 * (1 - c * c * 0.75)) * (1 - u * 0.7) * (0.45 + 0.8 * r3) * lk * g;
    fx(FLAME, B.x + c * R * (l ? 0.82 : 1), B.y + 5, z * R, (13 + 13 * hash(i * 2.3 + l)) * (h < 0 ? 1.1 : 0.8), c * H_ * 0.3, -H_, 0, i * 2.7 + l * 5, 0.06 - 0.2 * u + (l ? 0.1 : 0), h > 0 ? 0.92 : 1, gone, 1); });
}
const ember = (x, y, z, s, sd, col = '#141a3a') => put(IK3.rock(sd % 4, col), [x, y, z], { s, rx: sd + time * 5, rz: time * 4 + sd });
function fightFire(h) {                                                                             // h: -1 everything behind the fighters, 1 everything in front
  const T = time; let boom = null; bare(() => {
    const vb = viewBounds();
    bits(h); shots(h, T); wraps(h, T); for (const f of fighters) { const a = f.action; if (a && a.type === 'fallSun' && !a.freeze && f.respawnTimer <= 0) sunAct(f, h, a.songT); }
    if (IK3.jobs.length && h > 0) IK3.show({ dk: '#7a4038', w: 1.6 }); flush(T, stageDef.chamber ? { l: CHAMBER.l, r: CHAMBER.r } : {});
    for (const f of fighters) { const B = f.fsBoom, e = B ? time - B.at : -1; if (!B || e < 0 || e > FSUN.boom) continue; boom = B; sunBoom(B, h);
      if (h > 0) { const n = 22; for (let i = 0; i < n; i++) { const g = hash(i * 2.2) * PI2, s = 260 + 520 * hash(i * 3.9), y = -30 - (620 + 700 * hash(i * 5.3)) * e + 900 * e * e; if (y < 0) ember(B.x + Math.cos(g) * s * e * 1.3, B.y + y, Math.sin(g) * (60 + 90 * e), 0.16 + 0.24 * hash(i * 7), i, i % 3 ? '#1a2148' : '#3a9cff'); } }
      const jobs = IK3.jobs; IK3.jobs = []; flush(e + 3, { floor: B.y + 6 }); IK3.jobs = jobs; IK3.show({ dk: '#4a6ad8', w: 1.8 }); }
  });
  if (boom && h > 0) { const e = time - boom.at; for (let i = 0; i < 3; i++) { const q = (e - i * 0.08) / 0.5; if (q > 0 && q < 1) FX3.ring3(boom.x, boom.y + 2, 1300 * easeOut(q), 1300 * easeOut(q) * 0.16, 0, 34 * (1 - q) + 2, i % 2 ? '#3a9cff' : '#dcf6ff', 1 - q); } }
}
function lights() {                                                                                 // and it lights the floor under it
  const T = time; for (const s of projectiles) { if (s.kind === 'amaShot') FX3.light(s.x, s.y, s.r * 1.6, '#6a24a0', 0.8); else if (s.fkBeam) { const n = 5; for (let i = 0; i < n; i++) FX3.light(s.x + (s.vdir ? 0 : s.dir * s.len * i / n), s.y, 80, '#ff6a1a'); } else if (isMine(s)) FX3.light(s.x, Math.min(s.y, (s.floorY ?? 1e9) - 4), s.kind === 'fkBurn' ? (s.R || FK_BOLT.R) * 0.8 : s.kind === 'fkArc' ? s.r * 0.7 : Math.max(20, s.r * 1.6), '#ff6a1a'); }
  for (const f of fighters) { if (f.respawnTimer > 0 || f.hbPinned) continue; if (f.look && f.look.flameKing) FX3.light(f.x, f.y - 8, 44, '#ff8a1a', 0.45); const a = f.action; if (a && a.type === 'fallSun' && !a.freeze) FX3.light(f.x, f.y - 20, fsR(a.songT) + 60, a.songT > FSUN.t.blue ? '#3a9cff' : '#ff8a1a'); }
}
// THE BURNING SKY and THE DIVE: the flat one's colours, with real clouds tearing up past them
function sunSky(f) {
  const a = f.action, T = a.songT, t = FSUN.t; if (T < t.stage) {
    const r = fsR(T), sc = f.look.scale || 1; if (r > 5) { ctx.save(); ctx.globalAlpha = 0.4 + 0.15 * Math.sin(T * 14); ctx.strokeStyle = '#ffb02e'; ctx.lineWidth = 3; ctx.setLineDash([14, 10]); ctx.lineDashOffset = -T * 60; ctx.beginPath(); ctx.arc(f.x, f.y - 50 * sc, r, 0, PI2); ctx.stroke(); ctx.restore(); } return;   // (the edge of what burns)
  }
  const k = clamp((T - t.stage) / (t.slam - t.stage), 0, 1), vb = viewBounds(), bl = blueness(T), vw = vb.r - vb.l, vh = vb.b - vb.t, rgb = (o, b, al) => `rgba(${o.map((q, n) => Math.round(lerp(q, b[n], bl))).join(',')},${al})`, wrap = (v, s) => ((v % s) + s) % s;
  ctx.save(); const g = ctx.createLinearGradient(0, vb.t, 0, vb.b); g.addColorStop(0, rgb([255, 120, 20], [20, 90, 255], 0.25 + 0.45 * k)); g.addColorStop(1, rgb([120, 10, 0], [6, 14, 90], 0.1 + 0.3 * k)); ctx.fillStyle = g; ctx.fillRect(vb.l - 50, vb.t - 50, vw + 100, vh + 100);
  if (a.chase) {
    const d = T - t.chase, go = 2600 * d + 1900 * d * d, hurry = clamp(d / (t.ground - t.chase), 0, 1), sk = ctx.createLinearGradient(0, vb.t, 0, vb.b); sk.addColorStop(0, rgb([255, 190, 90], [120, 215, 255], 1)); sk.addColorStop(0.35, rgb([214, 70, 18], [24, 92, 255], 1)); sk.addColorStop(1, rgb([70, 8, 10], [5, 10, 78], 1)); ctx.fillStyle = sk; ctx.fillRect(vb.l - 60, vb.t - 60, vw + 120, vh + 120); ctx.restore();
    bare(() => { const col = bl > 0.5 ? ['#a8dcff', '#3f86ff', '#1a3cc0'] : ['#ffd09a', '#f0823a', '#a83418'];
      for (let l = 2; l >= 0; l--) { for (let i = 0; i < 9; i++) { const z = -220 - 420 * l - 60 * hash(i), q = (D_ - z) / D_, span = (vh * q + 1700), y = vb.t * 1 - 800 + wrap(hash(i * 3.3 + l * 17) * span - go * (1.2 - 0.25 * l), span), x = cam.x + (hash(i * 5.9 + l * 31) - 0.5) * vw * q * 1.5; if (l === 0 && Math.abs(x - a.ix) < 150) continue; put(IK3.cloud(i % 5, col[l]), [x, y, z], { s: 1.1 + 0.9 * hash(i + l), sx: 0.7, sy: 2.2 + 2.2 * hurry, line: 0 }); } IK3.show({ dk: bl > 0.5 ? '#5a7cff' : '#c0503a' }); }
      for (const [at] of FSUN.dive) for (let w = 0; w < 2; w++) { const e = (T - at - w * 0.07) / 0.32; if (e < 0 || e > 1) continue; const p = [a.ix, f.y + 70 - vh * 1.0 * e * e, 0]; IK3.ring(p, 40 + 430 * easeOut(e), 26 * (1 - e) + 3, bl > 0.5 ? '#e0f6ff' : '#fff0c8', (1 - e) * 0.95); }   // (a SONIC BOOM on every cut, left behind above them in a blink)
    });
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < Math.round(60 + 70 * hurry); i++) { const L = (0.25 + 0.9 * hash(i * 1.7)) * vh * (0.45 + 0.9 * hurry), span = vh + L * 2, y = vb.t - L + wrap(hash(i * 9.1) * span - go * (1.5 + 1.6 * hash(i)), span), q = hash(i * 6.3), near = Math.abs(q - 0.5) * 2, w = (1 + 4.5 * hash(i * 2) * near) * vw / 900, x = vb.l + q * vw, col = rgb([255, 215, 140], [165, 225, 255], (0.1 + 0.4 * hash(i * 3)) * (0.35 + 0.65 * near)); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y + L * 0.8); ctx.lineTo(x + w / 2, y + L); ctx.lineTo(x, y + L * 0.8); ctx.fill(); } ctx.restore();
  } else {
    ctx.globalCompositeOperation = 'lighter'; const pw = 60 + 120 * k, b = ctx.createLinearGradient(a.ix - pw, 0, a.ix + pw, 0); b.addColorStop(0, rgb([255, 150, 40], [40, 120, 255], 0)); b.addColorStop(0.5, rgb([255, 230, 160], [170, 225, 255], 0.2 + 0.5 * k)); b.addColorStop(1, rgb([255, 150, 40], [40, 120, 255], 0)); ctx.fillStyle = b; ctx.fillRect(a.ix - pw, vb.t - 50, pw * 2, a.gy - vb.t + 50); ctx.restore();
    bare(() => { const r = 70 + 120 * k, y = vb.t + 30; corona(-1, a.ix, y, -60, r * 1.5, 0.9, bl, 0.1, T); flush(T); });                                                                    // (a second sun, up at the top of the sky)
    ctx.save();
  }
  if (a.chase) ctx.save(); ctx.globalAlpha = 1; for (let i = 0; i < 3; i++) FX3.ring3(a.ix, a.gy, lerp(300, 110, k) * (1 - i * 0.24), lerp(300, 110, k) * (1 - i * 0.24) * 0.22, 0, 7 - i * 1.5 + 4 * k, i % 2 ? '#ffffff' : bl > 0.5 ? '#9fe2ff' : '#ffe066', 0.55 + 0.4 * Math.sin(T * 24 + i)); ctx.restore();   // (where they'll land)
  if (a.chase && a.victim) { const col = bl > 0.5 ? '#5cc0ff' : '#ffb63a', gap = 26 + 34 * k; for (let i = 6; i >= 1; i--) { const fa = figureOf(f), va = figureOf(a.victim); drawFigure({ ...va, y: va.y - i * gap }, { tint: col, alpha: 0.34 * (1 - i / 7) }); drawFigure({ ...fa, y: fa.y - i * gap }, { tint: col, alpha: 0.34 * (1 - i / 7) }); } }
}
const back0 = drawFallingSunBack; drawFallingSunBack = function () {
  front = false; if (!can()) return back0(); FK3.on = false; const g0 = ctx.globalAlpha;
  try { lights(); for (const f of fighters) { const a = f.action; if (a && a.type === 'fallSun' && !a.freeze && f.respawnTimer <= 0) sunSky(f); } fightFire(-1); FK3.on = true; } catch (e) { fail(e); wipe(); ctx.globalAlpha = g0; back0(); }
};
const fire0 = drawFkFire; drawFkFire = function () { if (!FK3.on || !can()) return fire0(); try { fightFire(1); front = true; } catch (e) { fail(e); wipe(); fire0(); } };
const sun0 = drawFallingSun; drawFallingSun = function () { if (!front) sun0(); };
const burns0 = drawAmaBurns; drawAmaBurns = function () { if (!FK3.on || !can()) burns0(); };
const aur0 = drawFkAuras; drawFkAuras = function () { if (!front) return aur0(); for (const f of fighters) { const a = f.action; if (!(f.respawnTimer > 0) && !f.hbPinned && a && a.type === 'attack' && a.move && a.move.fkReflect && a.fx === 'on') FX3.shell(f.x, fkMid(f), FK.refl.r, '#ff7a1a', { spin: time * 5 }); } };
const stk0 = drawFkStacks; drawFkStacks = function () { if (!front) return stk0(); for (const f of fighters) { if (!f.fkStk || !f.fkStk.length || f.respawnTimer > 0) continue; ctx.save(); ctx.font = `15px ${MARKER_FONT}`; ctx.textAlign = 'left'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(60,8,0,0.8)'; ctx.fillStyle = '#ffa040'; const s = 'x' + f.fkStk.length, x = f.x + 31, y = f.y - hurtH(f) + 16; ctx.strokeText(s, x, y); ctx.fillText(s, x, y); ctx.restore(); } };
const beam0 = drawBeam; drawBeam = function (s) { if (!(s.fkBeam && front)) beam0(s); };
const shots0 = drawProjectiles; drawProjectiles = function () {                                    // (his are already drawn: everyone else's, the way they always were)
  if (!front || !projectiles.some(isMine)) return shots0(); const all = projectiles.slice(), set = l => { projectiles.length = 0; for (const s of l) projectiles.push(s); };
  try { set(all.filter(s => !isMine(s))); shots0(); } finally { set(all); }
};
const ironM = () => IK3.mesh('fkIron', K => { ball(K, [0, 0, 0], [12.4, 12.4, 12.4], '#3a2620', { C: 18, R: 12 }); for (let i = 0; i < 7; i++) { let a = i * 0.9, b = 0.5 + hash(i * 3.7) * 2; const P = []; for (let j = 0; j < 5; j++) { P.push([Math.sin(b) * Math.cos(a) * 12.7, -Math.cos(b) * 12.7, Math.sin(b) * Math.sin(a) * 12.7]); a += (hash(i * 5 + j) - 0.3) * 0.6; b = clamp(b + (hash(i * 9 + j) - 0.5) * 0.7, 0.2, 2.9); } tube(K, P, u => 1.5 * (1 - u) + 0.4, i % 2 ? '#ffd23f' : '#ff7a1a', { C: 5, R: 9, line: 1, mode: 1, ol: 0 }); } tube(K, [[0, -11, 0], [0, -15, 0]], () => 3.4, '#5a4038', { C: 8, R: 3, line: 1 }); });
Object.assign(FK3, { fx, flush, wipe, corona, jet, comet, tongues, gl_, ok, can, fail, bare, fightCam, blueness, parts: [ironM], KIND: { LICK, FLAME, BALL, TUBE, JET, SHELL, LASH } });
}
