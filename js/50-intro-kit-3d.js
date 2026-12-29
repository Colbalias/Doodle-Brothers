'use strict';
// ---------------- 2.5D INTROS: THE KIT ----------------
// A real camera for the intros: scenery is solid (rocks, clouds, ships, dragons, drawn by the graphics card into its own picture), and the cast
// are the game's 3D bodies, stood in that world and turned to suit wherever the camera is. World space: x right, y DOWN (0 = the ground),
// z toward us, a fighter is about 100 tall. An intro that hasn't been rebuilt yet never touches any of this (see 51 for the first one that has).
const IK3 = { gl: null, cv: null, dead: false, jobs: [], made: new Map(), dynM: new Map(), texs: new Map(), todo: [], C: null };
{
const { add, sub, mul, dot, crs, nrm, mix, smo, grid, ball, tube, plate, PI2 } = R3.kit;

// ---- the graphics card side ----
function init() {
  try {
    const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { alpha: true, antialias: !lowQuality(), premultipliedAlpha: true, depth: true }); if (!gl) { IK3.dead = true; return false; }
    const sh = (t, s) => { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) throw new Error('intro 3D: ' + gl.getShaderInfoLog(q)); return q; }, pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, `#version 300 es
      layout(location=0) in vec3 p0; layout(location=1) in vec3 n; layout(location=2) in vec3 e; layout(location=3) in vec3 c; layout(location=4) in vec3 uv;
      uniform mat3 R; uniform vec3 T, eye, cr, cd, cf; uniform vec4 pj, wv; uniform float ol, tm; out vec3 vN, vC, vU, vP, vO; out float vZ;
      void main() {
        vec3 q = p0; if (wv.x != 0.) { float k = wv.w > 0.5 ? uv.y : uv.x; q.z += wv.x * k * sin(tm * wv.z - k * wv.y + uv.x * 1.7); q.y += wv.x * 0.25 * k * cos(tm * wv.z * 0.8 - k * wv.y); }
        vec3 p = R * q + T; float z0 = max(dot(p - eye, cf), 1.);
        if (ol > 0.) { vec3 g = R * e; float l = length(g); if (l > 0.0001) p += g / l * min(length(e), 1.) * ol * z0 / pj.z; }
        vec3 v = vec3(dot(p - eye, cr), dot(p - eye, cd), dot(p - eye, cf)); float N = 8., F = 14000., zz = v.z + (ol > 0. ? ol * z0 / pj.z * 2.2 + 0.6 : 0.);
        gl_Position = vec4(v.x * pj.x, -v.y * pj.y, ((F + N) * v.z - 2. * F * N * (v.z > 1. && zz > 1. ? v.z / zz : 1.)) / (F - N), v.z);
        vN = R * n; vC = c; vU = uv; vP = p; vO = p0; vZ = v.z;
      }`));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `#version 300 es
      precision highp float; in vec3 vN, vC, vU, vP, vO; in float vZ; uniform vec3 eye, L, dk, fogC; uniform vec4 flatC, tint, fogR, rim; uniform float tm, al, ol; uniform sampler2D tx; out vec4 o;
      float h2(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
      float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      float fb(vec2 p) { return vn(p) * 0.55 + vn(p * 2.1 + 7.) * 0.3 + vn(p * 4.3 + 3.) * 0.15; }
      vec2 cell(vec2 p) { vec2 g = floor(p), f = fract(p); float a = 9., b = 9.; for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) { vec2 q = vec2(i, j), r = q + vec2(h2(g + q), h2(g + q + 17.)) * 0.8 + 0.1 - f; float d = dot(r, r); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return sqrt(vec2(a, b)); }
      void main() {
        float fog = clamp((vZ - fogR.x) / max(fogR.y - fogR.x, 1.), 0., 1.) * fogR.z;
        if (flatC.a > 0.) { o = vec4(mix(flatC.rgb, fogC, fog), 1.) * al; return; }
        float m = floor(vU.z + 0.5); vec3 c = tint.a > 1. ? mix(vC, tint.rgb, tint.a - 1.) : vC, V = normalize(eye - vP), n = normalize(vN);
        if (m == 8.) n = normalize(cross(dFdx(vP), dFdy(vP)));
        if (dot(n, V) < 0.) n = -n; float l = dot(n, L), k = smoothstep(0.02, 0.07, l), hi = 0., A = 1.; bool unlit = false;
        if (m == 1.) unlit = true;
        else if (m == 3.) { c *= mix(0.72, 1.08, smoothstep(-0.2, 0.7, l)); hi = 0.5 * smoothstep(0.86, 0.92, l); }
        else if (m == 8.) { float s = fract(vO.y * 0.021 + 0.05 * vn(vO.xz * 0.02) + 0.3 * vn(vec2(vO.y * 0.01, 3.))); c *= mix(1., 0.86, smoothstep(0.88, 0.95, s) * vU.x); c *= 0.94 + 0.12 * vn(vO.xy * 0.05 + vO.z * 0.03); c *= mix(0.86, 1.06, smoothstep(0.1, 0.75, l)); }
        else if (m == 9.) { vec4 t = texture(tx, vU.xy); if (t.a < 0.5) discard; c = t.rgb / t.a; }
        else if (m == 10.) {                                                              // dragon hide: overlapping scales on the back, broad plates down the belly
          float a = vU.x, b = vU.y, q0 = abs(fract(a + 0.28) - 0.5); if (q0 < 0.17) { float s = fract(b * 0.5); c = q0 > 0.145 ? vec3(0.78, 0.12, 0.12) : vec3(0.95, 0.89, 0.69) * mix(1., 0.62, smoothstep(0.86, 0.97, s)) * mix(0.88, 1.04, s); }
          else { vec2 q = vec2(a * 12., b); q.x += mod(floor(q.y), 2.) * 0.5; vec2 f = fract(q) - vec2(0.5, 0.); float d = length(f * vec2(1.15, 1.)); c *= mix(1.12, 0.6, smoothstep(0.62, 0.86, d)); }
        }
        else if (m == 11.) { float r = l + 0.25 * (vn(vO.xy * 0.05 + vO.z * 0.04) - 0.5); vec3 d = c * dk; c = mix(d, mix(d, c, 0.62), smoothstep(-0.25, 0.02, r)); c = mix(c, vC, smoothstep(0.22, 0.34, r)); k = 1.; }   // cloud: three soft tones
        else if (m == 12.) { vec2 p = vP.xz; float w = fb(vec2(p.x * 0.006 + tm * 0.12, p.y * 0.022 + tm * 0.25)), w2 = vn(vec2(p.x * 0.02 - tm * 0.4, p.y * 0.09)); c = mix(c * 0.8, c * 1.12, smoothstep(0.35, 0.6, w)); c = mix(c, vec3(1.), 0.75 * smoothstep(0.80, 0.86, w * 0.55 + w2 * 0.5)); k = 1.; }   // sea
        else if (m == 13.) { float w = fb(vP.xz * 0.009), w2 = fb(vP.xz * 0.04 + 5.); c *= mix(0.86, 1.1, smoothstep(0.42, 0.52, w)); c *= mix(0.93, 1.05, smoothstep(0.45, 0.6, w2)); }   // ground: patches
        else if (m == 14.) { vec2 q = cell(vP.xz * 0.012 + 0.25 * vn(vP.xz * 0.02)); float e = q.y - q.x, hot = 0.75 + 0.25 * sin(tm * 3. + vP.x * 0.01); c *= 0.85 + 0.25 * vn(vP.xz * 0.06); if (e < 0.075) { c = mix(vec3(1., 0.86, 0.36), vec3(1., 0.32, 0.05), smoothstep(0.0, 0.07, e)) * hot; unlit = true; } else c = mix(vec3(0.45, 0.09, 0.03), c, smoothstep(0.07, 0.2, e)); }   // cracked ground, lava in the cracks
        else if (m == 15.) { float s = fract(vU.x); c *= mix(1., 0.55, smoothstep(0.93, 0.97, s)); c *= 0.9 + 0.16 * h2(vec2(floor(vU.x), 1.)); c *= 0.95 + 0.1 * vn(vec2(vU.x * 9., vU.y * 60.)); }   // planks
        else if (m == 16. || m == 18.) {                                                  // a band of molten ki: mottled orange, burnt away to nothing at its edges (uv: along it, across it from -1 to 1; its colour: red = how bright, blue = how wide it is). 18: only the brightest of it, to lay over the top
          vec2 p = vec2(vU.x - tm * (m == 18. ? 0.3 : 0.2), vU.y * vC.b * 1.1 + tm * 0.04), q = vec2(vn(p * 1.7), vn(p * 1.9 + 5.2)); float w = fb(p * 2.2 + q * 1.1) * 0.84 + vn(p * 17.) * 0.16, e = abs(vU.y) + (vn(vec2(p.x * 2.2, sign(vU.y) * 3.)) - 0.5) * 0.12;
          vec3 d = mix(vec3(0.68, 0.17, 0.02), vec3(0.92, 0.33, 0.04), smoothstep(0.28, 0.5, w)); d = mix(d, vec3(1., 0.50, 0.11), smoothstep(0.5, 0.74, w)); c = mix(d, vec3(0.50, 0.03, 0.01), smoothstep(0.62, 0.9, e)) * vC.r * 1.1; A = 1. - smoothstep(0.76, 0.98, e);
          if (m == 18.) A *= 0.75 * smoothstep(0.54, 0.66, w) * (1. - smoothstep(0.4, 0.72, e)); unlit = true; }
        else if (m == 17.) { unlit = true; fog = 0.; }                                    // a painted sky: no light, no haze
        if (!unlit && m != 11.) { c = mix(c * dk, c, k); if (m == 0. && l > 0.93) c = mix(c, vec3(1.), 0.18); c = mix(c, vec3(1.), hi); }
        if (!unlit) c += rim.rgb * smoothstep(rim.a, 1., 1. - max(dot(n, V), 0.));
        if (tint.a <= 1.) c = mix(c, tint.rgb, tint.a); o = vec4(mix(c, fogC, fog), 1.) * al * A;   // (a tint of over 1: painted that colour BEFORE the light falls on it)
      }`));
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('intro 3D link: ' + gl.getProgramInfoLog(pr));
    const u = {}; for (const k of ['R', 'T', 'eye', 'cr', 'cd', 'cf', 'pj', 'wv', 'ol', 'tm', 'L', 'dk', 'fogC', 'flatC', 'tint', 'fogR', 'rim', 'al']) u[k] = gl.getUniformLocation(pr, k);
    cv.addEventListener('webglcontextlost', () => { IK3.gl = null; }); Object.assign(IK3, { gl, cv, pr, u }); return true;
  } catch (e) { console.warn(e); IK3.dead = true; return false; }
}
// (the 3D fighters and the scenery both have to work: otherwise the intro plays flat, the way it always did)
IK3.ok = () => D3.on && D3.ready && !D3.dead && !IK3.dead && !sketch && (D3.gl || d3Init()) && !!(IK3.gl && !IK3.gl.isContextLost() || init());
const F = R3.F, WV = new Float32Array(F * 60000), WI = new Uint16Array(330000), work = { V: WV, I: WI, nv: 0, ni: 0 };
const build = make => { work.nv = work.ni = 0; make(work); return { V: WV.slice(0, work.nv * F), I: WI.slice(0, work.ni), gl: null }; };
IK3.mesh = (key, make) => { let M = IK3.made.get(key); if (!M) IK3.made.set(key, M = build(make)); return M; };
IK3.dyn = (key, make) => { let M = IK3.dynM.get(key); if (!M) IK3.dynM.set(key, M = { gl: null, dyn: true }); work.nv = work.ni = 0; make(work); M.V = WV.slice(0, work.nv * F); M.I = WI.slice(0, work.ni); M.fresh = true; return M; };   // (one that's a new shape every frame)
const up = (gl, M) => {
  if (M.gl !== gl) { M.gl = gl; M.vao = gl.createVertexArray(); gl.bindVertexArray(M.vao); M.vb = gl.createBuffer(); M.ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, M.vb); for (let k = 0; k < 5; k++) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 3, gl.FLOAT, false, F * 4, k * 12); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, M.ib); M.fresh = true; }
  if (M.fresh) { M.fresh = false; gl.bindVertexArray(M.vao); gl.bindBuffer(gl.ARRAY_BUFFER, M.vb); gl.bufferData(gl.ARRAY_BUFFER, M.V, gl.DYNAMIC_DRAW); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, M.I, gl.DYNAMIC_DRAW); }
};
// a picture to put on something. again: redraw it now
IK3.tex = (key, w, h, draw, again) => { let t = IK3.texs.get(key); if (!t) { IK3.texs.set(key, t = { cv: document.createElement('canvas'), gl: null, dirty: true }); t.cv.width = w; t.cv.height = h; again = true; }
  if (again) { const c = t.cv.getContext('2d'), c0 = ctx; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); c.save(); ctx = c; const fl = IK3.flat; if (IK3.flat0) IK3.flat = IK3.flat0; /* (painted for keeps: a rehearsal, which leaves people out, mustn't leave them out of this) */ try { draw(c, w, h); } finally { ctx = c0; IK3.flat = fl; c.restore(); } t.dirty = true; } return t; };
