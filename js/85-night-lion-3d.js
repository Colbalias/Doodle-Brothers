'use strict';
// ---------------- LANCE: NIGHT LION (SIDE + ultimate) - IN 2.5D ----------------
// THE LION: sculpted (head, jaw, mane, paws, a long body of ki), drawn as KI and not as an animal - you can see through it to him, it's lit from
// inside, and it's covered in the thin bright lines it came together out of. On the stage it's drawn round him: once behind him, once more, thinner,
// over him. And when it connects, 1 v 1, a camera of its own: his boot in their ribs, the ride along on the end of it, the jaws, the whole lion going up.
// This file ONLY DRAWS. What happens (who's hit, when, how hard) is all stepNightLion in 05-ultimates.js: every picture here is worked out from its clock.
// (No WebGL, SKETCH or PIXEL mode, or anything going wrong: the flat lion in 05, on the stage.)
const NL3 = { bad: false };
{
const { STR, ell, cap, join, cut, skin, fang, orbM, tuft, smo, pawD, mm, mv, rz, ry, bone } = FIRE3, { add, sub, mul, crs, nrm, PI2 } = R3.kit;
const TOOTH = 1, MOUTH = 2, EYE = 3, BODY = 4, LOCK = 5, PAW = 7, RUFF = 8, FUR = 0, PI = Math.PI, cl = (a, b, t) => clamp((t - a) / (b - a), 0, 1), io = u => u * u * (3 - 2 * u), out = u => 1 - Math.pow(1 - u, 3);

// ================ SCULPTING IT ================ (x: the way it's looking, y: down, z: across. About 200 long, nose to neck)
const headD = (x, y, z) => { z = Math.abs(z);
  let d = ell(x, y, z, [-2, -20, 0], [56, 44, 43]);
  d = join(d, ell(x, y, z, [-42, -4, 0], [44, 52, 46]), 20);                                        // back into the neck
  d = join(d, ell(x, y, z, [16, 4, 29], [32, 27, 18]), 14);                                         // cheeks
  d = join(d, cap(x, y, z, [14, -47, 6], [94, -26, 7], 15, 14), 10);                                // the long flat bridge of its nose, nearly as wide as the muzzle
  d = join(d, ell(x, y, z, [72, -10, 0], [42, 27, 28]), 10);                                        // a big square muzzle...
  d = join(d, ell(x, y, z, [92, -2, 14], [23, 21, 17]), 6);                                         // ...its two pads
  d = join(d, cap(x, y, z, [8, -60, 25], [60, -36, 19], 10, 9), 4);                                 // a heavy brow
  d = join(d, ell(x, y, z, [-20, -62, 42], [10, 19, 18]), 6);                                       // round ears
  d = cut(d, ell(x, y, z, [-10, -63, 45], [9, 12, 11]), 4);
  d = cut(d, ell(x, y, z, [44, -29, 32], [14, 6.5, 10]), 4);                                        // eye sockets
  d = cut(d, ell(x, y, z, [112, -20, 8], [6, 3.6, 4.4]), 2);                                        // nostrils
  d = cut(d, ell(x, y, z, [60, 20, 0], [48, 20, 17]), 6);                                           // the roof of its mouth
  return cut(d, Math.max(14 - y, 22 - x), 6); };
const jawD = (x, y, z) => { z = Math.abs(z);
  let d = cap(x, y, z, [-6, 16, 29], [76, 31, 16], 17, 14);
  d = join(d, ell(x, y, z, [86, 33, 0], [21, 20, 22]), 10); d = join(d, ell(x, y, z, [42, 43, 0], [50, 12, 24]), 9);
  return cut(d, ell(x, y, z, [44, 14, 0], [48, 13, 15]), 5); };
const h1 = q => hash(q * 2.13 + 9);
const MAKE = {
  head: K => {
    skin(K, headD, [-92, -106, -66], [126, 58, 66], 3.4, FUR, p => [smo(-1, 5, p[1]) * smo(20, 26, p[0]) * smo(20, 16, Math.abs(p[2])), smo(102, 108, p[0]) * smo(-10, -15, p[1]) * smo(-40, -34, p[1])]);
    for (const s of [-1, 1]) { fang(K, [[91, 5, s * 17], [99, 24, s * 18], [90, 46, s * 16]], 8, TOOTH, 10, 9); for (const [x, z, l, w] of [[72, 20, 13, 5], [58, 22, 16, 6], [44, 24, 13, 6]]) fang(K, [[x, 6, s * z], [x + 1, 12, s * z], [x - 1, 8 + l, s * (z - 1)]], w); for (const z of [3.2, 9]) fang(K, [[104, 7, s * z], [106, 12, s * z], [104, 18, s * z]], 3.2); orbM(K, [43, -28.5, s * 26], [9.5, 4.6, 6.5], EYE); }
  },
  jaw: K => {
    skin(K, jawD, [-28, -8, -52], [114, 62, 52], 3.4, FUR, p => [smo(34, 28, p[1]) * smo(4, 10, p[0]) * smo(17, 13, Math.abs(p[2]) + (p[0] > 64 ? (p[0] - 64) * 0.12 : 0)) * smo(102, 95, p[0]), 0]);
    for (const s of [-1, 1]) { fang(K, [[90, 25, s * 13], [99, 9, s * 14], [91, -10, s * 13]], 7, TOOTH, 10, 9); for (const [x, z, l, w] of [[68, 16, 11, 4.6], [53, 19, 13, 5.4], [39, 22, 12, 5.4]]) fang(K, [[x, 23, s * z], [x + 1, 17, s * z], [x - 1, 20 - l, s * z]], w); }
    fang(K, [[6, 27, 0], [56, 8, 0], [84, 22, 0]], 12, MOUTH, 12, 12);                              // its tongue
    let n = 500; for (let i = 0; i < 16; i++, n++) { const x = 16 + 80 * h1(n), z = (h1(n + 50) - 0.5) * 34; tuft(K, [x, 48, z], RUFF, 34 + 26 * h1(n + 90), 7, n); }   // the beard under its chin
  },
  throat: K => orbM(K, [6, 10, 0], [20, 27, 25], MOUTH, 20, 14),
  paw: K => { skin(K, pawD, [-58, -40, -36], [46, 26, 36], 3.4, PAW); for (let i = 0; i < 4; i++) { const z = (i - 1.5) * 12.5, x = i === 1 || i === 2 ? 5 : 0; fang(K, [[30 + x, 2, z], [50 + x, 0, z * 1.12], [54 + x, 20, z * 1.12]], 5, TOOTH, 8, 8); } },
  bone,
  body: K => { const C = 40, R = 60; for (let r = 0; r <= R; r++) for (let i = 0; i <= C; i++) { const a = i / C * PI2; K.V.push(r / R, a, 0, 0, Math.cos(a), Math.sin(a), BODY, 0, 0, 0); } for (let r = 0; r < R; r++) for (let i = 0; i < C; i++) { const a = r * (C + 1) + i, c = a + C + 1; K.I.push(a, c, a + 1, a + 1, c, c + 1); } },
  // THE MANE: five rings of it, short round its face, longer and longer going back
  mane: K => { let n = 0; for (const [cx, m, len, w] of [[-0.02, 21, 78, 12], [-0.2, 25, 116, 15], [-0.42, 27, 150, 18], [-0.64, 25, 176, 20], [-0.86, 18, 190, 21]]) for (let i = 0; i < m; i++, n++) {
      const a = (i + 0.5 * (n % 2) + 0.5 * h1(n)) / m * PI2, q = Math.sqrt(1 - cx * cx), D = [cx, Math.cos(a) * q, Math.sin(a) * q]; if (cx > -0.3 && D[1] > 0.45) continue; let k = 20; while (k < 100 && headD(D[0] * k, -14 + D[1] * k, D[2] * k) < 0) k += 1.5; tuft(K, [D[0] * (k - 7), -14 + D[1] * (k - 7), D[2] * (k - 7)], RUFF, len * (0.75 + 0.5 * h1(n + 40)), w * (0.75 + 0.5 * h1(n + 80)), n); } },
  // long tongues of ki off its back and sides: v = how far back along the body it grows from, a = which side of it
  locks: K => { let n = 900; for (let i = 0; i < 70; i++, n++) { const v = 0.02 + 0.9 * i / 70; tuft(K, [v, i * 2.4 + h1(n), 0.2 + 0.34 * h1(n + 11)], LOCK, (110 + 90 * h1(n + 7)) * (1 - 0.2 * v), (8 + 8 * h1(n + 31)) * (1 - 0.25 * v), n); } },
};
const shapes = new Map(), shape = k => { let m = shapes.get(k); if (!m) { const K = { V: [], I: [] }; MAKE[k](K); shapes.set(k, m = { V: new Float32Array(K.V), I: new Uint16Array(K.I) }); } return m; };

// ================ KI: the graphics card's side ================
const VS = `#version 300 es
  layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec4 d;
  uniform vec4 box; uniform float ol, tm, L, sweep, blow, foc; uniform mat3 R, N, GM, GN; uniform vec3 T, GT, eye, cr, cd, cf; out vec3 vN, vP, vW; out vec4 vD; out float vV;
  vec3 spine(float v) { float k = max(v, 0.); return vec3(-30. - v * L, -2. + sweep * k * k + 15. * sin(k * 5. - tm * 11.) * min(1., k * 2.5), 16. * sin(k * 4. - tm * 7.) * k); }
  float fat(float v) { float k = clamp(v, 0., 1.); return (50. + 22. * smoothstep(0., 0.2, k)) * pow(1. - k, 0.6) * (1. + 0.06 * sin(k * 22. + tm * 14.)); }
  void main() {
    vec3 q, m; vP = p; vD = d; vV = 0.; int kd = int(d.x + 0.5);
    if (kd == ${BODY}) { vec3 r = vec3(0., n.y, n.z); q = spine(p.x) + r * (fat(p.x) + 5. * sin(p.y * 5. + p.x * 30. + tm * 19.) * smoothstep(0.05, 0.4, p.x)); m = r; vV = p.x; vP = vec3(p.x * L, n.y * 60., n.z * 60.); }
    else if (kd == ${LOCK}) {
      float t = n.x, len = d.y * min(1., L / 260.), sd = d.w * 1.7; vec3 r = vec3(0., cos(p.y), sin(p.y));
      #define PT(t) (spine(p.x + len * (t) / L) + r * (fat(p.x) * 0.86 * mix(1., 0.8, (t)) + p.z * len * ((t) - 0.5 * (t) * (t)) + sin((t) * 6.5 - tm * 17. + sd) * len * 0.1 * (t)) + vec3(0., 0., cos((t) * 4. - tm * 12. + sd)) * len * 0.08 * (t))
      vec3 a = PT(t), b = PT(t + 0.04), dr = normalize(b - a), e = normalize(cross(dr, vec3(0.12, 0.1, 1.))), g = cross(dr, e); float w = d.z * (0.5 + 1.7 * t) * pow(max(0., 1. - t), 0.85) + 0.05;
      m = e * n.y + g * n.z; q = a + m * w; vV = t; vP = vec3(t * len, n.y * 14. + sd * 9., n.z * 14.);
    } else if (kd == ${RUFF}) {                                                                  // the mane: standing out round its face, blown back as it goes
      float t = n.x, len = d.y, sd = d.w * 1.7; vec3 r = normalize((p - vec3(-10., -8., 0.)) * vec3(0.35, 1., 1.));
      #define PR(t) (p + r * len * mix(1.05, 0.85, blow) * ((t) - 0.42 * (t) * (t)) + vec3(-1., 0.1 - 0.2 * blow, 0.) * len * (t) * (0.08 + 0.3 * blow + (0.2 + 0.55 * blow) * (t)) + vec3(0.1, 0.6, 0.6) * sin((t) * 4.4 - tm * mix(7., 17., blow) + sd) * len * 0.1 * (t))
      vec3 a = PR(t), b = PR(t + 0.04), dr = normalize(b - a), e = normalize(cross(dr, vec3(0.12, 0.1, 1.))), g = cross(dr, e); float w = d.z * (0.6 + 1.5 * t) * pow(max(0., 1. - t), 0.8) + 0.05;
      m = e * n.y + g * n.z; q = R * (a + m * w) + T; m = normalize(N * m); vV = t; vP = vec3(-t * len, n.y * 14. + sd * 9., n.z * 14.);
    } else { q = R * p + T; m = normalize(N * n); if (kd == ${PAW} && d.z > 0.5) vP = R * p; }
    vec3 w = GM * q + GT; vN = normalize(GN * m); float z0 = max(dot(w - eye, cf), 1.); w += vN * ol * z0 / foc; vW = w;
    vec3 v = w - eye; float z = dot(v, cf), x = dot(v, cr) * foc, y = dot(v, cd) * foc, zz = z + (ol > 0. ? (kd == 4 || kd == 5 || kd == 8 ? 60. : 7.) * length(GM[0]) : 0.);
    gl_Position = vec4((x - box.x * z) / box.z, -(y - box.y * z) / box.w, z * (min(zz, 5990.) / 3000. - 1.), z);
  }`;
const FS = `#version 300 es
  precision highp float; in vec3 vN, vP, vW; in vec4 vD; in float vV; uniform vec3 eye; uniform float ol, tm, form, gone, heat, fill, dark; out vec4 o;
  float h3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float vn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
  void main() {
    int kd = int(vD.x + 0.5); vec3 n = normalize(vN), V = normalize(eye - vW); if (dot(n, V) < 0.) n = -n;
    bool tf = kd == ${LOCK} || kd == ${RUFF}, lng = tf || kd == ${BODY};
    vec3 fl = kd == ${BODY} || kd == ${LOCK} ? vec3(vP.x - tm * 520., vP.yz) : tf ? vec3(vP.x + tm * 170., vP.yz) : vec3(vP.x + abs(vP.z) * 0.5 + tm * 60., vP.y - vP.x * 0.12, vP.z);
    float a = vn(fl * (lng ? vec3(0.012, 0.075, 0.075) : vec3(0.02, 0.05, 0.05))), b = vn(fl * (lng ? vec3(0.03, 0.16, 0.16) : vec3(0.05, 0.12, 0.12)) + 7.), f = a * 0.65 + b * 0.35;
    if (f > form * 1.25 - 0.05 || f < gone * 1.15 - 0.12) discard;                              // (coming together; coming apart)
    if (kd == ${BODY} && vV > 0.5 && f < (vV - 0.5) * 1.5) discard;
    if (tf && vV > 0.6 && b < (vV - 0.6) * 1.1) discard;
    float near = smoothstep(form * 1.25 - 0.15, form * 1.25 - 0.05, f) * step(form, 0.98) + smoothstep(gone * 1.15 - 0.02, gone * 1.15 - 0.12, f) * step(0.01, gone);   // (the edge of it, where it's still catching)
    if (ol > 0.) { o = vec4(mix(vec3(1., 0.42, 0.34), vec3(1., 0.86, 0.74), heat), 1.) * mix(1., 0.12, dark); return; }
    if (kd == ${EYE}) { float e = length(vec2(vD.y * 0.9, vD.z)); vec3 c = mix(vec3(1., 0.97, 0.72), vec3(1., 0.62, 0.10), smoothstep(0.2, 0.95, e)); if (dark < 0.5) c = mix(c, vec3(0.28, 0., 0.), smoothstep(0.16, 0.09, abs(vD.y - 0.25))); o = vec4(c, 1.); return; }
    float l = dot(n, normalize(vec3(0.3, -0.75, 0.55))) * 0.5 + 0.5, fr = 1. - max(dot(n, V), 0.);
    if (kd == ${TOOTH}) { o = vec4(mix(vec3(0.95, 0.36, 0.30), vec3(1., 0.96, 0.90), smoothstep(0.2, 0.65, l + vD.y * 0.3)) * mix(1., 0.75, dark), 1.); return; }
    float dk = mix(1., 0.05, dark);
    if (kd == ${MOUTH}) { float k = smoothstep(80., 0., vP.x); o = vec4(mix(vec3(0.36, 0.0, 0.03), mix(vec3(1., 0.34, 0.08), vec3(1., 0.86, 0.5), k * k), k * (0.55 + 0.45 * f) + 0.2 * l) * mix(1., 0.4, dark), 0.94); return; }
    // the lines it's made of: like the rings in wood, flowing
    float c = a * (lng ? 6. : 8.) + b * 1.5 + (tf ? vP.y * 0.05 : 0.), w = max(fwidth(c), 1e-4), ln = (1. - smoothstep(0.7, 2.1, abs(fract(c) - 0.5) / w)) * smoothstep(0.55, 0.2, w);
    float ex = fr * fr; vec3 col = mix(vec3(0.26, 0.0, 0.03), vec3(0.86, 0.05, 0.08), smoothstep(0.15, 0.95, l + 0.35 * (f - 0.5)));
    col = mix(col, vec3(1., 0.33, 0.16), smoothstep(0.62, 0.95, l) * 0.55 + 0.4 * heat); float A = fill * (0.62 + 0.3 * l);
    if (kd == ${FUR}) {
      vec3 p = vP; float az = abs(p.z);
      col *= 1. - 0.6 * smoothstep(13., 5., length((p - vec3(43., -29.5, sign(p.z) * 29.)) * vec3(0.5, 1.2, 0.5)));                  // dark round its eyes
      float wr = smoothstep(0.55, 0.85, sin(p.x * 0.42 + az * 0.34)) * smoothstep(50., 60., p.x) * smoothstep(104., 94., p.x) * smoothstep(-14., -24., p.y); col *= 1. - 0.5 * wr;   // the snarl
      col = mix(col, mix(vec3(0.2, 0., 0.02), vec3(1., 0.42, 0.1), smoothstep(80., 5., p.x)), vD.y); col = mix(col, vec3(0.13, 0., 0.02), vD.z * 0.85); ln *= 1. - 0.8 * max(vD.y, vD.z); A = mix(A, 0.94, max(vD.y, vD.z));
    }
    if (kd == ${RUFF}) { col = mix(vec3(0.30, 0.0, 0.03), mix(vec3(0.95, 0.16, 0.05), vec3(1., 0.66, 0.16), smoothstep(0.35, 0.95, vV + 0.25 * (l - 0.5))), smoothstep(0.02, 0.42, vV + 0.3 * (l - 0.6))); A = max(A, fill * 0.95); } else if (tf) { col = mix(col, vec3(1., 0.30, 0.16), 0.45 * vV); A *= 1. - 0.35 * vV; } if (kd == ${BODY}) A *= 1. - 0.75 * vV;
    vec3 hot = mix(vec3(1., 0.55, 0.48), vec3(1., 0.9, 0.78), heat); col = mix(col, hot, clamp(ln * (kd == ${RUFF} ? 0.45 : 0.7) + ex * (tf ? 0.4 : 0.75) + near, 0., 1.)); A = clamp(max(A, max(max(ln * 0.8, ex * 0.95), near) * (lng ? 1. - 0.6 * vV : 1.)), 0., 1.);
    o = vec4(col * dk * A, max(A, dark * 0.0));
  }`;
const cards = new Map(), U = ['box', 'ol', 'tm', 'L', 'sweep', 'blow', 'foc', 'R', 'N', 'GM', 'GN', 'T', 'GT', 'eye', 'cr', 'cd', 'cf', 'form', 'gone', 'heat', 'fill', 'dark'];
function card(gl) {                                                    // (the stage and the scenes are drawn on two different graphics contexts: one of these each)
  let c = cards.get(gl); if (c) return c; const sh = (t, s) => { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) throw new Error('night lion: ' + gl.getShaderInfoLog(q)); return q; }, pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('night lion: ' + gl.getProgramInfoLog(pr));
  c = { gl, pr, u: {}, vao: new Map() }; for (const k of U) c.u[k] = gl.getUniformLocation(pr, k); for (const g of cards.keys()) if (g.isContextLost()) cards.delete(g); cards.set(gl, c); return c;
}
const vaoOf = (c, k) => { let v = c.vao.get(k); if (v) return v; const gl = c.gl, m = shape(k); v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, m.V, gl.STATIC_DRAW); [[0, 3, 0], [1, 3, 12], [2, 4, 24]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, STR * 4, o); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.I, gl.STATIC_DRAW); gl.bindVertexArray(null); c.vao.set(k, v); return v; };

