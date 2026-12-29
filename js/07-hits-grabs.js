// ---------------- Hits ----------------
// (The AI only lands some of its perfect blocks, depending on difficulty - otherwise it would counter everything.)
const parryRoll = t => t.controller !== 'dummy' ||
  Math.random() < (t.arcadeBoss && ARCADE_BOSS.ai === 'BOSS' ? 1 : (t.look && t.look.demonMeter && !t.minion) ? 0.97 : ({ EASY: 0.1, NORMAL: 0.3, HARD: 0.55, MASTER: 0.7, IMPOSSIBLE: 0.97 }[(t.cpuLevel || DUMMY_MODES[dummyMode]).slice(3)] ?? 0.3));   // (Colbalias: his parry reflex already decided - see COLB_PARRY)
// Returns true if the hit "connected" (hit or got blocked), false if it whiffed on a dodge.
// src = { fighter } for melee hits, { shot } for projectiles (used for perfect-block counters/reflects).
// COLTEN TRANSFORMED: a SHIELD floats behind him and blocks every hit from BEHIND - shots included. You have to face him
// to beat him. (Ultimates and comebacks still get through it.)
const COLTEN_SHIELD = { on: false, back: 44, size: 1.3 };
function coltenBackShield(t, h, hx, src) {
  if (!COLTEN_SHIELD.on) return false;                                        // (CUT - he doesn't get the back shield any more)
  if (t.char !== 'COLTEN' || !t.transformed || t.minion || h.ultHit || h.ultFinal || ultHitCtx) return false;
  const by = src.fighter || src.by || (src.shot && src.shot.owner);
  const sx = src.shot ? src.shot.x : by ? by.x : hx;
  if (sx === undefined || (sx - t.x) * t.face > -8) return false;           // (from in front: it gets through)
  t.bsFlash = 0.35; t.blockedFlash = 0.2;
  const sc = (figureOf(t).look.scale || 1), px = t.x - t.face * COLTEN_SHIELD.back * sc, py = t.y - 62 * sc;
  burst(px, py, ['#ffffff', '#e8c64a', '#cfd8e6'], 12, t.face > 0 ? Math.PI : 0, 0.9, 420, { grav: 300 }); sfx.block();
  if (!(t.bsTextT > 0)) { painTexts.push({ x: px, y: py - 50, t: 0.5, max: 0.5, text: 'BLOCKED', big: false }); t.bsTextT = 0.5; }
  return true;
}
function applyHit(t, h, dirSign, mult, hx, hy, src = {}) {
  if (t.respawnTimer > 0) return false;
  if (coltenBackShield(t, h, hx, src)) return true;
  { const by = src.fighter || src.by || (src.shot && src.shot.owner), k = by && CHAR_DMG[by.char];   // (per-fighter DAMAGE trims - knockback untouched)
    if (k && h.dmg) h = { ...h, dmg: h.dmg * k };
    if (h.dmg && by && by.char === 'OLDMAN' && by.transformed && !by.minion && t !== by) h = { ...h, dmg: h.dmg * OM_MAX.dmg };   // (THE OLD MAN at MAX POWER: +20% damage)
    if (h.dmg && by && by.char === 'FLAMEKING' && t !== by) h = { ...h, dmg: h.dmg * fkRage(by) * fkSelfPow(by) };   // (+ the BURN STACKS on him)   // (FLAME KING's BURNING RAGE)
    if (by && by.char === 'FLAMEKING' && t !== by && by.transformed && !by.minion && h.dmg && !allies(by, t)) fkTfIgnite(t, by);   // (TRANSFORMED: his fire sets them BURNING)
    if (h.dmg && !src.shot && coltenAxe(by) && by.action && by.action.type === 'attack' && moveUsesScythe(by.action.move) && !by.action.move.bolter) h = { ...h, dmg: h.dmg * AXE.dmg };   // (COLTEN's POWER AXE: a lot less damage)
    if (h.dmg && !src.shot && coltenSaw(by) && by.action && by.action.type === 'attack' && moveUsesScythe(by.action.move) && !by.action.move.bolter) h = { ...h, dmg: h.dmg * SAW.dmg };   // (the CHAINSWORD's own damage)
    // COLBALIAS'S CLONES during his 100-Type Guanyin: their hits only CHIP - no hitstun, no knockback (the Guanyin's targets
    // have to stay free to move and PERFECT BLOCK its beam - the clones can't lock them down for it)
    if (guanyinClone(by) && t !== by.owner) {
      if (isIntangible(t)) { t.dodgedFlash = 0.35; return false; }
      t.damage += h.dmg * mult; t.hitFlash = 0.08; if (!t.transformed) t.ult = Math.min(ULT_MAX, (t.ult || 0) + h.dmg * mult * ULT_GAIN);
      burst(hx ?? t.x, hy ?? t.y - 55, ['#ffffff', '#ff4a4a'], 5, 0, Math.PI, 260, { grav: 0 }); sfx.hit(0.3);
      return true;
    } }
  if (t.action && (t.action.type === 'cruelSun' || (t.action.type === 'attack' && t.action.move && t.action.move.finalExp))) {   // Lance's FINAL EXPLOSION / Colten's SUN: HYPER ARMOR - he takes the damage, nothing else
    t.damage += h.dmg * mult; t.hitFlash = 0.08; shake = Math.max(shake, 4);
    burst(hx, hy, ['#ffffff', '#ffe066'], 6, 0, Math.PI, 300, { grav: 0 }); sfx.block();
    return true;
  }
  if (isIntangible(t)) { t.dodgedFlash = 0.35; return false; }
  if (hOrbUp(t) && !h.ultHit && !h.ultFinal && !ultHitCtx) {            // HUNTER'S GIGANTIC BARRIER: it breaks on the barrier
    burst(hx ?? t.x, hy ?? t.y - 50, ['#4dff6a', '#ffffff'], 10, 0, Math.PI, 360, { grav: 0 }); sfx.block(); t.blockedFlash = 0.3;
    return true;
  }
  { const by = src.fighter || src.by || (src.shot && src.shot.owner); if (by && by !== t) { t.lastHitBy = by; t.lastHitAt = time; } }   // (who hit them last - a COMEBACK goes after them; the end screen's KO list)   // (who hit them last - a COMEBACK goes after them)
  if (uiAutoDodge(t, hx)) return false;                    // Lance in ULTRA INSTINCT: his body dodges it on its own (spends a Z vanish dot)
  if (sageAutoDodge(t, hx)) return false;                  // Colbalias in SAGE MODE: one auto dodge every 5 seconds
  if (hailiePhaseDodge(t, hx)) return false;               // Hailie, TRANSFORMED: 3 automatic phase-outs
  if (omWeave(t, src, hx)) return false;                   // THE OLD MAN's Weave Counter
  if (coltenCounter(t, src, hx)) return true;              // COLTEN's Iron Counter (stopped - and maybe GRABBED)
  const dmg = h.dmg * mult;

  // PERFECT BLOCK: shield went up just as the hit arrived
  // (The AI only lands some of its perfect blocks, depending on difficulty - otherwise it would counter everything.)
  if (t.shielding && t.shieldAge <= PARRY_WINDOW && parryRoll(t)) {
    perfectBlock(t, src, hx, hy);
    return true;
  }

  if (t.shielding) {
    t.shieldHP -= h.shieldDmg !== undefined ? h.shieldDmg : dmg * SHIELD_DMG_MULT;   // (Colten's .50 cal: a flat chunk - two rounds break it)
    t.vx += dirSign * (120 + dmg * 14);
    t.blockedFlash = 0.35;
    sfx.block();
    burst(hx, hy, ['#a8ecff', '#ffffff'], 6 + dmg, 0, Math.PI, 350, { grav: 300 });
    hitstop = Math.max(hitstop, 0.03 + dmg * 0.002);
    shake = Math.max(shake, 3);
    if (t.shieldHP <= 0) breakShield(t);
    return true;
  }
  if (t.look && t.look.hype) t.hypeStreak = 0;                  // (Captain Heel got HIT: his hit streak's over)

  const hArm = hunterFormArmor(t) && !h.ultFinal && !h.ultHit && !h.burnThrough &&   // HUNTER (Legendary / Legendary 3): an ARMOR charge soaks it
               !(t.char === 'COLTEN' && t.damage >= COLTEN_ARMOR.maxPct);   // (COLTEN's armor gives out once he's at 100%+ - he can't tank KO hits forever)
  const fkArmorBurn = (() => { const by = src.fighter || src.by || (src.shot && src.shot.owner); return !!(by && by !== t && by.char === 'FLAMEKING'); })();   // (FLAME KING's fire eats armor faster)
  if (hArm) { t.hArmor -= fkArmorBurn ? 2 : 1; if (t.hArmor < 0) t.hArmor = 0; t.hArmorT = 0; }   // (his fire burns away an EXTRA charge)
  knock(t, hArm ? { ...h, hArmorSoak: true } : h, dirSign, mult, hx, hy, src);
  godSpeedZap(src.fighter || src.by || (src.shot && src.shot.owner), t, h, hx, hy);   // Colby in GOD SPEED: + lightning damage
  return true;
}

// Damage + launch. Used by attacks and by throws (throws skip shields, dodges and perfect blocks).
function knock(t, h, dirSign, mult, hx, hy, src = {}) {
  if (t.phaseT > 0) return;                                       // (Hailie incorporeal: nothing lands)
  if (typeof ult !== 'undefined' && ult && ult.user && ult.user !== t) { t.lastHitBy = ult.user; t.lastHitAt = time; }   // (an ultimate's launch: its user knocked them out)
  else if (ultHitCtx) { const u = fighters.find(o => o !== t && o.action && (o.action.victim === t || o.action.v === t)); if (u) { t.lastHitBy = u; t.lastHitAt = time; } }   // (a character's own ultimate scene)
  { const g = t.action && (t.action.holder || t.action.by || t.action.opBy); if (g && g !== t && fighters.includes(g)) { t.lastHitBy = g; t.lastHitAt = time; } }   // (a THROW / whip: whoever threw them)
  let dmg = h.dmg * mult * (t.kaioken ? KAIOKEN.taken : 1) * (t.arcadeBoss ? ARCADE_BOSS.taken : 1);    // Kaioken: takes 7% more per hit (the ARCADE BOSS: less)
  if (unstoppable(t)) {                                           // TRANSFORMING / THE SUN: the damage - nothing else (no knockback, none stored)
    const tfCut = TF_HITTABLE.includes(t.action.type);            // (in a TRANSFORMATION CUTSCENE - no control of yourself: HALF damage)
    if (tfCut) dmg = dmg * TF_CUT_DMG;
    t.damage += dmg; t.hitFlash = 0.1; shake = Math.max(shake, 4); hitstop = Math.max(hitstop, 0.04);
    if (!t.transformed && !h.ultHit && !h.ultFinal) t.ult = Math.min(ULT_MAX, (t.ult || 0) + dmg * ULT_GAIN * 0.5);
    burst(hx ?? t.x, hy ?? t.y - 55, ['#ffffff', '#ffd23f'], 8, 0, Math.PI, 320, { grav: 0 }); sfx.hit(0.5);
    return;
  }
  // Colbalias hit WHILE charging his Hellfire Shot: the charge is lost
  if (t.action && t.action.type === 'attack' && t.action.charging && t.action.move.chargeShot && t.cshot > 0) {
    painTexts.push({ x: t.x, y: t.y - 130, t: 0.5, max: 0.5, text: 'CHARGE LOST', big: false });
    burst(t.x + t.face * 22, t.y - 62, ['#3a0000', '#6e6e78'], 12, 0, Math.PI, 250, { grav: 0 });
    t.cshot = 0;
  }
  // REVENGE (Aiden's down K): hit him during the counter window = he takes NO damage and pays you back
  if (t.action && t.action.type === 'attack' && t.action.move.revengeCounter && t.action.phase === 'active' && !h.ultFinal && !h.noStop) {
    triggerRevenge(t, h, dirSign, dmg, hx, hy);
    return true;
  }
  t.damage += dmg;
  { const by = src.fighter || src.by || (src.shot && src.shot.owner);   // FLAME KING's hits leave a BURN STACK (his own explosions on him too)
    if (by && by.char === 'FLAMEKING' && dmg > 0 && (t === by || !allies(by, t))) addFkStack(t); }
  if (t.minion) t.hitsTaken = (t.hitsTaken || 0) + 1;            // (Colbalias's clones burst on their CLONE.hits-th hit)
  // CLONE LINK: whatever damage ANY of Colbalias's clones takes (summoned or J-string) goes back to him - at CLONE.link (half)
  if (t.minion && !t.scyClone && t.owner && !t.owner.out && t.owner.respawnTimer <= 0 && dmg > 0) {   // (COLBY's scythe clone: he feels none of it)
    const o = t.owner;
    o.damage += dmg * cloneLink(o); o.hitFlash = Math.max(o.hitFlash || 0, 0.08);   // (he feels it - but only half of it)
    burst(o.x, o.y - 55, ['#ff1a1a', '#3a0000', '#ffffff'], 6, 0, Math.PI, 220, { grav: 0 });
  }
  if (!t.transformed && !h.ultFinal && !h.ultHit && !beingUlted(t)) t.ult = Math.min(ULT_MAX, (t.ult || 0) + dmg * ULT_GAIN);   // getting hit charges your ultimate (not while transformed, and not from an ULTIMATE)
  // SUPER ARMOR (Colby's 7-hit string): he takes the damage but can't be knocked out of it
  // (HUNTER: his hyper armor only soaks TWO hits per move - the third one gets through. His ultimates keep full armor.)
  const hArmorOut = !h.burnThrough && t.look && t.look.rage && t.action && t.action.type === 'attack' && t.action.move.armor && !t.action.move.hunterUlt &&
                    (t.action.armorHits || 0) >= HUNTER_ARMOR_HITS;
  if (hArmorOut && !t.action.armorBroke) { t.action.armorBroke = true; painTexts.push({ x: t.x, y: t.y - 150, t: 0.6, max: 0.6, text: 'ARMOR BREAK!', big: false }); burst(t.x, t.y - 60, ['#ffffff', '#7fd8ff'], 14, 0, Math.PI, 420, { grav: 200 }); }
  if (!hArmorOut && !h.burnThrough && t.action && t.action.type === 'attack' && t.action.move.armor && (t.action.phase !== 'end' || t.action.hit.size > 0)) {
    const fkBy = src.fighter || src.by || (src.shot && src.shot.owner), fkArmorBurn = !!(fkBy && fkBy !== t && fkBy.char === 'FLAMEKING');
    t.action.armorHits = (t.action.armorHits || 0) + (fkArmorBurn ? 2 : 1);   // (FLAME KING's fire counts double: a move's armor only soaks ONE of his hits)
    t.hitFlash = 0.08; shake = Math.max(shake, 4); hitstop = Math.max(hitstop, 0.04);
    burst(hx, hy, ['#ffffff', '#7fd8ff'], 6, 0, Math.PI, 300, { grav: 0 });
    sfx.block();
    return true;
  }
  if (h.hArmorSoak) {                                              // (soaked by Hunter's form armor: the damage counts - he doesn't budge)
    t.hitFlash = 0.1; shake = Math.max(shake, 6); hitstop = Math.max(hitstop, 0.05);
    burst(hx, hy, ['#86e63c', '#ffffff', '#4dff6a'], 12, 0, Math.PI, 380, { grav: 0 }); ring(t.x, t.y - 55);
    painTexts.push({ x: t.x, y: t.y - 150, t: 0.5, max: 0.5, text: 'ARMOR!', big: false });
    sfx.block();
    return true;
  }
  if (rollCrit(t, h)) return critKO(t, h, dirSign, dmg, hx, hy);
  // Knockback gets a little extra kick from medium percents up (watch your % - it gets dangerous)
  const ramp = 1 + KB_RAMP * clamp((t.damage - KB_RAMP_FROM) / 100, 0, KB_RAMP_CAP);
  // ULTIMATE FINISHERS launch MUCH harder (ultimates are hard to land - landing one should be an event).
  // The launch also barely shrinks with leftover meter: a late ult still sends them flying (its damage still scales).
  const kbMult = h.ultFinal ? ULT_KB.power * (ULT_KB.minMeter + (1 - ULT_KB.minMeter) * mult) : mult;
  let speed = (h.base + h.growth * t.damage) * kbMult * ramp / (t.stats.weight * hypeWeight(t)) * (t.arcadeBoss ? ARCADE_BOSS.kb : 1);   // heavier = flies less (Aiden: lighter at low HYPE)
  // GLASS JAW (Colbalias - he's broken, so this is his price): the MOST base knockback in the game when he's hit
  if (t.look && t.look.glassJaw && !t.minion && speed > 0 && !h.noGlassJaw) speed = speed * GLASS_JAW.mult + GLASS_JAW.add;
  if (t.jarred) { const ja = h.angle * Math.PI / 180; jarHit(t, Math.cos(ja) * speed * dirSign, -Math.sin(ja) * speed, hx, hy, dmg); return true; }   // (SEALED IN THE OLD MAN'S JAR: the knockback is stored - see jarHit)   // (noGlassJaw: Colten's One Punch - the same KO point for everyone)
  // COLTEN'S AURA ARMOR (transformed): a bit less knockback, and ULTRA ARMOR - anything that wouldn't launch
  // him hard doesn't even make him flinch (the damage still counts)
  if (t.transformed && t.look && t.look.auraArmor && !h.ultFinal && !h.burnThrough) {
    speed *= AURA_ARMOR.kb;
    if (speed < AURA_ARMOR.threshold) {
      t.hitFlash = 0.08; shake = Math.max(shake, 4); hitstop = Math.max(hitstop, 0.05);
      burst(hx, hy, [AURA_ARMOR.color, '#ffffff'], 10, 0, Math.PI, 340, { grav: 0 });
      sfx.block();
      return true;
    }
  }
  // X-RAY: a really big hit shows their skeleton and which bone just broke (Mortal Kombat style)
  if (h.noXray) { /* its own scene has already shown it (God of Combat) */ }
  else if (h.xray || h.ultFinal) startXray(t, h.xray || 'RIBS', hx, hy, true);
  else if (!h.noStop && speed >= XRAY.speed) startXray(t, boneFromHit(t, hy), hx, hy, false);
  const ang = h.angle * Math.PI / 180;
  // FROZEN IN TIME (Colby's Time Stop): the damage lands now, but the knockback piles up and is all
  // released at once when time starts again
  if (t.action && t.action.type === 'timeStop') {
    // (the DAMAGE stacks - the KNOCKBACK doesn't: when time starts again they fly from the hardest single hit only - which
    //  still grows with all that damage they've piled up)
    const kx = Math.cos(ang) * speed * dirSign, ky = -Math.sin(ang) * speed;
    if (!t.action.noKb && Math.hypot(kx, ky) > Math.hypot(t.action.svx, t.action.svy)) { t.action.svx = kx; t.action.svy = ky; }   // (COLBY's Time Stop: none stored at all - damage only)
    t.action.hits++;
    t.hitFlash = 0.1;
    hitstop = Math.max(hitstop, 0.05); shake = Math.max(shake, 5);
    hitBits(t, hx, hy, dirSign, ang, speed * 0.5, dmg);
    sfx.hit(0.5);
    return true;
  }
  t.vx = Math.cos(ang) * speed * dirSign;
  t.vy = -Math.sin(ang) * speed;
  if (t.ground && t.vy > 0) t.vy = -t.vy * 0.5;            // spiked on the ground = pop up
  if (t.vy < 0) { t.ground = false; t.y -= 2; }
  if (Math.abs(t.vx) > 1) t.face = -Math.sign(t.vx);
  Object.assign(t, { squat: 0, flip: 0, airDodges: AIR_DODGES, airJumps: AIR_JUMPS, upSpecialUsed: false, halo: 0, slide: 0, comboTimer: 0, flyUsed: false, corkAir: false });
  if (t.fkBurn && (speed >= FK_BOLT.breakAt || h.ultFinal || h.ultHit || ultHitCtx)) fkFree(t);   // (a HARD enough hit - or any ultimate - knocks them out of Flame King's fire)
  t.action = { type: 'hitstun', t: 0, dur: HITSTUN_BASE + speed * HITSTUN_PER_SPEED };
  t.hitFlash = 0.1;
  if (speed >= LAUNCH_SFX_SPEED && !h.noStop) sfx.launch(clamp(speed / 2400, 0.55, 1));   // sent flying: the launch sound
  if (!h.noStop) {                              // tiny rapid hits (ki storm, beam ticks) don't freeze the game
    hitstop = Math.max(hitstop, Math.min(0.2, 0.045 + dmg * 0.004 * mult));
    shake = Math.max(shake, Math.min(20, 3 + speed * 0.007));
  } else shake = Math.max(shake, 2);
  hitBits(t, hx, hy, dirSign, ang, speed, dmg);
  sfx.hit(clamp(speed / 1400, 0.1, 1));
  if (typeof spackHit === 'function') spackHit(src.fighter || src.by, h, src, clamp(speed / 1400, 0.1, 1));   // SEVON's sword / FLAME KING's fire (see 30-sound-pack.js)
  if (h.ultFinal) {                             // the ult's last hit: make it an EVENT
    hitstop = Math.max(hitstop, 0.26); shake = Math.max(shake, 30); camPunch = 1; sfx.huge();
    startSlowmo(0.45);
    impactFrame = Math.max(impactFrame, 0.12); impactAt = { x: hx, y: hy, ang, all: true, focus: true, invert: true };
    particles.push({ x: hx, y: hy, vx: 0, vy: 0, life: 0.2, max: 0.2, r: 40, type: 'impact', rot: Math.random() * Math.PI });
    sfx.clash(true);
  }
  return true;
}
// Ultimate finishers: power = how much harder they launch; minMeter = the launch at an almost-empty meter
// (as a share of a full-meter launch)
const ULT_KB = { power: 1.45, minMeter: 0.8 };

// ---------------- SLOW MOTION ON BIG HITS ----------------
// Real-time seconds of slow motion left (some moves, like Colby's Heaven Splitter, trigger it when they land)
let slowmo = 0;
const SLOWMO_HIT_SCALE = 0.2;          // game speed during it
function startSlowmo(sec) { if (partyMatch() && !matchOver) return; slowmo = Math.max(slowmo, sec); }   // (more than a 1v1: only for GAME!)

// ---------------- X-RAY BONE BREAKS (Mortal Kombat style) ----------------
// On a really big hit the world goes dark, the victim turns see-through, and you see their skeleton -
// with the bone that just broke flashing red, cracking and splitting apart, plus a label ("RIBS BROKEN!").
// Triggers: any hit that launches harder than XRAY.speed (with a cooldown so it stays special), and
// always on certain finishers (Colby's uppercut = JAW, Broly Slam final = SPINE, ultimate finals = RIBS).
const XRAY = { speed: 1650, dur: 0.95, cooldown: 5 };
const BONE_LABEL = { SKULL: 'SKULL FRACTURED!', JAW: 'JAW SHATTERED!', SPINE: 'SPINE CRACKED!', RIBS: 'RIBS BROKEN!',
                     ARM: 'ARM SNAPPED!', LEG: 'LEG SNAPPED!', PELVIS: 'PELVIS CRUSHED!' };
let xray = null, lastXray = -1e9;
function boneFromHit(t, hy) {
  const up = clamp((t.y - hy) / t.h, 0, 1.2);             // 0 = feet, 1 = top of the head
  const r = Math.random();
  if (up > 0.82) return r < 0.5 ? 'SKULL' : 'JAW';
  if (up > 0.55) return r < 0.7 ? 'RIBS' : 'ARM';
  if (up > 0.35) return r < 0.6 ? 'SPINE' : 'PELVIS';
  return 'LEG';
}
const mzOnStage = () => fighters.some(q => q.action && q.action.type === 'mzUlt');
function startXray(t, bone, hx, hy, forced) {
  if (partyMatch()) return;                               // (more than a 1v1: it would hold everyone up)
  if (mzOnStage()) return;                                // (SEVON'S MEGAZORD: the zoom threw it right off the screen as its sword landed)
  const now = time;                                       // (game time, so both online players agree)
  if (ult && ult.phase === 'flurry') return;
  if (!forced && now - lastXray < XRAY.cooldown) return;
  if (xray && xray.t > 0) return;
  lastXray = now;
  xray = { v: t, bone, t: XRAY.dur, max: XRAY.dur };
  startSlowmo(XRAY.dur);
  burst(hx, hy, ['#ffffff', '#e8f4ff', '#cfd8e6'], 10, 0, Math.PI, 380);   // bone chips
  sfx.hit(1); sfx.slam();
}
// The skeleton, posed exactly like the fighter's body
function drawSkeleton(fig, bone, k) {
  const pz = fig.pose, sq = fig.squash || 0, look0 = fig.look || {}, turnX = pz.turnX !== undefined ? pz.turnX : 1;
  const look = fig.transformed && look0.escanorForm ? escLook(look0) : look0;
  let f = fig.face; if (pz.mirror) f = -f; if (turnX < 0) f = -f;
  ctx.save();
  ctx.translate(snap(fig.x), snap(fig.y));
  { const S = (look.scale || 1) * (fig.sizeMul || 1); if (S !== 1) ctx.scale(S, S); }   // (the same size as the body it's in: Hunter's
  if (turnX !== 1) ctx.scale(Math.max(0.22, Math.abs(turnX)), 1);                      //  rage forms, Aiden, Colten transformed...)
  ctx.scale(1 + sq * 0.5, 1 - sq * 0.5);
  const hipY = -(LEG_UP + LEG_LOW - 1) - pz.bob * LEG_SCALE;
  if (pz.spin) { ctx.translate(0, hipY); ctx.rotate(pz.spin); ctx.translate(0, -hipY); }
  const hip = { x: 0, y: hipY };
  const sh = { x: Math.sin(pz.lean) * TORSO * f, y: hip.y - Math.cos(pz.lean) * TORSO };
  const head = { x: sh.x + Math.sin(pz.lean) * NECK * f, y: sh.y - NECK };
  const seg = (root, [th, bend], l1, l2) => {
    const mid = { x: root.x + Math.sin(th) * l1 * f, y: root.y + Math.cos(th) * l1 };
    const a2 = th - bend;
    return { root, mid, end: { x: mid.x + Math.sin(a2) * l2 * f, y: mid.y + Math.cos(a2) * l2 } };
  };
  const legA = seg(hip, pz.legA, LEG_UP, LEG_LOW), legB = seg(hip, pz.legB, LEG_UP, LEG_LOW);
  const armA = seg(sh, pz.armA, 16, 15), armB = look.oneArm ? null : seg(sh, pz.armB, 16, 15);
  const flash = Math.floor(performance.now() / 70) % 2 === 0;
  const white = '#eef6ff', red = flash ? '#ff2e24' : '#ff8a3c';
  const glow = (x, y, r) => {                                   // red glow around the break
    ctx.save(); ctx.fillStyle = 'rgba(255,40,30,' + (0.28 + (flash ? 0.14 : 0)) + ')';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  };
  // glow first (under the bones), on whichever bone is breaking
  const L1 = (o, [th]) => ({ x: o.x + Math.sin(th) * LEG_UP * 0.5 * f, y: o.y + Math.cos(th) * LEG_UP * 0.5 });
  const gp = { SKULL: { x: head.x, y: head.y - 2 }, JAW: { x: head.x + f * 2, y: head.y + 5 },
               SPINE: { x: (hip.x + sh.x) / 2, y: (hip.y + sh.y) / 2 }, RIBS: { x: lerp(hip.x, sh.x, 0.72), y: lerp(hip.y, sh.y, 0.72) },
               PELVIS: hip, LEG: L1(hip, pz.legA), ARM: { x: sh.x + Math.sin(pz.armA[0]) * 8 * f, y: sh.y + Math.cos(pz.armA[0]) * 8 } }[bone];
  if (gp) { glow(gp.x, gp.y, 13 + k * 5); glow(gp.x, gp.y, 7); }
  const W = pixelMode ? 4 : 3;
  const gap = 2 + k * 6;                                        // broken halves pull apart
  ctx.lineCap = 'round';
  // one bone: a shaft with knobby ends. Broken = red, snapped in the middle with a jagged crack
  function boneLine(a, b, broken) {
    ctx.strokeStyle = broken ? red : white; ctx.fillStyle = ctx.strokeStyle; ctx.lineWidth = broken ? W * 1.5 : W;
    if (!broken) {
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    } else {
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const nx = -(b.y - a.y) / len, ny = (b.x - a.x) / len, ux = (b.x - a.x) / len, uy = (b.y - a.y) / len;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mx - ux * 2 + nx * gap * 0.5, my - uy * 2 + ny * gap * 0.5); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(mx + ux * 2 - nx * gap * 0.5, my + uy * 2 - ny * gap * 0.5); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.lineWidth = 1.5;                                      // crack lines bursting out of the break
      for (let i = 0; i < 4; i++) {
        const s = (i % 2 ? 1 : -1) * (4 + i * 2.5);
        ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx + nx * s + ux * (i - 1.5) * 3, my + ny * s + uy * (i - 1.5) * 3); ctx.stroke();
      }
    }
    ctx.beginPath(); ctx.arc(a.x, a.y, W * 0.8, 0, Math.PI * 2); ctx.arc(b.x, b.y, W * 0.8, 0, Math.PI * 2); ctx.fill();
  }
  // far limbs first
  boneLine(legB.root, legB.mid, false); boneLine(legB.mid, legB.end, false);
  if (armB) { boneLine(armB.root, armB.mid, false); boneLine(armB.mid, armB.end, false); }
  // spine with vertebrae
  boneLine(hip, sh, bone === 'SPINE');
  ctx.fillStyle = bone === 'SPINE' ? red : white;
  for (let i = 1; i < 6; i++) { const q = i / 6; ctx.fillRect(lerp(hip.x, sh.x, q) - W * 0.9, lerp(hip.y, sh.y, q) - 1, W * 1.8, 2); }
  // ribcage: curved ribs off the upper spine
  ctx.strokeStyle = bone === 'RIBS' ? red : white; ctx.lineWidth = W * 0.6;
  for (let i = 0; i < 4; i++) {
    const q = 0.55 + i * 0.12, px = lerp(hip.x, sh.x, q), py = lerp(hip.y, sh.y, q);
    const broke = bone === 'RIBS' && i === 1 ? gap : 0;            // one rib caved in
    ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px + f * 11, py + 1 + broke, px + f * 8, py + 6 + broke); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px - f * 9, py + 1, px - f * 6, py + 6); ctx.stroke();
  }
  // pelvis
  ctx.strokeStyle = bone === 'PELVIS' ? red : white; ctx.lineWidth = W * 0.8;
  ctx.beginPath(); ctx.ellipse(hip.x, hip.y + 1, 8 + (bone === 'PELVIS' ? gap * 0.4 : 0), 4, 0, 0, Math.PI); ctx.stroke();
  // skull + jaw
  ctx.strokeStyle = bone === 'SKULL' ? red : white; ctx.lineWidth = W * 0.8;
  ctx.beginPath(); ctx.arc(head.x, head.y - 1, 9, Math.PI * 0.85, Math.PI * 2.15); ctx.stroke();
  ctx.fillStyle = '#0a1426'; ctx.fillRect(head.x + f * 2, head.y - 3, 4 * f, 3);       // eye socket
  if (bone === 'SKULL') {
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(head.x - f * 2, head.y - 9); ctx.lineTo(head.x - f * (2 - i * 3), head.y - 2 + i * 2); ctx.stroke(); }
  }
  const jd = bone === 'JAW' ? gap * 1.2 : 0;                     // shattered jaw drops away
  ctx.strokeStyle = bone === 'JAW' ? red : white; ctx.lineWidth = W * 0.8;
  ctx.beginPath(); ctx.moveTo(head.x - f * 5, head.y + 4 + jd); ctx.lineTo(head.x + f * 7, head.y + 5 + jd * 1.4); ctx.stroke();
  if (bone === 'JAW') { ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(head.x + f * 2, head.y + 3); ctx.lineTo(head.x + f * 5, head.y + 6 + jd); ctx.stroke(); }
  // near limbs on top
  boneLine(legA.root, legA.mid, bone === 'LEG'); boneLine(legA.mid, legA.end, false);
  boneLine(armA.root, armA.mid, bone === 'ARM'); boneLine(armA.mid, armA.end, false);
  ctx.restore();
}
function drawXrayWorld() {
  const X = xray, v = X.v;
  if (!v || v.respawnTimer > 0) return;
  const k = clamp(1 - X.t / X.max, 0, 1);
  const vb = viewBounds();
  ctx.save();
  ctx.fillStyle = sketch ? 'rgba(20,20,30,0.45)' : 'rgba(3,8,22,0.66)';          // the world goes dark
  ctx.fillRect(vb.l - 60, vb.t - 60, vb.r - vb.l + 120, vb.b - vb.t + 120);
  const fig = figureOf(v);
  drawFigure(fig, { tint: '#2f6fb8', alpha: 0.38 });                             // see-through body
  drawSkeleton(fig, X.bone, k);
  ctx.restore();
}

// ---------------- KNOCKBACK RAMP + CRITICAL HITS ----------------
// Knockback: +0% up to 60% damage, then +15% more per 100% after that (max +30% at 260%).
const KB_RAMP = 0.15, KB_RAMP_FROM = 60, KB_RAMP_CAP = 2;
// CRIT: any real hit (not tiny rapid hits / weak jabs) has a small random chance to blast them
// straight out of the stage. Rare at low %, less rare at high %.
//   under 180% -> never     180% -> 0.4%     300%+ -> 1.5% per hit
// (crits are a rare surprise, not the way fights end - matches should be long and drawn out)
const CRIT = { from: 180, low: 0.004, high: 0.015, fullAt: 300, speed: 3800, angle: 18 };
// Ultimate finishers: if the victim is over 250%, 70% chance the ult crits them out of the stage
const ULT_CRIT = { over: 250, chance: 0.7 };
let critText = null;
function critChance(t) {
  if (t.damage < CRIT.from) return 0;
  return lerp(CRIT.low, CRIT.high, clamp((t.damage - CRIT.from) / (CRIT.fullAt - CRIT.from), 0, 1));
}
function rollCrit(t, h) {
  if (t.action && t.action.type === 'timeStop') return false;   // frozen in time: no crits (knockback is stored)
  if (h.noLuck) return false;                                     // its KO % is its own - never a lucky one (Colby's God of Combat)
  if (h.koAt && t.damage >= h.koAt) return true;                  // a finisher with a GUARANTEED KO past this % (Colbalias's ult)
  if (h.ultFinal && t.damage > ULT_CRIT.over) return Math.random() < ULT_CRIT.chance;
  if (h.noStop || h.noCrit || h.base < 150) return false;      // rapid ki blasts, beam ticks, light jab hits
  return Math.random() < critChance(t);
}
function critKO(t, h, dirSign, dmg, hx, hy) {
  // Straight out of the stage: a flat, slightly rising launch toward the side blast zone, with no
  // slowdown or gravity until they're gone (see the 'crit' flag in hitstun).
  sfx.huge();
  const dir = dirSign || (t.x < W / 2 ? -1 : 1);
  const ang = CRIT.angle * Math.PI / 180;
  t.vx = Math.cos(ang) * CRIT.speed * dir;
  t.vy = -Math.sin(ang) * CRIT.speed;
  t.ground = false; t.y -= 2; t.face = -dir;
  Object.assign(t, { squat: 0, flip: 0, airJumps: AIR_JUMPS, upSpecialUsed: false, halo: 0, slide: 0, comboTimer: 0, flyUsed: false });
  t.shielding = false;
  t.action = { type: 'hitstun', t: 0, dur: 3, crit: true };
  t.hitFlash = 0.2;
  critText = { x: t.x, y: t.y - 120, t: 1.1 };
  hitstop = Math.max(hitstop, 0.38);                             // big freeze on the crit
  impactFrame = 0.18; impactAt = { x: hx, y: hy, ang, all: true, focus: true, invert: true };
  shake = 24;
  ring(hx, hy);
  burst(hx, hy, ['#ffffff', '#ffd23f', '#ff5a3c'], 50, dir > 0 ? 0 : Math.PI, 0.6, 1100, { grav: 0 });
  hitBits(t, hx, hy, dir, ang, CRIT.speed, Math.max(dmg, 15));
  sfx.clash(true); sfx.hit(1);
  return true;
}

