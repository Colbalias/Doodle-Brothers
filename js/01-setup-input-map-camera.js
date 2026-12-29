// (moved up from 02-moves.js: needed while this file loads)
// ---------------- FRONT FLIP AXE KICK (Lance down J - ground AND air) ----------------
// He flips forward and brings his heel crashing down in front of him at the end of it. Spikes them
// straight down (off the ledge = spiked; on the stage = they bounce up off the floor). Impact frame when
// it connects. Whiff it and he's left wide open (whiffLag). On the ground he hops into the flip; in the
// air he hangs in place while it's out (spike: true) so going off-stage for it is safe.
function makeAxeKick(air) {
  return { name: 'Front Flip Axe Kick', startup: air ? 0.11 : 0.13, active: 0.24, endlag: 0.3, landLag: 0.26,
    hop: air ? 0 : 380, spike: air, flip: true, whiffLag: 0.28, impactOnHit: true,
    // (+10% damage and +20% knockback over the first version: dmg 12 -> 13.2, base 380 -> 456, growth 6 -> 7.2)
    hitboxes: [{ x: 38, y: -42, r: 30, dmg: 13.2, base: 456, growth: 7.2, angle: -82, from: 0.14, to: 0.24 },
               { x: 26, y: -8, r: 26, dmg: 13.2, base: 456, growth: 7.2, angle: -82, from: 0.17, to: 0.24 }],
    wind: pose({ bob: air ? 0 : -12, lean: 0.45, legA: [0.9, 1.4], legB: [-0.4, 0.8], armA: [-1.2, -0.4] }),
    strike: pose({ lean: 0.1, legA: [2.9, 0.05], legB: [0.6, 1.8], armA: [-1.6, 0.2] }),            // leg up overhead while flipping
    strike2: pose({ lean: 0.35, legA: [1.0, 0.02], legB: [0.5, 1.6], armA: [-2.0, 0.2] }), strike2At: 0.15,   // heel driven down
    fire(f) { if (f.ground) dust(f.x, f.y, 8, 1.4); sfx.whoosh(true); } };
}
// (moved up from 02-moves.js: needed while this file loads)
// ---------------- SHURIKEN KICK (Lance side J, and forward air) ----------------
// Ryu/Ken style hurricane kick: lifts off the ground, one leg locked out, spinning like a shuriken and
// TRAVELING across the stage. A string of quick hits that carries them along, last one launches.
// (Made by a function so the ground and air versions are separate copies.)
function makeShurikenKick(air) {
  const hits = [];
  for (let i = 0; i < 6; i++) hits.push({ x: 18, y: -60, r: 46, dmg: 2, base: 120, growth: 0, angle: 25, from: i * 0.1, to: i * 0.1 + 0.07, group: i });
  hits.push({ x: 24, y: -60, r: 50, dmg: 5, base: 400, growth: 5.5, angle: 38, from: 0.6, to: 0.68, group: 6 });
  return { name: 'Shuriken Kick', startup: 0.1, active: 0.68, endlag: 0.24, landLag: 0.12,
    travel: 780, hover: true, lift: air ? 0 : 20, mirrorSpin: 0.045,
    hitboxes: hits,
    wind: pose({ lean: 0.2, bob: -8, legA: [1.4, 2.0], legB: [-0.5, 0.6], armA: [-1.4, -0.4] }),          // knee chambered
    strike: pose({ lean: -0.3, bob: -4, legA: [1.62, 0.02], legB: [0.3, 1.7], armA: [-1.3, 0.2] }),      // leg straight out, other tucked
    fire(f) { if (f.ground) dust(f.x, f.y, 10, 1.6); sfx.whoosh(true); } };
}
// =====================================================================
//  DOODLE BROTHERS
//  Move A/D, jump W/Space, down S. J = physical attack, K = ranged attack
//  (+ direction = different move, hold = charge). Shift/L = block
//  (+ direction = dodge). Full list is on screen (C hides it).
// =====================================================================

// ONLINE PLAY needs both players' games to run the EXACT same fight, so while the fight simulation runs
// online, Math.random comes from a shared seeded generator (simRng). Drawing, sounds and menus always
// use the real one (realRandom).
const realRandom = Math.random;
let simRng = null;
Math.random = () => simRng ? simRng() : realRandom();

const W = 1280, H = 720;
const PIX = 3;                                  // size of one "pixel" in screen pixels
let LW = Math.ceil(W / PIX), LH = Math.ceil(H / PIX);   // (the low-res canvas grows with the screen - see fit)

const canvas = document.getElementById('game');
const sctx = canvas.getContext('2d');            // full-size screen (HUD + text go here)
const lo = document.createElement('canvas');     // low-res canvas (the game world goes here in pixel mode)
lo.width = LW; lo.height = LH;
const loCtx = lo.getContext('2d', { willReadFrequently: true });
let ctx = loCtx;                                 // whichever canvas the world is being drawn on

// The screen canvas is made as sharp as the window it's shown in: everything is still drawn in 1280x720 game units,
// just scaled up by RS (render scale) - so COMBAT GODS / SKETCHBOOK stay crisp at any size (fullscreen, big
// monitors). Only the PIXEL style is chunky, on purpose (it draws small and blows that up).
let RS = 1;
// ANY SCREEN SHAPE (phones, a Galaxy Z Fold folded or unfolded, ultrawide monitors): the canvas fills the WHOLE window.
// Everything is still laid out in 1280x720 game units - that box sits in the middle (offset OX / OY) of a screen that's
// SW x SH game units big. The fight just shows MORE of the world round the edges (more to the sides on a long phone,
// more above and below on a squarer one); backgrounds are scaled up to cover it all; menus and the HUD stay centred.
let SW = W, SH = H, OX = 0, OY = 0;
const screenT = c => c.setTransform(RS, 0, 0, RS, OX * RS, OY * RS);                 // game units -> the screen
function coverXf(c) {                                                              // a 1280x720 backdrop, scaled to COVER the screen
  const k = Math.max(SW / W, SH / H);
  c.translate(-OX + (SW - W * k) / 2, -OY + (SH - H * k) / 2); c.scale(k, k);
}
function withCover(c, fn) { c.save(); coverXf(c); try { fn(); } finally { c.restore(); } }
function fit() {
  const iw = Math.max(1, innerWidth), ih = Math.max(1, innerHeight);
  const s = Math.min(iw / W, ih / H);                                              // (CSS px per game unit: the 1280x720 box fits)
  SW = iw / s; SH = ih / s; OX = (SW - W) / 2; OY = (SH - H) / 2;
  canvas.style.width = iw + 'px';
  canvas.style.height = ih + 'px';
  canvas.style.marginTop = '0px';
  canvas.style.marginLeft = '0px';
  // (capped at 2x so huge screens stay fast; QUALITY: PERFORMANCE caps it at 1x - far fewer pixels to fill on slower PCs)
  const cap = window.__lowQuality ? 1 : window.__partyFight ? 1.5 : 2;             // (a fight with 3+ players: PARTY.rs)
  RS = Math.max(0.5, Math.min(cap, s * (window.devicePixelRatio || 1)));
  const cw = Math.round(SW * RS), ch = Math.round(SH * RS);
  if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
  LW = Math.ceil(SW / PIX); LH = Math.ceil(SH / PIX);
  if (lo.width !== LW || lo.height !== LH) { lo.width = LW; lo.height = LH; }
}
addEventListener('resize', fit);
if (window.visualViewport) visualViewport.addEventListener('resize', fit);   // (phones: folding / unfolding, the address bar)
fit();

const FONT = '"Press Start 2P", monospace';                          // (the PIXEL art style's font)
// EVERY other bit of text in the game: the same hand-drawn marker as the DOODLE BROTHERS logo
const MARKER_FONT = '"Permanent Marker", "Ink Free", "Segoe Print", "Comic Sans MS", cursive';
const MARKER_SCALE = 1.5;                                            // (sizes were picked for the wide pixel font - the marker needs a bit more)
// OUTLINED MARKER TEXT: any text drawn in the marker font gets a fat black outline under it, like the logo - on the screen
// (menus, HUD) and on the world (signs, popups). Not in the PIXEL or SKETCHBOOK styles (they keep their own look).
// (dark ink - black text in a speech bubble, on a sign - gets NO black outline: it'd just turn into a blob)
function darkInk(st) {
  if (typeof st !== 'string' || st[0] !== '#' || (st.length !== 4 && st.length < 7)) return false;
  const h = st.length === 4 ? st[1] + st[1] + st[2] + st[2] + st[3] + st[3] : st.slice(1, 7), n = parseInt(h, 16), l = 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
  return l < 90;
}
function outlineMarkerText(c) {
  const fill = c.fillText.bind(c);
  c.fillText = function (str, x, y, maxW) {
    if (c.noOutline || pixelMode || sketch || artStyle === 'SKETCHBOOK' || c.font.indexOf('Permanent Marker') < 0 || darkInk(c.fillStyle)) return maxW === undefined ? fill(str, x, y) : fill(str, x, y, maxW);
    const px = parseFloat((c.font.match(/([\d.]+)px/) || [0, 16])[1]);
    c.save(); c.lineJoin = 'round'; c.miterLimit = 2; c.lineWidth = Math.max(2.5, px * 0.2); c.strokeStyle = '#0e0c0c';
    if (maxW === undefined) c.strokeText(str, x, y); else c.strokeText(str, x, y, maxW);
    c.restore();
    return maxW === undefined ? fill(str, x, y) : fill(str, x, y, maxW);
  };
}
outlineMarkerText(sctx); outlineMarkerText(loCtx);
// set c.font = mk(size), shrinking the size until str fits in maxW (labels on tabs / tiles)
function fitFont(c, str, maxW, size, mk) { let s = size; c.font = mk(s); while (s > 7 && c.measureText(str).width > maxW) c.font = mk(--s); return s; }
const hudFont = (s, bold) => pixelMode ? `${s}px ${FONT}` : `${Math.round(s * MARKER_SCALE)}px ${MARKER_FONT}`;

// ---------------- Palette: dusty "Combat Gods" wasteland ----------------
const PALETTE = [
  '0e0c0c','1a1716','26211f','332c29','433a35','56493f','6b5a4c','806b5a','978069','b39a7f','cdb79a', // earth
  '2a2a30','3b3b44','52525c','6e6e78','8f8f98','b4b4bb',                                             // stone/smoke
  '3d0c0c','5e1414','7e1c1c','a8261e','d63a2a',                                                       // crimson/blood
  '8a4f0e','c27a12','f0a818','ffd23f','fff3a8',                                                       // gold/lightning
  '1f6fb5','45b6e8','a8ecff','ffffff','000000'];                                                      // fx
const PR = PALETTE.map(h => parseInt(h.slice(0, 2), 16));
const PG = PALETTE.map(h => parseInt(h.slice(2, 4), 16));
const PB = PALETTE.map(h => parseInt(h.slice(4, 6), 16));
// Lookup table: any color (5 bits per channel) -> nearest palette color
const LUT = new Uint8Array(32768);
for (let k = 0; k < 32768; k++) {
  const r = ((k >> 10) & 31) * 8 + 4, g = ((k >> 5) & 31) * 8 + 4, b = (k & 31) * 8 + 4;
  let best = 0, bd = Infinity;
  for (let i = 0; i < PALETTE.length; i++) {
    const dr = r - PR[i], dg = g - PG[i], db = b - PB[i];
    const d = 2 * dr * dr + 4 * dg * dg + 3 * db * db;
    if (d < bd) { bd = d; best = i; }
  }
  LUT[k] = best;
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16 - 0.5);
const DITHER = 22;
// Art styles - P cycles through them: smooth Combat Gods animation, notebook sketch. (The old chunky PIXEL style has
// been CUT - it's no longer offered, and anyone who had it saved is moved over to Combat Gods.)
const ART_STYLES = ['COMBAT GODS'];   // (SKETCHBOOK - the notebook look - was cut; its drawing code is still in the menus but nothing can switch to it)
let artStyle = 'COMBAT GODS';   // smooth by default (like the Combat Gods animations) - P switches to pixel / sketchbook
let pixelMode = false;   // artStyle === 'PIXEL'
let sketch = false;      // artStyle === 'SKETCHBOOK'
// SETTINGS (OPTIONS on the home screen) - saved, so they stick between sessions:
//   master / music / sfx = volumes 0..1 (music and sound effects each go through the master), art = art style
const settings = (() => {
  const d = { master: 0.8, music: 0.7, sfx: 0.9, art: 'COMBAT GODS', quality: 'HIGH', padType: 'AUTO' };
  try { const s = JSON.parse(localStorage.getItem('stickman-brawl-settings') || 'null'); if (s) return { ...d, ...s }; } catch (e) {}
  return d;
})();
function saveSettings() { try { localStorage.setItem('stickman-brawl-settings', JSON.stringify(settings)); } catch (e) {} }
function setArtStyle(s) { artStyle = s; pixelMode = s === 'PIXEL'; sketch = s === 'SKETCHBOOK'; if (settings.art !== s) { settings.art = s; saveSettings(); } }
setArtStyle(ART_STYLES.includes(settings.art) ? settings.art : 'COMBAT GODS');   // the art style you picked last time (PIXEL and SKETCHBOOK were cut: a saved one moves to the default)
// QUALITY (OPTIONS): HIGH = full sharpness and every effect; PERFORMANCE = for slower PCs (see fit(), drawGhosts, drawParticles)
const QUALITIES = ['HIGH', 'PERFORMANCE'];
const lowQuality = () => settings.quality === 'PERFORMANCE';
function setQuality(q) { settings.quality = q; saveSettings(); window.__lowQuality = lowQuality(); fit(); }
window.__lowQuality = lowQuality(); fit();

// ---------------- Input ----------------
const keys = {}, pressed = {};
addEventListener('keydown', e => {
  if (!keys[e.code]) pressed[e.code] = true;
  keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
});
addEventListener('keyup', e => { keys[e.code] = false; });
const held = (...codes) => codes.some(c => keys[c]);
const tapped = (...codes) => codes.some(c => pressed[c]);

// ---------------- Remappable controls: keyboard + Xbox controllers ----------------
// Every fighting action has a list of keys and a list of controller buttons. You can change them on the
// CONTROLS screen; they're saved in this browser so they stick between sessions.
const ACTIONS = ['left', 'right', 'up', 'down', 'jump', 'attack', 'special', 'shield', 'run', 'grab', 'ult', 'tauntUp', 'tauntSide', 'tauntDown'];
const ACTION_LABEL = { left: 'MOVE LEFT', right: 'MOVE RIGHT', up: 'UP', down: 'DOWN', jump: 'JUMP', attack: 'PHYSICAL ATTACK',
  special: 'RANGED ATTACK', shield: 'BLOCK / DODGE', run: 'RUN (HOLD)', grab: 'GRAB', ult: 'TRANSFORM / ULT',
  tauntUp: 'TAUNT 1', tauntSide: 'TAUNT 2', tauntDown: 'TAUNT 3' };
