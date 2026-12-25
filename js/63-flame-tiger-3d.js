'use strict';
const FIRE3 = {};                                                                             // the sculpting tools and the fire itself: the dragons (64-dragons-3d.js) are made with them too
// ---------------- SEVON'S FLAME TIGER, IN 2.5D ----------------
// FIFTH FORM: FLAME TIGER. A real tiger's head sculpted out of fire - skull, brow, muzzle, fangs, a jaw on a hinge - with clawed paws
// tearing along under it and a long body of flame streaming back to the sword cut it came out of.
// Drawing only: where it is, how far it runs, what it catches and when it bites are all still updateTiger in 05-ultimates.js.
{
const { add, sub, mul, crs, nrm, PI2 } = R3.kit, smo = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, STR = 10;                                         // (10 numbers a point: where, which way it faces, and what it is)
const FUR = 0, TOOTH = 1, MOUTH = 2, EYE = 3, BODY = 4, LOCK = 5, PAW = 7, RUFF = 8;

// ---- SCULPTING: a shape is "how far is this point from the surface", soft-blended together, then wrapped in a skin of triangles ----
const ell = (x, y, z, c, r) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k = Math.hypot(a, b, d), g = Math.hypot(a / r[0], b / r[1], d / r[2]); return g > 1e-9 ? k * (k - 1) / g : -Math.min(...r); };
const cap = (x, y, z, a, b, r0, r1 = r0) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1); return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (r0 + (r1 - r0) * h); };
const join = (a, b, k) => { const h = clamp(0.5 + 0.5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h); }, cut = (a, b, k) => -join(-a, b, k);
const headD = (x, y, z) => { z = Math.abs(z);
  let d = ell(x, y, z, [0, -22, 0], [58, 48, 47]);
  d = join(d, ell(x, y, z, [-42, -4, 0], [44, 52, 46]), 20);                                        // back into the neck
  d = join(d, ell(x, y, z, [14, 0, 30], [34, 27, 20]), 14);                                         // cheeks
  d = join(d, cap(x, y, z, [16, -50, 0], [86, -29, 0], 17, 12), 12);                                // the bridge of the nose
  d = join(d, ell(x, y, z, [64, -13, 0], [42, 25, 27]), 12);                                        // muzzle...
  d = join(d, ell(x, y, z, [83, -5, 13], [24, 20, 17]), 6);                                         // ...and its two round pads
  d = join(d, cap(x, y, z, [8, -60, 24], [58, -39, 19], 9, 9), 5);                                 // an angry brow
  d = join(d, cap(x, y, z, [-16, -54, 30], [-30, -80, 38], 16, 7), 8);                                        // ears
  d = cut(d, cap(x, y, z, [-6, -60, 40], [-22, -80, 44], 9, 4), 4);
  d = cut(d, ell(x, y, z, [46, -29, 33], [15, 7, 10]), 4);                                          // eye sockets
  d = cut(d, ell(x, y, z, [104, -22, 7], [6, 3.4, 3.6]), 2);                                        // nostrils
  d = cut(d, ell(x, y, z, [56, 20, 0], [44, 20, 16]), 6);                                           // the roof of the mouth
  return cut(d, Math.max(14 - y, 22 - x), 6); };
const jawD = (x, y, z) => { z = Math.abs(z);
  let d = cap(x, y, z, [-6, 16, 29], [72, 30, 15], 17, 13);
  d = join(d, ell(x, y, z, [80, 31, 0], [20, 17, 21]), 10); d = join(d, ell(x, y, z, [40, 42, 0], [48, 11, 23]), 9);
  d = join(d, cap(x, y, z, [70, 40, 0], [58, 58, 0], 7, 1.5), 8);                                   // a beard of flame on its chin
  return cut(d, ell(x, y, z, [40, 14, 0], [44, 13, 14]), 5); };
const pawD = (x, y, z) => {
  let d = ell(x, y, z, [0, 0, 0], [25, 17, 23]); d = join(d, cap(x, y, z, [-34, -14, 0], [-4, -3, 0], 16, 17), 12);
  for (let i = 0; i < 4; i++) d = join(d, ell(x, y, z, [21 + (i === 1 || i === 2 ? 5 : 0), 5, (i - 1.5) * 12.5], [13, 10.5, 7]), 3.5); return d; };