const texUp = (gl, t) => { if (t.gl !== gl) { t.gl = gl; t.id = gl.createTexture(); t.dirty = true; } gl.bindTexture(gl.TEXTURE_2D, t.id); if (!t.dirty) return; t.dirty = false; gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, t.cv);
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); };

// ---- THE CAMERA ----
IK3.cam = (eye, at, f = 900) => { const cf = nrm(sub(at, eye)), cr = nrm(crs(cf, [0, 1, 0])), cd = crs(cr, cf); IK3.C = { eye, at, f, cf, cr, cd }; };
// a shot: this point in the middle of the screen, that much bigger than life, seen from yaw (round) and pitch (above)
IK3.shot = (at, zoom, yaw = 0, pitch = 0.1, f = 900) => { const D = f / zoom, c = Math.cos(pitch); IK3.cam([at[0] + Math.sin(yaw) * c * D, at[1] - Math.sin(pitch) * D, at[2] + Math.cos(yaw) * c * D], at, f); };
IK3.P = p => { const C = IK3.C, d = sub(p, C.eye), z = dot(d, C.cf), k = C.f / Math.max(z, 1); return { x: W / 2 + dot(d, C.cr) * k, y: H / 2 + dot(d, C.cd) * k, k, z, on: z > 12 }; };   // where a point lands on the screen, and how big things are there
IK3.turn = yaw => { const C = IK3.C, d = [Math.cos(yaw), 0, Math.sin(yaw)]; return Math.atan2(-dot(d, nrm([C.cf[0], 0, C.cf[2]])), dot(d, C.cr)); };     // someone facing this way in the world (0 = right, a quarter turn = at z), as the camera sees it

