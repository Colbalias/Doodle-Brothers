// ---------------- TRANSFORM ----------------
// Full meter + I = transform (anywhere: ground or air). While transformed you hit 20% harder, move and
// attack 10% faster, glow with an aura, and the meter slowly drains. Press I again while transformed =
// your ultimate, using up whatever meter is left (right away = full-power finisher, late = weaker).
// Meter runs out = you power back down.
const TRANSFORM = { power: 1.2, speed: 1.1, drain: ULT_MAX / 14 };   // drain: full meter lasts ~14 seconds
CHARACTERS.OLDMAN.transformName = 'MAX POWER';                             // THE OLD MAN: bulks right up (see omMaxLook)
CHARACTERS.OLDMAN.transformStats = { power: OM_MAX.power, speed: OM_MAX.speed, drain: TRANSFORM.drain };
CHARACTERS.FLAMEKING.transformStats = { power: 1.35, speed: TRANSFORM.speed, drain: TRANSFORM.drain };   // FLAME KING: +35% (everyone else +20%) - and see fkTfStep   // (+40% damage)
// Some characters' transformations are tuned differently (Lance's Super Saiyan: less power, more speed)
const tfStats = f => (f.lanceForm && LANCE_FORMS[f.lanceForm]) || (f.ui ? UI_STATS : null) || (f.char && CHARACTERS[f.char] && CHARACTERS[f.char].transformStats) || TRANSFORM;
// BALANCE: per-fighter damage (round robin, Nov 2026: Colten 85% and Sevon 60% wins - both are meant to sit UNDER Colbalias)
const AIDEN_REACH = 1.12;   // CAPTAIN HEEL: every move's hitboxes 12% bigger (he felt stubby)
const CHAR_POWER = { COLTEN: 0.93, SEVON: 0.95, COLBY: 0.98, HAILIE: 1.06 };   // (COLBY: 0.9 -> 0.98, +8% - he dealt plenty of damage but needed foes at ~272% to KO them, and sat at 31%)   // (HAILIE: 1.18 -> 1.06 - she still hits harder than most, but she topped every round robin)   // (Aiden's old -8% is gone - he'd dropped to the bottom; HYPE already cuts his power when it's low)   (Colten: 0.883 -> 0.93 - he was down at 36%)
// COLTEN'S LOADOUTS: the power (damage AND knockback) of everything he does with that melee weapon picked - except his
// ultimates and comeback. Only the ones winning over half their matches are trimmed (Ult Ball round robin, Nov 2026).
const COLTEN_KIT = { chainsword: 0.9, axe: 0.88, psword: 1.1, fist: 0.95 };   // (Power Sword +10%: it only won 16%)
const COLTEN_ULTS = ['cOnePunch', 'cAirStrike', 'cruelSun'];
const coltenKit = f => f.char !== 'COLTEN' || (f.action && COLTEN_ULTS.includes(f.action.type)) ? 1 : (COLTEN_KIT[f.colMelee || 'chainsword'] || 1);
// DAMAGE ONLY (not knockback) per fighter - see applyHit
// FLAME KING'S BURNING RAGE: the more hurt he is, the harder he hits - +1% damage per 4% he's on, up to +50% (at 200%). DAMAGE only
const FK_RAGE = { per: 1 / 400, max: 0.5 };
const fkRage = f => f && f.char === 'FLAMEKING' && !f.minion ? 1 + Math.min(FK_RAGE.max, Math.max(0, f.damage || 0) * FK_RAGE.per) : 1;
const CHAR_DMG = { COLBY: 0.9, LANCE: 0.93, LANCEJR: 0.93, FLAMEKING: 0.82 };   // (FLAME KING: -18% - his +15% went with the rework - his new kit topped the round robin with it)   // (FLAME KING: +15% damage on everything - he was bottom of the round robin)   // (LANCE: -7% damage - he topped the 3-stock round robin)   // (Colby: -10% damage - he topped the round robin; his knockback's untouched)   // (Hailie: she hits HARD - she's made of glass)   // (Colby: -10%)
function powerOf(f) {
  if (!f) return 1;
  if (f.scyClone) return powerOf(f.owner) * SCY_CLONE.power;       // (Colby's scythe clone: it's there to set HIM up)
  if (f.mirror) return powerOf(f.owner);                           // (Colby's mirror hits with his power)
  if (f.strikeClone) return powerOf(f.owner);                    // his J-string clones hit with HIS power (it's his combo)
  if (f.minion) return ninjaLaw(f.owner).power * (f.owner && f.owner.transformed ? CLONE_RAGE.power : 1);   // clones: Inverse Ninja Law (+ rage)
  return (f.arcadeBoss ? ARCADE_BOSS.dealt : 1) * (f.chessAtk || 1) *          // (the arcade boss hits harder; DOODLE CHESS: the attacker's bonus)
         (f.transformed || f.lanceForm || f.ssg ? tfStats(f).power : 1) * (f.kaioken ? kaiokenLv(f).dealt : 1) *   // both stack (Lance: his form stays on)
         (f.hForm ? HUNTER_FORMS[f.hForm].power : 1) *                                // Hunter's rage forms
         (f.tc ? TC.dealt : 1) *                                                      // Sevon's TOTAL CONCENTRATION
         (f.furyT > 0 ? COLTEN_FURY.power : 1) *                                          // Colten's FURY
         (f.look && f.look.glassJaw ? GLASS_JAW.dmgBonus : 1) *                         // Colbalias: hits harder to make up for his glass jaw + debuffs
         (f.look && f.look.heavyHits ? 0.92 : 1) *                                     // Captain Heel: a touch less damage (he topped the CPU tournament)
         (CHAR_POWER[f.char] || 1) * coltenKit(f) *                                                    // per-fighter balance (see CHAR_POWER)
         (f.revenge > 0 ? 1 + f.revenge : 1) *                                        // Aiden's stored REVENGE power
         hypePower(f);                                                                // Aiden's HYPE (weaker at low hype)
}
function auraColor(f) { return f.ui ? UI.color : f.ssg ? SSG.color : (f.look && f.look.transformAura) || f.energy; }
// GOD SPEED (Colby transformed): every hit he lands zaps them with EXTRA lightning damage on top
// (zap = % added per hit; tiny rapid hits add tickZap instead)
const GOD_SPEED = { zap: 1.5, tickZap: 0.3, colors: ['#ffffff', '#7fd8ff', '#bfeaff'] };
const godSpeed = f => !!(f && f.transformed && f.look && f.look.godSpeed && !f.minion);
function godSpeedZap(f, t, h, hx, hy) {
  if (!godSpeed(f) || !t || t === f || t.respawnTimer > 0) return;
  const z = (h && h.noStop ? GOD_SPEED.tickZap : GOD_SPEED.zap) * (t.kaioken ? KAIOKEN.taken : 1);
  t.damage += z; if (!t.transformed) t.ult = Math.min(ULT_MAX, (t.ult || 0) + z * ULT_GAIN);
  if (t.minion && t.owner && t.owner.respawnTimer <= 0) t.owner.damage += z * cloneLink(t.owner, t);   // (clones pass it back to Colbalias - half of it)
  const n = h && h.noStop ? 1 : 3;
  for (let k = 0; k < n; k++) bolt(t.x + (Math.random() - 0.5) * 20, t.y - 30 - Math.random() * 50, Math.random() * Math.PI * 2, 30 + Math.random() * 40, 0.1, GOD_SPEED.colors[k % 3]);
  if (!(h && h.noStop)) burst(hx, hy, GOD_SPEED.colors, 8, 0, Math.PI, 420, { grav: 0 });
}
// the crackling GOD SPEED aura: little arcs of lightning jumping all over him
function drawGodSpeedArcs(p) {
  if (Math.random() < 0.55) bolt(p.x + (Math.random() - 0.5) * 34, p.y - 10 - Math.random() * 80, Math.random() * Math.PI * 2, 14 + Math.random() * 22, 0.05, GOD_SPEED.colors[(Math.random() * 3) | 0]);
  if (Math.random() < 0.08) bolt(p.x, p.y - 50, Math.random() * Math.PI * 2, 50 + Math.random() * 30, 0.06, '#ffffff');
}
function startTransform(f) {
  if (CHAR_ULT[f.char] && CHAR_ULT[f.char].oncePerStock && f.tfUsedStock && !f.minion) { f.ultBuf = 0; return; }   // (HUNTER: ONE transformation a stock - however the meter got full again)
  f.transformed = true; f.ultBuf = 0;
  if (CHAR_ULT[f.char] && CHAR_ULT[f.char].oncePerStock) f.tfUsedStock = true;   // (Hunter: that's his one transformation this stock)
  if (f.char === 'HAILIE') f.phaseDodges = 3;                     // (Hailie: three automatic phase-outs)
  // COLBALIAS: TWO BARS - he transforms on ONE bar (the top one): it drains like a normal meter, and the bar under it is kept
  if (f.look && f.look.doubleUlt) { f.tfFloor = (f.ult || 0) >= ULT_MAX ? ULT_MAX / 2 : 0; f.dodgeCount = 0; f.airDodges = AIR_DODGES; }   // (Colbalias: every Z vanish back as he transforms)
  heelSay(f, 'roar');                                        // (Captain Heel roars as the cage drops)
  f.baseStats = f.stats;
  f.stats = { ...f.stats, runSpeed: f.stats.runSpeed * tfStats(f).speed, airSpeed: f.stats.airSpeed * tfStats(f).speed };
  ultBanner = { t: 1.0, title: 'TRANSFORM', name: CHARACTERS[f.char].transformName || 'POWER UP', color: f.color, who: f };
  hitstop = Math.max(hitstop, 0.25);
  impactFrame = 0.08; impactAt = { x: f.x, y: f.y - 50, ang: 0, all: true, focus: true };
  shake = Math.max(shake, 12);
  ring(f.x, f.y - 45);
  burst(f.x, f.y - 45, [auraColor(f), '#ffffff'], 46, 0, Math.PI, 800, { grav: 0 });
  for (let k = 0; k < 4; k++) bolt(f.x, f.y - 50, Math.random() * Math.PI * 2, 70, 0.12, auraColor(f));
  sfx.parry(); sfx.beam(0.6);
  if (f.char === 'COLTEN') {                       // COLTEN: FOR THE EMPEROR! - with a FULL rifle (it kept whatever was left from last time: sometimes nothing)
    f.sRounds = SNIPER50.rounds; if (f.action && (f.action.type === 'cReload' || f.action.reloadNext)) f.action = null;
    coltenEmperor(f);
  }
  if (f.char === 'COLBY' && !f.minion) summonScytheClone(f);   // COLBY: a clone of him with the scythe fights beside him (see THE SCYTHE CLONE)
  if (f.char === 'AIDEN') startCage(f);            // AIDEN: CAGE MATCH - a steel cage drops over him and his opponent
}
// ---------------- LANCE'S FORMS: a ladder, one step per full meter ----------------
//  1st transform: SUPER SAIYAN      - golden hair + aura, faster and stronger
//  2nd transform: SUPER SAIYAN 2    - spikier hair, LIGHTNING crackling round his aura, faster and stronger again
//  3rd transform: ULTRA INSTINCT    - the cutscene (see ULTRA INSTINCT), keeps Super Saiyan 2's power + auto dodge
// Super Saiyan and Super Saiyan 2 never wear off on their own: when the meter runs out he KEEPS the form (and its buffs) -
// he just can't use his ultimate until the next full meter, which takes him a step up. When Ultra Instinct's meter runs
// out he drops all the way back to base and starts climbing again. KOs DON'T reset it - he keeps his form through deaths.
const LANCE_FORMS = [null,
  { name: 'SUPER SAIYAN',   power: 1.1,  speed: 1.18 },                    // = roughly where base Lance used to be
  { name: 'SUPER SAIYAN 2', power: 1.2,  speed: 1.32, lightning: true },    // the real step up
  { name: 'ULTRA INSTINCT', power: 1.2,  speed: 1.32 },                     // (keeps Super Saiyan 2's power)
  { name: 'SUPER SAIYAN GOD', power: 1.2, speed: 1.4 }];                    // (his last-stock comeback - see SUPER SAIYAN GOD: SS2's damage, faster)
const SSJ2_ARCS = ['#ffffff', '#bfeaff', '#ffe066'];
function setLanceForm(f, n) {
  if (!f.formBase) f.formBase = { ...f.stats };              // (his own base speed, before any form)
  f.lanceForm = n;
  const sp = n ? LANCE_FORMS[n].speed : 1;
  f.stats = { ...f.formBase, runSpeed: f.formBase.runSpeed * sp, airSpeed: f.formBase.airSpeed * sp };
  f.baseStats = null;                                        // (ending the meter never puts his old speed back)
  if (!n) f.formBase = null;
}

// ---------------- HUNTER: LEGENDARY SUPER SAIYAN 3 - THE CUTSCENE ----------------
// ---------------- HUNTER: LEGENDARY SUPER SAIYAN - THE CUTSCENE (his first time reaching it, each match) ----------------
// To sounds/battle/hunter-l2-song.mp3 (1:09 - 1:28 of the song, the mp3 itself is cut). The whole match stops to watch.
// (It runs as an 'hL3Cut' action with a.l2 set, so it shares that cutscene's freeze, camera, song handling.) Seconds in:
//   0 - 14      POWERING UP: hunched, fists clenched, shaking - teal light POURING up out of him in great rays, the
//               screen washing teal, the ground breaking up under him
//   14          the first SPHERE: a green-and-black dome of power blasts out of him across the whole screen - he's
//               LEGENDARY SUPER SAIYAN - and everything it passes over is tinted light green
//   17          the second SPHERE blasts out the same way - and everything it passes over is put back to normal
//   17 - 18.6   he stands in a sphere of his aura, humming...
//   18.6        ...and it BURSTS (the music fading out just before the clip's hard end): anyone near him is popped up, stunned - he's free to combo them straight away
const H_L2_CUT = { len: 18.6, sphere1: 14.0, sphere2: 17.0, sphereDur: 0.9, fadeOut: 1.4, vol: 1.0,
                   auraR: 190, hit: { dmg: 4, base: 300, growth: 0.6, angle: 76 }, stunBonus: 0.4 };
function startHunterL2Cut(f) {
  f.ultBuf = 0; f.vx = f.vy = 0; f.atkBuf = f.spcBuf = f.jumpBuf = f.grabBuf = 0; f.shielding = false;
  f.action = { type: 'hL3Cut', l2: true, t: 0, songT: 0, waveT: 0, cam: { x: f.x, y: f.y - 70, z: 1.2, speed: 3 } };
  f.l2Seen = true;
  playHunterL2Song(f);
}
function playHunterL2Song(f) {
  stopHunterL3Song(f);
  if (!soundOn) return null;
  let el; try { el = new Audio('sounds/battle/hunter-l2-song.mp3'); } catch (e) { return null; }
  el.preload = 'auto';
  el.volume = clamp(H_L2_CUT.vol * settings.master * settings.music * 1.6, 0, 1);
  el.play().catch(() => {});
  const h = { el, at: performance.now() }; f.l3Song = h;      // (rides in the same slot as the Legendary 3 song)
  return h;
}
function stepHunterL2Cut(f, a, dt) {
  f.vx = 0; f.vy = 0;
  a.songT += dt / uiRealRate();
  const C = H_L2_CUT, T = a.songT, S = hScale(f), cy = f.y - 55 * S;
  const k = clamp(T / C.sphere1, 0, 1), sh = Math.sin(T * 60) * (0.02 + 0.06 * k);
  const cam = a.cam;
  if (T < C.sphere1) {                                           // POWERING UP
    a.pose = pose({ lean: 0.1 + 0.15 * k + sh, bob: -10 - 8 * k, armA: [0.5, -1.0], armB: [-0.45, -1.0], legA: [0.85, 0.8], legB: [-0.85, 0.8] });
    cam.x = f.x; cam.y = f.y - 70 * S; cam.z = 1.2 + 0.5 * k; cam.speed = 2;
    shake = Math.max(shake, 2 + 12 * k);
    if (Math.random() < dt * (10 + 40 * k)) particles.push({ x: f.x + (Math.random() - 0.5) * 300, y: STAGE.y - 2, vx: (Math.random() - 0.5) * 60, vy: -250 - Math.random() * 400, life: 0.8, max: 0.8,
      size: 2 + Math.random() * 5, color: Math.random() < 0.5 ? '#806b5a' : '#9fffe8', type: 'bit', grav: 0 });   // (the ground breaking up, rising)
    if (Math.random() < dt * 10 * k) bolt(f.x + (Math.random() - 0.5) * 80 * S, f.y - Math.random() * 120 * S, Math.random() * Math.PI * 2, 40 + 40 * k, 0.06, Math.random() < 0.5 ? '#ffffff' : '#4dffd2');
    if (Math.random() < dt * 6 * k) cracks.push({ x: f.x + (Math.random() - 0.5) * 300, y: STAGE.y, life: 2, max: 2, seed: Math.random() * 1000, size: 0.7 + k });
    if ((a.waveT -= dt) <= 0) { a.waveT = 0.6 - 0.3 * k; auraWaves.push({ x: f.x, y: cy, t: 0, dur: 0.5, max: 90 + 70 * k, color: '#4dffd2' }); }
  } else {                                                       // LEGENDARY: arms flung out, then a stance
    a.pose = T < C.sphere2 ? pose({ lean: -0.25, bob: -6, armA: [1.9, -0.2], armB: [-1.9, 0.2], legA: [0.75, 0.45], legB: [-0.75, 0.45] })
                           : pose({ lean: 0.05, bob: -8, armA: [0.6, -1.2], armB: [-0.4, -1.3], legA: [0.8, 0.6], legB: [-0.7, 0.4] });
    cam.x = f.x; cam.y = f.y - 70 * S; cam.z = 1.15; cam.speed = 3;
  }
  for (const [at, key] of [[C.sphere1, 's1'], [C.sphere2, 's2']]) {
    if (T >= at && !a[key]) {                                    // a SPHERE blasting out of him
      a[key] = true;
      if (key === 's1') {                                        // ...and he's LEGENDARY SUPER SAIYAN
        f.hForm = 2;
        const F = HUNTER_FORMS[2];
        sfx.hunterForm(2);
        ultBanner = { t: 1.6, title: 'RAGE', name: F.name, color: F.aura, who: f };
        burst(f.x, cy, [F.aura, '#ffffff', F.hair], 70, 0, Math.PI, 1000, { grav: 0 });
      }
      impactFrame = 0.12; impactAt = { x: f.x, y: cy, ang: 0, all: true, focus: true, invert: true };
      shake = Math.max(shake, 30); camPunch = 1; sfx.huge(); sfx.clash(true);
      ring(f.x, cy); ring(f.x, cy - 40);
    }
  }
  if (T >= C.sphere2 && (a.waveT -= dt) <= 0) { a.waveT = 0.5; auraWaves.push({ x: f.x, y: cy, t: 0, dur: 0.5, max: C.auraR * 0.8, color: '#4dff6a' }); }
  if (T >= C.len) {                                              // THE AURA SPHERE BURSTS: anyone near him is popped up, stunned
    f.action = null;
    burst(f.x, cy, ['#4dff6a', '#ffffff', '#d2f25a'], 40, 0, Math.PI, 800, { grav: 0 }); ring(f.x, cy);
    shake = Math.max(shake, 16); sfx.clash(true);
    for (const o of fighters) {
      if (o === f || allies(f, o) || o.respawnTimer > 0 || isIntangible(o)) continue;
      if (Math.hypot(o.x - f.x, (o.y - 50) - cy) > C.auraR * S / HS) continue;
      o.shielding = false;
      applyHit(o, C.hit, Math.sign(o.x - f.x) || f.face, 1, o.x, o.y - 50, { fighter: f });
      if (o.action && o.action.type === 'hitstun' && !o.action.crit) o.action.dur += C.stunBonus;   // (time to combo them)
    }
  }
}
// (drawing, over the world) the teal rays, the two spheres (the first tints the world green, the second clears it), his aura sphere
function drawHunterL2Cut(f) {
  const a = f.action, C = H_L2_CUT, T = a.songT;
  const P = toScreen(f.x, f.y - 55 * hScale(f)), Z = camZ(), R = Math.hypot(SW, SH);
  const k = clamp(T / C.sphere1, 0, 1), now = performance.now() / 1000;
  sctx.save();
  if (T < C.sphere1 + 0.4) {
    // the light POURING up out of him: teal rays fanning up behind him, the screen washing teal
    const fade = clamp((C.sphere1 + 0.4 - T) / 0.4, 0, 1);
    sctx.fillStyle = `rgba(20,160,140,${(0.08 + 0.2 * k) * fade})`; sctx.fillRect(-OX, -OY, SW, SH);
    sctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 14; i++) {
      // (SLOWLY ROTATING: each ray sweeps round through the fan above him, fading in at one side and out at the other)
      const sweep = (hash(i * 3.7) * 2.4 + T * 0.16) % 2.4, ang = -Math.PI / 2 - 1.2 + sweep, edge = clamp(Math.min(sweep, 2.4 - sweep) / 0.35, 0, 1);
      const len = R * (0.5 + 0.5 * hash(i * 1.9)) * (0.4 + 0.6 * k), w = (8 + 26 * hash(i * 5.3)) * Z * (0.5 + 0.5 * k);
      const al = (0.08 + 0.3 * k) * (0.7 + 0.3 * Math.sin(now * 9 + i * 2)) * fade * edge;
      sctx.save(); sctx.translate(P.x, P.y + 20 * Z); sctx.rotate(ang);
      const g = sctx.createLinearGradient(0, 0, len, 0);
      g.addColorStop(0, `rgba(220,255,245,${al})`); g.addColorStop(0.4, `rgba(77,255,210,${al * 0.8})`); g.addColorStop(1, 'rgba(77,255,210,0)');
      sctx.fillStyle = g; sctx.beginPath(); sctx.moveTo(0, -w * 0.25); sctx.lineTo(len, -w); sctx.lineTo(len, w); sctx.lineTo(0, w * 0.25); sctx.fill();
      sctx.restore();
    }
    const core = sctx.createRadialGradient(P.x, P.y, 0, P.x, P.y, (80 + 80 * k) * Z);
    core.addColorStop(0, `rgba(230,255,250,${0.5 * k * fade})`); core.addColorStop(1, 'rgba(77,255,210,0)');
    sctx.fillStyle = core; sctx.fillRect(-OX, -OY, SW, SH);
    sctx.globalCompositeOperation = 'source-over';
  }
  // THE SPHERES. Green tint: inside sphere 1 once it's passed, everywhere until sphere 2 - then only OUTSIDE sphere 2
  const grow = at => clamp((T - at) / C.sphereDur, 0, 1), r1 = R * easeOut(grow(C.sphere1)), r2 = R * easeOut(grow(C.sphere2));
  const TINT = 'rgba(170,255,170,0.38)';
  if (T >= C.sphere1) {
    sctx.fillStyle = TINT; sctx.beginPath();
    if (T < C.sphere2) sctx.arc(P.x, P.y, r1, 0, Math.PI * 2);                                     // (tinted where the first sphere has been)
    else { sctx.rect(-OX, -OY, SW, SH); sctx.arc(P.x, P.y, r2, 0, Math.PI * 2, true); }            // (...cleared where the second has)
    sctx.fill('evenodd');
  }
  for (const [at, r] of [[C.sphere1, r1], [C.sphere2, r2]]) {
    const u = grow(at); if (T < at || u >= 1) continue;
    // the sphere's body: a bright cyan-white core inside, a green ring, a dark green-black rim at its edge
    const g = sctx.createRadialGradient(P.x, P.y, r * 0.55, P.x, P.y, r);
    g.addColorStop(0, `rgba(200,255,240,${0.25 * (1 - u)})`); g.addColorStop(0.6, `rgba(77,255,140,${0.45 * (1 - u)})`);
    g.addColorStop(0.88, `rgba(180,210,60,${0.6 * (1 - u * 0.5)})`); g.addColorStop(0.96, `rgba(4,30,14,${0.85 * (1 - u * 0.4)})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    sctx.fillStyle = g; sctx.beginPath(); sctx.arc(P.x, P.y, r, 0, Math.PI * 2); sctx.fill();
    if (u < 0.25) {                                                                                  // (the blinding moment it goes off)
      const c = sctx.createRadialGradient(P.x, P.y, 0, P.x, P.y, 160 * Z);
      c.addColorStop(0, `rgba(230,255,250,${1 - u * 4})`); c.addColorStop(1, 'rgba(77,255,210,0)');
      sctx.fillStyle = c; sctx.fillRect(-OX, -OY, SW, SH);
    }
  }
  // his AURA SPHERE (from the second blast to the end): a green bubble round him, humming - it bursts when this ends
  if (T >= C.sphere2) {
    const u = clamp((T - C.sphere2) / 0.5, 0, 1), rr = C.auraR * Z * (hScale(f) / HS) * easeOut(u) * (1 + 0.03 * Math.sin(now * 20));
    const g = sctx.createRadialGradient(P.x, P.y, rr * 0.2, P.x, P.y, rr);
    g.addColorStop(0, 'rgba(210,255,200,0.08)'); g.addColorStop(0.8, 'rgba(77,255,106,0.22)'); g.addColorStop(1, 'rgba(10,60,20,0.55)');
    sctx.fillStyle = g; sctx.beginPath(); sctx.arc(P.x, P.y, rr, 0, Math.PI * 2); sctx.fill();
    sctx.strokeStyle = 'rgba(160,255,160,0.8)'; sctx.lineWidth = 3; sctx.beginPath(); sctx.arc(P.x, P.y, rr, 0, Math.PI * 2); sctx.stroke();
  }
  const bar = liveCutDraw ? 0 : 70 * clamp(T / 0.6, 0, 1) * clamp((C.len - T) / 0.6, 0, 1);   // (no letterbox over a live match)
  sctx.fillStyle = '#000'; sctx.fillRect(-OX, -OY, SW, bar + OY); sctx.fillRect(-OX, H - bar, SW, bar + OY);   // letterbox
  sctx.restore();
}

// HUNTER'S COMEBACK (once a match - he's Legendary 3 from then on): knocked out on one of his LAST TWO stocks with a FULL ULT METER (any form), or in LEGENDARY with the RAGE meter FULL - the BROLY TRANSFORMATION from Dragon Ball Super:
// Broly (0:54 - 1:41 of the clip, with its own sound - sounds/battle/hunter-l3-broly.mp3, the mp3 itself is cut), beat for beat,
// the camera on HIM the whole way (no cutaways). Seconds in:
//   0 - 3      straining, shaking, his aura flickering       3.04  a GREEN FLASH blows out of him
//   6 - 11     he SCREAMS - the aura surging, his hair starting to rise and grow
//   11 - 14    his eyes, close up - burning white            14 - 17.5  a PURPLE DOME of energy swells out over the land
//   17 - 20    he screams again                              20 - 23   his eyes again - and they go RED
//   23 - 27    a GREEN ORB of power forms round him and lifts him
//   27.08      it BURSTS - a green flash - and it's chaos: 28 - 33 screaming, the hair growing in all the way
//   33 - 44    a giant PILLAR of green light, him in the middle of it - a KI BLAST: it hits anyone in its column as it erupts (40.8 - 42.6: a BARRAGE of ki blasts pours out of him)
//   44 - 47    calm: he hangs in a green sphere of his aura - and it bursts when this ends
// STRAY KI BLASTS fly off him all through it - each one fired ON a blast sound in the clip (H_L3_CUT.blasts).
// Like Lance's cutscenes it runs in REAL seconds, so it stays on the sound.
// (from: it STARTS this far in - the first 10s, the straining build-up, are cut; the song starts there too)
const H_L3_CUT = { from: 10, len: 45.0, fadeOut: 1.2,   // (len: 47 -> 45: the calm sphere at the end cut short - it bursts 2s sooner)
                   vol: 1.0, hairFrom: 6, hairFull: 33, flash1: 3.04, flash2: 27.08,
  screams: [[6, 11], [17, 20], [28, 33]], eyes: [[11, 14], [20, 23]], redEyes: 21.4, dome: [14, 17.5], orb: [23, 27.08], pillar: [33, 44], cross: [40.8, 42.6], sphere: 44,
  blasts: [1.2, 3.04, 7.72, 8.04, 8.72, 11.56, 12.16, 15.68, 16.0, 16.68, 17.48, 18.44, 19.4, 20.0, 23.12, 23.4, 27.08, 32.12, 35.44, 41.68],
  skip: [36.3, 40.6],                                           // (the PILLAR lasted too long: this stretch of it is cut, picture and song together - it's up 6.7s, not 11)
  bigBlasts: [3.04, 12.16, 27.08] };
const H_L3_BLINK = 230;                                         // (how far a blink during his Legendary 3 PILLAR takes him - and it)
let hL3SongEl = null;
let liveCutDraw = false;                                        // (a transformation drawn over a LIVE match: light, no letterbox)                                           // (a fresh element each time - see playHunterL3Song)
function startHunterL3Cut(f) {
  f.ultBuf = 0; f.vx = f.vy = 0; f.atkBuf = f.spcBuf = f.jumpBuf = f.grabBuf = 0; f.shielding = false;
  const C = H_L3_CUT, ev = new Set();
  if (C.flash1 < C.from) ev.add('flash1');                       // (everything in the cut part counts as done - so none of it fires all at once)
  C.blasts.forEach((bt, i) => { if (bt < C.from) ev.add('blast' + i); });
  f.action = { type: 'hL3Cut', t: 0, songT: C.from, waveT: 0, rockT: 0, ev, y0: f.y, cam: { x: f.x, y: f.y - 70, z: 1.2, speed: 3 } };
  f.hairGrow = 0;
  playHunterL3Song(f);
}
const hL3Rage = f => f.char === 'HUNTER' && !f.minion && f.hForm === 2 && (f.rage || 0) >= HUNTER_RAGE.max;   // (LEGENDARY with the RAGE meter full: his comeback's free)
const hL3Ready = f => hL3Rage(f) || (f.char === 'HUNTER' && !f.minion && (f.hForm || 0) < 3 && (f.ult || 0) >= ULT_MAX);   // (...or a full ULT meter, from ANY form)
function startHunterL3Comeback(f) {                              // back in the middle of the stage, his damage kept (like the other comebacks)
  f.rage = 0;
  const x = stageDef.ring ? (ringL() + ringR()) / 2 : (stageL() + stageR()) / 2, y = stageDef.ring ? ringTop() : STAGE.y;
  Object.assign(f, { x, y, vx: 0, vy: 0, ground: true, onPlatform: null, respawnTimer: 0, shielding: false, flight: null, grassT: 0 });
  f.invuln = Math.max(f.invuln || 0, 1.2);
  startHunterL3Cut(f);
  f.action.comeback = true;
  ultBanner = { t: 1.6, title: 'COMEBACK', name: HUNTER_FORMS[3].name, color: HUNTER_FORMS[3].aura, who: f };
  impactFrame = 0.12; impactAt = { x, y: y - 50, ang: 0, all: true, focus: true, invert: true };
  shake = Math.max(shake, 16); sfx.huge();
}
function playHunterL3Song(f) {
  stopHunterL3Song(f);
  if (!soundOn) return null;
  let el; try { el = hL3SongEl = new Audio('sounds/battle/hunter-l3-broly.mp3'); } catch (e) { return null; }
  el.preload = 'auto';
  el.volume = clamp(H_L3_CUT.vol * settings.master * settings.music * 1.6, 0, 1);
  const from = H_L3_CUT.from || 0;                               // (start the song where the scene starts)
  if (from) { try { el.currentTime = from; } catch (e) {} el.addEventListener('loadedmetadata', () => { if (el.currentTime < from - 0.5) el.currentTime = from; }, { once: true }); }
  el.play().catch(() => {});
  const h = { el, at: performance.now() }; f.l3Song = h;
  return h;
}
function stopHunterL3Song(f) { if (f && f.l3Song) { try { f.l3Song.el.pause(); } catch (e) {} f.l3Song = null; } }
const inWin = (T, w) => T >= w[0] && T < w[1];
const hL3Phase = T => { const C = H_L3_CUT;
  if (T >= C.sphere) return 'sphere'; if (inWin(T, C.pillar)) return 'pillar'; if (inWin(T, [C.flash2, C.pillar[0]])) return 'chaos';
  if (inWin(T, C.orb)) return 'orb'; if (C.eyes.some(w => inWin(T, w))) return 'eyes'; if (C.screams.some(w => inWin(T, w))) return 'scream';
  if (inWin(T, C.dome)) return 'dome'; return T < C.flash1 ? 'strain' : 'after'; };
function stepHunterL3Cut(f, a, dt, inp) {
  f.vx = 0; f.vy = 0;
  a.songT += dt / uiRealRate();
  if (a.songT >= H_L3_CUT.skip[0] && a.songT < H_L3_CUT.skip[1]) {   // (jump the cut stretch - the song jumps with him)
    a.songT = H_L3_CUT.skip[1];
    if (soundOn && f.l3Song && f.l3Song.el) { try { f.l3Song.el.currentTime = a.songT; } catch (e) {} }
  }
  const C = H_L3_CUT, T = a.songT, S = hScale(f), ph = hL3Phase(T);
  // THE PILLAR FOLLOWS HIM: while it's up, Z + a direction BLINKS him sideways - the column comes with him, so he can drag
  // it onto people (a CPU Hunter blinks it onto whoever's nearest)
  a.blinkCD = Math.max(0, (a.blinkCD || 0) - dt);
  if (ph === 'pillar' && a.blinkCD <= 0) {
    let dir = 0;
    if (!humanControlled(f)) { const o = nearestFoe(f); if (o && Math.abs(o.x - f.x) > 90 * (S / HS) && Math.random() < dt * 7) dir = Math.sign(o.x - f.x); }
    else if (inp && (inp.blockTap || f.dodgeBuf > 0) && inp.dir) { dir = inp.dir; f.dodgeBuf = 0; }
    if (dir) {
      ghosts.push({ fig: figureOf(f), life: 0.3, max: 0.3, color: '#86e63c' });
      burst(f.x, f.y - 55 * S, ['#86e63c', '#ffffff'], 14, 0, Math.PI, 420, { grav: 0 });
      f.x = clamp(f.x + dir * H_L3_BLINK, STAGE.x + 40, STAGE.x + STAGE.w - 40); f.face = dir; a.blinkCD = 0.35;
      burst(f.x, f.y - 55 * S, ['#86e63c', '#ffffff'], 14, 0, Math.PI, 420, { grav: 0 }); ring(f.x, f.y - 55 * S); sfx.vanish();
    }
  }
  const ev = k => (a.ev.has(k) ? false : (a.ev.add(k), true));
  // ---- the hair: rising from his first scream, growing in all the way by the pillar ----
  if (T >= C.hairFrom) { f.hForm = 3; f.hairGrow = clamp((T - C.hairFrom) / (C.hairFull - C.hairFrom), 0, 1); }
  // ---- the ORB lifts him a little off the floor; the sphere lets him down ----
  const lift = T < C.orb[0] ? 0 : T < C.sphere ? 46 * easeOut(clamp((T - C.orb[0]) / 2, 0, 1)) : 46 * (1 - clamp((T - C.sphere) / 2.5, 0, 1));
  f.y = a.y0 - lift; f.ground = lift < 1;
  const cy = f.y - 55 * S, headY = f.y - 86 * S;
  const sh = Math.sin(T * 60), cam = a.cam;
  const SCREAM = pose({ lean: -0.24 + sh * 0.02, bob: -6, armA: [2.0, -0.2], armB: [-2.0, 0.2], legA: [0.75, 0.45], legB: [-0.75, 0.45] });   // arms flung wide, chest out
  const STRAIN = pose({ lean: -0.18 + sh * 0.05, bob: -14, armA: [0.55, -1.9], armB: [-0.55, -1.9], legA: [0.8, 0.8], legB: [-0.8, 0.8] });   // hunched, fists clenched, shaking
  // ---- his pose + the camera: ON HIM the whole time ----
  if (ph === 'strain' || ph === 'after' || ph === 'eyes') a.pose = STRAIN;
  else if (ph === 'sphere') { const br = Math.sin((T - C.sphere) * 2.2); a.pose = pose({ lean: -0.12 + br * 0.015, bob: br * 1.5, armA: [0.5, -0.2], armB: [-0.45, -0.15], legA: [0.36, 0.08], legB: [-0.34, 0.06] }); }
  else a.pose = SCREAM;
  if (ph === 'eyes' || ph === 'scream' || ph === 'chaos') { cam.x = f.x; cam.y = f.y - 70 * S; cam.z = 1.3; cam.speed = 3; }   // (no close-ups)
  else if (ph === 'dome' || ph === 'pillar' || ph === 'orb') { cam.x = f.x; cam.y = f.y - 140; cam.z = 0.95; cam.speed = 3; }
  else { cam.x = f.x; cam.y = f.y - 70 * S; cam.z = 1.3; cam.speed = 3; }
  // ---- the effects ----
  const gr = ['#86e63c', '#ffffff', '#e6ff86'];
  shake = Math.max(shake, { strain: 3 + 4 * (T / C.flash1), after: 4, scream: 14, eyes: 6, dome: 10, orb: 12, chaos: 22, pillar: 12, sphere: 2 }[ph] || 0);
  if (ph !== 'sphere' && Math.random() < dt * (ph === 'strain' || ph === 'after' || ph === 'eyes' ? 8 : 26)) bolt(f.x + (Math.random() - 0.5) * 90 * S, f.y - Math.random() * 120 * S, Math.random() * Math.PI * 2, 40 + 50 * Math.random(), 0.06, Math.random() < 0.5 ? '#ffffff' : '#86e63c');
  if ((ph === 'scream' || ph === 'chaos' || ph === 'pillar') && (a.waveT -= dt) <= 0) { a.waveT = ph === 'chaos' ? 0.18 : 0.3; auraWaves.push({ x: f.x, y: cy, t: 0, dur: 0.6, max: ph === 'chaos' ? 300 : 220, color: '#86e63c' }); }
  if ((ph === 'scream' || ph === 'chaos' || ph === 'pillar' || ph === 'orb') && Math.random() < dt * 30) particles.push({ x: f.x + (Math.random() - 0.5) * 420, y: STAGE.y - 2, vx: 0, vy: -300 - Math.random() * 500, life: 0.7, max: 0.7, size: 2 + Math.random() * 5, color: Math.random() < 0.5 ? '#806b5a' : '#b4b4bb', type: 'bit', grav: 0 });   // (rocks lifting off the floor)
  if (ph === 'pillar' && Math.random() < dt * 60) particles.push({ x: f.x + (Math.random() - 0.5) * 120, y: f.y - Math.random() * 60, vx: 0, vy: -1400 - Math.random() * 600, life: 0.5, max: 0.5, size: 3, color: Math.random() < 0.5 ? '#e6ff86' : '#ffffff', type: 'bit', grav: 0 });   // (up the pillar)
  if (ph === 'dome' && (a.waveT -= dt) <= 0) { a.waveT = 0.4; auraWaves.push({ x: f.x, y: cy, t: 0, dur: 0.7, max: 260, color: '#b86bff' }); }
  if (T >= C.flash1 && ev('flash1')) { impactFrame = 0.16; impactAt = { x: f.x, y: cy, ang: 0, all: true, focus: true, invert: true }; burst(f.x, cy, gr, 90, 0, Math.PI, 1200, { grav: 0 }); ring(f.x, cy); ring(f.x, cy - 40); auraWaves.push({ x: f.x, y: cy, t: 0, dur: 0.5, max: 380, color: '#86e63c' }); shake = 28; camPunch = 1; sfx.huge(); sfx.clash(true); }
  if (T >= C.flash2 && ev('flash2')) { f.hForm = 3; impactFrame = 0.18; impactAt = { x: f.x, y: cy, ang: 0, all: true, focus: true, invert: true }; burst(f.x, cy, gr, 120, 0, Math.PI, 1400, { grav: 0 }); ring(f.x, cy); ring(f.x, cy - 40); ring(f.x, cy - 80); shake = 34; camPunch = 1; sfx.huge(); sfx.clash(true); }
  if (T >= C.pillar[0] && ev('pillar')) {                      // THE PILLAR is a KI BLAST: it erupts out of him - anyone standing in its column is blasted straight UP
    const half = 150 * (S / HS);
    impactFrame = Math.max(impactFrame, 0.1); impactAt = { x: f.x, y: cy, ang: -Math.PI / 2, all: true, focus: true, invert: true };
    shake = Math.max(shake, 26); camPunch = 1; sfx.beam(1); sfx.huge();
    burst(f.x, STAGE.y - 10, ['#e6ff86', '#ffffff', '#86e63c'], 60, -Math.PI / 2, 0.5, 1600, { grav: 0 });
    for (const o of fighters) {
      if (o === f || allies(f, o) || o.respawnTimer > 0 || o.halo > 0) continue;
      if (Math.abs(o.x - f.x) > half + o.w / 2) continue;
      applyHit(o, { dmg: 7, base: 480, growth: 3.2, angle: 88 }, Math.sign(o.x - f.x) || f.face, 1, o.x, o.y - 50, { fighter: f });
      o.pillarCaught = Object.assign(o.pillarCaught || {}, { x: f.x, half, t: 0.6 });   // (caught in it: Z = blink out of the column - see pillarEscape)
    }
  }
  // ...and it KEEPS HURTING for as long as it's up (33s - 44s): anyone in the column takes a blast every 0.3s, carried upward
  if (T > C.pillar[0] + 0.05 && T < C.pillar[1] && (a.pillarT = (a.pillarT ?? 0.3) - dt) <= 0) {
    a.pillarT = 0.3;
    const half = 150 * (S / HS);
    for (const o of fighters) {
      if (o === f || allies(f, o) || o.respawnTimer > 0 || o.halo > 0) continue;
      if (Math.abs(o.x - f.x) > half + o.w / 2 || o.invuln > 0) continue;
      applyHit(o, { dmg: 3, base: 300, growth: 1.6, angle: 88 }, Math.sign(o.x - f.x) || f.face, 1, o.x, o.y - 50, { fighter: f });
      o.pillarCaught = Object.assign(o.pillarCaught || {}, { x: f.x, half, t: 0.6 });
      burst(o.x, o.y - 50, ['#e6ff86', '#ffffff', '#86e63c'], 8, -Math.PI / 2, 0.6, 500, { grav: 0 });
    }
  }
  if (T >= C.redEyes && ev('red')) { impactFrame = Math.max(impactFrame, 0.06); impactAt = { x: f.x, y: headY, ang: 0, all: false, focus: true }; sfx.parry(); }
  // STRAY KI BLASTS: one fired ON every blast sound in the clip (a burst of them on the big ones) - random, never aimed: they
  // land wherever they land, mostly on the stage (a yellow dome where they hit - anyone in it is hit), some off into the sky
  a.strays = a.strays || []; a.booms = a.booms || [];
  if (inWin(T, C.cross) && (a.barT = (a.barT ?? 0) - dt) <= 0) {   // THE BARRAGE (where the clip's beams cross the sky): blasts POURING out of him
    a.barT = 0.07 + Math.random() * 0.06;
    const sL = stageL(), sR = stageR(), down = Math.random() < 0.7;
    const tx = down ? sL + Math.random() * (sR - sL) : f.x + (Math.random() - 0.5) * 2600, ty = down ? STAGE.y : f.y - 700 - Math.random() * 500;
    a.strays.push({ x0: f.x, y0: cy - 20, x1: tx, y1: ty, t: 0, dur: Math.hypot(tx - f.x, ty - cy) / 7000, down, hit: false });
    if (Math.random() < 0.4) sfx.beam(0.3);
  }
  C.blasts.forEach((bt, i) => {
    if (T < bt || !ev('blast' + i)) return;
    const n = C.bigBlasts.includes(bt) ? 4 : 1;
    for (let k = 0; k < n; k++) {
      const sL = stageL(), sR = stageR(), down = Math.random() < 0.75;
      const tx = down ? sL + Math.random() * (sR - sL) : f.x + (Math.random() - 0.5) * 2600, ty = down ? STAGE.y : f.y - 700 - Math.random() * 500;
      a.strays.push({ x0: f.x, y0: cy - 20, x1: tx, y1: ty, t: 0, dur: Math.hypot(tx - f.x, ty - cy) / 7000, down, hit: false });
    }
    sfx.beam(n > 1 ? 0.7 : 0.35);
  });
  for (const b of a.strays) {
    b.t += dt;
    if (!b.hit && b.t >= b.dur) {
      b.hit = true;
      if (b.down) {
        a.booms.push({ x: b.x1, y: b.y1, t: 0, r: 95 + Math.random() * 50 });
        dust(b.x1, b.y1, 14, 2); shake = Math.max(shake, 12); sfx.slam();
        cracks.push({ x: b.x1, y: b.y1, life: 3, max: 3, seed: Math.random() * 1000, size: 0.9 });
        for (const o of fighters) {
          if (o === f || allies(f, o) || o.respawnTimer > 0 || o.halo > 0) continue;
          if (Math.hypot(o.x - b.x1, (o.y - 40) - (b.y1 - 40)) > 110) continue;
          applyHit(o, { dmg: 4, base: 320, growth: 2.2, angle: 70 }, Math.sign(o.x - b.x1) || 1, 1, o.x, o.y - 40, { fighter: f });
        }
      }
    }
  }
  a.strays = a.strays.filter(b => b.t < b.dur + 0.35);
  for (const m of a.booms) m.t += dt;
  a.booms = a.booms.filter(m => m.t < 0.8);
  if (T >= C.len) {                                              // back to the fight - the sphere BURSTS: anyone near him is blown away
    delete f.hairGrow; f.hForm = 3; f.y = a.y0; f.action = null;
    burst(f.x, cy, gr, 60, 0, Math.PI, 900, { grav: 0 }); ring(f.x, cy); shake = Math.max(shake, 20); sfx.huge();
    for (const o of fighters) {
      if (o === f || allies(f, o) || o.respawnTimer > 0 || isIntangible(o)) continue;
      if (Math.abs(o.x - f.x) < 220 * S / HS && Math.abs(o.y - f.y) < 200) applyHit(o, { dmg: 3, base: 560, growth: 0, angle: 40 }, Math.sign(o.x - f.x) || f.face, 1, o.x, o.y - 50, { fighter: f });
    }
  }
}
// (drawing, over the world) the flashes, the green flooding the screen, his eyes, the purple dome, the green orb, the pillar,
// the crossing beams, the sphere - and the stray blasts with their yellow domes
function drawHunterL3Cut(f) {
  const a = f.action, C = H_L3_CUT, T = a.songT, ph = hL3Phase(T), S = hScale(f);
  const P = toScreen(f.x, f.y - 55 * S), Z = camZ(), now = performance.now() / 1000, sc = sctx;
  sc.save();
  const fill = (col) => { sc.save(); if (liveCutDraw) sc.globalAlpha *= 0.15; sc.fillStyle = col; sc.fillRect(-OX, -OY, SW, SH); sc.restore(); };   // (live: just a tint over the fight)
  // the green FLOODING the screen with his power (heaviest in the chaos)
  const flood = { scream: 0.22 + 0.06 * Math.sin(T * 25), chaos: 0.42 + 0.08 * Math.sin(T * 30), pillar: 0.18, orb: 0.12, dome: 0.06, after: 0.25 * clamp(1 - (T - C.flash1) / 1.5, 0, 1) }[ph] || 0;
  if (flood > 0) fill(`rgba(134,230,60,${flood})`);
  // the glow round him
  if (ph !== 'eyes') {
    const rr = ({ strain: 90, after: 120, scream: 200, dome: 160, orb: 140, chaos: 260, pillar: 200, sphere: 150 }[ph] || 100) * Z * (0.9 + 0.1 * Math.sin(T * 20));
    const gl = sc.createRadialGradient(P.x, P.y, 0, P.x, P.y, rr);
    gl.addColorStop(0, 'rgba(230,255,180,0.5)'); gl.addColorStop(0.4, 'rgba(134,230,60,0.3)'); gl.addColorStop(1, 'rgba(20,80,20,0)');
    sc.globalCompositeOperation = 'lighter'; sc.fillStyle = gl; sc.beginPath(); sc.arc(P.x, P.y, rr, 0, Math.PI * 2); sc.fill(); sc.globalCompositeOperation = 'source-over';
  }
  // the PURPLE DOME swelling out over the land
  if (T >= C.dome[0] - 0.2 && T < C.dome[1] + 1) {
    const u = clamp((T - C.dome[0]) / 1.4, 0, 1), fade = clamp((C.dome[1] + 1 - T) / 1, 0, 1), g0 = toScreen(f.x, STAGE.y), rr = 700 * Z * easeOut(u);
    if (rr > 2) {
      const g = sc.createRadialGradient(g0.x, g0.y, rr * 0.2, g0.x, g0.y, rr);
      g.addColorStop(0, `rgba(240,200,255,${0.15 * fade})`); g.addColorStop(0.85, `rgba(184,107,255,${0.35 * fade})`); g.addColorStop(1, `rgba(120,40,200,${0.55 * fade})`);
      sc.fillStyle = g; sc.beginPath(); sc.arc(g0.x, g0.y, rr, Math.PI, 0); sc.closePath(); sc.fill();
      sc.strokeStyle = `rgba(255,220,255,${0.8 * fade})`; sc.lineWidth = 3; sc.beginPath(); sc.arc(g0.x, g0.y, rr, Math.PI, 0); sc.stroke();
    }
  }
  // the GREEN ORB forming round him and lifting him
  if (inWin(T, C.orb)) {
    const u = clamp((T - C.orb[0]) / (C.orb[1] - C.orb[0]), 0, 1), rr = (80 + 200 * easeOut(u)) * Z * (1 + 0.03 * Math.sin(T * 24));
    const g = sc.createRadialGradient(P.x, P.y, rr * 0.2, P.x, P.y, rr);
    g.addColorStop(0, 'rgba(210,255,200,0.12)'); g.addColorStop(0.8, 'rgba(77,255,106,0.3)'); g.addColorStop(1, 'rgba(10,80,20,0.6)');
    sc.fillStyle = g; sc.beginPath(); sc.arc(P.x, P.y, rr, 0, Math.PI * 2); sc.fill();
    sc.strokeStyle = 'rgba(200,255,180,0.85)'; sc.lineWidth = 3; sc.beginPath(); sc.arc(P.x, P.y, rr, 0, Math.PI * 2); sc.stroke();
  }
  // the PILLAR of green light, him in the middle of it
  if (inWin(T, C.pillar) || (T >= C.pillar[1] && T < C.pillar[1] + 0.8)) {
    const u = clamp((T - C.pillar[0]) / 0.5, 0, 1), fade = T < C.pillar[1] ? 1 : 1 - (T - C.pillar[1]) / 0.8, w = (150 + 30 * Math.sin(T * 18)) * Z * easeOut(u);
    const base = toScreen(f.x, STAGE.y), g = sc.createLinearGradient(base.x - w, 0, base.x + w, 0);
    g.addColorStop(0, 'rgba(77,255,106,0)'); g.addColorStop(0.3, `rgba(77,255,106,${0.45 * fade})`); g.addColorStop(0.5, `rgba(235,255,220,${0.9 * fade})`); g.addColorStop(0.7, `rgba(77,255,106,${0.45 * fade})`); g.addColorStop(1, 'rgba(77,255,106,0)');
    sc.globalCompositeOperation = 'lighter'; sc.fillStyle = g; sc.fillRect(base.x - w, -OY, w * 2, base.y + OY); sc.globalCompositeOperation = 'source-over';
  }
  // the SPHERE of his aura (the calm at the end) - it bursts when this ends
  if (T >= C.sphere) {
    const u = clamp((T - C.sphere) / 0.6, 0, 1), rr = 190 * Z * (S / HS) * easeOut(u) * (1 + 0.03 * Math.sin(now * 20));
    const g = sc.createRadialGradient(P.x, P.y, rr * 0.2, P.x, P.y, rr);
    g.addColorStop(0, 'rgba(210,255,200,0.08)'); g.addColorStop(0.8, 'rgba(77,255,106,0.22)'); g.addColorStop(1, 'rgba(10,60,20,0.55)');
    sc.fillStyle = g; sc.beginPath(); sc.arc(P.x, P.y, rr, 0, Math.PI * 2); sc.fill();
    sc.strokeStyle = 'rgba(160,255,160,0.8)'; sc.lineWidth = 3; sc.beginPath(); sc.arc(P.x, P.y, rr, 0, Math.PI * 2); sc.stroke();
  }
  // the FLASHES
  const flash = (t0, d) => { if (T >= t0 && T < t0 + d) fill(`rgba(255,255,255,${1 - (T - t0) / d})`); };
  flash(C.flash1, 0.45); flash(C.flash2, 0.6);
  if (T >= C.flash2 && T < C.flash2 + 1.2) fill(`rgba(134,230,60,${0.5 * (1 - (T - C.flash2) / 1.2)})`);
  // the STRAY KI BLASTS: green beams streaking out of him... and the yellow domes where they land
  {
    const Zs = camZ();
    for (const b of (a.strays || [])) {
      const u = clamp(b.t / b.dur, 0, 1), tail = clamp((b.t - 0.05) / b.dur, 0, 1), fade = b.hit ? clamp(1 - (b.t - b.dur) / 0.35, 0, 1) : 1;
      const p0 = toScreen(lerp(b.x0, b.x1, tail), lerp(b.y0, b.y1, tail)), p1 = toScreen(lerp(b.x0, b.x1, u), lerp(b.y0, b.y1, u));
      sctx.lineCap = 'round';
      sctx.strokeStyle = `rgba(40,200,60,${0.55 * fade})`; sctx.lineWidth = 9 * Zs; sctx.beginPath(); sctx.moveTo(p0.x, p0.y); sctx.lineTo(p1.x, p1.y); sctx.stroke();
      sctx.strokeStyle = `rgba(200,255,190,${0.95 * fade})`; sctx.lineWidth = 3 * Zs; sctx.beginPath(); sctx.moveTo(p0.x, p0.y); sctx.lineTo(p1.x, p1.y); sctx.stroke();
      if (!b.hit) { sctx.fillStyle = '#eaffd8'; sctx.beginPath(); sctx.arc(p1.x, p1.y, 6 * Zs, 0, Math.PI * 2); sctx.fill(); }
    }
    for (const m of (a.booms || [])) {
      const u = m.t / 0.8, r = m.r * Zs * easeOut(clamp(u / 0.35, 0, 1)), al = u < 0.5 ? 1 : 1 - (u - 0.5) / 0.5, p = toScreen(m.x, m.y);
      const g2 = sctx.createRadialGradient(p.x, p.y, r * 0.1, p.x, p.y, Math.max(1, r));
      g2.addColorStop(0, `rgba(255,255,220,${al})`); g2.addColorStop(0.6, `rgba(255,220,40,${0.9 * al})`); g2.addColorStop(1, `rgba(255,120,20,${0.5 * al})`);
      sctx.fillStyle = g2; sctx.beginPath(); sctx.arc(p.x, p.y, Math.max(1, r), Math.PI, 0); sctx.closePath(); sctx.fill();   // (a dome, sitting on the floor)
    }
  }
  const bar = liveCutDraw ? 0 : 70 * clamp(T / 0.6, 0, 1) * clamp((C.len - T) / 0.6, 0, 1);   // (no letterbox over a live match)
  sctx.fillStyle = '#000'; sctx.fillRect(-OX, -OY, SW, bar + OY); sctx.fillRect(-OX, H - bar, SW, bar + OY);   // letterbox
  sctx.restore();
}

// ---------------- COLBALIAS: TSUKUYOMI (his GRAB ultimate - ULT while he has hold of someone) ----------------
// (An homage to Itachi's Tsukuyomi.) A huge EYE opens across the screen - three tomoe whirling into the pinwheel - and it
// rushes in and drags them into the genjutsu (shot like a cutscene: close-ups on each stab and on their face, black
// feathers drifting, the HOURS going by in the corner; at the end the illusion cracks apart like glass).
// Inside the genjutsu: a blood-red sky, everything else black and white. The ground turns to black tar under the victim and
// they SINK into it, a lurch at a time, down to the waist. Then a GIANT METEOR falls out of the sky right onto them. Then it snaps back to the stage and they're blasted away. The whole match stops for it.
// That's the FLAT one, for when there's no 3D (sketch / pixel mode). What's normally seen is the 2.5D one, 68-tsukuyomi-3d.js: the cross, the
// katanas, an army of him, the red moon and the eyes in the dark. Same length, same damage:
//   0 - 1.2    the eye opens            3.3   the first blade goes in      4.4, 4.75   two of him, one from each side
//   6.1        the army                 7.2 - 7.95   four more blades      8.2         ALL of them
//   9.4        the moon goes out        10.05        his eyes in the dark  11.4        back on the stage: BLASTED away
const TSUKU = { eye: 1.2, back: 11.4, len: 11.9, vol: 0.9, stabs: [3.1, 4.2, 4.55, 7.0, 7.25, 7.5, 7.75], stabDmg: 2.0, lunge: 0.2,
                swarm: 6.1, mass: 8.2, massDmg: 7, swallow: 9.4, eyes: 10.05,
                final: { dmg: 6, base: 560, growth: 6.6, angle: 50, ultFinal: true, xray: 'RIBS' } };
const TSUKU_FLAT = { stabs: [1.8, 2.5, 3.2, 3.9, 4.6, 5.3, 6.0], swarm: 6.8 };   // (the flat drawing's own clock: the tar, a lurch at a time, then the METEOR)
const playTsuBlade0 = vol => (typeof playSpack === 'function' ? playSpack('sevonSword', vol) : null); let playTsuBlade = playTsuBlade0;   // (a katana going in)
let sharinganEl = null;                                         // (sounds/battle/sharingan-eyes.mp3 - the eye opening; NOT in the battle playlist)
function playSharinganSfx() {
  if (!soundOn) return null;
  try {
    if (!sharinganEl) { sharinganEl = new Audio('sounds/battle/sharingan-eyes.mp3'); sharinganEl.preload = 'auto'; }
    const c = sharinganEl.cloneNode(); c.volume = clamp(1.0 * settings.master * settings.sfx, 0, 1); c.play().catch(() => {});
    return ultTrack({ el: c });
  } catch (e) { return null; }
}
function playTsuSong(f) {
  stopTsuSong(f);
  if (!soundOn) return null;
  let el; try { el = new Audio('sounds/battle/tsukuyomi.mp3'); } catch (e) { return null; }
  el.preload = 'auto'; el.volume = clamp(TSUKU.vol * settings.master * settings.sfx, 0, 1);
  el.play().catch(() => {});
  const h = { el, at: performance.now(), played: 0 }; f.tsuSong = h;
  return h;
}
function stopTsuSong(f) { if (f && f.tsuSong) { try { f.tsuSong.el.pause(); } catch (e) {} f.tsuSong = null; } }
function startTsukuyomi(f, v) {
  // (meter: like any ultimate - Colbalias cashes in the bar he's transformed on)
  if (f.look && f.look.doubleUlt) {
    const fl = f.tfFloor || 0;
    f.ultPower = 0.5 + 0.5 * clamp(((f.ult || 0) - fl) / (ULT_MAX / 2), 0, 1); f.ult = f.transformed ? fl : 0;
  } else { f.ultPower = 0.5 + 0.5 * clamp((f.ult || 0) / ULT_MAX, 0, 1); f.ult = 0; }
  f.ultBuf = 0; f.atkBuf = f.spcBuf = f.grabBuf = 0; f.shielding = false; f.ultNerfT = ULT_NERF.time;
  f.vx = f.vy = v.vx = v.vy = 0; v.shielding = false;
  f.action = { type: 'tsukuyomi', t: 0, songT: 0, victim: v, stabbed: 0, home: { fx: f.x, fy: f.y, vx: v.x, vy: v.y } };
  v.action = { type: 'tsukuVictim', t: 0, by: f };
  ultBanner = { t: 1.3, name: CHARACTERS[f.char].grabUlt.name, color: '#ff1a1a', who: f };
  hitstop = Math.max(hitstop, 0.2); shake = Math.max(shake, 10);
  playSharinganSfx();                                            // (the eye opening - its own sound)
  // (the old 25.7s clip - sounds/battle/tsukuyomi.mp3 - doesn't fit the faster ult, so it isn't played for now: playTsuSong)
}
function stepTsukuyomi(f, a, dt) {
  a.songT = (a.songT || 0) + dt / uiRealRate();
  const v = a.victim, H0 = a.home, T = a.songT, C = TSUKU;
  if (!v || !fighters.includes(v) || v.respawnTimer > 0) { f.action = null; stopTsuSong(f); return; }
  Object.assign(f, { x: H0.fx, y: H0.fy, vx: 0, vy: 0 }); Object.assign(v, { x: H0.vx, y: H0.vy, vx: 0, vy: 0 });
  if (v.action && v.action.type !== 'tsukuVictim') v.action = { type: 'tsukuVictim', t: T, by: f };
  a.pose = pose({ lean: 0.05, bob: -4, legA: [0.5, 0.3], legB: [-0.45, 0.25], armA: [0.9, -1.5], armB: [0.3, -0.6] });   // staring them down
  v.action.pose = pose({ lean: -0.1, bob: 0, legA: [0.25, 0.15], legB: [-0.2, 0.1], armA: [0.6, 0.3], armB: [-0.6, 0.3] });
  if (T < C.eye) { shake = Math.max(shake, 3 + 6 * (T / C.eye)); return; }
  if (!a.inWorld) { a.inWorld = true; impactFrame = 0.12; impactAt = { x: (f.x + v.x) / 2, y: f.y - 60, ang: 0, all: true, focus: true, invert: true }; sfx.huge(); }
  // the blades: one, then one from each side, then a flurry
  while (a.stabbed < C.stabs.length && T >= C.stabs[a.stabbed] + C.lunge) {
    a.stabbed++;
    const d = C.stabDmg * (f.ultPower || 1) * powerOf(f);
    v.damage += d; v.hitFlash = 0.12; a.jolt = 0.25;
    shake = Math.max(shake, 8); hitstop = Math.max(hitstop, 0.05); sfx.hit(0.9); playTsuBlade(0.8);
  }
  if (!a.massed && T >= C.mass) {                                 // and then EVERY blade there is, at once
    a.massed = true;
    v.damage += C.massDmg * (f.ultPower || 1) * powerOf(f); v.hitFlash = 0.2; a.jolt = 0.6;
    shake = Math.max(shake, 26); hitstop = Math.max(hitstop, 0.12); sfx.huge(); sfx.hit(1); sfx.clash(true); playTsuBlade(1);
    impactFrame = 0.12; impactAt = { x: v.x, y: v.y - 50, ang: 0, all: true, focus: true, invert: true };
  }
  if (!a.eyesOpen && T >= C.eyes) { a.eyesOpen = true; playSharinganSfx(); }   // (his eyes, opening in the dark)
  if (T > C.swallow) shake = Math.max(shake, 2 + 6 * clamp((T - C.swallow) / (C.back - C.swallow), 0, 1));   // (the world rumbling as the eye takes it)
  a.jolt = Math.max(0, (a.jolt || 0) - dt);
  if (T >= C.back) {                                              // back on the stage: and they're BLASTED away
    v.action = null; f.action = { type: 'land', t: 0, dur: 0.3 };
    impactFrame = 0.14; impactAt = { x: v.x, y: v.y - 50, ang: 0, all: true, focus: true, invert: true };
    knock(v, C.final, Math.sign(v.x - f.x) || f.face, (f.ultPower || 1) * powerOf(f), v.x, v.y - 50);
    hellBurst(v.x, v.y - 50, 30, 700); shake = Math.max(shake, 24); sfx.huge(); sfx.clash(true);
  }
}
// THE SHARINGAN: three black blades curling round a red eye (drawn at x, y, radius r, turned by ang)
function drawSharingan(c, x, y, r, ang, alpha) {
  c.save(); c.globalAlpha = alpha; c.translate(x, y); c.rotate(ang);
  const g = c.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
  g.addColorStop(0, '#e01414'); g.addColorStop(0.75, '#b00808'); g.addColorStop(1, '#6a0000');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#0a0a0a';
  for (let i = 0; i < 3; i++) {                                     // the three curved blades (pinwheel)
    c.save(); c.rotate(i * Math.PI * 2 / 3);
    c.beginPath();
    c.moveTo(r * 0.12, -r * 0.05);
    c.quadraticCurveTo(r * 0.55, -r * 0.1, r * 0.92, -r * 0.55);   // the outer sweep, out to the rim
    c.quadraticCurveTo(r * 0.55, -r * 0.2, r * 0.18, r * 0.16);    // curling back in
    c.closePath(); c.fill();
    c.restore();
  }
  c.fillStyle = '#c40a0a'; c.beginPath(); c.arc(0, 0, r * 0.13, 0, Math.PI * 2); c.fill();   // the red pupil
  c.strokeStyle = '#0a0a0a'; c.lineWidth = Math.max(3, r * 0.07); c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.stroke();
  c.restore();
}
// (drawing - over the world, or the whole screen once they're in the genjutsu)
// THE EYE OPENS (the first 1.6s): everything goes black, then a huge eye opens across the screen - three tomoe spinning in
// it, whirling faster until they twist into the full pinwheel - and it rushes in at you and drags you into the genjutsu.
function drawTsuEye(sc, k, now) {
  sc.fillStyle = `rgba(0,0,0,${clamp(k / 0.12, 0, 1)})`; sc.fillRect(-OX, -OY, SW, SH);
  const open = easeOut(clamp((k - 0.08) / 0.32, 0, 1)), ex = W / 2, ey = H / 2, ew = W * 0.9, eh = H * 0.44 * open;
  if (open > 0) {
    const lid = () => { sc.beginPath(); sc.moveTo(ex - ew / 2, ey); sc.quadraticCurveTo(ex, ey - eh, ex + ew / 2, ey); sc.quadraticCurveTo(ex, ey + eh, ex - ew / 2, ey); sc.closePath(); };
    sc.save(); lid(); sc.fillStyle = '#e9ded2'; sc.fill(); sc.clip();
    const zoom = Math.pow(clamp((k - 0.66) / 0.26, 0, 1), 2), r = H * 0.19 * (1 + 6 * zoom), spin = now * 2 + k * k * 26;
    const morph = clamp((k - 0.42) / 0.16, 0, 1);                   // (three tomoe -> the pinwheel)
    if (morph < 1) {
      sc.save(); sc.globalAlpha = 1 - morph; sc.translate(ex, ey); sc.rotate(spin);
      const g = sc.createRadialGradient(0, 0, r * 0.1, 0, 0, r); g.addColorStop(0, '#e01414'); g.addColorStop(1, '#7a0000');
      sc.fillStyle = g; sc.beginPath(); sc.arc(0, 0, r, 0, Math.PI * 2); sc.fill();
      sc.strokeStyle = 'rgba(10,10,10,0.8)'; sc.lineWidth = r * 0.03; sc.beginPath(); sc.arc(0, 0, r * 0.6, 0, Math.PI * 2); sc.stroke();
      sc.fillStyle = '#0a0a0a'; sc.beginPath(); sc.arc(0, 0, r * 0.17, 0, Math.PI * 2); sc.fill();
      for (let i = 0; i < 3; i++) {                                 // the tomoe: a dot with a curling tail
        const an = i * Math.PI * 2 / 3, tx = Math.cos(an) * r * 0.6, ty = Math.sin(an) * r * 0.6;
        sc.beginPath(); sc.arc(tx, ty, r * 0.11, 0, Math.PI * 2); sc.fill();
        sc.beginPath(); sc.moveTo(tx + Math.cos(an + 1.6) * r * 0.11, ty + Math.sin(an + 1.6) * r * 0.11);
        sc.quadraticCurveTo(Math.cos(an + 0.45) * r * 0.72, Math.sin(an + 0.45) * r * 0.72, Math.cos(an + 0.6) * r * 0.6, Math.sin(an + 0.6) * r * 0.6);
        sc.quadraticCurveTo(Math.cos(an + 0.3) * r * 0.58, Math.sin(an + 0.3) * r * 0.58, tx, ty); sc.fill();
      }
      sc.restore();
    }
    if (morph > 0) drawSharingan(sc, ex, ey, r, spin * 1.3, morph);
    const sh = sc.createLinearGradient(0, ey - eh, 0, ey); sh.addColorStop(0, 'rgba(0,0,0,0.55)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
    sc.fillStyle = sh; sc.fillRect(ex - ew / 2, ey - eh, ew, eh);   // (the upper lid's shadow)
    sc.restore();
    sc.save(); lid(); sc.strokeStyle = '#050505'; sc.lineWidth = 10; sc.stroke(); sc.restore();
  }
  if (k > 0.7) { sc.fillStyle = `rgba(150,0,0,${0.6 * (k - 0.7) / 0.3})`; sc.fillRect(-OX, -OY, SW, SH); }
  if (k > 0.88) { sc.fillStyle = `rgba(255,255,255,${(k - 0.88) / 0.12})`; sc.fillRect(-OX, -OY, SW, SH); }
}
// THE CAMERA inside the genjutsu: cuts, like a cutscene - a wide reveal, then in close on every lurch as they sink (their
// face, then the ground swallowing them), pulled way back as the METEOR comes down, then on the impact
function tsuShot(T, C, P) {
  const { cx, headY, groundY } = P, last = C.stabs[C.stabs.length - 1];
  if (T < C.eye + 0.5) { const u = easeOut((T - C.eye) / 0.5); return { z: lerp(1.45, 1, u), x: cx, y: lerp(headY + 20, H * 0.5, u) }; }
  if (T < last + C.lunge + 0.45) {
    for (let i = 0; i < C.stabs.length; i++) {
      const s0 = C.stabs[i] - 0.15, s1 = C.stabs[i] + C.lunge + 0.45;
      if (T >= s0 && T < s1) return i % 2 ? { z: 1.75 + 0.15 * (T - s0), x: cx, y: groundY - 50 }      // the ground taking them
                                          : { z: 2.3 + 0.15 * (T - s0), x: cx, y: headY + 12 };     // their FACE
    }
    return { z: 1 + 0.04 * Math.sin(T * 0.8), x: cx, y: H * 0.5 };
  }
  if (T < C.swarm) return { z: 1, x: cx, y: H * 0.5 };
  if (T < C.mass - 0.12) { const u = easeOut((T - C.swarm) / (C.mass - 0.12 - C.swarm)); return { z: lerp(1, 0.5, u), x: lerp(cx, cx + 260, u), y: lerp(H * 0.5, -H * 0.1, u) }; }   // (here it comes)
  if (T < C.mass + 0.6) return { z: 0.72, x: cx, y: H * 0.42 };
  if (T < C.swallow) { const u = (T - C.mass - 0.6) / (C.swallow - C.mass - 0.6); return { z: lerp(0.72, 0.85, u), x: cx, y: lerp(H * 0.42, groundY - 160, u) }; }
  return { z: 1, x: cx, y: H * 0.5 };
}
function drawTsukuyomi(f) {
  const a = f.action, v = a.victim, T = a.songT || 0, C = TSUKU, now = performance.now() / 1000, sc = sctx;
  sc.save();
  if (T < C.eye) { drawTsuEye(sc, T / C.eye, now); sc.restore(); return; }
  const t = T - C.eye, fadeIn = clamp(t / 0.35, 0, 1), fadeOut = clamp((C.back - T) / 0.3, 0, 1);
  // ---- the genjutsu world: a blood-red sky, black clouds, a black moon with a red halo ----
  const sky = sc.createLinearGradient(0, -OY, 0, H + OY);
  sky.addColorStop(0, '#4a0404'); sky.addColorStop(0.55, '#b3200f'); sky.addColorStop(1, '#2a0202');
  sc.fillStyle = sky; sc.fillRect(-OX, -OY, SW, SH);
  sc.fillStyle = 'rgba(10,0,0,0.55)';
  for (let i = 0; i < 7; i++) { const cx = ((i * 271 + now * 12) % (W + 400)) - 200, cy = 60 + (i % 3) * 70; sc.beginPath(); sc.ellipse(cx, cy, 160, 26, 0, 0, Math.PI * 2); sc.fill(); }
  const halo = sc.createRadialGradient(W * 0.8, H * 0.2, 40, W * 0.8, H * 0.2, 130); halo.addColorStop(0, 'rgba(255,60,40,0.55)'); halo.addColorStop(1, 'rgba(255,60,40,0)');
  sc.fillStyle = halo; sc.fillRect(W * 0.8 - 130, H * 0.2 - 130, 260, 260);
  if (T < C.mass) { sc.fillStyle = '#0a0000'; sc.beginPath(); sc.arc(W * 0.8, H * 0.2, 46, 0, Math.PI * 2); sc.fill(); }   // the moon, black...
  else if (T < C.swallow) drawSharingan(sc, W * 0.8, H * 0.2, 46 + 14 * clamp((T - C.mass) / 0.4, 0, 1), now * 1.5, 1);        // ...until the big hit: then it's a SHARINGAN
  // ---- the scene, through the camera: they SINK into the ground, up to the waist... then the METEOR ----
  const cx = W * 0.5, groundY = H * 0.8, S = 2.7, sm = (figureOf(v).sizeMul || 1), figH = 100 * S * sm;
  let sunk = 0; for (const st of C.stabs) sunk += easeOut(clamp((T - st - C.lunge) / 0.25, 0, 1));   // (each lurch: down they go)
  const depth = figH * (0.06 + 0.056 * sunk),   // (down to the WAIST - no further)
        vFoot = groundY + depth, headY = vFoot - 90 * S * sm;
  const jolt = a.jolt || 0, jx = Math.sin(now * 90) * 6 * jolt, hit = T >= C.mass, ht = T - C.mass;
  const cam2 = tsuShot(T, C, { cx, headY, groundY });
  const shk = hit && ht < 1.2 ? (1.2 - ht) * 18 : 0;
  sc.save(); sc.translate(W / 2 + (Math.random() - 0.5) * shk, H / 2 + (Math.random() - 0.5) * shk); sc.scale(cam2.z, cam2.z); sc.translate(-cam2.x, -cam2.y);
  const ctx0 = ctx; ctx = sc;
  sc.fillStyle = '#1a0202'; sc.fillRect(-3000, groundY, 6000, 3000);                                    // the ground: black, veined red
  sc.strokeStyle = 'rgba(200,30,20,0.35)'; sc.lineWidth = 3;
  for (let i = 0; i < 14; i++) { const x0 = cx + (hash(i * 3.3) - 0.5) * 2600; sc.beginPath(); sc.moveTo(x0, groundY + 4); sc.lineTo(x0 + (hash(i * 5.1) - 0.5) * 300, groundY + 60 + hash(i) * 200); sc.stroke(); }
  // the pool of black the ground has turned to, rippling - and THEM, sinking into it (in black and white)
  if (!hit) {
    sc.fillStyle = '#050000'; sc.beginPath(); sc.ellipse(cx, groundY + 6, 190, 30, 0, 0, Math.PI * 2); sc.fill();
    for (let k = 0; k < 3; k++) { const u = ((now * 0.6 + k / 3) % 1); sc.strokeStyle = `rgba(220,40,30,${0.6 * (1 - u)})`; sc.lineWidth = 3; sc.beginPath(); sc.ellipse(cx, groundY + 6, 60 + 200 * u, 10 + 30 * u, 0, 0, Math.PI * 2); sc.stroke(); }
    sc.save(); sc.beginPath(); sc.rect(-4000, -4000, 8000, groundY + 4006); sc.clip();
    sc.filter = 'grayscale(1) contrast(1.4) brightness(1.35)';
    // their NORMAL side-on figure, thrashing, arms clawing up out of the tar (no cross, no front-on body)
    const w = Math.sin(now * 14), w2 = Math.sin(now * 11 + 1), sq = jolt * 0.35;
    const tp = pose({ lean: -0.15 + 0.12 * w2 - sq, bob: 0, legA: [0.3 + 0.15 * w, 0.5], legB: [-0.3 - 0.1 * w2, 0.4],
                      armA: [2.5 + 0.35 * w - sq, -0.7], armB: [-2.3 + 0.35 * w2 + sq, 0.8] });
    sc.save(); sc.globalAlpha = fadeIn * fadeOut; sc.translate(cx + jx, vFoot); sc.scale(S, S);
    drawFigure({ ...figureOf(v), x: 0, y: 0, vx: 0, vy: 0, face: v.face || 1, squash: 0, pose: tp }, { alpha: fadeIn * fadeOut });
    sc.restore();
    sc.restore();
    sc.fillStyle = '#050000'; sc.beginPath(); sc.ellipse(cx, groundY + 6, 120, 18, 0, 0, Math.PI); sc.fill();   // (the black lapping over them)
  }
  // ---- THE METEOR: a mountain of black rock, red-hot cracks glowing, falling out of the red sky straight onto them ----
  const R = 540, mx0 = cx + 1300, my0 = -1300, mx1 = cx, my1 = groundY - R * 0.2;
  const drawRock = (x, y, glow) => {
    sc.save(); sc.translate(x, y);
    const gl = sc.createRadialGradient(0, 0, R * 0.6, 0, 0, R * 1.5); gl.addColorStop(0, `rgba(255,90,30,${0.5 * glow})`); gl.addColorStop(1, 'rgba(255,60,20,0)');
    sc.fillStyle = gl; sc.beginPath(); sc.arc(0, 0, R * 1.5, 0, Math.PI * 2); sc.fill();
    sc.fillStyle = '#160a0a'; sc.beginPath();
    for (let k = 0; k < 18; k++) { const an = k / 18 * Math.PI * 2, rr = R * (0.88 + 0.14 * hash(k * 2.7)); k ? sc.lineTo(Math.cos(an) * rr, Math.sin(an) * rr) : sc.moveTo(Math.cos(an) * rr, Math.sin(an) * rr); }
    sc.closePath(); sc.fill();
    sc.fillStyle = 'rgba(80,20,15,0.6)'; for (let k = 0; k < 6; k++) { sc.beginPath(); sc.arc((hash(k * 4.1) - 0.5) * R * 1.2, (hash(k * 6.3) - 0.5) * R * 1.2, R * (0.08 + 0.1 * hash(k)), 0, Math.PI * 2); sc.fill(); }   // (craters)
    sc.strokeStyle = `rgba(255,${120 + 60 * glow},40,${0.5 + 0.5 * glow})`; sc.lineWidth = 6;
    for (let k = 0; k < 7; k++) { let an = hash(k * 8.8) * 6.3, px = 0, py = 0; sc.beginPath(); sc.moveTo(px, py); for (let j = 0; j < 4; j++) { an += (hash(k * 3 + j) - 0.5) * 1.2; px += Math.cos(an) * R * 0.24; py += Math.sin(an) * R * 0.24; sc.lineTo(px, py); } sc.stroke(); }
    sc.restore();
  };
  if (T >= C.swarm - 0.6 && !hit) {
    const u = clamp((T - C.swarm) / (C.mass - C.swarm), 0, 1), e = Math.pow(u, 1.5), x = lerp(mx0, mx1, e), y = lerp(my0, my1, e);
    const dx = mx1 - mx0, dy = my1 - my0, dl = Math.hypot(dx, dy), nx = dx / dl, ny = dy / dl;
    const tr = sc.createLinearGradient(x, y, x - nx * 1400, y - ny * 1400); tr.addColorStop(0, 'rgba(255,120,40,0.85)'); tr.addColorStop(0.4, 'rgba(200,30,10,0.45)'); tr.addColorStop(1, 'rgba(120,0,0,0)');
    sc.fillStyle = tr; sc.beginPath(); sc.moveTo(x + ny * R * 0.95, y - nx * R * 0.95); sc.lineTo(x - nx * 1400, y - ny * 1400); sc.lineTo(x - ny * R * 0.95, y + nx * R * 0.95); sc.closePath(); sc.fill();   // its burning tail
    if (u > 0.4) { sc.fillStyle = `rgba(0,0,0,${0.5 * (u - 0.4) / 0.6})`; sc.beginPath(); sc.ellipse(cx, groundY + 8, R * (0.4 + u), 30 + 20 * u, 0, 0, Math.PI * 2); sc.fill(); }   // (its shadow growing over them)
    drawRock(x, y, 1);
  }
  if (hit) {                                                       // IMPACT: the shockwave, the debris - and it sits there in its crater
    const ring = ht * 1900, ra = clamp(1 - ht / 0.9, 0, 1);
    if (ra > 0) { sc.strokeStyle = `rgba(255,210,160,${ra})`; sc.lineWidth = 30 * ra + 4; sc.beginPath(); sc.ellipse(cx, groundY, ring, ring * 0.2, 0, 0, Math.PI * 2); sc.stroke(); }
    drawRock(cx, groundY + R * 0.35, clamp(1 - ht / 3, 0.15, 1));
    sc.fillStyle = '#1a0202'; sc.fillRect(-3000, groundY + R * 0.5, 6000, 3000);
    sc.fillStyle = '#2a0a06'; sc.beginPath(); sc.moveTo(cx - R * 1.7, groundY + 2); sc.quadraticCurveTo(cx - R * 1.3, groundY - 110, cx - R * 0.9, groundY + 40); sc.lineTo(cx + R * 0.9, groundY + 40); sc.quadraticCurveTo(cx + R * 1.3, groundY - 110, cx + R * 1.7, groundY + 2); sc.lineTo(cx + R * 1.7, groundY + R * 0.6); sc.lineTo(cx - R * 1.7, groundY + R * 0.6); sc.closePath(); sc.fill();   // (the crater's thrown-up rim)
    for (let k = 0; k < 22; k++) {                                 // debris flying out
      const tt = ht - hash(k) * 0.15; if (tt <= 0 || tt > 1.6) continue;
      const vx0 = (hash(k * 2.2) - 0.5) * 3000, vy0 = -700 - hash(k * 3.3) * 1500, x = cx + vx0 * tt, y = groundY - 30 + vy0 * tt + 1500 * tt * tt;
      sc.fillStyle = k % 3 ? '#140808' : '#ff6a2a'; sc.fillRect(x - 9, y - 9, 18 + hash(k) * 16, 14 + hash(k * 9) * 12);
    }
    for (let k = 0; k < 9; k++) {                                  // smoke rolling up off it
      const u = ((ht * 0.25 + k / 9) % 1), x = cx + (hash(k * 5.5) - 0.5) * 1100 + Math.sin(ht + k) * 30, y = groundY - 60 - u * 420;
      sc.fillStyle = `rgba(40,12,10,${0.55 * (1 - u) * clamp(ht / 0.4, 0, 1)})`; sc.beginPath(); sc.arc(x, y - R * 0.3, 110 + u * 140, 0, Math.PI * 2); sc.fill();
    }
  }
  ctx = ctx0;
  sc.restore();
  // ---- black feathers drifting down through it all ----
  for (let i = 0; i < 16; i++) {
    const sp = 30 + hash(i * 5.1) * 50, big = i < 4 ? 2.4 : 1;
    const x = ((hash(i * 1.7) * (W + 300) + now * (14 + hash(i * 2.3) * 20)) % (W + 300)) - 150, y = ((hash(i * 3.9) * (H + 200) + now * sp * big) % (H + 200)) - 100;
    const r = (7 + hash(i * 4.4) * 7) * big, an = Math.sin(now * 1.7 + i) * 0.8 + i;
    sc.save(); sc.globalAlpha = (i < 4 ? 0.55 : 0.85) * fadeIn * fadeOut; sc.translate(x, y); sc.rotate(an);
    sc.fillStyle = '#050505'; sc.beginPath(); sc.ellipse(0, 0, r * 0.38, r, 0, 0, Math.PI * 2); sc.fill();
    sc.strokeStyle = '#3a0a0a'; sc.lineWidth = 1.2; sc.beginPath(); sc.moveTo(0, -r); sc.lineTo(0, r * 1.35); sc.stroke();
    sc.restore();
  }
  // ---- the moon's SHARINGAN comes down and swallows everything ----
  if (T >= C.swallow) {
    const u = clamp((T - C.swallow) / (C.back - C.swallow - 0.3), 0, 1), e = u * u;
    const R = lerp(60, Math.hypot(SW, SH) * 0.75, e), mx = lerp(W * 0.8, W * 0.5, easeOut(u)), my = lerp(H * 0.2, H * 0.48, easeOut(u));
    sc.fillStyle = `rgba(0,0,0,${0.5 * u})`; sc.fillRect(-OX, -OY, SW, SH);
    drawSharingan(sc, mx, my, R, now * (1.5 + 5 * e), 1);
  }
  // ---- and then the illusion CRACKS apart, like glass ----
  if (T > C.back - 0.65) {
    const u = clamp((T - (C.back - 0.65)) / 0.5, 0, 1), L = Math.hypot(SW, SH) * 0.7 * easeOut(u);
    for (let i = 0; i < 11; i++) {
      let an = i * Math.PI * 2 / 11 + hash(i * 9.1), x = W / 2, y = H / 2, d = 0;
      sc.beginPath(); sc.moveTo(x, y);
      while (d < L) { const st = 40 + hash(i * 13 + d) * 50; an += (hash(i * 7 + d * 0.1) - 0.5) * 0.7; x += Math.cos(an) * st; y += Math.sin(an) * st; d += st; sc.lineTo(x, y); }
      sc.strokeStyle = '#000'; sc.lineWidth = 7; sc.stroke(); sc.strokeStyle = '#fff'; sc.lineWidth = 2.5; sc.stroke();
    }
  }
  // ---- the hours going by in there ----
  { const u = clamp(t / (C.swallow - C.eye), 0, 1), hrs = 1 + Math.floor(71 * Math.pow(u, 0.85));
    sc.save(); sc.globalAlpha = fadeIn * fadeOut; sc.font = hudFont(20); sc.textAlign = 'right'; sc.lineWidth = 6; sc.strokeStyle = '#000'; sc.fillStyle = hrs >= 72 ? '#ffffff' : '#ff3a2a';
    const txt = `HOUR ${hrs} / 72`; sc.strokeText(txt, W - 34, 54 + 38); sc.fillText(txt, W - 34, 54 + 38); sc.restore(); }
  if (jolt > 0.15) { sc.fillStyle = `rgba(255,255,255,${(jolt - 0.15) * 1.2})`; sc.fillRect(-OX, -OY, SW, SH); }   // (each stab: a white flash)
  if (t < 0.3) { sc.fillStyle = `rgba(255,255,255,${1 - t / 0.3})`; sc.fillRect(-OX, -OY, SW, SH); }
  if (T >= C.mass && T < C.mass + 0.5) { sc.fillStyle = `rgba(255,30,30,${0.8 * (1 - (T - C.mass) / 0.5)})`; sc.fillRect(-OX, -OY, SW, SH); }   // (the big hit: a red flash)
  if (T > C.back - 0.3) { sc.fillStyle = `rgba(255,255,255,${1 - fadeOut})`; sc.fillRect(-OX, -OY, SW, SH); }
  sc.fillStyle = '#000'; sc.fillRect(-OX, -OY, SW, 54 + OY); sc.fillRect(-OX, H - 54, SW, 54 + OY);   // letterbox
  sc.restore();
}

// ---------------- COLBY: SIDE + I (transformed) - PRIMARY LOTUS (Rock Lee vs Gaara) ----------------
// sounds/battle/colby-lotus.mp3 plays from the start, and everything is timed to it, shot for shot:
//   0 - 2.81   (quick - to get to the action) he tears off his LEG WEIGHTS: the first (0.67: it craters the floor), then the
//              second (1.47: another crater) - SMIRKS (2.22) - and drops into Lee's stance, all on the beat
//   12.75      the match starts again - he POWERS UP (blue flashes)... and at 14.6 he's GONE: a dash, homing in on the nearest
//              foe. They see it coming (a Z vanish / perfect block slips it). Miss = the song stops, that's it.
//   HIT        the match stops again. 15 - 16.5 he blurs around them; 16.5 the first blow - a burst of dust off them; 17.5 -
//              19.75 he circles them faster than they can turn; 20.75 a punch in the face; 23 a kick from above (the floor
//              rings); 24 behind them - they swing at nothing; 25.25 a kick to the face; 26.75 / 29.25 he RICOCHETS round them,
//              hitting them every pass, juggling them higher; 30.25 the music drops away - he GRABS them in mid-air, turns
//              them both upside down, and hangs there... and on the DROP (31.12) he slams the pair of them into the ground:
//              PRIMARY LOTUS. They're BURIED in it, up to the waist - he's on his feet again as the phrase ends (32.65) and
//              the match starts again with them still stuck there
// (everything after the slam - the kick back up, the bandage and the drill - is gone, and the opening's cut right down. From
// 12.75 on, the times below are the ORIGINAL clip's; leeClipT turns the ult's own clock into them. The MUSIC is one unbroken
// piece of the song, cut to start on a hit, 5.19s later than it used to: it goes quiet 20.2s in, and its drop - 21.18s in - is
// the slam)
const leeClipT = s => s < 2.81 ? s : s + 9.94;
const LOTUS = { grab: 30.25, hang: 30.5, plunge: 30.9, slam: 31.12, up: 31.75, len: 32.65, fade: 0.5, high: 470, vol: 1.0, drop1: 0.67, drop2: 1.47, smirk: 2.22, stance: 2.56, glitch: 2.56, power: 12.75, dash: 14.6, dashDur: 0.32, reach: 1700,
  dmg: { blow: 3, punch: 3.5, axe: 3.5, face: 4, pass: 0.45, blitz: 0.24, lotus: 20 },   // (lotus: the one slam does what the stomp, the kick up, the drill and the launch did between them)
  dust: '#d9c9a0', blue: '#7fd8ff', bandage: '#f4f1e8' };
function playLeeSong(f) {
  stopLeeSong(f);
  if (!soundOn) return null;
  let el; try { el = new Audio('sounds/battle/colby-lotus.mp3'); } catch (e) { return null; }
  el.preload = 'auto'; el.volume = clamp(LOTUS.vol * settings.master * settings.music * 1.6, 0, 1);
  el.play().catch(() => {});
  const h = { el, at: performance.now() }; f.leeSong = h;
  return h;
}
function stopLeeSong(f) { if (f && f.leeSong) { try { f.leeSong.el.pause(); } catch (e) {} f.leeSong = null; } }
function startLotusComeback(f) {
  f.lotusUsed = true;                                            // (once a match)
  const x = clamp(f.x, BLAST.left + 160, BLAST.right - 160), y = clamp(f.y, BLAST.top + 160, STAGE.y);   // (LAST STAND: right where he went out - not back on the stage)
  const fy = floorAt(x), onFloor = y >= fy - 4 && x >= stageL() && x <= stageR();   // (THE RING: on the mat, not in the box)
  Object.assign(f, { x, y: onFloor ? fy : y, vx: 0, vy: 0, ground: onFloor, onPlatform: null, respawnTimer: 0, shielding: false, invuln: 0 });
  f.ultPower = 1;
  // ...and powered up, he's 8% faster for the rest of the match (his own stats, and the ones under a transformation)
  for (const st of [f.stats, f.baseStats, f.formBase]) if (st) { st.runSpeed *= 1.08; st.airSpeed *= 1.08; st.jumpVel *= 1.04; st.doubleJumpVel *= 1.04; }
  ultBanner = { t: 1.6, title: 'COMEBACK', name: 'LAST STAND', color: CG_CB.cyan, who: f };
  shake = Math.max(shake, 10); sfx.hit(1);
  startCgComeback(f);                                              // (it used to be PRIMARY LOTUS - see startLeeLotus)
}
function startLeeLotus(f, comeback = false) {
  f.vx = f.vy = 0; f.shielding = false; f.atkBuf = f.spcBuf = f.jumpBuf = f.grabBuf = 0;
  const gy = f.ground ? f.y : floorAt(f.x);
  f.action = { type: 'leeUlt', t: 0, songT: 0, freeze: true, comeback, ev: new Set(), weights: [], craters: [], x0: f.x, y0: f.y, gy,
               cam: { x: f.x, y: f.y - 50, z: 1.5, speed: 4 } };
  playLeeSong(f);
}
// (the leg weights: a dark block falls from his shin and craters the floor)
function leeDropWeight(f, a, side) {
  const x = f.x + side * 8 * f.face, y = f.y - 22;
  a.weights.push({ x, y, vy: 0, side, landed: false });
}
// COMEBACKS go after whoever KNOCKED THEM OUT (if that was a clone - or they're gone - the nearest opponent instead)
function comebackFoe(f) {
  const k = f.lastHitBy;
  return k && !k.minion && fighters.includes(k) && !allies(f, k) && k.respawnTimer <= 0 && !k.out && !k.dead ? k : null;
}
function leeFoeFor(f, anyRange = false) {
  if (anyRange) { const k = comebackFoe(f); if (k) return k; }
  let best = null, bd = Infinity;
  for (const o of fighters) {
    if (o === f || o.minion || allies(f, o) || o.out || o.respawnTimer > 0 || o.dead || o.halo > 0) continue;
    const d = Math.hypot(o.x - f.x, o.y - f.y); if (d < bd && (anyRange || d < LOTUS.reach)) { bd = d; best = o; }
  }
  return best;
}
function stepLeeLotus(f, a, dt) {
  if (a.cg) return stepCgComeback(f, a, dt);                    // (his comeback now: LAST STAND - see stepCgComeback)
  a.songT += dt / uiRealRate();
  // (offline: LOCKED to the song itself - so the slam lands on its hit even if the audio started a beat late. Online the
  //  match's own clock rules, so every computer agrees.)
  if (f.leeSong && f.leeSong.el && !f.leeSong.el.paused && !netActive()) { const ct = f.leeSong.el.currentTime; if (ct > 0.05 && Math.abs(ct - a.songT) < 0.6) a.songT = ct; }
  const C = LOTUS, T = leeClipT(a.songT), ev = k => (a.ev.has(k) ? false : (a.ev.add(k), true));
  const pw = (f.ultPower || 1) * powerOf(f);
  // ---- the leg weights falling (any time) ----
  for (const w of a.weights) if (!w.landed) {
    w.vy += 5200 * dt; w.y += w.vy * dt;
    const floor = (w.x > stageL() - 10 && w.x < stageR() + 10) ? STAGE.y : Infinity;
    if (w.y >= floor - 6) {
      w.y = floor - 6; w.landed = true;
      a.craters.push({ x: w.x, y: STAGE.y, r: 46 });
      shake = Math.max(shake, 26); camPunch = 1; sfx.slam(); sfx.hit(1);
      dust(w.x, STAGE.y, 26, 2.6); ring(w.x, STAGE.y - 6);
      burst(w.x, STAGE.y - 4, ['#8a7d6a', '#5a5246', C.dust], 30, -Math.PI / 2, 1.3, 700, { grav: 1400 });
      impactFrame = Math.max(impactFrame, 0.05); impactAt = { x: w.x, y: STAGE.y - 10, ang: 0, all: false, focus: true };
    }
  }
  // ================= BEFORE THE DASH =================
  if (!a.victim) {
    f.vx = f.vy = 0;
    const grounded = f.ground || f.y >= a.gy - 1;
    const P = (lean, bob, legA, legB, armA, armB) => pose({ lean, bob, legA, legB, armA, armB });
    if (T < C.drop2 + 0.22) {                                    // TAKING THEM OFF: bent double, both hands at his shin
      const second = T > C.drop1 + 0.16, k = (T - (second ? C.drop1 + 0.16 : 0)) / ((second ? C.drop2 : C.drop1) - (second ? C.drop1 + 0.16 : 0));
      a.pose = P(0.95, -18, second ? [0.15, 1.5] : [0.6, 1.3], second ? [-0.6, 1.4] : [-0.2, 1.6], [0.25 + 0.1 * Math.sin(T * 9), -0.3], [0.1, -0.2]);
      if (T >= C.drop1 - 0.14 && ev('w1')) leeDropWeight(f, a, 1);
      if (T >= C.drop2 - 0.14 && ev('w2')) leeDropWeight(f, a, -1);
      a.cam.x = f.x; a.cam.y = f.y - 10; a.cam.z = 1.9 - 0.2 * clamp(k, 0, 1); a.cam.speed = 4;
    } else if (T < C.stance) {                                    // straightening up... and that SMIRK
      const k = clamp((T - C.drop2 - 0.22) / 0.32, 0, 1);
      a.pose = P(0.95 * (1 - k) + 0.02, -18 * (1 - k) - 3, [0.3, 0.3], [-0.3, 0.3], [0.2, -0.3], [-0.2, -0.3]);
      if (T >= C.smirk) { a.cam.x = f.x + f.face * 8; a.cam.y = f.y - 92; a.cam.z = 2.6; a.cam.speed = 9; if (ev('smirk')) { sfx.parry(); camPunch = 1; } }
      else { a.cam.x = f.x; a.cam.y = f.y - 50; a.cam.z = 1.5; a.cam.speed = 3; }
    } else if (T < C.power) {                                     // LEE'S STANCE: front hand out, palm up - the other behind his back
      const bob = Math.sin(T * 3) * 1.5;
      a.pose = P(0.18, -11 + bob, [0.95, 0.75], [-0.75, 0.6], [1.45, -0.35], [-1.25, -1.7]);
      a.cam.x = f.x + f.face * 40; a.cam.y = f.y - 55; a.cam.z = 1.35; a.cam.speed = 2;
      if (T >= C.glitch && ev('glitch')) { sfx.vanish(0.5); }
    } else if (T < C.dash) {                                      // POWERING UP - and the world's free again: they can see it coming
      if (ev('unfreeze')) { if (!a.comeback) a.freeze = false; sfx.beam(0.5); }   // (the comeback: the match stays stopped - it's his moment)
      const k = (T - C.power) / (C.dash - C.power);
      a.pose = P(0.12, -13, [0.85, 0.85], [-0.85, 0.85], [0.55, -1.3], [-0.45, -1.3]);
      if (Math.random() < dt * 30) bolt(f.x + (Math.random() - 0.5) * 50, f.y - Math.random() * 100, Math.random() * Math.PI * 2, 20 + 40 * k, 0.05, Math.random() < 0.5 ? '#ffffff' : C.blue);
      if (Math.random() < dt * 40) particles.push({ x: f.x + (Math.random() - 0.5) * 60, y: f.y - Math.random() * 20, vx: 0, vy: -200 - Math.random() * 300, life: 0.4, max: 0.4, size: 2, color: C.blue, type: 'bit', grav: 0 });
      for (const tq of [13.0, 13.5, 14.25]) if (T >= tq && ev('flash' + tq)) { impactFrame = Math.max(impactFrame, 0.05); impactAt = { x: f.x, y: f.y - 50, ang: 0, all: true, focus: true }; shake = Math.max(shake, 8); }
      a.cam.x = f.x; a.cam.y = f.y - 50; a.cam.z = 1.25; a.cam.speed = 5;
    } else {                                                      // THE DASH: gone - straight at them
      if (!a.dashFrom) {
        a.dashFrom = { x: f.x, y: f.y }; a.target = leeFoeFor(f, a.comeback);
        ghosts.push({ fig: figureOf(f), life: 0.3, max: 0.3, color: '#ffffff' });
        burst(f.x, f.y - 50, ['#ffffff', C.blue], 20, 0, Math.PI, 600, { grav: 0 }); sfx.whoosh(true); sfx.vanish(1);
        dust(f.x, f.y, 12, 1.6);
        if (!a.target) { a.missed = true; }
      }
      const tg = a.target, u = clamp((T - C.dash) / C.dashDur, 0, 1);
      if (tg && !a.missed) {
        f.x = lerp(a.dashFrom.x, tg.x - Math.sign(tg.x - a.dashFrom.x || f.face) * 50, u); f.y = lerp(a.dashFrom.y, tg.y, u);
        f.face = Math.sign(tg.x - a.dashFrom.x) || f.face;
        a.pose = P(0.9, -4, [-0.3, 0.2], [-0.5, 0.3], [-1.2, 0.2], [-1.0, 0.3]);
        if (Math.random() < dt * 60) ghosts.push({ fig: figureOf(f), life: 0.18, max: 0.18, color: C.blue });
        a.cam.x = f.x; a.cam.y = f.y - 50; a.cam.z = 1.0; a.cam.speed = 10;
        if (u >= 1) {
          const hx = f.x + f.face * 30, hy = f.y - 55;
          if (!fighters.includes(tg) || tg.respawnTimer > 0 || (!a.comeback && isIntangible(tg))) { tg.dodgedFlash = 0.35; a.missed = true; }
          else if (!a.comeback && dashUltParried(f, tg, hx, hy)) { a.missed = true; f.ult = Math.min(f.ult || 0, ULT_MAX / 2); }
          else {                                                  // CAUGHT: the match stops again - and it all plays out
            a.victim = tg; a.freeze = true; tg.shielding = false; tg.vx = tg.vy = 0;
            tg.action = { type: 'leeVictim', t: 0, by: f };
            const sL = stageDef.ring ? ringL() - 180 : stageL(), sR = stageDef.ring ? ringR() + 180 : stageR();   // (THE RING: it plays out on the mat)
            a.cx = clamp(tg.x, sL + 380, sR - 380); a.gy = floorAt(a.cx);
            impactFrame = 0.1; impactAt = { x: hx, y: hy, ang: 0, all: true, focus: true, invert: true };
            shake = Math.max(shake, 14); sfx.hit(1);
          }
        }
      } else a.missed = true;
      if (a.missed) {                                             // MISSED: he skids to a stop - the song cuts out
        if (ev('miss')) { stopLeeSong(f); sfx.whoosh(false); painTexts.push({ x: f.x, y: f.y - 140, t: 0.6, max: 0.6, text: 'MISSED', big: false }); }
        f.action = { type: 'land', t: 0, dur: 0.4 };
      }
    }
    if (!grounded && f.action === a) f.y = Math.min(f.y, a.gy);
    return;
  }
  // ================= THE FIGHT (the match is stopped; every beat on the clip) =================
  const v = a.victim;
  if (!fighters.includes(v) || v.respawnTimer > 0) { stopLeeSong(f); f.action = { type: 'land', t: 0, dur: 0.3 }; return; }
  if (v.action && v.action.type !== 'leeVictim') v.action = { type: 'leeVictim', t: 0, by: f };
  const cx = a.cx, gy = a.gy, P = (lean, bob, legA, legB, armA, armB, extra) => ({ ...pose({ lean, bob, legA, legB, armA, armB }), ...(extra || {}) });
  const put = (g, x, y) => { g.x = x; g.y = y; g.vx = g.vy = 0; g.ground = y >= gy - 1; g.onPlatform = null; };
  const vPose = p => { if (v.action) v.action.pose = p; };
  const STAND = P(0.02, -4, [0.3, 0.25], [-0.3, 0.25], [0.25, -0.4], [-0.25, -0.4]);
  const STAG = P(-0.45, -6, [0.6, 0.5], [-0.5, 0.25], [-0.7, 0.7], [0.9, 0.6]);
  const SWING = P(0.5, -6, [0.8, 0.4], [-0.7, 0.3], [2.2, -0.2], [-0.4, -0.6]);
  const WRAP = P(0, 0, [0.06, 0.02], [-0.06, 0.02], [0.08, 0], [-0.08, 0]);
  const hitV = (dmg, dir, big) => {
    v.damage += dmg * pw; if (v.minion && v.owner && v.owner.respawnTimer <= 0) v.owner.damage += dmg * pw * cloneLink(v.owner, v);
    v.hitFlash = 0.12; hitstop = Math.max(hitstop, big ? 0.08 : 0.04); shake = Math.max(shake, big ? 22 : 10); sfx.hit(1); if (big) sfx.clash(true);
    burst(v.x, v.y - 55, ['#ffffff', C.blue, '#ffe066'], big ? 22 : 10, dir > 0 ? 0 : Math.PI, 0.9, 600, { grav: 0 });
    particles.push({ x: v.x, y: v.y - 55, vx: 0, vy: 0, life: 0.1, max: 0.1, r: big ? 30 : 18, type: 'impact' });
    if (big) { impactFrame = Math.max(impactFrame, 0.06); impactAt = { x: v.x, y: v.y - 55, ang: 0, all: true, focus: true, invert: true }; }
  };
  const blood = () => { for (let k = 0; k < 6; k++) particles.push({ x: v.x + (Math.random() - 0.5) * 10, y: v.y - 80, vx: (Math.random() - 0.5) * 200, vy: -100 - Math.random() * 200, life: 0.6, max: 0.6, size: 2, color: '#b0121a', type: 'bit', grav: 900 }); };
  const trail = (col = C.blue) => { if ((a.ghostT = (a.ghostT || 0) - dt) <= 0) { a.ghostT = 0.02; ghosts.push({ fig: figureOf(f), life: 0.2, max: 0.2, color: col }); } };
  const circle = (r, spd, y0) => { const ang = T * spd; put(f, cx + Math.cos(ang) * r, gy - Math.max(0, Math.sin(ang * 1.7)) * 70 - (y0 || 0)); f.face = Math.sign(cx - f.x) || f.face; a.pose = P(0.9, -4, [-0.3, 0.2], [-0.5, 0.3], [-1.2, 0.2], [-1.0, 0.3]); trail(); };
  const camOn = (x, y, z, sp = 4) => { a.cam.x = x; a.cam.y = y; a.cam.z = z; a.cam.speed = sp; };
  const side = a.side || (a.side = Math.sign(f.x - v.x) || -1);   // (which side of them he fights from)
  // where they are: on their feet in the middle, unless the beat says otherwise (set below)
  let vx = cx, vy = gy;
  v.face = Math.sign(f.x - v.x) || v.face;
  // THE MELEE (15 - 31): they're a real body - every hit KNOCKS them (flying, bouncing off the floor, juggled in the air),
  // and he chases them down from a new angle every time
  const Vb = a.V || (a.V = { x: cx, y: gy, vx: 0, vy: 0, spin: 0, spinV: 0, stun: 0 });
  const sL = stageL() + 120, sR = stageR() - 120;
  if (T < C.grab) {
    {                                                              // (their body moving under its own momentum)
      Vb.vy += 2600 * dt; Vb.x += Vb.vx * dt; Vb.y += Vb.vy * dt;
      if (Vb.x < sL || Vb.x > sR) { Vb.x = clamp(Vb.x, sL, sR); Vb.vx = -Vb.vx * 0.5; }
      if (Vb.y >= gy) {
        Vb.y = gy;
        if (Vb.vy > 500) { Vb.vy = -Vb.vy * 0.38; dust(Vb.x, gy, 10, 1.8); sfx.hit(0.5); }   // (BOUNCE off the floor)
        else { Vb.vy = 0; Vb.vx *= Math.max(0, 1 - 7 * dt); Vb.spinV = 0; Vb.spin = approach(Vb.spin, 0, 12 * dt); }
      } else Vb.vx *= 1 - 0.4 * dt;
      if (Vb.y < gy - C.high + 60) { Vb.y = gy - C.high + 60; Vb.vy = Math.max(Vb.vy, 0); }   // (kept on the screen)
      Vb.spin += Vb.spinV * dt;
    }
    Vb.stun = Math.max(0, Vb.stun - dt);
    put(v, Vb.x, Vb.y);
  }
  const air = Vb.y < gy - 2;
  const knockV = (dmg, ix, iy, big, spinV = 0) => { hitV(dmg, Math.sign(ix) || 1, big); Vb.vx = ix; Vb.vy = iy; Vb.spinV = spinV; Vb.stun = 0.5; if (iy < -50) Vb.y = Math.min(Vb.y, gy - 3); };
  const TUMBLE = P(-0.3, 0, [0.5, 0.6], [-0.4, 0.5], [-0.8, 0.5], [0.9, 0.4]);
  const vLook = def => vPose(air ? { ...TUMBLE, spin: Vb.spin } : Vb.stun > 0 ? STAG : def);
  const dirAway = () => Math.sign(v.x - f.x) || -side;            // (a hit sends them AWAY from him)
  const at = (dx, dy) => put(f, v.x + dx, Math.min(gy, v.y + dy));
  // his strikes (each one its own shape)
  const JAB = P(0.5, -6, [0.9, 0.4], [-0.8, 0.3], [1.6, 0], [-0.6, -0.8]);
  const CROSS = P(0.6, -8, [1.0, 0.5], [-0.9, 0.4], [-0.5, -0.6], [1.6, 0]);
  const KNEE = P(0.1, -14, [1.9, 2.0], [-0.3, 0.3], [0.6, -1.4], [0.3, -1.3]);
  const RKICK = P(-0.35, -8, [1.7, 0.05], [-0.4, 0.4], [-0.8, -0.6], [1.2, -0.4]);
  const SPINK = { ...P(-0.5, -8, [1.8, 0.0], [-0.3, 0.5], [-1.0, -0.4], [1.0, -0.4]), spin: 0 };
  const SWEEP = P(0.7, -26, [1.55, 0.05], [-1.1, 1.8], [-0.6, -0.4], [0.5, -0.4]);
  const AXE = P(0.25, -4, [0.15, -0.1], [-0.6, 1.2], [2.4, -0.4], [-2.2, -0.4]);
  const FLYK = P(-0.2, -6, [1.75, 0.0], [-0.9, 1.4], [-1.0, -0.5], [1.4, -0.5]);
  const ELBOW = P(0.7, -8, [0.9, 0.5], [-0.8, 0.4], [2.6, 2.3], [-0.6, -0.8]);
  const RUN = P(0.9, -4, [-0.3, 0.2], [-0.5, 0.3], [-1.2, 0.2], [-1.0, 0.3]);
  const STANCE = P(0.18, -11, [0.95, 0.75], [-0.75, 0.6], [1.45, -0.35], [-1.25, -1.7]);
  const LOW = P(0.9, -28, [1.2, 2.0], [-0.9, 1.8], [0.6, -0.4], [-0.4, -0.5]);
  const face = () => { f.face = Math.sign(v.x - f.x) || f.face; v.face = air ? v.face : (Math.sign(f.x - v.x) || v.face); };
  // A BLITZ: he streaks through them from one side to the other, again and again - a new angle and a new strike every
  // pass, and EVERY pass lands (they're bounced about between the hits - juggled, if they're in the air)
  const STRIKES = [JAB, RKICK, KNEE, ELBOW, FLYK, CROSS];
  const blitz = (t0, per, key, airy, camZ0 = 1.0) => {
    const passT = Math.max(0, (T - t0) / per), i = Math.floor(passT), u = passT - i, R0 = 300;
    const ang0 = i * 2.39 + key.length, ang1 = ang0 + Math.PI + (hash(i * 3.3 + key.length) - 0.5) * 1.0;
    const yc = v.y - 50, flat = airy ? 0.75 : 0.3;
    const P0 = { x: v.x + Math.cos(ang0) * R0, y: Math.min(gy - 50, yc + Math.sin(ang0) * R0 * flat) }, P1 = { x: v.x + Math.cos(ang1) * R0, y: Math.min(gy - 50, yc + Math.sin(ang1) * R0 * flat) };
    put(f, lerp(P0.x, P1.x, u), lerp(P0.y, P1.y, u) + 50); f.face = Math.sign(P1.x - P0.x) || 1;
    a.pose = STRIKES[(i + key.length) % STRIKES.length]; trail();
    if (u >= 0.45 && ev(key + i)) {
      const dx = Math.sign(P1.x - P0.x) || 1;
      knockV(C.dmg.blitz, dx * (airy ? 200 : 170), airy ? -330 : -150, false, airy ? dx * 5 : 0);
      sfx.whoosh(false);
    }
    vLook(STAG); camOn(v.x, v.y - (airy ? 110 : 70), camZ0, 6);
  };
  if (T < 16.5) {                                                  // BLUR: a blitz - hit after hit from every side
    blitz(14.9, 0.24, 'za', false, 1.2);
  } else if (T < 17.5) {                                           // 16.5: the FIRST BLOW - a dash punch that sends them skidding through their own dust
    if (ev('b1')) { at(side * 60, 0); face(); knockV(C.dmg.blow, -side * 820, -260, true); dust(v.x, gy, 40, 3.5); burst(v.x, gy - 40, [C.dust, '#c2b080', '#efe2bd'], 60, -Math.PI / 2, 1.6, 900, { grav: 600 }); }
    if (T >= 16.8) { blitz(16.8, 0.22, 'zf', false, 1.2); return; }   // (after them as they skid)
    at(-dirAway() * 60, 0); face(); a.pose = JAB;
    vLook(STAND); if (Math.random() < dt * 30) dust(v.x + (Math.random() - 0.5) * 160, gy, 3, 2);
    camOn(v.x - dirAway() * 80, gy - 70, 1.2, 5);
  } else if (T < 19.75) {                                          // another blitz - faster than they can turn
    blitz(17.5, 0.22, 'zbb', false, 1.3);
  } else if (T < 20.75) {                                          // they swing at where he WAS - he's under it: a knee, two jabs
    if (T < 20.0) { v.face = side; vPose(SWING); at(-side * 70, 0); f.face = side; a.pose = LOW; }
    else {
      const hits = [[20.0, 'k1', KNEE, 1.2, 160, -620], [20.25, 'k2', JAB, 1.0, 260, -200], [20.45, 'k3', CROSS, 1.0, 260, -200]];
      let pz = KNEE;
      for (const [t0, key, pp, d, ix, iy] of hits) if (T >= t0) { pz = pp; if (ev(key)) { knockV(d, dirAway() * ix, iy, false, key === 'k1' ? -dirAway() * 4 : 0); } }
      at(-dirAway() * 55, air ? -40 : 0); face(); a.pose = pz;
    }
    if (T >= 20.0) vLook(STAG);
    camOn(v.x, gy - 75, 1.6, 6);
  } else if (T < 22.0) {                                           // 20.75: a PUNCH in the face that sends them FLYING, spinning
    if (ev('b2')) { at(-dirAway() * 50, air ? -30 : 0); face(); knockV(C.dmg.punch, dirAway() * 1050, -420, true, dirAway() * 9); blood(); }
    if (T >= 21.0) { blitz(21.0, 0.21, 'zgg', true, 1.2); return; }   // (after them as they fly)
    a.pose = P(0.85, -6, [1.1, 0.4], [-0.9, 0.3], [1.65, 0], [-0.6, -0.8]);
    vLook(STAG); camOn(v.x, v.y - 80, T < 21.0 ? 1.4 : 2.0, 7);
  } else if (T < 23.0) {                                           // he's straight back on them - a blitz... then up, over them, for the axe kick
    if (T < 22.75) blitz(22.0, 0.19, 'zccc', false, 1.1);
    else { if (!a.r3) a.r3 = { x: f.x, y: f.y }; const u = clamp((T - 22.75) / 0.25, 0, 1); put(f, lerp(a.r3.x, v.x - dirAway() * 26, u), lerp(a.r3.y, gy - 200, u)); face(); a.pose = P(-0.1, -6, [1.4, 0.4], [-0.6, 0.9], [2.2, -0.5], [-2.0, -0.5]); vLook(STAG); camOn(v.x, gy - 110, 1.1, 6); }
  } else if (T < 24.0) {                                           // 23: an AXE KICK from above slams them into the floor - they BOUNCE - a spinning back kick
    if (ev('b3')) { knockV(C.dmg.axe, 0, 1300, true); for (let k = 0; k < 3; k++) auraWaves.push({ x: v.x, y: gy - 4, t: -k * 0.12, dur: 0.5, max: 140 + 40 * k, color: '#ffffff' }); dust(v.x, gy, 24, 2.4); }
    if (T < 23.55) { const u = clamp((T - 23) / 0.4, 0, 1); put(f, v.x - dirAway() * 26, lerp(gy - 200, gy, u * u)); a.pose = AXE; }
    else { if (ev('b3b')) knockV(1.2, dirAway() * 520, -380, false, dirAway() * 7); at(-dirAway() * 60, 0); a.pose = { ...SPINK, spin: -f.face * clamp((T - 23.55) / 0.2, 0, 1) * Math.PI * 2 }; }
    face(); vLook(P(0.6, -16, [0.8, 1.2], [-0.6, 1.0], [0.3, 0.4], [-0.2, 0.5])); camOn(v.x, gy - 80, 1.4, 6);
  } else if (T < 24.5) {                                           // 24: he's BEHIND them - they swing round at nothing... and he SWEEPS their legs
    if (T < 24.3) { vPose(SWING); v.face = -dirAway(); at(dirAway() * 90, 0); f.face = -dirAway(); a.pose = ELBOW; if (T >= 24.12 && ev('behindHit')) knockV(0.6, -dirAway() * 160, -120, false); if (ev('behind')) { ghosts.push({ fig: figureOf(f), life: 0.25, max: 0.25, color: C.blue }); sfx.vanish(0.6); } }
    else { if (ev('sweep')) knockV(1.0, 0, -760, false, -dirAway() * 10); at(-dirAway() * 40, 0); face(); a.pose = SWEEP; vLook(STAND); }
    camOn(v.x, gy - 70, 1.6, 6);
  } else if (T < 25.25) {                                          // the blitz - through them while they're in the air
    blitz(24.5, 0.18, 'zdddd', true, 1.1);
  } else if (T < 26.75) {                                          // 25.25: a FLYING KICK to the face - it cracks - and away they go
    if (ev('b4')) { at(-dirAway() * 60, -10); face(); knockV(C.dmg.face, dirAway() * 1150, -380, true, dirAway() * 11); blood(); }
    if (T >= 25.5) { blitz(25.5, 0.21, 'zhhhh', true, T < 26.5 ? 1.3 : 0.95); return; }   // (after them as they fly)
    at(-dirAway() * 60, -10); a.pose = FLYK;
    vLook(STAG);
    if (T < 26.5) camOn(v.x, v.y - 85, 2.0, 7); else camOn(v.x, gy - 120, 0.9, 6);
  } else if (T < C.grab) {                                         // THE RICOCHET: off the walls, the floor, the air - through them every time, juggling them higher
    const passT = T < 28.25 ? (T - 26.75) / 0.25 : T < 29.25 ? -1 : (T - 29.25) / 0.25;
    if (passT < 0) {                                               // (28.25 - 29.25: no let-up - a blitz between the ricochets)
      blitz(28.25, 0.2, 'zeeeee', true, 1.2);
    } else {
      const set = T < 28.25 ? 0 : 1, i = Math.floor(passT), u = passT - i;
      const ang0 = (i * 2.1 + set * 0.7) % (Math.PI * 2), ang1 = ang0 + Math.PI + (hash(i + set * 9) - 0.5) * 1.2;   // (from one side of them to the other - every pass a new angle)
      const R0 = 380, P0 = { x: v.x + Math.cos(ang0) * R0, y: Math.min(gy, v.y - 50 + Math.sin(ang0) * R0 * 0.7) }, P1 = { x: v.x + Math.cos(ang1) * R0, y: Math.min(gy, v.y - 50 + Math.sin(ang1) * R0 * 0.7) };
      put(f, lerp(P0.x, P1.x, u), lerp(P0.y, P1.y, u) + 50); f.face = Math.sign(P1.x - P0.x) || 1;
      a.pose = [JAB, RKICK, KNEE, ELBOW, FLYK, CROSS][(i + set * 3) % 6]; trail();
      if (u >= 0.45 && ev('bounce' + set + i)) {
        const dx = Math.sign(P1.x - P0.x) || 1;
        knockV(C.dmg.pass, dx * 260, -(380 + 70 * i + 120 * set), false, dx * 6);
        burst(P0.x, P0.y + 50, ['#ffffff', '#cfd8e0', '#8a96a0'], 12, 0, Math.PI, 500, { grav: 300 }); ring(P0.x, P0.y + 50);   // (the "wall" he kicked off)
        sfx.whoosh(false);
      }
      vLook(STAG); camOn(v.x, v.y - 140, 0.85, 5);
    }
  } else if (T < C.slam) {                                         // 30.25: THE GRAB, up there - both of them upside down - a beat of quiet... and DOWN
    if (ev('grab')) {
      const R = !!stageDef.ring;
      a.sy = R ? ringTop() : STAGE.y; a.sx = clamp(v.x, (R ? ringL() : stageL()) + 110, (R ? ringR() : stageR()) - 110);
      a.g0 = { x: f.x, y: f.y, vx: v.x, vy: v.y }; a.top = a.sy - C.high;
      sfx.whoosh(true);
    }
    const G = a.g0, HUG = P(0, -2, [0.3, 0.4], [-0.3, 0.4], [2.5, -0.8], [2.3, -0.9]), LIMP = P(0, 0, [0.12, 0.1], [-0.12, 0.1], [0.5, 0.3], [-0.5, -0.3]);
    const seize = clamp((T - C.grab) / (C.hang - C.grab), 0, 1), lift = easeOut(clamp((T - C.hang) / (C.plunge - C.hang), 0, 1)), u = clamp((T - C.plunge) / (C.slam - C.plunge), 0, 1);
    if (seize < 1) {                                                // (straight at them)
      put(v, G.vx, G.vy); put(f, lerp(G.x, G.vx + side * 14, seize * seize), lerp(G.y, G.vy - 30, seize * seize)); face();
      a.pose = RUN; trail(); vPose({ ...TUMBLE, spin: Vb.spin }); camOn(v.x, v.y - 60, 1.25, 8);
    } else {
      if (ev('seize')) { sfx.hit(0.9); shake = Math.max(shake, 12); ring(v.x, v.y - 50); impactFrame = Math.max(impactFrame, 0.05); impactAt = { x: v.x, y: v.y - 50, ang: 0, all: false, focus: true }; }
      const yv = u > 0 ? lerp(a.top, a.sy - 6, u * u) : lerp(G.vy, a.top, lift), xv = lerp(G.vx, a.sx, lift), spin = Math.PI * lift, tw = u * Math.PI * 5;
      put(v, xv, yv); vPose({ ...LIMP, spin: -side * spin });
      put(f, xv + side * 12 * (1 - u), yv - 66); f.face = u > 0 ? (Math.cos(tw) > 0 ? -side : side) : -side;
      a.pose = { ...HUG, spin: -side * spin };                      // (hugging them round the waist, head down)
      v.face = -f.face;
      if (u > 0) {
        if (ev('plunge')) { sfx.whoosh(true); camPunch = 1; }
        shake = Math.max(shake, 18);
        if ((a.ghostT = (a.ghostT || 0) - dt) <= 0) { a.ghostT = 0.012; ghosts.push({ fig: figureOf(f), life: 0.14, max: 0.14, color: '#7fd8ff' }); ghosts.push({ fig: figureOf(v), life: 0.14, max: 0.14, color: '#ffffff' }); }
        for (let k = 0; k < 2; k++) particles.push({ x: xv + (Math.random() - 0.5) * 90, y: yv - Math.random() * 140, vx: 0, vy: -2600, life: 0.14, max: 0.14, size: 3, color: Math.random() < 0.5 ? '#ffffff' : C.blue, type: 'bit', grav: 0 });
      }
      camOn(xv, u > 0 ? lerp(a.top, a.sy - 80, u) : yv - 60, u > 0 ? 0.85 : 1.45, u > 0 ? 18 : 5);
    }
  } else {                                                         // 31.12 - the DROP: PRIMARY LOTUS. Both of them, straight into the ground
    const sx = a.sx, sy = a.sy;
    if (ev('lotus')) {
      put(v, sx, sy); put(f, sx + side * 52, sy);
      if (!v.minion && cleanParryPress(v, 0.18)) { a.lotusParried = true; perfectBlockFx(v, sx, sy - 40); }   // PERFECT BLOCKED: the slam does nothing to them
      else {
        hitV(C.dmg.lotus, 1, true); v.lastHitBy = f; v.lastHitAt = time;
        if (!v.minion) { v.action.buryY = sy; painTexts.push({ x: sx, y: sy - 130, t: 0.9, max: 0.9, text: 'BURIED!', big: true }); }
      }
      a.craters.push({ x: sx, y: sy, r: 170 }); cracks.push({ x: sx, y: sy, life: 4, max: 4, seed: (sx * 1.7) % 1000, size: 2 });
      shake = 44; camPunch = 1; impactFrame = 0.25; impactAt = { x: sx, y: sy - 30, ang: 0, all: true, focus: true, invert: true };
      sfx.huge(); sfx.slam(); sfx.clash(true); dust(sx, sy, 60, 5); ring(sx, sy - 10); ring(sx, sy - 50);
      burst(sx, sy - 10, ['#8a7d6a', '#5a5246', C.dust, '#ffffff'], 80, -Math.PI / 2, 1.5, 1300, { grav: 1200 });
      auraWaves.push({ x: sx, y: sy - 10, t: 0, dur: 0.6, max: 380, color: C.dust });
      a.bolt = { t: 0, x: sx, y: sy, seed: Math.random() * 100 };   // ...and LIGHTNING cracks down out of the sky onto it (see drawLeeCut)
      for (let k = 0; k < 8; k++) bolt(sx + (Math.random() - 0.5) * 60, sy - 20 - Math.random() * 80, Math.random() * Math.PI * 2, 60 + Math.random() * 60, 0.25, k % 2 ? '#ffffff' : '#7fd8ff');
      sfx.beam(1);
    }
    if (a.bolt) { a.bolt.t += dt / uiRealRate(); if (a.bolt.t > 0.55) a.bolt = null; }
    const stuck = v.action && v.action.buryY !== undefined;
    put(v, sx, stuck ? sy + FK.bury.sink : sy); v.face = side;
    vPose(a.lotusParried ? STAND : stuck ? P(-0.15, 0, [0.1, 0.1], [-0.1, 0.1], [1.5 + 0.12 * Math.sin(T * 14), 0.7], [-1.5 - 0.12 * Math.sin(T * 12), -0.7]) : P(0.6, -20, [0.8, 1.2], [-0.6, 1.0], [0.3, 0.4], [-0.2, 0.5]));
    put(f, sx + side * 52, sy); f.face = -side;
    a.pose = T < C.up ? P(0.85, -20, [0.9, 1.5], [-0.7, 1.2], [0.5, 0.1], [-0.6, -0.5]) : STANCE;   // (one knee down in the crater, a fist in the floor... then up, back in his stance)
    if (Math.random() < dt * 20) dust(sx + (Math.random() - 0.5) * 300, sy, 3, 2.5);
    if (T < C.up) camOn(sx, sy - 130, 0.9, 5); else camOn(sx + side * 20, sy - 65, 1.5, 5);
    if (f.leeSong && f.leeSong.el && T > C.len - C.fade) { try { f.leeSong.el.volume = clamp(LOTUS.vol * settings.master * settings.music * 1.6, 0, 1) * clamp((C.len - T) / C.fade, 0, 1); } catch (e) {} }   // (the song fades out with it)
    if (T >= C.len) {                                              // the match starts again - and they're still stuck in the ground
      stopLeeSong(f);
      f.action = { type: 'land', t: 0, dur: 0.15 }; v.action = null; put(v, sx, sy);
      if (stuck) { if (v.fkBurn) fkFree(v); fkBury(v, sy, true); }
      return;
    }
  }
}
// (drawing - over the world: the letterbox, the speed lines, the flashes, the weights, the craters, the bandage, the dust)
function drawLeeCut(f) {
  if (f.action.cg) return drawCgCut(f);
  const a = f.action, C = LOTUS, T = leeClipT(a.songT || 0), Z = camZ(), now = performance.now() / 1000, sc = sctx, v = a.victim;
  sc.save();
  // the craters on the floor
  for (const cr of a.craters) {
    const p = toScreen(cr.x, cr.y), r = cr.r * Z;
    sc.fillStyle = 'rgba(40,30,22,0.55)'; sc.beginPath(); sc.ellipse(p.x, p.y + 2, r, r * 0.22, 0, 0, Math.PI * 2); sc.fill();
    sc.strokeStyle = 'rgba(30,22,16,0.8)'; sc.lineWidth = Math.max(1.5, 2 * Z);
    for (let k = 0; k < 7; k++) { const an = hash(cr.x + k * 3.1) * Math.PI - Math.PI, l = r * (0.8 + hash(k * 7.7 + cr.r) * 0.7); sc.beginPath(); sc.moveTo(p.x, p.y); sc.lineTo(p.x + Math.cos(an) * l, p.y + Math.abs(Math.sin(an)) * l * 0.2); sc.stroke(); }
  }
  // the leg weights
  for (const w of a.weights) {
    const p = toScreen(w.x, w.y), s = Z;
    sc.fillStyle = '#2a2a2e'; sc.strokeStyle = '#000'; sc.lineWidth = 2;
    sc.beginPath(); sc.rect(p.x - 13 * s, p.y - 9 * s, 26 * s, 15 * s); sc.fill(); sc.stroke();
    sc.fillStyle = '#5a5a62'; sc.fillRect(p.x - 13 * s, p.y - 9 * s, 26 * s, 3 * s);
    sc.fillStyle = '#f0962e'; sc.fillRect(p.x - 4 * s, p.y - 9 * s, 8 * s, 15 * s);   // (the strap)
  }
  // the DUST CLOUD after the Lotus
  if (v && T >= C.slam && a.sx !== undefined) {
    const p = toScreen(a.sx, a.sy), k = clamp(1 - (T - C.slam - 0.1) / 1.1, 0, 1);
    for (let i = 0; i < 14; i++) {
      const ang = i / 14 * Math.PI, rr = (140 + 60 * Math.sin(now * 0.7 + i)) * Z * (1 + 0.25 * (T - C.slam));
      sc.fillStyle = `rgba(217,201,160,${0.55 * k})`; sc.beginPath(); sc.arc(p.x + Math.cos(ang + Math.PI) * rr * 1.2, p.y - Math.sin(ang) * rr * 0.6, (60 + 30 * hash(i)) * Z, 0, Math.PI * 2); sc.fill();
    }
  }
  // the screen itself: speed lines while he blitzes, the red of the spin, the flashes, the glitch
  const blitz = v && ((T > 15 && T < 16.5) || (T > 17.75 && T < 19.75) || (T > 22 && T < 22.9) || (T > 24.5 && T < 25.25));
  const dashing = !v && T >= C.dash && T < C.dash + C.dashDur;
  if (blitz || dashing) {
    sc.fillStyle = 'rgba(30,90,200,0.25)'; sc.fillRect(-OX, -OY, SW, SH);
    sc.strokeStyle = 'rgba(190,235,255,0.55)'; sc.lineWidth = 3;
    for (let i = 0; i < 22; i++) { const y = ((i * 97 + now * 2400) % (SH)) - OY, x = ((i * 211) % SW) - OX; sc.beginPath(); sc.moveTo(x, y); sc.lineTo(x + 260, y - 60); sc.stroke(); }
  }
  if (v && T > C.plunge && T < C.slam) {                           // THE PLUNGE: the world streaking up past them
    const k = clamp((T - C.plunge) / 0.06, 0, 1);
    sc.fillStyle = `rgba(20,70,170,${0.35 * k})`; sc.fillRect(-OX, -OY, SW, SH);
    sc.strokeStyle = `rgba(215,242,255,${0.6 * k})`; sc.lineWidth = 3;
    for (let i = 0; i < 26; i++) { const x = (hash(i * 3.1) * SW) - OX, y = SH - ((hash(i * 7.7) * SH + now * 4200) % (SH + 400)) - OY; sc.beginPath(); sc.moveTo(x, y); sc.lineTo(x, y + 180 + 160 * hash(i)); sc.stroke(); }
  }
  const flash = (t0, d, a0 = 1) => { if (T >= t0 && T < t0 + d) { sc.fillStyle = `rgba(255,255,255,${a0 * (1 - (T - t0) / d)})`; sc.fillRect(-OX, -OY, SW, SH); } };
  if (v) { flash(16.5, 0.25); flash(26.5, 0.3); flash(C.slam, 0.6); }
  if (!v) { flash(13.5, 0.3, 0.9); flash(C.drop1, 0.12, 0.5); flash(C.drop2, 0.12, 0.5); }
  if (T >= C.glitch && T < C.glitch + 0.25) {                       // (the glitch)
    for (let i = 0; i < 9; i++) { const y = hash(i * 3.3 + Math.floor(now * 30)) * H, h = 6 + hash(i * 5.1) * 26; sc.fillStyle = ['rgba(255,0,180,0.45)', 'rgba(0,255,220,0.45)', 'rgba(255,240,0,0.4)'][i % 3]; sc.fillRect(-OX + (hash(i) - 0.5) * 60, y, SW, h); }
  }
  if (a.bolt) {                                                      // THE LIGHTNING BOLT (over the flash): from the top of the sky straight down onto the slam
    const B = a.bolt, al = B.t < 0.12 ? 1 : 1 - (B.t - 0.12) / 0.43, p1 = toScreen(B.x, B.y), Zb = camZ();
    const pts = [[p1.x + (hash(B.seed) - 0.5) * 200 * Zb, -OY]];
    for (let k = 1; k < 9; k++) { const u = k / 9; pts.push([lerp(pts[0][0], p1.x, u) + (hash(B.seed + k * 3.1) - 0.5) * 70 * Zb * (1 - u * 0.6), lerp(-OY, p1.y, u)]); }
    pts.push([p1.x, p1.y]);
    const line = (w, col) => { sc.strokeStyle = col; sc.lineWidth = w; sc.lineCap = 'round'; sc.lineJoin = 'round'; sc.beginPath(); pts.forEach(([x, y], i) => i ? sc.lineTo(x, y) : sc.moveTo(x, y)); sc.stroke(); };
    sc.save(); sc.globalAlpha = clamp(al, 0, 1);
    sc.shadowColor = '#7fd8ff'; sc.shadowBlur = 30; line(30 * Zb, 'rgba(90,180,255,0.6)'); line(16 * Zb, '#7fd8ff'); sc.shadowBlur = 0; line(8 * Zb, '#ffffff');
    for (let k = 2; k < 8; k += 2) { const [x, y] = pts[k], ang = Math.PI / 2 + (hash(B.seed + k) - 0.5) * 2.2, L = 90 * Zb; sc.lineWidth = 3 * Zb; sc.strokeStyle = '#e8f8ff'; sc.beginPath(); sc.moveTo(x, y); sc.lineTo(x + Math.cos(ang) * L, y + Math.sin(ang) * L); sc.stroke(); }   // (forks)
    if (B.t < 0.1) { sc.fillStyle = `rgba(220,240,255,${0.7 * (1 - B.t / 0.1)})`; sc.fillRect(-OX, -OY, SW, SH); }   // (the flash)
    sc.restore();
  }
  if (a.freeze && !liveCutDraw) { sc.fillStyle = '#000'; sc.fillRect(-OX, -OY, SW, 54 + OY); sc.fillRect(-OX, H - 54, SW, 54 + OY); }   // letterbox
  sc.restore();
}

// ---------------- COLBY: COMEBACK - LAST STAND (the Combat Gods remake, 2:28 - 2:49) ----------------
// Knocked out WITH A FULL METER (once a match) he never goes out: sounds/battle/colby-comeback.wav (2:28 - 2:49 of the
// remake) plays and everything is timed to it, seconds in:
//   0 - 1.2     he's down on the floor where he was knocked out... and gets back up
//   1.2 - 2.85  he POWERS UP - a cyan flame of an aura roaring up round him (only him: they just watch)
//   3.0         down into a sprinter's crouch... 3.44 he's GONE - straight at whoever knocked him out (no dodging it)
//   3.6 - 5.05  THE FACE-OFF: right up close - fist against fist, eyes lit... the power between them BURSTS
//   5.05 - 6.2  blown apart, they land - and run straight back in
//   6.24 - 9.45 the brawl: fists meeting, his hits landing between them, a knee, a scramble in the air, a punch that
//               drops them, a kick that throws them up
//   9.78        they catch him in the air and spike him into the floor (it doesn't hurt him - it makes him angrier)
//   10.2 - 12.1 a DOME OF DUST - a barrage inside it, hit after hit... a kick sends them out of it
//   12.5 / 13.29 he tears through them as a streak of cyan light; 13.52 a kick in a WHITE-OUT throws them into the sky
//   14.06       he's after them - 14.44 a SHOCKWAVE - 14.8 - 16.3 they fight inside a sphere of light: he wins every exchange
//   16.32       a punch in a flash sends them flying... 17.4 a BEAM of cyan light comes down on them - he lands on them -
//   17.85       and drives them into the ground: a PILLAR OF DUST. They're BURIED (PERFECT BLOCK it to stop it)
//   19.4 - 21.2 out of the settling dust he walks, his eyes burning cyan... and the match starts again
// (x: along the line between them, + = his side, from the middle of the fight; y: up off the floor)
const CG_CB = { src: 'sounds/battle/colby-comeback.wav', vol: 1.0, len: 21.38, fade: 0.22, fin: 20.58, up: 0.75, stand: 1.15, aura: 1.2, auraEnd: 2.85,
  crouch: 3.0, dash: 3.44, dashDur: 0.16, face: 3.6, burst: 5.05, slam: 17.85, walk: 19.4, cyan: '#5fe3ff', dust: '#c9a77c',
  dmg: { hit: 0.63, big: 1.05, beam: 1.5, white: 2.5, punch: 3.5, slam: 6, fin: 9 } };
const CG_P = (lean, bob, legA, legB, armA, armB) => pose({ lean, bob, legA, legB, armA, armB });
const CG_POSE = {
  lie:    CG_P(0, 0, [0.15, 0.1], [-0.15, 0.1], [2.7, 0.2], [-2.7, -0.2]),
  kneel:  CG_P(0.6, -24, [1.1, 1.8], [-0.4, 1.9], [0.6, -0.3], [0.1, -0.2]),
  stand:  CG_P(0.05, -3, [0.3, 0.2], [-0.3, 0.2], [0.3, -0.4], [-0.3, -0.4]),
  charge: CG_P(-0.1, -12, [0.65, 0.5], [-0.65, 0.5], [0.45, -1.3], [-0.45, -1.3]),
  crouch: CG_P(0.9, -26, [1.2, 2.0], [-0.9, 1.6], [-0.8, 0.4], [0.6, -0.6]),
  run:    CG_P(0.95, -6, [1.3, 0.4], [-1.3, 0.2], [-1.2, 0.2], [-1.0, 0.3]),
  push:   CG_P(0.55, -10, [1.0, 0.5], [-1.0, 0.3], [1.15, -0.7], [0.75, -0.9]),
  jab:    CG_P(0.5, -6, [0.9, 0.4], [-0.8, 0.3], [1.6, 0], [-0.6, -0.8]),
  cross:  CG_P(0.6, -8, [1.0, 0.5], [-0.9, 0.4], [-0.5, -0.6], [1.6, 0]),
  guard:  CG_P(0.2, -10, [0.8, 0.6], [-0.7, 0.4], [1.1, -1.6], [0.7, -1.8]),
  knee:   CG_P(0.1, -14, [1.9, 2.0], [-0.3, 0.3], [0.6, -1.4], [0.3, -1.3]),
  kick:   CG_P(-0.35, -8, [1.7, 0.05], [-0.4, 0.4], [-0.8, -0.6], [1.2, -0.4]),
  upkick: CG_P(-0.7, -6, [2.7, 0.05], [-0.3, 0.3], [-1.2, -0.4], [0.9, -0.6]),
  coil:   CG_P(0.45, -20, [1.2, 1.5], [-1.0, 1.0], [-1.5, -1.6], [1.0, -1.5]),   // (the last punch, drawn right back)
  fin:    CG_P(0.75, -12, [1.3, 0.5], [-1.4, 0.2], [1.65, 0], [-0.9, -0.5]),     // (...and thrown, all the way through)
  stomp:  CG_P(0.05, -6, [0.15, 0.05], [-0.2, 0.9], [2.4, -0.4], [-2.2, -0.4]),
  grab:   CG_P(0.3, -8, [0.8, 0.5], [-0.7, 0.3], [1.5, -0.3], [1.3, -0.4]),     // (Colbalias's comeback: catching one...)
  lift:   CG_P(-0.1, -8, [0.5, 0.3], [-0.5, 0.3], [2.9, 0.2], [2.7, 0.3]),      // (...holding it up over their head...)
  slamdown: CG_P(0.95, -20, [1.1, 1.0], [-0.8, 0.6], [0.9, 0], [0.7, 0]),      // (...and driving it into the floor)
  swing:  CG_P(0.45, -10, [1.0, 0.5], [-0.9, 0.3], [1.6, 0], [1.45, 0]),        // (...or swinging it like a club)
  split:  CG_P(0, -16, [1.55, 0.05], [-1.55, 0.05], [1.3, -0.3], [-1.3, -0.3]),   // (both legs out, one each way - Colbalias's comeback)
  fly:    CG_P(1.15, -8, [-0.9, 0.4], [-1.3, 0.6], [1.75, 0], [-1.6, 0.2]),
  stag:   CG_P(-0.45, -6, [0.6, 0.5], [-0.5, 0.25], [-0.7, 0.7], [0.9, 0.6]),
  tumble: CG_P(-0.3, 0, [0.5, 0.6], [-0.4, 0.5], [-0.8, 0.5], [0.9, 0.4]),
};
// where they both are (see the timeline above): [t, x, y, ease] - ease: 'o' out, 'i' in, 'l' straight, (none) smooth
const CG_C = [[3.6, 30, 0], [5.05, 30, 0], [5.2, 190, 110, 'o'], [5.42, 265, 0, 'i'], [5.95, 250, 0], [6.08, 26, 0, 'i'], [6.5, 24, 0], [6.87, 22, 0], [7.12, 24, 0],
  [7.45, 20, 0], [7.6, 24, 0], [7.71, 18, 8], [7.98, 6, 95, 'o'], [8.13, -12, 115], [8.3, 10, 60], [8.41, 22, 20], [8.6, 70, 0, 'o'], [8.75, 24, 0, 'i'], [9.09, 20, 16],
  [9.3, 15, 150, 'o'], [9.45, -12, 170], [9.62, -140, 130, 'l'], [9.78, -80, 90], [10.07, 30, 0, 'i'], [10.2, 30, 0], [12.0, -24, 0], [12.11, -36, 25],
  [12.3, 40, 0], [12.46, 40, 0], [12.53, -440, 6, 'l'], [12.7, -400, 0], [12.86, -318, 60, 'o'], [13.12, -290, 0], [13.22, -300, 0], [13.3, -20, 6, 'l'], [13.42, -170, 0, 'o'],
  [13.52, -180, 30], [13.8, -180, 0], [14.06, -185, 330, 'o'], [14.7, -150, 340], [16.25, -150, 335], [16.32, -160, 330], [16.5, -190, 320], [16.69, -260, 330, 'o'],
  [17.0, -280, 340], [17.15, -300, 420], [17.4, -330, 520, 'o'], [17.61, -340, 402, 'i'], [17.85, -340, 100, 'i'], [17.9, -288, 0], [19.4, -288, 0], [20.15, -190, 0], [20.5, -190, 0], [20.57, -296, 0, 'l'], [99, -296, 0]];
const CG_V = [[3.6, -30, 0], [5.05, -30, 0], [5.2, -190, 110, 'o'], [5.42, -265, 0, 'i'], [5.95, -250, 0], [6.08, -24, 0, 'i'], [6.5, -28, 0], [6.6, -48, 0, 'o'], [6.76, -28, 0],
  [6.87, -26, 0], [7.12, -34, 0], [7.2, -28, 0], [7.45, -30, 0], [7.6, -46, 0, 'o'], [7.71, -26, 10], [7.98, -26, 120, 'o'], [8.13, 12, 125], [8.3, -20, 70], [8.41, -42, 40],
  [8.6, -110, 0, 'o'], [8.75, -28, 0, 'i'], [9.09, -24, 20], [9.3, -25, 175, 'o'], [9.45, 10, 185], [9.62, 110, 140, 'l'], [9.78, 40, 100], [10.07, -30, 20], [10.2, -50, 0],
  [12.0, -55, 0], [12.11, -70, 30], [12.3, -260, 60, 'o'], [12.46, -300, 0, 'i'], [12.53, -300, 0], [12.6, -320, 40, 'o'], [12.75, -300, 0, 'i'], [12.86, -300, 0], [13.12, -260, 30],
  [13.22, -210, 0, 'i'], [13.42, -200, 0], [13.52, -200, 10], [13.9, -200, 340, 'o'], [14.7, -200, 345], [16.25, -195, 335], [16.32, -200, 330], [16.69, -300, 330, 'o'],
  [17.0, -330, 345, 'o'], [17.4, -340, 335], [17.61, -340, 300], [17.85, -340, 0, 'i'], [99, -340, 0]];
// what he's doing between the blows (ON a blow he's always mid-strike - see the strike cycle in stepCgComeback)
const CG_CPOSE = [[3.6, 'push'], [5.05, 'fly'], [5.42, 'crouch'], [5.75, 'guard'], [5.95, 'run'], [6.2, 'guard'], [7.9, 'tumble'], [8.3, 'guard'], [8.6, 'crouch'],
  [8.75, 'guard'], [9.3, 'fly'], [9.4, 'jab'], [9.55, 'fly'], [9.78, 'tumble'], [10.07, 'lie'], [10.18, 'crouch'], [10.2, 'dome'], [12.05, 'kick'], [12.25, 'run'], [12.44, 'fly'], [12.6, 'crouch'],
  [12.8, 'stomp'], [13.0, 'cross'], [13.15, 'crouch'], [13.22, 'fly'], [13.35, 'crouch'], [13.47, 'upkick'], [13.75, 'crouch'], [13.95, 'fly'], [14.7, 'orb'], [16.27, 'cross'],
  [16.5, 'fly'], [16.62, 'kick'], [16.85, 'fly'], [17.5, 'stomp'], [17.88, 'kneel'], [18.6, 'stand'], [19.4, 'walk'], [20.15, 'coil'], [20.5, 'run'], [20.555, 'fin'], [21.15, 'stand']];
// THE FIGHT, BLOW BY BLOW: [when it LANDS (off the audio's real hits), whose it is ('C' him / 'V' them / 'X' both at once - they
// meet), the strike (CG_ST), what lands: hit / big / counter / clash / a set piece, { fx, side: which
// side he comes from (time slowed / the sphere - he's all round them) }]. A blow's fully out exactly ON its time.
const CG_BLOWS = [
  [6.08, 'X', 'cross', 'clash'], [6.27, 'C', 'jab', 'hit'], [6.39, 'C', 'body', 'hit'], [6.49, 'C', 'round', 'big'],          // fists meet - jab, body, SPINNING ROUNDHOUSE
  [6.62, 'V', 'cross', 'counter'], [6.75, 'C', 'elbow', 'big'], [6.87, 'C', 'palm', 'big', { fx: 'chidori' }],                             // they tag him - an elbow through it, CHIDORI into the chest
  [7.00, 'V', 'hook', 'counter'], [7.11, 'C', 'low', 'hit'], [7.30, 'V', 'body', 'counter'], [7.445, 'C', 'round', 'big'],     // his low kick takes the leg - SPINNING HOOK KICK
  [7.59, 'X', 'side', 'clash'], [7.71, 'C', 'upper', 'hit'], [7.93, 'C', 'body', 'hit', { side: 1 }], [8.125, 'V', 'side', 'counter', { side: 1 }],                  // shins meet - the uppercut takes it into the air
  [8.27, 'C', 'knee', 'hit', { side: 1 }], [8.42, 'C', 'axe', 'big', { fx: 'drop' }], [8.78, 'X', 'cross', 'clash'], [8.95, 'C', 'side', 'hit'],        // an axe kick drops them - straight back in
  [9.08, 'V', 'hook', 'counter'], [9.25, 'C', 'upkick', 'big'], [9.37, 'C', 'cross', 'hit', { side: 1 }], [9.46, 'V', 'elbow', 'counter', { side: 1 }],              // kicked up into the sky
  [10.29, 'C', 'cross', 'hit', { side: 1 }], [10.45, 'C', 'knee', 'hit', { side: 1 }], [10.57, 'C', 'low', 'hit', { side: -1 }],            // TIME SLOWED: every one placed, from both sides
  [10.79, 'C', 'round', 'big', { side: -1 }], [10.97, 'C', 'body', 'hit', { side: 1 }], [11.10, 'C', 'upper', 'big', { side: 1 }], [11.28, 'C', 'elbow', 'big', { side: -1 }],
  [11.49, 'C', 'round', 'big', { side: 1 }], [11.70, 'C', 'side', 'big', { side: -1 }], [11.87, 'C', 'hammer', 'big', { side: 1 }],
  [12.12, 'C', 'side', 'big'], [12.83, 'C', 'axe', 'big', { side: -1 }], [13.02, 'V', 'cross', 'counter', { side: -1 }], [13.19, 'C', 'body', 'hit', { side: -1 }], [13.53, 'C', 'upkick', 'white'],
  [14.08, 'C', 'knee', 'big'], [14.185, 'V', 'hook', 'counter'], [14.32, 'C', 'elbow', 'hit'], [14.45, 'X', 'cross', 'ring'],
  [14.815, 'C', 'cross', 'hit', { side: 1 }], [14.98, 'V', 'side', 'counter', { side: 1 }], [15.075, 'C', 'knee', 'hit', { side: 1 }], [15.22, 'C', 'round', 'hit', { side: -1 }],   // THE SPHERE
  [15.375, 'V', 'hook', 'counter', { side: -1 }], [15.47, 'C', 'elbow', 'hit', { side: -1 }], [15.58, 'C', 'upper', 'hit', { side: 1 }], [15.715, 'X', 'side', 'clash', { side: 1 }], [15.865, 'V', 'cross', 'counter', { side: 1 }],
  [16.055, 'C', 'jab', 'hit', { side: 1 }], [16.125, 'C', 'body', 'hit', { side: 1 }], [16.33, 'C', 'cross', 'punch'], [16.525, 'C', 'knee', 'hit'], [16.69, 'C', 'round', 'big'], [17.035, 'C', 'side', 'big'],
].map(([t, who, mv, kind, o]) => ({ t, who, mv, kind, ...o }));
// the strikes: drawn back -> all the way out. tip = what lands (hand / foot / knee / elbow), at = where on them, re = what it does to them
const CG_ST = {
  jab:    { w: CG_P(0.05, -10, [0.7, 0.6], [-0.7, 0.4], [0.35, -2.2], [0.75, -1.9]), h: CG_P(0.42, -8, [0.95, 0.5], [-0.85, 0.15], [1.66, 0], [0.7, -2.0]), tip: 'hA', at: 'head', re: 'head', kb: 10 },
  cross:  { w: CG_P(-0.12, -10, [0.6, 0.6], [-0.75, 0.5], [0.9, -1.8], [-0.5, -1.9]), h: CG_P(0.62, -12, [1.1, 0.7], [-1.05, 0.1], [0.3, -2.1], [1.74, 0]), tip: 'hB', at: 'head', re: 'head', kb: 16 },
  body:   { w: CG_P(0.25, -20, [0.95, 1.1], [-0.7, 0.8], [-0.7, -1.5], [0.8, -1.9]), h: CG_P(0.6, -20, [1.2, 1.1], [-1.05, 0.3], [1.42, -0.06], [0.5, -2.1]), tip: 'hA', at: 'gut', re: 'gut', kb: 9 },
  palm:   { w: CG_P(-0.2, -14, [0.7, 0.7], [-0.8, 0.6], [-0.9, -1.4], [1.2, -0.7]), h: CG_P(0.7, -16, [1.25, 0.9], [-1.15, 0.1], [1.5, 0], [-1.0, -0.4]), tip: 'hA', at: 'gut', re: 'gut', kb: 22 },
  hook:   { w: CG_P(-0.1, -10, [0.6, 0.6], [-0.75, 0.5], [-0.9, -1.1], [0.8, -1.9]), h: CG_P(0.45, -10, [0.95, 0.6], [-0.9, 0.2], [1.95, 0.45], [0.4, -2.1]), tip: 'hA', at: 'head', re: 'spin', kb: 14 },
  elbow:  { w: CG_P(-0.05, -10, [0.6, 0.6], [-0.7, 0.5], [0.2, -2.3], [0.9, -1.5]), h: CG_P(0.62, -8, [1.15, 0.7], [-1.0, 0.1], [1.75, -2.5], [0.5, -1.6]), tip: 'eA', at: 'head', re: 'spin', kb: 14 },
  upper:  { w: CG_P(0.45, -26, [1.1, 1.5], [-0.6, 1.2], [-0.4, -1.3], [0.7, -1.9]), h: CG_P(-0.12, 3, [0.35, 0.1], [-0.45, 0.05], [2.45, -0.35], [-0.5, -0.9]), tip: 'hA', at: 'head', re: 'up', kb: 8 },
  hammer: { w: CG_P(-0.35, -2, [0.4, 0.3], [-0.6, 0.3], [2.95, -0.5], [2.8, -0.5]), h: CG_P(0.75, -16, [1.05, 1.0], [-0.95, 0.4], [1.6, 0], [1.5, 0]), tip: 'hA', at: 'head', re: 'down', kb: 6 },
  knee:   { w: CG_P(0.2, -10, [0.1, 0.9], [-0.35, 0.3], [1.5, -0.4], [1.3, -0.5]), h: CG_P(-0.12, 0, [1.75, 2.35], [-0.3, 0.05], [0.9, -0.9], [0.7, -1.0]), tip: 'kA', at: 'gut', re: 'gut', kb: 10 },
  low:    { w: CG_P(0.1, -8, [-0.5, 1.2], [-0.25, 0.4], [0.7, -1.9], [0.9, -1.7]), h: CG_P(-0.2, -10, [0.92, 0.02], [-0.35, 0.5], [-0.4, -0.8], [1.0, -1.7]), tip: 'fA', at: 'leg', re: 'leg', kb: 6 },
  side:   { w: CG_P(-0.1, -8, [1.7, 2.3], [-0.2, 0.4], [0.7, -1.8], [0.8, -1.8]), h: CG_P(-0.52, -4, [1.6, 0], [-0.3, 0.1], [-0.5, -0.7], [0.9, -1.5]), tip: 'fA', at: 'gut', re: 'gut', kb: 26, fx: 'arc' },
  round:  { w: CG_P(0.05, -10, [0.5, 1.9], [-0.3, 0.5], [0.9, -1.4], [-0.6, -0.9]), h: CG_P(-0.62, -2, [1.98, 0.02], [-0.28, 0.08], [-0.9, -0.3], [1.0, -1.2]), tip: 'fA', at: 'head', re: 'spin', kb: 24, fx: 'arc' },
  upkick: { w: CG_P(0.35, -24, [0.6, 1.9], [-0.4, 1.2], [0.8, -1.5], [0.6, -1.6]), h: CG_P(-0.8, 0, [2.45, 0.02], [-0.25, 0.05], [-1.1, -0.3], [-0.7, -0.4]), tip: 'fA', at: 'head', re: 'up', kb: 8, fx: 'arc' },
  axe:    { w: CG_P(-0.45, 2, [2.75, 0.05], [-0.15, 0.1], [-0.8, -0.4], [0.9, -0.9]), h: CG_P(0.12, -8, [1.5, 0.02], [-0.45, 0.4], [-1.1, -0.3], [0.7, -1.0]), tip: 'fA', at: 'head', re: 'down', kb: 8, fx: 'arc' },
};
const CG_RE = {   // what a blow does to whoever takes it - by where it lands
  head: CG_P(-0.55, -5, [0.7, 0.3], [-0.55, 0.75], [0.15, -0.7], [-0.75, -0.5]),              // the head snaps back
  spin: CG_P(-0.42, -10, [0.35, 0.7], [-0.9, 0.35], [-1.2, -0.3], [1.15, -0.2]),              // knocked round, arms swung out with it
  gut:  CG_P(0.82, -12, [0.35, 0.45], [-0.15, 0.75], [1.15, -0.7], [0.95, -0.9]),             // folded over it
  up:   CG_P(-0.85, 5, [0.75, 0.5], [0.2, 0.8], [-0.5, 0.2], [-0.95, 0.1]),                   // lifted off their feet, chin to the sky
  leg:  CG_P(0.42, -22, [1.25, 1.95], [-0.35, 1.5], [0.9, -0.5], [-0.8, -0.3]),               // the leg goes from under them
  down: CG_P(0.98, -22, [0.9, 1.5], [-0.3, 1.5], [0.4, 0.2], [-0.3, 0.2]),                    // hammered down
};
const CG_AT = { head: 80, gut: 57, leg: 22 };                   // how high up them each target is
const cgEase = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
const cgTip = (p, tip) => {                                      // where a pose puts that hand / foot / knee / elbow: x ahead of him, y up
  const hip = LEG_UP + LEG_LOW - 1 + p.bob * LEG_SCALE, L = tip[0] === 'h' || tip[0] === 'e', q = L ? (tip[1] === 'A' ? p.armA : p.armB) : tip[1] === 'A' ? p.legA : p.legB, l1 = L ? 16 : LEG_UP, l2 = tip[0] === 'h' ? 15 : tip[0] === 'f' ? LEG_LOW : 0;
  return { x: (L ? Math.sin(p.lean) * TORSO : 0) + Math.sin(q[0]) * l1 + Math.sin(q[0] - q[1]) * l2, y: hip + (L ? Math.cos(p.lean) * TORSO : 0) - Math.cos(q[0]) * l1 - Math.cos(q[0] - q[1]) * l2 };
};
for (const k in CG_ST) { const S = CG_ST[k]; S.r = cgTip(S.h, S.tip); }
const cgBlowsAt = T => { let i = -1; while (i + 1 < CG_BLOWS.length && CG_BLOWS[i + 1].t <= T) i++; return [CG_BLOWS[i] || null, CG_BLOWS[i + 1] || null]; };
// how far apart they are when it lands: his fist (foot...) ON them
const cgGap = (b, sc, sv) => { const r = CG_ST[b.mv].r.x * 0.93; return b.who === 'X' ? r * (sc + sv) - 4 : r * (b.who === 'C' ? sc : sv) + (CG_ST[b.mv].tip[0] === 'h' || CG_ST[b.mv].tip[0] === 'f' ? 11 : 7) * (b.who === 'C' ? sv : sc); };
function cgFight(T, pc, pv, sc, sv, hold) {                      // puts them in range for the blow (hold: they're frozen in his time - only he moves)
  const [P, N] = cgBlowsAt(T), tp = P ? T - P.t : 9, tn = N ? N.t - T : 9, wP = 1 - cgEase(0.1, 0.24, tp), wN = 1 - cgEase(0.06, 0.16, tn), w = Math.max(wP, wN);
  if (w <= 0) return 0;
  const cur = wN > 0 && N && (!P || wP <= 0 || tp > Math.min(0.06, (N.t - P.t) * 0.45)) ? N : P, side = cur.side || Math.sign(pc.x - pv.x) || 1, kb = P ? CG_ST[P.mv].kb * (P.who === 'X' ? 1.4 : 1) : 0;
  let d = P && wP > 0 ? cgGap(P, sc, sv) + kb * easeOut(clamp(tp / 0.07, 0, 1)) : cgGap(N, sc, sv) + 30;
  if (N && wN > 0) d = lerp(d, cgGap(N, sc, sv), Math.pow(clamp(1 - (tn - 0.004) / 0.085, 0, 1), 1.6));                     // (the step in, right behind the strike)
  if (hold) pc.x = lerp(pc.x, pv.x + side * d, w);
  else { const push = P && P.who !== 'X' ? (P.who === 'C' ? -1 : 1) * side * kb * 0.45 * (1 - cgEase(0.05, 0.22, tp)) * clamp(tp / 0.04, 0, 1) : 0, c = (pc.x + pv.x) / 2 + push; pc.x = lerp(pc.x, c + side * d / 2, w); pv.x = lerp(pv.x, c - side * d / 2, w); }
  if (Math.max(pc.y, pv.y) > 24) {                                // (in the air: level with each other, whoever's hitting lined up with what he's aiming at)
    const S = CG_ST[cur.mv], y = hold ? pv.y : (pc.y + pv.y) / 2, up = cur.who === 'X' ? 0 : clamp(CG_AT[S.at] * (cur.who === 'C' ? sv : sc) - S.r.y * (cur.who === 'C' ? sc : sv), -40, 40);
    pc.y = lerp(pc.y, y + (cur.who === 'C' ? up : 0), w); pv.y = lerp(pv.y, y + (cur.who === 'V' ? up : 0), w); pc.y = Math.max(0, pc.y); pv.y = Math.max(0, pv.y);
  }
  return w;
}
// one of them ('C' him / 'V' them) at that moment: drawn back, struck, holding it through - or taking one
function cgFightPose(me, T, base, back) {                        // (back: it's come from behind them)
  const [P, N] = cgBlowsAt(T); let p = base;
  if (P) {
    const t = T - P.t, S = CG_ST[P.mv];
    if (P.who === me || P.who === 'X') p = t < 0.07 ? S.h : lerpPose(S.h, base, cgEase(0.07, 0.2, t));                       // (held right through it)
    else if (t < 0.3) { let q = CG_RE[S.re]; if (back) q = { ...q, lean: -q.lean }; p = lerpPose(base, q, clamp((t + 0.012) / 0.028, 0, 1) * (1 - cgEase(0.11, 0.3, t))); }
  }
  if (N && (N.who === me || N.who === 'X')) {
    const S = CG_ST[N.mv], t = N.t - T, from = Math.min(0.17, P ? Math.max(0.05, (N.t - P.t) - 0.055) : 0.17), out = 0.038;
    if (t < from) p = t > out ? lerpPose(p, S.w, easeOut(clamp((from - t) / Math.max(0.012, from - out), 0, 1))) : lerpPose(S.w, S.h, Math.pow(1 - t / out, 1.5));
  }
  return { ...p, raw: true };
}
// the set pieces - and his TIME SLOW: a BRAWL till 16s, then they barely move and it's all him till the slam
const CG_TS = { on: 15.99, off: 17.85, color: '#b39dff' };
const CG_TSW = [[10.1, 12.0], [15.99, 17.85]];                   // (his TIME SLOWS - when they're on)
const cgTs = T => CG_TSW.find(w => T >= w[0] && T < w[1]);
const CG_SET = [[5.05, 'burst'], [9.78, 'spiked'], [10.07, 'floored'], [10.1, 'tstop'], [12.0, 'tres'], [12.5, 'beam'], [13.29, 'beam'], [15.99, 'tstop'], [17.41, 'vbeam'], [17.85, 'slam']];
const CG_HITS = CG_SET.concat(CG_BLOWS.map(b => [b.t, b.kind, b])).sort((a, b) => a[0] - b[0]);
// (the last fall: HEAVEN'S AXE, down onto them)
const CG_COMBO = [[17.5, 17.88, 'kFinish', { fx: 'drop', at: 17.84 }]];
const cgMove = (k, src) => (src === 'main' ? COLBY_MOVES[k] : CHARACTERS.COLBY.bareMoves[k]) || CHARACTERS.COLBY.bareMoves[k] || COLBY_MOVES[k];
const cgCombo = T => CG_COMBO.find(m => T >= m[0] && T < m[1]);
const cgNoSc = p => { if (!p || !p.sc) return p; const q = { ...p }; delete q.sc; return q; };   // (bare hands - no scythe in it)
// where a move is at, u = 0 (wound up) .. 1 (fully out): wind -> strike, snapped
function cgMoveFx(a, f, kind, air, h) {                          // (the moment one of his moves lands)
  const T = a.songT;
  if (kind === 'arc') a.fx.push({ kind: 'karc', x: f.x, y: f.y - (air ? 52 : 60), t0: T, face: f.face, up: air ? 1 : 0, seed: Math.random() });
  else if (kind === 'drop') { const v = a.victim || f; a.fx.push({ kind: 'kdrop', x: v.x, y: v.y - 60, t0: T }); shake = Math.max(shake, 14); }   // (down onto THEM)
  else if (kind === 'chidori') {                                   // CHIDORI: lightning tearing off his hand
    const B = a.bolts || (a.bolts = []);
    for (let i = 0; i < 8; i++) B.push({ x0: h.x, y0: h.y, x1: h.x + f.face * (40 + 120 * Math.random()), y1: h.y + (Math.random() - 0.5) * 140, t0: T, seed: Math.random() * 1000, big: true });
    burst(h.x, h.y, ['#ffffff', CG_CB.cyan, '#9feaff'], 18, f.face > 0 ? 0 : Math.PI, 0.8, 700, { grav: 0 });
    a.fx.push({ kind: 'kchi', x: h.x, y: h.y, t0: T }); if (sfx.beam) sfx.beam(0.35);
  }
}
function cgMovePose(mv, u) {
  const W0 = cgNoSc(mv.wind) || CG_POSE.guard, S0 = cgNoSc(mv.strike) || W0;
  return lerpPose(W0, S0, clamp(u, 0, 1));
}
function cgTrack(K, T) {
  if (T <= K[0][0]) return { x: K[0][1], y: K[0][2] };
  for (let i = 0; i + 1 < K.length; i++) if (T < K[i + 1][0]) {
    const a = K[i], b = K[i + 1], u = (T - a[0]) / (b[0] - a[0]), e = b[3], m = e === 'l' ? u : e === 'o' ? easeOut(u) : e === 'i' ? u * u : u * u * (3 - 2 * u);
    return { x: lerp(a[1], b[1], m), y: lerp(a[2], b[2], m) };
  }
  const z = K[K.length - 1]; return { x: z[1], y: z[2] };
}
const cgStep = (L, T) => { let p = L[0][1]; for (const [t, v] of L) if (T >= t) p = v; return p; };
// his LIGHTNING: wherever he's been, crackling blue lines hang in the air a moment - he moves faster than his own lightning
function cgBolt(a, f, T) {
  const B = a.bolts || (a.bolts = []), p = { x: f.x, y: f.y - 50 }, L = a.boltLast;
  if (!L) { a.boltLast = { ...p, t: T }; return; }
  const d = Math.hypot(p.x - L.x, p.y - L.y);
  if (d > 14 && T - L.t < 0.25) B.push({ x0: L.x, y0: L.y, x1: p.x, y1: p.y, t0: T, seed: Math.random() * 1000, big: d > 60 });
  else if (a.strike && T - a.strike.t < 0.02 && !B.some(b => b.t0 === T)) B.push({ x0: p.x, y0: p.y, x1: p.x + (Math.random() - 0.5) * 90, y1: p.y + (Math.random() - 0.5) * 90, t0: T, seed: Math.random() * 1000 });
  if (d > 14 || T - L.t >= 0.25) a.boltLast = { ...p, t: T };
  while (B.length && T - B[0].t0 > 0.45) B.shift();
  if (B.length > 220) B.splice(0, B.length - 220);
}
function drawCgBolts(a, T) {
  const B = a.bolts; if (!B || !B.length) return;
  const sc = sctx, Z = camZ(), fl = Math.floor(T * 30);                 // (the bolts flicker - a new shape 30 times a second)
  sc.save(); sc.globalCompositeOperation = 'lighter'; sc.lineCap = 'round'; sc.lineJoin = 'round';
  for (const b of B) {
    const age = T - b.t0, k = 1 - age / 0.45; if (k <= 0) continue;
    const p0 = toScreen(b.x0, b.y0), p1 = toScreen(b.x1, b.y1), len = Math.hypot(p1.x - p0.x, p1.y - p0.y), n = Math.max(2, Math.min(9, Math.round(len / (14 * Z)))), nx = -(p1.y - p0.y) / (len || 1), ny = (p1.x - p0.x) / (len || 1);
    const pts = [p0]; for (let i = 1; i < n; i++) { const u = i / n, o = (hash(b.seed + i * 7.3 + fl) - 0.5) * 26 * Z; pts.push({ x: lerp(p0.x, p1.x, u) + nx * o, y: lerp(p0.y, p1.y, u) + ny * o }); } pts.push(p1);
    if (hash(b.seed + fl * 1.7) < 0.18 * (1 - k)) continue;              // (it sputters out)
    for (const [w, col] of [[7 * Z, `rgba(60,150,255,${0.35 * k})`], [3.2 * Z, `rgba(95,227,255,${0.85 * k})`], [1.2 * Z, `rgba(240,252,255,${k})`]]) {
      sc.strokeStyle = col; sc.lineWidth = Math.max(0.8, w); sc.beginPath(); sc.moveTo(pts[0].x, pts[0].y); for (const q of pts) sc.lineTo(q.x, q.y); sc.stroke();
    }
    if (hash(b.seed * 3.1 + fl) < 0.5) {                                 // a fork off it
      const q = pts[1 + Math.floor(hash(b.seed + fl) * (pts.length - 2))], an = hash(b.seed * 5 + fl) * Math.PI * 2, r = (12 + 22 * hash(b.seed + fl * 3)) * Z;
      sc.strokeStyle = `rgba(150,235,255,${0.8 * k})`; sc.lineWidth = Math.max(0.8, 1.6 * Z); sc.beginPath(); sc.moveTo(q.x, q.y);
      sc.lineTo(q.x + Math.cos(an) * r * 0.5 + (hash(fl + b.seed) - 0.5) * 8 * Z, q.y + Math.sin(an) * r * 0.5); sc.lineTo(q.x + Math.cos(an) * r, q.y + Math.sin(an) * r); sc.stroke();
    }
  }
  sc.restore();
}
// his TIME SLOW: the world drained to grey-violet, a great clock stopped over it all, a clock round THEM - and only he's in colour
function drawCgTimeSlow(f, a, T, redraw, full, w) {
  const sc = sctx, Z = camZ(), v = a.victim, k = clamp((T - w[0]) / 0.12, 0, 1) * clamp((w[1] + 0.15 - T) / 0.15, 0, 1), el = T - w[0];
  sc.globalCompositeOperation = 'saturation'; sc.fillStyle = `rgba(128,128,128,${0.92 * k})`; sc.fillRect(-OX, -OY, SW, SH);
  sc.globalCompositeOperation = 'source-over'; full(`rgba(70,40,140,${0.24 * k})`);
  const vg = sc.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, Math.max(W, H) * 0.75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(20,10,45,${0.6 * k})`);
  sc.fillStyle = vg; sc.fillRect(-OX, -OY, SW, SH);
  // the great clock, stopped
  const R = H * 0.4, cx = W / 2, cy = H / 2;
  sc.strokeStyle = `rgba(205,190,255,${0.24 * k})`; sc.lineWidth = 6; sc.beginPath(); sc.arc(cx, cy, R, 0, Math.PI * 2); sc.stroke();
  sc.lineWidth = 2; sc.beginPath(); sc.arc(cx, cy, R * 0.92, 0, Math.PI * 2); sc.stroke();
  for (let i = 0; i < 60; i++) { const an = i / 60 * Math.PI * 2, bg = i % 5 === 0, r0 = R * (bg ? 0.8 : 0.86); sc.lineWidth = bg ? 5 : 2; sc.beginPath(); sc.moveTo(cx + Math.cos(an) * r0, cy + Math.sin(an) * r0); sc.lineTo(cx + Math.cos(an) * R * 0.92, cy + Math.sin(an) * R * 0.92); sc.stroke(); }
  const tick = Math.floor(el / 1.6), shud = (el % 1.6) < 0.06 ? 0.03 * Math.sin(el * 200) : 0;   // (the second hand: one tick in all that time)
  for (const [an, len, w] of [[-Math.PI / 2 + 0.95, 0.5, 9], [-Math.PI / 2 + 2.62, 0.72, 5], [-Math.PI / 2 + 4.1 + tick * Math.PI / 30 + shud, 0.82, 2]]) {
    sc.strokeStyle = `rgba(225,215,255,${0.3 * k})`; sc.lineWidth = w; sc.beginPath(); sc.moveTo(cx, cy); sc.lineTo(cx + Math.cos(an) * R * len, cy + Math.sin(an) * R * len); sc.stroke();
  }
  sc.fillStyle = `rgba(225,215,255,${0.3 * k})`; sc.beginPath(); sc.arc(cx, cy, 8, 0, Math.PI * 2); sc.fill();
  // dust hanging dead still in the air
  for (let i = 0; i < 46; i++) { sc.fillStyle = `rgba(220,210,255,${(0.25 + 0.2 * hash(i * 9.1)) * k})`; sc.fillRect(hash(i * 1.37) * W, hash(i * 2.71) * H, 2 + 2 * hash(i), 2 + 2 * hash(i)); }
  // a clock round them - its hand crawling
  if (v) {
    const p = toScreen(v.x, v.y - 50), r = 62 * Z * ((v.look && v.look.scale) || 1);
    sc.strokeStyle = `rgba(179,157,255,${0.9 * k})`; sc.lineWidth = 3; sc.beginPath(); sc.arc(p.x, p.y, r, 0, Math.PI * 2); sc.stroke();
    for (let i = 0; i < 12; i++) { const an = i / 12 * Math.PI * 2; sc.beginPath(); sc.moveTo(p.x + Math.cos(an) * (r - 7), p.y + Math.sin(an) * (r - 7)); sc.lineTo(p.x + Math.cos(an) * r, p.y + Math.sin(an) * r); sc.stroke(); }
    const ha = -Math.PI / 2 + el * 0.08; sc.strokeStyle = `rgba(255,255,255,${k})`; sc.lineWidth = 4; sc.beginPath(); sc.moveTo(p.x, p.y); sc.lineTo(p.x + Math.cos(ha) * (r - 12), p.y + Math.sin(ha) * (r - 12)); sc.stroke();
  }
  // him, in full colour, with a cyan edge
  redraw(f, {}); sc.globalCompositeOperation = 'lighter'; redraw(f, { tint: '#5fe3ff', alpha: 0.3 * k, outline: 4 }); sc.globalCompositeOperation = 'source-over';
}
function startCgComeback(f) {
  f.vx = f.vy = 0; f.shielding = false; f.atkBuf = f.spcBuf = f.jumpBuf = f.grabBuf = 0;
  f.action = { type: 'leeUlt', cg: true, t: 0, songT: 0, freeze: true, comeback: true, ev: new Set(), fx: [], weights: [], craters: [], x0: f.x, y0: f.y, gy: floorAt(f.x),
               air: !f.ground, cam: { x: f.x, y: f.y - 40, z: 1.5, speed: 4 } };
  stopLeeSong(f);
  if (soundOn) { try { const el = new Audio(CG_CB.src); el.preload = 'auto'; el.volume = clamp(CG_CB.vol * settings.master * settings.music * 1.6, 0, 1); el.play().catch(() => {}); f.leeSong = { el, at: performance.now() }; } catch (e) {} }
}
function stepCgComeback(f, a, dt) {
  a.songT += dt / uiRealRate();
  if (f.leeSong && f.leeSong.el && !f.leeSong.el.paused && !netActive()) { const ct = f.leeSong.el.currentTime; if (ct > 0.05 && Math.abs(ct - a.songT) < 0.6) a.songT = ct; }
  const C = CG_CB, T = a.songT, ev = k => (a.ev.has(k) ? false : (a.ev.add(k), true)), pw = (f.ultPower || 1) * powerOf(f), gy = a.gy;
  const S = (f.look && f.look.scale) || 1, LIE_Y = (LEG_UP + LEG_LOW - 4) * S;
  f.vx = f.vy = 0;
  // ================= BEFORE HE REACHES THEM =================
  if (!a.victim) {
    f.x = a.x0; f.y = a.air ? a.y0 + Math.sin(T * 2.4) * 4 : gy; f.ground = !a.air;   // (hanging there in the air, if that's where he went out)
    if (T < C.up) { if (a.air) a.pose = { ...CG_POSE.tumble, spin: -f.face * 0.5 * (1 - T / C.up) }; else { a.pose = { ...CG_POSE.lie, spin: -f.face * Math.PI / 2 }; f.y = gy + LIE_Y; } a.cam = { x: f.x, y: f.y - 30, z: 2.1, speed: 3 }; }
    else if (T < C.stand) { a.pose = lerpPose(CG_POSE.kneel, CG_POSE.stand, clamp((T - C.up - 0.2) / 0.2, 0, 1)); a.cam = { x: f.x, y: f.y - 50, z: 2.0, speed: 3 }; }
    else if (T < C.crouch) {                                         // POWERING UP: the cyan flame (see drawCgCut) - only him
      const k = clamp((T - C.aura) / (C.auraEnd - C.aura), 0, 1);
      a.pose = T < C.aura ? CG_POSE.stand : CG_POSE.charge;
      if (T >= C.aura && ev('aura')) { sfx.beam(0.6); shake = Math.max(shake, 12); burst(f.x, f.y - 50, ['#ffffff', C.cyan], 30, 0, Math.PI, 700, { grav: 0 }); auraWaves.push({ x: f.x, y: f.y - 50, t: 0, dur: 0.4, max: 200, color: C.cyan }); }
      if (T >= C.aura && T < C.auraEnd) {
        shake = Math.max(shake, 3 + 3 * k);
        if (Math.random() < dt * 50) particles.push({ x: f.x + (Math.random() - 0.5) * 70, y: f.y - Math.random() * 30, vx: 0, vy: -300 - Math.random() * 400, life: 0.45, max: 0.45, size: 2.5, color: Math.random() < 0.5 ? '#ffffff' : C.cyan, type: 'bit', grav: 0 });
        if (!a.air && Math.random() < dt * 8) dust(f.x + (Math.random() - 0.5) * 120, gy, 2, 1.5);
      }
      const foe = comebackFoe(f) || leeFoeFor(f, true); if (foe) f.face = Math.sign(foe.x - f.x) || f.face;
      a.cam = { x: f.x, y: f.y - 80, z: 1.75 - 0.25 * k, speed: 3 };
    } else if (T < C.dash) {                                         // down into the crouch
      a.pose = lerpPose(CG_POSE.charge, CG_POSE.crouch, clamp((T - C.crouch) / 0.12, 0, 1));
      const foe = comebackFoe(f) || leeFoeFor(f, true); if (foe) f.face = Math.sign(foe.x - f.x) || f.face;
      a.cam = { x: f.x + f.face * 60, y: f.y - 50, z: 1.8, speed: 4 };
    } else {                                                         // THE DASH - straight at them
      if (!a.dashFrom) {
        a.dashFrom = { x: f.x }; a.target = leeFoeFor(f, true);
        ghosts.push({ fig: figureOf(f), life: 0.3, max: 0.3, color: '#ffffff' }); burst(f.x, f.y - 50, ['#ffffff', C.cyan], 20, 0, Math.PI, 600, { grav: 0 });
        sfx.whoosh(true); if (!a.air) dust(f.x, gy, 16, 2);
      }
      const tg = a.target;
      if (!tg || !fighters.includes(tg) || tg.respawnTimer > 0) { stopLeeSong(f); f.action = { type: 'land', t: 0, dur: 0.3 }; return; }
      const u = clamp((T - C.dash) / C.dashDur, 0, 1), dir = Math.sign(tg.x - a.dashFrom.x) || f.face;
      f.x = lerp(a.dashFrom.x, tg.x - dir * 84, u); f.y = lerp(a.y0 + (a.air ? 0 : 0), gy, u * u); if (!a.air) f.y = gy; f.face = dir; a.pose = a.air ? CG_POSE.fly : CG_POSE.run;
      if (Math.random() < dt * 90) ghosts.push({ fig: figureOf(f), life: 0.16, max: 0.16, color: C.cyan });
      a.cam = { x: f.x, y: f.y - 60, z: 1.1, speed: 12 };
      if (u >= 1) {                                                  // CAUGHT - the rest plays out
        a.victim = tg; tg.shielding = false; tg.vx = tg.vy = 0; tg.action = { type: 'leeVictim', t: 0, by: f };
        const sL = stageL(), sR = stageR(), m = 470;
        a.cx = sR - sL > 2 * m ? clamp((f.x + tg.x) / 2, sL + m, sR - m) : (sL + sR) / 2;
        a.side = -dir;                                               // (his side of the fight)
        sfx.hit(1); shake = Math.max(shake, 14);
      }
    }
    return;
  }
  // ================= THE FIGHT =================
  const v = a.victim, sd = a.side, cx = a.cx;
  if (!fighters.includes(v) || v.respawnTimer > 0) { stopLeeSong(f); f.action = { type: 'land', t: 0, dur: 0.3 }; return; }
  if (!v.action || v.action.type !== 'leeVictim') v.action = { type: 'leeVictim', t: 0, by: f, buryY: v.action && v.action.buryY };
  const X = x => cx + sd * x, put = (g, x, y) => { g.x = x; g.y = y; g.vx = g.vy = 0; g.ground = y >= gy - 1; g.onPlatform = null; };
  let pc = cgTrack(CG_C, T), pv = cgTrack(CG_V, T);
  const tsw = cgTs(T), ts = !!tsw;
  if (T >= 10.2 && T < 12.0) { pv = { x: -50 + Math.sin(T * 1.3) * 3, y: 0 }; pc = { x: pc.x, y: 0 }; }                         // (THE DOME: they're slowed to nothing, he's all round them)
  if (T >= 14.7 && T < 16.27) { pv = { x: -175 + Math.sin(T * 1.3) * 4, y: 335 }; pc = { x: pc.x, y: 335 }; }                    // (THE SPHERE)
  const fw = T >= 5.9 && T < 17.3 ? cgFight(T, pc, pv, S, (v.look && v.look.scale) || 1, ts) : 0;                                 // IN RANGE: every blow connects
  // HIM
  let cp = cgStep(CG_CPOSE, T);
  if (cp === 'dome') cp = 'run'; else if (cp === 'orb') cp = 'fly';
  const cmb = T >= 6.0 ? cgCombo(T) : null;
  const walking = cp === 'walk' && T < 20.15;
  if (walking) { const w = Math.sin(T * 9); a.pose = CG_P(0.08, -3, [0.45 * w, 0.25], [-0.45 * w, 0.25], [-0.3 * w, -0.3], [0.3 * w, -0.3]); }
  else if (cp === 'lie') a.pose = { ...CG_POSE.lie, spin: sd * Math.PI / 2 };
  else a.pose = CG_POSE[cp] || CG_POSE.guard;
  put(f, X(pc.x), gy - pc.y + (cp === 'lie' ? LIE_Y : 0));
  f.face = walking ? sd : (Math.sign(v.x - f.x) || -sd);
  // HIS MOVES: in the combo, the move for this stretch; in a flurry, the move for the blow that just landed
  {
    const air = pc.y > 40, hand = () => ({ x: f.x + f.face * 46, y: f.y - 62 });
    let mv = null, u = 0, o = {}, flipK = -1, turnNow = false, base = a.pose, back = 0, tag = null;
    if (cmb) {
      const [t0, t1, key, oo = {}] = cmb, h = oo.at;                                        // (when it LANDS)
      mv = cgMove(key, oo.src); o = oo; tag = 'c' + t0;
      u = T < h - 0.04 ? 0.2 * clamp((T - t0) / (h - 0.04 - t0), 0, 1) : 0.2 + 0.8 * clamp((T - h + 0.04) / 0.04, 0, 1);
      back = clamp((T - (t1 - 0.05)) / 0.05, 0, 1) * 0.3;                                   // (only a hint of recovery - the next one's already coming)
      if (o.turn && T >= h - 0.08 && T < h - 0.015) turnNow = true;
      if (o.flip) flipK = clamp((T - t0) / (t1 - t0), 0, 1);
      if (T >= h && ev(tag)) cgMoveFx(a, f, o.fx, air, hand());
    }
    if (fw > 0 && !mv) {                                              // THE FIGHT: his strike, or what theirs did to him
      const [P] = cgBlowsAt(T); a.pose = cgFightPose('C', T, fw < 1 ? lerpPose(a.pose, CG_POSE.guard, fw) : CG_POSE.guard, false);
      if (P && P.who === 'C' && T - P.t < 0.05 && ev('mv' + P.t)) cgMoveFx(a, f, P.fx || CG_ST[P.mv].fx, air, hand());
    }
    if (mv) {
      let p = cgMovePose(mv, u);
      if (back > 0) p = lerpPose(p, base, back);
      if (flipK >= 0) p = { ...p, spin: (p.spin || 0) - f.face * Math.PI * 2 * easeOut(flipK) };   // (a full flip through it)
      a.pose = p;
      if (turnNow) f.face = -f.face;                                                         // (whipping round - his back to them for a blink)
    }
  }
  if (cp === 'coil') { const k = clamp((T - 20.15) / 0.35, 0, 1); f.x += (Math.random() - 0.5) * 4 * k; shake = Math.max(shake, 2 + 5 * k); }   // (shaking with it)
  // THEM
  const buried = v.action.buryY !== undefined && T < C.fin;
  if (T >= C.fin && !a.parried) {                                    // THE LAST ONE: out of the crater, all the way to the edge of the stage
    if (!a.finTo) { const dir = -sd; a.finFrom = v.x; a.finDir = dir; a.finTo = dir > 0 ? stageR() - 50 : stageL() + 50; if ((a.finTo - v.x) * dir < 60) a.finTo = v.x + dir * 60; }
    const u = clamp((T - C.fin) / 0.42, 0, 1), fly = Math.min(1, u / 0.7);
    put(v, lerp(a.finFrom, a.finTo, u < 0.7 ? 0.88 * easeOut(fly) : 0.88 + 0.12 * easeOut((u - 0.7) / 0.3)), gy - Math.sin(fly * Math.PI) * 45);   // (a line through the air - then a skid along the floor)
    if (u < 1 && (a.finGhost = (a.finGhost || 0) - 1) <= 0) { a.finGhost = 2; ghosts.push({ fig: figureOf(v), life: 0.25, max: 0.25, color: '#ffffff' }); }
    if (u >= 0.7 && ev('finLand')) { dust(v.x, gy, 40, 4); shake = Math.max(shake, 26); sfx.slam(); burst(v.x, gy - 8, ['#8a7d6a', C.dust], 26, -Math.PI / 2, 1.2, 700, { grav: 1200 }); }
    if (u >= 0.7 && u < 1) dust(v.x, gy, 3, 2);
  } else put(v, X(pv.x), buried ? v.action.buryY + FK.bury.sink : gy - pv.y + (T >= C.slam && T - C.slam < 1.05 && !a.parried ? LIE_Y : 0));
  if (ts && fw > 0) v.face = a.tsFace || (a.tsFace = v.face); else { a.tsFace = 0; v.face = Math.sign(f.x - v.x) || sd; }          // (frozen in his time they can't turn to follow him)
  let vp = T < C.burst ? CG_POSE.push : pv.y > 40 ? CG_POSE.tumble : CG_POSE.guard;
  if (fw > 0 && !ts) vp = cgFightPose('V', T, fw < 1 ? lerpPose(vp, CG_POSE.guard, fw) : CG_POSE.guard, false);
  if (T >= 9.7 && T < 9.85) vp = CG_POSE.kick;                       // (the kick that spikes him)
  if (ts) {                                                          // SLOWED: they barely move - drifting into the blows like it's underwater
    if (a.tsW !== tsw[0]) { a.tsW = tsw[0]; a.tsPose = v.action.pose || CG_POSE.guard; }
    const slow = lerpPose(a.tsPose, pv.y > 40 ? CG_POSE.tumble : CG_POSE.stag, clamp((T - tsw[0]) / 6, 0, 1) * 0.8), hurt = cgFightPose('V', T, slow, (Math.sign(f.x - v.x) || 1) !== v.face);
    vp = { ...lerpPose(slow, hurt, 0.85), raw: true };
  }
  if (T >= C.fin && !a.parried) vp = T - C.fin < 0.3 ? { ...CG_POSE.tumble, spin: a.finDir * Math.min(1, (T - C.fin) / 0.3) * Math.PI * 2 } : T - C.fin < 0.6 ? { ...CG_POSE.lie, spin: -a.finDir * Math.PI / 2 } : CG_POSE.kneel;
  else if (buried) vp = a.parried ? CG_POSE.stand : CG_P(-0.15, 0, [0.1, 0.1], [-0.1, 0.1], [1.5 + 0.12 * Math.sin(T * 14), 0.7], [-1.5 - 0.12 * Math.sin(T * 12), -0.7]);
  else if (T >= C.slam && !a.parried) { const u = T - C.slam; vp = u < 1.05 ? { ...CG_POSE.lie, spin: sd * Math.PI / 2 } : u < 1.6 ? lerpPose(CG_POSE.kneel, CG_POSE.stag, clamp((u - 1.05) / 0.5, 0, 1)) : CG_P(-0.2, -4, [0.5, 0.4], [-0.4, 0.3], [0.9, -0.9 + 0.1 * Math.sin(T * 5)], [0.5, -1.1]); }   // (flattened - up, groggy - hands half up)
  else if (T >= C.slam) vp = CG_POSE.stand;
  v.action.pose = vp;
  // the after-images whenever he's moving fast
  const spd = Math.hypot(f.x - (a.lx ?? f.x), f.y - (a.ly ?? f.y)) / Math.max(dt, 1e-4); a.lx = f.x; a.ly = f.y;
  if (spd > 900 && (a.ghostT = (a.ghostT || 0) - dt) <= 0) { a.ghostT = 0.018; ghosts.push({ fig: figureOf(f), life: 0.2, max: 0.2, color: C.cyan }); }
  cgBolt(a, f, T);
  // THE BEATS
  const fxAt = (kind, x, y) => a.fx.push({ kind, x, y, t0: T });
  let hy = 55;                                                       // (how high up them it lands)
  const hitV = (dmg, big) => {
    v.damage += dmg * pw; if (v.minion && v.owner && v.owner.respawnTimer <= 0) v.owner.damage += dmg * pw * cloneLink(v.owner, v);
    v.hitFlash = 0.12; hitstop = Math.max(hitstop, big ? 0.035 : 0.01); shake = Math.max(shake, big ? 20 : 9); sfx.hit(big ? 0.8 : 0.4);
    burst(v.x, v.y - hy, ['#ffffff', C.cyan], big ? 22 : 10, v.x > f.x ? 0 : Math.PI, 0.9, big ? 800 : 550, { grav: 0 });
    particles.push({ x: v.x, y: v.y - hy, vx: 0, vy: 0, life: 0.1, max: 0.1, r: big ? 30 : 18, type: 'impact' });
    if (big && T >= 12) { impactFrame = Math.max(impactFrame, 0.06); impactAt = { x: v.x, y: v.y - hy, ang: 0, all: true, focus: true, invert: true }; }
  };
  const D = C.dmg;
  for (const [t, k, b] of CG_HITS) {
    if (T < t || !ev('h' + t)) continue;
    hy = b ? CG_AT[CG_ST[b.mv].at] * ((v.look && v.look.scale) || 1) : 55;
    const mx = (f.x + v.x) / 2, my = Math.min(f.y, v.y) - 55;
    switch (k) {
      case 'burst': fxAt('burst', mx, my); shake = Math.max(shake, 30); sfx.huge(); sfx.clash(true); dust(mx, gy, 40, 3.5); break;
      case 'clash': fxAt('clash', mx, my); sfx.clash(false); shake = Math.max(shake, 12); dust(mx, gy, 14, 2); burst(mx, my, ['#ffffff', C.cyan, '#ff9a6a'], 16, 0, Math.PI, 650, { grav: 0 }); break;
      case 'hit': hitV(D.hit, false); fxAt('spark', v.x, v.y - hy); break;
      case 'tstop':                                                  // TIME SLOW - the world drains, the clock stops
        fxAt('tstop', f.x, f.y - 55); shake = Math.max(shake, 18); sfx.clash(true); sfx.huge();
        auraWaves.push({ x: f.x, y: f.y - 55, t: 0, dur: 0.45, max: 900, color: CG_TS.color }); auraWaves.push({ x: f.x, y: f.y - 55, t: -0.06, dur: 0.4, max: 600, color: '#ffffff' });
        painTexts.push({ x: f.x, y: f.y - 150, t: 1.1, max: 1.1, text: 'TIME SLOW', big: true, ult: true });
        break;
      case 'tres':                                                   // time runs again - and they're straight back at him
        fxAt('tres', v.x, v.y - 55); shake = Math.max(shake, 14); sfx.clash(false); auraWaves.push({ x: v.x, y: v.y - 55, t: 0, dur: 0.3, max: 300, color: '#ffffff' }); break;
      case 'big': hitV(D.big, true); fxAt('clash', v.x, v.y - hy); break;
      case 'counter': hy = CG_AT[CG_ST[b.mv].at] * S;                      // THEM landing one on HIM (it's a brawl)
        f.hitFlash = 0.1; shake = Math.max(shake, 10); sfx.hit(0.5); fxAt('spark', f.x, f.y - hy);
        burst(f.x, f.y - hy, ['#ffffff', '#ffd0a0'], 10, f.x > v.x ? 0 : Math.PI, 0.9, 500, { grav: 0 }); break;
      case 'spiked': shake = Math.max(shake, 16); sfx.hit(0.7); burst(f.x, f.y - 50, ['#ffffff', '#ffd0a0'], 14, Math.PI / 2, 1, 600, { grav: 0 }); break;
      case 'floored': shake = Math.max(shake, 22); sfx.slam(); dust(f.x, gy, 40, 3); a.craters.push({ x: f.x, y: gy, r: 70 }); fxAt('dome', X(-50), gy); break;   // (he hits the floor - and gets straight back into it, in a dome of dust)
      case 'beam': hitV(D.beam, true); fxAt('beam', v.x, v.y - 55); if (sfx.beam) sfx.beam(0.5); else sfx.whoosh(true); break;
      case 'white': hitV(D.white, true); fxAt('white', v.x, v.y - 55); sfx.clash(true); break;
      case 'ring': fxAt('ring', v.x, v.y - 55); sfx.huge(); shake = Math.max(shake, 20); break;
      case 'punch': hitV(D.punch, true); fxAt('flash', v.x, v.y - 55); sfx.clash(true); break;
      case 'vbeam': fxAt('vbeam', v.x, v.y - 55); if (sfx.beam) sfx.beam(1); else sfx.huge(); shake = Math.max(shake, 18); break;
      case 'slam': {                                                 // INTO THE GROUND - a pillar of dust
        const sx = X(-340), sy = gy;
        if (!v.minion && cleanParryPress(v, 0.18)) { a.parried = true; perfectBlockFx(v, sx, sy - 40); }
        else {
          hitV(D.slam, true); v.lastHitBy = f; v.lastHitAt = time;   // (flattened into the crater - NOT buried: the last punch is the big one)
        }
        a.craters.push({ x: sx, y: sy, r: 150 }); cracks.push({ x: sx, y: sy, life: 4, max: 4, seed: (sx * 1.7) % 1000, size: 1.5 });
        shake = 32; impactFrame = 0.1; impactAt = { x: sx, y: sy - 30, ang: 0, all: true, focus: true, invert: true };
        sfx.huge(); sfx.slam(); dust(sx, sy, 70, 5); ring(sx, sy - 10); ring(sx, sy - 50);
        burst(sx, sy - 10, ['#8a7d6a', '#5a5246', C.dust, '#ffffff'], 80, -Math.PI / 2, 1.5, 1300, { grav: 1200 });
        auraWaves.push({ x: sx, y: sy - 10, t: 0, dur: 0.6, max: 420, color: C.dust });
        fxAt('pillar', sx, sy);
        break;
      }
    }
    if (b) a.strike = { t };
  }
  if (T >= C.fin && !a.parried && ev('fin')) {                       // THE FINAL PUNCH - everything he's got
    const hx = v.x, hy = v.y - 55;
    hitV(D.fin, true); v.lastHitBy = f; v.lastHitAt = time; v.action.buryY = undefined;
    impactFrame = 0.26; impactAt = { x: hx, y: hy, ang: 0, all: true, focus: true, invert: true };
    hitstop = Math.max(hitstop, 0.22); shake = 75; camPunch = 1; sfx.huge(); sfx.clash(true); sfx.hit(1); sfx.slam();
    burst(hx, hy, ['#ffffff', C.cyan, '#9feaff'], 60, f.x > v.x ? Math.PI : 0, 1.0, 1400, { grav: 0 });
    burst(hx, gy - 10, ['#8a7d6a', C.dust, '#ffffff'], 50, -Math.PI / 2, 1.4, 1100, { grav: 1200 });
    dust(hx, gy, 60, 5); ring(hx, hy); ring(hx, hy - 30);
    auraWaves.push({ x: hx, y: hy, t: 0, dur: 0.5, max: 700, color: C.cyan }); auraWaves.push({ x: hx, y: hy, t: -0.05, dur: 0.45, max: 500, color: '#ffffff' });
    cracks.push({ x: hx, y: gy, life: 4, max: 4, seed: (hx * 2.3) % 1000, size: 2 });
    fxAt('final', hx, hy);
  }
  if (T >= 14.75 && T < 15.9 && ev('orbIn')) fxAt('orb', X(-175), gy - 390);
  a.fx = a.fx.filter(e => T - e.t0 < 2.2);
  // THE CAMERA
  const far = Math.abs(f.x - v.x), hi = Math.max(gy - f.y, gy - v.y);
  if (T >= C.slam && T < C.walk && !(T >= C.fin && !a.parried)) a.cam = { x: X(-320), y: gy - 140, z: 0.85, speed: 4 };
  else if (T >= C.fin && !a.parried) a.cam = { x: (f.x + v.x) / 2, y: gy - 110, z: clamp(1100 / (Math.abs(f.x - v.x) + 500), 0.7, 1.4), speed: T - C.fin < 0.1 ? 30 : 7 };
  else if (T >= 20.5) a.cam = { x: (f.x + v.x) / 2, y: gy - 70, z: 2.0, speed: 14 };
  else if (T >= 20.15) a.cam = { x: f.x + f.face * 30, y: f.y - 60, z: 2.5, speed: 6 };
  else if (T >= C.walk) a.cam = { x: f.x + sd * 30, y: f.y - 80, z: 2.3, speed: 2.5 };
  else a.cam = { x: (T >= 10.2 && T < 12.0) || (T >= 14.7 && T < 16.27) ? v.x : (f.x + v.x) / 2, y: Math.min(f.y, v.y) - 70, z: clamp(1.9 - far / 800 - hi / 1400, 0.85, 1.75), speed: T < 13.9 ? 6 : 4 };
  // the song fades out as it ends - and the match starts again, with them stuck in the ground
  if (f.leeSong && f.leeSong.el && T > C.len - C.fade) { try { f.leeSong.el.volume = clamp(C.vol * settings.master * settings.music * 1.6, 0, 1) * clamp((C.len - T) / C.fade, 0, 1); } catch (e) {} }
  if (T >= C.len) {
    stopLeeSong(f);
    f.action = { type: 'land', t: 0, dur: 0.15 };
    if (a.finTo !== undefined) { put(v, a.finTo, gy); v.action = { type: 'hitstun', t: 0, dur: 0.45 }; }   // (down at the edge of the stage, still reeling)
    else { v.action = null; put(v, X(-340), gy); }
  }
}
// THE FACE-OFF's arms: the [upper arm, elbow] angles that put a fist `dx` ahead of the shoulder and `dy` below it - the elbow
// always hanging DOWN, the way an elbow bends (the old fixed pose folded them backwards, and the fists never met)
function cgArmTo(dx, dy) {
  const l1 = 16, l2 = 15, D = clamp(Math.hypot(dx, dy), 4, l1 + l2 - 0.3), to = Math.atan2(dx, dy);
  const up = Math.acos(clamp((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1)), lo = Math.acos(clamp((l2 * l2 + D * D - l1 * l1) / (2 * l2 * D), -1, 1));
  return [to - up, -(up + lo)];
}
// ...and the same for a LEG (a foot `dx` ahead of the hip, `dy` below it): the knee bends up and forward
function cgLegTo(dx, dy) {
  const l1 = LEG_UP, l2 = LEG_LOW, D = clamp(Math.hypot(dx, dy), 8, l1 + l2 - 0.4), to = Math.atan2(dx, dy);
  const up = Math.acos(clamp((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1)), lo = Math.acos(clamp((l2 * l2 + D * D - l1 * l1) / (2 * l2 * D), -1, 1));
  return [to + up, up + lo];
}
// `ps` with its fists / feet put AT points on the screen (goal: any of hA / hB / fA / fB), for a figure standing at st, drawn at
// size S. The 3D bodies stand turned toward the camera - so it looks at where each one really ended up, and corrects for it
function cgTips(fig, ps, st, S) {                                // (null: he's not drawn in 3D)
  const k0 = sketch; sketch = false; try {                       // (the cut's figures are never drawn as sketches - see rgFig)
    return d3Can(fig) ? d3Build({ ...fig, pose: ps, x: st.x, y: st.y, vx: 0, vy: 0, squash: 0, noScythe: true, sizeMul: S / ((fig.look && fig.look.scale) || 1) }, { noHair: true }, 0).tips : null;
  } finally { sketch = k0; }
}
function cgReach(fig, ps, st, S, goal) {
  const F = fig.face, hipY = st.y - (LEG_UP + LEG_LOW - 1 + ps.bob * LEG_SCALE) * S, at = {}, keys = Object.keys(goal);
  for (const h of keys) { const arm = h[0] === 'h'; at[h] = [(goal[h].x - st.x) * F / S - (arm ? Math.sin(ps.lean) * TORSO : 0), (goal[h].y - hipY) / S + (arm ? Math.cos(ps.lean) * TORSO : 0)]; }
  for (let i = 0; ; i++) {
    ps = { ...ps }; for (const h of keys) ps[(h[0] === 'h' ? 'arm' : 'leg') + h[1]] = (h[0] === 'h' ? cgArmTo : cgLegTo)(...at[h]);
    const got = i < 4 && cgTips(fig, ps, st, S); if (!got) break;
    for (const h of keys) if (got[h]) { const m = h[0] === 'h' ? 30.7 : LEG_UP + LEG_LOW - 0.4, q = [at[h][0] + (goal[h].x - got[h].x) * F / S, at[h][1] + (goal[h].y - got[h].y) / S], l = Math.min(1, m / Math.hypot(q[0], q[1])); at[h] = [q[0] * l, q[1] * l]; }   // (never past what the limb can reach)
  }
  return ps;
}
// (drawing - over the world)
function drawCgCut(f) {
  const a = f.action, C = CG_CB, T = a.songT || 0, Z = camZ(), sc = sctx, v = a.victim, now = performance.now() / 1000;
  sc.save(); sc.globalAlpha = 1;
  const full = col => { sc.fillStyle = col; sc.fillRect(-OX, -OY, SW, SH); };
  const figS = g => Z * ((g.look && g.look.scale) || 1) * (g.sizeMul || 1);
  const redraw = (g, opts) => { const p = toScreen(g.x, g.y); rgFig({ ...figureOf(g), noScythe: true }, p.x, p.y, figS(g), opts); };
  for (const cr of a.craters) {                                      // the craters
    const p = toScreen(cr.x, cr.y), r = cr.r * Z;
    sc.fillStyle = 'rgba(40,30,22,0.55)'; sc.beginPath(); sc.ellipse(p.x, p.y + 2, r, r * 0.22, 0, 0, Math.PI * 2); sc.fill();
  }
  // POWERING UP: a cyan FLAME round him - the world dark round it
  if (!v && T >= C.aura - 0.05 && T < C.crouch + 0.15) {
    const k = T < C.aura ? 0 : T < C.auraEnd ? 1 : clamp(1 - (T - C.auraEnd) / 0.3, 0, 1), on = clamp((T - C.aura) / 0.12, 0, 1);
    full(`rgba(0,0,0,${0.45 * k})`);
    const p = toScreen(f.x, f.y), hgt = (150 + 18 * Math.sin(now * 23)) * Z * on;
    sc.globalCompositeOperation = 'lighter';
    const gg = sc.createRadialGradient(p.x, p.y, 2, p.x, p.y, 120 * Z); gg.addColorStop(0, `rgba(95,227,255,${0.55 * k})`); gg.addColorStop(1, 'rgba(95,227,255,0)');
    sc.fillStyle = gg; sc.beginPath(); sc.ellipse(p.x, p.y, 120 * Z, 26 * Z, 0, 0, Math.PI * 2); sc.fill();
    for (let i = 0; i < 9; i++) {                                    // the tongues of the flame
      const off = (i - 4) / 4, w = (34 - Math.abs(off) * 12) * Z, h = hgt * (1 - Math.abs(off) * 0.45) * (0.8 + 0.3 * hash(i + Math.floor(now * 20))), bx = p.x + off * 40 * Z, tx = p.x + off * 30 * Z + Math.sin(now * 17 + i) * 6 * Z;
      const g = sc.createLinearGradient(0, p.y, 0, p.y - h - 1); g.addColorStop(0, `rgba(235,252,255,${0.4 * k})`); g.addColorStop(0.4, `rgba(95,227,255,${0.4 * k})`); g.addColorStop(1, 'rgba(95,227,255,0)');
      sc.fillStyle = g; sc.beginPath(); sc.moveTo(bx - w, p.y + 4 * Z);
      sc.quadraticCurveTo(bx - w * 1.1, p.y - h * 0.5, tx, p.y - h); sc.quadraticCurveTo(bx + w * 1.1, p.y - h * 0.5, bx + w, p.y + 4 * Z); sc.fill();
    }
    sc.globalCompositeOperation = 'source-over';
    redraw(f, {}); sc.globalCompositeOperation = 'lighter'; redraw(f, { tint: '#5fe3ff', alpha: 0.4 * k, outline: 5 }); sc.globalCompositeOperation = 'source-over';   // (him, inside it)
  }
  if (v) {
    const pf = toScreen(f.x, f.y - 55), pv = toScreen(v.x, v.y - 55), sdS = Math.sign(pf.x - pv.x) || 1;
    // THE FACE-OFF: right up close, fist against fist, eyes lit (LANCE throws a KICK instead - and Colby CATCHES it in both hands)
    if (T >= C.face - 0.04 && T < C.burst) {
      const k = clamp((T - C.face) / (C.burst - C.face), 0, 1), jit = () => (Math.random() - 0.5) * (2 + 6 * k);
      const g = sc.createLinearGradient(0, -OY, 0, H + OY); g.addColorStop(0, '#0d0b0c'); g.addColorStop(0.55, '#2a211d'); g.addColorStop(1, '#4a3a2e'); full(g);
      sc.strokeStyle = 'rgba(255,255,255,0.12)'; sc.lineWidth = 3;
      for (let i = 0; i < 40; i++) { const an = hash(i * 7.1) * Math.PI * 2, r0 = 160 + hash(i) * 80, r1 = r0 + 300 + 400 * hash(i * 3.3); sc.beginPath(); sc.moveTo(W / 2 + Math.cos(an) * r0, H / 2 + Math.sin(an) * r0); sc.lineTo(W / 2 + Math.cos(an) * r1, H / 2 + Math.sin(an) * r1); sc.stroke(); }
      const kick = !!(v.look && v.look.oneArm), SC = kick ? 4.8 + 0.4 * k : 5.2 + 0.7 * k, hy = H * 0.36;   // (kick: LANCE - pulled back a little, to fit the whole kick in)
      // both pairs of fists LOCKED together in the middle - and the two of them straining, shoving each other back and forth
      const shove = Math.sin(T * 7.5) * (5 + 9 * k) + Math.sin(T * 19) * 2.5, mx = W / 2 + (kick ? sdS * 75 : 0) + shove + jit() * 0.5, my = hy + (kick ? 3 : NECK + 3) * SC + Math.sin(T * 11) * 4;
      const floor = hy + (NECK + TORSO * Math.cos(0.44) + LEG_UP + LEG_LOW - 1 - 9 * LEG_SCALE) * SC;   // (where Colby's feet are, in the kick)
      for (const [g2, d, white] of [[v, -sdS, true], [f, sdS, false]]) {
        const face = -d, win = face * shove / 14;                     // (win: + = he's the one driving forward right now)
        const fig = { ...figureOf(g2), noScythe: true, rifle: false, face }, lean = 0.55 + 0.07 * win, mid = W / 2 + (kick ? sdS * 75 : 0);
        const hx1 = mid + d * (kick ? 18.5 : 20.5 - k) * SC + shove * 1.5 + jit(), hy1 = hy - 3 * win + jit();
        if (fig.d3) fig.d3 = { ...fig.d3, f: face, th: face > 0 ? D3.TURN : Math.PI - D3.TURN, w: 0, up: 0, sty: 0, gr: !(kick && g2 === v) && fig.d3.gr };   // (squared up from the first frame - they may still be turning round out of the fight)
        let ps = { ...CG_POSE.push, lean, legA: [1.0 + 0.08 * win, 0.5 + 0.12 * win], legB: [-1.0 - 0.06 * win, 0.3 - 0.1 * win] };
        if (kick && g2 === f) ps = { ...ps, lean: 0.44 + 0.07 * win, bob: -9 };   // (Colby: up taller, to take it at head height)
        const st = rgHeadAt(fig, ps, face, SC, hx1, hy1), fx = mx + d * 4 * SC;   // (4: half a fist - they meet knuckle to knuckle)
        if (kick && g2 === v) {                                       // LANCE'S KICK: a HIGH one - the leg on Colby's side driven up into his hands, the other dead straight under him, his body SIDE-ON (chest to the camera) and tipped right back off it
          const near = face > 0 ? 'B' : 'A', far = face > 0 ? 'A' : 'B', w = Math.sin(T * 7.5 - 0.6);
          ps = { ...CG_POSE.kick, side: 1, lean: -1.12 + 0.07 * win, bob: -0.6 - 0.8 * Math.max(0, -win), armA: face > 0 ? [1.65 + 0.05 * w + 0.02 * Math.sin(T * 47), -1.95 - 0.07 * w + 0.03 * Math.sin(T * 53)] : [1.5 + 0.1 * w, -0.55 - 0.15 * w], ['leg' + far]: [0.1 - 0.04 * win, 0.16 - 0.08 * win] };
          st.x = mid + d * 49.5 * SC + shove; st.y = floor;
          const K = 'leg' + near, LEN = (LEG_UP + LEG_LOW) * SC, gx = mx + d * 4 * SC, gy = my + 4 * SC, plant = { x: mid + d * 49.5 * SC, y: floor + 2.5 * SC }; let th = 1.95;
          for (let i = 0; i < 5; i++) {                                // the kicking knee LOCKED OUT: only the leg's angle and where he stands can bring that foot into Colby's hands
            ps = { ...ps, [K]: [th, 0] };
            const got = (cgTips(fig, ps, st, SC) || {})['f' + near] || { x: st.x + Math.sin(th) * LEN * face, y: st.y - (LEG_UP + LEG_LOW - 1 + ps.bob * LEG_SCALE) * SC + Math.cos(th) * LEN };
            st.x += gx - got.x; th = clamp(th + (got.y - gy) / (LEN * Math.sin(th)), 1.6, 2.5);
          }
          ps = cgReach(fig, ps, st, SC, { ['f' + far]: plant });        // (the other foot stays put on the floor while he's shoved back and forth over it)
        } else {
          const hi = { x: kick ? mx + d * SC : fx, y: my - (kick ? 4 * SC : 0) }, lo = { x: kick ? mx + d * SC : fx, y: my + (kick ? 9 : 11) * SC };   // (the kick: both hands flat on the sole of his foot, one above the other)
          ps = cgReach(fig, ps, st, SC, g2 === f && (!kick || face > 0) ? { hA: lo, hB: hi } : { hA: hi, hB: lo });            // (near fist to near fist, far to far - and in the kick his far hand's the high one: it reaches further)
        }
        rgFig({ ...fig, pose: ps }, st.x, st.y, SC, {});
        const r = 2.4 * SC;
        if (!(kick && g2 === v)) for (const dd of [-1, 1]) {            // (not Lance in his kick: his head's turned another way from the rest)
          const ex = hx1 + face * (3.5 + dd * 3.2) * SC, ey = hy1 - 1.5 * SC;
          sc.globalCompositeOperation = 'lighter';
          const eg = sc.createRadialGradient(ex, ey, 0, ex, ey, r * 4); eg.addColorStop(0, 'rgba(255,255,255,0.95)'); eg.addColorStop(0.4, white ? 'rgba(255,255,255,0.45)' : 'rgba(95,227,255,0.6)'); eg.addColorStop(1, 'rgba(0,0,0,0)');
          sc.fillStyle = eg; sc.beginPath(); sc.arc(ex, ey, r * 4, 0, Math.PI * 2); sc.fill(); sc.globalCompositeOperation = 'source-over';
          sc.fillStyle = '#ffffff'; sc.beginPath(); sc.ellipse(ex, ey, r * 1.2, r * 0.6, face * 0.3, 0, Math.PI * 2); sc.fill();
        }
      }
      sc.globalCompositeOperation = 'lighter';                        // the power crackling between their fists
      for (let i = 0; i < 5; i++) { sc.strokeStyle = i % 2 ? 'rgba(95,227,255,0.8)' : 'rgba(255,255,255,0.8)'; sc.lineWidth = 2 + 2 * hash(i); sc.beginPath(); let x = mx, y = my + (i % 2 ? 11 * SC : 0); sc.moveTo(x, y); for (let s = 0; s < 4; s++) { x += (Math.random() - 0.5) * 90; y += (Math.random() - 0.5) * 90; sc.lineTo(x, y); } sc.stroke(); }
      sc.globalCompositeOperation = 'source-over';
      if (T < C.face + 0.08) full(`rgba(255,255,255,${clamp(1 - (T - C.face) / 0.08, 0, 1)})`);
    }
    const tsw = CG_TSW.find(w => T >= w[0] && T < w[1] + 0.15); if (tsw) drawCgTimeSlow(f, a, T, redraw, full, tsw);
    drawCgBolts(a, T);
    for (const e of a.fx) {                                          // the timed effects
      const d = T - e.t0, p = toScreen(e.x, e.y);
      if (e.kind === 'final' && d < 0.6) {                             // THE FINAL PUNCH
        const k = d / 0.6;
        if (d < 0.1) full(`rgba(255,255,255,${0.95 - 3 * d})`);
        sc.strokeStyle = `rgba(255,255,255,${1 - k})`; sc.lineWidth = (22 - 16 * k) * Z; sc.beginPath(); sc.arc(p.x, p.y, (30 + 900 * easeOut(k)) * Z, 0, Math.PI * 2); sc.stroke();
        sc.strokeStyle = `rgba(95,227,255,${0.9 * (1 - k)})`; sc.lineWidth = 8 * Z; sc.beginPath(); sc.arc(p.x, p.y, (20 + 600 * easeOut(k)) * Z, 0, Math.PI * 2); sc.stroke();
        const gp = toScreen(e.x, a.gy); sc.strokeStyle = `rgba(217,190,150,${0.8 * (1 - k)})`; sc.lineWidth = 6 * Z; sc.beginPath(); sc.ellipse(gp.x, gp.y, (60 + 1000 * easeOut(k)) * Z, (12 + 60 * k) * Z, 0, 0, Math.PI * 2); sc.stroke();
        sc.strokeStyle = `rgba(255,255,255,${0.55 * (1 - k)})`; sc.lineWidth = 3;
        for (let i = 0; i < 28; i++) { const yy = p.y + (hash(i * 3.3) - 0.5) * 420 * Z, x0 = p.x + (a.finDir || 1) * (40 + hash(i) * 200) * Z; sc.beginPath(); sc.moveTo(x0, yy); sc.lineTo(x0 + (a.finDir || 1) * (200 + 500 * hash(i * 1.7)) * Z, yy); sc.stroke(); }
      } else if (e.kind === 'tres' && d < 0.18) {                      // time starts again: a snap of white
        full(`rgba(255,255,255,${0.6 * (1 - d / 0.18)})`);
        sc.strokeStyle = `rgba(215,200,255,${1 - d / 0.18})`; sc.lineWidth = 6; sc.beginPath(); sc.arc(W / 2, H / 2, H * (0.4 + 0.5 * d / 0.18), 0, Math.PI * 2); sc.stroke();
      } else if (e.kind === 'tstop' && d < 0.45) {                           // TIME SLOW: a flash, and a ring of stopped time racing out from him
        if (d < 0.07) { sc.globalCompositeOperation = 'difference'; full('rgba(255,255,255,0.9)'); sc.globalCompositeOperation = 'source-over'; }
        const k = d / 0.45; sc.strokeStyle = `rgba(215,200,255,${1 - k})`; sc.lineWidth = (18 - 12 * k);
        sc.beginPath(); sc.arc(p.x, p.y, (30 + 1400 * easeOut(k)) * Z, 0, Math.PI * 2); sc.stroke();
        sc.strokeStyle = `rgba(255,255,255,${0.8 * (1 - k)})`; sc.lineWidth = 4; sc.beginPath(); sc.arc(p.x, p.y, (20 + 1000 * easeOut(k)) * Z, 0, Math.PI * 2); sc.stroke();
      } else if (e.kind === 'burst' && d < 0.35) {
        full(`rgba(255,246,235,${0.95 * (1 - d / 0.35)})`);
        sc.strokeStyle = `rgba(255,255,255,${1 - d / 0.35})`; sc.lineWidth = 10; sc.beginPath(); sc.arc(p.x, p.y, (60 + 700 * easeOut(d / 0.35)) * Z, 0, Math.PI * 2); sc.stroke();
      } else if (e.kind === 'clash' && d < 0.25) {
        const k = d / 0.25; sc.strokeStyle = `rgba(255,236,220,${0.9 * (1 - k)})`; sc.lineWidth = 4 * Z;
        sc.beginPath(); sc.arc(p.x, p.y, (18 + 50 * easeOut(k)) * Z, 0, Math.PI * 2); sc.stroke();
        const gp = toScreen(e.x, a.gy); sc.strokeStyle = `rgba(217,190,150,${0.6 * (1 - k)})`; sc.lineWidth = 3 * Z; sc.beginPath(); sc.ellipse(gp.x, gp.y, (40 + 150 * k) * Z, (8 + 24 * k) * Z, 0, 0, Math.PI * 2); sc.stroke();
        if (d < 0.05) full('rgba(255,240,225,0.25)');
      } else if (e.kind === 'karc' && d < 0.2) {                       // a KICK: a crescent of cyan light where the leg went through
        const k = d / 0.2, g = easeOut(Math.min(1, d / 0.05)), R = (64 + 30 * easeOut(k)) * Z, tilt = e.up ? -0.5 : 0;
        const s0 = 1.0 + tilt, s1 = -1.35 + tilt, F = e.face > 0;
        const A0 = F ? s0 : Math.PI - s0, A1 = F ? s0 + (s1 - s0) * g : Math.PI - (s0 + (s1 - s0) * g);
        sc.save(); sc.globalCompositeOperation = 'lighter'; sc.lineCap = 'round';
        for (const [w, col] of [[18, `rgba(60,160,255,${0.35 * (1 - k)})`], [9, `rgba(95,227,255,${0.8 * (1 - k)})`], [3.5, `rgba(255,255,255,${1 - k})`]]) {
          sc.strokeStyle = col; sc.lineWidth = w * Z * (1 - 0.5 * k); sc.beginPath(); sc.arc(p.x, p.y, R, A0, A1, F); sc.stroke();
        }
        sc.restore();
      } else if (e.kind === 'kdrop' && d < 0.24) {                    // a blow straight DOWN: streaks driving into the floor
        const k = d / 0.24, gp = toScreen(e.x, a.gy);
        sc.save(); sc.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 7; i++) { const xx = p.x + (hash(e.t0 * 7 + i) - 0.5) * 70 * Z, y0 = p.y - (90 - 60 * k) * Z; sc.strokeStyle = i % 2 ? `rgba(95,227,255,${0.9 * (1 - k)})` : `rgba(255,255,255,${1 - k})`; sc.lineWidth = (i % 2 ? 5 : 2.5) * Z; sc.beginPath(); sc.moveTo(xx, y0); sc.lineTo(xx, lerp(y0, gp.y, easeOut(Math.min(1, d / 0.07)))); sc.stroke(); }
        sc.strokeStyle = `rgba(255,255,255,${1 - k})`; sc.lineWidth = 5 * Z; sc.beginPath(); sc.ellipse(gp.x, gp.y, (30 + 160 * easeOut(k)) * Z, (6 + 30 * k) * Z, 0, 0, Math.PI * 2); sc.stroke();
        sc.restore();
      } else if (e.kind === 'kchi' && d < 0.22) {                      // CHIDORI: a white-hot burst at his hand
        const k = d / 0.22; sc.save(); sc.globalCompositeOperation = 'lighter';
        const gg = sc.createRadialGradient(p.x, p.y, 0, p.x, p.y, 70 * Z); gg.addColorStop(0, `rgba(255,255,255,${1 - k})`); gg.addColorStop(0.4, `rgba(95,227,255,${0.8 * (1 - k)})`); gg.addColorStop(1, 'rgba(95,227,255,0)');
        sc.fillStyle = gg; sc.beginPath(); sc.arc(p.x, p.y, 70 * Z, 0, Math.PI * 2); sc.fill(); sc.restore();
      } else if (e.kind === 'spark' && d < 0.12) {
        sc.globalCompositeOperation = 'lighter'; sc.strokeStyle = `rgba(95,227,255,${1 - d / 0.12})`; sc.lineWidth = 3;
        for (let i = 0; i < 6; i++) { const an = hash(e.t0 * 9 + i) * Math.PI * 2, r = (14 + 40 * d / 0.12) * Z; sc.beginPath(); sc.moveTo(p.x + Math.cos(an) * r * 0.4, p.y + Math.sin(an) * r * 0.4); sc.lineTo(p.x + Math.cos(an) * r, p.y + Math.sin(an) * r); sc.stroke(); }
        sc.globalCompositeOperation = 'source-over';
      } else if (e.kind === 'dome' && T < 12.15) {                    // THE DOME OF DUST
        const k = clamp(d / 0.15, 0, 1) * clamp((12.15 - T) / 0.15, 0, 1), c = toScreen(e.x, e.y - 90), R = 250 * Z * (0.85 + 0.15 * easeOut(clamp(d / 0.3, 0, 1)));
        const g = sc.createRadialGradient(c.x, c.y, R * 0.3, c.x, c.y, R); g.addColorStop(0, `rgba(120,95,70,${0.18 * k})`); g.addColorStop(0.85, `rgba(201,167,124,${0.42 * k})`); g.addColorStop(1, 'rgba(201,167,124,0)');
        sc.fillStyle = g; sc.beginPath(); sc.arc(c.x, c.y, R, 0, Math.PI * 2); sc.fill();
        for (let i = 0; i < 16; i++) { const an = Math.PI + i / 15 * Math.PI, rr = R * (0.85 + 0.1 * Math.sin(now * 2 + i)); sc.fillStyle = `rgba(201,167,124,${0.45 * k})`; sc.beginPath(); sc.arc(c.x + Math.cos(an) * rr, c.y + R * 0.75 + Math.sin(an) * rr * 0.12, (34 + 18 * hash(i)) * Z, 0, Math.PI * 2); sc.fill(); }
        sc.strokeStyle = `rgba(255,240,220,${0.25 * k})`; sc.lineWidth = 2; sc.beginPath(); sc.arc(c.x, c.y, R * 0.97, Math.PI * 1.05, Math.PI * 1.95); sc.stroke();
      } else if (e.kind === 'beam' && d < 0.14) {                      // he tears through them: a streak of cyan light
        full(`rgba(20,90,110,${0.35 * (1 - d / 0.14)})`); sc.globalCompositeOperation = 'lighter';
        const yy = p.y + 30 * Z, g = sc.createLinearGradient(0, yy - 18 * Z, 0, yy + 18 * Z); g.addColorStop(0, 'rgba(95,227,255,0)'); g.addColorStop(0.5, `rgba(235,252,255,${1 - d / 0.14})`); g.addColorStop(1, 'rgba(95,227,255,0)');
        sc.fillStyle = g; sc.fillRect(-OX, yy - 18 * Z, SW, 36 * Z); sc.globalCompositeOperation = 'source-over';
      } else if (e.kind === 'white' && d < 0.32) {                     // the kick in a WHITE-OUT
        full(`rgba(255,250,240,${0.95 * (1 - d / 0.32)})`);
        if (d < 0.2) { redraw(f, { tint: '#3a8fb0' }); redraw(v, { tint: '#d84040' }); }
      } else if (e.kind === 'ring' && d < 0.4) {                       // the SHOCKWAVE up there
        const k = d / 0.4; full(`rgba(255,220,190,${0.35 * (1 - k)})`);
        sc.strokeStyle = `rgba(255,245,230,${1 - k})`; sc.lineWidth = (16 - 10 * k) * Z; sc.beginPath(); sc.arc(p.x, p.y, (40 + 130 * easeOut(k)) * Z, 0, Math.PI * 2); sc.stroke();
        sc.strokeStyle = `rgba(255,170,90,${0.7 * (1 - k)})`; sc.lineWidth = 4 * Z; sc.beginPath(); sc.arc(p.x, p.y, (30 + 110 * easeOut(k)) * Z, 0, Math.PI * 2); sc.stroke();
      } else if (e.kind === 'flash' && d < 0.2) {                      // the punch in a flash: a white line through them
        full(`rgba(255,255,255,${0.7 * (1 - d / 0.2)})`);
        sc.fillStyle = `rgba(255,255,255,${1 - d / 0.2})`; sc.fillRect(-OX, p.y - 5 * Z, SW, 10 * Z);
        redraw(v, { tint: '#d84040' }); redraw(f, { tint: '#3a8fb0' });
      } else if (e.kind === 'vbeam' && d < 0.26) {                     // a BEAM of light down onto them
        const k = d / 0.26; full(`rgba(20,95,105,${0.45 * (1 - k)})`); sc.globalCompositeOperation = 'lighter';
        const w = 30 * Z * (1 - 0.5 * k), g = sc.createLinearGradient(p.x - w, 0, p.x + w, 0); g.addColorStop(0, 'rgba(95,227,255,0)'); g.addColorStop(0.5, `rgba(235,252,255,${1 - k})`); g.addColorStop(1, 'rgba(95,227,255,0)');
        sc.fillStyle = g; sc.fillRect(p.x - w, -OY, w * 2, p.y + OY + 30 * Z); sc.globalCompositeOperation = 'source-over';
      } else if (e.kind === 'pillar' && d < 2.0) {                     // THE PILLAR OF DUST
        const grow = easeOut(clamp(d / 0.5, 0, 1)), al = d < 1.0 ? 0.9 : 0.9 * (1 - (d - 1.0) / 1.0);
        for (let i = 0; i < 30; i++) {
          const hgt = hash(i * 3.7) * 520 * grow * (0.4 + 0.6 * hash(i)), xx = p.x + (hash(i * 1.9) - 0.5) * (120 + hgt * 0.5) * Z, yy = p.y - hgt * Z + 30 * Z, r = (40 + 50 * hash(i * 5.3)) * Z * (0.7 + 0.5 * grow);
          sc.fillStyle = `rgba(${Math.round(150 + 40 * hash(i))},${Math.round(115 + 30 * hash(i))},${Math.round(85 + 20 * hash(i))},${al})`; sc.beginPath(); sc.arc(xx, yy, r, 0, Math.PI * 2); sc.fill();
        }
        if (d > 0.6) full(`rgba(150,115,85,${0.75 * clamp((d - 0.6) / 0.3, 0, 1) * clamp((2.0 - d) / 0.8, 0, 1)})`);   // (the haze it leaves)
      } else if (e.kind === 'orb' && T < 16.3) {                      // the SPHERE: they fight inside it up there, in the dark
        const k = clamp(d / 0.12, 0, 1) * clamp((16.3 - T) / 0.1, 0, 1), c = toScreen((f.x + v.x) / 2, (f.y + v.y) / 2 - 55);
        full(`rgba(8,8,12,${0.6 * k})`);
        sc.strokeStyle = `rgba(255,255,255,${0.1 * k})`; sc.lineWidth = 3;
        for (let i = 0; i < 26; i++) { const an = hash(i * 4.1) * Math.PI * 2, r0 = 170 * Z + hash(i) * 60, r1 = r0 + 250 + 300 * hash(i * 2.3); sc.beginPath(); sc.moveTo(c.x + Math.cos(an) * r0, c.y + Math.sin(an) * r0); sc.lineTo(c.x + Math.cos(an) * r1, c.y + Math.sin(an) * r1); sc.stroke(); }
        redraw(v, cgTs(T) ? { tint: '#9d8fd6' } : {}); redraw(f, {});                  // (them: frozen grey-violet - him: in colour)
        const R = 115 * Z; sc.strokeStyle = `rgba(255,255,255,${0.45 * k})`; sc.lineWidth = 2; sc.beginPath(); sc.arc(c.x, c.y, R, 0, Math.PI * 2); sc.stroke();
        sc.fillStyle = `rgba(255,255,255,${0.06 * k})`; sc.fill();
        sc.strokeStyle = `rgba(255,255,255,${0.7 * k})`; sc.lineWidth = 3; sc.beginPath(); sc.ellipse(c.x, c.y, R * 1.7, R * 0.2, Math.sin(T * 3) * 0.5, 0, Math.PI * 2); sc.stroke();
        sc.globalCompositeOperation = 'lighter'; sc.fillStyle = `rgba(95,227,255,${0.12 * k})`; sc.beginPath(); sc.arc(c.x, c.y, R * 0.8, 0, Math.PI * 2); sc.fill(); sc.globalCompositeOperation = 'source-over';
      }
    }
    // the STREAK of the two of them crossing in the air
    if (T >= 9.5 && T < 9.7) for (const [g2, col] of [[f, '#5fe3ff'], [v, '#ffffff']]) { const p = toScreen(g2.x, g2.y - 55); sc.fillStyle = col; sc.globalAlpha = 0.5; sc.fillRect(p.x - 220 * Z, p.y - 5 * Z, 440 * Z, 10 * Z); sc.globalAlpha = 1; }
    // THE LAST PUNCH: lightning pouring into his fist as he draws it back
    if (T >= 20.15 && T < C.fin && !a.parried) {
      const B = onePunchBody(f, a.pose), h = toScreen(B.hand.x, B.hand.y), k = clamp((T - 20.15) / 0.35, 0, 1);
      full(`rgba(0,0,0,${0.35 * k})`);
      sc.globalCompositeOperation = 'lighter';
      const gg = sc.createRadialGradient(h.x, h.y, 0, h.x, h.y, (14 + 46 * k) * Z); gg.addColorStop(0, 'rgba(255,255,255,1)'); gg.addColorStop(0.35, `rgba(95,227,255,${0.8 * k})`); gg.addColorStop(1, 'rgba(95,227,255,0)');
      sc.fillStyle = gg; sc.beginPath(); sc.arc(h.x, h.y, (14 + 46 * k) * Z, 0, Math.PI * 2); sc.fill();
      for (let i = 0; i < 7; i++) {
        const an = hash(i * 3.3 + Math.floor(T * 24)) * Math.PI * 2, r = (150 - 90 * k) * Z * (0.7 + 0.5 * hash(i)); let x = h.x + Math.cos(an) * r, y = h.y + Math.sin(an) * r;
        sc.strokeStyle = i % 2 ? 'rgba(95,227,255,0.9)' : 'rgba(235,252,255,0.9)'; sc.lineWidth = Math.max(1, 2 * Z); sc.beginPath(); sc.moveTo(x, y);
        for (let s2 = 1; s2 <= 4; s2++) { const u = s2 / 4; sc.lineTo(lerp(x, h.x, u) + (Math.random() - 0.5) * 18 * Z * (1 - u), lerp(y, h.y, u) + (Math.random() - 0.5) * 18 * Z * (1 - u)); }
        sc.stroke();
      }
      sc.globalCompositeOperation = 'source-over';
    }
    if (a.finTo !== undefined && T < C.fin + 0.6) {                // the streak they leave flying off
      const k = 1 - (T - C.fin) / 0.6, p0 = toScreen(a.finFrom, a.gy - 55), p1 = toScreen(v.x, v.y - 55);
      sc.globalCompositeOperation = 'lighter';
      for (const [w, col] of [[30, `rgba(95,227,255,${0.35 * k})`], [12, `rgba(235,252,255,${0.8 * k})`]]) { sc.strokeStyle = col; sc.lineWidth = w * Z; sc.lineCap = 'round'; sc.beginPath(); sc.moveTo(p0.x, p0.y); sc.lineTo(p1.x, p1.y); sc.stroke(); }
      sc.globalCompositeOperation = 'source-over';
    }
    // HIS EYES: burning cyan as he walks out of the dust
    if (T >= C.walk - 0.3) {
      const B = onePunchBody(f, a.pose), k = clamp((T - C.walk + 0.3) / 0.4, 0, 1);
      for (const dd of [-1, 1]) {
        const w = toScreen(B.head.x + f.face * (3.5 + dd * 3.2) * B.S, B.head.y - 1.5 * B.S), r = 2.4 * B.S * Z;
        sc.globalCompositeOperation = 'lighter'; const eg = sc.createRadialGradient(w.x, w.y, 0, w.x, w.y, r * 4 * k + 0.01);
        eg.addColorStop(0, 'rgba(235,252,255,0.95)'); eg.addColorStop(0.4, 'rgba(95,227,255,0.6)'); eg.addColorStop(1, 'rgba(95,227,255,0)');
        sc.fillStyle = eg; sc.beginPath(); sc.arc(w.x, w.y, r * 4 * k + 0.01, 0, Math.PI * 2); sc.fill();
        sc.fillStyle = `rgba(200,250,255,${0.6 * k})`; sc.fillRect(w.x - r * 6 * k, w.y - 0.6, r * 12 * k, 1.2); sc.globalCompositeOperation = 'source-over';
      }
    }
    sc.fillStyle = '#000'; sc.fillRect(-OX, -OY, SW, 54 + OY); sc.fillRect(-OX, H - 54, SW, 54 + OY);   // letterbox
  }
  sc.restore();
}

// ---------------- LANCE: SUPER SAIYAN GOD - his once-a-match comeback (knocked out with a FULL ult meter) ----------------
// The first time he's knocked out on his final stock, he DOESN'T die: wherever he went out, it stops - and to
// sounds/battle/lance-ssg-song.mp3 (from 0:24 of the song, the mp3 itself is cut) he hangs there battered in the dark...
// then SCREAMS "I WILL NOT LET YOU DESTROY MY WORLD!" and goes SUPER SAIYAN GOD - red hair, a red aura - and flies back
// into the fight with the damage he had. At 0:39 he grabs the nearest opponent, flies them round the whole stage and
// drives them into the middle of the floor as hard as he can, using himself as the battering ram (it hurts him too).
// Once per match - never again, even if he's revived. He stays Super Saiyan God - his OWN form (LANCE_FORMS[4]): the same
// damage as Super Saiyan 2, but faster. (Super Saiyan 2 itself is unchanged.)
// Seconds into the clip (0:24 - 0:38 of the song, the mp3 itself is cut - everything's done by 0:38):
//   0 - 4.85   ALL HOPE LOST: hanging in a grey, dying world - limp, then shaking, building to his breaking point
//              (the line "I WILL NOT LET YOU DESTROY MY WORLD!" starts at 1.5)
//   4.85       the KI AURA charging sound: a red flash - SUPER SAIYAN GOD - the colour floods back, his aura blazing
//              (he powers up where he is while the line finishes)
//   8.1        the line's DONE and the scream starts: he goes straight for them - and they CLASH, again and again, all over
//              the stage, a different exchange every time: fist to fist, flying kicks, a blur of a FLURRY ending in an
//              uppercut, a VANISH behind them for an elbow, a KI STRUGGLE (his beam drives theirs back onto them), a double
//              axe-handle that SPIKES them into the floor - he wins EVERY one...
//   ~12.6      ...after the last clash he GRABS them and rockets up as high as he can go...
//   13.3       ...then DRIVEN into the middle of the stage as hard as he can. Done at 14 (0:38).
const SSG = { line: 1.5, lineEnd: 7.6, scream: 4.85, go: 8.1,   // (scream: the KI AURA charging sound - he turns god there; go: the line's done - he flies)
              dashSpeed: 2800, seg: 0.32, slamAt: 13.3, climb: 0.55, dive: 0.11, len: 14.0, fadeOut: 0.6, vol: 1.0,
              rush0: 0.4, sep: 380, clashFoe: 1.0, clashSelf: 0.3,                    // (the CLASHES: he wins every one - a different move each time)
              moves: ['fist', 'kick', 'flurry', 'vanish', 'beam', 'axe'],
              kinds: { fist: { R: 0.26, apart: 0.34 }, kick: { R: 0.26, apart: 0.34 }, flurry: { R: 0.24, hold: 0.32, apart: 0.62 },
                       vanish: { R: 0.3, apart: 0.34 }, beam: { R: 0.22, hold: 0.36, apart: 0.66 }, axe: { R: 0.3, apart: 0.45 } },
              pre: [{ t: 10.0, from: 0, to: 1 }, { t: 11.7, from: 1, to: 0 }], preDive: 0.12, drag: 0.5, preRise: 0.18,   // the DRAGS: slammed into the floor and DRAGGED the whole length of the stage (left to right, then back)
              preHit: { dmg: 1.5 }, preSelf: 1,
              speed: 1.4, color: '#ff3b3b', hair: '#e8343a',
              slam: { dmg: 6, base: 120, growth: 0, angle: 84 }, selfDmg: 6 };   // (the final one LOOKS as hard as he can - but hits light: the comeback's already a free extra life)
const SSG_FORM = 4;                                              // (his own form in LANCE_FORMS - separate from Super Saiyan 2)
function startSsgCut(f) {
  f.sgUsed = true;                                              // (once a match - never again, even if he's revived)
  if (f.ui) { f.ui = false; stopUiSong(f); }
  const vb = viewBounds();
  const x = clamp(f.x, BLAST.left + 160, BLAST.right - 160), y = clamp(f.y, BLAST.top + 160, STAGE.y + 260);
  Object.assign(f, { x, y, vx: 0, vy: 0, ground: false, onPlatform: null, respawnTimer: 0, shielding: false, invuln: 0 });
  f.ultBuf = f.atkBuf = f.spcBuf = f.jumpBuf = f.grabBuf = 0;
  f.action = { type: 'sgCut', t: 0, songT: 0, x0: x, y0: y, cam: { x, y: y - 60, z: 1.4, speed: 3 } };
  impactFrame = 0.12; impactAt = { x, y: y - 50, ang: 0, all: true, focus: true, invert: true };
  shake = Math.max(shake, 14); sfx.huge();
  playSsgSong(f);
}
function playSsgSong(f) {
  stopSsgSong(f);
  if (!soundOn) return null;
  let el; try { el = new Audio('sounds/battle/lance-ssg-song.mp3'); } catch (e) { return null; }
  el.preload = 'auto'; el.volume = clamp(SSG.vol * settings.master * settings.music * 1.6, 0, 1);
  el.play().catch(() => {});
  const h = { el, at: performance.now() }; f.sgSong = h;
  return h;
}
function stopSsgSong(f) { if (f && f.sgSong) { try { f.sgSong.el.pause(); } catch (e) {} f.sgSong = null; } }
function ssgVictimFor(f) {
  { const k = comebackFoe(f); if (k) return k; }
  let best = null, bd = Infinity;
  for (const o of fighters) {
    if (o === f || o.minion || allies(f, o) || o.out || o.respawnTimer > 0 || o.dead) continue;
    const d = Math.hypot(o.x - f.x, o.y - f.y); if (d < bd) { bd = d; best = o; }
  }
  return best;
}
function stepSsgCut(f, a, dt) {
  f.vx = 0; f.vy = 0;
  a.songT += dt / uiRealRate();
  const C = SSG, T = a.songT, cam = a.cam, sL = stageL(), sR = stageR(), cx = (sL + sR) / 2;   // (the PLAYABLE stage - on the walk-off stage the floor runs past the KO lines)
  if (T < C.scream) {
    // ALL HOPE IS LOST: he hangs there limp in a grey, dying world - head down, drifting slowly down, bleeding, the last
    // ember of his power flickering and going out - while the line is said the shaking slowly starts... and builds...
    // until he's right at his breaking point, and then (at C.scream) it all comes back at once
    const k = T / C.scream, br = clamp((T - C.line) / (C.scream - C.line), 0, 1), snap = br * br;   // (snap: how close he is to snapping)
    const tr = Math.sin(T * 75) * 0.1 * snap + Math.sin(T * 41) * 0.04 * snap;            // (trembling - only once it starts building)
    const sink = T * 9;                                                                     // (drifting slowly down, helpless)
    f.x = a.x0 + Math.sin(T * 63) * 5 * snap; f.y = a.y0 + sink + Math.sin(T * 0.9) * 4;
    const limp = pose({ lean: 0.55, bob: 0, legA: [0.15, 0.35], legB: [-0.05, 0.45], armA: [0.05, 0.25] });   // head hanging, arm dangling
    const clench = pose({ lean: 0.2, bob: -8, legA: [0.55, 0.6], legB: [-0.5, 0.55], armA: [0.5, -1.2] });   // fists clenching, head coming up
    a.pose = { ...limp };
    for (const key of ['lean', 'bob']) a.pose[key] = lerp(limp[key], clench[key], snap) + (key === 'lean' ? tr : 0);
    for (const key of ['legA', 'legB', 'armA']) a.pose[key] = [lerp(limp[key][0], clench[key][0], snap) + (key === 'armA' ? tr : 0), lerp(limp[key][1], clench[key][1], snap)];
    cam.x = f.x; cam.y = f.y - 60; cam.z = 1.3 + 0.55 * k; cam.speed = 1.5;               // (pushing in on him, slowly)
    if (snap > 0.05) shake = Math.max(shake, 12 * snap);
    // drops falling off him (battered), the ember of his power sputtering out
    if (Math.random() < dt * 3) particles.push({ x: f.x + (Math.random() - 0.5) * 16, y: f.y - 40 - Math.random() * 40, vx: 0, vy: 40, life: 1.2, max: 1.2, size: 2, color: '#7a0b0b', type: 'bit', grav: 500 });
    if (T < C.line + 1 && Math.random() < dt * 4 * (1 - k)) particles.push({ x: f.x + (Math.random() - 0.5) * 40, y: f.y - Math.random() * 90, vx: 0, vy: -30, life: 0.4, max: 0.4, size: 2, color: '#ff6a5a', type: 'bit', grav: 0 });
    // ...and as he gets to the end of the line, it starts coming back: red cracking off him, building
    if (snap > 0.15 && Math.random() < dt * 40 * snap) particles.push({ x: f.x + (Math.random() - 0.5) * 60, y: f.y - Math.random() * 100, vx: (Math.random() - 0.5) * 60, vy: -80 - 160 * snap, life: 0.6, max: 0.6, size: 2 + 2 * snap, color: Math.random() < 0.6 ? '#ff6a5a' : '#ffffff', type: 'bit', grav: 0 });
    if (snap > 0.35 && Math.random() < dt * 10 * snap) bolt(f.x + (Math.random() - 0.5) * 50, f.y - Math.random() * 100, Math.random() * Math.PI * 2, 20 + 40 * snap, 0.05, Math.random() < 0.5 ? C.color : '#ffffff');
    if (snap > 0.5 && (a.waveT = (a.waveT || 0) - dt) <= 0) { a.waveT = 0.5 - 0.3 * snap; auraWaves.push({ x: f.x, y: f.y - 50, t: 0, dur: 0.35, max: 60 + 70 * snap, color: C.color }); }
    return;
  }
  if (!a.god) {                                                 // THE SCREAM: SUPER SAIYAN GOD
    a.god = true; f.ssg = true;
    setLanceForm(f, SSG_FORM);                                   // (his OWN form - Super Saiyan 2 is untouched)
    ultBanner = { t: 2.0, title: 'TRANSFORM', name: 'SUPER SAIYAN GOD', color: C.color, who: f };
    impactFrame = 0.16; impactAt = { x: f.x, y: f.y - 50, ang: 0, all: true, focus: true, invert: true };
    shake = Math.max(shake, 30); camPunch = 1; sfx.huge(); sfx.clash(true);
    ring(f.x, f.y - 50); ring(f.x, f.y - 90);
    burst(f.x, f.y - 50, [C.color, '#ffffff', '#ffb36b'], 80, 0, Math.PI, 1100, { grav: 0 });
  }
  const trail = (life = 0.25) => { if ((a.ghostT = (a.ghostT || 0) - dt) <= 0) { a.ghostT = 0.02; ghosts.push({ fig: figureOf(f), life, max: life, color: C.color }); if (a.victim && a.caught) ghosts.push({ fig: figureOf(a.victim), life: 0.18, max: 0.18, color: '#ffffff' }); } };
  const streaks = (vx, vy) => {                                 // speed lines streaming off them
    if (Math.random() < dt * 60) { const sp = Math.hypot(vx, vy) || 1; particles.push({ x: f.x + (Math.random() - 0.5) * 70, y: f.y - 40 + (Math.random() - 0.5) * 70, vx: -vx / sp * 1400, vy: -vy / sp * 1400, life: 0.12, max: 0.12, size: 2, color: Math.random() < 0.5 ? '#ffffff' : '#ff8a7a', type: 'bit', grav: 0 }); }
  };
  if (T < C.go) {                                               // the line - SCREAMING it out, the red aura blazing
    const sh = Math.sin(T * 60) * 0.03;
    f.x = a.x0; f.y = a.y0;
    a.pose = pose({ lean: -0.3 + sh, bob: -10, legA: [0.75, 0.55], legB: [-0.75, 0.55], armA: [0.5 + sh, -1.4] });
    cam.x = f.x; cam.y = f.y - 60; cam.z = 1.6; cam.speed = 3;
    shake = Math.max(shake, 10);
    if ((a.waveT = (a.waveT || 0) - dt) <= 0) { a.waveT = 0.3; auraWaves.push({ x: f.x, y: f.y - 50, t: 0, dur: 0.5, max: 150, color: C.color }); }
    if (Math.random() < dt * 30) burst(f.x, f.y - 50, [C.color, '#ffb36b'], 2, -Math.PI / 2, 1.2, 400, { grav: -200 });
    return;
  }
  // ---- THE CLASHES: the moment the line's done he goes straight for them - and they CLASH, again and again, all over the
  // stage: both rushing in from opposite sides, fist meeting fist - a flash, a shockwave - and he wins every one, knocking
  // them flying, chasing them into the next. After the last one he GRABS them, rockets up, and drives them into the stage ----
  if (a.victim === undefined) {
    const v = ssgVictimFor(f);
    a.victim = v || null;
    if (v) { v.action = { type: 'sgVictim', t: 0, by: f }; v.shielding = false; v.vx = v.vy = 0; }
    sfx.whoosh(true); sfx.vanish(1);
    burst(f.x, f.y - 50, [C.color, '#ffffff'], 30, 0, Math.PI, 700, { grav: 0 });
  }
  const v = a.victim, topY = STAGE.y - 900;
  if (!v) {                                                     // (nobody to fight: he just comes down in the middle)
    const dx = cx - f.x, dy = STAGE.y - f.y, d = Math.hypot(dx, dy), st = C.dashSpeed * dt;
    if (d <= st) { f.x = cx; f.y = STAGE.y; f.ground = true; f.action = { type: 'land', t: 0, dur: 0.3 }; stopSsgSong(f); dust(f.x, f.y, 20, 2.5); shake = 18; return; }
    f.x += dx / d * st; f.y += dy / d * st; f.face = Math.sign(dx) || f.face; trail(); streaks(dx, dy);
    a.pose = pose({ lean: 0.9, bob: -4, legA: [-0.3, 0.2], legB: [-0.5, 0.3], armA: [1.6, 0] });
    cam.x = f.x; cam.y = f.y - 50; cam.z = 1.0; cam.speed = 6;
    return;
  }
  const finale = C.slamAt - C.dive - C.climb;                   // (the last clash lands before this: then the grab and the climb)
  if (!a.ex) {                                                  // the CHOREOGRAPHY: where and how every clash happens, worked out once
    const xL = Math.max(sL + 120, BLAST.left + 360), xR = Math.min(sR - 120, BLAST.right - 360), mx = (xL + xR) / 2, rx = (xR - xL) / 2;
    const yT = STAGE.y - 470, yB = STAGE.y - 150;
    const Pk = k => ({ x: mx + (k % 2 ? 1 : -1) * rx * (0.25 + 0.6 * hash(k * 4.3 + 1.1)), y: lerp(yT, yB, hash(k * 2.7 + 5.3)) });
    const startsFor = (kind, P, k) => {                          // where the two of them come in from, for this kind of clash
      const side = k % 2 ? 1 : -1;
      if (kind === 'axe') return { A: { x: P.x - side * 60, y: P.y - 300 }, B: { x: P.x + side * 260, y: P.y + 20 } };   // (he comes down from ABOVE)
      if (kind === 'beam') return { A: { x: P.x - side * C.sep, y: P.y }, B: { x: P.x + side * C.sep, y: P.y } };          // (level, far apart: a ki duel)
      const ang = (side > 0 ? Math.PI : 0) + (hash(k * 6.1) - 0.5) * 1.1;
      return { A: { x: P.x - Math.cos(ang) * C.sep, y: P.y - Math.sin(ang) * C.sep * 0.6 }, B: { x: P.x + Math.cos(ang) * C.sep, y: P.y + Math.sin(ang) * C.sep * 0.6 } };
    };
    a.ex = []; let t0 = T, k = 0;
    let A = { x: f.x, y: f.y - 50 }, B = { x: v.x, y: v.y - 50 };      // (chest heights)
    while (k < C.moves.length) {
      const kind = C.moves[k], K = C.kinds[kind], R = k === 0 ? C.rush0 : K.R, tc = t0 + R;
      if (tc + (K.hold || 0) > finale - 0.05) break;
      const P = k === 0 ? { x: lerp(A.x, B.x, 0.55), y: clamp(lerp(A.y, B.y, 0.55) - 60, yT, yB) } : Pk(k);
      a.ex.push({ t0, tc, A, B, P, kind, hold: K.hold || 0 });
      const nk = C.moves[k + 1];
      if (nk) { const st = startsFor(nk, Pk(k + 1), k + 1); A = st.A; B = st.B; }
      for (const q of [A, B]) { q.x = clamp(q.x, xL - 160, xR + 160); q.y = clamp(q.y, yT - 120, STAGE.y - 60); }
      t0 = tc + K.apart; k++;
    }
  }
  const mvP = v.moveset || {}, punch = (mvP.fair || mvP.sideGround || mvP.jab || {}).strike, vkick = (mvP.dashAttack || mvP.fair || mvP.jab || {}).strike;
  const setPos = (g, p) => { g.x = p.x; g.y = Math.min(p.y + 50, STAGE.y); g.vx = g.vy = 0; };
  const hitFx = (x, y, big) => {                                // (a clash going off)
    impactFrame = Math.max(impactFrame, big ? 0.1 : 0.06); impactAt = { x, y, ang: 0, all: true, focus: true, invert: true };
    hitstop = Math.max(hitstop, big ? 0.07 : 0.04); shake = Math.max(shake, big ? 26 : 18); camPunch = 1; sfx.clash(true); sfx.hit(1);
    ring(x, y); auraWaves.push({ x, y, t: 0, dur: 0.35, max: big ? 230 : 160, color: C.color }); auraWaves.push({ x, y, t: -0.04, dur: 0.35, max: big ? 160 : 110, color: '#ffffff' });
    burst(x, y, [C.color, '#ffffff', '#ffb36b'], big ? 60 : 36, 0, Math.PI, big ? 1100 : 850, { grav: 0 });
    for (let b = 0; b < (big ? 8 : 5); b++) bolt(x, y, Math.random() * Math.PI * 2, 60 + Math.random() * 70, 0.12, b % 2 ? '#ffffff' : C.color);
  };
  const tumble = u => ({ ...pose({ lean: -0.4, bob: 0, legA: [0.5, 0.6], legB: [-0.3, 0.4], armA: [-0.8, 0.5], armB: [0.9, 0.4] }), spin: (u < 0.7 ? u * Math.PI * 3 : 0) * -v.face });
  const FLY = pose({ lean: 0.85, bob: -4, legA: [-0.3, 0.2], legB: [-0.5, 0.3], armA: [1.6, 0] });
  a.beamFx = null;
  let i = a.ex.findIndex((e, j) => T < (a.ex[j + 1] ? a.ex[j + 1].t0 : finale));
  if (i < 0) i = a.ex.length;
  if (i < a.ex.length) {
    const e = a.ex[i], nx = a.ex[i + 1], dirX = Math.sign(e.B.x - e.A.x) || 1;
    cam.x = clamp((f.x + v.x) / 2, cx - 300, cx + 300); cam.y = STAGE.y - 280; cam.z = 0.8; cam.speed = 5;
    // ---------- RUSHING IN ----------
    if (T < e.tc) {
      const u = clamp((T - e.t0) / (e.tc - e.t0), 0, 1), q = u * u * (3 - 2 * u) * 0.85 + u * 0.15;   // (accelerating into it)
      const gap = e.kind === 'beam' ? 150 : e.kind === 'axe' ? 0 : 26;
      const lpEnd = e.kind === 'axe' ? { x: e.P.x - dirX * 10, y: e.P.y - 70 } : { x: e.P.x - dirX * gap, y: e.P.y };
      if (!e.st) e.st = { A: { x: f.x, y: f.y - 50 }, B: { x: v.x, y: v.y - 50 } };   // (from wherever they actually are - never a jump)
      let lp = { x: lerp(e.st.A.x, lpEnd.x, q), y: lerp(e.st.A.y, lpEnd.y, q) };
      const vp = { x: lerp(e.st.B.x, e.P.x + dirX * gap, q), y: lerp(e.st.B.y, e.P.y, q) };
      f.face = dirX; v.face = -dirX;
      if (e.kind === 'vanish' && u > 0.7) {                       // VANISH: gone... and BEHIND them
        if (!e.blinked) { e.blinked = true; ghosts.push({ fig: figureOf(f), life: 0.3, max: 0.3, color: '#ffffff' }); sfx.vanish(1); burst(f.x, f.y - 50, ['#ffffff', C.color], 12, 0, Math.PI, 300, { grav: 0 }); }
        lp = { x: vp.x + dirX * 50, y: vp.y - 10 }; f.face = -dirX;
      }
      setPos(f, lp); setPos(v, vp);
      a.pose = e.kind === 'kick' ? pose({ lean: -0.3, bob: -4, legA: [1.7, 0.05], legB: [-0.5, 0.8], armA: [-0.6, -0.8] })            // flying kick
             : e.kind === 'axe' ? pose({ lean: -0.4 + u * 0.8, bob: -6, legA: [0.3, 0.5], legB: [-0.3, 0.6], armA: [3.0 - u * 1.2, -0.1] })   // hands together overhead...
             : e.kind === 'beam' ? pose({ lean: 0.3, bob: -6, legA: [0.6, 0.5], legB: [-0.5, 0.4], armA: [1.57, 0] })
             : e.kind === 'vanish' && u > 0.7 ? pose({ lean: 0.3, bob: -4, legA: [0.5, 0.5], legB: [-0.5, 0.3], armA: [-1.2, -1.6] })      // elbow cocked behind them
             : FLY;
      if (v.action) v.action.pose = e.kind === 'kick' && vkick ? { ...vkick } : punch ? { ...punch } : pose({ lean: 0.8, armA: [1.6, 0], armB: [1.4, 0] });
      trail(0.25); streaks(e.P.x - e.A.x, e.P.y - e.A.y);
      if (Math.random() < dt * 40) ghosts.push({ fig: figureOf(v), life: 0.18, max: 0.18, color: '#ffffff' });
      return;
    }
    // ---------- THE CLASH ITSELF (some of them hold for a beat: the flurry, the ki struggle) ----------
    if (!e.done) {
      e.done = true; e.fx = 0;
      const hx = e.kind === 'vanish' ? v.x : e.P.x, hy = e.kind === 'vanish' ? v.y - 50 : e.P.y;
      if (e.kind !== 'beam' && e.kind !== 'flurry') hitFx(hx, hy, e.kind === 'axe' || e.kind === 'vanish');
      if (e.kind === 'beam') { sfx.beam(1); shake = Math.max(shake, 14); }
      v.damage += C.clashFoe * powerOf(f); f.damage += C.clashSelf; v.hitFlash = 0.1;   // (he wins it - they take the hit)
    }
    if (e.hold && T < e.tc + e.hold) {
      const hu = (T - e.tc) / e.hold;
      if (e.kind === 'flurry') {                                   // FLURRY: locked together, trading blows too fast to see
        const fr = Math.floor((T - e.tc) / 0.045);
        setPos(f, { x: e.P.x - dirX * 30 + Math.sin(T * 90) * 4, y: e.P.y + Math.sin(T * 70) * 4 }); setPos(v, { x: e.P.x + dirX * 30 + Math.sin(T * 80) * 4, y: e.P.y });
        const LF = [pose({ lean: 0.5, armA: [1.6, 0], legA: [0.4, 0.4], legB: [-0.4, 0.3] }), pose({ lean: 0.4, armA: [1.2, -0.8], legA: [1.4, 0.2], legB: [-0.3, 0.4] }), pose({ lean: 0.6, armA: [1.8, 0.1], legA: [0.5, 0.5], legB: [-0.5, 0.2] })];
        a.pose = { ...LF[fr % 3] };
        const mv2 = [mvP.jab, mvP.jab2, mvP.fair, mvP.sideGround].filter(m => m && m.strike);
        if (v.action) v.action.pose = mv2.length ? { ...mv2[fr % mv2.length].strike } : pose({ lean: 0.5, armA: [1.6, 0] });
        if (fr !== e.fx) { e.fx = fr; const px = e.P.x + (Math.random() - 0.5) * 50, py = e.P.y + (Math.random() - 0.5) * 50; burst(px, py, ['#ffffff', C.color], 6, 0, Math.PI, 420, { grav: 0 }); particles.push({ x: px, y: py, vx: 0, vy: 0, life: 0.08, max: 0.08, r: 18, type: 'impact', rot: Math.random() * Math.PI }); if (fr % 2) sfx.hit(0.5); shake = Math.max(shake, 10); }
      } else if (e.kind === 'beam') {                                // KI STRUGGLE: two beams meeting - his pushes theirs back to them
        setPos(f, { x: e.P.x - dirX * 150, y: e.P.y }); setPos(v, { x: e.P.x + dirX * 150, y: e.P.y });
        a.pose = pose({ lean: 0.3, bob: -6, legA: [0.6, 0.5], legB: [-0.5, 0.4], armA: [1.57, 0] });
        if (v.action) v.action.pose = pose({ lean: 0.2, bob: -6, legA: [0.6, 0.5], legB: [-0.5, 0.4], armA: [1.57, 0], armB: [1.5, 0.05] });
        const mxp = lerp(e.P.x, v.x - dirX * 30, hu * hu);              // (the meeting point, driven back onto them)
        a.beamFx = { lx: f.x + dirX * 38, ly: f.y - 64, vx: v.x - dirX * 38, vy: v.y - 64, mx: mxp, my: e.P.y - 14, col: v.energy || '#9be7ff', k: hu };
        shake = Math.max(shake, 8 + 10 * hu);
        if (Math.random() < dt * 50) burst(mxp, e.P.y - 14, [C.color, '#ffffff', v.energy || '#9be7ff'], 3, 0, Math.PI, 500, { grav: 0 });
        if (hu > 0.92 && !e.boomed) { e.boomed = true; hitFx(v.x, v.y - 50, true); }
      }
      trail(0.2);
      return;
    }
    if (e.kind === 'flurry' && !e.upper) { e.upper = true; hitFx(v.x, v.y - 50, true); }   // (the flurry ends in an UPPERCUT)
    // ---------- ...and he WINS it: they're knocked flying - he swings round after them, into the next one ----------
    const st = e.tc + e.hold, end = nx ? nx.t0 : finale, u = clamp((T - st) / Math.max(0.01, end - st), 0, 1), q = 1 - (1 - u) * (1 - u);   // (swinging round after them - fast, but flying)
    const from = { x: (e.kind === 'beam' || e.kind === 'flurry') ? f.x : e.kind === 'vanish' ? v.x + dirX * 50 : e.P.x, y: e.kind === 'axe' ? e.P.y - 70 : e.P.y };
    if (!e.from) e.from = { lx: f.x, ly: f.y - 50, vx: v.x, vy: v.y - 50 };
    let Vto = nx ? nx.B : { x: e.P.x + dirX * 30, y: e.P.y };
    if (e.kind === 'axe') Vto = { x: e.P.x + dirX * 40, y: STAGE.y - 50 };       // (SPIKED straight down into the floor)
    if (e.kind === 'flurry' && nx) Vto = { x: nx.B.x, y: Math.min(nx.B.y, e.P.y - 160) };   // (the uppercut sends them UP first)
    const Lto = nx ? nx.A : { x: e.P.x - dirX * 26, y: e.kind === 'axe' ? STAGE.y - 160 : e.P.y };
    const bend = e.kind === 'axe' ? 0 : Math.sin(u * Math.PI) * 120;   // (curving round - a loop, not a straight line)
    setPos(f, { x: lerp(e.from.lx, Lto.x, q), y: lerp(e.from.ly, Lto.y, q) - bend });
    const qv = e.kind === 'axe' ? Math.min(1, u * 3) * Math.min(1, u * 3) : 1 - (1 - u) * (1 - u);
    setPos(v, { x: lerp(e.from.vx, Vto.x, qv), y: lerp(e.from.vy, Vto.y, qv) + bend * 0.3 });
    if (e.kind === 'axe' && qv >= 1 && !e.floor) {                // (hits the floor - BOOM)
      e.floor = true; cracks.push({ x: v.x, y: STAGE.y, life: 3, max: 3, seed: Math.random() * 1000, size: 2 }); dust(v.x, STAGE.y, 26, 2.8); ring(v.x, STAGE.y - 10); shake = Math.max(shake, 28); sfx.slam();
    }
    if (Math.abs(Lto.x - from.x) > 4) f.face = Math.sign(Lto.x - from.x) * (u < 0.5 ? -1 : 1);
    a.pose = u < 0.4 ? (e.kind === 'flurry' ? pose({ lean: -0.4, bob: -8, legA: [0.5, 0.4], legB: [-0.4, 0.4], armA: [2.9, -0.1] })   // (the uppercut's follow-through)
                       : e.kind === 'axe' ? pose({ lean: 0.9, bob: -6, legA: [0.3, 0.5], legB: [-0.3, 0.6], armA: [1.2, 0.2] })
                       : pose({ lean: -0.3, bob: -6, legA: [0.5, 0.4], legB: [-0.4, 0.4], armA: [2.0, -0.3] }))
                     : pose({ lean: 0.8, bob: -4, legA: [-0.3, 0.2], legB: [-0.5, 0.3], armA: [1.2, -0.6] });   // (turning, coming round)
    if (v.action) v.action.pose = tumble(u);
    trail(0.3); streaks(Lto.x - from.x, Lto.y - from.y);
    return;
  }
  // ---- THE FINISH: after the last clash he GRABS them, rockets up as high as he can go... ----
  if (T < C.slamAt - C.dive) {
    if (!a.climbFrom) { a.climbFrom = { x: f.x, y: f.y }; a.vFrom = { x: v.x, y: v.y }; hitstop = Math.max(hitstop, 0.06); sfx.hit(1); burst(v.x, v.y - 50, [C.color, '#ffffff'], 20, 0, Math.PI, 600, { grav: 0 }); }
    const u = clamp((T - finale) / C.climb, 0, 1), e2 = 1 - Math.pow(1 - u, 3);
    f.x = lerp(a.climbFrom.x, cx, e2); f.y = lerp(a.climbFrom.y, topY, e2);
    a.pose = pose({ lean: -0.2, bob: -6, legA: [0.2, 0.3], legB: [-0.3, 0.4], armA: [2.9, -0.2] });   // rocketing up, them held overhead
    const gk = clamp(u / 0.3, 0, 1), gs = gk * gk * (3 - 2 * gk);  // (swung up into his grip - not snapped there)
    v.x = lerp(a.vFrom.x, f.x + f.face * 10, gs); v.y = lerp(a.vFrom.y, f.y - 80, gs); v.vx = v.vy = 0;
    if (v.action) v.action.pose = pose({ lean: -0.4, bob: 0, legA: [0.5, 0.6], legB: [-0.3, 0.4], armA: [-0.8, 0.5], armB: [0.9, 0.4] });
    cam.x = cx; cam.y = (STAGE.y + topY) / 2 - 20; cam.z = 0.55; cam.speed = 8;
    trail(0.35); streaks(0, -1);
    if (u > 0.85 && !a.apex) { a.apex = true; sfx.whoosh(true); burst(f.x, f.y - 60, [C.color, '#ffffff'], 30, 0, Math.PI, 700, { grav: 0 }); ring(f.x, f.y - 60); }
    return;
  }
  if (T < C.slamAt) {                                           // ...and DOWN - as fast as he can - into the middle of the stage
    if (!a.diveFrom) a.diveFrom = { x: f.x, y: f.y };
    const u = (T - (C.slamAt - C.dive)) / C.dive;
    f.x = lerp(a.diveFrom.x, cx, u); f.y = lerp(a.diveFrom.y, STAGE.y - 10, u * u);
    a.pose = pose({ lean: 1.4, bob: 0, legA: [-0.4, 0.2], legB: [-0.6, 0.3], armA: [2.6, 0] });   // head first, fist down
    v.x = f.x; v.y = Math.min(f.y + 40, STAGE.y); v.vx = v.vy = 0;
    cam.x = cx; cam.y = (STAGE.y + topY) / 2; cam.z = 0.55; cam.speed = 14;
    ghosts.push({ fig: figureOf(f), life: 0.35, max: 0.35, color: C.color }); ghosts.push({ fig: figureOf(v), life: 0.3, max: 0.3, color: '#ffffff' });
    for (let k = 0; k < 3; k++) particles.push({ x: f.x + (Math.random() - 0.5) * 90, y: f.y - Math.random() * 160, vx: 0, vy: -1800, life: 0.15, max: 0.15, size: 3, color: Math.random() < 0.5 ? '#ffffff' : C.color, type: 'bit', grav: 0 });   // (speed lines streaming UP off them)
    shake = Math.max(shake, 14);
    return;
  }
  if (!a.slammed) {                                             // IMPACT
    a.slammed = true;
    v.action = null; v.x = cx; v.y = STAGE.y; v.ground = true; v.invuln = 0;
    f.x = cx - f.face * 10; f.y = STAGE.y;
    if (!v.minion && cleanParryPress(v, 0.18)) perfectBlockFx(v, v.x, v.y - 40);   // PERFECT BLOCKED: no damage, no launch
    else knock(v, C.slam, f.face || 1, powerOf(f), v.x, v.y - 30);
    f.damage += C.selfDmg; f.hitFlash = 0.15;                    // (it hurts him too)
    impactFrame = 0.26; impactAt = { x: cx, y: STAGE.y - 20, ang: Math.PI / 2, all: true, focus: true, invert: true };
    hitstop = Math.max(hitstop, 0.38); shake = 60; camPunch = 1; sfx.huge(); sfx.slam(); sfx.clash(true); sfx.ko();
    for (let k = 0; k < 5; k++) cracks.push({ x: cx + (k - 2) * 70, y: STAGE.y, life: 5, max: 5, seed: Math.random() * 1000, size: 2.8 - Math.abs(k - 2) * 0.5 });
    dust(cx - 80, STAGE.y, 40, 4); dust(cx + 80, STAGE.y, 40, 4); dust(cx, STAGE.y, 50, 4.5);
    ring(cx, STAGE.y - 10); ring(cx, STAGE.y - 50); ring(cx, STAGE.y - 100);
    for (let k = 0; k < 4; k++) auraWaves.push({ x: cx, y: STAGE.y - 30, t: -k * 0.06, dur: 0.6, max: 260 + k * 110, color: k % 2 ? '#ffffff' : C.color });
    burst(cx, STAGE.y - 20, [C.color, '#ffffff', '#ffb36b', '#806b5a'], 160, -Math.PI / 2, Math.PI, 1500, { grav: 600 });
    for (let k = 0; k < 8; k++) bolt(cx, STAGE.y - 30, -Math.PI / 2 + (Math.random() - 0.5) * 2.4, 120 + Math.random() * 120, 0.18, k % 2 ? '#ffffff' : C.color);
  }
  if (T < C.len) {                                              // he rises up out of the crater
    a.pose = pose({ lean: 0.2, bob: -12, legA: [0.8, 0.8], legB: [-0.7, 0.5], armA: [0.6, -0.8] });
    f.y = STAGE.y; return;
  }
  f.action = { type: 'land', t: 0, dur: 0.1 }; f.ground = true; f.y = STAGE.y; f.invuln = 0.6;
}
// (drawing, over the world) the dark, the red, the line, the letterbox
function drawSsgCut(f) {
  const a = f.action, C = SSG, T = a.songT;
  const P = toScreen(f.x, f.y - 50), Z = camZ(), now = performance.now() / 1000;
  sctx.save();
  if (T < C.scream) {
    const br = clamp((T - C.line) / (C.lineEnd - C.line), 0, 1), fadeIn = clamp(T / 0.8, 0, 1);
    // the colour drains out of the world (it all comes back at the scream)
    sctx.globalCompositeOperation = 'saturation'; sctx.fillStyle = `rgba(128,128,128,${0.9 * fadeIn})`; sctx.fillRect(-OX, -OY, SW, SH);
    sctx.globalCompositeOperation = 'source-over';
    // the dark closing in - pulsing like a slow, weak heartbeat (thump-thump... thump-thump), a little faster as he builds
    const rate = 0.8 + 0.9 * br, ph = (T * rate) % 1, beat = Math.max(Math.exp(-ph * 18), 0.6 * Math.exp(-Math.max(0, ph - 0.18) * 18) * (ph > 0.18 ? 1 : 0));
    const dk = (0.55 + 0.15 * beat) * fadeIn;
    sctx.fillStyle = `rgba(0,0,0,${0.35 * fadeIn})`; sctx.fillRect(-OX, -OY, SW, SH);
    const v = sctx.createRadialGradient(P.x, P.y, (70 - 25 * beat) * Z, P.x, P.y, Math.max(W, H) * (0.62 - 0.08 * beat));
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${Math.min(1, dk + 0.3)})`);
    sctx.fillStyle = v; sctx.fillRect(-OX, -OY, SW, SH);
    // ash, drifting down
    sctx.fillStyle = 'rgba(190,190,190,0.55)';
    for (let i = 0; i < 70; i++) {
      const x = ((hash(i * 5.3) * SW + Math.sin(now * 0.6 + i) * 30) % SW) - OX, y = ((hash(i * 2.9) * SH + now * (25 + 30 * hash(i * 7.7))) % SH) - OY;
      sctx.fillRect(x, y, 2 + (i % 3), 2 + (i % 2));
    }
  } else if (T < C.go) {
    const v = sctx.createRadialGradient(P.x, P.y, 60 * Z, P.x, P.y, Math.max(W, H) * 0.8);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.75)');
    sctx.fillStyle = v; sctx.fillRect(-OX, -OY, SW, SH);
  }
  if (T >= C.scream && T < C.go + 1) {                          // the red: his power flooding out
    const k = T < C.go ? 1 : 1 - (T - C.go);
    sctx.fillStyle = `rgba(200,20,20,${(0.14 + 0.06 * Math.sin(now * 12)) * k})`; sctx.fillRect(-OX, -OY, SW, SH);
    const g = sctx.createRadialGradient(P.x, P.y, 0, P.x, P.y, 220 * Z);
    g.addColorStop(0, `rgba(255,120,90,${0.45 * k})`); g.addColorStop(1, 'rgba(255,40,40,0)');
    sctx.globalCompositeOperation = 'lighter'; sctx.fillStyle = g; sctx.fillRect(-OX, -OY, SW, SH); sctx.globalCompositeOperation = 'source-over';
  }
  if (T >= C.scream && T < C.scream + 0.4) { sctx.fillStyle = `rgba(255,255,255,${1 - (T - C.scream) / 0.4})`; sctx.fillRect(-OX, -OY, SW, SH); }
  if (a.beamFx) {                                               // the KI STRUGGLE: his red beam, their beam, meeting in a ball of light
    const B = a.beamFx, L = toScreen(B.lx, B.ly), V2 = toScreen(B.vx, B.vy), M = toScreen(B.mx, B.my), th = (16 + Math.sin(now * 40) * 3) * Z;
    const beam = (p0, p1, col) => { sctx.strokeStyle = col; sctx.lineCap = 'round'; sctx.lineWidth = th * 2; sctx.globalAlpha = 0.5; sctx.beginPath(); sctx.moveTo(p0.x, p0.y); sctx.lineTo(p1.x, p1.y); sctx.stroke();
                                    sctx.globalAlpha = 1; sctx.lineWidth = th; sctx.beginPath(); sctx.moveTo(p0.x, p0.y); sctx.lineTo(p1.x, p1.y); sctx.stroke();
                                    sctx.strokeStyle = '#ffffff'; sctx.lineWidth = th * 0.4; sctx.beginPath(); sctx.moveTo(p0.x, p0.y); sctx.lineTo(p1.x, p1.y); sctx.stroke(); };
    beam(L, M, C.color); beam(V2, M, B.col);
    const gl = sctx.createRadialGradient(M.x, M.y, 0, M.x, M.y, th * 4);
    gl.addColorStop(0, 'rgba(255,255,255,1)'); gl.addColorStop(0.5, 'rgba(255,200,180,0.7)'); gl.addColorStop(1, 'rgba(255,60,60,0)');
    sctx.fillStyle = gl; sctx.beginPath(); sctx.arc(M.x, M.y, th * 4, 0, Math.PI * 2); sctx.fill();
  }
  const bar = liveCutDraw ? 0 : 64 * clamp(T / 0.5, 0, 1);
  sctx.fillStyle = '#000'; sctx.fillRect(-OX, -OY, SW, bar + OY); sctx.fillRect(-OX, H - bar, SW, bar + OY);
  sctx.restore();
}

// ---------------- SUPER SAIYAN: THE MOMENT (Lance's FIRST transform - the first time each match) ----------------
// To sounds/battle/lance-ssj-song.mp3 (the song from 1:58 to 2:11 - the mp3 itself is cut). The match stops for it:
//   0 - 1.7     he powers up: crouched, fists clenched, the screen going a deep blue, gold flickering round him - to the
//               song's "I DON'T CARE!" (0 - 1.7)
//   1.7         THE BURST, as the line ends: he's SUPER SAIYAN (just the blazing core on him - no golden beams)
//   1.7 - 2.4   a beat of him blazing - and it's straight back into the fight (it used to run on to 9.5s, then 5s: cut
//               down to just the line)
// Like his other cutscenes it runs in REAL seconds, so it stays on the music.
const SS1_CUT = { burst: 1.7, len: 2.4, fade: 0.35, vol: 1.0 };   // (cut right after "I DON'T CARE!" - the song fades out over its last 0.35s)
function startSs1Cut(f) {
  f.ultBuf = 0; f.vx = f.vy = 0; f.atkBuf = f.spcBuf = f.jumpBuf = f.grabBuf = 0; f.shielding = false;
  f.action = { type: 'ss1Cut', t: 0, songT: 0, cam: { x: f.x, y: f.y - 60, z: 1.25, speed: 4 } };
  f.ss1Seen = true;
  playSs1Song(f);
}
function playSs1Song(f) {
  stopSs1Song(f);
  if (!soundOn) return null;
  let el; try { el = new Audio('sounds/battle/lance-ssj-song.mp3'); } catch (e) { return null; }
  el.preload = 'auto';
  el.volume = clamp(SS1_CUT.vol * settings.master * settings.music * 1.6, 0, 1);
  el.play().catch(() => {});
  const h = { el, at: performance.now() }; f.ss1Song = h;
  return h;
}
function stopSs1Song(f) { if (f && f.ss1Song) { try { f.ss1Song.el.pause(); } catch (e) {} f.ss1Song = null; } }
function stepSs1Cut(f, a, dt) {
  f.vx = 0; f.vy = 0;
  a.songT += dt / uiRealRate();
  const C = SS1_CUT, T = a.songT, cy = f.y - 50;
  const k = clamp(T / C.burst, 0, 1), sh = Math.sin(T * 70) * 0.04 * k;
  if (!a.burst) {                                            // POWERING UP: crouched, fists clenched at his sides, shaking
    a.pose = pose({ lean: 0.12 + sh, bob: -10 - 6 * k, armA: [0.55, -0.9], armB: [-0.5, -0.9], legA: [0.8, 0.7], legB: [-0.8, 0.7] });
    a.cam.z = 1.25 + 0.3 * k;
    shake = Math.max(shake, 2 + 8 * k);
    if (realRandom() < dt * (6 + 30 * k)) bolt(f.x + (realRandom() - 0.5) * 50, f.y - realRandom() * 100, realRandom() * Math.PI * 2, 20 + 30 * k, 0.05, realRandom() < 0.5 ? '#ffe066' : '#ffffff');
    if (realRandom() < dt * 30 * k) particles.push({ x: f.x + (realRandom() - 0.5) * 160, y: STAGE.y - 2, vx: 0, vy: -200 - realRandom() * 300, life: 0.7, max: 0.7, size: 2 + realRandom() * 4, color: realRandom() < 0.5 ? '#806b5a' : '#ffe066', type: 'bit', grav: 0 });
  }
  if (!a.burst && T >= C.burst) {                            // THE BURST: he's SUPER SAIYAN
    a.burst = true;
    setLanceForm(f, 1); f.transformed = true;
    ultBanner = { t: 1.6, title: 'TRANSFORM', name: 'SUPER SAIYAN', color: '#ffe066', who: f };
    shake = Math.max(shake, 26); camPunch = 1; sfx.huge(); sfx.parry(); sfx.beam(0.8);
    ring(f.x, cy); ring(f.x, cy - 40);
    burst(f.x, cy, ['#ffe066', '#ffffff', '#fff3a8'], 30, 0, Math.PI, 600, { grav: 0 });   // (a small spark burst - no streaks across the screen)
  }
  if (a.burst) {                                             // the aura blazing: arms flung back, chest out, roaring
    a.pose = pose({ lean: -0.2 + sh, bob: -8, armA: [1.1, -0.3], armB: [-1.1, 0.3], legA: [0.65, 0.4], legB: [-0.65, 0.4] });
    a.cam.z = 1.4;
    shake = Math.max(shake, 8);
  }
  if (T >= C.len) { stopSs1Song(f); f.action = { type: 'land', t: 0, dur: 0.1 }; }
}
// (drawing, over the world) the deep blue, then the golden core blazing on him
function drawSs1Cut(f) {
  const a = f.action, C = SS1_CUT, T = a.songT;
  const P = toScreen(f.x, f.y - 50), Z = camZ(), R = Math.hypot(SW, SH);
  const fade = clamp((C.len - T) / C.fade, 0, 1), k = clamp(T / C.burst, 0, 1);
  sctx.save();
  // the deep blue sea of ki behind it all, sparkling
  sctx.globalAlpha = fade;
  const bg = sctx.createRadialGradient(P.x, P.y, 40, P.x, P.y, R * 0.7);
  bg.addColorStop(0, `rgba(40,140,255,${0.15 + 0.2 * k})`); bg.addColorStop(1, `rgba(4,20,70,${0.45 + 0.3 * k})`);
  sctx.fillStyle = bg; sctx.fillRect(-OX, -OY, SW, SH);
  const now = performance.now() / 1000;
  for (let i = 0; i < 60; i++) {
    const sx = (hash(i * 4.7) * SW - OX + now * (20 + i % 5 * 8)) % (SW) - OX, sy = hash(i * 9.1) * SH - OY;
    sctx.fillStyle = `rgba(150,220,255,${0.25 + 0.35 * Math.sin(now * 4 + i)})`; sctx.fillRect(sx, sy, 3, 3);
  }
  if (T >= C.burst) {
    sctx.globalCompositeOperation = 'lighter';   // (no golden beams shooting out of him - just the blazing core)
    // the blazing core, right on him
    const core = sctx.createRadialGradient(P.x, P.y, 0, P.x, P.y, 120 * Z);
    core.addColorStop(0, 'rgba(255,255,230,0.9)'); core.addColorStop(0.4, 'rgba(255,214,90,0.45)'); core.addColorStop(1, 'rgba(255,190,40,0)');
    sctx.fillStyle = core; sctx.fillRect(P.x - 130 * Z, P.y - 130 * Z, 260 * Z, 260 * Z);
    sctx.globalCompositeOperation = 'source-over';
  } else {
    // gold flickering round him, building
    const gl = sctx.createRadialGradient(P.x, P.y, 0, P.x, P.y, (60 + 80 * k) * Z);
    gl.addColorStop(0, `rgba(255,224,102,${0.2 + 0.4 * k * (0.7 + 0.3 * Math.sin(now * 40))})`); gl.addColorStop(1, 'rgba(255,224,102,0)');
    sctx.globalCompositeOperation = 'lighter'; sctx.fillStyle = gl; sctx.fillRect(-OX, -OY, SW, SH); sctx.globalCompositeOperation = 'source-over';
  }
  sctx.globalAlpha = 1;
  const bar = liveCutDraw ? 0 : 60 * clamp(T / 0.4, 0, 1) * fade;
  sctx.fillStyle = '#000'; sctx.fillRect(-OX, -OY, SW, bar + OY); sctx.fillRect(-OX, H - bar, SW, bar + OY);   // letterbox
  sctx.restore();
}

// ---------------- SUPER SAIYAN 2: THE CUTSCENE (Lance's second transform) ----------------
// Timed to "Gohan Has Awoken" (0:54 - 1:04.3 of the song, sounds/battle/lance-ssj2-awoken.mp3). The whole match stops to watch:
//   0 - 2.5     a hard cut to BLACK: just Lance, in black and white, glaring
//   2.5 - 3.2   the RED LINE streaks across the screen behind him
//   3.2 - 6     the cut tears wider and wider until a LAVA-like sea of ki fills the whole screen (on the music's big hit, 6.0)
//   6 - 8.6     he powers up in front of it - the aura swelling, lightning starting to crack round him (Gohan's lines end ~8s)
//   8.6         the BURST, just after Gohan's last word: white flash - he's SUPER SAIYAN 2
//   8.6 - 10.3  him in Super Saiyan 2, lightning crackling - the music fades and it's back into the fight
//   (it used to run on to 17s - the burst on the song's later swell - with no more dialogue: cut for pace)
// Like Ultra Instinct, it runs in REAL seconds (not game time), so it stays on the music.
const SSJ2_CUT = { len: 10.3, line: 2.5, lineDone: 3.2, fill: 6.0, burst: 8.6, vol: 1.0,
                   src: 'sounds/battle/lance-ssj2-awoken.mp3', from: 54 };   // (the song: 0:54 -> 1:04.3 - streamed, not decoded whole)
let ssj2SongBuf = null;
function startSsj2Cut(f) {
  f.ultBuf = 0; f.vx = f.vy = 0;
  f.action = { type: 'ssj2Cut', t: 0, songT: 0 };
  f.ss2Seen = true;
  f.dodgeCount = 0; f.dodgeRecover = 0;                          // (his Z VANISHES all back as it starts...)
  playSsj2Song(f);
}
function playSsj2Song(f) {
  stopSsj2Song(f, 0);
  if (!soundOn) return null;
  let el; try { el = new Audio(SSJ2_CUT.src); } catch (e) { return null; }
  el.preload = 'auto'; el.volume = clamp(SSJ2_CUT.vol * settings.master * settings.music * 1.6, 0, 1);
  try { el.currentTime = SSJ2_CUT.from; } catch (e) {}
  el.addEventListener('loadedmetadata', () => { if (el.currentTime < SSJ2_CUT.from - 0.5) el.currentTime = SSJ2_CUT.from; }, { once: true });
  el.play().catch(() => {});
  const h = { el, at: performance.now() }; f.ssj2Song = h;
  return h;
}
// the song's volume, fading out over the scene's last 0.8s (and stopped dead at the end of its section)
function ssj2SongTick(f, T) {
  const h = f.ssj2Song; if (!h || !h.el) return;
  const k = clamp((SSJ2_CUT.len - T) / 0.8, 0, 1);
  if (!h.cut) h.el.volume = clamp(SSJ2_CUT.vol * settings.master * settings.music * 1.6 * k * (soundOn ? 1 : 0), 0, 1);
  if (T >= SSJ2_CUT.len) stopSsj2Song(f, 0);
}
function stopSsj2Song(f, fade = 0.4) {
  const h = f && f.ssj2Song; if (!h) return; f.ssj2Song = null;
  if (h.el) { const el = h.el, v0 = el.volume, t0 = performance.now(), ms = fade * 1000;
    if (!ms) { try { el.pause(); } catch (e) {} return; }
    const step = () => { const k = 1 - (performance.now() - t0) / ms; if (k <= 0) { try { el.pause(); } catch (e) {} return; } el.volume = Math.max(0, v0 * k); requestAnimationFrame(step); }; step(); return; }
  stopBuffer(h, fade);
}
function stepSsj2Cut(f, a, dt) {
  f.vx = 0; f.vy = 0;
  a.songT += dt / uiRealRate();
  { const h = f.ssj2Song; if (h && h.el && !h.el.paused && !netActive()) { const ct = h.el.currentTime - SSJ2_CUT.from; if (ct > 0.05 && Math.abs(ct - a.songT) < 0.6) a.songT = ct; } }   // (offline: locked to the song)
  ssj2SongTick(f, a.songT);
  { const C = SSJ2_CUT, T = a.songT, powering = T >= C.fill, pk = powering ? clamp((T - C.fill) / (C.burst - C.fill), 0, 1) : 0, sh = powering ? Math.sin(T * 70) * 0.04 * (0.4 + pk) : 0;
    a.pose = powering && T < C.burst ? pose({ lean: -0.32 + sh, bob: -14, legA: [0.8, 0.55], legB: [-0.8, 0.45], armA: [0.45 + sh, -1.5] })   // the scream
           : T >= C.burst ? pose({ lean: 0.05, bob: -6, legA: [0.5, 0.35], legB: [-0.45, 0.3], armA: [0.3, -0.5] })                        // calm, SS2
           : pose({ lean: 0.12, bob: -5, legA: [0.45, 0.3], legB: [-0.4, 0.35], armA: [0.25, -0.6] });                                     // head down, glaring
    if (powering) {                                                  // his aura swelling, lightning, rocks lifting off the floor round him
      shake = Math.max(shake, 2 + 6 * pk);
      if (Math.random() < dt * (10 + 30 * pk)) burst(f.x + (Math.random() - 0.5) * 50, f.y - 20 - Math.random() * 90, ['#ffe066', '#ffffff'], 2, -Math.PI / 2, 0.8, 260 + 200 * pk, { grav: -200 });
      if (pk > 0.5 && Math.random() < dt * 14) bolt(f.x + (Math.random() - 0.5) * 50, f.y - Math.random() * 100, Math.random() * Math.PI * 2, 30 + 30 * pk, 0.06, SSJ2_ARCS[(Math.random() * 3) | 0]);
      if (Math.random() < dt * 12 * pk) particles.push({ x: f.x + (Math.random() - 0.5) * 300, y: STAGE.y - 2, vx: 0, vy: -200 - Math.random() * 300, life: 0.7, max: 0.7, size: 2 + Math.random() * 4, color: Math.random() < 0.5 ? '#3a2a22' : '#ffd23f', type: 'bit', grav: 0 });
      if ((a.waveT = (a.waveT || 0) - dt) <= 0) { a.waveT = 0.5 - 0.3 * pk; auraWaves.push({ x: f.x, y: f.y - 55, t: 0, dur: 0.5, max: 80 + 80 * pk, color: '#ffd23f' }); }
    } }
  if (!a.burst && a.songT >= SSJ2_CUT.burst) {           // THE BURST: he's Super Saiyan 2
    a.burst = true;
    setLanceForm(f, 2); f.transformed = true;
    ultBanner = { t: 1.6, title: 'TRANSFORM', name: 'SUPER SAIYAN 2', color: '#ffe066', who: f };
    shake = Math.max(shake, 22); camPunch = 1; sfx.huge(); sfx.clash(true);
    burst(f.x, f.y - 55, ['#ffe066', '#ffffff', '#bfeaff'], 70, 0, Math.PI, 1000, { grav: 0 }); ring(f.x, f.y - 55); ring(f.x, f.y - 90);
  }
  if (a.songT >= SSJ2_CUT.len) {
    f.dodgeCount = 0; f.dodgeRecover = 0;                        // (...and all back again once he's done)
    // ...and straight into IT'S MY TURN on whoever's nearest (like Ultra Instinct's awakening: the transform comes with a beating)
    const v = nearestFoe(f);
    if (v && v.respawnTimer <= 0 && !v.dead && !isIntangible(v) && !(v.halo > 0)) {
      f.face = Math.sign(v.x - f.x) || f.face; f.ultPower = 1; f.ultNerfT = ULT_NERF.time;
      ultBanner = { t: 1.1, name: CHARACTERS.LANCE.altUlt.name, color: '#ffe066', who: f };
      f.action = { type: 'ultStart', t: 0, dur: 0.6, def: CHARACTERS.LANCE.altUlt };   // (the dash punch - it has to land)
    } else f.action = { type: 'land', t: 0, dur: 0.1 };
  }
}
// (live: the BACKGROUND behind the stage - the sky darkening, the red line tearing across it, lava pouring out - the fight
//  carries on in front of it. Drawn in screen space, before the world.)
function drawSsj2Backdrop(f, c) {
  const a = f.action, T = a.songT, C = SSJ2_CUT, now = performance.now() / 1000;
  const fade = clamp(T / 0.8, 0, 1) * clamp((C.len - T) / 0.9, 0, 1);
  c.save();
  c.globalAlpha = 0.28 * fade; c.fillStyle = '#0a0302'; c.fillRect(-OX - 60, -OY - 60, SW + 120, SH + 120);   // (the sky going dark)
  const x0 = -80, y0 = H * 0.18, x1 = W + 80, y1 = H * 0.5, ang = Math.atan2(y1 - y0, x1 - x0), len = Math.hypot(x1 - x0, y1 - y0);
  if (T >= C.line) {
    const pLine = easeOut(clamp((T - C.line) / (C.lineDone - C.line), 0, 1));
    const kFill = T < C.lineDone ? 0 : clamp((T - C.lineDone) / (C.fill - C.lineDone), 0, 1);
    const thick = 10 + kFill * kFill * H * 0.55;
    c.translate(x0, y0); c.rotate(ang);
    if (kFill > 0) {
      c.save(); c.beginPath(); c.rect(0, -thick / 2, len, thick); c.clip();
      const g = c.createLinearGradient(0, -thick / 2, 0, thick / 2);
      g.addColorStop(0, '#8a0f06'); g.addColorStop(0.3, '#c81e0e'); g.addColorStop(0.5, '#e02a14'); g.addColorStop(0.7, '#c81e0e'); g.addColorStop(1, '#8a0f06');   // (one consistent RED)
      c.globalAlpha = fade; c.fillStyle = g; c.fillRect(0, -thick / 2, len, thick);
      for (let i = 0; i < 40; i++) {                                 // bubbling, flowing blobs of lava
        const bx = ((i * 137.5 + now * (60 + (i % 7) * 25)) % (len + 200)) - 100, by = Math.sin(i * 12.9 + now * (0.6 + (i % 5) * 0.2)) * thick * 0.42;
        const br = 14 + (i % 6) * 10 + Math.sin(now * 2 + i) * 4;
        c.globalAlpha = fade * (0.25 + 0.2 * Math.sin(now * 3 + i)); c.fillStyle = i % 3 === 0 ? '#f0402a' : i % 3 === 1 ? '#d42412' : '#a01408';   // (red on red)
        c.beginPath(); c.ellipse(bx, by, br * 1.8, br, 0, 0, Math.PI * 2); c.fill();
      }
      c.restore();
    }
    const lw = len * pLine;                                          // the line itself, glowing, riding the lip of the tear
    for (const [w, col, al] of [[30, '#ff2a10', 0.35], [12, '#ff5a1a', 0.9], [4, '#ffe0a0', 1]]) {
      c.globalAlpha = fade * al; c.fillStyle = col;
      for (const edge of kFill > 0 ? [-1, 1] : [0]) c.fillRect(0, edge * thick / 2 - w / 2, lw, w);
    }
  }
  c.restore();
}
// (drawing - full screen, over everything)
function drawSsj2Cut(f) {
  const a = f.action, T = a.songT, C = SSJ2_CUT, now = performance.now() / 1000;
  const sc = sctx;
  sc.save();
  const fadeOut = clamp((C.len - T) / 0.7, 0, 1);            // the last moments fade back into the fight
  sc.globalAlpha = fadeOut;
  sc.fillStyle = '#000'; sc.fillRect(-OX, -OY, SW, SH);
  // ---- the red line, then the lava pouring out of it ----
  const x0 = -80, y0 = H * 0.30, x1 = W + 80, y1 = H * 0.64, ang = Math.atan2(y1 - y0, x1 - x0), len = Math.hypot(x1 - x0, y1 - y0);
  if (T >= C.line) {
    const pLine = easeOut(clamp((T - C.line) / (C.lineDone - C.line), 0, 1));
    const kFill = T < C.lineDone ? 0 : clamp((T - C.lineDone) / (C.fill - C.lineDone), 0, 1);
    const thick = 12 + kFill * kFill * Math.hypot(W, H) * 1.3;
    sc.save(); sc.translate(x0, y0); sc.rotate(ang);
    if (kFill > 0) {                                         // the cut tearing open: molten ki inside it
      sc.save(); sc.beginPath(); sc.rect(0, -thick / 2, len, thick); sc.clip();
      const g = sc.createLinearGradient(0, -thick / 2, 0, thick / 2);
      g.addColorStop(0, '#8a0f06'); g.addColorStop(0.3, '#c81e0e'); g.addColorStop(0.5, '#e02a14'); g.addColorStop(0.7, '#c81e0e'); g.addColorStop(1, '#8a0f06');   // (one consistent RED)
      sc.fillStyle = g; sc.fillRect(0, -thick / 2, len, thick);
      for (let i = 0; i < 46; i++) {                       // bubbling, flowing blobs of lava
        const bx = ((i * 137.5 + now * (60 + (i % 7) * 25)) % (len + 200)) - 100;
        const by = Math.sin(i * 12.9 + now * (0.6 + (i % 5) * 0.2)) * thick * 0.42;
        const br = 20 + (i % 6) * 14 + Math.sin(now * 2 + i) * 6;
        sc.globalAlpha = fadeOut * (0.25 + 0.2 * Math.sin(now * 3 + i));
        sc.fillStyle = i % 3 === 0 ? '#f0402a' : i % 3 === 1 ? '#d42412' : '#a01408';   // (red on red)
        sc.beginPath(); sc.ellipse(bx, by, br * 1.8, br, 0, 0, Math.PI * 2); sc.fill();
      }
      sc.globalAlpha = fadeOut;
      sc.restore();
    }
    // the line itself (glowing red-orange), riding the lip of the cut
    const lw = len * pLine;
    for (const [w, col, al] of [[38, '#ff2a10', 0.35], [16, '#ff5a1a', 0.9], [5, '#ffe0a0', 1]]) {
      sc.globalAlpha = fadeOut * al * (kFill > 0.95 ? 1 - (kFill - 0.95) * 20 : 1);
      sc.fillStyle = col;
      for (const edge of kFill > 0 ? [-1, 1] : [0]) sc.fillRect(0, edge * thick / 2 - w / 2, lw, w);
    }
    sc.globalAlpha = fadeOut;
    sc.restore();
  }
  // ---- Lance, big, in the middle ----
  const powering = T >= C.fill, burstK = T >= C.burst ? clamp((T - C.burst) / 0.5, 0, 1) : 0;
  const pk = powering ? clamp((T - C.fill) / (C.burst - C.fill), 0, 1) : 0;
  const cx = W * 0.5 + (powering ? (realRandom() - 0.5) * (2 + 8 * pk) : 0), cy = H * 1.22;   // (a close-up: chest up)
  const S = 6.2 + 0.4 * pk;
  if (powering) {                                            // his aura swelling out round him
    const auraCol = T >= C.burst ? '#ffe066' : '#ffd23f';
    sc.save(); sc.globalAlpha = fadeOut * (0.35 + 0.35 * pk);
    sc.fillStyle = auraCol; spikyAuraPathOn(sc, cx, cy - 60 * S, 34 * S * (1 + 0.5 * pk), 58 * S * (1 + 0.3 * pk), 30 * S, now * 6); sc.fill();
    sc.globalAlpha = fadeOut * (0.25 + 0.3 * pk); sc.fillStyle = '#fff6c2';
    spikyAuraPathOn(sc, cx, cy - 56 * S, 24 * S * (1 + 0.4 * pk), 44 * S * (1 + 0.3 * pk), 18 * S, now * 9 + 1); sc.fill();
    sc.restore();
    // lightning: a little at first, crackling all over him once he's Super Saiyan 2
    const nb = T >= C.burst ? 5 : (pk > 0.5 ? 2 : 0);
    sc.save(); sc.globalAlpha = fadeOut; sc.lineWidth = 3; sc.strokeStyle = '#ffffff'; sc.shadowColor = '#bfeaff'; sc.shadowBlur = 10;
    for (let b = 0; b < nb; b++) if (realRandom() < 0.6) {
      let bx = cx + (realRandom() - 0.5) * 130 * S * 0.3, by = cy - realRandom() * 110 * S;
      sc.beginPath(); sc.moveTo(bx, by);
      for (let q = 0; q < 6; q++) { bx += (realRandom() - 0.5) * 50; by += (realRandom() - 0.5) * 50; sc.lineTo(bx, by); }
      sc.stroke();
    }
    sc.restore();
    // rocks and ki rising off the ground
    sc.save(); sc.globalAlpha = fadeOut;
    for (let i = 0; i < 14; i++) {
      const rx = cx + Math.sin(i * 7.3) * 420, ry = H - ((now * (90 + i * 13) + i * 97) % (H * 0.9));
      sc.fillStyle = i % 2 ? '#3a2a22' : '#ffd23f'; sc.fillRect(rx, ry, 6 + (i % 3) * 4, 6 + (i % 3) * 4);
    }
    sc.restore();
  }
  // the figure (drawn with the world's figure code, onto the screen)
  const ctx0 = ctx; ctx = sc;
  sc.save();
  if (T < C.line) sc.filter = 'grayscale(1) contrast(1.35) brightness(1.15)';    // the black-and-white first shot
  sc.translate(cx, cy); sc.scale(S, S);
  const shakeP = powering ? Math.sin(now * 70) * 0.04 * (0.4 + pk) : 0;
  const pz = powering && T < C.burst
    ? pose({ lean: -0.32 + shakeP, bob: -14, legA: [0.8, 0.55], legB: [-0.8, 0.45], armA: [0.45 + shakeP, -1.5] })   // the scream
    : T >= C.burst ? pose({ lean: 0.05, bob: -6, legA: [0.5, 0.35], legB: [-0.45, 0.3], armA: [0.3, -0.5] })        // calm, SS2
    : pose({ lean: 0.12, bob: -5, legA: [0.45, 0.3], legB: [-0.4, 0.35], armA: [0.25, -0.6] });                     // head down, glaring
  drawFigure({ x: 0, y: 0, vx: 0, vy: 0, face: 1, pose: pz, squash: 0, color: bodyColorOf(f), ink: inkOf(f), look: f.look,
               transformed: true, lanceForm: T >= C.burst ? 2 : 1, ui: false }, { alpha: fadeOut });
  sc.restore();
  ctx = ctx0;
  // the burst: a white flash
  if (T >= C.burst && burstK < 1) { sc.globalAlpha = fadeOut * (1 - burstK); sc.fillStyle = '#ffffff'; sc.fillRect(-OX, -OY, SW, SH); }
  // letterbox
  if (!liveCutDraw) { sc.globalAlpha = fadeOut; sc.fillStyle = '#000'; sc.fillRect(-OX, -OY, SW, 54 + OY); sc.fillRect(-OX, H - 54, SW, 54 + OY); }
  sc.restore();
}
// (spikyAuraPath, but onto any canvas)
function spikyAuraPathOn(c, cx, cy, w, h, n, ph) {
  c.beginPath();
  for (let j = 0; j <= 36; j++) {
    const an = j / 36 * Math.PI * 2, spike = (j % 2 ? 1 : 0.72) * (1 + 0.08 * Math.sin(ph + j * 1.7));
    const up = Math.sin(an) < 0 ? 1.25 : 0.9;
    const px = cx + Math.cos(an) * w * spike, py = cy + Math.sin(an) * h * spike * up;
    j ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.closePath();
}

function lanceTransform(f) {
  f.ultBuf = 0;
  if (f.ssg || f.lanceForm === SSG_FORM) {                    // SUPER SAIYAN GOD is his last form: transforming KEEPS it (a full meter to spend on ults) -
    setLanceForm(f, SSG_FORM); f.ssg = true; f.transformed = true;   // it never drops him back to base / into Ultra Instinct
    ultBanner = { t: 1.2, title: 'TRANSFORM', name: 'SUPER SAIYAN GOD', color: SSG.color, who: f };
    hitstop = Math.max(hitstop, 0.25); impactFrame = 0.08; impactAt = { x: f.x, y: f.y - 50, ang: 0, all: true, focus: true };
    shake = Math.max(shake, 16); ring(f.x, f.y - 45); ring(f.x, f.y - 80);
    burst(f.x, f.y - 45, [SSG.color, '#ffffff', '#ffb36b'], 60, 0, Math.PI, 900, { grav: 0 });
    sfx.parry(); sfx.beam(0.8);
    return;
  }
  const next = Math.min(CHARACTERS[f.char].lanceCap || 3, (f.lanceForm || 0) + 1);   // (LANCE JR: no Ultra Instinct - he powers up again at Super Saiyan 2)
  if (next >= 3) { startUiDash(f); return; }                 // the third: ULTRA INSTINCT - a dash he has to land (see startUiDash)
  if (next === 1 && !f.ss1Seen) { startSs1Cut(f); return; }      // the first: SUPER SAIYAN - its moment plays the FIRST time each match only
  if (next === 2 && !f.ss2Seen) { startSsj2Cut(f); return; }   // the second: SUPER SAIYAN 2 - its cutscene plays the FIRST time each match only (after that: an instant power-up, keeps the match moving)
  setLanceForm(f, next);
  f.transformed = true;                                      // (a full meter to spend on his ultimates)
  ultBanner = { t: 1.2, title: 'TRANSFORM', name: LANCE_FORMS[next].name, color: '#ffe066', who: f };
  hitstop = Math.max(hitstop, 0.25);
  impactFrame = 0.08; impactAt = { x: f.x, y: f.y - 50, ang: 0, all: true, focus: true };
  shake = Math.max(shake, next === 2 ? 18 : 12);
  ring(f.x, f.y - 45); if (next === 2) ring(f.x, f.y - 80);
  burst(f.x, f.y - 45, ['#ffe066', '#ffffff'], next === 2 ? 70 : 46, 0, Math.PI, next === 2 ? 1000 : 800, { grav: 0 });
  for (let k = 0; k < (next === 2 ? 10 : 4); k++) bolt(f.x, f.y - 50, Math.random() * Math.PI * 2, next === 2 ? 110 : 70, 0.14, next === 2 ? SSJ2_ARCS[k % 3] : '#ffe066');
  sfx.parry(); sfx.beam(next === 2 ? 0.9 : 0.6); if (next === 2) sfx.clash(true);
}
// Super Saiyan 2's lightning: arcs jumping round his aura (drawing only)
function drawSsj2Arcs(p) {
  if (realRandom() < 0.45) bolt(p.x + (realRandom() - 0.5) * 50, p.y - 10 - realRandom() * 95, realRandom() * Math.PI * 2, 16 + realRandom() * 26, 0.05, SSJ2_ARCS[(realRandom() * 3) | 0]);
  if (realRandom() < 0.06) bolt(p.x, p.y - 55, realRandom() * Math.PI * 2, 60 + realRandom() * 30, 0.06, '#ffffff');
}
function endTransform(f, ko = false) {
  if (ko) { f.tfUsedStock = false; f.bossSwapUsed = false; }      // (a new stock: HUNTER can transform again; the arcade boss gets his off-stage swap back)
  // LANCE'S FORMS: Super Saiyan / Super Saiyan 2 STAY on (buffs and all) when the meter runs out - only Ultra Instinct
  // ending (or a KO) drops him all the way back to base, to climb the ladder again
  if (ko && f.ssg) { f.ssg = false; setLanceForm(f, 0); stopSsgSong(f); }   // (KO'd in SUPER SAIYAN GOD: all the way back to BASE)
  if (f.lanceForm === 3) setLanceForm(f, f.ssg ? SSG_FORM : 0);   // (KOs never cost him Super Saiyan / Super Saiyan 2 - only Ultra Instinct ending does; Super Saiyan God is lost on a KO - see above)
  if (!f.transformed) return;
  f.transformed = false;
  // (the cage comes down with the transformation - unless he's mid PIRATE SHIP SLAM: then the ship smashes it)
  if (cage && cage.owner === f && !(f.action && f.action.type === 'shipUlt')) breakCage();
  if (f.baseStats) f.stats = f.baseStats;
  f.baseStats = null;
  f.ui = false;
  stopUiSong(f);                                   // (Ultra Instinct's theme fades out with the form)
}

// ---------------- ULTRA INSTINCT (Lance: DOWN + I on a full meter, instead of Super Saiyan) ----------------
// (NOW: when the dash LANDS, the awakening is the 2.5D kick scene in 82-ultra-instinct-3d.js, from "HERE IT COMES" on. What's below is the
// scene before that one: only its yell is still used, for a dash that misses.)
// A choreographed cutscene that runs the WHOLE theme ("Goku, are you finished?" - 44.3s), every beat timed to the clip
// (times below are seconds into the clip - see UI.beats):
//   0 - 11.9   BEATEN DOWN: he's in a bad way - arm hanging limp, heaving with every breath, blood dripping from his head
//   11.9 - 14  "REF, I DIDN'T HEAR NO BELL."
//   14         THE SCREAM: he TRANSFORMS - white hair, the silver aura erupts
//   16.5       they come at him with a BARRAGE - he weaves every single one (the Ultra Instinct note on each) as he walks in
//   22.5       ...walks straight PAST them - and a storm of white hits lands on them all at once
//   24.6       a teleport FLURRY
//   29         hit to the top left -> teleport, KICKED further -> teleport, caught and kicked DOWN into the stage - they bounce
//   31.1       another flurry on them as they come off the floor
//   35.6       blasted away - they come flying back in swinging... he WEAVES under it and hits them on the way past
//   38         KAMEHAMEHA - charged... fired... and the last of it sends them flying right as the song ends.
// THEN he's in Ultra Instinct like any transformation (the meter starts draining) - no stat bonus, but +1 Z vanish dot
// and AUTO DODGE: when something would hit him his body moves on its own, spending a Z vanish dot (+ the note).
// The meter doesn't drain during any of it, and nobody else can touch either of them.
const UI = { color: '#d8e2ff', glow: '#9fb6ff', hair: '#f4f6ff',
  vol: 2.6,                                                // the clip is played LOUD (through a limiter)
  from: 11.45, to: 41.39,                                  // the part of it that's used: "HERE IT COMES"... to the last hit before they start talking again
  beats: { bell: 11.9, scream: 14.0, barrage: 16.5, walk: 18.3, past: 19.3, chain: 20.3,
           away: 35.6, comeback: 36.3, weave: 37.6, kameCharge: 38.2, kameFire: 41.2, end: 44.3 },
  barrageHits: 3,                                          // (3 weaves - then he gets to work)
  dmg: { white: 0.45, flurry: 0.065, kick: 1.3, bounce: 1.8, weave: 2.5, beam: 0.18 },   // (about 55-60% all told - it can't be dodged)
  final: { dmg: 9, base: 620, growth: 6, angle: 35 },
  dodgeInvuln: 0.32, dodgeDist: 95 };
const UI_STATS = { power: 1, speed: 1 };
CHARACTERS.LANCE.uiTransform = true;
let uiNoteBuf = null, uiAwakenBuf = null;
const uiNote = (vol = 0.9) => { if (!playBuffer(uiNoteBuf, vol) && sfx.vanish) sfx.vanish(0.5); };
// THE THEME: played loud, through a limiter so the scream doesn't crackle. Stops if he's KO'd / the match ends.
function startUiSong(f, from = 0) {
  stopUiSong(f, 0.1);
  if (!soundOn || !actx || !uiAwakenBuf) return;
  const t = actx.currentTime, src = actx.createBufferSource(), g = actx.createGain(), lim = actx.createDynamicsCompressor();
  lim.threshold.value = -8; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = 0.003; lim.release.value = 0.2;
  src.buffer = uiAwakenBuf; g.gain.value = UI.vol; g.gain.setValueAtTime(UI.vol, t);
  src.connect(g).connect(lim).connect(audioOut()); const len = Math.max(0.1, UI.to - from); src.start(t, from, len + 0.35);
  g.gain.setValueAtTime(UI.vol, t + len); g.gain.linearRampToValueAtTime(0, t + len + 0.3);   // (gone before the talking starts)
  const h = { s: src, g };
  f.uiSong = h; src.onended = () => { if (f.uiSong === h) f.uiSong = null; };
  return h;
}
// game time runs faster than real time (GAME_SPEED / turbo / slow-mo) - the cutscene follows REAL seconds, like the song
const uiRealRate = () => GAME_SPEED * timeScale * ((netActive() ? netTurbo : turbo) ? TURBO_SPEED : 1) * (slowmo > 0 ? SLOWMO_HIT_SCALE : 1);
// ULTRA INSTINCT is a DASH now: a beat to gather himself, then he blurs forward. If it CATCHES someone, the whole
// awakening plays out on them (the beat-down, the scream, the beating). If it misses (or they Z vanish through it), he
// still awakens - just a quick scream, no beating. A PERFECT BLOCK repels it: no Ultra Instinct, he's left staggered and
// half his meter's gone.
// (inspired by UI Goku's EMBODIED LIGHT in FighterZ): a beat to gather himself... then he VANISHES - a streak of silver light,
// untouchable - and reappears right on top of whoever's ahead of him, SMASHING them down into the stage. It has to land: if
// nobody's there (or they Z vanish as he strikes) he just reappears and lands. A PERFECT BLOCK repels it.
const UI_DASH = { wind: 0.2, vanish: 0.2, reach: 650, reachY: 220, miss: 420, tell: 0.07, smashR: 80 };
function startUiDash(f) {
  f.ultBuf = 0; f.shielding = false; f.ultNerfT = ULT_NERF.time;
  f.action = { type: 'uiDash', t: 0, phase: 'wind' };
  ultBanner = { t: 1.0, title: 'ULTIMATE', name: 'ULTRA INSTINCT', color: UI.color, who: f };
  hitstop = Math.max(hitstop, 0.2); sfx.parry();
  burst(f.x, f.y - 50, ['#ffffff', UI.color, UI.glow], 20, 0, Math.PI, 420, { grav: 0 });
}
function uiDashFoes(f) { return fighters.filter(t => !(t === f || t.minion || allies(f, t) || t.respawnTimer > 0 || t.halo > 0 || t.dead || t.poofT > 0 || t.out)); }
function stepUiDash(f, a, dt) {
  if (a.phase === 'wind') {                                   // gathering himself: silver sparks
    if (!f.ground) f.vy = Math.min(f.vy, 0) * 0.5;
    f.vx = approach(f.vx, 0, FRICTION * dt);
    if (realRandom() < dt * 40) bolt(f.x, f.y - 50, realRandom() * Math.PI * 2, 40 + realRandom() * 30, 0.08, realRandom() < 0.5 ? '#ffffff' : UI.glow);
    if (a.t >= UI_DASH.wind) {                                // ...VANISH: who's ahead of him?
      const ahead = uiDashFoes(f).filter(t => (t.x - f.x) * f.face > -10 && (t.x - f.x) * f.face < UI_DASH.reach && Math.abs(t.y - f.y) < UI_DASH.reachY)
        .sort((p, q) => Math.abs(p.x - f.x) - Math.abs(q.x - f.x))[0];
      a.phase = 'vanish'; a.t0 = a.t; a.target = ahead || null; a.x0 = f.x; a.y0 = f.y;
      a.x1 = ahead ? ahead.x : f.x + f.face * UI_DASH.miss; a.y1 = ahead ? ahead.y : f.y;
      ghosts.push({ fig: figureOf(f), life: 0.3, max: 0.3, color: '#ffffff' });
      burst(f.x, f.y - 50, ['#ffffff', UI.glow], 18, 0, Math.PI, 520, { grav: 0 }); if (sfx.vanish) sfx.vanish(1.0);
    }
    return;
  }
  if (a.phase === 'vanish') {                                 // GONE: a streak of light toward them (untouchable - see isIntangible)
    const T = a.target, q = clamp((a.t - a.t0) / UI_DASH.vanish, 0, 1);
    if (T && fighters.includes(T)) { a.x1 = T.x; a.y1 = T.y; }
    f.x = lerp(a.x0, a.x1 - f.face * 40, q); f.y = lerp(a.y0, a.y1, q) - Math.sin(q * Math.PI) * 60; f.vx = f.vy = 0;
    if (realRandom() < dt * 60) particles.push({ x: f.x + (realRandom() - 0.5) * 20, y: f.y - 50 + (realRandom() - 0.5) * 40, vx: -f.face * 300, vy: 0, life: 0.18, max: 0.18, size: 2, color: realRandom() < 0.5 ? '#ffffff' : UI.glow, type: 'bit', grav: 0 });
    if (q >= 1) {                                             // ...REAPPEARS right over them, fist raised
      a.phase = 'smash'; a.t0 = a.t;
      f.x = a.x1 - f.face * 34; f.y = Math.min(a.y1 - 70, uiSpot(a.x1, a.y1, 1).gy - 70); f.ground = false; f.vx = f.vy = 0;
      burst(f.x, f.y - 50, ['#ffffff', UI.glow], 16, 0, Math.PI, 420, { grav: 0 }); ring(f.x, f.y - 50); if (sfx.vanish) sfx.vanish(0.8);
    }
    return;
  }
  if (a.phase === 'smash') {                                  // THE SMASH: driven down into the stage
    f.vx = 0; f.vy = 0;
    if (a.t - a.t0 < UI_DASH.tell) return;                    // (the flash of him appearing - the moment to Z vanish / perfect block)
    const hx = f.x + f.face * 34, hy = f.y + 20;
    for (const t of uiDashFoes(f)) {
      if (Math.hypot(t.x - hx, (t.y - 45) - hy) > UI_DASH.smashR) continue;
      if (isIntangible(t)) { t.dodgedFlash = 0.35; continue; }    // slipped it
      if (dashUltParried(f, t, hx, hy)) { f.ult = Math.min(f.ult || 0, ULT_MAX / 2); return; }   // REPELLED
      uiHitFx(t, t.x, t.y - 60, true, UI.glow); { const gy = uiSpot(t.x, t.y, 1).gy; dust(t.x, gy, 18, 2.4); ring(t.x, gy - 10); } shake = Math.max(shake, 20);
      impactFrame = Math.max(impactFrame, 0.08); impactAt = { x: t.x, y: t.y - 60, ang: Math.PI / 2, all: true, focus: true, invert: true };
      startUltraInstinct(f, t); return;                       // CAUGHT: the awakening, on them
    }
    a.phase = 'whiff'; a.t0 = a.t; f.vy = 300;                // MISSED: nothing there - he drops
    return;
  }
  if (a.phase === 'whiff' && (f.ground || a.t - a.t0 > 0.5)) {   // ...lands - and awakens anyway, no beating
    dust(f.x, f.y, 12, 1.8); f.vx = 0; startUltraInstinct(f, null);
  }
}
// WHERE IT PLAYS OUT: right where they were hit. gy: the floor under them (a whole storey of the skyscraper / the ring's mat counts, a little
// platform doesn't: the smash drives them down through it). D: which side of them he's on (1 = their right), so nobody swaps sides. It only
// slides along when there isn't floor enough for the kicks: they need UI_ROOM of it, that far behind them and that far past him.
const UI_ROOM = [190, 130];
function uiSpot(x, y, D) {
  const F = PLATFORMS.filter(p => p.w >= 700 && !p.ramp && p.y >= y - 12 && x > p.x && x < p.x + p.w && (p.y < STAGE.y || y > STAGE.y + 12)).sort((p, q) => p.y - q.y)[0];
  const l = F ? F.x : stageL(), r = F ? F.x + F.w : stageR(), gy = F ? F.y : STAGE.y, [back, front] = D > 0 ? UI_ROOM : [UI_ROOM[1], UI_ROOM[0]];
  let cx = clamp(x + 80 * D, l + back, r - front);
  if (!F) for (const [a, b] of stageHoles()) if (cx + front > a && cx - back < b) cx = cx < (a + b) / 2 ? a - front : b + back;   // (never over a way down through the floor)
  return { cx, gy, F, l, r };
}
function startUltraInstinct(f, target) {
  f.ultBuf = 0;
  // the one it's all against: whoever his dash caught (null = it missed: no one). (Left out: the nearest real fighter.)
  let v = null, bd = Infinity;
  if (target !== undefined) v = target;
  else for (const o of fighters) {
    if (o === f || o.minion || allies(f, o) || o.respawnTimer > 0 || o.dead || o.out) continue;
    const d = Math.hypot(o.x - f.x, o.y - f.y); if (d < bd) { bd = d; v = o; }
  }
  if (!v) {                                                 // (nobody there: he awakens right where he landed - if he's dropped off the edge, just inside it)
    const g = f.ground, S = g ? null : uiSpot(f.x, f.y, 1); f.vx = f.vy = 0;
    if (S) { f.x = clamp(f.x, S.l + 40, S.r - 40); f.y = S.gy; f.ground = true; f.onPlatform = S.F || null; }
    f.action = { type: 'uiTransform', t: 0, songT: UI.beats.scream - 0.6, cx: f.x, gy: f.y, D: 1, ev: new Set(), n: 0 };   // (straight to the scream)
    startUiSong(f, f.action.songT); shake = Math.max(shake, 6); return;
  }
  const D = -f.face, S = uiSpot(v.x, v.y, D), { cx, gy } = S;
  f.action = { type: 'uiTransform', t: 0, songT: UI.from, cx, gy, D, floor: S.F ? PLATFORMS.indexOf(S.F) : -1, hx: clamp(v.x, S.l, S.r), ev: new Set(), n: 0 };
  const a = f.action;
  f.x = cx + 35 * D; f.y = gy; f.face = -D; f.vx = f.vy = 0; f.ground = true; f.onPlatform = S.F || null;
  {
    a.victim = v; v.shielding = false;
    v.x = cx - 80 * D; v.y = gy; v.face = D; v.vx = v.vy = 0; v.ground = true;
    v.action = { type: 'ultVictim', t: 0, pose: (v.look && v.look.idle) || null };
  }
  startUiSong(f, a.songT);
  shake = Math.max(shake, 6);
}
function uiScream(f) {                                     // THE SCREAM: he transforms
  if (f.ui) return;
  f.transformed = true; f.ui = true;
  setLanceForm(f, 3);                                       // (keeps Super Saiyan 2's power and speed)
  ultBanner = { t: 2.0, title: 'TRANSFORM', name: 'ULTRA INSTINCT', color: UI.color, who: f };
  burst(f.x, f.y - 55, ['#ffffff', UI.color, UI.glow], 90, 0, Math.PI, 1100, { grav: 0 });
  ring(f.x, f.y - 55); ring(f.x, f.y - 20); ring(f.x, f.y - 90);
  for (let k = 0; k < 10; k++) bolt(f.x, f.y - 55, Math.random() * Math.PI * 2, 120 + Math.random() * 80, 0.16, k % 2 ? '#ffffff' : UI.glow);
  for (let k = 0; k < 3; k++) auraWaves.push({ x: f.x, y: f.y - 55, t: -k * 0.12, dur: 0.7, max: 260 + k * 60, color: UI.glow });
  impactFrame = Math.max(impactFrame, 0.16); impactAt = { x: f.x, y: f.y - 55, ang: 0, all: true, focus: true, invert: true };
  shake = Math.max(shake, 26); camPunch = 1; sfx.huge(); sfx.clash(true);
}
// ---- helpers ----
const uiDamage = (f, v, pct) => { const d = pct * powerOf(f); v.damage += d; if (!v.transformed) v.ult = Math.min(ULT_MAX, (v.ult || 0) + d * ULT_GAIN); v.hitFlash = 0.08; };
const uiHurtPose = (k = Math.random()) => pose({ lean: -0.4 - k * 0.3, bob: -4, legA: [0.6, 0.6], legB: [-0.3, 0.9], armA: [-2.2 + k, 0.4], armB: [2.4 - k, -0.4] });
const uiFlyPose = spin => ({ ...pose({ lean: -0.3, legA: [0.5, 0.3], legB: [-0.4, 0.5], armA: [-2.4, 0.3], armB: [2.3, -0.3] }), spin });
function uiHitFx(v, x, y, big, col = '#ffffff') {
  burst(x, y, ['#ffffff', col], big ? 24 : 6, 0, Math.PI, big ? 750 : 420, { grav: 0 });
  particles.push({ x, y, vx: 0, vy: 0, life: big ? 0.18 : 0.1, max: big ? 0.18 : 0.1, r: big ? 34 : 16, type: 'impact', rot: Math.random() * Math.PI });
  if (big) { ring(x, y); shake = Math.max(shake, 16); sfx.hit(1); sfx.clash(false); }
  else { shake = Math.max(shake, 4); sfx.hit(0.3); }
}
// a teleport strike from a random side (the flurries)
function uiBlinkStrike(f, a, v, big) {
  ghosts.push({ fig: figureOf(f), life: 0.2, max: 0.2, color: UI.color });
  const ang = Math.random() * Math.PI * 2, r = 55 + Math.random() * 30;
  f.x = v.x + Math.cos(ang) * r; f.y = Math.min(v.y + Math.sin(ang) * r * 0.7, a.gy);
  f.face = Math.sign(v.x - f.x) || f.face;
  const P = [LANCE_MOVES.jab.strike, LANCE_MOVES.kick2.strike, LANCE_MOVES.jab2.strike, LANCE_MOVES.kick1.strike, LANCE_MOVES.jab3.strike, LANCE_MOVES.uair.strike, LANCE_MOVES.highKick.strike];
  a.pose = big ? LANCE_MOVES.jab4.strike : P[a.n++ % P.length];
  uiDamage(f, v, UI.dmg.flurry * (big ? 6 : 1));
  v.face = -f.face; v.action.pose = uiHurtPose();
  uiHitFx(v, (v.x + f.x) / 2, v.y - 55, big, UI.glow);
}
// move someone along a path: from (x0,y0) to (x1,y1) over [t0, t1] (eased)
const uiTween = (T, t0, t1, x0, y0, x1, y1, e = easeOut) => { const k = e(clamp((T - t0) / (t1 - t0), 0, 1)); return { x: lerp(x0, x1, k), y: lerp(y0, y1, k), k }; };
function stepUiTransform(f, a, dt) {
  f.vx = 0; f.vy = 0;
  const rdt = dt / uiRealRate();                              // (real seconds this frame)
  a.songT += rdt;
  const T = a.songT, B = UI.beats, v = a.victim, cx = a.cx, gy = a.gy;
  const once = k => !a.ev.has(k) && a.ev.add(k);
  if (v && (v.respawnTimer > 0 || v.dead)) { a.victim = null; uiScream(f); f.action = { type: 'land', t: 0, dur: 0.15 }; return; }   // (gone some other way)
  if (v && (!v.action || v.action.type !== 'ultVictim')) v.action = { type: 'ultVictim', t: 0, pose: null };
  if (v) { v.vx = v.vy = 0; }
  a.beam = null; a.charge = 0;
  a.cam = { x: cx, y: gy - 110, z: 1.25, speed: 3 };
  if (T >= B.scream) uiScream(f);

  if (T < B.scream) {
    // 1) BEATEN DOWN: hunched, arm hanging, HEAVING; blood dripping from his head
    const br = Math.abs(Math.sin(T * Math.PI / 1.1));        // one heave every 1.1s
    a.pose = pose({ lean: 0.55 + 0.1 * br, bob: -9 + 5 * br, legA: [0.3, 0.45], legB: [-0.18, 0.55],   // hunched over, knees buckling
                    armA: [0.12 + 0.06 * Math.sin(T * 2.2), 0.04] });   // (his arm just hangs)
    // BLOOD running down his FACE and dripping off his chin (worked out from where his head actually is in this pose)
    { const pz = a.pose, hipY = -(LEG_UP + LEG_LOW - 1) - pz.bob * LEG_SCALE;
      const shx = Math.sin(pz.lean) * TORSO, shy = hipY - Math.cos(pz.lean) * TORSO;
      const hx = f.x + (shx + Math.sin(pz.lean) * NECK) * f.face, hy = f.y + shy - NECK;   // the middle of his head
      if (realRandom() < rdt * 9) {                         // trickles down from his brow...
        const off = 3 + realRandom() * 7;
        particles.push({ x: hx + f.face * off, y: hy - 6 + realRandom() * 4, vx: f.face * 6, vy: 35, life: 0.55, max: 0.55, size: 2,
                         color: realRandom() < 0.5 ? '#b3121b' : '#8a0b12', type: 'bit', grav: 60 });
      }
      if (realRandom() < rdt * 3) {                         // ...and drips off his chin to the floor
        particles.push({ x: hx + f.face * (7 + realRandom() * 3), y: hy + 11, vx: 0, vy: 20, life: 1.0, max: 1.0, size: realRandom() < 0.4 ? 3 : 2,
                         color: '#a3101a', type: 'bit', grav: 900, stain: gore });
      } }
    if (v) { v.x = cx - 80; v.y = gy; v.face = 1; v.ground = true; v.action.pose = (v.look && v.look.idle) || null; }
    a.bubble = T >= B.bell ? "REF, I DIDN'T HEAR NO BELL." : null;
    a.cam = { x: cx + 5, y: gy - 95, z: T >= B.bell ? 1.85 : 1.5, speed: 2 };
    if (T >= B.bell && once('bell')) shake = Math.max(shake, 3);
    return;
  }
  a.bubble = null;
  if (!v) { f.action = { type: 'land', t: 0, dur: 0.15 }; return; }

  if (T < B.barrage) {                                      // 2) the aura erupts round him
    a.pose = pose({ lean: -0.25 + Math.sin(T * 40) * 0.03, bob: -4, legA: [0.6, 0.35], legB: [-0.6, 0.35], armA: [-2.0, 0.2] });
    a.waveT = (a.waveT || 0) - rdt;
    if (a.waveT <= 0) { a.waveT = 0.3; auraWaves.push({ x: f.x, y: f.y - 55, t: 0, dur: 0.55, max: 200, color: UI.glow }); ring(f.x, f.y - 55); }
    if (Math.random() < rdt * 10) bolt(f.x, f.y - 55, Math.random() * Math.PI * 2, 100 + Math.random() * 60, 0.1, '#ffffff');
    shake = Math.max(shake, 5);
    v.action.pose = pose({ lean: -0.35, bob: -6, legA: [0.5, 0.4], legB: [-0.7, 0.3], armA: [0.9, -1.2], armB: [0.7, -1.4] });   // shielding their eyes
    a.cam = { x: cx, y: gy - 100, z: 1.35, speed: 3 };
    return;
  }

  if (T < B.walk) {                                         // 3) THE BARRAGE: he weaves three of them as he walks in
    const span = B.walk - B.barrage, k = (T - B.barrage) / span;
    const i = Math.floor(k * UI.barrageHits), sub = k * UI.barrageHits - i;
    f.x = lerp(cx + 35, cx - 20, k); f.y = gy; f.face = -1;
    v.x = cx - 80 + 28 * Math.sin(clamp(sub / 0.6, 0, 1) * Math.PI); v.y = gy; v.face = 1;   // (steps into every swing)
    const mv = v.moveset || {}, atk = ['jab', 'sideGround', 'jab3', 'kick1', 'dashAttack'].map(q => mv[q]).filter(m => m && m.strike);
    const m = atk.length ? atk[i % atk.length] : null;
    v.action.pose = m ? (sub < 0.45 ? m.wind : m.strike) : uiHurtPose(0.5);
    const side = [1, 0, -1][i % 3], dodge = Math.sin(clamp((sub - 0.35) / 0.5, 0, 1) * Math.PI);
    a.pose = side === 0
      ? pose({ lean: 0.5 * dodge, bob: -6 - 22 * dodge, legA: [0.5, 0.4 + 0.8 * dodge], legB: [-0.4, 0.3 + 0.9 * dodge], armA: [0.2, 0.0] })   // ducks under it
      : pose({ lean: -0.55 * side * dodge, bob: -6 - 5 * dodge, legA: [0.45 + 0.15 * Math.sin(T * 7), 0.3], legB: [-0.4 - 0.15 * Math.sin(T * 7), 0.3], armA: [0.25, 0.0] });
    if (sub >= 0.45 && once('weave' + i)) { uiNote(); ghosts.push({ fig: figureOf(f), life: 0.18, max: 0.18, color: UI.color }); }
    a.cam = { x: (f.x + v.x) / 2, y: gy - 85, z: 1.7, speed: 4 };
    return;
  }

  if (T < B.past) {                                         // 4) ...walks right past them (they're frozen mid-swing)
    const k = (T - B.walk) / (B.past - B.walk);
    f.x = lerp(cx - 20, cx - 200, k); f.y = gy; f.face = -1;
    const s = Math.sin(T * 9);
    a.pose = pose({ lean: 0.05, bob: -5 + Math.abs(s) * 2, legA: [0.35 * s, 0.2], legB: [-0.35 * s, 0.2], armA: [0.15 * -s, 0.05] });   // calm walk
    v.x = cx - 80; v.y = gy;
    return;
  }

  if (T < B.chain) {                                        // 5) ...and a storm of white hits lands on them all at once
    f.x = cx - 200; f.face = -1; a.pose = pose({ lean: 0.02, bob: -5, legA: [0.35, 0.25], legB: [-0.3, 0.25], armA: [0.25, -0.1] });
    a.hitT = (a.hitT || 0) - rdt;
    if (a.hitT <= 0) {
      a.hitT = 0.09;
      uiDamage(f, v, UI.dmg.white); v.action.pose = uiHurtPose(); v.face = Math.random() < 0.5 ? 1 : -1;
      uiHitFx(v, v.x + (Math.random() - 0.5) * 50, v.y - 25 - Math.random() * 70, Math.random() < 0.2);
      v.x = cx - 80 + (Math.random() - 0.5) * 8;
    }
    a.cam = { x: (f.x + v.x) / 2, y: gy - 85, z: 1.6, speed: 4 };
    return;
  }

  if (T < B.away) {                                         // 6) THE CHAIN: kicked all round the stage, caught, combo'd, kicked again
    if (!a.chain) a.chain = uiBuildChain(cx, gy, B.chain, B.away);
    let i = a.chain.findIndex(st => T < st.t1); if (i < 0) i = a.chain.length - 1;
    const st = a.chain[i], k = clamp((T - st.t0) / (st.t1 - st.t0), 0, 1);
    if (once('chain' + i)) {                                 // a step starts
      const prev = a.chain[i - 1];
      if (prev && prev.catch) {                              // ...the teleport CATCH lands as they arrive
        a.pose = LANCE_MOVES.jab4.strike; uiDamage(f, v, UI.dmg.kick * 0.6); uiHitFx(v, v.x, v.y - 55, true, UI.glow);
      }
      if (st.type === 'kick') {                              // struck from the side they're about to fly away from
        const dx = Math.sign(st.to.x - st.from.x) || 1;
        ghosts.push({ fig: figureOf(f), life: 0.22, max: 0.22, color: UI.color });
        f.x = st.from.x - dx * 58; f.y = Math.min(st.from.y + 20, gy); f.face = dx;
        a.pose = LANCE_MOVES[st.pose] ? (LANCE_MOVES[st.pose].strike2 || LANCE_MOVES[st.pose].strike) : LANCE_MOVES.kick2.strike;
        uiDamage(f, v, UI.dmg.kick); uiHitFx(v, st.from.x, st.from.y - 55, true, UI.glow); uiNote(0.5);
      } else if (st.type === 'slam') {                       // from right above them - driven into the stage
        ghosts.push({ fig: figureOf(f), life: 0.22, max: 0.22, color: UI.color }); if (sfx.vanish) sfx.vanish(0.6);
        f.x = st.from.x + 10; f.y = st.from.y - 90; f.face = st.from.x < cx ? 1 : -1;
        a.pose = LANCE_MOVES.dair.strike2 || LANCE_MOVES.dair.strike;
        uiDamage(f, v, UI.dmg.kick); uiHitFx(v, st.from.x, st.from.y - 40, true, UI.glow);
      } else if (st.type === 'combo') { a.blinkT = 0; a.bigT = st.big || 1.1; }
      else if (st.type === 'grab') {                         // he blinks onto them in mid-air and grabs a leg
        ghosts.push({ fig: figureOf(f), life: 0.22, max: 0.22, color: UI.color }); if (sfx.vanish) sfx.vanish(0.6); if (sfx.grab) sfx.grab();
        a.gD = Math.sign(st.to.x - st.from.x) || 1;
      } else if (st.type === 'blitz') {                      // kicked straight up off the floor...
        ghosts.push({ fig: figureOf(f), life: 0.22, max: 0.22, color: UI.color });
        f.x = st.from.x + 30; f.y = gy; f.face = -1; a.pose = LANCE_MOVES.uair.strike;
        uiDamage(f, v, UI.dmg.kick * 0.5); uiHitFx(v, st.from.x, st.from.y - 55, true, UI.glow); uiNote(0.5);
      }
    }
    if (st.type === 'combo' && st.style) {                   // one of his STRINGS (see uiString)
      uiString(f, a, v, st, i, k, rdt, once, gy);
    } else if (st.type === 'combo') {                        // a teleport flurry right where they are
      v.x = st.from.x; v.y = st.from.y;
      a.blinkT -= rdt; a.bigT -= rdt;
      if (a.blinkT <= 0) { a.blinkT += 0.11; const big = a.bigT <= 0; if (big) a.bigT = 1.1; uiBlinkStrike(f, a, v, big); }
      a.cam = { x: v.x, y: v.y - 60, z: 1.45, speed: 5 };
    } else if (st.type === 'kick') {                         // they fly; he blinks ahead to meet them
      const e = easeOut(k);
      v.x = lerp(st.from.x, st.to.x, e); v.y = lerp(st.from.y, st.to.y, e) - Math.sin(Math.PI * k) * (st.arc || 0);
      v.action.pose = uiFlyPose((Math.sign(st.to.x - st.from.x) || 1) * k * 5);
      if (st.catch && k >= 0.55 && once('tp' + i)) {
        ghosts.push({ fig: figureOf(f), life: 0.25, max: 0.25, color: UI.color }); if (sfx.vanish) sfx.vanish(0.6);
        const dx = Math.sign(st.to.x - st.from.x) || 1;
        f.x = st.to.x + dx * 62; f.y = Math.min(st.to.y + 20, gy); f.face = -dx;
        a.pose = pose({ lean: 0.1, bob: -8, legA: [0.5, 0.4], legB: [-0.45, 0.3], armA: [0.9, -0.6] });   // waiting for them
      }
      a.cam = { x: (st.from.x + st.to.x) / 2, y: Math.min(st.from.y, st.to.y) - 90, z: 1.05, speed: 5 };
    } else if (st.type === 'grab') {                         // GRAB: swung round twice in the air... HURLED into the stage
      const D = a.gD || 1, A = st.from, G1 = 0.12, SW = 0.58, TH = 0.76;
      if (k < G1) {                                          // hanging upside down by the leg
        v.x = A.x; v.y = A.y; v.action.pose = uiFlyPose(Math.PI * 0.9);
        f.x = A.x - D * 30; f.y = A.y + 40; f.face = D;
        a.pose = pose({ lean: -0.2, bob: -4, legA: [0.6, 1.2], legB: [0.2, 0.9], grip: [30, -96] });
      } else if (k < SW) {                                   // ...swung round and round, faster and faster
        const q = (k - G1) / (SW - G1), th = Math.PI * 4 * q * q, R = 95;
        f.x = A.x - D * 10; f.y = A.y + 40;
        v.x = f.x + D * Math.cos(th) * R; v.y = f.y - 60 + Math.sin(th) * R;
        v.action.pose = uiFlyPose(D * (th + Math.PI / 2));
        f.face = Math.cos(th) >= 0 ? D : -D;
        a.pose = pose({ lean: -0.2, bob: -4, legA: [0.6, 1.2], legB: [0.2, 0.9], grip: [(v.x - f.x) * f.face, v.y - f.y] });
        if (Math.random() < rdt * 50) ghosts.push({ fig: figureOf(v), life: 0.14, max: 0.14, color: '#ffffff' });
        if (q > 0.6 && Math.random() < rdt * 12) auraWaves.push({ x: f.x, y: f.y - 60, t: 0, dur: 0.3, max: 140, color: UI.glow });
        a.throwFrom = { x: v.x, y: v.y };
      } else if (k < TH) {                                   // ...and THROWN down into the stage
        const q = (k - SW) / (TH - SW), F = a.throwFrom || A;
        if (once('gthrow' + i)) sfx.whoosh(true);
        v.x = lerp(F.x, st.to.x, q); v.y = lerp(F.y, gy, q * q); v.action.pose = uiFlyPose(D * Math.PI / 2);
        a.pose = pose({ lean: 0.5, bob: -4, legA: [0.9, 1.4], legB: [0.3, 1.0], armA: [0.4, 0] });
        if (Math.random() < rdt * 40) ghosts.push({ fig: figureOf(v), life: 0.12, max: 0.12, color: '#ffffff' });
      } else {
        if (once('gslam' + i)) {
          cracks.push({ x: st.to.x, y: gy, life: 3, max: 3, seed: st.to.x + 7, size: 2.2 });
          dust(st.to.x, gy, 28, 3.2); ring(st.to.x, gy - 10); ring(st.to.x, gy - 30); shake = Math.max(shake, 26); sfx.huge();
          impactFrame = Math.max(impactFrame, 0.09); impactAt = { x: st.to.x, y: gy - 20, ang: 0, all: false, focus: true };
          uiDamage(f, v, UI.dmg.bounce); uiNote(0.6);
          ghosts.push({ fig: figureOf(f), life: 0.25, max: 0.25, color: UI.color }); if (sfx.vanish) sfx.vanish(0.5);
          f.x = st.to.x + D * 120; f.y = gy; f.face = -D;           // he blinks down and lands beside the crater
        }
        const q = (k - TH) / (1 - TH);
        v.x = st.to.x; v.y = gy - Math.sin(q * Math.PI) * 80; v.action.pose = uiFlyPose(Math.PI * 0.5 + q * 3);
        a.pose = pose({ lean: 0.2, bob: -12, legA: [0.8, 0.8], legB: [-0.6, 0.3], armA: [0.4, 0] });   // landed, low
      }
      a.cam = k < SW ? { x: A.x, y: A.y - 40, z: 1.2, speed: 5 }                 // up on the swing...
                     : { x: (A.x + st.to.x) / 2, y: gy - 140, z: 1.05, speed: 6 };   // ...then down with the throw
    } else if (st.type === 'blitz') {                        // SPEED BLITZ: cross-stage teleport kicks, side to side
      const P = st.to, UP = 0.18, N = 6, W = 440;
      if (k < UP) {                                          // ...they go up
        const q = easeOut(k / UP);
        v.x = lerp(st.from.x, P.x, q); v.y = lerp(st.from.y, P.y, q); v.action.pose = uiFlyPose(q * 4);
      } else if (k < 0.96) {
        const pk = (k - UP) / (0.96 - UP) * N, j = Math.min(N - 1, Math.floor(pk)), q = pk - j;
        const d = j % 2 ? -1 : 1, dy = [0, -50, 35, -25, 15, -60][j];
        const x0 = P.x - d * W, x1 = P.x + d * W, px = lerp(x0, x1, easeInOut(q));
        f.x = px; f.y = P.y + 20 + dy; f.face = d;
        a.pose = j === N - 1 ? LANCE_MOVES.highKick.strike : j % 2 ? LANCE_MOVES.kick2.strike : (LANCE_MOVES.fair.strike || LANCE_MOVES.kick2.strike);
        for (let g = 0; g < 2; g++) { const gf = figureOf(f); gf.x = lerp(px, x0, (g + 1) * 0.06); ghosts.push({ fig: gf, life: 0.12, max: 0.12, color: UI.color }); }   // a white streak behind him
        if (q >= 0.5 && once('bz' + i + '_' + j)) {          // ...and hits them as he goes through
          const big = j === N - 1;
          uiDamage(f, v, UI.dmg.kick * (big ? 0.8 : 0.35)); uiHitFx(v, P.x, v.y - 55, big || j % 2 === 0, UI.glow); uiNote(big ? 0.7 : 0.45);
          if (sfx.vanish) sfx.vanish(0.4); a.jolt = d * 26;
        }
        a.jolt = (a.jolt || 0) * Math.exp(-rdt * 10);
        v.x = P.x + a.jolt; v.y = P.y + Math.sin(T * 9) * 6; v.action.pose = uiFlyPose(a.jolt / 26 * 0.8 + j * 1.3);
      } else {                                               // he stops dead beside them
        v.x = P.x; v.y = P.y; f.x = P.x + 60; f.y = P.y + 20; f.face = -1;
        a.pose = pose({ lean: 0.1, bob: -8, legA: [0.5, 0.4], legB: [-0.45, 0.3], armA: [0.9, -0.6] });
      }
      a.cam = { x: P.x, y: P.y - 40, z: 0.92, speed: 6 };
    } else if (st.type === 'slam') {                         // spiked down... SLAMMED into the stage, bouncing off it
      const down = 0.45;
      if (k < down) { const q = k / down; v.x = lerp(st.from.x, st.to.x, q); v.y = lerp(st.from.y, gy, q * q); v.action.pose = uiFlyPose(Math.PI * 0.5); }
      else {
        if (once('slam' + i)) {
          cracks.push({ x: st.to.x, y: gy, life: 3, max: 3, seed: st.to.x, size: 2 });
          dust(st.to.x, gy, 24, 3); ring(st.to.x, gy - 10); shake = Math.max(shake, 22); sfx.huge();
          impactFrame = Math.max(impactFrame, 0.07); impactAt = { x: st.to.x, y: gy - 20, ang: 0, all: false, focus: true };
          uiDamage(f, v, UI.dmg.bounce);
          f.x = st.to.x + 110; f.y = gy; f.face = -1; a.pose = pose({ lean: 0.02, bob: -5, legA: [0.35, 0.25], legB: [-0.3, 0.25], armA: [0.25, -0.1] });
        }
        const q = (k - down) / (1 - down);
        v.x = st.to.x; v.y = gy - Math.sin(q * Math.PI) * 90; v.action.pose = uiFlyPose(Math.PI * 0.5 + q * 3);
      }
      a.cam = { x: st.to.x, y: gy - 130, z: 1.15, speed: 5 };
    }
    a.vEnd = { x: v.x, y: v.y };
    return;
  }

  // 9) blasted off the stage... they come flying back in, swinging - he WEAVES under it and hits them on the way past
  const A0 = { x: (a.vEnd ? a.vEnd.x : cx - 100), y: gy - 50 }, A1 = { x: cx + 160, y: gy - 330 };
  if (T < B.comeback) {
    if (once('away')) {
      const dA = Math.sign(A1.x - A0.x) || 1;
      f.x = A0.x - dA * 60; f.y = gy; f.face = dA; a.pose = LANCE_MOVES.jab4.strike;
      uiDamage(f, v, UI.dmg.bounce); uiHitFx(v, A0.x, A0.y - 55, true, UI.glow);
    }
    const p = uiTween(T, B.away, B.comeback, A0.x, A0.y, A1.x, A1.y);
    v.x = p.x; v.y = p.y; v.action.pose = uiFlyPose(p.k * 5);
    a.cam = { x: (A0.x + A1.x) / 2, y: gy - 220, z: 1.0, speed: 4 };
    return;
  }
  if (T < B.kameCharge) {
    if (once('stance')) { ghosts.push({ fig: figureOf(f), life: 0.2, max: 0.2, color: UI.color }); f.x = cx - 120; f.y = gy; f.face = 1; }
    // they gather themselves up there for a beat... then ROCKET back down at him, all-out, swinging (no holding back)
    const go = B.weave - 0.28, hitAt = B.weave + 0.08;
    const mv = v.moveset || {}, m = mv.fair || mv.sideGround || mv.jab;
    if (T < go) {                                            // winding up, shaking with it
      v.x = A1.x + Math.sin(T * 60) * 2; v.y = A1.y; v.face = -1;
      v.action.pose = m && m.wind ? m.wind : uiHurtPose(0.3);
      if (once('rage')) { ring(A1.x, A1.y - 55); shake = Math.max(shake, 6); }
    } else if (T < hitAt) {                                  // FULL SPEED at him
      const p = uiTween(T, go, hitAt, A1.x, A1.y, cx - 60, gy - 60, k => k * k);
      v.x = p.x; v.y = p.y; v.face = -1; v.action.pose = m && m.strike ? m.strike : uiHurtPose(0.3);
      ghosts.push({ fig: figureOf(v), life: 0.16, max: 0.16, color: '#ffffff' });
      if (once('rocket')) { sfx.whoosh(true); shake = Math.max(shake, 8); }
    }
    if (T >= hitAt) {                                        // ...past him and tumbling out the other side
      const q = uiTween(T, hitAt, B.kameCharge, cx - 60, gy - 60, cx - 330, gy - 120);
      v.x = q.x; v.y = q.y; v.action.pose = uiFlyPose(-q.k * 6);
    }
    if (T < B.weave) a.pose = pose({ lean: 0.02, bob: -5, legA: [0.35, 0.25], legB: [-0.3, 0.25], armA: [0.25, -0.1] });
    else {                                                   // THE WEAVE: he drops flat under it, diving past them, and hits them going by
      if (once('weaveHit')) { uiNote(); uiDamage(f, v, UI.dmg.weave); uiHitFx(v, v.x, v.y - 40, true, UI.glow); ghosts.push({ fig: figureOf(f), life: 0.3, max: 0.3, color: UI.color }); }
      const k = clamp((T - B.weave) / 0.45, 0, 1);
      f.x = lerp(cx - 120, cx - 200, easeOut(k)); f.y = gy - 26;
      a.pose = { ...pose({ lean: 0, bob: 0, legA: [0.3, 0.05], legB: [-0.25, 0.05], armA: [1.6, 0.0] }), spin: f.face * 1.52 };   // flat out, sailing under it (the reference pic)
      if (k >= 1) { f.y = gy; a.pose = pose({ lean: 0.2, bob: -10, legA: [0.8, 0.8], legB: [-0.6, 0.3], armA: [0.4, 0] }); f.face = -1; }
    }
    a.cam = { x: (f.x + v.x) / 2, y: gy - 120, z: 1.2, speed: 4 };
    return;
  }

  // 10) KAMEHAMEHA
  const KX = cx - 330, KY = gy - 120;
  f.x = cx - 200; f.y = gy; f.face = -1;
  if (T < B.kameFire) {
    const k = (T - B.kameCharge) / (B.kameFire - B.kameCharge);
    a.pose = LANCE_MOVES.neutralRanged.wind; a.charge = k;
    v.x = KX; v.y = KY + Math.sin(T * 3) * 6; v.action.pose = uiFlyPose(-6 - k * 2);
    if (once('kame')) sfx.beam(0.6);
    if (Math.random() < rdt * 50) { const an = Math.random() * Math.PI * 2, d = 60; particles.push({ x: f.x + f.face * 30 + Math.cos(an) * d, y: f.y - 62 + Math.sin(an) * d, vx: -Math.cos(an) * 300, vy: -Math.sin(an) * 300, life: 0.2, max: 0.2, size: 2, color: Math.random() < 0.4 ? '#ffffff' : kiColor(f), type: 'bit', grav: 0 }); }
    shake = Math.max(shake, 2 + 6 * k);
    a.cam = { x: (f.x + KX) / 2, y: gy - 110, z: 1.15, speed: 3 };
    return;
  }
  if (T < B.end) {
    const k = (T - B.kameFire) / (B.end - B.kameFire);
    if (once('fire')) { sfx.beam(1); sfx.huge(); shake = Math.max(shake, 20); impactFrame = Math.max(impactFrame, 0.08); impactAt = { x: f.x + f.face * 40, y: f.y - 62, ang: 0, all: false, focus: true }; }
    a.pose = LANCE_MOVES.neutralRanged.strike;
    v.x = KX - 120 * k; v.y = KY - 40 * k; v.action.pose = uiFlyPose(-8 - k * 10);   // pushed back in it
    { const x0 = f.x + f.face * 40, y0 = f.y - 62, dx = v.x - x0, dy = (v.y - 55) - y0, L = Math.hypot(dx, dy) || 1;   // straight THROUGH them
      a.beam = { x0, y0, x1: x0 + dx / L * (L + 3000), y1: y0 + dy / L * (L + 3000), k }; }   // (on past them and right off the screen)
    a.tickT = (a.tickT || 0) - rdt;
    if (a.tickT <= 0) {
      a.tickT = 0.1; uiDamage(f, v, UI.dmg.beam); burst(v.x, v.y - 55, ['#ffffff', kiColor(f)], 4, 0, Math.PI, 400, { grav: 0 });
      // THE WHOLE BEAM HITS: anyone else caught anywhere along it takes it too (and goes flying with them at the end)
      const B = a.beam, bx = B.x1 - B.x0, by = B.y1 - B.y0, bl2 = bx * bx + by * by || 1;
      a.beamHit = a.beamHit || new Set();
      for (const o of fighters) {
        if (o === f || o === v || allies(f, o) || o.respawnTimer > 0 || o.out || o.dead || o.poofT > 0) continue;
        const ox = o.x, oy = o.y - (o.h || 100) / 2, u = clamp(((ox - B.x0) * bx + (oy - B.y0) * by) / bl2, 0, 1);
        if (Math.hypot(ox - (B.x0 + bx * u), oy - (B.y0 + by * u)) > 46 + 30) continue;   // (the beam's half-width + their body)
        a.beamHit.add(o); uiDamage(f, o, UI.dmg.beam); burst(ox, oy, ['#ffffff', kiColor(f)], 4, 0, Math.PI, 400, { grav: 0 });
      }
    }
    shake = Math.max(shake, 8);
    a.cam = { x: (f.x + v.x) / 2, y: gy - 110, z: 1.0, speed: 3 };
    return;
  }
  // ...the song ends: the last of it sends them flying. NOW the meter starts draining.
  v.action = null;
  knock(v, { ...UI.final }, -1, powerOf(f), v.x, v.y - 55);   // (a strong hit - not ultimate-finisher knockback)
  for (const o of a.beamHit || []) if (fighters.includes(o) && o.respawnTimer <= 0 && !o.out) { if (o.action && o.action.type !== 'hitstun') o.action = null; knock(o, { ...UI.final }, -1, powerOf(f), o.x, o.y - 55); }   // (everyone else the beam caught)
  f.action = { type: 'land', t: 0, dur: 0.2 };
}
// THE CHAIN (the middle of the Ultra Instinct cutscene): kicked across the stage, teleport-CAUGHT, combo'd, kicked up,
// spiked into the floor, bounced, combo'd... a different place and a different hit every time. Positions are relative to
// the scene's middle (cx, gy = the floor). The flurries stretch to fill the time so it always ends on the beat.
// The COMBO steps are each a different STRING now (see uiString) - the kicks, slams, the grab and the speed blitz between
// them are untouched.
const UI_CHAIN = [
  { type: 'combo', dur: 1.2, style: 'kneeChop' },      // knee to the gut... they double over... a chop to the back of the head
  { type: 'kick', dur: 0.45, to: [250, -240], pose: 'highKick', arc: 60, catch: true },
  { type: 'combo', dur: 1.2, style: 'airPunch' },      // punches thrown from a distance, landing like ki blasts... teleport AXE KICK into the stage
  { type: 'slam', dur: 0.8, to: [120, 0] },
  { type: 'combo', dur: 1.0, low: true, style: 'palmRush' },   // a storm of palm strikes, then both palms
  { type: 'kick', dur: 0.45, to: [-300, -110], pose: 'kick2', arc: 40, catch: true },
  { type: 'kick', dur: 0.4, to: [-260, -420], pose: 'uair', arc: 0, catch: true },
  { type: 'grab', dur: 1.5, to: [-110, 0] },          // grabbed in the air, swung round and round, HURLED into the stage
  { type: 'combo', dur: 1.0, low: true, style: 'spinChain' },  // spinning back elbow - backfist - roundhouse
  { type: 'blitz', dur: 1.5, to: [0, -230] },          // kicked up - then SPEED BLITZED from one side of the stage to the other
  { type: 'kick', dur: 0.5, to: [190, -60], pose: 'dashAttack', arc: 30, catch: true },
  { type: 'combo', dur: 1.2, style: 'uppercuts' },     // rising uppercuts lift them... a hammer fist brings them down
  { type: 'kick', dur: 0.45, to: [160, -380], pose: 'upRanged', arc: 0, catch: true },
  { type: 'slam', dur: 0.8, to: [40, 0] },
  { type: 'combo', dur: 1.3, low: true, style: 'airPunch', side: -1 },   // the air punches again - from the other side
];
// ONE STRING (k = 0..1 through the step). The victim's home spot for it is st.from; strings move them about, but always
// leave them back near it so the next move (a kick / slam...) picks them up from there.
const uiStrike = (pz) => pose(pz);
function uiString(f, a, v, st, i, k, rdt, once, gy) {
  const H = st.from, S = st.side || 1, small = UI.dmg.flurry, big = UI.dmg.flurry * 7;
  const hit = (key, dmg, x, y, isBig) => { if (once(key)) { uiDamage(f, v, dmg); uiHitFx(v, x, y, isBig, UI.glow); if (isBig) uiNote(0.5); } };
  const blink = key => { if (once(key)) { ghosts.push({ fig: figureOf(f), life: 0.22, max: 0.22, color: UI.color }); if (sfx.vanish) sfx.vanish(0.5); } };
  v.x = H.x; v.y = H.y;
  if (st.style === 'kneeChop') {
    if (k < 0.42) {                                          // THE KNEE, driven up into the gut
      blink('kc0' + i);
      f.x = H.x - S * 34; f.y = H.y; f.face = S;
      const up = clamp(k / 0.12, 0, 1);
      a.pose = uiStrike({ lean: -0.15, bob: -4, legA: [lerp(0.3, 1.75, up), lerp(0.4, 2.5, up)], legB: [-0.25, 0.2], armA: [0.9, -1.7], armB: [0.5, -1.9] });
      if (k >= 0.12) hit('kc1' + i, big, H.x - S * 6, H.y - 45, true);
      if (k >= 0.12) {                                       // ...they fold round it, wincing
        v.y = H.y - (k < 0.2 ? (k - 0.12) * 260 : 20);
        v.action.pose = pose({ lean: 0.95, bob: -8, legA: [0.35, 0.6], legB: [-0.2, 0.7], armA: [0.5, -1.6], armB: [0.3, -1.7] });
        if (realRandom() < rdt * 30) burst(v.x + S * 8, v.y - 70, ['#ffffff'], 1, -Math.PI / 2, 0.5, 120, { grav: 200 });   // (spit)
      }
    } else if (k < 0.62) {                                   // ...he blinks up behind them, hand raised
      blink('kc2' + i);
      v.y = H.y - 20; v.action.pose = pose({ lean: 0.95, bob: -8, legA: [0.35, 0.6], legB: [-0.2, 0.7], armA: [0.5, -1.6], armB: [0.3, -1.7] });
      f.x = H.x + S * 26; f.y = H.y - 70; f.face = -S;
      a.pose = uiStrike({ lean: -0.3, bob: -2, legA: [0.7, 1.4], legB: [0.2, 1.0], armA: [3.0, 0.15], armB: [-1.0, -0.4] });
    } else {                                                 // THE CHOP to the back of the head: driven down and away
      const q = clamp((k - 0.62) / 0.38, 0, 1);
      f.x = H.x + S * 26; f.y = H.y - 70; f.face = -S;
      a.pose = uiStrike({ lean: 0.6, bob: -2, legA: [0.7, 1.4], legB: [0.2, 1.0], armA: [1.1, 0.05], armB: [-1.0, -0.4] });
      hit('kc3' + i, big * 1.3, H.x, H.y - 85, true);
      if (once('kc3s' + i)) { shake = Math.max(shake, 14); impactFrame = Math.max(impactFrame, 0.05); impactAt = { x: H.x, y: H.y - 85, ang: Math.PI / 2, all: false, focus: true }; }
      v.x = H.x - S * 40 * Math.sin(q * Math.PI * 0.5); v.y = H.y + 26 * Math.sin(q * Math.PI);   // pitched forward... toward his next spot
      v.action.pose = uiFlyPose(-S * (0.6 + q * 1.4));
    }
  } else if (st.style === 'airPunch') {
    const D = 210;
    if (k < 0.62) {                                          // PRESSURE PUNCHES from range: each one lands like a ki blast
      f.x = H.x - S * D; f.y = Math.min(H.y + 20, gy); f.face = S;
      const n = Math.floor(k / 0.1), ph = (k % 0.1) / 0.1;
      a.pose = n % 2 ? LANCE_MOVES.jab2.strike : LANCE_MOVES.jab.strike;
      if (ph < 0.4) a.pose = n % 2 ? LANCE_MOVES.jab.strike : LANCE_MOVES.jab2.strike;
      if (once('ap' + i + '_' + n)) {
        const fx = f.x + S * 30, fy = f.y - 62;
        slashLine((fx + H.x) / 2, fy, 0, D - 30, 0.1);                                       // the punch's shockwave streaking across...
        auraWaves.push({ x: fx, y: fy, t: 0, dur: 0.18, max: 34, color: '#ffffff' });
        uiDamage(f, v, small * 2.5); uiHitFx(v, H.x - S * 8, H.y - 55 + (n % 3 - 1) * 14, n % 3 === 2, UI.glow);   // ...and landing
        if (sfx.vanish && n % 2) sfx.vanish(0.25);
      }
      v.x = H.x + S * Math.sin(k * 60) * 4; v.action.pose = uiHurtPose((k * 7) % 1);
    } else if (k < 0.78) {                                   // ...BLINK - right above them, a leg raised to the sky
      blink('ap1' + i);
      f.x = H.x - S * 6; f.y = H.y - 120; f.face = S;
      a.pose = { ...pose({ lean: -0.4, legA: [2.9, 0.02], legB: [0.3, 0.9], armA: [-1.2, -0.3], armB: [1.0, -0.4] }), raw: true };
      v.action.pose = uiHurtPose(0.7);
    } else {                                                 // ...THE AXE KICK: down onto the stage - and they bounce back up into his next move
      const q = clamp((k - 0.78) / 0.22, 0, 1);
      f.x = H.x - S * 6; f.y = H.y - 120 + q * 60; f.face = S;
      a.pose = { ...pose({ lean: 0.3, legA: [0.5, 0.02], legB: [0.3, 0.9], armA: [-1.6, -0.2], armB: [1.2, -0.4] }), raw: true };
      if (once('ap2' + i)) {
        uiDamage(f, v, big * 1.4); uiHitFx(v, H.x, H.y - 70, true, UI.glow);
        dust(H.x, gy, 20, 2.6); ring(H.x, gy - 10); cracks.push({ x: H.x, y: gy, life: 3, max: 3, seed: H.x * 3 + i, size: 1.4 }); shake = Math.max(shake, 18); sfx.slam && sfx.slam();
      }
      const fall = Math.min(1, q * 2.5), up = Math.max(0, (q - 0.4) / 0.6);
      v.y = up > 0 ? lerp(gy, H.y, easeOut(up)) : lerp(H.y, gy, fall); v.action.pose = uiFlyPose(Math.PI * 0.5 + q * 2);
    }
  } else if (st.style === 'palmRush') {                      // A STORM OF PALMS from the front... then both palms at once
    f.x = H.x - S * 46; f.y = H.y + 4; f.face = S;
    if (k < 0.8) {
      const n = Math.floor(k / 0.06);
      a.pose = uiStrike({ lean: 0.35, bob: -10, legA: [1.0, 0.7], legB: [-0.8, 0.3], armA: n % 2 ? [1.65, 0] : [0.6, -1.4], armB: n % 2 ? [0.5, -1.4] : [1.55, 0] });
      if (once('pr' + i + '_' + n)) { uiDamage(f, v, small); uiHitFx(v, H.x - S * 6, H.y - 50 - (n % 3) * 12, false, UI.glow); for (let g = 0; g < 2; g++) { const gf = figureOf(f); gf.x += (realRandom() - 0.5) * 20; ghosts.push({ fig: gf, life: 0.1, max: 0.1, color: '#ffffff' }); } }
      v.x = H.x + S * Math.min(30, k * 40); v.action.pose = uiHurtPose((n * 0.37) % 1);
    } else {
      a.pose = uiStrike({ lean: 0.55, bob: -12, legA: [1.1, 0.6], legB: [-0.9, 0.2], armA: [1.6, 0], armB: [1.5, 0.05] });
      hit('pr2' + i, big * 1.2, H.x, H.y - 55, true);
      const q = (k - 0.8) / 0.2; v.x = H.x + S * (30 - 30 * q); v.action.pose = uiFlyPose(S * q);
    }
  } else if (st.style === 'spinChain') {                     // SPINNING BACK ELBOW - BACKFIST - ROUNDHOUSE, each from a new side
    const n = Math.min(2, Math.floor(k / 0.33)), side = n === 1 ? -S : S;
    blink('sc' + i + '_' + n);
    f.x = H.x - side * 50; f.y = H.y + 4; f.face = side;
    const q = (k - n * 0.33) / 0.33;
    const P = [ { lean: -0.1, bob: -6, legA: [0.6, 0.4], legB: [-0.5, 0.3], armA: [-0.4, -2.4], armB: [0.4, -1.8], spin: side * Math.PI * 2 * Math.min(1, q * 2) },   // the elbow, spun into
                { lean: 0.2, bob: -6, legA: [0.8, 0.5], legB: [-0.6, 0.2], armA: [1.6, -0.2], armB: [0.5, -1.6] },                                                    // backfist
                { lean: -0.45, bob: 0, legA: [2.0, 0.1], legB: [-0.3, 0.2], armA: [-0.8, -0.6], armB: [0.8, -0.8] } ][n];                                             // roundhouse
    a.pose = { ...pose(P), raw: true };
    if (q > 0.45) hit('sch' + i + '_' + n, n === 2 ? big * 1.3 : big * 0.8, H.x - side * 8, H.y - (n === 2 ? 70 : 55), n !== 1);
    v.x = H.x + side * (q > 0.45 ? 12 : 0); v.action.pose = uiHurtPose(n * 0.4);
  } else if (st.style === 'uppercuts') {                     // RISING UPPERCUTS lift them... then a HAMMER FIST
    if (k < 0.7) {
      const n = Math.floor(k / 0.175), side = n % 2 ? -S : S;
      blink('uc' + i + '_' + n);
      const lift = Math.min(1, k / 0.7) * 110;
      v.y = H.y - lift; v.action.pose = uiFlyPose(-side * 0.4);
      f.x = H.x - side * 40; f.y = v.y + 30; f.face = side;
      a.pose = uiStrike({ lean: -0.2, bob: -4, legA: [0.8, 1.2], legB: [0.3, 0.9], armA: [2.7, 0.1], armB: [0.4, -1.6] });
      hit('ucH' + i + '_' + n, big * 0.7, H.x, v.y - 60, n === 3);
    } else {
      const q = (k - 0.7) / 0.3;
      blink('uc4' + i);
      f.x = H.x + S * 10; f.y = H.y - 110 - 50; f.face = -S;
      a.pose = uiStrike({ lean: 0.5, bob: 0, legA: [0.8, 1.4], legB: [0.3, 1.0], armA: q < 0.3 ? [3.0, 0.2] : [1.0, 0.1], armB: q < 0.3 ? [2.8, 0.3] : [0.9, 0.2] });   // both fists clasped... and down
      if (q >= 0.3) { hit('uc5' + i, big * 1.4, H.x, H.y - 160, true); v.y = lerp(H.y - 110, H.y, Math.min(1, (q - 0.3) / 0.4)); v.action.pose = uiFlyPose(Math.PI * 0.5); }
      else v.y = H.y - 110;
    }
  }
  a.cam = { x: (f.x + v.x) / 2, y: Math.min(f.y, v.y) - 70, z: st.style === 'airPunch' ? 1.2 : 1.4, speed: 5 };
}

function uiBuildChain(cx, gy, t0, t1) {
  const fixed = UI_CHAIN.reduce((s, st) => s + (st.type === 'combo' ? 0 : st.dur), 0);
  const comboBase = UI_CHAIN.reduce((s, st) => s + (st.type === 'combo' ? st.dur : 0), 0);
  const stretch = Math.max(0.5, (t1 - t0 - fixed) / comboBase);
  let t = t0, pos = { x: cx - 80, y: gy - 40 };
  return UI_CHAIN.map(st => {
    const dur = st.type === 'combo' ? st.dur * stretch : st.dur;
    const step = { ...st, t0: t, t1: t + dur, from: { ...pos } };
    if (st.to) step.to = { x: cx + st.to[0], y: gy + st.to[1] };
    if (st.type === 'combo') step.from = { x: pos.x, y: Math.min(pos.y, gy - (st.low ? 45 : 40)) };
    if (step.to) pos = { x: step.to.x, y: st.type === 'slam' || st.type === 'grab' ? gy - 45 : step.to.y };
    t += dur;
    return step;
  });
}
// the cutscene's beam (drawn in the world, over the fighters) and the ki ball charging in his hand
function drawUiKame(f) {
  const a = f.action; if (!a || a.type !== 'uiTransform') return;
  const col = kiColor(f), hx = f.x + f.face * 34, hy = f.y - 62;
  if (a.charge > 0) {
    const r = 6 + 18 * a.charge + Math.sin(performance.now() / 40) * 2;
    ctx.save(); ctx.globalAlpha = 0.5; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(hx, hy, r * 1.6, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(hx, hy, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  if (a.beam) {
    const B = a.beam, ang = Math.atan2(B.y1 - B.y0, B.x1 - B.x0), len = Math.hypot(B.x1 - B.x0, B.y1 - B.y0), th = 46 + Math.sin(performance.now() / 30) * 4;
    ctx.save(); ctx.translate(B.x0, B.y0); ctx.rotate(ang);
    ctx.globalAlpha = 0.45; ctx.fillStyle = col; ctx.fillRect(0, -th * 0.75, len, th * 1.5);
    ctx.globalAlpha = 0.9; ctx.fillRect(0, -th / 2, len, th);
    ctx.globalAlpha = 1; ctx.fillStyle = '#ffffff'; ctx.fillRect(0, -th * 0.22, len, th * 0.44);
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, th * 0.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, th * 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}
// OFF-SCREEN BUBBLE (screen space): when someone's off the edge of the screen, a round window at the edge shows THEM, ringed
// in their colour, with an arrow pointing the way they are. The further out they are, the smaller it gets - and near a KO
// line the ring flashes red.
function drawOffscreenBubble(f, wx, wy) {
  const out = Math.max(-wx, wx - W, -wy, wy - H, 0);                     // (how far off the screen they are, in pixels)
  const R = clamp(36 - out * 0.035, 20, 36), m = R + 14;
  const bx = clamp(wx, m, W - m), by = clamp(wy, m, H - m);
  const ang = Math.atan2(wy - by, wx - bx);
  const danger = f.x < BLAST.left + 160 || f.x > BLAST.right - 160 || f.y > BLAST.bottom - 200 || f.y < BLAST.top + 160;
  const ring = danger && Math.floor(time * 8) % 2 ? '#ff3a2a' : (sketch ? inkOf(f) : f.color);
  const c = sctx;
  c.save();
  c.fillStyle = ring; c.beginPath();                                       // the ARROW, pointing at them
  c.moveTo(bx + Math.cos(ang) * (R + 14), by + Math.sin(ang) * (R + 14));
  c.lineTo(bx + Math.cos(ang + 0.42) * (R + 3), by + Math.sin(ang + 0.42) * (R + 3));
  c.lineTo(bx + Math.cos(ang - 0.42) * (R + 3), by + Math.sin(ang - 0.42) * (R + 3)); c.closePath(); c.fill();
  c.fillStyle = 'rgba(214,232,250,0.92)'; c.beginPath(); c.arc(bx, by, R, 0, Math.PI * 2); c.fill();   // the window...
  c.save(); c.beginPath(); c.arc(bx, by, R - 2, 0, Math.PI * 2); c.clip();
  const kc = ctx; ctx = c;                                                 // ...with THEM in it
  try { const k = (R * 1.5) / Math.max(90, f.h || 110); ctx.translate(bx, by); ctx.scale(k, k); ctx.translate(-f.x, -(f.y - (f.h || 110) / 2)); drawFighter(f); } catch (e) {}
  ctx = kc; c.restore();
  c.lineWidth = 4; c.strokeStyle = ring; c.beginPath(); c.arc(bx, by, R, 0, Math.PI * 2); c.stroke();
  c.lineWidth = 1.5; c.strokeStyle = '#0e0c0c'; c.beginPath(); c.arc(bx, by, R + 2.5, 0, Math.PI * 2); c.stroke();
  c.restore();
}
// the speech bubble (screen space)
function drawUiBubble() {
  for (const f of fighters) {
    const a = f.action;
    if (!a || a.type !== 'uiTransform' || !a.bubble) continue;
    const p = toScreen(f.x, f.y - 150), w = 300, h = 34, x = clamp(p.x - w / 2, 10, W - w - 10), y = Math.max(60, p.y - h);
    sctx.fillStyle = '#ffffff'; sctx.strokeStyle = '#000000'; sctx.lineWidth = 3;
    sctx.beginPath(); sctx.rect(x, y, w, h); sctx.fill(); sctx.stroke();
    sctx.beginPath(); sctx.moveTo(clamp(p.x, x + 20, x + w - 20) - 8, y + h); sctx.lineTo(clamp(p.x, x + 20, x + w - 20), y + h + 14); sctx.lineTo(clamp(p.x, x + 20, x + w - 20) + 8, y + h); sctx.closePath(); sctx.fill();
    fitFont(sctx, a.bubble, w - 20, pixelMode ? 10 : 19, s => pixelMode ? `${s}px ${FONT}` : sketch ? `${s}px "Patrick Hand", cursive` : `${s}px ${MARKER_FONT}`);   // (dark ink, no outline)
    sctx.textAlign = 'center'; sctx.fillStyle = '#111111'; sctx.fillText(a.bubble, x + w / 2, y + 24);
  }
}
// SAGE MODE (Colbalias transformed): he SENSES the hit coming and slips it - once, then it needs SAGE.cd seconds to come
// back (Ultra Instinct dodges everything while he has dots; this is one every 5 seconds - and it costs no dots)
const SAGE = { cd: 5, dist: 90, invuln: 0.3, color: '#ff9a2a', eye: '#ffd23f' };
function sageAutoDodge(t, hx) {
  if (!t.transformed || !t.look || !t.look.sage || t.minion || t.respawnTimer > 0 || (t.sageCD || 0) > 0) return false;
  t.sageCD = SAGE.cd;
  const away = Math.sign(t.x - (hx ?? t.x)) || -t.face;
  ghosts.push({ fig: figureOf(t), life: 0.3, max: 0.3, color: SAGE.color });
  t.x += away * SAGE.dist;
  if (t.ground && !t.onPlatform) t.x = clamp(t.x, STAGE.x + 12, STAGE.x + STAGE.w - 12);
  t.invuln = Math.max(t.invuln || 0, SAGE.invuln);
  t.dodgedFlash = 0.35;
  if (t.action && t.action.type !== 'attack') t.action = null;
  burst(t.x, t.y - 55, [SAGE.color, SAGE.eye, '#ffffff'], 14, 0, Math.PI, 320, { grav: 0 });
  painTexts.push({ x: t.x, y: t.y - 140, t: 0.6, max: 0.6, text: 'SAGE DODGE', big: false });
  sfx.vanish(0.6);
  return true;
}
// (ready: orange sage chakra drifting up off him)
function drawSageWisps(p) {
  if (Math.random() < 0.35) particles.push({ x: p.x + (Math.random() - 0.5) * 44, y: p.y - 10 - Math.random() * 80, vx: (Math.random() - 0.5) * 30, vy: -90 - Math.random() * 80,
                                             life: 0.4, max: 0.4, size: 2, color: Math.random() < 0.5 ? SAGE.eye : SAGE.color, type: 'bit', grav: 0 });
}
// AUTO DODGE: called when a hit is about to land on him. Returns true if his body dodged it on its own.
function uiAutoDodge(t, hx) {
  if (!t.ui || !t.transformed || t.minion || t.respawnTimer > 0) return false;
  if (t.action && t.action.type === 'uiTransform') return false;
  if (t.dodgeCount >= airDodgeMax(t)) return false;           // out of Z vanish dots: he can be hit
  t.dodgeCount = Math.min(airDodgeMax(t) + FATIGUE_MAX, t.dodgeCount + 1); t.dodgeRecover = DODGE_RECOVER;
  const away = Math.sign(t.x - (hx ?? t.x)) || -t.face;
  ghosts.push({ fig: figureOf(t), life: 0.3, max: 0.3, color: UI.color });
  t.x += away * UI.dodgeDist;
  if (t.ground && !t.onPlatform) t.x = clamp(t.x, STAGE.x + 12, STAGE.x + STAGE.w - 12);
  t.invuln = Math.max(t.invuln || 0, UI.dodgeInvuln);
  t.dodgedFlash = 0.35;
  if (t.action && t.action.type !== 'attack') t.action = null;
  burst(t.x, t.y - 55, ['#ffffff', UI.glow], 12, 0, Math.PI, 300, { grav: 0 });
  painTexts.push({ x: t.x, y: t.y - 140, t: 0.6, max: 0.6, text: 'AUTO DODGE', big: false });
  uiNote();
  return true;
}
// the white wisps and sparks that hang round him while he's in it
function drawUiWisps(p) {
  if (Math.random() < 0.6) particles.push({ x: p.x + (Math.random() - 0.5) * 50, y: p.y - 10 - Math.random() * 90, vx: (Math.random() - 0.5) * 40, vy: -120 - Math.random() * 100,
                                             life: 0.4, max: 0.4, size: 2, color: Math.random() < 0.5 ? '#ffffff' : UI.glow, type: 'bit', grav: 0 });
}

function breakShield(f) {
  f.shielding = false;
  f.shieldHP = 0;
  f.vy = -1100;
  f.ground = false;
  f.y -= 2;
  f.action = { type: 'dizzy', t: 0, dur: SHIELD_BREAK_STUN };
  burst(f.x, f.y - 40, ['#a8ecff', '#ffffff', '#b4b4bb'], 40, Math.PI / 2, Math.PI, 600, { grav: 900 });
  shake = 12;
}