const DPAD = [12, 13, 14, 15];   // the controller's D-pad buttons: kept for the TAUNTS only (the left stick moves)
const DEFAULT_BINDINGS = {
  keys: { left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'],
          jump: ['KeyW', 'ArrowUp', 'Space'], attack: ['KeyJ'], special: ['KeyK'], shield: ['ShiftLeft', 'ShiftRight', 'KeyL'], run: ['KeyR'],
          grab: ['KeyU'], ult: ['KeyI'], tauntUp: ['KeyY'], tauntSide: ['KeyX'], tauntDown: ['KeyZ'] },
  // Xbox button numbers (standard gamepad layout). The LEFT STICK moves; the D-PAD is only for TAUNTS.
  //   A = physical, B = ranged, X/Y = jump, RT/LT = block/dodge, RB = grab, LB = transform/ultimate
  pad:  { left: [], right: [], up: [], down: [], jump: [2, 3], attack: [0], special: [1], shield: [6], run: [7],   // (RT / R2 = RUN, held)
          grab: [5], ult: [4], tauntUp: [12], tauntSide: [14, 15], tauntDown: [13] },
  // GAMECUBE controller (Smash layout): A = physical, B = ranged, X/Y = jump, L/R = block/dodge, Z = grab,
  // C-stick = smash moves, START = pause. It has no spare shoulder button, so TRANSFORM / ULT is D-PAD UP and the
  // taunts are D-pad left / right / down.
  gcPad: { left: [], right: [], up: [], down: [], jump: [2, 3], attack: [0], special: [1], shield: [6, 7], run: [],
           grab: [5], ult: [12], tauntUp: [14], tauntSide: [15], tauntDown: [13] },
  tapJump: true,            // flicking the stick up also jumps (Smash's default)
  moveStick: 'left',        // which stick MOVES you ('left' | 'right') - the other one is the C-stick
  v: 2,
  cStick: 'attack',         // RIGHT STICK ("C-stick"): a flick does that direction's move. 'attack' | 'special' | 'off'
};
// C-STICK (right stick) feel: flick = past `flick`, back to center = under `reset`. C-stick moves start up
// faster (startup x `speed`), stay buffered a little longer, and can CANCEL the end of an attack that hit.
const C_STICK = { flick: 0.5, reset: 0.22, speed: 0.75, buffer: 0.2 };
const PAD_BTN_NAMES =['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'VIEW', 'MENU', 'L-STICK', 'R-STICK', 'D-UP', 'D-DOWN', 'D-LEFT', 'D-RIGHT', 'XBOX'];
// ---------------- CONTROL PRESETS ----------------
// Named control presets ("COLBY", "LANCE PAD"...), each a full set of key + controller bindings. Every player
// slot (P1-P4, on the couch or online) picks its own preset, so everyone plays with their own layout.
// "DEFAULT" always exists (it's also what the menus use). Saved on this computer.
const fillBindings = s => {
  const d = JSON.parse(JSON.stringify(DEFAULT_BINDINGS));
  if (!s || !s.keys || !s.pad) return d;
  const out = { keys: { ...d.keys, ...s.keys }, pad: { ...d.pad, ...s.pad }, gcPad: { ...d.gcPad, ...(s.gcPad || {}) }, tapJump: s.tapJump ?? d.tapJump, cStick: s.cStick ?? d.cStick };
  // (very old saved controls had the D-pad on the movement rows by default: cleaned off once. Now YOU can put it there.)
  if (!s.v) for (const a of ['left', 'right', 'up', 'down']) { out.pad[a] = (out.pad[a] || []).filter(n => !DPAD.includes(n)); out.gcPad[a] = (out.gcPad[a] || []).filter(n => !DPAD.includes(n)); }
  if ((s.v || 0) < 3 && !(s.pad && s.pad.run)) { out.pad.shield = (out.pad.shield || []).filter(n => n !== 7); out.pad.run = [7]; }   // (RT / R2 is RUN now)
  out.v = 3;
  out.moveStick = s.moveStick === 'right' ? 'right' : 'left';
  delete out.keys.taunt;
  return out;
};
let profiles = loadProfiles();
function loadProfiles() {
  let p = null;
  try { p = JSON.parse(localStorage.getItem('stickman-brawl-profiles') || 'null'); } catch (e) {}
  if (!p || typeof p !== 'object') {
    let old = null;                                       // (your old single set of controls becomes DEFAULT)
    try { old = JSON.parse(localStorage.getItem('stickman-brawl-bindings') || 'null'); } catch (e) {}
    p = { DEFAULT: old };
  }
  const out = {};
  for (const [name, b] of Object.entries(p)) out[name] = fillBindings(b);
  if (!out.DEFAULT) out.DEFAULT = fillBindings(null);
  return out;
}
const profileNames = () => ['DEFAULT', ...Object.keys(profiles).filter(n => n !== 'DEFAULT').sort()];
const profileOf = name => profiles[name] || profiles.DEFAULT;
let bindings = profiles.DEFAULT;                          // (menus + on-screen hints use DEFAULT)
function saveBindings() {
  try { localStorage.setItem('stickman-brawl-profiles', JSON.stringify(profiles)); } catch (e) {}
  bindings = profiles.DEFAULT;
}
function keyName(code) {
  const special = { Space: 'SPACE', ShiftLeft: 'L-SHIFT', ShiftRight: 'R-SHIFT', ControlLeft: 'L-CTRL', ControlRight: 'R-CTRL',
    AltLeft: 'L-ALT', AltRight: 'R-ALT', ArrowUp: 'UP ARROW', ArrowDown: 'DOWN ARROW', ArrowLeft: 'LEFT ARROW', ArrowRight: 'RIGHT ARROW',
    Enter: 'ENTER', Tab: 'TAB', Backspace: 'BACKSPACE', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/',
    BracketLeft: '[', BracketRight: ']', Backslash: '\\', Minus: '-', Equal: '=', Backquote: '`', CapsLock: 'CAPS' };
  if (special[code]) return special[code];
  return code.replace(/^Key/, '').replace(/^Digit/, '').replace(/^Numpad/, 'NUM ').toUpperCase();
}
// GAMECUBE controllers: the same slots, with GameCube names (A B X Y, Z on the right shoulder, L / R triggers, START)
const GC_BTN_NAMES = ['A', 'B', 'X', 'Y', '-', 'Z', 'L', 'R', '-', 'START', '-', '-', 'D-UP', 'D-DOWN', 'D-LEFT', 'D-RIGHT', 'HOME'];
const padBtnName = (n, gc) => (gc ? GC_BTN_NAMES[n] : PAD_BTN_NAMES[n]) || 'BTN ' + n;

// ---------------- GAMECUBE CONTROLLER SUPPORT ----------------
// A GameCube controller can reach the game a few ways: through Steam / Dolphin-style drivers it already looks like an
// Xbox pad; through a MAYFLASH adapter in PC mode its buttons come in a different order (and the D-pad on a "hat");
// other adapters can be different again. So every GameCube controller is translated into the one standard layout
// (A=0 B=1 X=2 Y=3 Z=5 L=6 R=7 START=9 D-pad=12-15, left stick + C-stick on axes 0-3), and everything else in the game
// (menus, bindings, the C-stick) just works on that. GAMECUBE SETUP on the CONTROLS screen teaches it any other adapter.
// CONTROLLER TYPE (OPTIONS): AUTO = spot GameCube controllers by name; GAMECUBE = treat every controller as one.
const PAD_TYPES = ['AUTO', 'XBOX', 'GAMECUBE'];
const GC_ID = /gamecube|game cube|wup-028|0079.{0,24}184[3-6]|057e.{0,24}0337|057e.{0,24}2073/i;
const GC_STD = { A: 0, B: 1, X: 2, Y: 3, Z: 5, L: 6, R: 7, START: 9, DU: 12, DD: 13, DL: 14, DR: 15 };   // where each lands
const GC_LAYOUTS = {
  standard: { btn: { ...GC_STD }, lx: 0, ly: 1, cx: [2, 1], cy: [3, 1] },
  mayflash: { btn: { X: 0, A: 1, B: 2, Y: 3, L: 4, R: 5, Z: 7, START: 9, DU: 12, DR: 13, DD: 14, DL: 15 }, lx: 0, ly: 1, cx: [5, 1], cy: [2, 1], hat: 9 },
};
let gcMaps = (() => { try { return JSON.parse(localStorage.getItem('stickman-brawl-gcmaps') || '{}') || {}; } catch (e) { return {}; } })();   // GAMECUBE SETUP results, per adapter
function saveGcMaps() { try { localStorage.setItem('stickman-brawl-gcmaps', JSON.stringify(gcMaps)); } catch (e) {} }
// ANDROID APP: the app reads controllers straight from Android (window.AndroidBridge.pads(), JSON) - so any Bluetooth
// controller works whatever the phone's WebView supports. Already in the standard layout (A=0 B=1 X=2 Y=3 L=4 R=5
// ZL=6 ZR=7 -=8 +=9 sticks 10/11 D-pad 12-15 home 16; axes = left stick x/y, right stick x/y).
const IS_ANDROID = !!(window.AndroidBridge && window.AndroidBridge.pads);
let nativePadCache = { at: -1, list: [] };
function nativePads() {
  const now = performance.now();
  if (now - nativePadCache.at < 4) return nativePadCache.list;
  let raw = [];
  try { raw = JSON.parse(window.AndroidBridge.pads() || '[]'); } catch (e) {}
  const list = [];
  for (const d of raw) list[d.index] = { connected: true, id: d.id || 'Controller', index: d.index, mapping: 'standard',
    buttons: (d.buttons || []).map(v => ({ pressed: v > 0.5, value: v })), axes: d.axes || [0, 0, 0, 0] };
  nativePadCache = { at: now, list };
  return list;
}
// JOY-CONS: a pair of Joy-Cons shows up as TWO controllers - "Joy-Con (L)" and "Joy-Con (R)". They're put back together
// as ONE controller: the left one's stick (movement) + D-pad + L / ZL / minus, the right one's stick (as the right stick /
// C-stick) + A B X Y + R / ZR / plus. (A single Joy-Con on its own stays a controller of its own.)
// (names vary: "Joy-Con (L)" on PCs, "Nintendo Switch Left Joy-Con" from Android's driver, "Joy-Con L"...)
const jcSide = id => !/joy-?con/i.test(id || '') ? null
  : /\bleft\b|\(l\)|joy-?con\s*l\b/i.test(id) ? 'L' : /\bright\b|\(r\)|joy-?con\s*r\b/i.test(id) ? 'R' : null;
const JOYCON_L = { test: id => jcSide(id) === 'L' }, JOYCON_R = { test: id => jcSide(id) === 'R' };
const mag2 = (g, a, b) => Math.hypot(g.axes[a] || 0, g.axes[b] || 0);
function mergeJoyCons(list) {
  const li = list.findIndex(g => g && g.connected && JOYCON_L.test(g.id) && !JOYCON_R.test(g.id));
  const ri = list.findIndex(g => g && g.connected && JOYCON_R.test(g.id) && !JOYCON_L.test(g.id));
  if (li < 0 || ri < 0) return list;
  const L = list[li], R = list[ri], n = Math.max(L.buttons.length, R.buttons.length, 17);
  const buttons = Array.from({ length: n }, (_, k) => (btnDown(L.buttons[k]) || btnDown(R.buttons[k])) ? ON : OFF);
  const ls = mag2(L, 2, 3) > mag2(L, 0, 1) + 0.05 ? [L.axes[2] || 0, L.axes[3] || 0] : [L.axes[0] || 0, L.axes[1] || 0];   // (whichever pair its stick reports on)
  const rs = mag2(R, 2, 3) > mag2(R, 0, 1) + 0.05 ? [R.axes[2] || 0, R.axes[3] || 0] : [R.axes[0] || 0, R.axes[1] || 0];
  const out = list.slice(), at = Math.min(li, ri);
  out[at] = { connected: true, id: 'Joy-Con (L+R)', index: at, mapping: 'standard', joycon: true, buttons, axes: [ls[0], ls[1], rs[0], rs[1]] };
  out[Math.max(li, ri)] = null;
  return out;
}
// STEAM CONTROLLERS (PC app): the browser can't see Valve's controllers, so the app reads them with SDL (pads/sdlpads.c)
// and passes them on - already in the standard layout (+ the back buttons as 17-20, "..." as 21). They're added as
// controllers 9+ (after the browser's own). While one is in use, Steam's mouse + keyboard copy of it is ignored (below).
const SDL_PAD_BASE = 8;
let sdlCache = { src: '[]', list: [] };
function sdlPads() {
  let src = '[]', seq = null;
  try { src = (window.appInfo && window.appInfo.sdlPads && window.appInfo.sdlPads()) || '[]'; seq = window.appInfo.sdlPadsSeq ? window.appInfo.sdlPadsSeq() : null; } catch (e) {}
  if (seq !== null && seq !== steamSeq) { if (steamSeq !== -1 && src !== '[]') steamLastActive = performance.now(); steamSeq = seq; }   // (it changed - in use)
  if (src === sdlCache.src) return sdlCache.list;
  if (seq === null && src !== '[]' && sdlCache.src !== '[]') steamLastActive = performance.now();
  let raw = [];
  try { raw = JSON.parse(src); } catch (e) {}
  const list = (Array.isArray(raw) ? raw : []).map(d => ({ connected: true, id: d.id || 'Steam Controller', index: SDL_PAD_BASE + (d.i | 0),
    mapping: 'standard', steam: true, touch: !!d.t, buttons: (d.b || []).map(v => ({ pressed: v > 0.5, value: v })), axes: d.a || [0, 0, 0, 0] }));
  steamPadActivity(sdlCache.list, list);
  sdlCache = { src, list };
  return list;
}
const VALVE_PAD = /28de|valve|steam controller|steam deck|triton/i;
// a browser controller that presses the SAME buttons at the SAME moments as a Steam Controller is the same controller seen
// twice (e.g. through a generic driver): from its first identical press it's hidden, and if it had joined as a
// player, that player is handed over to the Steam Controller (or dropped if the Steam Controller already has one)
const steamTwins = new Set(), twinWatch = new Map();
function findSteamTwins(list, sp) {
  const now = performance.now();
  const edges = g => { const p = twinWatch.get('prev:' + g.id + '#' + g.index) || []; const cur = g.buttons.slice(0, 16).map(b => !!b && (b.pressed || b.value > 0.5));
    twinWatch.set('prev:' + g.id + '#' + g.index, cur); return cur.map((v, i) => v && !p[i] ? i : -1).filter(i => i >= 0); };
  const steamEdges = []; for (const g of sp) for (const b of edges(g)) steamEdges.push({ b, t: now, pad: g });
  const recent = (twinWatch.get('steam') || []).filter(e => now - e.t < 150).concat(steamEdges); twinWatch.set('steam', recent);
  list.forEach((g, k) => {
    if (!g || g.steam || !g.connected) return;
    const key = g.id + '#' + k, W = twinWatch.get(key) || { hit: 0, miss: 0, pend: [] };
    for (const b of edges(g)) W.pend.push({ b, t: now });
    W.pend = W.pend.filter(e => {
      const m = recent.find(r => r.b === e.b && Math.abs(r.t - e.t) < 120);
      if (m) { W.hit++; W.pad = m.pad; return false; }
      if (now - e.t > 150) { W.miss++; return false; }
      return true;
    });
    twinWatch.set(key, W);
    if (W.hit >= 1 && W.miss === 0 && !steamTwins.has(key)) {
      steamTwins.add(key);
      const twinDev = 'pad' + k, steamDev = 'pad' + W.pad.index;
      for (const q of players) if (!q.cpu && q.dev === twinDev) {
        if (players.some(o => o !== q && !o.cpu && o.dev === steamDev)) { q.dev = null; q.cpu = true; if (q !== players[0] && q !== players[1]) q.off = true; }
        else q.dev = steamDev;
      }
    }
  });
}
// what to call controller k on screen: Steam Controllers are numbered on their own ("STEAM CONTROLLER 1")
const isSteamPad = k => k >= SDL_PAD_BASE && !IS_ANDROID && sdlPads().some(g => g.index === k);
const padLabel = (k, word = 'CONTROLLER') => isSteamPad(k) ? 'STEAM ' + word + ' ' + (k - SDL_PAD_BASE + 1) : word + ' ' + (k + 1);
const rawPads = () => {
  let list = [];
  if (IS_ANDROID) list = nativePads();
  else {
    try { list = navigator.getGamepads ? [...navigator.getGamepads()] : []; } catch (e) { list = []; }
    const sp = sdlPads();
    if (sp.length) {
      // ONE CONTROLLER = ONE PLAYER: Valve controllers come from the helper only - if the browser ALSO sees one (its own
      // copy, by Valve's vendor id / name, or one that's been caught mirroring the Steam Controller press for press), it's hidden
      list = Array.from({ length: Math.max(list.length, SDL_PAD_BASE) }, (_, k) => {
        const g = list[k];
        return g && g.connected && (VALVE_PAD.test(g.id) || steamTwins.has(g.id + '#' + k)) ? null : (g || null);
      });
      for (const g of sp) list[g.index] = g;
      findSteamTwins(list, sp);
    }
  }
  const merged = mergeJoyCons(list);
  padCursorCheck(merged);
  return merged;
};
// THE MOUSE POINTER hides itself while a controller is being played with (a Steam Controller's stick / trackpad also
// drags Windows' pointer about - the game ignores it, but you'd still SEE it wandering over the screen). It comes back
// the moment the real mouse is moved.
let cursorHidden = false, cursorAt = null;
function setCursorHidden(h) {
  if (h === cursorHidden || IS_ANDROID) return;
  cursorHidden = h;
  document.documentElement.style.cursor = h ? 'none' : '';
  if (typeof canvas !== 'undefined') canvas.style.cursor = h ? 'none' : '';
}
function padCursorCheck(list) {
  if (cursorHidden) return;
  for (const g of list) if (g && g.connected && (g.touch || g.buttons.some(b => b && (b.pressed || b.value > 0.5)) ||
                                                  g.axes.slice(0, 4).some(v => Math.abs(v) > 0.35))) { setCursorHidden(true); return; }
}
addEventListener('mousemove', e => {                         // (only REAL mouse moves get here - Steam's copy is dropped above)
  const p = { x: e.clientX, y: e.clientY };
  if (cursorHidden && cursorAt && Math.hypot(p.x - cursorAt.x, p.y - cursorAt.y) > 6) setCursorHidden(false);
  cursorAt = p;
});
addEventListener('mousedown', () => setCursorHidden(false));
// STEAM'S MOUSE + KEYBOARD COPY: with Steam running, a Steam Controller ALSO sends Steam's desktop controls as a fake
// keyboard + mouse (A = Enter, trackpad = mouse, triggers = clicks...). Left alone, every press would happen twice and the
// "keyboard" would join as a second player. So while a Steam Controller is connected, every key / mouse event is held
// back for a moment (STEAM_GATE.hold) and DROPPED if the Steam Controller was in use around it (a button, stick or trigger
// moved or held, or a finger on a trackpad). The real keyboard and mouse stay a separate player: anything typed while
// the controller sits still goes through as normal. (Steam's fake keys can arrive a little BEFORE the controller's own
// report does - hence the short hold rather than just checking at that instant.)
const STEAM_GATE = { hold: 70, before: 160 };
let steamSeq = -1, steamLastActive = -1e9;
function steamPadActivity(before, after) {
  if (after.length !== before.length) steamLastActive = performance.now();
}
function steamCheck() {                                     // is a Steam Controller connected? (+ notes when it was last in use)
  if (IS_ANDROID) return false;
  const list = sdlPads();
  if (!list.length) return false;
  const now = performance.now();
  if (list.some(g => g.touch || g.buttons.some(b => b.value > 0.15) || g.axes.some(v => Math.abs(v) > 0.2))) steamLastActive = now;
  return true;
}
const steamQueue = [], steamReplayed = new WeakSet(), steamLetThrough = new Set();
let steamPumping = false;
function steamReplay(e) {
  const mods = { ctrlKey: e.ctrlKey, shiftKey: e.shiftKey, altKey: e.altKey, metaKey: e.metaKey, bubbles: true, cancelable: true };
  let r;
  if (e.type.startsWith('key')) r = new KeyboardEvent(e.type, { ...mods, key: e.key, code: e.code, location: e.location, repeat: e.repeat });
  else if (e.type === 'wheel') r = new WheelEvent('wheel', { ...mods, deltaX: e.deltaX, deltaY: e.deltaY, deltaMode: e.deltaMode, clientX: e.clientX, clientY: e.clientY });
  else r = new MouseEvent(e.type, { ...mods, clientX: e.clientX, clientY: e.clientY, screenX: e.screenX, screenY: e.screenY, button: e.button, buttons: e.buttons });
  steamReplayed.add(r);
  const t = e.target && e.target.isConnected ? e.target : (e.type.startsWith('key') ? document.body : canvas);
  t.dispatchEvent(r);
}
function steamPump() {
  steamCheck();
  const now = performance.now();
  while (steamQueue.length && now - steamQueue[0].t >= STEAM_GATE.hold) {
    const { e, t } = steamQueue.shift();
    const id = (e.type.startsWith('key') ? 'k' : 'm') + (e.code || e.button || 0);
    const busy = steamLastActive >= t - STEAM_GATE.before;
    if (e.type === 'keydown' || e.type === 'mousedown') {
      if (busy) continue;                                   // Steam's copy of a controller press: gone
      steamLetThrough.add(id); steamReplay(e);
    } else if (e.type === 'keyup' || e.type === 'mouseup') {
      if (steamLetThrough.delete(id) || !busy) steamReplay(e);   // (a let-go always follows its press - nothing gets stuck)
    } else if (!busy) steamReplay(e);                       // mouse moves / the wheel
  }
  steamPumping = steamQueue.length > 0;
  if (steamPumping) setTimeout(steamPump, 8);
}
for (const type of ['keydown', 'keyup', 'mousedown', 'mouseup', 'mousemove', 'wheel']) addEventListener(type, e => {
  if (steamReplayed.has(e)) return;                         // (one we let through)
  const tg = e.target;
  if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA')) return;   // (typing a name: never held back)
  if (!steamQueue.length && !steamCheck()) return;          // no Steam Controller: nothing changes
  e.stopImmediatePropagation();
  if (type === 'keydown') e.preventDefault();
  steamQueue.push({ e, t: performance.now() });
  if (!steamPumping) { steamPumping = true; setTimeout(steamPump, 8); }
}, { capture: true, passive: false });
const btnDown = b => !!b && (b.pressed || b.value > 0.5);
const isGamecube = gp => !!gp && (gcMaps[gp.id] !== undefined || settings.padType === 'GAMECUBE' || (settings.padType !== 'XBOX' && GC_ID.test(gp.id)));
function gcLayout(gp) {
  if (gcMaps[gp.id]) return gcMaps[gp.id];
  return gp.mapping !== 'standard' && /mayflash|0079/i.test(gp.id) ? GC_LAYOUTS.mayflash : GC_LAYOUTS.standard;
}
// a D-pad "hat" (one axis: -1 = up, then round clockwise in 8 steps of 2/7; anything over 1 = not pressed)
const hatIdx = v => (v >= -1.05 && v <= 1.05) ? ((Math.round((v + 1) * 3.5) % 8) + 8) % 8 : -1;
const HAT_DIRS = { DU: [7, 0, 1], DR: [1, 2, 3], DD: [3, 4, 5], DL: [5, 6, 7] };
// one input from a layout: a button number, { a: axis, s: +-1, r: rest } (an axis pushed one way), or { h: axis, i: hat step }
function gcInput(gp, v) {
  if (typeof v === 'number') return btnDown(gp.buttons[v]);
  if (!v) return false;
  if (v.h !== undefined) { const k = hatIdx(gp.axes[v.h]); return k >= 0 && (k === v.i || (k + 1) % 8 === v.i || (k + 7) % 8 === v.i); }
  if (v.a !== undefined) return ((gp.axes[v.a] || 0) - (v.r || 0)) * v.s > 0.5;
  return false;
}
const ON = { pressed: true, value: 1 }, OFF = { pressed: false, value: 0 };
function gcNormalize(gp) {
  const L = gcLayout(gp), buttons = Array.from({ length: 17 }, () => OFF);
  for (const k in GC_STD) {
    let on = gcInput(gp, L.btn[k]);
    if (!on && L.hat !== undefined && HAT_DIRS[k]) on = HAT_DIRS[k].includes(hatIdx(gp.axes[L.hat]));
    buttons[GC_STD[k]] = on ? ON : OFF;
  }
  const ax = n => gp.axes[n] || 0;
  return { connected: true, id: gp.id, index: gp.index, mapping: 'standard', gc: true, buttons,
           axes: [ax(L.lx), ax(L.ly), ax(L.cx[0]) * L.cx[1], ax(L.cy[0]) * L.cy[1]] };
}
// Every controller, GameCube ones already translated to the standard layout (index i = controller i)
// Read once per screen frame and shared by everything in it: every player used to re-read (and re-translate) EVERY controller on
// every game step - 720 full reads a second with 4 players. (It's never more than 4ms old, wherever it's asked from.)
let padsNow = null, padsAt = -1;
function padsFresh() { padsNow = null; }
function getPads() {
  const t = performance.now();
  if (!padsNow || t - padsAt > 4) { padsNow = rawPads().map(gp => (gp && gp.connected && isGamecube(gp)) ? gcNormalize(gp) : gp); padsAt = t; }
  return padsNow;
}
const padIsGC = i => { const gp = getPads()[i]; return !!(gp && gp.gc); };
// Read one controller: which ACTIONS are held right now (null if that controller isn't plugged in)
function padRaw(i, binds = bindings) {
  const gp = getPads()[i];
  if (!gp || !gp.connected) return null;
  const B = gp.buttons.map(btnDown);
  const RS = rightStick(i, gp), swap = binds.moveStick === 'right';   // MOVE STICK = right: the sticks swap jobs
  const ax = swap ? RS.rx : (gp.axes[0] || 0), ay = swap ? RS.ry : (gp.axes[1] || 0);
  const P = gp.gc ? binds.gcPad : binds.pad, any = a => (P[a] || []).some(n => B[n]);   // (GameCube controllers have their own button set)
  const stickX = Math.abs(ax) >= PAD_STICK.walk ? Math.sign(ax) : 0;   // the left stick, left / right (a light tilt counts)
  return {
    left: any('left') || stickX < 0, right: any('right') || stickX > 0,
    // ANALOG: tilted a little = WALK; pushed all the way = RUN (buttons on the move rows always walk at full speed)
    walk: !!stickX && Math.abs(ax) < PAD_STICK.run && !any('left') && !any('right'),
    full: !!stickX && Math.abs(ax) >= PAD_STICK.run,
    up: any('up') || ay < -0.55, down: any('down') || ay > 0.55,
    jump: any('jump'), attack: any('attack'), special: any('special'), shield: any('shield'), run: any('run'), grab: any('grab'), ult: any('ult'),
    tauntUp: any('tauntUp'), tauntSide: any('tauntSide'), tauntDown: any('tauntDown'),
    // IN A FIGHT the left stick moves and the D-PAD TAUNTS (menus still use both for moving the cursor)
    sl: ax < -0.5, sr: ax > 0.5, su: ay < -0.55, sd: ay > 0.55,
    du: !!B[12], dd: !!B[13], dl: !!B[14], dr: !!B[15],
    buttons: B, ax, ay, ...(swap ? { rx: gp.axes[0] || 0, ry: gp.axes[1] || 0 } : RS),
  };
}
// The RIGHT STICK (C-stick). Xbox-style ("standard") controllers put it on axes 2 / 3. Some other controllers put its
// up/down on axis 4 or 5 instead (left/right still on 2) - so for those, use whichever of those axes has moved the most
// from where it rested when the controller was first seen (a trigger resting at -1 doesn't count as a push).
// LEFT STICK: past `walk` = moving (walking); past `run` = pushed all the way = RUNNING
const PAD_STICK = { walk: 0.28, run: 0.86 };
// STEAM CONTROLLER: with Steam running, a game Steam didn't launch gets the controller as a MOUSE + KEYBOARD (Steam's
// desktop mode) - the game never sees a controller. Added to Steam as a Non-Steam Game and launched from there, Steam
// turns it into a normal Xbox-style controller. (Shown wherever "no controller" is - not on Android.)
const STEAM_PAD_HINT = 'STEAM CONTROLLER? IN STEAM: ADD A GAME > ADD A NON-STEAM GAME > DOODLE BROTHERS, THEN LAUNCH IT FROM STEAM';
const WALK_SPEED = 0.42;                                  // walking = this much of his normal ground speed
const WALK_GROUND = 0.72;   // just HOLDING a direction = a WALK, this much of his ground speed (RUN with the run button / a double-tap: RUN_MULT)
const padRest = [];
function rightStick(i, gp) {
  const A = gp.axes, rx = A[2] || 0;
  if (gp.mapping === 'standard' || A.length <= 4) return { rx, ry: A[3] || 0 };
  const rest = padRest[i] || (padRest[i] = A.map(v => (Math.abs(v) > 0.9 ? v : 0)));   // (sticks rest at 0, triggers at +-1)
  let ry = 0, best = 0;
  for (const k of [3, 4, 5]) {
    if (k >= A.length) continue;
    const d = (A[k] || 0) - (rest[k] || 0);
    if (Math.abs(d) > best && Math.abs(rest[k] || 0) < 0.9) { best = Math.abs(d); ry = d; }
  }
  return { rx, ry };
}
const JUMP_KEYS  = ['KeyW', 'ArrowUp', 'Space'];
const BLOCK_KEYS = ['ShiftLeft', 'ShiftRight', 'KeyL'];
const ATK_KEYS   = ['KeyJ'];   // physical attack
const SPC_KEYS   = ['KeyK'];   // ranged attack
const GRAB_KEYS  = ['KeyU'];   // grab
const ULT_KEYS   = ['KeyI'];   // ultimate (when the meter is full)
const DIR_KEYS   = ['KeyA', 'KeyD', 'KeyS', 'KeyW', 'ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp'];

// ---------------- Tuning (tweak these to change the "feel") ----------------
const GRAVITY   = 3400;
const APEX_BAND = 140, APEX_GRAVITY = 0.6;   // gentler gravity near the top of a jump (consistent aerial timing)
const JUMP_SCALE = 0.95;                    // keeps jump heights the same as before the softer gravity
const SPIKE_HANG = 140;                      // max fall speed while a down-air spike is out (spike off-stage safely)
// Body proportions (all characters): long legs, short torso
const LEG_UP = 25, LEG_LOW = 24;             // thigh and shin length
const TORSO = 22, NECK = 13;                 // hip-to-shoulder, shoulder-to-head
const LEG_SCALE = (LEG_UP + LEG_LOW) / 39;   // poses were designed for 39-long legs; crouches scale with this

const RUN_SPEED = 640;
const AIR_SPEED = 540;
const DASH_START = 0.85;
const RUN_MULT = 1.4;       // RUNNING (double-tap a direction): this much faster than walking/dashing
const GROUND_ACCEL = 7500;
const AIR_ACCEL    = 3600;
const FRICTION     = 5500;
const AIR_DRAG     = 900;
const JUMP_VEL     = 1180;
const DOUBLE_JUMP_VEL = 1080;
const AIR_JUMPS = 2;        // jumps you get in the air (2 = a triple jump: ground jump + 2 more)
const JUMP_SQUAT   = 0.05;  // tiny crouch before a jump (lets you do up-attacks with W + J)
const SHORT_HOP    = 0.55;  // attack + jump together = a short hop this fraction of a full jump, straight into the air attack
const SIMUL_PRESS  = 0.04;  // "at the same time" = the two presses land within this many seconds of each other
const MAX_FALL  = 1200;
const FLIP_TIME = 0.26;
const BUFFER    = 0.1;

// Dodges
const SPOT_DODGE = { dur: 0.21, iStart: 0.02, iEnd: 0.17 };
const ROLL       = { dur: 0.25, iStart: 0.035, iEnd: 0.19, speed: 1040 };
const AIR_DODGE  = { dur: 0.25, iStart: 0.02, iEnd: 0.18, speed: 2160, decay: 10, floatTime: 0.26 };   // (floatTime: no gravity for the WHOLE vanish (was 0.14) - easier to hold a spot in the air)
const DODGE_COOLDOWN = 0.05;
const AIR_DODGES = 2;      // (old limit, no longer used - air dodges now spend the blue dodge dots)
// Air dodge ("Z vanish") allowed while you have a blue dodge dot left: up to AIR_DODGE_MAX (5) in a row
const AIR_DODGE_MAX = 5;
// (per character: look.airDodges / look.groundDodges override them - Colbalias spends dots on his clones, so he gets more)
const Z_BONUS = 1;                                  // (+1 Z vanish for everyone, in the air and on the ground)
const HEAVY_Z = ['COLTEN', 'HUNTER', 'AIDEN'];   // (the heavyweights: one fewer Z vanish - they feel heavy)
const airDodgeMax = f => -(f && !f.minion && HEAVY_Z.includes(f.char) && !(f.look && f.look.rage) ? 1 : 0) + ((f && f.look && f.look.airDodges) || AIR_DODGE_MAX) + (f && f.look && f.look.rage ? 0 : Z_BONUS) + (f && f.ui && f.transformed ? 1 : 0)   // (Ultra Instinct: +1) (HUNTER has his own count: base 3, Super Saiyan 4, Legendary 5, Legendary 3 6 - so the heavyweights' -1 above skips him)
                         + (f && f.look && f.look.rage ? Math.min(f.hForm || 0, 3) : 0)   // (HUNTER: +1 per rage form, 6 at most)
                         + (f && f.swapBonus || 0);   // (SWAPPED by Colbalias's Demon's Gaze: +3 till you're back on the stage or KO'd - see gazeSwap)
const dodgeFree = f => ((f && f.look && f.look.groundDodges) || DODGE_FREE) + Z_BONUS + (f && f.ui && f.transformed ? 1 : 0);
const MOVE_REPEAT = { from: 3, hold: 2 };   // (hold: while you keep spamming it - a use within 2s of the last - the spent dots don't refill)                    // (the 3rd use of the same move in a row, and every one after, costs a Z vanish dot - see startAttack)
function canAirDodge(f) { return f.dodgeCount < airDodgeMax(f); }
const WAVEDASH_FRICTION = 0.3;

// Dodge fatigue
const DODGE_FREE = 5;        // ground dodges before fatigue kicks in (air dodges get AIR_DODGE_MAX) - +1 (Z_BONUS) = 6 on the ground, 6 in the air
const DODGE_RECOVER = 0.6;
const DODGE_RECOVER_TIRED = 0.68;   // (TIRED - past your Z vanish dots - each dot comes back a touch slower)
const FATIGUE_MAX = 3;
const FATIGUE_SLOWER = 0.1;
const FATIGUE_SHORTER = 0.05;
const FATIGUE_LESS_SAFE = 0.1;

// Shield
const SHIELD_MAX   = 100;
const SHIELD_DRAIN = 6;
const SHIELD_REGEN = 22;
const SHIELD_DMG_MULT = 1.4;  // shield loses (attack damage x this)
const SHIELD_BREAK_STUN = 1.4;

// Attacks & knockback
const COMBO_GRACE  = 0.35;  // after a combo hit ends, pressing again this soon continues the combo
const PARRY_WINDOW = 0.07;  // PRESS block this close to a hit landing = PERFECT block (an opening - no automatic counter). Holding it never counts.
const PARRY_STUN   = 0.5;
const PARRY_SPAM   = 0.45;  // a block press within this long of the PREVIOUS one can't perfect block (no mashing your way to parries)
// (a fresh, deliberate press - for the moves that read it straight off the input: comebacks)
const cleanParryPress = (t, win = 0.12) => t.controller === 'dummy' ? parryRoll(t) : (t.lastBlockTap !== undefined && time - t.lastBlockTap <= win && (t.blockGap ?? 99) >= PARRY_SPAM);   // how long the attacker staggers after being perfect-blocked
// opening = how long the blocker's next attack comes out faster (startup x openStartup);
// reWindow = the staggered fighter's one parry-back attempt (a perfect-block stance this long); rePenalty = extra
// stagger if they mistime it
const PARRY = { opening: 0.55, openStartup: 0.55, reWindow: 0.15, rePenalty: 0.12 };
const CLASH_WINDOW = 0.06;  // both attacks (same button) started this close together = CLASH. Any earlier and
                            // whoever pressed first just hits (interrupts) the other - clashes happen, but not every time
// A clash is pure SPEED: too fast to see, the two of them are beams of light that whip apart and slam back together all
// over the map without ever stopping (shooting off in OPPOSITE directions, turning round, meeting in the middle), then finish with a flurry back where it started. (drawn in js/79-clash-light.js)
const CLASH_STOPS  = 5;     // power bar duels: 4 while they're beams of light + the flurry back home
const CLASH_STOP   = 0.5;   // how long each one lasts (see CLASH_BAR)
const CLASH_BLOWS  = 2;     // times they slam together during each
const CLASH_BLOW   = CLASH_STOP / CLASH_BLOWS;   // time between those
const CLASH_HOME   = CLASH_STOP * (CLASH_STOPS - 1);    // when they're back where it started (the flurry)
const CLASH_TIME   = CLASH_STOPS * CLASH_STOP + 0.06;   // how long the whole clash lasts before both jump back
const CLASH_BEAT   = 0.15;  // (grab clash: shove rhythm)
const CLASH_CHIP   = 0.31;  // damage BOTH fighters take on each exchanged blow (~3% each over a whole clash)
// CLASH POWER BAR: at every spot each fighter has a bar that FILLS UP and SNAPS BACK TO ZERO over and over. Press
// attack (J or K) to lock it in - the HIGHER bar wins that exchange and hits the loser for extra damage. Wait for the
// top and you risk it resetting! Didn't press = only half of wherever it was. Whoever wins the LAST one breaks out of
// the clash first while the loser is left stunned right in front of them: a free combo.
// (period = how long the bar takes to fill - a bit quicker than it was)
const CLASH_BAR = { period: 0.34, winDmg: 2.2, finalStun: 0.6, missMul: 0.5,
                    cpu: { EASY: [30, 75], NORMAL: [50, 88], HARD: [66, 95], MASTER: [80, 99], IMPOSSIBLE: [94, 100], BOSS: [98, 100] } };
const MAX_CHARGE   = 1.0;   // seconds of holding for a full charge
const CHARGE_BONUS = 0.8;   // full charge = +80% damage and knockback
const OVERCHARGE_TIME = 1.2; // moves with "overcharge" (Lance's Kamehameha): this much MORE holding goes 100% -> 200%
const HITSTUN_BASE = 0.12;
const HITSTUN_PER_SPEED = 0.0003;
const LAUNCH_DECAY = 2.2;   // how fast launched fighters slow down (lower = fly further)
const HITSTUN_GRAVITY = 0.52;   // (x GRAVITY) launched fighters fall the same as before the gravity change, so KO power is unchanged

// ---------------- The map ----------------
// Bigger stage (1180 wide - was 1000, and 700 before that). The camera pulls out to fit it - see CAMERA below.
const STAGE = { x: 50, y: 500, w: 1180, h: 140 };
const PLATFORMS = [
  { x: 205, y: 385, w: 220 },
  { x: 855, y: 385, w: 220 },
  { x: 530, y: 265, w: 220 },
];
// STAGES (picked in GAME OPTIONS). Same size main stage; they differ in platforms and look.
//   RUINS    = the original: rocky mesa in a ruined wasteland, three floating platforms
//   HELLFIRE = completely FLAT (no platforms), a burning slab of obsidian floating over a sea of lava in hell
//   THE PIT  = a deep DUNGEON pit: solid stone walls on both sides (no ledges, nobody falls off). Launch someone into a
//              wall and they WALL BOUNCE off it for big damage - the only way out is UP: knock them out the top.
const STAGE_LIST = [
  { name: 'RUINS', platforms: PLATFORMS.map(p => ({ ...p })), scale: 1.125 },     // (scale: 12.5% wider than the base stage - the game's grown)
  { name: 'HELLFIRE', platforms: [], hell: true, scale: 1.125 },
  { name: 'THE PIT', pit: true, platforms: [{ x: 50, y: 330, w: 170 }, { x: 1060, y: 330, w: 170 }, { x: 530, y: 175, w: 220 }] },
  // CHECKER HILLS: sunny rolling hills - and the ground just keeps going, FLAT, right out past the KO lines on both sides.
  // No ledges, no drops: walk (or get knocked) far enough left or right and you're out.
  { name: 'CHECKER HILLS', platforms: [], walkoff: true },
  // SKYSCRAPER: a cut-away tower - six more FLOORS stacked up over the main one, all the way to the ROOF (setting back as it
  // goes up). Every floor's a platform: jump up through it, hold down to drop. Their EDGES are open air - get knocked off
  // the side and you fall down the outside of the building: recover onto any floor, or the ledge at the bottom.
  // The KO line on top is far above the roof (see TOWER).
  { name: 'SKYSCRAPER', tower: true, platforms: [
    { x: 50, y: 335, w: 1180 }, { x: 50, y: 170, w: 1180 }, { x: 50, y: 5, w: 1180 },
    { x: 150, y: -160, w: 980 }, { x: 150, y: -325, w: 980 },
    { x: 270, y: -490, w: 740, roof: true } ] },
  // WRESTLING RING: an ARENA - the floor (ringside, the barricade and the crowd, the entrance ramp) runs flat right out past
  // both KO lines, so there's nowhere to fall off: you're only out if you're launched out. In the middle, the RING sits up on
  // it: a raised, SOLID box (jump up onto the apron, walk off it to drop back to the floor - no dropping through the mat).
  // (Captain Heel's CAGE MATCH drags everyone here - see startCage.)
  { name: 'WRESTLING RING', ring: true, arena: true, platforms: [] },
  // MARTIAL ARENA: a tournament ring - a big stone-tiled square, raised a step off a grass field, with the stands packed on
  // both sides and the hall behind. RING OUT RULES: touch the grass outside the ring and you're OUT (it's a KO). No
  // platforms, nowhere to hide - stay on the tiles.
  { name: 'MARTIAL ARENA', tourney: true, platforms: [], scale: 0.92 },
  // FINAL VALLEY: COLBY and LANCE carved as giant stone statues facing each other across the waterfall - and the fight is
  // down at the bottom, on a big flat rock in the river, with a stepping stone either side
  { name: 'FINAL VALLEY', valley: true, platforms: [{ x: 160, y: 390, w: 200 }, { x: 920, y: 390, w: 200 }], scale: 1.125 },
  // THE GLACIER: Hunter's Glacier Grind arctic made into a stage - the blue sky, the jagged snowy ranges, and the fight on a
  // great ICEBERG floating in the arctic sea, with ice floes for platforms
  // THE PIRATE SHIP: Captain Heel's ship (his grab ultimate) made into a stage - the fight's on its deck, under full sail, as
  // it ploughs on through the sea at dusk: rocking on the swell, waves and islands sliding past, spray off the bow
  { name: 'PIRATE SHIP', ship: true, platforms: [{ x: 304, y: 370, w: 200 }, { x: 314, y: 260, w: 180 }, { x: 324, y: 150, w: 160 }, { x: 339, y: 40, w: 130 }, { x: 752, y: 370, w: 200 }, { x: 762, y: 260, w: 180 }, { x: 772, y: 150, w: 160 }, { x: 787, y: 40, w: 130 }], scale: 1.125 },   // (4 YARDARMS up each MAST - right under its flag)
  { name: 'GLACIER', arctic: true, platforms: [{ x: 205, y: 385, w: 220 }, { x: 855, y: 385, w: 220 }, { x: 530, y: 265, w: 220 }], scale: 1.125 },
  // TIME CHAMBER: an endless, dead-flat white floor in a timeless WHITE void - and its two sides are LINKED: go out one side
  // and you come back in the other (chamberWrap), so the only way to be KO'd is UP.
  // Behind the fight, on its tiled platform, the domed palace with a clock under its golden dome, two giant hourglasses of
  // green sand and the pink-roofed wings.
  { name: 'TIME CHAMBER', platforms: [], walkoff: true, chamber: true },
  // CASTLE ROOFTOPS (an homage to the classic castle-roof stages): the fight's on the rooftops of a grey stone castle at dusk.
  // The middle of it is the KEEP - three big archways you walk straight through, with a platform along the top - and the great
  // TOWER going up out of it: three stone ledges stepping up its face and its flat top. A turret either side.
  { name: 'CASTLE ROOFTOPS', castle: true, scale: 1.125, platforms: [
    { x: 420, y: 432, w: 440, tag: 'keep' },
    { x: 538, y: 345, w: 108, tag: 'ledge' }, { x: 634, y: 258, w: 108, tag: 'ledge' }, { x: 538, y: 170, w: 108, tag: 'ledge' },
    { x: 584, y: 76, w: 112, tag: 'top' },
    { x: 130, y: 392, w: 130, tag: 'turret' }, { x: 1020, y: 372, w: 130, tag: 'turret' } ] },
  // SKY SANCTUM (an homage to the great floating-temple stages, done as a castle): a stone citadel on a floating island over
  // a sea of cloud. Up top: a gate turret hanging off the left, the KEEP (a solid block - walls you can't walk through) with
  // its inner tower (the keep is a great ARCHWAY you walk under - its top is solid, so anyone knocked up into it bounces off), the arched curtain wall and its tower on the right, a balcony over the middle. In the floor, the SHAFT:
  // a stone ramp you can walk down (and back up) right onto the floor of THE CAVE, a big dungeon hollow under the right side of the island
  // (open out to the sky on its right). From the cave's floor a second tunnel FORKS off, back under the shaft and
  // DEEPER to the LEFT, and comes out on the LOWER ISLAND under the left side. Also: a hanging walkway off the left, and a
  // chained ledge out past the right edge. (Laid out in WORLD coords - absolute - not scaled. Its main floor is thinner: floorH.)
  { name: 'SKY SANCTUM', sanctum: true, boxes: true, absolute: true, scale: 1.95, floorH: 80, holes: [[380, 830]], platforms: [
    { x: -720, y: 360, w: 170, tag: 'gate' },
    { x: -490, y: 300, w: 360, h: 70, solid: true, block: true, tag: 'keep' }, { x: -400, y: 190, w: 180, tag: 'roof' },   // (the KEEP: a great ARCHWAY - walk under it; its top is solid all round)
    { x: 1330, y: 380, w: 380, tag: 'arch' }, { x: 1560, y: 250, w: 120, tag: 'tower' },
    { x: 440, y: 330, w: 220, tag: 'mid' },
    { x: 380, y: 840, w: 623, ramp: [500, 840], tag: 'ramp' },                     // the SHAFT's ramp, down to the right - right down onto the cave floor (y: its bottom)
    { x: 380, y: 562, w: 110, h: 40, solid: true, block: true, tag: 'fill' }, { x: 490, y: 622, w: 110, h: 40, solid: true, block: true, tag: 'fill' },
    { x: 560, y: 840, w: 1000, h: 50, solid: true, block: true, tag: 'cave' },      // THE CAVE's floor
    { x: 120, y: 1020, w: 440, ramp: [1020, 840], noLip: true, tag: 'fork' },                    // THE FORK: down to the left, under the shaft
    { x: 120, y: 1022, w: 110, h: 50, solid: true, block: true, tag: 'fill' }, { x: 230, y: 977, w: 110, h: 50, solid: true, block: true, tag: 'fill' }, { x: 340, y: 932, w: 110, h: 50, solid: true, block: true, tag: 'fill' }, { x: 450, y: 887, w: 110, h: 50, solid: true, block: true, tag: 'fill' },
    { x: -640, y: 1020, w: 760, h: 120, solid: true, block: true, tag: 'isle' },    // THE LOWER ISLAND
    { x: -600, y: 780, w: 170, tag: 'step' },
    { x: 1720, y: 980, w: 220, tag: 'bridge' } ] },
  // OLD MAN'S LOOKOUT: the mountaintop where he trained Lance and Colby, over a sea of cloud at dawn (see 38-lookout-stage.js).
  // The stone-tiled courtyard runs right out to both edges, where it DROPS OFF - sheer cliffs into the clouds (the ledges).
  // Up top: the temple's lower roof (left - its eaves either side) and the stone gate's top beam (right).
  { name: "OLD MAN'S LOOKOUT", lookout: true, scale: 1.125, platforms: [
    { x: 160, y: 330, w: 409, tag: 'eave' },
    { x: 1030, y: 322, w: 150, tag: 'gate' } ] },
  // THE WASTELANDS: rocky desert badlands under a blue sky (see 39-wasteland-stage.js). The fight's on top of a sandstone
  // butte that DROPS OFF at both ends; a mesa either side and a balanced rock high in the middle are the platforms.
  { name: 'THE WASTELANDS', wasteland: true, scale: 1.125, platforms: [
    { x: 175, y: 385, w: 200, tag: 'mesaL' },
    { x: 905, y: 385, w: 200, tag: 'mesaR' },
    { x: 545, y: 262, w: 190, tag: 'balance' } ] },
  // WAFFLE HUT: an all-night waffle diner at night (see 40-diner-stage.js). The fight's in its PARKING LOT - a walk-off, the
  // lot runs on past both KO lines. Up top: the diner's flat roof, the tiled road sign out front, the roof of a parked car.
  { name: 'WAFFLE HUT', diner: true, platforms: [
    { x: 470, y: 318, w: 540, tag: 'roof' },
    { x: 215, y: 150, w: 170, tag: 'sign' },
    { x: 1100, y: 448, w: 110, tag: 'car' } ] },
];
const TOURNEY = { rim: 26, grace: 2.0 };   // (rim: the ring's own thin stone edge; grace: seconds you can stand on the grass before it's a RING OUT)
// THE GRASS is a real floor, right at the foot of the ring (the ring is a raised stone platform standing on it). Land on it
// and a countdown starts - get back up on the ring before it runs out, or it's a RING OUT. (A clone on the grass just vanishes.)
const grassY = () => STAGE.y + STAGE.h;
const onGrass = f => !!(stageDef && stageDef.tourney && f.respawnTimer <= 0 && !f.out && f.y >= grassY() - 1);
const ringedOut = f => onGrass(f) && (f.minion || (f.grassT || 0) >= TOURNEY.grace);
const RING = { w: 760, cageH: 400, raise: 64 };                // raise: how far the mat sits up off the arena floor
const ringL = () => 50 + (1180 - RING.w) / 2, ringR = () => ringL() + RING.w;   // (centred on the normal stage)
const ringTop = () => STAGE.y - RING.raise;
// the FLOOR height at x: the ring's mat over the ring box, the arena floor everywhere else (scripted scenes land on this)
const floorAt = x => stageDef.ring && x > ringL() - 6 && x < ringR() + 6 ? ringTop() : STAGE.y;
// RING SAFETY NET: the ring is a SOLID box - nobody (scripted scene or not) is ever left standing inside it
function ringNet() {
  if (!stageDef.ring) return;
  const top = ringTop(), L = ringL(), R = ringR();
  for (const f of fighters) if (f.respawnTimer <= 0 && !f.out && !inMadScene(f) && f.x > L && f.x < R && f.y > top + 0.5 && f.y < STAGE.y + 40) {
    f.y = top; if (f.vy > 0) f.vy = 0;
  }
}
// (the floor that runs past the KO lines: the walk-off hills, and the wrestling arena)
const wideFloor = () => !!(stageDef && (stageDef.walkoff || stageDef.arena || stageDef.diner));   // (WAFFLE HUT's parking lot runs on too)
// CAPTAIN HEEL'S CAGE MATCH teleports the whole match to the ring (and back, when the cage comes down)
let ringTrip = null;
function switchStage(i) {
  applyStage(i);
  for (const f of fighters) {
    f.onPlatform = null;
    if (f.x > STAGE.x && f.x < STAGE.x + STAGE.w && f.y > STAGE.y && f.y < STAGE.y + STAGE.h) { f.y = STAGE.y; f.ground = true; }   // (never left inside the floor)
    else if (f.ground && !(f.x > STAGE.x && f.x < STAGE.x + STAGE.w && Math.abs(f.y - STAGE.y) < 2)) f.ground = false;
  }
  impactFrame = Math.max(impactFrame, 0.12); impactAt = { x: cam.x, y: cam.y, ang: 0, all: true, focus: false };
  shake = Math.max(shake, 14);
}
// THE TIME CHAMBER's linked sides: out past l and you're back in at r (and the other way) - close enough together that the
// camera can always pull out far enough (zMin) to show both, so nobody's ever lost off-screen
const CHAMBER = { l: -260, r: W + 260, zMin: 0.55 };
const TOWER = { top: -1400, ceil: -980, zMin: 0.5, follow: 0.85, steadyFollow: 0.7 };   // (its KO line on top / how high the camera goes / how far it pulls out)
const STAGE_HOME = { x: STAGE.x, w: STAGE.w, h: STAGE.h };                  // (the normal stage size - the walk-off stage stretches it)
// THE PIT: walls just inside the stage's edges; the KO line is only at the top (lower than usual - it's the only way out)
const PIT = { pad: 16, bounceMin: 480, keep: 0.62, dmgBase: 4, dmgPer: 1 / 130, dmgMax: 15, top: -560 };
function pitWalls(f, dt) {
  f.wallCD = Math.max(0, (f.wallCD || 0) - dt);
  const L = STAGE.x + PIT.pad, R = STAGE.x + STAGE.w - PIT.pad;
  const side = f.x < L ? -1 : f.x > R ? 1 : 0;
  if (!side) return;
  f.x = side < 0 ? L : R;
  if (f.vx * side <= 0) return;                               // already moving away from it
  const a = f.action, sp = Math.abs(f.vx);
  if (!f.minion && a && a.type === 'hitstun' && sp > PIT.bounceMin && f.wallCD <= 0) {
    // WALL BOUNCE: slammed into the stone, bounced back off it - hurts more the harder they hit it
    const d = Math.min(PIT.dmgMax, PIT.dmgBase + sp * PIT.dmgPer);
    f.damage += d; f.hitFlash = 0.12; if (!f.transformed) f.ult = Math.min(ULT_MAX, (f.ult || 0) + d);
    f.vx = -f.vx * PIT.keep; f.vy = Math.min(f.vy, 0) - 140;
    a.dur = Math.max(a.dur, a.t + 0.35); f.wallCD = 0.25;
    shake = Math.max(shake, 8 + Math.min(14, sp / 150)); hitstop = Math.max(hitstop, 0.07);
    burst(f.x + side * 12, f.y - 50, ['#8a8478', '#b4b4bb', '#5a5248'], 16, side < 0 ? 0 : Math.PI, 0.9, 420);
    if (gore) burst(f.x + side * 8, f.y - 55, BLOOD, 8, side < 0 ? 0 : Math.PI, 0.7, 300, { stain: true });
    pitCracks.push({ x: side < 0 ? STAGE.x : STAGE.x + STAGE.w, y: f.y - 50, side, life: 4, seed: f.y });
    if (pitCracks.length > 12) pitCracks.shift();
    painTexts.push({ x: f.x - side * 30, y: f.y - 130, t: 0.7, max: 0.7, text: 'WALL BOUNCE!', big: sp > 1100 });
    sfx.slam(); if (sp > 1000) sfx.huge();
  } else f.vx = 0;
}
const pitCracks = [];
let stageDef = STAGE_LIST[0];
function applyStage(i) {
  stageDef = STAGE_LIST[i] || STAGE_LIST[0];
  BLAST.left = BLAST_HOME.left; BLAST.right = BLAST_HOME.right;
  if (wideFloor()) { STAGE.x = BLAST.left - 400; STAGE.w = BLAST.right + 400 - STAGE.x; }   // (the floor runs past both KO lines)
  else { STAGE.x = STAGE_HOME.x; STAGE.w = STAGE_HOME.w; }
  const k = stageDef.scale || 1, cx = STAGE_HOME.x + STAGE_HOME.w / 2;
  if (k !== 1) {                                                 // a BIGGER stage: wider (still centred), the KO lines out by the same
    const grow = STAGE_HOME.w * (k - 1) / 2;
    STAGE.x = STAGE_HOME.x - grow; STAGE.w = STAGE_HOME.w + grow * 2;
    BLAST.left -= grow; BLAST.right += grow;
  }
  STAGE.h = stageDef.floorH || STAGE_HOME.h;                     // (a stage can have a thinner main floor - SKY SANCTUM)
  PLATFORMS.length = 0;
  for (const p of stageDef.platforms) PLATFORMS.push(k === 1 || stageDef.absolute ? { ...p } : { ...p, x: cx + (p.x - cx) * k, w: p.w * k });   // (platforms spread out with it - unless they're laid out in world coords already)   // (platforms spread out with it)
  if (stageDef.ring) PLATFORMS.push({ x: ringL(), y: ringTop(), w: RING.w, solid: true, ringBox: true });   // THE RING (raised, solid)
  BLAST.top = stageDef.tower ? TOWER.top : BLAST_TOP;            // (the skyscraper: the top KO line is way up over the roof)
}
// The BOTTOM blast line is well below the stage (~780px under its underside), with room to Z-vanish all the way
// under the stage and still recover. The camera stops following at CAM_FLOOR, so you only die once you've dropped
// OUT OF VIEW below the stage - never while you're still on screen.
// The TOP line is a bit higher too (was -380), so your own upward Z vanishes don't KO you so easily.
const BLAST = { left: -720, right: W + 720, bottom: H + 900, top: -780 };
const BLAST_HOME = { left: BLAST.left, right: BLAST.right };   // (bigger stages push the side lines out - see applyStage)
const BLAST_TOP = BLAST.top;   // (pushed out ~35%: lots more room off screen before a KO - air play is big in every direction)
const CAM_FLOOR = STAGE.y + STAGE.h + 300;      // the lowest point the camera follows anyone down to
const CAM_CEIL = -230;                          // ...and the highest (where it was before the top line moved up)
const SPAWN = { x: 640, y: 170 };
// how far moves that carry / drag people "to the edge" go: the stage's edge - or, on the walk-off stage, well short of the
// KO lines (so a move never walks Hunter and his victim off the map by itself). The CPUs use these to stay on too.
const stageL = () => wideFloor() ? BLAST.left + 320 : STAGE.x;
const stageR = () => wideFloor() ? BLAST.right - 320 : STAGE.x + STAGE.w;

// ---------------- CAMERA ----------------
// Follows the fighters smoothly. Stays in CLOSE (fighters big on screen, like an animated fight) and
// only pulls back as far as it has to to keep both fighters in frame. Big hits PUNCH the camera in a little.
const CAM_ZOOM_MAX = 1.2, CAM_ZOOM_MIN = 0.7;   // (the ultimate pushes in closer than this)
const CAM_PAD = { x: 470, y: 360 };             // breathing room around the fighters (smaller = tighter framing)
const cam = { x: W / 2, y: 390, z: 1.0 };
let camPunch = 0;                               // 0..1, kicked up by big hits, fades fast
const camZ = () => cam.z * (1 + 0.09 * camPunch);
// MULTIPLAYER (two or more people playing - couch or online): a much STEADIER camera - mostly on the whole stage, drifting
// only a little toward the action, a wide zoom that barely changes, and no sudden zoom-ins on X-rays. (Playing on your own
// against CPUs keeps the lively one.) Ultimates / cutscenes still get their own camera work.
const STEADY_CAM = { follow: 0.3, followY: 0.25, zMin: CAM_ZOOM_MIN, zMax: 0.88, speed: 1.6 };
const steadyCam = () => (typeof netActive === 'function' && netActive()) || players.filter(p => !p.off && !p.cpu).length >= 2;
// SKY SANCTUM goes a long way DOWN (the cave, the lower island): the usual camera hangs round the main floor, which left anyone
// down there behind the damage cards. Here it goes down with the fight, pulls out further, and always keeps everyone inside the
// part of the screen you can actually see: under the top edge, ABOVE the cards, in from the sides.
const SANCTUM_CAM = { top: 46, bottom: H - 96 - 34, side: 90, zMin: 0.5, zMax: 1.1, floor: 1130, body: 120, deep: 140, speed: 3.2 };   // (top / bottom / side: the clear part of the screen; floor: how far down it follows someone; deep: this far under the main floor = following all the way)
function sanctumCam(alive, steady) {
  const C = SANCTUM_CAM, xs = alive.map(f => clamp(f.x, BLAST.left + 200, BLAST.right - 200)), ys = alive.map(f => clamp(f.y, CAM_CEIL + 90, C.floor));
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys) - C.body, y1 = Math.max(...ys);   // (heads to feet)
  const z = clamp(Math.min(W / (x1 - x0 + CAM_PAD.x), (C.bottom - C.top) / (y1 - y0 + 150)), C.zMin, steady ? STEADY_CAM.zMax : C.zMax);
  const midY = (y0 + y1) / 2 + (H / 2 - (C.top + C.bottom) / 2) / z;      // (the middle of the CLEAR part of the screen, not of the whole screen)
  const down = clamp((y1 - STAGE.y) / C.deep, 0, 1);                      // (up top it's as calm as anywhere else - below the floor it goes with them)
  let x = lerp(STAGE.x + STAGE.w / 2, (x0 + x1) / 2, lerp(steady ? STEADY_CAM.follow : 0.8, 0.9, down));
  let y = lerp(STAGE.y - 90, midY, lerp(steady ? STEADY_CAM.followY : 0.6, 1, down));
  const keep = (v, lo, hi) => lo > hi ? (lo + hi) / 2 : clamp(v, lo, hi);  // (too spread out to fit: the middle of them)
  x = keep(x, x1 - (W / 2 - C.side) / z, x0 + (W / 2 - C.side) / z);
  y = keep(y, y1 - (C.bottom - H / 2) / z, y0 + (H / 2 - C.top) / z);
  return { x, y, z };
}
function updateCamera(dt) {
  camPunch = Math.max(0, camPunch - dt * 4.5);
  const steady = steadyCam();
  const l3 = fighters.find(f => f.action && (f.action.type === 'fxSac' || (f.action.type === 'leeUlt' && !f.action.comeback) || f.action.type === 'hGrindCut'));   // (Hunter's Legendary 3 cutscene: the camera's on him)
  const alive = l3 ? [l3] : fighters.filter(f => f.respawnTimer <= 0 && !f.minion && !f.hbPinned);   // (Hunter Ball: not the ones sitting the round out)
  let tx = STAGE.x + STAGE.w / 2, ty = STAGE.y - 110, tz = CAM_ZOOM_MAX;
  if (alive.length) {
    const xs = alive.map(f => clamp(f.x, BLAST.left + 200, BLAST.right - 200));
    const ys = alive.map(f => clamp(f.y - 45, stageDef.tower ? TOWER.ceil : CAM_CEIL, CAM_FLOOR));
    const kicked = alive.find(f => f.action && f.action.stage && f.action.kick); if (kicked) xs.push(kicked.action.kick.x0, kicked.action.kick.x1);   // (HALL OF PORTALS: the portal she's kicking them into stays in shot)
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    tx = lerp(STAGE.x + STAGE.w / 2, (minX + maxX) / 2, steady ? STEADY_CAM.follow : 0.8);        // follow the action (stage stays in view)
    ty = lerp(STAGE.y - 90, (minY + maxY) / 2, stageDef.tower ? (steady ? TOWER.steadyFollow : TOWER.follow) : steady ? STEADY_CAM.followY : 0.6);
    tz = clamp(Math.min(W / (maxX - minX + CAM_PAD.x), H / (maxY - minY + CAM_PAD.y)), stageDef.tower ? TOWER.zMin : stageDef.chamber ? CHAMBER.zMin : steady ? STEADY_CAM.zMin : CAM_ZOOM_MIN, steady ? STEADY_CAM.zMax : CAM_ZOOM_MAX);
    if (steady && wideFloor()) tx = clamp(tx, stageL() + 300, stageR() - 300);   // (the walk-off stage: stays over the playable part)
  }
  let speed = alive.some(f => f.action && f.action.stage && f.action.kick) ? 10 : steady ? STEADY_CAM.speed : 4;
  if (stageDef.sanctum && alive.length) { const S = sanctumCam(alive, steady); tx = S.x; ty = S.y; tz = S.z; if (steady) speed = SANCTUM_CAM.speed; }
  // CLASH teleports: pull out to the whole arena (floor to sky) so you can see them zip all over it - and WIDE enough to keep
  // EVERYONE else in view too (multiplayer: a fight going on up on the skyscraper's roof doesn't drop out of shot)
  const flurryF = steady || alive.some(f => !f.minion && !(f.action && f.action.type === 'clash')) ? null : alive.find(f => f.action && f.action.type === 'clash' && f.action.leader && f.action.t >= CLASH_HOME);
  if (flurryF) {                                     // (the flurry at the end of it: right in close - not if somebody else is still fighting)
    tx = flurryF.action.homeX - flurryF.action.side * 34; ty = flurryF.action.homeY - 60; tz = 1.6; speed = 13;
  } else if (alive.some(f => f.action && f.action.type === 'clash')) {
    let x0 = stageDef.chamber ? CHAMBER.l : stageL(), x1 = stageDef.chamber ? CHAMBER.r : stageR(), y0 = STAGE.y - 620, y1 = STAGE.y + 40;   // (TIME CHAMBER: the whole room, pulled out)
    for (const f of alive) {
      const fx = clamp(f.x, BLAST.left + 120, BLAST.right - 120), fy = clamp(f.y, BLAST.top + 150, BLAST.bottom - 150);
      x0 = Math.min(x0, fx - 80); x1 = Math.max(x1, fx + 80); y0 = Math.min(y0, fy - 170); y1 = Math.max(y1, fy + 40);
    }
    tx = (x0 + x1) / 2; ty = (y0 + y1) / 2;
    tz = clamp(Math.min(W / (x1 - x0 + 160), H / (y1 - y0 + 60)), 0.38, CAM_ZOOM_MAX); speed = 11;
  }
  if (!steady && typeof xray !== 'undefined' && xray && xray.t > 0 && xray.v.respawnTimer <= 0) {   // X-RAY: zoom right in on the broken bones (not in multiplayer)
    tx = xray.v.x; ty = xray.v.y - 48; tz = 2.4; speed = 16;
  }
  const shipF = alive.find(f => f.action && f.action.type === 'shipUlt');
  if (shipF) {                                       // Aiden's pirate ship: pull out to show the whole ship
    const a = shipF.action; tx = a.x + a.dir * (a.t < SHIP.holdEnd ? 0 : SHIP.L * 0.45); ty = a.gy - 210; tz = 0.72; speed = 3;
  }
  const brC = broadsideCam(alive); if (brC) { tx = brC.x; ty = brC.y; tz = brC.z; speed = brC.speed; }   // Captain Heel's Broadside Barrage: the stage up top, his ship along the bottom
  const uiF = alive.find(f => f.action && (f.action.type === 'fxSac' || (f.action.type === 'leeUlt' && (!f.action.comeback || f.action.cg)) || f.action.type === 'hGrindCut' || f.action.type === 'cOnePunch' || f.action.type === 'mzUlt' || f.action.type === 'hakai' || f.action.type === 'reaperGod' || f.action.type === 'kiBlade' || f.action.type === 'nightLion' || f.action.type === 'fallSun' || f.action.type === 'omKameCb' || f.action.type === 'madCb') && f.action.cam);   // (+ Colten's One Punch)   // (+ Hunter's Legendary 3)
  if (uiF) { const c = uiF.action.cam; tx = c.x; ty = c.y; tz = c.z; speed = c.speed; }   // Lance's Ultra Instinct: the cutscene's own camera
  if (typeof ult !== 'undefined' && ult) {          // ultimate: push in close on the action
    const u = ult.user, v = ult.target;
    if (ult.def.deck && ult.cam) { tx = ult.cam.x; ty = ult.cam.y; tz = ult.cam.z; speed = ult.cam.fast ? 28 : ult.scene ? 6 : 4; }   // the pirate ship ring
    else if (ult.def.wrestle && ult.cx !== undefined) { tx = ult.cx; ty = STAGE.y - 120; tz = 1.0; speed = 4; }   // the whole ring in view
    else if (ult.def.rush) {                                 // Lance: close on the two of them for the line, wider for the beating
      const talk = ult.phase === 'talk';
      tx = (u.x + v.x) / 2; ty = Math.min(u.y, v.y) - (talk ? 60 : 90); tz = talk ? 1.55 : 1.0; speed = talk ? 2.5 : 5;
    }
    else if (ult.def.statue && ult.statue) {                // the whole statue AND the victim in view
      const S = ult.statue, xs = [S.x, v.x, ...(ult.extras || []).map(e => e.t.x)];
      tx = (Math.min(...xs) + Math.max(...xs)) / 2; ty = Math.min(S.y - 300, v.y - 140); tz = Math.min(0.62, 1100 / Math.max(1, Math.max(...xs) - Math.min(...xs) + 500)); speed = 3;
    }
    else if (ult.phase === 'cutscene') { tx = (u.x + v.x) / 2; ty = v.y - 70; tz = 1.45; speed = 2.2; }
    else if (ult.def.legion && ult.extras && ult.extras.length) {   // the clone rush on several of them: pull back to see every fight
      const xs = [u.x, v.x, ...ult.extras.map(e => e.t.x), ...ult.extras.map(e => e.baseX - e.dir * LEGION.back)];
      tx = (Math.min(...xs) + Math.max(...xs)) / 2; ty = v.y - 80; tz = Math.min(1.1, 1150 / Math.max(1, Math.max(...xs) - Math.min(...xs) + 300)); speed = 4;
    }
    else if (ult.def.legion && ult.swarm && ult.phase !== 'final') { tx = ult.baseX - ult.dir * 40; ty = ult.baseY - 190; tz = 0.98; speed = 4; }   // the clone rush: back, and HELD, so the whole swarm round them is in view
    else { tx = v.x; ty = v.y - 55; tz = 1.2; speed = 5; }
  }
  const k = 1 - Math.exp(-dt * speed);
  cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k; cam.z += (tz - cam.z) * k;
}
function applyCamera(c) { const z = camZ(); c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-cam.x, -cam.y); }
function toScreen(x, y) { const z = camZ(); return { x: (x - cam.x) * z + W / 2, y: (y - cam.y) * z + H / 2 }; }
function viewBounds() {
  const z = camZ();
  return { l: cam.x - SW / 2 / z, r: cam.x + SW / 2 / z, t: cam.y - SH / 2 / z, b: cam.y + SH / 2 / z };
}