function skin(K, f, lo, hi, s, kind, kindAt) {                                                     // (surface nets: one point in every little box the surface goes through)
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / s) + 1), [X, Y, Z] = n, D = new Float32Array(X * Y * Z), id = new Int32Array(X * Y * Z).fill(-1), at = (i, j, k) => (k * Y + j) * X + i;
  for (let k = 0; k < Z; k++) for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) D[at(i, j, k)] = f(lo[0] + i * s, lo[1] + j * s, lo[2] + k * s);
  for (let k = 0; k < Z - 1; k++) for (let j = 0; j < Y - 1; j++) for (let i = 0; i < X - 1; i++) {
    let c = 0, x = 0, y = 0, z = 0; const v = (a, b, e) => D[at(i + a, j + b, k + e)];
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { let p = v(0, a, b), q = v(1, a, b), t; if (p < 0 !== q < 0) { t = p / (p - q); x += t; y += a; z += b; c++; } p = v(a, 0, b); q = v(a, 1, b); if (p < 0 !== q < 0) { t = p / (p - q); x += a; y += t; z += b; c++; } p = v(a, b, 0); q = v(a, b, 1); if (p < 0 !== q < 0) { t = p / (p - q); x += a; y += b; z += t; c++; } }
    if (!c) continue; const P = [lo[0] + (i + x / c) * s, lo[1] + (j + y / c) * s, lo[2] + (k + z / c) * s], e = 0.8, N = nrm([f(P[0] + e, P[1], P[2]) - f(P[0] - e, P[1], P[2]), f(P[0], P[1] + e, P[2]) - f(P[0], P[1] - e, P[2]), f(P[0], P[1], P[2] + e) - f(P[0], P[1], P[2] - e)]);
    id[at(i, j, k)] = K.V.length / STR; K.V.push(...P, ...N, kind, ...(kindAt ? kindAt(P) : [0, 0]), 0);
  }
  for (let k = 1; k < Z - 1; k++) for (let j = 1; j < Y - 1; j++) for (let i = 1; i < X - 1; i++) { const a = D[at(i, j, k)] < 0; for (const [q, u, w] of [[at(i + 1, j, k), 1, 2], [at(i, j + 1, k), 0, 2], [at(i, j, k + 1), 0, 1]]) { if (a === D[q] < 0) continue; const o = (s1, s2) => { const c = [i, j, k]; c[u] -= s1; c[w] -= s2; return id[at(...c)]; }, A = o(0, 0), B = o(1, 0), C = o(1, 1), E = o(0, 1); if (A < 0 || B < 0 || C < 0 || E < 0) continue; K.I.push(A, B, C, A, C, E); } }
}
// a cone bent along a curve: fangs and claws
function fang(K, P, w, kind = TOOTH, C = 8, R = 7) { const b0 = K.V.length / STR; for (let r = 0; r <= R; r++) { const u = r / R, v = 1 - u, p = add(add(mul(P[0], v * v), P[1], 2 * u * v), P[2], u * u), d = nrm(add(mul(sub(P[1], P[0]), v), sub(P[2], P[1]), u)), e = nrm(crs(d, [0.1, 0.2, 1])), g = crs(d, e), q = w * Math.pow(1 - u, 0.72) + 0.1; for (let i = 0; i <= C; i++) { const a = i / C * PI2, n = add(mul(e, Math.cos(a)), g, Math.sin(a)); K.V.push(...add(p, n, q), ...n, kind, u, 0, 0); } }
  for (let r = 0; r < R; r++) for (let i = 0; i < C; i++) { const a = b0 + r * (C + 1) + i, c = a + C + 1; K.I.push(a, c, a + 1, a + 1, c, c + 1); } }
const orbM = (K, c, s, kind, C = 16, R = 10) => { const b0 = K.V.length / STR; for (let r = 0; r <= R; r++) for (let i = 0; i <= C; i++) { const a = i / C * PI2, b = r / R * Math.PI, n = [Math.sin(b) * Math.cos(a), -Math.cos(b), Math.sin(b) * Math.sin(a)]; K.V.push(c[0] + n[0] * s[0], c[1] + n[1] * s[1], c[2] + n[2] * s[2], ...nrm([n[0] / s[0], n[1] / s[1], n[2] / s[2]]), kind, n[0], n[1], 0); } for (let r = 0; r < R; r++) for (let i = 0; i < C; i++) { const a = b0 + r * (C + 1) + i, c1 = a + C + 1; K.I.push(a, c1, a + 1, a + 1, c1, c1 + 1); } };

