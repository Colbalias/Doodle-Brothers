'use strict';
// ---------------- HAILIE'S KUNAI AND RASENGAN, IN 2.5D ----------------
// KUNAI     every one in the air, stuck in someone or ringed round them in Flying Raijin is the same solid one she holds (KUNAI3 in 46): it rolls as it
//           flies, catches the light and has the dark outline the fighters have.
// RASENGAN  a real ball, worked out dot by dot on the graphics card: four shells of wind turning inside each other, a white-hot heart, and ribbons
//           of wind orbiting it that go BEHIND the ball and come round in front.
// Drawing only: where they are, how big they are and what they hit are the same as ever. (No WebGL, SKETCH or PIXEL mode: the flat ones.)
const HAI3 = { bad: false };
{
const { nrm, crs, mul, add } = R3.kit, PI2 = Math.PI * 2;
const ok = () => !HAI3.bad && D3.on && D3.ready && !D3.dead && !sketch && !pixelMode && (D3.gl || d3Init()) && !D3.gl.isContextLost();
const safe = fn => { try { fn(); return true; } catch (e) { console.warn('Hailie 3D', e); HAI3.bad = true; return false; } };
// clears a square of the 3D picture big enough for something that reaches `half` each way from (0, 0), then pastes it at x, y
function stamp(x, y, half, draw) {
  const gl = D3.gl, m = ctx.getTransform(), n = Math.min(D3.size - 4, Math.max(2, Math.ceil(Math.hypot(m.a, m.b) * half * 2)));
  gl.viewport(0, 0, n, n); gl.scissor(0, 0, n + 4, n + 4); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); draw(gl);
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(D3.cv, 0, D3.size - n, n, n, x - half, y - half, half * 2, half * 2); ctx.restore();
}

// ---- THE KUNAI ----
const INK = d3Col('#14161c'), STUCK = [-Math.PI / 2 + 0.6, 0.5, Math.PI - 0.5, 0.25, Math.PI - 0.25];   // (the angles the game draws a STUCK one at: those don't roll)
function kunai(x, y, ang, sc, lean = 0.3) {
  const roll = STUCK.includes(ang) ? 0.55 : time * 15 + x * 0.004, X = nrm([Math.cos(ang), Math.sin(ang), lean]), up = nrm(crs([0, 0, 1], X)), side = crs(X, up), c = Math.cos(roll), s = Math.sin(roll), Y = add(mul(up, c), side, s), Z = crs(X, Y);
  const b = { jobs: [{ M: R3.kunai(), R: [...mul(X, sc), ...mul(Y, sc), ...mul(Z, sc)], T: [0, 0, 0], bend: [0, 0, 0, 0] }], ni: 0, spr: [], hipY: 0, c2: [0, 0, 0], c3: [0, 0, 0] }, half = 32 * sc + 4;
  stamp(x, y, half, gl => { R3.pass(gl, b, [0, 0, half, half], 1.5 / sc, INK); R3.pass(gl, b, [0, 0, half, half], 0, null); });
}
const shape0 = drawKunaiShape; drawKunaiShape = function (x, y, ang, sc = 1, tint) { if (tint || !ok() || !safe(() => kunai(x, y, ang, sc))) return shape0(x, y, ang, sc, tint); };
// the air it cuts through: a tapering streak, with two threads of wind winding round it (behind it, then in front)
function wake(x, y, ang, L, col) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); const g = ctx.createLinearGradient(-L, 0, 0, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,0.5)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(0, -3.4); ctx.lineTo(0, 3.4); ctx.closePath(); ctx.fill(); ctx.lineCap = 'round'; ctx.strokeStyle = col;
  for (const o of [0, Math.PI]) for (let i = 0; i < 14; i++) { const u = i / 14, v = (i + 1) / 14, at = q => [-L * 0.85 * q, Math.sin(q * 11 - time * 38 + o) * 7 * (1 - q * 0.5)], z = Math.cos(u * 11 - time * 38 + o), a = at(u), b = at(v); ctx.globalAlpha = (1 - u) * (z > 0 ? 0.75 : 0.28); ctx.lineWidth = z > 0 ? 1.7 : 0.9; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke(); }
  ctx.restore();
}
const shot0 = drawKunaiShot; drawKunaiShot = function (s) {
  if (!ok()) return shot0(s); if (s.stuck) return shot0(s);
  const ang = Math.atan2(s.vy, s.vx), x = s.x - Math.cos(ang) * 14, y = s.y - Math.sin(ang) * 14; wake(x, y, ang, 92, s.owner ? hPortalColor(s.owner) : '#bfe6ff'); drawKunaiShape(x, y, ang, 1.4);
};
const raijin0 = drawRaijin; drawRaijin = function (U) {                                          // FLYING RAIJIN: the ring of them, each tipped toward or away from you by where it is in the ring
  if (!ok()) return raijin0(U); if (!U.kunais || U.phase === 'final') return;
  for (const k of U.kunais) { if (U.t < k.t0 && U.phase === 'throw') continue; const u = U.phase === 'throw' ? clamp((U.t - k.t0) / 0.09, 0, 1) : 1; if (u < 1) wake(k.x, k.y, k.ang, 70, hPortalColor(U.user)); if (!safe(() => kunai(k.x, k.y, k.ang, 1.15, 0.55 * Math.sin(k.ang)))) return raijin0(U); }
};