IK3.un = (x, y, z) => { const C = IK3.C, q = z / C.f; return add(add(add(C.eye, C.cf, z), C.cr, (x - W / 2) * q), C.cd, (y - H / 2) * q); };   // ...and back: the point in the world that's at x, y on the screen, z away

// ---- PUTTING THINGS IN IT ----
const rotM = (o) => { const s = o.s || 1, S = [s * (o.sx || 1), s * (o.sy || 1), s * (o.sz || 1)], [a, b, c] = [o.rx || 0, o.ry || 0, o.rz || 0], ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
  const col = v => { let [x, y, z] = v;[x, y] = [x * cc - y * sc, x * sc + y * cc];[y, z] = [y * ca - z * sa, y * sa + z * ca]; return [x * cb - z * sb, y, x * sb + z * cb]; };   // (spun flat, then tipped, then turned)
  return [...col([S[0], 0, 0]), ...col([0, S[1], 0]), ...col([0, 0, S[2]])]; };
IK3.put = (M, T, o = {}) => { IK3.jobs.push({ M, T, R: rotM(o), o }); };
const V3 = c => d3Col(c), ENV = { L: [-0.45, -0.75, 0.5], dk: '#9a8fc0', fog: '#ffffff', from: 1e6, to: 2e6, thick: 1, ink: '#140c10', w: 2.4 };
// draw everything that's been put, over what's on the screen, and start a new pile. So: far things, show; people; near things, show
IK3.show = (env = {}) => {
  const J = IK3.jobs; IK3.jobs = []; if (!J.length) return; if (IK3.dry) { for (const j of J) { up(IK3.gl, j.M); if (j.o.tex) texUp(IK3.gl, j.o.tex); } IK3.gl.bindVertexArray(null); return; } const gl = IK3.gl, u = IK3.u, C = IK3.C, E = { ...ENV, ...env }, Q = iFull(), m = ctx.getTransform(), px = Math.min(Math.hypot(m.a, m.b) / (IK3.zoom || 1) /* (a tipped, zoomed shot keeps the same size of picture: making a new one takes a third of a second) */, (lowQuality() ? 800 : 1700) / Q.w), w = Math.ceil(Q.w * px - 0.01), h = Math.ceil(Q.h * px - 0.01);
  if (IK3.cv.width !== w || IK3.cv.height !== h) { IK3.cv.width = w; IK3.cv.height = h; } gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.useProgram(IK3.pr);
  gl.uniform3f(u.eye, ...C.eye); gl.uniform3f(u.cr, ...C.cr); gl.uniform3f(u.cd, ...C.cd); gl.uniform3f(u.cf, ...C.cf); gl.uniform4f(u.pj, 2 * C.f / Q.w, 2 * C.f / Q.h, C.f, 0); gl.uniform1f(u.tm, time % 1000); gl.uniform3f(u.L, ...nrm(E.L)); gl.uniform3f(u.dk, ...V3(E.dk)); gl.uniform3f(u.fogC, ...V3(E.fog)); gl.uniform4f(u.fogR, E.from, E.to, E.thick, 0); gl.uniform4f(u.rim, ...(E.rim ? V3(E.rim).map(v => v * (E.rimA || 0.5)) : [0, 0, 0]), 0.6);
  const ink = V3(E.ink), go = line => { for (const j of J) { const o = j.o; if (line ? o.line === 0 || E.w <= 0 : 0) continue; if (!line && (o.al ?? 1) < 1 !== go.see) continue; const M = j.M; up(gl, M); if (o.tex) texUp(gl, o.tex); gl.uniformMatrix3fv(u.R, false, j.R); gl.uniform3f(u.T, ...j.T); gl.uniform4f(u.wv, ...(o.wave || [0, 0, 0, 0])); gl.uniform1f(u.al, o.al ?? 1);
      gl.uniform1f(u.ol, line ? E.w * (o.line ?? 1) : 0); if (line) gl.uniform4f(u.flatC, ...ink, 1); else gl.uniform4f(u.flatC, 0, 0, 0, 0); gl.uniform4f(u.tint, ...(o.tint ? V3(o.tint) : [0, 0, 0]), o.tint ? o.tk ?? 1 : 0); gl.bindVertexArray(M.vao); gl.drawElements(gl.TRIANGLES, M.I.length, gl.UNSIGNED_SHORT, 0); } };
  go(true); go.see = false; go(false); if (J.some(j => (j.o.al ?? 1) < 1)) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); go.see = true; go(false); gl.disable(gl.BLEND); }
  gl.bindVertexArray(null); ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.imageSmoothingEnabled = true; ctx.drawImage(IK3.cv, Q.x, Q.y, Q.w, Q.h); ctx.restore();
};

// ---- SOLID SCENERY (each made once and kept) ----
const nz = (a, b) => hash(a * 12.9898 + b * 78.233), wob = (a, s) => Math.sin(a * 2 + s) * 0.5 + Math.sin(a * 3 + s * 2.3) * 0.32 + Math.sin(a * 5 + s * 1.7) * 0.18;
// a flat-topped mesa, 1 wide and as tall as asked: banded rock, grass hanging over the top (top = null: bare)
IK3.mesa = (seed, tall, lit = '#e2b77c', dark = '#c08a50', top = '#6fae3a') => IK3.mesh(['mesa', seed, tall, lit, dark, top].join(), K => {
  const C = 26, Rr = 11, r = (a, u) => 0.5 * (1.18 - 0.26 * u) * (1 + 0.16 * wob(a, seed)) * (1 + 0.1 * (nz(Math.floor(u * Rr) + seed, Math.round(a * C / PI2)) - 0.5) + 0.05 * Math.sin(u * 17 + seed));
  grid(K, C, Rr, (i, k) => { const a = i / C * PI2, u = k / Rr, q = r(a, u) * 100; return [Math.cos(a) * q, -u * tall * 100, Math.sin(a) * q]; }, (i, k) => k % 4 === 1 ? dark : lit, { wrap: true, mode: 8, ctr: [0, -tall * 50, 0], uv: () => [1, 0, 8] });
  if (top) { grid(K, C, 5, (i, k) => { const a = i / C * PI2, u = k / 5, q = r(a, 1) * 100 * 1.07 * Math.min(1, u * 1.35), d = u > 0.8 ? 3 + 9 * nz(i % C, seed) : 0; return [Math.cos(a) * q, -tall * 100 - 5 * (1 - u * u) + d, Math.sin(a) * q]; }, top, { wrap: true, ctr: [0, -tall * 100 + 60, 0] }); }
  else grid(K, C, 2, (i, k) => { const a = i / C * PI2, q = r(a, 1) * 100 * k / 2; return [Math.cos(a) * q, -tall * 100 - 1, Math.sin(a) * q]; }, lit, { wrap: true, ctr: [0, 0, 0] });
});
// a jagged peak, 1 wide at the foot; above cap (0..1 of the way up) it's snow
IK3.peak = (seed, tall, col = '#59637a', cap = 0.74, snow = '#f4f8ff', pw = 1.15) => IK3.mesh(['peak', seed, tall, col, cap, snow, pw].join(), K => { const C = 18, Rr = 12;
  grid(K, C, Rr, (i, k) => { const a = i / C * PI2, u = k / Rr, q = 50 * (Math.pow(1 - u, pw) * (1 + 0.24 * wob(a, seed) + 0.22 * (nz(i % C, k + seed) - 0.5)) + 0.012); return [Math.cos(a) * q + Math.sin(seed) * 10 * u * u, -u * tall * 100, Math.sin(a) * q]; }, (i, k) => k / Rr > cap + 0.08 * (nz(i % C, seed) - 0.5) ? snow : col, { wrap: true, ctr: [0, -tall * 30, 0], uv: () => [0, 0, 8] }); });