const tuft = (K, p, kind, len, w, sd) => { const b0 = K.V.length / STR, C = 7, R = 11; for (let r = 0; r <= R; r++) for (let i = 0; i <= C; i++) { const q = i / C * PI2; K.V.push(...p, r / R, Math.cos(q), Math.sin(q), kind, len, w, sd); } for (let r = 0; r < R; r++) for (let i = 0; i < C; i++) { const a = b0 + r * (C + 1) + i, c = a + C + 1; K.I.push(a, c, a + 1, a + 1, c, c + 1); } };
const MAKE = {
  head: K => {
    skin(K, headD, [-92, -106, -64], [118, 58, 64], 3.1, FUR, p => [smo(-1, 5, p[1]) * smo(20, 26, p[0]) * smo(19, 15, Math.abs(p[2])), smo(95, 100, p[0]) * smo(-13, -18, p[1]) * smo(-40, -34, p[1])]);
    for (const s of [-1, 1]) { fang(K, [[84, 4, s * 16], [91, 20, s * 17], [83, 39, s * 15]], 7, TOOTH, 10, 9); for (const [x, z, l, w] of [[66, 19, 12, 4.6], [54, 21, 14, 5.4], [41, 23, 12, 5.4]]) fang(K, [[x, 6, s * z], [x + 1, 12, s * z], [x - 1, 8 + l, s * (z - 1)]], w); for (const z of [3, 8.4]) fang(K, [[97, 5, s * z], [99, 10, s * z], [97, 16, s * z]], 3); orbM(K, [45, -29.5, s * 26.5], [9.5, 4, 6], EYE); }
  },
  jaw: K => {
    skin(K, jawD, [-28, -8, -52], [108, 68, 52], 3.1, FUR, p => [smo(34, 28, p[1]) * smo(4, 10, p[0]) * smo(16, 12, Math.abs(p[2]) + (p[0] > 60 ? (p[0] - 60) * 0.12 : 0)) * smo(97, 90, p[0]), 0]);
    for (const s of [-1, 1]) { fang(K, [[83, 23, s * 12], [92, 8, s * 13], [84, -8, s * 12]], 6, TOOTH, 10, 9); for (const [x, z, l, w] of [[62, 15, 10, 4.2], [49, 18, 12, 5], [36, 21, 11, 5]]) fang(K, [[x, 22, s * z], [x + 1, 16, s * z], [x - 1, 19 - l, s * z]], w); fang(K, [[92, 22, s * 4], [95, 17, s * 4], [93, 13, s * 4]], 2.8); }
    fang(K, [[6, 27, 0], [52, 8, 0], [78, 21, 0]], 11, MOUTH, 12, 12);                              // tongue
  },
  throat: K => orbM(K, [6, 10, 0], [20, 27, 25], MOUTH, 20, 14),
  paw: K => { skin(K, pawD, [-58, -40, -36], [46, 26, 36], 3, PAW); for (let i = 0; i < 4; i++) { const z = (i - 1.5) * 12.5, x = i === 1 || i === 2 ? 5 : 0; fang(K, [[30 + x, 2, z], [48 + x, 0, z * 1.12], [52 + x, 17, z * 1.12]], 4.6, TOOTH, 8, 8); } },
  bone: K => { const b0 = K.V.length / STR, C = 16, R = 12; for (let r = 0; r <= R; r++) for (let i = 0; i <= C; i++) { const k = r / R, u = lerp(-0.22, 1.16, k), a = i / C * PI2, q = (1.12 - 0.42 * k + 0.14 * Math.sin(k * 5)) * Math.sqrt(Math.max(0.0004, 1 - Math.pow(Math.abs(k * 2 - 1), 4))); K.V.push(Math.cos(a) * q, u, Math.sin(a) * q, Math.cos(a), 0, Math.sin(a), PAW, u, 1, 0); } for (let r = 0; r < R; r++) for (let i = 0; i < C; i++) { const a = b0 + r * (C + 1) + i, c = a + C + 1; K.I.push(a, c, a + 1, a + 1, c, c + 1); } },
  body: K => { const C = 36, R = 64; for (let r = 0; r <= R; r++) for (let i = 0; i <= C; i++) { const a = i / C * PI2; K.V.push(r / R, a, 0, 0, Math.cos(a), Math.sin(a), BODY, 0, 0, 0); } for (let r = 0; r < R; r++) for (let i = 0; i < C; i++) { const a = r * (C + 1) + i, c = a + C + 1; K.I.push(a, c, a + 1, a + 1, c, c + 1); } },
  ruff: K => { const h = q => hash(q * 2.13 + 9); let n = 0; for (const [cx, m, len, w] of [[0.06, 18, 46, 8], [-0.5, 18, 62, 10.5], [-0.82, 17, 78, 12]]) for (let i = 0; i < m; i++, n++) {
      const a = (i + 0.5 * (n % 2) + 0.4 * h(n)) / m * PI2, q = Math.sqrt(1 - cx * cx), D = [cx, Math.cos(a) * q, Math.sin(a) * q]; if (cx > -0.3 && (D[1] > 0.6 || D[1] < -0.35)) continue; let k = 20; while (k < 100 && headD(D[0] * k, -14 + D[1] * k, D[2] * k) < 0) k += 1.5; tuft(K, [D[0] * (k - 5), -14 + D[1] * (k - 5), D[2] * (k - 5)], RUFF, len * (0.7 + 0.6 * h(n + 40)), w * (0.75 + 0.5 * h(n + 80)), n); } },
  // tongues of flame: v = how far back along the body it grows from, a = which side of it. The graphics card bends them every frame
  locks: K => { const h = q => hash(q * 1.37 + 5), L = []; let n = 0;
    for (const [v, m, len, w, lift] of [[-0.02, 19, 96, 9, 0.8], [0.04, 21, 124, 10.5, 0.62], [0.1, 21, 140, 11, 0.45]]) for (let i = 0; i < m; i++, n++) L.push([v + (h(n) - 0.5) * 0.03, (i + (n % 2) * 0.5) / m * PI2, len * (0.75 + 0.5 * h(n + 60)), w * (0.8 + 0.4 * h(n + 90)), lift, n]);   // the mane
    for (let i = 0; i < 120; i++, n++) { const v = 0.14 + 0.82 * i / 120; L.push([v, i * 2.4 + h(n), (100 + 90 * h(n + 7)) * (1 - 0.2 * v), (6.5 + 6 * h(n + 31)) * (1 - 0.25 * v), 0.16 + 0.34 * h(n + 11), n]); }
    L.sort((p, q) => h(p[5] + 300) - h(q[5] + 300)); for (const [v, a, len, w, lift, sd] of L) tuft(K, [v, a, lift], LOCK, len, w, sd); },                // (shuffled, so drawing only half of them on PERFORMANCE quality thins it evenly)
};
const shapes = new Map(), shape = k => { let m = shapes.get(k); if (!m) { const K = { V: [], I: [] }; MAKE[k](K); shapes.set(k, m = { V: new Float32Array(K.V), I: new Uint16Array(K.I), gl: null }); } return m; };