// =====================================================================
//  GRABS & THROWS (universal - every character has them)
//  U = grab. Grabs go THROUGH shields (but whiff on dodges). While holding:
//  ← / → / ↑ / ↓ = back/forward/up/down throw, J = pummel. The grabbed player mashes any button to
//  break free (it takes longer the more damage they have). Hold too long and they slip out.
// =====================================================================
const GRAB = { startup: 0.05, active: 0.1, whiffLag: 0.26, reachX: 62, reachY: -50, reachR: 42 };   // (buffed: faster, and longer + bigger reach - was 0.07 / 0.08 / 0.3, 50 / 34)   // (reach raised a bit: 40/28 -> 50/34. Captain Heel has his own, unchanged)
const HOLD_TIME = 1.6;            // holder must throw within this long or the victim slips free
const THROWS = {
  // growth = how much more they fly per % of damage (raised so throws become kill options at high %)
  forward: { dmg: 8,  base: 430, growth: 6.5, angle: 35 },
  back:    { dmg: 10, base: 460, growth: 7.2, angle: 145 },
  up:      { dmg: 7,  base: 440, growth: 6,   angle: 88 },
  down:    { dmg: 6,  base: 170, growth: 3.2, angle: 82 },   // pops them up close - good for follow-ups
};
const THROW_HITSTUN_BONUS = 0.15;   // thrown players stay stunned this much longer, so you can combo off throws

function startGrab(f) {
  f.dashChain = 0;
  f.grabBuf = 0; f.atkBuf = 0; f.spcBuf = 0; f.squat = 0;
  f.shielding = false;
  const G = { ...GRAB, ...(CHARACTERS[f.char].grab || {}) };              // (some characters grab faster / further)
  f.action = { type: 'grab', t: 0, dur: G.startup + G.active + G.whiffLag, started: time };
}

function stepGrab(f, a, dt) {
  if (f.ground) f.vx = approach(f.vx, 0, FRICTION * dt);
  else f.vx = approach(f.vx, 0, AIR_DRAG * dt);              // AIR GRAB: he keeps drifting (and falling) while he reaches
  const G = { ...GRAB, ...(CHARACTERS[f.char].grab || {}) };              // (four arms = longer, bigger grab)
  if (a.t < G.startup || a.t > G.startup + G.active) return;
  const gx = f.x + G.reachX * f.face, gy = f.y + G.reachY;
  for (const t of fighters) {
    if (t === f || allies(f, t) || t.respawnTimer > 0 || t.halo > 0) continue;
    const ta = t.action;
    if (isIntangible(t) || unstoppable(t) || rockCommitted(t)) continue;  // dodges beat grabs (and Colby's committed ROCK goes through them) (and no grabbing anyone mid-transformation / in THE SUN)
    if (ta && ['grabbed', 'holding', 'clash'].includes(ta.type)) continue;
    // stunned: GRABBABLE in a combo - on the ground any time, in the air once they're past the first 40% of the
    // stun (so a grab can finish a string). Not while they're pinned in place by a move (locked / impaled / crits).
    if (ta && ta.type === 'hitstun' && !a.chainGrab && (ta.locked || ta.impaled || ta.crit || (!t.ground && ta.t < ta.dur * 0.4))) continue;
    if (!circleHitsFighter(gx, gy, G.reachR, t)) continue;
    // Both grabbed at the same moment: hands lock = CLASH (a shoving match), then both spring apart
    if (ta && ta.type === 'grab' && Math.abs((ta.started ?? -9) - (a.started ?? 9)) <= CLASH_WINDOW) {
      startClash(f, t, 'grab', 'grab');
      return;
    }
    // PERFECT BLOCKED: a shield pressed right as the hands arrive stops a grab too (a held shield still doesn't)
    if (t.shielding && t.shieldAge <= PARRY_WINDOW && parryRoll(t)) { perfectBlock(t, { fighter: f }, gx, gy); return; }
    // Caught! (shields don't stop grabs)
    t.shielding = false;
    t.face = -f.face;
    t.action = { type: 'grabbed', t: 0, holder: f, escape: 1.0 + t.damage * 0.015 };   // more % = harder to escape
    f.action = { type: 'holding', t: 0, victim: t, pummelCD: 0 };
    // (COLTEN's weapon steal is on his UP THROW now - see doThrow)
    sfx.grab();
    hitstop = Math.max(hitstop, 0.06);
    shake = Math.max(shake, 4);
    burst(gx, gy, ['#ffffff', '#ffd23f'], 8, 0, Math.PI, 300, { grav: 200 });
    return;
  }
}

function stepHolding(f, a, inp, dt) {
  const v = a.victim;
  f.vx = 0;
  a.pummelCD = Math.max(0, a.pummelCD - dt);
  // Keep the victim held in front (pulled in quickly right after the catch)
  v.x = lerp(v.x, f.x + f.face * 40, Math.min(1, dt * 18)); v.y = f.y; v.vx = 0; v.vy = 0; v.face = -f.face;
  // HUNTER'S CHAIN GRAB: U again = the next link (Arm Breaker > Backbreaker > Giant Swing)
  if (f.look && f.look.chainGrab && !f.minion && f.grabBuf > 0 && a.t >= 0.06 && (a.chain || 0) < H_CHAIN.length) { f.grabBuf = 0; return startHunterChain(f, v, a.chain || 0); }
  // Throw by direction
  let kind = null;
  if (inp.up) kind = 'up';
  else if (inp.down) kind = 'down';
  else if (inp.dir === f.face) kind = 'forward';
  else if (inp.dir === -f.face) kind = 'back';
  if (kind && a.t >= 0.1) return doThrow(f, v, kind);   // tiny delay so a held direction doesn't throw instantly
  // HELL GRAB (Colbalias): press J = let go straight into his J-J-J combo, them stunned right in front of him
  if (a.hellHold && f.atkBuf > 0 && a.t >= 0.04) {
    f.atkBuf = 0;
    v.action = { type: 'hitstun', t: 0, dur: 0.45 };
    v.x = f.x + f.face * 42; v.vx = 0; v.vy = 0; v.face = -f.face;
    f.action = null; f.comboTimer = 0;
    hellBurst(v.x, v.y - 60, 10, 300);
    startAttack(f, emptyInput(), 'atk');
    return;
  }
  // Pummel
  if (f.atkBuf > 0 && a.pummelCD <= 0) {
    f.atkBuf = 0;
    a.pummelCD = 0.28;
    a.pummel = 0.12;
    v.damage += 1.5;
    v.ult = Math.min(ULT_MAX, (v.ult || 0) + 1.5);
    v.hitFlash = 0.08;
    hitstop = Math.max(hitstop, 0.04);
    burst(v.x, v.y - 60, gore ? BLOOD : SWEAT, 6, Math.PI / 2, 1, 250, { stain: gore });
  }
  a.pummel = Math.max(0, (a.pummel || 0) - dt);
  if (a.t >= HOLD_TIME) releaseGrab(f, v);
}

function stepGrabbed(f, a, inp, dt) {
  const h = a.holder;
  if (!h.action || h.action.type !== 'holding' || h.action.victim !== f) { f.action = null; return; }
  // Mash to escape: every button press chips away at it
  const mashed = inp.atkTap || inp.spcTap || inp.jumpTap || inp.blockTap || inp.dirTap || inp.grabTap;
  a.escape -= dt + (mashed ? 0.06 : 0);
  if (mashed) a.shake = 0.08;
  a.shake = Math.max(0, (a.shake || 0) - dt);
  if (a.escape <= 0) releaseGrab(h, f);
}

function releaseGrab(holder, victim) {
  const away = Math.sign(victim.x - holder.x) || 1;
  holder.action = { type: 'land', t: 0, dur: 0.18 };
  victim.action = null;
  holder.vx = -away * 380; victim.vx = away * 420;
  victim.vy = -350; victim.ground = false; victim.y -= 2;
  dust(holder.x, holder.y, 6, 1); dust(victim.x, victim.y, 6, 1);
}

// Throws are animated: the victim is carried along a path, then released (launched) at `rel` seconds.
const THROW_ANIM = {
  collarFlip: { dur: 0.72, rel: 0.5 },
  throatCrush: { dur: 0.95, rel: 0.78 },
  forward: { dur: 0.42, rel: 0.22 },   // pull in close, then heave them out in front
  back:    { dur: 0.52, rel: 0.3 },    // swing them round behind you in a half circle
  up:      { dur: 0.44, rel: 0.24 },   // lift them overhead, then launch upward
  down:    { dur: 0.5,  rel: 0.28 },   // lift, then slam them into the floor
  broly:   null,                       // Lance's Broly Slam - timing is worked out from BROLY below
};

// ---------------- LANCE'S GRABS ----------------
//  side grab = BAKURETSU MASHO: a FLYING gut kick, his body flat in the air - they're left STUCK folded over his foot for a second, his aura blazing
//              out behind him, then the kick drives them away
//  down grab = SPECIAL BEAM CANNON: shoves them off, hops back with two fingers to his forehead charging it, lands and
//              fires the drilling, spiralling beam straight through them
//  up grab   = GOD BIND (Goku vs Broly): he lets go and THRUSTS his open palm at them, his aura blazing god-red - they're
//              lifted a little and held FROZEN in a red aura for 2 seconds (hits on them pile up, like Colby's Time Stop, and all land when it lets go)
const MASHO = { wind: 0.12, kick: 0.05, hold: 1.0, endlag: 0.22, gutDmg: 3 };
const SBC = { push: 0.12, hop: 0.42, hopDist: 190, hopH: 70, aim: 0.3, beam: 0.32, endlag: 0.2, reach: 1100 };
const GOD_BIND = { reach: 0.32, lift: 30, dur: 2.0, endlag: 0.3, dmg: 3, color: '#ff3a1a', glow: '#ff9a2a' };
// (like Gohan's kick into Cell: he LEAPS, his whole body laid out FLAT in the air - one leg straight into their gut, the other knee tucked, fist out
//  wide - and they're folded round his foot. Neither of them touches the floor till it's over. The aura wings + speed lines: drawMashoBack)
const MASHO_AIR = { h: 34, lean: -1.42, reach: 64 };           // how high he hangs, how far back his body lies, foot to their hips
const mashoPose = (u, w = 0) => pose({ lean: lerp(-0.1, MASHO_AIR.lean, u), bob: 0, legA: [lerp(1.5, 1.57, u), lerp(1.8, 0, u)], legB: [lerp(0.2, 1.1, u) + w * 0.5, lerp(0.6, 2.25, u)],
  armA: [lerp(-0.5, -0.25, u) + w, lerp(-1.2, -1.0, u)], armB: [lerp(0.6, 2.9, u) - w, lerp(-1.2, 0.9, u)] });
const mashoFold = (u, w = 0) => pose({ lean: lerp(-0.1, 0.98, u), bob: 0, legA: [lerp(0.2, 0.95, u) + w, lerp(0.2, 0.35, u)], legB: [lerp(-0.2, 0.6, u) - w, lerp(0.2, 0.3, u)],
  armA: [lerp(0.4, 1.2, u) + w, -0.2], armB: [lerp(-0.4, 0.85, u) - w, -0.25] });
function stepMasho(f, a, dt) {
  const v = a.victim, T = a.t;
  f.vx = 0;
  if (a.released) {                                              // tucks, swings his legs under him, and drops onto his feet
    a.pose = lerpPose(a.kickPose, pose({ lean: 0.15, bob: -8, legA: [0.6, 0.9], legB: [-0.35, 0.7], armA: [-0.5, -0.9] }), easeOut(clamp((T - a.relT) / (MASHO.endlag * 0.8), 0, 1)));
    return;
  }
  if (a.D === undefined) { a.D = f.face; a.gy = f.y; }
  const D = a.D, air = a.gy - MASHO_AIR.h;
  const size = q => ((q.look && q.look.scale) || 1) * (q.sizeMul || 1), sf = size(f), sv = size(v);
  const vAir = Math.min(a.gy - 8, air + 48 * (sv - sf)), reach = MASHO_AIR.reach + 49 * (sf - 1) + 9 * (sv - 1);   // (big or small, it's their GUT on his foot - and never their feet on the floor)
  v.vx = v.vy = 0; v.face = -D; v.drawZ = -0.5; f.vy = 0; f.ground = false; v.ground = false;
  if (T < MASHO.wind) {                                          // he LEAVES the ground, knee up, already tipping back...
    const u = T / MASHO.wind;
    f.y = lerp(a.gy, air, easeOut(u)) - 0.5;
    a.pose = mashoPose(u * 0.45);
    v.x = f.x + D * 42; v.y = a.gy; a.vpose = mashoFold(0);
    return;
  }
  const t1 = T - MASHO.wind, u = clamp(t1 / MASHO.kick, 0, 1), h = clamp((t1 - MASHO.kick) / MASHO.hold, 0, 1);
  // ...and flies in FLAT, the foot DRIVING into their gut - and they hang there on it, folded over
  const w = u >= 1 ? Math.sin(t1 * 38) * 0.05 : 0, push = u >= 1 ? Math.sin(t1 * 46) * 1.6 + 5 * h : 0;
  f.y = air + (u >= 1 ? Math.sin(t1 * 9) * 1.5 : 0);
  a.pose = mashoPose(lerp(0.45, 1, u), w);
  const jit = u >= 1 ? (Math.random() - 0.5) * 2 : 0;
  v.x = f.x + D * (lerp(42, reach, u) + push) + jit; v.y = lerp(a.gy, vAir, u);
  a.vpose = mashoFold(u, w * 1.6);
  const gut = f.y - 48 * sf;                                          // (where his foot is)
  if (u >= 1 && !a.hitGut) {
    a.hitGut = true; a.hitT = T;
    v.damage += MASHO.gutDmg; if (!v.transformed) v.ult = Math.min(ULT_MAX, (v.ult || 0) + MASHO.gutDmg);
    v.hitFlash = 0.12; v.squash = -0.35;
    impactFrame = Math.max(impactFrame, 0.1); impactAt = { x: v.x, y: gut, ang: 0, all: false, focus: true };
    hitstop = Math.max(hitstop, 0.12); shake = Math.max(shake, 14); sfx.hit(1); sfx.clash(true);
    ring(v.x, gut);
    burst(v.x, gut, ['#ffe066', '#ffffff'], 18, D > 0 ? 0 : Math.PI, 0.8, 600, { grav: 0 });
    painTexts.push({ x: v.x, y: v.y - 130, t: 0.9, max: 0.9, text: 'BAKURETSU MASHO!', big: true });
  }
  if (a.hitGut && Math.random() < dt * 30) {                     // flecks of ki torn off the aura, out BEHIND him
    particles.push({ x: f.x - D * (10 + Math.random() * 60), y: gut + (Math.random() - 0.5) * 90, vx: -D * (900 + Math.random() * 500), vy: 0, life: 0.18, max: 0.18,
                     size: 2 + Math.random() * 3, color: Math.random() < 0.6 ? '#ffe066' : '#ffffff', type: 'bit', grav: 0 });
  }
  if (t1 >= MASHO.kick + MASHO.hold) {                           // the kick follows through: sent flying
    a.kickPose = a.pose = mashoPose(1); a.relT = T;
    finishThrow(f, a, v, THROWS.masho, D, v.x, gut, MASHO.endlag);
    shake = Math.max(shake, 16); sfx.launch(1);
  }
}
// (drawing, in the world, BEHIND the two of them) Bakuretsu Masho: his aura as two ragged WINGS, swept back from the foot past his head on both sides,
// redrawn a dozen times a second like the anime's brush strokes - and thin black speed lines tearing past
function drawMashoBack() {
  for (const f of fighters) {
    const a = f.action;
    if (!a || a.type !== 'throw' || a.kind !== 'masho' || !a.hitGut || f.respawnTimer > 0) continue;
    const k = a.released ? clamp(1 - (a.t - a.relT) / 0.16, 0, 1) : easeOut(clamp((a.t - a.hitT) / 0.1 + 0.25, 0, 1));
    if (k <= 0) continue;
    const S = ((f.look && f.look.scale) || 1) * (f.sizeMul || 1), fr = Math.floor(a.t * 14), R = n => hash(fr * 7.31 + n * 3.17 + 0.5);
    ctx.save();
    ctx.translate(f.x + a.D * 50 * S, f.y - 48 * S); ctx.scale(a.D * S, S);   // (0, 0 = his foot, +x = the way he's kicking)
    { const g = ctx.createRadialGradient(-95, 0, 8, -95, 0, 100);   // the haze between the wings
      g.addColorStop(0, 'rgba(255,226,90,0.42)'); g.addColorStop(1, 'rgba(255,205,40,0)');
      ctx.globalAlpha = k; ctx.fillStyle = g; ctx.fillRect(-200, -105, 210, 210); }
    const LAYERS = [['#c99a12', 1, 0.62], ['#f2c91f', 0.86, 0.8], ['#fff08a', 0.6, 0.75]];
    for (const sd of [-1, 1]) LAYERS.forEach(([col, m, al], L) => {
      const N = 6, len = 205 * (0.55 + 0.45 * k) * (0.72 + 0.28 * m), P = [[4, sd * 4]];
      for (let i = 1; i <= N; i++) {                             // the outer edge: a flame's point flicked back, then a notch
        const q = i / N, n = i + L * 11 + (sd > 0 ? 40 : 0), x = -len * q * 0.74, y = 8 + 66 * Math.pow(q, 0.8) * (0.7 + 0.3 * m);
        P.push([x - 24 - 34 * R(n), sd * (y + 10 + 13 * R(n + 20))], [x - 9, sd * (y - 5)]);
      }
      for (let i = 4; i >= 1; i--) {                             // the back: long points streaming away; the inside runs home along his body
        const q = i / 4, n = 60 + i + L * 9 + (sd > 0 ? 30 : 0), y = 14 + 40 * q * m;
        P.push([-len * (0.86 + 0.26 * R(n)), sd * y], [-len * (0.5 + 0.1 * q), sd * (y - 6)]);
      }
      P.push([-len * 0.3, sd * 17]);
      ctx.globalAlpha = al * k; ctx.fillStyle = col;
      ctx.beginPath(); P.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill();
    });
    ctx.lineCap = 'butt';                                        // the speed lines
    for (let i = 0; i < 17; i++) {
      const y = -112 + i * 14 + (R(i + 90) - 0.5) * 9, L = 50 + 120 * R(i + 120), x = 70 - 300 * ((hash(i * 5.3 + 1) + a.t * 5) % 1);
      ctx.globalAlpha = (i % 4 === 3 ? 0.7 : 0.8) * k; ctx.strokeStyle = i % 4 === 3 ? '#ffffff' : '#14100c'; ctx.lineWidth = 1 + 1.3 * R(i + 150);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - L, y); ctx.stroke();
    }
    ctx.restore();
  }
}
function stepBeamCannon(f, a, dt) {
  const v = a.victim, T = a.t;
  if (a.released) { f.vx = 0; return; }
  if (a.D === undefined) {
    a.D = f.face; a.gy = f.y; a.x0 = f.x;
    const s = f.onPlatform || STAGE;
    a.x1 = clamp(f.x - a.D * SBC.hopDist, s.x + 24, s.x + s.w - 24);   // (never hops off the edge)
    a.vx0 = f.x + a.D * 44;
  }
  const D = a.D, gy = a.gy;
  f.vx = f.vy = 0; v.vx = v.vy = 0; v.face = -D; f.face = D;
  const fingerX = () => f.x + D * 40, fingerY = () => f.y - 72;
  if (T < SBC.push) {                                            // 1. shoves them off him - they stagger, dazed
    const u = easeOut(T / SBC.push);
    a.pose = pose({ lean: 0.25, bob: -4, legA: [0.6, 0.4], legB: [-0.5, 0.2], armA: [1.55, 0] });
    v.x = a.vx0 + D * 40 * u; v.y = gy;
    return;
  }
  v.x = a.vx0 + D * 40; v.y = gy;
  const t1 = T - SBC.push;
  if (t1 < SBC.hop) {                                            // 2. HOPS BACK, two fingers to his forehead, charging
    const u = t1 / SBC.hop;
    f.x = lerp(a.x0, a.x1, easeOut(u)); f.y = gy - Math.sin(Math.PI * u) * SBC.hopH; f.ground = false;
    a.pose = pose({ lean: -0.1, bob: -4, legA: [0.9, 1.2], legB: [-0.5, 1.0], armA: [2.5, -2.55] });
    if (Math.random() < dt * 30) bolt(f.x + D * 10, f.y - 92, Math.random() * Math.PI * 2, 18, 0.04, Math.random() < 0.5 ? '#ffe066' : '#ffffff');
    if (!a.hopped) { a.hopped = true; sfx.whoosh(false); }
    return;
  }
  f.x = a.x1; f.y = gy; f.ground = true;
  const t2 = t1 - SBC.hop;
  if (t2 < SBC.aim) {                                            // 3. lands - arm thrust out, the charge crackling on his fingertips
    const u = t2 / SBC.aim;
    a.pose = pose({ lean: 0.12, bob: -8, legA: [0.75, 0.5], legB: [-0.7, 0.3], armA: [1.57, 0] });
    a.charge = { x: fingerX(), y: fingerY(), k: u };
    if (Math.random() < dt * 40) bolt(fingerX(), fingerY(), Math.random() * Math.PI * 2, 14 + 20 * u, 0.04, Math.random() < 0.5 ? '#ffe066' : '#ff7ad9');
    if (t2 < dt * 1.5) dust(f.x, gy, 6, 1);
    return;
  }
  // 4. FIRE: the beam drills straight through them
  a.charge = null;
  a.beam = { x: fingerX(), y: fingerY(), D, t0: T };
  a.pose = pose({ lean: 0.2, bob: -8, legA: [0.8, 0.5], legB: [-0.75, 0.3], armA: [1.57, 0] });
  impactFrame = Math.max(impactFrame, 0.1); impactAt = { x: v.x, y: v.y - 50, ang: 0, all: true, focus: true, invert: true };
  shake = Math.max(shake, 18); sfx.beam(1); sfx.huge();
  burst(v.x, v.y - 50, ['#ffe066', '#ff7ad9', '#ffffff'], 26, D > 0 ? 0 : Math.PI, 0.6, 900, { grav: 0 });
  painTexts.push({ x: v.x, y: v.y - 130, t: 0.9, max: 0.9, text: 'SPECIAL BEAM CANNON!', big: true });
  finishThrow(f, a, v, THROWS.beamCannon, D, v.x, v.y - 50, SBC.beam + SBC.endlag);
}
function stepGodBind(f, a, dt) {
  const v = a.victim, T = a.t;
  f.vx = 0;
  if (a.released) return;
  if (a.D === undefined) { a.D = f.face; a.gy = f.y; a.vx0 = f.x + a.D * 44; }
  const D = a.D, u = easeOut(clamp(T / GOD_BIND.reach, 0, 1));
  // he lets go and THRUSTS his open palm at them - and they're lifted off the floor, held by nothing
  a.pose = pose({ lean: lerp(0, 0.28, u), bob: -8, legA: [0.85, 0.55], legB: [-0.8, 0.25], armA: [lerp(0.9, 1.6, u), lerp(-1.2, 0, u)] });
  v.vx = v.vy = 0; v.face = -D;
  v.x = a.vx0 + D * 26 * u; v.y = a.gy - GOD_BIND.lift * u;
  if (Math.random() < dt * 50) particles.push({ x: v.x + (Math.random() - 0.5) * 60, y: v.y - Math.random() * 100, vx: 0, vy: -60, life: 0.35, max: 0.35, size: 3, color: Math.random() < 0.5 ? GOD_BIND.color : GOD_BIND.glow, type: 'bit', grav: 0 });
  if (Math.random() < dt * 30) particles.push({ x: f.x + (Math.random() - 0.5) * 50, y: f.y - Math.random() * 100, vx: 0, vy: -120, life: 0.3, max: 0.3, size: 3, color: Math.random() < 0.5 ? GOD_BIND.color : '#ffffff', type: 'bit', grav: 0 });   // (his own god-red aura)
  if (T >= GOD_BIND.reach) {                                     // GOD BIND: frozen where they hang
    a.released = true; v.drawZ = 0;
    v.damage += GOD_BIND.dmg; if (!v.transformed) v.ult = Math.min(ULT_MAX, (v.ult || 0) + GOD_BIND.dmg);
    freezeInTime(v, GOD_BIND.dur, 'GOD BIND!');
    v.action.bind = true; f.godBindOn = v;                      // (his red aura + golden ring stay up while he holds them)
    auraWaves.push({ x: v.x, y: v.y - 50, t: 0, dur: 0.35, max: 90, color: GOD_BIND.color });
    auraWaves.push({ x: f.x, y: f.y - 50, t: 0, dur: 0.35, max: 80, color: GOD_BIND.glow });
    sfx.parry(); sfx.beam(0.4);
    a.dur = a.t + GOD_BIND.endlag;
  }
}
// (drawing, in the world) Special Beam Cannon: the charge on his fingertips, then the beam with its spiral wound round it
function drawLanceThrowFx() {
  for (const f of fighters) {
    // GOD BIND, held: his aura blazing god-red, a golden ring round him, a golden thread of ki out to the one he's holding
    const gv = f.godBindOn;
    if (gv && !(gv.action && gv.action.type === 'timeStop' && gv.action.bind && fighters.includes(gv))) f.godBindOn = null;
    else if (gv) {
      const cx = f.x, cy = f.y - 52, ph = time * 9, left = 1 - gv.action.t / gv.action.dur;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.4; ctx.fillStyle = GOD_BIND.color; spikyAuraPathOn(ctx, cx, cy - 6, 50, 92, 20, ph); ctx.fill();
      ctx.globalAlpha = 0.3; ctx.fillStyle = GOD_BIND.glow; spikyAuraPathOn(ctx, cx, cy, 34, 70, 14, ph * 1.3 + 2); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 0.9; ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.shadowColor = '#ffe066'; ctx.shadowBlur = 16;
      ctx.beginPath(); ctx.arc(cx, cy, 44 + 2 * Math.sin(ph), 0, Math.PI * 2); ctx.stroke();          // the golden ring
      const hx = f.x + f.face * 40, hy = f.y - 66, tx = gv.x, ty = gv.y - 50, mx = (hx + tx) / 2, my = Math.min(hy, ty) - 50;
      ctx.lineWidth = 2.5; ctx.globalAlpha = 0.85 * (0.5 + 0.5 * left);
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo(mx, my + Math.sin(ph) * 12, tx, ty); ctx.stroke();   // the thread
      ctx.restore();
    }
    const a = f.action;
    if (!a || a.type !== 'throw' || a.kind !== 'beamCannon') continue;
    if (a.charge) {
      const c = a.charge, r = 6 + 10 * c.k + Math.sin(a.t * 60) * 2;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, r * 2.4);
      g.addColorStop(0, 'rgba(255,255,230,1)'); g.addColorStop(0.4, 'rgba(255,224,102,0.8)'); g.addColorStop(1, 'rgba(255,122,217,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c.x, c.y, r * 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    if (a.beam) {
      const b = a.beam, age = a.t - b.t0, k = clamp(1 - age / SBC.beam, 0, 1);
      if (k <= 0) continue;
      const len = SBC.reach * clamp(age / 0.06, 0, 1);
      ctx.save(); ctx.translate(b.x, b.y); ctx.scale(b.D, 1);
      ctx.globalAlpha = k;
      ctx.shadowColor = '#ffe066'; ctx.shadowBlur = 20;
      ctx.fillStyle = '#ffe066'; ctx.fillRect(0, -5, len, 10);           // the beam
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, -2, len, 4);            // its white-hot core
      ctx.shadowBlur = 0;
      // the SPIRAL wound round it, drilling forward
      ctx.lineWidth = 4; ctx.strokeStyle = '#ffd23f';
      const step = 26, phase = (age * 900) % step;
      for (let x = phase; x < len; x += step) {
        const rr = 13 + 5 * Math.sin(x * 0.02);
        ctx.beginPath(); ctx.ellipse(x, 0, 6, rr, 0, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();   // (the half going behind)
      }
      ctx.strokeStyle = '#fff6c2';
      for (let x = phase; x < len; x += step) {
        const rr = 13 + 5 * Math.sin(x * 0.02);
        ctx.beginPath(); ctx.ellipse(x + 6, 0, 6, rr, 0, -Math.PI * 0.5, Math.PI * 0.5); ctx.stroke();
      }
      ctx.restore();
    }
  }
}
// God Bind: a blazing red aura held round them (Super Saiyan God red), and a ring ticking down how long is left
function drawGodBind(p, a) {
  const cx = p.x, cy = p.y - 50, left = 1 - a.t / a.dur, ph = a.t * 9;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.45; ctx.fillStyle = GOD_BIND.color; spikyAuraPathOn(ctx, cx, cy, 52, 84, 20, ph); ctx.fill();
  ctx.globalAlpha = 0.35; ctx.fillStyle = GOD_BIND.glow; spikyAuraPathOn(ctx, cx, cy + 4, 36, 64, 14, ph * 1.4 + 1); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 0.9; ctx.strokeStyle = GOD_BIND.glow; ctx.lineWidth = 4; ctx.shadowColor = GOD_BIND.color; ctx.shadowBlur = 14;
  ctx.beginPath(); ctx.ellipse(cx, cy, 60, 92, 0, -Math.PI / 2, -Math.PI / 2 + left * Math.PI * 2); ctx.stroke();
  ctx.restore();
}


// ---------------- LANCE'S OLD DOWN THROW: BROLY SLAM (unused now - see LANCE'S GRABS) ----------------
// Like Broly's catch-and-slam: he snatches them by the ankles with his one arm, flips them upside down
// and swings them over his head, smashing their torso into the floor in front of him, behind him, in
// front, behind... The last slam bounces them up off the ground.
const BROLY = {
  lift: 0.06, swing: 0.12, slams: 4,             // timing: flip them up, then 4 brutal, fast swings (~0.55s total)
  front: 0.6, back: -Math.PI - 0.6, up: -1.3,    // swing angles (0 = straight out in front, -PI/2 = overhead)
  reach: 30,                                      // hand distance from his shoulder
  slamHit: { dmg: 2 },                            // each of the first 3 slams
  final: { dmg: 5, base: 360, growth: 5, angle: 78, xray: 'SPINE' },   // last slam: bounces them up (x-ray: spine cracks)
  bob: -6, lean: 0,
};
THROW_ANIM.broly = { rel: BROLY.lift + BROLY.slams * BROLY.swing, dur: BROLY.lift + BROLY.slams * BROLY.swing + 0.28 };
// Aiden's throws (see AIDEN above)
THROW_ANIM.giantSwing = { dur: 0.95, rel: 0.74 };
// HAILIE'S DOWN THROW: THE PORTAL LOOP. Two portals open in a column - one on the floor in front of her, one straight above
// it - and she SLAMS them down into the bottom one... out of the top one... into the bottom one... falling forever, faster
// and faster (perpetual motion), streaking between them at mach 10 - until she leaps up beside the column and SPINNING
// ROUNDHOUSE KICKS them out of it.
const PORTAL_LOOP = { open: 0.22, kickAt: 1.12, dur: 1.5, height: 250, ahead: 95, v0: 900, v1: 4200, lapDmg: 0.8,
                      kick: { dmg: 10, base: 640, growth: 7.2, angle: 28 } };