IK3.rock = (seed, col = '#8a6a4c') => IK3.mesh('rock' + seed + col, K => { grid(K, 9, 6, (i, k) => { const a = i / 9 * PI2, b = k / 6 * Math.PI, q = 50 * (0.72 + 0.5 * nz(i % 9 + (k === 0 || k === 6 ? 0 : k * 9), seed)); return [Math.sin(b) * Math.cos(a) * q, -Math.cos(b) * q * 0.85, Math.sin(b) * Math.sin(a) * q]; }, col, { wrap: true, ctr: [0, 0, 0], uv: () => [0, 0, 8] }); });
// a heap of cloud, about 200 wide, flat-ish underneath
IK3.cloud = (seed, col = '#ffffff') => IK3.mesh('cloud' + seed + col, K => { for (let i = 0; i < 9; i++) { const u = (i + 0.5) / 9 * 2 - 1, r = (30 + 26 * nz(i, seed)) * (1.15 - 0.55 * Math.abs(u)); ball(K, [u * 78, -r * 0.55 + 8 * nz(i, seed + 2), (nz(i, seed + 1) - 0.5) * 60], [r, r * 0.86, r], col, { C: 16, R: 11, mode: 11, ol: 0 }); } });
IK3.sea = (list, o = {}) => { for (const [x, y, z, s, k] of list) IK3.put(IK3.cloud(k % 5, o.col), [x, y, z], { s, ry: k * 1.3, line: 0, ...o.put }); };       // (clouds need no ink line)
// flat ground: w wide, d deep, bumps. mode: 13 earth, 12 sea, 14 lava
IK3.floor = (key, w, d, col, mode = 13, bump = 0) => IK3.mesh('floor' + key, K => grid(K, 60, 44, (i, k) => { const x = (i / 60 - 0.5) * w, z = (k / 44 - 0.5) * d; return [x, bump ? -bump * (Math.sin(x * 0.004 + z * 0.003) * 0.6 + Math.sin(x * 0.011 - z * 0.007 + 2) * 0.4 + (nz(i, k) - 0.5) * 0.35) : 0, z]; }, col, { mode, ol: 0 }));
IK3.box = (key, x0, y0, z0, x1, y1, z1, col, o = {}) => IK3.mesh('box' + key, K => boxTo(K, x0, y0, z0, x1, y1, z1, col, o));
const boxTo = IK3.boxTo = (K, x0, y0, z0, x1, y1, z1, col, o = {}) => plate(K, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], [0, 0, (z0 + z1) / 2], [1, 0, 0], [0, 1, 0], z1 - z0, col, o);

