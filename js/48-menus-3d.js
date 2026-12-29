'use strict';
// ---------------- 3D FIGHTERS ON THE MENUS ----------------
// Character select, movesets, the title screen, the minigames and the results all draw the same 3D bodies as the fights. A menu can have a
// dozen of them up at once, so each one's kept as a picture and only a few are redrawn each frame, taking turns (they're just breathing).
const D3M = { pics: new Map(), frame: -1, turn: new Set(), title: 0, face: null, idle: null, cards: [] };
{
const now = () => performance.now() / 1000;
// draw a figure through its kept picture. key = which one it is; box = how much of it to keep (its own units, round its feet); hz = how often it's redrawn
function kept(key, fig, box, hz, outline, own) {
  const m = ctx.getTransform(), k = Math.max(0.2, Math.hypot(m.a, m.b)), w = Math.max(1, Math.ceil((box[2] - box[0]) * k)), h = Math.max(1, Math.ceil((box[3] - box[1]) * k)), t = now(), sb = ctx.shadowBlur, sc = ctx.shadowColor;
  const fr = Math.floor(t * 60); if (fr !== D3M.frame) { D3M.frame = fr; for (const [q, P] of D3M.pics) if (t - P.used > 4) D3M.pics.delete(q);
    D3M.turn = new Set([...D3M.pics.values()].filter(P => !P.own && t - P.used < 0.3).sort((a, b) => a.at - b.at).slice(0, 5)); }   // (whoever's waited longest goes next: on a slow computer they all slow down together, instead of the last ones freezing)
  let P = D3M.pics.get(key); if (!P) D3M.pics.set(key, P = { cv: document.createElement('canvas'), at: -9, used: t }); P.used = t; P.own = own;
  const size = P.cv.width !== w || P.cv.height !== h;
  if (P.at < 0 || size && Math.abs(P.cv.width - w) > 1 || (t - P.at > 1 / hz - 0.004 && (own || D3M.turn.has(P)))) {                    // (own: a turn of its own every time, not one of the few shared out)
    P.at = t; if (size) { P.cv.width = w; P.cv.height = h; } const c = P.cv.getContext('2d'), c0 = ctx; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); c.setTransform(k, 0, 0, k, -box[0] * k, -box[1] * k);
    c.shadowBlur = sb; c.shadowColor = sc; ctx = c; D3M.busy = true;
    try { if (outline) drawFigure(fig, { tint: FIG_OUTLINE_COLOR, outline: FIG_OUTLINE }); drawFigure(fig, {}); } finally { ctx = c0; D3M.busy = false; }
    P.box = box;
  }
  ctx.save(); ctx.shadowBlur = 0; ctx.shadowColor = 'rgba(0,0,0,0)'; ctx.drawImage(P.cv, P.box[0], P.box[1], P.cv.width / k, P.cv.height / k); ctx.restore();
}
// ON A CARD at the character select (picked, or the see-through preview of who you're pointing at): he's not a picture any more, he stands there idling (D3M.idle = whose card). Everyone's stance runs on the match's
// clock, which is stopped on the menus - so his card gets its own, starting the moment he's up there: he eases into it instead of jumping
function cardIdle(i, id) {
  const t = now(); let C = D3M.cards[i]; if (!C || C.id !== id || t - C.seen > 0.5) C = D3M.cards[i] = { id, from: t }; C.seen = t;
  const T = t - C.from, u = clamp(T / 0.9, 0, 1); return idleAt(T, u * u * (3 - 2 * u));
}
// the idle itself, T seconds in (k: how far he's eased into it)
function idleAt(T, k) {
  const sway = Math.sin(T * 1.45), late = Math.sin(T * 1.45 - 0.7), br = Math.sin(T * 2.5);
  return { T, k, wind: -Math.cos(T * 1.45 - 0.5) * k, live: { s: 3 * sway * k, dy: (0.9 * (1 - br) + 0.5 * Math.abs(sway)) * k, lean: (0.03 * late + 0.014 * br) * k, hand: (0.07 * late + 0.03 * br) * k, fore: 0.1 * Math.sin(T * 2.5 - 0.8) * k } };
}
// THE ROSTER TILES idle too, all the time - each fighter at his own moment and his own pace, so the wall of them never moves as one
const TILE_HZ = 24;
function tileIdle(ch) { const n = Math.max(0, ROSTER.indexOf(ch)); return idleAt(now() * (0.9 + 0.05 * (n * 3 % 5)) + n * 2.3, 1); }
const headOf = new Map();                                                    // where each one's head is, standing there
const drawP0 = drawPortrait;
drawPortrait = function (ch, x, y, scale, slot, t = menuTime, face = 1, alt = 0) {
  const at = D3M.face, look = lookFor(ch, alt), card = D3M.idle; D3M.face = D3M.idle = null;
  const base = look.idle || pose({ armA: [0.35, -0.6], armB: [-0.25, -0.4] }), br = Math.sin(t * 2.2), pz = { ...base, bob: (base.bob || 0) + br * 1.5, lean: (base.lean || 0) + br * 0.02 }; if (base.sc) pz.sc = { ...base.sc, pitch: base.sc.pitch + br * 0.04 };
  const th = at ? 0.62 : D3.TURN, fig = { x: 0, y: 0, vx: 0, vy: 0, face, pose: pz, squash: 0, color: look.body || slot, ink: '#1b1b1b', look, transformed: false, d3: { th: face > 0 ? th : Math.PI - th, w: 0, scYaw: null, hair: null, sty: 1, gr: true, still: true } };
  if (!d3Can(fig) || (!D3.gl && !d3Init())) return drawP0(ch, x, y, scale, slot, t, face, alt);
  let box = [-190, -215, 190, 50];
  if (at) {                                                                  // (a close-up of the face: the middle of the head goes exactly where it's asked for)
    const id = ch + '|' + alt + '|' + face; let H = headOf.get(id); if (!H) headOf.set(id, H = d3Build({ ...fig, pose: base }, { noHair: true }, 0).tips.head);
    x = at.x - H.x * scale; y = at.y - H.y * scale; const r = at.r / scale; box = [H.x - r, H.y - r, H.x + r, H.y + r];
  }
  const tile = at && scene === 'select';                                     // (a face on the roster - the chess and poker ones keep still)
  if (card !== null || tile) {
    const I = tile ? tileIdle(ch) : cardIdle(card, ch + '|' + alt), d = fig.d3, t0 = time; d.live = I.live; d.wx = 5 * I.wind; fig.x = I.live.s * Math.cos(th) * (look.scale || 1);   // (his hips go over: his feet don't)
    fig.pose = { ...base }; if (base.sc) fig.pose.sc = { ...base.sc, pitch: base.sc.pitch + 0.05 * Math.sin(I.T * 2.5 - 0.5) * I.k };
    if (look.lee) { const o = new Float32Array(HR.K * 6); for (let k = 0; k < HR.K; k++) { const u = (k + 1) / HR.K; o[k * 6] = 5.5 * I.k * Math.pow(u, 1.25) * Math.sin(I.T * 1.45 - 0.9 - u * 1.3); o[k * 6 + 1] = 1.2 * I.k * u * Math.sin(I.T * 2.5 - u * 2); } d.hair = { fl: 0, o }; }
    ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale); time = t0 + I.T;
    try { if (tile) kept([ch, alt, face, 'f', scale.toFixed(1), fig.color].join('|'), fig, box, lowQuality() ? 12 : TILE_HZ, true); else kept(['card', card, ch, alt, fig.color].join('|'), fig, box, lowQuality() ? 20 : 30, true, true); } finally { time = t0; ctx.restore(); } return;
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
