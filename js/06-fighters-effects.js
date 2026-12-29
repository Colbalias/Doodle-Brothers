// (moved up from 08-transforms.js: needed while this file loads)
function stopUiSong(f, fade = 1.0) { if (f && f.uiSong) { stopBuffer(f.uiSong, fade); f.uiSong = null; } }
// ---------------- Fighters ----------------
function makeFighter(o) {
  const f = { name: o.name, color: o.color, energy: o.energy, startX: o.x, controller: o.controller,
              kos: 0, w: 26, h: 90, ult: 0 };   // ult meter lives here so it survives respawns
  setCharacter(f, o.char);
  resetFighter(f, false);
  return f;
}
function setCharacter(f, charName, alt = 0) {
  const c = CHARACTERS[charName];
  f.char = charName;
  f.moveset = c.moves;
  f.stats = { ...DEFAULT_STATS, ...c.stats };
  f.alt = Math.max(0, Math.min(alt | 0, altList(charName).length));
  f.look = lookFor(charName, f.alt);                          // (the ALT SKIN, if they picked it)
  f.w = 26 * (f.look.scale || 1); f.h = 90 * (f.look.scale || 1);   // bigger characters = bigger hurtbox
  f.transformed = false; f.baseStats = null; f.kaioken = false; f.tc = false; f.noScythe = false; f.ui = false; f.lanceForm = 0; f.formBase = null; stopUiSong(f);
  f.tfUsedStock = false;
  f.rage = 0; f.hForm = 0; f.rageKO = false; f.l2Seen = false; f.l2Pending = false;                  // (Hunter: rage + forms start over)
  f.weapon = (c.look && c.look.weapon) || null;                // Colby / Colten start with their own weapon
  f.gateSword = false; f.spareSwordT = 0;
}
function resetFighter(f, atSpawn) {
  Object.assign(f, {
    x: atSpawn ? SPAWN.x + (f.startX < W / 2 ? -40 : 40) : stageDef.ring ? clamp(f.startX, ringL() + 70, ringR() - 70) : Math.max(STAGE.x + 50, Math.min(f.startX, STAGE.x + STAGE.w - 50)),   // (P7 / P8 start out wide: kept on narrow stages)
    y: atSpawn ? SPAWN.y : stageDef.ring ? ringTop() : STAGE.y,          // (the wrestling arena: everyone starts IN the ring)
    vx: 0, vy: 0, face: f.startX < W / 2 ? 1 : -1,
    ground: !atSpawn, onPlatform: null,
    airJumps: AIR_JUMPS, airDodges: AIR_DODGES, upSpecialUsed: false,
    action: null, fkBurn: null, amaBurn: null, tfBurn: null, fkSafe: -9, fkNext: -9, dodgeCool: 0, dodgeCount: 0, dodgeRecover: 0,
    shieldHP: SHIELD_MAX, shielding: false,
    slide: 0, squat: 0, jumpBuf: 0, dodgeBuf: 0, dirBuf: 0, atkBuf: 0, spcBuf: 0, grabBuf: 0, fastFall: false,
    dropTimer: 0, canCutJump: false, flip: 0, anim: 0, runPhase: 0, squash: 0,
    halo: atSpawn ? 2 : 0, invuln: atSpawn ? 2 : 0, trailT: 0,
    damage: 0, respawnTimer: 0, dodgedFlash: 0, blockedFlash: 0, hitFlash: 0,
    shieldAge: 99, prevShield: false, parryFlash: 0, running: false,
    comboTimer: 0, chainStep: 0, comboKey: null, revenge: 0, revengeT: 0, bleed: null, fkStk: null, hype: 0, flight: null,
  });
}

// UP TO 8 PLAYERS: one fighter per player slot (P1-P8). A match only uses the slots that are switched on.
const MAX_PLAYERS = 8;
const FIGHTER_INIT = [               // (online matches rebuild the fighters from these, so nothing left over differs)
  { name: 'P1',  color: '#f0a818', energy: '#ffd23f', x: 440, controller: 'keyboard', char: 'COLBY' },
  { name: 'CPU', color: '#45b6e8', energy: '#a8ecff', x: 840, controller: 'dummy',    char: 'LANCE' },
  { name: 'P3',  color: '#5fd068', energy: '#b6f5bd', x: 300, controller: 'dummy',    char: 'STICKMAN' },
  { name: 'P4',  color: '#e85ad6', energy: '#ffb3f3', x: 980, controller: 'dummy',    char: 'STICKMAN' },
  { name: 'P5',  color: '#ff6a3d', energy: '#ffc2a8', x: 560, controller: 'dummy',    char: 'STICKMAN' },
  { name: 'P6',  color: '#9b7bff', energy: '#d6c9ff', x: 720, controller: 'dummy',    char: 'STICKMAN' },
  { name: 'P7',  color: '#2fd4c0', energy: '#b5fff5', x: 200, controller: 'dummy',    char: 'STICKMAN' },
  { name: 'P8',  color: '#e8e3d8', energy: '#ffffff', x: 1080, controller: 'dummy',   char: 'STICKMAN' },
];
const fighterPool = FIGHTER_INIT.map((o, i) => { const f = makeFighter(o); f.slot = i; return f; });
const fighters = fighterPool.slice(0, 2);            // (rebuilt from the active slots at the start of every match)
// Every fighter as it was BEFORE any match: at the start of each match, anything a past match added to them is wiped and every
// plain value goes back - so online, every computer starts the fight identically, whatever it played before.
const FIGHTER_BASE = fighterPool.map(f => { const b = {}; for (const k of Object.keys(f)) { const v = f[k]; if (v === null || typeof v !== 'object') b[k] = v; } return { keys: new Set(Object.keys(f)), prim: b }; });
const FIGHTER_KEEP = new Set(['slot', 'binds', 'profile', 'name', 'controller', 'color', 'energy', 'team', 'disp', 'smear', 'cpuLevel', 'startX',
                              'kiSnd', 'kameSnd', 'shotSnd', 'chidoriSnd', 'uiSong', 'ssj2Song', 'shipSong', 'ninthSnd', 'l3Song', 'ss1Song', 'sgSong', 'fxSong', 'tsuSong', 'leeSong', 'grindSong', 'roarSnd', 'sunSong', 'opSong', 'mzSong', 'hkSong', 'rgSong', 'kbSong', 'fsSong', 'omSong', 'asSong', 'amSong', 'pbSong', 'madSong']);   // (who they are + sounds handled elsewhere)
function freshFighter(f) {
  const B = FIGHTER_BASE[f.slot]; if (!B) return;
  for (const k of Object.keys(f)) if (!B.keys.has(k) && !FIGHTER_KEEP.has(k)) delete f[k];
  for (const k in B.prim) if (!FIGHTER_KEEP.has(k)) f[k] = B.prim[k];
}
// TEAMS (2v2 etc.): when on, teammates can't hurt each other and the last TEAM standing wins
// 4 teams to pick from (2v2, 1v3, 2v1v1...). A match needs at least 2 different teams.
const TEAM_COLORS = [{ main: '#e8433a', dark: '#5e1414', name: 'RED' }, { main: '#3a8ee8', dark: '#123e5c', name: 'BLUE' },
                     { main: '#3fbf55', dark: '#14501f', name: 'GREEN' }, { main: '#e8c43a', dark: '#5e4a12', name: 'YELLOW' }];
let matchTeams = false;

// ---------------- Effects ----------------
const particles = [];
const MAX_PARTICLES = 600;   // (was 900: Colbalias + 4 clones all hitting at once got heavy)
const ghosts = [];
const stains = [];
const projectiles = [];
const koFlashes = [];
let shake = 0;
let hitstop = 0;
let gore = true;
let showHitboxes = false;
let showControls = true;

// ONLINE SAFETY: these effect helpers (dust / ring / burst / cinders / bolt / hitBits) only make particles - pure
// visuals - so they roll their randomness with realRandom, NOT the fight's shared generator. That way how many
// particles a machine makes (gore on/off, quality, busy-screen thinning, effects spawned while drawing) can never
// make two players' fights drift apart.
function dust(x, y, n, spread = 1) {
  for (let i = 0; i < n; i++) {
    particles.push({ x, y, vx: (realRandom() - 0.5) * 260 * spread, vy: -realRandom() * 120,
      life: 0.4 + realRandom() * 0.25, max: 0.6, r: 3 + realRandom() * 4, type: 'dust' });
  }
}
function ring(x, y) {
  particles.push({ x, y, vx: 0, vy: 0, life: 0.3, max: 0.3, r: 8, type: 'ring' });
}
// Square pixel bits flying out in a direction (ang = radians, 0 = right, PI/2 = up)
function burst(x, y, colors, n, ang = 0, spread = Math.PI, speed = 400, opts = {}) {
  if (particles.length > MAX_PARTICLES * 0.5) n = Math.ceil(n * (particles.length > MAX_PARTICLES * 0.8 ? 0.35 : 0.6));   // busy screen: fewer per burst
  for (let i = 0; i < n; i++) {
    const a = ang + (realRandom() - 0.5) * 2 * spread;
    const s = speed * (0.3 + realRandom() * 0.9);
    particles.push({ x, y, vx: Math.cos(a) * s, vy: -Math.sin(a) * s,
      life: 0.4 + realRandom() * 0.6, max: 1, size: realRandom() < 0.3 ? 2 : 1,
      color: colors[(realRandom() * colors.length) | 0], type: 'bit',
      grav: opts.grav ?? 1400, stain: !!opts.stain });
  }
}
const BLOOD = ['#5e1414', '#7e1c1c', '#a8261e', '#3d0c0c'];
const SWEAT = ['#b4b4bb', '#ffffff', '#a8ecff'];
// CINDERS (Aiden's hits): glowing embers that drift up slowly and linger, with a little dark ash mixed in
const CINDER = ['#ff7a1a', '#ffb02e', '#ffe066', '#ff4a10', '#3a2a22'];
function cinders(x, y, n, spread = 60) {
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (realRandom() - 0.5) * 2.2, s = 40 + realRandom() * 160;
    particles.push({ x: x + (realRandom() - 0.5) * spread * 0.4, y: y + (realRandom() - 0.5) * spread * 0.4,
      vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.7 + realRandom() * 0.9, max: 1.6, size: realRandom() < 0.35 ? 2 : 1,
      color: CINDER[(realRandom() * CINDER.length) | 0], type: 'bit', grav: -90 });
  }
}

// A jagged lightning bolt that lasts a moment
function bolt(x, y, ang, len, life = 0.12, color = '#ffd23f') {
  const pts = [[x, y]];
  const segs = 5 + (realRandom() * 4 | 0);
  for (let i = 1; i <= segs; i++) {
    const d = len * i / segs, off = (realRandom() - 0.5) * len * 0.35;
    pts.push([x + Math.cos(ang) * d - Math.sin(ang) * off, y - Math.sin(ang) * d - Math.cos(ang) * off]);
  }
  particles.push({ x, y, vx: 0, vy: 0, pts, life, max: life, color, type: 'bolt' });
}

// Black & white "impact frame" on big hits (like the animation)
let impactFrame = 0, impactAt = null;

