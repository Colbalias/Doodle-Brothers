'use strict';
// ---------------- THE DRAGONS, IN 2.5D ----------------
// One sculpted dragon - long snout, antlers, whiskers, a mane, clawed arms, a body that follows wherever its head has been - in two skins:
//   FIRE  Sevon's NINTH FORM: RENGOKU - it climbs up round him out of a ring of flame as he breathes in, he rides it, it bursts in a sea of fire
//   GOLD  Hunter's DRAGON FIST - gleaming scales and a mane of golden ki
// Drawing only: how they move, what they catch and when they go off are still updateDragon (05-ultimates.js) and stepHunterDragonFist (07-hits-grabs.js).
{
const { add, sub, mul, crs, nrm, dot, mix, PI2 } = R3.kit, { STR, ell, cap, join, cut, skin, fang, orbM, tuft, smo, ready, FIRE, pawD } = FIRE3;
const HEAD = 0, TOOTH = 1, EYE = 3, BODY = 4, LOCK = 5, RUFF = 8, HORN = 9, WHISK = 10, RISE = 11, BURST = 12, BALL = 13, LIMB = 7, NP = 48;

// ---- SCULPTING (its own units: x = the way it looks, y = down, z = toward us when it's facing right) ----
const headD = (x, y, z) => { z = Math.abs(z);
  let d = ell(x, y, z, [0, -8, 0], [36, 30, 28]); d = join(d, ell(x, y, z, [-30, 0, 0], [36, 29, 28]), 16);
  d = join(d, cap(x, y, z, [18, -13, 0], [88, -10, 0], 21, 14), 12); d = join(d, ell(x, y, z, [93, -11, 0], [17, 13, 18]), 8);   // the long snout and its lip
  d = join(d, ell(x, y, z, [97, -23, 9], [11, 8, 7.5]), 6); d = join(d, cap(x, y, z, [30, -33, 0], [74, -24, 0], 7, 5), 8);      // nostrils, the ridge down its nose
  d = join(d, cap(x, y, z, [2, -35, 17], [46, -24, 20], 10, 7), 5); d = join(d, cap(x, y, z, [6, -36, 20], [-26, -54, 30], 8, 1), 5);   // heavy brows sweeping back into spikes
  d = join(d, ell(x, y, z, [8, 3, 21], [25, 17, 12]), 9); d = join(d, cap(x, y, z, [2, 4, 27], [-30, 12, 42], 8, 1), 6);        // cheeks, and the spikes off them
  d = cut(d, ell(x, y, z, [33, -16, 26], [13, 6, 9]), 4); d = cut(d, ell(x, y, z, [106, -23, 11], [5, 3, 3.4]), 2);             // eye sockets, nostrils
  d = cut(d, ell(x, y, z, [56, 8, 0], [46, 11, 11]), 5); return cut(d, Math.max(4 - y, 14 - x), 5); };
const jawD = (x, y, z) => { z = Math.abs(z);
  let d = cap(x, y, z, [-6, 9, 20], [78, 14, 11], 11, 8.5); d = join(d, ell(x, y, z, [84, 15, 0], [14, 10, 14]), 8); d = join(d, ell(x, y, z, [40, 21, 0], [46, 7, 15]), 7);
  d = join(d, cap(x, y, z, [80, 20, 0], [62, 46, 0], 7, 1), 7); d = join(d, cap(x, y, z, [34, 22, 13], [10, 38, 20], 6, 1), 6); return cut(d, ell(x, y, z, [44, 3, 0], [45, 10, 10]), 4); };
const MAKE = {
  body: K => { const C = 28, R = 120; for (let r = 0; r <= R; r++) for (let i = 0; i <= C; i++) { const a = i / C * PI2; K.V.push(r / R, a, 0, 0, Math.cos(a), Math.sin(a), BODY, 0, 0, 0); } for (let r = 0; r < R; r++) for (let i = 0; i < C; i++) { const a = r * (C + 1) + i, c = a + C + 1; K.I.push(a, c, a + 1, a + 1, c, c + 1); } },
  head: K => { skin(K, headD, [-72, -62, -52], [118, 36, 52], 2.8, HEAD, p => [smo(-3, 2, p[1]) * smo(14, 20, p[0]) * smo(14, 10, Math.abs(p[2])), 0]);
    for (const s of [-1, 1]) { fang(K, [[92, -1, s * 12], [99, 11, s * 14], [92, 25, s * 12]], 5, TOOTH, 9, 8); for (let i = 0; i < 6; i++) { const x = 80 - i * 10.5, l = i % 2 ? 9 : 13; fang(K, [[x, -1, s * (13 + i * 0.9)], [x + 1, l * 0.6, s * (14 + i * 0.9)], [x - 2, l, s * (13 + i * 0.9)]], 3.2); } fang(K, [[104, 0, s * 4], [106, 5, s * 4], [104, 9, s * 4]], 2.4); orbM(K, [32, -16.5, s * 20], [9.5, 4.4, 6], EYE);
      fang(K, [[-8, -30, s * 14], [-40, -62, s * 26], [-98, -70, s * 40]], 7.5, HORN, 10, 16); fang(K, [[-38, -53, s * 24], [-46, -78, s * 30], [-74, -98, s * 38]], 5, HORN, 8, 10); fang(K, [[-62, -62, s * 31], [-78, -56, s * 40], [-98, -46, s * 48]], 4, HORN, 8, 8); } },
  jaw: K => { skin(K, jawD, [-26, -8, -38], [106, 54, 38], 2.8, HEAD, p => [smo(16, 11, p[1]) * smo(0, 8, p[0]) * smo(12, 9, Math.abs(p[2])) * smo(94, 87, p[0]), 0]);
    for (const s of [-1, 1]) { fang(K, [[88, 9, s * 10], [94, -3, s * 11], [87, -15, s * 10]], 4.4, TOOTH, 9, 8); for (let i = 0; i < 5; i++) { const x = 74 - i * 11, l = i % 2 ? 8 : 11; fang(K, [[x, 8, s * (11 + i * 1.3)], [x + 1, 3, s * (12 + i * 1.3)], [x - 2, 7 - l, s * (11 + i * 1.3)]], 3); } } fang(K, [[4, 14, 0], [50, -6, 0], [84, 6, 0]], 8, WHISK + 90, 10, 14); },
  whisk: K => { for (const s of [-1, 1]) { tuft(K, [100, -10, s * 14], WHISK, 150, 2.6, s); tuft(K, [84, 2, s * 16], WHISK, 104, 2, s * 2); } },
  ruff: K => { const h = q => hash(q * 2.71 + 3); let n = 0; for (const [cx, m, len, w] of [[-0.2, 14, 62, 7], [-0.55, 17, 88, 9], [-0.85, 16, 108, 10]]) for (let i = 0; i < m; i++, n++) { const a = (i + 0.5 * (n % 2) + 0.4 * h(n)) / m * PI2, q = Math.sqrt(1 - cx * cx), D = [cx, Math.cos(a) * q, Math.sin(a) * q]; let k = 14; while (k < 80 && headD(D[0] * k - 6, -5 + D[1] * k, D[2] * k) < 0) k += 1.5; tuft(K, [D[0] * (k - 4) - 6, -5 + D[1] * (k - 4), D[2] * (k - 4)], RUFF, len * (0.7 + 0.6 * h(n + 40)), w * (0.75 + 0.5 * h(n + 80)), n); } },
  // the mane, running on down its back as a crest (a = 0 is the top of its back) ...
  crest: K => { const h = q => hash(q * 1.91 + 7); let n = 0; for (let i = 0; i < 96; i++, n++) { const v = 0.01 + 0.95 * Math.pow(i / 96, 1.12); tuft(K, [v, (h(n) - 0.5) * (v < 0.08 ? 2.6 : 0.75), 0.62 + 0.3 * h(n + 50)], LOCK, (54 + 40 * h(n + 20)) * (1.25 - 0.6 * v), (6.5 + 4 * h(n + 30)) * (1.1 - 0.45 * v), n); } },
  // ... and, on the one made of fire, flames streaming off the rest of it
  lick: K => { const h = q => hash(q * 3.17 + 1); for (let n = 0; n < 90; n++) { const v = 0.04 + 0.92 * n / 90; tuft(K, [v, 0.7 + (PI2 - 1.4) * h(n), 0.12 + 0.2 * h(n + 9)], LOCK, 70 + 60 * h(n + 5), 6 + 5 * h(n + 3), n + 200); } },
  paw: K => { skin(K, pawD, [-58, -40, -36], [46, 26, 36], 3.4, LIMB); for (let i = 0; i < 4; i++) { const z = (i - 1.5) * 12.5, x = i === 1 || i === 2 ? 5 : 0; fang(K, [[28 + x, 1, z], [54 + x, -3, z * 1.25], [62 + x, 22, z * 1.3]], 5, TOOTH, 8, 8); } },
  bone: FIRE3.bone,
  ring: K => { const h = q => hash(q * 2.33 + 11); for (let n = 0; n < 84; n++) tuft(K, [n * 2.399, 0.78 + 0.44 * h(n), h(n + 40)], RISE, 0.45 + 0.75 * h(n + 20), 0.075 + 0.07 * h(n + 60), n); },
  burst: K => { const h = q => hash(q * 1.77 + 2); for (let n = 0; n < 190; n++) { const y = 1 - 2 * (n + 0.5) / 190, q = Math.sqrt(1 - y * y), a = n * 2.399; tuft(K, [Math.cos(a) * q, y, Math.sin(a) * q], BURST, 0.35 + 1.15 * Math.pow(h(n), 1.6), 0.035 + 0.06 * h(n + 30), n); } },
  ball: K => orbM(K, [0, 0, 0], [1, 1, 1], BALL, 48, 30),
};
const shapes = new Map(), shape = k => { let m = shapes.get(k); if (!m) { const K = { V: [], I: [] }; MAKE[k](K); shapes.set(k, m = { V: new Float32Array(K.V), I: new Uint16Array(K.I), gl: null }); } return m; };

// ---- THE GRAPHICS CARD'S SIDE ----
const VS = `#version 300 es
  layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec4 d;
  uniform vec4 box, puff; uniform float ol, tm, L, sz, mane; uniform mat3 R, N; uniform vec3 T; uniform vec4 pts[${NP}]; uniform vec3 ups[${NP}]; out vec3 vN, vP; out vec4 vD; out float vV, vZ;
  vec4 at(float v) { float f = clamp(v, 0., 1.) * ${NP - 1}.; int i = min(int(f), ${NP - 2}); float t = f - float(i); vec4 a = pts[max(i - 1, 0)], b = pts[i], c = pts[i + 1], e = pts[min(i + 2, ${NP - 1})]; vec4 q = 0.5 * (2. * b + (c - a) * t + (2. * a - 5. * b + 4. * c - e) * t * t + (3. * b - a - 3. * c + e) * t * t * t); if (v > 1.) q.xyz += (pts[${NP - 1}].xyz - pts[${NP - 2}].xyz) * (v - 1.) * ${NP - 1}.; return q; }
  void main() {
    vec3 q, m; vP = p; vD = d; vV = 0.; int kd = int(d.x + 0.5); float t = n.x;
    if (kd == ${BODY} || kd == ${LOCK}) {
      vec4 c = at(p.x); vec3 tn = normalize(at(p.x + 0.012).xyz - at(p.x - 0.012).xyz + vec3(1e-5)); float f = clamp(p.x, 0., 1.) * ${NP - 1}.; int i = min(int(f), ${NP - 2}); vec3 up = mix(ups[i], ups[i + 1], f - float(i)); up = normalize(up - tn * dot(up, tn) + vec3(0., 0., 1e-4)); vec3 sd = cross(tn, up);
      if (kd == ${BODY}) { m = up * n.y + sd * n.z; q = c.xyz + m * c.w; vV = p.x; vP = vec3(p.x * L / sz, p.y, 0.); }
      else { vec3 r = up * cos(p.y) + sd * sin(p.y); float len = d.y * sz * mane * min(1., L / (260. * sz)) * (0.35 + 0.65 * smoothstep(0., 12. * sz, c.w)), s = d.w * 1.7;
        #define PT(t) (at(p.x + len * 0.8 * (t) / L).xyz + r * (c.w * 0.86 * mix(1., 0.8, (t)) + p.z * len * ((t) - 0.45 * (t) * (t)) + sin((t) * 6. - tm * 17. + s) * len * 0.10 * (t)) + cross(r, tn) * cos((t) * 4. - tm * 12. + s) * len * 0.09 * (t))
        vec3 a = PT(t), b = PT(t + 0.04), dr = normalize(b - a), e = normalize(cross(dr, vec3(0.12, 0.1, 1.))), g = cross(dr, e); float w = d.z * sz * (0.5 + 1.7 * t) * pow(max(0., 1. - t), 0.85) + 0.05;
        m = e * n.y + g * n.z; q = a + m * w; vV = t; vP = vec3(t * len, n.y * 14. + s * 9., n.z * 14.); }
    } else if (kd == ${RUFF} || kd == ${WHISK}) {
      float len = d.y, s = d.w * 1.7; vec3 r = normalize(p - vec3(30., -6., 0.)); float sg = sign(d.w); bool wh = kd == ${WHISK};
      #define PR(t) (wh ? p + vec3(26. * sin((t) * 3.1) - len * (t) * (t), -30. * sin((t) * 2.6) + 13. * (t) * sin((t) * 7. - tm * 9. + s), sg * (44. * sin((t) * 1.9) + 9. * (t) * sin((t) * 6. - tm * 7.))) : p + r * len * 0.55 * ((t) - 0.55 * (t) * (t)) + vec3(-1., -0.14, 0.) * len * (t) * (0.4 + 0.6 * (t)) + vec3(0.1, 0.6, 0.6) * sin((t) * 4.6 - tm * 16. + s) * len * 0.12 * (t))
      vec3 a = PR(t), b = PR(t + 0.04), dr = normalize(b - a), e = normalize(cross(dr, vec3(0.12, 0.1, 1.))), g = cross(dr, e); float w = d.z * (wh ? 1.1 - t : (0.5 + 1.7 * t) * pow(max(0., 1. - t), 0.85)) + 0.05;
      m = e * n.y + g * n.z; q = R * (a + m * w) + T; m = normalize(N * m); vV = t; vP = vec3(-t * len, n.y * 14. + s * 9., n.z * 14.);
    } else if (kd == ${RISE} || kd == ${BURST}) {                                                 // flames climbing out of a ring on the floor (puff: how wide, how high) / blown out of a ball of fire (how big, how long)
      float s = d.w * 1.7, life = fract(tm * (0.9 + 0.5 * fract(d.w * 0.37)) + d.w * 0.618), len = d.y * puff.y, W = d.z * puff.y;
      if (kd == ${RISE}) { float A0 = p.x + tm * 1.5; len *= (0.35 + 0.65 * sin(life * 3.14)) * mix(1., puff.z, smoothstep(-0.3, 0.45, sin(A0))); W *= 0.5 + 0.5 * sin(life * 3.14);
        #define PU(t) vec3(cos(A0 + (t) * 0.8) * puff.x * p.y * (1. - 0.22 * (t)) + sin((t) * 6. - tm * 13. + s) * len * 0.07 * (t), 6. - (t) * len, sin(A0 + (t) * 0.8) * puff.x * p.y * (1. - 0.22 * (t)) * (1. - puff.w))
        vec3 a = PU(t), b = PU(t + 0.04), dr = normalize(b - a), e = normalize(cross(dr, vec3(0.12, 0.1, 1.))), g = cross(dr, e); m = e * n.y + g * n.z; q = T + a + m * (W * (0.7 + 1.2 * t) * pow(max(0., 1. - t), 0.8) + 0.05); }
      else {
        #define PB(t) (p * (puff.x * 0.72 + len * (t)) + vec3(0., -1., 0.) * len * 0.42 * (t) * (t) + vec3(p.y, -p.x, 0.3) * sin((t) * 5.5 - tm * 15. + s) * len * 0.12 * (t))
        vec3 a = PB(t), b = PB(t + 0.04), dr = normalize(b - a), e = normalize(cross(dr, vec3(0.12, 0.1, 1.))), g = cross(dr, e); m = e * n.y + g * n.z; q = T + a + m * (W * (0.7 + 1.4 * t) * pow(max(0., 1. - t), 0.8) + 0.05); }
      vV = t; vP = vec3(t * 90., n.y * 14. + s * 9., n.z * 14.);
    } else if (kd == ${BALL}) { m = n; float k = 1. + 0.09 * sin(p.x * 7. + tm * 15.) * sin(p.y * 6. - tm * 11.) + 0.06 * sin(p.z * 9. + tm * 9.); q = T + p * puff.x * k; vP = p * 60.; }
    else { q = R * p + T; m = normalize(N * n); if (kd == ${LIMB} && d.z > 0.5) vP = R * p; }
    q += m * ol; float s = 1. + q.z / ${D3.PERSP}.; vN = m; vZ = q.z; bool soft = kd == ${LOCK} || kd == ${RUFF} || kd >= ${RISE} && kd <= ${BALL}; float z = q.z - (ol > 0. ? (soft ? 120. : ol * 2. + 1.5) : 0.);
    gl_Position = vec4((q.x * s - box.x) / box.z, -(q.y * s + q.z * ${D3.TILT} - box.y) / box.w, -z / 460., 1.);
  }`;
const FS = `#version 300 es
  precision highp float; in vec3 vN, vP; in vec4 vD; in float vV, vZ; uniform float ol, tm, gone, heat0, gold, side; out vec4 o;
${FIRE}
  vec3 lux(float h) { h = clamp(h, 0., 1.); vec3 c = mix(vec3(0.36, 0.15, 0.02), vec3(0.74, 0.38, 0.03), smoothstep(0., 0.25, h)); c = mix(c, vec3(0.98, 0.69, 0.10), smoothstep(0.25, 0.5, h)); c = mix(c, vec3(1., 0.86, 0.30), smoothstep(0.5, 0.75, h)); return mix(c, vec3(1., 0.98, 0.80), smoothstep(0.8, 1., h)); }
  float scales(vec2 u) { float r = floor(u.x); u.y += 0.5 * mod(r, 2.); vec2 c = vec2(fract(u.x), fract(u.y) - 0.5); float e = length(vec2((1. - c.x) * 0.95, c.y * 1.15)); return smoothstep(0.50, 0.60, e) * (1. - smoothstep(0.72, 0.9, e)) + 0.35 * smoothstep(0.9, 1.05, e); }   // rows of overlapping scales: how near the edge of one
  void main() {
    if (side < 0. && vZ >= 0. || side > 0. && vZ < 0.) discard;                                // (only the half behind him, or the half in front)
    int kd = int(vD.x + 0.5); vec3 n = normalize(vN); if (n.z < 0.) n = -n; bool str = kd == ${BODY} || kd == ${LOCK} || kd == ${RISE} || kd == ${BURST};
    vec3 fl = str ? vec3((kd == ${BODY} ? vP.x : vP.x) - tm * (kd == ${BODY} ? 330. : 520.), kd == ${BODY} ? vec2(cos(vP.y), sin(vP.y)) * 34. : vP.yz) : vec3(vP.x + tm * 210., vP.yz), sc = str ? vec3(0.013, 0.075, 0.075) : vec3(0.035, 0.08, 0.08);
    float a = vn(fl * sc), b = vn(fl * sc * 2.3 + 7.), f = a * 0.65 + b * 0.35, l = dot(n, normalize(vec3(0.30, -0.66, 0.66)));
    bool lock = kd == ${LOCK} || kd == ${RUFF} || kd == ${RISE} || kd == ${BURST};
    if (gone > 0. && f < gone * 1.15 - 0.12) discard; if (lock && vV > 0.6 && b < (vV - 0.6) * 1.1) discard;
    if (ol > 0.) { o = vec4(gold > 0.5 ? (lock ? vec3(0.86, 0.42, 0.02) : vec3(0.30, 0.13, 0.01)) : (lock || kd == ${BODY} || kd == ${BALL} ? vec3(0.72, 0.09, 0.02) : vec3(0.40, 0.03, 0.02)), 1.); return; }
    if (kd == ${EYE}) { o = vec4(abs(vD.y - 0.35) < 0.12 ? (gold > 0.5 ? vec3(0.02, 0.25, 0.22) : vec3(0.55, 0.05, 0.01)) : (gold > 0.5 ? vec3(0.35, 1., 0.86) : vec3(1., 1., 0.92)), 1.); return; }
    if (kd == ${TOOTH}) { o = vec4(mix(gold > 0.5 ? vec3(0.80, 0.66, 0.42) : vec3(1., 0.66, 0.2), vec3(1., 0.99, 0.90), smoothstep(-0.35, 0.25, l + vD.y * 0.4)), 1.); return; }
    if (kd == ${WHISK + 90}) { o = vec4(gold > 0.5 ? mix(vec3(0.55, 0.06, 0.10), vec3(0.98, 0.36, 0.42), smoothstep(-0.2, 0.8, l)) : fire(0.45 + 0.3 * l - 0.3 * vD.y), 1.); return; }
    float edge = 1. - n.z, h; vec3 c;
    if (gold > 0.5 && !lock && kd != ${BALL}) {                                                  // GOLD: polished scales
      h = 0.44 + 0.46 * l - 0.20 * edge * edge; float shine = smoothstep(0.80, 0.93, l + 0.10 * (a - 0.5)), rim = smoothstep(0.55, 0.95, edge) * smoothstep(0.1, -0.5, l);
      if (kd == ${BODY}) { float ang = min(vP.y, 6.28319 - vP.y), belly = smoothstep(1.95, 2.10, ang); float k = scales(vec2(vP.x / 13., vP.y * 14. / 6.28319)); h -= 0.36 * k * (1. - belly); h = mix(h, 0.66 + 0.30 * l - 0.45 * smoothstep(0.80, 0.95, abs(fract(vP.x / 17.) * 2. - 1.)), belly); shine *= 1. - 0.6 * k; }
      else if (kd == ${HEAD}) { vec3 p = vP; h -= 0.20 * scales(vec2(-p.x / 11. + 40., p.y / 10. + abs(p.z) / 14.)) * smoothstep(50., 20., p.x) * (1. - vD.y); h -= 0.18 * smoothstep(0.6, 0.9, sin(p.x * 0.55 + abs(p.z) * 0.3)) * smoothstep(46., 54., p.x) * smoothstep(90., 82., p.x) * smoothstep(-12., -18., p.y); h -= 0.5 * smoothstep(13., 6., length((p - vec3(33., -16.5, sign(p.z) * 24.)) * vec3(0.55, 1.25, 0.5))); }
      else if (kd == ${LIMB}) h -= 0.26 * scales(vec2(vP.x / 9. + 30., vP.y / 9. + vP.z / 12.));
      c = lux(floor(h * 9. + 0.5) / 9. * 0.4 + h * 0.6); if (kd == ${HORN}) c = mix(vec3(0.62, 0.40, 0.16), vec3(1., 0.95, 0.74), smoothstep(-0.2, 0.6, l) * (0.55 + 0.45 * vD.y)) * (1. - 0.25 * smoothstep(0.6, 0.9, sin(vD.y * 60.))); if (kd == ${WHISK}) c = lux(0.62 + 0.3 * l);
      c = mix(c, vec3(1., 0.99, 0.90), 0.75 * shine); c += vec3(1., 0.62, 0.15) * rim * 0.45; if (kd == ${HEAD}) c = mix(c, mix(vec3(1., 0.78, 0.30), vec3(0.42, 0.04, 0.05), smoothstep(6., 40., vP.x)) * (0.75 + 0.35 * l), vD.y);
      o = vec4(c + heat0 * vec3(1., 0.85, 0.4), 1.); return;
    }
    h = 0.40 + 0.34 * l - 0.22 * edge * edge + 0.95 * (f - 0.48) + heat0;                         // FIRE
    if (kd == ${BODY}) { float ang = min(vP.y, 6.28319 - vP.y), belly = smoothstep(1.9, 2.2, ang), k = scales(vec2(vP.x / 13., vP.y * 14. / 6.28319)); h -= 0.30 * k * (1. - belly) * (1. - 0.6 * vV); h += 0.16 * belly - 0.24 * vV * vV; }
    else if (kd == ${HEAD}) { vec3 p = vP; h -= 0.22 * scales(vec2(-p.x / 11. + 40., p.y / 10. + abs(p.z) / 14.)) * smoothstep(50., 20., p.x); h -= 0.30 * smoothstep(0.6, 0.9, sin(p.x * 0.55 + abs(p.z) * 0.3)) * smoothstep(46., 54., p.x) * smoothstep(90., 82., p.x) * smoothstep(-12., -18., p.y); h -= 0.55 * smoothstep(13., 6., length((p - vec3(33., -16.5, sign(p.z) * 24.)) * vec3(0.55, 1.25, 0.5))); h = mix(h, 0.10 + 0.6 * smoothstep(75., 5., p.x) + 0.1 * l + 0.2 * (f - 0.45), vD.y); }
    else if (kd == ${HORN}) h = 0.80 - 0.62 * vD.y + 0.22 * l; else if (kd == ${WHISK}) h = 0.72 - 0.3 * vV;
    else if (kd == ${LIMB}) h -= 0.20 * scales(vec2(vP.x / 9. + 30., vP.y / 9. + vP.z / 12.));
    else if (kd == ${BALL}) h = 0.62 + 0.25 * l + 1.1 * (f - 0.48) - 0.35 * edge + heat0;
    else h += 0.36 - 0.80 * vV + 0.16 * sin(vD.w * 2.4);
    h = floor(h * 11. + 0.5) / 11. * 0.55 + h * 0.45; c = gold > 0.5 ? mix(lux(h * 0.85 + (kd == ${RISE} ? -0.02 : 0.20)), fire(h + (kd == ${RISE} ? -0.06 : 0.12)), kd == ${RISE} ? 0.45 : 0.25) : fire(h); o = vec4(c, 1.);
  }`;
let G = null, bad = false;
function prog(gl) {
  if (G && G.gl === gl) return G; const sh = (t, s) => { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) throw new Error('dragon: ' + gl.getShaderInfoLog(q)); return q; }, pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('dragon: ' + gl.getProgramInfoLog(pr));
  const u = {}; for (const k of ['box', 'puff', 'ol', 'tm', 'L', 'sz', 'mane', 'R', 'N', 'T', 'pts', 'ups', 'gone', 'heat0', 'gold', 'side']) u[k] = gl.getUniformLocation(pr, k); return G = { gl, pr, u };
}
const ok = () => !bad && D3.on && D3.ready && !D3.dead && !sketch && !pixelMode && (D3.gl || d3Init()) && !D3.gl.isContextLost();
const I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1], soft = document.createElement('canvas'); soft.width = 96; soft.height = 72;