// ---- THE CAST ----
const wind = (ch, o, t) => { const wx = o.wind || 0, h = new Float32Array(HR.K * 6); for (let k = 0; k < HR.K; k++) { const g = Math.pow((k + 1) / HR.K, 1.25); h[k * 6] = (wx * 1.7 + 1.5 * Math.sin(t * 2.1 - k * 0.5)) * g; h[k * 6 + 1] = ((o.lift || 0) * -1.6 + Math.sin(t * 9 - k * 0.8) * Math.min(6, Math.abs(wx) * 0.35)) * g; } return { fl: Math.min(1, Math.abs(o.w || 0) / 22), o: h }; };
const figure = IK3.figure = (ch, th, pz, o = {}) => {                              // one of the cast as the 3D drawing wants them, turned th from facing right (0) toward us (a quarter turn)
  if (ch === 'COLBY' && o.noScythe && pz === iIdle(ch)) pz = OM_STANCE;             // (no scythe: the Old Man's karate stance, as ever)
  let look = o.look || lookFor(ch, 0); if (o.hForm && look.rage) look = hunterFormLook(look, o.hForm); if (o.max && !look.roshiMax) look = omMaxLook(look); if (o.fist) look = coltenFistLook(look);
  const idle = pz === iIdle(ch), t = intro ? intro.t : time, face = Math.cos(th) >= -0.0001 ? 1 : -1, mv = o.still || idle ? 0 : Math.sin(t * 2.6 + (o.seed || 0)) * 1.2, sheathed = !!look.katana && (o.sheathed ?? !pz.__mv);
  if (sheathed && (pz.sw !== undefined || pz === IP.stand)) pz = { ...pz, armA: SEVON_REST.armA, armB: pz.sw !== undefined ? SEVON_REST.armB : pz.armB, sw: undefined };
  return { x: 0, y: 0, vx: -(o.wind || 0) * 28, vy: 0, face, pose: { ...pz, bob: (pz.bob || 0) + mv, ...(o.spin ? { spin: o.spin } : {}) }, squash: o.squash || 0, color: o.tint || look.body || '#e8e8e8', ink: '#1b1b1b', look, sheathed, transformed: !!o.tf, lanceForm: o.lf || 0, hForm: o.hForm || 0, noScythe: !!o.noScythe, hold: o.hold, ui: false,
    fistHotA: o.hot ? 42 : 0, fistHotB: o.hot ? 42 : 0, d3: { f: face, th, w: o.w || 0, scYaw: null, hair: wind(ch, o, t), wx: o.wind || 0, wy: o.lift || 0, up: 0, sty: o.sty ?? (idle ? 1 : 0), seal: o.seal || 0, gr: !o.air, still: !o.air } };
};
// where their hands, feet and head are on the screen
IK3.tips = (ch, x, y, s, th, pz, o = {}) => { const fig = figure(ch, th, pz, { ...o, still: true }), t = d3Build(fig, { noHair: true }, 0).tips, r = o.rot || 0, c = Math.cos(r), n = Math.sin(r), q = {}; for (const k in t) { const X = t[k].x, Y = t[k].y + 50; q[k] = { x: x + (X * c - Y * n) * s, y: y + (X * n + Y * c - 50) * s }; } q.head.r = 12 * s * (fig.look.scale || 1); q.head.ch = ch; q.th = th; q.s = s; return q; };
IK3.flat = (ch, x, y, s, th, pz, o = {}) => {                                       // drawn at a place on the SCREEN
  const fig = figure(ch, th, pz, o); if (o.share) fig.share = o.share; /* (a crowd of the same person: see D3S) */ ctx.save(); ctx.translate(x, y); ctx.scale(s, s); if (o.rot) { ctx.translate(0, -50); ctx.rotate(o.rot); ctx.translate(0, 50); } if (o.glow) { ctx.shadowColor = o.glow; ctx.shadowBlur = o.blur || 22; }
  if (!o.tint) drawFigure(fig, { alpha: o.alpha ?? 1, tint: FIG_OUTLINE_COLOR, outline: FIG_OUTLINE * (D3.noir ? Math.min(1, 4 / s) : 1) }); drawFigure(fig, { alpha: o.alpha ?? 1, tint: o.tint, eye: o.eye }); D3.pend = null; ctx.restore();
};
IK3.closeUp = (ch, s, th, pz, hx, hy, o = {}) => { const t = IK3.tips(ch, 0, 0, s, th, pz, o); const x = hx - t.head.x, y = hy - t.head.y; IK3.flat(ch, x, y, s, th, pz, { still: true, ...o }); return { x: hx, y: hy, r: t.head.r, ch, th, s, fx: x, fy: y }; };
// ...and at a place in the WORLD. yaw: which way they face (0 = right, a quarter turn = toward z). Their shadow falls on the ground at y = o.floor (null = none), their aura goes round them
IK3.act = (ch, p, s, yaw, pz, o = {}) => {
  const q = IK3.P(p); if (!q.on || q.x < -700 || q.x > W + 700) return null; const S = s * q.k, th = o.th ?? IK3.turn(yaw);
  if (o.floor !== null) IK3.shadow([p[0], o.floor ?? p[1], p[2]], 34 * s * (lookFor(ch, 0).scale || 1), (o.floor ?? p[1]) - p[1]); if (o.aura) IK3.aura(q.x, q.y, S, o.aura, -1); IK3.flat(ch, q.x, q.y, S, th, pz, o); if (o.aura) IK3.aura(q.x, q.y, S, o.aura, 1); return { x: q.x, y: q.y, s: S, th, k: q.k };
};
IK3.shadow = (p, r, up = 0, a = 0.34) => { const q = IK3.P(p); if (!q.on) return; const C = IK3.C, dip = clamp(Math.abs(nrm(sub(p, C.eye))[1]), 0.05, 1), k = clamp(1 - up / 500, 0, 1), R = r * q.k * (0.6 + 0.4 * k); if (k <= 0) return; ctx.fillStyle = `rgba(14,8,14,${a * k})`; ctx.beginPath(); ctx.ellipse(q.x, q.y, R, Math.max(1, R * dip), 0, 0, PI2); ctx.fill(); ctx.fillStyle = `rgba(14,8,14,${a * k * 0.4})`; ctx.beginPath(); ctx.ellipse(q.x, q.y, R * 1.4, Math.max(1, R * 1.4 * dip), 0, 0, PI2); ctx.fill(); };
// AN AURA THAT GOES ROUND THEM: tongues of ki standing in a ring, the far ones drawn behind them and the near ones, thinner, in front. half: -1 behind, 1 in front
const boltPics = new Map(), boltPic = col => { let c = boltPics.get(col); if (c) return c; c = document.createElement('canvas'); c.width = 16; c.height = 128; const g = c.getContext('2d'), r = g.createLinearGradient(0, 0, 0, 128), n = d3Col(col).map(v => Math.round(v * 255)).join(); for (const [k, q] of [[0, 0], [0.2, 0.05], [0.34, 0.16], [0.43, 0.4], [0.45, 1], [0.55, 1], [0.57, 0.4], [0.66, 0.16], [0.8, 0.05], [1, 0]]) r.addColorStop(k, `rgba(${n},${q})`); g.fillStyle = r; g.fillRect(0, 0, 16, 128); g.fillStyle = '#ffffff'; g.fillRect(0, 61.5, 16, 5); boltPics.set(col, c); return c; };
IK3.bolt = (x0, y0, x1, y1, col, w, seed, jag = 0.22) => {                          // lightning, each straight bit of it a ready-made glowing strip (one long jagged line across the screen, blurred, cost more than everything else in the shot)
  const n = 9, dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, P = boltPic(col); let a = [x0, y0]; for (let k = 1; k <= n; k++) { const u = k / n, j = k === n ? 0 : (ih(seed, k) - 0.5) * L * jag, b = [x0 + dx * u + nx * j, y0 + dy * u + ny * j], l = Math.hypot(b[0] - a[0], b[1] - a[1]); ctx.save(); ctx.translate(a[0], a[1]); ctx.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); ctx.drawImage(P, -w * 0.3, -w * 5, l + w * 0.6, w * 10); ctx.restore(); a = b; }
};
// one tongue of an aura as a picture (bow: how far it swells to the side), stretched and leaned to fit: thirty curves a fighter, all see-through, were the slowest thing on screen
const lickPics = new Map(), licks = (col, bow) => { const b = clamp(Math.round(bow * 2) / 2, -2.5, 2.5), k = col + b; let c = lickPics.get(k); if (c) return c; c = document.createElement('canvas'); c.width = 320; c.height = 430; const g = c.getContext('2d'), B = b * 40; g.translate(160, 400); g.fillStyle = col; g.beginPath(); g.moveTo(-40, 0); g.bezierCurveTo(B - 40, -140, -20, -248, 0, -400); g.bezierCurveTo(20, -248, B + 40, -140, 40, 0); g.quadraticCurveTo(0, 20, -40, 0); g.fill(); if (lickPics.size > 160) lickPics.clear(); lickPics.set(k, c); return c; };
IK3.aura = (x, y, s, o, half) => {
  const { col, a = 1, tall = 1, wide = 1, t = time, sparks = 12, bolts = 0, boltCol = '#ffffff', inner = '#fff6c2' } = o; if (a <= 0) return; const R = 37 * s * wide, Hh = 150 * s * tall, N = 15;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  if (half < 0) { FX3.glow(x, y - 55 * s, R * 2.5, Hh * 0.8, col, 0.5 * a); FX3.glow(x, y, R * 2.4, R * 0.75, col, 0.6 * a); }
  for (let ly = 0; ly < 2; ly++) for (let i = 0; i < N; i++) {
    const an = i / N * PI2 + t * (ly ? 1.1 : 0.7), z = Math.sin(an); if (z * half < 0) continue; const c = Math.cos(an), fl = 0.55 + 0.45 * Math.abs(Math.sin(t * (13 + ly * 4) + i * 2.3)), up = (1 - 0.34 * c * c) * fl, h = Hh * up * (ly ? 0.6 : 1) * (half > 0 ? 0.62 : 1), rr = R * (ly ? 0.86 : 1.12), w = rr * (0.26 + 0.1 * Math.sin(i * 1.7));
    const bx = x + c * rr, by = y + z * rr * 0.28 + 4 * s, tx = x + c * rr * (1.0 + 0.22 * Math.sin(t * 5 + i)); ctx.globalAlpha = Math.min(1, a) * (half < 0 ? 0.34 : 0.05 + 0.13 * c * c) * (ly ? 0.7 : 1); ctx.fillStyle = ly ? inner : col;
    const lean = tx - bx, P = licks(ly ? inner : col, (x + c * rr * 1.5 - bx - lean * 0.35) / w); ctx.save(); ctx.transform(w / 40, 0, -lean / 400, h / 400, bx, by); ctx.drawImage(P, -160, -400); ctx.restore();
  }
  for (let i = 0; i < sparks; i++) { const ph = (t * (0.9 + nz(i, 5) * 0.8) + nz(i, 9)) % 1, an = nz(i, 2) * PI2 + t * 3 + ph * 2, z = Math.sin(an); if (z * half < 0) continue; const q = (1 + z * 0.35) * s; ctx.globalAlpha = a * (1 - ph) * (half < 0 ? 0.7 : 1); ctx.fillStyle = i % 3 ? col : '#ffffff'; ctx.fillRect(x + Math.cos(an) * R * 1.25 - 1.5 * q, y + z * R * 0.3 - ph * Hh * 1.25 - 5 * q, 3 * q, 10 * q); }
  ctx.restore();
  for (let i = 0; i < bolts; i++) { const fr = Math.floor(t * 14 + i * 7); if (nz(fr, i) < 0.45 || (i % 2 ? 1 : -1) !== half) continue; const an = nz(fr, i + 3) * PI2; IK3.bolt(x + Math.cos(an) * R * 0.3, y - 60 * s + Math.sin(an) * R * 0.5, x + Math.cos(an) * R * 1.7, y - 60 * s + Math.sin(an) * R * 1.6, boltCol, 2.5 * Math.max(0.6, s), fr * 3 + i, 0.4); }
};
// glowing EYES: both of them, wherever the head's turned
IK3.eyes = (hd, col, a = 1, size = 1) => { if (a <= 0 || hd.ch === 'HUNTER' || hd.ch === 'SEVON') return; /* (those two never have eyes) */ const c = Math.cos(hd.th), n = Math.sin(hd.th), k = hd.r / 12; ctx.save(); for (const z of [-4.4, 4.4]) { const d = 11 * n + z * c; if (d < -1) continue; const x = hd.x + (11 * c - z * n) * k, y = hd.y + (-1.5 + d * 0.24) * k; FX3.glow(x, y, hd.r * 0.85 * size, hd.r * 0.6 * size, col, a); ctx.globalAlpha = Math.min(1, a); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(x, y, hd.r * 0.15 * size * (0.35 + 0.65 * Math.abs(n)), hd.r * 0.075 * size, 0, 0, PI2); ctx.fill(); } ctx.restore(); };

