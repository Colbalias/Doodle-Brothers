'use strict';
// ---------------- 3D FIGHTERS: COLBY + LANCE (the game's look; an intro only uses them once it's been rebuilt for it: see 50) ----------------
// The fight is still completely 2D: hitboxes, movement and poses don't know this exists. This only swaps how Colby is DRAWN:
// the pose's joint angles drive a real 3D body (capsules + spheres, flat cartoon shading, thick dark outline), drawn with WebGL
// into a small off-screen canvas and pasted where the flat drawing would have gone. Anyone else is drawn the old way.
// Body space: x = the way he faces, y = down, z = his right-hand side (toward the camera when he faces right).
const D3 = { on: true, ready: false,  /* ready: every 3D file has loaded (the game can start drawing before that) */ st: new WeakMap(), gl: null, dead: false, size: 1024, pend: null, n: 0,
  TURN: 0.45,          // how far he stands turned toward the camera (radians)
  TILT: 0.24,          // the camera looks down on him a little
  PERSP: 520,          // smaller = nearer things swell more
  MAX: 420 };          // most shapes in one figure
const D3_F = 16;       // numbers per shape: a.xyz ra | b.xyz rb | r g b outline | side.xyz flatten
const d3Buf = new Float32Array(D3.MAX * D3_F);

function d3Init() {
  const cv = document.createElement('canvas'); cv.width = cv.height = D3.size;
  const gl = cv.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, depth: true });
  if (!gl) { D3.dead = true; return false; }
  const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('3D shader: ' + gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, `#version 300 es
    layout(location=0) in vec4 d; layout(location=1) in vec4 A; layout(location=2) in vec4 B; layout(location=3) in vec4 C; layout(location=4) in vec4 S;
    uniform vec4 box; uniform float ol; out vec3 vN; out vec3 vC; out float vZ;
    void main() {
      vec3 ax = B.xyz - A.xyz; float L = length(ax);
      vec3 y = L > 0.001 ? ax / L : vec3(0., 1., 0.);
      vec3 u = normalize(abs(y.z) < 0.9 ? cross(y, vec3(0., 0., 1.)) : cross(y, vec3(1., 0., 0.))), v = cross(u, y);
      vec3 n = u * d.x + y * d.y + v * d.z, off = n * mix(A.w, B.w, d.w);
      if (S.w < 0.999 || S.w > 1.001) { off += S.xyz * (dot(off, S.xyz) * (S.w - 1.)); n = normalize(n + S.xyz * (dot(n, S.xyz) * (1. / S.w - 1.))); }
      vec3 p = mix(A.xyz, B.xyz, d.w) + off + n * ol * C.w;
      if (ol > 0.) p.z -= ol * 2. + 1.;                          // the outline: a fatter copy, set back behind the shape it belongs to
      vN = n; vC = C.rgb; vZ = p.z;
      gl_Position = vec4((p.x - box.x) / box.z, -(p.y - box.y) / box.w, -p.z / 400., 1.);
      if (ol > 0. && C.w <= 0.) gl_Position = vec4(2., 2., 2., 1.);
    }`));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `#version 300 es
    precision highp float; in vec3 vN; in vec3 vC; in float vZ; uniform vec4 flatC, nk; out vec4 o;
    vec3 inked(vec3 c, vec3 n) { return nk.w > 0. ? mix(c, c * 0.09 + vec3(0.012, 0.010, 0.022), nk.w * (1. - smoothstep(0.10, 0.14, dot(n, nk.xyz)))) : c; }   // (an intro's hard black shadows: see D3.noir)
    vec3 ink3(vec3 c, vec3 n) { float v = dot(n, nk.xyz) + (dot(c, vec3(0.3, 0.59, 0.11)) - 0.45) * 0.5; return v > 0.86 ? vec3(1.) : v > 0.42 ? flatC.rgb : vec3(0.02, 0.016, 0.03); }   // (an IMPACT FRAME: black, one colour, white - see 82)
    void main() {
      if (flatC.a > 1.5) { o = vec4(ink3(vC, normalize(vN)), 1.); return; }
      if (flatC.a > 0.) { o = vec4(flatC.rgb, 1.); return; }
      float l = dot(normalize(vN), normalize(vec3(-0.35, -0.72, 0.6)));
      float k = l > 0.12 ? 1. : 0.7;                              // two flat tones, like a cel
      k *= mix(1., 0.8, clamp((-vZ - 4.) / 26., 0., 1.));          // the far side sits a bit darker
      vec3 c = vC * k; if (l > 0.93) c = mix(c, vec3(1.), 0.22);
      o = vec4(inked(c, normalize(vN)), 1.);
    }`));
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('3D link: ' + gl.getProgramInfoLog(pr));
  // the one mesh: a round-ended tube (xyz = direction out from the core, w = which end)
  const N = 18, R = 5, V = [], I = [];
  for (let e = 0; e < 2; e++) for (let r = 0; r <= R; r++) {
    const a = e ? r / R * Math.PI / 2 : -Math.PI / 2 + r / R * Math.PI / 2;
    for (let i = 0; i < N; i++) { const t = i / N * Math.PI * 2; V.push(Math.cos(a) * Math.cos(t), Math.sin(a), Math.cos(a) * Math.sin(t), e); }
  }
  for (let r = 0; r < 2 * R + 1; r++) for (let i = 0; i < N; i++) { const a = r * N + i, b = r * N + (i + 1) % N; I.push(a, b, a + N, b, b + N, a + N); }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW);
  D3.ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, D3.ib); gl.bufferData(gl.ARRAY_BUFFER, d3Buf.byteLength, gl.DYNAMIC_DRAW);
  for (let k = 0; k < 4; k++) { gl.enableVertexAttribArray(k + 1); gl.vertexAttribPointer(k + 1, 4, gl.FLOAT, false, D3_F * 4, k * 16); gl.vertexAttribDivisor(k + 1, 1); }
  lhInit(gl, sh); if (typeof R3 !== 'undefined') R3.init(gl, sh); D3.pr = pr;
  gl.useProgram(pr); gl.enable(gl.DEPTH_TEST); gl.enable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0);
  D3.u = { box: gl.getUniformLocation(pr, 'box'), ol: gl.getUniformLocation(pr, 'ol'), flat: gl.getUniformLocation(pr, 'flatC'), nk: gl.getUniformLocation(pr, 'nk') };
  D3.idx = I.length; D3.cv = cv; D3.gl = gl;
  cv.addEventListener('webglcontextlost', () => { D3.gl = null; });   // (phones drop it now and then: built again on the next frame)
  return true;
}
const d3Cols = new Map(), d3Pc = document.createElement('canvas').getContext('2d');
function d3Col(c) {
  let q = d3Cols.get(c); if (q) return q;
  d3Pc.fillStyle = '#000'; d3Pc.fillStyle = c; const s = d3Pc.fillStyle;
  if (s[0] === '#') { const n = parseInt(s.slice(1), 16); q = [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; }
  else q = s.match(/[\d.]+/g).slice(0, 3).map(v => v / 255);
  if (d3Cols.size > 400) d3Cols.clear();
  d3Cols.set(c, q); return q;
}

// ---------------- COLBY'S HAIR ----------------
// Combed straight back off his forehead and tied low behind his head: a smooth cap ('slick' in lhMesh), a short, messy ponytail and a few
// loose strands over his brow. The tail and strands have WEIGHT: each bit trails a little later than the bit before it. Drawing only.
const HR = { K: 6, T: [-0.94, 0.342, 0], C: 10, R: 12, tail: null };                   // links that move | where it's tied (a direction from the middle of his head) | mesh: round each lock, along it
function hrTick(f, s, dt) {
  const pz = f.disp, S = (f.look.scale || 1) * (f.sizeMul || 1), th = s.base + s.off, cs = Math.cos(pz.spin || 0), sn = Math.sin(pz.spin || 0), hipY = -(LEG_UP + LEG_LOW - 1) - pz.bob * LEG_SCALE;
  const lx = Math.sin(pz.lean) * (TORSO + NECK) * Math.cos(th), ly = -Math.cos(pz.lean) * TORSO - NECK, X = f.x / S + lx * cs - ly * sn, Y = f.y / S + lx * sn + ly * cs + hipY, K = HR.K;
  const h = s.hair || (s.hair = { x: X, y: Y, vx: 0, vy: 0, fl: 0, ph: 0, o: new Float32Array(K * 6) });   // (o = for each row: sideways, up/down and twist, and how fast each is changing)
  if (!(dt > 0)) return;
  const e = 1 - Math.exp(-dt * 22); h.vx += (clamp((X - h.x) / dt, -1500, 1500) - h.vx) * e; h.vy += (clamp((Y - h.y) / dt, -1500, 1500) - h.vy) * e; h.x = X; h.y = Y;
  h.fl += (Math.min(1, Math.abs(s.w) / 22) - h.fl) * (1 - Math.exp(-dt * 9));
  h.ph += dt * 15; const rp = Math.min(1, Math.hypot(h.vx, h.vy) / 700);                 // (the ripple running down it when he's moving fast)
  const N = Math.ceil(dt / 0.009), d = dt / N, tx = -46 * Math.tanh(h.vx / 620), ty = -h.vy > 0 ? 5 * Math.tanh(-h.vy / 700) : -34 * Math.tanh(h.vy / 1100), tw = -1.25 * Math.tanh(s.w / 14);
  for (let it = 0; it < N; it++) for (let k = 0; k < K; k++) {
    const u = (k + 1) / K, w = lerp(24, 11, u), b = k * 6, g = Math.pow(u, 1.25);
    for (let j = 0; j < 3; j++) { const T = [tx, ty + Math.sin(h.ph - u * 4.5) * 7 * rp, tw][j] * g; h.o[b + j + 3] += ((T - h.o[b + j]) * w * w - h.o[b + j + 3] * w * 1.15) * d; h.o[b + j] += h.o[b + j + 3] * d; }
  }
}
const hrSnap = s => s.hair ? { fl: s.hair.fl, o: new Float32Array(s.hair.o) } : null;
// each lock: where it goes from the tie (or, for a loose strand, root / bend / tip from the middle of his head), how thick, how far it moves
const HR_LOCKS = [
  { p: [[0, 0, 0], [-9, -2, 0], [-12, 9, 0], [-9.5, 25, 0]], w: 3.9, mv: 0.5 },
  { p: [[0, 0, 1.2], [-8, -1, 3], [-10.5, 9, 4.6], [-8, 21, 6.5]], w: 3.2, mv: 0.5 },
  { p: [[0, 0, -1.2], [-8, -1, -3], [-10.5, 9, -4.6], [-8, 21, -6.5]], w: 3.2, mv: 0.5 },
  { p: [[0, -0.8, 0.6], [-9.5, -5, 1.6], [-16, 3, 2.6], [-19, 16, 3.6]], w: 2.9, mv: 0.55 },
  { p: [[0, -0.8, -0.8], [-9.5, -5.5, -2], [-15.5, 1, -3.6], [-21, 9, -5]], w: 2.5, mv: 0.55 },
  { p: [[0, -1, 0], [-7, -7, 0.6], [-14, -7.5, 1], [-20.5, -2, 1.6]], w: 1.9, mv: 0.6 },                                    // (the odd bits that stick out)
  { p: [[0, 0.8, 0], [-5, 2.5, 0.6], [-7, 10, 1], [-4, 18, 1.6]], w: 2.6, mv: 0.4 },
  { p: [[8.8, -9, 2.4], [12.6, -10.4, 3.6], [15.6, -4, 5.6], [12.6, 6, 7.6]], w: 0.95, mv: 0.16, lo: 1 },                       // loose strands: two over his brow...
  { p: [[8.8, -9.2, 0.6], [12.4, -10.4, 0], [15, -6, -2.4], [14.4, 0.5, -4.4]], w: 0.7, mv: 0.16, lo: 1 },
  { p: [[4.6, -4.5, 11.4], [7.5, -1, 12.8], [7, 5, 12.6], [5, 11.5, 11]], w: 0.85, mv: 0.14, lo: 1 },                       // ...and one by each ear
  { p: [[4.6, -4.5, -11.4], [7.5, -1, -12.8], [7, 5, -12.6], [5, 11.5, -11]], w: 0.85, mv: 0.14, lo: 1 }];
function hrTail(head, rot0, h, lean, spin, put) {                                      // head = the middle of his head (already turned), rot0 = turns a body-space direction, put = body -> picture
  const { K, C, R, T } = HR, n = HR_LOCKS.length; let M = HR.tail;
  if (!M) {
    const I = []; for (let l = 0; l < n; l++) for (let i = 0; i < C; i++) for (let r = 0; r < R; r++) { const k = (l * (C + 1) + i) * (R + 1) + r, m = k + R + 1; I.push(k, m, k + 1, m, m + 1, k + 1); }
    M = HR.tail = { I: new Uint16Array(I), out: new Float32Array(n * (C + 1) * (R + 1) * LNH_F), vao: null, vb: null, gl: null };
  }
  const O = M.out, L = Math.max(0, lean) * 0.7, cl = Math.cos(L), sl = Math.sin(L), fw = rot0([1, 0, 0]), fl = h ? h.fl : 0, up = (1 - Math.cos(spin)) * 0.5, P = [];
  HR_LOCKS.forEach((q, l) => {
    const B = q.p; let len = 0; P.length = 0;
    for (let r = 0; r <= R; r++) {
      const u = r / R, v = 1 - u, a = v * v * v, b = 3 * v * v * u, c = 3 * v * u * u, d = u * u * u; let x = a * B[0][0] + b * B[1][0] + c * B[2][0] + d * B[3][0], y = a * B[0][1] + b * B[1][1] + c * B[2][1] + d * B[3][1], z = a * B[0][2] + b * B[1][2] + c * B[2][2] + d * B[3][2];
      const g = u * K, k = Math.min(K - 1, g | 0), m = (j) => h ? lerp(k ? h.o[(k - 1) * 6 + j] : 0, h.o[k * 6 + j], g - k) * q.mv : 0; let e = [x, y, z];
      if (!q.lo) {                                                                     // the tail: pivots at the tie, flung out in a spin
        const t = m(2) * 0.9, ct = Math.cos(t), st = Math.sin(t), f = 1 + fl * u * 0.7; y *= 1 - fl * 0.6 * u;
        const X = (x * ct - z * st) * f, Z = (x * st + z * ct) * f; e = [X * cl - y * sl + T[0] * 14.6, y * cl + X * sl + T[1] * 14.6, Z];
      }
      e = rot0(e); let ox = m(0), oy = m(1); if (!q.lo) { const w = ox * fw[0] + oy * fw[1] - 3 * u; if (w > 0) { ox -= w * fw[0]; oy -= w * fw[1]; } oy += up * u * 26; } else oy += up * u * u * 9;   // (never blown forward through him; upside down, it falls)
      e[0] += ox; e[1] += oy; P.push(e);
    }
    for (let r = 1; r <= R; r++) { const u0 = (r - 1) / R, u = r / R, bz = (j, t) => { const v = 1 - t; return v * v * v * B[0][j] + 3 * v * v * t * B[1][j] + 3 * v * t * t * B[2][j] + t * t * t * B[3][j]; }; len = Math.hypot(bz(0, u) - bz(0, u0), bz(1, u) - bz(1, u0), bz(2, u) - bz(2, u0));
      const a = P[r - 1], b = P[r], w = r > 1 && P.o ? P.o : P[r - 1], X = b[0] - w[0], Y = b[1] - w[1], Z = b[2] - w[2], g = len / (Math.hypot(X, Y, Z) || 1); P.o = [b[0], b[1], b[2]]; P[r] = [a[0] + X * g, a[1] + Y * g, a[2] + Z * g]; }   // (hair doesn't stretch)
    P.o = null; let ref = null;
    for (let r = 0; r <= R; r++) {
      const A = P[Math.max(0, r - 1)], D = P[Math.min(R, r + 1)], u = r / R; let t = [D[0] - A[0], D[1] - A[1], D[2] - A[2]]; const tl = Math.hypot(...t) || 1; t = t.map(v => v / tl);
      if (!ref) ref = Math.abs(t[2]) < 0.8 ? [0, 0, 1] : [1, 0, 0]; const dt = ref[0] * t[0] + ref[1] * t[1] + ref[2] * t[2]; let e = ref.map((v, j) => v - dt * t[j]); const el = Math.hypot(...e) || 1; e = ref = e.map(v => v / el);
      const f = [t[1] * e[2] - t[2] * e[1], t[2] * e[0] - t[0] * e[2], t[0] * e[1] - t[1] * e[0]], w = q.lo ? q.w * Math.pow(1 - u, 0.6) + 0.05 : q.w * (0.5 + 1.5 * u) * Math.pow(1 - u, 0.8) + 0.05, ol = q.lo ? 0.4 : 0.8;
      for (let i = 0; i <= C; i++) {
        const a = i / C * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), nx = e[0] * ca + f[0] * sa, ny = e[1] * ca + f[1] * sa, nz = e[2] * ca + f[2] * sa, o = ((l * (C + 1) + i) * (R + 1) + r) * LNH_F;
        put(O, o, P[r][0] + nx * w + head[0], P[r][1] + ny * w + head[1], P[r][2] + nz * w + head[2]); O[o + 3] = nx; O[o + 4] = ny; O[o + 5] = nz; O[o + 6] = nx * ol; O[o + 7] = ny * ol; O[o + 8] = nz * ol; O[o + 9] = i / C + l * 0.37; O[o + 10] = 2 + u;
      }
    }
  });
  return M;
}