// =====================================================================
//  MOVESET
//  Every character gets a table like this. Copy it and change the
//  numbers/poses to make each friend's character unique.
//
//  startup/active/endlag = seconds.  charge = can hold to power up.
//  hitboxes: x/y = offset from the feet (x is "forward"), r = size,
//  dmg = damage %, base/growth = knockback (growth scales with the
//  target's damage), angle = launch angle (0 = forward, 90 = up,
//  180 = backward, negative = down).
//  Poses: [angle, bend] for each limb. 0 = straight down,
//  1.57 = straight forward, 3.14 = straight up, negative = backward.
// =====================================================================
const NEUTRAL_POSE = { lean: 0.03, bob: 0, spin: 0, legA: [0.22, 0.08], legB: [-0.18, 0.05], armA: [0.35, -0.6], armB: [-0.25, -0.4] };
const pose = o => ({ ...NEUTRAL_POSE, ...o });

const STICKMAN_MOVES = {
  // ---------- COUNTER (fires automatically after a PERFECT block) ----------
  counter: { name: 'Palm Counter', startup: 0.03, active: 0.08, endlag: 0.2, lunge: 420, lungeFriction: 0.6,
    hitboxes: [{ x: 40, y: -62, r: 26, dmg: 10, base: 460, growth: 6, angle: 40 },
               { x: 16, y: -62, r: 22, dmg: 10, base: 460, growth: 6, angle: 40 }],
    wind: pose({ lean: -0.2, armA: [0.4, -2.0], armB: [0.2, -1.8], legA: [0.5, 0.5], legB: [-0.5, 0.2] }),
    strike: pose({ lean: 0.35, armA: [1.6, 0], armB: [-0.5, -1.0], legA: [0.8, 0.6], legB: [-0.7, 0.1] }) },

  // ---------- PHYSICAL (J) on the ground ----------
  jab: { name: 'Jab', startup: 0.05, active: 0.06, endlag: 0.12,
    hitboxes: [{ x: 34, y: -62, r: 14, dmg: 3, base: 200, growth: 1.5, angle: 40 }],
    wind: pose({ armA: [0.5, -2.0], armB: [0.2, -1.6], lean: -0.05 }),
    strike: pose({ armA: [1.57, 0], armB: [-0.4, -1.2], lean: 0.15 }) },

  sideGround: { name: 'Side Smash', startup: 0.12, active: 0.08, endlag: 0.25, charge: true, lunge: 180,
    hitboxes: [{ x: 44, y: -40, r: 18, dmg: 12, base: 380, growth: 6, angle: 38 }],
    wind: pose({ legA: [-0.7, 1.4], lean: -0.25, armA: [-1.2, -0.5], armB: [1.2, -0.5] }),
    strike: pose({ legA: [1.65, 0], legB: [-0.25, 0.1], lean: -0.35, armA: [-1.4, -0.3], armB: [1.0, -0.6] }) },

  upGround: { name: 'Up Smash', startup: 0.1, active: 0.1, endlag: 0.25, charge: true,
    hitboxes: [{ x: 10, y: -100, r: 22, dmg: 11, base: 360, growth: 5.5, angle: 88 }],
    wind: pose({ bob: -8, legA: [0.5, 1.0], legB: [-0.3, 0.6], armA: [0.3, -2.3], armB: [-0.2, -1.8], lean: 0.2 }),
    strike: pose({ bob: 2, armA: [3.05, 0], armB: [-0.6, -0.8], legA: [0.1, 0], legB: [-0.15, 0], lean: -0.05 }) },

  downGround: { name: 'Down Smash', startup: 0.1, active: 0.09, endlag: 0.25, charge: true,
    hitboxes: [{ x: 40, y: -12, r: 17, dmg: 10, base: 340, growth: 5, angle: 25 },
               { x: -40, y: -12, r: 17, dmg: 10, base: 340, growth: 5, angle: 155 }],
    wind: pose({ bob: -12, legA: [0.75, 1.5], legB: [0.55, 1.3], armA: [0.9, -1.9], armB: [0.5, -1.9], lean: 0.35 }),
    strike: pose({ bob: -20, legA: [1.5, 0], legB: [-1.5, 0], armA: [1.9, 0], armB: [-1.9, 0], lean: 0 }) },

  // ---------- PHYSICAL (J) in the air ----------
  nair: { name: 'Neutral Air', startup: 0.05, active: 0.16, endlag: 0.14, landLag: 0.08,
    hitboxes: [{ x: 0, y: -42, r: 38, dmg: 7, base: 300, growth: 4, angle: 45 }],
    wind: pose({ legA: [1.0, 1.8], legB: [0.6, 1.6], armA: [1, -1.8], armB: [0.5, -1.8], lean: 0.2 }),
    strike: pose({ legA: [1.5, 0], legB: [-1.5, 0], armA: [2.0, 0], armB: [-2.0, 0], lean: 0 }) },

  fair: { name: 'Forward Air', startup: 0.09, active: 0.08, endlag: 0.2, landLag: 0.12,
    hitboxes: [{ x: 44, y: -36, r: 18, dmg: 10, base: 360, growth: 6.5, angle: 40 }],
    wind: pose({ legA: [0.2, 2.2], legB: [-0.2, 1.2], lean: 0.25, armA: [2.2, 0.4], armB: [-1.8, 0] }),
    strike: pose({ legA: [1.6, 0], legB: [0.2, 1.4], lean: -0.4, armA: [-1.3, -0.3], armB: [2.4, 0] }) },

  bair: { name: 'Back Air', startup: 0.1, active: 0.07, endlag: 0.2, landLag: 0.12,
    hitboxes: [{ x: -46, y: -38, r: 18, dmg: 12, base: 420, growth: 7, angle: 145 }],
    wind: pose({ legA: [0.8, 2.2], legB: [0.4, 1.8], lean: 0.3 }),
    strike: pose({ legA: [-1.65, 0], legB: [0.6, 1.6], lean: 0.5, armA: [1.6, -0.5], armB: [0.9, -0.8] }) },

  uair: { name: 'Up Air', startup: 0.07, active: 0.1, endlag: 0.16, landLag: 0.1,
    hitboxes: [{ x: 6, y: -92, r: 24, dmg: 8, base: 330, growth: 5, angle: 85 }],
    wind: pose({ legA: [0.9, 2.0], legB: [0.4, 1.6] }),
    strike: pose({ legA: [3.0, 0], legB: [0.4, 1.4], lean: -0.2, armA: [-1.0, 0], armB: [-1.6, 0] }) },

  dair: { name: 'Down Air', startup: 0.12, active: 0.1, endlag: 0.22, landLag: 0.16,
    spike: true,
    hitboxes: [{ x: 2, y: 4, r: 26, dmg: 11, base: 400, growth: 6, angle: -85 }],
    wind: pose({ legA: [0.9, 2.0], legB: [0.5, 1.8], armA: [2.6, 0], armB: [-2.6, 0], bob: 6 }),
    strike: pose({ legA: [0.05, 0], legB: [-0.1, 0], armA: [2.8, 0.3], armB: [-2.8, -0.3], bob: -4 }) },

  // ---------- RANGED (K) in the AIR ----------
  // Neutral: Star Burst - four quick shots fired out in an X
  nairR: { name: 'Star Burst', startup: 0.08, active: 0.06, endlag: 0.2, landLag: 0.1,
    wind: pose({ armA: [0.6, -1.8], armB: [0.4, -1.8], legA: [1.0, 1.8], legB: [0.6, 1.6], lean: 0.2 }),
    strike: pose({ armA: [2.4, 0], armB: [-2.4, 0], legA: [1.2, 0.2], legB: [-1.2, 0.2], lean: 0 }),
    fire(f, mult) {
      for (const a of [Math.PI / 4, 3 * Math.PI / 4, 5 * Math.PI / 4, 7 * Math.PI / 4]) {
        spawnShot(f, { x: 0, y: -50, vx: Math.cos(a) * 900, vy: -Math.sin(a) * 900, r: 8, dmg: 4, base: 220, growth: 2.5, angle: 50, life: 0.35 }, mult);
      }
    } },

  // Forward: Air Lance - a fast bolt angled forward and down that pierces through
  fairR: { name: 'Air Lance', startup: 0.1, active: 0.05, endlag: 0.2, landLag: 0.1,
    wind: pose({ armA: [0.3, -2.2], lean: -0.2, legA: [0.8, 1.6], legB: [0.3, 1.2] }),
    strike: pose({ armA: [1.9, 0], armB: [-0.8, -0.6], lean: 0.25, legA: [0.5, 1.2], legB: [-0.3, 0.8] }),
    fire(f, mult) {
      spawnShot(f, { x: 30, y: -56, vx: 1500, vy: 280, r: 8, dmg: 7, base: 300, growth: 4.5, angle: 30, life: 0.45, kind: 'bolt', pierce: true }, mult);
    } },

  // Back: Back Blast - fires behind him, and the recoil boosts him forward
  bairR: { name: 'Back Blast', startup: 0.1, active: 0.05, endlag: 0.2, landLag: 0.1,
    wind: pose({ armA: [0.8, -1.4], lean: 0.2, legA: [0.8, 1.6], legB: [0.3, 1.2] }),
    strike: pose({ armA: [-1.6, 0], armB: [-1.3, -0.3], lean: 0.45, legA: [1.0, 1.4], legB: [0.5, 1.0] }),
    fire(f, mult) {
      spawnShot(f, { x: -30, y: -56, vx: -1050, vy: 0, r: 11, dmg: 8, base: 360, growth: 5.5, angle: 35, life: 0.6 }, mult);
      f.vx += f.face * 550;
      burst(f.x - f.face * 30, f.y - 56, [f.energy, '#ffffff'], 10, f.face > 0 ? Math.PI : 0, 0.5, 400);
    } },

  // Down: Bomb Drop - a heavy orb that falls with gravity. Hits downward. He stalls in the air.
  dairR: { name: 'Bomb Drop', startup: 0.12, active: 0.05, endlag: 0.22, landLag: 0.12,
    wind: pose({ armA: [2.6, 0], armB: [2.4, 0], legA: [0.9, 1.8], legB: [0.5, 1.6] }),
    strike: pose({ armA: [0.1, 0], armB: [-0.1, 0], legA: [1.2, 2.0], legB: [0.8, 1.8], lean: 0.2 }),
    fire(f, mult) {
      spawnShot(f, { x: 0, y: 4, vx: 60, vy: 200, r: 13, dmg: 9, base: 300, growth: 5, angle: -60, life: 1.2, grav: 2400 }, mult);
      f.vy = Math.min(f.vy, -300);
    } },

  // ---------- RANGED (K), ground or air ----------
  neutralRanged: { name: 'Energy Ball', startup: 0.13, active: 0.05, endlag: 0.2, charge: true, landLag: 0.08,
    wind: pose({ armA: [0.4, -2.2], armB: [0.2, -2.0], lean: -0.1 }),
    strike: pose({ armA: [1.57, 0], armB: [1.4, -0.2], lean: 0.1 }),
    fire(f, mult, c) {
      spawnShot(f, { x: 36, y: -62, vx: 950, vy: 0, r: 8 + 10 * c, dmg: 5, base: 260, growth: 3.5, angle: 35, life: 1.1 }, mult);
    } },

  sideRanged: { name: 'Triple Shot', startup: 0.1, active: 0.05, endlag: 0.22, charge: true, landLag: 0.08,
    wind: pose({ armA: [-0.6, -1.2], lean: -0.15 }),
    strike: pose({ armA: [1.57, 0], armB: [-0.8, -0.6], lean: 0.2 }),
    fire(f, mult, c) {
      for (const a of [-0.18, 0, 0.18]) {
        spawnShot(f, { x: 34, y: -60, vx: Math.cos(a) * 1300, vy: Math.sin(a) * 1300, r: 5 + 3 * c, dmg: 3, base: 200, growth: 2.2, angle: 30, life: 0.45, kind: 'bolt' }, mult);
      }
    } },

  upRanged: { name: 'Rocket Jump', startup: 0.08, active: 0.08, endlag: 0.25, charge: true, landLag: 0.14,
    wind: pose({ bob: -8, legA: [0.75, 1.5], legB: [0.55, 1.3], armA: [0.3, -1.5], armB: [-0.3, -1.5] }),
    strike: pose({ armA: [3.1, 0], armB: [2.9, 0], legA: [0.2, 0.4], legB: [-0.2, 0.3] }),
    fire(f, mult, c, a) {
      spawnShot(f, { x: 0, y: -96, vx: 0, vy: -1100, r: 9 + 8 * c, dmg: 7, base: 330, growth: 4.5, angle: 88, life: 0.6 }, mult);
      if (!f.upSpecialUsed) {               // the boost is your recovery: once per trip in the air
        f.upSpecialUsed = true;
        f.vy = -(1250 + 350 * c);
        f.vx *= 0.5;
        f.ground = false; f.y -= 2;
        a.air = true;
        burst(f.x, f.y, ['#f0a818', '#ffd23f', '#ffffff'], 14, Math.PI / 2, 1.2, 500);
      }
    } },

  downRanged: { name: 'Shockwave', startup: 0.12, active: 0.06, endlag: 0.24, charge: true, landLag: 0.1,
    wind: pose({ armA: [2.8, 0], armB: [2.6, 0], bob: 2 }),
    strike: pose({ bob: -14, legA: [0.75, 1.5], legB: [0.55, 1.3], armA: [0.2, 0], armB: [-0.1, 0], lean: 0.4 }),
    fire(f, mult, c) {
      if (f.ground) {
        for (const d of [1, -1]) {
          spawnShot(f, { x: 26 * d, y: -14, vx: 820 * d, vy: 0, r: 14 + 6 * c, dmg: 6, base: 300, growth: 4, angle: 75, life: 0.4, kind: 'wave', pierce: true }, mult);
        }
        shake = Math.max(shake, 5);
      } else {
        spawnShot(f, { x: 0, y: 0, vx: 0, vy: 1300, r: 9 + 7 * c, dmg: 7, base: 280, growth: 4.5, angle: -70, life: 0.5 }, mult);
        f.vy = Math.min(f.vy, -350);
      }
    } },
};

