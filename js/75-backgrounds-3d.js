'use strict';
// ---------------- 3D BACKGROUNDS: THE ENGINE ----------------
// What's BEHIND every stage, as a real place: solid, lit, with its own sky, weather and distance. The camera is the fight's own camera, stood
// back from the stage (z = 0) by exactly as much as it's zoomed out, so anything at z = 0 lands where the flat game would draw it and everything
// further off slides, grows and shrinks the way it really would. Nothing here touches the fight: it's only the picture behind it.
// A stage is made once (everything in it joined into a couple of big meshes) and then costs three or four draws a frame. The scenes: see 76.
// Scene space: x right, y DOWN, z toward us; 0,0,0 = the middle of the stage's floor.
// (No WebGL, SKETCHBOOK, PIXEL: the flat backgrounds, as ever.)
const BG3 = { on: true, dead: false, gl: null, cv: null, defs: {}, made: new Map(), CX: 640, CY: 500, shaders: {}, progs: {}, after: {} };   // (shaders / after: a stage's own extra paint, drawn once the scene is in - the pirate ship's sea)
const bg3Key = () => { for (const k of ['castle', 'sanctum', 'chamber', 'valley', 'lookout', 'wasteland', 'diner', 'ship', 'arctic', 'tourney', 'ring', 'tower', 'walkoff', 'pit', 'hell']) if (stageDef[k]) return k; return 'ruins'; };
const bg3Can = () => BG3.on && !BG3.dead && D3.on && D3.ready && scene === 'fight' && !sketch && !pixelMode && !!BG3.defs[bg3Key()];
{
const { nrm, grid, ball, tube, plate, PI2 } = R3.kit, F0 = R3.F, F = 19;      // (F: a point here = the kit's 15 numbers + how it moves)
const hx = c => d3Col(c), nz = (a, b = 0) => hash(a * 12.9898 + b * 78.233);

// ---- the graphics card side ----
const SKY = `uniform vec3 s0, s1, s2, s3, sunD, sunC, cloC; uniform vec4 sunP, cloP; uniform float tm;
  float h2(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
  float fb(vec2 p) { return vn(p) * 0.55 + vn(p * 2.1 + 7.) * 0.3 + vn(p * 4.3 + 3.) * 0.15; }
  vec3 skyB(vec3 d) { float e = -d.y; vec3 c = mix(s2, s1, smoothstep(0., 0.17, e)); c = mix(c, s0, smoothstep(0.13, 0.46, e)); c = mix(c, s3, smoothstep(0., -0.12, e));
    float q = max(dot(d, sunD), 0.); return c + sunC * (pow(q, sunP.y) * sunP.z + pow(q, sunP.y * 9.) * sunP.z * 0.8); }`;
function init() {
  try {
    const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: !lowQuality(), depth: true, failIfMajorPerformanceCaveat: true, powerPreference: 'high-performance' }); if (!gl) { BG3.dead = true; return false; }
    const prog = (v, f) => { const pr = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const q = gl.createShader(t); gl.shaderSource(q, '#version 300 es\n' + s); gl.compileShader(q); gl.attachShader(pr, q); }
      gl.linkProgram(pr); return { pr, u: null }; };
    const world = prog(`
      layout(location=0) in vec3 p0; layout(location=1) in vec3 n; layout(location=2) in vec3 e; layout(location=3) in vec3 c; layout(location=4) in vec3 uv; layout(location=5) in vec4 an;
      uniform vec3 eye; uniform vec4 pj; uniform mat3 rot; uniform float tm, ol; out vec3 vN, vC, vP, vE; out vec2 vU; flat out float vM; out float vZ;
      void main() {
        vec3 p = p0; float k = floor(an.x + 0.01);                                 // HOW IT MOVES: 1 bobbing / cheering, 2 swaying, 3 drifting past (and round again), 4 floating up or down, 5 bursting up, 6 flashing, 7 rocking on water
        if (k == 1.) p.y -= abs(sin(tm * an.z + an.y)) * an.w;
        else if (k == 2.) { float s = sin(tm * 1.3 + an.y + p.y * 0.006) + 0.4 * sin(tm * 2.9 + an.y * 2. + p.x * 0.01); p.x += s * an.z * an.w; p.y += s * an.z * an.w * 0.2; }
        else if (k == 3.) p.x += mod(an.y + tm * an.z + an.w * 0.5, an.w) - an.w * 0.5 - an.y;
        else if (k == 4.) { p.y += sign(an.z) * mod(tm * abs(an.z) + an.y, an.w); p.x += sin(tm * 0.9 + an.y) * 26.; }
        else if (k == 5.) { float u = fract(tm / an.z + an.y); p.y = an.w + (p.y - an.w) * (u < 0.42 ? sin(u / 0.42 * 3.14159) : 0.); }
        else if (k == 6.) { float b = fract(sin(floor(tm * an.z + an.y) * 91.7 + an.y * 47.3) * 4373.1); if (b < an.w) p = vec3(0., 9e5, 0.); }
        else if (k == 7.) p.y += sin(tm * an.z + an.y) * an.w;
        else if (k == 8.) { float w = tm * 7.5 - e.x * 6.5 + an.y; p.y += sin(tm * 1.1) * 3. + sin(w) * an.z * e.x; p.z += cos(w) * an.z * 1.4 * e.x; }   // 8 a flag streaming, 9 a sail breathing (both on the pirate ship: they rock with her). e.xy: where on the cloth
        else if (k == 9.) { p.y += sin(tm * 1.1) * 3.; p.z += (sin(tm * 1.6 + an.y) * an.z + sin(tm * 5. + an.y + e.x * 9.) * 1.6) * sin(e.x * 3.14159) * e.y; }
        vec3 v = rot * vec3(p.xy - eye.xy, eye.z - p.z); float z0 = max(v.z, 1.), dz = 0.;
        if (ol > 0.) { float l = length(e); if (l > 0.001) v.xy += e.xy * ol * clamp(1700. / z0, 0.4, 1.) * z0 / pj.z; dz = ol * z0 / pj.z * 2.4 + 1.5; }
        float N = 60., A = 30000., zz = v.z + dz;
        gl_Position = vec4(v.x * pj.x, -v.y * pj.y, ((A + N) * v.z - 2. * A * N * (v.z > 1. ? v.z / zz : 1.)) / (A - N), v.z);
        vN = n; vC = c; vU = uv.xy; vM = uv.z; vP = p; vE = e; vZ = v.z;
      }`, `
      precision highp float; in vec3 vN, vC, vP, vE; in vec2 vU; flat in float vM; in float vZ; ${SKY}
      uniform vec3 eye, L, dk, rimC, hazC, ink; uniform vec4 fogP, mist, LP[6]; uniform vec3 LC[6], misC; uniform float ol, nl, hazA; uniform sampler2D tx; out vec4 o;
      vec2 cell(vec2 p) { vec2 g = floor(p), f = fract(p); float a = 9., b = 9.; for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) { vec2 q = vec2(i, j), r = q + vec2(h2(g + q), h2(g + q + 17.)) * 0.8 + 0.1 - f; float d = dot(r, r); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return sqrt(vec2(a, b)); }
      float far(vec2 q) { vec2 w = fwidth(q); return clamp(1.6 - 2.2 * max(w.x, w.y), 0., 1.); }                       // (small patterns melt away with distance instead of crawling)
      vec2 face(vec3 n) { vec3 a = abs(n); return a.y > 0.72 ? vP.xz : a.x > a.z ? vP.zy : vP.xy; }                      // (a wall's own flat coordinates)
      void main() {
        vec3 d = normalize(vP - vec3(eye.xy, eye.z)); float m = floor(vM + 0.5);
        vec3 air = skyB(d); float fog = (1. - exp(-pow(max(vZ - fogP.x, 0.) / fogP.y, 1.3))) * fogP.z;
        float low = mist.x > 0. ? clamp((vP.y - mist.y) / mist.z, 0., 1.) * mist.x * smoothstep(500., 2200., vZ) : 0.;
        if (m >= 20.) {                                                                // SEE-THROUGH THINGS. vE = how strong, light (1) or stuff (0), its shape
          float a = 1.; vec2 q = vU * 2. - 1.;
          if (m == 20.) { a = max(0., 1. - dot(q, q)); a *= a; }                         // a soft round glow / puff
          else if (m == 21.) { a = max(0., 1. - q.x * q.x); a *= a * (1. - vU.y * vE.z); }  // a beam: soft sides, fading along it
          else if (m == 22.) { float r = length(q), w = fb(q * 2.2 + vE.z * 7. + tm * 0.03); a = smoothstep(1., 0.25, r + (w - 0.5) * 0.9); }   // smoke, mist
          else if (m == 23.) { float w = fb(vec2(vU.x * 9., vU.y * 2.2 - tm * 1.1)), w2 = vn(vec2(vU.x * 60., vU.y * 5. - tm * 2.6)); a = 0.35 + 0.65 * smoothstep(0.3, 0.65, w * 0.6 + w2 * 0.45); }
          a *= vE.x * (1. - (vE.y > 0.5 ? fog : fog * 0.55)); vec3 c = mix(vC, air, vE.y > 0.5 ? 0. : fog * 0.7); o = vec4(mix(c, hazC, hazA * (1. - vE.y)) * a, vE.y > 0.5 ? 0. : a); return; }
        vec3 n = normalize(vN), V = -d, c = vC; if (dot(n, V) < 0.) n = -n; if (m == 2. || m == 11.) { vec3 q = normalize(cross(dFdx(vP), dFdy(vP))); if (dot(q, V) < 0.) q = -q; n = m == 2. ? q : normalize(n * 0.7 + q * 0.3); }
        if (ol > 0.) { if (dot(vN, V) > 0.) discard; o = vec4(mix(mix(ink, air, clamp(fog * 1.15, 0., 1.)), hazC, hazA), 1.); return; }
        float l = dot(n, L), lit = 0., gl = 0.; bool cloud = false;
        if (m == 1.) lit = 1.;                                                          // gives off its own light
        else if (m == 2.) { float s = fract(vP.y * 0.013 + 0.35 * vn(vP.xz * 0.006) + 0.1 * vn(vP.xy * 0.03)); c *= mix(1., 0.8, smoothstep(0.8, 0.92, s)); c *= 0.86 + 0.28 * fb(face(n) * 0.02); }   // ROCK, in layers
        else if (m == 3.) { cloud = true; }
        else if (m == 4.) {                                                              // WATER: swell, the sky in it, the sun's path across it
          vec2 p = vP.xz * vec2(0.0045, 0.013) * vU.x; float t = tm * vU.y, a = fb(p + vec2(t * 0.35, t * 0.2)), b = fb(p * 2.3 - vec2(t * 0.3, -t * 0.25)), w = a * 0.6 + b * 0.4, g = far(p * 4.);
          vec3 up = skyB(normalize(vec3(d.x, -abs(d.y) - 0.04, d.z))); float fr = pow(1. - clamp(-dot(d, vec3(0., -1., 0.)), 0., 1.), 4.); c = mix(c * (0.7 + 0.6 * w), up, 0.18 + 0.5 * fr);
          c += (smoothstep(0.56, 0.6, w) - smoothstep(0.6, 0.66, w)) * 0.35 * (0.3 + 0.7 * g) * mix(up, vec3(1.), 0.5); vec2 sd = normalize(sunD.xz + 1e-4), dd = normalize(d.xz); float path = pow(max(dot(sd, dd), 0.), 220.);
          c += sunC * path * (0.35 + 1.3 * smoothstep(0.5, 0.62, b)) * sunP.w; lit = 1.; }
        else if (m == 5.) {                                                              // LAVA: crust drifting on it
          vec2 p = vP.xz * vec2(0.0022, 0.0045); p += 0.35 * fb(p * 1.6 + tm * 0.05); vec2 q = cell(p + vec2(tm * 0.04, tm * 0.02)); float e = q.y - q.x, h = 0.8 + 0.2 * sin(tm * 2. + q.x * 9.); c = mix(vec3(1., 0.9, 0.42), vec3(1., 0.36, 0.05), smoothstep(0., 0.13, e)) * h; c = mix(c, vec3(0.42, 0.05, 0.02) * (0.7 + 0.7 * fb(vP.xz * 0.02)), smoothstep(0.1, 0.36, e)); lit = 1.; gl = 1.; }
        else if (m == 6.) { float w = fb(vP.xz * 0.004), w2 = fb(vP.xz * 0.021 + 5.); c *= mix(0.8, 1.14, smoothstep(0.35, 0.62, w)); c *= mix(0.92, 1.07, smoothstep(0.42, 0.6, w2)); }   // EARTH, GRASS: patches
        else if (m == 7.) { vec2 p = face(n) / vU.x; float g = far(p), k = mod(floor(p.x) + floor(p.y), 2.); c *= mix(0.88, k > 0.5 ? 1.05 : 0.74, g); }   // CHECKERS
        else if (m == 8.) {                                                              // A BUILDING: windows, some with somebody home. vU = how big, how many lit
          if (abs(n.y) < 0.6) { vec2 p = face(n) / (vU.x * vec2(1., 1.35)), i = floor(p), f = fract(p); float g = far(p), w = step(0.2, f.x) * step(f.x, 0.8) * step(0.22, f.y) * step(f.y, 0.78), r = h2(i + floor(vC.rg * 90.)), on = step(1. - vU.y, r);
            vec3 gl0 = mix(c * 0.6, air, 0.3), hot = mix(vec3(1., 0.78, 0.42), vec3(0.72, 0.86, 1.), step(0.86, h2(i * 1.7 + 3.))); lit = w * on * g; c = mix(c, mix(gl0, hot, on), w * g); c = mix(c, hot, (1. - g) * vU.y * 0.22); gl = lit; } }
        else if (m == 9.) { vec2 p = face(n) / (vU.x * vec2(1., 0.46)); p.x += mod(floor(p.y), 2.) * 0.5; vec2 f = fract(p), w = min(f, 1. - f) * vec2(1., 0.46); float g = far(p); c *= mix(1., 0.72, (1. - smoothstep(0.02, 0.06, min(w.x, w.y))) * g); c *= 1. + (h2(floor(p)) - 0.5) * 0.22 * g; c *= 0.9 + 0.2 * fb(face(n) * 0.012); }   // BRICKS, STONE BLOCKS
        else if (m == 10.) { float w = fb(vec2(vP.x * 0.011, vP.y * 0.0035 - tm * 1.15)), w2 = vn(vec2(vP.x * 0.055, vP.y * 0.008 - tm * 2.6)); c = mix(c, vec3(1.), smoothstep(0.38, 0.68, w * 0.55 + w2 * 0.45)); c = mix(c, vec3(1.), 0.6 * smoothstep(0.75, 1., vU.y)); lit = 0.55; }   // FALLING WATER
        else if (m == 11.) { c = mix(c, vec3(1.), (1. - smoothstep(-0.62, -0.36, n.y + 0.5 * (fb(face(n) * 0.006) - 0.5))) * 0.92); c *= 0.9 + 0.2 * fb(face(n) * 0.018); }   // ICE, SNOWY ROCK: snow lies on whatever faces up
        else if (m == 12.) { vec2 p = vP.xz / vU.x, f = fract(p), w = min(f, 1. - f); float g = far(p * 1.5), e = max(0.012, fwidth(p.y) * 0.8); c *= mix(1., vU.y, (1. - smoothstep(e * 0.4, e * 1.6, min(w.x, w.y))) * g); c *= 1. + (h2(floor(p)) - 0.5) * 0.07 * g; }   // FLOOR TILES
        else if (m == 13.) { float p = dot(vP.xz, vec2(1.)) / vU.x, q = vP.y / (vU.x * 1.1), g = far(vec2(p, q)); c *= mix(1., 0.74, smoothstep(0.35, 0.5, abs(fract(p) - 0.5)) * g); c *= mix(1., 0.8, step(0.82, fract(q)) * g); }   // ROOF TILES
        else if (m == 14.) { float p = vP.y / vU.x, g = far(vec2(p)); c *= mix(1., 0.62, step(0.9, fract(p)) * g); c *= 0.92 + 0.16 * h2(vec2(floor(p), 2.)) * g; }   // PLANKS
        else if (m == 16.) { vec4 t = texture(tx, vU); if (t.a < 0.5) discard; c = t.rgb / t.a; lit = vC.r; gl = vC.g; }   // A PICTURE (a sign, a screen, a statue)
        else if (m == 17.) { c = mix(c, c * 1.5 + 0.15, smoothstep(0.2, 0.9, l)); }     // polished
        if (cloud) { float r = l + 0.3 * (fb(vP.xy * 0.006 + vP.z * 0.004) - 0.5); vec3 s = c * dk; c = mix(s, mix(s, c, 0.6), smoothstep(-0.35, 0.05, r)); c = mix(c, vC, smoothstep(0.12, 0.4, r)); }
        else { float k = smoothstep(-0.04, 0.3, l); vec3 sh = c * mix(dk, dk * 1.25, clamp(0.5 - n.y * 0.5, 0., 1.)); vec3 q = mix(sh, c * (1. + 0.1 * smoothstep(0.55, 0.95, l)), k); q += rimC * pow(1. - max(dot(n, V), 0.), 3.) * (0.35 + 0.65 * k); c = mix(q, c, lit); }
        for (int i = 0; i < int(nl); i++) { vec3 r = LP[i].xyz - vP; float q = length(r), k = clamp(1. - q / LP[i].w, 0., 1.); c += (vC * 0.8 + 0.12) * LC[i] * k * k * (0.45 + 0.55 * max(dot(n, r / q), 0.)) * (1. - gl); }
        c = mix(c, air, fog * (1. - gl * 0.55)); c = mix(c, misC, low); o = vec4(mix(c, hazC, hazA), 1.);
      }`);
    const sky = prog(`uniform vec4 pj; out vec2 q; void main() { vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); q = vec2(p.x / pj.x, -p.y / pj.y); gl_Position = vec4(p, 0.99999, 1.); }`, `
      precision highp float; in vec2 q; ${SKY} uniform vec3 hazC, eye; uniform mat3 rot; uniform float hazA, star, sunK; out vec4 o;
      void main() { vec3 d = normalize(vec3(q, 1.) * rot * vec3(1., 1., -1.)); float e = -d.y; vec3 c = skyB(d);
        if (star > 0. && d.z < -0.05) { vec2 p = d.xy / -d.z * 90., g = floor(p); float r = h2(g); vec2 f = fract(p) - 0.5 - (vec2(h2(g + 3.), h2(g + 9.)) - 0.5) * 0.7; c += step(0.86, r) * smoothstep(0.09, 0.02, length(f)) * (0.35 + 0.65 * r) * (0.7 + 0.3 * sin(tm * 2. + r * 90.)) * star * smoothstep(0.02, 0.2, e); }
        float a = acos(clamp(dot(d, sunD), -1., 1.)), R = sunP.x;
        if (sunK > 1.5) {                                                                // THE ECLIPSE: a black sun, its corona streaming
          vec2 v = d.xy / -d.z - sunD.xy / -sunD.z; float an = atan(v.y, v.x), r = a / R, ray = 0.55 + 0.45 * sin(an * 9. + tm * 0.2) * sin(an * 5. - tm * 0.13 + 2.); c += vec3(1., 0.24, 0.05) * smoothstep(3.6, 1., r) * (0.35 + 0.55 * ray); c += vec3(1., 0.85, 0.5) * pow(clamp(1.55 - r * 0.62, 0., 1.), 3.) * 2.2; c = mix(vec3(0.015, 0.002, 0.002), c, smoothstep(0.97, 1.02, r)); }
        else if (R > 0.) { vec3 disc = sunC; if (sunK > 0.5) { vec2 v = (d.xy / -d.z - sunD.xy / -sunD.z) / R; disc *= 0.84 + 0.22 * smoothstep(0.35, 0.6, fb(v * 2.6 + 4.)); } else disc = mix(sunC, vec3(1.), 0.75) + 0.08; c = mix(c, disc, smoothstep(R * 1.04, R * 0.97, a)); }
        if (cloP.x > 0. && e > -0.02) { vec2 p = vec2(d.x, 0.) / (e + 0.16) + vec2(eye.x * 0.00004, 0.); p.y = 1. / (e + 0.16); float w = fb(p * vec2(cloP.z, cloP.z * 0.9) + vec2(tm * cloP.w, 0.)), k = smoothstep(1. - cloP.x, 1. - cloP.x + cloP.y, w) * smoothstep(0., 0.1, e); float w2 = fb(p * vec2(cloP.z, cloP.z * 0.9) + vec2(tm * cloP.w + sunD.x * 0.25, 0.16)); c = mix(c, mix(cloC, skyB(d) * 0.75, clamp((w2 - w) * -1.5 + 0.2, 0., 0.75)), k * 0.9); }
        o = vec4(mix(c, hazC, hazA), 1.); }`);
    for (const k in BG3.shaders) BG3.progs[k] = prog(BG3.shaders[k][0], BG3.shaders[k][1].replace('SKY', () => SKY));
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); BG3.gl = null; BG3.made.clear(); }); const vao = gl.createVertexArray();
    Object.assign(BG3, { gl, cv, world, sky, empty: vao, checked: false }); return true;
  } catch (e) { console.warn(e); BG3.dead = true; return false; }
}