// ================ PUTTING IT TOGETHER ================ o: { at, yaw, s, jaw 0..1, pitch, L how long its body is, run (its legs), t, form, gone, heat, fill, blow, dark, limbs }
const I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
function pieces(o) {
  const J = [], t = o.t, hs = 1.12, P0 = [-30, 0, 0], Hp = [-6, -14 + (o.bob || 0), 0], nod = (r, z = 0) => { const R = mm(ry(o.look || 0), rz(r)); return { N: R, R: R.map(v => v * hs), T: sub(add(P0, Hp), mul(mv(R, P0), hs)) }; };
  const head = nod(o.pitch), hinge = [-4, 10, 0], jr = mm(ry(o.look || 0), rz(o.pitch + 0.95 * o.jaw)), jR = jr.map(v => v * hs);
  J.push({ m: 'head', ...head }, { m: 'mane', ...head }, { m: 'throat', ...nod(o.pitch + 0.3 * o.jaw) }, { m: 'jaw', R: jR, N: jr, T: sub(add(mv(head.R, hinge), head.T), mv(jR, hinge)) });
  if (o.L > 5) J.push({ m: 'body', R: I3, N: I3, T: [0, 0, 0] }, { m: 'locks', R: I3, N: I3, T: [0, 0, 0] });
  if (o.limbs !== 0) for (const s of [-1, 1]) {                         // its front legs: tearing along under it, or reaching out (o.pounce)
    const ph = t * 15 + (s > 0 ? 0 : 2.5), pn = o.pounce || 0, rn = o.run ?? 1, reach = lerp(lerp(0.1, Math.cos(ph), rn), 1.25, pn), lift = lerp(rn * Math.max(0, Math.sin(ph)), 1.7, pn), sh = [-84, 26, s * 40], paw = [lerp(-104, 62, reach * 0.5 + 0.5), 74 - 34 * lift, s * (62 + 14 * pn)], mid = mul(add(sh, paw), 0.5), el = [mid[0] - 22, mid[1] + 8, s * 64];
    for (const [a, b, w] of [[sh, el, 29], [el, paw, 20]]) { const d = sub(b, a), y = nrm(d), x = nrm(crs(y, [0, 0, 1])), z = crs(x, y); J.push({ m: 'bone', R: [...mul(x, w), ...d, ...mul(z, w)], N: [...x, ...y, ...z], T: a }); }
    const R = mm(ry(0.1 * s), rz(-0.5 * Math.min(1, lift) + 0.28 * (1 - reach) * (1 - pn))); J.push({ m: 'paw', R: R.map(v => v * 1.2), N: R, T: paw });
  }
  return J;
}
function render(gl, w, h, C, box, o) {                                  // C: the camera; box: the middle and half the size of the picture, in its pixels at 1:1
  const c = card(gl), u = c.u, G = ry(o.yaw || 0), low = lowQuality();
  gl.viewport(0, 0, w, h); if (gl === D3.gl) gl.scissor(0, 0, w + 4, h + 4); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.useProgram(c.pr);
  gl.uniform4f(u.box, ...box); for (const k of ['eye', 'cr', 'cd', 'cf']) gl.uniform3f(u[k], ...C[k]); gl.uniform1f(u.foc, C.f); gl.uniform1f(u.tm, o.t % 100); gl.uniform1f(u.L, Math.max(1, o.L)); gl.uniform1f(u.sweep, o.sweep ?? 26); gl.uniform1f(u.blow, o.blow ?? 1);
  gl.uniformMatrix3fv(u.GN, false, G); gl.uniformMatrix3fv(u.GM, false, G.map(v => v * o.s)); gl.uniform3f(u.GT, ...o.at); for (const [k, v] of [['form', o.form ?? 1], ['gone', o.gone || 0], ['heat', o.heat || 0], ['fill', o.fill ?? 0.7], ['dark', o.dark || 0]]) gl.uniform1f(u[k], v);
  const J = pieces(o); for (const ol of [2.2, 0]) { gl.uniform1f(u.ol, ol * (o.ol ?? 1)); for (const j of J) { const M = shape(j.m); gl.bindVertexArray(vaoOf(c, j.m)); gl.uniformMatrix3fv(u.R, false, j.R); gl.uniformMatrix3fv(u.N, false, j.N); gl.uniform3f(u.T, ...j.T); const one = 7 * 11 * 6, n = low && j.m === 'locks' ? Math.floor(M.I.length / one / 2) * one : M.I.length; gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, 0); } }
  gl.bindVertexArray(null);
}
const soft = document.createElement('canvas'); soft.width = 96; soft.height = 54;
const bloom = (src, sy, w, h, x, y, bw, bh, a) => { const c = soft.getContext('2d'); c.globalCompositeOperation = 'copy'; c.drawImage(src, 0, sy, w, h, 0, 0, 96, 54); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= a; ctx.drawImage(soft, x, y, bw, bh); ctx.restore(); };
Object.assign(NL3, { render, shape, MAKE, pieces });