function hitBits(t, x, y, dirSign, ang, speed, dmg) {
  const launchAng = dirSign > 0 ? ang : Math.PI - ang;     // which way the hit sends them
  const power = 0.6 + Math.min(1.6, speed / 1200);
  // Clean, readable anime hit: a sharp white STARBURST at the point of impact, a couple of fast white
  // SPEED LINES shooting off the way they're launched, and a little spray (less clutter than before)
  const n = Math.min(40, 6 + dmg * 2);
  if (gore) burst(x, y, BLOOD, n, launchAng, 0.7, 520 * power, { stain: true });
  burst(x, y, SWEAT, Math.ceil(n * (gore ? 0.25 : 0.6)), launchAng, 0.9, 420 * power);
  particles.push({ x, y, vx: 0, vy: 0, life: 0.13, max: 0.13, r: 13 + dmg * 1.7, type: 'impact', rot: realRandom() * Math.PI });
  const nl = 2 + Math.min(3, dmg / 5 | 0);
  for (let i = 0; i < nl; i++) {
    const ang = launchAng + (realRandom() - 0.5) * 0.7;
    particles.push({ x: x + Math.cos(ang) * 10, y: y - Math.sin(ang) * 10, vx: Math.cos(ang) * 900 * power, vy: -Math.sin(ang) * 900 * power,
                     ang: -ang, len: 50 + dmg * 6 + realRandom() * 30, life: 0.12, max: 0.12, type: 'hitline' });
  }
  if (dmg >= 9) bolt(x, y, launchAng + (realRandom() - 0.5) * 1.2, 50 + dmg * 5, 0.08, '#ffffff');   // only big hits crackle
  camPunch = Math.max(camPunch, clamp((speed - 500) / 1200, 0, 1));                                 // big hits punch the camera in
  if (speed > 1000) hitstop = Math.max(hitstop, 0.13);            // strong hit: a heavy freeze...
  if (speed > 1650) {                                                // ...but the black & white IMPACT FRAME only for the
    impactFrame = Math.max(impactFrame, 0.06);                       // really huge ones (near-KO), so the screen isn't
    impactAt = { x, y, ang: launchAng };                             // flashing all the time
  }
}

// =====================================================================
//  SOUND
//  All sounds are generated in code (Web Audio), so nothing needs downloading.
//  Want your own? Put files in a "sounds" folder next to this page:
//    sounds/hit.mp3    - used for connected hits
//    sounds/clash.mp3  - used for clashes
//  If a file is there, the game plays it instead of the built-in sound. O = sound on/off.
// =====================================================================
let soundOn = true;
// ---- ONLINE (ROLLBACK) SOUNDS ----
// The other player's presses reach us a moment late, so rollback REPLAYS the last few steps with their real inputs - and
// replays are silent (the first run already made its sounds). But anything THEY started (a transformation, a song, a
// voice line, an ult...) often only exists in the replay: it was never played at all. So every sound is labelled with
// the step it happened on (+ how many of that sound came before it in that step): one that's new in a replay plays now;
// one that already played when that step first ran is skipped (and hands back what it made, e.g. the song it started).
let simFrame = 0;                                        // (counts sim steps - part of the rollback snapshot)
let readyT = 0;                                          // MATCH START COUNTDOWN: seconds left of 3-2-1 (nobody can move till it's 0)
const READY_TIME = 3;
const heardSounds = new Map();                           // key -> { at (real ms), ret }
let heardFrame = -1; const heardCount = new Map();
function soundKey(name) {
  if (heardFrame !== simFrame) { heardFrame = simFrame; heardCount.clear(); }
  const n = heardCount.get(name) || 0; heardCount.set(name, n + 1);
  return name + '@' + simFrame + '#' + n;
}
function gateSound(name, fn, onSkip) {
  return function (...args) {
    if (typeof RB === 'undefined' || typeof netActive !== 'function' || !netActive()) return fn.apply(this, args);   // (offline: just play)
    const now = performance.now();
    if (heardSounds.size > 400) for (const [k, v] of heardSounds) if (now - v.at > 6000) heardSounds.delete(k);
    const key = soundKey(name), seen = heardSounds.get(key);
    if (seen) { if (onSkip) onSkip(seen.ret, args); return seen.ret; }          // already heard when this step first ran
    if (!RB.resim) { const r = fn.apply(this, args); heardSounds.set(key, { at: now, ret: r }); return r; }
    const was = soundOn; soundOn = !!RB.soundWas;                             // NEW in this replay: play it now
    try { const r = fn.apply(this, args); heardSounds.set(key, { at: now, ret: r }); return r; } finally { soundOn = was; }
  };
}
let actx = null, noiseBuf = null;
const customSfx = {};
for (const name of ['hit', 'clash', 'hunter-ssj', 'hunter-lssj']) {   // (hunter-*: Hunter's Super Saiyan / Legendary transformation sounds - optional files)
  const el = new Audio();
  el.preload = 'auto';
  el.addEventListener('canplaythrough', () => { customSfx[name] = el; }, { once: true });
  el.addEventListener('error', () => {}, { once: true });       // no file = use the built-in sound
  el.src = 'sounds/' + name + '.mp3';
}
// ---- Your fight sound effects (sounds/fighting-sound-effects.mp3, loaded via sounds/fight-sfx.js) ----
// The file has ~12 separate hits in it. These are where each one starts and how long it is (seconds).
let fightBuf = null;
const FIGHT_CLIPS = {
  light:  [[0.21, 0.09], [0.35, 0.12], [2.64, 0.15], [2.41, 0.12], [2.17, 0.13]],
  medium: [[1.43, 0.24], [1.83, 0.26], [3.71, 0.22], [4.01, 0.36]],
  heavy:  [[0.67, 0.28], [1.10, 0.28], [2.99, 0.55]],
  slap:   [4.01, 0.36],     // bright slap, layered into the clash lock-up
  biggest:[2.99, 0.55],     // loudest impact in the file
};
function loadFightSfx() {
  if (!window.FIGHT_SFX_B64 || fightBuf || !actx) return;
  const bin = atob(window.FIGHT_SFX_B64), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  actx.decodeAudioData(bytes.buffer).then(b => { fightBuf = b; }).catch(() => {});
}

// ---- Your DBZ teleport sound (sounds/teleport-dbz.mp3, loaded via sounds/teleport-sfx.js) - used for Z vanishes ----
// The file is 6.2s long; the actual teleport sound is from 0.86s to about 1.8s.
let teleportBuf = null, teleportSrc = null;
const TELEPORT_CLIP = [0.86, 0.95];
function loadTeleportSfx() {
  if (!window.TELEPORT_SFX_B64 || teleportBuf || !actx) return;
  const bin = atob(window.TELEPORT_SFX_B64), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  actx.decodeAudioData(bytes.buffer).then(b => { teleportBuf = b; }).catch(() => {});
}
// ---- Your Kamehameha charge sound (sounds/kamehameha-charge.mp3 via sounds/kame-sfx.js) ----
// Plays while Lance charges a Kamehameha (and his ultimate's wind-up). Cut off the instant the beam fires.
let kameBuf = null;
function loadKameSfx() {
  if (!window.KAME_SFX_B64 || kameBuf || !actx) return;
  const bin = atob(window.KAME_SFX_B64), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  actx.decodeAudioData(bytes.buffer).then(b => { kameBuf = b; }).catch(() => {});
}
// ---- LANCE'S OWN CLIPS: the "KAMEHAMEHA!" voice (sounds/battle/lance-kame-voice.mp3), the beam going off
//      (lance-kame-blast.mp3) and the three KAIOKEN shouts (lance-kaioken-x1 / x3 / x10.mp3) ----
// The voice is split at KAME_VOICE.ha: "Ka... me... ha... me..." plays while he CHARGES - and the final "HAAA!" only comes when
// he finally LETS IT GO (with the blast).
const KAME_VOICE = { src: 'sounds/battle/lance-kame-voice.mp3', ha: 3.55, vol: 0.95 };   // (ha: where the final "HA!" starts in the clip)
const KAME_BLAST = { src: 'sounds/battle/lance-kame-blast.mp3', vol: 0.9 };
const KAIO_SFX = [{ src: 'sounds/battle/lance-kaioken-x1.mp3', from: 0.25, vol: 0.75 },    // one for each level (from: skips the quiet start; the x10 clip is recorded at half the volume)
                  { src: 'sounds/battle/lance-kaioken-x3.mp3', from: 0.02, vol: 0.78 },
                  { src: 'sounds/battle/lance-kaioken-x10.mp3', from: 0, vol: 1.55 }];
let kameVoiceBuf = null, kameBlastBuf = null, kaioNow = null;
const kaioBufs = [];
function loadLanceClips() {
  if (!actx) return;
  const get = (src, set) => fetch(src).then(r => r.arrayBuffer()).then(b => actx.decodeAudioData(b)).then(set).catch(() => {});
  if (!kameVoiceBuf) get(KAME_VOICE.src, b => { kameVoiceBuf = b; });
  if (!kameBlastBuf) get(KAME_BLAST.src, b => { kameBlastBuf = b; });
  KAIO_SFX.forEach((c, i) => { if (!kaioBufs[i]) get(c.src, b => { kaioBufs[i] = b; }); });
}
function playBufClip(buf, from, dur, vol) {                        // one shot of part of a clip, through the sound-effects volume
  if (!soundOn || !actx || !buf) return null;
  const t = actx.currentTime, s = actx.createBufferSource(), g = actx.createGain();
  s.buffer = buf; g.gain.setValueAtTime(vol, t); s.connect(g).connect(audioOut());
  if (dur) s.start(t, from, dur); else s.start(t, from);
  return { s, g };
}
// he LETS IT GO: "...HAAAA!" + the blast
function kameRelease(f) {
  if (!lanceKin(f)) return;
  const mas = f.action && f.action.move && f.action.move.masenko;   // (LANCE JR's MASENKO: the blast - but no "...HA!" of the Kamehameha)
  if (!mas) playBufClip(kameVoiceBuf, KAME_VOICE.ha, 0, KAME_VOICE.vol);
  playBufClip(kameBlastBuf, 0, 0, KAME_BLAST.vol);
}
function kaiokenSfx(lv) {                                          // (going up a level cuts the last shout off)
  const c = KAIO_SFX[lv - 1]; if (!c) return;
  if (kaioNow) { try { kaioNow.s.stop(); } catch (e) {} }
  kaioNow = playBufClip(kaioBufs[lv - 1], c.from, 0, c.vol);
}
function startKameCharge(f) {
  if (!soundOn || !actx || f.kameSnd) return;
  if (lanceKin(f) && kameVoiceBuf) {                        // "Ka... me... ha... me..." - and it waits there for the release
    const h = playBufClip(kameVoiceBuf, 0, KAME_VOICE.ha, KAME_VOICE.vol);
    if (h) { f.kameSnd = h; regHeld(f.kameSnd, 'kameSnd'); }
    return;
  }
  if (!kameBuf) return;
  const t = actx.currentTime, s = actx.createBufferSource(), g = actx.createGain();
  s.buffer = kameBuf;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.85, t + 0.05);
  s.connect(g).connect(audioOut());
  s.start(t, 0.15);                       // skip the silence at the very start of the file
  f.kameSnd = { s, g }; regHeld(f.kameSnd, 'kameSnd');
}
function stopKameCharge(f) {
  if (!f.kameSnd || !actx) return;
  const { s, g } = f.kameSnd, t = actx.currentTime;
  g.gain.cancelScheduledValues(t);
  g.gain.setValueAtTime(g.gain.value, t);
  g.gain.linearRampToValueAtTime(0.0001, t + 0.08);   // quick fade, no click
  try { s.stop(t + 0.1); } catch (e) {}
  f.kameSnd = null;
}
// Is this fighter still charging something that uses the Kamehameha charge sound?
function isKameCharging(f) {
  const a = f.action;
  if (a && a.type === 'attack' && a.move.chargeSfx === 'kame' && (a.phase === 'startup' || a.phase === 'charge')) return true;
  if (a && a.type === 'attack' && a.move.kameRocket && a.can !== false && (a.fx === 'wind' || (a.fx === 'rise' && a.t < 0.35))) return true;   // (the Old Man's Kamehameha Rocket: his Kamehameha's sound, on into the blast)
  if (a && a.type === 'ultBeam' && a.phase === 'charge' && !CHARACTERS[f.char].ult.fkBeam) return true;   // Final Kamehameha charge (not Flame King's fire)
  if (ult && ult.user === f && ult.def.chargeSfx === 'kame' && ult.phase === 'final' && !ult.slashed) return true;
  return false;
}

