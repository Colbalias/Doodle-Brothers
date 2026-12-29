'use strict';
// ---------------- 3D FIGHTERS: THE REST OF THE ROSTER (a TEST - SANDBOX only) ----------------
// Colby and Lance are in 43-colby-3d.js. Everyone else is built here, on the same body: round-ended tubes for the limbs, plus smooth
// coloured meshes (hair, helmets, armour), cloth worked out fresh every frame, and the game's own weapon drawings given a thickness.
// Drawing only: poses, hitboxes and the fight never see any of it.
const R3 = { F: 15, V: new Float32Array(15 * 14000), I: new Uint16Array(66000), nv: 0, ni: 0, made: new Map(), spr: new Map(), gl: null };
{
// ---- small vector helpers ----
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const smo = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, bez = (P, u) => { const v = 1 - u, a = v * v * v, b = 3 * v * v * u, c = 3 * v * u * u, d = u * u * u; return [0, 1, 2].map(j => a * P[0][j] + b * P[1][j] + c * P[2][j] + d * P[3][j]); };
const PI2 = Math.PI * 2;

// ---- THE GRAPHICS CARD SIDE: coloured meshes, and weapon pictures with a thickness ----
// how a surface is painted (the third number of its u v): 0 plain, 1 glowing, 2 hair, 3 metal, 4 plates (dark seams at whole numbers of u and v),
// 5 a lock of flame hair, 6 cloth with a burning hem, 7 pleated cloth with flames up from the hem
R3.init = (gl, sh) => {
  const link = (a, b, nm, un) => { const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, a)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, b)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(nm + ': ' + gl.getProgramInfoLog(pr)); const u = {}; for (const k of un) u[k] = gl.getUniformLocation(pr, k); return { pr, u }; };
  R3.mx = link(`#version 300 es
    layout(location=0) in vec3 p0; layout(location=1) in vec3 n; layout(location=2) in vec3 e; layout(location=3) in vec3 c; layout(location=4) in vec3 uv;
    uniform vec4 box; uniform float ol, hipY, tm; uniform mat3 R; uniform vec3 T; uniform vec4 bend; out vec3 vN; out vec3 vC; out vec3 vU; out float vZ;
    void main() {
      vec3 q = R * p0, p = q + T; if (bend.w > 0.) { float d = length(p0), k = smoothstep(13., 70., d); p += (bend.xyz + vec3(0., 0.7 * sin(tm * 5. + d * 0.2 + p0.z), 0.)) * k * bend.w; }
      float s = 1. + p.z / ${D3.PERSP}.; p = vec3(p.x * s, (p.y + hipY) * s + p.z * ${D3.TILT}, p.z) + R * e * ol; if (ol > 0.) p.z -= ol * 2. + 1.;
      vN = R * n; vC = c; vU = uv; vZ = p.z; gl_Position = vec4((p.x - box.x) / box.z, -(p.y - box.y) / box.w, -p.z / 400., 1.);
    }`, `#version 300 es
    precision highp float; in vec3 vN; in vec3 vC; in vec3 vU; in float vZ; uniform vec4 flatC, nk; uniform vec3 c2, c3; uniform highp float tm; out vec4 o;
    vec3 inked(vec3 c, vec3 n) { return nk.w > 0. ? mix(c, c * 0.09 + vec3(0.012, 0.010, 0.022), nk.w * (1. - smoothstep(0.10, 0.14, dot(n, nk.xyz)))) : c; }
    vec3 ink3(vec3 c, vec3 n) { float v = dot(n, nk.xyz) + (dot(c, vec3(0.3, 0.59, 0.11)) - 0.45) * 0.5; return v > 0.86 ? vec3(1.) : v > 0.42 ? flatC.rgb : vec3(0.02, 0.016, 0.03); }   // (an IMPACT FRAME: black, one colour, white - see 82)
    void look();
    void main() { look(); if (flatC.a <= 0. && !(vU.z > 0.5 && vU.z < 1.5)) { vec3 n = normalize(vN); if (n.z < 0.) n = -n; o.rgb = inked(o.rgb, n); } }
    float seam(float x, float w) { return 1. - smoothstep(w * 0.6, w, abs(fract(x + 0.5) - 0.5)); }
    float tongue(float u) { float k = floor(u), f = fract(u); return (0.55 + 0.45 * mod(k, 2.) + 0.12 * sin(tm * 9. + k * 1.7)) * pow(1. - abs(f * 2. - 1.), 0.8); }
    void look() {
      if (flatC.a > 1.5) { vec3 n = normalize(vN); if (n.z < 0.) n = -n; o = vec4(vU.z > 0.5 && vU.z < 1.5 ? (dot(vC, vec3(0.3, 0.59, 0.11)) > 0.35 ? vec3(1.) : flatC.rgb) : ink3(vC, n), 1.); return; }
      if (flatC.a > 0.) { o = vec4(flatC.rgb, 1.); return; }
      vec3 n = normalize(vN); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-0.35, -0.72, 0.6))), far = mix(1., 0.8, clamp((-vZ - 4.) / 26., 0., 1.)), m = vU.z; vec3 c = vC;
      if (m > 0.5 && m < 1.5) { o = vec4(c, 1.); return; }
      if (m > 1.5 && m < 2.5) {
        float lum = dot(c, vec3(0.3, 0.6, 0.1)); vec3 lite = mix(c, vec3(1.), lum < 0.2 ? 0.2 : 0.38), dark = c * vec3(0.72, 0.66, 0.68);
        c = mix(dark, c, smoothstep(-0.12, 0.22, l)); c = mix(c, c * 0.78, 0.8 * seam(vU.x, 0.09) * smoothstep(0.05, 0.3, vU.y));
        c = mix(c, lite, 0.6 * (1. - smoothstep(0.03, 0.075, abs(vU.y - 0.42 - 0.02 * sin(vU.x * 6.283)))) * smoothstep(0.25, 0.6, l)); o = vec4(c * far, 1.); return;
      }
      if (m > 4.5 && m < 5.5) { float z = 0.05 * sin(vU.x * 6.283 * 3.) + 0.02 * sin(vU.x * 31.); c = vU.y > 0.87 + z ? vec3(0.62, 0.086, 0.063) : vU.y > 0.64 + z ? vec3(0.88, 0.188, 0.118) : c * mix(0.88, 1., vU.y * 2.); c = mix(c * 0.78, c, smoothstep(-0.05, 0.12, l)); o = vec4(c * far, 1.); return; }
      if (m > 3.5 && m < 4.5) c = mix(c, c * 0.5, max(seam(vU.x, 0.045), seam(vU.y, 0.07)));
      if (m > 5.5 && m < 6.5) { float t = tongue(vU.x); c = vU.y < t * 0.55 ? c3 : vU.y < t ? c2 : c; }
      if (m > 6.5) { c = mix(c, c * 0.45, seam(vU.x * 0.5, 0.05)); if (vU.y < tongue(vU.x) * 0.9) c = c2; }
      float k = l > 0.12 ? 1. : 0.7; vec3 q = c * k * far;
      if (m > 2.5 && m < 3.5) { q = c * mix(0.6, 1., smoothstep(-0.1, 0.5, l)) * far; q = mix(q, vec3(1.), 0.55 * smoothstep(0.86, 0.92, l)); q = mix(q, c * 1.2, 0.5 * smoothstep(0.1, 0.0, abs(l - 0.05))); }
      else if (l > 0.93) q = mix(q, vec3(1.), 0.2);
      o = vec4(q, 1.);
    }`, 'roster 3D link', ['box', 'ol', 'hipY', 'tm', 'R', 'T', 'bend', 'flatC', 'nk', 'c2', 'c3']);
  R3.sp = link(`#version 300 es
    uniform vec4 box, rc; uniform float ol, hipY, th, N; uniform vec3 O, X, Y, W; out vec2 vU; out float vL;
    void main() { vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1); float L = N > 1. ? float(gl_InstanceID) / (N - 1.) : 0.5; vU = q; vL = W.z > 0. ? L : 1. - L;
      vec3 p = O + X * mix(rc.x, rc.z, q.x) + Y * mix(rc.y, rc.w, q.y) + W * (L - 0.5) * th; float s = 1. + p.z / ${D3.PERSP}.; p = vec3(p.x * s, (p.y + hipY) * s + p.z * ${D3.TILT}, p.z); if (ol > 0.) p.z -= ol * 2. + 1.;
      gl_Position = vec4((p.x - box.x) / box.z, -(p.y - box.y) / box.w, -p.z / 400., 1.); }`, `#version 300 es
    precision highp float; in vec2 vU; in float vL; uniform sampler2D tx; uniform vec4 flatC; uniform vec2 px; uniform float soft; uniform highp float ol, N; out vec4 o;
    void main() { vec4 c = texture(tx, vU);
      if (ol > 0.) { float a = c.a; for (int i = 0; i < 12; i++) { float t = float(i) * 0.5236; a = max(a, texture(tx, vU + vec2(cos(t), sin(t)) * px * ol).a); } if (a < 0.7) discard; o = vec4(flatC.rgb, 1.); return; }
      if (soft > 0.) { if (c.a >= 0.7 || c.a < 0.01) discard; o = c; return; }
      if (c.a < 0.7) discard; if (flatC.a > 1.5) { float v = dot(c.rgb / c.a, vec3(0.3, 0.59, 0.11)); o = vec4(N > 1. && vL < 0.99 ? vec3(0.02) : v > 0.6 ? vec3(1.) : v > 0.28 ? flatC.rgb : vec3(0.02), 1.); return; } if (flatC.a > 0.) { o = vec4(flatC.rgb, 1.); return; } c.rgb /= c.a; if (N > 1. && vL < 0.99) c.rgb *= 0.62; o = vec4(c.rgb, 1.); }`, 'weapon 3D link', ['box', 'rc', 'ol', 'hipY', 'th', 'N', 'O', 'X', 'Y', 'W', 'flatC', 'px', 'soft']);
  R3.spVao = gl.createVertexArray(); R3.dyn = vaoOf(gl, null, null); R3.gl = gl;
};
const vaoOf = (gl, V, I) => {
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, V || R3.V.byteLength, V ? gl.STATIC_DRAW : gl.DYNAMIC_DRAW);
  for (let k = 0; k < 5; k++) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 3, gl.FLOAT, false, R3.F * 4, k * 12); }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I || R3.I.byteLength, I ? gl.STATIC_DRAW : gl.DYNAMIC_DRAW); gl.bindVertexArray(null); return { vao, vb, ib };
};
// one pass over a built figure's meshes and weapons (ol > 0 = the dark outline round them; flat = one plain colour)
R3.pass = (gl, b, box, ol, flat) => {
  const { pr, u } = R3.mx; gl.useProgram(pr); gl.uniform4f(u.box, ...box); gl.uniform1f(u.ol, ol); gl.uniform1f(u.hipY, b.hipY); gl.uniform1f(u.tm, time % 1000); gl.uniform4f(u.flatC, ...(flat || (D3.ink ? D3.ink.c : [0, 0, 0])), flat ? 1 : D3.ink ? 2 : 0); gl.uniform4f(u.nk, ...(D3.ink ? D3.ink.L : D3.noir || NOIR0)); gl.uniform3f(u.c2, ...b.c2); gl.uniform3f(u.c3, ...b.c3);
  for (const j of b.jobs) { const M = j.M; if (M.gl !== gl) { M.gl = gl; M.g = vaoOf(gl, M.V, M.I); } gl.uniformMatrix3fv(u.R, false, j.R); gl.uniform3f(u.T, ...j.T); gl.uniform4f(u.bend, ...j.bend); gl.bindVertexArray(M.g.vao); gl.drawElements(gl.TRIANGLES, M.I.length, gl.UNSIGNED_SHORT, 0); }
  if (b.ni) { gl.uniformMatrix3fv(u.R, false, b.R); gl.uniform3f(u.T, 0, 0, 0); gl.uniform4f(u.bend, 0, 0, 0, 0); gl.bindVertexArray(R3.dyn.vao); gl.drawElements(gl.TRIANGLES, b.ni, gl.UNSIGNED_SHORT, 0); }
  if (b.spr.length) {
    const s = R3.sp; gl.useProgram(s.pr); gl.uniform4f(s.u.box, ...box); gl.uniform1f(s.u.ol, ol); gl.uniform1f(s.u.hipY, b.hipY); gl.uniform4f(s.u.flatC, ...(flat || (D3.ink ? D3.ink.c : [0, 0, 0])), flat ? 1 : D3.ink ? 2 : 0); gl.bindVertexArray(R3.spVao);
    const one = (q, N, soft) => { const t = q.S; gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.uniform4f(s.u.rc, ...t.rc); gl.uniform1f(s.u.th, q.th); gl.uniform1f(s.u.N, N); gl.uniform1f(s.u.soft, soft); gl.uniform2f(s.u.px, 1 / (t.rc[2] - t.rc[0]), 1 / (t.rc[3] - t.rc[1])); gl.uniform3f(s.u.O, ...q.O); gl.uniform3f(s.u.X, ...q.X); gl.uniform3f(s.u.Y, ...q.Y); gl.uniform3f(s.u.W, ...q.W); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N); };
    for (const q of b.spr) one(q, ol > 0 ? 3 : 8, 0);
    if (!ol && !flat && !D3.ink) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); for (const q of b.spr) if (q.S.soft) one(q, 1, 1); gl.depthMask(true); gl.disable(gl.BLEND); }   // (its glow and sparks: see-through, no thickness)
  }
  gl.bindVertexArray(null);
};
R3.upload = (gl, b) => { if (b.ni) { gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, R3.dyn.vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, R3.V, 0, R3.nv * R3.F); gl.bindVertexArray(R3.dyn.vao); gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, R3.I, 0, b.ni); gl.bindVertexArray(null); } for (const q of b.spr) sprUp(gl, q.S); };