// ---- FIRE: the graphics card's side ----
const VS = `#version 300 es
  layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec4 d;
  uniform vec4 box; uniform float ol, tm, L, sweep, grow; uniform mat3 R, N; uniform vec3 T; out vec3 vN, vP; out vec4 vD; out float vV;
  vec3 spine(float v) { float k = max(v, 0.); return vec3(-26. - v * L, -4. + sweep * k * k + 17. * sin(k * 6. - tm * 13.) * min(1., k * 2.5), 16. * sin(k * 4.4 - tm * 7.) * k); }
  float fat(float v) { float k = clamp(v, 0., 1.); return (44. + 20. * smoothstep(0., 0.16, k)) * pow(1. - k, 0.62) * (1. + 0.07 * sin(k * 24. + tm * 16.)) * grow; }
  void main() {
    vec3 q, m; vP = p; vD = d; vV = 0.; int kd = int(d.x + 0.5);
    if (kd == ${BODY}) { vec3 r = vec3(0., n.y, n.z); float lick = 5. * sin(p.y * 5. + p.x * 38. + tm * 21.) * smoothstep(0.05, 0.4, p.x); q = spine(p.x) + r * (fat(p.x) + lick); m = r; vV = p.x; vP = vec3(p.x * L, n.y * 50., n.z * 50.); }
    else if (kd == ${LOCK}) {
      float t = n.x, len = d.y * min(1., L / 260.) * grow, sd = d.w * 1.7; vec3 r = vec3(0., cos(p.y), sin(p.y));
      #define PT(t) (spine(p.x + len * (t) / L) + r * (fat(p.x) * 0.86 * mix(1., 0.8, (t)) + p.z * len * ((t) - 0.5 * (t) * (t)) + sin((t) * 6.5 - tm * 19. + sd) * len * 0.11 * (t)) + vec3(0., 0., cos((t) * 4. - tm * 13. + sd)) * len * 0.08 * (t))
      vec3 a = PT(t), b = PT(t + 0.04), dr = normalize(b - a), e = normalize(cross(dr, vec3(0.12, 0.1, 1.))), g = cross(dr, e); float w = d.z * grow * (0.5 + 1.7 * t) * pow(max(0., 1. - t), 0.85) + 0.05;
      m = e * n.y + g * n.z; q = a + m * w; vV = t; vP = vec3(t * len, n.y * 14. + sd * 9., n.z * 14.);
    } else if (kd == ${RUFF}) {                                                                  // tufts of flame off its cheeks and crown, blown back
      float t = n.x, len = d.y, sd = d.w * 1.7; vec3 r = normalize(p - vec3(26., -8., 0.));
      #define PR(t) (p + r * len * 0.62 * ((t) - 0.55 * (t) * (t)) + vec3(-1., -0.12, 0.) * len * (t) * (0.35 + 0.65 * (t)) + vec3(0.1, 0.6, 0.6) * sin((t) * 4.6 - tm * 19. + sd) * len * 0.12 * (t))
      vec3 a = PR(t), b = PR(t + 0.04), dr = normalize(b - a), e = normalize(cross(dr, vec3(0.12, 0.1, 1.))), g = cross(dr, e); float w = d.z * (0.5 + 1.7 * t) * pow(max(0., 1. - t), 0.85) + 0.05;
      m = e * n.y + g * n.z; q = R * (a + m * w) + T; m = normalize(N * m); vV = t; vP = vec3(-t * len, n.y * 14. + sd * 9., n.z * 14.);
    } else { q = R * p + T; m = normalize(N * n); if (kd == ${PAW} && d.z > 0.5) vP = R * p; }
    q += m * ol; float s = 1. + q.z / ${D3.PERSP}.; vN = m; float z = q.z - (ol > 0. ? (kd >= 4 && kd != 7 ? 150. : ol * 2. + 1.5) : 0.);
    gl_Position = vec4((q.x * s - box.x) / box.z, -(q.y * s + q.z * ${D3.TILT} - box.y) / box.w, -z / 400., 1.);
  }`;