// (the shaders are put together by the graphics card in its own time - asking how it went makes us wait for it, so that's left until they're needed)
function check() {
  const gl = BG3.gl; for (const q of [BG3.world, BG3.sky, ...Object.values(BG3.progs)]) { const pr = q.pr; if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn('3D background: ' + gl.getProgramInfoLog(pr) + gl.getAttachedShaders(pr).map(s => gl.getShaderInfoLog(s) || '').join('')); BG3.dead = true; return false; } q.u = {}; const n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(pr, i).name.replace('[0]', ''); q.u[k] = gl.getUniformLocation(pr, k); } }
  return BG3.checked = true;
}
BG3.warm = () => { if (BG3.on && !BG3.dead && !BG3.gl) init(); };

// ---- BUILDING A SCENE ----
// Shapes come from the same modelling kit as the fighters' gear and the intros; each is made once and stamped down as often as a scene wants it.
const V0 = new Float32Array(F0 * 60000), I0 = new Uint16Array(330000), shapes = new Map();
const shape = BG3.shape = (key, make) => { let M = shapes.get(key); if (!M) { const K = { V: V0, I: I0, nv: 0, ni: 0 }; make(K); shapes.set(key, M = { V: V0.slice(0, K.nv * F0), I: I0.slice(0, K.ni) }); } return M; };
const put3 = (K, p, n, c, u, v, m) => { let o = K.nv++ * F0; const V = K.V; for (const q of [p, n, n, c]) { V[o++] = q[0]; V[o++] = q[1]; V[o++] = q[2]; } V[o++] = u; V[o++] = v; V[o] = m; };
const quad = (K, P, n, c, m = 0) => { const b = K.nv; P.forEach((p, i) => put3(K, p, n, c, i === 1 || i === 2 ? 1 : 0, i > 1 ? 1 : 0, m)); K.I[K.ni++] = b; K.I[K.ni++] = b + 1; K.I[K.ni++] = b + 2; K.I[K.ni++] = b; K.I[K.ni++] = b + 2; K.I[K.ni++] = b + 3; };
const W1 = [1, 1, 1];
const boxTo = (K, x0, y0, z0, x1, y1, z1, col) => { const at = K.nv; box6(K, x0, y0, z0, x1, y1, z1, col); for (let i = at; i < K.nv; i++) { const o = i * F0; K.V[o + 6] = K.V[o] > (x0 + x1) / 2 ? 1 : -1; K.V[o + 7] = K.V[o + 1] > (y0 + y1) / 2 ? 1 : -1; K.V[o + 8] = K.V[o + 2] > (z0 + z1) / 2 ? 1 : -1; } };   // (its ink line's drawn out from the corners)
const box6 = (K, x0, y0, z0, x1, y1, z1, col = '#ffffff') => { const c = hx(col); quad(K, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], c); quad(K, [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], c); quad(K, [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], c); quad(K, [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], c); quad(K, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], c); quad(K, [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], c); };
const S = BG3.S = {
  box: () => shape('box', K => boxTo(K, -0.5, -1, -0.5, 0.5, 0, 0.5)),                                        // (1 x 1 x 1, stood on the ground: stretch it)
  cyl: (top = 1, C = 12) => shape('cyl' + top + '|' + C, K => { grid(K, C, 1, (i, r) => { const a = i / C * PI2, q = 0.5 * (r ? top : 1); return [Math.cos(a) * q, -r, Math.sin(a) * q]; }, '#ffffff', { wrap: true, ctr: [0, -0.5, 0] }); if (top > 0.02) grid(K, C, 1, (i, r) => { const a = i / C * PI2; return [Math.cos(a) * 0.5 * top * r, -1, Math.sin(a) * 0.5 * top * r]; }, '#ffffff', { wrap: true, ctr: [0, 0, 0] }); }),
  ball: (C = 14, R = 9) => shape('ball' + C + R, K => ball(K, [0, 0, 0], [0.5, 0.5, 0.5], '#ffffff', { C, R })),
  dome: () => shape('dome', K => grid(K, 20, 7, (i, r) => { const a = i / 20 * PI2, b = r / 7 * Math.PI / 2; return [Math.cos(a) * Math.cos(b) * 0.5, -Math.sin(b), Math.sin(a) * Math.cos(b) * 0.5]; }, '#ffffff', { wrap: true, ctr: [0, 0, 0] })),
  // a hipped roof, its eaves swept up (1 x 1 x 1); hip: how much of the ridge is left
  roof: (hip = 0.5, up = 0.12) => shape('roof' + hip + up, K => { const e = (i, r) => { const u = i / 32 * 4, s = Math.floor(u) % 4, f = u - Math.floor(u), C = [[-0.5, 0.5], [0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]], a = C[s], b = C[(s + 1) % 4], x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f, k = r / 5, w = Math.pow(1 - k, 1.35), cn = Math.pow(Math.abs(f - 0.5) * 2, 3); return [x * (hip + (1 - hip) * w), -k - up * cn * Math.pow(1 - k, 3) * 1.0, z * w]; }; grid(K, 32, 5, e, '#ffffff', { wrap: true, ctr: [0, 0.4, 0] }); }),
  wedge: () => shape('wedge', K => plate(K, [[-0.5, 0], [0.5, 0], [0, -1]], [0, 0, 0], [1, 0, 0], [0, 1, 0], 1, '#ffffff')),   // (a gable roof)
  // a wall with an arch through it: 1 wide, 1 tall, 1 deep. w: how wide the arch is, h: how tall
  arch: (w = 0.6, h = 0.8) => shape('arch' + w + h, K => { const p = [[-0.5, 0], [-0.5, -1], [0.5, -1], [0.5, 0], [w / 2, 0]]; for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI; p.push([Math.cos(a) * w / 2, -(h - w * 0.45) - Math.sin(a) * w * 0.45]); } p.push([-w / 2, 0]); plate(K, p, [0, 0, 0], [1, 0, 0], [0, 1, 0], 1, '#ffffff'); }),
  // a broken round tower / column: its top all ragged
  stump: (s, C = 14, jag = 0.35, thick = 0.16) => shape('stump' + s + '|' + C + jag, K => { const top = i => -1 + jag * nz(i % C, s) * (0.5 + 0.5 * Math.sin(i / C * PI2 + s)); grid(K, C, 3, (i, r) => { const a = i / C * PI2, q = 0.5 * (1 - 0.06 * r / 3); return [Math.cos(a) * q, top(i) * r / 3, Math.sin(a) * q]; }, '#ffffff', { wrap: true, ctr: [0, -0.4, 0] }); grid(K, C, 1, (i, r) => { const a = i / C * PI2, q = r ? 0.47 : 0.47 - thick; return [Math.cos(a) * q, r ? top(i) : top(i) * 0.4, Math.sin(a) * q]; }, '#8a8a8a', { wrap: true, ctr: [0, -3, 0] }); }),
  peak: (s, tall = 1, cap = 9, col = '#ffffff', snow = '#ffffff', pw = 1.15) => IK3.peak(s, tall, col, cap, snow, pw), mesa: (s, tall = 1, lit = '#e2b77c', dark = '#c08a50', top = null) => IK3.mesa(s, tall, lit, dark, top), rock: s => IK3.rock(s, '#ffffff'),
  cloud: s => shape('cloud' + s, K => { for (let i = 0; i < 8; i++) { const u = (i + 0.5) / 8 * 2 - 1, r = (32 + 26 * nz(i, s)) * (1.15 - 0.55 * Math.abs(u)); ball(K, [u * 78, -r * 0.55 + 8 * nz(i, s + 2), (nz(i, s + 1) - 0.5) * 60], [r, r * 0.86, r], '#ffffff', { C: 11, R: 8 }); } }),   // (100 units to 1)
  pipe: (key, path, w, o = {}) => shape('pipe' + key, K => tube(K, path, w, '#ffffff', { C: 7, R: 10, ...o })),
  poly: (key, pts, t = 1) => shape('poly' + key, K => plate(K, pts, [0, 0, 0], [1, 0, 0], [0, 1, 0], t, '#ffffff')),
  fan: () => shape('fan', K => { ball(K, [0, -0.86, 0], [0.13, 0.15, 0.13], '#ffd9b0', { C: 6, R: 4 }); grid(K, 6, 1, (i, r) => { const a = i / 6 * PI2, q = r ? 0.17 : 0.25; return [Math.cos(a) * q, r ? -0.74 : 0, Math.sin(a) * q * 0.7]; }, '#ffffff', { wrap: true, ctr: [0, -0.3, 0] }); }),
  arms: () => shape('arms', K => { for (const s of [-1, 1]) grid(K, 4, 1, (i, r) => { const a = i / 4 * PI2; return [s * (r ? 0.34 : 0.2) + Math.cos(a) * 0.05, r ? -1.12 : -0.66, Math.sin(a) * 0.05]; }, '#ffffff', { wrap: true }); }),
  leaf: () => shape('leaf', K => { for (let k = 0; k < 9; k++) { const a = k / 9 * PI2, c = Math.cos(a), s = Math.sin(a); grid(K, 4, 2, (i, r) => { const u = i / 4, w = (r - 1) * 0.13 * Math.sin((u * 0.92 + 0.08) * Math.PI); return [c * u - s * w, -0.3 * Math.sin(u * 2.4) + 0.42 * u * u + Math.abs(r - 1) * 0.04, s * u + c * w]; }, (i, r) => r === 1 ? '#ffffff' : '#d8e8c8', { uv: i => [i / 4, 0, 0] }); } }),   // (a palm's crown)
};
class Scene {
  constructor() { this.T = [new Float32Array(F * 30000), new Float32Array(F * 4000)]; this.nv = [0, 0]; this.I = [[], [], []]; this.lights = []; this.pics = []; this.near = []; }
  room(k, n) { if ((this.nv[k] + n) * F > this.T[k].length) { const q = new Float32Array(Math.max(this.T[k].length * 2, (this.nv[k] + n) * F * 1.3)); q.set(this.T[k]); this.T[k] = q; } }
  // stamp a shape down at p. s / sx / sy / sz: size, rx ry rz: turned, col: painted, m: what it's made of (+ u: that material's own two numbers), line: how thick its ink line is (0 none), an: how it moves
  add(M, p, o = {}) {
    const s = o.s || 1, sx = s * (o.sx || 1), sy = s * (o.sy || 1), sz = s * (o.sz || 1), a = o.rx || 0, b = o.ry || 0, c = o.rz || 0, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
    const R = (x, y, z) => { const x1 = x * cc - y * sc, y1 = x * sc + y * cc, y2 = y1 * ca - z * sa, z2 = y1 * sa + z * ca; return [x1 * cb - z2 * sb, y2, x1 * sb + z2 * cb]; };
    const n = M.V.length / F0, base = this.nv[0]; this.room(0, n); const V = this.T[0], q = M.V, tint = o.col ? hx(o.col) : W1, ln = o.line ?? 1, an = o.an || [0, 0, 0, 0], sway = an[0] === 2, tall = sy * 1; let w = base * F;
    for (let i = 0, r = 0; i < n; i++, r += F0) {
      const P = R(q[r] * sx, q[r + 1] * sy, q[r + 2] * sz), N = nrm(R(q[r + 3] / sx, q[r + 4] / sy, q[r + 5] / sz)), E = ln ? R(q[r + 6], q[r + 7], q[r + 8]) : [0, 0, 0], el = ln ? Math.hypot(...E) || 1 : 1;
      V[w++] = P[0] + p[0]; V[w++] = P[1] + p[1]; V[w++] = P[2] + p[2]; V[w++] = N[0]; V[w++] = N[1]; V[w++] = N[2]; V[w++] = E[0] / el * ln; V[w++] = E[1] / el * ln; V[w++] = E[2] / el * ln;
      V[w++] = q[r + 9] * tint[0]; V[w++] = q[r + 10] * tint[1]; V[w++] = q[r + 11] * tint[2]; if (o.u) { V[w++] = o.u[0]; V[w++] = o.u[1]; } else { V[w++] = q[r + 12]; V[w++] = q[r + 13]; } V[w++] = o.m ?? 0;
      V[w++] = an[0]; V[w++] = an[1]; V[w++] = an[2]; V[w++] = sway ? an[3] * (o.root ? 1 : clamp(-q[r + 1] * sy / Math.abs(tall), 0, 1)) : an[3];
    }
    const I = this.I[0], J = this.I[1]; for (const k of M.I) I.push(base + k); if (ln) for (const k of M.I) J.push(base + k); this.nv[0] += n; return this;
  }
  box(x, y, z, w, h, d, col, m = 0, u, o) { return this.add(S.box(), [x, y, z], { sx: w, sy: h, sz: d, col, m, u, ...o }); }
  cyl(x, y, z, w, h, col, o = {}) { return this.add(S.cyl(o.top ?? 1, o.C || 12), [x, y, z], { sx: w, sy: h, sz: w, col, ...o }); }
  cone(x, y, z, w, h, col, o = {}) { return this.cyl(x, y, z, w, h, col, { top: 0.01, C: 14, ...o }); }
  // the ground / the sea: flat, or shaped by h(x, z)
  land(y, col, m, o = {}) { const w = o.w || 26000, z0 = o.z0 ?? -115, z1 = o.z1 ?? -14000, C = o.h ? o.C || 90 : 8, D = o.h ? o.D || 60 : 8, pw = o.h ? 1.6 : 1, x0 = o.x || 0; const M = { V: null, I: null }, K = { V: new Float32Array(F0 * (C + 1) * (D + 1)), I: new Uint16Array(C * D * 6), nv: 0, ni: 0 };
    grid(K, C, D, (i, k) => { const x = x0 + (i / C - 0.5) * w, z = z0 + (z1 - z0) * Math.pow(k / D, pw); return [x, y - (o.h ? o.h(x, z) : 0), z]; }, o.colAt ? (i, k) => o.colAt(x0 + (i / C - 0.5) * w, z0 + (z1 - z0) * Math.pow(k / D, pw)) : col, { ol: 0 }); M.V = K.V; M.I = K.I; return this.add(M, [0, 0, 0], { m, u: o.u || [1, 1], line: 0 }); }
  // see-through things: flat, always facing us (the camera never turns). add: light (true) or stuff (false)
  soft(pts, col, al, addv, m, shp = 0, an = [0, 0, 0, 0]) { this.room(1, 4); const b = this.nv[1], c = hx(col); let w = b * F; const V = this.T[1]; pts.forEach((p, i) => { for (const v of [p[0], p[1], p[2], 0, 0, 1, al, addv ? 1 : 0, shp, c[0], c[1], c[2], i === 1 || i === 2 ? 1 : 0, i > 1 ? 1 : 0, m, ...an]) V[w++] = v; }); this.I[2].push(b, b + 1, b + 2, b, b + 2, b + 3); this.nv[1] += 4; return this; }
  glow(x, y, z, rx, ry, col, al = 1, an) { return this.soft([[x - rx, y - ry, z], [x + rx, y - ry, z], [x + rx, y + ry, z], [x - rx, y + ry, z]], col, al, true, 20, 0, an); }
  puff(x, y, z, rx, ry, col, al = 0.6, an, seed = 1) { return this.soft([[x - rx, y - ry, z], [x + rx, y - ry, z], [x + rx, y + ry, z], [x - rx, y + ry, z]], col, al, false, 22, seed, an); }
  shade(x, y, z, rx, rz, al = 0.35, col = '#000000') { return this.soft([[x - rx, y, z - rz], [x + rx, y, z - rz], [x + rx, y, z + rz], [x - rx, y, z + rz]], col, al, false, 20); }   // (a shadow lying on the ground)
  beam(a, b, w0, w1, col, al = 0.3, fade = 1, an) { return this.soft([[a[0] - w0, a[1], a[2]], [a[0] + w0, a[1], a[2]], [b[0] + w1, b[1], b[2]], [b[0] - w1, b[1], b[2]]], col, al, true, 21, fade, an); }
  motes(n, seed, x, y, z, w, h, d, col, size, v, al = 0.9, addv = true) { for (let i = 0; i < n; i++) { const s = size * (0.6 + 0.8 * nz(i, seed)), X = x + (nz(i, seed + 1) - 0.5) * w, Z = z + (nz(i, seed + 2) - 0.5) * d; this.soft([[X - s, y - s, Z], [X + s, y - s, Z], [X + s, y + s, Z], [X - s, y + s, Z]], Array.isArray(col) ? col[i % col.length] : col, al, addv, 20, 0, [4, nz(i, seed + 3) * h * 1.7, v * (0.6 + 0.8 * nz(i, seed + 4)), h]); } return this; }
  // a picture on a board. draw(c, w, h) paints it once
  pic(x, y, z, w, h, pw, ph, draw, o = {}) { this.pics.push({ pw, ph, draw }); const k = this.pics.length - 1, M = o.mesh || shape('sheet', K => quad(K, [[-0.5, -1, 0], [0.5, -1, 0], [0.5, 0, 0], [-0.5, 0, 0]], [0, 0, 1], W1)), b = this.nv[0]; this.add(M, [x, y, z], { sx: w, sy: h, sz: o.sz, m: 16, line: 0, ry: o.ry, an: o.an }); this.pics[k].at = b; const n = this.pics[k].n = M.V.length / F0; for (let i = 0; i < n; i++) { const c = (b + i) * F + 9; this.T[0][c - 3] = this.T[0][c + 3]; this.T[0][c - 2] = this.T[0][c + 4]; this.T[0][c] = o.lit ?? 1; this.T[0][c + 1] = o.glow ?? 0; this.T[0][c + 2] = 0; } return this; }
  light(x, y, z, r, col, flick = 0) { this.lights.push({ p: [x, y, z, r], c: hx(col), flick }); return this; }
  done() {                                                                      // the pictures go on one sheet; everything goes to the graphics card
    if (this.pics.length) { const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 1024; let X = 0, Y = 0, row = 0; const g = cv.getContext('2d'); for (const q of this.pics) { if (X + q.pw > 2048) { X = 0; Y += row + 4; row = 0; } const c = document.createElement('canvas'); c.width = q.pw; c.height = q.ph; const d = c.getContext('2d'), c0 = ctx; ctx = d; try { q.draw(d, q.pw, q.ph); } finally { ctx = c0; } g.drawImage(c, X, Y); for (let i = 0; i < q.n; i++) { const o = (q.at + i) * F + 12; this.T[0][o] = (X + 1 + this.T[0][o] * (q.pw - 2)) / 2048; this.T[0][o + 1] = (Y + 1 + this.T[0][o + 1] * (q.ph - 2)) / 1024; } X += q.pw + 4; row = Math.max(row, q.ph); } this.sheet = cv; }
    const gl = BG3.gl, vao = (V, I) => { const a = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, V, gl.STATIC_DRAW); [3, 3, 3, 3, 3, 4].forEach((n, k) => { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, n, gl.FLOAT, false, F * 4, k * 12); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW); gl.bindVertexArray(null); return { a, vb, ib }; };
    this.nS = this.I[0].length; this.nL = this.I[1].length; this.nA = this.I[2].length; const all = new Uint32Array(this.nS + this.nL); all.set(this.I[0]); all.set(this.I[1], this.nS);
    this.solid = vao(this.T[0].subarray(0, this.nv[0] * F), all); if (this.nA) this.air = vao(this.T[1].subarray(0, this.nv[1] * F), new Uint32Array(this.I[2]));
    this.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); if (this.sheet) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.sheet); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); gl.generateMipmap(gl.TEXTURE_2D);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.tris = (this.nS + this.nL + this.nA) / 3; this.T = this.I = this.pics = this.sheet = null; return this;
  }
  free() { const gl = BG3.gl; for (const q of [this.solid, this.air]) if (q) { gl.deleteVertexArray(q.a); gl.deleteBuffer(q.vb); gl.deleteBuffer(q.ib); } gl.deleteTexture(this.tex); }
}
function sceneFor(key) {
  let s = BG3.made.get(key); if (s) return s; const d = BG3.defs[key]; s = new Scene(); d.build(s); s.done(); s.env = d;
  if (BG3.made.size > 2) { const [k, old] = BG3.made.entries().next().value; old.free(); BG3.made.delete(k); } BG3.made.set(key, s); return s;   // (the last few stages are kept)
}