// ================ ON THE STAGE: round him ================
const ok = () => !NL3.bad && D3.on && D3.ready && !D3.dead && !sketch && !pixelMode && (D3.gl || d3Init()) && !D3.gl.isContextLost();
const B = { x0: -430, x1: 300, y0: -260, y1: 190 }, EYE_Z = 900, pics = new Map(), left = new Map();
const stageLion = (f, a) => {                                           // what the lion's doing, from what the move's doing
  const K = NIGHT_LION, u = cl(0, K.wind, a.t), T = a.songT || 0;
  if (a.ph === 'dash' && a.t < K.wind) return { form: 0.12 + 0.95 * u, jaw: 0.12 + 0.2 * u, pitch: 0.22 - 0.1 * u, L: 90 + 50 * u, run: 0, blow: 0.1, heat: 0.7 * (1 - u), s: 0.72 + 0.2 * u, bob: 8 - 10 * u, fill: 0.35 + 0.35 * u };
  if (a.ph === 'dash') { const g = cl(K.wind, K.wind + 0.14, a.t); return { form: 1.1, jaw: 0.35 + 0.6 * out(g) + 0.04 * Math.sin(a.t * 60), pitch: lerp(0.12, -0.2, out(g)), L: lerp(140, 330, g), run: 1, blow: 0.1 + 0.55 * g, heat: 0.15, s: 0.92 + 0.1 * g, bob: 5 * Math.sin(a.t * 15) }; }
  const j = T < K.jaws ? 0.6 + 0.1 * Math.sin(T * 40) : T < K.bite ? lerp(0.6, 1.15, io(cl(K.jaws, K.bite, T))) : 0.04, big = 1 + 0.35 * io(cl(K.jaws, K.bite, T)) + 0.5 * cl(K.boom, K.out, T);
  return { form: 1.1, jaw: j, pitch: T < K.bite ? -0.15 : 0.08, L: 330 - 120 * cl(K.drive, K.jaws, T), run: T < K.jaws ? 1 : 0, pounce: cl(K.jaws, K.bite, T), blow: 0.65 - 0.35 * cl(K.jaws, K.boom, T), heat: 0.15 + 0.85 * cl(K.boom, K.out, T), s: 0.98 * big, gone: cl(K.boom + 0.1, K.out, T), bob: 0 };
};
function place(f, x, y, F, o) {                                         // draw it once, and keep it: it goes on behind him and in front of him
  const gl = D3.gl, z = Math.max(1, (o.s || 1) / 1.0), bw = (B.x1 - B.x0) * z, bh = (B.y1 - B.y0) * z, x0 = F > 0 ? B.x0 * z : -B.x1 * z, y0 = B.y0 * z, m = ctx.getTransform(), k = Math.min(Math.hypot(m.a, m.b) * (lowQuality() ? 0.7 : 1), D3.size / bw, D3.size / bh), w = Math.max(1, Math.ceil(bw * k)), h = Math.max(1, Math.ceil(bh * k));
  render(gl, w, h, { eye: [0, 0, EYE_Z], cr: [1, 0, 0], cd: [0, 1, 0], cf: [0, 0, -1], f: EYE_Z }, [x0 + bw / 2, y0 + bh / 2, bw / 2, bh / 2], { ...o, at: [F * 2, 0, 0], yaw: F > 0 ? 0.5 : PI - 0.5, look: 0.12 * F });
  let p = pics.get(f); if (!p) pics.set(f, p = { cv: document.createElement('canvas') }); if (p.cv.width < w || p.cv.height < h) { p.cv.width = Math.max(p.cv.width, w); p.cv.height = Math.max(p.cv.height, h); }
  const c = p.cv.getContext('2d'); c.globalCompositeOperation = 'copy'; c.drawImage(D3.cv, 0, D3.size - h, w, h, 0, 0, w, h); return Object.assign(p, { w, h, x: x + x0, y: y - 58 + y0, bw, bh, at: time });
}
const lay = (p, a) => { ctx.save(); ctx.imageSmoothingEnabled = true; ctx.globalAlpha = a; ctx.drawImage(p.cv, 0, 0, p.w, p.h, p.x, p.y, p.bw, p.bh); ctx.restore(); };
const inScene = (f, a) => a && a.type === 'nightLion' && a.ph === 'scene' && a.freeze && a.victim && NL3.can();
const back0 = drawNightLionBack, front0 = drawNightLion; let live = [];
drawNightLionBack = function () {
  live = []; if (!ok()) return back0();
  try {
    for (const f of fighters) {
      const a = f.action, on = a && a.type === 'nightLion' && f.respawnTimer <= 0 && !a.ended; if (on && inScene(f, a)) { left.delete(f); continue; }
      if (on) { const o = { t: time, ...stageLion(f, a) }; left.set(f, { x: f.x, y: f.y, F: a.F, t: time, o }); glowAt(f.x, f.y, a.F, o, 1); const p = place(f, f.x, f.y, a.F, o); lay(p, 1); live.push(p); continue; }
      const l = left.get(f); if (!l) continue; const u = (time - l.t) / 0.34; if (u >= 1 || u < 0) { left.delete(f); continue; }   // (over: it runs on a little way without him, and comes apart)
      const o = { ...l.o, t: time, gone: Math.max(l.o.gone || 0, 0.12 + 0.95 * u), jaw: l.o.jaw * (1 - 0.7 * u), heat: 0.4 * u, s: l.o.s * (1 + 0.12 * u) }, x = l.x + l.F * 190 * out(u); glowAt(x, l.y, l.F, o, 1 - u); lay(place(f, x, l.y, l.F, o), 1 - u * u);
    }
  } catch (e) { console.warn(e); NL3.bad = true; NL3.err = e; back0(); }
};
const glowAt = (x, y, F, o, a) => { const k = Math.min(1, o.form) * a, s = o.s; FX3.light(x, y - 50, 110 * s, '#ff2a20', 0.9 * k); FX3.glow(x + F * 20, y - 60, 230 * s, 190 * s, '#ff1c1c', 0.42 * k); FX3.glow(x - F * o.L * 0.5 * s, y - 50, (o.L * 0.6 + 60) * s, 110 * s, '#c80a20', 0.3 * k); };
drawNightLion = function () {
  if (!ok()) return front0();
  for (const p of live) lay(p, 0.3);
  for (const f of fighters) { const a = f.action; if (!a || a.type !== 'nightLion' || a.ended || f.respawnTimer > 0 || inScene(f, a)) continue; const F = a.F, g = a.ph === 'dash' ? cl(NIGHT_LION.wind, NIGHT_LION.wind + 0.1, a.t) : 1, x = f.x + F * 62, y = f.y - 52; FX3.glow(x, y, 70, 60, '#ff7a3a', 0.8 * g); FX3.glow(x, y, 30, 26, '#ffffff', 0.9 * g); }   // (his boot, burning)
};