// ---- LANCE'S HAIR (and the combed-back part of Colby's): smooth solid shapes that never change, worked out once in head space (x = the way he faces, y down) and then just turned with his head ----
const LNH = { pr: null, u: null, made: new Map() }, LNH_F = 11;                         // numbers per point: xyz | normal | which way the outline grows | u v
const hrCat = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
function lhMesh(kind) {                                                             // 'bowl' = the bowl cut, 'ss1' / 'ss2' = Super Saiyan
  let M = LNH.made.get(kind); if (M) return M;
  const V = [], I = [], grid = (cols, rows, at, uv, ol) => {                        // a sheet rolled round into a tube: at(i, r) = a point on it
    const o = V.length / LNH_F, P = []; for (let i = 0; i < cols; i++) for (let r = 0; r <= rows; r++) P.push(at(i, r));
    const g = (i, r) => P[((i + cols) % cols) * (rows + 1) + clamp(r, 0, rows)];
    for (let i = 0; i <= cols; i++) for (let r = 0; r <= rows; r++) {
      const rr = clamp(r, 1, rows - 1), A = g(i - 1, rr), B = g(i + 1, rr), C = g(i, r - 1), D = g(i, r + 1), p = g(i, r), a = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], b = [D[0] - C[0], D[1] - C[1], D[2] - C[2]];
      let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; const l = Math.hypot(...n) || 1; n = n.map(v => v / l);
      let c = [0, 0, 0]; for (let k = 0; k < cols; k += cols >> 2) { const q = g(k, rr); c = c.map((v, j) => v + q[j] / 4); } if (kind === 'bowl' || kind === 'slick') c = [0, 0, 0];
      const q = g(i, rr); if (n[0] * (q[0] - c[0]) + n[1] * (q[1] - c[1]) + n[2] * (q[2] - c[2]) < 0) n = n.map(v => -v);
      if (kind === 'bowl' && r === 0) n = [0, -1, 0]; if (kind === 'slick' && r === 0) n = [...HR.T];
      V.push(...p, ...n, ...n.map(v => v * ol), ...uv(i, r));
      if (i < cols && r < rows) { const k = o + i * (rows + 1) + r, m = k + rows + 1; I.push(k, m, k + 1, m, m + 1, k + 1); }
    }
  };
  if (kind === 'bowl') {
    // a full, rounded mop: widest just over the ears, tucking back in at an even rim - level across his brow, a little longer round the back - that ends in soft, broad locks
    const N = 15, C = N * 10, R = 22, S = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
    grid(C, R, (i, r) => {
      const az = i / C * Math.PI * 2, b = (1 - Math.cos(az)) / 2, x = i / C * N, k = Math.floor(x), h = hash(k * 3.7 + 1.3), f = Math.pow(Math.abs(Math.sin((x - k) * Math.PI)), 0.55);
      const low = lerp(4.2, -1.6, S(b / 0.5)) - 6.4 * S((b - 0.45) / 0.55) - f * (1.4 + h * 1.2), hs = Math.max(1.6, low + 3.4), t = r / R, wd = 15.3 + 0.35 * f;
      let ho, y; if (t < 0.7) { const a = t / 0.7 * Math.PI / 2; ho = wd * Math.pow(Math.sin(a), 0.94); y = hs + (15.6 - hs) * Math.cos(a); } else { const u = (t - 0.7) / 0.3; ho = wd - 1.9 * u * u; y = lerp(hs, low, u); }
      return [ho * Math.cos(az) - 0.7, -y, ho * Math.sin(az) * 0.98];
    }, (i, r) => [i / C * N, r / R], 1);
  } else if (kind === 'slick') {
    // Colby's: every hair runs from his hairline straight to the tie. The hairline (how far from the tie it starts, going round from the top of his
    // head to the nape): a soft peak in the middle, higher at the temples, down past his ear in a short sideburn, then round behind it
    const H = [[0, 163], [10, 158], [32, 146], [50, 137], [66, 127], [82, 117], [97, 111], [107, 101], [116, 74], [128, 44], [150, 29], [180, 24]], C = 120, R = 26, T = HR.T, U = [-T[1], T[0], 0];
    const line = a => { let k = 0; while (k < H.length - 2 && a > H[k + 1][0]) k++; const u = (a - H[k][0]) / (H[k + 1][0] - H[k][0]), g = j => H[clamp(j, 0, H.length - 1)][1]; return hrCat(k ? g(k - 1) : H[1][1], g(k), g(k + 1), g(k + 2), u) * Math.PI / 180; };
    grid(C, R, (i, r) => {
      const a = i / C * Math.PI * 2, d = Math.min(a, Math.PI * 2 - a) * 180 / Math.PI, v = r / R, ph = Math.max(0.02, line(d) * v), sp = Math.sin(ph), cp = Math.cos(ph), top = Math.max(0, Math.cos(a));
      const comb = Math.sin(a * 22 + Math.sin(a * 3)) * 0.07 * Math.min(1, v * 4) * Math.min(1, (1 - v) * 6), rr = 13.1 + 0.9 * Math.pow(Math.sin(Math.PI * Math.pow(v, 1.5)), 0.7) * (0.4 + 0.6 * top) + 1.7 * Math.exp(-ph * ph * 14) - 0.5 * Math.pow(v, 12) + comb;
      return [0, 1, 2].map(j => (T[j] * cp + (U[j] * Math.cos(a) + (j === 2 ? Math.sin(a) : 0)) * sp) * rr - (j ? 0 : 0.4));
    }, (i, r) => [i / C, r / R], 1);
  } else {
    // flame-shaped spikes, each one long smooth curve: out of the scalp, then bending to the flow (up and back)
    const two = kind === 'ss2', L = two ? 1.12 : 0.95, C = 20, R = 20, spike = (root, tip, w, tone, mid) => {
      const T = mid ? tip : [tip[0] * L, tip[1] * L, tip[2] * (two ? 0.85 : 1)], M = mid || [root[0] * 1.55 + (T[0] - root[0]) * 0.22, root[1] * 1.55 + (T[1] - root[1]) * 0.26, root[2] * 1.5 + (T[2] - root[2]) * 0.2];
      const at = u => [0, 1, 2].map(j => (1 - u) * (1 - u) * root[j] + 2 * u * (1 - u) * M[j] + u * u * T[j]), dir = u => { const d = [0, 1, 2].map(j => (1 - u) * (M[j] - root[j]) + u * (T[j] - M[j])), l = Math.hypot(...d) || 1; return d.map(v => v / l); };
      const ref = Math.abs(dir(0.5)[2]) < 0.8 ? [0, 0, 1] : [1, 0, 0];
      grid(C, R, (i, r) => {
        const u = r / R, a = i / C * Math.PI * 2, d = dir(u), p = at(u); let e = [d[1] * ref[2] - d[2] * ref[1], d[2] * ref[0] - d[0] * ref[2], d[0] * ref[1] - d[1] * ref[0]]; const l = Math.hypot(...e) || 1; e = e.map(v => v / l);
        const g = [e[1] * d[2] - e[2] * d[1], e[2] * d[0] - e[0] * d[2], e[0] * d[1] - e[1] * d[0]], q = w * (1 - u) * (1 + 0.95 * u) + 0.02; return p.map((v, j) => v + (e[j] * Math.cos(a) + g[j] * Math.sin(a)) * q);
      }, (i, r) => [tone, r / R], 0.8);
    };
    grid(60, 16, (i, r) => { const az = i / 60 * Math.PI * 2, b = (1 - Math.cos(az)) / 2, low = lerp(5.2, -7.5, b * b * (3 - 2 * b)), e = lerp(Math.PI / 2, Math.asin(low / 13.1), r / 16); return [13.1 * Math.cos(e) * Math.cos(az) - 0.4, -13.1 * Math.sin(e), 13.1 * Math.cos(e) * Math.sin(az)]; }, () => [0.8, 0.5], 0.5);   // his scalp: a clean hairline
    [[[-9, 1, 0], [-25, -8, 0]], [[-10, -5, -5], [-28, -19, -9]], [[-10, -5, 5], [-28, -19, 9]]].forEach(([r, t]) => spike(r, t, 6.8, 0));                                  // low at the back
    [[[-6, -9, 0], [-24, -40, 0], 8.4, 1], [[-3, -8, -8], [-17, -36, -13], 7.8, 0.6], [[-3, -8, 8], [-17, -36, 13], 7.8, 0.6], [[-7, -3, -9], [-23, -18, -19], 6.6, 0.15], [[-7, -3, 9], [-23, -18, 19], 6.6, 0.15]].forEach(q => spike(...q));
    [[[0, -11, 0], [-8, -46, 0], 8, 0.8], [[4, -9, -5], [1, -34, -9], 6.8, 1.1], [[4, -9, 5], [1, -34, 9], 6.8, 1.1], [[7, -8, 0], [9, -30, 0], 5.8, 1.25]].forEach(q => spike(...q));   // the crown
    (two ? [[[9, -9, 2], [16.5, 6, 3], 3.2]] : [[[9, -9, -4], [14.5, 2.5, -6.5], 2.9], [[9.5, -9, 0.5], [16.5, 4.5, 0.5], 3], [[9, -9, 5], [14.5, 2, 7.5], 2.9]]).forEach(([r, t, w]) => spike(r, t, w, 2, [t[0] + 1.5, r[1] - 1, (r[2] + t[2]) / 2]));   // forelocks
  }
  M = { V: new Float32Array(V), I: new Uint16Array(I), out: new Float32Array(V.length), vao: null, vb: null, gl: null }; M.out.set(M.V); LNH.made.set(kind, M); return M;
}
function lhPlace(M, head, rot0, put) {                                              // turn it with his head
  const V = M.V, O = M.out, A = rot0([1, 0, 0]), B = rot0([0, 1, 0]), C = rot0([0, 0, 1]), a0 = A[0], a1 = A[1], a2 = A[2], b0 = B[0], b1 = B[1], b2 = B[2], c0 = C[0], c1 = C[1], c2 = C[2], hx = head[0], hy = head[1], hz = head[2];
  for (let w = 0; w < V.length; w += LNH_F) {
    const x = V[w], y = V[w + 1], z = V[w + 2], p = V[w + 3], q = V[w + 4], r = V[w + 5], e = V[w + 6], f = V[w + 7], g = V[w + 8], k = Math.sqrt(e * e + f * f + g * g), nx = a0 * p + b0 * q + c0 * r, ny = a1 * p + b1 * q + c1 * r, nz = a2 * p + b2 * q + c2 * r;
    put(O, w, a0 * x + b0 * y + c0 * z + hx, a1 * x + b1 * y + c1 * z + hy, a2 * x + b2 * y + c2 * z + hz); O[w + 3] = nx; O[w + 4] = ny; O[w + 5] = nz; O[w + 6] = nx * k; O[w + 7] = ny * k; O[w + 8] = nz * k;
  }
}
function lhInit(gl, sh) {
  const pr = LNH.pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, `#version 300 es
    layout(location=0) in vec3 p0; layout(location=1) in vec3 n; layout(location=2) in vec3 e; layout(location=3) in vec2 uv;
    uniform vec4 box; uniform float ol; uniform highp float bowl; out vec3 vN; out vec2 vU; out float vZ;
    void main() { vec3 p = p0 + e * ol; if (ol > 0.) p.z -= ol * 2. + 1. + min(bowl, 1.) * 22. * max(0., -n.y); vN = n; vU = uv; vZ = p.z; gl_Position = vec4((p.x - box.x) / box.z, -(p.y - box.y) / box.w, -p.z / 400., 1.); }`));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `#version 300 es
    precision highp float; in vec3 vN; in vec2 vU; in float vZ; uniform vec4 flatC, nk; uniform vec3 col; uniform highp float bowl; out vec4 o;
    vec3 inked(vec3 c, vec3 n) { return nk.w > 0. ? mix(c, c * 0.09 + vec3(0.012, 0.010, 0.022), nk.w * (1. - smoothstep(0.10, 0.14, dot(n, nk.xyz)))) : c; }
    vec3 ink3(vec3 c, vec3 n) { float v = dot(n, nk.xyz) + (dot(c, vec3(0.3, 0.59, 0.11)) - 0.45) * 0.5; return v > 0.86 ? vec3(1.) : v > 0.42 ? flatC.rgb : vec3(0.02, 0.016, 0.03); }   // (an IMPACT FRAME: black, one colour, white - see 82)
    void hair();
    void main() { hair(); if (flatC.a <= 0.) o.rgb = inked(o.rgb, normalize(vN)); }
    void hair() {
      if (flatC.a > 1.5) { o = vec4(ink3(col, normalize(vN)), 1.); return; }
      if (flatC.a > 0.) { o = vec4(flatC.rgb, 1.); return; }
      vec3 n = normalize(vN); float v = vU.y, l = dot(n, normalize(vec3(-0.35, -0.72, 0.6))); vec3 c;
      if (bowl > 1.5) {                                                                    // Colby's, combed back
        vec3 lite = min(vec3(1.), col * 1.32 + 0.07), dark = col * vec3(0.7, 0.66, 0.68); float a = vU.x * 6.28318;
        c = mix(dark, col, smoothstep(-0.12, 0.2, l));
        if (v < 1.5) {
          float s = sin(a * 22. + sin(a * 3.) + 1.57), f = sin(a * 57. + sin(v * 5.) * 0.8), m = smoothstep(0.05, 0.25, v);
          c = mix(c, c * 0.88, m * smoothstep(0.9, 0.99, s)); c = mix(c, c * 0.94, m * smoothstep(0.92, 0.99, f));   // comb lines, all running back to the tie
          float b = abs(v - 0.7 - 0.012 * sin(a * 22.)); c = mix(c, lite, 0.75 * (1. - smoothstep(0.035, 0.06, b)) * smoothstep(0.3, 0.6, l));   // the shine
          c *= mix(1., 0.72, smoothstep(0.955, 0.985, v));                                  // a crisp edge where it leaves his skin
        } else {
          float u = v - 2., s = sin(a * 3.); c = mix(c, c * 0.82, smoothstep(0.8, 0.95, s) * smoothstep(0.1, 0.3, u));
          c = mix(c, lite, 0.6 * smoothstep(0.55, 0.75, l) * (1. - smoothstep(0.06, 0.12, abs(u - 0.32)))); c *= mix(0.78, 1., smoothstep(0., 0.2, u));
        }
      } else if (bowl > 0.5) {
        if (dot(n, vec3(0., -0.24, 1.)) < -0.04) { o = vec4(col * 0.6, 1.); return; }                              // under the rim, inside
        c = mix(col * vec3(0.86, 0.78, 0.72), col, smoothstep(-0.12, 0.16, l));             // one soft shadow
        float d = abs(fract(vU.x + 0.5) - 0.5), w = 0.055 * smoothstep(0.42, 1., v);        // the partings between the locks, fading out toward the crown
        c = mix(c, c * vec3(0.8, 0.72, 0.66), (1. - smoothstep(w * 0.5, w + 0.015, d)) * smoothstep(0.42, 0.62, v));
        c *= mix(1., 0.9, smoothstep(0.86, 1., v));
        float b = abs(v - 0.4 - 0.014 * cos(vU.x * 6.28318)); c = mix(c, vec3(1.), 0.42 * (1. - smoothstep(0.025, 0.06, b)) * smoothstep(0.25, 0.6, l));   // a clean ring of shine
      } else {
        float t = vU.x; vec3 deep = col * vec3(0.86, 0.72, 0.36), lite = mix(col, vec3(1.), 0.42), base = t < 1. ? mix(deep, col, t) : mix(col, lite, min(1., t - 1.));
        base = mix(base * vec3(0.95, 0.88, 0.75), base, smoothstep(0., 0.45, v));           // deeper at the roots...
        base = mix(base, lite, 0.3 * smoothstep(0.55, 1., v));                              // ...glowing at the tips
        c = mix(base * vec3(0.9, 0.76, 0.52), base, smoothstep(-0.35, 0.4, l));
        c = mix(c, vec3(1., 0.98, 0.84), 0.45 * smoothstep(0.8, 0.99, l));
      }
      o = vec4(c, 1.);
    }`));
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('Lance hair link: ' + gl.getProgramInfoLog(pr));
  LNH.u = {}; for (const [k, n] of [['box', 'box'], ['ol', 'ol'], ['flat', 'flatC'], ['col', 'col'], ['bowl', 'bowl'], ['nk', 'nk']]) LNH.u[k] = gl.getUniformLocation(pr, n);
}
function lhUpload(gl, M) {
  if (M.gl !== gl) {
    M.gl = gl; M.vao = gl.createVertexArray(); gl.bindVertexArray(M.vao); M.vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, M.vb); gl.bufferData(gl.ARRAY_BUFFER, M.out.byteLength, gl.DYNAMIC_DRAW);
    [[3, 0], [3, 12], [3, 24], [2, 36]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 44, o); });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, M.I, gl.STATIC_DRAW); gl.bindVertexArray(null);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, M.vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, M.out);
}