// ---- DRAWING IT ----
const ENV = { sky: ['#2a5fb0', '#7ab4ea', '#d8ecfa', '#b8c8d0'], sun: [-0.4, -0.35, -1], sunCol: '#fff2cc', sunR: 0.03, sunFall: 60, sunGlow: 0.3, sunPath: 0.6, sunKind: 0, clouds: [0, 0.3, 1, 0.01], cloudCol: '#ffffff', stars: 0, L: [-0.5, -0.75, 0.45], dk: '#8a86b0', rim: '#ffffff', rimA: 0.12, fog: [1200, 7000, 0.92], mist: null, haze: '#22201f', hazeA: 0.08, ink: '#1c1620', w: 1.5 };
const AHEAD = [1, 0, 0, 0, 1, 0, 0, 0, 1];
BG3.eyeAt = null;                                                                // (a cutscene's own camera: { x, y, z, f, R }. R: its right / down / ahead, with ahead's z the other way round - see 78-god-of-combat-3d.js)
BG3.view = () => { if (BG3.eyeAt) return BG3.eyeAt; const z = camZ(), f = 900; return { x: cam.x - BG3.CX, y: cam.y - BG3.CY, z: f / z, f }; };
BG3.draw = () => {                                                              // (ctx: game units, the whole screen)
  if (!BG3.gl && !init()) return false; const gl = BG3.gl; if (gl.isContextLost()) { BG3.gl = null; return false; } if (!BG3.checked && !check()) return false;
  let s; try { s = sceneFor(bg3Key()); } catch (e) { console.warn(e); BG3.dead = true; return false; } const E = { ...ENV, ...s.env }, C = BG3.view(), low = lowQuality(), px = Math.min(RS, (low ? 720 : partyMatch() ? 1000 : 1366) / SW), w = Math.ceil(SW * px), h = Math.ceil(SH * px), cv = BG3.cv;
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } gl.viewport(0, 0, w, h); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND);
  const t = time % 3600, sun = nrm(E.sun), v3 = (u, c, k = 1) => { const q = hx(c); gl.uniform3f(u, q[0] * k, q[1] * k, q[2] * k); };
  const air = u => { E.sky.forEach((c, i) => v3(u['s' + i], c)); gl.uniform3f(u.sunD, ...sun); v3(u.sunC, E.sunCol); gl.uniform4f(u.sunP, E.sunR, E.sunFall, E.sunGlow, E.sunPath); v3(u.cloC, E.cloudCol); gl.uniform4f(u.cloP, ...E.clouds); gl.uniform1f(u.tm, t); v3(u.hazC, E.haze); gl.uniform1f(u.hazA, E.hazeA); gl.uniform4f(u.pj, 2 * C.f / SW, 2 * C.f / SH, C.f, 0); gl.uniform3f(u.eye, C.x, C.y, C.z); gl.uniformMatrix3fv(u.rot, true, C.R || AHEAD); };
  const { pr, u } = BG3.world; gl.useProgram(pr); air(u); gl.uniform3f(u.L, ...nrm(E.L)); v3(u.dk, E.dk); v3(u.rimC, E.rim, E.rimA); v3(u.ink, E.ink); gl.uniform4f(u.fogP, ...E.fog, 0); if (E.mist) { gl.uniform4f(u.mist, E.mist[0], E.mist[1], E.mist[2], 0); v3(u.misC, E.mist[3]); } else gl.uniform4f(u.mist, 0, 0, 1, 0);
  const N = Math.min(6, s.lights.length); gl.uniform1f(u.nl, N); for (let i = 0; i < N; i++) { const q = s.lights[i], k = 1 - q.flick * (0.5 + 0.3 * Math.sin(t * 13 + i * 2.1) + 0.2 * Math.sin(t * 31 + i)); BG3.lp = BG3.lp || new Float32Array(24); BG3.lc = BG3.lc || new Float32Array(18); BG3.lp.set(q.p, i * 4); for (let j = 0; j < 3; j++) BG3.lc[i * 3 + j] = q.c[j] * k; } if (N) { gl.uniform4fv(u.LP, BG3.lp); gl.uniform3fv(u.LC, BG3.lc); }
  gl.bindTexture(gl.TEXTURE_2D, s.tex); gl.bindVertexArray(s.solid.a); gl.uniform1f(u.ol, 0); gl.drawElements(gl.TRIANGLES, s.nS, gl.UNSIGNED_INT, 0);
  if (s.nL && !low && E.w > 0) { gl.uniform1f(u.ol, E.w); gl.drawElements(gl.TRIANGLES, s.nL, gl.UNSIGNED_INT, s.nS * 4); }
  { const { pr, u } = BG3.sky; gl.useProgram(pr); air(u); gl.uniform1f(u.star, E.stars); gl.uniform1f(u.sunK, E.sunKind); gl.bindVertexArray(BG3.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  if (BG3.after[bg3Key()]) BG3.after[bg3Key()](gl, C, air, s, E); BG3.pass = fn => { gl.viewport(0, 0, w, h); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); fn(air, BG3.view(), E); };
  if (s.air) { gl.useProgram(pr); gl.uniform1f(u.ol, 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.bindVertexArray(s.air.a); gl.drawElements(gl.TRIANGLES, s.nA, gl.UNSIGNED_INT, 0); gl.depthMask(true); gl.disable(gl.BLEND); }
  gl.bindVertexArray(null); ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(cv, -OX, -OY, SW, SH); ctx.restore(); return true;
};
const bg0 = drawBackground; drawBackground = function () { BG3.drew = false;
  if (!bg3Can()) return bg0(); const k = Math.max(SW / W, SH / H); let ok = false;                             // (it's called ready to cover the screen with a 1280 x 720 picture: undo that)
  ctx.save(); ctx.scale(1 / k, 1 / k); ctx.translate(OX - (SW - W * k) / 2, OY - (SH - H * k) / 2); try { ok = BG3.draw(); } catch (e) { console.warn(e); BG3.dead = true; } finally { ctx.restore(); } BG3.drew = ok; if (!ok) bg0();
};
}