// ---- LIGHT AND MOTION IN THE WORLD ----
// a streak from a to b (world), its near end wider than its far one
IK3.trail = (a, b, w, col, al = 1) => { const p = IK3.P(a), q = IK3.P(b); if (!p.on || !q.on) return; const d = Math.hypot(q.x - p.x, q.y - p.y) || 1, nx = -(q.y - p.y) / d, ny = (q.x - p.x) / d; ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const [k, c, o] of [[1, col, 0.55], [0.6, col, 0.8], [0.24, '#ffffff', 0.95]]) { const g = ctx.createLinearGradient(p.x, p.y, q.x, q.y), n = d3Col(c).map(v => Math.round(v * 255)).join(); g.addColorStop(0, `rgba(${n},${o * al})`); g.addColorStop(1, `rgba(${n},0)`); ctx.fillStyle = g; const u = w * p.k * k / 2, v = w * q.k * k / 2; ctx.beginPath(); ctx.arc(p.x, p.y, u, Math.atan2(ny, nx), Math.atan2(ny, nx) + Math.PI); ctx.lineTo(q.x - nx * v, q.y - ny * v); ctx.lineTo(q.x + nx * v, q.y + ny * v); ctx.closePath(); ctx.fill(); } ctx.restore(); };
IK3.glow = (p, r, col, a = 1) => { const q = IK3.P(p); if (q.on) { FX3.glow(q.x, q.y, r * q.k * 1.4, r * q.k * 1.4, col, a); FX3.glow(q.x, q.y, r * q.k * 0.6, r * q.k * 0.6, '#ffffff', a * 0.8); } };
IK3.ring = (p, r, w, col, a) => { const q = IK3.P(p); if (!q.on || a <= 0 || r <= 0) return; const dip = clamp(Math.abs(nrm(sub(p, IK3.C.eye))[1]), 0.06, 1); FX3.ring3(q.x, q.y, r * q.k, r * q.k * dip, 0, w * q.k, col, a); };   // (lying flat on the ground)
// specks at different distances, streaming past
IK3.motes = (n, col, a, seed, v = [120, -30, 0], box = [1600, 900, 900], sz = 4, at = [0, -200, 0]) => { ctx.save(); ctx.fillStyle = col; for (let i = 0; i < n; i++) { const g = k => { const L = box[k], u = (nz(i, seed + k) * L + time * v[k] * (0.6 + 0.8 * nz(i, seed + 5))) % L; return at[k] + (u + L) % L - L / 2; }, q = IK3.P([g(0), g(1), g(2)]); if (!q.on || q.k > 9) continue; ctx.globalAlpha = a * clamp(q.k, 0.25, 1); const s = sz * q.k; ctx.fillRect(q.x - s / 2, q.y - s / 2, s, s); } ctx.restore(); };
// lines racing by in depth, toward us (v > 0) or away, round the middle of the view: the world going past
IK3.rush = (n, col, a, seed, v = 2600, len = 260, r = 520, w = 5) => { if (a <= 0) return; const C = IK3.C, D = 2600; ctx.save(); for (let i = 0; i < n; i++) { const an = nz(i, seed) * PI2, R = r * (0.35 + 1.1 * nz(i, seed + 1)), z = ((nz(i, seed + 2) * D - time * v) % D + D) % D + 20, at = q => add(add(add(C.eye, C.cf, q), C.cr, Math.cos(an) * R), C.cd, Math.sin(an) * R), p = IK3.P(at(z)), q = IK3.P(at(z + len)); if (!p.on || p.k > 12) continue; const d = Math.hypot(q.x - p.x, q.y - p.y) || 1, nx = -(q.y - p.y) / d, ny = (q.x - p.x) / d, u = w * Math.min(p.k, 4) / 2, k = w * q.k / 2; ctx.globalAlpha = a * clamp(1.4 - z / D, 0, 1); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(p.x - nx * u, p.y - ny * u); ctx.lineTo(p.x + nx * u, p.y + ny * u); ctx.lineTo(q.x + nx * k, q.y + ny * k); ctx.lineTo(q.x - nx * k, q.y - ny * k); ctx.fill(); } ctx.restore(); };
IK3.dust = (p, k, col = '#b9a893', n = 9) => { if (k <= 0 || k >= 1) return; ctx.save(); for (let i = 0; i < n; i++) { const an = i / n * PI2 + 0.4, d = 30 + 150 * iEase.out(k), q = IK3.P([p[0] + Math.cos(an) * d, p[1] - 10 - 40 * k * nz(i, 3), p[2] + Math.sin(an) * d]), r = (14 + 34 * k) * q.k; ctx.globalAlpha = 0.62 * (1 - k); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, PI2); ctx.fill(); ctx.globalAlpha = 0.13 * (1 - k); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(q.x - r * 0.25, q.y - r * 0.3, r * 0.6, 0, PI2); ctx.fill(); } ctx.restore(); };
// a slash with depth: the crescent lies on a tilted disc
IK3.slash = (x, y, r, a0, a1, col, a, face = 1, tip = 0.55, roll = -0.3) => { if (a <= 0) return; ctx.save(); ctx.translate(x, y); ctx.rotate(roll * face); ctx.scale(1, tip); ctx.globalCompositeOperation = 'lighter'; for (let i = 3; i > 0; i--) iSlash(0, i * r * 0.05, r * (1 - i * 0.03), a0, a1, col, a * 0.25, face); ctx.globalCompositeOperation = 'source-over'; iSlash(0, 0, r, a0, a1, col, a, face); ctx.restore(); };
// a DRAGON BALL you can see is round: glassy, its stars inside it, turning with it
IK3.dball = (x, y, r, n = 4, ry = 0, rx = 0, a = 1) => {
  if (a <= 0 || r < 0.5) return; ctx.save(); ctx.translate(x, y); FX3.glow(0, 0, r * 2.4, r * 2.4, '#ff9a1a', 0.7 * a); ctx.globalAlpha = a; const g = ctx.createRadialGradient(-r * 0.34, -r * 0.4, r * 0.08, 0, 0, r); g.addColorStop(0, '#fff3c2'); g.addColorStop(0.32, '#ffb640'); g.addColorStop(0.8, '#f07a00'); g.addColorStop(1, '#a84400'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, PI2); ctx.fill(); ctx.strokeStyle = '#4a1c00'; ctx.lineWidth = Math.max(1.5, r * 0.055); ctx.stroke();
  const S = n === 1 ? [[0, 0]] : Array.from({ length: n }, (_, k) => [Math.cos(k / n * PI2 - 1.57) * 0.4, Math.sin(k / n * PI2 - 1.57) * 0.4]), cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx), turn = ([u, v, w]) => { const X = u * cy + w * sy, Z0 = -u * sy + w * cy; return [X, v * cx - Z0 * sx, v * sx + Z0 * cx]; };
  const L = S.map(([u, v]) => { const w = Math.sqrt(1 - u * u - v * v) * 0.62, o = turn([u, v, w]); return { o, u, v, w }; }).sort((p, q) => p.o[2] - q.o[2]); for (const s of L) { ctx.globalAlpha = a * (s.o[2] > 0 ? 1 : 0.4); ctx.fillStyle = '#d4171f'; ctx.beginPath(); for (let k = 0; k < 10; k++) { const q = k % 2 ? 0.075 : 0.18, an = -Math.PI / 2 + k * Math.PI / 5, p = turn([s.u + Math.cos(an) * q, s.v + Math.sin(an) * q, s.w]); ctx.lineTo(p[0] * r, p[1] * r); } ctx.fill(); }
  ctx.globalAlpha = a; ctx.fillStyle = 'rgba(255,255,255,0.78)'; ctx.beginPath(); ctx.ellipse(-r * 0.38, -r * 0.46, r * 0.26, r * 0.12, -0.6, 0, PI2); ctx.fill(); ctx.strokeStyle = 'rgba(255,226,150,0.55)'; ctx.lineWidth = r * 0.06; ctx.beginPath(); ctx.arc(0, 0, r * 0.88, 0.35, 1.5); ctx.stroke(); ctx.restore();
};
// THE LOGO, SOLID: the title's own letters (exactly as they are), with sides going back into the picture. (vx, vy) = the way its back leans
const LG = { cv: null, side: null, ok: false };
function logoPics() { const f = document.fonts && document.fonts.check('70px "Permanent Marker"'); if (LG.cv && (LG.ok || !f)) return; LG.ok = !!f; const w = 1080, h = 480, mk = () => { const c = document.createElement('canvas'); c.width = w * 1.5; c.height = h * 1.5; return c; }; LG.cv = mk(); const c = LG.cv.getContext('2d'), c0 = ctx; c.scale(1.5, 1.5); ctx = c; try { iLogo(w / 2, h / 2, 1, 1, 1); } finally { ctx = c0; }
  LG.side = ['#2a0505', '#5a0d0d', '#8f1a14'].map(k => { const s = mk(), d = s.getContext('2d'); d.drawImage(LG.cv, 0, 0); d.globalCompositeOperation = 'source-atop'; d.fillStyle = k; d.fillRect(0, 0, s.width, s.height); return s; }); }