// ---- how he's turned (worked out as his pose ticks; only ever used for drawing) ----
const D3_SPINS = { 'Spinning Hook Kick': 1, 'Whirling Backfist': 1, 'Whirling Back Kick': 1, 'Aura Whirl Kick': 1, 'Aura Whirl Launcher': 1 };           // moves CALLED spins that never really turned: whole turns from wind-up to hit
const d3Wrap = a => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
function d3Tick(f, dt) {
  const pz = f.disp; if (!pz) return;
  let s = D3.st.get(f); const want = f.face > 0 ? D3.TURN : Math.PI - D3.TURN, who = d3Who(f.look);       // (turning round goes past the camera)
  // (someone else was in this player's slot before: start clean. Their standing pose used to stay on - Colby's legs were stuck in it for the whole match)
  if (!s || s.who !== who) D3.st.set(f, s = { who, base: want, off: 0, spin: false, k: 0, tx: 1, w: 0, scYaw: null });
  const a = f.action, m = a && a.type === 'attack' ? a.move : null, was = s.base + s.off;
  s.base += (want - s.base) * (1 - Math.exp(-dt * 16));
  let off = null; s.scYaw = null;
  if (pz.turn && pz.sc) {                               // the scythe whips round him: his whole body goes with it
    s.k = Math.min(1, s.k + dt / 0.06); off = pz.sc.yaw * s.k; s.scYaw = pz.sc.yaw * (1 - s.k);
  } else {
    s.k = 0;
    if (m && a.spun !== undefined && a.phase === 'active') off = a.spun;             // (a move that keeps count of its own turns: HAILIE's Tornado Spin)
    else if (m && m.mirrorSpin && a.phase === 'active') { const T = Math.max(1, Math.round(m.active / 0.2)); off = clamp(a.t / (m.active * (m.kickPath && m.spinBy || 1)), 0, 1) * T * Math.PI * 2; if (m.kickPath) off -= 0.45 * Math.sin(off); }
    else if (m && D3_SPINS[m.name] && (a.phase === 'startup' || a.phase === 'active')) {
      const k = clamp((a.phase === 'startup' ? a.t : m.startup + a.t) / (m.startup + m.active * (m.spinBy || 0.6)), 0, 1); off = D3_SPINS[m.name] * Math.PI * 2 * k;
    } else if (pz.turnX !== undefined && (pz.turnX !== 1 || s.spin)) {   // (turnX = the cosine of his turn: which half he's in comes from whether it's falling or rising)
      const c = Math.acos(clamp(pz.turnX, -1, 1)); if (pz.turnX !== s.tx) s.rise = pz.turnX > s.tx; off = s.rise ? Math.PI * 2 - c : c;
    }
    s.tx = pz.turnX !== undefined ? pz.turnX : 1;
  }
  if (off === null) { if (s.spin) s.base += d3Wrap(s.off); s.off = 0; s.spin = false; }     // (a spin that ends part-way round: he eases the rest)
  else { s.off = off; s.spin = true; }
  if (dt > 0) s.w += (clamp(d3Wrap(s.base + s.off - was) / dt, -40, 40) - s.w) * (1 - Math.exp(-dt * 14));
  if (f.look.lee) hrTick(f, s, dt);
  else if (d3Who(f.look) !== 'lance') R3.tick(f, s, dt);
  else {                                                                             // LANCE: how much he stands up out of his flat pose's deep lunge (not when he's really crouching, or sinking into a beam)
    const a = f.action, up = f.ground && !f.crouching && (!a || (a.type === 'attack' && (!/anged/.test(a.key || '') || (a.phase !== 'startup' && a.phase !== 'active')))) ? 1 : 0; s.up = s.up === undefined ? up : s.up + (up - s.up) * (1 - Math.exp(-dt * 16));
    const I = f.look.idle, q = Math.abs(pz.legA[0] - I.legA[0]) + Math.abs(pz.legB[0] - I.legB[0]) + 0.6 * Math.abs(pz.armA[0] - I.armA[0]) + 0.4 * Math.abs(pz.armA[1] - I.armA[1]) + Math.abs(pz.bob - I.bob) / 14 + Math.abs(d3Wrap(pz.spin || 0)) * 3;
    const st = f.ground && !f.crouching && !pz.grip ? clamp(1.35 - q * 1.1, 0, 1) : 0; s.sty = s.sty === undefined ? st : s.sty + (st - s.sty) * (1 - Math.exp(-dt * (st > s.sty ? 14 : 26)));   // (how much he's just standing there, ready)
  }
}
// LANCE'S STANCE: the old turtle-school guard, on one arm - side-on, front knee bent, back leg set, his open hand out in front at chin height, breathing slow
function d3Guard(pz, k) {
  const w = k * k * (3 - 2 * k), b = Math.sin(time * 2.3), hip = 38.5 - b * 0.7, mixA = (a, c) => [lerp(a[0], c[0], w), lerp(a[1], c[1], w)];
  const leg = x => { const l = Math.hypot(x, hip - 3.2), a = Math.atan2(x, hip - 3.2), A = Math.acos(clamp((LEG_UP * LEG_UP + l * l - LEG_LOW * LEG_LOW) / (2 * LEG_UP * l), -1, 1)), B = Math.acos(clamp((LEG_LOW * LEG_LOW + l * l - LEG_UP * LEG_UP) / (2 * LEG_LOW * l), -1, 1)); return [a + A, A + B]; };
  return { ...pz, lean: lerp(pz.lean, 0.13 + b * 0.012, w), bob: lerp(pz.bob, (hip - (LEG_UP + LEG_LOW - 1)) / LEG_SCALE, w), legA: mixA(pz.legA, leg(22)), legB: mixA(pz.legB, leg(-31)), armA: mixA(pz.armA, [0.72 + b * 0.03, -1.5 - Math.sin(time * 2.3 - 0.7) * 0.05]) };
}
function d3Rise(pz, k) {                                                             // the same pose with his hips higher and his feet closer in; a foot that's up (a kick) goes up with him
  const lo = pz.bob < -4 ? (-4 - pz.bob) * 0.8 * k : 0; if (lo < 0.3) return pz;
  const h0 = -(LEG_UP + LEG_LOW - 1) - pz.bob * LEG_SCALE, up = lo * LEG_SCALE, q = clamp(lo / 12, 0, 1);
  const leg = L => {
    const ex = Math.sin(L[0]) * LEG_UP + Math.sin(L[0] - L[1]) * LEG_LOW, ey = Math.cos(L[0]) * LEG_UP + Math.cos(L[0] - L[1]) * LEG_LOW, m = clamp((-(h0 + ey) - 8) / 22, 0, 1), x = ex * lerp(1 - 0.42 * q, 1, m), y = ey + up * (1 - m);
    const l = clamp(Math.hypot(x, y), 4, LEG_UP + LEG_LOW - 0.1), a = Math.atan2(x, y), A = Math.acos(clamp((LEG_UP * LEG_UP + l * l - LEG_LOW * LEG_LOW) / (2 * LEG_UP * l), -1, 1)), B = Math.acos(clamp((LEG_LOW * LEG_LOW + l * l - LEG_UP * LEG_UP) / (2 * LEG_LOW * l), -1, 1));
    return m >= 1 ? L : [a + A, A + B];
  };
  return { ...pz, bob: pz.bob + lo, legA: leg(pz.legA), legB: leg(pz.legB) };
}
const d3Who = L => !L ? null : L.lee ? 'colby' : L.gi && L.bowl ? 'lance' : D3.ready ? R3.who(L) : null;           // who has a 3D body so far
{ const tick0 = tickPose; tickPose = function (f, dt) { tick0(f, dt); if (!RB.resim && d3Who(f.look)) d3Tick(f, dt); };   // (online: steps being replayed don't turn him or swing his hair twice)
  const fig0 = figureOf; figureOf = function (p) { const g = fig0(p), s = D3.st.get(p); if (s) g.d3 = { f: g.face, th: s.base + s.off, w: s.w, scYaw: s.scYaw, hair: hrSnap(s), wx: s.wx, wy: s.wy, up: s.up || 0, sty: s.sty || 0, seal: s.seal || 0, gr: !!p.ground, still: Math.abs(p.vx) < 40 && !p.action }; return g; }; }