// ---- Your Smash Ultimate perfect shield sound (sounds/perfect-shield.mp3 via sounds/shield-sfx.js) ----
let shieldBuf = null;
const SHIELD_CLIP = [0.39, 0.5];   // [start, length]: the file has 0.4s of silence first, the "ting" lasts ~0.45s
function loadShieldSfx() {
  if (!window.SHIELD_SFX_B64 || shieldBuf || !actx) return;
  const bin = atob(window.SHIELD_SFX_B64), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  actx.decodeAudioData(bytes.buffer).then(b => { shieldBuf = b; }).catch(() => {});
}
function playPerfectShield() {
  if (!soundOn || !actx || !shieldBuf) return false;
  const [start, dur] = SHIELD_CLIP;
  const t = actx.currentTime, s = actx.createBufferSource(), g = actx.createGain();
  s.buffer = shieldBuf;
  g.gain.setValueAtTime(1, t);
  g.gain.setValueAtTime(1, t + dur * 0.8);
  g.gain.linearRampToValueAtTime(0.0001, t + dur);
  s.connect(g).connect(audioOut());
  s.start(t, start, dur + 0.02);
  return true;
}

// ---- Samus's charge-shot sound (sounds/samus-charge.mp3 via sounds/samus-charge-sfx.js) ----
// Loops while Colbalias charges his Hellfire Shot; fades out the instant he stops charging (fired,
// cancelled, hit, or fully charged).
// ---- Sword slash (sounds/sword-slash.mp3 via sounds/slash-sfx.js): Colby's neutral scythe swings ----
// One swoosh in the file, loudest ~0.25s in: play from 0.12s so it lands right as the swing comes out.
// ---- MENU MUSIC (the dance house mix, split into its 36 songs: sounds/menu/menu-01..36.mp3, less the ones in 'cut') ----
// Plays on the home screen and every menu (options, controls, character select, results, online lobby) for as long
// as the game is open. The songs come in a SHUFFLED order: none repeats until all of them have played (the bag is
// remembered between sessions, and a fresh bag never starts with the song that just played). A fight PAUSES it (fading
// out) and the menus RESUME the same song from where it was. Each song fades in and out a little (they were cut out of a
// continuous mix, so their very starts and ends are mid-blend). Follows the music volume / sound on-off.
const MENU_MUSIC = { vol: 0.42, fadeIn: 1.2, edgeFade: 1.6, switchTime: 0.8, count: 36,
  cut: [27],              // songs taken OUT (counted from 0): menu-28 is 'Blue (Da Ba Dee)'
  end: { 26: 166.9 } };    // songs that stop early (seconds): menu-27's last half minute is already 'Blue' coming in