IK3.logo = (cx, cy, k, a = 1, vx = 0, vy = 0.6, deep = 1, yaw = 0) => { if (a <= 0 || k <= 0.01) return; logoPics(); const n = 16; ctx.save(); ctx.translate(cx, cy); ctx.transform(Math.cos(yaw), Math.sin(yaw) * 0.12, 0, 1, 0, 0); for (let i = n; i >= 0; i--) { const s = k * (1 - i * 0.0055 * deep), P = i ? LG.side[i === n ? 0 : i > 5 ? 1 : 2] : LG.cv; ctx.globalAlpha = a; ctx.drawImage(P, -540 * s + vx * i * 2.4 * k * deep, -240 * s + vy * i * 2.4 * k * deep, 1080 * s, 480 * s); } ctx.restore(); };

// ---- PLAYING ONE ----
// scenes: [from, to, draw(t, u, T)] - the same list an intro has always had. warm: things to make a bit at a time as it starts, so nothing hitches later
IK3.scene = (from, to, draw, flat) => [from, to, (t, u, T) => { if (!IK3.ok()) return flat(t, u, T); const t0 = time, f0 = R3.fast; time = T; D3.intro = true; IK3.jobs = []; try { draw(t, u, T); } finally { time = t0; R3.fast = f0; D3.intro = false; D3.pend = null; } if (IK3.todo.length) { const s = performance.now(); while (IK3.todo.length && performance.now() - s < 5) IK3.todo.shift()(); } }];
// GETTING READY: run a shot at time T without showing it, so whatever it needs is built (and on the graphics card) before it's wanted. A few ms at a time: over budget = carry on next frame
const LATER = {}, dryOn = new Set(); let dryCv = null;
IK3.ready = (draw, from, to, T) => function self() {
  const c0 = ctx, t0 = time, C0 = IK3.C, J0 = IK3.jobs, m0 = IK3.mesh, f0 = IK3.flat, s = performance.now(), over = () => { if (performance.now() - s > 4) throw LATER; };
  if (!dryCv) { dryCv = document.createElement('canvas'); dryCv.width = 512; dryCv.height = 288; /* (big enough to live on the graphics card: a tiny one drags every picture back off it) */ } ctx = dryCv.getContext('2d'); ctx.setTransform(0.03, 0, 0, 0.03, 0, 0); ctx.save(); IK3.jobs = []; IK3.dry = true; IK3.flat0 = f0; time = T; D3.intro = true;
  IK3.mesh = (k, make) => { const old = IK3.made.has(k), M = m0(k, make); if (!old) { up(IK3.gl, M); IK3.gl.bindVertexArray(null); over(); } return M; };
  IK3.flat = (ch, x, y, z, th, pz, o = {}) => { const k = [ch, o.hForm, o.lf, o.tf, o.max].join(); if (dryOn.has(k)) return; dryOn.add(k); f0(ch, x, y, z, th, pz, o); over(); };
  try { draw(T - from, (T - from) / (to - from), T); } catch (e) { if (e === LATER) IK3.todo.unshift(self); else console.warn('intro warm-up', e); }
  finally { IK3.dry = false; IK3.flat0 = null; ctx = c0; time = t0; IK3.C = C0; IK3.jobs = J0; IK3.mesh = m0; IK3.flat = f0; D3.intro = false; D3.pend = null; dryCv.width = 512; }
};
IK3.replace = (id, list, warm = []) => { const D = INTROS.find(d => d.id === id), old = D.scenes; D.scenes = list.map(([a, b, draw]) => { const q = old.find(s => s[0] <= a && s[1] > a); return IK3.scene(a, b, draw, (t, u, T) => q[2](T - q[0], (T - q[0]) / (q[1] - q[0]), T)); });
  const s0 = startIntro; startIntro = function (...a) { if (!a[1] || a[1] === D) IK3.ok(); /* (the graphics card gets ready BEFORE the song starts, not during it) */ const r = s0.apply(this, a); if (intro && intro.def === D && !D.warmed) { D.warmed = true; IK3.todo.push(...warm); } return r; }; };

