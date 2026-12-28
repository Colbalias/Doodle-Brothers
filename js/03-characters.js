// ---------------- Characters ----------------
// stats: runSpeed, airSpeed, jumpVel, doubleJumpVel, weight (higher = harder to launch)
const DEFAULT_STATS = { runSpeed: RUN_SPEED, airSpeed: AIR_SPEED, jumpVel: JUMP_VEL, doubleJumpVel: DOUBLE_JUMP_VEL, weight: 1 };
// =====================================================================
//  COLTEN - green stickman, brown hair spiked up at the forehead, rectangle reading glasses, and a HUGE
//  GREATSWORD (Ganondorf, Smash Ultimate). Slow, telegraphed swings with AMAZING reach and big damage -
//  and he needs to CHARGE them to get the most out of them. Sturdier than Lance/Colby, lighter than Aiden.
//  "sw" in a pose = the angle of the sword blade (same as limbs: 0 = straight down, PI/2 = forward, PI = up).
// =====================================================================
// hitboxes along the blade: n circles from (x0,y0) (near his hand) to (x1,y1) (the tip)
const bladeHits = (x0, y0, x1, y1, n, h, extra = {}) => Array.from({ length: n }, (_, i) => {
  const k = n > 1 ? i / (n - 1) : 0;
  return { x: x0 + (x1 - x0) * k, y: y0 + (y1 - y0) * k, r: h.r || 26, dmg: h.dmg, base: h.base, growth: h.growth, angle: h.angle, ...extra };
});
// (His original Ganondorf-style sword set: no longer his moveset - he's Colby's ECHO now, see COLTEN_MOVES
// below - but his ultimate still uses these swings.)
const COLTEN_GANON = {
  // PERFECT BLOCK COUNTER: a fast flat cut straight back at them
  counter: { name: 'Warlord Riposte', startup: 0.03, active: 0.1, endlag: 0.24, lunge: 300, lungeFriction: 0.6,
    hitboxes: bladeHits(40, -66, 150, -60, 4, { dmg: 13, base: 480, growth: 6.5, angle: 40, r: 28 }),
    wind: pose({ lean: -0.2, bob: -8, legA: [0.75, 0.6], legB: [-0.6, 0.2], armA: [-1.2, -0.6], armB: [-0.8, -0.8], sw: -1.6 }),
    strike: pose({ lean: 0.4, bob: -10, legA: [1.0, 0.6], legB: [-0.9, 0.1], armA: [1.55, 0], armB: [-0.6, -0.8], sw: 1.62 }),
    fire() { sfx.slash(1.1); } },

  // ---------- J on the ground ----------
  // 2-hit: a wide horizontal slash, then a heavy rising backhand cut
  jab: { name: 'Warlord Slash', startup: 0.1, active: 0.08, endlag: 0.2, combo: 'jab2', sweep: true,
    hitboxes: bladeHits(40, -70, 150, -60, 4, { dmg: 5, base: 150, growth: 0.6, angle: 50 }),
    wind: pose({ lean: -0.15, bob: -6, legA: [0.7, 0.55], legB: [-0.6, 0.2], armA: [-0.9, -0.9], armB: [-0.6, -0.9], sw: -1.3 }),
    strike: pose({ lean: 0.3, bob: -8, legA: [0.85, 0.6], legB: [-0.75, 0.15], armA: [1.6, 0], armB: [0.4, -1.2], sw: 1.6 }),
    fire() { sfx.slash(); } },
  jab2: { name: 'Rising Backhand', startup: 0.09, active: 0.1, endlag: 0.3, sweep: true, lunge: 200, lungeFriction: 0.5,
    hitboxes: bladeHits(40, -74, 155, -90, 4, { dmg: 8, base: 380, growth: 4.8, angle: 55 }),
    wind: pose({ lean: 0.3, bob: -10, legA: [0.9, 0.7], legB: [-0.8, 0.2], armA: [-1.3, -0.4], armB: [0.4, -1.2], sw: -1.5 }),     // blade back behind him
    strike: pose({ lean: -0.1, bob: -4, legA: [0.6, 0.4], legB: [-0.6, 0.2], armA: [1.7, 0.05], armB: [-0.5, -0.8], sw: 1.75 }),  // whipped round flat
    fire() { sfx.slash(1.1); } },
  // SIDE J (forward smash): GIANT SLAM - he hoists the greatsword straight up over his head (CHARGE it up there), then brings it
  // down in front of him like a falling tree: it hits all the way down the arc, SLAMS into the floor, and a shockwave tears
  // along the ground the way he's facing.
  sideGround: { name: 'Giant Slam', startup: 0.24, active: 0.12, endlag: 0.44, charge: true, sweep: true, noPush: true,   // (he stays PLANTED - no forward momentum)
    hitboxes: [...bladeHits(10, -150, 50, -205, 3, { dmg: 14, base: 480, growth: 7, angle: 70 }, { from: 0, to: 0.04 }),
               ...bladeHits(45, -115, 145, -125, 4, { dmg: 16, base: 520, growth: 7.6, angle: 50 }, { from: 0.03, to: 0.07 }),
               ...bladeHits(45, -55, 160, -6, 5, { dmg: 18, base: 560, growth: 8, angle: 62 }, { from: 0.06, to: 0.12 })],   // (the SLAM - it bounces them up off the floor)
    wind: pose({ lean: -0.2, bob: -2, legA: [0.75, 0.5], legB: [-0.7, 0.2], armA: [3.0, -0.15], armB: [2.8, -0.25], sw: 3.14 }),   // (sword straight UP above him)
    strike: pose({ lean: 0.65, bob: -18, legA: [1.15, 0.8], legB: [-1.0, 0.1], armA: [1.15, 0], armB: [0.95, -0.2], sw: 0.75 }),   // (driven down into the floor ahead)
    fire() { sfx.slash(1.3); },
    step(f, a) {
      if (a.phase === 'active' && a.t >= a.move.active * 0.5 && !a.slammed && f.ground) {   // THE SLAM: the floor takes it
        a.slammed = true;
        const x = f.x + f.face * 150, cf = clamp((a.mult - 1) / CHARGE_BONUS, 0, 1);
        shake = Math.max(shake, 12 + 10 * cf); hitstop = Math.max(hitstop, 0.05); sfx.slam(); if (cf > 0.5 && sfx.huge) sfx.huge();
        dust(x, f.y, 18 + 12 * cf, 2.4); ring(x, f.y - 8);
        burst(x, f.y - 6, ['#b9b0a3', '#8e857a', '#d6cec2', '#806b5a'], 22 + 16 * cf, -Math.PI / 2, 1.1, 600, { grav: 900 });
        cracks.push({ x, y: f.y, life: 3, max: 3, seed: Math.random() * 1000, size: 1 + 0.8 * cf });
        spawnShot(f, { x: 160, y: -16, vx: 950 + 350 * cf, vy: 0, r: 20 + 10 * cf, dmg: 7, base: 320, growth: 4.2, angle: 65, life: 0.32 + 0.18 * cf, kind: 'wave', pierce: true }, a.mult);
        projectiles[projectiles.length - 1].color = '#cfd8e6';
      }
      return false;
    } },
  // UP J (up smash): HEAVEN CLEAVER - a huge arc from in front of him, up over his head, and down behind
  upGround: { name: 'Heaven Cleaver', startup: 0.2, active: 0.16, endlag: 0.4, charge: true, sweep: true,
    hitboxes: [...bladeHits(60, -80, 150, -100, 3, { dmg: 15, base: 520, growth: 7.4, angle: 80 }, { from: 0, to: 0.06 }),
               ...bladeHits(20, -120, 30, -200, 3, { dmg: 16, base: 540, growth: 7.6, angle: 86 }, { from: 0.04, to: 0.11 }),
               ...bladeHits(-40, -110, -130, -90, 3, { dmg: 15, base: 520, growth: 7.4, angle: 100 }, { from: 0.09, to: 0.16 })],
    wind: pose({ lean: 0.3, bob: -12, legA: [0.85, 0.8], legB: [-0.7, 0.3], armA: [1.3, -0.2], armB: [0.9, -0.5], sw: 1.2 }),
    strike: pose({ lean: -0.4, bob: -4, legA: [0.6, 0.4], legB: [-0.6, 0.3], armA: [-2.6, 0.1], armB: [-2.2, -0.2], sw: -2.3 }),
    fire() { sfx.slash(1.2); } },
  // DOWN J (down smash): CYCLONE REAPER - crouched low, he SPINS with the greatsword held out flat along the floor: it swipes
  // low on BOTH sides at once, round and round - a quick catching swipe, then the full-power one. Charge it.
  downGround: { name: 'Cyclone Reaper', startup: 0.18, active: 0.26, endlag: 0.4, charge: true, mirrorSpin: 0.045,
    hitboxes: [...[1, -1].flatMap(sd => bladeHits(40 * sd, -16, 150 * sd, -10, 4, { dmg: 6, base: 150, growth: 0.8, angle: sd > 0 ? 75 : 105 }, { from: 0, to: 0.12, group: 0 })),
               ...[1, -1].flatMap(sd => bladeHits(40 * sd, -16, 155 * sd, -10, 4, { dmg: 12, base: 470, growth: 6.8, angle: sd > 0 ? 30 : 150 }, { from: 0.12, to: 0.26, group: 1 }))],
    wind: pose({ lean: 0.1, bob: -18, legA: [1.0, 1.2], legB: [-0.8, 0.5], armA: [-0.8, -0.4], armB: [-0.6, -0.5], sw: -1.4 }),          // (blade drawn back, low)
    strike: pose({ lean: 0.35, bob: -28, legA: [1.25, 1.45], legB: [-1.0, 0.7], armA: [1.25, 0.05], armB: [1.0, -0.2], sw: 1.5 }),        // (crouched, blade out flat along the floor)
    fire(f) { sfx.slash(1.1); dust(f.x, f.y, 14, 2); },
    step(f, a, dt) {                                                 // (the blade's sweep throws up a ring of dust and sparks)
      if (a.phase === 'active' && Math.random() < dt * 50) { const sd = Math.random() < 0.5 ? 1 : -1;
        dust(f.x + sd * (60 + Math.random() * 90), f.y, 1, 1.4); if (Math.random() < 0.3) burst(f.x + sd * 140, f.y - 10, ['#ffffff', '#cfd8e6'], 2, sd > 0 ? 0 : Math.PI, 0.8, 300, { grav: 400 }); }
      return false;
    } },
  // RUNNING ATTACK: CHARGING THRUST - runs the sword straight through them
  dashAttack: { name: 'Charging Thrust', startup: 0.12, active: 0.14, endlag: 0.34, lunge: 760, lungeFriction: 0.4,
    hitboxes: bladeHits(40, -64, 160, -64, 5, { dmg: 12, base: 420, growth: 5.6, angle: 35, r: 24 }),
    wind: pose({ lean: -0.2, bob: -8, legA: [0.8, 0.9], legB: [-0.5, 0.3], armA: [-0.6, -1.5], armB: [-0.2, -1.4], sw: 1.57 }),
    strike: pose({ lean: 0.5, bob: -10, legA: [1.1, 0.6], legB: [-1.0, 0.1], armA: [1.57, 0], armB: [1.3, -0.3], sw: 1.57 }),
    fire(f) { dust(f.x - f.face * 20, f.y, 10, 1.6); sfx.slash(); } },

  // ---------- J in the air ----------
  nair: { name: 'Whirlwind Blade', startup: 0.1, active: 0.24, endlag: 0.2, landLag: 0.14, sweep: true,
    hitboxes: [{ x: 0, y: -55, r: 110, dmg: 6, base: 160, growth: 0.5, angle: 70, from: 0, to: 0.1, group: 0 },
               { x: 0, y: -55, r: 112, dmg: 9, base: 400, growth: 5.5, angle: 45, from: 0.12, to: 0.24, group: 1 }],
    wind: pose({ lean: 0, legA: [0.9, 1.6], legB: [0.4, 1.4], armA: [-1.57, 0], armB: [-1.2, -0.5], sw: -1.57 }),
    strike: pose({ lean: 0, legA: [0.9, 1.6], legB: [0.4, 1.4], armA: [1.57, 0], armB: [1.2, -0.5], sw: 1.57 }),
    fire() { sfx.slash(); } },
  fair: { name: 'Executioner', startup: 0.16, active: 0.14, endlag: 0.28, landLag: 0.2, sweep: true,
    hitboxes: [...bladeHits(30, -140, 100, -160, 3, { dmg: 15, base: 470, growth: 7, angle: 40 }, { from: 0, to: 0.05 }),
               ...bladeHits(50, -90, 150, -70, 4, { dmg: 16, base: 480, growth: 7.2, angle: 40 }, { from: 0.04, to: 0.1 }),
               ...bladeHits(40, -30, 130, 20, 4, { dmg: 16, base: 460, growth: 7, angle: -70 }, { from: 0.08, to: 0.14 })],   // the end of the chop spikes
    wind: pose({ lean: -0.3, legA: [0.8, 1.5], legB: [0.3, 1.2], armA: [2.9, -0.3], armB: [2.5, -0.4], sw: 3.4 }),
    strike: pose({ lean: 0.4, legA: [0.7, 1.3], legB: [0.2, 1.0], armA: [0.9, 0], armB: [0.6, -0.3], sw: 0.7 }),
    fire() { sfx.slash(1.2); } },
  bair: { name: 'Backhand Cleave', startup: 0.12, active: 0.08, endlag: 0.24, landLag: 0.16,
    hitboxes: bladeHits(-40, -66, -150, -56, 4, { dmg: 14, base: 460, growth: 7, angle: 145 }),
    wind: pose({ lean: 0.2, legA: [0.9, 1.6], legB: [0.4, 1.3], armA: [1.4, -0.6], armB: [1.0, -0.8], sw: 1.2 }),
    strike: pose({ lean: 0.4, legA: [0.7, 1.4], legB: [0.2, 1.1], armA: [-1.6, 0], armB: [-1.2, -0.4], sw: -1.6 }),
    fire() { sfx.slash(); } },
  uair: { name: 'Sky Splitter', startup: 0.1, active: 0.14, endlag: 0.22, landLag: 0.14, sweep: true,
    hitboxes: [...bladeHits(60, -100, 120, -150, 3, { dmg: 12, base: 400, growth: 6, angle: 84 }, { from: 0, to: 0.07 }),
               ...bladeHits(-20, -130, -100, -170, 3, { dmg: 12, base: 400, growth: 6, angle: 92 }, { from: 0.06, to: 0.14 })],
    wind: pose({ lean: 0.2, legA: [0.9, 1.7], legB: [0.4, 1.4], armA: [1.8, 0], armB: [1.4, -0.3], sw: 1.9 }),
    strike: pose({ lean: -0.3, legA: [0.6, 1.2], legB: [0.1, 0.9], armA: [-2.7, 0], armB: [-2.3, -0.2], sw: -2.6 }),
    fire() { sfx.slash(); } },
  // Down air: IMPALER - drives the sword straight down beneath him (spike)
  dair: { name: 'Impaler', startup: 0.14, active: 0.12, endlag: 0.26, landLag: 0.22, spike: true,
    hitboxes: bladeHits(10, -10, 10, 100, 4, { dmg: 15, base: 440, growth: 6.6, angle: -86, r: 24 }),
    wind: pose({ lean: -0.2, legA: [1.2, 2.0], legB: [0.8, 1.8], armA: [2.8, 0.4], armB: [2.5, 0.3], sw: 3.14 }),
    strike: pose({ lean: 0.1, legA: [0.6, 1.4], legB: [0.3, 1.2], armA: [0.2, 0], armB: [-0.1, -0.2], sw: 0 }),
    fire() { sfx.slash(1.1); } },

  // ---------- K: specials ----------
  // NEUTRAL K: WARLOCK BLADE (Ganondorf) - a long wind-up, then a huge forward thrust wreathed in dark energy.
  // Hold to charge: fully charged it's one of the strongest hits in the game.
  neutralRanged: { name: 'Warlock Blade', startup: 0.3, active: 0.12, endlag: 0.46, charge: true, lunge: 320, lungeFriction: 0.5, landLag: 0.2,
    hitboxes: bladeHits(40, -66, 175, -60, 5, { dmg: 18, base: 560, growth: 7.8, angle: 40, r: 28 }),
    wind: pose({ lean: -0.45, bob: -10, legA: [0.9, 0.9], legB: [-0.6, 0.3], armA: [-1.4, -0.6], armB: [-1.1, -0.7], sw: 1.57 }),
    strike: pose({ lean: 0.6, bob: -14, legA: [1.2, 0.7], legB: [-1.05, 0.1], armA: [1.57, 0], armB: [1.4, -0.2], sw: 1.57 }),
    fire(f) {
      for (let k = 0; k < 4; k++) burst(f.x + f.face * (60 + k * 35), f.y - 64, ['#2a0d3a', '#7a2fb0', '#c99bff'], 6, f.face > 0 ? 0 : Math.PI, 0.5, 300, { grav: 0 });
      shake = Math.max(shake, 9); sfx.slash(1.3); sfx.beam(0.3);
    } },
  // SIDE K: GERUDO DASH - charges across the ground with the blade held out, cutting through whoever's there
  sideRanged: { name: 'Gerudo Dash', startup: 0.16, active: 0.22, endlag: 0.36, lunge: 1150, lungeFriction: 0.3, landLag: 0.16,
    hitboxes: bladeHits(40, -60, 150, -54, 4, { dmg: 12, base: 400, growth: 5.2, angle: 40 }),
    wind: pose({ lean: -0.25, bob: -10, legA: [0.85, 0.9], legB: [-0.6, 0.3], armA: [-1.0, -0.8], armB: [-0.7, -0.9], sw: -1.4 }),
    strike: pose({ lean: 0.55, bob: -12, legA: [1.15, 0.7], legB: [-1.0, 0.1], armA: [1.45, 0], armB: [1.1, -0.3], sw: 1.5 }),
    fire(f) { dust(f.x - f.face * 20, f.y, 12, 1.8); sfx.slash(1.1); } },
  // UP K: DARK ASCENSION - his recovery: he rockets upward with the sword raised, cutting on the way up
  upRanged: { name: 'Dark Ascension', startup: 0.1, active: 0.3, endlag: 0.3, landLag: 0.2,
    hitboxes: [...bladeHits(20, -110, 40, -210, 3, { dmg: 4, base: 220, growth: 0.5, angle: 86 }, { from: 0, to: 0.15, group: 0 }),
               ...bladeHits(20, -110, 40, -210, 3, { dmg: 9, base: 420, growth: 5.5, angle: 80 }, { from: 0.16, to: 0.3, group: 1 })],
    wind: pose({ bob: -14, lean: 0.3, legA: [0.9, 1.5], legB: [-0.5, 0.9], armA: [0.4, -0.6], armB: [0.2, -0.6], sw: 0.6 }),
    strike: pose({ lean: -0.1, legA: [0.3, 0.6], legB: [-0.3, 0.9], armA: [3.05, 0], armB: [2.8, -0.2], sw: 3.14 }),
    fire(f, mult, c, a) {
      if (!f.upSpecialUsed) { f.upSpecialUsed = true; f.vy = -1380; f.vx = f.face * 200; f.ground = false; f.y -= 2; a.air = true; }
      burst(f.x, f.y, ['#7a2fb0', '#ffffff'], 14, -Math.PI / 2, 0.6, 450); sfx.slash();
    } },
  // DOWN K: WARLORD'S QUAKE - plunges the greatsword into the ground; the floor erupts on both sides of him
  downRanged: { name: "Warlord's Quake", startup: 0.26, active: 0.12, endlag: 0.42, charge: true, landLag: 0.2,
    hitboxes: [{ x: 70, y: -20, r: 42, dmg: 13, base: 450, growth: 6.4, angle: 72 }, { x: 140, y: -16, r: 38, dmg: 12, base: 430, growth: 6, angle: 70 },
               { x: -70, y: -20, r: 42, dmg: 13, base: 450, growth: 6.4, angle: 108 }, { x: -140, y: -16, r: 38, dmg: 12, base: 430, growth: 6, angle: 110 }],
    wind: pose({ lean: -0.2, bob: -2, legA: [0.6, 0.4], legB: [-0.5, 0.2], armA: [3.0, 0.2], armB: [2.8, 0.1], sw: 3.14 }),
    strike: pose({ lean: 0.3, bob: -22, legA: [1.0, 1.1], legB: [-0.8, 0.5], armA: [0.4, 0.1], armB: [0.3, 0], sw: 0.05 }),
    fire(f) {
      if (!f.ground) f.vy = Math.max(f.vy, 1500);
      for (const d of [1, -1]) for (let k = 1; k <= 3; k++) dust(f.x + d * k * 45, f.y, 8, 2);
      cracks.push({ x: f.x + f.face * 10, y: f.y, life: 3, max: 3, seed: Math.random() * 1000, size: 1.6 });
      ring(f.x, f.y); shake = Math.max(shake, 12); sfx.slam(); sfx.slash(1.1);
    } },
};
// Colten's ultimate: WARLORD'S JUDGMENT - 3 giant sword swings, every one a CRITICAL hit (see updateSwordUlt)
const COLTEN_ULT_SWINGS = [
  { wind: COLTEN_GANON.sideGround.wind, strike: COLTEN_GANON.sideGround.strike },
  { wind: COLTEN_GANON.jab2.wind, strike: COLTEN_GANON.jab2.strike },
  { wind: COLTEN_GANON.upGround.wind, strike: COLTEN_GANON.sideGround.strike },
];

// ---------------- COLTEN = COLBY'S ECHO FIGHTER ----------------
// Same moveset as Colby (taekwondo kicks on J, weapon moves on K, side K throws the weapon, bare-handed
// punch/kick string while it's thrown) - but every WEAPON move is done with his GREATSWORD: more reach,
// more damage, slower. His kicks hit a little harder and are a touch slower (he's the heavier rival).
const COLTEN_ECHO = { reach: 1.15, dmg: 1.25, slow: 1.15, kickDmg: 1.1, kickSlow: 1.08 };
// a scythe pose -> the same pose with the greatsword: the front hand goes where the scythe grip was, and the
// blade points where the scythe shaft pointed (pitch: 0 = forward, PI/2 = up; yaw: turned round his body)
function scToSword(p) {
  if (!p || !p.sc) return p;
  const s = p.sc, q = { ...p };
  q.armA = [Math.atan2(s.gx || 0, s.gy || 1), 0.15];
  q.sw = Math.atan2(Math.cos(s.pitch || 0) * Math.cos(s.yaw || 0), -Math.sin(s.pitch || 0));
  delete q.sc;
  return q;
}
function buildEcho(src) {
  const usesWeapon = m => !!m && !!((m.strike && m.strike.sc) || (m.wind && m.wind.sc) || m.spinScythe || m.throwScythe);
  const out = {};
  for (const [k, m] of Object.entries(src)) {
    if (!m || typeof m !== 'object') { out[k] = m; continue; }
    const w = usesWeapon(m);
    const R = w ? COLTEN_ECHO.reach : 1, D = w ? COLTEN_ECHO.dmg : COLTEN_ECHO.kickDmg, S = w ? COLTEN_ECHO.slow : COLTEN_ECHO.kickSlow;
    const e = { ...m, startup: m.startup * S, endlag: m.endlag * S, spinScythe: false };
    if (m.hitboxes) e.hitboxes = m.hitboxes.map(h => ({ ...h, x: h.x * R, r: h.r * (w ? 1.05 : 1), dmg: Math.round(h.dmg * D * 10) / 10, base: h.base * (w ? 1.06 : 1) }));
    if (w) for (const pk of ['wind', 'strike', 'strike2', 'strike3']) if (m[pk]) e[pk] = scToSword(m[pk]);
    out[k] = e;
  }
  return out;
}
// COLTEN THE KNIGHT: his own kit again - big, slow, GIANT greatsword slashes (the old Ganondorf-style set), made even
// slower and heavier: every swing takes longer to come out and to recover from, and hits a lot harder. A third hit on
// his J string: GIANT'S CRASH, the sword raised overhead and brought straight down.
const COLTEN_KNIGHT = { startup: 1.05, active: 1.6, endlag: 0.9, dmg: 1.05, base: 1.06, reach: 1.08 };   // (Nov 2026: a bit less damage - a bit faster)
// (active x1.8: every swing PLAYS OUT across its hit window - the blade visibly travels from the wind-up to the finish,
//  and the wind-up itself rises at a pace you can see (windUp). He's slow: you should always see it coming.)
COLTEN_GANON.jab2.combo = 'jab3';
COLTEN_GANON.jab3 = { name: "Giant's Crash", startup: 0.2, active: 0.1, endlag: 0.42, sweep: true, lunge: 180, lungeFriction: 0.5,
  hitboxes: [...bladeHits(40, -150, 110, -170, 3, { dmg: 10, base: 470, growth: 6.5, angle: 50 }, { from: 0, to: 0.04 }),
             ...bladeHits(50, -60, 165, -20, 5, { dmg: 13, base: 520, growth: 7.2, angle: 55 }, { from: 0.03, to: 0.1 })],
  wind: pose({ lean: -0.35, bob: -4, legA: [0.7, 0.5], legB: [-0.7, 0.2], armA: [3.0, -0.3], armB: [2.7, -0.4], sw: 3.3 }),   // raised all the way overhead
  strike: pose({ lean: 0.55, bob: -16, legA: [1.15, 0.8], legB: [-1.0, 0.1], armA: [1.1, 0], armB: [0.9, -0.3], sw: 1.05 }),   // brought straight down in front
  fire(f) { sfx.slash(1.3); dust(f.x + f.face * 130, f.y, 14, 2); cracks.push({ x: f.x + f.face * 130, y: f.y, life: 2, max: 2, seed: f.x, size: 1 }); shake = Math.max(shake, 10); } };
function buildKnight(src) {
  const K = COLTEN_KNIGHT, out = {};
  for (const [k, m] of Object.entries(src)) {
    if (!m || typeof m !== 'object') { out[k] = m; continue; }
    const e = { ...m, startup: m.startup * K.startup, endlag: m.endlag * K.endlag, active: m.active * K.active, windUp: true };
    if (m.strike2At) e.strike2At = m.strike2At * K.active;
    if (!m.strike2 && !m.flip) e.sweep = true;                 // the swing follows its arc across the whole hit window
    if (m.hitboxes) e.hitboxes = m.hitboxes.map(h => ({ ...h, x: h.x * K.reach, r: (h.r || 26) * 1.05, dmg: Math.round(h.dmg * K.dmg * 10) / 10, base: h.base * K.base,
                                                      ...(h.from !== undefined ? { from: h.from * K.active } : {}), ...(h.to !== undefined ? { to: h.to * K.active } : {}) }));
    out[k] = e;
  }
  return out;
}
const COLTEN_MOVES = buildKnight(COLTEN_GANON);
// UP K: AIR SLASH - he RISES on a big upward cut of the greatsword; whoever the cut catches is carried up with him. At the
// top of the climb, press K AGAIN for the second cut: a big sideways slash (toward whoever he carried up, or the way he's
// facing) that sends them flying - and gives him a little extra lift, so it also buys him air time to get back.
// Don't press it and he just lets them go at the top.
const AIR_SLASH = { lowBoost: 1.3, rise: 1320, riseVx: 160, riseT: 0.32, window: 0.42, lift: 460, slashT: 0.16, endlag: 0.3,
                    catchR: 62, carry: { dmg: 5, base: 0, growth: 0, angle: 88, noStop: true },
                    drop: { dmg: 3, base: 300, growth: 3, angle: 80 },
                    slash: { dmg: 10, base: 560, growth: 7, angle: 38 }, slashR: 78, purple: ['#7a2fb0', '#c08bff', '#ffffff'] };
const AIR_SLASH_POSE = {
  wind: pose({ bob: -14, lean: 0.3, legA: [0.9, 1.5], legB: [-0.5, 0.9], armA: [0.4, -0.6], armB: [0.2, -0.6], sw: 0.6 }),     // crouched, blade low
  rise: pose({ lean: -0.1, legA: [0.3, 0.6], legB: [-0.3, 0.9], armA: [3.05, 0], armB: [2.8, -0.2], sw: 3.14 }),            // carried up on the cut, blade overhead
  cock: pose({ lean: -0.2, legA: [0.8, 1.3], legB: [0.2, 1.0], armA: [-2.4, -0.3], armB: [-2.2, -0.4], sw: -2.6 }),         // at the top: drawn back behind him
  slash: pose({ lean: 0.5, legA: [0.9, 1.2], legB: [-0.2, 0.9], armA: [1.5, 0], armB: [1.35, -0.1], sw: 1.5 }),            // swept straight across
};
const airSlashHit = (f, t, h, dir, x, y) => !isIntangible(t) && applyHit(t, h, dir, powerOf(f), x, y, { fighter: f });
COLTEN_MOVES.upRanged = { name: 'Air Slash', startup: 0.1, active: 99, endlag: 0, landLag: 0.2, noClash: true, hitboxes: [],
  wind: AIR_SLASH_POSE.wind, strike: AIR_SLASH_POSE.rise,
  fire(f, mult, c, a) {
    const A = AIR_SLASH;
    a.st = 'rise'; a.t0 = 0; a.carry = []; a.tried = new Set(); a.lifts = !f.upSpecialUsed;
    if (!f.upSpecialUsed) { f.vy = -A.rise * (f.furyT > 0 ? COLTEN_FURY.rise : 1) * (f.y > STAGE.y - 20 ? A.lowBoost : 1); f.vx = f.face * A.riseVx; }   // (from BELOW the ledge: it climbs higher - it's his only lift now)   // (FURY: it climbs much higher)   // (already used it this jump: just the cut, no lift) f.ground = false; f.y -= 2; a.air = true; f.upSpecialUsed = true;
    burst(f.x, f.y, A.purple, 16, -Math.PI / 2, 0.6, 450); slashLine(f.x + f.face * 40, f.y - 60, -Math.PI / 2 + f.face * 0.5, 180, 0.2); sfx.slash(1.1);
    if (!f.ground) f.upSpecialUsed = true;                          // ONCE per trip in the air (again = just the cut - no lift, no carrying them up)
  },
  step(f, a, dt, inp) {
    if (a.phase !== 'active') return false;
    const A = AIR_SLASH, T = a.t - a.t0;
    if (a.lifts && !f.ground) f.upSpecialUsed = true;
    const hold = (dx, dy) => { for (const t of a.carry) {                         // carried up with him, stuck on the blade
      if (!fighters.includes(t) || t.respawnTimer > 0 || !t.action || t.action.type !== 'hitstun') continue;
      t.x = f.x + f.face * dx; t.y = f.y + dy; t.vx = f.vx; t.vy = f.vy; t.ground = false;
      t.action.locked = true; t.action.dur = Math.max(t.action.dur, t.action.t + 0.2);
    } };
    const letGo = () => { for (const t of a.carry) if (t.action && t.action.type === 'hitstun') t.action.locked = false; };
    if (a.st === 'rise') {                                         // THE RISING CUT
      a.poseOverride = AIR_SLASH_POSE.rise;
      const hx = f.x + f.face * 46, hy = f.y - 90, B = bladeSeg(f);
      ubSweep(f, hx, hy, A.catchR, A.carry.dmg * powerOf(f), f.face, a, 'rise');
      for (const t of fighters) {
        if (t === f || allies(f, t) || a.tried.has(t) || t.respawnTimer > 0 || t.halo > 0 || t.dead || t.poofT > 0) continue;
        if (!circleHitsFighter(hx, hy, A.catchR, t) && !(B && bladeTouch(B, t))) continue;   // (the blade itself catches them too)
        a.tried.add(t);
        if (airSlashHit(f, t, A.carry, f.face, hx, hy) && a.lifts && !t.minion && t.action && t.action.type === 'hitstun') a.carry.push(t);   // (only the lifting one carries)
      }
      hold(46, -24);
      if (realRandom() < dt * 40) burst(f.x, f.y, A.purple, 1, Math.PI / 2, 0.6, 200, { grav: 0 });
      if (realRandom() < dt * 50) ghosts.push({ fig: figureOf(f), life: 0.12, max: 0.12, color: '#7a2fb0' });
      if (T >= A.riseT || f.vy > -60) { a.st = 'top'; a.t0 = a.t; }
    } else if (a.st === 'top') {                                   // THE TOP: K again = the second cut
      a.poseOverride = AIR_SLASH_POSE.cock;
      f.vy = Math.min(f.vy, 160);                                 // (hangs there a moment)
      hold(40, -10);
      const cpuShort = f.controller === 'dummy' && a.lifts && f.y > STAGE.y - 40;          // (the CPU still below the ledge: take the second cut for the extra height)
      if (inp.spcTap || cpuShort) {
        if (cpuShort && !a.carry.length) inp = { ...inp, dir: Math.sign(STAGE.x + STAGE.w / 2 - f.x) || f.face };
        const v = a.carry.find(t => fighters.includes(t) && t.respawnTimer <= 0);
        a.dir = v ? (Math.sign(v.x - f.x) || f.face) : (inp.dir || f.face);
        f.face = a.dir; if (a.lifts) f.vy = -A.lift; f.vx = a.dir * 140;       // ...and a little more air time (only on the lifting one)
        a.st = 'slash'; a.t0 = a.t; f.spcBuf = 0;
        letGo();
        const hx = f.x + a.dir * 70, hy = f.y - 60;
        ubSweep(f, hx, hy, A.slashR, A.slash.dmg * powerOf(f), a.dir, a, 'slash');
        for (const t of fighters) {
          if (t === f || allies(f, t) || t.respawnTimer > 0 || t.halo > 0 || t.dead || t.poofT > 0) continue;
          if (!a.carry.includes(t) && !circleHitsFighter(hx, hy, A.slashR, t)) continue;
          airSlashHit(f, t, A.slash, a.dir, hx, hy);
        }
        slashLine(f.x + a.dir * 60, f.y - 60, a.dir > 0 ? 0 : Math.PI, 240, 0.22); slashLine(f.x + a.dir * 50, f.y - 50, a.dir > 0 ? 0.15 : Math.PI - 0.15, 200, 0.18);
        burst(hx, hy, A.purple, 22, a.dir > 0 ? 0 : Math.PI, 0.6, 700, { grav: 0 }); shake = Math.max(shake, 8); sfx.slash(1.3);
      } else if (T >= A.window) {                                  // no second cut: lets them go
        for (const t of a.carry) if (fighters.includes(t) && t.respawnTimer <= 0 && t.action && t.action.type === 'hitstun') { t.action.locked = false; knock(t, A.drop, f.face, powerOf(f), t.x, t.y - 50); }
        a.carry = []; f.action = null;
      }
    } else if (a.st === 'slash') {                                 // THE SIDE CUT, then a beat to recover
      a.poseOverride = AIR_SLASH_POSE.slash;
      if (T >= A.slashT + A.endlag) f.action = null;
    }
    return true;
  } };
// SIDE K: GATE THROW - whatever weapon he's holding goes spinning across the stage (it hovers, K calls it back, or it drops
// and he walks over and picks it up). A STOLEN weapon: his own Dragonslayer falls back into his hand out of the Gate.
COLTEN_MOVES.neutralRanged = { name: 'Gate Throw', startup: 0.16, active: 0.06, endlag: 0.36, landLag: 0.16, throwScythe: true,   // (NEUTRAL K now)
  wind: COLTEN_GANON.sideGround.wind, strike: COLTEN_GANON.sideGround.strike,
  fire(f) { throwScythe(f); } };
// COLTEN'S CHAINSWORD SOUNDS: the swipe (the first hit of his J string - and, for now, every other chainsword swing) and the
// follow-through (the second hit: the Chainsaw Rise)
const COLTEN_SFX = { swipe: 'sounds/battle/colten-chainsword-swipe.mp3', swipe2: 'sounds/battle/colten-chainsword-swipe2.mp3', swipe3: 'sounds/battle/colten-chainsword-swipe3.mp3',
                     swipe4: 'sounds/battle/colten-chainsword-swipe4.mp3', follow: 'sounds/battle/colten-chainsword-follow.mp3', kick: 'sounds/battle/colten-boot-kick.mp3',
                     bolt: 'sounds/battle/colten-bolter.mp3', sniper: 'sounds/battle/colten-sniper.mp3', artillery: 'sounds/battle/colten-artillery.mp3', fist: 'sounds/battle/colten-power-fist.mp3', vol: 1.0 };   // (kick: the BOOT landing; bolt: a BOLTER shot; sniper: the .50 cal; artillery: a gunship shell fired)
const COLTEN_SWIPES = ['swipe', 'swipe2', 'swipe3', 'swipe4'];   // ('vary': any chainsword swing without its own sound - one of these at random)
let coltenSfxEls = null;
function coltenSwordSfx(kind, vol = 1, rate = 1) {
  if (!soundOn) return;
  if (kind === 'vary') kind = COLTEN_SWIPES[(realRandom() * COLTEN_SWIPES.length) | 0];   // (NEVER the fight's shared numbers: this only runs with the sound on - and it's off in rollback's replays)
  if (!coltenSfxEls) { coltenSfxEls = {}; for (const k of [...COLTEN_SWIPES, 'follow', 'kick', 'bolt', 'sniper', 'artillery', 'fist']) { try { const el = new Audio(COLTEN_SFX[k]); el.preload = 'auto'; coltenSfxEls[k] = el; } catch (e) {} } }
  const el = coltenSfxEls[kind]; if (!el) return;
  try { const c = el.cloneNode(); c.volume = clamp(COLTEN_SFX.vol * vol * settings.master * settings.sfx, 0, 1); c.playbackRate = rate; c.play().catch(() => {}); } catch (e) {}
}
// NEUTRAL J: CHAIN SLICE > CHAINSAW RISE > BOOT
//   1: a fast flat slice with the chainsword
//   2: the CHAINSAW RISE - the blade goes in low and grinds UP through them like a saw through a tree: it BITES, it
//      fights back (the blade slows while it's cutting), a stream of little hits and sparks holding them in place
//   3: a GIANT front kick - the armoured boot, straight into their chest
const CHAINSAW = { ticks: 8, every: 0.06, grind: { dmg: 1.1, base: 20, growth: 0, angle: 85, noStop: true }, last: { dmg: 2, base: 160, growth: 0.5, angle: 78 } };
COLTEN_MOVES.jab = { ...COLTEN_MOVES.jab, name: 'Chain Slice', startup: 0.08, endlag: 0.16, combo: 'jabB' };
// ...a SECOND slice - the blade brought back across the other way, high to low - before it goes in for the chainsaw rise
COLTEN_MOVES.jabB = { ...COLTEN_MOVES.jab, name: 'Return Slice', startup: 0.07, endlag: 0.15, combo: 'jab2', lunge: 140, lungeFriction: 0.6,
  wind: pose({ lean: 0.2, bob: -8, legA: [0.85, 0.6], legB: [-0.75, 0.15], armA: [2.3, 0.1], armB: [0.4, -1.2], sw: 2.4 }),     // (raised up where the first one finished)
  strike: pose({ lean: 0.4, bob: -12, legA: [0.95, 0.75], legB: [-0.8, 0.15], armA: [0.8, -0.4], armB: [0.4, -1.2], sw: 0.5 }) };   // ...and dragged down across the front
COLTEN_MOVES.jab2 = { name: 'Chainsaw Rise', startup: 0.08, active: CHAINSAW.ticks * CHAINSAW.every + 0.04, endlag: 0.18, combo: 'jab3', lunge: 220, lungeFriction: 0.6,
  wind: pose({ lean: 0.35, bob: -14, legA: [0.85, 0.7], legB: [-0.75, 0.3], armA: [0.75, -0.2], armB: [0.55, -0.4], sw: 0.95 }),    // blade in LOW, point forward
  strike: pose({ lean: -0.1, bob: -6, legA: [0.7, 0.5], legB: [-0.65, 0.2], armA: [2.5, -0.1], armB: [2.2, -0.3], sw: 2.75 }),     // ...and out the top
  step(f, a, dt) {
    if (a.phase !== 'active') return false;
    const C = CHAINSAW, sc = (f.look && f.look.scale) || 1, caught = a.hit.size > 0;
    a.k = Math.min(1, (a.k || 0) + dt * (caught ? 1.2 : 3.2));        // (the blade RISES - slowly while it's biting into someone)
    const jit = caught ? Math.sin(time * 90) * 0.04 : 0;
    a.poseOverride = lerpPose(COLTEN_MOVES.jab2.wind, COLTEN_MOVES.jab2.strike, a.k);
    a.poseOverride.lean += jit; a.poseOverride.sw += jit * 2;
    const n = Math.floor(a.t / C.every);
    if (n < C.ticks && a.lastTick !== n) {
      a.lastTick = n;
      const last = n === C.ticks - 1, hy = f.y - (30 + 60 * a.k) * sc;
      fxHit(f, a, f.x + f.face * 52 * sc, hy, 34 * sc, last ? C.last : C.grind, f.face, 'g' + n);
      for (const t of (a.hitG && a.hitG['g' + n]) || []) {
        if ((n % 2 === 0 || last) && !t.shielding) addBleed(t, C_BLEED_MAX);   // (the teeth tear - bleed)
        if (!last && t.action && t.action.type === 'hitstun') {        // held in the teeth of it
          t.action.dur = Math.max(t.action.dur, t.action.t + C.every + 0.08); t.action.locked = true;
          t.vx = (f.x + f.face * 50 * sc - t.x) * 10; t.vy = t.ground ? 0 : -30;
        }
        burst(t.x - f.face * 6, hy, ['#ffd23f', '#ffffff', '#ff8a1a'], 6, f.face > 0 ? Math.PI * 0.8 : Math.PI * 0.2, 0.7, 380, { grav: 600 });   // SPARKS
        if (gore) burst(t.x, hy, BLOOD, 3, Math.PI / 2, 1, 260, { stain: true });
        shake = Math.max(shake, 3); sfx.hit(0.25);
      }
    }
    if (Math.random() < dt * 40) burst(f.x + f.face * 50 * sc, f.y - (30 + 60 * a.k) * sc, ['#ffd23f', '#ffffff'], 1, f.face > 0 ? 0 : Math.PI, 1.2, 220, { grav: 500 });   // (the chain throwing sparks)
    return false;
  } };
// THE BOOT: an ASTARTES front kick - he chambers the knee high, plants, and drives the boot into their chest. It doesn't
// launch them up: it SHOVES them a long way back along the ground (about the same every time, whatever their damage) - just
// far enough that he can switch to the bolter and chip at them.
const COLTEN_BOOT = { hit: { dmg: 8, base: 640, growth: 1.6, angle: 12 }, hitstop: 0.13, shake: 16, push: 1500, lift: 330 };   // (push / lift: the shove - a long, LOW flight back)
COLTEN_MOVES.jab3 = { name: 'Boot', startup: 0.15, active: 0.08, endlag: 0.3, lunge: 360, lungeFriction: 0.45,
  hitboxes: [{ x: 50, y: -48, r: 28, ...COLTEN_BOOT.hit }, { x: 26, y: -46, r: 22, ...COLTEN_BOOT.hit }],
  wind: pose({ lean: -0.22, bob: -8, legA: [1.6, 2.4], legB: [-0.35, 0.35], armA: [0.5, -0.9], armB: [0.25, -1.1] }),       // knee chambered up HIGH, leaning back into it
  strike: pose({ lean: -0.45, bob: -6, legA: [1.62, 0.0], legB: [-0.38, 0.3], armA: [-0.5, -0.6], armB: [-0.8, -0.5] }),     // the boot driven straight out, all his weight behind it
  fire(f) { sfx.whoosh(true); dust(f.x - f.face * 8, f.y, 6, 1.3); },                                                         // (he plants his back foot)
  onHit(f, t) {
    const C = COLTEN_BOOT, sc = (f.look && f.look.scale) || 1, bx = f.x + f.face * 52 * sc, by = f.y - 48 * sc;
    hitstop = Math.max(hitstop, C.hitstop); shake = Math.max(shake, C.shake); camPunch = Math.max(camPunch, 0.8);
    impactFrame = Math.max(impactFrame, 0.05); impactAt = { x: bx, y: by, ang: 0, all: false, focus: true };
    for (let k = 0; k < 2; k++) auraWaves.push({ x: bx, y: by, t: -k * 0.05, dur: 0.3, max: 60 + k * 30, color: '#ffffff' });   // (the shockwave off the boot)
    burst(bx, by, ['#ffffff', '#cfd8e6', '#9aa4ae'], 18, f.face > 0 ? 0 : Math.PI, 0.6, 700, { grav: 0 });
    dust(f.x - f.face * 6, f.y, 10, 1.8); dust(t.x, t.y, 10, 2);
    coltenSwordSfx('kick');
    if (t.action && t.action.type === 'hitstun') { t.vx = f.face * C.push * (1 + t.damage / 600); t.vy = -C.lift; t.ground = false; t.y -= 2; }   // (SHOVED: a long, low flight back - just a bit further at high damage)
  } };
// SIDE J: JUMP PACK CHARGE - hold to CHARGE (crouched, chainsword cocked back, the jump pack spooling up and spitting
// flame), let go and the pack FIRES: he rockets straight ahead and cuts through the first one he meets. The longer the
// charge, the further he goes. It runs straight off the edge - and in the AIR it's his sideways RECOVERY (once per jump).
const COLTEN_JET = { tap: 200, full: 560, lift: -40 };
function coltenJetFlame(f, n, spd) {                                 // (flames straight out of the back of the pack)
  const sc = (f.look && f.look.scale) || 1;
  for (let i = 0; i < n; i++) fkEmit(f.x - f.face * 18 * sc, f.y - 42 * sc + (Math.random() - 0.5) * 8, -f.face * (spd + Math.random() * 160), (Math.random() - 0.5) * 60, (5 + Math.random() * 3) * sc, 0.12 + Math.random() * 0.06);
}
COLTEN_MOVES.sideGround = { name: 'Jump Pack Charge', startup: 0.08, active: 0.2, endlag: 0.24, landLag: 0.14, charge: true, noClash: true, noPush: true,
  hitboxes: [{ x: 50, y: -58, r: 40, dmg: 11, base: 430, growth: 6, angle: 34, group: 0 },
             { x: 96, y: -58, r: 34, dmg: 11, base: 430, growth: 6, angle: 34, group: 0 },
             { x: 6,  y: -58, r: 34, dmg: 11, base: 430, growth: 6, angle: 34, group: 0 }],   // (one hit; covers him the whole way)
  wind: pose({ lean: 0.3, bob: -18, legA: [1.2, 1.4], legB: [-0.6, 0.6], armA: [-1.9, -0.2], armB: [0.4, -0.6], sw: -1.9 }),     // crouched, the blade cocked back behind him
  strike: pose({ lean: 0.6, bob: -14, legA: [1.1, 0.6], legB: [-1.0, 0.1], armA: [1.8, 0.1], armB: [0.5, -0.7], sw: 1.9 }),      // ...and ripped through in front
  fire(f, mult, cf, a) {
    const c = clamp(cf || 0, 0, 1);
    a.dashV = (COLTEN_JET.tap + COLTEN_JET.full * c) / this.active;
    if (!f.ground) f.jetAirUsed = true;
    coltenJetFlame(f, 18 + Math.round(18 * c), 420);
    burst(f.x - f.face * 26, f.y - 44, ['#ffd23f', '#ff8a1a', '#ffffff'], 10 + Math.round(10 * c), f.face > 0 ? Math.PI : 0, 0.5, 460, { grav: 0 });
    if (c > 0.6) { ring(f.x - f.face * 20, f.y - 44); shake = Math.max(shake, 7); }
    if (f.ground) dust(f.x - f.face * 16, f.y, 8, 1.4);
    sfx.whoosh(true);
  },
  onHit(f, t, a) { if (a && !a.struck) { a.struck = true; f.vx = f.face * 140; shake = Math.max(shake, 9); hitstop = Math.max(hitstop, 0.06);
    burst(t.x, t.y - 50, ['#ffd23f', '#ffffff', '#ff8a1a'], 14, f.face > 0 ? 0 : Math.PI, 0.9, 480, { grav: 500 }); sfx.slam(); } },
  step(f, a, dt) {
    if (a.phase === 'startup' || a.phase === 'charge') {            // spooling up: the pack sputters, more and more
      const c = a.phase === 'charge' ? clamp(a.charge / MAX_CHARGE, 0, 1) : 0;
      if (Math.random() < dt * (20 + 70 * c)) coltenJetFlame(f, 1, 80 + 200 * c);
      if (c >= 1 && !a.jetFull) { a.jetFull = true; ring(f.x - f.face * 18, f.y - 44); sfx.parry(); }
    } else if (a.phase === 'active' && !a.struck) {                  // THE BURN: dead straight, off the edge if that's where he's pointed
      f.vx = f.face * (a.dashV || 900);
      if (!f.ground) f.vy = COLTEN_JET.lift;                         // (in the air: holds his height - a touch of lift)
      coltenJetFlame(f, 3, 380);
      a.ghostT = (a.ghostT || 0) - dt;
      if (a.ghostT <= 0) { a.ghostT = 0.025; ghosts.push({ fig: figureOf(f), life: 0.18, max: 0.18, color: '#ff8a1a' }); }
      if (f.ground && Math.random() < dt * 40) dust(f.x - f.face * 10, f.y, 2, 1);
    } else if (a.phase === 'end' && !a.braked) { a.braked = true; f.vx *= f.ground ? 0.15 : 0.35; }
    return false;
  } };
// AIR SIDE J = the same burn (his sideways recovery) - once per jump; a second one in the air is the old overhead chop
COLTEN_MOVES.fairAlt = COLTEN_MOVES.fair;
COLTEN_MOVES.fair = { ...COLTEN_MOVES.sideGround, name: 'Jump Pack Charge (Air)', landLag: 0.16, oncePerAir: true,
  floatWhile: (f, a) => a.phase === 'startup' || a.phase === 'charge' || (a.phase === 'active' && !a.struck) };
// DOWN J: IRON COUNTER - he plants the STORM SHIELD. Anything that hits it in the window is stopped dead - and if whoever
// threw it is close enough, he drops the shield-arm and GRABS them (straight into his grab: pick a throw). Too far away (or
// a shot): it's just blocked, and he's free again at once. Whiff it and he's stuck behind the shield for a moment.
const C_COUNTER = { from: 0.03, win: 0.38, whiffLag: 0.36, grabX: 140, grabY: 110 };
const C_GUARD = { ...pose({ lean: 0.15, bob: -16, legA: [0.9, 0.9], legB: [-0.7, 0.4], armA: [-0.7, -0.5], armB: [1.3, -1.4], sw: -1.35 }), freeB: true, raw: true };
COLTEN_MOVES.downGround = { name: 'Iron Counter', startup: 0, active: C_COUNTER.win, endlag: C_COUNTER.whiffLag, landLag: 0.1, cCounter: true, noClash: true,
  wind: C_GUARD, strike: C_GUARD,
  step(f, a, dt) {
    if (a.fx === undefined) { a.fx = 'stance'; a.phase = 'active'; a.t = 0; sfx.block(); }
    if (f.ground) f.vx = approach(f.vx, 0, FRICTION * dt); else f.vy = Math.min(f.vy, 120);
    a.poseOverride = C_GUARD;
    if (a.fx === 'stance') { if (a.t >= C_COUNTER.win) { a.fx = 'whiff'; a.phase = 'end'; a.t = 0; } return true; }
    if (a.t >= C_COUNTER.whiffLag) f.action = null;
    return true;
  } };
function coltenCounter(t, src, hx) {                                 // (checked in applyHit, like the Old Man's weave)
  const a = t.action;
  if (!a || a.type !== 'attack' || !a.move || !a.move.cCounter || a.fx !== 'stance' || a.t < C_COUNTER.from) return false;
  const by = src.fighter || src.by || (src.shot && src.shot.owner);
  const sc = (t.look && t.look.scale) || 1, px = t.x + t.face * 26 * sc, py = t.y - 50 * sc;
  burst(px, py, ['#ffffff', '#d8a838', '#a8ecff'], 18, t.face > 0 ? 0 : Math.PI, 0.9, 460, { grav: 200 }); ring(px, py); sfx.parry();
  hitstop = Math.max(hitstop, 0.1); shake = Math.max(shake, 8); t.invuln = Math.max(t.invuln || 0, 0.15);
  const close = by && by !== t && fighters.includes(by) && by.respawnTimer <= 0 && !src.shot && !by.minion &&
                Math.abs(by.x - t.x) < C_COUNTER.grabX * sc && Math.abs(by.y - t.y) < C_COUNTER.grabY &&
                !isIntangible(by) && !(by.action && ['grabbed', 'holding', 'thrown', 'ultSeq', 'ultVictim'].includes(by.action.type));
  if (close) {                                                       // ...COUNTERED - and caught
    t.face = Math.sign(by.x - t.x) || t.face; by.face = -t.face;
    by.shielding = false; by.vx = by.vy = 0;
    by.action = { type: 'grabbed', t: 0, holder: t, escape: 1.0 + by.damage * 0.015 };
    t.action = { type: 'holding', t: 0, victim: by, pummelCD: 0 };
    sfx.grab(); ghosts.push({ fig: figureOf(t), life: 0.3, max: 0.3, color: '#d8a838' });
  } else t.action = null;                                            // (just blocked - he's free straight away)
  return true;
}
// UP AIR: SKY SPLITTER - the chainsword swept from in front of him up to straight OVERHEAD (it used to carry on round behind)
COLTEN_MOVES.uair = { ...COLTEN_MOVES.uair,
  hitboxes: [...COLTEN_MOVES.uair.hitboxes.filter(h => h.x > 0).map(h => ({ ...h, angle: 82 })),
             ...COLTEN_MOVES.uair.hitboxes.filter(h => h.x <= 0).map(h => ({ ...h, x: Math.abs(h.x) * 0.25, y: h.y - 15, angle: 88 }))],   // (the 2nd half: right over his head)
  wind: pose({ lean: 0.2, legA: [0.9, 1.7], legB: [0.4, 1.4], armA: [1.5, 0], armB: [0.5, -1.3], sw: 1.5 }),      // blade out in front
  strike: pose({ lean: -0.15, legA: [0.6, 1.2], legB: [0.1, 0.9], armA: [3.0, 0], armB: [0.5, -1.3], sw: 3.15 }) };  // ...swept up to straight overhead
// UP J: HEAVEN CLEAVER - the chainsword driven up from in front of him to straight OVERHEAD (it used to carry on round behind)
COLTEN_MOVES.upGround = { ...COLTEN_MOVES.upGround, active: 0.12,
  hitboxes: COLTEN_MOVES.upGround.hitboxes.filter(h => h.x > -20).map(h => ({ ...h, angle: h.x > 45 ? 78 : 88 })),
  wind: pose({ lean: 0.3, bob: -14, legA: [0.85, 0.8], legB: [-0.7, 0.3], armA: [0.9, -0.3], armB: [0.5, -1.2], sw: 0.7 }),    // blade low in front
  strike: pose({ lean: -0.2, bob: -4, legA: [0.65, 0.45], legB: [-0.6, 0.3], armA: [2.95, 0.05], armB: [0.6, -1.3], sw: 3.1 }) };   // ...straight UP
// NEUTRAL K: the BOLTER - a bolt for every press (fire as fast as you can mash), EIGHT in the magazine. Empty the magazine
// and he stops dead to RELOAD (not long - but you can't do anything while he does).
const BOLTER = { mag: 8, reload: 1.3, speed: 1700 };
COLTEN_MOVES.neutralRanged = { name: 'Bolter', startup: 0.05, active: 0.04, endlag: 0.15, landLag: 0.06, bolter: true,
  wind: { ...pose({ lean: -0.12, bob: -12, legA: [0.85, 0.35], legB: [-0.75, 0.15], armA: [-0.7, -0.5], armB: [1.66, 0], sw: -1.35 }), freeB: true, raw: true },     // braced, the bolter arm out straight, chainsword trailing low behind
  strike: { ...pose({ lean: -0.2, bob: -12, legA: [0.85, 0.35], legB: [-0.75, 0.15], armA: [-0.7, -0.5], armB: [1.72, 0.02], sw: -1.35 }), freeB: true, raw: true },   // (the recoil kicks the muzzle up - a little)
  fire(f, mult, c, a) {
    if (f.bolts === undefined) f.bolts = BOLTER.mag;
    spawnShot(f, { x: 70, y: -88, vx: BOLTER.speed, vy: 0, r: 6, dmg: 2.7, base: 150, growth: 1.6, angle: 30, life: 6, kind: 'bolt' }, mult);   // (a bolt flies on till it hits something or leaves the stage)
    const b = projectiles[projectiles.length - 1]; b.color = '#ffd23f'; b.cBolt = true; b.trailLen = 8;
    burst(f.x + f.face * 76, f.y - 88, ['#ffffff', '#ffd23f', '#ff8a1a'], 6, f.face > 0 ? 0 : Math.PI, 0.5, 400, { grav: 0 });
    shake = Math.max(shake, 3); coltenSwordSfx('bolt'); f.muzzleT = 0.07;
    f.bolts--; if (f.bolts <= 0 && a) a.reloadNext = true;
  },
  step(f, a) {
    if (f.bolts === undefined) f.bolts = BOLTER.mag;
    if (a.phase === 'startup' && f.bolts <= 0) { f.action = { type: 'cReload', t: 0 }; return true; }
    if (a.reloadNext && a.phase === 'end' && a.t >= 0.04) { f.action = { type: 'cReload', t: 0 }; painTexts.push({ x: f.x, y: f.y - 130, t: 0.5, max: 0.5, text: 'RELOADING', big: false }); return true; }
    return false;
  } };
// TRANSFORMED: the BOLTER goes away and he pulls out a huge .50 CAL SNIPER RIFLE (neutral K). FOUR rounds, then a long reload.
// Each round flies straight across the stage, STOPS in the first person it hits, and hits like a truck.
// SNIPER MODE: transformed, NEUTRAL K is the .50 cal (instead of his gun) - everything else is his normal kit, melee and
// grabs included (he just can't hold up a shield). EVERY loadout gets it - the ones with no gun (POWER SWORD / FIST) too. The rifle goes away while he's fighting up close (see rifleOut).
const sniperMode = f => !!(f && f.char === 'COLTEN' && f.transformed && !f.minion && !f.noScythe);
const RIFLE_AWAY = ['grab', 'holding', 'throw', 'clash'];
const coltenMelee = f => !!(f.action && (RIFLE_AWAY.includes(f.action.type) || (f.action.type === 'attack' && f.action.move !== COLTEN_MOVES.sniper)));
// is the rifle in his hands? (put away while he fights up close, and for a moment after)
const rifleOut = f => sniperMode(f) && !coltenMelee(f) && !(f.meleeAt !== undefined && time >= f.meleeAt && time - f.meleeAt < 0.5);
const SNIPER50 = { rounds: 4, reload: 1.45, speed: 2600, shieldDmg: 55, hit: { dmg: 13, base: 640, growth: 7.6, angle: 20 }, recoil: 280 };   // (shieldDmg: two rounds break a full shield)
const cTracers = [];
COLTEN_MOVES.sniper = { name: '.50 Cal', startup: 0.24, active: 0.04, endlag: 0.36, landLag: 0.1, bolter: true,
  wind: { ...pose({ lean: -0.08, bob: -12, legA: [0.85, 0.35], legB: [-0.75, 0.15], armA: [-0.7, -0.5], armB: [1.6, 0], sw: -1.35 }), freeB: true, raw: true },
  strike: { ...pose({ lean: -0.28, bob: -12, legA: [0.85, 0.35], legB: [-0.8, 0.1], armA: [-0.7, -0.5], armB: [1.7, 0.02], sw: -1.35 }), freeB: true, raw: true },
  fire(f, mult, c, a) {
    if (f.sRounds === undefined) f.sRounds = SNIPER50.rounds;
    const sc = (f.look && f.look.scale) || 1, F = f.face;
    // a real round: VERY fast, but it travels - line it up, and they can still react (block it, parry it, dodge it)
    spawnShot(f, { x: 110 * sc, y: -80 * sc, vx: SNIPER50.speed, vy: 0, r: 8, ...SNIPER50.hit, life: 1.4, kind: 'bolt', pierce: false }, mult);   // (stops in the FIRST person it hits)
    const b = projectiles[projectiles.length - 1]; b.color = '#fff3a8'; b.cBolt = true; b.trailLen = 14; b.shieldDmg = SNIPER50.shieldDmg; b.cFifty = true; b.shotId = a && a.shotId;
    b.breech = 126 * sc;                                            // (its first step also checks the length of the BARREL, back to just behind his chest)
    const x0 = f.x + F * 110 * sc, y = f.y - 80 * sc;
    burst(x0, y, ['#ffffff', '#ffd23f', '#ff8a1a'], 14, F > 0 ? 0 : Math.PI, 0.45, 520, { grav: 0 }); ring(x0, y);
    f.vx = -F * SNIPER50.recoil; shake = Math.max(shake, 12); hitstop = Math.max(hitstop, 0.05); f.muzzleT = 0.09;
    coltenSwordSfx('sniper');
    f.sRounds--; if (f.sRounds <= 0 && a) a.reloadNext = true;
  },
  step(f, a) {
    if (f.sRounds === undefined) f.sRounds = SNIPER50.rounds;
    if (a.shotId === undefined) a.shotId = (f.sniperN = (f.sniperN || 0) + 1) * 16 + (f.slot || 0) + 1;
    if (a.phase === 'startup' && f.sRounds <= 0) { f.action = { type: 'cReload', t: 0, sniper: true }; return true; }
    if (a.reloadNext && a.phase === 'end' && a.t >= 0.1) { f.action = { type: 'cReload', t: 0, sniper: true }; return true; }
    return false;
  } };
// COLTEN'S LOADOUT: picked on the character select screen - a GUN slot and a MELEE slot, each cycled through its options.
// (Online, everyone's on the default kit for now - it isn't sent over the network yet.)
const COLTEN_LOADOUT = {
  gun:   [{ id: 'bolter', name: 'BOLTER' }, { id: 'flamer', name: 'HAND FLAMER' }, { id: 'plasma', name: 'PLASMA PISTOL' }],
  melee: [{ id: 'chainsword', name: 'CHAINSWORD' }, { id: 'axe', name: 'POWER AXE' }, { id: 'psword', name: 'POWER SWORD', both: true }, { id: 'fist', name: 'POWER FIST', both: true }],
};
// a player's (or an online seat's) COLTEN kit, checked: anything missing or unknown = the default
const roomKit = q => { const pick = slot => (COLTEN_LOADOUT[slot].find(o => o.id === (q && q[slot])) || COLTEN_LOADOUT[slot][0]).id; return { melee: pick('melee'), gun: pick('gun') }; };
const coltenBoth = id => COLTEN_LOADOUT.melee.some(o => o.id === id && o.both);   // (takes the GUN slot too: the POWER SWORD, the POWER FIST)
// THE POWER SWORD (melee slot - and it takes the GUN slot too: it's a TWO-HANDED sword, no gun). His OLD sword fighting
// comes back with it - the two-handed Warlord set (Warlord Slash, Rising Backhand, Giant Slam, Heaven Cleaver, Cyclone
// Reaper, Warlock Blade...) - but SLOWER than any of his other weapons by a good margin, with far more REACH and far more
// DAMAGE. (His specials - Air Slash, Cross Slash, Morale - stay; neutral K is the Warlock Blade, since there's no gun.)
const PSWORD = { startup: 1.35, active: 1.5, endlag: 1.2, dmg: 1.2, base: 0.95, growth: 0.95, reach: 1.1, r: 1.05, len: 148 };   // (x1.8-2.0 startup got it punished out of everything - 33%: quicker now, still the slowest kit)
const PS_BEAM = { speed: 1700, reach: 0.65, r: 40, dmg: 12, base: 340, growth: 4.4, angle: 35 };   // (the SWORD BEAM: flies 65% of the stage's width)
const PS_SLAM = { chargeT: 1.6, minHold: 0.12, swing: 0.14, endlag: [0.3, 0.5], dmg: [9, 24], base: [320, 640], growth: [4, 7.2], angle: 40, r: [70, 110] };   // (the SOVEREIGN SLAM: [no charge, full charge])
const PS_DAIR = { fall: 1250, bounce: 820, rehit: 0.18, max: 3 };   // (max: bounces per use - then the stab ends)                                          // (the DOWNWARD THRUST)
const coltenPS = f => !!(f && f.char === 'COLTEN' && f.colMelee === 'psword' && !f.minion);
let COLTEN_PS_MOVES = null;
function coltenPSMoves() {
  if (COLTEN_PS_MOVES) return COLTEN_PS_MOVES;
  const K = PSWORD, out = { ...COLTEN_MOVES };
  const conv = m => {
    const e = { ...m, startup: m.startup * K.startup, endlag: m.endlag * K.endlag, active: m.active * K.active, windUp: true };
    if (m.strike2At) e.strike2At = m.strike2At * K.active;
    if (!m.strike2 && !m.flip && !m.mirrorSpin) e.sweep = true;
    if (m.lunge) e.lunge = m.lunge * 1.1;
    if (m.hitboxes) e.hitboxes = m.hitboxes.map(h => ({ ...h, x: h.x * K.reach, y: h.y * (1 + (K.reach - 1) * 0.5), r: (h.r || 26) * K.r, dmg: Math.round(h.dmg * K.dmg * 10) / 10, base: h.base * K.base, growth: (h.growth || 0) * K.growth,
                                                     ...(h.from !== undefined ? { from: h.from * K.active } : {}), ...(h.to !== undefined ? { to: h.to * K.active } : {}) }));
    return e;
  };
  for (const key of ['counter', 'jab', 'jab2', 'sideGround', 'upGround', 'downGround', 'dashAttack', 'nair', 'fair', 'bair', 'uair', 'dair', 'neutralRanged']) if (COLTEN_GANON[key]) out[key] = conv(COLTEN_GANON[key]);
  // NEUTRAL J: raised up over his head and brought STRAIGHT DOWN > a SPIN with the blade out > an UPSLASH that pops them up
  // into the air - right where his up K (Air Slash) catches them
  out.jab = { name: 'Overhead Strike', startup: 0.15, active: 0.09, endlag: 0.2, combo: 'jabB', lunge: 120, lungeFriction: 0.6, sweep: true,
    hitboxes: bladeHits(30, -150, 150, -20, 5, { dmg: 6, base: 120, growth: 0.3, angle: 60, r: 26 }),
    wind: pose({ lean: -0.25, bob: -6, legA: [0.75, 0.55], legB: [-0.65, 0.2], armA: [3.0, -0.25], armB: [2.8, -0.35], sw: 3.15 }),     // raised right up over his head
    strike: pose({ lean: 0.45, bob: -16, legA: [1.05, 0.8], legB: [-0.9, 0.15], armA: [1.05, -0.1], armB: [0.9, -0.3], sw: 0.95 }),  // ...and brought straight down in front
    fire() { sfx.slash(1.1); } };
  out.jabB = { name: 'Power Whirl', startup: 0.1, active: 0.3, endlag: 0.18, combo: 'jab2', lunge: 150, lungeFriction: 0.55, radial: true, axeSpin: true,
    hitboxes: [{ x: 0, y: -60, r: 92, dmg: 3.5, base: 90, growth: 0, angle: 55, from: 0, to: 0.15, group: 0 },
               { x: 0, y: -60, r: 92, dmg: 3.5, base: 110, growth: 0.2, angle: 60, from: 0.15, to: 0.3, group: 1 }],   // (two turns - holds them close for the upslash)
    wind: pose({ lean: 0.1, bob: -10, legA: [0.8, 0.6], legB: [-0.7, 0.3], armA: [-1.3, -0.4], armB: [-1.0, -0.6], sw: -1.5 }),
    strike: pose({ lean: 0.05, bob: -12, legA: [0.8, 0.7], legB: [-0.8, 0.5], armA: [1.4, -0.35], armB: [1.2, -0.6], sw: 1.5 }),
    fire(f) { dust(f.x - 26, f.y, 6, 1.4); dust(f.x + 26, f.y, 6, 1.4); sfx.whoosh(true); },
    step(f, a, dt) { if (a.phase === 'active') axeSpinStep(f, a, dt, 2); return false; } };
  out.jab2 = { name: 'Rising Power Cut', startup: 0.12, active: 0.12, endlag: 0.2, lunge: 100, lungeFriction: 0.6, sweep: true,
    hitboxes: bladeHits(60, -10, 110, -170, 5, { dmg: 7, base: 720, growth: 1.0, angle: 89, r: 28 }),   // straight UP - about the same height every time, for the Air Slash
    wind: pose({ lean: 0.4, bob: -16, legA: [1.0, 0.8], legB: [-0.85, 0.2], armA: [0.6, -0.3], armB: [0.45, -0.5], sw: 0.4 }),       // blade low in front
    strike: pose({ lean: -0.2, bob: -6, legA: [0.7, 0.5], legB: [-0.6, 0.2], armA: [2.8, -0.15], armB: [2.6, -0.3], sw: 3.0 }),     // ...ripped up overhead
    fire() { sfx.slash(1.25); } };
  out.runAttack = { ...out.dashAttack, name: 'Power Thrust',
    step(f, a) { if (f.ground && ((f.x < STAGE.x + 30 && f.vx < 0) || (f.x > STAGE.x + STAGE.w - 30 && f.vx > 0))) f.vx = 0; return false; } };   // (stops at the ledge - it used to run him off it)
  out.neutralRanged = { ...out.neutralRanged, name: 'Warlock Blade' };
  // SIDE J: WARLOCK LUNGE - the old Warlock Blade (chargeable) as a LONG-RANGE lunging cut across the stage
  out.sideGround = { ...out.neutralRanged, name: 'Warlock Lunge', lunge: 0, active: 0.3, travel: 1350, travelCharge: 650, ledgeStop: true, rushTrail: true,   // (it DASHES across the stage, cutting all the way - further charged)
    hitboxes: out.neutralRanged.hitboxes.map(h => ({ ...h, from: undefined, to: undefined })) };
  // SIDE K: SWORD BEAM - a slash that throws a blue crescent of energy out across the stage (PS_BEAM.reach of its width)
  out.sideRanged = { name: 'Sword Beam', startup: 0.22, active: 0.06, endlag: 0.4, landLag: 0.16, sweep: true,
    wind: pose({ lean: -0.2, bob: -8, legA: [0.8, 0.6], legB: [-0.7, 0.2], armA: [2.7, -0.2], armB: [2.5, -0.35], sw: 2.9 }),
    strike: pose({ lean: 0.45, bob: -14, legA: [1.05, 0.8], legB: [-0.9, 0.15], armA: [1.2, -0.1], armB: [1.0, -0.3], sw: 1.2 }),
    fire(f, mult) {
      const B = PS_BEAM, sc = (f.look && f.look.scale) || 1;
      spawnShot(f, { x: 70 * sc, y: -66 * sc, vx: B.speed, vy: 0, r: B.r, dmg: B.dmg, base: B.base, growth: B.growth, angle: B.angle, life: STAGE.w * B.reach / B.speed, kind: 'wave', pierce: true }, mult);
      const b = projectiles[projectiles.length - 1]; b.color = '#5fc4ff'; b.psBeam = true; b.trailLen = 1;   // (its own trail - see drawPsBeam)
      burst(f.x + f.face * 80 * sc, f.y - 66 * sc, ['#ffffff', '#5fc4ff', '#1d5fd6'], 14, f.face > 0 ? 0 : Math.PI, 0.5, 500, { grav: 0 });
      sfx.slash(1.2); sfx.whoosh(true);
    } };
  // DOWN J: TWIN CUT - a slash in FRONT of him, then straight round BEHIND him
  out.downGround = { name: 'Twin Cut', startup: 0.16, active: 0.3, endlag: 0.3, noPush: true,
    hitboxes: [...bladeHits(40, -30, 150, -20, 4, { dmg: 10, base: 360, growth: 5, angle: 35, r: 28 }, { from: 0, to: 0.12, group: 0 }),
               ...bladeHits(-40, -30, -150, -20, 4, { dmg: 11, base: 380, growth: 5.4, angle: 145, r: 28 }, { from: 0.16, to: 0.28, group: 1 })],
    wind: pose({ lean: -0.1, bob: -12, legA: [0.9, 0.7], legB: [-0.8, 0.3], armA: [-1.2, -0.4], armB: [-1.0, -0.5], sw: -1.4 }),
    strike: pose({ lean: 0.35, bob: -18, legA: [1.1, 0.9], legB: [-0.95, 0.2], armA: [1.45, -0.1], armB: [1.3, -0.3], sw: 1.5 }),
    step(f, a, dt) {
      if (a.phase !== 'active') return false;
      const S = a.move, P = {}, fr = a.t < 0.14, k = fr ? clamp(a.t / 0.12, 0, 1) : clamp((a.t - 0.14) / 0.12, 0, 1);
      const front = lerpPose(S.wind, S.strike, easeOut(k)), back = lerpPose(S.strike, { ...S.wind, armA: [-1.6, -0.1], armB: [-1.45, -0.3], sw: -1.6, lean: -0.3 }, easeOut(k));
      a.poseOverride = fr ? front : back;
      if (!fr && !a.backSnd) { a.backSnd = true; sfx.slash(1.1); }
      return false;
    },
    fire() { sfx.slash(1.05); } };
  // UP J: SKY PIERCE - a straight stab up over his head (the flat of the blade on the way up hits too)
  out.upGround = { name: 'Sky Pierce', startup: 0.17, active: 0.12, endlag: 0.32, noPush: true,
    hitboxes: [{ x: 4, y: -205, r: 30, dmg: 12, base: 400, growth: 6, angle: 88 }, { x: 4, y: -165, r: 30, dmg: 11, base: 380, growth: 5.6, angle: 86 },
               { x: 26, y: -125, r: 26, dmg: 8, base: 330, growth: 4.4, angle: 78 }, { x: -18, y: -125, r: 26, dmg: 8, base: 330, growth: 4.4, angle: 100 }],
    wind: pose({ lean: 0.15, bob: -16, legA: [0.95, 0.8], legB: [-0.8, 0.3], armA: [0.9, -0.6], armB: [0.75, -0.7], sw: 2.4 }),
    strike: pose({ lean: -0.08, bob: -4, legA: [0.55, 0.2], legB: [-0.5, 0.15], armA: [3.1, 0], armB: [3.0, -0.15], sw: 3.14 }),
    fire() { sfx.slash(1.2); } };
  // DOWN AIR: DOWNWARD THRUST - the sword pointed straight down under him, and he STAYS in it, falling: anyone it hits,
  // he BOUNCES off (and can keep bouncing). Out of it when he lands, gets hit, or Z vanishes.
  out.dair = { name: 'Downward Thrust', startup: 0.12, active: 99, endlag: 0.1, landLag: 0.26, noClash: true,
    hitboxes: [{ x: 6, y: 34, r: 30, dmg: 7, base: 240, growth: 3, angle: -70 }, { x: 4, y: 8, r: 24, dmg: 6, base: 220, growth: 2.6, angle: -60 }],
    wind: pose({ lean: 0.05, bob: -10, legA: [1.3, 2.0], legB: [0.9, 1.7], armA: [2.6, -0.3], armB: [2.4, -0.4], sw: 2.8 }),
    strike: pose({ lean: 0, bob: -16, legA: [1.25, 1.9], legB: [0.85, 1.6], armA: [0.15, -0.1], armB: [0.2, -0.2], sw: 0.02 }),
    step(f, a, dt, inp) {
      if (a.phase !== 'active') return false;
      if (f.ground) { f.action = { type: 'land', t: 0, dur: a.move.landLag }; dust(f.x, f.y, 8, 1.4); sfx.slam(); return true; }   // (landed: out of it)
      if (inp && (inp.blockTap || f.dodgeBuf > 0)) { f.action = null; f.dodgeBuf = Math.max(f.dodgeBuf || 0, 0.12); return true; }   // (Z vanish: out of it)
      f.vy = approach(f.vy, PS_DAIR.fall, 2600 * dt);                 // falling, point first
      f.vx = approach(f.vx, ((inp && inp.dir) || 0) * f.stats.airSpeed * 0.55, 1800 * dt);
      if (a.hit.size && !a.bounced) {                                 // IT HIT: bounce off them...
        if ((a.bounces = (a.bounces || 0) + 1) > PS_DAIR.max) { f.action = null; return true; }   // (enough: out of it, falling free)
        a.bounced = true; f.vy = -PS_DAIR.bounce; a.rehitT = PS_DAIR.rehit;
        burst(f.x, f.y + 20, ['#ffffff', '#5fc4ff'], 10, -Math.PI / 2, 1, 380, { grav: 0 }); sfx.hit(0.6);
      }
      if (a.bounced && (a.rehitT -= dt) <= 0) { a.bounced = false; a.hit.clear(); }   // (...and it can bounce again)
      if (Math.random() < dt * 30) burst(f.x, f.y + 30, ['#5fc4ff', '#ffffff'], 1, Math.PI / 2, 0.4, 160, { grav: 0 });
      return false;
    } };
  // NEUTRAL AIR: CYCLONE EDGE - a full 360 spin in the air, the blade out all the way round him (two turns: a cut, then
  // one that sends them flying)
  out.nair = { name: 'Cyclone Edge', startup: 0.1, active: 0.3, endlag: 0.2, landLag: 0.16, radial: true, axeSpin: true,
    hitboxes: [{ x: 0, y: -58, r: 96, dmg: 5, base: 160, growth: 0.8, angle: 60, from: 0, to: 0.15, group: 0 },
               { x: 0, y: -58, r: 100, dmg: 8, base: 380, growth: 5, angle: 40, from: 0.15, to: 0.3, group: 1 }],
    wind: pose({ lean: 0.1, bob: -8, legA: [1.0, 1.4], legB: [0.5, 1.2], armA: [-1.3, -0.4], armB: [-1.0, -0.6], sw: -1.5 }),
    strike: pose({ lean: 0.05, bob: -10, legA: [1.0, 1.5], legB: [0.6, 1.3], armA: [1.45, -0.3], armB: [1.25, -0.5], sw: 1.55 }),
    fire(f) { sfx.whoosh(true); sfx.slash(1.1); },
    step(f, a, dt) { if (a.phase === 'active') { axeSpinStep(f, a, dt, 2); if (!f.ground) f.vy = Math.min(f.vy, 220); } return false; } };
  // UP AIR: the UP STAB, in the air
  out.uair = { ...out.upGround, name: 'Sky Pierce (Air)', landLag: 0.16 };
  // NEUTRAL K: SOVEREIGN SLAM - HOLD K: the sword raised over his head, drinking in power (it glows brighter and brighter);
  // let go = he brings it down in a GIANT slam, as strong as the charge. SHIELD while charging = STORE the charge (the
  // blade keeps glowing) - the next press slams straight away at that power. (Only this move uses the stored power.)
  out.neutralRanged = { name: 'Sovereign Slam', startup: 0.08, active: 99, endlag: 0, landLag: 0.22, noClash: true, hitboxes: [], psSlam: true,
    wind: pose({ lean: -0.3, bob: -10, legA: [0.85, 0.6], legB: [-0.7, 0.25], armA: [3.05, -0.1], armB: [2.9, -0.2], sw: 3.2 }),     // raised RIGHT up over his head
    strike: pose({ lean: 0.6, bob: -22, legA: [1.2, 0.95], legB: [-1.05, 0.15], armA: [0.95, -0.05], armB: [0.8, -0.2], sw: 0.75 }), // ...and brought DOWN
    step(f, a, dt, inp) {
      const S = PS_SLAM, M = a.move, sc = (f.look && f.look.scale) || 1;
      if (a.phase !== 'active') return false;
      if (a.st === undefined) {
        if ((f.psStore || 0) > 0) { a.c = f.psStore; f.psStore = 0; a.st = 'slam'; a.t0 = a.t; }   // STORED: straight into it
        else { a.st = 'charge'; a.c = 0; }
      }
      if (a.st === 'charge') {
        a.poseOverride = M.wind;
        f.vx = approach(f.vx, 0, 2400 * dt); if (!f.ground) f.vy = Math.min(f.vy, 140);
        a.c = Math.min(1, a.c + dt / S.chargeT);
        const tip = { x: f.x + f.face * 6, y: f.y - (110 + 150 * 0.9) * sc };
        if (Math.random() < dt * (20 + 60 * a.c)) burst(tip.x + (Math.random() - 0.5) * 30, tip.y + Math.random() * 140 * sc, ['#5fc4ff', '#ffffff', '#1d5fd6'], 1, Math.PI / 2, 1.2, 120 + 200 * a.c, { grav: -200 });
        if (a.c >= 1 && !a.full) { a.full = true; ring(f.x, f.y - 120 * sc); sfx.parry(); }
        shake = Math.max(shake, 1 + 3 * a.c);
        if (inp && (inp.blockTap || (inp.blockHeld && a.t > 0.1))) {                       // SHIELD = STORE IT
          f.psStore = Math.max(a.c, 0.1); f.action = null; f.shielding = false;
          painTexts.push({ x: f.x, y: f.y - 150 * sc, t: 0.7, max: 0.7, text: 'POWER STORED', big: false }); sfx.shing ? sfx.shing() : sfx.block();
          return true;
        }
        if (!(inp && (inp.spcHeld || inp.spc)) && a.t > S.minHold) { a.st = 'slam'; a.t0 = a.t; }   // let go: SLAM
        return true;
      }
      // THE SLAM
      const T = a.t - a.t0, k = clamp(T / S.swing, 0, 1);
      a.poseOverride = lerpPose(M.wind, M.strike, k * k);
      f.vx = approach(f.vx, 0, 2400 * dt);
      if (k >= 1 && !a.hitDone) {
        a.hitDone = true;
        const c = a.c || 0, H = { dmg: lerp(S.dmg[0], S.dmg[1], c), base: lerp(S.base[0], S.base[1], c), growth: lerp(S.growth[0], S.growth[1], c), angle: S.angle };
        const R = lerp(S.r[0], S.r[1], c) * sc, hx = f.x + f.face * (95 + 40 * c) * sc, hy = f.y - 40 * sc;
        fxHit(f, a, hx, hy, R, H, f.face, 'slam');
        if (f.ground) {                                                                      // the ground BURSTS where it lands
          dust(hx, f.y, 14 + 20 * c, 2 + 2 * c); cracks.push({ x: hx, y: f.y, life: 2 + 2 * c, max: 2 + 2 * c, seed: hx, size: 1 + 1.5 * c });
        }
        burst(hx, hy, ['#ffffff', '#5fc4ff', '#1d5fd6'], 20 + 40 * c, -Math.PI / 2, 1.4, 500 + 700 * c, { grav: 300 });
        for (let q = 0; q < 1 + Math.round(2 * c); q++) ring(hx, hy - q * 20);
        shake = Math.max(shake, 8 + 18 * c); hitstop = Math.max(hitstop, 0.04 + 0.1 * c);
        sfx.slam(); if (c > 0.7 && sfx.huge) sfx.huge();
      }
      if (T >= S.swing + lerp(S.endlag[0], S.endlag[1], a.c || 0)) f.action = null;
      return true;
    } };
  delete out.jab3; delete out.fairAlt;
  return (COLTEN_PS_MOVES = out);
}
// THE POWER FIST (melee slot - and it takes the GUN slot too: no gun - but he still gets the .50 cal transformed): TWO of them, one on each hand. A huge armoured gauntlet wrapped in a crackling power field. Every punch
// with it hits in a ROUND BALL centred on the fist where it's drawn (FIST.r) - the power field swells to show it.
// SLOW - long wind-ups, long recoveries (FIST.startup / endlag scale them all) - and every hit is like being run over.
//   J J J: left punch, right punch, then an UPPERCUT that pops them up to be juggled
//   NEUTRAL K: a GRAB - up onto his shoulders, thrown up above him, and a left and a right from underneath (see FIST_TOSS)
//   UP J (ground and air): left, right, straight up - catches people coming down, and juggles  -  DOWN J: swung down over the top, PLANTS them in the floor
//   SIDE K: a chargeable dash GRAB into a SUPLEX out of the air (see FIST_SUPLEX)  -  UP K: a flying uppercut (his recovery)
//   RUN + J: a low jump dash, a left and then a right, with all his momentum behind it
const FIST = { r: 44, startup: 0.85, endlag: 0.84, aura: ['#ffffff', '#7fd8ff', '#2a7cff'],
               plant: { min: 1.2, max: 1.6, per: 1 / 300, again: 4 } };   // (DOWN J: how long they're stuck, and how long till the same person can be planted again - so it can't loop)
const coltenFist = f => !!(f && f.char === 'COLTEN' && f.colMelee === 'fist' && !f.minion);
function fistBoom(f, x, y, k = 1) {                                  // (the power field going off)
  burst(x, y, FIST.aura, Math.round(20 * k), 0, Math.PI, 500 + 300 * k, { grav: 0 }); ring(x, y);
  for (let i = 0; i < 4 * k; i++) bolt(x, y, Math.random() * Math.PI * 2, 40 + 40 * k, 0.12, i % 2 ? '#ffffff' : '#7fd8ff');
  shake = Math.max(shake, 6 + 8 * k); hitstop = Math.max(hitstop, 0.04 + 0.05 * k); coltenSwordSfx('fist', Math.min(1, 0.65 + 0.25 * k));
}
// the round hit on a fist in this pose (left = the one on his other hand)
function fistBall(pz, hit, o = {}) {
  const sc = CHARACTERS.COLTEN.look.scale || 1, arm = o.left ? pz.armB : pz.armA, a2 = arm[0] - arm[1];
  const B = onePunchBody({ x: 0, y: 0, face: 1, look: { scale: sc } }, { ...pz, armA: arm }), ext = 8 * sc;
  const h = { x: Math.round(B.hand.x + Math.sin(a2) * ext), y: Math.round(B.hand.y + Math.cos(a2) * ext), r: o.r || FIST.r, hand: o.left ? 'B' : 'A', ...hit };
  if (o.from !== undefined) { h.from = o.from; h.to = o.to; }
  if (o.group) h.group = o.group;
  return h;
}
// stunned till the next punch - landing doesn't free them (the J string and the first up J punch). at = held this far in
// front of him, so the next punch always reaches, whatever they weigh and whatever % they're on
function fistStun(f, t, clean, dur, at) {
  if (!clean || !t.action || t.action.type !== 'hitstun' || t.action.crit) return;
  t.action.locked = true; t.action.dur = Math.max(t.action.dur, dur);
  if (t.fistJug && time >= t.fistJug.at && time <= t.fistJug.until + 0.05) t.fistJug.until = time + t.action.dur;   // (still the same juggle: it must not count as a new one by the time the next punch lands)
  if (at !== undefined) { const d = (t.x - f.x) * f.face; if (d > at) t.x = f.x + f.face * at; t.vx = f.vx * 0.5; }
}
// THE POP-UPS (the uppercut, the second up J punch): a set launch speed - the same for everyone - and extra stun to follow up
// in, which shrinks with every one in the same combo (FIST_JUGGLE.stun), so it can't go round and round
const FIST_JUGGLE = { stun: [1, 0.5, 0.15, 0] };
function fistPop(t, clean, vx, vy, stun) {
  if (!clean || t.minion || !t.action || t.action.type !== 'hitstun' || t.action.crit) return;
  const J = t.fistJug, again = J && time >= J.at && time <= J.until + 0.05, n = again ? J.n + 1 : 0;
  t.vx = vx; t.vy = -vy; t.ground = false;
  t.action.dur += stun * FIST_JUGGLE.stun[Math.min(n, FIST_JUGGLE.stun.length - 1)];
  t.fistJug = { n, at: time, until: time + t.action.dur };
}
// DOWN J: planted in the floor, if there's floor under them (the same person only once every FIST.plant.again seconds)
function fistPlant(f, t) {
  const P = FIST.plant, s = f.onPlatform || STAGE;
  if (t.minion || !f.ground || !t.action || t.action.type !== 'hitstun' || t.action.crit) return;
  if (t.x < s.x || t.x > s.x + s.w || t.y < f.y - 90 || t.y > f.y + 40) return;
  if (t.plantAt !== undefined && time >= t.plantAt && time - t.plantAt < P.again) return;       // (too soon: it just pops them up)
  t.plantAt = time;
  fkBury(t, f.y);
  t.buryT = clamp(P.min + t.damage * P.per, P.min, P.max); t.action.dur = t.buryT + 0.2;
}
// SIDE K - THE SUPLEX: HOLD K to charge the dash (faster, further), and he GRABS the first one he reaches (shields do not
// stop it). He jumps up with them, hoisted upside down over his head. HOLD K up there: he sinks slowly, steers left / right,
// and it charges up. Let go: over his head they go, down onto THEIR head.
// THE SIDE DASHES (side J and side K): on the ground he stops at an edge - and when the dash is over his momentum carries
// him on a bit (keep = how much of the speed, slow = how fast it wears off) instead of stopping dead
const FIST_DASH = { punch: [1150, 1950], punchT: 0.18, through: 0.4, keep: 0.5, slow: 2600, charge: 1.7 };   // (punch: its speed [tap, full charge]; through: how much he keeps as it lands; charge: how fast both moves charge)
function fistEdge(f, F) {
  if (!f.ground) return;
  const s = f.onPlatform || STAGE;
  if ((F < 0 && f.x < s.x + 30) || (F > 0 && f.x > s.x + s.w - 30)) { f.vx = 0; return true; }
}
function fistSlide(f, a, dt) {                                       // (the follow-through, during the recovery)
  if (a.slide === undefined) a.slide = Math.abs(f.vx) * FIST_DASH.keep;
  a.slide = approach(a.slide, 0, FIST_DASH.slow * dt);
  if (f.ground) { f.vx = f.face * a.slide; if (fistEdge(f, f.face)) a.slide = 0; }
}
const FIST_SUPLEX = { dash: [1100, 1800], dashT: [0.2, 0.28], grip: 0.08, rise: 0.28, up: 1430, fall: 95, drift: 430, chargeT: 0.9, maxHang: 1.3, past: 50,
                      flip: 0.16, drop: 1900, dmg: [16, 26], base: [430, 640], growth: [5, 7], angle: 68,
                      waveR: [70, 110], wave: { dmg: 5, base: 300, growth: 2.6, angle: 60 }, off: { dmg: 12, base: 320, growth: 2.6, angle: 35 }, rest: 0.45 };
function fistSuplexPoses() {
  const P = o => ({ ...pose(o), freeB: true, raw: true });
  return { hoist: P({ lean: -0.12, bob: -2, legA: [0.5, 0.9], legB: [-0.2, 0.7], armA: [2.95, 0.1], armB: [2.75, 0.1] }),
           bridge: P({ lean: -1.1, bob: -20, legA: [0.8, 1.0], legB: [-0.3, 1.2], armA: [3.5, 0.1], armB: [3.35, 0.1] }) };
}
function stepFistSuplex(f, a, dt, inp) {
  const S = FIST_SUPLEX, F = f.face, sc = (f.look && f.look.scale) || 1;
  if (a.phase === 'startup' || a.phase === 'charge') {             // (charging it in the air: he hangs there - and landing doesn't lose it)
    a.air = false; if (!f.ground) { f.vy = Math.min(f.vy, 120); f.vx *= Math.exp(-dt * 5); }
    return false;
  }
  if (a.phase === 'end') { if (!a.hit.size) fistSlide(f, a, dt); return false; }
  if (a.phase !== 'active') return false;
  a.air = false;
  const T = a.t - a.t0, go = st => { a.st = st; a.t0 = a.t; };
  const over = () => { a.whipVictim = null; a.sv = null; a.poseOverride = null; a.phase = 'end'; a.t = 0; return true; };
  if (a.st === 'dash') {
    f.vx = F * lerp(S.dash[0], S.dash[1], a.c0);
    if (f.ground) fistEdge(f, F); else f.vy = Math.min(f.vy, 30);
    const B = a.move.ball, gx = f.x + F * B.x, gy = f.y + B.y;
    if (Math.random() < dt * 60) ghosts.push({ fig: figureOf(f), life: 0.14, max: 0.14, color: '#7fd8ff' });
    if (f.ground && Math.random() < dt * 30) dust(f.x, f.y, 1, 1.2);
    ubSweep(f, gx, gy, B.r, 10 * powerOf(f), F, a, 'seize');
    for (const t of fighters) {
      if (t.minion || !canBeGrabbed(f, t) || !circleHitsFighter(gx, gy, B.r, t)) continue;
      if (grabParried(f, t, gx, gy)) return true;
      t.shielding = false; t.vx = t.vy = 0; t.face = -F; t.ground = false; t.buryT = 0;
      t.action = { type: 'whipped', t: 0, holder: f, spin: 0 };
      a.sv = a.whipVictim = t; a.hit.add('suplex'); a.vx = 0; a.c = 0; f.vx = f.vy = 0; f.spcBuf = f.atkBuf = 0; go('grip');
      a.aiHold = Math.random() * 1.1;                              // (the CPU: how long it charges it up there)
      sfx.grab(); sfx.clash(false); hitstop = Math.max(hitstop, 0.09); shake = Math.max(shake, 9);
      burst(gx, gy, FIST.aura, 16, 0, Math.PI, 380, { grav: 0 }); ring(gx, gy);
      return true;
    }
    if (T >= lerp(S.dashT[0], S.dashT[1], a.c0)) { if (!f.ground) f.vx *= 0.45; return over(); }
    return true;
  }
  const Z = fistSuplexPoses();
  if (a.st === 'rest') { f.vx = 0; a.poseOverride = Z.bridge; if (T >= S.rest) f.action = null; return true; }
  const v = a.sv;
  if (!v || !fighters.includes(v) || v.respawnTimer > 0 || !v.action || v.action.type !== 'whipped' || v.action.holder !== f) return over();   // (they're gone)
  // where they are: th = 0 in front of him, PI/2 over his head, PI behind him; inv = how far upside down they are (1 = fully)
  const place = (th, inv) => { v.vx = v.vy = 0; v.ground = false; v.face = -F; v.x = f.x + F * Math.cos(th) * 40 * sc; v.y = f.y - Math.sin(th) * 114 * sc; v.action.spin = -F * Math.PI * inv; };
  const edge = () => { if ((f.x > STAGE.x + STAGE.w + S.past && a.vx > 0) || (f.x < STAGE.x - S.past && a.vx < 0)) a.vx = 0; };   // (he can only steer this far out past the edge)
  if (a.st === 'grip') {
    f.vx = f.vy = 0; place(0, 0);
    a.poseOverride = { ...pose({ lean: 0.2, bob: -14, legA: [0.8, 0.9], legB: [-0.6, 0.5], grip: gripOn(f, v) }), freeB: true, raw: true };
    if (T >= S.grip) { go('rise'); f.ground = false; f.onPlatform = null; f.y -= 2; dust(f.x, f.y, 16, 2); ring(f.x, f.y); sfx.whoosh(true); }
    return true;
  }
  if (a.st === 'rise') {                                           // JUMPS, hauling them up over his head
    const k = clamp(T / S.rise, 0, 1);
    f.vy = -S.up * (1 - k); a.vx = approach(a.vx, inp.dir * S.drift * 0.5, 1800 * dt); edge(); f.vx = a.vx;
    place(Math.PI / 2 * easeInOut(k), easeInOut(k));
    a.poseOverride = { ...lerpPose({ ...Z.hoist, armA: [1.5, 0], armB: [1.4, 0] }, Z.hoist, k), raw: true };
    if (Math.random() < dt * 40) ghosts.push({ fig: figureOf(f), life: 0.14, max: 0.14, color: '#7fd8ff' });
    if (k >= 1) go('hang');
    return true;
  }
  if (a.st === 'hang') {                                           // HOLD K: sinks slowly, steers, charges
    const cpu = f.controller === 'dummy', mid = STAGE.x + STAGE.w / 2;
    const held = cpu ? T < a.aiHold : inp.spcHeld;
    const dir = cpu ? (Math.abs(f.x - mid) > STAGE.w * 0.4 ? Math.sign(mid - f.x) : 0) : inp.dir;
    if (held && !f.ground && T < S.maxHang) {
      a.c = Math.min(1, a.c + dt / S.chargeT);
      f.vy = S.fall; a.vx = approach(a.vx, dir * S.drift, 2400 * dt); edge(); f.vx = a.vx;
      place(Math.PI / 2, 1); a.poseOverride = { ...Z.hoist, lean: Z.hoist.lean + Math.sin(a.t * 60) * 0.03 * a.c };
      if (Math.random() < dt * (20 + 60 * a.c)) burst(f.x + (Math.random() - 0.5) * 50, f.y - 50 - Math.random() * 120, FIST.aura, 1, -Math.PI / 2, 1, 140 + 200 * a.c, { grav: 0 });
      if (Math.random() < dt * 16 * a.c) bolt(f.x, f.y - 100, Math.random() * Math.PI * 2, 40 + 40 * a.c, 0.08, '#7fd8ff');
      if (a.c >= 1 && !a.full) { a.full = true; ring(f.x, f.y - 90); sfx.parry(); }
      return true;
    }
    go('drop'); sfx.whoosh(true); f.vy = 0; place(Math.PI / 2, 1);
    return true;
  }
  // THE DROP: over his head they go... and down
  const k = clamp(T / S.flip, 0, 1);
  place(Math.PI / 2 + Math.PI / 2 * easeInOut(k), 1); a.poseOverride = { ...lerpPose(Z.hoist, Z.bridge, k), raw: true };
  f.vx = a.vx * 0.4; f.vy = k < 1 ? 40 : S.drop;
  if (k >= 1 && Math.random() < dt * 80) ghosts.push({ fig: figureOf(f), life: 0.14, max: 0.14, color: '#7fd8ff' });
  const c = a.c, L = q => lerp(q[0], q[1], c), free = () => { a.whipVictim = null; a.sv = null; v.action = null; v.lastHitBy = f; v.lastHitAt = time; };
  if (f.ground && k >= 1) {                                        // SLAM: right onto their head
    const s = f.onPlatform || STAGE, gy = f.y, x = clamp(f.x - F * 40 * sc, s.x + 12, s.x + s.w - 12);
    free(); v.x = x; v.y = gy; v.vx = v.vy = 0; v.ground = true;
    knock(v, { dmg: L(S.dmg), base: L(S.base), growth: L(S.growth), angle: S.angle }, -F, powerOf(f), x, gy - 20);
    v.squash = -0.45; a.mult = 1; a.hitG = { wave: new Set([v]) };
    fxHit(f, a, x, gy - 20, L(S.waveR) * sc, S.wave, -F, 'wave');
    dust(x, gy, 18 + Math.round(16 * c), 2.4 + c); cracks.push({ x, y: gy, life: 3, max: 3, seed: Math.abs(x) % 1000, size: 1.1 + 0.7 * c });
    fistBoom(f, x, gy - 14, 1 + 0.8 * c); impactFrame = Math.max(impactFrame, 0.06 + 0.05 * c); impactAt = { x, y: gy - 10, ang: Math.PI / 2, all: false, focus: true };
    sfx.slam(); f.vx = f.vy = 0; go('rest');
  } else if (f.y > STAGE.y + 40 && k >= 1) {                       // OFF THE EDGE: he lets go of them and hops away - it can't take them both down
    free(); knock(v, S.off, -F, powerOf(f), v.x, v.y - 50);
    f.vy = -900; f.vx = (Math.sign(STAGE.x + STAGE.w / 2 - f.x) || 1) * 260; f.upSpecialUsed = false; f.airJumps = AIR_JUMPS; f.action = null;
  }
  return true;
}
// NEUTRAL K - THE TOSS: he GRABS them (shields do not stop it), heaves them up onto his SHOULDERS, throws them up above him,
// jumps up underneath and hits them from below: a LEFT, then a RIGHT that pops them higher - and he's free first, so he can
// keep it going up there. (The same person only once every FIST_TOSS.again seconds: he could chain it up off the top.)
const FIST_TOSS = { reach: 0.18, lunge: 320, lift: 0.26, hold: 0.1, toss: 0.24, height: 235, jump: 0.16, left: 0.16, right: 0.2, under: 90, again: 4,
                    dmgL: 10, hit: { dmg: 16, base: 300, growth: 0, angle: 88 }, pop: 900, stun: 0.75, hop: 420 };
function fistTossPoses() {
  const P = o => ({ ...pose(o), freeB: true, raw: true });
  return { carry: P({ lean: 0.05, bob: -10, legA: [0.6, 0.6], legB: [-0.55, 0.3], armA: [2.5, 0.9], armB: [-2.5, -0.9] }),       // both arms up, holding them across his shoulders
           toss: P({ lean: -0.1, bob: 0, legA: [0.35, 0.2], legB: [-0.35, 0.1], armA: [2.9, 0], armB: [-2.9, 0] }),             // ...and heaved up
           rise: P({ lean: 0.1, legA: [0.3, 0.7], legB: [-0.3, 1.1], armA: [-0.6, -1.0], armB: [-0.4, -1.2] }),                 // up after them, both fists cocked low
           left: P({ lean: 0.1, legA: [0.4, 0.9], legB: [-0.2, 1.0], armA: [-0.6, -1.0], armB: [3.0, 0] }),
           right: P({ lean: 0, legA: [0.2, 0.5], legB: [-0.3, 1.2], armA: [3.08, 0], armB: [-0.5, -1.1] }) };
}
function stepFistToss(f, a, dt) {
  if (a.phase === 'startup') { a.air = false; if (!f.ground) f.vy = Math.min(f.vy, 120); return false; }
  if (a.phase !== 'active') return false;
  a.air = false;
  const S = FIST_TOSS, F = f.face, sc = (f.look && f.look.scale) || 1, T = a.t - a.t0, go = st => { a.st = st; a.t0 = a.t; };
  const over = () => { a.whipVictim = null; a.sv = null; a.poseOverride = null; a.phase = 'end'; a.t = 0; return true; };
  if (a.st === 'reach') {
    const s = f.onPlatform || STAGE, B = a.move.ball, gx = f.x + F * B.x, gy = f.y + B.y;
    f.vx = F * S.lunge;
    if (f.ground && ((F < 0 && f.x < s.x + 30) || (F > 0 && f.x > s.x + s.w - 30))) f.vx = 0;                          // (stops at the edge)
    if (!f.ground) f.vy = Math.min(f.vy, 40);
    ubSweep(f, gx, gy, B.r, 10 * powerOf(f), F, a, 'seize');
    for (const t of fighters) {
      if (t.minion || !canBeGrabbed(f, t) || !circleHitsFighter(gx, gy, B.r, t)) continue;
      if (t.tossAt !== undefined && time >= t.tossAt && time - t.tossAt < S.again) {                                   // (too soon: they slip out of it)
        if (!a.slipped) { a.slipped = true; painTexts.push({ x: t.x, y: t.y - 140, t: 0.5, max: 0.5, text: 'SLIPPED OUT', big: false }); }
        continue;
      }
      if (grabParried(f, t, gx, gy)) return true;
      t.shielding = false; t.vx = t.vy = 0; t.face = -F; t.ground = false; t.buryT = 0; t.tossAt = time;
      t.action = { type: 'whipped', t: 0, holder: f, spin: 0 };
      a.sv = a.whipVictim = t; a.hit.add('toss'); f.vx = f.vy = 0; f.spcBuf = f.atkBuf = 0;
      a.fromX = (t.x - f.x) * F; a.fromY = t.y - f.y; go('lift');
      sfx.grab(); sfx.clash(false); hitstop = Math.max(hitstop, 0.08); shake = Math.max(shake, 8);
      burst(gx, gy, FIST.aura, 14, 0, Math.PI, 360, { grav: 0 }); ring(gx, gy);
      return true;
    }
    if (T >= S.reach) { f.vx *= 0.3; return over(); }
    return true;
  }
  const Z = fistTossPoses(), v = a.sv;
  if (a.st === 'done') { a.poseOverride = Z.right; f.vx = approach(f.vx, 0, 900 * dt); if (T >= S.right) f.action = null; return true; }
  if (!v || !fighters.includes(v) || v.respawnTimer > 0 || !v.action || v.action.type !== 'whipped' || v.action.holder !== f) return over();   // (they're gone)
  const put = (dx, dy, spin) => { v.vx = v.vy = 0; v.ground = false; v.face = -F; v.x = f.x + F * dx; v.y = f.y + dy; v.action.spin = spin; };
  const flat = -F * Math.PI / 2, shoulder = -40 * sc;              // (lying across his shoulders, behind his neck)
  f.vx = 0;
  if (a.st === 'lift') {                                           // up onto his SHOULDERS
    const k = clamp(T / S.lift, 0, 1), e = easeInOut(k);
    f.vy = 0; put(lerp(a.fromX, 0, e), lerp(a.fromY, shoulder, e) - Math.sin(Math.PI * e) * 34, flat * e); v.drawZ = e > 0.6 ? -0.5 : 0;
    a.poseOverride = { ...lerpPose(a.move.strike, Z.carry, e), raw: true };
    if (T >= S.lift + S.hold) { go('toss'); a.y0 = f.y; sfx.whoosh(true); shake = Math.max(shake, 5); if (f.ground) dust(f.x, f.y, 12, 1.8); }
    return true;
  }
  if (a.st === 'toss') {                                           // ...thrown UP above him
    const k = clamp(T / S.toss, 0, 1);
    f.vy = 0; put(0, shoulder - S.height * easeOut(k), flat * (1 + 4 * easeOut(k))); v.drawZ = 0;
    a.poseOverride = { ...lerpPose(Z.carry, Z.toss, Math.min(1, k * 3)), raw: true };
    if (k >= 1) {
      a.vy0 = v.y; a.rise = f.y - (v.y + S.under * sc); go('jump');
      f.ground = false; f.onPlatform = null; f.y -= 2; dust(f.x, f.y, 14, 2); ring(f.x, f.y); sfx.whoosh(true);
    }
    return true;
  }
  if (a.st === 'jump') {                                           // JUMPS up underneath them
    f.vy = -Math.max(0, a.rise) / S.jump;
    put(0, a.vy0 - f.y, flat);
    a.poseOverride = Z.rise;
    if (Math.random() < dt * 80) ghosts.push({ fig: figureOf(f), life: 0.14, max: 0.14, color: '#7fd8ff' });
    if (T >= S.jump) {                                             // the LEFT
      go('left'); f.vy = 0; hunterTick(f, v, S.dmgL); v.hitFlash = 0.1; v.lastHitBy = f; v.lastHitAt = time;
      ubSweep(f, f.x, f.y - 124 * sc, FIST.r, S.dmgL * powerOf(f), F, a, 'left');
      fistBoom(f, v.x, v.y - 30, 0.8);
    }
    return true;
  }
  // between the two: both of them still climbing a little
  f.vy = -150; put(0, -S.under * sc - 16 * Math.sin(Math.PI * clamp(T / S.left, 0, 1)), flat);
  a.poseOverride = Z.left;
  if (T >= S.left) {                                               // the RIGHT: up they go
    a.whipVictim = null; a.sv = null; v.action = null; v.lastHitBy = f; v.lastHitAt = time;
    ubSweep(f, f.x, f.y - 124 * sc, FIST.r, S.hit.dmg * powerOf(f), F, a, 'right');
    knock(v, S.hit, F, powerOf(f), v.x, v.y - 30);
    fistPop(v, true, F * 20, S.pop, S.stun);
    fistBoom(f, v.x, v.y - 30, 1.4); f.vy = -S.hop; go('done');
  }
  return true;
}
const FIST_UP = { right: 0.15, dur: 0.36, r: 56 };   // (UP J: when the right takes over from the left, how long it's all out for, how big the hits are)
const FIST_RUSH = { speed: [880, 620], hop: 200, right: 0.22, dur: 0.4 };   // (RUNNING J: its speed at the start / end, how low a hop, when the right comes out)
const FIST_RISE = { vy: 1450, vx: 240, low: 1.25 };                  // (UP K: how high / far it carries him; low = the extra from below the ledge)
let COLTEN_FIST_MOVES = null;
function coltenFistMoves() {
  if (COLTEN_FIST_MOVES) return COLTEN_FIST_MOVES;
  const P = o => ({ ...pose({ legA: [0.85, 0.6], legB: [-0.75, 0.2], armB: [0.3, -0.9], ...o }), freeB: true });
  const back = P({ lean: -0.25, bob: -10, armA: [-1.25, -0.9] }), out1 = P({ lean: 0.35, bob: -12, armA: [1.55, 0] });
  const boom = k => (f, t) => fistBoom(f, t.x - f.face * 8, t.y - 55, k);
  const M = { ...COLTEN_MOVES };
  for (const k of ['jab3', 'fairAlt']) delete M[k];
  const ball = fistBall, whoosh = () => { sfx.whoosh(true); };
  const mid1 = P({ lean: 0.3, bob: -16, armA: [0.9, -0.1] });                                             // (the fist swinging up through the middle)
  M.counter = { name: 'Fist Riposte', startup: 0.08, active: 0.1, endlag: 0.4, lunge: 320, lungeFriction: 0.6, wind: back, strike: out1, onHit: boom(0.6),
    hitboxes: [ball(out1, { dmg: 20, base: 520, growth: 7.4, angle: 40 })], fire: whoosh };
  // NEUTRAL J: LEFT > RIGHT > UPPERCUT (it pops them up to about the same height at any %, so there's always a follow-up)
  const left1 = P({ lean: 0.42, bob: -14, armA: [-1.0, -1.1], armB: [1.6, 0] });   // (the Power Fist drawn right back, out of the way of the left)
  M.jab = { name: 'Left Punch', startup: 0.2, active: 0.08, endlag: 0.34, combo: 'jabB', lunge: 170, lungeFriction: 0.6, wind: P({ lean: -0.1, bob: -12, armA: [-0.5, -1.2], armB: [-0.9, -1.1] }), strike: left1,
    hitboxes: [ball(left1, { dmg: 12, base: 90, growth: 0, angle: 0 }, { left: true })], fire: whoosh,
    onHit(f, t, a, h, clean) { fistBoom(f, t.x - f.face * 8, t.y - 55, 0.6); fistStun(f, t, clean, 0.62, 58); } };
  M.jabB = { name: 'Right Punch', startup: 0.26, active: 0.1, endlag: 0.36, combo: 'jab2', lunge: 220, lungeFriction: 0.6, wind: back, strike: out1,
    hitboxes: [ball(out1, { dmg: 16, base: 90, growth: 0, angle: 0 })], fire: whoosh,
    onHit(f, t, a, h, clean) { fistBoom(f, t.x - f.face * 8, t.y - 55, 0.8); fistStun(f, t, clean, 0.68, 52); } };
  const upper = P({ lean: -0.18, bob: -2, armA: [2.75, 0] });
  M.jab2 = { name: 'Power Uppercut', startup: 0.28, active: 0.13, endlag: 0.34, lunge: 260, lungeFriction: 0.6,
    wind: P({ lean: 0.4, bob: -26, armA: [-0.5, -0.9] }), strike: upper, fire: whoosh,
    onHit(f, t, a, h, clean) { fistBoom(f, t.x - f.face * 8, t.y - 55, 1.3); fistPop(t, clean, f.face * 40, 1060, 0.8); },
    hitboxes: [ball(mid1, { dmg: 20, base: 900, growth: 0.8, angle: 86 }, { from: 0, to: 0.07 }), ball(upper, { dmg: 20, base: 900, growth: 0.8, angle: 86 })] };
  const punch = P({ lean: 0.65, bob: -16, armA: [1.6, 0] });
  M.sideGround = { name: 'Power Punch', startup: 0.2, active: FIST_DASH.punchT, endlag: 0.38, charge: true, chargeRate: FIST_DASH.charge, noPush: true,
    wind: P({ lean: -0.45, bob: -14, armA: [-1.7, -0.6] }), strike: punch, hitboxes: [ball(punch, { dmg: 27, base: 600, growth: 8.3, angle: 36 })],
    onHit(f, t, a) { a.struck = true; fistBoom(f, t.x - f.face * 8, t.y - 55, 1.7); },
    fire(f, mult, c, a) {
      const k = clamp(c || 0, 0, 1);
      a.dashV = lerp(FIST_DASH.punch[0], FIST_DASH.punch[1], k);
      sfx.whoosh(true); dust(f.x, f.y, 8 + Math.round(10 * k), 1.6 + k); if (k > 0.6) { ring(f.x, f.y - 50); shake = Math.max(shake, 6); }
    },
    step(f, a, dt) {                                                // a DASH PUNCH: further and faster the more it's charged - and he drives on through whoever he hits
      if (a.phase === 'active') {
        f.vx = f.face * a.dashV * (a.struck ? FIST_DASH.through : 1); fistEdge(f, f.face);
        if (Math.random() < dt * 70) ghosts.push({ fig: figureOf(f), life: 0.14, max: 0.14, color: '#7fd8ff' });
        if (f.ground && Math.random() < dt * 40) dust(f.x - f.face * 10, f.y, 1, 1.2);
      } else if (a.phase === 'end') fistSlide(f, a, dt);
      return false;
    } };
  // UP J (ground AND air): a LEFT, then a RIGHT, pointed straight UP - to catch people coming down, and to juggle. One flows into
  // the other with no gap, and whoever the left catches is held up over his head for the right. (Bigger hits than his others.)
  const U = FIST_UP;
  const oneTwo = (air, o) => {
    const legs = air ? { legA: [0.9, 1.5], legB: [0.3, 1.2] } : {}, bob = air ? 0 : -4;
    const upL = P({ lean: 0.12, bob, armA: [-0.9, -1.0], armB: [2.85, 0], ...legs }), upR = P({ lean: 0, bob, armA: [3.08, 0], armB: [0.5, -1.4], ...legs });
    const low = P({ lean: 0.2, bob: -12, armB: [1.9, 0] });                                                // (the left on its way up - catches someone stood in front of him)
    const L = { dmg: o.left, base: 260, growth: 0, angle: 88 };
    return { name: o.name, startup: o.startup, active: U.dur, endlag: 0.32, landLag: 0.26, noPush: true, noClash: true, strike2At: U.right, strike: upL, strike2: upR, fire: whoosh,
      wind: P({ lean: 0.1, bob: air ? 0 : -20, armA: [-0.6, -1.2], armB: [0.4, -1.5], ...legs }),
      hitboxes: [...(air ? [] : [ball(low, L, { left: true, from: 0, to: 0.06 })]), ball(upL, L, { left: true, from: 0, to: U.right, r: U.r }),
                 ball(upR, o.hit, { from: U.right, to: U.dur, group: 1, r: U.r })],
      step(f, a, dt) {
        if (a.phase !== 'active') { a.jv = null; return false; }
        if (a.t >= U.right && !a.second) { a.second = true; sfx.whoosh(true); }
        const t = a.jv, sc = (f.look && f.look.scale) || 1;
        if (t && a.t < U.right + 0.05 && fighters.includes(t) && t.respawnTimer <= 0 && t.action === a.jvAct) {   // (held up there for the right)
          const k = 1 - Math.exp(-dt * 22);
          t.x = lerp(t.x, f.x + f.face * 4, k); t.y = lerp(t.y, f.y - 92 * sc, k); t.vx = f.vx; t.vy = Math.min(f.vy, 0); t.ground = false;
          if (!f.ground) f.vy = Math.min(f.vy, 40);
        }
        return false;
      },
      onHit(f, t, a, h, clean) {
        if (!h.group) {
          fistBoom(f, t.x, t.y - 40, 0.6); fistStun(f, t, clean, 0.42);
          if (clean && !t.minion && !a.jv && t.action && t.action.type === 'hitstun' && !t.action.crit) { a.jv = t; a.jvAct = t.action; }
          return;
        }
        a.jv = null; fistBoom(f, t.x, t.y - 40, 1.1);
        if (!air) fistPop(t, clean, f.face * 20, 840 + Math.min(260, t.damage * 1.3), 0.45);               // (a bit higher the more hurt they are)
        else if (clean) fistPop(t, clean, f.face * 20, Math.max(760, -t.vy), 0.3);                         // (in the air: its own launch once they're hurt - so it still KOs)
      } };
  };
  M.upGround = oneTwo(false, { name: 'Skyward One-Two', startup: 0.18, left: 12, hit: { dmg: 17, base: 760, growth: 1.8, angle: 87 } });
  // DOWN J: REVERSE UPPERCUT - swung down over the top, into the floor: it PLANTS them (see fistPlant)
  const over1 = P({ lean: 0.35, bob: -10, armA: [1.9, 0] }), down1 = P({ lean: 0.75, bob: -30, armA: [0.75, 0] });
  M.downGround = { name: 'Reverse Uppercut', startup: 0.38, active: 0.13, endlag: 0.38, noPush: true, sweep: true,
    wind: P({ lean: -0.25, bob: 0, armA: [3.3, -0.2] }), strike: down1,
    hitboxes: [ball(over1, { dmg: 19, base: 480, growth: 2.4, angle: 78 }, { from: 0, to: 0.07 }), ball(down1, { dmg: 19, base: 480, growth: 2.4, angle: 78 }, { from: 0.03, to: 0.13 })],
    onHit(f, t, a, h, clean) { fistBoom(f, t.x, t.y - 40, 1.3); if (clean) fistPlant(f, t); },
    fire: whoosh,
    step(f, a) {
      if (a.phase === 'active' && a.t >= 0.06 && !a.floor) {
        a.floor = true; const x = f.x + f.face * 62; dust(x, f.y, 16, 2.2); cracks.push({ x, y: f.y, life: 2.5, max: 2.5, seed: Math.abs(x) % 1000, size: 1 });
        shake = Math.max(shake, 9); sfx.slam();
      }
      return false;
    } };
  // RUNNING J: a low JUMP DASH: a left, then a right. He keeps his momentum through both (but stops at an edge), and
  // the left carries them along in front of him for the right
  const R = FIST_RUSH, rushL = P({ lean: 0.5, bob: -6, legA: [1.1, 1.3], legB: [-0.7, 0.9], armA: [-1.0, -1.1], armB: [1.6, 0] }), rushR = P({ lean: 0.6, bob: -10, legA: [1.0, 0.9], legB: [-0.9, 0.5], armA: [1.6, 0] });
  M.runAttack = { name: 'Rushing One-Two', startup: 0.14, active: R.dur, endlag: 0.42, landLag: 0.3, noClash: true, strike2At: R.right - 0.02,
    wind: P({ lean: 0.35, bob: -20, legA: [1.0, 1.4], legB: [-0.6, 0.9], armA: [-0.8, -1.1], armB: [-0.6, -1.1] }), strike: rushL, strike2: rushR,
    hitboxes: [ball(rushL, { dmg: 13, base: 90, growth: 0, angle: 0 }, { left: true, from: 0, to: R.right - 0.06 }),
               ball(rushR, { dmg: 19, base: 540, growth: 6.8, angle: 38 }, { from: R.right, to: R.dur, group: 1 })],
    floatWhile: (f, a) => a.phase === 'active' && !f.ground,
    fire(f, mult, c, a) { a.surf = f.onPlatform || STAGE; a.air = false; sfx.whoosh(true); dust(f.x, f.y, 10, 1.8); f.ground = false; f.onPlatform = null; f.y -= 2; },
    onHit(f, t, a, h, clean) {
      if (h.group) { a.rush = null; fistBoom(f, t.x - f.face * 8, t.y - 55, 1.3); return; }
      fistBoom(f, t.x - f.face * 8, t.y - 55, 0.6); fistStun(f, t, clean, 0.5, 58);
      if (clean && !t.minion && !a.rush && t.action && t.action.type === 'hitstun' && !t.action.crit) { a.rush = t; a.rushAct = t.action; }
    },
    step(f, a, dt) {
      if (a.phase !== 'active') { a.rush = null; return false; }
      const k = clamp(a.t / R.dur, 0, 1), s0 = a.surf || STAGE, F = f.face;
      f.vx = F * lerp(R.speed[0], R.speed[1], k);
      if ((F < 0 && f.x < s0.x + 30) || (F > 0 && f.x > s0.x + s0.w - 30)) f.vx = 0;
      if (!f.ground) f.vy = -R.hop * Math.cos(Math.PI * k);
      if (a.t >= R.right && !a.second) { a.second = true; sfx.whoosh(true); }
      const t = a.rush;
      if (t && a.t < R.right + 0.05 && fighters.includes(t) && t.respawnTimer <= 0 && t.action === a.rushAct) {   // (carried along in front of him)
        t.x = f.x + F * 58; t.vx = f.vx; if (!t.ground) t.vy = Math.min(t.vy, 0);
      }
      if (Math.random() < dt * 50) ghosts.push({ fig: figureOf(f), life: 0.14, max: 0.14, color: '#7fd8ff' });
      return false;
    } };
  M.dashAttack = M.runAttack;
  // IN THE AIR
  M.nair = { name: 'Backfist', startup: 0.2, active: 0.22, endlag: 0.34, landLag: 0.28, mirrorSpin: 0.06, radial: true, onHit: boom(0.9), wind: back, strike: out1,
    hitboxes: [{ x: 0, y: -60, r: 66, dmg: 17, base: 400, growth: 5.6, angle: 45 }], fire() { sfx.whoosh(true); } };
  const hay = P({ lean: 0.5, bob: -8, armA: [1.6, 0] }), rev = P({ lean: -0.35, bob: -8, armA: [-1.6, 0] });
  M.fair = { name: 'Haymaker', startup: 0.3, active: 0.12, endlag: 0.42, landLag: 0.34, onHit: boom(1.4), wind: P({ lean: -0.3, bob: -6, armA: [-1.6, -0.6] }), strike: hay,
    hitboxes: [ball(hay, { dmg: 25, base: 500, growth: 8.2, angle: 38 })], fire: whoosh };
  M.bair = { name: 'Reverse Hammer', startup: 0.26, active: 0.12, endlag: 0.44, landLag: 0.3, onHit: boom(1.3), wind: P({ lean: 0.3, bob: -6, armA: [1.3, -0.6] }), strike: rev,
    hitboxes: [ball(rev, { dmg: 23, base: 500, growth: 8, angle: 142 })], fire: whoosh };
  M.uair = oneTwo(true, { name: 'Skyward One-Two (Air)', startup: 0.16, left: 8, hit: { dmg: 14, base: 470, growth: 6, angle: 86 } });
  M.dair = { name: 'Meteor Fist', startup: 0.32, active: 0.16, endlag: 0.5, landLag: 0.42, spike: true, onHit: boom(1.5), wind: P({ lean: 0.1, bob: -4, legA: [1.2, 1.8], legB: [0.8, 1.5], armA: [2.9, -0.3] }),
    strike: P({ lean: 0.2, bob: -12, legA: [1.2, 1.8], legB: [0.8, 1.5], armA: [0.1, 0] }), hitboxes: [{ x: 10, y: 8, r: FIST.r, dmg: 25, base: 500, growth: 7, angle: -80 }], fire: whoosh };
  // NEUTRAL K: the GRAB, the shoulders, the toss, and the two punches from underneath (see FIST_TOSS)
  const both = P({ lean: 0.4, bob: -16, armA: [1.5, 0], armB: [1.5, 0.05] });
  M.neutralRanged = { name: 'Skyward Toss', startup: 0.3, active: 99, endlag: 0.6, landLag: 0.3, noClash: true, hitboxes: [], ball: ball(both, {}),
    wind: P({ lean: -0.2, bob: -12, armA: [0.6, -1.4], armB: [0.5, -1.5] }), strike: both,
    floatWhile: (f, a) => a.phase === 'active' && ['lift', 'toss', 'jump', 'left'].includes(a.st),
    fire(f, mult, c, a) { a.st = 'reach'; a.t0 = a.t; sfx.whoosh(true); if (f.ground) dust(f.x, f.y, 6, 1.3); },
    step: stepFistToss };
  // SIDE K: the dash grab into the SUPLEX (see FIST_SUPLEX)
  const reach = P({ lean: 0.6, bob: -14, armA: [1.55, 0], armB: [1.3, -0.2] });
  M.sideRanged = { name: 'Orbital Suplex', startup: 0.15, active: 99, endlag: 0.46, landLag: 0.2, charge: true, chargeRate: FIST_DASH.charge, noClash: true, hitboxes: [], ball: ball(reach, {}),
    wind: P({ lean: -0.35, bob: -14, armA: [-0.9, -1.2] }), strike: reach,
    floatWhile: (f, a) => a.phase === 'active' && ['grip', 'rise', 'hang', 'drop'].includes(a.st),
    fire(f, mult, c, a) { a.c0 = clamp(c || 0, 0, 1); a.mult = 1; a.st = 'dash'; a.t0 = a.t; sfx.whoosh(true); if (f.ground) dust(f.x, f.y, 10, 1.6); },
    step: stepFistSuplex };
  // UP K: FLYING UPPERCUT - his recovery (lifts him once per airtime). Strongest as he takes off.
  const fly = P({ lean: 0.1, bob: 0, legA: [0.2, 0.5], legB: [-0.3, 1.1], armA: [2.95, 0] });
  M.upRanged = { name: 'Flying Uppercut', startup: 0.14, active: 0.36, endlag: 0.38, landLag: 0.32, noClash: true,
    wind: P({ lean: 0.4, bob: -26, legA: [0.9, 1.5], legB: [-0.5, 0.9], armA: [-0.4, -0.9] }), strike: fly, onHit: boom(1),
    hitboxes: [ball(mid1, { dmg: 16, base: 480, growth: 5.4, angle: 80 }, { from: 0, to: 0.08 }), ball(fly, { dmg: 16, base: 480, growth: 5.4, angle: 80 }, { from: 0, to: 0.12 }),
               ball(fly, { dmg: 10, base: 390, growth: 4.2, angle: 80 }, { from: 0.12, to: 0.36 })],
    fire(f, mult, c, a) {
      const d = (f.lastInp && f.lastInp.dir) || f.face;
      f.face = d; sfx.whoosh(true); burst(f.x, f.y, FIST.aura, 18, -Math.PI / 2, 0.6, 480); if (f.ground) dust(f.x, f.y, 14, 2);
      if (f.upSpecialUsed) return;                                  // (already used it this airtime: just the punch)
      f.vy = -FIST_RISE.vy * (f.furyT > 0 ? COLTEN_FURY.rise : 1) * (f.y > STAGE.y - 20 && !f.ground ? FIST_RISE.low : 1); f.vx = d * FIST_RISE.vx;   // (from below the ledge: higher)
      f.upSpecialUsed = true; f.ground = false; f.onPlatform = null; f.y -= 2; a.air = true;
    },
    step(f, a, dt) {
      if (a.phase === 'active') {
        if (Math.random() < dt * 50) ghosts.push({ fig: figureOf(f), life: 0.14, max: 0.14, color: '#7fd8ff' });
        if (Math.random() < dt * 40) burst(f.x, f.y - 20, FIST.aura, 1, Math.PI / 2, 0.6, 200, { grav: 0 });
      }
      return false;
    } };
  for (const k of ['counter', 'jab', 'jabB', 'jab2', 'sideGround', 'upGround', 'downGround', 'runAttack', 'nair', 'fair', 'bair', 'uair', 'dair', 'neutralRanged', 'sideRanged', 'upRanged']) {
    const m = M[k]; m.startup *= FIST.startup; m.endlag *= FIST.endlag; if (m.landLag) m.landLag *= FIST.endlag;   // (runAttack and dashAttack are the same move: only once)
  }
  return (COLTEN_FIST_MOVES = M);
}
const _fistLooks = new WeakMap();
function coltenFistLook(L) {
  let o = _fistLooks.get(L);
  if (!o) { o = { ...L, bolter: false, chainsword: false, greatsword: false, powerFist: true, idle: pose({ lean: 0.16, bob: -13, legA: [0.85, 0.7], legB: [-0.75, 0.3], armA: [0.75, -1.15], armB: [1.1, -1.5] }) }; _fistLooks.set(L, o); }
  return o;
}
const _psLooks = new WeakMap();
function coltenPSLook(L) { let o = _psLooks.get(L); if (!o) { o = { ...L, bolter: false, chainsword: false, powerSword: true }; _psLooks.set(L, o); } return o; }
// THE POWER AXE (melee slot): a long-hafted, double-bladed axe. Every weapon swing comes out FASTER (speed) but hits for a
// lot LESS (dmg) - and no chainsword bleed. Its own neutral J string: a tilted cut down one way, a tilted cut back up the
// other way, then a SPIN with the axe out at arm's length that knocks them back a little (at low damage, close enough
// to keep going).
const AXE = { speed: 1.3, dmg: 0.62 };
// THE CHAINSWORD: every chainsword swing's damage (it was winning far more than any other loadout)
const SAW = { dmg: 0.83 };
const coltenSaw = f => !!(f && f.char === 'COLTEN' && !f.minion && !f.noScythe && f.weapon === 'sword' && (f.colMelee || 'chainsword') === 'chainsword');
const coltenAxe = f => !!(f && f.char === 'COLTEN' && f.colMelee === 'axe' && !f.minion && !f.noScythe && f.weapon === 'sword');
const AXE_JAB = {
  jab: { name: 'Axe Cut', startup: 0.06, active: 0.08, endlag: 0.12, combo: 'jabB', lunge: 80, lungeFriction: 0.6, sweep: true,
    hitboxes: bladeHits(34, -104, 118, -34, 4, { dmg: 5, base: 110, growth: 0.3, angle: 50, r: 28 }),
    wind: pose({ lean: -0.15, bob: -6, legA: [0.7, 0.55], legB: [-0.6, 0.2], armA: [2.7, -0.2], armB: [0.4, -1.2], sw: 2.8 }),     // axe up high, out front
    strike: pose({ lean: 0.35, bob: -12, legA: [0.9, 0.65], legB: [-0.75, 0.15], armA: [0.85, -0.3], armB: [0.4, -1.2], sw: 0.55 }) },   // ...hacked down on a slant
  jabB: { name: 'Axe Return', startup: 0.05, active: 0.08, endlag: 0.12, combo: 'jab2', lunge: 100, lungeFriction: 0.6, sweep: true,
    hitboxes: bladeHits(118, -30, 40, -108, 4, { dmg: 5, base: 110, growth: 0.3, angle: 60, r: 28 }),
    wind: pose({ lean: 0.35, bob: -12, legA: [0.9, 0.65], legB: [-0.75, 0.15], armA: [0.6, -0.4], armB: [0.4, -1.2], sw: 0.3 }),       // (low, where the first one finished)
    strike: pose({ lean: -0.1, bob: -8, legA: [0.75, 0.5], legB: [-0.65, 0.2], armA: [2.45, -0.1], armB: [0.4, -1.2], sw: 2.55 }) },  // ...ripped back UP on the other slant
  jab2: { name: 'Axe Whirl', startup: 0.06, active: 0.24, endlag: 0.16, lunge: 140, lungeFriction: 0.55, radial: true, axeSpin: true,
    hitboxes: [{ x: 0, y: -56, r: 68, dmg: 7, base: 260, growth: 2.4, angle: 40 }],                   // all the way round him: knocked back a little
    wind: pose({ lean: 0.1, bob: -10, legA: [0.8, 0.6], legB: [-0.7, 0.3], armA: [-1.3, -0.4], armB: [-1.0, -0.6], sw: -1.5 }),        // axe drawn back
    strike: pose({ lean: 0.05, bob: -12, legA: [0.8, 0.7], legB: [-0.8, 0.5], armA: [1.4, -0.35], armB: [1.2, -0.6], sw: 1.5 }),
    fire(f) { dust(f.x - 26, f.y, 6, 1.4); dust(f.x + 26, f.y, 6, 1.4); sfx.whoosh(true); },
    step(f, a, dt) { if (a.phase === 'active') axeSpinStep(f, a, dt, 1.5); return false; } },
  // RUNNING J: the whirl again - but carried FORWARD on the run, two turns, the last one sending them off
  runAttack: { name: 'Whirlwind Run', startup: 0.07, active: 0.32, endlag: 0.24, landLag: 0.14, lunge: 820, lungeFriction: 0.3, radial: true, axeSpin: true,
    hitboxes: [{ x: 10, y: -56, r: 68, dmg: 4, base: 170, growth: 0.6, angle: 55, from: 0, to: 0.16, group: 0 },
               { x: 10, y: -56, r: 70, dmg: 7, base: 340, growth: 3.6, angle: 40, from: 0.16, to: 0.32, group: 1 }],
    wind: pose({ lean: 0.35, bob: -10, legA: [1.0, 0.7], legB: [-0.9, 0.4], armA: [-1.3, -0.4], armB: [-1.0, -0.6], sw: -1.5 }),
    strike: pose({ lean: 0.2, bob: -12, legA: [0.9, 0.7], legB: [-0.9, 0.5], armA: [1.4, -0.35], armB: [1.2, -0.6], sw: 1.5 }),
    fire(f) { dust(f.x - f.face * 20, f.y, 8, 1.6); sfx.whoosh(true); },
    step(f, a, dt) { if (a.phase === 'active') { axeSpinStep(f, a, dt, 2); if (Math.random() < dt * 30) dust(f.x, f.y, 1, 1.2); } return false; } },
  // UP J: the ROTOR - the axe held up over his head and WHEELED round and round (a vertical circle round his fist): a few chip hits
  // that pull them up into it, then the last turn flings them UP
  upGround: { name: 'Rotor Axe', startup: 0.08, active: 0.4, endlag: 0.2, landLag: 0.12, axeHeli: true,
    hitboxes: [0, 1, 2, 3].map(k => ({ x: 0, y: -132, r: 62, dmg: 2.2, base: 70, growth: 0, angle: 92, from: k * 0.08, to: k * 0.08 + 0.06, group: k }))
               .concat([{ x: 0, y: -136, r: 66, dmg: 7, base: 400, growth: 5, angle: 88, from: 0.32, to: 0.4, group: 4 }]),
    wind: pose({ lean: -0.05, bob: -6, legA: [0.7, 0.4], legB: [-0.7, 0.3], armA: [2.4, -0.3], armB: [2.2, -0.4], sw: 2.6 }),
    strike: pose({ lean: -0.1, bob: -10, legA: [0.75, 0.5], legB: [-0.75, 0.4], armA: [3.05, 0], armB: [2.9, -0.3], sw: 1.57 }),
    fire(f) { sfx.whoosh(true); },
    step(f, a, dt) {
      if (a.phase !== 'active') return false;
      const turn = 0.16, th = a.t / turn * Math.PI * 2, sc = (f.look && f.look.scale) || 1;
      const S = a.move.strike, P = {}; for (const key in S) P[key] = S[key];
      P.sw = Math.PI - th;                                          // the axe WHEELS round his raised fist: up, over forward, down, back...
      P.axeSlide = 42; P.raw = true; a.poseOverride = P;            // (twirled from the MIDDLE of the haft, like a baton - the head never comes down through him)
      axeArc(f, f.x + f.face * 4 * sc, f.y - 124 * sc, th - Math.PI / 2, 36 * sc, 36 * sc);   // (a full circle of light round the fist)
      return false;
    } },
};
// THE AXE SPINS: turn the body round with it (front, side, back, side...) and trail a ring of light round him at hand height
function axeSpinStep(f, a, dt, turns) {
  const m = a.move, turn = m.active / turns, th = a.t / turn * Math.PI * 2, c = Math.cos(th), k = Math.abs(c);
  const S = m.strike, P = {};
  for (const key in S) P[key] = S[key];
  // c > 0: the axe out IN FRONT; c < 0: swung round BEHIND (drawn turned away); |c| small: coming round across his body
  P.armA = [0.75 + 0.65 * k, -0.35 - 0.75 * (1 - k)];
  P.armB = [0.6 + 0.6 * k, -0.6 - 0.5 * (1 - k)];
  P.sw = 0.9 + 0.6 * k;
  P.lean = (S.lean || 0) + 0.12 * Math.sin(th);
  P.axeTwist = 1;                                                     // (the head turned flat, so the BLADES lead the swing - not the flat of it)
  P.raw = true; a.poseOverride = P; a.poseOverride.mirror = c < 0;
  const sc = (f.look && f.look.scale) || 1;
  axeArc(f, f.x, f.y - 66 * sc, th, 70 * sc, 18 * sc);
  if (a.lastHalf !== Math.floor(th / Math.PI)) { a.lastHalf = Math.floor(th / Math.PI); ghosts.push({ fig: figureOf(f), life: 0.12, max: 0.12, color: '#cfd8e6' }); }
}
const cAxeArcs = [];
const mzBlasts = [];                                               // SEVON'S MEGAZORD: the fireballs of its big explosion (see mzExplosion)
const omLogs = [];                                                 // THE OLD MAN's Weave Counter: the log left where he was hit (see omWeave)
function axeArc(f, x, y, th, rx, ry) { cAxeArcs.push({ x, y, th, rx, ry, face: f.face, t: 0, life: 0.14 }); }
// a swing of whatever he's HOLDING: the chainsword's own clips ONLY with the chainsword in his hand - the axe and the POWER
// SWORD get a clean blade swing (the Power Sword used to rev like a chainsaw on every move)
function coltenSwing(f, kind = 'vary', vol = 1) {
  if (coltenSaw(f)) coltenSwordSfx(kind, vol);
  else if (f.colMelee === 'fist' || coltenFist(f)) coltenSwordSfx('fist', vol);
  else { sfx.whoosh(true); sfx.slash(vol); }
}
const coltenAxeSfx = f => { if (!coltenAxe(f)) return false; sfx.whoosh(true); sfx.slash(); return true; };   // (placeholder: COLBY's scythe swing sounds)
let COLTEN_AXE_MOVES = null;
function coltenAxeMoves() {                                          // (his kit with the axe: the same moves, the axe's own J string)
  if (!COLTEN_AXE_MOVES) { COLTEN_AXE_MOVES = { ...COLTEN_MOVES, ...AXE_JAB }; delete COLTEN_AXE_MOVES.jab3; }   // (J string, up J and the running J are the axe's own)
  return COLTEN_AXE_MOVES;
}
// THE HAND FLAMER (gun slot): HOLD K for a stream of fire, like a flamethrower. Anyone in it is CAUGHT - held, burning,
// a little damage every tick - but the flame gets SHORTER and shorter as the tank runs down, and when it's empty he has to
// stop and RELOAD. (Let go and the tank keeps what's left.)
const FLAMER = { fuel: 2.2, reload: 1.3, tick: 0.09, stun: 0.45, range: [80, 310], hit: { dmg: 1.3, base: 28, growth: 0, angle: 35, noStop: true } };
COLTEN_MOVES.flamer = { name: 'Hand Flamer', startup: 0.08, active: 99, endlag: 0.16, landLag: 0.08, bolter: true, flamer: true,
  wind: { ...COLTEN_MOVES.neutralRanged.wind, armB: [1.36, 0.02] }, strike: { ...COLTEN_MOVES.neutralRanged.wind, armB: [1.36, 0.02] },   // (held LOWER - from the hip)
  step(f, a, dt, inp) {
    if (f.flFuel === undefined) f.flFuel = FLAMER.fuel;
    if (a.phase === 'startup' && f.flFuel <= 0) { f.action = { type: 'cReload', t: 0, flamer: true }; return true; }
    if (a.reloadNext && a.phase === 'end' && a.t >= 0.08) { f.action = { type: 'cReload', t: 0, flamer: true }; painTexts.push({ x: f.x, y: f.y - 130, t: 0.5, max: 0.5, text: 'RELOADING', big: false }); return true; }
    if (a.phase !== 'active') return false;
    if (!(inp && inp.spcHeld) || f.flFuel <= 0) { if (f.flFuel <= 0) a.reloadNext = true; a.phase = 'end'; a.t = 0; return true; }
    if (f.ground) f.vx = approach(f.vx, 0, FRICTION * dt * 2); else f.vy = Math.min(f.vy, 90);
    f.flFuel = Math.max(0, f.flFuel - dt); f.muzzleT = 0.05;
    const sc = (f.look && f.look.scale) || 1, F = f.face, k = clamp(f.flFuel / FLAMER.fuel, 0, 1);
    const len = (FLAMER.range[0] + (FLAMER.range[1] - FLAMER.range[0]) * k) * sc, x0 = f.x + F * 74 * sc, y0 = f.y - 72 * sc;   // (lower, out of the hip)
    a.flLen = len;
    // THE STREAM, in LAYERS: it's thrown out a little LOW and the fire curls back UP as it goes (heat rises)
    for (let i = fkRate(90, dt); i--;) {                                 // the white-hot CORE: thin, fast, straight
      const d = Math.random() * len * 0.55;
      fkEmit(x0 + F * d, y0 + (Math.random() - 0.5) * 4, F * (620 + Math.random() * 160), 40 + Math.random() * 50, (3.5 + Math.random() * 2.5) * sc, 0.07 + Math.random() * 0.05);
    }
    for (let i = fkRate(150, dt); i--;) {                                // the orange BODY: widening as it goes, dipping then lifting
      const d = Math.random() * len, w = 6 + d * 0.2;
      fkEmit(x0 + F * d, y0 + (Math.random() - 0.5) * w, F * (420 + Math.random() * 180), 110 + Math.random() * 90, (6 + d * 0.035 + Math.random() * 4) * sc, 0.13 + Math.random() * 0.08);
    }
    for (let i = fkRate(70, dt); i--;) {                                 // the deep-red OUTER flame: bigger, slower, rolling up off the top
      const d = len * (0.3 + Math.random() * 0.75), w = 10 + d * 0.26;
      fkEmit(x0 + F * d, y0 + (Math.random() - 0.5) * w, F * (260 + Math.random() * 140), 60 + Math.random() * 80, (10 + d * 0.04 + Math.random() * 6) * sc, 0.24 + Math.random() * 0.16);
    }
    if (Math.random() < dt * 22) particles.push({ x: x0 + F * len * (0.8 + Math.random() * 0.3), y: y0 - 10 - Math.random() * 20, vx: F * 60, vy: -70 - Math.random() * 60,   // (smoke off the tip)
      life: 0.6, max: 0.6, size: 2 + Math.random() * 2, color: 'rgba(70,64,58,0.35)', type: 'bit', grav: -60 });
    a.tickT = (a.tickT || 0) - dt;
    if (a.tickT <= 0) {                                                 // anyone IN it: caught, burning
      a.tickT = FLAMER.tick;
      for (const B of ultBalls.slice()) { const bx = (B.x - x0) * F; if (bx > -UB.r && bx < len + UB.r && Math.abs(B.y - y0) < 34 + Math.max(0, bx) * 0.22 + UB.r) ubHit(B, f, FLAMER.hit.dmg * powerOf(f), F); }   // (the ULT BALL, in the flames)
      for (const t of fighters) {
        if (t === f || allies(f, t) || t.respawnTimer > 0 || t.out || t.dead || isIntangible(t)) continue;
        const dx = (t.x - x0) * F; if (dx < -16 || dx > len + 16) continue;
        if (Math.abs((t.y - hurtH(t) / 2) - y0) > 34 + Math.max(0, dx) * 0.22 + hurtH(t) * 0.35) continue;
        applyHit(t, FLAMER.hit, F, powerOf(f), t.x, y0, { fighter: f });
        if (!t.flHold || t.flHold.by !== f || time - t.flHold.at > 0.3) t.flHold = { by: f, x: t.x, y: t.y };   // (where the flame first CAUGHT them...)
        t.flHold.at = time;
        if (t.action && t.action.type === 'hitstun') { t.action.dur = Math.max(t.action.dur, t.action.t + FLAMER.stun); t.action.locked = true; t.x = t.flHold.x; t.y = t.flHold.y; t.vx = 0; t.vy = 0; }   // (...is where they STAY while it burns them)
        fkEmit(t.x + (Math.random() - 0.5) * 20, t.y - 30 - Math.random() * 60, (Math.random() - 0.5) * 40, -120, 6 * sc, 0.2);
      }
    }
    return true;
  } };
// THE PLASMA PISTOL (gun slot): HOLD K to charge a ball of blue plasma, let go to fire it - the longer the charge, the bigger
// and harder it hits. Every shot costs ENERGY (the blue bar): a full charge 25%, a quick one much less. Empty = RELOAD. But
// hold it PAST full and it starts to overheat (red, venting)... hold it too long and it BLOWS UP IN HIS HAND: 25% to HIM.
const PLASMA = { energy: 100, full: 25, min: 6, charge: 0.9, overheat: 0.7, selfDmg: 25, reload: 1.5, rest: 1, regen: 14,   // (leave it alone for rest seconds and it gets regen energy back a second - but run it EMPTY and he has to reload)
                 speed: 900, stun: 1.5, stunKeep: 0.5,   // (stunKeep: how much of the launch a FULL charge keeps through its stun - other stuns keep 0.15)
                 low: { dmg: 4, base: 200, growth: 2 }, high: { dmg: 15, base: 600, growth: 7.6 } };
COLTEN_MOVES.plasma = { name: 'Plasma Pistol', startup: 0.06, active: 99, endlag: 0.2, landLag: 0.1, bolter: true, plasma: true,
  wind: COLTEN_MOVES.neutralRanged.wind, strike: COLTEN_MOVES.neutralRanged.strike,
  step(f, a, dt, inp) {
    if (f.plEnergy === undefined) f.plEnergy = PLASMA.energy;
    if (a.phase === 'startup' && f.plEnergy <= 0) { f.action = { type: 'cReload', t: 0, plasma: true }; return true; }
    if (a.reloadNext && a.phase === 'end' && a.t >= 0.1) { f.action = { type: 'cReload', t: 0, plasma: true }; painTexts.push({ x: f.x, y: f.y - 130, t: 0.5, max: 0.5, text: 'RELOADING', big: false }); return true; }
    if (a.phase !== 'active') return false;
    const sc = (f.look && f.look.scale) || 1, F = f.face, mx = f.x + F * 62 * sc, my = f.y - 86 * sc;
    if (f.ground) f.vx = approach(f.vx, 0, FRICTION * dt * 2); else f.vy = Math.min(f.vy, 120);
    a.pc = (a.pc || 0) + dt;
    const k = clamp(a.pc / PLASMA.charge, 0, 1), hot = a.pc > PLASMA.charge;
    f.plCharge = k; f.plHot = hot ? (a.pc - PLASMA.charge) / PLASMA.overheat : 0;
    if (Math.random() < dt * (20 + 60 * k)) {                          // charging: blue sparks sucked into the muzzle
      const an = Math.random() * Math.PI * 2, d = 26;
      particles.push({ x: mx + Math.cos(an) * d, y: my + Math.sin(an) * d, vx: -Math.cos(an) * d * 5, vy: -Math.sin(an) * d * 5, life: 0.2, max: 0.2, size: 2, color: hot ? '#ff4a2a' : '#7fe0ff', type: 'bit', grav: 0 });
    }
    if (k >= 1 && !a.fullCue) { a.fullCue = true; ring(mx, my); sfx.parry(); }
    if (hot && Math.random() < dt * 30) burst(mx, my - 6, ['#dddddd', '#ffffff'], 1, -Math.PI / 2, 0.6, 120, { grav: -200 });   // (venting steam)
    if (a.pc >= PLASMA.charge + PLASMA.overheat) {                     // OVERHEAT: it blows up in his hand
      f.plEnergy = Math.max(0, f.plEnergy - PLASMA.full); f.plCharge = 0; f.plHot = 0;
      f.damage += PLASMA.selfDmg; f.hitFlash = 0.2;
      burst(mx, my, ['#ffffff', '#7fe0ff', '#2a8cff'], 30, 0, Math.PI, 520, { grav: 0 }); ring(mx, my); ring(mx, my);
      shake = Math.max(shake, 14); hitstop = Math.max(hitstop, 0.08); sfx.slam();
      painTexts.push({ x: f.x, y: f.y - 140, t: 0.8, max: 0.8, text: 'OVERHEAT!', big: true });
      f.action = { type: 'hitstun', t: 0, dur: 0.55 }; f.vx = -F * 220; f.vy = -200; f.ground = false;
      return true;
    }
    if (inp && inp.spcHeld) return true;                               // (still charging)
    // ...RELEASE: fire. Bigger + harder the more it's charged - and the energy it costs scales with it
    const cost = PLASMA.min + (PLASMA.full - PLASMA.min) * k;
    f.plEnergy = Math.max(0, f.plEnergy - cost);
    const L = PLASMA.low, H = PLASMA.high;
    spawnShot(f, { x: 64 * sc, y: -86 * sc, vx: PLASMA.speed, vy: 0, r: 9 + 15 * k, dmg: lerp(L.dmg, H.dmg, k), base: lerp(L.base, H.base, k), growth: lerp(L.growth, H.growth, k), angle: 30, life: 1.4 }, 1);
    const b = projectiles[projectiles.length - 1]; b.color = '#4fc8ff'; b.plasma = true; b.trailLen = 10;
    if (k >= 0.98) { b.stun = PLASMA.stun; b.stunKeep = PLASMA.stunKeep; b.stunColor = '#7fe0ff'; }   // (a FULL charge: they're knocked back AND stunned)
    burst(mx, my, ['#ffffff', '#7fe0ff', '#2a8cff'], 8 + Math.round(14 * k), F > 0 ? 0 : Math.PI, 0.5, 420, { grav: 0 });
    f.vx -= F * (80 + 220 * k); shake = Math.max(shake, 4 + 8 * k); f.muzzleT = 0.08; sfx.beam ? sfx.beam(0.4 + 0.4 * k) : sfx.whoosh(true);
    f.plCharge = 0; f.plHot = 0;
    if (f.plEnergy <= 0) a.reloadNext = true;
    a.phase = 'end'; a.t = 0;
    return true;
  } };
function stepColtenReload(f, a, dt) {
  if (a.plasma) {                                                       // (the plasma pistol: a fresh power cell)
    if (f.ground) f.vx = approach(f.vx, 0, FRICTION * dt);
    if (a.t > 0.5 && !a.dropped) { a.dropped = true; particles.push({ x: f.x - f.face * 6, y: f.y - 50, vx: -f.face * 60, vy: -80, life: 0.8, max: 0.8, size: 5, color: '#4fc8ff', type: 'bit', grav: 1400 }); sfx.block(); }
    if (a.t >= PLASMA.reload) { f.plEnergy = PLASMA.energy; f.action = null; sfx.shing ? sfx.shing() : sfx.block(); }
    return;
  }
  if (a.flamer) {                                                       // (the hand flamer: a new tank)
    if (f.ground) f.vx = approach(f.vx, 0, FRICTION * dt);
    if (a.t > 0.45 && !a.dropped) { a.dropped = true; particles.push({ x: f.x - f.face * 6, y: f.y - 50, vx: -f.face * 60, vy: -80, life: 0.8, max: 0.8, size: 6, color: '#5d636b', type: 'bit', grav: 1400 }); sfx.block(); }
    if (a.t >= FLAMER.reload) { f.flFuel = FLAMER.fuel; f.action = null; sfx.shing ? sfx.shing() : sfx.block(); }
    return;
  }
  if (a.sniper) {                                                   // (the .50 cal: a slower, heavier reload)
    if (f.ground) f.vx = approach(f.vx, 0, FRICTION * dt);
    if (a.t > 0.4 && !a.dropped) { a.dropped = true; particles.push({ x: f.x - f.face * 6, y: f.y - 50, vx: -f.face * 60, vy: -80, life: 0.8, max: 0.8, size: 5, color: '#1b1c20', type: 'bit', grav: 1400 }); sfx.block(); }
    if (a.t >= SNIPER50.reload) { f.sRounds = SNIPER50.rounds; f.action = null; sfx.shing ? sfx.shing() : sfx.block(); }
    return;
  }
  if (f.ground) f.vx = approach(f.vx, 0, FRICTION * dt);
  if (a.t > 0.3 && !a.dropped) { a.dropped = true; particles.push({ x: f.x - f.face * 6, y: f.y - 50, vx: -f.face * 60, vy: -80, life: 0.8, max: 0.8, size: 4, color: '#1b1c20', type: 'bit', grav: 1400 }); sfx.block(); }
  if (a.t >= BOLTER.reload) { f.bolts = BOLTER.mag; f.action = null; sfx.shing ? sfx.shing() : sfx.block(); }
}
// DOWN THROW: THE THROAT CRUSH - he lifts them off the floor by the throat, squeezes... and CRUSHES. Then he drops them right
// in front of him (barely any knockback) - a chance to combo.
// SEVON'S DOWN THROW: THE COLLAR FLIP - he grabs them by the collar, springs up and FRONT-FLIPS with them over the top of
// him... and throws them straight DOWN off the end of the flip. On the stage they're bounced off the floor; off the stage
// it's a spike.
const COLLAR_FLIP = { grip: 0.12, flip: 0.38, hop: 760, hit: { dmg: 9, base: 380, growth: 5.6, angle: -76 } };
function stepCollarFlip(f, a, dt) {
  const v = a.victim, C = COLLAR_FLIP; if (!v || !fighters.includes(v) || v.respawnTimer > 0) { f.action = null; return; }
  const sc = (f.look && f.look.scale) || 1;
  if (a.t >= C.grip && !a.hopped) { a.hopped = true; f.vy = -C.hop; f.vx = f.face * 120; f.ground = false; f.y -= 2; sfx.whoosh(true); }
  const k = clamp((a.t - C.grip) / C.flip, 0, 1), th = Math.PI * 0.5 + k * Math.PI * 1.5;   // (round the front of him, over the top, down in front)
  a.flipSpin = f.face * k * Math.PI * 2;
  if (!a.thrown) {
    v.x = f.x + f.face * Math.cos(th - Math.PI / 2) * 44 * sc; v.y = f.y - 46 * sc - Math.sin(th - Math.PI / 2) * 48 * sc + 40 * sc;
    v.vx = f.vx; v.vy = f.vy; v.face = -f.face;
    if (Math.random() < dt * 40) burst(v.x, v.y - 40, SEVON_FIRE || ['#ff7a1a'], 1, 0, Math.PI, 160, { grav: 0 });
  }
  if (k >= 1 && !a.thrown) {                                         // ...and DOWN
    a.thrown = true; v.action = null; v.x = f.x + f.face * 30 * sc; v.y = f.y + 10;
    applyHit(v, C.hit, f.face, powerOf(f), v.x, v.y - 50, { fighter: f });
    flameSlash(f, 30, 0, 8); burst(v.x, v.y - 40, ['#ff7a1a', '#ffd23f', '#ffffff'], 16, Math.PI / 2, 0.8, 520, { grav: 0 });
    shake = Math.max(shake, 10); hitstop = Math.max(hitstop, 0.07); sfx.slam();
  }
  if (a.t >= 0.72 || (a.thrown && f.ground)) f.action = null;
}
function stepThroatCrush(f, a, dt) {
  const v = a.victim; if (!v || !fighters.includes(v) || v.respawnTimer > 0) { f.action = null; return; }
  const sc = (f.look && f.look.scale) || 1;
  f.vx = 0;
  if (a.t < 0.78) { v.x = f.x + f.face * 30 * sc; v.y = f.y - 46 * sc * Math.min(1, a.t / 0.2); v.vx = v.vy = 0; v.face = -f.face; v.ground = false; }
  for (const tk of [0.32, 0.46, 0.6]) if (a.t >= tk && !(a.ticks || (a.ticks = new Set())).has(tk)) {   // the squeeze
    a.ticks.add(tk); v.damage += 2 * powerOf(f); v.hitFlash = 0.08; sfx.hit(0.25); shake = Math.max(shake, 3);
    burst(v.x, v.y - 70, ['#ffffff', '#c4271f'], 4, 0, Math.PI, 200, { grav: 300 });
  }
  if (a.t >= 0.78 && !a.crushed) {                                  // CRUSH - and let go
    a.crushed = true; v.action = null;
    applyHit(v, { dmg: 7, base: 140, growth: 0.8, angle: 70 }, f.face, powerOf(f), v.x, v.y - 60, { fighter: f });
    burst(v.x, v.y - 66, ['#ffffff', '#c4271f', '#ffd23f'], 16, 0, Math.PI, 420, { grav: 200 }); shake = Math.max(shake, 10); hitstop = Math.max(hitstop, 0.08); sfx.slam();
  }
  if (a.t >= 0.92) f.action = null;
}

// DOWN ULTIMATE: AIR SUPPORT - he calls it in on the vox, and a HUGE armoured gunship comes roaring LOW across the stage.
// Its guns shell EVERY part of the stage as it passes (a shell for every stretch of floor), and anyone the hull itself
// runs into is caught on it and DRAGGED along - all the way off the far side, then flung.
const AIRSTRIKE = { call: 0.7, speed: 520, alt: 340, sc: 1.25, slot: 64, blast: 90,
                    hit: { dmg: 8, base: 360, growth: 5, angle: 70, ultHit: true },
                    drag: { every: 0.2, dmg: 1.2 }, fling: { dmg: 10, base: 500, growth: 6.2, angle: 58, ultHit: true } };
const cShips = [];
// (the call-in: sounds/battle/colten-air-support.mp3 - the voice on the vox, cut just before the beat drops)
function playAsSong(f) {
  stopAsSong(f);
  if (!soundOn) return null;
  let el; try { el = new Audio('sounds/battle/colten-air-support.mp3'); } catch (e) { return null; }
  el.preload = 'auto'; el.volume = clamp(settings.master * settings.music * 1.5, 0, 1);
  el.play().catch(() => {});
  const h = { el, at: performance.now() }; f.asSong = h;
  el.addEventListener('ended', () => { if (f.asSong === h) f.asSong = null; }, { once: true });
  return h;
}
function stopAsSong(f) { const h = f && f.asSong; if (!h) return; f.asSong = null; try { h.el && h.el.pause(); } catch (e) {} }
function startColtenAirStrike(f) { if (!f.minion) playAsSong(f); f.action = { type: 'cAirStrike', t: 0 }; f.asPending = true; sfx.shing ? sfx.shing() : sfx.block(); painTexts.push({ x: f.x, y: f.y - 150, t: 1.0, max: 1.0, text: 'REQUESTING AIR SUPPORT!', big: false }); }
function sendColtenShip(f) {
  f.asPending = false;
  const dir = f.face, x0 = dir > 0 ? stageL() - 800 : stageR() + 800;
  cShips.push({ owner: f, x: x0, y: STAGE.y - AIRSTRIKE.alt, dir, power: f.ultPower || 1, nextSlot: 0, flashT: 0, dragged: [],
                A: (f.look && f.look.astartes) || { green: '#2e9a3e', light: '#55c763', dark: '#1d6b28', black: '#151515', gold: '#c98f4a' } });
  shake = Math.max(shake, 6); sfx.whoosh(true);
}
function stepColtenAirStrike(f, a, dt) {
  if (f.ground) f.vx = approach(f.vx, 0, FRICTION * dt);
  if (a.t >= AIRSTRIKE.call && !a.sent) { a.sent = true; sendColtenShip(f); }
  if (a.t >= AIRSTRIKE.call + 0.15) f.action = null;
}
function cShipBox(S) {                                               // the hull's box in the world
  const k = AIRSTRIKE.sc, x1 = S.x + S.dir * 190 * k, x2 = S.x - S.dir * 200 * k;
  return { l: Math.min(x1, x2), r: Math.max(x1, x2), t: S.y - 60 * k, b: S.y + 50 * k };
}
function cShipRelease(S, D, fling) {
  const t = D.t; S.dragged = S.dragged.filter(q => q !== D);
  if (t.action !== D.act) return;                                    // (something else already has them)
  t.action = null; t.cDragged = null;
  if (fling && fighters.includes(t) && t.respawnTimer <= 0) {
    ultHitCtx = true; applyHit(t, AIRSTRIKE.fling, S.dir, S.power, t.x, t.y - 50, { by: S.owner }); ultHitCtx = false;
    burst(t.x, t.y - 50, ['#ffffff', '#ffd23f', '#ff8a1a'], 18, S.dir > 0 ? 0 : Math.PI, 0.8, 560, { grav: 0 }); shake = Math.max(shake, 12); sfx.slam();
  }
}
function updateColtenShips(dt) {
  for (const f of fighters) if (f.asPending && !(f.action && f.action.type === 'cAirStrike')) { if (f.out || f.respawnTimer > 0) f.asPending = false; else sendColtenShip(f); }   // (the call's been made: whatever got him out of it, the gunship still comes)
  for (let i = cAxeArcs.length - 1; i >= 0; i--) if ((cAxeArcs[i].t += dt) > cAxeArcs[i].life) cAxeArcs.splice(i, 1);   // (the POWER AXE's spin trails)
  for (let i = omLogs.length - 1; i >= 0; i--) {                     // (the Old Man's swapped-in LOG: tumbles to the floor, then fades)
    const L = omLogs[i]; L.t += dt;
    if (!L.down) { L.vy += 2600 * dt; L.y += L.vy * dt; L.x += L.vx * dt; L.rot += L.vr * dt;
      if (L.y >= L.floor) { L.y = L.floor; L.down = true; L.rot = Math.round(L.rot / Math.PI) * Math.PI; dust(L.x, L.floor + 8, 6, 1.2); } }
    if (L.t > 1.7) omLogs.splice(i, 1);
  }
  for (let i = cNukes.length - 1; i >= 0; i--) if ((cNukes[i].t += dt) > 3.2) cNukes.splice(i, 1);   // (the nuke's cloud, rising and fading)
  for (let i = cTracers.length - 1; i >= 0; i--) if ((cTracers[i].t += dt) > 0.3) cTracers.splice(i, 1);   // (the .50 cal's tracer lines fading)
  const A = AIRSTRIKE, k = A.sc;
  for (let i = cShips.length - 1; i >= 0; i--) {
    const S = cShips[i], o = S.owner; S.x += S.dir * A.speed * dt; S.flashT = Math.max(0, S.flashT - dt);
    if (Math.random() < dt * 12) shake = Math.max(shake, 4);
    // THE PAYLOAD: right over the middle of the stage, the bomb bay opens and she drops ONE NUKE
    const gunX = S.x + S.dir * 20 * k, midX = (stageL() + stageR()) / 2;
    if (!S.dropped && (S.dir > 0 ? gunX >= midX : gunX <= midX) && fighters.includes(o)) {
      S.dropped = true; S.flashT = 0.15;
      projectiles.push({ owner: o, x: gunX, y: S.y + 50 * k, vx: S.dir * 40, vy: 160, r: 26, trailLen: 12, dmg: 0, base: 0, growth: 0, angle: 70,
                         mult: S.power, life: 6, kind: 'orb', color: '#ffb02e', hit: new Set(), pierce: false, trail: [], grav: 700, cShell: true, nuke: true, ultHit: true });
      sfx.whoosh(true); shake = Math.max(shake, 8);
      painTexts.push({ x: gunX, y: S.y + 120, t: 1.0, max: 1.0, text: 'NUKE INBOUND', big: true, ult: true });
    }
    // THE HULL: anyone it runs into is caught on it
    const B = cShipBox(S);
    for (const t of fighters) {
      if (t === o || allies(o, t) || t.respawnTimer > 0 || t.out || t.dead || t.halo > 0 || isIntangible(t) || t.cDragged || (S.caught && S.caught.has(t))) continue;   // (once per ship)
      if (t.x + t.w / 2 < B.l || t.x - t.w / 2 > B.r || t.y < B.t || t.y - hurtH(t) > B.b) continue;
      const act = { type: 'hitstun', t: 0, dur: 99, locked: true };
      t.action = act; t.cDragged = S; t.ground = false; t.onPlatform = null; (S.caught || (S.caught = new Set())).add(t);
      S.dragged.push({ t, act, off: clamp((t.x - S.x) * S.dir, -150 * k, 150 * k), tick: 0 });
      ultHitCtx = true; applyHit(t, { dmg: 6, base: 0, growth: 0, angle: 0, ultHit: true }, S.dir, S.power, t.x, t.y - 50, { by: o }); ultHitCtx = false;
      t.action = act; t.vx = t.vy = 0;                               // (the hit doesn't knock them off - they're ON it)
      burst(t.x, t.y - 50, ['#ffffff', '#ffd23f'], 14, 0, Math.PI, 420, { grav: 400 }); if (gore) burst(t.x, t.y - 50, BLOOD, 10, 0, Math.PI, 380, { stain: true });
      shake = Math.max(shake, 14); hitstop = Math.max(hitstop, 0.08); sfx.slam();
    }
    for (const D of [...S.dragged]) {                                // ...DRAGGED along under the nose, grinding
      const t = D.t;
      if (!fighters.includes(t) || t.respawnTimer > 0 || t.action !== D.act) { t.cDragged = null; S.dragged = S.dragged.filter(q => q !== D); continue; }
      t.x = S.x + S.dir * 205 * k; t.y = S.y + 44 * k; t.vx = S.dir * A.speed;   // (pinned to the front of the nose) t.vy = 0; t.ground = false; t.face = -S.dir;
      if ((D.tick -= dt) <= 0) {
        D.tick = A.drag.every; t.damage += A.drag.dmg * S.power; t.hitFlash = 0.06;
        burst(t.x, t.y - 60, ['#ffd23f', '#ffffff', '#ff8a1a'], 4, -Math.PI / 2, 1.4, 300, { grav: 700 });
        if (gore && Math.random() < 0.5) burst(t.x, t.y - 50, BLOOD, 3, Math.PI / 2, 1, 200, { stain: true });
      }
      if ((S.dir > 0 && t.x > stageR() + 140) || (S.dir < 0 && t.x < stageL() - 140)) cShipRelease(S, D, true);   // ...and FLUNG, just off the far side
    }
    if ((S.dir > 0 && S.x > stageR() + 1000) || (S.dir < 0 && S.x < stageL() - 1000)) { for (const D of [...S.dragged]) cShipRelease(S, D, true); cShips.splice(i, 1); }
  }
}
// THE NUKE: a white flash, then a fireball that swallows most of the stage, a shockwave, and a mushroom cloud rolling up -
// everyone (not his side) inside it is hurt and LAUNCHED, harder the closer they were to ground zero.
const NUKE = { r: 700, flash: 0.3, hit: { dmg: 32, base: 720, growth: 7.4, ultHit: true, ultFinal: true }, edge: 0.45 };
const cNukes = [];
function nukeBlast(s) {
  const o = s.owner, gx = s.x, gy = Math.min(s.y, STAGE.y);
  cNukes.push({ x: gx, y: gy, t: 0 });
  impactFrame = Math.max(impactFrame, NUKE.flash); impactAt = { x: gx, y: gy - 60, ang: -Math.PI / 2, all: true, focus: false };
  shake = Math.max(shake, 34); hitstop = Math.max(hitstop, 0.2);
  for (let k = 0; k < 4; k++) ring(gx, gy - 40 - k * 30);
  fkFlames(gx, gy - 20, 90, 1.5, 1100); burst(gx, gy - 30, ['#ffffff', '#fff3a8', '#ffd23f', '#ff8a1a'], 70, -Math.PI / 2, 1.6, 1200, { grav: 300 });
  burst(gx, gy, ['#cdb79a', '#806b5a', '#5a4a3a'], 50, -Math.PI / 2, 1.4, 900, { grav: 900 }); dust(gx, gy, 40, 4);
  cracks.push({ x: gx, y: gy, life: 6, max: 6, seed: Math.random() * 1000, size: 3 });
  sfx.slam(); sfx.huge ? sfx.huge() : sfx.slam(); coltenSwordSfx('artillery', 1, 0.6);
  ultHitCtx = true;
  for (const t of fighters) {
    if (t === o || allies(o, t) || t.respawnTimer > 0 || t.out || t.dead || t.halo > 0 || t.cDragged) continue;
    const d = Math.hypot(t.x - gx, (t.y - hurtH(t) / 2) - gy); if (d > NUKE.r) continue;
    const k = 1 - (1 - NUKE.edge) * (d / NUKE.r), side = Math.sign(t.x - gx) || (Math.random() < 0.5 ? 1 : -1);
    applyHit(t, { ...NUKE.hit, dmg: NUKE.hit.dmg * k, base: NUKE.hit.base * k, angle: 50 + 30 * (1 - Math.min(1, Math.abs(t.x - gx) / 260)) }, side, s.mult || 1, t.x, t.y - 50, { by: o });
  }
  ultHitCtx = false;
}
function coltenShellBlast(s) {                                       // a shell goes off: everyone in the blast (not his side)
  if (s.nuke) return nukeBlast(s);
  const o = s.owner, A = AIRSTRIKE;
  fkFlames(s.x, s.y - 10, 34, 1.4, 720); burst(s.x, s.y - 10, ['#ffffff', '#ffd23f', '#5a4a3a'], 30, -Math.PI / 2, 1.2, 760, { grav: 700 });
  burst(s.x, s.y - 30, ['#ffffff', '#fff3a8'], 10, 0, Math.PI, 520, { grav: 0 }); ring(s.x, s.y - 30);
  dust(s.x, Math.min(s.y, STAGE.y), 12, 2.2); ring(s.x, s.y - 10); shake = Math.max(shake, 12); sfx.slam();
  cracks.push({ x: s.x, y: Math.min(s.y, STAGE.y), life: 2.5, max: 2.5, seed: Math.random() * 1000, size: 0.8 });
  ultHitCtx = true;
  for (const t of fighters) {
    if (t === o || allies(o, t) || t.respawnTimer > 0 || t.out || t.dead || t.halo > 0 || isIntangible(t) || t.cDragged) continue;
    if (Math.hypot(t.x - s.x, (t.y - hurtH(t) / 2) - s.y) > A.blast + t.w / 2) continue;
    applyHit(t, A.hit, Math.sign(t.x - s.x) || 1, s.mult || 1, t.x, t.y - 50, { by: o });
  }
  ultHitCtx = false;
}
// THE GUNSHIP (a Stormraven-style assault craft): a heavy armoured wedge in the legion's colours - hazard-striped nose, a
// light panel down its flank, a dorsal cannon, a gun sponson underneath, a big turbine at the back, a swept wing and a tail
function drawColtenShips() {
  for (const L of omLogs) {                                          // THE OLD MAN's log (Weave Counter)
    ctx.save(); ctx.globalAlpha = Math.min(1, (1.7 - L.t) / 0.4); ctx.translate(L.x, L.y); ctx.rotate(L.rot);
    ctx.fillStyle = '#8a5a2b'; ctx.strokeStyle = '#3d2410'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(-30, -9, 60, 18, 8); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#5e3a18'; ctx.lineWidth = 1.5;                  // bark
    for (const [x0, y0, x1] of [[-22, -3, -6], [-2, 3, 16], [8, -4, 22]]) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y0); ctx.stroke(); }
    ctx.fillStyle = '#d9b07a'; ctx.strokeStyle = '#3d2410'; ctx.lineWidth = 2;   // the cut end, with its rings
    ctx.beginPath(); ctx.ellipse(28, 0, 5, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(28, 0, 2.5, 5, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  if (cAxeArcs.length) {                                             // THE POWER AXE's SPIN: a ring of light swept round him
    ctx.save(); ctx.lineCap = 'round';
    for (const A of cAxeArcs) {
      const al = 1 - A.t / A.life;
      ctx.strokeStyle = 'rgba(230,238,246,' + (0.55 * al) + ')'; ctx.lineWidth = 5 * al + 1;
      const a0 = A.face > 0 ? A.th - 0.55 : Math.PI - A.th, a1 = A.face > 0 ? A.th : Math.PI - A.th + 0.55;
      ctx.beginPath(); ctx.ellipse(A.x, A.y, A.rx, A.ry, 0, a0, a1, false); ctx.stroke();
    }
    ctx.restore();
  }
  for (const N of cNukes) {                                          // THE NUKE: fireball -> mushroom cloud
    const t = N.t, fb = Math.min(1, t / 0.35), fade = t > 2 ? Math.max(0, 1 - (t - 2) / 1.2) : 1;
    ctx.save();
    if (t < 1.2) {                                                   // the FIREBALL, swelling over the stage
      const R = NUKE.r * (0.35 + 0.75 * fb), a = t < 0.6 ? 1 : Math.max(0, 1 - (t - 0.6) / 0.6);
      const g = ctx.createRadialGradient(N.x, N.y - 40, 0, N.x, N.y - 40, R);
      g.addColorStop(0, 'rgba(255,255,255,' + a + ')'); g.addColorStop(0.25, 'rgba(255,240,170,' + 0.95 * a + ')'); g.addColorStop(0.6, 'rgba(255,140,30,' + 0.7 * a + ')'); g.addColorStop(1, 'rgba(180,40,10,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(N.x, N.y - 40, R, 0, Math.PI * 2); ctx.fill();
    }
    if (t < 0.9) {                                                   // the SHOCKWAVE ring along the ground
      ctx.globalAlpha = 1 - t / 0.9; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 10 * (1 - t / 0.9) + 2;
      ctx.beginPath(); ctx.ellipse(N.x, N.y, 80 + 1100 * t, 30 + 220 * t, 0, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
    }
    if (t > 0.3) {                                                   // the MUSHROOM CLOUD: a column, and a cap rolling up and out
      const rise = Math.min(1, (t - 0.3) / 1.2), top = N.y - 120 - 380 * rise, capR = 90 + 120 * rise;
      ctx.globalAlpha = 0.85 * fade;
      const sg = ctx.createLinearGradient(0, top, 0, N.y); sg.addColorStop(0, '#ff9a3a'); sg.addColorStop(1, '#7a3a1a');
      ctx.fillStyle = sg; ctx.beginPath(); ctx.moveTo(N.x - 40 - 20 * rise, N.y); ctx.quadraticCurveTo(N.x - 26, (N.y + top) / 2, N.x - 34, top + capR * 0.4);
      ctx.lineTo(N.x + 34, top + capR * 0.4); ctx.quadraticCurveTo(N.x + 26, (N.y + top) / 2, N.x + 40 + 20 * rise, N.y); ctx.closePath(); ctx.fill();
      for (const [dx, dy, rr, col] of [[0, 0, 1, '#ff7a2a'], [-0.55, 0.15, 0.7, '#e2602a'], [0.55, 0.15, 0.7, '#e2602a'], [0, -0.25, 0.75, '#ffb24a'], [-0.3, -0.1, 0.55, '#ffd27a'], [0.3, -0.1, 0.55, '#ffd27a']]) {
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(N.x + dx * capR, top + dy * capR, capR * rr * (0.85 + 0.05 * Math.sin(time * 3 + dx * 5)), 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = 'rgba(60,40,30,' + 0.35 * rise + ')'; ctx.beginPath(); ctx.arc(N.x, top + capR * 0.2, capR * 0.9, 0, Math.PI); ctx.fill();   // (the dark underside of the cap)
    }
    ctx.restore();
  }
  for (const f of fighters) {                                       // THE .50 CAL's LASER SIGHT while he lines the shot up
    const a = f.action; if (!a || a.type !== 'attack' || a.move !== COLTEN_MOVES.sniper || a.phase !== 'startup') continue;
    const sc = (f.look && f.look.scale) || 1, x0 = f.x + f.face * 110 * sc, y = f.y - 80 * sc;
    ctx.save(); ctx.strokeStyle = 'rgba(255,30,30,' + (0.5 + 0.3 * Math.sin(time * 40)) + ')'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + f.face * 3000, y); ctx.stroke(); ctx.restore();
  }
  for (const tr of cTracers) {                                       // THE .50 CAL: a white-hot line straight across the stage
    const k = 1 - tr.t / 0.3; ctx.save(); ctx.globalAlpha = k; ctx.strokeStyle = '#fff3a8'; ctx.lineWidth = 8 * k + 1;
    ctx.beginPath(); ctx.moveTo(tr.x, tr.y); ctx.lineTo(tr.x2, tr.y); ctx.stroke(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(tr.x, tr.y); ctx.lineTo(tr.x2, tr.y); ctx.stroke(); ctx.restore();
  }
  for (const S of cShips) {
    const A = S.A, k = AIRSTRIKE.sc, G0 = A.green || '#2e9a3e', G = shade(G0, 0.8), Dk = A.dark || shade(G0, 0.6), Lt = G0, K = '#0c0d10';
    // (its shadow sweeping over the floor)
    ctx.save(); ctx.globalAlpha = 0.22; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(S.x, STAGE.y + 2, 230 * k, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.save(); ctx.translate(S.x, S.y + Math.sin(time * 3) * 3); ctx.scale(S.dir * k, k);
    ctx.lineJoin = 'round';
    const poly = (pts, fill, stroke, w) => { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = w || 3; ctx.stroke(); } };
    poly([[-150, -40], [-185, -40], [-205, -98], [-178, -98]], Dk, K);                                  // tail fin
    poly([[-60, 28], [-150, 32], [-235, 66], [-110, 56]], Dk, K);                                        // swept wing
    poly([[150, -38], [190, 8], [176, 32], [118, 44], [-150, 34], [-200, 6], [-180, -42], [-60, -54]], G, K, 4);   // THE HULL
    poly([[140, -36], [186, 8], [174, 30], [150, 34], [118, -30]], shade(G, 0.85), K);                  // the armoured glacis (nose)
    ctx.save(); ctx.beginPath(); ctx.moveTo(150, -38); ctx.lineTo(190, 8); ctx.lineTo(182, 16); ctx.lineTo(140, -32); ctx.closePath(); ctx.clip();   // hazard stripes along the nose
    ctx.fillStyle = '#f2c230'; ctx.fillRect(130, -45, 70, 70); ctx.fillStyle = '#111';
    for (let x = 120; x < 200; x += 12) { ctx.beginPath(); ctx.moveTo(x, -45); ctx.lineTo(x + 6, -45); ctx.lineTo(x - 54, 25); ctx.lineTo(x - 60, 25); ctx.closePath(); ctx.fill(); }
    ctx.restore();
    poly([[10, -50], [80, -44], [52, 30], [-14, 32]], Lt, null);                                          // the light flank panel
    ctx.strokeStyle = Dk; ctx.lineWidth = 2;                                                              // (panel lines + rivets)
    for (const x of [-120, -60, 0, 60, 110]) { ctx.beginPath(); ctx.moveTo(x, -48); ctx.lineTo(x - 6, 34); ctx.stroke(); }
    ctx.fillStyle = Dk; for (let x = -170; x < 140; x += 16) { ctx.beginPath(); ctx.arc(x, -38 + (x > 120 ? 6 : 0), 1.6, 0, Math.PI * 2); ctx.fill(); }
    poly([[104, -34], [138, -32], [132, -22], [100, -24]], '#101418', '#000', 1.5);                      // cockpit slit
    ctx.fillStyle = 'rgba(120,220,255,0.35)'; ctx.fillRect(108, -31, 22, 3);
    poly([[-40, -54], [40, -54], [46, -72], [-30, -74]], Dk, K);                                         // dorsal turret...
    poly([[30, -68], [150, -66], [150, -58], [30, -60]], '#26292e', K, 2);                               // ...and its long cannon
    poly([[146, -70], [160, -70], [160, -54], [146, -54]], '#1b1d21', K, 2);
    poly([[-20, 28], [50, 28], [50, 50], [-20, 50]], Dk, K);                                             // the gun sponson underneath
    poly([[10, 46], [32, 46], [38, 66], [16, 66]], '#26292e', K, 2);                                     // (its barrel, pointed down)
    if (S.flashT > 0) { ctx.fillStyle = 'rgba(255,230,140,0.95)'; ctx.beginPath(); ctx.arc(27, 72, 14, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(27, 72, 6, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = K; ctx.beginPath(); ctx.arc(-118, 12, 32, 0, Math.PI * 2); ctx.fill();                 // the big TURBINE
    ctx.fillStyle = '#3a3f46'; ctx.beginPath(); ctx.arc(-118, 12, 27, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1b1d21'; ctx.lineWidth = 2.5;
    for (let r = 0; r < 8; r++) { const a = time * 20 + r * Math.PI / 4; ctx.beginPath(); ctx.moveTo(-118, 12); ctx.lineTo(-118 + Math.cos(a) * 25, 12 + Math.sin(a) * 25); ctx.stroke(); }
    ctx.fillStyle = '#ffb02e'; ctx.beginPath(); ctx.arc(-118, 12, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = A.gold || '#c98f4a';                                                                  // the gold aquila on the flank
    ctx.beginPath(); ctx.moveTo(-60, -14); ctx.lineTo(-84, -22); ctx.lineTo(-78, -12); ctx.lineTo(-60, -8); ctx.lineTo(-42, -12); ctx.lineTo(-36, -22); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(-60, -12, 4, 0, Math.PI * 2); ctx.fill();
    poly([[176, 16], [186, 16], [182, 26], [172, 26]], '#ffe066', null);                                 // (nose lights)
    ctx.restore();
    for (const ey of [-20, 2]) fkEmit(S.x - S.dir * 205 * k, S.y + ey * k, -S.dir * (360 + Math.random() * 220), (Math.random() - 0.5) * 40, 12 + Math.random() * 8, 0.18);   // (the engines)
    fkEmit(S.x - S.dir * 150 * k, S.y + 12 * k, -S.dir * (300 + Math.random() * 160), (Math.random() - 0.5) * 30, 14 + Math.random() * 6, 0.14);
  }
}
// SIDE K: FLAME CROSS SLASH (Cloud's Cross Slash) - a string of greatsword cuts, ONE PER PRESS of side K. Every cut STUNS them
// for a moment and paints one stroke of the kanji 火 (FIRE) in the air beside him; the 4th cut completes it - the kanji
// FLASHES and that last cut hits much harder and launches. The stun only just lasts until the next cut IF he presses
// straight away (or during the cut) - be slow at all and they're free to get out of the way.
const CK = { strokes: 4, slashT: 0.15, hitAt: 0.06, window: 0.45, stun: 0.34, lunge: 320, reach: 80, r: 62, endlag: 0.3,
             hit: { dmg: 2.6, base: 60, growth: 0, angle: 45 }, final: { dmg: 7.5, base: 440, growth: 5.2, angle: 38 } };   // (3.5 a cut, then 10 dmg / 540 + 7.4 before: it was a third of his damage and KOs with the chainsword and the axe)
// 火, stroke by stroke, in a 100 x 100 box: the left dot, the right flick, the long left sweep, then the right sweep
const CK_STROKES = [[[22, 30], [33, 54]], [[78, 28], [66, 52]], [[52, 6], [51, 46], [16, 94]], [[51, 50], [88, 94]]];
const CK_POSES = () => [COLTEN_GANON.jab, COLTEN_GANON.jab2, COLTEN_GANON.counter, COLTEN_GANON.sideGround];
COLTEN_MOVES.sideRanged = { name: 'Cross Slash', startup: 0.05, active: 0.1, endlag: CK.endlag, landLag: 0.12, ckSlash: true,
  wind: COLTEN_GANON.jab.wind, strike: COLTEN_GANON.jab.strike,
  step(f, a, dt) {
    const P = CK_POSES(), sc = (figureOf(f).look.scale || 1);
    if (a.fx === undefined) { a.fx = 'slash'; a.n = 0; a.t = 0; a.phase = 'active'; a.struck = false; f.ck = { n: 0, t: 0, flashT: 0, life: 1 }; f.spcBuf = 0; coltenSwing(f); }
    if (a.fx === 'slash') {
      const Q = P[a.n]; a.poseOverride = lerpPose(Q.wind, Q.strike, easeOut(clamp(a.t / CK.slashT, 0, 1)));
      if (f.ground) f.vx = a.t < CK.hitAt + 0.03 ? f.face * CK.lunge * (f.furyT > 0 ? COLTEN_FURY.ckLunge : 1) : approach(f.vx, 0, FRICTION * dt); else f.vy = Math.min(f.vy, 60);
      if (a.t >= CK.hitAt && !a.struck) {                              // THE CUT - and a stroke of the kanji
        a.struck = true; f.ck.n = a.n + 1; f.ck.t = 0;
        const last = a.n === CK.strokes - 1, g = 's' + a.n;
        fxHit(f, a, f.x + f.face * CK.reach * sc, f.y - 60 * sc, CK.r * sc, last ? CK.final : CK.hit, f.face, g);
        if (f.colMelee !== 'axe' && f.colMelee !== 'psword') for (const t of (a.hitG && a.hitG[g]) || []) if (!t.shielding) addBleed(t, C_BLEED_MAX);   // (every cut: bleed - not with the axe)
        for (const t of (a.hitG && a.hitG[g]) || []) {
          if (!last && t.action && t.action.type === 'hitstun') {        // STUNNED - just long enough for the next cut, if he's quick
            t.action.dur = t.action.t + CK.stun; t.action.locked = true; t.vx = 0; t.vy = t.ground ? 0 : -20;
            for (let k = 0; k < 3; k++) bolt(t.x, t.y - 50, Math.random() * Math.PI * 2, 30, 0.1, '#ff7a1a');
          }
        }
        if (last) {                                                    // 火 COMPLETE: it FLASHES - and this one sends them flying
          f.ck.flashT = 0.6; shake = Math.max(shake, 16); hitstop = Math.max(hitstop, 0.1); sfx.huge ? sfx.huge() : sfx.slam();
          impactFrame = Math.max(impactFrame, 0.07); impactAt = { x: f.x + f.face * CK.reach * sc, y: f.y - 60 * sc, ang: 0, all: false, focus: true };
          burst(f.x + f.face * CK.reach * sc, f.y - 60 * sc, ['#ff5a1a', '#ffb02e', '#ffe066', '#ffffff'], 30, 0, Math.PI, 700, { grav: 0 });
        } else sfx.slash(1.1);
      }
      if (a.t >= CK.slashT) { if (a.n >= CK.strokes - 1) { a.fx = 'end'; a.phase = 'end'; a.t = 0; } else { a.fx = 'wait'; a.t = 0; } }
      return true;
    }
    if (a.fx === 'wait') {                                             // waiting for the next press of side K
      a.poseOverride = P[a.n].strike;
      if (f.ground) f.vx = approach(f.vx, 0, FRICTION * dt); else f.vy = Math.min(f.vy, 120);
      if (f.spcBuf > 0) { f.spcBuf = 0; a.n++; a.fx = 'slash'; a.t = 0; a.struck = false; ghosts.push({ fig: figureOf(f), life: 0.16, max: 0.16, color: '#ff7a1a' }); coltenSwing(f); return true; }
      if (a.t >= CK.window) { a.fx = 'end'; a.phase = 'end'; a.t = 0; }
      return true;
    }
    a.poseOverride = null;
    if (a.t >= CK.endlag) f.action = null;
    return true;
  } };
// DOWN K: FURY. HOLD it to build his FURY meter (he plants the sword and roars - wide open while he does). It also builds on
// its own, slowly, while he's taking damage. FULL: down K sets it off - for a while every move he makes carries him further
// forward with more momentum, hits a bit harder, and his up K recovery climbs much higher. (The meter drains while it lasts.)
const COLTEN_FURY = { max: 100, hold: 28, perDmg: 0.6, dur: 10, power: 1.15, push: 300, lunge: 1.45, rise: 1.35, ckLunge: 1.5 };
const COLTEN_QUAKE = buildKnight({ q: COLTEN_GANON.downRanged }).q;   // (down K without a full MORALE meter: WARLORD'S QUAKE)
COLTEN_MOVES.downRanged = { name: 'Morale', startup: 0, active: 99, endlag: 0.15, landLag: 0.1, cFury: true,
  wind: COLTEN_GANON.downRanged.wind, strike: COLTEN_GANON.downRanged.strike,
  step(f, a, dt, inp) {
    const C = COLTEN_FURY;
    if (a.fx === undefined) {
      a.t = 0; a.phase = 'active';
      if ((f.fury || 0) >= C.max && !(f.furyT > 0)) {                     // SET IT OFF
        a.fx = 'roar'; f.furyT = C.dur; f.fury = C.max; coltenEmperor(f);   // (FOR THE EMPEROR!)
        ultBanner = { t: 1.0, title: 'MORALE', name: 'FOR THE EMPEROR', color: '#ff3a1a', who: f };
        for (let k = 0; k < 3; k++) auraWaves.push({ x: f.x, y: f.y - 60, t: -k * 0.07, dur: 0.5, max: 130 + k * 60, color: k % 2 ? '#ffb02e' : '#ff3a1a' });
        burst(f.x, f.y - 60, ['#ff3a1a', '#ffb02e', '#ffffff'], 40, 0, Math.PI, 760, { grav: 0 }); ring(f.x, f.y - 60);
        shake = Math.max(shake, 16); hitstop = Math.max(hitstop, 0.12); sfx.clash(true); if (sfx.huge) sfx.huge();
        painTexts.push({ x: f.x, y: f.y - 190, t: 1.0, max: 1.0, text: 'MORALE!', big: true, ult: true });
      } else {                                                       // (not full: no charging any more - it's WARLORD'S QUAKE)
        f.action = { type: 'attack', key: 'downRanged', move: COLTEN_QUAKE, btn: 'spc', phase: 'startup', t: 0, charge: 0, mult: 1, hit: new Set(), air: !f.ground, started: time };
        return true;
      }
    }
    if (a.fx === 'roar') {
      a.poseOverride = pose({ lean: -0.35, bob: -14, legA: [0.9, 0.7], legB: [-0.85, 0.3], armA: [2.4, -0.2], armB: [-2.3, -0.2], sw: 2.6 });
      if (f.ground) f.vx = approach(f.vx, 0, FRICTION * dt); else f.vy = Math.min(f.vy, 60);
      if (a.t >= 0.45) f.action = null;
      return true;
    }
    if (a.fx === 'charge') {                                              // HOLDING: sword planted, building it up
      a.poseOverride = pose({ ...COLTEN_GANON.downRanged.strike, lean: 0.2 + Math.sin(a.t * 40) * 0.02 });
      if (f.ground) f.vx = approach(f.vx, 0, FRICTION * dt); else f.vy = Math.min(f.vy, 120);
      const was = f.fury || 0; f.fury = Math.min(C.max, was + C.hold * dt);
      if (Math.random() < dt * 30) burst(f.x + (Math.random() - 0.5) * 60, f.y - Math.random() * 20, ['#ff3a1a', '#ff8a1a', '#ffd23f'], 1, Math.PI / 2, 0.5, 200 + Math.random() * 200, { grav: -200 });
      if (was < C.max && f.fury >= C.max) { ring(f.x, f.y - 60); sfx.parry(); painTexts.push({ x: f.x, y: f.y - 170, t: 0.8, max: 0.8, text: 'FURY READY', big: false }); }
      if (!inp.spcHeld && a.t > 0.12) { a.fx = 'end'; a.phase = 'end'; a.t = 0; }
      return true;
    }
    a.poseOverride = null; a.phase = 'end';
    if (a.t >= 0.15) f.action = null;
    return true;
  } };
// (per frame - from fkAmbient) his FURY: builds slowly while he takes damage; while it's set off, it counts down
function coltenFuryTick(f, dt) {
  if (f.respawnTimer > 0 && typeof FLAMER !== 'undefined') { f.flFuel = FLAMER.fuel; f.plEnergy = PLASMA.energy; }   // (a full flamer tank / power cell every life)
  const plasmaUse = !!(f.action && ((f.action.type === 'attack' && f.action.move && f.action.move.plasma) || (f.action.type === 'cReload' && f.action.plasma)));
  if (!plasmaUse) { f.plCharge = 0; f.plHot = 0; }
  if (f.colGun === 'plasma' && f.plEnergy !== undefined) {              // the PLASMA PISTOL recharges by itself while he's not using it (not from empty: that's a reload)
    f.plIdle = plasmaUse ? 0 : (f.plIdle || 0) + dt;
    if (f.plIdle > PLASMA.rest && f.plEnergy > 0 && f.plEnergy < PLASMA.energy) f.plEnergy = Math.min(PLASMA.energy, f.plEnergy + PLASMA.regen * dt);
  }
  const C = COLTEN_FURY;
  if (f.furyT > 0) {
    f.furyT -= dt; f.fury = C.max * Math.max(0, f.furyT) / C.dur;
    if (Math.random() < dt * 26) burst(f.x + (Math.random() - 0.5) * 50, f.y - 20 - Math.random() * 90, ['#ff3a1a', '#ff8a1a'], 1, Math.PI / 2, 0.6, 160, { grav: -260 });
    if (f.furyT <= 0) { f.furyT = 0; f.fury = 0; painTexts.push({ x: f.x, y: f.y - 150, t: 0.6, max: 0.6, text: 'MORALE SPENT', big: false }); }
  } else {                                                           // MORALE builds from the damage HE DEALS (and his taunt) - not from taking it
    const seen = f.morSeen || (f.morSeen = new Map());
    for (const t of fighters) {
      if (t === f || t.minion && t.owner === f) continue;
      const prev = seen.get(t) ?? t.damage;
      if (t.damage > prev && t.lastHitBy === f && time - (t.lastHitAt ?? -9) < 0.3) {
        const was = f.fury || 0; f.fury = Math.min(C.max, was + (t.damage - prev) * C.perDmg);
        if (was < C.max && f.fury >= C.max) { ring(f.x, f.y - 60); sfx.parry(); }
      }
      seen.set(t, t.damage);
    }
  }
}
// his FURY meter, over his head: red-orange - flashing while it's set off
function drawColtenFury() {
  for (const f of fighters) {
    if (f.char !== 'COLTEN' || f.minion || f.respawnTimer > 0 || clashIsLight(f.action)) continue;
    const sc = (figureOf(f).look.scale || 1), w = 54, h = 6, x = f.x - w / 2, y = f.y - 132 * sc - 18;
    const k = clamp((f.fury || 0) / COLTEN_FURY.max, 0, 1), on = f.furyT > 0, full = k >= 1 && !on;
    ctx.save();
    ctx.fillStyle = 'rgba(20,6,4,0.75)'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = on ? (Math.floor(time * 10) % 2 ? '#ffd23f' : '#ff3a1a') : full ? (Math.floor(time * 6) % 2 ? '#ffffff' : '#ff6a1a') : '#ff4a1a';
    ctx.fillRect(x, y, w * k, h);
    ctx.font = `11px ${MARKER_FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#ffd0b0';
    ctx.fillText(on ? 'MORALE!' : full ? 'MORALE READY' : 'MORALE', f.x, y - 3);
    if (f.colGun === 'flamer' && !f.transformed) {                    // the HAND FLAMER's fuel: an ORANGE bar, draining as he burns it
      const k2 = clamp((f.flFuel ?? FLAMER.fuel) / FLAMER.fuel, 0, 1);
      ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(x, y + h + 3, w, 4); ctx.fillStyle = k2 < 0.25 && Math.floor(time * 8) % 2 ? '#ffd23f' : '#ff8a1a'; ctx.fillRect(x, y + h + 3, w * k2, 4);
    } else if (f.colGun === 'plasma' && !f.transformed) {             // the PLASMA PISTOL's energy: a BLUE bar (and how much this charge will cost)
      const e = f.plEnergy ?? PLASMA.energy, k2 = clamp(e / PLASMA.energy, 0, 1), cost = (f.plCharge || 0) > 0 ? (PLASMA.min + (PLASMA.full - PLASMA.min) * f.plCharge) / PLASMA.energy : 0;
      ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(x, y + h + 3, w, 4); ctx.fillStyle = '#2a8cff'; ctx.fillRect(x, y + h + 3, w * k2, 4);
      if (cost > 0) { ctx.fillStyle = (f.plHot || 0) > 0 ? '#ff4a2a' : '#bff0ff'; ctx.fillRect(x + w * Math.max(0, k2 - cost), y + h + 3, w * Math.min(k2, cost), 4); }
    } else if (f.colGun !== 'none') {
      const bl = f.bolts ?? BOLTER.mag;                                // (the bolter's magazine, under it)
      for (let i = 0; i < BOLTER.mag; i++) { ctx.fillStyle = i < bl ? '#ffd23f' : 'rgba(255,255,255,0.18)'; ctx.fillRect(x + i * 7, y + h + 3, 5, 4); }
    }
    ctx.restore();
  }
}
// THE KANJI 火, Power Rangers Samurai style: BRUSH strokes (fat where the brush presses down, tapering off to a point - the
// long left sweep, the right sweep flaring out at its foot), dark crimson with a burning orange edge, and real FIRE licking
// up off every stroke he's cut. The ones still to come wait as faint shadows; the newest one sweeps itself in. Complete,
// it FLASHES white-gold and the fire roars up - then it all burns away.
// (each stroke: a centre line in a 100 x 100 box, and how wide the brush is along it, 0 -> 1)
const CK_BRUSH = [
  { pts: [[19, 33], [23, 46], [31, 60]], w: t => 6 + 8 * t },                                            // 丶 the left dot (heaviest at its foot)
  { pts: [[81, 28], [76, 41], [66, 57]], w: t => 13 - 9 * t },                                            // 丿 the right flick (presses in, flicks away)
  { pts: [[50, 3], [50, 28], [48, 52], [34, 76], [10, 97]], w: t => t < 0.45 ? 12 : 12 * (1 - (t - 0.45) / 0.55) + 0.8 },   // 丿 the long left sweep
  { pts: [[49, 55], [61, 69], [75, 83], [94, 97]], w: t => t < 0.88 ? 5 + 11 * Math.sin(t / 0.88 * Math.PI / 2) : 16 * (1 - (t - 0.88) / 0.12) + 2 },   // ㇏ the right sweep, flaring at its foot
];
// the brush's outline (as far as `frac` along it): a smooth curve through the points, offset either side by half the width
function ckBrushPoly(st, frac) {
  const P = st.pts, N = 28, c = [];
  const cr = (p0, p1, p2, p3, t) => { const t2 = t * t, t3 = t2 * t;
    return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3); };
  for (let i = 0; i <= N; i++) {
    const u = (i / N) * frac * (P.length - 1), s = Math.min(P.length - 2, Math.floor(u)), t = u - s;
    const a = P[Math.max(0, s - 1)], b = P[s], d = P[s + 1], e = P[Math.min(P.length - 1, s + 2)];
    c.push({ x: cr(a[0], b[0], d[0], e[0], t), y: cr(a[1], b[1], d[1], e[1], t), w: st.w((i / N) * frac) });
  }
  const L = [], R = [];
  for (let i = 0; i < c.length; i++) {
    const q0 = c[Math.max(0, i - 1)], q1 = c[Math.min(c.length - 1, i + 1)];
    let tx = q1.x - q0.x, ty = q1.y - q0.y; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    L.push([c[i].x - ty * c[i].w / 2, c[i].y + tx * c[i].w / 2]); R.push([c[i].x + ty * c[i].w / 2, c[i].y - tx * c[i].w / 2]);
  }
  return { poly: [...L, ...R.reverse()], c };
}
function drawColtenKanji() {
  for (const f of fighters) {
    const K = f.ck; if (!K) continue;
    if (f.respawnTimer > 0) { f.ck = null; continue; }
    K.t += 1 / 60;
    const live = f.action && f.action.type === 'attack' && f.action.move && f.action.move.ckSlash && f.action.fx !== 'end';
    if (K.flashT > 0) K.flashT -= 1 / 60; else if (!live) { K.life -= 1 / 60 * 1.8; if (K.life <= 0) { f.ck = null; continue; } }
    const sc = (figureOf(f).look.scale || 1), S = 84 * sc, fl = Math.max(0, K.flashT) / 0.6, grow = 1 + 0.3 * fl, k = grow * S / 100;
    const cx = f.x - f.face * 92 * sc, cy = f.y - 170 * sc, al = Math.max(0, Math.min(1, K.life));
    const toW = (x, y) => ({ x: cx + (x - 50) * k, y: cy + (y - 50) * k });
    ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k); ctx.translate(-50, -50); ctx.globalAlpha = al;
    const fillPoly = poly => { ctx.beginPath(); ctx.moveTo(poly[0][0], poly[0][1]); for (const q of poly) ctx.lineTo(q[0], q[1]); ctx.closePath(); };
    // (a red-hot glow behind the whole thing once he's started it)
    const g = ctx.createRadialGradient(50, 52, 4, 50, 52, 70); g.addColorStop(0, 'rgba(255,90,20,' + (0.28 + 0.4 * fl) + ')'); g.addColorStop(1, 'rgba(255,40,10,0)');
    ctx.fillStyle = g; ctx.fillRect(-25, -25, 150, 150);
    for (let i = 0; i < CK_BRUSH.length; i++) {
      const st = CK_BRUSH[i], done = i < K.n, frac = !done ? 1 : i === K.n - 1 ? clamp(K.t / 0.1, 0.02, 1) : 1;
      const { poly, c } = ckBrushPoly(st, frac);
      if (!done) { fillPoly(poly); ctx.fillStyle = 'rgba(20,4,2,0.28)'; ctx.fill(); continue; }   // (still to come: a faint shadow)
      // BURNING EDGE: orange fire glowing round the stroke, then the dark crimson ink on top
      ctx.shadowColor = fl > 0 ? '#fff3a8' : '#ff5a12'; ctx.shadowBlur = 14 + 26 * fl;
      fillPoly(poly); ctx.strokeStyle = fl > 0.35 ? '#fff6d0' : '#ff7a1a'; ctx.lineWidth = 4.5 + Math.sin(time * 18 + i) * 1.2; ctx.lineJoin = 'round'; ctx.stroke();
      ctx.shadowBlur = 0;
      const ink = ctx.createLinearGradient(0, 0, 100, 100); ink.addColorStop(0, fl > 0.35 ? '#ffe9a0' : '#5a0c06'); ink.addColorStop(1, fl > 0.35 ? '#ffb02e' : '#2a0402');
      fillPoly(poly); ctx.fillStyle = ink; ctx.fill();
      // real fire licking up off it (more when it's complete)
      if (typeof fkEmit === 'function' && al > 0.2) for (let n = fkRate((fl > 0 ? 160 : 50) * (frac), 1 / 60); n--;) {
        const q = c[Math.floor(Math.random() * c.length)], side = Math.random() < 0.5 ? -1 : 1, w = toW(q.x + side * q.w * 0.4 * Math.random(), q.y - q.w * 0.3);
        fkEmit(w.x, w.y, (Math.random() - 0.5) * 50, -90 - Math.random() * 120, (4 + Math.random() * 4) * sc * (1 + fl), 0.16 + Math.random() * 0.12);
      }
    }
    ctx.restore();
  }
}
// COLBY'S SCYTHE, toned down (he was the strongest character): every scythe move is a bit slower to start and to
// recover, and so is the scythe throw (which also flies a little slower). Colby only - Colten keeps his own speeds.
const COLBY_NERF = { scythe: 1.17, recover: 1.14, throwStart: 1.3, throwRecover: 1.2, throwSpeed: 0.88 };
for (const k in COLBY_MOVES) {
  const m = COLBY_MOVES[k];
  if (!m || typeof m !== 'object' || k === 'counter' || m.aether) continue;
  if (m.throwScythe) { m.startup *= COLBY_NERF.throwStart; m.endlag *= COLBY_NERF.throwRecover; continue; }
  if ((m.strike && m.strike.sc) || (m.wind && m.wind.sc) || m.spinScythe) { m.startup *= COLBY_NERF.scythe; m.endlag *= COLBY_NERF.recover; }
}
// TRANSFORMED: a suit of glowing AURA ARMOR - ultra armor (hits below this launch strength don't flinch him)
// and he takes a bit less knockback from the ones that do
const AURA_ARMOR = { threshold: 900, kb: 0.85, color: '#7dffb0' };

// =====================================================================
//  SEVON - the FLAME HASHIRA. A blue stickman samurai in a white, flame-hemmed haori (Rengoku, Demon Slayer),
//  flaming hair, a katana that burns on every swing - and ODM GEAR (Attack on Titan) on his hips to keep up.
//  J = FLAME BREATHING sword work: quick slashes that chain, burning hits.
//  K: neutral = ODM HOOK (see ODM below): fire the grapple -> K again = REEL IN at them -> K again = LEVI SPIN
//     side    = FIRST FORM: UNKNOWING FIRE - a blazing dash cut
//     up      = SECOND FORM: RISING SCORCHING SUN - a rising slash, his recovery
//     down    = THIRD FORM: BLAZING UNIVERSE - he leaps and brings a huge flaming crescent down in front of him
//  Ultimate: NINTH FORM: RENGOKU - a flurry of flaming slashes, then a giant tiger of fire tears through them
//  "sw" in a pose = the katana's angle (0 = pointing down, PI/2 = straight out in front, PI = straight up)
// =====================================================================
const SEVON_FIRE = ['#ff5a1a', '#ffb02e', '#ffe066', '#e0301e'];
const flameSlash = (f, x, y, n = 10) => burst(f.x + f.face * x, f.y + y, SEVON_FIRE, n, Math.PI / 2, 1.3, 380, { grav: -300 });
const RISE = { vy: 1450, vx: 200, window: 0.55 };   // Sevon's up K: the lift, and how long after it K = Sky Flame Slash
// DUAL KATANAS: hand a swing over to his BACK blade - the back arm takes the striking arm's angles (and the blade its
// angle), while the front arm draws back, its blade held ready behind him for the next hit. So his strings alternate blades.
const backBlade = (pz, restArm = [-0.7, -0.5], restSw = -2.2) => ({ ...pz, armA: restArm, armB: pz.armA, sw: restSw, sw2: pz.sw });
const SEVON_MOVES = {
  counter: STICKMAN_MOVES.counter,
  // ---------- J on the ground: FLAME CUTS (J J J) ----------
  // J J J: FLAME THRUST > RISING FLAME > FLAME CRASH - a fast, long STAB straight out in front, then the katana swept
  // from the floor UP over his head... and, with it up there, brought straight back DOWN. (Faster than Colby's scythe.)
  jab: { name: 'Flame Thrust', startup: 0.04, active: 0.07, endlag: 0.11, combo: 'jab2', lunge: 280, lungeFriction: 0.4,
    hitboxes: [{ x: 42, y: -64, r: 24, dmg: 3, base: 120, growth: 0.5, angle: 35 }, { x: 86, y: -64, r: 24, dmg: 3, base: 120, growth: 0.5, angle: 35 },
               { x: 130, y: -64, r: 24, dmg: 3, base: 120, growth: 0.5, angle: 35 }],          // (one hit - a long, thin reach)
    wind: pose({ lean: -0.2, bob: -8, legA: [0.8, 0.6], legB: [-0.6, 0.2], armA: [0.5, 1.3], armB: [0.4, 1.4], sw: 1.57 }),     // drawn back at the hip, point forward
    strike: pose({ lean: 0.45, bob: -10, legA: [1.0, 0.6], legB: [-0.8, 0.1], armA: [1.57, 0], armB: [1.45, 0.1], sw: 1.57 }),   // run straight through
    fire(f) { flameSlash(f, 100, -64, 6); sfx.slash && sfx.slash(); } },
  jab2: { name: 'Rising Flame', startup: 0.04, active: 0.1, endlag: 0.12, combo: 'jab3', lunge: 200, lungeFriction: 0.4, sweep: true,
    hitboxes: [{ x: 62, y: -28, r: 30, dmg: 3, base: 150, growth: 0.4, angle: 80, from: 0, to: 0.04 },
               { x: 62, y: -84, r: 32, dmg: 3, base: 150, growth: 0.4, angle: 80, from: 0.03, to: 0.07 },
               { x: 28, y: -132, r: 30, dmg: 3, base: 150, growth: 0.4, angle: 80, from: 0.06, to: 0.1 }],
    wind: backBlade(pose({ lean: 0.25, bob: -14, legA: [0.95, 0.8], legB: [-0.6, 0.3], armA: [0.7, 0.2], armB: [0.6, 0.3], sw: 0.6 })),     // (the BACK blade this time) low in front
    strike: backBlade(pose({ lean: -0.15, bob: -4, legA: [0.6, 0.4], legB: [-0.6, 0.2], armA: [2.7, 0.1], armB: [2.5, 0.2], sw: 3.0 })),    // swept up over his head
    fire(f) { flameSlash(f, 50, -90, 7); sfx.slash && sfx.slash(); } },
  jab3: { name: 'Flame Crash', startup: 0.05, active: 0.1, endlag: 0.24, lunge: 300, lungeFriction: 0.4, sweep: true,
    hitboxes: [{ x: 34, y: -130, r: 32, dmg: 6, base: 380, growth: 4.8, angle: 40, from: 0, to: 0.04 },
               { x: 74, y: -80, r: 38, dmg: 6, base: 380, growth: 4.8, angle: 40, from: 0.03, to: 0.07 },
               { x: 80, y: -30, r: 38, dmg: 6, base: 380, growth: 4.8, angle: 40, from: 0.06, to: 0.1 }],
    wind: pose({ lean: -0.15, bob: -4, legA: [0.6, 0.4], legB: [-0.6, 0.2], armA: [2.8, 0.1], armB: [2.4, 0.3], sw: 3.0, sw2: 2.6 }),   // the FRONT blade raised now, the back one still up from the swipe
    strike: pose({ lean: 0.5, bob: -14, legA: [1.0, 0.8], legB: [-0.8, 0.1], armA: [1.2, 0.1], armB: [-0.6, -0.4], sw: 0.95, sw2: -2.2 }),   // front blade brought straight down, back one swept away behind
    fire(f) { flameSlash(f, 70, -50, 14); shake = Math.max(shake, 6); sfx.slash && sfx.slash(); } },
  // ---------- J + direction ----------
  // SIDE J: FLAME DRAW - hold to CHARGE (hand on the hilt, crouched), let go and he BLASTS straight across the stage the
  // way he's facing, drawing the katana as he goes. The longer the charge, the further (and harder) he goes: a tap is a
  // short hop forward, full charge crosses most of the stage. The first one he runs into gets cut and the dash stops there.
  // (On the floor he stops at the ledge; in the air he keeps his height and goes the full way.)
  sideGround: { name: 'Flame Draw', startup: 0.05, active: 0.16, endlag: 0.17, landLag: 0.1, charge: true, quickDraw: true, noClash: true,
    hitboxes: [{ x: 44, y: -58, r: 40, dmg: 9, base: 400, growth: 6, angle: 32, group: 0 },
               { x: 92, y: -58, r: 36, dmg: 9, base: 400, growth: 6, angle: 32, group: 0 },
               { x: 4,  y: -58, r: 34, dmg: 9, base: 400, growth: 6, angle: 32, group: 0 }],   // (one hit; covers his whole body as he flies)
    wind: pose({ lean: 0.2, bob: -16, legA: [1.2, 1.4], legB: [-0.5, 0.6], armA: [-0.8, -0.2], armB: [-0.7, -0.1], sw: 0.3 }),   // hand on the hilt at his hip
    strike: pose({ lean: 0.55, bob: -14, legA: [1.2, 0.7], legB: [-0.9, 0.1], armA: [1.7, 0.1], armB: [-1.2, -0.4], sw: 1.75 }),   // drawn and cut in one motion
    fire(f, mult, cf, a) {
      a.dashV = (240 + 640 * clamp(cf || 0, 0, 1)) / this.active;      // tap = 240px, full charge = 880px
      burst(f.x - f.face * 20, f.y - 40, SEVON_FIRE, 14 + Math.round(16 * (cf || 0)), f.face > 0 ? Math.PI : 0, 0.7, 420, { grav: -200 });
      if ((cf || 0) > 0.6) { ring(f.x, f.y - 55); shake = Math.max(shake, 6); }
      sfx.whoosh(true); sfx.slash && sfx.slash();
    },
    onHit(f, t, a) { if (a && !a.struck) { a.struck = true; f.vx = f.face * 120; flameSlash(f, 70, -58, 14); shake = Math.max(shake, 8); } },
    step(f, a, dt) {
      if (a.phase === 'active' && !a.struck) {                  // THE DASH: dead straight
        f.vx = f.face * (a.dashV || 1000);
        if (!f.ground) f.vy = 0;                                 // (in the air: holds his height)
        if (f.ground && !f.onPlatform) {                         // stops at the ledge instead of running off
          const edge = f.face > 0 ? STAGE.x + STAGE.w - 14 : STAGE.x + 14;
          if ((f.face > 0 && f.x + f.vx * dt > edge) || (f.face < 0 && f.x + f.vx * dt < edge)) { f.x = edge; f.vx = 0; }
        }
        a.ghostT = (a.ghostT || 0) - dt;
        if (a.ghostT <= 0) { a.ghostT = 0.02; ghosts.push({ fig: figureOf(f), life: 0.2, max: 0.2, color: '#ff7a1a' }); }
        if (realRandom() < dt * 70) burst(f.x - f.face * 24, f.y - 30 - realRandom() * 50, SEVON_FIRE, 2, f.face > 0 ? Math.PI : 0, 0.4, 300, { grav: -160 });
        if (f.ground && realRandom() < dt * 40) dust(f.x - f.face * 10, f.y, 2, 1);
      } else if (a.phase === 'end' && !a.braked) { a.braked = true; f.vx *= 0.15; }   // skids to a stop
      return false;
    } },
  upGround: { name: 'Sun Arc', startup: 0.14, active: 0.14, endlag: 0.38, charge: true,
    hitboxes: [{ x: 56, y: -40, r: 34, dmg: 10, base: 400, growth: 6, angle: 85, from: 0, to: 0.06, group: 0 },
               { x: 30, y: -110, r: 42, dmg: 11, base: 420, growth: 6.2, angle: 88, from: 0.05, to: 0.14, group: 0 },
               { x: -30, y: -90, r: 34, dmg: 10, base: 400, growth: 6, angle: 95, from: 0.09, to: 0.14, group: 0 }],
    wind: pose({ lean: 0.3, bob: -14, legA: [0.9, 1.0], legB: [-0.6, 0.4], armA: [0.9, 0.3], armB: [0.8, 0.4], sw: 1.0 }),
    strike: pose({ lean: -0.2, bob: -2, legA: [0.5, 0.3], legB: [-0.5, 0.2], armA: [3.0, 0.1], armB: [2.8, 0.2], sw: 3.1 }),
    fire(f) { flameSlash(f, 30, -110, 14); } },
  // DOWN J: FLAME DIVE - he springs up off the floor, turns over in the air and DIVES back down ahead of himself wrapped in
  // fire, blade first. Whoever's in the way gets driven down with him; when he hits the floor it ERUPTS in a ring of flame.
  downGround: { name: 'Flame Dive', startup: 0.1, active: 0.62, endlag: 0.2, landLag: 0.26, hop: 980, slamLand: true, flameDive: true,
    hitboxes: [{ x: 24, y: 6, r: 38, dmg: 7, base: 300, growth: 3.4, angle: -70, from: 0.16, to: 0.62 },
               { x: 8, y: -40, r: 34, dmg: 6, base: 280, growth: 3, angle: -60, from: 0.16, to: 0.62 }],
    wind: pose({ bob: -22, lean: 0.35, legA: [1.2, 1.5], legB: [-0.6, 1.1], armA: [2.6, 0.3], armB: [2.4, 0.4], sw: 2.9 }),       // coiled, blade raised
    strike: pose({ lean: 0.9, legA: [0.3, 0.6], legB: [-0.3, 0.8], armA: [0.9, 0], armB: [0.8, 0.05], sw: 0.5 }),                // head down, blade leading
    fire(f) { burst(f.x, f.y, SEVON_FIRE, 16, -Math.PI / 2, 0.8, 380, { grav: -300 }); sfx.whoosh(true); },
    step(f, a, dt) {
      if (a.phase !== 'active') return false;
      if (a.t < 0.16) { f.vx = f.face * 380; return false; }                                 // the spring: up and forward...
      if (!a.dived) { a.dived = true; sfx.whoosh(true); sfx.beam(0.35); }
      f.vy = Math.max(f.vy, 1550); f.vx = f.face * 760;                                     // ...and DOWN, blade first
      if (realRandom() < dt * 90) burst(f.x - f.face * 14, f.y - 30 - realRandom() * 30, SEVON_FIRE, 2, -Math.PI / 2 - f.face * 0.6, 0.6, 260, { grav: -300 });
      a.ghostT = (a.ghostT || 0) - dt;
      if (a.ghostT <= 0) { a.ghostT = 0.03; ghosts.push({ fig: figureOf(f), life: 0.14, max: 0.14, color: '#ff7a1a' }); }
      return false;
    },
    onLand(f) {                                                   // THE ERUPTION where he hits the floor
      const cx = f.x + f.face * 20, cy = f.y - 24;
      for (const t of fighters) {
        if (t === f || allies(f, t) || t.respawnTimer > 0 || t.dead) continue;
        if (Math.abs(t.x - cx) < 110 && Math.abs((t.y - 30) - cy) < 70)
          applyHit(t, { dmg: 9, base: 440, growth: 6, angle: 62 }, Math.sign(t.x - f.x) || f.face, powerOf(f), t.x, t.y - 30, { fighter: f });
      }
      for (let k = 0; k < 7; k++) burst(f.x + (k - 3) * 22, f.y - 4, SEVON_FIRE, 10, -Math.PI / 2, 0.5, 560, { grav: -420 });
      ring(cx, f.y - 10); impactFrame = Math.max(impactFrame, 0.06); impactAt = { x: cx, y: f.y - 20, ang: 0, all: false, focus: true, fire: true };
    } },
  dashAttack: { name: 'Burning Draw', startup: 0.08, active: 0.12, endlag: 0.38, lunge: 760, lungeFriction: 0.4,
    hitboxes: [{ x: 74, y: -58, r: 38, dmg: 9, base: 420, growth: 5.4, angle: 38 }, { x: 34, y: -58, r: 30, dmg: 9, base: 420, growth: 5.4, angle: 38 }],
    wind: pose({ lean: 0.2, bob: -16, legA: [1.2, 1.4], legB: [-0.5, 0.6], armA: [-0.8, -0.2], armB: [-0.7, -0.1], sw: 0.3 }),   // hand on the hilt at his hip
    strike: pose({ lean: 0.55, bob: -14, legA: [1.2, 0.7], legB: [-0.9, 0.1], armA: [1.7, 0.1], armB: [-1.2, -0.4], sw: 1.75 }),   // drawn and cut in one motion
    fire(f) { flameSlash(f, 60, -58, 14); sfx.whoosh(true); } },
  // ---------- J in the air ----------
  // AIR J: LEVI SPIN - the spin from the end of his ODM combo, right where he is in the air: he whirls with the katana held
  // out, a ring of blade-light round him, cutting everything around him over and over - the last cut sends them flying.
  // (In TOTAL CONCENTRATION the spin throws off a whirl of flame.)
  nair: { name: 'Levi Spin', startup: 0.06, active: 0.32, endlag: 0.16, landLag: 0.12, flip: true, flipTurns: 4, leviSpin: true,
    hitboxes: [0, 1, 2, 3].map(i => ({ x: 0, y: -50, r: 78, dmg: 2, base: 60, growth: 0, angle: 70, noStop: true, from: i * 0.06, to: i * 0.06 + 0.05, group: i }))
      .concat([{ x: 0, y: -50, r: 82, dmg: 5.5, base: 440, growth: 5.8, angle: 45, from: 0.26, to: 0.32, group: 4 }]),
    wind: pose({ lean: 0.2, legA: [0.9, 1.4], legB: [0.4, 1.2], armA: [1.2, 0.1], armB: [1.1, 0.2], sw: 1.3 }),
    strike: pose({ lean: 0.2, legA: [0.9, 1.4], legB: [0.4, 1.2], armA: [1.6, 0], armB: [1.5, 0.05], sw: 1.6 }),
    fire(f, mult, c, a) { a.caught = []; sfx.whoosh(true); sfx.whoosh(false); },
    onHit(f, t, a, h) { if (a && a.caught && h && h.group < 4 && !a.caught.includes(t)) a.caught.push(t); },
    step(f, a, dt) {
      if (a.phase !== 'active') return false;
      f.vy = Math.min(f.vy, 60);                                               // (he hangs in the air while he spins)
      if (a.caught) for (const t of a.caught) {                                // caught in the spin: held right there till the last cut
        if (!fighters.includes(t) || t.respawnTimer > 0 || !t.action || t.action.type !== 'hitstun') continue;
        if (a.t < 0.26) { t.vx = 0; t.vy = 0; t.x = lerp(t.x, f.x + Math.sign(t.x - f.x || f.face) * 44, 0.3); t.y = lerp(t.y, f.y, 0.3); t.action.dur = Math.max(t.action.dur, t.action.t + 0.2); }
      }
      if (realRandom() < dt * 60) ghosts.push({ fig: figureOf(f), life: 0.1, max: 0.1, color: '#9fd8ff' });
      if (f.tc) for (let k = 0; k < 3; k++) {                                       // TOTAL CONCENTRATION: a whirl of flame
        const an = time * 24 + k * 2.1, r = 58 + realRandom() * 10;
        particles.push({ x: f.x + Math.cos(an) * r, y: f.y - 50 + Math.sin(an) * r * 0.75, vx: -Math.sin(an) * 260, vy: Math.cos(an) * 200 - 60,
                         life: 0.25, max: 0.25, size: realRandom() < 0.4 ? 3 : 2, color: SEVON_FIRE[(realRandom() * 4) | 0], type: 'bit', grav: -120 });
      }
      return false;
    } },
  fair: { name: 'Falling Flame', startup: 0.07, active: 0.08, endlag: 0.18, landLag: 0.12,
    hitboxes: [{ x: 66, y: -56, r: 36, dmg: 9, base: 400, growth: 6, angle: 40 }, { x: 30, y: -62, r: 28, dmg: 9, base: 400, growth: 6, angle: 40 }],
    wind: pose({ lean: -0.3, legA: [0.9, 1.6], legB: [0.4, 1.2], armA: [2.8, 0.2], armB: [2.6, 0.3], sw: 2.9 }),
    strike: pose({ lean: 0.4, legA: [0.6, 1.2], legB: [0.2, 0.9], armA: [1.2, 0.05], armB: [1.1, 0.1], sw: 1.0 }),
    fire(f) { flameSlash(f, 60, -56, 10); } },
  bair: { name: 'Reverse Flame', startup: 0.08, active: 0.08, endlag: 0.2, landLag: 0.12,
    hitboxes: [{ x: -66, y: -60, r: 34, dmg: 10, base: 430, growth: 6.8, angle: 145 }, { x: -30, y: -60, r: 28, dmg: 10, base: 430, growth: 6.8, angle: 145 }],
    wind: backBlade(pose({ lean: 0.2, legA: [0.8, 1.7], legB: [0.4, 1.3], armA: [1.3, -0.3], armB: [1.2, -0.2], sw: 1.4 }), [1.4, 0.2], 1.5),   // (the BACK blade - the front one held out ahead)
    strike: backBlade(pose({ lean: 0.5, legA: [0.6, 1.4], legB: [0.2, 1.1], armA: [-1.5, -0.2], armB: [-1.4, -0.1], sw: -1.5 }), [1.4, 0.2], 1.5),
    fire(f) { flameSlash(f, -60, -60, 10); } },
  uair: { name: 'Sky Flame', startup: 0.06, active: 0.1, endlag: 0.16, landLag: 0.1,
    hitboxes: [{ x: 10, y: -118, r: 38, dmg: 8, base: 360, growth: 5.4, angle: 88 }, { x: 30, y: -86, r: 30, dmg: 8, base: 360, growth: 5.4, angle: 82 }],
    wind: pose({ lean: 0.1, legA: [0.9, 1.6], legB: [0.3, 1.0], armA: [1.2, 0.2], armB: [1.1, 0.3], sw: 1.2 }),
    strike: pose({ lean: -0.2, legA: [0.5, 1.2], legB: [0.1, 0.8], armA: [3.0, 0.05], armB: [2.9, 0.1], sw: 3.1 }),
    fire(f) { flameSlash(f, 10, -118, 10); } },
  // DOWN AIR J: FALLING FLAME WHEEL - the Flame Wheel REVERSED: he flips backwards head over heels, swords out, wrapped in
  // a burning wheel, and DROPS straight down with it. Anyone under him gets cut over and over and dragged down; the last
  // turn spikes. If he hits the floor while still spinning, it ERUPTS round him.
  dair: { name: 'Falling Flame Wheel', startup: 0.06, active: 0.42, endlag: 0.2, landLag: 0.32, spike: true,
    flip: true, flipDir: -1, flipTurns: 3, flameWheel: true, slamLand: true, fastFall: true,
    hitboxes: [0, 1, 2, 3].map(i => ({ x: 0, y: -40, r: 64, dmg: 2.5, base: 90, growth: 0, angle: -80, noStop: true, from: i * 0.08, to: i * 0.08 + 0.07, group: i }))
      .concat([{ x: 0, y: -30, r: 70, dmg: 6, base: 420, growth: 5.6, angle: -82, from: 0.34, to: 0.42, group: 4 }]),
    wind: pose({ lean: -0.15, legA: [1.0, 1.7], legB: [0.6, 1.5], armA: [2.8, 0.2], armB: [2.6, 0.3], sw: 3.14 }),   // blade raised
    strike: pose({ lean: 0.2, legA: [0.9, 1.4], legB: [0.4, 1.2], armA: [1.6, 0], armB: [1.5, 0.05], sw: 1.6 }),      // tucked, swords straight out
    fire(f) { f.vy = Math.max(f.vy, 1400); f.vx *= 0.25; burst(f.x, f.y - 50, SEVON_FIRE, 22, 0, Math.PI, 520, { grav: -260 }); sfx.whoosh(true); sfx.slash && sfx.slash(); },
    step(f, a, dt) {
      if (a.phase === 'active') {
        if (!f.ground) { f.vy = Math.max(f.vy, 1500); f.vx *= Math.pow(0.02, dt); }   // straight DOWN, all momentum
        for (let k = 0; k < 2; k++) {                              // fire flung off the rim of the wheel
          const an = realRandom() * Math.PI * 2;
          particles.push({ x: f.x + Math.cos(an) * 62, y: f.y - 50 + Math.sin(an) * 62, vx: Math.sin(an) * 240 * f.face, vy: -Math.cos(an) * 240 - 160,
                           life: 0.28, max: 0.28, size: realRandom() < 0.4 ? 3 : 2, color: SEVON_FIRE[(realRandom() * 4) | 0], type: 'bit', grav: -300 });
        }
        a.ghostT = (a.ghostT || 0) - dt;
        if (a.ghostT <= 0) { a.ghostT = 0.035; ghosts.push({ fig: figureOf(f), life: 0.14, max: 0.14, color: '#ff7a1a' }); }
      } else if (a.phase === 'end' && !a.slowed) { a.slowed = true; f.vy = Math.min(f.vy, 600); }   // (spin over: back to a normal fall)
      return false;
    },
    onLand(f, a) {                                                // hit the floor mid-spin: the wheel ERUPTS
      if (a.phase !== 'active' && a.phase !== 'startup') return;
      const cx = f.x, cy = f.y - 24;
      for (const t of fighters) {
        if (t === f || allies(f, t) || t.respawnTimer > 0 || t.dead) continue;
        if (Math.abs(t.x - cx) < 100 && Math.abs((t.y - 30) - cy) < 70)
          applyHit(t, { dmg: 6, base: 420, growth: 5.4, angle: 70 }, Math.sign(t.x - f.x) || f.face, powerOf(f), t.x, t.y - 30, { fighter: f });
      }
      for (let k = 0; k < 5; k++) burst(f.x + (k - 2) * 24, f.y - 4, SEVON_FIRE, 9, -Math.PI / 2, 0.5, 520, { grav: -420 });
    } },
  // ---------- K ----------
  // NEUTRAL K: ODM HOOK - see ODM / stepOdm
  neutralRanged: { name: 'ODM Hook', startup: 0.035, active: 0.04, endlag: 0.1, landLag: 0.06, noClash: true,
    wind: pose({ lean: -0.1, bob: -8, legA: [0.75, 0.6], legB: [-0.6, 0.2], armA: [0.4, -0.3], armB: [1.1, -0.9], sw: 2.2 }),   // hand on the trigger at his hip
    strike: pose({ lean: 0.1, bob: -8, legA: [0.75, 0.6], legB: [-0.6, 0.2], armA: [1.5, 0.05], armB: [1.1, -0.9], sw: 2.2 }),
    fire(f) { fireOdmHook(f); } },
  // (his old side K - FIRST FORM: UNKNOWING FIRE, a blazing dash cut - now only the Ninth Form ultimate's lunge uses its poses)
  unknowingFire: { name: 'First Form: Unknowing Fire', startup: 0.12, active: 0.18, endlag: 0.38, landLag: 0.14, lunge: 1500, lungeFriction: 0.22, travel: true,
    hitboxes: [{ x: 60, y: -60, r: 42, dmg: 11, base: 430, growth: 6.4, angle: 36 }, { x: 10, y: -60, r: 36, dmg: 11, base: 430, growth: 6.4, angle: 36 }],
    wind: pose({ lean: 0.3, bob: -22, legA: [1.3, 1.6], legB: [-0.6, 0.9], armA: [-0.7, -0.2], armB: [-0.6, -0.1], sw: 0.2 }),   // low, hand on the hilt
    strike: pose({ lean: 0.7, bob: -14, legA: [1.3, 0.6], legB: [-1.0, 0.2], armA: [1.7, 0], armB: [-1.3, -0.3], sw: 1.7 }),
    fire(f) { if (!f.ground) f.vx = f.face * 1300; f.vy = Math.min(f.vy, 0) * 0.2; sfx.whoosh(true); shake = Math.max(shake, 5); },
    step(f, a, dt) {
      if (a.phase === 'active') {
        if (!f.ground) f.vy = Math.min(f.vy, 40);
        if (Math.random() < dt * 90) burst(f.x - f.face * 20, f.y - 40 - Math.random() * 40, SEVON_FIRE, 2, f.face > 0 ? Math.PI : 0, 0.5, 300, { grav: -200 });   // a trail of fire
        a.ghostT = (a.ghostT || 0) - dt;
        if (a.ghostT <= 0) { a.ghostT = 0.03; ghosts.push({ fig: figureOf(f), life: 0.16, max: 0.16, color: '#ff7a1a' }); }
      }
      return false;
    } },
  // UP K (recovery): FLAME WHEEL - he flips forward head over heels with the katana held straight out, the blade carving a
  // burning WHEEL of fire round him as he climbs up and forward. Anyone it catches is spun up with him (small hits), and the
  // last turn of the wheel launches them. At the top, K = SKY FLAME SLASH (skySlash), as before.
  upRanged: { name: 'Flame Wheel', startup: 0.05, active: 0.36, endlag: 0.2, landLag: 0.32, flip: true, flipTurns: 2, flameWheel: true,
    hitboxes: [0, 1, 2].map(i => ({ x: 0, y: -50, r: 64, dmg: 2.5, base: 120, growth: 0, angle: 80, noStop: true, from: i * 0.09, to: i * 0.09 + 0.08, group: i }))
      .concat([{ x: 10, y: -56, r: 70, dmg: 6, base: 430, growth: 5.6, angle: 70, from: 0.28, to: 0.36, group: 3 }]),
    wind: pose({ lean: 0.35, bob: -18, legA: [1.0, 1.1], legB: [-0.6, 0.6], armA: [0.6, 0.2], armB: [0.5, 0.3], sw: 0.6 }),       // crouched, blade low
    strike: pose({ lean: 0.2, legA: [0.9, 1.4], legB: [0.4, 1.2], armA: [1.6, 0], armB: [1.5, 0.05], sw: 1.6 }),                  // tucked, blade straight out
    fire(f, mult, c, a) {
      a.carry = [];
      if (!f.upSpecialUsed) { f.upSpecialUsed = true; f.vy = -RISE.vy * 0.95; f.vx = f.face * 380; f.ground = false; f.y -= 2; a.air = true; }
      burst(f.x, f.y - 50, SEVON_FIRE, 22, 0, Math.PI, 520, { grav: -260 }); sfx.whoosh(true); sfx.slash && sfx.slash();
    },
    onHit(f, t, a, h) { if (a && a.carry && h && h.group < 3 && t.action && t.action.type === 'hitstun' && !a.carry.includes(t)) a.carry.push(t); },
    step(f, a, dt) {
      if (a.phase === 'active') {
        if (a.carry) for (const t of a.carry) {                    // spun up with him, held in the wheel
          if (!fighters.includes(t) || t.respawnTimer > 0 || !t.action || t.action.type !== 'hitstun') continue;
          t.x = f.x + f.face * 40; t.y = f.y - 6; t.vx = f.vx; t.vy = f.vy;
          t.action.locked = true; t.action.dur = Math.max(t.action.dur, t.action.t + 0.3);
        }
        for (let k = 0; k < 2; k++) {                              // fire flung off the rim of the wheel
          const an = realRandom() * Math.PI * 2;
          particles.push({ x: f.x + Math.cos(an) * 62, y: f.y - 50 + Math.sin(an) * 62, vx: -Math.sin(an) * 240 * f.face, vy: Math.cos(an) * 240 - 80,
                           life: 0.28, max: 0.28, size: realRandom() < 0.4 ? 3 : 2, color: SEVON_FIRE[(realRandom() * 4) | 0], type: 'bit', grav: -200 });
        }
      }
      if (a.phase === 'end' && !a.topped) {                        // the top: let go of them, hanging just above
        a.topped = true; f.riseTop = RISE.window;
        if (a.carry) for (const t of a.carry) if (t.action && t.action.type === 'hitstun') { t.action.locked = false; t.action.dur = Math.max(t.action.dur, t.action.t + 0.3); }
      }
      return false;
    } },
  // ...at the top of it (or just to hold his height): K = SKY FLAME SLASH - a big slash down through the space in front of
  // him that HOLDS him in the air while he does it, and sends whatever he carried up flying
  skySlash: { name: 'Sky Flame Slash', startup: 0.06, active: 0.16, endlag: 0.22, landLag: 0.14, sweep: true, floatWhile: () => true,
    hitboxes: [{ x: 40, y: -112, r: 40, dmg: 8, base: 440, growth: 5.6, angle: 40, from: 0, to: 0.06 },
               { x: 82, y: -64, r: 46, dmg: 8, base: 440, growth: 5.6, angle: 40, from: 0.04, to: 0.12 },
               { x: 62, y: -20, r: 40, dmg: 8, base: 440, growth: 5.6, angle: 40, from: 0.1, to: 0.16 }],
    wind: pose({ lean: -0.3, legA: [0.8, 1.4], legB: [0.3, 1.0], armA: [2.9, 0.2], armB: [2.7, 0.3], sw: 3.1 }),
    strike: pose({ lean: 0.45, legA: [0.9, 1.3], legB: [0.3, 0.9], armA: [1.2, 0.1], armB: [1.05, 0.2], sw: 1.0 }),
    fire(f) { f.riseTop = 0; flameSlash(f, 60, -64, 16); shake = Math.max(shake, 7); sfx.whoosh(true); sfx.slash && sfx.slash(); },
    step(f, a, dt) { f.vy = 0; f.vx *= Math.exp(-dt * 8); return false; } },
  blazingUniverse: { name: 'Third Form: Blazing Universe',     // (his old down K - retired for Total Concentration) startup: 0.14, active: 0.2, endlag: 0.3, landLag: 0.16, hop: 420, charge: true,
    hitboxes: [{ x: 50, y: -90, r: 46, dmg: 8, base: 300, growth: 3, angle: 70, from: 0, to: 0.08, group: 0 },
               { x: 70, y: -30, r: 50, dmg: 13, base: 460, growth: 7, angle: 65, from: 0.06, to: 0.2, group: 0 }],
    wind: pose({ lean: -0.35, bob: -16, legA: [1.0, 1.2], legB: [-0.6, 0.7], armA: [2.9, 0.3], armB: [2.7, 0.4], sw: 3.1 }),
    strike: pose({ lean: 0.55, bob: -10, legA: [1.0, 1.0], legB: [-0.7, 0.4], armA: [1.0, 0.05], armB: [0.9, 0.1], sw: 0.6 }),
    fire(f) { flameSlash(f, 70, -60, 26); shake = Math.max(shake, 8); },
    step(f, a) {
      if (a.phase === 'active' && f.ground && !a.blazed) {            // the crescent hits the floor: a wall of fire
        a.blazed = true;
        for (let k = 0; k < 5; k++) burst(f.x + f.face * (40 + k * 22), f.y - 4, SEVON_FIRE, 10, -Math.PI / 2, 0.6, 520, { grav: -400 });
        dust(f.x + f.face * 60, f.y, 12, 2); shake = Math.max(shake, 10);
      }
      return false;
    } },
};

// ---------------- BATARANG (Sevon, side K) ----------------
// He whips a bat-shaped blade out of his haori: hold any of the 8 directions while he winds up and that's where it goes
// (it starts the way he's facing). It flies STRAIGHT that way at full speed for as long as it can - until it leaves the
// arena. Press side K again while it's still out and it BOOMERANGS back to his hand (instantly, no throw animation),
// cutting anyone on the way out AND on the way back. One out at a time. Trails embers. See spawnBatarang / updateBatarang.
const BATARANG = { speed: 1150, back: 1350, r: 22, catchR: 46, backLife: 4,
  hit:     { dmg: 6, base: 330, growth: 3.4, angle: 40 },
  backHit: { dmg: 4, base: 260, growth: 2.4, angle: 50 } };
SEVON_MOVES.sideRanged = { name: 'Batarang', startup: 0.12, active: 0.06, endlag: 0.2, landLag: 0.1,
  wind: pose({ lean: -0.25, bob: -8, legA: [0.8, 0.6], legB: [-0.6, 0.2], armA: [-1.6, -0.6], armB: [0.6, -0.7], sw: 2.2 }),   // throwing arm cocked back
  strike: pose({ lean: 0.4, bob: -8, legA: [0.9, 0.6], legB: [-0.7, 0.2], armA: [1.7, 0.05], armB: [0.6, -0.7], sw: 2.2 }),   // whipped out
  step(f, a, dt, inp) {                                       // AIM: the last direction held before it flies (8 ways)
    if (!a.recallChecked) {                                   // one already out? this press CALLS IT BACK instead
      a.recallChecked = true;
      const b = projectiles.find(q => q.kind === 'batarang' && q.owner === f);
      if (b) {
        if (b.phase === 'out') { b.phase = 'back'; b.backT = 0; b.hit = new Set(); burst(b.x, b.y, ['#ffffff', '#ff7a1a'], 6, 0, Math.PI * 2, 200, { grav: 0 }); }
        f.action = null; return true;
      }
    }
    if (a.phase === 'startup' || a.phase === 'charge') {
      const ax = inp.dir || 0, ay = inp.up ? -1 : inp.down ? 1 : 0;
      if (ax || ay) { a.ax = ax; a.ay = ay; if (ax) f.face = ax; }
    }
    return false;
  },
  fire(f, mult, c, a) {
    if (projectiles.some(q => q.kind === 'batarang' && q.owner === f)) return;   // (one at a time)
    spawnBatarang(f, a.ax ?? f.face, a.ay ?? 0);
  } };
function spawnBatarang(f, ax, ay) {
  const L = Math.hypot(ax, ay) || 1;
  projectiles.push({ owner: f, kind: 'batarang', x: f.x + f.face * 24, y: f.y - 66, vx: ax / L * BATARANG.speed, vy: ay / L * BATARANG.speed,
                     t: 0, phase: 'out', hit: new Set(), spin: 0, mult: powerOf(f) });
  sfx.whoosh(true);
}
function updateBatarang(s, dt) {                              // returns true when it's gone
  const o = s.owner;
  s.t += dt; s.spin += dt * 30;
  if (!o || o.respawnTimer > 0) return true;
  if (s.phase === 'out') {                                    // straight on, full speed, until it leaves the arena
    s.x += s.vx * dt; s.y += s.vy * dt;
    if (s.x < BLAST.left || s.x > BLAST.right || s.y < BLAST.top || s.y > BLAST.bottom) return true;
  } else {
    s.backT = (s.backT || 0) + dt;
    if (s.backT > BATARANG.backLife) return true;
    const tx = o.x, ty = o.y - 62, dx = tx - s.x, dy = ty - s.y, d = Math.hypot(dx, dy) || 1;
    if (d < BATARANG.catchR) { burst(o.x + o.face * 10, o.y - 62, ['#ffb02e', '#ffffff'], 6, 0, Math.PI, 160, { grav: 0 }); return true; }   // caught
    s.vx = dx / d * BATARANG.back; s.vy = dy / d * BATARANG.back;
    s.x += s.vx * dt; s.y += s.vy * dt;
  }
  if (Math.random() < dt * 40) burst(s.x, s.y, SEVON_FIRE, 1, Math.PI / 2, 1.2, 80, { grav: -200 });   // embers off it
  ubSweep(o, s.x, s.y, BATARANG.r, (s.phase === 'out' ? BATARANG.hit : BATARANG.backHit).dmg * s.mult, Math.sign(s.vx) || o.face, s, s.phase);
  for (const t of fighters) {
    if (t === o || allies(o, t) || s.hit.has(t) || t.respawnTimer > 0 || projPhase(t) || cloneShielded(o, t)) continue;
    if (!circleHitsFighter(s.x, s.y, BATARANG.r, t)) continue;
    s.hit.add(t);
    const h = s.phase === 'out' ? BATARANG.hit : BATARANG.backHit;
    applyHit(t, h, Math.sign(s.vx) || o.face, s.mult, s.x, s.y, { fighter: o });
    burst(s.x, s.y, ['#ffffff', '#ff7a1a'], 8, 0, Math.PI, 360, { grav: 0 });
  }
  return false;
}
function drawBatarang(s) {
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.spin);
  const S = 1.1;
  ctx.beginPath();                                            // the bat: a body with two scalloped wings
  ctx.moveTo(0, -5 * S);
  ctx.lineTo(4 * S, -9 * S); ctx.lineTo(6 * S, -4 * S);
  ctx.quadraticCurveTo(14 * S, -8 * S, 24 * S, -2 * S);
  ctx.quadraticCurveTo(19 * S, 1 * S, 18 * S, 6 * S);
  ctx.quadraticCurveTo(14 * S, 2 * S, 10 * S, 6 * S);
  ctx.quadraticCurveTo(6 * S, 3 * S, 0, 8 * S);
  ctx.quadraticCurveTo(-6 * S, 3 * S, -10 * S, 6 * S);
  ctx.quadraticCurveTo(-14 * S, 2 * S, -18 * S, 6 * S);
  ctx.quadraticCurveTo(-19 * S, 1 * S, -24 * S, -2 * S);
  ctx.quadraticCurveTo(-14 * S, -8 * S, -6 * S, -4 * S);
  ctx.lineTo(-4 * S, -9 * S); ctx.closePath();
  ctx.fillStyle = sketch ? '#222' : '#1c1c22'; ctx.fill();
  if (!sketch) { ctx.strokeStyle = '#ff7a1a'; ctx.lineWidth = 1.6; ctx.stroke(); }
  ctx.restore();
}

// SAMURAI FLOW: his sword moves (and his K forms) can cancel into each other once they land - see the flow check in stepAction
for (const k of ['jab', 'jab2', 'jab3', 'sideGround', 'upGround', 'downGround', 'dashAttack', 'nair', 'fair', 'bair', 'uair', 'dair', 'sideRanged', 'upRanged']) SEVON_MOVES[k].flow = true;
// AIR SIDE J = FLAME DRAW too: charge it IN THE AIR (he hangs there, hand on the hilt) and let go to blast straight across,
// keeping his height
SEVON_MOVES.fair = { ...SEVON_MOVES.sideGround, name: 'Flame Draw (Air)', landLag: 0.1,
  floatWhile: (f, a) => a.phase === 'startup' || a.phase === 'charge' || (a.phase === 'active' && !a.struck) };

// ---------------- TOTAL CONCENTRATION (Sevon, down K) ----------------
// Down K (ground or air) switches it on / off - instant, like Lance's Kaioken. While it's on:
//  - he hits harder, moves faster and his attacks come out quicker
//  - every windup and every hit bursts with flame, and a fiery aura burns round him
//  - but the breathing strains his body: he takes TC.drain % damage every second
// He CAN'T go into it at TC.maxEnter % or more. Out of it, every one of his basic (J) attacks that lands HEALS him
// TC.heal % - so he can fight his way back down under the limit and go into it again.
const TC = { dealt: 1.35, speed: 1.18, startup: 0.85, drain: 3.5, maxEnter: 200, heal: 0.5, color: '#ff7a1a' };   // (+35% damage dealt, but it costs him 3.5% a second)
function tcSpeed(f, k) {                                   // (scales his movement - and his saved pre-transform stats too)
  for (const s of [f.stats, f.baseStats]) if (s) { s.runSpeed *= k; s.airSpeed *= k; }
  if (f.baseStats) f.baseStats = { ...f.baseStats };
  f.stats = { ...f.stats };
}
function toggleTotalConc(f) {
  if (f.minion) return;
  if (f.tc) {                                              // switching it off
    f.tc = false; tcSpeed(f, 1 / TC.speed);
    burst(f.x, f.y - 45, ['#8f8f98', '#ffffff'], 14, 0, Math.PI, 300, { grav: 0 });
    sfx.block();
    return;
  }
  if (f.damage >= TC.maxEnter) {                           // too hurt to focus his breathing
    painTexts.push({ x: f.x, y: f.y - 150, t: 0.8, max: 0.8, text: 'TOO HURT!', big: false });
    burst(f.x, f.y - 60, ['#555555', '#8f8f98'], 10, -Math.PI / 2, 0.8, 200, { grav: -100 });
    sfx.block();
    return;
  }
  f.tc = true; tcSpeed(f, TC.speed);
  if (SHOW_FIGHT_TEXT) ultBanner = { t: 0.9, title: 'BREATH OF FLAME', name: 'TOTAL CONCENTRATION!', color: TC.color, who: f };
  ring(f.x, f.y - 45); ring(f.x, f.y - 20);
  burst(f.x, f.y - 45, SEVON_FIRE, 50, 0, Math.PI, 760, { grav: -300 });
  shake = Math.max(shake, 12); hitstop = Math.max(hitstop, 0.04);
  impactFrame = 0.06; impactAt = { x: f.x, y: f.y - 50, ang: 0, all: false, focus: true, fire: true };
  sfx.parry(); sfx.beam(0.4);
}
function endTotalConc(f) { if (f.tc) { f.tc = false; tcSpeed(f, 1 / TC.speed); } }
// every frame: the strain, and the flames on his windups
function updateTotalConc(f, dt) {
  if (!f.tc) return;
  f.damage += TC.drain * dt;
  const a = f.action;
  if (a && a.type === 'attack' && (a.phase === 'startup' || a.phase === 'charge') && Math.random() < dt * 70) {
    burst(f.x + f.face * (20 + Math.random() * 50), f.y - 40 - Math.random() * 50, SEVON_FIRE, 2, -Math.PI / 2, 0.8, 220, { grav: -320 });
  }
  if (Math.random() < dt * 14) burst(f.x + (Math.random() - 0.5) * 40, f.y - 10, SEVON_FIRE, 1, -Math.PI / 2, 0.4, 160, { grav: -260 });   // embers off him
}
SEVON_MOVES.downRanged = { name: 'Total Concentration', startup: 0.02, active: 0.03, endlag: 0.06,
  wind: pose({ bob: -12, lean: 0.25, legA: [0.9, 1.0], legB: [-0.8, 0.3], armA: [0.6, -0.7], armB: [0.5, -0.8], sw: 2.2 }),    // a deep breath in
  strike: pose({ bob: -8, lean: -0.15, legA: [0.85, 0.6], legB: [-0.7, 0.2], armA: [0.6, -0.7], armB: [0.5, -0.8], sw: 2.4 }),  // ...and the flames roar out
  fire(f) { toggleTotalConc(f); } };

// ---------------- ODM GEAR (Sevon, neutral K) ----------------
// 1. K: the grapple HOOK fires (aimed at whoever's in front of him). If it sticks in someone, they're TETHERED by a
//    steel cable for ODM.dur seconds - he's free to fight as normal while it holds.
// 2. K again (any time while it holds): he fires the gas and REELS HIMSELF IN at them at full speed.
// 3. K again (while reeling, or after): the LEVI SPIN - he whirls at them, blade out, spinning like a saw. While the
//    cable holds it ALWAYS gets to them - the only answers are a last-second SHIELD or a last-second Z VANISH.
// (The cable snaps if he's hit, if it times out, or if they get too far apart.)
const SEVON_PACE = 0.81;   // (how fast his attacks play: 0.9 -> 0.81, another 10% slower)
const ODM = { hookSpeed: 2430, hookLife: 0.45, hookR: 18, dur: 2, maxDist: 900,   // (NERFED again: 1050 -> 900 range, 2.5 -> 2s tether)
              turn: 5.5, missChance: 0,                             // tracking: turn rate (rad/s), and the chance it's fired a hair off and misses
              reel: 3510, reelTime: 0.47, arrive: 80,             // (a SNAPPY reel: yanked in almost instantly)
              spin: 2430, spinTime: 1.0, contact: 62, hits: 4, every: 0.06,
              hookHit: { dmg: 1, base: 60, growth: 0, angle: 30, noStop: true },
              spinHit: { dmg: 1.6, base: 40, growth: 0, angle: 40, noStop: true },
              spinFinal: { dmg: 4, base: 300, growth: 2.8, angle: 45 },   // (was 6 dmg, 480 + 6.2 x damage: it's a combo, not a KO move)
              steel: '#c9ced8' };
const ODM_LEDGE = { reach: 980, hold: 3, sag: 60, reel: 2600 };
// GAS: two canisters on his hips. Every ODM hook he fires IN THE AIR uses one up - two goes, then nothing till he's back
// on the ground (or on a ledge), when they fill again. (The hook that grabs the LEDGE to save him is free.)
const ODM_GAS = { max: 2 };
// TOTAL CONCENTRATION sets the cable ALIGHT: whoever it's hooked into slowly BURNS while it holds (and for a moment after)
const ODM_BURN = { every: 0.45, dmg: 0.7, after: 2.0 };   // falling below the ledge: the hook grabs the LEDGE (then K = reel up onto it)
// off the stage BELOW the ledge (out past it or right under the stage), on a stage that has ledges
const odmLedgeSave = f => !stageDef.pit && !stageDef.tourney && !wideFloor() && !f.ground && f.y > STAGE.y + 10;
function fireOdmHook(f) {
  if (f.minion || f.odmHook || f.odm || f.odmLedge) return;
  f.odmPaid = time - (f.repPaidAt ?? -9) < 0.5;                   // (did this hook already cost a charge, for being spammed?)
  if (odmLedgeSave(f)) {                                         // below the ledge: ALWAYS go for the NEAREST LEDGE (it saves him)
    const dl = Math.hypot(STAGE.x - f.x, STAGE.y - f.y), dr = Math.hypot(STAGE.x + STAGE.w - f.x, STAGE.y - f.y);
    const side = dl <= dr ? -1 : 1, ex = side < 0 ? STAGE.x : STAGE.x + STAGE.w;
    const sx = f.x + (Math.sign(ex - f.x) || 1) * 16, sy = f.y - 52;
    if (Math.hypot(ex - sx, STAGE.y - sy) < ODM_LEDGE.reach) {
      const ang = Math.atan2(STAGE.y - sy, ex - sx);
      f.face = Math.sign(ex - f.x) || f.face;
      f.odmHook = { x: sx, y: sy, vx: Math.cos(ang) * ODM.hookSpeed, vy: Math.sin(ang) * ODM.hookSpeed, life: ODM.hookLife, ledge: side, ex };
      burst(f.x - f.face * 10, f.y - 46, ['#ffffff', '#d8dde6'], 8, f.face > 0 ? Math.PI : 0, 0.5, 300, { grav: 0 });
      sfx.whoosh(false);
      return;
    }
  }
  if (!f.ground) {                                                // GAS: two goes in the air
    if ((f.odmGas ?? ODM_GAS.max) <= 0) {                         // ...empty: just a sputter
      burst(f.x - f.face * 10, f.y - 46, ['#8f8f98', '#cfd3da'], 5, f.face > 0 ? Math.PI : 0, 0.6, 140, { grav: 0 });
      painTexts.push({ x: f.x, y: f.y - 130, t: 0.5, max: 0.5, text: 'NO GAS', big: false });
      sfx.block(); return;
    }
    f.odmGas = (f.odmGas ?? ODM_GAS.max) - 1;
  }
  // aim: the nearest foe ANYWHERE on the stage (he turns to face them) - the hook then HOMES in on them in flight,
  // so it almost always lands... but now and then (ODM.missChance) it's fired a hair off and sails past
  const sx = f.x + f.face * 16, sy = f.y - 52;
  let ang = f.face > 0 ? -0.12 : Math.PI + 0.12;
  const t = fighters.filter(o => !allies(f, o) && o.respawnTimer <= 0 && !o.dead && !(o.poofT > 0) && !(o.minion && o.strikeClone))
    .map(o => ({ o, a: Math.atan2((o.y - 45) - sy, o.x - sx), d: Math.hypot(o.x - sx, o.y - 45 - sy) }))
    .filter(q => q.d < ODM.maxDist)
    .sort((p, q) => (p.o.minion ? 1 : 0) - (q.o.minion ? 1 : 0) || p.d - q.d)[0];   // (real opponents before clones)
  if (t) { ang = t.a; f.face = Math.sign(t.o.x - f.x) || f.face; }
  const miss = !!t && Math.random() < ODM.missChance;
  if (miss) ang += (Math.random() < 0.5 ? -1 : 1) * (0.28 + Math.random() * 0.15);
  f.odmHook = { x: sx, y: sy, vx: Math.cos(ang) * ODM.hookSpeed, vy: Math.sin(ang) * ODM.hookSpeed, life: ODM.hookLife,
                target: t ? t.o : null, homing: !miss };
  burst(f.x - f.face * 10, f.y - 46, ['#ffffff', '#d8dde6'], 8, f.face > 0 ? Math.PI : 0, 0.5, 300, { grav: 0 });   // a puff of gas
  sfx.whoosh(false);
}
function odmBreak(f) {
  if (f.odm && f.odm.t) burst(f.odm.t.x, f.odm.t.y - 45, ['#ffffff', ODM.steel], 6, 0, Math.PI, 260, { grav: 300 });
  f.odm = null;
}
// every frame (Sevon): the hook in flight, and the tether
function updateOdm(f, dt, inp) {
  // K pressed AGAIN during the hook move itself (its wind-up / follow-through): queued - it reels in the moment the hook
  // bites (it used to go into the input buffer, which ran out before the move ended - so the press just vanished)
  const hookMove = f.action && f.action.type === 'attack' && f.action.key === 'neutralRanged';
  if (hookMove && inp && inp.spcTap && !inp.dir && !inp.up && !inp.down && f.action.t > 0) { f.odmQueued = time + 1e-6; f.spcBuf = 0; }
  if (f.odmQueued && (time - f.odmQueued > 0.8 || (!hookMove && !f.odmHook && !f.odm && !f.odmLedge))) f.odmQueued = false;   // (too long ago / the hook never went out, or it missed: nothing to reel)
  if (f.odmQueued && (f.odm || f.odmLedge)) f.spcBuf = Math.max(f.spcBuf || 0, 0.05);   // IT BIT: the queued K goes through as soon as he's free (reel in)
  if (f.ground || f.respawnTimer > 0 || (f.action && f.action.type === 'ledge')) f.odmGas = ODM_GAS.max;   // (canisters refill)
  // THE BURN (Total Concentration): ticks on whoever's on his burning cable, and keeps going a moment after it lets go
  if (f.tc && f.odm && f.odm.t) f.odm.t.odmBurn = { by: f, t: ODM_BURN.after, tick: (f.odm.t.odmBurn && f.odm.t.odmBurn.by === f) ? f.odm.t.odmBurn.tick : ODM_BURN.every };
  for (const t of fighters) {
    const B = t.odmBurn;
    if (!B || B.by !== f) continue;
    if (t.respawnTimer > 0 || t.dead) { t.odmBurn = null; continue; }
    B.t -= dt; B.tick -= dt;
    if (B.tick <= 0) {
      B.tick += ODM_BURN.every;
      const d = ODM_BURN.dmg * powerOf(f);
      t.damage += d; if (!t.transformed && !beingUlted(t)) t.ult = Math.min(ULT_MAX, (t.ult || 0) + d);
      t.hitFlash = Math.max(t.hitFlash || 0, 0.05);
      burst(t.x + (realRandom() - 0.5) * 20, t.y - 30 - realRandom() * 50, SEVON_FIRE, 4, -Math.PI / 2, 0.6, 160, { grav: -320 });
    }
    if (realRandom() < dt * 30) burst(t.x + (realRandom() - 0.5) * 24, t.y - realRandom() * 80, SEVON_FIRE, 1, -Math.PI / 2, 0.4, 120, { grav: -300 });
    if (B.t <= 0) t.odmBurn = null;
  }
  if (f.respawnTimer > 0 || f.out) { f.odmHook = null; f.odm = null; f.odmLedge = null; f.odmQueued = false; f.riseTop = 0; return; }
  f.riseTop = f.ground ? 0 : Math.max(0, (f.riseTop || 0) - dt);   // (the window for Sky Flame Slash)
  const H = f.odmHook;
  if (H && H.ledge) {                                               // the hook flying at the LEDGE
    const tx = H.ex, ty = STAGE.y, ang = Math.atan2(ty - H.y, tx - H.x);
    H.vx = Math.cos(ang) * ODM.hookSpeed; H.vy = Math.sin(ang) * ODM.hookSpeed;
    H.x += H.vx * dt; H.y += H.vy * dt; H.life -= dt;
    if (Math.hypot(tx - H.x, ty - H.y) < 40) {                      // BITES into the corner of the stage
      f.odmLedge = { side: H.ledge, ex: H.ex, time: ODM_LEDGE.hold }; f.odmHook = null;
      burst(tx, ty, ['#ffffff', ODM.steel, '#ffd23f'], 10, 0, Math.PI, 300, { grav: 200 }); sfx.block();
    } else if (H.life <= 0) { f.odmHook = null; f.odmQueued = false; }
  } else if (H) {
    const T = H.target;
    if (H.homing && T && fighters.includes(T) && T.respawnTimer <= 0 && !isIntangible(T)) {   // TRACKING: steers onto them
      const want = Math.atan2((T.y - 45) - H.y, T.x - H.x), cur = Math.atan2(H.vy, H.vx);
      let d = want - cur; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
      const turn = clamp(d, -ODM.turn * dt, ODM.turn * dt), na = cur + turn;
      H.vx = Math.cos(na) * ODM.hookSpeed; H.vy = Math.sin(na) * ODM.hookSpeed;
    } else if (H.homing && T && isIntangible(T)) H.homing = false;   // (a Z vanish shakes it off)
    H.x += H.vx * dt; H.y += H.vy * dt; H.life -= dt;
    let done = H.life <= 0;
    ubSweep(f, H.x, H.y, ODM.hookR, ODM.hookHit.dmg * powerOf(f), Math.sign(H.vx) || f.face, H, 'hook');
    for (const t of fighters) {
      if (done || t === f || allies(f, t) || t.respawnTimer > 0 || t.dead || t.poofT > 0 || isIntangible(t)) continue;
      if (!circleHitsFighter(H.x, H.y, ODM.hookR, t)) continue;
      done = true;
      if (t.shielding) { sfx.block(); burst(H.x, H.y, ['#a8ecff', '#ffffff'], 8, 0, Math.PI, 300, { grav: 200 }); break; }   // bounced off the shield
      applyHit(t, ODM.hookHit, Math.sign(H.vx) || f.face, powerOf(f), H.x, H.y, { fighter: f });
      f.odm = { t, time: ODM.dur };                                 // TETHERED
      burst(H.x, H.y, ['#ffffff', ODM.steel, '#ffd23f'], 10, 0, Math.PI, 360, { grav: 0 });
      sfx.hit(0.5);
    }
    if (H.x < BLAST.left || H.x > BLAST.right || H.y < BLAST.top || H.y > BLAST.bottom) done = true;
    if (done) { f.odmHook = null; if (!f.odm) f.odmQueued = false; }
  }
  const LG = f.odmLedge;
  if (LG) {                                                         // DANGLING from the ledge on the cable
    LG.time -= dt;
    if (LG.time <= 0 || f.ground || (f.action && ['hitstun', 'ledge', 'grabbed', 'thrown', 'ultVictim'].includes(f.action.type))) f.odmLedge = null;
    else if (!(f.action && f.action.type === 'odmLedge')) f.vy = Math.min(f.vy, ODM_LEDGE.sag);   // (the cable holds him - he barely sinks)
  }
  const O = f.odm;
  if (O) {
    const t = O.t, busy = f.action && (f.action.type === 'odmReel' || f.action.type === 'odmSpin');
    if (!busy) O.time -= dt;
    if (O.time <= 0 || !t || t.respawnTimer > 0 || t.dead || !fighters.includes(t) || Math.hypot(t.x - f.x, t.y - f.y) > ODM.maxDist ||
        (f.action && ['hitstun', 'grabbed', 'thrown', 'ultVictim'].includes(f.action.type))) odmBreak(f);   // (grabbed / thrown / caught in an ult: the cable snaps too)
  }
}
// neutral K while tethered: reel in -> Levi spin. Returns true if it used the press.
function odmAdvance(f) {
  if (!f.odm) return false;
  if (f.odm.reeled) startOdmSpin(f); else startOdmReel(f);
  return true;
}
function startOdmReel(f) {
  f.odmQueued = false;
  f.odm.reeled = true;
  f.action = { type: 'odmReel', t: 0 };
  f.ground = false; f.y -= 2;
  burst(f.x - f.face * 12, f.y - 46, ['#ffffff', '#d8dde6'], 14, f.face > 0 ? Math.PI : 0, 0.7, 420, { grav: 0 });
  sfx.whoosh(true);
}
function startOdmSpin(f) {
  // THE FULL COMBO (hook, reel, SPIN) costs a Z vanish charge EVERY time, from the very first one - none left = no spin.
  // (Unless the hook already cost one for being spammed: never charged twice.)
  if (!f.odmPaid) {
    if (!canAirDodge(f)) {
      if (odmLedgeSave(f)) { odmBreak(f); fireOdmHook(f); return; }   // (falling below the ledge: K lets go of them and hooks the LEDGE instead)
      if (!(f.repWarnT > 0)) { painTexts.push({ x: f.x, y: f.y - 130, t: 0.5, max: 0.5, text: 'NO Z CHARGES', big: false }); f.repWarnT = 0.5; sfx.block(); }
      return;
    }
    f.dodgeCount = Math.min(airDodgeMax(f) + FATIGUE_MAX, f.dodgeCount + 1); f.dodgeRecover = DODGE_RECOVER;
    painTexts.push({ x: f.x, y: f.y - 130, t: 0.4, max: 0.4, text: '-1 Z', big: false });
  }
  f.odmPaid = false;
  f.action = { type: 'odmSpin', t: 0, phase: 'fly', n: 0 };
  f.ground = false; f.y -= 2;
  burst(f.x - f.face * 12, f.y - 46, ['#ffffff', '#d8dde6'], 18, f.face > 0 ? Math.PI : 0, 0.8, 520, { grav: 0 });
  sfx.whoosh(true); sfx.whoosh(false);
}
function stepOdm(f, a, dt, inp) {
  if (a.type === 'odmLedge') {                                      // REELED UP to the ledge... and onto it
    const LG = f.odmLedge;
    if (!LG) { f.action = null; return; }
    let hx = LG.ex + LG.side * (f.w / 2 + 3), hy = STAGE.y + hurtH(f) - 14;
    const under = (f.x - LG.ex) * LG.side < f.w / 2 && f.y > STAGE.y + 20;
    if (under) hy = f.y;                                            // (under the stage: out past the edge first...)
    const dx = hx - f.x, dy = hy - f.y, d = Math.hypot(dx, dy) || 1;
    f.vx = dx / d * ODM_LEDGE.reel; f.vy = dy / d * ODM_LEDGE.reel; f.face = -LG.side;
    a.odmPose = pose({ lean: 0.3, bob: 0, legA: [0.5, 0.9], legB: [-0.2, 0.7], armA: [2.6, 0.2], armB: [2.4, 0.3], sw: 2.2 });
    if (Math.random() < dt * 50) burst(f.x, f.y - 46, ['#ffffff', '#d8dde6'], 1, Math.PI / 2, 0.5, 220, { grav: 0 });
    if ((!under && d < 34) || a.t > 0.9) {
      f.odmLedge = null;
      if (fighters.some(o => o !== f && o.action && o.action.type === 'ledge' && o.action.side === LG.side)) { f.action = null; f.vx = f.vy = 0; return; }   // (someone's on it)
      const fresh = !f.ledgeUsed; f.ledgeUsed = true;
      f.action = { type: 'ledge', t: 0, side: LG.side, ex: LG.ex, phase: 'hang', heldUp: false };
      f.vx = f.vy = 0; f.airJumps = AIR_JUMPS; f.airDodges = AIR_DODGES; f.upSpecialUsed = false; f.flyUsed = false; f.shielding = false;
      if (fresh) f.invuln = Math.max(f.invuln || 0, LEDGE.invuln);
      dust(LG.ex, STAGE.y, 4, 0.6); sfx.grab();
    }
    return;
  }
  const O = f.odm, t = O && O.t;
  if (!t) { f.action = { type: 'land', t: 0, dur: 0.2 }; return; }
  // Z VANISH at ANY point while the cable's connected (reeling, spinning, even mid-slashes): he cuts the line and
  // vanishes - the hook's ready to fire again straight away
  if (inp && inp.blockTap) {
    if (a.phase === 'hits' && t.action) t.action.locked = false;
    odmBreak(f); f.action = null; f.dodgeCool = 0;
    if (f.ground) { f.ground = false; f.y -= 2; }
    f.airDodges = Math.max(1, f.airDodges);                     // (always works - it doesn't need a spare dot)
    startDodge(f, inp.dir, inp.down, inp.up);
    return;
  }
  const dx = t.x - f.x, dy = (t.y - 45) - (f.y - 45), d = Math.hypot(dx, dy) || 1;
  const gas = () => { if (Math.random() < dt * 50) burst(f.x - Math.sign(dx || f.face) * 14, f.y - 46, ['#ffffff', '#d8dde6'], 1, dx > 0 ? Math.PI : 0, 0.5, 260, { grav: 0 }); };
  if (a.type === 'odmReel') {                                  // REELING IN at them
    if (inp.spcTap || f.spcBuf > 0) { f.spcBuf = 0; startOdmSpin(f); return; }   // ...straight into the Levi spin
    if ((inp.grabTap || f.grabBuf > 0) && d < 120) { f.vx *= 0.3; f.vy = Math.min(f.vy, 0) * 0.3; startGrab(f); return; }   // ...or GRAB them, once he's close
    f.face = Math.sign(dx) || f.face;
    f.vx = dx / d * ODM.reel; f.vy = dy / d * ODM.reel;
    a.odmPose = pose({ lean: 0.6, bob: 0, legA: [-0.4, 0.5], legB: [-0.8, 0.4], armA: [-1.6, -0.3], armB: [-1.3, -0.3], sw: -1.4 });   // flying in, blade swept back
    gas();
    if (Math.random() < dt * 40) ghosts.push({ fig: figureOf(f), life: 0.14, max: 0.14, color: '#ffffff' });
    if (d < ODM.arrive || a.t >= ODM.reelTime) { f.vx = Math.sign(dx) * 200; f.vy = -180; f.action = null; }   // there: free to attack
    return;
  }
  // THE LEVI SPIN
  if (a.phase === 'fly') {
    f.face = Math.sign(dx) || f.face;
    f.vx = dx / d * ODM.spin; f.vy = dy / d * ODM.spin;
    a.odmPose = { ...pose({ lean: 0.2, bob: 0, legA: [0.9, 1.4], legB: [0.4, 1.2], armA: [1.6, 0], armB: [1.5, 0.05], sw: 1.6, spin: f.face * a.t * 34 }), raw: true };
    gas();
    if (Math.random() < dt * 80) ghosts.push({ fig: figureOf(f), life: 0.12, max: 0.12, color: '#ff7a1a' });
    if (Math.random() < dt * 60) burst(f.x, f.y - 45, SEVON_FIRE, 2, 0, Math.PI, 300, { grav: -200 });
    ubSweep(f, f.x, f.y - 45, ODM.contact, ODM.spinFinal.dmg * powerOf(f), f.face, a, 'spin');
    if (d < ODM.contact) {
      if (isIntangible(t)) {                                   // last-second Z VANISH: straight through them - whiffed
        odmBreak(f); a.phase = 'miss'; a.t0 = a.t; return;
      }
      if (t.shielding) {                                       // last-second SHIELD: he bounces off it
        applyHit(t, ODM.spinFinal, f.face, powerOf(f), t.x, t.y - 50, { fighter: f });
        odmBreak(f); f.vx = -f.face * 320; f.vy = -320;
        f.action = { type: 'land', t: 0, dur: 0.3 }; return;
      }
      a.phase = 'hits'; a.t0 = a.t; f.vx = f.vy = 0;           // CAUGHT IN THE SPIN
      a.tx = t.x; a.ty = t.y;                                  // (where they were caught: they're held right THERE - he comes to them)
      hitstop = Math.max(hitstop, 0.06); shake = Math.max(shake, 8);
    }
    if (a.t >= ODM.spinTime) { odmBreak(f); f.action = { type: 'land', t: 0, dur: 0.3 }; }
    return;
  }
  if (a.phase === 'hits') {                                    // the saw-blade slashes...
    f.vx = f.vy = 0;
    a.odmPose = { ...pose({ lean: 0.2, bob: 0, legA: [0.9, 1.4], legB: [0.4, 1.2], armA: [1.6, 0], armB: [1.5, 0.05], sw: 1.6, spin: f.face * a.t * 40 }), raw: true };
    t.x = a.tx ?? t.x; t.y = a.ty ?? t.y; t.vx = t.vy = 0;          // (held where he caught them - never dragged across to him / off the edge)
    f.x = t.x - f.face * 40; f.y = t.y - 4;                    // ...he's the one locked onto THEM
    if (t.action && t.action.type === 'hitstun') { t.action.locked = true; t.action.dur = Math.max(t.action.dur, t.action.t + 0.2); }
    const T = a.t - a.t0;
    while (a.n < ODM.hits && T >= a.n * ODM.every) {
      a.n++;
      applyHit(t, ODM.spinHit, f.face, powerOf(f), t.x, t.y - 50, { fighter: f });
      slashLine(t.x, t.y - 50, Math.random() * Math.PI, 140, 0.12);
      burst(t.x, t.y - 50, SEVON_FIRE, 8, Math.PI / 2, 1.2, 380, { grav: -250 });
      if (gore) burst(t.x, t.y - 50, BLOOD, 14, realRandom() * Math.PI * 2, Math.PI, 520, { stain: true });   // (a spray of blood off the spinning blades)
    }
    if (T >= ODM.hits * ODM.every) {                           // ...and the last one sends them flying
      if (t.action) t.action.locked = false;
      applyHit(t, ODM.spinFinal, f.face, powerOf(f), t.x, t.y - 50, { fighter: f });
      slashLine(t.x, t.y - 50, -0.4, 300, 0.25);
      burst(t.x, t.y - 50, SEVON_FIRE, 24, 0, Math.PI, 600, { grav: -200 });
      impactFrame = Math.max(impactFrame, 0.08); impactAt = { x: t.x, y: t.y - 50, ang: 0, all: false, focus: true, fire: true };
      odmBreak(f); f.vx = -f.face * 160; f.vy = -380;
      f.action = { type: 'land', t: 0, dur: 0.22 };
    }
    return;
  }
  if (a.phase === 'miss') {                                    // sails past, tumbling
    a.odmPose = { ...pose({ lean: 0.2, legA: [0.9, 1.4], legB: [0.4, 1.2], armA: [1.6, 0], armB: [1.5, 0.05], sw: 1.6, spin: f.face * a.t * 20 }), raw: true };
    if (a.t - a.t0 >= 0.15) { f.vx *= 0.3; f.action = { type: 'flyRecover', t: 0, dur: 0.45 }; }
  }
}
// THE LEVI SPIN, drawn like the anime: he's a blur at the centre of a glowing blue-white RING of blade-light - the two
// blades whipping round so fast they become a spinning disc, seen edge-on along the way he's flying - with a fainter
// echo of it trailing behind, and the edge of the ring flickering as it turns
function drawLeviSpin(f) {
  const a = f.action;
  const airSpin = a && a.type === 'attack' && a.move && a.move.leviSpin && a.phase === 'active';   // (his Levi Spin air J)
  if (!a || (!airSpin && (a.type !== 'odmSpin' || (a.phase !== 'fly' && a.phase !== 'hits')))) return;
  const cx = f.x, cy = f.y - 46;
  const ang = a.phase === 'fly' && (f.vx || f.vy) ? Math.atan2(f.vy, f.vx) : (f.face > 0 ? 0 : Math.PI);
  const big = a.phase === 'hits' ? 1.15 : 1;
  ctx.save();
  const ring = (ox, alpha, s) => {
    ctx.save(); ctx.translate(cx + ox * Math.cos(ang), cy + ox * Math.sin(ang)); ctx.rotate(ang);
    const rx = 20 * s, ry = 64 * s;
    for (const [w, col, al] of [[18, 'rgba(110,190,255,1)', 0.22], [8, 'rgba(160,220,255,1)', 0.7], [3, '#ffffff', 1]]) {
      ctx.globalAlpha = al * alpha; ctx.strokeStyle = sketch ? '#333' : col; ctx.lineWidth = w;
      // (two long arcs with gaps that spin round - it reads as something rotating, not a static ring)
      const r0 = time * 32;
      for (const off of [0, Math.PI]) { ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, r0 + off, r0 + off + Math.PI * 0.82); ctx.stroke(); }
    }
    ctx.restore();
  };
  ring(-34, 0.35, 0.9 * big);                                   // the echo trailing behind
  ring(0, 1, big);
  if (!sketch) {                                                // a soft glow at the heart of it
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 70 * big);
    g.addColorStop(0, 'rgba(220,240,255,0.35)'); g.addColorStop(1, 'rgba(120,190,255,0)');
    ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, 70 * big, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
// the steel cable (and the hook in flight)
// THE FLAME WHEEL (up K): a burning ring round him, turning with his flip - bright at the blade's edge, trailing fire behind it
function drawFlameWheel(f) {
  const a = f.action;
  if (!a || a.type !== 'attack' || !a.move.flameWheel || a.phase !== 'active') return;
  const dir = f.face * (a.move.flipDir || 1), k = clamp(a.t / a.move.active, 0, 1), turn = dir * Math.PI * 2 * (a.move.flipTurns || 2) * k;
  const cx = f.x, cy = f.y - 50, R = 64;
  ctx.save(); ctx.lineCap = 'round';
  for (const [w, col, al] of sketch ? [[3, '#333', 1]] : [[22, '#e0301e', 0.3], [12, '#ff7a1a', 0.6], [6, '#ffb02e', 0.85], [2.5, '#fff3a8', 1]]) {
    ctx.globalAlpha = al; ctx.strokeStyle = col; ctx.lineWidth = w;
    const st = turn - Math.PI / 2;                               // (the bright head of the wheel follows his blade; its tail trails behind)
    ctx.beginPath(); if (dir < 0) ctx.arc(cx, cy, R, st, st + Math.PI * 1.4); else ctx.arc(cx, cy, R, st - Math.PI * 1.4, st); ctx.stroke();
  }
  ctx.restore();
}
function drawOdmCables() {
  for (const f of fighters) {
    if (!f.look || !f.look.odm || f.respawnTimer > 0) continue;
    drawLeviSpin(f);
    drawFlameWheel(f);
    const H = f.odmHook, O = f.odm;
    const end = H ? { x: H.x, y: H.y } : O && O.t ? { x: O.t.x, y: O.t.y - 50 } : f.odmLedge ? { x: f.odmLedge.ex, y: STAGE.y } : null;
    if (!end) continue;
    const sx = f.x + f.face * 6, sy = f.y - 46;
    const sag = (O || f.odmLedge) && !H ? Math.min(40, Math.hypot(end.x - sx, end.y - sy) * 0.06) : 0;
    ctx.save();
    const mx = (sx + end.x) / 2, my = (sy + end.y) / 2 + sag;
    if (f.tc && !sketch) {                                        // TOTAL CONCENTRATION: the cable's ALIGHT
      ctx.lineCap = 'round';
      for (const [w, col, al] of [[9, '#e0301e', 0.3], [5, '#ff7a1a', 0.6], [2.5, '#ffd23f', 0.9]]) {
        ctx.globalAlpha = al * (0.8 + 0.2 * Math.sin(time * 30)); ctx.strokeStyle = col; ctx.lineWidth = w;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(mx, my, end.x, end.y); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      if (realRandom() < 0.7) {                                   // flames licking up off it
        const u = realRandom(), px = (1 - u) * (1 - u) * sx + 2 * (1 - u) * u * mx + u * u * end.x, py = (1 - u) * (1 - u) * sy + 2 * (1 - u) * u * my + u * u * end.y;
        particles.push({ x: px, y: py, vx: (realRandom() - 0.5) * 40, vy: -120 - realRandom() * 120, life: 0.25, max: 0.25, size: 2, color: SEVON_FIRE[(realRandom() * 4) | 0], type: 'bit', grav: -200 });
      }
    }
    ctx.strokeStyle = sketch ? '#333' : f.tc ? '#fff3a8' : ODM.steel; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(mx, my, end.x, end.y); ctx.stroke();
    // the hook: a little steel barb
    const ang = H ? Math.atan2(H.vy, H.vx) : Math.atan2(end.y - sy, end.x - sx);
    ctx.fillStyle = sketch ? '#333' : '#e4e8ef';
    ctx.beginPath();
    ctx.moveTo(end.x + Math.cos(ang) * 9, end.y + Math.sin(ang) * 9);
    ctx.lineTo(end.x + Math.cos(ang + 2.5) * 7, end.y + Math.sin(ang + 2.5) * 7);
    ctx.lineTo(end.x + Math.cos(ang - 2.5) * 7, end.y + Math.sin(ang - 2.5) * 7);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}
// ---- Sevon's look: the flame-hemmed haori, flame hair, the katana, the ODM gear ----
// THE HAORI: a long white cloak that covers most of him - a wide BACK panel (drawn behind his body, flaring out
// behind him as he moves) and a FRONT panel (drawn over his torso and near leg, open a little at the front so a
// strip of his blue body shows). Both have the flame hem.
function haoriHem(bot1, bot2, up, h0) {
  const N = 7;
  for (const [col, h] of [['#ff7a1a', 1], ['#e0301e', 0.55]]) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(bot1.x, bot1.y);
    for (let i = 0; i <= N; i++) {
      const u = i / N, bx = lerp(bot1.x, bot2.x, u), by = lerp(bot1.y, bot2.y, u);
      const tall = (i % 2 ? 15 : 8) * h * h0 + Math.sin(time * 9 + i * 1.7) * 2;
      ctx.lineTo(bx + up.x * tall + (bot2.x - bot1.x) * 0.03, by + up.y * tall);
      ctx.lineTo(lerp(bot1.x, bot2.x, Math.min(1, u + 0.5 / N)), lerp(bot1.y, bot2.y, Math.min(1, u + 0.5 / N)) + up.y * 2);
    }
    ctx.lineTo(bot2.x, bot2.y); ctx.closePath(); ctx.fill();
  }
}
// COLBALIAS - MADARA'S CLOTHES: grey clothes (his body colour) under red Uchiha battle armour - a segmented chest plate,
// a tall flared collar rising behind his neck, an armoured skirt of plates over his hips, white wraps round his shins and
// dark sandals (no coat). (Armour colour: look.madara - a colour, or true = red.)
const MADARA = { armor: '#9b2a20', wrap: '#ecebe6', sandal: '#2a2a2e' };
function drawMadara(hip, shoulder, f, fig, opts, main, layer, pz) {
  const L = fig.look || {}, M = MADARA, tint = opts.tint, sk = sketch;
  const base = typeof L.madara === 'string' ? L.madara : M.armor;
  const armor = tint || (sk ? PAPER : base), dark = tint || (sk ? main : shade(base, 0.6)), lite = tint || (sk ? PAPER : shade(base, 1.25));
  const sway = clamp(-(fig.vx || 0) * 0.02, -20, 20), lift = clamp(-(fig.vy || 0) * 0.012, -12, 14);
  const ux = (shoulder.x - hip.x) / TORSO, uy = (shoulder.y - hip.y) / TORSO, px = -uy * f, py = ux * f;
  const at = (o, up, fw) => ({ x: o.x + ux * up + px * fw, y: o.y + uy * up + py * fw });
  const poly = (pts, fill, edge) => { ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); ctx.closePath();
    ctx.fillStyle = fill; ctx.fill(); if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = sk ? 2 : 1.2; ctx.stroke(); } };
  const band = (a, b) => { if (tint) return; ctx.strokeStyle = dark; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); };
  const w0 = ctx.lineWidth;
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (layer === 'back') {
    // THE COLLAR: tall red plates flaring up behind his neck
    poly([at(shoulder, -1, -3), at(shoulder, 15, -11), at(shoulder, 18, -4), at(shoulder, 4, 3)], armor, dark);
    ctx.restore(); ctx.lineWidth = w0; return;
  }
  if (layer === 'legs') {                                       // shin wraps + sandals, on one leg (pz = that leg's pose)
    const th = pz[0], bend = pz[1], mid = { x: hip.x + Math.sin(th) * LEG_UP * f, y: hip.y + Math.cos(th) * LEG_UP }, a2 = th - bend;
    const end = { x: mid.x + Math.sin(a2) * LEG_LOW * f, y: mid.y + Math.cos(a2) * LEG_LOW };
    const P = k => ({ x: lerp(mid.x, end.x, k), y: lerp(mid.y, end.y, k) });
    const A = P(0.42), B = P(0.82);
    ctx.strokeStyle = tint || (sk ? PAPER : M.wrap); ctx.lineWidth = 8.5; ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke();
    if (!tint && !sk) {
      ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 1;
      const nx = -(B.y - A.y), ny = B.x - A.x, nl = Math.hypot(nx, ny) || 1;
      for (const k of [0.5, 0.6, 0.7, 0.8]) { const c = P(k); ctx.beginPath(); ctx.moveTo(c.x + nx / nl * 4.2, c.y + ny / nl * 4.2 - 1); ctx.lineTo(c.x - nx / nl * 4.2, c.y - ny / nl * 4.2 + 1); ctx.stroke(); }
    }
    ctx.strokeStyle = tint || (sk ? main : M.sandal); ctx.lineWidth = 9.5; ctx.lineCap = 'round';   // the sandal
    const C = P(0.84); ctx.beginPath(); ctx.moveTo(C.x, C.y); ctx.lineTo(end.x, end.y); ctx.stroke();
    ctx.restore(); ctx.lineWidth = w0; return;
  }
  // FRONT: the armoured skirt over his hips, then the chest plate over his torso
  const s1 = at(hip, 3, 10), s2 = at(hip, 3, -11);
  const s3 = { x: hip.x - f * (13 + sway * 0.3), y: hip.y + 17 - lift * 0.3 }, s4 = { x: hip.x + f * (12 + sway * 0.1), y: hip.y + 18 - lift * 0.2 };
  poly([s1, s2, s3, s4], armor, dark);
  for (const k of [0.35, 0.68]) band({ x: lerp(s2.x, s3.x, k), y: lerp(s2.y, s3.y, k) }, { x: lerp(s1.x, s4.x, k), y: lerp(s1.y, s4.y, k) });
  band(at(hip, 3, -1), { x: lerp(s3.x, s4.x, 0.5), y: lerp(s3.y, s4.y, 0.5) });   // (the split between the plates)
  const c1 = at(shoulder, 1, 9), c2 = at(shoulder, 2, -9), c3 = at(hip, 4, -9), c4 = at(hip, 4, 10);
  poly([c1, c2, c3, c4], armor, dark);
  for (const k of [0.25, 0.5, 0.75]) band({ x: lerp(c2.x, c3.x, k), y: lerp(c2.y, c3.y, k) }, { x: lerp(c1.x, c4.x, k), y: lerp(c1.y, c4.y, k) });
  if (!tint && !sk) {                                          // a shine down the front edge + gold studs
    ctx.strokeStyle = lite; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(lerp(c1.x, c2.x, 0.12), lerp(c1.y, c2.y, 0.12)); ctx.lineTo(lerp(c4.x, c3.x, 0.12), lerp(c4.y, c3.y, 0.12)); ctx.stroke();
    ctx.fillStyle = '#d9a640';
    for (const k of [0.25, 0.5, 0.75]) { const qx = lerp(lerp(c1.x, c4.x, k), lerp(c2.x, c3.x, k), 0.5), qy = lerp(lerp(c1.y, c4.y, k), lerp(c2.y, c3.y, k), 0.5); ctx.beginPath(); ctx.arc(qx, qy, 1.2, 0, Math.PI * 2); ctx.fill(); }
  }
  // the shoulder guard on his near shoulder, over the top of the arm
  poly([at(shoulder, 3, 6), at(shoulder, 4, -6), at(shoulder, -7, -8), at(shoulder, -8, 7)], armor, dark);
  band(at(shoulder, -2, -7), at(shoulder, -3, 7));
  ctx.restore(); ctx.lineWidth = w0;
}
// COLBY - ROCK LEE'S CLOTHES: the jumpsuit (his body colour - ivory), orange leg warmers over the shins, blue sandals, the
// red forehead-protector belt round his waist (its metal plate at the front) and a dark holster strapped to his thigh.
const LEE = { warmer: '#f0962e', warmerD: '#c26a14', sandal: '#2f4fa8', belt: '#c8322a', plate: '#b9c0c6', holster: '#2d3a4a', strap: '#c8322a' };   // (the thigh strap: the same red as his belt)
// COLTEN'S TRANSFORMATION: he gets HUGE - every muscle showing, bare-chested (the breastplate, tabard and pauldron come off),
// still himself: his hair, his glasses, his armoured legs and belt. When his ultimate's done he's back to normal.
const COLTEN_BUFF = { scale: 1.14 };
const escLook = l => l._esc || (l._esc = { ...l, body: l.headColor || '#3fae49', muscle: true, detail: shade(l.headColor || '#3fae49', 0.6), scale: COLTEN_BUFF.scale,
                                            auraArmor: false, knight: l.knight ? { ...l.knight, shirtless: true } : null, buffLegs: true });
// (his armour still on his legs: steel greaves over the thigh and shin, a dark knee guard)
function drawBuffLegs(hip, f, opts, pz, K) {
  if (opts.tint || !K) return;
  const steel = sketch ? '#ffffff' : K.steel, dark = sketch ? '#1b1b1b' : K.dark;
  const th = pz[0], bend = pz[1], mid = { x: hip.x + Math.sin(th) * LEG_UP * f, y: hip.y + Math.cos(th) * LEG_UP }, a2 = th - bend;
  const end = { x: mid.x + Math.sin(a2) * LEG_LOW * f, y: mid.y + Math.cos(a2) * LEG_LOW };
  ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = steel; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(hip.x, hip.y); ctx.lineTo(mid.x, mid.y); ctx.lineTo(end.x, end.y); ctx.stroke();
  ctx.fillStyle = dark; ctx.beginPath(); ctx.arc(mid.x, mid.y, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
// HAILIE - after Wraith's anniversary suit: a red hood and top, a gold mask with glowing eyes,
// black leather pants with kneepads and thigh pouches, red boots, a red belt, a cape-tail (the 3D look: see WHO.hailie in 46)
const HL_INK = '#17171b', HL_GOLD = '#f0c62e';
function drawHellcat(hip, shoulder, f, fig, opts, layer, pz) {
  const tint = opts.tint, sk = sketch, col = c => tint || (sk ? '#333333' : c), plain = tint || sk, body = fig.color;
  const w0 = ctx.lineWidth; ctx.save(); ctx.lineCap = 'round';
  if (layer === 'legs') {
    const th = pz[0], bend = pz[1], mid = { x: hip.x + Math.sin(th) * LEG_UP * f, y: hip.y + Math.cos(th) * LEG_UP }, a2 = th - bend;
    const end = { x: mid.x + Math.sin(a2) * LEG_LOW * f, y: mid.y + Math.cos(a2) * LEG_LOW };
    const P = k => ({ x: lerp(mid.x, end.x, k), y: lerp(mid.y, end.y, k) }), T = k => ({ x: lerp(hip.x, mid.x, k), y: lerp(hip.y, mid.y, k) }), seg = (a, b, c, w) => { ctx.strokeStyle = col(c); ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); };
    seg(P(0.4), end, body, 8.5);                                                             // the boots, in her colour...
    seg(hip, mid, HL_INK, 8); seg(mid, P(0.4), HL_INK, 7.5);   // ...and the pants
    if (!plain) { ctx.lineCap = 'butt'; seg(T(0.24), T(0.36), body, 10); seg(T(0.36), T(0.62), '#2c2c32', 9.5); seg(T(0.9), P(0.12), body, 10); seg(T(0.95), P(0.06), '#2c2c32', 10); }   // the thigh pouch, the kneepad
  } else {
    const ux = (shoulder.x - hip.x) / TORSO, uy = (shoulder.y - hip.y) / TORSO, px = -uy * f, py = ux * f;
    const at = (o, up, fw) => ({ x: o.x + ux * up + px * fw, y: o.y + uy * up + py * fw });
    ctx.strokeStyle = col('#2b2220'); ctx.lineWidth = 3.4;                                  // the harness strap, across her chest
    const s1 = at(hip, TORSO - 2, -5), s2 = at(hip, 9, 5); ctx.beginPath(); ctx.moveTo(s1.x, s1.y); ctx.lineTo(s2.x, s2.y); ctx.stroke();
    ctx.lineCap = 'butt'; for (const [u, c, w] of [[0.5, '#2b2220', 3], [4, body, 4.5]]) { ctx.strokeStyle = col(c); ctx.lineWidth = w; const b1 = at(hip, u, 6.5), b2 = at(hip, u, -6.5); ctx.beginPath(); ctx.moveTo(b1.x, b1.y); ctx.lineTo(b2.x, b2.y); ctx.stroke(); }   // the belts...
    const bk = at(hip, 4, 4); ctx.fillStyle = col(HL_GOLD); ctx.fillRect(bk.x - 3, bk.y - 2.7, 6, 5.4);   // ...and the big gold buckle
    const sc = at(shoulder, 2, 0); ctx.fillStyle = col(HL_INK); ctx.beginPath(); ctx.arc(sc.x, sc.y, 6, 0, Math.PI * 2); ctx.fill();   // the collar at her neck
  }
  ctx.restore(); ctx.lineWidth = w0;
}
function drawHellcatHead(head, f, opts, look = {}) {
  const tint = opts.tint, sk = sketch, col = c => tint || (sk ? '#333333' : c), body = look.body || HL.red;
  const X = dx => head.x + f * dx, Y = dy => head.y + dy;
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // THE CAPE: a long tail off the back of the hood, black, with its end in her colour
  ctx.fillStyle = col(body); ctx.beginPath(); ctx.moveTo(X(-2), Y(12)); ctx.lineTo(X(-12), Y(10)); ctx.quadraticCurveTo(X(-19), Y(28), X(-21), Y(48)); ctx.lineTo(X(-11), Y(50)); ctx.quadraticCurveTo(X(-9), Y(30), X(-2), Y(12)); ctx.closePath(); ctx.fill();
  if (!tint && !sk) {
    ctx.fillStyle = HL_INK; ctx.beginPath(); ctx.moveTo(X(-2), Y(12)); ctx.lineTo(X(-12), Y(10)); ctx.quadraticCurveTo(X(-16), Y(20), X(-18), Y(31)); ctx.lineTo(X(-8.5), Y(31)); ctx.quadraticCurveTo(X(-7), Y(22), X(-2), Y(12)); ctx.closePath(); ctx.fill();
  }
  // THE HOOD: snug over the crown and the back of her head, a second pair of gold eyes on its brow
  ctx.fillStyle = col(body); ctx.beginPath(); ctx.arc(head.x, head.y, 13.2, 0, Math.PI * 2); ctx.fill();   // (under it all: her whole head covered)
  const hood = () => { ctx.beginPath(); ctx.moveTo(X(8), Y(10)); ctx.quadraticCurveTo(X(10), Y(0), X(13), Y(-12)); ctx.quadraticCurveTo(X(5), Y(-18), X(-4), Y(-16)); ctx.quadraticCurveTo(X(-13), Y(-14), X(-22), Y(-3)); ctx.quadraticCurveTo(X(-15.5), Y(0), X(-14), Y(8)); ctx.lineTo(X(-15), Y(18)); ctx.lineTo(X(3), Y(20)); ctx.closePath(); };   // (a peak over her brow, a soft point off the back, draped onto her shoulders)
  hood(); ctx.fill();
  if (!tint && !sk) {
    ctx.strokeStyle = HL_INK; ctx.lineWidth = 2.2;                // the shadow inside the opening
    ctx.beginPath(); ctx.moveTo(X(-0.8), Y(11.5)); ctx.quadraticCurveTo(X(-3), Y(0), X(-0.8), Y(-10)); ctx.lineTo(X(8.8), Y(-10)); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1.3; for (const [x0, y0, x1, y1, x2, y2] of [[-18, -3, -8, -4, -3, 3], [-12, 3, -6, 5, -2, 11], [-13, 12, -6, 12, 0, 17]]) { ctx.beginPath(); ctx.moveTo(X(x0), Y(y0)); ctx.quadraticCurveTo(X(x1), Y(y1), X(x2), Y(y2)); ctx.stroke(); }   // creases
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1.2; // a sheen across the crown
    ctx.beginPath(); ctx.moveTo(X(-9), Y(-8)); ctx.quadraticCurveTo(X(-3), Y(-13), X(4), Y(-12.4)); ctx.stroke();
  }
  // THE MASK: a sharp gold faceplate, down to a point at her chin, over black
  ctx.fillStyle = col(HL_INK); ctx.beginPath(); ctx.moveTo(X(-0.5), Y(-9.5)); ctx.lineTo(X(8.5), Y(-9.5)); ctx.lineTo(X(12), Y(0)); ctx.lineTo(X(10.6), Y(8)); ctx.lineTo(X(6), Y(12)); ctx.lineTo(X(0), Y(11.8)); ctx.quadraticCurveTo(X(-2.5), Y(0), X(-0.5), Y(-9.5)); ctx.closePath(); ctx.fill();
  if (!tint && !sk) {
    ctx.fillStyle = HL_GOLD; ctx.beginPath(); ctx.moveTo(X(0.6), Y(-8.6)); ctx.lineTo(X(8.5), Y(-9.5)); ctx.lineTo(X(13.6), Y(1)); ctx.lineTo(X(11.4), Y(10)); ctx.lineTo(X(1), Y(3)); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#fff0a8'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(X(9), Y(-8)); ctx.lineTo(X(12.8), Y(0.8)); ctx.stroke();   // a highlight down the nose line
    ctx.fillStyle = HL_GOLD; ctx.strokeStyle = HL_INK; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(X(1), Y(-10.4)); ctx.lineTo(X(3.2), Y(-16)); ctx.lineTo(X(8), Y(-10.8)); ctx.closePath(); ctx.fill(); ctx.stroke();   // the gold piece on the hood's brow
    ctx.strokeStyle = HL_INK; ctx.lineWidth = 3.6; ctx.beginPath(); ctx.moveTo(X(3.6), Y(-2.8)); ctx.lineTo(X(11), Y(-1.2)); ctx.stroke();
    ctx.strokeStyle = HL.visor; ctx.lineWidth = 1.8; ctx.shadowColor = HL.visor; ctx.shadowBlur = 6;   // her eyes: a slim glow
    ctx.beginPath(); ctx.moveTo(X(4.8), Y(-2.5)); ctx.lineTo(X(10.8), Y(-1.2)); ctx.stroke(); ctx.shadowBlur = 0;
  }
  ctx.restore();
}
// JAJANKEN's NEN (in front of everyone): the golden glow round him in the stance (his fist's orb growing with the charge),
// the spiky orange NEN ORB round his fist on ROCK, and the long glowing NEN BLADE off his fingers on SCISSORS
function nenOrb(x, y, r, now) {
  ctx.save();
  if (!sketch) { const g = ctx.createRadialGradient(x, y, 0, x, y, r * 1.9); g.addColorStop(0, 'rgba(255,220,120,0.55)'); g.addColorStop(1, 'rgba(255,120,20,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 1.9, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = sketch ? '#333333' : '#ff4a12';                 // the spikes
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2 + now * 2, l = r * (1.45 + 0.25 * Math.sin(now * 11 + k * 1.7));
    ctx.beginPath(); ctx.moveTo(x + Math.cos(a - 0.17) * r * 0.9, y + Math.sin(a - 0.17) * r * 0.9); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.lineTo(x + Math.cos(a + 0.17) * r * 0.9, y + Math.sin(a + 0.17) * r * 0.9); ctx.fill(); }
  if (!sketch) { const b = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r); b.addColorStop(0, '#fff6c8'); b.addColorStop(0.5, '#ffb030'); b.addColorStop(1, '#ff6a10'); ctx.fillStyle = b; }
  else ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  if (sketch) { ctx.strokeStyle = '#333333'; ctx.lineWidth = 2; ctx.stroke(); }
  ctx.restore();
}
// THE CHARGING FIST (in the stance): a ball of Nen swelling round his fist - white-hot core, yellow body, a flickering
// orange rim of flame licking off it - pulsing harder and growing as the charge builds (11px -> 30px)
function jjChargeBall(x, y, k, now) {
  const pulse = 1 + (0.06 + 0.08 * k) * Math.sin(now * (10 + 10 * k)), R = (11 + 19 * k) * pulse;
  ctx.save();
  if (sketch) {
    ctx.strokeStyle = '#333333'; ctx.lineWidth = 2; ctx.fillStyle = '#ffffff';
    ctx.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 2, r = R * (1 + 0.14 * Math.sin(a * 7 + now * 14)); i ? ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) : ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
    ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); return;
  }
  ctx.globalCompositeOperation = 'lighter';
  const glow = ctx.createRadialGradient(x, y, R * 0.3, x, y, R * 1.8);          // the light it throws
  glow.addColorStop(0, `rgba(255,210,90,${0.25 + 0.2 * k})`); glow.addColorStop(1, 'rgba(255,110,20,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, R * 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,90,20,0.55)';                                       // the flickering rim of flame
  ctx.beginPath();
  for (let i = 0; i <= 36; i++) { const a = i / 36 * Math.PI * 2, r = R * (1.12 + 0.16 * Math.sin(a * 9 + now * 16) + 0.08 * Math.sin(a * 5 - now * 23)); i ? ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) : ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
  ctx.closePath(); ctx.fill();
  const body = ctx.createRadialGradient(x - R * 0.2, y - R * 0.2, R * 0.05, x, y, R);   // the ball: white-hot in the middle
  body.addColorStop(0, '#ffffff'); body.addColorStop(0.35, '#fff3a0'); body.addColorStop(0.75, '#ffc23a'); body.addColorStop(1, 'rgba(255,130,30,0.85)');
  ctx.fillStyle = body; ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,220,0.7)'; ctx.lineWidth = 1.5;               // swirling streaks inside it
  for (let i = 0; i < 3; i++) { const a0 = now * (6 + 4 * k) + i * 2.1; ctx.beginPath(); ctx.arc(x, y, R * (0.45 + 0.15 * i), a0, a0 + 1.4); ctx.stroke(); }
  ctx.restore();
}
function drawJajanFx() {
  const now = time;
  for (const f of fighters) {
    const a = f.action; if (!a || a.type !== 'attack' || f.respawnTimer > 0) continue;
    if (a.key === 'jajanken' && a.phase !== 'end') {               // THE STANCE: a pulsing golden glow round all of him, the orb in his fist
      const P = jjPower(a.ct || 0), k = P.k + 1.4 * Math.min(1.2, P.u), pulse = 0.75 + 0.25 * Math.sin(now * 9);
      if (!sketch) { ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(f.x, f.y - 50, 10, f.x, f.y - 50, 78 + 18 * k); g.addColorStop(0, `rgba(255,200,80,${0.22 * pulse})`); g.addColorStop(0.7, `rgba(255,150,40,${0.14 * pulse})`); g.addColorStop(1, 'rgba(255,120,20,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(f.x, f.y - 50, 60 + 14 * k, 86 + 16 * k, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
      const h = jjHand(f); jjChargeBall(h.x, h.y, k, now);
    } else if (a.key === 'jjRock' && a.phase !== 'end') {          // ROCK: the orb round his fist, out in front
      const m = ((a.mult || 1) - 1) / JAJAN.chargeBonus, x = a.phase === 'startup' ? jjHand(f).x : f.x + f.face * 66, y = a.phase === 'startup' ? jjHand(f).y : f.y - 58;
      nenOrb(x, y, 16 + 12 * m, now);
    } else if (a.key === 'jjScissors' && a.phase === 'active') {   // SCISSORS: the NEN BLADE off his fingers, sweeping up
      const k = clamp(a.t / a.move.active, 0, 1), th = lerp(0.85, -1.35, easeOut(k));
      const bx = f.x + f.face * (14 + Math.cos(th) * 30), by = f.y - 72 + Math.sin(th) * 30, ux = Math.cos(th) * f.face, uy = Math.sin(th), L = 120;
      ctx.save();
      if (!sketch) { ctx.shadowColor = '#ffe066'; ctx.shadowBlur = 16; }
      ctx.fillStyle = sketch ? '#ffffff' : 'rgba(255,240,170,0.92)';
      ctx.beginPath(); ctx.moveTo(bx - uy * 5, by + ux * 5); ctx.lineTo(bx + ux * L, by + uy * L); ctx.lineTo(bx + uy * 5, by - ux * 5); ctx.closePath(); ctx.fill();
      if (sketch) { ctx.strokeStyle = '#333333'; ctx.lineWidth = 1.5; ctx.stroke(); }
      else { ctx.shadowBlur = 0; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + ux * (L - 8), by + uy * (L - 8)); ctx.stroke(); }
      ctx.restore();
    }
  }
}
// (in front of everyone) the RASENGAN spinning in Hailie's hand while she has one
function drawHailieFx() {
  for (const f of fighters) {
    const ra = f.action;
    if (f.char !== 'HAILIE' || !(f.rasen > 0) || f.respawnTimer > 0 || !(ra && ra.type === 'attack' && ra.key === 'neutralRanged' && ra.phase === 'active')) continue;   // (only while charging / rushing with it)
    const c = f.rasen, x = f.x + f.face * 26, y = f.y - 58, r = 6 + 12 * c, now = time;
    ctx.save();
    ctx.fillStyle = sketch ? 'rgba(0,0,0,0.15)' : 'rgba(127,216,255,0.35)'; ctx.beginPath(); ctx.arc(x, y, r * 1.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = sketch ? '#ffffff' : '#bfeaff'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = sketch ? '#333333' : '#3aa0ff'; ctx.lineWidth = 1.6;
    for (let k = 0; k < 3; k++) { const a0 = now * 14 + k * 2.1; ctx.beginPath(); ctx.arc(x, y, r * (0.45 + 0.18 * k), a0, a0 + 2.2); ctx.stroke(); }
    ctx.restore();
  }
}
function drawLee(hip, shoulder, f, fig, opts, main, layer, pz) {
  const C = LEE, tint = opts.tint, sk = sketch, col = c => tint || (sk ? (c === C.sandal || c === C.holster ? main : PAPER) : c);
  const w0 = ctx.lineWidth;
  ctx.save(); ctx.lineJoin = 'round';
  if (layer === 'legs') {                                       // leg warmer + sandal, on one leg (pz = that leg's pose)
    const th = pz[0], bend = pz[1], mid = { x: hip.x + Math.sin(th) * LEG_UP * f, y: hip.y + Math.cos(th) * LEG_UP }, a2 = th - bend;
    const end = { x: mid.x + Math.sin(a2) * LEG_LOW * f, y: mid.y + Math.cos(a2) * LEG_LOW };
    const P = k => ({ x: lerp(mid.x, end.x, k), y: lerp(mid.y, end.y, k) });
    const A = P(0.18), B = P(0.84);
    ctx.lineCap = 'butt'; ctx.strokeStyle = col(C.warmer); ctx.lineWidth = 10.5;          // the warmer: baggy, a touch wider than the leg
    ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke();
    if (!tint && !sk) {                                         // its ribbing
      ctx.strokeStyle = C.warmerD; ctx.lineWidth = 1.1;
      const nx = -(B.y - A.y), ny = B.x - A.x, nl = Math.hypot(nx, ny) || 1;
      for (const k of [0.3, 0.45, 0.6, 0.75]) { const c = P(k); ctx.beginPath(); ctx.moveTo(c.x + nx / nl * 5, c.y + ny / nl * 5); ctx.lineTo(c.x - nx / nl * 5, c.y - ny / nl * 5); ctx.stroke(); }
    }
    const sandal = (fig && fig.look && fig.look.sandal) || C.sandal;   // (COLBY's default: brown leather - his alt skins keep the blue)
    ctx.lineCap = 'round'; ctx.strokeStyle = tint || (sk ? main : sandal); ctx.lineWidth = 9.5;            // the sandal
    const S = P(0.86); ctx.beginPath(); ctx.moveTo(S.x, S.y); ctx.lineTo(end.x, end.y); ctx.stroke();
    ctx.restore(); ctx.lineWidth = w0; return;
  }
  const ux = (shoulder.x - hip.x) / TORSO, uy = (shoulder.y - hip.y) / TORSO, px = -uy * f, py = ux * f;
  const at = (o, up, fw) => ({ x: o.x + ux * up + px * fw, y: o.y + uy * up + py * fw });
  // the HOLSTER on his near thigh: a dark pouch with a white strap round the leg
  { const th = pz[0], k = 0.45, tx = hip.x + Math.sin(th) * LEG_UP * f * k, ty = hip.y + Math.cos(th) * LEG_UP * k;
    const dx = Math.sin(th) * f, dy = Math.cos(th), nx = -dy, ny = dx;
    ctx.fillStyle = col(C.holster); ctx.beginPath();
    const q = (a, b) => ({ x: tx + dx * a + nx * b * -f, y: ty + dy * a + ny * b * -f });
    [q(-5, 3), q(6, 3), q(6, 9), q(-5, 9)].forEach((o, i) => i ? ctx.lineTo(o.x, o.y) : ctx.moveTo(o.x, o.y)); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = col(C.strap); ctx.lineWidth = 2.6; ctx.lineCap = 'butt';
    ctx.beginPath(); const s1 = q(-1, -5), s2 = q(-1, 9.5); ctx.moveTo(s1.x, s1.y); ctx.lineTo(s2.x, s2.y); ctx.stroke(); }
  // the BELT: his red forehead protector tied round his waist, the metal plate at the front
  const b1 = at(hip, 5, 6.5), b2 = at(hip, 5, -6.5);
  ctx.strokeStyle = col(C.belt); ctx.lineWidth = 5; ctx.lineCap = 'butt';
  ctx.beginPath(); ctx.moveTo(b1.x, b1.y); ctx.lineTo(b2.x, b2.y); ctx.stroke();
  const pl = at(hip, 5, 4.8); ctx.fillStyle = col(C.plate); ctx.beginPath(); ctx.ellipse(pl.x, pl.y, 2.2, 3.4, Math.atan2(uy, ux), 0, Math.PI * 2); ctx.fill();
  if (!tint && !sk) { const kn = at(hip, 4, -7); ctx.fillStyle = C.belt; ctx.beginPath(); ctx.moveTo(kn.x, kn.y); ctx.lineTo(kn.x - f * 6, kn.y + 7); ctx.lineTo(kn.x - f * 2, kn.y + 8); ctx.closePath(); ctx.fill(); }   // (the knot's tail at the back)
  ctx.restore(); ctx.lineWidth = w0;
}
// SEVON'S CORPS UNIFORM (his non-Ranger skins): a white belt with a silver buckle and gold buttons up the jacket, and on
// each leg a FLAME-PATTERNED WRAP (gold, with red flames licking up it) above a dark sandal
const SLAYER = { wrap: '#f2b21f', flame: '#d8261c', flame2: '#ff7a1a', sandal: '#3a2418', belt: '#f4f1ea', buckle: '#b9c0c9', button: '#d9a640' };
function drawSlayer(hip, shoulder, f, fig, opts, main, layer, pz) {
  const S = SLAYER, tint = opts.tint, sk = sketch, w0 = ctx.lineWidth;
  const ux = (shoulder.x - hip.x) / TORSO, uy = (shoulder.y - hip.y) / TORSO, px = -uy * f, py = ux * f;
  const at = (o, up, fw) => ({ x: o.x + ux * up + px * fw, y: o.y + uy * up + py * fw });
  ctx.save(); ctx.lineJoin = 'round';
  if (layer === 'legs') {                                       // one leg (pz = that leg's pose)
    const th = pz[0], bend = pz[1], mid = { x: hip.x + Math.sin(th) * LEG_UP * f, y: hip.y + Math.cos(th) * LEG_UP }, a2 = th - bend;
    const end = { x: mid.x + Math.sin(a2) * LEG_LOW * f, y: mid.y + Math.cos(a2) * LEG_LOW };
    const P = k => ({ x: lerp(mid.x, end.x, k), y: lerp(mid.y, end.y, k) });
    const A = P(0.3), B = P(0.84);
    ctx.strokeStyle = tint || (sk ? PAPER : S.wrap); ctx.lineWidth = 9; ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke();
    if (!tint && !sk) {                                         // red flames licking UP the wrap from the ankle
      const dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy) || 1, ax = -dx / L, ay = -dy / L, nx = -ay, ny = ax;   // (a: up the shin)
      for (const [k, h, w, c] of [[0.0, 0.85, 3.2, S.flame], [0.5, 0.65, 2.6, S.flame], [-0.55, 0.7, 2.6, S.flame], [0.05, 0.45, 1.6, S.flame2]]) {
        const bx = B.x + nx * k * 3, by = B.y + ny * k * 3, tx = bx + ax * L * h + nx * 1.2, ty = by + ay * L * h + ny * 1.2;
        ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(bx - nx * w, by - ny * w);
        ctx.quadraticCurveTo(bx + ax * L * h * 0.5 - nx * w * 0.8, by + ay * L * h * 0.5 - ny * w * 0.8, tx, ty);
        ctx.quadraticCurveTo(bx + ax * L * h * 0.45 + nx * w, by + ay * L * h * 0.45 + ny * w, bx + nx * w, by + ny * w); ctx.closePath(); ctx.fill();
      }
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1;   // the wrap's top edge
      ctx.beginPath(); ctx.moveTo(A.x + nx * 4.5, A.y + ny * 4.5); ctx.lineTo(A.x - nx * 4.5, A.y - ny * 4.5); ctx.stroke();
    }
    ctx.strokeStyle = tint || (sk ? main : S.sandal); ctx.lineWidth = 9.5; ctx.lineCap = 'round';   // the sandal
    const C = P(0.86); ctx.beginPath(); ctx.moveTo(C.x, C.y); ctx.lineTo(end.x, end.y); ctx.stroke();
    ctx.restore(); ctx.lineWidth = w0; return;
  }
  // FRONT: the white belt + buckle, and gold buttons up the jacket
  const b1 = at(hip, 3, 9), b2 = at(hip, 3, -9);
  ctx.strokeStyle = tint || (sk ? PAPER : S.belt); ctx.lineWidth = 4.5; ctx.lineCap = 'butt';
  ctx.beginPath(); ctx.moveTo(b1.x, b1.y); ctx.lineTo(b2.x, b2.y); ctx.stroke();
  if (!tint) {
    const k = at(hip, 3, 1.5); ctx.fillStyle = sk ? main : S.buckle; ctx.fillRect(k.x - 2.6, k.y - 2.6, 5.2, 5.2);
    if (!sk) { ctx.fillStyle = S.button; for (const up of [9, 14, 19]) { const q = at(hip, up, 2); ctx.beginPath(); ctx.arc(q.x, q.y, 1.3, 0, Math.PI * 2); ctx.fill(); } }
  }
  ctx.restore(); ctx.lineWidth = w0;
}
function drawHaori(hip, shoulder, f, fig, opts, main, layer = 'back') {
  const sway = clamp(-(fig.vx || 0) * 0.016, -16, 16), lift = clamp(-(fig.vy || 0) * 0.01, -10, 12);
  const ux = (shoulder.x - hip.x) / TORSO, uy = (shoulder.y - hip.y) / TORSO;     // up his spine
  const px = -uy * f, py = ux * f;                                              // toward his front
  const at = (o, up, fw) => ({ x: o.x + ux * up + px * fw, y: o.y + uy * up + py * fw });
  let pts, bot1, bot2;
  if (layer === 'back') {
    // shoulders to mid-shin, wide - the back edge flares out behind him
    const t1 = at(shoulder, 3, 7), t2 = at(shoulder, 4, -9);
    bot2 = { x: hip.x - f * (26 + sway * 0.9), y: hip.y + 38 - lift };
    bot1 = { x: hip.x + f * 12 + sway * 0.2, y: hip.y + 40 - lift * 0.3 };
    pts = [t1, t2, at(hip, 4, -14), bot2, bot1, at(hip, 2, 10)];
  } else {
    // the front panel: over his chest and hips, hanging to the shin - its front edge stops just short of his
    // body line, so the haori looks worn OPEN over him
    const t1 = at(shoulder, 2, 2), t2 = at(shoulder, 4, -9);
    bot2 = { x: hip.x - f * (15 + sway * 0.5), y: hip.y + 37 - lift * 0.6 };
    bot1 = { x: hip.x + f * 7 + sway * 0.15, y: hip.y + 39 - lift * 0.2 };
    pts = [t1, t2, at(hip, 0, -10), bot2, bot1, at(hip, 4, 1)];
  }
  ctx.save();
  ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath();
  if (opts.tint) { ctx.fillStyle = opts.tint; ctx.fill(); ctx.restore(); return; }
  ctx.fillStyle = sketch ? PAPER : layer === 'back' ? '#e6e1d6' : '#f6f3ec'; ctx.fill();   // (the back panel a shade darker: it's in shadow)
  ctx.strokeStyle = sketch ? main : 'rgba(60,50,40,0.35)'; ctx.lineWidth = sketch ? 2 : 1.5; ctx.stroke();
  if (sketch) { ctx.restore(); return; }
  if (layer === 'front') {                                     // a fold line down the panel
    ctx.strokeStyle = 'rgba(60,50,40,0.18)'; ctx.lineWidth = 1.5;
    const a = at(shoulder, 0, -4), b = { x: lerp(bot1.x, bot2.x, 0.45), y: lerp(bot1.y, bot2.y, 0.45) - 6 };
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  const up = { x: ux, y: uy };
  haoriHem(bot1, bot2, up, layer === 'back' ? 1 : 0.9);
  ctx.restore();
}
// FLAME MANE (Sevon): lots of LAYERED LOCKS, each one solid GOLD at the root with a hard-edged RED FLAME burning at its end
// (darker red right at the tip) and a thin dark line round it so the layers read: long locks hanging down his back, a
// layer of big swept-back spikes over them, a top layer, a lock down past his jaw, and bangs falling over his forehead.
const SEVON_HAIR = { gold: '#f7c02e', gold2: '#e9a21c', red: '#e0301e', deep: '#9e1610', line: 'rgba(95,30,8,0.7)' };
const SEVON_MANE = [   // back to front - each lock: [angle from straight up (+ = toward his back), length, half-width, sweep (how far it bends back)]
  { r: 10.5, gold: '#e9a21c', locks: [[1.35, 20, 0.5, 1.05], [1.8, 23, 0.5, 0.9], [2.25, 21, 0.46, 0.65], [2.65, 16, 0.4, 0.45]] },          // hanging down his back
  { r: 11.5, gold: '#f2b326', locks: [[-0.3, 14, 0.5, 0.55], [0.25, 18, 0.55, 0.55], [0.8, 19, 0.55, 0.55], [1.35, 17, 0.5, 0.62]] },
  { r: 12.5, gold: '#f7c02e', locks: [[-0.8, 9, 0.42, 0.45], [-0.3, 12, 0.45, 0.45], [0.2, 13, 0.45, 0.45], [0.7, 12, 0.42, 0.48], [1.15, 10, 0.4, 0.52]] } ];
const SEVON_BANGS = [[-1.3, 8, 0.2, 1.0], [-1.02, 11, 0.24, 1.35], [-0.72, 8, 0.2, 1.05]];   // [angle, length, half-width, how far they fall forward/down]
function drawFlameHair(head, f, opts, main, fig) {
  const H = SEVON_HAIR, tinted = !!(opts.tint || sketch);
  const vx = fig ? fig.vx || 0 : 0, vy = fig ? fig.vy || 0 : 0;
  const blow = clamp(Math.abs(vx) * 0.00045, 0, 0.35) + clamp(vy * 0.0003, -0.15, 0.2), now = performance.now() / 1000;
  const at = (a, r) => ({ x: head.x - f * Math.sin(a) * r, y: head.y - Math.cos(a) * r });   // (a: 0 = up, + = toward his back)
  const lockPath = (b1, b2, tip, m1, m2) => { const P = new Path2D(); P.moveTo(b1.x, b1.y); P.quadraticCurveTo(m1.x, m1.y, tip.x, tip.y); P.quadraticCurveTo(m2.x, m2.y, b2.x, b2.y); P.closePath(); return P; };
  // the flame at a lock's end: everything past a wavy line, a set distance along it (fork-edged, like a flame)
  const flameEnd = (P, base, tip, w, seed) => {
    const dx = tip.x - base.x, dy = tip.y - base.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
    ctx.save(); ctx.clip(P);
    for (const [k, col] of [[0.58, H.red], [0.86, H.deep]]) {
      ctx.fillStyle = col; ctx.beginPath();
      const c = { x: base.x + ux * L * k, y: base.y + uy * L * k };
      ctx.moveTo(c.x + nx * w * 3, c.y + ny * w * 3);
      for (let q = 0; q <= 6; q++) {                               // the zigzag flame edge across the lock
        const t = 1.5 - q / 2, z = (q % 2 ? -1 : 1) * L * 0.09 + Math.sin(seed + q) * L * 0.03;
        ctx.lineTo(c.x + nx * w * t + ux * z, c.y + ny * w * t + uy * z);
      }
      ctx.lineTo(c.x - nx * w * 3 + ux * L, c.y - ny * w * 3 + uy * L); ctx.lineTo(c.x + nx * w * 3 + ux * L, c.y + ny * w * 3 + uy * L); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  };
  const drawLock = (b1, b2, tip, m1, m2, gold, seed) => {
    const P = lockPath(b1, b2, tip, m1, m2);
    if (tinted) { ctx.fillStyle = opts.tint || main; ctx.fill(P); return; }
    ctx.fillStyle = gold; ctx.fill(P);
    const base = { x: (b1.x + b2.x) / 2, y: (b1.y + b2.y) / 2 };
    flameEnd(P, base, tip, Math.hypot(b1.x - b2.x, b1.y - b2.y) * 0.5, seed);
    ctx.strokeStyle = H.line; ctx.lineWidth = 0.8; ctx.lineJoin = 'round'; ctx.stroke(P);
  };
  ctx.save();
  SEVON_MANE.forEach((L, li) => {
    if (li === 2) {                                                 // the cap under the top layer: over the top and back of his head (his face stays clear)
      const C = new Path2D(), c0 = at(-1.05, 13.2); C.moveTo(c0.x, c0.y);
      for (let a = -1.05; a <= 2.7; a += 0.15) { const q = at(a, 13.2); C.lineTo(q.x, q.y); }
      { const q = at(2.85, 6); C.lineTo(q.x, q.y); } { const q = at(0.6, 4); C.lineTo(q.x, q.y); } { const q = at(-1.2, 8); C.lineTo(q.x, q.y); }
      C.closePath(); ctx.fillStyle = tinted ? (opts.tint || main) : '#f2b326'; ctx.fill(C);
    }
    L.locks.forEach(([a, len, hw, sw0], n) => {
      const sw = sw0 + blow * (0.6 + 0.4 * Math.sin(a)) + 0.045 * Math.sin(now * 6 + n * 1.3 + li);
      const b1 = at(a - hw, L.r), b2 = at(a + hw, L.r), tip = at(a + sw, L.r + len);
      const m1 = at(a - hw * 0.55 + sw * 0.7, L.r + len * 0.6), m2 = at(a + hw * 0.9 + sw * 0.35, L.r + len * 0.4);   // (full, wavy locks: the leading edge bulges out)
      drawLock(b1, b2, tip, m1, m2, L.gold, a * 7 + li);
    });
  });
  // a long lock down past his jaw (in front of his ear), red at the end
  { const b1 = at(-1.75, 11), b2 = at(-1.45, 11.5), tip = { x: head.x + f * 4, y: head.y + 17 }, m1 = { x: head.x + f * 7.5, y: head.y + 4 }, m2 = { x: head.x + f * 2.5, y: head.y + 6 };
    drawLock(b1, b2, tip, m1, m2, H.gold, 3.3); }
  // the BANGS: gold locks falling forward over his forehead, flame-red at the ends
  for (const [a, len, hw, fall] of SEVON_BANGS) {
    const b1 = at(a - hw, 12), b2 = at(a + hw, 12), tip = { x: head.x + f * (Math.sin(-a) * 12 + len * 0.55), y: head.y - Math.cos(a) * 12 + len * fall };
    const m1 = { x: (b1.x + tip.x) / 2 + f * 2, y: (b1.y + tip.y) / 2 - 1 }, m2 = { x: (b2.x + tip.x) / 2 - f * 0.5, y: (b2.y + tip.y) / 2 + 1 };
    drawLock(b1, b2, tip, m1, m2, H.gold, a * 5);
  }
  ctx.restore();
}
function drawOdmGear(hip, f, opts, fig) {
  ctx.save();
  const gas = fig && fig.odmGas !== undefined ? fig.odmGas : ODM_GAS.max;
  [-1, 1].forEach((s, i) => {                                    // a gas canister on each side of his hips (front one = the first used)
    const x = hip.x + s * f * 7 - 5, y = hip.y - 3, full = i < gas;
    ctx.fillStyle = opts.tint || (sketch ? '#555' : '#8a8f99');
    ctx.fillRect(x, y, 10, 7);
    if (!opts.tint && !sketch) {
      ctx.fillStyle = '#5c616b'; ctx.fillRect(x, y + 5, 10, 2);
      ctx.fillStyle = full ? '#7fd8ff' : '#e0301e'; ctx.fillRect(x + 7, y + 1, 2, 3);   // gauge: blue = gas, red = empty
    }
  });
  ctx.restore();
}
// SWORD TRAIL: while one of his sword moves is out, the blade leaves a short-lived crescent of flame behind it
// (each drawn frame records the blade's tip and a point near the hilt; the band between them fades out fast)
const KATANA_TRAIL = { life: 0.13 };
function katanaTrail(p, tip, base, key = 'bladeTrail') {
  const now = performance.now() / 1000, a = p.action;
  const swinging = a && a.type === 'attack' && (a.phase === 'active' || (a.phase === 'startup' && a.t > a.move.startup * 0.45)) && a.move && a.move.strike && a.move.strike.sw !== undefined && a.move !== p.moveset.neutralRanged;
  const tr = p[key] || (p[key] = []);
  if (swinging) tr.unshift({ tx: tip.x, ty: tip.y, bx: base.x, by: base.y, t: now });
  while (tr.length && now - tr[tr.length - 1].t > KATANA_TRAIL.life) tr.pop();
  if (tr.length < 2 || sketch) return;
  ctx.save();
  for (let i = 0; i < tr.length - 1; i++) {
    const q = tr[i], r = tr[i + 1], k = Math.min(1 - (now - q.t) / KATANA_TRAIL.life, 1 - i / tr.length);
    if (k <= 0) continue;
    ctx.globalAlpha = 0.85 * k;
    ctx.fillStyle = k > 0.75 ? '#fff3a8' : k > 0.5 ? '#ffb02e' : k > 0.25 ? '#ff5a1a' : '#e0301e';
    ctx.beginPath(); ctx.moveTo(q.bx, q.by); ctx.lineTo(q.tx, q.ty); ctx.lineTo(r.tx, r.ty); ctx.lineTo(r.bx, r.by); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
// THE KATANA: a proper nichirin blade, shorter than before - long two-hand grip (wrapped, with diamonds), a flame
// tsuba, a gold habaki collar, a gently curved blade with a wavy HAMON line and the burning red-orange edge
const KATANA = { grip: 22, blade: 74 };
// SEVON DUAL-WIELDS: his second katana is in his BACK hand - fanned a little off the first (or at pz.sw2 if a pose sets it)
function swordHoldB(shoulder, pz, f) {
  const [th, bend] = pz.armB;
  const mid = { x: shoulder.x + Math.sin(th) * 16 * f, y: shoulder.y + Math.cos(th) * 16 };
  const a2 = th - bend;
  const hand = { x: mid.x + Math.sin(a2) * 15 * f, y: mid.y + Math.cos(a2) * 15 };
  const ang = pz.sw2 !== undefined ? pz.sw2 : pz.sw !== undefined ? pz.sw + 0.42 : a2;
  return { hand, ux: Math.sin(ang) * f, uy: Math.cos(ang) };
}
// SEVON's katana SHEATHED at his left hip (intros, out of combat): the scabbard angled back and down behind him,
// the hilt poking forward and up in front, an orange flame-guard between
function drawSheathedKatana(hip, f, opts = {}, an = 0.2, dy = 0) {
  const fs = f < 0 ? -1 : 1, ux = -fs * Math.cos(an), uy = Math.sin(an);   // (along the scabbard, toward its tip)
  const bx = hip.x + fs * 4, by = hip.y - 6 + dy, P = (a, c = 0) => ({ x: bx + ux * a - uy * c * fs, y: by + uy * a + ux * c * fs });
  const G = KATANA.grip, B = KATANA.blade + 6, tint = opts.tint, ol = opts.outline || 0;
  ctx.save(); ctx.lineCap = 'round';
  const seg = (a0, a1, w, col) => { const p0 = P(a0), p1 = P(a1); ctx.strokeStyle = tint || col; ctx.lineWidth = w + ol; ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke(); };
  seg(2, B, 5, '#8a1c14');                                     // the SAYA (scabbard) - red lacquer, so it never reads as a leg
  if (!tint) { seg(4, B, 1.4, '#c8483a'); seg(B - 8, B, 5.4, '#c8a040'); seg(10, 15, 5.4, '#2a1410'); }   // a shine line, the brass tip, the cord band   // its brass tip and the cord band
  seg(-G, -3, 5, '#1a1a22');                                   // the HILT (tsuka), forward of the guard
  if (!tint) { ctx.strokeStyle = '#d8d0c0'; ctx.lineWidth = 1.4; for (let a = -G + 3; a < -4; a += 4) { const p0 = P(a, -2), p1 = P(a + 2.5, 2); ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke(); } }
  const g = P(-1); ctx.fillStyle = tint || '#ff7a1a'; ctx.beginPath(); ctx.ellipse(g.x, g.y, 3.2 + ol / 2, 6.5 + ol / 2, Math.atan2(uy, ux), 0, Math.PI * 2); ctx.fill();   // the flame TSUBA
  ctx.restore();
}
function drawKatana(shoulder, pz, f, opts, hold) {
  const { hand, ux, uy } = hold || swordHold(shoulder, pz, f);
  const fs = f < 0 ? -1 : 1, nx = -uy * fs, ny = ux * fs;   // (mirrored with him: facing left the edge and curve stay the same way round, never upside down)
  const P = (along, across) => { const c = along > 0 ? -0.0016 * along * along : 0; return { x: hand.x + ux * along + nx * (across + c), y: hand.y + uy * along + ny * (across + c) }; };   // (curve: the edge side is the inside)
  const outline = opts.outline || 0, G = KATANA.grip, B = KATANA.blade;
  if (opts.bladeOf && !opts.tint) katanaTrail(opts.bladeOf, P(B + 6, 0), P(B * 0.45, 0), opts.trailKey);   // the flaming arc his swings leave (each blade its own)
  ctx.save();
  ctx.lineCap = 'round';
  if (opts.tint) {
    ctx.strokeStyle = opts.tint; ctx.lineWidth = 5 + outline;
    ctx.beginPath(); ctx.moveTo(P(-G + 4, 0).x, P(-G + 4, 0).y);
    for (let s = 0; s <= B; s += 6) ctx.lineTo(P(s, 0).x, P(s, 0).y);
    ctx.stroke(); ctx.restore(); return;
  }
  // grip (tsuka): dark wrap, light diamond pattern, a small pommel cap
  ctx.strokeStyle = '#2a1a12'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(P(-G + 4, 0).x, P(-G + 4, 0).y); ctx.lineTo(P(3, 0).x, P(3, 0).y); ctx.stroke();
  if (!sketch) {
    ctx.fillStyle = '#e8e2cf';
    for (let s = -G + 8; s <= 0; s += 5) { const p = P(s, 0); ctx.beginPath(); ctx.moveTo(p.x + ux * 2, p.y + uy * 2); ctx.lineTo(p.x + nx * 1.6, p.y + ny * 1.6); ctx.lineTo(p.x - ux * 2, p.y - uy * 2); ctx.lineTo(p.x - nx * 1.6, p.y - ny * 1.6); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#c9a23a'; const k = P(-G + 3, 0); ctx.beginPath(); ctx.arc(k.x, k.y, 2.8, 0, Math.PI * 2); ctx.fill();   // kashira
  }
  // tsuba: an oval guard, flame-orange with a red heart
  const g = P(4.5, 0), ang = Math.atan2(uy, ux);
  ctx.fillStyle = sketch ? '#333' : '#ff7a1a';
  ctx.beginPath(); ctx.ellipse(g.x, g.y, 2.4, 6.5, ang, 0, Math.PI * 2); ctx.fill();
  if (!sketch) { ctx.fillStyle = '#e0301e'; ctx.beginPath(); ctx.ellipse(g.x, g.y, 1.4, 3.6, ang, 0, Math.PI * 2); ctx.fill(); }
  // habaki (gold collar)
  if (!sketch) { ctx.strokeStyle = '#d9b44a'; ctx.lineWidth = 4.4; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(P(6.5, 0).x, P(6.5, 0).y); ctx.lineTo(P(10, 0).x, P(10, 0).y); ctx.stroke(); ctx.lineCap = 'round'; }
  // the blade: back (spine) and edge, tapering to a kissaki tip
  const back = [], edge = [];
  for (let s = 9; s <= B - 6; s += 5) { const w = 2.3 * (1 - (s / B) * 0.3); back.push(P(s, -w)); edge.push(P(s, w)); }
  const tip = P(B, -0.8), shoulderPt = P(B - 6, 2.0);
  ctx.fillStyle = sketch ? '#ddd' : '#cfd7e2';
  ctx.beginPath(); [...back, tip, shoulderPt, ...edge.slice().reverse()].forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath(); ctx.fill();
  if (!sketch) {
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1;     // wavy hamon line
    ctx.beginPath();
    for (let s = 10; s <= B - 8; s += 2) { const p = P(s, 0.6 + Math.sin(s * 0.55) * 0.5); s === 10 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y); }
    ctx.stroke();
    ctx.strokeStyle = '#ff5a1a'; ctx.lineWidth = 1.8;                  // the burning edge
    ctx.beginPath(); edge.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.lineTo(shoulderPt.x, shoulderPt.y); ctx.lineTo(tip.x, tip.y); ctx.stroke();
  }
  ctx.restore();
}