// CHIDORI (bare-handed Colby's Annihilator): a storm of blue lightning wraps around his front fist while he
// charges the punch, then bursts off his knuckles and trails him when he lets it fly. Purely visual.
const CHIDORI = { colors: ['#7fd8ff', '#bfeaff', '#ffffff', '#3aa0ff'] };
// Where his front fist is right now (same maths as the smear / projectile anchors)
function chidoriFist(f) {
  const tips = f.disp ? figureTips(f) : null;
  return tips ? tips.hA : { x: f.x + f.face * 30, y: f.y - 66 };
}

// =====================================================================
//  COLBY - scythe-wielding taekwondo fighter (Hwoarang-inspired), shoulder-carry stance
//  J (physical) = FAST KICK COMBOS: low damage, quick, chain together.
//  K (scythe)   = SLOW, LONG-REACH SWINGS: big hitboxes, big damage.
//  "scythe" in a pose = angle of the scythe shaft from his hand.
//  Hitboxes with from/to only hit during that part of the move;
//  each "group" can hit once (that's how multi-hit kicks work).
// =====================================================================
const COLBY_MOVES = {
  // ---------- COUNTER (fires automatically after a PERFECT block) ----------
  // Reaper's Counter: a lightning-fast flat scythe slash that swings round in front of him
  counter: { name: "Reaper's Counter", startup: 0.03, active: 0.1, endlag: 0.22, lunge: 520, lungeFriction: 0.6,
    sweep: true,
    hitboxes: [{ x: 25, y: -60, r: 30, dmg: 12, base: 470, growth: 6.5, angle: 40 },
               { x: 70, y: -58, r: 34, dmg: 12, base: 470, growth: 6.5, angle: 40 },
               { x: 115, y: -55, r: 30, dmg: 12, base: 470, growth: 6.5, angle: 40 }],
    wind: pose({ lean: -0.25, bob: -6, legA: [0.75, 0.6], legB: [-0.65, 0.3],
                 sc: { gx: -4, gy: 6, pitch: 0.15, yaw: 2.8, n: [0, 1, 0], hands: 2 } }),
    strike: pose({ lean: 0.45, bob: -10, legA: [1.0, 0.6], legB: [-0.9, 0.1],
                   sc: { gx: 20, gy: 12, pitch: 0.1, yaw: -0.8, n: [0, 1, 0], hands: 2 } }) },

  // ---------- KICKS (J) on the ground: ALL HIGH KICKS TO THE FACE ----------
  // Tap J three times: LEFT high kick -> switch -> RIGHT high kick -> switch -> LEFT spinning hook kick.
  // Like Hwoarang, he hops and switches feet on every kick (legB = his left/back leg, legA = right/front).
  jab: { name: 'Left High Kick', startup: 0.04, active: 0.05, endlag: 0.12, combo: 'jab2',
    hitboxes: [{ x: 40, y: -84, r: 19, dmg: 3, base: 110, growth: 0.4, angle: 50 }],
    wind: pose({ bob: 3, lean: -0.15, legB: [1.8, 2.2], legA: [0, 0.1], armA: [1.1, -1.6], armB: [0.5, -1.4] }),
    strike: pose({ bob: 2, lean: -0.55, legB: [2.52, 0.05], legA: [-0.1, 0.1], armA: [1.0, -1.7], armB: [-0.7, -0.8] }) },
  jab2: { name: 'Right High Kick', startup: 0.035, active: 0.05, endlag: 0.12, combo: 'jab3',
    hitboxes: [{ x: 40, y: -84, r: 19, dmg: 3, base: 120, growth: 0.4, angle: 55 }],
    // switch-hop: left foot comes down as the right knee comes up
    wind: pose({ bob: 5, lean: -0.15, legA: [1.8, 2.2], legB: [0.2, 0.3], armA: [-0.5, -1.0], armB: [1.1, -1.5] }),
    strike: pose({ bob: 2, lean: -0.6, legA: [2.55, 0.05], legB: [-0.1, 0.1], armA: [-1.1, -0.4], armB: [1.2, -1.2] }) },
  jab3: { name: 'Spinning Hook Kick', startup: 0.05, active: 0.07, endlag: 0.24,
    hitboxes: [{ x: 40, y: -86, r: 21, dmg: 6, base: 380, growth: 4, angle: 42 }],
    // switch again, spin, and whip the left heel round into the face
    wind: pose({ bob: 5, lean: 0.2, spin: -0.5, legB: [1.6, 2.2], legA: [0.1, 0.2], armA: [1.6, -0.3], armB: [-1.6, 0.3] }),
    strike: pose({ bob: 2, lean: -0.65, legB: [2.6, 0.1], legA: [-0.15, 0.1], armA: [-1.6, -0.2], armB: [1.3, -0.4] }) },

  // Dash Kick: explodes forward in a flying side kick aimed at the face - live the whole dash.
  // Hold J to charge (faster dash, stronger kick).
  // Side J (ground): ANNIHILATOR - a Little Mac style charged rush punch (see below the moves). The Dash
  // Kick lives on as his forward air.
  sideGround: { name: 'Annihilator', startup: 0.12, active: 0.26, endlag: 0.3, charge: true, chidori: true,
    travel: 950, travelCharge: 1150,          // flies forward this fast while the punch is out (+ more the longer it's charged)
    rushTrail: true, ledgeStop: true,         // anime after-images + speed lines; skids to a stop at the ledge on the ground
    sweetSpot: [0.72, 0.9],                   // release with the charge in this window = SWEET SPOT (extra power, no penalty)
    overLag: 0.6,                             // charged past the sweet spot = this much EXTRA recovery (wide open)
    hitboxes: [{ x: 40, y: -66, r: 28, dmg: 12, base: 500, growth: 7, angle: 36 },
               { x: 16, y: -62, r: 22, dmg: 12, base: 500, growth: 7, angle: 36 }],
    wind: pose({ bob: -10, lean: -0.4, legA: [0.85, 1.0], legB: [-0.75, 0.4], armA: [-1.7, -0.5], armB: [0.6, -1.9] }),  // fist cocked way back
    strike: pose({ bob: -8, lean: 0.65, legA: [1.25, 0.6], legB: [-1.2, 0.1], armA: [1.6, 0], armB: [-1.0, -0.6] }),     // full-body lunge, fist out
    fire(f) { dust(f.x - f.face * 20, f.y, 14, 2); sfx.whoosh(true); },
    // CHIDORI: blue lightning crackles around his front fist the whole time he charges, then erupts off the
    // knuckles as the punch flies and streaks along the rush. Visual only - none of the move's numbers change.
    step(f, a, dt) {
      const fist = chidoriFist(f);
      if (a.phase === 'charge' || a.phase === 'startup') {
        const c = a.phase === 'charge' ? clamp(a.charge / MAX_CHARGE, 0, 1) : 0.12;
        if (Math.random() < dt * (30 + 70 * c)) {          // sparks sucked into the fist
          const ang = Math.random() * Math.PI * 2, d = 42 + Math.random() * 30;
          particles.push({ x: fist.x + Math.cos(ang) * d, y: fist.y + Math.sin(ang) * d,
            vx: -Math.cos(ang) * d * 5.5, vy: -Math.sin(ang) * d * 5.5, life: 0.18, max: 0.18, size: 1,
            color: Math.random() < 0.5 ? '#bfeaff' : '#ffffff', type: 'bit', grav: 0 });
        }
        if (Math.random() < dt * (24 + 46 * c)) {          // jagged arcs off the knuckles
          bolt(fist.x, fist.y, Math.random() * Math.PI * 2, 24 + 52 * c, 0.08,
               Math.random() < 0.5 ? '#ffffff' : CHIDORI.colors[(Math.random() * 2) | 0]);
        }
        if (a.phase === 'charge' && c >= 1 && !a.chidoriFull) {
          a.chidoriFull = true;                                 // FULL CHARGE: the storm flares
          ring(fist.x, fist.y);
          burst(fist.x, fist.y, CHIDORI.colors, 18, 0, Math.PI, 460, { grav: 0 });
          sfx.parry();
        }
      } else if (a.phase === 'active') {
        const c = a.cfrac ?? 0;
        if (!a.chidoriBurst) {                             // RELEASE: it all fires off the fist in a blue blast
          a.chidoriBurst = true;
          for (let k = 0; k < 8 + Math.round(10 * c); k++)
            bolt(fist.x, fist.y, (f.face > 0 ? 0 : Math.PI) + (Math.random() - 0.5) * 1.9,
                 50 + Math.random() * (70 + 90 * c), 0.16, k % 3 ? '#7fd8ff' : '#ffffff');
          burst(fist.x, fist.y, CHIDORI.colors, 20 + Math.round(24 * c), f.face > 0 ? 0 : Math.PI, 0.85, 480 + 560 * c, { grav: 0 });
          ring(fist.x, fist.y);
          shake = Math.max(shake, 4 + 8 * c);
          sfx.parry();
        }
        if (Math.random() < dt * 55) {                     // crackling trail while he rushes
          bolt(fist.x, fist.y, Math.random() * Math.PI * 2, 22 + Math.random() * 44, 0.06,
               Math.random() < 0.5 ? '#ffffff' : '#7fd8ff');
        }
        if (Math.random() < dt * 26) burst(fist.x, fist.y, CHIDORI.colors, 1, Math.PI, 0.7, 260, { grav: 0 });
      }
      return false;
    } },
  dashKickMove: { name: 'Dash Kick', startup: 0.07, active: 0.17, endlag: 0.22, charge: true, dash: true,
    lunge: 1150, lungeFriction: 0.5,
    hitboxes: [{ x: 44, y: -82, r: 22, dmg: 9, base: 380, growth: 6, angle: 38 },
               { x: 20, y: -74, r: 18, dmg: 9, base: 380, growth: 6, angle: 38 }],
    wind: pose({ bob: -6, lean: -0.15, legA: [1.6, 2.2], legB: [-0.1, 0.4], armA: [0.9, -1.6], armB: [0.4, -1.4] }),
    strike: pose({ bob: 10, lean: -0.55, legA: [2.05, 0], legB: [0.5, 2.1], armA: [-1.2, -0.4], armB: [-0.6, -1.0] }),
    fire(f) { dust(f.x - f.face * 14, f.y, 10, 1.6); } },

  // Up: HEAVEN SPLITTER - a huge rising uppercut. He sinks all the way down, then explodes upward with his
  // fist driving straight through their jaw. When it connects the game drops into SLOW MOTION and their
  // bones show (x-ray). Big commitment: slow to start, long recovery if it whiffs.
  upGround: { name: 'Heaven Splitter', startup: 0.14, active: 0.12, endlag: 0.36, charge: true, hop: 700, landLag: 0.16,
    slowmoHit: 0.75,
    hitboxes: [{ x: 26, y: -80, r: 30, dmg: 14, base: 520, growth: 6.5, angle: 86, xray: 'JAW' },
               { x: 18, y: -118, r: 30, dmg: 14, base: 520, growth: 6.5, angle: 86, xray: 'JAW' }],
    wind: pose({ bob: -18, lean: 0.55, legA: [0.95, 1.7], legB: [-0.5, 1.1], armA: [-0.6, -2.2], armB: [0.8, -1.6] }),   // coiled low, fist at the hip
    strike: pose({ bob: 4, lean: -0.2, legA: [0.2, 0.3], legB: [-0.45, 0.9], armA: [3.05, 0.05], armB: [-1.2, -0.6] }),  // fist straight up
    fire(f) { dust(f.x, f.y, 16, 2.2); ring(f.x, f.y); sfx.whoosh(true); } },

  // Axe Kick: leg goes straight up overhead, then the heel drops down onto their head.
  // Hits downward - on the ground they bounce up for a follow-up.
  downGround: { name: 'Axe Kick', startup: 0.1, active: 0.09, endlag: 0.22, charge: true,
    hitboxes: [{ x: 32, y: -94, r: 20, dmg: 10, base: 340, growth: 5, angle: -45, from: 0, to: 0.04 },
               { x: 40, y: -62, r: 20, dmg: 10, base: 340, growth: 5, angle: -45, from: 0.03, to: 0.09 }],
    wind: pose({ bob: 2, lean: -0.3, legA: [3.0, 0], legB: [-0.1, 0.1], armA: [1.2, -1.4], armB: [0.6, -1.2] }),
    strike: pose({ bob: -6, lean: 0.25, legA: [1.15, 0], legB: [-0.3, 0.3], armA: [-0.6, -1.0], armB: [1.0, -1.4] }) },

  // ---------- KICKS (J) in the AIR ----------
  // Neutral: Reaper Cyclone - the scythe whips flat around him at insane speed (over 2 full spins in a
  // quarter second), body turning with it. Shreds everything around him: 3 quick cuts, the last one launches.
  nair: { name: 'Reaper Cyclone', startup: 0.05, active: 0.24, endlag: 0.14, landLag: 0.08,
    spinScythe: true, spinSpeed: 62, turn: true,
    hitboxes: [{ x: 0, y: -50, r: 70, dmg: 3, base: 90, growth: 0, angle: 80, from: 0, to: 0.06, group: 0 },
               { x: 0, y: -50, r: 70, dmg: 3, base: 90, growth: 0, angle: 80, from: 0.08, to: 0.14, group: 1 },
               { x: 0, y: -50, r: 72, dmg: 5, base: 340, growth: 4.5, angle: 45, from: 0.16, to: 0.24, group: 2 }],
    wind: pose({ lean: 0.15, bob: -4, legA: [1.0, 1.8], legB: [0.5, 1.6],
                 sc: { gx: 12, gy: 12, pitch: -0.1, yaw: 0.6, n: [0, 1, 0], hands: 2 } }),
    strike: pose({ lean: 0.05, bob: -4, legA: [0.9, 1.7], legB: [0.4, 1.5],                          // legs tucked
                   sc: { gx: 18, gy: 12, pitch: -0.1, yaw: 0, n: [0, 1, 0], hands: 2 } }),           // blade flat at waist height
    fire(f) { sfx.whoosh(true); } },

  // Forward: Hunting Hawk - left leg then right leg, both snapped high in front (2 hits)
  fair: { name: 'Hunting Hawk', startup: 0.07, active: 0.14, endlag: 0.18, landLag: 0.1,
    hitboxes: [{ x: 42, y: -62, r: 23, dmg: 4, base: 110, growth: 0, angle: 60, from: 0, to: 0.06, group: 0 },
               { x: 46, y: -62, r: 21, dmg: 8, base: 370, growth: 6, angle: 40, from: 0.07, to: 0.14, group: 1 }],
    wind: pose({ lean: 0.2, legA: [1.0, 2.1], legB: [1.3, 2.2], armA: [2.0, 0.4], armB: [-1.6, 0] }),
    strike: pose({ lean: -0.5, legB: [2.1, 0], legA: [0.4, 1.9], armA: [-1.4, -0.3], armB: [-0.8, -0.6] }),
    strike2: pose({ lean: -0.5, legA: [1.9, 0], legB: [0.5, 1.9], armA: [-1.0, -0.6], armB: [-1.5, -0.3] }), strike2At: 0.065 },

  // Back: Back Spin Kick - body pitches forward and the heel drives straight out behind him
  bair: { name: 'Back Spin Kick', startup: 0.09, active: 0.07, endlag: 0.2, landLag: 0.12,
    hitboxes: [{ x: -44, y: -66, r: 21, dmg: 12, base: 430, growth: 7, angle: 145 },
               { x: -22, y: -60, r: 16, dmg: 12, base: 430, growth: 7, angle: 145 }],
    wind: pose({ lean: 0.2, legA: [0.9, 2.2], legB: [0.5, 1.9], armA: [-0.6, -1.0], armB: [-0.3, -1.0] }),
    strike: pose({ lean: 0.75, legA: [-2.0, 0], legB: [0.7, 1.9], armA: [1.4, -0.5], armB: [0.9, -0.8] }) },

  // Up: Bicycle Kick - lying back in the air, legs cycling straight up overhead (3 hits)
  uair: { name: 'Bicycle Kick', startup: 0.05, active: 0.2, endlag: 0.15, landLag: 0.1,
    hitboxes: [{ x: 6, y: -98, r: 24, dmg: 3, base: 100, growth: 0, angle: 88, from: 0, to: 0.05, group: 0 },
               { x: 6, y: -98, r: 24, dmg: 3, base: 100, growth: 0, angle: 88, from: 0.07, to: 0.12, group: 1 },
               { x: 6, y: -100, r: 26, dmg: 5, base: 340, growth: 5, angle: 86, from: 0.14, to: 0.2, group: 2 }],
    wind: pose({ lean: -0.3, legA: [1.0, 2.1], legB: [0.5, 1.8], armA: [-0.6, 0], armB: [-1.0, 0] }),
    strike: pose({ lean: -0.65, legA: [3.0, 0], legB: [1.5, 2.1], armA: [-1.4, 0.3], armB: [-1.9, 0] }),
    strike2: pose({ lean: -0.65, legB: [3.0, 0], legA: [1.5, 2.1], armA: [-1.9, 0], armB: [-1.4, 0.3] }), strike2At: 0.06 },

  // Down: Reaper's Guillotine - the scythe is hauled up overhead, then brought down in one huge arc from
  // top to bottom in front of him. EVERY part of the swing sends them straight down (his edge-guard spike).
  // He hangs in the air while it's out (spike: true), so he can swing it off the ledge and still get back.
  dair: { name: "Reaper's Guillotine", startup: 0.15, active: 0.16, endlag: 0.24, landLag: 0.18, spike: true, sweep: true,
    hitboxes: [{ x: 45,  y: -125, r: 36, dmg: 12, base: 440, growth: 6, angle: -90, from: 0,    to: 0.06 },   // top of the arc
               { x: 100, y: -60,  r: 40, dmg: 13, base: 440, growth: 6, angle: -90, from: 0.04, to: 0.11 },   // out in front
               { x: 70,  y: 10,   r: 40, dmg: 13, base: 440, growth: 6, angle: -90, from: 0.08, to: 0.16 },   // low in front
               { x: 15,  y: 30,   r: 36, dmg: 13, base: 440, growth: 6, angle: -90, from: 0.1,  to: 0.16 }],  // under him
    wind: pose({ lean: -0.4, bob: 2, legA: [0.8, 1.7], legB: [0.3, 1.3],
                 sc: { gx: -4, gy: -16, pitch: 2.8, yaw: 0.1, n: [0, 0, 1], hands: 2 } }),     // raised high overhead
    strike: pose({ lean: 0.55, bob: 4, legA: [0.5, 1.2], legB: [-0.1, 0.8],
                   sc: { gx: 14, gy: 22, pitch: -1.6, yaw: 0.1, n: [0, 0, 1], hands: 2 } }),   // buried straight down
    fire(f) { shake = Math.max(shake, 5); } },

  // RUNNING ATTACK (press J while running): Reaper Wheel - he springs forward into a full somersault
  // with the scythe locked out in both hands, so the blade carves a complete 360 around him as he flips.
  dashAttack: { name: 'Reaper Wheel', startup: 0.08, active: 0.28, endlag: 0.2, landLag: 0.12,
    lunge: 760, lungeFriction: 0.32, hop: 440, flip: true,
    hitboxes: [{ x: 14, y: -52, r: 66, dmg: 5, base: 150, growth: 0, angle: 75, from: 0, to: 0.14, group: 0 },
               { x: 14, y: -52, r: 68, dmg: 8, base: 410, growth: 5.5, angle: 42, from: 0.14, to: 0.28, group: 1 }],
    wind: pose({ lean: 0.55, bob: -12, legA: [0.9, 1.5], legB: [-0.4, 0.9],
                 sc: { gx: 12, gy: 8, pitch: 0.35, yaw: 0.1, n: [0, 0, 1], hands: 2 } }),
    strike: pose({ lean: 0.35, bob: -4, legA: [1.5, 2.3], legB: [1.1, 2.1],                      // tucked for the flip
                   sc: { gx: 16, gy: 2, pitch: 0.2, yaw: 0.1, n: [0, 0, 1], hands: 2 } }),      // blade out in front
    fire(f) { dust(f.x, f.y, 10, 1.6); } },

  // ---------- SCYTHE (K) in the AIR ----------
  // Neutral: Crescent Wheel - he spins a full 360 in the air with the scythe held straight out at arm's
  // length, so the blade circles all the way around him (2 hits: a cut, then a launching cut).
  // Same idea as his bare-handed Split Kick Spin, but the scythe does the spinning instead of his legs.
  nairR: { name: 'Crescent Wheel', startup: 0.08, active: 0.26, endlag: 0.18, landLag: 0.12,
    spinScythe: true, spinSpeed: 48, turn: true,
    hitboxes: [{ x: 0, y: -55, r: 78, dmg: 5, base: 140, growth: 0, angle: 70, from: 0, to: 0.12, group: 0 },
               { x: 0, y: -55, r: 80, dmg: 7, base: 380, growth: 5.5, angle: 45, from: 0.13, to: 0.26, group: 1 }],
    wind: pose({ lean: -0.1, bob: -4, legA: [0.6, 1.0], legB: [-0.3, 0.6],
                 sc: { gx: 26, gy: 4, pitch: -0.05, yaw: 0.8, n: [0, 1, 0], hands: 1 } }),
    strike: pose({ lean: 0, bob: -4, legA: [0.5, 0.9], legB: [-0.3, 0.5],                            // upright, legs relaxed
                   sc: { gx: 30, gy: 2, pitch: -0.05, yaw: 0, n: [0, 1, 0], hands: 1 } }),          // scythe flung out at arm's length
    fire(f) { sfx.whoosh(true); } },

  // Forward: Sky Reaper - big diagonal cleave from overhead down in front. The very end of the swing
  // (low in front) is a SPIKE that sends them straight down.
  fairR: { name: 'Sky Reaper', startup: 0.14, active: 0.12, endlag: 0.22, landLag: 0.16, sweep: true,
    hitboxes: [{ x: 40, y: -120, r: 30, dmg: 13, base: 400, growth: 6.5, angle: 45, from: 0, to: 0.04 },
               { x: 100, y: -70, r: 34, dmg: 13, base: 400, growth: 6.5, angle: 45, from: 0.03, to: 0.08 },
               { x: 95, y: -5, r: 32, dmg: 14, base: 330, growth: 6, angle: -55, from: 0.07, to: 0.12 }],  // spike
    wind: pose({ lean: -0.3, legA: [0.6, 1.6], legB: [-0.2, 1.0],
                 sc: { gx: -2, gy: -10, pitch: 2.4, yaw: -0.2, n: [0, 0, 1], hands: 2 } }),
    strike: pose({ lean: 0.55, legA: [0.9, 1.4], legB: [-0.4, 0.9],
                   sc: { gx: 22, gy: 14, pitch: -0.9, yaw: 0.15, n: [0, 0, 1], hands: 2 } }) },

  // Back: Backhand Reap - a flat swing that comes round past the camera to BEHIND him
  bairR: { name: 'Backhand Reap', startup: 0.13, active: 0.14, endlag: 0.24, landLag: 0.16, sweep: true,
    hitboxes: [{ x: -60, y: -55, r: 32, dmg: 14, base: 430, growth: 7, angle: 150, from: 0.04, to: 0.14 },
               { x: -110, y: -50, r: 32, dmg: 14, base: 430, growth: 7, angle: 150, from: 0.04, to: 0.14 },
               { x: -25, y: -55, r: 26, dmg: 14, base: 430, growth: 7, angle: 150, from: 0.04, to: 0.14 }],
    wind: pose({ lean: 0.3, legA: [0.9, 1.7], legB: [0.3, 1.4],
                 sc: { gx: 18, gy: 10, pitch: 0.1, yaw: -0.4, n: [0, -1, 0], hands: 2 } }),
    strike: pose({ lean: -0.35, legA: [0.3, 1.2], legB: [0.8, 1.6],
                   sc: { gx: -8, gy: 10, pitch: 0.1, yaw: 3.4, n: [0, -1, 0], hands: 2 } }) },

  // Down: Grave Drop - raises the scythe, then plunges it straight down and DIVES with it (spikes)
  dairR: { name: 'Grave Drop', startup: 0.14, active: 0.2, endlag: 0.2, landLag: 0.22, sweep: true,
    hitboxes: [{ x: 10, y: 22, r: 34, dmg: 12, base: 320, growth: 5.5, angle: -75 },
               { x: 32, y: -12, r: 28, dmg: 12, base: 320, growth: 5.5, angle: -75 }],
    wind: pose({ lean: -0.1, bob: 4, legA: [0.5, 1.2], legB: [0.2, 1.0],
                 sc: { gx: 4, gy: -18, pitch: 1.5, yaw: 0.1, n: [0, 0, 1], hands: 2 } }),
    strike: pose({ lean: 0.2, bob: 6, legA: [0.2, 0.4], legB: [-0.1, 0.3],
                   sc: { gx: 10, gy: 26, pitch: -1.45, yaw: 0.1, n: [0, 0, 1], hands: 2 } }),
    fire(f) { f.vy = 1150; f.vx *= 0.3; } },

  // ---------- SCYTHE (K): slow, long reach, heavy ----------
  // "sc" = how the scythe is held (see scytheGeom). "sweep" = the swing travels in a real arc from
  // the wind-up to the finish. n: [0,0,1] = swing in the screen plane (overhead), [0,1,0] = flat
  // horizontal swing that goes AROUND his body (passes in front of / behind him - the 2.5D part).
  // 3-HIT SCYTHE COMBO: keep pressing K.  Horizontal Slash -> Reaping Pull -> Diagonal Cleave (finisher)
  // It flows as one motion: each hit starts exactly where the last one ended, and he steps forward each time.
  // 1) Horizontal Slash: from the shoulders, the scythe sweeps flat around in front of him at chest height.
  // (snappier: faster to come out and to recover. Every swing plays the sword slash sound.)
  neutralRanged: { name: 'Horizontal Slash', startup: 0.08, active: 0.1, endlag: 0.16, landLag: 0.1,
    sweep: true, combo: 'scythe2', lunge: 380, lungeFriction: 0.6, fire() { sfx.slash(); },
    hitboxes: [{ x: 22, y: -60, r: 28, dmg: 6, base: 150, growth: 0.5, angle: 55 },   // point-blank (the shaft)
               { x: 60, y: -60, r: 32, dmg: 6, base: 150, growth: 0.5, angle: 55 },
               { x: 108, y: -56, r: 32, dmg: 6, base: 150, growth: 0.5, angle: 55 }],
    wind: pose({ lean: -0.2, bob: -6, legA: [0.7, 0.6], legB: [-0.65, 0.3],
                 sc: { gx: 0, gy: 2, pitch: 0.15, yaw: 2.7, n: [0, 1, 0], hands: 2 } }),
    strike: pose({ lean: 0.35, bob: -9, legA: [0.9, 0.7], legB: [-0.8, 0.2],
                   sc: { gx: 20, gy: 8, pitch: 0.1, yaw: -0.7, n: [0, 1, 0], hands: 2 } }) },

  // 2) Reaping Pull: the scythe comes back the other way at waist height, the hooked blade pulling
  //    through like a real reaping cut. His feet switch as he steps through.
  scythe2: { name: 'Reaping Pull', startup: 0.045, active: 0.1, endlag: 0.16, landLag: 0.1,
    sweep: true, combo: 'scythe3', lunge: 340, lungeFriction: 0.6, fire() { sfx.slash(); },
    hitboxes: [{ x: 20, y: -46, r: 28, dmg: 6, base: 120, growth: 0.3, angle: 40 },   // point-blank
               { x: 55, y: -42, r: 32, dmg: 6, base: 120, growth: 0.3, angle: 40 },
               { x: 102, y: -40, r: 32, dmg: 6, base: 120, growth: 0.3, angle: 40 }],
    wind: pose({ lean: 0.35, bob: -9, legA: [0.9, 0.7], legB: [-0.8, 0.2],
                 sc: { gx: 20, gy: 10, pitch: 0.0, yaw: -0.8, n: [0, 1, 0], hands: 2 } }),
    strike: pose({ lean: -0.1, bob: -8, legA: [-0.55, 0.3], legB: [0.85, 0.75],
                   sc: { gx: 2, gy: 16, pitch: -0.15, yaw: 2.6, n: [0, 1, 0], hands: 2 } }) },

  // 3) Diagonal Cleave: lifts the scythe up behind him and brings it down diagonally across his body.
  //    Hold K on this press to charge it.
  scythe3: { name: 'Diagonal Cleave', startup: 0.08, active: 0.12, endlag: 0.26, charge: true, landLag: 0.12,
    sweep: true, lunge: 650, lungeFriction: 0.6, fire() { sfx.slash(1.15); },
    hitboxes: [{ x: 40, y: -125, r: 32, dmg: 14, base: 420, growth: 6.5, angle: 45, from: 0, to: 0.05 },
               { x: 95, y: -85, r: 34, dmg: 14, base: 420, growth: 6.5, angle: 45, from: 0.03, to: 0.1 },
               { x: 110, y: -30, r: 34, dmg: 14, base: 420, growth: 6.5, angle: 45, from: 0.07, to: 0.14 },
               { x: 85, y: -60, r: 44, dmg: 14, base: 420, growth: 6.5, angle: 45 },    // wide catch zone
               { x: 22, y: -70, r: 32, dmg: 14, base: 420, growth: 6.5, angle: 45, from: 0.04, to: 0.14 }], // point-blank
    wind: pose({ lean: -0.25, bob: -5, legA: [-0.5, 0.3], legB: [0.8, 0.7],
                 sc: { gx: -2, gy: -12, pitch: 2.3, yaw: 0.9, n: [0, 0.51, 0.86], hands: 2 } }),
    strike: pose({ lean: 0.5, bob: -11, legA: [1.0, 0.8], legB: [-0.85, 0.15],
                   sc: { gx: 22, gy: 16, pitch: -0.6, yaw: -0.6, n: [0, 0.51, 0.86], hands: 2 } }) },

  // Side K: REAPER'S TOSS - he rears back and hurls the scythe. The wind-up is fast now (snappy startup),
  // so the throw comes out quickly. It spins across the stage, hits hard, then drops and sticks where it lands.
  // He's bare-handed until he walks over and picks it back up with K. (See THROWN SCYTHE below.)
  sideRanged: { name: "Reaper's Toss", startup: 0.12, active: 0.06, endlag: 0.34, landLag: 0.16, throwScythe: true,
    wind: pose({ lean: -0.45, bob: -8, legA: [0.85, 0.8], legB: [-0.7, 0.2],
                 sc: { gx: -8, gy: -20, pitch: 2.6, yaw: 0.2, n: [0, 0, 1], hands: 2 } }),                 // reared back over his head
    strike: pose({ lean: 0.6, bob: -12, legA: [1.1, 0.6], legB: [-1.0, 0.1], armA: [1.6, 0], armB: [1.3, -0.2],
                   sc: { gx: 24, gy: 0, pitch: 0.2, yaw: 0.1, n: [0, 0, 1], hands: 2 } }),                  // follow-through
    fire(f) { throwScythe(f); } },

  // Harvest Spin: scythe whirls around him horizontally and carries him upward (his recovery)
  upRanged: { name: 'Harvest Spin', startup: 0.1, active: 0.3, endlag: 0.3, landLag: 0.16, spinScythe: true,
    hitboxes: [{ x: 0, y: -60, r: 58, dmg: 4, base: 1000, growth: 0, angle: 90, from: 0, to: 0.08, group: 0 },   // drags them up with him
               { x: 0, y: -60, r: 58, dmg: 4, base: 700, growth: 0, angle: 90, from: 0.1, to: 0.18, group: 1 },
               { x: 0, y: -66, r: 60, dmg: 7, base: 390, growth: 5, angle: 80, from: 0.2, to: 0.3, group: 2 }],
    wind: pose({ bob: -10, legA: [0.75, 1.5], legB: [0.55, 1.3],
                 sc: { gx: 6, gy: 10, pitch: 0.3, yaw: 0, n: [0, 1, 0], hands: 2 } }),
    strike: pose({ legA: [0.3, 0.6], legB: [-0.2, 0.3],
                   sc: { gx: 4, gy: -22, pitch: 0.15, yaw: 0, n: [0, 1, 0], hands: 2 } }),
    fire(f, mult, c, a) {
      if (!f.upSpecialUsed) {
        f.upSpecialUsed = true;
        f.vy = -1300; f.vx *= 0.5;
        f.ground = false; f.y -= 2;
        a.air = true;
      }
    } },

  // Reaper Whirl: a full 360 spin - his whole body turns with the scythe held straight out at waist height.
  // Hits everything around him. "turn" = his body visibly turns with the scythe (back to the camera halfway).
  downRanged: { name: 'Reaper Whirl', startup: 0.2, active: 0.24, endlag: 0.34, charge: true, landLag: 0.14,
    sweep: true, linear: true, turn: true,
    hitboxes: [{ x: 45, y: -40, r: 30, dmg: 14, base: 400, growth: 6.5, angle: 35 },
               { x: 85, y: -40, r: 32, dmg: 14, base: 400, growth: 6.5, angle: 35 },
               { x: 125, y: -38, r: 30, dmg: 14, base: 400, growth: 6.5, angle: 35 },
               { x: -45, y: -40, r: 30, dmg: 14, base: 400, growth: 6.5, angle: 145 },
               { x: -85, y: -40, r: 32, dmg: 14, base: 400, growth: 6.5, angle: 145 },
               { x: -125, y: -38, r: 30, dmg: 14, base: 400, growth: 6.5, angle: 145 }],
    // Wind-up: coiled, scythe pulled across toward the camera, ready to unwind
    wind: pose({ bob: -12, lean: 0.35, legA: [0.85, 1.1], legB: [-0.7, 0.5],
                 sc: { gx: 10, gy: 16, pitch: -0.1, yaw: 1.2, n: [0, 1, 0], hands: 2 } }),
    // One full turn: arms out, scythe extended, blade leading all the way around
    strike: pose({ bob: -10, lean: 0.1, legA: [0.6, 0.7], legB: [-0.6, 0.5],
                   sc: { gx: 18, gy: 14, pitch: -0.12, yaw: 1.2 - Math.PI * 2, n: [0, 1, 0], hands: 2 } }),
    fire(f) {     // dust kicked up in a ring as he starts spinning
      dust(f.x - 30, f.y, 10, 2); dust(f.x + 30, f.y, 10, 2);
      ring(f.x, f.y); shake = Math.max(shake, 4);
    } },
};