const MENU_BAG_KEY = 'doodle-menu-bag';
// ---- PAUSING FREEZES THE FIGHT'S AUDIO ----
// Every song, voice line and sound of the fight stops dead on the pause screen (and on the CONTROLS screen opened from it) and
// carries on from the same spot after - so an ultimate's or a comeback's song never runs on ahead of its scene. The MENU MUSIC
// plays meanwhile, from wherever it was at character select.
//   songs + clips (<audio>): every one that starts is remembered, whoever starts it; the ones playing are paused, then played again
//   sound effects (actx):    the fight's audio clock is suspended, and the menu's own clicks get a clock of their own till it's back
const liveEls = new Set();                    // every <audio> playing right now
let fightFrozen = null;                       // paused: { els, at, actx, bus }
const elPlay = HTMLMediaElement.prototype.play, elPause = HTMLMediaElement.prototype.pause;
HTMLMediaElement.prototype.play = function () {
  if (!liveEls.has(this)) { liveEls.add(this); this.addEventListener('ended', () => liveEls.delete(this), { once: true }); }
  return elPlay.call(this);
};
HTMLMediaElement.prototype.pause = function () { liveEls.delete(this); if (fightFrozen) fightFrozen.els.delete(this); return elPause.call(this); };   // (stopped for good while paused, e.g. the end of a fade: it stays stopped)
let menuActx = null;
const fightPaused = () => !netActive() && ((scene === 'fight' && paused) || (scene === 'controls' && controlsFrom === 'pause'));
function syncPauseAudio() {                   // (every screen frame, before anything else touches the sound)
  const want = fightPaused();
  if (want && !fightFrozen) {
    const Z = fightFrozen = { els: new Set(), at: performance.now(), actx, bus: sfxBus };
    for (const el of [...liveEls]) {
      if (el === menuMusic.el || el === menuMusic.next) continue;
      if (!el.paused && !el.ended) { Z.els.add(el); elPause.call(el); }
      liveEls.delete(el);
    }
    if (actx) {
      try { if (!menuActx) menuActx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
      if (menuActx) { actx.suspend(); actx = menuActx; sfxBus = null; if (actx.state === 'suspended') actx.resume(); }
    }
  } else if (!want && fightFrozen) {
    const Z = fightFrozen, back = scene === 'fight', gone = performance.now() - Z.at; fightFrozen = null;
    if (Z.actx && actx !== Z.actx) {
      actx = Z.actx; sfxBus = Z.bus;
      if (!back && sfxBus) { sfxBus.disconnect(); sfxBus = null; }   // (QUIT from the pause screen: whatever was still ringing never comes back)
      actx.resume();
    }
    if (!back) return;
    for (const f of fighterPool) for (const k of ULT_AUDIO_SLOTS) { const h = f[k]; if (h && h.el && typeof h.at === 'number') h.at += gone; }   // (the ones timed on the real clock)
    for (const el of Z.els) el.play().catch(() => {});
  }
}
const menuMusic = { el: null, next: null, song: -1, level: 0, unlocked: false, first: true };
const MUSIC_SCENES = new Set(['home', 'options', 'controls', 'select', 'rules', 'stagevote', 'movesets', 'arcade', 'minigames', 'hunterball', 'chess', 'poker', 'blackjack', 'shop']);   // where the menu music plays (select = the online lobby too; rules = the presets; arcade + hunterball = their pick / bracket / result screens - their fights are scene 'fight')
const menuSongFile = i => 'sounds/menu/menu-' + String(i + 1).padStart(2, '0') + '.mp3';
function nextMenuSong() {                     // the next song out of the shuffled bag
  let st = null; try { st = JSON.parse(localStorage.getItem(MENU_BAG_KEY)); } catch (e) {}
  let bag = st && Array.isArray(st.bag) ? st.bag.filter(i => Number.isInteger(i) && i >= 0 && i < MENU_MUSIC.count && !MENU_MUSIC.cut.includes(i)) : [];
  const last = st && Number.isInteger(st.last) ? st.last : -1;
  if (!bag.length) {
    bag = [...Array(MENU_MUSIC.count).keys()].filter(i => !MENU_MUSIC.cut.includes(i));
    for (let k = bag.length - 1; k > 0; k--) { const r = Math.floor(Math.random() * (k + 1)); [bag[k], bag[r]] = [bag[r], bag[k]]; }
    if (bag.length > 1 && bag[0] === last) bag.push(bag.shift());     // (never the one that just played)
  }
  const pick = bag.shift();
  try { localStorage.setItem(MENU_BAG_KEY, JSON.stringify({ bag, last: pick })); } catch (e) {}
  return pick;
}
function menuSongEl(i) {
  const el = new Audio(menuSongFile(i)); el.volume = 0; el.preload = 'auto'; el.songIdx = i;
  el.addEventListener('ended', () => { if (menuMusic.el === el) advanceMenuSong(); });
  el.addEventListener('error', () => { if (menuMusic.el === el) advanceMenuSong(); });   // (a missing file: just skip it)
  return el;
}
function advanceMenuSong() {                  // this song's over: straight into the next one (already loaded ahead)
  const old = menuMusic.el; if (old) { old.pause(); old.src = ''; }
  menuMusic.el = menuMusic.next || menuSongEl(nextMenuSong()); menuMusic.next = null;
  menuMusic.song = menuMusic.el.songIdx; menuMusic.first = false;
  if (menuMusic.level > 0) menuMusic.el.play().catch(() => {});
}
function startMenuMusicElement() {            // (needs a key press / click first - browsers block autoplay)
  menuMusic.unlocked = true;
  if (menuMusic.el) return;
  try { menuMusic.el = menuSongEl(nextMenuSong()); menuMusic.song = menuMusic.el.songIdx; } catch (e) { menuMusic.el = null; }
}
function updateMenuMusic(dt) {
  const el = menuMusic.el;
  if (!el) return;
  // only on the menus, character select and the PAUSE screen - never in a fight (or on the results screen after one)
  const want = soundOn && (MUSIC_SCENES.has(scene) || fightFrozen) ? 1 : 0;
  menuMusic.level = approach(menuMusic.level, want, dt / MENU_MUSIC.switchTime);
  const t = el.currentTime || 0, d = Math.min(el.duration, MENU_MUSIC.end[el.songIdx] || Infinity);
  if (MENU_MUSIC.end[el.songIdx] && t >= d) { advanceMenuSong(); return; }
  if (t > 1 && !menuMusic.next) try { menuMusic.next = menuSongEl(nextMenuSong()); } catch (e) {}   // (the next song loads while this one plays)
  let edge = Math.min(1, t / (menuMusic.first ? MENU_MUSIC.fadeIn : MENU_MUSIC.edgeFade));
  if (isFinite(d) && d > 0) edge = Math.min(edge, (d - t) / MENU_MUSIC.edgeFade);
  el.volume = clamp(MENU_MUSIC.vol * menuMusic.level * clamp(edge, 0, 1) * settings.master * settings.music * 1.6, 0, 1);   // (x1.6: the default 70% music = the old level)
  if (menuMusic.level > 0 && el.paused) el.play().catch(() => {});
  else if (menuMusic.level <= 0 && !el.paused) el.pause();
}
// ---- BATTLE MUSIC (sounds/battle/*.mp3) - only in fights ----
// Every fight starts a random song. They come out of a SHUFFLED BAG: none repeats until every one has played (the bag
// is remembered between sessions, and a fresh bag never starts with the song that just played). If a song ends
// mid-fight the next one from the bag starts. `from` = where that song starts (seconds). Fades out when the fight's
// over; turned down while an ultimate's own music plays, frozen while paused. Follows the music volume / sound on-off.
const BATTLE_MUSIC = { vol: 0.42, fadeIn: 0.8, fadeOut: 1.4, songs: [
  { file: 'mystery-0-16.mp3', from: 16 },
  { file: 'mystery-0-20.mp3', from: 20 },
  { file: 'mystery-1-48.mp3', from: 108 },
  { file: 'battle-without-honor-or-humanity.mp3', from: 0 },
  { file: 'heads-will-roll.mp3', from: 0 },
  { file: 'seven-years.mp3', from: 0 },
  { file: 'black-betty.mp3', from: 0 },
  { file: 'bauklotze.mp3', from: 0 },
  { file: 'techno-syndrome.mp3', from: 0 },
  { file: 'tank.mp3', from: 0 },
  { file: 'you-see-big-girl.mp3', from: 0 },
  { file: 'getting-away-with-murder.mp3', from: 0 },
  { file: 'f.mp3', from: 0 },
  // update 2
  { file: 'by-the-sword.mp3', from: 0 },
  { file: 'shame.mp3', from: 0 },
  { file: 'intergalactic.mp3', from: 0 },
  { file: 'naruto-main-theme.mp3', from: 0 },
  { file: 'rollin.mp3', from: 0 },
  { file: 'killing-in-the-name.mp3', from: 0 },
  { file: 'shiki-no-uta.mp3', from: 0 },
  { file: 'kakarot-vs-broly.mp3', from: 0 },
  { file: 'awake.mp3', from: 0 },
  // update 3
  { file: 'it-has-to-be-this-way.mp3', from: 0 },
  { file: 'find-your-flame.mp3', from: 0 },
  { file: 'blow-me-away.mp3', from: 0 },
  { file: 'you-say-run.mp3', from: 0 },
  { file: 'its-going-down-now.mp3', from: 0 },
  { file: 'paranoia.mp3', from: 0 },
  { file: 'pillar-men-theme.mp3', from: 0 },
  // update 4
  { file: 'bring-me-to-life.mp3', from: 0 },
  { file: 'chop-suey.mp3', from: 0 },
  { file: 'through-the-fire-and-flames.mp3', from: 0 },
  { file: 'a-samurais-death.mp3', from: 0 },
  { file: 'gas-gas-gas.mp3', from: 0 },
  { file: 'the-piano-before-cynthia.mp3', from: 0 },
  { file: 'battle-gym-leader.mp3', from: 0 },
  { file: 'devils-never-cry.mp3', from: 0 },          // (the old final boss theme - now in the shuffle)
  // update 5
  { file: 'revelation.mp3', from: 0 },
  { file: 'kibou-no-uta.mp3', from: 0 },
  { file: 'one-step-closer.mp3', from: 0 },
  { file: 'broly-vs-gogeta.mp3', from: 0 },
  { file: 'song-2.mp3', from: 0 },
  { file: 'dont-sweat-the-technique.mp3', from: 0 },
  { file: 'dont-let-me-be-misunderstood.mp3', from: 0 },
  { file: 'remember-the-name.mp3', from: 0 },
  { file: 'jump-around.mp3', from: 0 },
  { file: 'x-gon-give-it-to-ya.mp3', from: 0 },
  { file: 'till-i-collapse.mp3', from: 0 },
  { file: 'i-will-survive.mp3', from: 0 },
  { file: 'courtesy-call.mp3', from: 0 },
  { file: 'tokyo-drift.mp3', from: 0 },
  { file: 'south-side-suicide.mp3', from: 0 },
  { file: 'try-n-hold-me-back.mp3', from: 0 },
] };
const battleMusic = { el: null, song: -1, level: 0, t: 0 };
const BAG_KEY = 'db-battle-bag';
function nextBattleSong() {
  const n = BATTLE_MUSIC.songs.length;
  let st = null;
  try { st = JSON.parse(localStorage.getItem(BAG_KEY)); } catch (e) {}
  let bag = st && Array.isArray(st.bag) ? st.bag.filter(i => Number.isInteger(i) && i >= 0 && i < n) : [];
  const last = st && Number.isInteger(st.last) ? st.last : -1;
  // NEW SONGS added in an update join the shuffle that's already going (dropped in at random spots), so you hear
  // them this time round instead of only after every old one has played
  const known = st && Number.isInteger(st.n) ? st.n : (st ? 13 : n);   // (bags saved before this was tracked had 13 songs)
  for (let i = known; i < n; i++) bag.splice(Math.floor(realRandom() * (bag.length + 1)), 0, i);
  if (!bag.length) {                                 // a fresh shuffle of every song...
    bag = [...Array(n).keys()];
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(realRandom() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
    if (n > 1 && bag[0] === last) bag.push(bag.shift());   // ...that never starts with the one that just played
  }
  const pick = bag.shift();
  try { localStorage.setItem(BAG_KEY, JSON.stringify({ bag, last: pick, n })); } catch (e) {}
  return pick;
}
// THE FINAL BOSS THEME: plays ONLY in arcade mode's last fight (vs the boss Colbalias) - never in the shuffle. It loops.
const BOSS_SONG = { file: 'master-of-puppets.mp3', from: 0 };   // (Metallica - Master of Puppets)
// THE ARCADE BOSS (Colbalias) is tuned to the DIFFICULTY - the red star has to be earned. ai = his CPU level, taken / kb = the
// damage and knockback he takes, dealt = the damage he does, speed = run/air speed, clones = extra clones out at once,
// stocks = extra lives. CLONES: always +1 = 2 out at once in base, 3 transformed (or with a full DEMON meter's
// extra clone), 4 with the demon clone on top of the transformation.
// THE BOSS IS THE SAME COLBALIAS ON EVERY DIFFICULTY: one natural BOSS buff over his roster self (ARCADE_BOSS_BUFF) - the only
// thing the difficulty changes is how good the CPU playing him is (its AI level).
const ARCADE_BOSS_BUFF = { taken: 0.82, kb: 0.94, dealt: 1.15, speed: 1.06, clones: 1, stocks: 0 };   // (kb 0.94: just a touch of knockback resistance - he still has to be KO-able)
const ARCADE_BOSS_DIFF = {
  EASY:       { ...ARCADE_BOSS_BUFF, ai: 'EASY' },
  NORMAL:     { ...ARCADE_BOSS_BUFF, ai: 'NORMAL' },
  HARD:       { ...ARCADE_BOSS_BUFF, ai: 'HARD' },
  MASTER:     { ...ARCADE_BOSS_BUFF, ai: 'MASTER' },
  IMPOSSIBLE: { ...ARCADE_BOSS_BUFF, ai: 'BOSS' },
};
const ARCADE_BOSS = { ...ARCADE_BOSS_DIFF.HARD };   // (set for each boss fight - see arcadeStartRound)
const bossFight = () => !!(arcade && arcade.active && fighters.some(f => f.arcadeBoss));
// ONLINE: everyone plays the HOST'S song (sent with the match start), and if it ends mid-fight everyone moves on to
// the same next one - so the big moments line up for the whole lobby
let netSong = -1;
function startBattleSong() {
  const boss = bossFight(), online = netActive() && netSong >= 0 && netSong < BATTLE_MUSIC.songs.length;
  const i = boss ? -2 : online ? netSong : nextBattleSong(), s = boss ? BOSS_SONG : BATTLE_MUSIC.songs[i];
  if (online && !boss) netSong = (netSong + 1) % BATTLE_MUSIC.songs.length;   // (the one after it, for everyone, if this one runs out)
  if (battleMusic.el) { try { battleMusic.el.pause(); } catch (e) {} }
  const el = new Audio('sounds/battle/' + s.file + (s.from ? '#t=' + s.from : ''));
  el.volume = 0; el.preload = 'auto';
  if (s.from) el.addEventListener('loadedmetadata', () => { if (el.currentTime < s.from - 0.5) el.currentTime = s.from; }, { once: true });
  el.addEventListener('ended', () => { if (battleMusic.el === el && scene === 'fight') startBattleSong(); });   // song over mid-fight: the next one
  battleMusic.el = el; battleMusic.song = i; battleMusic.t = 0;
}
// ONE ULT SONG AT A TIME: with ultimates and transformations all able to go off together, only the NEWEST one is heard -
// every older one is CUT (muted, not stopped: it still plays out silently, so anything timed to it stays on time)
const ULT_AUDIO_SLOTS = ['uiSong', 'ssj2Song', 'shipSong', 'ninthSnd', 'l3Song', 'ss1Song', 'sgSong', 'fxSong', 'tsuSong', 'leeSong', 'grindSong', 'roarSnd', 'sunSong', 'opSong', 'mzSong', 'hkSong', 'rgSong', 'kbSong', 'fsSong', 'omSong', 'asSong', 'amSong', 'pbSong', 'madSong'];
let ultAudioSeq = 0;
const ultAudioOrder = new WeakMap();                              // (handle -> when it started)
const ULT_EXTRA = [];                                            // (voice lines / clips belonging to ultimates and cutscenes)
function ultTrack(h) {
  if (!h) return h;
  ultAudioOrder.set(h, ++ultAudioSeq); ULT_EXTRA.push(h);          // (the NEWEST from the moment it starts)
  if (h.s) { try { h.s.addEventListener('ended', () => { h.done = true; }); } catch (e) {} }
  return h;
}
function cutUltAudio(h) {
  h.cut = true;
  if (h.el) h.el.muted = true;
  if (h.g && actx) { const t = actx.currentTime; h.g.gain.cancelScheduledValues(t); h.g.gain.setValueAtTime(h.g.gain.value, t); h.g.gain.linearRampToValueAtTime(0.0001, t + 0.15); }
}
function ultAudioFocus() {
  let top = null, topN = -1;
  const live = [];
  for (let i = ULT_EXTRA.length - 1; i >= 0; i--) {                // the voice lines / clips (dropped once they're over)
    const h = ULT_EXTRA[i];
    if (h.done || (h.el && (h.el.ended || h.el.paused && h.el.currentTime > 0))) { ULT_EXTRA.splice(i, 1); continue; }
    const n = ultAudioOrder.get(h) || 0; live.push(h); if (n > topN) { topN = n; top = h; }
  }
  for (const f of fighterPool) for (const k of [...ULT_AUDIO_SLOTS, 'kameSnd']) {
    if (k === 'kameSnd' && !(f.action && f.action.type === 'ultBeam')) continue;   // (the Kamehameha's sound only counts when it's his ULTIMATE)
    const h = f[k];
    if (!h || typeof h !== 'object') continue;
    if (h.el && h.el.ended) { if (k === 'roarSnd') f[k] = null; continue; }
    if (!ultAudioOrder.has(h)) ultAudioOrder.set(h, ++ultAudioSeq);
    const n = ultAudioOrder.get(h);
    live.push(h);
    if (n > topN) { topN = n; top = h; }
  }
  // PINNED: Sevon's NINTH FORM line IS his ultimate's clock (the dragon rushes on "...RENGOKU!") - while it's running nothing
  // newer can cut it; the newcomer is the one muted instead (and if it had been cut already, it comes back)
  for (const f of fighterPool) {
    const h = f.ninthSnd;
    if (!h || typeof h !== 'object' || h.done || !(f.action && f.action.type === 'flameDragon' && f.action.phase !== 'follow')) continue;
    top = h;
    if (h.cut && h.g && actx) { h.cut = false; const t = actx.currentTime; h.g.gain.cancelScheduledValues(t); h.g.gain.setValueAtTime(Math.max(0.0001, h.g.gain.value), t); h.g.gain.linearRampToValueAtTime(1.0, t + 0.15); }
  }
  for (const h of live) if (h !== top && !h.cut) cutUltAudio(h);
  // Sevon's Megazord song plays on into the fight after its scene: cut by something newer (a transformation, an ultimate),
  // it COMES BACK once that's over - instead of running on muted, with the battle music held down under it the whole time
  for (const f of fighterPool) {
    const h = f.mzSong;
    if (h === top && h && h.cut && h.el) { h.cut = false; h.el.muted = false; }
  }
}
function updateBattleMusic(dt) {
  if (fightFrozen) return;                       // (paused: every fight song is frozen where it is - see syncPauseAudio)
  for (const f of fighters) if (f.jjSnd && !f.jjSnd.final && !(f.action && f.action.key === 'jajanken' && f.action.phase !== 'end')) stopJJ(f);   // (Gon's chant: only while he's in the stance)
  for (const f of fighters) if (f.jjSnd && f.jjSnd.final) { const ct = f.jjSnd.el.currentTime; if (ct > 2.1) f.jjSnd.el.volume = clamp(settings.master * settings.sfx * (1 - (ct - 2.1) / 0.45), 0, 1); if (f.jjSnd.el.ended) f.jjSnd = null; }   // (the shout: fades out at the end)
  const fighting = scene === 'fight' && !matchOver;
  ultAudioFocus();
  if (!fighting) for (const f of fighterPool) { stopUiSong(f); stopSsj2Song(f); stopHunterL3Song(f); stopSs1Song(f); stopSsgSong(f); stopFxSong(f); stopTsuSong(f); stopLeeSong(f); stopGrindSong(f); stopSunSong(f); stopOnePunchSong(f); stopMegazordSong(f); stopHakaiSong(f); stopRgSong(f); stopKbSong(f); if (scene !== 'fight') stopFsSong(f); stopOmSong(f); stopAsSong(f); stopAmSong(f); stopMadSong(f); }   // (Lance's UI theme doesn't follow you out of the fight - nor do these)
  if (fighting && !battleMusic.el && soundOn && menuMusic.unlocked) startBattleSong();   // a new fight: a new song
  const el = battleMusic.el;
  if (!el) return;
  const want = fighting && soundOn ? 1 : 0;
  battleMusic.level = approach(battleMusic.level, want, dt / (want ? BATTLE_MUSIC.fadeIn : BATTLE_MUSIC.fadeOut));
  if (!want && battleMusic.level <= 0) {             // faded out: done with this one (the next fight picks a new song)
    try { el.pause(); } catch (e) {}
    battleMusic.el = null; battleMusic.song = -1;
    return;
  }
  // LANCE'S CUTSCENE SONGS never outlast what they belong to: the SSJ2 song ends with its cutscene, the Ultra Instinct
  // theme with Ultra Instinct (online the fight can run a little ahead of the song - the battle music was left muted
  // long after the cutscene was over)
  for (const f of fighterPool) {
    if (f.ssj2Song && !(f.action && f.action.type === 'ssj2Cut')) stopSsj2Song(f, 0.8);
    if (f.uiSong && !f.ui && !(f.action && f.action.type === 'uiTransform')) stopUiSong(f, 0.8);
    if (f.fxSong) {                                              // Lance's Final Explosion song: only while he's charging it / the sacrifice
      const a = f.action, on = a && ((a.type === 'attack' && a.move && a.move.finalExp && !a.boom) || a.type === 'fxSac');
      if (!on) stopFxSong(f);
    }
    if (f.tsuSong) {                                             // Colbalias's Tsukuyomi: the clip plays out to its end (just past the blast), then it's gone
      const h = f.tsuSong, a = f.action;
      if (a && a.type === 'tsukuyomi') h.played = a.songT;
      else h.played = (h.played || 0) + 1 / 60;
      if (h.played >= TSUKU.len || (h.el && h.el.ended)) stopTsuSong(f);
    }
    if (f.brSong && !(f.action && f.action.type === 'broadside')) { f.brSong = false; endShipSong(f); }   // Captain Heel's Broadside Barrage: its song never plays on without it
    if (f.leeSong && !(f.action && f.action.type === 'leeUlt')) stopLeeSong(f);
    if (f.amSong && !(f.action && f.action.type === 'amaterasu')) {   // Flame King's Amaterasu: the clip rings out to its end, then it's gone (or the battle music stays muted)
      const el = f.amSong.el;
      if (!el || el.ended || el.paused || performance.now() - f.amSong.at > 8000) stopAmSong(f);
    }
    if (f.sunSong && !(f.action && f.action.type === 'cruelSun')) stopSunSong(f);   // Colten's sun: only while it plays
    if (f.grindSong && !(f.action && f.action.type === 'hGrindCut')) stopGrindSong(f);   // Hunter's Glacier Grind: only while it plays   // Colby's Primary Lotus: only while it plays
    if (f.sgSong) {                                              // Lance's Super Saiyan God song: fades out once the comeback's done
      const a = f.action, on = a && a.type === 'sgCut';
      if (!on) stopSsgSong(f);
      else f.sgSong.el.volume = clamp(SSG.vol * settings.master * settings.music * 1.6 * clamp((SSG.len - a.songT) / SSG.fadeOut, 0, 1) * (soundOn ? 1 : 0), 0, 1);
    }
    if (f.ss1Song) {                                             // Lance's Super Saiyan song: fades out with its moment
      const a = f.action;
      if (!a || a.type !== 'ss1Cut') stopSs1Song(f);
      else f.ss1Song.el.volume = clamp(SS1_CUT.vol * settings.master * settings.music * 1.6 * clamp((SS1_CUT.len - a.songT) / SS1_CUT.fade, 0, 1) * (soundOn ? 1 : 0), 0, 1);
    }
    if (f.fsSong && f.fsSong.el) {                                // Flame King's Falling Sun: plays right out over the explosion, fading at the very end
      if (!(f.action && f.action.type === 'fallSun') && !(f.fsBoom && time - f.fsBoom.at < 5)) stopFsSong(f, 0.5);
      else f.fsSong.el.volume = clamp(FSUN.vol * settings.master * settings.music * 1.6 * clamp((FSUN.len - f.fsSong.el.currentTime) / FSUN.fade, 0, 1) * (soundOn ? 1 : 0), 0, 1);
    }
    if (f.kbSong && !(f.action && f.action.type === 'kiBlade')) stopKbSong(f, 0.5);   // (Lance's Endless Ki Blade: never plays on without it)
    if (f.l3Song) {                                              // Hunter's Legendary 3 song: fades out with its cutscene
      const a = f.action;
      if (!a || a.type !== 'hL3Cut') stopHunterL3Song(f);
      else { const HC = a.l2 ? H_L2_CUT : H_L3_CUT; f.l3Song.el.volume = clamp(HC.vol * settings.master * settings.music * 1.6 * clamp((HC.len - a.songT) / HC.fadeOut, 0, 1) * (soundOn ? 1 : 0), 0, 1); }
    }
  }
  // turned down under an ultimate's own music / voice lines, and while the game's paused
  const ultMusic = ult || fighters.some(f => (f.action && (f.action.type === 'shipUlt' || f.action.type === 'broadside')) || f.uiSong);   // (+ Lance's Ultra Instinct theme)
  const on = h => !!h && !h.cut;                    // (a song that's been CUT - muted under a newer one - doesn't hold the battle music down)
  const duck = fighters.some(f => on(f.uiSong) || on(f.ssj2Song) || on(f.l3Song) || on(f.ss1Song) || on(f.sgSong) || on(f.fxSong) || on(f.tsuSong) || on(f.leeSong) || on(f.grindSong) || on(f.sunSong) || on(f.opSong) || on(f.mzSong) || on(f.hkSong) || on(f.rgSong) || on(f.kbSong) || on(f.fsSong) || on(f.omSong) || on(f.asSong) || on(f.amSong) || on(f.madSong)) ? 0 : ultMusic ? 0.2 : paused ? 0.45 : 1;   // (Lance's UI theme: the battle music goes silent)
  el.volume = clamp(BATTLE_MUSIC.vol * battleMusic.level * duck * settings.master * settings.music * 1.6, 0, 1);
  if (el.paused && want) el.play().catch(() => {});
}
// ---- RKO sound (sounds/rko.mp3 via sounds/rko-sfx.js): plays when Aiden starts his RKO ----
let rkoBuf = null;
function loadRkoSfx() {
  if (!window.RKO_SFX_B64 || rkoBuf || !actx) return;
  const bin = atob(window.RKO_SFX_B64), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  actx.decodeAudioData(bytes.buffer).then(b => { rkoBuf = b; }).catch(() => {});
}

// ---- SMASH BROS HIT SOUNDS (sounds/smash-hits.mp3 via sounds/smash-hits-sfx.js) ----
// 49 separate sounds in one file. Sorted by ear-shape (how sharp the start is, how bright, how long) into:
//   light / medium / heavy / huge hits, slashes (bright cracks - weapon hits), slams (deep booms), KO blasts.
// [start, length] in seconds.
let smashBuf = null;
const LAUNCH_SFX_SPEED = 1300;   // knockback this hard (or a throw) plays the launch sound
const SMASH_CLIPS = {
  light:  [[1.08, 0.26], [5.58, 0.37], [32.15, 0.33], [64.24, 0.18]],                        // short punchy pops
  medium: [[1.92, 0.52], [14.75, 0.37], [27.82, 0.57], [33.0, 0.6], [42.61, 0.42]],            // solid smacks
  heavy:  [[29.02, 0.68], [30.42, 0.96], [34.11, 0.75], [15.78, 1.0]],                         // big booming hits
  huge:   [[17.38, 1.35], [7.53, 1.32]],                                                       // the biggest blasts (criticals, ult finishers)
  slash:  [[9.93, 0.29]],                                                                      // bright sharp crack
  slam:   [[43.59, 0.69]],                                                                     // deep thud
  ko:     [[53.3, 1.7]],                                                                       // launched off the stage
  launch: [[44.74, 1.05], [6.42, 0.53], [60.64, 1.6]],                                         // being THROWN / knocked back far
  parry:  [[65.0, 0.39]],                                                                      // perfect blocks only
  // (removed: the Mario-shell-hit sounds that had crept in - old light 48.08 and slashes 19.47 / 20.42 / 23.73 / 25.12)
};
function loadSmashSfx() {
  if (!window.SMASH_HITS_B64 || smashBuf || !actx) return;
  const bin = atob(window.SMASH_HITS_B64), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  actx.decodeAudioData(bytes.buffer).then(b => { smashBuf = b; }).catch(() => {});
}
const smashClip = (kind, vol = 1, rate = 1) => { if (!smashBuf) return false; playClip(pickClip(SMASH_CLIPS[kind]), vol, rate, 0, smashBuf); return true; };

// CAPTAIN HEEL'S VOICE: removed (no voice clips). heelSay is kept as a do-nothing so his moves don't need changing.
function heelSay() {}
// like playClip, but returns a handle (so a line can be cut off)
function playClipH([start, dur], vol, rate, buf) {
  if (!soundOn || !actx || !buf) return null;
  const t = actx.currentTime, s = actx.createBufferSource(), g = actx.createGain();
  s.buffer = buf; s.playbackRate.value = rate * (0.97 + realRandom() * 0.06);
  g.gain.setValueAtTime(vol, t); g.gain.setValueAtTime(vol, t + dur * 0.85); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.04);
  s.connect(g).connect(audioOut()); s.start(t, start, dur + 0.06);
  return { s, g };
}
let slashBuf = null;
const SLASH_CLIP = [0.12, 0.55];
function loadSlashSfx() {
  if (!window.SLASH_SFX_B64 || slashBuf || !actx) return;
  const bin = atob(window.SLASH_SFX_B64), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  actx.decodeAudioData(bytes.buffer).then(b => { slashBuf = b; }).catch(() => {});
}
function playSlash(vol = 1) {
  if (!soundOn || !actx || !slashBuf) return false;
  const [start, dur] = SLASH_CLIP, t = actx.currentTime, s = actx.createBufferSource(), g = actx.createGain();
  s.buffer = slashBuf; s.playbackRate.value = 0.95 + realRandom() * 0.1;
  g.gain.setValueAtTime(vol, t); g.gain.setValueAtTime(vol, t + dur * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + dur);
  s.connect(g).connect(audioOut()); s.start(t, start, dur + 0.02);
  return true;
}
let samusBuf = null;
function loadSamusSfx() {
  if (!window.SAMUS_SFX_B64 || samusBuf || !actx) return;
  const bin = atob(window.SAMUS_SFX_B64), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  actx.decodeAudioData(bytes.buffer).then(b => { samusBuf = b; }).catch(() => {});
}
function startShotCharge(f) {
  if (!soundOn || !actx || !samusBuf || f.shotSnd) return;
  const t = actx.currentTime, s = actx.createBufferSource(), g = actx.createGain();
  s.buffer = samusBuf; s.loop = true;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.8, t + 0.04);
  s.connect(g).connect(audioOut());
  s.start(t);
  f.shotSnd = { s, g }; regHeld(f.shotSnd, 'shotSnd');
}
function stopShotCharge(f) {
  if (!f.shotSnd || !actx) return;
  const { s, g } = f.shotSnd, t = actx.currentTime;
  g.gain.cancelScheduledValues(t);
  g.gain.setValueAtTime(g.gain.value, t);
  g.gain.linearRampToValueAtTime(0.0001, t + 0.06);
  try { s.stop(t + 0.08); } catch (e) {}
  f.shotSnd = null;
}