// ---- THE MODELLING KIT ----
const vtx = (K, p, n, e, c, u, v, m) => { let o = K.nv++ * R3.F; const V = K.V; V[o++] = p[0]; V[o++] = p[1]; V[o++] = p[2]; V[o++] = n[0]; V[o++] = n[1]; V[o++] = n[2]; V[o++] = e[0]; V[o++] = e[1]; V[o++] = e[2]; V[o++] = c[0]; V[o++] = c[1]; V[o++] = c[2]; V[o++] = u; V[o++] = v; V[o] = m; };
const tri = (K, a, b, c) => { K.I[K.ni++] = a; K.I[K.ni++] = b; K.I[K.ni++] = c; };
const room = (K, v, i) => K !== R3 || (K.nv + v < 14000 && K.ni + i < 66000);
// a smooth sheet of C x R squares. wrap: rolled round into a tube. ctr: what its outside points away from. An open sheet gets its outline round its edges
let GP = new Float64Array(9000);                                                                  // (worked out with no throwaway lists: this runs thousands of times a frame)
function grid(K, C, R, at, col, o = {}) {
  if (K === R3 && R3.fast) {                                                                   // (a full brawl, or PERFORMANCE quality: every other row and column of the big sheets)
    const u = C >= 12 && !(C % 2) ? 2 : 1, v = R >= 8 && !(R % 2) ? 2 : 1; if (u * v > 1) { const a0 = at, c0 = col, w0 = o.uv; C /= u; R /= v; at = (i, r) => a0(i * u, r * v); if (typeof c0 === 'function') col = (i, r) => c0(i * u, r * v); if (w0) o = { ...o, uv: (i, r) => w0(i * u, r * v) }; }
  }
  if ((K === R3 && R3.lite) || !room(K, (C + 1) * (R + 1), C * R * 6)) return;
  const need = (C + 1) * (R + 1) * 3; if (GP.length < need) GP = new Float64Array(need * 2); const P = GP, W = !!o.wrap;
  for (let i = 0, q = 0; i <= C; i++) for (let r = 0; r <= R; r++, q += 3) { if (W && i === C) { P[q] = P[r * 3]; P[q + 1] = P[r * 3 + 1]; P[q + 2] = P[r * 3 + 2]; } else { const p = at(i, r); P[q] = p[0]; P[q + 1] = p[1]; P[q + 2] = p[2]; } }
  sheet(K, C, R, col, o, null);
}
// ...the points are in GP: their normals, outline, colours and triangles. rowC: a colour for each row (3 numbers each), instead of asking for one at every point
const CT = new Float64Array(300), RC = new Float64Array(300);
function sheet(K, C, R, col, o, rowC) {
  const P = GP, base = K.nv, W = !!o.wrap, ol = o.ol === undefined ? 1 : o.ol, m = o.mode || 0, fc = !rowC && typeof col === 'function' ? col : null, c0 = fc || rowC ? null : d3Col(col), uv = o.uv, S = R + 1, S3 = S * 3, V = K.V, I = K.I, half = (C >> 1) * S3, ctr = o.ctr, solid = W || o.solid;
  const shut = r => Math.abs(P[r * 3] - P[half + r * 3]) + Math.abs(P[r * 3 + 1] - P[half + r * 3 + 1]) + Math.abs(P[r * 3 + 2] - P[half + r * 3 + 2]) <= 0.05, pole0 = W && shut(0), pole1 = W && shut(R);
  if (W && !ctr) for (let r = 0; r <= R; r++) { let x = 0, y = 0, z = 0; for (let k = 0; k < 4; k++) { const b = ((k * C) >> 2) * S3 + r * 3; x += P[b] / 4; y += P[b + 1] / 4; z += P[b + 2] / 4; } CT[r * 3] = x; CT[r * 3 + 1] = y; CT[r * 3 + 2] = z; }
  let w = base * R3.F, u = K.ni, a = 0;
  for (let i = 0; i <= C; i++) {
    const n1 = (W ? (i + 1 >= C ? i + 1 - C : i + 1) : i < C ? i + 1 : C) * S3, p1 = (W ? (i ? (i - 1 >= C ? i - 1 - C : i - 1) : C - 1) : i ? i - 1 : 0) * S3, me = (W && i >= C ? i - C : i) * S3;
    for (let r = 0; r <= R; r++, a += 3) {
      const px = P[a], py = P[a + 1], pz = P[a + 2], pole = (r === 0 && pole0) || (r === R && pole1), r3 = r * 3; let nx, ny, nz;
      if (pole) { const b = (r ? R - 1 : 1) * 3, c = half + b; nx = P[r3] - (P[b] + P[c]) / 2; ny = P[r3 + 1] - (P[b + 1] + P[c + 1]) / 2; nz = P[r3 + 2] - (P[b + 2] + P[c + 2]) / 2; }
      else { const b = n1 + r3, c = p1 + r3, d = me + (r < R ? r3 + 3 : r3), e = me + (r ? r3 - 3 : 0), ax = P[b] - P[c], ay = P[b + 1] - P[c + 1], az = P[b + 2] - P[c + 2], bx = P[d] - P[e], by = P[d + 1] - P[e + 1], bz = P[d + 2] - P[e + 2]; nx = ay * bz - az * by; ny = az * bx - ax * bz; nz = ax * by - ay * bx; }
      const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= l; ny /= l; nz /= l;
      if (!pole && (W || ctr)) { const q = ctr || CT, k = ctr ? 0 : r3; if (nx * (px - q[k]) + ny * (py - q[k + 1]) + nz * (pz - q[k + 2]) < 0) { nx = -nx; ny = -ny; nz = -nz; } }
      let ex = 0, ey = 0, ez = 0; if (solid) { ex = nx * ol; ey = ny * ol; ez = nz * ol; } else if (i === 0 || i === C || r === 0 || r === R) {
        const edge = b => { const x = px - P[b], y = py - P[b + 1], z = pz - P[b + 2], q = Math.sqrt(x * x + y * y + z * z) || 1; ex += x / q; ey += y / q; ez += z / q; };
        if (i === 0) edge(S3 + r3); if (i === C) { ex = ey = ez = 0; edge((C - 1) * S3 + r3); } if (r === 0) edge(a + 3); if (r === R) edge(a - 3); ex *= ol; ey *= ol; ez *= ol; }
      const t = uv ? uv(i, r) : null; V[w++] = px; V[w++] = py; V[w++] = pz; V[w++] = nx; V[w++] = ny; V[w++] = nz; V[w++] = ex; V[w++] = ey; V[w++] = ez;
      if (rowC) { V[w++] = rowC[r3]; V[w++] = rowC[r3 + 1]; V[w++] = rowC[r3 + 2]; } else { const c = fc ? d3Col(fc(i, r)) : c0; V[w++] = c[0]; V[w++] = c[1]; V[w++] = c[2]; }
      if (t) { V[w++] = t[0]; V[w++] = t[1]; V[w++] = t[2] !== undefined ? t[2] : m; } else { V[w++] = i / C; V[w++] = r / R; V[w++] = m; }
      if (i < C && r < R) { const k = base + i * S + r, q = k + S; I[u++] = k; I[u++] = q; I[u++] = k + 1; I[u++] = q; I[u++] = q + 1; I[u++] = k + 1; }
    }
  }
  K.nv = base + (C + 1) * S; K.ni = u;
}
const ball = (K, c, s, col, o = {}) => grid(K, o.C || 16, o.R || 10, (i, r) => { const a = i / (o.C || 16) * PI2, b = r / (o.R || 10) * Math.PI; return [c[0] + Math.sin(b) * Math.cos(a) * s[0], c[1] - Math.cos(b) * s[1], c[2] + Math.sin(b) * Math.sin(a) * s[2]]; }, col, { ctr: c, ...o, wrap: true });
// a dome round an axis: from the pole T out to an edge that can be anywhere (edge(a): how far round in radians; rad(a, k): how far out)
function dome(K, T, U, C, R, edge, rad, col, o = {}) {
  const W = crs(T, U); grid(K, C, R, (i, r) => { const a = i / C * PI2, ph = Math.max(0.015, edge(a) * r / R), s = Math.sin(ph), c = Math.cos(ph), q = rad(a, r / R, ph); return [0, 1, 2].map(j => (T[j] * c + (U[j] * Math.cos(a) + W[j] * Math.sin(a)) * s) * q); }, col, { wrap: true, ctr: [0, 0, 0], ...o });
}
// a loose lock or ribbon, redone every frame: its points go straight in, with one colour to a row
function ropes(C, R, P, E, F, at1, w, f, rd, col, o) {
  const u0 = R3.fast && C >= 12 && !(C % 2) ? 2 : 1, v0 = R3.fast && R >= 8 && !(R % 2) ? 2 : 1, c1 = C / u0, r1 = R / v0; if (!room(R3, (c1 + 1) * (r1 + 1), c1 * r1 * 6)) return;
  const S3 = (r1 + 1) * 3, need = (c1 + 1) * S3; if (GP.length < need) GP = new Float64Array(need * 2); const G = GP, fc = typeof col === 'function' ? col : null;
  for (let r = 0; r <= r1; r++) {
    const k = r * v0, u = at1(k), q = (typeof w === 'function' ? w(u) : w) * (rd && (k === 0 || k === R) ? 0.02 : 1), p = P[k], e = E[k], g = F[k]; if (fc) { const c = d3Col(fc(u, 0)); RC[r * 3] = c[0]; RC[r * 3 + 1] = c[1]; RC[r * 3 + 2] = c[2]; }
    for (let i = 0, z = r * 3; i <= c1; i++, z += S3) { if (i === c1) { G[z] = G[r * 3]; G[z + 1] = G[r * 3 + 1]; G[z + 2] = G[r * 3 + 2]; break; } const a = i / c1 * PI2, x = Math.cos(a) * q, y = Math.sin(a) * q * f; G[z] = p[0] + e[0] * x + g[0] * y; G[z + 1] = p[1] + e[1] * x + g[1] * y; G[z + 2] = p[2] + e[2] * x + g[2] * y; }
  }
  sheet(R3, c1, r1, fc ? null : col || '#fff', { wrap: true, uv: o.uv ? (i, r) => o.uv(i / c1, at1(r * v0)) : null, mode: o.mode, ol: o.ol }, fc ? RC : null);
}
// a tube along a curve: w(u) = how fat, flat = squashed across (1 = round), ref = which way its wide side goes
function tube(K, path, w, col, o = {}) { if (K === R3 && R3.lite) return;
  const C = o.C || 8, rd = o.round ? 2 : 0, R = (o.R || 10) + rd, f = o.flat || 1, P = [], at1 = r => rd ? clamp((r - 1) / (R - 2), 0, 1) : r / R, pt = typeof path === 'function' ? path : path.length === 4 && !o.line ? u => bez(path, u) : u => { const x = u * (path.length - 1), k = Math.min(path.length - 2, x | 0); return mix(path[k], path[k + 1], x - k); };
  for (let r = 0; r <= R; r++) P.push(pt(at1(r))); let ref = o.ref || null; const E = [], F = [], D = [];
  for (let r = 0; r <= R; r++) { const d = nrm(sub(P[Math.min(R, r + 1 + (r === 0 ? rd / 2 : 0))], P[Math.max(0, r - 1 - (r === R ? rd / 2 : 0))])); if (!ref) ref = Math.abs(d[2]) < 0.8 ? [0, 0, 1] : [1, 0, 0]; const e = nrm(add(ref, d, -dot(ref, d))); if (!o.ref) ref = e; E.push(e); F.push(crs(d, e)); D.push(d); }
  if (rd) { const e = u => 0.45 * (typeof w === 'function' ? w(u) : w); P[0] = add(P[0], D[0], -e(0)); P[R] = add(P[R], D[R], e(1)); }
  if (K === R3) { ropes(C, R, P, E, F, at1, w, f, rd, col, o); return; }
  grid(K, C, R, (i, r) => { const a = i / C * PI2, u = at1(r), q = typeof w === 'function' ? w(u) : w, cap = rd && (r === 0 || r === R) ? 0.02 : 1; return add(add(P[r], E[r], Math.cos(a) * q * cap), F[r], Math.sin(a) * q * f * cap); }, col ? (typeof col === 'function' ? (i, r) => col(at1(r), i / C) : col) : '#fff', { wrap: true, uv: o.uv ? (i, r) => o.uv(i / C, at1(r)) : null, mode: o.mode, ol: o.ol });
}
const spike = (w, k = 1.5) => u => w * (0.55 + k * u) * Math.pow(1 - u, 0.8) + 0.03;             // (a lock: full through the middle, then a fine tip)
// a flat shape cut out of a board: pts in the plane of A and B round O, t thick
function plate(K, pts, O, A, B, t, col, o = {}) {
  const n = pts.length; if ((K === R3 && R3.lite) || !room(K, n * 6, n * 18)) return; let ar = 0; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; ar += a[0] * b[1] - b[0] * a[1]; } if (ar < 0) pts = pts.slice().reverse();
  const W = nrm(crs(A, B)), c = d3Col(col), m = o.mode || 0, ol = o.ol === undefined ? 1 : o.ol, at = (p, s) => add(add(add(O, A, p[0]), B, p[1]), W, s * t / 2), N = pts.map((p, i) => { const q = pts[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; }), out = v => add(mul(A, v[0]), B, v[1]);
  const idx = pts.map((_, i) => i), T = []; let guard = 0;                                       // (cut into triangles, an ear at a time)
  while (idx.length > 3 && guard++ < 400) { let hit = false; for (let k = 0; k < idx.length; k++) { const L = idx.length, a = pts[idx[(k + L - 1) % L]], b = pts[idx[k]], d = pts[idx[(k + 1) % L]], ar2 = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); if (ar2(a, b, d) <= 1e-6) continue;
      if (idx.some(z => { const q = pts[z]; return q !== a && q !== b && q !== d && ar2(a, b, q) >= 0 && ar2(b, d, q) >= 0 && ar2(d, a, q) >= 0; })) continue; T.push([idx[(k + L - 1) % L], idx[k], idx[(k + 1) % L]]); idx.splice(k, 1); hit = true; break; } if (!hit) break; } if (idx.length === 3) T.push(idx.slice());
  for (const s of [1, -1]) { const b0 = K.nv; pts.forEach((p, i) => { const e = nrm(add(out(N[i]), out(N[(i + n - 1) % n]))); vtx(K, at(p, s), mul(W, s), mul(add(e, W, s * 0.4), ol), c, 0.5, 0.5, m); }); for (const q of T) tri(K, b0 + q[0], b0 + q[1], b0 + q[2]); }
  for (let i = 0; i < n; i++) { const b0 = K.nv, v = out(N[i]), a = pts[i], b = pts[(i + 1) % n]; for (const p of [a, b]) for (const s of [1, -1]) vtx(K, at(p, s), v, mul(v, ol), c, 0.5, 0.5, m); tri(K, b0, b0 + 1, b0 + 2); tri(K, b0 + 1, b0 + 3, b0 + 2); }
}
const oval = (rx, ry, n = 16) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * PI2) * rx, Math.sin(i / n * PI2) * ry]);
const MV = new Float32Array(R3.F * 40000), MI = new Uint16Array(240000);                        // (the same kind of list as R3's own: mixing kinds made every point ~40x slower to write)
function mesh(key, make) {                                                                       // made once, kept
  let M = R3.made.get(key); if (M) return M; const K = { V: MV, I: MI, nv: 0, ni: 0 }; make(K); let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < K.nv; i++) for (let j = 0; j < 3; j++) { const v = K.V[i * R3.F + j]; if (v < lo[j]) lo[j] = v; if (v > hi[j]) hi[j] = v; }
  M = { V: K.V.slice(0, K.nv * R3.F), I: K.I.slice(0, K.ni), lo, hi, gl: null, g: null }; if (R3.made.size > 160) R3.made.clear(); R3.made.set(key, M); return M;
}