// ---- THE RASENGAN ----
const REACH = 1.75;                                                                              // (how far the ribbons go out, in balls)
let P = null;
function prog(gl) {
  if (P && P.gl === gl) return P; const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }, pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, `#version 300 es
    out vec2 q; void main() { vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; q = vec2(c.x, -c.y) * ${REACH.toFixed(2)}; gl_Position = vec4(c, 0., 1.); }`));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `#version 300 es
    precision highp float; in vec2 q; uniform float tm, dir; out vec4 o;
    mat3 turn(vec3 a, float t) { float c = cos(t), s = sin(t), k = 1. - c; return mat3(a.x*a.x*k+c, a.y*a.x*k+a.z*s, a.z*a.x*k-a.y*s, a.x*a.y*k-a.z*s, a.y*a.y*k+c, a.z*a.y*k+a.x*s, a.x*a.z*k+a.y*s, a.y*a.z*k-a.x*s, a.z*a.z*k+c); }
    float wind(vec3 n, float arms, float t) { float a = atan(n.z, n.x); return pow(0.5 + 0.5 * sin(a * arms + n.y * 5.5 + t + 0.6 * sin(n.y * 9. - t * 0.7)), 5.) * smoothstep(1., 0.75, abs(n.y)); }   // currents spiralling from pole to pole
    void over(inout vec4 b, vec3 c, float a) { b = vec4(c * a + b.rgb * (1. - a), a + b.a * (1. - a)); }
    // a ribbon going round the ball on its own tilted track. half: -1 the far side, 1 the near side
    float ribbon(vec3 N, float R, float sp, float side, float px) {
      if (abs(N.z) < 0.05) return 0.; float z = -dot(q, N.xy) / N.z; if (z * side < 0.) return 0.; vec3 p = vec3(q, z), u = normalize(cross(N, vec3(0.3, 1., 0.2))), v = cross(N, u);
      float f = fract((atan(dot(p, v), dot(p, u)) - tm * sp * dir) / 6.28318), d = abs(length(p) - R) * max(0.22, abs(N.z)), w = 0.055 * smoothstep(0.35, 1., f) * (0.75 + 0.45 * z / R) * smoothstep(1., 0.9, f); return smoothstep(w + px, w - px, d) * smoothstep(0.35, 0.6, f); }
    void main() {
      float d = length(q), px = fwidth(d); vec4 c = vec4(0.); vec3 tr[4];
      for (int i = 0; i < 4; i++) { float k = float(i); tr[i] = normalize(vec3(sin(k * 1.7 + tm * 1.3), cos(k * 2.3 + 0.4), 0.42 + 0.3 * sin(k * 2.9 + tm * 0.9))); }
      for (int i = 0; i < 4; i++) over(c, vec3(0.36, 0.72, 1.), 0.8 * ribbon(tr[i], 1.2 + 0.13 * float(i), 11. + 2. * float(i), -1., px));
      if (d < 1. + px) {
        float zz = sqrt(max(0., 1. - d * d)); vec3 n = vec3(q, zz), col = mix(vec3(0.10, 0.34, 0.86), vec3(0.24, 0.62, 1.), zz);
        col = mix(col, vec3(0.05, 0.20, 0.66), 0.55 * wind(turn(normalize(vec3(0.5, 1., 0.3)), 0.6) * vec3(q, -zz), 3., tm * 13. * dir));   // the far wall of it, seen through the near one
        for (int i = 3; i >= 0; i--) { float R = 1. - 0.19 * float(i); if (d >= R) continue; vec3 m = vec3(q, sqrt(R * R - d * d)) / R, ax = normalize(vec3(cos(float(i) * 2.1), sin(float(i) * 1.3) + 0.4, sin(float(i) * 2.7)));
          float w = wind(turn(ax, tm * (0.8 + 0.5 * float(i)) + float(i) * 1.9) * m, float(2 + i % 2), tm * (17. + 5. * float(i)) * dir * (i % 2 == 0 ? 1. : -1.)); col = mix(col, mix(vec3(0.62, 0.88, 1.), vec3(1.), float(i) / 3. + 0.25), w * (0.9 - 0.12 * float(i)) * smoothstep(1., 0.8, d / R)); }
        col = mix(col, vec3(1.), smoothstep(0.52 + 0.05 * sin(tm * 31.), 0.1, d));                 // the heart
        float l = dot(n, normalize(vec3(-0.35, -0.72, 0.6))); col *= l > -0.05 ? 1. : 0.8; col = mix(col, vec3(1.), 0.85 * smoothstep(0.955, 0.975, l));   // lit like the fighters: two tones and a shine
        col = mix(col, vec3(0.70, 0.93, 1.), 0.75 * smoothstep(0.80, 0.9, d)); col = mix(col, vec3(0.04, 0.16, 0.52), smoothstep(0.93 - px, 0.93 + px, d));   // a bright rim, a dark line round it
        over(c, col, smoothstep(1. + px, 1. - px, d));
      }
      for (int i = 0; i < 4; i++) over(c, vec3(0.93, 0.99, 1.), 0.95 * ribbon(tr[i], 1.2 + 0.13 * float(i), 11. + 2. * float(i), 1., px));
      o = c;
    }`)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
  return P = { gl, pr, vao: gl.createVertexArray(), tm: gl.getUniformLocation(pr, 'tm'), dir: gl.getUniformLocation(pr, 'dir') };
}
FX3.rasen = (x, y, r, face = 1) => ok() && safe(() => stamp(x, y, r * REACH, gl => { const p = prog(gl); gl.useProgram(p.pr); gl.bindVertexArray(p.vao); gl.uniform1f(p.tm, time % 600); gl.uniform1f(p.dir, face); gl.disable(gl.DEPTH_TEST); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.DEPTH_TEST); gl.bindVertexArray(null); }));
// made ready as a match with her in it starts, not on her first throw
{ const s0 = startMatch; startMatch = function (...a) { const r = s0.apply(this, a); if (fighters.some(f => f.char === 'HAILIE')) setTimeout(() => { if (ok()) safe(() => { R3.kunai(); prog(D3.gl); }); }, 90); return r; }; }
}