// ---- Netero's lines for Colbalias's ultimate (cut from your clip) ----
//   sounds/netero-99-hands.wav (2.9-5.4s of the clip)   - "99 hands", played as he activates it
//   sounds/netero-hits.wav     (44.3-46.0s of the clip) - the statue's palm barrage, played while it pummels them
let neteroVoiceBuf = null, neteroHitsBuf = null;
function loadNeteroSfx() {
  if (!actx) return;
  const dec = (b64, set) => {
    if (!b64) return;
    const bin = atob(b64), bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    actx.decodeAudioData(bytes.buffer).then(set).catch(() => {});
  };
  if (!neteroVoiceBuf) dec(window.NETERO_VOICE_B64, b => { neteroVoiceBuf = b; });
  if (!neteroHitsBuf) dec(window.NETERO_HITS_B64, b => { neteroHitsBuf = b; });
  if (!broadsideBuf) dec(window.BROADSIDE_B64, b => { broadsideBuf = b; });
  if (!clonePoofBuf) dec(window.CLONE_POOF_B64, b => { clonePoofBuf = b; });
  if (!uiNoteBuf) dec(window.UI_NOTE_B64, b => { uiNoteBuf = b; });
  if (!uiAwakenBuf) dec(window.UI_AWAKEN_B64, b => { uiAwakenBuf = b; });
  if (!kiChargeBuf) dec(window.KI_CHARGE_B64, b => { kiChargeBuf = b; });
  // (Lance's Super Saiyan 2 now streams its own mp3 - see SSJ2_CUT.src)
  if (!chidoriBuf) dec(window.CHIDORI_B64, b => { chidoriBuf = b; });       // every Chidori
  if (!kiSlashBuf) dec(window.KI_SLASH_B64, b => { kiSlashBuf = b; });     // Lance's Endless Ki Blade: every slash...
  if (!kiFinalBuf) dec(window.KI_FINAL_B64, b => { kiFinalBuf = b; });     // ...and the giant last one
  if (!ninthFormBuf) dec(window.NINTH_FORM_B64, b => { ninthFormBuf = b; }); // Sevon: 'NINTH FORM... RENGOKU!'   // Lance's ki charge (DBZ power-up)   // Lance's Ultra Instinct theme ("are you finished?")   // Lance's Ultra Instinct auto-dodge note
}
// ---- Naruto shadow clone jutsu "poof" (sounds/clone-poof.wav, 2.28-3.6s of your clip) - Colbalias's clone summon ----
let clonePoofBuf = null, lastPoof = null;
function playClonePoof() {
  if (lastPoof && actx && actx.currentTime - lastPoof.at < 0.6) stopBuffer(lastPoof.h, 0.08);   // spamming: cut the last one short
  const h = playBuffer(clonePoofBuf, 0.9);
  if (h) lastPoof = { h, at: actx.currentTime };
  return !!h;
}
// Play a whole decoded sound; returns a handle you can fade out with stopBuffer
function playBuffer(buf, vol = 1, from = 0) {          // (from = start this many seconds into the sound)
  if (!soundOn || !actx || !buf) return null;
  const t = actx.currentTime, s = actx.createBufferSource(), g = actx.createGain();
  s.buffer = buf; g.gain.setValueAtTime(vol, t);
  s.connect(g).connect(audioOut()); s.start(t, Math.min(from, Math.max(0, buf.duration - 0.05)));
  return { s, g };
}
// ---- Captain Heel's ult music: RUMAHOY - "Pirateship" (sounds/ship-ult.mp3 = 1:06-1:14 of the song, via
// sounds/ship-ult-sfx.js). Starts at 1:08 as the ship sails in - the song kicks up right as he slams it down -
// and plays until he's finished, then fades out.
let shipUltBuf = null;
const SHIP_SONG = { from: 2.0, vol: 0.85, fade: 0.9 };      // (from: 2s into the cut = 1:08 in the song)
function loadShipUltSfx() {
  if (!window.SHIP_ULT_B64 || shipUltBuf || !actx) return;
  const bin = atob(window.SHIP_ULT_B64), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  actx.decodeAudioData(bytes.buffer).then(b => { shipUltBuf = b; }).catch(() => {});
}
// ...and the GRAB ultimate's song: RUMAHOY - "Poop Deck Party" (sounds/deck-ult-sfx.js = 1:10-1:21.5), from 1:11
let deckUltBuf = null;
let broadsideBuf = null;                                  // his SIDE ultimate's song (sounds/broadside-sfx.js): "Pirate Metal Drinking Crew", 3:23 on
const BROADSIDE_SONG = { from: 0.104, vol: 0.6, fade: 0.12, say: 6.9, end: 7.65 };   // (from: the clip starts a hair before 3:23. say / end: seconds in, the shouted line the last ball is fired on. fade: how fast it cuts off after that)
const DECK_SONG = { from: 1.0, vol: 0.85 };                 // (from: 1s into the cut = 1:11 in the song)
function loadDeckUltSfx() {
  if (!window.DECK_ULT_B64 || deckUltBuf || !actx) return;
  const bin = atob(window.DECK_ULT_B64), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  actx.decodeAudioData(bytes.buffer).then(b => { deckUltBuf = b; }).catch(() => {});
}
const stoppingNodes = new WeakSet();
function stopBuffer(h, fade = 0.12) {
  if (!h || !actx) return;
  if (h.s) stoppingNodes.add(h.s);
  const t = actx.currentTime;
  h.g.gain.cancelScheduledValues(t); h.g.gain.setValueAtTime(h.g.gain.value, t); h.g.gain.linearRampToValueAtTime(0.0001, t + fade);
  try { h.s.stop(t + fade + 0.02); } catch (e) {}
}