// ---- GETTING READY ----
// The first time a computer draws each KIND of thing, its graphics driver stops to work out how (up to half a second, once ever, for each kind). In the
// middle of a song that's a freeze. So: just before the song starts, the moments that need something new are drawn behind a black screen, and waited for.
// It's 2-4 seconds the very first time and next to nothing after that (the driver remembers). The numbers are seconds into each intro, measured.
const PRIME = {
  soul: [0.09, 1.57, 1.78, 3.63, 3.93, 6.47, 6.66, 8.53, 8.75, 9.8, 10.55, 10.6, 10.74, 10.85, 11.32, 11.85, 16.31, 16.65, 16.72, 17.75, 18.37, 18.85, 20.9, 26.62, 26.82, 26.86, 41.52, 51.14, 51.65, 53.27, 53.73, 53.83, 59.54, 60.57, 64.05, 64.41, 65.95, 68.62, 74.42, 74.88, 75.4, 76.28],
  resonance: [0.62, 0.68, 1.56, 1.79, 2.48, 2.59, 2.92, 3.51, 3.66, 4.13, 10.23, 11.69, 11.84, 12, 14.01, 14.56, 15.53, 20.52, 20.89, 21.02, 22.98, 33.99, 37.04, 37.31, 45.63, 46.92, 48.49, 51.45, 52.08, 60.73, 67.48, 81.27, 81.65, 81.92],
  rockdragon: [0.38, 2.64, 8.71, 11.96, 14.49, 16.65, 17.93, 18.04, 28.53, 34.83, 35.34, 36.81, 44.92, 47.14, 47.91, 51.44, 53.69, 55.49, 56.401, 56.402, 56.404, 56.406, 56.41, 57.41, 60.03],
  theworld: [0.5, 0.56, 1.03, 1.08, 1.53, 1.58, 1.59, 1.75, 2.06, 2.15, 2.28, 2.39, 2.51, 3.37, 3.48, 4.53, 4.75, 6.93, 6.98, 7.44, 7.5, 8.28, 8.53, 11.91, 12.25, 25.22, 36.32, 36.34, 40.08, 40.2, 42.7, 44.53, 45.08, 45.33, 51.51, 51.7, 70.13, 70.67, 77.19, 77.45],
  bluebird: [0.23, 0.62, 1.85, 13.68, 14.13, 18.44, 18.5, 18.51, 25.13, 25.5, 26.02, 29.72, 36.03, 36.25, 36.66, 36.92, 37.28, 37.75, 39.13, 39.33, 49.03, 49.08, 54.33, 55.35],
  chala: [0.23, 1.15, 1.61, 2.52, 4.24, 8.78, 24.19, 28.66, 32.81, 33.88, 35.95, 46.63, 50.06, 51.08, 54.02, 54.04, 55.04, 64.08, 73.04, 77.84, 92.84, 93.74, 99.74],
  departure: [2.56, 2.67, 2.81, 3.83, 5.76, 6.17, 15.15, 15.51, 18.58, 18.88, 18.94, 35.51, 36.19, 36.53, 39.39, 39.63, 41.62, 41.81, 43.61, 53.65, 53.81, 61.12, 70.42, 71.06, 71.17],
  grandtour: [0.25, 4.06, 5.09, 6.274, 6.278, 6.282, 6.286, 6.29, 6.5, 8.49, 8.57, 9.85, 10.84, 12.03, 13.18, 14.97, 16.07, 17.88, 20.59, 21.84, 24.77, 38.04, 41.51, 42.92, 55.05, 58.36, 58.87, 59.56],
  thehero: [0.8, 1.6, 2.0, 3.6, 5.4, 6.4, 7.6, 8.5, 9.0, 9.6, 10.1, 11.7, 13.0, 14, 16.8, 17.2, 17.7, 18.3, 18.8, 19.6, 21, 22.5, 23.5, 24.3, 24.8, 25.9, 27, 27.8, 28.4, 29.1, 30.1, 30.7, 30.9, 31.8, 34.6, 35.2, 37.6, 38.9, 39.3, 39.9, 40.8, 42, 43.6, 44.3, 44.7, 44.9, 45.9, 46.7, 47.2, 48.7, 49.5, 50.4, 51.5, 52.5, 53.2, 54, 55.5, 55.9, 56.2, 56.7, 57.6, 58, 58.8, 59.4, 60, 60.6, 61.1, 61.9, 62.7, 63.2, 65, 66.6, 68.2, 69.5, 71, 72.4, 73.4, 75, 77, 77.7, 78.2, 79.5, 80.3, 81.2, 82, 82.2, 82.5, 83.2, 84.2, 86],
  tank: [0.63, 6.96, 9.75, 83.16],
  gurenge: [0.24, 10.8, 11.5, 18.35, 18.68, 26.21, 63.03, 66.23, 70.8, 75.3],
  hikari: [0.5, 2.2, 3.3, 5.3, 8.6, 13.25, 25.7, 29.5, 31.3, 33.4, 34.2, 36.42, 37.95, 38.15, 40.35, 42.9, 44.15, 44.9, 45.25, 47, 53.5, 57.5, 60.6, 66.8, 69.2, 71.7, 73, 74.4, 75.5, 76.85, 77.4, 80, 84.4, 86, 89.5, 92, 93.8, 95.05, 96.5, 99.8, 103, 108.5],
  go: [0.82, 6.03, 7.38, 8.74, 22.58, 29.46, 29.78, 43.54, 43.86, 55.06, 58.42, 58.58, 72.72, 74.58, 87.6],
};
let probe = null;
const settle = () => {                                                       // wait until the graphics card has really drawn what's on the screen
  const gl = IK3.gl; if (!gl || gl.isContextLost()) return; if (!probe || probe.gl !== gl) probe = { gl, tx: gl.createTexture(), fb: gl.createFramebuffer(), px: new Uint8Array(4) };
  gl.bindTexture(gl.TEXTURE_2D, probe.tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sctx.canvas); gl.bindFramebuffer(gl.FRAMEBUFFER, probe.fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, probe.tx, 0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, probe.px); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
};
const start0 = startIntro, update0 = introUpdate, draw0 = drawIntro, clearKeys = () => { for (const k in pressed) delete pressed[k]; mouse.click = mouse.right = mouse.moved = false; };
startIntro = function (from = 'boot', def = null) {
  if (intro || scene === 'fight' || !INTROS.length) return; const D = def || pickIntro(), list = PRIME[D.id];
  if (!list || D.primed || !IK3.ok()) return start0.call(this, from, D);
  D.primed = true; intro = { t: 0, el: null, ok: false, from, wait: 0, back: scene, def: D, prep: list.slice(), prepT: 0, prepN: 0 }; scene = 'intro'; menuTime = 0; introIdleT = 0; clearKeys();
};
introUpdate = function (dt) {
  const I = intro; if (!I || !I.prep) return update0(dt);
  I.prepT += dt; const devs = menuDevices(dt), skip = I.prepT > 0.25 && (devs.some(d => d.tap.ok || d.tap.start || d.tap.back || d.tap.alt || d.tap.esc || d.tap.pause) || mouse.click || Object.keys(pressed).length); clearKeys();
  if (skip) { I.def.primed = false; unlockAudio(); endIntro(); return; }
  if (!I.prep.length) { intro = null; scene = I.back; start0(I.from, I.def); }                // ready: now the song, from the top
};
drawIntro = function () {
  const I = intro; if (!I || !I.prep) return draw0();
  if (I.prepN++ > 1) { const s = performance.now(); try { while (I.prep.length && performance.now() - s < 24) { I.t = I.prep.shift(); I.ok = true; draw0(); settle(); } } catch (e) { console.warn('intro getting ready', e); I.prep.length = 0; } finally { I.t = 0; I.ok = false; } }   // (the first two frames just put the black screen up)
  withMenuDrawing(() => { iFill('#000000'); if (I.prepT < 0.4) return; ctx.save(); ctx.textAlign = 'right'; ctx.font = `20px ${CG_FONT}`; ctx.globalAlpha = 0.55; ctx.fillStyle = '#fff'; ctx.fillText('GETTING READY...', W - 24, H - 22); ctx.restore(); });
};
}