const FIRE = `  float h3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float vn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
  vec3 fire(float h) { h = clamp(h, 0., 1.); vec3 c = mix(vec3(0.40, 0.03, 0.02), vec3(0.86, 0.13, 0.04), smoothstep(0.02, 0.22, h)); c = mix(c, vec3(1., 0.42, 0.05), smoothstep(0.22, 0.42, h)); c = mix(c, vec3(1., 0.70, 0.12), smoothstep(0.42, 0.60, h)); c = mix(c, vec3(1., 0.90, 0.32), smoothstep(0.60, 0.78, h)); return mix(c, vec3(1., 0.985, 0.82), smoothstep(0.80, 0.98, h)); }
`;
const FS = `#version 300 es
  precision highp float; in vec3 vN, vP; in vec4 vD; in float vV; uniform float ol, tm, gone, heat0; out vec4 o;
${FIRE}  void main() {
    int kd = int(vD.x + 0.5); vec3 n = normalize(vN); if (n.z < 0.) n = -n;
    bool lng = kd == ${BODY} || kd == ${LOCK}; vec3 fl = lng ? vec3(vP.x - tm * 620., vP.yz) : vec3(vP.x + tm * 230., vP.yz), sc = lng ? vec3(0.011, 0.085, 0.085) : vec3(0.03, 0.075, 0.075);
    float a = vn(fl * sc), b = vn(fl * sc * 2.3 + 7.), f = a * 0.65 + b * 0.35, l = dot(n, normalize(vec3(0.42, -0.62, 0.66)));
    if (gone > 0. && f < gone * 1.15 - 0.12) discard;                                        // (burning away)
    if (kd == ${BODY} && vV > 0.55 && f < (vV - 0.55) * 1.5) discard;
    if (kd != ${BODY} && vV > 0.6 && b < (vV - 0.6) * 1.1) discard;
    if (ol > 0.) { o = vec4(lng || kd == ${RUFF} ? vec3(0.72, 0.09, 0.02) : vec3(0.40, 0.03, 0.02), 1.); return; }
    if (kd == ${EYE}) { o = vec4(abs(vD.y - 0.35) < 0.10 ? vec3(0.55, 0.05, 0.01) : vec3(1., 1., 0.92), 1.); return; }
    if (kd == ${TOOTH}) { o = vec4(mix(vec3(1., 0.66, 0.2), vec3(1., 0.99, 0.88), smoothstep(-0.35, 0.25, l + vD.y * 0.4)), 1.); return; }
    if (kd == ${MOUTH}) { float k = smoothstep(75., 0., vP.x); o = vec4(fire(0.10 + 0.72 * k * k + 0.22 * (f - 0.4) + 0.12 * l), 1.); return; }
    float edge = 1. - n.z, h = 0.36 + 0.34 * l - 0.24 * edge * edge + 1.0 * (f - 0.48) + heat0;
    if (kd == ${FUR}) {
      vec3 p = vP; float az = abs(p.z), w = vn(p * 0.045) * 2.6, r = length((p - vec3(66., -14., 0.)) * vec3(1., 1., 0.75));
      float st = smoothstep(0.25, 0.5, sin(r * 0.27 + w * 1.3)) * smoothstep(42., 26., p.x) * smoothstep(0.34, 0.50, vn(p * vec3(0.05, 0.075, 0.075) + 3.)); h -= 0.55 * st;                  // stripes, bending round from its face
      float wr = smoothstep(0.62, 0.85, sin(p.x * 0.52 + az * 0.30)) * smoothstep(50., 58., p.x) * smoothstep(96., 88., p.x) * smoothstep(-14., -22., p.y); h -= 0.34 * wr;   // the snarl: its nose wrinkled up
      vec2 g = vec2(p.x * 0.125 + p.y * 0.05, p.y * 0.17); vec2 c = fract(g) - 0.5; h -= 0.5 * smoothstep(0.24, 0.14, length(c)) * smoothstep(62., 67., p.x) * smoothstep(96., 91., p.x) * smoothstep(-17., -13., p.y) * smoothstep(8., 4., p.y);   // whisker spots
      h -= 0.5 * smoothstep(13., 6., length((p - vec3(45., -29.5, sign(p.z) * 30.)) * vec3(0.55, 1.35, 0.5)));                                                       // dark round the eyes
      h += 0.07 * smoothstep(40., 80., p.x); h = mix(h, 0.10 + 0.55 * smoothstep(75., 5., p.x) + 0.10 * l + 0.2 * (f - 0.45), vD.y); h = mix(h, 0.08 + 0.24 * max(0., l), vD.z);   // the inside of its mouth, hotter toward the throat; its nose
    } else if (kd == ${PAW}) { if (vD.z > 0.5) h -= 0.42 * smoothstep(0.55, 0.75, sin(vD.y * 17. + a * 5.)); else h += 0.02; }
    else if (kd == ${BODY}) { float s = sin(vP.x * 0.125 + a * 3.4 + abs(vP.z) * 0.05); h -= 0.46 * smoothstep(0.5, 0.75, s) * smoothstep(38., -12., vP.y) * (1. - vV); h += 0.06 - 0.34 * vV * vV; }
    else { h += 0.36 - 0.80 * vV + 0.16 * sin(vD.w * 2.4); }
    vec3 c = fire(floor(h * 11. + 0.5) / 11. * 0.55 + h * 0.45);                              // (a little stepped, like it's painted)
    if (kd == ${LOCK} && fract(vD.w * 0.137) < 0.10) c = mix(c, fract(vD.w * 0.31) < 0.5 ? vec3(0.62, 0.86, 0.62) : vec3(0.93, 0.55, 0.72), 0.45 * smoothstep(0.1, 0.5, vV) * n.z);   // the odd strand burning another colour
    o = vec4(c, 1.);
  }`;