// ================ IT CONNECTS: a camera of its own ================ (x = the way he's going, y down, z toward us; they're at the middle of it)
const RED = '#ff2a20', ORG = '#ff7a1e', HOT = '#ffd9a0', WHT = '#ffffff', COLS = [WHT, HOT, ORG], P = o => pose(o), G = () => GOC.kit, K_ = () => UIK.keys.K.side;
const V_ = {
  fold: P({ lean: 1.0, bob: -4, armA: [1.9, -0.1], armB: [1.6, -0.2], legA: [1.3, 0.3], legB: [1.0, 0.35] }), drag: P({ lean: 0.62, bob: -4, armA: [2.3, -0.2], armB: [1.9, -0.4], legA: [1.15, 0.5], legB: [0.7, 0.8] }),
  arch: P({ lean: -0.55, bob: 0, armA: [2.3, -0.2], armB: [-2.0, 0.2], legA: [0.9, 0.3], legB: [-0.6, 0.7] }), limp: P({ lean: -0.2, bob: 0, armA: [2.5, 0.2], armB: [-1.6, 0.4], legA: [0.5, 0.5], legB: [-0.3, 0.9] }),
};
let D = 1;
const X = p => [p[0] * D, p[1], p[2]], Y = a => (D > 0 ? a : PI - a), camTo = (eye, at, f) => IK3.cam(X(eye), X(at), f), mix = (a, b, u) => { const o = lerpPose(a, b, u); if (a.k3 || b.k3) { const x = a.k3 || b.k3, y = b.k3 || a.k3; o.k3 = {}; for (const q in x) o.k3[q] = lerp(x[q], y[q] ?? x[q], u); } return o; };
const tone = (op, c, a = 1) => { ctx.save(); ctx.globalCompositeOperation = op; ctx.globalAlpha = a; ctx.fillStyle = c; ctx.fillRect(-OX - 300, -OY - 300, SW + 600, SH + 600); ctx.restore(); };
// the lion, through the scene's camera. again: the same picture once more, thinner, over whoever's inside it
let last = null;
function beast(o) {
  const gl = IK3.gl, Q = iFull(), m = ctx.getTransform(), px = Math.min(Math.hypot(m.a, m.b) / (IK3.zoom || 1), (lowQuality() ? 800 : 1700) / Q.w), w = Math.ceil(Q.w * px - 0.01), h = Math.ceil(Q.h * px - 0.01); if (IK3.cv.width !== w || IK3.cv.height !== h) { IK3.cv.width = w; IK3.cv.height = h; }
  render(gl, w, h, IK3.C, [Q.x + Q.w / 2 - W / 2, Q.y + Q.h / 2 - H / 2, Q.w / 2, Q.h / 2], { form: 1.1, ...o, at: X(o.at), yaw: Y(o.yaw || 0), look: (o.look || 0) * D }); last = Q; ctx.save(); ctx.globalAlpha = o.al ?? 1; ctx.imageSmoothingEnabled = true; ctx.drawImage(IK3.cv, Q.x, Q.y, Q.w, Q.h); bloom(IK3.cv, 0, w, h, Q.x, Q.y, Q.w, Q.h, o.bloom ?? 0.45); ctx.restore();
}
function eyesAt(o, a, sz) { const h = pieces(o)[0], g = ry(Y(o.yaw || 0)); for (const z of [-1, 1]) { const w = add(X(o.at), mul(mv(g, add(mv(h.R, [48, -29, z * 29]), h.T)), o.s)), q = IK3.P(w), k = q.k * o.s; if (!q.on) continue; FX3.glow(q.x, q.y, 46 * k * sz, 34 * k * sz, ORG, a); ctx.save(); ctx.globalAlpha = a; ctx.translate(q.x, q.y); ctx.rotate((q.x < W / 2 ? 1 : -1) * 0.42); for (const [c, u] of [['#ffb42a', 1], ['#fff6c8', 0.6]]) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-15 * k * u, 0); ctx.quadraticCurveTo(0, -4 * k * u, 15 * k * u, 0); ctx.quadraticCurveTo(0, 11 * k * u, -15 * k * u, 0); ctx.fill(); } ctx.restore(); } }
const again = a => { if (!last || a <= 0) return; ctx.save(); ctx.globalAlpha = a; ctx.drawImage(IK3.cv, last.x, last.y, last.w, last.h); ctx.restore(); };
// the sky on fire: orange coming up out of the red, streaked the way they're going
function sky(T, hot, dir = 1) {
  const g = ctx.createLinearGradient(0, -OY, 0, H + OY); g.addColorStop(0, '#3a0408'); g.addColorStop(0.45, '#a3210c'); g.addColorStop(0.8, '#ea6a12'); g.addColorStop(1, '#ffa62e'); ctx.fillStyle = g; ctx.fillRect(-OX - 300, -OY - 300, SW + 600, SH + 600);
  G().lines(26, T, 0.34, -0.12 * dir, ['#5a0a08', '#ffb04a', '#7a1208', '#ff7a1e'], -5600 * dir, 1.5); if (hot > 0) G().fill('#ffb84a', hot);
}
const boot = (p, s, T) => { const q = IK3.P(X(p)), k = q.k * s, f = 1 + 0.1 * Math.sin(T * 71); if (!q.on) return q; FX3.glow(q.x, q.y, 190 * k * f, 160 * k * f, ORG, 0.9); FX3.glow(q.x, q.y, 100 * k * f, 88 * k * f, HOT, 1); FX3.glow(q.x, q.y, 48 * k, 44 * k, WHT, 1); return q; };
// shards of light off the boot, back past him
const shards = (q, k, T, n, al) => { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { const g = (T * (3 + 3 * hash(i * 3.1)) + hash(i * 7.7)) % 1, a = (D > 0 ? PI : 0) + (hash(i * 5.3) - 0.5) * 2.5, r = (30 + 330 * g) * k; G().lens(q.x + Math.cos(a) * r, q.y + Math.sin(a) * r, (60 + 90 * hash(i)) * k * (1 - 0.5 * g), (3 + 7 * hash(i * 2.2)) * k * (1 - g), a, COLS[i % 3], al * (1 - g)); } ctx.restore(); };
const lad = (f, p, ps, o = {}) => { const q = IK3.P(X(p)), A = o.aura ?? 0.45, au = { col: RED, inner: '#ff9a7a', a: A, tall: o.tall || 1, sparks: 8, t: time }; if (A > 0 && q.on) IK3.aura(q.x, q.y, q.k, au, -1); const b = G().man(f, X(p), Y(o.yaw || 0), ps, { rot: (o.rot || 0) * D, rim: RED, shade: 0, filter: o.filter, tint: o.tint, al: o.al }); if (b && o.eye) IK3.eyes({ x: b.head.x, y: b.head.y, r: 12 * b.S * (b.head.s || 1), ch: f.char, th: b.th }, '#ffb0a0', o.eye, o.eyeS || 1); if (A > 0 && q.on) IK3.aura(q.x, q.y, q.k, { ...au, a: A * 0.7 }, 1); return b; };
const them = (v, p, ps, o = {}) => G().man(v, X(p), Y(o.yaw ?? PI), ps, { rot: (o.rot || 0) * D, shade: 0, filter: o.filter, tint: o.tint, al: o.al });