// ---- DRAWING ----
// everything is measured from O. set = the numbers for the graphics card; J = the pieces; box = what part of the world to cover
function show(O, J, box, set, o = {}) {
  const gl = D3.gl, { pr, u } = prog(gl), [x0, y0, x1, y1] = box, bw = x1 - x0, bh = y1 - y0, m = ctx.getTransform(), px = Math.hypot(m.a, m.b), k = Math.min(px, D3.size / bw, D3.size / bh), w = Math.max(1, Math.ceil(bw * k)), h = Math.max(1, Math.ceil(bh * k)), low = lowQuality();
  gl.viewport(0, 0, w, h); gl.scissor(0, 0, w + 4, h + 4); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(pr);
  gl.uniform4f(u.box, (x0 + x1) / 2, (y0 + y1) / 2, bw / 2, bh / 2); gl.uniform1f(u.tm, time % 100); gl.uniform1f(u.L, set.L || 1); gl.uniform1f(u.sz, set.sz || 1); gl.uniform1f(u.mane, set.mane || 1); gl.uniform1f(u.gone, set.gone || 0); gl.uniform1f(u.heat0, set.heat || 0); gl.uniform1f(u.gold, set.gold ? 1 : 0); gl.uniform1f(u.side, o.side || 0); if (set.P) { gl.uniform4fv(u.pts, set.P); gl.uniform3fv(u.ups, set.U); }
  for (const ol of [o.ol || 2.2, 0]) { gl.uniform1f(u.ol, ol); for (const j of J) { const M = shape(j.m), one = 7 * 11 * 6, thin = low && 'crest lick ring burst'.includes(j.m); gl.bindVertexArray(ready(gl, M)); gl.uniformMatrix3fv(u.R, false, j.R || I3); gl.uniformMatrix3fv(u.N, false, j.N || I3); gl.uniform3f(u.T, ...(j.T || [0, 0, 0])); gl.uniform4f(u.puff, ...(j.puff || [1, 1, 1, 0])); if (thin) { for (let i = 0; i < M.I.length / one; i += 2) gl.drawElements(gl.TRIANGLES, one, gl.UNSIGNED_SHORT, i * one * 2); } else gl.drawElements(gl.TRIANGLES, M.I.length, gl.UNSIGNED_SHORT, 0); } }
  gl.bindVertexArray(null); ctx.save(); ctx.translate(O[0], O[1]); ctx.imageSmoothingEnabled = true; const al = ctx.globalAlpha * (o.alpha ?? 1); ctx.globalAlpha = al; ctx.drawImage(D3.cv, 0, D3.size - h, w, h, x0, y0, bw, bh);
  const c = soft.getContext('2d'); c.globalCompositeOperation = 'copy'; c.drawImage(D3.cv, 0, D3.size - h, w, h, 0, 0, 96, 72); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = al * (set.gold ? 0.16 : 0.24); ctx.drawImage(soft, x0, y0, bw, bh); ctx.restore();   // (it blooms)
}
const halo = (x, y, r, c, a) => { if (a <= 0.01 || r <= 0) return; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(0.5, `rgba(${c},${a * 0.34})`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, PI2); ctx.fill(); ctx.restore(); };
// THE DRAGON. path: where it lies, from its head back to its tail, each { p: [x, y, z], u: which way its back is }. o: size, jaw 0-1, gold, gone, arms, look (a direction for its face)
function build(O, path, o) {
  const D = [0]; for (let i = 1; i < path.length; i++) D.push(D[i - 1] + Math.hypot(...sub(path[i].p, path[i - 1].p))); const full = D[D.length - 1], L = Math.min(full, o.max || 1e9), sz = o.size; if (L < 14) return null;
  const P = new Float32Array(NP * 4), U = new Float32Array(NP * 3), pt = [], up = []; let k = 0, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let i = 0; i < NP; i++) { const v = i / (NP - 1), s = v * L; while (k < D.length - 2 && D[k + 1] < s) k++; const t = clamp((s - D[k]) / ((D[k + 1] - D[k]) || 1), 0, 1); pt.push(sub(mix(path[k].p, path[k + 1].p, t), O)); up.push(nrm(mix(path[k].u, path[k + 1].u, t))); }
  for (let i = 0; i < NP; i++) { const v = i / (NP - 1), s = v * L / sz, amp = (o.wave ?? 9) * sz * Math.min(1, v * 4), d = nrm(sub(pt[Math.min(NP - 1, i + 1)], pt[Math.max(0, i - 1)])), q = add(add(pt[i], up[i], amp * Math.sin(s / 34 - time * 9)), crs(d, up[i]), amp * 0.9 * Math.sin(s / 41 - time * 7 + 1)), r = sz * 30 * (o.slim || 1) * Math.min(1, L / (190 * sz)) * lerp(0.82, 1.08, smo(0, 0.2, v)) * Math.pow(1 - v, 0.55) + 0.4;
    P.set([...q, r], i * 4); U.set(up[i], i * 3); const e = 1 + q[2] / D3.PERSP, X = q[0] * e, Y = q[1] * e + q[2] * D3.TILT, mg = i < 4 ? 235 * sz * Math.max(1, e) : r + 74 * sz; x0 = Math.min(x0, X - mg); x1 = Math.max(x1, X + mg); y0 = Math.min(y0, Y - mg); y1 = Math.max(y1, Y + mg); }
  let X = o.look || nrm(sub(pt[0], pt[3])); X = nrm(add(X, [0, 0, 1], 0.34)); let Y = mul(up[0], -1); Y = nrm(add(Y, X, -dot(Y, X))); const roar = o.jaw, tip = 0.30 * roar, Z = crs(X, Y), rot = a => { const c = Math.cos(a), s = Math.sin(a); return [...add(mul(X, c), Y, s), ...add(mul(X, -s), Y, c), ...Z]; }, S = R => R.map(v => v * sz), HR = rot(-tip), JR = rot(0.62 * roar - tip * 0.2), H = [P[0], P[1], P[2]], piv = [-2, 8, 0], mv = FIRE3.mv, T = sub(add(H, mv(S(HR), piv)), mv(S(JR), piv));
  const hd = { R: S(HR), N: HR, T: H }, J = [{ m: 'body' }, { m: 'crest' }]; if (!o.gold) J.push({ m: 'lick' }); J.push({ m: 'head', ...hd }, { m: 'whisk', ...hd }, { m: 'ruff', ...hd }, { m: 'jaw', R: S(JR), N: JR, T });
  if (o.arms !== 0) for (const [vi, sg] of [[9, 1], [10, -1], [26, 1], [27, -1]]) {               // its arms and legs: reaching, raking back, swimming along with it
    if (vi > 20 && L < 420 * sz) continue; const c = [P[vi * 4], P[vi * 4 + 1], P[vi * 4 + 2]], f = nrm(sub([P[vi * 4 - 4], P[vi * 4 - 3], P[vi * 4 - 2]], [P[vi * 4 + 4], P[vi * 4 + 5], P[vi * 4 + 6]])), b = [U[vi * 3], U[vi * 3 + 1], U[vi * 3 + 2]], sd = crs(f, mul(b, -1)), w = Math.sin(time * 7 + vi * 1.3), q = sz * (vi > 20 ? 0.8 : 1), r = P[vi * 4 + 3], sh = add(add(c, sd, sg * r * 0.72), b, -r * 0.3), el = add(add(add(sh, sd, sg * 20 * q), b, -20 * q), f, (-22 + 8 * w) * q), pw = add(add(add(el, sd, sg * 6 * q), b, (-22 + 8 * w) * q), f, (34 + 14 * w) * q);
    for (const [a, e, g] of [[sh, el, 12], [el, pw, 8.5]]) { const dd = sub(e, a), y = nrm(dd), x = nrm(crs(y, Math.abs(y[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), z = crs(x, y); J.push({ m: 'bone', R: [...mul(x, g * q), ...dd, ...mul(z, g * q)], N: [...x, ...y, ...z], T: a }); }
    const x = nrm(add(f, b, -0.35)), y = nrm(add(mul(b, -1), x, dot(b, x))), z = crs(x, y); J.push({ m: 'paw', R: [...x, ...y, ...z].map(e => e * 0.56 * q), N: [...x, ...y, ...z], T: pw });
  }
  return { J, box: [x0, y0, x1, y1], set: { P, U, L, sz, gold: o.gold, gone: o.gone, heat: o.heat, mane: o.mane }, head: H, X, mouth: add(H, mv(S(HR), [70, 6, 0])) };
}
const grow = (b, x0, y0, x1, y1) => [Math.min(b[0], x0), Math.min(b[1], y0), Math.max(b[2], x1), Math.max(b[3], y1)];
const lightFloor = (x, y, r, a, c = '#ffb02e') => { if (s3Can()) FX3.light(x, y, r, c, a); };

// ---- SEVON: THE BREATH. Out of a ring of fire on the floor it climbs up round him, coil over coil, until it rears up over his head ----
const seen = new Map();                                                                           // each flame dragon that's out: where its head has been, how far it's rolled over, and what was last drawn
const stateOf = s => { let q = seen.get(s); if (!q) seen.set(s, q = { hist: [], roll: null, at: time }); return q; };
function coil(s) {
  const o = s.owner, a = o.action, T = a && a.songT || 0, F = o.face, k = clamp(T / FLAME_DRAGON.summon, 0, 1), up = smo(1.0, FLAME_DRAGON.fill + 0.6, T), end = smo(FLAME_DRAGON.summon - 2.5, FLAME_DRAGON.summon, T), q = stateOf(s); if (q.turn === undefined) q.turn = F; q.turn += (F - q.turn) * 0.12;
  const O = [o.x, o.y, 0], R = 104 - 10 * end, top = -172, N = 90, pts = [], B = q.turn, ang = u => -0.75 * Math.PI + (u - 1) * 1.6 * PI2, hel = u => { const A = ang(u), r = R * (1 + 0.05 * Math.sin(time * 2.2 + u * 9)) * lerp(1.12, 1, u); return [Math.cos(A) * r, lerp(4, top, Math.pow(u, 1.1)) + 5 * Math.sin(time * 3 + u * 13), Math.sin(A) * r]; };
  for (let i = 0; i <= N; i++) pts.push(hel(i / N)); const e0 = pts[N], ed = nrm(sub(pts[N], pts[N - 2])), H = [B * 66 + 5 * Math.sin(time * 1.7), top - 62 + 6 * Math.sin(time * 2.3), 26], P1 = add(e0, ed, 70), P2 = add(H, [-B * 70, -34, -14]);
  for (let i = 1; i <= 26; i++) { const t = i / 26, v = 1 - t; pts.push([0, 1, 2].map(j => v * v * v * e0[j] + 3 * v * v * t * P1[j] + 3 * v * t * t * P2[j] + t * t * t * H[j])); }
  const cutAt = Math.max(3, Math.round(up * (pts.length - 1))), path = []; for (let i = cutAt; i >= 0; i--) { const p = pts[i], out = nrm([p[0], 0, p[2]]); path.push({ p: add(p, O), u: nrm(add([0, -1, 0], out, 0.55)) }); }
  const roar = up < 1 ? 0.35 + 0.25 * Math.sin(time * 4) : lerp(0.42 + 0.3 * Math.sin(time * 2.6), 1, end) + 0.05 * Math.sin(time * 50) * end, size = lerp(0.55, 0.86, smo(0, 0.6, up)) + 0.05 * end;
  const b = up > 0.02 ? build(O, path, { size, slim: 0.72, mane: 0.6, jaw: roar, wave: 4, heat: 0.04 * end, look: up > 0.93 ? nrm(mix(nrm(sub(path[0].p, path[3].p)), nrm([B, 0.10, 0.25]), smo(0.93, 1, up))) : null }) : null;
  const lit = smo(0, 1.6, T), J = b ? b.J : []; J.push({ m: 'ring', puff: [lerp(34, 100, smo(0, 3, T)) + 8 * end, lit * (66 + 50 * k + 56 * end), 0.16, 0] });
  const box = grow(b ? b.box : [-60, -60, 60, 40], -190, -260 * Math.max(0.5, lit) - 60, 190, 130);
  q.path = path; q.size = size; q.hist = path.map(h => ({ p: h.p, u: h.u })); q.roll = null; return { O, J, box, set: b ? b.set : {}, k, end, lit, b };
}
const inCoil = p => { const a = p.action; return a && a.type === 'flameDragon' && a.phase !== 'follow' ? projectiles.find(s => s.kind === 'dragon' && s.owner === p && s.state === 'coil') : null; };
const safe = (fn, back) => { if (!ok()) return back(); try { return fn(); } catch (e) { console.warn(e); bad = true; } };
const df0 = drawFighter; drawFighter = function (p) {                                             // the half of it that's BEHIND him goes down before he does
  if (inCoil(p) && ok()) safe(() => { const s = inCoil(p), c = coil(s); halo(p.x, p.y - 100, 260, '255,96,14', (0.30 + 0.16 * c.end) * c.lit); lightFloor(p.x, p.y - 20, 110, c.lit); show(c.O, c.J, c.box, c.set, { side: -1 }); ctx.save(); ctx.translate(p.x, p.y - 50); ctx.scale(0.8, 1); const g = ctx.createRadialGradient(0, 0, 12, 0, 0, 78); g.addColorStop(0, `rgba(48,6,0,${0.78 * c.lit})`); g.addColorStop(0.55, `rgba(60,8,0,${0.5 * c.lit})`); g.addColorStop(1, 'rgba(60,8,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 78, 0, PI2); ctx.fill(); ctx.restore(); }, () => {}); return df0(p); };   // (dark right behind him, so he stands out against all that fire)
const nb0 = drawNinthBlaze; drawNinthBlaze = function (p, a) {                                    // his own body catching: light climbing up through him with a ragged, licking edge, so you still see HIM
  if (!ok()) return nb0(p, a); const T = a.phase === 'summon' ? a.songT || 0 : 99, k = smo(0.3, FLAME_DRAGON.fill, T), top = p.y - (p.h + 30) * k, fig = figureOf(p), hot = 0.5 + 0.5 * Math.sin(time * 9);
  if (k > 0.01) { ctx.save(); ctx.beginPath(); ctx.moveTo(p.x - 170, p.y + 40); for (let i = 0; i <= 34; i++) ctx.lineTo(p.x - 170 + i * 10, top + (k < 1 ? 7 * Math.sin(i * 1.9 + time * 13) + 5 * Math.sin(i * 3.1 - time * 19) : -60)); ctx.lineTo(p.x + 170, p.y + 40); ctx.closePath(); ctx.clip(); ctx.globalCompositeOperation = 'lighter';
    drawFigure(fig, { alpha: 0.15 + 0.06 * hot, tint: '#ff5a10' }); drawFigure(fig, { alpha: 0.05 + 0.10 * k * hot, tint: '#ffd060' }); ctx.restore(); }
  if (k > 0.02 && k < 1) halo(p.x, top + 4, 46, '255,190,80', 0.5); halo(p.x, p.y - 52, 84, '255,130,30', 0.32 * k);
  if (realRandom() < 0.7) particles.push({ x: p.x + (realRandom() - 0.5) * 44, y: lerp(p.y, top, realRandom()), vx: (realRandom() - 0.5) * 60, vy: -200 - realRandom() * 220, life: 0.35, max: 0.35, size: realRandom() < 0.4 ? 3 : 2, color: SEVON_FIRE[(realRandom() * 4) | 0], type: 'bit', grav: -240 }); };

// ---- THE RUSH: its body goes wherever its head has been (it uncoils off the spot he was standing on) ----
function trackHead(q, x, y, dir, dtm) {
  const c = Math.cos(dir), want = Math.abs(c) < 0.12 && q.want !== undefined ? q.want : c >= 0 ? 0 : Math.PI; q.want = want; if (q.roll === null) q.roll = want; q.roll += clamp(want - q.roll, -13 * dtm, 13 * dtm);   // (turning round, it ROLLS over rather than flipping)
  const u = [Math.sin(dir) * Math.cos(q.roll), -Math.cos(dir) * Math.cos(q.roll), Math.sin(q.roll)], h = q.hist[0], p = [x, y, 0]; if (h && Math.hypot(x - h.p[0], y - h.p[1]) > 420) q.hist.length = 0;
  if (!h || Math.hypot(x - h.p[0], y - h.p[1]) > 5) { q.hist.unshift({ p, u }); if (q.hist.length > 260) q.hist.length = 260; } return { p, u };
}
function fly(s, gone = 0) {
  const q = stateOf(s), o = s.owner, dtm = clamp(time - q.at, 0, 0.05), D = [Math.cos(s.dir), Math.sin(s.dir)], hx = s.x + D[0] * 46, hy = s.y + D[1] * 46 + 6; q.at = time; let first; if (!gone) q.last = first = trackHead(q, hx, hy, s.dir, dtm); else first = q.last; if (!first) return;
  if (q.jaw === undefined) q.jaw = 1; q.jaw += ((s.state === 'carry' ? 0.42 + 0.16 * Math.sin(time * 26) : 0.95) - q.jaw) * 0.3;
  const O = [first.p[0], first.p[1], 0], path = [first, ...q.hist.filter(h => h.p !== first.p)], b = build(O, path, { size: 1.06, jaw: q.jaw, max: 860, wave: 12, gone, heat: s.state === 'carry' ? 0.06 : 0, look: gone ? null : [D[0], D[1], 0] }); if (!b) return;
  if (!gone) { halo(s.x, s.y, 230, '255,110,20', 0.5); lightFloor(s.x, s.y, 110, 1); for (const i of [60, 130]) if (q.hist[i]) lightFloor(q.hist[i].p[0], q.hist[i].p[1], 80, 0.6, '#ff7a1a'); }
  show(O, b.J, b.box, b.set, { alpha: Math.min(1, (1 - gone) * 1.6) }); if (gone) return;
  if (s.rider && o) { const f = figureOf(o); drawFigure(f, { tint: FIG_OUTLINE_COLOR, outline: FIG_OUTLINE, alpha: 0.9 }); drawFigure(f, { bladeOf: o }); ctx.save(); ctx.globalCompositeOperation = 'lighter'; drawFigure(f, { alpha: 0.30, tint: '#ff6a14' }); ctx.restore(); }   // SEVON, riding just behind its horns
  halo(O[0] + b.mouth[0], O[1] + b.mouth[1], 60, '255,200,90', 0.5);
}
const dd0 = drawDragon; drawDragon = function (s) { if (!ok()) return dd0(s); safe(() => { if (s.state === 'coil') { if (!(s.owner && s.owner.action && s.owner.action.type === 'flameDragon')) return; const c = coil(s); show(c.O, c.J, c.box, c.set, { side: 1 }); if (c.b) halo(c.O[0] + c.b.mouth[0], c.O[1] + c.b.mouth[1], 44 + 40 * c.end, '255,200,90', 0.35 + 0.4 * c.end); } else fly(s); q_mark(s); }, () => {}); };
const q_mark = s => { const q = stateOf(s); q.on = true; q.at = time; };

// ---- IT GOES OFF: a ball of fire, tongues of flame thrown out every way, and a wave of fire rolling out across the floor. (Or, if it misses or it's blocked, it just burns away) ----
const booms = [], ghostsD = [];
function boom(B) {
  const k = (time - B.t) / B.dur, out = easeOut(clamp(k * 2.6, 0, 1)), gone = smo(0.42, 1, k), O = [B.x, B.y, 0], R = B.r * (0.35 + 0.75 * out) * (1 + 0.2 * k), len = B.r * 1.6 * out * (1 - 0.25 * k), J = [{ m: 'ball', puff: [R, 1, 1, 0] }, { m: 'burst', puff: [R, len, 1, 0] }], q = R + len * 1.7 + 20, box = [-q, -q * 1.25, q, q];
  const floor = STAGE.y - B.y, over = B.x > STAGE.x - 40 && B.x < STAGE.x + STAGE.w + 40 && floor > -20 && floor < 330; halo(B.x, B.y, q * 1.6, B.gold ? '255,205,80' : '255,110,20', 0.75 * (1 - k)); lightFloor(B.x, B.y, B.r * 1.6, 1 - k, B.gold ? '#ffd23f' : '#ff8a1a');
  if (over && !B.gold) { const w = Math.min(lerp(60, 330, out), Math.max(70, Math.min(B.x - STAGE.x, STAGE.x + STAGE.w - B.x) / 1.15)), h = 150 * Math.sin(Math.PI * clamp(k * 1.15, 0, 1)); show([B.x, STAGE.y, 0], [{ m: 'ring', puff: [w, h, 0.7, 0.72] }, { m: 'ring', puff: [w * 0.55, h * 1.15, 0.8, 0.6] }], [-w * 1.7 - 40, -h * 1.7 - 130, w * 1.7 + 40, 130], { gone: gone * 0.8 }, { ol: 2 }); }
  show(O, J, box, { gone, gold: B.gold, heat: 0.22 * (1 - smo(0, 0.35, k)) }, { alpha: 1 - smo(0.75, 1, k) });
}
const dp0 = drawProjectiles; drawProjectiles = function () {
  if (!ok()) { seen.clear(); return dp0(); }
  for (const q of seen.values()) q.on = false; dp0();
  safe(() => {
    for (const [s, q] of [...seen]) if (!q.on && !projectiles.includes(s)) { seen.delete(s); const o = s.owner; if (time < q.at || time - q.at > 0.5) continue; if (s.state === 'carry' && s.t >= FLAME_DRAGON.carry) booms.push({ x: s.x, y: s.y, t: time, dur: 0.95, r: 96 }); if (q.hist.length > 4 && o) ghostsD.push({ s, q, t: time }); }
    for (let i = ghostsD.length - 1; i >= 0; i--) { const g = ghostsD[i], k = (time - g.t) / 0.42; if (k < 0 || k >= 1) { ghostsD.splice(i, 1); continue; } if (!g.q.last) g.q.last = g.q.hist[0]; seen.set(g.s, g.q); try { fly(g.s, Math.max(0.02, k)); } finally { seen.delete(g.s); } }
    for (let i = booms.length - 1; i >= 0; i--) { const k = (time - booms[i].t) / booms[i].dur; if (k < 0 || k >= 1) booms.splice(i, 1); else if (!booms[i].gold) boom(booms[i]); }
  }, () => {}); };

// ---- HUNTER: DRAGON FIST ----
const went = new WeakSet(), jaws = new WeakMap();
const hd0 = drawHunterDragons; drawHunterDragons = function (front) {
  if (!ok()) return hd0(front);
  safe(() => {
    for (const f of fighters) {
      const a = f.action; if (!a || a.type !== 'attack' || !a.move || !a.move.dragonFist) continue; const S = hScale(f) / HS, ch = a.ph === 'charge', fist = { x: f.x + a.dir * 52 * hScale(f), y: f.y - 78 * hScale(f) };
      if (front && (a.ph === 'dash' || a.ph === 'wind')) {                                        // the first punch: golden ki blazing round his fist, streaming back off it
        const k = a.ph === 'dash' ? 1 : clamp(a.pt / H_DFIST.wind, 0, 1), x = a.ph === 'dash' ? fist.x : f.x - a.dir * 20, r = 30 * S * k; halo(x, fist.y, 120 * k, '255,205,80', 0.7); lightFloor(x, fist.y, 70, k, '#ffd23f'); ctx.save(); ctx.translate(x, fist.y); ctx.rotate(a.ph === 'dash' ? -a.dir * Math.PI / 2 : 0); if (a.ph === 'dash') ctx.scale(0.62, 1.5); show([0, 0, 0], [{ m: 'burst', puff: [r * 0.6, r * 1.25, 1, 0] }], [-r * 4, -r * 5, r * 4, r * 4], { gold: true }, { alpha: 0.8 }); ctx.restore(); continue;
      }
      if (!a.trail || a.trail.length < 3) continue; const T = a.trail, n = T.length, R = H_DFIST.coilR * S, kc = ch ? clamp(a.pt / H_DFIST.charge, 0, 1) : 1, O = [T[n - 1].x, T[n - 1].y, 0], path = [];
      for (let i = n - 1; i >= 0; i--) { const p = T[i], q = T[Math.max(0, i - 1)], w = T[Math.min(n - 1, i + 1)], coiled = p.z !== 1, z = coiled ? p.z * R * 0.95 : 0, y = coiled ? p.y - p.z * R * 0.1 : p.y; let u; if (coiled) u = nrm([(p.x - f.x) / R * 0.5, -1, p.z * 0.5]); else { const d = Math.atan2(w.y - q.y, w.x - q.x), sg = a.dir > 0 ? 1 : -1; u = [Math.sin(d) * sg, -Math.cos(d) * sg, 0]; } path.push({ p: [p.x, y, z], u }); }
      if (a.ph === 'fly' || a.ph === 'bite') { const lead = [T[n - 1].x + (a.ph === 'bite' ? 0 : 20) * a.dir, T[n - 1].y, 0]; O[0] = lead[0]; path[0] = { p: lead, u: path[0].u }; }
      const gone = a.ph === 'fade' ? smo(0.25, 1, a.pt / H_DFIST.fade) : 0, size = 1.12 * S * lerp(0.6, 1, smo(0, 0.4, kc)), b = build(O, path, { size, jaw: a.jaw || 0, gold: true, gone, max: 900, slim: ch ? 0.74 : 1, mane: ch ? 0.65 : 1, wave: ch ? 3 : 8, look: a.ph === 'fly' || a.ph === 'bite' ? [a.dir, 0.05, 0] : null }); if (!b) continue;
      if (!front) { halo(f.x, f.y - 70 * S, 230 * S, '255,190,60', 0.34 * kc * (1 - gone)); if (!ch) continue; b.J.push({ m: 'ring', T: [f.x - O[0], f.y + 24 - O[1], 0], puff: [64 * S, (90 + 70 * kc) * S, 0.16, 0] }); b.box = grow(b.box, f.x - O[0] - 170 * S, f.y - O[1] - 330 * S, f.x - O[0] + 170 * S, f.y - O[1] + 170 * S); show(O, b.J, b.box, b.set, { side: -1 }); continue; }
      if (ch) { b.J.push({ m: 'ring', T: [f.x - O[0], f.y + 24 - O[1], 0], puff: [64 * S, (90 + 70 * kc) * S, 0.16, 0] }); b.box = grow(b.box, f.x - O[0] - 170 * S, f.y - O[1] - 330 * S, f.x - O[0] + 170 * S, f.y - O[1] + 170 * S); }
      halo(O[0], O[1], 190 * S, '255,200,70', 0.42 * (1 - gone)); lightFloor(O[0], O[1], 110, 1 - gone, '#ffd23f'); show(O, b.J, b.box, b.set, { side: ch ? 1 : 0, alpha: Math.min(1, (1 - gone) * 1.5) });
      if (a.ph === 'fly' || a.ph === 'bite') { const g = figureOf(f); drawFigure(g, { tint: FIG_OUTLINE_COLOR, outline: FIG_OUTLINE, alpha: 0.9 }); drawFigure(g, { bladeOf: f }); ctx.save(); ctx.globalCompositeOperation = 'lighter'; drawFigure(g, { alpha: 0.16, tint: '#ffb020' }); ctx.restore(); }   // HUNTER, fist first, right behind its jaws
      halo(O[0] + b.mouth[0], O[1] + b.mouth[1], 64 * S, '255,225,120', 0.5 * (a.jaw || 0) * (1 - gone)); halo(O[0] + b.head[0], O[1] + b.head[1] - 16 * S, 26 * S, '80,255,215', 0.35 * (1 - gone));
      if (a.ph === 'fade' && !went.has(a)) { went.add(a); booms.push({ x: a.hang.x, y: a.hang.y - 50, t: time - a.pt, dur: 0.8, r: 88, gold: true }); }
    }
    if (front) for (const B of booms) if (B.gold && time >= B.t && time - B.t < B.dur) boom(B);
  }, () => {}); };

// (sculpted a piece at a time as a match with one of them in it starts)
let made = 0; const parts = Object.keys(MAKE), warm = () => { if (made < parts.length) { shape(parts[made++]); setTimeout(warm, 40); } else if (ok()) try { const gl = D3.gl; prog(gl); for (const k of parts) ready(gl, shape(k)); } catch (e) { console.warn(e); bad = true; } };
{ const s0 = startMatch; startMatch = function (...a) { const r = s0.apply(this, a); seen.clear(); booms.length = ghostsD.length = 0; if (!made && fighters.some(f => f.char === 'SEVON' || f.char === 'HUNTER')) setTimeout(warm, 500); return r; }; }
}