THROW_ANIM.portalLoop = { dur: PORTAL_LOOP.dur, rel: PORTAL_LOOP.kickAt };
function stepPortalLoop(f, a, dt) {
  const L = PORTAL_LOOP, v = a.victim, F = a.face0;
  if (a.cx === undefined) {                                       // where the column goes (kept on the stage)
    a.cx = clamp(f.x + F * L.ahead, STAGE.x + 40, STAGE.x + STAGE.w - 40); a.yb = f.ground ? f.y : Math.min(f.y + 40, STAGE.y); a.yt = a.yb - L.height;
    a.fy = a.yt; a.laps = 0; a.y0 = f.y;
    burst(a.cx, a.yb - 6, [hPortalColor(f), '#ffffff'], 16, -Math.PI / 2, 0.8, 380, { grav: 0 }); burst(a.cx, a.yt - 6, [hPortalColor(f), '#ffffff'], 16, Math.PI / 2, 0.8, 380, { grav: 0 }); sfx.parry();
  }
  f.vx = approach(f.vx, 0, FRICTION * dt);
  const T = a.t;
  if (!a.released) {
    if (T < L.open) {                                             // the portals open; she hoists them up...
      const k = T / L.open;
      v.x = lerp(f.x + F * 36, a.cx, k); v.y = lerp(f.y - 10, a.yb - 140, k); v.vx = v.vy = 0;
      a.pose = H_POSE.throwW;
    } else {                                                      // ...SLAMMED in: falling through the loop, faster and faster
      if (!a.slammed) { a.slammed = true; a.fy = a.yb - 140; shake = Math.max(shake, 8); sfx.whoosh(true); }
      const k = clamp((T - L.open) / (L.kickAt - L.open), 0, 1), sp = lerp(L.v0, L.v1, k * k);
      a.fy += sp * dt;
      while (a.fy > a.yb) {                                       // through the bottom one... out of the top one
        a.fy -= L.height; a.laps++;
        v.damage += L.lapDmg * powerOf(f); v.hitFlash = 0.05;
        burst(a.cx, a.yt, [hPortalColor(f), '#ffffff'], 5, Math.PI / 2, 0.6, 300, { grav: 0 });
        if (a.laps % 2 === 0) sfx.whoosh(false);
      }
      v.x = a.cx; v.y = a.fy; v.vx = 0; v.vy = sp; v.drawZ = 0;
      if (Math.random() < dt * 90) ghosts.push({ fig: figureOf(v), life: 0.08, max: 0.08, color: hPortalColor(f) });   // the streak
      a.pose = H_POSE.idle;
      if (T > L.kickAt - 0.24) {                                  // she LEAPS up beside the column...
        const kk = clamp((T - (L.kickAt - 0.24)) / 0.24, 0, 1);
        f.x = lerp(f.x, a.cx - F * 52, 0.25); f.y = lerp(a.y0, (a.yb + a.yt) / 2 + 40, easeOut(kk)); f.vy = 0; f.ground = false; f.onPlatform = null;
        a.pose = { ...pose({ lean: -0.25, bob: -8, legA: [1.55, 0.05], legB: [-0.5, 1.2], armA: [-1.0, -0.4], armB: [0.8, -1.2] }), turnX: Math.cos(kk * Math.PI * 2) };   // ...spinning
      }
    }
    if (T >= L.kickAt) {                                          // THE SPINNING ROUNDHOUSE: out of the loop
      a.released = true; v.drawZ = 0; v.action = null;
      v.x = a.cx; v.y = (a.yb + a.yt) / 2 + 40; f.face = F;
      knock(v, L.kick, F, powerOf(f), v.x, v.y - 50);
      if (v.action && v.action.type === 'hitstun' && !v.action.crit) v.action.dur += THROW_HITSTUN_BONUS;
      slashLine(v.x, v.y - 50, F > 0 ? 0.15 : Math.PI - 0.15, 220, 0.16);
      burst(v.x, v.y - 50, [hPortalColor(f), '#ffffff', HL.gold], 30, F > 0 ? 0 : Math.PI, 0.7, 800, { grav: 0 }); ring(v.x, v.y - 50);
      impactFrame = Math.max(impactFrame, 0.07); impactAt = { x: v.x, y: v.y - 50, ang: 0, all: false, focus: true };
      shake = Math.max(shake, 16); hitstop = Math.max(hitstop, 0.12); sfx.launch(1); sfx.hit(1);
      painTexts.push({ x: v.x, y: v.y - 150, t: 0.7, max: 0.7, text: a.laps + ' LAPS!', big: false });
      a.kickPose = true;
    }
  } else {                                                        // after the kick: she drops back down, the portals close
    a.pose = pose({ lean: -0.1, bob: -6, legA: [0.9, 0.9], legB: [-0.4, 0.6], armA: [-0.6, -0.4], armB: [0.6, -1.2] });
    f.vy = Math.max(f.vy, 200);
  }
}
// (drawing, in front) the two portals of the loop: an opening on the floor, one straight above it
function drawPortalLoops() {
  for (const f of fighters) {
    const a = f.action; if (!a || a.type !== 'throw' || a.kind !== 'portalLoop' || a.cx === undefined) continue;
    const L = PORTAL_LOOP, open = clamp(a.t / L.open, 0, 1) * (a.released ? clamp(1 - (a.t - L.kickAt) / (L.dur - L.kickAt), 0, 1) : 1);
    if (open <= 0) continue;
    const col = hPortalColor(f), spin = time * 9;
    for (const y of [a.yb - 4, a.yt]) {
      ctx.save();
      if (!sketch) { const g = ctx.createRadialGradient(a.cx, y, 4, a.cx, y, 70 * open); g.addColorStop(0, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,60,30,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(a.cx, y, 70 * open, 26 * open, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.strokeStyle = sketch ? '#333333' : col; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(a.cx, y, 46 * open, 13 * open, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = sketch ? '#ffffff' : '#140608'; ctx.beginPath(); ctx.ellipse(a.cx, y, 40 * open, 10 * open, 0, 0, Math.PI * 2); ctx.fill();   // the hole
      if (!sketch) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; for (let k = 0; k < 3; k++) { const an = spin + k * 2.1; ctx.beginPath(); ctx.ellipse(a.cx, y, 40 * open, 10 * open, 0, an, an + 0.9); ctx.stroke(); } }
      ctx.restore();
    }
    if (!a.released && a.slammed && !sketch) {                    // the speed streak between them
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,200,180,0.18)'; ctx.fillRect(a.cx - 16, a.yt, 32, a.yb - a.yt); ctx.restore();
    }
  }
}
THROW_ANIM.quadPress  = { dur: 0.62, rel: 0.44 };
THROW_ANIM.elbowDrop  = { dur: 1.05, rel: 0.95 };
THROWS.giantSwing = { dmg: 11, base: 480, growth: 7.8, angle: 150 };
THROWS.quadPress  = { dmg: 9,  base: 470, growth: 6.4, angle: 88 };
THROWS.elbowDrop  = { dmg: 6,  base: 260, growth: 3.4, angle: 80 };   // + 2% from the slam: pops them up close for a follow-up
THROW_ANIM.piledriver = { dur: 1.3, rel: 1.15 };   // (ends when he lands - see stepPiledriver)
// FLAME KING's throws (see stepFkChoke / stepFkToss / stepFkSlam)
THROWS.fkChoke = { dmg: 6, base: 150, growth: 1.2, angle: 85 };      // (a little bounce off the floor - the fire holds them)
THROWS.fkToss = { dmg: 6, base: 640, growth: 6.4, angle: 32 };      // (pretty far: his KO throw)
THROWS.fkSlam = { dmg: 4, base: 60, growth: 0.4, angle: 88 };
THROW_ANIM.fkChoke = { dur: 1.4, rel: 1.25 };   // (ends when he lands)
THROW_ANIM.fkToss = { dur: FK_THROW.toss.wind + FK_THROW.toss.maxWait + 0.42, rel: FK_THROW.toss.wind };
THROW_ANIM.fkSlam = { dur: FK_THROW.slam.hop + FK_THROW.slam.drop + FK_THROW.slam.charge + 0.22, rel: FK_THROW.slam.hop + FK_THROW.slam.drop + FK_THROW.slam.charge };
CHARACTERS.FLAMEKING.throwKinds = { up: 'fkChoke', forward: 'fkToss', back: 'fkToss', down: 'fkSlam' };
THROW_ANIM.rko        = { dur: 1.8, rel: 1.6 };     // (ends when he lands - see stepRKO)
THROWS.piledriver = { dmg: 13, base: 330, growth: 6.6, angle: 84 };   // head-first: bounces them straight up, kills high at high %
THROWS.rko        = { dmg: 11, base: 380, growth: 7.2, angle: 38 };   // face-first: sends them skidding out forward
for (const k of ['giantSwing', 'quadPress', 'elbowDrop', 'piledriver', 'rko']) truckHit(THROWS[k]);   // (Aiden hits like a truck)
// Colby's throws (see COLBY'S THROWS)
THROWS.neckRun     = { dmg: 6,  base: 560, growth: 3.4, angle: 16 };   // low and out past the edge: they're set up for a spike
THROWS.neckRunBack = THROWS.neckRun;
THROWS.harvest     = { dmg: 8,  base: 470, growth: 6.4, angle: 88 };   // straight up off the blade
THROWS.thunderKnee = { dmg: 10, base: 330, growth: 5.4, angle: 80, xray: 'RIBS' };   // knees into the gut: bounces them up
// STORM CYCLONE (up throw): the bounce off the stage. Launch barely grows with % - it always pops them up to about
// the same height (back toward him in the air), so the combo off it works at any %
THROWS.skySpin     = { dmg: 7,  base: 880, growth: 2.2, angle: 84 };
// Colbalias's throws (see COLBALIAS'S THROWS)
THROWS.suplexStomp    = { dmg: 3, base: 420, growth: 5.4, angle: 72 };   // his last kick boots them up and away
THROWS.volleySpike    = { dmg: 4, base: 380, growth: 4.4, angle: 70 };   // spiked into the floor: they bounce up
THROWS.volleySpikeAir = { dmg: 4, base: 520, growth: 6.4, angle: -72, spike: true };   // off the stage: spiked down toward the pit
THROWS.masho          = { dmg: 7, base: 600, growth: 6.0, angle: 24 };   // Lance's Bakuretsu Masho: the kick drives them away, low
THROWS.beamCannon     = { dmg: 10, base: 540, growth: 6.4, angle: 18, xray: 'RIBS' };   // Lance's Special Beam Cannon: drilled straight through
for (const k of ['neckRun', 'neckRunBack', 'harvest', 'thunderKnee', 'skySpin', 'suplexStomp', 'volleySpike', 'masho', 'beamCannon', 'godBind']) THROW_ANIM[k] = { dur: 3, rel: 3 };   // (each one sets its own end)
// Swing angle at time t (in his facing direction)
function brolyTheta(t) {
  if (t < BROLY.lift) return lerp(0.2, BROLY.up, easeOut(t / BROLY.lift));   // yank them up by the ankles
  const n = Math.min(BROLY.slams - 1, Math.floor((t - BROLY.lift) / BROLY.swing));
  const local = (t - BROLY.lift) - n * BROLY.swing;
  const u = clamp(local / (BROLY.swing * 0.8), 0, 1) ** 2;          // speeds up into the slam, short pause on impact
  const [from, to] = n === 0 ? [BROLY.up, BROLY.back] : n % 2 === 0 ? [BROLY.front, BROLY.back] : [BROLY.back, BROLY.front];
  return lerp(from, to, u);
}
// Lance's hand (= the victim's ankles) and where the victim's body goes, for swing angle th
function brolyGeom(f, face, th) {
  const hipY = -(LEG_UP + LEG_LOW - 1) - BROLY.bob * LEG_SCALE;
  const sh = { x: Math.sin(BROLY.lean) * TORSO, y: hipY - Math.cos(BROLY.lean) * TORSO };   // his shoulder (facing-relative)
  const gx = sh.x + BROLY.reach * Math.cos(th), gy = sh.y + BROLY.reach * Math.sin(th);    // his hand
  const ux = face * Math.cos(th), uy = Math.sin(th);                                        // victim's body points outward
  const L = LEG_UP + LEG_LOW - 1;
  return {
    grip: [gx, gy],
    // victim's draw origin (their feet frame): feet at the hand, body hanging out along the swing
    vx: f.x + face * gx + L * ux, vy: f.y + gy + L * uy + L,
    spin: Math.atan2(ux, -uy),                                                              // feet at his hand, head flung outward
    head: { x: f.x + face * gx + ux * (L + TORSO + NECK + 8), y: f.y + gy + uy * (L + TORSO + NECK + 8) },
  };
}
// COLTEN'S SIDE THROW: THE LEG SLAM - he grabs them by the LEG, hauls them up, whips them back over his head... and
// SLAMS them into the floor in front of him with everything an Astartes has. Blood everywhere - and they BOUNCE up off the
// floor, hanging there in front of him, ready to be hit again.
const LEG_SLAM = { lift: 0.12, wind: 0.13, slam: 0.13, reach: 32, bob: -8, lean: -0.1,
                   low: 0.9, up: -1.4, back: -2.5, front: 0.75,                     // swing angles (0 = out in front, -PI/2 = overhead)
                   hit: { dmg: 12, base: 980, growth: 1.4, angle: 88 }, float: 0.45 };
THROW_ANIM.legSlam = { rel: LEG_SLAM.lift + LEG_SLAM.wind + LEG_SLAM.slam, dur: LEG_SLAM.lift + LEG_SLAM.wind + LEG_SLAM.slam + 0.2 };
function legSlamTheta(t) {
  const L = LEG_SLAM;
  if (t < L.lift) return lerp(L.low, L.up, easeOut(t / L.lift));                              // hauled up by the leg
  if (t < L.lift + L.wind) return lerp(L.up, L.back, easeOut((t - L.lift) / L.wind));         // ...cocked back over his head
  return lerp(L.back, L.front, clamp((t - L.lift - L.wind) / L.slam, 0, 1) ** 2);            // ...and DOWN, faster and faster
}
function legSlamGeom(f, face, th) {
  const L = LEG_SLAM, sc = (f.look && f.look.scale) || 1;
  const hipY = -(LEG_UP + LEG_LOW - 1) - L.bob * LEG_SCALE;
  const sh = { x: Math.sin(L.lean) * TORSO, y: hipY - Math.cos(L.lean) * TORSO };
  const gx = sh.x + L.reach * Math.cos(th), gy = sh.y + L.reach * Math.sin(th);             // his hand (pose units)
  const ux = face * Math.cos(th), uy = Math.sin(th), LL = LEG_UP + LEG_LOW - 1;
  const hx = f.x + face * gx * sc, hy = f.y + gy * sc;                                          // his hand in the world
  return { grip: [gx, gy], vx: hx + LL * ux, vy: hy + LL * uy + LL, spin: Math.atan2(ux, -uy),
           head: { x: hx + ux * (LL + TORSO + NECK + 8), y: hy + uy * (LL + TORSO + NECK + 8) } };
}
function stepLegSlam(f, a, dt) {
  f.vx = approach(f.vx, 0, FRICTION * dt);
  const v = a.victim;
  if (a.released) { if (a.t >= a.dur) f.action = null; return; }
  if (!v || !fighters.includes(v) || v.respawnTimer > 0) { f.action = null; return; }
  const th = legSlamTheta(a.t), G = legSlamGeom(f, a.face0, th);
  a.theta = th; a.vspin = G.spin;
  v.x = G.vx; v.y = Math.min(G.vy, f.y + (LEG_UP + LEG_LOW)); v.vx = v.vy = 0; v.face = -a.face0; v.ground = false;
  v.drawZ = Math.cos(th) < 0 ? -0.5 : 0.5;                                                      // behind him while he winds up
  if (a.t >= LEG_SLAM.lift && !a.whoosh) { a.whoosh = true; sfx.whoosh(true); }
  if (a.t >= a.rel) {                                                                           // KRAKOOM
    a.released = true; v.drawZ = 0; v.action = null;
    const sx = G.head.x, sy = f.y;
    v.x = sx; v.y = f.y;
    painfulSlam(v, sx, sy, 3, true);
    if (gore) {                                                                                 // ...and the BLOOD
      burst(sx, sy - 10, BLOOD, 30, -Math.PI / 2, 1.5, 620, { stain: true });
      burst(sx, sy - 6, BLOOD, 14, 0, 0.5, 520, { stain: true }); burst(sx, sy - 6, BLOOD, 14, Math.PI, 0.5, 520, { stain: true });
    }
    knock(v, LEG_SLAM.hit, a.face0, powerOf(f), sx, sy - 20);
    v.vx *= 0.25;                                                                               // (straight UP off the floor, in front of him)
    if (v.action && v.action.type === 'hitstun' && !v.action.crit) v.action.dur += THROW_HITSTUN_BONUS + LEG_SLAM.float;
    v.legFloat = LEG_SLAM.float + 0.35;                                                         // (hangs at the top of the bounce)
    hitstop = Math.max(hitstop, 0.16);
  }
}
// COLTEN'S UP THROW: two massive power-armoured PUNCHES - left, right - then a huge rising KICK that sends them straight
// up into the sky.
const MARINE_UP = { p1: 0.14, p2: 0.32, kick: 0.62, punch: { dmg: 3.5 }, launch: { dmg: 7, base: 1700, growth: 3.4, angle: 88 } };
THROW_ANIM.marineUp = { dur: 0.92, rel: MARINE_UP.kick };
function marinePunch(f, v, a) {
  v.damage += MARINE_UP.punch.dmg * powerOf(f); if (!v.transformed) v.ult = Math.min(ULT_MAX, (v.ult || 0) + MARINE_UP.punch.dmg);
  v.hitFlash = 0.1; v.squash = -0.2; a.jolt = 0.35;
  const hx = v.x - f.face * 6, hy = v.y - 70;
  burst(hx, hy, ['#ffffff', '#ffd23f'], 10, f.face > 0 ? 0 : Math.PI, 0.9, 420, { grav: 0 }); ring(hx, hy);
  if (gore) burst(hx, hy, BLOOD, 6, f.face > 0 ? 0 : Math.PI, 0.8, 340, { stain: true });
  shake = Math.max(shake, 9); hitstop = Math.max(hitstop, 0.06); sfx.hit(0.9); sfx.slam();
}
function stepMarineUp(f, a, dt) {
  f.vx = approach(f.vx, 0, FRICTION * dt);
  const v = a.victim, M = MARINE_UP;
  if (a.released) { if (a.t >= a.dur) f.action = null; return; }
  if (!v || !fighters.includes(v) || v.respawnTimer > 0) { f.action = null; return; }
  const sc = (f.look && f.look.scale) || 1;
  a.jolt = Math.max(0, (a.jolt || 0) - dt * 2.5);
  v.x = f.x + a.face0 * (48 + a.jolt * 20) * sc; v.y = f.y; v.vx = v.vy = 0; v.face = -a.face0; v.ground = true;
  if (a.t >= M.p1 && !a.h1) { a.h1 = true; marinePunch(f, v, a); }                              // LEFT
  if (a.t >= M.p2 && !a.h2) { a.h2 = true; marinePunch(f, v, a); }                              // RIGHT
  if (a.t >= M.kick - 0.08 && !a.kw) { a.kw = true; sfx.whoosh(true); }
  if (a.t >= M.kick) {                                                                          // ...and the KICK
    a.released = true; v.action = null; v.ground = false; v.y = f.y - 2;
    knock(v, M.launch, a.face0, powerOf(f), v.x, v.y - 40);
    v.vx *= 0.2;
    if (v.action && v.action.type === 'hitstun' && !v.action.crit) v.action.dur += THROW_HITSTUN_BONUS;
    burst(v.x, f.y - 30, ['#ffffff', '#ffd23f', '#ff8a1a'], 20, -Math.PI / 2, 0.6, 620, { grav: 0 }); ring(v.x, f.y - 30); ring(v.x, f.y - 50);
    if (gore) burst(v.x, f.y - 40, BLOOD, 12, -Math.PI / 2, 0.7, 520, { stain: true });
    dust(f.x, f.y, 16, 2.2); shake = Math.max(shake, 18); hitstop = Math.max(hitstop, 0.12); impactFrame = Math.max(impactFrame, 0.08);
    coltenSwordSfx('kick'); sfx.slam();
  }
}
// COLTEN'S DOWN THROW: THE STOMP - he lifts one huge armoured boot and STOMPS them down into the floor, buried up to the
// waist - stuck there while he lines up what comes next.
const MARINE_STOMP = { raise: 0.3, stomp: 0.42, reach: 46, spike: { dmg: 10, base: 560, growth: 5.6, angle: -85 }, hit: { dmg: 9 } };
THROW_ANIM.marineStomp = { dur: 0.6, rel: MARINE_STOMP.stomp };
function stepMarineStomp(f, a, dt) {
  f.vx = approach(f.vx, 0, FRICTION * dt);
  const v = a.victim, M = MARINE_STOMP;
  if (a.released) { if (a.t >= a.dur) f.action = null; return; }
  if (!v || !fighters.includes(v) || v.respawnTimer > 0) { f.action = null; return; }
  const sc = (f.look && f.look.scale) || 1;
  v.x = f.x + a.face0 * 46 * sc; v.y = f.y; v.vx = v.vy = 0; v.face = -a.face0; v.ground = f.ground;
  if (!f.ground) { f.vy = Math.min(f.vy, 60); }                                                 // (in the air: he hangs there for the stomp)
  if (a.t >= M.raise - 0.1 && !a.kw) { a.kw = true; sfx.whoosh(true); }
  if (a.t >= M.stomp && !f.ground) {                                                           // IN THE AIR: the boot SPIKES them straight down
    a.released = true; v.action = null; v.ground = false;
    knock(v, M.spike, a.face0, powerOf(f), v.x, v.y - 50);
    burst(v.x, v.y - 60, ['#ffffff', '#ffd23f'], 16, Math.PI / 2, 0.7, 520, { grav: 0 }); ring(v.x, v.y - 60);
    if (gore) burst(v.x, v.y - 50, BLOOD, 12, Math.PI / 2, 1, 420, { stain: true });
    shake = Math.max(shake, 18); hitstop = Math.max(hitstop, 0.12); impactFrame = Math.max(impactFrame, 0.07); coltenSwordSfx('kick'); sfx.slam();
    return;
  }
  if (a.t >= M.stomp) {                                                                         // STOMP
    a.released = true; v.action = null;
    v.damage += M.hit.dmg * powerOf(f); if (!v.transformed) v.ult = Math.min(ULT_MAX, (v.ult || 0) + M.hit.dmg);
    v.hitFlash = 0.12; v.lastHitBy = f; v.lastHitAt = time;
    fkBury(v, f.y);                                                                             // (stuck in the floor - up to the waist)
    v.buryT = Math.max(v.buryT, 0.95); v.action.dur = v.buryT + 0.2;                          // (long enough for him to line something up)
    painTexts.length && painTexts[painTexts.length - 1].text === 'BURIED!' && painTexts.pop();
    burst(v.x, f.y - 60, ['#ffffff', '#ffd23f'], 14, Math.PI / 2, 1.2, 420, { grav: 600 });
    if (gore) burst(v.x, f.y - 50, BLOOD, 16, -Math.PI / 2, 1.3, 460, { stain: true });
    dust(v.x, f.y, 22, 2.6); ring(v.x, f.y); cracks.push({ x: v.x, y: f.y, life: 3, max: 3, seed: Math.random() * 1000, size: 1.3 });
    shake = Math.max(shake, 20); hitstop = Math.max(hitstop, 0.13); impactFrame = Math.max(impactFrame, 0.08);
    coltenSwordSfx('kick'); sfx.slam();
  }
}
function stepBrolyThrow(f, a, dt) {
  f.vx = approach(f.vx, 0, FRICTION * dt);
  if (a.released) return;
  const v = a.victim;
  const th = brolyTheta(a.t);
  const G = brolyGeom(f, a.face0, th);
  a.theta = th; a.vspin = G.spin;
  v.x = G.vx; v.y = G.vy; v.vx = 0; v.vy = 0; v.face = -a.face0;
  v.drawZ = Math.cos(th) < 0 ? -0.5 : 0.5;          // behind him when swung to his back
  if (!a.whoosh) { a.whoosh = true; sfx.whoosh(true); }
  // Each time the swing lands: slam!
  // the slam lands at 80% of each swing
  const landed = a.t >= BROLY.lift && (a.t - BROLY.lift) - Math.floor((a.t - BROLY.lift) / BROLY.swing) * BROLY.swing >= BROLY.swing * 0.8;
  const idx = Math.floor((a.t - BROLY.lift) / BROLY.swing);
  if (landed && idx < BROLY.slams - 1 && (a.slams || 0) <= idx) {
    a.slams = idx + 1;
    const hx = G.head.x, hy = f.y;
    painfulSlam(v, hx, hy, idx, false);              // (adds the slam's damage)
    if (idx < BROLY.slams - 2) sfx.whoosh(true);
  }
  if (a.t >= a.rel) {                                // final slam -> release, they bounce up off the floor
    a.released = true;
    v.drawZ = 0; v.action = null;
    v.x = G.head.x; v.y = f.y;
    painfulSlam(v, v.x, f.y, 3, true);
    knock(v, BROLY.final, a.face0, 1, v.x, f.y - 20);
    hitstop = Math.max(hitstop, 0.16);                 // (knock sets its own freeze - make sure the final one lingers)
    if (v.action && v.action.type === 'hitstun' && !v.action.crit) v.action.dur += THROW_HITSTUN_BONUS;
  }
}

// One floor slam of the Broly throw - made to HURT: heavy freeze, big shake, an impact frame, the
// victim crumples on impact, blood/spit flies, the floor cracks, and a manga sound word pops up.
// (Damage isn't here - that's BROLY.slamHit / BROLY.final.)
const PAIN_WORDS = ['CRACK!', 'CRUNCH!', 'THUD!'];
function painfulSlam(v, hx, hy, idx, final) {
  if (!final) {
    v.damage += BROLY.slamHit.dmg;
    if (!v.transformed) v.ult = Math.min(ULT_MAX, (v.ult || 0) + BROLY.slamHit.dmg);
  }
  v.hitFlash = 0.1;
  v.squash = final ? -0.45 : -0.35;                                   // body crumples on impact
  hitstop = Math.max(hitstop, final ? 0.16 : 0.09);
  shake = Math.max(shake, final ? 26 : 20);
  impactFrame = Math.max(impactFrame, final ? 0.13 : 0.07);
  impactAt = { x: hx, y: hy - 10, ang: Math.PI / 2, all: final, focus: true, invert: final || idx % 2 === 1 };
  dust(hx, hy, final ? 26 : 18, final ? 2.8 : 2.4); ring(hx, hy);
  if (final) ring(hx, hy - 20);
  burst(hx, hy - 8, gore ? BLOOD : SWEAT, final ? 26 : 16, -Math.PI / 2, 1.3, final ? 560 : 460, { stain: gore });
  burst(hx, hy - 8, SWEAT, 8, -Math.PI / 2, 0.8, 520);                // spit
  burst(hx, hy, ['#cdb79a', '#b4b4bb', '#806b5a'], final ? 18 : 12, -Math.PI / 2, 1.3, 480);   // chunks of floor
  cracks.push({ x: hx, y: hy, life: 4, max: 4, seed: Math.random() * 1000, size: final ? 1.6 : 1 });
  painTexts.push({ x: hx + (Math.random() - 0.5) * 30, y: hy - 70, t: 0.6, max: 0.6, text: final ? 'KRAKOOM!' : PAIN_WORDS[idx % PAIN_WORDS.length], big: final });
  sfx.slam(); sfx.hit(final ? 1 : 0.85);
  if (final) sfx.slam();
}
// Floor cracks left by slams (fade out after a few seconds)
const cracks = [];
const painTexts = [];
// NO TEXT IN FIGHTS: the only words that pop up during a fight are the ULTIMATES' (and the X-ray bone breaks).
// Any pop-up word made while an ultimate is going on is tagged as an ultimate one; everything else stays hidden.
// (SHOW_FIGHT_TEXT = true brings all the other pop-ups back: DODGED!, PERFECT!, CLASH!, CRITICAL!...)
let SHOW_FIGHT_TEXT = false;   // (on in SANDBOX: the controls list and the fight text come back - see sandbox)
// SANDBOX MODE (home menu): a practice room - infinite lives, the full controls list on screen, and every old debug key
// working again (T cannons, B CPU mode, H hitboxes, 1-4 demos, M slow-mo, V / N swap characters, G blood, P style,
// R reset) + F fills every meter and 0 puts everyone back to 0%. Never online.
let sandbox = false;
// ...plus these, which always show: CLASH text (the clash and its power-bar duel) and CRITICAL hits
const KEEP_TEXTS = new Set(['CRITICAL!', 'WIN!', 'CLASH WON!', 'BROKEN!', 'YARRKO!']);
const ultRunning = () => !!ult || fighters.some(f => f.action && ['fallSun', 'kiBlade', 'nightLion', 'shipUlt', 'broadside', 'ultBeam', 'flameDragon', 'uiTransform', 'ssj2Cut', 'hL3Cut', 'ss1Cut', 'tsukuyomi', 'hDome', 'sgCut', 'fxSac', 'leeUlt', 'hGrindCut', 'ultStart', 'ultSeq'].includes(f.action.type));
painTexts.push = function (...items) { for (const p of items) if (p && p.ult === undefined) p.ult = ultRunning(); return Array.prototype.push.apply(this, items); };
function drawCracks() {
  for (const c of cracks) {
    const a = clamp(c.life / c.max * 1.5, 0, 1);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.strokeStyle = sketch ? '#222' : '#0e0c0c';
    ctx.lineCap = 'round';
    for (let k = 0; k < 7; k++) {                          // jagged lines spreading from the impact point
      const r = s => hash(c.seed + s);                                  // steady random per crack (no flicker)
      const side = k % 2 ? 1 : -1, len = (22 + r(k * 3) * 46) * c.size;
      ctx.lineWidth = (k < 2 ? 4 : 2.5) * (pixelMode ? 1.5 : 1);
      ctx.beginPath(); ctx.moveTo(c.x, c.y + 1);
      let x = c.x, y = c.y + 1;
      for (let s = 1; s <= 4; s++) {
        x += side * len / 4 + (r(k * 11 + s) - 0.5) * 6; y = c.y + 1 + r(k * 7 + s) * 9 * (s / 4) * c.size;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.fillStyle = sketch ? '#222' : '#1a1716';                   // crater dent
    ctx.beginPath(); ctx.ellipse(c.x, c.y + 2, 16 * c.size, 4 * c.size, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function doThrow(f, v, kind) {
  if (f.char === 'HAILIE' && kind === 'down') kind = 'portalLoop';   // HAILIE: DOWN THROW = the PORTAL LOOP (see stepPortalLoop)
  if (f.char === 'HAILIE' && (kind === 'forward' || kind === 'back')) {   // HAILIE: SIDE THROWS = the PORTAL HURL - straight at her nearest portal (no portal out: slammed into the ground)
    if (kind === 'back') f.face = -f.face;
    f.action = { type: 'land', t: 0, dur: 0.22 }; v.action = null; hailiePortalThrow(f, v); return;
  }
  if (kind === 'down' && CHARACTERS[f.char].downThrow === 'broly') kind = 'broly';   // Lance's down throw
  const own = CHARACTERS[f.char].throwKinds;                                          // Aiden's own throws
  const asked = kind;
  if (own && own[kind]) kind = own[kind];
  if (asked === 'back' && (kind === 'rko' || kind === 'volleySpike' || kind === 'masho' || kind === 'fkToss')) { f.face = -f.face; v.face = -v.face; }   // (BACK throw = the YARRKO: he spins round to do it the other way)
  if (kind === 'harvest' && (f.noScythe || (f.weapon && f.weapon !== 'scythe'))) kind = 'up';   // (Colby's up throw needs his scythe)
  const A = THROW_ANIM[kind];
  f.action = { type: 'throw', t: 0, dur: A.dur, rel: A.rel, kind, victim: v, face0: f.face, released: false };
  v.action = { type: 'thrown', t: 0, holder: f, kind };
  heelSay(f, 'shout');                                       // (Captain Heel shouts as he throws)
}

// Where the victim's feet are during the throw, relative to the thrower's feet
// (x = forward from where the thrower faced at the start, y = up/down, z = depth for 2.5D draw order)
function throwPath(kind, k) {
  if (kind === 'giantSwing') {                    // round and round at waist height, passing in front of and behind him
    const th = giantSwingAngle(k);
    return [52 * Math.cos(th), -16 + 6 * Math.sin(th * 2), Math.sin(th)];
  }
  if (kind === 'quadPress') {                     // hoisted straight up overhead and held at arm's length...
    if (k < 0.6) { const u = easeOut(k / 0.6); return [lerp(40, 4, u), lerp(0, -92, u), 0]; }
    return [4 + Math.sin(k * 60) * 2, -92 - (k - 0.6) * 20, 0];      // ...shaking with effort
  }
  if (kind === 'forward') {
    if (k < 0.45) { const u = k / 0.45; return [lerp(40, 20, u), lerp(0, -8, u), 0]; }
    const u = easeOut((k - 0.45) / 0.55); return [lerp(20, 74, u), lerp(-8, -50, u), 0];
  }
  if (kind === 'back') {
    const th = Math.PI * easeOut(k);
    return [40 * Math.cos(th), -22 * Math.sin(th) - 10 * k, -Math.sin(th)];   // passes BEHIND him (z < 0)
  }
  if (kind === 'up') {
    const th = (Math.PI / 2) * easeOut(k);
    return [36 * Math.cos(th), -110 * Math.sin(th), 0];
  }
  // down: lift, then slam
  if (k < 0.55) { const u = easeOut(k / 0.55); return [lerp(40, 26, u), lerp(0, -72, u), 0]; }
  const u = (k - 0.55) / 0.45; return [lerp(26, 56, u), lerp(-72, 0, u * u), 0];
}

function stepThrow(f, a, dt) {
  if (a.kind === 'broly') return stepBrolyThrow(f, a, dt);
  if (a.kind === 'legSlam') return stepLegSlam(f, a, dt);          // Colten's side throws
  if (a.kind === 'marineUp') return stepMarineUp(f, a, dt);        // Colten's up throw
  if (a.kind === 'marineStomp') return stepMarineStomp(f, a, dt);  // Colten's down throw
  if (a.kind === 'portalLoop') return stepPortalLoop(f, a, dt);   // Hailie's down throw
  if (a.kind === 'elbowDrop') return stepElbowDrop(f, a, dt);
  if (a.kind === 'piledriver') return stepPiledriver(f, a, dt);
  if (a.kind === 'fkChoke') return stepFkChoke(f, a, dt);         // Flame King's throws
  if (a.kind === 'fkToss') return stepFkToss(f, a, dt);
  if (a.kind === 'fkSlam') return stepFkSlam(f, a, dt);
  if (a.kind === 'rko') return stepRKO(f, a, dt);
  if (a.kind === 'throatCrush') return stepThroatCrush(f, a, dt);   // Colten's down throw
  if (a.kind === 'collarFlip') return stepCollarFlip(f, a, dt);    // Sevon's down throw
  if (a.kind === 'neckRun' || a.kind === 'neckRunBack') return stepNeckRun(f, a, dt);   // Colby's throws
  if (a.kind === 'harvest') return stepHarvest(f, a, dt);
  if (a.kind === 'thunderKnee') return stepThunderKnee(f, a, dt);
  if (a.kind === 'skySpin') return stepSkySpin(f, a, dt);
  if (a.kind === 'suplexStomp') return stepSuplexStomp(f, a, dt);   // Colbalias's throws
  if (a.kind === 'volleySpike') return stepVolleySpike(f, a, dt);
  if (a.kind === 'masho') return stepMasho(f, a, dt);           // Lance's grabs
  if (a.kind === 'beamCannon') return stepBeamCannon(f, a, dt);
  if (a.kind === 'godBind') return stepGodBind(f, a, dt);
  f.vx = approach(f.vx, 0, FRICTION * dt);
  if (a.released) return;
  const v = a.victim;
  const k = clamp(a.t / a.rel, 0, 1);
  const [px, py, pz] = throwPath(a.kind, k);
  v.x = f.x + px * a.face0; v.y = f.y + py; v.vx = 0; v.vy = 0;
  v.drawZ = pz;
  if (a.kind === 'back' && k >= 0.5) f.face = -a.face0;      // turns with the swing
  v.face = Math.sign(f.x - v.x) || -a.face0;                  // victim keeps facing the thrower
  if (a.kind === 'giantSwing') {                              // spinning round: he turns with them, they fly out flat
    const th = giantSwingAngle(k);
    f.face = Math.cos(th) >= 0 ? a.face0 : -a.face0;
    a.vspin = -Math.sign(Math.cos(th) || 1) * a.face0 * Math.PI / 2;
    if (Math.floor(th / Math.PI) !== Math.floor(giantSwingAngle(clamp((a.t - dt) / a.rel, 0, 1)) / Math.PI)) sfx.whoosh(true);
    if (Math.random() < dt * 50) ghosts.push({ fig: figureOf(v), life: 0.14, max: 0.14, color: '#ffffff' });
  }
  if (a.t >= a.rel) {
    a.released = true;
    v.drawZ = 0;
    v.action = null;
    const own = CHARACTERS[f.char].throwStats || {};
    sfx.launch(0.8);                                   // thrown: the launch sound
    knock(v, own[a.kind] || THROWS[a.kind], a.face0, f.revenge > 0 ? powerOf(f) : hypePower(f), v.x, v.y - 50);   // (Revenge powers up throws too)      // angles are relative to the starting facing
    godSpeedZap(f, v, THROWS[a.kind], v.x, v.y - 50);
    if (f.look && f.look.fireHits) { burst(v.x, v.y - 50, FIRE, 18, Math.PI / 2, 1.2, 450, { grav: -250 }); if (f.revenge > 0) consumeRevenge(f, v.x, v.y - 50); }
    if (v.action && v.action.type === 'hitstun' && !v.action.crit) v.action.dur += THROW_HITSTUN_BONUS;   // extra time to follow up
    if (a.kind === 'down') {
      shake = Math.max(shake, 14); dust(v.x, f.y, 18, 2.2); ring(v.x, f.y);
      sfx.slam();
      hitstop = Math.max(hitstop, 0.1);
    }
    if (a.kind === 'up') ring(v.x, v.y - 30);
    if (a.kind === 'back' || a.kind === 'forward') dust(f.x, f.y, 8, 1.4);
  }
}

function stepThrown(f, a, dt) {
  const h = a.holder;
  if (!h.action || h.action.type !== 'throw' || h.action.victim !== f || h.action.released) { f.action = null; f.drawZ = 0; }
}

// =====================================================================
//  FLY DASH (Lance): double-tap a direction to rocket toward the opponent.
//  Homes in if they're roughly that way. Contact = strong rush punch. Miss = he tumbles (punishable).
// =====================================================================
const FLY_DASH = { speed: 1500, dur: 0.288, recover: 0.5, cooldown: 0.4, chain: 2 };   // (chain: dashes in a row when NOT flying - any attack / grab resets it)
// LANCE'S + HUNTER'S FLIGHT (double-tap BLOCK in the air): he FLIES - free movement in every direction, no gravity. Double-tap K again while
// flying = his air dash straight at the opponent. A flat 5 SECONDS - then he's TIRED, drops out of it and falls, back to
// normal. Landing ends it too.
const LANCE_FLIGHT = { cap: 5, speed: 660, accel: 4200, dashes: 2 };   // (cap: seconds of flight - then he drops)   // (dashes: air dashes per flight - then he has to land / start a new flight to get them back)
const hasFlight = f => !!(f.look && (f.look.flyDash || f.look.flight) && !f.minion);   // (Lance - and HUNTER: just the flight, no Fly Dash on foot)
function startFlight(f) {
  f.flight = { t: 0, dashes: 0 }; f.running = false;
  f.ground = false; f.onPlatform = null; f.y -= 3; f.vy = Math.min(f.vy, -260);
  for (let k = 0; k < 2; k++) auraWaves.push({ x: f.x, y: f.y - 50, t: -k * 0.06, dur: 0.35, max: 110 + k * 30, color: kiColor(f) });
  burst(f.x, f.y - 40, [kiColor(f), '#ffffff'], 18, Math.PI / 2, 0.9, 420, { grav: 0 });
  painTexts.push({ x: f.x, y: f.y - 140, t: 0.6, max: 0.6, text: 'FLIGHT', big: false });
  sfx.whoosh(true);
}
function endFlight(f, tired) {
  if (!f.flight) return;
  f.flight = null;
  if (tired) { painTexts.push({ x: f.x, y: f.y - 140, t: 0.6, max: 0.6, text: 'TIRED', big: false }); f.vy = Math.max(f.vy, 120); }
}
function updateFlight(f, dt) {
  const F = f.flight; if (!F) return;
  const a = f.action;
  if (a && ['hitstun', 'grabbed', 'thrown', 'whipped', 'ultVictim', 'timeStop', 'ledge'].includes(a.type)) { endFlight(f); return; }   // (knocked out of the sky)
  F.t += dt;
  if (f.ground && F.t > 0.3) { endFlight(f); return; }                  // (touched down)
  if (F.t >= LANCE_FLIGHT.cap) { endFlight(f, true); return; }        // 5 SECONDS, flat: then he's TIRED and falls
  if (Math.random() < dt * 30) burst(f.x + (Math.random() - 0.5) * 30, f.y - 10 - Math.random() * 70, [kiColor(f), '#ffffff'], 1, Math.PI / 2, 0.5, 160, { grav: 0 });   // his aura trailing
}   // dur 0.32 -> 0.288 = 10% less distance
const RUSH_HIT = { dmg: 9, base: 430, growth: 6.5, angle: 38 };
function startFlyDash(f, dir) {
  let o = null;                                                               // the closest OPPONENT that way (never a teammate, never a clone)
  for (const t of fighters) {
    if (t === f || t.minion || allies(f, t) || t.respawnTimer > 0 || t.dead || t.out || Math.sign(t.x - f.x) !== dir) continue;
    if (!o || Math.hypot(t.x - f.x, t.y - f.y) < Math.hypot(o.x - f.x, o.y - f.y)) o = t;
  }
  let vx = dir, vy = 0;
  if (o && Math.sign(o.x - f.x) === dir && Math.abs(o.x - f.x) < 750) {   // home in on them
    const dx = o.x - f.x, dy = (o.y - 45) - (f.y - 45);
    vy = clamp(dy / Math.abs(dx || 1), -0.7, 0.7);                          // up to ~35 degrees up/down
    const len = Math.hypot(1, vy); vx = dir / len; vy = vy / len;
  }
  f.face = dir;
  f.action = { type: 'flydash', t: 0, dur: FLY_DASH.dur, vx: vx * FLY_DASH.speed, vy: vy * FLY_DASH.speed, ghostT: 0 };
  if (f.flight) f.flight.dashes = (f.flight.dashes || 0) + 1;      // (counts against this flight's two)
  else f.dashChain = (f.dashChain || 0) + 1;                       // (not flying: two in a row, then another move resets it - see startAttack)
  if (!f.ground) f.flyUsed = true;
  f.flyCD = FLY_DASH.cooldown;
  f.ground = false; f.y -= 1;
  burst(f.x, f.y - 45, [kiColor(f), '#ffffff'], 14, dir > 0 ? Math.PI : 0, 0.5, 500, { grav: 0 });
  sfx.whoosh(true); sfx.vanish();
}
function stepFlyDash(f, a, dt) {
  f.vx = a.vx; f.vy = a.vy;
  a.ghostT -= dt;
  if (a.ghostT <= 0) { a.ghostT = 0.025; ghosts.push({ fig: figureOf(f), life: 0.2, max: 0.2, color: kiColor(f) }); }
  // Rush punch on contact
  const S = f.look && f.look.rage ? hScale(f) : 1, R = 34 * S;      // (Hunter: as big as he is)
  const hx = f.x + f.face * 30 * S, hy = f.y - 50 * S;
  ubSweep(f, hx, hy, R, RUSH_HIT.dmg * powerOf(f), f.face, a, 'rush');
  for (const t of fighters) {
    if (t === f || allies(f, t) || t.respawnTimer > 0) continue;   // (he flies right past his teammates)
    if (!circleHitsFighter(hx, hy, R, t)) continue;
    if (applyHit(t, RUSH_HIT, f.face, powerOf(f), hx, hy, { fighter: f })) {
      if (f.action === a) {                              // (unless he got perfect-blocked)
        f.action = { type: 'land', t: 0, dur: 0.16 };
        f.vx = -f.face * 150; f.vy = -200;
      }
      return;
    }
  }
  if (a.t >= a.dur) {                                    // MISSED: tumbles out of it, wide open
    f.action = { type: 'flyRecover', t: 0, dur: FLY_DASH.recover };
    f.vx = a.vx * 0.35; f.vy = a.vy * 0.2;
  }
}

// =====================================================================
//  PERFECT BLOCK + COUNTER
//  Block within PARRY_WINDOW seconds of a hit landing: no shield damage, the attacker staggers,
//  and you instantly fire your counter attack. Projectiles get reflected back instead.
// =====================================================================
// (just the perfect block's flash and sound - for a hit that's part of a cutscene, where nobody gets staggered)
// PERFECT BLOCK REWARD: 2 Z vanish charges back (whatever got perfect-blocked)
function parryRestoreZ(def) { if (!def || def.minion) return; const before = def.dodgeCount || 0; def.dodgeCount = Math.max(0, before - 2); if (def.dodgeCount < before) painTexts.push({ x: def.x, y: def.y - 120, t: 0.6, max: 0.6, text: '+' + (before - def.dodgeCount) + ' Z', big: false }); }
// EVERYTHING is perfect-blockable - grabs and command grabs too: a block pressed right as they arrive stops it, and the
// grabber staggers. (Call at the moment of contact; true = it was perfect-blocked.)
function grabParried(f, t, hx, hy) {
  if (!(t.shielding && t.shieldAge <= PARRY_WINDOW && parryRoll(t))) return false;
  perfectBlock(t, { fighter: f }, hx ?? t.x, hy ?? t.y - 55); return true;
}
function perfectBlockFx(def, hx, hy) {
  def.lastParryAt = time;
  def.parryFlash = 0.6; parryRestoreZ(def); if (!playPerfectShield()) sfx.parry(); if (soundOn && actx) smashClip('parry', 0.75);
  burst(hx, hy, ['#ffd23f', '#fff3a8', '#ffffff'], 34, 0, Math.PI, 700, { grav: 200 }); ring(def.x, def.y - 40);
  painTexts.push({ x: def.x, y: def.y - 150, t: 0.9, max: 0.9, text: 'PERFECT BLOCK!', big: true });
  hitstop = Math.max(hitstop, 0.15);
}
function perfectBlock(def, src, hx, hy) {
  def.lastParryAt = time;                          // (a perfect block can't be the start of a double-tap - see blockCleanDbl)
  def.parryFlash = 0.6; parryRestoreZ(def);
  if (!playPerfectShield()) sfx.parry();      // your Smash perfect shield sound (synth fallback if it isn't loaded)
  if (soundOn && actx) smashClip('parry', 0.75);   // + its own crack (that sound is ONLY for perfect blocks)
  def.shieldHP = SHIELD_MAX;
  hitstop = Math.max(hitstop, 0.22);
  shake = Math.max(shake, 10);
  burst(hx, hy, ['#ffd23f', '#fff3a8', '#ffffff'], 34, 0, Math.PI, 700, { grav: 200 });
  for (let i = 0; i < 6; i++) bolt(hx, hy, i / 6 * Math.PI * 2 + Math.random() * 0.4, 60 + Math.random() * 50, 0.18, '#ffd23f');
  particles.push({ x: hx, y: hy, vx: 0, vy: 0, life: 0.2, max: 0.2, r: 30, type: 'impact' });
  ring(def.x, def.y - 40);

  if (src.shot && (src.beam || src.shot.kind === 'beam')) {   // a BEAM (the Kamehameha - even the ultimate one): DISSIPATED
    const s = src.shot;
    s.life = 0; s.len = Math.min(s.len || 0, Math.abs((def.x - s.x)));
    burst(hx, hy, [s.color || '#9be7ff', '#ffffff'], 40, 0, Math.PI, 800, { grav: 0 }); ring(hx, hy);
    painTexts.push({ x: def.x, y: def.y - 150, t: 0.7, max: 0.7, text: 'DISSIPATED!', big: true });
    const o = s.owner;
    if (o && fighters.includes(o) && o.respawnTimer <= 0 && o.action && ['attack', 'ultBeam'].includes(o.action.type)) { o.action = { type: 'parried', t: 0, dur: PARRY_STUN }; o.comboTimer = 0; }
    def.shielding = false; def.action = null; def.opening = PARRY.opening;
    return;
  }
  if (src.shot) {                                  // reflect the projectile back, faster and stronger
    // (no Tenma Kiai blast any more - perfect blocks never counter-attack; the shot just flies back)
    const s = src.shot;
    s.owner = def; s.color = def.energy;
    s.vx = -s.vx * 1.3; s.vy = -s.vy * 0.5;
    s.mult *= 1.3; s.life = 1.2; s.hit = new Set();
    s.reflected = true;
    return;
  }
  let atk = src.fighter;
  if (!atk) return;
  // Parrying one of Colbalias's STRING CLONES staggers HIM (it's his attack) - the clone just bursts. That keeps the
  // parry rally going between the two players instead of it dying on a clone.
  if (atk.strikeClone && atk.owner && !atk.owner.minion && atk.owner.respawnTimer <= 0 && !ult && fighters.includes(atk.owner)) {
    killMinion(atk, false); atk = atk.owner;
  }
  // NO automatic counter any more - a perfect block is an OPENING. The attacker staggers (and can still try to
  // parry YOUR punish - see 'reparry'), while you drop your shield instantly and your next attack comes out fast.
  // So two equal fighters can trade parries back and forth, each waiting for the other to slip.
  const away = Math.sign(atk.x - def.x) || atk.face * -1;
  if (atk.action && atk.action.type === 'attack' && atk.action.helper && atk.action.helper.strikeClone) killMinion(atk.action.helper, true);
  atk.action = { type: 'parried', t: 0, dur: PARRY_STUN };
  atk.vx = away * 220;
  atk.comboTimer = 0;
  def.shielding = false; def.action = null;
  def.face = away;
  def.opening = PARRY.opening;                    // (a quicker punish - see startAttack)
  def.dodgeBuf = 0;
  painTexts.push({ x: def.x, y: def.y - 150, t: 0.5, max: 0.5, text: 'OPENING!', big: false });
}

// =====================================================================
//  CLASH
//  Both fighters swing with the same button at almost the same moment: they lock up, trade
//  blows face to face, then both spring backward and land at neutral together.
// =====================================================================
let clashText = null;
// CLASH STYLES: who fights a clash with what. Each spot of the clash he uses the NEXT of his keys (so it's a different
// swing at every stop), and its blows throw that weapon's sparks / sound. (Everyone else: the move they clashed with.)
//   COLBY      - the SCYTHE (not if it's thrown / stuck in the floor: then his kicks)
//   HAILIE     - her KNIFE
//   COLTEN     - whatever he's holding: chainsword / axe / power sword swings - his fists, if that's his loadout
//   COLBALIAS  - he doesn't fight it at all: his CLONES do, while he stands back with his arms folded (and still zips
//                round the map with the clash - they come with him). See js/79-clash-light.js.
const CLASH_STYLE = {
  COLBY:  { keys: ['neutralRanged', 'scythe3', 'scythe2', 'upGround', 'counter'], spark: ['#ffffff', '#c9b8ff', '#8a6bff'], sfx: 'scythe' },
  HAILIE: { keys: ['jab2', 'jab3', 'jab', 'bair'], spark: ['#ffffff', '#dff6ff', '#ff4d5e'], sfx: 'knife' },
  COLTEN: { keys: ['jab', 'jabB', 'upGround', 'bair', 'dashAttack'], fist: ['jab', 'jab3', 'runAttack'], spark: ['#ffffff', '#ffb347', '#ff6a00'], sfx: 'colten' },
  COLBALIAS: { keys: ['hookKick', 'hellCross', 'upGround', 'jab2', 'dashAttack'], air: ['fair', 'nair', 'bair', 'uair'], spark: ['#ffffff', '#ff3b3b', '#7a0a1a'], sfx: 'clone', clones: true },
};
function clashStyleOf(p) {
  if (!p || p.minion) return null;
  const st = CLASH_STYLE[p.char]; if (!st) return null;
  if (p.char === 'COLBY' && p.noScythe) return null;
  if (p.char === 'COLTEN' && (p.colMelee === 'fist' || coltenFist(p))) return { ...st, keys: st.fist };
  return st;
}
// the move a fighter's clash pose comes from right now (k = which spot of the clash they're at; alt = the second clone's)
function clashMoveOf(p, a, alt = false) {
  const st = clashStyleOf(p), k = Math.max(0, (a.duel && a.duel.stop) || 0);
  const keys = st ? (alt && st.air ? st.air : st.keys) : null;
  if (keys) for (let i = 0; i < keys.length; i++) { const m = p.moveset[keys[(k + i) % keys.length]]; if (m && m.wind && m.strike) return m; }
  return p.moveset[a.key] || p.moveset.jab;
}
// a clash blow's sound, for whoever's swinging it
function clashBlowSfx(p) {
  const st = clashStyleOf(p); if (!st) return;
  if (st.sfx === 'colten') coltenSwing(p, 'vary', 0.55);
  else if (st.sfx === 'knife') sfx.knife(0.6);
  else if (st.sfx === 'scythe') sfx.cut(0.5);
}
function startClash(a, b, keyA, keyB) {
  // A SHADOW CLONE never gets a clash: whoever clashed with it just blows it away with one mighty hit,
  // and it bursts into smoke. (Two clones clashing: both go.)
  if (a.minion || b.minion) {
    if (a.minion && b.minion) { smashClone(b, a); smashClone(a, b); }
    else if (a.minion) smashClone(b, a); else smashClone(a, b);
    return;
  }
  const mid = (a.x + b.x) / 2;
  const side = Math.sign(a.x - b.x) || -1;           // which side of the middle `a` is on
  const duel = { p: [a, b], stop: -1, stopStart: time, lock: [null, null], off: [0, 0.3], target: [0, 0], wins: [0, 0], done: new Set(), last: -1, flash: null };
  duel.path = clashPath({ x: mid, y: (a.y + b.y) / 2 });
  clashNewStop(duel, 0);
  for (const [f, other, key, s] of [[a, b, keyA, side], [b, a, keyB, -side]]) {
    f.face = -s;                                      // face each other
    f.action = { type: 'clash', t: 0, dur: CLASH_TIME, key, other, anchorX: mid + s * 34, anchorY: f.y,
                 homeX: mid + s * 34, homeY: f.y, side: s,              // (where they come back to at the end)
                 leader: f === a, beat: -1, parity: f === a ? 0 : 1, duel };
    f.vx = 0; f.vy = 0;
    f.comboTimer = 0; f.atkBuf = f.spcBuf = f.jumpBuf = f.dodgeBuf = 0;
  }
  clashText = { x: mid, y: Math.min(a.y, b.y) - 120, t: 0.6 };
  sfx.clash(true); sfx.vanish(1.3);                     // DBZ zip as they lock up
  hitstop = Math.max(hitstop, 0.09);                    // (one beat to see who it is - then they're gone)
  shake = Math.max(shake, 14);
  // Big impact frame as they lock up
  impactFrame = 0.08;
  impactAt = { x: mid, y: Math.min(a.y, b.y) - 55, ang: 0, all: true, focus: true };
  burst(mid, Math.min(a.y, b.y) - 50, ['#ffffff', '#ffd23f'], 30, 0, Math.PI, 800, { grav: 100 });
}

// The places they'll slam together, one every CLASH_BLOW - where it started, then round the arena, and back home - and how the
// two beams get to each one: they shoot off in OPPOSITE directions, turn round, and come back at each other to meet in the
// middle. Rolled fresh every time: which way they split, how far each goes, how wide it turns and which way it curls.
// (go: for each of the two, the curve's control points [x1, y1, x2, y2])
function clashPath(home) {
  const n = (CLASH_STOPS - 1) * CLASH_BLOWS, rnd = (a, b) => a + (b - a) * Math.random();
  // (THE RING: the clash stays over the ring. TIME CHAMBER: inside its linked sides - past them it'd wrap them every frame)
  const zL = stageDef.ring ? ringL() + 40 : stageDef.chamber ? CHAMBER.l + 150 : STAGE.x;
  const zW = stageDef.ring ? RING.w - 80 : stageDef.chamber ? CHAMBER.r - CHAMBER.l - 300 : STAGE.w;
  const path = [{ x: home.x, y: home.y - 55 }], far = Math.min(zW, 1300);
  let lastAng = Math.random() * Math.PI;
  for (let k = 1; k <= n; k++) {
    const P = path[k - 1], Q = { x: home.x, y: home.y - 55 };
    if (k < n) for (let i = 0; i < 6; i++) {                          // (somewhere clear of the last one)
      Q.x = zL + zW * rnd(0.27, 0.73); Q.y = floorAt(Q.x) - rnd(75, 480);
      if (Math.hypot(Q.x - P.x, Q.y - P.y) > 210) break;
    }
    const mx = (P.x + Q.x) / 2, my = (P.y + Q.y) / 2, floor = floorAt(mx) - 34, roof = floor - 590;
    // which way they split: a line through the middle that both have room to fly along, and never near the last one
    let best = null;
    for (let i = 0; i < 9; i++) {
      const ang = Math.random() * Math.PI, r = far * rnd(0.36, 0.52), skew = rnd(0.8, 1.2);
      const T = [[1, skew], [-1, 2 - skew]].map(([s, m]) => ({ x: clamp(mx + Math.cos(ang) * r * m * s, zL - 40, zL + zW + 40), y: clamp(my + Math.sin(ang) * r * m * s, roof, floor) }));
      const turn = Math.abs(Math.sin(ang - lastAng)), room = Math.min(...T.map(q => Math.hypot(q.x - mx, q.y - my)));
      const score = Math.min(room, 330) + Math.min(turn, 0.5) * 260;
      if (!best || score > best.score) best = { score, ang, T };
    }
    lastAng = best.ang;
    if (Math.random() < 0.5) best.T.reverse();
    const curl = Math.random() < 0.5 ? 1 : -1, mirror = Math.random() < 0.4 ? -1 : 1;   // (both curling the same way = a swirl; mirrored = a heart)
    Q.go = best.T.map((q, i) => {                                     // (the curve that turns round at q)
      const cx = (q.x * 8 - P.x - Q.x) / 6, cy = (q.y * 8 - P.y - Q.y) / 6, dx = q.x - mx, dy = q.y - my; let w = Math.max(rnd(0.35, 0.75), 220 / Math.max(60, Math.hypot(dx, dy))) * curl * (i ? mirror : 1);
      if (Math.hypot(Q.x - P.x + 2 * dy * w, Q.y - P.y - 2 * dx * w) < 320) w = -w;   // (curling that way it'd stop dead at the turn - a sharp corner, not a curve)
      return [cx - dy * w, cy + dx * w, cx + dy * w, cy - dx * w];
    });
    path.push(Q);
  }
  return path;
}
// They SLAM together at meeting point k (both of them are put there; home and after: back in their own spots, face to face)
function clashMeet(f, a, k) {
  const o = a.other, oa = o.action, P = a.duel.path[k];
  for (const [g, ga] of [[f, a], [o, oa]]) {
    ga.cur = ga.side;
    if (!P || k >= a.duel.path.length - 1) { ga.anchorX = ga.homeX; ga.anchorY = ga.homeY; }
    else { ga.anchorX = P.x + ga.side * 34; ga.anchorY = P.y + 55; }
    g.x = ga.anchorX; g.y = ga.anchorY; g.face = -ga.side;
  }
}
// ---- the CLASH POWER BAR duel ----
const clashBarVal = (D, i) => 100 * (((time - D.stopStart) / CLASH_BAR.period + D.off[i]) % 1);
function clashNewStop(D, stop) {
  D.stop = stop; D.stopStart = time; D.lock = [null, null];
  D.off = [Math.random() * 0.45, Math.random() * 0.45];             // the two bars don't move in step
  D.target = D.p.map(g => {                                         // CPUs: how high they'll try to stop it
    const lv = (g.cpuLevel || DUMMY_MODES[dummyMode] || 'AI NORMAL').slice(3), r = CLASH_BAR.cpu[lv] || CLASH_BAR.cpu.NORMAL;
    return lerp(r[0], r[1], Math.random());
  });
}
function clashLockInput(f, a, inp) {
  const D = a.duel; if (!D) return;
  const i = D.p.indexOf(f); if (i < 0 || D.lock[i] !== null) return;
  const v = clashBarVal(D, i);
  const cpu = f.controller === 'dummy';
  // ONE press of the PHYSICAL (J) or RANGED (K) button stops your bar where it is - no mashing, it fills on its own
  if (cpu ? (v >= D.target[i] && time - D.stopStart > 0.06) : (inp && (inp.atkTap || inp.spcTap))) {
    D.lock[i] = v;
    f.atkBuf = 0; f.spcBuf = 0;                                      // (the press is used up - no stray attack after the clash)
    sfx.clashLock(v);
  }
}
function clashResolve(D, k) {                                       // who won the exchange at spot k
  if (D.done.has(k)) return;
  D.done.add(k);
  const v = D.lock.map((l, i) => l !== null ? l : clashBarVal(D, i) * CLASH_BAR.missMul);
  const w = v[0] > v[1] + 0.5 ? 0 : v[1] > v[0] + 0.5 ? 1 : -1;
  D.last = w; D.flash = { w, t: 0.35, v };
  if (w < 0) return;
  const W = D.p[w], L = D.p[1 - w];
  D.wins[w]++;
  L.damage += CLASH_BAR.winDmg * powerOf(W); L.hitFlash = 0.1;
  if (!L.transformed) L.ult = Math.min(ULT_MAX, (L.ult || 0) + CLASH_BAR.winDmg);
  const mx = (W.x + L.x) / 2, my = W.y - 55;
  burst(L.x, L.y - 55, ['#ffffff', '#ffd23f', W.color || '#ffd23f'], 16, Math.sign(L.x - W.x) > 0 ? 0 : Math.PI, 0.6, 650, { grav: 200 });
  particles.push({ x: L.x, y: L.y - 55, vx: 0, vy: 0, life: 0.1, max: 0.1, r: 22, type: 'impact' });
  painTexts.push({ x: W.x, y: W.y - 150, t: 0.45, max: 0.45, text: 'WIN!', big: false });
  shake = Math.max(shake, 10); sfx.hit(0.8);
}
function stepClash(f, a, dt, inp) {
  const oa = a.other.action;
  // INTERRUPTED: the other one got hit out of it (a projectile already flying, or another player): it's over
  if ((!oa || oa.type !== 'clash' || oa.other !== f) && a.t < a.dur) {   // (at the very end they finish one after the other - that's not a break)
    f.action = null; f.vx = (Math.sign(f.x - a.other.x) || -f.face) * 260; f.vy = Math.min(f.vy, 0);
    painTexts.push({ x: f.x, y: f.y - 140, t: 0.5, max: 0.5, text: 'BROKEN!', big: false });
    return;
  }
  // Hold position face to face (in the air too)
  const back = f.char === 'COLBALIAS' && a.key !== 'grab' && clashStyleOf(f) ? (a.cur !== undefined ? a.cur : a.side) * 72 : 0;   // (COLBALIAS: stood back - his clones are in there)
  f.x = lerp(f.x, a.anchorX + back, 0.35);
  f.y = a.anchorY;
  f.vx = 0; f.vy = 0;
  clashLockInput(f, a, inp);                                        // press attack = lock in your power bar
  // The leader runs the show: they SLAM together at one point after another, never stopping (no freezes: it has to flow),
  // and the last stretch is the flurry back exactly where the clash started
  if (a.leader) {
    const D = a.duel;
    if (D && D.flash) { D.flash.t -= dt; if (D.flash.t <= 0) D.flash = null; }
    const stop = Math.floor(a.t / CLASH_STOP);
    if (stop !== a.stop && stop < CLASH_STOPS) {
      if (D && a.stop !== undefined) { clashResolve(D, a.stop); clashNewStop(D, stop); }   // that spot's duel is decided
      a.stop = stop;
      if (stop > 0 && stop % 2 === 0) sfx.vanish(1.1);              // the Z vanish zip
    }
    if (D && a.t >= a.dur - 0.02) clashResolve(D, CLASH_STOPS - 1);   // the final one
    const n = Math.floor(a.t / CLASH_BLOW + 1e-6);
    if (n > (a.blowN || 0) && n < CLASH_STOPS * CLASH_BLOWS) {
      a.blowN = oa.blowN = n;
      const first = n % CLASH_BLOWS === 0;
      clashMeet(f, a, n);
      const mx = (a.anchorX + oa.anchorX) / 2, my = (a.anchorY + oa.anchorY) / 2 - 55;
      const swinger = (n + a.parity) % 2 === 0 ? f : a.other, sst = a.key === 'grab' ? null : clashStyleOf(swinger);   // (whose weapon it is this time)
      burst(mx, my, sst ? sst.spark : ['#ffffff', '#ffd23f', '#fff3a8'], first ? 16 : 10, 0, Math.PI, 760, { grav: 60 });
      if (sst && sst.sfx !== 'clone') clashBlowSfx(swinger);
      shake = Math.max(shake, first ? 9 : 5);
      sfx.clash(false);
      // every exchanged blow chips BOTH fighters a little (a clash is worth something, ~4.5% each in total)
      for (const g of [f, a.other]) {
        g.damage += CLASH_CHIP; g.hitFlash = 0.05;
        if (!g.transformed) g.ult = Math.min(ULT_MAX, (g.ult || 0) + CLASH_CHIP);
      }
    }
    if (a.t >= CLASH_HOME) {                                        // the flurry: blows landing too fast to count (just the sound of them)
      const q = Math.floor((a.t - CLASH_HOME) / 0.075);
      if (q !== a.flurryN) { a.flurryN = q; if (q > 0) { sfx.clash(false); if (q % 2) clashBlowSfx(q % 4 === 1 ? f : a.other); } }
    }
  }
  if (a.t >= a.dur) {
    // Spring back: both reset to neutral at the same time (from where the clash started)
    if (a.anchorX !== a.homeX || a.anchorY !== a.homeY) { a.anchorX = a.homeX; a.anchorY = a.homeY; f.x = a.homeX; f.y = a.homeY; }
    const D = a.duel;
    if (D) clashResolve(D, CLASH_STOPS - 1);
    const fin = D ? D.last : -1, me = D ? D.p.indexOf(f) : -1;
    if (fin >= 0 && me === fin) {                                   // WON THE LAST ONE: free right away, facing them
      f.action = null; f.vx = 0; f.vy = 0; f.face = Math.sign(a.other.x - f.x) || f.face;
      f.airJumps = AIR_JUMPS; f.airDodges = AIR_DODGES; f.upSpecialUsed = false; f.flyUsed = false;
      painTexts.push({ x: f.x, y: f.y - 160, t: 0.7, max: 0.7, text: 'CLASH WON!', big: true });
      ring(f.x, f.y - 40); impactFrame = 0.1; impactAt = { x: f.x, y: f.y - 55, ang: 0, all: true, focus: true, invert: true }; hitstop = Math.max(hitstop, 0.1);
      sfx.clash(true);
      return;
    }
    if (fin >= 0 && me === 1 - fin) {                               // LOST IT: left stunned, popped up in front of them
      f.action = { type: 'hitstun', t: 0, dur: CLASH_BAR.finalStun };
      f.vx = (Math.sign(f.x - a.other.x) || -f.face) * 120; f.vy = -380; f.ground = false; f.y -= 2;
      return;
    }
    const away = Math.sign(f.x - a.other.x) || -f.face;
    f.action = null;
    f.vx = away * 680; f.vy = -720;
    f.ground = false; f.y -= 2;
    f.invuln = 0.25;
    f.airJumps = AIR_JUMPS; f.airDodges = AIR_DODGES; f.upSpecialUsed = false; f.flyUsed = false;
    dust(f.x, f.y, 10, 1.5);
    if (a.leader) {
      const mx = (f.x + a.other.x) / 2;
      ring(mx, f.y - 40); shake = Math.max(shake, 16);
      sfx.clash(true);
      // Final big impact frame as they break apart
      impactFrame = 0.12;
      impactAt = { x: mx, y: f.y - 55, ang: 0, all: true, focus: true, invert: true };
      hitstop = Math.max(hitstop, 0.12);
      burst(mx, f.y - 55, ['#ffffff', '#ffd23f', '#fff3a8'], 40, 0, Math.PI, 900, { grav: 150 });
    }
  }
}

// =====================================================================
//  ULTIMATE
//  Meter: +damage you take, +1% every 2 seconds, kept when you die. At 100%, press I.
//  Activation lunge -> if it connects: teleporting FLURRY -> FINAL slash -> (Colby) CUTSCENE -> launch.
// =====================================================================
const ULT_MAX = 100, ULT_PASSIVE = 0.5;   // passive: 0.5 per second = 1% every 2 seconds
const ULT_GAIN = 1;
// PER-CHARACTER ULT METER: gain = how fast it fills (x normal); oncePerStock = only ONE transformation per stock (the meter
// stays empty after it till he loses a stock)
const CHAR_ULT = { HUNTER: { gain: 0.45, oncePerStock: true } };
// AFTER AN ULTIMATE: for ULT_NERF.time seconds (counted once he's out of his transformation) every bit of ult meter he gains
// is halved - so ultimates can't come round again straight away (see the update() wrapper)
const ULT_NERF = { time: 15, gain: 0.5 };                         // meter gained per 1% of damage taken (lower = ultimates come less often)
const FLURRY_TIME = 2.3, FINAL_TIME = 0.8, CUT_TIME = 3.4;
let ult = null;          // the running ultimate sequence (the rest of the game pauses while it plays)
let ultBanner = null;    // big "ULTIMATE" banner when one is activated
const DOUBLE_ULT = { hold: 0.35 };   // Colbalias: hold I this long (with a full bar) to transform instead of firing an ultimate
// played by a person (keyboard / controller / online) - not the CPU and not a clone
const humanControlled = f => !f.minion && !!f.controller && (f.controller === 'keyboard' || f.controller === 'net' || f.controller.startsWith('pad'));

function startUltimate(f, alt = false, up = false, side = false) {   // (side = LEFT/RIGHT held: a side ultimate, if they have one - Colby's Primary Lotus)   // (up = UP was held: a third ultimate, if they have one - Lance's Final Explosion)          // alt = DOWN was held: the character's second ultimate (if they have one)
  if (f.noScythe && !(f.char === 'COLBY' && mirrorOf(f) && CHARACTERS.COLBY.ult.reaperGod && !(f.lastInp && f.lastInp.down))) returnScythe(f);   // the scythe flies back to his hand for the ultimate (not with his MIRROR out for God of Combat - it fights it WITH him)
  // Power depends on how much meter is left: right after transforming = 100%, nearly drained = 50%
  f.ultPower = 0.5 + 0.5 * clamp((f.ult || 0) / ULT_MAX, 0, 1);
  if (f.look && f.look.doubleUlt) {                 // COLBALIAS: TWO BARS - the ultimate cashes in the bar he's transformed on (power by what's left of IT)
    const fl = f.tfFloor || 0;
    f.ultPower = 0.5 + 0.5 * clamp(((f.ult || 0) - fl) / (ULT_MAX / 2), 0, 1); f.ult = fl;
  } else f.ult = 0;
  f.ultBuf = 0; f.atkBuf = f.spcBuf = f.grabBuf = 0;
  f.shielding = false; f.ultNerfT = ULT_NERF.time;           // (half meter gain for a while - see ULT_NERF)
  const C = CHARACTERS[f.char], def = (alt && C.altUlt) || (up && !alt && C.upUlt) || (side && !alt && !up && C.sideUlt) || (f.hForm === 3 && C.l3Ult) || C.ult || {};   // (Hunter at Legendary 3: the Dragon Fist)
  if (f.ubUlting) f.ultPower = def.beamUlt || def.statue || def.legion || def.hunterMove === HUNTER_ERASER ? 1 : UB_ULT.dmg;   // (off an ULT BALL: full power, +50% unless it has its own buff)
  if (cage && cage.owner === f && !def.ship) breakCage();   // (Aiden's cage comes down when he goes for an ultimate - except the
                                                            //  PIRATE SHIP SLAM: it stays, so everyone caged is a guaranteed hit)
  heelSay(f, 'roar');
  f.action = def.hunterMove ? hunterUltAction(f, def.hunterMove)             // Hunter: Eraser Cannon / Gigantic Roar
           : def.beamUlt ? { type: 'ultBeam', t: 0, phase: 'charge' }      // Lance: charge + full-screen Kamehameha
           : def.cAirStrike ? { type: 'cAirStrike', t: 0 }                  // Colten: AIR SUPPORT
           : def.cruelSun ? { type: 'cruelSun', t: 0, songT: 0, x0: f.x, y0: f.y, ev: new Set() }   // Colten: THE SUN
                         : { type: 'ultStart', t: 0, dur: def.rush ? 0.6 : def.godChidori ? 0.95 : def.ecw ? ECW.crouch + ECW.waveTime + 0.3 : 0.8, def };
  if (def.dragon) startFlameDragon(f);             // Sevon: the Flame Dragon
  if (def.ship) startShipUlt(f);                   // Aiden: the pirate ship
  if (def.broadside) startBroadside(f);            // Captain Heel: Broadside Barrage (65-broadside.js)
  if (def.leeLotus) startLeeLotus(f);              // Colby: Primary Lotus (Rock Lee vs Gaara)
  if (def.hKunaiUlt) startHailieKunaiUlt(f);       // Hailie: Kunai Barrage
  if (def.hDome) startHailieDome(f);               // Hailie: Hall of Portals (73-portal-dome-3d.js)
  if (def.hRasenDrop) startHailieRasenDrop(f);     // Hailie: Rasengan Drop
  if (def.cOnePunch) startColtenOnePunch(f);       // Colten: One Punch
  if (def.reaperGod) startReaperGod(f);            // Colby: God of Combat
  if (def.kiBlade) startKiBlade(f);                // Lance Jr: Endless Ki Blade
  if (def.nightLion) startNightLion(f);            // Lance: Night Lion
  if (def.amaterasu) startAmaterasu(f);            // Flame King: Amaterasu
  if (def.fkBeam) playPbSong(f, def.windTime + 0.4);   // (+0.4: the freeze as it starts)   // Flame King: Prominence Burn (its sound)
  if (def.cAirStrike) startColtenAirStrike(f);     // Colten: Air Support
  if (def.megazord) { startMegazord(f, false); return; }   // Sevon: Samurai Megazord
  if (def.cruelSun) playSunSong(f);                // Colten: THE SUN (its music)
  ultBanner = { t: 1.1, name: def.name || 'ULTIMATE', color: f.color, who: f };
  hitstop = Math.max(hitstop, 0.4);                // dramatic freeze as it starts
  impactFrame = 0.12; impactAt = { x: f.x, y: f.y - 50, ang: 0, all: true, focus: true, invert: true };
  shake = Math.max(shake, 10);
  sfx.parry(); sfx.clash(true);
  if (def.statue) { ultTrack(playBuffer(neteroVoiceBuf, 1.0)); f.gyVoiceT = time; }   // Colbalias: "99 hands" as he activates it (gyVoiceT: the statue's opening volley is timed off it)
}

function stepUltStart(f, a, dt) {
  const def = a.def || CHARACTERS[f.char].ult;
  // LANCE - IT'S MY TURN: a MACH-SPEED dash punch. Whoever it touches is pulled into the ultimate.
  if (def.rush) {
    if (a.t >= 0.1 && !a.lunged) { a.lunged = true; f.vx = f.face * RUSH.dash; f.vy = 0; sfx.whoosh(true); sfx.vanish(0.8); burst(f.x, f.y - 50, [kiColor(f), '#ffffff'], 16, f.face > 0 ? Math.PI : 0, 0.5, 600, { grav: 0 }); }
    if (!a.lunged) { f.vx = approach(f.vx, 0, FRICTION * dt); return; }
    if (!f.ground) f.vy = 0;
    if (a.t > 0.1 + RUSH.dashTime) { f.vx = approach(f.vx, 0, FRICTION * 3 * dt); return; }   // missed
    a.ghostT = (a.ghostT || 0) - dt;
    if (a.ghostT <= 0) { a.ghostT = 0.015; ghosts.push({ fig: figureOf(f), life: 0.22, max: 0.22, color: kiColor(f) }); }
    const hx = f.x + f.face * 40, hy = f.y - 60;
    for (const t of fighters) {
      if (t === f || allies(f, t) || t.respawnTimer > 0 || t.halo > 0 || isIntangible(t) || t.dead || t.poofT > 0) continue;
      if (circleHitsFighter(hx, hy, 52, t)) { if (!dashUltParried(f, t, hx, hy)) startUltSequence(f, t, def); return; }   // (a perfect block repels it)
    }
    return;
  }
  // COLBY - GOD SPEED: LIGHTNING BLADE: a beat to light the Chidori, then a lightning-fast RUSH straight ahead. It has
  // to connect (a whiff wastes the meter); a Z vanish / roll slips it. If it lands, the whole sequence plays.
  if (def.godChidori) {
    const G = GOD_CHIDORI, fist = { x: f.x + f.face * 26, y: f.y - 48 };
    if (a.t >= G.rushWind && !a.lunged) { a.lunged = true; f.vx = f.face * G.rushSpeed; f.vy = 0; sfx.whoosh(true); sfx.vanish(0.9); burst(f.x, f.y - 50, G.blue, 16, f.face > 0 ? Math.PI : 0, 0.5, 600, { grav: 0 }); }
    if (!a.lunged) {
      f.vx = approach(f.vx, 0, FRICTION * dt); if (!f.ground) f.vy = 0;
      if (Math.random() < dt * 50) bolt(fist.x, fist.y, Math.random() * Math.PI * 2, 30 + Math.random() * 40, 0.08, G.blue[(Math.random() * 4) | 0]);
      a.chirp = (a.chirp || 0) - dt; if (a.chirp <= 0) { a.chirp = 0.08; sfx.clash(false); }
      return;
    }
    if (!f.ground) f.vy = 0;
    if (a.t > G.rushWind + G.rushTime) { f.vx = approach(f.vx, 0, FRICTION * 3 * dt); return; }   // missed
    ghosts.push({ fig: figureOf(f), life: 0.16, max: 0.16, color: '#7fd8ff' });
    if (Math.random() < 0.6) bolt(fist.x, fist.y, (f.face > 0 ? Math.PI : 0) + (Math.random() - 0.5), 40 + Math.random() * 40, 0.1, G.blue[(Math.random() * 4) | 0]);
    const hx = f.x + f.face * 40, hy = f.y - 55;
    for (const t of fighters) {
      if (t === f || allies(f, t) || t.respawnTimer > 0 || t.halo > 0 || isIntangible(t) || t.dead || t.poofT > 0) continue;
      if (circleHitsFighter(hx, hy, G.rushR, t)) { f.vx = 0; if (!dashUltParried(f, t, hx, hy)) startUltSequence(f, t, def); return; }   // (a perfect block repels it)
    }
    return;
  }
  if (def.ecw) { ecwStart(f, a, dt, def); return; }            // OLD MAN: Evil Containment Wave (see 37-evil-containment.js)
  // COLBALIAS: no lunge - he clasps his hands and the statue rises; it locks onto the nearest enemy on screen
  // (Z-vanishing at exactly the right moment dodges it). The Hundred Clone Rush locks on the same way.
  if (def.statue || def.legion) {
    f.vx = approach(f.vx, 0, FRICTION * dt); if (!f.ground) f.vy = Math.min(f.vy, 0);
    if (a.t >= 0.25 && !a.summoned) {
      a.summoned = true;
      const v = nearestFoe(f);
      if (v && !isIntangible(v) && v.halo <= 0 && Math.abs(v.x - f.x) < 1100) { f.face = Math.sign(v.x - f.x) || f.face; startUltSequence(f, v, def); }
    }
    return;
  }
  // brief pose, then a fast lunge; anyone it touches gets pulled into the ultimate
  if (a.t >= 0.12 && !a.lunged) { a.lunged = true; f.vx = f.face * 1500; sfx.whoosh(true); }
  f.vx = approach(f.vx, 0, FRICTION * 0.55 * dt);
  if (!a.lunged || a.t > 0.42) return;
  if (Math.abs(f.vx) > 400 && Math.random() < 0.5) ghosts.push({ fig: figureOf(f), life: 0.2, max: 0.2, color: f.energy });
  const hx = f.x + f.face * 40, hy = f.y - 50;
  for (const t of fighters) {
    if (t === f || allies(f, t) || t.respawnTimer > 0 || t.halo > 0 || isIntangible(t)) continue;
    if (circleHitsFighter(hx, hy, 46, t)) { if (!dashUltParried(f, t, hx, hy)) startUltSequence(f, t, def); return; }   // (a perfect block repels it)
  }
}

// A DASH ULT (It's My Turn, Ultra Instinct) that runs into a PERFECT BLOCK is repelled: no ult, and the one who dashed
// in is left staggered (an ordinary shield doesn't stop them - only the perfect one)
function dashUltParried(f, t, hx, hy) {
  if (!(t.shielding && t.shieldAge <= PARRY_WINDOW && parryRoll(t))) return false;
  perfectBlock(t, { fighter: f }, hx, hy);
  painTexts.push({ x: t.x, y: t.y - 150, t: 0.8, max: 0.8, text: 'REPELLED!', big: true });
  return true;
}
// ---- HUNTER'S ULTIMATES ----
function stepHunterEraser(f, a, dt) {
  const S = hScale(f), F = f.face, E = H_ERASER;
  f.vx = approach(f.vx, 0, FRICTION * dt); if (!f.ground) f.vy = 0; a.air = false;
  const palm = { x: f.x + F * 4 * S, y: f.y - 104 * S - E.r };
  if (!a.ball) {                                                 // the sphere, forming over his raised palm
    a.ball = { owner: f, kind: 'orb', eraser: true, phase: 'hold', x: palm.x, y: palm.y, vx: 0, vy: 0, r: 4, life: 99, color: '#4dff6a',
               dmg: E.blast.dmg, base: E.blast.base, growth: E.blast.growth, angle: E.blast.angle, ultFinal: true, xray: 'RIBS',
               mult: (f.ultPower || 1) * (f.hForm ? HUNTER_FORMS[f.hForm].power : 1), hit: new Set(), pierce: false, trail: [], trailLen: 10 };
    projectiles.push(a.ball);
    sfx.beam(0.7);
  }
  const b = a.ball;
  if (b.phase === 'hold') {
    const k = clamp(a.t / E.grow, 0, 1);
    b.x = palm.x; b.y = palm.y; b.r = lerp(4, E.r, easeOut(k)) * S / HS;
    a.poseOverride = a.t < E.grow ? pose({ lean: -0.1, bob: -6, armA: [3.0, 0], armB: [0.6, -1.2], legA: [0.6, 0.5], legB: [-0.5, 0.3] })
                                  : pose({ lean: -0.3, bob: -8, armA: [3.6, 0.2], armB: [0.8, -1.0], legA: [0.8, 0.8], legB: [-0.6, 0.4] });   // (winding back to throw)
    shake = Math.max(shake, 2 + 6 * k);
    if (Math.random() < dt * 50) { const ang = Math.random() * Math.PI * 2, d = 70 * S / HS;
      particles.push({ x: b.x + Math.cos(ang) * d, y: b.y + Math.sin(ang) * d, vx: -Math.cos(ang) * d * 5, vy: -Math.sin(ang) * d * 5, life: 0.2, max: 0.2, size: 2, color: Math.random() < 0.5 ? '#ffffff' : '#4dff6a', type: 'bit', grav: 0 }); }
    if (a.t >= E.release) {                                      // THROWN - at whoever's nearest in front of him (a bit up or down)
      const o = nearestFoe(f);
      let ang = 0.12;
      if (o && Math.sign(o.x - f.x) === F) ang = clamp(Math.atan2((o.y - o.h / 2) - b.y, Math.abs(o.x - b.x)), -0.5, 0.7);
      b.phase = null; b.life = E.life; b.vx = Math.cos(ang) * E.speed * F; b.vy = Math.sin(ang) * E.speed;
      sfx.whoosh(true); sfx.beam(0.5); shake = Math.max(shake, 12);
    }
  } else a.poseOverride = pose({ lean: 0.5, bob: -10, armA: [1.5, 0], armB: [-0.8, -0.8], legA: [1.0, 0.8], legB: [-0.8, 0.3] });
  if (a.t >= E.end) f.action = { type: 'land', t: 0, dur: 0.22 };
  return true;
}
// the Eraser Cannon going off: a huge green blast - everyone inside it gets the ultimate's hit
// If it hits the GROUND (not a person, not a platform), it doesn't just blow up there: the whole stage floor erupts
// in green, from edge to edge and up to the first row of platforms. The only ways out: be standing on one of those
// platforms (or higher), or be off the stage (in the air off the side, hanging on a ledge, below it). Shields and
// dodges don't save you.
let eraserFloods = [];
function eraserFloorTier() {                                      // the top of the first row of platforms over the main floor
  let y = -Infinity;
  for (const p of PLATFORMS) if (p.y < STAGE.y - 20 && p.x + p.w > STAGE.x && p.x < STAGE.x + STAGE.w) y = Math.max(y, p.y);
  return y > -Infinity ? y : STAGE.y - 220;
}
function eraserFlood(s) {
  const o = s.owner, top = eraserFloorTier();
  eraserFloods.push({ x0: STAGE.x, x1: STAGE.x + STAGE.w, top, born: time, life: 0.9, from: s.x });
  for (const t of fighters) {
    if (t === o || (o && allies(o, t)) || s.hit.has(t) || t.respawnTimer > 0 || t.invuln > 0 || t.dead || t.poofT > 0) continue;
    if (t.x < STAGE.x - 4 || t.x > STAGE.x + STAGE.w + 4) continue;   // (off the side of the stage: safe)
    if (t.y > STAGE.y + 10 || t.y < top + 6) continue;                // (below the floor / on the ledge, or up on the platforms: safe)
    if (t.action && t.action.type === 'ledge') continue;
    s.hit.add(t); t.shielding = false;
    if (t.action && ['spot', 'roll', 'air'].includes(t.action.type)) t.action = null;   // (no dodging it)
    knock(t, { dmg: s.dmg, base: s.base, growth: s.growth, angle: 70, ultFinal: true, xray: s.xray }, Math.sign(t.x - s.x) || 1, s.mult, t.x, t.y - 50);
    burst(t.x, t.y - 40, ['#4dff6a', '#ffffff'], 20, -Math.PI / 2, 1, 800, { grav: 200 });
  }
  for (let x = STAGE.x + 20; x < STAGE.x + STAGE.w; x += 70) { dust(x, STAGE.y, 2, 2); cracks.push({ x, y: STAGE.y, life: 3, max: 3, seed: (x * 3.7) % 1000, size: 1.2 }); }
  impactFrame = Math.max(impactFrame, 0.16); impactAt = { x: s.x, y: STAGE.y - 40, ang: 0, all: true, focus: true, invert: true };
  shake = Math.max(shake, 36); hitstop = Math.max(hitstop, 0.16); camPunch = 1; sfx.huge(); sfx.clash(true); sfx.slam();
  painTexts.push({ x: s.x, y: top - 40, t: 1.0, max: 1.0, text: 'THE WHOLE STAGE!', big: true });
}
// (drawing, in the world) the floor erupting: a wall of green light from the floor up to the platforms, pillars bursting up
function drawEraserFloods() {
  eraserFloods = eraserFloods.filter(e => time - e.born < e.life);
  for (const e of eraserFloods) {
    const k = (time - e.born) / e.life, rise = easeOut(clamp(k / 0.15, 0, 1)), fade = 1 - clamp((k - 0.4) / 0.6, 0, 1);
    const h = (STAGE.y - e.top) * rise, y0 = STAGE.y - h;
    ctx.save();
    const g = ctx.createLinearGradient(0, STAGE.y, 0, y0);
    g.addColorStop(0, `rgba(255,255,255,${0.9 * fade})`); g.addColorStop(0.3, `rgba(77,255,106,${0.75 * fade})`); g.addColorStop(1, `rgba(77,255,106,${0.15 * fade})`);
    ctx.fillStyle = g; ctx.fillRect(e.x0, y0, e.x1 - e.x0, h);
    ctx.globalCompositeOperation = 'lighter';
    for (let x = e.x0 + 30; x < e.x1; x += 60) {                  // pillars of it bursting up
      const ph = h * (0.8 + 0.35 * Math.sin(x * 0.07 + time * 20)), w = 16 + 8 * Math.sin(x * 0.13);
      ctx.fillStyle = `rgba(182,255,190,${0.45 * fade})`; ctx.fillRect(x - w / 2, STAGE.y - ph, w, ph);
    }
    ctx.restore();
  }
}
function eraserBlast(s) {
  // (on the GROUND - landed on the main floor without hitting anyone first: the whole floor goes up)
  if (!s.hit.size && s.x > STAGE.x && s.x < STAGE.x + STAGE.w && s.y >= STAGE.y - (s.r || 34) - 30 && s.y <= STAGE.y + 40) eraserFlood(s);
  const o = s.owner, R = H_ERASER.blastR * (s.r / H_ERASER.r || 1);
  for (const t of fighters) {
    if (t === o || (o && allies(o, t)) || s.hit.has(t) || t.respawnTimer > 0 || projPhase(t)) continue;
    if (!circleHitsFighter(s.x, s.y, R, t)) continue;
    s.hit.add(t);
    applyHit(t, s, Math.sign(t.x - s.x) || 1, s.mult, t.x, t.y - t.h / 2, { fighter: o });
  }
  for (let k = 0; k < 3; k++) auraWaves.push({ x: s.x, y: s.y, t: -k * 0.06, dur: 0.5, max: R * (0.7 + k * 0.25), color: '#4dff6a' });
  burst(s.x, s.y, ['#4dff6a', '#ffffff', '#b6ffbe'], 70, 0, Math.PI, 1100, { grav: 100 });
  ring(s.x, s.y); ring(s.x, s.y - 30); ring(s.x, s.y + 30);
  impactFrame = Math.max(impactFrame, 0.12); impactAt = { x: s.x, y: s.y, ang: 0, all: true, focus: true, invert: true };
  shake = Math.max(shake, 30); hitstop = Math.max(hitstop, 0.12); sfx.huge(); sfx.clash(true);
  if (Math.abs(s.y - STAGE.y) < 60) { dust(s.x, STAGE.y, 26, 3); cracks.push({ x: s.x, y: STAGE.y, life: 4, max: 4, seed: (s.x * 2.9) % 1000, size: 2.2 }); }
}
function stepHunterRoar(f, a, dt) {
  const S = hScale(f), R = H_ROAR;
  a.rt = (a.rt || 0) + dt / uiRealRate();                          // (REAL seconds - it's timed to the clip)
  f.vx = approach(f.vx, 0, FRICTION * dt); if (!f.ground) f.vy = 0; a.air = false;
  if (!a.fired) {
    if (!a.aimed) { a.aimed = true; const o = nearestFoe(f); if (o) f.face = Math.sign(o.x - f.x) || f.face; f.roarSnd = playRoarSfx(); }
    const k = clamp(a.rt / R.wind, 0, 1), m = hunterMouth(f);
    a.poseOverride = pose({ lean: -0.35 * k, bob: -10 * k, armA: [-0.7, -1.4], armB: [0.7, -1.4], legA: [0.8, 0.8], legB: [-0.7, 0.5] });   // chest out, head thrown back
    shake = Math.max(shake, 3 + 10 * k);
    if (Math.random() < dt * 40) burst(m.x, m.y, ['#4dff6a', '#ffffff'], 2, -Math.PI / 2, 1.2, 160, { grav: -100 });
    if (Math.random() < dt * 12) bolt(f.x + (Math.random() - 0.5) * 60 * S, f.y - Math.random() * 100 * S, Math.random() * Math.PI * 2, 50, 0.08, '#4dff6a');
    if (a.rt >= R.wind) {
      a.fired = true; a.t0 = a.rt;
      projectiles.push({ owner: f, kind: 'beam', ult: true, mouth: true, ultHit: true, x: m.x, y: m.y, dir: f.face, vdir: 0, len: 0, grow: 6500,
        maxLen: 3000, w: 118 * S / HS, life: R.beam * uiRealRate(), max: R.beam * uiRealRate(), tickT: 0, mult: (f.ultPower || 1) * (f.hForm ? HUNTER_FORMS[f.hForm].power : 1),
        color: '#4dff6a', hit: new Set(), trail: [],
        tick: { dmg: 0.56, base: 120, growth: 0, angle: 12, noStop: true }, final: { dmg: 10, base: 540, growth: 6.2, angle: 30, ultFinal: true } });   // (tick halved: the beam lasts twice as long now)
      impactFrame = 0.15; impactAt = { x: m.x, y: m.y, ang: 0, all: true, focus: true, invert: true };
      shake = 26; camPunch = 1; sfx.huge();   // (the roar itself is in the clip - and no hit-freeze: it would put it out of step)
    }
  } else {
    a.poseOverride = pose({ lean: 0.1, bob: -12, armA: [0.9, -0.6], armB: [-0.9, -0.6], legA: [0.9, 0.8], legB: [-0.8, 0.5] });   // ROARING it out, arms flung wide
    shake = Math.max(shake, 14);
    if (Math.random() < dt * 20) bolt(f.x + (Math.random() - 0.5) * 70 * S, f.y - Math.random() * 110 * S, Math.random() * Math.PI * 2, 60, 0.08, Math.random() < 0.5 ? '#4dff6a' : '#ffffff');
    if (f.ground && Math.random() < dt * 30) dust(f.x + (Math.random() - 0.5) * 60, f.y, 2, 1.6);
    if (a.rt - a.t0 >= R.beam + R.end) f.action = { type: 'land', t: 0, dur: 0.25 };
  }
  return true;
}
// LEGENDARY 3 ONLY - DRAGON FIST (his I ultimate once he's Legendary 3; down + I is still the Gigantic Roar).
// A golden DASH PUNCH straight ahead. If it lands, they hang there dazed while he FLIES BACK in a great loop round the
// stage, stops in the air and calls up a GIANT GOLDEN DRAGON that coils round him - then he rockets in fist first with
// the dragon leading, and its JAWS CLOSE round them: chomp, chomp... and it goes off in a golden blast that launches them.
function stepHunterDragonFist(f, a, dt) {
  const D = H_DFIST, S = hScale(f);
  a.air = false;
  if (!a.ph) {
    a.ph = 'wind'; a.pt = 0; a.trail = []; a.jaw = 0.6;
    const o = nearestFoe(f); if (o) f.face = Math.sign(o.x - f.x) || f.face;
    a.dir = f.face;
  }
  a.pt += dt;
  const F = a.dir, next = ph => { a.ph = ph; a.pt = 0; };
  const fist = () => ({ x: f.x + F * 52 * S, y: f.y - 78 * S });
  const end = () => { hunterLetGo(a); f.vx = f.vy = 0; f.action = { type: 'land', t: 0, dur: 0.25 }; return true; };
  const push = (x, y, z) => {                                     // the dragon's head moves: its body follows the path
    const L = a.trail[a.trail.length - 1];
    if (L && Math.hypot(x - L.x, y - L.y) < 2) return;
    a.trail.push({ x, y, z }); if (a.trail.length > D.trail) a.trail.shift();
  };
  const goldFx = (x, y, n, sp) => burst(x, y, DRAGON_GOLD, n, -Math.PI / 2, Math.PI, sp, { grav: -120 });
  // ---- the dash punch ----
  if (a.ph === 'wind') {
    f.vx = approach(f.vx, 0, FRICTION * dt); if (!f.ground) f.vy = 0;
    a.poseOverride = pose({ lean: -0.2, bob: -10, armA: [-1.4, -0.6], armB: [0.7, -1.2], legA: [0.8, 0.8], legB: [-0.7, 0.4] });   // fist drawn back
    shake = Math.max(shake, 4);
    if (Math.random() < dt * 50) { const h = fist(); goldFx(h.x - F * 70 * S, h.y + 20, 1, 220); }
    if (a.pt >= D.wind) { next('dash'); sfx.whoosh(true); sfx.vanish(0.8); burst(f.x, f.y - 60 * S, DRAGON_GOLD, 18, F > 0 ? Math.PI : 0, 0.5, 600, { grav: 0 }); }
    return true;
  }
  if (a.ph === 'dash') {
    f.face = F; f.vx = F * D.dashSpeed; if (!f.ground) f.vy = 0;
    a.poseOverride = pose({ lean: 0.45, bob: -8, armA: [1.6, -0.05], armB: [-0.9, -0.6], legA: [1.0, 0.7], legB: [-1.0, 0.3] });   // fist driven out in front
    a.ghostT = (a.ghostT || 0) - dt;
    if (a.ghostT <= 0) { a.ghostT = 0.016; ghosts.push({ fig: figureOf(f), life: 0.22, max: 0.22, color: '#ffd23f' }); }
    const h = fist();
    for (const t of fighters) {
      if (t === f || allies(f, t) || t.respawnTimer > 0 || t.halo > 0 || isIntangible(t) || t.dead || t.poofT > 0) continue;
      if (!circleHitsFighter(h.x, h.y, D.hitR * S / HS, t)) continue;
      if (dashUltParried(f, t, h.x, h.y)) return true;            // (a perfect block repels it)
      // CAUGHT: they're left hanging there, dazed
      hunterTick(f, t, D.dashDmg * (f.ultPower || 1));
      t.shielding = false; t.vx = t.vy = 0; t.face = -F; t.drawZ = 0;
      t.action = { type: 'whipped', t: 0, holder: f, spin: 0 };
      a.held = t; a.whipVictim = t;
      a.hang = { x: t.x + F * 30, y: Math.min(t.y, STAGE.y) - (t.ground ? 70 : 20) };
      a.from = { x: f.x, y: f.y };
      const ex = clamp(a.hang.x - F * D.away, stageL() + 60, stageR() - 60);
      a.to = { x: (a.hang.x - ex) * F < 160 ? a.hang.x - F * 160 : ex, y: a.hang.y - D.high };
      f.vx = f.vy = 0;
      impactFrame = 0.12; impactAt = { x: h.x, y: h.y, ang: 0, all: true, focus: true, invert: true };
      hitstop = Math.max(hitstop, 0.16); shake = Math.max(shake, 20); camPunch = 1;
      goldFx(h.x, h.y, 30, 700); ring(h.x, h.y); sfx.hit(1); sfx.clash(true);
      next('loop');
      return true;
    }
    if (a.pt >= D.dash) { f.vx = F * 300; return end(); }        // missed: the meter's gone
    return true;
  }
  // ---- caught ----
  const v = hunterHeld(f, a);
  if (!v && a.ph !== 'fade') return end();
  if (v && a.ph !== 'bite') {                                     // hanging there, dazed, bobbing in the air
    v.vx = v.vy = 0; v.x = a.hang.x; v.y = a.hang.y + Math.sin(a.t * 4) * 4; v.face = -F; v.action.spin = Math.sin(a.t * 3) * 0.12;
    if (Math.random() < dt * 4) painTexts.push({ x: v.x + (Math.random() - 0.5) * 40, y: v.y - 130, t: 0.4, max: 0.4, text: '★', big: false });
  }
  f.vx = f.vy = 0;
  if (a.ph === 'loop') {                                          // he FLIES BACK - up and round in a great loop
    const k = clamp(a.pt / D.loop, 0, 1), e = easeInOut(k), u = 1 - e;
    const P0 = a.from, P3 = a.to, P1 = { x: P0.x - F * 60, y: P0.y - 420 }, P2 = { x: P3.x - F * 300, y: P3.y - 260 };
    f.x = u * u * u * P0.x + 3 * u * u * e * P1.x + 3 * u * e * e * P2.x + e * e * e * P3.x;
    f.y = u * u * u * P0.y + 3 * u * u * e * P1.y + 3 * u * e * e * P2.y + e * e * e * P3.y;
    f.face = k < 0.55 ? -F : F;
    a.poseOverride = pose({ lean: -0.5 + k * 0.6, bob: -10, armA: [-1.2, -0.4], armB: [1.2, -0.4], legA: [0.9, 1.2], legB: [0.4, 1.0] });
    a.ghostT = (a.ghostT || 0) - dt;
    if (a.ghostT <= 0) { a.ghostT = 0.02; ghosts.push({ fig: figureOf(f), life: 0.3, max: 0.3, color: '#ffd23f' }); }
    if (Math.random() < dt * 40) goldFx(f.x, f.y - 50 * S, 1, 160);
    if (k >= 1) {
      next('charge'); a.coil0 = a.t;
      painTexts.push({ x: f.x, y: f.y - 190 * S, t: 1.2, max: 1.2, text: 'DRAGON FIST!', big: true });
      for (let i = 0; i < 3; i++) auraWaves.push({ x: f.x, y: f.y - 60 * S, t: -i * 0.07, dur: 0.5, max: 160 + i * 60, color: i === 1 ? '#ffffff' : '#ffd23f' });
      sfx.beam(0.6); sfx.huge();
    }
    return true;
  }
  if (a.ph === 'charge') {                                        // THE DRAGON: it rises out of his aura and coils round him
    const k = clamp(a.pt / D.charge, 0, 1);
    f.face = F; f.y = a.to.y + Math.sin(a.pt * 5) * 4; f.x = a.to.x;
    a.poseOverride = pose({ lean: -0.15, bob: -10, armA: [-1.5, -0.3], armB: [0.9, -1.4], legA: [0.7, 0.9], legB: [-0.4, 0.6] });   // fist cocked back at his hip
    const ang = a.pt * 7.5 * -F, R = D.coilR * S / HS * (0.65 + 0.35 * k), cy = f.y - 60 * S;
    push(f.x + Math.cos(ang) * R, cy + 80 - k * 170 + Math.sin(ang) * R * 0.32, Math.sin(ang));
    a.jaw = 0.35 + 0.35 * Math.abs(Math.sin(a.pt * 3));
    shake = Math.max(shake, 4 + 10 * k);
    if (Math.random() < dt * 30) goldFx(f.x + (Math.random() - 0.5) * 120, f.y - Math.random() * 140 * S, 2, 300);
    if (Math.random() < dt * (8 + 20 * k)) bolt(f.x + (Math.random() - 0.5) * 100 * S, f.y - Math.random() * 130 * S, Math.random() * Math.PI * 2, 60, 0.08, Math.random() < 0.5 ? '#ffffff' : '#ffd23f');
    a.waveT = (a.waveT || 0) - dt;
    if (a.waveT <= 0) { a.waveT = 0.6; auraWaves.push({ x: f.x, y: cy, t: 0, dur: 0.45, max: 140 + 80 * k, color: '#ffd23f' }); }
    if (k >= 1) { next('fly'); a.flyFrom = { x: f.x, y: f.y }; sfx.whoosh(true); sfx.beam(1); shake = Math.max(shake, 20); }
    return true;
  }
  if (a.ph === 'fly') {                                           // ...and ROCKETS in, fist first, the dragon leading
    const k = clamp(a.pt / D.fly, 0, 1), e = k * k;
    const tx = a.hang.x - F * 52 * S - F * 40, ty = a.hang.y - 50 + 78 * S;
    f.face = F; f.x = lerp(a.flyFrom.x, tx, e); f.y = lerp(a.flyFrom.y, ty, e);
    a.poseOverride = pose({ lean: 0.55, bob: -8, armA: [1.6, -0.05], armB: [-1.0, -0.5], legA: [-0.4, 0.4], legB: [-0.9, 0.3] });
    const h = fist(); push(h.x + F * 60, h.y, 1);
    a.jaw = Math.min(1, a.jaw + dt * 4);                          // its jaws gaping open
    a.ghostT = (a.ghostT || 0) - dt;
    if (a.ghostT <= 0) { a.ghostT = 0.016; ghosts.push({ fig: figureOf(f), life: 0.2, max: 0.2, color: '#ffd23f' }); }
    shake = Math.max(shake, 10);
    if (k >= 1) {                                                 // CHOMP
      next('bite'); a.tickT = 0;
      impactFrame = 0.14; impactAt = { x: a.hang.x, y: a.hang.y - 50, ang: 0, all: true, focus: true, invert: true };
      hitstop = Math.max(hitstop, 0.18); shake = 30; camPunch = 1; sfx.huge(); sfx.clash(true);
      goldFx(a.hang.x, a.hang.y - 50, 40, 900);
    }
    return true;
  }
  if (a.ph === 'bite') {                                          // its jaws close round them - and it CHEWS
    const k = clamp(a.pt / D.bite, 0, 1);
    v.vx = v.vy = 0; v.x = a.hang.x; v.y = a.hang.y; v.action.spin = Math.sin(a.pt * 40) * 0.15;
    a.jaw = a.pt < 0.08 ? 1 - a.pt / 0.08 : 0.18 * Math.abs(Math.sin(a.pt * 22));
    a.poseOverride = pose({ lean: 0.55, bob: -8, armA: [1.6, -0.05], armB: [-1.0, -0.5], legA: [-0.4, 0.4], legB: [-0.9, 0.3] });
    shake = Math.max(shake, 14);
    a.tickT -= dt;
    if (a.tickT <= 0 && a.pt > 0.08) {
      a.tickT = D.tick; hunterTick(f, v, D.tickDmg * (f.ultPower || 1));
      goldFx(v.x + (Math.random() - 0.5) * 60, v.y - 50 + (Math.random() - 0.5) * 60, 8, 520); sfx.hit(0.5);
    }
    if (k >= 1) {                                                 // ...it goes off: a golden blast that LAUNCHES them
      hunterLetGo(a); v.action = null;
      applyHit(v, D.final, F, (f.ultPower || 1) * HUNTER_FORMS[3].power, v.x, v.y - 50, { fighter: f });
      const bx = v.x, by = v.y - 50;
      burst(bx, by, DRAGON_GOLD, 80, 0, Math.PI, 1200, { grav: 0 }); ring(bx, by); ring(bx, by - 30); ring(bx, by + 30);
      for (let i = 0; i < 4; i++) auraWaves.push({ x: bx, y: by, t: -i * 0.06, dur: 0.55, max: 220 + i * 70, color: i % 2 ? '#ffffff' : '#ffd23f' });
      impactFrame = 0.16; impactAt = { x: bx, y: by, ang: 0, all: true, focus: true, invert: true };
      shake = 36; hitstop = Math.max(hitstop, 0.14); camPunch = 1; sfx.huge(); sfx.clash(true); sfx.beam(0.6);
      a.flyOff = { x: bx, y: by }; next('fade');
    }
    return true;
  }
  if (a.ph === 'fade') {                                          // the dragon tears on through, up into the sky, and fades
    const k = clamp(a.pt / D.fade, 0, 1);
    a.flyOff.x += F * 900 * dt; a.flyOff.y -= 1300 * dt * k;
    push(a.flyOff.x, a.flyOff.y, 1); a.jaw = 0.5;
    a.poseOverride = pose({ lean: 0.3, bob: -10, armA: [1.3, -0.3], armB: [-1.0, -0.5], legA: [0.6, 0.9], legB: [-0.3, 0.6] });
    if (k >= 1) return end();
    return true;
  }
  return end();
}
// (drawing) the golden dragon - back = the coils behind him (drawn before the fighters), front = the rest
function drawHunterDragons(front) {
  for (const f of fighters) {
    const a = f.action;
    if (!a || a.type !== 'attack' || !a.move || !a.move.dragonFist || !a.trail || a.trail.length < 2) continue;
    const T = a.trail, n = T.length, S = hScale(f), W = 38 * S / HS;
    const alpha = a.ph === 'fade' ? 1 - clamp(a.pt / H_DFIST.fade, 0, 1) : 1;
    const isFront = p => a.ph !== 'charge' || p.z >= -0.15;
    const wAt = i => { const u = i / (n - 1); return W * (0.22 + 0.78 * Math.sin(Math.min(1, u * 1.15) * Math.PI / 2)) * (u > 0.92 ? 0.85 : 1); };
    ctx.save(); ctx.globalAlpha = alpha * (front ? 1 : 0.85); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // the body: dark outline + glow, gold, a pale belly line, scale chevrons, spines down its back
    ctx.shadowColor = '#ffb21a'; ctx.shadowBlur = sketch ? 0 : 24;
    for (let i = 1; i < n; i++) {
      if (isFront(T[i]) !== front) continue;
      ctx.strokeStyle = sketch ? '#2a2a2a' : '#a85e00'; ctx.lineWidth = wAt(i) + 6;
      ctx.beginPath(); ctx.moveTo(T[i - 1].x, T[i - 1].y); ctx.lineTo(T[i].x, T[i].y); ctx.stroke();
    }
    ctx.shadowBlur = 0;
    for (let i = 1; i < n; i++) {
      if (isFront(T[i]) !== front) continue;
      ctx.strokeStyle = sketch ? PAPER : '#ffcb2e'; ctx.lineWidth = wAt(i);
      ctx.beginPath(); ctx.moveTo(T[i - 1].x, T[i - 1].y); ctx.lineTo(T[i].x, T[i].y); ctx.stroke();
    }
    for (let i = 2; i < n; i++) {
      if (isFront(T[i]) !== front) continue;
      const p = T[i], q = T[i - 1], ang = Math.atan2(p.y - q.y, p.x - q.x), nx = -Math.sin(ang), ny = Math.cos(ang), w = wAt(i);
      ctx.strokeStyle = sketch ? '#2a2a2a' : '#fff3a8'; ctx.lineWidth = w * 0.22;
      ctx.beginPath(); ctx.moveTo(q.x + nx * w * 0.22, q.y + ny * w * 0.22); ctx.lineTo(p.x + nx * w * 0.22, p.y + ny * w * 0.22); ctx.stroke();
      if (i % 3 === 0) {                                          // a scale
        ctx.strokeStyle = sketch ? '#2a2a2a' : '#d98a00'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(p.x - nx * w * 0.1, p.y - ny * w * 0.1, w * 0.32, ang + Math.PI * 0.55, ang + Math.PI * 1.45); ctx.stroke();
      }
      if (i % 4 === 0 && i < n - 6) {                             // a spine on its back
        const s = w * 0.55;
        ctx.fillStyle = sketch ? '#2a2a2a' : '#ff8a1a';
        ctx.beginPath(); ctx.moveTo(p.x - nx * w * 0.45 - Math.cos(ang) * s * 0.4, p.y - ny * w * 0.45 - Math.sin(ang) * s * 0.4);
        ctx.lineTo(p.x - nx * (w * 0.45 + s) - Math.cos(ang) * s * 0.7, p.y - ny * (w * 0.45 + s) - Math.sin(ang) * s * 0.7);
        ctx.lineTo(p.x - nx * w * 0.45 + Math.cos(ang) * s * 0.4, p.y - ny * w * 0.45 + Math.sin(ang) * s * 0.4); ctx.fill();
      }
    }
    // the HEAD
    const H = T[n - 1];
    if (isFront(H) === front) {
      const B = T[Math.max(0, n - 5)], ang = Math.atan2(H.y - B.y, H.x - B.x) || (a.dir > 0 ? 0 : Math.PI);
      drawDragonHead(H.x, H.y, ang, W / 38 * 1.25, a.jaw || 0, a.t);
    }
    ctx.restore();
  }
}
function drawDragonHead(x, y, ang, s, jaw, t) {
  const c = ctx, gold = sketch ? PAPER : '#ffcb2e', dark = sketch ? '#2a2a2a' : '#a85e00', pale = sketch ? PAPER : '#fff3a8';
  const poly = (pts, fill, stroke) => { c.beginPath(); pts.forEach(([px, py], i) => i ? c.lineTo(px, py) : c.moveTo(px, py)); c.closePath(); c.fillStyle = fill; c.fill(); if (stroke) { c.strokeStyle = stroke; c.lineWidth = 3; c.stroke(); } };
  c.save(); c.translate(x, y); c.rotate(ang); if (Math.cos(ang) < 0) c.scale(1, -1); c.scale(s, s);
  // the MANE streaming back off it
  for (let i = 0; i < 9; i++) {
    const yy = -34 + i * 8, len = 60 + (i % 3) * 22, wv = Math.sin(t * 9 + i) * 8;
    poly([[-10, yy - 6], [-10 - len, yy + wv - 2], [-10 - len * 0.7, yy + wv + 6], [-10, yy + 6]], i % 2 ? '#ff9a1a' : '#ffd23f', null);
  }
  // HORNS: two long antlers swept back
  c.strokeStyle = dark; c.lineWidth = 9; c.lineCap = 'round';
  c.beginPath(); c.moveTo(10, -30); c.quadraticCurveTo(-30, -70, -85, -62); c.stroke();
  c.beginPath(); c.moveTo(-20, -60); c.lineTo(-30, -84); c.stroke();
  c.strokeStyle = pale; c.lineWidth = 5;
  c.beginPath(); c.moveTo(10, -30); c.quadraticCurveTo(-30, -70, -85, -62); c.stroke();
  const open = 0.08 + 0.55 * jaw;
  // the mouth inside (dark, with a tongue) when it's open
  if (jaw > 0.05) {
    poly([[0, -2], [96 * Math.cos(open * 0.5), -96 * Math.sin(open * 0.5) - 4], [96 * Math.cos(open * 0.5), 96 * Math.sin(open * 0.5) + 4]], sketch ? '#2a2a2a' : '#5a0a0a', null);
    c.fillStyle = sketch ? '#2a2a2a' : '#ff5a7a'; c.beginPath(); c.ellipse(40, 4, 30, 6, 0, 0, Math.PI * 2); c.fill();
  }
  // LOWER JAW (hinged at the back of the head)
  c.save(); c.rotate(open * 0.5);
  poly([[-6, 0], [92, 2], [100, 12], [70, 24], [0, 26]], gold, dark);
  for (let i = 0; i < 6; i++) { const tx = 20 + i * 13; poly([[tx - 4, 2], [tx, -10 - (i % 2) * 6], [tx + 4, 2]], '#ffffff', null); }
  c.restore();
  // UPPER JAW + skull
  c.save(); c.rotate(-open * 0.5);
  poly([[-30, -36], [20, -46], [70, -30], [110, -18], [118, -4], [96, 2], [0, 4], [-26, 10]], gold, dark);
  for (let i = 0; i < 7; i++) { const tx = 16 + i * 13; poly([[tx - 4, 0], [tx, 12 + (i % 2) * 7], [tx + 4, 0]], '#ffffff', null); }
  c.fillStyle = dark; c.beginPath(); c.ellipse(108, -12, 5, 3, 0.3, 0, Math.PI * 2); c.fill();    // nostril
  poly([[30, -40], [64, -32], [60, -26], [32, -30]], dark, null);                                   // heavy brow
  c.fillStyle = sketch ? '#2a2a2a' : '#3affd0'; c.shadowColor = '#3affd0'; c.shadowBlur = sketch ? 0 : 14;
  c.beginPath(); c.ellipse(46, -24, 9, 5, 0.1, 0, Math.PI * 2); c.fill(); c.shadowBlur = 0;      // the glowing eye
  // WHISKERS trailing from the snout
  c.strokeStyle = dark; c.lineWidth = 3;
  for (const sgn of [1, -1]) { c.beginPath(); c.moveTo(100, -6); c.bezierCurveTo(70, -40 * sgn - 20, 20, 30 * sgn - 10 + Math.sin(t * 6) * 10, -60, -10 * sgn - 30); c.stroke(); }
  c.restore();
  c.restore();
}
// I WHILE HOLDING SOMEONE - GLACIER GRIND: BROLY DEMOLISHES GOKU (Dragon Ball Super: Broly), shot for shot - to
// sounds/battle/hunter-grind.mp3 (the scene's own sound, 0:15 - 0:48.7 of the clip - the mp3 itself is cut). The whole
// match stops. He has them by the ANKLE the whole way, and the victim SCREAMS every time the clip's Goku does
// (see GRIND_CUT.screams). Seconds into the song:
//   0 - 0.9    he lifts them by the ankle, dangling       3 - 4.5  whirled round over his head      5.8  SLAM
//   6 - 8.1    whirled again (they're screaming)          ...then swung from his fist          13.1 SLAM (the big one)
//   16.9 / 18.7 / 20.72 / 22.6  SLAM, SLAM, SLAM, SLAM - he turns to face each one
//   (every slam is ON a slam sound in the clip - the clip's other big moments are whirls, swings and screams)
//   22.5 - 25.5  held up, screaming                       25.8  he LEAPS up with them, 27.6 ROARS in the air
//   28.8  DIVES onto the stage by the edge - 29.6 SMASHES them face-first into the floor and DRAGS them across the WHOLE
//         stage, back, and across again - fast (never off it) - 32.4 hoists them overhead - 33.3 HURLS them away (the launch) - done
const GRIND_CUT = { len: 33.7, vol: 1.35,   // (louder - it was a bit quiet)
 
  slams: [[5.8, 'front'], [13.1, 'front'], [16.9, 'front'], [18.7, 'front'], [20.72, 'front'], [22.6, 'front']],   // (only where the clip has a SLAM sound)
  screams: [[4.7, 8.2], [9.7, 13.9], [14.7, 16.9], [22.0, 25.9], [28.6, 30.0], [33.0, 33.7]],   // (Goku's own SCREAMING in the clip - found by his higher voice (1.4-3.8kHz against the low end), not Broly's roar)
  slamDmg: 2.2, tickDmg: 0.3, tick: 0.12,
  final: { dmg: 9, base: 600, growth: 6.4, angle: 40, ultFinal: true, xray: 'SPINE' } };
function playGrindSong(f) {
  stopGrindSong(f);
  if (!soundOn) return null;
  let el; try { el = new Audio('sounds/battle/hunter-grind.mp3'); } catch (e) { return null; }
  el.preload = 'auto'; el.volume = clamp(GRIND_CUT.vol * settings.master * settings.music * 1.6, 0, 1);
  el.play().catch(() => {});
  const h = { el, at: performance.now() }; f.grindSong = h;
  return h;
}
function stopGrindSong(f) { if (f && f.grindSong) { try { f.grindSong.el.pause(); } catch (e) {} f.grindSong = null; } }
// COLTEN'S ONE PUNCH: its own clip (sounds/battle/colten-one-punch.mp3, ~4.5s) - it starts ON the punch and plays on after
function playOnePunchSong(f) {
  stopOnePunchSong(f);
  if (!soundOn) return null;
  let el; try { el = new Audio('sounds/battle/colten-one-punch.mp3'); } catch (e) { return null; }
  el.preload = 'auto'; el.volume = clamp(ONE_PUNCH.vol * settings.master * settings.music * 1.6, 0, 1);
  el.play().catch(() => {});
  el.addEventListener('ended', () => { if (f.opSong && f.opSong.el === el) f.opSong = null; });   // (the battle music comes back when it's done)
  const h = { el, at: performance.now() }; f.opSong = h;
  return h;
}
function stopOnePunchSong(f) { if (f && f.opSong) { try { f.opSong.el.pause(); } catch (e) {} f.opSong = null; } }
// SEVON'S MEGAZORD COMEBACK: the GO GO POWER RANGERS theme (sounds/battle/sevon-megazord.mp3) - from 0:20, right through to
// the end of the song (it carries on into the fight after the slash; the battle music waits till it's done)
const MZ_SONG = { src: 'sounds/battle/sevon-megazord.mp3', from: 20, vol: 1.0 };
function playMegazordSong(f) {
  stopMegazordSong(f);
  if (!soundOn) return null;
  let el; try { el = new Audio(MZ_SONG.src + '#t=' + MZ_SONG.from); } catch (e) { return null; }   // (#t=: it STARTS at 0:20 - setting currentTime
  el.preload = 'auto'; el.volume = clamp(MZ_SONG.vol * settings.master * settings.music * 1.6, 0, 1);   //  before it had loaded was ignored: it played from 0:00)
  const seek = () => { if (el.currentTime < MZ_SONG.from - 0.5) { try { el.currentTime = MZ_SONG.from; } catch (e) {} } };
  el.addEventListener('loadedmetadata', seek, { once: true }); el.addEventListener('playing', seek, { once: true });
  el.play().catch(() => {});
  el.addEventListener('ended', () => { if (f.mzSong && f.mzSong.el === el) f.mzSong = null; });
  const h = { el, at: performance.now() }; f.mzSong = h;
  return h;
}
function stopMegazordSong(f) { if (f && f.mzSong) { try { f.mzSong.el.pause(); } catch (e) {} f.mzSong = null; } }
function startHunterGrind(f, v) {
  f.ultPower = 0.5 + 0.5 * clamp((f.ult || 0) / ULT_MAX, 0, 1);
  f.ult = 0; f.ultBuf = 0; f.atkBuf = f.spcBuf = f.grabBuf = 0; f.shielding = false; f.ultNerfT = ULT_NERF.time;
  v.shielding = false; v.drawZ = 0;
  v.action = { type: 'whipped', t: 0, holder: f, spin: 0 };
  const S = hScale(f), cx = clamp(f.x, stageL() + 300 * S, stageR() - 300 * S);
  f.action = { type: 'hGrindCut', t: 0, songT: 0, victim: v, whipVictim: v, held: v, ev: new Set(), D: f.face, D0: f.face, x0: f.x, y0: f.y, cx,
               cam: { x: f.x, y: f.y - 80, z: 1.2, speed: 4 } };
  ultBanner = { t: 1.1, name: 'GLACIER GRIND', color: f.color, who: f };
  shake = Math.max(shake, 12);
  impactFrame = 0.1; impactAt = { x: f.x, y: f.y - 60, ang: 0, all: true, focus: true, invert: true };
  sfx.parry();
  playGrindSong(f);
}
function stepHunterGrindCut(f, a, dt) {
  // (no teleporting: wherever a beat would SNAP them to a new spot - into / out of a whirl, round him when he turns - they're
  //  swung there over a few frames instead. The big swings into the slams are left alone: those are meant to be that fast)
  const v = a.victim, px = v ? v.x : 0, py = v ? v.y : 0;
  a.fastOK = false;
  stepHunterGrindCutBeat(f, a, dt);
  if (v && f.action === a && !a.fastOK && v.action && v.action.type === 'whipped') {
    const d = Math.hypot(v.x - px, v.y - py), max = 55;
    if (d > max) { const k = Math.max(max / d, 0.3); v.x = px + (v.x - px) * k; v.y = py + (v.y - py) * k; }
  }
}
function stepHunterGrindCutBeat(f, a, dt) {
  if (a.ifr) { a.ifr.t += dt / uiRealRate(); if (a.ifr.t > 0.2) a.ifr = null; }
  a.songT += dt / uiRealRate();
  const C = GRIND_CUT, T = a.songT, S = hScale(f), v = a.victim, gy = STAGE.y, L = LEG_UP + LEG_LOW - 1;
  const ev = k => (a.ev.has(k) ? false : (a.ev.add(k), true));
  if (!v || !fighters.includes(v) || v.respawnTimer > 0 || !v.action || v.action.type !== 'whipped') { stopGrindSong(f); f.action = { type: 'land', t: 0, dur: 0.2 }; return; }
  const pw = (f.ultPower || 1) * powerOf(f);
  f.vx = f.vy = 0;
  let D = a.D;
  const camOn = (x, y, z, sp = 4) => { a.cam.x = x; a.cam.y = y; a.cam.z = z; a.cam.speed = sp; };
  // (ONE-ARMED: all the lifting, whirling and slamming is done with one hand - the other arm just swings out behind him for balance)
  const P = (lean, bob, legA, legB, extra) => ({ ...pose({ lean, bob, legA, legB, armB: [-0.95 - 0.7 * lean + 0.16 * Math.sin(T * 5.2), -0.55 + 0.14 * Math.sin(T * 7.1)] }), oneGrip: true, ...(extra || {}) });
  // ---- holding them by the ANKLE: th = the angle of his arm (0 = straight out in front, + = down, - = up) ----
  const hold = (th, z = 0.5, lean = 0, bob = -6) => {
    const gx = Math.cos(th) * 30, gyy = -62 + Math.sin(th) * 30, ux = D * Math.cos(th), uy = Math.sin(th);
    v.vx = v.vy = 0; v.x = f.x + D * gx * S + L * ux; v.y = f.y + gyy * S + L * uy + L; v.action.spin = Math.atan2(ux, -uy); v.face = -D; v.drawZ = z;
    a.pose = P(lean, bob, [0.7, 0.6], [-0.6, 0.4], { grip: [gx, gyy] });
  };
  const whirl = (k, turns, hop = 0) => {                           // round and round over his head, in a flat circle
    const ang = k * Math.PI * 2 * turns, sx = Math.cos(ang), gx = sx * 22, gyy = -96;
    f.y = (a.fy ?? gy) - hop;
    v.vx = v.vy = 0; v.x = f.x + D * gx * S + D * sx * L; v.y = f.y + gyy * S - L * 0.35 + L; v.action.spin = D * sx * Math.PI / 2; v.face = -D; v.drawZ = Math.sin(ang) > 0 ? 0.5 : -0.5;
    a.pose = P(-0.1, -8, [0.9, 1.2], [-0.4, 0.8], { grip: [gx, gyy] });
    if (Math.random() < dt * 30) burst(v.x, v.y - 30, ['#ffffff', '#cfefff'], 1, 0, Math.PI, 200, { grav: 0 });
  };
  const FRONT = 0.55, BACK = -Math.PI - 0.55, OVER = -Math.PI / 2, DANGLE = 1.25;
  const slamAt = (n, th) => {                                       // SLAM - their whole body into the floor, and the floor BREAKS
    const hx = f.x + D * Math.cos(th) * (30 * S + 80), hy = gy;
    painfulSlam(v, hx, hy, n, false); v.damage += (C.slamDmg - BROLY.slamHit.dmg) * pw + BROLY.slamHit.dmg * (pw - 1);
    shake = Math.max(shake, 28 + 3 * n); camPunch = 1; sfx.whoosh(true); sfx.slam();
    hitstop = Math.max(hitstop, 0.07 + 0.012 * n);                  // (a real freeze on every one - the song's clock keeps going through it)
    impactFrame = Math.max(impactFrame, 0.07 + 0.01 * n); impactAt = { x: hx, y: hy - 20, ang: Math.PI / 2, all: n >= 3, focus: true, invert: n % 2 === 1 };
    a.zoomKick = 0.32 + 0.03 * n; a.slamX = hx; a.lastSlam = T;     // (the camera CRASHES in on it)
    a.ifr = { t: 0, x: hx, y: hy, n, seed: hx * 0.37 + n * 7.1 };     // (and the SHATTER impact frame - see drawHGrindCut)
    cracks.push({ x: hx, y: hy, life: 6, max: 6, seed: (hx * 3.3 + n) % 1000, size: 1.3 + 0.15 * n });
    burst(hx, hy - 10, ['#cfefff', '#ffffff', '#8fd8ff'], 34 + 4 * n, -Math.PI / 2, 1.5, 900 + 40 * n, { grav: 1100 });   // (ice flying)
    burst(hx, hy - 6, ['#806b5a', '#b4b4bb', '#5a5246'], 16, -Math.PI / 2, 1.2, 700, { grav: 1300 });                     // (chunks of floor)
    for (let k = 0; k < 2 + Math.floor(n / 2); k++) auraWaves.push({ x: hx, y: hy - 10, t: -k * 0.08, dur: 0.35, max: 120 + 20 * n + 40 * k, color: k % 2 ? '#8fd8ff' : '#ffffff' });   // (shockwaves rolling out)
    for (let k = 0; k < 5; k++) { const sx = hx + (k - 2) * 26 + (Math.random() - 0.5) * 10; particles.push({ x: sx, y: hy, vx: 0, vy: -700 - Math.random() * 500, life: 0.35, max: 0.35, size: 5, color: '#e6f7ff', type: 'bit', grav: 2400 }); }   // (ice spikes bursting up)
    dust(hx, hy, 24 + 3 * n, 2.8); ring(hx, hy - 10); ring(hx, hy - 30);
    if (n === 3) startXray(v, 'RIBS', hx, hy - 30, true);
    if (n === GRIND_CUT.slams.length - 1) startXray(v, 'SPINE', hx, hy - 30, true);
  };
  // the scream: in time with the clip's
  const scr = C.screams.findIndex(([s0, s1]) => T >= s0 && T < s1);
  v.action.scream = scr >= 0;
  if (scr >= 0 && ev('scream' + scr)) painTexts.push({ x: v.x, y: v.y - 140, t: Math.min(1.2, C.screams[scr][1] - C.screams[scr][0]), max: 1.2, text: 'AAAAAGH!', big: true });
  // ---- the main floor: he walks them out to the middle first ----
  if (T < 0.9) {
    const k = clamp(T / 0.9, 0, 1); f.x = lerp(a.x0, a.cx, k); f.y = lerp(a.y0, gy, k); f.ground = true; f.onPlatform = null; a.fy = gy;
    hold(lerp(0.3, DANGLE, k) + Math.sin(T * 14) * 0.08, 0.5, -0.1); camOn(f.x, gy - 120, 1.3, 4);
    return;
  }
  if (T < 25.8) { f.x = a.cx; f.y = gy; f.ground = true; }   // (in the middle for the slams - after that he moves)
  // the floor slams: EVERY one lands in FRONT of him - between them he TURNS to face where the next one goes (stepping over
  // to it), so they come off the floor behind him and go up and over his head to it
  const slamIdx = C.slams.findIndex(([t]) => T < t);
  const Di = i => a.D0 * (i % 2 === 0 ? -1 : 1);
  if (T < 25.8) {
    for (let i = 0; i < C.slams.length; i++) if (T >= C.slams[i][0] && ev('slam' + i)) { D = a.D = Di(i); f.face = D; slamAt(i, FRONT); }
    const prevI = slamIdx > 0 ? slamIdx - 1 : slamIdx < 0 ? C.slams.length - 1 : -1;
    const inImpact = prevI >= 0 && T - (a.lastSlam ?? -9) < 0.22;
    const segI = inImpact || slamIdx < 0 ? prevI : slamIdx;
    D = a.D = segI >= 0 ? Di(segI) : a.D0; f.face = D;
    a.fxNow = approach(a.fxNow ?? a.cx, a.cx + D * 45, 300 * dt); f.x = a.fxNow;   // (shifting his feet toward each slam)
    const mirror = (th, fromD) => fromD === D ? th : Math.PI - th;  // (an arm angle from his other facing, seen from this one)
    const restTh = prevI >= 0 ? mirror(FRONT, Di(prevI)) : mirror(DANGLE, a.D0);
    // what he's doing between slams (special beats first)
    if (T >= 3.0 && T < 4.5) { whirl((T - 3.0) / 1.5, 2); camOn(f.x, gy - 170, 1.0, 4); return; }
    if (T >= 6.0 && T < 8.1) { whirl((T - 6.0) / 2.1, 3, Math.sin((T - 6) / 2.1 * Math.PI) * 30); camOn(v.x, v.y - 60, T > 6.6 && T < 7.8 ? 1.6 : 1.0, 5); return; }
    if (T >= 4.5 && T < 4.8) { hold(OVER, 0.5, -0.1, -8); camOn(f.x + D * 20, gy - 150, 2.2, 8); return; }   // (a look at his grip)
    if (inImpact) {                                                // the IMPACT beat: they BOUNCE off the floor, he's bent right over it
      const u = (T - a.lastSlam) / 0.22, bounce = Math.sin(u * Math.PI) * 0.35;
      hold(FRONT - bounce, 0.5, 0.55, -18);
      camOn(a.slamX ?? f.x, gy - 90, 1.2 + (a.zoomKick || 0) * (1 - u), 9);
      return;
    }
    if (T >= 22.6 && T < 25.8) {                                   // held up high, screaming - shaken
      const k = clamp((T - 22.6 - 0.22) / 0.4, 0, 1), sh = Math.sin(T * 30) * 0.12;
      hold(lerp(FRONT, OVER, easeOut(k)) + sh, 0.5, -0.15, -10); camOn(v.x, v.y - 60, 1.6, 5); return;
    }
    if (slamIdx < 0) { hold(restTh); return; }
    // between slams: lift them back up off the floor (they're BEHIND him now - he's turned), then up over his head and DOWN in front
    const t0 = prevI >= 0 ? C.slams[prevI][0] + 0.22 : 0.9, t1 = C.slams[slamIdx][0];
    const swingDur = Math.min(0.42, (t1 - t0) * 0.6), sw0 = t1 - swingDur;   // (FAST - up and over and down in under half a second)
    const behind = restTh > Math.PI / 2, liftTo = behind ? Math.PI + 0.5 : -0.5;
    if (T < sw0) {                                                 // lifting them back up off the floor
      const k = easeOut(clamp((T - t0) / Math.max(0.1, Math.min(0.5, sw0 - t0)), 0, 1)), sh = scr >= 0 ? Math.sin(T * 26) * 0.1 : Math.sin((T - t0) * 4.2) * 0.3 * k;   // (screaming: shaken - otherwise swinging from his fist)
      hold(lerp(restTh, liftTo, k) + sh);
      camOn(f.x, gy - 130, scr >= 0 ? 1.5 : 1.15, 4);
    } else {                                                       // UP over his head... and DOWN in front of him, accelerating all the way
      const k = (T - sw0) / swingDur, up = 0.45, idx = slamIdx; a.fastOK = k > 0.08;
      // (no two alike: odd ones he HOPS up into the swing and drives them down from the top of the jump; every 3rd goes a
      //  full extra turn round over his head first; the rest are straight whips)
      const spin360 = idx % 3 === 2, hopUp = idx % 2 === 1;
      const rot = behind ? 1 : -1;                                 // (behind him: round over the top forwards; in front: straight up)
      const over = (behind ? Math.PI * 1.5 : -Math.PI / 2) + (spin360 ? rot * Math.PI * 2 : 0);
      const target = (behind ? Math.PI * 2 : 0) + (spin360 ? rot * Math.PI * 2 : 0) + FRONT;
      const th = k < up ? lerp(liftTo, over, easeOut(k / up)) : lerp(over, target, ((k - up) / (1 - up)) ** 2.6);
      const hop = hopUp ? Math.sin(clamp(k, 0, 1) * Math.PI) * 70 : 0;
      f.y = gy - hop; f.ground = hop < 1;
      const lean = k < up ? -0.25 : 0.55;                          // (rearing back... then throwing his whole body into it)
      hold(th, Math.cos(th) < 0 ? -0.5 : 0.5, lean, k < up ? -4 : -14);
      if (k > up) { if (Math.random() < dt * 60) burst(v.x, v.y - 40, ['#ffffff', '#cfefff'], 1, 0, Math.PI, 220, { grav: 0 }); if (Math.random() < dt * 40) ghosts.push({ fig: figureOf(v), life: 0.15, max: 0.15, color: '#cfefff' }); }
      camOn(f.x, gy - 140 - hop * 0.5, k < up ? 1.0 : 0.92, 6);
    }
    return;
  }
  // ---- THE LEAP, THE ROAR, THE DIVE, THE WALL ----
  const dirE = a.cx < (stageL() + stageR()) / 2 ? -1 : 1, edgeX = dirE > 0 ? stageR() : stageL();
  if (T < 28.8) {                                                  // he LEAPS up with them - and ROARS up there
    if (ev('leap')) { a.lf = { x: f.x, y: f.y }; dust(f.x, gy, 20, 2.4); sfx.whoosh(true); D = a.D = dirE; }
    const k = easeOut(clamp((T - 25.8) / 1.2, 0, 1)), apex = { x: lerp(a.lf.x, edgeX - dirE * 220, 0.5), y: gy - 420 };
    f.x = lerp(a.lf.x, apex.x, k); f.ground = false; a.fy = lerp(a.lf.y, apex.y, k);
    whirl((T - 25.8) / 1.0, 2.5);
    if (T >= 27.6) {                                               // THE ROAR: green ki blasting off him
      a.pose = P(-0.35, -10, [0.8, 0.8], [-0.7, 0.5], { grip: [0, -96] });
      if (ev('roar')) { shake = 26; impactFrame = 0.1; impactAt = { x: f.x, y: f.y - 60, ang: 0, all: true, focus: true, invert: true }; auraWaves.push({ x: f.x, y: f.y - 60, t: 0, dur: 0.5, max: 260, color: '#4dff6a' }); }
      if (Math.random() < dt * 30) bolt(f.x + (Math.random() - 0.5) * 70 * S, f.y - Math.random() * 110 * S, Math.random() * Math.PI * 2, 60, 0.08, Math.random() < 0.5 ? '#4dff6a' : '#ffffff');
      camOn(f.x, f.y - 90, 1.7, 6);
    } else camOn(f.x, (gy + f.y) / 2 - 80, 0.9, 5);
    return;
  }
  if (T < 29.6) {                                                  // the DIVE - down onto the stage, near the edge
    if (ev('dive')) { a.df = { x: f.x, y: f.y }; sfx.whoosh(true); }
    const k = clamp((T - 28.8) / 0.8, 0, 1) ** 2;
    f.x = lerp(a.df.x, edgeX - dirE * 140, k); a.fy = lerp(a.df.y, gy, k); f.y = a.fy;
    hold(lerp(OVER, FRONT, k), 0.5, 0.5, -6);
    if (Math.random() < dt * 60) ghosts.push({ fig: figureOf(f), life: 0.2, max: 0.2, color: '#8fd8ff' });
    camOn(f.x, f.y - 60, 0.95, 8);
    return;
  }
  const sL = stageL() + 120, sR = stageR() - 120;
  if (T < 32.4) {                                                  // SMASHED face-first into the floor - and DRAGGED across the whole stage
    if (ev('wall')) { painfulSlam(v, f.x + D * 60, gy, 5, false); v.damage += (C.slamDmg - BROLY.slamHit.dmg) * pw; shake = 34; camPunch = 1; burst(f.x, gy, ['#cfefff', '#ffffff', '#8fd8ff'], 40, -Math.PI / 2, 1.4, 800, { grav: 700 }); }
    a.tickT = (a.tickT || 0) - dt;
    // THREE passes, FAST - across, a whip round, back across, round again, across once more (never off the stage)
    const passes = 3, per = 2.8 / passes, pi = Math.min(passes - 1, Math.floor((T - 29.6) / per)), pu = clamp((T - 29.6 - pi * per) / (per * 0.82), 0, 1);
    D = a.D = (pi % 2 === 0 ? -dirE : dirE); f.face = D;
    const from = D > 0 ? sL : sR, far = D > 0 ? sR : sL;
    f.x = lerp(pi === 0 ? edgeX - dirE * 140 : from, far, pu * pu * (3 - 2 * pu) * 0.25 + pu * 0.75);   // (a quick burst up to speed)
    if (pu >= 1 && ev('turn' + pi)) { sfx.whoosh(true); dust(f.x, gy, 16, 2.2); shake = Math.max(shake, 14); }   // (skidding round at the end of a pass) f.y = gy; f.ground = true;   // (exactly as far as the stage goes - never off it)
    const vs = ((v.look && v.look.scale) || 1) * (v.sizeMul || 1);
    // BY THE THROAT: their neck in his fist, their head toward him, the rest of them flat on the floor out in front of him
    v.vx = v.vy = 0; v.x = f.x + D * (52 * S + 28 * vs); v.y = gy - 6 + 48 * vs; v.action.spin = -D * Math.PI / 2; v.face = D;
    const run = Math.sin(T * 26);
    a.pose = P(0.95, -20, [run * 1.1, 0.6], [-run * 1.1, 0.6], { grip: [52, -8], armB: [-1.0, -0.4] });   // (bent right over, fist round their throat)
    if (a.tickT <= 0) { a.tickT = C.tick; v.damage += C.tickDmg * pw; v.hitFlash = 0.06; burst(v.x + D * 30, gy - 10, ['#cfefff', '#ffffff', '#ffd23f'], 7, D > 0 ? Math.PI : 0, 0.8, 460, { grav: 300 }); shake = Math.max(shake, 10); sfx.hit(0.3); }
    if (Math.random() < dt * 25) cracks.push({ x: v.x, y: gy, life: 3, max: 3, seed: Math.random() * 1000, size: 0.7 });   // (a trench of cracked ice behind them)
    a.ghostT = (a.ghostT || 0) - dt; if (a.ghostT <= 0) { a.ghostT = 0.03; ghosts.push({ fig: figureOf(f), life: 0.18, max: 0.18, color: '#8fd8ff' }); }
    camOn(f.x + D * 60, gy - 80, 1.05, 6);
    return;
  }
  if (T < 33.3) {                                                  // up off the floor... over his head
    const k = easeOut(clamp((T - 32.4) / 0.6, 0, 1));
    hold(lerp(FRONT, OVER, k), 0.5, -0.2, -8); camOn(f.x, gy - 120, 1.15, 5);
    return;
  }
  // 33.3: HURLED away - the launch (the way he was dragging them) - and they're BACK on the stage
  stopGrindSong(f); arcticFlashAt = performance.now();
  v.action = null; v.drawZ = 0; f.action = null;
  painfulSlam(v, v.x, v.y, 3, true);
  knock(v, C.final, D, pw, v.x, v.y - 20);
  f.y = gy; f.ground = true; f.vx = f.vy = 0;
  f.action = { type: 'land', t: 0, dur: 0.3 };
}
// THE ARCTIC: Glacier Grind takes the two of them somewhere else entirely - a frozen wasteland of snow and ice under a
// blue sky, jagged white mountains all round - and only the two of them are there. Back to the stage when it's over.
// (World units: the floor is still at STAGE.y, the snowfield runs out past the edges of the screen.)
let arcticFlashAt = -1e9;                                       // (the white-out going back - see render)
const arcticCut = () => fighters.find(f => f.action && f.action.type === 'hGrindCut' && !f.action.quake) || null;
// THE GLACIER STAGE: the arctic (sky, clouds, mountains) - then a cold sea rolling below, and the ICEBERG itself: a snowy
// top, glassy blue cliffs going down into the water (narrowing as they go), and floating ICE FLOES for platforms
function drawGlacierStage() {
  const b3 = (typeof BG3 !== 'undefined' && BG3.drew);                      // (the 3D background has its own sky, ranges, sea and bergs)
  if (!b3) drawArctic(false);
  const vb = viewBounds(), L = vb.l - 400, R = vb.r + 400, now = performance.now() / 1000, sea = STAGE.y + 70;
  const g = ctx.createLinearGradient(0, sea, 0, sea + 900);         // the ARCTIC SEA
  g.addColorStop(0, '#3f7fb8'); g.addColorStop(0.25, '#1f4f86'); g.addColorStop(1, '#0a1f3e');
  if (!b3) { ctx.fillStyle = g; ctx.fillRect(L, sea, R - L, 1400); }
  ctx.strokeStyle = 'rgba(220,240,255,0.35)'; ctx.lineWidth = 2;
  if (!b3) for (let i = 0; i < 8; i++) { const y = sea + 10 + i * i * 9; ctx.beginPath();
    for (let x = L; x < R; x += 40) ctx.lineTo(x, y + Math.sin(x * 0.012 + now * 1.4 + i) * (3 + i)); ctx.stroke(); }
  if (!b3) for (let i = 0; i < 6; i++) {                              // (little bergs drifting out at sea)
    const bx = L + ((i * 571 + now * 6) % (R - L + 400)) - 200, by = sea + 30 + (i % 3) * 40, bw = 50 + hash(i) * 70;
    ctx.fillStyle = '#e8f4ff'; ctx.beginPath(); ctx.moveTo(bx - bw / 2, by); ctx.lineTo(bx - bw * 0.2, by - bw * 0.35); ctx.lineTo(bx + bw * 0.25, by - bw * 0.22); ctx.lineTo(bx + bw / 2, by); ctx.closePath(); ctx.fill();
  }
  // THE ICEBERG: cliffs of blue ice, narrowing down into the water
  const x0 = STAGE.x, x1 = STAGE.x + STAGE.w, top = STAGE.y, depth = STAGE.h + 260;
  const berg = [[x0, top], [x1, top], [x1 - 30, top + depth * 0.35], [x1 - 110, top + depth * 0.7], [x1 - 240, top + depth], [x0 + 260, top + depth], [x0 + 120, top + depth * 0.68], [x0 + 25, top + depth * 0.32]];
  const ig = ctx.createLinearGradient(0, top, 0, top + depth);
  ig.addColorStop(0, '#bfe6ff'); ig.addColorStop(0.5, '#7fc3ee'); ig.addColorStop(1, '#2f6fa8');
  ctx.fillStyle = ig; ctx.beginPath(); ctx.moveTo(berg[0][0], berg[0][1]); for (const q of berg) ctx.lineTo(q[0], q[1]); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3;      // (the facets in the ice)
  for (let i = 0; i < 9; i++) { const fx = lerp(x0 + 60, x1 - 60, (i + 0.5) / 9), fy = top + 30 + hash(i * 3.1) * 70;
    ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + (hash(i) - 0.5) * 90, fy + 80 + hash(i * 2) * 90); ctx.stroke(); }
  ctx.fillStyle = 'rgba(10,40,80,0.25)'; ctx.fillRect(x0, sea - 4, x1 - x0, 10);   // (the waterline on it)
  ctx.fillStyle = '#ffffff';                                          // the SNOW on top, drifting over the edges
  ctx.beginPath(); ctx.moveTo(x0 - 10, top + 6);
  for (let x = x0 - 10; x <= x1 + 10; x += 40) ctx.lineTo(x, top - 4 - Math.abs(Math.sin(x * 0.03)) * 6);
  ctx.lineTo(x1 + 10, top + 6);
  for (let x = x1 + 10; x >= x0 - 10; x -= 30) ctx.lineTo(x, top + 12 + (hash(x * 0.1) * 10));
  ctx.closePath(); ctx.fill();
  for (const pl of PLATFORMS) {                                       // ICE FLOES
    ctx.fillStyle = '#8fd0f4'; ctx.beginPath(); ctx.moveTo(pl.x, pl.y); ctx.lineTo(pl.x + pl.w, pl.y); ctx.lineTo(pl.x + pl.w - 22, pl.y + 26); ctx.lineTo(pl.x + 30, pl.y + 30); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(pl.x - 4, pl.y - 5, pl.w + 8, 9);
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(pl.x + 20, pl.y + 10, pl.w * 0.3, 3);
  }
}
function drawArctic(field = true) {
  const vb = viewBounds(), L = vb.l - 400, R = vb.r + 400, T = vb.t - 400, gy = STAGE.y;
  // the sky
  const sky = ctx.createLinearGradient(0, T, 0, gy);
  sky.addColorStop(0, '#2f6fd1'); sky.addColorStop(0.55, '#5ea1e8'); sky.addColorStop(1, '#bfe0fa');
  ctx.fillStyle = sky; ctx.fillRect(L, T, R - L, gy - T + 2);
  // clouds (drifting)
  const now = performance.now() / 1000;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  for (let i = 0; i < 9; i++) {
    const cx = L + ((i * 433 + now * 8 + cam.x * 0.85) % (R - L + 600)) - 300 + cam.x * 0.15, cy = T + 260 + (i % 3) * 110 + hash(i) * 60, w = 120 + hash(i * 7) * 120;
    for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.ellipse(cx + (k - 1.5) * w * 0.35, cy - Math.sin(k * 1.3) * 18, w * 0.32, w * 0.2, 0, 0, Math.PI * 2); ctx.fill(); }
  }
  // the MOUNTAINS: two ranges (the far one paler and slower), jagged, snow on the top, blue shade on one side
  const range = (par, base, hgt, n, light, dark, snow, seed) => {
    const off = cam.x * par, span = 620;
    for (let i = Math.floor((L - off) / span) - 1; i <= Math.floor((R - off) / span) + 1; i++) {
      const mx = i * span + off + hash(i * 3.7 + seed) * 300, h = hgt * (0.6 + 0.5 * hash(i * 1.9 + seed)), w = span * (0.6 + 0.4 * hash(i + seed));
      const peak = { x: mx, y: base - h };
      ctx.fillStyle = light; ctx.beginPath(); ctx.moveTo(mx - w, base); ctx.lineTo(peak.x, peak.y); ctx.lineTo(mx + w, base); ctx.closePath(); ctx.fill();
      ctx.fillStyle = dark; ctx.beginPath(); ctx.moveTo(peak.x, peak.y); ctx.lineTo(mx + w, base); ctx.lineTo(mx + w * 0.15, base); ctx.closePath(); ctx.fill();   // (the shadowed face)
      ctx.fillStyle = snow; ctx.beginPath(); ctx.moveTo(peak.x, peak.y);   // (the snowcap, ragged)
      for (let k = 0; k <= 6; k++) { const u = k / 6, sx = lerp(mx - w * 0.36, mx + w * 0.36, u), sy = peak.y + h * 0.36 + (k % 2 ? -h * 0.08 : h * 0.04) * (1 + hash(i + k)); ctx.lineTo(sx, sy); }
      ctx.closePath(); ctx.fill();
    }
  };
  range(0.88, gy - 60, 430, 0, '#b4d0ec', '#93b8dc', '#f2f8ff', 1);   // (far away - pale, small)
  range(0.7, gy - 10, 300, 0, '#cfe2f4', '#9cbfe2', '#ffffff', 5);
  if (!field) return;
  // the SNOWFIELD - the floor
  const g = ctx.createLinearGradient(0, gy, 0, gy + 700);
  g.addColorStop(0, '#f4faff'); g.addColorStop(0.3, '#d8ebfa'); g.addColorStop(1, '#9cc2e6');
  ctx.fillStyle = g; ctx.fillRect(L, gy, R - L, 1200);
  ctx.strokeStyle = 'rgba(120,165,210,0.45)'; ctx.lineWidth = 3;
  for (let i = 0; i < 14; i++) {                                   // (drifts and ridges in the snow)
    const y = gy + 18 + i * i * 6, x0 = L + hash(i * 2.2) * 400;
    ctx.beginPath(); ctx.moveTo(x0, y); for (let x = x0; x < R; x += 120) ctx.lineTo(x, y + Math.sin(x * 0.01 + i) * 6); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(L, gy - 2, R - L, 4);   // (the edge of the ice)
}
// (drawing - the letterbox, and the scream lines off them every time they scream)
function drawHGrindCut(f) {
  const a = f.action, v = a.victim, sc = sctx, now = performance.now() / 1000;
  sc.save();
  if (a.songT < 0.45) { sc.fillStyle = `rgba(235,248,255,${1 - a.songT / 0.45})`; sc.fillRect(-OX, -OY, SW, SH); }   // (the white-out: transported)
  if (v && v.action && v.action.scream) {
    const sp = v.action.spin || 0, s = (v.look && v.look.scale || 1) * (v.sizeMul || 1), hx = v.x + Math.sin(sp) * 47 * s, hy = v.y - 48 * s - Math.cos(sp) * 47 * s;
    const p = toScreen(hx, hy), Z = camZ();
    sc.strokeStyle = 'rgba(255,255,255,0.85)'; sc.lineWidth = 3; sc.lineCap = 'round';
    for (let i = 0; i < 10; i++) { const an = i / 10 * Math.PI * 2 + now * 2, r0 = 22 * Z, r1 = (46 + 14 * Math.sin(now * 40 + i)) * Z; sc.beginPath(); sc.moveTo(p.x + Math.cos(an) * r0, p.y + Math.sin(an) * r0); sc.lineTo(p.x + Math.cos(an) * r1, p.y + Math.sin(an) * r1); sc.stroke(); }
  }
  // THE SHATTER IMPACT FRAME (every slam): for a split second the world drops away - a black frame, the two of them as
  // WHITE silhouettes, a red burst from the impact; then it FLIPS - white, black silhouettes, and the ice cracking out
  // across the screen from where they hit
  if (a.ifr) {
    const I = a.ifr, Z = camZ(), p = toScreen(I.x, I.y), flip = I.t > 0.07, fade = I.t < 0.14 ? 1 : 1 - (I.t - 0.14) / 0.06;
    sc.save(); sc.globalAlpha = clamp(fade, 0, 1);
    sc.fillStyle = flip ? '#f4fbff' : '#050505'; sc.fillRect(-OX, -OY, SW, SH);
    if (!flip) {                                                     // the red burst - spikes out from the impact
      sc.fillStyle = '#d0141a';
      for (let i = 0; i < 18; i++) {
        const an = i / 18 * Math.PI * 2 + hash(I.seed + i) * 0.3, r0 = 30 * Z, r1 = (260 + 380 * hash(I.seed + i * 3.1)) * Z, w = 0.05 + 0.05 * hash(i + I.seed);
        sc.beginPath(); sc.moveTo(p.x + Math.cos(an - w) * r0, p.y + Math.sin(an - w) * r0); sc.lineTo(p.x + Math.cos(an) * r1, p.y + Math.sin(an) * r1); sc.lineTo(p.x + Math.cos(an + w) * r0, p.y + Math.sin(an + w) * r0); sc.fill();
      }
    } else {                                                         // the ice CRACKING out from it - jagged, branching
      sc.strokeStyle = '#2a6f9e'; sc.lineCap = 'round';
      for (let i = 0; i < 11; i++) {
        let an = i / 11 * Math.PI * 2 + hash(I.seed * 1.7 + i), x = p.x, y = p.y, len = (520 + 300 * hash(I.seed + i * 5.3)) * Z;
        sc.lineWidth = 4; sc.beginPath(); sc.moveTo(x, y);
        for (let k = 1; k <= 7; k++) {
          an += (hash(I.seed + i * 11 + k) - 0.5) * 0.7; const step = len / 7; x += Math.cos(an) * step; y += Math.sin(an) * step; sc.lineTo(x, y);
          if (k === 3 || k === 5) { const ba = an + (hash(i + k * 3.3) < 0.5 ? 0.7 : -0.7); sc.moveTo(x, y); sc.lineTo(x + Math.cos(ba) * step * 1.4, y + Math.sin(ba) * step * 1.4); sc.moveTo(x, y); }
        }
        sc.stroke(); sc.lineWidth = Math.max(1, 4 - 0);
      }
    }
    // the two of them, in silhouette (white on the black - black on the white)
    const c0 = ctx; ctx = sc; sc.save(); applyCamera(sc);
    for (const g of [f, v]) if (g) drawFigure(figureOf(g), { tint: flip ? '#050505' : '#ffffff' });
    sc.restore(); ctx = c0;
    sc.restore();
  }
  sc.fillStyle = '#000'; sc.fillRect(-OX, -OY, SW, 54 + OY); sc.fillRect(-OX, H - 54, SW, 54 + OY);   // letterbox
  sc.restore();
}

// (the OLD Glacier Grind - kept for reference, nothing starts it now)
function stepHunterGrind(f, a, dt) {
  const v = hunterHeld(f, a), G = H_GRIND, S = hScale(f);
  if (!v) { iceWallCollapse(a); f.action = { type: 'land', t: 0, dur: 0.2 }; return true; }
  a.pt += dt; a.air = false;
  const F = a.dir, run = Math.sin(a.t * 26);
  const edgeX = F > 0 ? stageR() : stageL();
  const ice = ['#cfefff', '#ffffff', '#8fd8ff'];
  const next = ph => { a.ph = ph; a.pt = 0; };
  const grind = (x, y, ang) => {                                 // a tick of the grind: damage + sparks and ice flying
    a.tickT = (a.tickT || 0) - dt;
    if (a.tickT > 0) return;
    a.tickT = G.tick; hunterTick(f, v, G.tickDmg * (f.ultPower || 1));
    burst(x, y, ice, 6, ang, 0.7, 460, { grav: 300 }); burst(x, y, ['#ffd23f', '#ffffff'], 3, ang, 0.5, 520, { grav: 300 });
    shake = Math.max(shake, 8); sfx.hit(0.3);
  };
  const L0 = stageL() + G.margin * S, R0 = stageR() - G.margin * S;   // (the main floor, with room to swing them)
  if (a.ph === 'grip') {                                         // takes them by the face, lifts them off their feet
    f.vx = 0; f.vy = 0; f.face = F;
    v.vx = v.vy = 0; v.x = f.x + F * 36 * S; v.y = f.y - 14 * S; v.action.spin = 0; v.face = -F;
    a.poseOverride = pose({ lean: 0.1, bob: -6, legA: [0.6, 0.5], legB: [-0.5, 0.3], grip: [34, -78] });
    if (a.pt >= G.grip) {
      const onMain = f.ground && !f.onPlatform && f.x > STAGE.x + 20 && f.x < STAGE.x + STAGE.w - 20;
      if (onMain) { next('drag'); spawnIceWall(f, a, v); }
      else { a.from = { x: f.x, y: f.y }; a.to = { x: clamp(f.x, L0, R0), y: STAGE.y }; next('leap'); }   // (in the air / on a platform / off stage: back onto the main floor first)
      sfx.whoosh(true);
    }
    return true;
  }
  if (a.ph === 'leap') {                                         // LEAPS back onto the stage with them in his fist
    const k = clamp(a.pt / G.leap, 0, 1), e = easeInOut(k);
    f.x = lerp(a.from.x, a.to.x, e); f.y = lerp(a.from.y, a.to.y, e) - Math.sin(k * Math.PI) * 140; f.vx = f.vy = 0; f.face = F;
    v.vx = v.vy = 0; v.x = f.x + F * 36 * S; v.y = f.y - 14 * S; v.action.spin = 0; v.face = -F;
    a.poseOverride = pose({ lean: 0.2, bob: -10, legA: [1.1, 1.4], legB: [0.3, 1.0], grip: [34, -78] });
    if (k >= 1) {
      f.y = STAGE.y; f.ground = true; f.onPlatform = false;
      dust(f.x, STAGE.y, 16, 2.2); shake = Math.max(shake, 14); sfx.slam();
      // (room to run: drag toward the far side if he landed near an edge facing it)
      if ((F > 0 ? R0 - f.x : f.x - L0) < 160) a.dir = -F;
      next('drag'); spawnIceWall(f, a, v);
    }
    return true;
  }
  if (a.ph === 'drag') {                                         // DRAGS them along, FACE FIRST through a wall of ice
    f.face = F;
    if (!f.ground) { f.vx = F * 300; f.vy = 2200; }
    else { f.vx = F * G.speed; f.vy = 0; }
    v.vx = v.vy = 0; v.x = f.x + F * (24 * S + 46); v.y = f.y - 34; v.action.spin = F * Math.PI / 2; v.face = -F;
    a.poseOverride = pose({ lean: 0.75, bob: -16, legA: [run * 1.1, 0.6], legB: [-run * 1.1, 0.6], grip: [44, -52], armB: [-1.0, -0.4] });
    a.ghostT = (a.ghostT || 0) - dt;
    if (a.ghostT <= 0) { a.ghostT = 0.03; ghosts.push({ fig: figureOf(f), life: 0.18, max: 0.18, color: '#8fd8ff' }); }
    const headX = v.x + F * 40, headY = v.y - 40;
    iceWallSmash(a, headX, F);                                   // the wall crumbles where their face goes through it
    grind(headX, headY, F > 0 ? Math.PI : 0);
    const onMain = f.ground && !f.onPlatform;
    if (onMain && (F > 0 ? f.x + f.vx * dt >= edgeX - 30 : f.x + f.vx * dt <= edgeX + 30)) {   // THE EDGE: over it and down the wall
      iceWallCollapse(a);
      if (wideFloor()) { next('smash'); return true; }      // (the walk-off stage: no wall to go down - straight to the slams)
      f.x = edgeX + F * 30; a.wallY = f.y; next('wall'); f.ground = false; sfx.whoosh(true);
      return true;
    }
    if (a.pt >= G.drag || (!f.ground && a.pt > 0.6)) { iceWallCollapse(a); next('smash'); }
    return true;
  }
  if (a.ph === 'wall') {                                         // DOWN THE WALL: their face ground into the side of the stage
    const bottom = STAGE.y + (STAGE.h || 140) + 30;              // (the victim's feet stop just past the bottom of the wall)
    f.face = -F; f.vx = 0; f.vy = 0;
    f.x = edgeX + F * (16 + 46 * S); f.y = Math.min(bottom + 30 * S, f.y + G.wallSpeed * dt);
    v.vx = v.vy = 0; v.x = edgeX + F * 16; v.y = f.y - 30 * S; v.action.spin = F * Math.PI * 0.15; v.face = F;
    a.poseOverride = pose({ lean: 0.6, bob: -10, legA: [0.9, 1.3], legB: [0.2, 0.9], grip: [42, -56] });
    grind(edgeX + F * 4, v.y - 40, F > 0 ? 0 : Math.PI);
    if (Math.random() < dt * 40) particles.push({ x: edgeX + F * 2, y: v.y - 40, vx: 0, vy: -200, life: 0.25, max: 0.25, size: 3, color: '#cfefff', type: 'bit', grav: 0 });
    if (a.pt >= G.wall) { next('rise'); a.from = { x: f.x, y: f.y }; sfx.whoosh(true); }
    return true;
  }
  if (a.ph === 'rise') {                                         // flies back up onto the stage with them
    const k = easeOut(clamp(a.pt / G.rise, 0, 1)), tx = clamp(edgeX - F * 70, L0, R0), ty = STAGE.y;
    f.x = lerp(a.from.x, tx, k); f.y = lerp(a.from.y, ty - 2, k); f.vx = f.vy = 0; f.face = -F;
    v.vx = v.vy = 0; v.x = f.x - F * 30 * S; v.y = f.y - 40; v.action.spin = F * Math.PI / 2 * k; v.face = F;
    a.poseOverride = pose({ lean: -0.2, bob: -4, legA: [0.9, 1.4], legB: [0.3, 1.0], grip: [30, -70] });
    if (a.pt >= G.rise) { f.y = ty; f.ground = true; a.dir = -F; next('smash'); }
    return true;
  }
  // THE SMASH: by the ankles - SWUNG round and round over his head in the air, then SLAMMED into the floor. Again. And
  // again: 8 times, front, back, front, back... the last one launches them.
  if (a.floorY === undefined) { a.floorY = STAGE.y; f.x = clamp(f.x, L0, R0); }   // (always on the main floor, room both sides)
  f.vx = 0; f.vy = 0; f.face = a.dir;
  const D = a.dir, front = 0.55, back = -Math.PI - 0.55, over = -Math.PI / 2;
  // (ONE big whirl overhead into the first slam - every slam after it is a straight WHIP over his head into the floor)
  const first = G.swing + G.slamT, n = a.pt < first ? 0 : Math.min(G.slams - 1, 1 + Math.floor((a.pt - first) / G.whip));
  const u = n === 0 ? a.pt : a.pt - first - (n - 1) * G.whip;
  const side = n % 2 ? back : front, prev = n % 2 ? front : back;
  let th, z = 0.5, hop = 0, swingX = null;
  if (n === 0 && u < G.swing) {                                  // the first: SWUNG round overhead (he hops up into it)
    const k = u / G.swing;
    hop = Math.sin(k * Math.PI) * G.hop;
    const ang = (n % 2 ? 1 : 0) * Math.PI + k * Math.PI * 2 * G.turns;   // (round and round, ending over the side it'll hit)
    th = over; swingX = Math.cos(ang); z = Math.sin(ang) > 0 ? 0.5 : -0.5;
    if (Math.random() < dt * 30) burst(f.x + D * swingX * 90, a.floorY - 150 * S - hop, ['#ffffff', '#cfefff'], 1, 0, Math.PI, 200, { grav: 0 });
  } else {                                                       // ...DOWN into the floor (accelerating all the way)
    const k = n === 0 ? clamp((u - G.swing) / (G.slamT * 0.85), 0, 1) ** 2 : clamp(u / (G.whip * 0.8), 0, 1) ** 2.4;
    th = n === 0 ? lerp(over, side, k) : lerp(prev, side, k); z = Math.cos(th) < 0 ? -0.5 : 0.5;
    if (n > 0 && k < 0.5 && Math.random() < dt * 40) burst(f.x, a.floorY - 120 * S, ['#ffffff'], 1, Math.PI / 2, 1.4, 160, { grav: 0 });   // (whoosh lines over his head)
    if (k >= 1 && (a.slams || 0) <= n) {                         // SLAM
      a.slams = n + 1;
      const hx = f.x + D * Math.cos(th) * (30 * S + 80), hy = a.floorY;
      if (n < G.slams - 1) {
        painfulSlam(v, hx, hy, n, false); v.damage -= BROLY.slamHit.dmg - G.slamDmg; sfx.whoosh(true);
        // EVERY ONE HURTS MORE: harder freeze, bigger shake, the floor caving in - and their bones on the X-RAY
        hitstop = Math.max(hitstop, 0.08 + 0.012 * n); shake = Math.max(shake, 20 + 2.5 * n); camPunch = 1;
        cracks.push({ x: hx, y: hy, life: 4, max: 4, seed: (hx * 3.3 + n) % 1000, size: 1.1 + 0.12 * n });
        burst(hx, hy - 30, gore ? BLOOD : SWEAT, 10 + 2 * n, -Math.PI / 2, 1.4, 520, { stain: gore });
        ring(hx, hy - 10); if (n >= 4) auraWaves.push({ x: hx, y: hy - 20, t: 0, dur: 0.3, max: 90 + 12 * n, color: '#ffffff' });
        v.squash = -0.5;
        if (n === 3) startXray(v, 'RIBS', hx, hy - 30, true);
        if (n === 6) startXray(v, 'SPINE', hx, hy - 30, true);
      }
      else {                                                     // the last one: LAUNCHED
        hunterLetGo(a); v.action = null; v.x = hx; v.y = hy; v.drawZ = 0;
        painfulSlam(v, hx, hy, 3, true);
        knock(v, G.final, D, f.ultPower || 1, hx, hy - 20);
        f.y = a.floorY; f.ground = true;
        f.action = { type: 'land', t: 0, dur: 0.35 };
        return true;
      }
    }
  }
  f.y = a.floorY - hop; f.ground = hop <= 0.5;
  const L = LEG_UP + LEG_LOW - 1;
  if (swingX !== null) {                                         // overhead: whirled round in a flat circle above him
    const gx = swingX * 22, gy = -96;
    v.vx = v.vy = 0; v.x = f.x + D * gx * S + D * swingX * L; v.y = f.y + gy * S - L * 0.35 + L; v.action.spin = D * swingX * Math.PI / 2; v.face = -D;
    v.drawZ = z;
    a.poseOverride = pose({ lean: -0.1, bob: -8, legA: [0.9, 1.2], legB: [-0.4, 0.8], grip: [gx, gy] });
    return true;
  }
  const gx = Math.cos(th) * 30, gy = -62 + Math.sin(th) * 30, ux = D * Math.cos(th), uy = Math.sin(th);
  v.vx = v.vy = 0; v.x = f.x + D * gx * S + L * ux; v.y = f.y + gy * S + L * uy + L; v.action.spin = Math.atan2(ux, -uy); v.face = -D;
  v.drawZ = z;
  a.poseOverride = pose({ lean: 0, bob: -6, legA: [0.7, 0.6], legB: [-0.6, 0.4], grip: [gx, gy] });
  return true;
}
// ---- the GLACIER GRIND's ICE WALL: rises behind the stage along his path; their face plows through it and it crumbles ----
// (looks only - kept outside the fight's saved state; keyed so a rollback replay doesn't make a second one)
const iceWalls = [];
function spawnIceWall(f, a, v) {
  const G = H_GRIND, F = a.dir, key = a.started + ':' + f.char;
  if (iceWalls.some(w => w.key === key)) { a.iceKey = key; return; }
  const edge = F > 0 ? stageR() - 12 : stageL() + 12;
  const x0 = v.x + F * 70, x1 = F > 0 ? Math.min(edge, f.x + F * G.speed * G.drag) : Math.max(edge, f.x + F * G.speed * G.drag);
  const n = Math.max(1, Math.floor(Math.abs(x1 - x0) / G.iceW));
  const blocks = [];
  for (let i = 0; i < n; i++) {
    const bx = x0 + F * (i + 0.5) * G.iceW, sd = hash(i * 7.7 + a.started * 3.1);
    blocks.push({ x: bx, w: G.iceW + 4, h: G.iceH * (0.75 + 0.45 * sd), top: [hash(i + 1.3), hash(i + 2.9), hash(i + 4.1)], delay: i * 0.018, broken: false });
  }
  iceWalls.push({ key, dir: F, y: STAGE.y, blocks, pieces: [], t: 0, last: performance.now(), done: false, fade: 1 });
  a.iceKey = key;
  sfx.clash(true); shake = Math.max(shake, 10);
  burst(x0, STAGE.y - 30, ['#cfefff', '#ffffff', '#8fd8ff'], 20, -Math.PI / 2, 1.0, 600, { grav: 400 });
}
const iceWallOf = a => a.iceKey && iceWalls.find(w => w.key === a.iceKey);
function iceShatter(W, b, push, hard) {                          // one block breaks into falling chunks
  if (b.broken) return;
  b.broken = true;
  for (let k = 0; k < 4; k++) {
    const ph = b.h * (0.25 + 0.25 * k), pw = b.w * (0.55 + 0.3 * hash(k + b.x));
    W.pieces.push({ x: b.x + (hash(k * 3 + b.x) - 0.5) * b.w * 0.5, y: W.y - ph, w: pw * 0.6, h: b.h * 0.26, rot: 0,
                    vr: (hash(k * 5 + b.x) - 0.5) * 9, vx: push * (hard ? 260 + 260 * hash(k + b.x * 2) : 60 * (hash(k + b.x) - 0.5)),
                    vy: hard ? -220 - 260 * hash(k * 2 + b.x) : -60, life: 1.6 });
  }
  burst(b.x, W.y - b.h * 0.5, ['#cfefff', '#ffffff', '#8fd8ff'], hard ? 10 : 5, push > 0 ? 0 : Math.PI, 1.0, 420, { grav: 900 });
}
function iceWallSmash(a, x, F) {
  const W = iceWallOf(a); if (!W) return;
  for (const b of W.blocks) if (!b.broken && (x - b.x) * F > -b.w * 0.5) { iceShatter(W, b, F, true); sfx.hit(0.25); }
}
function iceWallCollapse(a) {                                   // whatever's still standing crumbles and falls away
  const W = iceWallOf(a); if (!W || W.done) return;
  W.done = true;
  W.blocks.forEach(b => iceShatter(W, b, W.dir, false));
}
function drawIceWalls() {
  const now = performance.now();
  for (let i = iceWalls.length - 1; i >= 0; i--) {
    const W = iceWalls[i], dt = Math.min(0.05, (now - W.last) / 1000); W.last = now; W.t += dt;
    if (!W.done && !fighters.some(f => f.action && f.action.iceKey === W.key)) {   // (the grind got cut short: the wall crumbles anyway)
      W.done = true; W.blocks.forEach(b => iceShatter(W, b, W.dir, false));
    }
    for (const p of W.pieces) { p.vy += 1800 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.life -= dt; }
    W.pieces = W.pieces.filter(p => p.life > 0);
    if (W.blocks.every(b => b.broken) && !W.pieces.length) { iceWalls.splice(i, 1); continue; }
    if (W.t > 6) { iceWalls.splice(i, 1); continue; }           // (never left standing for long)
    ctx.save();
    const fill = sketch ? PAPER : 'rgba(186,232,255,0.82)', edge = sketch ? '#2a2a2a' : '#6fbbe8', lite = 'rgba(255,255,255,0.75)';
    for (const b of W.blocks) {
      if (b.broken) continue;
      const rise = clamp((W.t - b.delay) / 0.14, 0, 1); if (rise <= 0) continue;
      const h = b.h * easeOut(rise), x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, y = W.y;
      ctx.beginPath(); ctx.moveTo(x0, y);
      ctx.lineTo(x0, y - h * (0.8 + 0.2 * b.top[0])); ctx.lineTo(b.x - b.w * 0.15, y - h * (0.9 + 0.1 * b.top[1]));
      ctx.lineTo(b.x + b.w * 0.1, y - h); ctx.lineTo(x1, y - h * (0.78 + 0.2 * b.top[2])); ctx.lineTo(x1, y); ctx.closePath();
      ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = edge; ctx.lineWidth = 2; ctx.stroke();
      if (!sketch) {                                             // a shine and a couple of cracks
        ctx.strokeStyle = lite; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x0 + 6, y - h * 0.7); ctx.lineTo(x0 + 10, y - h * 0.25); ctx.stroke();
        ctx.strokeStyle = 'rgba(111,187,232,0.8)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(b.x, y - h * 0.6); ctx.lineTo(b.x + 6, y - h * 0.45); ctx.lineTo(b.x - 3, y - h * 0.3); ctx.stroke();
      }
    }
    for (const p of W.pieces) {                                  // the chunks tumbling away
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.globalAlpha = clamp(p.life / 0.4, 0, 1);
      ctx.beginPath(); ctx.moveTo(-p.w / 2, p.h / 2); ctx.lineTo(-p.w * 0.35, -p.h / 2); ctx.lineTo(p.w * 0.4, -p.h * 0.3); ctx.lineTo(p.w / 2, p.h / 2); ctx.closePath();
      ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = edge; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
}
function startUltSequence(u, v, def) {
  if (unstoppable(v)) { knock(v, { dmg: 8, base: 0, growth: 0, angle: 45, ultHit: true }, u.face, u.ultPower || 1, v.x, v.y - 55); return; }   // (it can't carry them off - just the hit)
  // Another ultimate is already running (a LIVE one - the Guanyin - lets the fight go on): never take over from it - that
  // left its user stuck in his ult pose for the rest of the match. Just the hit, like above.
  if (ult && ult.user !== u) { if (u.action && u.action.type === 'ultStart') u.action = null; knock(v, { dmg: 8, base: 0, growth: 0, angle: 45, ultHit: true }, u.face, u.ultPower || 1, v.x, v.y - 55); return; }
  const U = def || CHARACTERS[u.char].ult;
  ult = { def: U, user: u, target: v, phase: 'flurry', t: 0, strikeT: 0, n: 0, dir: u.face, power: u.ultPower || 1,
          baseX: v.x, baseY: v.y, userPose: U.finalWind, jolt: 0, slashed: false, events: new Set() };
  u.action = { type: 'ultSeq' };
  v.action = { type: 'ultVictim' };
  v.shielding = false; v.vx = v.vy = 0; u.vx = u.vy = 0;
  // LIVE ULTIMATES (multiplayer feels better): the 100-Type Guanyin and It's My Turn DON'T stop the match - everyone else
  // keeps fighting. The Guanyin's targets can even move while its palms hit them (they still have to PERFECT BLOCK the
  // beam); It's My Turn still has hold of the one it's beating on (locked = the ones the match leaves to the ultimate).
  if (U.statue || U.rush) { ult.live = true; ult.locked = new Set(U.statue ? [u] : [u, v]); if (U.statue) v.action = null; }
  // COLBALIAS - THE RAID BOSS: the 100-Type Guanyin and the Shadow Clone Rush take EVERY opponent in the match at once (8 players,
  // free-for-all: all 7 of them - wherever they are; the camera pulls back to fit them all). Teammates never.
  ult.extras = [];
  if (U.statue || U.legion) {
    for (const o of fighters) {
      if (o === u || o === v || o.minion || allies(u, o) || o.respawnTimer > 0 || o.dead || o.out || o.halo > 0 || isIntangible(o)) continue;
      const pl = o.onPlatform || ((o.x > STAGE.x && o.x < STAGE.x + STAGE.w && o.y <= STAGE.y + 1) ? STAGE : null);
      ult.extras.push({ t: o, baseX: o.x, baseY: pl ? pl.y : o.y, dir: Math.sign(o.x - u.x) || u.face, jolt: 0 });
      if (ult.live) continue;                                    // (the Guanyin: they stay free to move)
      o.action = { type: 'ultVictim', t: 0, pose: LV.guard }; o.shielding = false; o.vx = o.vy = 0;
    }
  }
  hitstop = Math.max(hitstop, 0.12);
  sfx.hit(0.9);
}

// One lightning-fast strike in the flurry: teleport to a new angle, hit, leave an after-image behind
function ultStrike(U) {
  const u = U.user, v = U.target, n = U.n++;
  const spots = [[-75, 0], [75, 0], [-65, -55], [70, -45], [-15, -125], [85, -10], [-85, -25], [55, -85], [0, -120], [-70, -60]];
  const [dx, dy] = spots[n % spots.length];
  ghosts.push({ fig: figureOf(u), life: 0.28, max: 0.28, color: '#ffffff' });       // after-image where he was
  u.x = v.x + dx; u.y = v.y + dy;
  u.face = Math.sign(v.x - u.x) || -U.dir;
  const kick = n % 3 === 1 || n % 7 === 5;                                           // mix scythe slashes with high kicks
  const set = kick ? U.def.kicks : U.def.slashes;
  U.userPose = set[n % set.length];
  // The hit
  const hx = v.x + (Math.random() - 0.5) * 16, hy = v.y - 40 - Math.random() * 40;
  if (kick) {
    particles.push({ x: hx, y: hy, vx: 0, vy: 0, life: 0.1, max: 0.1, r: 18, type: 'impact' });
    burst(hx, hy, SWEAT, 6, Math.atan2(-(hy - u.y + 50), hx - u.x), 0.6, 450);
  } else {
    slashLine(hx, hy, Math.random() * Math.PI, 150 + Math.random() * 80, 0.16);
    if (gore) burst(hx, hy, BLOOD, 10, realRandom() * Math.PI * 2, 1.2, 420, { stain: true });
  }
  burst(hx, hy, ['#ffffff', '#ffd23f'], 6, 0, Math.PI, 600, { grav: 0 });
  // LEGION OF HELL (Colbalias): two of his shadow clones strike from other angles at the same moment
  if (U.def.clones) {
    for (let c = 1; c <= 2; c++) {
      const [cx, cy] = spots[(n + c * 3) % spots.length];
      const g = figureOf(u);
      g.x = v.x + cx; g.y = v.y + cy; g.face = Math.sign(v.x - g.x) || 1;
      const cs = (c + n) % 2 ? U.def.kicks : U.def.slashes;
      g.pose = { ...cs[(n + c) % cs.length] };
      ghosts.push({ fig: g, life: 0.3, max: 0.3, color: '#160404' });
    }
    burst(hx, hy, HELLFIRE, 8, 0, Math.PI, 500, { grav: -200 });
  }
  v.damage += U.def.perHit * U.power;
  if (!v.transformed) v.ult = Math.min(ULT_MAX, (v.ult || 0) + U.def.perHit);
  v.hitFlash = 0.06; U.jolt = 0.08;
  shake = Math.max(shake, 7);
  hitstop = Math.max(hitstop, 0.025);
  sfx.hit(kick ? 0.4 : 0.6);
}

// A long glowing slash streak (particle)
function slashLine(x, y, ang, len, life) {
  particles.push({ x, y, vx: 0, vy: 0, ang, len, life, max: life, type: 'slash' });
}

// the RAID's other victims: held where they stand (and dropped if they're KO'd some other way)
function holdUltExtras(U, dt) {
  if (!U.extras || !U.extras.length) return;
  U.extras = U.extras.filter(e => fighters.includes(e.t) && e.t.respawnTimer <= 0 && !e.t.dead);
  for (const e of U.extras) {
    const t = e.t; e.jolt = Math.max(0, e.jolt - dt);
    t.x = e.baseX + (e.jolt > 0 ? (Math.random() - 0.5) * 8 : 0); t.y = e.baseY; t.vx = t.vy = 0; t.ground = true;
    if (!t.action || t.action.type !== 'ultVictim') t.action = { type: 'ultVictim', t: 0, pose: LV.guard };
    t.anim += dt; t.hitFlash = Math.max(0, t.hitFlash - dt);
  }
}
// PERFECT BLOCKING an ultimate's FINAL hit (Colbalias's Zero Hand beam / the clone rush's punch): players press block just
// as it comes (we watch their presses all through the ult - they're otherwise frozen); CPUs land it by their level
function watchUltBlocks(U) {
  for (const T of [U.target, ...(U.extras || []).map(e => e.t)]) {
    if (!T || T.controller === 'dummy') continue;
    const inp = inputFor(T);
    if (inp && inp.blockTap) { T.ultBlockPrev = T.ultBlockAt; T.ultBlockAt = U.t; }   // (the press before it too: see ultFinalParried)
  }
}
function ultFinalParried(U, T, x, y, win = 0.25) {   // (win: how long before the hit a block press still counts)
  const mashed = win < 0.25 && T.ultBlockPrev !== undefined && T.ultBlockAt - T.ultBlockPrev < 0.5;   // (the frame-perfect ones: mashing block doesn't count)
  const ok = T.controller === 'dummy' ? parryRoll(T) : (T.ultBlockAt !== undefined && U.t - T.ultBlockAt >= 0 && U.t - T.ultBlockAt <= win && !mashed);
  if (!ok) return false;
  T.parryFlash = 0.6; if (!playPerfectShield()) sfx.parry(); if (soundOn && actx) smashClip('parry', 0.75);
  burst(x, y, ['#ffd23f', '#fff3a8', '#ffffff'], 34, 0, Math.PI, 700, { grav: 200 }); ring(T.x, T.y - 40);
  for (let i = 0; i < 6; i++) bolt(x, y, i / 6 * Math.PI * 2, 60 + Math.random() * 50, 0.18, '#ffd23f');
  painTexts.push({ x: T.x, y: T.y - 150, t: 0.9, max: 0.9, text: 'REPELLED!', big: true });
  hitstop = Math.max(hitstop, 0.15);
  return true;
}
// the end of the raid: let the others go (launched like the main one - unless they perfect-blocked the last hit)
function releaseUltExtras(U, final, dirOf, parried) {
  for (const e of U.extras || []) {
    const t = e.t; t.action = null; t.x = e.baseX; t.y = e.baseY;
    if (parried && parried.has(t)) continue;
    knock(t, { ...final, ultFinal: true }, dirOf(e), U.power, t.x, t.y - 60);
  }
  U.extras = [];
}
function updateUlt(dt) {
  const U = ult, u = U.user, v = U.target;
  U.t += dt;
  if (!U.live) holdUltExtras(U, dt);                          // (a LIVE ultimate: the others aren't held)
  if (U.def.statue || U.def.legion) watchUltBlocks(U);
  if (U.def.wrestle) return updateWrestleUlt(U, dt);         // Aiden: Max Malicious Moonsault
  if (U.def.deck) return updateDeckUlt(U, dt);               // Aiden (from a grab): Dead Man's Deck Match
  if (U.def.statue) return updateStatueUlt(U, dt);           // Colbalias: 100-Type Guanyin Bodhisattva
  if (U.def.legion) return updateLegionUlt(U, dt);
  if (U.def.ecw) return updateEcwUlt(U, dt);                  // Old Man (DOWN + ult): Evil Containment Wave
  if (U.def.raijin) return updateRaijinUlt(U, dt);            // Hailie: Flying Raijin           // Colbalias (DOWN + ult): Hundred Clone Rush
  if (U.def.godChidori) return updateGodChidoriUlt(U, dt);    // Colby (DOWN + ult): God Speed: Lightning Blade
  if (U.def.greatsword || U.def.tripleThreat) return updateSwordUlt(U, dt);   // Colten: Warlord's Judgment / Hunter: Triple Threat
  if (U.def.rush) return updateRushUlt(U, dt);               // Lance: It's My Turn
  U.jolt = Math.max(0, U.jolt - dt);
  v.vx = v.vy = 0; v.x = U.baseX; v.y = U.baseY;
  u.vx = u.vy = 0;
  u.anim += dt; v.anim += dt;
  u.hitFlash = Math.max(0, u.hitFlash - dt); v.hitFlash = Math.max(0, v.hitFlash - dt);
  const once = k => !U.events.has(k) && U.events.add(k);
  syncKame(u); syncKame(v);
  const windTime = U.def.windTime || 0.3;                     // how long the final wind-up / charge lasts

  if (U.phase === 'flurry') {
    U.strikeT -= dt;
    if (U.strikeT <= 0 && U.t < FLURRY_TIME) {
      U.strikeT = lerp(0.16, 0.065, U.t / FLURRY_TIME);       // speeds up as it goes
      ultStrike(U);
    }
    if (U.t >= FLURRY_TIME) {                                 // set up the final slash
      U.phase = 'final'; U.t = 0;
      ghosts.push({ fig: figureOf(u), life: 0.3, max: 0.3, color: '#ffffff' });
      u.x = v.x - U.dir * (U.def.finalBeam ? 150 : 100); u.y = v.y; u.face = U.dir;   // beam: charge up from range
      U.userPose = U.def.finalWind;
    }
  } else if (U.phase === 'final') {
    if (!U.slashed && Math.random() < dt * 40) {              // energy gathering before the last cut
      const ang = Math.random() * Math.PI * 2;
      particles.push({ x: u.x + Math.cos(ang) * 70, y: u.y - 50 + Math.sin(ang) * 70, vx: -Math.cos(ang) * 350, vy: -Math.sin(ang) * 350,
                       life: 0.2, max: 0.2, size: 1, color: kiColor(u), type: 'bit', grav: 0 });
      if (Math.random() < 0.3) bolt(u.x, u.y - 50, Math.random() * Math.PI * 2, 50, 0.08, kiColor(u));
      if (U.def.windTime) shake = Math.max(shake, 2 + 4 * (U.t / windTime));   // long charge: the screen trembles more and more
    }
    if (!U.slashed && U.t >= windTime) {
      U.slashed = true;
      const x0 = u.x;
      u.x = U.def.finalBeam ? v.x - U.dir * 150               // beam finisher: fire from range
          : v.x + U.dir * (U.def.cutscene ? 115 : 30);         // flash THROUGH them (Colby) / pop up into them (others)
      for (let k = 0; k < 8; k++) {                            // after-images along the dash
        const g = figureOf(u); g.x = lerp(x0, u.x, k / 8);
        ghosts.push({ fig: g, life: 0.35, max: 0.35, color: '#ffffff' });
      }
      U.userPose = U.def.finalStrike;
      U.reap = !!U.def.cutscene && v.damage >= (U.def.reapAt || 0);   // Colby: high enough to be cut in half?
      if (U.reap) slashLine(v.x, v.y - 58, -0.06, 520, 0.5);   // the big cut, right through the waist
      else if (U.def.finalBeam) {                                        // point-blank full-power Kamehameha
        particles.push({ type: 'beamfx', x: u.x + U.dir * 30, y: u.y - 62, dir: U.dir, len: 900, w: 70,
                         life: 0.7, max: 0.7, vx: 0, vy: 0, color: kiColor(u) });
        sfx.beam(1);
      }
      else if (U.def.hellPillar) {                                      // a PILLAR OF HELLFIRE erupts through them
        for (let k = 0; k < 8; k++) hellBurst(v.x + (Math.random() - 0.5) * 30, v.y - k * 40, 18, 500 + k * 60);
        for (let k = 0; k < 6; k++) bolt(v.x, v.y - 40 - k * 50, Math.PI / 2 + (Math.random() - 0.5), 70, 0.2, k % 2 ? '#ff1a1a' : '#ffffff');
        slashLine(v.x, v.y - 60, Math.PI / 2, 420, 0.45);
        ring(v.x, v.y); ring(v.x, v.y - 60);
        painTexts.push({ x: v.x, y: v.y - 170, t: 0.9, max: 0.9, text: 'LEGION OF HELL!', big: true });
      }
      else if (U.def.flameFinal) {                                       // Sevon: a TIGER OF FIRE tears straight through them
        const x0 = v.x - U.dir * 260, x1 = v.x + U.dir * 260;
        for (let k = 0; k <= 12; k++) {
          const x = lerp(x0, x1, k / 12), h = Math.sin(Math.PI * k / 12);
          burst(x, v.y - 50 - h * 40, SEVON_FIRE, 14, Math.PI / 2, 1.6, 520 + h * 400, { grav: -320 });
        }
        for (let k = 0; k < 6; k++) burst(v.x, v.y - 50, SEVON_FIRE, 16, Math.random() * Math.PI * 2, 0.6, 900, { grav: -200 });
        slashLine(v.x, v.y - 58, 0, 560, 0.45); slashLine(v.x, v.y - 58, -0.25, 420, 0.35);
        ring(v.x, v.y - 50); ring(v.x, v.y - 80);
        painTexts.push({ x: v.x, y: v.y - 170, t: 0.9, max: 0.9, text: 'RENGOKU!', big: true });
      }
      else slashLine(v.x, v.y - 60, Math.PI / 2, 260, 0.35);
      impactFrame = 0.2; impactAt = { x: v.x, y: v.y - 58, ang: 0, all: true, focus: true, invert: true };
      hitstop = Math.max(hitstop, 0.3);
      shake = 20;
      if (gore) burst(v.x, v.y - 58, BLOOD, 40, 0, Math.PI, 700, { stain: true });
      sfx.clash(true); sfx.hit(1);
    }
    if (U.t >= windTime + 0.5) {
      if (U.reap) {                                           // into the cutscene
        U.phase = 'cutscene'; U.t = 0;
        U.walkX0 = u.x; u.face = U.dir;
        particles.length = 0; ghosts.length = 0;
      } else endUlt(U);
    }
  } else if (U.phase === 'cutscene') {
    // Colby walks away slowly
    u.x = U.walkX0 + U.dir * 34 * Math.min(U.t, 2.6);
    if (U.t < 2.6 && Math.floor(U.t * 3.5) !== Math.floor((U.t - dt) * 3.5)) sfx.step();
    const cutY = v.y - 58;
    if (U.t >= 0.5 && once('shing')) sfx.shing();
    if (U.t >= 0.9 && once('split')) { sfx.slam(); sfx.hit(0.7); }
    // Blood pouring from the cut while the halves come apart
    if (U.t > 0.9 && U.t < 2.4 && realRandom() < dt * 60 && gore) {
      burst(v.x + (realRandom() - 0.5) * 16, cutY + 6, BLOOD, 2, Math.PI / 2 + (realRandom() - 0.5) * 0.8, 0.3, 380, { stain: true });
    }
    if (U.t >= CUT_TIME) endUlt(U);
  }
}

// COLTEN'S ULTIMATE: WARLORD'S JUDGMENT - he plants himself in front of them and brings the greatsword down
// THREE times, each one a CRITICAL hit (huge freeze, impact frame, "CRITICAL!"), then they're launched.
const SWORD_ULT_TIMES = [0.34, 0.95, 1.6], SWORD_ULT_END = 2.05;
function updateSwordUlt(U, dt) {
  const u = U.user, v = U.target;
  v.vx = v.vy = 0; v.x = U.baseX + (U.jolt > 0 ? (Math.random() - 0.5) * 8 : 0); v.y = U.baseY;
  u.vx = u.vy = 0; u.x = U.baseX - U.dir * 100; u.y = U.baseY; u.face = U.dir;
  u.anim += dt; v.anim += dt; U.jolt = Math.max(0, U.jolt - dt);
  u.hitFlash = Math.max(0, u.hitFlash - dt); v.hitFlash = Math.max(0, v.hitFlash - dt);
  let done = 0;
  SWORD_ULT_TIMES.forEach((t, k) => {
    if (U.t >= t) { done = k + 1; if (!U.events.has('s' + k)) { U.events.add('s' + k); swordUltSwing(U, k); } }
  });
  const last = SWORD_ULT_TIMES[done - 1] ?? -9;
  const SWS = U.def.swings || COLTEN_ULT_SWINGS, COL = U.def.color || AURA_ARMOR.color;
  U.userPose = done > 0 && U.t - last < 0.28 ? SWS[done - 1].strike          // just swung
             : SWS[Math.min(done, 2)].wind;                                  // winding up the next one
  if (Math.random() < dt * 30) bolt(u.x, u.y - 60, Math.random() * Math.PI * 2, 50, 0.08, COL);
  if (U.t >= SWORD_ULT_END) endUlt(U);
}
function swordUltSwing(U, k) {
  const u = U.user, v = U.target, hx = v.x, hy = v.y - 55;
  v.damage += U.def.perSwing * U.power;
  if (!v.transformed) v.ult = Math.min(ULT_MAX, (v.ult || 0) + U.def.perSwing);
  v.hitFlash = 0.1; U.jolt = 0.16;
  slashLine(hx, hy, k === 1 ? -0.5 : k === 2 ? 0.3 : -1.0, 420, 0.4);
  slashLine(hx, hy, k === 1 ? -0.45 : k === 2 ? 0.35 : -0.95, 320, 0.3);
  burst(hx, hy, ['#ffffff', U.def.color || AURA_ARMOR.color, '#ffd23f'], 30, 0, Math.PI, 800, { grav: 0 });
  if (U.def.tripleThreat && k === 2) { dust(v.x, U.baseY, 30, 3.4); ring(v.x, U.baseY - 10); cracks.push({ x: v.x, y: U.baseY, life: 3, max: 3, seed: v.x + 3, size: 2.4 }); sfx.huge(); }   // (the third cracks the stage)
  if (gore) burst(hx, hy, BLOOD, 18, realRandom() * Math.PI * 2, 1.2, 520, { stain: true });
  particles.push({ x: hx, y: hy, vx: 0, vy: 0, life: 0.16, max: 0.16, r: 40, type: 'impact' });
  painTexts.push({ x: v.x, y: v.y - 150 - k * 22, t: 0.8, max: 0.8, text: U.def.callout || 'CRITICAL!', big: true });
  impactFrame = Math.max(impactFrame, 0.12); impactAt = { x: hx, y: hy, ang: 0, all: true, focus: true, invert: k % 2 === 1 };
  hitstop = Math.max(hitstop, 0.2); shake = Math.max(shake, 24); camPunch = 1;
  dust(v.x, v.y, 10, 2);
  sfx.slash(1.4); sfx.clash(true); sfx.hit(1);
}
function endUlt(U) {
  const u = U.user, v = U.target;
  if (u.char === 'COLTEN' && u.transformed) { endTransform(u); u.ult = 0; }   // (Colten: the ultimate spends the transformation - he's back to normal)
  v.action = null;
  v.x = U.baseX; v.y = U.baseY;
  u.action = { type: 'land', t: 0, dur: 0.3 };
  if (U.reap) {                                      // Colby cut them in half: that's an automatic KO
    ult = null;
    v.vx = v.vy = 0; v.y = BLAST.bottom + 60;       // (gone - the KO and the lost stock happen right away)
    return;
  }
  ult = null;
  const fin = { ...U.def.final, ultFinal: true };
  knock(v, u.char === 'AIDEN' && U.def.deck ? aidenUltKO(fin, v.damage) : fin, U.dir, U.power, v.x, v.y - 55);  // (Aiden's Deck Match: a sure KO at 150%+)   ~30% total with decent knockback - not an instant KO
}

const KI_YELLOW_HEX = '#ffd23f';
// ---------------- LANCE'S SECOND ULTIMATE: IT'S MY TURN (hold DOWN + ULT) ----------------
// 1. a MACH-SPEED dash punch. If it connects:
// 2. CUTSCENE - he's suddenly standing on the far side of them, back turned: "OK then... guess it's my turn."
// 3. then it's FAST: a flurry of blows - he vanishes - a flying kick from the LEFT - another from the RIGHT, which
//    pops them up into the air - he teleports onto them, grabs a leg, swings them round 360 and hurls them into the
//    ground -
// 4. (the fight starts again here) - hanging in the air, he rains a BARRAGE of small yellow ki blasts straight down
//    ONTO the one he grounded (a tight cone at them), then fires one GIANT yellow ki ball straight at the one he
//    grounded (it can catch anyone it passes, too).
// (the times: long enough to SEE each beat through its own camera - 84-my-turn-3d.js. The damage adds up to what it always did)
const RUSH = { dash: 2600, dashTime: 0.24, talk: 5.67 * 1.1, voiceVol: 2.4,   // (x 1.1 = GAME_SPEED: he finishes his line before the first blow)
               flurry: 1.08, flurryEvery: 0.0675, vanish: 0.08, kick: 0.34, kickFrom: 420, pop: 0.3, popH: 210, grab: 0.16,
               swing: 0.62, swingR: 72, throwT: 0.16, settle: 0.42,
               perHit: 0.5, kickDmg: 4, slamDmg: 5,
               barrage: 0.95, blastEvery: 0.0203, blastSpeed: 1450, ballCharge: 0.6, ballSpeed: 1050, ballR: 48, endlag: 0.35,
               riseT: 0.3, barrageH: 430, spread: 0.09,     // he shoots up to barrageH above the stage first; spread = the cone (+- radians either side of the target)
               blast: { r: 11, dmg: 0.3, base: 110, growth: 0, angle: 75, noStop: true, ultHit: true, stun: 0.45, stunColor: KI_YELLOW_HEX } };   // (stun: anyone else a blast hits is stunned for a moment) (dmg 0.3: they almost all land now, ~12% in all)
const KI_YELLOW = '#ffd23f';
let myTurnBuf = null;
function loadMyTurnSfx() {
  if (!window.LANCE_MY_TURN_B64 || myTurnBuf || !actx) return;
  const bin = atob(window.LANCE_MY_TURN_B64), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  actx.decodeAudioData(bytes.buffer).then(b => { myTurnBuf = b; }).catch(() => {});
}
const victimLimp = (spin, w = 0) => ({ ...pose({ lean: -0.3, legA: [0.5 + w, 0.4], legB: [-0.4, 0.5], armA: [-2.3 + w, 0.3], armB: [2.2, -0.3], spin }), raw: true });
function rushHit(U, dmg, hx, hy, power = 0.6) {
  const v = U.target;
  v.damage += dmg * U.power; if (!v.transformed) v.ult = Math.min(ULT_MAX, (v.ult || 0) + dmg);
  v.hitFlash = 0.07; U.jolt = 0.08;
  particles.push({ x: hx, y: hy, vx: 0, vy: 0, life: 0.1, max: 0.1, r: 16 + dmg * 3, type: 'impact' });
  burst(hx, hy, [KI_YELLOW, '#ffffff'], 6 + dmg * 2, 0, Math.PI, 520, { grav: 0 });
  shake = Math.max(shake, 5 + dmg * 2); hitstop = Math.max(hitstop, 0.02 + dmg * 0.008);
  sfx.hit(power);
}
function updateRushUlt(U, dt) {
  const u = U.user, v = U.target, D = U.dir, gy = U.baseY;
  const once = k => !U.events.has(k) && U.events.add(k);
  U.jolt = Math.max(0, U.jolt - dt);
  u.vx = u.vy = 0; v.vx = v.vy = 0;
  u.anim += dt; v.anim += dt;
  u.hitFlash = Math.max(0, u.hitFlash - dt); v.hitFlash = Math.max(0, v.hitFlash - dt);
  const flash = (x0, x1, y = u.y) => { for (let k = 0; k < 6; k++) { const g = figureOf(u); g.x = lerp(x0, x1, k / 6); g.y = y; ghosts.push({ fig: g, life: 0.25, max: 0.25, color: KI_YELLOW }); } };
  const next = p => { U.phase = p; U.t = 0; };
  if (U.phase === 'flurry' && !U.talked) { U.talked = true; next('talk'); }   // (the dash punch landed: straight into the cutscene)
  if (U.phase === 'talk') {                                   // 2. "OK then... guess it's my turn."
    if (once('appear')) {
      // (caught in the air? the rest happens over the ground below them)
      const s = v.onPlatform || ((v.x > STAGE.x && v.x < STAGE.x + STAGE.w) ? STAGE : null);
      if (s) { U.baseY = s.y; v.y = s.y; }
      flash(u.x, v.x + D * 110); u.x = v.x + D * 110; u.y = U.baseY; u.face = D;   // on the far side of them, back turned
      U.voice = ultTrack(playBuffer(myTurnBuf, RUSH.voiceVol));
      painTexts.push({ x: v.x, y: v.y - 150, t: 0.6, max: 0.6, text: '!?', big: true, ult: true });
    }
    v.x = U.baseX; v.y = U.baseY; U.victimPose = null;
    U.userPose = CHARACTERS.LANCE.look.idle;
    if (Math.random() < dt * 8) burst(u.x + (Math.random() - 0.5) * 40, u.y - Math.random() * 90, [KI_YELLOW, '#ffffff'], 1, Math.PI / 2, 0.4, 120, { grav: -200 });   // aura flickering
    if (U.t >= RUSH.talk) { next('flurry2'); u.face = -D; }
    return;
  }
  if (U.phase === 'flurry2') {                                 // 3a. a flurry of blows from every angle
    v.x = U.baseX + (U.jolt > 0 ? (Math.random() - 0.5) * 6 : 0); v.y = gy;
    U.strikeT = (U.strikeT || 0) - dt;
    if (U.strikeT <= 0) {
      U.strikeT = RUSH.flurryEvery; U.n = (U.n || 0) + 1;
      const side = U.n % 2 ? 1 : -1, hy = gy - 40 - (U.n % 3) * 22;
      ghosts.push({ fig: figureOf(u), life: 0.18, max: 0.18, color: '#ffffff' });
      u.x = v.x + side * (46 + (U.n % 3) * 8); u.y = gy - (U.n % 4 === 0 ? 30 : 0); u.face = -side;
      U.userPose = U.def.flurry[U.n % U.def.flurry.length];
      rushHit(U, RUSH.perHit, v.x + side * 8, hy, 0.4);
    }
    if (U.t >= RUSH.flurry) { next('kickL'); ghosts.push({ fig: figureOf(u), life: 0.3, max: 0.3, color: KI_YELLOW }); sfx.vanish(0.7); }
    return;
  }
  const kickIn = (from, k) => {                                 // flying in at them from one side, foot first
    const sx = v.x + from * RUSH.kickFrom, ex = v.x + from * 34;
    u.x = lerp(sx, ex, easeOut(k)); u.y = v.y - 6; u.face = -from;
    U.userPose = U.def.flyKick;
    if (Math.random() < dt * 90) ghosts.push({ fig: figureOf(u), life: 0.16, max: 0.16, color: KI_YELLOW });
  };
  if (U.phase === 'kickL') {                                   // 3b. flying kick in from the LEFT
    v.x = U.baseX; v.y = gy;
    kickIn(-1, clamp(U.t / RUSH.kick, 0, 1));
    if (U.t >= RUSH.kick && once('kL')) { rushHit(U, RUSH.kickDmg, v.x - 10, v.y - 60, 0.85); next('kickR'); sfx.vanish(0.6); }
    return;
  }
  if (U.phase === 'kickR') {                                   // 3c. ...and from the RIGHT - this one pops them up
    v.x = U.baseX; v.y = gy;
    kickIn(1, clamp(U.t / RUSH.kick, 0, 1));
    if (U.t >= RUSH.kick && once('kR')) { rushHit(U, RUSH.kickDmg, v.x + 10, v.y - 60, 0.9); next('pop'); }
    return;
  }
  if (U.phase === 'pop') {                                     // they go up into the air...
    const k = easeOut(clamp(U.t / RUSH.pop, 0, 1));
    v.x = U.baseX; v.y = gy - RUSH.popH * k; U.victimPose = victimLimp(-0.6 * k, Math.sin(v.anim * 20) * 0.2);
    u.x = U.baseX + 34; u.y = gy; u.face = -1; U.userPose = U.def.flyKick;
    if (U.t >= RUSH.pop) { next('grab'); flash(u.x, v.x, gy - RUSH.popH / 2); sfx.vanish(0.8); }
    return;
  }
  const air = { x: U.baseX, y: gy - RUSH.popH };
  if (U.phase === 'grab') {                                    // 3d. ...he teleports onto them and grabs a LEG
    v.x = air.x; v.y = air.y; U.victimPose = victimLimp(Math.PI * 0.9);   // (hanging upside down by the leg)
    u.x = air.x - D * 30; u.y = air.y + 40; u.face = D;
    U.userPose = pose({ lean: -0.2, bob: -4, legA: [0.6, 1.2], legB: [0.2, 0.9], grip: [30, -96] });
    if (U.t >= RUSH.grab) { next('swing'); sfx.grab(); }
    return;
  }
  if (U.phase === 'swing') {                                   // 3e. swings them round a full 360...
    const k = clamp(U.t / RUSH.swing, 0, 1), th = Math.PI * 2 * k * k;
    u.x = air.x - D * 10; u.y = air.y + 40;
    v.x = u.x + D * Math.cos(th) * RUSH.swingR; v.y = u.y - 60 + Math.sin(th) * RUSH.swingR;
    U.victimPose = victimLimp(D * (th + Math.PI / 2));
    u.face = Math.cos(th) >= 0 ? D : -D;
    U.userPose = pose({ lean: -0.2, bob: -4, legA: [0.6, 1.2], legB: [0.2, 0.9], grip: [(v.x - u.x) * u.face, (v.y - u.y)] });
    if (Math.random() < dt * 60) ghosts.push({ fig: figureOf(v), life: 0.14, max: 0.14, color: '#ffffff' });
    if (k >= 1 && once('sw')) { next('throw'); sfx.whoosh(true); U.throwFrom = { x: v.x, y: v.y }; }
    return;
  }
  if (U.phase === 'throw') {                                   // 3f. ...and HURLS them into the ground
    const k = clamp(U.t / RUSH.throwT, 0, 1), tx = U.baseX + D * 60;
    v.x = lerp(U.throwFrom.x, tx, k); v.y = lerp(U.throwFrom.y, gy, k * k); U.victimPose = victimLimp(D * Math.PI / 2);
    U.userPose = pose({ lean: 0.5, bob: -4, legA: [0.9, 1.4], legB: [0.3, 1.0], armA: [0.4, 0] });
    if (k >= 1 && once('slam')) {
      v.y = gy + 38; v.x = tx;
      v.damage += RUSH.slamDmg * U.power;
      painfulSlam(v, tx, gy, 2, true);
      next('settle');
    }
    return;
  }
  if (U.phase === 'settle') {                                  // they're down; he's hanging in the air above
    v.x = U.baseX + D * 60; v.y = gy + 38; U.victimPose = victimLimp(D * Math.PI / 2);
    if (U.t >= RUSH.settle) {
      // 4. the fight goes on again: the KI BARRAGE + the giant ki ball (real shots - they can hit anyone)
      ult = null;
      v.x = U.baseX + D * 60; v.y = gy;
      v.action = { type: 'hitstun', t: 0, dur: RUSH.riseT + RUSH.barrage + RUSH.ballCharge + 0.9, locked: true, downed: D };
      v.vx = v.vy = 0;
      u.action = { type: 'kiBarrage', t: 0, phase: 'barrage', target: v, dir: D, power: U.power, def: U.def, sweep: 0 };
      u.vx = u.vy = 0;
    }
  }
}
// 4. hanging in the air: the barrage, then the giant ki ball
// the one he grounded STAYS DOWN, stunned, for all of it (until the giant ball hits them)
function pinRushTarget(a, extra) {
  const v = a.target;
  if (!v || v.respawnTimer > 0 || v.out) return;
  if (a.pinX === undefined) { a.pinX = v.x; a.pinY = v.y; }
  if (!v.action || v.action.type !== 'hitstun' || !v.action.downed) v.action = { type: 'hitstun', t: 0, dur: 0, locked: true, downed: a.dir };
  v.action.locked = true; v.action.dur = Math.max(v.action.dur, v.action.t + extra);
  v.x = a.pinX; v.y = a.pinY; v.vx = v.vy = 0;
}
function stepKiBarrage(f, a, dt) {
  f.vx = 0; f.vy = 0;
  const hand = { x: f.x + f.face * 26, y: f.y - 62 }, v = a.target;
  pinRushTarget(a, a.phase === 'ball' ? RUSH.ballCharge + 1.2 : 0.6);
  if (a.phase === 'barrage') {
    if (a.y0 === undefined) { a.y0 = f.y; a.top = STAGE.y - RUSH.barrageH; ghosts.push({ fig: figureOf(f), life: 0.2, max: 0.2, color: KI_YELLOW }); sfx.whoosh(true); }
    if (a.t < RUSH.riseT) {                                    // first he shoots up high above the stage...
      f.y = lerp(a.y0, Math.min(a.y0, a.top), easeOut(a.t / RUSH.riseT));
      return;
    }
    f.y = Math.min(a.y0, a.top);
    if (v && v.respawnTimer <= 0) f.face = Math.sign(v.x - f.x) || f.face;
    // ...then just UNLOADS: a storm of ki blasts out of his hand, all of them POURING DOWN ONTO the one he grounded
    // (a tight cone right at them - not sprayed over the whole stage)
    const bt = a.t - RUSH.riseT;
    a.blastT = (a.blastT || 0) - dt;
    const live = v && v.respawnTimer <= 0;
    const aim = Math.atan2((live ? v.y - 30 : STAGE.y) - hand.y, (live ? v.x : f.x + f.face * 120) - hand.x);
    while (a.blastT <= 0 && bt < RUSH.barrage) {
      a.blastT += RUSH.blastEvery;
      const ang = aim + (Math.random() * 2 - 1) * RUSH.spread;          // (spread = how far either side of them a blast can stray)
      const sp = RUSH.blastSpeed * (0.85 + Math.random() * 0.3);
      projectiles.push({ owner: f, x: hand.x, y: hand.y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, ...RUSH.blast,
                         mult: a.power * powerOf(f), life: 1.2, kind: 'orb', color: KI_YELLOW, hit: new Set(), pierce: false, trail: [], grav: 0,
                         holdTarget: v });   // (on the one he grounded: damage only - they stay pinned down)
      if (realRandom() < 0.4) sfx.blast();
    }
    if (bt >= RUSH.barrage) { a.phase = 'ball'; a.t = 0; }
    return;
  }
  if (a.y0 !== undefined) f.y = Math.min(a.y0, a.top);           // (stays up there for the giant ball)
  if (a.phase === 'ball') {                                    // the giant ki ball, gathering in his hand...
    if (v && v.respawnTimer <= 0) f.face = Math.sign(v.x - f.x) || f.face;
    if (Math.random() < dt * 60) {
      const ang = Math.random() * Math.PI * 2;
      particles.push({ x: hand.x + Math.cos(ang) * 70, y: hand.y + Math.sin(ang) * 70, vx: -Math.cos(ang) * 420, vy: -Math.sin(ang) * 420,
                       life: 0.16, max: 0.16, size: 2, color: Math.random() < 0.4 ? '#ffffff' : KI_YELLOW, type: 'bit', grav: 0 });
    }
    shake = Math.max(shake, 3 + 6 * (a.t / RUSH.ballCharge));
    if (a.t >= RUSH.ballCharge) {                              // ...FIRED straight at them
      const tx = v && v.respawnTimer <= 0 ? v.x : f.x + f.face * 200, ty = v && v.respawnTimer <= 0 ? v.y - 30 : STAGE.y;
      const dx = tx - hand.x, dy = ty - hand.y, L = Math.hypot(dx, dy) || 1;
      projectiles.push({ owner: f, x: hand.x, y: hand.y, vx: dx / L * RUSH.ballSpeed, vy: dy / L * RUSH.ballSpeed, r: RUSH.ballR,
                         ...a.def.final, mult: a.power * powerOf(f), life: 1.6, kind: 'orb', color: KI_YELLOW, hit: new Set(), pierce: true,
                         trail: [], grav: 0, bigKi: true });
      impactFrame = Math.max(impactFrame, 0.08); impactAt = { x: hand.x, y: hand.y, ang: 0, all: true, focus: true };
      shake = Math.max(shake, 16); sfx.beam(1); sfx.clash(true);
      f.action = { type: 'land', t: 0, dur: RUSH.endlag };     // (then he drops back down)
    }
  }
}

// ---------------- LANCE'S ULTIMATE: FINAL KAMEHAMEHA ----------------
// No grab, no combo: he stops wherever he is (ground or air), charges for a moment (can't be
// interrupted), then fires a giant beam straight ahead in the direction he's facing, across the whole stage.
function stepUltBeam(f, a, dt, inp) {
  const U = CHARACTERS[f.char].ult;
  f.vx *= Math.exp(-dt * 10); f.vy = 0;                      // hovers in place
  if (a.phase === 'charge') {
    // AIM: up / left / right - and down too in the air (a.aim: -1 up, 1 down, 0 straight ahead)
    if (a.aim === undefined) a.aim = 0;
    if (inp && (inp.up || inp.down || inp.dir)) {
      if (inp.up) a.aim = -1;
      else if (inp.down && !f.ground) a.aim = 1;
      else if (inp.dir) { a.aim = 0; f.face = inp.dir; }
    } else if (f.controller === 'dummy') {                   // (CPUs aim at whoever's nearest)
      const o = nearestFoe(f);
      if (o) { const dx = o.x - f.x, dy = (o.y - 50) - (f.y - 62);
        if (Math.abs(dx) < 90 && dy < -110) a.aim = -1; else if (Math.abs(dx) < 90 && dy > 110 && !f.ground) a.aim = 1; else { a.aim = 0; f.face = Math.sign(dx) || f.face; } }
    }
    if (Math.random() < dt * 45) {                           // ki rushing into his hand
      const ang = Math.random() * Math.PI * 2, d = 80;
      particles.push({ x: f.x + f.face * 30 + Math.cos(ang) * d, y: f.y - 62 + Math.sin(ang) * d,
                       vx: -Math.cos(ang) * d * 5, vy: -Math.sin(ang) * d * 5, life: 0.2, max: 0.2, size: 1,
                       color: Math.random() < 0.4 ? '#ffffff' : kiColor(f), type: 'bit', grav: 0 });
    }
    if (Math.random() < dt * 12 && !U.fkBeam) bolt(f.x, f.y - 50, Math.random() * Math.PI * 2, 60, 0.08, kiColor(f));
    if (U.fkBeam) {                                          // FLAME KING: the fire gathering round him, hotter and hotter
      const c = Math.min(1, a.t / U.windTime);
      for (let n = fkRate(120 + 300 * c, dt); n--;) { const an = Math.random() * Math.PI * 2, d = 50 + Math.random() * 60;
        fkEmit(f.x + Math.cos(an) * d, f.y - 50 + Math.sin(an) * d, -Math.cos(an) * d * 3, -Math.sin(an) * d * 3 - 60, 5 + 6 * c, 0.2); }
    }
    const wind = U.windTime * (ultBallMode() && !U.fkBeam ? UB_ULT.kameWind : 1);   // (Flame King's is timed to his voice: never cut short)   // (ULT BALL mode: it comes out much faster)
    shake = Math.max(shake, 2 + 5 * (a.t / wind));    // the screen trembles more and more
    if (a.t >= wind) { a.phase = 'fire'; a.t = 0; spawnUltBeam(f, a.aim || 0); kameRelease(f); }
  } else if (a.phase === 'fire' && a.t >= U.beamTime) {
    f.action = { type: 'land', t: 0, dur: 0.3 };
  }
}
function spawnUltBeam(f, aim = 0) {
  const U = CHARACTERS[f.char].ult;
  const b = { vdir: aim };
  const org = aim ? beamOrigin(f, b) : { x: f.x + f.face * 30, y: f.y - 62 };
  if (U.fkBeam) {                                                  // FLAME KING: PROMINENCE BURN - a beam of FIRE, burning for 2 seconds
    projectiles.push({ owner: f, kind: 'beam', ult: true, fkBeam: true, x: org.x, y: org.y, dir: f.face, vdir: aim, len: 0, grow: ultBallMode() ? UB_ULT.kameGrow : 6000, ubKill: ultBallMode(),
      maxLen: 2730, w: 104, life: U.beamTime, max: U.beamTime, tickT: 0, mult: f.ultPower || 1, color: '#ff6a1a', hit: new Set(), trail: [],
      tick: { ...FK_PB.tick, angle: aim < 0 ? 88 : aim > 0 ? -86 : 15 }, final: { ...FK_PB.final, angle: aim < 0 ? 86 : aim > 0 ? -80 : 35 } });
    fkFlames(org.x, org.y, 40, Math.PI, 700);
    impactFrame = 0.15; impactAt = { x: f.x + f.face * 40, y: f.y - 62, ang: 0, all: true, focus: true, invert: true };
    hitstop = Math.max(hitstop, 0.15); shake = 22; sfx.clash(true);
    return;
  }
  projectiles.push({
    owner: f, kind: 'beam', ult: true, x: org.x, y: org.y, dir: f.face, vdir: aim, len: 0, grow: ultBallMode() ? UB_ULT.kameGrow : 7000, ubKill: ultBallMode(),   // (ULT BALL: shoots out faster, and a sure KO)
    maxLen: 2730, w: 88, life: U.beamTime, max: U.beamTime, tickT: 0, mult: f.ultPower || 1, color: kiColor(f),   // (+5% size)
    hit: new Set(), trail: [],
    tick:  { dmg: 2.0 * LANCE_KAME_DMG, base: 110, growth: 0, angle: aim < 0 ? 88 : aim > 0 ? -86 : 15, noStop: true },   // (aimed up / down: carries them along it)
    final: { dmg: 12 * LANCE_KAME_DMG, base: 520, growth: 5.6, angle: aim < 0 ? 86 : aim > 0 ? -80 : 35, ultFinal: true, lanceKO: true },   // (more damage; growth 6 -> 5.6 keeps the launch the same)   // ~28% total; KOs at 130%+ (see updateBeam)
  });
  impactFrame = 0.15; impactAt = { x: f.x + f.face * 40, y: f.y - 62, ang: 0, all: true, focus: true, invert: true };
  hitstop = Math.max(hitstop, 0.15);
  shake = 22;
  sfx.beam(1); sfx.clash(true);
}