let G = null, bad = false;
function prog(gl) {
  if (G && G.gl === gl) return G; const sh = (t, s) => { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) throw new Error('flame tiger: ' + gl.getShaderInfoLog(q)); return q; }, pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('flame tiger: ' + gl.getProgramInfoLog(pr));
  const u = {}; for (const k of ['box', 'ol', 'tm', 'L', 'sweep', 'grow', 'R', 'N', 'T', 'gone', 'heat0']) u[k] = gl.getUniformLocation(pr, k); return G = { gl, pr, u };
}
function ready(gl, m) { if (m.gl === gl) return m.vao; m.gl = gl; m.vao = gl.createVertexArray(); gl.bindVertexArray(m.vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, m.V, gl.STATIC_DRAW); [[0, 3, 0], [1, 3, 12], [2, 4, 24]].forEach(([k, n, o]) => { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, n, gl.FLOAT, false, STR * 4, o); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.I, gl.STATIC_DRAW); gl.bindVertexArray(null); return m.vao; }

const I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1], mm = (a, b) => { const o = []; for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o.push(a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2]); return o; }, mv = (a, p) => [0, 1, 2].map(r => a[r] * p[0] + a[3 + r] * p[1] + a[6 + r] * p[2]);
const rz = a => [Math.cos(a), Math.sin(a), 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 1], ry = a => [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)];
Object.assign(FIRE3, { STR, ell, cap, join, cut, skin, fang, orbM, tuft, smo, ready, FIRE, pawD, mm, mv, rz, ry, bone: MAKE.bone });
// ---- PUTTING IT TOGETHER ----
const about = (R, piv, T) => ({ R, N: R, T: add(T, sub(piv, mv(R, piv))) });                      // turned about a point of its own
function limbs(J, t, land, grow) {                                                                 // its front legs: reaching out and raking back, one after the other - and both slamming down on the bite
  for (const s of [-1, 1]) {
    const ph = t * 15 + (s > 0 ? 0 : 2.5), reach = lerp(Math.cos(ph), 0.9, land), lift = lerp(Math.max(0, Math.sin(ph)), 0, land), sh = [-84, 24, s * 36], paw = [lerp(-104, s > 0 ? -6 : 62, reach * 0.5 + 0.5), 58 - 30 * lift, s * 56], mid = mul(add(sh, paw), 0.5), el = [mid[0] - 22, mid[1] + 8, s * 58];
    for (const [a, b, w] of [[sh, el, 25], [el, paw, 17]]) { const d = sub(b, a), y = nrm(d), x = nrm(crs(y, [0, 0, 1])), z = crs(x, y); J.push({ m: 'bone', R: [...mul(x, w * grow), ...d, ...mul(z, w * grow)], N: [...x, ...y, ...z], T: a }); }
    const R = mm(ry(0.2), rz(-0.55 * lift + 0.28 * (1 - reach) * (1 - land))); J.push({ m: 'paw', R: R.map(v => v * grow), N: R, T: paw });
  }
}
const ok = () => !bad && D3.on && D3.ready && !D3.dead && !sketch && !pixelMode && (D3.gl || d3Init()) && !D3.gl.isContextLost();
const flat0 = drawTiger; drawTiger = function (s) {
  if (!ok()) return flat0(s);
  try { tiger(s); } catch (e) { console.warn(e); bad = true; flat0(s); }
};
const soft = document.createElement('canvas'); soft.width = 80; soft.height = 48;
function tiger(s) {
  const gl = D3.gl, { pr, u } = prog(gl), t = time, run = s.state === 'run', fade = s.state === 'fade' ? clamp(s.t / TIGER.fade, 0, 1) : 0, bite = s.state === 'chomp' ? easeOut(clamp(s.t / TIGER.chomp, 0, 1)) : fade ? 1 : 0;
  const out = easeOut(clamp(s.dist / 170, 0, 1)), grow = lerp(0.55, 1, out), L = clamp(s.dist - 20, 60, 430) * (1 - 0.35 * fade), size = 1.1 * lerp(0.6, 1, out) * (1 + 0.16 * fade), bob = Math.sin(t * 15) * 5 * (1 - bite);
  const roar = run ? lerp(0.35, 1, clamp(s.dist / 200, 0, 1)) + 0.05 * Math.sin(t * 55) : 1 - bite, pitch = lerp(0.10, -0.30, roar) + 0.03 * Math.sin(t * 15 + 1), yaw = 0.40;
  const H = [6, -12 + bob, 0], P0 = [-10, 6, 0], HS = 1.2 * grow, big = R => ({ ...R, R: R.R.map(v => v * HS), T: add(H, mul(sub(R.T, H), HS)) }), head = big(about(mm(ry(yaw), rz(pitch)), P0, H)), J = [], hinge = add(mv(head.R, [-4, 10, 0]), head.T), jr = mm(ry(yaw), rz(pitch + 0.95 * roar)), jR = jr.map(v => v * HS);
  J.push({ m: 'body', R: I3, N: I3, T: [0, 0, 0] }, { m: 'locks', R: I3, N: I3, T: [0, 0, 0] }, { m: 'head', ...head }, { m: 'ruff', ...head }, { m: 'throat', ...big(about(mm(ry(yaw), rz(pitch + 0.3 * roar)), P0, H)) }, { m: 'jaw', R: jR, N: jr, T: sub(hinge, mv(jR, [-4, 10, 0])) }); limbs(J, t, bite, grow);
  const x0 = -L - 60 - 200 * Math.min(1, L / 260), x1 = 190, y0 = -190, y1 = 190, bw = x1 - x0, bh = y1 - y0, light = fade ? 1 - fade : 1;
  FX3.light(s.x, s.y, 96, '#ffb02e', light); FX3.light(s.x - s.dir * L * 0.55, s.y, 80, '#ff7a1a', 0.7 * light);   // (it lights the floor as it goes)
  ctx.save(); ctx.translate(s.x - s.dir * 34, s.y - 16); ctx.scale(s.dir * size, size);   // (set back a little, so whoever it catches hangs between its teeth)
  // the glow it throws round itself
  const halo = (x, y, rx, ry1, c, a) => { ctx.save(); ctx.translate(x, y); ctx.scale(rx, ry1); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(0.5, `rgba(${c},${a * 0.36})`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, PI2); ctx.fill(); ctx.restore(); };
  ctx.globalCompositeOperation = 'lighter'; halo(10, -6, 215, 190, '255,110,20', 0.6 * light); halo(-L * 0.5, 4, L * 0.62 + 60, 135, '255,80,10', 0.42 * light); ctx.globalCompositeOperation = 'source-over';
  const m = ctx.getTransform(), px = Math.hypot(m.a, m.b), k = Math.min(px, D3.size / bw, D3.size / bh), w = Math.max(1, Math.ceil(bw * k)), h = Math.max(1, Math.ceil(bh * k)), low = lowQuality();
  gl.viewport(0, 0, w, h); gl.scissor(0, 0, w + 4, h + 4); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(pr);
  gl.uniform4f(u.box, (x0 + x1) / 2, (y0 + y1) / 2, bw / 2, bh / 2); gl.uniform1f(u.tm, t % 100); gl.uniform1f(u.L, L); gl.uniform1f(u.sweep, 34); gl.uniform1f(u.grow, grow); gl.uniform1f(u.gone, fade); gl.uniform1f(u.heat0, s.state === 'chomp' ? 0.10 * bite : 0.10 * (1 - fade));
  for (const ol of [2.4, 0]) { gl.uniform1f(u.ol, ol); for (const j of J) { const M = shape(j.m); gl.bindVertexArray(ready(gl, M)); gl.uniformMatrix3fv(u.R, false, j.R); gl.uniformMatrix3fv(u.N, false, j.N); gl.uniform3f(u.T, ...j.T); const one = 7 * 11 * 6, n = low && j.m === 'locks' ? Math.floor(M.I.length / one / 2) * one : M.I.length; gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, 0); } }
  gl.bindVertexArray(null); ctx.imageSmoothingEnabled = true; ctx.globalAlpha = Math.min(1, light * 1.6); ctx.drawImage(D3.cv, 0, D3.size - h, w, h, x0, y0, bw, bh); ctx.globalAlpha = 1;
  { const c = soft.getContext('2d'); c.globalCompositeOperation = 'copy'; c.drawImage(D3.cv, 0, D3.size - h, w, h, 0, 0, 80, 48); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.22 * light; ctx.drawImage(soft, x0, y0, bw, bh); ctx.globalAlpha = 1; }   // (it blooms: a tiny blurred copy laid over it as light)
  ctx.globalCompositeOperation = 'lighter'; if (roar > 0.1) halo(34, 14, 62, 50, '255,190,70', 0.55 * roar * light); halo(50, -42, 34, 22, '255,240,170', 0.4 * light); if (bite && !run) halo(90, 4, 150, 120, '255,220,120', 0.7 * bite * light);   // its throat, its eye, the bite
  ctx.restore();
}
// (sculpting it takes a moment, so it's done as a match with Sevon in it starts, one piece at a time, not when he lets it go)
let made = 0; const parts = Object.keys(MAKE), warm = () => { if (made < parts.length) { shape(parts[made++]); setTimeout(warm, 40); } else if (ok()) try { const gl = D3.gl; prog(gl); for (const k of parts) ready(gl, shape(k)); } catch (e) { console.warn(e); bad = true; } };
{ const s0 = startMatch; startMatch = function (...a) { const r = s0.apply(this, a); if (!made && fighters.some(f => f.char === 'SEVON')) setTimeout(warm, 120); return r; }; }
}