const HIPS = -46;                                                       // (how far off the ground it all happens)
function land(f, v, T) {                                               // his boot going into them
  const k = G(), K = NIGHT_LION, u = T / K.drive, sink = out(cl(0, 0.09, T)), S = K_(), neg = T < 0.11;
  camTo([lerp(-30, 4, u), -74, lerp(214, 262, out(u))], [lerp(-26, -30, u), HIPS - 56, 0], 860); k.quake(T, 20 * Math.exp(-T * 6) + 2); sky(T, 0.25 * (1 - u));
  const vx = 8 * sink + 10 * u, L = [vx - S.reach - 26 + 12 * sink, HIPS - 8, 14], hit = [vx - 12, HIPS - 50, 16];
  beast({ at: [-66, HIPS - 58, -46], yaw: 0.18, s: 0.95 + 0.16 * u, jaw: 0.75 + 0.15 * u, pitch: -0.16, L: 330, t: time, heat: 0.2 + 0.4 * (1 - u), fill: 0.75, limbs: 0, blow: 0.35, form: 0.25 + 1.0 * cl(0.06, 0.3, T) });
  const q = IK3.P(X(hit)); k.burstLines(q, 46, 0.55 * (1 - 0.5 * u), [WHT, HOT, ORG], T);
  them(v, [vx, HIPS + 4 - 6 * sink, 0], mix(V_.drag, V_.fold, sink), { rot: 0.1 * sink, filter: T < 0.2 ? 'brightness(1.5)' : undefined }); lad(f, L, mix(S.w, S.s, 0.75 + 0.25 * sink), { eye: 1, aura: 0.5 }); again(0.16);
  boot(hit, 0.26 + 0.5 * Math.exp(-T * 11), T); shards(q, q.k * 0.8, T, 18, 0.8); k.shock(q, T / 0.34, 1.2, D, HOT); k.spark(q, 0.1 + T / 0.3, 0.9, COLS);
  if (neg) { tone('saturation', '#808080'); if (T > 0.035) tone('difference', '#ffffff'); }                                                  // (ink on paper, for an instant)
  k.vig(0.5, '40,0,0');
}
function ride(f, v, T) {                                               // driven along on the end of it
  const k = G(), K = NIGHT_LION, u = cl(K.drive, K.jaws, T), S = K_(), g = lerp(0.3, -0.06, io(u)), R = lerp(262, 380, io(u)), sh = Math.sin(T * 26);
  camTo([Math.sin(g) * R + 14, lerp(-40, -96, io(u)), Math.cos(g) * R], [lerp(0, -34, u), HIPS - 46 - 10 * u, 0], 800); k.quake(T, 5 + 3 * u); sky(T, 0.04);
  const c = IK3.P([0, HIPS - 40, 0]); IK3.rush(34, '#ffcf8a', 0.4, 3, 0.01, 60, 300, 3);
  for (let i = 0; i < 26; i++) { const z = -260 + 420 * hash(i * 3.7), y = -260 * hash(i * 5.9) + 26, n = 1800, x = ((hash(i * 9.1) * n - T * (3400 + 1500 * hash(i))) % n + n) % n - 900; IK3.trail(X([x, y, z]), X([x + 170 + 190 * hash(i * 2), y, z]), 3 + 5 * hash(i * 4), i % 3 ? ORG : HOT, 0.5); }   // (the air going by)
  beast({ at: [-72, HIPS - 60 + 4 * Math.sin(T * 15), -8], yaw: 0, look: 0.06 * Math.sin(T * 9), s: 1.16 + 0.1 * u, jaw: 0.8 + 0.14 * Math.sin(T * 34), pitch: -0.2 + 0.05 * Math.sin(T * 13), L: 420, t: time, heat: 0.18, fill: 0.72, run: 1, blow: 0.3 });
  const vx = 14 + 2 * sh, hit = [vx - 12, HIPS - 50, 16], ps = mix(V_.fold, V_.drag, 0.5 + 0.5 * sh), L = [vx - S.reach - 14, HIPS - 8, 14], s = { ...S.s, armA: [S.s.armA[0] + 0.14 * Math.sin(T * 17), S.s.armA[1]], lean: S.s.lean + 0.04 * Math.sin(T * 21) };
  them(v, [vx, HIPS - 2, 0], ps, { rot: 0.1 + 0.05 * sh }); lad(f, L, s, { eye: 1, aura: 0.5 }); again(0.14); const q = boot(hit, 0.24, T); shards(q, q.k * 0.7, T, 18, 0.7);
  const b = (T - K.drive) / (K.jaws - K.drive) * K.hits % 1; k.spark(q, b * 0.9, 0.35, COLS); k.shock(q, b, 0.55, D, HOT); k.vig(0.5, '40,0,0'); if (u < 0.1) k.fill(WHT, 0.7 * (1 - u / 0.1));
}
function jaws(f, v, T) {                                               // from in front of it: they open, all the way - and shut
  const k = G(), K = NIGHT_LION, u = cl(K.jaws, K.bite, T), shut = cl(K.bite - 0.05, K.bite, T), dark = T >= K.bite ? 1 : 0, w = T - K.bite;
  camTo([lerp(500, 370, io(u)), lerp(-150, -170, u), lerp(84, 20, u)], [0, HIPS - 52, 0], 800); k.quake(T, dark ? 26 * Math.exp(-w * 12) : 2 + 5 * u);
  if (dark) k.fill('#050002'); else { sky(T, 0); k.fill('#1a0004', 0.35 + 0.35 * u); k.burstLines(IK3.P([0, HIPS - 40, 0]), 44, 0.3, [RED, ORG, '#5a0a08'], T); }
  const s = lerp(1.25, 1.95, io(u)) * (1 + 0.05 * dark), o = { at: [lerp(-170, -128, u), HIPS - lerp(52, 60, u), 0], yaw: 0, look: 0.05 * Math.sin(T * 5), s, jaw: dark ? 0.02 : lerp(0.5, 1.15, io(u)) * (1 - shut), pitch: lerp(0.02, -0.16, io(u)) * (1 - shut) + 0.12 * shut, L: 300, limbs: dark ? 0 : 1, t: time, heat: 0.15, fill: 0.9, blow: 0.08, run: 0, pounce: 0.55 * io(u), dark, bloom: dark ? 0.7 : 0.4 };
  beast(o); eyesAt({ ...o, yaw: 0 }, dark ? 1 : 0.55 * (1 - 0.3 * u), dark ? 1.5 + 0.5 * Math.sin(T * 40) : 1);
  if (!dark) { const ps = mix(V_.drag, V_.arch, io(cl(0, 0.4, u))), q = IK3.P(X([-20, HIPS - 40, 0])); FX3.glow(q.x, q.y, 210 * q.k, 190 * q.k, '#ff6a1a', 0.55 * u); them(v, [lerp(16, -2, u), HIPS - 6 - 8 * u, 0], ps, { yaw: PI + 0.5, rot: 0.12 * Math.sin(T * 8), filter: `brightness(${1 - 0.15 * u})` }); IK3.motes(30, HOT, 0.8, 5, [-300 * D, -80, 0], [700, 400, 400], 4, [0, -80, 0]); }
  if (w > 0) { const q = IK3.P(X([60, HIPS - 50, 0])); if (w < 0.09) { k.fill(WHT, 0.9 * (1 - w / 0.09)); } k.lens(q.x, q.y, 900 * (1 - cl(0, 0.16, w)) + 1, 16, 0, HOT, 1 - cl(0, 0.16, w)); k.glow(q.x, q.y, 460, 300, ORG, 0.5 * cl(0.1, 0.23, w)); }
  k.vig(0.55);
}
// a dome of light sat on the ground, burning white in the middle
function dome(p, r, a, T) {
  const q = IK3.P(p), R = r * q.k; if (R < 2 || a <= 0) return; ctx.save(); ctx.globalAlpha = a; const g = ctx.createRadialGradient(q.x, q.y - R * 0.1, 0, q.x, q.y, R); g.addColorStop(0, '#ffffff'); g.addColorStop(0.42, '#fff0b0'); g.addColorStop(0.72, '#ffb53a'); g.addColorStop(0.93, '#ff4a14'); g.addColorStop(1, 'rgba(210,10,10,0)'); ctx.fillStyle = g; ctx.beginPath(); const n = 60; for (let i = 0; i <= n; i++) { const b = PI + PI * i / n, w = 1 + 0.025 * Math.sin(i * 1.7 + T * 23) + 0.02 * Math.sin(i * 4.1 - T * 31); ctx.lineTo(q.x + Math.cos(b) * R * w, q.y + Math.sin(b) * R * 0.92 * w); } for (let i = 0; i <= 30; i++) { const b = PI * i / 30; ctx.lineTo(q.x + Math.cos(b) * R, q.y + Math.sin(b) * R * 0.1 * (1 + 0.5 * hash(i))); } ctx.fill(); ctx.restore();
}
function blast(f, v, T) {                                              // the whole lion goes up
  const k = G(), K = NIGHT_LION, t = T - K.boom, u = cl(K.boom, K.out, T), e = out(cl(0, 0.5, t)), wo = smo(0.72, 1, u);
  camTo([90 - 50 * u, -70 - 30 * u, 760 - 60 * u], [0, -150, 0], 760); k.quake(t, 22 * Math.exp(-t * 2.4) + 4); k.field({ dark: 0.72 }); tone('multiply', '#ff9a80', 0.6 * e);
  const q = IK3.P([0, 0, 0]), r = 20 + 275 * e + 40 * u; k.glow(q.x, q.y - 60, 900 * e + 60, 620 * e + 60, RED, 0.75); k.glow(q.x, q.y, 1100 * e + 60, 130 * e + 20, ORG, 0.8);
  // the light going up out of it into the sky
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 17; i++) { const x = (i / 16 - 0.5) * 2, h = cl(0.05 + 0.1 * hash(i), 0.3 + 0.2 * hash(i * 3), t), a = 0.4 * h * (1 - 0.6 * x * x) * (0.6 + 0.4 * Math.sin(T * (20 + 9 * hash(i)) + i * 2)), w = (14 + 26 * hash(i * 7)) * q.k, X0 = q.x + x * r * 0.86 * q.k, g = ctx.createLinearGradient(0, q.y, 0, q.y - 760 * q.k * h - 1); g.addColorStop(0, `rgba(255,170,110,${a})`); g.addColorStop(0.5, `rgba(255,60,50,${a * 0.8})`); g.addColorStop(1, 'rgba(255,20,40,0)'); ctx.fillStyle = g; ctx.fillRect(X0 - w, q.y - 780 * q.k * h, w * 2, 780 * q.k * h); } ctx.restore();
  // ...and the lion in it, rearing up, roaring
  beast({ at: [10, lerp(-110, -285, e), -140], yaw: 0.6, look: 0.1, s: 0.9 + 0.75 * e, limbs: 0, jaw: 0.5 + 0.6 * out(cl(0.05, 0.3, t)) + 0.05 * Math.sin(t * 60), pitch: lerp(0, -0.5, out(cl(0.05, 0.35, t))), L: 0, t: time, heat: 0.35 + 0.5 * u, fill: 0.75, blow: 0.12, run: 0, gone: 0.75 * smo(0.55, 1, u), bloom: 0.6 });
  dome([0, 0, 0], r * 1.28, 0.32 * (1 - 0.5 * u), T); dome([0, 0, 0], r * 0.72, 1, T); for (let i = 0; i < 3; i++) { const g = t / 0.75 - i * 0.2; if (g > 0 && g < 1) IK3.ring([0, -2, 0], 60 + 760 * out(g), 20 * (1 - g), i % 2 ? HOT : RED, 1 - g); }
  for (let i = 0; i < 22; i++) { const a = hash(i * 3.3) * PI2, s = 160 + 420 * hash(i * 5.1), y = -(300 + 520 * hash(i * 7.7)) * t + 700 * t * t; if (y < 4 && t > 0.09) IK3.put(IK3.rock(i % 5, '#5a2a20'), [Math.cos(a) * (60 + s * t), y, Math.sin(a) * (60 + s * t) * 0.6], { s: 0.1 + 0.2 * hash(i * 9.1), rx: t * 9 * hash(i), ry: i, rz: t * 7 }); } IK3.show({ dk: '#6a1a14' });
  k.burstLines({ x: q.x, y: q.y - 60 }, 36, 0.28, [HOT, RED, ORG], T); k.vig(0.5, '30,0,0'); if (t < 0.12) k.fill(WHT, 1 - t / 0.12); k.fill('#fff4e0', wo);
}
NL3.can = () => ok() && IK3.ok() && !!GOC.kit && !GOC.bad && typeof UIK !== 'undefined' && !!UIK.keys;
const hud0 = drawHUD; drawHUD = function () {
  let f = null; for (const o of fighters) if (inScene(o, o.action)) f = o; if (!f) return hud0();
  const a = f.action, v = a.victim, T = a.songT, K = NIGHT_LION, c0 = ctx, C0 = IK3.C; D = a.F; G().use({ f, v, F: D, a: { home: { vx: v.x } } }); IK3.jobs = []; ctx = sctx; ctx.save(); ctx.globalAlpha = 1; let bad = null;
  try { ctx.beginPath(); ctx.rect(-OX - 1, -OY - 1, SW + 2, SH + 2); ctx.clip(); if (T < K.drive) land(f, v, T); else if (T < K.jaws) ride(f, v, T); else if (T < K.boom) jaws(f, v, T); else blast(f, v, T); }
  catch (e) { bad = e; } finally { ctx.restore(); ctx = c0; IK3.C = C0; IK3.jobs = []; D3.pend = null; }
  if (bad) { console.warn(bad); NL3.bad = true; NL3.err = bad; hud0(); }
};
// (sculpting it takes a moment, so it's done a piece at a time as a match with Lance in it starts, not when he lets it go)
const tiny = gl => render(gl, 8, 8, { eye: [0, 0, 900], cr: [1, 0, 0], cd: [0, 1, 0], cf: [0, 0, -1], f: 900 }, [0, 0, 300, 300], { at: [0, 0, 0], yaw: 0.5, s: 1, jaw: 0.5, pitch: 0, L: 200, t: 0 });   // (drawn once, too small to see: a graphics card only really gets ready the first time it draws something)
let made = 0; const parts = Object.keys(MAKE), warm = () => { try {
  if (made < parts.length) { shape(parts[made++]); setTimeout(warm, 40); return; }
  if (made === parts.length) { made++; if (ok()) { const c = card(D3.gl); for (const k of parts) vaoOf(c, k); tiny(D3.gl); } setTimeout(warm, 60); return; }
  if (made === parts.length + 1) { made++; if (NL3.can()) { const c = card(IK3.gl); for (const k of parts) vaoOf(c, k); tiny(IK3.gl); for (let i = 0; i < 5; i++) IK3.rock(i, '#5a2a20'); } }
} catch (e) { console.warn(e); NL3.bad = true; NL3.err = e; } };
{ const s0 = startMatch; startMatch = function (...a) { const r = s0.apply(this, a); left.clear(); if (!made && fighters.some(f => f.char === 'LANCE')) setTimeout(warm, 160); return r; }; }
Object.assign(NL3, { land, ride, jaws, blast, beast });
}