// THE CHIDORI SOUND (sounds/chidori-sfx.js): every Chidori - Colby's / Colten's Chidori Impale and Annihilator, Colbalias's
// Red Chidori, Colby's God Speed: Lightning Blade - chirps with it from the wind-up for as long as it's charging / flying
let chidoriBuf = null;
function chidoriLive(f) {
  const a = f.action;
  if (a && a.type === 'attack' && a.move.chidori && !f.minion) return a.phase === 'startup' || a.phase === 'charge' || (a.phase === 'active' && (!a.rc || a.rc.phase === 'spin' || a.rc.phase === 'fly'));
  if (ult && ult.user === f && ult.def && ult.def.godChidori) return ult.phase === 'charge' || ult.phase === 'dash';
  return false;
}
// Every Chidori loop that's playing, with who it belongs to. It's a LOOP, so something must always stop it: the
// fighter's own check (below) normally does, and sweepChidoriSounds - run every screen frame, whatever's happening -
// catches the rest (the match ended / was quit, the game's paused, the fighter was reset, KO'd or left, an online
// rollback rewound them...). Nothing can be left chirping forever.
const chidoriSounds = new Map();                          // handle -> fighter
function syncChidoriSound(f) {
  if (f.chidoriSnd && !chidoriSounds.has(f.chidoriSnd)) f.chidoriSnd = null;   // (a stale one - e.g. restored by a rollback)
  if (chidoriLive(f)) {
    if (!f.chidoriSnd && soundOn && actx && chidoriBuf && !(typeof RB !== 'undefined' && RB.resim)) {
      const t = actx.currentTime, src = actx.createBufferSource(), g = actx.createGain();
      src.buffer = chidoriBuf; src.loop = true; src.loopStart = 0.15; src.loopEnd = Math.min(chidoriBuf.duration, 1.6);
      g.gain.value = 0.85; src.connect(g).connect(audioOut()); src.start(t);
      f.chidoriSnd = { s: src, g };
      chidoriSounds.set(f.chidoriSnd, f);
    }
  } else if (f.chidoriSnd) { stopBuffer(f.chidoriSnd, 0.25); chidoriSounds.delete(f.chidoriSnd); f.chidoriSnd = null; }
}
// EVERY OTHER HELD SOUND - the loops (ki charge, Kamehameha charge, Hellfire Shot charge) and the long ones (Captain
// Heel's ship songs, Sevon's Ninth Form, Lance's Super Saiyan 2 song and Ultra Instinct theme) - is kept on its fighter.
// If that fighter stops holding it (online rollback put back an older copy of him), he's KO'd or gone, the match is over,
// or (for a loop) what it belongs to has stopped - it's stopped here. While the game's paused they're all frozen (see syncPauseAudio).
const HELD_SOUNDS = {
  kiSnd: f => !!(f.action && f.action.type === 'kiCharge'),
  kameSnd: f => isKameCharging(f),
  shotSnd: f => { const a = f.action; return !!(a && a.type === 'attack' && a.move.chargeShot && a.charging && !ult); },
  shipSong: null, ninthSnd: null, uiSong: null, ssj2Song: null,
};
const heldSounds = new Map();                             // audio node -> { h, k }
function regHeld(h, k) { if (h && h.s && typeof heldSounds !== 'undefined') heldSounds.set(h.s, { h, k }); }   // (known from the moment it starts)
function noteHeldSounds() {                              // (remember what every fighter is holding RIGHT NOW)
  for (const f of new Set([...fighterPool, ...fighters])) for (const k in HELD_SOUNDS) { const h = f[k]; if (h && h.s && !heldSounds.has(h.s)) heldSounds.set(h.s, { h, k }); }
}
function sweepHeldSounds() {
  if (fightFrozen) return;                       // (paused: frozen, not stopped)
  const refs = new Map();
  for (const f of new Set([...fighterPool, ...fighters])) for (const k in HELD_SOUNDS) {   // (clones / minions too)
    const h = f[k];
    if (h && h.s) { refs.set(h.s, { f, k }); if (!heldSounds.has(h.s)) heldSounds.set(h.s, { h, k }); }
  }
  for (const [node, e] of heldSounds) {
    if (stoppingNodes.has(node)) { heldSounds.delete(node); continue; }   // (already being stopped / faded on purpose)
    const r = refs.get(node), live = HELD_SOUNDS[e.k];
    let ok = !!r && r.k === e.k && scene === 'fight' && soundOn && fighters.includes(r.f) && r.f.respawnTimer <= 0;
    if (ok && live) ok = !paused && live(r.f);
    if (ok) continue;
    stopBuffer(e.h, 0.2); heldSounds.delete(node);
    if (r && r.f[e.k] && r.f[e.k].s === node) r.f[e.k] = null;
  }
}
function sweepChidoriSounds() {
  if (fightFrozen) return;
  for (const [h, f] of chidoriSounds) {
    const keep = scene === 'fight' && !paused && soundOn && f.chidoriSnd === h && fighters.includes(f) && f.respawnTimer <= 0 && chidoriLive(f);
    if (keep) continue;
    stopBuffer(h, 0.2); chidoriSounds.delete(h);
    if (f.chidoriSnd === h) f.chidoriSnd = null;
  }
}
// Called every frame: charge sound on while charging, off the moment it's fired or interrupted
function syncKame(f) {
  // (ONLINE: not while a rollback is REPLAYING old steps - turning these on / off for steps that already happened restarted
  //  the charge loops over and over. The next real step puts them right.)
  if (typeof RB !== 'undefined' && RB.resim) return;
  syncChidoriSound(f);
  if (f.action && f.action.type === 'kiCharge' && !f.kiSnd && !RB.resim) startKiChargeSound(f);   // (Lance's ki charge)
  if (isKameCharging(f)) startKameCharge(f); else stopKameCharge(f);
  const a = f.action;                                                      // Colbalias's Hellfire Shot
  if (a && a.type === 'attack' && a.move.chargeShot && a.charging && !ult) startShotCharge(f); else stopShotCharge(f);
}