const d3Can = fig => D3.on && D3.ready && !D3.dead && (D3.intro || scene !== 'intro' && !intro) && !sketch && !pixelMode && (w => w && (w !== 'lance' || (!fig.look.greatsword && !fig.look.kunaiHand && !fig.look.scythe3d)))(d3Who(fig.look));   // (D3.on is only for testing: there's no switch in the game)

// his FEET on the floor: the poses were made for flat drawings, so a leg could end up inside the ground or hanging over it. This bends the
// knees so his soles sit right on it: never through it - and when he's just standing, both feet down. Gives back his legs + how far his hips drop
const D3_SOLE = -3.2;                                                                   // where his ankle is when his sole's on the floor
function d3Plant(legs, hipY, still) {
  const end = L => [Math.sin(L[0]) * LEG_UP + Math.sin(L[0] - L[1]) * LEG_LOW, hipY + Math.cos(L[0]) * LEG_UP + Math.cos(L[0] - L[1]) * LEG_LOW], E = legs.map(end), drop = clamp(D3_SOLE - Math.max(E[0][1], E[1][1]), 0, 8);
  return { drop, legs: legs.map((L, i) => {
    const gap = D3_SOLE - E[i][1] - drop; if (gap > 0 && !(still && gap < 12)) return L;      // (in the air, mid-step)
    const y = D3_SOLE - hipY - drop, mx = LEG_UP + LEG_LOW - 0.1; let x = E[i][0]; if (Math.hypot(x, y) > mx) x = Math.sign(x) * Math.sqrt(Math.max(0, mx * mx - y * y));
    let a, up, lo;
    for (let n = 0; n < 16; n++) {
      const l = clamp(Math.hypot(x, y), 4, mx); a = Math.atan2(x, y); up = Math.acos(clamp((LEG_UP * LEG_UP + l * l - LEG_LOW * LEG_LOW) / (2 * LEG_UP * l), -1, 1)); lo = Math.acos(clamp((LEG_LOW * LEG_LOW + l * l - LEG_UP * LEG_UP) / (2 * LEG_LOW * l), -1, 1));
      if (hipY + drop + Math.cos(a + up) * LEG_UP < -7) break; x += 1.5;                    // (crouched right down: the foot tucks in under him, so his knee stays off the floor)
    }
    return [a + up, up + lo];
  }) };
}

// IDLING ON HIS CARD (character select - see 48-menus-3d.js): his weight going slowly from foot to foot, his chest rising and falling, his hands
// a little behind the rest of him. His feet stay where they are: the hips move, and his knees take it up. L = { s: how far over he is, dy: how far down, lean, hand, fore }
function d3Live(pz, L) {
  const h0 = LEG_UP + LEG_LOW - 1 + pz.bob * LEG_SCALE, h1 = h0 - L.dy, mx = LEG_UP + LEG_LOW - 0.1;
  const leg = q => { const x = Math.sin(q[0]) * LEG_UP + Math.sin(q[0] - q[1]) * LEG_LOW - L.s, y = Math.cos(q[0]) * LEG_UP + Math.cos(q[0] - q[1]) * LEG_LOW - L.dy, l = clamp(Math.hypot(x, y), 4, mx), a = Math.atan2(x, y);
    const A = Math.acos(clamp((LEG_UP * LEG_UP + l * l - LEG_LOW * LEG_LOW) / (2 * LEG_UP * l), -1, 1)), B = Math.acos(clamp((LEG_LOW * LEG_LOW + l * l - LEG_UP * LEG_UP) / (2 * LEG_LOW * l), -1, 1)); return [a + A, A + B]; };
  return { ...pz, bob: (h1 - (LEG_UP + LEG_LOW - 1)) / LEG_SCALE, lean: pz.lean + L.lean, legA: leg(pz.legA), legB: leg(pz.legB), armA: [pz.armA[0] + L.hand, pz.armA[1] - L.fore], armB: [pz.armB[0] - L.hand * 0.7, pz.armB[1] - L.fore * 0.8] };
}