// =====================================================================
//  LANCE - one-armed ki fighter (Future Gohan style)
//  Only has ONE arm (armA). J = martial arts. K = ki: charged Kamehameha beam, Destructo Disc boomerang.
//  Passive: ki hits MARK the opponent; his next Z vanish teleports right behind them.
//  Special: FLY DASH - double-tap a direction to rocket at the opponent (strong, but punishable on a miss).
// =====================================================================
// LANCE'S CRESCENT FLIP KICK (up J, ground AND air): a backflip, his foot slashing up from in front of him, straight over
// his head and round behind - a JUGGLER: it sends them STRAIGHT UP, not too far, so he can follow them up. On the ground
// he springs up with it. Three hitboxes along the arc (front > overhead > behind), and it can only hit each of them once.
function makeLanceFlipKick(ground) {
  const H = (x, y, r, from, to) => ({ x, y, r, dmg: 9, base: 580, growth: 2.8, angle: 88, from, to, group: 0 });   // (high base, low growth: the same pop up at any %, so he can follow)
  return { name: 'Crescent Flip Kick', startup: ground ? 0.08 : 0.07, active: 0.2, endlag: 0.18, landLag: 0.1,
    flip: true, flipDir: -1, ...(ground ? { hop: 470 } : {}),
    hitboxes: [H(30, -84, 32, 0, 0.08), H(6, -128, 42, 0.04, 0.16), H(-24, -104, 32, 0.12, 0.2)],
    wind: pose({ bob: ground ? 8 : 0, lean: 0.25, legA: [0.9, 1.6], legB: [0.5, 1.3], armA: [0.6, -1.4], armB: [0.3, -1.4] }),
    strike: pose({ lean: -0.35, legA: [2.95, 0], legB: [0.6, 1.5], armA: [-1.3, 0], armB: [-1.7, 0] }) };
}
// ---------------- LANCE'S KICK STRING (neutral J x9) ----------------
// Hwoarang's juggle: every hit carries BOTH of them higher (LSTR.climb: how far off the floor he is after each one), him floating
// right along with whoever he's kicking - whatever their weight or damage, so the whole string connects - until the axe kick
// brings the two of them crashing down together. f.lstr = the climb he's on: { y: the floor it started from, top, at, t: who }
const LSTR = { chase: 1050, reach: 360, creep: 380, gap: 62, aura: '#8f8bff', fire: ['#ff8a2c', '#ffd23f', '#ffffff'],
  climb: [0, 24, 52, 84, 120, 158, 200, 250, 290], over: 30, hold: 0.5, dive: 1700,
  crash: { dmg: 2.6, base: 580, growth: 1.3, angle: 58 } };