// ---- WEAPONS: the game's own drawing of each one, taken lying flat, then stood up in his hand with a thickness ----
const sprC = document.createElement('canvas'), SR = 3;                                            // (SR: how many dots to a unit)
function sprite(key, rc, draw, o = {}) {
  let S = R3.spr.get(key); const fr = o.fps ? Math.floor(time * o.fps) : 0; if (S && S.fr === fr && S.rk === rc.join()) return S;
  if (!S) R3.spr.set(key, S = { key, tex: null, gl: null, cv: document.createElement('canvas') }); S.rc = rc; S.rk = rc.join(); S.fr = fr; S.soft = !!o.soft; S.dirty = true;
  const w = Math.ceil((rc[2] - rc[0]) * SR), h = Math.ceil((rc[3] - rc[1]) * SR), cv = S.cv; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const c = S.c || (S.c = cv.getContext('2d')), c0 = ctx; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); c.setTransform(SR, 0, 0, SR, -rc[0] * SR, -rc[1] * SR);
  c.save(); ctx = c; try { draw(); } finally { ctx = c0; c.restore(); } return S;
}
function sprUp(gl, S) {
  if (S.gl !== gl) { S.gl = gl; S.tex = gl.createTexture(); S.dirty = true; } if (!S.dirty) return; S.dirty = false;
  gl.bindTexture(gl.TEXTURE_2D, S.tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, S.cv);
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
}
R3.kit = { add, sub, mul, dot, crs, nrm, mix, smo, bez, grid, ball, dome, tube, spike, plate, oval, mesh, sprite, PI2 };
}