// ---- building him: shapes in body space, turned into the world as they're added ----
function d3Build(fig, opts, extra) {
  if (fig.d3 && fig.d3.f !== undefined && fig.d3.f !== fig.face) fig = { ...fig, d3: { ...fig.d3, f: fig.face, th: Math.PI - fig.d3.th, wx: -(fig.d3.wx || 0), hair: null } };   // (a clone of him, facing the other way)
  { const w = d3Who(fig.look); if (w !== 'colby' && w !== 'lance') { R3.lite = !!opts.noHair; R3.fast = scene === 'fight' && (lowQuality() || !!opts.tint || fighters.length >= 4); try { return R3.build(fig, opts, extra, w); } finally { R3.lite = false; } } }   // (everyone else: see 45 and 46)
  let d = fig.d3 || { th: fig.face > 0 ? D3.TURN : Math.PI - D3.TURN, w: 0, scYaw: null }; if (fig.pose.k3 && fig.pose.k3.yw) d = { ...d, th: d.th + fig.pose.k3.yw * fig.face }; const look = fig.look, pz1 = d.up ? d3Rise(fig.pose, d.up * clamp(1.3 - Math.abs(d3Wrap(fig.pose.spin || 0)) * 3, 0, 1)) : fig.pose, sty = d.sty || 0, pz2 = sty > 0.01 ? d3Guard(pz1, sty) : pz1, pz = d.live ? d3Live(pz2, d.live) : pz2;
  const ct = Math.cos(d.th), st = Math.sin(d.th), hip0 = -(LEG_UP + LEG_LOW - 1) - pz.bob * LEG_SCALE, cs = Math.cos(pz.spin || 0), sn = Math.sin(pz.spin || 0);
  const K3 = pz.k3, LN = d.lens || (K3 && K3.z > 0.01 ? { D: 105, px: 0, py: 0, ph: 0.24, m: Math.min(1, K3.z) } : null);   // (in a fight: z = how much of the close-up lens, eased in; yw = turned that bit more to us)
                                                     // (K3: a kick with real form - hips turned over, stood on the ball of the other foot. LN: seen through a real lens, close up, so a foot coming at it gets BIG. Both: Lance's Ultra Instinct, 82)
  const PL = !K3 && d.gr && Math.abs(d3Wrap(pz.spin || 0)) < 0.15 ? d3Plant([pz.legA, pz.legB], hip0, d.still) : { drop: 0, legs: [pz.legA, pz.legB] }; if (K3 && (K3.g || K3.fl > 0.3 && d.gr)) PL.drop = clamp(D3_SOLE - 9 * Math.sin(K3.hl || 0) - hip0 - Math.max(...PL.legs.map(L => Math.cos(L[0]) * LEG_UP + Math.cos(L[0] - L[1]) * LEG_LOW)), -16, 16); const hipY = hip0 + PL.drop;
  const rot = p => { const x = p[0] * ct - p[2] * st, z = p[0] * st + p[2] * ct; return [x * cs - p[1] * sn, x * sn + p[1] * cs, z]; };
  const lens = (x, y, z) => { const c = Math.cos(LN.ph), n = Math.sin(LN.ph), Y = (y + 50) * c + z * n, q = z * c - (y + 50) * n, s = LN.D / Math.max(LN.D - q, LN.D * 0.24); if (LN.m < 1) { const s0 = 1 + z / D3.PERSP, m = LN.m; return [lerp(x * s0, (x + LN.px) * s - LN.px, m), lerp(y * s0 + z * D3.TILT, (Y + LN.py) * s - LN.py - 50, m), lerp(z, q, m), lerp(s0, s, m)]; } return [(x + LN.px) * s - LN.px, (Y + LN.py) * s - LN.py - 50, q, s]; };
  let n = 0, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  const put = (o, p, r) => { const q = rot([p[0], p[1] - hipY, p[2]]), l = LN ? lens(q[0], q[1] + hipY, q[2]) : null, s = l ? l[3] : 1 + q[2] / D3.PERSP, x = l ? l[0] : q[0] * s, y = l ? l[1] : (q[1] + hipY) * s + q[2] * D3.TILT, R = r * s, e = R + 6 + extra;
    d3Buf[o] = x; d3Buf[o + 1] = y; d3Buf[o + 2] = l ? l[2] : q[2]; d3Buf[o + 3] = R;
    if (x - e < x0) x0 = x - e; if (x + e > x1) x1 = x + e; if (y - e < y0) y0 = y - e; if (y + e > y1) y1 = y + e; };
  // a round-ended tube from a to b. side + flat = squash it along that direction; ol = how much outline it gets
  const cap = (a, b, ra, rb, col, side, flat = 1, ol = 1) => {
    if (n >= D3.MAX) return; const o = n++ * D3_F, c = d3Col(col);
    put(o, a, ra); put(o + 4, b, rb);
    d3Buf[o + 8] = c[0]; d3Buf[o + 9] = c[1]; d3Buf[o + 10] = c[2]; d3Buf[o + 11] = ol;
    if (side) { const q = rot(side), l = Math.hypot(q[0], q[1], q[2]) || 1; d3Buf[o + 12] = q[0] / l; d3Buf[o + 13] = q[1] / l; d3Buf[o + 14] = q[2] / l; } else d3Buf[o + 12] = d3Buf[o + 13] = d3Buf[o + 14] = 0;
    d3Buf[o + 15] = side ? flat : 1;
  };
  const tips = {}, tip = (k, p) => { const q = rot([p[0], p[1] - hipY, p[2]]), S = (look.scale || 1) * (fig.sizeMul || 1); if (LN) { const l = lens(q[0], q[1] + hipY, q[2]); tips[k] = { x: fig.x + l[0] * S, y: fig.y + l[1] * S, s: l[3] }; return; } tips[k] = { x: fig.x + q[0] * S, y: fig.y + (q[1] + hipY + q[2] * D3.TILT) * S }; };
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], mix = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  const main = fig.color, skin = look.headColor || main, C = LEE;
  const hip = [0, hipY, 0], sl = Math.sin(pz.lean), cl = Math.cos(pz.lean), up = K3 ? [sl * Math.cos(K3.sl || 0), -cl * Math.cos(K3.sl || 0), Math.sin(K3.sl || 0)] : [sl, -cl, 0]; let fw = [cl, sl, 0], Z = [0, 0, 1];
  if (K3) { const c = Math.cos(K3.tw || 0), s = Math.sin(K3.tw || 0), f0 = fw, z0 = [up[1] * f0[2] - up[2] * f0[1], up[2] * f0[0] - up[0] * f0[2], up[0] * f0[1] - up[1] * f0[0]]; fw = f0.map((v, i) => v * c - z0[i] * s); Z = z0.map((v, i) => v * c + f0[i] * s); }   // (his hips and shoulders turned over, about his spine)
  if (fig.pose.side) {                                                               // SIDE-ON (Lance's kick): his body turned about his spine till his chest (1) or his back (-1) is square to the camera - his head still looks where he's facing
    const a = Math.atan2(ct * fig.pose.side, st * cl * fig.pose.side), c = Math.cos(a), s = Math.sin(a), f0 = fw; fw = [f0[0] * c, f0[1] * c, s]; Z = [-f0[0] * s, -f0[1] * s, c];
  }
  const chest = add(hip, up, TORSO), head = [chest[0] + sl * NECK, chest[1] - NECK, K3 ? chest[2] + up[2] * NECK : 0];

  const gi = look.lee ? null : look.gi;                                              // (LANCE: his gi)
  // LEGS: jumpsuit thighs, the ribbed leg warmers, then a sandal with a real foot on it
  const foot = (z, L, near) => {
    const root = add(hip, fig.pose.side ? [Z[0], 0, Z[2]] : Z, z), lw = pz.legW || 0, ko = K3 ? (near ? K3.oA : K3.oB) || 0 : 0, dir = (t, k) => K3 ? [Math.sin(t) * k * Math.cos(ko), Math.cos(t) * k, Math.sin(t) * k * Math.sin(ko) + Math.sign(z) * k * 0.07] : lw ? [Math.sin(t) * k * Math.cos(lw), Math.cos(t) * k, Math.sign(z) * (Math.sin(t) * k * Math.sin(lw) + k * 0.07)] : [Math.sin(t) * k, Math.cos(t) * k, z > 0 ? k * 0.07 : -k * 0.07], a2 = L[0] - L[1];   // (legW: a pose with his legs swung out to the sides, this far round)
    const knee = add(root, dir(L[0], LEG_UP)), end = add(knee, dir(a2, LEG_LOW)), P = k => mix(knee, end, k);
    if (gi) {                                                                        // LANCE: baggy trousers tucked into tall boots
      const sh = [Math.sin(a2), Math.cos(a2), 0], on = Math.abs(pz.spin || 0) < 0.3 && end[1] > -10; tip(near ? 'fA' : 'fB', end);
      cap(root, knee, 6, 5.1, gi.main); cap(knee, P(0.42), 5.1, 5.4, gi.main); cap(P(0.44), P(0.44), 5.5, 5.5, gi.dark, sh, 0.3, 0.6);
      cap(P(0.5), P(0.92), 4.5, 3.9, gi.blue); cap(P(0.52), P(0.52), 5.1, 5.1, shade(gi.blue, 1.35), sh, 0.22, 0.3);
      let toe = on ? [1, clamp(-Math.sin(a2), -0.35, 0.35) * 0.6, 0] : [Math.cos(a2), -Math.sin(a2), 0]; const l = Math.hypot(toe[0], toe[1]); toe = [toe[0] / l, toe[1] / l, z > 0 ? 0.16 : -0.16];
      let sole = [-toe[1], toe[0], 0];
      if (fig.pose.side) {                                                           // SIDE-ON: the foot he stands on turned out with his body (toward the camera, and off away from the kick) - the kicking one flat out, toes up
        const v = on ? [st * 0.75 - 0.75, 0, ct * 0.75] : [Math.cos(a2), -Math.sin(a2), Math.sign(ct) * 0.3], q = Math.hypot(...v); toe = v.map(k => k / q); sole = on ? [0, 1, 0] : sh;
      }
      if (K3) {                                                                      // (his kicks: the foot he's stood on is turned away, up on the ball of it. The other: r = rolled over, toes to the side; p = toes pointed)
        const r = (near ? K3.rA : K3.rB) || 0, p = (near ? K3.pA : K3.pB) || 0, c = Math.cos(ko), s = Math.sin(ko);
        if (on) { const h = K3.hl || 0, v = K3.pv || (z > 0 ? 0.16 : -0.16); toe = [Math.cos(v) * Math.cos(h), Math.sin(h), Math.sin(v) * Math.cos(h)]; sole = [-Math.cos(v) * Math.sin(h), Math.cos(h), -Math.sin(v) * Math.sin(h)]; }
        else { const q = [Math.sin(a2) * c, Math.cos(a2), Math.sin(a2) * s], f = [Math.cos(a2) * c, -Math.sin(a2), Math.cos(a2) * s], g = [q[1] * f[2] - q[2] * f[1], q[2] * f[0] - q[0] * f[2], q[0] * f[1] - q[1] * f[0]], f2 = f.map((v, i) => v * Math.cos(r) + g[i] * Math.sin(r)); toe = f2.map((v, i) => v * Math.cos(p) + q[i] * Math.sin(p)); sole = q.map((v, i) => v * Math.cos(p) - f2[i] * Math.sin(p)); }
      }
      const H = add(P(0.92), sole, 0.6), so = shade(gi.blue, 0.55);
      if (K3 && LN) {                                                                // (close enough to see the bottom of his boot: a heel, and the tread)
        const w = [toe[1] * sole[2] - toe[2] * sole[1], toe[2] * sole[0] - toe[0] * sole[2], toe[0] * sole[1] - toe[1] * sole[0]], dk = shade(gi.blue, 0.3), at = (t, k) => add(add(H, toe, t), sole, k);
        cap(at(-1.8, 3.2), at(-0.4, 3.2), 3.3, 3.3, dk, sole, 0.42, 0.4); for (const t of [3.6, 5.8, 8, 10]) cap(add(at(t, 3.75), w, -2.1 + 0.05 * t), add(at(t, 3.75), w, 2.1 - 0.05 * t), 0.6, 0.6, dk, null, 1, 0);
      }
      cap(add(H, toe, -1.5), add(H, toe, 7.5), 3.7, 3.4, gi.blue); cap(add(add(H, toe, -2), sole, 2.9), add(add(H, toe, 9), sole, 2.6), 3.7, 3.5, so, sole, 0.35, 0.6);
      return;
    }
    cap(root, knee, 6.2, 4.9, main); cap(knee, P(0.3), 4.9, 4.6, main);
    const sh = [Math.sin(a2), Math.cos(a2), 0];
    cap(P(0.24), P(0.74), 5.5, 6, C.warmer);
    for (const k of [0.36, 0.52, 0.68]) cap(P(k), P(k), 6.35, 6.35, C.warmerD, sh, 0.13, 0);
    tip(near ? 'fA' : 'fB', end); const heel = P(0.92); cap(P(0.8), heel, 3.9, 3.9, skin);
    let toe = [Math.cos(a2), -Math.sin(a2), 0];                                   // toes point forward from the shin...
    if (Math.abs(pz.spin || 0) < 0.3 && end[1] > -10) { toe = [1, clamp(toe[1], -0.35, 0.35) * 0.6, 0]; const l = Math.hypot(toe[0], toe[1]); toe[0] /= l; toe[1] /= l; }   // ...and lie flat on the floor when he's standing on it
    toe[2] = (z > 0 ? 0.16 : -0.16) + Math.sign(z) * (pz.legW || 0) * 0.45;
    const sole = [-toe[1], toe[0], 0], so = look.sandal || C.sandal, H = add(heel, sole, 1);
    cap(add(H, toe, -1.5), add(H, toe, 8.5), 3.5, 3.3, skin); cap(add(add(H, toe, -2), sole, 2.4), add(add(H, toe, 9), sole, 2.4), 3.7, 3.6, so, sole, 0.4);
    cap(add(H, toe, 4), add(H, toe, 4), 4.1, 4.1, so, toe, 0.32, 0);              // the strap over the foot
    if (near) {                                                                    // the HOLSTER on his right thigh, strapped on
      const T = mix(root, knee, 0.45), td = [Math.sin(L[0]), Math.cos(L[0]), 0];
      cap(T, T, 6.7, 6.5, C.strap, td, 0.2, 0); cap(add(add(T, td, -4), Z, 6.4), add(add(T, td, 4), Z, 6.4), 3.3, 3.1, C.holster, Z, 0.6);
    }
  };
  if (K3 && K3.lone) { foot(K3.lone === 'A' ? 4.6 : -4.6, PL.legs[K3.lone === 'A' ? 0 : 1], K3.lone === 'A'); return { n, x0, x1, y0, y1, tips, car: 0, hairC: null, lh: null, bowl: 0 }; }   // (just the one leg: where it was a moment ago)
  foot(-4.6, PL.legs[1], false); foot(4.6, PL.legs[0], true);

  if (gi) {                                                                          // LANCE'S BODY: the gi top, his undershirt at the neck, the sash and its tails
    cap(hip, add(hip, up, 6), 5.9, 5.5, gi.main, Z, 1.22); cap(add(hip, up, 7), add(chest, up, -2), 5.5, 6.9, gi.main, Z, 1.38);
    cap(add(add(chest, up, 3), fw, 0.9), add(add(chest, up, -7.5), fw, 5.4), 4.9, 0.8, gi.blue, fw, 0.75, 0); for (const z of [-1, 1]) cap(add(add(add(chest, up, 4), fw, 2.2), Z, z * 5.6), add(add(chest, up, -9), fw, 6.4), 1.1, 0.9, gi.dark, null, 1, 0);
    const B = add(hip, up, 7.5); cap(B, B, 7.9, 7.9, gi.blue, up, 0.36, 0.5);
    const kn = add(add(B, fw, 6.6), Z, 3), wv = clamp(-(fig.vx || 0) * fig.face * 0.012, -9, 5); cap(kn, kn, 2.7, 2.7, gi.blue);
    for (const k of [0, 1]) cap(kn, [kn[0] + 1.5 + wv - k * 2, kn[1] + 13 - k * 3, kn[2] + (k ? 3.5 : -1) - d.w * 0.25], 2, 1.5, gi.blue, fw, 0.55);
    cap(add(chest, up, 1), add(head, up, -8), 4, 3.9, main);
  } else {
  // BODY: hips, a chest that's broader than it is deep, the red belt with its plate and knot
  cap(hip, add(hip, up, 6), 6.4, 6, main, Z, 1.28); cap(add(hip, up, 7), add(chest, up, -2), 6, 7.2, main, Z, 1.38);
  const B = add(hip, up, 5); cap(B, B, 8.5, 8.5, C.belt, up, 0.3, 0.5); cap(add(B, fw, 7.6), add(B, fw, 7.6), 3.5, 3.5, C.plate, fw, 0.45, 0.3);
  const kn = add(B, fw, -8), wv = clamp(-(fig.vx || 0) * fig.face * 0.01, -8, 4); cap(kn, kn, 2.4, 2.4, C.belt);
  for (const z of [-2.5, 2.5]) cap(kn, [kn[0] - 5 + wv, kn[1] + 10, z * 1.6 - d.w * 0.25], 1.9, 1.1, C.belt, fw, 0.6, 0.25);
  cap(add(chest, up, 1), add(head, up, -8), 3.8, 3.8, skin);
  }

  // ARMS + the SCYTHE. Bare hands: from the pose. Holding it (or someone): the hands go to where they grip
  const hold = pz.sc && !fig.noScythe ? { ...pz.sc, yaw: d.scYaw !== null && d.scYaw !== undefined ? d.scYaw : pz.sc.yaw } : null;
  let tw = clamp((Math.sin(pz.armA[0]) - Math.sin(pz.armB[0])) * 0.28, -0.5, 0.5); if (hold && hold.hands === 2 || pz.grip) tw = 0;   // (a punch turns his shoulders)
  const shA = add(add(chest, Z, 9.2 * Math.cos(tw)), fw, 9.2 * Math.sin(tw)), shB = add(add(chest, Z, -9.2 * Math.cos(tw)), fw, -9.2 * Math.sin(tw));
  const drawArm = (root, el, hand, sd) => { tip(sd > 0 ? 'hA' : 'hB', hand);
    if (gi) { cap(root, el, 4.1, 3.6, main); cap(el, hand, 3.6, 3.3, main); cap(root, mix(root, el, 0.5), 4.9, 5.3, gi.main); const v = [hand[0] - el[0], hand[1] - el[1], hand[2] - el[2]]; cap(mix(el, hand, 0.68), mix(el, hand, 0.74), 4.2, 4.2, gi.blue, v, 0.6, 0.4); 
      if (sty > 0.02) {                                                              // his guard: the hand open, fingers together and tipped back, thumb tucked
        const l = Math.hypot(...v) || 1, D = v.map(q => q / l), N = [-D[1], D[0], 0], n = Math.hypot(N[0], N[1]) || 1, up = [N[0] / n, N[1] / n, 0], k = sty; if (up[0] > 0) { up[0] = -up[0]; up[1] = -up[1]; }
        const P = add(hand, D, 3.4 * k), Q = add(add(P, D, 5.6 * k), up, 1.4 * k), W = add(add(Q, D, 3.8 * k), up, 2.6 * k), fl = lerp(1, 0.55, k);
        cap(hand, P, lerp(4.2, 3.7, k), lerp(4.2, 3.9, k), main, up, fl); cap(P, Q, 3.6, 3, main, up, fl); cap(Q, W, 3, 2.1, main, up, fl);
        cap(add(hand, Z, 1.5 * k), add(add(add(hand, D, 5.5 * k), up, 3.4 * k), Z, 2.6 * k), 1.9, 1.5, main);
      } else cap(hand, hand, 4.2, 4.2, main);
      return; }   // (a short sleeve, a wristband, his fist)
    cap(root, el, 4.7, 4, main); cap(el, mix(el, hand, 0.8), 4, 3.7, main); cap(hand, hand, 4.3, 4.3, skin); };
  const sideZ = fig.pose.side ? Math.sign(ct) : 0;                                  // (side-on: his arm's on the camera's side of him, not lost behind his body)
  const arm = (root, [t, b], sd) => { if (pz.wide) { const c = Math.cos(pz.wide), n = Math.sin(pz.wide) * sd, at = (p, a, l, c1 = c, n1 = n) => [p[0] + Math.sin(a) * l * c1, p[1] + Math.cos(a) * l, p[2] + Math.abs(Math.sin(a)) * l * n1], e = at(root, t, 16), fw2 = pz.armW ?? pz.wide; drawArm(root, e, at(e, t - b, 15, Math.cos(fw2), Math.sin(fw2) * sd), sd); return; }   // (wide: an intro pose with the arms swung out to the sides, this far round. armW: the forearms, if they go another way)
    if (K3 && K3.wa) { const c = Math.cos(K3.wa), n = Math.sin(K3.wa), at = (p, a, l) => [p[0] + Math.sin(a) * l * c, p[1] + Math.cos(a) * l, p[2] + Math.sin(a) * l * n], e = at(root, t, 16); drawArm(root, e, at(e, t - b, 15), sd); return; }
    const el = [root[0] + Math.sin(t) * 16, root[1] + Math.cos(t) * 16, root[2] + sd * 3.2 + sideZ * 5], a2 = t - b; drawArm(root, el, [el[0] + Math.sin(a2) * 15, el[1] + Math.cos(a2) * 15, el[2] - sd * 1.6 + sideZ * 6], sd); };
  const reach = (root, T, sd) => {                                                  // two bones to a point, the elbow hanging down and out
    let v = [T[0] - root[0], T[1] - root[1], T[2] - root[2]], D = Math.hypot(...v) || 0.01; const st2 = clamp(D / 30.5, 1, 1.18), l1 = 16 * st2, l2 = 15 * st2;
    v = v.map(q => q / D); D = clamp(D, 3, l1 + l2 - 0.05);
    let po = [-0.15, 1, 0.55 * sd]; const dt = po[0] * v[0] + po[1] * v[1] + po[2] * v[2]; po = po.map((q, i) => q - v[i] * dt); const pl = Math.hypot(...po) || 1;
    const ca = clamp((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1), sa = Math.sqrt(1 - ca * ca);
    drawArm(root, [0, 1, 2].map(i => root[i] + v[i] * l1 * ca + po[i] / pl * l1 * sa), add(root, v, D), sd);
  };
  let at = null;
  // His 3D STANCE: his flat one (the shaft across both shoulders, behind his head) ties his arms in knots once there's depth. So when he's
  // just CARRYING it, it rests on his left shoulder: that hand on the shaft in front of his chest, the blade hanging behind him, the other arm loose.
  let car = 0;
  if (hold && hold.hands) {
    const c = Math.cos(hold.pitch), k = -0.857 * c * Math.cos(hold.yaw) - 0.4425 * Math.sin(hold.pitch) - 0.265 * c * Math.sin(hold.yaw);   // (how closely the shaft points the way his carry does - compared as a direction, since a swing can leave the ANGLES a whole turn round)
    const q = Math.acos(clamp(k, -1, 1)) / 0.7 + Math.abs(hold.gx - 15) / 16 + Math.abs(hold.gy + 21) / 16 + Math.abs(handB(hold) - 32) / 40; car = clamp(1.35 - q, 0, 1); car *= car * (3 - 2 * car);
  }
  if (hold) {
    const cp = Math.cos(hold.pitch), tp = 2.72 - pz.lean * 0.15; let D = [cp * Math.cos(hold.yaw), -Math.sin(hold.pitch), cp * Math.sin(hold.yaw)];
    if (car > 0) { D = mix(D, [Math.cos(tp), -Math.sin(tp), -0.05], car); const l = Math.hypot(...D); D = D.map(v => v / l); }
    let q = hold.n || Z_AXIS;
    if (d.scYaw !== null && d.scYaw !== undefined) { const e = pz.sc.yaw - hold.yaw, c = Math.cos(e), s = Math.sin(e); q = [q[0] * c + q[2] * s, q[1], -q[0] * s + q[2] * c]; }   // (his body took some of the turn: the swing's plane comes with it)
    if (car > 0) q = mix(q, [0, 0, -1], car);
    let b = [q[1] * D[2] - q[2] * D[1], q[2] * D[0] - q[0] * D[2], q[0] * D[1] - q[1] * D[0]]; const bl = Math.hypot(...b); b = bl < 0.05 ? [0, -1, 0] : b.map(v => v / bl);
    const g = [chest[0] + lerp(hold.gx, 17 * cl, car), chest[1] + lerp(hold.gy, 1 + 17 * sl * 0.5, car), -12.5 * car];
    // keep it OUT of him: carried across his shoulders it lies behind his head, slung on his back it hangs off his back
    if (!hold.hands) { g[0] -= 9 * cl; g[1] -= 9 * sl; g[2] += 4; }
    else { const u = clamp((head[0] - g[0]) * D[0] + (head[1] - g[1]) * D[1], -30, 68), dx = g[0] + D[0] * u - head[0], dy = g[1] + D[1] * u - head[1], gap = 17 * 17 - dx * dx - dy * dy; if (gap > 0) g[2] -= Math.max(0, Math.sqrt(gap) + D[2] * u) * (1 - car); }
    at = s => add(g, D, s);
    cap(at(-34), at(72), 2.5, 2.5, '#2b2523'); cap(at(-34), at(-31), 3.2, 3.2, '#6e6e78'); cap(at(66), at(74), 3.6, 3.4, '#6e6e78');
    // the blade: the same curve as his flat one, with a thickness
    const nn = [D[1] * b[2] - D[2] * b[1], D[2] * b[0] - D[0] * b[2], D[0] * b[1] - D[1] * b[0]], pt = (db, dd) => add(add(at(72), b, db), D, dd);
    const bez = (p0, p1, p2, u) => mix(mix(p0, p1, u), mix(p1, p2, u), u), TP = pt(78, -30), K = 14; let pc = null, po = null, pr = 0;
    for (let i = 0; i <= K; i++) {
      const u = i / K, o = bez(pt(0, 0), pt(52, 14), TP, u), v = bez(pt(0, -8), pt(33.8, 1), TP, u), c = mix(o, v, 0.5), r = Math.max(0.5, Math.hypot(o[0] - v[0], o[1] - v[1], o[2] - v[2]) / 2);
      if (pc) { cap(pc, c, pr, r, '#b4b4bb', nn, Math.max(0.16, 0.9 / Math.max(r, pr)), 0.75); cap(po, o, 0.9, 0.9, '#ffffff', null, 1, 0); }
      pc = c; po = o; pr = r;
    }
  }
  if (gi) {                                                                          // ONE ARM: his left sleeve is empty, tied off at the shoulder
    const w = add(shB, [-1.5, 8, -2.5]); cap(shB, w, 4.9, 3.5, gi.main); cap(add(w, [-0.3, 2.2, -0.6]), add(w, [-0.3, 2.2, -0.6]), 2.4, 2.4, gi.dark); cap(add(w, [-0.4, 3, -0.8]), add(w, [-3 - 1.6 * Math.sin(time * 2.3 + 1), 8, -2]), 1.8, 1.2, gi.main);
    if (pz.grip) reach(shA, [pz.grip[0], pz.grip[1], 5], 1); else arm(shA, pz.armA, 1);
  } else if (!pz.grip && !fig.noScythe && !pz.sc && (look.greatsword || look.kunaiHand)) {       // SOMEONE ELSE'S WEAPON (caught, or ripped off them): the greatsword, a katana, a kunai
    const [t, b2] = pz.armA, a2 = t - b2, H = [shA[0] + Math.sin(t) * 16 + Math.sin(a2) * 15, shA[1] + Math.cos(t) * 16 + Math.cos(a2) * 15, 5], big = look.greatsword, g = pz.sw !== undefined ? pz.sw : big ? a2 : a2 + Math.PI * 0.86, D = [Math.sin(g), Math.cos(g), 0], N = [-D[1], D[0], 0], q = s => add(H, D, s);
    if (!big) { cap(q(-7), q(5), 2, 2, '#e8e2d4'); cap(q(-10), q(-10), 3.2, 3.2, '#3a3c42', Z, 0.5); cap(q(8), q(13), 1.6, 4.4, '#9aa2ac', Z, 0.3); cap(q(13), q(34), 4.4, 0.5, '#9aa2ac', Z, 0.3); }
    else if (look.katana) { cap(q(-20), q(5), 2.4, 2.4, '#2a1c10'); cap(q(7), q(7), 5.2, 5.2, '#ff8a2a', D, 0.25); cap(q(9), q(76), 2.9, 2.5, '#cfd6de', Z, 0.35); cap(q(76), q(83), 2.5, 0.5, '#cfd6de', Z, 0.35); cap(add(q(10), N, 2.2), add(q(78), N, 1.6), 0.8, 0.6, '#ff5a1a', null, 1, 0); }
    else { cap(q(-26), q(6), 2.9, 2.9, '#5a3d22'); cap(q(-28), q(-28), 3.6, 3.6, '#3a3c42'); cap(add(q(7), N, -16), add(q(7), N, 16), 3.2, 3.2, '#2b2d32');
      for (const [e, c, z] of [[6.5, '#5c626b', 0], [-6.5, '#5c626b', 0], [0, '#3d4047', 0.8]]) { cap(add(q(14), N, e), add(q(136), N, e), 7, 7, c, Z, 0.34); cap(add(q(136), N, e), add(q(153), N, e * 0.15), 7, 1.2, c, Z, 0.34); } }
    reach(shA, H, 1); if (big && !pz.freeB) reach(shB, add(q(look.katana ? -13 : -16), Z, -2), -1); else arm(shB, pz.armB, -1);
  } else if (pz.grip) { const G = [pz.grip[0], pz.grip[1], 0]; reach(shB, [G[0] - 3, G[1] + 7, -5], -1); reach(shA, [G[0], G[1], 5], 1); }
  else {
    if (hold && (hold.hands === 2 || hold.hands === 'B')) reach(shB, at(handB(pz.sc) * (1 - car)), -1); else arm(shB, pz.armB, -1);
    if (hold && hold.hands === 2) reach(shA, mix(at(0), [shA[0] + 5 + 10 * clamp(-ct * 1.4, 0, 1), shA[1] + 27 - 3 * clamp(-ct * 1.4, 0, 1), shA[2] + 4.5], car), 1); else arm(shA, pz.armA, 1);
  }

  // HEAD, and his long hair over it
  cap(head, head, 12, 12, skin);
  const ss = gi && !fig.ui && !fig.ssg && (fig.transformed || fig.lanceForm), bowlC = gi && (fig.ui ? UI.hair : fig.ssg ? SSG.hair : look.bowl);
  if (gi && look.antennae) for (const z of [-3.6, 3.6]) { let a = add(head, [7, -10.5, z]); for (const q of [[11, -16, z * 1.3], [15, -18.5, z * 1.5], [18, -17, z * 1.6]]) { const b = add(head, q); cap(a, b, 1.5, 1.4, main); a = b; } }
  const hairC = opts.noHair ? null : ss ? look.ssjHair : gi ? bowlC : look.longHair || '#6b4426';
  let lh = null;                                                                      // (the hair meshes to draw)
  if (hairC) {
    const rot0 = p => { const x = p[0] * ct - p[2] * st; return [x * cs - p[1] * sn, x * sn + p[1] * cs, p[0] * st + p[2] * ct]; }, H = rot([head[0], head[1] - hipY, head[2]]), e = 6 + extra;
    const put3 = (V, w, X, Y, zz) => { const l = LN ? lens(X, Y + hipY, zz) : null, s = 1 + zz / D3.PERSP, x = l ? l[0] : X * s, y = l ? l[1] : (Y + hipY) * s + zz * D3.TILT; V[w] = x; V[w + 1] = y; V[w + 2] = l ? l[2] : zz;
      if (x - e < x0) x0 = x - e; if (x + e > x1) x1 = x + e; if (y - e < y0) y0 = y - e; if (y + e > y1) y1 = y + e; };
    lh = [lhMesh(ss ? (fig.lanceForm === 2 ? 'ss2' : 'ss1') : gi ? 'bowl' : 'slick')]; lhPlace(lh[0], H, rot0, put3);
    if (!gi) { lh.push(hrTail(H, rot0, d.hair, pz.lean, pz.spin || 0, put3)); const T = HR.T, t = (k, y) => add(head, [T[0] * k - 0.4, T[1] * k + y, 0]); cap(t(13.6, 0), t(16.2, -0.3), 3.5, 3.1, '#b3262e'); }   // (the red tie)
  }
  const eye = opts.eye || (look.demonEyes ? '#ff2020' : null);
  if (eye) for (const z of [-4.4, 4.4]) cap(add(head, [10.6, -1.5, z - 1.4]), add(head, [10.6, -1.5, z + 1.4]), 1.8, 1.8, eye, null, 1, 0);
  tip('head', head);
  return { n, x0, x1, y0, y1, tips, car, hairC, lh, bowl: ss ? 0 : gi ? 1 : 2 };
}