function lstrFx(f, t, big) {
  const x = f.x + f.face * 58, y = t.y - 58;
  burst(x, y, LSTR.fire, big ? 26 : 12, f.face > 0 ? 0 : Math.PI, 0.9, big ? 760 : 460, { grav: -120 });
  if (big) { ring(x, y); shake = Math.max(shake, 10); hitstop = Math.max(hitstop, big); particles.push({ x, y, vx: 0, vy: 0, life: 0.12, max: 0.12, r: 30, type: 'impact' }); }
}
function lstrHit(n, vx, stun, big) {
  return (f, t, a, h, clean) => {
    lstrFx(f, t, a.powered ? 0.12 : big);
    if (a.powered || !clean || t.action.crit) return;                // (the CHARGED kick keeps its own big launch; or blocked, armored, already sent flying)
    const L = f.lstr, y0 = L ? L.y : f.y, up = t.y - (y0 - LSTR.climb[n] - LSTR.over), gap = (t.x - f.x) * f.face;
    const room = ((f.face > 0 ? STAGE.x + STAGE.w : STAGE.x) - t.x) * f.face;   // (near the end of the stage they're not carried on out past it)
    t.vx = f.face * Math.min(vx + clamp(LSTR.gap - gap, 0, 50) * 7, Math.max(0, room - 20) * 3);
    t.vy = -Math.max(90, Math.sqrt(2 * GRAVITY * Math.max(0, up))); t.ground = false;
    t.action.dur = Math.max(t.action.dur, stun);
    f.lstr = { y: y0, top: LSTR.climb[n], at: time, t };
  };
}
// every step of the string: floating up to his height and staying in kicking range. Gives back true while he's up there
function lstrFloat(f, a) {
  if (a.key === 'str1' && !a.hit.size) f.lstr = null;                // (a new string)
  const L = f.lstr; if (!L || a.powered) return false;
  if (time - L.at > LSTR.hold) { f.lstr = null; return false; }      // (stopped kicking: he drops)
  f.dropTimer = Math.max(f.dropTimer || 0, 0.05);
  f.vy = clamp((L.y - L.top - f.y) * 12, -900, 260);
  if (f.vy < 0 && f.ground) { f.ground = false; f.onPlatform = null; f.y -= 2; }
  const t = L.t, live = t && t.action && t.action.type === 'hitstun' && !(t.respawnTimer > 0);
  f.vx = live ? f.face * clamp(((t.x - f.x) * f.face - LSTR.gap) * 20, -160, LSTR.chase) : f.vx * 0.9;
  lstrStay(f);
  return true;
}
function lstrStay(f) {                                               // (never out past the end of the stage)
  const edge = f.face > 0 ? STAGE.x + STAGE.w - 16 : STAGE.x + 16;
  if ((edge - f.x) * f.face < 24 && f.vx * f.face > 0) f.vx = 0;
}
const lstrStep = (f, a) => { lstrFloat(f, a); return false; };
// the dash in, when he's still on the floor (they blocked it, or he missed): straight at whoever's in front of him
function lstrChase(f, a) {
  if (lstrFloat(f, a) || a.phase === 'end' || a.hit.size || !f.ground) return false;
  let gap = null;
  for (const t of fighters) {
    if (t === f || allies(f, t) || t.dead || t.respawnTimer > 0 || Math.abs(t.y - f.y) > 190) continue;
    const d = (t.x - f.x) * f.face; if (d > -20 && d < LSTR.reach && (gap === null || d < gap)) gap = d;
  }
  f.vx = f.face * (gap === null ? LSTR.creep : gap > LSTR.gap ? LSTR.chase : 0);
  if (!f.onPlatform) lstrStay(f);
  return false;
}
function lstrAura(f, a, dt) {                                        // the 6th + 7th hits: his aura flares up round him
  a.ghostT = (a.ghostT || 0) - dt;
  if (a.phase !== 'end' && a.ghostT <= 0) { a.ghostT = 0.03; ghosts.push({ fig: figureOf(f), life: 0.16, max: 0.16, color: LSTR.aura }); }
  return lstrStep(f, a);
}
// THE AXE KICK: once it lands they're stuck on the end of his heel, and the two of them come down like a rock
function lstrDive(f, a, dt) {
  const D = a.dive;
  if (!D) { lstrFloat(f, a); return false; }
  if (a.phase !== 'active') return false;
  D.time += dt; a.t = Math.min(a.t, 0.07);                           // (the kick stays out till they hit the floor)
  a.poseOverride = { ...a.move.strike };
  const t = D.t, live = t.action && t.action.type === 'hitstun' && !(t.respawnTimer > 0), land = D.time > dt * 1.5 && f.ground;
  if (land || D.time > 0.9) {
    a.phase = 'end'; a.t = 0; a.dive = null; a.poseOverride = null; f.lstr = null; f.vx = 0;
    if (!land) return false;
    const x = f.x + f.face * 44;
    if (live) { t.x = x; t.y = f.y; t.vx = t.vy = 0; }
    fxHit(f, a, x, f.y - 26, 62, LSTR.crash, f.face, 'crash');
    dust(x - 26, f.y, 14, 2.4); dust(x + 26, f.y, 14, 2.4); ring(x, f.y - 6); burst(x, f.y - 12, LSTR.fire, 34, -Math.PI / 2, 1.2, 760, { grav: -200 });
    cracks.push({ x, y: f.y, life: 3, max: 3, seed: Math.random() * 1000, size: 1.1 });
    shake = Math.max(shake, 18); hitstop = Math.max(hitstop, 0.13); sfx.slam();
    return false;
  }
  f.vx = 0; f.vy = LSTR.dive;
  if (f.y < D.y - 30) { f.dropTimer = Math.max(f.dropTimer || 0, 0.03); if (live) t.dropTimer = Math.max(t.dropTimer || 0, 0.03); }   // (straight down through any platform between them and where it started)
  if (live) { t.x = f.x + f.face * 44; t.y = f.y - 4; t.vx = 0; t.vy = LSTR.dive; t.ground = false; t.action.t = 0; t.action.dur = Math.max(t.action.dur, 0.3); }
  a.ghostT = (a.ghostT || 0) - dt;
  if (a.ghostT <= 0) { a.ghostT = 0.018; ghosts.push({ fig: figureOf(f), life: 0.18, max: 0.18, color: '#ff8a2c' }); }
  return false;
}