function playTeleport(vol = 0.9) {
  if (teleportSrc) { try { teleportSrc.stop(); } catch (e) {} }    // chaining vanishes: cut off the last one
  const [start, dur] = TELEPORT_CLIP;
  const t = actx.currentTime, s = actx.createBufferSource(), g = actx.createGain();
  s.buffer = teleportBuf;
  s.playbackRate.value = 0.97 + realRandom() * 0.06;
  g.gain.setValueAtTime(vol, t);
  g.gain.setValueAtTime(vol, t + dur * 0.7);
  g.gain.linearRampToValueAtTime(0.0001, t + dur);
  s.connect(g).connect(audioOut());
  s.start(t, start, dur + 0.02);
  teleportSrc = s;
}
// Play one clip out of the file (with a tiny random pitch change so repeats don't sound copy-pasted)
function playClip([start, dur], vol = 1, rate = 1, at = 0, buf = fightBuf) {
  const t = actx.currentTime + at, s = actx.createBufferSource(), g = actx.createGain();
  s.buffer = buf;
  s.playbackRate.value = rate * (0.94 + realRandom() * 0.12);
  g.gain.setValueAtTime(vol, t);
  g.gain.setValueAtTime(vol, t + dur * 0.8);
  g.gain.linearRampToValueAtTime(0.0001, t + dur);
  s.connect(g).connect(audioOut());
  s.start(t, start, dur + 0.02);
}
const pickClip = list => list[(realRandom() * list.length) | 0];   // (sounds never touch the fight's shared random numbers)

// Browsers only allow audio after the player presses something, so start it on the first key/click
// Every sound effect goes through this one volume knob (master x sound effects)
let sfxBus = null;
function audioOut() {
  if (!sfxBus) { sfxBus = actx.createGain(); sfxBus.connect(actx.destination); }
  sfxBus.gain.value = settings.master * settings.sfx;
  return sfxBus;
}
function unlockAudio() {
  startMenuMusicElement();                         // the menu music can start now too
  if (!actx) {
    try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    noiseBuf = actx.createBuffer(1, actx.sampleRate, actx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = realRandom() * 2 - 1;   // (never the fight's shared random numbers)
    loadFightSfx();
    loadTeleportSfx();
    loadKameSfx();
    loadLanceClips();                               // (Lance's Kamehameha voice + blast, and KAIOKEN!)
    loadShieldSfx();
    loadSamusSfx();
    loadNeteroSfx();
    loadSlashSfx();
    loadRkoSfx();
    loadSmashSfx();
    loadShipUltSfx();
    loadDeckUltSfx();
    loadMyTurnSfx();
  }
  if (actx.state === 'suspended') actx.resume();
}
addEventListener('keydown', unlockAudio);
addEventListener('pointerdown', unlockAudio);
addEventListener('load', () => { if (window.appInfo) unlockAudio(); });   // the desktop app allows sound right away: music on the title screen (once every sound file has loaded)

function playCustom(name, vol) {
  const el = customSfx[name];
  if (!el) return false;
  const c = el.cloneNode(); c.volume = clamp(vol * settings.master * settings.sfx, 0, 1); c.play().catch(() => {});
  return true;
}
// Building blocks: a pitched "thump" and a filtered noise "crack"
function tone(type, f0, f1, dur, vol, at = 0) {
  const t = actx.currentTime + at, o = actx.createOscillator(), g = actx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(audioOut()); o.start(t); o.stop(t + dur + 0.02);
}
function noise(filterType, freq, q, dur, vol, at = 0, freqEnd) {
  const t = actx.currentTime + at, s = actx.createBufferSource(), fl = actx.createBiquadFilter(), g = actx.createGain();
  s.buffer = noiseBuf; fl.type = filterType; fl.frequency.setValueAtTime(freq, t); fl.Q.value = q;
  if (freqEnd) fl.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(fl).connect(g).connect(audioOut()); s.start(t, realRandom() * 0.5); s.stop(t + dur + 0.02);
}

const sfx_ = {
  // HUNTER POWERING UP: sounds/hunter-ssj.mp3 (Super Saiyan) / sounds/hunter-lssj.mp3 (Legendary, Legendary 3) - if the files are there
  hunterForm(n) { if (!soundOn) return; playCustom(n >= 2 ? 'hunter-lssj' : 'hunter-ssj', 1); },
  // Connected hit: meaty body thump + sharp smack. power 0..1 (bigger hits = deeper and louder)
  hit(power = 0.5) {
    if (!soundOn || !actx) return;
    if (playCustom('hit', 0.5 + power * 0.5)) return;
    const p = clamp(power, 0, 1);
    if (smashBuf) {                                   // Smash Bros hit sounds: light / medium / heavy by hit strength
      smashClip(p < 0.35 ? 'light' : p < 0.7 ? 'medium' : 'heavy', 0.6 + p * 0.4);
      return;
    }
    if (fightBuf) {                                   // your sound effects: light / medium / heavy by hit strength
      const cls = p < 0.35 ? 'light' : p < 0.7 ? 'medium' : 'heavy';
      playClip(pickClip(FIGHT_CLIPS[cls]), 0.65 + p * 0.35);
      return;
    }
    tone('sine', 180 - p * 60, 45, 0.12 + p * 0.14, 0.55 + p * 0.35);              // thump
    noise('bandpass', 1800 - p * 700, 0.9, 0.06 + p * 0.05, 0.5 + p * 0.3);       // smack
    noise('lowpass', 500, 0.7, 0.1 + p * 0.1, 0.25 + p * 0.3);                     // body
    if (p > 0.6) tone('triangle', 70, 30, 0.35, 0.35 * p, 0.01);                    // heavy boom
  },
  // Clash: ringing metallic CLANG (inharmonic partials) + impact
  clash(big = true, at = 0) {                          // at: start a little later (after a teleport's zip)
    if (!soundOn || !actx) return;
    if (!at && playCustom('clash', big ? 1 : 0.6)) return;
    if (fightBuf) {                                   // your sound effects
      if (big) { playClip(FIGHT_CLIPS.biggest, 1, 0.92, at); playClip(FIGHT_CLIPS.slap, 0.7, 0.85, at); }   // lock-up / break
      else playClip(pickClip(FIGHT_CLIPS.medium), at ? 0.55 : 0.8, 1, at);                                 // each exchanged blow
      return;
    }
    const v = big ? 1 : 0.55, d = big ? 0.7 : 0.3;
    for (const [f, a] of [[523, 0.18], [1307, 0.14], [2093, 0.1], [3311, 0.07], [4870, 0.05]]) tone('triangle', f, f * 0.97, d, a * v, at);
    noise('highpass', 3000, 0.7, 0.12, 0.35 * v, at);
    tone('sine', 140, 50, 0.2, 0.5 * v, at);
  },
  block() { if (!soundOn || !actx) return; tone('square', 320, 160, 0.08, 0.15); noise('bandpass', 900, 2, 0.06, 0.25); },
  parry() {
    if (!soundOn || !actx) return;
    tone('sine', 1760, 1760, 0.6, 0.25); tone('sine', 2637, 2637, 0.45, 0.15); tone('sine', 3520, 3400, 0.3, 0.08);
    noise('highpass', 4000, 0.7, 0.15, 0.2);
  },
  whoosh(heavy = false) {
    if (!soundOn || !actx) return;
    noise('bandpass', heavy ? 300 : 600, 1.4, heavy ? 0.22 : 0.13, heavy ? 0.22 : 0.14, 0, heavy ? 1400 : 2600);
  },
  grab() { if (!soundOn || !actx) return; tone('sine', 220, 120, 0.06, 0.3); noise('lowpass', 800, 1, 0.05, 0.25); },
  slam() { if (!soundOn || !actx) return; if (smashClip('slam', 0.95)) return; tone('sine', 110, 35, 0.35, 0.8); noise('lowpass', 400, 0.7, 0.25, 0.5); },
  // the very biggest hits (criticals, ultimate finishers)
  huge() { if (!soundOn || !actx) return; if (!smashClip('huge', 1)) { tone('sine', 80, 25, 0.9, 0.9); noise('lowpass', 700, 0.6, 0.7, 0.6, 0, 120); } },
  // a blade biting in (scythe / greatsword hits), layered on top of the hit sound
  cut(vol = 0.55) { if (!soundOn || !actx) return; smashClip('slash', vol); },
  // Blade "shing" - a thin metallic ring (the cut appearing)
  shing() { if (!soundOn || !actx) return; tone('sine', 3800, 3500, 0.9, 0.12); tone('sine', 5100, 4800, 0.6, 0.06); noise('highpass', 6000, 0.7, 0.25, 0.12); },
  // Small ki blast (Ki Storm) - a quick pew
  blast() { if (!soundOn || !actx) return; tone('square', 1300, 500, 0.05, 0.05); noise('bandpass', 2200, 3, 0.04, 0.08); },
  // Kamehameha / ki burst - a rushing roar
  beam(power = 0.6) {
    if (!soundOn || !actx) return;
    noise('lowpass', 600, 0.8, 0.55, 0.35 * power, 0, 2600);
    tone('sawtooth', 110, 70, 0.55, 0.12 * power); tone('sine', 220, 160, 0.5, 0.2 * power);
  },
  // Sword slash (Colby's neutral scythe swings)
  slash(vol = 1) { if (!playSlash(vol)) this.whoosh(true); },
  // HAILIE's knife: every slash she makes with it, in moves and ultimates (sounds/battle/hailie-slash.wav)
  knife(vol = 1) { if (!soundOn) return; if (typeof playSpack !== 'function' || !playSpack('hailieKnife', vol)) this.whoosh(true); },
  // Z vanish: a sharp rising "zip"
  vanish(vol) {
    if (!soundOn || !actx) return;
    if (teleportBuf) return playTeleport(vol);    // your DBZ teleport sound
    noise('bandpass', 2500, 2.5, 0.09, 0.3, 0, 9000); tone('sine', 900, 2600, 0.07, 0.12);
  },
  // Footstep for the walk-away
  step() { if (!soundOn || !actx) return; tone('sine', 120, 70, 0.07, 0.25); noise('lowpass', 600, 1, 0.05, 0.12); },
  // locking in your CLASH power bar: a sharp click + a ping that's higher the fuller you stopped it (a bright double
  // chime right at the top)
  clashLock(v = 50) {
    if (!soundOn || !actx) return;
    const k = clamp(v / 100, 0, 1), f0 = 380 + 900 * k;
    noise('highpass', 3000, 0.8, 0.03, 0.35);
    tone('square', f0, f0 * 1.02, 0.09, 0.16);
    tone('sine', f0 * 2, f0 * 2, 0.18, 0.18);
    if (k >= 0.88) { tone('sine', 2093, 2093, 0.35, 0.2, 0.06); tone('sine', 3136, 3136, 0.3, 0.12, 0.06); }
  },
  // a bone SNAPPING (Captain Heel's arm bar): a dry crack + a crunch
  snap() { if (!soundOn || !actx) return; noise('highpass', 2600, 0.9, 0.05, 0.6); tone('square', 900, 180, 0.04, 0.2); noise('bandpass', 1100, 3, 0.09, 0.4, 0.03); },
  launch(vol = 0.85) { if (!soundOn || !actx) return; smashClip('launch', vol); },   // thrown / sent flying
  ko() { if (!soundOn || !actx) return; if (smashClip('ko', 1)) return; tone('sine', 90, 25, 0.8, 0.8); noise('lowpass', 900, 0.5, 0.6, 0.5, 0, 150); tone('sawtooth', 300, 60, 0.4, 0.12); },
};const sfx = {};                                          // (every one goes through the online sound gate - see gateSound)
for (const k of Object.keys(sfx_)) sfx[k] = typeof sfx_[k] === 'function' ? gateSound('sfx.' + k, sfx_[k]) : sfx_[k];
// (the ONLINE SOUND GATE wrappers for the sound functions: see the top of js/19-main-loop.js - they have to run after every file has loaded)


// ---------------- Helpers ----------------
const approach = (v, target, delta) => v < target ? Math.min(v + delta, target) : Math.max(v - delta, target);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, k) => a + (b - a) * k;