// AFTER-IMAGES never move: each is made once, kept as a picture, and just faded after that
const D3G = { on: false, of: new WeakMap(), pool: [], i: 0 };
{ const g0 = drawGhosts; drawGhosts = function () { D3G.on = true; try { g0(); } finally { D3G.on = false; } }; }
// A CROWD (Colbalias's clone rush): figures that look exactly alike (fig.share = the same name) use one picture between them, redrawn 15 times a second
const D3S = { m: new Map(), hz: 15, n: 0, fr: 0, of: new WeakMap() };                    // (of: a big crowd of clones in a fight - each keeps its own picture, redrawn every other frame, half of them at a time)
{ const r0 = render; render = function (...a) { D3S.fr++; return r0.apply(this, a); }; }
const d3Stamp = (P, fig, opts, w, h, x, y, bw, bh, sx, sy) => { ctx.save(); ctx.globalAlpha = opts.alpha ?? 1; ctx.imageSmoothingEnabled = true; ctx.translate(fig.x, fig.y); ctx.scale(sx, sy); ctx.drawImage(P, 0, 0, w, h, x, y, bw, bh); ctx.restore(); };
const NOIR0 = [0, 0, 0, 0];   // D3.noir = [light x, y, z, how black]: a drawn film's hard ink shadows on every fighter, while an intro has it set. Never in a fight
function d3Draw(fig, opts) {
  let sk = null; if (fig.share && !opts.outline && !opts.tint) {
    const m = ctx.getTransform(); sk = fig.share + '|' + Math.ceil(Math.hypot(m.a, m.b) * 8) + (D3.pend ? D3.pend.c + D3.pend.w : ''); const P = D3S.m.get(sk);
    if (P && P.look === fig.look && Math.abs(time - P.t) < 1 / D3S.hz) { D3.pend = null; D3S.n++; d3Stamp(P.cv, fig, opts, P.w, P.h, P.x, P.y, P.bw, P.bh, P.sx, P.sy); return true; }
  }
  const keep = D3G.on && opts.tint && !opts.outline && !D3.pend, old = keep && D3G.of.get(fig);
  if (old && old.tint === opts.tint) { ctx.save(); ctx.globalAlpha = opts.alpha ?? 1; ctx.translate(fig.x, fig.y); ctx.scale(old.sx, old.sy); ctx.drawImage(old.cv, 0, 0, old.w, old.h, old.x, old.y, old.bw, old.bh); ctx.restore(); return true; }
  const cr = fig.crowd && !opts.outline && !sk ? fig.crowd : null; let cp = cr && D3S.of.get(cr); const ck = cr && (opts.tint || '') + fig.face + (D3.pend ? D3.pend.c : '');
  if (cp && cp.fr === D3S.fr - 1 && cp.k === ck) { D3.pend = null; D3S.n++; d3Stamp(cp.cv, fig, opts, cp.w, cp.h, cp.x, cp.y, cp.bw, cp.bh, cp.sx, cp.sy); return true; }
  if (!D3.gl && !d3Init()) return false;
  const gl = D3.gl; if (gl.isContextLost()) { D3.gl = null; return false; }
  const only = !!opts.outline, pend = D3.pend; D3.pend = null;                       // (only = a glow: one flat, fat silhouette)
  const line = only ? opts.outline / 2 : pend ? pend.w / 2 : 0, b = d3Build(fig, opts, only || pend ? line : 0), sq = fig.squash || 0, S = (fig.look.scale || 1) * (fig.sizeMul || 1);
  const bw = b.x1 - b.x0, bh = b.y1 - b.y0, m = ctx.getTransform(), px = Math.hypot(m.a, m.b) * S, k = Math.min(px, D3.size / bw, D3.size / bh), w = Math.max(1, Math.ceil(bw * k)), h = Math.max(1, Math.ceil(bh * k));
  gl.viewport(0, 0, w, h); gl.scissor(0, 0, w + 4, h + 4); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.bindBuffer(gl.ARRAY_BUFFER, D3.ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d3Buf, 0, b.n * D3_F); if (b.lh) for (const M of b.lh) lhUpload(gl, M); if (b.jobs) { R3.upload(gl, b); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, D3.ib); }
  const hc = d3Col(b.hairC || '#000000');
  const pass = (ol, col) => { const c = col ? d3Col(col) : null;
    for (const [pr, u] of b.lh ? [[D3.pr, D3.u], [LNH.pr, LNH.u]] : [[D3.pr, D3.u]]) {
      gl.useProgram(pr); gl.uniform4f(u.box, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, bw / 2, bh / 2); gl.uniform1f(u.ol, ol); if (c) gl.uniform4f(u.flat, c[0], c[1], c[2], 1); else if (D3.ink) gl.uniform4f(u.flat, ...D3.ink.c, 2); else gl.uniform4f(u.flat, 0, 0, 0, 0); gl.uniform4f(u.nk, ...(D3.ink ? D3.ink.L : D3.noir || NOIR0));
      if (u === D3.u) { gl.bindVertexArray(null); gl.drawElementsInstanced(gl.TRIANGLES, D3.idx, gl.UNSIGNED_SHORT, 0, b.n); }
      else { gl.uniform3f(u.col, hc[0], hc[1], hc[2]); gl.uniform1f(u.bowl, b.bowl); for (const M of b.lh) { gl.bindVertexArray(M.vao); gl.drawElements(gl.TRIANGLES, M.I.length, gl.UNSIGNED_SHORT, 0); } gl.bindVertexArray(null); }
    } if (b.jobs) R3.pass(gl, b, [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, bw / 2, bh / 2], ol, c); };
  if (only) pass(line, opts.tint);
  else { if (pend) pass(line, pend.c); pass(0, opts.tint || null); if (b.jobs && opts.tint && b.nAll > b.nE) { gl.bindBuffer(gl.ARRAY_BUFFER, D3.ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d3Buf, b.nE * D3_F, (b.nAll - b.nE) * D3_F); gl.useProgram(D3.pr); gl.uniform4f(D3.u.flat, ...d3Col(opts.eye), 1); gl.bindVertexArray(null); gl.drawElementsInstanced(gl.TRIANGLES, D3.idx, gl.UNSIGNED_SHORT, 0, b.nAll - b.nE); } }
  ctx.save(); ctx.globalAlpha = opts.alpha ?? 1; ctx.imageSmoothingEnabled = true;
  ctx.translate(fig.x, fig.y); ctx.scale(S * (1 + sq * 0.5), S * (1 - sq * 0.5));
  if (b.under && !D3.ink) b.under(); if (b.trail && b.trail.length && opts.bladeOf && !opts.tint) R3.trails(b, opts.bladeOf);
  ctx.drawImage(D3.cv, 0, D3.size - h, w, h, b.x0, b.y0, bw, bh); ctx.restore(); D3.n++;
  if (sk) { let P = D3S.m.get(sk); if (!P) { if (D3S.m.size >= 60) D3S.m.clear(); D3S.m.set(sk, P = { cv: document.createElement('canvas') }); } const c = P.cv.getContext('2d'); if (P.cv.width < w || P.cv.height < h) { P.cv.width = Math.max(P.cv.width, w); P.cv.height = Math.max(P.cv.height, h); } else c.clearRect(0, 0, P.cv.width, P.cv.height);
    c.drawImage(D3.cv, 0, D3.size - h, w, h, 0, 0, w, h); Object.assign(P, { look: fig.look, t: time - Math.random() * 0.02, w, h, x: b.x0, y: b.y0, bw, bh, sx: S * (1 + sq * 0.5), sy: S * (1 - sq * 0.5) }); }
  if (cr) { if (!cp) D3S.of.set(cr, cp = { cv: document.createElement('canvas'), fr: 0 }); const c = cp.cv.getContext('2d'); if (cp.cv.width < w || cp.cv.height < h) { cp.cv.width = Math.max(cp.cv.width, w); cp.cv.height = Math.max(cp.cv.height, h); } else c.clearRect(0, 0, cp.cv.width, cp.cv.height);
    c.drawImage(D3.cv, 0, D3.size - h, w, h, 0, 0, w, h); Object.assign(cp, { fr: D3S.fr, k: ck, w, h, x: b.x0, y: b.y0, bw, bh, sx: S * (1 + sq * 0.5), sy: S * (1 - sq * 0.5) }); }
  if (keep) { let P = D3G.pool[D3G.i]; if (!P) P = D3G.pool[D3G.i] = { cv: document.createElement('canvas') }; else if (P.fig) D3G.of.delete(P.fig); D3G.i = (D3G.i + 1) % 40; const c = P.cv.getContext('2d'); if (P.cv.width < w || P.cv.height < h) { P.cv.width = Math.max(P.cv.width, w); P.cv.height = Math.max(P.cv.height, h); } else c.clearRect(0, 0, P.cv.width, P.cv.height);
    c.drawImage(D3.cv, 0, D3.size - h, w, h, 0, 0, w, h); P.fig = fig; D3G.of.set(fig, { cv: P.cv, tint: opts.tint, w, h, x: b.x0, y: b.y0, bw, bh, sx: S * (1 + sq * 0.5), sy: S * (1 - sq * 0.5) }); }
  return true;
}
{ const draw0 = drawFigure; drawFigure = function (fig, opts = {}) {
    if (!d3Can(fig)) { D3.pend = null; return draw0(fig, opts); }
    if (opts.outline && opts.tint && ctx.globalCompositeOperation === 'source-over' && (opts.alpha ?? 1) > 0.05 && [FIG_OUTLINE, FIG_OUTLINE * 2.2].includes(opts.outline) || D3.noir && opts.outline && opts.outline < FIG_OUTLINE) { D3.pend = { c: opts.tint, w: opts.outline }; return; }   // (the outline comes first: it's drawn together with the body, next)
    if (!d3Draw(fig, opts)) return draw0(fig, opts);
  }; }
{ const tips0 = figureTips; figureTips = function (p) {                   // (the white streaks off his kicks and punches start from his real 3D hands and feet. Never while an online fight's being worked out: that has to be the same on every machine)
    if (simRng || !p.disp || !p.look || !d3Can(p) || !p.action || p.action.type !== 'attack') return tips0(p);
    const s = D3.st.get(p), m = p.action.move; if ((s && Math.abs(s.w) > 9) || (m && m.strike && m.strike.sc)) return null;   // (scythe swings and spins have their after-images)
    const t = d3Build(figureOf(p), { noHair: true }, 0).tips; delete t.head; return t; }; }
