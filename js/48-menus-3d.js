'use strict';
// ---------------- 3D FIGHTERS ON THE MENUS ----------------
// Character select, movesets, the title screen, the minigames and the results all draw the same 3D bodies as the fights. A menu can have a
// dozen of them up at once, so each one's kept as a picture and only a few are redrawn each frame, taking turns (they're just breathing).
const D3M = { pics: new Map(), frame: -1, left: 0, title: 0, face: null };
{
const now = () => performance.now() / 1000;
// draw a figure through its kept picture. key = which one it is; box = how much of it to keep (its own units, round its feet); hz = how often it's redrawn
function kept(key, fig, box, hz, outline) {
  const m = ctx.getTransform(), k = Math.max(0.2, Math.hypot(m.a, m.b)), w = Math.max(1, Math.ceil((box[2] - box[0]) * k)), h = Math.max(1, Math.ceil((box[3] - box[1]) * k)), t = now(), sb = ctx.shadowBlur, sc = ctx.shadowColor;
  const fr = Math.floor(t * 60); if (fr !== D3M.frame) { D3M.frame = fr; D3M.left = 3; for (const [q, P] of D3M.pics) if (t - P.used > 4) D3M.pics.delete(q); }
  let P = D3M.pics.get(key); if (!P) D3M.pics.set(key, P = { cv: document.createElement('canvas'), at: -9, used: t }); P.used = t;
  const size = P.cv.width !== w || P.cv.height !== h;
  if (P.at < 0 || size && Math.abs(P.cv.width - w) > 1 || (t - P.at > 1 / hz && D3M.left > 0)) {
    D3M.left--; P.at = t; if (size) { P.cv.width = w; P.cv.height = h; } const c = P.cv.getContext('2d'), c0 = ctx; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); c.setTransform(k, 0, 0, k, -box[0] * k, -box[1] * k);
    c.shadowBlur = sb; c.shadowColor = sc; ctx = c; D3M.busy = true;
    try { if (outline) drawFigure(fig, { tint: FIG_OUTLINE_COLOR, outline: FIG_OUTLINE }); drawFigure(fig, {}); } finally { ctx = c0; D3M.busy = false; }
    P.box = box;
  }
  ctx.save(); ctx.shadowBlur = 0; ctx.shadowColor = 'rgba(0,0,0,0)'; ctx.drawImage(P.cv, P.box[0], P.box[1], P.cv.width / k, P.cv.height / k); ctx.restore();
}
const headOf = new Map();                                                    // where each one's head is, standing there
const drawP0 = drawPortrait;
drawPortrait = function (ch, x, y, scale, slot, t = menuTime, face = 1, alt = 0) {
  const at = D3M.face, look = lookFor(ch, alt); D3M.face = null;
  const base = look.idle || pose({ armA: [0.35, -0.6], armB: [-0.25, -0.4] }), br = Math.sin(t * 2.2), pz = { ...base, bob: (base.bob || 0) + br * 1.5, lean: (base.lean || 0) + br * 0.02 }; if (base.sc) pz.sc = { ...base.sc, pitch: base.sc.pitch + br * 0.04 };
  const th = at ? 0.62 : D3.TURN, fig = { x: 0, y: 0, vx: 0, vy: 0, face, pose: pz, squash: 0, color: look.body || slot, ink: '#1b1b1b', look, transformed: false, d3: { th: face > 0 ? th : Math.PI - th, w: 0, scYaw: null, hair: null, sty: 1, gr: true, still: true } };
  if (!d3Can(fig) || (!D3.gl && !d3Init())) return drawP0(ch, x, y, scale, slot, t, face, alt);
  let box = [-190, -215, 190, 50];
  if (at) {                                                                  // (a close-up of the face: the middle of the head goes exactly where it's asked for)
    const id = ch + '|' + alt + '|' + face; let H = headOf.get(id); if (!H) headOf.set(id, H = d3Build({ ...fig, pose: base }, { noHair: true }, 0).tips.head);
    x = at.x - H.x * scale; y = at.y - H.y * scale; const r = at.r / scale; box = [H.x - r, H.y - r, H.x + r, H.y + r];
  }
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale); kept([ch, alt, face, at ? 'f' : 'b', scale.toFixed(1), fig.color].join('|'), fig, box, at ? 15 : 30, true); ctx.restore();
};
// the title screen's cast, mid-move
const cast0 = drawTitleCast; drawTitleCast = function (theme) { D3M.title = theme === 'cg' ? 1 : 0; try { cast0(theme); } finally { D3M.title = 0; } };
const fig0 = drawFigure; drawFigure = function (fig, opts = {}) {
  if (!D3M.title || D3M.busy || opts.tint || !d3Can(fig)) return fig0(fig, opts);
  kept('title' + D3M.title++, fig, [-200, -220, 200, 90], 30, false);
};
}
D3.ready = true;                                                             // (the last 3D file: it can all be used from here on)