// Aiden's DARKEST LARIAT (neutral K): projectiles pass straight through him while he's spinning (physical hits still
// land on him). (His ALOLAN WHIP dash grab used to be immune too - now projectiles CAN hit him out of it.)
const projPhase = t => !!(t.char === 'AIDEN' && t.action && t.action.type === 'attack' &&
  t.action.key === 'neutralRanged' && t.action.phase !== 'end');
// ...and a shot that's gone THROUGH him while he spun has MISSED him for good (it doesn't catch him as the spin ends)
const phasedThrough = (s, t) => projPhase(t) && ((s.hit && circleHitsFighter(s.x, s.y, (s.r || 12) + 24, t) && s.hit.add(t)), true);
// powering up (a transformation) or mid-COMEBACK: they can't be moved, swapped, frozen or stopped - it plays out
function powerUpLocked(f) {
  const a = f && f.action;
  if (sceneHeld(f)) return true;
  return !!a && (['ss1Cut', 'ssj2Cut', 'hL3Cut', 'uiTransform', 'sgCut', 'sgWait', 'cruelSun', 'cAirStrike', 'broadside', 'omKameCb', 'madCb'].includes(a.type) || (a.type === 'leeUlt' && a.comeback) ||
                 (a.type === 'ultStart' && a.def && a.def.statue));   // (COLBALIAS summoning the 100-TYPE GUANYIN)
}
// LANCE / HUNTER TRANSFORMING: untouchable - EXCEPT by an ULTIMATE or a COMEBACK. ultHitCtx is on while one of those is
// doing its hitting (set around each fighter's update / their hitboxes / each projectile / the ultimate sequence).
let ultHitCtx = false;
const ULT_SRC_TYPES = ['fallSun', 'kiBlade', 'nightLion', 'cruelSun', 'ultStart', 'ultSeq', 'ultBeam', 'flameDragon', 'tsukuyomi', 'hDome', 'sgCut', 'fxSac', 'leeUlt', 'hGrindCut', 'shipUlt', 'broadside', 'kiBarrage', 'uiTransform'];
const isUltSource = f => !!(f && f.action && (ULT_SRC_TYPES.includes(f.action.type) ||
  (f.action.type === 'attack' && (f.action.key === 'ult' || (f.action.move && (f.action.move.hunterUlt || f.action.move.tigerUlt || f.action.move.finalExp))))));
const ultProjectile = s => !!(s && (s.ult || s.ultHit || s.kind === 'dragon' || s.kind === 'tiger' || s.eraser || s.bigKi || (s.owner && isUltSource(s.owner))));
const TF_HITTABLE = ['ss1Cut', 'ssj2Cut', 'hL3Cut', 'uiTransform'];
const TF_CUT_DMG = 0.5;   // damage taken while in a transformation cutscene (no control): half
// UNSTOPPABLE: mid-TRANSFORMATION, or COLTEN in THE SUN. Hits on them do their DAMAGE - but no knockback (none stored either),
// no grabs, no freezing, no swapping, no being carried off by an ultimate. It plays out.
const unstoppable = t => !!(t && t.action && (t.action.type === 'cruelSun' || t.action.type === 'cAirStrike' ||
   (t.action.type === 'flameDragon' && t.action.phase === 'summon') ||
   (t.action.type === 'ultStart' && t.action.def && t.action.def.statue) ||   // (COLBALIAS clasping his hands for the 100-TYPE GUANYIN: hits hurt, nothing stops it)   // (SEVON breathing in for his NINTH FORM: hits HURT now - Z vanish away)   // (COLTEN calling in AIR SUPPORT: hits still hurt, they just can't stop it)
   TF_HITTABLE.includes(t.action.type)));
// one of COLBALIAS'S SHADOW CLONES while his 100-Type Guanyin is up (their hits don't stun - see applyHit / canBeGrabbed)
const guanyinClone = c => !!(c && c.minion && c.owner && typeof ult !== 'undefined' && ult && ult.def && ult.def.statue && ult.user === c.owner);
function isIntangible(f) {
  if (ultHitCtx && f.action && TF_HITTABLE.includes(f.action.type) && (lanceKin(f) || f.char === 'HUNTER') && !(f.invuln > 0)) return false;   // (an ultimate / comeback gets through)
  if (f.invuln > 0) return true;
  if (f.phaseT > 0) return true;                                  // (Hailie, incorporeal: nothing touches her)
  if (sceneHeld(f)) return true;                                // (Night Lion / Endless Ki Blade: him and the one he's caught)
  const a = f.action;
  if (a && a.type === 'nightLion' && a.ph === 'dash' && a.t < NIGHT_LION.wind) return true;   // (Lance's lion coming together round him: nothing gets through it. Once he goes, he can be hit)
  if (a && a.type === 'uiDash' && a.phase === 'vanish') return true;   // (vanished: nothing can touch him)
  if (a && a.type === 'attack' && a.move && a.move.dragonFist && a.ph && a.ph !== 'wind' && a.ph !== 'dash') return true;   // (Hunter mid-Dragon Fist)
  if (a && a.type === 'attack' && a.move && a.move.finalExp) return true;   // (Lance's Final Explosion: NOTHING interrupts it - no hit, grab or throw)
  if (a && a.type === 'flameDragon' && a.phase === 'summon') return false;   // (SEVON's Ninth Form breath-in: he CAN be hit - see unstoppable)
  if (a && ['sunFrozen', 'thrown', 'ultSeq', 'ultVictim', 'ultBeam', 'flameDragon', 'tsukuyomi', 'hDome', 'tsukuVictim', 'hDomeVictim', 'sgCut', 'sgVictim', 'sgWait', 'fxSac', 'fxFrozen', 'leeUlt', 'leeVictim', 'madVictim', 'hGrindCut', 'shipUlt', 'broadside', 'gazeSwap', 'swapped', 'omKameCb'].includes(a.type)) return true;   // nothing else can hit you mid-throw / ultimate (a CLASH can be broken up, though)
  return !!a && (a.type === 'spot' || a.type === 'roll' || a.type === 'air') && a.t >= a.iStart && a.t <= a.iEnd;
}
// CROUCHING: hold down on the ground to duck. Your hurtbox shrinks to ~60% height, so HIGH attacks
// (head kicks, high punches, some projectiles) sail right over you. You can't walk while crouched.
const CROUCH_HEIGHT = 0.6;
const hurtH = f => f.crouching ? f.h * CROUCH_HEIGHT : f.h;
// THE GREATSWORD's blade in the world, as it's drawn this frame: from just past the crossguard to the point (and how
// thick it is). Only for the big sword (Colten's Dragonslayer - or anyone holding it), only while the pose aims it.
function bladeSeg(p) {
  const fig = figureOf(p), look = fig.look || {};
  if (!look.greatsword || look.katana || look.dualKatana || fig.noScythe) return null;
  let pz = fig.pose, f = fig.face;
  if (!pz || pz.sw === undefined) return null;
  if (pz.mirror) f = -f;
  const turnX = pz.turnX !== undefined ? pz.turnX : 1; if (turnX < 0) f = -f;
  const S = (look.scale || 1) * (fig.sizeMul || 1), sx = turnX !== 1 ? Math.max(0.22, Math.abs(turnX)) : 1;
  const hipY = -(LEG_UP + LEG_LOW - 1) - pz.bob * LEG_SCALE;
  const shoulder = { x: Math.sin(pz.lean) * TORSO * f, y: hipY - Math.cos(pz.lean) * TORSO };
  const { hand, ux, uy } = swordHold(shoulder, pz, f);
  const W = (lx, ly) => {                                         // local -> world (spin round the hip, then scale)
    if (pz.spin) { const c = Math.cos(pz.spin), s = Math.sin(pz.spin), dy = ly - hipY; [lx, ly] = [lx * c - dy * s, hipY + lx * s + dy * c]; }
    return { x: fig.x + lx * S * sx, y: fig.y + ly * S };
  };
  const BL = look.powerSword ? PSWORD.len : 156;                  // (the POWER SWORD is longer)
  return { a: W(hand.x + ux * 8, hand.y + uy * 8), b: W(hand.x + ux * BL, hand.y + uy * BL), r: (look.powerSword ? 12 : 17) * S };
}
// does the blade touch them? (samples along it) - returns the contact point
function bladeTouch(B, t) {
  for (let k = 0; k <= 10; k++) {
    const x = B.a.x + (B.b.x - B.a.x) * (1 - k / 10), y = B.a.y + (B.b.y - B.a.y) * (1 - k / 10);   // (from the point inward)
    if (circleHitsFighter(x, y, B.r, t)) return { x, y };
  }
  return null;
}
function circleHitsFighter(x, y, r, f) {
  const cx = clamp(x, f.x - f.w / 2, f.x + f.w / 2);
  const cy = clamp(y, f.y - hurtH(f), f.y);
  return Math.hypot(x - cx, y - cy) < r;
}