// ---------------- THE ULT BALL, SOLID ----------------
// The same ball - purple, glowing, a white U on it, bands of light swirling round, cracks that spread as it breaks - as a real glass sphere:
// it tumbles the way it's flying, there's a storm turning inside it, and light pours out through the cracks.
const UB3 = { gl: null, cv: null, dead: false, roll: new WeakMap() };
{
const SZ = 320, SPAN = 1.75;                                                     // (the picture's size; how far out from the middle it reaches, in balls)
function init() {
  try {
    const cv = document.createElement('canvas'); cv.width = cv.height = SZ; const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!gl) { UB3.dead = true; return false; }
    const pr = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, `out vec2 q; void main() { vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); q = vec2(p.x, -p.y) * ${SPAN.toFixed(3)}; gl_Position = vec4(p, 0., 1.); }`], [gl.FRAGMENT_SHADER, `
      precision highp float; in vec2 q; uniform mat3 M; uniform float tm, flash, spin; uniform vec3 ck[16]; uniform int nc; uniform sampler2D tx; out vec4 o;
      float h2(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
      float h3(vec3 p) { return h2(p.xy + p.z * 17.13); }
      float vn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
      float fb(vec3 p) { return vn(p) * 0.55 + vn(p * 2.1 + 7.) * 0.3 + vn(p * 4.3 + 3.) * 0.15; }
      float seg(vec2 p, vec2 a, vec2 b) { vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0., 1.)); }
      vec4 ring(float R, float w, vec3 ax, bool near) {                                  // a flat band of light round it, tipped over (ax: what it turns round)
        if (abs(ax.z) < 0.02) return vec4(0.); float z = -(ax.x * q.x + ax.y * q.y) / ax.z; if ((z > 0.) != near) return vec4(0.); vec3 p = vec3(q, z); float r = length(p), k = smoothstep(w, w * 0.35, abs(r - R)); if (k <= 0.) return vec4(0.);
        vec3 u = normalize(cross(ax, vec3(0., 1., 0.1))), v = cross(ax, u); float an = atan(dot(p, v), dot(p, u)), run = fract(an / 6.2832 + spin * 0.45), tail = smoothstep(0., 0.75, run); float a = k * (0.22 + 0.78 * tail) * (near ? 1. : 0.55); return vec4(mix(vec3(0.72, 0.36, 1.), vec3(1., 0.95, 1.), tail * smoothstep(w * 0.8, 0., abs(r - R))) * a, a); }
      void main() {
        float r2 = dot(q, q), r = sqrt(r2); vec3 a1 = normalize(vec3(0.35, 0.86, 0.42 + 0.12 * sin(tm))), a2 = normalize(vec3(-0.72, 0.52, 0.5 + 0.12 * cos(tm * 0.8)));
        o = vec4(0.); vec4 b; b = ring(1.32, 0.075, a1, false); o = b + o * (1. - b.a); b = ring(1.5, 0.055, a2, false); o = b + o * (1. - b.a);
        float px = fwidth(r) * 1.2, al = smoothstep(1., 1. - px, r);
        if (al > 0.) {
          float z = sqrt(max(0., 1. - r2)); vec3 N = vec3(q, z), L = normalize(vec3(-0.5, -0.68, 0.55)), p = N * M;                       // (p: that spot on the ball itself)
          vec3 in1 = normalize(N + vec3(0., 0., 0.5)) * 0.62 * M; float st = fb(in1 * 3.2 + vec3(tm * 0.35, -tm * 0.5, tm * 0.2)), vein = smoothstep(0.09, 0., abs(st - 0.5));
          float l = dot(N, L) * 0.5 + 0.5; vec3 c = mix(vec3(0.17, 0.03, 0.36), vec3(0.62, 0.27, 1.), smoothstep(0.12, 0.85, l)); c = mix(c, vec3(0.92, 0.78, 1.), smoothstep(0.72, 1., l) * 0.75);
          c += vec3(0.75, 0.35, 1.) * vein * 0.5 * z; c += vec3(0.5, 0.15, 0.85) * smoothstep(0.5, 0.75, st) * 0.45 * z;
          float U = 0.; if (p.z > 0.) {                                                  // the U: raised off the glass
            vec2 uv = p.xy / (1. + p.z * 0.22) * 0.66 + 0.5; vec4 t = texture(tx, uv); float e = 0.012, hx = texture(tx, uv + vec2(e, 0.)).r - texture(tx, uv - vec2(e, 0.)).r, hy = texture(tx, uv + vec2(0., e)).r - texture(tx, uv - vec2(0., e)).r; vec3 bn = normalize(N - (M * vec3(hx, hy, 0.)) * 0.8);
            float bl = clamp(dot(bn, L) * 0.6 + 0.62, 0., 1.1); c = mix(c, vec3(0.13, 0.01, 0.26), t.a * smoothstep(0., 0.15, p.z)); c = mix(c, mix(vec3(0.72, 0.6, 0.95), vec3(1.), smoothstep(0.35, 0.8, bl)), t.r * smoothstep(0., 0.15, p.z)); U = t.r; }
          float hot = 0., dk = 0.; for (int i = 0; i < nc; i++) { vec2 d = vec2(cos(ck[i].x), sin(ck[i].x)), nn = vec2(-d.y, d.x), A = d * 0.15, B = d * 0.95 * ck[i].y, m1 = mix(A, B, 0.36) + nn * 0.12 * (ck[i].z - 1.), m2 = mix(A, B, 0.68) - nn * 0.1 * (ck[i].z - 1.); vec2 w = p.xy; float s = min(seg(w, A, m1), min(seg(w, m1, m2), seg(w, m2, B))); if (mod(float(i), 2.) > 0.5 && p.z < 0.) s = 9.; hot = max(hot, smoothstep(0.1, 0., s)); dk = max(dk, smoothstep(0.026, 0.014, s)); }
          c = mix(c, vec3(0.95, 0.6, 1.), hot * hot * mix(0.7, 0.25, U)); c = mix(c, mix(vec3(1., 0.97, 1.), vec3(0.42, 0.08, 0.74), U), dk);
          float fr = pow(1. - z, 2.6); c += vec3(0.75, 0.45, 1.) * fr * 0.85; vec3 H = normalize(L + vec3(0., 0., 1.)); c += smoothstep(0.965, 0.985, dot(N, H)) * 0.85; c += smoothstep(0.93, 0.98, dot(N, normalize(vec3(0.55, 0.75, 0.45)))) * vec3(0.55, 0.3, 0.8) * 0.5;
          c = mix(c, vec3(0.1, 0.01, 0.2), smoothstep(0.925, 0.955, r)); c = mix(c, vec3(1.), flash * 0.8); o = vec4(c, 1.) * al + o * (1. - al); }
        b = ring(1.32, 0.075, a1, true); o = b + o * (1. - b.a); b = ring(1.5, 0.055, a2, true); o = b + o * (1. - b.a);
      }`]]) { const f = gl.createShader(t); gl.shaderSource(f, '#version 300 es\n' + s); gl.compileShader(f); gl.attachShader(pr, f); }
    gl.linkProgram(pr);
    cv.addEventListener('webglcontextlost', () => { UB3.gl = null; }); Object.assign(UB3, { gl, cv, pr, u: null, vao: gl.createVertexArray(), tex: gl.createTexture(), font: null }); return true;
  } catch (e) { console.warn(e); UB3.dead = true; return false; }
}
function check() { const gl = UB3.gl, pr = UB3.pr; if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn('ult ball: ' + gl.getProgramInfoLog(pr) + gl.getAttachedShaders(pr).map(s => gl.getShaderInfoLog(s) || '').join('')); UB3.dead = true; return false; } UB3.u = {}; for (const k of ['M', 'tm', 'flash', 'spin', 'ck', 'nc', 'tx']) UB3.u[k] = gl.getUniformLocation(pr, k); return true; }
UB3.warm = () => { if (!UB3.dead && !UB3.gl) init(); };
function letter() {                                                             // the U: red = the letter, alpha = the letter and its dark edge
  const f = !!(document.fonts && document.fonts.check('70px "Permanent Marker"')); if (UB3.font === f) return; UB3.font = f; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), gl = UB3.gl; g.font = `176px ${MARKER_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 24; g.strokeStyle = '#000000'; g.strokeText('U', 128, 136); g.fillStyle = '#ffffff'; g.fillText('U', 128, 136);
  gl.bindTexture(gl.TEXTURE_2D, UB3.tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
}
const sphere = B => {
  const gl = UB3.gl, u = UB3.u; let S = UB3.roll.get(B); if (!S) UB3.roll.set(B, S = { x: 0, y: 0, t: time }); const dt = clamp(time - S.t, 0, 0.1), k = 1 - Math.exp(-dt * 5); S.t = time;
  S.x += (clamp((B.vx || 0) / 520, -0.38, 0.38) + 0.14 * Math.sin(time * 1.7) - S.x) * k; S.y += (clamp((B.vy || 0) / 620, -0.35, 0.35) + 0.12 * Math.cos(time * 1.3) - S.y) * k;   // (it leans the way it's going, but the U never goes out of sight)
  const cy = Math.cos(S.x), sy = Math.sin(S.x), cx = Math.cos(S.y), sx = Math.sin(S.y), cz = Math.cos(S.x * 0.35), sz = Math.sin(S.x * 0.35), X = ([x, y, z]) => { [x, y] = [x * cz - y * sz, x * sz + y * cz]; [y, z] = [y * cx + z * sx, -y * sx + z * cx]; return [x * cy + z * sy, y, -x * sy + z * cy]; };
  gl.viewport(0, 0, SZ, SZ); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(UB3.pr); letter(); gl.bindTexture(gl.TEXTURE_2D, UB3.tex); gl.uniformMatrix3fv(u.M, false, [...X([1, 0, 0]), ...X([0, 1, 0]), ...X([0, 0, 1])]); gl.uniform1f(u.tm, time % 600); gl.uniform1f(u.flash, B.flash > 0 ? 1 : 0); gl.uniform1f(u.spin, B.spin % 1000);
  const n = Math.min(16, B.cracks.length), q = new Float32Array(48); for (let i = 0; i < n; i++) { const c = B.cracks[i]; q[i * 3] = c.a; q[i * 3 + 1] = c.l; q[i * 3 + 2] = c.k; } gl.uniform3fv(u.ck, q); gl.uniform1i(u.nc, n); gl.bindVertexArray(UB3.vao); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null);
};
const ub0 = drawUltBall; drawUltBall = function () {
  if (!ultBallMode() || !ultBalls.length) return; if (sketch || pixelMode || !D3.on || !D3.ready || UB3.dead || (!(UB3.gl && !UB3.gl.isContextLost()) && !init()) || (!UB3.u && !check())) return ub0();
  ctx.save(); for (const B of ultBalls) {
    const s = Math.min(1, B.age / 0.5), R = UB.r * s * (1 + 0.05 * Math.sin(time * 6)); if (R < 1) continue; const q = B.squash, rx = R * (1 + q * 0.5) * SPAN, ry = R * (1 - q * 0.4) * SPAN, wear = clamp(B.cracks.length / 8, 0, 1);
    if (FX3.light) FX3.light(B.x, B.y, UB.r, '#b45aff'); FX3.glow(B.x, B.y, R * 2.9, R * 2.9, '#a24bff', 0.75 + 0.2 * wear + 0.1 * Math.sin(time * 5)); if (wear > 0) FX3.glow(B.x, B.y, R * (1.6 + wear), R * (1.6 + wear), '#f0c8ff', 0.5 * wear);
    sphere(B); ctx.imageSmoothingEnabled = true; ctx.drawImage(UB3.cv, B.x - rx, B.y - ry, rx * 2, ry * 2);
    if (B.hitFx > 0) {                                                           // JUST HIT: the star of the impact, and rings of force going out every way
      const k = B.hitFx / 0.22, sr = R * (1.4 + (1 - k) * 1.5); ctx.globalAlpha = k; ctx.fillStyle = '#ffffff'; ctx.beginPath(); for (let n = 0; n < 16; n++) { const an = n * Math.PI / 8 + B.spin, rr = n % 2 ? sr * 0.42 : sr; ctx.lineTo(B.x + Math.cos(an) * rr, B.y + Math.sin(an) * rr); } ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
      const g = R * (1 + (1 - k) * 2.8); FX3.ring3(B.x, B.y, g, g * 0.42, 0.4, 7 * k + 1, '#e2b8ff', k); FX3.ring3(B.x, B.y, g * 1.05, g * 0.42, -0.9, 6 * k + 1, '#ffffff', k * 0.8);
    } }
  ctx.restore();
};
}
// both got ready while the menus are up, so neither one makes a fight wait
setTimeout(() => { BG3.warm(); setTimeout(UB3.warm, 1200); }, 2500);
