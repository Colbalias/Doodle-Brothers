// (moved up from 14-draw-fighters.js: needed while this file loads)
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const c = v => Math.min(255, Math.round(v * k)).toString(16).padStart(2, '0');
  return '#' + c(n >> 16) + c((n >> 8) & 255) + c(n & 255);
}
// ---------------- HUNTER, "TRIPLE H" ----------------
// The biggest fighter in the game: a silent, towering powerhouse. (ART ONLY for now - his look, size and
// skins. Transforming makes him bigger still. His own moveset comes later.)
// (hammer angles: sw = 0 points straight down, PI/2 = straight out in front, PI = straight up)
const HUNTER_SIZE = { tf: 0.15, color: '#ff6a1a' };          // transformed: 15% bigger again
const HUNTER_IDLE = pose({ lean: -0.02, bob: -6, legA: [0.5, 0.25], legB: [-0.48, 0.12], armA: [0.2, -0.32], armB: [-0.15, -0.34] });   // standing tall, arms hanging heavy at his sides (elbows pointing BACK, forearms a little forward)
// ---- HUNTER'S KIT: a slow, ARMORED grappler. Hyper armor on his big hits, command grabs, King-style chain grabs - and
// a RAGE meter (separate from the ult meter) that takes him SUPER SAIYAN > LEGENDARY > LEGENDARY 3, bigger every time.
const HUNTER_ARMOR_HITS = 2;                                     // his hyper armor soaks this many hits per move, then he can be hit
const HS = 1.3;                                                         // (his moves are written for his size: x1.3)
const hScale = f => ((f.look && f.look.scale) || 1) * (f.sizeMul || 1);   // how big he is right now
const hbx = (x, y, r, o) => ({ x: x * HS, y: y * HS, r: r * HS, ...o });
// THE RAGE METER: fills slowly by itself (passive per second), from damage he takes (perDmg per %) and near LANCE (nearLance per second).
// Full = one form up (as far as LEGENDARY), and it starts filling again. Forms are kept through KOs. In LEGENDARY it fills and HOLDS:
// knocked out on one of his LAST TWO stocks with it full (or, in ANY form, with a full ULT meter) = LEGENDARY SUPER SAIYAN 3, his COMEBACK (see startHunterL3Comeback).
const HUNTER_RAGE = { max: 100, passive: 0.55, perDmg: 0.45, nearLance: 0.6, lanceR: 420, formCost: 0.15, color: '#ff3a1a' };   // (a slow, steady build)
const hSpd = f => f.look && f.look.rage ? 1 + 0.008 * (f.hForm || 0) : f.kaioken ? kaiokenLv(f).speed : 1;   // (Lance: +2% for each KAIOKEN level) (Hunter: a TINY bit faster each rage form - still the slowest)
// HUNTER'S FORM ARMOR: in his LEGENDARY forms he can just TAKE hits - Legendary Super Saiyan soaks 1, Legendary 3 soaks 2
// (he takes the damage, but doesn't flinch or fly). Each soaked hit's charge comes back after 2 seconds. Ultimates and
// throws aren't soaked.
const H_FORM_ARMOR = { lss: 1, l3: 2, recharge: 2 };
const COLTEN_ARMOR = { hits: 1, refill: 5, maxPct: 70 };   // COLTEN: 1 hit of HYPER ARMOR, always - it comes back 5s after it's used (gone at 70%+ - so he's launchable in the kill range)
const OM_ARMOR = { hits: 1, refill: 4 };                       // THE OLD MAN at MAX POWER: 1 hit of hyper armor - back 4s after it's used
const hunterArmorMax = f => f.char === 'OLDMAN' ? (f.transformed && !f.minion ? OM_ARMOR.hits : 0) : f.char === 'COLTEN' ? (!f.minion ? COLTEN_ARMOR.hits : 0) : f.hForm === 3 ? H_FORM_ARMOR.l3 : f.hForm === 2 ? H_FORM_ARMOR.lss : 0;
const hunterFormArmor = t => !!(t && t.look && (t.look.rage || t.char === 'COLTEN' || t.char === 'OLDMAN') && !t.minion && hunterArmorMax(t) > 0 && (t.hArmor || 0) > 0);
const HUNTER_FORMS = [
  { name: 'BASE', short: '', power: 1, size: 0 },
  { name: 'SUPER SAIYAN',             short: 'SUPER SAIYAN',  power: 1.08, size: 0,    hair: '#ffd23f', aura: '#ffd23f' },
  { name: 'LEGENDARY SUPER SAIYAN',   short: 'LEGENDARY',     power: 1.16, size: 0.18, hair: '#d2f25a', aura: '#4dff6a', arcs: true },
  { name: 'LEGENDARY SUPER SAIYAN 3', short: 'LEGENDARY 3',   power: 1.26, size: 0.26, hair: '#86e63c', aura: '#4dff6a', arcs: true, mane: 2.1 },
];
const HUNTER_MOVES = {};
for (const [k, m] of Object.entries(STICKMAN_MOVES))                    // (anything he doesn't have his own of: the basics, sized up)
  HUNTER_MOVES[k] = { ...m, ...(m.hitboxes ? { hitboxes: m.hitboxes.map(h => ({ ...h, x: h.x * HS, y: h.y * HS, r: h.r * HS, dmg: h.dmg * 1.12 })) } : {}) };
const H_EXPRESS = { run: 0.3, speed: 1150, grabR: 52, drag: 0.7, dragSpeed: 1250, tick: 0.07, tickDmg: 1.1,
                    fling: { dmg: 6, base: 330, growth: 2.6, angle: 28 }, edgeFling: { dmg: 6, base: 350, growth: 2.8, angle: 24 } };   // (BIG nerf: it should only KO at ~225%+)
const H_BUSTER = { reach: 54, r: 44, lift: 0.22, leap: 0.3, height: 200, fall: 2800,
                   hit: { dmg: 20, base: 470, growth: 6.8, angle: 80, xray: 'SPINE' }, drop: { dmg: 6, base: 300, growth: 3, angle: 80 } };
const H_CHOKE = { dive: 0.42, vx: 760, vy: 640, grabR: 60, fall: 2400,
                  slam: { dmg: 13, base: 440, growth: 6.2, angle: 72 }, near: { dmg: 7, base: 360, growth: 4.5, angle: 60 }, drop: { dmg: 5, base: 280, growth: 2, angle: 80 } };
Object.assign(HUNTER_MOVES, {
  // ---------- GROUND J ----------
  jab: { name: 'Hammer Jab', startup: 0.07, active: 0.06, endlag: 0.16, combo: 'jab2',
    hitboxes: [hbx(36, -62, 16, { dmg: 4, base: 210, growth: 1.2, angle: 45 })],
    wind: pose({ armA: [0.5, -2.0], armB: [0.2, -1.6], lean: -0.05 }),
    strike: pose({ armA: [1.57, 0], armB: [-0.4, -1.2], lean: 0.2 }) },
  jab2: { name: 'Heavy Hook', startup: 0.08, active: 0.07, endlag: 0.18, combo: 'jab3',
    hitboxes: [hbx(38, -64, 18, { dmg: 5, base: 230, growth: 1.4, angle: 50 })],
    wind: pose({ armB: [0.6, -2.2], armA: [0.1, -1.4], lean: -0.1 }),
    strike: pose({ armB: [1.7, -0.3], armA: [-0.3, -1.4], lean: 0.25 }) },
  jab3: { name: 'Gigantic Uppercut', startup: 0.14, active: 0.09, endlag: 0.32, armor: true,     // HYPER ARMOR
    hitboxes: [hbx(30, -80, 24, { dmg: 9, base: 430, growth: 5.4, angle: 78 })],
    wind: pose({ bob: -10, armA: [-0.3, -1.6], armB: [0.3, -1.4], lean: 0.25, legA: [0.6, 0.8], legB: [-0.5, 0.4] }),
    strike: pose({ bob: 4, armA: [2.9, -0.2], armB: [-0.5, -1.0], lean: -0.1, legA: [0.2, 0.1], legB: [-0.3, 0.1] }) },
  // SIDE J - THE BROLY EXPRESS: a hyper-armored charge. Whoever he runs into, he grabs by the head and DRAGS face-first
  // along the floor - then hurls them (at the edge: straight off it). Misses = he skids to a stop, wide open.
  sideGround: { name: 'THE BROLY EXPRESS', startup: 0.2, active: 2, endlag: 0.45, armor: true, noClash: true, hitboxes: [], noGrabUlt: true,   // (no Glacier Grind out of it - too strong)
    wind: pose({ lean: 0.5, bob: -14, armA: [-0.4, -0.8], armB: [0.6, -1.4], legA: [1.1, 1.3], legB: [-0.8, 0.5] }),
    strike: pose({ lean: 0.7, bob: -8, armA: [1.6, 0], armB: [-1.2, -0.4], legA: [1.0, 0.6], legB: [-1.0, 0.3] }),
    step(f, a, dt) { return stepHunterExpress(f, a, dt); } },
  upGround: { name: 'Meteor Hammer', startup: 0.16, active: 0.1, endlag: 0.32, charge: true, armor: true,
    hitboxes: [hbx(12, -108, 28, { dmg: 14, base: 400, growth: 6, angle: 88 }), hbx(30, -70, 20, { dmg: 11, base: 380, growth: 5.5, angle: 80 })],
    wind: pose({ bob: -10, legA: [0.5, 1.0], legB: [-0.3, 0.6], armA: [0.4, -2.2], armB: [0.3, -2.0], lean: 0.25 }),
    strike: pose({ bob: 2, armA: [3.0, 0], armB: [2.8, 0.2], legA: [0.1, 0], legB: [-0.2, 0], lean: -0.1 }) },
  // RUN + J - LARIAT EXPRESS: rush-down. He barrels across the stage arm out, hyper armor the whole way.
  dashAttack: { name: 'Lariat Express', startup: 0.12, active: 0.42, endlag: 0.3, landLag: 0.12, armor: true, travel: 1000, rushTrail: true, ledgeStop: true,
    hitboxes: [hbx(34, -66, 24, { dmg: 12, base: 480, growth: 6.2, angle: 36 }), hbx(10, -60, 20, { dmg: 12, base: 480, growth: 6.2, angle: 36 })],
    wind: pose({ lean: 0.4, bob: -8, armA: [-0.6, -0.4], armB: [0.4, -1.2], legA: [0.9, 0.9], legB: [-0.6, 0.4] }),
    strike: pose({ lean: 0.55, bob: -6, armA: [1.7, 0.1], armB: [-0.8, -1.0], legA: [0.9, 0.6], legB: [-0.9, 0.3] }),
    step(f, a) {                                                    // (his legs keep running under the lariat)
      if (a.phase === 'active') { const s = Math.sin(a.t * 30); a.poseOverride = pose({ lean: 0.5, bob: -6, armA: [1.7, 0.1], armB: [-0.8, -1.0], legA: [s, 0.5], legB: [-s, 0.5] }); }
      else a.poseOverride = null;
      return false;
    },
    onHit(f, t) { shake = Math.max(shake, 12); dust(t.x, t.y, 10, 1.6); } },
  // ---------- K ----------
  neutralRanged: { ...STICKMAN_MOVES.neutralRanged, name: 'Blaster Shell',
    fire(f, mult, c) { spawnShot(f, { x: 40, y: -80, vx: 760, vy: 0, r: 13 + 10 * c, dmg: 7, base: 300, growth: 4, angle: 35, life: 1.3 }, mult); projectiles[projectiles.length - 1].hShell = true; } },   // (can BEAM CLASH)
  // SIDE K - GIGANTIC BUSTER (a Potemkin Buster): a COMMAND GRAB. Slow, and he has to be right on top of them - but it
  // goes through shields and HURTS: hoists them overhead, leaps, and drives them into the floor. Miss = stuck in it.
  sideRanged: { name: 'Gigantic Buster', startup: 0.36, active: 0.12, endlag: 0.9, noClash: true, hitboxes: [],
    wind: pose({ lean: 0.3, bob: -10, armA: [1.0, -1.2], armB: [0.8, -1.4], legA: [0.8, 0.9], legB: [-0.6, 0.4] }),
    strike: pose({ lean: 0.45, bob: -8, armA: [1.6, 0], armB: [1.5, -0.1], legA: [0.9, 0.7], legB: [-0.7, 0.3] }),
    floatWhile(f, a) { return !!a.held; },
    step(f, a, dt) { return stepHunterBuster(f, a, dt); } },
  // AIR SIDE K - GIGANTIC CHOKE (the side B): dives forward and down with hyper armor; whoever it catches gets taken by
  // the throat and driven into the floor
  fairR: { name: 'Gigantic Choke', startup: 0.14, active: 2, endlag: 0.36, landLag: 0.3, armor: true, noClash: true, hitboxes: [],
    wind: pose({ lean: 0.2, armA: [0.8, -1.6], armB: [0.4, -1.4], legA: [0.9, 1.2], legB: [0.2, 0.8] }),
    strike: pose({ lean: 0.6, armA: [1.7, 0], armB: [-0.8, -0.8], legA: [0.6, 0.8], legB: [-0.4, 0.6] }),
    floatWhile(f, a) { return a.phase === 'startup' || !!a.held; },
    step(f, a, dt) { return stepHunterChoke(f, a, dt); } },
});
// ---- HUNTER: the J string is PUNCH (to the face) > KICK (to the gut) > GRAB - the grab drops them straight into his
// normal hold, so you pick the throw with a direction (or U for his chain grab)
const H_JAB_GRAB = { reach: 50, r: 42 };
const H_LUNGE = 380;                                                // (each hit of the J string steps him forward)
const hLunge = (f, a, k) => { if (!f.ground) return; if (a.phase === 'startup') f.vx = f.face * H_LUNGE * k; else if (a.phase === 'active') f.vx = f.face * H_LUNGE * k * 0.6; };
const hStun = (t, dur) => { if (t.action && t.action.type === 'hitstun') { t.action.dur = Math.max(t.action.dur, dur); t.vx *= 0.3; } };   // (held in place for the next hit)
Object.assign(HUNTER_MOVES, {
  jab: { ...HUNTER_MOVES.jab, name: 'Skull Breaker', startup: 0.08, active: 0.07, endlag: 0.18, combo: 'jab2',
    hitboxes: [hbx(40, -78, 20, { dmg: 6, base: 150, growth: 0.4, angle: 25 })],
    wind: pose({ armA: [-0.6, -1.8], armB: [0.4, -1.4], lean: -0.2, bob: -4 }),               // fist drawn way back
    strike: pose({ armA: [1.75, 0], armB: [-0.5, -1.2], lean: 0.35, bob: -4, legA: [0.75, 0.6], legB: [-0.6, 0.2] }),   // a straight right to the face
    step(f, a) { hLunge(f, a, 1); return false; },
    onHit(f, t) { hStun(t, 0.42); shake = Math.max(shake, 8); } },
  jab2: { name: 'Gut Buster', startup: 0.14, active: 0.08, endlag: 0.2, combo: 'jab3',
    hitboxes: [hbx(42, -40, 22, { dmg: 7, base: 140, growth: 0.3, angle: 12 })],
    wind: pose({ lean: -0.25, bob: -6, legA: [1.6, 2.2], legB: [-0.3, 0.2], armA: [0.6, -1.4], armB: [-0.5, -1.2] }),   // knee up
    strike: pose({ lean: -0.3, bob: -4, legA: [1.55, 0.1], legB: [-0.3, 0.2], armA: [-0.5, -1.2], armB: [-0.8, -1.0] }),    // a huge front kick into the stomach
    step(f, a) { hLunge(f, a, 1.1); return false; },
    onHit(f, t) { hStun(t, 0.5); shake = Math.max(shake, 12); burst(t.x, t.y - 45, SWEAT, 8, Math.PI / 2 - f.face * 0.6, 0.8, 320); painTexts.push({ x: t.x, y: t.y - 110, t: 0.45, max: 0.45, text: 'OOF!', big: false }); } },
  jab3: { name: 'Iron Grip', startup: 0.1, active: 0.12, endlag: 0.34, noClash: true, hitboxes: [],
    wind: pose({ lean: 0.1, armA: [0.9, -1.0], armB: [0.7, -1.2], legA: [0.6, 0.5], legB: [-0.5, 0.3] }),
    strike: pose({ lean: 0.35, armA: [1.6, -0.1], armB: [1.4, -0.2], legA: [0.8, 0.6], legB: [-0.6, 0.2] }),
    step(f, a) {                                                  // reaches out and TAKES them - straight into his hold
      hLunge(f, a, 0.9);
      if (a.phase !== 'active') return false;
      const S = hScale(f), gx = f.x + f.face * H_JAB_GRAB.reach * S / HS, gy = f.y - 55 * S;
      ubSweep(f, gx, gy, H_JAB_GRAB.r * S / HS, 8 * powerOf(f), f.face, a, 'grab');
      for (const t of fighters) {
        if (!canBeGrabbed(f, t) || !circleHitsFighter(gx, gy, H_JAB_GRAB.r * S / HS, t)) continue;
        if (grabParried(f, t, gx, gy)) return true;
        t.shielding = false; t.face = -f.face; t.vx = t.vy = 0;
        t.action = { type: 'grabbed', t: 0, holder: f, escape: 1.0 + t.damage * 0.015 };
        f.action = { type: 'holding', t: 0, victim: t, pummelCD: 0 };
        sfx.grab(); hitstop = Math.max(hitstop, 0.07); shake = Math.max(shake, 6);
        burst(gx, gy, ['#ffffff', HUNTER_RAGE.color], 10, 0, Math.PI, 300, { grav: 200 });
        return true;
      }
      return false;
    } },
  // UP J (and up J in the air) - METEOR CRUSHER: he GRABS whoever's above / in front of him, leaps up with them, and comes plummeting
  // down with them - blasting a green ki ball into their chest on the way - and slams them into the ground
  upGround: { name: 'Meteor Crusher', startup: 0.1, active: 2, endlag: 0.3, landLag: 0.32, armor: true, noClash: true, hitboxes: [],
    wind: pose({ bob: -12, legA: [0.8, 1.4], legB: [0.5, 1.1], armA: [0.4, -1.6], armB: [0.2, -1.8], lean: 0.1 }),
    strike: pose({ bob: 0, armA: [2.9, 0], armB: [2.7, 0.2], legA: [0.1, 0.1], legB: [-0.2, 0.2], lean: -0.05 }),
    floatWhile(f, a) { return a.phase === 'active'; },
    step(f, a, dt) { return stepHunterCrusher(f, a, dt); } },
  // UP K - GIGANTIC BREAKER (his recovery): a dash UP that grabs anyone in the way, then a ki EXPLOSION between them that
  // blasts them away - and pushes him on up and away from it
  upRanged: { name: 'Gigantic Breaker', startup: 0.08, active: 2, endlag: 0.28, landLag: 0.32, noClash: true, hitboxes: [],
    wind: pose({ bob: -10, legA: [0.75, 1.5], legB: [0.55, 1.3], armA: [0.3, -1.5], armB: [-0.3, -1.5] }),
    strike: pose({ armA: [2.6, 0], armB: [2.4, 0.2], legA: [0.2, 0.4], legB: [-0.2, 0.3], lean: 0.1 }),
    floatWhile(f, a) { return a.phase === 'active'; },
    step(f, a, dt, inp) { return stepHunterBreaker(f, a, dt, inp); } },
});
HUNTER_MOVES.uair = { ...HUNTER_MOVES.upGround };
// DOWN J - THE BROLY STOMP: he stomps the ground, STEPPING FORWARD with every one - press it again (up to 5 in a row,
// fast) to keep marching through them. Only hits LOW (things on the ground). Stomps 1-4 keep them pinned in front of
// him; the 5th launches. After a full string of 5 there's a short cooldown before he can stomp that fast again.
const H_STOMP = { n: 5, step: 520, cool: 1.1,
                  hit: { dmg: 4, base: 110, growth: 0.25, angle: 18 }, last: { dmg: 10, base: 440, growth: 5.4, angle: 72 } };
const hStompMove = (k, slow) => {
  const last = k === H_STOMP.n - 1, near = k % 2 === 0;           // (alternates feet: left, right, left...)
  const lift = near ? { legA: [1.45, 1.7], legB: [-0.25, 0.2] } : { legB: [1.25, 1.7], legA: [-0.2, 0.2] };
  const down = near ? { legA: [0.55, 0.15], legB: [-0.55, 0.5] } : { legB: [0.5, 0.15], legA: [-0.5, 0.5] };
  const H = last ? H_STOMP.last : H_STOMP.hit;
  return {
    name: last ? 'Broly Stomp - FINISHER' : 'Broly Stomp', armor: true, noClash: true,
    startup: slow ? 0.3 : last ? 0.13 : 0.08, active: 0.06, endlag: slow ? 0.42 : last ? 0.34 : 0.16,
    combo: slow || last ? undefined : 'stomp' + (k + 2),
    hitboxes: [hbx(34, -6, 34, { ...H }), hbx(6, -6, 26, { ...H })],   // (big - but LOW: only round their feet)
    wind: pose({ bob: -2, lean: -0.15, armA: [-0.7, -1.1], armB: [0.8, -1.1], ...lift }),
    strike: pose({ bob: -16, lean: 0.25, armA: [0.9, -0.9], armB: [-0.9, -0.9], ...down }),
    step(f, a, dt, inp) {
      if (a.phase === 'startup' && a.key === 'downGround' && !a.let) {   // STILL HOLDING down J: that's the TILE LIFT
        if (inp && inp.atkHeld) {
          a.holdT = (a.holdT || 0) + dt; f.vx = 0;
          if (a.t > a.move.startup - 0.02) a.t = a.move.startup - 0.02;    // (the stomp waits to see if it's a tap)
          if (a.holdT >= H_TILE.hold && f.ground) {
            f.action = { type: 'attack', key: 'tileLift', move: HUNTER_MOVES.tileLift, btn: 'atk', phase: 'charge', t: 0, charge: a.holdT,
                         mult: 1, hit: new Set(), air: false, started: time };
            return true;
          }
          return true;
        }
        a.let = true;                                               // (let go in time: it's a stomp)
      }
      if (a.phase === 'startup') {                                  // the step forward as the foot comes up
        if (!slow && f.stompCD > 0 && a.key === 'downGround') { a.move = HUNTER_STOMP_SLOW; }   // (cooling down: one slow stomp)
        if (f.ground) f.vx = f.face * H_STOMP.step * (slow ? 0.5 : 1);
      } else if (a.phase === 'active' && f.ground) f.vx *= 0.4;
      return false;
    },
    fire(f) {                                                        // THE IMPACT
      const S = hScale(f), x = f.x + f.face * 30 * S;
      dust(x, f.y, last ? 30 : 16, last ? 3.2 : 2.2); ring(x, f.y - 6); if (last) { ring(x, f.y - 20); ring(f.x, f.y - 6); }
      cracks.push({ x, y: f.y, life: 3, max: 3, seed: (f.x * 7.13 + k) % 1000, size: last ? 1.8 : 1.1 });
      burst(x, f.y - 4, ['#cdb79a', '#b4b4bb', '#806b5a'], last ? 20 : 10, -Math.PI / 2, 1.1, last ? 560 : 420);   // chunks of floor
      shake = Math.max(shake, last ? 26 : 15); hitstop = Math.max(hitstop, last ? 0.08 : 0.035); camPunch = last ? 1 : Math.max(camPunch, 0.4);
      if (last) { impactFrame = Math.max(impactFrame, 0.1); impactAt = { x, y: f.y - 20, ang: Math.PI / 2, all: true, focus: true, invert: true }; }
      sfx.slam(); if (last) sfx.huge();
      if (last && !slow) f.stompCD = H_STOMP.cool;
    },
    onHit(f, t) { if (!last) { hStun(t, 0.4); t.vx = f.face * H_STOMP.step * 0.9; t.vy = Math.max(0, t.vy); } }   // (pinned, carried along in front of him)
  };
};
// HOLD DOWN J - TILE LIFT: he digs his fingers into the floor, RIPS UP a whole floor tile and hurls it forward - a
// shockwave tearing along the ground in front of it. The longer he charges, the further the tile flies, the longer the
// shockwave runs, and the harder both hit. (TAP down J = the Broly Stomp string.)
const H_TILE = { hold: 0.16,
                 tile: { vx: 640, vxC: 820, vy: 360, vyC: 110, grav: 1500, r: 34, dmg: 7, base: 320, growth: 4.6, angle: 42 },
                 wave: { speed: 1050, speedC: 450, life: 0.32, lifeC: 0.5, r: 30, dmg: 4, base: 210, growth: 2.6, angle: 62 } };
HUNTER_MOVES.tileLift = { name: 'Tile Lift', startup: 0.1, active: 0.08, endlag: 0.42, charge: true, chargeRate: 0.9, armor: true, noClash: true, hitboxes: [],
  wind: pose({ bob: -26, lean: 0.55, armA: [0.55, 0.1], armB: [0.35, 0.1], legA: [1.2, 1.9], legB: [-0.4, 1.4] }),     // squatting, fingers dug into the floor
  strike: pose({ bob: -6, lean: -0.2, armA: [2.6, 0.1], armB: [2.4, 0.2], legA: [0.6, 0.6], legB: [-0.6, 0.4] }),       // heaved up and over
  step(f, a, dt) {
    if (a.phase === 'charge') {                                     // the floor cracking up round his hands as he pries the tile loose
      f.vx = 0;
      const S = hScale(f), c = clamp(a.charge / MAX_CHARGE, 0, 1), x = f.x + f.face * 34 * S;
      if (Math.random() < dt * (8 + 30 * c)) burst(x + (Math.random() - 0.5) * 50, f.y - 2, ['#cdb79a', '#806b5a', '#b4b4bb'], 1, -Math.PI / 2, 0.8, 120 + 260 * c, { grav: 600 });
      if (Math.random() < dt * 6) dust(x, f.y, 2, 0.8 + c);
      shake = Math.max(shake, 1 + 5 * c);
      if (!a.cracked && c > 0.5) { a.cracked = true; cracks.push({ x, y: f.y, life: 4, max: 4, seed: (f.x * 3.7) % 1000, size: 1.2 }); sfx.slam(); }
    }
    return false;
  },
  fire(f, mult, c, a) {                                             // HEAVE!
    const S = hScale(f), F = f.face, T = H_TILE.tile, Wv = H_TILE.wave, x = f.x + F * 40 * S;
    projectiles.push({ owner: f, kind: 'tile', x, y: f.y - 40, vx: F * (T.vx + T.vxC * c), vy: -(T.vy + T.vyC * c), grav: T.grav,
      r: T.r, dmg: T.dmg, base: T.base, growth: T.growth, angle: T.angle, mult, life: 3, color: '#b9b0a3', hit: new Set(), pierce: false, trail: [],
      spin: F * (7 + 4 * c), w: 74 + 18 * c, h: 26 });
    projectiles.push({ owner: f, kind: 'wave', x: x + F * 30, y: f.y - 22, vx: F * (Wv.speed + Wv.speedC * c), vy: 0, r: Wv.r + 10 * c,
      dmg: Wv.dmg, base: Wv.base, growth: Wv.growth, angle: Wv.angle, mult, life: Wv.life + Wv.lifeC * c, color: '#e8d8b8', hit: new Set(), pierce: true, trail: [],
      groundWave: true });
    // the hole it leaves + the floor exploding up
    cracks.push({ x, y: f.y, life: 4, max: 4, seed: (f.x * 5.3) % 1000, size: 1.4 + c });
    burst(x, f.y - 6, ['#cdb79a', '#b4b4bb', '#806b5a'], 18 + 14 * c, -Math.PI / 2, 1.0, 520 + 200 * c);
    dust(x, f.y, 18, 2 + c); ring(x, f.y - 10);
    shake = Math.max(shake, 14 + 10 * c); hitstop = Math.max(hitstop, 0.05 + 0.05 * c); camPunch = 1;
    impactFrame = Math.max(impactFrame, 0.04 + 0.06 * c); impactAt = { x, y: f.y - 30, ang: 0, all: false, focus: true };
    sfx.slam(); sfx.whoosh(true); if (c > 0.7) sfx.huge();
  } };
// the slab, spinning end over end
function drawTile(s) {
  const ang = (3 - s.life) * s.spin;                          // (from its flight time - drawing changes nothing)
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(ang);
  const w = s.w, h = s.h;
  ctx.fillStyle = sketch ? PAPER : '#b9b0a3'; ctx.fillRect(-w / 2, -h / 2, w, h);
  if (!sketch) { ctx.fillStyle = '#8e857a'; ctx.fillRect(-w / 2, h / 4, w, h / 4); ctx.fillStyle = '#d6cec2'; ctx.fillRect(-w / 2, -h / 2, w, 4); }   // (the side + the worn top face)
  ctx.strokeStyle = sketch ? (s.owner ? inkOf(s.owner) : '#111') : '#5a524a'; ctx.lineWidth = 2.5; ctx.strokeRect(-w / 2, -h / 2, w, h);
  ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-w * 0.15, -h / 2); ctx.lineTo(-w * 0.05, 0); ctx.lineTo(-w * 0.2, h / 2); ctx.moveTo(w * 0.25, -h / 2); ctx.lineTo(w * 0.3, h * 0.1); ctx.stroke();   // cracks
  ctx.restore();
}
const HUNTER_STOMP_SLOW = hStompMove(H_STOMP.n - 1, true);
// K - BLASTER SHELL, thrown like a Rasengan: he draws his arm back BEHIND him, a ball of green ki swirling up in his palm
// while he charges it - then SHOVES it out, arm at full stretch, and it flies
// ONE ball per press. Press K AGAIN right after (while his arm's still out) and the other hand throws a second one - at
// the SAME charge as the first. Don't, and it's just the one.
// TRACKING: after his side J (the Broly Express) lands, his next TWO shells home in on whoever it hit (a Z vanish shakes them).
const H_SHELL = { gap: 0.1, again: 0.32, track: { turn: 7, time: 6 }, shot: { vx: 820, vy: 0, r: 11, rC: 8, dmg: 5, base: 260, growth: 3.4, angle: 35, life: 1.2 } };
function hShellShot(f, mult, c, back) {
  // (the HEIGHT only grows so far: in his giant forms - Legendary 3 - a shell from his real hand height flew over everyone's head)
  const S = hScale(f), x = (back ? 44 : 52) * S, y = (back ? -72 : -66) * Math.min(S, 1.3), P = H_SHELL.shot;
  spawnShot(f, { x, y, vx: P.vx, vy: P.vy, r: P.r + P.rC * c, dmg: P.dmg, base: P.base, growth: P.growth, angle: P.angle, life: P.life }, mult);
  const sh = projectiles[projectiles.length - 1];
  sh.hShell = true;                                                  // (can BEAM CLASH)
  const tr = f.shellTrack;                                           // (after a Broly Express: it HOMES in on them)
  if (tr && tr.n > 0 && time < tr.until && fighters.includes(tr.t) && tr.t.respawnTimer <= 0) {
    sh.homeT = tr.t; tr.n--; if (tr.n <= 0) f.shellTrack = null;
    burst(f.x + f.face * x, f.y + y, ['#ffffff', '#4dff6a'], 6, 0, Math.PI, 260, { grav: 0 });
  }
  burst(f.x + f.face * x, f.y + y, ['#4dff6a', '#ffffff'], 8, f.face > 0 ? 0 : Math.PI, 0.6, 360, { grav: 0 });
  shake = Math.max(shake, 3 + 5 * c); sfx.blast();
}
const hShellMove = (first) => ({ ...HUNTER_MOVES.neutralRanged, name: first ? 'Blaster Shell' : 'Blaster Shell (again)',
  startup: first ? 0.15 : 0.07, active: 0.06, endlag: 0.24, charge: !!first, hBall: !!first,
  wind: first ? pose({ lean: -0.12, bob: -8, armA: [-1.75, 0.55], armB: [0.7, -1.0], legA: [0.85, 0.7], legB: [-0.75, 0.35] })   // arm drawn back, ball behind him
              : pose({ lean: -0.05, bob: -8, armA: [-1.2, 0.6], armB: [-0.9, 0.5], legA: [0.85, 0.7], legB: [-0.75, 0.35] }),
  strike: pose({ lean: 0.38, bob: -10, armA: [1.6, 0], armB: [-0.9, -0.6], legA: [0.95, 0.75], legB: [-0.85, 0.2] }),    // RIGHT hand shoves it out
  fire(f, mult, c, a) { hShellShot(f, mult, c, false); a.again = { left: H_SHELL.again, mult, c }; },
  step(f, a, dt, inp) {
    if (a.again) {                                                   // the window for the SECOND press
      a.again.left -= dt;
      if (inp && inp.spcTap) { a.second = { t: H_SHELL.gap, mult: a.again.mult, c: a.again.c }; a.again = null; f.spcBuf = 0; }   // (same charge as the first)
      else if (a.again.left <= 0) a.again = null;
    }
    if (!a.second) return false;
    a.second.t -= dt;
    a.poseOverride = a.second.t > 0 ? null : pose({ lean: 0.38, bob: -10, armB: [1.6, 0], armA: [-0.9, -0.6], legA: [0.95, 0.75], legB: [-0.85, 0.2] });   // ...then the LEFT
    if (a.second.t <= 0) {
      hShellShot(f, a.second.mult, a.second.c, true); a.second = null; a.lefty = true;
      a.t = Math.min(a.t, a.move.startup + a.move.active);           // (the endlag starts over from the second throw)
      return false;
    }
    return true;                                                     // (holds the move open till the second one's out)
  } });
HUNTER_MOVES.neutralRanged = hShellMove(true);   // (just the one pair - no follow-up)
HUNTER_MOVES.blasterShell = HUNTER_MOVES.neutralRanged;          // (the intros call it by this name)
// CATCH SPHERE (kept, not on a button any more - his K is the BLASTER SHELL above): he gathers his ki (hold K to charge it)... and it BURSTS out of him as a sphere that swells out round
// him. Anyone its edge reaches is CAUGHT: dragged into the middle of it and held there, crackling - then it POPS and blows
// them all away. Bigger with the charge and with his rage form. (The GIGANTIC BARRIER on down K is the one he hides in.)
const H_SPHERE = { r: 160, rCharge: 110, grow: 0.26, hold: 0.42, pull: 9,
                   grab: { dmg: 3, base: 120, growth: 0.3, angle: 10, noStop: true }, burn: { dmg: 0.8, base: 0, growth: 0, angle: 90, noStop: true }, tick: 0.12,
                   pop: { dmg: 7, base: 330, growth: 3.9, angle: 48 } };
const hSphereR = (f, c) => (H_SPHERE.r + H_SPHERE.rCharge * c) * (hScale(f) / HS) * (1 + 0.2 * (f.hForm || 0));
HUNTER_MOVES.catchSphere = { name: 'Catch Sphere', startup: 0.16, active: H_SPHERE.grow + H_SPHERE.hold, endlag: 0.26, landLag: 0.12, charge: true, armor: true, noClash: true, hitboxes: [], hSphere: true,
  floatWhile(f, a) { return a.phase === 'active'; },
  wind: pose({ bob: -12, lean: 0.22, armA: [0.6, -1.7], armB: [-0.5, -1.7], legA: [0.9, 1.0], legB: [-0.8, 0.6] }),     // hunched, gathering it in
  strike: pose({ bob: -4, lean: -0.2, armA: [2.3, 0.4], armB: [-2.3, -0.4], legA: [0.95, 0.7], legB: [-0.95, 0.7] }),   // arms flung wide: it bursts out
  fire(f, mult, c, a) {
    a.sph = { c: clamp(c || 0, 0, 1), mult: powerOf(f) * (mult || 1), caught: new Set(), tickT: 0 };
    const cy = f.y - 50 * hScale(f);
    burst(f.x, cy, ['#4dff6a', '#ffffff', '#b6ffbe'], 26, 0, Math.PI, 520, { grav: 0 });
    auraWaves.push({ x: f.x, y: cy, t: 0, dur: H_SPHERE.grow, max: hSphereR(f, a.sph.c), color: '#ffffff' });
    shake = Math.max(shake, 8 + 6 * a.sph.c); sfx.blast();
  },
  step(f, a, dt) {
    if (a.phase !== 'active' || !a.sph || a.sph.popped) return false;
    f.vx = 0; f.vy = 0;                                              // (rooted while it's out - in the air too)
    const S = a.sph, cy = f.y - 50 * hScale(f), Rm = hSphereR(f, S.c), tA = a.t;   // (a.t counts from the start of the active phase)
    const R = Rm * easeOut(clamp(tA / H_SPHERE.grow, 0, 1));
    S.R = R;
    for (const t of fighters) {                                      // ITS EDGE reaches them: CAUGHT
      if (t === f || S.caught.has(t) || allies(f, t) || t.respawnTimer > 0 || !circleHitsFighter(f.x, cy, R, t)) continue;
      applyHit(t, H_SPHERE.grab, Math.sign(f.x - t.x) || -f.face, S.mult, t.x, t.y - 50, { fighter: f });
      if (t.action && t.action.type === 'hitstun') { S.caught.add(t); burst(t.x, t.y - 50, ['#4dff6a', '#ffffff'], 8, 0, Math.PI, 300, { grav: 0 }); }
    }
    for (const t of S.caught) {                                      // HELD in the middle of it
      if (!fighters.includes(t) || t.respawnTimer > 0 || !(t.action && t.action.type === 'hitstun')) { S.caught.delete(t); continue; }
      const k = Math.min(1, dt * H_SPHERE.pull), side = Math.sign(t.x - f.x) || 1;
      t.x += (f.x + side * 46 - t.x) * k; t.y += (cy + 44 - t.y) * k; t.vx = t.vy = 0; t.ground = false;
      t.action.dur = Math.max(t.action.dur, t.action.t + 0.12);
    }
    if ((S.tickT -= dt) <= 0) {                                      // crackling the whole time
      S.tickT = H_SPHERE.tick;
      for (const t of S.caught) { applyHit(t, H_SPHERE.burn, Math.sign(t.x - f.x) || f.face, S.mult, t.x, t.y - 50, { fighter: f }); t.vx = t.vy = 0; }
    }
    if (Math.random() < dt * 24) bolt(f.x + (Math.random() - 0.5) * R * 1.5, cy + (Math.random() - 0.5) * R * 1.5, Math.random() * Math.PI * 2, 22, 0.06, Math.random() < 0.5 ? '#ffffff' : '#4dff6a');
    if (a.t >= a.move.active - dt * 1.5 && !S.popped) {   // IT POPS: everyone in it blown away
      S.popped = true;
      for (const t of S.caught) applyHit(t, H_SPHERE.pop, Math.sign(t.x - f.x) || f.face, S.mult * (1 + 0.25 * S.c), t.x, t.y - 50, { fighter: f });
      for (let k = 0; k < 2; k++) auraWaves.push({ x: f.x, y: cy, t: -k * 0.05, dur: 0.3, max: Rm * (1.1 + k * 0.2), color: k ? '#4dff6a' : '#ffffff' });
      burst(f.x, cy, ['#4dff6a', '#ffffff', '#b6ffbe'], 30, 0, Math.PI, 640, { grav: 0 });
      if (S.caught.size) { impactFrame = Math.max(impactFrame, 0.05); impactAt = { x: f.x, y: cy, ang: 0, all: true, focus: true }; hitstop = Math.max(hitstop, 0.06); sfx.huge(); }
      shake = Math.max(shake, 10 + 6 * S.c); sfx.blast();
    }
    return false;
  } };
// the ball in his palm while he charges it: grows with the charge, ki swirling round it
function drawHunterBalls() {
  for (const f of fighters) {
    const a = f.action;
    if (!a || a.type !== 'attack' || !a.move || !a.move.hBall || (a.phase !== 'startup' && a.phase !== 'charge') || f.respawnTimer > 0) continue;
    const tips = figureTips(f); if (!tips) continue;
    const sm = f.sizeMul || 1, h = { x: f.x + (tips.hA.x - f.x) * sm, y: f.y + (tips.hA.y - f.y) * sm };
    const c = a.phase === 'charge' ? clamp((a.charge || 0) / MAX_CHARGE, 0, 1) : clamp(a.t / a.move.startup, 0, 1) * 0.15;
    const r = (6 + 15 * c) * hScale(f) / HS, sp = time * 18;
    ctx.save();
    if (sketch) {
      ctx.strokeStyle = inkOf(f); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(h.x, h.y - r * 0.6, r, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(h.x, h.y - r * 0.6, r * 0.55, sp, sp + 4); ctx.stroke(); ctx.restore(); continue;
    }
    const cy = h.y - r * 0.6;
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(h.x, cy, 0, h.x, cy, r * 2.2);
    g.addColorStop(0, 'rgba(220,255,225,0.95)'); g.addColorStop(0.4, 'rgba(77,255,106,0.6)'); g.addColorStop(1, 'rgba(77,255,106,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(h.x, cy, r * 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.6;                 // the swirl
    for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(h.x, cy, r * (0.45 + k * 0.2), sp + k * 2.1, sp + k * 2.1 + 2.4); ctx.stroke(); }
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#eaffee'; ctx.beginPath(); ctx.arc(h.x, cy, r * 0.42, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}
// DOWN K - GIGANTIC BARRIER: a SPHERE of green ki snaps up round him - everyone caught in it is hit as it forms, and it keeps
// BURNING anyone inside it. It's a SHIELD too: while it's up, hits and shots break on it (not ultimates). It holds for a
// second with him stuck inside it... and while he's in there, every press of K (his ki blast) fires a spray of KI BLASTS
// out of it in random directions. Its size grows with his rage form.
const H_AURA = { r: 150, perForm: 0.3, hit: { dmg: 8, base: 360, growth: 4.2, angle: 60 } };
const hAuraR = f => H_AURA.r * (hScale(f) / HS) * (1 + H_AURA.perForm * (f.hForm || 0));
const H_ORB = { size: 0.78, hold: 1.0, tick: 0.15, burn: { dmg: 1.2, base: 160, growth: 0.6, angle: 60 }, blasts: 3, cd: 0.09,
                shot: { speed: 900, r: 10, dmg: 4, base: 240, growth: 3, angle: 35, life: 1.0 } };
const hOrbR = f => hAuraR(f) * H_ORB.size;
const hOrbUp = f => !!(f.action && f.action.type === 'attack' && f.action.move && f.action.move.hOrb && f.action.phase === 'active' && f.respawnTimer <= 0);
HUNTER_MOVES.downRanged = { name: 'Gigantic Barrier', startup: 0.14, active: H_ORB.hold, endlag: 0.3, landLag: 0.14, armor: true, noClash: true, hitboxes: [], hOrb: true,
  floatWhile(f, a) { return a.phase === 'active'; },              // (held up in it - in the air too)
  wind: pose({ bob: -12, lean: 0.2, armA: [0.5, -1.6], armB: [-0.4, -1.6], legA: [0.9, 1.0], legB: [-0.8, 0.6] }),      // gathering it in, hunched
  strike: pose({ bob: -6, lean: -0.15, armA: [2.0, 0.6], armB: [-2.0, -0.6], legA: [0.8, 0.6], legB: [-0.8, 0.6] }),    // arms out, holding the barrier up
  step(f, a, dt, inp) {
    const S = hScale(f), cy = f.y - 50 * S, R = hOrbR(f);
    if (a.phase === 'startup') {                                    // the ki rushing in
      if (!f.ground) f.vy = Math.min(f.vy, 60);
      if (Math.random() < dt * 60) { const ang = Math.random() * Math.PI * 2, d = R * 1.1;
        particles.push({ x: f.x + Math.cos(ang) * d, y: cy + Math.sin(ang) * d, vx: -Math.cos(ang) * d * 6, vy: -Math.sin(ang) * d * 6, life: 0.15, max: 0.15, size: 2, color: Math.random() < 0.4 ? '#ffffff' : '#4dff6a', type: 'bit', grav: 0 }); }
      shake = Math.max(shake, 3 + 2 * (f.hForm || 0));
      return false;
    }
    if (a.phase !== 'active') return false;
    f.vx = 0; f.vy = 0;                                              // STUCK in it (in the air too: it holds him there)
    if (!a.up) {                                                    // IT SNAPS UP - everyone caught inside is hit
      a.up = true; a.tickT = H_ORB.tick; a.cd = 0.12;
      for (let k = 0; k < 3; k++) auraWaves.push({ x: f.x, y: cy, t: -k * 0.05, dur: 0.35, max: R * (0.9 + k * 0.15), color: k === 1 ? '#ffffff' : '#4dff6a' });
      burst(f.x, cy, ['#4dff6a', '#ffffff', '#b6ffbe'], 34, 0, Math.PI, 600, { grav: 0 });
      impactFrame = Math.max(impactFrame, 0.05); impactAt = { x: f.x, y: cy, ang: 0, all: true, focus: true, invert: (f.hForm || 0) >= 2 };
      shake = Math.max(shake, 12 + 3 * (f.hForm || 0)); hitstop = Math.max(hitstop, 0.05); sfx.huge(); sfx.blast();
      ubSweep(f, f.x, cy, R, H_AURA.hit.dmg * powerOf(f), f.face, {}, 'w');
      for (const t of fighters) {
        if (t === f || allies(f, t) || t.respawnTimer > 0 || !circleHitsFighter(f.x, cy, R, t)) continue;
        a.hit.add(t); applyHit(t, H_AURA.hit, Math.sign(t.x - f.x) || f.face, powerOf(f), t.x, t.y - 50, { fighter: f });
      }
    }
    // it keeps BURNING anyone inside it
    if ((a.tickT -= dt) <= 0) {
      a.tickT = H_ORB.tick;
      ubSweep(f, f.x, cy, R, H_ORB.burn.dmg * powerOf(f), f.face, {}, 'w');
      for (const t of fighters) {
        if (t === f || allies(f, t) || t.respawnTimer > 0 || !circleHitsFighter(f.x, cy, R, t)) continue;
        applyHit(t, { ...H_ORB.burn, noStop: true }, Math.sign(t.x - f.x) || f.face, powerOf(f), t.x, t.y - 50, { fighter: f });
        burst(t.x, t.y - 50, ['#4dff6a', '#ffffff'], 4, 0, Math.PI, 260, { grav: 0 });
      }
    }
    // it's a SHIELD: shots that reach it break on it (not an ultimate's)
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const q = projectiles[i];
      if (!q || q.owner === f || (q.owner && allies(f, q.owner)) || q.kind === 'beam' || ultProjectile(q) || q.x === undefined) continue;
      if (Math.hypot(q.x - f.x, q.y - cy) > R + (q.r || 8)) continue;
      burst(q.x, q.y, ['#4dff6a', '#ffffff'], 10, 0, Math.PI, 360, { grav: 0 }); ring(q.x, q.y); sfx.block();
      projectiles.splice(i, 1);
    }
    // K inside it: a spray of KI BLASTS out of it, in random directions
    a.cd -= dt;
    if (inp && inp.spcTap && a.cd <= 0) {
      a.cd = H_ORB.cd;
      const sh = H_ORB.shot;
      for (let k = 0; k < H_ORB.blasts; k++) {
        const ang = Math.random() * Math.PI * 2, ox = Math.cos(ang), oy = Math.sin(ang);
        projectiles.push({ owner: f, x: f.x + ox * R * 0.85, y: cy + oy * R * 0.85, vx: ox * sh.speed, vy: oy * sh.speed, r: sh.r, dmg: sh.dmg, base: sh.base, growth: sh.growth,
                           angle: sh.angle, mult: powerOf(f), life: sh.life, kind: 'orb', color: kiColor(f), hit: new Set(), pierce: false, trail: [], grav: 0 });
      }
      burst(f.x, cy, ['#4dff6a', '#ffffff'], 8, 0, Math.PI, 300, { grav: 0 }); sfx.beam ? sfx.beam(0.3) : sfx.whoosh(false);
    }
    if (Math.random() < dt * 20) bolt(f.x + (Math.random() - 0.5) * R * 1.4, cy + (Math.random() - 0.5) * R * 1.4, Math.random() * Math.PI * 2, 24, 0.06, Math.random() < 0.5 ? '#ffffff' : '#4dff6a');
    return false;
  } };
// (drawn IN FRONT of him) the BARRIER: a green sphere - see-through, a bright rim, a sheen, crackling
function drawHunterOrbs() {
  for (const f of fighters) {                                       // the CATCH SPHERE, swelling out
    const a = f.action;
    if (!a || a.type !== 'attack' || !a.move || !a.move.hSphere || a.phase !== 'active' || !a.sph || !(a.sph.R > 2) || f.respawnTimer > 0) continue;
    const cy = f.y - 50 * hScale(f), r = a.sph.R * (1 + 0.025 * Math.sin(time * 34)), al = a.sph.popped ? 0.4 : 1;
    ctx.save(); ctx.globalAlpha = al;
    if (sketch) { ctx.strokeStyle = MARKERS[3]; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(f.x, cy, r, 0, Math.PI * 2); ctx.stroke(); }
    else {
      const g = ctx.createRadialGradient(f.x, cy, r * 0.2, f.x, cy, r);
      g.addColorStop(0, 'rgba(230,255,235,0.35)'); g.addColorStop(0.6, 'rgba(77,255,106,0.2)'); g.addColorStop(1, 'rgba(182,255,190,0.6)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, cy, r, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(200,255,210,0.95)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(f.x, cy, r, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2;   // (ki swirling round inside it)
      for (let k = 0; k < 3; k++) { const sp = time * (9 + k * 3) + k * 2; ctx.beginPath(); ctx.arc(f.x, cy, r * (0.5 + k * 0.15), sp, sp + 2.2); ctx.stroke(); }
    }
    ctx.restore();
  }
  for (const f of fighters) {
    if (!hOrbUp(f)) continue;
    const a = f.action, S = hScale(f), cy = f.y - 50 * S, R = hOrbR(f), k = clamp(a.t / 0.08, 0, 1), end = clamp((a.move.active - a.t) / 0.12, 0, 1);
    const r = R * (0.6 + 0.4 * easeOut(k)) * (1 + 0.03 * Math.sin(time * 30)), al = Math.min(1, end * 1.5);
    ctx.save(); ctx.globalAlpha = al;
    if (sketch) {
      ctx.strokeStyle = MARKERS[3]; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(f.x, cy, r, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(f.x, cy, r * 0.82, -2.4, -1.2); ctx.stroke();
    } else {
      const g = ctx.createRadialGradient(f.x, cy, r * 0.35, f.x, cy, r);
      g.addColorStop(0, 'rgba(77,255,106,0.05)'); g.addColorStop(0.75, 'rgba(77,255,106,0.22)'); g.addColorStop(1, 'rgba(182,255,190,0.55)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, cy, r, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(182,255,190,0.9)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(f.x, cy, r, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(f.x, cy, r * 0.8, -2.5, -1.4); ctx.stroke();   // (the sheen)
    }
    ctx.restore();
  }
}
Object.assign(HUNTER_MOVES, { downGround: hStompMove(0) });
for (let k = 1; k < H_STOMP.n; k++) HUNTER_MOVES['stomp' + (k + 1)] = hStompMove(k);
               // (the same in the air)
const H_CRUSH = { grabT: 0.14, grabR: 62, carry: 0.2, fall: 1900, ball: 0.2, maxFall: 0.9,
                  ki: { dmg: 6, base: 0, growth: 0 }, slam: { dmg: 8, base: 400, growth: 4.8, angle: 82 }, drop: { dmg: 4, base: 320, growth: 3, angle: 70 } };
function stepHunterCrusher(f, a, dt) {
  if (a.phase !== 'active') return false;
  const F = f.face, S = hScale(f), C = H_CRUSH, T = a.t;
  const v0 = a.held, v = hunterHeld(f, a);
  if (v0 && !v) { a.phase = 'end'; a.t = 0; a.poseOverride = null; return true; }
  if (!v) {                                                       // THE GRAB: both hands up, right where he stands (no dash)
    if (T >= C.grabT) { a.phase = 'end'; a.t = 0; a.poseOverride = null; return true; }   // missed
    if (f.ground) f.vx *= 0.5; else { f.vx *= 0.9; f.vy = Math.min(f.vy, 120); a.air = true; }
    a.poseOverride = pose({ bob: -4, armA: [2.7, 0.1], armB: [2.5, 0.25], legA: [0.5, 0.5], legB: [-0.4, 0.3], lean: 0.05 });
    const gx = f.x + F * 26 * S / HS, gy = f.y - 100 * S;
    ubSweep(f, gx, gy, C.grabR * S / HS, 8 * powerOf(f), F, a, 'grab');
    for (const t of fighters) if (canBeGrabbed(f, t) && circleHitsFighter(gx, gy, C.grabR * S / HS, t)) { if (grabParried(f, t, gx, gy)) return true; hunterCatch(f, a, t); a.c0 = T; break; }
    return true;
  }
  // CAUGHT: straight back DOWN with them under him - steered back over the stage so it's never a suicide
  const D = T - a.c0;
  a.air = false;                                                  // (touching down is HIS to handle: the slam - not a normal landing)
  const L = stageL() + 60, R = stageR() - 60;
  if (f.x < L || f.x > R) f.vx = Math.sign((L + R) / 2 - f.x) * 520; else f.vx = 0;
  f.vy = D < C.carry ? -900 * (1 - D / C.carry) : C.fall;        // (carries them up a little higher first - then DOWN)
  if (D < C.carry) f.ground = false;
  v.vx = v.vy = 0; v.x = f.x + F * 34 * S; v.y = f.y; v.action.spin = F * Math.PI; v.face = -F;   // (upside down in front of him, head first)
  a.poseOverride = pose({ bob: -4, lean: 0.2, armA: [1.0, -0.4], armB: [0.6, -0.6], legA: [0.6, 1.4], legB: [-0.3, 1.0], grip: [26, -10] });
  if (!a.kiDone && D >= C.ball) {                                 // THE KI BALL, point blank into their chest
    a.kiDone = true;
    hunterTick(f, v, C.ki.dmg);
    const bx = v.x, by = v.y - 40 * S;
    burst(bx, by, ['#4dff6a', '#ffffff', '#b6ffbe'], 26, 0, Math.PI, 600, { grav: 0 });
    auraWaves.push({ x: bx, y: by, t: 0, dur: 0.3, max: 90, color: '#4dff6a' });
    impactFrame = Math.max(impactFrame, 0.06); impactAt = { x: bx, y: by, ang: 0, all: false, focus: true };
    hitstop = Math.max(hitstop, 0.06); shake = Math.max(shake, 14); sfx.blast(); sfx.hit(0.8);
  }
  if (Math.random() < dt * 40) burst(f.x, f.y - 60, ['#4dff6a', '#ffffff'], 1, -Math.PI / 2, 0.4, 300, { grav: 0 });
  if (!a.kiDone && f.ground) { a.kiDone = true; hunterTick(f, v, C.ki.dmg); }   // (landed before the ki ball: it still goes in)
  if (f.ground && D > C.carry) {                                  // SLAMMED into the floor
    hunterLetGo(a); v.action = null; v.x = f.x + F * 26 * S; v.y = f.y; v.drawZ = 0;
    painfulSlam(v, v.x, v.y, 1, true);
    knock(v, C.slam, F, powerOf(f), v.x, v.y - 20);
    a.phase = 'end'; a.t = 0; a.poseOverride = null; f.vx = 0;
    return true;
  }
  if (D >= C.maxFall) {                                          // (still no floor under them: let them go)
    hunterLetGo(a); v.action = null;
    knock(v, C.drop, F, powerOf(f), v.x, v.y - 30);
    a.phase = 'end'; a.t = 0; a.poseOverride = null;
  }
  return true;
}
const H_BREAK = { rise: 0.22, speed: 1000, grabR: 54, hold: 0.16,
                  blast: { dmg: 10, base: 430, growth: 4.6, angle: 50 }, self: { vx: 380, vy: -720 } };
function stepHunterBreaker(f, a, dt, inp) {
  if (a.phase !== 'active') return false;
  const F = f.face, S = hScale(f), B = H_BREAK, T = a.t;
  if (!a.started2) {                                              // the recovery boost: once per trip in the air
    a.started2 = true; a.boost = !f.upSpecialUsed || f.ground; f.upSpecialUsed = true;
    a.drift = inp && inp.dir ? inp.dir * 0.35 : 0;                // (a little steering left / right)
    burst(f.x, f.y, ['#4dff6a', '#ffffff'], 14, Math.PI / 2, 1.2, 500); sfx.whoosh(true);
  }
  const v0 = a.held, v = hunterHeld(f, a);
  if (v0 && !v) { a.phase = 'end'; a.t = 0; a.poseOverride = null; return true; }
  const kiBoom = (x, y) => {
    for (let k = 0; k < 3; k++) auraWaves.push({ x, y, t: -k * 0.05, dur: 0.4, max: 120 + k * 50, color: k === 1 ? '#ffffff' : '#4dff6a' });
    burst(x, y, ['#4dff6a', '#ffffff', '#b6ffbe'], 40, 0, Math.PI, 800, { grav: 0 });
    impactFrame = Math.max(impactFrame, 0.08); impactAt = { x, y, ang: 0, all: true, focus: true, invert: true };
    shake = Math.max(shake, 18); hitstop = Math.max(hitstop, 0.08); sfx.blast(); sfx.huge();
  };
  if (!v) {                                                       // THE DASH UP
    if (T >= B.rise) {                                            // nobody caught: no blast - he just tops out
      a.phase = 'end'; a.t = 0; a.poseOverride = null; f.vy = Math.min(f.vy, -150);
      return true;
    }
    if (a.boost) { f.vy = -B.speed; f.vx = F * B.speed * a.drift + F * 120; } else { f.vy = Math.min(f.vy, -200); }
    f.ground = false; a.air = true;
    a.poseOverride = pose({ armA: [2.6, 0], armB: [2.4, 0.2], legA: [0.2, 0.4], legB: [-0.2, 0.3], lean: 0.1 });
    a.ghostT = (a.ghostT || 0) - dt;
    if (a.ghostT <= 0) { a.ghostT = 0.03; ghosts.push({ fig: figureOf(f), life: 0.15, max: 0.15, color: '#4dff6a' }); }
    const gx = f.x + F * 24 * S / HS, gy = f.y - 110 * S;
    ubSweep(f, gx, gy, B.grabR * S / HS, 8 * powerOf(f), F, a, 'grab');
    for (const t of fighters) if (canBeGrabbed(f, t) && circleHitsFighter(gx, gy, B.grabR * S / HS, t)) { if (grabParried(f, t, gx, gy)) return true; hunterCatch(f, a, t); a.c0 = T; break; }
    return true;
  }
  // CAUGHT: they stay RIGHT WHERE HE CAUGHT THEM - he's pulled in to them (not them to him), ki building between them... then it BLOWS
  const D = T - a.c0;
  if (a.cx === undefined) { a.cx = v.x; a.cy = v.y; a.cg = v.ground; }
  const k = 1 - Math.exp(-dt * 45), tx = a.cx - F * 34 * S, ty = a.cg ? a.cy : a.cy + 20 * S;
  f.x += (tx - f.x) * k; f.y += (ty - f.y) * k; f.vx = f.vy = 0; f.ground = false;
  v.vx = v.vy = 0; v.x = a.cx; v.y = a.cy; v.action.spin = 0; v.face = -F;
  a.poseOverride = pose({ lean: 0.2, armA: [1.6, -0.2], armB: [1.4, -0.3], legA: [0.6, 1.0], legB: [-0.3, 0.7], grip: [34, -70] });
  if (Math.random() < dt * 60) { const ang = Math.random() * Math.PI * 2; particles.push({ x: v.x + Math.cos(ang) * 50, y: v.y - 60 + Math.sin(ang) * 50, vx: -Math.cos(ang) * 260, vy: -Math.sin(ang) * 260, life: 0.18, max: 0.18, size: 2, color: '#4dff6a', type: 'bit', grav: 0 }); }
  if (D >= B.hold) {
    const bx = (f.x + v.x) / 2, by = f.y - 70 * S;
    hunterLetGo(a); v.action = null;
    kiBoom(bx, by);
    knock(v, B.blast, F, powerOf(f), bx, by);
    f.vx = -F * B.self.vx; f.vy = B.self.vy;                    // (the blast throws HIM back too - up and away from them)
    a.phase = 'end'; a.t = 0; a.poseOverride = null;
  }
  return true;
}
function hunterLetGo(a) { a.held = null; a.whipVictim = null; }
function hunterHeld(f, a) {                       // (still got them? a KO / something else can take them away)
  const v = a.held;
  if (v && (!v.action || v.action.type !== 'whipped' || v.action.holder !== f || v.respawnTimer > 0)) { hunterLetGo(a); return null; }
  return v;
}
function hunterCatch(f, a, t) {
  t.shielding = false; t.vx = t.vy = 0; t.face = -f.face;
  t.action = { type: 'whipped', t: 0, holder: f, spin: 0 };
  a.held = t; a.whipVictim = t; a.c0 = a.t;
  sfx.grab(); hitstop = Math.max(hitstop, 0.08); shake = Math.max(shake, 10);
  burst(t.x, t.y - 60, ['#ffffff', HUNTER_RAGE.color], 12, 0, Math.PI, 340, { grav: 200 });
}
function hunterTick(f, v, dmg) {                  // a bit of damage with no knockback (the grind)
  const d = dmg * powerOf(f);
  v.damage += d; if (!v.transformed) v.ult = Math.min(ULT_MAX, (v.ult || 0) + d);
  v.hitFlash = 0.06;
}
function stepHunterExpress(f, a, dt) {
  if (a.phase !== 'active') return false;
  const F = f.face, S = hScale(f), E = H_EXPRESS, s = Math.sin(a.t * 26);
  const edgeX = F > 0 ? stageR() - 16 : stageL() + 16;
  const onMain = f.ground && !f.onPlatform;
  const v0 = a.held, v = hunterHeld(f, a);
  if (v0 && !v) { a.phase = 'end'; a.t = 0; a.poseOverride = null; return true; }
  if (!v) {
    if (a.t >= E.run || !f.ground) { f.vx *= 0.3; a.phase = 'end'; a.t = 0; a.poseOverride = null; dust(f.x, f.y, 8, 1.4); return true; }   // MISSED: skids, wide open
    f.vx = F * E.speed;
    if (onMain && (F > 0 ? f.x + f.vx * dt > edgeX : f.x + f.vx * dt < edgeX)) { f.x = edgeX; f.vx = 0; }
    a.poseOverride = pose({ lean: 0.75, bob: -8, legA: [s * 1.1, 0.5], legB: [-s * 1.1, 0.5], armA: [1.7, 0.1], armB: [-1.2, -0.4] });
    a.ghostT = (a.ghostT || 0) - dt;
    if (a.ghostT <= 0) { a.ghostT = 0.035; ghosts.push({ fig: figureOf(f), life: 0.16, max: 0.16, color: HUNTER_RAGE.color }); }
    if (Math.random() < dt * 30) dust(f.x - F * 10, f.y, 2, 1);
    const gx = f.x + F * 34 * S, gy = f.y - 50 * S;
    ubSweep(f, gx, gy, E.grabR * S / HS, 8 * powerOf(f), F, a, 'grab');
    for (const t of fighters) if (canBeGrabbed(f, t) && circleHitsFighter(gx, gy, E.grabR * S / HS, t)) { if (grabParried(f, t, gx, gy)) return true; hunterCatch(f, a, t); break; }
    return true;
  }
  // THE DRAG: their face ground into the floor in front of him, his hand on the back of their head
  const T = a.t - a.c0;
  f.vx = F * E.dragSpeed;
  const edge = onMain && (F > 0 ? f.x + f.vx * dt >= edgeX : f.x + f.vx * dt <= edgeX);
  if (edge) { f.x = edgeX; f.vx = 0; }
  v.x = f.x + F * (24 * S + 40); v.y = f.y + 40; v.vx = v.vy = 0; v.face = -F; v.action.spin = F * Math.PI / 2;   // (hip pivot: lying flat, head at his hand)
  a.poseOverride = pose({ lean: 0.95, bob: -18, legA: [s * 1.1, 0.6], legB: [-s * 1.1, 0.6], grip: [24, -16], armB: [-1.0, -0.4] });
  a.tickT = (a.tickT || 0) - dt;
  if (a.tickT <= 0) {
    a.tickT = E.tick; hunterTick(f, v, E.tickDmg);
    burst(f.x + F * 24 * S, f.y - 4, ['#ffd23f', '#ffffff', '#cdb79a'], 5, F > 0 ? Math.PI : 0, 0.7, 420, { grav: 400 });
    dust(f.x + F * 24 * S, f.y, 3, 1.4); shake = Math.max(shake, 6); sfx.hit(0.25);
  }
  if (T >= E.drag || edge || !f.ground) {                        // ...and HURLS them (at the edge: off it)
    hunterLetGo(a);
    v.action = null; v.y = f.y - 4;
    knock(v, edge ? E.edgeFling : E.fling, F, powerOf(f), v.x, v.y - 30);
    if (v.action && v.action.type === 'hitstun' && !v.action.crit) v.action.dur += THROW_HITSTUN_BONUS;
    f.shellTrack = { t: v, n: 2, until: time + H_SHELL.track.time };   // (his next two Blaster Shells HOME in on them)
    shake = Math.max(shake, 16); dust(v.x, f.y, 14, 2); ring(v.x, f.y - 20); sfx.slam();
    f.vx = 0; a.phase = 'end'; a.t = 0;
    a.poseOverride = pose({ lean: 0.55, bob: -10, armA: [1.9, -0.1], armB: [-1.0, -0.6], legA: [0.9, 0.7], legB: [-0.8, 0.3] });
  }
  return true;
}
function stepHunterBuster(f, a, dt) {
  if (a.phase === 'end' && a.whiff && Math.random() < dt * 6) burst(f.x, f.y - 70 * hScale(f), SWEAT, 1, -Math.PI / 2, 0.6, 120);   // (stuck, panting)
  if (a.phase !== 'active') return false;
  const F = f.face, S = hScale(f), B = H_BUSTER;
  const v0 = a.held, v = hunterHeld(f, a);
  if (v0 && !v) { a.phase = 'end'; a.t = a.move.endlag - 0.3; a.poseOverride = null; return true; }
  if (!v) {
    if (a.t > a.move.active) { a.phase = 'end'; a.t = 0; a.whiff = true; return true; }   // MISSED: stuck in it
    const gx = f.x + F * B.reach * S / HS, gy = f.y - 50 * S;
    ubSweep(f, gx, gy, B.r * S / HS, 8 * powerOf(f), F, a, 'grab');
    for (const t of fighters) if (canBeGrabbed(f, t) && circleHitsFighter(gx, gy, B.r * S / HS, t)) { if (grabParried(f, t, gx, gy)) return true; hunterCatch(f, a, t); a.y0 = f.y; break; }
    if (!a.held) return true;
  }
  const t = a.held, T = a.t - a.c0;
  a.air = false;
  const hold = (dx, dy, spin) => { t.vx = t.vy = 0; t.x = f.x + F * dx * S; t.y = f.y + dy * S; t.action.spin = spin; t.face = -F; };
  if (T < B.lift) {                                              // 1. HOISTED overhead
    const k = easeOut(T / B.lift);
    f.vx = 0; f.vy = 0;
    hold(lerp(30, 4, k), lerp(0, -92, k), F * (Math.PI / 2) * k);
    a.poseOverride = pose({ lean: -0.1 * k, bob: -10 + 6 * k, legA: [0.6, 0.7], legB: [-0.5, 0.4], grip: [lerp(28, 4, k), lerp(-50, -104, k)] });
    return true;
  }
  if (T < B.lift + B.leap) {                                     // 2. LEAPS up with them
    const k = easeOut((T - B.lift) / B.leap);
    f.vx = 0; f.vy = 0; f.ground = false; f.y = a.y0 - 2 - B.height * k;
    hold(4, -92, F * Math.PI / 2);
    a.poseOverride = pose({ lean: -0.15, bob: -2, legA: [0.9, 1.4], legB: [0.3, 1.0], grip: [4, -104] });
    if (!a.leapFx) { a.leapFx = true; dust(f.x, a.y0, 16, 2.2); ring(f.x, a.y0); sfx.whoosh(true); }
    return true;
  }
  // 3. CRASHES down, driving them head-first into the floor in front of him
  const k = clamp((T - B.lift - B.leap) / 0.14, 0, 1);
  f.vx = 0; f.vy = B.fall;
  hold(lerp(4, 40, k), lerp(-92, -10, k), F * lerp(Math.PI / 2, Math.PI, k));
  a.poseOverride = pose({ lean: lerp(-0.15, 0.8, k), bob: lerp(-2, -20, k), legA: [0.9, 1.3], legB: [-0.4, 0.8], grip: [lerp(4, 34, k), lerp(-104, -20, k)] });
  a.ghostT = (a.ghostT || 0) - dt;
  if (a.ghostT <= 0) { a.ghostT = 0.025; ghosts.push({ fig: figureOf(f), life: 0.14, max: 0.14, color: HUNTER_RAGE.color }); }
  if (f.ground) {
    const cx = f.x + F * 40 * S, gy = f.y;
    hunterLetGo(a); t.action = null; t.x = cx; t.y = gy;
    painfulSlam(t, cx, gy, 2, true);
    knock(t, B.hit, F, powerOf(f), cx, gy - 30);
    if (t.action && t.action.type === 'hitstun' && !t.action.crit) t.action.dur += THROW_HITSTUN_BONUS;
    impactFrame = Math.max(impactFrame, 0.14); impactAt = { x: cx, y: gy - 20, ang: Math.PI / 2, all: true, focus: true, invert: true };
    hitstop = Math.max(hitstop, 0.22); shake = Math.max(shake, 30); camPunch = 1;
    dust(cx, gy, 30, 3.2); ring(cx, gy - 10); ring(cx, gy - 40);
    cracks.push({ x: cx, y: gy, life: 4, max: 4, seed: (cx * 3.7) % 1000, size: 2 });
    painTexts.push({ x: cx, y: gy - 170, t: 0.8, max: 0.8, text: 'GIGANTIC BUSTER!', big: true });
    sfx.slam(); sfx.slam(); sfx.clash(true);
    a.phase = 'end'; a.t = a.move.endlag - 0.3; f.vx = 0;          // (a landed Buster recovers quickly - only the whiff is slow)
    a.poseOverride = pose({ lean: 0.85, bob: -22, legA: [1.1, 1.5], legB: [-0.6, 0.9], armA: [1.2, 0], armB: [-1.4, -0.4] });
    return true;
  }
  if (T > B.lift + B.leap + 0.8) {                               // (never found the floor - off the stage: lets go)
    hunterLetGo(a); t.action = null; knock(t, B.drop, F, powerOf(f), t.x, t.y - 40);
    a.phase = 'end'; a.t = a.move.endlag - 0.3;
  }
  return true;
}
function stepHunterChoke(f, a, dt) {
  if (a.phase !== 'active') return false;
  const F = f.face, S = hScale(f), C = H_CHOKE;
  const v0 = a.held, v = hunterHeld(f, a);
  if (v0 && !v) { a.phase = 'end'; a.t = 0; a.poseOverride = null; return true; }
  if (!v) {
    if (a.t >= C.dive || f.ground) { a.phase = 'end'; a.t = 0; f.vx *= 0.4; return true; }
    f.vx = F * C.vx; f.vy = C.vy;
    a.ghostT = (a.ghostT || 0) - dt;
    if (a.ghostT <= 0) { a.ghostT = 0.03; ghosts.push({ fig: figureOf(f), life: 0.16, max: 0.16, color: HUNTER_RAGE.color }); }
    const gx = f.x + F * 34 * S, gy = f.y - 56 * S;
    ubSweep(f, gx, gy, C.grabR * S / HS, 8 * powerOf(f), F, a, 'grab');
    for (const t of fighters) if (canBeGrabbed(f, t) && circleHitsFighter(gx, gy, C.grabR * S / HS, t)) { if (grabParried(f, t, gx, gy)) return true; hunterCatch(f, a, t); break; }
    return true;
  }
  const T = a.t - a.c0;
  a.air = false;
  f.vx = F * 220; f.vy = C.fall;                                 // plunges, holding them by the throat underneath him
  v.vx = v.vy = 0; v.x = f.x + F * 34 * S; v.y = f.y + 10; v.face = -F; v.action.spin = F * Math.PI * 0.35;
  a.poseOverride = pose({ lean: 0.7, bob: -10, legA: [0.8, 1.2], legB: [-0.3, 0.8], grip: [32, -40] });
  if (f.ground) {
    const cx = v.x, gy = f.y;
    hunterLetGo(a); v.action = null; v.y = gy;
    painfulSlam(v, cx, gy, 1, true);
    knock(v, C.slam, F, powerOf(f), cx, gy - 30);
    if (v.action && v.action.type === 'hitstun' && !v.action.crit) v.action.dur += THROW_HITSTUN_BONUS;
    for (const o of fighters) if (o !== v && canBeGrabbed(f, o) && circleHitsFighter(cx, gy - 20, 120, o)) applyHit(o, C.near, Math.sign(o.x - cx) || F, powerOf(f), o.x, o.y - 30, { fighter: f });
    hitstop = Math.max(hitstop, 0.16); shake = Math.max(shake, 22); dust(cx, gy, 22, 2.6); ring(cx, gy - 10);
    cracks.push({ x: cx, y: gy, life: 3, max: 3, seed: (cx * 5.3) % 1000, size: 1.4 });
    sfx.slam(); sfx.clash(false);
    a.phase = 'end'; a.t = 0; f.vx = 0;
    a.poseOverride = pose({ lean: 0.8, bob: -20, legA: [1.0, 1.4], legB: [-0.6, 0.9], armA: [1.3, 0], armB: [-1.2, -0.4] });
    return true;
  }
  if (T > 0.6) { hunterLetGo(a); v.action = null; knock(v, C.drop, F, powerOf(f), v.x, v.y - 40); a.phase = 'end'; a.t = 0; }   // (off the stage: lets go)
  return true;
}
// ---- CHAIN GRABS (King style): while holding someone, U again = the next link. They can mash out BETWEEN links. ----
const H_CHAIN = [
  { name: 'Arm Breaker', dur: 0.42, at: 0.26, dmg: 4 },
  { name: 'Backbreaker', dur: 0.52, at: 0.34, dmg: 5 },
  { name: 'Giant Swing', dur: 0.9, at: 0.72, fin: { dmg: 8, base: 560, growth: 7.2, angle: 28 } },
];
const HUNTER_CHAIN_MOVE = { name: 'Chain Grab', startup: 0, active: 9, endlag: 0, noClash: true, hitboxes: [], hChain: true,
  wind: HUNTER_IDLE, strike: HUNTER_IDLE, floatWhile: f => !f.ground, step(f, a, dt) { return stepHunterChain(f, a, dt); } };
function startHunterChain(f, v, n) {
  v.action = { type: 'whipped', t: 0, holder: f, spin: 0 };
  f.action = { type: 'attack', key: 'chain', move: HUNTER_CHAIN_MOVE, btn: 'grab', phase: 'active', t: 0, charge: 0, mult: 1, hit: new Set(),
               air: false, started: time, link: n, held: v, whipVictim: v, face0: f.face };
  sfx.grab(); sfx.whoosh(false);
}
function stepHunterChain(f, a, dt) {
  const v = hunterHeld(f, a), L = H_CHAIN[a.link], F = a.face0, S = hScale(f);
  if (!v) { f.action = { type: 'land', t: 0, dur: 0.15 }; return true; }
  f.vx = 0; if (!f.ground) f.vy = 0;
  const k = clamp(a.t / L.at, 0, 1), hit = !a.struck && a.t >= L.at;
  const place = (dx, dy, spin, z = 0) => { v.vx = v.vy = 0; v.x = f.x + F * dx * S; v.y = f.y + dy * S; v.action.spin = spin; v.face = -F; v.drawZ = z; };
  if (a.link === 0) {                                            // ARM BREAKER: wrenches their arm up behind them
    place(30, lerp(0, -8, k), F * lerp(0, 0.5, k));
    a.poseOverride = pose({ lean: lerp(0, 0.35, k), bob: -6, legA: [0.6, 0.6], legB: [-0.5, 0.3], grip: [lerp(28, 32, k), lerp(-60, -36, k)] });
  } else if (a.link === 1) {                                     // BACKBREAKER: hoisted up, then dropped across his knee
    const up = a.t < L.at * 0.6, u = up ? easeOut(a.t / (L.at * 0.6)) : clamp((a.t - L.at * 0.6) / (L.at * 0.4), 0, 1);
    const y = up ? lerp(0, -90, u) : lerp(-90, -48, u * u);
    place(lerp(30, 12, Math.min(1, a.t / (L.at * 0.6))), y, F * (Math.PI / 2) * Math.min(1, a.t / (L.at * 0.6)));
    a.poseOverride = pose({ lean: 0, bob: -8, legA: up ? [0.4, 0.3] : [1.5, 1.7], legB: [-0.3, 0.2], grip: [12, y - 12] });
  } else {                                                       // GIANT SWING: round and round by the ankles, then LET GO
    const th = a.t * 16;
    if (!a.struck) {
      f.face = Math.cos(th) >= 0 ? F : -F;
      place(Math.cos(th) * 62, -20, -F * Math.PI / 2 * Math.sign(Math.cos(th) || 1), Math.sin(th));
      a.poseOverride = pose({ lean: -0.2, bob: -10, legA: [0.7, 0.6], legB: [-0.6, 0.4], grip: [30, -40] });
      if (Math.floor(th / Math.PI) !== Math.floor((th - dt * 16) / Math.PI)) sfx.whoosh(true);
      if (Math.random() < dt * 40) ghosts.push({ fig: figureOf(v), life: 0.14, max: 0.14, color: '#ffffff' });
    }
  }
  if (hit) {
    a.struck = true;
    if (L.fin) {                                                 // the last link: hurled across the stage
      f.face = F; v.drawZ = 0;
      hunterLetGo(a); v.action = null; v.x = f.x + F * 50 * S; v.y = f.y - 20;
      knock(v, L.fin, F, powerOf(f), v.x, v.y - 30);
      if (v.action && v.action.type === 'hitstun' && !v.action.crit) v.action.dur += THROW_HITSTUN_BONUS;
      dust(f.x, f.y, 14, 2); sfx.launch(0.9);
      f.action = { type: 'land', t: 0, dur: 0.24 };
      return true;
    }
    hunterTick(f, v, L.dmg);
    if (a.link === 1) startXray(v, 'SPINE', v.x, v.y - 20, false);
    hitstop = Math.max(hitstop, 0.1); shake = Math.max(shake, 12);
    burst(v.x, v.y - 40, gore ? BLOOD : SWEAT, 10, -Math.PI / 2, 1, 380, { stain: gore });
    painTexts.push({ x: v.x, y: v.y - 120, t: 0.6, max: 0.6, text: a.link ? 'CRUNCH!' : 'CRACK!', big: false });
    sfx.hit(0.8); sfx.slam();
  }
  if (a.t >= L.dur) {                                            // back to holding them: U = the next link (or throw / mash out)
    v.drawZ = 0;
    f.action = { type: 'holding', t: 0, victim: v, pummelCD: 0, chain: a.link + 1 };
    v.action = { type: 'grabbed', t: 0, holder: f, escape: 0.45 + v.damage * 0.005 };
  }
  return true;
}
// ---- HIS ULTIMATES ----
// I (transformed) = ERASER CANNON: a sphere of green ki grows over his palm, then he hurls it - it explodes on whatever
// it touches (a Z vanish slips it; a perfect block sends it back at him). DOWN + I = GIGANTIC ROAR: a giant beam from his
// mouth. I WHILE HOLDING SOMEONE = GLACIER GRIND (see below).
const H_ERASER = { grow: 0.6, release: 0.74, end: 1.15, speed: 640, r: 34, blastR: 200, life: 1.6,
                   blast: { dmg: 24, base: 540, growth: 6.4, angle: 55 } };
const ERASER_KO_AT = 140;   // (ULT BALL mode: the ball is a sure KO only from this % up - under it, it's just its normal hit)
const H_ROAR = { wind: 1.38, beam: 3.3, end: 0.3 };   // (timed to sounds/battle/hunter-gigantic-roar.mp3: the charge, then the ROAR at 1.3s - the beam lasts the rest of the clip)
let roarSfxEl = null;
function playRoarSfx() {                                        // the Gigantic Roar clip (Broly's, 0:25 - 0:30 - the mp3 itself is cut)
  if (!soundOn) return null;
  try {
    if (!roarSfxEl) { roarSfxEl = new Audio('sounds/battle/hunter-gigantic-roar.mp3'); roarSfxEl.preload = 'auto'; }
    const c = roarSfxEl.cloneNode(); c.volume = clamp(1.0 * settings.master * settings.sfx, 0, 1); c.play().catch(() => {});
    return { el: c };
  } catch (e) { return null; }
}
const H_GRIND = { grip: 0.28, leap: 0.32, margin: 150, drag: 1.15, speed: 1350, tick: 0.08, tickDmg: 0.6, wall: 0.42, wallSpeed: 900, rise: 0.25,
                  iceW: 44, iceH: 150,                          // (the ice wall's blocks)
                  slams: 8, swing: 0.24, slamT: 0.14, whip: 0.2, hop: 70, turns: 1.5, slamDmg: 1.2, final: { dmg: 10, base: 560, growth: 6.5, angle: 72, ultFinal: true, xray: 'SPINE' } };
const HUNTER_ULT_BASE = { startup: 0, active: 99, endlag: 0, armor: true, noClash: true, hitboxes: [], hunterUlt: true, wind: HUNTER_IDLE, strike: HUNTER_IDLE,
                          floatWhile: f => !f.ground };   // (on the floor: normal gravity keeps him planted)
const HUNTER_ERASER = { ...HUNTER_ULT_BASE, name: 'Eraser Cannon', step(f, a, dt) { return stepHunterEraser(f, a, dt); } };
const HUNTER_ROAR   = { ...HUNTER_ULT_BASE, name: 'Gigantic Roar', step(f, a, dt) { return stepHunterRoar(f, a, dt); } };
const HUNTER_GRIND  = { ...HUNTER_ULT_BASE, name: 'Glacier Grind', step(f, a, dt) { return stepHunterGrind(f, a, dt); } };
// LEGENDARY 3's DRAGON FIST (see stepHunterDragonFist)
const H_DFIST = { wind: 0.12, dash: 0.34, dashSpeed: 1750, hitR: 56, dashDmg: 4, loop: 0.95, charge: 1.35, fly: 0.38, bite: 0.62, fade: 0.55,
                  away: 380, high: 190, coilR: 105, trail: 80, tick: 0.09, tickDmg: 1.1,
                  final: { dmg: 16, base: 620, growth: 7, angle: 40, ultFinal: true, xray: 'RIBS' } };
const DRAGON_GOLD = ['#ffd23f', '#fff3a8', '#ffaa1a', '#ffffff'];
const HUNTER_DFIST  = { ...HUNTER_ULT_BASE, name: 'Dragon Fist', dragonFist: true, step(f, a, dt) { return stepHunterDragonFist(f, a, dt); } };
const hunterUltAction = (f, m) => ({ type: 'attack', key: 'ult', move: m, btn: 'ult', phase: 'active', t: 0, charge: 0, mult: 1, hit: new Set(), air: false, started: time });
function hunterMouth(f) { const S = hScale(f); return { x: f.x + f.face * 9 * S, y: f.y - 96 * S }; }


// =====================================================================
//  HAILIE - Kunimitsu meets Wraith (her Hellcat skin): a knife, kunai she teleports to, a Rasengan, PORTALS, and the voices
//  telling her when to phase out. Extremely light (easy to launch) but she hits HARD. One more jump than anyone, a touch higher.
// =====================================================================
const HL = { red: '#d4202a', black: '#141414', gold: '#e8b23a', orange: '#ff7a1a', visor: '#7fd8ff' };
const H_KUNAI = { speed: 1650, life: 0.6, r: 9, stick: 6, upSpeed: 1750, upLife: 0.3, max: 2, holdT: 0.14 };   // (max: kunai stuck in someone at once; holdT: hold side K this long = throw another)
const H_RASEN = { full: 1.1, rush: 980, rushT: 0.36, blue: ['#7fd8ff', '#ffffff', '#3aa0ff'] };
const H_PORTAL = { r: 38, life: 15, cd: 1.0, reenter: 0.5 };   // (reenter: a FIGHTER who's just stepped out of a portal can't be taken by one for half a second - less accidental portalling. Shots don't wait.)   // (cd: through a portal = 1s before you can take one again - no portal-looping yourself off the stage)
const H_PHASE = { dur: 4, dbl: 0.3 };
const hPortalColor = f => (f && f.look && (f.look.portal || f.look.body)) || '#ff3a1a';
const H_POSE = {
  idle: pose({ lean: 0.2, bob: -12, legA: [0.75, 0.8], legB: [-0.6, 0.35], armA: [0.9, -1.5], armB: [0.5, -1.9] }),   // low, knife held forward
  throwW: pose({ lean: -0.1, bob: -6, legA: [0.6, 0.5], legB: [-0.5, 0.2], armA: [-1.6, -0.8], armB: [0.6, -1.6] }),
  throwS: pose({ lean: 0.35, bob: -8, legA: [0.8, 0.5], legB: [-0.7, 0.2], armA: [1.7, 0.05], armB: [-0.4, -1.2] }),
  palmW: pose({ lean: -0.05, bob: -10, legA: [0.7, 0.7], legB: [-0.6, 0.3], armA: [1.2, -0.4], armB: [0.9, -1.4] }),
  palm: pose({ lean: 0.5, bob: -12, legA: [1.0, 0.6], legB: [-0.9, 0.2], armA: [1.6, 0], armB: [-0.8, -0.6] }),
  stab: pose({ lean: 0.55, bob: -8, legA: [0.9, 0.6], legB: [-0.8, 0.2], armA: [1.6, 0.02], armB: [-0.9, -0.5] }),
  stab2: pose({ lean: 0.3, bob: -14, legA: [1.1, 0.9], legB: [-0.6, 0.3], armA: [2.2, 0.3], armB: [-1.2, -0.4] }),
  chest: pose({ lean: 0.75, bob: -10, legA: [1.15, 0.6], legB: [-1.0, 0.15], armA: [1.58, 0], armB: [-1.3, -0.3] }),
};
function hHit(f, t, h, hx, hy) { return applyHit(t, h, Math.sign(t.x - f.x) || f.face, powerOf(f), hx ?? t.x, hy ?? t.y - 55, { fighter: f }); }
// ---- the KUNAI: thrown (side K), it STICKS in whoever it hits; side K again = teleport to it (or to them, with a stab -
//      then a grab that throws them at her nearest portal). Up K: thrown straight up, and she teleports to it.
// a kunai: a leaf-shaped steel blade, a cord-wrapped grip and the ring on the end (x, y = the grip's middle; ang = where the tip points)
function drawKunaiShape(x, y, ang, sc = 1, tint) {
  // (like the real thing: a long, dark grey-blue diamond blade with a ridge down the middle, a grip wrapped in WHITE cloth,
  //  and a dark ring on the end)
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(sc, sc);
  const dark = tint || (sketch ? '#333333' : '#3a4352'), lite = tint || (sketch ? '#ffffff' : '#6f7b8e');
  ctx.fillStyle = dark;                                                                        // the blade: wide at the base, long point
  ctx.beginPath(); ctx.moveTo(3, 0); ctx.lineTo(9, -5); ctx.lineTo(27, 0); ctx.lineTo(9, 5); ctx.closePath(); ctx.fill();
  if (!tint) {
    ctx.fillStyle = lite; ctx.beginPath(); ctx.moveTo(3, 0); ctx.lineTo(9, -5); ctx.lineTo(27, 0); ctx.closePath(); ctx.fill();   // the lit half
    ctx.strokeStyle = sketch ? '#333333' : '#1e242e'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(26, 0); ctx.stroke();   // the ridge
  }
  ctx.fillStyle = tint || (sketch ? '#ffffff' : '#f2efe6'); ctx.fillRect(-9, -2.4, 12, 4.8);       // the white-wrapped grip
  if (!tint) { ctx.strokeStyle = sketch ? '#333333' : '#b8b2a2'; ctx.lineWidth = 0.7; for (let k = -8; k < 3; k += 2.2) { ctx.beginPath(); ctx.moveTo(k, -2.4); ctx.lineTo(k + 1.6, 2.4); ctx.stroke(); } }   // its wraps
  ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(-12.5, 0, 3.4, 0, Math.PI * 2); ctx.stroke();   // the ring
  ctx.restore();
}
function drawKunaiShot(s) {
  const ang = s.stuck ? ((s.side || 1) > 0 ? 0.25 : Math.PI - 0.25) : Math.atan2(s.vy, s.vx);
  if (!s.stuck && !sketch) { ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - Math.cos(ang) * 40, s.y - Math.sin(ang) * 40); ctx.stroke(); ctx.restore(); }   // (a streak behind it)
  drawKunaiShape(s.x - Math.cos(ang) * 14, s.y - Math.sin(ang) * 14, ang, 1.4);
}
function hailieKunai(f) { return projectiles.find(q => q.kunai && q.owner === f && !q.up); }
function hailieThrowKunai(f, up) {
  const k = { owner: f, kunai: true, up, x: f.x + f.face * (up ? 8 : 30), y: f.y - (up ? 96 : 62), vx: up ? 0 : f.face * H_KUNAI.speed, vy: up ? -H_KUNAI.upSpeed : 0,
              r: H_KUNAI.r, dmg: 3, base: 40, growth: 0, angle: 30, mult: powerOf(f), life: up ? H_KUNAI.upLife : H_KUNAI.life, kind: 'orb', color: HL.gold,
              hit: new Set(), pierce: false, trail: [], grav: 0, trailLen: 6, stuck: null };
  projectiles.push(k); sfx.whoosh(false);
  return k;
}
// UP K: THREE KUNAI - one straight up, one angled up to each side. Any that hit someone STICK (several can stack, on several
// people) - and once they've all landed she teleport-strikes EVERY target in turn. None hit: she teleports up to the middle one.
const H_TRIO = { spread: 0.5 };
function hailieThrowTrio(f) {
  const grp = { kunai: [], done: 0, owner: f };
  for (const d of [0, -1, 1]) {
    const ang = d * H_TRIO.spread, k = hailieThrowKunai(f, true);
    k.vx = Math.sin(ang) * H_KUNAI.upSpeed; k.vy = -Math.cos(ang) * H_KUNAI.upSpeed; k.x = f.x + d * 14;
    k.grp = grp; k.mid = d === 0; grp.kunai.push(k);
  }
}
// a kunai of the trio has finished (stuck in someone, or flown its course) - once all three have, act on it
function hailieTrioDone(k) {
  const g = k.grp; if (!g || k.trioDone) return; k.trioDone = true; g.done++;
  if (!k.stuck && k.mid) g.midPos = { x: k.x, y: k.y };
  if (g.done < g.kunai.length) return;
  const o = g.owner; if (!o || !fighters.includes(o) || o.respawnTimer > 0) return;
  const targets = [...new Set(g.kunai.filter(q => q.stuck).map(q => q.stuck))];
  if (o.upSpecialUsed && !o.ground) { for (const q of g.kunai) { const i = projectiles.indexOf(q); if (i >= 0) projectiles.splice(i, 1); } return; }   // (once per trip in the air)
  o.upSpecialUsed = true;
  if (targets.length) { o.hChain = targets; o.hChainKunai = g.kunai; hailieChainNext(o); return; }
  const m = g.midPos || { x: o.x, y: o.y - 300 };
  hTeleport(o, m.x, m.y + 96); o.vy = -320;                      // missed everyone: up to the middle one (her recovery)
}
// TELEPORT-STRIKE the next target on the list (the rest follow as each strike finishes - see updatePortals)
function hailieChainNext(o) {
  while (o.hChain && o.hChain.length) {
    const t = o.hChain.shift();
    for (const q of (o.hChainKunai || [])) if (q.stuck === t) { const i = projectiles.indexOf(q); if (i >= 0) projectiles.splice(i, 1); }
    if (!fighters.includes(t) || t.respawnTimer > 0 || t.out || t.dead) continue;
    hailieStrike(o, t); return true;
  }
  o.hChain = null; o.hChainKunai = null; return false;
}
function hTeleport(f, x, y) {
  ghosts.push({ fig: figureOf(f), life: 0.3, max: 0.3, color: hPortalColor(f) });
  burst(f.x, f.y - 50, [hPortalColor(f), '#ffffff'], 12, 0, Math.PI, 380, { grav: 0 });
  f.x = x; f.y = y; f.vx = 0; f.vy = Math.min(f.vy, 0); f.onPlatform = null;
  f.ground = x > STAGE.x && x < STAGE.x + STAGE.w && Math.abs(y - STAGE.y) < 3;
  burst(f.x, f.y - 50, [hPortalColor(f), '#ffffff'], 12, 0, Math.PI, 380, { grav: 0 }); sfx.vanish(0.8);
}
function hailieKunaiTp(f, k) {
  const i = projectiles.indexOf(k); if (i >= 0) projectiles.splice(i, 1);
  const t = k.stuck;
  if (t && fighters.includes(t) && t.respawnTimer <= 0 && !t.out) { hailieStrike(f, t); return; }
  hTeleport(f, k.x, k.y + (k.up ? 96 : 62));
}
// teleported onto them: a STAB... then a grab that throws them at her nearest portal (with a Rasengan in her hand: THAT instead)
const H_STRIKE = { name: 'Kunai Strike', startup: 0, active: 0.32, endlag: 0.16, landLag: 0.1, noClash: true, hitboxes: [], wind: H_POSE.stab, strike: H_POSE.stab2,
  step(f, a, dt) {
    const t = a.target;
    if (a.phase === 'active' && a.t >= 0.16 && !a.thrown) {
      a.thrown = true;
      if (t && fighters.includes(t) && t.respawnTimer <= 0 && Math.abs(t.x - f.x) < 120 && Math.abs(t.y - f.y) < 120 && !isIntangible(t)) hailiePortalThrow(f, t);
    }
    return false;
  } };
function hailieStrike(f, t) {
  const dir = Math.sign(t.x - f.x) || f.face;
  hTeleport(f, t.x - dir * 44, t.y); f.face = dir;
  if ((f.rasen || 0) > 0) { rasenHit(f, t); f.action = { type: 'land', t: 0, dur: 0.2 }; return; }
  hHit(f, t, { dmg: 6, base: 90, growth: 0, angle: 40 }, t.x - dir * 10, t.y - 60);
  slashLine(t.x, t.y - 60, dir > 0 ? 0.3 : Math.PI - 0.3, 120, 0.12); sfx.knife();
  f.action = { type: 'attack', key: 'hStrike', move: H_STRIKE, btn: 'spc', phase: 'active', t: 0, charge: 0, mult: 1, hit: new Set(), air: !f.ground, started: time, startupMul: 1, target: t };
}
// throws them AT her nearest portal (they come out the other side) - no portal out: straight down into the ground
function hailiePortalThrow(f, v) {
  const P = f.hPortal, ends = P && P.b ? [P.a, P.b] : [];
  let best = null, bd = Infinity;
  for (const e of ends) { const d = Math.hypot(e.x - v.x, (e.y - 50) - (v.y - 50)); if (d < bd) { bd = d; best = e; } }
  if (v.action && ['grabbed', 'thrown'].includes(v.action.type)) v.action = null;
  if (best && bd > 30) {
    const dx = best.x - v.x, dy = (best.y - 50) - (v.y - 50), deg = Math.atan2(-dy, Math.abs(dx)) * 180 / Math.PI;
    knock(v, { dmg: 6, base: 1250, growth: 0, angle: deg }, Math.sign(dx) || f.face, 1, v.x, v.y - 50);
    painTexts.push({ x: v.x, y: v.y - 140, t: 0.6, max: 0.6, text: 'THROUGH THE PORTAL!', big: false });
  } else {
    knock(v, { dmg: 8, base: 480, growth: 3, angle: -82 }, f.face, powerOf(f), v.x, v.y - 40);   // (no portal: SLAMMED into the ground)
    dust(v.x, v.y, 12, 2);
  }
  sfx.whoosh(true); shake = Math.max(shake, 8);
}
// ---- the RASENGAN (neutral K): HOLD to charge it (and once it's full she can keep holding it); let go and she KEEPS it in her
//      hand - even through a Z vanish. TAP K: she RUNS at them and drives it in (whatever charge she has). A kunai teleport with
//      one in her hand hits with the Rasengan instead of the stab.
function rasenHit(f, t) {
  const c = Math.max(0.15, f.rasen || 0); f.rasen = 0;
  const h = { dmg: 5 + 13 * c, base: 260 + 320 * c, growth: 2 + 5.5 * c, angle: 32 };
  hHit(f, t, h, t.x, t.y - 55);
  for (let k = 0; k < 3; k++) auraWaves.push({ x: t.x, y: t.y - 55, t: -k * 0.05, dur: 0.35, max: 60 + 60 * c, color: H_RASEN.blue[k % 3] });
  burst(t.x, t.y - 55, H_RASEN.blue, 20 + 30 * c, 0, Math.PI, 500 + 500 * c, { grav: 0 }); ring(t.x, t.y - 55);
  shake = Math.max(shake, 6 + 14 * c); hitstop = Math.max(hitstop, 0.04 + 0.1 * c);
  if (c > 0.6) { painTexts.push({ x: t.x, y: t.y - 150, t: 0.8, max: 0.8, text: 'RASENGAN!', big: true }); impactFrame = Math.max(impactFrame, 0.07); impactAt = { x: t.x, y: t.y - 55, ang: 0, all: false, focus: true }; }
  sfx.blast(); sfx.hit(1);
}
// ---- HAILIE'S COMEBACK: knocked out WITH A FULL METER (once a match) - she never goes out: a PORTAL opens right beside whoever
//      knocked her out (on the stage side of them) and she steps out of it with a FULLY CHARGED RASENGAN in her hand... and drives
//      it into them (they're held for a moment as the portal opens - it can't miss), sending them toward the edge.
const H_COMEBACK = { open: 0.38, drive: 0.2, behind: 110, freeze: 0.85, invuln: 1.6 };
function startHailieComeback(f) {
  f.hcbUsed = true; f.ult = 0; f.ultPower = 1;
  const t = comebackFoe(f) || leeFoeFor(f, true);
  Object.assign(f, { respawnTimer: 0, shielding: false, vx: 0, vy: 0 });
  ultBanner = { t: 1.4, title: 'COMEBACK', name: 'RASENGAN', color: H_RASEN.blue[0], who: f };
  if (!t) {                                                      // (nobody to go after: just back on the stage)
    Object.assign(f, { x: clamp(f.x, stageL() + 150, stageR() - 150), y: STAGE.y, ground: true, onPlatform: null, action: null });
    f.invuln = Math.max(f.invuln || 0, H_COMEBACK.invuln); return;
  }
  const toC = Math.sign((stageL() + stageR()) / 2 - t.x) || 1;   // (she comes out on the stage side of them - it sends them toward the edge)
  const px = t.x + toC * H_COMEBACK.behind, py = t.y;
  Object.assign(f, { x: px, y: py, ground: t.ground, onPlatform: t.onPlatform || null, face: -toC, rasen: 1 });
  f.invuln = Math.max(f.invuln || 0, H_COMEBACK.invuln);
  f.action = { type: 'hCome', t: 0, ph: 'open', tgt: t, px, py, toC };
  if (!unstoppable(t)) { t.action = { type: 'hitstun', t: 0, dur: H_COMEBACK.freeze }; t.vx = t.vy = 0; t.shielding = false; }   // (held as the portal opens)
  const col = hPortalColor(f);
  burst(px, py - 50, [col, '#ffffff'], 40, 0, Math.PI, 600, { grav: 0 }); ring(px, py - 50); ring(px, py - 90);
  impactFrame = Math.max(impactFrame, 0.1); impactAt = { x: px, y: py - 50, ang: 0, all: true, focus: true, invert: true };
  shake = Math.max(shake, 14); sfx.parry(); sfx.vanish();
  painTexts.push({ x: px, y: py - 160, t: 0.9, max: 0.9, text: 'THROUGH THE PORTAL!', big: true });
}
function stepHailieComeback(f, a, dt) {
  const t = a.tgt, C = H_COMEBACK;
  f.vx = f.vy = 0; f.rasen = 1;
  if (a.ph === 'open') {                                         // out of the portal, the Rasengan roaring in her hand
    f.x = a.px; f.y = a.py;
    if (t && t.action && t.action.type === 'hitstun') { t.vx = t.vy = 0; }
    if (Math.random() < dt * 50) burst(f.x - f.face * 18, f.y - 50, H_RASEN.blue, 2, 0, Math.PI, 260, { grav: 0 });
    if ((a.wT = (a.wT || 0) - dt) <= 0) { a.wT = 0.1; auraWaves.push({ x: f.x, y: f.y - 50, t: 0, dur: 0.25, max: 70, color: H_RASEN.blue[0] }); }
    if (a.t >= C.open) { a.ph = 'drive'; a.t = 0; sfx.whoosh(true); }
    return;
  }
  if (a.ph === 'drive') {                                        // ...and DRIVES IT IN
    if (!t || !fighters.includes(t) || t.respawnTimer > 0 || t.out) { f.action = null; return; }
    const k = clamp(a.t / C.drive, 0, 1);
    f.x = lerp(a.px, t.x + a.toC * 30, k * k); f.y = a.py; f.face = -a.toC;
    if (Math.random() < dt * 60) ghosts.push({ fig: figureOf(f), life: 0.15, max: 0.15, color: H_RASEN.blue[0] });
    if (k >= 1) {
      ultHitCtx = true; f.rasen = 1; rasenHit(f, t); ultHitCtx = false;
      impactFrame = Math.max(impactFrame, 0.16); impactAt = { x: t.x, y: t.y - 55, ang: 0, all: true, focus: true, invert: true };
      shake = Math.max(shake, 26); camPunch = 1;
      a.ph = 'end'; a.t = 0;
    }
    return;
  }
  f.rasen = 0;
  if (a.t > 0.25) f.action = null;
}
// ---- HAILIE'S MAIN ULTIMATE (transformed, I - it was her side one): KUNAI BARRAGE - she hangs in the air and throws a TRACKING kunai at
//      EVERY enemy on the stage. A PERFECT BLOCK knocks one away; dodged, it flies past; anything else (a plain block too)
//      and it STICKS - they're pinned. Then she TELEPORTS to each one in turn and drives a FULLY CHARGED RASENGAN into them.
const H_KULT = { wind: 0.3, speed: 1500, turn: 7, life: 1.4, hitR: 30, waitMax: 1.6, gap: 0.32, pin: 2.5 };
function startHailieKunaiUlt(f) {
  const foes = fighters.filter(t => t !== f && !allies(f, t) && t.respawnTimer <= 0 && !t.out && !t.dead && !(t.poofT > 0) && !t.minion);   // (every real opponent - 8 players: all 7 - never Colbalias's clones)
  f.action = { type: 'hKunaiUlt', t: 0, ph: 'wind', foes, kunai: [], stuck: [], y0: f.y };
  f.vx = f.vy = 0; f.invuln = Math.max(f.invuln || 0, 0.5);
}
function stepHailieKunaiUlt(f, a, dt) {
  const K = H_KULT;
  f.vx = 0; f.vy = 0; f.invuln = Math.max(f.invuln || 0, 0.1);   // (untouchable while she does it)
  if (a.ph === 'wind') {                                          // she rises a little, a kunai fanned in each hand
    f.y = a.y0 - 40 * clamp(a.t / K.wind, 0, 1); f.ground = false; a.pose = H_POSE.throwW;
    if (a.t >= K.wind) {
      a.ph = 'throw'; a.t = 0; a.pose = H_POSE.throw || H_POSE.throwW;
      for (const t of a.foes) {                                   // ONE TRACKING KUNAI PER ENEMY
        const ang = Math.atan2((t.y - 50) - (f.y - 60), t.x - f.x);
        a.kunai.push({ x: f.x, y: f.y - 60, vx: Math.cos(ang) * K.speed, vy: Math.sin(ang) * K.speed, t, life: K.life, state: 'fly' });
      }
      burst(f.x, f.y - 60, ['#ffffff', '#c9ced8', '#ffd23f'], 16, 0, Math.PI, 400, { grav: 0 }); sfx.whoosh(true);
      if (!a.kunai.length) { f.action = { type: 'land', t: 0, dur: 0.2 }; }
    }
    return;
  }
  if (a.ph === 'throw') {                                         // the kunai hunt them down
    for (const k of a.kunai) {
      if (k.state !== 'fly') continue;
      const t = k.t;
      if (!fighters.includes(t) || t.respawnTimer > 0 || t.out) { k.state = 'gone'; continue; }
      const want = Math.atan2((t.y - 50) - k.y, t.x - k.x), cur = Math.atan2(k.vy, k.vx);
      let d = want - cur; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
      const na = cur + clamp(d, -K.turn * dt, K.turn * dt); k.vx = Math.cos(na) * K.speed; k.vy = Math.sin(na) * K.speed;
      k.x += k.vx * dt; k.y += k.vy * dt; k.life -= dt;
      if (k.life <= 0) { k.state = 'gone'; continue; }
      if (Math.hypot(k.x - t.x, k.y - (t.y - 50)) > K.hitR) continue;
      if (isIntangible(t) || (t.action && ['air', 'roll', 'spot'].includes(t.action.type))) continue;   // (dodged: it carries on past)
      if (t.shielding && t.shieldAge <= PARRY_WINDOW && parryRoll(t)) {   // PERFECT BLOCK: knocked away
        k.state = 'gone'; perfectBlockFx(t, k.x, k.y);
        burst(k.x, k.y, ['#ffffff', '#c9ced8'], 10, 0, Math.PI, 300, { grav: 600 });
        continue;
      }
      k.state = 'stuck'; a.stuck.push(t); t.shielding = false;   // STUCK - and pinned there
      t.action = { type: 'hitstun', t: 0, dur: K.pin }; t.vx = t.vy = 0;
      burst(t.x, t.y - 50, ['#ffffff', '#c9ced8', '#ffd23f'], 12, 0, Math.PI, 300, { grav: 0 }); sfx.hit(0.4);
    }
    for (const t of a.stuck) if (t.action && t.action.type === 'hitstun') { t.vx = t.vy = 0; }
    if (a.kunai.every(k => k.state !== 'fly') || a.t > K.waitMax) {
      a.ph = 'strike'; a.t = 0; a.next = 0; a.order = a.stuck.slice();
      if (!a.order.length) { f.action = { type: 'land', t: 0, dur: 0.3 }; painTexts.push({ x: f.x, y: f.y - 140, t: 0.6, max: 0.6, text: 'ALL BLOCKED!', big: false }); }
    }
    return;
  }
  if (a.ph === 'strike') {                                        // TELEPORT... RASENGAN... next
    for (const t of a.order) if (t.action && t.action.type === 'hitstun' && !t.hRasened) { t.vx = t.vy = 0; }
    if (a.t < a.next) return;
    const t = a.order.shift();
    if (!t) { for (const q of a.stuck) delete q.hRasened; f.rasen = 0; f.action = { type: 'land', t: 0, dur: 0.3 }; f.ground = false; return; }
    a.next = a.t + K.gap;
    if (!fighters.includes(t) || t.respawnTimer > 0 || t.out) return;
    ghosts.push({ fig: figureOf(f), life: 0.3, max: 0.3, color: '#ffffff' });
    const side = t.x > f.x ? -1 : 1;                              // (she appears right beside them)
    f.x = t.x + side * 40; f.y = t.y; f.face = -side; f.ground = t.ground; f.onPlatform = t.onPlatform || null;
    burst(f.x, f.y - 50, ['#ffffff', '#ffd23f'], 14, 0, Math.PI, 420, { grav: 0 }); sfx.vanish(0.8);
    t.hRasened = true;
    ultHitCtx = true; f.rasen = 1; rasenHit(f, t); ultHitCtx = false;
    impactFrame = Math.max(impactFrame, 0.12); impactAt = { x: t.x, y: t.y - 55, ang: 0, all: true, focus: true, invert: true };
    shake = Math.max(shake, 20); camPunch = 1;
    painTexts.push({ x: t.x, y: t.y - 170, t: 0.8, max: 0.8, text: 'RASENGAN!', big: true });
  }
}
// (drawing, in the world) the ultimate's kunai in flight
function drawHailieKunaiUlt() {
  for (const f of fighters) {
    const a = f.action; if (!a || a.type !== 'hKunaiUlt' || !a.kunai) continue;
    for (const k of a.kunai) {
      if (k.state === 'fly') { drawKunaiShape(k.x, k.y, Math.atan2(k.vy, k.vx), 1.1); if (!sketch && Math.random() < 0.6) particles.push({ x: k.x, y: k.y, vx: 0, vy: 0, life: 0.15, max: 0.15, size: 2, color: '#ffd23f', type: 'bit', grav: 0 }); }
      else if (k.state === 'stuck' && fighters.includes(k.t) && !k.t.hRasened) drawKunaiShape(k.t.x - 6, k.t.y - 52, -Math.PI / 2 + 0.6, 1.0);   // (stuck in them)
    }
  }
}
// ---- HAILIE'S SIDE ULTIMATE (transformed, SIDE + I): RASENGAN DROP - she throws ONE kunai. If it sticks in someone, she
//      TELEPORTS straight above them, a FULLY CHARGED RASENGAN held up over her head... and drops onto them with it, driving
//      them down INTO the floor (a crater, a dome of chakra blowing out round them) - they're ground into it for a moment,
//      then they BOUNCE off it and all the knockback goes STRAIGHT UP. (No floor under them? It just spikes them down.)
//      A PERFECT BLOCK knocks the kunai away; a dodge lets it fly past - either way, nothing happens.
const H_RDROP = { wind: 0.16, speed: 1800, turn: 2.6, life: 0.8, hitR: 34, above: 200, charge: 0.42, dive: 0.12, grind: 0.42,
                  slamDmg: 9, final: { dmg: 12, base: 820, growth: 7.2, angle: 90, ultFinal: true, xray: 'SPINE' },   // (the bounce: straight up)
                  spike: { dmg: 14, base: 520, growth: 6, angle: -90, ultFinal: true } };                             // (nothing under them)
const H_RDROP_POSE = {
  held: pose({ lean: -0.25, bob: 0, armA: [3.05, 0.1], armB: [-0.9, -0.7], legA: [0.7, 1.5], legB: [-0.3, 1.1] }),   // above them: the Rasengan held up over her head
  drive: pose({ lean: 0.25, bob: -6, armA: [0.12, 0], armB: [2.4, 0.5], legA: [-0.5, 0.7], legB: [-0.9, 0.9] }),     // dropping, driving it straight down
};
function startHailieRasenDrop(f) {
  f.action = { type: 'hRasenDrop', t: 0, ph: 'wind', pose: H_POSE.throwW };
  f.vx = f.vy = 0; f.invuln = Math.max(f.invuln || 0, 0.4);
}
// what's under them to be driven into: the stage or a platform (null = nothing - they're off the stage)
function rdropFloor(v) {
  let best = null;
  if (v.x > STAGE.x && v.x < STAGE.x + STAGE.w && v.y <= STAGE.y + 2) best = STAGE.y;
  for (const p of PLATFORMS) if (v.x > p.x && v.x < p.x + p.w && v.y <= p.y + 2 && (best === null || p.y < best)) best = p.y;
  return best;
}
function stepHailieRasenDrop(f, a, dt) {
  const R = H_RDROP, F = f.face, pw = powerOf(f) * (f.ultPower || 1);
  f.invuln = Math.max(f.invuln || 0, 0.1);                       // (untouchable while she does it)
  const v = a.v, gone = v && (!fighters.includes(v) || v.respawnTimer > 0 || v.out);
  const finish = () => { a.orb = null; f.action = { type: 'land', t: 0, dur: 0.3 }; f.ground = false; };
  if (gone) { finish(); return; }
  const pin = () => { const w = a.v; w.vx = w.vy = 0; w.x = a.vx0; w.y = a.vy0; w.shielding = false; if (w.action && w.action.type === 'hitstun') w.action.t = 0; };
  if (a.ph === 'wind') {                                         // the throw
    f.vx = 0; if (!f.ground) f.vy = 0;
    if (a.t >= R.wind) {
      a.ph = 'fly'; a.t = 0; a.pose = H_POSE.throwS;
      const foes = fighters.filter(t => t !== f && !allies(f, t) && t.respawnTimer <= 0 && !t.out && !t.dead && Math.sign(t.x - f.x) === F);
      const aim = foes.sort((p, q) => Math.hypot(p.x - f.x, p.y - f.y) - Math.hypot(q.x - f.x, q.y - f.y))[0];
      let ang = F > 0 ? 0 : Math.PI;
      if (aim) { const want = Math.atan2((aim.y - 50) - (f.y - 60), aim.x - f.x); if (Math.abs(Math.atan2(Math.sin(want - ang), Math.cos(want - ang))) < 1.0) ang = want; }
      a.k = { x: f.x + F * 20, y: f.y - 60, vx: Math.cos(ang) * R.speed, vy: Math.sin(ang) * R.speed, life: R.life, aim };
      burst(f.x + F * 20, f.y - 60, ['#ffffff', '#c9ced8', '#ffd23f'], 10, F > 0 ? 0 : Math.PI, 0.5, 400, { grav: 0 }); sfx.whoosh(true);
    }
    return;
  }
  if (a.ph === 'fly') {                                          // the kunai in flight (it bends a little toward whoever it was thrown at)
    f.vx = 0; if (!f.ground) f.vy = 0;
    const k = a.k, t0 = k.aim;
    if (t0 && fighters.includes(t0) && t0.respawnTimer <= 0) {
      const want = Math.atan2((t0.y - 50) - k.y, t0.x - k.x), cur = Math.atan2(k.vy, k.vx);
      let d = want - cur; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
      const na = cur + clamp(d, -R.turn * dt, R.turn * dt); k.vx = Math.cos(na) * R.speed; k.vy = Math.sin(na) * R.speed;
    }
    k.x += k.vx * dt; k.y += k.vy * dt; k.life -= dt;
    if (k.life <= 0) { a.k = null; finish(); return; }
    for (const t of fighters) {
      if (t === f || allies(f, t) || t.respawnTimer > 0 || t.out || t.dead || (t.poofT > 0)) continue;
      if (Math.hypot(k.x - t.x, k.y - (t.y - 50)) > R.hitR) continue;
      if (isIntangible(t) || (t.action && ['air', 'roll', 'spot'].includes(t.action.type))) continue;   // (dodged: it flies on past)
      if (t.shielding && t.shieldAge <= PARRY_WINDOW && parryRoll(t)) {   // PERFECT BLOCK: knocked away - and that's it
        perfectBlockFx(t, k.x, k.y); burst(k.x, k.y, ['#ffffff', '#c9ced8'], 10, 0, Math.PI, 300, { grav: 600 });
        a.k = null; finish(); return;
      }
      // IT STICKS - they're pinned where they are...
      a.v = t; a.vx0 = t.x; a.vy0 = t.y; a.k = null;
      t.action = { type: 'hitstun', t: 0, dur: 9 }; pin();
      burst(t.x, t.y - 50, ['#ffffff', '#c9ced8', '#ffd23f'], 12, 0, Math.PI, 300, { grav: 0 }); sfx.hit(0.4);
      // ...and she's RIGHT ABOVE THEM
      ghosts.push({ fig: figureOf(f), life: 0.3, max: 0.3, color: '#ffffff' });
      burst(f.x, f.y - 50, ['#ffffff', '#ffd23f'], 12, 0, Math.PI, 380, { grav: 0 });
      f.x = t.x; f.y = t.y - R.above; f.vx = f.vy = 0; f.ground = false; f.onPlatform = null;
      burst(f.x, f.y - 60, ['#ffffff', '#ffd23f', H_RASEN.blue[0]], 16, 0, Math.PI, 420, { grav: 0 }); sfx.vanish(0.9);
      a.ph = 'charge'; a.t = 0; a.pose = H_RDROP_POSE.held;
      painTexts.push({ x: f.x, y: f.y - 170, t: 0.7, max: 0.7, text: 'RASENGAN...', big: false });
      return;
    }
    return;
  }
  if (a.ph === 'charge') {                                       // hanging over them, the Rasengan swelling over her head
    pin(); f.vx = f.vy = 0; f.x = v.x; f.y = a.vy0 - R.above;
    const c = clamp(a.t / R.charge, 0, 1);
    { const h = titleHand({ x: f.x, y: f.y, s: 1, face: F }, H_RDROP_POSE.held, f.look || {}, 'a'); const r = 12 + 10 * c; a.orb = { x: h.x, y: h.y - r * 0.95, r }; }   // (sitting on her raised palm, up over her head)
    if (Math.random() < dt * 70) {                                // chakra pulled into it
      const an = Math.random() * Math.PI * 2, rr = 70;
      particles.push({ x: a.orb.x + Math.cos(an) * rr, y: a.orb.y + Math.sin(an) * rr, vx: -Math.cos(an) * rr * 5, vy: -Math.sin(an) * rr * 5, life: 0.18, max: 0.18, size: 2, color: Math.random() < 0.5 ? '#ffffff' : H_RASEN.blue[0], type: 'bit', grav: 0 });
    }
    shake = Math.max(shake, 2 + 5 * c);
    if (a.t >= R.charge) { a.ph = 'dive'; a.t = 0; a.pose = H_RDROP_POSE.drive; sfx.whoosh(true); }
    return;
  }
  if (a.ph === 'dive') {                                         // DROPS onto them, Rasengan first
    pin();
    const k = clamp(a.t / R.dive, 0, 1);
    f.x = v.x; f.y = lerp(a.vy0 - R.above, a.vy0 - 64, k * k); f.vx = f.vy = 0;
    { const h = titleHand({ x: f.x, y: f.y, s: 1, face: F }, H_RDROP_POSE.drive, f.look || {}, 'a'); a.orb = { x: h.x, y: h.y + 14, r: 24 }; }   // (driven down ahead of her)
    if (Math.random() < dt * 60) ghosts.push({ fig: figureOf(f), life: 0.14, max: 0.14, color: H_RASEN.blue[0] });
    if (k < 1) return;
    const floor = rdropFloor(v);
    impactFrame = Math.max(impactFrame, 0.16); impactAt = { x: v.x, y: v.y - 40, ang: 0, all: true, focus: true, invert: true };
    shake = Math.max(shake, 30); camPunch = 1; hitstop = Math.max(hitstop, 0.12);
    painTexts.push({ x: v.x, y: v.y - 190, t: 0.9, max: 0.9, text: 'RASENGAN!', big: true });
    sfx.blast(); sfx.slam(); sfx.hit(1);
    if (floor === null) {                                         // nothing under them: SPIKED straight down
      a.orb = null; v.action = null;
      ultHitCtx = true; knock(v, R.spike, F, pw, v.x, v.y - 40); ultHitCtx = false;
      for (let q = 0; q < 3; q++) auraWaves.push({ x: v.x, y: v.y - 30, t: -q * 0.05, dur: 0.4, max: 120 + 60 * q, color: H_RASEN.blue[q % 3] });
      finish(); return;
    }
    // DRIVEN INTO THE FLOOR: the crater, the rubble, a dome of chakra blowing out round them
    a.floor = floor; a.vy0 = floor; v.y = floor; v.ground = true;
    v.damage += R.slamDmg * pw; if (!v.transformed) v.ult = Math.min(ULT_MAX, (v.ult || 0) + R.slamDmg * pw); v.hitFlash = 0.12;
    cracks.push({ x: v.x, y: floor, life: 4, max: 4, seed: Math.random() * 1000, size: 2.4 });
    dust(v.x, floor, 30, 3);
    burst(v.x, floor - 6, ['#6e6e78', '#8a8a94', '#4a4a52', '#cdb79a'], 34, -Math.PI / 2, 1.3, 900, { grav: 1400 });   // rubble flung up
    for (let q = 0; q < 4; q++) auraWaves.push({ x: v.x, y: floor - 30, t: -q * 0.06, dur: 0.55, max: 150 + 70 * q, color: q % 2 ? '#ffffff' : H_RASEN.blue[q % 3] });
    ring(v.x, floor - 30); ring(v.x, floor - 10);
    a.ph = 'grind'; a.t = 0;
    return;
  }
  if (a.ph === 'grind') {                                        // ...ground into it
    pin(); f.x = v.x; f.y = a.floor - 64; f.vx = f.vy = 0;
    a.orb = { x: v.x, y: a.floor - 16, r: 24 + 4 * Math.sin(a.t * 40) };
    shake = Math.max(shake, 14);
    if (Math.random() < dt * 60) burst(v.x + (Math.random() - 0.5) * 50, a.floor - 6, ['#6e6e78', '#8a8a94', H_RASEN.blue[0]], 2, -Math.PI / 2, 1.2, 500, { grav: 1200 });
    if ((a.wT = (a.wT || 0) - dt) <= 0) { a.wT = 0.08; auraWaves.push({ x: v.x, y: a.floor - 20, t: 0, dur: 0.3, max: 110, color: H_RASEN.blue[0] }); v.damage += 0.6 * pw; v.hitFlash = 0.05; sfx.hit(0.3); }
    if (a.t < R.grind) return;
    // THE BOUNCE: off the floor and all of it STRAIGHT UP
    a.orb = null; v.action = null; v.y = a.floor - 2; v.ground = false; v.onPlatform = null;
    ultHitCtx = true; knock(v, R.final, F, pw, v.x, v.y - 30); ultHitCtx = false;
    v.vx = 0;                                                      // (straight up - nothing sideways)
    for (let q = 0; q < 3; q++) auraWaves.push({ x: v.x, y: a.floor - 30, t: -q * 0.05, dur: 0.45, max: 200 + 80 * q, color: H_RASEN.blue[q % 3] });
    burst(v.x, a.floor - 20, H_RASEN.blue, 40, -Math.PI / 2, 0.6, 1100, { grav: 0 });
    shake = Math.max(shake, 26); sfx.blast();
    f.vy = -520; f.vx = -F * 160; finish();
    return;
  }
}
// (drawing, in the world) the thrown kunai, the kunai stuck in them, and the big Rasengan
function drawHailieRasenDrop() {
  for (const f of fighters) {
    const a = f.action; if (!a || a.type !== 'hRasenDrop') continue;
    if (a.k) { drawKunaiShape(a.k.x, a.k.y, Math.atan2(a.k.vy, a.k.vx), 1.15); if (!sketch && Math.random() < 0.6) particles.push({ x: a.k.x, y: a.k.y, vx: 0, vy: 0, life: 0.15, max: 0.15, size: 2, color: '#ffd23f', type: 'bit', grav: 0 }); }
    if (a.v && (a.ph === 'charge' || a.ph === 'dive')) drawKunaiShape(a.v.x - 6, a.v.y - 52, -Math.PI / 2 + 0.6, 1.0);
    const o = a.orb; if (!o) continue;
    const now = time;
    ctx.save();
    if (!sketch) {
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r * 2.6);
      g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.3, 'rgba(127,216,255,0.55)'); g.addColorStop(1, 'rgba(58,160,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(o.x, o.y, o.r * 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    } else { ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.beginPath(); ctx.arc(o.x, o.y, o.r * 1.4, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = sketch ? '#ffffff' : '#bfeaff'; ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = sketch ? '#333333' : '#3aa0ff'; ctx.lineWidth = 2;
    for (let k = 0; k < 4; k++) { const a0 = now * 16 + k * 1.6; ctx.beginPath(); ctx.arc(o.x, o.y, o.r * (0.35 + 0.17 * k), a0, a0 + 2.3); ctx.stroke(); }
    if (sketch) { ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2); ctx.stroke(); }
    ctx.restore();
  }
}
// ---- PORTALS (down K): places one end where she stands; down K again opens the other end where she is NOW and she steps
//      through to the first. Anyone who touches an end comes out the other - and so do shots (even ultimate ones). 15s.
function hailiePortal(f) {
  const P = f.hPortal;
  if (P && P.b) {                                                // BOTH out: only the OLDER end moves - to where she is now - and she steps
    const old = (P.a.t || 0) <= (P.b.t || 0) ? 'a' : 'b', keep = old === 'a' ? P.b : P.a;   //  through to the other end, which stays put
    burst(P[old].x, P[old].y - 50, [hPortalColor(f), '#ffffff'], 12, 0, Math.PI, 300, { grav: 0 });   // (the old one closes)
    P[old] = { x: f.x, y: f.y, t: time }; P.life = H_PORTAL.life;
    f.portalCD = H_PORTAL.cd; f.portalHold = true; hTeleport(f, keep.x, keep.y);
    return;
  }
  if (!P) {
    f.hPortal = { a: { x: f.x, y: f.y, t: time }, b: null, life: H_PORTAL.life };
    burst(f.x, f.y - 50, [hPortalColor(f), '#ffffff'], 16, 0, Math.PI, 300, { grav: 0 }); sfx.parry();
    painTexts.push({ x: f.x, y: f.y - 140, t: 0.5, max: 0.5, text: 'PORTAL', big: false });
  } else {
    P.b = { x: f.x, y: f.y, t: time }; P.life = H_PORTAL.life;
    f.portalCD = H_PORTAL.cd; f.portalHold = true; hTeleport(f, P.a.x, P.a.y);
  }
}
// SOMEONE GOES THROUGH A PORTAL: the Wraith portal sound (sounds/battle/hailie-portal.mp3), and both ends FLARE - the one they
// step into swells, flashes white and pulls them in (an after-image left behind); the one they come out of bursts open.
const PORTAL_FX = { flash: 0.55, vol: 0.85, src: 'sounds/battle/hailie-portal.mp3' };
let portalSfxEl = null;
function playPortalSfx() {
  if (!soundOn) return;
  try {
    if (!portalSfxEl) { portalSfxEl = new Audio(PORTAL_FX.src); portalSfxEl.preload = 'auto'; portalSfxEl.load(); }
    const c = portalSfxEl.cloneNode(); c.volume = clamp(PORTAL_FX.vol * settings.master * settings.sfx, 0, 1); c.play().catch(() => {});
  } catch (e) {}
}
try { portalSfxEl = new Audio(PORTAL_FX.src); portalSfxEl.preload = 'auto'; portalSfxEl.load(); } catch (e) {}   // (loaded up front - no gap before the first one)
function portalTakenFx(o, g, A, B, entering) {
  const col = hPortalColor(o);
  if (entering) {                                                // IN: it swells and swallows them
    A.flash = PORTAL_FX.flash; playPortalSfx();
    ghosts.push({ fig: figureOf(g), life: 0.4, max: 0.4, color: col });
    for (let k = 0; k < 24; k++) {                               // (energy pulled in from all round it)
      const an = Math.random() * Math.PI * 2, d = 50 + Math.random() * 60, life = 0.25;
      particles.push({ x: A.x + Math.cos(an) * d, y: A.y - 50 + Math.sin(an) * d * 1.6, vx: -Math.cos(an) * d / life, vy: -Math.sin(an) * d * 1.6 / life, life, max: life, size: 2 + Math.random() * 2, color: Math.random() < 0.5 ? col : '#ffffff', type: 'bit', grav: 0 });
    }
    ring(A.x, A.y - 50); auraWaves.push({ x: A.x, y: A.y - 50, t: 0, dur: 0.35, max: 90, color: col });
  } else {                                                       // OUT: it bursts open and spits them out
    B.flash = PORTAL_FX.flash;
    burst(B.x, B.y - 50, [col, '#ffffff'], 30, 0, Math.PI, 520, { grav: 0 });
    ring(B.x, B.y - 50); ring(B.x, B.y - 70); auraWaves.push({ x: B.x, y: B.y - 50, t: 0, dur: 0.4, max: 120, color: col });
    shake = Math.max(shake, 5);
  }
}
function updatePortals(dt) {
  for (const o of fighters) if (o.hPortal) for (const e of [o.hPortal.a, o.hPortal.b]) if (e && e.flash > 0) e.flash = Math.max(0, e.flash - dt);   // (the flare fading)
  for (const g of fighters) if (g.hChain && g.hChain.length) {    // HAILIE's multi-target teleport strikes: the next one as each finishes
    const a = g.action;
    if (g.respawnTimer > 0 || (a && ['hitstun', 'grabbed', 'thrown', 'whipped', 'timeStop', 'ultVictim'].includes(a.type))) { g.hChain = null; continue; }
    if (!a || a.type === 'land' || (a.key === 'hStrike' && a.phase === 'end')) hailieChainNext(g);
  }
  for (const g of fighters) { if (g.portalCD > 0) g.portalCD -= dt; if (g.portalReT > 0) g.portalReT -= dt; }
  for (const q of projectiles) if (q.portalCD > 0) q.portalCD -= dt;
  for (const o of fighters) {
    const P = o.hPortal; if (!P) continue;
    P.life -= dt;
    if (P.life <= 0 || o.respawnTimer > 0 || o.out || !fighters.includes(o)) { o.hPortal = null; continue; }
    if (!P.b) continue;
    const ends = [[P.a, P.b], [P.b, P.a]];
    for (const g of fighters) {                                  // anyone who touches an end comes out the other
      const inside = ends.some(([A]) => Math.hypot(g.x - A.x, (g.y - 45) - (A.y - 50)) <= H_PORTAL.r + 8);
      if (!inside && g.portalHold) { g.portalHold = false; g.portalReT = H_PORTAL.reenter; }   // (you have to step OUT of a portal before it takes you again - and then wait half a second)
      if (g.respawnTimer > 0 || g.portalCD > 0 || g.portalHold || g.portalReT > 0 || (g.action && ['grabbed', 'holding', 'ultSeq', 'ultVictim', 'thrown', 'whipped'].includes(g.action.type))) continue;
      for (const [A, B] of ends) {
        if (Math.hypot(g.x - A.x, (g.y - 45) - (A.y - 50)) > H_PORTAL.r + 8) continue;
        g.portalHold = true;
        portalTakenFx(o, g, A, B, true);                          // the WHOOMP: the sound + both ends flaring
        g.x += B.x - A.x; g.y += B.y - A.y; g.onPlatform = null; g.ground = false; g.portalCD = H_PORTAL.cd;
        portalTakenFx(o, g, A, B, false);
        break;
      }
    }
    for (const q of projectiles) {                               // ...and EVERY shot - discs, batarangs, the Flame Dragon / Tiger, ultimates' too
      if (q.portalCD > 0 || q.kind === 'beam' || q.stuck) continue;   // (beams are a line from the fighter's hands, not a thing that flies - they can't)
      for (const [A, B] of ends) {
        if (Math.hypot(q.x - A.x, q.y - (A.y - 50)) > H_PORTAL.r + (q.r || 6)) continue;
        q.x += B.x - A.x; q.y += B.y - A.y; q.portalCD = H_PORTAL.cd;
        if (q.trail) q.trail.length = 0;
        burst(B.x, B.y - 50, [hPortalColor(o), '#ffffff'], 6, 0, Math.PI, 260, { grav: 0 });
        break;
      }
    }
    for (const w of scythes) {                                   // ...and THROWN WEAPONS in flight
      if ((w.portalCD || 0) > 0) { w.portalCD -= dt; continue; }
      if (w.state !== 'fly' && w.state !== 'fall' && w.state !== 'recall') continue;
      for (const [A, B] of ends) {
        if (Math.hypot(w.x - A.x, w.y - (A.y - 50)) > H_PORTAL.r + 20) continue;
        w.x += B.x - A.x; w.y += B.y - A.y; w.portalCD = H_PORTAL.cd;
        burst(B.x, B.y - 50, [hPortalColor(o), '#ffffff'], 6, 0, Math.PI, 260, { grav: 0 });
        break;
      }
    }
  }
}
function drawPortals() {
  for (const o of fighters) {
    const P = o.hPortal; if (!P) continue;
    const col = hPortalColor(o), fade = clamp(P.life / 1.2, 0, 1);
    for (const e of [P.a, P.b]) {
      if (!e) continue;
      const fl = clamp((e.flash || 0) / PORTAL_FX.flash, 0, 1);       // (just taken: it FLARES - swells wide and flashes white)
      const cx = e.x, cy = e.y - 50, open = (P.b ? 1 : 0.55) * (1 + 0.9 * fl), pulse = (1 + 0.06 * Math.sin(time * 6 + cx)) * (1 + 0.35 * fl);
      ctx.save(); ctx.globalAlpha = fade;
      if (fl > 0 && !sketch) {                                      // the flare: a white-hot glow + a ring blowing outward
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const gr = ctx.createRadialGradient(cx, cy, 4, cx, cy, 90 * pulse); gr.addColorStop(0, `rgba(255,255,255,${0.85 * fl})`); gr.addColorStop(0.5, `rgba(255,255,255,${0.25 * fl})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(cx, cy, 70 * pulse, 100 * pulse, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = col; ctx.lineWidth = 4 * fl; ctx.globalAlpha = fl;
        ctx.beginPath(); ctx.ellipse(cx, cy, 20 + 70 * (1 - fl), 46 + 90 * (1 - fl), 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = 'rgba(10,0,20,0.75)'; ctx.beginPath(); ctx.ellipse(cx, cy, 20 * open * pulse, 46 * pulse, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.shadowColor = col; ctx.shadowBlur = sketch ? 0 : 14; ctx.stroke(); ctx.shadowBlur = 0;
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.globalAlpha = fade * 0.6;
      for (let k = 0; k < 3; k++) { const a0 = time * (3 + 12 * fl) + k * 2.1; ctx.beginPath(); ctx.ellipse(cx, cy, 12 * open, 32 * (1 + 0.35 * fl), 0, a0, a0 + 1.4); ctx.stroke(); }   // the swirl inside (spinning fast as it's taken)
      if (fl > 0) { ctx.globalAlpha = fade * fl * 0.8; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(cx, cy, 16 * open, 40 * pulse, 0, 0, Math.PI * 2); ctx.fill(); }   // (the white flash inside it)
      ctx.restore();
    }
  }
}
// ---- INCORPOREAL (double-tap BLOCK): she phases out for 4s - nothing can touch her, but she can't attack (attacking pulls her
//      straight back in). BLOCK again ends it early. TRANSFORMED: 3 automatic phase-outs when she's about to be hit.
function hailiePhaseDodge(t, hx) {
  if (t.char !== 'HAILIE' || !t.transformed || !((t.phaseDodges || 0) > 0)) return false;
  t.phaseDodges--; t.invuln = Math.max(t.invuln, 0.3);
  ghosts.push({ fig: figureOf(t), life: 0.35, max: 0.35, color: '#b06aff' });
  painTexts.push({ x: t.x, y: t.y - 140, t: 0.5, max: 0.5, text: 'PHASED (' + t.phaseDodges + ')', big: false });
  sfx.vanish(0.6);
  return true;
}
const HAILIE_MOVES = {
  counter: STICKMAN_MOVES.counter,
  // NEUTRAL J: a 3-hit string - a DOWN strike, a SIDE slash, an UP slash that pops them up the same little bit at ANY percent
  // (so she can always follow it). Every hit carries her forward.
  jab: { name: 'Knife Drop', knife: true, startup: 0.04, active: 0.06, endlag: 0.12, combo: 'jab2', lunge: 680, lungeFriction: 0.32,
    hitboxes: [{ x: 34, y: -46, r: 26, dmg: 4, base: 110, growth: 0.3, angle: 55 }],
    wind: pose({ lean: -0.1, armA: [2.6, 0.4], armB: [0.4, -1.6], legA: [0.5, 0.4], legB: [-0.5, 0.2] }),
    strike: pose({ lean: 0.45, bob: -6, armA: [1.0, 0.1], armB: [0.2, -1.5], legA: [0.8, 0.5], legB: [-0.7, 0.2] }) },
  jab2: { name: 'Side Slash', knife: true, startup: 0.04, active: 0.07, endlag: 0.13, combo: 'jab3', lunge: 720, lungeFriction: 0.32,
    hitboxes: [{ x: 42, y: -62, r: 28, dmg: 4, base: 130, growth: 0.3, angle: 45 }],
    wind: pose({ lean: 0.1, armA: [-1.2, -0.6], armB: [0.5, -1.6], legA: [0.6, 0.4], legB: [-0.6, 0.2] }),
    strike: pose({ lean: 0.4, armA: [1.7, 0.05], armB: [-0.6, -1.0], legA: [0.9, 0.5], legB: [-0.8, 0.1] }) },
  jab3: { name: 'Rising Slash', knife: true, startup: 0.05, active: 0.08, endlag: 0.2, lunge: 700, lungeFriction: 0.32,
    hitboxes: [{ x: 34, y: -88, r: 32, dmg: 6, base: 560, growth: 0, angle: 84 }],
    wind: pose({ lean: 0.4, bob: -10, armA: [0.4, 0.1], armB: [-0.8, -1.0], legA: [0.9, 0.9], legB: [-0.6, 0.3] }),
    strike: pose({ lean: -0.2, bob: 2, armA: [2.9, 0.05], armB: [-1.0, -0.8], legA: [0.4, 0.2], legB: [-0.5, 0.3] }) },
  dashAttack: { name: 'Slide Cut', knife: true, startup: 0.06, active: 0.14, endlag: 0.24, lunge: 720, lungeFriction: 0.35,
    hitboxes: [{ x: 30, y: -22, r: 30, dmg: 8, base: 380, growth: 5, angle: 70 }],
    wind: pose({ lean: 0.3, bob: -10, armA: [0.4, -1.4], legA: [0.9, 0.9], legB: [-0.6, 0.3] }),
    strike: pose({ lean: -0.7, bob: -30, legA: [1.5, 0.05], legB: [0.4, 1.6], armA: [1.2, 0.05], armB: [-0.9, -0.2] }) },
  // SIDE J: PHASE DASH (Mythra) - she streaks across the stage, wide slashing arcs as she goes
  sideGround: { name: 'Phase Dash', knife: 'own', startup: 0.08, active: 0.42, endlag: 0.38, whiffLag: 0.12, landLag: 0.12, travel: 1150, hover: true,   // (whiffLag: miss it = 0.5s endlag)
    hitboxes: [{ x: 30, y: -60, r: 48, dmg: 3.5, base: 140, growth: 0, angle: 40, from: 0, to: 0.1, group: 0 },
               { x: 30, y: -60, r: 48, dmg: 3.5, base: 140, growth: 0, angle: 40, from: 0.14, to: 0.24, group: 1 },
               { x: 34, y: -60, r: 52, dmg: 7, base: 360, growth: 5.1, angle: 38, from: 0.28, to: 0.42, group: 2 }],   // (finisher 420/6 -> 360/5.1: -15% knockback)
    wind: pose({ lean: 0.2, bob: -14, legA: [1.0, 1.2], legB: [-0.6, 0.4], armA: [-1.4, -0.4], armB: [0.6, -1.4] }),
    strike: pose({ lean: 0.65, bob: -10, legA: [1.1, 0.6], legB: [-1.1, 0.3], armA: [1.7, 0.05], armB: [-1.2, -0.4] }),
    step(f, a, dt) {
      if (a.phase === 'end' && !a.lagSet) { a.lagSet = true; if (a.wasBlocked && !a.landed) a.extraLag = 0.12; }   // (SHIELDED: stuck as long as a whiff)
      if (a.phase === 'active') {
        for (const t of fighters) if (t !== f && !allies(f, t) && Math.abs(t.x - f.x) < 260) {
          if (t.blockedFlash > 0.3) a.wasBlocked = true;
          if (t.action && t.action.type === 'hitstun') a.landed = true;
        }
        const k = Math.floor(a.t / 0.14);
        if (k !== a.lastArc) { a.lastArc = k; const up = k % 2 ? 0.7 : -0.7; slashLine(f.x + f.face * 46, f.y - 60, f.face > 0 ? up : Math.PI - up, 220, 0.16); sfx.knife(); }
        if (Math.random() < dt * 50) ghosts.push({ fig: figureOf(f), life: 0.15, max: 0.15, color: HL.red });
      }
      return false;
    } },
  // UP J (ground): SPIN SLASH - a spinning cyclone of flat SIDE SLASHES with the knife held straight out: three cuts that keep
  // them in it (both sides), then a last big one that launches them up
  upGround: { name: 'Spin Slash', knife: 'own', startup: 0.06, active: 0.42, endlag: 0.2, mirrorSpin: 0.045,
    hitboxes: [0, 1, 2].flatMap(i => [{ x: 40, y: -56, r: 40, dmg: 3, base: 90, growth: 0, angle: 80, noStop: true, from: i * 0.1, to: i * 0.1 + 0.08, group: i },
                                       { x: -40, y: -56, r: 40, dmg: 3, base: 90, growth: 0, angle: 100, noStop: true, from: i * 0.1, to: i * 0.1 + 0.08, group: i }])
      .concat([{ x: 42, y: -60, r: 46, dmg: 9, base: 400, growth: 5.45, angle: 78, from: 0.32, to: 0.42, group: 3 },     // (launcher 470/6.4 -> 400/5.45: -15% knockback)
               { x: -42, y: -60, r: 46, dmg: 9, base: 400, growth: 5.45, angle: 102, from: 0.32, to: 0.42, group: 3 }]),
    wind: pose({ lean: 0.15, bob: -10, legA: [0.8, 0.9], legB: [-0.6, 0.4], armA: [-1.2, -0.4], armB: [0.6, -1.4] }),
    strike: pose({ lean: 0.1, bob: -6, legA: [0.7, 0.4], legB: [-0.7, 0.3], armA: [1.57, 0], armB: [-1.4, -0.3] }),   // knife arm straight out to the SIDE
    step(f, a, dt) {
      if (a.phase !== 'active') return false;
      const k = Math.floor(a.t / 0.1);
      if (k !== a.lastCut) {                                       // a fresh flat slash each turn round
        a.lastCut = k; const side = k % 2 ? -1 : 1;
        slashLine(f.x + side * 44, f.y - 58, side > 0 ? 0.08 : Math.PI - 0.08, 190, 0.14); sfx.knife();
      }
      if (Math.random() < dt * 40) ghosts.push({ fig: figureOf(f), life: 0.12, max: 0.12, color: HL.red });
      return false;
    } },
  // DOWN J (ground): BACK-AND-FORTH - still facing forward, a reverse-grip BACK SLASH behind her... straight into a quick
  // FORWARD SLASH in front (the back cut sends them past her, into the front one)
  downGround: { name: 'Back-and-Forth', knife: 'own', startup: 0.06, active: 0.22, endlag: 0.2,
    hitboxes: [{ x: -44, y: -40, r: 32, dmg: 5, base: 240, growth: 1.5, angle: 60, from: 0, to: 0.09, group: 0 },
               { x: 46, y: -46, r: 34, dmg: 8, base: 380, growth: 5.4, angle: 38, from: 0.11, to: 0.22, group: 1 }],
    wind: pose({ bob: -10, lean: 0.2, legA: [0.9, 0.8], legB: [-0.6, 0.4], armA: [0.8, -0.3], armB: [0.4, -1.5] }),
    strike: pose({ bob: -12, lean: 0.45, legA: [1.0, 0.6], legB: [-0.8, 0.2], armA: [1.6, 0.05], armB: [-0.8, -0.6] }),
    step(f, a, dt) {
      if (a.phase !== 'active') { a.poseOverride = null; return false; }
      const back = a.t < 0.1;
      a.poseOverride = back ? pose({ bob: -10, lean: -0.15, legA: [0.8, 0.6], legB: [-0.7, 0.3], armA: [-1.75, 0.15], armB: [0.6, -1.4] })   // the knife swept BEHIND her
                            : pose({ bob: -12, lean: 0.5, legA: [1.05, 0.6], legB: [-0.85, 0.2], armA: [1.6, 0.05], armB: [-0.9, -0.6] });   // ...and through in front
      if (back && !a.cut1) { a.cut1 = true; slashLine(f.x - f.face * 46, f.y - 42, f.face > 0 ? Math.PI - 0.3 : 0.3, 150, 0.12); sfx.knife(); }
      if (!back && !a.cut2) { a.cut2 = true; slashLine(f.x + f.face * 48, f.y - 48, f.face > 0 ? 0.25 : Math.PI - 0.25, 170, 0.12); sfx.knife(); }
      return false;
    } },
  // AIR J: a full FLIP with the knife round her
  nair: { name: 'Flip Slash', knife: true, startup: 0.05, active: 0.18, endlag: 0.14, landLag: 0.08, flip: true,
    hitboxes: [{ x: 0, y: -50, r: 48, dmg: 7, base: 330, growth: 4.5, angle: 45 }],
    wind: pose({ legA: [1.0, 1.8], legB: [0.6, 1.6], armA: [1, -1.8], armB: [0.5, -1.8], lean: 0.2 }),
    strike: pose({ legA: [1.2, 1.6], legB: [0.8, 1.4], armA: [2.6, 0.05], armB: [-1.2, -0.4], lean: 0.3 }) },
  // AIR SIDE J: a DOUBLE roundhouse
  fair: { name: 'Double Roundhouse', startup: 0.06, active: 0.22, endlag: 0.16, landLag: 0.1, mirrorSpin: 0.05,
    hitboxes: [{ x: 44, y: -50, r: 26, dmg: 4, base: 120, growth: 0, angle: 40, from: 0, to: 0.08, group: 0 },
               { x: 46, y: -54, r: 28, dmg: 6, base: 390, growth: 5.6, angle: 40, from: 0.12, to: 0.22, group: 1 }],
    wind: pose({ lean: 0.2, legA: [1.2, 1.8], legB: [0.4, 1.0], armA: [-1.2, -0.6], armB: [0.8, -1.4] }),
    strike: pose({ lean: -0.55, legA: [1.95, 0.05], legB: [-0.2, 0.3], armA: [-0.7, -0.5], armB: [0.9, -1.0] }) },
  bair: { name: 'Back Slash', knife: true, startup: 0.07, active: 0.08, endlag: 0.18, landLag: 0.1,
    hitboxes: [{ x: -42, y: -56, r: 28, dmg: 9, base: 400, growth: 6, angle: 145 }],
    wind: pose({ armA: [1.4, -1.2], armB: [0.6, -1.6], lean: 0.2, legA: [0.8, 1.7], legB: [0.4, 1.4] }),
    strike: pose({ armA: [-1.6, 0.05], armB: [-0.8, -1.2], lean: 0.35, legA: [0.6, 1.4], legB: [0.2, 1.1] }) },
  // AIR UP J: a RISING spin (it lifts her - once a jump, like Link's) that finishes with a slash right above her
  uair: { name: 'Rising Spin', knife: true, startup: 0.05, active: 0.3, endlag: 0.18, landLag: 0.12, mirrorSpin: 0.04,
    hitboxes: [{ x: 30, y: -54, r: 34, dmg: 2.5, base: 160, growth: 0, angle: 80, from: 0, to: 0.2, group: 0 },
               { x: -30, y: -54, r: 34, dmg: 2.5, base: 160, growth: 0, angle: 100, from: 0, to: 0.2, group: 0 },
               { x: 6, y: -112, r: 34, dmg: 7, base: 410, growth: 5.2, angle: 88, from: 0.2, to: 0.3, group: 1 }],
    wind: pose({ lean: 0.1, legA: [1.0, 1.6], legB: [0.5, 1.2], armA: [0.8, -1.4], armB: [0.3, -1.6] }),
    strike: pose({ lean: -0.1, legA: [0.4, 0.4], legB: [-0.3, 0.5], armA: [3.0, 0.05], armB: [-1.5, -0.3] }),
    fire(f, mult, c, a) { if (!f.upSpecialUsed) { f.upSpecialUsed = true; f.vy = -1250; f.ground = false; f.y -= 2; a.air = true; sfx.whoosh(true); } } },
  // AIR DOWN J: a slash from her side straight DOWN - it spikes
  dair: { name: 'Edge Drop', knife: true, startup: 0.14, active: 0.14, endlag: 0.2, landLag: 0.14, spike: true,
    hitboxes: [{ x: 28, y: -34, r: 26, dmg: 4, base: 160, growth: 1, angle: -50, from: 0, to: 0.06, group: 0 },
               { x: 8, y: 6, r: 30, dmg: 9, base: 420, growth: 6, angle: -85, from: 0.05, to: 0.14, group: 1 }],
    wind: pose({ legA: [0.9, 1.8], legB: [0.5, 1.6], armA: [1.8, -0.3], armB: [0.4, -1.6], lean: -0.1 }),
    strike: pose({ legA: [0.7, 1.4], legB: [0.3, 1.2], armA: [0.1, 0.02], armB: [-0.6, -1.0], lean: 0.4 }) },
  // ---- K ----
  neutralRanged: { name: 'Rasengan', startup: 0.04, active: 9, endlag: 0.14, landLag: 0.1, noClash: true, hitboxes: [],
    wind: H_POSE.palmW, strike: H_POSE.palmW,
    fire(f, mult, c, a) { a.held = 0; a.mode = 'charge'; },
    step(f, a, dt, inp) {
      if (a.phase !== 'active') return false;
      if (a.mode === 'rush') {                                     // RUNNING at them with it
        a.rt += dt; f.vx = f.face * H_RASEN.rush; a.poseOverride = H_POSE.palm;
        if (Math.random() < dt * 60) ghosts.push({ fig: figureOf(f), life: 0.14, max: 0.14, color: '#7fd8ff' });
        const hx = f.x + f.face * 36, hy = f.y - 55;
        ubSweep(f, hx, hy, 34, 10 * powerOf(f), f.face, a, 'rasen');
        for (const t of fighters) {
          if (t === f || allies(f, t) || t.respawnTimer > 0 || isIntangible(t) || t.halo > 0) continue;
          if (circleHitsFighter(hx, hy, 34, t)) { rasenHit(f, t); a.phase = 'end'; a.t = 0; f.vx *= 0.2; return true; }
        }
        if (a.rt > H_RASEN.rushT) { a.phase = 'end'; a.t = 0; f.vx *= 0.3; }
        return true;
      }
      if (inp.blockTap) { f.action = null; startDodge(f, inp.dir, inp.down, inp.up); return true; }   // (Z vanish: she KEEPS the charge)
      if (inp.spcHeld) {                                          // charging (full: she can keep holding it)
        a.held += dt; f.rasen = Math.min(1, (f.rasen || 0) + dt / H_RASEN.full);
        if (f.ground) f.vx = approach(f.vx, 0, FRICTION * dt); else f.vy = Math.min(f.vy, 160);
        if (f.rasen >= 1 && !a.full) { a.full = true; ring(f.x + f.face * 26, f.y - 60); sfx.parry(); }
        return true;
      }
      if (a.held < 0.16) { a.mode = 'rush'; a.rt = 0; f.rasen = Math.max(f.rasen || 0, 0.15); sfx.whoosh(true); return true; }   // a TAP: run in with it
      a.phase = 'end'; a.t = 0; return true;                      // let go after charging: she keeps it in her hand
    } },
  // SIDE K: throw a kunai / TELEPORT to it. TWO can be stuck in someone at once - so she can teleport-strike twice in a row:
  //   nothing out = THROW      one still flying = teleport to it      two stuck = teleport (the oldest first)
  //   ONE stuck: TAP = teleport strike, HOLD = throw a second one
  sideRanged: { name: 'Kunai', startup: 0.05, active: 0.04, endlag: 0.14, landLag: 0.06, noClash: true, hitboxes: [],
    wind: H_POSE.throwW, strike: H_POSE.throwS,
    fire(f, mult, c, a) {
      const out = projectiles.filter(q => q.kunai && q.owner === f && !q.up), stuck = out.filter(q => q.stuck), flying = out.filter(q => !q.stuck);
      if (!out.length) { hailieThrowKunai(f, false); return; }
      if (flying.length) { hailieKunaiTp(f, flying[0]); return; }
      if (stuck.length >= H_KUNAI.max) { hailieKunaiTp(f, stuck[0]); return; }
      a.decide = 0;                                               // one stuck: tap (teleport) or hold (throw another)?
    },
    step(f, a, dt, inp) {
      if (a.decide === undefined || a.phase !== 'active') return false;
      a.decide += dt;
      if (!inp.spcHeld) {                                          // let go: TELEPORT STRIKE
        const k = projectiles.find(q => q.kunai && q.owner === f && !q.up && q.stuck); a.decide = undefined;
        if (k) { hailieKunaiTp(f, k); return true; }
        hailieThrowKunai(f, false); return false;
      }
      if (a.decide >= H_KUNAI.holdT) { a.decide = undefined; hailieThrowKunai(f, false); a.poseOverride = H_POSE.throwS; return false; }   // still holding: a SECOND kunai
      a.t = Math.min(a.t, a.move.active * 0.5);                    // (waits on the button)
      return true;
    } },
  upRanged: { name: 'Kunai Rise', startup: 0.06, active: 0.05, endlag: 0.16, landLag: 0.1, noClash: true, hitboxes: [],
    wind: pose({ lean: 0, bob: -10, legA: [0.7, 0.9], legB: [-0.5, 0.4], armA: [0.4, -1.6], armB: [0.6, -1.6] }),
    strike: pose({ lean: -0.1, bob: -2, legA: [0.5, 0.4], legB: [-0.5, 0.3], armA: [3.0, 0.05], armB: [-0.6, -1.2] }),
    fire(f, mult, c, a) { hailieThrowTrio(f); a.air = !f.ground; } },
  downRanged: { name: 'Portal', startup: 0.08, active: 0.04, endlag: 0.16, landLag: 0.08, noClash: true, hitboxes: [],
    wind: pose({ lean: 0.1, bob: -12, legA: [0.8, 0.9], legB: [-0.6, 0.4], armA: [1.0, -1.2], armB: [0.8, -1.4] }),
    strike: pose({ lean: 0.2, bob: -14, legA: [0.9, 0.9], legB: [-0.7, 0.4], armA: [1.6, 0.05], armB: [1.4, 0.1] }),
    fire(f) { hailiePortal(f); } },
};

// ---------------- HAILIE'S MISHIMA STRING (neutral J x8) ----------------
// Reina's combo off the user's clip (reina-kazuya.mp4), hit for hit: ELECTRIC UPPERCUT > HIGH KICK > BODY BLOW > HANDSTAND KICK
// (sends them off) > dash in, FLOOR SWEEP > DEMON PALM > FLIP SLAM (she flips over with them and drives them through the floor)
// > DASH PUNCH (the only one that really launches). Every hit but the last holds them at a SET height and distance whatever
// their weight or damage, so the whole string connects - and she steers herself to the right range for each one.
// (her old knife string - jab, jab2, jab3 - is still in the table: COLTEN uses it when he rips her kunai away)
const HSTR = { reach: 380, near: 130, chase: 1500, open: 760, fire: ['#ff5a2c', '#ffd23f', '#ffffff'], dark: ['#b47cff', '#ff7ad9', '#ffffff'], wood: ['#5a4a3a', '#806b5a', '#b4a08a'] };
// what a hit does to them: vx = how fast they're carried forward, top = how high they're popped, stun = how long they're held
function hstrHit(vx, top, stun, fx) {
  return (f, t, a, h, clean) => {
    if (fx) fx(f, t, a);
    if (!clean || a.powered || t.action.crit) return;              // (blocked, armored, KO'd - or the charged uppercut, which launches for real)
    const up = f.y - t.y;
    t.vx = f.face * vx; t.vy = -Math.max(110, Math.sqrt(2 * GRAVITY * HITSTUN_GRAVITY * Math.max(0, top - up) * 1.35)); t.ground = false;
    t.action.dur = Math.max(t.action.dur, stun);
    (f.hstrHeld = f.hstrHeld || new Map()).set(t, t.action);
  };
}
// they DROP to meet the next hit: brought down (or up) to `hy` off the floor by the time her foot / fist gets there
function hstrMeet(f, a, dt, hy) {
  if (!f.hstrHeld) return;
  if (a.key === 'str1' && a.phase === 'startup') { f.hstrHeld = null; return; }   // (a new string)
  if (a.phase === 'end' || a.hit.size) return;
  for (const [t, act] of f.hstrHeld) {
    if (t.action !== act || t.dead || t.respawnTimer > 0 || !fighters.includes(t) || Math.abs(t.x - f.x) > HSTR.reach) { f.hstrHeld.delete(t); continue; }   // (got away, or someone else hit them)
    if (f.y - t.y < 1 && hy < 1) continue;                         // (already down on the floor)
    t.y = lerp(t.y, f.y - hy, 1 - Math.exp(-dt * 20)); t.vy = 0;
    act.dur = Math.max(act.dur, act.t + 0.12);
  }
}
// steer to `want` in front of whoever's nearest ahead of her (nobody there: drive on at `idle`). Never off the edge.
function hstrDrive(f, a, dt, want, idle, hy) {
  hstrMeet(f, a, dt, hy);
  if (!f.ground || a.phase === 'end' || a.phase === 'charge') return;
  if (a.hit.size) { if (!a.braked) { a.braked = true; f.vx = f.face * 60; } return; }   // (connected: she plants)
  let gap = null, held = false;                                    // (she only chases across a gap after someone the string already HAS: it's no way in on anyone else)
  for (const t of fighters) {
    if (t === f || allies(f, t) || t.dead || t.respawnTimer > 0 || Math.abs(t.y - f.y) > 200) continue;
    const mine = !!(t.action && f.hstrHeld && f.hstrHeld.get(t) === t.action), d = (t.x - f.x) * f.face;
    if ((held && !mine) || d <= -24 || d >= (mine ? HSTR.reach : HSTR.near)) continue;
    if (mine && !held) { held = true; gap = null; }
    if (gap === null || d < gap) gap = d;
  }
  f.vx = f.face * (gap === null ? idle : clamp((gap - want) * 22, 0, held ? HSTR.chase : Math.max(idle, HSTR.open)));
  omScissorEdge(f);
}
function hstrTrail(f, a, dt, col) {
  a.ghostT = (a.ghostT || 0) - dt;
  if (a.phase !== 'end' && a.ghostT <= 0) { a.ghostT = 0.025; ghosts.push({ fig: figureOf(f), life: 0.16, max: 0.16, color: col }); }
}
const hstrPow = (x, y, dir, cols, n, r) => {                         // the flash of a hit: sparks out the far side of them
  burst(x, y, cols, n, dir > 0 ? 0 : Math.PI, 1.0, 620, { grav: 0 });
  if (r) particles.push({ x, y, vx: 0, vy: 0, life: 0.12, max: 0.12, r, type: 'impact' });
};
function hstrWreck(x, y, n) {                                        // floorboards and smoke
  burst(x, y - 6, HSTR.wood, n, Math.PI / 2, 1.2, 620, { grav: 1100 }); dust(x, y, Math.round(n * 0.7), 2);
}
const HSLAM = { up: 0.3, lift: 118, out: 46 };                       // (the flip: seconds, how high they go over, where they land in front of her)
Object.assign(HAILIE_MOVES, {
  // the crouch dash, then the fist up through their chin - lightning all the way (HOLD J: charge it - see addPowerJab)
  str1: { name: 'Electric Uppercut', startup: 0.06, active: 0.12, endlag: 0.17, combo: 'str2', comboAfter: 0.1,
    hitboxes: [{ x: 32, y: -62, r: 27, dmg: 3, base: 120, growth: 0, angle: 80, from: 0.025, to: 0.12 }, { x: 30, y: -98, r: 20, dmg: 3, base: 120, growth: 0, angle: 80, from: 0.035, to: 0.12 }],
    wind: pose({ lean: 0.6, bob: -26, legA: [1.2, 1.4], legB: [-0.9, 0.4], armA: [0.1, -1.0], armB: [0.7, -1.8] }),
    strike: pose({ raw: true, lean: -0.22, bob: 8, legA: [0.3, 0.1], legB: [-0.6, 0.1], armA: [2.85, -0.15], armB: [-0.7, -1.3] }),
    fire(f) { dust(f.x - f.face * 12, f.y, 6, 1.3); },
    step(f, a, dt) {
      hstrDrive(f, a, dt, 34, 680, 0);
      if (a.phase === 'startup') hstrTrail(f, a, dt, OM.elec);
      if (a.phase === 'active' && Math.random() < dt * 60) bolt(f.x + f.face * 24, f.y - 90, Math.random() * Math.PI * 2, 30, 0.07, Math.random() < 0.5 ? '#ffd23f' : OM.elec);
      return false;
    },
    onHit: hstrHit(110, 92, 0.6, (f, t) => {
      const x = t.x + f.face * 14;
      for (let k = 0; k < 5; k++) bolt(x + (k - 2) * 7, t.y - 40, Math.PI / 2 - f.face * (k - 1) * 0.16, 90 + k * 14, 0.16, ['#ffffff', OM.elec, '#ffd23f', '#ff4d5e', OM.elec][k]);   // (straight up through them)
      burst(x, t.y - 80, [OM.elec, '#ffffff', '#ffd23f'], 20, Math.PI / 2, 0.9, 560, { grav: 0 }); ring(t.x, t.y - 60); sfx.clash(false);
      hitstop = Math.max(hitstop, 0.1); shake = Math.max(shake, 9);
    }) },
  str2: { name: 'High Kick', startup: 0.06, active: 0.12, endlag: 0.15, combo: 'str3', comboAfter: 0.09,
    hitboxes: [{ x: 44, y: -88, r: 34, dmg: 2, base: 120, growth: 0, angle: 70, from: 0.045, to: 0.12 }],
    wind: pose({ lean: 0.1, bob: -4, legB: [0.9, 1.9], legA: [-0.1, 0.2], armA: [0.9, -1.6], armB: [0.6, -1.8] }),
    strike: pose({ raw: true, lean: -0.55, bob: 0, legB: [2.25, 0.02], legA: [-0.1, 0.12], armA: [-0.7, -0.8], armB: [0.9, -1.4] }),
    step(f, a, dt) { hstrDrive(f, a, dt, 50, 260, 40); return false; },
    onHit: hstrHit(70, 62, 0.5, (f, t) => hstrPow(t.x, t.y - 60, f.face, HSTR.fire, 12, 10)) },
  str3: { name: 'Body Blow', startup: 0.05, active: 0.11, endlag: 0.15, combo: 'str4', comboAfter: 0.085,
    hitboxes: [{ x: 40, y: -62, r: 36, dmg: 1.5, base: 120, growth: 0, angle: 70, from: 0.04, to: 0.11 }],
    wind: pose({ lean: 0.3, bob: -14, legA: [0.8, 0.9], legB: [-0.7, 0.3], armA: [0.8, -1.7], armB: [-0.9, -1.7] }),
    strike: pose({ lean: 0.5, bob: -16, legA: [1.05, 0.9], legB: [-0.95, 0.2], armA: [0.4, -1.9], armB: [1.75, 0.05] }),
    step(f, a, dt) { hstrDrive(f, a, dt, 40, 260, 14); return false; },
    onHit: hstrHit(60, 66, 0.5, (f, t) => hstrPow(t.x, t.y - 45, f.face, HSTR.fire, 12, 10)) },
  // hands down on the floor, heel driven up through them: sent flying ahead of her
  str4: { name: 'Handstand Kick', startup: 0.08, active: 0.15, endlag: 0.18, combo: 'str5', comboAfter: 0.12,
    hitboxes: [{ x: 48, y: -74, r: 38, dmg: 2.5, base: 120, growth: 0, angle: 45, from: 0.05, to: 0.15 }],
    wind: pose({ lean: -1.1, bob: -8, legA: [1.2, 1.9], legB: [0.15, 0.6], armA: [-0.8, 0.1], armB: [-1.2, 0.1] }),
    strike: pose({ raw: true, lean: -2.0, bob: 2, legA: [2.15, 0], legB: [0.1, 0.25], armA: [-0.35, 0.05], armB: [0.15, 0.05] }),
    step(f, a, dt) { hstrDrive(f, a, dt, 54, 200, 26); return false; },
    onHit: hstrHit(620, 58, 0.8, (f, t) => {
      hstrPow(t.x, t.y - 55, f.face, HSTR.fire, 26, 20); ring(t.x, t.y - 55); dust(t.x, t.y, 6, 1.6);
      hitstop = Math.max(hitstop, 0.1); shake = Math.max(shake, 10);
    }) },
  // the aura lights up, she's across the gap and spins down into a sweep: they're bounced up off the floor
  str5: { name: 'Shadow Sweep', startup: 0.12, active: 0.14, endlag: 0.17, combo: 'str6', comboAfter: 0.1,
    hitboxes: [{ x: 48, y: -20, r: 32, dmg: 2.5, base: 130, growth: 0, angle: 75, from: 0.05, to: 0.14 }, { x: 44, y: -62, r: 34, dmg: 2.5, base: 130, growth: 0, angle: 75, from: 0.05, to: 0.14 }],
    wind: pose({ lean: 0.45, bob: -26, legA: [1.1, 1.3], legB: [-0.8, 0.8], armA: [0.9, -0.8], armB: [-0.9, -0.5] }),
    strike: pose({ lean: -0.5, bob: -30, legA: [1.6, 0.02], legB: [-0.3, 1.8], armA: [-0.9, 0.1], armB: [0.8, -0.9] }),
    step(f, a, dt) {
      hstrDrive(f, a, dt, 50, 260, 2); hstrTrail(f, a, dt, OM.elec);
      if (!a.lit) { a.lit = true; ring(f.x, f.y - 50); burst(f.x, f.y - 50, HSTR.dark, 18, 0, Math.PI, 420, { grav: -200 }); sfx.whoosh(true); }
      if (a.phase === 'end') { a.poseOverride = null; return false; }
      const m = a.move, k = clamp(((a.phase === 'active' ? m.startup : 0) + a.t) / (m.startup + m.active * 0.35), 0, 1);
      a.poseOverride = { ...(k < 0.7 ? m.wind : m.strike), turnX: Math.cos(k * Math.PI * 2) };   // one whole turn into it
      return false;
    },
    onHit: hstrHit(80, 44, 0.55, (f, t) => { hstrPow(t.x, f.y - 24, f.face, HSTR.fire, 18, 14); hstrWreck(t.x, f.y, 10); shake = Math.max(shake, 8); }) },
  str6: { name: 'Demon Palm', startup: 0.1, active: 0.12, endlag: 0.17, combo: 'str7', comboAfter: 0.09,
    hitboxes: [{ x: 46, y: -54, r: 38, dmg: 3, base: 130, growth: 0, angle: 50, from: 0.035, to: 0.12 }],
    wind: pose({ lean: 0.1, bob: -14, legA: [0.8, 0.9], legB: [-0.7, 0.3], armA: [-0.8, -1.6], armB: [1.2, -0.8] }),
    strike: pose({ lean: 0.6, bob: -18, legA: [1.25, 0.9], legB: [-1.1, 0.05], armA: [1.6, 0], armB: [-1.0, -0.5] }),
    step(f, a, dt) {
      hstrDrive(f, a, dt, 46, 260, 4); hstrTrail(f, a, dt, '#ff7ad9');
      if (Math.random() < dt * 60) burst(f.x + f.face * 30, f.y - 60, HSTR.dark, 1, 0, Math.PI, 160, { grav: 0 });
      return false;
    },
    onHit: hstrHit(40, 12, 0.6, (f, t) => {
      hstrPow(t.x, t.y - 55, f.face, HSTR.fire, 26, 24); burst(t.x, t.y - 55, HSTR.dark, 26, 0, Math.PI, 480, { grav: 0 }); ring(t.x, t.y - 55);
      hitstop = Math.max(hitstop, 0.13); shake = Math.max(shake, 12);
    }) },
  // THE FLIP SLAM: she takes hold of them, somersaults over the top with them, and puts their back through the floor
  str7: { name: 'Flip Slam', startup: 0.05, active: 0.42, endlag: 0.16, combo: 'str8', comboAfter: 0.36, noClash: true,
    hitboxes: [{ x: 36, y: -52, r: 36, dmg: 1, base: 60, growth: 0, angle: 60, from: 0.02, to: 0.08 }],
    wind: pose({ lean: 0.3, bob: -8, legA: [0.8, 0.6], legB: [-0.7, 0.3], armA: [1.3, -0.5], armB: [1.1, -0.6] }),
    strike: pose({ lean: 0.45, bob: -10, legA: [0.9, 0.7], legB: [-0.8, 0.2], armA: [1.6, -0.1], armB: [1.4, -0.1] }),
    onHit(f, t, a, h, clean) {
      if (!clean || t.action.crit || a.hold || a.powered) return;    // (only ever one of them - and never out of a shield)
      a.hold = t; a.holdAct = t.action; a.holdT = a.t; a.hx = (t.x - f.x) * f.face; a.hy = t.y - f.y;
      t.action.dur = 1; t.action.locked = true; sfx.whoosh(true);
    },
    step(f, a, dt) {
      const t = a.hold;
      if (!t) {
        hstrDrive(f, a, dt, 38, 260, 2);
        if (a.phase === 'active' && a.t > 0.09) { a.phase = 'end'; a.t = 0; }   // (caught nobody)
        return false;
      }
      if (a.phase !== 'active' || a.slammed) { if (a.phase === 'end') a.poseOverride = null; return false; }
      if (t.action !== a.holdAct || t.dead || t.respawnTimer > 0 || !fighters.includes(t)) { a.hold = null; a.poseOverride = null; a.phase = 'end'; a.t = 0; return false; }   // (someone else hit them out of it)
      const k = clamp((a.t - a.holdT) / HSLAM.up, 0, 1), arc = Math.sin(Math.PI * k);
      f.vx = 0;
      const S = f.onPlatform || STAGE, wide = wideFloor() && !f.onPlatform;
      let x = f.x + f.face * (lerp(a.hx, HSLAM.out, k) - 26 * arc);
      if (!wide) x = clamp(x, S.x + 12, S.x + S.w - 12);             // (at the edge: they still land on the floor)
      t.x = x; t.y = f.y + lerp(a.hy, 0, k) - HSLAM.lift * arc; t.vx = t.vy = 0; t.ground = false; t.onPlatform = null; t.face = -f.face;
      t.action.downed = -f.face * (0.02 + 2 * k);                    // (turned right over: upside down by the time they hit)
      a.poseOverride = { ...pose({ lean: 0.5, legA: [0.9, 1.5], legB: [0.4, 1.4], armA: [1.7, -0.2], armB: [1.5, -0.2], bob: 62 * arc - 12 * k, spin: f.face * Math.PI * 2 * k }), raw: true };
      hstrTrail(f, a, dt, HL.red);
      if (k < 1) return false;
      a.slammed = true; t.action.locked = false; t.action.downed = 0; t.y = f.y - 2;
      hHit(f, t, { dmg: 3.5, base: 120, growth: 0, angle: 80 }, t.x, f.y - 20);
      a.poseOverride = pose({ lean: 0.75, bob: -30, legA: [1.3, 1.7], legB: [-0.6, 1.3], armA: [0.7, 0.1], armB: [0.5, 0.1] });   // (landed on top of them)
      if (t.action && t.action.type === 'hitstun' && !t.action.crit) { t.vx = f.face * 190; t.vy = -470; t.ground = false; t.action.dur = Math.max(t.action.dur, 0.75); f.hstrHeld = new Map([[t, t.action]]); }   // (bounced back up)
      hstrWreck(t.x, f.y, 26); ring(t.x, f.y - 8);
      cracks.push({ x: t.x, y: f.y, life: 3, max: 3, seed: (t.x * 1.7) % 1000, size: 1.1 });
      hitstop = Math.max(hitstop, 0.13); shake = Math.max(shake, 16); sfx.slam();
      return false;
    } },
  // ...and the last one: a dash in and a straight punch right through them
  str8: { name: 'Demon Breaker', startup: 0.1, active: 0.13, endlag: 0.28,
    hitboxes: [{ x: 46, y: -58, r: 38, dmg: 6, base: 420, growth: 5, angle: 34, from: 0.035, to: 0.13 }],
    wind: pose({ lean: 0.15, bob: -16, legA: [0.9, 1.0], legB: [-0.8, 0.3], armA: [-0.9, -1.8], armB: [1.4, -0.4] }),
    strike: pose({ raw: true, lean: 0.55, bob: -20, legA: [1.3, 1.0], legB: [-1.15, 0.02], armA: [1.58, 0], armB: [-0.8, -1.6] }),
    step(f, a, dt) { hstrDrive(f, a, dt, 50, 300, 8); if (a.phase !== 'end') hstrTrail(f, a, dt, '#ffffff'); return false; },
    onHit(f, t) {
      const y = t.y - 55;
      hstrPow(t.x, y, f.face, ['#ffffff', '#cfd8e6', OM.elec], 34, 28); burst(t.x, y, HSTR.fire, 14, 0, Math.PI, 380, { grav: 0 });
      for (let k = 0; k < 3; k++) auraWaves.push({ x: t.x, y, t: -k * 0.05, dur: 0.24, max: 44 + k * 16, color: k === 1 ? OM.elec : '#ffffff' });
      hstrWreck(t.x, f.y, 14); hitstop = Math.max(hitstop, 0.16); shake = Math.max(shake, 16);
    } },
});

// =====================================================================
//  FLAME KING - a wandering swordsman wreathed in living fire
//  up K = FLAME DASH (charge up in place, then rocket any way you hold), neutral K = FIREBALL (charge it - BLOCK stores
//  the charge, a full one stores itself - K again fires it), side K = FIRE BOLT (short range: it explodes into a burning
//  aura, and anyone it catches is stuck in there till it burns out - see FK_BOLT), down K = FALCON KICK (a stored fireball powers it up), neutral J = UPPERCUT > LOW KICK > HEADBUTT (drives them into the ground: buried)
// =====================================================================
const FK_DUNK = { wind: 0.08, rise: 1150, riseVx: 220, riseT: 0.34, dive: 1500, diveVx: 260, endlag: 0.28,
                  upper: { dmg: 5, base: 120, growth: 0, angle: 88 },
                  dunk: { dmg: 11, base: 430, growth: 6.6, angle: -72 },   // (growth 5.4 -> 6.6: a finisher now)
                  // THE SLAM (on landing): his fist into the floor - it hits anyone round it, AND whoever he caught with the uppercut
                  // (if they're still close) - then a WAVE OF FIRE tears along the floor in front of him
                  slam: { r: 95, catchR: 420, hit: { dmg: 6, base: 360, growth: 4.6, angle: 62 } },   // (300 / 3.4 -> 360 / 4.6)
                  wave: { speed: 950, life: 0.6, r: 28, dmg: 6, base: 260, growth: 3.2, angle: 68 } };
const FK = {
  fox: { charge: 0.42, speed: 1550, fly: 0.45, endlag: 0.32 },   // (fly 0.3 -> 0.45: it shoots him ~50% further out)
  ball: { chargeTime: 1.3, endlag: 0.22 },
  refl: { r: 78, min: 0.2, endlag: 0.16 },
  pillar: { w: 74, h: 150, life: 1.0, every: 0.1, tick: { dmg: 1.1, base: 30, growth: 0, angle: 90, noStop: true }, final: { dmg: 4, base: 320, growth: 3.4, angle: 80 } },
  bury: { sink: 34, min: 0.5, max: 1.6, per: 1 / 150 },
  // FALCON KICK (down K): a flaming kick that rockets him forward (diagonally down in the air). A STORED FIREBALL charge gets
  // poured into it: up to +35% speed, +70% distance and +70% damage at a full one (and it's used up)
  kick: { wind: 0.14, speed: 1600, dur: 0.38, dmg: 10, base: 400, growth: 6.4, endlag: 0.3 },
  // FIRE RAIN (side K): three fireballs lobbed up in arcs - near, far, middle - that rain down and leave PATCHES OF FIRE that
  // burn ANYONE standing in them (Flame King too)
  rain: { g: 2400, dist: [150, 330, 240], time: [0.55, 0.8, 0.68] },
  patch: { w: 90, life: 4, every: 0.25, dmg: 1.2, max: 6 },
  noReflect: ['beam', 'disc', 'dragon', 'tiger', 'batarang', 'fkPillar', 'fkBurn', 'fkToss', 'tile'],
};
const fkMid = f => f.y - 50 * ((f.look && f.look.scale) || 1);
// POWER DUNK'S SLAM: the fist hits the floor - anyone round it (and whoever the uppercut caught, if they're still close) takes it,
// and a wave of fire runs out along the floor in front of him
function fkSlam(f, a) {
  const D = FK_DUNK, sc = (f.look && f.look.scale) || 1, x = f.x + f.face * 30 * sc, y = f.y - 20;
  ultHitCtx = false;
  fxHit(f, a, x, y, D.slam.r * sc, D.slam.hit, f.face, 'slam');
  const v = a.v || a.caught;
  if (v && fighters.includes(v) && !(a.hitG.slam && a.hitG.slam.has(v)) && v.respawnTimer <= 0 && !v.dead && !v.out && Math.hypot(v.x - x, v.y - f.y) < D.slam.catchR * sc) {
    a.hitG.slam.add(v); applyHit(v, D.slam.hit, f.face, powerOf(f), v.x, v.y - 40, { fighter: f });
  }
  hitstop = Math.max(hitstop, 0.06); impactFrame = Math.max(impactFrame, 0.04);
  const W = D.wave, pl = f.onPlatform;
  projectiles.push({ owner: f, kind: 'wave', fkWave: true, x: x + f.face * 20, y: f.y - W.r + 4, floorY: f.y, vx: f.face * W.speed, vy: 0, r: W.r,
    dmg: W.dmg, base: W.base, growth: W.growth, angle: W.angle, mult: powerOf(f), life: W.life, color: '#ff7a1a', hit: new Set(), pierce: true, trail: [],
    edgeL: pl ? pl.x : STAGE.x, edgeR: pl ? pl.x + pl.w : STAGE.x + STAGE.w });
}
// one hit of a custom move on everyone in a circle (each group hits a fighter once)
function fxHit(f, a, x, y, r, h, dir, grp) {
  a.hitG = a.hitG || {}; const set = a.hitG[grp] || (a.hitG[grp] = new Set());
  ubFx(f, a, x, y, r, h, dir, grp);                                // (the ULT BALL)
  for (const t of fighters) {
    if (t === f || allies(f, t) || set.has(t) || t.respawnTimer > 0 || t.halo > 0 || t.dead || t.poofT > 0) continue;
    if (!circleHitsFighter(x, y, r, t)) continue;
    set.add(t); a.hit.add(t);
    applyHit(t, h, dir, (a.mult || 1) * powerOf(f), x, y, { fighter: f });
  }
}
function fkFlames(x, y, n, spread, sp) {                         // (a burst of real fire - see fkFire)
  for (let i = 0; i < Math.round(n * 1.6); i++) {
    const ang = -Math.PI / 2 + (Math.random() - 0.5) * 2 * spread, v = sp * (0.25 + 0.75 * Math.random());
    fkEmit(x + (Math.random() - 0.5) * 8, y + (Math.random() - 0.5) * 8, Math.cos(ang) * v, Math.sin(ang) * v, 5 + Math.random() * 6, 0.3 + Math.random() * 0.25);
  }
}
const FK_BASE = {};
for (const [k, m] of Object.entries(STICKMAN_MOVES)) FK_BASE[k] = { ...m };
for (const k of ['nairR', 'fairR', 'bairR', 'dairR']) delete FK_BASE[k];   // (his K moves are the same in the air)
const FLAMEKING_MOVES = {
  ...FK_BASE,
  // SIDE J: POWER DUNK (Terry Bogard) - a rising LEFT UPPERCUT carries them up into the air with him... then at the top he
  // brings the RIGHT down in a flying superman punch that crashes them into the ground
  sideGround: { name: 'Power Dunk', startup: 0.08, active: 0.6, endlag: 0.28, landLag: 0.32, fkDunk: true, slamLand: true,
    onLand(f, a) { if (a.fx === 'dunk') { fkFlames(f.x + f.face * 24, f.y - 6, 22, 1.2, 460); fkSlam(f, a); } },   // (THE SLAM: lands fist first)
    wind: pose({ bob: -14, lean: 0.25, legA: [0.8, 1.0], legB: [-0.6, 0.5], armB: [0.2, -2.2], armA: [-0.4, -1.4] }),
    strike: pose({ bob: 0, lean: -0.15, legA: [0.3, 0.6], legB: [-0.4, 1.0], armB: [2.9, -0.1], armA: [-0.6, -1.0] }),
    step(f, a, dt) {
      const D = FK_DUNK, sc = (f.look && f.look.scale) || 1;
      if (a.fx === undefined) { a.fx = 'wind'; a.t = 0; a.phase = 'startup'; }
      const fist = () => { const J = fkJoints(f); return J && J.hA ? J.hA : { x: f.x + f.face * 30, y: f.y - 80 * sc }; };
      if (a.fx === 'wind') {
        if (f.ground) f.vx = approach(f.vx, 0, FRICTION * dt); else f.vy = Math.min(f.vy, 60);
        if (a.t >= D.wind) { a.fx = 'rise'; a.t = 0; a.phase = 'active'; f.vy = -D.rise; f.vx = f.face * D.riseVx; f.ground = false; f.y -= 2; a.air = true; sfx.whoosh(true); }
        return true;
      }
      if (a.fx === 'rise') {                                         // THE LEFT UPPERCUT: up he goes - and them with him
        a.poseOverride = pose({ bob: 0, lean: -0.2, legA: [0.2, 0.5], legB: [-0.5, 1.1], armB: [-0.5, -1.0], armA: [2.95, -0.05] });
        const h = fist();
        for (let i = fkRate(120, dt); i--;) fkEmit(h.x, h.y, (Math.random() - 0.5) * 40, 60 + Math.random() * 80, 5 + Math.random() * 3, 0.16);
        if (!a.v) {
          fxHit(f, a, h.x, h.y, 30 * sc, D.upper, f.face, 'up');
          const got = a.hitG && a.hitG.up && [...a.hitG.up].find(t => t.action && t.action.type === 'hitstun');
          if (got) { a.v = got; burst(h.x, h.y, FIRE, 12, 0, Math.PI, 360, { grav: 0 }); }
        }
        if (a.v && fighters.includes(a.v) && a.v.action && a.v.action.type === 'hitstun') {   // (carried up on his fist)
          const v = a.v; v.x = f.x + f.face * 34 * sc; v.y = f.y - 70 * sc; v.vx = f.vx; v.vy = f.vy; v.action.dur = Math.max(v.action.dur, v.action.t + 0.2); v.action.locked = true;
        } else a.v = null;
        if (a.t >= D.riseT || f.vy > -120) { a.fx = 'dunk'; a.t = 0; f.vy = D.dive; f.vx = f.face * D.diveVx; sfx.whoosh(true);
          if (a.v) {                                                 // THE RIGHT: a superman punch straight down through them
            const v = a.v; ultHitCtx = false;
            applyHit(v, D.dunk, f.face, powerOf(f), v.x, v.y - 50, { fighter: f });
            fkFlames(v.x, v.y - 40, 24, Math.PI, 520); shake = Math.max(shake, 12); hitstop = Math.max(hitstop, 0.1);
            impactFrame = Math.max(impactFrame, 0.06); impactAt = { x: v.x, y: v.y - 40, ang: Math.PI / 2, all: false, focus: true };
            a.dunked = true;
          }
        }
        return true;
      }
      if (a.fx === 'dunk') {                                         // diving down behind the punch
        a.poseOverride = pose({ bob: 0, lean: 0.9, legA: [-0.5, 0.3], legB: [-0.8, 0.4], armB: [0.4, 0], armA: [-1.2, -0.5] });
        f.vy = Math.max(f.vy, D.dive * 0.8);
        const h = fist();
        for (let i = fkRate(160, dt); i--;) fkEmit(h.x, h.y, -f.face * 60 + (Math.random() - 0.5) * 40, -120 - Math.random() * 80, 6 + Math.random() * 4, 0.18);
        if (!a.dunked) fxHit(f, a, h.x, h.y, 30 * sc, D.dunk, f.face, 'dunk');   // (missed the uppercut: the punch still hits on the way down)
        if (f.ground || a.t > 0.8) {                                 // CRASH: the ground takes it
          a.fx = 'end'; a.t = 0; a.phase = 'end'; a.poseOverride = null;
          if (f.ground) { dust(f.x + f.face * 20, f.y, 16, 2.2); cracks.push({ x: f.x + f.face * 20, y: f.y, life: 2.5, max: 2.5, seed: Math.random() * 1000, size: 1.2 });
            fkFlames(f.x + f.face * 24, f.y - 6, 22, 1.2, 460); ring(f.x + f.face * 20, f.y - 8); shake = Math.max(shake, 14); sfx.slam();
            fkSlam(f, a); }
        }
        return true;
      }
      if (a.t >= D.endlag) f.action = null;
      return true;
    } },
  // UP J: RISING FLAME WAVE - the same giant wave, curling round the top half of him (one side, over his head, to the other)
  upGround: { name: 'Rising Flame Wave', startup: 0.12, active: 0.24, endlag: 0.3, landLag: 0.2, noClash: true, hitboxes: [],
    wind: pose({ bob: -14, lean: 0.1, legA: [0.8, 0.8], legB: [-0.7, 0.5], armA: [0.5, -2.4], armB: [0.3, -2.2] }),
    strike: pose({ bob: -4, lean: -0.05, legA: [0.6, 0.3], legB: [-0.55, 0.2], armA: [2.9, 0], armB: [-2.9, 0] }),
    fire(f) { fkArcSpawn(f, 'up'); } },
  // ---- AIR SIDE J: FLAME WAVE - the giant crescent of fire round the front half of him (he turns to face the way you hold) ----
  fair: { name: 'Flame Wave', startup: 0.12, active: 0.24, endlag: 0.26, landLag: 0.16, noClash: true, hitboxes: [], turnAir: true,
    wind: pose({ bob: -10, lean: -0.3, legA: [0.9, 1.4], legB: [0.4, 1.1], armA: [-1.2, -0.6], armB: [-0.9, -0.8] }),
    strike: pose({ bob: -6, lean: 0.35, legA: [1.0, 1.2], legB: [0.3, 1.0], armA: [1.45, 0], armB: [1.75, 0.1] }),
    fire(f) { fkArcSpawn(f, 'side', true); } },
  // ---- AIR UP J: RISING FLAME WAVE - the same wave curling over the top of him ----
  uair: { name: 'Rising Flame Wave', startup: 0.12, active: 0.24, endlag: 0.26, landLag: 0.16, noClash: true, hitboxes: [],
    wind: pose({ bob: -14, lean: 0.1, legA: [1.0, 1.5], legB: [0.5, 1.2], armA: [0.5, -2.4], armB: [0.3, -2.2] }),
    strike: pose({ bob: -4, lean: -0.05, legA: [0.8, 1.0], legB: [0.3, 0.9], armA: [2.9, 0], armB: [-2.9, 0] }),
    fire(f) { fkArcSpawn(f, 'up', true); } },
  // ---- AIR NEUTRAL J: FIREBALL SPIN - he whirls round with a fireball blazing in each hand: they reach well past his fists
  //      (both sides at once) - two quick hits that keep them in, then a bigger burst that sends them off ----
  nair: { name: 'Fireball Spin', startup: 0.06, active: 0.34, endlag: 0.14, landLag: 0.1, mirrorSpin: 0.05, fkSpin: true,
    hitboxes: [0, 1, 2].flatMap(g => [[1, -58], [-1, -58], [0.7, -92], [-0.7, -24], [0.7, -24], [-0.7, -92]].map(([sd, y]) => ({ x: 52 * sd, y, r: 24, from: g * 0.115, to: g * 0.115 + 0.11, group: g,
      ...(g < 2 ? { dmg: 2.5, base: 140, growth: 0.4, angle: sd > 0 ? 75 : 105 } : { dmg: 4.5, base: 330, growth: 4.6, angle: sd > 0 ? 45 : 135 }) }))),   // (high and low as well as out to the sides: it's TILTED)
    step(f, a) {                                                      // TILTED: the line of his arms rocks as he spins - up on one side, down on the other
      if (a.phase === 'active') {
        const tilt = Math.sin(a.t * 26) * 0.75, base = FLAMEKING_MOVES.nair.strike;
        a.poseOverride = { ...base, armA: [1.57 - tilt, 0], armB: [-1.57 - tilt, 0], lean: tilt * 0.15, mirror: Math.floor(a.t / 0.05) % 2 === 1, raw: true };
      } else a.poseOverride = null;
      return false;
    },
    wind: pose({ lean: 0.05, legA: [0.9, 1.6], legB: [0.5, 1.4], armA: [0.6, -1.4], armB: [-0.4, -1.4] }),
    strike: pose({ lean: 0, legA: [0.5, 1.2], legB: [-0.4, 1.0], armA: [1.57, 0], armB: [-1.57, 0] }),
    onHit(f, t, a, h) { fkFlames(t.x, t.y - 55, h && h.group === 2 ? 14 : 5, Math.PI, 320); } },
  // ---- NEUTRAL J: UPPERCUT > LOW KICK > HEADBUTT (the last one BURIES them) ----
  jab: { name: 'Rising Uppercut', startup: 0.06, active: 0.07, endlag: 0.14, lunge: 260, combo: 'jab2',
    hitboxes: [{ x: 26, y: -78, r: 20, dmg: 4, base: 120, growth: 0.5, angle: 72 }],
    wind: pose({ bob: -10, lean: 0.2, armA: [0.3, -2.2], armB: [-0.3, -1.4], legA: [0.6, 0.8], legB: [-0.5, 0.3] }),
    strike: pose({ bob: 2, lean: -0.1, armA: [2.8, -0.2], armB: [-0.4, -1.0], legA: [0.2, 0.1], legB: [-0.3, 0.1] }) },
  jab2: { name: 'Low Leg Kick', startup: 0.05, active: 0.07, endlag: 0.14, lunge: 220, combo: 'jab3',
    hitboxes: [{ x: 38, y: -22, r: 20, dmg: 3.5, base: 110, growth: 0.4, angle: 50 }],
    wind: pose({ bob: -6, lean: -0.15, legA: [-0.5, 1.2], armA: [0.6, -1.6], armB: [-0.4, -1.4] }),
    strike: pose({ bob: -12, lean: -0.3, legA: [1.45, 0.05], legB: [-0.5, 0.6], armA: [-0.8, -0.6], armB: [0.9, -1.2] }) },
  jab3: { name: 'Burying Headbutt', startup: 0.1, active: 0.08, endlag: 0.38, lunge: 320,
    hitboxes: [{ x: 28, y: -72, r: 24, dmg: 7, base: 200, growth: 1.4, angle: -70 }],
    wind: pose({ lean: -0.45, bob: -4, armA: [-0.6, -0.8], armB: [-0.9, -0.6], legA: [0.5, 0.4], legB: [-0.5, 0.2] }),
    strike: pose({ lean: 0.75, bob: -14, armA: [-1.2, -0.3], armB: [-1.4, -0.2], legA: [0.9, 0.8], legB: [-0.8, 0.2] }),
    onHit(f, t) {
      if (t.minion || !t.action || t.action.type !== 'hitstun') return;
      if (!f.ground || Math.abs(t.y - f.y) > 60) return;              // (only on the ground: in the air it just spikes them)
      fkBury(t, f.y);
    } },
  // ---- NEUTRAL K: FIREBALL (charge / store / fire) ----
  neutralRanged: { name: 'Fireball', startup: 0.08, active: 0.05, endlag: FK.ball.endlag, landLag: 0.08, fkBall: true,
    wind: pose({ armA: [0.4, -2.2], armB: [0.6, -2.0], lean: -0.15, legA: [0.6, 0.5], legB: [-0.5, 0.2] }),
    strike: pose({ armA: [1.57, 0], armB: [1.4, -0.2], lean: 0.15, legA: [0.6, 0.4], legB: [-0.6, 0.1] }),
    step(f, a, dt, inp) {
      if (a.fx === undefined) {
        a.fx = 'charge'; a.phase = 'charge'; a.t = 0; a.c = f.fkStore || 0; f.fkStore = 0;
        if (a.c >= 1) { fkFireBall(f, a); return true; }            // (a stored full one: out it goes)
      }
      if (a.fx === 'charge') {
        if (f.ground) f.vx = approach(f.vx, 0, FRICTION * dt); else { f.vy = Math.min(f.vy, 120); f.vx *= Math.exp(-dt * 4); }
        a.c = Math.min(1, a.c + dt / FK.ball.chargeTime);
        if (Math.random() < dt * (20 + 50 * a.c)) fkFlames(f.x + f.face * 38, f.y - 62, 1, 2.5, 120 + 160 * a.c);
        if (a.c >= 1) {                                               // FULL: it stores itself
          f.fkStore = 1; f.action = null; ring(f.x + f.face * 38, f.y - 62); sfx.parry();
          painTexts.push({ x: f.x, y: f.y - 130, t: 0.6, max: 0.6, text: 'FULL CHARGE', big: false });
          return true;
        }
        if (inp.blockTap || f.dodgeBuf > 0) {                          // BLOCK: keep the charge for later
          f.fkStore = a.c; f.dodgeBuf = 0; f.action = null;
          painTexts.push({ x: f.x, y: f.y - 130, t: 0.5, max: 0.5, text: 'STORED', big: false });
          return true;
        }
        if (!inp.spcHeld && a.t > 0.1) fkFireBall(f, a);
        return true;
      }
      if (a.t >= FK.ball.endlag) f.action = null;
      return true;
    } },
  // ---- SIDE K: FIRE BOLT - explodes where it hits (or at the end of its range) into an aura that holds whoever it catches ----
  sideRanged: { name: 'Fire Bolt', startup: 0.16, active: 0.06, endlag: 0.32, landLag: 0.12, noClash: true, hitboxes: [],
    wind: pose({ armA: [-0.9, -1.0], armB: [0.5, -1.6], lean: -0.25, legA: [0.6, 0.4], legB: [-0.6, 0.2] }),
    strike: pose({ armA: [1.57, 0], armB: [-0.9, -0.8], lean: 0.25, legA: [0.8, 0.5], legB: [-0.7, 0.1] }),
    fire(f, mult) {
      if (fkBoltOut(f)) {                                             // (one at a time: just a puff of smoke)
        burst(f.x + f.face * 34, f.y - 64, ['#6e6e78', '#a8a8b0'], 8, Math.PI / 2, 0.8, 160, { grav: -120 });
        return;
      }
      const B = FK_BOLT;
      spawnShot(f, { x: 34, y: B.up, vx: B.speed, vy: 0, r: B.r, dmg: B.dmg, base: 20, growth: 0, angle: 0, life: 3 }, mult);
      const sh = projectiles[projectiles.length - 1]; sh.fkBolt = true; sh.fkBall = true; sh.color = '#ff6a1a'; sh.trailLen = 9; sh.run = 0;
      fkFlames(f.x + f.face * 36, f.y - 64, 14, 0.9, 340); sfx.whoosh(true);
    } },
  // ---- UP K: FLAME DASH - burn in place, then rocket whichever way you hold ----
  upRanged: { name: 'Flame Dash', startup: FK.fox.charge, active: FK.fox.fly, endlag: FK.fox.endlag, landLag: 0.14,
    wind: pose({ bob: -10, lean: 0.3, legA: [1.2, 1.9], legB: [0.8, 1.7], armA: [0.9, -2.2], armB: [0.6, -2.2] }),
    strike: pose({ lean: 0.55, armA: [-0.7, -0.2], armB: [-0.9, -0.2], legA: [-0.4, 0.2], legB: [-0.6, 0.3] }),
    step(f, a, dt, inp) {
      const C = FK.fox;
      if (a.fx === undefined) { a.fx = 'charge'; a.phase = 'startup'; a.t = 0; a.can = f.ground || !f.upSpecialUsed; if (!f.ground) f.upSpecialUsed = true; }
      if (a.fx === 'charge') {
        if (f.ground) f.vx = approach(f.vx, 0, FRICTION * dt); else { f.vy = Math.min(f.vy, 40); f.vx *= Math.exp(-dt * 8); }
        if (Math.random() < dt * 90) fkFlames(f.x + (Math.random() - 0.5) * 50, f.y - Math.random() * 90, 1, 1.4, 220);
        fxHit(f, a, f.x, fkMid(f), 48, { dmg: 1.5, base: 60, growth: 0, angle: 90, noStop: true }, f.face, 'c' + Math.floor(a.t / 0.1));
        if (a.t >= C.charge) {
          if (!a.can) { a.fx = 'end'; a.phase = 'end'; a.t = 0; return true; }
          let dx = inp.dir || 0, dy = (inp.down ? 1 : 0) - (inp.up ? 1 : 0);
          if (f.ground && dy > 0) dy = 0;
          if (!dx && !dy) dy = -1;
          const n = Math.hypot(dx, dy); a.vx = dx / n * C.speed; a.vy = dy / n * C.speed;
          if (dx) f.face = Math.sign(dx);
          a.ang = dy < 0 && Math.abs(dx) < 0.5 ? 82 : dy > 0 ? -55 : 40;
          a.fx = 'fly'; a.phase = 'active'; a.t = 0; f.ground = false; f.y -= 2; a.air = true; f.upSpecialUsed = true;
          ring(f.x, fkMid(f)); fkFlames(f.x, fkMid(f), 24, Math.PI, 520); shake = Math.max(shake, 6); sfx.whoosh(true);
        }
        return true;
      }
      if (a.fx === 'fly') {
        f.vx = a.vx; f.vy = a.vy;
        a.ghostT = (a.ghostT || 0) - dt;
        if (a.ghostT <= 0) { a.ghostT = 0.02; ghosts.push({ fig: figureOf(f), life: 0.2, max: 0.2, color: '#ff7a1a' }); }
        if (Math.random() < dt * 120) fkFlames(f.x + (Math.random() - 0.5) * 30, fkMid(f) + (Math.random() - 0.5) * 60, 1, 1, 160);
        fxHit(f, a, f.x, fkMid(f), 36, { dmg: 9, base: 330, growth: 5, angle: a.ang }, Math.sign(a.vx) || f.face, 'fly');
        if (a.t >= C.fly) { a.fx = 'end'; a.phase = 'end'; a.t = 0; f.vx *= 0.3; f.vy *= 0.2; }
        return true;
      }
      if (a.t >= C.endlag) f.action = null;
      return true;
    } },
  // ---- DOWN K: FALCON KICK - powered up by a stored fireball ----
  downRanged: { name: 'Falcon Kick', startup: FK.kick.wind, active: FK.kick.dur, endlag: FK.kick.endlag, landLag: 0.16, fkKick: true,
    wind: pose({ lean: -0.2, bob: -10, legA: [0.3, 1.6], legB: [-0.4, 0.3], armA: [-0.6, -1.0], armB: [0.8, -1.4] }),
    strike: pose({ lean: -0.45, bob: -16, legA: [1.6, 0], legB: [-0.4, 1.3], armA: [-1.3, -0.3], armB: [2.3, -0.4] }),
    step(f, a, dt) {
      const K = FK.kick;
      if (a.fx === undefined) {
        a.fx = 'wind'; a.phase = 'startup'; a.t = 0; a.boost = clamp(f.fkStore || 0, 0, 1); f.fkStore = 0;
        if (a.boost > 0) { painTexts.push({ x: f.x, y: f.y - 130, t: 0.6, max: 0.6, text: 'POWERED UP!', big: a.boost >= 1 }); ring(f.x + f.face * 38, f.y - 62); sfx.parry(); }
      }
      const J = fkJoints(f), foot = J && J.fA ? J.fA : { x: f.x + f.face * 30, y: f.y - 20 };
      if (a.fx === 'wind') {
        if (f.ground) f.vx = approach(f.vx, 0, FRICTION * dt); else { f.vy = Math.min(f.vy, 60); f.vx *= Math.exp(-dt * 6); }
        for (let i = fkRate(60 + 160 * a.boost, dt); i--;) fkEmit(foot.x + (Math.random() - 0.5) * 12, foot.y + (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 60, -80 - Math.random() * 100, 5 + 4 * a.boost, 0.2 + Math.random() * 0.1);
        if (a.t >= K.wind) { a.fx = 'go'; a.phase = 'active'; a.t = 0; sfx.whoosh(true); fkFlames(foot.x, foot.y, 10 + 14 * a.boost, 1.2, 380); }
        return true;
      }
      if (a.fx === 'go') {
        const b = a.boost, sp = K.speed * (1 + 0.35 * b), dur = K.dur * (1 + 0.7 * b);
        if (f.ground) {
          f.vx = f.face * sp; f.vy = 0;
          if (!f.onPlatform && !wideFloor()) { const e = f.face > 0 ? STAGE.x + STAGE.w - 14 : STAGE.x + 14; if ((f.x - e) * f.face > 0) { f.x = e; a.t = dur; } }   // (skids to a stop at the edge)
        } else { f.vx = f.face * sp * 0.8; f.vy = sp * 0.75; }
        a.ghostT = (a.ghostT || 0) - dt;
        if (a.ghostT <= 0) { a.ghostT = 0.025; ghosts.push({ fig: figureOf(f), life: 0.2, max: 0.2, color: '#ff7a1a' }); }
        for (let i = fkRate(200 + 200 * b, dt); i--;) fkEmit(foot.x + (Math.random() - 0.5) * 16, foot.y + (Math.random() - 0.5) * 16, -f.face * (60 + Math.random() * 120), -60 - Math.random() * 120, 7 + 5 * b, 0.22 + Math.random() * 0.12);
        fxHit(f, a, foot.x, foot.y, 30, { dmg: K.dmg * (1 + 0.7 * b), base: K.base + 150 * b, growth: K.growth, angle: f.ground ? 32 : 25 }, f.face, 'kick');
        if (a.hit.size) {                                                // CONNECTS: he rebounds off them in a blast of fire
          a.fx = 'end'; a.phase = 'end'; a.t = 0; f.vx = -f.face * 260; f.vy = f.ground ? 0 : -420;
          fkFlames(foot.x, foot.y, 24 + 24 * b, Math.PI, 520); ring(foot.x, foot.y); shake = Math.max(shake, 8 + 10 * b);
          if (b > 0.5) { impactFrame = Math.max(impactFrame, 0.05); impactAt = { x: foot.x, y: foot.y, ang: 0, all: false, focus: true }; }
          return true;
        }
        if (a.t >= dur) { a.fx = 'end'; a.phase = 'end'; a.t = 0; f.vx *= 0.25; }
        return true;
      }
      if (a.t >= K.endlag) f.action = null;
      return true;
    } },
};
FLAMEKING_MOVES.downGround = { ...FLAMEKING_MOVES.downRanged };   // DOWN J: the FALCON KICK (it was his down K) - ground and air
FLAMEKING_MOVES.dair = { ...FLAMEKING_MOVES.downRanged };
// DOWN K: FLAME BOMB - drops a fire bomb right where he is. On the floor it sits; in the air it FLOATS slowly down. After its
// fuse it BLOWS UP. Quick to drop - lay as many as you like (up to FK_BOMB.max out at once), ground or air
FLAMEKING_MOVES.downRanged = { name: 'Flame Bomb', startup: 0.05, active: 0.04, endlag: 0.1, landLag: 0.04, noClash: true, hitboxes: [],
  wind: pose({ bob: -12, lean: 0.25, legA: [0.8, 0.9], legB: [-0.6, 0.5], armA: [0.9, -1.4], armB: [0.4, -1.6] }),
  strike: pose({ bob: -16, lean: 0.35, legA: [0.9, 1.0], legB: [-0.7, 0.5], armA: [0.35, 0], armB: [0.6, -1.4] }),
  fire(f) { fkDropBomb(f); } };
const FK_BOMB = { fuse: 1.0, fall: 110, r: 13, blastR: 120, max: 6, hit: { dmg: 8.5, base: 330, growth: 4.2, angle: 70 },
                  self: { dmg: 3.5, base: 230, growth: 1.6, angle: 78 } };   // (blast 82 -> 120, dmg 6 -> 8.5, knockback 250/3.2 -> 330/4.2)   (self: caught in his OWN blast - a lighter hit, and a burn stack)   // (blast 82 -> 120, dmg 6 -> 8.5, knockback 250/3.2 -> 330/4.2)
function fkDropBomb(f) {
  const B = FK_BOMB, mine = projectiles.filter(q => q.kind === 'fkBomb' && q.owner === f);
  if (mine.length >= B.max) projectiles.splice(projectiles.indexOf(mine[0]), 1);          // (too many out: the oldest fizzles)
  const sc = (f.look && f.look.scale) || 1;
  projectiles.push({ kind: 'fkBomb', fkZone: true, owner: f, x: f.x + f.face * 14 * sc, y: f.ground ? f.y - B.r : f.y - 30 * sc, vx: 0, vy: 0, r: B.r,
    life: B.fuse, max: B.fuse, landed: f.ground, mult: powerOf(f), hit: new Set(), trail: [], color: '#ff6a1a' });
  fkFlames(f.x + f.face * 14, f.y - 20, 5, 1, 200); sfx.whoosh(false);
}
function updateFkBomb(s, dt) {                                       // true = gone
  const o = s.owner, B = FK_BOMB;
  if (!o || !fighters.includes(o) || o.out) return true;
  if (!s.landed) {                                                   // FLOATING slowly down
    const y1 = s.y + B.fall * dt;
    if (s.x > STAGE.x && s.x < STAGE.x + STAGE.w && s.y + s.r <= STAGE.y && y1 + s.r >= STAGE.y) { s.y = STAGE.y - s.r; s.landed = true; }
    else { let hitPl = false;
      for (const pl of PLATFORMS) if (s.x > pl.x && s.x < pl.x + pl.w && s.y + s.r <= pl.y && y1 + s.r >= pl.y) { s.y = pl.y - s.r; s.landed = true; hitPl = true; break; }
      if (!hitPl) s.y = y1; }
    if (s.y > BLAST.bottom) return true;
  }
  s.life -= dt;
  const k = 1 - s.life / s.max;
  for (let n = fkRate(20 + 70 * k, dt); n--;) fkEmit(s.x + (Math.random() - 0.5) * 6, s.y - s.r, (Math.random() - 0.5) * 40, -90 - Math.random() * 80, 3 + Math.random() * 3, 0.12 + Math.random() * 0.08);   // (the fuse)
  if (s.life > 0) return false;
  // BOOM
  fkFlames(s.x, s.y, 44, Math.PI, 680); ring(s.x, s.y); burst(s.x, s.y, ['#ffffff', '#ffd23f', '#ff7a1a'], 22, 0, Math.PI, 680, { grav: 0 });   // (bigger, to match the wider blast)
  for (let q = 0; q < 2; q++) auraWaves.push({ x: s.x, y: s.y, t: -q * 0.04, dur: 0.3, max: B.blastR * (1.1 + q * 0.4), color: q ? '#ffd23f' : '#ff6a1a' });
  shake = Math.max(shake, 7); sfx.blast ? sfx.blast() : sfx.huge();
  for (const t of fighters) {
    if ((t !== o && allies(o, t)) || t.respawnTimer > 0 || t.halo > 0 || t.dead || t.poofT > 0 || t.out) continue;   // (HE can get caught in it too)
    if (!circleHitsFighter(s.x, s.y, B.blastR, t)) continue;
    if (isIntangible(t)) { t.dodgedFlash = 0.35; continue; }
    applyHit(t, t === o ? B.self : B.hit, Math.sign(t.x - s.x) || (t === o ? -o.face : o.face), t === o ? 1 : s.mult, s.x, s.y, { shot: s });
  }
  return true;
}
function drawFkBomb(s) {
  const k = 1 - s.life / s.max, pulse = 0.5 + 0.5 * Math.sin(time * (10 + 40 * k));
  ctx.save();
  const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 2.6);
  g.addColorStop(0, 'rgba(255,200,80,' + (0.35 + 0.45 * pulse * (0.4 + k)) + ')'); g.addColorStop(1, 'rgba(255,80,20,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2a1208'; ctx.strokeStyle = '#ff7a1a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = pulse > 0.5 ? '#ffffff' : '#ffd23f'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r * (0.35 + 0.25 * k), 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
// THE FLAME WAVE (side J / up J): a giant crescent of fire round half of him that ROLLS OUTWARD - everything it sweeps through
// is hit once. side = the front half (over his head, out in front, down to his feet); up = the top half (side to side, over him)
const FK_ARC = { r0: 36, r1: 175, grow: 0.24, fade: 0.16, band: 34, air: 0.5, airW: 0.65,   // (air: how big the AIR versions are - 50%, it was 70%: they were huge; airW: and how WIDE they are for their height - they reached too far out to the sides)
                 side: { th0: -Math.PI / 2 - 0.15, th1: Math.PI / 2 + 0.05, hit: { dmg: 12, base: 380, growth: 5, angle: 40 } },
                 up:   { th0: -Math.PI - 0.08, th1: 0.08, hit: { dmg: 11, base: 370, growth: 5, angle: 86 } } };
function fkArcSpawn(f, kind, air = false) {
  const sc = ((f.look && f.look.scale) || 1) * (air ? FK_ARC.air : 1);
  projectiles.push({ kind: 'fkArc', fkZone: true, arc: kind, owner: f, face: f.face, x: f.x, y: f.y - 50 * ((f.look && f.look.scale) || 1), vx: 0, vy: 0, r: FK_ARC.r0 * sc, sc, w: air ? FK_ARC.airW : 1, bs: (f.look && f.look.scale) || 1, t: 0,
    life: FK_ARC.grow + FK_ARC.fade, max: FK_ARC.grow + FK_ARC.fade, hit: new Set(), trail: [] });
  const k = air ? FK_ARC.air : 1;                                   // (the loose fire's scaled down with it, so it doesn't fly out past what hits)
  fkFlames(f.x + (kind === 'up' ? 0 : f.face * 40 * k), f.y - 50 - (kind === 'up' ? 40 * k : 0), air ? 10 : 18, 1.4, 460 * k);
  shake = Math.max(shake, 7); sfx.whoosh(true); sfx.blast ? sfx.blast() : sfx.huge();
}
const fkArcAng = (s, th) => ({ x: s.x + Math.cos(th) * s.face * s.r * s.w, y: s.y + Math.sin(th) * s.r });   // (th = 0: straight out in front; s.w: narrower in the air)
function updateFkArc(s, dt) {
  const o = s.owner, A = FK_ARC, D = A[s.arc];
  if (!o || !fighters.includes(o)) return true;
  s.t += dt; s.life -= dt;
  if (o.respawnTimer <= 0) { s.x = o.x; s.y = o.y - 50 * s.bs; }   // (it rolls out from him, wherever he is)
  const g = Math.min(1, s.t / A.grow); s.r = (A.r0 + (A.r1 - A.r0) * (1 - (1 - g) * (1 - g))) * s.sc;
  const n = 14;
  for (let q = 0; q <= n; q++) {                                    // the fire rolling outward
    if (Math.random() > dt * 60 * (g < 1 ? 1 : 0.35)) continue;
    const th = D.th0 + (D.th1 - D.th0) * (q / n), P = fkArcAng(s, th), ox = Math.cos(th) * s.face, oy = Math.sin(th);
    const k = s.sc / s.bs;
    fkEmit(P.x, P.y, ox * (220 + Math.random() * 200) * k, (oy * (220 + Math.random() * 200) - 60) * k, (8 + Math.random() * 8) * k, 0.16 + Math.random() * 0.1);
  }
  if (g < 1) {                                                      // the hit: the whole band, as it sweeps out
    for (const t of fighters) {
      if (t === o || allies(o, t) || s.hit.has(t) || t.respawnTimer > 0 || t.halo > 0 || t.dead || t.poofT > 0 || t.out) continue;
      let got = null;
      for (let q = 0; q <= 10 && !got; q++) { const th = D.th0 + (D.th1 - D.th0) * (q / 10), P = fkArcAng(s, th); if (circleHitsFighter(P.x, P.y, A.band * s.sc, t)) got = P; }
      if (!got) continue;
      s.hit.add(t);
      if (isIntangible(t)) { t.dodgedFlash = 0.35; continue; }
      applyHit(t, D.hit, s.arc === 'up' ? (Math.sign(t.x - o.x) || s.face) : s.face, powerOf(o), got.x, got.y, { fighter: o });
      fkFlames(t.x, t.y - 55, 10, Math.PI, 360);
    }
    for (let q = 0; q <= 6; q++) { const th = D.th0 + (D.th1 - D.th0) * (q / 6), P = fkArcAng(s, th); ubSweep(o, P.x, P.y, A.band * s.sc, D.hit.dmg * powerOf(o), s.face, s, 'arc'); }
  }
  return s.life <= 0;
}
function drawFkArc(s) {
  const A = FK_ARC, D = A[s.arc], fade = s.t < A.grow ? 1 : Math.max(0, s.life / A.fade), bw = s.sc;
  if (fade <= 0) return;
  const th0 = D.th0, th1 = D.th1, fr = Math.floor(time * 30), N = 30;
  const edge = (r, jag, seed) => { const pts = []; for (let q = 0; q <= N; q++) { const th = th0 + (th1 - th0) * q / N, rr = r + (jag ? jag * hash(q * 1.7 + fr + seed) : 0); pts.push({ x: s.x + Math.cos(th) * s.face * Math.max(0, s.r * s.w + rr - s.r), y: s.y + Math.sin(th) * rr }); } return pts; };
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const [w, col, al, jag] of [[A.band * 1.5 * bw, '#c81e0a', 0.55, 26], [A.band * 1.05 * bw, '#ff6a1a', 0.75, 18], [A.band * 0.6 * bw, '#ffd23f', 0.85, 10], [A.band * 0.22 * bw, '#fff6d0', 0.95, 4]]) {
    const out = edge(s.r + w * 0.45, jag * s.sc, w), inn = edge(Math.max(4, s.r - w * 0.55), 0, 0).reverse();
    ctx.globalAlpha = al * fade; ctx.fillStyle = col; ctx.beginPath();
    out.concat(inn).forEach((P, q) => q ? ctx.lineTo(P.x, P.y) : ctx.moveTo(P.x, P.y)); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function fkFireBall(f, a) {
  const c = clamp(a.c || 0, 0, 1);
  spawnShot(f, { x: 38, y: -62, vx: 820 + 380 * c, vy: 0, r: 9 + 20 * c, dmg: 3 + 15 * c, base: 240 + 360 * c, growth: 2.5 + 6.5 * c, angle: 38, life: 1.4 }, 1);
  const s = projectiles[projectiles.length - 1]; s.color = '#ff6a1a'; s.fkBall = true; s.fkNeutral = true; s.trailLen = 10;   // (fkNeutral: his FIREBALL - it beam clashes)
  fkFlames(f.x + f.face * 40, f.y - 62, Math.round(8 + 20 * c), 0.9, 300 + 300 * c);
  if (c > 0.8) { shake = Math.max(shake, 8); ring(f.x + f.face * 40, f.y - 62); sfx.blast ? sfx.blast() : sfx.whoosh(true); } else sfx.whoosh(true);
  a.fx = 'end'; a.phase = 'end'; a.t = 0;
}
// THE HEADBUTT'S BURY: stuck in the floor up to their waist (longer the more damage they have) - any hit pops them out
function fkBury(t, floorY, quiet = false) {                          // (quiet: the slam that did it has already had its moment - see Colby's comeback)
  if (t.fkBurn) { if (t.action && t.action.type === 'hitstun') return; fkFree(t); }   // (still stuck in his fire: can't be driven into the ground too)
  const B = FK.bury;
  t.buryT = clamp(B.min + t.damage * B.per, B.min, B.max);
  t.buryFloor = floorY; t.buryDmg = t.damage; t.vx = 0; t.vy = 0;
  t.action = { type: 'hitstun', t: 0, dur: t.buryT + 0.2, locked: true }; t.buryAct = t.action;
  if (quiet) return;
  dust(t.x, floorY, 14, 1.8); burst(t.x, floorY - 4, ['#806b5a', '#5a4a3a', '#b4a08a'], 18, Math.PI / 2, 1.2, 420, { grav: 900 });
  cracks.push({ x: t.x, y: floorY, life: 2, max: 2, seed: (t.x * 1.7) % 1000, size: 0.7 });
  shake = Math.max(shake, 10); hitstop = Math.max(hitstop, 0.1); sfx.slam();
  painTexts.push({ x: t.x, y: t.y - 120, t: 0.7, max: 0.7, text: 'BURIED!', big: true });
}
const inFloor = f => f.buryT > 0 || !!(f.action && f.action.type === 'leeVictim' && f.action.buryY !== undefined);   // (stuck in the ground: the floor's meant to be round their waist)
function fkBuryStep(f, dt) {
  if (!(f.buryT > 0)) return false;
  if (f.action !== f.buryAct || f.damage > f.buryDmg + 0.01) { f.buryT = 0; f.buryAct = null; f.y = Math.min(f.y, f.buryFloor - 1); return false; }   // (hit again: popped out)
  f.buryT -= dt; f.vx = 0; f.vy = 0; f.y = f.buryFloor + FK.bury.sink; f.ground = true;
  if (Math.random() < dt * 5) dust(f.x, f.buryFloor, 1, 0.6);
  if (f.buryT <= 0) {                                                // (climbs out)
    f.y = f.buryFloor - 2; f.vy = -520; f.ground = false; f.action = null; f.buryAct = null;
    dust(f.x, f.buryFloor, 10, 1.4); burst(f.x, f.buryFloor - 4, ['#806b5a', '#5a4a3a'], 10, Math.PI / 2, 1, 320, { grav: 900 });
  }
  return true;
}
// FIRE BOLT (side K): a short-range bolt (his fireball goes 1150 to 1700). Where it connects - or where its range runs out -
// it EXPLODES into an aura of fire that burns there for FK_BOLT.life seconds. Anyone it hits, and anyone who touches the
// aura, is STUCK in it, in hitstun, till it burns out - or till something hits them HARD enough to knock them out of it (a
// launch of FK_BOLT.breakAt or more: light hits just hurt them, and the more damage they have, the easier they're knocked
// out). Ultimates, KO hits and anything that takes hold of them always do. A shield keeps you out of it.
// Touch it at ANY point while it's burning and you're caught, for at least FK_BOLT.hold seconds - armor or not (only a shield, a
// dodge, or a move that can't be stopped gets you through). After that the fire can't hold them again for a moment (safe), and he
// only gets one out at a time - so it can't go on forever.
const FK_BOLT = { speed: 1050, range: 560, r: 13, up: -62, dmg: 10, life: 1.0, R: 105, every: 0.25, tick: 3, touch: 4,   // (life 4 -> 2.2 -> 1.3 -> 1.0, dmg 5 -> 8 -> 10, tick 0.8 -> 1.5 -> 3, touch 2 -> 4: shorter, but it hurts more)
                  hold: 0.8,                                       // (whoever touches it LATE is still held this long: the fire flares back up for them)
                  again: 0.1, blocked: 0.5, safe: 0.9, pop: 420,
                  breakAt: 500 };                                  // (how hard a hit has to launch them to knock them out of it)
const fkBoltOut = f => projectiles.some(q => q.owner === f && (q.fkBolt || (q.kind === 'fkBurn' && !q.fromThrow)));   // (a throw's aura doesn't count)
function fkBoltBlast(s) {
  const B = FK_BOLT, o = s.owner;
  if (!o || !fighters.includes(o)) return;
  const A = { kind: 'fkBurn', fkZone: true, owner: o, x: s.x, y: Math.min(s.y, STAGE.y - 8 > s.y || s.x < STAGE.x || s.x > STAGE.x + STAGE.w ? s.y : STAGE.y - 8), r: B.R, vx: 0, vy: 0, life: B.life, max: B.life,
              tickT: B.every, mult: s.mult, hit: new Set(), trail: [], color: '#ff6a1a' };
  projectiles.push(A);
  for (const t of s.hit) {
    if (t.shielding) t.fkNext = time + B.blocked;                  // (BLOCKED it: long enough to get clear of the fire before they drop their shield)
    else fkCatch(A, t);
  }
  fkFlames(A.x, A.y, 40, Math.PI, 620); ring(A.x, A.y); dust(A.x, A.y + 50, 6, 1.4);
  shake = Math.max(shake, 10); hitstop = Math.max(hitstop, 0.05); sfx.blast();
}
function fkCatch(A, t) {
  const a = t.action;
  if (t.fkBurn || (A.fromThrow && A.hit.has(t)) || !a || a.type !== 'hitstun' || !fkHoldable(a) || time < (t.fkSafe ?? -9)) return;
  if (!A.fromThrow && !A.hit.has(t) && A.life < FK_BOLT.hold) { const d = FK_BOLT.hold - A.life; A.life += d; A.max += d; }   // (caught late: it flares back up - once per person)
  t.fkTill = A.fromThrow ? Infinity : time + A.life;              // (someone else getting caught after them doesn't keep them in there longer)
  A.hit.add(t); t.fkBurn = A; t.buryT = 0;
  t.fkHX = lerp(t.x, A.x, 0.4); t.fkHY = t.ground ? t.y : lerp(t.y, A.y + 50, 0.4); t.fkAir = !t.ground;
  painTexts.push({ x: t.x, y: t.y - 130, t: 0.6, max: 0.6, text: 'ENGULFED!', big: true });
  fkHold(t);
}
const fkHoldable = a => !(a.crit || a.impaled || a.opBy || a.downed || (a.flat && a.t < a.flat));   // (a KO hit, or a move that's got its own hold on them)
function fkHold(t) {
  const A = t.fkBurn, a = t.action;
  a.dur = Math.max(a.t + Math.min(A.life, t.fkTill - time) + 0.05, a.dur); a.locked = true; a.offDur = 0; t.shielding = false;
  t.vx = clamp((t.fkHX - t.x) * 12, -900, 900);                    // (drawn back to where they're held, after any hit that isn't hard enough)
  t.vy = t.ground ? 0 : clamp((t.fkHY - t.y) * 12, -900, 900);
}
function fkFree(t) {                                               // (out of the fire, one way or another)
  t.fkBurn = null; t.fkSafe = time + FK_BOLT.safe;
}
// every step, for whoever's caught in it (before anything else moves them)
function fkBurnStep(t) {
  const A = t.fkBurn, a = t.action;
  if (!A) return;
  if (!a || a.type !== 'hitstun' || !fkHoldable(a)) { fkFree(t); return; }   // (KO'd, grabbed, taken into a scene... a hard hit has already freed them - see knock)
  t.buryT = 0;
  if (A.life <= 0 || time >= t.fkTill || !projectiles.includes(A)) {                   // IT'S BURNED OUT: they drop out of it
    fkFree(t);
    t.action = { type: 'hitstun', t: 0, dur: 0.15 }; t.vx = (Math.sign(t.x - A.x) || -t.face) * 120; t.vy = -FK_BOLT.pop; t.ground = false; t.onPlatform = null; t.y -= 2;
    return;
  }
  fkHold(t);
}
function updateFkBurn(s, dt) {
  const B = FK_BOLT, o = s.owner;
  s.life -= dt;
  if (!o || !fighters.includes(o) || s.life <= 0) { s.life = 0; return true; }
  s.tickT -= dt;
  const k = Math.min(1, s.life / 0.5);
  for (let i = fkRate(150 * k, dt); i--;) { const g = Math.random() * Math.PI * 2, d = (s.R || B.R) * 0.8 * Math.sqrt(Math.random());
    fkEmit(s.x + Math.cos(g) * d, Math.min(s.y + Math.sin(g) * d, s.y + 60), (Math.random() - 0.5) * 60, -160 - Math.random() * 220, 6 + Math.random() * 7, 0.2 + Math.random() * 0.16); }
  const tick = s.tickT <= 0; if (tick) s.tickT += B.every;
  if (tick) for (const U of ultBalls.slice()) if (Math.hypot(U.x - s.x, U.y - s.y) < (s.R || B.R) + UB.r) ubHit(U, o, (s.tick || B.tick) * s.mult, Math.sign(U.x - s.x) || 1);
  if (tick && o.respawnTimer <= 0 && time >= (o.fkSelfAt ?? -9) && circleHitsFighter(s.x, s.y, (s.R || B.R) * 0.86, o)) { o.fkSelfAt = time + FK_STACK.selfGap; o.fkStkGap = 0; addFkStack(o); }   // (HIM, standing in his own fire: it stacks on him)
  for (const t of fighters) {
    if (t === o || allies(o, t) || t.respawnTimer > 0 || t.halo > 0 || t.dead || t.poofT > 0 || t.out) continue;
    if (t.fkBurn) {                                                // CAUGHT: it burns them, a bit at a time
      if (t.fkBurn !== s || !tick || isIntangible(t)) continue;
      const d = (s.tick || B.tick) * s.mult * fkRage(o) * (CHAR_DMG.FLAMEKING || 1);                     // (his BURNING RAGE burns hotter too)
      t.damage += d; t.hitFlash = 0.06; t.lastHitBy = o; t.lastHitAt = time;
      if (!t.transformed) t.ult = Math.min(ULT_MAX, (t.ult || 0) + d * ULT_GAIN);
      if (t.minion && t.owner && !t.owner.out && t.owner.respawnTimer <= 0) t.owner.damage += d * cloneLink(t.owner, t);
      fkFlames(t.x, t.y - 40, 4, 0.8, 240);
      continue;
    }
    if ((s.fromThrow && s.hit.has(t)) || time < (t.fkSafe ?? -9) || time < (t.fkNext ?? -9) || isIntangible(t) || cloneShielded(o, t)) continue;
    if (t.action && ['grabbed', 'thrown', 'whipped', 'timeStop', 'ultVictim'].includes(t.action.type)) continue;   // (someone else has got them)
    if (!circleHitsFighter(s.x, s.y, s.fromThrow ? s.R * 0.86 : B.R, t)) continue;   // (the bolt's: right out to the edge of the flames)
    t.fkNext = time + B.again;                                     // TOUCHED IT (blocked, armored or dodged: it tries again in a moment)
    const hadShield = t.shielding;
    if (applyHit(t, { dmg: B.touch, base: 20, growth: 0, angle: 0, noStop: true, burnThrough: !s.fromThrow }, Math.sign(t.x - s.x) || o.face, s.mult, t.x, t.y - 50, { by: o }) && !hadShield) fkCatch(s, t);
  }
  return false;
}
function drawFkBurn(s) {
  const B = FK_BOLT, age = s.max - s.life, k = Math.min(1, age / 0.12) * Math.min(1, s.life / (s.fromThrow ? 0.35 : 0.15)), now = time;   // (the bolt's goes out quickly: if you can see it, it can catch you)
  if (!(k > 0.02)) return;
  const R = (s.R || B.R) * (0.4 + 0.6 * k) * (1 + 0.35 * Math.max(0, 1 - age / 0.22)), n = sketch ? 16 : 40;
  ctx.save();
  if (!sketch) {
    const g = ctx.createRadialGradient(s.x, s.y, R * 0.1, s.x, s.y, R * 1.2);
    g.addColorStop(0, 'rgba(255,170,60,0.4)'); g.addColorStop(0.65, 'rgba(255,90,20,0.26)'); g.addColorStop(1, 'rgba(200,30,0,0)');
    ctx.globalAlpha = k; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s.x, s.y, R * 1.2, 0, Math.PI * 2); ctx.fill();
  }
  // the AURA: ragged tongues of flame tearing up round the OUTSIDE of it (thin in the middle: you can see who's caught in there)
  if (!sketch) fsBlobs(ctx, s.x, s.y + R * 0.1, R * 0.82, 0.25, now, 0.9, 34, 0.3 * k);
  for (let q = 0; q < n; q++) {
    const life = (hash(q * 5.9) + now * (1.1 + 0.9 * hash(q * 2.3))) % 1, side = q % 2 ? 1 : -1, u = side * (1 - Math.pow(hash(q * 7.3), 1.6) * 0.95), rim = Math.sqrt(Math.max(0, 1 - u * u));
    const x = s.x + u * R * 0.88, y = s.y + R * (0.1 + 0.5 * rim) - life * R * (0.5 + 0.7 * hash(q * 1.3)), b = Math.sin(life * Math.PI);
    if (!sketch) ctx.globalAlpha = k * b * (0.3 + 0.3 * Math.abs(u));
    fsTongue(ctx, x - u * life * R * 0.35, y, -Math.PI / 2 - u * 0.35 + 0.25 * Math.sin(now * 5 + q), R * (0.35 + 0.6 * hash(q * 3.7)) * (0.4 + 0.6 * b) * k, R * (0.09 + 0.1 * hash(q * 8.1)), 0.2 + 0.5 * hash(q * 4.1), q * 2.3, now, sketch ? (q % 2 ? '#c2410c' : '#e8862a') : null);
  }
  ctx.restore();
}
// the pillar of fire the old trap shot leaves - holds anyone inside it, burning, then throws them up out of it
function fkPillar(s) {
  const tgt = [...s.hit][0];
  const y = s.fkFloor ? STAGE.y : tgt ? tgt.y : s.y + 40;
  projectiles.push({ kind: 'fkPillar', fkZone: true, owner: s.owner, x: tgt ? tgt.x : s.x, y, r: FK.pillar.w / 2, vx: 0, vy: 0, life: FK.pillar.life, max: FK.pillar.life,
                     tickT: 0, mult: s.mult, hit: new Set(), trail: [], color: '#ff6a1a' });
  fkFlames(tgt ? tgt.x : s.x, y - 10, 20, 1.2, 420); sfx.blast ? sfx.blast() : sfx.hit(0.6);
}
function fkPatch(s) {
  const tgt = [...s.hit][0];
  const y = s.fkFloor ? (s.landY ?? STAGE.y) : tgt && tgt.ground ? tgt.y : null;
  if (y === null) return;
  const P = FK.patch, mine = projectiles.filter(q => q.kind === 'fkPatch' && q.owner === s.owner);
  if (mine.length >= P.max) projectiles.splice(projectiles.indexOf(mine[0]), 1);   // (oldest one goes out)
  projectiles.push({ kind: 'fkPatch', fkZone: true, owner: s.owner, x: tgt && !s.fkFloor ? tgt.x : s.x, y, r: P.w / 2, vx: 0, vy: 0, life: P.life, max: P.life,
                     tickT: 0, mult: 1, hit: new Set(), trail: [], color: '#ff6a1a' });
  fkFlames(s.x, y - 6, 12, 1.2, 320); dust(s.x, y, 4, 1);
}
// a PATCH OF FIRE on the floor: burns anyone standing in it a little at a time - nobody's safe in it, Flame King included
function updateFkPatch(s, dt) {
  const P = FK.patch;
  s.life -= dt; s.tickT -= dt;
  const k = Math.min(1, s.life / 0.6);
  for (let i = fkRate(80 * k, dt); i--;) fkEmit(s.x + (Math.random() - 0.5) * P.w * 0.8, s.y - 2, (Math.random() - 0.5) * 30, -120 - Math.random() * 140, 6 + Math.random() * 4, 0.16 + Math.random() * 0.1);
  if (s.tickT <= 0) {
    s.tickT = P.every;
    for (const t of fighters) {
      if (t.respawnTimer > 0 || t.halo > 0 || t.dead || t.poofT > 0 || t.out || isIntangible(t) || t.shielding) continue;
      if (Math.abs(t.x - s.x) > P.w / 2 + 6 || t.y < s.y - 30 || t.y > s.y + 8) continue;
      t.damage += P.dmg; t.hitFlash = 0.06;
      if (s.owner && t !== s.owner && fighters.includes(s.owner)) { t.lastHitBy = s.owner; t.lastHitAt = time; }
      if (t.minion && t.owner && t.owner.respawnTimer <= 0) t.owner.damage += P.dmg * cloneLink(t.owner, t);
      fkFlames(t.x, t.y - 20, 3, 0.8, 200);
    }
  }
  return s.life <= 0;
}
function drawFkPatch(s) {
  const k = Math.min(1, s.life / 0.6) * Math.min(1, (s.max - s.life) / 0.15 + 0.3), g = ctx.createRadialGradient(s.x, s.y, 2, s.x, s.y, 56);
  g.addColorStop(0, 'rgba(255,190,70,' + (0.6 * k) + ')'); g.addColorStop(1, 'rgba(255,70,20,0)');
  ctx.save(); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(s.x, s.y, 56, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}
function updateFkPillar(s, dt) {
  const P = FK.pillar, o = s.owner;
  if (!o || !fighters.includes(o)) return true;
  s.life -= dt; s.tickT -= dt;
  { const k = Math.min(1, (s.max - s.life) / 0.1) * Math.min(1, s.life / 0.2 + 0.3);   // THE PILLAR: a roaring column of fire
    for (let i = fkRate(320 * k, dt); i--;) fkEmit(s.x + (Math.random() - 0.5) * P.w * 0.7, s.y - Math.random() * 16, (Math.random() - 0.5) * 40, -360 - Math.random() * 360, 10 + Math.random() * 8, 0.24 + Math.random() * 0.12); }
  const last = s.life <= 0;
  if (s.tickT <= 0 || last) {
    s.tickT = P.every;
    for (const B of ultBalls.slice()) if (Math.abs(B.x - s.x) < P.w / 2 + UB.r && B.y > s.y - P.h - UB.r && B.y < s.y + 10 + UB.r) ubHit(B, o, P.tick.dmg * s.mult, Math.sign(B.x - s.x) || 1);
    for (const t of fighters) {
      if (t === o || allies(o, t) || t.respawnTimer > 0 || t.halo > 0 || t.dead || t.poofT > 0 || isIntangible(t)) continue;
      if (Math.abs(t.x - s.x) > P.w / 2 + t.w * 0.3 || t.y < s.y - P.h || t.y - hurtH(t) > s.y + 10) continue;
      const ok = applyHit(t, last ? P.final : P.tick, Math.sign(t.x - s.x) || o.face, s.mult, t.x, t.y - 50, { by: o });
      if (!last && ok && t.action && t.action.type === 'hitstun') {
        t.action.dur = Math.max(t.action.dur, t.action.t + P.every + 0.08); t.action.locked = true;
        t.vx = (s.x - t.x) * 8; t.vy = t.ground ? 0 : -40;
      }
    }
  }
  return last;
}
function drawFkPillar(s) {                                        // (the fire is particles - this is the glow on the floor at its base)
  const k = Math.min(1, s.life / 0.2 + 0.3), g = ctx.createRadialGradient(s.x, s.y, 2, s.x, s.y, 60);
  g.addColorStop(0, 'rgba(255,200,80,' + (0.7 * k) + ')'); g.addColorStop(1, 'rgba(255,80,20,0)');
  ctx.save(); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(s.x, s.y, 60, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}
// his reflector aura, the fireball growing in his hand, and a stored one glowing there
function drawFkAuras() {
  for (const f of fighters) {
    if (f.respawnTimer > 0 || f.hbPinned) continue;
    const a = f.action, m = a && a.type === 'attack' && a.move;
    if (m && m.fkReflect && a.fx === 'on') {
      const cy = fkMid(f), R = FK.refl.r;
      ctx.save();
      ctx.globalAlpha = 0.22 + 0.08 * Math.sin(time * 30); ctx.fillStyle = '#ff7a1a';
      ctx.beginPath(); ctx.arc(f.x, cy, R, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.9; ctx.strokeStyle = '#ffb02e'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(f.x, cy, R + Math.sin(time * 40) * 2, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    if (m && m.fkSpin && a.phase !== 'end') {                       // (the two fireballs' white-hot hearts)
      const J = fkJoints(f);
      if (J) for (const h of [J.hA, J.hB]) { const r = 13 + Math.sin(time * 40) * 1.5, g = ctx.createRadialGradient(h.x, h.y, 0, h.x, h.y, r * 2.2);
        g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, '#fff2b0'); g.addColorStop(0.55, 'rgba(255,170,40,0.95)'); g.addColorStop(1, 'rgba(255,70,10,0)');
        ctx.save(); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(h.x, h.y, r * 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(120,20,0,0.85)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(h.x, h.y, r * 1.05, 0, Math.PI * 2); ctx.stroke();   // (a dark rim, so it reads against the fire)
        ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(h.x, h.y, r * 0.95, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(h.x, h.y, r * 0.55, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
    }
    const charging = m && m.fkBall && a.fx === 'charge';
    const c = charging ? a.c : (f.fkStore || 0);
    if (c > 0 && f.look && f.look.flameKing) {                     // (the fireball's white-hot heart - the fire round it is particles)
      const x = f.x + f.face * 38, y = f.y - 62, r = 4 + 10 * c + Math.sin(time * 30) * 1.2;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r * 1.8);
      g.addColorStop(0, '#fffbe6'); g.addColorStop(0.45, 'rgba(255,200,70,0.9)'); g.addColorStop(1, 'rgba(255,90,20,0)');
      ctx.save(); ctx.globalAlpha = charging ? 1 : 0.8; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 1.8, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
  }
}
// FLAME KING'S FIRE: real particle fire - soft glowing blobs that rise, cool from white-hot through yellow and orange to deep
// red, and fade. They're left behind in the world, so the fire STREAMS off him when he moves. (Drawn over the fighters:
// a normal pass for the body of the flame, then an additive pass for the hot cores.)
const fkFire = [];
const FK_FIRE_COLS = ['#fff7d6', '#ffd23f', '#ff8a1a', '#e8360e', '#8a1a0a'];
let fkSprites = null;
function fkSpriteSet(cols = FK_FIRE_COLS) {
  return cols.map(col => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    const n = parseInt(col.slice(1), 16), rgb = (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255);
    gr.addColorStop(0, 'rgba(' + rgb + ',1)'); gr.addColorStop(0.35, 'rgba(' + rgb + ',0.75)'); gr.addColorStop(0.7, 'rgba(' + rgb + ',0.25)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return c;
  });
}
// FLAME KICK's fire: a jet off his foot the way the kick goes (side 0 = straight up, 1 = out in front)
function fkKickJet(f, side) {
  const sc = (f.look && f.look.scale) || 1, x = f.x + f.face * (side ? 60 : 6) * sc, y = f.y - (side ? 44 : 92) * sc;
  for (let i = 0; i < 22; i++) {
    const sp = 380 + Math.random() * 420, sw = (Math.random() - 0.5) * 120;
    fkEmit(x, y, side ? f.face * sp : sw, side ? sw - 40 : -sp, 5 + Math.random() * 5, 0.14 + Math.random() * 0.12);
  }
  sfx.whoosh(true);
}
function fkEmit(x, y, vx, vy, r, life) {
  if (fkFire.length > 1400) return;
  fkFire.push({ x, y, vx, vy, r, life, max: life, seed: realRandom() * 9 });   // (just how it flickers: never the shared numbers - how much fire there is can differ between computers)
}
const fkRate = (k, dt) => { const c = k * dt; if (!(c > 0)) return 0; return Math.floor(c) + (Math.random() < c % 1 ? 1 : 0); };   // (never negative - a loop counting down from -1 never ends)
function updateFkFire(dt) {
  for (let i = fkFire.length - 1; i >= 0; i--) {
    const q = fkFire[i]; q.life -= dt;
    if (q.life <= 0) { fkFire[i] = fkFire[fkFire.length - 1]; fkFire.pop(); continue; }
    q.vx = q.vx * Math.exp(-dt * 3) + Math.sin(time * 9 + q.seed) * 90 * dt;   // (a little lick side to side)
    q.vy -= 380 * dt;                                                         // (fire rises)
    q.x += q.vx * dt; q.y += q.vy * dt;
  }
}
function drawFkFire() {
  if (!fkFire.length && !fighters.some(f => f.look && f.look.flameKing)) return;
  if (!fkSprites) fkSprites = fkSpriteSet();
  ctx.save();
  for (const f of fighters) {                                                // a warm glow on the floor under him
    if (!f.look || !f.look.flameKing || f.respawnTimer > 0 || f.hbPinned || !f.ground) continue;
    const g = ctx.createRadialGradient(f.x, f.y, 2, f.x, f.y, 70);
    g.addColorStop(0, 'rgba(255,140,30,0.28)'); g.addColorStop(1, 'rgba(255,90,20,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(f.x, f.y, 70, 16, 0, 0, Math.PI * 2); ctx.fill();
  }
  // each blob is stretched into a TONGUE along the way it's moving, and they overlap: the body of the flame first (deep red >
  // orange), then the hot young ones added on top (yellow > white) so the thick of it burns bright
  const blob = (q, sp, r, a) => {
    const v = Math.hypot(q.vx, q.vy), st = 1 + Math.min(1.6, v / 260);
    ctx.globalAlpha = a; ctx.translate(q.x, q.y); ctx.rotate(Math.atan2(q.vy, q.vx) + Math.PI / 2);
    ctx.drawImage(sp, -r, -r * st, r * 2, r * 2 * st); ctx.setTransform(T);
  };
  const T = ctx.getTransform();
  for (const q of fkFire) {
    const k = q.life / q.max, ci = k > 0.7 ? 2 : k > 0.35 ? 3 : 4;
    blob(q, fkSprites[ci], q.r * (0.8 + 0.5 * (1 - k)), Math.min(1, k * 2.5) * 0.55);
  }
  ctx.globalCompositeOperation = 'lighter';
  for (const q of fkFire) {
    const k = q.life / q.max; if (k < 0.35) continue;
    blob(q, fkSprites[k > 0.86 ? 0 : 1], q.r * (0.35 + 0.4 * k), (k - 0.35) * 0.5);
  }
  ctx.restore();
}
// where his head / shoulders / hands / feet are right now (world space)
function fkJoints(p) {
  const pz = p.disp; if (!pz) return null;
  let f = p.face; if (pz.mirror) f = -f;
  const sc = (p.look && p.look.scale) || 1, hipY = -(LEG_UP + LEG_LOW - 1) - pz.bob * LEG_SCALE;
  const hip = { x: 0, y: hipY };
  const sh = { x: Math.sin(pz.lean) * TORSO * f, y: hipY - Math.cos(pz.lean) * TORSO };
  const hd = { x: sh.x + Math.sin(pz.lean) * NECK * f, y: sh.y - NECK };
  const seg = (r, [th, bend], l1, l2) => { const m = { x: r.x + Math.sin(th) * l1 * f, y: r.y + Math.cos(th) * l1 }, a2 = th - bend;
    return [m, { x: m.x + Math.sin(a2) * l2 * f, y: m.y + Math.cos(a2) * l2 }]; };
  const [eA, hA] = seg(sh, pz.armA, 16, 15), [eB, hB] = seg(sh, pz.armB, 16, 15);
  const [kA, fA] = seg(hip, pz.legA, LEG_UP, LEG_LOW), [kB, fB] = seg(hip, pz.legB, LEG_UP, LEG_LOW);
  const L = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  const pts = { head: hd, sh, hA, hB, fA, fB, wA: L(eA, hA, 0.72), wB: L(eB, hB, 0.72), aA: L(kA, fA, 0.82), aB: L(kB, fB, 0.82) };
  const c = Math.cos(pz.spin || 0), s2 = Math.sin(pz.spin || 0);
  for (const k in pts) {
    let { x, y } = pts[k];
    if (pz.spin) { const dy = y - hipY; [x, y] = [x * c - dy * s2, hipY + x * s2 + dy * c]; }
    pts[k] = { x: p.x + x * sc, y: p.y + y * sc };
  }
  return { ...pts, f, sc };
}
// ENDEAVOR'S DRIP (from the reference): a navy hero suit (his body colour) with orange / yellow stripes across the chest, a black
// belt, BIG white shoulder pads, white armoured gauntlets and white armoured boots
const FK_SUIT = { white: '#eef1f6', whiteD: '#b9c0cc', line: '#7d8696', orange: '#ff8a1a', yellow: '#ffc830', belt: '#141418', gold: '#e8b030' };
// LAVA TUBES: channels of molten rock set into his armour - a dark crust, glowing orange inside, and brighter lava FLOWING
// along them (a pulse running down the tube). pts: the tube's path; w: how thick
function fkLavaTube(pts, w) {
  if (pts.length < 2) return;
  const path = () => { ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y); };
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = '#3a0c06'; ctx.lineWidth = w + 2.4; path(); ctx.stroke();                     // the crust
  ctx.shadowColor = '#ff5a12'; ctx.shadowBlur = 6;
  ctx.strokeStyle = '#e2400e'; ctx.lineWidth = w; path(); ctx.stroke();                            // the molten channel
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#ffd25a'; ctx.lineWidth = w * 0.5; ctx.setLineDash([4, 5]); ctx.lineDashOffset = -time * 26; path(); ctx.stroke();   // the lava flowing through it
  ctx.restore();
}
function drawFkSuit(hip, shoulder, pz, f) {
  const C = FK_SUIT;
  const leg = L => { const [th, bend] = L; const mid = { x: hip.x + Math.sin(th) * LEG_UP * f, y: hip.y + Math.cos(th) * LEG_UP };
    const a2 = th - bend; return { mid, end: { x: mid.x + Math.sin(a2) * LEG_LOW * f, y: mid.y + Math.cos(a2) * LEG_LOW } }; };
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  [[pz.legB, C.whiteD], [pz.legA, C.white]].forEach(([L, col]) => {        // armoured BOOTS: knee to toe
    const g = leg(L), k0 = { x: lerp(g.mid.x, g.end.x, 0.3), y: lerp(g.mid.y, g.end.y, 0.3) };
    ctx.strokeStyle = col; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.moveTo(k0.x, k0.y); ctx.lineTo(g.end.x, g.end.y); ctx.lineTo(g.end.x + f * 5, g.end.y + 1); ctx.stroke();
    ctx.strokeStyle = C.line; ctx.lineWidth = 1.2;                         // (the plate lines)
    for (const t of [0.5, 0.7]) { const x = lerp(g.mid.x, g.end.x, t), y = lerp(g.mid.y, g.end.y, t); ctx.beginPath(); ctx.moveTo(x - 5, y); ctx.lineTo(x + 5, y); ctx.stroke(); }
    const sx = g.end.x - g.mid.x, sy = g.end.y - g.mid.y, sl = Math.hypot(sx, sy) || 1, nx2 = -sy / sl * 3 * f, ny2 = sx / sl * 3 * f;   // LAVA TUBE down the shin
    fkLavaTube([0.36, 0.6, 0.86].map((t, i) => ({ x: lerp(g.mid.x, g.end.x, t) + nx2 * (i === 1 ? 1.4 : 1), y: lerp(g.mid.y, g.end.y, t) + ny2 * (i === 1 ? 1.4 : 1) })), 2.6);
  });
  const ux = (shoulder.x - hip.x) / TORSO, uy = (shoulder.y - hip.y) / TORSO, nx = -uy, ny = ux;
  const P = (t, w) => ({ x: lerp(hip.x, shoulder.x, t) + nx * w, y: lerp(hip.y, shoulder.y, t) + ny * w });
  const chevron = (t, col, w) => { ctx.strokeStyle = col; ctx.lineWidth = w; const a = P(t + 0.1, -5), b = P(t, 0), c = P(t + 0.1, 5);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.stroke(); };
  chevron(0.62, C.orange, 3); chevron(0.4, C.yellow, 2.6);                 // the orange / yellow stripes across his chest
  const b0 = P(0.12, -6), b1 = P(0.12, 6);                                 // black belt + a gold buckle
  fkLavaTube([P(0.12, -7), P(0.1, 0), P(0.12, 7)], 3.6);                // a LAVA TUBE belt round his waist
  const bk = P(0.11, 0), gl = 3 + Math.sin(time * 6);                      // (its buckle: a glowing core)
  ctx.fillStyle = '#3a0c06'; ctx.beginPath(); ctx.arc(bk.x + f, bk.y, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd25a'; ctx.beginPath(); ctx.arc(bk.x + f, bk.y, gl * 0.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
// a white armoured GAUNTLET over the forearm (elbow to wrist) - and, on top of it all, the big SHOULDER PAD
function drawFkArm(shoulder, arm, f, far) {
  const C = FK_SUIT, [th, bend] = arm;
  const mid = { x: shoulder.x + Math.sin(th) * 16 * f, y: shoulder.y + Math.cos(th) * 16 };
  const a2 = th - bend, end = { x: mid.x + Math.sin(a2) * 15 * f, y: mid.y + Math.cos(a2) * 15 };
  const w = { x: lerp(mid.x, end.x, 0.75), y: lerp(mid.y, end.y, 0.75) };
  ctx.save(); ctx.lineCap = 'round';
  ctx.strokeStyle = far ? C.whiteD : C.white; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(lerp(mid.x, end.x, 0.08), lerp(mid.y, end.y, 0.08)); ctx.lineTo(w.x, w.y); ctx.stroke();
  ctx.strokeStyle = C.line; ctx.lineWidth = 1.2;
  for (const t of [0.3, 0.55]) { const x = lerp(mid.x, end.x, t), y = lerp(mid.y, end.y, t), px = -(end.y - mid.y) / 15 * 6, py = (end.x - mid.x) / 15 * 6;
    ctx.beginPath(); ctx.moveTo(x - px, y - py); ctx.lineTo(x + px, y + py); ctx.stroke(); }
  { const px = -(end.y - mid.y) / 15 * 2.5, py = (end.x - mid.x) / 15 * 2.5;   // MAGMA TUBES: down the gauntlet and over the knuckles
    fkLavaTube([0.12, 0.45, 0.78].map(t => ({ x: lerp(mid.x, end.x, t) + px, y: lerp(mid.y, end.y, t) + py })), 2.4);
    fkLavaTube([{ x: lerp(mid.x, end.x, 0.86) - px * 1.6, y: lerp(mid.y, end.y, 0.86) - py * 1.6 }, { x: end.x + px * 1.6, y: end.y + py * 1.6 }], 2.2); }
  // the SHOULDER PAD: a big white plate capping the shoulder, sitting out over the top of the arm
  ctx.translate(shoulder.x, shoulder.y); ctx.scale(f, 1); ctx.rotate(clamp(th * 0.35, -0.5, 0.9));
  ctx.fillStyle = far ? C.whiteD : C.white; ctx.strokeStyle = C.line; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(-7, 2); ctx.quadraticCurveTo(-6, -4, 2, -4); ctx.quadraticCurveTo(11, -4, 12, 4); ctx.lineTo(10, 13); ctx.lineTo(-4, 11); ctx.closePath(); ctx.fill(); ctx.stroke();
  fkLavaTube([{ x: -4, y: -1 }, { x: 3, y: 0 }, { x: 10, y: 4 }], 2.4); fkLavaTube([{ x: -2, y: 6 }, { x: 4, y: 7 }, { x: 9, y: 10 }], 2);   // LAVA TUBES in the pad
  ctx.restore();
}
function drawColtenShields() {
  for (const f of fighters) {
    if (!COLTEN_SHIELD.on || f.char !== 'COLTEN' || !f.transformed || f.respawnTimer > 0 || f.minion) continue;
    f.bsFlash = Math.max(0, (f.bsFlash || 0) - 1 / 60); f.bsTextT = Math.max(0, (f.bsTextT || 0) - 1 / 60);
    const sc = (figureOf(f).look.scale || 1) * COLTEN_SHIELD.size, x = f.x - f.face * COLTEN_SHIELD.back * sc, y = f.y - 62 * sc + Math.sin(time * 3) * 4 * sc;
    const w = 17 * sc, hh = 25 * sc;
    ctx.save(); ctx.translate(x, y); ctx.rotate(-f.face * 0.12);
    if (f.bsFlash > 0) { ctx.shadowColor = '#fff3a8'; ctx.shadowBlur = 24 * f.bsFlash / 0.35; }
    const kite = k => { ctx.beginPath(); ctx.moveTo(-w * k, -hh * k); ctx.lineTo(w * k, -hh * k); ctx.lineTo(w * k, hh * 0.2 * k); ctx.quadraticCurveTo(w * 0.9 * k, hh * 0.75 * k, 0, hh * k); ctx.quadraticCurveTo(-w * 0.9 * k, hh * 0.75 * k, -w * k, hh * 0.2 * k); ctx.closePath(); };
    ctx.fillStyle = '#e8c64a'; kite(1); ctx.fill();                       // gold rim
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#b9c1ca'; kite(0.86); ctx.fill();                    // steel
    ctx.fillStyle = '#2f9a3a'; kite(0.7); ctx.fill();                     // the green field
    ctx.fillStyle = '#e8c64a'; ctx.fillRect(-2.2 * sc, -hh * 0.55, 4.4 * sc, hh * 1.05); ctx.fillRect(-w * 0.45, -hh * 0.2, w * 0.9, 4.4 * sc);   // a gold cross
    ctx.fillStyle = 'rgba(255,255,255,' + (0.25 + 0.6 * (f.bsFlash || 0)) + ')'; ctx.beginPath(); ctx.ellipse(-w * 0.35, -hh * 0.55, w * 0.25, hh * 0.12, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}
// FLAME KING'S FACE (the fire itself is particles - see fkFire): red spiky hair, a fierce eye, and two smooth flame brows
// sweeping up and out over it (Endeavor's glare). Behind him: a soft heat glow.
const FK_LAYERS = [['#c81e0e', 1, 1], ['#ff6a14', 0.74, 0.8], ['#ffb02e', 0.48, 0.58], ['#fff0a0', 0.22, 0.32]];
function fkTongue(x, y, ang, w, h, seed) {
  const fl = 0.85 + 0.22 * Math.abs(Math.sin(time * 11 + seed * 2.3));
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  for (const [col, kw, kh] of FK_LAYERS) {
    const W = w * kw, H = h * kh * fl, sw = Math.sin(time * 8 + seed * 1.7) * W * 0.35;
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(-W / 2, 0);
    ctx.bezierCurveTo(-W * 0.6, -H * 0.45, -W * 0.05 + sw * 0.5, -H * 0.75, sw, -H);
    ctx.bezierCurveTo(W * 0.15 + sw * 0.5, -H * 0.65, W * 0.6, -H * 0.4, W / 2, 0);
    ctx.quadraticCurveTo(0, W * 0.4, -W / 2, 0); ctx.fill();
  }
  ctx.restore();
}
function drawFlameKingFire(head, shoulder, f, fig, pass) {
  ctx.save();
  if (pass === 'back') {
    const g = ctx.createRadialGradient(head.x, head.y + 10, 4, head.x, head.y + 10, 60);
    g.addColorStop(0, 'rgba(255,170,40,0.4)'); g.addColorStop(0.55, 'rgba(255,90,20,0.16)'); g.addColorStop(1, 'rgba(255,60,10,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(head.x, head.y + 10, 60, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#a61c12';                                             // red spiky hair (no crown)
    for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(head.x + k * 4 - 3, head.y - 9); ctx.lineTo(head.x + k * 5 + f * 2, head.y - 20 - (2 - Math.abs(k)) * 3); ctx.lineTo(head.x + k * 4 + 3, head.y - 9); ctx.fill(); }
    const ex = head.x + f * 6, ey = head.y - 1;                            // the fierce eye (no face flames)
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(ex, ey, 3.6, 2.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1a2a3a'; ctx.beginPath(); ctx.arc(ex + f * 0.8, ey + 0.2, 1.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3a0a06'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(ex - f * 4, ey - 3.4); ctx.lineTo(ex + f * 4, ey - 1.2); ctx.stroke();
  }
  ctx.restore();
}
// FLAME KING'S ASHEN RONIN skin (look.fkRonin - an original design): a wandering swordsman. Ash-silver hair in a high ponytail
// with ember tips, a bone-coloured wrap robe (ONE wide sleeve - the other arm is bound in cloth) over a charcoal undershirt, a
// wide flat crimson sash knotted at the side, loose split hakama with flames along the hem, and a sheathed sword across his
// upper back (just for show). Only drawing: it never touches the fight.
const RONIN_C = { robe: '#ddd5c3', robeD: '#a89f8c', fold: '#8d8473', under: '#34323d', edge: '#c9773a', edgeD: '#6d3716', hair: '#c3c8d0', hairD: '#8d94a1', ember: '#ff8a2a',
                  sash: '#a3202e', sashD: '#6c1220', hak: '#35333f', hakD: '#211f28', pleat: '#15141a', wrap: '#b9a88c', wrapD: '#857760', boot: '#15141a', sheath: '#191216', eye: '#f0a020' };
const roninCols = look => (look && typeof look.fkRonin === 'object' ? look.fkRonin : RONIN_C);   // (each skin's own colours - see FK_RONIN_COLS; true = the originals above)
function roninTail(x, y, f, len, w, col, sway, drop) {             // a tapering strip of cloth / hair trailing out behind him
  const t = time * 3.2 + sway, tx = x - f * len, ty = y + drop + Math.sin(t) * 4, mx = x - f * len * 0.5, my = y + drop * 0.25 + Math.sin(t + 1.2) * 3;
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y - w / 2);
  ctx.quadraticCurveTo(mx, my - w * 0.8, tx, ty); ctx.quadraticCurveTo(mx, my + w * 0.9, x, y + w / 2); ctx.closePath(); ctx.fill();
  return { x: tx, y: ty, mx, my };
}
function drawRoninBack(hip, shoulder, head, f, look) {                   // (behind his body) the sword, the ponytail, the sash's tails
  const C = roninCols(look);
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.save();                                                      // the SWORD: slung across his back, the grip up over his rear shoulder
  ctx.translate((hip.x + shoulder.x) / 2 - f * 5, (hip.y + shoulder.y) / 2); ctx.scale(f, 1);
  ctx.rotate(Math.atan2(shoulder.x - hip.x, hip.y - shoulder.y) * f - 0.62);
  ctx.strokeStyle = '#0c080a'; ctx.lineWidth = 7.4; ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(0, 33); ctx.stroke();
  ctx.strokeStyle = C.sheath; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(0, 33); ctx.stroke();
  ctx.strokeStyle = C.edge; ctx.lineWidth = 5; for (const y of [-12, 30]) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(0, y + 2); ctx.stroke(); }
  ctx.strokeStyle = C.sashD; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, -25); ctx.lineTo(0, -42); ctx.stroke();
  ctx.strokeStyle = C.wrap; ctx.lineWidth = 1.2; for (let y = -28; y > -42; y -= 4) { ctx.beginPath(); ctx.moveTo(-2.4, y); ctx.lineTo(2.4, y - 3); ctx.stroke(); }
  ctx.fillStyle = C.edge; ctx.beginPath(); ctx.ellipse(0, -22, 6.5, 2.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  const kx = head.x - f * 9, ky = head.y - 11;                     // the PONYTAIL (ember tip)
  roninTail(kx, ky, f, 33, 11, C.hairD, 0.6, 23);
  const q = roninTail(kx, ky, f, 29, 8, C.hair, 0, 16);
  ctx.strokeStyle = C.ember; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(lerp(q.mx, q.x, 0.45), lerp(q.my, q.y, 0.45)); ctx.lineTo(q.x, q.y); ctx.stroke();
  roninTail(hip.x - f * 5, hip.y - 4, f, 25, 9, C.sashD, 2.1, 27);   // the SASH's two long tails
  roninTail(hip.x - f * 5, hip.y - 5, f, 34, 8, C.sash, 1.2, 18);
  ctx.restore();
}
function drawRoninSuit(hip, shoulder, pz, f, look) {                     // the hakama, boots, the wrap robe and the sash
  const C = roninCols(look);
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const leg = L => { const [th, bend] = L, mid = { x: hip.x + Math.sin(th) * LEG_UP * f, y: hip.y + Math.cos(th) * LEG_UP }, a2 = th - bend;
    return { mid, end: { x: mid.x + Math.sin(a2) * LEG_LOW * f, y: mid.y + Math.cos(a2) * LEG_LOW } }; };
  const poly = (pts, col, line, lw = 1.4) => { ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.closePath();
    ctx.fillStyle = col; ctx.fill(); if (line) { ctx.strokeStyle = line; ctx.lineWidth = lw; ctx.stroke(); } };
  const line = (a, b, col, w) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); };
  const mix = (a, b, t) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) });
  [leg(pz.legB), leg(pz.legA)].forEach((g, near) => {              // the HAKAMA: each leg flares out wide to the shin - far leg first
    ctx.strokeStyle = C.boot; ctx.lineWidth = 10.5; ctx.beginPath(); const b0 = mix(g.mid, g.end, 0.6);
    ctx.moveTo(b0.x, b0.y); ctx.lineTo(g.end.x, g.end.y); ctx.lineTo(g.end.x + f * 5, g.end.y + 1); ctx.stroke();
    const hem = mix(g.mid, g.end, 0.68), n = (a, b, w) => { const l = Math.hypot(b.x - a.x, b.y - a.y) || 1; return { x: (b.y - a.y) / l * w * f, y: -(b.x - a.x) / l * w * f }; };   // (n = toward his front)
    const n0 = n(hip, g.mid, 7), n1 = n(hip, g.mid, 9), n2 = n(g.mid, g.end, 12.5);
    const at = (q, v, k) => ({ x: q.x + v.x * k, y: q.y + v.y * k });
    const m2 = n(g.mid, g.end, 9), hc = near ? C.hak : C.hakD;        // (thigh, knee and shin drawn separately, so a deep bend never folds it inside out)
    const thigh = [at(hip, n0, -1), at(hip, n0, 1), at(g.mid, n1, 1), at(g.mid, n1, -1)], shin = [at(g.mid, m2, -1), at(g.mid, m2, 1), at(hem, n2, 1), at(hem, n2, -1)];
    poly(thigh, C.pleat, C.pleat, 2.8); poly(shin, C.pleat, C.pleat, 2.8);
    ctx.fillStyle = C.pleat; ctx.beginPath(); ctx.arc(g.mid.x, g.mid.y, 10.4, 0, Math.PI * 2); ctx.fill();
    poly(thigh, hc); poly(shin, hc); ctx.fillStyle = hc; ctx.beginPath(); ctx.arc(g.mid.x, g.mid.y, 9, 0, Math.PI * 2); ctx.fill();
    for (const k of [-0.35, 0.35]) { const a = at(g.mid, n1, k), b = at(g.mid, m2, k), c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; line(at(hip, n0, k), c, C.pleat, 1.1); line(c, at(hem, n2, k), C.pleat, 1.1); }   // (its pleats)
    const up = { x: (g.mid.x - g.end.x) / LEG_LOW, y: (g.mid.y - g.end.y) / LEG_LOW };                // FLAMES licking up from the hem
    for (let k = 0; k < 4; k++) { const a = at(hem, n2, -0.92 + k * 0.46), b = at(hem, n2, -0.46 + k * 0.46), t = at(hem, n2, -0.6 + k * 0.46), h = k % 2 ? 9 : 5.5;
      poly([a, { x: t.x + up.x * h, y: t.y + up.y * h }, b], near ? C.edge : C.edgeD); }
  });
  const ux = (shoulder.x - hip.x) / TORSO, uy = (shoulder.y - hip.y) / TORSO, nx = -uy * f, ny = ux * f;
  const P = (t, w) => ({ x: lerp(hip.x, shoulder.x, t) + nx * w, y: lerp(hip.y, shoulder.y, t) + ny * w });
  poly([P(-0.14, -8.5), P(-0.14, 8.5), P(0.3, 7.5), P(0.96, 8.5), P(1.06, 0), P(0.96, -8.5), P(0.3, -7.5)], C.robe, C.fold);   // the ROBE
  poly([P(1.06, 0.5), P(0.96, 8), P(0.66, 3.5)], C.under);          // (the charcoal undershirt in its V-neck)
  line(P(1.0, -1), P(0.4, 6.5), C.edge, 2.4);                       // its collar crosses right over, edged in copper
  line(P(0.95, 7.8), P(0.66, 3.5), C.edge, 1.8);
  line(P(0.75, -5.5), P(0.42, -1), C.fold, 1.1); line(P(0.55, -6.5), P(0.38, -3), C.fold, 1.1);   // (folds)
  poly([P(0.02, -8.8), P(0.02, 8.8), P(0.36, 8.2), P(0.36, -8.2)], C.sash, C.sashD);               // the wide flat SASH, copper along both edges
  line(P(0.05, -8), P(0.05, 8), C.edge, 1.5); line(P(0.33, -7.6), P(0.33, 7.6), C.edge, 1.5);
  const k = P(0.19, -6.5);                                          // ...knotted at his side
  ctx.fillStyle = C.sash; ctx.strokeStyle = C.sashD; ctx.lineWidth = 1.2;
  for (const d of [-1, 1]) { ctx.beginPath(); ctx.ellipse(k.x - f * 2, k.y + d * 4, 5, 3, f * d * 0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  ctx.beginPath(); ctx.arc(k.x, k.y, 2.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
}
function drawRoninArm(shoulder, arm, f, far, look) {                     // near arm: the robe's one WIDE SLEEVE - far arm: bound in cloth
  const C = roninCols(look), [th, bend] = arm, a2 = th - bend;
  const mid = { x: shoulder.x + Math.sin(th) * 16 * f, y: shoulder.y + Math.cos(th) * 16 }, end = { x: mid.x + Math.sin(a2) * 15 * f, y: mid.y + Math.cos(a2) * 15 };
  const at = t => ({ x: lerp(mid.x, end.x, t), y: lerp(mid.y, end.y, t) });
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (far) {
    const bind = (a, b) => {
      const l = Math.hypot(b.x - a.x, b.y - a.y) || 1, px = -(b.y - a.y) / l * 4.6, py = (b.x - a.x) / l * 4.6, q = t => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) });
      ctx.strokeStyle = C.wrapD; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.strokeStyle = '#5f543f'; ctx.lineWidth = 1.2;
      for (const t of [0.1, 0.4, 0.7]) { const u = q(t), v = q(t + 0.18); ctx.beginPath(); ctx.moveTo(u.x - px, u.y - py); ctx.lineTo(v.x + px, v.y + py); ctx.stroke(); }
    };
    bind({ x: lerp(shoulder.x, mid.x, 0.45), y: lerp(shoulder.y, mid.y, 0.45) }, mid); bind(mid, at(0.8));
  } else {
    const c = at(0.62), l = 15, ax = (end.x - mid.x) / l, ay = (end.y - mid.y) / l, px = -ay, py = ax, dn = py >= 0 ? 1 : -1;   // (dn: the side that hangs down)
    ctx.strokeStyle = C.fold; ctx.lineWidth = 14.5; ctx.beginPath(); ctx.moveTo(shoulder.x, shoulder.y + 1); ctx.lineTo(mid.x, mid.y); ctx.stroke();
    ctx.fillStyle = C.robe; ctx.strokeStyle = C.fold; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(mid.x - px * dn * 6.5, mid.y - py * dn * 6.5); ctx.lineTo(c.x - px * dn * 7, c.y - py * dn * 7);
    ctx.lineTo(c.x + px * dn * 13, c.y + py * dn * 13); ctx.lineTo(mid.x + px * dn * 7, mid.y + py * dn * 7); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = C.robe; ctx.lineWidth = 12.5; ctx.beginPath(); ctx.moveTo(shoulder.x, shoulder.y + 1); ctx.lineTo(mid.x, mid.y); ctx.stroke();
    ctx.strokeStyle = C.edge; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(c.x - px * dn * 6.5, c.y - py * dn * 6.5); ctx.lineTo(c.x + px * dn * 12.5, c.y + py * dn * 12.5); ctx.stroke();   // (its copper cuff)
    ctx.strokeStyle = C.fold; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(mid.x, mid.y); ctx.lineTo(c.x + px * dn * 5 - ax * 2, c.y + py * dn * 5 - ay * 2); ctx.stroke();
  }
  ctx.restore();
}
function drawRoninHead(head, f, look) {                                  // the swept-back hair, the eye and its scar
  const C = roninCols(look), X = x => head.x + x * f, Y = y => head.y + y;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.fillStyle = C.hair; ctx.beginPath(); ctx.moveTo(X(11), Y(-6));                     // combed straight BACK off his forehead, into the tie
  ctx.quadraticCurveTo(X(9), Y(-16), X(-2), Y(-16)); ctx.quadraticCurveTo(X(-11), Y(-16), X(-13), Y(-8));
  ctx.quadraticCurveTo(X(-14), Y(0), X(-10), Y(5)); ctx.lineTo(X(-7.5), Y(-1)); ctx.lineTo(X(-4.5), Y(3)); ctx.lineTo(X(-2.5), Y(-4.5)); ctx.lineTo(X(1.5), Y(-7)); ctx.lineTo(X(6), Y(-6.5)); ctx.lineTo(X(7.5), Y(-8.5)); ctx.lineTo(X(11), Y(-6)); ctx.fill();   // (a short, jagged sideburn and hairline)
  ctx.strokeStyle = C.hairD; ctx.lineWidth = 1.2;
  for (const k of [0, 1, 2]) { ctx.beginPath(); ctx.moveTo(X(7 - k * 4), Y(-8 + k)); ctx.quadraticCurveTo(X(0 - k * 2), Y(-13 + k * 2.5), X(-10), Y(-11 + k * 2)); ctx.stroke(); }
  ctx.strokeStyle = C.sash; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(X(-11), Y(-14)); ctx.lineTo(X(-9), Y(-8)); ctx.stroke();   // (the red tie)
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(X(6), Y(-0.5), 3.4, 1.9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = C.eye; ctx.beginPath(); ctx.arc(X(6.8), Y(-0.4), 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#4d525c'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(X(2.4), Y(-4)); ctx.lineTo(X(10), Y(-2.6)); ctx.stroke();
  ctx.strokeStyle = '#a14a3a'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(X(4.4), Y(-5.5)); ctx.lineTo(X(3), Y(4.5)); ctx.stroke();
  ctx.restore();
}
function fkAmbient(f, dt) {
  if (!f.look || f.minion) return;
  if (f.char === 'COLTEN') coltenFuryTick(f, dt);                    // (Colten's MORALE meter)
  if (f.muzzleT > 0) f.muzzleT -= dt;                                 // (his muzzle flash)
  if (f.ground || f.respawnTimer > 0) f.jetAirUsed = false;          // (his air jump-pack burn comes back when he lands)
  if (f.look.jumpPack && !f.ground && f.vy < -220 && f.respawnTimer <= 0) {   // COLTEN'S JUMP PACK: flames out of the thrusters while he climbs
    const sc = f.look.scale || 1;
    for (let i = fkRate(110, dt); i--;) fkEmit(f.x - f.face * 15 * sc + (Math.random() - 0.5) * 8, f.y - 40 * sc, (Math.random() - 0.5) * 40, 240 + Math.random() * 220, (4 + Math.random() * 3) * sc, 0.13 + Math.random() * 0.06);
  }
  if (f.look.flameKing && f.respawnTimer <= 0 && !f.hbPinned) {
    const J = fkJoints(f);
    if (J) {
      const R = Math.random, H = J.head, S = J.sh, fc = J.f, sc = J.sc;
      const busy = f.action && f.action.type === 'attack', lit = f.transformed ? 0.12 : 0.34;   // (lit: how much of his everyday fire there is - just a flicker, less still under his transformed aura, so you can SEE him. His attacks' fire is all still there)
      for (let i = fkRate(26 * lit, dt); i--;) { const k = Math.floor(R() * 5) - 2;                                           // little flames off the tips of his hair
        fkEmit(H.x + (k * 5 + (R() - 0.5) * 3) * sc, H.y - (18 + (2 - Math.abs(k)) * 3) * sc, (R() - 0.5) * 30, -90 - R() * 80, (3.5 + R() * 2.5) * sc, 0.12 + R() * 0.1); }
      for (let i = fkRate(60 * lit, dt); i--;) { const side = R() < 0.55 ? 1 : -1;                                               // the SHOULDERS (rolling up behind the pads)
        fkEmit(S.x + side * fc * (11 + R() * 8) * sc, S.y + 2 * sc, side * fc * (60 + R() * 70), -110 - R() * 90, (4.5 + R() * 3.5) * sc, 0.18 + R() * 0.1); }   // (out to the SIDES - his face stays clear)
      for (const w of [J.wA, J.wB]) for (let i = fkRate((busy ? 55 : 22) * lit, dt); i--;) { const ang = R() * Math.PI * 2;      // FLAMING CUFFS (a ring of fire at each wrist)
        fkEmit(w.x + Math.cos(ang) * 6 * sc, w.y + Math.sin(ang) * 4 * sc, Math.cos(ang) * 30, -70 - R() * 90, (3.5 + R() * 2.5) * sc, 0.14 + R() * 0.1); }
      for (const an of [J.aA, J.aB]) for (let i = fkRate((Math.abs(f.vx) > 220 ? 36 : 18) * lit, dt); i--;) { const ang = R() * Math.PI * 2;   // FLAMING ANKLES
        fkEmit(an.x + Math.cos(ang) * 8 * sc, an.y + Math.sin(ang) * 3 * sc, Math.cos(ang) * 40, -60 - R() * 80, (4.5 + R() * 3) * sc, 0.16 + R() * 0.1); }
      { const sa = f.action, sm = sa && sa.type === 'attack' && sa.move;     // FIREBALL SPIN: a fireball in each hand + a ring of fire round him
        if (sm && sm.fkSpin && sa.phase !== 'end') {
          for (const h of [J.hA, J.hB]) if (h) for (let i = fkRate(80, dt); i--;) fkEmit(h.x + (R() - 0.5) * 12, h.y + (R() - 0.5) * 12, (R() - 0.5) * 70, -50 - R() * 70, (5 + R() * 4) * sc, 0.13 + R() * 0.08);
          if (sa.phase === 'active') for (let i = fkRate(60, dt); i--;) { const ang = R() * Math.PI * 2, rr = 52 * sc;
            fkEmit(f.x + Math.cos(ang) * rr, f.y - 58 * sc + Math.sin(ang) * rr * 0.35, -Math.sin(ang) * 260, Math.cos(ang) * 90 - 40, (6 + R() * 4) * sc, 0.12 + R() * 0.06); }
        } }
      const a = f.action, m = a && a.type === 'attack' && a.move;           // the fireball in his hand (charging / stored)
      const c = m && m.fkBall && a.fx === 'charge' ? a.c : (f.fkStore || 0);
      if (c > 0) for (let i = fkRate(30 + 70 * c, dt); i--;) { const ang = R() * Math.PI * 2, d = (4 + 14 * c) * R();
        fkEmit(f.x + f.face * 38 + Math.cos(ang) * d, f.y - 62 + Math.sin(ang) * d, (R() - 0.5) * 40, -60 - R() * 80, 4 + 6 * c, 0.2 + R() * 0.12); }
    }
  }
  if (f.look.roshi && !(f.action && f.action.type === 'omKameCb')) {       // THE OLD MAN: MAX POWER while transformed / in his ultimate
    if (omMaxNow(f) && !f.look.roshiMax) { f._omBase = f.look; f.look = omMaxLook(f.look); }
    else if (!omMaxNow(f) && f.look.roshiMax && f._omBase) { f.look = f._omBase; f._omBase = null; }
  }
  if (f.look.roshi && f.action && f.action.type === 'attack' && f.action.move && (f.action.move.omCounter || f.action.move.omStance) && f.action.fx && f.action.fx !== 'out' && f.action.fx !== 'whiff' && Math.random() < dt * 30)
    particles.push({ x: f.x + (Math.random() - 0.5) * 40, y: f.y - 10 - Math.random() * 70, vx: 0, vy: -140, life: 0.35, max: 0.35, size: 2, color: f.action.move.omCounter ? '#ffffff' : '#b98cff', type: 'bit', grav: 0 });
}

// =====================================================================
//  THE OLD MAN - a tiny old martial arts master (turtle shell, sunglasses, long white beard) who's faster than he looks
//  side K = AFTERIMAGE RUSH, up K = FLASH STEP, neutral K = TURTLE WAVE, down K = WEAVE COUNTER (a hit in the window: he
//  weaves round to their OTHER side and strikes - a low pop-up he can combo from)
// =====================================================================
const OM = { counterFrom: 0.03, counterWin: 0.55, whiffLag: 0.35, whiffAir: 0.18, flash: 250, elec: '#b47cff', elecMult: 1.35, cpuElec: 0.35 };
// THE OLD MAN fights like REINA (Tekken 8): TAIDO footwork + hard-hitting MISHIMA KARATE - fast, aggressive and built round
// STANCES. Low, wide karate stance: lead hand open and out, rear fist chambered at the hip.
//   SENTAI (side K): a lightning-fast step in, low to the floor. From it: J = SENTAI FLIP KICK (Taido somersault launcher),
//     K = SPINNING DEMON (heel kick, a KO move), DOWN = HELL SWEEP. Block (or wait) to drop it.
//   HEAVEN'S WRATH: his J string (jab > cross > spinning backfist) drops him into it. From it: J = THUNDER PALM (electric,
//     launches), K = SPINNING DEMON, DOWN = HELL SWEEP.
//   WIND GOD FIST (up J): the Mishima uppercut. Tap J AGAIN while he's crouched into it = an ELECTRIC: purple lightning,
//     hits a lot harder.
const OM_STANCE = pose({ lean: 0.12, bob: -14, legA: [0.85, 0.6], legB: [-0.8, 0.25], armA: [1.25, -0.9], armB: [-0.5, -1.9] });
// SPINNING DEMON kick: one whole turn of his body round a vertical axis (turnX) - back to them halfway, then the heel
// whips round in front, low at their shins or high at their head. Hits as the leg comes back round.
// HOW FAST HE FIGHTS: every attack of his plays this much quicker - wind-up, hit and recovery (used in stepAction). A move can
// set its own omPace (1 = left alone: his counter's window, the Rocket's climb, the Scissor Kick's flight - quicker would only make them SHORTER)
const OM_PACE = 1.4;
// THE J STRING CATCHES: once one of the kicks lands they're held in it - stunned, right in front of him at kicking height -
// until the next hit comes round, for as long as he keeps the string going. (Stop, and they're free a moment later.)
const OM_CATCH = { stun: 0.1, x: 46, y: 6, pull: 22 };
function omCaughtAdd(f, t) {
  if (!t.action || t.action.type !== 'hitstun' || t.action.crit) return;   // (blocked it, armored through it...)
  (f.omCaught = f.omCaught || new Map()).set(t, t.action);
}
function omCaughtHold(f, a, dt) {
  if (!f.omCaught) return;
  if (a.key === 'jab' && a.phase === 'startup') { f.omCaught = null; return; }   // (a new string)
  for (const [t, act] of f.omCaught) {
    if (t.action !== act || t.dead || t.respawnTimer > 0 || !fighters.includes(t)) { f.omCaught.delete(t); continue; }   // (got away, or someone else hit them)
    if (a.key === 'jab3' && a.hit.size) { f.omCaught.delete(t); continue; }                   // (the uppercut: up they go)
    act.dur = Math.max(act.dur, act.t + OM_CATCH.stun);
    const sc = (f.look && f.look.scale) || 1, k = 1 - Math.exp(-dt * OM_CATCH.pull);
    t.x = lerp(t.x, f.x + f.face * OM_CATCH.x * sc, k); t.y = lerp(t.y, f.y - OM_CATCH.y, k);
    t.vx = f.vx; t.vy = 0; t.ground = false; t.onPlatform = null;
  }
}
const OM_SPIN = { startup: 0.08, active: 0.28, endlag: 0.13, hitFrom: 0.16, backFrom: 0.03, backTo: 0.14, drive: 590 };   // (drive: how fast he travels forward while he spins; backFrom-backTo: while the heel's behind him)
// THE OPENER (the first kick of the string - one tap of J): the same spin, WHIPPED round faster - its heel comes round in
// front at 0.15s, not 0.24s (that was so slow anyone moving was gone, or had hit him first, before it got there)
const OM_SPIN_OPEN = { ...OM_SPIN, startup: 0.06, hitFrom: 0.09, backFrom: 0.02, backTo: 0.08 };
// (someone right in front of him - in reach of the kick: he stops driving there, rather than spinning on past them and
//  kicking the air - anyone not stood still in his way, in the air or dodging, used to end up BEHIND him by the time it came round)
function omSpinReached(f) {
  const sc = (f.look && f.look.scale) || 1;
  return fighters.some(t => t !== f && !allies(f, t) && t.respawnTimer <= 0 && !t.dead && t.y > f.y - 170 * sc && t.y < f.y + 50 &&
                            (t.x - f.x) * f.face > -16 && (t.x - f.x) * f.face < 32 * sc + t.w / 2);
}
function omSpinKick(name, combo, high, h, lunge, S = OM_SPIN) {
  const y = high ? -84 : -14, r = high ? 26 : 24;
  const chamber = high ? pose({ lean: -0.1, bob: -8, legA: [1.6, 1.3], legB: [-0.3, 0.35], armA: [-1.0, -0.6], armB: [0.8, -1.1] })
                       : pose({ lean: 0.4, bob: -30, legA: [1.1, 0.9], legB: [-0.4, 1.5], armA: [-0.9, -0.5], armB: [0.7, -1.2] });
  const out = high ? pose({ lean: -0.55, bob: -6, legA: [2.4, 0.03], legB: [-0.3, 0.3], armA: [-1.5, -0.3], armB: [1.1, -0.7] })    // (heel at their head)
                   : pose({ lean: 0.3, bob: -32, legA: [1.52, 0.03], legB: [-0.35, 1.65], armA: [-1.3, -0.2], armB: [0.9, -0.9] });    // (sweeping their shins)
  return { name, startup: S.startup, active: S.active, endlag: S.endlag, lunge, lungeFriction: 0.45, combo, comboAfter: S.hitFrom + 0.03,   // (the next kick can't cut this one off before its heel comes round)
    hitboxes: [{ x: 44, y, r, ...h, from: S.hitFrom, to: S.active },
               ...(high ? [{ x: 40, y: -46, r: 22, ...h, from: S.hitFrom, to: S.active }] : []),   // (the high one reaches down their body too - it sailed clean over anyone CROUCHING)
               { x: -42, y, r, ...h, angle: 180 - h.angle, from: S.backFrom, to: S.backTo }],     // (the heel on its way round BEHIND him: a full 360 - it catches anyone at his back)
    wind: chamber, strike: out,
    fire(f) { sfx.whoosh(high); if (!high) dust(f.x, f.y, 5, 1.1); },
    onHit(f, t) { omCaughtAdd(f, t); },
    step(f, a, dt) {
      omCaughtHold(f, a, dt);
      if (f.atkBuf > 0 && a.btn === 'atk') a.queued = true;          // (J mashed mid-spin: held over until the heel's come round)
      if (a.queued && (a.phase === 'end' || (a.phase === 'active' && a.t > S.hitFrom + 0.03))) f.atkBuf = Math.max(f.atkBuf, 0.05);
      if (a.phase === 'end') { a.poseOverride = null; return false; }
      const T = S.startup + S.active, k = clamp(((a.phase === 'active' ? S.startup : 0) + a.t) / T, 0, 1);
      if (f.ground && omSpinReached(f)) f.vx = approach(f.vx, 0, 9000 * dt);   // (there: he spins on the spot, right in their face)
      else if (f.ground) { f.vx = approach(f.vx, f.face * S.drive, 6000 * dt); omScissorEdge(f); }   // FORWARD MOMENTUM: he drives on through every turn (never off the edge)
      a.poseOverride = { ...(k < 0.4 ? chamber : out), turnX: Math.cos(k * Math.PI * 2) };   // round he goes - his back to them halfway
      const sc = (f.look && f.look.scale) || 1, ang = k * Math.PI * 2 + Math.PI;   // (where his heel is on its way round: behind him at the start, in front at the end)
      a.ghostT = (a.ghostT || 0) - dt;                              // after-images of every stage of the turn
      if (a.ghostT <= 0) { a.ghostT = 0.022; ghosts.push({ fig: figureOf(f), life: 0.17, max: 0.17, color: k < 0.5 ? '#bfa8ff' : '#ffffff' }); }
      if (k > 0.1) {                                                 // a RING OF WIND swept round him at the heel's height - his leg cutting a full circle
        axeArc(f, f.x, f.y + (high ? -70 : -14) * sc, ang, (high ? 62 : 70) * sc, (high ? 15 : 11) * sc);
        axeArc(f, f.x, f.y + (high ? -40 : -40) * sc, ang - 0.6, 30 * sc, 8 * sc);   // (and a smaller one round his waist as his body turns)
      }
      if (k > 0.45 && realRandom() < dt * 120) {                    // (sparks off the heel)
        const hx = f.x + Math.cos(ang) * (high ? 62 : 70) * sc * f.face, hy = f.y + (high ? -70 : -14) * sc + Math.sin(ang) * 10 * sc;
        particles.push({ x: hx, y: hy, vx: -Math.sin(ang) * 300 * f.face, vy: 0, life: 0.18, max: 0.18, size: 2, color: '#ffffff', type: 'bit', grav: 0 });
      }
      if (!high && a.phase === 'active' && realRandom() < dt * 50) dust(f.x + Math.cos(ang) * 60 * sc * f.face, f.y, 1, 1.0);   // (the sweep kicks up the floor)
      return false;
    } };
}
const OM_ROCKET = { wind: 0.06, power: 0.85, charge: 0.35, beam: 0.45, rise: 1250, riseT: 0.36, drift: 260, headT: 0.14, endlag: 0.16,
                    head: { dmg: 8, base: 380, growth: 5, angle: 82 },
                    trackX: 300, trackY: 460, trackSpeed: 3,
                    blastR: 78, blast: { dmg: 6.8, base: 300, growth: 3.4, angle: 80 } };   // (the blast off the floor: a full Kamehameha's worth)   // (TRACKING: the nearest foe ABOVE him within trackX across / trackY up - he steers into them)
const OM_GUARD = pose({ lean: 0.1, bob: -12, legA: [0.8, 0.7], legB: [-0.7, 0.3], armA: [1.3, -1.6], armB: [0.9, -2.0] });
const OM_SENTAI = pose({ lean: 0.5, bob: -26, legA: [1.15, 1.45], legB: [-0.95, 0.3], armA: [0.95, -0.5], armB: [-0.7, -0.4] });
const OM_HEW = pose({ lean: -0.06, bob: -6, legA: [0.5, 0.3], legB: [-0.45, 0.1], armA: [2.4, -1.2], armB: [1.2, -1.7] });
function omElectric(x, y, big) {                                     // Mishima lightning (Reina's is PURPLE)
  for (let k = 0; k < (big ? 9 : 5); k++) bolt(x + (Math.random() - 0.5) * 20, y + (Math.random() - 0.5) * 20, Math.random() * Math.PI * 2, 30 + Math.random() * (big ? 70 : 40), 0.14, k % 2 ? '#ffffff' : OM.elec);
  burst(x, y, [OM.elec, '#ffffff', '#d9c2ff'], big ? 22 : 10, 0, Math.PI, big ? 560 : 360, { grav: 0 });
}
const omGo = (f, key, btn) => {                                      // straight into another of his moves (a stance follow-up)
  const m = f.moveset[key]; if (!m) return false;
  f.atkBuf = f.spcBuf = 0;
  f.action = { type: 'attack', key, move: m, btn, phase: 'startup', t: 0, charge: 0, mult: 1, hit: new Set(), air: !f.ground, started: time };
  ghosts.push({ fig: figureOf(f), life: 0.16, max: 0.16, color: OM.elec });
  return true;
};
// a STANCE: holds the pose (stepping in first, if it has a step), and branches on J / K / DOWN - or drops out
function omStanceMove(name, st, o) {
  return { name, startup: 0, active: o.dur, endlag: 0.14, landLag: 0.08, omStance: true, wind: st, strike: st,
    step(f, a, dt, inp) {
      if (a.fx === undefined) { a.fx = 'in'; a.phase = 'active'; a.t = 0; f.atkBuf = f.spcBuf = 0; if (o.step) { sfx.whoosh(true); dust(f.x, f.y, 6, 1.2); } }
      if (a.fx === 'in') {
        a.poseOverride = st;
        if (o.step && a.t < o.stepT && !a.stepDone && fighters.some(t => t !== f && !allies(f, t) && t.respawnTimer <= 0 && !t.minion && Math.abs(t.y - f.y) < 90 && (t.x - f.x) * f.face > 0 && (t.x - f.x) * f.face < 52)) { a.stepDone = true; f.vx = 0; }   // (stops right in their face)
        if (o.step && a.t < o.stepT && !a.stepDone) {                 // the step in: low, fast, after-images
          f.vx = f.face * o.step; if (!f.ground) f.vy = Math.min(f.vy, 0);
          a.ghostT = (a.ghostT || 0) - dt; if (a.ghostT <= 0) { a.ghostT = 0.025; ghosts.push({ fig: figureOf(f), life: 0.2, max: 0.2, color: '#ffffff' }); }
          if (f.ground && !f.onPlatform && !wideFloor()) { const e = f.face > 0 ? STAGE.x + STAGE.w - 16 : STAGE.x + 16; if ((f.x - e) * f.face > 0) { f.x = e; f.vx = 0; } }
        } else if (f.ground) f.vx = approach(f.vx, 0, FRICTION * dt * 2); else f.vy = Math.min(f.vy, 160);
        if (Math.random() < dt * 14) bolt(f.x + (Math.random() - 0.5) * 30, f.y - 20 - Math.random() * 50, Math.random() * Math.PI * 2, 14, 0.06, OM.elec);
        if (a.t > 0.04 && (f.atkBuf > 0 || f.spcBuf > 0)) {
          const btn = f.atkBuf > 0 ? 'atk' : 'spc', key = inp.down ? o.down : btn === 'atk' ? o.j : o.k;
          if (key && omGo(f, key, btn)) return true;
        }
        if (inp.blockTap && a.t > 0.04) { f.action = null; return true; }
        if (a.t >= o.dur) { a.fx = 'out'; a.phase = 'end'; a.t = 0; a.poseOverride = null; }
        return true;
      }
      if (a.t >= 0.14) f.action = null;
      return true;
    } };
}
const OM_BASE = {};
for (const [k, m] of Object.entries(STICKMAN_MOVES)) OM_BASE[k] = { ...m, startup: m.startup * 0.8, endlag: m.endlag * 0.85 };   // (quicker than he looks)
for (const k of ['nairR', 'fairR', 'bairR', 'dairR']) delete OM_BASE[k];
// THE OLD MAN'S KAMEHAMEHA: full = when the charge fires on its own; held past that it keeps firing (up to maxHold s, its ticks
// dropping to holdDmg after the first 0.4 s);
// grow = how much faster than a normal beam it shoots out
const OM_KAME = { full: 1.0, maxHold: 1.5, grow: 2.4, holdDmg: 0.6 };   // (maxHold was 3: it went on too long)   (holdDmg: the ticks once it's been held a while - so it can't melt someone)
// swing a firing beam round to a new aim (-1 up, 0 ahead, 1 down) - it shoots out again from his hands that way
function omKameAim(f, b, aim) {
  b.vdir = aim; b.dir = f.face; b.len = 0; b.hit = new Set();
  b.tick = { ...b.tick, angle: aim < 0 ? 88 : aim > 0 ? -80 : 20 }; b.final = { ...b.final, angle: aim < 0 ? 88 : aim > 0 ? -75 : 33 };
  Object.assign(b, beamOrigin(f, b));
}
const OLDMAN_MOVES = {
  ...OM_BASE,
  nair: { ...OM_BASE.nair, name: 'Taido Spin Kick' },
  uair: { ...OM_BASE.uair, name: 'Somersault Kick' },
  fair: { ...OM_BASE.fair, name: 'Flying Side Kick' },
  // ---- J STRING: SPINNING LOW KICK > SPINNING HIGH KICK > DEMON UPPERCUT. He whips round into a kick at their shins, spins
  //      again into one at their head, then drives up into an uppercut that pops them straight up - and if it LANDS, UP K
  //      cancels it into the KAMEHAMEHA ROCKET (blasting up after them into the headbutt) ----
  // ---- J, J, J: SPINNING DEMON - three full 360 spinning kicks (HIGH, low, low - he turns his back and the heel comes
  //      all the way round), then J again: the DEMON UPPERCUT, which UP K cancels into the Kamehameha Rocket ----
  jab: omSpinKick('Spinning Demon (High)', 'jab2', true, { dmg: 4, base: 110, growth: 0.3, angle: 76 }, 420, OM_SPIN_OPEN),
  jab2: omSpinKick('Spinning Demon (Low)', 'omSpin3', false, { dmg: 4, base: 120, growth: 0.3, angle: 72 }, 420),
  omSpin3: omSpinKick('Spinning Demon (Low)', 'jab3', false, { dmg: 5, base: 130, growth: 0.35, angle: 78 }, 420),
  jab3: { name: 'Demon Uppercut', startup: 0.1, active: 0.1, endlag: 0.3, lunge: 870, lungeFriction: 0.35,
    hitboxes: [{ x: 34, y: -74, r: 30, dmg: 9, base: 380, growth: 1.6, angle: 88 },
               { x: 40, y: -38, r: 24, dmg: 9, base: 380, growth: 1.6, angle: 86 }],             // (catches them low too - out of the sweeps)
    wind: pose({ lean: 0.55, bob: -30, legA: [1.0, 1.2], legB: [-0.8, 0.6], armA: [-0.6, -1.4], armB: [0.9, -1.6] }),    // (coiled right down, fist at his knee)
    strike: pose({ lean: -0.25, bob: 6, legA: [0.35, 0.05], legB: [-0.7, 0.15], armA: [3.05, -0.05], armB: [0.5, -1.7] }),   // (exploding up off his toes - fist to the sky)
    fire(f) { sfx.whoosh(true); dust(f.x - f.face * 10, f.y, 10, 1.8); omElectric(f.x + f.face * 30, f.y - 60, false); },
    onHit(f, t) {                                                    // ...and it LANDS: a thunderclap
      omElectric(t.x, t.y - 66, true); ring(t.x, t.y - 60);
      burst(t.x, t.y - 66, ['#ffffff', OM.elec, '#e6d4ff'], 22, -Math.PI / 2, 0.9, 700, { grav: 0 });
      shake = Math.max(shake, 14); hitstop = Math.max(hitstop, 0.09); sfx.slam();
    },
    step(f, a, dt, inp) {                                            // LANDED: UP K cancels it into the Kamehameha Rocket
      omCaughtHold(f, a, dt);
      if (f.ground && a.hit.size) f.vx = approach(f.vx, 0, 9000 * dt);            // (landed: he plants under them - doesn't run on past)
      else if (f.ground && a.phase !== 'end') { f.vx = approach(f.vx, f.face * (a.phase === 'startup' ? 730 : 1060), 9800 * dt); omScissorEdge(f); }   // he DRIVES into it
      if (a.phase === 'active' && realRandom() < dt * 60) ghosts.push({ fig: figureOf(f), life: 0.12, max: 0.12, color: OM.elec });
      if (a.hit.size && a.phase !== 'startup' && inp && inp.up && (inp.spcTap || f.spcBuf > 0) && f.moveset.upRanged) { const k = [...a.hit][0], v = typeof k === 'string' ? fighters[parseInt(k)] : k; omGo(f, 'upRanged', 'spc'); if (f.action) f.action.omVictim = v; return true; }
      return false;
    } },
  // ---- (his OLD J string - jab > cross > spinning backfist, into HEAVEN'S WRATH. Off his buttons now; his comeback still borrows its poses) ----
  omTaidoJab: { name: 'Taido Jab', startup: 0.04, active: 0.05, endlag: 0.1, lunge: 320, combo: 'omMishimaCross',
    hitboxes: [{ x: 32, y: -56, r: 15, dmg: 3, base: 120, growth: 0.6, angle: 45 }],
    wind: pose({ ...OM_STANCE, armA: [1.0, -1.7], lean: 0.1 }), strike: pose({ ...OM_STANCE, armA: [1.57, 0], lean: 0.32 }) },
  omMishimaCross: { name: 'Mishima Cross', startup: 0.04, active: 0.06, endlag: 0.1, lunge: 340, combo: 'omBackfist',
    hitboxes: [{ x: 34, y: -58, r: 16, dmg: 3.5, base: 130, growth: 0.6, angle: 50 }],
    wind: pose({ ...OM_STANCE, armB: [-0.6, -1.8], lean: 0.05 }), strike: pose({ ...OM_STANCE, armB: [1.57, 0], armA: [0.2, -2.0], lean: 0.4 }) },
  omBackfist: { name: 'Spinning Backfist', startup: 0.07, active: 0.07, endlag: 0.2, lunge: 380,
    hitboxes: [{ x: 36, y: -60, r: 20, dmg: 6, base: 250, growth: 2.4, angle: 40 }],
    wind: pose({ lean: -0.1, bob: -10, spin: -0.5, armA: [-1.2, -0.6], armB: [-0.6, -1.4], legA: [0.6, 0.5], legB: [-0.6, 0.3] }),
    strike: pose({ lean: 0.1, bob: -10, armA: [1.8, 0], armB: [-0.8, -1.2], legA: [0.8, 0.6], legB: [-0.7, 0.2] }),
    step(f, a) {                                                   // ...and he flows straight into HEAVEN'S WRATH
      if (a.phase === 'end' && a.t >= 0.05) { omGo(f, 'omHEW', 'atk'); return true; }
      return false;
    } },
  // ---- the Mishima moves ----
  sideGround: { name: 'Demon Paw', startup: 0.1, active: 0.12, endlag: 0.38, charge: true, chargeRate: 1.4, lunge: 700,   // (quicker out, and out for longer: it was getting stuffed in its startup, and its hit was gone in a blink)
    hitboxes: [{ x: 50, y: -56, r: 26, dmg: 12, base: 400, growth: 6.4, angle: 38 }],                       // (more REACH: a longer step in behind the palm, and the hit reaches further past it)
    wind: pose({ ...OM_STANCE, armA: [-0.5, -1.3], lean: -0.2 }),
    strike: pose({ lean: 0.5, bob: -14, armA: [1.57, 0], armB: [-0.6, -1.6], legA: [1.05, 0.65], legB: [-0.95, 0.1] }),
    onHit(f, t) { omElectric(t.x, t.y - 55, false); } },
  upGround: { name: 'Wind God Fist', startup: 0.13, active: 0.08, endlag: 0.24, lunge: 260,
    hitboxes: [{ x: 26, y: -76, r: 22, dmg: 9, base: 340, growth: 4.6, angle: 85 }],
    wind: pose({ lean: 0.45, bob: -26, legA: [1.15, 1.4], legB: [-0.85, 0.4], armA: [0.3, -2.3], armB: [-0.6, -1.5] }),
    strike: pose({ lean: -0.15, bob: 0, legA: [0.35, 0.15], legB: [-0.4, 0.1], armA: [2.95, -0.1], armB: [-0.7, -1.2] }),
    step(f, a, dt) {                                               // ELECTRIC: J tapped again during the crouch
      if (a.phase === 'startup' && !a.elec) {
        if (a.wantE === undefined) a.wantE = f.controller === 'dummy' && Math.random() < OM.cpuElec;
        if ((f.atkBuf > 0 && a.t >= 0.015) || (a.wantE && a.t > 0.06)) {
          a.elec = true; a.mult *= OM.elecMult; f.atkBuf = 0;
          omElectric(f.x + f.face * 20, f.y - 40, false); sfx.clash(false);
        }
      }
      if (a.elec && a.phase === 'active' && Math.random() < dt * 60) { const h = (figureTips(f) || {}).hA; if (h) bolt(h.x, h.y, Math.random() * Math.PI * 2, 24, 0.06, Math.random() < 0.5 ? '#ffffff' : OM.elec); }
      return false;
    },
    onHit(f, t, a) {
      if (!a.elec) return;
      omElectric(t.x, t.y - 60, true); hitstop = Math.max(hitstop, 0.14); shake = Math.max(shake, 12);
      impactFrame = Math.max(impactFrame, 0.06); impactAt = { x: t.x, y: t.y - 60, ang: Math.PI / 2, all: false, focus: true };
      painTexts.push({ x: t.x, y: t.y - 140, t: 0.8, max: 0.8, text: 'ELECTRIC!', big: true });
    } },
  downGround: { name: 'Hell Sweep', startup: 0.1, active: 0.1, endlag: 0.38,
    hitboxes: [{ x: 46, y: -10, r: 22, dmg: 9, base: 280, growth: 3.4, angle: 78 }, { x: -40, y: -10, r: 20, dmg: 9, base: 280, growth: 3.4, angle: 102 }],
    wind: pose({ bob: -28, lean: 0.5, legA: [0.9, 1.5], legB: [-0.4, 1.2], armA: [0.5, -0.3], armB: [0.2, -0.3] }),
    strike: pose({ bob: -32, lean: 0.55, spin: 0.3, legA: [1.6, 0], legB: [-0.5, 1.4], armA: [0.6, 0], armB: [0.3, 0] }) },
  // ---- the stance follow-ups ----
  omFlipKick: { name: 'Sentai Flip Kick', startup: 0.06, active: 0.12, endlag: 0.22, landLag: 0.1, hop: 640,
    hitboxes: [{ x: 22, y: -92, r: 26, dmg: 10, base: 360, growth: 4.8, angle: 86 }],
    wind: pose({ bob: -20, lean: 0.4, legA: [0.9, 1.4], legB: [-0.5, 1.0], armA: [-0.8, -0.4], armB: [-1.0, -0.3] }),
    strike: pose({ lean: -0.4, spin: -0.9, legA: [3.0, 0], legB: [0.5, 1.6], armA: [-1.2, -0.2], armB: [-1.6, -0.2] }) },
  omSpinDemon: { name: 'Spinning Demon', startup: 0.1, active: 0.1, endlag: 0.28, landLag: 0.12, hop: 300,
    hitboxes: [{ x: 46, y: -62, r: 26, dmg: 13, base: 430, growth: 6.6, angle: 35 }],
    wind: pose({ lean: 0.2, spin: -1.2, legA: [0.7, 1.0], legB: [-0.5, 0.4], armA: [-0.6, -0.8], armB: [0.6, -1.4] }),
    strike: pose({ lean: -0.55, legA: [1.75, 0], legB: [-0.3, 0.4], armA: [-1.4, -0.3], armB: [1.0, -0.8] }),
    onHit(f, t) { omElectric(t.x, t.y - 60, false); } },
  omThunderPalm: { name: 'Thunder Palm', startup: 0.08, active: 0.08, endlag: 0.38, lunge: 380,
    hitboxes: [{ x: 38, y: -58, r: 24, dmg: 12, base: 380, growth: 5.8, angle: 58 }],
    wind: pose({ ...OM_HEW, armA: [-0.4, -1.4], armB: [-0.6, -1.2] }),
    strike: pose({ lean: 0.5, bob: -12, armA: [1.57, 0], armB: [1.4, 0.05], legA: [1.0, 0.6], legB: [-0.9, 0.1] }),
    onHit(f, t) { omElectric(t.x, t.y - 58, true); hitstop = Math.max(hitstop, 0.1); } },
  omSentai: omStanceMove('Sentai', OM_SENTAI, { dur: 0.75, step: 2300, stepT: 0.22, j: 'omFlipKick', k: 'omSpinDemon', down: 'downGround' }),
  omHEW: omStanceMove("Heaven's Wrath", OM_HEW, { dur: 0.5, j: 'omThunderPalm', k: 'omSpinDemon', down: 'downGround' }),
  // ---- K ----
  // HOLD K: a quick charge, and the moment it's full it fires on its own... and it KEEPS firing for as long as K stays
  // held (no range limit - it runs right across the stage), and stops the moment he lets go. Let go early = it fires then.
  // AIM IT while it charges AND while it fires: UP / DOWN (in the air) / turn round - the beam swings to match.
  neutralRanged: { name: 'Kamehameha', startup: 0.06, active: 0.4, endlag: 0.18, charge: true, landLag: 0.1, beam: true,
    chargeSfx: 'kame', chargeRate: 5.5, airHover: true, omHold: true,       // (charges fast: full in under a FIFTH of a second - see OM_KAME)
    wind: pose({ ...OM_STANCE, armA: [-0.6, -1.6], armB: [-0.5, -1.6], lean: -0.2 }),
    strike: pose({ ...OM_STANCE, bob: -7, armA: [1.72, 0], armB: [1.62, 0.05], lean: 0.22 }),      // (rising into it, both palms out level with the beam)
    step(f, a, dt, inp) {
      const aim0 = a.aim || 0;
      if (a.phase === 'charge' || a.phase === 'startup' || a.phase === 'active') {
        if (inp.up) a.aim = -1;
        else if (inp.down && !f.ground) a.aim = 1;
        else if (inp.dir) { a.aim = 0; if (a.phase !== 'active' || inp.dir !== f.face) f.face = inp.dir; }
        if (f.ground && a.aim === 1) a.aim = 0;                       // (landed: no aiming into the floor)
      }
      if (a.phase === 'charge' && a.charge >= OM_KAME.full) a.forceRelease = true;   // (full: it goes)
      if (a.phase === 'active') {
        const b = a.omBeam;
        if (b && projectiles.includes(b)) {
          if (b.vdir !== (a.aim || 0) || b.dir !== f.face) omKameAim(f, b, a.aim || 0);   // SWUNG round mid-blast
          a.holdT = (a.holdT || 0) + dt;
          if (a.holdT > 0.4 && !a.weak) { a.weak = true; b.tick = { ...b.tick, dmg: b.tick.dmg * OM_KAME.holdDmg }; }
          if (inp.spcHeld && a.holdT < OM_KAME.maxHold) { a.t = Math.min(a.t, 0.12); b.life = Math.max(b.life, 0.2); b.max = Math.max(b.max, b.life); }   // STILL HELD: it keeps pouring out
          else if (!a.letGo) { a.letGo = true; b.life = Math.min(b.life, 0.12); a.t = Math.max(a.t, a.move.active - 0.12); }   // LET GO: it cuts off
        }
        if (a.aim) a.poseOverride = a.aim < 0 ? pose({ ...OM_STANCE, armA: [3.0, 0.02], armB: [2.85, 0.05], lean: -0.15 })
                                              : pose({ ...OM_STANCE, armA: [0.15, 0.02], armB: [0.3, 0.05], lean: 0.3, legA: [0.8, 1.2], legB: [-0.2, 0.8] });
        else a.poseOverride = null;
      }
      return false;
    },
    fire(f, mult, c, a) {
      spawnBeam(f, mult * 0.7, Math.min(c, 0.5), 0, a ? a.aim || 0 : 0);
      const b = projectiles[projectiles.length - 1];
      b.grow *= OM_KAME.grow; b.maxLen = 1e5; b.w *= 0.8; b.life = b.max = 0.38;    // (no range limit: it goes till it hits something - or he stops)
      b.tick = { ...b.tick, dmg: b.tick.dmg * 0.7 }; b.final = { ...b.final, dmg: b.final.dmg * 0.7, growth: b.final.growth * 0.8 };
      if (a) a.omBeam = b;
    } },
  sideRanged: null,                                                  // (side K = SENTAI - set just below)
  // ---- UP K: KAMEHAMEHA ROCKET - fired straight DOWN beneath him: it blasts him up into a HEADBUTT. The beam itself is a
  //      normal Kamehameha (normal damage and knockback) - great for covering the side of the stage under him ----
  upRanged: { name: 'Kamehameha Rocket', kameRocket: true, omPace: 1, startup: 0.12, active: 0.5, endlag: 0.25, landLag: 0.14,
    wind: pose({ lean: 0.1, bob: -12, legA: [0.5, 0.9], legB: [-0.4, 0.8], armA: [-0.5, -1.4], armB: [-0.4, -1.5] }),
    strike: pose({ lean: -0.05, bob: -4, legA: [0.2, 0.4], legB: [-0.25, 0.5], armA: [0.12, 0], armB: [-0.05, 0.05] }),
    step(f, a, dt, inp) {
      const K = OM_ROCKET, sc = (f.look && f.look.scale) || 1;
      if (a.fx === undefined) { a.fx = 'wind'; a.phase = 'startup'; a.t = 0; a.can = f.ground || !f.upSpecialUsed; a.zCost = !a.can && canAirDodge(f); if (a.zCost) a.can = true; a.paid = time - (f.repPaidAt ?? -9) < 0.1; }   // (paid: the anti-spam rule already took a dot for this press - don't take two)   // (CHAINED: after the first one each Rocket costs a Z vanish dot)
      if (a.fx === 'wind') {                                         // hands cupped down at his side - KA... ME... HA... ME...
        if (!f.ground) f.vy = Math.min(f.vy, 40); f.vx *= Math.exp(-dt * 8);
        if (Math.random() < dt * 40) burst(f.x + f.face * 6, f.y - 30, ['#ffffff', '#8fe3ff'], 1, Math.PI / 2, 2, 160, { grav: 0 });
        if (a.t >= (a.omVictim ? 0.04 : K.wind)) {
          if (!a.can) { a.fx = 'end'; a.phase = 'end'; a.t = 0; return true; }
          if (a.zCost && !a.paid) {                                  // (paid for with a Z vanish dot - if there's still one left)
            if (!canAirDodge(f)) { a.fx = 'end'; a.phase = 'end'; a.t = 0; return true; }
            f.dodgeCount = Math.min(airDodgeMax(f) + FATIGUE_MAX, f.dodgeCount + 1); f.dodgeRecover = DODGE_RECOVER;
            ghosts.push({ fig: figureOf(f), life: 0.3, max: 0.3, color: '#8fe3ff' });
          }
          // ...HA! straight DOWN - exactly as strong as his own FULLY CHARGED Kamehameha (the same numbers as neutral K's fire)
          spawnBeam(f, 1.1, 0.5, 0, 1);                              // (1.1 = 0.7 x a full charge's bonus, like his neutral K at full)
          const b = projectiles[projectiles.length - 1];
          if (b && b.kind === 'beam') {
            b.grow *= OM_KAME.grow; b.maxLen = 1e5; b.w *= 0.8;        // (no range limit, like his neutral K)
            b.tick = { ...b.tick, dmg: b.tick.dmg * 0.7 }; b.final = { ...b.final, dmg: b.final.dmg * 0.7, growth: b.final.growth * 0.8 };
            b.life = b.max = K.beam; b.color = '#8fe3ff'; if (a.omVictim) b.spare = a.omVictim;
          }
          // ...and where it hits the FLOOR under him (fired off the ground) it BLOWS UP: anyone round his feet is hit just as hard
          if (f.ground) {
            fxHit(f, a, f.x, f.y - 24, K.blastR, { dmg: K.blast.dmg, base: K.blast.base, growth: K.blast.growth, angle: K.blast.angle }, f.face, 'blast');
            burst(f.x, f.y - 6, ['#8fe3ff', '#ffffff'], 22, -Math.PI / 2, 1.4, 620, { grav: 0 });
          }   // (out of the uppercut the blast flies past his victim - the HEADBUTT is what connects)
          f.upSpecialUsed = true; f.ground = false; f.onPlatform = null; f.y -= 2; a.air = true;
          if (!a.omVictim) {                                         // TRACKING: the nearest one above him, in range - or (none) straight up
            let best = null, bd = 1e9;
            for (const o of fighters) {
              if (o === f || o.dead || o.respawnTimer > 0 || (typeof allies === 'function' && allies(f, o))) continue;
              const dx = o.x - f.x, up = f.y - o.y;
              if (up < 30 || up > K.trackY || Math.abs(dx) > K.trackX) continue;
              const d = Math.hypot(dx, up); if (d < bd) { bd = d; best = o; }
            }
            a.track = best;
          }
          a.fx = 'rise'; a.phase = 'active'; a.t = 0;
          shake = Math.max(shake, 8); dust(f.x, f.y, 10, 1.8); ring(f.x, f.y - 10);
        }
        return true;
      }
      if (a.fx === 'rise') {                                         // the blast rockets him up
        f.vy = -K.rise * (1 - 0.5 * a.t / K.riseT); f.vx = approach(f.vx, (inp.dir || 0) * K.drift, 2400 * dt);
        a.ghostT = (a.ghostT || 0) - dt; if (a.ghostT <= 0) { a.ghostT = 0.03; ghosts.push({ fig: figureOf(f), life: 0.18, max: 0.18, color: '#8fe3ff' }); }
        const v = a.omVictim || a.track;                             // (out of the uppercut, or TRACKING someone above: he homes in on them and the headbutt goes off as he reaches them)
        if (v && !v.dead && !(v.respawnTimer > 0)) {
          if (a.omVictim) f.vx = approach(f.vx, Math.max(-K.drift * 2, Math.min(K.drift * 2, (v.x - f.x) * 8)), 4800 * dt);
          else {                                                     // (tracking: timed so he's under them just as he gets up to them)
            const left = Math.max(0.05, ((f.y - 92 * sc) - (v.y - 20)) / Math.max(200, -f.vy)), cap = K.drift * K.trackSpeed * 1.8;
            f.vx = Math.max(-cap, Math.min(cap, (v.x - f.x) / left));
          }
          if (Math.abs(v.x - f.x) > 6) f.face = Math.sign(v.x - f.x);
          if (f.y - 92 * sc <= v.y - 20) { a.fx = 'head'; a.t = 0; sfx.whoosh(true); return true; }
        }
        if (a.t >= K.riseT) { a.fx = 'head'; a.t = 0; sfx.whoosh(true); }
        return true;
      }
      if (a.fx === 'head') {                                         // ...straight into a HEADBUTT
        a.poseOverride = pose({ lean: 0.55, bob: -4, legA: [-0.4, 0.6], legB: [-0.7, 0.9], armA: [-0.9, -0.4], armB: [-1.1, -0.3] });
        f.vy = Math.min(f.vy, -300);
        const hv = a.omVictim || a.track, hx = hv ? f.x + Math.max(-40, Math.min(40, hv.x - f.x)) : f.x + f.face * 14;   // (out of the uppercut: it's aimed at them)
        fxHit(f, a, hx, f.y - 92 * sc, hv ? 40 : 28, K.head, f.face, 'head');
        if (a.t >= K.headT) { a.fx = 'end'; a.phase = 'end'; a.t = 0; a.poseOverride = null; }
        return true;
      }
      if (a.t >= K.endlag) f.action = null;
      return true;
    } },
  // ---- DOWN K: WEAVE COUNTER (see omWeave - the hit's checked in applyHit) ----
  downRanged: { name: 'Weave Counter', startup: 0, active: OM.counterWin, endlag: OM.whiffLag, landLag: 0.1, omCounter: true, omPace: 1,
    wind: OM_GUARD, strike: OM_GUARD,
    step(f, a, dt) {
      if (a.fx === undefined) { a.fx = 'stance'; a.phase = 'active'; a.t = 0; sfx.shing(); }
      if (f.ground) f.vx = approach(f.vx, 0, FRICTION * dt);
      else if (a.fx === 'stance') { f.vy = clamp(f.vy, -60, 40); f.vx *= Math.exp(-dt * 5); }   // (in the air he all but hangs there for the whole window)
      else f.vy = Math.min(f.vy, 260);
      if (a.fx === 'stance') { if (a.t >= OM.counterWin) { a.fx = 'whiff'; a.phase = 'end'; a.t = 0; } return true; }
      if (a.t >= (f.ground ? OM.whiffLag : OM.whiffAir)) f.action = null;
      return true;
    } },
  // ...and out of the smoke behind them: THOUSAND YEARS OF PAIN - he crouches, hands clasped in a seal, and drives both
  // index fingers straight up into their backside. They go FLYING (with a smoke trail and a yelp of text).
  omWeaveHit: { name: 'Thousand Years of Pain', startup: 0.22, active: 0.08, endlag: 0.4, noPush: true, airHover: true,
    hitboxes: [{ x: 30, y: -34, r: 32, dmg: 10, base: 560, growth: 2.4, angle: 70 }],
    wind: pose({ lean: 0.35, bob: -28, legA: [0.95, 1.35], legB: [-0.75, 0.95], armA: [0.95, -1.55], armB: [0.9, -1.6] }),    // (crouched, hands clasped in a seal)
    strike: pose({ lean: 0.5, bob: -22, legA: [0.95, 1.1], legB: [-0.85, 0.5], armA: [2.05, -0.05], armB: [2.0, 0.02] }),     // (both fingers driven UP)
    fire(f) { sfx.whoosh(true); },
    onHit(f, t, a) {
      a.poked = t; a.pokeT = 0;
      painTexts.push({ x: t.x, y: t.y - 150, t: 1.1, max: 1.1, text: 'THOUSAND YEARS OF PAIN!', big: true });
      burst(t.x - f.face * 10, t.y - 34, ['#ffffff', '#ffd23f', '#ff8a1a'], 26, -Math.PI / 2 + f.face * 0.4, 0.9, 620, { grav: 0 });
      ring(t.x - f.face * 10, t.y - 34); shake = Math.max(shake, 14); hitstop = Math.max(hitstop, 0.12); sfx.slam();
    },
    step(f, a, dt) {
      const v = a.omTgt;
      if (a.phase === 'startup') {                                    // (the seal: a glint between his hands, and he stays tucked in behind them)
        if (v && !v.dead && !(v.respawnTimer > 0)) {
          f.x = approach(f.x, v.x - f.face * 40, 1300 * dt);
          if (!f.ground) { f.y = approach(f.y, v.y, 1300 * dt); f.vy = 0; }   // (they jumped/leapt: he hangs right behind them)
        }
        if (realRandom() < dt * 40) burst(f.x + f.face * 16, f.y - 52, ['#ffffff', '#ffe28a'], 1, 0, Math.PI, 90, { grav: 0 });
      }
      if (a.poked && (a.pokeT += dt) < 0.6 && realRandom() < dt * 30) {   // (the smoke trail off them as they fly)
        const t = a.poked; omSmoke(t.x, t.y - 30, 1, 6, 6);
      }
      return false;
    } },
};
OLDMAN_MOVES.sideRanged = OLDMAN_MOVES.omSentai;
// ---- THE OLD MAN'S COMEBACK: MAX POWER KAMEHAMEHA ----
// Knocked out on his LAST stock with a FULL meter (once a match) - whichever way he went out: he doesn't go. The match stops
// and he hangs right THERE, where he was knocked out, bulks up to MAX POWER and charges a Kamehameha over "My limitations can
// go straight to hell" (2:21 - 2:34) - and on the SCREAM it goes off, aimed at WHOEVER KNOCKED HIM OUT (or, if they're gone,
// the nearest opponent): a huge beam - as thick as the floor is from Ruins' top platform - from his hands right out past the
// KO lines, locked in the moment it fires. The match comes back to life just before it fires: Z vanish through it or
// PERFECT BLOCK it - anyone else is carried off and blasted away. Then he's left out there and has to make it back himself
// (every Z vanish refilled).
const OM_CB = { src: 'sounds/battle/oldman-comeback.wav', vol: 1.0, len: 13.0, chargeT: 2.4, fire: 5.2, beamT: 2.8, free: 0.6,
                h: (STAGE.y - (265 - 40)) * 1.25, near: 0.5, flare: 240, margin: 150, maxLen: 3200,   // (h: floor to past Ruins' top platform, +25%)
                grow: 4200, every: 0.1, invuln: 1.0,
                carry: 650,                                             // (how fast it carries whoever it's caught; shieldDmg: a held shield breaks in it - only a PERFECT BLOCK stops it)
                tick: { dmg: 1.2, base: 120, growth: 0, angle: 10, noStop: true, ultHit: true, shieldDmg: 14 },
                final: { dmg: 12, base: 950, growth: 7, angle: 30, ultFinal: true, ultHit: true, xray: 'RIBS' } };
function playOmSong(f) {
  stopOmSong(f);
  if (!soundOn) return null;
  let el; try { el = new Audio(OM_CB.src); } catch (e) { return null; }
  el.preload = 'auto'; el.volume = clamp(OM_CB.vol * settings.master * settings.music * 1.6, 0, 1);
  el.play().catch(() => {});
  const h = { el, at: performance.now() }; f.omSong = h;
  return h;
}
function stopOmSong(f, fade = 0) {
  const h = f && f.omSong; if (!h) return; f.omSong = null;
  const el = h.el; if (!el) return;
  if (!fade) { try { el.pause(); } catch (e) {} return; }
  const v0 = el.volume, t0 = performance.now(), ms = fade * 1000;
  const step = () => { const k = 1 - (performance.now() - t0) / ms; if (k <= 0) { try { el.pause(); } catch (e) {} return; } el.volume = Math.max(0, v0 * k); requestAnimationFrame(step); }; step();
}
function startOmComeback(f) {
  f.omCbUsed = true; f.ult = 0; f.ultPower = 1;
  const M = OM_CB.margin, x0 = clamp(f.x, BLAST.left + M, BLAST.right - M), y0 = clamp(f.y, BLAST.top + M, BLAST.bottom - M);   // (right where he went out)
  let by = f.lastHitBy; if (by && by.minion && by.owner) by = by.owner;
  Object.assign(f, { respawnTimer: 0, shielding: false, vx: 0, vy: 0, x: x0, y: y0, ground: false, onPlatform: null });
  f.invuln = Math.max(f.invuln || 0, 1);
  f.action = { type: 'omKameCb', t: 0, T: 0, freeze: true, ev: new Set(), look0: f.look, safe: new Set(), caught: new Set(), tickT: 0, x0, y0, foe: by,
               cam: { x: x0, y: y0 - 60, z: 1.2, speed: 3 } };
  omAimAt(f, f.action, 99);
  ultBanner = { t: 1.6, title: 'COMEBACK', name: 'MAX POWER KAMEHAMEHA', color: '#8fe3ff', who: f };
  burst(x0, y0 - 50, ['#ffffff', '#8fe3ff', '#cfe8ff'], 40, 0, Math.PI, 700, { grav: 0 }); ring(x0, y0 - 50);
  shake = Math.max(shake, 14); sfx.huge ? sfx.huge() : sfx.slam();
  playOmSong(f);
}
// who he's aiming at: whoever knocked him out (if they're still in it), otherwise the nearest opponent
function omTarget(f, a) {
  const ok = o => o && o !== f && fighters.includes(o) && !o.minion && !o.out && o.respawnTimer <= 0 && !allies(f, o);
  if (ok(a.foe)) return a.foe;
  let best = null, bd = Infinity;
  for (const o of fighters) if (ok(o)) { const d = Math.hypot(o.x - f.x, o.y - f.y); if (d < bd) { bd = d; best = o; } }
  return best;
}
// turn the aim toward the target (at most `rate` radians a second - 99 = snap)
function omAimAt(f, a, rate, dt = 1) {
  const t = omTarget(f, a), hx = f.x, hy = f.y - 50 * ((f.look && f.look.scale) || 1);
  const want = t ? Math.atan2((t.y - hurtH(t) / 2) - hy, t.x - hx) : Math.atan2(STAGE.y - 100 - hy, (stageL() + stageR()) / 2 - hx);
  if (a.ang === undefined || rate >= 99) a.ang = want;
  else { let d = want - a.ang; d = Math.atan2(Math.sin(d), Math.cos(d)); a.ang += clamp(d, -rate * dt, rate * dt); }
  f.face = Math.cos(a.ang) >= 0 ? 1 : -1;
}
const OM_P = {
  flex: pose({ lean: -0.18, bob: -10, legA: [0.5, 0.9], legB: [-0.4, 0.8], armA: [0.35, -1.6], armB: [-0.35, -1.6] }),
  cup: pose({ lean: -0.1, bob: -10, legA: [0.5, 0.9], legB: [-0.4, 0.8], armA: [-0.7, -1.5], armB: [-0.6, -1.6] }),
};
// his arms thrust out along the aim (0 = straight down, PI/2 = straight ahead, PI = straight up)
const omAimPose = a => { const arm = Math.PI / 2 + Math.atan2(-Math.sin(a.ang), Math.abs(Math.cos(a.ang)));   // (up = PI, ahead = PI/2, down = 0)
  return pose({ lean: 0.2, bob: -10, legA: [0.6, 0.8], legB: [-0.7, 0.4], armA: [arm, 0], armB: [arm - 0.12, 0.05] }); };
// the beam's half-thickness this far along it (it flares out from his hands to full size)
const omBeamHalf = d => OM_CB.h / 2 * lerp(OM_CB.near, 1, clamp(d / OM_CB.flare, 0, 1));
function stepOmKameCb(f, a, dt) {
  const C = OM_CB;
  a.T += dt;
  { const h = f.omSong; if (h && h.el && !h.el.paused && !netActive()) { const ct = h.el.currentTime; if (ct > 0.05 && Math.abs(ct - a.T) < 0.6) a.T = ct; } }   // (offline: locked to the song)
  const T = a.T, ev = k => (a.ev.has(k) ? false : (a.ev.add(k), true));
  f.vx = 0; f.vy = 0; f.ground = false; f.invuln = Math.max(f.invuln || 0, 0.2);
  f.x = a.x0; f.y = a.y0;                                                    // (he hangs right where he went out)
  const sc = f.look.scale || 1;
  const bulk = clamp((T - 0.2) / 1.6, 0, 1);                                 // MAX POWER: he bulks right up
  if (bulk > 0) f.look = { ...a.look0, scale: (a.look0.scale || 1) * (1 + (OM_MAX.scale - 1) * bulk), muscle: bulk > 0.3, roshiMax: bulk > 0.3 };
  a.freeze = T < C.fire - C.free;
  const endT = C.fire + C.beamT, t = omTarget(f, a);
  const frame = (pad, zMax) => { const xs = [f.x, t ? t.x : f.x], ys = [f.y - 50, t ? t.y - 50 : f.y - 50];
    return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2,
             z: clamp(Math.min(W / (Math.max(...xs) - Math.min(...xs) + pad), H / (Math.max(...ys) - Math.min(...ys) + pad * 0.7)), 0.42, zMax), speed: 3 }; };
  if (T < C.fire) omAimAt(f, a, 99, dt);                                   // (it aims while he charges - once it fires, it's LOCKED)
  a.hx = f.x + Math.cos(a.ang) * 26 * sc; a.hy = f.y - 50 * sc + Math.sin(a.ang) * 26 * sc;   // (his hands, out along the aim)
  if (T < C.chargeT) {                                                       // POWERING UP
    a.pose = pose({ ...OM_P.flex, lean: OM_P.flex.lean + Math.sin(T * 60) * 0.02 * bulk });
    a.cam = { x: f.x, y: f.y - 50, z: 1.4 - 0.2 * bulk, speed: 3 };
    shake = Math.max(shake, 3 + 10 * bulk);
    if (Math.random() < dt * (10 + 30 * bulk)) auraWaves.push({ x: f.x, y: f.y - 50, t: 0, dur: 0.4, max: 70 + 90 * bulk, color: Math.random() < 0.5 ? '#ffffff' : '#8fe3ff' });
    if (Math.random() < dt * 30 * bulk) particles.push({ x: f.x + (Math.random() - 0.5) * 160, y: f.y + 20, vx: 0, vy: -200 - Math.random() * 400, life: 0.5, max: 0.5, size: 3 + Math.random() * 3, color: Math.random() < 0.5 ? '#ffffff' : '#cfe8ff', type: 'bit', grav: 0 });
    if (Math.random() < dt * 12 * bulk) bolt(f.x + (Math.random() - 0.5) * 60, f.y - Math.random() * 110, Math.random() * Math.PI * 2, 40, 0.08, '#8fe3ff');
    if (T > 1.4 && ev('max')) { painTexts.push({ x: f.x, y: f.y - 180, t: 1.0, max: 1.0, text: 'MAX POWER!', big: true, ult: true }); ring(f.x, f.y - 60); ring(f.x, f.y - 90); sfx.clash(true); }
  } else if (T < C.fire) {                                                   // KA... ME... HA... ME...: the ball grows in his cupped hands
    const k = clamp((T - C.chargeT) / (C.fire - C.chargeT), 0, 1);
    a.pose = OM_P.cup; a.ball = 6 + 40 * k;
    a.cam = frame(700, 1.0);
    shake = Math.max(shake, 2 + 10 * k);
    const bx = f.x - f.face * 18, by = f.y - 48 * sc;
    if (Math.random() < dt * (30 + 80 * k)) { const ang = Math.random() * Math.PI * 2, d = 60 + Math.random() * 60;
      particles.push({ x: bx + Math.cos(ang) * d, y: by + Math.sin(ang) * d, vx: -Math.cos(ang) * d * 5, vy: -Math.sin(ang) * d * 5, life: 0.2, max: 0.2, size: 2, color: '#cfe8ff', type: 'bit', grav: 0 }); }
    if (Math.random() < dt * 14 * k) bolt(bx, by, Math.random() * Math.PI * 2, 20 + 30 * k, 0.06, '#ffffff');
    a.bx = bx; a.by = by;
  } else if (T < endT) {                                                     // THE SCREAM - and it goes off, straight at them
    a.pose = omAimPose(a); a.ball = 0;
    a.cam = frame(900, 0.9);
    if (ev('fire')) {
      a.beam = { len: 0 }; shake = Math.max(shake, 30); hitstop = Math.max(hitstop, 0.06); sfx.beam(1); sfx.huge ? sfx.huge() : sfx.slam();
      painTexts.push({ x: f.x, y: f.y - 150, t: 1.2, max: 1.2, text: 'KAMEHAMEHA!', big: true, ult: true });
      impactFrame = Math.max(impactFrame, 0.08); impactAt = { x: a.hx, y: a.hy, ang: a.ang, all: true, focus: true };
    }
    a.beam.len = Math.min(C.maxLen, a.beam.len + C.grow * dt);
    shake = Math.max(shake, 12);
    const dx = Math.cos(a.ang), dy = Math.sin(a.ang);
    if (STAGE.y > a.hy && Math.random() < dt * 40) {                         // (where it tears across the floor)
      const along = (STAGE.y - a.hy) / (dy || 1e-6);
      if (dy > 0.05 && along > 0 && along < a.beam.len) { const x = a.hx + dx * along + (Math.random() - 0.5) * 200; if (x > STAGE.x && x < STAGE.x + STAGE.w) { dust(x, STAGE.y, 3, 2); burst(x, STAGE.y - 4, ['#ffffff', '#8fe3ff', '#806b5a'], 3, -Math.PI / 2, 1.2, 600, { grav: 700 }); } }
    }
    const last = T >= endT - 0.35 && ev('final');
    // CAUGHT: once it's got hold of someone it doesn't let go - they're dragged into the middle of it and carried along,
    // taking every tick, right up to the last blast (they can't fall out of it, land out of it, or be carried off early)
    for (const o of a.caught) {
      const oa = o.action;
      if (!fighters.includes(o) || o.dead || o.out || o.respawnTimer > 0 || !oa || oa.type !== 'hitstun' || a.ev.has('final')) { a.caught.delete(o); continue; }
      const px = o.x - a.hx, py = (o.y - hurtH(o) / 2) - a.hy, off = py * dx - px * dy;         // (how far off the beam's middle line: + = below it)
      const pull = clamp(-off * 6, -500, 500);
      o.vx = dx * C.carry - dy * pull; o.vy = dy * C.carry + dx * pull;
      o.x = clamp(o.x, BLAST.left + 90, BLAST.right - 90); o.y = Math.max(o.y, BLAST.top + 170);
      if (o.x < STAGE.x || o.x > STAGE.x + STAGE.w) o.y = Math.min(o.y, BLAST.bottom - 90);
      oa.dur = Math.max(oa.dur, oa.t + C.every + 0.15); oa.locked = true;
    }
    a.tickT -= dt;
    if (a.tickT <= 0 || last) {
      a.tickT = C.every;
      const deg = Math.atan2(-dy, Math.abs(dx)) * 180 / Math.PI, dir = Math.sign(dx) || f.face;
      ultHitCtx = true;
      for (const o of fighters) {
        if (o === f || allies(f, o) || o.respawnTimer > 0 || o.out || o.halo > 0 || o.dead || o.poofT > 0 || a.safe.has(o)) continue;
        const px = o.x - a.hx, py = (o.y - hurtH(o) / 2) - a.hy, along = px * dx + py * dy, perp = Math.abs(px * dy - py * dx);
        if (!a.caught.has(o) && (along < -40 || along > a.beam.len || perp > omBeamHalf(along) + Math.max(o.w, hurtH(o)) / 2)) continue;
        if (isIntangible(o)) { o.dodgedFlash = 0.35; continue; }                                    // (Z vanished through it)
        const pf0 = o.parryFlash || 0;
        applyHit(o, last ? { ...C.final, angle: clamp(deg, -60, 80) } : { ...C.tick, angle: deg }, dir, f.ultPower || 1, o.x, o.y - 50, { by: f });
        if ((o.parryFlash || 0) > Math.max(0.5, pf0)) { a.safe.add(o); continue; }                // (PERFECT BLOCKED: safe from it)
        if (!last && o.action && o.action.type === 'hitstun') { a.caught.add(o); o.vx = dx * C.carry; o.vy = dy * C.carry; o.action.locked = true; o.action.dur = Math.max(o.action.dur, o.action.t + C.every + 0.15); }   // (GOT them - see CAUGHT)
      }
      ultHitCtx = false;
    }
  } else {                                                                   // DONE: and he's left out there - make it back!
    f.look = a.look0; a.freeze = false; f.action = null; a.beam = null;
    f.invuln = Math.max(f.invuln || 0, C.invuln);
    f.dodgeCount = 0; f.dodgeRecover = 0; f.airJumps = AIR_JUMPS; f.airDodges = AIR_DODGES; f.upSpecialUsed = false; f.flyUsed = false;   // (EVERY Z vanish back, his jump and his recovery)
    painTexts.push({ x: f.x, y: f.y - 140, t: 0.9, max: 0.9, text: 'FULL Z VANISHES', big: false });
    const h = f.omSong; if (h && h.el) h.el.addEventListener('ended', () => { if (f.omSong === h) f.omSong = null; }, { once: true });   // (the song plays out)
    return;
  }
}
// the ball in his hands, and the BEAM itself (world space, over the stage)
function drawOmCb() {
  for (const f of fighters) {
    const a = f.action; if (!a || a.type !== 'omKameCb') continue;
    ctx.save();
    if (a.ball > 0 && a.bx !== undefined) {
      const r = a.ball * (1 + 0.06 * Math.sin(time * 40)), g = ctx.createRadialGradient(a.bx, a.by, 0, a.bx, a.by, r * 1.8);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, 'rgba(200,240,255,0.95)'); g.addColorStop(0.7, 'rgba(90,190,255,0.5)'); g.addColorStop(1, 'rgba(60,150,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(a.bx, a.by, r * 1.8, 0, Math.PI * 2); ctx.fill();
    }
    if (a.beam && a.beam.len > 0) {                                   // THE BEAM: out of his hands along the aim, flaring to full size
      const C = OM_CB, L = a.beam.len, H2 = C.h / 2, F = C.flare;
      ctx.translate(a.hx, a.hy); ctx.rotate(a.ang);
      const layer = (k, col, wob) => {
        const w = Math.sin(time * 50 + k * 7) * wob, n = H2 * C.near * k, full = H2 * k;
        ctx.fillStyle = col; ctx.beginPath();
        ctx.moveTo(0, -n); ctx.quadraticCurveTo(F * 0.5, -full - w, Math.min(L, F), -full - w);
        ctx.lineTo(L, -full + w); ctx.lineTo(L, full - w); ctx.lineTo(Math.min(L, F), full + w);
        ctx.quadraticCurveTo(F * 0.5, full + w, 0, n); ctx.closePath(); ctx.fill();
      };
      ctx.globalAlpha = 0.5; layer(1.06, '#3aa0ff', 8);
      ctx.globalAlpha = 0.8; layer(0.92, '#7fd8ff', 6);
      ctx.globalAlpha = 0.9; layer(0.7, '#cfefff', 4);
      ctx.globalAlpha = 1; layer(0.42, '#ffffff', 3);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 120);         // (the blast at his hands)
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(140,220,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 120, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}
// a hit lands on him while he's in the WEAVE COUNTER stance: it misses, and he's round their other side, striking
// A soft puff of SMOKE (the ninja log swap): n round grey clouds spread over R px that swell, drift up and fade
function omSmoke(x, y, n, R, r0 = 16) {
  for (let i = 0; i < n; i++) {
    const ang = realRandom() * Math.PI * 2, d = realRandom() * R, life = 0.35 + realRandom() * 0.3;
    particles.push({ type: 'smoke', x: x + Math.cos(ang) * d, y: y + Math.sin(ang) * d * 0.8, vx: Math.cos(ang) * (60 + realRandom() * 140),
                     vy: Math.sin(ang) * (40 + realRandom() * 100) - 40, r: r0 * (0.7 + realRandom() * 0.6), life, max: life });
  }
}
function omWeave(t, src, hx) {
  const a = t.action;
  if (!a || a.type !== 'attack' || !a.move || !a.move.omCounter || a.fx !== 'stance' || a.t < OM.counterFrom) return false;
  const by = src.fighter || src.by || (src.shot && src.shot.owner);
  // COUNTERED - and everyone can see it: the hit lands on a LOG, in a big puff of smoke, the whole fight freezes for a beat
  const ox = t.x, oy = t.y, sc = (t.look && t.look.scale) || 1;
  omSmoke(ox, oy - 50 * sc, 11, 34, 14);
  ring(ox, oy - 50); ring(ox, oy - 50);
  omLogs.push({ x: ox, y: oy - 50 * sc, vx: (Math.sign(ox - (hx ?? ox)) || -t.face) * 60, vy: -260, rot: 0.4, vr: 7 * (Math.random() < 0.5 ? -1 : 1), floor: oy - 9, t: 0 });
  painTexts.push({ x: ox, y: oy - 140, t: 0.9, max: 0.9, text: 'COUNTER!', big: true });
  hitstop = Math.max(hitstop, 0.18); shake = Math.max(shake, 10); sfx.vanish(0.9); sfx.parry && sfx.parry();
  // whoever did it, HOWEVER far away they are (a shot, a beam...) - but not out of the middle of an ultimate or a cutscene
  const busy = by && ((ult && ult.user === by) || (by.action && (by.action.freeze || /Ult$|Cb$|Cut$|^ult|^cruelSun$|^hakai$|^reaperGod$/.test(by.action.type))));
  const tgt = by && by !== t && fighters.includes(by) && !(by.respawnTimer > 0) && !by.dead && !busy ? by : null;
  if (tgt) {
    const side = Math.sign(t.x - tgt.x) || -tgt.face;               // (which side of them he's on now)
    t.x = tgt.x - side * 44; t.y = tgt.y; t.ground = tgt.ground; t.vx = 0; t.vy = 0;   // ...right BEHIND them
    if (tgt.ground && !tgt.onPlatform && !wideFloor()) t.x = clamp(t.x, STAGE.x + 10, STAGE.x + STAGE.w - 10);
    t.face = side; tgt.vx = 0; if (!tgt.ground) tgt.vy = Math.min(tgt.vy, 0);   // (and their move stops DEAD - they're caught, frozen
    tgt.action = { type: 'hitstun', t: 0, dur: 0.38 };               //  for the poke: no dashing or sliding out of it)
    t.action = { type: 'attack', key: 'omWeaveHit', move: t.moveset.omWeaveHit || OLDMAN_MOVES.omWeaveHit, btn: 'spc', phase: 'startup', t: 0,
                 charge: 0, mult: 1, hit: new Set(), air: !t.ground, started: time, omTgt: tgt };
    omSmoke(t.x - t.face * 10, t.y - 50, 5, 20, 10);   // (he pops out of smoke)
    t.airJumps = AIR_JUMPS; t.upSpecialUsed = false; t.fastFall = false; t.onPlatform = tgt.ground ? tgt.onPlatform : null;   // (it can take him way out over nothing: his jump and his recovery are back)
  } else {
    t.x += (Math.sign(t.x - (hx ?? t.x)) || -t.face) * 110; t.action = null;   // (nobody close to get behind: he just slips it)
  }
  t.invuln = Math.max(t.invuln || 0, 0.45);
  return true;
}
// THE OLD MAN at MAX POWER (his transformation, his ultimate and his comeback): a third bigger, a body of bulging muscle,
// the shirt GONE - bare-chested, just the baggy pants and a white sash (from the reference)
const OM_MAX = { scale: 1.32, power: 1.4, speed: 1.05, dmg: 1.2 };   // (dmg: +20% DAMAGE on top, with no extra knockback - see applyHit)
const omMaxLook = l => l._max || (l._max = { ...l, muscle: true, roshiMax: true, scale: (l.scale || 1) * OM_MAX.scale });
const omMaxNow = p => !!(p && p.look && p.look.roshi && (p.transformed || (typeof ult !== 'undefined' && ult && ult.user === p) || (p.action && p.action.type === 'omKameCb')));
// THE WHITE-BROWED MASTER (from the reference): snow-white hair pulled up into a TOP-KNOT with a wooden pin through it and
// falling long down his back, long white EYEBROWS that droop past his face and flick up at the tips, a long straight white
// BEARD with two thin moustache strands hanging below it. (His clothes - white robe, black vest with gold trim, black
// trousers - see drawRoshiClothes.)
const OM_CLOTH = { robe: '#f2ecdc', robeD: '#d2c8ae', vest: '#1d1b21', vestD: '#121115', gold: '#dcb85e', goldD: '#a7863a',
                   pants: '#232028', pantsD: '#16141a', shoe: '#0e0d10', sash: '#f6f2e6', hair: '#f7f7f4', hairD: '#c9c9c2', pin: '#8a5a2b' };
function drawRoshiGear(head, shoulder, hip, f, max) {
  const C = OM_CLOTH, sway = Math.sin(time * 3) * 1.4, sway2 = Math.sin(time * 2.3 + 1) * 1.6;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // the long hair down his back (from the back of the head, past his shoulders)
  ctx.fillStyle = C.hair; ctx.strokeStyle = C.hairD; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(head.x - f * 5, head.y - 9);
  ctx.quadraticCurveTo(head.x - f * 13, head.y + 2, head.x - f * 11 + sway2, head.y + 26);
  ctx.lineTo(head.x - f * 7 + sway2, head.y + 25);
  ctx.quadraticCurveTo(head.x - f * 7, head.y + 6, head.x - f * 2, head.y - 3); ctx.closePath(); ctx.fill(); ctx.stroke();
  // the hair over his head, combed straight back
  ctx.beginPath(); ctx.arc(head.x - f * 0.5, head.y - 1, 12.6, Math.PI * 1.0, Math.PI * 2.0); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(head.x + f * 11.5, head.y - 3); ctx.lineTo(head.x + f * 6, head.y - 7); ctx.lineTo(head.x - f * 12, head.y - 2); ctx.lineTo(head.x - f * 12.5, head.y - 6); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = C.hairD; ctx.lineWidth = 0.9;                       // (comb lines)
  for (const k of [-0.5, 0.1, 0.6]) { ctx.beginPath(); ctx.moveTo(head.x + f * (8 - k * 4), head.y - 9 + k * 3); ctx.quadraticCurveTo(head.x - f * 2, head.y - 13 + k * 3, head.x - f * 11, head.y - 4 + k * 2); ctx.stroke(); }
  // the TOP-KNOT, and the wooden hairpin through it
  const kx = head.x - f * 1, ky = head.y - 15;
  ctx.fillStyle = C.hair; ctx.strokeStyle = C.hairD; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.ellipse(kx, ky + 1, 5.5, 3.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(kx, ky - 3.5, 4.2, 4.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(kx, ky - 3.5, 2.2, 0.3, 2.6); ctx.stroke();
  ctx.strokeStyle = C.pin; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(kx - f * 13, ky - 1); ctx.lineTo(kx + f * 12, ky - 5); ctx.stroke();
  ctx.fillStyle = C.pin; ctx.beginPath(); ctx.moveTo(kx + f * 12, ky - 6.2); ctx.lineTo(kx + f * 16, ky - 5.6); ctx.lineTo(kx + f * 12, ky - 3.8); ctx.closePath(); ctx.fill();   // (its point)
  // a narrow, stern EYE under the brow
  ctx.strokeStyle = '#2a1e16'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(head.x + f * 4.5, head.y - 2.5); ctx.lineTo(head.x + f * 9, head.y - 3.4); ctx.stroke();
  // the long white BEARD - straight down his chest
  const bl = max ? 0.6 : 1;                                            // (shorter at MAX POWER: the chest shows)
  ctx.fillStyle = C.hair; ctx.strokeStyle = C.hairD; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(head.x + f * 1, head.y + 4);
  ctx.quadraticCurveTo(head.x + f * 1, head.y + 30 * bl, head.x + f * 5 + sway, head.y + 46 * bl);
  ctx.quadraticCurveTo(head.x + f * 9 + sway, head.y + 30 * bl, head.x + f * 12, head.y + 6); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = C.hairD; ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.moveTo(head.x + f * 6, head.y + 9); ctx.quadraticCurveTo(head.x + f * 6, head.y + 26 * bl, head.x + f * 5.5 + sway, head.y + 40 * bl); ctx.stroke();
  // the MOUSTACHE - two thin strands hanging down either side, longer than the beard
  ctx.strokeStyle = C.hair; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(head.x + f * 11, head.y + 3); ctx.quadraticCurveTo(head.x + f * 15, head.y + 10, head.x + f * 13 + sway2, head.y + 52 * bl); ctx.stroke();
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(head.x + f * 6, head.y + 3); ctx.quadraticCurveTo(head.x + f * 2, head.y + 12, head.x + f * 1 + sway, head.y + 50 * bl); ctx.stroke();
  ctx.fillStyle = C.hair; ctx.beginPath(); ctx.ellipse(head.x + f * 9, head.y + 3.5, 5, 2, 0, 0, Math.PI * 2); ctx.fill();
  // the long white EYEBROWS: thick over the eye, drooping out past his face, the tips flicking up
  const brow = (x0, y0, x1, y1, x2, y2, w) => { ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x1, y1, x2, y2); ctx.stroke(); };
  ctx.strokeStyle = C.hair;
  brow(head.x + f * 1, head.y - 6, head.x + f * 10, head.y - 8.5, head.x + f * 16, head.y - 3, 3.4);
  brow(head.x + f * 15.5, head.y - 3.2, head.x + f * 19, head.y - 1, head.x + f * 20.5, head.y - 6, 1.8);   // (the flick)
  ctx.strokeStyle = C.hairD; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(head.x + f * 3, head.y - 6.4); ctx.quadraticCurveTo(head.x + f * 10, head.y - 8.2, head.x + f * 15, head.y - 4); ctx.stroke();
  ctx.restore();
}
// his clothes, over his (skin-coloured) body: black baggy trousers and slippers, a long WHITE ROBE, and over it a BLACK
// VEST edged in GOLD, a white sash at his waist. (MAX POWER: shirtless, the trousers and sash only.)
function drawRoshiClothes(hip, shoulder, pz, f, max) {
  const C = OM_CLOTH;
  const leg = L => { const [th, bend] = L; const mid = { x: hip.x + Math.sin(th) * LEG_UP * f, y: hip.y + Math.cos(th) * LEG_UP };
    const a2 = th - bend; return { mid, end: { x: mid.x + Math.sin(a2) * LEG_LOW * f, y: mid.y + Math.cos(a2) * LEG_LOW } }; };
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  [[pz.legB, C.pantsD], [pz.legA, C.pants]].forEach(([L, col]) => {
    const g = leg(L), kx = lerp(g.mid.x, g.end.x, 0.72), ky = lerp(g.mid.y, g.end.y, 0.72);
    ctx.strokeStyle = col; ctx.lineWidth = 14;                         // BAGGY black trousers, gathered at the ankle
    ctx.beginPath(); ctx.moveTo(hip.x, hip.y); ctx.lineTo(g.mid.x, g.mid.y); ctx.lineTo(kx, ky); ctx.stroke();
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(kx, ky, 8.5, 5.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = C.robe; ctx.lineWidth = 3;                       // (white leg wrap at the ankle)
    ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(lerp(kx, g.end.x, 0.5), lerp(ky, g.end.y, 0.5)); ctx.stroke();
    ctx.strokeStyle = C.shoe; ctx.lineWidth = 8;                       // black kung fu slipper
    ctx.beginPath(); ctx.moveTo(lerp(kx, g.end.x, 0.5), lerp(ky, g.end.y, 0.5)); ctx.lineTo(g.end.x, g.end.y); ctx.lineTo(g.end.x + f * 6, g.end.y + 1); ctx.stroke();
  });
  const ux = (shoulder.x - hip.x) / TORSO, uy = (shoulder.y - hip.y) / TORSO, nx = -uy, ny = ux;
  const P = (t, w, down = 0) => ({ x: lerp(hip.x, shoulder.x, t) + nx * w * f - ux * down, y: lerp(hip.y, shoulder.y, t) + ny * w * f - uy * down });   // (w > 0: his FRONT)
  const poly = pts => { ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); for (const q of pts.slice(1)) ctx.lineTo(q.x, q.y); ctx.closePath(); };
  const sash = () => {                                                  // the white sash, its ends hanging down in front
    const bx = hip.x + ux * 4, by = hip.y + uy * 4;
    ctx.strokeStyle = C.sash; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(bx - nx * 11, by - ny * 11); ctx.lineTo(bx + nx * 11, by + ny * 11); ctx.stroke();
    ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(bx + f * 4, by + 2); ctx.lineTo(bx + f * 7, by + 15); ctx.moveTo(bx + f * 2, by + 2); ctx.lineTo(bx - f * 1, by + 14); ctx.stroke();
  };
  if (max) {                                                            // MAX POWER: no shirt - a HUGE chest
    const Q = (t, w) => ({ x: lerp(hip.x, shoulder.x, t) + nx * w, y: lerp(hip.y, shoulder.y, t) + ny * w });
    const pts = [Q(1.1, -22), Q(1.1, 22), Q(0.6, 17), Q(0.05, 10), Q(0.05, -10), Q(0.6, -17)];
    ctx.fillStyle = '#e8c49a'; ctx.strokeStyle = '#a8784c'; ctx.lineWidth = 1.6; poly(pts); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 1.4;
    for (const sd of [-1, 1]) { const a0 = Q(0.97, sd * 1), a1 = Q(0.72, sd * 16), c0 = Q(0.66, sd * 4);
      ctx.beginPath(); ctx.moveTo(a0.x, a0.y); ctx.quadraticCurveTo(c0.x, c0.y, a1.x, a1.y); ctx.stroke(); }
    const m0 = Q(0.66, 0), m1 = Q(0.12, 0); ctx.beginPath(); ctx.moveTo(m0.x, m0.y); ctx.lineTo(m1.x, m1.y); ctx.stroke();
    for (const t of [0.52, 0.38, 0.24]) { const l = Q(t, -6), r = Q(t, 6); ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.lineTo(r.x, r.y); ctx.stroke(); }
    sash(); ctx.restore(); return;
  }
  // the WHITE ROBE: shoulders down to his knees, flaring at the hem
  ctx.fillStyle = C.robe; ctx.strokeStyle = C.robeD; ctx.lineWidth = 1.2;
  poly([P(1, -8), P(1, 8), P(0.3, 10), P(0, 13, 15), P(0, -13, 15), P(0.3, -11)]); ctx.fill(); ctx.stroke();
  // the BLACK VEST over it - open down the front (a strip of white robe shows), to just past his hips
  ctx.fillStyle = C.vest; poly([P(1.02, -10), P(1.02, 4), P(0.55, 5), P(0, 7, 10), P(0, -14, 10)]); ctx.fill();
  ctx.fillStyle = C.vestD; poly([P(1.02, -10), P(1.02, -6), P(0, -10, 10), P(0, -14, 10)]); ctx.fill();   // (shade down his back)
  // its GOLD trim down the open front edge and round the hem - scalloped
  const e0 = P(1.02, 4), e1 = P(0.55, 5), e2 = P(0, 7, 10), h0 = P(0, -14, 10);
  ctx.strokeStyle = C.gold; ctx.lineWidth = 3.2;
  ctx.beginPath(); ctx.moveTo(e0.x, e0.y); ctx.lineTo(e1.x, e1.y); ctx.lineTo(e2.x, e2.y); ctx.lineTo(h0.x, h0.y); ctx.stroke();
  ctx.strokeStyle = C.goldD; ctx.lineWidth = 0.9;
  for (let k = 0.1; k < 1; k += 0.18) { const q = { x: lerp(e0.x, e2.x, k), y: lerp(e0.y, e2.y, k) }; ctx.beginPath(); ctx.arc(q.x, q.y, 1.5, 0, Math.PI); ctx.stroke(); }
  // the robe's high white collar
  ctx.strokeStyle = C.robe; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(shoulder.x - nx * 4, shoulder.y - ny * 4 - 1); ctx.lineTo(shoulder.x + nx * 4, shoulder.y + ny * 4 - 1); ctx.stroke();
  sash();
  ctx.restore();
}
// a wide WHITE SLEEVE over the arm, down to just past the elbow (hand and wrist bare)
function drawRoshiSleeve(shoulder, arm, f, far) {
  const [th, bend] = arm, mid = { x: shoulder.x + Math.sin(th) * 16 * f, y: shoulder.y + Math.cos(th) * 16 };
  const a2 = th - bend, end = { x: mid.x + Math.sin(a2) * 15 * f, y: mid.y + Math.cos(a2) * 15 };
  const cx = lerp(mid.x, end.x, 0.55), cy = lerp(mid.y, end.y, 0.55);
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = far ? OM_CLOTH.robeD : OM_CLOTH.robe; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(shoulder.x, shoulder.y); ctx.lineTo(mid.x, mid.y); ctx.lineTo(cx, cy); ctx.stroke();
  ctx.fillStyle = ctx.strokeStyle; ctx.beginPath(); ctx.arc(cx, cy, 7.5, 0, Math.PI * 2); ctx.fill();   // (the wide cuff)
  ctx.restore();
}

const CHARACTERS = {
  COLBY: {
    moves: COLBY_MOVES,
    stats: { runSpeed: 690, airSpeed: 560, jumpVel: 1220, doubleJumpVel: 1100, weight: 0.83 },   // (0.95 -> 0.83: easier to knock out)
    look: {
      body: '#e6dcc4',        // ROCK LEE'S jumpsuit (see drawLee) - in an IVORY white (warmer than his hair / his WHITE skin, so they stay apart)
      headColor: '#c98f5f',   // his face: TAN SKIN (his old red head + white hair is the CLASSIC alt)
      lee: true,              // Rock Lee's leg warmers, sandals, belt and holster
      longHair: '#6b4426',    // long BROWN hair, swept back
      sandal: '#5c3b26',      // brown leather sandals (the alt skins keep Lee's blue ones)
      timeStop: true,         // builds a TIME meter by landing hits (down K with a full meter = Time Stop - scythe or not)
      bleed: true,            // scythe hits stack BLEED on them (see BLEED)
      weapon: 'scythe',       // his own weapon (Colten's is the greatsword) - see WEAPONS
      scythe3d: true,
      // Stance from Colby's sketch: wide bowed legs, scythe resting across his shoulders behind his
      // head. Front hand reaches up to grip the shaft above his front shoulder, the shaft rises
      // forward past his head, and the big blade hangs down behind him.
      idle: pose({ lean: 0.04, bob: -7, legA: [0.72, 0.45], legB: [-0.58, 0.05],
                   sc: { gx: 15, gy: -21, pitch: 3.6, yaw: 0.3, n: [0, 0, -1], hands: 2, hb: 32 } }),
      // Running, jumping and kicking: same shoulder carry, held with the back hand only
      // (front arm is free for balance and kicks)
      carry: { gx: 15, gy: -21, pitch: 3.6, yaw: 0.3, n: [0, 0, -1], hands: 'B', hb: 32 },
      // Grabbing/throwing: scythe slung diagonally across his back, hands free
      stow: { gx: -6, gy: 22, pitch: 2.25, yaw: -0.7, n: [0, 0, -1], hands: 0 },
    },
    // his own throws (see COLBY'S THROWS): REAPER'S RUN both ways, STORM CYCLONE (up), THUNDER KNEE
    // (his old up throw, REAPER'S HARVEST, is still in the code - swap 'skySpin' back to 'harvest' to bring it back)
    throwKinds: { forward: 'neckRun', back: 'neckRunBack', up: 'skySpin', down: 'thunderKnee' },
  },
  LANCE: {
    moves: LANCE_MOVES,
    // Faster than Colby everywhere (run, air, jumps), a bit lighter
    stats: { runSpeed: 650, airSpeed: 550, jumpVel: 1270, doubleJumpVel: 1180, weight: 0.86 },   // (0.93 -> 0.86: easier to launch) (base form is SLOW: Super Saiyan gets him back to ~770 / 650)
    look: {
      body: '#2a6fd1',        // blue
      bowl: '#f2c94c',        // blonde bowl cut
      oneArm: true,           // lost his other arm (Future Gohan)
      ki: '#9be7ff',          // ki / beam color
      aura: true,             // flickering aura when powering up / flying
      flyDash: true,          // double-tap a direction = Fly Dash
      auraShield: true,       // blocking = his aura flares up around him (no bubble)
      trackDash: true,        // physical attacks start with a tiny dash toward a nearby opponent
      transformAura: '#ffd23f',  // Super Saiyan: golden aura
      ssjHair: '#ffe066',        // ...and layered golden Super Saiyan hair (Ultra Instinct: his bowl cut, white)
      kiMark: true,              // passive: ki hits MARK them -> his next Z vanish teleports behind them
      airDodges: 5,              // (the same as everyone now: 6 with the +1)
      // GOKU-STYLE GI: orange top and pants, blue undershirt, blue sash belt, blue boots (no tail any more)
      gi: { main: '#f2761e', dark: '#c4560f', blue: '#1f45b0' },
      // Last-stand stance (Future Gohan vs the androids): very wide and low, front knee bent deep,
      // back leg stretched far behind, chest pushed forward, his one fist chambered tight at the hip.
      idle: pose({ lean: 0.06, bob: -20, legA: [1.3, 1.05], legB: [-1.0, 0.12], armA: [-0.95, -2.35] }),
    },
  },
  STICKMAN: { moves: STICKMAN_MOVES, stats: {}, look: {} },
  HAILIE: {
    moves: HAILIE_MOVES,
    // extremely LIGHT (easy to launch) - but she hits hard (CHAR_POWER) - quick, jumps a touch higher, and one more jump
    stats: { runSpeed: 730, airSpeed: 610, jumpVel: 1310, doubleJumpVel: 1190, weight: 0.7 },
    look: { body: HL.red, hellcat: true, ki: '#7fd8ff', extraJump: 1, transformAura: '#ff3a1a', idle: H_POSE.idle },
  },
  COLTEN: {
    moves: COLTEN_MOVES,
    // THE KNIGHT: slow on his feet, in plate armor - heavy, hard to launch, and every swing hits like a truck
    stats: { runSpeed: 620, airSpeed: 520, jumpVel: 1300, doubleJumpVel: 1200, weight: 0.82 },   // (weight 1.0 -> 0.82: flies a good 20% further - he was too hard to kill)   // (JUMP PACK: higher jumps - 1170 / 1050 before)   // (weight 1.1 -> 1.0: he was far too hard to launch)   // (faster than he was - he hits a bit softer for it)   // (KOs around 225% - his armor no longer saves him past 100%, see COLTEN_ARMOR)
    look: {
      body: '#2e9a3e',          // SALAMANDERS GREEN power armour
      astartes: { green: '#2e9a3e', light: '#55c763', dark: '#1d6b28', black: '#151515', gold: '#c98f4a', red: '#c4271f' },   // (gold = the BRONZE of the chest eagle)
      scale: 1.15,              // an ASTARTES: a head taller and broader than a man   // ASTARTES POWER ARMOUR - see drawAstartesArmor
      chainsword: true,         // his sword is a CHAINSWORD now (see drawChainsword)
      bolter: true,             // ...and a BOLTER in his other hand (neutral K)
      stormShield: true,        // block = a rectangular STORM SHIELD
      rollDodge: true,          // his Z vanish is a combat ROLL (even in the air)
      heavyGait: true,          // a stiff, heavy power-armour walk - but snappy
      jumpPack: true,           // flames out of his jump pack when he's going up
      extraJump: 1,             // ...and the JUMP PACK gives him one more jump in the air
      headColor: '#3fae49',     // (his head stays his own green - no helmet)
      foreSpikes: '#6b4423',    // brown hair, spiked up only at the forehead
      glasses: true,            // rectangle reading glasses
      greatsword: true,         // the huge sword (drawn in his front hand, angle from the pose's "sw")
      weapon: 'sword',          // his own weapon (Colby's is the scythe) - see WEAPONS
      auraArmor: false,         // (his old aura armor - replaced by the 1-hit HYPER ARMOR while transformed: see COLTEN_ARMOR)
      escanorForm: false,       // (his old buff transformation - cut: it doesn't fit the power armour)
      transformAura: '#7dffb0',
      // BATTLE-READY stance: low and wide, leaning into it, both hands on the hilt down at his front hip and the
      // greatsword angled up and forward across him - ready to cut
      idle: pose({ lean: 0.16, bob: -14, legA: [0.85, 0.75], legB: [-0.75, 0.3], armA: [0.3, -0.85], armB: [0.2, -1.0], sw: 2.62 }),
    },
  },
  SEVON: {
    moves: SEVON_MOVES,
    // The flame samurai: quick on his feet, average weight - and the ODM gear gets him wherever he needs to be
    stats: { runSpeed: 661, airSpeed: 542, jumpVel: 1230, doubleJumpVel: 1110, weight: 0.97 },   // (720 / 590 -> 10% slower - and see SEVON_PACE)   (648 / 531 -> 661 / 542: +2% speed)   // (1.0 -> 0.97: a bit easier to launch)
    look: {
      body: '#2b2226',          // the corps uniform: near-black (his non-Ranger skins - see drawSlayer)
      slayer: true,             // white belt, gold buttons, FLAME LEG WRAPS and sandals (see drawSlayer)
      headColor: '#f2c8a2',     // (a face, not a black head: the uniform's dark)
      haori: true,              // Rengoku's white haori with the flame hem (see drawHaori)
      flameHair: true,          // ginger haircut with orange tips (see drawFlameHair)
      greatsword: true,         // (the sword system: drawn in his hands, two-handed grip)...
      katana: true,             // ...but it's a KATANA (see drawKatana)
      dualKatana: true,         // ...TWO of them: the second in his back hand (see swordHoldB)
      odm: true,                // ODM gear on his hips + the grapple (see ODM)
      fireHits: true,           // his hits burst into flames
      totalConc: true,          // down K = TOTAL CONCENTRATION (see TC)
      transformAura: '#ff7a1a',
      // samurai stance: wide and low, the katana held up in both hands, pointing at them
      idle: pose({ lean: 0.1, bob: -9, legA: [0.78, 0.5], legB: [-0.62, 0.1], armA: [0.6, -0.7], armB: [0.5, -0.8], sw: 2.2 }),   // (chudan: hands low in front of his navel, tip at their eyes)
    },
    transformName: 'FLAME HASHIRA',
  },
  COLBALIAS: {
    moves: COLBALIAS_MOVES,
    // The final boss: as fast as Lance on the ground, faster in the air, and sturdier than Colby
    stats: { runSpeed: 860, airSpeed: 700, jumpVel: 1270, doubleJumpVel: 1170, weight: 1.06 },   // (faster than anyone - he hits softest)
    look: {
      body: '#4b4549',          // MADARA'S CLOTHES: dark grey (see drawMadara) - under red Uchiha armour
      headColor: '#7a0b0b',     // his head: blood crimson (Colby's red, gone dark)
      madara: true,             // Madara's battle armour, shin wraps and sandals
      longHair: '#e3e1f0',      // long silver silk, a touch of lilac in it
      demonEyes: true,          // glowing red eyes (SAGE MODE: the toad eyes + orange markings)
      sage: true,               // his transformation is SAGE MODE (see SAGE)
      smoke: true,              // cigarette (like the Boss and Mr. Red)
      bossAura: '#ff1a1a',      // a dark red aura that never goes out
      demonMeter: true,         // D-E-M-O-N meter
      doubleUlt: true,          // TWO meter bars, normal controls: a full bar = I transforms; transformed = I ultimate (uses that bar)
      airDodges: 7,             // 7 Z vanishes in the air (his clones cost dots, so he gets more)
      groundDodges: 6,          // 6 dodges on the ground before he tires
      glassJaw: true,           // takes the MOST base knockback in the game (see GLASS_JAW)
      transformAura: '#ff9a2a',  // (Sage Mode: an orange aura)
      // Colby's bowed-leg stance, but no scythe: one hand at his mouth with the cigarette, the other hanging loose
      idle: pose({ lean: 0.06, bob: -7, legA: [0.72, 0.45], legB: [-0.58, 0.05], armA: [1.15, -1.9], armB: [-0.15, -0.35] }),
    },
    // his own throws (see COLBALIAS'S THROWS): VOLLEYBALL SPIKE both ways, GERMAN SUPLEX + clone stomps, and the
    // up throw chucks them into the sky - the highest in the game, but it never launches them out the top
    throwKinds: { forward: 'volleySpike', back: 'volleySpike', up: 'up', down: 'suplexStomp' },
    throwStats: {
      up: { dmg: 6, base: 1700, growth: 0, angle: 90, sky: true },
    },
    transformName: 'SAGE MODE',
  },
  HUNTER: {
    moves: HUNTER_MOVES,
    // The biggest, heaviest fighter: slowest on his feet, hardest to launch - and he only gets bigger
    stats: { runSpeed: 567, airSpeed: 473, jumpVel: 1110, doubleJumpVel: 990, weight: 1.04 },   // (545 / 455 -> +4% - still the SLOWEST in the game; each rage form: +0.8%)
    look: {
      body: '#e2a882',          // skin
      muscle: true,             // the huge frame
      scale: 1.2,               // THE BIGGEST in the game (Captain Heel is 1.12) - and the Legendary forms grow him more
      longHair: '#121212',      // a black, shaggy mane
      hunter: true,             // gold championship belt (ruby), big gold bracers, white gi pants, boots (see drawHunterGear)
      rage: true,               // the RAGE meter + his Super Saiyan forms (see HUNTER_RAGE / HUNTER_FORMS)
      chainGrab: true,          // U while holding = the next link of his chain grab
      flight: true,             // FLIGHT: double-tap BLOCK in the air, the same as Lance's (see LANCE_FLIGHT)
      airDodges: 3,             // only 3 Z vanishes - the price for all that armor (+1 per rage form: 6 at Legendary 3)
      ki: '#4dff6a',            // green ki
                                // (no weapon - his hands are enough; drawSledge is kept for later)
      grows: true,              // transformed: bigger still (see HUNTER_SIZE)
      transformAura: '#ff6a1a',
      idle: HUNTER_IDLE,
    },
    transformName: 'BERSERKER',
  },
  AIDEN: {
    moves: AIDEN_MOVES,
    // The heavyweight: low jumps, but very hard to launch
    stats: { runSpeed: 660, airSpeed: 530, jumpVel: 1150, doubleJumpVel: 1020, weight: 1.16 },   // (600 / 480 -> 630 / 504 -> 660 / 530: +5% twice - he felt stubby chasing the ult ball)   // (1.22 -> 1.18 -> 1.12 -> 1.09 -> back up to 1.16: a bit harder to knock out - HYPE still builds his resistance back up)
    look: {
      body: '#e8e2cf',        // bone white: he's a SKELETON now (a pirate skeleton, same build)
      detail: '#8f8670',
      skeleton: true,         // ribcage + spine instead of a solid torso, skull face, bony limbs
      pirateHat: true,        // black tricorne pirate hat with a gold trim and a skull & crossbones
      eyepatchColor: '#141414',
      fourArms: true,         // Machamp: two pairs of arms
      muscle: true,           // huge frame (big V-shaped ribcage, long arms)
      eyepatch: true,         // black eyepatch
      beard: '#141414',       // a big black BLACKBEARD beard (with two braids)
      flameBelt: true,        // Incineroar's belt of fire
      scale: 1.12,            // a bigger guy than the others (drawn and hit 12% bigger)
      fireHits: true,         // his hits burst into flames
      heavyHits: true,        // hits like a truck: longer hit freeze + bigger screen shake
      hype: true,             // HYPE meter: weaker at base, TAUNT to power back up (see HYPE)
      spd: true,              // 360 + grab = Spinning Piledriver command grab
      transformAura: '#ff6a1a',
      // Hunched wrestler's stance: knees bent wide, upper arms up in a grappling guard, lower fists flexed at his sides
      idle: INF_IDLE,
    },
    grab: { reachX: 76, reachR: 48, startup: 0.04, whiffLag: 0.24 },    // four arms = a faster, longer, bigger grab (kept ahead of the new default grab)
    // forward = RKO, back = Giant Swing, up = Spinning Piledriver, down = Body Slam + Elbow Drop
    throwKinds: { forward: 'rko', back: 'rko', up: 'piledriver', down: 'giantSwing' },   // (forward AND back = the YARRKO, down = the Giant Swing)
    transformName: 'CAGE MATCH',
  },
  FLAMEKING: {
    moves: FLAMEKING_MOVES,
    // the pro hero: solid on his feet, a touch heavy - everything he throws is on fire
    stats: { runSpeed: 660, airSpeed: 550, jumpVel: 1210, doubleJumpVel: 1090, weight: 1.0 },
    look: {
      body: '#1f2747', headColor: '#dcae88',   // the RONIN outfit in his own navy + fire colours (see drawRoninSuit - his old hero suit is still there: take fkRonin out to bring it back, with headColor '#f6f6f6')
      fkRonin: { ...RONIN_C, robe: '#efe7d6', robeD: '#b8ac94', fold: '#998c74', under: '#1f2747', edge: '#ffb02e', edgeD: '#9c5410', sash: '#e2551a', sashD: '#8a2a0a', hak: '#2a3768', hakD: '#1a2346', pleat: '#0d1228',
                 wrap: '#c9b795', wrapD: '#8f7d5c', boot: '#12162a', sheath: '#141a36', eye: '#ff5a1a' },
      extraJump: 1, heatRises: true,          // HEAT RISES (passive): one more air jump than everyone - it bursts out of a column of fire
      flameKing: true,                        // ...wreathed in REAL fire: his mane, beard, shoulders, fists (see fkFire / fkAmbient)
      fireHits: true, ki: '#ff7a1a', transformAura: '#ff5a1a',
      idle: pose({ lean: 0.08, bob: -8, legA: [0.65, 0.45], legB: [-0.55, 0.1], armA: [0.9, -1.3], armB: [0.5, -1.5] }),
    },
  },
  OLDMAN: {
    moves: OLDMAN_MOVES,
    // the old master: SMALL and light (easy to launch) - but the fastest hands in the game
    stats: { runSpeed: 760, airSpeed: 610, jumpVel: 1250, doubleJumpVel: 1140, weight: 0.84 },
    look: {
      body: '#e8c49a', headColor: '#e8c49a',  // SKIN all over (his clothes are drawn on top - see drawRoshiClothes)
      airDodges: 6,                           // one more Z vanish in the air than everyone else
      roshi: true,                            // the white-browed master: top-knot, long brows and beard, white robe + black vest (see drawRoshiGear)
      scale: 0.88,                            // a bit SMALLER than everyone else
      ki: '#8fe3ff', transformAura: '#8fe3ff',
      idle: OM_STANCE,                         // REINA's karate stance: low and wide, lead hand open and out, rear fist chambered
    },
  },
};
// LANCE JR: Lance's son from an alternate timeline - his father's kit and build for now (see 36-lance-jr.js), but with BOTH arms
CHARACTERS.LANCEJR = {
  moves: { ...LANCE_MOVES },
  stats: { ...CHARACTERS.LANCE.stats },
  look: { ...CHARACTERS.LANCE.look, oneArm: false, bowl: undefined, gi: undefined, ki: '#ffe066',
    jrHair: '#cf4a24',        // red-ginger curtains (Super Saiyan: they lift into gold layers - see drawJrSsjHair)
    jrFit: { jacket: '#5546bd', jacketD: '#33297a', tank: '#17171c', pants: '#33333d', pantsD: '#222229', boot: '#f0bc2c', bootD: '#b5861a', strap: '#4fb3c9', buckle: '#e0452c', steel: '#c9d2dc' },
    idle: pose({ lean: 0.05, bob: -8, legA: [0.6, 0.45], legB: [-0.55, 0.12], armA: [0.75, -1.35], armB: [0.25, -1.75] }) },
};
const CHAR_NAMES = Object.keys(CHARACTERS);
// ALT SKINS (Smash-style): one alternate look per fighter, picked with the SKIN button on your card on the select
// screen. Only the LOOK changes - same moves, same stats. (lookFor() merges the alt over the fighter's normal look.)
// Lance's other gi: dark blue-green, with a light green belt (on his purple skins and his dark blue one)
const LANCE_TEAL_GI = { main: '#1d5c63', dark: '#123e44', blue: '#8fe38a' };
const CHAR_ALTS = {
  LANCE:     [{ name: 'PURPLE', swatch: '#7b3fd1', look: { body: '#7b3fd1', gi: LANCE_TEAL_GI } },
              { name: 'PURPLE CLASSIC', swatch: '#9b5ae8', look: { body: '#7b3fd1', gi: { main: '#f2761e', dark: '#c4560f', blue: '#5a2aa8' } } }],   // (the old orange gi)
  SEVON:     { name: 'BLUE RANGER', swatch: '#1f55d6', look: { body: '#1f55d6', haori: false, flameHair: false, ranger: true, headColor: undefined } },
  COLBY:     [{ name: 'WHITE', swatch: '#ececec', look: { body: '#ececec', headColor: '#ececec', longHair: '#f2f2f2', sandal: '#2f4fa8' } }, { name: 'GREEN', swatch: '#2ef06a', look: { body: '#2ef06a', headColor: '#2ef06a', longHair: '#f2f2f2', sandal: '#2f4fa8' } },
              { name: 'RED', swatch: '#c4271f', look: { body: '#c4271f', headColor: '#c4271f', longHair: '#f2f2f2', sandal: '#2f4fa8' } }],   // (the other alts keep their old red/white head + white hair)   // (RED: his old all-red look, still in Lee's gear)   // (GREEN: bright)
  COLBALIAS: [{ name: 'BLACK', swatch: '#161616', look: { body: '#161616', headColor: '#161616', madara: '#2e2e2e' } },
              { name: 'ALL WHITE', swatch: '#f6f6f6', look: { body: '#f6f6f6', headColor: '#f6f6f6', madara: '#dcdcdc', longHair: '#ffffff', bossAura: '#f2f2f2', transformAura: '#ffffff' } }],
  HUNTER:    [{ name: 'YELLOW', swatch: '#f2c230', look: { body: '#f2c230' } }, { name: 'RED', swatch: '#c4271f', look: { body: '#c4271f' } }],
  // COLTEN: the SALAMANDERS ASTARTES HELM on (his normal look has no helmet)
  COLTEN:    [{ name: 'HELMED', swatch: '#2e9a3e', look: { astartesHelm: true, glasses: false, foreSpikes: '' } },
              // OTHER LEGIONS (no helmet - the helm is Salamanders only)
              { name: 'BLOOD ANGELS', swatch: '#a8161c', look: { body: '#a8161c', astartes: { green: '#a8161c', light: '#d8343a', dark: '#6a0c10', black: '#151515', gold: '#d8a838', red: '#151515' } } },
              { name: 'ULTRAMARINES', swatch: '#1f4fb0', look: { body: '#1f4fb0', astartes: { green: '#1f4fb0', light: '#4f86e8', dark: '#132f6e', black: '#151515', gold: '#d8a838', red: '#f2f2f2' } } },
              { name: 'DARK ANGELS', swatch: '#14502a', look: { body: '#14502a', astartes: { green: '#14502a', light: '#2f7a44', dark: '#0a2c16', black: '#151515', gold: '#d8c08a', red: '#d8c08a' } } },
              { name: 'SPACE WOLVES', swatch: '#6f8299', look: { body: '#6f8299', astartes: { green: '#6f8299', light: '#9bb0c6', dark: '#45566a', black: '#151515', gold: '#d8a838', red: '#e8c048' } } }],
  HAILIE:    [{ name: 'VOID', swatch: '#6a2ad8', look: { body: '#6a2ad8', portal: '#b06aff' } },          // (each one's portals match)
              { name: 'ICE', swatch: '#2ab0e8', look: { body: '#2ab0e8', portal: '#7fe8ff' } },
              { name: 'GOLD', swatch: '#e8b23a', look: { body: '#e8b23a', portal: '#ffd23f' } }],
  AIDEN:     { name: 'BLACK BONES', swatch: '#1e1e1e', look: { body: '#1e1e1e', detail: '#6b6b6b', eyepatchColor: '#f4f4f4', beard: '#3a3a3a',
                                                             hat: { main: '#f2f2f2', fold: '#dadada', pipe: '#141414', emblem: '#141414' } } },
};
// + a DARK (or, for very dark fighters, LIGHT) version of every colour - the shade a second player on the same fighter used
// to be drawn in, now pickable too
const twinShade = b => { const n = parseInt(b.slice(1), 16), lum = ((n >> 16) + ((n >> 8) & 255) + (n & 255)) / 3; return lum < 60 ? shade(b, 2.4) : shade(b, 0.55); };
for (const ch of Object.keys(CHARACTERS)) {
  const body = CHARACTERS[ch].look && CHARACTERS[ch].look.body; if (!body) continue;
  if (CHARACTERS[ch].look.astartes) continue;                     // (COLTEN: his legion skins ARE his alternate colours)
  const A0 = CHAR_ALTS[ch] ? (Array.isArray(CHAR_ALTS[ch]) ? CHAR_ALTS[ch] : [CHAR_ALTS[ch]]) : [];
  const word = c => twinShade(c) === shade(c, 0.55) ? 'DARK' : 'LIGHT';
  const extra = [{ name: word(body), swatch: twinShade(body), look: { body: twinShade(body) } }];
  for (const A of A0) if (A.look && A.look.body) extra.push({ name: word(A.look.body) + ' ' + A.name, swatch: twinShade(A.look.body), look: { ...A.look, body: twinShade(A.look.body) } });
  CHAR_ALTS[ch] = [...A0, ...extra];
}
for (const A of CHAR_ALTS.SEVON) if (!A.look.ranger && (A.name === 'DARK' || A.name === 'LIGHT')) Object.assign(A, { name: 'MIDNIGHT', swatch: '#1c2540', look: { body: '#1c2540' } });   // (SEVON: the corps uniform in navy)
for (const A of CHAR_ALTS.LANCE) if (A.name === 'DARK') A.look.gi = LANCE_TEAL_GI;   // (the dark blue skin wears it too)
// COLBY: his DARK skin keeps the old red head + white hair - and his old default look is its own skin now, CLASSIC (added
// last, so nobody's saved skin number moves)
for (const A of CHAR_ALTS.COLBY) if (A.name === 'DARK') Object.assign(A.look, { headColor: '#c4271f', longHair: '#f2f2f2', sandal: '#2f4fa8' });
for (const [name, c, trim] of [['RED RANGER', '#d8262c'], ['PINK RANGER', '#e85aa6'], ['GREEN RANGER', '#2fae4a'], ['YELLOW RANGER', '#f2c21a'], ['WHITE RANGER', '#f4f4f0', '#d9a531']])
  CHAR_ALTS.SEVON.push({ name, swatch: c, look: { body: c, haori: false, flameHair: false, ranger: true, headColor: undefined, ...(trim ? { rangerTrim: trim } : {}) } });   // (white on white would vanish: the WHITE RANGER's trim is gold)
CHAR_ALTS.COLBY.push({ name: 'CLASSIC', swatch: '#c4271f', look: { headColor: '#c4271f', longHair: '#f2f2f2', sandal: '#2f4fa8' } });   // (the red head and white hair, in the ivory jumpsuit)
CHAR_ALTS.FLAMEKING.push({ name: 'ASHEN RONIN', swatch: '#ddd5c3', look: { body: '#34323d', headColor: '#dcae88', fkRonin: true } });   // (a wandering swordsman - see drawRoninSuit; added last, so saved skin numbers don't move)
// ...and EVERY one of his alternate colours wears that outfit now (his normal look does too - see CHARACTERS.FLAMEKING), each in its own colours.
// (no set of its own here = the trousers and undershirt are dyed to match the skin's colour)
const FK_RONIN_COLS = {
  LIGHT: { robe: '#f5f1e6', robeD: '#c3bca8', fold: '#a39c88', edge: '#e2b340', edgeD: '#8a661a', sash: '#e0a52e', sashD: '#8f6212', hak: '#3f57b4', hakD: '#2a3b82', pleat: '#141d46', boot: '#18204a', sheath: '#141b40', wrap: '#cfd6ea', wrapD: '#8f9abd', eye: '#4fc3ff' },
};
for (const A of CHAR_ALTS.FLAMEKING) {
  if (A.look.fkRonin) continue;
  const b = A.look.body;
  A.look = { headColor: '#dcae88', ...A.look, fkRonin: { ...RONIN_C, under: b, hak: shade(b, 0.85), hakD: shade(b, 0.55), pleat: shade(b, 0.3), ...(FK_RONIN_COLS[A.name] || {}) } };
}
{ const L = CHAR_ALTS.LANCE, d = L.find(A => A.name === 'DARK');      // ...and the dark blue skin in the CLASSIC orange gi, as its own skin
  if (d) L.push({ name: 'DARK CLASSIC', swatch: shade(d.swatch, 1.25), look: { body: d.look.body, gi: { ...CHARACTERS.LANCE.look.gi } } }); }
for (const A of CHAR_ALTS.LANCE) if (A.name === 'DARK CLASSIC') A.look.antennae = true;   // (his dark BLUE skin in the orange gi: a Namekian's two antennae, like Piccolo's - see drawAntennae)
// ...and two with real SKIN: the orange gi and a purple gi on flesh-coloured arms, hands and face (added last, so saved skin numbers don't move)
CHAR_ALTS.LANCE.push({ name: 'ORANGE GI', swatch: '#f2761e', look: { body: '#e3b088', gi: { ...CHARACTERS.LANCE.look.gi } } },
                     { name: 'PURPLE GI', swatch: '#7b3fd1', look: { body: '#e3b088', ki: '#5cf07a', gi: { main: '#7b3fd1', dark: '#55279a', blue: '#8fe38a' } } });   // (purple gi: GREEN ki, light green sash, undershirt + boots)
// COLBALIAS: MORE DARK SKINS - other universes' versions of him. BONUS BOSS ONLY: they're never on the select screen (the
// Colbalias you play looks the way you picked) - only his clones from other universes wear them (see THE MULTIVERSE).
// demonEyes as a colour = his eyes burn in that colour instead of red.
const COLB_BOSS_SKINS = [];
for (const [name, body, head, armor, hair, aura, eyes, tAura] of [
  ['BLOOD MOON',  '#1a0d0f', '#3a0508', '#5e0a0e', '#141012', '#b00018', '#ff2a2a', '#ff5a3a'],
  ['VOID WALKER', '#140f22', '#2a1650', '#3d1f6e', '#0e0a18', '#8a3cff', '#c06aff', '#c08aff'],
  ['ABYSSAL',     '#0b1820', '#0d3340', '#12424f', '#0a1418', '#1ad6c8', '#3affea', '#7affef'],
  ['HELLFIRE',    '#151212', '#2a1208', '#3a1a0c', '#ff7a1a', '#ff6a00', '#ffb02e', '#ffd04a'],
  ['TOXIN',       '#0f1a0c', '#1d3a12', '#24451a', '#0d140a', '#5aff3a', '#9aff3a', '#c0ff6a'],
  ['ECLIPSE',     '#0c0c10', '#0c0c10', '#1e1e26', '#d8c890', '#ffd23f', '#ffd23f', '#fff2a8']])
  COLB_BOSS_SKINS.push({ name, swatch: armor, look: { body, headColor: head, madara: armor, longHair: hair, bossAura: aura, demonEyes: eyes, transformAura: tAura } });
// THE MULTIVERSE: the BONUS BOSS's clones come from other universes - every one in a different one of his skins (his
// normal look, his pickable skins and the boss-only ones above). Not the one he has on himself. (Skin numbers past his
// pickable ones are the boss-only skins.) colbVariant(f) = the next one for f's clones: a fresh shuffle of
// the lot, dealt out one by one (so a whole handful in a row are all different), reshuffled when it runs out.
// colbVariantLook(f, k) = skin number k's look, dressed as a clone (no cigarette, no aura, no meter).
function colbVariantList(f) { const n = altList('COLBALIAS').length + COLB_BOSS_SKINS.length, mine = (f && f.alt) | 0, out = []; for (let i = 0; i <= n; i++) if (i !== mine) out.push(i); return out; }
function colbVariant(f) {
  if (!f.colbDeck || !f.colbDeck.length) {
    const d = colbVariantList(f);
    for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
    f.colbDeck = d;
  }
  return f.colbDeck.pop();
}
const colbVarLooks = {};
function colbVariantLook(k) {
  const n = altList('COLBALIAS').length, base = k > n ? { ...CHARACTERS.COLBALIAS.look, ...COLB_BOSS_SKINS[k - n - 1].look } : lookFor('COLBALIAS', k);
  return colbVarLooks[k] || (colbVarLooks[k] = { ...base, bossAura: null, smoke: false, demonMeter: false, doubleUlt: false, glassJaw: false });
}
// (the clone ult + the comeback: the k-th clone's skin, the same every time it's drawn)
function colbVariantAt(f, k) { const L = colbVariantList(f); return L[((k % L.length) + L.length) % L.length]; }
const altLooks = {};
const altList = ch => { const a = CHAR_ALTS[ch]; return !a ? [] : Array.isArray(a) ? a : [a]; };   // (a fighter can have SEVERAL alt skins)
function lookFor(ch, alt) {
  if (ch === 'BROLY') return BROLY_CARD;                          // (the tag team bonus boss, on the menus - see 41-tag-arcade.js)
  if (!alt && typeof R10_ALT !== 'undefined' && R10_ALT.on && R10_ALT[ch]) alt = R10_ALT[ch];   // (a video can dress someone in one of their skins)
  const c = CHARACTERS[ch], A = altList(ch)[(alt | 0) - 1];
  if (!alt || !A) return c.look || {};
  const key = ch + ':' + alt;
  return altLooks[key] || (altLooks[key] = { ...c.look, ...A.look });
}

// ---------------- CHARGEABLE FIRST JAB (everyone - Falcon Punch style) ----------------
// Hold the first hit of your neutral J (or Colby's bare-handed first punch). Let go quickly = the normal
// fast jab that starts your combo. Hold it past `min` seconds = it becomes a huge power hit: you
// explode forward and it hits HARD (still multiplied by how long you charged). Ends the combo.
function addPowerJab(m, dmg) {
  m.charge = true;
  m.chargedHit = { min: 0.25, lunge: 560,
    hitboxes: m.hitboxes.map(h => ({ ...h, x: h.x + 8, r: h.r + 8, dmg, base: 470, growth: 7, angle: 38, xray: undefined })) };
}
for (const name of CHAR_NAMES) if (name !== 'LANCEJR' && !CHARACTERS[name].moves.jab.cloneStrike) addPowerJab(CHARACTERS[name].moves.jab, name === 'LANCE' ? 9 : 11);   // Lance hits softer (Colbalias's clone string has no power jab)
addPowerJab(LANCE_MOVES.str1, 9);        // (LANCE: his kick string's first hit)
addPowerJab(HAILIE_MOVES.str1, 11);      // (HAILIE: her Mishima string's electric uppercut)
addPowerJab(COLBY_PUNCHES.p1, 11);       // bare-handed: the first hit of the string (kick or punch) can be charged too
addPowerJab(AIDEN_MOVES.str1, 11);       // (AIDEN: the first punch of his four-arm rush - the hammers come mid-string now, so holding J there doesn't stall it)
AIDEN_MOVES.jab.charge = false; AIDEN_MOVES.jab.chargedHit = undefined;
for (const h of AIDEN_MOVES.str1.chargedHit.hitboxes) { h._truck = false; truckHit(h); }   // his power punch hits like a truck too
addPowerJab(COLBY_PUNCHES.k1, 11);

// ---------------- COLBY'S 3-HIT STRINGS MOVE FORWARD ----------------
// Every hit of his opening string (kicks AND bare-handed punches) steps him in toward them, so the
// combo carries across the stage instead of pushing them out of range.
for (const k of ['jab', 'jab2', 'jab3']) Object.assign(COLBY_MOVES[k], { lunge: k === 'jab3' ? 520 : 460, lungeFriction: 0.35 });
for (const k of ['punch1', 'punch2', 'punch3']) Object.assign(COLBY_PUNCHES[k], { lunge: k === 'punch3' ? 520 : 460, lungeFriction: 0.35 });
// ...and his punches reach a tad further
const _reachDone = new Set();       // (some moves are shared between keys - only stretch each hitbox once)
for (const k in COLBY_PUNCHES) for (const h of COLBY_PUNCHES[k].hitboxes || []) {
  if (_reachDone.has(h)) continue; _reachDone.add(h);
  if (Math.abs(h.x) > 15) h.x += Math.sign(h.x) * 16; h.r += 5;
}