const LANCE_MOVES = {
  // PERFECT BLOCK COUNTER: TENMA KIAI (DBZ) - he yells and his aura EXPLODES outward from his body,
  // blasting away anyone around him (both sides). See kiaiBlast().
  counter: { name: 'Tenma Kiai', startup: 0.03, active: 0.16, endlag: 0.24,
    hitboxes: [{ x: 34, y: -50, r: 72, dmg: 8, base: 540, growth: 5, angle: 32 },
               { x: -34, y: -50, r: 72, dmg: 8, base: 540, growth: 5, angle: 148 }],
    wind: pose({ bob: -10, lean: 0.3, legA: [0.9, 0.9], legB: [-0.9, 0.3], armA: [-0.8, -2.1] }),        // coils...
    strike: pose({ bob: -6, lean: -0.3, legA: [1.0, 0.6], legB: [-1.0, 0.1], armA: [-1.9, 0.15] }),      // ...and ROARS, arm flung back
    fire(f) { kiaiBlast(f); } },

  // ---------- J on the ground: HIS KICK STRING ----------
  // Tap J nine times, both of them higher off the floor with every hit: rising kick -> spinning backfist -> spin back kick (sends
  // them off) -> flies in, hop kick -> high side kick -> aura spin kick -> aura launcher (the big one) -> flies in, gut side kick ->
  // axe kick: the two of them crash down into the floor
  // HIS KICKING FORM (k3 - only for drawing, see d3Build in 43 and the same kicks in 82): the knee comes up to his chest first, then his hips turn right over and he leans
  // off it, up on the ball of a foot that points away, so the sole or the heel goes in - and swings round to us. Left leg: we see his chest. Right leg: his back.
  str1: { name: 'Rising Blade Kick', startup: 0.045, active: 0.105, endlag: 0.17, combo: 'str2', comboAfter: 0.075, lunge: 170, lungeFriction: 0.4,
    hitboxes: [{ x: 34, y: -66, r: 25, dmg: 3, base: 120, growth: 0, angle: 80, from: 0.016, to: 0.105 }, { x: 24, y: -98, r: 18, dmg: 3, base: 120, growth: 0, angle: 80, from: 0.016, to: 0.105 }],
    wind: pose({ lean: -0.05, bob: -3, legB: [1.95, 2.5], legA: [0.05, 0.25], armA: [0.8, -1.8], k3: { fl: 1, z: 1, yw: 0.3, tw: -0.6, oB: -0.35, rB: -0.4, pv: 0.8, hl: 0.25, wa: 0.4 } }),      // knee to his chest
    strike: pose({ raw: true, lean: -0.72, bob: 2, legB: [2.62, 0], legA: [-0.14, 0.05], armA: [-1.0, -0.6], k3: { fl: 1, z: 1, yw: 0.36, tw: -0.95, rB: -0.25, pv: 1.7, hl: 0.55, wa: 0.5 } }),       // ...swung straight up through the chin
    step: lstrStep, onHit: lstrHit(1, 50, 0.5) },
  str2: { name: 'Whirling Backfist', spinBy: 0.3, startup: 0.064, active: 0.115, endlag: 0.16, combo: 'str3', comboAfter: 0.085, lunge: 200, lungeFriction: 0.4,
    hitboxes: [{ x: 40, y: -84, r: 32, dmg: 2.5, base: 120, growth: 0, angle: 70, from: 0.035, to: 0.115 }],
    wind: pose({ lean: 0.1, bob: -8, legA: [0.5, 0.6], legB: [-0.5, 0.4], armA: [0.9, -2.2], k3: { fl: 1, tw: -0.5, hl: 0.3 } }),            // turning his back to them
    strike: pose({ lean: 0.02, bob: -9, legA: [0.85, 0.75], legB: [-0.65, 0.6], armA: [1.68, 0.04], k3: { fl: 1, z: 0.6, tw: 0.85, pv: 0.3, hl: 0.35 } }),       // ...the fist whipped round
    step: lstrStep, onHit: lstrHit(2, 60, 0.45) },
  str3: { name: 'Whirling Back Kick', spinBy: 0.3, startup: 0.073, active: 0.135, endlag: 0.18, combo: 'str4', comboAfter: 0.105, lunge: 200, lungeFriction: 0.4,
    hitboxes: [{ x: 50, y: -76, r: 32, dmg: 3, base: 120, growth: 0, angle: 40, from: 0.045, to: 0.135 }],
    wind: pose({ lean: 0.08, bob: 0, legA: [1.8, 2.6], legB: [0, 0.2], armA: [0.6, -1.7], k3: { fl: 1, z: 1, yw: 0.3, tw: 1.1, oA: 0.3, rA: 1.1, pv: -1.4, hl: 0.35, wa: 0.4 } }),              // spinning, knee tucked
    strike: pose({ lean: -0.95, bob: 2, legA: [1.9, 0], legB: [-0.26, 0.15], armA: [-1.0, -0.5], k3: { fl: 1, z: 1, yw: 0.4, tw: 1.45, rA: 1.35, pv: -2.2, hl: 0.4, wa: 0.4 } }),      // ...heel driven through them
    step: lstrStep, onHit: lstrHit(3, 640, 0.62, 0.1) },
  str4: { name: 'Hop Kick', startup: 0.106, active: 0.15, endlag: 0.17, combo: 'str5', comboAfter: 0.11,
    hitboxes: [{ x: 38, y: -62, r: 34, dmg: 2.5, base: 120, growth: 0, angle: 70, from: 0.04, to: 0.15 }], step: lstrChase,
    wind: pose({ lean: 0.05, bob: 16, legA: [1.9, 2.45], legB: [0.9, 1.9], armA: [1.2, -1.5], k3: { z: 1, yw: 0.3, tw: 0.45, oA: 0.35, wa: 0.4 } }),             // off the floor, knees up
    strike: pose({ lean: -0.62, bob: 15, legB: [1.72, 0], legA: [1.55, 2.5], armA: [-0.8, -1.0], k3: { z: 1, yw: 0.5, tw: -0.8, rB: -0.2, oA: 0.5, wa: 0.6 } }),      // ...switching legs in the air
    onHit: lstrHit(4, 70, 0.45) },
  str5: { name: 'High Side Kick', startup: 0.049, active: 0.115, endlag: 0.16, combo: 'str6', comboAfter: 0.085, lunge: 180, lungeFriction: 0.4,
    hitboxes: [{ x: 48, y: -84, r: 32, dmg: 2.5, base: 120, growth: 0, angle: 70, from: 0.035, to: 0.115 }],
    wind: pose({ lean: -0.2, bob: 1, legA: [2.05, 2.5], legB: [-0.02, 0.12], armA: [0.5, -1.7], k3: { fl: 1, z: 1, yw: 0.3, tw: 1.0, oA: 0.35, rA: 0.9, pv: -1.2, hl: 0.35, wa: 0.4 } }),
    strike: pose({ lean: -0.95, bob: 3, legA: [2.08, 0], legB: [-0.22, 0.08], armA: [-1.2, -0.5], k3: { fl: 1, z: 1, yw: 0.4, tw: 1.4, rA: 1.1, pv: -2.0, hl: 0.55, wa: 0.5 } }),
    step: lstrStep, onHit: lstrHit(5, 60, 0.45) },
  str6: { name: 'Aura Whirl Kick', spinBy: 0.3, startup: 0.079, active: 0.115, endlag: 0.16, combo: 'str7', comboAfter: 0.085, lunge: 190, lungeFriction: 0.4,
    hitboxes: [{ x: 44, y: -78, r: 34, dmg: 2.5, base: 120, growth: 0, angle: 70, from: 0.035, to: 0.115 }],
    wind: pose({ lean: 0, bob: 8, legB: [1.85, 2.45], legA: [-0.05, 0.35], armA: [1.9, -0.9], k3: { z: 1, yw: 0.15, tw: -0.8, oB: -0.5, rB: -0.9, wa: 0.5 } }),             // the aura lights up as he turns
    strike: pose({ lean: -0.78, bob: 6, legB: [1.88, 0], legA: [-0.3, 0.5], armA: [-1.4, -0.3], k3: { z: 1, yw: 0.3, tw: -1.25, rB: -1.1, pB: 0.35, pv: 1.9, wa: 0.6 } }),
    step(f, a, dt) { if (!a.lit) { a.lit = true; ring(f.x, f.y - 55); burst(f.x, f.y - 50, [LSTR.aura, '#ffffff'], 16, 0, Math.PI, 420, { grav: -200 }); } return lstrAura(f, a, dt); },
    onHit: lstrHit(6, 50, 0.48) },
  str7: { name: 'Aura Whirl Launcher', spinBy: 0.3, startup: 0.09, active: 0.16, endlag: 0.2, combo: 'str8', comboAfter: 0.13, lunge: 210, lungeFriction: 0.4,
    hitboxes: [{ x: 50, y: -88, r: 36, dmg: 4, base: 160, growth: 0, angle: 60, from: 0.05, to: 0.16 }],
    wind: pose({ lean: 0.1, bob: -4, legA: [1.95, 2.55], legB: [-0.05, 0.35], armA: [0.6, -1.7], k3: { fl: 1, z: 1, yw: 0.3, tw: 0.8, oA: 0.35, rA: 0.5, pv: -1.0, hl: 0.3, wa: 0.5 } }),
    strike: pose({ lean: -1.0, bob: 3, legA: [2.26, 0], legB: [-0.26, 0.08], armA: [-1.3, -0.3], k3: { fl: 1, z: 1, yw: 0.38, tw: 1.15, rA: 0.3, pv: -2.0, hl: 0.6, wa: 0.6 } }),        // laid right back, leg locked out
    step: lstrAura, onHit: lstrHit(7, 420, 0.75, 0.2) },
  str8: { name: 'Gut Side Kick', startup: 0.123, active: 0.165, endlag: 0.19, combo: 'str9', comboAfter: 0.125,
    hitboxes: [{ x: 48, y: -56, r: 36, dmg: 3, base: 140, growth: 0, angle: 40, from: 0.045, to: 0.165 }], step: lstrChase,
    wind: pose({ lean: 0.12, bob: -4, legA: [1.85, 2.5], legB: [-0.4, 0.4], armA: [0.8, -1.6], k3: { fl: 1, z: 1, yw: 0.3, tw: 1.0, oA: 0.3, rA: 1.0, pv: -1.0, hl: 0.35, wa: 0.4 } }),            // running in, knee coming up
    strike: pose({ lean: -0.95, bob: 0, legA: [1.74, 0], legB: [-0.32, 0.3], armA: [-0.9, -0.5], k3: { fl: 1, z: 1, yw: 0.4, tw: 1.45, rA: 1.35, pv: -2.2, hl: 0.4, wa: 0.4 } }),
    onHit: lstrHit(8, 110, 0.6, 0.16) },
  str9: { name: 'Axe Kick Finish', startup: 0.13, active: 0.12, endlag: 0.26, sweep: true, fastFall: true, lunge: 220, lungeFriction: 0.4, hitstunBonus: 0.12,
    hitboxes: [{ x: 40, y: -40, r: 38, dmg: 1.5, base: 200, growth: 0, angle: 80, from: 0.04, to: 0.12 }],
    wind: pose({ lean: -0.45, bob: 3, legA: [2.9, 0.02], legB: [-0.1, 0.05], armA: [-0.9, -0.6], k3: { fl: 1, z: 1, yw: 0.3, tw: 0.6, pv: -1.4, hl: 0.6, wa: 0.5 } }),        // leg straight up over his head...
    strike: pose({ lean: 0.2, bob: -8, legA: [0.95, 0.03], legB: [-0.5, 0.35], armA: [-1.4, 0.2], k3: { fl: 1, z: 1, yw: 0.3, tw: 0.5, pA: -0.25, pv: -0.9, hl: 0.4, wa: 0.4 } }),         // ...and brought down through them
    step: lstrDive,
    onHit(f, t, a, h, clean) {
      lstrFx(f, t, 0.1);
      if (clean && !t.action.crit && !a.dive) a.dive = { t, time: 0, y: f.lstr ? f.lstr.y : f.y };
    } },

  // ---------- his OLD J string (one arm + switch kicks) - not on a button any more, but the intros and ultimates use its poses ----------
  // Tap J six times: straight punch -> backfist -> left kick -> (switch) right kick -> body hook -> ki palm blast
  jab: { name: 'Straight Punch', startup: 0.04, active: 0.05, endlag: 0.14, combo: 'jab2',
    hitboxes: [{ x: 40, y: -66, r: 17, dmg: 3, base: 110, growth: 0.4, angle: 50 }],
    wind: pose({ armA: [0.7, -1.9], lean: -0.05, legA: [0.4, 0.3], legB: [-0.4, 0.2] }),
    strike: pose({ armA: [1.6, 0], lean: 0.25, legA: [0.5, 0.4], legB: [-0.5, 0.1] }) },
  jab2: { name: 'Backfist', startup: 0.04, active: 0.05, endlag: 0.14, combo: 'kick1',
    hitboxes: [{ x: 40, y: -72, r: 18, dmg: 3, base: 120, growth: 0.4, angle: 55 }],
    wind: pose({ armA: [0.2, -2.3], lean: 0.1, spin: 0.15, legA: [0.45, 0.4], legB: [-0.45, 0.2] }),
    strike: pose({ armA: [1.8, 0.35], lean: 0.3, legA: [0.55, 0.4], legB: [-0.5, 0.1] }) },
  // 3rd + 4th hits: two kicks, switching legs - back (left) leg snaps a roundhouse into the ribs, then he hops
  // and switches feet and the front (right) leg whips up to the head
  kick1: { name: 'Switch Kick (Left)', startup: 0.045, active: 0.05, endlag: 0.14, combo: 'kick2', lunge: 120, lungeFriction: 0.4,
    hitboxes: [{ x: 46, y: -64, r: 21, dmg: 3, base: 120, growth: 0.4, angle: 52 }],
    wind: pose({ bob: 2, lean: -0.15, legB: [1.5, 2.1], legA: [0.1, 0.2], armA: [-0.5, -1.6] }),           // left knee chambered
    strike: pose({ bob: 2, lean: -0.45, legB: [1.95, 0.05], legA: [-0.1, 0.15], armA: [-0.9, -1.2] }) },    // left shin snapped out
  kick2: { name: 'Switch Kick (Right)', startup: 0.045, active: 0.05, endlag: 0.14, combo: 'jab3', lunge: 120, lungeFriction: 0.4,
    hitboxes: [{ x: 46, y: -82, r: 21, dmg: 3, base: 120, growth: 0.4, angle: 55 }],
    wind: pose({ bob: 5, lean: -0.15, legA: [1.7, 2.2], legB: [0.15, 0.25], armA: [-0.4, -1.7] }),          // switch-hop: right knee up
    strike: pose({ bob: 2, lean: -0.6, legA: [2.45, 0.05], legB: [-0.1, 0.1], armA: [-1.1, -0.8] }) },      // right foot to the head
  // 5th hit: dips low and digs a hook into the body, stepping in so the finisher connects
  jab3: { name: 'Body Hook', startup: 0.05, active: 0.05, endlag: 0.15, combo: 'jab4', lunge: 160, lungeFriction: 0.4,
    hitboxes: [{ x: 38, y: -52, r: 19, dmg: 3, base: 120, growth: 0.4, angle: 50 }],
    wind: pose({ bob: -10, armA: [-0.5, -1.8], lean: 0.3, spin: -0.15, legA: [0.75, 0.9], legB: [-0.6, 0.3] }),
    strike: pose({ bob: -10, armA: [1.25, -0.9], lean: 0.4, spin: 0.15, legA: [0.8, 0.9], legB: [-0.65, 0.2] }) },
  // 4th hit (finisher): open palm thrust that explodes with ki and blasts them away
  // 6th hit (finisher): KI BURST - his aura pops out all round him and SHOVES them away (both sides). Light damage
  // and low knockback growth, so it only pushes them to a spot he can dash / fly-dash after and keep the combo going.
  jab4: { name: 'Ki Burst', startup: 0.07, active: 0.08, endlag: 0.2, hitstunBonus: 0.18,
    hitboxes: [{ x: 30, y: -56, r: 54, dmg: 4, base: 640, growth: 1.2, angle: 42 },
               { x: -30, y: -56, r: 54, dmg: 4, base: 640, growth: 1.2, angle: 138 }],
    wind: pose({ bob: -10, armA: [-0.8, -2.1], lean: 0.3, legA: [0.9, 0.9], legB: [-0.9, 0.3] }),       // coils up
    strike: pose({ bob: -4, armA: [-1.9, 0.15], lean: -0.25, legA: [1.0, 0.6], legB: [-1.0, 0.1] }),    // arm flung back, aura bursts
    fire(f) {
      ring(f.x, f.y - 56); shake = Math.max(shake, 6);
      burst(f.x, f.y - 56, [kiColor(f), '#ffffff'], 30, 0, Math.PI, 620, { grav: 0 });
      sfx.blast();
    } },
  // Side: SHURIKEN KICK (Ryu/Ken hurricane kick) - see makeShurikenKick below. Same move in the air (fair).
  sideGround: makeShurikenKick(false),
  // Up J: KI SCATTER - his hand points up at the NEAREST opponent ABOVE him and fires a rapid STREAM of small ki blasts at
  // them, all in one straight line (nobody above him: straight up). The aim is locked the moment the stream starts.
  upGround: makeLanceFlipKick(true),                                // CRESCENT FLIP KICK (up J): see makeLanceFlipKick
  // Down (on the ground): SOLAR FLARE (Tien / Krillin) - hand flat to his face, then a BLINDING flash: a small white
  // sphere of light bursts out all round him. Anyone caught in it is blinded - stuck in hitstun right where they stand
  // (no knockback at all), wide open for his follow-up. (The spike stays in the air: down air is still his Meteor Fist.)
  downGround: { name: 'Solar Flare', startup: 0.16, active: 0.1, endlag: 0.28, hitstunBonus: 1.1, impactOnHit: true,
    hitboxes: [{ x: 0, y: -52, r: 78, dmg: 2, base: 0, growth: 0, angle: 90, noStop: true }],
    wind: pose({ bob: -6, lean: -0.05, legA: [0.45, 0.3], legB: [-0.4, 0.2], armA: [2.3, -2.1] }),              // hand flat over his eyes...
    strike: pose({ bob: -10, lean: -0.25, legA: [0.6, 0.4], legB: [-0.6, 0.3], armA: [2.7, 0.2] }),            // ...and thrown wide: FLASH
    fire(f) { solarFlare(f); } },

  // RUNNING ATTACK (press J while running): CARTWHEEL KICK - the run carries him straight into a cartwheel: his one
  // hand plants on the floor as he goes over, legs split wide and whipping round - TWO full cartwheels. Three hits: the
  // first two legs catch them and carry them along, the last one sends them flying (with a shake and a dust blast).
  dashAttack: { name: 'Cartwheel Kick', startup: 0.06, active: 0.5, endlag: 0.2, landLag: 0.1,
    lunge: 820, lungeFriction: 0.26, flip: true, flipTurns: 2,     // (stays on the floor: both cartwheels play out, carrying him along)
    hitboxes: [{ x: 10, y: -50, r: 52, dmg: 3, base: 150, growth: 0, angle: 75, from: 0, to: 0.16, group: 0 },
               { x: 14, y: -50, r: 54, dmg: 3, base: 150, growth: 0, angle: 75, from: 0.17, to: 0.33, group: 1 },
               { x: 20, y: -50, r: 58, dmg: 7, base: 440, growth: 5.4, angle: 45, from: 0.34, to: 0.5, group: 2 }],
    onHit(f, t, a, h) { if (h && h.group === 2) { shake = Math.max(shake, 9); dust(t.x, t.y, 12, 2); } },
    wind: pose({ lean: 0.45, bob: -10, legA: [1.0, 1.0], legB: [-0.5, 0.4], armA: [1.3, -0.3] }),            // diving into it, hand out
    strike: pose({ lean: 0, bob: 6, legA: [1.25, 0.05], legB: [-1.25, 0.05], armA: [3.1, 0] }),               // legs split wide, hand reaching for the floor (upside down mid-turn)
    fire(f) { dust(f.x, f.y, 10, 1.6); sfx.whoosh(true); } },
  // (his old running attack, kept: the flying kicks in IT'S MY TURN use its pose)
  highKick: { name: 'Running High Kick', startup: 0.07, active: 0.12, endlag: 0.22, landLag: 0.1,
    lunge: 680, lungeFriction: 0.4, hop: 260,
    hitboxes: [{ x: 48, y: -84, r: 24, dmg: 10, base: 400, growth: 5.5, angle: 55 },
               { x: 26, y: -66, r: 18, dmg: 10, base: 400, growth: 5.5, angle: 55 }],
    wind: pose({ lean: 0.2, bob: -8, legA: [1.7, 2.1], legB: [-0.6, 0.4], armA: [-1.6, -0.3] }),       // knee chambered high
    strike: pose({ lean: -0.4, bob: 0, legA: [2.45, 0.05], legB: [-0.5, 0.3], armA: [-1.9, 0.1] }),    // leg snapped up to the face
    fire(f) { dust(f.x, f.y, 8, 1.4); } },

  // ---------- J in the air: arm strikes ----------
  // Spinning Backfist: arm sweeps all the way round him
  // 3 hits: front -> back -> front, the last one launches
  // Neutral air: AURA BURST - crowd control. His aura blows out all round him: it hits everyone close by on EVERY side
  // (front, back, above, below), STUNS them for a moment and knocks them away from him. Light damage.
  nair: { name: 'Aura Burst', startup: 0.08, active: 0.1, endlag: 0.2, landLag: 0.1, hitstunBonus: 0.25, auraBurst: true,
    // (radial: one big sphere round him - each one it catches is blasted straight AWAY from him, whichever side they're on)
    radial: true,
    hitboxes: [{ x: 0, y: -56, r: 84, dmg: 5, base: 470, growth: 2.6, angle: 45 }],
    wind: pose({ armA: [-0.8, -2.1], lean: 0.3, legA: [1.2, 1.9], legB: [0.8, 1.7] }),        // curls up, gathering it
    strike: pose({ armA: [-1.9, 0.15], lean: -0.25, legA: [0.5, 0.2], legB: [-0.5, 0.2] }),   // ...and blows it out, limbs flung wide
    fire(f) {
      ring(f.x, f.y - 56); ring(f.x, f.y - 56);
      for (let k = 0; k < 3; k++) auraWaves.push({ x: f.x, y: f.y - 56, t: -k * 0.06, dur: 0.4, max: 150 + k * 40, color: kiColorNow(f) });   // the DBZ aura blowing out
      burst(f.x, f.y - 56, [kiColorNow(f), '#ffffff'], 44, 0, Math.PI, 760, { grav: 0 });
      for (let k = 0; k < 5; k++) bolt(f.x, f.y - 56, Math.random() * Math.PI * 2, 90, 0.12, kiColor(f));
      shake = Math.max(shake, 8); sfx.blast();
    } },
  // Side air (either way - he turns to face the side you hold): FLYING SCISSOR KICK - he lunges forward, one leg
  // scissors UP through them, then the other snaps DOWN across it. The first hit holds them, the second sends them.
  fair: { name: 'Scissor Kick', startup: 0.07, active: 0.2, endlag: 0.18, landLag: 0.1, turnAir: true,
    hitboxes: [{ x: 40, y: -58, r: 30, dmg: 4, base: 200, growth: 0, angle: 70, from: 0, to: 0.08, group: 0 },
               { x: 44, y: -52, r: 34, dmg: 7, base: 400, growth: 5, angle: 40, from: 0.1, to: 0.2, group: 1 }],
    wind: pose({ lean: 0.25, legA: [0.3, 1.4], legB: [1.2, 1.6], armA: [-1.3, -0.4] }),                     // both legs coiled
    strike: pose({ lean: -0.35, legA: [2.3, 0.04], legB: [0.6, 0.1], armA: [-1.5, 0.2] }),                  // front leg scissored UP
    strike2: pose({ lean: 0.3, legA: [0.9, 0.1], legB: [2.0, 0.04], armA: [-1.6, 0.3] }), strike2At: 0.1,   // ...back leg snaps DOWN across it
    fire(f) { f.vx = f.face * 520; f.vy = Math.min(f.vy, -120); sfx.whoosh(true); } },
  shurikenAir: makeShurikenKick(true),   // (his old forward air - not used any more)
  // Backhand Chop: swings the arm straight out behind him
  bair: { name: 'Backhand Chop', startup: 0.08, active: 0.07, endlag: 0.2, landLag: 0.12,
    hitboxes: [{ x: -46, y: -66, r: 22, dmg: 12, base: 430, growth: 7, angle: 145 }],
    wind: pose({ armA: [1.4, -0.8], lean: 0.2, legA: [0.8, 1.7], legB: [0.4, 1.4] }),
    strike: pose({ armA: [-1.7, 0], lean: 0.35, legA: [0.6, 1.4], legB: [0.2, 1.1] }) },
  // Up air: CRESCENT FLIP KICK - the same backflip kick, in the air
  uair: makeLanceFlipKick(false),
  // Down air: SPINNING AXE KICK - a quick front flip that brings his heel crashing down in front of him: a SPIKE
  // (the air version of the Front Flip Axe Kick, sped up - see makeAxeKick). He hangs in the air while it's out.
  dair: (() => {
    const m = makeAxeKick(true);
    m.name = 'Spinning Axe Kick'; m.startup = 0.08; m.active = 0.2; m.endlag = 0.22; m.landLag = 0.18; m.whiffLag = 0.18;
    m.hitboxes[0].from = 0.1; m.hitboxes[0].to = 0.2; m.hitboxes[1].from = 0.12; m.hitboxes[1].to = 0.2;
    m.strike2At = 0.12;
    // bigger, earlier hitboxes so it connects reliably: the whole arc of the heel, from overhead down to his feet
    m.hitboxes[0].r = 40; m.hitboxes[1].r = 36;
    m.hitboxes.push({ x: 30, y: -76, r: 34, dmg: m.hitboxes[0].dmg, base: m.hitboxes[0].base, growth: m.hitboxes[0].growth, angle: -82, from: 0.08, to: 0.2 });
    m.hitboxes[0].from = 0.08;
    return m;
  })(),
  // (his old down air: METEOR FIST (Mario's forward air) - fist wound up behind his back, swung over the top and
  //  straight DOWN in front of him. Not used any more.)
  meteorFist: { name: 'Meteor Fist', startup: 0.16, active: 0.12, endlag: 0.24, landLag: 0.2, spike: true, impactOnHit: true,
    hitboxes: [{ x: 30, y: -66, r: 22, dmg: 9, base: 320, growth: 5, angle: 60, from: 0, to: 0.03, group: 0 },        // early: over the top
               { x: 36, y: -34, r: 28, dmg: 14, base: 460, growth: 7.2, angle: -80, from: 0.03, to: 0.08, group: 0 },  // SWEET SPOT: spike
               { x: 24, y: -6, r: 22, dmg: 8, base: 300, growth: 4.5, angle: 45, from: 0.08, to: 0.12, group: 0 }],    // late
    wind: pose({ armA: [-2.4, -0.5], lean: -0.25, legA: [0.8, 1.5], legB: [0.3, 1.2] }),              // fist cocked up behind his back
    strike: pose({ armA: [1.5, 0.05], lean: 0.35, legA: [0.75, 1.4], legB: [0.25, 1.1] }),             // swings over the top...
    strike2: pose({ armA: [0.35, 0.02], lean: 0.5, legA: [0.7, 1.3], legB: [0.2, 1.0] }), strike2At: 0.04,   // ...and straight DOWN
    fire(f) { sfx.whoosh(true); } },

  // ---------- K: KI ----------
  // KAMEHAMEHA: hold K to charge, release to fire a beam that hits repeatedly. Full charge = huge beam.
  neutralRanged: { name: 'Kamehameha', startup: 0.27, active: 0.55, endlag: 0.3, charge: true, landLag: 0.12, beam: true,
    chargeSfx: 'kame',                                                     // Kamehameha charge sound while charging
    chargeRate: 1.3,                                                       // charges 30% faster than other moves
    airHover: true,                                                        // in the air he floats while charging/firing (DBZ style)
    overcharge: true,                                                      // keep holding past full: up to 200% (double power + size)
    wind: pose({ armA: [-0.6, -1.6], lean: -0.25, bob: -8, legA: [0.7, 0.6], legB: [-0.7, 0.2] }),      // hand cupped back at the hip
    strike: pose({ armA: [1.57, 0], lean: 0.2, bob: -8, legA: [0.75, 0.6], legB: [-0.75, 0.2] }),      // thrust forward
    fire(f, mult, c, a) { spawnBeam(f, mult, c, a ? a.over || 0 : 0, a ? a.aim || 0 : 0); if (a && a.noMark) projectiles[projectiles.length - 1].noMark = true; },
    // Z VANISH WHILE CHARGING (block / dodge): he blinks away in any direction and KEEPS charging. With someone KI-MARKED,
    // it's an Instant Transmission right behind them - and the Kamehameha goes off point-blank, straight away.
    step(f, a, dt, inp) {
      // (from the moment it starts - wind-up or charge - on a fresh OR buffered block press)
      if ((a.phase === 'charge' || a.phase === 'startup') && (inp.blockTap || f.dodgeBuf > 0) && (a.vanishes || 0) < 3) {
        if (a.phase === 'startup') { a.phase = 'charge'; a.t = 0; }   // (vanishing during the wind-up drops straight into the charge)
        kameVanish(f, a, inp); return true;
      }
      // AIM IT while charging: the last direction pressed before letting go decides where it fires -
      // LEFT / RIGHT / UP on the ground, and DOWN too in the air (aim: -1 = up, 1 = down, 0 = straight ahead)
      if (a.phase === 'charge' || a.phase === 'startup') {
        if (inp.up) a.aim = -1;
        else if (inp.down && !f.ground) a.aim = 1;
        else if (inp.dir) { a.aim = 0; f.face = inp.dir; }
        if (f.ground && a.aim === 1) a.aim = 0;                 // (landed: no aiming into the floor)
      }
      if (a.phase === 'active' && a.aim) {                      // hands thrust up / down instead of forward
        a.poseOverride = a.aim < 0 ? pose({ armA: [3.0, 0.02], lean: -0.15, bob: -8, legA: [0.75, 0.6], legB: [-0.75, 0.2] })
                                   : pose({ armA: [0.15, 0.02], lean: 0.3, bob: -4, legA: [0.8, 1.2], legB: [-0.2, 0.8] });
      }
      return false;
    } },
  // DESTRUCTO DISC (Krillin's Kienzan): K + direction. He raises his hand, a spinning PURPLE disc of ki forms
  // above it, and he whips it forward. It flies out, slows, and comes back like a BOOMERANG - cutting anyone
  // on the way out AND on the way back. If it comes back into HIM, it nicks him too. One disc at a time.
  // (See DISC / spawnDisc / updateDisc.)
  sideRanged: { name: 'Destructo Disc', startup: 0.06, active: 0.34, endlag: 0.22, landLag: 0.12,
    wind: pose({ armA: [2.5, 0.3], lean: -0.05, legA: [0.5, 0.4], legB: [-0.5, 0.2] }),
    strike: pose({ armA: [3.08, 0.02], lean: -0.15, bob: -2, legA: [0.55, 0.4], legB: [-0.55, 0.2] }),      // hand straight up, the disc forming
    strike2: pose({ armA: [1.35, -0.15], lean: 0.35, bob: -4, legA: [0.85, 0.6], legB: [-0.75, 0.2] }), strike2At: 0.24,   // whips it forward
    fire(f, mult) { spawnDisc(f, mult); } },
  // Up: RISING AXE KICK - his recovery. The axe kick turned upside down: he launches upward into a flip and
  // drives his heel UP through anyone above/beside him. On hit they get carried up with him (first hit
  // launches them at about his own rising speed), then the finishing kick pops them a little higher with
  // extra hitstun - so he can keep the combo going in the air. Impact frame when it connects.
  upRanged: { name: 'Rising Axe Kick', startup: 0.08, active: 0.3, endlag: 0.26, landLag: 0.16,
    flip: true, flipTurns: 1, impactOnHit: true, hitstunBonus: 0.22,
    hitboxes: [{ x: 18, y: -60, r: 50, dmg: 3, base: 1250, growth: 0, angle: 86, from: 0, to: 0.14, group: 0 },   // carries them up
               { x: 18, y: -50, r: 52, dmg: 7, base: 920, growth: 2.7, angle: 87, from: 0.16, to: 0.3, group: 1 }],  // heel up: pop (a bit stronger than it was: 820 / 2.2)
    wind: pose({ bob: -12, lean: 0.35, legA: [0.85, 1.6], legB: [0.5, 1.3], armA: [0.4, -1.4] }),
    strike: pose({ lean: 0.1, legA: [2.9, 0.05], legB: [0.6, 1.8], armA: [-1.6, 0.2] }),            // flipping, leg locked out
    strike2: pose({ lean: -0.25, legA: [3.05, 0.02], legB: [-0.4, 0.5], armA: [-2.2, 0.2] }), strike2At: 0.16,   // heel driven straight up
    fire(f, mult, c, a) {
      if (!f.upSpecialUsed) {
        f.upSpecialUsed = true; f.vy = -1400; f.vx = f.face * 260; f.ground = false; f.y -= 2; a.air = true;
        burst(f.x, f.y, [kiColor(f), '#ffffff'], 16, -Math.PI / 2, 0.6, 500);
        sfx.whoosh(true);
      }
    } },
  // Down (on the ground): KAIOKEN - see KAIOKEN below. Toggles it on/off.
  // (instant now, and works in the air too - so down K in the air is Kaioken, not Ki Burst)
  // TAP it = Kaioken (switches the moment you let go). HOLD it on the ground = KI CHARGE (see KI_CHARGE).
  downRanged: { name: 'Kaioken', startup: 0.02, active: 0.03, endlag: 0.06,
    wind: pose({ bob: -14, lean: 0.3, armA: [-0.8, -2.1], legA: [0.95, 1.1], legB: [-0.9, 0.3] }),     // crouched, straining
    strike: pose({ bob: -6, lean: -0.25, armA: [-0.6, -2.0], legA: [1.0, 0.8], legB: [-1.0, 0.2] }),    // roars, power bursts out
    step(f, a, dt, inp) {
      a.held = (a.held || 0) + dt;
      const holding = inp && inp.spcHeld;
      if (holding && a.held < KI_CHARGE.holdFor) { a.phase = 'startup'; a.t = 0; return true; }   // (waiting to see: tap or hold?)
      if (holding && !f.transformed && !f.minion) { startKiCharge(f); return true; }  // HELD: the ki charge (in the air too - he sinks slowly)
      if (!a.toggled) { a.toggled = true; toggleKaioken(f); a.phase = 'end'; a.t = 0; }          // TAPPED: Kaioken
      return false;
    } },
  // (retired: down K in the air is Kaioken now)
  kiBurst: { name: 'Ki Burst', startup: 0.18, active: 0.1, endlag: 0.3, charge: true, landLag: 0.14,
    hitboxes: [{ x: 0, y: -45, r: 80, dmg: 9, base: 380, growth: 5, angle: 70 }],
    wind: pose({ bob: -12, armA: [0.3, -2.0], lean: 0.3, legA: [0.75, 1.5], legB: [0.55, 1.3] }),
    strike: pose({ armA: [2.4, 0], lean: -0.1, legA: [0.6, 0], legB: [-0.6, 0] }),
    fire(f) {
      ring(f.x, f.y - 45); shake = Math.max(shake, 8);
      burst(f.x, f.y - 45, [kiColor(f), '#ffffff'], 40, 0, Math.PI, 700, { grav: 0 });
      sfx.beam(0.3);
    } },
};
// (halfway between two poses, for the table below: lerpPose isn't loaded yet)
const lerpFlow = (a, b, k) => { const o = { ...a }; delete o.raw; for (const q of ['lean', 'bob']) o[q] = a[q] + (b[q] - a[q]) * k; for (const q of ['legA', 'legB', 'armA']) o[q] = a[q].map((v, i) => v + (b[q][i] - v) * k);
  o.k3 = {}; for (const q in { ...a.k3, ...b.k3 }) o.k3[q] = (a.k3[q] || 0) + ((b.k3[q] || 0) - (a.k3[q] || 0)) * k; return o; };