// (testing: 8 = the next stage, 7 = the next fighter - Shift+7 = change who you're fighting)
const D3_ROSTER = ['COLBY', 'LANCE', 'STICKMAN', 'HAILIE', 'COLTEN', 'SEVON', 'COLBALIAS', 'HUNTER', 'AIDEN', 'FLAMEKING', 'OLDMAN', 'LANCEJR'];
addEventListener('keydown', e => { if (e.repeat || !sandbox || scene !== 'fight' || (e.code !== 'Digit7' && e.code !== 'Digit8')) return; const p = players[e.shiftKey ? 1 : 0]; if (e.code === 'Digit8') gameOptions.stage = ((+gameOptions.stage || 0) + 1) % STAGE_LIST.length; else { p.char = D3_ROSTER[(D3_ROSTER.indexOf(p.char) + 1) % D3_ROSTER.length]; p.alt = 0; } startMatch(); hudToast = { text: e.code === 'Digit8' ? stageDef.name : (e.shiftKey ? 'AGAINST ' : 'YOU ARE ') + p.char, t: 1.5 }; });
// ?colby3d in the address: straight into the sandbox as Colby, against a Lance who just stands there
if (/[?&]colby3d\b/.test(location.search)) addEventListener('load', () => setTimeout(() => {
  players[0].char = 'COLBY'; players[1].char = 'LANCE'; players[1].level = 'STAND'; rulesFor = false; sandbox = true; gameOptions.stage = 0; startMatch();
}, 300));