// ---------------- HOW HIS KICKS FLOW (drawing only: hits, reach and timing are all in the moves above) ----------------
// A master never holds a kick: the knee comes up, the leg snaps out, goes THROUGH them and folds straight back into the next thing. Each list is where his body
// is, moment by moment, once the move's going: [seconds in, pose, how he gets there] - 'x' snaps out and settles, 'i' whips up to speed, nothing = smooth.
// out = where he goes from the last one, before he's back in his stance. (See flowPose in 14.) The moves' own wind / strike stay as they were: intros and ultimates use them
const LANCE_FLOW = (() => {
  const P = (lean, bob, legA, legB, armA, k3) => pose({ lean, bob, legA, legB, armA, k3: { z: 0.85, yw: 0.3, wa: 0.4, ...k3 } });
  // SHURIKEN KICK: three whirls. The leg reaches out as it comes round to them and draws in behind him (that's what whips him round), he rises and dips with it -
  // then the knee tucks right up and the last one's a back kick, straight through
  const out = (n, up) => P(-0.42 - 0.08 * n, -2 + up, [1.72 + 0.1 * n, 0], [0.2, 1.9], [-1.5, 0.1], { tw: 0.75, rA: 0.7, pA: 0.3, oB: 0.3 }), inn = (n, up) => P(-0.02, 5 + up, [1.45, 0.95], [0.45, 1.45], [0.7, -1.5], { tw: 0.3, rA: 0.5, oB: 0.35 });
  const spin = { keys: [
    [0, P(0.2, -8, [1.5, 2.2], [-0.4, 0.5], [0.9, -1.8], { tw: -0.35, rA: 0.4 })], [0.06, out(0, 0), 'x'], [0.115, inn(0, 1)], [0.2, out(1, 3), 'x'], [0.29, inn(1, 5)], [0.39, out(2, 5), 'x'],
    [0.47, P(0.12, 4, [1.85, 2.5], [0.3, 1.2], [1.1, -1.8], { tw: 1.0, rA: 1.1, oA: 0.3 })], [0.555, P(0.05, 2, [1.95, 2.55], [0.15, 0.9], [0.7, -1.7], { tw: 1.2, rA: 1.2, oA: 0.3 })],
    [0.61, P(-0.95, 4, [1.76, 0], [0.1, 1.3], [-1.1, -0.4], { yw: 0.4, tw: 1.45, rA: 1.35, z: 1 }), 'x'], [0.68, P(-1.08, 5, [1.86, 0], [0.3, 1.6], [-1.6, -0.1], { yw: 0.45, tw: 1.5, rA: 1.35, z: 1 })] ],
    out: P(-0.25, 0, [1.7, 2.2], [-0.1, 0.5], [0.2, -1.4], { tw: 0.9, rA: 0.7, oA: 0.3 }) };
  // CRESCENT FLIP KICK: coiled, the leg slashes up and pulls the rest of him over after it; the other leg scissors past, he tucks and comes down on his feet
  const flip = low => ({ keys: [
    [0, P(0.3, low ? 4 : 0, [1.1, 1.9], [0.3, 1.2], [1.0, -1.5], { tw: 0.2 })], [0.055, P(-0.35, 3, [2.25, 0.05], [-0.25, 0.35], [-1.0, -0.3], { tw: 0.7, rA: 0.3, pA: 0.35 }), 'x'],
    [0.115, P(-0.6, 5, [2.95, 0], [-0.1, 0.7], [-2.1, 0.1], { tw: 0.95, rA: 0.35, pA: 0.45, z: 1 })], [0.16, P(-0.25, 4, [2.35, 0.35], [1.35, 0.5], [-1.5, -0.2], { tw: 0.4, pA: 0.3, pB: 0.3 })],
    [0.2, P(0.25, 0, [1.35, 1.9], [1.05, 1.7], [0.5, -1.3], { tw: 0, z: 0.5 }), 'i'] ],
    out: P(0.2, -8, [0.75, 1.0], [0.1, 0.9], [1.0, -1.0], { z: 0.3, yw: 0.15 }) });
  // SCISSOR KICK: right leg slashes up, the hips turn over in the air, and the left goes sole-first over the top of it
  const scissor = { keys: [
    [0, P(0.15, 6, [1.75, 2.4], [0.7, 1.7], [0.9, -1.7], { tw: 0.35, oA: 0.3 })], [0.045, P(-0.6, 8, [2.05, 0], [0.35, 1.3], [-1.1, -0.3], { tw: 0.95, rA: 0.5, pA: 0.3, yw: 0.18 }), 'x'], [0.075, P(-0.68, 8, [2.28, 0], [0.9, 1.7], [-1.4, -0.1], { tw: 0.85, rA: 0.45, pA: 0.3, yw: 0.18 })],
    [0.105, P(-0.3, 9, [1.6, 1.2], [1.9, 1.5], [-0.4, -1.0], { tw: -0.35, oA: 0.35, oB: -0.2 }), 'i'], [0.14, P(-0.7, 8, [1.0, 2.0], [1.85, 0], [-1.5, 0.1], { tw: -1.0, rB: -0.3, oA: 0.4, yw: 0.4, z: 1 }), 'x'], [0.2, P(-0.5, 5, [0.8, 2.1], [1.6, 0], [-1.9, 0.2], { tw: -1.15, rB: -0.35, oA: 0.4, yw: 0.4, z: 1 })] ],
    out: P(-0.05, 2, [0.7, 1.5], [1.65, 2.2], [0.5, -1.5], { tw: -0.5, oB: -0.3 }) };
  // SPINNING AXE KICK: over the top with the leg trailing long behind him, then the heel falls like a hammer, his whole body folding down after it
  const axe = { keys: [
    [0, P(0.45, 0, [1.3, 1.9], [0.8, 1.6], [0.8, -1.6], { tw: 0.2 })], [0.05, P(0.1, 4, [2.6, 0.3], [0.6, 1.9], [-1.0, -0.4], { tw: 0.5 }), 'x'], [0.085, P(-0.4, 6, [2.95, 0], [0.35, 1.7], [-1.4, -0.2], { tw: 0.6, z: 1 })],
    [0.135, P(0.25, 0, [1.25, 0], [0.4, 1.8], [-2.1, 0.2], { tw: 0.55, pA: -0.3, z: 1 }), 'i'], [0.2, P(0.55, -3, [0.75, 0.04], [0.2, 1.7], [-2.4, 0.25], { tw: 0.4, pA: -0.3 }), 'x'] ],
    out: P(0.35, -4, [0.9, 1.3], [0.2, 1.1], [0.4, -1.2], { tw: 0.1, z: 0.4 }) };
  // CARTWHEEL KICK: chest to us, hand reaching for the floor. The legs open right out as they go over the top and one chases the other down; the last one comes down like an axe
  const wide = P(-0.05, 6, [1.5, 0], [-1.5, 0], [3.1, 0], { tw: -1.05, pA: 0.35, pB: 0.35, rA: -0.3, rB: 0.3, wa: 0.05 });
  const wheel = { keys: [
    [0, P(0.45, -8, [1.2, 0.9], [-0.7, 0.4], [1.8, -0.4], { tw: -0.4 })], [0.06, P(0.2, 0, [1.0, 0.3], [-1.6, 0.05], [2.8, -0.1], { tw: -0.9, pB: 0.3, wa: 0.1 }), 'x'], [0.125, wide], [0.19, P(-0.1, 3, [1.75, 0.05], [-0.8, 0.5], [2.6, -0.3], { tw: -0.9, pA: 0.3, wa: 0.2 })],
    [0.25, P(0.15, 0, [1.0, 0.6], [-0.7, 0.7], [1.8, -0.8], { tw: -0.6 })], [0.31, P(0.2, 1, [0.9, 0.3], [-1.75, 0], [2.8, -0.1], { tw: -0.95, pB: 0.35, wa: 0.1 }), 'x'], [0.375, wide],
    [0.43, P(-0.3, 4, [2.3, 0], [-0.7, 0.4], [1.0, -0.6], { tw: 0.2, pA: 0.2, z: 1 })], [0.5, P(0.3, -4, [1.15, 0], [-0.55, 0.4], [-1.6, 0.1], { tw: 0.5, pA: -0.25, z: 1 }), 'i'] ],
    out: P(0.2, -8, [0.8, 0.9], [-0.6, 0.5], [-0.6, -0.9], { tw: 0.3, z: 0.4 }) };

  // THE KICK STRING: out of the knee-up in a snap, then on THROUGH them - the hips keep turning, he keeps going up on his toes - and the knee folds back up
  const F = { sideGround: spin, shurikenAir: spin, upGround: flip(true), uair: flip(false), fair: scissor, dair: axe, dashAttack: wheel };
  for (let i = 1; i < 9; i++) {
    const m = LANCE_MOVES['str' + i], w = m.wind, s = { ...m.strike }, k = s.k3, L = s.legA[1] < 0.02 ? 'legA' : s.legB[1] < 0.02 ? 'legB' : null, thru = { ...s, lean: s.lean * 1.1, bob: s.bob + 2.5, armA: L ? [s.armA[0] - 0.45, s.armA[1] + 0.35] : [s.armA[0] + 0.4, 0.02], k3: { ...k, tw: k.tw * 1.12, hl: (k.hl || 0) + 0.18 } };
    if (L) { thru[L] = [s[L][0] + (i === 1 ? 0.18 : 0.1), 0]; const o = L === 'legA' ? 'legB' : 'legA'; if (i === 4) thru[o] = [s[o][0] - 0.35, s[o][1] - 0.3]; }
    F['str' + i] = { keys: [[0, w], [m.active * 0.36, s, 'x'], [m.active, thru]], out: L ? lerpFlow(thru, w, 0.8) : null };
  }
  // the last one: the knee drives up, the leg swings on up over his head (still climbing as he tips back off it), then the heel comes down through them
  { const m = LANCE_MOVES.str9, w = m.wind, s = m.strike;
    F.str9 = { pre: [[0, P(0.1, -5, [1.9, 2.4], [-0.1, 0.35], [0.7, -1.6], { fl: 1, tw: 0.4, oA: 0.3, pv: -0.9, hl: 0.2 })], [0.06, { ...w, legA: [2.65, 0.1] }, 'x'], [0.13, { ...w, lean: -0.62, bob: 6, legA: [3.05, 0], armA: [-1.5, -0.3], k3: { ...w.k3, hl: 0.8 } }]],
      keys: [[0, { ...w, lean: -0.62, bob: 6, legA: [3.05, 0], armA: [-1.5, -0.3], k3: { ...w.k3, hl: 0.8 } }], [0.095, s, 'x'], [0.12, { ...s, lean: s.lean + 0.14, bob: s.bob - 4, armA: [-1.8, 0.2] }]], out: null }; }
  return F;
})();
for (const k in LANCE_FLOW) LANCE_MOVES[k].kickPath = LANCE_FLOW[k];
LANCE_MOVES.sideGround.spinBy = LANCE_MOVES.shurikenAir.spinBy = 0.885;   // (the last whirl's done just as the back kick goes in)

